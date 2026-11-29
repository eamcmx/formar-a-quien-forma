/* lm.js: a tiny language model that learns, in the browser, from the spoken text of this talk (window.CORPUS).
   It only counts which word follows which (bigrams) or which pair (trigrams), then samples the next word with a
   seeded random number, so a rehearsal and the talk show the same first sentence. */
(function () {
'use strict';
var LM = window.LM = {};
var RE = /[0-9]+(?:[.,][0-9]+)*%?|[a-záéíóúüñ]+(?:-[a-záéíóúüñ]+)*|[.,;:?]/gi;
LM.tokens = function (text) { return (text.toLowerCase().match(RE) || []); };
var toks = LM.tokens(window.CORPUS || ''), bi = {}, tri = {};
for (var i = 0; i < toks.length - 1; i++) {
  var a = toks[i], b = toks[i + 1];
  (bi[a] = bi[a] || {})[b] = (bi[a][b] || 0) + 1;
  if (i < toks.length - 2) { var k = a + ' ' + b, c = toks[i + 2]; (tri[k] = tri[k] || {})[c] = (tri[k][c] || 0) + 1; }
}
LM.nTokens = toks.length;
LM.nWords = toks.filter(function (t) { return /[a-záéíóúüñ0-9]/i.test(t); }).length;
LM.vocab = Object.keys(bi).length;
function dist(tab) {
  var tot = 0, out = [], w;
  for (w in tab) tot += tab[w];
  for (w in tab) out.push({ w: w, n: tab[w], p: tab[w] / tot });
  out.sort(function (x, y) { return y.n - x.n || (x.w < y.w ? -1 : 1); });
  out.total = tot;
  return out;
}
/* the distribution of the next token given the history and the order (1 = one word back, 2 = two words back) */
LM.next = function (hist, order) {
  var n = hist.length;
  if (order === 2 && n >= 2 && tri[hist[n - 2] + ' ' + hist[n - 1]]) return dist(tri[hist[n - 2] + ' ' + hist[n - 1]]);
  return dist(bi[hist[n - 1]] || { '.': 1 });
};
LM.after = function (word) { return dist(bi[word] || {}); };
LM.count = function (word) { var c = 0; for (var i = 0; i < toks.length; i++) if (toks[i] === word) c++; return c; };
/* mulberry32: small seeded random numbers */
LM.rng = function (seed) {
  return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
};
LM.sample = function (d, rnd) { var r = rnd(), acc = 0; for (var i = 0; i < d.length; i++) { acc += d[i].p; if (r <= acc) return d[i]; } return d[d.length - 1]; };
/* a whole sentence: [{w, d}] where d is the distribution it was drawn from */
LM.sentence = function (start, order, seed, maxLen) { return LM.sentenceFrom([start], order, seed, maxLen); };
/* the first seed (1..maxSeed) whose sentence from these tokens matches the pattern, or null */
LM.findSeed = function (prefix, order, re, maxSeed) {
  for (var s = 1; s <= (maxSeed || 400); s++) {
    var st = LM.sentenceFrom(prefix, order, s, 22), txt = LM.join(prefix.concat(st.map(function (x) { return x.w; })));
    if (re.test(txt)) return { seed: s, text: txt };
  }
  return null;
};
/* the longest run of words in a sentence that appears word for word in the corpus */
var CORPUS_LC = ' ' + toks.join(' ') + ' ';
LM.longestCopy = function (words) {
  var best = 0;
  for (var i = 0; i < words.length; i++)
    for (var j = i + best + 1; j <= words.length; j++) {
      if (CORPUS_LC.indexOf(' ' + words.slice(i, j).join(' ') + ' ') >= 0) best = j - i; else break;
    }
  return best;
};
/* the demo seed for slide 3: among seeds 1-400, the one whose two-word-context sentence ends cleanly and
   copies the longest run of words from the script (then the longest sentence), so the room sees it copying */
LM.demoSeed = function () {
  var best = null;
  for (var s = 1; s <= 400; s++) {
    var w = ['la'].concat(LM.sentenceFrom(['la'], 2, s, 22).map(function (x) { return x.w; }));
    if (w[w.length - 1] !== '.') continue;
    /* click 2 shows the one-word-context sentence with the same seed: it must not be a two-word stub */
    if (LM.sentenceFrom(['la'], 1, s, 22).length < 6) continue;
    var c = LM.longestCopy(w.slice(0, -1));
    if (!best || c > best.c || (c === best.c && w.length > best.n)) best = { s: s, c: c, n: w.length };
  }
  return best ? best.s : 15;
};
LM.sentenceFrom = function (prefix, order, seed, maxLen) {
  var rnd = LM.rng(seed), hist = prefix.slice(), steps = [];
  for (var i = 0; i < (maxLen || 18); i++) {
    var d = LM.next(hist, order), pick = LM.sample(d, rnd);
    steps.push({ w: pick.w, d: d, from: hist[hist.length - 1] });
    hist.push(pick.w);
    if (pick.w === '.' || pick.w === '?') break;
  }
  return steps;
};
var CAPS = { ia: 'IA', sep: 'SEP', unesco: 'UNESCO', anuies: 'ANUIES', inegi: 'INEGI', unam: 'UNAM', uam: 'UAM', tecnm: 'TecNM', flacso: 'FLACSO',
  eniag: 'ENIAG', tsi: 'TSI', ies: 'IES', méxico: 'México', harvard: 'Harvard', nigeria: 'Nigeria', turquía: 'Turquía', riga: 'Riga', stanford: 'Stanford',
  guadalajara: 'Guadalajara', monterrey: 'Monterrey', chatgpt: 'ChatGPT', gemini: 'Gemini', copilot: 'Copilot', meta: 'Meta', whatsapp: 'WhatsApp', reforma: 'Reforma' };
LM.show = function (w) { return CAPS[w] || w; };
LM.join = function (words) {
  var s = '';
  words.forEach(function (w, i) { s += (i && !/^[.,;:?]$/.test(w) ? ' ' : '') + LM.show(w); });
  return s.charAt(0).toUpperCase() + s.slice(1);
};
})();
