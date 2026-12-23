"""Finds exactly when each marked word starts. Speech-to-text only guesses that, up to half a second off for counted words; here a model that hears letters is held to the text we know (forced alignment).
Usage: align.py LESSON_DIR RECORDED_DIR     rewrites the cues in RECORDED_DIR/cues.js, needs torch and torchaudio"""
import json, sys
from pathlib import Path
import numpy as np, soundfile as sf, torch, torchaudio
from words import lines, rest, tokens
if sys.platform == "win32": import ctypes; ctypes.windll.kernel32.SetPriorityClass(ctypes.c_void_p(-1), 0x40)  # only use what nothing else on the computer wants
lesson, src = Path(sys.argv[1]), Path(sys.argv[2]); torch.set_num_threads(6); torch.set_grad_enabled(False); kit = torchaudio.pipelines.WAV2VEC2_ASR_BASE_960H; model = kit.get_model().eval(); index = {c: i for i, c in enumerate(kit.get_labels())}
a, sr = sf.read(src / "voice.wav", dtype="float32"); d = json.loads((src / "cues.js").read_text(encoding="utf-8").split("=", 1)[1]); h = sr // 100; db = 20 * np.log10(np.sqrt((a[:len(a) // h * h].reshape(-1, h) ** 2).mean(1)) + 1e-6); talk = db > np.percentile(db, 80) - 20
starts = [i / 100 for i in range(3, len(talk) - 3) if talk[i:i + 3].all() and not talk[i - 3:i].any()]  # sound after at least 30 ms of quiet
spoken = [l for l in lines(lesson) if not rest(l)]; assert len(spoken) == len(d["lines"]); new, shaky = {}, []
for text, l in zip(spoken, d["lines"]):
    ws = tokens(text); i0 = max(0, int((l["t"] - .1) * sr)); x = torch.from_numpy(a[i0:int((l["end"] + .15) * sr)])[None]; x = torchaudio.functional.resample(x, sr, 16000); em = torch.log_softmax(model(x)[0], -1); chars = [("|", -1)]
    for k, (w, _) in enumerate(ws): chars += [(c, k) for c in w.upper() if c in index] + [("|", -1)]
    path, score = torchaudio.functional.forced_align(em, torch.tensor([[index[c] for c, _ in chars]], dtype=torch.int32), blank=0); spans = torchaudio.functional.merge_tokens(path[0], score[0].exp()); step = x.shape[1] / em.shape[1] / 16000; at, ends, sure = {}, {}, {}
    for (_, k), s in zip(chars, spans, strict=True):
        if k >= 0: at.setdefault(k, i0 / sr + s.start * step); ends[k] = i0 / sr + s.end * step; sure.setdefault(k, []).append(s.score)
    for k, (w, c) in enumerate(ws):
        if not c: continue
        near = [s for s in starts if max(ends.get(k - 1, 0) - .02, at[k] - .45) < s < at[k] + .06]; new[c] = round(near[-1] if near else at[k] - .02, 3)  # the letters show up a little after the sound begins
        if np.mean(sure[k]) < .3: shaky.append(f"{c} ({w} {np.mean(sure[k]):.2f})")
for c, t in d["cues"].items(): new.setdefault(c, t)
diff = {c: round(new[c] - t, 2) for c, t in d["cues"].items()}; order = [c for l in lines(lesson) for c in ([rest(l)[2]] if rest(l) else [c for _, c in tokens(l) if c])]; assert all(new[p] <= new[q] for p, q in zip(order, order[1:])), "words out of order"
if not (src / "cues_heard.js").exists(): (src / "cues.js").rename(src / "cues_heard.js")
d["cues"] = {c: new[c] for c in order}; (src / "cues.js").write_text("globalThis.CUES=" + json.dumps(d, indent=1), encoding="utf-8")
v = np.abs(list(diff.values())); print(f"{len(v)} words placed; moved by more than 0.15 s: {int((v > .15).sum())}, by more than 0.3 s: {int((v > .3).sum())}"); print({c: x for c, x in sorted(diff.items(), key=lambda q: -abs(q[1])) if abs(x) > .15}); print("unsure:", shaky or "none")
