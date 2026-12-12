// Phones only: a running demo makes the page heavy to scroll. When the reader scrolls the page while the demo runs, the
// demo pauses and a bar at the bottom says so, with a button back to it. Coming back to the demo (the button, or
// scrolling back until it fills most of the screen) runs it again. Nothing changes with a mouse.
(function () {
  if (!window.matchMedia || !matchMedia('(hover: none) and (pointer: coarse)').matches) return;
  var demo = document.querySelector('.demo');
  if (!demo) return;
  var frameOf = function () { return demo.querySelector('iframe'); };
  var viewer = function () { var f = frameOf(); try { return f && f.contentWindow && f.contentWindow.__bsViewer; } catch (e) { return null; } };
  var running = function () { var v = viewer(); try { return !!(v && v.status().running); } catch (e) { return false; } };

  var bar = null, paused = false, going = false, startY = null, endTimer = 0;
  function showBar() {
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'demo-paused';
      bar.setAttribute('role', 'status');
      bar.innerHTML = '<span class="demo-paused-t"><b>Demo paused</b> while you scroll</span>' +
        '<button type="button" class="btn pri sm demo-paused-go">Back to the demo</button>' +
        '<button type="button" class="demo-paused-x" aria-label="Close">×</button>';
      document.body.appendChild(bar);
      bar.querySelector('.demo-paused-go').addEventListener('click', back);
      bar.querySelector('.demo-paused-x').addEventListener('click', function () { hideBar(); });
    }
    bar.classList.add('on');
  }
  function hideBar() { if (bar) bar.classList.remove('on'); }
  function shown() { // how much of the demo frame is on screen, 0..1
    var f = demo.querySelector('.demo-frame'); if (!f) return 0;
    var r = f.getBoundingClientRect(), h = Math.min(r.bottom, innerHeight) - Math.max(r.top, 60);
    return Math.max(0, h) / Math.min(r.height, innerHeight - 60);
  }
  function resume() {
    var v = viewer(); if (v) try { v.play(); } catch (e) { /* the viewer is still loading */ }
    paused = false; hideBar();
  }
  function back() {
    going = true;
    var y = demo.getBoundingClientRect().top + scrollY - 70;
    scrollTo({ top: y < 0 ? 0 : y, behavior: 'smooth' });
    // the scroll ends in onEnd, which runs the demo again
    clearTimeout(endTimer); endTimer = setTimeout(onEnd, 900);
  }
  function onEnd() {
    if (going) { going = false; resume(); startY = null; return; }
    startY = null;
    if (paused && shown() > 0.6) resume();
  }
  addEventListener('scroll', function () {
    if (startY === null) startY = scrollY;
    if (!going && !paused && Math.abs(scrollY - startY) > 40 && running()) {
      var v = viewer(); if (v) try { v.pause(); } catch (e) { /* ignore */ }
      paused = true; showBar();
    }
    clearTimeout(endTimer); endTimer = setTimeout(onEnd, going ? 900 : 350);
  }, { passive: true });
})();
