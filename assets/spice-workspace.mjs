// Real native frames are destroyed at account boundaries. Only owner-labelled native checkpoints survive in this page.
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function createWorkspaceCoordinator({native,clock=()=>performance.now(),clone=structuredClone}){
 const checkpoints=new Map(),guestRecords=new Map(),claimedGuests=new Map();let guest=null,current=null,revision=0,deadline=0,suspended=true,leaseTimer=null,verified=null;
 const normalize=value=>value===null?null:typeof value==='string'&&uuid.test(value)?value.toLowerCase():(()=>{throw Error('private-identity-unavailable')})();
 async function suspend(){
  native.hide();suspended=true;deadline=0;verified=null;if(leaseTimer){clearTimeout(leaseTimer);leaseTimer=null;}const operation=++revision;
  const bridge=native.bridge();
  if(bridge){
   if(bridge.version!==1)throw Error('native-workspace-update-required');
   const owner=normalize(bridge.owner),checkpoint=clone(await bridge.freezeAndCheckpoint(owner));
   if(checkpoint.owner!==owner)throw Error('private-owner-mismatch');
   if(owner)checkpoints.set(owner,checkpoint);
   else {const key=checkpoint.storage?.identity??checkpoint.sourceNonce;let record=guestRecords.get(key);if(!record){record={checkpoint,claimedBy:null};guestRecords.set(key,record);}else record.checkpoint=checkpoint;guest=record;}
   bridge.allowDisposal?.(owner);
  }else if(native.hasDocument())throw Error('native-workspace-update-required');
  if(operation===revision||native.bridge()===bridge)native.destroy();
  if(operation===revision)current=null;
  return operation;
 }
 async function authorize(result,{explicitLogin=false}={}){
  const authorizedUntil=clock()+result.remainingMs;
  const owner=result.step==='signed-in'?normalize(result.userId):null;
  if(owner&&(result.privateIdentityReady!==true||!Number.isFinite(result.remainingMs)||result.remainingMs<=0||result.remainingMs>28800000))throw Error('private-identity-unavailable');
  if(!owner&&(!Number.isFinite(result.remainingMs)||result.remainingMs<=0||result.remainingMs>240000)){await suspend();return false;}
  if(!suspended&&current===owner&&native.bridge()?.active&&native.bridge().owner===owner){deadline=authorizedUntil;return true;}
  const op=await suspend();if(op!==revision)return false;
  verified={owner,until:authorizedUntil,revision:op};
  const nonce=crypto.randomUUID();
  let checkpoint=owner?checkpoints.get(owner):null;
  if(owner&&explicitLogin&&guest&&guest.claimedBy===null){
   guest.claimedBy=owner;claimedGuests.set(owner,[...(claimedGuests.get(owner)??[]),guest]);
   if(!checkpoint){checkpoint={...guest.checkpoint,guestClaim:{owner,sourceNonce:guest.checkpoint.sourceNonce}};checkpoints.set(owner,checkpoint);}
  }
  let bridge;try{bridge=await native.load(nonce,{owner,checkpoint});}catch(error){if(op!==revision)return false;if(error.message==='private-import-conflict')native.destroy();throw error;}
  if(op!==revision){native.discard?.(nonce);return false;}
  if(bridge?.version!==1||bridge.nonce!==nonce||bridge.owner!==owner||!bridge.active){native.destroy();throw Error('private-owner-mismatch');}
  // Restored sessions never adopt a guest draft; a claim is confined to the originating explicit login.
  if(checkpoint){if(checkpoint.owner!==owner&&!(checkpoint.owner===null&&checkpoint.guestClaim?.owner===owner))throw Error('private-owner-mismatch');await bridge.restore(owner,clone(checkpoint));}
  if(op!==revision){native.discard?.(nonce);return false;}
  if(clock()>=authorizedUntil){await suspend();return false;}
  current=owner;deadline=authorizedUntil;suspended=false;native.show();
  leaseTimer=setTimeout(()=>{void suspend().then(()=>native.expired?.()).catch(()=>native.expired?.());},Math.max(0,authorizedUntil-clock()));leaseTimer?.unref?.();return true;
 }
 return Object.freeze({suspend,authorize,
  async invalidate(){try{return await suspend();}finally{native.hide();}},
  get owner(){return !suspended&&clock()<deadline?current:null;},
  get active(){return !suspended&&clock()<deadline;},
  get pendingGuest(){return !!(verified?.owner&&verified.revision===revision&&clock()<verified.until&&(claimedGuests.get(verified.owner)?.length??0)>0);},
  guestDownloads(){
   if(!(verified?.owner&&verified.revision===revision&&clock()<verified.until&&(claimedGuests.get(verified.owner)?.length??0)>0))return [];
   const files=[];
   for(const record of claimedGuests.get(verified.owner)??[]){
    files.push(...(record.checkpoint.workspace?.files??[]).map(file=>({name:file.name,blob:new Blob([file.text],{type:'application/json'})})));
    for(const database of record.checkpoint.storage?.databaseState??[]){
     const names=new Map((database.stores.find(store=>store.name==='files')?.rows??[]).map(row=>[row.value.id,row.value.name]));
     for(const row of database.stores.find(store=>store.name==='text')?.rows??[])if(row.value?.blob instanceof Blob)files.push({name:names.get(row.value.id)??'model.lib',blob:row.value.blob});
    }
   }
   return files;
  },
  get guestConflict(){return !!(suspended&&verified?.owner&&verified.revision===revision&&clock()<verified.until&&checkpoints.get(verified.owner)?.owner===null);},
  async continueWithoutGuest(){
   if(!suspended)throw Error('private-import-not-pending');
   if(!(verified?.owner&&verified.revision===revision&&clock()<verified.until&&(claimedGuests.get(verified.owner)?.length??0)>0))throw Error('private-identity-unavailable');
   const owner=verified.owner,remainingMs=verified.until-clock();
   if(checkpoints.get(owner)?.owner===null)checkpoints.delete(owner);
   native.destroy();return authorize({step:'signed-in',privateIdentityReady:true,userId:owner,remainingMs});
  },
  // Deliberately no cross-owner list, lookup or arbitrary draft import API.
 });
}

export function createNativeDOMAdapter(frame,{locale=()=>document.documentElement.lang,onExpired=()=>{}}={}){
 let source='/native/',loading=null;
 const hide=()=>{frame.hidden=true;frame.inert=true;frame.style.display='none';};
 const rememberURL=()=>{const value=frame.getAttribute('src');if(value&&value!=='about:blank'){const url=new URL(value,location.origin);if(url.origin!==location.origin||url.pathname!=='/native/')throw Error('private-native-route');url.searchParams.delete('hbNonce');url.searchParams.delete('hbLocale');source=url.href;}};
 return {hide,expired:onExpired,show(){frame.hidden=false;frame.inert=false;frame.style.removeProperty('display');},
  bridge(){try{return frame.contentWindow?.__adigunSpicePrivateWorkspace??null;}catch{return null;}},
  hasDocument(){try{if(frame.contentWindow?.__adigunSpicePrivateBootstrap&&!this.bridge())return false;return !!frame.contentDocument?.querySelector('#app')?.childElementCount;}catch{return true;}},
  destroy(){hide();rememberURL();loading=null;frame.src='about:blank';},
  discard(nonce){if(loading===nonce){loading=null;frame.src='about:blank';hide();}},
  async load(nonce,{owner,checkpoint}={}){hide();loading=nonce;const url=new URL(source,location.origin);url.searchParams.set('hbNonce',nonce);url.searchParams.set('hbLocale',locale());frame.src=url.href;
   const until=performance.now()+20000;let prepared=false;
   while(loading===nonce&&performance.now()<until){
    const bootstrap=frame.contentWindow?.__adigunSpicePrivateBootstrap;
    if(!prepared&&bootstrap?.version===1&&bootstrap.nonce===nonce){if(bootstrap.owner!==owner)throw Error('private-owner-mismatch');prepared=true;await bootstrap.prepare(owner,checkpoint?.owner===null?{state:checkpoint.storage,claim:checkpoint.guestClaim}:undefined);}
    const bridge=this.bridge();if(bridge?.version===1&&bridge.nonce===nonce)return bridge;await new Promise(resolve=>setTimeout(resolve,25));}
   throw Error(loading===nonce?'native-workspace-unavailable':'private-operation-cancelled');
  }
 };
}
