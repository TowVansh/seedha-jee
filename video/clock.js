// Shared by lessons: every movement hangs on the moment a word is spoken, and the lettering that goes with it.
import * as K from './kit.js';
const { W, COL, cl, ease, mix, back, bell, lerp, seg, project, text, pen, ring } = K, { cues, dur, lines } = globalThis.CUES;
export { cues, dur, lines }; export const O = [0, 0, 0], UP = [0, 1, 0], HY = 1420, TOP = 240, seen = [];
export let t = 0; export const setTime = x => { t = x; seen.length = 0; };
export const C = id => { if (!(id in cues)) throw Error('no cue ' + id); return cues[id]; };
export const p = (id, d = .5, lag = 0) => ease((t - C(id) - lag) / d), pp = (id, d = .45, lag = 0) => back((t - C(id) - lag) / d), beat = (id, d = .5, lag = 0) => bell((t - C(id) - lag) / d);
/** when the line that begins like this begins */
export const said = s => { const l = lines.find(x => x.text.startsWith(s)); if (!l) throw Error('no line ' + s); return l.t; }, hit = (at, d = .5) => bell((t - at) / d);
/** a moment part of the way from one word to another, for words without a mark of their own */
export const mid = (a, b, f) => mix(C(a), C(b), f), since = (at, d = .5) => ease((t - at) / d), pops = (at, d = .45) => back((t - at) / d);
export const on = (a, b, fi = .3, fo = .3) => p(a, fi) * (1 - p(b, fo)), is = (a, b, l = 0, m = 0) => t >= C(a) + l && t < C(b) + m;
/** a value that moves at each word: kf(start, ['word', to, seconds, lag], ...) */
export const kf = (v, ...s) => { for (const [id, to, d = .6, lag = 0] of s) v = mix(v, to, p(id, d, lag)); return v; };
export const D = w => w * 5.815, scale = (v, k) => v.map(x => x * k), axes = y => [[Math.cos(y), 0, -Math.sin(y)], [Math.sin(y), 0, Math.cos(y)]], throb = () => 1 + .035 * Math.sin(t * 6);

// every number painted is remembered, so it can be held against what the voice says
export const big = (n, k) => { if (k > .3) seen.push(n); };
export const count = (n, { k = 1, note = '', beats = [], z = 280, y = HY, col = COL.sun } = {}) => { big(n, k); text(String(n).replace('-', '−'), W / 2, y, z * (1 + .2 * beats.reduce((a, c) => a + beat(c, .42), 0)), n ? col : COL.ink, k); if (note) text(note, W / 2, y + 172, 58, COL.ink, k * .9, 600); };
export const fly = (id, s, x, y, z, col, from, k = 1) => { const u = p(id, .45, -.05), a = lerp([...from, 0], [x, y, 0], u); text(s, a[0], a[1], z * mix(.5, 1, u) * (1 + .4 * bell(u)), col, k * p(id, .1, -.05)); };
export const bar = (x, y, w, col, k, h = 14) => pen(g => { if (k <= 0 || w <= 0) return; g.globalAlpha = cl(k); g.shadowColor = '#000c'; g.shadowBlur = 20; g.fillStyle = col; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); g.fill(); });
export const frac = (x, y, a, b, z, col, k = 1) => { if (z < 3) return; text(a, x, y - z * .5, z, col, k); bar(x, y + z * .03, Math.max(K.width(a, z), K.width(b, z)) * 1.25, col, k, z * .075); text(b, x, y + z * .62, z, col, k); };
export const sub = (s, n, x, y, z, col, k = 1) => { const w = K.width(s, z), v = K.width(n, z * .5), a = x - (w + v) / 2; text(s, a + w / 2, y, z, col, k); text(n, a + w + v / 2, y + z * .24, z * .5, col, k); };
export const sup = (s, n, x, y, z, col, k = 1) => { const w = K.width(s, z), v = K.width(n, z * .5), a = x - (w + v) / 2; text(s, a + w / 2, y, z, col, k); text(n, a + w + v / 2, y - z * .3, z * .5, col, k); };
export const pulse = (at, r, col, id, d = .6, lag = 0) => { const u = p(id, d, lag); if (u > 0 && u < 1) ring(at, r * mix(.5, 1.5, u), col, 15 * (1 - u), 1 - u); };
/** a measuring line with end marks and a word under it */
export const ruler = (a, b, s, k = 1, { col = COL.ink, r = .015, up = [0, .09, 0], drop = 62, z = 76 } = {}) => { if (k < .02) return; r *= Math.sqrt(k); seg(a, b, r, col); for (const e of [a, b]) seg(K.add(e, up, -1), K.add(e, up), r, col); const m = project(lerp(a, b, .5)); if (s) text(s, m[0], m[1] + drop, z, col, k); };
/** the three seconds to think: a ring that runs out */
export const timer = (id, secs, x, y, r, k = 1) => { const w = cl((t - C(id)) / secs); if (w > 0 && w < 1) pen(c => { c.globalAlpha = k * cl(w * 12); c.lineCap = 'round'; for (const [col, lw, e] of [['#ffffff26', 20, 1], [COL.sun, 20, 1 - w]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * e); c.stroke(); } }); };
export const mood = (list, dim) => { let from = list[0][1], to = from, k = 0; for (const [id, m, lag = -.25] of list) if (t > C(id) + lag) { from = to; to = m; k = p(id, .6, lag); } K.backdrop(from, to, k); COL.dim = K.blend(dim[from], dim[to], k); };
