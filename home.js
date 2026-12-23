// How far this device has got with each lesson, and all of it in one message. Nothing leaves the device by itself.
const $ = id => document.getElementById(id), clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, mine = [], days = new Set(); let vote = '';
for (const a of document.querySelectorAll('.cards a')) {
  let s = {}; try { s = JSON.parse(localStorage.getItem(`seedha-${a.dataset.id}-1`)) || {}; } catch {}
  const seen = s.seen || 0, [right, tried, all] = s.marks || [0, 0, 0]; vote = s.vote || vote; for (const d of s.days || []) days.add(d);
  a.querySelector('.seen').style.width = Math.round(seen * 100) + '%'; if (seen > .97) a.lastElementChild.textContent += ', watched';
  if (seen > .03 || tried) mine.push(`${a.querySelector('b').textContent}: ${seen > .97 ? 'watched it all' : `watched ${Math.round(seen * 100)}%, got to ${clock(s.at || 0)}`}, ${tried ? `${right} right first try of ${tried} answered (${all} in all)` : 'no questions yet'}`);
}
if (mine.length) {
  const m = ['Seedha JEE, my results', ...mine, `Used on ${days.size} different day${days.size === 1 ? '' : 's'}`, ...(vote ? [`Next topic: ${vote}`] : [])].join('\n');
  $('mine').hidden = false; $('msg').textContent = m; $('wa').href = 'https://wa.me/?text=' + encodeURIComponent(m);
  $('copy').onclick = async () => { try { await navigator.clipboard.writeText(m); $('copied').textContent = 'Copied. Paste it in your chat.'; } catch { getSelection().selectAllChildren($('msg')); $('copied').textContent = 'Could not copy by itself. The text is selected, so copy it from there.'; } };
}
