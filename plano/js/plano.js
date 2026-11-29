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
