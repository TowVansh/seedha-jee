// The arithmetic behind the conductor pictures, on its own so it can be tested.
/** voltage of a ball with charge q and radius r, and the field at its surface, both in units of k */
export const volts = (q, r) => q / r, strength = (q, r) => q / r ** 2;
/** two balls joined by a wire share q until their voltages match: [on the one with radius R, on the one with radius r] */
export const share = (q, R, r) => [q * R / (R + r), q * r / (R + r)];
/** n points spread evenly over a ball of radius 1 */
export const spots = n => Array.from({ length: n }, (_, i) => { const y = 1 - 2 * (i + .5) / n, a = i * Math.PI * (3 - Math.sqrt(5)), s = Math.sqrt(1 - y * y); return [s * Math.cos(a), y, s * Math.sin(a)]; });
export const BIG = 1.05, SMALL = BIG / 3, SET = 16, TURN = 9;
