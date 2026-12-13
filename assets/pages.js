/* BetterSPICE website: the inner pages. Plain script, no dependencies, nothing is sent anywhere.
 * Feature explorer (search, areas, scroll-spy), the calculators (formulas ported from the app, ui/src/calc/defs),
 * the license contents and the 404 page. Motion follows MOTION.md: 150 / 300 / 500 / 1200 ms, ease-move for moves,
 * linear fades, nothing scales, nothing loops. */
(function () {
  'use strict';
  var scrollHost = document.getElementById('spice-reference') || document.getElementById('landing-content') || window;
  function pageY(){return scrollHost===window?window.scrollY:scrollHost.scrollTop;}
  function pageHeight(){return scrollHost===window?window.innerHeight:scrollHost.clientHeight;}
  function pageScrollHeight(){return scrollHost===window?document.documentElement.scrollHeight:scrollHost.scrollHeight;}
  function pageScrollTo(x,y){scrollHost.scrollTo(x,y);}

  var doc = document;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || doc).querySelectorAll(s)); };

  /* ------------------------------------------------------------ travel: --ease-move, cubic-bezier(0.34, 0, 0.11, 1), 1200 ms */
  function bezier(x1, y1, x2, y2) {
    var cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    var X = function (t) { return ((ax * t + bx) * t + cx) * t; }, Y = function (t) { return ((ay * t + by) * t + cy) * t; };
    var dX = function (t) { return (3 * ax * t + 2 * bx) * t + cx; };
    return function (x) {
      var t = x, i, d;
      for (i = 0; i < 8; i++) { d = X(t) - x; if (Math.abs(d) < 1e-6) return Y(t); var s = dX(t); if (Math.abs(s) < 1e-6) break; t -= d / s; }
      var lo = 0, hi = 1; t = x;
      for (i = 0; i < 30; i++) { d = X(t); if (Math.abs(d - x) < 1e-6) break; if (x > d) lo = t; else hi = t; t = (lo + hi) / 2; }
      return Y(t);
    };
  }
  var easeMove = bezier(0.34, 0, 0.11, 1);
  var travel = null;
  function travelTo(y, done) {
    y = Math.max(0, Math.min(y, pageScrollHeight() - pageHeight()));
    if (travel) cancelAnimationFrame(travel);
    if (reduce || Math.abs(y - pageY()) < 4) { pageScrollTo(0, y); if (done) done(); return; }
    var y0 = pageY(), t0 = performance.now();
    var stop = function () { if (travel) { cancelAnimationFrame(travel); travel = null; } off(); };
    var off = function () { removeEventListener('wheel', stop); removeEventListener('touchstart', stop); };
    addEventListener('wheel', stop, { passive: true }); addEventListener('touchstart', stop, { passive: true });
    var step = function (now) {
      var u = Math.min(1, (now - t0) / 1200);
      pageScrollTo(0, y0 + (y - y0) * easeMove(u));
      if (u < 1) travel = requestAnimationFrame(step); else { travel = null; off(); if (done) done(); }
    };
    travel = requestAnimationFrame(step);
  }
  var header = $('.foundation-header');
  var headH = function () { return header ? header.getBoundingClientRect().height : 0; };

  /* ================================================================================================ feature explorer */
  (function () {
    var root = $('.fx');
    if (!root) return;
    var input = $('#fx-q'), form = $('.fx-search'), side = $('.fx-side'), main = $('.fx-main'), empty = $('.fx-empty'), count = $('#fx-count');
    var areas = $$('.fx-area'), links = $$('.fx-nav a');
    var rows = $$('.fx-list > li').map(function (li) {
      var t = $('.t', li), s = $('.s', li), b = $('.b', li), det = $('details', li), area = li.closest('.fx-area');
      var head = (t.textContent + ' ' + s.textContent).toLowerCase();
      var all = head + ' ' + b.textContent.toLowerCase() + ' ' + (li.getAttribute('data-words') || '').toLowerCase() + ' ' + $('.eyebrow', area).textContent.toLowerCase();
      return { li: li, t: t, s: s, det: det, area: area, head: head, all: all, th: t.innerHTML, sh: s.innerHTML, auto: false };
    });
    var total = rows.length;
    var stickyOff = function () {
      var st = getComputedStyle(side).position === 'sticky' && innerWidth <= 1080 ? side.getBoundingClientRect().height : 0;
      return headH() + st + 16;
    };

    /* marks every match of the tokens in the text nodes of el */
    function mark(el, toks) {
      var walker = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [], n;
      while ((n = walker.nextNode())) nodes.push(n);
      var re = new RegExp('(' + toks.map(function (t) { return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')', 'gi');
      nodes.forEach(function (node) {
        var txt = node.nodeValue; re.lastIndex = 0;
        if (!re.test(txt)) return;
        var frag = doc.createDocumentFragment(), last = 0; re.lastIndex = 0;
        txt.replace(re, function (m, g, i) {
          if (i > last) frag.appendChild(doc.createTextNode(txt.slice(last, i)));
          var mk = doc.createElement('mark'); mk.textContent = m; frag.appendChild(mk); last = i + m.length;
        });
        if (last < txt.length) frag.appendChild(doc.createTextNode(txt.slice(last)));
        node.parentNode.replaceChild(frag, node);
      });
    }
    function filter(q, keepScroll) {
      var toks = q.toLowerCase().split(/\s+/).filter(Boolean), shown = 0, per = {};
      rows.forEach(function (r) {
        r.t.innerHTML = r.th; r.s.innerHTML = r.sh;
        var ok = toks.every(function (t) { return r.all.indexOf(t) >= 0; });
        r.li.hidden = !ok;
        if (r.auto && (!ok || !toks.length)) { r.det.open = false; r.auto = false; }
        if (!ok) return;
        shown++; per[r.area.id] = (per[r.area.id] || 0) + 1;
        if (toks.length) {
          mark(r.t, toks); mark(r.s, toks);
          var inHead = toks.every(function (t) { return r.head.indexOf(t) >= 0; });
          if (!inHead && !r.det.open) { r.det.open = true; r.auto = true; }
        }
      });
      areas.forEach(function (a) { a.hidden = !per[a.id]; });
      links.forEach(function (a) {
        var id = a.getAttribute('data-area'), n = per[id] || 0;
        $('i', a).textContent = n; a.classList.toggle('none', !n);
      });
      main.classList.toggle('fx-q', !!toks.length);
      form.classList.toggle('has-q', !!q);
      empty.hidden = !!shown;
      if (!shown) $('[data-q]', empty).textContent = '“' + q.trim() + '”';
      count.textContent = toks.length ? shown + ' of ' + total + ' features match' : total + ' features in ' + areas.length + ' areas';
      try { var u = new URL(location.href); if (q) u.searchParams.set('q', q); else u.searchParams.delete('q'); history.replaceState(null, '', u.pathname + u.search + u.hash); } catch (e) { /* file:// in some browsers */ }
      if (!keepScroll && toks.length) {
        var top = root.getBoundingClientRect().top + pageY() - headH() - 8;
        if (pageY() > top) pageScrollTo(0, top);
      }
      spy();
    }
    var tmr;
    input.addEventListener('input', function () { clearTimeout(tmr); tmr = setTimeout(function () { filter(input.value); }, 60); });
    input.addEventListener('keydown', function (e) { if (e.key === 'Escape') { input.value = ''; filter(''); } if (e.key === 'Enter') { e.preventDefault(); input.blur(); } });
    $('.fx-clear').addEventListener('click', function () { input.value = ''; filter(''); input.focus(); });
    $$('.chipb', empty).forEach(function (b) { b.addEventListener('click', function () { input.value = b.textContent; filter(input.value); }); });
    doc.addEventListener('keydown', function (e) {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      var t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      e.preventDefault(); input.focus(); input.select();
    });
    $$('[data-fx]').forEach(function (b) {
      b.addEventListener('click', function () {
        var open = b.getAttribute('data-fx') === 'open';
        rows.forEach(function (r) { if (!r.li.hidden) { r.det.open = open; r.auto = false; } });
      });
    });

    /* areas: the current one marked, a click travels to it */
    var cur = null, nav = $('.fx-nav');
    function spy() {
      var line = stickyOff() + 40, c = null;
      areas.forEach(function (a) { if (!a.hidden && a.getBoundingClientRect().top <= line) c = a; });
      if (!c) c = areas.filter(function (a) { return !a.hidden; })[0] || null;
      if (c === cur) return;
      cur = c;
      links.forEach(function (a) {
        var on = !!c && a.getAttribute('data-area') === c.id;
        a.classList.toggle('on', on);
        if (on) {
          a.setAttribute('aria-current', 'true');
          if (nav.scrollWidth > nav.clientWidth + 2) {
            var l = a.offsetLeft - 20, r = a.offsetLeft + a.offsetWidth + 20;
            if (l < nav.scrollLeft || r > nav.scrollLeft + nav.clientWidth) nav.scrollTo({ left: Math.max(0, l), behavior: reduce ? 'auto' : 'smooth' });
          }
        } else a.removeAttribute('aria-current');
      });
    }
    var ticking = false;
    scrollHost.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; spy(); }); } }, { passive: true });
    addEventListener('resize', spy);
    links.forEach(function (a) {
      a.addEventListener('click', function (e) {
        var t = doc.getElementById(a.getAttribute('data-area'));
        if (!t || t.hidden) { e.preventDefault(); return; }
        e.preventDefault();
        history.pushState(null, '', '#' + t.id);
        travelTo(t.getBoundingClientRect().top + pageY() - stickyOff(), function () { var h = $('h2', t); h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); });
      });
    });

    /* groups arrive once: the rows of an area below the fold fade in, 500 ms, opacity only */
    if ('IntersectionObserver' in window && !reduce) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.01 });
      $$('.fx-area .fx-list, .fx-area .fx-head').forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < pageHeight()) return;
        el.classList.add('pg-rv'); io.observe(el);
      });
    }

    /* the start: ?q= and #area or #row */
    var q0 = '';
    try { q0 = new URL(location.href).searchParams.get('q') || ''; } catch (e) { /* ignore */ }
    if (q0) input.value = q0;
    filter(input.value, true);
    if (location.hash.length > 1) {
      var t = doc.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (t) {
        var d = t.matches('li') ? $('details', t) : null;
        if (d) d.open = true;
        addEventListener('load', function () { pageScrollTo(0, t.getBoundingClientRect().top + pageY() - stickyOff()); });
      }
    }
  })();

  /* ================================================================================================ calculators */
  var PFX = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];
  /** the app's formatter: three significant digits and an SI prefix (ui/src/calc/defs, fmt / eng) */
  function eng(v, u, d) {
    if (!isFinite(v)) return '–';
    if (v === 0) return '0 ' + (u || '');
    var a = Math.abs(v), m = PFX[PFX.length - 1];
    for (var i = 0; i < PFX.length; i++) if (a >= PFX[i][0] * 0.9995) { m = PFX[i]; break; }
    return (+(v / m[0]).toPrecision(d || 3)) + ' ' + m[1] + (u || '');
  }
  var num = function (v, d) { return isFinite(v) ? String(+v.toPrecision(d || 3)) : '–'; };
  var SI = { p: 1e-12, n: 1e-9, u: 1e-6, 'µ': 1e-6, m: 1e-3, k: 1e3, K: 1e3, M: 1e6, G: 1e9 };
  /** "4k7", "4.7k", "10 k", "1meg", "2.2e3", "100n", "3V3", "10 mA": a value in the field's base unit */
  function parse(s, unit) {
    s = String(s).trim().replace(/\s+/g, '').replace(',', '.');
    var units = ['ohms', 'ohm', 'Ω', unit || ''].filter(Boolean);
    for (var i = 0; i < units.length; i++) { var u = units[i]; if (u && s.length > u.length && s.slice(-u.length).toLowerCase() === u.toLowerCase()) { s = s.slice(0, -u.length); break; } }
    var m = /^(\d*)([pnuµmkKMGRrVv])(\d+)$/.exec(s);
    if (m) return parseFloat((m[1] || '0') + '.' + m[3]) * (SI[m[2]] || 1);
    m = /^([-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)(meg|[pnuµmkKMG])?$/i.exec(s);
    if (!m) return NaN;
    var k = m[2] ? (m[2].toLowerCase() === 'meg' ? 1e6 : SI[m[2]]) : 1;
    return parseFloat(m[1]) * k;
  }

  /* ------------------------------------------------------------ a small plot: hairline axes, 2 px data lines */
  var NS = 'http://www.w3.org/2000/svg';
  function plot(box, o) {
    if (!box) return;
    var W = 640, H = o.h || 220, L = 52, R = 14, T = 14, B = 30;
    var lx = function (x) { return o.logX ? Math.log10(x) : x; };
    var x0 = lx(o.x[0]), x1 = lx(o.x[1]), y0 = o.y[0], y1 = o.y[1];
    var px = function (x) { return L + (lx(x) - x0) / (x1 - x0) * (W - L - R); };
    var py = function (y) { return T + (1 - (y - y0) / (y1 - y0)) * (H - T - B); };
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + (o.label || '') + '">';
    var i, v;
    (o.yt || []).forEach(function (y) { var Y = py(y).toFixed(1); s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y + '" y2="' + Y + '" style="stroke:#1F1F1F" stroke-width="1"/><text x="' + (L - 8) + '" y="' + (+Y + 4) + '" text-anchor="end" style="fill:var(--muted);font:500 12px Barlow,sans-serif;font-variant-numeric:tabular-nums">' + o.yf(y) + '</text>'; });
    (o.xt || []).forEach(function (x) { var X = px(x).toFixed(1); s += '<line y1="' + T + '" y2="' + (H - B) + '" x1="' + X + '" x2="' + X + '" style="stroke:#1F1F1F" stroke-width="1"/><text x="' + X + '" y="' + (H - B + 18) + '" text-anchor="middle" style="fill:var(--muted);font:500 12px Barlow,sans-serif;font-variant-numeric:tabular-nums">' + o.xf(x) + '</text>'; });
    s += '<path d="M' + L + ' ' + T + 'V' + (H - B) + 'H' + (W - R) + '" fill="none" style="stroke:var(--rule)" stroke-width="1"/>';
    o.series.forEach(function (sr) {
      var d = '';
      for (i = 0; i < sr.pts.length; i++) { v = sr.pts[i]; var Y = Math.max(T - 2, Math.min(H - B + 2, py(v[1]))); d += (i ? 'L' : 'M') + px(v[0]).toFixed(1) + ' ' + Y.toFixed(1); }
      s += '<path d="' + d + '" fill="none" style="stroke:' + sr.color + '" stroke-width="2" stroke-linejoin="round"/>';
    });
    (o.marks || []).forEach(function (m) {
      var X = px(m.x), Y = py(m.y), right = X > W * 0.62;
      s += '<line x1="' + X.toFixed(1) + '" x2="' + X.toFixed(1) + '" y1="' + Y.toFixed(1) + '" y2="' + (H - B) + '" style="stroke:var(--soft)" stroke-width="1" stroke-dasharray="3 3"/>';
      s += '<circle cx="' + X.toFixed(1) + '" cy="' + Y.toFixed(1) + '" r="3.5" style="fill:var(--text)"/>';
      s += '<text x="' + (X + (right ? -8 : 8)).toFixed(1) + '" y="' + (Y - 8).toFixed(1) + '" text-anchor="' + (right ? 'end' : 'start') + '" style="fill:var(--text);font:600 12px Barlow,sans-serif;font-variant-numeric:tabular-nums">' + m.label + '</text>';
    });
    box.innerHTML = s + '</svg>';
  }
  function ticks(a, b, n) {
    var span = b - a, step = Math.pow(10, Math.floor(Math.log10(span / n))), err = n / span * step;
    if (err <= 0.15) step *= 10; else if (err <= 0.35) step *= 5; else if (err <= 0.75) step *= 2;
    var out = []; for (var v = Math.ceil(a / step) * step; v <= b + step * 1e-9; v += step) out.push(+v.toPrecision(12));
    return out;
  }
  function decades(a, b) { var out = []; for (var e = Math.ceil(Math.log10(a) - 1e-9); e <= Math.floor(Math.log10(b) + 1e-9); e++) out.push(Math.pow(10, e)); return out; }

  /* ------------------------------------------------------------ the calculator frame: fields, segments, outputs */
  function Calc(el, run) {
    var self = this;
    this.el = el;
    this.choice = {};
    $$('.seg', el).forEach(function (g) {
      var key = g.getAttribute('data-choice');
      $$('button', g).forEach(function (b) {
        if (b.getAttribute('aria-pressed') === 'true') self.choice[key] = b.value;
        b.addEventListener('click', function () {
          $$('button', g).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
          self.choice[key] = b.value; self.update();
        });
      });
    });
    $$('input, select', el).forEach(function (i) { i.addEventListener('input', function () { self.update(); }); });
    $('form', el).addEventListener('submit', function (e) { e.preventDefault(); self.update(); });
    this.run = run;
    this.update();
  }
  Calc.prototype.v = function (name) {
    var i = $('[name="' + name + '"]', this.el);
    if (!i) return NaN;
    if (i.tagName === 'SELECT') return i.value;
    var x = parse(i.value, i.getAttribute('data-unit'));
    var bad = !isFinite(x) || (i.hasAttribute('data-min') && x < +i.getAttribute('data-min')) || (i.hasAttribute('data-max') && x > +i.getAttribute('data-max'));
    if (bad && !i.closest('.fld').hidden) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid');
    return bad ? NaN : x;
  };
  Calc.prototype.show = function (name, on) { var f = $('[data-f="' + name + '"]', this.el); if (f) f.hidden = !on; };
  Calc.prototype.out = function (o) { var el = this.el; Object.keys(o).forEach(function (k) { var x = $('[data-out="' + k + '"]', el); if (x) x.textContent = o[k]; }); };
  Calc.prototype.label = function (k, t) { var x = $('[data-k="' + k + '"]', this.el); if (x) x.textContent = t; };
  Calc.prototype.msg = function (text, kind) { var m = $('.calc-msg', this.el); m.textContent = text || ''; m.className = 'calc-msg' + (kind ? ' ' + kind : ''); };
  Calc.prototype.update = function () {
    var outs = $$('[data-out]', this.el);
    try {
      var bad = this.run(this);
      if (bad) { outs.forEach(function (o) { if (o.tagName !== 'TBODY') o.textContent = '–'; }); this.msg(bad, 'bad'); }
    } catch (e) { this.msg('This calculator stopped on an error. Change a value to try again.', 'bad'); }
  };
  function bad(name) { return 'Check ' + name + ': it needs a number, with an optional prefix such as k, m or µ.'; }
  var warnMsg = function (c, ws, note) { if (ws.length) c.msg(ws.join(' '), 'warn'); else c.msg(note || ''); };

  /* ------------------------------------------------------------ standard values (IEC 60063), ui/src/calc/lib/num.ts */
  var E12 = [1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
  var E24 = [1.0, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2.0, 2.2, 2.4, 2.7, 3.0, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1];
  var E96 = '1.00 1.02 1.05 1.07 1.10 1.13 1.15 1.18 1.21 1.24 1.27 1.30 1.33 1.37 1.40 1.43 1.47 1.50 1.54 1.58 1.62 1.65 1.69 1.74 1.78 1.82 1.87 1.91 1.96 2.00 2.05 2.10 2.15 2.21 2.26 2.32 2.37 2.43 2.49 2.55 2.61 2.67 2.74 2.80 2.87 2.94 3.01 3.09 3.16 3.24 3.32 3.40 3.48 3.57 3.65 3.74 3.83 3.92 4.02 4.12 4.22 4.32 4.42 4.53 4.64 4.75 4.87 4.99 5.11 5.23 5.36 5.49 5.62 5.76 5.90 6.04 6.19 6.34 6.49 6.65 6.81 6.98 7.15 7.32 7.50 7.68 7.87 8.06 8.25 8.45 8.66 8.87 9.09 9.31 9.53 9.76'.split(' ').map(Number);
  var SERIES = { E12: E12, E24: E24, E96: E96 };
  var clean = function (v) { return +v.toPrecision(6); };
  function seriesValues(name, lo, hi) {
    if (!(lo > 0) || !isFinite(hi) || !(hi >= lo) || Math.log10(hi) - Math.log10(lo) > 40) return [];
    var m = SERIES[name] || E24, out = [];
    for (var d = Math.floor(Math.log10(lo)) - 1; d <= Math.ceil(Math.log10(hi)); d++) m.forEach(function (k) { var v = clean(k * Math.pow(10, d)); if (v >= lo * (1 - 1e-9) && v <= hi * (1 + 1e-9)) out.push(v); });
    return out;
  }
  function around(x, name) {
    if (!(x > 0) || !isFinite(x * 20)) return [x, x];
    var vals = seriesValues(name, x / 20, x * 20), lo = vals[0], hi = vals[vals.length - 1], i;
    for (i = 0; i < vals.length; i++) if (vals[i] <= x * (1 + 1e-9)) lo = vals[i];
    for (i = vals.length - 1; i >= 0; i--) if (vals[i] >= x * (1 - 1e-9)) hi = vals[i];
    return [lo, hi];
  }

  /* ------------------------------------------------------------ 1. voltage divider, ui/src/calc/defs/divider.ts */
  var par = function (a, b) { return isFinite(b) ? a * b / (a + b) : a; };
  function bestPairs(vin, vo, rtot, series, rl, n) {
    if (!(vin > 0) || !(vo > 0) || vo >= vin || !(rtot > 0)) return [];
    var out = [], seen = {};
    seriesValues(series, rtot / 100, rtot * 3.2).forEach(function (r2) {
      var q = par(r2, rl), r1x = q * (vin / vo - 1);
      if (!(r1x > 0)) return;
      var ar = around(r1x, series);
      (ar[0] === ar[1] ? [ar[0]] : ar).forEach(function (r1) {
        if (r1 + r2 < rtot / 3.17 || r1 + r2 > rtot * 3.17) return;
        var k = r1 + '/' + r2; if (seen[k]) return; seen[k] = 1;
        var v = vin * q / (r1 + q), i = vin / (r1 + q);
        out.push({ r1: r1, r2: r2, vout: v, err: v / vo - 1, i: i, p: vin * i });
      });
    });
    var dist = function (p) { return Math.abs(Math.log((p.r1 + p.r2) / rtot)); };
    out.sort(function (a, b) { return Math.abs(a.err) - Math.abs(b.err) || dist(a) - dist(b); });
    return out.slice(0, n || 10);
  }
  window.BSCalc = { parse: parse, eng: eng, bestPairs: bestPairs };
  var pct = function (e) { return (e >= 0 ? '+' : '−') + Math.abs(e * 100).toFixed(3) + ' %'; };
  function divider(c) {
    var pick = c.choice.mode === 'pick', load = c.choice.load === 'yes', unk = c.choice.unk || 'vo';
    ['vin', 'vout', 'rtot', 'e'].forEach(function (k) { c.show(k, pick); });
    ['vs', 'r1', 'r2', 'vo'].forEach(function (k) { c.show(k, !pick && k !== unk); });
    c.show('unk', !pick); c.show('rl', load);
    $('.pairs', c.el).hidden = !pick; $('.seg[data-choice="unk"]', c.el).closest('.seg').hidden = pick;
    var rl = load ? c.v('rl') : Infinity;
    if (!(rl > 0)) return 'The load has to be above zero ohms.';
    if (pick) {
      var vin = c.v('vin'), vo = c.v('vout'), rt = c.v('rtot'), series = c.v('e');
      if (!(vin > 0)) return 'The input voltage has to be above zero.';
      if (!(vo > 0)) return 'The output voltage has to be above zero.';
      if (!(vo < vin)) return 'A divider only gives an output below its input.';
      if (!(rt > 0)) return 'The total resistance has to be above zero.';
      var ps = bestPairs(vin, vo, rt, series, rl, 5), b = ps[0];
      if (!b) return 'No ' + series + ' pair in that range. Change the total resistance.';
      c.label('a', 'R1, top'); c.label('b', 'R2, bottom'); c.label('c', 'Output'); c.label('d', 'Error'); c.label('e', 'Divider current'); c.label('f', 'Divider power');
      c.out({ a: eng(b.r1, 'Ω'), b: eng(b.r2, 'Ω'), c: eng(b.vout, 'V', 5), d: pct(b.err), e: eng(b.i, 'A'), f: eng(b.p, 'W') });
      $('.pairs tbody', c.el).innerHTML = ps.map(function (p) { return '<tr><td>' + eng(p.r1, 'Ω') + '</td><td>' + eng(p.r2, 'Ω') + '</td><td class="n">' + eng(p.vout, 'V', 5) + '</td><td class="n">' + pct(p.err) + '</td><td class="n">' + eng(p.i, 'A') + '</td></tr>'; }).join('');
      var ws = []; if (load && rl < 10 * (b.r1 + b.r2)) ws.push('The load of ' + eng(rl, 'Ω') + ' is close to the divider resistance (' + eng(b.r1 + b.r2, 'Ω') + '), so the output moves with it. A lower total resistance or a buffer keeps it steady.');
      warnMsg(c, ws, 'Ratio Vout / Vin = ' + (vo / vin).toFixed(4) + '. The ' + ps.length + ' best ' + series + ' pairs near ' + eng(rt, 'Ω') + ' in total, best first.' + (load ? ' The load is in parallel with R2.' : ''));
      return;
    }
    var k = { vs: c.v('vs'), r1: c.v('r1'), r2: c.v('r2'), vo: c.v('vo') }, NAME = { vs: 'input voltage (Vs)', r1: 'R1', r2: 'R2', vo: 'output voltage (Vout)' };
    var keys = ['vs', 'r1', 'r2', 'vo'];
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i]; if (key === unk) continue;
      if (!isFinite(k[key])) return 'The ' + NAME[key] + ' is not a number.';
      if (k[key] < 0) return 'The ' + NAME[key] + ' cannot be negative.';
      if ((key === 'r1' || key === 'r2') && k[key] === 0) return NAME[key] + ' cannot be zero: a resistor of zero ohms is a wire.';
    }
    var vs = k.vs, r1 = k.r1, r2 = k.r2, vout = k.vo;
    if (unk !== 'vs' && !(vs > 0)) return 'The input voltage has to be above zero.';
    if (unk === 'vo') vout = vs * par(r2, rl) / (r1 + par(r2, rl));
    else {
      if (!(vout > 0)) return 'The output voltage has to be above zero.';
      if (unk === 'vs') vs = vout * (r1 + par(r2, rl)) / par(r2, rl);
      else {
        if (vout > vs) return 'Vout (' + eng(vout, 'V') + ') is above Vs (' + eng(vs, 'V') + '). A divider only gives an output below its input.';
        if (vout === vs) return 'Vout equals Vs. That needs R1 at zero ohms or R2 open, so there is no divider to size.';
        if (unk === 'r1') r1 = par(r2, rl) * (vs / vout - 1);
        else {
          var q = r1 * vout / (vs - vout);
          if (isFinite(rl)) { if (!(q < rl)) return 'With R1 = ' + eng(r1, 'Ω') + ' and a load of ' + eng(rl, 'Ω') + ' the output cannot reach ' + eng(vout, 'V') + '.'; r2 = q * rl / (rl - q); } else r2 = q;
        }
      }
    }
    var qq = par(r2, rl), I = vs / (r1 + qq), vo2 = vs * qq / (r1 + qq);
    var head = unk === 'vo' ? ['Output (Vout)', eng(vo2, 'V', 5)] : unk === 'vs' ? ['Input (Vs)', eng(vs, 'V', 5)] : [unk === 'r1' ? 'R1, top' : 'R2, bottom', eng(unk === 'r1' ? r1 : r2, 'Ω', 5)];
    c.label('a', head[0]); c.label('b', unk === 'vo' ? 'Ratio Vout / Vs' : 'Output (Vout)'); c.label('c', 'Divider current'); c.label('d', 'Power in R1'); c.label('e', 'Power in R2'); c.label('f', 'Output resistance');
    c.out({ a: head[1], b: unk === 'vo' ? num(vo2 / vs, 5) : eng(vo2, 'V', 5), c: eng(I, 'A'), d: eng(I * I * r1, 'W'), e: eng(vo2 * vo2 / r2, 'W'), f: eng(par(r1, r2), 'Ω') });
    var ws2 = []; if (load && rl < 10 * (r1 + r2)) ws2.push('The load of ' + eng(rl, 'Ω') + ' is close to the divider resistance (' + eng(r1 + r2, 'Ω') + '), so the output moves with it.');
    warnMsg(c, ws2, 'Ratio Vout / Vs = ' + (vo2 / vs).toFixed(5) + '. Total power ' + eng(vs * I, 'W') + '.' + (load ? ' The load is in parallel with R2.' : ''));
  }

  /* ------------------------------------------------------------ 2. time constant, ui/src/calc/defs/tau.ts */
  function tau(c) {
    var rl = c.choice.ckt === 'RL';
    c.show('c', !rl); c.show('l', rl);
    var r = c.v('r'), cc = c.v('c'), l = c.v('l'), p = c.v('pct'), vs = c.v('vs');
    if (!(r > 0)) return bad('the resistance');
    if (!rl && !(cc > 0)) return bad('the capacitance');
    if (rl && !(l > 0)) return bad('the inductance');
    if (!(p > 0 && p < 100)) return 'The percentage has to be between 0 and 100.';
    if (!(vs >= 0)) return bad('the step');
    var t = rl ? l / r : r * cc, pp = Math.min(99.9999, Math.max(0.0001, p)) / 100;
    var tp = -t * Math.log(1 - pp), rise = t * Math.log(9), settle = t * Math.log(50);
    c.label('b', 'Time to ' + (+(pp * 100).toPrecision(4)) + ' %');
    c.out({ a: eng(t, 's'), b: eng(tp, 's'), c: eng(rise, 's'), d: eng(settle, 's'), e: eng(vs * (1 - Math.exp(-1)), 'V'), f: eng(vs * pp, 'V') });
    c.msg('After one τ the ' + (rl ? 'current' : 'capacitor voltage') + ' is at 63.2 % of the step, after 5 τ at 99.3 %.');
    var pts = []; for (var i = 0; i <= 200; i++) { var x = 6 * t * i / 200; pts.push([x, 100 * (1 - Math.exp(-x / t))]); }
    plot($('.calc-plot .pl', c.el), { label: 'Step response', x: [0, 6 * t], y: [0, 105], series: [{ pts: pts, color: 'var(--accent)' }],
      xt: ticks(0, 6 * t, 6), xf: function (x) { return eng(x, 's', 2); }, yt: [0, 25, 50, 75, 100], yf: function (y) { return y + ' %'; },
      marks: [{ x: t, y: 63.2, label: 'τ ' + eng(t, 's') }, { x: tp, y: pp * 100, label: (+(pp * 100).toPrecision(3)) + ' % at ' + eng(tp, 's') }] });
  }

  /* ------------------------------------------------------------ 3. LC resonance, ui/src/calc/defs/lc.ts */
  function lc(c) {
    var parl = c.choice.topo === 'parallel';
    var l = c.v('l'), cc = c.v('c'), r = c.v('r');
    if (!(l > 0)) return bad('the inductance');
    if (!(cc > 0)) return bad('the capacitance');
    if (!(r > 0)) return 'The resistance has to be above zero ohms.';
    var f0 = 1 / (2 * Math.PI * Math.sqrt(l * cc)), z0 = Math.sqrt(l / cc), q = parl ? r / z0 : z0 / r, bw = f0 / q;
    c.out({ a: eng(f0, 'Hz'), b: eng(z0, 'Ω'), c: num(q, 3), d: eng(bw, 'Hz') });
    var ws = []; if (q < 0.5) ws.push('Q is ' + q.toPrecision(2) + ', below 0.5: the circuit is overdamped and shows no peak.');
    warnMsg(c, ws, parl ? 'The tank is fed through R, so R sets its Q.' : 'Series resonance: the output is taken across R, so the response is a band pass that peaks at f0.');
    var span = Math.max(10, Math.min(1000, 20 / Math.min(q, 20) * 10)), lo = f0 / span, hi = f0 * span, pts = [];
    for (var i = 0; i <= 300; i++) {
      var f = lo * Math.pow(hi / lo, i / 300), w = 2 * Math.PI * f, x = w * l - 1 / (w * cc), mag;
      if (parl) { var b = 1 / (w * l) - w * cc; mag = 1 / Math.hypot(1, r * b); } // 1 / (1 + R Y_tank), Y_tank = j(wC - 1/(wL))
      else mag = r / Math.hypot(r, x);                                         // R / (R + j(wL - 1/(wC)))
      pts.push([f, Math.max(-60, 20 * Math.log10(mag))]);
    }
    var marks = [{ x: f0, y: 0, label: 'f0 ' + eng(f0, 'Hz') }];
    plot($('.calc-plot .pl', c.el), { label: 'Response', logX: true, x: [lo, hi], y: [-60, 5], series: [{ pts: pts, color: 'var(--accent)' }],
      xt: decades(lo, hi), xf: function (x) { return eng(x, 'Hz', 2); }, yt: [-60, -40, -20, 0], yf: function (y) { return y + ' dB'; }, marks: marks });
  }

  /* ------------------------------------------------------------ 4. 555 timer, ui/src/calc/defs/timer555.ts */
  var LN2 = Math.LN2;
  function astable(ra, rb, cc, diode, vcc, vd) {
    var lnC = diode && vd > 0 ? Math.log((vcc * 2 / 3 - vd) / (vcc / 3 - vd)) : LN2;
    var th = (diode ? lnC * ra : LN2 * (ra + rb)) * cc, tl = LN2 * rb * cc, T = th + tl;
    return { th: th, tl: tl, T: T, f: 1 / T, duty: th / T };
  }
  function astableSolve(f, duty, cc, diode, vcc, vd) {
    var T = 1 / f, th = duty * T, tl = T - th, rb = tl / (LN2 * cc);
    var lnC = diode && vd > 0 ? Math.log((vcc * 2 / 3 - vd) / (vcc / 3 - vd)) : LN2;
    return { ra: diode ? th / (lnC * cc) : th / (LN2 * cc) - rb, rb: rb };
  }
  function t555(c) {
    var mono = c.choice.mode === 'mono', diode = c.choice.net === 'diode', design = c.choice.solve === 'design';
    c.show('ra', !mono && !design); c.show('rb', !mono && !design); c.show('f', !mono && design); c.show('duty', !mono && design);
    c.show('vd', !mono && diode); c.show('rm', mono);
    $('.seg[data-choice="net"]', c.el).hidden = mono; $('.seg[data-choice="solve"]', c.el).hidden = mono;
    var vcc = c.v('vcc'), cc = c.v('c'), vd = diode ? c.v('vd') : 0;
    if (!(vcc >= 4.5 && vcc <= 18)) return 'The supply has to be between 4.5 V and 18 V for an NE555.';
    if (!(cc > 0)) return bad('the timing capacitor');
    var ws = [], i, x;
    var sq = [], cap = [], N = 400;
    if (mono) {
      var r = c.v('rm'); if (!(r > 0)) return bad('R');
      var t = 1.1 * r * cc;
      if (r < 1e3) ws.push('R below 1 kΩ draws too much from the supply while the capacitor charges. The datasheet range for R is 1 kΩ to 10 MΩ.');
      if (r > 10e6) ws.push('R above 10 MΩ is limited by the threshold input current, so the pulse gets longer than 1.1 R C.');
      if (cc < 100e-12) ws.push('A timing capacitor under 100 pF is dominated by stray capacitance, so the pulse is not 1.1 R C.');
      c.label('a', 'Pulse width'); c.label('b', 'Resistor'); c.label('c', 'Capacitor'); c.label('d', 'Trigger low for less than'); c.label('e', 'Formula'); c.label('f', 'Supply');
      c.out({ a: eng(t, 's'), b: eng(r, 'Ω'), c: eng(cc, 'F'), d: eng(t, 's'), e: '1.1 · R · C', f: eng(vcc, 'V') });
      var span = t * 2.2, t0 = t * 0.15, tau = r * cc;
      for (i = 0; i <= 220; i++) { x = span * i / 220; var vc = x >= t0 && x <= t0 + t ? vcc * (1 - Math.exp(-(x - t0) / tau)) : 0; sq.push([x, x >= t0 && x < t0 + t ? vcc : 0]); cap.push([x, vc]); }
      warnMsg(c, ws, 'The output goes high at the trigger and low again when the capacitor reaches 2/3 of the supply.');
      $('.calc-plot .ttl > span', c.el).textContent = 'Trigger to pulse end';
      plot($('.calc-plot .pl', c.el), { label: 'Monostable', x: [0, span], y: [-0.4, vcc * 1.12], series: [{ pts: cap, color: 'var(--info)' }, { pts: sq, color: 'var(--accent)' }],
        xt: ticks(0, span, 6), xf: function (v) { return eng(v, 's', 2); }, yt: [0, vcc / 3, vcc * 2 / 3, vcc], yf: function (v) { return num(v, 2) + ' V'; } });
      return;
    }
    var ra, rb, dutyIn;
    if (design) {
      var f = c.v('f'); dutyIn = c.v('duty');
      if (!(f > 0)) return bad('the frequency');
      if (!(dutyIn >= 1 && dutyIn <= 99)) return 'The duty cycle has to be between 1 and 99 %.';
      var sol = astableSolve(f, dutyIn / 100, cc, diode, vcc, vd); ra = sol.ra; rb = sol.rb;
      if (!diode && dutyIn / 100 <= 0.5) ws.push('Without the diode the duty is always above 50 %. Add the diode across RB, or invert the output.');
      if (!diode && ra <= 0) ra = 1e3;
    } else { ra = c.v('ra'); rb = c.v('rb'); if (!(ra > 0)) return bad('RA'); if (!(rb > 0)) return bad('RB'); }
    if (diode && !(vd >= 0 && vd < vcc / 3)) return 'The diode drop has to be between 0 V and a third of the supply.';
    var a = astable(ra, rb, cc, diode, vcc, vd);
    if (ra < 1e3) ws.push('RA below 1 kΩ lets the discharge pin pass ' + eng(vcc / Math.max(ra, 1e-3), 'A') + ' while it shorts RA. Keep RA at 1 kΩ or more.');
    if (rb < 1e3) ws.push('RB below 1 kΩ is outside the datasheet range of 1 kΩ to 10 MΩ.');
    if (ra + rb > 10e6) ws.push('RA + RB above 10 MΩ is limited by the threshold input current.');
    if (!diode && a.duty <= 0.5 + 1e-9) ws.push('The duty cannot go under 50 % without the diode across RB.');
    else if (!diode && a.duty < 0.55) ws.push('The duty is close to 50 %. Make RB much larger than RA for a square wave, or add the diode across RB for 50 % with RA = RB.');
    if (a.f > 500e3) ws.push('Above about 500 kHz a bipolar 555 drifts from these equations. Use a CMOS 555 and a smaller capacitor.');
    if (a.th < 10e-6 || a.tl < 10e-6) ws.push('A phase shorter than a few microseconds is limited by the 555 propagation delays, so the real frequency is lower.');
    c.label('a', 'Frequency'); c.label('b', design ? 'RA' : 'Duty cycle'); c.label('c', design ? 'RB' : 'Period'); c.label('d', 'Output high'); c.label('e', 'Output low'); c.label('f', design ? 'Duty cycle' : 'Period');
    c.out({ a: eng(a.f, 'Hz'), b: design ? eng(ra, 'Ω') : num(a.duty * 100, 3) + ' %', c: design ? eng(rb, 'Ω') : eng(a.T, 's'), d: eng(a.th, 's'), e: eng(a.tl, 's'), f: design ? num(a.duty * 100, 3) + ' %' : eng(a.T, 's') });
    warnMsg(c, ws, 'The timing does not depend on the supply. It only sets the plotted levels.');
    var tauC = (diode ? ra : ra + rb) * cc, tauD = rb * cc, lo = vcc / 3, hi = vcc * 2 / 3, sp = a.T * 2.2;
    for (i = 0; i <= N; i++) {
      x = sp * i / N; var ph = x % a.T, high = ph < a.th;
      sq.push([x, high ? vcc : 0]);
      cap.push([x, high ? vcc - (vcc - lo) * Math.exp(-ph / tauC) : hi * Math.exp(-(ph - a.th) / tauD)]);
    }
    $('.calc-plot .ttl > span', c.el).textContent = 'Output and capacitor, two periods';
    plot($('.calc-plot .pl', c.el), { label: 'Output and capacitor', x: [0, sp], y: [-0.4, vcc * 1.12], series: [{ pts: cap, color: 'var(--info)' }, { pts: sq, color: 'var(--accent)' }],
      xt: ticks(0, sp, 6), xf: function (v) { return eng(v, 's', 2); }, yt: [0, lo, hi, vcc], yf: function (v) { return num(v, 2) + ' V'; } });
  }

  /* ------------------------------------------------------------ 5. LED resistor, ui/src/calc/defs/led.ts */
  var VT = 1.380649e-23 * 300.15 / 1.602176634e-19; // tnom 27 C
  var COLOUR = { red: [1.9, 2], orange: [1.9, 2], yellow: [1.9, 2], green: [2.0, 2], blue: [2.6, 2], white: [2.6, 2], uv: [2.6, 2], ir: [1.6, 1] };
  function ledModel(vf0, i0, colour) {
    var nr = COLOUR[colour] || COLOUR.red, n = nr[0], rs = nr[1];
    var is = i0 / (Math.exp((vf0 - i0 * rs) / (n * VT)) - 1);
    return { n: n, rs: rs, is: is, v: function (i) { return n * VT * Math.log(i / is + 1) + i * rs; } };
  }
  function currentWith(vs, cnt, r, m) {
    var lo = 0, hi = Math.max(vs / Math.max(r, 1e-9), 1e-9) * 1.0001 + 1e-9;
    for (var k = 0; k < 200; k++) { var mid = (lo + hi) / 2; if (cnt * m.v(mid) + mid * r > vs) hi = mid; else lo = mid; }
    return (lo + hi) / 2;
  }
  var RATINGS = [0.1, 0.125, 0.25, 0.5, 1, 2, 3, 5];
  function ledNearest(x, series) {
    // led.ts keeps its own around(): the decade of x and one either side
    var m = SERIES[series] || E24, dec = Math.floor(Math.log10(x) + 1e-12), vals = [], d, i;
    for (d = dec - 1; d <= dec + 1; d++) m.forEach(function (k) { vals.push(+(k * Math.pow(10, d)).toPrecision(6)); });
    var lo = vals[0], hi = vals[vals.length - 1];
    for (i = 0; i < vals.length; i++) if (vals[i] <= x * (1 + 1e-9)) lo = vals[i];
    for (i = vals.length - 1; i >= 0; i--) if (vals[i] >= x * (1 - 1e-9)) hi = vals[i];
    return { lo: lo, hi: hi, near: Math.abs(Math.log(x / lo)) <= Math.abs(Math.log(hi / x)) ? lo : hi };
  }
  function led(c) {
    var colour = c.v('color'), series = c.v('series');
    var vs = c.v('vs'), vf0 = c.v('vf'), ift = c.v('ift'), cntIn = c.v('count'), iT = c.v('i');
    if (!(vs > 0)) return bad('the supply voltage');
    if (!(vf0 >= 0.5 && vf0 <= 10)) return 'The forward voltage has to be between 0.5 V and 10 V.';
    if (!(ift > 0)) return bad('the test current');
    if (!(cntIn >= 1)) return 'At least one LED in the string.';
    if (!(iT > 0)) return bad('the LED current');
    var cnt = Math.min(50, Math.max(1, Math.round(cntIn))), m = ledModel(vf0, Math.max(ift, 1e-6), colour), ws = [];
    if (cntIn > 50) ws.push('At most 50 LEDs in one string.');
    var rExact = (vs - cnt * m.v(iT)) / iT, vfT = m.v(iT);
    if (rExact <= 0) return 'The supply of ' + eng(vs, 'V') + ' is below the string voltage ' + eng(cnt * vfT, 'V') + ' at ' + eng(iT, 'A') + '. Raise the supply or use fewer LEDs in series.';
    var nb = ledNearest(rExact, series), rStd = nb.near, iAct = currentWith(vs, cnt, rStd, m), vfAct = m.v(iAct), pR = iAct * iAct * rStd;
    var rating = RATINGS.filter(function (x) { return x >= pR * 2; })[0] || RATINGS[RATINGS.length - 1];
    if (pR > 0.25) ws.push('The resistor dissipates ' + eng(pR, 'W') + ', above the 0.25 W of a quarter-watt part. Use a ' + eng(rating, 'W') + ' resistor or lower the supply.');
    else if (pR > 0.125) ws.push('The resistor dissipates ' + eng(pR, 'W') + '. A 1/8 W part runs hot, use 1/4 W or larger.');
    if (iAct > 0.03) ws.push('The current of ' + eng(iAct, 'A') + ' is above the 20 to 30 mA of an indicator LED. Check the LED\'s absolute maximum current.');
    if (Math.abs(iAct / iT - 1) > 0.1) ws.push('The nearest ' + series + ' value gives ' + eng(iAct, 'A') + ', ' + Math.round(Math.abs(iAct / iT - 1) * 100) + ' % off target. Use E96 or two resistors in series.');
    if (cnt * vfT > vs * 0.9) ws.push('The LEDs drop over 90 % of the supply, so the current follows the supply and Vf closely. A current source holds it steadier.');
    c.out({ a: eng(rStd, 'Ω'), b: eng(rExact, 'Ω'), c: eng(iAct, 'A'), d: eng(vfAct, 'V'), e: eng(pR, 'W'), f: 'at least ' + eng(rating, 'W'), g: eng(cnt * iAct * vfAct, 'W'), h: nb.lo === nb.hi ? eng(nb.lo, 'Ω') : eng(nb.lo, 'Ω') + ', ' + eng(nb.hi, 'Ω') });
    warnMsg(c, ws, 'Vf is taken at the working current from the datasheet value at the test current, with the LED model of the simulator.');
  }

  /* ------------------------------------------------------------ 6. PCB trace, ui/src/calc/defs/trace.ts and adv/trace/model.ts */
  var MIL = 2.54e-5, OZ_MIL = 1.378, RHO20 = 1.724e-8, TC = 0.00393;
  var FIT_EXT = [215.3, 2, -1.15, -1.0];
  var FIT_INT = { '0.5': { k: [[20, 130], [50, 125], [100, 110]], a: 2, b: -1.10, c: -1.52 }, '1': { k: [[1, 200]], a: 1.9, b: -1.10, c: -1.52 },
    '2': { k: [[1, 300.3]], a: 2, b: -1.15, c: -1.52 }, '3': { k: [[5, 200], [10, 225], [15, 240], [20, 235], [50, 300]], a: 1.9, b: -1.15, c: -1.52 } };
  function kOf(k, w) {
    if (w <= k[0][0]) return k[0][1];
    for (var i = 1; i < k.length; i++) if (w <= k[i][0]) { var t = (w - k[i - 1][0]) / (k[i][0] - k[i - 1][0]); return k[i - 1][1] + t * (k[i][1] - k[i - 1][1]); }
    return k[k.length - 1][1];
  }
  var ozNear = function (oz) { return [0.5, 1, 2, 3].reduce(function (b, k) { return Math.abs(k - oz) < Math.abs(b - oz) ? k : b; }, 0.5); };
  function fit2152(inner, oz, w) { if (!inner) return FIT_EXT; var f = FIT_INT[String(ozNear(oz))]; return [kOf(f.k, w), f.a, f.b, f.c]; }
  var clamp = function (x, a, b) { return Math.min(b, Math.max(a, x)); };
  function mod2152(plane, tb, pd, b) {
    var tbC = clamp(tb / MIL, 28.35, 92.9), dC = clamp(pd / MIL, 5.67, 94.5), kC = clamp(0.25, 0.18, 0.34);
    var mb = 24.929779905 * Math.pow(tbC, -0.75501997929), mp = plane ? Math.min(1, 0.0031298662911 * dC + 0.40450883823) : 1, mk = -1.4210148167 * (kC / 1.730735) + 1.1958174134;
    return Math.pow(mb * mp * mk, -b);
  }
  function rise2152(I, w, th, inner, oz, f) { var k = fit2152(inner, oz, w); return f * k[0] * Math.pow(I, k[1]) * Math.pow(w, k[2]) * Math.pow(th, k[3]); }
  function width2152(I, dT, th, inner, oz, f) {
    var ext = fit2152(inner, oz, 100)[0] === fit2152(inner, oz, 1)[0] && fit2152(inner, oz, 1e4)[0] === fit2152(inner, oz, 1)[0];
    if (ext) { var k = fit2152(inner, oz, 100); return Math.pow(dT / (f * k[0] * Math.pow(I, k[1]) * Math.pow(th, k[3])), 1 / k[2]); }
    var lo = 1e-3, hi = 1e6;
    for (var i = 0; i < 200; i++) { var m = Math.sqrt(lo * hi); if (rise2152(I, m, th, inner, oz, f) > dT) lo = m; else hi = m; }
    return Math.sqrt(lo * hi);
  }
  function width2221(I, dT, th, inner) { var k = inner ? 0.024 : 0.048; return Math.pow(I / (k * Math.pow(dT, 0.44)), 1 / 0.725) / th; }
  function trace(c) {
    var m2152 = c.choice.method === 'ipc2152', inner = c.choice.layer === 'int', plane = c.choice.plane === 'adj';
    $('.seg[data-choice="plane"]', c.el).hidden = !m2152; c.show('tb', m2152); c.show('pd', m2152 && plane);
    var oz = parseFloat(c.v('oz')), I = c.v('I'), dT = c.v('dT'), L = c.v('L') * 1e-3, Ta = c.v('Ta'), tb = c.v('tb') * 1e-3, pd = c.v('pd') * 1e-3;
    if (!(I > 0)) return bad('the current');
    if (!(dT > 0)) return bad('the temperature rise');
    if (!(L > 0)) return bad('the length');
    if (!isFinite(Ta)) return bad('the ambient temperature');
    if (m2152 && !(tb > 0)) return bad('the board thickness');
    if (m2152 && plane && !(pd > 0)) return bad('the distance to the plane');
    var th = oz * OZ_MIL, tM = th * MIL, wMil;
    if (m2152) wMil = width2152(I, dT, th, inner, oz, mod2152(plane, tb, pd, fit2152(inner, oz, 50)[2]));
    else wMil = width2221(I, dT, th, inner);
    var w = wMil * MIL, Ttr = Ta + dT, R = RHO20 * (1 + TC * (Ttr - 20)) * L / (w * tM), area = wMil * th, ws = [];
    if (!m2152) {
      if (I > 35) ws.push('IPC-2221 charts stop at 35 A. Above that the formula is an extrapolation, check with a thermal model.');
      if (wMil > 400) ws.push('IPC-2221 charts stop at 400 mil (10.2 mm) wide. Use a polygon or several traces in parallel.');
      if (dT < 10 || dT > 100) ws.push('IPC-2221 charts cover 10 to 100 °C of rise. The result outside is an extrapolation.');
      if (area < 1 || area > 250) ws.push('IPC-2221 charts cover a cross section of 1 to 250 mil². The result is outside it.');
    } else {
      if (dT > 100 || dT < 1) ws.push('The IPC-2152 data covers 1 to about 100 °C of rise.');
      if (wMil < 5 || wMil > 400) ws.push('The IPC-2152 fit is documented for traces of about 5 to 400 mil wide.');
      if (I > 25) ws.push('The IPC-2152 data was measured up to about 25 A.');
    }
    if (Ttr > 105) ws.push('The trace runs at ' + num(Ttr, 3) + ' °C. FR-4 glass transition is about 130 to 170 °C, keep margin and mind nearby parts.');
    if (w < 0.075e-3) ws.push('A trace under 3 mil is limited by the fabricator, not by the current.');
    c.out({ a: num(w * 1e3, 3) + ' mm', b: num(wMil, 3) + ' mil', c: num(area, 3) + ' mil²', d: eng(R, 'Ω'), e: eng(I * R, 'V'), f: eng(I * I * R, 'W'), g: num(Ttr, 3) + ' °C' });
    var note = m2152 && (plane || Math.abs(tb - 1.6e-3) > 1e-9) ? 'Estimate: the board thickness and the plane distance change the rise by factors fitted to the IPC-2152 modifier charts by a third party. Check a tight design with a thermal model.' : (m2152 ? 'IPC-2152 by the Brooks and Adam fit of its charts, with the board modifier for ' + num(tb * 1e3, 3) + ' mm.' : 'IPC-2221: the older generic charts. IPC-2152 gives narrower traces for the same rise in most cases.');
    warnMsg(c, ws, note);
  }

  var RUN = { divider: divider, tau: tau, lc: lc, t555: t555, led: led, trace: trace };
  $$('.calc[data-calc]').forEach(function (el) { var f = RUN[el.getAttribute('data-calc')]; if (f) el.__calc = new Calc(el, f); });

  /* ================================================================================================ license */
  (function () {
    var toc = $('.lic-toc');
    if (!toc) return;
    var links = $$('a[href^="#"]', toc), secs = links.map(function (a) { return doc.getElementById(a.getAttribute('href').slice(1)); }), cur = null;
    var top = $('.lic-top');
    function spy() {
      var line = headH() + 60, c = null;
      secs.forEach(function (s) { if (s && s.getBoundingClientRect().top <= line) c = s; });
      if (top) top.classList.toggle('on', pageY() > pageHeight() * 1.5);
      if (c === cur) return; cur = c;
      links.forEach(function (a, i) { var on = secs[i] === c; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      if (c && getComputedStyle(toc).position === 'sticky') {
        var a = links[secs.indexOf(c)], r = a.getBoundingClientRect(), tr = toc.getBoundingClientRect();
        if (r.top < tr.top || r.bottom > tr.bottom) toc.scrollTop += r.top - tr.top - tr.height / 2;
      }
    }
    var ticking = false;
    scrollHost.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; spy(); }); } }, { passive: true });
    spy();
    if (top) top.addEventListener('click', function (e) { e.preventDefault(); travelTo(0, function () { var h = $('h1'); h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }); });
  })();

  /* ================================================================================================ 404 */
  (function () {
    var p = $('[data-path]');
    if (!p) return;
    var path = location.pathname + location.search;
    if (/\/404(\.html)?$/.test(location.pathname)) { p.hidden = true; return; }
    $('b', p).textContent = decodeURIComponent(path).slice(0, 160);
  })();
})();
