// Where pairs of electrons settle round an atom, on its own so it can be tested. A direction is [x, y, z] of length 1.
const RAD = Math.PI / 180, unit = v => { const n = Math.hypot(...v) || 1; return v.map(x => x / n); };
export const between = (a, b) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) / RAD;
/** a direction: down degrees away from straight up, round degrees about the vertical (0 = right, 90 = towards you) */
export const dir = (down, round) => [Math.sin(down * RAD) * Math.cos(round * RAD), Math.cos(down * RAD), Math.sin(down * RAD) * Math.sin(round * RAD)];
/** pairs that push each other round a ball until nothing moves; hard: how hard each one pushes */
export const settle = (start, hard = [], steps = 6000, rate = .01) => { let d = start.map(unit); for (let n = 0; n < steps; n++) d = d.map((a, i) => { const f = [0, 0, 0]; d.forEach((b, j) => { if (i === j) return; const v = a.map((x, k) => x - b[k]), l = Math.hypot(...v) || 1e-9, h = (hard[i] ?? 1) * (hard[j] ?? 1); v.forEach((x, k) => { f[k] += h * x / l ** 3; }); }); return unit(a.map((x, k) => x + rate * f[k])); }); return d; };
// the same place in each list is the same pair, so one picture can move into the next
export const TWO = [[-1, 0, 0], [1, 0, 0]], THREE = [[-Math.sqrt(3) / 2, -.5, 0], [Math.sqrt(3) / 2, -.5, 0], [0, 1, 0]], CROSS = [[-1, 0, 0], [1, 0, 0], [0, 1, 0], [0, -1, 0]];
const tilt = Math.acos(-1 / 3) / RAD; export const FOUR = [dir(tilt, 150), dir(tilt, 30), [0, 1, 0], dir(tilt, 270)];
export const FIVE = [dir(90, 140), dir(90, 20), [0, 1, 0], dir(90, 260), [0, -1, 0]], SIX = [[-1, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, -1], [0, -1, 0], [0, 0, 1]];
/** three bonds under a lone pair with this angle between any two of them */
export const umbrella = angle => { const c = -Math.sqrt((Math.cos(angle * RAD) + .5) / 1.5), d = Math.acos(c) / RAD; return [dir(d, 150), dir(d, 30), [0, 1, 0], dir(d, 270)]; };
/** two bonds this far apart, two lone pairs behind them */
export const bent = (angle, lone = 114) => [dir(180 - angle / 2, 180), dir(180 - angle / 2, 0), dir(lone / 2, 90), dir(lone / 2, 270)];
export const AMMONIA = umbrella(107), WATER = bent(104.5), NH3 = 107, H2O = 104.5, FREE = 109.5;
