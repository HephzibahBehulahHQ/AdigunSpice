// Real browser persistence/concurrency checks. Isolated origin/profile; no provider calls.
import { createServer } from 'node:http';
import { createRequire, stripTypeScriptTypes } from 'node:module';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const puppeteer=createRequire(new URL('../simulator/ui/package.json',import.meta.url))('puppeteer-core');
const source=stripTypeScriptTypes(readFileSync(new URL('../simulator/ui/src/accounts/installation.ts',import.meta.url),'utf8'));
const server=createServer((req,res)=>{
  res.setHeader('Cache-Control','no-store');
  if(req.url==='/identity.js'){res.writeHead(200,{'Content-Type':'text/javascript'}).end(source);return;}
  res.writeHead(200,{'Content-Type':'text/html'}).end('<!doctype html><title>Account client persistence test</title>');
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port;
let browser;
const report={checks:[],errors:[]};
try {
  browser=await puppeteer.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
  const pages=await Promise.all(Array.from({length:8},async()=>{
    const page=await browser.newPage();page.on('pageerror',error=>report.errors.push(error.message));await page.goto(base);return page;
  }));
  const ids=await Promise.all(pages.map(page=>page.evaluate(async()=>{
    const {createInstallationIdentity}=await import('/identity.js');
    return createInstallationIdentity()();
  })));
  assert.equal(new Set(ids).size,1);assert.match(ids[0],/^[a-f0-9-]{36}$/);
  report.checks.push({name:'Eight simultaneous same-origin tabs share one committed installation identifier',passed:true});
  await pages[0].reload();
  const restored=await pages[0].evaluate(async()=>{const {createInstallationIdentity}=await import('/identity.js');return createInstallationIdentity()();});
  assert.equal(restored,ids[0]);
  report.checks.push({name:'Reload reuses the stored identifier',passed:true});
  const failure=await pages[0].evaluate(async()=>{
    const {createInstallationIdentity}=await import('/identity.js');
    let minted=0;const get=createInstallationIdentity({database:null,uuid:()=>{minted++;return crypto.randomUUID();}});
    try { await get(); return {unexpected:true}; } catch(error) { return {error:error.message,minted}; }
  });
  assert.deepEqual(failure,{error:'ACCOUNT_INSTALLATION_STORAGE_REQUIRED',minted:0});
  report.checks.push({name:'Unavailable persistent storage does not mint a disposable identifier',passed:true});
  const corruption=await pages[0].evaluate(async()=>{
    await new Promise((resolve,reject)=>{
      const open=indexedDB.open('adigunspice.corrupt-fixture',1);
      open.onupgradeneeded=()=>open.result.createObjectStore('identity');
      open.onsuccess=()=>{const db=open.result;const tx=db.transaction('identity','readwrite');tx.objectStore('identity').put('corrupt','guest-installation');tx.oncomplete=()=>{db.close();resolve();};tx.onabort=reject;};
      open.onerror=reject;
    });
    const {createInstallationIdentity}=await import('/identity.js');let minted=0;
    try {await createInstallationIdentity({name:'adigunspice.corrupt-fixture',uuid:()=>{minted++;return crypto.randomUUID();}})();return {unexpected:true};}
    catch(error){return {error:error.message,minted};}
  });
  assert.deepEqual(corruption,{error:'ACCOUNT_INSTALLATION_STORAGE_REQUIRED',minted:0});
  report.checks.push({name:'Corrupt persisted identity fails closed without replacement',passed:true});
  assert.deepEqual(report.errors,[]);
  console.log(JSON.stringify(report,null,2));
} finally {
  await browser?.close();await new Promise(resolve=>server.close(resolve));
  mkdirSync('.work',{recursive:true});writeFileSync('.work/account-client-browser.json',JSON.stringify(report,null,2));
}
