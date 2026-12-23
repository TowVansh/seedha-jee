// Conductors page: two metal balls joined by a wire share 12 µC; change the size of the right one.
{
const { $, arrow, goals, dragging } = globalThis.Lesson, BIG = 3, TOTAL = 12, CM = 29, Y = 128, XA = 112, XB = 322;   // radius in cm, charge in µC, drawing units per cm
/** charge on the left ball and on the right one: the same voltage kq/r, so charge goes with the radius */
const share = r => [TOTAL * BIG / (BIG + r), TOTAL * r / (BIG + r)], at = (q, r) => q / r ** 2;
const goal = goals([['three', 'Leave exactly 3 µC on the right ball.', 'A third of the radius, a third of the charge: 3 and 9.'], ['twice', 'Make the field at the right ball twice as strong.', 'Half the radius. At the same voltage, E = V / r.'], ['same', 'Make both hold the same charge.', 'Only when they are the same size.']]);
let r = 2; const num = v => +v.toFixed(1);
$('stage').innerHTML = `<path d="M${XA} ${Y}H${XB}" stroke="var(--amber)" stroke-width="5"/><g id="balls"></g><path id="push" stroke="var(--out)" stroke-width="3" fill="none"/><g class="drag" id="hT" tabindex="0" role="button" aria-label="Size of the right ball. Arrow keys change it."><circle class="halo" r="28" fill="transparent"/><circle r="12" fill="#ffd21f" stroke="var(--ink)" stroke-width="2.5"/><path d="M-5 -5L5 5M5 0V5H0M-5 0V-5H0" stroke="#16140d" stroke-width="2.5" fill="none"/></g>`;
const ball = (x, r, q) => { const R = r * CM, n = Math.round(q * 4); return `<circle cx="${x}" cy="${Y}" r="${R}" fill="var(--soft)" stroke="var(--ink)" stroke-width="3"/><path d="${Array.from({ length: n }, (_, i) => { const d = (R - 5) * Math.sqrt((i + .5) / n), a = i * 2.39996; return `M${(x + d * Math.cos(a) - 3.5).toFixed(1)} ${(Y + d * Math.sin(a)).toFixed(1)}h7m-3.5 -3.5v7`; }).join('')}" stroke="var(--out)" stroke-width="2.4"/><text x="${x}" y="284" text-anchor="middle" style="font-size:24px">${num(q)} µC</text><text x="${x}" y="312" text-anchor="middle" style="font-size:15px">radius ${r} cm</text>`; };
const rays = (x, r, q) => Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, R = r * CM + 5, l = Math.min(74, 13 * at(q, r)); return arrow(x + R * Math.cos(a), Y + R * Math.sin(a), x + (R + l) * Math.cos(a), Y + (R + l) * Math.sin(a), Math.min(9, 3 + l / 6)); }).join('');
const draw = () => {
  const [qa, qb] = share(r), k = num(at(qb, r) / at(qa, BIG)), d = r * CM * Math.SQRT1_2; $('balls').innerHTML = ball(XA, BIG, qa) + ball(XB, r, qb); $('push').setAttribute('d', rays(XA, BIG, qa) + rays(XB, r, qb)); $('hT').setAttribute('transform', `translate(${(XB + d).toFixed(1)} ${(Y + d).toFixed(1)})`);
  $('net').textContent = `${num(qa)} µC and ${num(qb)} µC`; $('far').textContent = `The same voltage on both. ${k === 1 ? 'The same field too.' : `The field at the right ball is ${k} times as strong.`}`;
};
const check = () => { if (r === 1) goal('three'); if (r === 1.5) goal('twice'); if (r === 3) goal('same'); };   // only where you stop, not on the way
const size = v => { r = Math.max(.5, Math.min(BIG, Math.round(v * 2) / 2)); draw(); };
dragging($('stage'), (h, x, y) => size(Math.hypot(x - XB, y - Y) / CM), check);
$('stage').addEventListener('keydown', e => { const d = { ArrowLeft: -.5, ArrowDown: -.5, ArrowRight: .5, ArrowUp: .5 }[e.key]; if (d && e.target.closest('.drag')) { e.preventDefault(); size(r + d); check(); } });
$('reset').onclick = () => size(2); draw(); globalThis.Share = { share, at, XB, Y, CM };
}
