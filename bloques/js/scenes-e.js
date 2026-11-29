/* scenes-e.js: PAAL's support ladder, the threshold, and reading. */
(function () {
'use strict';
var D = window.D, W = D.W, u = D.u, C = D.C;

/* ===== the support ladder: five rungs, the length of each thread is the student's own work ===== */
var RUNGS = [
  ['Pista mínima', 4.25], ['Preguntas guía', 3.5], ['Solución parcial', 2.45], ['Paso a paso', 1.45], ['Solución completa', 0.3]
];
D.scene('escalera', {
  build: function (g) {
    var self = this, x0 = 3.7; this.r = [];
    RUNGS.forEach(function (R, i) {
      var y = 2.0 - i * 1.05, col = C.jade.clone().lerp(C.barro, i / 4);
      var h = W.hbar(col, { n: 7, R: 0.2, glow: 0.85 }); h.g.position.set(x0, y, 0); g.add(h.g);
      var o = { h: h, len: R[1], tw: new u.Tween(0), y: y };
      o.lab = D.label('<div class="gap">' + R[0] + '</div>', 'r', u.V3(x0 - 0.3, y, 0), 'escalera');
      self.r.push(o);
    });
    /* the side rails: the ladder itself */
    this.rail = W.rod([x0 - 0.12, 2.6, -0.3], [x0 - 0.12, -2.8, -0.3], C.dim.clone().lerp(C.cal, 0.3), 0.04, 0.25); g.add(this.rail);
    this.cap = D.label('<div class="cap">esfuerzo del estudiante →</div>', 'l', u.V3(x0, 2.75, 0), 'escalera');
    this.m1 = D.label('<div class="mark em-jade">Tutor de Turquía y Harvard</div>', 'l', u.V3(x0 + 0.25, 2.0 - 0.53, 0), 'escalera');
    this.m2 = D.label('<div class="mark em-barro">Chat libre de Turquía · examen −17%</div>', 'l', u.V3(x0 + 0.75, 2.0 - 4 * 1.05, 0), 'escalera');
  },
  enter: function () { this.r.forEach(function (o) { o.tw.set(0); }); },
  step: function (id, k, now, fresh) {
    this.k = k;
    D.view({ pos: [1.6, 0.0, 17], tgt: [1.6, -0.3, 0], drift: 0.12 }, fresh ? 0 : 1.2);
    this.r.forEach(function (o, i) { o.tw.to(k >= 1 ? o.len : 0, 1.0 + i * 0.25, now); o.lab.show = k >= 1; });
    this.cap.show = k >= 1; this.m1.show = this.m2.show = k >= 2; this.rail.visible = k >= 1;
  },
  update: function (t) {
    var k = this.k;
    this.r.forEach(function (o, i) {
      o.h.set(o.tw.tick(t));
      var lit = k < 2 || i <= 1 || i === 4;
      o.h.dim(lit ? 1 : 0.4);
    });
  }
});

/* ===== the threshold: a woven doorway between the ground worked by hand and the ground worked with AI ===== */
function floor(col, w, d) {
  var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Vector3(col.r, col.g, col.b) }, uOp: { value: 0 } },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: 'varying vec2 vUv;uniform vec3 uCol;uniform float uOp;void main(){vec2 q=fract(vUv*vec2(12.0,6.0));float l=max(step(.94,q.x),step(.9,q.y));' +
      'float e=smoothstep(0.0,0.25,vUv.y)*smoothstep(1.0,0.6,vUv.y);gl_FragColor=vec4(uCol*(0.25+0.9*l)*e,(0.35+0.5*l)*e*uOp);}',
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  m.rotation.x = -Math.PI / 2; return m;
}
D.scene('umbral', {
  build: function (g) {
    var cx = 7.4, self = this;
    this.door = new THREE.Group(); g.add(this.door);
    var j1 = W.skein(C.jade, { n: 9, R: 0.28, glow: 0.8 });   /* the threshold is built by hand: graphite */ j1.g.position.set(cx - 1.9, -2.4, 0); j1.set(3.7); this.door.add(j1.g);
    var j2 = W.skein(C.jade, { n: 9, R: 0.28, glow: 0.8 }); j2.g.position.set(cx + 1.9, -2.4, 0); j2.set(3.7); this.door.add(j2.g);
    var lin = W.hbar(C.jade, { n: 8, R: 0.26, glow: 0.8 }); lin.g.position.set(cx - 2.2, 1.35, 0); lin.set(4.4); this.door.add(lin.g);
    this.jambs = [j1, j2]; this.lin = lin;
    this.near = floor(C.anil, 9, 5); this.near.position.set(cx, -2.4, 2.5); g.add(this.near);
    this.far = floor(C.rosa, 9, 5); this.far.position.set(cx, -2.4, -2.5); g.add(this.far);
    this.sill = W.rod([cx - 2.2, -2.38, 0], [cx + 2.2, -2.38, 0], C.cal, 0.05, 0.9); g.add(this.sill);
    /* the thread beneath both grounds */
    var pts = []; for (var i = 0; i <= 50; i++) { var x = cx - 3.8 + i * 0.2; pts.push(u.V3(x, -2.75 + Math.sin(i * 0.5) * 0.05, 1.2 - i * 0.05)); }
    var geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.07, 8, false); W.colourTube(geo, function () { return C.cempa; });
    this.under = new THREE.Mesh(geo, W.threadMat(1.1)); g.add(this.under); this.underN = geo.index.count;
    this.tw = [new u.Tween(0), new u.Tween(0), new u.Tween(0)];
    this.l1 = D.label('<div class="mark em-anil">a mano, sin IA</div>', '', u.V3(cx - 0.3, -2.3, 3.2), 'umbral');
    this.l2 = D.label('<div class="mark em-rosa">con IA</div>', '', u.V3(cx, -1.2, -3.2), 'umbral');
    this.l3 = D.label('<div class="mark em-cempa">saber cuándo</div>', 't', u.V3(cx, 2.1, 0), 'umbral');
    this.l4 = D.label('<div class="mark em-cempa">leer</div>', 'l', u.V3(cx + 6.4, -2.75, -1.3), 'umbral');
  },
  enter: function () { this.tw.forEach(function (w) { w.set(0); }); },
  step: function (id, k, now, fresh) {
    this.k = k;
    D.view({ pos: [4.2, 1.8, 15], tgt: [5.4, -0.9, 0], drift: 0.12 }, fresh ? 0 : 1.2);
    this.tw[0].to(k >= 1 ? 1 : 0, 1.0, now); this.tw[1].to(k >= 2 ? 1 : 0, 1.2, now); this.tw[2].to(k >= 3 ? 1 : 0, 2.2, now);
    this.l1.show = k >= 1; this.l2.show = this.l3.show = k >= 2; this.l4.show = k >= 3;
  },
  update: function (t) {
    var a = this.tw[0].tick(t), b = this.tw[1].tick(t), c = this.tw[2].tick(t);
    this.near.material.uniforms.uOp.value = 0.15 + 0.85 * a;
    this.far.material.uniforms.uOp.value = 0.15 + 0.85 * b;
    var dg = 0.35 + 0.65 * b;
    this.jambs.forEach(function (j) { j.g.children.forEach(function (m) { m.material.uniforms.uDim.value = dg; }); j.g.rotation.y = t * 0.2; });
    this.lin.dim(dg);
    this.under.geometry.setDrawRange(0, Math.floor(this.underN * c / 6) * 6);
    this.under.visible = c > 0.01;
  }
});

/* ===== reading: an open book whose 100 lines are 100 fifteen-year-olds ===== */
D.scene('leer', {
  build: function (g) {
    var book = this.book = new THREE.Group(); book.position.set(6.0, -0.4, 0); g.add(book);
    var rnd = window.LM ? LM.rng(53) : Math.random, order = [], i;
    for (i = 0; i < 100; i++) order.push(i);
    for (i = 99; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var tmp = order[i]; order[i] = order[j]; order[j] = tmp; }
    this.lines = [];
    for (var pg = 0; pg < 2; pg++) {
      var page = new THREE.Group(); page.rotation.y = pg === 0 ? 0.32 : -0.32; book.add(page);
      for (var r = 0; r < 50; r++) {
        var idx = pg * 50 + r, len = 2.2 + rnd() * 0.6, y = 2.45 - r * 0.1;
        var x0 = pg === 0 ? -0.25 - len : 0.25, x1 = pg === 0 ? -0.25 : 0.25 + len;
        if (r % 10 === 9) { x1 = pg === 0 ? x1 : x0 + len * 0.55; if (pg === 0) x0 = x1 - len * 0.55; }
        var m = W.rod([x0, y, 0], [x1, y, 0], C.cal, 0.022, 0.3); page.add(m);
        this.lines.push({ m: m, rank: order.indexOf(idx), col: C.cal.clone() });
      }
    }
    book.add(W.rod([0, 2.6, 0.02], [0, -2.6, 0.02], C.dim.clone().lerp(C.cal, 0.4), 0.03, 0.4));
    this.cap = D.label('<div class="cap">cada renglón: 1 de cada 100 estudiantes de 15 años (PISA 2022)</div>', 'b', u.V3(6.0, -3.0, 0.6), 'leer');
  },
  step: function (id, k, now, fresh) {
    this.k = k; this.t1 = now;
    D.view({ pos: [2.6, 0.2, 15.5], tgt: [2.6, -0.3, 0], drift: 0.15 }, fresh ? 0 : 1.2);
    this.cap.show = k >= 1;
  },
  update: function (t) {
    var k = this.k, dt = D.STATIC ? 99 : t - this.t1;
    this.lines.forEach(function (L) {
      var target = C.cal, glow = 0.3;
      if (k >= 1) { if (L.rank < 53) { target = C.jade; glow = 0.75; } else { target = C.dim; glow = 0.08; } }
      if (k >= 2 && L.rank === 0) { target = C.cempa; glow = 1.4; }
      if (k >= 4 && L.rank < 53) { glow = 0.55 + 0.25 * Math.sin(t * 2 + L.rank); }
      L.col.lerp(target, D.STATIC ? 1 : Math.min(1, dt > L.rank * 0.012 ? 0.1 : 0));
      var mu = L.m.material.uniforms; mu.uTint.value.set(L.col.r, L.col.g, L.col.b); mu.uGlow.value = glow;
    });
    this.book.rotation.y = Math.sin(t * 0.15) * 0.06;
  }
});

/* ===== the PAAL consultant: seven tasks threaded top to bottom, a real consultation replayed beside them ===== */
var TASKS = ['Análisis del curso', 'Gramática de la IA', 'Ruta en tres etapas', 'Ritmo alterno', 'Especificación de los trabajos', 'Rúbricas de evaluación', 'Implementación'];
var CONSULTOR_URL = 'https://eamcmx.github.io/ProgressiveAI_workshop/';
D.scene('consultor', {
  build: function (g) {
    var self = this, x0 = 5.0; this.b = [];
    for (var i = 0; i < 7; i++) {
      var y = 2.3 - i * 0.78, x = x0 + (i % 2 ? 0.35 : -0.35);
      var bead = W.bead(C.cal, 0.2, 0.3); bead.position.set(x, y, 0); g.add(bead);
      var lab = D.label('<div class="mark"><span class="em-mute">' + (i + 1) + '</span> ' + TASKS[i] + '</div>', 'l', u.V3(x0 + 0.75, y, 0), 'consultor');
      this.b.push({ m: bead, lab: lab, lit: 0, col: C.cal.clone() });
      if (i > 0) { var p = this.b[i - 1].m.position; g.add(W.arc([p.x, p.y, 0], [x, y, 0], C.dim.clone().lerp(C.cal, 0.35), 0.035, 0.0, 0.35)); }
    }
    this.doc = D.label('<div class="mark em-jade">→ documento de transformación del curso</div>', 'l', u.V3(x0 - 0.35, 2.3 - 7 * 0.78 + 0.15, 0), 'consultor');
    this.shuttle = W.bead(C.cempa, 0.11, 1.4); g.add(this.shuttle);
  },
  step: function (id, k, now, fresh) {
    this.k = k; this.t1 = now;
    D.view({ pos: [1.6, 0.0, 17], tgt: [1.6, -0.3, 0], drift: 0.12 }, fresh ? 0 : 1.2);
    this.b.forEach(function (o) { o.lab.show = true; });
    this.doc.show = k >= 3;
  },
  onKey: function (key, id) {
    if (key === 'c' || key === 'C') { window.open(CONSULTOR_URL, '_blank'); return true; }
    return false;
  },
  update: function (t) {
    var k = this.k, dt = D.STATIC ? 99 : t - this.t1, self = this;
    this.b.forEach(function (o, i) {
      var target = 0.15;
      if (k >= 2 && i === 0) target = 1;
      if (k >= 3 && dt > i * 0.3) target = 1;
      o.lit = D.STATIC ? target : u.lerp(o.lit, target, 0.08);
      var col = (k >= 3 && i > 0) ? C.jade : C.cempa;
      var mu = o.m.material.uniforms;
      mu.uGlow.value = 0.2 + o.lit * (1.1 + (k === 2 && i === 0 ? 0.35 * Math.sin(t * 3) : 0));
      mu.uTint.value.set(u.lerp(0.55, col.r, o.lit), u.lerp(0.52, col.g, o.lit), u.lerp(0.62, col.b, o.lit));
      o.m.scale.setScalar(1 + o.lit * 0.3);
      o.lab.el.firstChild.style.opacity = (0.5 + 0.5 * o.lit).toFixed(2);
    });
    /* the shuttle runs down the thread while the reply is read (k = 2: to task 1; k = 3: through all seven) */
    var f = k < 2 ? 0 : (k === 2 ? 0 : Math.min(1, dt / 2.4));
    var seg = f * 6, a = Math.min(5, Math.floor(seg)), w = seg - a;
    var pa = this.b[a].m.position, pb = this.b[Math.min(6, a + 1)].m.position;
    this.shuttle.position.set(u.lerp(pa.x, pb.x, w), u.lerp(pa.y, pb.y, w), 0.25);
    this.shuttle.visible = k >= 2;
  }
});
})();
