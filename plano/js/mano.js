/* mano.js: the technical drawings in SVG, redrawn by hand.
   Every line of a .dwg drawing is resampled every few pixels and moved by a slow, seeded wobble (about 1 px), so it
   reads as a line drawn with a ruler-less hand. Straight strokes that meet at a corner are split there and each one
   runs a little past the corner, as in an engineer's sketch. Filled shapes keep one closed outline (the fill needs it).
   Text, arrowheads, the QR codes, elements driven by a script (with an id or their own dash) and pattern-filled areas
   marked data-nohand (exact counts of holes or points) are left as they are.
   Runs once, before boceto.js measures the line lengths for the drawing animation. */
(function () {
'use strict';
function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
var NS = 'http://www.w3.org/2000/svg', STEP = 6, AMP = 1.15, CORNER = 0.62, MINRUN = 28;
var GEOM = ['d', 'x', 'y', 'width', 'height', 'rx', 'ry', 'cx', 'cy', 'r', 'x1', 'y1', 'x2', 'y2', 'points'];

function wobble(seed) {
  var r = rng(seed), a = r() * 6.28, b = r() * 6.28, f = 0.010 + r() * 0.008;
  return function (s) { return Math.sin(a + s * f) * AMP + Math.sin(b + s * f * 2.9) * AMP * 0.4; };
}
/* split a path's d into absolute subpaths; null if it uses a relative moveto after the start (left alone) */
function subpaths(d) {
  d = d.trim();
  if (/[^\s]\s*m/.test(d.replace(/^m/, ''))) return null;
  return d.split(/(?=M)/).map(function (x) { return x.trim(); }).filter(Boolean);
}
function sample(svg, d) {
  var p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); svg.appendChild(p);
  var L = 0, pts = [];
  try { L = p.getTotalLength(); } catch (e) { L = 0; }
  if (L > 0) {
    var n = Math.max(2, Math.ceil(L / STEP));
    for (var i = 0; i <= n; i++) { var q = p.getPointAtLength(L * i / n); pts.push([q.x, q.y, L * i / n]); }
  }
  svg.removeChild(p);
  return { L: L, pts: pts, closed: /z\s*$/i.test(d) };
}
/* indices where the line turns sharply, kept only when the straight runs on both sides are long enough */
function corners(pts) {
  var c = [];
  for (var i = 1; i < pts.length - 1; i++) {
    var ax = pts[i][0] - pts[i - 1][0], ay = pts[i][1] - pts[i - 1][1], bx = pts[i + 1][0] - pts[i][0], by = pts[i + 1][1] - pts[i][1];
    var la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
    if (la < 1e-6 || lb < 1e-6) continue;
    if ((ax * bx + ay * by) / (la * lb) < CORNER) c.push(i);
  }
  var keep = [], prev = 0;
  for (var k = 0; k < c.length; k++) {
    var next = k + 1 < c.length ? c[k + 1] : pts.length - 1;
    if (pts[c[k]][2] - pts[prev][2] >= MINRUN && pts[next][2] - pts[c[k]][2] >= MINRUN) { keep.push(c[k]); prev = c[k]; }
  }
  return keep;
}
function moved(pts, w) {
  return pts.map(function (q, i) {
    var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1, o = w(q[2]);
    return [q[0] - ty / l * o, q[1] + tx / l * o];
  });
}
function f1(v) { return Math.round(v * 10) / 10; }
function poly(p) { return 'M' + p.map(function (q) { return f1(q[0]) + ' ' + f1(q[1]); }).join(' L'); }
/* a straight run that overshoots both its ends by a few pixels */
function overshoot(p, r) {
  if (p.length < 2) return p;
  var a = p[0], b = p[1], y = p[p.length - 2], z = p[p.length - 1];
  var la = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, lz = Math.hypot(z[0] - y[0], z[1] - y[1]) || 1, ea = 3 + r() * 6, ez = 3 + r() * 6;
  return [[a[0] + (a[0] - b[0]) / la * ea, a[1] + (a[1] - b[1]) / la * ea]].concat(p, [[z[0] + (z[0] - y[0]) / lz * ez, z[1] + (z[1] - y[1]) / lz * ez]]);
}
function toPath(el) {
  var tag = el.tagName.toLowerCase(), g = function (k) { return parseFloat(el.getAttribute(k) || 0); };
  if (tag === 'path') return el.getAttribute('d');
  if (tag === 'line') return 'M' + g('x1') + ' ' + g('y1') + ' L' + g('x2') + ' ' + g('y2');
  if (tag === 'rect') {
    var x = g('x'), y = g('y'), w = g('width'), h = g('height');
    return 'M' + x + ' ' + y + ' H' + (x + w) + ' V' + (y + h) + ' H' + x + ' Z';
  }
  if (tag === 'ellipse' || tag === 'circle') {
    var cx = g('cx'), cy = g('cy'), rx = tag === 'circle' ? g('r') : g('rx'), ry = tag === 'circle' ? g('r') : g('ry');
    return 'M' + (cx - rx) + ' ' + cy + ' A' + rx + ' ' + ry + ' 0 1 0 ' + (cx + rx) + ' ' + cy + ' A' + rx + ' ' + ry + ' 0 1 0 ' + (cx - rx) + ' ' + cy + ' Z';
  }
  if (tag === 'polyline' || tag === 'polygon') {
    var n = (el.getAttribute('points') || '').trim().split(/[\s,]+/).map(Number), d = '';
    for (var i = 0; i + 1 < n.length; i += 2) d += (i ? ' L' : 'M') + n[i] + ' ' + n[i + 1];
    return d + (tag === 'polygon' ? ' Z' : '');
  }
  return null;
}
function hand(svg, el, seed) {
  if (el.id || el.hasAttribute('data-nohand') || el.closest('defs, pattern, text, .segno')) return;
  for (var e = el.parentNode; e && e !== svg; e = e.parentNode) if (e.id) return;
  if ((el.getAttribute('style') || '').indexOf('dasharray') >= 0) return;
  var d0 = toPath(el); if (!d0) return;
  var subs = subpaths(d0); if (!subs) return;
  var cs = getComputedStyle(el), filled = cs.fill && cs.fill !== 'none' && !/rgba\(0, 0, 0, 0\)/.test(cs.fill);
  var r = rng(seed), out = [], total = 0;
  for (var k = 0; k < subs.length; k++) {
    var S = sample(svg, subs[k]); total += S.L;
    if (S.pts.length < 2) continue;
    var w = wobble(seed * 7 + k), p = moved(S.pts, w);
    if (filled || S.L < 40) { out.push(poly(p) + (S.closed ? ' Z' : '')); continue; }
    var c = corners(S.pts), cut = [0].concat(c, [p.length - 1]);
    if (S.closed && c.length === 0) { out.push(poly(p) + ' Z'); continue; }
    for (var j = 0; j + 1 < cut.length; j++) {
      var run = p.slice(cut[j], cut[j + 1] + 1);
      /* only straight runs overshoot; a curve that happens to sit between corners is drawn as it is */
      var A = run[0], Z = run[run.length - 1], chord = Math.hypot(Z[0] - A[0], Z[1] - A[1]), arc = S.pts[cut[j + 1]][2] - S.pts[cut[j]][2];
      out.push(poly(c.length && chord > 0.97 * arc ? overshoot(run, r) : run));
    }
  }
  if (!out.length || total < 12) return;
  /* filled arrowheads and other small marks stay crisp */
  if (filled && total < 60) return;
  /* a filled shape keeps one closed outline (the fill needs it); an open drawing becomes one path per stroke, so the
     drawing hand (trazo.js) can draw them one after another and stay on the line it is drawing */
  var pieces = filled ? [out.join(' ')] : out, parent = el.parentNode, next = el.nextSibling;
  pieces.forEach(function (d, j) {
    var np = document.createElementNS(NS, 'path');
    for (var i = 0; i < el.attributes.length; i++) { var at = el.attributes[i]; if (GEOM.indexOf(at.name) < 0) np.setAttribute(at.name, at.value); }
    np.setAttribute('d', d);
    parent.insertBefore(np, next);
  });
  parent.removeChild(el);
}
function run() {
  var n = 0;
  document.querySelectorAll('svg.dwg').forEach(function (svg) {
    svg.querySelectorAll('path, rect, line, ellipse, circle, polyline, polygon').forEach(function (el) { hand(svg, el, 11 + 17 * (n++)); });
  });
  document.documentElement.setAttribute('data-mano', n);
}
run();
})();
