// Parts several lessons share, on top of kit.js and clock.js: lettering made of pieces, an endless sheet of charge, a curved patch, the exam sheet.
import * as K from './kit.js';
import { bar } from './clock.js';
const { T: G, W, COL, cl, mix, add, arrow, project, text, pen } = K;
export const AQUA = '#8ff0ea', TAU = 2 * Math.PI;
/** pieces of lettering set as one word around x: [text, size, { dy, col }] */
export const rich = (parts, x, y, k = 1, col = COL.ink) => { const ws = parts.map(([s, z]) => K.width(s, z)), all = ws.reduce((a, b) => a + b, 0); let a = x - all / 2; parts.forEach(([s, z, o = {}], i) => { text(s, a + ws[i] / 2, y + (o.dy || 0), z, o.col || col, k); a += ws[i]; }); return all; };
export const wideOf = parts => parts.reduce((a, [s, z]) => a + K.width(s, z), 0);
/** epsilon nought, to be spread into a rich() list */
export const eps = (z, col = COL.ink) => [['ε', z, { col }], ['0', z * .5, { dy: z * .24, col }]];
/** a fraction with pieces above and below the line */
export const richFrac = (top, bottom, x, y, z, k = 1, col = COL.ink) => { if (z < 3 || k < .02) return; rich(top, x, y - z * .52, k, col); bar(x, y + z * .03, Math.max(wideOf(top), wideOf(bottom)) * 1.14, col, k, z * .075); rich(bottom, x, y + z * .62, k, col); };
/** a push drawn as an arrow of length l */
export const shove = (at, dir, l, { r = .044, col = COL.sun, k = 1, faint = 0 } = {}) => { if (l > .02) arrow([at, add(at, dir, l)], { r: r * Math.min(1, .55 + l), head: 2.5, col, k, faint }); };
/** lettering that hangs over a point of the scene */
export const over = (at, up, s, z, col = COL.ink, k = 1, dx = 0) => { const m = project(add(at, [0, 1, 0], up)); text(s, m[0] + dx, m[1], z, col, k); };
export const cross = (x, y, s, k = 1) => pen(g => { if (k <= .01 || s <= 1) return; g.globalAlpha = cl(k); g.lineCap = 'round'; for (const [c, w] of [['#020d10', s * .42], [COL.red, s * .25]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x - s, y - s); g.lineTo(x + s, y + s); g.moveTo(x + s, y - s); g.lineTo(x - s, y + s); g.stroke(); } });
/** a sheet with no end in sight: it fades out before its edge. flat: lying down, else standing across the x axis; size: one number or [depth, height]; fade: along which of the two it fades */
export const makeSheet = () => { const m = new G.Mesh(new G.PlaneGeometry(1, 1), new G.ShaderMaterial({ transparent: true, depthWrite: false, side: G.DoubleSide, uniforms: { k: { value: 1 }, s: { value: new G.Vector2() }, e: { value: new G.Vector2() }, lit: { value: 0 }, c: { value: new G.Color() } }, vertexShader: 'varying vec2 u; void main(){ u=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'varying vec2 u; uniform float k,lit; uniform vec2 s,e; uniform vec3 c; float g(float x){ float d=abs(fract(x-.5)-.5)/fwidth(x); return 1.-smoothstep(.6,2.,d); } void main(){ float f=1.-smoothstep(.5,1.,length(u*e)*2.); float l=max(g(u.x*s.x*2.),g(u.y*s.y*2.)); gl_FragColor=vec4(c*(1.+.6*lit),(.2+.25*lit+.3*l)*f*k); }' })); m.renderOrder = 2; K.scene.add(m);
  return { set(at, size, col, k = 1, { flat = false, lit = 0, fade = [1, 1] } = {}) { m.visible = k > .02; if (!m.visible) return; m.position.set(...at); m.rotation.set(flat ? -Math.PI / 2 : 0, flat ? 0 : Math.PI / 2, 0); const [w, h] = [size].flat().length > 1 ? size : [size, size]; m.scale.set(w, h, 1); const u = m.material.uniforms; u.k.value = k; u.s.value.set(w, h); u.e.value.set(...fade); u.lit.value = lit; u.c.value.set(col); } }; };
/** a small curved tile: f(u, v) gives its points for u, v from -1 to 1 */
export const makePatch = (n = 10) => { const g = new G.PlaneGeometry(1, 1, n, n), P = g.attributes.position, m = new G.Mesh(g, new G.MeshBasicMaterial({ transparent: true, depthWrite: false, side: G.DoubleSide })); m.renderOrder = 3; m.frustumCulled = false; K.scene.add(m);
  return { set(f, k = 1, col = AQUA) { m.visible = k > .01; if (!m.visible) return; for (let j = 0, i = 0; j <= n; j++) for (let q = 0; q <= n; q++, i++) P.setXYZ(i, ...f(2 * q / n - 1, 2 * j / n - 1)); P.needsUpdate = true; m.material.opacity = cl(k); m.material.color.set(col); } }; };
/** the exam sheet: number, lines of text, and a picture drawn by pic(g, S) between y = 600 and 1000 */
export const examSheet = (no, lines, pic, z = 62) => K.makePaper(g => { const S = (s, x, y, z, w = 700, c = '#1b2a2e') => { g.font = `${w} ${z}px "Baloo 2", "M PLUS Rounded 1c", sans-serif`; g.fillStyle = c; g.fillText(s, x, y); };
  g.fillStyle = '#f8f2e1'; g.fillRect(0, 0, 1000, 1300); g.fillStyle = '#d8cfb4'; g.fillRect(70, 205, 860, 6); S('PHYSICS', 70, 160, 84, 800); S('Q ' + no, 770, 160, 84, 800, '#c2321f'); lines.forEach((s, i) => S(s, 70, 310 + i * z * 1.42, z)); g.strokeStyle = '#1b2a2e'; g.lineWidth = 8; g.lineCap = g.lineJoin = 'round'; pic(g, S);
  ['A', 'B', 'C', 'D'].forEach((s, i) => { g.strokeStyle = '#1b2a2e'; g.lineWidth = 6; g.beginPath(); g.arc(150 + i * 235, 1150, 44, 0, 7); g.stroke(); S(s, 130 + i * 235, 1172, 60); }); });
/** a line of ink with an arrow head, for pictures on the exam sheet */
export const ink = (g, a, b, h = 26) => { const d = Math.atan2(b[1] - a[1], b[0] - a[0]); g.beginPath(); g.moveTo(...a); g.lineTo(...b); for (const s of [-1, 1]) { g.moveTo(...b); g.lineTo(b[0] - h * Math.cos(d + s * .5), b[1] - h * Math.sin(d + s * .5)); } g.stroke(); };
