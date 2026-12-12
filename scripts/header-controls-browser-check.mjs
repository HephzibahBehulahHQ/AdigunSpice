import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
const puppeteer=createRequire(new URL('../simulator/ui/package.json',import.meta.url))('puppeteer-core');
const vocabulary=JSON.parse(readFileSync(new URL('../simulator/ui/src/i18n/native-messages.json',import.meta.url)));
const base=process.env.ADIGUN_TEST_URL||'http://127.0.0.1:3003';
const browser=await puppeteer.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const divider = { bsc:1, name:'AdigunSpice acceptance divider', sim:{dt:1e-6,speed:1e-3,vRange:10,start:'rest'}, parts:[{id:'V1',type:'vdc',pins:[[0,0],[0,4]],p:{v:5}},{id:'R1',type:'res',pins:[[0,0],[8,0]],p:{r:1000}},{id:'R2',type:'res',pins:[[8,0],[8,4]],p:{r:1000}},{id:'GND1',type:'gnd',pins:[[0,4]]}],wires:[[0,4,8,4]],labels:[{name:'OUT',at:[8,0]}],probes:[{label:'V OUT',kind:'v',at:[8,0]}] };
const report={base,checks:[],errors:[],failedResources:[]};
const page=await browser.newPage();
const control=kind=>`.hb-utility-button[data-hb-control="${kind}"]`;
page.on('pageerror',error=>report.errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith(base))report.failedResources.push(response.url());});
try {
 await page.goto(base,{waitUntil:'networkidle2',timeout:60000});
 assert.ok(await page.$$eval('.hb-utility-button svg',nodes=>nodes.every(node=>node.querySelector('path,circle'))),'Every control must have a drawn icon');
 assert.deepEqual(await page.$$eval('.hb-utility-button',nodes=>nodes.filter(node=>!node.hidden).map(node=>node.dataset.hbControl)),['language','theme']);
 for(const viewport of [{width:1920,height:1000},{width:1280,height:720},{width:390,height:844},{width:320,height:568},{width:844,height:390}]){
  await page.setViewport(viewport);
  for(const kind of ['language','theme']){
   const before=await page.$eval('#landing-content',node=>{const r=node.getBoundingClientRect();return [r.x,r.y,r.width,r.height];});
   await page.click(control(kind));await page.waitForSelector('#hb-utility-panel:not([hidden])');
   const after=await page.$eval('#landing-content',node=>{const r=node.getBoundingClientRect();return [r.x,r.y,r.width,r.height];});assert.deepEqual(after,before,'Opening controls must not reflow content');
   const target=await page.$eval(control(kind),node=>{const r=node.getBoundingClientRect();return {width:r.width,height:r.height,hit:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===node||node.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};});
   assert.ok(target.width>=44&&target.height>=44&&target.hit,JSON.stringify({kind,viewport,target}));
   const bounds=await page.$eval('#hb-utility-panel',node=>{const r=node.getBoundingClientRect();return {left:r.left,right:r.right,bottom:r.bottom,footer:document.querySelector('.foundation-footer').getBoundingClientRect().top,overflow:document.documentElement.scrollWidth>innerWidth};});
   assert.ok(bounds.left>=0&&bounds.right<=viewport.width&&bounds.bottom<=bounds.footer+1&&!bounds.overflow,JSON.stringify({kind,viewport,bounds}));
   await page.keyboard.press('Escape');assert.equal(await page.$eval(control(kind),node=>node===document.activeElement),true);
  }
  report.checks.push({viewport,twoLandingControls:true,overlayNoReflow:true,focusReturn:true,touchTargets:true});
 }
 await page.setViewport({width:1920,height:1000});
 await page.click(control('language'));
 assert.deepEqual(await page.$$eval('.hb-language-choices button',nodes=>nodes.map(node=>node.lang)),['en','de','yo','pcm']);
 for(const locale of ['de','yo','pcm','en']){
  await page.click(`.hb-language-choices [lang="${locale}"]`);
  assert.equal(await page.$eval('html',node=>node.lang),locale);
  assert.equal(await page.$eval(control('theme'),node=>node.getAttribute('aria-label')),{de:'Darstellung',yo:'Àwọ̀ ojú ìwòye',pcm:'Theme',en:'Theme'}[locale]);
  assert.equal(await page.$eval(`.hb-language-choices [lang="${locale}"]`,node=>node.getAttribute('aria-pressed')),'true');
  assert.equal(await page.evaluate(()=>localStorage.getItem('adigunspice.locale')),locale);
  await page.keyboard.press('Escape');await page.click(control('theme'));
  assert.equal(await page.$$eval('.hb-theme-choices button',nodes=>nodes.length),2);
  await page.keyboard.press('Escape');await page.click(control('language'));
 }
 await page.keyboard.press('Escape');report.checks.push({fourLanguages:true,translatedMenus:true,persistentPreference:true});
 await page.click(control('theme'));await page.click('[data-theme-choice=light]');await page.keyboard.press('Escape');
 await page.reload({waitUntil:'networkidle2',timeout:60000});assert.equal(await page.$eval('html',node=>node.dataset.theme),'light');
 await page.click('#studio-link');const frame=await(await page.waitForSelector('#native-studio[src]')).contentFrame();
 await frame.waitForFunction(()=>document.documentElement.dataset.theme==='light');
 await frame.goto(base+'/native/?e2e=1',{waitUntil:'networkidle2',timeout:60000});await frame.waitForFunction(()=>window.__bsState&&window.__bs);
 await page.click(control('search'));await page.type('#hb-search-input','voltage');
 await page.waitForFunction(()=>[...document.querySelectorAll('.hb-search-results a')].some(node=>/voltage/i.test(node.textContent)),{timeout:30000});
 assert.ok(await page.$$eval('.hb-search-results a',nodes=>nodes.every(node=>new URL(node.href).origin===location.origin&&node.target==='_blank')));
 await page.keyboard.press('Escape');report.checks.push({realManualSearch:true,ownedLinks:true});
 await page.click(control('account'));assert.match(await page.$eval('.hb-panel-body',node=>node.textContent),/Sign-in is currently unavailable/);await page.keyboard.press('Escape');
 await frame.evaluate(async doc=>{await window.__bs.openDocJson(doc,'header-controls.bsc');window.__bsState.C.applyOps({op:'set',id:'R2',key:'r',value:2000});},divider);
 const original=await frame.evaluate(()=>JSON.stringify(window.__bsState.C.doc.value));
 assert.deepEqual(await page.$$eval('.hb-utility-button',nodes=>nodes.filter(node=>!node.hidden).map(node=>node.dataset.hbControl)),['account','language','theme','search']);
 await page.click(control('theme'));
 for(const theme of ['light','graphite','slate','gray','dark']){
  if(await page.$eval('#hb-utility-panel',node=>node.hidden))await page.click(control('theme'));
  await page.click(`[data-theme-choice="${theme}"]`);await frame.waitForFunction(value=>document.documentElement.dataset.theme===value,{},theme);
  assert.equal(await frame.evaluate(()=>JSON.stringify(window.__bsState.C.doc.value)),original);
 }
 await page.keyboard.press('Escape');
 await frame.evaluate(()=>window.dispatchEvent(new MessageEvent('message',{origin:'https://foreign.example',source:parent,data:{type:'adigunspice:host-control',action:'theme',value:'light'}})));
 assert.equal(await frame.$eval('html',node=>node.dataset.theme),'dark');
 await frame.evaluate(()=>window.__bs.run('view.theme.light'));
 await page.waitForFunction(()=>document.documentElement.dataset.theme==='light');
 await frame.evaluate(()=>window.dispatchEvent(new MessageEvent('message',{origin:'https://foreign.example',source:parent,data:{type:'adigunspice:host-control',action:'locale',value:'de'}})));
 assert.equal(await frame.$eval('html',node=>node.lang),'en');
 await page.evaluate(()=>document.querySelector('#native-studio').contentWindow.postMessage({type:'adigunspice:host-control',action:'locale',value:'fr'},location.origin));
 await frame.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));assert.equal(await frame.$eval('html',node=>node.lang),'en');
 await page.setViewport({width:1280,height:720});
 for(const [language,file,save] of [['de','Datei','Speichern'],['yo','Fáìlì','Fi pamọ́'],['pcm','File','Save'],['en','File','Save']]){
  await page.click(control('language'));await page.click(`.hb-language-choices [lang="${language}"]`);
  await frame.waitForFunction(value=>document.querySelector('[data-menu=File]').textContent.trim()===value,{},file);
  assert.equal(await frame.$eval('html',node=>node.lang),language);
  await page.keyboard.press('Escape');await frame.click('[data-menu=File]');
  assert.equal(await frame.$eval('[data-cmd="file.save"]',node=>node.querySelector('span:nth-child(2)').textContent),save);
  const fileCommands=await frame.evaluate(()=>window.__bs.commands().filter(command=>command.menu==='File'));
  const labels=await frame.$$eval('.menu [data-cmd]',nodes=>Object.fromEntries(nodes.map(node=>[node.dataset.cmd,node.querySelector('span:nth-child(2)').textContent])));
  for(const command of fileCommands){assert.ok(vocabulary[command.label],`Uncatalogued File command: ${command.label}`);assert.equal(labels[command.id],vocabulary[command.label][language]);}
  assert.ok(await frame.$$eval('.mbtn',nodes=>nodes.every(node=>{const r=node.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth;})),'Localized native menus fit at 1280px');
  mkdirSync('.work',{recursive:true});await frame.evaluate(()=>document.fonts.ready);await page.screenshot({path:`.work/native-menu-${language}.png`});
  await frame.evaluate(()=>window.__bs.run('escape'));
  for(const menu of ['Edit','Simulate','Help','View','Place','Analysis','Tools','Examples']){
   await frame.click(`[data-menu="${menu}"]`);
   const commands=await frame.evaluate(group=>window.__bs.commandObjects().filter(command=>command.menuPath?.startsWith(group+'/')).map(command=>({id:command.id,label:command.label,path:command.menuPath})),menu);
   const rendered=await frame.$$eval('.menu [data-cmd]',nodes=>Object.fromEntries(nodes.map(node=>[node.dataset.cmd,node.querySelector('span:nth-child(2)').textContent])));
   for(const command of commands.filter(command=>command.path.split('/').length===2)){
    assert.ok(vocabulary[command.label],`Uncatalogued ${menu} command: ${command.label}`);assert.equal(rendered[command.id],vocabulary[command.label][language]);
   }
   if(menu==='Simulate'){
    assert.equal(await frame.$eval('.menu .msub-btn span:nth-child(2)',node=>node.textContent),vocabulary.Threads[language]);
    await frame.hover('.menu .msub-btn');await frame.waitForSelector('.menu .msub-drop');
    for(const command of commands.filter(command=>command.id.startsWith('sim.threads.'))){
     const raw=command.path.split('/').at(-1);let expected=raw;
     if(raw.startsWith('Auto ('))expected=vocabulary['Auto ({count})'][language].replace('{count}',raw.match(/\d+/)[0]);
     else if(raw.endsWith('(every core)'))expected=vocabulary['{count} (every core)'][language].replace('{count}',raw.match(/\d+/)[0]);
     assert.equal(await frame.$eval(`[data-cmd="${command.id}"] span:nth-child(2)`,node=>node.textContent),expected);
    }
   }
   if(['View','Place','Analysis'].includes(menu)){
    const groups=[...new Set(commands.filter(command=>command.path.split('/').length>2).map(command=>command.path.split('/')[1]))];
    for(const group of groups){
     assert.ok(vocabulary[group],`Uncatalogued View submenu: ${group}`);
     const buttons=await frame.$$('.menu .msub-btn');const names=await frame.$$eval('.menu .msub-btn span:nth-child(2)',nodes=>nodes.map(node=>node.textContent));
     const index=names.indexOf(vocabulary[group][language]);assert.ok(index>=0);await buttons[index].hover();
     await frame.waitForFunction(label=>[...document.querySelectorAll('.msub-drop')].some(node=>node.getAttribute('aria-label')===label),{},vocabulary[group][language]);
     for(const command of commands.filter(command=>command.path.split('/')[1]===group)){
      const parts=command.path.split('/');const caption=parts.length>3?parts[2]+': '+parts.at(-1):parts.at(-1);assert.ok(vocabulary[caption],`Uncatalogued View child: ${caption}`);
      assert.equal(await frame.$eval(`[data-cmd="${command.id}"] span:nth-child(2)`,node=>node.textContent),vocabulary[caption][language]);
     }
    }
   }
   await frame.hover(`[data-menu="${menu}"]`);await frame.waitForFunction(()=>!document.querySelector('.menu .msub-drop'));
   assert.ok(await frame.$$eval('.menu [data-cmd]:not(:disabled)',nodes=>{
    const node=nodes.at(-1);node.scrollIntoView({block:'nearest'});const r=node.getBoundingClientRect();const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
    return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&(hit===node||node.contains(hit));
   }),`Last ${menu} target stays reachable`);
   await frame.evaluate(()=>window.__bs.run('escape'));
  }
  await frame.click('[data-menu=Place]');await frame.click('[data-cmd="place.res"]');
  await frame.waitForFunction(()=>window.__bsState.C.tool.peek().kind!=='select');
  const canvas=await frame.$('.bs-editor canvas[tabindex]');const box=await canvas.boundingBox();
  await canvas.click({offset:{x:box.width*.65,y:box.height*.65}});
  await frame.waitForFunction(count=>window.__bsState.C.doc.peek().parts.length===count,{},divider.parts.length+1);
  await frame.evaluate(()=>window.__bs.run('escape'));
  const placed=await frame.evaluate(()=>JSON.stringify(window.__bsState.C.doc.peek()));
  const part=JSON.parse(placed).parts.find(part=>!divider.parts.some(original=>original.id===part.id));
  assert.equal(part.type,'res');assert.equal(part.p.r,1000);assert.match(part.id,/^R\d+$/);assert.equal(part.pins.length,2);
  assert.equal(await frame.evaluate(()=>window.__bs.run('edit.undo')),true);
  assert.deepEqual(await frame.evaluate(()=>JSON.parse(JSON.stringify(window.__bsState.C.doc.peek()))),JSON.parse(original));
  assert.equal(await frame.evaluate(()=>window.__bs.run('edit.redo')),true);
  assert.deepEqual(await frame.evaluate(()=>JSON.parse(JSON.stringify(window.__bsState.C.doc.peek()))),JSON.parse(placed));
  assert.equal(await frame.evaluate(()=>window.__bs.run('edit.undo')),true);
  assert.deepEqual(await frame.evaluate(()=>JSON.parse(JSON.stringify(window.__bsState.C.doc.peek()))),JSON.parse(original));
  await page.click(control('search'));await page.click('.hb-panel-body button');await frame.waitForSelector('.pal input');
  assert.equal(await frame.evaluate(()=>window.__bs.run('file.exportNetlistHier')),false);
  await frame.waitForFunction(value=>document.querySelector('.toasts').textContent.includes(value),{},vocabulary['This circuit has no sheets. Add a sheet first.'][language]);
  await frame.type('.pal input',save.normalize('NFD').replace(/\p{M}/gu,''));
  await frame.waitForFunction(value=>[...document.querySelectorAll('.pal .lab')].some(node=>node.textContent===value),{},save);
  await frame.$eval('.pal input',node=>{node.value='';node.dispatchEvent(new Event('input',{bubbles:true}));});
  await frame.type('.pal input','Save');
  await frame.waitForFunction(value=>[...document.querySelectorAll('.pal .lab')].some(node=>node.textContent===value),{},save);
  await frame.$eval('.pal input',node=>{node.value='';node.dispatchEvent(new Event('input',{bubbles:true}));});await frame.type('.pal input','Theme: Dark');
  const themeCaption=vocabulary['Theme: {name} ({note})'][language].replace('{name}',vocabulary.Dark[language]).replace('{note}',vocabulary['near-black, the default'][language]);
  await frame.waitForFunction(value=>[...document.querySelectorAll('.pal .lab')].some(node=>node.textContent===value),{},themeCaption);
  if(language==='yo'){
   await frame.$eval('.pal input',node=>{node.value='<img src=x>$&';node.dispatchEvent(new Event('input',{bubbles:true}));});
   await frame.waitForSelector('.pal .none');
   assert.match(await frame.$eval('.pal .none',node=>node.textContent),/Kò sí èsì/);
   assert.match(await frame.$eval('.pal .none',node=>node.textContent),/<img src=x>\$&/);
   assert.equal(await frame.$('.pal .none img'),null);
  }
  await frame.evaluate(()=>window.__bs.run('escape'));
  assert.equal(await frame.evaluate(()=>JSON.stringify(window.__bsState.C.doc.value)),original);
 }
 report.checks.push({nativeMenusFourLanguages:true,canonicalCommandsAndEditedDraftRetained:true,localizedAndCanonicalSearch:true});
 await page.click(control('search'));await page.click('.hb-panel-body button');await frame.waitForSelector('[role="dialog"]');
 await frame.evaluate(()=>window.__bs.run('escape'));report.checks.push({fiveNativeThemes:true,draftUnchanged:true,rejectedForeignOrigin:true,nativeThemeSync:true,realStudioSearch:true});
 for(const viewport of [{width:320,height:568},{width:390,height:844},{width:2048,height:1000}]){
  await page.setViewport(viewport);
  for(const kind of ['account','language','theme','search']){
   const before=await page.$eval('#native-studio',node=>{const r=node.getBoundingClientRect();return [r.x,r.y,r.width,r.height];});
   await page.click(control(kind));
   const after=await page.$eval('#native-studio',node=>{const r=node.getBoundingClientRect();return [r.x,r.y,r.width,r.height];});assert.deepEqual(after,before);
   assert.ok(await page.$eval('#hb-utility-panel',node=>{const r=node.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=document.querySelector('.foundation-footer').getBoundingClientRect().top+1;}));
   await page.keyboard.press('Escape');
  }
  assert.equal(await frame.evaluate(()=>JSON.stringify(window.__bsState.C.doc.value)),original);
 }
 await page.setViewport({width:1920,height:1000});
 mkdirSync('.work',{recursive:true});await page.screenshot({path:'.work/hb-header-controls-desktop.png'});
 await page.setViewport({width:390,height:844});await page.click(control('language'));await page.screenshot({path:'.work/hb-header-controls-mobile.png'});
 await page.keyboard.press('Escape');await page.click('#home-link');await page.screenshot({path:'.work/hb-header-controls-landing.png'});
 assert.deepEqual(await page.$$eval('.hb-utility-button',nodes=>nodes.filter(node=>!node.hidden).map(node=>node.dataset.hbControl)),['language','theme']);
 const contrast=await page.evaluate(()=>{
  const rgb=color=>color.match(/[\d.]+/g).slice(0,3).map(Number);
  const lum=color=>rgb(color).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
  const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
  const lede=getComputedStyle(document.querySelector('.hero .lede')),body=getComputedStyle(document.body),button=getComputedStyle(document.querySelector('.hero .app-cta'));
  return {text:ratio(lede.color,body.backgroundColor),primary:ratio(button.color,button.backgroundColor)};
 });
 assert.ok(contrast.text>=4.5&&contrast.primary>=4.5,JSON.stringify(contrast));report.checks.push({lightThemeContrast:contrast});
 const warningContext=await browser.createBrowserContext();const warningPage=await warningContext.newPage();
 warningPage.on('pageerror',error=>report.errors.push(error.message));
 await warningPage.evaluateOnNewDocument(()=>localStorage.setItem('adigunspice.locale','de'));
 await warningPage.goto(base+'/native/?e2e=1',{waitUntil:'networkidle2',timeout:60000});
 await warningPage.waitForFunction(()=>window.__bsState&&window.__bs);
 await warningPage.evaluate(async doc=>{await window.__bs.openDocJson(doc,'localized-warning.bsc');window.__bsState.C.applyOps({op:'set',id:'R2',key:'r',value:2000});},divider);
 await warningPage.waitForFunction(value=>document.querySelector('.toasts').textContent.includes(value),{},vocabulary['Save your project before refreshing or closing this tab. Unsaved work is cleared when you leave.'].de);
 await warningContext.close();report.checks.push({allRenderedFileLabelsTranslated:true,editSimulateHelpLabelsTranslated:true,viewLabelsAndSubmenusTranslated:true,registeredMainMenuLabelsTranslated:true,pointerPlacementUndoRedoGeometry:true,themeMetadataTranslated:true,threadCountsRetained:true,menuLastTargetsReachable:true,localizedDisabledCommandHint:true,localizedSaveWarning:true,literalQueryTokens:true});
 assert.deepEqual(report.errors,[]);assert.deepEqual(report.failedResources,[]);console.log(JSON.stringify(report,null,2));
} finally {await browser.close();mkdirSync('.work',{recursive:true});writeFileSync('.work/header-controls-browser.json',JSON.stringify(report,null,2));}
