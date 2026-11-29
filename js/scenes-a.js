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
/* (scene «loom» removed: the paper version draws this slide in SVG) */

/* ===== 470 mil docentes: one point = 100 people =====
   Left: teachers of higher education by contract (PAOES 2026-2030, tabla 13).
   Right: posgrado students by sostenimiento (PAOES tabla 1). */
var DOC = 469811, DOC_TC = 106098, DOC_ASIG = 332297, POS = 478382, POS_PUB = 162739;
/* (scene «teachers» removed: the paper version draws this slide in SVG) */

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
      G.sp = W.skein(C.cempa, { n: 9, R: 0.42 });   /* practice with AI: blue */ G.sp.g.position.set(G.x - 1.05, 0, 0); g.add(G.sp.g);
      G.se = W.skein(G.e < 0 ? C.barro : C.jade, { n: 9, R: 0.42 });   /* exam without AI: graphite */ G.se.g.position.set(G.x + 1.05, 0, 0); g.add(G.se.g);
      G.tp = new u.Tween(0); G.te = new u.Tween(0);
      G.lab = D.label('<div class="tag">' + G.name + '<small>' + G.sub + '</small></div>', 'b', u.V3(G.x, -2.95, 0), 'bastani');
      G.lp = D.label('<div class="val em-cempa">' + (G.p ? '+' + G.p + '%' : '0') + '</div>', 't', function () { return u.V3(G.x - 1.05, Math.max(0, G.tp.v * U) + 0.35 - 1.2, 0); }, 'bastani');
      G.le = D.label('<div class="val ' + (G.e < 0 ? 'em-barro' : 'em-jade') + '">' + (G.e < 0 ? '−17%' : (G.p ? '≈ 0' : '0')) + '</div>', G.e < 0 ? 'l' : 't',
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
