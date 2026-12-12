import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const puppeteer=createRequire(new URL('../simulator/ui/package.json',import.meta.url))('puppeteer-core');
const base=process.env.ADIGUN_TEST_URL||'http://127.0.0.1:3002';
const browser=await puppeteer.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const report={base,checks:[],errors:[]};
const fixture={bsc:1,name:'unsaved-reset-fixture',sim:{dt:1e-6,speed:1e-3,vRange:10,start:'rest'},parts:[{id:'R1',type:'res',pins:[[0,0],[4,0]],p:{r:1000}}],wires:[],labels:[],probes:[]};
const url=base+'/native/?e2e=1';
async function ready(page){await page.waitForFunction(()=>window.__bsState?.C&&window.__bs,{timeout:30000});}
async function empty(page){await ready(page);assert.deepEqual(await page.evaluate(()=>({parts:window.__bsState.C.root.peek().parts.length,wires:window.__bsState.C.root.peek().wires.length,tabs:window.__bsState.C.docs.peek().length,dirty:window.__bsState.C.dirty.peek()})),{parts:0,wires:0,tabs:1,dirty:false});}
async function edit(page){
 await page.evaluate(doc=>{window.__bs.openDocJson(doc,'unsaved-reset-fixture.bsc');window.__bsState.C.applyOps({op:'set',id:'R1',key:'r',value:2000});},fixture);
 await page.click('.dt-l'); // Real user activation is required by browsers for beforeunload prompts.
 assert.equal(await page.evaluate(()=>window.__bsState.C.dirty.peek()),true);
}
function dialogOnce(page,accept){return new Promise((resolve,reject)=>{
 const timer=setTimeout(()=>reject(Error('Expected unsaved-work browser prompt')),15000);
 page.once('dialog',async dialog=>{try{assert.equal(dialog.type(),'beforeunload');await(accept?dialog.accept():dialog.dismiss());clearTimeout(timer);resolve();}catch(error){clearTimeout(timer);reject(error);}});
});}
try{
 let page=await browser.newPage();page.on('pageerror',error=>report.errors.push(error.message));
 await page.evaluateOnNewDocument(doc=>{
  if(localStorage.getItem('adigun-reset-test.seeded'))return;
  localStorage.setItem('adigun-reset-test.seeded','yes');
  localStorage.setItem('adigun-reset-test.preference','preserve');
  localStorage.setItem('bspice.autosave.v1.old-tab',JSON.stringify({time:Date.now(),docs:[{title:'stale.bsc',path:null,text:JSON.stringify(doc)}]}));
  localStorage.setItem('bspice.session.v1',JSON.stringify({v:1,time:Date.now(),active:0,tabs:[{kind:'copy',title:'stale.bsc',path:null,dirty:true,text:JSON.stringify(doc)}]}));
  localStorage.setItem('bspice.autosave.failed','old failed copy');localStorage.setItem('bspice.autosave.kept','old crash copy');
 },fixture);
 await page.goto(url,{waitUntil:'networkidle2',timeout:60000});await empty(page);
 assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage).filter(key=>key==='bspice.session.v1'||key.startsWith('bspice.autosave.'))),[]);
 assert.equal(await page.evaluate(()=>localStorage.getItem('adigun-reset-test.preference')),'preserve');
 assert.ok(!await page.evaluate(()=>window.__bs.commands().some(c=>['file.restoreSession','file.recoverKept','file.closeWithoutAsking'].includes(c.id))));
 report.checks.push({name:'Fresh hosted Studio is empty, purges stale copies, preserves unrelated settings and exposes no recovery toggle',passed:true});
 await edit(page);await page.waitForFunction(()=>document.body.innerText.includes('Save your project before refreshing or closing this tab'));
 await new Promise(resolve=>setTimeout(resolve,1700));
 assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage).filter(key=>key==='bspice.session.v1'||key.startsWith('bspice.autosave.'))),[]);
 report.checks.push({name:'First edit warns to save and no project recovery copy is written',passed:true});
 let prompted=dialogOnce(page,false);const cancelled=page.reload({waitUntil:'domcontentloaded',timeout:5000}).catch(()=>null);await prompted;await cancelled;
 assert.equal(await page.evaluate(()=>window.__bsState.C.root.peek().parts[0].p.r),2000);
 report.checks.push({name:'Cancelling refresh keeps the edited circuit intact',passed:true});
 prompted=dialogOnce(page,true);await Promise.all([page.reload({waitUntil:'networkidle2',timeout:60000}),prompted]);await empty(page);
 report.checks.push({name:'Confirming refresh starts one clean empty document',passed:true});
 await edit(page);await page.click('.dt-x[aria-label^="Close "]');await page.waitForSelector('.dt-ask');await page.click('.dt-cancel');
 assert.equal(await page.evaluate(()=>window.__bsState.C.root.peek().parts.length),1);
 await page.click('.dt-x[aria-label^="Close "]');await page.click('.dt-ask button[title="Close and lose the unsaved changes"]');await empty(page);
 report.checks.push({name:'Circuit-tab close offers Save/Don’t save/Cancel; discard leaves an empty canvas',passed:true});
 await edit(page);prompted=dialogOnce(page,true);const closed=new Promise(resolve=>page.once('close',resolve));await page.close({runBeforeUnload:true});await prompted;await closed;
 page=await browser.newPage();page.on('pageerror',error=>report.errors.push(error.message));await page.goto(url,{waitUntil:'networkidle2',timeout:60000});await empty(page);
 report.checks.push({name:'Browser-tab close warns and a reopened tab cannot recover the discarded circuit',passed:true});
 await page.goto(base+'/#studio',{waitUntil:'networkidle2',timeout:60000});
 let frame=await(await page.waitForSelector('#native-studio[src]')).contentFrame();
 await frame.waitForFunction(()=>window.__bs,{timeout:30000});
 await frame.evaluate(doc=>{window.__bs.openDocJson(doc,'hosted-reset-fixture.bsc');window.__bs.select(['R1']);window.__bs.run('edit.delete');},fixture);
 await frame.click('.dt-l');assert.match(await frame.$eval('.dt-l',el=>el.textContent),/•/);
 prompted=dialogOnce(page,true);await Promise.all([page.reload({waitUntil:'networkidle2',timeout:60000}),prompted]);
 frame=await(await page.waitForSelector('#native-studio[src]')).contentFrame();await frame.waitForFunction(()=>window.__bs,{timeout:30000});
 assert.match(await frame.$eval('.dt-l',el=>el.textContent),/untitled/);assert.doesNotMatch(await frame.$eval('.dt-l',el=>el.textContent),/•|reset-fixture/);
 assert.equal(await frame.evaluate(()=>window.__bs.firstPartOfType(['res'])),null);
 report.checks.push({name:'Refreshing the corporate /#studio page propagates the native save warning and returns to a blank canvas',passed:true});
 assert.deepEqual(report.errors,[]);console.log(JSON.stringify(report,null,2));
}finally{await browser.close();mkdirSync('.work',{recursive:true});writeFileSync('.work/workspace-reset-browser.json',JSON.stringify(report,null,2));}
