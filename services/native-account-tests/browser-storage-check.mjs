// Real Chromium Storage/IndexedDB contract; synthetic identities, no provider or product preview.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const require=createRequire(resolve('simulator/ui/package.json'));let launcher;try{launcher=require('puppeteer-core');}catch{launcher=require('playwright-core').chromium;}
const source=await readFile('simulator/ui/src/accounts/privateScope.mjs');
const server=createServer((req,res)=>{res.setHeader('Cache-Control','no-store');if(req.url==='/scope.mjs'){res.setHeader('Content-Type','text/javascript');res.end(source);}else{res.setHeader('Content-Type','text/html');res.end('<!doctype html><title>Fixture-only private storage</title><p>No product/provider data.</p>');}});
await new Promise(res=>server.listen(0,'127.0.0.1',res));const origin=`http://127.0.0.1:${server.address().port}`;
let browser;
try{
 browser=await launcher.launch({executablePath:process.env.CHROMIUM_PATH??'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking']});
 const pages=[];for(const owner of ['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb']){
  const page=await browser.newPage();pages.push(page);if(typeof page.setRequestInterception==='function'){await page.setRequestInterception(true);page.on('request',req=>req.url().startsWith(origin)?req.continue():req.abort());}else await page.route('**/*',route=>route.request().url().startsWith(origin)?route.continue():route.abort());await page.goto(origin);
  await page.evaluate(async owner=>{const {createPrivateScope,installScopeGlobals}=await import('/scope.mjs');const scope=createPrivateScope({owner,local:localStorage,session:sessionStorage,indexedDB});window.scope=scope;installScopeGlobals(window,scope);window.events=[];addEventListener('storage',e=>window.events.push({key:e.key,value:e.newValue}));},owner);
 }
 const [A,B]=pages;
 await A.evaluate(()=>{localStorage.setItem('project-name','A PRIVATE CIRCUIT');sessionStorage.setItem('history','A UNDO');});
 assert.deepEqual(await B.evaluate(()=>({name:localStorage.getItem('project-name'),history:sessionStorage.getItem('history'),keys:Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)),events:window.events})),{name:null,history:null,keys:[],events:[]});
 await A.evaluate(async()=>{window.db=await new Promise((res,rej)=>{const r=indexedDB.open('file-handles',1);r.onupgradeneeded=()=>r.result.createObjectStore('records');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});await new Promise((res,rej)=>{const tx=window.db.transaction('records','readwrite');tx.objectStore('records').put({name:'A private model'},'model');tx.oncomplete=res;tx.onerror=()=>rej(tx.error)});});
 assert.deepEqual(await B.evaluate(async()=>({databases:await indexedDB.databases(),events:window.events})),{databases:[],events:[]});
 assert.deepEqual(await A.evaluate(async()=>({names:(await indexedDB.databases()).map(x=>x.name),name:localStorage.getItem('project-name')})),{names:['file-handles'],name:'A PRIVATE CIRCUIT'});
 assert.equal(await A.evaluate(()=>{window.scope.dispose();try{localStorage.setItem('late-write','A late');return false}catch(e){return e.name==='AbortError'}}),true);
 assert.equal(await A.evaluate(()=>{try{window.db.transaction('records','readwrite');return false}catch(e){return e.name==='AbortError'}}),true);
 await B.evaluate(()=>{localStorage.setItem('project-name','B own circuit');});
 assert.equal(await B.evaluate(()=>localStorage.getItem('project-name')),'B own circuit');
 const guestPage=await browser.newPage();await guestPage.goto(origin);
 assert.equal(await guestPage.evaluate(async()=>{
  const {createPrivateScope}=await import('/scope.mjs'),raw={local:localStorage,session:sessionStorage,indexedDB};
  const G=createPrivateScope({owner:null,guestId:'cccccccc-cccc-4ccc-8ccc-cccccccccccc',...raw});
  const db=await new Promise((res,rej)=>{const r=G.indexedDB.open('handoff-models',1);r.onupgradeneeded=()=>{const store=r.result.createObjectStore('records');store.createIndex('byName','name')};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
  await new Promise((res,rej)=>{const tx=db.transaction('records','readwrite');tx.objectStore('records').put({name:'original.lib',blob:new Blob(['.subckt example 1 2\nR1 1 2 1000\n.ends'])},'model');tx.oncomplete=res;tx.onerror=()=>rej(tx.error)});
  G.freezeWrites();const state={...G.exportStorage(),databaseState:await G.exportDatabases()};G.dispose();
  const A=createPrivateScope({owner:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',...raw});await A.importGuestState(state,{owner:A.owner});
  const saved=await new Promise(res=>{const r=A.indexedDB.open('handoff-models');r.onsuccess=()=>res(r.result)});
  const value=await new Promise(res=>{const r=saved.transaction('records').objectStore('records').get('model');r.onsuccess=()=>res(r.result)});const result=await value.blob.text();A.dispose();return result==='.subckt example 1 2\nR1 1 2 1000\n.ends';
 }),true);

 console.log(JSON.stringify({fixtureOnly:true,realChromiumStorage:true,twoTabs:true,checks:8,guestModelRoundTrip:true,privateAHiddenFromB:true,ownerIDB:true,staleWritesBlocked:true,providerTested:false,nativeAppTested:false}));
}finally{await browser?.close();await new Promise(res=>server.close(res));}
