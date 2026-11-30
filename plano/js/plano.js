/* plano.js: scenes for the slides redrawn as engineering drawings on the blueprint sheet (tools/dibujos_plano*.py).
   Loaded after mano.js, so drawn elements are looked up when a slide is shown, never cached before the hand tracing
   replaces them.
   - 'butacas': slides 2 and 21, the room in plan view. Slide 2 marks 60 seats on click 1; slide 21 marks 77 as soon
     as it opens. About 45 seats a second, in the seats' own shuffled order (data-i).
   - 'charola': slide 11, the tray of 91 essays. On click 1 the 56 flagged on average (61 %) get a red cross one by
     one, then up to 89 (97 %) get a yellow one, in the essays' shuffled order (data-r).
   - 'palomita' and 'consultor' keep their scene (the late answer on slide 8, the C key on slide 26) but draw nothing
     in 3D: their drawing is the SVG on the slide, and the clicks are read by CSS from the section's data-k. */
(function () {
'use strict';
var D = window.D;
var FLAT = { pos: [0, 0, 30], tgt: [0, 0, 0], drift: 0 };

function bySorted(sec, sel, key) {
  return Array.prototype.slice.call(sec.querySelectorAll(sel)).sort(function (a, b) { return +a.dataset[key] - +b.dataset[key]; });
}

D.scene('butacas', {
  build: function () { this.target = 0; this.t0 = 0; this.seats = null; },
  step: function (id, k, now, fresh) {
    D.view(FLAT, 0);
    var sec = document.getElementById(id);
    this.seats = bySorted(sec, '.seat', 'i');
    var target = id === 's-reglas' ? 77 : (k >= 1 ? 60 : 0);
    if (fresh) this.seats.forEach(function (s) { s.classList.remove('on'); });
    if (target !== this.target || fresh) { this.target = target; this.t0 = now; }
    /* slide 21 opens with its seats marked; while the room is still being drawn, wait for it */
    if (fresh && id === 's-reglas' && D.trazo && D.trazo.busy()) this.t0 = now + 1.5;
  },
  update: function (t) {
    if (!this.seats) return;
    var n = D.STATIC ? this.target : Math.min(this.target, Math.floor((t - this.t0) * 45));
    for (var i = 0; i < this.seats.length; i++) {
      var on = i < n;
      if (this.seats[i].classList.contains('on') !== on) this.seats[i].classList.toggle('on', on);
    }
  }
});

D.scene('charola', {
  build: function () { this.k = 0; this.t1 = 0; this.ess = null; },
  step: function (id, k, now, fresh) {
    D.view(FLAT, 0);
    this.ess = bySorted(document.getElementById(id), '.ess', 'r');
    this.k = k; this.t1 = now;
    if (fresh || k === 0) this.ess.forEach(function (e) { e.classList.remove('x1', 'x2'); });
  },
  update: function (t) {
    if (!this.ess) return;
    var k = this.k, dt = D.STATIC ? 99 : t - this.t1;
    for (var r = 0; r < this.ess.length; r++) {
      var x1 = k >= 1 && r < 56 && dt > r * 0.035, x2 = k >= 1 && r >= 56 && r < 89 && dt > 2.2 + (r - 56) * 0.03, e = this.ess[r];
      if (e.classList.contains('x1') !== x1) e.classList.toggle('x1', x1);
      if (e.classList.contains('x2') !== x2) e.classList.toggle('x2', x2);
    }
  }
});

/* 'placa': slide 5. Before the click, 2,900 rings drift over a blank plate drawn in 3D line work; on the click they fly in a
   diagonal wave and land flat in the plate's 58 x 50 grid, one ring per institution (all 2,900 at rest, always). The plate
   carries its dimensions in 3D, and turns slowly, as the master version's disc did. */
var PL = { W: 6.6, D: 5.7, T: 0.16, cols: 58, rows: 50, p: 0.105, fly: 0.95, wave: 2.3 };
D.scene('placa', {
  build: function (g) {
    var B = D.BP, self = this; if (!B) return;
    this.B = B; this.k = 0; this.t1 = 0; this.settled = false;
    var root = new THREE.Group(); root.position.set(0, 0, 0); g.add(root); this.root = root;
    root.add(B.box(PL.W, PL.T, PL.D, B.mat('placa', 0x132a4b), 0, -PL.T / 2, 0));
    /* 3D dimensions: the grid's width along the front edge, its depth along the right edge */
    var gw = (PL.cols - 1) * PL.p, gd = (PL.rows - 1) * PL.p, ez = PL.D / 2 + 0.55, ex = PL.W / 2 + 0.55;
    var L = [];
    /* width: extension lines from the outer holes to the dimension line, the line, two arrowheads */
    L.push([-gw / 2, 0, gd / 2], [-gw / 2, 0, ez + 0.15], [gw / 2, 0, gd / 2], [gw / 2, 0, ez + 0.15], [-gw / 2, 0, ez], [gw / 2, 0, ez]);
    L.push([-gw / 2, 0, ez], [-gw / 2 + 0.22, 0, ez - 0.07], [-gw / 2, 0, ez], [-gw / 2 + 0.22, 0, ez + 0.07], [gw / 2, 0, ez], [gw / 2 - 0.22, 0, ez - 0.07], [gw / 2, 0, ez], [gw / 2 - 0.22, 0, ez + 0.07]);
    /* depth */
    L.push([gw / 2, 0, -gd / 2], [ex + 0.15, 0, -gd / 2], [gw / 2, 0, gd / 2], [ex + 0.15, 0, gd / 2], [ex, 0, -gd / 2], [ex, 0, gd / 2]);
    L.push([ex, 0, -gd / 2], [ex - 0.07, 0, -gd / 2 + 0.22], [ex, 0, -gd / 2], [ex + 0.07, 0, -gd / 2 + 0.22], [ex, 0, gd / 2], [ex - 0.07, 0, gd / 2 - 0.22], [ex, 0, gd / 2], [ex + 0.07, 0, gd / 2 - 0.22]);
    var dimG = new THREE.BufferGeometry().setFromPoints(L.map(function (q) { return new THREE.Vector3(q[0], 0.003, q[2]); }));
    this.dims = new THREE.Mesh(B.fat(dimG, 1, true), B.LINEAI); this.dims.visible = false; root.add(this.dims);
    this.l58 = D.label('<div class="dimn" style="color:#eec46a;font-family:var(--mono);font-size:30px">58</div>', 'b', function () { var v = new THREE.Vector3(0, 0.05, ez + 0.1); return self.root.localToWorld(v); }, 'placa');
    this.l50 = D.label('<div class="dimn" style="color:#eec46a;font-family:var(--mono);font-size:30px;width:auto">50</div>', 'l', function () { var v = new THREE.Vector3(ex + 0.25, 0.05, 0); return self.root.localToWorld(v); }, 'placa');
    /* the 2,900 rings */
    var n = PL.cols * PL.rows, ring = new THREE.RingGeometry(0.029, 0.043, 16); ring.rotateX(-Math.PI / 2);
    this.rings = new THREE.InstancedMesh(ring, new THREE.MeshBasicMaterial({ color: 0xf1f4f8, side: THREE.DoubleSide, transparent: true, opacity: 0.95 }), n);
    this.rings.frustumCulled = false; root.add(this.rings);
    var rnd = window.LM ? LM.rng(2900) : Math.random;
    this.P = [];
    for (var r = 0; r < PL.rows; r++) for (var c = 0; c < PL.cols; c++) {
      var to = new THREE.Vector3(-gw / 2 + c * PL.p, 0.004, -gd / 2 + r * PL.p);
      var from = new THREE.Vector3(-4 + rnd() * 9, 0.6 + rnd() * 2.6, -4.2 + rnd() * 8.4);   /* loose, over the plate, clear of the title */
      var delay = ((c / (PL.cols - 1)) * 0.55 + (r / (PL.rows - 1)) * 0.45) * PL.wave + rnd() * 0.12;
      this.P.push({ to: to, from: from, d: delay, a: rnd() * 6.28, b: rnd() * 6.28, s: rnd() * 6.28 });
    }
    this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.v = new THREE.Vector3(); this.one = new THREE.Vector3(1, 1, 1);
  },
  step: function (id, k, now, fresh) {
    if (!this.B) return;
    if (k !== this.k || fresh) { this.k = k; this.t1 = now; this.settled = false; }
    var on = k >= 1;
    this.dims.visible = on; this.l58.show = this.l50.show = on;
    /* views found by projecting the plate and its dimensions: right half of the slide, clear of the figures and the caption */
    D.view(on ? { pos: [8, 12, 15.5], tgt: [-6, -3, 0], drift: 0.2 } : { pos: [4, 14, 17], tgt: [-6, -2, 0], drift: 0.3 }, fresh ? 0 : 2.4);
  },
  update: function (t) {
    if (!this.B) return;
    this.B.frame();
    var on = this.k >= 1, dt = D.STATIC ? 99 : t - this.t1, self = this, m4 = this.m4, q = this.q, e = this.e, v = this.v;
    this.root.rotation.y = D.STATIC ? 0 : Math.sin(t * 0.12) * 0.09;
    if (this.settled) return;
    var all = true;
    this.P.forEach(function (P, i) {
      var k = on ? Math.min(1, Math.max(0, (dt - P.d) / PL.fly)) : 0;
      if (k < 1) all = false;
      var s = k * k * (3 - 2 * k), w = 1 - s;
      v.set(P.from.x + Math.sin(t * 0.31 + P.s) * 0.25 * w, P.from.y + Math.sin(t * 0.43 + P.s * 1.7) * 0.18 * w, P.from.z + Math.cos(t * 0.27 + P.s) * 0.25 * w);
      v.lerp(P.to, s); v.y += Math.sin(s * Math.PI) * 1.1;
      e.set(P.a * w + t * 0.6 * w, P.b * w, P.a * 0.5 * w); q.setFromEuler(e);
      m4.compose(v, q, self.one); self.rings.setMatrixAt(i, m4);
    });
    this.rings.instanceMatrix.needsUpdate = true;
    if (on && all) this.settled = true;
  }
});

/* 'escalones': slide 22, the UNESCO framework as a stepped block in 3D line work: five dimensions across, three levels
   stepping back. Click 1: the first level rises, block by block; click 2: the other two; click 3: «aquí estamos», the first
   level is marked in yellow pencil and the upper ones step back. */
var DIMS22 = ['Enfoque centrado en el ser humano', 'Ética de la IA', 'Fundamentos y aplicaciones de la IA', 'Pedagogía de la IA', 'IA para el desarrollo profesional'];
var LV22 = ['1 · Adquirir', '2 · Profundizar', '3 · Crear'];
var ES = { W: 1.52, gap: 0.07, H: 0.46, Dl: 1.05 };
D.scene('escalones', {
  build: function (g) {
    var B = D.BP, self = this; if (!B) return;
    this.B = B; this.k = 0; this.t = [0, 0, 0];
    var root = new THREE.Group(); g.add(root); this.root = root;
    this.dim = B.lineMat(0xf1f4f8, 0.3);
    this.base = B.mat('esc', 0x132a4b); this.ai = B.mat('escAI', 0x43391d);
    var x0 = -2 * (ES.W + ES.gap);
    this.blocks = [];
    for (var lv = 0; lv < 3; lv++) for (var d = 0; d < 5; d++) {
      var depth = (3 - lv) * ES.Dl, pivot = new THREE.Group();
      pivot.position.set(x0 + d * (ES.W + ES.gap), lv * ES.H, -lv * ES.Dl / 2); root.add(pivot);
      var p = B.box(ES.W, ES.H, depth, this.base, 0, ES.H / 2, 0); pivot.add(p);
      pivot.scale.y = 0.001; pivot.visible = false;
      this.blocks.push({ lv: lv, d: d, pivot: pivot, part: p });
    }
    /* the footprint on the floor, there from the start */
    var fw = 5 * ES.W + 4 * ES.gap, fd = 3 * ES.Dl, fz = 0, P = [[-fw / 2, fz - fd / 2], [fw / 2, fz - fd / 2], [fw / 2, fz + fd / 2], [-fw / 2, fz + fd / 2]], seg = [];
    for (var i = 0; i < 4; i++) { var a = P[i], b = P[(i + 1) % 4]; seg.push(new THREE.Vector3(a[0], 0, a[1]), new THREE.Vector3(b[0], 0, b[1])); }
    root.add(new THREE.Mesh(B.fat(new THREE.BufferGeometry().setFromPoints(seg), 1, true), this.dim));
    this.labs = DIMS22.map(function (n, d) {
      return D.label('<div class="dimn">' + n + '</div>', 't', function () { return self.root.localToWorld(new THREE.Vector3(x0 + d * (ES.W + ES.gap), -0.3, fd / 2 + 0.6)); }, 'escalones');
    });
    this.lv = LV22.map(function (n, lv) {
      return D.label('<div class="lvl">' + n + '</div>', 'l', function () { return self.root.localToWorld(new THREE.Vector3(fw / 2 + 0.35, lv * ES.H + ES.H / 2, (3 - lv) * ES.Dl / 2 - lv * ES.Dl / 2)); }, 'escalones');
    });
    this.here = D.label('<div class="here">Aquí estamos: <b>5.1</b> de 10</div>', 't', function () { return self.root.localToWorld(new THREE.Vector3(0, -1.1, fd / 2 + 1.05)); }, 'escalones');
  },
  step: function (id, k, now, fresh) {
    if (!this.B) return;
    var prev = fresh ? -1 : this.k; this.k = k;
    if (k >= 1 && prev < 1) this.t[0] = now;
    if (k >= 2 && prev < 2) this.t[1] = now;
    if (fresh || k < prev) { this.t[0] = this.t[1] = now - 99; }
    var self = this;
    this.labs.forEach(function (L) { L.show = k >= 1; });
    this.lv.forEach(function (L, lv) { L.show = lv === 0 ? k >= 1 : k >= 2; });
    this.here.show = k >= 3;
    this.blocks.forEach(function (b) {
      var mark = k >= 3 && b.lv === 0;
      b.part.children[0].material = mark ? self.ai : self.base;
      b.part.children[1].material = mark ? self.B.LINEAI : (k >= 3 ? self.dim : self.B.LINE);
    });
    /* views found by projecting the block and its labels: clear of the title and the source line */
    D.view(k >= 3 ? { pos: [0, 5.5, 13], tgt: [0.5, 0.2, 0], drift: 0.15 } : { pos: [2, 5.5, 12.5], tgt: [0.5, 0.2, 0], drift: 0.2 }, fresh ? 0 : 2.0);
  },
  update: function (t) {
    if (!this.B) return;
    this.B.frame();
    var k = this.k, self = this;
    this.root.rotation.y = D.STATIC ? 0 : Math.sin(t * 0.1) * 0.06;
    this.blocks.forEach(function (b) {
      var on = b.lv === 0 ? k >= 1 : k >= 2, t0 = b.lv === 0 ? self.t[0] : self.t[1] + (b.lv - 1) * 0.55;
      var s = !on ? 0 : D.STATIC ? 1 : Math.min(1, Math.max(0, (t - t0 - b.d * 0.12) / 0.6));
      s = s * s * (3 - 2 * s);
      b.pivot.visible = s > 0.002; b.pivot.scale.y = Math.max(0.001, s);
    });
  }
});

/* 'reductor': slide 24, the compound reverted reducer of slide 7 (i = 6: m 1.5 z 20/60, m 2 z 20/40, centre distance 60 mm)
   in 3D line work, 1 unit = 10 mm. Click 0: its parts float loose, a course taken on its own; click 1: they fade; click 2:
   they line up on their axes as an exploded view, slide home in assembly order (shafts, gears, bearings), the housing is
   built around the finished train, and the train turns with its real ratios (countershaft at 1/3, output at 1/6 of the input). */
function gearShape24(z, m, bore) {
  var s = new THREE.Shape(), rp = m * z / 2, rt = rp + m, rr = rp - 1.25 * m, pitch = 2 * Math.PI / z;
  for (var k = 0; k < z; k++) {
    var a = k * pitch;
    [[rr, -0.31], [rp, -0.25], [rt, -0.13], [rt, 0.13], [rp, 0.25], [rr, 0.31]].forEach(function (q, i) {
      var x = q[0] * Math.cos(a + q[1] * pitch), y = q[0] * Math.sin(a + q[1] * pitch);
      if (k === 0 && i === 0) s.moveTo(x, y); else s.lineTo(x, y);
    });
  }
  s.closePath();
  var h = new THREE.Path(); h.absarc(0, 0, bore, 0, Math.PI * 2, true); s.holes.push(h);
  return s;
}
D.scene('reductor', {
  build: function (g) {
    var B = D.BP, self = this; if (!B) return;
    this.B = B; this.k = 0; this.t1 = 0;
    var root = new THREE.Group(); g.add(root); this.root = root;
    this.fill = B.mat('gbx', 0x173159); this.fill.transparent = true;
    this.line = B.lineMat(0xf1f4f8, 0.92); this.lineAI = B.lineMat(0xeec46a, 0.95); this.lineH = B.lineMat(0xf1f4f8, 0.45);
    this.hull = B.HULL.clone(); this.hull.uniforms.res = B.HULL.uniforms.res; this.hull.uniforms.lw = B.HULL.uniforms.lw;
    function make(geo, lineMat, cyl) {
      var grp = new THREE.Group(); grp.add(new THREE.Mesh(geo, self.fill)); grp.add(new THREE.Mesh(B.fat(geo, 25), lineMat));
      if (cyl) grp.add(new THREE.Mesh(geo, self.hull));
      return grp;
    }
    function gear(z, m, face, lm) {
      var geo = new THREE.ExtrudeGeometry(gearShape24(z, m, 0.6), { depth: face, bevelEnabled: false, curveSegments: 10 });
      geo.rotateY(Math.PI / 2); geo.translate(-face / 2, 0, 0);
      return make(geo, lm || self.line);
    }
    function shaft(len, r) { var geo = new THREE.CylinderGeometry(r, r, len, 24); geo.rotateZ(Math.PI / 2); return make(geo, self.line, true); }
    function bearing() { var geo = new THREE.CylinderGeometry(1.05, 1.05, 0.8, 28); geo.rotateZ(Math.PI / 2); return make(geo, self.line, true); }
    var P = this.parts = [];
    /* each part: where it sits assembled (x on its axis, axis height y), how far out it waits in the exploded view (ex),
       where it floats loose, and its turn in the assembly order */
    function add(o, x, y, ex, loose, rot, order) {
      root.add(o);
      P.push({ o: o, x: x, y: y, ex: ex, lp: new THREE.Vector3(loose[0], loose[1], loose[2]), lr: new THREE.Euler(rot[0], rot[1], rot[2]), order: order });
    }
    this.g1 = gear(20, 0.15, 1.4, this.lineAI); this.g2 = gear(60, 0.15, 1.4); this.g3 = gear(20, 0.2, 1.8, this.lineAI); this.g4 = gear(40, 0.2, 1.8);
    this.sIn = shaft(9.2, 0.6); this.sOut = shaft(9.2, 0.6); this.sC = shaft(15.6, 0.6);
    /* loose layout: spread over the right half, each gear turned to show its face, nothing overlapping */
    add(this.sC, 0, 6, 0, [-1.5, -3.5, 2], [0, 0.2, 0.15], 0);
    add(this.sIn, -4.85, 0, -6, [-7.5, -0.5, 2], [0.1, -0.3, -0.2], 0);
    add(this.sOut, 4.85, 0, 6, [6.5, -4.5, 1], [0, 0.25, 0.1], 0);
    var BL = [[-1.5, 2.5, 2], [2.0, 3.0, -2], [10.5, 6.5, 0], [-10, 3.5, 1], [11, -2, 2]], BR = [[0.3, 1.2, 0], [0.2, 1.0, 0.3], [0.4, 1.3, 0], [0, 1.1, 0.2], [0.3, 0.9, 0]];
    [[-7.1, 0], [-7.1, 6], [7.1, 0], [7.1, 6], [0, 0]].forEach(function (b, i) {
      add(bearing(), b[0], b[1], b[0] < -1 ? -6.5 : b[0] > 1 ? 6.5 : 0, BL[i], BR[i], 2);
    });
    /* in the exploded view each gear waits on its shaft, inboard of its bearing, so nothing passes through anything */
    add(this.g2, -4, 6, -6, [-6.5, 6.5, 0], [0.3, 1.25, 0.2], 1);
    add(this.g1, -4, 0, -5, [0.5, 9.5, 1], [0.4, 1.4, 0.3], 1);
    add(this.g3, 4, 6, 6, [8.5, 1.0, 1], [0.1, 0.95, 0.4], 1);
    add(this.g4, 4, 0, 5, [4.5, 7.5, -1], [-0.2, 1.1, -0.15], 1);
    /* housing: end walls and base, outline only (a cutaway, so the train shows); built around the finished train,
       the base first, then the two walls rising from it */
    var walls = new THREE.Group(); this.ends = [];
    [-7.6, 7.6].forEach(function (x) {
      var g = new THREE.Group(); g.position.set(x, -5.5, 0); walls.add(g); self.ends.push(g);
      var w = new THREE.Mesh(B.fat(new THREE.BoxGeometry(0.4, 16.2, 10), 25), self.lineH); w.position.set(0, 8.1, 0); g.add(w);
    });
    var base = new THREE.Mesh(B.fat(new THREE.BoxGeometry(16.0, 0.5, 10), 25), self.lineH); base.position.set(0, -5.75, 0); walls.add(base); this.base = base;
    root.add(walls); this.walls = walls;
    /* centre lines of the two axes, shown while the parts line up on them */
    var cl = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-15, 0, 0), new THREE.Vector3(15, 0, 0), new THREE.Vector3(-15, 6, 0), new THREE.Vector3(15, 6, 0)]);
    this.axes = new THREE.Mesh(B.fat(cl, 1, true), B.lineMat(0xeec46a, 0)); root.add(this.axes);
    this.q0 = new THREE.Quaternion(); this.q1 = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.ex = new THREE.Vector3(); this.home = new THREE.Vector3(); this.e = new THREE.Euler();
  },
  step: function (id, k, now, fresh) {
    if (!this.B) return;
    if (k !== this.k || fresh) { this.k = k; this.t1 = now; }
    if (fresh || D.STATIC) this.t1 = now - 99;   /* arriving here by a jump or going back: the finished state */
    /* views found by projecting the loose layout, the exploded view and the housing: right half, clear of the cards */
    D.view(k >= 2 ? { pos: [30, 20, 60], tgt: [-20, -2, 0], drift: 0.3 } : { pos: [10, 14, 60], tgt: [-16, 2, 0], drift: 0.4 }, fresh ? 0 : 2.2);
  },
  update: function (t) {
    if (!this.B) return;
    this.B.frame();
    var k = this.k, dt = D.STATIC ? 99 : t - this.t1, self = this;
    var op = k === 1 ? Math.max(0.22, 1 - Math.min(1, dt / 0.9) * 0.78) : 1;
    this.line.uniforms.op.value = 0.92 * op; this.lineAI.uniforms.op.value = 0.95 * op; this.hull.uniforms.op.value = 0.92 * op; this.fill.opacity = op;
    var A = k >= 2;
    function ph(a, b) { return Math.min(1, Math.max(0, (dt - a) / (b - a))); }
    function E(x) { return x * x * (3 - 2 * x); }
    var hb = A ? E(ph(3.9, 4.3)) : 0, hw = A ? E(ph(4.1, 4.7)) : 0, axes = A ? E(ph(0.2, 0.9)) * (1 - 0.6 * E(ph(4.0, 4.7))) : 0;
    this.lineH.uniforms.op.value = 0.45; this.walls.visible = hb > 0.01;
    this.base.scale.x = Math.max(0.001, hb); this.ends.forEach(function (g) { g.visible = hw > 0.01; g.scale.y = Math.max(0.001, hw); });
    this.axes.material.uniforms.op.value = 0.6 * axes; this.axes.visible = axes > 0.01;
    /* once assembled the train turns: input w, countershaft -w/3, output +w/6, starting gently */
    var tt = A ? Math.max(0, dt - 4.7) : 0, w = tt < 1 ? 0.7 * tt * tt : 1.4 * tt - 0.7;
    var th1 = Math.PI / 2 + w, th2 = 1.5 * Math.PI + Math.PI / 60 - w / 3, th3 = 1.5 * Math.PI - w / 3, th4 = Math.PI / 2 + Math.PI / 40 + w / 6;
    var spin = new Map([[this.g1, th1], [this.sIn, th1], [this.g2, th2], [this.g3, th3], [this.sC, th2], [this.g4, th4], [this.sOut, th4]]);
    var fl = D.STATIC ? 0 : t;
    this.parts.forEach(function (p, i) {
      var o = p.o;
      var loose = self.v.set(p.lp.x + Math.sin(fl * 0.4 + i) * 0.35, p.lp.y + Math.sin(fl * 0.5 + i * 1.7) * 0.3, p.lp.z);
      self.e.set(p.lr.x + Math.sin(fl * 0.3 + i) * 0.2, p.lr.y + Math.sin(fl * 0.21 + i * 0.7) * 0.25, p.lr.z); self.q0.setFromEuler(self.e);
      if (!A) { o.position.copy(loose); o.quaternion.copy(self.q0); return; }
      /* phase 1 (0.4 to 1.9 s): to its place in the exploded view, on its axis; a beat; phase 2 (from 2.2 s, in assembly
         order: shafts, gears, bearings): home */
      var a = E(ph(0.4 + i * 0.03, 1.6 + i * 0.03)), b = E(ph(2.2 + p.order * 0.55, 3.0 + p.order * 0.55));
      self.ex.set(p.x + p.ex, p.y, 0); self.home.set(p.x, p.y, 0);
      o.position.copy(loose).lerp(self.ex, a).lerp(self.home, b);
      self.e.set(spin.get(o) || 0, 0, 0); self.q1.setFromEuler(self.e);
      o.quaternion.copy(self.q0).slerp(self.q1, a);
    });
    this.root.rotation.y = D.STATIC ? -0.35 : -0.35 + Math.sin(t * 0.08) * 0.12;
  }
});

/* 'puerta': slide 17, the threshold as a doorway in 3D line work. A wall with a door; click 1: this side's floor, worked
   by hand; click 2: the door opens onto the other side, worked with AI, and the lintel is «saber cuándo»; click 3: reading,
   the footing under both sides. */
D.scene('puerta', {
  build: function (g) {
    var B = D.BP, self = this; if (!B) return;
    this.B = B; this.k = 0; this.t = [0, 0, 0, 0];
    var root = new THREE.Group(); g.add(root); this.root = root;
    var wall = B.mat('muro', 0x152c4e), floorM = B.mat('piso', 0x10233f), aiM = B.mat('pisoAI', 0x3c3522);
    function boxAt(w, h, d, m, x, y, z, lm) { var p = B.box(w, h, d, m, x, y, z); if (lm) p.children[1].material = lm; return p; }
    /* wall with its opening (x -1..1, height 4.2), door frame and threshold */
    /* a short section of wall around the door, as in an architect's cutaway, so the other side shows around it */
    root.add(boxAt(1.6, 5.4, 0.5, wall, -1.8, 2.7, 0), boxAt(1.6, 5.4, 0.5, wall, 1.8, 2.7, 0), boxAt(2, 1.2, 0.5, wall, 0, 4.8, 0));
    root.add(boxAt(0.12, 4.2, 0.62, wall, -1.06, 2.1, 0), boxAt(0.12, 4.2, 0.62, wall, 1.06, 2.1, 0), boxAt(2.24, 0.12, 0.62, wall, 0, 4.26, 0));
    root.add(boxAt(2.0, 0.12, 0.72, wall, 0, 0.06, 0));
    /* the door leaf, hinged on the left jamb, on this side of the wall */
    this.hinge = new THREE.Group(); this.hinge.position.set(-1, 0, 0.3); root.add(this.hinge);
    this.hinge.add(boxAt(1.98, 4.12, 0.08, wall, 0.99, 2.12, 0.04));
    this.hinge.add(boxAt(0.08, 0.08, 0.18, wall, 1.75, 2.0, 0.17));
    /* the two floors and the footing, each rising from below when it appears */
    function riser(p, y0) { var r = new THREE.Group(); r.position.y = y0; p.position.y -= y0; r.add(p); r.scale.y = 0.001; r.visible = false; root.add(r); return r; }
    this.near = riser(boxAt(10, 0.15, 5, floorM, 0, -0.075, 2.75), -0.15);
    this.far = riser(boxAt(10, 0.15, 5, aiM, 0, -0.075, -2.75, B.LINEAI), -0.15);
    this.foot = riser(boxAt(10.4, 1.0, 10.6, aiM, 0, -0.65, 0, B.LINEAI), -1.15);
    var L = function (html, cls, x, y, z) { return D.label(html, cls, function () { return self.root.localToWorld(new THREE.Vector3(x, y, z)); }, 'puerta'); };
    this.lU = L('<div class="mark" style="font-family:var(--mono);font-size:24px">umbral</div>', 'b', 0.6, 0.15, 1.6);
    this.lN = L('<div class="mark">a mano, sin IA</div>', '', -2.8, 0.15, 3.4);
    this.lF = L('<div class="mark em-cempa">con IA</div>', '', 3.0, 0.15, -3.0);
    this.lS = L('<div class="mark em-cempa">saber cuándo</div>', 'b', 0, 6.35, 0);
    this.lR = L('<div class="mark em-cempa">leer: la cimentación de los dos lados</div>', 'b', 5.0, -1.4, 5.3);
  },
  step: function (id, k, now, fresh) {
    if (!this.B) return;
    var prev = fresh ? -1 : this.k; this.k = k;
    for (var i = 1; i <= 3; i++) if (k >= i && prev < i) this.t[i] = now;
    if (fresh || k < prev || D.STATIC) this.t = [0, now - 99, now - 99, now - 99];
    this.lU.show = true; this.lN.show = k >= 1; this.lF.show = this.lS.show = k >= 2; this.lR.show = k >= 3;
    /* a view through the door, found by projecting wall, floors, footing and labels: right half, clear of the cards */
    D.view({ pos: [12, 13, 30], tgt: [-10, 0, 0], drift: 0.25 }, fresh ? 0 : 1.6);
  },
  update: function (t) {
    if (!this.B) return;
    this.B.frame();
    var k = this.k, self = this;
    function rise(i, dur) { var x = D.STATIC ? 1 : Math.min(1, Math.max(0, (t - self.t[i]) / dur)); return x * x * (3 - 2 * x); }
    var n = k >= 1 ? rise(1, 0.7) : 0, f = k >= 2 ? rise(2, 0.9) : 0, d = k >= 2 ? rise(2, 1.4) : 0, r = k >= 3 ? rise(3, 0.9) : 0;
    [[this.near, n], [this.far, f], [this.foot, r]].forEach(function (q) { q[0].visible = q[1] > 0.002; q[0].scale.y = Math.max(0.001, q[1]); });
    this.hinge.rotation.y = -1.25 * d;   /* it opens toward us, so the other side shows through */
    this.root.rotation.y = D.STATIC ? 0 : Math.sin(t * 0.09) * 0.08;
  }
});

/* keep a 3D scene's behaviour that is not drawing (keys, timed reveals), drop its 3D objects and labels */
function flatten(name, step, update) {
  var S = D.scenes[name]; if (!S) return;
  while (S.g.children.length) S.g.remove(S.g.children[0]);
  S.step = step; S.update = update || function () {};
}
flatten('palomita', function (id, k, now) {
  this.k = k; this.t2 = now; D.view(FLAT, 0);
  var late = document.getElementById('pal-right'); if (late) late.classList.toggle('on', D.STATIC && k >= 2);
}, function (t) {
  /* the correct result appears six seconds after the line with the tick, so the room reads the tick first */
  if (this.k === 2 && !D.STATIC) { var late = document.getElementById('pal-right'); if (late) late.classList.toggle('on', t - this.t2 > 6); }
});
flatten('consultor', function () { D.view(FLAT, 0); });
})();
