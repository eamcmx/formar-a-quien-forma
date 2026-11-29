/* weave.js: the loom. Threads as lit tubes that glow in their own colour, a woven cloth whose rows are
   shuttled in one by one, point fields (one point = a number of people), and bars made of thread skeins. */
(function () {
'use strict';
var D = window.D, u = D.u;
var W = D.W = {};

/* ---------- thread material: soft cylinder light + its own glow + a thin rim; vertex colours ---------- */
var VS = [
  'attribute vec3 color;varying vec3 vC;varying vec3 vN;varying vec3 vV;',
  'void main(){vC=color;vec4 mv=modelViewMatrix*vec4(position,1.0);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}'
].join('\n');
var FS = [
  'uniform float uGlow,uOp,uDim;uniform vec3 uTint;varying vec3 vC;varying vec3 vN;varying vec3 vV;',
  'void main(){vec3 n=normalize(vN);vec3 L=normalize(vec3(-.35,.55,.75));float d=max(dot(n,L),0.0);',
  'float f=clamp(1.0-abs(dot(n,normalize(vV))),0.0,1.0);f=f*f*f;',
  'vec3 base=mix(vC,uTint,step(0.001,length(uTint)));',
  /* paper: matte, no glow; a darker contour where the surface turns away (a drawn edge) */
  'vec3 c=base*(0.62+0.38*d)*(1.0-0.45*f)+base*uGlow*0.0;',
  'c=mix(vec3(0.953,0.937,0.902),c,uDim);gl_FragColor=vec4(c,uOp);}'
].join('\n');
W.threadMat = function (glow, op) {
  return new THREE.ShaderMaterial({
    uniforms: { uGlow: { value: glow == null ? 0.55 : glow }, uOp: { value: op == null ? 1 : op }, uDim: { value: 1 }, uTint: { value: new THREE.Vector3(0, 0, 0) } },
    vertexShader: VS, fragmentShader: FS, transparent: op != null && op < 1, depthWrite: true
  });
};
W.setOp = function (m, op) {
  m.uniforms.uOp.value = op;
  var tr = op < 0.999; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }
  m.depthWrite = op > 0.5;
};

/* colour every vertex of a tube by a function of its position along the tube (0..1) */
W.colourTube = function (geo, fn) {
  var n = geo.attributes.position.count, cols = new Float32Array(n * 3);
  var segs = geo.parameters.tubularSegments, rad = geo.parameters.radialSegments;
  for (var j = 0; j <= segs; j++) {
    var c = fn(j / segs);
    for (var i = 0; i <= rad; i++) { var k = (j * (rad + 1) + i) * 3; cols[k] = c.r; cols[k + 1] = c.g; cols[k + 2] = c.b; }
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
};

/* ---------- the loom ----------
   K warp threads (vertical) and M weft rows (horizontal) interlaced in plain weave.
   pattern(col,row) returns a THREE.Color for the weft between warp col and col+1 on that row (or null = base). */
W.loom = function (o) {
  o = o || {};
  var K = o.K || 44, M = o.M || 30, Wd = o.W || 22, Hd = o.H || 15, A = o.A || 0.11, r = o.r || 0.085, rw = o.rw || 0.075;
  var dx = Wd / K, dy = Hd / M, x0 = -Wd / 2 + dx / 2, y0 = -Hd / 2 + dy / 2;
  var g = new THREE.Group(), warps = [], wefts = [];
  var warpCol = o.warpCol || D.C.anil, baseCol = o.baseCol || D.C.dim;
  var ext = o.ext == null ? 1.2 : o.ext;
  for (var i = 0; i < K; i++) {
    var pts = [], x = x0 + i * dx;
    for (var s = -2; s <= M * 2 + 2; s++) {
      var y = y0 + (s / 2) * dy;
      pts.push(new THREE.Vector3(x, y, A * Math.cos(Math.PI * (y - y0) / dy + Math.PI * i)));
    }
    pts[0].y -= ext; pts[pts.length - 1].y += ext;
    var geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), M * 4 + 8, r, 6, false);
    var wc = typeof warpCol === 'function' ? warpCol(i) : warpCol;
    W.colourTube(geo, function () { return wc; });
    var m = new THREE.Mesh(geo, W.threadMat(o.warpGlow == null ? 0.18 : o.warpGlow));
    m.userData.i = i; g.add(m); warps.push(m);
  }
  for (var j = 0; j < M; j++) {
    var pts2 = [], y2 = y0 + j * dy;
    for (var s2 = -2; s2 <= K * 2 + 2; s2++) {
      var x2 = x0 + (s2 / 2) * dx;
      pts2.push(new THREE.Vector3(x2, y2, -A * Math.cos(Math.PI * (x2 - x0) / dx + Math.PI * j)));
    }
    var segs = K * 4 + 8;
    var geo2 = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts2), segs, rw, 6, false);
    (function (row) {
      W.colourTube(geo2, function (t) {
        var x = -Wd / 2 - dx - 0.0 + t * (Wd + 2 * dx);
        var col = Math.floor((x + Wd / 2) / dx);
        var c = (col >= 0 && col < K && o.pattern) ? o.pattern(col, row) : null;
        return c || baseCol;
      });
    })(j);
    var m2 = new THREE.Mesh(geo2, W.threadMat(o.weftGlow == null ? 0.6 : o.weftGlow));
    m2.userData.j = j; m2.userData.n = geo2.index.count; m2.userData.seg = segs; m2.userData.rad = 6;
    g.add(m2); wefts.push(m2);
  }
  /* the shuttle: a bright bead at the leading end of the row being woven */
  var bead = new THREE.Mesh(new THREE.SphereGeometry(rw * 2.6, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff3dc }));
  bead.visible = false; g.add(bead);
  var L = { g: g, warps: warps, wefts: wefts, K: K, M: M, W: Wd, H: Hd, dx: dx, dy: dy, x0: x0, y0: y0, bead: bead, rows: M };
  /* show p rows (fractional): rows below floor(p) whole, the next one partly, alternating direction like a shuttle */
  L.weave = function (p) {
    p = u.clamp(p, 0, M);
    var full = Math.floor(p), frac = p - full;
    bead.visible = false;
    for (var j = 0; j < M; j++) {
      var m = wefts[j], seg = m.userData.seg, per = m.userData.rad * 6;
      if (j < full) { m.visible = true; m.geometry.setDrawRange(0, Infinity); }
      else if (j === full && frac > 0) {
        m.visible = true;
        var n = Math.max(1, Math.round(frac * seg));
        if (j % 2 === 0) m.geometry.setDrawRange(0, n * per);
        else m.geometry.setDrawRange((seg - n) * per, n * per);
        var tt = j % 2 === 0 ? n / seg : 1 - n / seg;
        var pt = m.geometry.parameters.path.getPointAt(u.clamp(tt, 0, 1));
        bead.position.copy(pt); bead.visible = frac < 0.999;
      } else { m.visible = false; }
    }
  };
  L.weave(M);
  return L;
};

/* ---------- point field: n soft round points that move from one layout to another ---------- */
var PVS = [
  'attribute vec3 aFrom;attribute vec3 aTo;attribute vec3 aCol;attribute float aSize;attribute float aSeed;',
  'uniform float uMix,uT,uPx,uLit,uLitN;varying vec3 vC;varying float vA;',
  'void main(){float k=clamp(uMix*1.25-aSeed*0.25,0.0,1.0);k=k*k*(3.0-2.0*k);',
  'vec3 p=mix(aFrom,aTo,k);p.y+=sin(uT*0.7+aSeed*40.0)*0.03*(1.0-k*0.7);',
  'vec4 mv=modelViewMatrix*vec4(p,1.0);gl_Position=projectionMatrix*mv;',
  'float lit=step(aSeed,uLit);',
  'vC=mix(mix(aCol,vec3(0.953,0.937,0.902),0.78),aCol,max(lit,uLitN));vA=1.0;',
  'gl_PointSize=aSize*uPx/(-mv.z)*(0.85+0.4*max(lit,uLitN));}'
].join('\n');
var PFS = 'varying vec3 vC;varying float vA;uniform float uOp;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.38,d);if(a<.02)discard;gl_FragColor=vec4(vC,a*uOp);}';
W.points = function (n) {
  var geo = new THREE.BufferGeometry();
  var A = function (k) { return new THREE.BufferAttribute(new Float32Array(n * k), k); };
  geo.setAttribute('position', A(3)); geo.setAttribute('aFrom', A(3)); geo.setAttribute('aTo', A(3));
  geo.setAttribute('aCol', A(3)); geo.setAttribute('aSize', A(1)); geo.setAttribute('aSeed', A(1));
  var mat = new THREE.ShaderMaterial({
    uniforms: { uMix: { value: 0 }, uT: D.uT, uPx: D.uPx, uOp: { value: 1 }, uLit: { value: 1.01 }, uLitN: { value: 1 } },
    vertexShader: PVS, fragmentShader: PFS, transparent: true, depthWrite: false, blending: THREE.NormalBlending
  });
  var pts = new THREE.Points(geo, mat); pts.frustumCulled = false;
  var seeds = geo.attributes.aSeed.array; for (var i = 0; i < n; i++) seeds[i] = Math.random();
  return { pts: pts, geo: geo, mat: mat, n: n, u: mat.uniforms };
};

/* ---------- bars: solid columns drawn with their edges (the paper look). The names skein and hbar stay so the
   scenes keep working; each group holds one mesh, and the mesh carries its edge lines as a child. ---------- */
var EDGEM = new THREE.LineBasicMaterial({ color: 0x1f232b, transparent: true, opacity: 0.55 });
function barMesh(col, alongX) {
  var geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(alongX ? 0.5 : 0, alongX ? 0 : 0.5, 0);
  var n = geo.attributes.position.count, cols = new Float32Array(n * 3);
  for (var i = 0; i < n; i++) { cols[i * 3] = col.r; cols[i * 3 + 1] = col.g; cols[i * 3 + 2] = col.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  var m = new THREE.Mesh(geo, W.threadMat(0));
  m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), EDGEM));
  return m;
}
W.skein = function (col, opts) {
  opts = opts || {};
  var R = opts.R || 0.32, g = new THREE.Group(), m = barMesh(col, false);
  m.scale.set(2 * R * 0.9, 1, 2 * R * 0.9); g.add(m);
  var S = { g: g, list: [m], h: 0 };
  S.set = function (h) { S.h = h; g.scale.set(1, Math.max(Math.abs(h), 1e-4), 1); g.rotation.x = h < 0 ? Math.PI : 0; g.visible = Math.abs(h) > 1e-3; };
  S.set(0);
  return S;
};
W.hbar = function (col, opts) {
  opts = opts || {};
  var R = opts.R || 0.17, g = new THREE.Group(), m = barMesh(col, true);
  m.scale.set(1, 2 * R * 0.9, 2 * R * 0.9); g.add(m);
  var S = { g: g, len: 0 };
  S.set = function (len) { S.len = len; g.scale.set(Math.max(len, 1e-4), 1, 1); g.visible = len > 1e-3; };
  S.dim = function (k) { m.material.uniforms.uDim.value = k; };
  S.set(0);
  return S;
};

/* ---------- a glowing bead ---------- */
W.bead = function (col, r, glow) {
  var geo = new THREE.SphereGeometry(r || 0.12, 20, 14), n = geo.attributes.position.count, cols = new Float32Array(n * 3);
  for (var i = 0; i < n; i++) { cols[i * 3] = col.r; cols[i * 3 + 1] = col.g; cols[i * 3 + 2] = col.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return new THREE.Mesh(geo, W.threadMat(glow == null ? 0.8 : glow));
};

/* ---------- a curved thread between two points, rebuilt on demand ---------- */
W.arc = function (a, b, col, r, bend, glow) {
  var A = u.V3(a), B = u.V3(b), M = A.clone().lerp(B, 0.5); M.y += bend || 0; M.z += Math.abs(bend || 0) * 0.5;
  var geo = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(A, M, B), 40, r || 0.03, 6, false);
  W.colourTube(geo, function () { return col; });
  return new THREE.Mesh(geo, W.threadMat(glow == null ? 0.6 : glow));
};

/* ---------- a straight glowing line (for axes, baselines, links) ---------- */
W.rod = function (a, b, col, r, glow) {
  var curve = new THREE.LineCurve3(u.V3(a), u.V3(b));
  var geo = new THREE.TubeGeometry(curve, 1, r || 0.02, 6, false);
  W.colourTube(geo, function () { return col; });
  return new THREE.Mesh(geo, W.threadMat(glow == null ? 0.4 : glow));
};
})();
