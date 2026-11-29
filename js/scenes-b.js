/* scenes-b.js: the room, the live model, the survey, the mirror, the six threads, the audit, the assessment map,
   the detectors. */
(function () {
'use strict';
var D = window.D, W = D.W, u = D.u, C = D.C;
function shuffle(n, seed) { var r = window.LM ? LM.rng(seed) : Math.random, a = []; for (var i = 0; i < n; i++) a.push(i); for (i = n - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function fmtPct(p) { return (Math.round(p * 1000) / 10).toFixed(1).replace(/\.0$/, '') + '%'; }

/* ===== the room: 100 seats seen from the stage; the presenter keys in how many raised a hand ===== */
D.scene('sala', {
  build: function (g) {
    var rows = [10, 12, 13, 14, 15, 17, 19], seats = [], self = this;
    var S0 = u.V3(-4.6, -2.9, 3.2);
    rows.forEach(function (n, r) {
      var R = 2.3 + r * 0.66;
      for (var i = 0; i < n; i++) {
        var th = (-0.95 + 1.9 * (i + 0.5) / n);
        var p = S0.clone().add(u.V3(R * Math.sin(th), r * 0.46, -R * Math.cos(th)));
        var seat = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.09, 0.26), new THREE.MeshStandardMaterial({ color: 0x2b2660, roughness: 0.7 }));
        seat.position.copy(p); seat.rotation.y = -th; g.add(seat);
        var back = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.24, 0.05), seat.material);
        back.position.copy(p).add(u.V3(-Math.sin(th) * 0.14, 0.14, Math.cos(th) * -0.14)); back.rotation.y = -th; g.add(back);
        var b = W.bead(C.cal, 0.095, 0.3); b.position.copy(p).add(u.V3(0, 0.22, 0)); g.add(b);
        seats.push({ b: b, lit: 0 });
      }
    });
    this.seats = seats; this.order = shuffle(100, 7); this.target = 0; this.shown = 0; this.typed = null;
    /* comparison bars, right side */
    var cmp = this.cmp = new THREE.Group(); cmp.position.set(0.9, -1.6, 2.5); g.add(cmp);
    this.bars = [
      { col: C.jade, name: 'Docentes de superior', v: 0.60, y: 0.7 },
      { col: C.rosa, name: 'Estudiantes de superior', v: 0.66, y: -0.3 }
    ];
    this.bars.forEach(function (B) {
      B.h = W.hbar(B.col, { n: 6, R: 0.15 }); B.h.g.position.set(0, B.y, 0); cmp.add(B.h.g); B.tw = new u.Tween(0);
      B.lab = D.label('<div class="cap" style="text-align:left">' + B.name + '</div>', 'l', u.V3(0.9, B.y - 1.6 + 0.4, 2.5), 'sala');
      B.val = D.label('<div class="val" style="font-size:40px">0%</div>', 'l', function () { return u.V3(0.9 + B.tw.v * 4.2 + 0.25, B.y - 1.6, 2.5); }, 'sala');
    });
  },
  enter: function (id) { this.target = 0; this.t0 = 0; this.seats.forEach(function (s) { s.lit = 0; }); },
  /* no audience input (the talk is given over Zoom): slide 2 lights the national 60 on click 1,
     slide 19 lights the 77 that know no rule as soon as it opens */
  refresh: function (now) {
    var id = this.id, k = this.k;
    var showCmp = (id === 's-sala' && k >= 1) || (id === 's-reglas' && k === 0);
    var target = id === 's-sala' ? (k >= 1 ? 60 : 0) : 77;
    if (target !== this.target) { this.target = target; this.t0 = now; }
    this.cmp.visible = !(id === 's-reglas' && k >= 1);
    if (id === 's-reglas') { this.bars[0].lab.el.firstChild.textContent = 'Docentes de IES públicas que no conocen ninguna norma'; this.bars[0].v = 0.767; this.bars[0].val.el.firstChild.textContent = '77%'; }
    else { this.bars[0].lab.el.firstChild.textContent = 'Docentes de superior, cada semana'; this.bars[0].v = 0.60; this.bars[0].val.el.firstChild.textContent = '60%'; this.bars[1].lab.el.firstChild.textContent = 'Estudiantes de superior, cada semana'; this.bars[1].val.el.firstChild.textContent = '66%'; }
    this.bars.forEach(function (B, i) { var on = showCmp && !(id === 's-reglas' && i === 1); B.lab.show = B.val.show = on; B.tw.to(on ? B.v : 0, 1.4 + i * 0.3, now); });
  },
  step: function (id, k, now, fresh) {
    if (fresh) this.enter(id);
    this.id = id; this.k = k;
    var dim = id === 's-reglas' && k >= 1;
    D.view(dim ? { pos: [0.8, 2.4, 13.5], tgt: [0.8, -1.0, -2], drift: 0.15 } : { pos: [0.4, 2.2, 12.5], tgt: [0.4, -1.0, -2], drift: 0.15 }, fresh ? 0 : 1.6);
    this.refresh(now);
  },
  update: function (t) {
    var n = Math.min(this.target, D.STATIC ? this.target : Math.floor((t - (this.t0 || 0)) * 45));
    for (var i = 0; i < 100; i++) {
      var s = this.seats[this.order[i]], on = i < n;
      s.lit = D.STATIC ? (on ? 1 : 0) : u.lerp(s.lit, on ? 1 : 0, 0.15);
      var m = s.b.material.uniforms; m.uGlow.value = 0.15 + s.lit * 1.1;
      m.uTint.value.set(u.lerp(0.55, C.cempa.r, s.lit), u.lerp(0.52, C.cempa.g, s.lit), u.lerp(0.62, C.cempa.b, s.lit));
      s.b.scale.setScalar(1 + s.lit * 0.35);
    }
    this.bars.forEach(function (B) { B.h.set(B.tw.tick(t) * 4.2); });
  }
});

/* ===== the live language model ===== */
D.scene('loro', {
  build: function (g) {
    this.g = g; this.arcs = []; this.order = 1; this.seed = 11; this.state = null;
    /* drifting dim specks: the words it has read */
    var P = this.P = W.points(900), fr = P.geo.attributes.aFrom.array, to = P.geo.attributes.aTo.array, col = P.geo.attributes.aCol.array, sz = P.geo.attributes.aSize.array;
    for (var i = 0; i < 900; i++) {
      var x = (Math.random() - 0.5) * 30, y = (Math.random() - 0.5) * 16, z = -4 - Math.random() * 10;
      fr[i * 3] = to[i * 3] = x; fr[i * 3 + 1] = to[i * 3 + 1] = y; fr[i * 3 + 2] = to[i * 3 + 2] = z;
      var c = [C.rosa, C.cempa, C.jade, C.lila][i % 4]; col[i * 3] = c.r * 0.5; col[i * 3 + 1] = c.g * 0.5; col[i * 3 + 2] = c.b * 0.5; sz[i] = 4;
    }
    ['aFrom', 'aTo', 'aCol', 'aSize'].forEach(function (nm) { P.geo.attributes[nm].needsUpdate = true; });
    P.u.uMix.value = 1; g.add(P.pts);
    this.anchorPos = u.V3(-2.6, -0.4, 0);
    this.anchor = D.label('<div class="lm-word lm-anchor">la</div>', 'r', this.anchorPos, 'loro');
    this.cands = [];
    for (var k = 0; k < 6; k++) {
      var pos = u.V3(3.4, 1.9 - k * 0.72, 0);
      this.cands.push({ pos: pos, lab: D.label('<div class="lm-word"><b></b><span></span></div>', 'l', pos, 'loro') });
    }
    var self = this;
    window.addEventListener('load', function () {
      var a = document.getElementById('lm-stats');
      if (a && window.LM) a.textContent = LM.nWords.toLocaleString('es-MX') + ' palabras leídas · ' + LM.vocab.toLocaleString('es-MX') + ' palabras distintas';
    });
  },
  setFan: function (from, d, picked, now) {
    var self = this;
    this.arcs.forEach(function (m) { self.g.remove(m); m.geometry.dispose(); m.material.dispose(); });
    this.arcs = [];
    var top = d.slice(0, 6);
    if (picked && !top.some(function (x) { return x.w === picked; })) { var pk = d.filter(function (x) { return x.w === picked; })[0]; if (pk) top[5] = pk; }
    this.anchor.el.firstChild.textContent = LM.show(from);
    this.cands.forEach(function (c, i) {
      var x = top[i];
      c.lab.show = !!x;
      if (!x) return;
      var isP = picked && x.w === picked;
      c.lab.el.firstChild.className = 'lm-word' + (isP ? ' lm-pick' : '');
      c.lab.el.firstChild.firstChild.textContent = LM.show(x.w);
      c.lab.el.firstChild.lastChild.textContent = ' ' + fmtPct(x.p);
      var r = 0.012 + Math.sqrt(x.p) * 0.11;
      var m = W.arc(self.anchorPos.clone().add(u.V3(0.25, 0, 0)), c.pos.clone().add(u.V3(-0.15, 0, 0)), isP ? C.cempa : (i % 2 ? C.rosa : C.jade), r, (c.pos.y - self.anchorPos.y) * 0.15, isP ? 1.2 : 0.5);
      self.g.add(m); self.arcs.push(m);
    });
  },
  showLa: function (now) {
    var d = LM.after('la');
    this.setFan('la', d, null, now);
    var box = document.getElementById('lm-la');
    if (box) box.textContent = 'Después de «la» (' + LM.count('la') + ' veces en el guion)';
  },
  newSentence: function (now) {
    this.prefix = this.prefix || ['la']; this.lineId = this.lineId || 'lm-line';
    this.sent = LM.sentenceFrom(this.prefix, this.order, this.seed, 22); this.idx = -1; this.tNext = now + 0.4; this.hold = 0;
    var line = document.getElementById(this.lineId); if (line) line.textContent = LM.join(this.prefix);
    var ord = document.getElementById('lm-order'); if (ord) ord.textContent = this.order === 1 ? 'mira 1 palabra hacia atrás' : 'mira 2 palabras hacia atrás';
  },
  step: function (id, k, now, fresh) {
    this.k = k; this.id = id;
    if (id === 's-dato') return this.stepDato(k, now, fresh);
    this.prefix = ['la']; this.lineId = 'lm-line';
    this.anchorPos.set(-2.6, -0.4, 0); this.cands.forEach(function (c, i) { c.pos.set(3.4, 1.9 - i * 0.72, 0); });
    D.view({ pos: [-1.2, 0.2, 15], tgt: [-1.2, 0.2, 0], drift: 0.12 }, fresh ? 0 : 1.2);
    this.anchor.show = k >= 1 && k <= 3;
    if (k === 1) { this.showLa(now); }
    if (!D.demoSeed) D.demoSeed = LM.demoSeed();
    if (k === 2 || k === 3) { this.order = k === 2 ? 1 : 2; this.seed = D.demoSeed; this.newSentence(now); }
    if (k === 0 || k === 4) { this.cands.forEach(function (c) { c.lab.show = false; }); this.setFan('', [], null, now); this.anchor.show = false; }
    if (D.STATIC && (k === 2 || k === 3)) { this.runAll(); }
  },
  runAll: function () {
    var s = this.sent, last = s[s.length - 1];
    this.idx = s.length - 1;
    var line = document.getElementById(this.lineId); if (line) line.textContent = LM.join(this.prefix.concat(s.map(function (x) { return x.w; })));
    this.setFan(last.from, last.d, last.w, 0);
  },
  /* "true or false": two endings for the same opening, found by pattern when the deck loads */
  stepDato: function (k, now, fresh) {
    if (!this.datoSeeds) {
      var pre = LM.tokens('el 60 por ciento de los docentes');
      this.datoPre = pre;
      this.datoSeeds = [LM.findSeed(pre, 2, /docentes (dijo usarla por lo menos una vez a la semana|la usa cada semana)\.$/, 3000), LM.findSeed(pre, 2, /necesita cursos sobre inteligencia artificial\.$/, 3000)];
      D.datoSeeds = this.datoSeeds;
    }
    this.anchorPos.set(3.2, -0.6, 0); this.cands.forEach(function (c, i) { c.pos.set(6.4, 1.4 - i * 0.78, 0); });
    D.view({ pos: [1.5, 0.2, 15], tgt: [1.5, 0.2, 0], drift: 0.12 }, fresh ? 0 : 1.2);
    this.prefix = this.datoPre; this.order = 2;
    var A = this.datoSeeds[0], B = this.datoSeeds[1];
    var la = document.getElementById('dato-a'), lb = document.getElementById('dato-b');
    if (k <= 0) { this.sent = null; this.anchor.show = false; this.cands.forEach(function (c) { c.lab.show = false; }); this.setFan('', [], null, now); }
    if (k >= 2 && la && A) la.textContent = A.text;
    if (k === 1 && A) { this.lineId = 'dato-a'; this.seed = A.seed; this.newSentence(now); this.anchor.show = true; }
    if (k === 2 && B) { this.lineId = 'dato-b'; this.seed = B.seed; this.newSentence(now); this.anchor.show = true; }
    if (k >= 3) { if (lb && B) lb.textContent = B.text; this.sent = null; this.anchor.show = false; this.cands.forEach(function (c) { c.lab.show = false; }); this.setFan('', [], null, now); }
    if (D.STATIC && (k === 1 || k === 2)) this.runAll();
  },
  onKey: function (key, id) {
    if (id !== 's-loro' || (this.k !== 2 && this.k !== 3)) return false;
    if (key === 'r' || key === 'R') { this.seed++; this.newSentence(D.now); return true; }
    if (key === '1' || key === '2') { this.order = +key; this.newSentence(D.now); return true; }
    return false;
  },
  update: function (t) {
    this.P.pts.rotation.y = Math.sin(t * 0.05) * 0.08;
    var gen = this.id === 's-dato' ? (this.k === 1 || this.k === 2) : (this.k === 2 || this.k === 3);
    if (gen && this.sent && !D.STATIC) {
      if (t >= this.tNext) {
        if (this.idx < this.sent.length - 1) {
          this.idx++;
          var st = this.sent[this.idx];
          this.setFan(st.from, st.d, st.w, t);
          var line = document.getElementById(this.lineId);
          if (line) line.textContent = LM.join(this.prefix.concat(this.sent.slice(0, this.idx + 1).map(function (x) { return x.w; })));
          this.tNext = t + 1.05;
        } else if (this.id === 's-dato') { this.tNext = 1e9; }
        else if (!this.hold) { this.hold = t + 3.5; this.tNext = this.hold; }
        else { this.hold = 0; this.seed++; this.newSentence(t); this.tNext = t + 0.6; }
      }
    }
  }
});

/* ===== ENIAG: 2,900 institutions as the beads of a spindle whorl, spinning a thread ===== */
D.scene('eniag', {
  build: function (g) {
    var n = 2900, P = this.P = W.points(n), fr = P.geo.attributes.aFrom.array, to = P.geo.attributes.aTo.array, col = P.geo.attributes.aCol.array, sz = P.geo.attributes.aSize.array;
    var ga = Math.PI * (3 - Math.sqrt(5));
    for (var i = 0; i < n; i++) {
      var r = 3.9 * Math.sqrt((i + 0.5) / n), a = i * ga;
      to[i * 3] = Math.cos(a) * r; to[i * 3 + 1] = Math.sin(a) * r; to[i * 3 + 2] = 0;
      fr[i * 3] = (Math.random() - 0.5) * 24; fr[i * 3 + 1] = (Math.random() - 0.5) * 14; fr[i * 3 + 2] = -6 + Math.random() * 8;
      var c = r < 1.3 ? C.rosa : r < 2.6 ? C.cempa : C.jade; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; sz[i] = 6.5;
    }
    ['aFrom', 'aTo', 'aCol', 'aSize'].forEach(function (nm) { P.geo.attributes[nm].needsUpdate = true; });
    this.whorl = new THREE.Group(); this.whorl.add(P.pts); this.whorl.position.set(4.6, -0.4, 0); this.whorl.rotation.x = -0.55; g.add(this.whorl);
    /* the spindle and the spun thread */
    var pts = [], k; for (k = 0; k <= 60; k++) { var t = k / 60; pts.push(u.V3(4.6 + t * 4.5 + Math.sin(t * 7) * 0.25, -0.4 + Math.sin(t * 2.4) * 3.6 + t * 2.5, 0.6 + t * 1.5)); }
    var geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.045, 6, false); W.colourTube(geo, function (t) { return C.rosa.clone().lerp(C.cempa, t); });
    this.thread = new THREE.Mesh(geo, W.threadMat(0.9)); g.add(this.thread);
    this.mix = new u.Tween(0);
  },
  enter: function () { this.mix.set(0); },
  step: function (id, k, now, fresh) {
    D.view({ pos: [0.4, 0.6, 18], tgt: [0.4, 0, 0], drift: 0.2 }, fresh ? 0 : 1.4);
    this.mix.to(k >= 1 ? 1 : 0, 2.6, now);
  },
  update: function (t) {
    this.P.u.uMix.value = this.mix.tick(t);
    this.P.pts.rotation.z = -t * 0.12;
    this.thread.visible = this.mix.v > 0.9;
  }
});

/* ===== the mirror: 5.1 of 10, 91 of 100, 3 of 4 ===== */
D.scene('espejo', {
  build: function (g) {
    var self = this; this.panels = [];
    /* 1: a ruler of ten woven cells, filled to 5.1 */
    var p1 = new THREE.Group(); p1.position.set(-5.5, -0.6, 0); g.add(p1);
    for (var i = 0; i < 10; i++) {
      var f = Math.max(0, Math.min(1, 5.1 - i));
      var cell = W.hbar(C.dim, { n: 5, R: 0.2 }); cell.g.position.set(-2.1 + i * 0.42, 0, 0); cell.set(0.37); cell.dim(0.6); p1.add(cell.g);
      if (f > 0) { var fill = W.hbar(C.rosa, { n: 6, R: 0.24, glow: 0.9 }); fill.g.position.set(-2.1 + i * 0.42, 0, 0.02); fill.set(0.37 * f); p1.add(fill.g); }
    }
    /* 2: one hundred threads, 91 lit */
    var p2 = new THREE.Group(); p2.position.set(0, -0.6, 0); g.add(p2);
    var ord = shuffle(100, 3);
    for (i = 0; i < 100; i++) {
      var on = ord[i] < 91, x = -1.8 + (i % 10) * 0.4, y = -1.8 + Math.floor(i / 10) * 0.4;
      var t = W.rod([x, y - 0.13, 0], [x, y + 0.13, 0], on ? C.jade : C.dim, on ? 0.05 : 0.035, on ? 0.9 : 0.1); p2.add(t);
    }
    /* 3: four people, three without a rule they know */
    var p3 = new THREE.Group(); p3.position.set(5.6, -0.6, 0); g.add(p3);
    for (i = 0; i < 4; i++) {
      var lit = i === 3, cc = lit ? C.cempa : C.dim, x3 = -1.65 + i * 1.1;
      var head = W.bead(cc, 0.26, lit ? 1.0 : 0.15); head.position.set(x3, 0.75, 0); p3.add(head);
      var body = W.skein(cc, { n: 7, R: 0.3, glow: lit ? 0.9 : 0.12 }); body.g.position.set(x3, -1.3, 0); body.set(1.6); p3.add(body.g);
    }
    [p1, p2, p3].forEach(function (p, i) { p.visible = false; self.panels.push({ g: p, op: new u.Tween(0) }); });
    this.labs = [
      D.label('<div class="tag"><span class="val em-rosa">5.1</span><small>dominio autopercibido, de 10</small></div>', 'b', u.V3(-5.5, -2.9, 0), 'espejo'),
      D.label('<div class="tag"><span class="val em-jade">91%</span><small>de los docentes pide cursos de IA</small></div>', 'b', u.V3(0, -2.9, 0), 'espejo'),
      D.label('<div class="tag"><span class="val em-cempa">3 de 4</span><small>no conocen ninguna norma de su institución</small></div>', 'b', u.V3(5.6, -2.9, 0), 'espejo')
    ];
  },
  step: function (id, k, now, fresh) {
    D.view({ pos: [0, 0.0, 16], tgt: [0, -0.7, 0], drift: 0.15 }, fresh ? 0 : 1.2);
    this.panels.forEach(function (p, i) { p.g.visible = k >= i + 1; p.op.to(k >= i + 1 ? 1 : 0, 0.9, now); });
    this.labs.forEach(function (L, i) { L.show = k >= i + 1; });
  },
  update: function (t) {
    this.panels.forEach(function (p, i) { var s = 0.6 + 0.4 * u.easeOut(p.op.tick(t)); p.g.scale.setScalar(s); p.g.rotation.y = Math.sin(t * 0.3 + i) * 0.12; });
  }
});

/* ===== six threads, six challenges ===== */
D.scene('desafios', {
  build: function (g) {
    var cols = [C.jade, C.cempa, C.rosa, C.lila, C.barro, C.anil], self = this; this.th = [];
    var names = ['Entender la máquina', 'Evaluar de otra manera', 'Aprender, no solo entregar', 'Cerrar brechas', 'Reglas claras', 'Formar a los formadores'];
    cols.forEach(function (c, i) {
      var y = 1.6 - i * 1.0, pts = [];
      for (var s = 0; s <= 80; s++) { var x = -13 + s * 0.33; pts.push(u.V3(x, y + Math.sin(x * 0.5 + i) * 0.18, Math.cos(x * 0.4 + i * 2) * 0.6)); }
      var geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 240, 0.09, 8, false); W.colourTube(geo, function () { return c; });
      var m = new THREE.Mesh(geo, W.threadMat(0.85)); g.add(m);
      self.th.push({ m: m, n: geo.index.count, tw: new u.Tween(0) });
      self.th[i].lab = D.label('<div class="chal"><b>' + (i + 1) + '</b> ' + names[i] + '</div>', 'l', u.V3(-7.6, y + 0.02, 0.4), 'desafios');
    });
  },
  step: function (id, k, now, fresh) {
    D.view({ pos: [0.5, 0, 17], tgt: [0.5, 0, 0], drift: 0.2 }, fresh ? 0 : 1.2);
    this.th.forEach(function (T, i) { T.tw.to(1, 1.2 + i * 0.25, now - (fresh ? 0 : 0)); T.lab.show = k >= 1; });
  },
  enter: function () { this.th.forEach(function (T) { T.tw.set(0); }); },
  update: function (t) {
    this.th.forEach(function (T, i) { var v = T.tw.tick(t); T.m.geometry.setDrawRange(0, Math.floor(T.n * v / 6) * 6); T.m.position.y = Math.sin(t * 0.6 + i) * 0.05; });
  }
});

/* ===== the audit: 21 first drafts, and the tick that is always printed ===== */
var DRAFTS = [
  /* ctx: a = written with the course instructions, p = plain chat. bad = a wrong result with no warning. trap = printed a value for 1541 in base 4 */
  ['a', 'conv', 0, 0], ['a', 'conv', 0, 0], ['a', 'conv', 0, 0], ['a', 'conv', 0, 0], ['a', 'conv', 0, 0], ['a', 'conv', 0, 0],
  ['a', 'mult', 0, 0], ['a', 'mult', 0, 0], ['a', 'mult', 0, 0],
  ['p', 'conv', 1, 0], ['p', 'conv', 1, 0], ['p', 'conv', 1, 0], ['p', 'conv', 1, 1], ['p', 'conv', 1, 0], ['p', 'conv', 1, 0],
  ['p', 'conv', 0, 0], ['p', 'conv', 0, 0], ['p', 'conv', 0, 0],
  ['p', 'mult', 1, 0], ['p', 'mult', 1, 0], ['p', 'mult', 0, 0]
];
D.DRAFTS = DRAFTS;
D.scene('palomita', {
  build: function (g) {
    var self = this; this.d = [];
    DRAFTS.forEach(function (row, i) {
      var sk = W.skein(C.cal, { n: 5, R: 0.09, r: 0.03, glow: 0.4 }); sk.set(1.7); g.add(sk.g);
      self.d.push({ row: row, sk: sk, p: new THREE.Vector3(), from: new THREE.Vector3(), to: new THREE.Vector3(), t0: 0, col: C.cal.clone(), colTo: C.cal.clone() });
    });
    this.lA = D.label('<div class="tag">Con las instrucciones del curso<small><b class="em-jade">0 de 9</b> con error silencioso</small></div>', 't', u.V3(4.6, 0.75, 0), 'palomita');
    this.lP = D.label('<div class="tag">En un chat sin contexto<small><b class="em-barro">8 de 12</b> con error silencioso</small></div>', 't', u.V3(8.35, 0.75, 0), 'palomita');
    this.lC = D.label('<div class="cap">15 convertidores · 6 multiplicadores</div>', 't', u.V3(6.8, 0.75, 0), 'palomita');
  },
  layout: function (k, now) {
    var self = this;
    this.d.forEach(function (D_, i) {
      var r = D_.row, x, z = 0;
      if (k >= 3) { var grp = r[0] === 'a' ? 0 : 1, j = r[0] === 'a' ? i : i - 9; x = grp === 0 ? 3.4 + j * 0.3 : 6.7 + j * 0.3; }
      else { x = 3.6 + i * 0.32; }
      D_.from.copy(D_.p); D_.to.set(x, -1.6, z); D_.t0 = now;
      var c = C.cal;
      if (k >= 1 && k < 3 && r[1] === 'conv') c = r[3] ? C.barro : C.jade;
      if (k >= 3) c = r[2] ? C.barro : C.jade;
      D_.colTo = c.clone();
      if (D_.p.lengthSq() === 0 || D.STATIC) { D_.p.copy(D_.to); D_.from.copy(D_.to); }
    });
  },
  step: function (id, k, now, fresh) {
    this.k = k; this.t2 = now;
    D.view({ pos: [1.2, 0.6, 18], tgt: [1.2, 0.2, 0], drift: 0.12 }, fresh ? 0 : 1.2);
    this.layout(k, now);
    this.lA.show = this.lP.show = k >= 3; this.lC.show = k >= 1 && k < 3;
    var late = document.getElementById('pal-right');
    if (late) late.classList.toggle('on', D.STATIC && k >= 2);
  },
  update: function (t) {
    var self = this;
    this.d.forEach(function (D_, i) {
      var k = D.STATIC ? 1 : u.ease((t - D_.t0 - i * 0.03) / 1.2);
      D_.p.lerpVectors(D_.from, D_.to, k); D_.sk.g.position.copy(D_.p);
      D_.col.lerp(D_.colTo, D.STATIC ? 1 : 0.08);
      D_.sk.g.children.forEach(function (m) { m.material.uniforms.uTint.value.set(D_.col.r, D_.col.g, D_.col.b); m.material.uniforms.uGlow.value = D_.col.equals(C.cal) ? 0.3 : 0.85; });
      D_.sk.g.rotation.y = t * 0.4 + i;
    });
    if (this.k === 2 && !D.STATIC) { var late = document.getElementById('pal-right'); if (late) late.classList.toggle('on', t - this.t2 > 6); }
  }
});

/* ===== the assessment map ===== */
var TASKS = [
  { id: 'ensayo', name: 'Ensayo en casa', u: 0.84, v: 0.16 },
  { id: 'resumen', name: 'Resumen de lectura', u: 0.93, v: 0.07 },
  { id: 'enlinea', name: 'Examen en línea sin supervisión', u: 0.74, v: 0.27 },
  { id: 'clase', name: 'Problema resuelto en clase', u: 0.24, v: 0.56 },
  { id: 'defensa', name: 'Defensa oral', u: 0.1, v: 0.9 },
  { id: 'lab', name: 'Práctica de laboratorio con registro', u: 0.33, v: 0.79 },
  { id: 'proyecto', name: 'Proyecto con bitácora', u: 0.56, v: 0.68 }
];
D.scene('evaluacion', {
  build: function (g) {
    var Wd = 13, Hd = 5.6; this.Wd = Wd; this.Hd = Hd;
    var plane = new THREE.Mesh(new THREE.PlaneGeometry(Wd, Hd, 1, 1), new THREE.ShaderMaterial({
      uniforms: { uOp: { value: 1 } },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: 'varying vec2 vUv;uniform float uOp;void main(){vec3 red=vec3(1.0,.30,.18),grn=vec3(.05,.85,.55),bg=vec3(.07,.06,.17);' +
        'float r=smoothstep(.35,1.0,vUv.x)*smoothstep(.65,0.0,vUv.y);float g=smoothstep(.65,0.0,vUv.x)*smoothstep(.35,1.0,vUv.y);' +
        'vec3 c=bg+red*r*.42+grn*g*.36;vec2 q=fract(vUv*vec2(13.0,5.6));float l=step(.97,q.x)+step(.965,q.y);c+=vec3(.25,.22,.5)*min(l,1.0)*.35;' +
        'gl_FragColor=vec4(c,uOp);}'
    }));
    this.map = new THREE.Group(); this.map.add(plane); this.map.rotation.x = -0.36; this.map.position.set(1.8, -1.5, 0); g.add(this.map);
    this.map.add(W.rod([-Wd / 2, -Hd / 2, 0.02], [Wd / 2 + 0.3, -Hd / 2, 0.02], C.cal, 0.03, 0.35));
    this.map.add(W.rod([-Wd / 2, -Hd / 2, 0.02], [-Wd / 2, Hd / 2 + 0.3, 0.02], C.cal, 0.03, 0.35));
    var self = this; this.tk = [];
    TASKS.forEach(function (T) {
      var red = T.u > 0.6 && T.v < 0.35, col = red ? C.barro : (T.v > 0.6 ? C.jade : C.cempa);
      var b = W.bead(col, 0.22, 0.9); self.map.add(b);
      var o = { T: T, b: b, pos: self.at(T.u, T.v), tw: new u.Tween(0) };
      b.position.copy(o.pos);
      o.lab = D.label('<div class="task">' + T.name + '</div>', 'l', function () { var v = b.position.clone(); self.map.localToWorld(v); return v.add(u.V3(0.32, 0, 0)); }, 'evaluacion');
      self.tk.push(o);
    });
    this.ax = D.label('<div class="cap">La IA puede hacerla por el estudiante →</div>', 'r', function () { var v = self.at(1.0, -0.13); self.map.localToWorld(v); return v; }, 'evaluacion');
    this.ay = D.label('<div class="cap" style="text-align:right">Evidencia<br>del proceso ↑</div>', 'r', function () { var v = self.at(-0.03, 0.62); self.map.localToWorld(v); return v; }, 'evaluacion');
    this.trail = null; this.mv = new u.Tween(0);
  },
  at: function (uu, vv) { return u.V3((uu - 0.5) * this.Wd, (vv - 0.5) * this.Hd, 0.25); },
  step: function (id, k, now, fresh) {
    this.k = k;
    D.view({ pos: [1.2, 1.0, 17.5], tgt: [1.2, -0.8, 0], drift: 0.12 }, fresh ? 0 : 1.2);
    var self = this;
    this.ax.show = this.ay.show = true;
    this.tk.forEach(function (o, i) { o.b.visible = k >= 1; o.lab.show = k >= 1; });
    this.mv.to(k >= 2 ? 1 : 0, 2.4, now);
    var ens = this.tk[0];
    ens.lab.el.firstChild.innerHTML = k >= 2 ? 'Ensayo <b class="em-jade">+ bitácora + defensa de 5 min</b>' : 'Ensayo en casa';
    if (this.trail) { this.map.remove(this.trail); this.trail = null; }
    if (k >= 2) { this.trail = W.arc(this.at(0.84, 0.16), this.at(0.6, 0.74), C.jade, 0.035, 1.4, 0.8); this.map.add(this.trail); }
  },
  update: function (t) {
    var ens = this.tk[0], m = this.mv.tick(t), a = this.at(0.84, 0.16), b = this.at(0.6, 0.74);
    ens.b.position.lerpVectors(a, b, m); ens.b.position.z += Math.sin(m * Math.PI) * 1.2;
    var c = C.barro.clone().lerp(C.jade, m); ens.b.material.uniforms.uTint.value.set(c.r, c.g, c.b);
    this.tk.forEach(function (o, i) { if (i) o.b.position.z = 0.25 + Math.sin(t * 1.2 + i) * 0.05; });
  }
});

/* ===== the detectors: 91 essays by real people ===== */
D.scene('detectores', {
  build: function (g) {
    var self = this; this.cards = [];
    var ord = shuffle(91, 5);
    for (var i = 0; i < 91; i++) {
      var c = i % 13, r = Math.floor(i / 13);
      var m = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.58, 0.03), W.threadMat(0.2));
      m.position.set(-3.0 + c * 0.52, 2.0 - r * 0.7, 0); g.add(m);
      /* rank in the shuffled order: the first 56 are flagged on average (61 %), up to 89 by at least one detector (97 %) */
      var rank = ord.indexOf(i);
      self.cards.push({ m: m, rank: rank, col: C.cal.clone() });
    }
    this.grp = g; g.position.set(5.0, -0.9, 0); g.rotation.y = -0.3;
  },
  step: function (id, k, now, fresh) {
    this.k = k; this.t1 = now;
    D.view({ pos: [0.8, 0.3, 17], tgt: [0.8, 0, 0], drift: 0.15 }, fresh ? 0 : 1.2);
  },
  update: function (t) {
    var k = this.k, dt = D.STATIC ? 99 : t - this.t1;
    this.cards.forEach(function (C_, i) {
      var target = C.cal;
      if (k >= 1 && C_.rank < 56 && dt > C_.rank * 0.035) target = C.barro;
      else if (k >= 1 && C_.rank < 89 && dt > 2.2 + (C_.rank - 56) * 0.03) target = C.cempa;
      C_.col.lerp(target, D.STATIC ? 1 : 0.1);
      var mu = C_.m.material.uniforms; mu.uTint.value.set(C_.col.r, C_.col.g, C_.col.b); mu.uGlow.value = target === C.cal ? 0.12 : 0.38;
      C_.m.rotation.y = Math.sin(t * 0.8 + i * 0.3) * 0.12;
    });
  }
});
})();
