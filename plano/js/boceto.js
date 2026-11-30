/* boceto.js: from a hand sketch to a factory (blueprint version: white chalk on blue, the factory as line work).
   - 'boceto': a spur gear (m 3, z 24) sketched in pencil on the title sheet, stroke by stroke, in about 85 s.
   - 'papel': no 3D, for slides drawn in SVG (technical drawings that draw themselves).
   - 'fabrica': an automated cell (robot loads a CNC from a transfer line, finished gears leave on a second line),
     then the camera pulls back and the cell is one of twelve in a factory. */
(function () {
'use strict';
var D = window.D, u = D.u;

/* SVG lines that draw themselves: each .draw path gets its own length */
function lengths() {
  document.querySelectorAll('.dwg .draw').forEach(function (p) {
    try { var L = Math.ceil(p.getTotalLength()) + 2; p.style.setProperty('--L', L); } catch (e) {}
  });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', lengths); else lengths();

/* ---------- a seeded random ---------- */
function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ===================== the hand sketch ===================== */
/* his Chapter 11 gear on his Chapter 5 shaft: m 2, z 40, face 10, bore 20 H7, key 6 x 6, hub 36; 5.7 px per mm */
var CX = 1390, CY = 520, Z = 40, RP = 228, M = 2 * RP / Z, RT = RP + M, RR = RP - 1.25 * M, PXMM = RP / 40;
var RHUB = 18 * PXMM, RRIM = 170, RHOLE = 3.6 * PXMM, PCD = 136;
function circle(cx, cy, r, a0, a1, step) {
  var p = [], n = Math.max(8, Math.ceil(Math.abs(a1 - a0) * r / (step || 6)));
  for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return p;
}
function line(x0, y0, x1, y1) {
  var p = [], n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 6));
  for (var i = 0; i <= n; i++) p.push([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]);
  return p;
}
/* one tooth space by space: root arc, flank up, tip land, flank down (a sketcher's tooth, slightly curved flanks) */
function gearOutline() {
  var p = [], pitch = 2 * Math.PI / Z;
  for (var k = 0; k < Z; k++) {
    var a = -Math.PI / 2 + k * pitch;
    var hr = 0.31 * pitch, hp = 0.25 * pitch, ht = 0.13 * pitch;        /* half angles at root, pitch, tip */
    var pts = [];
    pts = pts.concat(circle(CX, CY, RR, a - pitch / 2, a - hr, 5));
    [[RR, -hr], [RP - 0.4 * M, -hp * 1.08], [RP, -hp], [RP + 0.5 * M, -ht * 1.5], [RT, -ht]].forEach(function (q) {
      pts.push([CX + q[0] * Math.cos(a + q[1]), CY + q[0] * Math.sin(a + q[1])]);
    });
    pts = pts.concat(circle(CX, CY, RT, a - ht, a + ht, 4));
    [[RP + 0.5 * M, ht * 1.5], [RP, hp], [RP - 0.4 * M, hp * 1.08], [RR, hr]].forEach(function (q) {
      pts.push([CX + q[0] * Math.cos(a + q[1]), CY + q[0] * Math.sin(a + q[1])]);
    });
    pts = pts.concat(circle(CX, CY, RR, a + hr, a + pitch / 2, 5));
    p.push(pts);
  }
  return p;                                    /* 24 strokes, one per tooth */
}
function buildSketch() {
  var S = [];                                  /* {pts, kind: 'blue'|'ink'|'hid', t: seconds} or {text,...} */
  function add(pts, kind, t) { S.push({ pts: pts, kind: kind, t: t }); }
  /* construction: centre lines, pitch circle, a 45 degree guide */
  add(line(CX - RT - 70, CY, CX + RT + 70, CY), 'blue', 2.2);
  add(line(CX, CY - RT - 60, CX, CY + RT + 60), 'blue', 2.0);
  add(circle(CX, CY, RP, -Math.PI * 0.6, Math.PI * 1.45, 9), 'blue', 3.0);
  add(circle(CX, CY, RT + 2, -Math.PI * 0.55, Math.PI * 1.5, 9), 'blue', 2.4);
  add(circle(CX, CY, RR - 2, -Math.PI * 0.5, Math.PI * 1.55, 9), 'blue', 2.4);
  /* the teeth, one by one */
  gearOutline().forEach(function (t) { add(t, 'ink', 0.85); });
  /* rim, web holes, hub, bore with keyway */
  add(circle(CX, CY, RRIM, 0, Math.PI * 2, 6), 'ink', 2.6);
  for (var h = 0; h < 6; h++) {
    var ah = h * Math.PI / 3 + Math.PI / 6;
    add(circle(CX + PCD * Math.cos(ah), CY + PCD * Math.sin(ah), RHOLE, 0, Math.PI * 2, 4), 'ink', 1.1);
  }
  add(circle(CX, CY, RHUB, 0, Math.PI * 2, 5), 'ink', 1.8);
  var b = 10 * PXMM, kw = 3 * PXMM, kd = 2.8 * PXMM, ab = Math.asin(kw / b);
  var bore = circle(CX, CY, b, -Math.PI / 2 + ab, Math.PI * 1.5 - ab, 4);
  bore = [[CX - kw, CY - b - kd]].concat([[CX - kw, CY - Math.sqrt(b * b - kw * kw)]], bore.reverse(), [[CX + kw, CY - Math.sqrt(b * b - kw * kw)]], [[CX + kw, CY - b - kd]], [[CX - kw, CY - b - kd]]);
  add(bore, 'ink', 1.8);
  /* side view on the right: section through the axis, hidden bore */
  var sx = 1745, fw = 5 * PXMM, hw = 10 * PXMM, ww = 2.5 * PXMM;
  add([[sx - fw, CY - RT], [sx + fw, CY - RT], [sx + fw, CY - RRIM], [sx + ww, CY - RRIM], [sx + ww, CY - RHUB], [sx + hw, CY - RHUB], [sx + hw, CY + RHUB],
       [sx + ww, CY + RHUB], [sx + ww, CY + RRIM], [sx + fw, CY + RRIM], [sx + fw, CY + RT], [sx - fw, CY + RT], [sx - fw, CY + RRIM], [sx - ww, CY + RRIM],
       [sx - ww, CY + RHUB], [sx - hw, CY + RHUB], [sx - hw, CY - RHUB], [sx - ww, CY - RHUB], [sx - ww, CY - RRIM], [sx - fw, CY - RRIM], [sx - fw, CY - RT]], 'ink', 4.0);
  /* in the section the bore edges are visible lines; the keyway deepens the bore at the top */
  add(line(sx - hw, CY - b - kd, sx + hw, CY - b - kd), 'ink', 0.9);
  add(line(sx - hw, CY + b, sx + hw, CY + b), 'ink', 0.9);
  /* the section plane passes through two of the six web holes (top and bottom): visible hole edges */
  [-1, 1].forEach(function (sg) { add(line(sx - ww, CY + sg * (PCD - RHOLE), sx + ww, CY + sg * (PCD - RHOLE)), 'ink', 0.4); add(line(sx - ww, CY + sg * (PCD + RHOLE), sx + ww, CY + sg * (PCD + RHOLE)), 'ink', 0.4); });
  add(line(sx, CY - RT - 40, sx, CY + RT + 40), 'blue', 1.2);
  add(line(sx - 70, CY, sx + 70, CY), 'blue', 0.9);
  /* section hatching (45 degrees): rim up to the root circle, web, hub; teeth stay unsectioned (ISO 2203) */
  var hatch = [];
  function hatchBox(x0, y0, x1, y1) { for (var x = x0 - (y1 - y0); x < x1; x += 11) { var a = [Math.max(x, x0), y0 + Math.max(0, x0 - x)], c = [Math.min(x + (y1 - y0), x1), y0 + Math.min(y1 - y0, x1 - x)]; hatch.push(line(a[0], a[1], c[0], c[1])); } }
  hatchBox(sx - fw, CY - RR, sx + fw, CY - RRIM); hatchBox(sx - fw, CY + RRIM, sx + fw, CY + RR);
  hatchBox(sx - hw, CY - RHUB, sx + hw, CY - b - kd); hatchBox(sx - hw, CY + b, sx + hw, CY + RHUB);
  hatchBox(sx - ww, CY - RRIM, sx + ww, CY - PCD - RHOLE); hatchBox(sx - ww, CY - PCD + RHOLE, sx + ww, CY - RHUB);
  hatchBox(sx - ww, CY + RHUB, sx + ww, CY + PCD - RHOLE); hatchBox(sx - ww, CY + PCD + RHOLE, sx + ww, CY + RRIM);
  add(line(sx - fw, CY - RR, sx + fw, CY - RR), 'ink', 0.4); add(line(sx - fw, CY + RR, sx + fw, CY + RR), 'ink', 0.4);
  add(line(sx - fw - 8, CY - RP, sx + fw + 8, CY - RP), 'blue', 0.4); add(line(sx - fw - 8, CY + RP, sx + fw + 8, CY + RP), 'blue', 0.4);
  hatch.forEach(function (h) { add(h, 'thin', 0.16); });
  /* dimensions: tip diameter above, face width under the side view, and the notes */
  var dy = CY - RT - 46;
  add(line(CX - RT, CY - RT * 0.2, CX - RT, dy - 12), 'thin', 0.6);
  add(line(CX + RT, CY - RT * 0.2, CX + RT, dy - 12), 'thin', 0.6);
  add(line(CX - RT, dy, CX + RT, dy), 'thin', 1.4);
  add([[CX - RT + 16, dy - 5], [CX - RT, dy], [CX - RT + 16, dy + 5]], 'thin', 0.3);
  add([[CX + RT - 16, dy - 5], [CX + RT, dy], [CX + RT - 16, dy + 5]], 'thin', 0.3);
  S.push({ text: 'Ø 84', x: CX, y: dy - 14, size: 30, t: 1.0 });
  var fy = CY + RT + 44;
  add(line(sx - fw, fy, sx + fw, fy), 'thin', 0.5);
  S.push({ text: '10', x: sx, y: fy + 30, size: 26, t: 0.6 });
  S.push({ text: 'm 2 · z 40 · α 20°', x: CX - 40, y: CY + RT + 70, size: 28, t: 1.4 });
  S.push({ text: 'barreno Ø 20 H7 · cuña 6 × 6', x: CX - 40, y: CY + RT + 108, size: 22, t: 0.8 });
  return S;
}
var SK = null;
function sketch() {
  if (SK) return SK;
  var cv = document.getElementById('sketch');
  if (!cv) return null;
  var S = buildSketch(), T = 0;
  S.forEach(function (s, i) { s.t0 = T; T += s.t; s.seed = 7 + i * 13; });
  SK = { cv: cv, g: cv.getContext('2d'), S: S, T: T, shown: -1 };
  return SK;
}
function jit(seed) { var r = rng(seed), a = r() * 6.28, b = r() * 6.28, f = 0.012 + r() * 0.01; return function (i) { return [Math.sin(a + i * f * 6) * 1.1 + Math.sin(b + i * f * 17) * 0.45, Math.cos(a + i * f * 5) * 1.1 + Math.cos(b + i * f * 13) * 0.45]; }; }
function strokePart(g, s, frac) {
  var n = Math.max(1, Math.floor((s.pts.length - 1) * frac) + 1), passes;
  /* blueprint: construction lines faint, outlines in two chalk passes (a firm line and a dusty one beside it) */
  if (s.kind === 'blue') passes = [[0, 'rgba(214,226,242,0.42)', 1.5]];
  else if (s.kind === 'thin') passes = [[0, 'rgba(241,244,248,0.70)', 1.5]];
  else if (s.kind === 'hid') passes = [[0, 'rgba(241,244,248,0.60)', 1.5]];
  else passes = [[0, 'rgba(241,244,248,0.88)', 2.6], [1, 'rgba(241,244,248,0.28)', 1.6]];
  passes.forEach(function (ps) {
    var j = jit(s.seed + ps[0] * 101);
    g.strokeStyle = ps[1]; g.lineWidth = ps[2]; g.lineCap = 'round'; g.lineJoin = 'round';
    g.setLineDash(s.kind === 'hid' ? [10, 7] : []);
    g.beginPath();
    for (var i = 0; i < n; i++) { var o = j(i), q = s.pts[i]; if (i === 0) g.moveTo(q[0] + o[0], q[1] + o[1]); else g.lineTo(q[0] + o[0], q[1] + o[1]); }
    if (frac < 1 && n < s.pts.length) {
      var q0 = s.pts[n - 1], q1 = s.pts[n], f = (s.pts.length - 1) * frac - (n - 1), o2 = j(n);
      g.lineTo(q0[0] + (q1[0] - q0[0]) * f + o2[0], q0[1] + (q1[1] - q0[1]) * f + o2[1]);
    }
    g.stroke();
  });
  g.setLineDash([]);
}
function drawSketch(t) {
  var K = sketch(); if (!K) return;
  var g = K.g, done = 0;
  g.clearRect(0, 0, 1920, 1080);
  for (var i = 0; i < K.S.length; i++) {
    var s = K.S[i];
    if (t <= s.t0) break;
    var f = Math.min(1, (t - s.t0) / s.t);
    if (s.text) {
      g.globalAlpha = f; g.fillStyle = '#f1f4f8'; g.font = '500 ' + s.size + 'px "Noto Mono", monospace'; g.textAlign = 'center';
      g.fillText(s.text, s.x, s.y); g.globalAlpha = 1;
    } else strokePart(g, s, f);
    done = i;
  }
  /* the pencil point */
  if (t > 0 && t < K.T) {
    var cur = K.S[done];
    if (cur && cur.pts) {
      var fr = Math.min(1, (t - cur.t0) / cur.t), q = cur.pts[Math.min(cur.pts.length - 1, Math.floor((cur.pts.length - 1) * fr))];
      g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.arc(q[0], q[1], 3.6, 0, 6.3); g.fill();
    }
  }
}
D.sketchTime = function () { var K = sketch(); return K ? K.T : 0; };

D.scene('boceto', {
  build: function (g) { this.mode = 'wait'; this.t0 = 0; this.last = -1; },
  enter: function (id, k, now) { this.mode = 'wait'; this.t0 = now; this.last = -1; },
  step: function (id, k, now, fresh) {
    var m = k === 0 ? 'wait' : 'draw';
    if (m !== this.mode) { this.mode = m; this.t0 = now; }
    D.view({ pos: [0, 0, 30], tgt: [0, 0, 0], drift: 0 }, 0);
  },
  update: function (t) {
    var K = sketch(); if (!K) return;
    /* about 85 s at the pace of a hand; the strokes themselves sum to K.T seconds */
    var e = D.STATIC ? K.T : this.mode === 'wait' ? 0 : (t - this.t0) * K.T / 85;
    e = Math.min(e, K.T);
    if (Math.abs(e - this.last) < 0.02) return;
    this.last = e; drawSketch(e);
  }
});

D.scene('papel', { build: function () {}, step: function () { D.view({ pos: [0, 0, 30], tgt: [0, 0, 0], drift: 0 }, 0); } });

/* ===================== the automated cell and the factory ===================== */
/* blueprint: every solid is a tone of the sheet's blue, pushed back a little in depth, and its edges are drawn on
   top as chalk lines of constant screen width that run a few pixels past each corner, as in a hand sketch.
   Cylinders also get an outline (a back-face hull pushed out in screen space), since their sides have no edges. */
var BPBG = 0x1d3d68;
/* tones close to the sheet, so the parts read as drawn on it; lit faces only a little lighter than the paper */
var TONE = { robot: 0x1d3a62, blue: 0x1a355b, dark: 0x132a4a, cnc: 0x1c3860, glass: 0x2b4f80, inner: 0x10223e, raw: 0x22426c,
  fin: 0xc9a254, floor: BPBG, frame: 0x1a3459, belt: 0x112640, table: 0x142a4a, hero: 0x1a355b };
var MAT = {};
function mat(name, col, o) {
  if (MAT[name]) return MAT[name];
  o = o || {};
  return (MAT[name] = new THREE.MeshLambertMaterial({ color: TONE[name] != null ? TONE[name] : col, transparent: !!o.op, opacity: o.op || 1,
    polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2 }));
}
var RES = { value: new THREE.Vector2(1920, 1080) }, LW = { value: 2.4 };
var FRAG = 'uniform vec3 col;uniform float op;\n#include <fog_pars_fragment>\nvoid main(){gl_FragColor=vec4(col,op);\n#include <fog_fragment>\n}';
function shader(vs, col, op, side) {
  var un = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { col: { value: new THREE.Color(col) }, op: { value: op } }]);
  un.res = RES; un.lw = LW;
  return new THREE.ShaderMaterial({ uniforms: un, vertexShader: vs, fragmentShader: FRAG, transparent: true, depthWrite: false, fog: true, side: side });
}
var LINE_VS = 'attribute vec3 other;attribute float side;attribute float rnd;uniform vec2 res;uniform float lw;\n#include <fog_pars_vertex>\n' +
  'void main(){vec4 mvPosition=modelViewMatrix*vec4(position,1.0);vec4 mvO=modelViewMatrix*vec4(other,1.0);const float NZ=-0.12;' +
  'if(mvPosition.z>NZ&&mvO.z>NZ){gl_Position=vec4(2.0,2.0,2.0,1.0);return;}' +
  'if(mvPosition.z>NZ)mvPosition=mix(mvPosition,mvO,(mvPosition.z-NZ)/(mvPosition.z-mvO.z));if(mvO.z>NZ)mvO=mix(mvO,mvPosition,(mvO.z-NZ)/(mvO.z-mvPosition.z));' +
  'vec4 a=projectionMatrix*mvPosition;vec4 b=projectionMatrix*mvO;' +
  'vec2 sa=a.xy/a.w*res*0.5;vec2 sb=b.xy/max(b.w,1e-3)*res*0.5;vec2 d=sb-sa;float l=length(d);d=l>1e-4?d/l:vec2(1.0,0.0);vec2 n=vec2(-d.y,d.x);' +
  'float over=min(l*0.12,lw*(1.2+2.2*rnd));vec2 off=n*side*lw*0.5-d*over+n*(rnd-0.5)*lw*0.6;a.xy+=off/(res*0.5)*a.w;gl_Position=a;\n#include <fog_vertex>\n}';
var HULL_VS = 'uniform vec2 res;uniform float lw;\n#include <fog_pars_vertex>\n' +
  'void main(){vec4 mvPosition=modelViewMatrix*vec4(position,1.0);vec4 c=projectionMatrix*mvPosition;vec3 nv=normalize(normalMatrix*normal);' +
  'vec2 sn=(projectionMatrix*vec4(nv,0.0)).xy;float l=length(sn);sn=l>1e-5?sn/l:vec2(0.0);c.xy+=sn*lw/res*2.0*c.w;gl_Position=c;\n#include <fog_vertex>\n}';
var LINE = shader(LINE_VS, 0xf1f4f8, 0.92, THREE.DoubleSide), LINEAI = shader(LINE_VS, 0xeec46a, 0.98, THREE.DoubleSide);
var HULL = shader(HULL_VS, 0xf1f4f8, 0.92, THREE.BackSide);
function hash(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
/* each edge becomes a quad: two vertices at each end, pushed sideways in the vertex shader */
function fat(geo, thr, raw) {
  /* raw: geo already holds line segments (pairs of points), as for dimension lines; otherwise its edges are drawn */
  var p = (raw ? geo : new THREE.EdgesGeometry(geo, thr || 25)).attributes.position.array, n = p.length / 6;
  var pos = new Float32Array(n * 12), oth = new Float32Array(n * 12), side = new Float32Array(n * 4), rnd = new Float32Array(n * 4), idx = [];
  for (var i = 0; i < n; i++) {
    var ra = hash(i * 2 + 1), rb = hash(i * 2 + 2);
    for (var v = 0; v < 4; v++) {
      var atA = v < 2, o = (i * 4 + v) * 3, from = atA ? 0 : 3, to = atA ? 3 : 0;
      for (var c = 0; c < 3; c++) { pos[o + c] = p[i * 6 + from + c]; oth[o + c] = p[i * 6 + to + c]; }
      side[i * 4 + v] = [1, -1, -1, 1][v]; rnd[i * 4 + v] = atA ? ra : rb;
    }
    idx.push(i * 4, i * 4 + 1, i * 4 + 3, i * 4, i * 4 + 3, i * 4 + 2);
  }
  var g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('other', new THREE.BufferAttribute(oth, 3));
  g.setAttribute('side', new THREE.BufferAttribute(side, 1)); g.setAttribute('rnd', new THREE.BufferAttribute(rnd, 1));
  g.setIndex(idx);
  return g;
}
function part(geo, m, edges, lm) {
  var g = new THREE.Group(), me = new THREE.Mesh(geo, m); g.add(me);
  if (edges !== false) {
    g.add(new THREE.Mesh(fat(geo, 25), lm || LINE));
    if (geo.type === 'CylinderGeometry') g.add(new THREE.Mesh(geo, HULL));
  }
  return g;
}
function box(w, h, d, m, x, y, z) { var p = part(new THREE.BoxGeometry(w, h, d), m); p.position.set(x || 0, y || 0, z || 0); return p; }
function cyl(r, h, m, x, y, z, seg) { var p = part(new THREE.CylinderGeometry(r, r, h, seg || 28), m); p.position.set(x || 0, y || 0, z || 0); return p; }

/* the same gear as the sketch, 1:1 in metres (tip diameter 78 mm), extruded 20 mm thick */
var GEAR = null;
function gearGeo() {
  if (GEAR) return GEAR;
  var s = new THREE.Shape(), m = 0.002, z = 40, rp = m * z / 2, rt = rp + m, rr = rp - 1.25 * m, pitch = 2 * Math.PI / z;
  for (var k = 0; k < z; k++) {
    var a = k * pitch, pts = [[rr, -0.31], [rp, -0.25], [rt, -0.13], [rt, 0.13], [rp, 0.25], [rr, 0.31]];
    pts.forEach(function (q, i) { var x = q[0] * Math.cos(a + q[1] * pitch), y = q[0] * Math.sin(a + q[1] * pitch); if (k === 0 && i === 0) s.moveTo(x, y); else s.lineTo(x, y); });
  }
  s.closePath();
  var hole = new THREE.Path(); hole.absarc(0, 0, 0.010, 0, Math.PI * 2, true); s.holes.push(hole);
  GEAR = new THREE.ExtrudeGeometry(s, { depth: 0.01, bevelEnabled: false, curveSegments: 6 });
  GEAR.rotateX(-Math.PI / 2); GEAR.translate(0, 0, 0);
  return GEAR;
}

/* an industrial six-axis arm, drawn as such: base, turret with offset shoulder, upper arm, elbow, forearm, wrist, gripper */
var L1 = 1.05, L2 = 1.0, SHX = 0.18, SHY = 0.78, TOOL = 0.30;
function robot() {
  var white = mat('robot', 0xe8e6e1), blue = mat('blue', 0x2f5496), dark = mat('dark', 0x3a3d44);
  var R = { g: new THREE.Group() };
  R.g.add(cyl(0.34, 0.22, dark, 0, 0.11, 0));
  R.turret = new THREE.Group(); R.turret.position.y = 0.22; R.g.add(R.turret);
  R.turret.add(cyl(0.29, 0.2, white, 0, 0.1, 0));
  R.turret.add(box(0.42, 0.42, 0.40, white, 0.08, 0.38, 0));
  R.sh = new THREE.Group(); R.sh.position.set(SHX, SHY - 0.22, 0); R.turret.add(R.sh);
  var c1 = cyl(0.16, 0.36, blue, 0, 0, 0); c1.rotation.x = Math.PI / 2; R.sh.add(c1);
  R.sh.add(box(L1, 0.22, 0.2, white, L1 / 2, 0, 0));
  R.el = new THREE.Group(); R.el.position.set(L1, 0, 0); R.sh.add(R.el);
  var c2 = cyl(0.13, 0.30, blue, 0, 0, 0); c2.rotation.x = Math.PI / 2; R.el.add(c2);
  R.el.add(box(0.26, 0.2, 0.22, white, -0.06, 0, 0));
  var fa = cyl(0.085, L2 - 0.12, white, (L2 - 0.12) / 2 + 0.06, 0, 0, 20); fa.rotation.z = Math.PI / 2; R.el.add(fa);
  R.wr = new THREE.Group(); R.wr.position.set(L2, 0, 0); R.el.add(R.wr);
  var c3 = cyl(0.075, 0.2, blue, 0, 0, 0, 20); c3.rotation.x = Math.PI / 2; R.wr.add(c3);
  var fl = cyl(0.06, 0.1, dark, 0.09, 0, 0, 20); fl.rotation.z = Math.PI / 2; R.wr.add(fl);
  R.wr.add(box(0.05, 0.16, 0.12, dark, 0.165, 0, 0));
  R.f1 = box(0.12, 0.025, 0.05, dark, 0.245, 0.045, 0); R.f2 = box(0.12, 0.025, 0.05, dark, 0.245, -0.045, 0);
  R.wr.add(R.f1, R.f2);
  R.held = part(blankGeo(), mat('raw', 0x9a9ca2, { m: 0.35, r: 0.4 }), false); R.held.rotation.z = Math.PI / 2; R.held.position.set(TOOL - 0.005, 0, 0);
  R.held.visible = false; R.wr.add(R.held);
  /* inverse kinematics for a downward-pointing gripper whose tip is at p (cell frame) */
  R.reach = function (p, grip) {
    var w = [p[0], p[1] + TOOL, p[2]], yaw = Math.atan2(-w[2], w[0]);
    var r = Math.hypot(w[0], w[2]) - SHX, h = w[1] - SHY, d = Math.min(L1 + L2 - 1e-3, Math.hypot(r, h));
    var c3 = (d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2), q3 = Math.acos(u.clamp(c3, -1, 1));
    var q2 = Math.atan2(h, r) + Math.atan2(L2 * Math.sin(q3), L1 + L2 * Math.cos(q3));
    R.turret.rotation.y = yaw; R.sh.rotation.z = q2; R.el.rotation.z = -q3; R.wr.rotation.z = -Math.PI / 2 - (q2 - q3);
    var o = grip ? 0.024 : 0.045; R.f1.position.y = o; R.f2.position.y = -o;
  };
  return R;
}
/* a CNC machining centre with a loading opening on the robot side: body, top and plinth bands, sliding door, chuck */
function cnc() {
  var g = new THREE.Group(), body = mat('cnc', 0xdcd9d2), dark = mat('dark', 0x3a3d44), glass = mat('glass', 0x7f93b3, { op: 0.45, r: 0.15 });
  var inner = mat('inner', 0x55585f);
  /* x: -0.75..0.75, opening on the +x face for z 0..0.6 and y 0.85..1.55; the cavity reaches back to x 0.2 */
  g.add(box(0.95, 1.9, 1.3, body, -0.275, 0.95, 0));
  g.add(box(0.55, 0.85, 1.3, body, 0.475, 0.425, 0));
  g.add(box(0.55, 0.35, 1.3, body, 0.475, 1.725, 0));
  g.add(box(0.55, 0.7, 0.65, body, 0.475, 1.2, -0.325));
  g.add(box(0.55, 0.7, 0.05, body, 0.475, 1.2, 0.625));
  g.add(box(0.01, 0.7, 0.6, inner, 0.205, 1.2, 0.3));
  g.add(box(1.52, 0.16, 1.32, dark, 0, 1.92, 0));
  g.add(box(1.52, 0.12, 1.32, dark, 0, 0.06, 0));
  g.add(cyl(0.07, 0.1, dark, 0.38, 0.9, 0.3, 24));
  var door = new THREE.Group(); door.position.set(0.77, 0, 0); g.add(door);
  door.add(box(0.03, 0.78, 0.66, body, 0, 1.2, 0.3));
  door.add(box(0.04, 0.42, 0.4, glass, 0, 1.24, 0.3));
  g.door = door;
  g.add(box(0.06, 0.5, 0.36, dark, 0.78, 1.35, -0.4));
  g.add(box(0.07, 0.3, 0.26, mat('blue', 0x2f5496), 0.8, 1.4, -0.4));
  g.blank = part(blankGeo(), mat('raw', 0x9a9ca2, { m: 0.35, r: 0.4 }), false); g.blank.position.set(0.38, 0.95, 0.3); g.blank.visible = false; g.add(g.blank);
  return g;
}
/* a turned blank (before the teeth are cut): a disc a little larger than the tip diameter, 10 mm thick, bored */
var BLANK = null;
function blankGeo() {
  if (BLANK) return BLANK;
  var s = new THREE.Shape(); s.absarc(0, 0, 0.043, 0, Math.PI * 2, false);
  var hole = new THREE.Path(); hole.absarc(0, 0, 0.010, 0, Math.PI * 2, true); s.holes.push(hole);
  BLANK = new THREE.ExtrudeGeometry(s, { depth: 0.01, bevelEnabled: false, curveSegments: 28 });
  BLANK.rotateX(-Math.PI / 2);
  return BLANK;
}
function conveyor(len, x0, z) {
  var g = new THREE.Group(), frame = mat('frame', 0x8a8d93), belt = mat('belt', 0x3b3e45);
  g.add(box(len, 0.06, 0.42, belt, x0 + len / 2, 0.79, z));
  g.add(box(len, 0.12, 0.05, frame, x0 + len / 2, 0.73, z - 0.23));
  g.add(box(len, 0.12, 0.05, frame, x0 + len / 2, 0.73, z + 0.23));
  for (var x = x0 + 0.3; x < x0 + len; x += 1.6) { g.add(box(0.05, 0.7, 0.05, frame, x, 0.35, z - 0.2)); g.add(box(0.05, 0.7, 0.05, frame, x, 0.35, z + 0.2)); }
  return g;
}

var CELLX = 7.4, CELLZ = 6.2, COLS = [-2, -1, 0, 1], ROWS = [-1, 0, 1], CYCLE = 9, SLOTS = 6, PITCH = 0.45;
var PICK = [0.9, 0.84, 1.25], ABOVE = [0.9, 1.45, 1.25], DOOR = [-0.8, 1.42, 0.25], PLACE = [-1.57, 0.985, 0.25];
var KEYS = [[0, ABOVE, 0], [1.2, PICK, 0], [1.8, PICK, 1], [2.8, ABOVE, 1], [4.4, DOOR, 1], [5.4, PLACE, 1], [5.9, PLACE, 0], [6.8, DOOR, 0], [8.4, ABOVE, 0], [9, ABOVE, 0]];
function pose(t) {
  t = ((t % CYCLE) + CYCLE) % CYCLE;
  for (var i = 0; i < KEYS.length - 1; i++) {
    var a = KEYS[i], b = KEYS[i + 1];
    if (t >= a[0] && t <= b[0]) {
      var k = u.ease((t - a[0]) / Math.max(1e-6, b[0] - a[0]));
      return { p: [a[1][0] + (b[1][0] - a[1][0]) * k, a[1][1] + (b[1][1] - a[1][1]) * k, a[1][2] + (b[1][2] - a[1][2]) * k], grip: a[2] };
    }
  }
  return { p: ABOVE, grip: 0 };
}
/* the front-row cell the close starts on, and the table beside it with a blank and the finished gear */
var FOCUS = [0, 1 * CELLZ];
var HERO = { pos: [FOCUS[0] + 2.5, 1.0, FOCUS[1] + 0.74], tgt: [FOCUS[0] + 2.19, 0.8, FOCUS[1] + 0.34] };
var CELLV = { pos: [FOCUS[0] + 3.9, 2.9, FOCUS[1] + 5.4], tgt: [FOCUS[0] - 0.9, 0.9, FOCUS[1] + 0.2] };

/* the line renderer, for other blueprint scenes (js/plano.js); frame() keeps the line width in pixels */
D.BP = { mat: mat, part: part, box: box, cyl: cyl, fat: fat, shader: shader, LINE: LINE, LINEAI: LINEAI, HULL: HULL, BPBG: BPBG,
  lineMat: function (col, op) { return shader(LINE_VS, col, op, THREE.DoubleSide); },
  frame: function () { D.renderer.getDrawingBufferSize(RES.value); LW.value = 2.4 * RES.value.y / 1080; } };

D.scene('fabrica', {
  build: function (g) {
    var self = this;
    this.cells = [];
    var floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ color: BPBG }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.001; g.add(floor);
    var grid = new THREE.GridHelper(400, 400, 0x5a7aa6, 0x3d6091); grid.position.y = 0.001; g.add(grid);
    this.fog = new THREE.Fog(BPBG, 30, 75);
    var rawM = mat('raw', 0x9a9ca2, { m: 0.35, r: 0.4 }), finM = mat('fin', 0x2f5496, { m: 0.2, r: 0.45 });
    ROWS.forEach(function (rz) {
      var z0 = rz * CELLZ;
      g.add(conveyor(COLS.length * CELLX + 4, COLS[0] * CELLX - 3, z0 - 1.55));
      COLS.forEach(function (cx, ci) {
        var x0 = cx * CELLX, cell = { x: x0, z: z0, phase: ((ci * 2.3 + (rz + 1) * 3.1) % CYCLE) };
        if (x0 === FOCUS[0] && z0 === FOCUS[1]) cell.phase = 0;
        cell.R = robot(); cell.R.g.position.set(x0, 0, z0); g.add(cell.R.g);
        cell.M = cnc(); cell.M.position.set(x0 - 1.95, 0, z0 - 0.05); g.add(cell.M);
        /* each cell has its own short infeed conveyor; blanks index towards the pick point */
        g.add(conveyor(SLOTS * PITCH + 0.5, x0 + PICK[0] - 0.25, z0 + PICK[2]));
        self.cells.push(cell);
      });
    });
    var tz = FOCUS[1] + 0.34, tx = FOCUS[0] + 2.2, tab = mat('frame', 0x8a8d93);
    g.add(box(0.7, 0.04, 0.5, mat('table', 0xd9d5cc), tx, 0.78, tz));
    [[-0.3, -0.2], [0.3, -0.2], [-0.3, 0.2], [0.3, 0.2]].forEach(function (q) { g.add(box(0.04, 0.76, 0.04, tab, tx + q[0], 0.38, tz + q[1])); });
    var b1 = part(blankGeo(), rawM); b1.position.set(tx - 0.12, 0.8, tz + 0.02); g.add(b1);
    var g1 = part(gearGeo(), mat('hero', 0x29518a), true, LINEAI); g1.position.set(tx + 0.1, 0.8, tz - 0.02); g1.rotation.y = 0.2; g.add(g1);
    this.blankI = new THREE.InstancedMesh(blankGeo(), rawM, this.cells.length * SLOTS);
    var nPer = 46, span = COLS.length * CELLX + 4;
    this.span = span; this.x0 = COLS[0] * CELLX - 3; this.nPer = nPer;
    this.finI = new THREE.InstancedMesh(gearGeo(), finM, nPer * ROWS.length);
    g.add(this.blankI, this.finI);
    this.k = 0; this.hero = 0; this.moved = true;
  },
  enter: function (id, k, now) { D.root.fog = this.fog; var sh = document.getElementById('sheet'); if (sh) sh.classList.add('plain'); },
  exit: function () { D.root.fog = null; var sh = document.getElementById('sheet'); if (sh) sh.classList.remove('plain'); },
  step: function (id, k, now, fresh) {
    var wide = id !== 's-tejido' || k >= 1;
    if (!wide) {
      /* start on the gear itself, then glide back to the cell that made it */
      if (D.STATIC) D.view({ pos: CELLV.pos, tgt: CELLV.tgt, drift: 0 }, 0);
      else { D.view({ pos: HERO.pos, tgt: HERO.tgt, drift: 0.02 }, fresh ? 0 : 1.2); this.hero = now; this.moved = false; }
    } else {
      this.moved = true;
      if (id === 's-tejido') D.view({ pos: [11, 15, 25], tgt: [-9, 0.2, -2], drift: 0.25 }, fresh ? 0 : 7);
      else D.view({ pos: [6, 13, 24], tgt: [-13, 0.6, -3], drift: 0.25 }, fresh ? 0 : 2);
    }
  },
  update: function (t) {
    D.renderer.getDrawingBufferSize(RES.value); LW.value = 2.4 * RES.value.y / 1080;
    if (!this.moved && t - this.hero > 4) { this.moved = true; D.view({ pos: CELLV.pos, tgt: CELLV.tgt, drift: 0.08 }, 5); }
    var m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s1 = new THREE.Vector3(1, 1, 1), s0 = new THREE.Vector3(0, 0, 0), sm = new THREE.Vector3(), v = new THREE.Vector3();
    var self = this, sp = 0.32;
    this.cells.forEach(function (c, ci) {
      var tc = t + c.phase, P = pose(tc), ph = ((tc % CYCLE) + CYCLE) % CYCLE;
      c.R.reach(P.p, P.grip);
      c.R.held.visible = P.grip === 1;
      c.M.door.position.z = (ph > 3.4 && ph < 7.2) ? -0.64 : 0;
      c.M.blank.visible = ph >= 5.9 || ph < 0.5;
      /* the infeed: slot 0 is the pick point; the front blank leaves with the robot at 1.8 s and the queue
         indexes one pitch while the robot is away (2.8 to 8.4 s); a new blank appears at the far end */
      var m = u.ease(u.clamp((ph - 2.8) / 5.6, 0, 1)), moving = ph >= 2.8 && ph < 8.4;
      for (var j = 0; j < SLOTS; j++) {
        var x, sc = s1;
        if (moving) { x = PICK[0] + (j + 1 - m) * PITCH; if (j === SLOTS - 1) sc = sm.set(m, m, m); }
        else { x = PICK[0] + j * PITCH; if (j === 0 && ph >= 1.8 && ph < 2.8) sc = s0; }
        m4.compose(v.set(c.x + x, 0.82, c.z + PICK[2]), q, sc);
        self.blankI.setMatrixAt(ci * SLOTS + j, m4);
      }
    });
    ROWS.forEach(function (rz, ri) {
      for (var i = 0; i < self.nPer; i++) {
        var x2 = self.x0 + self.span - ((i * (self.span / self.nPer) + t * sp * 0.8) % self.span);
        m4.compose(v.set(x2, 0.82, rz * CELLZ - 1.55), q, s1); self.finI.setMatrixAt(ri * self.nPer + i, m4);
      }
    });
    this.blankI.instanceMatrix.needsUpdate = true; this.finI.instanceMatrix.needsUpdate = true;
  }
});
})();
