/* every video in one player */
const vid = document.getElementById('vid'), all = [...document.querySelectorAll('#list button')], link = document.getElementById('lesson'); let now = 0;
function show(k, play) {
  now = k; const id = all[k].dataset.id; all.forEach((b, i) => b.setAttribute('aria-current', i === k)); link.href = id + '.html#check'; history.replaceState(null, '', '#' + id);
  if (!vid.src.endsWith(`/${id}.mp4`)) { vid.poster = `media/${id}.jpg`; vid.src = `media/${id}.mp4`; vid.querySelector('track').src = `media/${id}.vtt`; }
  if (play) { vid.play().catch(() => {}); if (innerWidth < 800) vid.scrollIntoView({ block: 'start' }); }
}
all.forEach((b, k) => b.onclick = () => show(k, true)); vid.onended = () => { if (now + 1 < all.length) show(now + 1, true); };
show(Math.max(0, all.findIndex(b => b.dataset.id === location.hash.slice(1))), false);
