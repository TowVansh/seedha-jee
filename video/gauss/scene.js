// The whole lesson as one drawing: draw(ctx, t) paints the picture for time t. Times come from the spoken words (CUES).
{
const { cues, dur } = globalThis.CUES, W = 1080, H = 1920;
const BG = '#14130f', INK = '#f8f4e6', SUN = '#ffd21f', RED = '#ff5a52', BLUE = '#6ea2ff', DIM = '#7d7759';
const C = id => { if (!(id in cues)) throw Error('no cue ' + id); return cues[id]; };
const cl = x => Math.max(0, Math.min(1, x)), ease = x => { x = cl(x); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
const pop = x => { x = cl(x); return x === 0 ? 0 : 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2; };
let t = 0, g;
const p = (id, d = .6, lag = 0) => ease((t - C(id) - lag) / d), pp = (id, d = .45, lag = 0) => pop((t - C(id) - lag) / d);
const during = (a, b, fin = .4, fout = .4) => p(a, fin) * (1 - p(b, fout));
const V = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), len = a => Math.hypot(...a);

// ---- camera ----
let cam = { yaw: 0, pitch: .3, s: 230, x: W / 2, y: 800 };
const pr = q => { const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw), x = q[0] * c + q[2] * s, z0 = -q[0] * s + q[2] * c, cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), y = q[1] * cp - z0 * sp, z = q[1] * sp + z0 * cp, k = 9 / (9 - z); return [cam.x + x * k * cam.s, cam.y - y * k * cam.s, z, k]; };

// ---- marks ----
const line = (a, b, col, w, al = 1) => { if (al <= 0) return; g.globalAlpha = al; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.globalAlpha = 1; };
const head = (a, b, col, z, al = 1) => { const n = Math.atan2(b[1] - a[1], b[0] - a[0]); if (al <= 0 || Math.hypot(b[0] - a[0], b[1] - a[1]) < 3) return; g.globalAlpha = al; g.fillStyle = col; g.beginPath(); g.moveTo(b[0] + z * .6 * Math.cos(n), b[1] + z * .6 * Math.sin(n)); for (const s of [2.5, -2.5]) g.lineTo(b[0] + z * Math.cos(n + s), b[1] + z * Math.sin(n + s)); g.fill(); g.globalAlpha = 1; };
const arrow = (a, b, col, w, z, al = 1) => { line(a, b, col, w, al); head(a, b, col, z, al); };
const dot = (q, r, col, al = 1) => { if (al <= 0 || r <= 0) return; g.globalAlpha = al; g.fillStyle = col; g.beginPath(); g.arc(q[0], q[1], r, 0, 7); g.fill(); g.globalAlpha = 1; };
const ring = (q, r, col, w, al = 1) => { if (al <= 0 || r <= 0) return; g.globalAlpha = al; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(q[0], q[1], r, 0, 7); g.stroke(); g.globalAlpha = 1; };
const text = (s, x, y, z, col = INK, al = 1, align = 'center', wt = 700) => { if (al <= 0 || z <= 1) return; g.globalAlpha = al; g.font = `${wt} ${z}px Mukta, "Segoe UI", sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = BG; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); g.globalAlpha = 1; };
const charge = (at, sign, k = 1, al = 1) => { const q = pr(at), r = 46 * k * q[3]; if (r <= 0 || al <= 0) return; const col = sign > 0 ? RED : BLUE; dot(q, r * 1.5, col, .18 * al); dot(q, r, col, al); g.globalAlpha = al; g.strokeStyle = BG; g.lineWidth = r * .24; g.lineCap = 'round'; g.beginPath(); g.moveTo(q[0] - r * .5, q[1]); g.lineTo(q[0] + r * .5, q[1]); if (sign > 0) { g.moveTo(q[0], q[1] - r * .5); g.lineTo(q[0], q[1] + r * .5); } g.stroke(); g.lineCap = 'butt'; g.globalAlpha = 1; };
const fillPoly = (pts, col, al) => { if (al <= 0) return; g.globalAlpha = al; g.fillStyle = col; g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fill(); g.globalAlpha = 1; };
const loop = (pts, col, w, al) => pts.forEach((q, i) => line(q, pts[(i + 1) % pts.length], col, w, al));

// ---- 32 directions, exactly 4 in each octant ----
const DIRS = []; { const n = Math.hypot(.25, .52, .8); for (const sx of [1, -1]) for (const sy of [1, -1]) for (const sz of [1, -1]) for (const d of [[.25 / n, .52 / n, .8 / n], [.52 / n, .8 / n, .25 / n], [.8 / n, .25 / n, .52 / n], [.577, .577, .577]]) DIRS.push([d[0] * sx, d[1] * sy, d[2] * sz]); }

// ---- closed surface: a ball that can turn into a potato ----
const bump = d => .17 * Math.sin(2.1 * d[0] + 1) * Math.cos(1.7 * d[1]) + .16 * d[1] * d[0] - .13 * d[2] * d[2] + .1 * d[0];
const surf = (d, R, pot) => R * (1 + pot * bump(d) * 1.35);
const crossings = (o, d, L, S) => { const f = s => { const q = add(add(o, d, s), S.c, -1), r = len(q) || 1e-9; return r - surf(q.map(v => v / r), S.R, S.pot); }; const out = []; let a = f(0); for (let s = .02; s <= L; s += .02) { const b = f(s); if (a < 0 !== b < 0) out.push({ s: s - .02 * b / (b - a), out: b > 0 }); a = b; } return out; };
const hull = P => { P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const h = Q => { const r = []; for (const q of Q) { while (r.length > 1 && (r[r.length - 1][0] - r[r.length - 2][0]) * (q[1] - r[r.length - 2][1]) - (r[r.length - 1][1] - r[r.length - 2][1]) * (q[0] - r[r.length - 2][0]) <= 0) r.pop(); r.push(q); } r.pop(); return r; }; return [...h(P), ...h(P.reverse())]; };
// flat = 1 gives the square window, 0 the closed surface
const mesh = (S, flat, al) => { const n = 12, m = 18, pt = (i, j) => { const v = i / n * Math.PI, u = j / m * 2 * Math.PI, d = [-Math.cos(u) * Math.sin(v), Math.cos(v), Math.sin(u) * Math.sin(v)], b = add(S.c, d, surf(d, S.R, S.pot)); return flat > 0 ? V(b, [0, 1.5 - 3 * i / n, 1.5 - 3 * j / m], flat) : b; };
  const G = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => pr(pt(i, j)))); fillPoly(hull(G.flat()), SUN, .13 * al);
  for (let i = 0; i <= n; i += 2) for (let j = 0; j < m; j++) line(G[i][j], G[i][j + 1], SUN, 2.5, al * (G[i][j][2] > 0 ? .6 : .2)); for (let j = 0; j <= m; j += 2) for (let i = 0; i < n; i++) line(G[i][j], G[i + 1][j], SUN, 2.5, al * (G[i][j][2] > 0 ? .6 : .2)); };
// rays of one charge; returns net arrows out of the surface
const rays = (o, sign, L, al, S, o2 = {}) => { let net = 0; DIRS.forEach((d, i) => { const D = o2.dirs ? o2.dirs[i] : d, z0 = o2.start || .12, a = pr(add(o, D, z0)), b = pr(add(o, D, Math.max(z0, L))), fr = b[2] > a[2] ? 1 : .5, col = sign > 0 ? RED : BLUE, k = o2.only ? (o2.only(i) ? 1 : o2.rest ?? .15) : 1;
    if (L <= z0) return; line(a, b, col, 4.5, al * fr * k); if (sign > 0) head(a, b, col, 21, al * fr * k); else { const m = pr(add(o, D, L * .62)); head(b, m, col, 21, al * fr * k); }
    if (S) for (const c of crossings(o, D, L, S)) { const o3 = c.out === sign > 0; net += o3 ? 1 : -1; if (o2.dots !== 0) { const q = pr(add(o, D, c.s)); dot(q, 11 * q[3], o3 ? '#fff' : BLUE, (q[2] > 0 ? 1 : .5) * k * (o2.dots ?? 1)); } } }); return net; };

// ---- big counter at the bottom ----
const counter = (n, al, note = 'arrows through', bumpAt) => { const b = bumpAt ? 1 + .22 * Math.sin(Math.PI * cl((t - C(bumpAt)) / .45)) : 1; text(String(n).replace('-', '−'), W / 2, 1450, 200 * b, n === 0 ? INK : SUN, al); text(note, W / 2, 1572, 46, INK, al * .85, 'center', 600); };

function draw(ctx, time) {
  g = ctx; t = time; g.globalAlpha = 1; g.fillStyle = BG; g.fillRect(0, 0, W, H);
  g.fillStyle = SUN; g.fillRect(0, 0, W * t / dur, 10);
  const sway = Math.sin(t * .5) * .12;

  // 1. a charge and its push
  if (t < C('par') + .6) {
    const z = p('zoom', 1.9), fade = 1 - p('par', .6);
    cam = { yaw: .4 + t * .14, pitch: .3, s: mix(230, 1500, z), x: mix(W / 2, -2300, z), y: 800 };
    const L = 2.15 * p('push', 1.3), out = pp('every', .5) * .25 * (1 - p('every', .8, .5)), weakDim = 1 - .72 * during('here', 'arrows');
    rays([0, 0, 0], 1, L + out, fade * weakDim, null);
    const k = pp('charge', .5); charge([0, 0, 0], 1, (k + .1 * Math.sin(t * 5) * k) * mix(1.25, 1, p('push')), fade);
    // tiny test charge, kept facing the camera
    const ta = during('here', 'arrows'); if (ta > 0) { const right = [Math.cos(cam.yaw), 0, Math.sin(cam.yaw)]; let d = mix(.75, 1.9, p('shove', .8)); d = mix(d, .7, p('near', .5)); d = mix(d, 1.95, p('far', .8)); const q = pr(right.map(v => v * d)), f = Math.min(330, 130 / d ** 2) * p('shove', .3); const pt = pr(right.map(v => v * d)); arrow(pt, [pt[0] + f, pt[1]], INK, 14, 34, ta); dot(q, 24 * pp('here'), INK, ta); ring(q, 24 + 60 * p('here', .7), INK, 4, ta * (1 - p('here', .7))); }
    const fk = during('field', 'zoom', .3, .3); text('E', W / 2, 1420, 230 * pp('field'), RED, fk); 
    if (fk > 0) ring([W / 2, 800], 520 * p('field', 1), RED, 6, 1 - p('field', 1));
  }

  // 2. the window
  if (t > C('zoom') + 1 && t < C('trap') + 1) {
    const al = p('par', .7, -.4), gone = 1 - p('bend', .7);
    cam = { yaw: -.62 + sway, pitch: .28, s: 205, x: W / 2, y: 800 };
    const th = mix(mix(mix(0, Math.PI / 3, p('tilt', .9)), Math.PI / 2, p('edge', .8)), 0, p('back', .7)), half = mix(.9, 1.5, p('big', .6)), wz = half * Math.cos(th), wx = half * Math.sin(th);
    const hits = [], up = pp('window', .5); for (let y = -1.2; y < 1.3; y += .6) for (let z = -1.2; z < 1.3; z += .6) hits.push([y, z, up > .5 && Math.abs(y) < half && Math.abs(z) < wz - .02]);
    hits.sort((a, b) => a[1] - b[1]); const n = hits.filter(h => h[2]).length, cn = t < C('nine') ? Math.floor(mix(0, n + .99, cl((t - C('count')) / (C('nine') - C('count'))))) : n;
    let order = 0; const run = (t * .55) % 1;
    const part = back => hits.forEach(h => { const xc = h[2] ? h[1] * Math.tan(th) : 0, a = [back ? -2.5 : xc, h[0], h[1]], b = [back ? xc : 2.4, h[0], h[1]], on = h[2] && t > C('count'), hot = on ? RED : DIM; const A = pr(a), B = pr(b); line(A, B, hot, on ? 7 : 4, al * gone * (on ? 1 : .6)); if (!back) head(A, B, hot, on ? 28 : 20, al * gone * (on ? 1 : .6)); const s = mix(-2.5, 2.4, (run + h[0] * .1 + 1) % 1); if (on && (s < xc) === back) dot(pr([s, h[0], h[1]]), 9, '#fff', al * gone * mix(.35, 1, during('pass', 'bend'))); });
    part(true);
    const Q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => pr([wx * b, half * a * up, wz * b * up])); if (up > 0 && t < C('bend')) { fillPoly(Q, SUN, .26 * al); loop(Q, SUN, 9, al); }
    part(false);
    if (t > C('count')) hits.filter(h => h[2]).forEach((h, i) => { if (i < cn) dot(pr([h[1] * Math.tan(th), h[0], h[1]]), 14, '#fff', al * gone); });
    if (t > C('count')) counter(cn, gone * (1 - p('flux', .3)), 'arrows through', t > C('tf') ? 'tf' : t > C('none') ? 'none' : t > C('three') ? 'three' : 'nine');
    const f = gone * p('flux', .2); text('flux', W / 2, 1420, 210 * pp('flux'), SUN, f); text('Φ', W / 2, 1590, 120 * pp('flux', .4, .3), INK, f);
  }

  // 3. the closed ball
  const B0 = C('bend'), B1 = C('gauss');
  const inSlice = p('slice', .5) * (1 - p('squash', .5, -.35));
  if (t > B0 && t < C('quiz')) {
    const shut = 1 - p('quiz', .4, -.4), al = (1 - inSlice) * shut, outK = p('drag', 1.1) * (1 - p('ret', .9)), law = p('phi', .7);
    cam = { yaw: -.62 + (t - B0) * .11, pitch: .28, s: 225, x: W / 2, y: mix(800, 640, law) };
    let R = mix(mix(.8, 1.6, p('blow', 1)), 1.4, p('drag', 1, -.1)); R = mix(R, 1.4, p('ret', .9)); const pot = p('squash', .8) * (1 - p('drag', .7, -.1));
    const S = { c: [0, mix(0, -.75, outK), 0], R, pot };
    const wk = t > C('wander') && t < C('drag') + 2 ? p('wander', .6) * (1 - p('drag', .5)) : 0, a = (t - C('wander')) * 2.1;
    let at = [.62 * Math.sin(a) * wk, .5 * Math.sin(a * 1.6) * wk, .5 * Math.cos(a) * wk]; at = V(at, [0, 1.15, 0], outK); const two = p('sec', .6); at = add(at, [-.55 * two, 0, 0]);
    const at2 = [.6, .1, 0], neg = t > C('minus');
    const L = mix(mix(2.15 * p('out', 1.2), 2.9, p('squash', .8) * (1 - p('ret', .9))), 3.4, outK);
    // the one arrow we follow outside: enters nearest the camera's middle
    const test = DIRS.map((d, i) => [i, crossings(at, d, 4, S)]).filter(q => q[1].length === 2), hit = new Set(test.map(q => q[0])), star = 5 in DIRS && test.length ? (hit.has(STAR) ? STAR : test[0][0]) : -1;
    const focus = outK > .9 ? p('in', .3) : 0;
    if (al > 0) {
      mesh(S, 1 - p('bend', 1), al);
      const one = focus && t < C('all'), only = outK > .9 && t > C('in') - .1 ? (one ? i => i === star : i => hit.has(i)) : null;
      let net = rays(at, 1, L, al * (t < C('sec') ? 1 : .8), S, { only, rest: .1, dots: one ? 0 : 1 });
      charge(at, 1, pp('trap', .5), al);
      if (t > C('sec')) { const s2 = neg ? -1 : 1, L2 = neg ? 2.15 * p('minus', .1) : 2.15 * p('sec', .8, .2); net += rays(at2, s2, neg ? mix(2.6, 2.15, p('inw', .4)) : L2, al * (neg ? mix(.2, .9, p('inw', .4)) : .8), S); charge(at2, s2, pp('sec', .5) * (1 + .3 * Math.sin(Math.PI * p('minus', .5))), al); }
      if (one && star >= 0) { const c = test.find(q => q[0] === star)[1], qi = pr(add(at, DIRS[star], c[0].s)), qo = pr(add(at, DIRS[star], c[1].s)), z = p('zero', .5), mid = [W / 2, 1450];
        arrow(pr(at), pr(add(at, DIRS[star], L)), RED, 10, 34, al); dot(qi, 24 * pp('in'), BLUE); ring(qi, 24 + 70 * p('in', .7), BLUE, 6, 1 - p('in', .7)); dot(qo, 24 * pp('ex'), '#fff'); ring(qo, 24 + 70 * p('ex', .7), '#fff', 6, 1 - p('ex', .7));
        const li = V([qi[0] - 120, qi[1]], [mid[0] - 60, mid[1]], z), lo = V([qo[0] + 120, qo[1]], [mid[0] + 60, mid[1]], z); text('−1', li[0], li[1], 110 * pp('m1'), BLUE, 1 - p('zero', .15, .4)); text('+1', lo[0], lo[1], 110 * pp('p1'), INK, 1 - p('zero', .15, .4)); }
      const showC = p('cnt', .3) * al * (1 - law), hide = outK > .5 && t < C('zero') + .4 && t > C('in') - .3 ? 0 : 1;
      if (t > C('look') && t < C('ret')) { const k = p('look', .5); for (const [, c] of test.map(q => q)) for (const s of c) { const d = DIRS[test.find(q => q[1] === c)[0]], q0 = add(at, d, s.s), e = .75 / Math.max(.5, s.s) ** 1.2; arrow(pr(q0), pr(add(q0, d, e * k)), INK, 11, 30, k); } }
      if (t > C('zf') && t < C('ret') + .3) { const f = 1 - p('ret', .3); text('Φ = 0', W / 2 - 230, 1450, 130 * pp('zf'), SUN, f); text('E ≠ 0', W / 2 + 230, 1450, 130 * pp('zE'), INK, f); }
      else if (hide) { const signs = t > C('minus') ? (t > C('inw') ? net : 0) : net; if (neg && t < C('net0')) { text('32 out', W / 2 - 230, 1450, 105 * pp('inw'), RED, showC); text('32 in', W / 2 + 230, 1450, 105 * pp('inw', .4, .9), BLUE, showC); } else counter(signs, showC, t < C('zero') ? 'arrows out' : 'arrows out, minus arrows in', t > C('net0') ? 'net0' : t > C('sf') ? 'sf' : t > C('noth') ? 'noth' : t > C('s3') ? 's3' : t > C('s2') ? 's2' : t > C('s1') ? 's1' : 'cnt'); }
      if (t > C('inside') && law < 1) for (const q of [at, at2]) { const k = ((t - C('inside')) * 1.4) % 1; ring(pr(q), 50 + 90 * k, INK, 7, (1 - k) * (1 - law)); }
      // the law grows out of the things it is made of
      if (t > C('phi')) { const y = 1430, fly = (id, from, to, s, z, col) => { const k = p(id, .7), q = V(from, to, k); text(s, q[0], q[1], z * (.5 + .5 * k), col, cl((t - C(id)) / .12) * shut); }, edge = pr([0, R, 0]), boost = 1 + .12 * Math.sin(Math.PI * p('gauss', .6));
        fly('phi', edge, [300, y], 'Φ', 230 * boost, SUN); text('=', 490, y, 150 * pp('qin', .4, -.15), INK, shut); fly('qin', pr(at), [740, y - 95], 'q inside', 104 * boost, RED);
        line([570, y + 5], [570 + 340 * p('div', .4), y + 5], INK, 9, shut * cl((t - C('div')) / .1)); text('ε₀', 740, y + 115, 160 * pp('eps') * boost, INK, shut); text('ε₀ = 8.85 × 10⁻¹² C²/N m²', 540, y + 240, 50 * pp('num'), INK, shut * .9, 'center', 600);
        const bk = p('gauss', .6); if (bk > 0) { g.globalAlpha = bk * shut; g.strokeStyle = SUN; g.lineWidth = 10; g.strokeRect(130, y - 210, 820, 520); g.globalAlpha = 1; text("Gauss's Law", W / 2, 190, 110 * pp('gauss'), SUN, shut); } }
    }
  }

  // 4. one slice: same arrows, four times the area
  if (inSlice > 0) {
    const al = inSlice; cam = { yaw: -.5 + sway * .7, pitch: .3, s: 240, x: W / 2 + 20, y: 760 };
    const ap = [-1.9, 0, 0], at = (d, y, z) => [ap[0] + d, y * d, z * d], h = .36, grow = p('slice', .8), far = p('t2', .9), sp = p('t4', .5);
    const tile = (d, y0, y1, z0, z1, col, fa, w) => { const Q = [[y0, z0], [y1, z0], [y1, z1], [y0, z1]].map(([y, z]) => pr(at(d, y, z))); fillPoly(Q, col, fa * al); loop(Q, col, w, al); };
    const d1 = 1.6, d2 = mix(1.6, 3.2, far), reach = mix(mix(.1, 1.95, grow), 3.75, far);
    for (const y of [-h, h]) for (const z of [-h, h]) line(pr(ap), pr(at(mix(d1 * grow, d2, far), y, z)), SUN, 3, .45 * al);
    const R4 = [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => [a * h / 2, b * h / 2]);
    if (far > 0) { if (sp > 0) R4.forEach(([y, z], i) => { const lit = Math.max(0, Math.sin(Math.PI * cl((t - C('single') - i * .12) / .5))); tile(d2, y - h / 2 * .95, y + h / 2 * .95, z - h / 2 * .95, z + h / 2 * .95, SUN, (.22 + .4 * lit) * sp, 6); }); if (sp < 1) tile(d2, -h, h, -h, h, SUN, .22 * (1 - sp), 6); }
    tile(d1, -h, h, -h, h, SUN, .3 * p('t1', .4) + .1, 6 + 5 * during('t1', 't2'));
    for (const [y, z] of R4) { arrow(pr(at(.15, y, z)), pr(at(Math.max(.2, reach), y, z)), RED, 7, 28, al); dot(pr(at(d1, y, z)), 15 * pp('t1', .4, .2), '#fff', al); if (far > .9) dot(pr(at(d2, y, z)), 15 * pp('t4'), '#fff', al); }
    charge(ap, 1, 1, al);
    // strength shown as arrow length, area as tiles, then they meet and cancel
    const c = p('cancel', .5), y = 1440, x1 = mix(280, 470, c), x2 = mix(800, 610, c), f = al * (1 - p('cancel', .15, .3));
    const wk = p('weak', .7); if (t > C('single') + .5) { arrow([x1 - 150, y - 110], [x1 - 150 + mix(300, 75, wk), y - 110], RED, 16, 38, f * p('weak', .3, -.7)); } text('E ÷ 4', x1, y + 20, 120 * pp('weak'), RED, f);
    const ba = p('bigA', .6), s0 = 62; for (let i = 0; i < 4; i++) { const k = i ? ba : p('bigA', .3, -.7), dx = (i % 2) * (s0 + 6) * ba, dy = (i >> 1) * (s0 + 6) * ba; if (k > 0) { g.globalAlpha = f * k; g.fillStyle = SUN; g.fillRect(x2 - 66 + dx, y - 180 + dy, s0, s0); g.globalAlpha = 1; } } text('A × 4', x2, y + 20, 120 * pp('bigA'), SUN, f);
    text('same flux', W / 2, y, 150 * pp('cancel', .4, .5), INK, al);
  }

  // 5. the cube question
  if (t > C('quiz') - .1) {
    const go = p('quiz', .5, -.1), ex = p('share', .9) * (1 - p('slide', .6)), last = p('slide', .9);
    cam = { yaw: -.5 + sway * 1.2, pitch: .42, s: mix(230, 330, last), x: W / 2, y: mix(mix(900, 800, p('stack', .8)), 900, last) };
    const cube = (x, y, z, al, us, k) => { if (al <= 0) return; const o = [x, y, z].map(v => v + (v < 0 ? -1 : 1) * .28 * ex), P = (a, b, c) => pr([o[0] + .5 + (a - .5) * k, o[1] + .5 + (b - .5) * k, o[2] + .5 + (c - .5) * k].map((v, i) => i === 2 || i < 3 ? v - last * .5 * (i !== 1 ? 1 : 0) : v)); const Fs = [[[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [[0, 0, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1]], [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]]]; for (const f of Fs) { const Q = f.map(v => P(...v)); fillPoly(Q, us ? SUN : INK, (us ? .1 : .035) * al); loop(Q, us ? SUN : INK, us ? 6 : 3, al * (us ? .9 : .45)); } };
    const others = [[-1, 0, 0, 'two'], [0, -1, 0, 'four'], [-1, -1, 0, 'four'], [0, 0, -1, 'eight'], [-1, 0, -1, 'eight'], [0, -1, -1, 'eight'], [-1, -1, -1, 'eight']];
    others.forEach(([x, y, z, c], i) => cube(x, y, z, p(c, .3, (i % 4) * .05) * (1 - last) * mix(1, .55, p('eighth', .4)), false, pp(c, .4, (i % 4) * .05)));
    cube(0, 0, 0, go, true, pop(go));
    const L = 2.1 * p('allout', .9) * (1 - last), ours = i => DIRS[i].every(v => v > 0), e8 = p('eighth', .4);
    if (L > .1) rays([0, 0, 0], 1, L, go, null, { only: i => ours(i), rest: 1 - .9 * e8 });
    const at = [0, 0, 0]; const q = V(at, [0, 0, 0], last); const mid = [0, 0, 0];
    charge(V(mix(0, 1, last) ? [-.5 * last, 0, -.5 * last] : mid, [0, 0, 0], p('face', .8, -.5)), 1, pp('corner', .4) * mix(1, .8, last), go);
    if (t > C('corner')) ring(pr([0, 0, 0]), 50 + 70 * p('corner', .8), RED, 6, 1 - p('corner', .8));
    const qk = during('through', 'stack', .2, .3); text('?', W / 2, 1450, 260 * pp('through'), SUN, qk);
    const n = t > C('eight') ? 8 : t > C('four') ? 4 : t > C('two') ? 2 : 1; if (t > C('stack')) counter(n, during('stack', 'allout'), n > 1 ? 'cubes' : 'cube', n === 8 ? 'eight' : n === 4 ? 'four' : 'two');
    const ck = during('centre', 'allout', .2, .5); ring(pr([0, 0, 0]), 90 + 25 * Math.sin(t * 8), RED, 7, ck);
    counter(32, during('allout', 'share'), 'arrows out of the big cube', 'allout');
    if (t > C('share')) { const f = 1 - p('slide', .3); text(e8 > .3 ? '4 of 32 arrows' : '32 ÷ 8 cubes', W / 2, 1390, 90, INK, f * p('share', .3)); text('Φ = q / 8ε₀', W / 2, 1540, 150 * pp('eighth', .4, .3), SUN, f); }
    text('?', W / 2, 1480, 300 * pp('now') * (1 + .05 * Math.sin(t * 6)), SUN, p('now', .2));
    if (last > .5) text('Φ =', W / 2 - 210, 1480, 150, INK, p('face', .4) );
  }
}
let STAR = 0; { // choose the followed arrow once: a clear, off-centre path through the ball
  const S = { c: [0, -.75, 0], R: 1.4, pot: 0 }; let best = 9; DIRS.forEach((d, i) => { const c = crossings([0, 1.15, 0], d, 4, S); if (c.length === 2) { const v = Math.abs(c[1].s - c[0].s - 1.6); if (v < best) { best = v; STAR = i; } } }); }
globalThis.LESSON = { W, H, dur, draw, cues, crossings, DIRS };
}
