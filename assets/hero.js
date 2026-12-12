// Hero player (hp-*): four recorded clips of the real app, one after another. Each switch is one move: an orange scan
// line crosses the frame in 500 ms (ease-move) and uncovers the next clip behind it, while the old one fades out
// linearly; then the frame holds still until the next switch. Reduced motion: a plain 300 ms fade. Paused off-screen.
(function () {
  var root = document.querySelector('[data-hp]');
  if (!root) return;
  var CLIPS = [
    { key: 'cw', tab: 'Colour', name: 'One colour scale, 1 mV to 1 kV', fig: '±60 V drive, 6 stages, charging past 240 V' },
    { key: 'energy', tab: 'Energy', name: 'Energy view', fig: 'Push-pull inverter: 13 W in, 96.6 % to the load, balanced' },
    { key: 'big', tab: '578 parts', name: 'Live on the native engine', fig: '578 parts: an RGB to NTSC encoder built from transistors' },
    { key: 'code', tab: 'Code', name: 'Code in the circuit', fig: 'SPWM at 1 kHz: 12 V DC to 230 V AC, 50 Hz' }
  ];
  var DUR = 6400, MOVE = 500, FADE = 300;
  var stage = root.querySelector('.hp-stage'), scan = root.querySelector('.hp-scan');
  var capIn = root.querySelector('.hp-caption-in'), prog = root.querySelector('.hp-prog');
  var mqM = window.matchMedia('(max-width: 760px)'), mqR = window.matchMedia('(prefers-reduced-motion: reduce)');
  var webm = document.createElement('video').canPlayType('video/webm; codecs="vp9"') !== '';
  var vids = [], segs = [], cur = -1, t0 = 0, held = 0, busy = false, visible = true, raf = 0;

  function src(c) { return 'assets/video/hp-' + c.key + '' + (webm ? '.webm' : '.mp4') + '?v=100'; }
  function poster(c) { return 'assets/video/hp-' + c.key + (mqM.matches ? '-s' : '') + '.jpg?v=100'; } // phones: 1024 px stills, about a third of the size

  CLIPS.forEach(function (c, i) {
    var v = document.createElement('video');
    v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
    v.preload = 'none'; v.setAttribute('aria-hidden', 'true'); if (i === 0) v.poster = poster(c); v.src = src(c); // other posters load with their clip
    stage.insertBefore(v, scan);
    vids.push(v);
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'hp-seg'; b.setAttribute('aria-label', 'Show clip ' + (i + 1) + ': ' + c.name);
    b.innerHTML = '<span class="hp-seg-t">' + c.tab + '</span><span class="hp-seg-track"><i class="hp-fill"></i></span>';
    b.addEventListener('click', function () { if (i !== cur) go(i); });
    prog.appendChild(b);
    segs.push(b);
  });

  function caption(c, first) {
    var html = '<b>' + c.name + '</b><span>' + c.fig + '</span>';
    if (first || mqR.matches) { capIn.innerHTML = html; capIn.className = 'hp-caption-in'; return; }
    capIn.className = 'hp-caption-in hp-leave';
    setTimeout(function () {
      capIn.innerHTML = html;
      capIn.className = 'hp-caption-in hp-enter';
      void capIn.offsetWidth;
      capIn.className = 'hp-caption-in';
    }, 150);
  }

  function want(v) { if (!v._hp) { v._hp = 1; if (!v.getAttribute('poster')) v.poster = poster(CLIPS[vids.indexOf(v)]); v.preload = 'auto'; v.load(); } }
  // wait until the clip is decoded and playing from its start, so the wipe never uncovers an empty frame
  function ready(v, cb) {
    var done = false, f = function () { if (!done) { done = true; cb(); } };
    want(v);
    var start = function () {
      if (v.currentTime > 0.05) v.currentTime = 0;
      var p = v.play(); if (p && p.catch) p.catch(function () {});
      if (!v.paused && v.readyState >= 3) return f();
      v.addEventListener('playing', f, { once: true });
    };
    if (v.readyState >= 3) start(); else v.addEventListener('canplay', start, { once: true });
    setTimeout(f, 4000); // a clip that never loads: its poster stands in
  }

  function go(i, first) {
    if (busy) return;
    busy = true;
    var nv = vids[i], ov = cur >= 0 ? vids[cur] : null;
    ready(nv, function () {
      segs.forEach(function (s, k) { s.classList.toggle('hp-cur', k === i); s.setAttribute('aria-pressed', k === i ? 'true' : 'false'); if (k !== i) s.querySelector('.hp-fill').style.width = k < i ? '100%' : '0%'; });
      caption(CLIPS[i], first);
      if (first || !ov) {
        nv.className = 'hp-on';
        finish();
      } else if (mqR.matches) {
        nv.className = 'hp-in-fade';
        void nv.offsetWidth;
        nv.className = 'hp-in-fade hp-go';
        setTimeout(function () { ov.className = ''; ov.pause(); nv.className = 'hp-on'; finish(); }, FADE);
      } else {
        stage.style.setProperty('--hp-w', stage.clientWidth + 'px');
        nv.className = 'hp-in'; scan.className = 'hp-scan';
        void nv.offsetWidth;
        nv.className = 'hp-in hp-go'; scan.className = 'hp-scan hp-go'; ov.className = 'hp-on hp-out';
        setTimeout(function () {
          ov.className = ''; ov.pause();
          nv.className = 'hp-on'; scan.className = 'hp-scan hp-done';
          finish();
        }, MOVE);
      }
      function finish() {
        cur = i; held = 0; t0 = performance.now(); busy = false;
        var p2 = nv.play(); if (p2 && p2.catch) p2.catch(function () {});
        // the next clip loads once this one has played a while, so the first screen fetches one clip, not two
        var nx = vids[(i + 1) % vids.length]; setTimeout(function () { want(nx); }, DUR * 0.4);
      }
    });
  }

  function tick(now) {
    raf = requestAnimationFrame(tick);
    if (cur < 0 || busy || !visible) { t0 = now - held; return; }
    held = now - t0;
    var v = vids[cur]; if (v.paused && v.readyState >= 2) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    segs[cur].querySelector('.hp-fill').style.width = Math.min(100, held / DUR * 100) + '%';
    if (held >= DUR) go((cur + 1) % vids.length);
  }

  function setVisible(on) {
    visible = on;
    if (cur < 0) return;
    if (on) { var p = vids[cur].play(); if (p && p.catch) p.catch(function () {}); }
    else vids[cur].pause();
  }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { setVisible(es[0].isIntersecting && !document.hidden); }, { threshold: 0.15 }).observe(root);
  document.addEventListener('visibilitychange', function () { setVisible(!document.hidden); });
  mqM.addEventListener && mqM.addEventListener('change', function () {
    vids.forEach(function (v, k) { v._hp = 0; v.poster = poster(CLIPS[k]); v.src = src(CLIPS[k]); v.preload = 'none'; if (k === cur || k === (cur + 1) % vids.length) want(v); });
    if (cur >= 0) { var p = vids[cur].play(); if (p && p.catch) p.catch(function () {}); }
  });

  root.classList.add('hp-js');
  go(0, true);
  raf = requestAnimationFrame(tick);
})();
