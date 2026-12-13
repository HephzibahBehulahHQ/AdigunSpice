import './hb-controls.dd157a351cbf.js?v=3d31a5d810349223';
const pageTitle = document.title;
const studio = document.querySelector('#studio-content');
const landing = document.querySelector('#landing-content');
const frame = document.querySelector('#native-studio');
const nativeBuild = '1f2be5f1e8';
function route() {
  closeProductNavigation();
  const active = location.hash === '#studio';
  landing.hidden = active;
  studio.hidden = !active;
  document.querySelector('#studio-link').hidden = active;
  document.querySelector('#home-link').hidden = !active;
  document.title = active ? 'Adigun Spice — Studio' : pageTitle;
  if (active && !frame.getAttribute('src')) frame.src = '/native/' + (nativeBuild.startsWith('__') ? '' : '?v=' + encodeURIComponent(nativeBuild));
}
window.addEventListener('hashchange', route);
route();

// Company contact menus close without affecting the native document.
const companyMenus=[...document.querySelectorAll('.foundation-header details,.foundation-footer details')];
function closeCompanyMenus(){for(const menu of companyMenus)menu.open=false;}
for(const menu of companyMenus)menu.addEventListener('toggle',()=>{if(menu.open)for(const other of companyMenus)if(other!==menu)other.open=false;});
document.addEventListener('pointerdown',event=>{for(const menu of companyMenus)if(menu.open&&!menu.contains(event.target))menu.open=false;});
document.addEventListener('keydown',event=>{if(event.key==='Escape'){const menu=companyMenus.find(menu=>menu.open);if(menu){menu.open=false;menu.querySelector('summary').focus();event.preventDefault();}}});
frame.addEventListener('load',()=>{frame.contentDocument?.addEventListener('pointerdown',closeCompanyMenus);});

function closeProductNavigation(focus=false){
  const nav=document.querySelector('.product-nav');
  nav?.classList.remove('is-open');
  const toggle=nav?.querySelector('.product-nav-toggle');
  toggle?.setAttribute('aria-expanded','false');
  if(focus)toggle?.focus();
}
const productNav=document.querySelector('.product-nav');
if(productNav){
  const toggle=productNav.querySelector('.product-nav-toggle');
  toggle.addEventListener('click',()=>{const open=productNav.classList.toggle('is-open');toggle.setAttribute('aria-expanded',String(open));});
  productNav.querySelectorAll('a').forEach(link=>link.addEventListener('click',()=>closeProductNavigation()));
  document.addEventListener('pointerdown',event=>{if(!productNav.contains(event.target))closeProductNavigation();});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&productNav.classList.contains('is-open')){closeProductNavigation(true);event.preventDefault();}});
  matchMedia('(max-width:1399px)').addEventListener('change',()=>closeProductNavigation());
}

// Every page family exposes the same five owned corporate destinations in its footer disclosure.
const footerLinks = document.querySelector('.foundation-footer nav');
if (footerLinks) {
  for (const brand of document.querySelectorAll('.foundation-header nav .brand')) {
    if (![...footerLinks.querySelectorAll('a')].some(link => link.href === brand.href)) footerLinks.append(brand.cloneNode(true));
  }
  if (![...footerLinks.querySelectorAll('a')].some(link => new URL(link.href).pathname === '/LICENSE.txt')) {
    const license = document.createElement('a'); license.href = '/LICENSE.txt'; license.textContent = 'License'; footerLinks.append(license);
  }
}

// Bounded native lesson is the free default; all original page details remain in the explicit reference view.
const learning = document.querySelector('#spice-learning');
if (learning) {
 const reference = document.querySelector('#spice-reference'), content = document.querySelector('#landing-content');
 const film = document.querySelector('#spice-native-film');
 const lessonWords = {
  en:{experiment:'Native experiment',explore:'Explore the complete site',title:'One circuit. Two voltages.',lesson:'A 5 V source with two 1 kΩ resistors gives 2.5 V. Open the second native circuit with R2 = 2 kΩ and compare 3.333 V.',open:'Open the real Studio →',note:'Actual Rust/WASM calculation and SPICE export. Ideal-device example; no physical hardware claim.',download:'Download the native workflow',duration:'16.5 seconds · complete native viewport · English captions'},
  de:{experiment:'Natives Experiment',explore:'Die ganze Website erkunden',title:'Eine Schaltung. Zwei Spannungen.',lesson:'Eine 5-V-Quelle mit zwei 1-kΩ-Widerständen ergibt 2,5 V. Öffne die zweite native Schaltung mit R2 = 2 kΩ und vergleiche 3,333 V.',open:'Das echte Studio öffnen →',note:'Echte Rust/WASM-Berechnung und SPICE-Export. Beispiel mit idealen Bauteilen; kein Hardware-Nachweis.',download:'Nativen Ablauf herunterladen',duration:'16,5 Sekunden · vollständige native Ansicht · englische Untertitel'},
  yo:{experiment:'Ìdánwò inú Studio',explore:'Ṣàwárí gbogbo ojúlé',title:'Ìyíká kan. Fọ́tìjì méjì.',lesson:'Orísun 5 V àti resistor 1 kΩ méjì fún wa ní 2.5 V. Ṣí fáìlì ìyíká kejì pẹ̀lú R2 = 2 kΩ kí o sì fi 3.333 V wé e.',open:'Ṣí Studio gidi →',note:'Ìṣírò Rust/WASM gidi àti SPICE export. Àpẹẹrẹ èròjà àpẹrẹ; kì í ṣe ẹ̀rí ohun èlò gidi.',download:'Gba fídíò iṣẹ́ Studio',duration:'Ìṣẹ́jú-àáyá 16.5 · gbogbo ojú Studio · àkọlé Gẹ̀ẹ́sì'},
  pcm:{experiment:'Native experiment',explore:'Explore di full site',title:'One circuit. Two voltages.',lesson:'5 V source with two 1 kΩ resistors go give 2.5 V. Open di second native circuit with R2 = 2 kΩ and compare 3.333 V.',open:'Open di real Studio →',note:'Na real Rust/WASM calculation and SPICE export. Ideal-device example; no physical hardware claim.',download:'Download di native workflow',duration:'16.5 seconds · full native screen · English captions'}
 };
 function lessonLocale(locale=document.documentElement.lang){const dict=lessonWords[locale]||lessonWords.en;for(const node of document.querySelectorAll('[data-lesson-key]'))node.textContent=dict[node.dataset.lessonKey];}
 function learningRoute(){const hash=location.hash;const explore=hash&& !['#home','#studio','#lesson'].includes(hash);learning.hidden=!!explore;reference.hidden=!explore;document.querySelector('#spice-reference-scope').hidden=!explore;content.classList.toggle('spice-exploring',!!explore);for(const button of document.querySelectorAll('[data-spice-view]'))button.setAttribute('aria-pressed',String((button.dataset.spiceView==='explore')===!!explore));if(explore||hash==='#studio')film.pause();if(explore&&hash!=='#explore'){const target=document.getElementById(hash.slice(1));target?.scrollIntoView({block:'start'});}}
 for(const button of document.querySelectorAll('[data-spice-view]'))button.addEventListener('click',()=>{location.hash=button.dataset.spiceView==='explore'?'explore':'home';});
 // The complete reference page retains its original action labels and owned local routes.
 window.addEventListener('adigunspice:locale',event=>lessonLocale(event.detail));
 window.addEventListener('hashchange',learningRoute);lessonLocale();learningRoute();
}
