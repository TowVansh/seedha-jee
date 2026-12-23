// What every lesson page shares: the video that stops at its question, the question cards, the result. Answers stay on this device.
{
const $ = id => document.getElementById(id), L = { id: document.body.dataset.lesson, title: document.body.dataset.title }, Q = { steps: [], ...globalThis.QUESTIONS }, KEY = `seedha-${L.id}-1`;
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };

// ---- saved on this device only ----
let S = { days: [], secs: 0, picks: {}, vote: '', goals: {} };
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && typeof o === 'object') S = { ...S, ...o }; } catch {}
const core = [...Q.steps, ...Q.quiz], clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function first(a) { return a.filter(q => (S.picks[q.id] || [])[0] === 0).length; }
function tried(a) { return a.filter(q => (S.picks[q.id] || []).length).length; }
const save = () => { S.marks = [first(core), tried(core), core.length]; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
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

// ---- questions ----
const solved = id => (S.picks[id] || []).includes(0), draws = [];
const card = q => {
  const p = S.picks[q.id] || [], done = p.includes(0), lastPick = p[p.length - 1];
  return `<div class="q" id="q-${q.id}"><p>${q.q}</p><div class="opts">${q.order.map(i => `<button data-q="${q.id}" data-o="${i}" class="${p.includes(i) ? (i ? 'no' : 'yes') : ''}" ${done || p.includes(i) ? 'disabled' : ''}>${q.o[i][0]}</button>`).join('')}</div>${p.length ? `<p class="fb ${done ? 'ok' : ''}" role="status"><b>${done ? 'Right.' : 'Not this one.'}</b> ${q.o[lastPick][1]}</p>` : ''}</div>`;
};
const drawQs = () => {
  const n = Q.steps.findIndex(q => !solved(q.id));
  if ($('steps')) $('steps').innerHTML = Q.steps.slice(0, n < 0 ? 4 : n + 1).map(card).join('');
  $('quiz').innerHTML = Q.quiz.map(card).join(''); $('extra').innerHTML = Q.extra.map(card).join('');
  for (const f of draws) f(); showResult();
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-q]'); if (!b) return;
  const id = b.dataset.q; (S.picks[id] ||= []).push(+b.dataset.o); markDay(); save(); drawQs();
  const next = document.querySelector(`#q-${id} button:not(:disabled)`); if (next) next.focus({ preventScroll: true });
});

// ---- result ----
function showResult() {
  const min = Math.max(1, Math.round(S.secs / 60)), v = { this: 'a page to drag', video: 'a video like this', lecture: 'a full lecture' }[S.vote];
  $('score').textContent = `${first(core)} of ${core.length} right first try`;
  $('scoreNote').textContent = tried(core) < core.length ? `${core.length - tried(core)} still to answer above.` : `Extra practice: ${first(Q.extra)} right of ${tried(Q.extra)} tried.`;
  const m = `${L.title}. Video watched: ${Math.round((S.seen || 0) * 100)}%${S.at && S.seen < .97 ? `, stopped at ${clock(S.at)}` : ''}, its question: ${S.turn || 'not reached'}. Questions: ${first(core)}/${core.length} first try, answered ${tried(core)}/${core.length}. Extra: ${first(Q.extra)}/${tried(Q.extra)}. Time: ${min} min. Days opened: ${S.days.length}. Next topic: ${v || 'no choice yet'}.`;
  if ($('msg').textContent !== m) { $('msg').textContent = m; $('wa').href = 'https://wa.me/?text=' + encodeURIComponent(m); }
}
document.querySelectorAll('[name=vote]').forEach(r => { r.checked = r.value === S.vote; r.onchange = () => { S.vote = r.value; save(); showResult(); }; });
// share of the video really played, not skipped over
const vid = $('vid'), play = () => vid.play().catch(() => {});
vid.addEventListener('timeupdate', () => { let s = 0; for (let i = 0; i < vid.played.length; i++) s += vid.played.end(i) - vid.played.start(i); const k = vid.duration ? Math.min(1, s / vid.duration) : 0; last = Date.now(); S.at = Math.floor(vid.currentTime); if (k > (S.seen || 0) + .01 || (k > .985 && S.seen !== 1)) { S.seen = k > .985 ? 1 : k; save(); showResult(); } });
// the video stops at its own question and waits for a tap, then shows the answer; in full screen it only counts down
const ask = $('ask'), asks = +vid.dataset.ask, goes = +vid.dataset.go; let was = 0;
vid.addEventListener('timeupdate', () => { const now = vid.currentTime; if (asks && was < asks && now >= asks && now < asks + 2.5 && !document.fullscreenElement && !vid.webkitDisplayingFullscreen) { vid.pause(); ask.hidden = false; ask.scrollIntoView({ block: 'nearest' }); } was = now; });
vid.addEventListener('play', () => { ask.hidden = true; }); vid.addEventListener('pause', () => { save(); showResult(); }); addEventListener('pagehide', save);
ask.onclick = e => { const b = e.target.closest('button'); if (!b || b.className) return; b.className = b.value; S.turn ||= b.value; markDay(); save(); showResult(); setTimeout(() => { b.className = ''; was = vid.currentTime = goes; play(); }, 700); };
// at the end: try it, or the next video; a tap on a video's picture elsewhere starts it here, where the browser allows that
const then = $('then'); vid.addEventListener('ended', () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); if (vid.webkitDisplayingFullscreen) vid.webkitExitFullscreen(); setTimeout(() => { then.hidden = !vid.ended; }, 1000); }); for (const e of ['play', 'seeking']) vid.addEventListener(e, () => { then.hidden = true; });
$('replay').onclick = () => { was = vid.currentTime = 0; play(); };
if (location.hash === '#play') { history.replaceState(null, '', location.pathname); play(); }
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText($('msg').textContent); $('copied').textContent = 'Copied. Paste it in your chat.'; }
  catch { getSelection().selectAllChildren($('msg')); $('copied').textContent = 'Could not copy by itself. The text is selected, so copy it from there.'; }
};
$('again').onclick = () => { S.picks = {}; save(); drawQs(); $('check').scrollIntoView(); };


// ---- drag what is marked .drag in a picture 440 units wide; a finger anywhere else still scrolls the page; placed runs when it is let go ----
const dragging = (stage, moved, placed = () => {}) => {
  let grab = null; stage.addEventListener('touchstart', e => { if (e.target.closest('.drag')) e.preventDefault(); }, { passive: false });
  stage.addEventListener('pointerdown', e => { const h = e.target.closest('.drag'); if (!h) return; grab = h; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', e => { if (!grab) return; const b = stage.getBoundingClientRect(), k = 440 / b.width; moved(grab, (e.clientX - b.left) * k, (e.clientY - b.top) * k); });
  for (const t of ['pointerup', 'pointercancel']) stage.addEventListener(t, () => { if (!grab) return; grab = null; placed(); });
};
// ---- things to make happen in a lab: [key, what to do, what it shows] ----
const goals = list => { const show = () => { $('goals').innerHTML = list.map(([k, a, b]) => `<li class="${S.goals[k] ? 'done' : ''}">${a}${S.goals[k] ? `<b><span>${b}</span></b>` : ''}</li>`).join(''); }; show(); return k => { if (!S.goals[k]) { S.goals[k] = 1; save(); show(); } }; };
globalThis.Lesson = { $, arrow, signed, goals, dragging, solved, onDraw: f => { draws.push(f); f(); } };
drawQs();
}
