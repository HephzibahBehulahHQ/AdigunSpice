/* BetterSPICE website: the live circuit in section 01.
 *
 * An RC low-pass with a load, driven by a sine: V1 (5 V, 1 kHz) -> R1 -> OUT, with C1 (220 nF) and R2 (4.7 kOhm) from
 * OUT to ground. One pole, so the node voltages have a closed form: the Thevenin source K A sin(wt), K = R2 / (R1 + R2),
 * through Rth = R1 || R2 into C1, tau = Rth C1,
 *   vC(t) = ss(t) + (vC(t0) - ss(t0)) exp(-(t - t0) / tau),   ss(t) = K A (sin wt - k cos wt) / (1 + k^2),  k = w tau.
 * The page starts from rest at t = 0 (the transient from 0 V, as Simulate runs it) and re-anchors at t0 when R1 changes,
 * so C1 keeps its voltage through the edit, as in the app. Checked against `bspice tran` (see the report).
 *
 * Colours and current dots are ports of the app's "New" live look (ui/src/editor/looks.ts, legendScale.ts):
 * the OKLCH voltage paths from 1 mV to 1 kV per sign, and dots whose length, brightness and speed follow the current.
 */
(function (root) {
  'use strict';

  /* ------------------------------------------------------------ voltage colours (looks.ts, "round four" scale) */
  var hx = function (h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16) / 255; }); };
  var lin = function (c) { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  var gam = function (c) { return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; };
  var DEG = Math.PI / 180;
  function pyRound(x) { var r = Math.round(x); return Math.abs(x % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r; }
  var pyMod = function (a, m) { return ((a % m) + m) % m; };
  function oklab(h) {
    var c = hx(h).map(lin), r = c[0], g = c[1], b = c[2];
    var l = Math.pow(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b, 1 / 3);
    var m = Math.pow(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b, 1 / 3);
    var s = Math.pow(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b, 1 / 3);
    return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
  }
  function oklch(h) { var o = oklab(h); return [o[0], Math.hypot(o[1], o[2]), pyMod(Math.atan2(o[2], o[1]) * (180 / Math.PI), 360)]; }
  function rgbOf(L, C, H) {
    var a = C * Math.cos(H * DEG), b = C * Math.sin(H * DEG);
    var l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3), m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
    var s = Math.pow(L - 0.0894841775 * a - 1.2914855480 * b, 3);
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
  }
  function lch(L, C, H) {
    var out = function (c) { return c < -1e-4 || c > 1 + 1e-4; };
    while (C > 0 && rgbOf(L, C, H).some(out)) C -= 0.002;
    return rgbOf(L, Math.max(C, 0), H).map(function (c) { return pyRound(Math.max(0, Math.min(1, gam(Math.max(0, c)))) * 255); });
  }
  var GREEN = oklch('#22C55E'), YELLOW = oklch('#FFE14D'), BLUE = oklch('#3B82F6'), RED = oklch('#EF4444');
  var lg = Math.log10;
  var POS = [[lg(1e-3), 0.92, 0.165, YELLOW[2]], [lg(1), 0.80, 0.19, 125], [lg(48), GREEN[0], GREEN[1], GREEN[2]],
    [lg(70), 0.665, 0.15, 205], [lg(100), BLUE[0], BLUE[1], BLUE[2]], [lg(1000), 0.47, 0.20, 266]];
  var NEG = [[lg(1e-3), 0.91, 0.085, 12], [lg(1), 0.76, 0.17, 20], [lg(48), RED[0], RED[1], RED[2]],
    [lg(70), 0.585, 0.24, 0], [lg(100), 0.55, 0.25, 322 - 360], [lg(1000), 0.44, 0.20, 315 - 360]];
  function interp(path, k, x) {
    if (x <= path[0][0]) return path[0][k];
    for (var i = 0; i + 1 < path.length; i++) {
      var x0 = path[i][0], x1 = path[i + 1][0];
      if (x <= x1) return path[i][k] + (path[i + 1][k] - path[i][k]) * (x - x0) / (x1 - x0);
    }
    return path[path.length - 1][k];
  }
  var memo = {};
  function colourAt(x, positive) {
    var key = (positive ? 'p' : 'n') + Math.round(x * 400); // 1/400 decade: below one 8-bit step almost everywhere
    if (memo[key]) return memo[key];
    var path = positive ? POS : NEG, xq = Math.round(x * 400) / 400;
    return (memo[key] = lch(interp(path, 1, xq), interp(path, 2, xq), pyMod(interp(path, 3, xq), 360)));
  }
  var ZERO = [122, 122, 122], V_FLOOR = 1e-3;
  /** colour of a node voltage, the New look on the dark theme, [r, g, b] */
  function voltRgb(v) {
    if (!isFinite(v)) return ZERO;
    var a = Math.abs(v);
    if (a >= V_FLOOR) return colourAt(lg(Math.min(a, 1000)), v > 0);
    var t = Math.round(a / V_FLOOR * 64) / 64, c1 = colourAt(lg(V_FLOOR), v > 0);
    return [0, 1, 2].map(function (i) { return Math.round(ZERO[i] + (c1[i] - ZERO[i]) * t); });
  }
  var css = function (c) { return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')'; };
  var voltCss = function (v) { return css(voltRgb(v)); };

  /* ------------------------------------------------------------ the legend scale (legendScale.ts) */
  var ZERO_BAND = 0.08, LO = -3, HI = 3, DECADES = HI - LO, SIDE = (1 - ZERO_BAND) / 2;
  function legendY(v) {
    if (!isFinite(v)) return v === Infinity ? 0 : v === -Infinity ? 1 : NaN;
    var a = Math.abs(v), s = v > 0 ? -1 : 1;
    if (a < 1e-3) return 0.5 + s * (a / 1e-3) * (ZERO_BAND / 2);
    var d = (Math.min(HI, Math.max(LO, lg(a))) - LO) / DECADES;
    return 0.5 + s * (ZERO_BAND / 2 + d * SIDE);
  }
  function legendVolt(y) {
    var off = Math.abs(Math.min(1, Math.max(0, y)) - 0.5), s = y < 0.5 ? 1 : -1;
    if (off <= ZERO_BAND / 2) return s * (off / (ZERO_BAND / 2)) * 1e-3;
    return s * Math.pow(10, LO + ((off - ZERO_BAND / 2) / SIDE) * DECADES);
  }

  /* ------------------------------------------------------------ current dots (looks.ts) */
  var DOT_SPACING = 28, DOT_CAP = 0.4 * DOT_SPACING, I_LO = 1e-6, I_HI = 20, I_DECADES = lg(I_HI / I_LO);
  var SPEED_BASE = 50, SPEED_TILT = 0.03, I_FAST = 1, FAST_POW = 0.7, I_MIN = 1e-9;
  function dotLevel(i) { var a = Math.abs(i); if (!(a > 0)) return 0; return Math.max(0, Math.min(1, lg(a / I_LO) / I_DECADES)); }
  function dotShape(level) { return { length: 3.4 + 10.6 * level, width: 3.4, alpha: 0.45 + 0.55 * level }; }
  function dotSpeed(i) {
    var a = Math.abs(i);
    if (!(a > 0) || !isFinite(a)) return 0;
    var dec = Math.max(0, lg(a / I_LO));
    return SPEED_BASE * Math.pow(10, SPEED_TILT * Math.min(dec, 6)) * Math.sqrt(1 + Math.pow(a / I_FAST, 2 * FAST_POW));
  }
  function dotStep(i, dt, m) { if (!i || !isFinite(i)) return 0; return Math.sign(i) * Math.min(DOT_CAP, dotSpeed(i) * m * dt); }

  /* ------------------------------------------------------------ numbers, as the app's readouts write them (shell/format.ts) */
  var TS = '⁠ ⁠';
  var PREFIX = [[1e12, 'T'], [1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p'], [1e-15, 'f']];
  function eng(v, unit, digits, keep) {
    digits = digits || 3;
    if (v === undefined || v === null || !isFinite(v)) return '–';
    var a = Math.abs(v);
    if (a < 1e-15) return '0' + TS + unit;
    var up = 1 - 0.5 * Math.pow(10, -digits);
    for (var k = 0; k < PREFIX.length; k++) {
      var m = PREFIX[k][0];
      if (a >= m * up) {
        var s = (v / m).toPrecision(digits);
        if (!keep) s = s.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
        return s.replace('-', '−') + TS + PREFIX[k][1] + unit;
      }
    }
    return (v / 1e-15).toPrecision(digits) + TS + 'f' + unit;
  }

  /* ------------------------------------------------------------ the circuit model */
  var E24 = [1.0, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2.0, 2.2, 2.4, 2.7, 3.0, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1];
  /** the R1 slider's steps: the E24 values from 100 Ohm to 10 kOhm */
  var R1_STEPS = (function () { var o = []; for (var d = 2; d <= 3; d++) E24.forEach(function (k) { o.push(+(k * Math.pow(10, d)).toPrecision(6)); }); o.push(10000); return o; })();

  function Model(p) {
    this.A = p.amp; this.f = p.freq; this.C = p.c; this.R2 = p.r2;
    this.t0 = 0; this.v0 = 0; this.setR1(p.r1, 0);
  }
  Model.prototype.setR1 = function (r1, t) {
    // C1 keeps its voltage through the edit: re-anchor the closed form at the moment of the change
    if (this.R1) { this.v0 = this.vc(t); this.t0 = t; }
    this.R1 = r1;
    this.w = 2 * Math.PI * this.f;
    this.K = this.R2 / (this.R1 + this.R2);
    this.tau = (this.R1 * this.R2 / (this.R1 + this.R2)) * this.C;
    this.k = this.w * this.tau;
  };
  Model.prototype.ss = function (t) { var k = this.k; return this.K * this.A * (Math.sin(this.w * t) - k * Math.cos(this.w * t)) / (1 + k * k); };
  Model.prototype.vc = function (t) { return this.ss(t) + (this.v0 - this.ss(this.t0)) * Math.exp(-(t - this.t0) / this.tau); };
  Model.prototype.vin = function (t) { return this.A * Math.sin(this.w * t); };
  /** every value the page shows at circuit time t */
  Model.prototype.at = function (t) {
    var vin = this.vin(t), vout = this.vc(t), iR1 = (vin - vout) / this.R1, iR2 = vout / this.R2, iC1 = iR1 - iR2;
    return { t: t, vin: vin, vout: vout, iR1: iR1, iR2: iR2, iC1: iC1, iV1: -iR1 };
  };
  /** steady-state gain and phase of OUT against IN at the source frequency, and the -3 dB frequency */
  Model.prototype.response = function () {
    return { gain: this.K / Math.sqrt(1 + this.k * this.k), phase: -Math.atan(this.k) * 180 / Math.PI, fc: 1 / (2 * Math.PI * this.tau) };
  };
  var DEFAULTS = { amp: 5, freq: 1000, r1: 1000, c: 220e-9, r2: 4700 };

  var api = { voltRgb: voltRgb, voltCss: voltCss, legendY: legendY, legendVolt: legendVolt, dotLevel: dotLevel, dotShape: dotShape,
    dotSpeed: dotSpeed, dotStep: dotStep, eng: eng, Model: Model, DEFAULTS: DEFAULTS, R1_STEPS: R1_STEPS, E24: E24 };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.BSLive = api;

  /* ------------------------------------------------------------ the drawing */
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  var len = function (pts) { var s = 0; for (var i = 1; i < pts.length; i++) s += Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]); return s; };
  var dstr = function (pts) { return pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0] + ' ' + p[1]; }).join(''); };
  /** point at distance s along a right-angle polyline */
  function along(pts, s) {
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], l = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]);
      if (s <= l || i === pts.length - 1) { var u = l ? Math.min(1, Math.max(0, s / l)) : 0; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, b[0] - a[0], b[1] - a[1]]; }
      s -= l;
    }
    return pts[0];
  }

  function mount(host) {
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var model = new Model(DEFAULTS);
    var simT = 0, running = true, visible = false, raf = 0, last = 0;
    var SIM_RATE = 0.5e-3;            // circuit seconds per real second: one 1 kHz cycle every 2 s
    var stage = host.querySelector('.lc-stage'), scopeHost = host.querySelector('.lc-scope');
    var tip = host.querySelector('.bs-tip');

    /* schematic: grid of 20 px, the app's G */
    var svg = el('svg', { viewBox: '40 14 480 244', class: 'lc-svg', role: 'img', 'aria-label': 'Live RC low-pass: V1 sine source, R1 to the OUT node, C1 and R2 from OUT to ground' }, null);
    var gWires = el('g', { fill: 'none', 'stroke-width': 2.5, 'stroke-linecap': 'square' }, svg);
    var gParts = el('g', { fill: 'none' }, svg);
    var gDots = el('g', { fill: 'none', 'stroke-linecap': 'round' }, svg);
    var gText = el('g', { 'font-family': 'Barlow, sans-serif' }, svg);
    var gHit = el('g', { fill: 'none', stroke: 'transparent', 'pointer-events': 'stroke' }, svg);
    var defs = el('defs', {}, svg);

    // nets and their wires (each wire carries one branch current; + is the drawn direction)
    var WIRES = [
      { net: 'IN', pts: [[80, 100], [80, 60]], cur: 'iR1' }, { net: 'IN', pts: [[80, 60], [160, 60]], cur: 'iR1' },
      { net: 'OUT', pts: [[240, 60], [320, 60]], cur: 'iR1' }, { net: 'OUT', pts: [[320, 60], [320, 100]], cur: 'iC1' },
      { net: 'OUT', pts: [[320, 60], [440, 60]], cur: 'iR2' }, { net: 'OUT', pts: [[440, 60], [440, 100]], cur: 'iR2' },
      { net: 'OUT', pts: [[440, 60], [480, 60]], cur: null },
      { net: 'GND', pts: [[440, 180], [440, 220]], cur: 'iR2' }, { net: 'GND', pts: [[440, 220], [320, 220]], cur: 'iR2' },
      { net: 'GND', pts: [[320, 180], [320, 220]], cur: 'iC1' }, { net: 'GND', pts: [[320, 220], [80, 220]], cur: 'iR1' },
      { net: 'GND', pts: [[80, 220], [80, 180]], cur: 'iR1' }
    ];
    var netV = { IN: function (s) { return s.vin; }, OUT: function (s) { return s.vout; }, GND: function () { return 0; } };
    WIRES.forEach(function (w) { w.el = el('path', { d: dstr(w.pts) }, gWires); });
    var junctions = [[320, 60], [440, 60], [320, 220]].map(function (p) { return { net: p[1] < 100 ? 'OUT' : 'GND', el: el('circle', { cx: p[0], cy: p[1], r: 4 }, gWires) }; });

    // parts: leads in their pin colours, bodies as the app draws them
    var P = {};
    // V1: circle, sine glyph, + mark; pins (80,100) + and (80,180) -
    P.V1 = { lead: [el('path', { d: 'M80 100V124', 'stroke-width': 2.5 }, gParts), el('path', { d: 'M80 156V180', 'stroke-width': 2.5 }, gParts)] };
    el('circle', { cx: 80, cy: 140, r: 16, stroke: '#D0D0D0', 'stroke-width': 2.5 }, gParts);
    var sine = ''; for (var k = 0; k <= 20; k++) sine += (k ? 'L' : 'M') + (71 + k * 0.9).toFixed(2) + ' ' + (140 - 6 * Math.sin(k / 20 * 2 * Math.PI)).toFixed(2);
    el('path', { d: sine, stroke: '#D0D0D0', 'stroke-width': 2 }, gParts);
    P.V1.plus = el('path', { d: 'M64 109h6M67 106v6', 'stroke-width': 1.6 }, gParts);
    // R1: zigzag from (184,60) to (216,60), stroke a gradient from pin a to pin b
    var gr1 = el('linearGradient', { id: 'lc-g-r1', gradientUnits: 'userSpaceOnUse', x1: 184, y1: 0, x2: 216, y2: 0 }, defs);
    P.R1 = { stops: [el('stop', { offset: 0 }, gr1), el('stop', { offset: 1 }, gr1)],
      lead: [el('path', { d: 'M160 60H184', 'stroke-width': 2.5 }, gParts), el('path', { d: 'M216 60H240', 'stroke-width': 2.5 }, gParts)] };
    var zz = 'M184 60'; for (k = 1; k < 8; k++) zz += 'L' + (184 + k * 4) + ' ' + (k % 2 ? 54 : 66); zz += 'L216 60';
    el('path', { d: zz, stroke: 'url(#lc-g-r1)', 'stroke-width': 2, 'stroke-linejoin': 'miter' }, gParts);
    // C1: plates at y 136 and 144
    P.C1 = { lead: [el('path', { d: 'M320 100V136', 'stroke-width': 2.5 }, gParts), el('path', { d: 'M320 144V180', 'stroke-width': 2.5 }, gParts)],
      plate: [el('path', { d: 'M308 136H332', 'stroke-width': 2.5 }, gParts), el('path', { d: 'M308 144H332', 'stroke-width': 2.5 }, gParts)] };
    // R2: vertical zigzag from (440,124) to (440,156)
    var gr2 = el('linearGradient', { id: 'lc-g-r2', gradientUnits: 'userSpaceOnUse', x1: 0, y1: 124, x2: 0, y2: 156 }, defs);
    P.R2 = { stops: [el('stop', { offset: 0 }, gr2), el('stop', { offset: 1 }, gr2)],
      lead: [el('path', { d: 'M440 100V124', 'stroke-width': 2.5 }, gParts), el('path', { d: 'M440 156V180', 'stroke-width': 2.5 }, gParts)] };
    zz = 'M440 124'; for (k = 1; k < 8; k++) zz += 'L' + (k % 2 ? 446 : 434) + ' ' + (124 + k * 4); zz += 'L440 156';
    el('path', { d: zz, stroke: 'url(#lc-g-r2)', 'stroke-width': 2, 'stroke-linejoin': 'miter' }, gParts);
    // ground at (200,220)
    P.G1 = { lead: [el('path', { d: 'M200 220V232', 'stroke-width': 2.5 }, gParts)] };
    P.G1.bars = el('path', { d: 'M189 232h22M194 237h12M198 242h4', 'stroke-width': 2 }, gParts);

    // labels: part id in the label grey, value in white, net labels in the label grey
    function txt(x, y, s, a) { var t = el('text', Object.assign({ x: x, y: y }, a || {}), gText); t.textContent = s; return t; }
    txt(100, 136, 'V1', { fill: '#888', 'font-size': 12, 'font-weight': 600 });
    txt(100, 152, '5 V 1 kHz', { fill: '#FFF', 'font-size': 12, 'font-weight': 600 });
    txt(200, 40, 'R1', { fill: '#888', 'font-size': 12, 'font-weight': 600, 'text-anchor': 'middle' });
    var r1val = txt(200, 88, '1 kΩ', { fill: '#FFF', 'font-size': 12, 'font-weight': 600, 'text-anchor': 'middle' });
    txt(342, 136, 'C1', { fill: '#888', 'font-size': 12, 'font-weight': 600 });
    txt(342, 152, '220 nF', { fill: '#FFF', 'font-size': 12, 'font-weight': 600 });
    txt(456, 136, 'R2', { fill: '#888', 'font-size': 12, 'font-weight': 600 });
    txt(456, 152, '4.7 kΩ', { fill: '#FFF', 'font-size': 12, 'font-weight': 600 });
    txt(120, 52, 'IN', { fill: '#888', 'font-size': 11, 'font-weight': 600, 'letter-spacing': '.08em', 'text-anchor': 'middle' });
    txt(486, 64, 'OUT', { fill: '#888', 'font-size': 11, 'font-weight': 600, 'letter-spacing': '.08em' });

    // dot tracks: a branch current runs along each, through the part leads and around the bodies
    var TRACKS = [
      { cur: 'iR1', pts: [[80, 124], [80, 60], [184, 60]] }, { cur: 'iR1', pts: [[216, 60], [320, 60]] },
      { cur: 'iC1', pts: [[320, 60], [320, 136]] }, { cur: 'iR2', pts: [[320, 60], [440, 60], [440, 124]] },
      { cur: 'iC1', pts: [[320, 144], [320, 220]] }, { cur: 'iR2', pts: [[440, 156], [440, 220], [320, 220]] },
      { cur: 'iR1', pts: [[320, 220], [80, 220], [80, 156]] }
    ];
    var phase = { iR1: 0, iC1: 0, iR2: 0 };
    TRACKS.forEach(function (tr) {
      tr.len = len(tr.pts);
      tr.out = el('path', { stroke: '#0B0B0B' }, gDots);
      tr.core = el('path', { stroke: '#FFFFFF' }, gDots);
    });

    // hit areas: wires per net, part bodies
    WIRES.forEach(function (w) { var h = el('path', { d: dstr(w.pts), 'stroke-width': 18, 'data-hit': 'w', tabindex: -1 }, gHit); h.__w = w; });
    var PARTS = {
      V1: { box: [60, 116, 40, 48], name: 'Sine source', value: '5 V 1 kHz' },
      R1: { box: [180, 48, 40, 24], name: 'Resistor', value: function () { return eng(model.R1, 'Ω'); } },
      C1: { box: [304, 126, 32, 28], name: 'Capacitor', value: '220 nF' },
      R2: { box: [428, 120, 24, 40], name: 'Resistor', value: '4.7 kΩ' },
      G1: { box: [186, 220, 28, 26], name: 'Main ground', value: '' }
    };
    Object.keys(PARTS).forEach(function (id) {
      var b = PARTS[id].box;
      var h = el('rect', { x: b[0], y: b[1], width: b[2], height: b[3], fill: 'transparent', stroke: 'none', 'pointer-events': 'all', 'data-hit': 'p' }, gHit);
      h.__p = id;
    });
    stage.insertBefore(svg, stage.firstChild);

    /* scope: sweep display, V(IN) and V(OUT) over 4 ms */
    var SW = 480, SH = 150, N = 480, WIN = 4e-3;
    var sc = el('svg', { viewBox: '0 0 ' + SW + ' ' + SH, class: 'lc-scope-svg', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, null);
    var grid = el('g', { stroke: '#242424', 'stroke-width': 1, 'vector-effect': 'non-scaling-stroke' }, sc);
    for (k = 1; k < 8; k++) el('path', { d: 'M' + (k * SW / 8) + ' 0V' + SH, 'vector-effect': 'non-scaling-stroke' }, grid);
    for (k = 1; k < 4; k++) el('path', { d: 'M0 ' + (k * SH / 4) + 'H' + SW, 'vector-effect': 'non-scaling-stroke' }, grid);
    el('path', { d: 'M0 ' + SH / 2 + 'H' + SW, stroke: '#333', 'vector-effect': 'non-scaling-stroke' }, sc);
    var trIn = el('path', { fill: 'none', stroke: '#FFE14D', 'stroke-width': 1.8, 'vector-effect': 'non-scaling-stroke', 'stroke-linejoin': 'round' }, sc);
    var trOut = el('path', { fill: 'none', stroke: '#22C55E', 'stroke-width': 1.8, 'vector-effect': 'non-scaling-stroke', 'stroke-linejoin': 'round' }, sc);
    var cursor = el('path', { stroke: '#444', 'stroke-width': 1, 'vector-effect': 'non-scaling-stroke' }, sc);
    scopeHost.insertBefore(sc, scopeHost.firstChild);
    var bufIn = new Float64Array(N).fill(NaN), bufOut = new Float64Array(N).fill(NaN), lastIdx = -1;
    var yOf = function (v) { return (SH / 2 - v / 6 * (SH / 2)).toFixed(1); }; // +-6 V full scale
    function sample(tTo) {
      // fill every scope slot between the last one written and time tTo, from the closed form
      var idxTo = Math.floor(tTo / WIN * N), from = lastIdx + 1;
      if (idxTo - from > N) from = idxTo - N;
      for (var j = from; j <= idxTo; j++) {
        var t = j * WIN / N, s = model.at(t), q = ((j % N) + N) % N;
        bufIn[q] = s.vin; bufOut[q] = s.vout;
      }
      lastIdx = idxTo;
    }
    function drawScope() {
      var head = ((lastIdx % N) + N) % N, a = '', b = '', pen = false;
      for (var j = 0; j < N; j++) {
        var gap = ((j - head + N) % N) > 0 && ((j - head + N) % N) <= 10; // a short gap ahead of the sweep
        if (gap || isNaN(bufIn[j])) { pen = false; continue; }
        var x = (j / (N - 1) * SW).toFixed(1), c = pen ? 'L' : 'M';
        a += c + x + ' ' + yOf(bufIn[j]); b += c + x + ' ' + yOf(bufOut[j]); pen = true;
      }
      trIn.setAttribute('d', a); trOut.setAttribute('d', b);
      var cx = (head / (N - 1) * SW).toFixed(1); cursor.setAttribute('d', 'M' + cx + ' 0V' + SH);
    }

    /* readouts beside the scope and the R1 control */
    var roIn = host.querySelector('[data-ro="in"]'), roOut = host.querySelector('[data-ro="out"]'), roT = host.querySelector('[data-ro="t"]');
    var roResp = host.querySelector('[data-ro="resp"]');
    var slider = host.querySelector('.lc-r1'), sliderVal = host.querySelector('[data-ro="r1"]');
    var btn = host.querySelector('.lc-run');
    function showResp() {
      var r = model.response();
      roResp.textContent = 'Out/In ' + r.gain.toFixed(3) + ', phase ' + r.phase.toFixed(1).replace('-', '−') + '°, −3 dB at ' + eng(r.fc, 'Hz');
      sliderVal.textContent = eng(model.R1, 'Ω');
      r1val.textContent = eng(model.R1, 'Ω');
    }
    if (slider) {
      slider.max = R1_STEPS.length - 1;
      slider.value = R1_STEPS.indexOf(1000);
      slider.addEventListener('input', function () {
        model.setR1(R1_STEPS[+slider.value], simT);
        slider.setAttribute('aria-valuetext', eng(model.R1, 'ohm'));
        showResp(); frame(true);
      });
    }
    if (btn) btn.addEventListener('click', function () {
      running = !running;
      btn.setAttribute('aria-pressed', String(!running));
      btn.querySelector('span').textContent = running ? 'Pause' : 'Run';
      host.classList.toggle('paused', !running);
      if (running) kick();
    });

    /* hover / tap readout, as the app's hover card */
    var hover = null, pinned = false, pointer = [0, 0];
    function tipHtml(s) {
      if (!hover) return '';
      // the readouts' display floor, as the app's: solver and rounding residue below 1 nV, 1 pA, 1 pW reads 0
      var fl = function (x, f) { return Math.abs(x) < f ? 0 : x; };
      var v = function (x) { return eng(fl(x, 1e-9), 'V', 3, true); }, i = function (x) { return eng(fl(x, 1e-12), 'A', 3, true); }, w = function (x) { return eng(fl(x, 1e-12), 'W', 3, true); };
      if (hover.w) {
        var wv = netV[hover.w.net](s), wi = hover.w.cur ? s[hover.w.cur] : 0;
        return '<b>Net ' + hover.w.net + '</b><span>Wire</span><i>V</i><em>' + v(wv) + '</em><i>I</i><em>' + i(wi) + '</em>';
      }
      var id = hover.p, p = PARTS[id], val = typeof p.value === 'function' ? p.value() : p.value, h = '<b>' + id + '</b><span>' + p.name + (val ? ' · ' + val : '') + '</span>';
      if (id === 'G1') return h + '<i>V</i><em>' + v(0) + '</em><i>I</i><em>' + i(0) + '</em>';
      var pv = id === 'V1' ? s.vin : id === 'R1' ? s.vin - s.vout : s.vout;
      var pi = id === 'V1' ? s.iV1 : id === 'R1' ? s.iR1 : id === 'C1' ? s.iC1 : s.iR2;
      return h + '<i>V</i><em>' + v(pv) + '</em><i>I</i><em>' + i(pi) + '</em><i>P</i><em>' + w(pv * pi) + '</em>';
    }
    var tipLast = '';
    function placeTip() {
      var hb = stage.getBoundingClientRect(), tw = tip.offsetWidth || 160, th = tip.offsetHeight || 80;
      var x = pointer[0] + 16, y = pointer[1] + 16;
      if (x + tw > hb.width - 4) x = pointer[0] - tw - 12;
      if (y + th > hb.height - 4) y = pointer[1] - th - 12;
      tip.style.transform = 'translate(' + Math.round(Math.max(4, x)) + 'px,' + Math.round(Math.max(4, y)) + 'px)';
    }
    function setHover(target, ev) {
      var nh = target && (target.__w ? { w: target.__w } : target.__p ? { p: target.__p } : null);
      hover = nh;
      if (ev) { var hb = stage.getBoundingClientRect(); pointer = [ev.clientX - hb.left, ev.clientY - hb.top]; }
      host.querySelectorAll('.lc-svg .hl').forEach(function (e) { e.classList.remove('hl'); });
      if (hover && hover.w) WIRES.forEach(function (w) { if (w.net === hover.w.net) w.el.classList.add('hl'); });
      if (!hover) { tip.classList.remove('on'); tipLast = ''; markScale(null); return; }
      tip.classList.add('on'); frame(true); placeTip();
    }
    svg.addEventListener('pointermove', function (ev) {
      if (ev.pointerType !== 'mouse' || pinned) return;
      setHover(ev.target.getAttribute && ev.target.getAttribute('data-hit') ? ev.target : null, ev);
    });
    svg.addEventListener('pointerleave', function (ev) { if (ev.pointerType === 'mouse' && !pinned) setHover(null); });
    svg.addEventListener('click', function (ev) {
      // a tap (or a click) pins the card; a tap on empty canvas or outside closes it
      var t = ev.target.getAttribute && ev.target.getAttribute('data-hit') ? ev.target : null;
      if (t) { pinned = ev.pointerType !== 'mouse' || !matchMedia('(hover: hover)').matches; setHover(t, ev); }
      else { pinned = false; setHover(null); }
    });
    document.addEventListener('pointerdown', function (ev) { if (pinned && !stage.contains(ev.target)) { pinned = false; setHover(null); } }, true);
    // keyboard: the stage is focusable, arrows step through nets and parts
    var ORDER = [{ w: WIRES[0] }, { p: 'R1' }, { w: WIRES[2] }, { p: 'C1' }, { p: 'R2' }, { w: WIRES[7] }, { p: 'V1' }];
    var kIdx = -1;
    stage.addEventListener('keydown', function (ev) {
      if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft' && ev.key !== 'Escape') return;
      ev.preventDefault();
      if (ev.key === 'Escape') { kIdx = -1; setHover(null); return; }
      kIdx = (kIdx + (ev.key === 'ArrowRight' ? 1 : ORDER.length - 1) + (kIdx < 0 && ev.key === 'ArrowLeft' ? 1 : 0)) % ORDER.length;
      var o = ORDER[kIdx], sb = svg.getBoundingClientRect(), hb = stage.getBoundingClientRect(), vb = [40, 14, 480, 244];
      var c = o.w ? [(o.w.pts[0][0] + o.w.pts[1][0]) / 2, (o.w.pts[0][1] + o.w.pts[1][1]) / 2] : [PARTS[o.p].box[0] + PARTS[o.p].box[2] / 2, PARTS[o.p].box[1] + PARTS[o.p].box[3] / 2];
      var sx = sb.width / vb[2], sy = sb.height / vb[3];
      pointer = [sb.left - hb.left + (c[0] - vb[0]) * sx, sb.top - hb.top + (c[1] - vb[1]) * sy];
      setHover(o.w ? { __w: o.w } : { __p: o.p }, null);
    });
    stage.addEventListener('blur', function () { if (kIdx >= 0) { kIdx = -1; setHover(null); } });

    /* the colour-scale bar marks the hovered net's voltage, as the app's legend does */
    var mark = document.querySelector('.vscale .mark');
    function markScale(v) {
      if (!mark) return;
      if (v === null || !isFinite(v)) { mark.classList.remove('on'); return; }
      mark.classList.add('on');
      mark.style.left = ((1 - legendY(v)) * 100).toFixed(2) + '%';
    }

    /* one frame */
    function paint(s) {
      var col = { IN: voltCss(s.vin), OUT: voltCss(s.vout), GND: voltCss(0) };
      WIRES.forEach(function (w) { w.el.setAttribute('stroke', col[w.net]); });
      junctions.forEach(function (j) { j.el.setAttribute('fill', col[j.net]); });
      P.V1.lead[0].setAttribute('stroke', col.IN); P.V1.lead[1].setAttribute('stroke', col.GND); P.V1.plus.setAttribute('stroke', col.IN);
      P.R1.lead[0].setAttribute('stroke', col.IN); P.R1.lead[1].setAttribute('stroke', col.OUT);
      P.R1.stops[0].setAttribute('stop-color', col.IN); P.R1.stops[1].setAttribute('stop-color', col.OUT);
      P.C1.lead[0].setAttribute('stroke', col.OUT); P.C1.lead[1].setAttribute('stroke', col.GND);
      P.C1.plate[0].setAttribute('stroke', col.OUT); P.C1.plate[1].setAttribute('stroke', col.GND);
      P.R2.lead[0].setAttribute('stroke', col.OUT); P.R2.lead[1].setAttribute('stroke', col.GND);
      P.R2.stops[0].setAttribute('stop-color', col.OUT); P.R2.stops[1].setAttribute('stop-color', col.GND);
      P.G1.lead[0].setAttribute('stroke', col.GND); P.G1.bars.setAttribute('stroke', col.GND);
      TRACKS.forEach(function (tr) {
        var i = s[tr.cur];
        if (!(Math.abs(i) > I_MIN)) { tr.out.setAttribute('d', ''); tr.core.setAttribute('d', ''); return; }
        var sh = dotShape(dotLevel(i)), d = '', ph = ((phase[tr.cur] % DOT_SPACING) + DOT_SPACING) % DOT_SPACING;
        for (var x = ph; x < tr.len; x += DOT_SPACING) {
          var a = Math.max(0, x - sh.length / 2), b = Math.min(tr.len, x + sh.length / 2), p0 = along(tr.pts, a), p1 = along(tr.pts, b);
          if (Math.abs(p0[0] - p1[0]) > 0.01 && Math.abs(p0[1] - p1[1]) > 0.01) {
            // across a corner: draw the dash as the two legs
            var corner = p0[2] !== 0 ? [p1[0], p0[1]] : [p0[0], p1[1]];
            d += 'M' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) + 'L' + corner[0].toFixed(1) + ' ' + corner[1].toFixed(1) + 'L' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1);
          } else d += 'M' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) + 'L' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1);
        }
        tr.out.setAttribute('d', d); tr.out.setAttribute('stroke-width', (sh.width + 1.6).toFixed(2)); tr.out.setAttribute('stroke-opacity', (0.7 * sh.alpha).toFixed(2));
        tr.core.setAttribute('d', d); tr.core.setAttribute('stroke-width', sh.width.toFixed(2)); tr.core.setAttribute('stroke-opacity', sh.alpha.toFixed(2));
      });
      if (roIn) roIn.textContent = eng(Math.abs(s.vin) < 1e-9 ? 0 : s.vin, 'V', 3, true);
      if (roOut) roOut.textContent = eng(Math.abs(s.vout) < 1e-9 ? 0 : s.vout, 'V', 3, true);
      if (roT) roT.textContent = 't = ' + (s.t * 1e3).toFixed(2) + ' ms';
      if (hover) {
        var h = tipHtml(s);
        if (h !== tipLast) { tip.innerHTML = h; tipLast = h; }
        markScale(hover.w ? netV[hover.w.net](s) : null);
      }
    }
    function frame(still) {
      var s = model.at(simT);
      sample(simT); drawScope(); paint(s);
      void still;
    }
    function tick(now) {
      raf = 0;
      if (!running || !visible || document.hidden) { last = 0; return; }
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
      simT += dt * SIM_RATE;
      if (!reduce) {
        var s = model.at(simT);
        // dots: the app's per-frame step at speed multiplier 1, scaled from screen px to drawing units
        var k = 480 / Math.max(1, svg.getBoundingClientRect().width) ;
        k = Math.min(1.6, Math.max(0.6, k));
        phase.iR1 += dotStep(s.iR1, dt, 1) * k; phase.iC1 += dotStep(s.iC1, dt, 1) * k; phase.iR2 += dotStep(s.iR2, dt, 1) * k;
      }
      frame();
      raf = requestAnimationFrame(tick);
    }
    function kick() { if (!raf && running && visible) { last = 0; raf = requestAnimationFrame(tick); } }
    // runs by itself while on screen; the observer pauses it off screen, and a plain position check backs it up
    var onScreen = function () { var r = host.getBoundingClientRect(); return r.bottom > -80 && r.top < innerHeight + 80; };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[es.length - 1].isIntersecting; if (visible) kick(); }, { rootMargin: '80px' }).observe(host);
    }
    var check = function () { var v = onScreen(); if (v !== visible) { visible = v; if (v) kick(); } };
    addEventListener('scroll', function () { if (!visible) check(); }, { passive: true });
    addEventListener('resize', check);
    addEventListener('load', check);
    check();
    document.addEventListener('visibilitychange', kick);
    showResp(); frame(true);
    host.classList.add('ready');
    // for the page checks: the model and the time on screen
    host.__live = { model: model, get t() { return simT; }, set t(v) { simT = v; frame(true); }, pause: function () { running = false; }, hoverAt: setHover };
  }

  function boot() { document.querySelectorAll('[data-live-circuit]').forEach(mount); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(this);
