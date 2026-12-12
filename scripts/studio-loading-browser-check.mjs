import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const puppeteer=createRequire(new URL('../simulator/ui/package.json',import.meta.url))('puppeteer-core');
const base=process.env.ADIGUN_TEST_URL||'http://127.0.0.1:3002';
const browser=await puppeteer.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const report={base,checks:[],errors:[],legacyImages:[]};
try{
 for(const viewport of [{width:1920,height:1000},{width:390,height:844}]){
  const page=await browser.newPage();await page.setViewport(viewport);await page.setCacheEnabled(false);
  page.on('pageerror',error=>report.errors.push(error.message));
  let hold=true;const pending=[];
  await page.setRequestInterception(true);
  page.on('request',request=>{
   const url=new URL(request.url());
   if(/betterspice-(?:banner|logo)/i.test(url.pathname))report.legacyImages.push(url.pathname);
   if(hold&&request.resourceType()==='script'&&url.pathname.startsWith('/native/assets/'))pending.push(request);
   else void request.continue();
  });
  await page.goto(base,{waitUntil:'networkidle2',timeout:60000});
  const landingMark=await page.$eval('.product-nav-name',el=>({path:el.querySelector('svg path').getAttribute('d'),text:el.textContent.replace(/\s+/g,'')}));
  await page.click('#studio-link');
  async function checkLoading(action){
   const frame=await(await page.waitForSelector('#native-studio[src]')).contentFrame();
   await frame.waitForSelector('#splash',{timeout:30000});
   const initial=await frame.$eval('#splash',el=>({text:el.textContent.replace(/\s+/g,''),images:el.querySelectorAll('img').length,path:el.querySelector('svg path').getAttribute('d'),transition:getComputedStyle(el).transitionDuration}));
   assert.equal(initial.text,'ADIGUNSPICE');assert.equal(initial.text,landingMark.text);assert.equal(initial.path,landingMark.path);assert.equal(initial.images,0);assert.equal(initial.transition,'0.3s');
   assert.equal(await frame.$('.menu .mark'),null,'The check must happen before the native app renders');
   assert.match(frame.url(),/\/native\/\?v=[a-f0-9]{7,40}$/,'Studio HTML needs a release-specific cache key');
   assert.ok(pending.length>0,'Native scripts must actually be held');
   await frame.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   mkdirSync('.work',{recursive:true});if(action==='entry')await page.screenshot({path:`.work/studio-loading-${viewport.width}.png`});
   report.checks.push({action,viewport,beforeApp:true,landingWordmark:true,originalHandoffTiming:true});
   hold=false;await Promise.all(pending.splice(0).map(request=>request.continue().catch(()=>{})));
   await frame.waitForSelector('.menu .mark',{timeout:30000});
   await frame.waitForFunction(()=>!document.getElementById('splash'),{timeout:10000});
   assert.equal(await frame.$eval('.menu .mark',el=>el.textContent.trim()),'Adigun Spice');
  }
  await checkLoading('entry');hold=true;
  await page.reload({waitUntil:'domcontentloaded',timeout:60000});await checkLoading('refresh');
  await page.close();
 }
 assert.deepEqual(report.legacyImages,[]);assert.deepEqual(report.errors,[]);console.log(JSON.stringify(report,null,2));
}finally{await browser.close();mkdirSync('.work',{recursive:true});writeFileSync('.work/studio-loading-browser.json',JSON.stringify(report,null,2));}
