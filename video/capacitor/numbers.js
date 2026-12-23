// The arithmetic behind the pictures, on its own so it can be tested.
export const BATTERY = 12, GLASS = 3;
/** capacitance next to a plain pair of plates of size 1, distance 1: area over distance, times K for what fills the gap */
export const width = ({ area = 1, gap = 1, K = 1 } = {}) => K * area / gap;
/** charge and voltage: a connected battery holds the voltage, a disconnected capacitor keeps its charge q (in units of the plain pair at 12 V) */
export const settle = (C, on, q = 1) => on ? { V: BATTERY, q: C } : { V: BATTERY * q / C, q };
/** energy, next to the plain pair at 12 V */
export const energy = (C, on, q = 1) => { const s = settle(C, on, q); return s.q * s.V / BATTERY; };
/** where charges sit on a plate: 36 places in a 6 x 6 grid, in an order that keeps any 6, 12, 24 or 36 of them evenly spread */
export const SEATS = (() => { const all = []; for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) all.push([r, c, (2 * r + c) % 6]); const rank = m => m === 0 ? 0 : m === 3 ? 1 : 2 + (m === 1 || m === 4 ? 0 : 1); return all.sort((a, b) => rank(a[2]) - rank(b[2])).map(([r, c]) => [(c - 2.5) / 6, (2.5 - r) / 6]); })();
export const PLAIN = 12;
