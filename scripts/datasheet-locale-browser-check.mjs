import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
const puppeteer=createRequire(new URL('../simulator/ui/package.json',import.meta.url))('puppeteer-core');
const base=process.env.ADIGUN_TEST_URL||'http://127.0.0.1:3003';
const words=JSON.parse(readFileSync(new URL('../simulator/ui/src/i18n/native-messages.json',import.meta.url)));
const records=JSON.parse(readFileSync(new URL('../simulator/ui/src/panels/library/datasheet-mismatch.json',import.meta.url))).records;
const record=records.find(r=>r.mpn==='BAT54'&&r.modelVendor==='Diotec Semiconductor');assert.ok(record);
const doc={bsc:1,name:'Datasheet display acceptance',sim:{dt:1e-6,speed:1e-3,vRange:10,start:'rest'},parts:[{id:'D1',type:'diode',pins:[[0,0],[4,0]],p:{model:'BAT54',modelId:'a3a28a0011afbf65'}}],wires:[],labels:[],probes:[]};
const browser=await puppeteer.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const report={base,checks:[],errors:[]};
try{
 const page=await browser.newPage();await page.setViewport({width:1920,height:1000});page.on('pageerror',e=>report.errors.push(e.message));
 await page.goto(base,{waitUntil:'networkidle2',timeout:60000});await page.click('#studio-link');const frame=await(await page.waitForSelector('#native-studio[src]')).contentFrame();
 await frame.goto(base+'/native/?e2e=1',{waitUntil:'networkidle2',timeout:60000});await frame.waitForFunction(()=>window.__bsState&&window.__bs);
 await frame.evaluate(async doc=>{await window.__bs.openDocJson(doc,'datasheet.bsc');window.__bs.select(['D1']);},doc);
 await frame.waitForSelector('[data-ds-note]');const before=await frame.evaluate(()=>JSON.stringify(window.__bsState.C.doc.value));
 for(const language of ['en','de','yo','pcm']){
  await page.click('[data-hb-control=language]');await page.click(`.hb-language-choices [lang="${language}"]`);await frame.waitForFunction(lang=>document.documentElement.lang===lang,{},language);
  assert.equal(await frame.$eval('[data-ds-note] .dsn-h b',n=>n.textContent),words['Differs from the {vendor} datasheet'][language].replace('{vendor}',()=>record.datasheet.vendor));
  assert.ok((await frame.$eval('.insp-head [data-ds-mark]',n=>n.title)).includes(record.datasheet.document));
  assert.equal(await frame.$eval('.insp-head [data-ds-mark]',n=>n.textContent),words['≠ datasheet'][language]);
  const lines=await frame.$$eval('[data-ds-note] li',nodes=>nodes.map(n=>n.textContent));
  assert.equal(lines.length,record.figures.length);for(let i=0;i<lines.length;i++){assert.ok(lines[i].includes(record.figures[i].condition));assert.ok(lines[i].includes(record.figures[i].unit));}
  for(const width of [1280,1920]){
   await page.setViewport({width,height:1000});await frame.$eval('[data-ds-note]',n=>n.scrollIntoView({block:'nearest'}));
   assert.ok(await frame.$eval('[data-ds-note]',n=>{const r=n.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&n.scrollWidth<=n.clientWidth;}));
  }
  assert.equal(await frame.evaluate(()=>JSON.stringify(window.__bsState.C.doc.value)),before);
  report.checks.push({language,noteAndTooltip:true,canonicalConditions:true,documentPreserved:true,widths:[1280,1920]});
 }
 await frame.evaluate(()=>window.__bsState.C.applyOps({op:'set',id:'D1',key:'modelText',value:'.model BAT54 D(Is=1e-9)'}));await frame.waitForFunction(()=>!document.querySelector('[data-ds-note]'));
 assert.equal(await frame.evaluate(()=>window.__bsState.C.doc.value.parts[0].p.modelText),'.model BAT54 D(Is=1e-9)');
 report.checks.push({editedModelHidesVendorMismatch:true});assert.deepEqual(report.errors,[]);console.log(JSON.stringify(report,null,2));
}finally{await browser.close();mkdirSync('.work',{recursive:true});writeFileSync('.work/datasheet-locales.json',JSON.stringify(report,null,2));}
