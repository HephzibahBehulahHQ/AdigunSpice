import {mountSpiceAccess} from './spice-account.mjs?v=dc4411075e668d75';
let openAccount, stopAccountPanel;
// Product-local controls adapted from HB navigation and PowerLab's translated command/help patterns.
// No cross-product runtime, account endpoint, or third-party icon dependency.
const LANGUAGES={en:'English',de:'Deutsch',yo:'Yorùbá',pcm:'Nigerian Pidgin'};
const words={
 'Account':['Konto','Àkọọ́lẹ̀','Account'], 'Language':['Sprache','Èdè','Language'],
 'Settings':['Einstellungen','Ètò','Settings'], 'Search':['Suchen','Wá','Search'], 'Help':['Hilfe','Ìrànlọ́wọ́','Help'],
 'Close':['Schließen','Pa dé','Close'], 'Theme':['Darstellung','Àwọ̀ ojú ìwòye','Theme'],
 'Dark':['Dunkel','Dúdú','Dark'], 'Light':['Hell','Ìmọ́lẹ̀','Light'],
 'Graphite':['Graphit','Gíráfáìtì','Graphite'], 'Slate':['Schiefer','Búlúù àti eérú','Slate'], 'Gray':['Grau','Eérú','Gray'],
 'Choose language':['Sprache wählen','Yan èdè','Choose language'],
 'Header and main Studio menus use your selected language. Some Studio tools and the manual remain in English.':['Kopfzeile und Studio-Hauptmenüs verwenden die gewählte Sprache. Einige Studio-Werkzeuge und das Handbuch sind noch auf Englisch.','Àkọlé àti àkójọ àkọ́kọ́ Studio lo èdè tí o yàn. Àwọn irinṣẹ́ Studio kan àti ìwé ìtọ́sọ́nà ṣì wà ní Gẹ̀ẹ́sì.','Header and main Studio menus go use the language wey you choose. Some Studio tools and manual still dey English for now.'],
 'Not signed in':['Nicht angemeldet','O kò tíì wọlé','You never sign in'],
 'Sign-in is currently unavailable. Your open project stays in Studio. Use File > Save to keep a copy.':['Die Anmeldung ist derzeit nicht verfügbar. Ihr offenes Projekt bleibt im Studio. Speichern Sie eine Kopie über File > Save.','Wíwọlé kò sí lárọ̀ọ́wọ́tó báyìí. Iṣẹ́ rẹ ṣì wà ní Studio. Lo File > Save láti fi ẹ̀dà pamọ́.','Sign-in no dey available now. Your project still dey Studio. Use File > Save to keep one copy.'],
 'Search manual and calculators':['Handbuch und Rechner durchsuchen','Wá nínú ìwé ìtọ́sọ́nà àti àwọn ẹ̀rọ ìṣírò','Search manual and calculators'],
 'Search Studio commands':['Studio-Befehle suchen','Wá àwọn àṣẹ Studio','Search Studio commands'],
 'Search components and models':['Bauteile und Modelle suchen','Wá àwọn èròjà àti àwòṣe','Search components and models'],
 'Results open in a new tab so your circuit stays open.':['Ergebnisse öffnen sich in einem neuen Tab; Ihre Schaltung bleibt geöffnet.','Èsì yóò ṣí ní taabu tuntun kí àyíká iná rẹ lè dúró sílẹ̀.','Results go open for new tab so your circuit go remain open.'],
 'Loading search…':['Suche wird geladen…','Wíwá ń bẹ̀rẹ̀…','Search dey load…'],
 'No results. Try another word.':['Keine Ergebnisse. Versuchen Sie einen anderen Begriff.','Kò sí èsì. Gbìyànjú ọ̀rọ̀ míì.','No result. Try another word.'],
 'Search is unavailable. Try again.':['Suche nicht verfügbar. Versuchen Sie es erneut.','Wíwá kò sí lárọ̀ọ́wọ́tó. Gbìyànjú lẹ́ẹ̀kan sí i.','Search no dey available. Try again.'],
 'Retry':['Erneut versuchen','Gbìyànjú lẹ́ẹ̀kan sí i','Try again'],
 'User manual':['Benutzerhandbuch','Ìwé ìtọ́sọ́nà olùlò','User manual'],
 'Quick start':['Schnellstart','Bẹ̀rẹ̀ ní kíákíá','Quick start'],
 'Tutorials':['Anleitungen','Àwọn ẹ̀kọ́','Tutorials'], 'Calculators':['Rechner','Àwọn ẹ̀rọ ìṣírò','Calculators'],
 'All features':['Alle Funktionen','Gbogbo àwọn iṣẹ́','All features'],
 'Save before refreshing or closing this tab. Unsaved work is cleared.':['Vor dem Neuladen oder Schließen dieses Tabs speichern. Ungespeicherte Arbeit wird gelöscht.','Fi iṣẹ́ pamọ́ kí o tó tún taabu yìí ṣí tàbí pa á dé. Iṣẹ́ tí a kò fi pamọ́ yóò parẹ́.','Save before you refresh or close this tab. Work wey you no save go clear.'],
 'Open Studio →':['Studio öffnen →','Ṣí Studio →','Open Studio →'], '← Landing':['← Startseite','← Ojú ìbẹ̀rẹ̀','← Home'],
 'Live view':['Live-Ansicht','Ìwòye alààyè','Live view'], 'Accuracy':['Genauigkeit','Ìpéye','Accuracy'],
 'Analyses':['Analysen','Àwọn ìtúpalẹ̀','Analyses'], 'Models':['Modelle','Àwọn àwòṣe','Models'],
 'Agents':['Agenten','Àwọn aṣojú','Agents'], 'Run in browser':['Im Browser starten','Ṣí nínú aṣàwákiri','Run for browser'],
 'Manual':['Handbuch','Ìwé ìtọ́sọ́nà','Manual'], 'Download':['Herunterladen','Gba sílẹ̀','Download'],
 'Company & contact':['Unternehmen & Kontakt','Ilé-iṣẹ́ àti ìbánisọ̀rọ̀','Company & contact'],
 'Source':['Quellcode','Kóòdù orísun','Source'], 'License':['Lizenz','Ìwé àṣẹ','License'],
};
Object.assign(words,{"Reference pages also describe upstream features. Here you can edit, simulate and export local circuits. Account/server trial, BOT, cloud, hosted share/MCP/report and desktop packages are not configured.": ["Referenzseiten beschreiben auch Funktionen des Originals. Hier kannst du lokale Schaltungen bearbeiten, simulieren und exportieren. Konto/Server-Testzugang, BOT, Cloud, gehostete Freigabe/MCP/Berichte und Desktop-Pakete sind nicht eingerichtet.", "Àwọn ojú ewé ìtọ́kasí tún ṣàpèjúwe àwọn iṣẹ́ orísun. Níhìn-ín o lè ṣàtúnṣe, ṣàdánwò àti gbé ìyíká abẹ́lé jáde. Àkọọ́lẹ̀/ìgbà àlejò olupin, BOT, cloud, share/MCP/report àti desktop package kò tíì ṣètò.", "Reference pages still describe upstream features. Here you fit edit, simulate and export local circuits. Account/server trial, BOT, cloud, hosted share/MCP/report and desktop packages never dey configured."]});
let locale='en',preferredTheme=null;
try {const saved=localStorage.getItem('adigunspice.locale');if(Object.hasOwn(LANGUAGES,saved))locale=saved;preferredTheme=localStorage.getItem('adigunspice.theme');} catch {}
const themeNames=['dark','graphite','slate','gray','light'];
if(!themeNames.includes(preferredTheme))preferredTheme=null;
const t=key=>locale==='en'?key:words[key]?.[{de:0,yo:1,pcm:2}[locale]]??key;
const frame=document.querySelector('#native-studio');
const header=document.querySelector('.foundation-header');
const icons={
 account:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="9" r="3"/><path d="M6 19v-2a6 6 0 0 1 12 0v2"/>',
 language:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a17 17 0 0 1 0 18 17 17 0 0 1 0-18Z"/>',
 theme:'<path d="m9 3-.8 2.2-2 .9L4 5.7 2 9l1.5 1.8v2.4L2 15l2 3.3 2.2-.4 2 .9L9 21h6l.8-2.2 2-.9 2.2.4 2-3.3-1.5-1.8v-2.4L22 9l-2-3.3-2.2.4-2-.9L15 3Z"/><circle cx="12" cy="12" r="3"/>',
 search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 6 6"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4 2c-1.5 1-1.5 1.5-1.5 2.5M12 17h.01"/>'
};
const toolbar=document.createElement('div');toolbar.className='hb-utilities';toolbar.setAttribute('role','group');toolbar.setAttribute('aria-label','Product controls');
const panel=document.createElement('section');panel.className='hb-utility-panel';panel.id='hb-utility-panel';panel.hidden=true;panel.setAttribute('role','region');
const heading=document.createElement('h2');heading.id='hb-utility-title';panel.setAttribute('aria-labelledby',heading.id);
const close=document.createElement('button');close.type='button';close.className='hb-panel-close';close.textContent='×';
const body=document.createElement('div');body.className='hb-panel-body';panel.append(heading,close,body);
header.append(toolbar);toolbar.append(panel);
let active=null,opener=null,searchRevision=0,requestedTheme=null,leaveTimer;
function cancelLeave(){clearTimeout(leaveTimer);leaveTimer=undefined;}
const triggers=new Map();
function persist(key,value){try{localStorage.setItem('adigunspice.'+key,value);}catch{}}
function hide(restore=false){stopAccountPanel?.();stopAccountPanel=undefined;cancelLeave();searchRevision++;panel.hidden=true;header.classList.remove('hb-dropdown-open');active=null;for(const button of triggers.values())button.setAttribute('aria-expanded','false');if(restore)opener?.focus();}
function position(){
 if(panel.hidden||!opener)return;
 const trigger=opener.getBoundingClientRect(),shell=opener.parentElement.getBoundingClientRect();
 const compact=active==='language'||active==='theme';
 const width=Math.min(compact?200:380,innerWidth-16),left=Math.max(8,Math.min(compact?trigger.left:trigger.right-width,innerWidth-width-8));
 panel.style.width=width+'px';panel.style.left=(left-shell.left)+'px';panel.style.right='auto';panel.style.top=(trigger.bottom-shell.top+4)+'px';
 const bottom=document.querySelector('.foundation-footer')?.getBoundingClientRect().top??innerHeight;
 panel.style.maxHeight=Math.max(100,bottom-trigger.bottom-12)+'px';
}
function el(tag,text,parent=body){const node=document.createElement(tag);if(text){node.dataset.hbText=text;node.textContent=t(text);}parent.append(node);return node;}
function native(action,value){if(!frame?.contentWindow||!frame.getAttribute('src'))return;if(action==='theme')requestedTheme=value;frame.contentWindow.postMessage({type:'adigunspice:host-control',action,value},location.origin);}
function applyTheme(id,send=true){if(!themeNames.includes(id))return;preferredTheme=id;persist('theme',id);document.documentElement.dataset.theme=['light','gray'].includes(id)?'light':'dark';document.documentElement.dataset.hbTheme=id;if(send)native('theme',id);}
function translatedShell(){
 document.documentElement.lang=locale;window.dispatchEvent(new CustomEvent('adigunspice:locale',{detail:locale}));
 for(const root of document.querySelectorAll('.foundation-header,.foundation-footer,.product-nav,.spice-reference-note')){
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){
   const node=walker.currentNode;if(node.parentElement.closest('.hb-utilities'))continue;
   if(!original.has(node))original.set(node,node.textContent);
   const old=original.get(node),key=old.trim();if(words[key])node.textContent=old.replace(key,t(key));
  }
 }
 for(const [kind,button] of triggers){const label=kind[0].toUpperCase()+kind.slice(1);button.title=t(label);button.setAttribute('aria-label',t(label));}
}
const original=new WeakMap();
function setLocale(value){if(!Object.hasOwn(LANGUAGES,value))return;locale=value;persist('locale',value);native('locale',value);translatedShell();if(active)render(active);}
const openLinks=[['User manual','/manual/'],['Quick start','/manual/quick'],['Tutorials','/tutorials/'],['Calculators','/calculators/']];
function link(label,url,parent=body){const a=el('a',label,parent);a.href=url;a.target='_blank';a.rel='noopener';a.addEventListener('click',()=>hide());return a;}
let indexPromise;
async function searchIndex(){
 if(!indexPromise)indexPromise=fetch('/manual/search-index.js').then(async response=>{
  if(!response.ok)throw Error('Search unavailable');
  const source=await response.text();const data=JSON.parse(source.replace(/^\s*window\.BSManualIndex\s*=\s*/,'').replace(/;\s*$/,''));
  if(!Array.isArray(data.e))throw Error('Search unavailable');
  return data.e.filter(row=>typeof row.t==='string'&&typeof row.u==='string'&&/^[a-z0-9-]+(?:#[a-z0-9-]+)?$/i.test(row.u));
 }).catch(error=>{indexPromise=null;throw error;});
 return indexPromise;
}
function render(kind){
 panel.classList.toggle('hb-choice-dropdown',kind==='language'||kind==='theme');
 body.replaceChildren();heading.textContent=t(kind[0].toUpperCase()+kind.slice(1));close.setAttribute('aria-label',t('Close'));
 if(kind==='language'){
  const choices=el('div');choices.className='hb-language-choices';
  for(const [value,name] of Object.entries(LANGUAGES)){const b=el('button',null,choices);b.type='button';b.textContent=name;b.lang=value;b.setAttribute('aria-pressed',String(locale===value));b.addEventListener('click',()=>{setLocale(value);hide(true);});}
 }else if(kind==='theme'){
  const choices=el('div');choices.className='hb-theme-choices';
  const studio=location.hash==='#studio',offered=studio?themeNames:['dark','light'];
  const selected=studio?(preferredTheme??'dark'):(['light','gray'].includes(preferredTheme)?'light':'dark');
  for(const id of offered){const b=el('button',id[0].toUpperCase()+id.slice(1),choices);b.type='button';b.dataset.themeChoice=id;b.setAttribute('aria-pressed',String(selected===id));b.addEventListener('click',()=>{applyTheme(id);for(const node of choices.children)node.setAttribute('aria-pressed',String(node===b));hide(true);});}
 }else if(kind==='account'){
  if(openAccount){stopAccountPanel?.();stopAccountPanel=openAccount(body);position();return;}
  el('h3','Not signed in');el('p','Sign-in is currently unavailable. Your open project stays in Studio. Use File > Save to keep a copy.').setAttribute('role','status');
 }else if(kind==='help'){
  for(const [label,url] of openLinks)link(label,url);
  el('p','Results open in a new tab so your circuit stays open.').className='hb-panel-note';
  el('p','Save before refreshing or closing this tab. Unsaved work is cleared.');
 }else if(kind==='search'){
  const label=el('label','Search manual and calculators');label.htmlFor='hb-search-input';
  const input=el('input');input.type='search';input.id=label.htmlFor;input.autocomplete='off';
  if(location.hash==='#studio')for(const [title,action] of [['Search Studio commands','palette'],['Search components and models','library']]){
   const button=el('button',title);button.type='button';button.addEventListener('click',()=>{hide();native(action);frame.focus();});
  }
  el('p','Results open in a new tab so your circuit stays open.').className='hb-panel-note';
  const results=el('div');results.className='hb-search-results';results.setAttribute('aria-live','polite');
  let timer;
  async function find(){
   const revision=++searchRevision;results.replaceChildren();el('p','Loading search…',results);
   try{
    const entries=await searchIndex();if(revision!==searchRevision||active!=='search')return;
    const query=input.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    results.replaceChildren();const hits=entries.filter(row=>query.every(word=>(row.t+' '+(row.k??'')).toLocaleLowerCase().includes(word))).slice(0,20);
    if(!hits.length)el('p','No results. Try another word.',results);
    for(const row of hits){const a=link(null,'/manual/'+row.u,results);a.textContent=row.t.replace(/BetterSPICE|Better Spice/g,'Adigun Spice');}
    for(const [title,url] of openLinks)if(query.every(word=>title.toLowerCase().includes(word)))link(title,url,results);
   }catch{if(revision!==searchRevision||active!=='search')return;results.replaceChildren();el('p','Search is unavailable. Try again.',results);const retry=el('button','Retry',results);retry.type='button';retry.addEventListener('click',find);}
  }
  input.addEventListener('input',()=>{searchRevision++;clearTimeout(timer);timer=setTimeout(find,120);});find();
 }
 position();
}
for(const kind of ['account','language','theme','search']){
 const shell=document.createElement('div');shell.className='hb-utility-shell';shell.dataset.hbShell=kind;toolbar.append(shell);
 const button=document.createElement('button');button.type='button';button.className='hb-utility-button';button.dataset.hbControl=kind;
 button.innerHTML=`<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[kind]}</svg>`;
 button.setAttribute('aria-controls',panel.id);button.setAttribute('aria-expanded','false');shell.append(button);triggers.set(kind,button);
 shell.addEventListener('pointerenter',cancelLeave);
 shell.addEventListener('pointerleave',event=>{if(event.pointerType!=='mouse'||active!==kind)return;cancelLeave();leaveTimer=setTimeout(()=>{if(active===kind&&!shell.matches(':hover'))hide();},180);});
 button.addEventListener('click',()=>{if(active===kind){hide();return;}hide();active=kind;opener=button;shell.append(panel);header.classList.add('hb-dropdown-open');button.setAttribute('aria-expanded','true');panel.hidden=false;render(kind);(body.querySelector('[aria-pressed=true]')??body.querySelector('input,button,a')??close).focus();});
}
close.addEventListener('click',()=>hide(true));
document.addEventListener('pointerdown',event=>{if(!panel.hidden&&!panel.contains(event.target)&&!opener?.parentElement.contains(event.target))hide();});
document.addEventListener('keydown',event=>{if(!panel.hidden&&panel.classList.contains('hb-choice-dropdown')&&['ArrowDown','ArrowUp','Home','End'].includes(event.key)){event.preventDefault();const choices=[...body.querySelectorAll('button')],at=choices.indexOf(document.activeElement);const next=event.key==='Home'?0:event.key==='End'?choices.length-1:(at+(event.key==='ArrowDown'?1:-1)+choices.length)%choices.length;choices[next]?.focus();return;}if(event.key==='Escape'&&!panel.hidden){event.preventDefault();hide(true);}});
function visibility(){hide();const studio=location.hash==='#studio';for(const kind of ['account','search']){triggers.get(kind).hidden=!studio;triggers.get(kind).parentElement.hidden=!studio;}}
window.addEventListener('resize',position);window.addEventListener('hashchange',visibility);
frame?.addEventListener('load',()=>{try{frame.contentDocument.addEventListener('pointerdown',()=>hide());}catch{}});
window.addEventListener('message',event=>{
 if(event.origin!==location.origin||event.source!==frame?.contentWindow)return;
 if(event.data?.type==='adigunspice:studio-ready'){native('locale',locale);if(preferredTheme)native('theme',preferredTheme);}
 if(event.data?.type==='adigunspice:studio-theme'&&themeNames.includes(event.data.value)){
  if(requestedTheme&&event.data.value!==requestedTheme)return;
  requestedTheme=null;applyTheme(event.data.value,false);
  if(active==='theme')for(const b of body.querySelectorAll('[data-theme-choice]'))b.setAttribute('aria-pressed',String(b.dataset.themeChoice===preferredTheme));
 }
});
visibility();translatedShell();if(preferredTheme)applyTheme(preferredTheme,false);
openAccount=mountSpiceAccess({profile:triggers.get('account'),studio:document.querySelector('#studio-content'),locale:()=>locale,closeMenu:()=>hide(),reposition:position});
