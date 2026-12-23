// How far this device has got with each lesson.
for (const a of document.querySelectorAll('.cards a')) {
  let s = {}; try { s = JSON.parse(localStorage.getItem(`seedha-${a.dataset.id}-1`)) || {}; } catch {}
  a.querySelector('.seen').style.width = Math.round((s.seen || 0) * 100) + '%'; if (s.seen > .97) a.lastElementChild.textContent += ', watched';
}
