/** Client lifecycle adapted from the locally reviewed HB account controller.
 * This is a UI/late-completion fence, never server authorization. Not activated.
 * Private operations must independently validate a product-owned server session.
 */
export type AccountRequest =
  | { step: 'guest'; allowStart: boolean; installationId?: string }
  | { step: 'sign-out' }
  | { step: 'begin'; mode: 'sign-in' | 'register' | 'reset-password'; email: string; password: string }
  | { step: 'verify'; code: string };
export interface AccessState {
  readonly phase: 'locked' | 'guest' | 'signed-in' | 'unavailable';
  readonly studio: boolean;
  readonly allowed: boolean;
  readonly remainingMs: number;
  readonly trialAvailable: boolean;
}
interface Dependencies {
  request: (body: AccountRequest) => Promise<unknown>;
  installationId: () => Promise<string>;
  now?: () => number;
  schedule?: (run: () => void, delay: number) => ReturnType<typeof setTimeout>;
  cancel?: (timer: ReturnType<typeof setTimeout>) => void;
}
type Grant = { identity: string; deadline: number };
type Reply = Record<string, unknown>;
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
function reply(value: unknown): Reply {
  if (!value || Array.isArray(value) || typeof value !== 'object') throw Error('ACCOUNT_REPLY_INVALID');
  return value as Reply;
}

export function createAccountLifecycle(deps: Dependencies) {
  const now = deps.now ?? (() => performance.now());
  const schedule = deps.schedule ?? setTimeout;
  const cancel = deps.cancel ?? clearTimeout;
  const listeners = new Set<(state: AccessState) => void>();
  let grant: Grant | null = null;
  let phase: AccessState['phase'] = 'locked';
  let studio = false, trialAvailable = false, revision = 0, epoch = 0, disposed = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  function clearTimer() { if (timer !== undefined) cancel(timer); timer = undefined; }
  function revoke(next: AccessState['phase'] = 'locked') {
    grant = null; phase = next; epoch++; clearTimer();
  }
  function expire() {
    if (grant && now() >= grant.deadline) revoke();
  }
  function state(): AccessState {
    expire();
    return Object.freeze({ phase, studio, allowed: !!grant,
      remainingMs: grant ? Math.max(0, grant.deadline - now()) : 0, trialAvailable });
  }
  function notify() {
    const snapshot = state();
    for (const listener of listeners) {
      // An observer cannot interrupt revocation or the deadline schedule.
      try { listener(snapshot); } catch { console.error('Account state observer failed'); }
    }
  }
  function arm() {
    clearTimer();
    if (grant) timer = schedule(() => { timer = undefined; expire(); arm(); notify(); }, Math.max(0, grant.deadline - now()));
  }
  function accept(result: Reply, sentAt: number, replace = false) {
    if (result.step !== 'guest' && result.step !== 'signed-in') throw Error('ACCOUNT_REPLY_INVALID');
    if (typeof result.trialAvailable === 'boolean') trialAvailable = result.trialAvailable;
    const { remainingMs, expiresAt, serverNow, startedAt, leaseId } = result;
    if (result.step === 'guest' && remainingMs === 0) { revoke(); notify(); return; }
    if (![remainingMs, expiresAt, serverNow].every(Number.isSafeInteger) ||
      (serverNow as number) <= 0 || (remainingMs as number) < 0 || (remainingMs as number) !== (expiresAt as number) - (serverNow as number) ||
      (remainingMs as number) > (result.step === 'guest' ? 240000 : 28800000)) throw Error('ACCOUNT_REPLY_INVALID');
    if (result.step === 'guest' && (!Number.isSafeInteger(startedAt) || (startedAt as number) <= 0 ||
      (expiresAt as number) - (startedAt as number) !== 240000 || (serverNow as number) < (startedAt as number) ||
      typeof leaseId !== 'string' || !/^[a-f0-9]{64}$/.test(leaseId))) throw Error('ACCOUNT_REPLY_INVALID');
    const identity = result.step + ':' + (result.step === 'guest' ? leaseId + ':' : '') + expiresAt;
    // Charge all request latency. Rechecking the same lease can shorten but never extend it.
    const at = now();
    let deadline = at + (remainingMs as number) - Math.max(0, at - sentAt);
    if (!replace && grant?.identity === identity) deadline = Math.min(deadline, grant.deadline);
    if (replace || grant?.identity !== identity) epoch++;
    if (deadline <= at) { revoke(); notify(); return; }
    grant = { identity, deadline }; phase = result.step;
    if (phase === 'guest') trialAvailable = false;
    arm(); notify();
  }
  async function refresh(allowStart: boolean) {
    if (disposed) return;
    const mine = ++revision;
    const sentAt = now();
    try {
      const body: AccountRequest = { step: 'guest', allowStart: allowStart && studio };
      if (body.allowStart) {
        const id = await deps.installationId();
        if (!uuid.test(id)) throw Error('ACCOUNT_INSTALLATION_ID_REQUIRED');
        body.installationId = id;
      }
      if (disposed || mine !== revision) return;
      const result = await deps.request(body);
      if (disposed || mine !== revision) return;
      accept(reply(result), sentAt);
    } catch {
      if (disposed || mine !== revision) return;
      revoke('unavailable'); notify();
    }
  }
  return {
    state,
    subscribe(listener: (state: AccessState) => void) {
      if (disposed) throw Error('ACCOUNT_LIFECYCLE_DISPOSED');
      listeners.add(listener); listener(state()); return () => { listeners.delete(listener); };
    },
    async setStudio(visible: boolean) {
      if (disposed || visible === studio) return;
      studio = visible;
      if (!visible) { revision++; notify(); return; }
      notify(); await refresh(true);
    },
    // Landing/status/focus checks never mint a lease. Studio entry is the only starting path.
    checkStatus: () => refresh(false),
    async authenticate(body: Extract<AccountRequest, {step: 'begin' | 'verify'}>) {
      if (disposed) return;
      const mine = ++revision, sentAt = now();
      let raw: unknown;
      try { raw = await deps.request(body); }
      catch (error) { if (disposed || mine !== revision) return; throw error; }
      if (disposed || mine !== revision) return;
      const result = reply(raw);
      if (body.step === 'verify' && result.step === 'signed-in') {
        try { accept(result, sentAt, true); }
        catch { revoke('unavailable'); notify(); throw Error('ACCOUNT_REPLY_INVALID'); }
      }
      return result;
    },
    async signOut() {
      if (disposed) return;
      const mine = ++revision;
      revoke(); notify(); // Revoke before sending, including when the network is unavailable.
      try {
        const result = reply(await deps.request({ step: 'sign-out' }));
        if (disposed || mine !== revision) return;
        if (result.step !== 'signed-out') throw Error('ACCOUNT_REPLY_INVALID');
      } catch {
        if (!disposed && mine === revision) { revoke('unavailable'); notify(); }
      }
    },
    /** Capture before async simulation/tool work; check immediately before applying its result. */
    completionFence() {
      expire();
      const captured = grant, generation = epoch;
      return () => { expire(); return !disposed && !!captured && !!grant && generation === epoch && captured.identity === grant.identity; };
    },
    dispose() { disposed = true; revision++; revoke(); listeners.clear(); },
  };
}
