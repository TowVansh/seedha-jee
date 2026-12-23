// The arithmetic behind the pictures, on its own so it can be tested.
/** the ground: potential drawn as height, with the tip of each hill rounded off so that it fits on the screen; charges: [{ x, z, q }] */
export const AMP = .62, SOFT = .36, ground = (charges, x, z) => charges.reduce((s, c) => s + AMP * c.q / Math.hypot(x - c.x, z - c.z, SOFT), 0);
/** how steep the ground h(x, z) is, along x and along z */
export const slope = (h, x, z, e = 1e-3) => [(h(x + e, z) - h(x - e, z)) / 2 / e, (h(x, z + e) - h(x, z - e)) / 2 / e];
/** potential of a charge q at distance r, in the units where the video's numbers come out in volts */
export const volts = (q, r) => q / r;
/** the two charges near one point: equal charges, one nearer than the other */
export const NEAR = { q: 3, r: 1 }, FARTHER = { q: 3, r: 1.5 };
/** a charged hollow ball of radius R at v volts: the same everywhere inside, falling as 1/r outside */
export const shell = (r, R, v = 10) => r < R ? v : v * R / r;
/** n equal drops of one volt joined into one: charge n times, radius cube root of n times */
export const joined = n => { const radius = Math.cbrt(n); return { charge: n, radius, volts: n / radius }; };
