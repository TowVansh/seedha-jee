// Complex Numbers page: drag w and see all its powers, each one the same stretch and turn further.
{
const { $, arrow, goals, dragging } = globalThis.Lesson, CX = 220, CY = 165, U = 100, MANY = 24, RAD = Math.PI / 180;   // middle of the picture, drawing units per 1, how many powers
const goal = goals([['square', 'Make w² land on −1.', 'w is i, or −i: a quarter turn, done twice.'], ['cube', 'Make w³ land on 1, with w somewhere else.', 'A cube root of 1. Three turns of 120° bring you home.'], ['spiral', 'Make the powers run into 0 in a spiral.', 'The size of w is below 1, so every step shrinks it.']]);
let r = 1, deg = 45; const num = v => +v.toFixed(2), turned = a => ((a % 360) + 360) % 360, power = n => { const a = n * deg * RAD, s = r ** n; return [s * Math.cos(a), s * Math.sin(a)]; }, at = n => { const [x, y] = power(n); return [CX + U * x, CY - U * y]; };
const say = (x, y, s, size = 18) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" style="font-size:${size}px">${s}</text>`;
$('stage').innerHTML = `<path d="M8 ${CY}H432M${CX} 8V322" stroke="var(--faint)" stroke-width="2"/><circle cx="${CX}" cy="${CY}" r="${U}" fill="none" stroke="var(--faint)" stroke-width="2"/>${say(CX + U + 13, CY + 20, '1')}${say(CX - U - 17, CY + 20, '−1')}${say(CX + 11, CY - U - 8, 'i')}${say(CX + 15, CY + U + 20, '−i')}<g id="steps2"></g><path id="arm" stroke="var(--amber)" stroke-width="5" stroke-linejoin="round" fill="none"/><g class="drag" id="hT" tabindex="0" role="button" aria-label="The number w. Left and right arrow keys turn it, up and down change its size."><circle class="halo" r="28" fill="transparent"/><circle r="13" fill="#ffd21f" stroke="var(--ink)" stroke-width="2.5"/><text y="6" text-anchor="middle" style="font-size:18px;fill:#16140d">w</text></g>`;
const words = n => { const s = num(r ** n), a = turned(n * deg); return s === 1 && a === 0 ? 'back at 1' : `size ${s} at ${a}°`; };
const draw = () => {
  const P = Array.from({ length: MANY + 1 }, (_, n) => at(n)), on = ([x, y]) => x > -40 && x < 480 && y > -40 && y < 370, last = P.findIndex(q => !on(q)), Q = last < 0 ? P : P.slice(0, last + 1);
  $('steps2').innerHTML = `<path d="M${Q.map(q => q.map(v => v.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="var(--in)" stroke-width="2"/>` + Q.map(([x, y], n) => n < 2 ? '' : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${n < 4 ? 8 : 5}" fill="var(${n === 2 ? '--out' : '--in'})"/>`).reverse().join('') + [2, 3].filter(n => Q[n] && Math.hypot(Q[n][0] - CX, Q[n][1] - CY) > 24).map(n => { const [x, y] = Q[n], d = Math.hypot(x - CX, y - CY), k = (d - 24) / d; return say(CX + (x - CX) * k, CY + (y - CY) * k + 6, n === 2 ? 'w²' : 'w³', 17); }).join('');
  const [x, y] = at(1), d = Math.hypot(x - CX, y - CY), k = Math.max(0, d - 14) / d; $('arm').setAttribute('d', arrow(CX, CY, CX + (x - CX) * k, CY + (y - CY) * k, 11)); $('hT').setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
  $('net').textContent = `w: size ${num(r)} at ${deg}°`; $('far').textContent = `w² is ${words(2)}. w³ is ${words(3)}.`;
};
const check = () => { if (r === 1 && deg % 180 === 90) goal('square'); if (r === 1 && deg % 120 === 0 && deg) goal('cube'); if (r < 1 && deg % 180) goal('spiral'); };   // only where you stop, not on the way
const put = (size, angle) => { r = Math.max(.3, Math.min(1.4, Math.round(size * 10) / 10)); deg = turned(Math.round(angle / 15) * 15); draw(); };
dragging($('stage'), (h, x, y) => put(Math.hypot(x - CX, y - CY) / U, Math.atan2(CY - y, x - CX) / RAD), check);
$('stage').addEventListener('keydown', e => { const d = { ArrowLeft: [0, 15], ArrowRight: [0, -15], ArrowUp: [.1, 0], ArrowDown: [-.1, 0] }[e.key]; if (d && e.target.closest('.drag')) { e.preventDefault(); put(r + d[0], deg + d[1]); check(); } });
$('reset').onclick = () => put(1, 45); draw(); globalThis.Power = { power, at };
}
