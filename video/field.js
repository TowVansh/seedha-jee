// Field maths with no drawing, so it can be tested in node.
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], len = a => Math.hypot(a[0], a[1], a[2]), unit = a => { const n = len(a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
/** 32 directions, exactly 4 in each eighth of space */
export const DIRS = []; { const n = Math.hypot(.25, .52, .8); for (const x of [1, -1]) for (const y of [1, -1]) for (const z of [1, -1]) for (const d of [[.25 / n, .52 / n, .8 / n], [.52 / n, .8 / n, .25 / n], [.8 / n, .25 / n, .52 / n], [.57735, .57735, .57735]]) DIRS.push([d[0] * x, d[1] * y, d[2] * z]); }
/** real combined field of point charges [{p, q}] */
export const field = (cs, x) => { let e = [0, 0, 0]; for (const c of cs) { const d = add(x, c.p, -1), r = len(d) || 1e-6; e = add(e, d, c.q / r ** 3); } return e; };
/** follow the field from a point until it has gone L, or lands on a charge that ends it */
export const trace = (cs, from, L = 3, h = .04) => { const P = [from]; let x = from; for (let s = 0; s < L; s += h) { const a = unit(field(cs, x)), b = unit(field(cs, add(x, a, h / 2))); x = add(x, b, h); P.push(x); if (cs.some(c => c.q < 0 && len(add(x, c.p, -1)) < .16)) break; } return P; };
const bump = d => .3 * Math.sin(2.1 * d[0] + 1) * Math.cos(1.7 * d[1]) + .24 * d[1] * d[0] - .2 * d[2] * d[2] + .16 * d[0] - .08 + .05 * Math.sin(5 * d[1] + 3 * d[2]) - .12 * d[1] * d[1];
const turn = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; };
/** closed skin S = {c centre, R, pot 0..1 potato, dent 0..1 finger pushed in along dd, sq 0..1 squashed flat, tw twist}; radius along a direction before squashing and twisting */
export const radius = (S, d) => { let k = 0; if (S.dent && S.dd) { k = Math.max(0, Math.min(1, (d[0] * S.dd[0] + d[1] * S.dd[1] + d[2] * S.dd[2] - .74) / .26)); k = k * k * (3 - 2 * k); } return S.R * (1 + (S.pot || 0) * bump(d)) * (1 - .45 * (S.dent || 0) * k); };
const flat = S => { const s = 1 - .38 * (S.sq || 0); return [1 / Math.sqrt(s), s]; };
/** the point of the skin along a direction */
export const skinPoint = (S, d) => { const r = radius(S, d), [w, s] = flat(S), p = [d[0] * r * w, d[1] * r * s, d[2] * r * w]; return add(S.c, S.tw ? turn(p, S.tw * p[1]) : p); };
export const inSkin = (S, x) => { let d = add(x, S.c, -1); const [w, s] = flat(S); if (S.tw) d = turn(d, -S.tw * d[1]); d = [d[0] / w, d[1] / s, d[2] / w]; const r = len(d); return r < radius(S, r ? unit(d) : [1, 0, 0]); };
/** where a path goes through the skin: [{p, out, s}], s = share of the path */
export const crossings = (S, path) => { const out = []; let a = inSkin(S, path[0]); for (let i = 1; i < path.length; i++) { const b = inSkin(S, path[i]); if (a !== b) { let lo = path[i - 1], hi = path[i]; for (let k = 0; k < 12; k++) { const m = lo.map((v, j) => (v + hi[j]) / 2); if (inSkin(S, m) === a) lo = m; else hi = m; } out.push({ p: hi, out: a, s: i / (path.length - 1) }); } a = b; } return out; };
export const straight = (o, d, L, from = .2, n = 70) => Array.from({ length: n + 1 }, (_, i) => add(o, d, from + (L - from) * i / n));
/** a square window of half-width h, turned by th, in a grid of parallel arrows: does the arrow at height y, depth z pass through? */
export const GRID = [-1.5, -.9, -.3, .3, .9, 1.5], through = (h, th, y, z) => Math.abs(y) < h && Math.abs(z) < h * Math.cos(th) - .02;
