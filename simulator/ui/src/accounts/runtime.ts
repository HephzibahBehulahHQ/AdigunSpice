import {createPrivateScope,installScopeGlobals,resolveNativeOwner,type NativeOwner,type PrivateScope} from './privateScope.mjs';
let boundaryDisposalReady=false;
export const nativeDisposalReady=()=>boundaryDisposalReady;
export function acknowledgeNativeDisposal(){boundaryDisposalReady=true;}
let scope:PrivateScope|null=null;
let identity:NativeOwner|null=null;
let finish:(()=>void)|null=null;
let expiry:ReturnType<typeof setTimeout>|null=null;
export const privateScope=()=>scope;
export const privateIdentity=()=>identity;
/** Runs before the native App (including handles, models and preferences) is imported. */
export async function initializeNativePrivacy(){
 if(scope)throw Error('private-workspace-already-initialized');
 const local=window.localStorage,session=window.sessionStorage,factory=window.indexedDB;
 const originalTicket=session.getItem('adigunspice.account.session.v1'),originalBoundary=local.getItem('adigunspice.account.boundary.v1');
 const result=Object.freeze(await resolveNativeOwner({storage:session}));
 const selected=createPrivateScope({owner:result.owner,guestId:crypto.randomUUID(),local,session,indexedDB:factory});
 // This listener intentionally precedes the scoped storage-event facade.
 const changed=(event:StorageEvent)=>{if(event.key==='adigunspice.account.session.v1'||(event.key==='adigunspice.account.boundary.v1'&&event.newValue!==originalBoundary)){requestNativeFreeze();if(parent===window&&session.getItem('adigunspice.account.session.v1')===originalTicket)session.removeItem('adigunspice.account.session.v1');}};
 window.addEventListener('storage',changed);
 const dispose=installScopeGlobals(window,selected);
 scope=selected;identity=result;
 const channel=typeof BroadcastChannel!=='undefined'?new BroadcastChannel('adigunspice.account-boundary.v1'):null;
 if(channel)channel.onmessage=event=>{if(event.data?.type==='boundary'&&typeof event.data.nonce==='string'&&/^[0-9a-f-]{36}$/i.test(event.data.nonce)){requestNativeFreeze();if(parent===window&&session.getItem('adigunspice.account.session.v1')===originalTicket)session.removeItem('adigunspice.account.session.v1');}};
 finish=()=>{window.removeEventListener('storage',changed);channel?.close();dispose();};
 if(result.kind==='member')expiry=setTimeout(()=>{requestNativeFreeze();},result.remainingMs);
 window.addEventListener('pageshow',event=>{if(event.persisted){requestNativeFreeze();}});
 if(location.origin==='https://adigunspice.hephzibahbehulah.com'&&parent!==window){
  const nonce=new URLSearchParams(location.search).get('hbNonce')??'';
  await new Promise<void>((resolve,reject)=>{
   let initialized=false;const timeout=setTimeout(()=>reject(Error('private-parent-unavailable')),20000);
   const handshake=Object.freeze({version:1,nonce,owner:result.owner,async prepare(owner:string|null,guest?:{state:unknown;claim:{owner:string}}){
    if(initialized||owner!==result.owner||!selected.active)throw Error('private-owner-mismatch');initialized=true;
    try{if(guest)await selected.importGuestState(guest.state,guest.claim);clearTimeout(timeout);resolve();}catch(error){clearTimeout(timeout);reject(error);throw error;}
   }});
   Object.defineProperty(window,'__adigunSpicePrivateBootstrap',{value:handshake,configurable:false,writable:false});
   parent.postMessage({type:'adigunspice:private-scope-ready',nonce,owner:result.owner},location.origin);
  });
 }
 return result;
}
export function freezeNativePrivacy(){
 if(expiry){clearTimeout(expiry);expiry=null;}
 const app=document.getElementById('app');if(app){app.hidden=true;app.inert=true;}
 document.documentElement.dataset.accountWorkspace='locked';
 finish?.();finish=null;
}
export function showNativePrivacyFailure(){
 let locale=document.documentElement.lang;try{locale=parent.document.documentElement.lang||locale;}catch{}
 const words:Record<string,string[]>={en:['Private workspace unavailable','Retry'],de:['Privater Arbeitsbereich nicht verfügbar','Erneut versuchen'],yo:['A kò lè ṣí àyè iṣẹ́ àkọọ́lẹ̀ rẹ','Gbìyànjú lẹ́ẹ̀kan sí i'],pcm:['Private workspace no ready','Try again']};
 const labels=words[locale]??words.en,app=document.getElementById('app');if(!app)return;app.hidden=false;app.inert=false;
 const text=document.createElement('p');text.setAttribute('role','alert');text.textContent=labels[0];
 const retry=document.createElement('button');retry.type='button';retry.textContent=labels[1];retry.onclick=()=>location.reload();app.replaceChildren(text,retry);document.getElementById('splash')?.remove();
}

function requestNativeFreeze(){
 const app=document.getElementById('app');if(app){app.hidden=true;app.inert=true;}
 window.dispatchEvent(new Event('adigunspice:private-expired'));
 if(!window.__adigunSpicePrivateWorkspace){freezeNativePrivacy();if(parent===window)showNativePrivacyFailure();}
}
