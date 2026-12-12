// Reproduce a cached pre-navigation stylesheet, then upgrade the same browser without clearing its cache.
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {readFileSync,existsSync,statSync,mkdirSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve,extname,sep} from 'node:path';
import assert from 'node:assert/strict';
const root=resolve(import.meta.dirname,'..');
const output=resolve(root,'dist');
const puppeteer=createRequire(new URL('../simulator/ui/package.json',import.meta.url))('puppeteer-core');
const oldHTML=execFileSync('git',['show','1d58f091:index.html'],{cwd:root,encoding:'utf8',maxBuffer:1024*1024});
const oldCSS=execFileSync('git',['show','92348447:assets/adigun-shell.css'],{cwd:root});
const oldJS=execFileSync('git',['show','92348447:assets/adigun-shell.js'],{cwd:root});
const hits={css:0,js:0};let upgraded=false;
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png','.woff2':'font/woff2','.wasm':'application/wasm'};
const server=createServer((req,res)=>{
 const path=new URL(req.url,'http://fixture').pathname;
 if(path==='/assets/adigun-shell.css'){hits.css++;res.writeHead(200,{'Content-Type':'text/css','Cache-Control':'public,max-age=31536000,immutable'}).end(oldCSS);return;}
 if(path==='/assets/adigun-shell.js'){hits.js++;res.writeHead(200,{'Content-Type':'text/javascript','Cache-Control':'public,max-age=31536000,immutable'}).end(oldJS);return;}
 if(path==='/'&&!upgraded){res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'}).end(oldHTML);return;}
 let file=resolve(output,'.'+path);if(!file.startsWith(output+sep)&&file!==output){res.writeHead(403).end();return;}
 if(existsSync(file)&&statSync(file).isDirectory())file=resolve(file,'index.html');
 if(!existsSync(file)){res.writeHead(404).end();return;}
 res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','Cache-Control':'no-store'}).end(readFileSync(file));
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await puppeteer.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const report={checks:[],errors:[]};
try{
 const page=await browser.newPage();page.on('pageerror',error=>report.errors.push(error.message));await page.setViewport({width:1920,height:1000});
 await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'networkidle2'});
 const stale=await page.$eval('.product-nav-toggle',el=>getComputedStyle(el).display);
 assert.notEqual(stale,'none');report.checks.push({name:'Reproduced the reported desktop menu using an old cached stylesheet',passed:true});
 const primed={...hits};upgraded=true;await page.reload({waitUntil:'networkidle2'});await page.evaluate(()=>document.fonts.ready);
 assert.equal(await page.$eval('.product-nav-toggle',el=>getComputedStyle(el).display),'none');
 assert.equal(await page.$eval('.product-nav-links',el=>getComputedStyle(el).display),'flex');
 const links=await page.$$eval('.product-nav-links>a',nodes=>nodes.map(el=>({text:el.textContent.trim(),decoration:getComputedStyle(el).textDecorationLine,rect:el.getBoundingClientRect().toJSON()})));
 assert.equal(links.length,12);assert.ok(links.every(link=>link.decoration==='none'));
 const centers=links.map(link=>link.rect.y+link.rect.height/2);assert.ok(Math.max(...centers)-Math.min(...centers)<1,'Desktop actions must share one row');
 const nav=await page.$eval('.product-nav',el=>el.getBoundingClientRect().toJSON());assert.ok(links.at(-1).rect.right<=nav.right);
 assert.equal(await page.$eval('.product-nav-name',el=>el.getAttribute('aria-label')),'Adigun Spice');
 const assetURLs=await page.$$eval('link[href*="adigun-shell"],script[src*="adigun-shell"]',nodes=>nodes.map(el=>el.href||el.src));
 for(const path of assetURLs)assert.match(path,/adigun-shell\.[a-f0-9]{12}\.(css|js)$/);
 assert.deepEqual(hits,primed,'The new page must not request the stale canonical asset URLs');
 mkdirSync('.work',{recursive:true});await page.screenshot({path:'.work/navigation-reference-desktop.png',clip:{x:nav.x,y:nav.y,width:nav.width,height:nav.height}});
 report.checks.push({name:'Same cached browser upgrades to a styled single desktop row with new asset filenames',passed:true,assetURLs});
 for(const viewport of [{width:1440,height:900},{width:390,height:844},{width:320,height:568}]){
  await page.setViewport(viewport);
  const mobile=viewport.width<1400;
  assert.equal(await page.$eval('.product-nav-toggle',el=>getComputedStyle(el).display==='none'),!mobile);
  if(mobile){
   const before=await page.$eval('.hero',el=>el.getBoundingClientRect().top);
   await page.click('.product-nav-toggle');assert.equal(await page.$eval('.product-nav-toggle',el=>el.getAttribute('aria-expanded')),'true');
   assert.equal(await page.$eval('.hero',el=>el.getBoundingClientRect().top),before);
   await page.keyboard.press('Escape');assert.equal(await page.$eval('.product-nav-toggle',el=>el.getAttribute('aria-expanded')),'false');
   assert.equal(await page.evaluate(()=>document.activeElement.classList.contains('product-nav-toggle')),true);
  }
  assert.ok(await page.$eval('.product-nav-inner',el=>el.scrollWidth<=el.clientWidth),'Navigation overflow at '+viewport.width);
 }
 report.checks.push({name:'Styled 1440px row and accessible 390px/320px menus preserve layout and focus',passed:true});
 assert.deepEqual(report.errors,[]);console.log(JSON.stringify(report,null,2));
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));mkdirSync('.work',{recursive:true});writeFileSync('.work/navigation-cache-browser.json',JSON.stringify(report,null,2));}
