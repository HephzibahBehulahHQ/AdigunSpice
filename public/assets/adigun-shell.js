const pageTitle = document.title;
const studio = document.querySelector('#studio-content');
const landing = document.querySelector('#landing-content');
const frame = document.querySelector('#native-studio');
function route() {
  const active = location.hash === '#studio';
  landing.hidden = active;
  studio.hidden = !active;
  document.querySelector('#studio-link').hidden = active;
  document.querySelector('#home-link').hidden = !active;
  document.title = active ? 'Adigun Spice — Studio' : pageTitle;
  if (active && !frame.getAttribute('src')) frame.src = '/native/';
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
