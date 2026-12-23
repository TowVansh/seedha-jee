"""Fits a recording to the pictures: a cue that landed in a pause moves to where its word really starts, and a slow reading is sped up a little without changing its pitch.
Usage: fit.py LESSON_DIR RECORDED_DIR BUILD_DIR WORDS_PER_SECOND FFMPEG     reads voice.wav + cues.js, writes both into BUILD_DIR"""
import json, os, subprocess, sys
from pathlib import Path
import numpy as np, soundfile as sf
from words import lines, rest, tokens
lesson, src, build = map(Path, sys.argv[1:4]); want, ff = float(sys.argv[4]), sys.argv[5]; build.mkdir(exist_ok=True); STEP = .01
a, sr = sf.read(src / "voice.wav"); d = json.loads((src / "cues.js").read_text(encoding="utf-8").split("=", 1)[1]); h = int(STEP * sr); db = 20 * np.log10(np.sqrt((a[:len(a) // h * h].reshape(-1, h) ** 2).mean(1)) + 1e-6)
talk = []; on = db > np.percentile(db, 80) - 24; start = None
for i, v in enumerate([*on, False]):
    if v and start is None: start = i
    if not v and start is not None:
        if talk and start - talk[-1][1] < 8: talk[-1][1] = i  # a stop inside a word, not a pause
        else: talk.append([start, i])
        start = None
talk = [(s * STEP, e * STEP) for s, e in talk if e - s >= 3]; moved = {}
for c, t in d["cues"].items():
    if c in {rest(l)[2] for l in lines(lesson) if rest(l)} or any(s - .1 <= t < e for s, e in talk): continue
    s = min((s for s, _ in talk if s > t), default=t)
    if s - t < .9: d["cues"][c] = round(s - .02, 3); moved[c] = round(s - .02 - t, 2)
words = sum(len(tokens(l)) for l in lines(lesson) if not rest(l)); pace = words / sum(l["end"] - l["t"] for l in d["lines"]); k = min(1.08, max(1, want / pace))
subprocess.run([ff, "-y", "-loglevel", "error", "-i", str(src / "voice.wav"), "-af", f"rubberband=tempo={k}:formant=preserved:pitchq=quality" if "rubberband" in subprocess.run([ff, "-hide_banner", "-filters"], capture_output=True, text=True).stdout else f"atempo={k}", "-c:a", "pcm_s16le", str(build / "voice.wav")], check=True, **({"creationflags": 0x08000000} if os.name == "nt" else {}))
dur = sf.info(str(build / "voice.wav")).duration; r = dur / d["dur"]; d = {"dur": round(dur, 3), "cues": {c: round(t * r, 3) for c, t in d["cues"].items()}, "lines": [{"t": round(l["t"] * r, 3), "end": round(l["end"] * r, 3), "text": l["text"]} for l in d["lines"]]}
(build / "cues.js").write_text("globalThis.CUES=" + json.dumps(d, indent=1), encoding="utf-8"); print(f"{words} words, {pace:.2f} words/s, sped up {(k - 1) * 100:.1f}%, now {dur:.1f} s; cues moved out of pauses: {moved or 'none'}")
