// The arithmetic behind the pictures, on its own so it can be tested.
/** size and sign of the push between charges a and b, r steps apart (k = 1); plus = away from each other */
export const push1 = (a, b, r) => a * b / r ** 2;
/** 36 arrows leaving a charge through a square, six by six; [1, y, z] per step to the right */
export const STEP = .9, SPREAD = .36, SIDE = 2 * SPREAD * STEP, RAYS = [-5, -3, -1, 1, 3, 5].flatMap(y => [-5, -3, -1, 1, 3, 5].map(z => [1, y / 6 * SPREAD, z / 6 * SPREAD]));
/** middles [y, z] of the tiles they cover m steps away; every tile is the same size */
export const tilesAt = m => Array.from({ length: m * m }, (_, i) => [((m - 1) / 2 - Math.floor(i / m)) * SIDE, (i % m - (m - 1) / 2) * SIDE]);
/** which arrows land on one of those tiles */
export const raysIn = (m, [y, z]) => RAYS.map((d, i) => Math.abs(d[1] * m * STEP - y) < SIDE / 2 && Math.abs(d[2] * m * STEP - z) < SIDE / 2 ? i : -1).filter(i => i >= 0);
