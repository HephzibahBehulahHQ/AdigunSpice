import './hb-controls.js';
const pageTitle = document.title;
const studio = document.querySelector('#studio-content');
const landing = document.querySelector('#landing-content');
const frame = document.querySelector('#native-studio');
const nativeBuild = '__ADIGUN_NATIVE_BUILD__';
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
