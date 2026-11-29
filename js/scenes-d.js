/* scenes-d.js: the slides added for the 60-minute version: the workshop clock, "better at what?", and time
   given back to teachers. */
(function () {
'use strict';
var D = window.D, W = D.W, u = D.u, C = D.C;

/* ===== the workshop: a one-minute clock woven row by row ===== */
var WORK_SECONDS = 60;
D.scene('taller', {
  build: function (g) {
    var cols = [C.jade, C.cempa, C.rosa, C.lila, C.barro, C.anil];
    var L = this.L = W.loom({ K: 34, M: 24, W: 8.4, H: 6.0, A: 0.07, r: 0.04, rw: 0.12, warpGlow: 0.05, weftGlow: 0.7,
      pattern: function (c, r) { return cols[Math.floor(r / 4) % cols.length]; }, warpCol: function () { return C.dim; } });
    L.g.position.set(5.6, -1.2, 0); L.g.rotation.y = -0.22; g.add(L.g);
    this.t1 = null;
  },
  enter: function () { this.t1 = null; },
  step: function (id, k, now, fresh) {
    this.k = k;
    D.view({ pos: [0.8, 0.2, 17], tgt: [0.8, -0.3, 0], drift: 0.15 }, fresh ? 0 : 1.2);
    if (k === 1 && this.t1 == null) this.t1 = now;
    if (k === 0) this.t1 = null;
  },
  update: function (t) {
    var M = this.L.M, k = this.k, left = WORK_SECONDS;
    if (D.STATIC) { this.L.weave(k >= 1 ? M : 0); return; }
    if (k >= 2) { this.L.weave(M); return; }
    if (k === 1 && this.t1 != null) {
      var e = Math.min(WORK_SECONDS, t - this.t1); left = WORK_SECONDS - e;
      this.L.weave(M * e / WORK_SECONDS);
    } else this.L.weave(0);
    var el = document.getElementById('taller-t');
    if (el) { var s = Math.ceil(left); el.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); el.classList.toggle('done', left <= 0); }
  }
});

/* ===== better at what? two rings of 100 beads: teachers 73, students 69 say their performance improved ===== */
D.scene('mejorar', {
  build: function (g) {
    var self = this; this.rings = [];
    [{ x: 0.2, v: 73, col: C.rosa, name: 'docentes' }, { x: 6.0, v: 69, col: C.jade, name: 'estudiantes' }].forEach(function (R, j) {
      var grp = new THREE.Group(); grp.position.set(R.x, -0.15, 0); g.add(grp);
      var beads = [];
      for (var i = 0; i < 100; i++) {
        var a = Math.PI / 2 - (i / 100) * Math.PI * 2, rr = 1.75 + (i % 2) * 0.18;
        var b = W.bead(R.col, 0.09, 0.2); b.position.set(Math.cos(a) * rr, Math.sin(a) * rr, 0); grp.add(b);
        beads.push(b);
      }
      var o = { grp: grp, beads: beads, v: R.v, col: R.col, tw: new u.Tween(0) };
      o.lab = D.label('<div class="tag"><span class="val" style="color:#' + R.col.getHexString() + '">' + R.v + '%</span><small>de los ' + R.name + '<br>dice que mejoró</small></div>', '', u.V3(R.x, -0.15, 0), 'mejorar');
      self.rings.push(o);
    });
  },
  enter: function () { this.rings.forEach(function (o) { o.tw.set(0); }); },
  step: function (id, k, now, fresh) {
    this.k = k;
    D.view({ pos: [2.2, 0.0, 17], tgt: [2.2, -0.4, 0], drift: 0.15 }, fresh ? 0 : 1.2);
    this.rings.forEach(function (o, j) { o.tw.to(k >= 1 ? o.v : 0, 2.2 + j * 0.3, now); o.lab.show = k >= 1; });
  },
  update: function (t) {
    var k = this.k;
    this.rings.forEach(function (o, j) {
      var n = o.tw.tick(t);
      o.beads.forEach(function (b, i) {
        var on = i < n, m = b.material.uniforms;
        m.uGlow.value = on ? 0.95 : 0.08; m.uDim.value = on ? 1 : 0.35;
        var s = on ? 1.25 : 0.8; b.scale.setScalar(s);
      });
      o.grp.rotation.z = Math.sin(t * 0.2 + j) * 0.04;
      /* when the Turkey reminder comes in, the rings dim a little: a feeling, not a measure */
      o.grp.children.forEach(function (b) { b.material.uniforms.uDim.value *= k >= 2 ? 0.6 : 1; });
    });
  }
});

/* ===== time given back: what Mexican teachers produce, then the EEF minutes ===== */
D.scene('tiempo', {
  build: function (g) {
    var self = this, x0 = 1.6;
    function bar(col, y, name, valTxt, scale) {
      var h = W.hbar(col, { n: 6, R: 0.17, glow: 0.85 }); h.g.position.set(x0, y, 0); g.add(h.g);
      var o = { h: h, tw: new u.Tween(0), y: y, scale: scale };
      o.lab = D.label('<div class="cap" style="text-align:left">' + name + '</div>', 'l', u.V3(x0, y + 0.42, 0), 'tiempo');
      o.val = D.label('<div class="val" style="font-size:40px">' + valTxt + '</div>', 'l', function () { return u.V3(x0 + o.tw.v * scale + 0.25, y, 0); }, 'tiempo');
      return o;
    }
    this.mx = [bar(C.rosa, 0.6, 'Docentes que produjeron textos con IA', '76%', 0.062), bar(C.lila, -0.7, 'Docentes que produjeron imágenes con IA', '52%', 0.062)];
    this.mx[0].v = 76; this.mx[1].v = 52;
    this.ee = [bar(C.dim.clone().lerp(C.cal, 0.35), 0.6, 'Planeación semanal sin IA', '81.5 min', 0.062), bar(C.jade, -0.7, 'Planeación semanal con ChatGPT y una guía', '56.2 min · −31%', 0.062)];
    this.ee[0].v = 81.5; this.ee[1].v = 56.2;
  },
  step: function (id, k, now, fresh) {
    this.k = k;
    D.view({ pos: [1.6, -0.2, 16.5], tgt: [1.6, -0.2, 0], drift: 0.12 }, fresh ? 0 : 1.2);
    this.mx.forEach(function (o, i) { var on = k === 1; o.tw.to(on ? o.v : 0, 1.6 + i * 0.3, now); o.lab.show = o.val.show = on; });
    this.ee.forEach(function (o, i) { var on = k >= 2; o.tw.to(on ? o.v : 0, 1.8 + i * 0.4, now); o.lab.show = o.val.show = on; });
  },
  update: function (t) {
    this.mx.concat(this.ee).forEach(function (o) { var v = o.tw.tick(t); o.h.set(v * o.scale); });
  }
});
})();
