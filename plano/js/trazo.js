/* trazo.js: the drawings are drawn, not faded in. When a click reveals a group of a .dwg drawing, its strokes are drawn
   one after another by a point of chalk, in a draughtsman's order: centre lines, outlines, then details and dimensions,
   marks, and the lettering last. Fills (hatching) come in when their outline is closed. Elements marked data-grow grow
   from their base (a bar from its datum) and texts marked data-count count up to their figure while they do; elements
   sharing a data-par run together. A click is drawn in at most about 2.6 s, so the figure is on screen while it is said.
   Going back, jumping, ?static and the first load show the finished drawing at once; a new click finishes the last one.
   Loaded after mano.js (which splits each hand-drawn line into its strokes) and after boceto.js (line lengths). */
(function () {
'use strict';
var D = window.D, NS = 'http://www.w3.org/2000/svg';
var MAXT = 2.6, V = 2400, job = null, pen = null, RATE = 1;   /* RATE: tests run the drawing faster */
var DRAWABLE = 'path, line, rect, circle, ellipse, polyline, polygon, text';

function penDot() {
  if (pen) return pen;
  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 1920 1080'); svg.setAttribute('class', 'trazo-pen');
  var glow = document.createElementNS(NS, 'circle'); glow.setAttribute('r', '11'); glow.setAttribute('fill', 'rgba(255,255,255,.16)');
  var dot = document.createElementNS(NS, 'circle'); dot.setAttribute('r', '4.2'); dot.setAttribute('fill', '#ffffff');
  svg.appendChild(glow); svg.appendChild(dot);
  document.getElementById('stage').appendChild(svg);
  pen = { svg: svg, at: function (x, y) { glow.setAttribute('cx', x); glow.setAttribute('cy', y); dot.setAttribute('cx', x); dot.setAttribute('cy', y); }, show: function (v) { svg.style.display = v ? 'block' : 'none'; } };
  pen.show(false);
  return pen;
}
function rank(e) {
  if (e.hasAttribute('data-o')) return +e.getAttribute('data-o');
  var tag = e.tagName.toLowerCase(), c = e.getAttribute('class') || '';
  if (tag === 'text') return 5;
  if (/\bctr\b/.test(c)) return 1;
  if (/\bink\b/.test(c)) return 2;
  if (/\bthin\b/.test(c)) return 3;
  return 4;
}
function visibleStroke(cs) { return cs.stroke && cs.stroke !== 'none' && parseFloat(cs.strokeWidth) > 0 && cs.strokeOpacity !== '0'; }
function visibleFill(cs) { return cs.fill && cs.fill !== 'none' && !/rgba\(0, 0, 0, 0\)/.test(cs.fill) && cs.fillOpacity !== '0'; }
function pt(e, x, y) { var m = e.getCTM(); return m ? { x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f } : { x: x, y: y }; }

/* what a group shows, as a list of items to draw */
function itemsOf(g) {
  var els = g.matches && g.matches(DRAWABLE) ? [g] : Array.prototype.slice.call(g.querySelectorAll(DRAWABLE));
  var out = [];
  els.forEach(function (e, i) {
    if (e.closest('defs, pattern, .segno') || (e.parentNode && e.parentNode.closest && e.parentNode.closest('text'))) return;
    var cs = getComputedStyle(e), it = { e: e, i: i, r: rank(e), par: e.getAttribute('data-par') };
    if (cs.opacity === '0' || cs.display === 'none' || cs.visibility === 'hidden') return;
    if (e.tagName.toLowerCase() === 'text') {
      it.kind = 'text'; it.text = e.textContent;
      if (e.hasAttribute('data-count')) { it.kind = 'count'; it.to = parseFloat(e.getAttribute('data-count')); it.dec = +(e.getAttribute('data-dec') || 0); it.tpl = e.textContent; }
      it.dur = it.kind === 'count' ? 0.9 : Math.min(0.55, 0.12 + it.text.length * 0.012);
    } else if (e.hasAttribute('data-grow')) {
      it.kind = 'grow'; it.dir = e.getAttribute('data-grow'); it.dur = it.dir === 'reveal' ? 1.6 : 0.9; it.fill = visibleFill(cs);
      if (it.dir === 'sweep') { it.cx = +e.getAttribute('data-cx'); it.cy = +e.getAttribute('data-cy'); it.a0 = +(e.getAttribute('data-a0') || -90); it.span = +e.getAttribute('data-span'); }
    } else {
      it.stroke = visibleStroke(cs); it.fill = visibleFill(cs);
      if (!it.stroke && !it.fill) return;
      if (it.stroke && e.getTotalLength) { try { it.L = e.getTotalLength(); } catch (x) { it.L = 0; } }
      it.kind = it.stroke && it.L > 0 ? 'stroke' : 'mark';
      it.dur = it.kind === 'stroke' ? Math.min(0.9, Math.max(0.035, it.L / V)) : 0.05;
      if (it.fill) it.fo = cs.fillOpacity;
    }
    out.push(it);
  });
  out.sort(function (a, b) { return a.r - b.r || a.i - b.i; });
  return out;
}
/* hide an item before it is drawn */
var PROPS = ['strokeDasharray', 'strokeDashoffset', 'fillOpacity', 'opacity', 'clipPath', 'transform', 'transformBox', 'transformOrigin'];
function hide(it) {
  var s = it.e.style;
  it.saved = {}; PROPS.forEach(function (k) { it.saved[k] = s[k]; });   /* the drawing's own inline style comes back afterwards */
  if (it.kind === 'stroke') { s.strokeDasharray = it.L + ' ' + (it.L + 1); s.strokeDashoffset = it.L; if (it.fill) s.fillOpacity = 0; }
  else if (it.kind === 'mark') s.opacity = 0;
  else if (it.kind === 'text') s.clipPath = 'inset(-20% 100% -20% 0)';
  else if (it.kind === 'count') { s.opacity = 0; }
  else if (it.kind === 'grow' && (it.dir === 'sweep' || it.dir === 'reveal')) { it.bb = it.e.getBBox(); s.clipPath = clipAt(it, 0); }
  else if (it.kind === 'grow') {
    s.transformBox = 'fill-box';
    s.transformOrigin = it.dir === 'down' ? 'center top' : it.dir === 'right' ? 'left center' : 'center bottom';
    s.transform = it.dir === 'right' ? 'scaleX(0)' : 'scaleY(0)';
  }
}
function clear(it) {
  var s = it.e.style;
  if (it.saved) PROPS.forEach(function (k) { s[k] = it.saved[k]; });
  if (it.kind === 'count') it.e.textContent = it.tpl;
}
function ease(x) { return x < 0 ? 0 : x > 1 ? 1 : x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
function fmtCount(it, v) {
  var n = it.dec ? v.toFixed(it.dec) : String(Math.round(v));
  return it.tpl.replace(/[0-9]+(?:[.,][0-9]+)?/, n.replace(/\B(?=(\d{3})+(?!\d))/g, ','));
}
/* one frame of an item at progress p (0..1) and the point where the chalk is */
function draw(it, p) {
  var s = it.e.style, q = ease(p);
  if (it.kind === 'stroke') {
    s.strokeDashoffset = it.L * (1 - p);
    var a = it.e.getPointAtLength(it.L * p); return pt(it.e, a.x, a.y);
  }
  if (it.kind === 'mark') { s.opacity = p > 0 ? 1 : 0; var b = it.e.getBBox(); return pt(it.e, b.x + b.width / 2, b.y + b.height / 2); }
  if (it.kind === 'text') {
    s.clipPath = 'inset(-20% ' + (100 - 100 * p).toFixed(1) + '% -20% 0)';
    var c = it.e.getBBox(); return pt(it.e, c.x + c.width * p, c.y + c.height * 0.8);
  }
  if (it.kind === 'count') { s.opacity = 1; it.e.textContent = fmtCount(it, it.to * q); return null; }
  if (it.kind === 'grow' && (it.dir === 'sweep' || it.dir === 'reveal')) {
    s.clipPath = clipAt(it, q);
    if (it.dir === 'reveal') return pt(it.e, it.bb.x + it.bb.width / 2, it.bb.y + it.bb.height * q);
    var a = (it.a0 + it.span * q) * Math.PI / 180, r = Math.max(it.bb.width, it.bb.height) / 2;
    return pt(it.e, it.cx + Math.cos(a) * r, it.cy + Math.sin(a) * r);
  }
  if (it.kind === 'grow') {
    s.transform = (it.dir === 'right' ? 'scaleX(' : 'scaleY(') + Math.max(0.001, q) + ')';
    var d = it.e.getBBox();
    if (it.dir === 'right') return pt(it.e, d.x + d.width * q, d.y + d.height / 2);
    if (it.dir === 'down') return pt(it.e, d.x + d.width / 2, d.y + d.height * q);
    return pt(it.e, d.x + d.width / 2, d.y + d.height * (1 - q));
  }
  return null;
}
/* the clip of a sweep (a wedge from the centre, in the element's box) or of a reveal (opening downward) */
function clipAt(it, q) {
  var b = it.bb;
  if (it.dir === 'reveal') return 'inset(0 0 ' + (100 - 100 * q).toFixed(2) + '% 0)';
  var R = (b.width + b.height) * 2, pts = [(it.cx - b.x) + 'px ' + (it.cy - b.y) + 'px'], n = Math.max(2, Math.ceil(Math.abs(it.span * q) / 6));
  for (var j = 0; j <= n; j++) { var a = (it.a0 + it.span * q * j / n) * Math.PI / 180; pts.push((it.cx - b.x + Math.cos(a) * R).toFixed(1) + 'px ' + (it.cy - b.y + Math.sin(a) * R).toFixed(1) + 'px'); }
  return 'polygon(' + pts.join(',') + ')';
}
function fillIn(it, p) { if (it.fill && it.kind === 'stroke') it.e.style.fillOpacity = (+it.fo || 1) * Math.min(1, p); }

function finish() {
  if (!job) return;
  job.items.forEach(clear); job = null; if (pen) pen.show(false);
}
function start(groups) {
  var items = [], seen = new Set();
  groups.forEach(function (g) { itemsOf(g).forEach(function (it) { if (!seen.has(it.e)) { seen.add(it.e); items.push(it); } }); });
  if (!items.length) return;
  items.sort(function (a, b) { return a.r - b.r; });
  /* slots: items run one after another; items sharing data-par run together */
  var slots = [], byPar = {};
  items.forEach(function (it) {
    if (it.par && byPar[it.par]) { byPar[it.par].items.push(it); byPar[it.par].dur = Math.max(byPar[it.par].dur, it.dur); return; }
    var sl = { items: [it], dur: it.dur }; slots.push(sl); if (it.par) byPar[it.par] = sl;
  });
  var total = slots.reduce(function (t, s) { return t + s.dur; }, 0), k = total > MAXT ? MAXT / total : 1, t = 0;
  slots.forEach(function (sl) {
    var d = sl.items.some(function (it) { return it.kind === 'grow' || it.kind === 'count'; }) ? Math.max(sl.dur * k, 0.7) : sl.dur * k;
    sl.items.forEach(function (it) { it.t0 = t; it.t1 = t + (it.kind === 'grow' || it.kind === 'count' ? d : it.dur * k); });
    t += d;
  });
  items.forEach(hide);
  job = { items: items, t0: performance.now() / 1000, end: t + 0.3 };
  penDot().show(true);
}
function frame() {
  requestAnimationFrame(frame);
  if (!job) return;
  var t = (performance.now() / 1000 - job.t0) * RATE, at = null;
  job.items.forEach(function (it) {
    if (t < it.t0) return;
    var p = Math.min(1, (t - it.t0) / Math.max(0.001, it.t1 - it.t0));
    if (!it.done) { var q = draw(it, p); if (q && p < 1) at = q; if (p >= 1) it.done = true; }
    if (it.fill && it.kind === 'stroke' && it.done) fillIn(it, (t - it.t1) / 0.25);
  });
  if (at) pen.at(at.x, at.y);
  pen.show(!!at);
  if (t > job.end) finish();
}
requestAnimationFrame(frame);

document.addEventListener('deck:steps', function (ev) {
  var d = ev.detail;
  finish();
  if (d.instant || D.STATIC) return;
  /* the groups of a drawing that this click switched on */
  var fresh = Array.prototype.slice.call(d.s.querySelectorAll('svg.dwg [data-step], svg.dwg[data-step]')).filter(function (g) {
    var st = +g.dataset.step, un = g.dataset.until == null ? 1e9 : +g.dataset.until;
    var nowOn = d.k >= st && d.k <= un, wasOn = d.prev >= st && d.prev <= un;
    return nowOn && !wasOn;
  });
  if (fresh.length) start(fresh);
});
D.trazo = { busy: function () { return !!job; }, finish: finish, rate: function (r) { RATE = r || 1; } };
})();
