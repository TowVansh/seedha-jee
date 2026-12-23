// The arithmetic behind the pictures of complex numbers, on its own so it can be tested. A number is [across, up].
export const mul = ([a, b], [c, d]) => [a * c - b * d, a * d + b * c], size = ([a, b]) => Math.hypot(a, b), angle = ([a, b]) => Math.atan2(b, a);
export const polar = (r, deg) => [r * Math.cos(deg * Math.PI / 180), r * Math.sin(deg * Math.PI / 180)];
/** what is left of n quarter turns once every four of them are dropped, and where that ends */
export const leftover = n => n % 4, iPower = n => [[1, 0], [0, 1], [-1, 0], [0, -1]][leftover(n)];
export const roots = n => Array.from({ length: n }, (_, k) => polar(1, 360 * k / n));
export const POINT = [3, 4], A = { r: 2, deg: 20 }, B = { r: 3, deg: 40 }, POWER = 2026;
