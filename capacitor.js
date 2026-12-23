// Capacitor page: battery on or off, slab in or out, gap wider or narrower, drawn as plates and as a water tank.
{
const { $, goals } = globalThis.Lesson, BAT = 12, C0 = 2, K = 3;   // volts, µF at a gap of 1 mm, the slab
let on = true, glass = false, gap = 1, q = C0 * BAT;               // charge in µC
const cap = () => C0 * (glass ? K : 1) / gap, volts = () => q / cap();
const goal = goals([['three', 'Get 72 µC, three times the charge.', 'Battery on, slab in. The battery holds 12 V, so more charge flows in.'], ['four', 'Get 4 V out of a 12 V battery.', 'Charge it, battery off, slab in. The charge is stuck, the tank is wider.'], ['twice', 'Get 24 V out of a 12 V battery.', 'Charge it, battery off, pull the plates apart. The charge is stuck, the tank is narrower.']]);
const draw = () => {
  if (on) q = cap() * BAT;
  const C = cap(), V = volts(), near = (a, b) => Math.abs(a - b) < 1e-6, h = Math.min(262, V * 9), w = C * 16, B = 296, X = 322, g = 17 * gap, wire = 'fill="none" stroke="var(--ink)" stroke-width="4" stroke-linejoin="round"', n = Math.min(9, Math.round(q / 8)), sign = (x, plus) => Array.from({ length: n }, (_, i) => { const y = 40 + 120 * (i + .5) / n; return `<path d="M${x - 4} ${y.toFixed(1)}h8${plus ? `m-4 -4v8` : ''}" stroke="var(--${plus ? 'out' : 'in'})" stroke-width="2.5"/>`; }).join('');
  $('stage').innerHTML = `${glass ? `<rect x="${100 - g + 5}" y="36" width="${2 * g - 10}" height="128" fill="var(--in)" opacity=".18"/>` : ''}
    <path d="M${100 - g} 34v132" stroke="var(--out)" stroke-width="8"/><path d="M${100 + g} 34v132" stroke="var(--in)" stroke-width="8"/>${sign(100 - g - 13, true)}${sign(100 + g + 13, false)}
    <path d="M${100 - g} 100H28V262H${on ? 78 : 62}M${100 + g} 100H172V262H${on ? 122 : 138}" ${wire}/><path d="M88 240v44" stroke="var(--ink)" stroke-width="4"/><path d="M112 250v24" stroke="var(--ink)" stroke-width="8"/><path d="M78 262h10M112 262h10" ${wire}/><text x="100" y="312" text-anchor="middle">${on ? '12 V' : 'off'}</text>
    <rect x="${X - w / 2}" y="${B - h}" width="${w}" height="${h}" fill="var(--in)" opacity=".55"/><path d="M${X - w / 2} ${Math.min(150, B - h - 14)}V${B}H${X + w / 2}V${Math.min(150, B - h - 14)}" ${wire}/>
    <path d="M${X - w / 2 - 14} ${B - h}V${B}m-6 0h12m-12 ${-h}h12" stroke="var(--out)" stroke-width="3" fill="none"/><text x="${X}" y="${B + 24}" text-anchor="middle">${+C.toFixed(2)} µF</text><text x="${X}" y="${Math.max(20, B - h - 22)}" text-anchor="middle">${+V.toFixed(1)} V</text>`;
  $('net').textContent = `${+V.toFixed(1)} V × ${+C.toFixed(2)} µF = ${+q.toFixed(1)} µC`; $('far').textContent = `Energy: ${+(q * V / 2).toFixed(1)} µJ. ${on ? 'The battery holds the voltage.' : 'The charge is stuck on the plates.'}`;
  $('battery').textContent = on ? 'Battery on' : 'Battery off'; $('battery').setAttribute('aria-pressed', on); $('glass').textContent = glass ? 'Slab in (K = 3)' : 'Slab out'; $('glass').setAttribute('aria-pressed', glass); $('gapOut').textContent = gap + ' mm'; $('gap').value = gap;
  if (near(q, 72)) goal('three'); if (near(V, 4)) goal('four'); if (near(V, 24)) goal('twice');
};
$('battery').onclick = () => { on = !on; draw(); }; $('glass').onclick = () => { glass = !glass; draw(); }; $('gap').oninput = e => { gap = +e.target.value; draw(); };
$('reset').onclick = () => { on = true; glass = false; gap = 1; draw(); };
draw();
}
