// The arithmetic behind the dipole pictures, on its own so it can be tested against the field of two real charges.
import { field } from '../field.js';
/** two charges, +1 and -1, a gap d apart, lying along y */
export const pairOf = d => [{ p: [0, d / 2, 0], q: 1 }, { p: [0, -d / 2, 0], q: -1 }];
/** pushes on a small charge r above the middle of the pair: by the plus, by the minus, and what is left */
export const pulls = (d, r) => { const a = 1 / (r - d / 2) ** 2, b = 1 / (r + d / 2) ** 2; return { push: a, pull: b, left: a - b }; };
/** field straight ahead and at the side, in units of k p / r cubed, positive along the dipole */
export const ahead = (d, r) => field(pairOf(d), [0, r, 0])[1] * r ** 3 / d, side = (d, r) => field(pairOf(d), [r, 0, 0])[1] * r ** 3 / d;
/** twist and energy at an angle a to a uniform field, in units of p E; work to turn from a to b */
export const twist = a => Math.sin(a), energy = a => -Math.cos(a), work = (a, b) => energy(b) - energy(a);
