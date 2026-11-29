/* bricks.js: toy building bricks, generic (no brand marks). One geometry per footprint, drawn as an instanced mesh;
   each brick travels from where it starts (a heap, or a drop from above) to its place on its own schedule.
   Unit: one stud pitch = 1; a brick is 1.2 tall; studs sit on top. Paper theme: matte plastic, no glow. */
(function () {
'use strict';
var D = window.D, u = D.u;
var B = D.B = {};
var P = 1, H = 1.2, GAP = 0.05, SR = 0.3, SH = 0.2;
B.H = H;

function merge(geos) {
  var parts = geos.map(function (g) { return g.index ? g.toNonIndexed() : g; });
  var n = 0; parts.forEach(function (g) { n += g.attributes.position.count; });
  var pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), o = 0;
  parts.forEach(function (g) {
    pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count;
  });
  var m = new THREE.BufferGeometry();
  m.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  m.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return m;
}
var cache = {};
/* a brick sx studs along x and sz studs along z, origin at the centre of its bottom face */
B.geo = function (sx, sz, h, seg) {
  h = h || H; seg = seg || 14;
  var key = sx + 'x' + sz + 'x' + h + 'x' + seg;
  if (cache[key]) return cache[key];
  var parts = [], box = new THREE.BoxGeometry(sx * P - GAP, h - GAP, sz * P - GAP);
  box.translate(0, h / 2, 0); parts.push(box);
  for (var i = 0; i < sx; i++) for (var j = 0; j < sz; j++) {
    var s = new THREE.CylinderGeometry(SR, SR, SH, seg, 1);
    s.translate((i - (sx - 1) / 2) * P, h - GAP / 2 + SH / 2, (j - (sz - 1) / 2) * P);
    parts.push(s);
  }
  return (cache[key] = merge(parts));
};

/* matte plastic; the paper theme has no glow pass, so no emission */
B.mat = function (o) {
  o = o || {};
  return new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: o.rough == null ? 0.55 : o.rough, metalness: 0,
    transparent: !!o.fade, opacity: 1 });
};

function easeOut3(p) { return 1 - Math.pow(1 - p, 3); }
function easeIO(p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }

/* a set of n bricks of one footprint.
   F.place(i, to, colour, delay, from, yaw, yaw0): to = [x,y,z] in the group's frame; from = [x,y,z] or null (drop
   from above); yaw = turn about the vertical at its place (0 or PI/2 for a laid brick), yaw0 = the turn it starts with.
   F.update(e): e = seconds since the move started (Infinity = all in place, -Infinity = all at the start). */
B.field = function (o) {
  var n = o.n, mesh = new THREE.InstancedMesh(B.geo(o.sx || 1, o.sz || 1, o.h, o.seg), o.mat || B.mat(o), n);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  var F = { mesh: mesh, n: n, to: new Float32Array(n * 3), from: new Float32Array(n * 3), drop: new Uint8Array(n),
    yaw: new Float32Array(n), yaw0: new Float32Array(n), delay: new Float32Array(n), dur: o.dur || 0.6,
    height: o.dropH || 6, lift: o.lift || 0, glide: !!o.glide, bright: o.bright == null ? 0.8 : o.bright,
    hideStart: o.hideStart !== false };
  var m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s1 = new THREE.Vector3(1, 1, 1), s0 = new THREE.Vector3(0, 0, 0), v = new THREE.Vector3();
  var up = new THREE.Vector3(0, 1, 0), colour = new THREE.Color();
  F.place = function (i, to, c, delay, from, yaw, yaw0) {
    F.to[i * 3] = to[0]; F.to[i * 3 + 1] = to[1]; F.to[i * 3 + 2] = to[2];
    if (from) { F.from[i * 3] = from[0]; F.from[i * 3 + 1] = from[1]; F.from[i * 3 + 2] = from[2]; F.drop[i] = 0; }
    else { F.from[i * 3] = to[0]; F.from[i * 3 + 1] = to[1] + F.height; F.from[i * 3 + 2] = to[2]; F.drop[i] = 1; }
    F.yaw[i] = yaw || 0; F.yaw0[i] = yaw0 == null ? F.yaw[i] : yaw0;
    F.delay[i] = delay || 0;
    mesh.setColorAt(i, colour.copy(c).multiplyScalar(F.bright));
  };
  F.colour = function (i, c) { mesh.setColorAt(i, colour.copy(c).multiplyScalar(F.bright)); mesh.instanceColor.needsUpdate = true; };
  F.last = null;
  F.update = function (e) {
    if (e === F.last) return;
    F.last = e;
    for (var i = 0; i < n; i++) {
      var p = e === Infinity ? 1 : e === -Infinity ? 0 : u.clamp((e - F.delay[i]) / F.dur, 0, 1);
      if (F.drop[i] && F.hideStart && p <= 0) { m4.compose(v.set(0, -999, 0), q, s0); mesh.setMatrixAt(i, m4); continue; }
      var k = F.glide ? easeIO(p) : easeOut3(p), j = i * 3;
      v.set(F.from[j] + (F.to[j] - F.from[j]) * k,
            F.from[j + 1] + (F.to[j + 1] - F.from[j + 1]) * k + (F.drop[i] ? 0 : Math.sin(Math.PI * p) * F.lift),
            F.from[j + 2] + (F.to[j + 2] - F.from[j + 2]) * k);
      q.setFromAxisAngle(up, F.yaw0[i] + (F.yaw[i] - F.yaw0[i]) * k);
      m4.compose(v, q, s1); mesh.setMatrixAt(i, m4);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  F.done = function () { if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; F.update(Infinity); };
  return F;
};

/* a flat base plate nx x nz studs (studs on top), top surface at y = 0 */
B.plate = function (nx, nz, col) {
  var g = new THREE.Group();
  var f = B.field({ n: 1, sx: nx, sz: nz, h: H / 3, seg: 10, rough: 0.7 });
  f.place(0, [0, -H / 3, 0], col); f.done();
  g.add(f.mesh);
  return g;
};

/* ---------- the tower: a podium laid by hand (graphite), and a ring tower on top of it (blue, with AI) ----------
   Podium: 8 x 8 studs, solid, 2x4 bricks, each course turned 90 degrees against the one below.
   Tower: a 6 x 6 ring with a 2 x 2 core, four 2x4 bricks per course in a pinwheel that mirrors every course,
   so each brick bridges a joint of the course below. Returns bricks in laying order, course by course. */
B.tower = function (o) {
  o = o || {};
  var nBase = o.base == null ? 3 : o.base, nTop = o.top == null ? 12 : o.top, out = [], c, i;
  for (c = 0; c < nBase; c++) {
    for (i = 0; i < 8; i++) {
      var a = (i % 2) * 4 - 2, b = Math.floor(i / 2) * 2 - 3;          /* x centre -2 | 2, z centre -3 .. 3 */
      out.push(c % 2 ? { x: b, z: a, yaw: Math.PI / 2, y: c * H, base: true, course: c }
                     : { x: a, z: b, yaw: 0, y: c * H, base: true, course: c });
    }
  }
  /* pinwheel: 2x4 along x when yaw = 0, along z when yaw = PI/2 */
  var PW = [[-1, -2, 0], [2, -1, 1], [1, 2, 0], [-2, 1, 1]];
  for (c = 0; c < nTop; c++) {
    for (i = 0; i < 4; i++) {
      var p = PW[i], m = c % 2 ? -1 : 1;
      out.push({ x: p[0] * m, z: p[1], yaw: p[2] ? Math.PI / 2 : 0, y: (nBase + c) * H, base: false, course: nBase + c });
    }
  }
  return out;
};
})();
