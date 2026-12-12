import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const puppeteer=createRequire(new URL('../simulator/ui/package.json',import.meta.url))('puppeteer-core');
const base=process.env.ADIGUN_TEST_URL||'http://127.0.0.1:3002';
const repository='https://github.com/HephzibahBehulahHQ/AdigunSpice';
const browser=await puppeteer.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const report={base,checks:[],errors:[]};
try{
 const page=await browser.newPage();await page.setViewport({width:1920,height:1000});page.on('pageerror',error=>report.errors.push(error.message));
 for(const [label,path] of [['Calculators','/calculators/'],['Tutorials','/tutorials/'],['All features','/features/'],['Manual','/manual/']]){
  await page.goto(base,{waitUntil:'networkidle2',timeout:60000});
  await Promise.all([page.waitForNavigation({waitUntil:'networkidle2',timeout:60000}),page.click(`.product-nav-links a[href="${path}"]`)]);
  assert.equal(new URL(page.url()).origin,new URL(base).origin,label);
  assert.equal(new URL(page.url()).pathname,path,label);
  assert.match(await page.$eval('.foundation-header .product-name',el=>el.textContent),/Adigun Spice/);
  assert.doesNotMatch(await page.title(),/Better\s*SPICE/i);
  assert.equal(await page.$('header.top .mark img[alt*="Better"]'),null);
  report.checks.push({name:`${label} click stays on the local Adigun Spice page`,url:page.url(),passed:true});
 }
 await page.goto(base,{waitUntil:'networkidle2',timeout:60000});
 const links=await page.$$eval('a[href*="github"]',nodes=>nodes.map(el=>el.href));
 assert.ok(links.length>1);assert.ok(links.every(url=>url===repository||url.startsWith(repository+'/')),JSON.stringify(links));
 const popup=new Promise(resolve=>page.once('popup',resolve));await page.click('.product-nav-github');const target=await popup;
 await target.waitForFunction(expected=>location.href.startsWith(expected),{timeout:30000},repository);
  await target.waitForFunction(()=>document.title.includes('AdigunSpice'),{timeout:30000});
 assert.ok(target.url()===repository||target.url().startsWith(repository+'/'));await target.close();
 report.checks.push({name:'GitHub menu actually opens the Adigun Spice repository; every homepage GitHub link is product-owned',links:links.length,passed:true});
 assert.deepEqual(report.errors,[]);console.log(JSON.stringify(report,null,2));
}finally{await browser.close();mkdirSync('.work',{recursive:true});writeFileSync('.work/menu-navigation-browser.json',JSON.stringify(report,null,2));}
