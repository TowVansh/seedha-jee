{
const P = globalThis.Physics, Q = globalThis.QUESTIONS, $ = id => document.getElementById(id);
const KEY = 'seedha-gauss-1';
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };

// ---- saved on this device only ----
let S = { days: [], secs: 0, picks: {}, vote: '', goals: {} };
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && typeof o === 'object') S = { ...S, ...o }; } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const markDay = () => { const t = today(); if (!S.days.includes(t)) { S.days.push(t); save(); } };
markDay();
let last = Date.now();
for (const e of ['pointerdown', 'keydown', 'scroll', 'input']) addEventListener(e, () => { last = Date.now(); }, { passive: true, capture: true });
setInterval(() => { if (!document.hidden && Date.now() - last < 60000) { S.secs += 5; markDay(); save(); showResult(); } }, 5000);

const arrow = (x1, y1, x2, y2, h = 7) => {
  const a = Math.atan2(y2 - y1, x2 - x1), p = s => `${(x2 - h * Math.cos(a + s)).toFixed(1)} ${(y2 - h * Math.sin(a + s)).toFixed(1)}`;
  return `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}M${p(.5)}L${x2.toFixed(1)} ${y2.toFixed(1)}L${p(-.5)}`;
};
const signed = (n, d = 0) => { const r = Math.abs(n).toFixed(d); return (+r === 0 ? '' : n < 0 ? '−' : '+') + r; };

// ---- flux through a tilted plate ----
const drawPlate = () => {
  const deg = +$('tilt').value, t = deg * Math.PI / 180, cx = 220, cy = 165, L = 110;
  const nx = Math.cos(t), ny = -Math.sin(t), half = L * Math.abs(Math.cos(t));
  let hit = '', miss = '';
  for (let y = 25; y <= 305; y += 20) {
    if (Math.abs(y - cy) < half - 1) hit += arrow(12, y, 428, y, 9); else miss += arrow(12, y, 428, y, 9);
  }
  const ex = -ny * L, ey = nx * L, c = deg < 90 ? 'var(--out)' : 'var(--in)', arc = 46;
  $('plate').innerHTML = `<path d="${miss}" stroke="var(--faint)" stroke-width="1.5" fill="none"/><path d="${hit}" stroke="${c}" stroke-width="3" fill="none"/>
   <line x1="${cx - ex}" y1="${cy - ey}" x2="${cx + ex}" y2="${cy + ey}" stroke="var(--ink)" stroke-width="9" stroke-linecap="round"/>
   <path d="${arrow(cx, cy, cx + nx * 96, cy + ny * 96, 13)}" stroke="var(--ink)" stroke-width="3.5" fill="none"/>
   ${deg > 8 ? `<path d="M${cx + arc} ${cy}A${arc} ${arc} 0 0 0 ${cx + nx * arc} ${cy + ny * arc}" stroke="var(--ink)" stroke-width="2" fill="none"/>` : ''}
   <g stroke="var(--bg)" stroke-width="6" paint-order="stroke"><text x="${cx + nx * 116}" y="${cy + ny * 116 + 6}" text-anchor="middle">normal</text><text x="16" y="332">E →</text></g>`;
  const phi = 50 * Math.cos(t);
  $('tiltV').textContent = deg + '°';
  $('phi').textContent = `Flux = EA cos θ = ${signed(phi, 1)} N m²/C`;
  $('phiNote').textContent = deg === 90 ? 'Edge-on. Strong field, but nothing passes through, so flux is zero.' : deg < 90 ? 'Field leaves along the normal, so flux is positive.' : 'Field now goes against the normal, so flux is negative.';
};
$('tilt').addEventListener('input', drawPlate);

// ---- sphere and charges ----
const U = 10, CX = 220, CY = 170;                       // 10 drawing units = 1 cm
const start = () => [{ x: -3, y: 2, q: 2 }];
let cs = start(), R = 8, ang = -0.7, firstR = 8;
const GOALS = [
  ['size', 'Keep the charge inside and change the sphere\'s size.', 'Net flux did not move.'],
  ['outside', 'Get a net flux of zero with only outside charges.', 'Flux is zero, but look at the field at P. It is not.'],
  ['cancel', 'Get a net flux of zero with charges inside.', 'They cancel. Zero flux does not mean empty.']];
const drawGoals = () => { $('goals').innerHTML = GOALS.map(([k, a, b]) => `<li class="${S.goals[k] ? 'done' : ''}">${a}${S.goals[k] ? `<b><span>${b}</span></b>` : ''}</li>`).join(''); };
const goal = k => { if (!S.goals[k]) { S.goals[k] = 1; save(); drawGoals(); } };

// static layers, so a dragged element is never replaced mid-drag
$('stage').innerHTML = `<path id="grid" stroke="var(--faint)" stroke-width="1.4" fill="none"/><circle id="ball" cx="${CX}" cy="${CY}" fill="var(--sun)" fill-opacity=".35" stroke="var(--ink)" stroke-width="2.5"/>
  <path id="aOut" stroke="var(--out)" stroke-width="3" fill="none"/><path id="aIn" stroke="var(--in)" stroke-width="3" fill="none"/><g id="handles"></g>`;
const handles = () => {
  $('handles').innerHTML = `<g class="drag" id="hP" tabindex="0" role="button" aria-label="Point P on the surface. Arrow keys move it."><circle class="halo" r="24" fill="transparent"/><circle r="8" fill="var(--ink)"/><text x="0" y="-13" text-anchor="middle" stroke="var(--bg)" stroke-width="5" paint-order="stroke">P</text></g>` +
    cs.map((c, i) => `<g class="drag" data-i="${i}" tabindex="0" role="button" aria-label="Charge of ${signed(c.q)} nanocoulomb. Arrow keys move it."><circle class="halo" r="26" fill="transparent"/><circle r="17" fill="${c.q > 0 ? 'var(--out)' : 'var(--in)'}"/><text y="6" text-anchor="middle" style="fill:var(--bg)">${signed(c.q)}</text></g>`).join('');
};
const clamp = (v, m) => Math.max(-m, Math.min(m, v));
const place = (i, x, y) => { cs[i] = P.keepOff({ ...cs[i], x: clamp(x, 20), y: clamp(y, 15) }, R); };

const drawStage = () => {
  let g = '', o = '', n = '';
  for (let x = -20; x <= 20; x += 4) for (let y = -15; y <= 15; y += 3) {
    if (!cs.length || cs.some(c => Math.hypot(c.x - x, c.y - y) < 2)) continue;
    const e = P.field(cs, x, y), m = Math.hypot(e[0], e[1]); if (m < 1) continue;
    const a = e[0] / m * 7, b = e[1] / m * 7; g += arrow(CX + x * U - a, CY - y * U + b, CX + x * U + a, CY - y * U - b, 5);
  }
  for (let i = 0; i < 24; i++) {
    const t = i * Math.PI / 12, x = R * Math.cos(t), y = R * Math.sin(t), e = P.field(cs, x, y), m = Math.hypot(e[0], e[1]);
    if (m < 1) continue;
    const l = Math.min(34, 9 * Math.log10(1 + m / 60) + 8), s = arrow(CX + x * U, CY - y * U, CX + x * U + e[0] / m * l, CY - y * U - e[1] / m * l, 7);
    if (e[0] * x + e[1] * y >= 0) o += s; else n += s;
  }
  $('grid').setAttribute('d', g); $('aOut').setAttribute('d', o); $('aIn').setAttribute('d', n); $('ball').setAttribute('r', R * U);
  document.querySelectorAll('#handles [data-i]').forEach(h => { const c = cs[+h.dataset.i]; h.setAttribute('transform', `translate(${CX + c.x * U} ${CY - c.y * U})`); });
  const px = R * Math.cos(ang), py = -R * Math.sin(ang);
  $('hP').setAttribute('transform', `translate(${CX + px * U} ${CY - py * U})`);

  const q = P.enclosed(cs, R), net = q * P.PER_NC, f = P.sphereFlux(cs, R), into = Math.max(0, f.out - net), top = Math.max(f.out, into, 3 * P.PER_NC);
  const ep = P.field(cs, px, py), E = Math.hypot(...ep), nIn = cs.filter(c => P.inside(c, R)).length;
  $('net').textContent = `Net flux = ${signed(net)} N m²/C`;
  $('enc').textContent = `Charge inside: ${signed(q)} nC. ${cs.length - nIn} outside.`;
  $('bOut').style.width = f.out / top * 100 + '%'; $('bIn').style.width = into / top * 100 + '%';
  $('vOut').textContent = f.out.toFixed(0); $('vIn').textContent = into.toFixed(0);
  $('eP').textContent = `${E.toFixed(0)} N/C`; $('sizeV').textContent = `${R} cm`;
  if (cs.length && !nIn && E > 1) goal('outside');
  if (nIn > 1 && q === 0) goal('cancel');
};
const rebuild = () => { handles(); drawStage(); $('undo').disabled = !cs.length; $('addP').disabled = $('addN').disabled = cs.length >= 5; };

let grab = null;
const at = e => { const b = $('stage').getBoundingClientRect(), k = 440 / b.width; return [((e.clientX - b.left) * k - CX) / U, (CY - (e.clientY - b.top) * k) / U]; };
const stage = $('stage');
stage.addEventListener('touchstart', e => { if (e.target.closest('.drag')) e.preventDefault(); }, { passive: false });
stage.addEventListener('pointerdown', e => { const h = e.target.closest('.drag'); if (!h) return; grab = h; stage.setPointerCapture(e.pointerId); });
stage.addEventListener('pointermove', e => { if (!grab) return; const [x, y] = at(e); if (grab.id === 'hP') ang = Math.atan2(-y, x); else place(+grab.dataset.i, x, y); drawStage(); });
for (const t of ['pointerup', 'pointercancel']) stage.addEventListener(t, () => { grab = null; });
stage.addEventListener('keydown', e => {
  const h = e.target.closest('.drag'), d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (!h || !d) return;
  e.preventDefault();
  if (h.id === 'hP') ang += (d[0] - d[1]) * 0.12;
  else {
    const i = +h.dataset.i, c = cs[i], wasIn = P.inside(c, R); let x = c.x + d[0], y = c.y + d[1];
    // step across the surface instead of being pushed back to the same side for ever
    const r = Math.hypot(x, y), r0 = Math.hypot(c.x, c.y);
    if (Math.abs(r - R) < P.GAP && (wasIn ? r > r0 : r < r0)) { const k = (wasIn ? R + P.GAP : R - P.GAP) / r; x *= k; y *= k; }
    place(i, x, y);
  }
  drawStage();
});
$('size').addEventListener('input', e => {
  const sides = cs.map(c => P.inside(c, R)), nR = +e.target.value;
  // resizing never pushes a charge through the surface unless the surface really passes it
  R = nR; cs = cs.map(c => P.keepOff(c, R));
  if (Math.abs(R - firstR) >= 2 && cs.length && cs.every((c, i) => P.inside(c, R) && sides[i])) goal('size');
  drawStage();
});
const add = q => { const spots = [[4, 1], [-1, -4], [1, 4], [-4, -2], [2, -2]]; const s = spots.find(([x, y]) => cs.every(c => Math.hypot(c.x - x, c.y - y) > 3)) || [0, 0]; cs.push(P.keepOff({ x: s[0], y: s[1], q }, R)); rebuild(); };
$('addP').onclick = () => add(1); $('addN').onclick = () => add(-1);
$('undo').onclick = () => { cs.pop(); rebuild(); };
$('reset').onclick = () => { cs = start(); R = 8; ang = -0.7; $('size').value = 8; rebuild(); };

// ---- cube at a corner ----
// x right, z up, y going back. q sits at (0,0,0), the near bottom-left corner of our cube.
const iso = (x, y, z) => [220 + x * 100 + y * 54, 172 - z * 100 - y * 40];
const poly = (pts, a) => `<polygon points="${pts.map(p => iso(...p).map(v => v.toFixed(1)).join(',')).join(' ')}" ${a}/>`;
const X0 = [[0, 0, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1]], Y0 = [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], Z0 = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]];
const move = (f, x, y, z) => f.map(p => [p[0] + x, p[1] + y, p[2] + z]);
const front = (x, y, z, a) => poly(move(Z0, x, y, z + 1), a) + poly(move(X0, x + 1, y, z), a) + poly(move(Y0, x, y, z), a);
const solved = id => { const q = [...Q.steps, ...Q.quiz, ...Q.extra].find(q => q.id === id); return !!q && (S.picks[id] || []).includes(0); };
const drawCube = () => {
  const thin = 'fill="none" stroke="var(--faint)" stroke-width="1.5"', dash = 'stroke="var(--ink)" stroke-width="1.8" stroke-dasharray="5 5"', edge = 'stroke="var(--ink)" stroke-width="3"';
  const near = solved('s3') ? 'fill="var(--in)" fill-opacity=".2" ' : 'fill="var(--sun)" fill-opacity=".3" ', far = solved('s4') ? 'fill="var(--out)" fill-opacity=".45" ' : 'fill="var(--sun)" fill-opacity=".3" ';
  let s = '';
  if (solved('s1')) for (const y of [0, -1]) for (const z of [-1, 0]) for (const x of [-1, 0]) if (x || y || z) s += front(x, y, z, thin);
  s += poly(move(Y0, 0, 1, 0), far + dash) + poly(X0, 'fill="none" ' + dash) + poly(Z0, 'fill="none" ' + dash);
  s += poly(move(Z0, 0, 0, 1), far + edge) + poly(move(X0, 1, 0, 0), far + edge) + poly(Y0, near + edge);
  const [x, y] = iso(0, 0, 0);
  s += `<circle cx="${x}" cy="${y}" r="15" fill="var(--out)" stroke="var(--bg)" stroke-width="2"/><text x="${x}" y="${y + 6}" text-anchor="middle" style="fill:var(--bg)">q</text>`;
  $('cube').innerHTML = s;
  $('cubeCap').textContent = solved('s4') ? 'Done. Front, left and bottom touch q and get zero. Top, right and back get q/24ε₀ each. Total q/8ε₀.' : solved('s1') ? 'Eight cubes share the corner, so q is at the centre of the big one.' : 'q is at the front bottom-left corner. Dashed edges are hidden behind.';
};

// ---- questions ----
const card = q => {
  const p = S.picks[q.id] || [], done = p.includes(0), lastPick = p[p.length - 1];
  return `<div class="q" id="q-${q.id}"><p>${q.q}</p><div class="opts">${q.order.map(i => `<button data-q="${q.id}" data-o="${i}" class="${p.includes(i) ? (i ? 'no' : 'yes') : ''}" ${done || p.includes(i) ? 'disabled' : ''}>${q.o[i][0]}</button>`).join('')}</div>${p.length ? `<p class="fb ${done ? 'ok' : ''}" role="status"><b>${done ? 'Right.' : 'Not this one.'}</b> ${q.o[lastPick][1]}</p>` : ''}</div>`;
};
const drawQs = () => {
  const n = Q.steps.findIndex(q => !solved(q.id));
  $('steps').innerHTML = Q.steps.slice(0, n < 0 ? 4 : n + 1).map(card).join('');
  $('quiz').innerHTML = Q.quiz.map(card).join(''); $('extra').innerHTML = Q.extra.map(card).join('');
  drawCube(); showResult();
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-q]'); if (!b) return;
  const id = b.dataset.q; (S.picks[id] ||= []).push(+b.dataset.o); markDay(); save(); drawQs();
  const next = document.querySelector(`#q-${id} button:not(:disabled)`); if (next) next.focus({ preventScroll: true });
});

// ---- result ----
const first = a => a.filter(q => (S.picks[q.id] || [])[0] === 0).length, tried = a => a.filter(q => (S.picks[q.id] || []).length).length;
function showResult() {
  const core = [...Q.steps, ...Q.quiz], min = Math.max(1, Math.round(S.secs / 60)), v = { this: 'a page to drag', video: 'a video like this', lecture: 'a full lecture' }[S.vote];
  $('score').textContent = `${first(core)} of ${core.length} right first try`;
  $('scoreNote').textContent = tried(core) < core.length ? `${core.length - tried(core)} still to answer above.` : `Extra practice: ${first(Q.extra)} right of ${tried(Q.extra)} tried.`;
  const m = `Gauss's Law. Video watched: ${Math.round((S.seen || 0) * 100)}%, its question: ${S.turn || 'not reached'}. Questions: ${first(core)}/${core.length} first try, answered ${tried(core)}/${core.length}. Extra: ${first(Q.extra)}/${tried(Q.extra)}. Time: ${min} min. Days opened: ${S.days.length}. Next topic: ${v || 'no choice yet'}.`;
  if ($('msg').textContent !== m) { $('msg').textContent = m; $('wa').href = 'https://wa.me/?text=' + encodeURIComponent(m); }
}
document.querySelectorAll('[name=vote]').forEach(r => { r.checked = r.value === S.vote; r.onchange = () => { S.vote = r.value; save(); showResult(); }; });
// share of the video really played, not skipped over
const vid = $('vid');
vid.addEventListener('timeupdate', () => { let s = 0; for (let i = 0; i < vid.played.length; i++) s += vid.played.end(i) - vid.played.start(i); const k = vid.duration ? Math.min(1, s / vid.duration) : 0; last = Date.now(); if (k > (S.seen || 0) + .01 || (k > .985 && S.seen !== 1)) { S.seen = k > .985 ? 1 : k; save(); showResult(); } });
// the video stops at its own question and waits for a tap, then shows the answer; in full screen it only counts down
const ask = $('ask'), asks = +vid.dataset.ask, goes = +vid.dataset.go; let was = 0;
vid.addEventListener('timeupdate', () => { const now = vid.currentTime; if (asks && was < asks && now >= asks && now < asks + 2.5 && !document.fullscreenElement && !vid.webkitDisplayingFullscreen) { vid.pause(); ask.hidden = false; ask.scrollIntoView({ block: 'nearest' }); } was = now; });
vid.addEventListener('play', () => { ask.hidden = true; });
ask.onclick = e => { const b = e.target.closest('button'); if (!b || b.className) return; b.className = b.value; S.turn ||= b.value; markDay(); save(); showResult(); setTimeout(() => { b.className = ''; was = vid.currentTime = goes; vid.play(); }, 700); };
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText($('msg').textContent); $('copied').textContent = 'Copied. Paste it in your chat.'; }
  catch { getSelection().selectAllChildren($('msg')); $('copied').textContent = 'Could not copy by itself. The text is selected, so copy it from there.'; }
};
$('again').onclick = () => { S.picks = {}; save(); drawQs(); $('solve').scrollIntoView(); };

drawPlate(); drawGoals(); rebuild(); drawQs();
}
