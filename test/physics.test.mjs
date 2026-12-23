// Checks the lesson's numbers by direct integration, independent of the shortcuts the page teaches.
import '../physics.js'; import '../questions.js'; import test from 'node:test'; import assert from 'node:assert/strict';
const { field, sphereFlux, enclosed, keepOff, inside, PER_NC, GAP } = globalThis.Physics;
const near = (a, b, tol, m) => assert.ok(Math.abs(a - b) <= tol, `${m}: got ${a}, want ${b}`);
// Midpoint-rule flux through a rectangle: corner o, edge vectors u and v along axes (cm), normal axis n with sign s
const face = (f, o, u, v, n, s, N = 400) => { let t = 0; const lu = Math.hypot(...u), lv = Math.hypot(...v), dA = lu * lv / 1e4 / N / N;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const a = (i + .5) / N, b = (j + .5) / N; t += f(...o.map((c, k) => c + a * u[k] + b * v[k]))[n] * s * dA; } return t; };
const cube = (f, L, [x, y, z] = [0, 0, 0]) => { const X = [L, 0, 0], Y = [0, L, 0], Z = [0, 0, L]; return {
  x0: face(f, [x, y, z], Y, Z, 0, -1), x1: face(f, [x + L, y, z], Y, Z, 0, 1), y0: face(f, [x, y, z], X, Z, 1, -1), y1: face(f, [x, y + L, z], X, Z, 1, 1), z0: face(f, [x, y, z], X, Y, 2, -1), z1: face(f, [x, y, z + L], X, Y, 2, 1) }; };
const sum = o => Object.values(o).reduce((a, b) => a + b, 0), one = [{ x: 0, y: 0, z: 0, q: 1 }], F = (x, y, z) => field(one, x, y, z);

test('sphere flux equals q/eps0, including charges as close as the page allows', () => {
  for (const R of [5, 8, 12]) for (const c of [[{ x: 0, y: 0, q: 2 }], [{ x: R - GAP, y: 0, q: 2 }], [{ x: 0, y: R + GAP, q: 2 }], [{ x: 0, y: -(R - GAP), q: 1 }, { x: 2, y: 1, q: -1 }], [{ x: R + 2, y: 3, q: 1 }, { x: -1, y: 1, q: -1 }, { x: 1, y: 2, q: 2 }]])
    near(sphereFlux(c, R).net, enclosed(c, R) * PER_NC, 1, `R=${R} ${JSON.stringify(c)}`);
});
test('outside charge: field on surface, no net flux', () => { const c = [{ x: 15, y: 0, q: 2 }]; assert.ok(Math.hypot(...field(c, 8, 0)) > 100); assert.ok(sphereFlux(c, 8).out > 10); });
test('charges never sit on the surface', () => { for (let d = 0.5; d < 15; d += .1) for (const R of [5, 8, 12]) { const c = keepOff({ x: d, y: 0, q: 1 }, R); assert.ok(Math.abs(Math.hypot(c.x, c.y) - R) >= GAP - 1e-9); assert.equal(inside(c, R), d < R); } });
test('cube corner: 0 on touching faces, q/24 on far faces', () => { const f = cube(F, 10); for (const k of ['x0', 'y0', 'z0']) near(f[k], 0, 1e-6, k); for (const k of ['x1', 'y1', 'z1']) near(f[k], PER_NC / 24, .01, k); near(sum(f), PER_NC / 8, .03, 'total'); });
test('face-centre charge gives q/2', () => near(sum(cube(F, 10, [-5, -5, 0])), PER_NC / 2, .1, 'half'));
test('centre charge gives q/6 per face', () => near(cube(F, 10, [-5, -5, -5]).x1, PER_NC / 6, .01, 'sixth'));
test('mixed charges, 3 nC enclosed', () => near(3 * PER_NC, 339, 1, '339'));
test('hemisphere curved part is pi', () => { let t = 0; const n = 2000; for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI / 2; t += 100 * Math.cos(a) * 2 * Math.PI * .01 * Math.sin(a) * Math.PI / 2 / n; } near(t, Math.PI, 1e-4, 'pi'); });
test('E = 200x cube gives 25', () => near(sum(cube((x) => [200 * x / 100, 0, 0], 50)), 25, 1e-6, '25'));
test('every question lists each option once', () => { for (const q of Object.values(globalThis.QUESTIONS).flat()) assert.deepEqual([...q.order].sort(), q.o.map((_, i) => i), q.id); });
import { readFileSync, existsSync } from 'node:fs';
// Needs the video build folder: every count spoken in the video must match the real arrow crossings.
test('video: arrow counts are true', { skip: !existsSync(new URL('../video/build/cues.js', import.meta.url)) }, () => {
  for (const f of ['../video/build/cues.js', '../video/gauss/scene.js']) (0, eval)(readFileSync(new URL(f, import.meta.url), 'utf8'));
  const { crossings, DIRS } = globalThis.LESSON, net = (o, S, L = 6) => DIRS.reduce((n, d) => n + crossings(o, d, L, S).reduce((a, c) => a + (c.out ? 1 : -1), 0), 0);
  assert.equal(DIRS.length, 32); assert.equal(DIRS.filter(d => d.every(v => v > 0)).length, 4);
  for (const pot of [0, 1]) for (const o of [[0, 0, 0], [.6, .3, -.4], [-.6, -.5, .2]]) assert.equal(net(o, { c: [0, 0, 0], R: 1.6, pot }), 32);
  const S = { c: [0, -.75, 0], R: 1.4, pot: 0 }; assert.equal(net([0, 1.15, 0], S), 0); assert.equal(DIRS.filter(d => crossings([0, 1.15, 0], d, 6, S).length === 2).length, 4);
});
