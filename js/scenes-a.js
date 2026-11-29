/* scenes-a.js: opening and the Mexico data scenes. */
(function () {
'use strict';
var D = window.D, W = D.W, u = D.u, C = D.C;

/* ===== the title loom: a cloth of stepped diamonds woven row by row ===== */
function diamonds(K, M) {
  var ring = [C.rosa, C.cempa, C.jade, null];
  return function (col, row) {
    if (row <= 1 || row >= M - 2) return C.cempa;
    if (row === 2 || row === M - 3) return C.rosa;
    if (row === 3 || row === M - 4) return null;
    var cy = (M - 1) / 2, period = 16, cx = Math.round((col - 8) / period) * period + 8;
    var d = Math.abs(col - cx) + Math.abs(row - cy) * 1.15;
    if (d > 11) return null;
    return ring[Math.floor(d / 3) % 4];
  };
}
D.scene('loom', {
  build: function (g) {
    this.L = W.loom({ K: 48, M: 32, W: 24, H: 16, A: 0.07, r: 0.045, rw: 0.13, warpGlow: 0.05, weftGlow: 0.62, pattern: diamonds(48, 32),
      warpCol: function (i) { return i % 2 ? C.anilDeep : C.dim; } });
    this.L.g.rotation.set(-0.16, -0.5, 0.05);
    this.L.g.position.set(9.6, -0.4, -1);
    g.add(this.L.g);
    this.p = 0; this.t0 = 0;
  },
  enter: function (id, k, now) { this.t0 = now; this.p = 0; this.mode = 'wait'; },
  step: function (id, k, now, fresh) {
    /* title: warp only until the first click, then about 90 s of weaving; closing: a quick re-weave that the
       second click completes; questions: complete */
    var m = id === 's-titulo' ? (k === 0 ? 'wait' : 'slow') : id === 's-tejido' ? (k === 0 ? 'fast' : 'done') : 'done';
    if (m !== this.mode) { this.mode = m; this.t0 = now; this.p0 = this.p; }
    if (id === 's-titulo' || (id === 's-tejido' && k === 0)) D.view({ pos: [-1.5, 0.8, 23], tgt: [2.2, 0.2, 0], drift: 0.35 }, fresh ? 0 : 1.6);
    else if (id === 's-tejido') D.view({ pos: [9.6, 2.5, 34], tgt: [9.6, -0.6, -1], drift: 0.3 }, 3.5);
    else if (id === 's-preguntas') D.view({ pos: [2.5, 1.0, 27], tgt: [5.8, -0.4, -1], drift: 0.4 }, fresh ? 0 : 2.5);
  },
  update: function (t, dt) {
    var M = this.L.M, e = t - this.t0, p0 = this.p0 || 0;
    if (D.STATIC) this.p = M;
    else if (this.mode === 'wait') this.p = 0;
    else if (this.mode === 'slow') this.p = Math.min(M, e * M / 90);
    else if (this.mode === 'fast') this.p = Math.min(M, e * 4);
    else this.p = Math.min(M, p0 + e * Math.max(12, (M - p0) / 1.5));
    this.L.weave(this.p);
    this.L.g.rotation.y = -0.42 + Math.sin(t * 0.11) * 0.04;
  }
});

/* ===== 470 mil docentes: one point = 100 people =====
   Left: teachers of higher education by contract (PAOES 2026-2030, tabla 13).
   Right: posgrado students by sostenimiento (PAOES tabla 1). */
var DOC = 469811, DOC_TC = 106098, DOC_ASIG = 332297, POS = 478382, POS_PUB = 162739;
D.scene('teachers', {
  build: function (g) {
    var nA = Math.round(DOC / 100), nB = Math.round(POS / 100), n = nA + nB;
    var nTC = Math.round(DOC_TC / 100), nAs = Math.round(DOC_ASIG / 100), nOt = nA - nTC - nAs, nPub = Math.round(POS_PUB / 100);
    var P = this.P = W.points(n); g.add(P.pts);
    var fr = P.geo.attributes.aFrom.array, to = P.geo.attributes.aTo.array, col = P.geo.attributes.aCol.array, sz = P.geo.attributes.aSize.array;
    var cols = 86, sp = 0.1, W8 = cols * sp, i, k;
    for (i = 0; i < n; i++) {
      /* from: a loose cloud */
      var a = Math.random() * Math.PI * 2, b = Math.acos(2 * Math.random() - 1), rr = 6 + Math.random() * 5;
      fr[i * 3] = Math.cos(a) * Math.sin(b) * rr * 1.5; fr[i * 3 + 1] = Math.cos(b) * rr * 0.8; fr[i * 3 + 2] = Math.sin(a) * Math.sin(b) * rr - 4;
      /* to: two woven blocks, teachers on the left (full time on top, then other, then by the hour), posgrado students on the right */
      var A = i < nA, j = A ? i : i - nA, c = j % cols, r = Math.floor(j / cols);
      /* two pages of an open book: each block turns 0.32 rad towards the viewer around its inner edge */
      var lx = c * sp + (r % 2 ? sp * 0.5 : 0), ang = 0.32;
      if (A) { var dxA = W8 - lx; to[i * 3] = -0.9 - dxA * Math.cos(ang); to[i * 3 + 2] = dxA * Math.sin(ang); }
      else { to[i * 3] = 0.9 + lx * Math.cos(ang); to[i * 3 + 2] = lx * Math.sin(ang); }
      to[i * 3 + 1] = 1.9 - r * sp;
      var cc = A ? (j < nTC ? C.jade : (j < nTC + nOt ? C.cal : C.cempa)) : (j < nPub ? C.cal : C.rosa);
      var sh = (A && j >= nTC && j < nTC + nOt ? 0.3 : 1) * (0.8 + 0.2 * Math.sin(r * 1.7)); col[i * 3] = cc.r * sh; col[i * 3 + 1] = cc.g * sh; col[i * 3 + 2] = cc.b * sh; sz[i] = 5.2;
    }
    ['aFrom', 'aTo', 'aCol', 'aSize'].forEach(function (nm) { P.geo.attributes[nm].needsUpdate = true; });
    P.geo.attributes.position.array.set(to); P.geo.attributes.position.needsUpdate = true;
    this.nA = nA; this.nB = nB;
    this.mix = new u.Tween(0);
    this.labA = D.label('<div class="tag"><span class="val em-cempa">469,811</span><small>docentes · <span class="em-jade">22.6% tiempo completo</span> · <span class="em-cempa">70.7% por asignatura</span></small></div>', 'b', u.V3(-4.9, -4.05, 1.3), 'teachers');
    this.labB = D.label('<div class="tag"><span class="val em-rosa">478,382</span><small>estudiantes de posgrado · <span class="em-rosa">2 de cada 3 en particulares</span></small></div>', 'b', u.V3(4.9, -4.05, 1.3), 'teachers');
  },
  enter: function (id, k, now) { this.mix.set(0); },
  step: function (id, k, now, fresh) {
    D.view({ pos: [0, 0.6, 22.5], tgt: [0, -0.7, 0], drift: 0.25 }, fresh ? 0 : 1.4);
    this.mix.to(k >= 1 ? 1 : 0, 2.8, now);
    this.labA.show = this.labB.show = k >= 1;
  },
  update: function (t) {
    this.P.u.uMix.value = this.mix.tick(t);
    this.P.pts.rotation.y = (1 - this.P.u.uMix.value) * t * 0.05;
  }
});

/* ===== Bastani et al. 2025: practice with AI against the exam without it ===== */
D.scene('bastani', {
  build: function (g) {
    var U = 1 / 25;                   /* one unit of height = 25 % */
    this.U = U;
    g.position.y = -1.2;
    var base = W.rod([-9.5, 0, 0], [9.5, 0, 0], C.cal, 0.025, 0.25); g.add(base);
    var groups = [
      { x: -6, name: 'Sin IA', sub: 'grupo de control', p: 0, e: 0 },
      { x: 0, name: 'GPT Base', sub: 'chat sin barreras', p: 48, e: -17 },
      { x: 6, name: 'GPT Tutor', sub: 'pistas, no respuestas', p: 127, e: 0 }
    ];
    var self = this; this.groups = groups;
    groups.forEach(function (G) {
      G.sp = W.skein(C.jade, { n: 9, R: 0.42 }); G.sp.g.position.set(G.x - 1.05, 0, 0); g.add(G.sp.g);
      G.se = W.skein(G.e < 0 ? C.barro : C.cempa, { n: 9, R: 0.42 }); G.se.g.position.set(G.x + 1.05, 0, 0); g.add(G.se.g);
      G.tp = new u.Tween(0); G.te = new u.Tween(0);
      G.lab = D.label('<div class="tag">' + G.name + '<small>' + G.sub + '</small></div>', 'b', u.V3(G.x, -2.95, 0), 'bastani');
      G.lp = D.label('<div class="val em-jade">' + (G.p ? '+' + G.p + '%' : '0') + '</div>', 't', function () { return u.V3(G.x - 1.05, Math.max(0, G.tp.v * U) + 0.35 - 1.2, 0); }, 'bastani');
      G.le = D.label('<div class="val ' + (G.e < 0 ? 'em-barro' : 'em-cempa') + '">' + (G.e < 0 ? '−17%' : (G.p ? '≈ 0' : '0')) + '</div>', G.e < 0 ? 'l' : 't',
        function () { return G.e < 0 ? u.V3(G.x + 1.75, G.te.v * U * 0.5 - 1.2, 0) : u.V3(G.x + 1.05, 0.35 - 1.2, 0); }, 'bastani');
    });
  },
  step: function (id, k, now, fresh) {
    D.view({ pos: [1.2, 1.2, 21.5], tgt: [1.2, 1.0, 0], drift: 0.15 }, fresh ? 0 : 1.4);
    var self = this;
    this.groups.forEach(function (G, i) {
      G.lab.show = true;
      G.tp.to(k >= 1 ? G.p : 0, 1.8 + i * 0.35, now);
      G.te.to(k >= 2 ? G.e : 0, 1.6, now);
      G.lp.show = k >= 1; G.le.show = k >= 2;
    });
  },
  update: function (t) {
    var U = this.U;
    this.groups.forEach(function (G) {
      G.sp.set(Math.max(0.02, G.tp.tick(t) * U));
      var e = G.te.tick(t) * U; G.se.set(Math.abs(e) < 0.02 ? 0.02 : e);
      G.sp.g.rotation.y = t * 0.25; G.se.g.rotation.y = -t * 0.25;
    });
  }
});
})();
