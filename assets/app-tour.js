/* BetterSPICE website: "Everything on one screen" (home #app). The tabs swap the full-window picture; a click on the
 * picture opens it full size through zoom.js (data-zoom names the large file). */
(function () {
  const root = document.querySelector('[data-app-tour]');
  if (!root) return;
  const img = root.querySelector('.tour-img img');
  const cap = root.querySelector('.tour-cap');
  const tabs = [...root.querySelectorAll('.tour-tabs [role=tab]')];
  function show(t, focus) {
    tabs.forEach(b => { const on = b === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; });
    img.src = t.dataset.src;
    img.setAttribute('data-zoom', t.dataset.full);
    img.alt = t.dataset.alt;
    if (cap) cap.textContent = t.dataset.cap;
    if (focus) t.focus();
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(t));
    t.addEventListener('keydown', e => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); show(tabs[(i + d + tabs.length) % tabs.length], true); }
    });
  });
  // warm the cache for the other pictures once the page is idle
  const warm = () => tabs.slice(1).forEach(t => { const p = new Image(); p.src = t.dataset.src; });
  if ('requestIdleCallback' in window) requestIdleCallback(warm, { timeout: 4000 }); else setTimeout(warm, 3000);
})();
