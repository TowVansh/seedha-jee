// How far apart field lines get, on its own so it can be tested against the real field of real charges.
export const LINES = 16;
/** how much wider a bundle of lines is at h times the first distance: [one way, the other way] */
export const spread = (kind, h) => ({ point: [h, h], wire: [h, 1], sheet: [1, 1] })[kind];
/** its area next to the first one, and so the field next to the first field */
export const area = (kind, h) => { const [a, b] = spread(kind, h); return a * b; }, field = (kind, h) => 1 / area(kind, h);
/** field next to two endless sheets with charge s1 (at x = -d) and s2 (at x = d), in units of sigma over epsilon nought, positive to the right */
export const pair = (s1, s2, x, d = 1) => (s1 * Math.sign(x + d) + s2 * Math.sign(x - d)) / 2;
