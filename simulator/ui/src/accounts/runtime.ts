import {createPrivateScope,installScopeGlobals,resolveNativeOwner,type NativeOwner,type PrivateScope} from './privateScope.mjs';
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
 const result=await resolveNativeOwner({storage:session});
 const selected=createPrivateScope({owner:result.owner,guestId:crypto.randomUUID(),local,session,indexedDB:factory});
 // This listener intentionally precedes the scoped storage-event facade.
 const changed=(event:StorageEvent)=>{if(event.key==='adigunspice.account.session.v1')freezeNativePrivacy();};
 window.addEventListener('storage',changed);
 const dispose=installScopeGlobals(window,selected);
 scope=selected;identity=result;
 finish=()=>{window.removeEventListener('storage',changed);dispose();};
 if(result.kind==='member')expiry=setTimeout(()=>{window.dispatchEvent(new Event('adigunspice:private-expired'));freezeNativePrivacy();},result.remainingMs);
 window.addEventListener('pageshow',event=>{if(event.persisted){window.dispatchEvent(new Event('adigunspice:private-expired'));freezeNativePrivacy();}});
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
 const labels=words[locale]??words.en,app=document.getElementById('app');if(!app)return;
 const text=document.createElement('p');text.setAttribute('role','alert');text.textContent=labels[0];
 const retry=document.createElement('button');retry.type='button';retry.textContent=labels[1];retry.onclick=()=>location.reload();app.replaceChildren(text,retry);document.getElementById('splash')?.remove();
}
