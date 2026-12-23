// Electric potential page: walk a small charge along the ground between two charges; height is potential, slope is field.
{
const { $, arrow, goals, dragging } = globalThis.Lesson, Y0 = 175, XS = [120, 320], SOFT = 30, AMP = 3300;   // drawing units; zero potential at height Y0
let q = [1, 1], x = 60;
/** height above zero at x, and how steep it is there; the tip of each hill is rounded off so that it fits */
const height = (q, x) => q.reduce((s, c, i) => s + c * AMP / Math.hypot(x - XS[i], SOFT), 0), steep = (q, x) => q.reduce((s, c, i) => s - c * AMP * (x - XS[i]) / Math.hypot(x - XS[i], SOFT) ** 3, 0);
const goal = goals([['high', 'A flat place that is high up.', 'Between two pluses. Field zero, potential not zero.'], ['steep', 'A place with zero potential where the ground is steep.', 'Between a plus and a minus. Potential zero, field not zero.'], ['low', 'A flat place below zero.', 'Between two minuses. Field zero, potential negative.']]);
$('stage').innerHTML = `<line x1="0" x2="440" y1="${Y0}" y2="${Y0}" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="4 6"/><text x="8" y="${Y0 - 7}" style="font-size:15px">0</text><path id="up" fill="var(--out)" opacity=".22"/><path id="ground" stroke="var(--ink)" stroke-width="4" fill="none" stroke-linejoin="round"/><path id="tall" stroke="var(--in)" stroke-width="4" fill="none"/><path id="push" stroke="var(--amber)" stroke-width="6" fill="none"/>` +
  [0, 1].map(i => `<g class="tap" data-i="${i}" tabindex="0" role="button"><circle class="halo" r="30" fill="transparent"/><circle class="b" r="19"/><path stroke="var(--bg)" stroke-width="5" fill="none"/></g>`).join('') +
  `<g class="drag" id="hT" tabindex="0" role="button" aria-label="The small charge. Left and right arrow keys move it."><circle class="halo" r="28" fill="transparent"/><circle r="12" fill="#ffd21f" stroke="var(--ink)" stroke-width="2.5"/><text y="6" text-anchor="middle" style="fill:#16140d">+</text></g>`;
const draw = () => {
  const h = height(q, x), s = steep(q, x), flat = Math.abs(s) < .012, zero = Math.abs(h) < 1.5, pts = Array.from({ length: 111 }, (_, i) => `${i * 4} ${(Y0 - height(q, i * 4)).toFixed(1)}`).join('L'), n = Math.hypot(1, s), side = Math.sign(-s);
  $('ground').setAttribute('d', 'M' + pts); $('up').setAttribute('d', `M0 ${Y0}L${pts}L440 ${Y0}Z`); $('tall').setAttribute('d', zero ? '' : `M${x} ${Y0}V${(Y0 - h).toFixed(1)}M${x - 8} ${Y0}h16`);
  const cx = x - s / n * 14, cy = Y0 - h - 14 / n, l = Math.min(80, 60 * Math.abs(s)); $('hT').setAttribute('transform', `translate(${cx.toFixed(1)} ${cy.toFixed(1)})`); $('push').setAttribute('d', flat || l < 4 ? '' : arrow(cx + side / n * 15, cy + Math.abs(s) / n * 15, cx + side / n * (15 + l), cy + Math.abs(s) / n * (15 + l), 12));
  document.querySelectorAll('.tap').forEach((g, i) => { g.setAttribute('transform', `translate(${XS[i]} ${(Y0 - height(q, XS[i]) + (q[i] > 0 ? -24 : 24)).toFixed(1)})`); g.setAttribute('aria-label', `${i ? 'Right' : 'Left'} charge: ${q[i] > 0 ? 'plus' : 'minus'}`); g.querySelector('.b').setAttribute('fill', q[i] > 0 ? 'var(--out)' : 'var(--in)'); g.querySelector('path').setAttribute('d', 'M-8 0H8' + (q[i] > 0 ? 'M0 -8V8' : '')); });
  $('net').textContent = zero ? 'Potential = 0' : `Potential = ${h < 0 ? '−' : ''}${Math.abs(h / 20).toFixed(1)} V`; $('far').textContent = flat ? 'Field = 0 (flat)' : `Field: pushes ${side > 0 ? 'right' : 'left'}${Math.abs(s) > .3 ? ', hard' : ''}`;
  if (flat && h > 1.5 && Math.abs(x - 220) < 8) goal('high'); if (zero && !flat) goal('steep'); if (flat && h < -1.5 && Math.abs(x - 220) < 8) goal('low');
};
const move = v => { x = Math.max(14, Math.min(426, v)); if (Math.abs(x - 220) < 7) x = 220; draw(); }, flip = i => { q[i] = -q[i]; draw(); };
dragging($('stage'), (h, v) => move(v));
$('stage').addEventListener('click', e => { const g = e.target.closest('.tap'); if (g) flip(+g.dataset.i); });
$('stage').addEventListener('keydown', e => { const g = e.target.closest('.tap'), d = { ArrowLeft: -10, ArrowRight: 10 }[e.key]; if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); flip(+g.dataset.i); } else if (d && e.target.closest('.drag')) { e.preventDefault(); move(x + d); } });
$('reset').onclick = () => { q = [1, 1]; move(60); };
draw(); globalThis.Walk = { height, steep, XS, Y0 };
}
