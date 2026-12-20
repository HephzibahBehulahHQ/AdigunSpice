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
 let active=true,writable=true;
 const databases=new Set(),transactions=new Set(),logicalDatabases=new Set();
 const check=()=>{if(!active)throw new DOMException('Private workspace is no longer active','AbortError');};
 const checkWrite=()=>{check();if(!writable)throw new DOMException('Private workspace is being closed','AbortError');};
 function facade(raw){
  const names=()=>{check();const keys=[];for(let i=0;i<raw.length;i++){const key=raw.key(i);if(key?.startsWith(prefix))keys.push(key.slice(prefix.length));}return keys;};
  return Object.freeze({get length(){return names().length;},key:i=>names()[i]??null,getItem:key=>{check();return raw.getItem(prefix+String(key));},setItem:(key,value)=>{checkWrite();raw.setItem(prefix+String(key),String(value));},removeItem:key=>{checkWrite();raw.removeItem(prefix+String(key));},clear:()=>{checkWrite();for(const key of names())raw.removeItem(prefix+key);}});
 }
 const factory=indexedDB?new Proxy(indexedDB,{get(target,key){
  if(key==='open')return (name,...args)=>{check();const logical=String(name);logicalDatabases.add(logical);const request=target.open(prefix+logical,...args);request.addEventListener('upgradeneeded',event=>{if(!active||!writable){try{request.transaction?.abort();}catch{}event.stopImmediatePropagation();}});request.addEventListener('success',event=>{
   const db=request.result;if(!active){db.close();event.stopImmediatePropagation();return;}
   databases.add(db);const transact=db.transaction.bind(db);
   db.transaction=(...parameters)=>{if(parameters[1]&&parameters[1]!=='readonly')checkWrite();else check();const tx=transact(...parameters);transactions.add(tx);for(const type of ['complete','abort','error'])tx.addEventListener(type,()=>transactions.delete(tx),{once:true});return tx;};
  });return request;};
  if(key==='deleteDatabase')return name=>{checkWrite();return target.deleteDatabase(prefix+String(name));};
  if(key==='databases')return async()=>{check();const values=await target.databases();check();return values.filter(db=>db.name?.startsWith(prefix)).map(db=>({...db,name:db.name.slice(prefix.length)}));};
  const value=Reflect.get(target,key,target);return typeof value==='function'?value.bind(target):value;
 }}):undefined;
 const requestValue=request=>new Promise((resolve,reject)=>{request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});
 const transactionDone=tx=>new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error??new DOMException('Aborted','AbortError'));tx.onerror=()=>{};});
 async function exportDatabases(){
  check();const result=[];
  for(const name of logicalDatabases){
   const db=await requestValue(indexedDB.open(prefix+name));check();
   try{
    const stores=[];
    for(const storeName of db.objectStoreNames){
     const tx=db.transaction(storeName,'readonly'),done=transactionDone(tx),store=tx.objectStore(storeName);
     const definition={name:storeName,keyPath:store.keyPath,autoIncrement:store.autoIncrement,indexes:[...store.indexNames].map(indexName=>{const index=store.index(indexName);return {name:indexName,keyPath:index.keyPath,unique:index.unique,multiEntry:index.multiEntry};})};
     transactions.add(tx);
     const [keys,values]=await Promise.all([requestValue(store.getAllKeys()),requestValue(store.getAll())]);await done;transactions.delete(tx);check();
     stores.push({...definition,rows:keys.map((key,i)=>({key,value:values[i]}))});
    }
    result.push({name,version:db.version,stores});
   }finally{db.close();}
  }
  return result;
 }
 async function sameValue(left,right,seen=new WeakMap()){
  if(Object.is(left,right))return true;if(!left||!right||typeof left!=='object'||typeof right!=='object')return false;
  if(typeof left.isSameEntry==='function'&&typeof right.isSameEntry==='function'){try{return await left.isSameEntry(right);}catch{return false;}}
  if(left instanceof Blob&&right instanceof Blob){if(left.size!==right.size||left.type!==right.type)return false;const a=new Uint8Array(await left.arrayBuffer()),b=new Uint8Array(await right.arrayBuffer());return a.every((value,i)=>value===b[i]);}
  if(left instanceof Date&&right instanceof Date)return left.getTime()===right.getTime();
  if(left instanceof ArrayBuffer&&right instanceof ArrayBuffer){const a=new Uint8Array(left),b=new Uint8Array(right);return a.length===b.length&&a.every((value,i)=>value===b[i]);}
  if(ArrayBuffer.isView(left)&&ArrayBuffer.isView(right)){return left.constructor.name===right.constructor.name&&await sameValue(left.buffer.slice(left.byteOffset,left.byteOffset+left.byteLength),right.buffer.slice(right.byteOffset,right.byteOffset+right.byteLength),seen);}
  const tag=Object.prototype.toString.call(left);if(tag!==Object.prototype.toString.call(right)||!['[object Object]','[object Array]'].includes(tag))return false;
  if(seen.has(left))return seen.get(left)===right;seen.set(left,right);
  const a=Object.keys(left).sort(),b=Object.keys(right).sort();if(a.length!==b.length||a.some((key,i)=>key!==b[i]))return false;
  for(const key of a)if(!await sameValue(left[key],right[key],seen))return false;return true;
 }
 async function importGuestState(state,claim){
  checkWrite();if(!owner||claim?.owner!==owner||!(typeof state?.identity==='string'&&state.identity.startsWith('guest:')&&uuid.test(state.identity.slice(6))))throw Error('private-guest-owner-required');
  // Validate all collisions before writing anything. Never overwrite an owner's library or file handle.
  const plan=[],opened=[];
  try{
   for(const definition of state.databaseState??[]){
    const request=indexedDB.open(prefix+definition.name,definition.version);
    request.onupgradeneeded=()=>{for(const saved of definition.stores){const store=request.result.createObjectStore(saved.name,{keyPath:saved.keyPath,autoIncrement:saved.autoIncrement});for(const index of saved.indexes)store.createIndex(index.name,index.keyPath,{unique:index.unique,multiEntry:index.multiEntry});}};
    const db=await requestValue(request);opened.push(db);checkWrite();
    for(const saved of definition.stores){
     const tx=db.transaction(saved.name,'readonly'),done=transactionDone(tx),store=tx.objectStore(saved.name);
     const existing=await Promise.all(saved.rows.map(row=>requestValue(store.get(row.key))));await done;
     const rows=[];for(let i=0;i<saved.rows.length;i++){if(existing[i]!==undefined){if(!await sameValue(existing[i],saved.rows[i].value))throw Error('private-import-conflict');}else rows.push(saved.rows[i]);}
     plan.push({db,saved:{...saved,rows}});checkWrite();
    }
   }
   for(const [kind,raw] of [['local',local],['session',session]])for(const [key,value] of Object.entries(state[kind]??{})){
    if(key==='bspice.tabid'||key.startsWith('bspice.alive.')||key.startsWith('bspice.autosave')||key==='bspice.session.v1'||key==='bs.view'||key==='bs.prefs')continue;
    const old=raw.getItem(prefix+key);if(old!==null&&old!==value)throw Error('private-import-conflict');
   }
   for(const {db,saved} of plan){
    checkWrite();const tx=db.transaction(saved.name,'readwrite'),done=transactionDone(tx),store=tx.objectStore(saved.name);transactions.add(tx);
    for(const row of saved.rows){if(store.keyPath===null)store.add(row.value,row.key);else store.add(row.value);}
    await done;transactions.delete(tx);checkWrite();
   }
   for(const [kind,raw] of [['local',local],['session',session]])for(const [key,value] of Object.entries(state[kind]??{})){
    if(key==='bspice.tabid'||key.startsWith('bspice.alive.')||key.startsWith('bspice.autosave')||key==='bspice.session.v1'||key==='bs.view'||key==='bs.prefs')continue;
    checkWrite();const old=raw.getItem(prefix+key);if(old!==null&&old!==value)throw Error('private-import-conflict');if(value!==null)raw.setItem(prefix+key,value);
   }
  }finally{for(const db of opened)db.close();}
 }
 return Object.freeze({identity,owner,prefix,local:facade(local),session:facade(session),indexedDB:factory,
  freezeWrites(){check();writable=false;for(const tx of transactions)try{tx.abort();}catch{}transactions.clear();},
  exportDatabases,importGuestState,
  get active(){return active;},ownsKey:key=>typeof key==='string'&&key.startsWith(prefix),logicalKey:key=>typeof key==='string'&&key.startsWith(prefix)?key.slice(prefix.length):null,
  dispose(){if(!active)return;active=false;for(const tx of transactions)try{tx.abort();}catch{}transactions.clear();for(const db of databases)db.close();databases.clear();},
  // Guest transfer is explicit, in-memory and first-owner-bound by the parent coordinator.
  exportStorage(){check();const copy=raw=>{const values=Object.create(null);for(let i=0;i<raw.length;i++){const key=raw.key(i);if(key?.startsWith(prefix))values[key.slice(prefix.length)]=raw.getItem(key);}return values;};return {identity,local:copy(local),session:copy(session),databases:[...logicalDatabases]};}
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
