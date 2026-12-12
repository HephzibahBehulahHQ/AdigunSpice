import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
const puppeteer=createRequire(new URL('../simulator/ui/package.json',import.meta.url))('puppeteer-core');
const base=process.env.ADIGUN_TEST_URL||'http://127.0.0.1:3003';
const words=JSON.parse(readFileSync(new URL('../simulator/ui/src/i18n/native-messages.json',import.meta.url)));
const fixture=JSON.parse(readFileSync(new URL('../simulator/parts/library/2n3906.bspart',import.meta.url)));
fixture.identity.mpn='2N3906-$&-{name}';fixture.identity.description='Literal user description <b>unchanged</b>';
const file='locale-$&-{name}.bspart',text=JSON.stringify(fixture);
const browser=await puppeteer.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const report={base,checks:[],errors:[]};
try{
 const page=await browser.newPage();await page.setViewport({width:1920,height:1000});page.on('pageerror',e=>report.errors.push(e.message));
 await page.goto(base,{waitUntil:'networkidle2',timeout:60000});
 await page.evaluate(async({file,text})=>{await new Promise((resolve,reject)=>{
  const request=indexedDB.open('betterspice-parts',1);request.onupgradeneeded=()=>request.result.createObjectStore('files',{keyPath:'file'});
  request.onerror=()=>reject(request.error);request.onsuccess=()=>{const db=request.result,tx=db.transaction('files','readwrite');tx.objectStore('files').put({file,text,mtime:Date.now()});tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>reject(tx.error);};
 });},{file,text});
 await page.click('#studio-link');const frame=await(await page.waitForSelector('#native-studio[src]')).contentFrame();
 await frame.goto(base+'/native/?e2e=1',{waitUntil:'networkidle2',timeout:60000});await frame.waitForFunction(()=>window.__bsState&&window.__bs);
 await frame.waitForFunction(name=>[...document.querySelectorAll('.cat .cl')].some(n=>n.textContent===name),{},'My parts');
 await frame.$$eval('.cat',nodes=>nodes.find(n=>n.querySelector('.cl')?.textContent==='My parts').click());
 await frame.waitForSelector('.myparts .urow');
 const before=await frame.evaluate(()=>JSON.stringify(window.__bsState.C.doc.value));
 for(const language of ['en','de','yo','pcm']){
  await page.click('[data-hb-control=language]');await page.click(`.hb-language-choices [lang="${language}"]`);
  await frame.waitForFunction(lang=>document.documentElement.lang===lang,{},language);
  assert.equal(await frame.$eval('.myparts h5 span',n=>n.textContent),words['My parts'][language]);
  assert.deepEqual(await frame.$$eval('.myparts .uhead button',nodes=>nodes.map(n=>n.textContent)),[words['New symbol…'][language],words['New part…'][language]]);
  const row=await frame.$('.myparts .urow:not(.lib)');
  assert.equal(await row.$eval('b',n=>n.textContent),fixture.identity.mpn);
  assert.ok((await row.$eval('.d',n=>n.textContent)).includes(fixture.identity.description));
  assert.equal(await row.$eval('.mrow',n=>n.title),words['Place {name} ({file})'][language].replace(/\{(name|file)\}/g,(_,key)=>key==='name'?fixture.identity.mpn:file));
  assert.deepEqual(await row.$$eval('.uact button',nodes=>nodes.map(n=>n.textContent)),['Edit part','Edit symbol','Remove'].map(k=>words[k][language]));
  for(const width of [1280,1920]){
   await page.setViewport({width,height:1000});
   for(const action of await row.$$('.uact button')){
    await action.evaluate(n=>n.scrollIntoView({block:'nearest'}));
    const hit=await action.evaluate(n=>{const r=n.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));});
    assert.ok(hit,language+' action remains within viewport and reachable at '+width);
   }
  }
  await row.$eval('.uact button:last-child',n=>n.click());
  assert.equal(await row.$eval('.uact button:last-child',n=>n.textContent),words.Confirm[language]);
  assert.equal(await frame.evaluate(()=>JSON.stringify(window.__bsState.C.doc.value)),before);
  await frame.evaluate(()=>new Promise(r=>setTimeout(r,4100)));
  report.checks.push({language,translatedControls:true,literalPartData:true,confirmation:true,documentPreserved:true});
 }
 const row=await frame.$('.myparts .urow:not(.lib)');await row.$eval('.uact button:last-child',n=>n.click());await row.$eval('.uact button:last-child',n=>n.click());
 await frame.waitForFunction(()=>!document.querySelector('.myparts .urow:not(.lib)'));
 assert.equal(await frame.evaluate(()=>JSON.stringify(window.__bsState.C.doc.value)),before);
 const saved=await page.evaluate(file=>new Promise((resolve,reject)=>{const r=indexedDB.open('betterspice-parts',1);r.onsuccess=()=>{const db=r.result,q=db.transaction('files').objectStore('files').get(file);q.onsuccess=()=>{db.close();resolve(q.result??null);};q.onerror=()=>reject(q.error);};r.onerror=()=>reject(r.error);}),file);
 assert.equal(saved,null);report.checks.push({actualConfirmedRemoval:true,documentPreserved:true});assert.deepEqual(report.errors,[]);
 console.log(JSON.stringify(report,null,2));
}finally{await browser.close();mkdirSync('.work',{recursive:true});writeFileSync('.work/my-parts-locales.json',JSON.stringify(report,null,2));}
