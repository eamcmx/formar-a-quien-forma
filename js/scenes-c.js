/* scenes-c.js: design evidence, gaps, the Normales, wellbeing, the UNESCO platform, loose courses, the route,
   the rules of the craft, Monday, and the closing cloth. */
(function () {
'use strict';
var D = window.D, W = D.W, u = D.u, C = D.C;

/* ===== when the design is the teacher's: Harvard and Nigeria ===== */
D.scene('diseno', {
  build: function (g) {
    this.a1 = W.skein(C.dim, { n: 9, R: 0.42, glow: 0.35 }); this.a1.g.position.set(-6.2, -2.6, 0); g.add(this.a1.g);
    this.a2 = W.skein(C.jade, { n: 11, R: 0.5, glow: 0.95 }); this.a2.g.position.set(-3.6, -2.6, 0); g.add(this.a2.g);
    g.add(W.rod([-7.6, -2.6, 0], [-2.2, -2.6, 0], C.cal, 0.025, 0.3));
    this.b1 = W.hbar(C.cempa, { n: 6, R: 0.2, glow: 0.5 }); this.b1.g.position.set(1.4, 0.4, 0); g.add(this.b1.g);
    this.b2 = W.hbar(C.jade, { n: 7, R: 0.26, glow: 0.95 }); this.b2.g.position.set(1.4, -1.2, 0); g.add(this.b2.g);
    this.t = [new u.Tween(0), new u.Tween(0), new u.Tween(0), new u.Tween(0)];
    var self = this;
    this.L = [
      D.label('<div class="tag">Clase activa<small>en el aula</small></div>', 'b', u.V3(-6.2, -2.9, 0), 'diseno'),
      D.label('<div class="tag">Tutor de IA<small>un paso a la vez</small></div>', 'b', u.V3(-3.6, -2.9, 0), 'diseno'),
      D.label('<div class="val em-jade" style="font-size:44px">más del doble</div>', 't', function () { return u.V3(-3.6, -2.6 + self.t[1].v * 3.5 + 0.55, 0); }, 'diseno'),
      D.label('<div class="cap" style="text-align:left">6 semanas de tutoría</div>', 'l', u.V3(1.4, 0.95, 0), 'diseno'),
      D.label('<div class="cap" style="text-align:left">≈ 2 años de aprendizaje típico (0.3 DE)</div>', 'l', u.V3(1.4, -0.6, 0), 'diseno')
    ];
  },
  step: function (id, k, now, fresh) {
    D.view({ pos: [-0.8, 0.2, 17], tgt: [-0.8, -0.3, 0], drift: 0.15 }, fresh ? 0 : 1.2);
    this.t[0].to(k >= 1 ? 1 : 0, 1.4, now); this.t[1].to(k >= 1 ? 1 : 0, 2.2, now);
    this.t[2].to(k >= 2 ? 1 : 0, 1.2, now); this.t[3].to(k >= 2 ? 1 : 0, 2.4, now);
    this.L[0].show = this.L[1].show = this.L[2].show = k >= 1; this.L[3].show = this.L[4].show = k >= 2;
  },
  update: function (t) {
    /* heights: the in-class group is the unit; "over double" is drawn as 2.2 units, the paper's wording, not a measured ratio */
    this.a1.set(Math.max(0.02, this.t[0].tick(t) * 1.6)); this.a2.set(Math.max(0.02, this.t[1].tick(t) * 3.5));
    this.b1.set(this.t[2].tick(t) * 0.35); this.b2.set(this.t[3].tick(t) * 6.0);
    this.a1.g.rotation.y = t * 0.25; this.a2.g.rotation.y = -t * 0.25;
  }
});

/* ===== the gaps: eight bars, scale 7 units = 100 % ===== */
var GAPS = [
  { k: 1, name: 'Usuarios de internet, zona urbana', v: 88.9, c: 'jade' },
  { k: 1, name: 'Usuarios de internet, zona rural', v: 75.2, c: 'cempa' },
  { k: 2, name: 'Hogares con computadora', v: 44.7, c: 'rosa' },
  { k: 3, name: 'Docentes del TecNM que la usan cada semana', v: 63, c: 'jade' },
  { k: 3, name: 'Docentes de universidades interculturales', v: 44, c: 'cempa' },
  { k: 4, name: 'Hombres que la usan cada semana', v: 69.7, c: 'lila' },
  { k: 4, name: 'Mujeres que la usan cada semana', v: 62.7, c: 'rosa' }
];
D.scene('brecha', {
  build: function (g) {
    var self = this; this.b = [];
    var y = 1.3;
    GAPS.forEach(function (G, i) {
      if (i && GAPS[i - 1].k !== G.k) y -= 0.35;
      var h = W.hbar(C[G.c], { n: 6, R: 0.15, glow: 0.85 }); h.g.position.set(-1.4, y, 0); g.add(h.g);
      var o = { G: G, h: h, tw: new u.Tween(0), y: y };
      o.lab = D.label('<div class="gap">' + G.name + '</div>', 'r', u.V3(-1.75, y, 0), 'brecha');
      o.val = D.label('<div class="val" style="font-size:38px">' + String(G.v).replace('.', '.') + '%</div>', 'l', function () { return u.V3(-1.4 + o.tw.v * 0.07 + 0.25, o.y, 0); }, 'brecha');
      self.b.push(o); y -= 0.72;
    });
  },
  step: function (id, k, now, fresh) {
    D.view({ pos: [0.6, -0.6, 16.5], tgt: [0.6, -0.6, 0], drift: 0.1 }, fresh ? 0 : 1.2);
    this.b.forEach(function (o, i) { var on = k >= o.G.k; o.tw.to(on ? o.G.v : 0, 1.6 + (i % 2) * 0.3, now); o.lab.show = o.val.show = on; });
  },
  update: function (t) { this.b.forEach(function (o) { o.h.set(o.tw.tick(t) * 0.07); }); }
});

/* ===== who trains the trainers: teachers who took at least one AI course, by type of institution ===== */
var COURSES = [
  ['Universidades particulares', 51], ['Unidades del TecNM', 50], ['Universidades tecnológicas y politécnicas', 49],
  ['Universidades públicas estatales', 45], ['Otras públicas', 44], ['Universidades de apoyo solidario', 41],
  ['Federales', 39], ['Normales públicas', 33], ['Universidades interculturales', 25]
];
D.scene('normales', {
  build: function (g) {
    var self = this; this.s = [];
    g.add(W.rod([-8.4, -2.3, 0], [8.4, -2.3, 0], C.cal, 0.02, 0.25));
    COURSES.forEach(function (Cc, i) {
      var x = -7.6 + i * 1.9, isN = i === 7;
      var sk = W.skein(isN ? C.rosa : C.jade, { n: 9, R: 0.36, glow: 0.8 }); sk.g.position.set(x, -2.3, 0); g.add(sk.g);
      var o = { sk: sk, v: Cc[1], tw: new u.Tween(0), isN: isN, dim: 1 };
      o.lab = D.label('<div class="ies' + (isN ? ' em-rosa' : '') + '">' + Cc[0] + '</div>', 'b', u.V3(x, -2.55, 0), 'normales');
      o.val = D.label('<div class="val' + (isN ? ' em-rosa' : ' em-jade') + '" style="font-size:40px">' + Cc[1] + '%</div>', 't', function () { return u.V3(x, -2.3 + o.tw.v * 0.075 + 0.25, 0); }, 'normales');
      self.s.push(o);
    });
  },
  step: function (id, k, now, fresh) {
    this.k = k;
    D.view({ pos: [0, 0.2, 18.5], tgt: [0, -0.2, 0], drift: 0.12 }, fresh ? 0 : 1.2);
    this.s.forEach(function (o, i) { o.tw.to(o.v, 1.4 + i * 0.12, now); o.lab.show = o.val.show = true; });
  },
  enter: function () { this.s.forEach(function (o) { o.tw.set(0); }); },
  update: function (t) {
    var k = this.k;
    this.s.forEach(function (o) {
      o.sk.set(Math.max(0.02, o.tw.tick(t) * 0.075));
      o.dim = u.lerp(o.dim, k >= 1 && !o.isN ? 0.35 : 1, D.STATIC ? 1 : 0.08);
      o.sk.g.children.forEach(function (m) { m.material.uniforms.uDim.value = o.dim; m.material.uniforms.uGlow.value = o.isN && k >= 1 ? 1.2 : 0.8; });
      o.sk.g.rotation.y = t * 0.3;
      o.lab.el.style.filter = o.dim < 0.6 ? 'opacity(.45)' : '';
      o.val.el.style.filter = o.dim < 0.6 ? 'opacity(.45)' : '';
    });
  }
});

/* ===== wellbeing: 919 lights, one for every 100 students who used AI for emotional support ===== */
D.scene('bienestar', {
  build: function (g) {
    var n = 919, P = this.P = W.points(n), fr = P.geo.attributes.aFrom.array, to = P.geo.attributes.aTo.array, col = P.geo.attributes.aCol.array, sz = P.geo.attributes.aSize.array;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, b = Math.acos(2 * Math.random() - 1), r = 2.6 * Math.cbrt(Math.random());
      to[i * 3] = Math.cos(a) * Math.sin(b) * r; to[i * 3 + 1] = Math.cos(b) * r * 0.9; to[i * 3 + 2] = Math.sin(a) * Math.sin(b) * r;
      fr[i * 3] = (Math.random() - 0.5) * 26; fr[i * 3 + 1] = (Math.random() - 0.5) * 15; fr[i * 3 + 2] = -8 + Math.random() * 8;
      var c = Math.random() < 0.7 ? C.rosa : C.cempa; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; sz[i] = 9;
    }
    ['aFrom', 'aTo', 'aCol', 'aSize'].forEach(function (nm) { P.geo.attributes[nm].needsUpdate = true; });
    this.grp = new THREE.Group(); this.grp.add(P.pts); this.grp.position.set(4.8, -0.4, 0); g.add(this.grp);
    this.mix = new u.Tween(0);
    this.l = D.label('<div class="tag"><span class="val em-rosa">91,935</span><small>estudiantes · la SEP lo reporta como el 9% · cada luz son 100</small></div>', 'b', u.V3(4.8, -3.6, 0), 'bienestar');
  },
  enter: function () { this.mix.set(0); },
  step: function (id, k, now, fresh) {
    D.view({ pos: [0.6, 0.2, 17], tgt: [0.6, -0.2, 0], drift: 0.2 }, fresh ? 0 : 1.2);
    this.mix.to(k >= 1 ? 1 : 0, 3.0, now); this.l.show = k >= 1;
  },
  update: function (t) { this.P.u.uMix.value = this.mix.tick(t); this.grp.rotation.y = t * 0.12; this.P.u.uOp.value = 0.25 + 0.75 * this.mix.v; }
});

/* ===== UNESCO: a stepped platform, five dimensions across, three levels up ===== */
var DIMS = ['Enfoque centrado en el ser humano', 'Ética de la IA', 'Fundamentos y aplicaciones de la IA', 'Pedagogía de la IA', 'IA para el desarrollo profesional'];
var LEVELS = ['Adquirir', 'Profundizar', 'Crear'];
D.scene('unesco', {
  build: function (g) {
    var self = this; this.tiers = [];
    var cols = [C.rosa, C.cempa, C.jade, C.lila, C.anil];
    for (var lv = 0; lv < 3; lv++) {
      var tier = new THREE.Group(); g.add(tier); var blocks = [];
      for (var d = 0; d < 5; d++) {
        var w = 2.35, h = 0.8, dep = 2.0 - lv * 0.35, x = -5.6 + d * 2.6, y = -2.4 + lv * 0.95, z = -lv * 1.15;
        var box = new THREE.Mesh(new THREE.BoxGeometry(w, h, dep), new THREE.MeshBasicMaterial({ color: cols[d], transparent: true, opacity: 0.14, depthWrite: false, blending: THREE.AdditiveBlending }));
        box.position.set(x, y, z); tier.add(box);
        var e = new THREE.LineSegments(new THREE.EdgesGeometry(box.geometry), new THREE.LineBasicMaterial({ color: cols[d], transparent: true, opacity: 0.9 }));
        e.position.copy(box.position); tier.add(e);
        /* a woven top: a few glowing threads across each block */
        for (var s = 0; s < 4; s++) { var tz = z - dep / 2 + (s + 0.5) * dep / 4; var rd = W.rod([x - w / 2 + 0.1, y + h / 2 + 0.02, tz], [x + w / 2 - 0.1, y + h / 2 + 0.02, tz], cols[d], 0.035, 0.7); tier.add(rd); }
        blocks.push({ box: box, e: e });
      }
      this.tiers.push({ g: tier, blocks: blocks, tw: new u.Tween(0) });
    }
    this.dl = DIMS.map(function (n, d) { return D.label('<div class="dimn">' + n + '</div>', 'b', u.V3(-5.6 + d * 2.6, -2.95, 1.1), 'unesco'); });
    this.ll = LEVELS.map(function (n, lv) { return D.label('<div class="lvl">' + (lv + 1) + ' · ' + n + '</div>', 'l', u.V3(5.2, -2.4 + lv * 0.95, -lv * 1.15), 'unesco'); });
    this.here = D.label('<div class="here">Aquí estamos: <b>5.1</b> de 10</div>', 'b', u.V3(-0.4, -4.05, 1.1), 'unesco');
  },
  step: function (id, k, now, fresh) {
    this.k = k;
    D.view({ pos: [0.6, 3.0, 15.5], tgt: [0.6, -1.4, -1], drift: 0.12 }, fresh ? 0 : 1.2);
    var self = this;
    this.tiers.forEach(function (T, lv) { T.tw.to(k >= 1 && (lv === 0 || k >= 2) ? 1 : 0, 1.2 + lv * 0.4, now); });
    this.dl.forEach(function (L) { L.show = k >= 1; }); this.ll.forEach(function (L) { L.show = k >= 2; }); this.here.show = k >= 3;
  },
  update: function (t) {
    var k = this.k;
    this.tiers.forEach(function (T, lv) {
      var v = T.tw.tick(t); T.g.visible = v > 0.01; T.g.position.y = (1 - v) * -1.5;
      var glow = k >= 3 ? (lv === 0 ? 0.32 + 0.1 * Math.sin(t * 3) : 0.05) : 0.14;
      T.blocks.forEach(function (B) { B.box.material.opacity = glow * v; B.e.material.opacity = (k >= 3 && lv > 0 ? 0.35 : 0.9) * v; });
    });
  }
});

/* ===== loose courses that never cross, then a route woven on real work ===== */
D.scene('cursos', {
  build: function (g) {
    var L = this.L = W.loom({ K: 26, M: 12, W: 8.6, H: 4.8, A: 0.07, r: 0.04, rw: 0.12, warpGlow: 0.05, weftGlow: 0.7,
      pattern: function (c, r) { return [C.rosa, C.cempa, C.jade][r % 3]; }, warpCol: function () { return C.dim; } });
    L.g.position.set(5.0, -0.9, 0); g.add(L.g);
    var rnd = LM.rng(19);
    L.wefts.forEach(function (m) {
      m.userData.lo = { p: u.V3((rnd() - 0.5) * 6, (rnd() - 0.5) * 4.5, (rnd() - 0.5) * 4), r: u.V3((rnd() - 0.5) * 1.4, (rnd() - 0.5) * 1.2, (rnd() - 0.5) * 1.6), s: 0.4 + rnd() * 0.3 };
    });
    this.wv = new u.Tween(0);
  },
  enter: function () { this.wv.set(0); },
  step: function (id, k, now, fresh) {
    this.k = k;
    D.view({ pos: [0.8, 0.4, 17], tgt: [0.8, -0.2, 0], drift: 0.2 }, fresh ? 0 : 1.2);
    this.wv.to(k >= 2 ? 1 : 0, 3.2, now);
  },
  update: function (t) {
    var w = this.wv.tick(t), k = this.k, L = this.L;
    L.wefts.forEach(function (m, j) {
      var lo = m.userData.lo, f = 1 - w;
      m.visible = true; m.geometry.setDrawRange(0, Infinity);
      m.position.set(lo.p.x * f + Math.sin(t * 0.4 + j) * 0.2 * f, lo.p.y * f + Math.cos(t * 0.3 + j) * 0.2 * f, lo.p.z * f);
      m.rotation.set(lo.r.x * f, lo.r.y * f + Math.sin(t * 0.2 + j) * 0.1 * f, lo.r.z * f);
      var sc = lo.s + (1 - lo.s) * w; m.scale.set(sc, 1, 1);
      m.material.uniforms.uDim.value = k === 0 ? 0.45 : 1;
    });
    L.warps.forEach(function (m) { m.visible = w > 0.05; m.material.uniforms.uDim.value = w; });
    L.bead.visible = false;
  }
});

/* ===== the route: a woven road in three stages, the AI thread thickening ===== */
D.scene('ruta', {
  build: function (g) {
    var stageOf = function (r) { return r < 20 ? 0 : r < 40 ? 1 : 2; };
    var L = this.L = W.loom({ K: 12, M: 60, W: 4.2, H: 42, A: 0.06, r: 0.04, rw: 0.1, warpGlow: 0.05, weftGlow: 0.55,
      pattern: function (c, r) { var s = stageOf(r), m = r % 5; return (s === 0 ? m === 0 : s === 1 ? m <= 1 : m <= 2) ? C.rosa : C.anil; },
      warpCol: function () { return C.dim; } });
    L.g.rotation.x = -Math.PI / 2; L.g.position.set(5.4, -1.6, -19); g.add(L.g);
    /* the AI thread running down the middle, thicker in each stage */
    var self = this; this.ai = [];
    [0.04, 0.075, 0.12].forEach(function (r, s) {
      var z0 = 2 - s * 14, z1 = z0 - 14, pts = [];
      for (var q = 0; q <= 40; q++) { var z = z0 + (z1 - z0) * q / 40; pts.push(u.V3(5.4 + Math.sin(z * 0.7) * 0.25, -1.35 + r, z)); }
      var geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, r, 8, false); W.colourTube(geo, function () { return C.rosa; });
      var m = new THREE.Mesh(geo, W.threadMat(0.7)); g.add(m); self.ai.push(m);
    });
    var names = ['1 · La IA como consultora', '2 · La IA como asistente', '3 · La IA como co-desarrolladora'];
    this.labs = names.map(function (n, s) { return D.label('<div class="stage">' + n + '</div>', 'r', u.V3(3.0, -1.3, -3 - s * 14), 'ruta'); });
  },
  step: function (id, k, now, fresh) {
    this.k = k;
    var V = [
      { pos: [2.0, 8.0, 11], tgt: [3.6, -1.6, -16] },
      { pos: [1.0, 3.4, 5.5], tgt: [3.4, -1.6, -8] },
      { pos: [1.0, 3.4, -8.5], tgt: [3.4, -1.6, -22] },
      { pos: [1.0, 3.4, -22.5], tgt: [3.4, -1.6, -36] }
    ][k];
    D.view({ pos: V.pos, tgt: V.tgt, drift: 0.12 }, fresh ? 0 : 2.0);
    this.labs.forEach(function (L, s) { L.show = k === s + 1; });
    this.ai.forEach(function (m, s) { m.visible = k === 0 || k >= s + 1; });
  },
  update: function (t) { this.ai.forEach(function (m, s) { m.material.uniforms.uGlow.value = 0.6 + 0.2 * Math.sin(t * 2 + s); }); }
});

/* ===== the rules of the craft: a semester woven week by week, without AI (añil) and with AI (rosa) ===== */
/* sixteen weeks; stage 1 (weeks 1-5) 3 of 5 weeks without AI, stage 2 (6-11) 2 of 6, stage 3 (12-16) 1 of 5 */
var SEM = [0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1];
D.SEM = SEM;
D.scene('oficio', {
  build: function (g) {
    var L = this.L = W.loom({ K: 28, M: 16, W: 6.8, H: 6.6, A: 0.07, r: 0.04, rw: 0.15, warpGlow: 0.06, weftGlow: 0.75,
      pattern: function (c, r) { return SEM[r] ? C.rosa : C.anil; }, warpCol: function () { return C.dim; } });
    L.g.position.set(5.6, -0.9, 0); L.g.rotation.y = -0.26; g.add(L.g);
    var anilBright = new THREE.Color(0x5b74ff);
    L.wefts.forEach(function (m, j) { if (!SEM[j]) m.material.uniforms.uTint.value.set(anilBright.r, anilBright.g, anilBright.b); });
    var self = this;
    this.labs = [['Etapa 1', 2], ['Etapa 2', 7.5], ['Etapa 3', 13]].map(function (s) {
      var row = s[1], y = -3.3 + (row + 0.5) * (6.6 / 16);
      var v = u.V3(-3.6, y, 0); return D.label('<div class="cap">' + s[0] + '</div>', 'r', function () { var p = v.clone(); L.g.localToWorld(p); return p.add(u.V3(-0.2, 0, 0)); }, 'oficio');
    });
    this.p = 0;
  },
  enter: function () { this.p = 0; },
  step: function (id, k, now, fresh) {
    this.k = k; this.t3 = now;
    D.view({ pos: [0.6, 0.2, 17], tgt: [0.6, -0.3, 0], drift: 0.15 }, fresh ? 0 : 1.2);
    this.labs.forEach(function (L) { L.show = k >= 3; });
  },
  update: function (t) {
    var k = this.k;
    this.p = k >= 3 ? (D.STATIC ? 16 : Math.min(16, (t - this.t3) * 2.4)) : 0;
    this.L.weave(this.p);
    this.L.warps.forEach(function (m) { m.material.uniforms.uDim.value = k >= 3 ? 1 : 0.55; });
  }
});

/* ===== Monday: a quiet cloth behind three columns ===== */
D.scene('lunes', {
  build: function (g) {
    var L = this.L = W.loom({ K: 40, M: 20, W: 26, H: 13, A: 0.07, r: 0.04, rw: 0.11, warpGlow: 0.04, weftGlow: 0.35,
      pattern: function (c, r) { return [C.rosa, C.cempa, C.jade][Math.floor(c / 14) % 3]; }, warpCol: function () { return C.dim; } });
    L.g.position.set(0, 0, -7); g.add(L.g);
    L.wefts.forEach(function (m) { m.material.uniforms.uDim.value = 0.13; });
    L.warps.forEach(function (m) { m.material.uniforms.uDim.value = 0.22; });
  },
  step: function (id, k, now, fresh) { D.view({ pos: [0, 0, 16], tgt: [0, 0, 0], drift: 0.3 }, fresh ? 0 : 1.2); },
  update: function (t) { this.L.g.rotation.y = Math.sin(t * 0.1) * 0.05; }
});
})();
