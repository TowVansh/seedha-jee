// Electric field page: fill, empty or flip the corners of a hexagon and see the field at its centre.
{
const { $, arrow, goals } = globalThis.Lesson, CX = 220, CY = 165, R = 118, ONE = 44, SQ = Math.sqrt(3);
const at = i => [CX + R * Math.sin(i * Math.PI / 3), CY - R * Math.cos(i * Math.PI / 3)];       // corner 0 on top, then clockwise
/** field at the centre in units of kq/r², x right, y down: a plus pushes away from its corner, a minus pulls towards it */
const total = q => q.reduce(([x, y], v, i) => [x - v * Math.sin(i * Math.PI / 3), y + v * Math.cos(i * Math.PI / 3)], [0, 0]);
const NAMES = { 1: 'plus', 0: 'empty', '-1': 'minus' }; let q = [1, 1, 1, 1, 1, 1];
const goal = goals([['gap', 'Empty one corner. Which way does the thick arrow point?', 'Straight at the gap, as strong as one charge.'], ['three', 'Get zero with only 3 charges left.', 'Every second corner. Three equal arrows, 120° apart, cancel.'], ['two', 'Use all six corners and get a field of 2.', 'Turn one plus into a minus. Now it pulls the same way its partner pushes.']]);
$('stage').innerHTML = `<polygon points="${[0, 1, 2, 3, 4, 5].map(i => at(i).map(v => v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="var(--faint)" stroke-width="2"/><path id="thin" stroke="var(--amber)" stroke-width="2.5" fill="none"/><path id="sum" stroke="var(--out)" stroke-width="8" fill="none" stroke-linejoin="round"/><circle cx="${CX}" cy="${CY}" r="5" fill="var(--ink)"/>` +
  [0, 1, 2, 3, 4, 5].map(i => `<g class="tap" data-i="${i}" tabindex="0" role="button" transform="translate(${at(i).map(v => v.toFixed(1)).join(' ')})"><circle class="halo" r="31" fill="transparent"/><circle class="b" r="21"/><path class="s" stroke="var(--bg)" stroke-width="5" fill="none"/></g>`).join('');
const draw = () => {
  const [x, y] = total(q), m = Math.hypot(x, y), n = q.filter(Boolean).length; let thin = '';
  q.forEach((v, i) => { const g = $('stage').querySelector(`[data-i="${i}"]`), b = g.querySelector('.b'), d = [-Math.sin(i * Math.PI / 3) * v, Math.cos(i * Math.PI / 3) * v]; g.setAttribute('aria-label', `Corner ${i + 1}: ${NAMES[v]}`); b.setAttribute('fill', v > 0 ? 'var(--out)' : v < 0 ? 'var(--in)' : 'var(--bg)'); b.setAttribute('stroke', v ? 'none' : 'var(--faint)'); b.setAttribute('stroke-width', 2.5); b.setAttribute('stroke-dasharray', '6 5'); g.querySelector('.s').setAttribute('d', v ? 'M-9 0H9' + (v > 0 ? 'M0 -9V9' : '') : ''); if (v) thin += arrow(CX + d[0] * 9, CY + d[1] * 9, CX + d[0] * (9 + ONE), CY + d[1] * (9 + ONE), 8); });
  $('thin').setAttribute('d', thin); $('sum').setAttribute('d', m > .01 ? arrow(CX, CY, CX + x * ONE, CY + y * ONE, 18) : '');
  $('net').textContent = m < .01 ? 'Field = 0' : `Field = ${Math.abs(m - SQ) < .01 ? '√3' : +m.toFixed(2)} × kq/r²`; $('far').textContent = `${n} charge${n === 1 ? '' : 's'} on the corners.`;
  if (n === 5 && q.every(v => v >= 0)) goal('gap'); if (n === 3 && m < .01) goal('three'); if (n === 6 && Math.abs(m - 2) < .01) goal('two');
};
const flip = i => { q[i] = q[i] === 1 ? 0 : q[i] === 0 ? -1 : 1; draw(); };
$('stage').addEventListener('click', e => { const g = e.target.closest('.tap'); if (g) flip(+g.dataset.i); });
$('stage').addEventListener('keydown', e => { const g = e.target.closest('.tap'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); flip(+g.dataset.i); } });
$('reset').onclick = () => { q = [1, 1, 1, 1, 1, 1]; draw(); };
draw();
}
