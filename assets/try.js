// Try it page: the example list, the player (the viewer in a frame) and the address (#name picks an example).
(function () {
  var EX = [
    ['rc-low-pass', 'RC low-pass', 'RC low-pass, 1.6 kHz', 'A 200 Hz sine goes through, a 20 kHz one is mostly stripped. Change C1 and watch the ripple on OUT.'],
    ['555-astable', '555 astable', '555 astable, 690 Hz', 'The timing capacitor saws between 1/3 and 2/3 of the supply while the output squares. Change C1 to slow it down.'],
    ['buck-12v-to-5v', 'Buck 12 V to 5 V', 'Buck converter, 12 V to 5 V', 'A MOSFET chops 12 V at 100 kHz and L1 with C1 average it to 5 V. Watch the triangle of the inductor current.'],
    ['common-emitter', 'Common emitter', 'Common-emitter amplifier', 'A 2N3904 biased by a divider amplifies a small sine and turns it upside down.'],
    ['inverting-amplifier', 'Inverting op-amp', 'Inverting amplifier, gain −10', 'A 0.5 V sine comes out as 5 V, inverted. The inverting input sits at 0 V: probe it to see.'],
    ['bridge-rectifier-filtered', 'Bridge rectifier', 'Bridge rectifier with reservoir capacitor', 'Four diodes and 1000 µF turn 50 Hz AC into about 15 V DC. Change the load and watch the ripple.'],
    ['wien-bridge', 'Wien bridge', 'Wien-bridge oscillator', 'Oscillation builds up from nothing to a steady 1 kHz sine, held in check by two diodes.'],
    ['mcu-blink', 'MCU blink', 'Microcontroller blink', 'A microcontroller runs its program and toggles an LED every 500 ms.'],
    ['led-chaser-555-cd4017', 'LED chaser', 'LED chaser, 555 and CD4017', 'A 555 clocks a decade counter and ten LEDs light one after another.'],
    ['class-ab-push-pull', 'Class-AB output', 'Class-AB push-pull output stage', 'Two transistors share the work into an 8 Ω load, biased by two diodes so there is no crossover notch.'],
    ['h-bridge-motor', 'H-bridge motor', 'H-bridge reversing a DC motor', 'Four MOSFETs drive a motor forward, then backwards. Watch the current reverse.'],
    ['joule-thief', 'Joule thief', 'Joule thief', 'One transistor and a two-winding transformer light an LED from a single 1.2 V cell.']
  ];
  var byId = {}; EX.forEach(function (e) { byId[e[0]] = e; });
  var app = document.getElementById('ty-app'), now = document.getElementById('ty-now'), own = document.getElementById('ty-own'), own2 = document.getElementById('ty-own2');
  var pick = document.getElementById('ty-pick'), grid = document.getElementById('ty-grid');
  if (!app || !pick || !grid) return;
  var link = function (id) { return 'view/#u=examples/' + id + '.bsc'; };
  var cur = '';
  function go() { var p = document.getElementById('player'); var y = p.getBoundingClientRect().top + window.scrollY - 70; window.scrollTo({ top: y < 0 ? 0 : y }); }
  function show(id, scroll) {
    var e = byId[id];
    if (!e) return;
    if (id !== cur) {
      cur = id;
      app.src = 'view/?embed#u=examples/' + id + '.bsc';
      now.textContent = e[2]; own.href = link(id); if (own2) own2.href = link(id);
      pick.querySelectorAll('a').forEach(function (a) {
        var on = a.getAttribute('data-ex') === id;
        a.classList.toggle('on', on);
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
      if (location.hash.slice(1) !== id) history.replaceState(null, '', '#' + id);
    }
    if (scroll) go();
  }
  EX.forEach(function (e) {
    var li = document.createElement('li'), a = document.createElement('a');
    a.href = '#' + e[0]; a.textContent = e[1]; a.setAttribute('data-ex', e[0]);
    li.appendChild(a); pick.appendChild(li);
    var c = document.createElement('a'); c.className = 'ty-card'; c.href = link(e[0]); c.setAttribute('data-ex', e[0]);
    var img = document.createElement('img'); img.loading = 'lazy'; img.width = 800; img.height = 602;
    img.src = 'assets/img/try/' + e[0] + '.jpg'; img.alt = e[2] + ' running in the viewer';
    var t = document.createElement('span'); t.className = 'ty-t'; t.textContent = e[2];
    var d = document.createElement('span'); d.className = 'ty-d'; d.textContent = e[3];
    var g = document.createElement('span'); g.className = 'ty-go'; g.textContent = 'Run it';
    c.appendChild(img); c.appendChild(t); c.appendChild(d); c.appendChild(g);
    grid.appendChild(c);
  });
  function click(ev) {
    var a = ev.target.closest && ev.target.closest('a[data-ex]'); if (!a) return;
    if (ev.button || ev.ctrlKey || ev.metaKey || ev.shiftKey) return; // a new tab gets the plain link
    ev.preventDefault(); show(a.getAttribute('data-ex'), a.classList.contains('ty-card'));
  }
  pick.addEventListener('click', click); grid.addEventListener('click', click);
  var h = location.hash.slice(1);
  show(byId[h] ? h : 'rc-low-pass', false);
  window.addEventListener('hashchange', function () { var k = location.hash.slice(1); if (byId[k]) show(k, true); });
})();
