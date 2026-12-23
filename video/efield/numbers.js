// The arithmetic behind the pictures, on its own so it can be tested.
import { field } from '../field.js';
export { field };
/** n points around a circle of radius R, lying flat or standing up, the first at angle a0 */
export const around = (n, R = 1, a0 = 0, standing = false) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * 2 * Math.PI, c = R * Math.cos(a), s = R * Math.sin(a); return standing ? [c, s, 0] : [c, 0, s]; });
/** field on the axis of a ring of radius 1 carrying charge 1, h above its centre; strongest at PEAK */
export const axis = h => h / (1 + h * h) ** 1.5, PEAK = 1 / Math.SQRT2;
/** the hexagon: 0 top, then anticlockwise; GAP is taken away first, NEXT second; i + 3 is the partner across */
export const HEX = around(6, 1.25, Math.PI / 2, true), GAP = 5, NEXT = 0, across = i => (i + 3) % 6;
