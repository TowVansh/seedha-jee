// Coulomb's Law page: drag a small charge until the pushes from two fixed ones cancel.
{
const P = globalThis.Physics, { $, arrow, goals, dragging } = globalThis.Lesson;
const Y = 150, KINDS = { same: [4, 100, 340, '4q'], opp: [-4, 230, 350, '−4q'], nine: [9, 70, 370, '9q'] };   // charge in nC, where q and the big one sit; 10 drawing units = 1 cm
const goal = goals([['same', '4q: drag the yellow charge until it feels nothing.', 'One step from q, two steps from 4q.'], ['opp', '−4q: find the new spot.', 'Outside, next to q. One step from q, two from −4q.'], ['nine', '9q: find the spot.', 'One step from q, three steps from 9q.']]);
let kind = 'same', T = { x: 220, y: 70 };
const spot = k => { const [Q, a, b] = KINDS[k], r = Math.sqrt(Math.abs(Q)); return Q > 0 ? a + (b - a) / (1 + r) : a - (b - a) / (r - 1); };
/** push on +1 nC at (x, y) from a charge of q nC sitting on the line at x0, in µN */
const push = (q, x0, x, y) => P.field([{ x: x0 / 10, y: 0, q }], x / 10, (Y - y) / 10).slice(0, 2).map(v => v * 1e-3);

$('stage').innerHTML = `<line x1="0" x2="440" y1="${Y}" y2="${Y}" stroke="var(--faint)" stroke-width="1.5" stroke-dasharray="4 6"/><g id="steps2"></g><g id="fixed"></g>
  <path id="fB" stroke="var(--amber)" stroke-width="5" fill="none"/><path id="fA" stroke="var(--ink)" stroke-width="4" fill="none"/>
  <g class="drag" id="hT" tabindex="0" role="button" aria-label="The small charge. Arrow keys move it."><circle class="halo" r="30" fill="transparent"/><circle id="ringT" r="22" fill="none" stroke="var(--good)" stroke-width="4"/><circle r="13" fill="#ffd21f" stroke="var(--ink)" stroke-width="2.5"/><text y="6" text-anchor="middle" style="fill:#16140d">+</text></g>`;

const draw = () => {
  const [Q, a, b, name] = KINDS[kind], s = spot(kind), fA = push(1, a, T.x, T.y), fB = push(Q, b, T.x, T.y), ref = Math.hypot(...push(1, a, s, Y)), len = f => Math.hypot(...f), on = T.y === Y, found = on && T.x === s;
  const line = (id, f) => { const m = len(f), l = Math.min(95, 34 * m / ref); $(id).setAttribute('d', l < 3 ? '' : arrow(T.x + f[0] / m * 17, T.y - f[1] / m * 17, T.x + f[0] / m * (17 + l), T.y - f[1] / m * (17 + l), 10)); }; line('fA', fA); line('fB', fB);
  $('hT').setAttribute('transform', `translate(${T.x} ${T.y})`); $('ringT').style.display = found ? '' : 'none';
  const r1 = Math.hypot(T.x - a, T.y - Y) / 10, r2 = Math.hypot(T.x - b, T.y - Y) / 10, step = Math.abs(s - a), ends = Q > 0 ? [a, s, b] : [s, a, b];
  $('steps2').innerHTML = found ? `<path d="M${ends[0]} ${Y + 62}H${ends[2]}${Array.from({ length: Math.round((ends[2] - ends[0]) / step) + 1 }, (_, i) => `M${ends[0] + i * step} ${Y + 54}v16`).join('')}" stroke="var(--good)" stroke-width="3" fill="none"/>` + (Q > 0 ? [[(a + s) / 2, '1'], [(s + b) / 2, String(Math.round((b - s) / step))]] : [[(s + a) / 2, '1'], [(a + b) / 2, '1']]).map(([x, w]) => `<text x="${x}" y="${Y + 92}" text-anchor="middle" style="font-size:22px">${w}</text>`).join('') : '';
  const net = [fA[0] + fB[0], fA[1] + fB[1]], m = len(net);
  $('net').textContent = found ? 'Total push = 0' : `Total push = ${m.toFixed(1)} µN`;
  $('far').textContent = `${r1.toFixed(1)} cm from q, ${r2.toFixed(1)} cm from ${name}`;
  const top = Math.max(len(fA), len(fB)); for (const [k, f] of [['A', fA], ['B', fB]]) { $('b' + k).style.width = len(f) / top * 100 + '%'; $('v' + k).textContent = len(f).toFixed(1); }
  if (found) goal(kind);
};
const move = (x, y) => {
  x = Math.max(16, Math.min(424, x)); y = Math.max(20, Math.min(280, y)); const s = spot(kind), [, a, b] = KINDS[kind];
  if (Math.abs(y - Y) < 9) y = Y;                                     // easy to stay on the line
  if (Math.hypot(x - s, y - Y) < 6) { x = s; y = Y; }                 // and to land on the spot
  for (const c of [a, b]) { const d = Math.hypot(x - c, y - Y), keep = c === a ? 34 : 42; if (d < keep) { const u = d < 1 ? [0, -1] : [(x - c) / d, (y - Y) / d]; x = c + u[0] * keep; y = Y + u[1] * keep; } }
  T = { x, y }; draw();
};
const pick = k => {
  kind = k; const [Q, a, b, name] = KINDS[k], s = 'text-anchor="middle" style="fill:var(--bg)"';
  $('fixed').innerHTML = `<circle cx="${a}" cy="${Y}" r="17" fill="var(--out)"/><text x="${a}" y="${Y + 6}" ${s}>+q</text><circle cx="${b}" cy="${Y}" r="27" fill="var(${Q > 0 ? '--out' : '--in'})"/><text x="${b}" y="${Y + 6}" ${s}>${Q > 0 ? '+' : ''}${name}</text>`;
  $('nB').textContent = 'From ' + name; document.querySelectorAll('#kinds button').forEach(x => x.setAttribute('aria-pressed', x.dataset.k === k)); move((a + b) / 2, 70);
};
dragging($('stage'), (h, x, y) => move(x, y));
$('stage').addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d || !e.target.closest('.drag')) return; e.preventDefault(); const k = d[1] || T.y !== Y ? 10 : 5; move(T.x + d[0] * k, T.y + d[1] * k); });
$('kinds').onclick = e => { const b = e.target.closest('button'); if (b) pick(b.dataset.k); };
pick('same');
globalThis.Spot = { spot, push, KINDS, Y };
}
