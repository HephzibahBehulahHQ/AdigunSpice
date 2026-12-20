import {test} from 'node:test';
import assert from 'node:assert/strict';
import {IDBFactory} from 'fake-indexeddb';
import {createPrivateScope,installScopeGlobals,resolveNativeOwner} from '../../../simulator/ui/src/accounts/privateScope.mjs';
const a='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',b='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',guest='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
class MemoryStorage{data=new Map();get length(){return this.data.size}key(i){return [...this.data.keys()][i]??null}getItem(k){return this.data.get(String(k))??null}setItem(k,v){this.data.set(String(k),String(v))}removeItem(k){this.data.delete(String(k))}clear(){this.data.clear()}}
function fixture(){const local=new MemoryStorage(),session=new MemoryStorage(),indexedDB=new IDBFactory();const scope=owner=>createPrivateScope({owner,guestId:guest,local,session,indexedDB});return {local,session,indexedDB,scope}}
const open=(factory,name,upgrade)=>new Promise((resolve,reject)=>{const r=factory.open(name,1);r.onupgradeneeded=()=>upgrade?.(r.result);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
const completed=tx=>new Promise((res,rej)=>{tx.oncomplete=res;tx.onabort=()=>rej(tx.error??new DOMException('Aborted','AbortError'));tx.onerror=()=>{}});
async function put(db,value){const tx=db.transaction('records','readwrite');tx.objectStore('records').put(value,'project');await completed(tx)}
async function get(db){const tx=db.transaction('records','readonly');const r=tx.objectStore('records').get('project');const result=await new Promise((res,rej)=>{r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});await completed(tx);return result}

test('same raw browser storage hides legacy, guest and A project names from B, including enumeration/clear',()=>{
 const f=fixture();f.local.setItem('recent-project','Unknown legacy project');const A=f.scope(a),B=f.scope(b),G=f.scope(null);
 A.local.setItem('recent-project','A confidential circuit');A.session.setItem('undo','A private undo');G.local.setItem('guest-project','Unbound guest circuit');
 assert.equal(B.local.getItem('recent-project'),null);assert.equal(B.session.getItem('undo'),null);assert.equal(B.local.length,0);assert.equal(B.local.key(0),null);assert.equal(B.local.getItem('guest-project'),null);
 B.local.setItem('recent-project','B circuit');assert.equal(B.local.key(0),'recent-project');B.local.clear();assert.equal(A.local.getItem('recent-project'),'A confidential circuit');assert.equal(G.local.getItem('guest-project'),'Unbound guest circuit');assert.equal(f.local.getItem('recent-project'),'Unknown legacy project');
});
test('immutable owner handles never follow a later owner and disposed callbacks cannot write',async()=>{
 const f=fixture(),A=f.scope(a),delayed=()=>A.local.setItem('autosave','A delayed work'),B=f.scope(b);await Promise.resolve().then(delayed);
 assert.equal(B.local.getItem('autosave'),null);assert.equal(A.local.getItem('autosave'),'A delayed work');A.dispose();assert.throws(delayed,{name:'AbortError'});assert.throws(()=>A.local.getItem('autosave'),{name:'AbortError'});assert.equal(f.scope(a).local.getItem('autosave'),'A delayed work');
});
test('actual IndexedDB object-store operations isolate handles/models and database enumeration by owner',async()=>{
 const f=fixture(),A=f.scope(a),B=f.scope(b),make=db=>db.createObjectStore('records');const dbA=await open(A.indexedDB,'file-handles',make);await put(dbA,{name:'A private file',model:'A model'});const dbB=await open(B.indexedDB,'file-handles',make);assert.equal(await get(dbB),undefined);await put(dbB,{name:'B file'});assert.equal((await get(dbA)).name,'A private file');assert.deepEqual((await A.indexedDB.databases()).map(x=>x.name),['file-handles']);assert.deepEqual((await B.indexedDB.databases()).map(x=>x.name),['file-handles']);A.dispose();B.dispose();
});
test('logout aborts outstanding IndexedDB writes and rejects new operations on captured A handles',async()=>{
 const f=fixture(),A=f.scope(a);const db=await open(A.indexedDB,'models',db=>db.createObjectStore('records'));const tx=db.transaction('records','readwrite');const done=completed(tx);tx.objectStore('records').put('A queued model','project');A.dispose();await assert.rejects(done,{name:'AbortError'});assert.throws(()=>db.transaction('records','readwrite'),{name:'AbortError'});assert.throws(()=>A.indexedDB.open('later'),{name:'AbortError'});const fresh=f.scope(a),reopened=await open(fresh.indexedDB,'models');assert.equal(await get(reopened),undefined);fresh.dispose();
});
test('pending database upgrade is fenced when its original owner is disposed',async()=>{
 const f=fixture(),A=f.scope(a);let called=false;const request=A.indexedDB.open('late-upgrade',1);request.onupgradeneeded=()=>{called=true;request.result.createObjectStore('records')};const done=new Promise(resolve=>{request.onerror=()=>resolve();request.onsuccess=()=>resolve()});A.dispose();await done;assert.equal(called,false);
});
test('realm globals are immutable and storage events cannot reveal another owner values',()=>{
 const f=fixture(),A=f.scope(a),B=f.scope(b);class Realm extends EventTarget{}const realm=new Realm();const dispose=installScopeGlobals(realm,A);const seen=[];realm.addEventListener('storage',e=>seen.push({key:e.key,value:e.newValue}),true);
 function event(key,newValue){const e=new Event('storage');Object.defineProperties(e,{key:{value:key},newValue:{value:newValue},storageArea:{value:f.local}});realm.dispatchEvent(e)}
 event(B.prefix+'recent','B secret');event('legacy','Unknown legacy secret');assert.deepEqual(seen,[]);event(A.prefix+'recent','A name');assert.deepEqual(seen,[{key:'recent',value:'A name'}]);assert.throws(()=>Object.defineProperty(realm,'localStorage',{value:B.local}));dispose();event(A.prefix+'recent','late A');assert.equal(seen.length,1);
});
test('invalid identities cannot select private namespaces and separate guest continuities cannot see each other',()=>{
 const f=fixture();for(const owner of [undefined,'guest','not-a-uuid','../../A'])assert.throws(()=>f.scope(owner));assert.throws(()=>createPrivateScope({owner:null,local:f.local,session:f.session}));const G=f.scope(null);G.local.setItem('draft','current guest');const other=createPrivateScope({owner:null,guestId:b,local:f.local,session:f.session});assert.equal(other.local.getItem('draft'),null);
});
test('startup without a member ticket performs no request, OTP or guest trial claim',async()=>{
 let calls=0;assert.deepEqual(await resolveNativeOwner({storage:new MemoryStorage(),fetcher:()=>{calls++;throw Error('no request')}}),{kind:'guest',owner:null,remainingMs:0});assert.equal(calls,0);
});
test('native member bootstrap requires real server UUID/lease and charges provider latency without exposing tickets',async()=>{
 const storage=new MemoryStorage(),ticket='ab'.repeat(12)+'.'+'cd'.repeat(30);storage.setItem('adigunspice.account.session.v1',ticket);let tick=0,body;
 const result=await resolveNativeOwner({storage,now:()=>tick,fetcher:async(url,request)=>{body=JSON.parse(request.body);assert.equal(url,'https://fqcbfnktdvqojyezxeis.supabase.co/functions/v1/adigunspice-accounts');assert.equal(request.credentials,'omit');tick=200;return Response.json({step:'signed-in',privateIdentityReady:true,userId:a,serverNow:1000,expiresAt:2000,remainingMs:1000,access_token:'must-not-expose'})}});
 assert.deepEqual(result,{kind:'member',owner:a,remainingMs:800});assert.deepEqual(body,{step:'guest',allowStart:false,tickets:{session:ticket}});assert.equal(JSON.stringify(result).includes(ticket),false);
});
test('unavailable, malformed, overlong and expired provider replies cannot open a private native workspace',async()=>{
 const storage=new MemoryStorage();storage.setItem('adigunspice.account.session.v1','ab'.repeat(12)+'.'+'cd'.repeat(30));
 for(const body of [{step:'signed-in'}, {step:'signed-in',privateIdentityReady:true,userId:a,serverNow:1000,expiresAt:1100,remainingMs:200},{step:'signed-in',privateIdentityReady:true,userId:a,serverNow:1000,expiresAt:30000000,remainingMs:28800001},{step:'signed-in',privateIdentityReady:true,userId:a,serverNow:1000,expiresAt:1000,remainingMs:0}])await assert.rejects(resolveNativeOwner({storage,fetcher:async()=>Response.json(body)}),/account-unavailable/);
 await assert.rejects(resolveNativeOwner({storage,fetcher:async()=>Response.json({error:'unavailable'},{status:503})}),/account-unavailable/);assert.deepEqual(await resolveNativeOwner({storage,fetcher:async()=>Response.json({step:'guest'})}),{kind:'guest',owner:null,remainingMs:0});
});

test('explicit guest handoff carries real model blobs and library data only into its verified first owner',async()=>{
 const f=fixture(),G=f.scope(null);G.local.setItem('user-library','guest private symbols');const db=await open(G.indexedDB,'user-models',db=>db.createObjectStore('records'));await put(db,{name:'guest-model.lib',blob:new Blob(['.subckt original 1 2\nR1 1 2 1000\n.ends'],{type:'text/plain'})});G.freezeWrites();const state={...G.exportStorage(),databaseState:await G.exportDatabases()};G.dispose();const B=f.scope(b);await assert.rejects(B.importGuestState(state,{owner:a}),/owner-required/);assert.equal(B.local.getItem('user-library'),null);const A=f.scope(a);await A.importGuestState(state,{owner:a});assert.equal(A.local.getItem('user-library'),'guest private symbols');const restored=await open(A.indexedDB,'user-models');const record=await get(restored);assert.equal(await record.blob.text(),'.subckt original 1 2\nR1 1 2 1000\n.ends');assert.equal((await B.indexedDB.databases()).length,0);await A.importGuestState(state,{owner:a});assert.equal((await get(restored)).name,'guest-model.lib');A.dispose();B.dispose();
});
test('guest import never overwrites a conflicting owner model or drops the source checkpoint',async()=>{
 const f=fixture(),G=f.scope(null),A=f.scope(a);const guestDB=await open(G.indexedDB,'models',db=>db.createObjectStore('records'));await put(guestDB,{name:'guest content'});G.freezeWrites();const state={...G.exportStorage(),databaseState:await G.exportDatabases()};const ownerDB=await open(A.indexedDB,'models',db=>db.createObjectStore('records'));await put(ownerDB,{name:'A original content'});await assert.rejects(A.importGuestState(state,{owner:a}),/private-import-conflict/);assert.equal((await get(ownerDB)).name,'A original content');assert.equal(state.databaseState[0].stores[0].rows[0].value.name,'guest content');G.dispose();A.dispose();
});
