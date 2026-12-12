import { createRequire } from 'node:module';
const puppeteer = createRequire(new URL('../simulator/ui/package.json', import.meta.url))('puppeteer-core');
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
const base = process.env.ADIGN_TEST_URL || 'http://127.0.0.1:3000';
const browser = await puppeteer.launch({ executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium', headless:true, args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader'] });
const results = { checks:[], errors:[], failedResources:[] };
const divider = { bsc:1, name:'AdigunSpice acceptance divider', sim:{dt:1e-6,speed:1e-3,vRange:10,start:'rest'}, parts:[{id:'V1',type:'vdc',pins:[[0,0],[0,4]],p:{v:5}},{id:'R1',type:'res',pins:[[0,0],[8,0]],p:{r:1000}},{id:'R2',type:'res',pins:[[8,0],[8,4]],p:{r:1000}},{id:'GND1',type:'gnd',pins:[[0,4]]}],wires:[[0,4,8,4]],labels:[{name:'OUT',at:[8,0]}],probes:[{label:'V OUT',kind:'v',at:[8,0]}] };
const page = await browser.newPage();
page.on('pageerror', e => results.errors.push(String(e)));
page.on('response', r => { if (r.status() >= 400 && new URL(r.url()).origin === new URL(base).origin) results.failedResources.push({url:r.url(),status:r.status()}); });
try {
 await page.setViewport({width:1440,height:1000});
 await page.goto(base, {waitUntil:'networkidle2',timeout:60000});
 assert.equal(await page.title(), 'Adigun Spice — Live circuit simulation');
 assert.equal(await page.$$eval('.foundation-header .brand', nodes => nodes.length), 5);
 await page.click('#studio-link');
 await page.waitForSelector('#native-studio[src]');
 let frame = await (await page.$('#native-studio')).contentFrame();
 await frame.goto(base + '/native/?e2e=1', {waitUntil:'networkidle2',timeout:60000});
 await frame.waitForFunction(() => window.__bs && window.__bsState, {timeout:30000});
 const identity = await frame.$eval('.menu .mark', el => ({text:el.textContent.trim(), label:el.querySelector('[aria-label]')?.getAttribute('aria-label')}));
 assert.equal(identity.text,'Adigun Spice');
 assert.equal(identity.label,'Adigun Spice');
 assert.ok(!await frame.evaluate(() => document.body.innerText.includes('BetterSPICE')),'Studio product branding contains no upstream product name');
 await frame.evaluate(() => window.__bs.run('help.about'));
 await frame.waitForSelector('[aria-label="About Adigun Spice"]');
 assert.match(await frame.$eval('[data-upstream-credit]',el=>el.textContent),/Derived from BetterSPICE/);
 await frame.evaluate(() => window.__bs.run('escape'));
 results.checks.push({name:'Adigun Spice text wordmark and About identity; original license credit retained',passed:true});
 await frame.evaluate(async doc => { window.__bs.run('escape'); await window.__bs.openDocJson(doc,'acceptance.bsc'); }, divider);
 await frame.waitForFunction(() => window.__bsState.S.engineName.value === 'wasm', {timeout:30000});
 await frame.evaluate(() => window.__bs.runAnalysis('op'));
 const first = await frame.evaluate(() => ({result:window.__bs.A.analysisResult.value, error:window.__bs.A.analysisError.value}));
 assert.equal(first.error, null);
 assert.equal(first.result.kind, 'op');
 const output = first.result.op.rows.find(r => /OUT/.test(r.name) && r.unit === 'V');
 assert.ok(output, JSON.stringify(first));
 assert.ok(Math.abs(output.value - 2.5) < 1e-6, JSON.stringify(output));
 results.checks.push({name:'Native Rust/WASM operating point, 5 V divider',expected:2.5,actual:output.value});
 await frame.evaluate(() => window.__bsState.C.applyOps({op:'set',id:'R2',key:'r',value:2000}));
 await frame.evaluate(() => window.__bs.runAnalysis('op'));
 const edited = await frame.evaluate(() => window.__bs.A.analysisResult.value.op.rows.find(r => /OUT/.test(r.name) && r.unit === 'V').value);
 assert.ok(Math.abs(edited - 10/3) < 1e-6);
 results.checks.push({name:'Edit actual resistor and solve again',expected:10/3,actual:edited});
 await page.click('#home-link');
 await page.click('#studio-link');
 assert.equal(await frame.evaluate(() => window.__bsState.C.doc.value.parts.find(p => p.id === 'R2').p.r),2000);
 results.checks.push({name:'Landing/Studio round trip preserves edited document',passed:true});
 for (const viewport of [{width:1440,height:1000},{width:1280,height:720},{width:390,height:844},{width:844,height:390}]) {
  await page.setViewport(viewport);
  for (const expanded of [false,true]) {
   await page.evaluate(open => { document.querySelector('.foundation-footer details').open = open; }, expanded);
   const bounds = await page.evaluate(() => {
    const b = s => { const r = document.querySelector(s).getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height}; };
    return {header:b('.foundation-header'),studio:b('#studio-content'),footer:b('.foundation-footer'),scrollWidth:document.documentElement.scrollWidth,width:innerWidth,height:innerHeight};
   });
   assert.ok(bounds.studio.y >= bounds.header.bottom-1,JSON.stringify(bounds));
   assert.ok(bounds.studio.bottom <= bounds.footer.y+1,JSON.stringify(bounds));
   assert.ok(bounds.footer.bottom <= bounds.height+1,JSON.stringify(bounds));
   assert.ok(bounds.scrollWidth <= bounds.width+1,JSON.stringify(bounds));
   assert.ok(bounds.studio.height > 100,JSON.stringify(bounds));
   const hit = await page.evaluate(() => {
    const f=document.querySelector('#native-studio'),r=f.getBoundingClientRect();
    return [[r.left+3,r.top+3],[r.right-3,r.top+3],[r.left+3,r.bottom-3],[r.right-3,r.bottom-3]].every(([x,y])=>document.elementFromPoint(x,y)===f);
   });
   assert.ok(hit,'All four native workspace corners remain reachable');
  }
  results.checks.push({name:'Header, footer and native workspace bounds/hit targets',viewport,passed:true});
 }
 await page.setViewport({width:1440,height:1000});
 await page.evaluate(() => {document.querySelector('.foundation-footer details').open=false});
 mkdirSync('.work',{recursive:true});
 await page.screenshot({path:'.work/native-studio.png'});
 assert.deepEqual(results.errors,[]);
 assert.deepEqual(results.failedResources,[]);
 console.log(JSON.stringify(results,null,2));
} finally {
 mkdirSync('.work',{recursive:true});writeFileSync('.work/browser-results.json',JSON.stringify(results,null,2));
 await browser.close();
}
