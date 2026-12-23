// Series and parallel page: two capacitors as water tanks on a 12 V battery, and the one tank that acts the same.
{
const { $, goals } = globalThis.Lesson, BAT = 12, PX = 15, W = 13, FOOT = 284, LX = 124, RX = 344;   // volts; drawing units per volt and per µF; the floor; middle of the two tanks and of the one tank
const goal = goals([['small', 'Make 2 µF out of two bigger ones.', 'One after the other: 3 and 6, or 4 and 4. The total is below the smallest.'], ['eight', 'Put exactly 8 V on one of them.', 'One after the other, one twice as wide. The narrow one stands taller.'], ['three', 'Give one of them three times the charge.', 'Side by side, one three times as wide. One after the other they always hold the same.']]);
let how = 'par', a = 2, b = 5;
/** total, voltage on each and charge on each */
const solve = (how, a, b) => { if (how === 'par') return { C: a + b, V: [BAT, BAT], q: [a * BAT, b * BAT] }; const C = a * b / (a + b), q = C * BAT; return { C, V: [q / a, q / b], q: [q, q] }; };
const n = v => +v.toFixed(1), tank = (x, foot, c, v, roof) => { const w = c * W, h = v * PX; return `<rect x="${(x - w / 2).toFixed(1)}" y="${(foot - h).toFixed(1)}" width="${w}" height="${h.toFixed(1)}" fill="var(--in)" opacity=".55"/><path d="M${(x - w / 2).toFixed(1)} ${(foot - h - roof).toFixed(1)}V${foot.toFixed(1)}H${(x + w / 2).toFixed(1)}V${(foot - h - roof).toFixed(1)}" fill="none" stroke="var(--ink)" stroke-width="4" stroke-linejoin="round"/>`; }, say = (x, y, s, mid = 'middle') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${mid}">${s}</text>`;
const draw = () => {
  const { C, V, q } = solve(how, a, b); let s = `<path d="M8 ${FOOT}H432" stroke="var(--faint)" stroke-width="2"/>`;
  if (how === 'par') { const gap = 24, l = LX - (a * W + b * W + gap) / 2, xa = l + a * W / 2, xb = l + a * W + gap + b * W / 2; s += tank(xa, FOOT, a, BAT, 16) + tank(xb, FOOT, b, BAT, 16) + `<path d="M${l - 14} ${FOOT - BAT * PX}H${l + a * W + gap + b * W + 14}" stroke="var(--out)" stroke-width="3" stroke-dasharray="8 6"/>` + say(xa - (a < 3 ? 6 : 0), FOOT + 24, a + ' µF') + say(xb + (b < 3 ? 6 : 0), FOOT + 24, b + ' µF') + say(LX, FOOT - BAT * PX - 28, 'both 12 V'); }
  else { const h = V[0] * PX, x2 = LX + Math.max(a, b) * W / 2 + 10; s += tank(LX, FOOT, a, V[0], 0) + tank(LX, FOOT - h, b, V[1], 14) + say(x2, FOOT - h / 2 + 6, n(V[0]) + ' V', 'start') + say(x2, FOOT - h - V[1] * PX / 2 + 6, n(V[1]) + ' V', 'start') + say(LX, FOOT + 24, `${a} µF, then ${b} µF`); }
  s += tank(RX, FOOT, C, BAT, 16) + say(RX, FOOT + 24, n(C) + ' µF') + say(RX, 30, 'acts like') + say(RX, FOOT - BAT * PX - 28, '12 V'); $('stage').innerHTML = s;
  $('net').textContent = `Together: ${n(C)} µF`; $('far').textContent = how === 'par' ? `The same height. Charges: ${q[0]} µC and ${q[1]} µC.` : `The same water: ${n(q[0])} µC in both.`;
  for (const [id, v] of [['a', a], ['b', b]]) { $(id).value = v; $(id + 'Out').textContent = v + ' µF'; } document.querySelectorAll('#kinds button').forEach(x => x.setAttribute('aria-pressed', x.dataset.k === how));
};
const near = (x, y) => Math.abs(x - y) < 1e-9, check = () => { const { C, V, q } = solve(how, a, b); if (how === 'ser' && near(C, 2) && a > 2 && b > 2) goal('small'); if (how === 'ser' && near(Math.max(...V), 8)) goal('eight'); if (how === 'par' && near(Math.max(...q), 3 * Math.min(...q))) goal('three');
};
$('a').oninput = e => { a = +e.target.value; draw(); }; $('b').oninput = e => { b = +e.target.value; draw(); }; $('a').onchange = $('b').onchange = check;   // only where you stop, not on the way
$('kinds').onclick = e => { const x = e.target.closest('button'); if (x) { how = x.dataset.k; draw(); check(); } };
draw(); globalThis.Join = { solve };
}
