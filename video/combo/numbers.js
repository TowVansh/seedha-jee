// The arithmetic behind the pictures of joined capacitors, on its own so it can be tested. Widths in C, heights in volts, water in C volts.
export const parallel = (a, b) => a + b, series = (a, b) => a * b / (a + b);
/** a tank of width c1 at v1 joined to one of width c2 at v2: the common height, and the energy before and after */
export const join = (c1, v1, c2, v2 = 0) => { const q = c1 * v1 + c2 * v2, V = q / (c1 + c2); return { q, V, before: (c1 * v1 ** 2 + c2 * v2 ** 2) / 2, after: (c1 + c2) * V ** 2 / 2 }; };
/** a chain of two across v volts: the same water q in both, and the height of each */
export const chain = (c1, c2, v) => { const q = series(c1, c2) * v; return { q, v1: q / c1, v2: q / c2 }; };
