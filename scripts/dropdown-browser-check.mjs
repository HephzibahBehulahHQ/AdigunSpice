import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const puppeteer=createRequire(new URL('../simulator/ui/package.json',import.meta.url))('puppeteer-core');
const base=process.env.ADIGUN_TEST_URL||'http://127.0.0.1:3002';
const browser=await puppeteer.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const report={base,checks:[],errors:[]};
const button=kind=>`[data-hb-control="${kind}"]`;
try{
 for(const viewport of [{width:1920,height:1000},{width:390,height:844},{width:320,height:568}]){
  const page=await browser.newPage();await page.setViewport(viewport);page.on('pageerror',error=>report.errors.push(error.message));
  await page.goto(base,{waitUntil:'networkidle2',timeout:60000});if(viewport.width===1920){await page.click(button('language'));mkdirSync('.work',{recursive:true});await page.screenshot({path:'.work/preference-dropdown.png'});await page.keyboard.press('Escape');}await page.click('#studio-link');
  await page.waitForSelector('#native-studio[src]');
  for(const kind of ['account','language','theme','search']){
   const before=await page.$eval('#native-studio',node=>node.getBoundingClientRect().toJSON());
   await page.click(button(kind));await page.waitForSelector('#hb-utility-panel:not([hidden])');
   assert.ok(await page.$eval('#hb-utility-panel',node=>node.parentElement.classList.contains('hb-utility-shell')));
   if(['language','theme'].includes(kind)){
    const rows=await page.$$eval('#hb-utility-panel .hb-panel-body button',nodes=>nodes.map(node=>{const r=node.getBoundingClientRect();return {left:r.left,top:r.top,bottom:r.bottom,width:r.width};}));
    assert.ok(rows.length>=2);for(let i=1;i<rows.length;i++){assert.ok(Math.abs(rows[i].left-rows[0].left)<1);assert.ok(rows[i].top>=rows[i-1].bottom-1);}
    assert.ok(await page.$eval('#hb-utility-panel',node=>node.classList.contains('hb-choice-dropdown')&&node.getBoundingClientRect().width<=201));
    const selected=await page.$eval('#hb-utility-panel [aria-pressed=true]',n=>n===document.activeElement);assert.ok(selected);
    await page.keyboard.press('End');assert.ok(await page.$eval('#hb-utility-panel .hb-panel-body',n=>n.querySelector('button:last-child')===document.activeElement));
    await page.keyboard.press('Home');assert.ok(await page.$eval('#hb-utility-panel .hb-panel-body',n=>n.querySelector('button:first-child')===document.activeElement));
   }
   const geometry=await page.$eval(button(kind),node=>{const t=node.getBoundingClientRect(),p=node.parentElement.querySelector('#hb-utility-panel').getBoundingClientRect();return {x:t.x+t.width/2,bottom:t.bottom,top:p.top,left:p.left,right:p.right,panelBottom:p.bottom,footer:document.querySelector('.foundation-footer').getBoundingClientRect().top};});
   assert.ok(Math.abs(geometry.top-geometry.bottom-4)<1,JSON.stringify(geometry));
   assert.ok(geometry.left>=0&&geometry.right<=viewport.width&&geometry.panelBottom<=geometry.footer+1);
   assert.deepEqual(await page.$eval('#native-studio',node=>node.getBoundingClientRect().toJSON()),before);
   await page.mouse.move(geometry.x,geometry.bottom+2);await page.evaluate(()=>new Promise(resolve=>setTimeout(resolve,60)));await page.mouse.move(geometry.x,geometry.top+10);
   await page.evaluate(()=>new Promise(resolve=>setTimeout(resolve,250)));assert.equal(await page.$eval('#hb-utility-panel',node=>node.hidden),false,JSON.stringify({kind,viewport,geometry,hover:await page.evaluate(()=>document.querySelector('.hb-utility-shell:hover')?.dataset.hbShell)}));
   await page.mouse.move(2,viewport.height/2);await page.waitForFunction(()=>document.querySelector('#hb-utility-panel').hidden,{timeout:3000});
   await page.click(button(kind));await page.click(button(kind));assert.equal(await page.$eval('#hb-utility-panel',node=>node.hidden),true);
   await page.focus(button(kind));await page.keyboard.press('Enter');await page.keyboard.press('Escape');assert.equal(await page.$eval(button(kind),node=>node===document.activeElement),true);
  }
  await page.click(button('language'));await page.click(button('theme'));await page.evaluate(()=>new Promise(resolve=>setTimeout(resolve,250)));
  assert.equal(await page.$eval('[data-hb-control=theme]',node=>node.getAttribute('aria-expanded')),'true');assert.equal(await page.$$eval('.hb-utility-panel:not([hidden])',nodes=>nodes.length),1);
  await page.click('[data-theme-choice=light]');assert.equal(await page.$eval('#hb-utility-panel',node=>node.hidden),true);
  await page.click(button('language'));await page.click('[lang=de]');assert.equal(await page.$eval('#hb-utility-panel',node=>node.hidden),true);
  await page.click(button('language'));await page.click('[lang=en]');
  report.checks.push({viewport,ownShell:true,anchored:true,gapSafe:true,mouseLeave:true,toggleSwitchEscape:true,noReflow:true,selectionCloses:true});await page.close();
 }
 const page=await browser.newPage();await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true});await page.goto(base,{waitUntil:'networkidle2'});
 const tap=async selector=>{const r=await page.$eval(selector,node=>node.getBoundingClientRect().toJSON());await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);};
 await tap(button('language'));await page.$eval('[data-hb-shell=language]',node=>node.dispatchEvent(new PointerEvent('pointerleave',{pointerType:'touch'})));await page.evaluate(()=>new Promise(resolve=>setTimeout(resolve,250)));assert.equal(await page.$eval('#hb-utility-panel',node=>node.hidden),false);
 await tap(button('language'));assert.equal(await page.$eval('#hb-utility-panel',node=>node.hidden),true);
 await tap(button('theme'));const footer=await page.$eval('.foundation-footer',node=>node.getBoundingClientRect().toJSON());await page.touchscreen.tap(20,footer.y+10);assert.equal(await page.$eval('#hb-utility-panel',node=>node.hidden),true);
 report.checks.push({touchOpenToggleOutside:true,touchLeaveIgnored:true});assert.deepEqual(report.errors,[]);console.log(JSON.stringify(report,null,2));
}finally{await browser.close();mkdirSync('.work',{recursive:true});writeFileSync('.work/dropdown-browser.json',JSON.stringify(report,null,2));}
