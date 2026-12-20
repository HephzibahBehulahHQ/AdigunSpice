const endpoint = 'https://fqcbfnktdvqojyezxeis.supabase.co/functions/v1/adigunspice-accounts';
const sessionKey = 'adigunspice.account.session.v1';
const sealed = /^[0-9a-f]{24}\.(?:[0-9a-f]{2}){17,1024}$/;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
let sharedEpoch=0;
const liveRequests=new Set();
async function identityBoundary(detail,except){
 const before=sharedEpoch;
 if(typeof globalThis.dispatchEvent==='function'){const waits=[];const event=new CustomEvent('adigunspice:identity-changing',{cancelable:true,detail:{...detail,waitUntil:value=>waits.push(Promise.resolve(value))}});if(!globalThis.dispatchEvent(event))throw Error('native-workspace-unavailable');await Promise.all(waits);}
 if(sharedEpoch!==before||except?.signal.aborted)throw Error('account-cancelled');
 sharedEpoch++;for(const request of liveRequests)if(request!==except)request.abort();
 const nonce=crypto.randomUUID();observedBoundary=nonce;try{localStorage.setItem(boundaryKey,nonce);}catch{}boundaryChannel?.postMessage({type:'boundary',nonce});
}
const pendingRevocations=new Map();
function discardTicket(ticket,fetcher){
 if(typeof ticket!=='string'||!sealed.test(ticket))return;
 pendingRevocations.set(ticket,fetcher);
 void fetcher(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000),body:JSON.stringify({step:'sign-out',tickets:{session:ticket}})}).then(async response=>{const data=await response.json();if(response.ok&&data.step==='signed-out'&&data.ticketUpdates?.session===null)pendingRevocations.delete(ticket);}).catch(()=>{});
}
let boundaryChannel=null;
const boundaryKey='adigunspice.account.boundary.v1';
let observedBoundary;try{observedBoundary=globalThis.localStorage?.getItem(boundaryKey);}catch{}
async function remoteBoundary(nonce){
 if(typeof nonce!=='string'||!uuid.test(nonce)||nonce===observedBoundary)return;
 observedBoundary=nonce;sharedEpoch++;for(const request of liveRequests)request.abort();
 let ticket;try{ticket=sessionStorage.getItem(sessionKey);}catch{}
 try{const waits=[];globalThis.dispatchEvent(new CustomEvent('adigunspice:identity-changing',{detail:{reason:'remote',waitUntil:value=>waits.push(Promise.resolve(value))}}));await Promise.all(waits);}finally{try{if(sessionStorage.getItem(sessionKey)===ticket)sessionStorage.removeItem(sessionKey);}catch{}discardTicket(ticket,fetch);}
}
function openBoundaryChannel(){if(!boundaryChannel&&typeof BroadcastChannel!=='undefined'){boundaryChannel=new BroadcastChannel('adigunspice.account-boundary.v1');boundaryChannel.onmessage=event=>{if(event.data?.type==='boundary')void remoteBoundary(event.data.nonce);};}}
if(typeof window!=='undefined'){
 openBoundaryChannel();
 window.addEventListener('storage',event=>{if(event.key===boundaryKey)void remoteBoundary(event.newValue);});
 window.addEventListener('pageshow',event=>{if(event.persisted){try{void remoteBoundary(localStorage.getItem(boundaryKey));}catch{}openBoundaryChannel();}});
 window.addEventListener('pagehide',()=>{sharedEpoch++;for(const request of liveRequests)request.abort();boundaryChannel?.close();boundaryChannel=null;});
 window.addEventListener('online',()=>{for(const [ticket,fetcher] of [...pendingRevocations].slice(0,8))discardTicket(ticket,fetcher);});
}
const modes = new Set(['sign-in', 'register', 'reset-password']);

export function createSpiceAccount({fetcher = fetch, storage} = {}) {
  let challenge = null;
  let session = null;
  let pending = false;
  let disposed=false,epoch=0,pendingRevocation=null;
  const instance=crypto.randomUUID();
  const controllers=new Set();
  try {
    storage ??= globalThis.sessionStorage;
    const saved = storage?.getItem(sessionKey);
    if (typeof saved === 'string' && sealed.test(saved)) session = saved;
  } catch {
    // Account actions still work in memory when the browser blocks storage.
  }

  function rememberSession(value) {
    session = value;
    try {
      if (value) storage?.setItem(sessionKey, value);
      else storage?.removeItem(sessionKey);
    } catch {
      // The server remains authoritative even if the storage copy is stale.
    }
  }

  async function request(body, tickets, expected) {
    if(disposed)throw Error('account-cancelled');
    if (pending) throw new Error('account-busy');
    pending=true;
    const operation=epoch,controller=new AbortController();let shared=sharedEpoch;
    controllers.add(controller);liveRequests.add(controller);
    const timeout=setTimeout(()=>controller.abort(),15000);
    const started=performance.now();
    try {
      if(body.step==='sign-out'){
        let saved;try{saved=storage?.getItem(sessionKey);}catch{}
        if(saved&&saved!==tickets.session)throw Error('account-cancelled');
        await identityBoundary({reason:'sign-out',instance},controller);
        if(disposed||operation!==epoch||controller.signal.aborted)throw Error('account-cancelled');
        shared=sharedEpoch;pendingRevocation=tickets.session??pendingRevocation;rememberSession(null);
      }
      const response = await fetcher(endpoint, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        credentials: 'omit',
        redirect: 'error',
        cache: 'no-store',
        signal: controller.signal,
        body: JSON.stringify({...body, tickets}),
      });
      const result = await response.json();
      if (!response.ok) {
        const code = typeof result?.error === 'string' && /^[a-z-]{1,60}$/.test(result.error)
          ? result.error : 'account-unavailable';
        throw new Error(code);
      }
      if (!expected.includes(result?.step)) throw new Error('account-unavailable');
      const updates = result.ticketUpdates ?? {};
      for (const kind of ['challenge', 'session']) {
        if (Object.hasOwn(updates, kind) && updates[kind] !== null &&
            (typeof updates[kind] !== 'string' || !sealed.test(updates[kind]))) {
          throw new Error('account-unavailable');
        }
      }
      if ((result.step === 'verify' && !updates.challenge) ||
          (body.step === 'verify' && updates.challenge !== null) ||
          (body.step === 'verify' && result.step === 'signed-in' && !updates.session) ||
          (result.step === 'signed-out' && updates.session !== null) ||
          (result.step === 'signed-in' && (!Number.isSafeInteger(result.expiresAt) || !Number.isSafeInteger(result.serverNow) || !Number.isSafeInteger(result.remainingMs) || result.remainingMs - Math.max(0,performance.now()-started) <= 0 || result.remainingMs > 28800000 || result.expiresAt - result.serverNow < result.remainingMs || result.privateIdentityReady !== true || typeof result.userId !== 'string' || !uuid.test(result.userId)))) {
        throw new Error('account-unavailable');
      }
      if(disposed||operation!==epoch||shared!==sharedEpoch){if(body.step==='verify'&&updates.session)discardTicket(updates.session,fetcher);throw Error('account-cancelled');}
      if(body.step==='verify'&&result.step==='signed-in'){try{await identityBoundary({reason:'sign-in',instance,userId:result.userId.toLowerCase(),explicit:true},controller);shared=sharedEpoch;}catch(error){discardTicket(updates.session,fetcher);throw error;}}
      if(disposed||operation!==epoch||shared!==sharedEpoch||controller.signal.aborted)throw Error('account-cancelled');
      if (Object.hasOwn(updates, 'challenge')) challenge = updates.challenge;
      if (Object.hasOwn(updates, 'session')) rememberSession(updates.session);
      if (body.step === 'guest' && result.step === 'guest' && session) rememberSession(null);
      const safe = result.step === 'signed-in'
        ? {step: result.step, expiresAt: result.expiresAt, privateIdentityReady:true,userId:result.userId.toLowerCase()}
        : {step: result.step};
      if((body.step==='guest'&&body.allowStart===true)||result.step==='signed-in')safe.remainingMs=result.remainingMs;
      if(result.step==='signed-out')pendingRevocation=null;
      return safe;
    } finally {
      clearTimeout(timeout);controllers.delete(controller);liveRequests.delete(controller);pending = false;
    }
  }

  return {
    instance,
    cancelPending(){epoch++;for(const controller of controllers)controller.abort();},
    dispose(){disposed=true;epoch++;challenge=null;if(pendingRevocation){discardTicket(pendingRevocation,fetcher);pendingRevocation=null;}for(const controller of controllers)controller.abort();controllers.clear();},
    startTrial(installationId) {
      try {
        const saved = storage?.getItem(sessionKey);
        session = typeof saved === 'string' && sealed.test(saved) ? saved : null;
      } catch {
        // Keep the in-memory session if browser storage is unavailable.
      }
      return request({step: 'guest', allowStart: true, installationId}, session ? {session} : {}, ['guest', 'signed-in']);
    },
    status() {
      return session
        ? request({step: 'guest', allowStart: false}, {session}, ['guest', 'signed-in'])
        : Promise.resolve({step: 'guest'});
    },
    async begin(mode, email, password) {
      if (!modes.has(mode)) throw new Error('invalid-request');
      return request({step: 'begin', mode, email, password}, {}, ['verify']);
    },
    async verify(code) {
      if (!challenge) throw new Error('invalid-email-code');
      return request({step: 'verify', code}, {challenge}, ['signed-in', 'registered', 'password-reset']);
    },
    signOut() {
      const ticket=session??pendingRevocation;
      return request({step: 'sign-out'}, ticket ? {session:ticket} : {}, ['signed-out']);
    },
  };
}
