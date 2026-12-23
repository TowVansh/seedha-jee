"""Speeds a slow reading up a little without changing its pitch, adds the extra pauses the script asks for, and moves every word time with it.
Usage: fit.py LESSON_DIR RECORDED_DIR BUILD_DIR WORDS_PER_SECOND FFMPEG     reads voice.wav + cues.js, writes both into BUILD_DIR"""
import json, os, subprocess, sys
from pathlib import Path
import numpy as np, soundfile as sf
from words import holds, lines, rest, tokens
lesson, src, build = map(Path, sys.argv[1:4]); want, ff = float(sys.argv[4]), sys.argv[5]; build.mkdir(exist_ok=True); HIDE = {"creationflags": 0x08000000} if os.name == "nt" else {}
d = json.loads((src / "cues.js").read_text(encoding="utf-8").split("=", 1)[1]); words = sum(len(tokens(l)) for l in lines(lesson) if not rest(l)); pace = words / sum(l["end"] - l["t"] for l in d["lines"]); k = min(1.08, max(1, want / pace))
good = "rubberband" in subprocess.run([ff, "-hide_banner", "-filters"], capture_output=True, text=True, **HIDE).stdout
subprocess.run([ff, "-y", "-loglevel", "error", "-i", str(src / "voice.wav"), "-af", f"rubberband=tempo={k}:formant=preserved:pitchq=quality" if good else f"atempo={k}", "-c:a", "pcm_s16le", str(build / "voice.wav")], check=True, **HIDE)
dur = sf.info(str(build / "voice.wav")).duration; r = dur / d["dur"]; d = {"dur": round(dur, 3), "cues": {c: round(t * r, 3) for c, t in d["cues"].items()}, "lines": [{"t": round(l["t"] * r, 3), "end": round(l["end"] * r, 3), "text": l["text"]} for l in d["lines"]]}
a, sr = sf.read(build / "voice.wav"); L = d["lines"]; cuts = sorted(((L[n]["end"] + (L[n + 1]["t"] if n + 1 < len(L) else d["dur"])) / 2, s) for n, s in holds(lesson).items()); out, at = [], 0
for c, s in cuts: out += [a[at:int(c * sr)], np.zeros((int(s * sr),) + a.shape[1:])]; at = int(c * sr)
later = lambda t: round(t + sum(s for c, s in cuts if t > c), 3); sf.write(build / "voice.wav", np.concatenate(out + [a[at:]]), sr, "PCM_16"); d = {"dur": round(d["dur"] + sum(s for _, s in cuts), 3), "cues": {c: later(t) for c, t in d["cues"].items()}, "lines": [{**l, "t": later(l["t"]), "end": later(l["end"])} for l in L]}
(build / "cues.js").write_text("globalThis.CUES=" + json.dumps(d, indent=1), encoding="utf-8"); print(f"{words} words, {pace:.2f} words/s, sped up {(k - 1) * 100:.1f}%, {len(cuts)} longer pauses, now {d['dur']:.1f} s")
