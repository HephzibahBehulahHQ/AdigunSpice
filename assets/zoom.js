/* BetterSPICE website: image viewer. Any <img data-zoom> opens full screen on click, tap or Enter.
 *   data-zoom            the image to show; a value ("data-zoom=big.jpg") names a larger file to load instead of src
 *   data-zoom-group      images of one group step with the arrows and swipes; by default the image's <section>
 *   data-zoom-caption    the text under it; by default the figure's <figcaption>, else the alt text
 * Fit to the screen first. Wheel, pinch, double-click or double-tap, + and - zoom; drag pans; 1:1 / Fit toggles; Esc, the
 * backdrop or Close shut it. It fades in and out over 300 ms (MOTION.md --motion-state, linear) and never scale-animates:
 * the zoom is the visitor's own. Usage: BSZoom.init(document), or BSZoom.open(img) for an image added later. */
(function (root) {
  'use strict';
  var doc = document, box, stage, pic, cap, count, btnFit, btnPrev, btnNext, list = [], idx = 0, opener = null;
  var z = 1, fit = 1, tx = 0, ty = 0, nat = [1, 1], MAX = 8;
  var ptrs = {}, gesture = null, lastTap = 0, lastTapXY = [0, 0], closing = 0, downOn = null, dragged = false, lastType = '';

  function build() {
    if (box) return;
    box = doc.createElement('div');
    box.className = 'zv'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Image viewer'); box.hidden = true;
    box.innerHTML =
      '<div class="zv-stage"><img class="zv-img" alt="" draggable="false"></div>' +
      '<div class="zv-bar">' +
        '<span class="zv-count" aria-live="polite"></span>' +
        '<span class="zv-tools">' +
          '<button type="button" class="zv-b" data-a="out" aria-label="Zoom out"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10" stroke="currentColor" stroke-width="1.8"/></svg></button>' +
          '<button type="button" class="zv-b zv-fit" data-a="fit"><span>1:1</span></button>' +
          '<button type="button" class="zv-b" data-a="in" aria-label="Zoom in"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M8 3v10" stroke="currentColor" stroke-width="1.8"/></svg></button>' +
          '<button type="button" class="zv-b" data-a="close" aria-label="Close"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" stroke-width="1.8"/></svg></button>' +
        '</span>' +
      '</div>' +
      '<button type="button" class="zv-nav zv-prev" data-a="prev" aria-label="Previous image"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M11 3.5 5.5 9l5.5 5.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></button>' +
      '<button type="button" class="zv-nav zv-next" data-a="next" aria-label="Next image"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M7 3.5 12.5 9 7 14.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></button>' +
      '<p class="zv-cap"></p>';
    doc.body.appendChild(box);
    stage = box.querySelector('.zv-stage'); pic = box.querySelector('.zv-img'); cap = box.querySelector('.zv-cap');
    count = box.querySelector('.zv-count'); btnFit = box.querySelector('.zv-fit'); btnPrev = box.querySelector('.zv-prev'); btnNext = box.querySelector('.zv-next');
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]');
      if (b) { act(b.getAttribute('data-a')); return; }
      // the backdrop: a press that began and ended off the picture, without a drag (pointer capture makes the
      // stage the click target of every drag)
      if ((e.target === stage || e.target === box) && (downOn === stage || downOn === box || downOn === null) && !dragged) close();
    });
    box.addEventListener('keydown', onKey);
    box.addEventListener('pointerdown', function (e) { if (!stage.contains(e.target)) { downOn = e.target; dragged = false; } });
    stage.addEventListener('wheel', onWheel, { passive: false });
    stage.addEventListener('pointerdown', onDown);
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerup', onUp);
    stage.addEventListener('pointercancel', onUp);
    stage.addEventListener('dblclick', function (e) { if (lastType !== 'touch' && downOn === pic) toggleAt(e.clientX, e.clientY); }); // touch has its own double-tap
    pic.addEventListener('load', function () { nat = [pic.naturalWidth || 1, pic.naturalHeight || 1]; reset(); });
    addEventListener('resize', function () { if (!box.hidden) { var was = z <= fit * 1.0001; fit = fitScale(); if (was) reset(); else clamp(); apply(); } });
  }

  function fitScale() {
    var r = stage.getBoundingClientRect();
    return Math.min(1, Math.min(r.width / nat[0], r.height / nat[1]));
  }
  function reset() { fit = fitScale(); z = fit; tx = 0; ty = 0; apply(); }
  function clamp() {
    var r = stage.getBoundingClientRect(), w = nat[0] * z, h = nat[1] * z;
    var mx = Math.max(0, (w - r.width) / 2), my = Math.max(0, (h - r.height) / 2);
    tx = Math.max(-mx, Math.min(mx, tx)); ty = Math.max(-my, Math.min(my, ty));
  }
  function apply() {
    pic.style.width = nat[0] + 'px'; pic.style.height = nat[1] + 'px';
    pic.style.transform = 'translate(-50%,-50%) translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px) scale(' + z.toFixed(4) + ')';
    var zoomed = z > fit * 1.001;
    box.classList.toggle('zoomed', zoomed);
    btnFit.querySelector('span').textContent = zoomed ? 'Fit' : '1:1';
    btnFit.setAttribute('aria-label', zoomed ? 'Fit to the screen' : 'Actual size');
  }
  /** zoom to scale nz keeping the image point under (cx, cy) in place */
  function zoomAt(nz, cx, cy) {
    nz = Math.max(fit, Math.min(Math.max(MAX * fit, 2), nz));
    var r = stage.getBoundingClientRect(), ox = cx - (r.left + r.width / 2), oy = cy - (r.top + r.height / 2);
    tx = ox - (ox - tx) * nz / z; ty = oy - (oy - ty) * nz / z; z = nz;
    clamp(); apply();
  }
  function centre() { var r = stage.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
  function toggleAt(cx, cy) {
    if (z > fit * 1.001) reset();
    else zoomAt(Math.max(1, fit * 2.5), cx, cy);
  }
  function act(a) {
    var c = centre();
    if (a === 'in') zoomAt(z * 1.5, c[0], c[1]);
    else if (a === 'out') zoomAt(z / 1.5, c[0], c[1]);
    else if (a === 'fit') { if (z > fit * 1.001) reset(); else zoomAt(1, c[0], c[1]); }
    else if (a === 'close') close();
    else if (a === 'prev') go(-1);
    else if (a === 'next') go(1);
  }
  function onWheel(e) {
    e.preventDefault();
    var k = Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0018));
    zoomAt(z * k, e.clientX, e.clientY);
  }
  function onDown(e) {
    if (e.target.closest('button')) return;
    lastType = e.pointerType;
    if (!Object.keys(ptrs).length) { downOn = e.target; dragged = false; }
    stage.setPointerCapture(e.pointerId);
    ptrs[e.pointerId] = [e.clientX, e.clientY];
    var ids = Object.keys(ptrs);
    if (ids.length === 2) {
      var a = ptrs[ids[0]], b = ptrs[ids[1]];
      gesture = { kind: 'pinch', d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z: z, mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], tx: tx, ty: ty };
    } else if (ids.length === 1) {
      gesture = { kind: 'pan', x: e.clientX, y: e.clientY, tx: tx, ty: ty, t: Date.now(), moved: false, onPic: e.target === pic };
    }
  }
  function onMove(e) {
    if (!ptrs[e.pointerId]) return;
    ptrs[e.pointerId] = [e.clientX, e.clientY];
    if (!gesture) return;
    if (gesture.kind === 'pinch') {
      var ids = Object.keys(ptrs); if (ids.length < 2) return;
      var a = ptrs[ids[0]], b = ptrs[ids[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      // scale about the first midpoint, then follow the midpoint
      var nz = Math.max(fit, Math.min(Math.max(MAX * fit, 2), gesture.z * d / gesture.d));
      var r = stage.getBoundingClientRect(), ox = gesture.mid[0] - (r.left + r.width / 2), oy = gesture.mid[1] - (r.top + r.height / 2);
      tx = ox - (ox - gesture.tx) * nz / gesture.z + (mid[0] - gesture.mid[0]);
      ty = oy - (oy - gesture.ty) * nz / gesture.z + (mid[1] - gesture.mid[1]);
      z = nz; clamp(); apply();
      return;
    }
    var dx = e.clientX - gesture.x, dy = e.clientY - gesture.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) { gesture.moved = true; dragged = true; }
    if (z > fit * 1.001) { tx = gesture.tx + dx; ty = gesture.ty + dy; clamp(); apply(); box.classList.add('panning'); }
    else if (list.length > 1) { pic.style.transform = 'translate(-50%,-50%) translate(' + dx.toFixed(1) + 'px,0) scale(' + z.toFixed(4) + ')'; } // the swipe follows the finger
  }
  function onUp(e) {
    var g = gesture, was = ptrs[e.pointerId];
    delete ptrs[e.pointerId];
    box.classList.remove('panning');
    if (!g) return;
    if (g.kind === 'pinch') { gesture = null; dragged = true; return; }
    gesture = null;
    if (!was) return;
    var dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (z <= fit * 1.001 && list.length > 1 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) { go(dx < 0 ? 1 : -1); return; }
    if (z <= fit * 1.001) apply();
    if (!g.moved && e.pointerType !== 'mouse') {
      // double-tap zooms; a single tap on the backdrop closes (the click handler does that)
      var now = Date.now();
      if (now - lastTap < 320 && Math.hypot(e.clientX - lastTapXY[0], e.clientY - lastTapXY[1]) < 30 && g.onPic) { toggleAt(e.clientX, e.clientY); lastTap = 0; }
      else { lastTap = now; lastTapXY = [e.clientX, e.clientY]; }
    }
  }
  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    else if (e.key === '+' || e.key === '=') { e.preventDefault(); act('in'); }
    else if (e.key === '-' || e.key === '_') { e.preventDefault(); act('out'); }
    else if (e.key === '0' || e.key === '1') { e.preventDefault(); act('fit'); }
    else if (e.key === 'Tab') {
      // focus stays in the viewer
      var f = [].filter.call(box.querySelectorAll('button'), function (b) { return b.offsetParent !== null; });
      if (!f.length) return;
      var i = f.indexOf(doc.activeElement);
      if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  }

  function groupOf(img) {
    var g = img.getAttribute('data-zoom-group');
    if (g) return [].slice.call(doc.querySelectorAll('img[data-zoom][data-zoom-group="' + g + '"]'));
    var s = img.closest('section') || doc.body;
    return [].slice.call(s.querySelectorAll('img[data-zoom]')).filter(function (i) { return !i.getAttribute('data-zoom-group'); });
  }
  function captionOf(img) {
    var c = img.getAttribute('data-zoom-caption');
    if (c) return c;
    var fig = img.closest('figure'), fc = fig && fig.querySelector('figcaption');
    return fc ? fc.textContent.trim() : (img.getAttribute('alt') || '');
  }
  function show(i) {
    idx = (i + list.length) % list.length;
    var img = list[idx], src = img.getAttribute('data-zoom') || img.currentSrc || img.src;
    nat = [img.naturalWidth || +img.getAttribute('width') || 1, img.naturalHeight || +img.getAttribute('height') || 1];
    pic.alt = img.getAttribute('alt') || '';
    if (pic.getAttribute('src') !== src) pic.setAttribute('src', src);
    cap.textContent = captionOf(img);
    count.textContent = list.length > 1 ? (idx + 1) + ' of ' + list.length : '';
    btnPrev.hidden = btnNext.hidden = list.length < 2;
    reset();
  }
  function go(d) { if (list.length > 1) show(idx + d); }
  var scrollY0 = 0;
  function open(img) {
    build();
    clearTimeout(closing);
    opener = doc.activeElement && doc.activeElement !== doc.body ? doc.activeElement : img;
    list = groupOf(img); if (list.indexOf(img) < 0) list = [img];
    // body scroll stays where it was
    scrollY0 = scrollY;
    var sbw = innerWidth - doc.documentElement.clientWidth;
    doc.documentElement.classList.add('zv-lock');
    if (sbw > 0) doc.documentElement.style.setProperty('--sbw', sbw + 'px');
    box.hidden = false;
    void box.offsetWidth;
    box.classList.add('on');
    show(list.indexOf(img));
    box.querySelector('[data-a="close"]').focus({ preventScroll: true });
  }
  function close() {
    if (!box || box.hidden || !box.classList.contains('on')) return;
    box.classList.remove('on');
    var done = function () { box.hidden = true; pic.removeAttribute('src'); };
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    closing = setTimeout(done, reduce ? 0 : 300);
    doc.documentElement.classList.remove('zv-lock');
    doc.documentElement.style.removeProperty('--sbw');
    scrollTo(0, scrollY0);
    if (opener && opener.focus) opener.focus({ preventScroll: true });
  }

  function init(scope) {
    (scope || doc).querySelectorAll('img[data-zoom]').forEach(function (img) {
      if (img.__zv) return; img.__zv = 1;
      // the frame around the image is the control: focusable, says what it does
      var frame = img.closest('.shot') || img;
      frame.classList.add('zoomable');
      if (!frame.hasAttribute('tabindex')) frame.setAttribute('tabindex', '0');
      frame.setAttribute('role', 'button');
      frame.setAttribute('aria-label', 'Enlarge: ' + (img.getAttribute('alt') || 'image'));
      if (frame !== img && !frame.querySelector('.zoom-hint')) {
        var h = doc.createElement('span'); h.className = 'zoom-hint'; h.setAttribute('aria-hidden', 'true');
        h.innerHTML = '<svg width="14" height="14" viewBox="0 0 14 14"><path d="M8.5 1.5h4v4M12.5 1.5 8 6M5.5 12.5h-4v-4M1.5 12.5 6 8" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>Click to enlarge';
        frame.appendChild(h);
      }
      frame.addEventListener('click', function (e) { e.preventDefault(); open(img); });
      frame.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(img); } });
    });
  }
  root.BSZoom = { init: init, open: open, close: close };
})(this);
