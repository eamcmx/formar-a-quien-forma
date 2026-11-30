/* core.js: renderer, glow pass, stage scaling, slide and step engine, keys, presenter window link.
   Every slide is a <section class="slide"> in index.html. Elements with data-step="n" show from step n,
   data-until="m" hides them after step m. A slide names its 3D scene in data-scene. */
(function () {
'use strict';
var Q = new URLSearchParams(location.search);
var D = window.D = { scenes: {}, u: {} };
D.FX = Q.has('fx');                  // paper theme: no glow pass unless asked for with ?fx
D.STATIC = Q.has('static');          // final states, no motion: for checks and screenshots
var BG = new THREE.Color(0x1d3d68);   // blueprint
D.BG = BG;

/* ---------- small helpers ---------- */
var clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
var lerp = function (a, b, t) { return a + (b - a) * t; };
var ease = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
var easeOut = function (t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); };
var V3 = function (x, y, z) { return (x && x.isVector3) ? x.clone() : Array.isArray(x) ? new THREE.Vector3(x[0], x[1], x[2]) : new THREE.Vector3(x, y, z); };
/* a value that eases towards a target over `dur` seconds */
function Tween(v) { this.v = v; this.a = v; this.b = v; this.t0 = 0; this.dur = 1; }
Tween.prototype.to = function (b, dur, now) { this.a = this.v; this.b = b; this.t0 = now; this.dur = dur || 1; };
Tween.prototype.set = function (b) { this.v = this.a = this.b = b; };
Tween.prototype.tick = function (now) { var k = D.STATIC ? 1 : ease((now - this.t0) / this.dur); this.v = lerp(this.a, this.b, k); return this.v; };
D.u = { clamp: clamp, lerp: lerp, ease: ease, easeOut: easeOut, V3: V3, Tween: Tween };

/* ---------- palette: añil night, rosa mexicano, cempasúchil, jade, cal, barro ---------- */
D.C = {
  /* blueprint theme: white chalk = by hand / without AI, yellow pencil = with AI or the highlighted figure,
     pale blues for the rest, a soft red only for errors. The old names stay so the scenes keep working. */
  anil: new THREE.Color(0x7f9cc4), anilDeep: new THREE.Color(0x2a4a75),
  rosa: new THREE.Color(0xeec46a), cempa: new THREE.Color(0xeec46a), jade: new THREE.Color(0xdfe6ef),
  cal: new THREE.Color(0xf1f4f8), barro: new THREE.Color(0xf2967d), lila: new THREE.Color(0xa9bde0),
  dim: new THREE.Color(0x34557f), paper: new THREE.Color(0x1d3d68)
};

/* ---------- renderer, camera, lights ---------- */
var canvas = document.getElementById('gl');
var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !D.FX, powerPreference: 'high-performance' });
renderer.setPixelRatio(Q.has('lite') ? 0.75 : Math.min(window.devicePixelRatio || 1, 1.5));   /* L: lighter mode for a slow computer */
var scene = new THREE.Scene(); scene.background = BG.clone();
var camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 500);
camera.position.set(0, 0, 30);
scene.add(new THREE.HemisphereLight(0xffffff, 0x8ea6c8, 0.85));
var key = new THREE.DirectionalLight(0xffffff, 0.85); key.position.set(-6, 12, 9); scene.add(key);
var rim = new THREE.DirectionalLight(0xe4eaf4, 0.35); rim.position.set(8, 4, -10); scene.add(rim);
D.renderer = renderer; D.root = scene; D.camera = camera;
var uT = { value: 0 };
D.uT = uT;
/* point size in pixels, shared by every point cloud; resize() shrinks it when the stage is under 900 px tall
   (phones, small windows), so points keep their size relative to the slide instead of turning into blobs */
var PX0 = 30 * Math.min(window.devicePixelRatio || 1, 1.5);
D.uPx = { value: PX0 };

/* ---------- glow pass: bright parts bleed light, then a vignette and a little grain ---------- */
var post = null;
function mkPost() {
  var gl2 = renderer.capabilities.isWebGL2, hf = gl2 && renderer.extensions.get('EXT_color_buffer_float');
  var type = hf ? THREE.HalfFloatType : THREE.UnsignedByteType, N = 5;
  function rt(ms) {
    var o = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, type: type, depthBuffer: !!ms, stencilBuffer: false };
    return (ms && gl2) ? new THREE.WebGLMultisampleRenderTarget(4, 4, o) : new THREE.WebGLRenderTarget(4, 4, o);
  }
  var S = rt(true), Dn = [], Up = [], i;
  for (i = 0; i <= N; i++) { Dn.push(rt(false)); Up.push(rt(false)); }
  var qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  var VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}';
  function mat(fs, u) { return new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: 'varying vec2 vUv;uniform sampler2D tA;uniform vec2 px;' + fs, depthTest: false, depthWrite: false }); }
  var mB = mat('uniform float th,kn;void main(){vec3 c=(texture2D(tA,vUv+px*vec2(-.5,-.5)).rgb+texture2D(tA,vUv+px*vec2(.5,-.5)).rgb+texture2D(tA,vUv+px*vec2(-.5,.5)).rgb+texture2D(tA,vUv+px*vec2(.5,.5)).rgb)*.25;c=min(c,vec3(4.0));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(th,th+kn,l),1.0);}',
    { tA: { value: null }, px: { value: new THREE.Vector2() }, th: { value: hf ? 0.72 : 0.6 }, kn: { value: hf ? 0.8 : 0.3 } });
  var mD = mat('void main(){vec3 c=texture2D(tA,vUv).rgb*4.0+texture2D(tA,vUv+px*vec2(-1.0,-1.0)).rgb+texture2D(tA,vUv+px*vec2(1.0,-1.0)).rgb+texture2D(tA,vUv+px*vec2(-1.0,1.0)).rgb+texture2D(tA,vUv+px*vec2(1.0,1.0)).rgb;gl_FragColor=vec4(c*.125,1.0);}',
    { tA: { value: null }, px: { value: new THREE.Vector2() } });
  var mU = mat('uniform sampler2D tB;uniform float w;void main(){vec3 c=texture2D(tA,vUv+px*vec2(-2.0,0.0)).rgb+texture2D(tA,vUv+px*vec2(2.0,0.0)).rgb+texture2D(tA,vUv+px*vec2(0.0,2.0)).rgb+texture2D(tA,vUv+px*vec2(0.0,-2.0)).rgb+2.0*(texture2D(tA,vUv+px*vec2(-1.0,1.0)).rgb+texture2D(tA,vUv+px*vec2(1.0,1.0)).rgb+texture2D(tA,vUv+px*vec2(1.0,-1.0)).rgb+texture2D(tA,vUv+px*vec2(-1.0,-1.0)).rgb);gl_FragColor=vec4(c/12.0*w+texture2D(tB,vUv).rgb,1.0);}',
    { tA: { value: null }, tB: { value: null }, px: { value: new THREE.Vector2() }, w: { value: 0.95 } });
  var mC = mat('uniform sampler2D tB;uniform float str,t;uniform vec2 res;void main(){vec3 c=texture2D(tA,vUv).rgb+texture2D(tB,vUv).rgb*str;' +
    'float m=max(c.r,max(c.g,c.b));if(m>1.0){c=c/m+vec3(min((m-1.0)*0.10,0.25));}' +
    'vec2 q=(vUv-.5)*vec2(1.0,.85)*2.0;c*=mix(.70,1.0,smoothstep(1.5,.5,length(q)));' +
    'float n=fract(sin(dot(vUv*res+fract(t)*91.7,vec2(12.9898,78.233)))*43758.5453);c+=(n-.5)*.014;gl_FragColor=vec4(c,1.0);}',
    { tA: { value: null }, tB: { value: null }, px: { value: new THREE.Vector2() }, str: { value: 0.85 }, t: uT, res: { value: new THREE.Vector2() } });
  var quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mB); quad.frustumCulled = false; qs.add(quad);
  function pass(m, src, dst) { quad.material = m; m.uniforms.tA.value = src.texture; m.uniforms.px.value.set(1 / src.width, 1 / src.height); renderer.setRenderTarget(dst); renderer.render(qs, qc); }
  var P = { str: mC.uniforms.str };
  P.size = function (w, h) {
    var pr = renderer.getPixelRatio(); w = Math.max(4, Math.round(w * pr)); h = Math.max(4, Math.round(h * pr));
    S.setSize(w, h); mC.uniforms.res.value.set(w, h);
    for (var i = 0; i <= N; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); Dn[i].setSize(w, h); Up[i].setSize(w, h); }
  };
  P.render = function () {
    renderer.setRenderTarget(S); renderer.render(scene, camera);
    pass(mB, S, Dn[0]); for (var i = 1; i <= N; i++) pass(mD, Dn[i - 1], Dn[i]);
    var up = Dn[N]; for (i = N - 1; i >= 0; i--) { mU.uniforms.tB.value = Dn[i].texture; pass(mU, up, Up[i]); up = Up[i]; }
    mC.uniforms.tB.value = Up[0].texture; pass(mC, S, null);
  };
  return P;
}
if (D.FX) { try { post = mkPost(); } catch (e) { console.warn('glow pass off', e); post = null; } }

/* ---------- stage: a 1920 x 1080 box scaled to fit the window; the canvas covers the same box ---------- */
var stage = document.getElementById('stage');
var SW = 1920, SH = 1080, scale = 1, box = { x: 0, y: 0, w: SW, h: SH };
function resize() {
  var W = window.innerWidth, H = window.innerHeight;
  scale = Math.min(W / SW, H / SH);
  var w = Math.round(SW * scale), h = Math.round(SH * scale);
  box = { x: Math.round((W - w) / 2), y: Math.round((H - h) / 2), w: w, h: h };
  D.uPx.value = PX0 * Math.min(1, h / 900);
  stage.style.transform = 'translate(' + box.x + 'px,' + box.y + 'px) scale(' + scale + ')';
  canvas.style.left = box.x + 'px'; canvas.style.top = box.y + 'px';
  renderer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  if (post) post.size(w, h);
}
window.addEventListener('resize', resize);
document.body.style.background = '#' + BG.getHexString();

/* ---------- labels tied to 3D points, placed in stage pixels ---------- */
var labBox = document.getElementById('labels'), labels = [];
var _v = new THREE.Vector3();
D.label = function (html, cls, pos, scn) {
  var el = document.createElement('div'); el.className = 'lab ' + (cls || ''); el.innerHTML = html; labBox.appendChild(el);
  var L = { el: el, pos: pos, scene: scn, op: 0, show: false }; labels.push(L); return L;
};
function placeLabels() {
  camera.updateMatrixWorld(true);
  for (var i = 0; i < labels.length; i++) {
    var L = labels[i], on = L.show && L.scene === curScene;
    L.op = D.STATIC ? (on ? 1 : 0) : lerp(L.op, on ? 1 : 0, 0.12);
    if (L.op < 0.01) { L.el.style.opacity = 0; L.el.style.visibility = 'hidden'; continue; }
    var p = typeof L.pos === 'function' ? L.pos() : L.pos;
    if (L.pos.isObject3D) { L.pos.getWorldPosition(_v); } else { _v.copy(p); }
    _v.project(camera);
    L.el.style.visibility = 'visible'; L.el.style.opacity = L.op;
    L.el.style.transform = 'translate(' + ((_v.x + 1) / 2 * SW).toFixed(1) + 'px,' + ((1 - _v.y) / 2 * SH).toFixed(1) + 'px)';
  }
}

/* ---------- camera: eased moves between views {pos, tgt}, plus a slow drift ---------- */
var camA = { pos: V3(0, 0, 30), tgt: V3(0, 0, 0) }, camB = { pos: V3(0, 0, 30), tgt: V3(0, 0, 0) }, camT0 = 0, camDur = 1.6, drift = 0.25;
var _p = new THREE.Vector3(), _t = new THREE.Vector3();
D.view = function (v, dur) {
  camA = { pos: camera.position.clone(), tgt: _t.clone() };
  camB = { pos: V3(v.pos), tgt: V3(v.tgt || [0, 0, 0]) };
  camT0 = now; camDur = dur == null ? 1.6 : dur; drift = v.drift == null ? 0.25 : v.drift;
  if (dur === 0 || D.STATIC) { camA = camB; }
};
function placeCamera() {
  var k = D.STATIC ? 1 : ease((now - camT0) / camDur);
  _p.lerpVectors(camA.pos, camB.pos, k); _t.lerpVectors(camA.tgt, camB.tgt, k);
  if (!D.STATIC && drift) { _p.x += Math.sin(now * 0.13) * drift; _p.y += Math.sin(now * 0.09 + 1) * drift * 0.6; }
  camera.position.copy(_p); camera.lookAt(_t);
}

/* ---------- slides ---------- */
var slides = Array.prototype.slice.call(document.querySelectorAll('section.slide'));
var cur = -1, step = 0, curScene = null, now = 0, t0 = performance.now();
D.slides = slides;
slides.forEach(function (s, i) {
  s.dataset.index = i;
  var mx = 0; s.querySelectorAll('[data-step]').forEach(function (e) { mx = Math.max(mx, +e.dataset.step); });
  var declared = s.dataset.steps ? +s.dataset.steps : 0;
  s.nSteps = Math.max(mx + 1, declared || 1);
});
function applySteps(s, k, how) {
  var pk = s.dataset.k != null && s.classList.contains('cur') ? +s.dataset.k : -1;
  s.querySelectorAll('[data-step]').forEach(function (e) {
    var on = k >= +e.dataset.step && (e.dataset.until == null || k <= +e.dataset.until);
    e.classList.toggle('on', on);
  });
  s.dataset.k = k;
  /* blueprint version: js/trazo.js draws what just appeared, stroke by stroke; it needs to know whether to animate */
  document.dispatchEvent(new CustomEvent('deck:steps', { detail: { s: s, k: k, prev: pk, instant: !!(how && how.instant) } }));
}
var dip = document.getElementById('dip');
function sceneOf(i) { return slides[i] ? slides[i].dataset.scene || null : null; }
D.go = function (i, k, instant) {
  i = clamp(i, 0, slides.length - 1); k = clamp(k || 0, 0, slides[i].nSteps - 1);
  var prev = cur, prevScene = curScene, nextScene = sceneOf(i);
  var backward = prev > i || (prev === i && k < step);   /* going back lands on the finished state */
  var changeScene = nextScene !== prevScene;
  var doIt = function () {
    if (prev !== i) {
      if (prev >= 0) slides[prev].classList.remove('cur');
      slides[i].classList.add('cur');
    }
    if (prev !== i) delete slides[i].dataset.k;
    cur = i; step = k; applySteps(slides[i], k, { instant: !!instant || D.STATIC || backward });
    if (changeScene) {
      if (prevScene && D.scenes[prevScene]) { D.scenes[prevScene].g.visible = false; if (D.scenes[prevScene].exit) D.scenes[prevScene].exit(); }
      curScene = nextScene;
      var S = D.scenes[curScene];
      if (S) { S.g.visible = true; if (S.enter) S.enter(slides[i].id, k, now); }
    }
    var S2 = D.scenes[curScene];
    if (S2 && S2.step) S2.step(slides[i].id, k, now, prev !== i);
    document.getElementById('num').textContent = String(i + 1).padStart(2, '0') + ' / ' + slides.length;
    document.getElementById('part').textContent = slides[i].dataset.part || '';
    history.replaceState(null, '', '#' + (i + 1) + (k ? '.' + k : '') );
    notify();
  };
  if (changeScene && prev >= 0 && !instant && !D.STATIC) {
    dip.classList.add('on');
    setTimeout(function () { doIt(); setTimeout(function () { dip.classList.remove('on'); }, 60); }, 330);
  } else doIt();
};
D.next = function () { if (step < slides[cur].nSteps - 1) D.go(cur, step + 1); else if (cur < slides.length - 1) D.go(cur + 1, 0); };
D.prev = function () { if (step > 0) D.go(cur, step - 1); else if (cur > 0) D.go(cur - 1, slides[cur - 1].nSteps - 1); };
D.state = function () { return { slide: cur, step: step, id: slides[cur] && slides[cur].id, n: slides.length, steps: slides[cur] ? slides[cur].nSteps : 0, scene: curScene }; };

/* ---------- presenter window (notes.html), linked by postMessage so it works from file:// too ---------- */
var notesWin = null;
function notify() { if (notesWin && !notesWin.closed) { try { notesWin.postMessage({ type: 'state', s: D.state() }, '*'); } catch (e) {} } }
D.openNotes = function () {
  notesWin = window.open('notes.html', 'notas-conferencia', 'width=1280,height=860');
  setTimeout(notify, 600); setTimeout(notify, 1500);
};
window.addEventListener('message', function (ev) {
  var m = ev.data || {};
  if (m.type === 'nav') { if (m.dir > 0) D.next(); else if (m.dir < 0) D.prev(); else if (m.go != null) D.go(m.go, m.k || 0); }
  if (m.type === 'hello') { notesWin = ev.source; notify(); }
  if (m.type === 'key' && curScene && D.scenes[curScene] && D.scenes[curScene].onKey) D.scenes[curScene].onKey(m.key, slides[cur].id);
});

/* ---------- keys: clickers send PageDown / PageUp; B or . blacks out ---------- */
var black = document.getElementById('black'), goBuf = null;
window.addEventListener('keydown', function (e) {
  var k = e.key;
  if (goBuf !== null) {
    if (/^[0-9]$/.test(k)) { goBuf += k; e.preventDefault(); return; }
    if (k === 'Enter') { var n = parseInt(goBuf, 10); goBuf = null; if (n) D.go(n - 1, 0); e.preventDefault(); return; }
    goBuf = null;
  }
  var S = curScene && D.scenes[curScene];
  if (S && S.onKey && S.onKey(k, slides[cur].id)) { e.preventDefault(); return; }
  if (k === 'ArrowRight' || k === 'PageDown' || k === ' ' || k === 'Enter' || k === 'ArrowDown') { D.next(); e.preventDefault(); }
  else if (k === 'ArrowLeft' || k === 'PageUp' || k === 'Backspace' || k === 'ArrowUp') { D.prev(); e.preventDefault(); }
  else if (k === 'Home') D.go(0, 0);
  else if (k === 'End') D.go(slides.length - 1, 0);
  else if (k === 'b' || k === 'B' || k === '.') black.classList.toggle('on');
  else if (k === 'f' || k === 'F') { if (!document.fullscreenElement) document.documentElement.requestFullscreen(); else document.exitFullscreen(); }
  else if (k === 'n' || k === 'N') D.openNotes();
  else if (k === 'g' || k === 'G') { goBuf = ''; }
  else if (k === 'l' || k === 'L') { location.search = Q.has('lite') ? '' : '?lite'; }
});

/* ---------- touch (phones, tablets): tap the right two thirds to advance, the left third to go back, or swipe.
   Two buttons appear only on touch screens. A mouse click still does nothing, so clicking the window to focus it
   (for example before sharing it in Zoom) never moves a slide. ---------- */
var touch0 = null;
function onNav(el) { return el && el.closest && el.closest('.tnav'); }
window.addEventListener('touchstart', function (e) {
  if (e.touches.length !== 1 || onNav(e.target)) { touch0 = null; return; }
  var t = e.touches[0]; touch0 = { x: t.clientX, y: t.clientY, ms: performance.now() };
}, { passive: true });
window.addEventListener('touchend', function (e) {
  if (!touch0 || !e.changedTouches.length) return;
  var t = e.changedTouches[0], dx = t.clientX - touch0.x, dy = t.clientY - touch0.y, ms = performance.now() - touch0.ms;
  touch0 = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) { if (dx < 0) D.next(); else D.prev(); return; }
  if (Math.abs(dx) < 15 && Math.abs(dy) < 15 && ms < 600) { if (t.clientX < window.innerWidth / 3) D.prev(); else D.next(); }
}, { passive: true });
window.addEventListener('touchcancel', function () { touch0 = null; }, { passive: true });
var tnav = document.createElement('div');
tnav.className = 'tnav';
tnav.innerHTML = '<button type="button" data-d="-1" aria-label="Diapositiva anterior">&#8249;</button>' +
  '<span class="rot">Gire el teléfono para verla más grande</span>' +
  '<button type="button" data-d="1" aria-label="Diapositiva siguiente">&#8250;</button>';
document.body.appendChild(tnav);
tnav.addEventListener('click', function (e) {
  var b = e.target.closest('button'); if (!b) return;
  if (+b.getAttribute('data-d') > 0) D.next(); else D.prev();
});

/* ---------- scenes: D.scene(name, {build(g), enter(id,k), step(id,k,now,newSlide), update(t,dt,id,k), onKey(key,id)}) ---------- */
D.scene = function (name, def) { def.g = new THREE.Group(); def.g.visible = false; scene.add(def.g); def.name = name; D.scenes[name] = def; def.build(def.g); return def; };

/* ---------- main loop ---------- */
var last = performance.now();
function frame(ms) {
  requestAnimationFrame(frame);
  var dt = Math.min(0.05, (ms - last) / 1000); last = ms;
  now = (ms - t0) / 1000; uT.value = now; D.now = now;
  var S = curScene && D.scenes[curScene];
  if (S && S.update) S.update(now, dt, slides[cur].id, step);
  placeCamera();
  placeLabels();
  if (post) post.render(); else { renderer.setRenderTarget(null); renderer.render(scene, camera); }
}
D.start = function () {
  resize();
  var h = (location.hash || '#1').slice(1).split('.');
  D.go((parseInt(h[0], 10) || 1) - 1, parseInt(h[1] || '0', 10) || 0, true);
  requestAnimationFrame(frame);
  D.ready = true;
};
D.time = function () { return now; };
})();
