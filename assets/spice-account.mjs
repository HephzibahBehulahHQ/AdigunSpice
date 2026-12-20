import {createWorkspaceCoordinator,createNativeDOMAdapter} from './spice-workspace.mjs?v=f6290987dc3ad0d7';
import {createSpiceAccount} from './spice-account-client.mjs?v=fb65993bc84227f0';
import {createSpiceAccountPanel} from './spice-account-panel.mjs?v=6a74056cc58a8957';

export function mountSpiceAccess({profile, studio, locale, closeMenu, reposition}) {
if (location.origin !== 'https://adigunspice.hephzibahbehulah.com') return undefined;
const client = createSpiceAccount();
const frame=document.querySelector('#native-studio');
const workspace=createWorkspaceCoordinator({native:createNativeDOMAdapter(frame,{locale,onExpired:()=>void refresh()})});
frame.hidden=true;frame.style.display='none';
let explicitLogin=null;const panels=new Set();
function makePanel(options){const panel=createSpiceAccountPanel({...options,workspace});panels.add(panel);return panel;}
function disposePanels(except){for(const panel of panels)if(panel.instance!==except){panel.dispose?.();panels.delete(panel);}}
const trialKey = 'adigunspice.trial.installation.v1';
const styles = document.createElement('link');
styles.rel = 'stylesheet';
styles.href = new URL('./spice-account.css?v=c0034990b289e80b', import.meta.url);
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
  en: ['Checking studio access…', 'Your four-minute studio trial has ended.', 'Studio access could not be checked.', 'Retry', 'Back to Overview', 'Account · Signed in', 'Account · Signed out', 'Account · Offline','Your guest work is kept privately. Resolve the library conflict or download the original files.'],
  de: ['Studiozugang wird geprüft…', 'Dein vierminütiger Studio-Testzugang ist abgelaufen.', 'Der Studiozugang konnte nicht geprüft werden.', 'Erneut versuchen', 'Zur Übersicht', 'Konto · Angemeldet', 'Konto · Abgemeldet', 'Konto · Offline','Deine Gastarbeit bleibt privat erhalten. Löse den Bibliothekskonflikt oder lade die Originaldateien herunter.'],
  yo: ['À ń ṣàyẹ̀wò ìráyè sí studio…', 'Àkókò ìdánwò ìṣẹ́jú mẹ́rin rẹ ti parí.', 'A kò lè ṣàyẹ̀wò ìráyè sí studio.', 'Gbìyànjú lẹ́ẹ̀kan sí i', 'Padà sí àkótán', 'Àkọọ́lẹ̀ · O ti wọlé', 'Àkọọ́lẹ̀ · O ti jáde', 'Àkọọ́lẹ̀ · Kò sí lórí ayélujára','Iṣẹ́ àlejò rẹ wà ní ìpamọ́. Ṣàtúnṣe ìtakora ilé-ìkàwé tàbí gba àwọn fáìlì ìpilẹ̀ṣẹ̀.'],
  pcm: ['We dey check studio access…', 'Your four-minute studio trial don end.', 'We no fit check studio access.', 'Try again', 'Go back to overview', 'Account · You don sign in', 'Account · You don sign out', 'Account · Offline','Your guest work dey private. Resolve di library conflict or download di original files.'],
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
    const panel = makePanel({locale: locale(), onSessionChange: refresh});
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
      const authorized=await workspace.authorize({...result,remainingMs:remaining},{explicitLogin:!!explicitLogin&&result.userId===explicitLogin.userId});
      if(requestId!==revision||!authorized)return;
      explicitLogin=null;disposePanels();content.replaceChildren();
      studio.inert = false;
      dialog.close();
      showStatus();
      timer = setTimeout(refresh, remaining);
    } else if (result.remainingMs > 0) {
      timer = setTimeout(refresh, result.remainingMs);
    } else {await workspace.suspend();lock(1,true);}
  } catch(error) {
    if (requestId === revision) {
      if(error.message==='private-import-conflict'&&workspace.guestConflict){signedIn=true;disposePanels();content.replaceChildren();lock(8,true);timer=setTimeout(()=>{signedIn=false;disposePanels();content.replaceChildren();closeMenu();void workspace.suspend();lock(1,true);},Math.max(0,deadline-performance.now()));return;}
      signedIn = false;
      try{await workspace.suspend();}catch{}
      lock(2, true);
    }
  } finally { if (requestId === revision) checking = false; }
}

window.addEventListener('adigunspice:identity-changing',event=>{
 const boundary=(async()=>{
 const boundaryRevision=++revision;checking=false;clearTimeout(timer);signedIn=false;showStatus();studio.inert=true;
 if(event.detail?.reason==='sign-in'&&event.detail.explicit)explicitLogin={userId:event.detail.userId};else explicitLogin=null;
 disposePanels(event.detail?.instance);
 try{
  await workspace.suspend();
  if(boundaryRevision!==revision)return;
  if(event.detail?.reason==='remote'){content.replaceChildren();closeMenu();lock(0);queueMicrotask(()=>void refresh());}
 }catch{
  explicitLogin=null;lock(2,true);throw Error('native-workspace-unavailable');
 }
 })();
 event.detail?.waitUntil?.(boundary);
 void boundary.catch(()=>{});
});
window.addEventListener('pagehide',async()=>{explicitLogin=null;revision++;checking=false;clearTimeout(timer);client.cancelPending();signedIn=false;disposePanels();content.replaceChildren();showStatus();try{await workspace.suspend();}catch{}});
window.addEventListener('pageshow',async event=>{if(event.persisted){explicitLogin=null;const op=++revision;checking=false;clearTimeout(timer);client.cancelPending();try{await workspace.suspend();}catch{}if(op===revision)void refresh();}});
window.addEventListener('message',async event=>{
 if(event.origin!==location.origin||event.source!==frame.contentWindow||event.data?.type!=='adigunspice:private-expired')return;
 const bridge=frame.contentWindow?.__adigunSpicePrivateWorkspace;if(bridge?.nonce!==event.data.nonce)return;
 try{await workspace.suspend();}catch{}revision++;checking=false;void refresh();
});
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
  const panel = makePanel({
    locale: locale(),
    close: closeMenu,
    onSessionChange: () => { closeMenu(); void refresh(); },
  });
  const observer = new ResizeObserver(reposition);
  observer.observe(panel.panel);
  container.replaceChildren(panel.panel);
  void panel.start();
  return () => {observer.disconnect();panel.dispose?.();panels.delete(panel);};
};
}
