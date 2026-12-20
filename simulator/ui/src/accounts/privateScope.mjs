// One immutable scope per native document realm. Never rebind delayed writes to another owner.
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const provider='https://fqcbfnktdvqojyezxeis.supabase.co/functions/v1/adigunspice-accounts';
const ticketKey='adigunspice.account.session.v1';
const sealed=/^[0-9a-f]{24}\.(?:[0-9a-f]{2}){17,1024}$/;
export async function resolveNativeOwner({storage,fetcher=fetch,now=()=>performance.now(),signal}={}){
 const ticket=storage?.getItem(ticketKey);
 if(!ticket)return {kind:'guest',owner:null,remainingMs:0};
 if(typeof ticket!=='string'||!sealed.test(ticket))throw Error('account-unavailable');
 const started=now();
 const response=await fetcher(provider,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',cache:'no-store',redirect:'error',signal:signal??AbortSignal.timeout(15000),body:JSON.stringify({step:'guest',allowStart:false,tickets:{session:ticket}})});
 const value=await response.json();
 if(!response.ok)throw Error('account-unavailable');
 if(value?.step==='guest')return {kind:'guest',owner:null,remainingMs:0};
 const remaining=value?.remainingMs-Math.max(0,now()-started);
 if(value?.step!=='signed-in'||value.privateIdentityReady!==true||typeof value.userId!=='string'||!uuid.test(value.userId)||![value.expiresAt,value.serverNow,value.remainingMs].every(Number.isSafeInteger)||value.serverNow<=0||value.remainingMs<=0||value.remainingMs>28800000||value.expiresAt-value.serverNow<value.remainingMs||!(remaining>0))throw Error('account-unavailable');
 return {kind:'member',owner:value.userId.toLowerCase(),remainingMs:remaining};
}
export function createPrivateScope({owner,guestId,local,session,indexedDB}){
 if(owner!==null&&(typeof owner!=='string'||!uuid.test(owner)))throw Error('verified-owner-required');
 if(owner===null&&(typeof guestId!=='string'||!uuid.test(guestId)))throw Error('private-guest-continuity-required');
 const identity=owner?`member:${owner.toLowerCase()}`:`guest:${guestId.toLowerCase()}`;
 const prefix=`adigunspice.private.v1:${identity}:`;
 let active=true;
 const databases=new Set(),transactions=new Set(),logicalDatabases=new Set();
 const check=()=>{if(!active)throw new DOMException('Private workspace is no longer active','AbortError');};
 function facade(raw){
  const names=()=>{check();const keys=[];for(let i=0;i<raw.length;i++){const key=raw.key(i);if(key?.startsWith(prefix))keys.push(key.slice(prefix.length));}return keys;};
  return Object.freeze({get length(){return names().length;},key:i=>names()[i]??null,getItem:key=>{check();return raw.getItem(prefix+String(key));},setItem:(key,value)=>{check();raw.setItem(prefix+String(key),String(value));},removeItem:key=>{check();raw.removeItem(prefix+String(key));},clear:()=>{for(const key of names())raw.removeItem(prefix+key);}});
 }
 const factory=indexedDB?new Proxy(indexedDB,{get(target,key){
  if(key==='open')return (name,...args)=>{check();const logical=String(name);logicalDatabases.add(logical);const request=target.open(prefix+logical,...args);request.addEventListener('upgradeneeded',event=>{if(!active){try{request.transaction?.abort();}catch{}event.stopImmediatePropagation();}});request.addEventListener('success',event=>{
   const db=request.result;if(!active){db.close();event.stopImmediatePropagation();return;}
   databases.add(db);const transact=db.transaction.bind(db);
   db.transaction=(...parameters)=>{check();const tx=transact(...parameters);transactions.add(tx);for(const type of ['complete','abort','error'])tx.addEventListener(type,()=>transactions.delete(tx),{once:true});return tx;};
  });return request;};
  if(key==='deleteDatabase')return name=>{check();return target.deleteDatabase(prefix+String(name));};
  if(key==='databases')return async()=>{check();const values=await target.databases();check();return values.filter(db=>db.name?.startsWith(prefix)).map(db=>({...db,name:db.name.slice(prefix.length)}));};
  const value=Reflect.get(target,key,target);return typeof value==='function'?value.bind(target):value;
 }}):undefined;
 return Object.freeze({identity,owner,prefix,local:facade(local),session:facade(session),indexedDB:factory,
  get active(){return active;},ownsKey:key=>typeof key==='string'&&key.startsWith(prefix),logicalKey:key=>typeof key==='string'&&key.startsWith(prefix)?key.slice(prefix.length):null,
  dispose(){if(!active)return;active=false;for(const tx of transactions)try{tx.abort();}catch{}transactions.clear();for(const db of databases)db.close();databases.clear();},
  // Guest transfer is explicit, in-memory and first-owner-bound by the parent coordinator.
  exportStorage(){check();const copy=raw=>{const values=Object.create(null);for(let i=0;i<raw.length;i++){const key=raw.key(i);if(key?.startsWith(prefix))values[key.slice(prefix.length)]=raw.getItem(key);}return values;};return {local:copy(local),session:copy(session),databases:[...logicalDatabases]};}
 });
}
export function installScopeGlobals(target,scope){
 if(!scope.active)throw Error('private-workspace-inactive');
 for(const [name,value] of [['localStorage',scope.local],['sessionStorage',scope.session],['indexedDB',scope.indexedDB]]){
  if(value!==undefined)Object.defineProperty(target,name,{get:()=>value,configurable:false,enumerable:true});
 }
 const add=target.addEventListener.bind(target),remove=target.removeEventListener.bind(target),listeners=new Map(),registrations=[];
 target.addEventListener=function(type,listener,options){
  if(type!=='storage'||!listener)return add(type,listener,options);
  let wrapped=listeners.get(listener);if(!wrapped){wrapped=event=>{if(!scope.active||event.key===null||!scope.ownsKey(event.key))return;const filtered=new Event('storage',{bubbles:event.bubbles,cancelable:event.cancelable});Object.defineProperties(filtered,{key:{value:scope.logicalKey(event.key)},oldValue:{value:event.oldValue},newValue:{value:event.newValue},url:{value:event.url},storageArea:{value:scope.local},target:{value:target},currentTarget:{value:target}});typeof listener==='function'?listener.call(target,filtered):listener.handleEvent(filtered);};listeners.set(listener,wrapped);}registrations.push({wrapped,options});return add(type,wrapped,options);
 };
 target.removeEventListener=function(type,listener,options){return remove(type,type==='storage'?(listeners.get(listener)??listener):listener,options);};
 return ()=>{scope.dispose();for(const {wrapped,options} of registrations)remove('storage',wrapped,options);registrations.length=0;listeners.clear();};
}
