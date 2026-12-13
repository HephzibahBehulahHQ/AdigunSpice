/* BetterSPICE website: page behaviour. Plain script, no dependencies, nothing is sent anywhere.
 * Motion follows ConBat MOTION.md: 150 / 300 / 500 / 1200 ms, ease-move for moves, linear fades, nothing scales. */
(function () {
  'use strict';
  var scrollHost = document.getElementById('spice-reference') || document.getElementById('landing-content') || window;
  function pageY(){return scrollHost===window?window.scrollY:scrollHost.scrollTop;}
  function pageHeight(){return scrollHost===window?window.innerHeight:scrollHost.clientHeight;}
  function pageScrollHeight(){return scrollHost===window?document.documentElement.scrollHeight:scrollHost.scrollHeight;}
  function pageScrollTo(x,y){scrollHost.scrollTo(x,y);}

  var doc = document, root = doc.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('js');

  /* ------------------------------------------------------------ the visitor's system in the download grid */
  (function () {
    var ua = navigator.userAgent, os = /Android|iPhone|iPad|iPod/.test(ua) ? '' : /Mac/.test(ua) ? 'mac' : /Win/.test(ua) ? 'win' : /Linux/.test(ua) ? 'deb' : '';
    var el = os && doc.querySelector('.os[data-os="' + os + '"]');
    if (el) el.classList.add('here');
  })();

  /* ------------------------------------------------------------ ease-move, cubic-bezier(0.34, 0, 0.11, 1) */
  function bezier(x1, y1, x2, y2) {
    var cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    var X = function (t) { return ((ax * t + bx) * t + cx) * t; }, Y = function (t) { return ((ay * t + by) * t + cy) * t; };
    var dX = function (t) { return (3 * ax * t + 2 * bx) * t + cx; };
    return function (x) {
      var t = x;
      for (var i = 0; i < 8; i++) { var e = X(t) - x, d = dX(t); if (Math.abs(e) < 1e-6) break; if (Math.abs(d) < 1e-6) break; t -= e / d; }
      if (t < 0 || t > 1 || Math.abs(X(t) - x) > 1e-4) { var lo = 0, hi = 1; t = x; for (i = 0; i < 30; i++) { if (X(t) < x) lo = t; else hi = t; t = (lo + hi) / 2; } }
      return Y(t);
    };
  }
  var easeMove = bezier(0.34, 0, 0.11, 1);

  /* ------------------------------------------------------------ nav: smooth travel to a section, current section marked */
  var header = doc.querySelector('.foundation-header');
  var headH = function () { return header ? header.getBoundingClientRect().height : 0; };
  var travel = null;
  function scrollToEl(target, focus) {
    var y = Math.max(0, target.getBoundingClientRect().top + pageY() - headH() - 12);
    var done = function () {
      if (focus) { target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true }); }
    };
    if (reduce || Math.abs(y - pageY()) < 4) { pageScrollTo(0, y); done(); return; }
    if (travel) cancelAnimationFrame(travel.raf);
    var y0 = pageY(), t0 = performance.now(), T = 1200; // --motion-travel
    var stop = function () { if (travel) { cancelAnimationFrame(travel.raf); travel = null; } off(); };
    var off = function () { removeEventListener('wheel', stop); removeEventListener('touchstart', stop); removeEventListener('keydown', stop); };
    addEventListener('wheel', stop, { passive: true }); addEventListener('touchstart', stop, { passive: true }); addEventListener('keydown', stop);
    travel = { raf: 0 };
    var step = function (now) {
      var u = Math.min(1, (now - t0) / T);
      pageScrollTo(0, y0 + (y - y0) * easeMove(u));
      if (u < 1) travel.raf = requestAnimationFrame(step); else { travel = null; off(); done(); }
    };
    travel.raf = requestAnimationFrame(step);
  }
  doc.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a[href]');
    if (!a || ev.defaultPrevented || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    var href = a.getAttribute('href'), hash;
    if (href.charAt(0) === '#') hash = href;
    else { var u = new URL(a.href, location.href); if (u.pathname === location.pathname && u.hash) hash = u.hash; }
    if (!hash || hash.length < 2) return;
    var t = doc.getElementById(decodeURIComponent(hash.slice(1)));
    if (!t) return;
    ev.preventDefault();
    closeMenu();
    history.pushState(null, '', hash);
    scrollToEl(t, true);
  });
  // landing with a hash: the sticky header must not cover the target
  if (location.hash.length > 1) addEventListener('load', function () { var t = doc.getElementById(decodeURIComponent(location.hash.slice(1))); if (t) pageScrollTo(0, Math.max(0, t.getBoundingClientRect().top + pageY() - headH() - 12)); });

  var navLinks = [].slice.call(doc.querySelectorAll('.top nav a[href*="#"], .menu-panel a[href*="#"]'))
    .filter(function (a) { try { return new URL(a.href, location.href).pathname === location.pathname; } catch (e) { return false; } });
  var tracked = navLinks.map(function (a) { var h = a.getAttribute('href'); h = h.slice(h.indexOf('#') + 1); return { a: a, el: doc.getElementById(h) }; })
    .filter(function (x) { return x.el; });
  if (tracked.length) {
    var ticking = false;
    var mark = function () {
      ticking = false;
      var line = headH() + pageHeight() * 0.3, cur = null;
      tracked.forEach(function (x) { if (x.el.getBoundingClientRect().top <= line) cur = x.el; });
      // past the last tracked section (download, footer): nothing current
      var lastEl = tracked[tracked.length - 1].el;
      if (cur === lastEl && lastEl.getBoundingClientRect().bottom < line) cur = null;
      tracked.forEach(function (x) { var on = x.el === cur; x.a.classList.toggle('on', on); if (on) x.a.setAttribute('aria-current', 'location'); else x.a.removeAttribute('aria-current'); });
    };
    scrollHost.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(mark); } }, { passive: true });
    mark();
  }

  /* ------------------------------------------------------------ menu for narrow screens */
  var menuBtn = doc.querySelector('.menu-btn'), menuPanel = doc.querySelector('.menu-panel');
  function closeMenu() {
    if (!menuBtn || menuBtn.getAttribute('aria-expanded') !== 'true') return;
    menuBtn.setAttribute('aria-expanded', 'false'); menuPanel.classList.remove('open');
  }
  if (menuBtn && menuPanel) {
    menuBtn.addEventListener('click', function () {
      var open = menuBtn.getAttribute('aria-expanded') !== 'true';
      menuBtn.setAttribute('aria-expanded', String(open)); menuPanel.classList.toggle('open', open);
      if (open) { var f = menuPanel.querySelector('a'); if (f) f.focus(); }
    });
    doc.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') { closeMenu(); menuBtn.focus(); } });
    doc.addEventListener('pointerdown', function (ev) { if (!menuPanel.contains(ev.target) && !menuBtn.contains(ev.target)) closeMenu(); });
  }

  /* ------------------------------------------------------------ groups arrive once: fade and a 10 px rise, 500 ms */
  (function () {
    var groups = [];
    doc.querySelectorAll('main section.s .wrap, .figs-wrap, .acc-band .wrap').forEach(function (w) {
      var items = [];
      [].forEach.call(w.children, function (c) {
        if (c.matches('.split, .cols, .dl, .facts, .figs, .ab-tiles')) [].forEach.call(c.children, function (k) { items.push(k); });
        else items.push(c);
      });
      groups.push(items);
    });
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });
    groups.forEach(function (items) {
      items.forEach(function (el, i) {
        // already on screen at load: no entrance
        var r = el.getBoundingClientRect();
        if (r.top < pageHeight() && r.bottom > 0) return;
        // one group fade, no stagger (MOTION.md 06: the reference fades a group together)
        el.classList.add('rv');
        io.observe(el);
      });
    });
    // a fallback that does not depend on the observer: whatever is on screen or above it is shown
    var pending = false;
    var sweep = function () {
      pending = false;
      var left = doc.querySelectorAll('.rv:not(.in)');
      for (var i = 0; i < left.length; i++) if (left[i].getBoundingClientRect().top < pageHeight()) left[i].classList.add('in');
      if (!left.length) { removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); }
    };
    var onScroll = function () { if (!pending) { pending = true; setTimeout(function () { requestAnimationFrame(sweep); }, 250); } };
    scrollHost.addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll);
    addEventListener('load', onScroll);
  })();

  /* ------------------------------------------------------------ copy buttons on the command blocks */
  doc.querySelectorAll('.term').forEach(function (t) {
    var bar = t.querySelector('.bar');
    if (!t.querySelector('pre') || !bar) return;
    var b = doc.createElement('button');
    b.type = 'button'; b.className = 'copy';
    b.innerHTML = '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M4.5 4.5h7v8h-7zM2.5 9.5v-8h7" fill="none" stroke="currentColor" stroke-width="1.5"/></svg><span>Copy</span>';
    b.setAttribute('aria-label', t.querySelector('[role=tablist]') ? 'Copy the commands shown' : 'Copy ' + bar.textContent.trim().toLowerCase());
    bar.appendChild(b);
    var timer = 0;
    b.addEventListener('click', function () {
      var pre = t.querySelector('pre:not([hidden])') || t.querySelector('pre');
      if (pre.__finish) pre.__finish();
      // shell blocks copy the commands without the prompt and the comments; code blocks copy as they are
      var shell = !!pre.querySelector('.p'), text;
      if (shell) text = pre.textContent.split('\n').map(function (l) { return l.replace(/^\$\s*/, '').replace(/\s+#.*$/, '').trim(); }).filter(Boolean).join('\n');
      else text = pre.textContent.replace(/\s+$/, '') + '\n';
      var ok = function () {
        b.classList.add('done'); b.querySelector('span').textContent = 'Copied';
        clearTimeout(timer); timer = setTimeout(function () { b.classList.remove('done'); b.querySelector('span').textContent = 'Copy'; }, 1500);
      };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(ok, function () { fallback(text) && ok(); });
      else if (fallback(text)) ok();
    });
  });
  function fallback(text) {
    var ta = doc.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    doc.body.appendChild(ta); ta.select(); var ok = false; try { ok = doc.execCommand('copy'); } catch (e) { ok = false; } ta.remove(); return ok;
  }

  /* ------------------------------------------------------------ the colour-scale bar: the real colours, the voltage under the pointer */
  (function () {
    var vs = doc.querySelector('.vscale'), L = window.BSLive;
    if (!vs || !L) return;
    var bar = vs.querySelector('.bar'), stops = [];
    for (var k = 0; k <= 120; k++) { var y = k / 120, v = L.legendVolt(1 - y); stops.push(L.voltCss(v) + ' ' + (y * 100).toFixed(2) + '%'); }
    bar.style.background = 'linear-gradient(90deg,' + stops.join(',') + ')';
    vs.querySelectorAll('.ticks span[data-v]').forEach(function (s) { s.style.left = ((1 - L.legendY(+s.getAttribute('data-v'))) * 100).toFixed(2) + '%'; });
    var read = vs.querySelector('.read');
    var fmt = function (v) { return Math.abs(v) < 1e-3 * 0.05 ? '0 V' : L.eng(v, 'V', 3); };
    var show = function (x) {
      var r = bar.getBoundingClientRect(), u = Math.min(1, Math.max(0, (x - r.left) / r.width)), v = L.legendVolt(1 - u);
      read.textContent = fmt(v);
      read.style.left = (u * 100).toFixed(2) + '%';
      read.style.setProperty('--c', L.voltCss(v));
      vs.classList.add('reading');
    };
    bar.addEventListener('pointermove', function (e) { show(e.clientX); });
    bar.addEventListener('pointerdown', function (e) { show(e.clientX); });
    bar.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') vs.classList.remove('reading'); });
    doc.addEventListener('pointerdown', function (e) { if (!vs.contains(e.target)) vs.classList.remove('reading'); });
    bar.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      var r = bar.getBoundingClientRect(), cur = parseFloat(read.style.left) || 50, nu = Math.min(100, Math.max(0, cur + (e.key === 'ArrowRight' ? 2 : -2)));
      show(r.left + r.width * nu / 100);
    });
    bar.addEventListener('blur', function () { vs.classList.remove('reading'); });
  })();

  /* ------------------------------------------------------------ the voltage divider (formulas of ui/src/calc/defs/divider.ts) */
  (function () {
    var f = doc.querySelector('.mini-calc');
    if (!f) return;
    var E24 = [1.0, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2.0, 2.2, 2.4, 2.7, 3.0, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1];
    var clean = function (v) { return +v.toPrecision(6); };
    function seriesValues(lo, hi) {
      if (!(lo > 0) || !isFinite(hi) || !(hi >= lo) || Math.log10(hi) - Math.log10(lo) > 40) return [];
      var out = [];
      for (var d = Math.floor(Math.log10(lo)) - 1; d <= Math.ceil(Math.log10(hi)); d++) E24.forEach(function (k) { var v = clean(k * Math.pow(10, d)); if (v >= lo * (1 - 1e-9) && v <= hi * (1 + 1e-9)) out.push(v); });
      return out;
    }
    function around(x) {
      if (!(x > 0) || !isFinite(x * 20)) return [x, x];
      var vals = seriesValues(x / 20, x * 20), lo = vals[0], hi = vals[vals.length - 1], i;
      for (i = 0; i < vals.length; i++) if (vals[i] <= x * (1 + 1e-9)) lo = vals[i];
      for (i = vals.length - 1; i >= 0; i--) if (vals[i] >= x * (1 - 1e-9)) hi = vals[i];
      return [lo, hi];
    }
    var vout = function (vin, r1, r2) { return vin * r2 / (r1 + r2); };
    /** bestPairs of divider.ts without a load: every E24 R2 near the total, the two standard R1 next to the exact one */
    function bestPair(vin, vo, rtot) {
      if (!(vin > 0) || !(vo > 0) || vo >= vin || !(rtot > 0)) return null;
      var out = [], seen = {};
      seriesValues(rtot / 100, rtot * 3.2).forEach(function (r2) {
        var r1x = r2 * (vin / vo - 1);
        if (!(r1x > 0)) return;
        around(r1x).forEach(function (r1) {
          if (r1 + r2 < rtot / 3.17 || r1 + r2 > rtot * 3.17) return;
          var k = r1 + '/' + r2; if (seen[k]) return; seen[k] = 1;
          var v = vout(vin, r1, r2), i = vin / (r1 + r2);
          out.push({ r1: r1, r2: r2, vout: v, err: v / vo - 1, i: i, p: vin * i });
        });
      });
      var dist = function (p) { return Math.abs(Math.log((p.r1 + p.r2) / rtot)); };
      out.sort(function (a, b) { return Math.abs(a.err) - Math.abs(b.err) || dist(a) - dist(b); });
      return out[0] || null;
    }
    var L = window.BSLive, eng = L ? L.eng : function (v, u) { return v.toPrecision(3) + ' ' + u; };
    var SI = { p: 1e-12, n: 1e-9, u: 1e-6, 'µ': 1e-6, m: 1e-3, k: 1e3, K: 1e3, M: 1e6, G: 1e9 };
    /** "4k7", "4.7k", "10 k", "1meg", "2.2e3" */
    function parse(s) {
      s = String(s).trim().replace(/\s+/g, '').replace(/(ohms?|Ω|v)$/i, '');
      if (/^\d+(meg)$/i.test(s)) return parseFloat(s) * 1e6;
      var m = /^(\d*)([pnuµmkKMG])(\d+)$/.exec(s);
      if (m) return parseFloat((m[1] || '0') + '.' + m[3]) * SI[m[2]];
      m = /^([-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)(meg|[pnuµmkKMG])?$/i.exec(s);
      if (!m) return NaN;
      return parseFloat(m[1]) * (m[2] ? (m[2].toLowerCase() === 'meg' ? 1e6 : SI[m[2]]) : 1);
    }
    var $ = function (n) { return f.querySelector('[name="' + n + '"]'); };
    var out = function (n) { return f.querySelector('[data-out="' + n + '"]'); };
    function run() {
      var vs = parse($('vs').value), vt = parse($('vt').value), rt = parse($('rt').value);
      var bad = null;
      if (!(vs > 0)) bad = 'The input voltage has to be above zero.';
      else if (!(vt > 0)) bad = 'The output voltage has to be above zero.';
      else if (!(vt < vs)) bad = 'A divider only gives an output below its input.';
      else if (!(rt > 0)) bad = 'The total resistance has to be above zero.';
      f.querySelectorAll('input').forEach(function (i) { i.removeAttribute('aria-invalid'); });
      var msg = out('msg');
      if (bad) {
        msg.textContent = bad; f.classList.add('bad');
        ['r1', 'r2', 'vo', 'err', 'i', 'p'].forEach(function (k) { out(k).textContent = '–'; });
        return;
      }
      f.classList.remove('bad');
      var b = bestPair(vs, vt, rt);
      if (!b) { msg.textContent = 'No E24 pair in that range.'; return; }
      out('r1').textContent = eng(b.r1, 'Ω'); out('r2').textContent = eng(b.r2, 'Ω');
      out('vo').textContent = eng(b.vout, 'V', 5);
      out('err').textContent = (b.err >= 0 ? '+' : '−') + Math.abs(b.err * 100).toFixed(3) + ' %';
      out('i').textContent = eng(b.i, 'A'); out('p').textContent = eng(b.p, 'W');
      msg.textContent = 'Ratio Vout / Vin = ' + (vt / vs).toFixed(4) + '. Best of the E24 pairs near ' + eng(rt, 'Ω') + ' in total.';
    }
    f.addEventListener('input', run);
    f.addEventListener('submit', function (e) { e.preventDefault(); run(); });
    run();
    f.__bestPair = bestPair; f.__parse = parse;
  })();

  /* ------------------------------------------------------------ "soon" items: a tooltip on hover, focus and tap */
  doc.querySelectorAll('[data-soon]').forEach(function (s) {
    if (!s.hasAttribute('tabindex')) s.setAttribute('tabindex', '0');
    s.setAttribute('aria-disabled', 'true');
    s.addEventListener('click', function (e) { e.preventDefault(); s.classList.add('tip-on'); clearTimeout(s.__t); s.__t = setTimeout(function () { s.classList.remove('tip-on'); }, 1500); });
  });

  /* ------------------------------------------------------------ tab lists: arrows, Home and End move between tabs (WAI-ARIA tabs) */
  function tabKeys(list, pick) {
    list.addEventListener('keydown', function (e) {
      var tabs = [].slice.call(list.querySelectorAll('[role=tab],[role=radio]')), i = tabs.indexOf(doc.activeElement);
      if (i < 0) return;
      var n = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (n === undefined) return;
      e.preventDefault();
      n = (n + tabs.length) % tabs.length;
      tabs[n].focus(); pick(n);
    });
  }

  /* ------------------------------------------------------------ analyses: four real screenshots behind one frame, a 300 ms crossfade */
  (function () {
    var box = doc.querySelector('[data-an]');
    if (!box) return;
    var tabs = [].slice.call(box.querySelectorAll('[role=tab]')), panel = box.querySelector('[role=tabpanel]');
    var stage = box.querySelector('.an-stage'), img = stage.querySelector('img'), cap = panel.querySelector('figcaption'), cur = 0, token = 0;
    function pick(i) {
      if (i === cur) return;
      cur = i;
      var t = tabs[i], my = ++token;
      tabs.forEach(function (b, k) { b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; });
      panel.setAttribute('aria-labelledby', t.id);
      var pre = new Image();
      pre.onload = pre.onerror = function () {
        if (my !== token) return;
        // the old picture stays on top and fades out (linear, --motion-state); the new one is already under it
        var ghost = img.cloneNode(false);
        ghost.removeAttribute('data-zoom'); ghost.className = 'an-ghost'; ghost.alt = ''; ghost.setAttribute('aria-hidden', 'true');
        stage.querySelectorAll('.an-ghost').forEach(function (g) { g.remove(); });
        stage.appendChild(ghost);
        img.src = t.getAttribute('data-src'); img.alt = t.getAttribute('data-alt');
        cap.textContent = t.getAttribute('data-cap');
        stage.setAttribute('aria-label', 'Enlarge: ' + img.alt);
        requestAnimationFrame(function () { requestAnimationFrame(function () { ghost.classList.add('out'); }); });
        setTimeout(function () { ghost.remove(); }, 360);
      };
      pre.src = t.getAttribute('data-src');
    }
    tabs.forEach(function (b, k) { b.addEventListener('click', function () { pick(k); }); });
    tabKeys(box.querySelector('[role=tablist]'), pick);
    // warm the cache once the section is near, so a switch never waits
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting) return;
        io.disconnect();
        tabs.forEach(function (b) { var i = new Image(); i.decoding = 'async'; i.src = b.getAttribute('data-src'); });
      }, { rootMargin: '600px 0px' });
      io.observe(box);
    }
  })();

  /* ------------------------------------------------------------ command tabs: each command is typed once (500 ms a line), then the block holds still */
  (function () {
    var box = doc.querySelector('[data-tterm]');
    if (!box) return;
    var tabs = [].slice.call(box.querySelectorAll('[role=tab]')), pres = [].slice.call(box.querySelectorAll('pre[role=tabpanel]'));
    pres.forEach(function (pre) {
      var parts = [].slice.call(pre.querySelectorAll('.p, .o, .c'));
      parts.forEach(function (s) { if (s.classList.contains('o')) s.setAttribute('data-full', s.textContent); });
      var done = false, timers = [], frames = [];
      pre.__finish = function () {
        if (done) return; done = true;
        timers.forEach(clearTimeout); frames.forEach(cancelAnimationFrame);
        parts.forEach(function (s) { if (s.hasAttribute('data-full')) s.textContent = s.getAttribute('data-full'); s.classList.remove('tt-wait'); });
        pre.removeAttribute('aria-busy');
      };
      pre.__play = function () {
        if (done || pre.__started) return;
        pre.__started = true;
        if (reduce) { pre.__finish(); return; }
        pre.setAttribute('aria-busy', 'true');
        parts.forEach(function (s) { s.classList.add('tt-wait'); if (s.hasAttribute('data-full')) s.textContent = ''; });
        var k = 0;
        (function next() {
          if (done) return;
          if (k >= parts.length) { pre.__finish(); return; }
          var s = parts[k++];
          s.classList.remove('tt-wait');
          if (!s.hasAttribute('data-full')) { timers.push(setTimeout(next, 150)); return; } // a prompt or a comment: a 150 ms fade
          var full = s.getAttribute('data-full'), t0 = performance.now(), T = 500; // --motion-reveal for one line
          (function type(now) {
            var u = Math.min(1, (now - t0) / T);
            s.textContent = full.slice(0, Math.round(full.length * u));
            if (u < 1) frames.push(requestAnimationFrame(type)); else timers.push(setTimeout(next, 150));
          })(t0);
        })();
      };
    });
    var cur = 0;
    function pick(i) {
      tabs.forEach(function (b, k) { b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; });
      pres.forEach(function (p, k) { p.hidden = k !== i; });
      if (cur !== i) pres[cur].__finish();
      cur = i;
      pres[i].__play();
    }
    tabs.forEach(function (b, k) { b.addEventListener('click', function () { pick(k); }); });
    tabKeys(box.querySelector('[role=tablist]'), pick);
    // the first block types when it comes into view; a visitor who never scrolls there loses nothing (MO14)
    if ('IntersectionObserver' in window && !reduce) {
      var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); pres[cur].__play(); } }, { threshold: 0.6 });
      io.observe(box);
    } else pres.forEach(function (p) { p.__finish(); });
  })();

  /* ------------------------------------------------------------ step sweep: error against the live step (live-accuracy-figure.md section 5) */
  (function () {
    var box = doc.querySelector('[data-stepx]');
    if (!box) return;
    var K = [1, 2, 5, 10, 20];
    var D = [
      { n: 'Inverting amplifier', s: 'V(VOUT)', ns: 1000, v: [2.39, 9.72, 61.6, 244, 970], l: ['2.39 ppm', '9.72 ppm', '61.6 ppm', '244 ppm', '970 ppm'] },
      { n: 'Wien-bridge oscillator', s: 'period of V(VOUT)', ns: 1000, v: [2.9, 11.7, 72.6, 298, 1160], l: ['2.9 ppm', '11.7 ppm', '72.6 ppm', '298 ppm', '0.116 %'], period: 1 },
      { n: '555 astable', s: 'V(CT)', ns: 1000, v: [1.9, 4.6, 15.2, 66.4, 265], l: ['1.9 ppm', '4.6 ppm', '15.2 ppm', '66.4 ppm', '265 ppm'] },
      { n: 'Buck, 12 V to 5 V', s: 'V(VOUT)', ns: 50, v: [248, 253, 453, 608, 1130], l: ['248 ppm', '253 ppm', '453 ppm', '608 ppm', '1,130 ppm'] },
      { n: 'RC low-pass', s: 'V(OUT)', ns: 2000, v: [151, 235, 235, 235, 235], l: ['151 ppm', '235 ppm', '235 ppm', '235 ppm', '235 ppm'] },
      { n: 'Sallen-Key low-pass', s: 'V(VOUT)', ns: 2000, v: [7.9, 34.9, 54.1, 54.1, 54.1], l: ['7.9 ppm', '34.9 ppm', '54.1 ppm', '54.1 ppm', '54.1 ppm'] }
    ];
    var NS = 'http://www.w3.org/2000/svg', svg = box.querySelector('.sx-svg'), rowsEl = box.querySelector('.sx-rows');
    var slider = box.querySelector('#sx-k'), kout = box.querySelector('.sx-kout'), read = box.querySelector('.sx-read');
    // a phone gets a taller plot with larger labels, in the same units
    var narrow = svg.getBoundingClientRect().width < 480;
    var W = 560, H = narrow ? 380 : 300, L = narrow ? 104 : 64, R = 18, T = 14, B = narrow ? 44 : 34, YLO = 1, YHI = 3000;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); if (narrow) svg.classList.add('narrow');
    var x = function (k) { return L + (W - L - R) * Math.log(k) / Math.log(20); };
    var y = function (v) { return T + (H - T - B) * (1 - Math.log(v / YLO) / Math.log(YHI / YLO)); };
    function el(tag, a, parent) { var e = doc.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); (parent || svg).appendChild(e); return e; }
    function step(ns) { return ns < 1000 ? ns + ' ns' : (ns / 1000) + ' µs'; }
    // grid and axes
    [1, 10, 100, 1000].forEach(function (v) {
      el('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), 'class': 'sx-grid' });
      el('text', { x: L - 10, y: y(v) + (narrow ? 7 : 4), 'text-anchor': 'end', 'class': 'sx-ax' }).textContent = (v === 1000 ? '1,000' : v) + ' ppm';
    });
    K.forEach(function (k) {
      el('line', { x1: x(k), x2: x(k), y1: T, y2: H - B, 'class': 'sx-grid sx-gv' });
      el('text', { x: x(k), y: H - B + (narrow ? 30 : 20), 'text-anchor': k === 1 ? 'start' : k === 20 ? 'end' : 'middle', 'class': 'sx-ax' }).textContent = k + '×';
    });
    var cursor = el('line', { x1: 0, x2: 0, y1: T, y2: H - B, 'class': 'sx-cur' });
    var lines = D.map(function (d, i) {
      var pts = d.v.map(function (v, j) { return x(K[j]).toFixed(1) + ',' + y(v).toFixed(1); }).join(' ');
      return el('polyline', { points: pts, 'class': 'sx-line', 'data-i': i });
    });
    var dots = el('g', { 'class': 'sx-dots' });
    var mk = el('g', { 'class': 'sx-mk' });
    el('circle', { r: 5, cx: 0, cy: 0 }, mk);
    var sel = 0, ki = +slider.value;
    // rows: one radio per circuit, its error at the chosen step on the right
    var rows = D.map(function (d, i) {
      var b = doc.createElement('button');
      b.type = 'button'; b.setAttribute('role', 'radio'); b.className = 'sx-row';
      b.innerHTML = '<span class="sx-n">' + d.n + '<i>' + d.s + ', Simulate step ' + step(d.ns) + '</i></span><b class="sx-v"></b>';
      b.addEventListener('click', function () { choose(i); });
      b.addEventListener('pointerenter', function () { lines[i].classList.add('peek'); });
      b.addEventListener('pointerleave', function () { lines[i].classList.remove('peek'); });
      rowsEl.appendChild(b);
      return b;
    });
    tabKeys(rowsEl, function (n) { choose(n); });
    function choose(i) { sel = i; draw(); }
    function draw() {
      var d = D[sel], k = K[ki];
      lines.forEach(function (l, i) { l.classList.toggle('on', i === sel); });
      svg.appendChild(lines[sel]); svg.appendChild(dots); svg.appendChild(mk);
      dots.textContent = '';
      d.v.forEach(function (v, j) { el('circle', { cx: x(K[j]), cy: y(v), r: 2.5 }, dots); });
      rows.forEach(function (b, i) {
        b.setAttribute('aria-checked', String(i === sel)); b.tabIndex = i === sel ? 0 : -1;
        b.querySelector('.sx-v').textContent = D[i].l[ki];
      });
      cursor.setAttribute('x1', x(k)); cursor.setAttribute('x2', x(k));
      mk.style.transform = 'translate(' + x(k).toFixed(1) + 'px,' + y(d.v[ki]).toFixed(1) + 'px)';
      slider.value = ki; kout.textContent = k + '×';
      slider.setAttribute('aria-valuetext', k + ' times Simulate\'s maximum step');
      read.textContent = d.n + ', ' + d.s + ', at ' + (k === 1 ? 'Simulate\'s own step (' : k + ' times Simulate\'s step (') + step(d.ns * k) + '): ' +
        d.l[ki] + (d.period ? ' error in the period.' : ' of the signal\'s range.');
    }
    slider.addEventListener('input', function () { ki = +slider.value; draw(); });
    // point at the chart: the nearest step; press on it: also the nearest circuit at that step
    function at(e, pickLine) {
      var r = svg.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * W, py = (e.clientY - r.top) / r.height * H, best = 0;
      K.forEach(function (k, j) { if (Math.abs(x(k) - px) < Math.abs(x(K[best]) - px)) best = j; });
      ki = best;
      if (pickLine) { var bi = sel, bd = 1e9; D.forEach(function (d, i) { var dd = Math.abs(y(d.v[best]) - py); if (dd < bd) { bd = dd; bi = i; } }); if (bd < 24) sel = bi; }
      draw();
    }
    svg.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' || e.buttons) at(e, false); });
    svg.addEventListener('pointerdown', function (e) { at(e, true); });
    draw();
    box.classList.add('ready');
  })();

  /* ------------------------------------------------------------ home: section progress under the top bar
     A 2 px line that follows the scroll position directly (no transition, so nothing animates on its own), with a
     tick where each numbered section starts. Ink grey, not the accent: the orange stays on Join the beta (S10). */
  (function () {
    if (!header || !doc.body.classList.contains('home')) return;
    var secs = [].slice.call(doc.querySelectorAll('main section.s[id]'));
    if (secs.length < 2) return;
    var bar = doc.createElement('div'); bar.className = 'secprog'; bar.setAttribute('aria-hidden', 'true');
    var fill = doc.createElement('i'); bar.appendChild(fill);
    var ticks = secs.map(function () { var b = doc.createElement('b'); bar.appendChild(b); return b; });
    header.appendChild(bar);
    var range = 1, pending = false;
    function layout() {
      range = Math.max(1, pageScrollHeight() - pageHeight());
      secs.forEach(function (el, k) {
        var y = el.getBoundingClientRect().top + pageY() - headH();
        ticks[k].style.left = Math.min(100, Math.max(0, y / range * 100)).toFixed(3) + '%';
      });
      draw();
    }
    function draw() {
      pending = false;
      var f = Math.min(1, Math.max(0, pageY() / range));
      fill.style.width = (f * 100).toFixed(3) + '%';
      bar.classList.toggle('on', pageY() > 8);
    }
    scrollHost.addEventListener('scroll', function () { if (!pending) { pending = true; requestAnimationFrame(draw); } }, { passive: true });
    addEventListener('resize', layout);
    addEventListener('load', layout);
    if ('ResizeObserver' in window) new ResizeObserver(layout).observe(doc.body);
    layout();
  })();

  /* ------------------------------------------------------------ recorded clips: the poster loads when the clip nears the screen */
  (function () {
    var vs = [].slice.call(doc.querySelectorAll('video[data-poster]'));
    var set = function (v) { if (!v.getAttribute('poster')) v.setAttribute('poster', v.getAttribute('data-poster')); };
    if (!('IntersectionObserver' in window)) { vs.forEach(set); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { set(e.target); io.unobserve(e.target); } }); }, { rootMargin: '600px 0px' });
    vs.forEach(function (v) { io.observe(v); });
  })();

  /* ------------------------------------------------------------ image viewer */
  if (window.BSZoom) window.BSZoom.init(doc);
})();
