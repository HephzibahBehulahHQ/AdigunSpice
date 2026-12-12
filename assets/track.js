/* Anonymous, cookie-free counts for bspicesim.com: nothing stored on the device, no ids; off with Do Not Track or GPC. */
(function () {
  var N = navigator, W = window, D = document, L = location;
  if (N.doNotTrack == '1' || W.doNotTrack == '1' || N.globalPrivacyControl || !/^https?:$/.test(L.protocol)) return;
  var q = [], t, once = {}, P = L.pathname, U = new URLSearchParams(L.search), ref = '', internal = 0;
  try { var R = new URL(D.referrer); if (R.host === L.host) internal = 1; else ref = R.hostname.replace(/^www\./, ''); } catch (e) {}
  function flush() {
    clearTimeout(t); if (!q.length) return;
    var b = JSON.stringify({ p: P, r: ref, us: U.get('utm_source'), um: U.get('utm_medium'), uc: U.get('utm_campaign'), ev: q.splice(0, 25) });
    try { if (!N.sendBeacon('/e', b)) throw 0; } catch (e) { try { fetch('/e', { method: 'POST', body: b, keepalive: true }); } catch (x) {} }
  }
  function ev(e, d, v, k) {
    if (k && once[k]) return; if (k) once[k] = 1;
    q.push([e, String(d == null ? '' : d).slice(0, 80), v || 0]);
    clearTimeout(t); t = setTimeout(flush, q.length > 20 ? 0 : 1500);
  }
  W.bsTrack = ev;
  ev('landing', internal ? 'internal' : 'entry');
  if (D.querySelector('.nf')) ev('notfound', P);

  // scroll depth
  function sc() {
    var h = D.documentElement.scrollHeight - innerHeight, f = h > 0 ? (scrollY + 2) / h : 1;
    [25, 50, 75, 100].forEach(function (s) { if (f * 100 >= s - 1) ev('scroll', s, s, 's' + s); });
  }
  addEventListener('scroll', function () { clearTimeout(sc.t); sc.t = setTimeout(sc, 200); }, { passive: true });
  addEventListener('load', function () { setTimeout(sc, 3000); });

  // sections reached on the home page
  if (D.body.classList.contains('home') && W.IntersectionObserver) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { ev('section', x.target.id, 0, 'x' + x.target.id); io.unobserve(x.target); } }); }, { rootMargin: '0px 0px -50% 0px' });
    D.querySelectorAll('main section[id]').forEach(function (s) { io.observe(s); });
  }

  // engaged (visible) time, sent once when the page is first hidden
  var vis = 0, since = D.hidden ? 0 : Date.now();
  function hide() {
    if (since) { vis += Date.now() - since; since = 0; }
    var s = vis / 1000;
    ev('engaged', s < 10 ? '0-10s' : s < 30 ? '10-30s' : s < 60 ? '30-60s' : s < 180 ? '1-3m' : '3m+', Math.round(s), 'eng');
    flush();
  }
  D.addEventListener('visibilitychange', function () { if (D.hidden) hide(); else since = Date.now(); });
  addEventListener('pagehide', hide);

  // clicks
  function where(a) { return a.closest('.menu-panel') ? 'menu' : a.closest('header') ? 'top' : a.closest('footer') ? 'foot' : a.closest('section[id]') ? a.closest('section[id]').id : 'page'; }
  function label(a) { return (a.textContent || a.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 40); }
  D.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('a,button,[data-soon]'); if (!el) return;
    var h = el.getAttribute('href') || '', u; try { u = new URL(h, L.href); } catch (x) {}
    if (el.matches('[data-reveal]')) ev('email_show');
    else if (el.closest('.beta-mail') && el.tagName == 'BUTTON') ev('email_copy');
    else if (/^mailto:/i.test(h)) ev('email_mailto');
    else if (el.matches('.menu-btn')) ev('menu_open');
    else if (el.matches('#hd-run')) { var c = D.querySelector('#hd-pick a.on'); ev('demo_open', c ? c.getAttribute('data-ex') : 'buck-12v-to-5v'); }
    else if (el.matches('a[data-ex]')) ev('demo_open', el.getAttribute('data-ex'));
    else if (el.matches('#hd-own,#ty-own,#ty-own2')) ev('demo_window', (h.match(/examples\/([\w-]+)/) || [])[1]);
    if (el.matches('.soon,[data-soon]')) { var o = el.closest('[data-os]'); ev('download_soon', o ? o.getAttribute('data-os') : where(el)); }
    if (/#beta$/.test(h)) ev('beta_cta', where(el));
    if (u && u.host === 'github.com' && /\/releases\/download\//.test(u.pathname)) { var od = el.closest('[data-os]'); ev('download', (od ? od.getAttribute('data-os') : where(el)) + ':' + u.pathname.split('/').pop()); }
    else if (u && u.host === 'github.com') ev('github', where(el));
    if (el.matches('.maker-li')) ev('linkedin');
    if (/\.pdf$/i.test(u && u.pathname)) ev('pdf', u.pathname.split('/').pop());
    if (u && /^https?:$/.test(u.protocol) && u.host !== L.host) ev('outbound', u.hostname.replace(/^www\./, ''));
    if (u && u.host === L.host && /\/(try(\.html)?$|view\/)/.test(u.pathname) && !el.matches('[data-ex],#hd-own,#ty-own,#ty-own2')) ev('try_link', where(el));
    if (el.closest('header nav,.menu-panel,footer')) ev('nav', where(el) + ':' + label(el));
  }, true);

  // videos
  D.addEventListener('play', function (e) {
    var v = e.target; if (!v || v.tagName != 'VIDEO') return;
    var n = (v.currentSrc || '').split('/').pop().replace(/\.\w+$/, '') || (v.getAttribute('aria-label') || '').slice(0, 40);
    if (N.userActivation && !N.userActivation.isActive) n = 'auto:' + n; // started by the page, not by a click
    ev('video', n, 0, 'v' + n);
  }, true);

  // calculators (calc/ posts {bsCalc: id} to its page) and the demo viewer; both frames are on this site
  var calc = '';
  addEventListener('message', function (e) {
    if (e.origin !== L.origin || !e.data || !e.data.bsCalc) return;
    calc = String(e.data.bsCalc).slice(0, 40); ev('calc_open', calc, 0, 'c' + calc);
  });
  function frame(f) {
    function hook() {
      try {
        var d = f.contentDocument; if (!d || d.__bsT) return; d.__bsT = 1;
        var isCalc = /calc\//.test(f.src);
        d.addEventListener(isCalc ? 'input' : 'pointerdown', function () {
          if (isCalc) { var id = calc || (f.src.match(/[?&]c=([\w-]+)/) || [])[1] || 'pick'; ev('calc_use', id, 0, 'u' + id); }
          else { var m = (f.contentWindow.location.hash.match(/examples\/([\w-]+)/) || [])[1] || ''; ev('demo_use', m, 0, 'd' + m); }
        }, true);
      } catch (x) {}
    }
    f.addEventListener('load', hook); hook();
  }
  function frames() { D.querySelectorAll('iframe').forEach(function (f) { if (!f.__bsT && /(calc|view)\//.test(f.src)) { f.__bsT = 1; frame(f); } }); }
  frames();
  if (W.MutationObserver) D.querySelectorAll('.demo-frame').forEach(function (x) { new MutationObserver(frames).observe(x, { childList: true }); });
})();
