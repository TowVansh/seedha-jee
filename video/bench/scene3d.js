// Every part of the kit once: to check the look, and how fast a machine draws.
import * as K from '../kit.js';
import { DIRS, crossings, skinPoint, straight, trace } from '../field.js';
const { COL } = K, skin = K.makeSkin(), q = K.makeCharge(), q2 = K.makeCharge(), tiny = K.makeCharge(true), win = K.makeWindow(), hand = K.makeHand(), box = K.makeBox(), box2 = K.makeBox(), panel = K.makePanel();
const paper = K.makePaper(g => { g.fillStyle = '#f7f1df'; g.fillRect(0, 0, 1000, 1300); g.fillStyle = '#1c2b2e'; g.font = '800 92px "Baloo 2"'; g.fillText('Q 7', 70, 150); g.fillRect(70, 200, 860, 8); });
const sheet = S => (u, v) => { const a = u * 2 * Math.PI, b = v * Math.PI; return skinPoint(S, [-Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]); };
const O = [0, 0, 0], ball = (S, k, pot) => skin.set(sheet(S), k, pot), out = (S, L) => { for (const d of DIRS) { const p = straight(O, d, L); K.arrow(p, { r: .022 }); for (const c of crossings(S, p)) K.dot(c.p, .05, '#fff'); } };
const PICS = [
  () => { K.look(.5, .2, 9); const S = { c: O, R: 1.75 }; q.set(O, .3); ball(S, 1, 0); out(S, 2.75); K.text('32', 540, 1420, 260, COL.sun); },
  () => { K.look(.5, .2, 9); const S = { c: O, R: 1.75, pot: 1 }; ball(S, 1, 1); out(S, 2.9); K.text('32', 540, 1420, 260, COL.sun); },
  () => { K.look(.5, .2, 9); const S = { c: O, R: 1.75, pot: .6, dent: 1, dd: K.unit([.5, .3, .8]), tw: .35 }; ball(S, 1, 1); hand.set(K.add(O, S.dd, 1.2), K.unit([.75, -.1, .65]), 1, .8); K.text('poke', 540, 1420, 160); },
  () => { K.look(-.5, .18, 9.5); win.set(1.3, 0, 1); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) K.arrow([[-2.4, (i - 1.5) * .6, (j - 1.5) * .6], [2.4, (i - 1.5) * .6, (j - 1.5) * .6]], { r: .024 }); K.text('16', 540, 1420, 260, COL.sun); },
  () => { K.look(.3, .12, 7.6); q.set([-1, 0, 0], .34); tiny.set([.75, 0, 0], .2, 1, 1, [-1, 0], 1); K.arrow([[1, 0, 0], [2, 0, 0]], { r: .05, col: COL.sun }); K.text('shove', 540, 1420, 160); },
  () => { K.look(.6, .35, 9); q.set([-.8, -.8, -.8], .26); box.set(O, 1.6, COL.sun, { fill: .1, r: .024 }); box2.set([-1.6, 0, 0], 1.6, '#8fe9e2', { fill: .04 }); K.lock(540, 1420, 160); },
  () => { K.look(.5, .1, 9); const cs = [{ p: [-.75, 0, 0], q: 1 }, { p: [.75, 0, 0], q: -1 }], S = { c: O, R: 1.9 }; q.set(cs[0].p, .27); q2.set(cs[1].p, .27, -1); ball(S, 1, 0); for (const d of DIRS) { const p = trace(cs, K.add(cs[0].p, d, .25), 7); K.arrow(p, { r: .018, at: [.5] }); for (const c of crossings(S, p)) K.dot(c.p, .05, c.out ? '#fff' : COL.blue); } K.text('0', 540, 1420, 260); },
  () => { K.look(0, 0, 7); paper.visible = true; paper.position.set(0, .1, 0); K.text('exam', 540, 1420, 160, COL.sun); },
];
globalThis.LESSON = { cues: { a: 0 }, dur: PICS.length, gpu: K.gpu, draw(t) { K.begin(t); K.backdrop('teal', 'teal', 0); K.look(0, 0, 9); ball({ c: O, R: 1 }, 0, 0); for (const c of [q, q2, tiny]) c.set(O, 0); win.set(1, 0, 0); hand.set(O, [0, 1, 0], 0); box.set(O, 1, '#fff', { k: 0 }); box2.set(O, 1, '#fff', { k: 0 }); panel.set(O, [1, 1, 1], 0); paper.visible = false; PICS[Math.min(PICS.length - 1, Math.floor(t))](t); return K.finish(); } };
