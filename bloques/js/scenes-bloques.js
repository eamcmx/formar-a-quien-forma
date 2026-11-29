/* scenes-bloques.js: the building-bricks version of the image slides.
   One idea throughout: a construction rises brick by brick. The base is laid by hand (graphite); with AI the
   build rises higher and faster (blue), but only on that base. Same paper, graphite and one blue as the rest.
   Scenes: 'torre' (title, close, questions), 'tableros' (slide 4), 'seis' (six challenges), 'sueltos'
   (one course is not enough), 'etapas' (the route), 'docente' (the teacher's slide). */
(function () {
'use strict';
var D = window.D, u = D.u, C = D.C, B = D.B, H = B.H;
var GR = C.jade, BL = C.rosa, LIGHT = new THREE.Color(0xc4bfb3), PLATE = new THREE.Color(0xbab4a6), BOARD = new THREE.Color(0x9a958b);
var EDGE = new THREE.LineBasicMaterial({ color: 0x1f232b });
function vary(c, i) { return c.clone().multiplyScalar(0.93 + 0.12 * (((i * 7919) % 13) / 12)); }

/* the flat camera of the paper slides: z = 30, field of view 34 degrees; a stage pixel maps to the z = 0 plane */
var KPX = 1080 / (2 * 30 * Math.tan(17 * Math.PI / 180));
function px(X, Y, z) { return new THREE.Vector3((X - 960) / KPX, (540 - Y) / KPX, z || 0); }
var FLAT = { pos: [0, 0, 30], tgt: [0, 0, 0], drift: 0 };
function anchor(parent, x, y, z) { var o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); return o; }

/* a tower in two instanced fields: the podium in graphite, the ring tower in blue */
function towerFields(g, spec, o) {
  o = o || {};
  var base = spec.filter(function (b) { return b.base; }), top = spec.filter(function (b) { return !b.base; });
  var T = { base: base, top: top };
  T.g = B.field({ n: Math.max(1, base.length), sx: 4, sz: 2, dur: o.dur || 0.6, dropH: o.dropH || 7 });
  T.b = B.field({ n: Math.max(1, top.length), sx: 4, sz: 2, dur: o.dur || 0.6, dropH: o.dropH || 7 });
  base.forEach(function (b, i) { T.g.place(i, [b.x, b.y, b.z], vary(GR, i), 0, null, b.yaw); });
  top.forEach(function (b, i) { T.b.place(i, [b.x, b.y, b.z], vary(BL, i + 5), 0, null, b.yaw); });
  T.g.done(); T.b.done();
  if (!base.length) T.g.mesh.visible = false;
  if (!top.length) T.b.mesh.visible = false;
  g.add(T.g.mesh, T.b.mesh);
  return T;
}

/* ===================== 'torre': the title, the close and the questions =====================
   Title: an empty plate; on the first click the tower rises by itself for about 80 s, the podium slowly
   (by hand), then six blue courses, faster and faster (with AI), and it stops half built. Close: the same tower,
   and the six courses still missing rise in a few seconds; then the camera pulls back and it is one of fifteen,
   each student's own, every one on its own podium. */
var CITY = [[-19, 0, 7], [19, 0, 10], [-30, -8, 5], [38, -3, 13], [-29, -23, 9], [-10, -23, 13], [10, -23, 6],
  [29, -23, 11], [-38, -44, 8], [-19, -44, 12], [0, -44, 4], [19, -44, 9], [38, -44, 7], [0, -66, 10]];
var TITLE = { pos: [21, 19, 41], tgt: [-8.5, 8.2, 1], drift: 0.25 };
/* the close and the questions keep the towers clear of the text (views found by projecting every tower's box) */
var CLOSE = { pos: [60.3, 48.7, 74.4], tgt: [-16, -12, -30], drift: 0.3, fog: [115, 270] };
var QUEST = { pos: [32.6, 68.4, 155.1], tgt: [-50, -40, -30], drift: 0.25, fog: [170, 340] };
D.scene('torre', {
  build: function (g) {
    var self = this;
    var floor = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), new THREE.MeshBasicMaterial({ color: 0xf3efe6 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -H / 3 - 0.01; g.add(floor);
    this.fog = new THREE.Fog(0xf3efe6, 95, 240);
    g.add(B.plate(10, 10, PLATE));
    /* the tower of the title: podium 3 courses (24 bricks), tower 12 courses (48 bricks) */
    var spec = B.tower({ base: 3, top: 12 }), TITLE_TOP = 6 * 4;
    var T = this.T = towerFields(g, spec.filter(function (b, i) { return i < 24 + TITLE_TOP; }), { dur: 0.6, dropH: 7 });
    var T2 = this.T2 = towerFields(g, spec.filter(function (b, i) { return i >= 24 + TITLE_TOP; }), { dur: 0.5, dropH: 7 });
    T.base.forEach(function (b, i) { T.g.delay[i] = i * 1.9; });
    var t = T.base.length * 1.9;                        /* blue starts at about 46 s */
    T.top.forEach(function (b, j) { T.b.delay[j] = t; t += 1.7 - 0.6 * j / (T.top.length - 1); });
    this.N = t + 0.6;                                   /* about 80 s */
    T2.top.forEach(function (b, j) { T2.b.delay[j] = 0.8 + j * 0.12; });   /* the close finishes it in about 4 s */
    /* the other towers: plates and bricks drop in, nearest first, while the camera pulls back */
    var order = CITY.map(function (c, i) { return { i: i, d: Math.hypot(c[0], c[1]) }; }).sort(function (a, b) { return a.d - b.d; });
    var start = []; order.forEach(function (o, r) { start[o.i] = 0.4 + 0.24 * r; });
    var gb = [], bb = [];
    CITY.forEach(function (c, ci) {
      B.tower({ base: 3, top: c[2] }).forEach(function (b) {
        var rec = { x: b.x + c[0], y: b.y, z: b.z + c[1], yaw: b.yaw, ci: ci };
        (b.base ? gb : bb).push(rec);
      });
    });
    this.Pf = B.field({ n: CITY.length, sx: 10, sz: 10, h: H / 3, seg: 10, dur: 0.5, dropH: 3 });
    CITY.forEach(function (c, ci) { self.Pf.place(ci, [c[0], -H / 3, c[1]], PLATE, start[ci]); });
    this.Cg = B.field({ n: gb.length, sx: 4, sz: 2, dur: 0.45, dropH: 6 });
    this.Cb = B.field({ n: bb.length, sx: 4, sz: 2, dur: 0.45, dropH: 6 });
    var cnt = {};
    gb.forEach(function (b, i) { var k = cnt['g' + b.ci] = (cnt['g' + b.ci] || 0) + 1; self.Cg.place(i, [b.x, b.y, b.z], vary(GR, i), start[b.ci] + 0.35 + k * 0.045, null, b.yaw); });
    bb.forEach(function (b, i) { var k = cnt['b' + b.ci] = (cnt['b' + b.ci] || 0) + 1; self.Cb.place(i, [b.x, b.y, b.z], vary(BL, i + 3), start[b.ci] + 1.5 + k * 0.03, null, b.yaw); });
    this.Pf.mesh.instanceColor.needsUpdate = true; this.Cg.mesh.instanceColor.needsUpdate = true; this.Cb.mesh.instanceColor.needsUpdate = true;
    g.add(this.Pf.mesh, this.Cg.mesh, this.Cb.mesh);
    this.mode = 'wait'; this.t0 = 0; this.city = 'off'; this.t1 = 0; this.top2 = 'off'; this.t2 = 0;
  },
  enter: function (id, k, now) { D.root.fog = this.fog; this.mode = 'wait'; this.t0 = now; this.city = 'off'; this.top2 = 'off'; },
  exit: function () { D.root.fog = null; },
  step: function (id, k, now, fresh) {
    var m = id === 's-titulo' ? (k === 0 ? 'wait' : 'build') : 'done';
    if (m !== this.mode) { this.mode = m; this.t0 = now; }
    /* the rest of the tower rises when the close opens going forward; coming back it is already there */
    var t2 = id === 's-titulo' ? 'off' : id === 's-preguntas' ? 'done' : fresh && k === 0 ? 'rise' : this.top2 === 'off' ? 'done' : this.top2;
    if (t2 !== this.top2) { this.top2 = t2; this.t2 = now; }
    /* the other towers rise on click 1; coming back from the questions they stay standing */
    var c = id === 's-preguntas' ? 'done' : id === 's-tejido' && k >= 1 ? (this.city === 'done' ? 'done' : 'rise') : 'off';
    if (c !== this.city) { this.city = c; this.t1 = now; }
    var v = id === 's-titulo' || (id === 's-tejido' && k === 0) ? TITLE : id === 's-tejido' ? CLOSE : QUEST;
    D.view(v, fresh ? 0 : v === CLOSE ? 7 : v === QUEST ? 2 : 1.4);
    this.fog.near = v.fog ? v.fog[0] : 95; this.fog.far = v.fog ? v.fog[1] : 240;
  },
  update: function (t) {
    var e = D.STATIC || this.mode === 'done' ? Infinity : this.mode === 'wait' ? -Infinity : t - this.t0;
    this.T.g.update(e); this.T.b.update(e);
    var e2 = this.top2 === 'off' ? -Infinity : (D.STATIC || this.top2 === 'done') ? Infinity : t - this.t2;
    this.T2.b.update(e2);
    var c = this.city === 'off' ? -Infinity : (D.STATIC || this.city === 'done') ? Infinity : t - this.t1;
    this.Pf.update(c); this.Cg.update(c); this.Cb.update(c);
  }
});
D.towerTime = function () { return D.scenes.torre.N; };

/* ===================== 'tableros': 470 mil docentes, one brick = 1,000 people =====================
   Two boards at the same scale, eight bricks deep, filled column by column so each group is a band.
   Top: teachers of higher education by contract (PAOES 2026-2030, tabla 13). Bottom: posgrado students by
   sostenimiento (PAOES tabla 1). Click 0: the teachers' board fills. Click 1: it takes its colours and the
   posgrado board fills. */
var DOC = 469811, DOC_TC = 106098, DOC_ASIG = 332297, POS = 478382, POS_PUB = 162739, ROWS = 8;
D.scene('tableros', {
  build: function (g) {
    var self = this;
    var nA = Math.round(DOC / 1000), nTC = Math.round(DOC_TC / 1000), nAs = Math.round(DOC_ASIG / 1000), nOt = nA - nTC - nAs;
    var nB = Math.round(POS / 1000), nPub = Math.round(POS_PUB / 1000);
    this.nA = nA; this.nB = nB;
    var colsA = Math.ceil(nA / ROWS), colsB = Math.ceil(nB / ROWS);
    var s = (1673 - 200) / KPX / colsA;            /* the teachers' board spans the width the old bar had */
    function board(n, Y) {
      var G = new THREE.Group(); G.position.copy(px(200, Y)); G.scale.setScalar(s); G.rotation.x = 1.0; g.add(G);
      var F = B.field({ n: n, sx: 1, sz: 1, seg: 10, dur: 0.5, dropH: 4 });
      for (var j = 0; j < n; j++) {
        var col = Math.floor(j / ROWS), row = j % ROWS;
        F.place(j, [col + 0.5, 0, row - ROWS / 2 + 0.5], GR, col * 0.035 + row * 0.012);
      }
      F.mesh.instanceColor.needsUpdate = true;
      var pl = B.plate(Math.ceil(n / ROWS) + 2, ROWS + 2, BOARD); pl.position.x = Math.ceil(n / ROWS) / 2; G.add(pl);
      G.add(F.mesh);
      return { G: G, F: F, plate: pl };
    }
    this.A = board(nA, 466); this.Bd = board(nB, 752);
    this.colA = []; this.colB = [];
    for (var j = 0; j < nA; j++) this.colA.push(j < nTC ? BL : j < nTC + nOt ? LIGHT : GR);
    for (j = 0; j < nB; j++) { this.colB.push(j < nPub ? BL : GR); this.Bd.F.colour(j, this.colB[j]); }
    var mid = function (a, b) { return (a + b) / 2 / ROWS; }, back = -ROWS / 2 - 0.9, front = ROWS / 2 + 1.0;
    var L = function (html, cls, G, x, z) { return D.label(html, cls, anchor(G, x, 0, z), 'tableros'); };
    this.labs0 = [L('<div class="bq-t big">469,811 docentes <span class="bq-m">· cada bloque, mil</span></div>', 't', this.A.G, colsA / 2, back)];
    this.labs1 = [
      L('<div class="bq-t"><b>22.6% tiempo completo</b></div>', 'b', this.A.G, mid(0, nTC), front),
      L('<div class="bq-t sm">6.7% otras</div>', 'b', this.A.G, mid(nTC, nTC + nOt), front + 0.15),
      L('<div class="bq-t">70.7% por asignatura · 84% en las particulares</div>', 'b', this.A.G, mid(nTC + nOt, nA), front),
      L('<div class="bq-t big">478,382 estudiantes de posgrado</div>', 't', this.Bd.G, colsB / 2, back),
      L('<div class="bq-t"><b>34% públicas</b></div>', 'b', this.Bd.G, mid(0, nPub), front),
      L('<div class="bq-t">66% particulares · en maestría, 74%</div>', 'b', this.Bd.G, mid(nPub, nB), front)
    ];
    this.k = -1; this.t0 = 0; this.t1 = 0; this.rc = 0;
  },
  enter: function () { this.k = -1; },
  step: function (id, k, now, fresh) {
    D.view(FLAT, 0);
    if (this.k < 0 || fresh) this.t0 = now;
    if (k >= 1 && this.k < 1) { this.t1 = now; this.rc = 0; }
    if (k < 1) { for (var j = 0; j < this.nA; j++) this.A.F.colour(j, GR); this.rc = 0; }
    this.Bd.plate.visible = k >= 1;
    this.k = k;
    this.labs0.forEach(function (l) { l.show = true; });
    this.labs1.forEach(function (l) { l.show = k >= 1; });
  },
  update: function (t) {
    var k = this.k;
    this.A.F.update(D.STATIC ? Infinity : t - this.t0);
    this.Bd.F.update(k < 1 ? -Infinity : D.STATIC ? Infinity : t - this.t1);
    if (k >= 1) {
      /* the colours sweep in from the left, column by column, in 1.2 s */
      var cols = Math.ceil(this.nA / ROWS), want = D.STATIC ? cols : Math.min(cols, Math.floor((t - this.t1) / 1.2 * cols) + 1);
      for (; this.rc < want; this.rc++) for (var r = 0; r < ROWS; r++) {
        var j = this.rc * ROWS + r; if (j < this.nA) this.A.F.colour(j, this.colA[j]);
      }
    }
  }
});

/* ===================== 'seis': six bricks of one wall =====================
   Three courses, two bricks each, no joint above a joint: every brick holds the two below it together.
   Course 0: 2x4 | 2x4 (joint at 0). Course 1: 2x2 | 2x6 (joint at -2). Course 2: 2x6 | 2x2 (joint at 2). */
var WALL = [[4, -2, 0], [4, 2, 0], [2, -3, 1], [6, 1, 1], [6, -1, 2], [2, 3, 2]];   /* [length, x centre, course] */
D.scene('seis', {
  build: function (g) {
    var G = this.G = new THREE.Group(); G.position.copy(px(1365, 700)); G.scale.setScalar(1.42); G.rotation.set(0.32, -0.42, 0); g.add(G);
    G.add(B.plate(10, 4, PLATE));
    var self = this; this.F = []; this.labs = [];
    WALL.forEach(function (w, i) {
      var F = B.field({ n: 1, sx: w[0], sz: 2, dur: 0.55, dropH: 5 });
      F.place(0, [w[1], w[2] * H, 0], vary(GR, i * 3), 0.25 + 0.35 * i); F.mesh.instanceColor.needsUpdate = true;
      G.add(F.mesh); self.F.push(F);
      self.labs.push(D.label('<div class="bq-n">' + (i + 1) + '</div>', '', anchor(G, w[1], w[2] * H + H / 2, 1.02), 'seis'));
    });
    this.k = -1; this.t0 = 0;
  },
  enter: function () { this.k = -1; },
  step: function (id, k, now, fresh) {
    D.view(FLAT, 0);
    if (this.k < 0 || fresh) this.t0 = now;
    this.k = k;
    this.labs.forEach(function (l) { l.show = k >= 1; });
  },
  update: function (t) {
    var e = D.STATIC ? Infinity : t - this.t0;
    this.F.forEach(function (F) { F.update(e); });
    this.G.rotation.y = -0.42 + (D.STATIC ? 0 : Math.sin(t * 0.25) * 0.03);
  }
});

/* ===================== 'sueltos': one course on its own builds nothing =====================
   Click 0: twelve bricks lie loose. Click 1: they fade. Click 2: the same twelve fly into one pillar, six courses
   of two, each course crossing the one below; the view tilts down to see it standing. */
D.scene('sueltos', {
  build: function (g) {
    var G = this.G = new THREE.Group(); G.position.copy(px(1340, 588)); G.scale.setScalar(0.58); G.rotation.set(0.62, -0.35, 0); g.add(G);
    this.mat = B.mat({ fade: true });
    var F = this.F = B.field({ n: 12, sx: 4, sz: 2, dur: 1.3, lift: 5, glide: true, mat: this.mat });
    /* the loose bricks lie in four columns with the middle left clear, where the pillar goes up; each one rises,
       crosses over and comes straight down, so none passes through another */
    var COLX = [-9.6, -5, 5, 9.6];
    for (var i = 0; i < 12; i++) {
      var gx = i % 4, gz = Math.floor(i / 4), c = Math.floor(i / 2), side = i % 2 ? 1 : -1;
      var j1 = Math.sin(i * 12.9898) * 43758.5453, j2 = Math.sin(i * 78.233) * 12345.678;
      j1 -= Math.floor(j1); j2 -= Math.floor(j2);
      var from = [COLX[gx] + (j1 - 0.5) * (gx === 1 || gx === 2 ? 0.3 : 0.8), 0, -4.6 + 4.6 * gz + (j2 - 0.5) * 0.7];
      var to = c % 2 ? [side, c * H, 0] : [0, c * H, side];
      F.place(i, to, vary(GR, i), 0.3 * i, from, c % 2 ? Math.PI / 2 : 0, (j1 + j2) * 3.1);
    }
    F.mesh.instanceColor.needsUpdate = true;
    G.add(F.mesh);
    this.op = new u.Tween(1); this.k = -1; this.t2 = 0;
  },
  enter: function () { this.k = -1; },
  step: function (id, k, now, fresh) {
    D.view(FLAT, 0);
    if (k >= 2 && this.k < 2) this.t2 = now;
    this.k = k;
    this.op.to(k === 1 ? 0.22 : 1, 0.9, now);
  },
  update: function (t) {
    var e = this.k < 2 ? -Infinity : D.STATIC ? Infinity : t - this.t2;
    this.F.update(e);
    var p = e === Infinity ? 1 : e === -Infinity ? 0 : u.ease(u.clamp(e / 4.4, 0, 1));
    this.G.rotation.x = 0.62 - 0.36 * p;
    this.mat.opacity = D.STATIC ? (this.k === 1 ? 0.22 : 1) : this.op.tick(t);
    this.mat.depthWrite = this.mat.opacity > 0.9;
  }
});

/* ===================== 'etapas': the route in three stages of one construction =====================
   1 · Consultora: the teacher lays the podium by hand; the AI only asks (blue notes).
   2 · Asistente: the AI drafts three courses in blue; the teacher checks each.
   3 · Co-desarrolladora: the whole tower, every decision logged and reviewed by the teacher. */
var STAGE_X = [1095, 1385, 1675], STAGE_TOP = [0, 3, 7];
D.scene('etapas', {
  build: function (g) {
    var self = this; this.S = [];
    STAGE_X.forEach(function (X, si) {
      var G = new THREE.Group(); G.position.copy(px(X, 598)); G.scale.setScalar(0.27); G.rotation.set(0.42, -Math.PI / 4, 0); g.add(G);
      G.add(B.plate(10, 10, PLATE));
      var T = towerFields(G, B.tower({ base: 3, top: STAGE_TOP[si] }), { dur: 0.5, dropH: 8 });
      var slow = si === 0;
      T.base.forEach(function (b, i) { T.g.delay[i] = slow ? 0.1 + i * 0.09 : 0; });
      T.top.forEach(function (b, i) { T.b.delay[i] = 0.2 + i * 0.05; });
      G.visible = false;
      self.S.push({ G: G, T: T, t0: 0 });
    });
    /* notes placed in stage pixels, beside each construction */
    var L = function (html, cls, X, Y) { return D.label(html, cls, px(X, Y), 'etapas'); };
    this.labs = [
      [L('<div class="bq-ai">¿juntas cruzadas?</div>', '', 1095, 430), L('<div class="bq-ai">revisa la base</div>', '', 1095, 478)],
      [L('<div class="bq-ok">✓</div>', 'l', 1478, 488), L('<div class="bq-ok">✓</div>', 'l', 1474, 530)],
      [L('<div class="bq-t sm">revisó: docente</div>', '', 1675, 676)]
    ];
    this.k = -1;
  },
  enter: function () { this.k = -1; },
  step: function (id, k, now, fresh) {
    D.view(FLAT, 0);
    var self = this;
    this.S.forEach(function (S, si) {
      var on = k >= si + 1;
      if (on && !S.G.visible) S.t0 = now;
      S.G.visible = on;
      self.labs[si].forEach(function (l) { l.show = on; });
    });
    this.k = k;
  },
  update: function (t) {
    this.S.forEach(function (S, si) {
      var e = D.STATIC ? Infinity : t - S.t0;
      S.T.g.update(si === 0 ? e : Infinity);     /* the podium is built in stage 1 and is there in 2 and 3 */
      S.T.b.update(e);
    });
  }
});

/* ===================== 'docente': the teacher's slide =====================
   Click 1: the podium, laid by hand, brick by brick. Click 2: it is marked: what goes first, by hand.
   Click 3: with the AI the tower rises on it, higher and faster. */
D.scene('docente', {
  build: function (g) {
    var G = this.G = new THREE.Group(); G.position.copy(px(1395, 842)); G.scale.setScalar(0.5); G.rotation.set(0.34, -0.62, 0); g.add(G);
    G.add(B.plate(10, 10, PLATE));
    var T = this.T = towerFields(G, B.tower({ base: 3, top: 12 }), { dur: 0.6, dropH: 7 });
    T.base.forEach(function (b, i) { T.g.delay[i] = 0.2 + i * 0.13; });
    T.top.forEach(function (b, i) { T.b.delay[i] = 0.2 + i * 0.05; });
    var box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(8.5, 3 * H + 0.1, 8.5)), EDGE);
    box.position.y = (3 * H + 0.1) / 2 - 0.02; box.visible = false; G.add(box); this.box = box;
    this.lb = D.label('<div class="bq-t">a mano, primero</div>', 'l', px(1600, 812), 'docente');
    this.la = D.label('<div class="bq-t"><b>con la IA: más alto y más rápido, sobre su base</b></div>', 't', px(1440, 268), 'docente');
    this.k = -1; this.t1 = 0; this.t3 = 0;
  },
  enter: function () { this.k = -1; },
  step: function (id, k, now, fresh) {
    D.view(FLAT, 0);
    /* arriving from the next slide (going back), what earlier clicks built is already standing */
    if (k >= 1 && this.k < 1) this.t1 = fresh && k >= 2 ? now - 60 : now;
    if (k >= 3 && this.k < 3) this.t3 = fresh ? now - 60 : Math.max(now, this.t1 + 3.8);   /* the podium is down first */
    this.k = k;
    this.box.visible = k >= 2;
    this.lb.show = k >= 2; this.la.show = k >= 3;
  },
  update: function (t) {
    var k = this.k;
    this.T.g.update(k < 1 ? -Infinity : D.STATIC ? Infinity : t - this.t1);
    this.T.b.update(k < 3 ? -Infinity : D.STATIC ? Infinity : t - this.t3);
    this.G.rotation.y = -0.62 + (D.STATIC ? 0 : Math.sin(t * 0.2) * 0.04);
  }
});
})();
