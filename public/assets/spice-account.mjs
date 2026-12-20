import {createSpiceAccount} from './spice-account-client.mjs?v=9f586a3baf25a400';
import {createSpiceAccountPanel} from './spice-account-panel.mjs?v=e231d04e38786242';

export function mountSpiceAccess({profile, studio, locale, closeMenu, reposition}) {
if (location.origin !== 'https://adigunspice.hephzibahbehulah.com') return undefined;
const client = createSpiceAccount();
const trialKey = 'adigunspice.trial.installation.v1';
const styles = document.createElement('link');
styles.rel = 'stylesheet';
styles.href = new URL('./spice-account.css?v=8cb676059825e4bd', import.meta.url);
document.head.append(styles);
const dialog = document.createElement('dialog');
dialog.id = 'studio-account-access';
dialog.setAttribute('aria-labelledby', 'studio-access-heading');
const title = document.createElement('h2');
title.id = 'studio-access-heading';
const content = document.createElement('div');
const retry = document.createElement('button');
retry.type = 'button';
const back = document.createElement('a');
back.href = '#home';
const dot = document.createElement('span');
dot.setAttribute('aria-hidden', 'true');
dot.className = 'account-status-dot';
profile.append(dot);
dialog.append(title, content, retry, back);
document.body.append(dialog);

const words = {
  en: ['Checking studio access…', 'Your four-minute studio trial has ended.', 'Studio access could not be checked.', 'Retry', 'Back to Overview', 'Account · Signed in', 'Account · Signed out', 'Account · Offline'],
  de: ['Studiozugang wird geprüft…', 'Dein vierminütiger Studio-Testzugang ist abgelaufen.', 'Der Studiozugang konnte nicht geprüft werden.', 'Erneut versuchen', 'Zur Übersicht', 'Konto · Angemeldet', 'Konto · Abgemeldet', 'Konto · Offline'],
  yo: ['À ń ṣàyẹ̀wò ìráyè sí studio…', 'Àkókò ìdánwò ìṣẹ́jú mẹ́rin rẹ ti parí.', 'A kò lè ṣàyẹ̀wò ìráyè sí studio.', 'Gbìyànjú lẹ́ẹ̀kan sí i', 'Padà sí àkótán', 'Àkọọ́lẹ̀ · O ti wọlé', 'Àkọọ́lẹ̀ · O ti jáde', 'Àkọọ́lẹ̀ · Kò sí lórí ayélujára'],
  pcm: ['We dey check studio access…', 'Your four-minute studio trial don end.', 'We no fit check studio access.', 'Try again', 'Go back to overview', 'Account · You don sign in', 'Account · You don sign out', 'Account · Offline'],
};
const label = index => (words[locale()] ?? words.en)[index];
let deadline = 0;
let timer;
let signedIn = false;
let checking = false;
let heading = 0;
let revision = 0;
const inStudio = () => location.hash === '#studio';

function showStatus() {
  dot.classList.toggle('signed-in', signedIn && navigator.onLine);
  profile.title = label(navigator.onLine ? signedIn ? 5 : 6 : 7);
  profile.setAttribute('aria-label', profile.title);
  title.textContent = label(heading);
  retry.textContent = label(3);
  back.textContent = label(4);
}
function getInstallation() {
  let id = localStorage.getItem(trialKey);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(trialKey, id);
  }
  return id;
}
function lock(index, showAccount = false) {
  heading = index;
  retry.hidden = index !== 2;
  showStatus();
  if (!dialog.open) { closeMenu(); dialog.showModal(); }
  studio.inert = true;
  if (showAccount && !content.childElementCount) {
    const panel = createSpiceAccountPanel({locale: locale(), onSessionChange: refresh});
    content.append(panel.panel);
    void panel.start();
  }
}
async function refresh() {
  if (!inStudio()) {
    revision++;
    clearTimeout(timer);
    checking = false;
    studio.inert = false;
    dialog.close();
    content.replaceChildren();
    return;
  }
  if (checking) return;
  checking = true;
  const requestId = ++revision;
  clearTimeout(timer);
  lock(0);
  const started = performance.now();
  try {
    const installationId = navigator.locks
      ? await navigator.locks.request(trialKey, getInstallation)
      : getInstallation();
    const result = await client.startTrial(installationId);
    if (requestId !== revision) return;
    signedIn = result.step === 'signed-in';
    const max = signedIn ? 28800000 : 240000;
    if (!Number.isFinite(result.remainingMs) || result.remainingMs < 0 || result.remainingMs > max) {
      throw new Error('Invalid account status');
    }
    const remaining = result.remainingMs - (performance.now() - started);
    if (remaining > 0) {
      deadline = performance.now() + remaining;
      content.replaceChildren();
      studio.inert = false;
      dialog.close();
      showStatus();
      timer = setTimeout(refresh, remaining);
    } else if (result.remainingMs > 0) {
      timer = setTimeout(refresh, result.remainingMs);
    } else lock(1, true);
  } catch {
    if (requestId === revision) {
      signedIn = false;
      lock(2, true);
    }
  } finally { if (requestId === revision) checking = false; }
}

dialog.addEventListener('cancel', event => event.preventDefault());
for (const type of ['keydown', 'keyup']) dialog.addEventListener(type, event => event.stopPropagation());
retry.onclick = refresh;
addEventListener('adigunspice:locale', showStatus);
addEventListener('online', showStatus);
addEventListener('offline', showStatus);
addEventListener('hashchange', refresh);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && inStudio() && !dialog.open && performance.now() >= deadline) void refresh();
});
showStatus();
if (inStudio()) void refresh();
return container => {
  const panel = createSpiceAccountPanel({
    locale: locale(),
    close: closeMenu,
    onSessionChange: () => { closeMenu(); void refresh(); },
  });
  const observer = new ResizeObserver(reposition);
  observer.observe(panel.panel);
  container.replaceChildren(panel.panel);
  void panel.start();
  return () => observer.disconnect();
};
}
