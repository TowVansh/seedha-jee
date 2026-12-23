/* The map: chapters in three lanes, and inside a chapter its lessons as a flow chart. */
{
const $ = q => document.querySelector(q), el = (tag, cls, text) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text !== undefined) x.textContent = text; return x; };
const SVG = 'http://www.w3.org/2000/svg', NAMES = ['Maths', 'Physics', 'Chemistry'], CH = {}, LES = {};
for (const c of MAP.chapters) { CH[c.id] = c; for (const l of c.l) LES[l.i] = { ...l, c: c.id }; }
/* where a long word may break in a narrow box */
const soft = t => t.replace(/(Thermo|Electro|Semi|Hydro|Bio|Trigono|Differen|Environ|Exponen|Measure|Permu|Combi|Determi|Coordi|Loga|Equi|Gravi|Oscil|Capaci|Experi)(?=[a-z]{4})/g, '$1\u00AD');
const opens = i => Object.values(LES).filter(l => l.n.includes(i)), made = c => c.l.filter(l => l.f).length;

/* arrows: right-angled lines with round corners, drawn behind the boxes */
function lines(host, list) {
  host.querySelector(':scope > svg')?.remove(); const svg = document.createElementNS(SVG, 'svg'), b = host.getBoundingClientRect(); svg.setAttribute('viewBox', `0 0 ${b.width} ${b.height}`); svg.setAttribute('aria-hidden', 'true'); svg.classList.add('lines');
  for (const { pts, cls, key } of list) {
    let d = ''; pts.forEach(([x, y], k) => {
      if (!k) { d = `M${x} ${y}`; return; } if (k === pts.length - 1) { d += `L${x} ${y}`; return; }
      const [px, py] = pts[k - 1], [nx, ny] = pts[k + 1], r = Math.min(9, Math.hypot(x - px, y - py) / 2, Math.hypot(nx - x, ny - y) / 2), a = Math.hypot(x - px, y - py) || 1, c = Math.hypot(nx - x, ny - y) || 1;
      d += `L${x - (x - px) / a * r} ${y - (y - py) / a * r}Q${x} ${y} ${x + (nx - x) / c * r} ${y + (ny - y) / c * r}`; });
    const [ex, ey] = pts[pts.length - 1], g = document.createElementNS(SVG, 'g'); g.setAttribute('class', cls); g.dataset.k = key; g.innerHTML = `<path d="${d}"/><polygon points="${ex},${ey + 1} ${ex - 5},${ey - 7} ${ex + 5},${ey - 7}"/>`; svg.append(g);
  }
  host.prepend(svg);
}

/* the three lanes */
const map = $('#map'), last = Math.max(...MAP.chapters.map(c => c.r)) + 1; let on = null;
const names = el('div', 'lanes'); names.style.gridRow = `1/span ${last}`; NAMES.forEach((n, s) => names.append(el('p', `lane s${s}`, n))); map.append(names);
for (const [name, r] of MAP.parts) { const h = el('h2', 'part', name); h.style.gridRow = r + 1; map.append(h); }
for (const c of MAP.chapters) {
  const b = el('button', `ch s${c.s}`); b.id = 'c-' + c.id; b.style.gridArea = `${c.r + 1}/${c.s + 1}`; b.append(el('b', '', soft(c.t))); const m = made(c), t = el('span', '', m ? `${m} of ${c.l.length} made` : `${c.l.length} lessons`); b.append(t);
  const other = [...new Set(c.n.map(n => CH[n].s).filter(s => s !== c.s))]; if (other.length) { const d = el('i', 'dots'); d.title = 'also needs ' + other.map(s => NAMES[s]).join(' and '); other.forEach(s => d.append(el('i', `s${s}`))); b.append(d); }
  if (m) { b.classList.add('some'); b.style.setProperty('--w', m / c.l.length * 100 + '%'); } if (c.l.some(l => l.i === MAP.next)) { b.classList.add('next'); t.textContent += ', next'; }
  b.onclick = () => open(c.id); b.onpointerenter = e => { if (e.pointerType === 'mouse') light(c.id); }; b.onpointerleave = () => light(null); b.onfocus = () => light(c.id); b.onblur = () => light(null); map.append(b);
}
function drawMap() {
  const o = map.getBoundingClientRect(), at = id => { const b = $('#c-' + id).getBoundingClientRect(); return { x: b.left - o.left, y: b.top - o.top, w: b.width, h: b.height, m: b.left - o.left + b.width / 2 }; }, list = [], prev = {}, gap = [0, 1, 2].map(() => 0);
  for (const c of MAP.chapters) {
    const B = at(c.id), before = prev[c.s];
    if (before) { const A = at(before); list.push({ pts: [[A.m, A.y + A.h], [B.m, B.y - 2]], cls: `s${c.s} own`, key: before + ' ' + c.id }); }
    prev[c.s] = c.id;
    for (const n of c.n) { const A = at(n), s = CH[n].s; if (s === c.s) continue; const right = c.s > s, k = Math.min(s, c.s), room = at(c.id).x, gx = right ? A.x + A.w + (gap[k]++ % 5 - 2) * 4 + (o.width - 3 * A.w) / 4 : A.x + (gap[k]++ % 5 - 2) * 4 - (o.width - 3 * A.w) / 4, tx = B.x + B.w * (right ? .22 : .78), ty = B.y - 13; list.push({ pts: [[right ? A.x + A.w : A.x, A.y + A.h / 2], [gx, A.y + A.h / 2], [gx, ty], [tx, ty], [tx, B.y - 2]], cls: `s${s} far`, key: n + ' ' + c.id }); }
  }
  lines(map, list); if (on) light(on);
}
function light(id) {
  on = id; const c = id && CH[id], near = c ? new Set([id, ...c.n, ...MAP.chapters.filter(x => x.n.includes(id)).map(x => x.id)]) : null; map.classList.toggle('lit', !!c);
  for (const b of map.querySelectorAll('.ch')) b.classList.toggle('near', !!near?.has(b.id.slice(2)));
  for (const g of map.querySelectorAll('.lines g')) g.classList.toggle('near', !!c && g.dataset.k.split(' ').includes(id) && (g.classList.contains('far') || CH[g.dataset.k.split(' ')[1]].n.includes(g.dataset.k.split(' ')[0])));
}

/* inside one chapter */
const box = $('#box'), inside = $('#in'), one = $('#one'); let flow = null;
const chip = (text, s, go) => { const b = el('button', `chip s${s}`, text); b.onclick = go; return b; };
function open(id, lesson) {
  const c = CH[id], mine = new Set(c.l.map(l => l.i)); $('#boxT').textContent = c.t; box.className = `s${c.s}`; inside.replaceChildren(); flow = el('div', 'flow');
  const from = {}, to = {}; for (const l of c.l) { for (const n of l.n) if (c.n.includes(LES[n].c)) (from[LES[n].c] ??= new Set()).add(n); for (const o of opens(l.i)) if (CH[o.c].n.includes(id)) (to[o.c] ??= new Set()).add(o.i); }
  const list = (title, group) => { if (!Object.keys(group).length) return; const r = el('div', 'row'); for (const k of MAP.chapters.map(x => x.id)) if (group[k]) r.append(chip(CH[k].t, CH[k].s, () => open(k, [...group[k]][0]))); inside.append(el('h3', '', title), r); };
  list('First you need', from); inside.append(el('h3', '', 'Lessons'), flow);
  for (const l of c.l) { const b = el('button', 'les' + (l.f ? ' made' : '') + (l.i === MAP.next ? ' next' : ''), l.t); b.id = 'l-' + l.i; if (l.a) b.append(el('small', '', 'Advanced')); b.onclick = () => pick(l.i); flow.append(b); }
  list('Then you can learn', to); if (!box.open) box.showModal(); box.scrollTop = 0; place(c); pick(lesson || (c.l.find(l => !l.f) || c.l[0]).i, !lesson);
}
function place(c) {
  /* each lesson goes in the first free row below everything it needs in this chapter, near the lesson it follows */
  const cols = flow.clientWidth > 620 ? 3 : 2, used = {}, pos = {}, mine = new Set(c.l.map(l => l.i)), up = {};
  for (const l of c.l) up[l.i] = new Set(l.n.filter(n => mine.has(n)).flatMap(n => [n, ...up[n]]));
  const real = l => l.n.filter(n => mine.has(n) && !l.n.some(m => m !== n && mine.has(m) && up[m].has(n)));
  for (const l of c.l) { const N = real(l); let r = Math.max(1, ...N.map(n => pos[n][0] + 1)); while (Object.keys(used[r] ??= {}).length >= cols) r++; const want = N.length ? pos[N[N.length - 1]][1] : 1, k = [...Array(cols).keys()].map(x => x + 1).filter(x => !used[r][x]).sort((a, b) => Math.abs(a - want) - Math.abs(b - want))[0]; used[r][k] = 1; pos[l.i] = [r, k]; $('#l-' + l.i).style.gridArea = `${r}/${k}`; }
  flow.style.setProperty('--n', cols); const o = flow.getBoundingClientRect(), at = i => { const b = $('#l-' + i).getBoundingClientRect(); return { x: b.left - o.left, y: b.top - o.top, w: b.width, h: b.height }; }, list = [], bottoms = {}; let lane = 0;
  for (const l of c.l) { const p = at(l.i); bottoms[pos[l.i][0]] = Math.max(bottoms[pos[l.i][0]] || 0, p.y + p.h); }
  for (const l of c.l) { const B = at(l.i), N = real(l); N.forEach((n, q) => {
    const A = at(n), ax = A.x + A.w * (.5 + .13 * Math.sign(pos[l.i][1] - pos[n][1])), bx = B.x + B.w * (N.length > 1 ? .3 + .4 * q / (N.length - 1) : .5), y1 = bottoms[pos[n][0]] + 8 + pos[n][1] * 4;
    if (pos[l.i][0] === pos[n][0] + 1) { list.push({ pts: Math.abs(ax - bx) < 3 ? [[bx, A.y + A.h], [bx, B.y - 2]] : [[ax, A.y + A.h], [ax, y1], [bx, y1], [bx, B.y - 2]], cls: '', key: n + ' ' + l.i }); return; }
    const w = (o.width - cols * A.w) / (cols - 1), side = pos[l.i][1] >= pos[n][1] && pos[n][1] < cols ? pos[n][1] : pos[n][1] - 1 || 1, gx = side * A.w + (side - 1) * w + w / 2 + (lane++ % 5 - 2) * 4, y2 = B.y - 12;
    list.push({ pts: [[ax, A.y + A.h], [ax, y1], [gx, y1], [gx, y2], [bx, y2], [bx, B.y - 2]], cls: '', key: n + ' ' + l.i }); }); }
  lines(flow, list);
}
function pick(i, quiet) {
  const l = LES[i]; for (const b of flow.querySelectorAll('.les')) { b.classList.toggle('on', b.id === 'l-' + i); b.classList.toggle('near', l.n.includes(b.id.slice(2))); } for (const g of flow.querySelectorAll('.lines g')) g.classList.toggle('near', g.dataset.k.split(' ').includes(i));
  one.replaceChildren(el('b', '', l.t), el('p', '', l.d)); if (l.n.length) { const r = el('div', 'row'); r.append(el('span', '', 'After')); for (const n of l.n) r.append(chip(LES[n].t, CH[LES[n].c].s, () => LES[n].c === l.c ? pick(n) : open(LES[n].c, n))); one.append(r); }
  if (l.f) { const a = el('a', 'btn go', l.f === i ? 'Watch' : `Watch inside ${LES[l.f].t}`); a.href = l.f + '.html#play'; one.append(a); } if (!quiet) $('#l-' + i).scrollIntoView({ block: 'center' });
}
$('#shut').onclick = () => box.close(); box.onclose = () => light(null); // closing gives the chapter its focus back, which would keep the rest faded
 box.onclick = e => { if (e.target === box) box.close(); };

/* find a topic */
$('#find').oninput = e => { const q = e.target.value.trim().toLowerCase(), out = $('#found'); out.replaceChildren(); if (q.length < 2) return; const hit = Object.values(LES).filter(l => (l.t + ' ' + l.d + ' ' + CH[l.c].t).toLowerCase().includes(q)).sort((a, b) => b.t.toLowerCase().includes(q) - a.t.toLowerCase().includes(q)); for (const l of hit.slice(0, 8)) out.append(chip(l.t, CH[l.c].s, () => open(l.c, l.i))); if (!hit.length) out.append(el('span', '', 'Nothing with that word.')); };

const again = new ResizeObserver(() => { drawMap(); if (box.open && flow) { const c = MAP.chapters.find(c => c.l.some(l => $('#l-' + l.i))); if (c) place(c); } }); again.observe(map); document.fonts?.ready.then(drawMap);
}
