// Wire, sheet and hollow ball page: drag a charge away from four shapes and see which field fades, and how fast.
{
const { $, arrow, goals, dragging } = globalThis.Lesson, X0 = 80, U = 70, Y = 84, BASE = 300, VM = .52, RED = 'var(--out)';   // 70 drawing units = 1 m from X0; graph foot at BASE, VM units per V/m
/** field in V/m at r metres: every shape gives 100 at 1 m, and the wall of the hollow ball is at 1 m */
const field = (k, r) => k === 'sheet' ? 100 : k === 'wire' ? 100 / r : k === 'shell' && r < 1 ? 0 : 100 / r ** 2;
/** how wide and how tall the patch is that 16 lines cover at r, compared with 1 m */
const patch = (k, r) => k === 'sheet' ? [1, 1] : k === 'wire' ? [r, 1] : [r, r];
const goal = goals([['keep', 'Go to 4 m and still feel 100 V/m.', 'The sheet. Its lines have nowhere to spread.'], ['half', 'Feel exactly 50 V/m.', 'The wire, twice as far. Its lines spread sideways only, so twice the area.'], ['none', 'Feel nothing, with charge close by.', 'Anywhere inside the hollow ball, not only in the middle.']]);
let kind = 'point', r = 1;
const plus = (x, y, s = 5) => `M${x - s} ${y}h${2 * s}M${x} ${y - s}v${2 * s}`, xy = (r, e) => `${(X0 + r * U).toFixed(1)} ${(BASE - e * VM).toFixed(1)}`;
$('stage').innerHTML = `<clipPath id="top"><rect width="440" height="172"/></clipPath><g clip-path="url(#top)"><path id="lines" stroke="${RED}" stroke-width="1.5" opacity=".45" fill="none"/><g id="shape"></g></g>
  <path d="M${X0} 186V${BASE}H432" stroke="var(--ink)" stroke-width="2" fill="none"/><text x="${X0 - 12}" y="200" text-anchor="end">E</text>${[1, 2, 3, 4].map(i => `<path d="M${X0 + i * U} ${BASE}v6" stroke="var(--ink)" stroke-width="2"/><text x="${X0 + i * U}" y="${BASE + 23}" text-anchor="middle" style="font-size:15px">${i} m</text>`).join('')}
  <path id="curve" stroke="${RED}" stroke-width="4" fill="none" stroke-linejoin="round"/><path id="jump" stroke="${RED}" stroke-width="2" stroke-dasharray="4 5"/><path id="drop" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="4 6"/><circle id="at" r="7" fill="var(--ink)"/><path id="push" stroke="var(--amber)" stroke-width="6" fill="none"/>
  <g class="drag" id="hT" tabindex="0" role="button" aria-label="The small charge. Left and right arrow keys move it."><circle class="halo" r="30" fill="transparent"/><circle r="13" fill="#ffd21f" stroke="var(--ink)" stroke-width="2.5"/><text y="6" text-anchor="middle" style="fill:#16140d">+</text></g>`;
const SHAPES = {
  point: `<circle cx="${X0}" cy="${Y}" r="15" fill="${RED}"/><path d="${plus(X0, Y, 8)}" stroke="var(--bg)" stroke-width="4"/>`,
  wire: `<path d="M${X0} -4V176" stroke="${RED}" stroke-width="12"/><path d="${[14, 42, 70, 98, 126, 154].map(y => plus(X0, y, 4)).join('')}" stroke="var(--bg)" stroke-width="2.5"/>`,
  sheet: `<path d="M${X0 - 22} 34L${X0 + 22} -14V134L${X0 - 22} 182Z" fill="${RED}"/><path d="${[0, 1, 2, 3, 4].flatMap(j => [-11, 11].map(x => plus(X0 + x, 26 + j * 28 - x * 1.09 + 8, 4))).join('')}" stroke="var(--bg)" stroke-width="2.5"/>`,
  shell: `<circle cx="${X0}" cy="${Y}" r="${U}" fill="var(--soft)" stroke="${RED}" stroke-width="12"/><path d="${Array.from({ length: 16 }, (_, i) => plus(X0 + U * Math.cos(i * Math.PI / 8), Y + U * Math.sin(i * Math.PI / 8), 4)).join('')}" stroke="var(--bg)" stroke-width="2.5"/>` };
const draw = () => {
  const E = field(kind, r), x = X0 + r * U, [w, h] = patch(kind, r), inside = kind === 'shell' && r < 1, area = +(w * h).toFixed(2), ray = kind === 'point' ? 18 : U + 8;
  $('shape').innerHTML = SHAPES[kind]; $('lines').setAttribute('d', kind === 'wire' || kind === 'sheet' ? [14, 42, 70, 98, 126, 154].map(y => `M-10 ${y}H450`).join('') : Array.from({ length: 16 }, (_, i) => { const a = (i + .5) * Math.PI / 8; return `M${(X0 + ray * Math.cos(a)).toFixed(1)} ${(Y + ray * Math.sin(a)).toFixed(1)}L${(X0 + 500 * Math.cos(a)).toFixed(1)} ${(Y + 500 * Math.sin(a)).toFixed(1)}`; }).join(''));
  const from = { point: .69, wire: .48, sheet: 0, shell: 1 }[kind], pts = Array.from({ length: 61 }, (_, i) => from + (5 - from) * i / 60).map(v => xy(v, field(kind, v))).join('L'); $('curve').setAttribute('d', (kind === 'shell' ? `M${xy(0, 0)}L${xy(1, 0)}` : '') + 'M' + pts); $('jump').setAttribute('d', kind === 'shell' ? `M${xy(1, 0)}L${xy(1, 100)}` : '');
  $('hT').setAttribute('transform', `translate(${x} ${Y})`); $('drop').setAttribute('d', `M${x} ${Y + 14}V${BASE - E * VM}`); $('at').setAttribute('cx', x); $('at').setAttribute('cy', BASE - E * VM); $('push').setAttribute('d', E < 1 ? '' : arrow(x + 15, Y, x + 22 + E * .42, Y, 13));
  $('tile').innerHTML = inside ? '<text x="100" y="106" text-anchor="middle">no lines in here</text>' : `<rect x="${100 - 22 * w}" y="${100 - 22 * h}" width="${44 * w}" height="${44 * h}" fill="var(--soft)" stroke="var(--ink)" stroke-width="2"/>` + [-1.5, -.5, .5, 1.5].flatMap(i => [-1.5, -.5, .5, 1.5].map(j => `<circle cx="${100 + i * 11 * w}" cy="${100 + j * 11 * h}" r="3.6" fill="${RED}"/>`)).join('');
  $('net').textContent = `${+E.toFixed(1)} V/m at ${r} m`; $('far').textContent = inside ? 'All pushes cancel in here.' : area === 1 ? `16 lines, ${r === 1 ? 'on this patch.' : 'still on the same patch.'}` : `The same 16 lines, on ${area} times the area.`;
  document.querySelectorAll('#kinds button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === kind));
};
const check = () => { if (kind === 'sheet' && r === 4) goal('keep'); if (field(kind, r) === 50) goal('half'); if (kind === 'shell' && r < 1) goal('none'); };   // only where you stop, not on the way
const move = v => { r = Math.max(kind === 'shell' ? 0 : .75, Math.min(4, Math.round(v * 4) / 4)); draw(); };
dragging($('stage'), (h, x) => move((x - X0) / U), check);
$('stage').addEventListener('keydown', e => { const d = { ArrowLeft: -.25, ArrowRight: .25 }[e.key]; if (d && e.target.closest('.drag')) { e.preventDefault(); move(r + d); check(); } });
$('kinds').onclick = e => { const b = e.target.closest('button'); if (b) { kind = b.dataset.k; move(r); check(); } };
draw(); globalThis.Fade = { field, patch };
}
