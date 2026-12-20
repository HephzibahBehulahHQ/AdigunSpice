const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs');
// Exercise the standard download fallback on Chromium without native picker dialogs.
const errors=[];
fs.mkdirSync('.work',{recursive:true});
const circuit={bsc:1,name:'Fixed native divider acceptance',sim:{dt:1e-6,speed:1e-3,vRange:10,start:'rest'},parts:[{id:'V1',type:'vdc',pins:[[0,0],[0,4]],p:{v:5}},{id:'R1',type:'res',pins:[[0,0],[8,0]],p:{r:1000}},{id:'R2',type:'res',pins:[[8,0],[8,4]],p:{r:1000}},{id:'GND1',type:'gnd',pins:[[0,4]]}],wires:[[0,4,8,4]],labels:[{name:'OUT',at:[8,0]}],probes:[{label:'V OUT',kind:'v',at:[8,0]}]};
(async()=>{
const browser=await chromium.launch({executablePath:'/usr/bin/chromium', args:['--no-sandbox']});
try {
 const p=await browser.newPage({viewport:{width:1440,height:960}});
 await p.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker});p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:3001/#studio',{waitUntil:'domcontentloaded'});
 const frame=await(await p.waitForSelector('#native-studio[src]')).contentFrame();
 await frame.waitForSelector('.menu');
 const menus=frame.locator('.mbtn');
 assert.equal(await menus.count(),9);
 const canvas=await frame.locator('canvas').first().boundingBox();
 for(const item of await menus.all()){
   await item.click(); await p.waitForTimeout(70);
   assert.ok((await frame.locator('.menu').first().innerText()).split('\n').length>11);
   assert.deepEqual(await frame.locator('canvas').first().boundingBox(),canvas);
   await p.keyboard.press('Escape');
 }
 await frame.goto('http://127.0.0.1:3001/native/?e2e=1',{waitUntil:'domcontentloaded'});
 await frame.waitForFunction(()=>window.__bs&&window.__bsState);
 await frame.evaluate(doc=>window.__bs.openDocJson(doc,'divider.bsc'),circuit);
 await frame.waitForFunction(()=>window.__bsState.S.engineName.value==='wasm');
 await frame.evaluate(()=>window.__bsState.C.applyOps({op:'set',id:'R2',key:'r',value:2000}));
 await frame.evaluate(()=>window.__bs.runAnalysis('op'));
 const result=await frame.evaluate(()=>window.__bs.A.analysisResult.value.op.rows.find(x=>/OUT/.test(x.name)&&x.unit==='V').value);
 console.log('Result',result); assert.ok(Math.abs(result-10/3)<1e-6);
 const saved=p.waitForEvent('download',{timeout:12500}).catch(()=>null);
 await frame.evaluate(()=>window.__bs.run('file.save'));

 const file=await saved;
 if(file){await file.saveAs('.work/saved.bsc');console.log('saved',file.suggestedFilename());}
 const demo=JSON.parse(fs.readFileSync('native/examples/basics/capacitive-divider-with-leakage-dc-vs-ac-split.bsc'));
 await frame.evaluate(doc=>window.__bs.openDocJson(doc,'AC.bsc'),demo);
 await frame.evaluate(()=>window.__bsState.S.play());

 await frame.waitForFunction(()=>window.__bsState.S.time.value>.12);
 const traces=await frame.evaluate(()=>{let s=window.__bsState.S; s.pause();const data=s.traceSlice([-.004,0],1024);return [data.x.length,data.v.map(x=>Math.max(...x)-Math.min(...x))]});
 console.log('traces', traces); assert.ok(traces[0]>30);assert.ok(Math.abs(traces[1][0]-4)<.15);assert.ok(Math.abs(traces[1][1]-1)<.25);
 assert(file);await p.close();
 const p2=await browser.newPage();
 await p2.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker});
 await p2.goto('http://127.0.0.1:3001/native/?e2e=1',{waitUntil:'domcontentloaded'});
 await p2.waitForFunction(()=>window.__bs&&window.__bsState);
 assert.equal(await p2.evaluate(()=>window.__bsState.C.doc.value.parts.length),0);
 const choose=p2.waitForEvent('filechooser');
 await p2.evaluate(()=>{window.__bs.run('file.open')});
 await (await choose).setFiles('.work/saved.bsc');
 await p2.waitForFunction(()=>window.__bsState.C.doc.value.parts.some(x=>x.id==='R2'&&x.p.r===2000));
 assert.deepEqual(errors,[]);
 console.log('PASS all nine menus, WASM edit, scope traces and downloaded circuit reopen');
}finally{await browser.close()}})()
