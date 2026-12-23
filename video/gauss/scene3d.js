// Gauss's Law, drawn from the times of the spoken words. draw(t) paints one moment.
import { T, W, H, COL, cl, ease, mix, back, bell, add, lerp, len, unit, arrow, dot, seg, headAt, makeCharge, makeSkin, makeWindow, makePanel, makeBox, look, project, text, pen, ring, begin, finish, clearFlat, gpu } from '../kit.js';
import { DIRS, trace, radius, crossings, straight } from '../field.js';
const { cues, dur } = globalThis.CUES; let t = 0;
const C = id => { if (!(id in cues)) throw Error('no cue ' + id); return cues[id]; };
const p = (id, d = .5, lag = 0) => ease((t - C(id) - lag) / d), pp = (id, d = .45, lag = 0) => back((t - C(id) - lag) / d), beat = (id, d = .5, lag = 0) => bell((t - C(id) - lag) / d);
const on = (a, b, fi = .3, fo = .3) => p(a, fi) * (1 - p(b, fo)), is = (a, b, l = 0, m = 0) => t >= C(a) + l && t < C(b) + m;
const kf = (v, ...s) => { for (const [id, to, d = .6, lag = 0] of s) v = mix(v, to, p(id, d, lag)); return v; };
const q1 = makeCharge(), q2 = makeCharge(), tiny = makeCharge(true), skin = makeSkin(), win = makeWindow(), panels = Array.from({ length: 5 }, () => makePanel()), boxes = Array.from({ length: 8 }, makeBox), big = makeBox();
const sheet = (S, flatK = 0, h = 1.8) => (u, v) => { const a = u * 2 * Math.PI, b = v * Math.PI, d = [-Math.cos(a) * Math.sin(b), Math.cos(b), Math.sin(a) * Math.sin(b)], s = add(S.c, d, radius(S, d)); return flatK > 0 ? lerp(s, [0, h * (1 - 2 * v), h * (1 - 2 * u)], flatK) : s; };
const HY = 1500;
const count = (n, k = 1, note = 'arrows out', beats = [], col) => { let b = 0; for (const c of beats) b += beat(c, .42); text(String(n).replace('-', '−'), W / 2, HY, 300 * (1 + .2 * b), col || (n === 0 ? COL.ink : COL.sun), k); text(note, W / 2, HY + 180, 58, COL.ink, k * .9, 600); };
// straight arrows of one charge; o.sel(i) picks which stay bright. Returns arrows out minus arrows in.
const rays = (o, L, S, { k = 1, sel = null, rest = .16, r = .02, dots = 1, col = COL.red, dirs = DIRS } = {}) => { let net = 0; if (L < .15) return 0; dirs.forEach((d, i) => { const b = k * (sel ? (sel(i) ? 1 : rest) : 1), P = straight(o, d, L); arrow(P, { r, col, k: b }); if (S) for (const c of crossings(S, P)) { net += c.out ? 1 : -1; const age = (L - len(add(c.p, o, -1))); dot(c.p, (.045 + .05 * bell(age / .5)) * dots, c.out ? COL.ink : COL.blue, b * 1.1); } }); return net; };

function draw(time) {
  t = time; begin(t); clearFlat(); for (const x of [q1, q2, tiny]) x.set([0, 0, 0], 0); skin.set(null, 0); win.set(1, 0, 0); for (const x of panels) x.set([0, 0, 0], [1, 1, 1], 0); for (const b of [...boxes, big]) b.set([0, 0, 0], 0, COL.sun, 0);
  const drift = Math.sin(t * .6) * .06, throb = 1 + .035 * Math.sin(t * 6);

  if (t < C('start') - .1) { // ---- hook: nothing changes the number ----
    const go = p('why', .45), R = kf(1.0, ['blow0', 1.62, .7], ['sq0', 1.45, .5], ['why', .2, .5]), S = { c: [0, 0, 0], R, pot: p('sq0', .7), dent: .75 * beat('poke', .55, -.1) + .5 * beat('chg', .5), wob: beat('twist', .8, -.1) * 1.3, t };
    look(.5 + t * .25 + 2.4 * p('twist', .9, -.1), .22, kf(8.2, ['blow0', 10.2, .7], ['why', 9, .4]) - .5 * beat('n32', .6), [0, 0, 0], 170);
    q1.set([0, 0, 0], .2 * back(t / .35) * throb * (1 + go * .4)); skin.set(sheet(S), back((t - C('ball') + .15) / .4) * (1 - go), p('pot0', .35, -.1) * (1 - go));
    const L = mix(.1, 2.35, p('n32', .7, -.25)) * (1 - go), n = rays([0, 0, 0], L, S, { k: 1 - go * .5 });
    if (t > C('n32') - .1) count(t > C('come') + .3 ? 32 : Math.max(0, n), 1 - p('why', .2), 'arrows out', ['h1', 'h2', 'numb', 'chg']);
    if (t > C('come') && t < C('why')) { const k = beat('blow0', .8) + beat('sq0', .7); if (k > .01) ring(project([0, 0, 0]), 300 + 330 * k, COL.sun, 5, .5 * k); }
    text('?', W / 2, 800, 760 * pp('why', .35), COL.sun, p('why', .15) * (1 - p('start', .2, -.3)));
  }

  else if (t < C('hold')) { // ---- one charge pushes ----
    const go = p('hold', .35, -.35), z = on('tiny', 'draw', .6, .6); look(.35 + (t - C('start')) * .1, .24, kf(5.2, ['push', 9.4, 1], ['tiny', 6.6, .6], ['draw', 9.6, .7]), [mix(0, .75, z), 0, 0], 160);
    const right = unit([Math.cos(.35 + (t - C('start')) * .1), 0, -Math.sin(.35 + (t - C('start')) * .1)]);
    q1.set([0, 0, 0], .26 * mix(back((t - C('start')) / .4), 1, p('ch')) * (1 + .35 * beat('ch', .4) + .25 * beat('push', .4) + .18 * beat('hard', .4)) * throb);
    const L = 2.5 * p('push', .9), soft = kf(1, ['tiny', .16, .4], ['draw', 1, .3]); if (L > .1) rays([0, 0, 0], L + .3 * beat('every', .7) + .3 * beat('dirn', .5), null, { k: soft, r: .02 + .012 * beat('arr', .5), sel: i => t < C('every') - .1 ? DIRS[i][0] !== 0 : true });
    for (let i = 0; i < 3; i++) { const s = (t - C('outw') + .2) / 1.1 - i * .25; if (s > 0 && s < 1) ring(project([0, 0, 0]), 80 + 620 * s, COL.red, 14 * (1 - s), .6 * (1 - s)); }
    if (is('tiny', 'arr', -.1)) { const out = 1 - p('draw', .35), d = kf(.85, ['shove', 2.1, .5], ['near', .8, .45], ['hard', 1.35, .25, .1], ['far', 1.9, .5], ['gent', 1.98, .5], ['dbl', .85, .3, -.25], ['dbl', 1.7, .6, .1]), at = right.map(v => v * d), fear = cl(1.6 - d) * p('shove', .2);
      const show = on('shove', 'away', .15, .5) + p('near', .3), F = Math.min(1.5, .95 * (.85 / d) ** 2); tiny.set(at, .15 * pp('here', .4, -.3) * out, 1, 1, [d < 1.2 ? -1 : .6, 0], fear);
      const lift = [0, .33, 0], from = add(at, lift); if (show > .05) arrow([from, add(from, right, F * Math.min(1, show))], { col: COL.ink, r: .045, head: 2.6, k: out });
      if (t > C('dbl') - .2) { const u = p('dbl', .5), y = [0, -.42, 0]; for (let i = 0; i < 2; i++) { const a = add(right.map(v => v * .85 * i), y), b = add(right.map(v => v * .85 * (i + (i ? u : 1))), y); seg(a, b, .014, COL.sun, out); for (const e of [a, b]) seg(add(e, [0, -.07, 0]), add(e, [0, .07, 0]), .014, COL.sun, out); const m = project(add(lerp(a, b, .5), [0, -.2, 0])); text(i ? '2×' : '1×', m[0], m[1], 62 * (i ? u : 1), COL.sun, out); }
        const k = p('four0', .3) * out; if (k > 0) { for (let i = 0; i < 4; i++) { const x = 270 + i * 180, lit = i === 0; pen(g => { g.globalAlpha = k * pp('four0', .3, i * .09); g.fillStyle = lit || t < C('weak0') ? COL.ink : '#ffffff22'; g.fillRect(x, HY - 40, 165, 60); }); } text('push ÷ 4', W / 2, HY + 110, 110 * pp('weak0'), COL.ink, out); } }
      if (is('hard', 'far')) text('strong', W / 2, HY, 170 * pp('hard'), COL.ink, 1 - p('far', .2, -.2)); if (is('gent', 'dbl')) text('weak', W / 2, HY, 90 * pp('gent'), COL.ink, 1 - p('dbl', .2, -.2)); }
    text('E', W / 2, HY, 330 * pp('elec'), COL.red, p('elec', .1) * (1 - go)); text('electric field', W / 2, HY + 190, 66 * pp('field'), COL.ink, 1 - go, 700);
  }

  if (t >= C('hold') && t < C('cut')) { // ---- window, then the window becomes a ball ----
    const wr = p('wrap', 1.0), ballT = t - C('wrap'); look(kf(.95, ['cnt', .72, 1], ['wrap', .5, 1.2]) + drift + Math.max(0, ballT) * .12, kf(.2, ['cnt', .26, 1]), kf(9.6, ['cnt', 9, 1], ['big', 10.4, .6], ['wrap', 8, .8], ['inf', 10.8, 1]), [0, 0, 0], 170);
    const th = kf(0, ['tilt', Math.PI / 3, .9], ['edge', Math.PI / 2, .5], ['face', 0, .6]), h = kf(1.2, ['big', 1.8, .7]), wz = h * Math.cos(th), k = 1 - wr, up = pp('win', .5, -.15), hits = [];
    if (k > .02) { const enter = p('hold', .6); for (const y of [-1.5, -.9, -.3, .3, .9, 1.5]) for (const z of [-1.5, -.9, -.3, .3, .9, 1.5]) hits.push([y, z, up > .6 && Math.abs(y) < h && Math.abs(z) < wz - .02]);
      const sw = ((t - C('hold')) * .5), counted = p('cnt', .9, -.1), Eb = beat('fld', .7), n = hits.filter(a => a[2]).length; let seen = 0;
      hits.sort((a, b) => b[0] - a[0] || a[1] - b[1]); for (const [y, z, hit] of hits) { const x = z * Math.tan(-th) * -1, lit = hit && t > C('cnt') - .1 && (t > C('thr') || seen < n * counted); if (hit) seen++; arrow([[mix(-9, -3, enter), y, z], [mix(-6, 2.7, enter), y, z]], { r: lit ? .028 + .014 * Eb : .012, col: lit ? COL.red : COL.dim, k: k * (lit ? 1 : .55), head: 3.2, flow: lit ? (sw + y * .13 + z * .07 + 9) % 1 : null }); if (lit) dot([hit ? z * Math.tan(th) : 0, y, z], .06, COL.ink, k); }
      win.set(h * (1 + .05 * beat('area', .6)), th, k, up);
      const cn = t < C('cnt') + .9 ? Math.round(16 * counted) : n, fk = 1 - p('fld', .25, -.2);
      if (t > C('cnt') - .1) count(cn, fk * k, 'arrows through', ['half', 'none', 'n36', 'thr']);
      const ak = on('sixty', 'edge', .25, .2); if (ak > 0) { const c = project([0, 1.62, 0]); text('60°', c[0], c[1] - 60, 110 * pp('sixty'), COL.ink, ak); } text('cos 60° = ½', W / 2, 250, 140 * pp('cos'), COL.sun, on('cos', 'edge', .1, .2)); if (is('hf2', 'edge')) text('16 → 8', W / 2, 400, 90 * pp('hf2'), COL.ink);
      const f = (1 - wr) * p('fld', .1), pl = (id, s, x, z, col, from) => { const u = p(id, .5), a = lerp([...project(from), 0], [x, HY, 0], u); text(s, a[0], a[1], z * (.4 + .6 * u) * (1 + .15 * beat('flux', .5)), col, f * p(id, .1)); };
      pl('fld', 'E', 480, 210, COL.red, [2.4, 0, 0]); pl('area', 'A', 620, 210, '#f0a552', [0, 0, 0]); pl('til2', 'cos θ', 850, 170, COL.ink, [0, 1.8, 0]); text('Φ =', 280, HY, 230 * pp('flux'), COL.sun, f); text('flux', 250, HY + 190, 80 * pp('flux', .4, .1), COL.sun, f); }
    if (wr > 0) { const S = { c: [0, 0, 0], R: kf(1.0, ['inf', 1.8, 1]) * (1 + .06 * beat('ball2', .5)), pot: 0 }; skin.set(sheet(S, 1 - p('wrap', .95), 1.8), p('wrap', .3)); q1.set([0, mix(3.4, 0, p('trap', .45, -.15)), 0], .2 * p('trap', .1, -.15) * throb * (1 + .3 * beat('ins', .4)));
      const pre = .72 * p('ins', .4, .3) * (1 + .06 * Math.sin(t * 26) * (1 - p('burst', .1))), L = mix(pre, 2.55, p('burst', .55)), n = rays([0, 0, 0], L, S); if (t > C('c32') - .1) count(n, 1, 'arrows out', ['c32', 'i32']); text('how?', W / 2, 270, 190 * pp('how'), COL.ink, 1); }
  }

  if (t >= C('cut') && t < C('pot')) { // ---- one slice: four times the area, a quarter of the field ----
    look(kf(.5, ['cut', .78, .8]) + drift, .24, kf(9.5, ['cut', 8.0, .8], ['twice', 10, .8]), [kf(-.6, ['twice', .15, .8]), 0, 0], 210); const ap = [-1.9, 0, 0], at = (d, y, z) => [ap[0] + d, y * d, z * d], h = .4, far = p('twice', .8), d1 = 1.5, d2 = mix(1.5, 3, far), sp = p('four', .4), en = p('cut', .5);
    q1.set(ap, .22 * throb); for (const y of [-h, h]) for (const z of [-h, h]) seg(ap, at(mix(d1 * en, d2, far), y, z), .008, COL.sun, .6);
    panels[0].set(at(d1, 0, 0), [.03, 2 * h * d1 * en, 2 * h * d1 * en], en * mix(1, .65, far), beat('tile', .6)); const Q = [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([a, b]) => [a * h / 2, b * h / 2]);
    if (far > 0) { const s = h * d2 * mix(1, .94, sp); Q.forEach(([y, z], i) => panels[i + 1].set(at(d2, y, z), [.03, s, s], 1, beat('four', .5, i * .13) + beat('same', .5, i * .1) + .6 * beat('x4', .7))); }
    const L = kf(.1, ['f4', 2.0, .5, -.1], ['twice', 3.7, .8]); Q.forEach(([y, z], i) => { if (L > .2) arrow([at(.16, y, z), at(L, y, z)], { r: .03, head: 3, flow: ((t * .6 + i * .2) % 1) }); if (L > d1) dot(at(d1, y, z), .06, COL.ink); if (L > d2 && far > .9) dot(at(d2, y, z), .06 + .05 * beat('same', .5, i * .1), COL.ink); });
    const c = p('cancel', .35), f = 1 - p('cancel', .12, .25), a = mix(300, 480, c), b = mix(780, 600, c); text('area', a, HY - 130, 60, COL.ink, f * p('x4', .2), 600); text('× 4', a, HY, 210 * pp('x4'), COL.sun, f); text('field', b, HY - 130, 60, COL.ink, f * p('q4', .2), 600); text('÷ 4', b, HY, 210 * pp('q4'), COL.red, f); text('same flux', W / 2, HY, 190 * pp('cancel', .35, .33), COL.ink);
  }

  if (t >= C('pot') && t < C('exam') - .1) { // ---- potato, wandering, outside, two charges, the law ----
    const out = kf(0, ['pull', 1, .9], ['two', 0, .8, -.3]), S = { c: [0, mix(0, -.85, out), 0], R: kf(1.6, ['outs', 1.45, .4], ['two', 1.6, .5]), pot: kf(p('pot', .4, -.3), ['round', 0, .4]), t }, law = p('phi', .6), T0 = t - C('pot');
    look(.4 + T0 * .13, .22, kf(10.6, ['pull', 11.4, .8], ['this', 10.6, .5], ['two', 10.4, .6], ['phi', 11.6, .7]), [0, kf(0, ['pull', .35, .8], ['two', 0, .6], ['phi', -.25, .6]), 0], kf(170, ['phi', 330, .7]));
    const w = p('move', .5, -.1) * (1 - p('pull', .5)), a = (t - C('move')) * 2.6; let at = lerp([.72 * Math.sin(a) * w, .55 * Math.sin(a * 1.5) * w, .6 * Math.cos(a) * w], [0, 1.35, 0], out); const tw = p('two', .6); at = lerp(at, [-.62, -.1, 0], tw); const bt = [.62, .12, 0];
    skin.set(sheet(S), 1 - .25 * p('mat', .4), S.pot, .5, .92); 
    if (t < C('two')) { const L = mix(2.6, 3.9, out), hit = new Set(DIRS.map((d, i) => crossings(S, straight(at, d, 5)).length === 2 ? i : -1)), star = hit.has(STAR) ? STAR : [...hit].find(i => i >= 0), one = out > .95 && t > C('this') - .1 && t < C('all') - .1, sel = out > .95 && t > C('this') - .1 ? (one ? i => i === star : i => hit.has(i)) : null;
      const n = rays(at, L, S, { sel, rest: .1, dots: one ? 0 : 1, r: one ? .034 : .02 }); q1.set(at, .2 * throb * (1 + .3 * beat('pull', .4) + .3 * beat('os2', .4)));
      if (one && star !== undefined) { const c = crossings(S, straight(at, DIRS[star], 5)), z = p('zero', .4, -.05), g = 1 - p('zero', .12, .3); [['in', 'm1', '−1', COL.blue, c[0], -150], ['ex', 'p1', '+1', COL.ink, c[1], 150]].forEach(([i, m, s, col, x, dx], j) => { const P = project(x.p); dot(x.p, .1 * pp(i), col); ring(P, 30 + 130 * p(i, .6), col, 12, 1 - p(i, .6)); const e = lerp([P[0] + dx, P[1], 0], [W / 2 + (j ? 90 : -90), HY, 0], z); text(s, e[0], e[1], 170 * pp(m), col, g); }); }
      if (t > C('farr') - .2) { const f = p('farr', .5) * (1 - p('two', .2, -.3)); hit.forEach(i => { if (i < 0) return; for (const c of crossings(S, straight(at, DIRS[i], 5))) { const r = len(add(c.p, at, -1)); arrow([c.p, add(c.p, DIRS[i], .55 * f * Math.min(2.2, 1.44 / r ** 2 * 2))], { col: COL.ink, r: .04 + .02 * beat('there', .5), head: 2.6 }); } }); }
      const lab = 1 - p('two', .2, -.3); if (t > C('zfx')) { text('Φ = 0', 300, HY, 190 * pp('zfx'), COL.sun, lab); text('E ≠ 0', 780, HY, 190 * pp('farr'), COL.ink, lab); } else if (!(is('this', 'zero', -.1, .32))) count(out > .95 && t > C('this') ? 0 : n, lab, out > .95 ? 'out minus in' : 'arrows out', ['cnt2', 'sm', 'm32', 'zero', 'noth']); text('!', W / 2, 260, 330 * pp('care'), COL.sun, on('care', 'zfx', .1, .2)); }
    else { const s = kf(0, ['bend', 1, .8, -.3], ['minus', -1, .9]), cs = [{ p: at, q: 1 }, { p: bt, q: s }], nb = beat('apart', .5); let n = 0; const pos = s >= 0, LL = pos ? 2.7 * mix(.8, 1, tw) : 15, dimB = cl(s), k = law * -.35 + 1;
      const go = (c, f) => { for (const d of DIRS) { const P = trace(cs, add(c, d, .1), 1, LL, pos ? .045 : .06); arrow(P, { r: .018 + .01 * nb, k: k * f, at: pos ? [1] : [.35, .8], head: 3.4, flow: pos ? null : ((t - C('minus')) * .35 + d[0] * .15 + d[1] * .1 + 9) % 1 }); if (f > .5) for (const c of crossings(S, P)) { n += c.out ? 1 : -1; dot(c.p, .045, c.out ? COL.ink : COL.blue, k * 1.1); } } };
      go(at, 1); if (s > .02) go(bt, dimB); q1.set(at, .2 * throb * (1 + .35 * beat('tot', .5) + .3 * beat('insd', .5))); q2.set(bt, .2 * pp('two', .4) * throb * (1 + .5 * beat('minus', .5) + .35 * beat('tot', .5) + .3 * beat('insd', .5)), s < 0 ? -1 : 1);
      if (t > C('insd') - .3 && law < 1) for (const c of [at, bt]) { const u = ((t - C('mat')) * 1.3) % 1; ring(project(c), 60 + 130 * u, COL.sun, 10, (1 - u) * (1 - law)); }
      if (is('n64', 'lv', -.1)) count(s > .98 ? 64 : n, 1 - p('minus', .2), 'arrows out', ['n64']); if (t > C('z2') - .05) count(0, 1 - law, 'out minus in', ['z2', 'mat']); text('leaves', 300, HY, 120 * pp('lv'), COL.ink, on('lv', 'z2', .1, .1)); text('comes back', 740, HY, 120 * pp('bk', .4, -.4), COL.blue, on('suck', 'z2', .1, .1));
      if (law > 0) { const g = 1 - p('exam', .3, -.4), y = 1440, bo = 1 + .1 * beat('gauss', .5), fly = (id, from, to, s, z, col) => { const u = p(id, .5), q = lerp([...from, 0], [...to, 0], u); text(s, q[0], q[1], z * (.4 + .6 * u) * bo, col, g * p(id, .08)); }; const gk = p('gauss', .3) * g; pen(c => { c.globalAlpha = gk * .92; c.fillStyle = '#052326'; c.strokeStyle = COL.sun; c.lineWidth = 10; c.beginPath(); c.roundRect(110, y - 250, 860, 500, 50); c.fill(); c.stroke(); });
        fly('phi', project([0, 1.6, 0]), [290, y], 'Φ', 330, COL.sun); text('=', 470, y, 190 * pp('qin', .3, -.2), COL.ink, g); fly('qin', project(at), [735, y - 115], 'q inside', 140, COL.red); pen(c => { c.globalAlpha = g * p('div', .1); c.fillStyle = COL.ink; c.fillRect(560, y - 8, 350 * p('div', .35), 13); }); text('ε₀', 735, y + 115, 200 * pp('eps') * bo, COL.ink, g); text("Gauss's Law", W / 2, 230, 170 * pp('gauss'), COL.sun, g); } } }

  if (t >= C('exam') - .1) { // ---- exam question ----
    const a = 1.25, ex = p('split', .8) * (1 - p('slide', .5)), last = p('slide', .7), o = [0, 0, 0], sh = add(o, [-.5 * a, 0, -.5 * a], last), all = p('all2', .6) * (1 - p('slide', .3)); look(.62 + drift * 1.5 + .25 * p('stack', 2) + .5 * p('trapd', 3), .34, kf(7.2, ['stack', 9.8, 1], ['split', 11.6, .8], ['slide', 7.4, .8]), [mix(.3 * (1 - p('stack', .8)), 0, last), kf(.45, ['stack', 0, .8], ['slide', .45, .8]), 0], 170);
    text('exam question', W / 2, 230, 110 * pp('exam'), COL.sun, 1 - p('stack', .3)); const E8 = p('eighth', .4), put = (b, x, y, z, id, i) => { const own = !id, k = own ? pp('corn', .5, -.3) : pp(id, .35, i * .07) * (1 - last), fall = own ? 0 : (1 - p(id, .3, i * .07)) * 1.4; if (k <= .01) return; const s = v => (v < 0 ? -.5 : .5) * a + (v < 0 ? -1 : 1) * .3 * ex; boxes[b].set(add([s(x), s(y) + fall, s(z)], sh), a * k, own ? COL.sun : '#8ff0ea', own ? 1 : mix(1, .4, E8), own ? .2 + .15 * beat('cube', .5) + .2 * E8 : .08 + .1 * beat('cubes', .5), own ? .024 : .012); };
    put(0, 0, 0, 0, null, 0); [[-1, 0, 0, 'two2', 0], [0, -1, 0, 'four2', 0], [-1, -1, 0, 'four2', 1], [0, 0, -1, 'eight', 0], [-1, 0, -1, 'eight', 1], [0, -1, -1, 'eight', 2], [-1, -1, -1, 'eight', 3]].forEach((v, i) => put(i + 1, ...v));
    const cp = add(sh, [.5 * a, 0, .5 * a], p('mdf', .7, -.1)); q1.set(cp, .19 * pp('chq') * throb * (1 + .4 * beat('corn', .4) + .3 * beat('trapd', .4) + .3 * beat('fac', .4)));
    const ours = i => DIRS[i].every(v => v > 0); if (t < C('stack') + .3) { const g = p('flq', .5) * (1 - p('stack', .3)); if (g > .05) rays(o, 1.9 * g, null, { sel: t > C('cov') - .1 ? ours : null, rest: .25, r: .015 + .012 * p('cov', .3) }); } if (all > .05) rays(o, 2.5 * all, null, { sel: t > C('eighth') - .1 ? ours : null, rest: mix(1, .1, E8), r: .02 + .01 * E8 });
    if (is('trapd', 'split')) { const k = on('trapd', 'split', .3, .3); big.set(o, 2 * a * (1 + .05 * beat('mid', .5)), COL.sun, k, .03, .03); } 
    text('Φ = ?', W / 2, HY, 260 * pp('thru', .4, -.1), COL.ink, 1 - p('cov', .2)); const n = t > C('eight') ? 8 : t > C('four2') ? 4 : t > C('two2') ? 2 : 1; if (t > C('cov')) { if (t < C('stack')) text('4 of 32', W / 2, HY, 200 * pp('bit'), COL.sun, 1 - p('stack', .15, -.15)); else count(n, 1 - p('all2', .2), n > 1 ? 'cubes' : 'cube', ['two2', 'four2', 'eight']); }
    if (t > C('all2')) count(32, (1 - p('split', .2)) * p('all2', .1), 'arrows out', ['co2']); if (t > C('split')) { const g = 1 - p('slide', .2); text('32 ÷ 8 = 4 arrows', W / 2, HY - 170, 100, COL.ink, g * p('cubes', .2), 700); text('Φ = q / 8ε₀', W / 2, HY + 20, 200 * pp('eighth'), COL.sun, g); }
    text('your turn', W / 2, 230, 170 * pp('turn'), COL.sun); text('Φ =', 390, HY, 240 * pp('much'), COL.ink); text('?', 690, HY, 380 * pp('now') * (1 + .05 * Math.sin(t * 7)), COL.sun);
  }
  pen(g => { g.fillStyle = COL.sun; g.fillRect(0, 0, W * t / dur, 12); }); return finish(t);
}
let STAR = 0; { const S = { c: [0, -.85, 0], R: 1.45 }; let b = 9; DIRS.forEach((d, i) => { const c = crossings(S, straight([0, 1.35, 0], d, 5)); if (c.length === 2) { const v = Math.abs(len(add(c[1].p, c[0].p, -1)) - 1.7); if (v < b) { b = v; STAR = i; } } }); }
globalThis.LESSON = { dur, cues, draw, gpu }; 
