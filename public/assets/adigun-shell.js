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
