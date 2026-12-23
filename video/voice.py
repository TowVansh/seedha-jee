"""script.txt -> voice.wav + cues.js. Each [cue] is timed from the spoken word after it. Run with a Python that has kokoro_onnx and faster_whisper.
Usage: voice.py LESSON_DIR BUILD_DIR KOKORO_MODEL_DIR [voice]"""
import difflib, json, re, sys
from pathlib import Path
import numpy as np, soundfile as sf
from faster_whisper import WhisperModel
from kokoro_onnx import Kokoro
lesson, build, models = map(Path, sys.argv[1:4]); voice = sys.argv[4] if len(sys.argv) > 4 else "af_heart"
NUM = {"32": "thirty two", "25": "twenty five", "64": "sixty four", "9": "nine", "4": "four", "3": "three", "2": "two", "8": "eight", "1": "one", "0": "zero", "+1": "plus one", "-1": "minus one", "1/8": "one eighth", "8th": "eighth", "jee": "j e e", "naught": "nought", "to": "two", "too": "two", "for": "four", "ate": "eight", "center": "centre"}
def norm(w):
    w = re.sub(r"[^a-z0-9/+\-']", "", w.lower().replace("’", "'")).strip("-"); return NUM.get(w, w).replace("-", " ").split()
k = Kokoro(str(models / "kokoro-v1.0.onnx"), str(models / "voices-v1.0.bin")); stt = WhisperModel("small.en", device="cpu", compute_type="int8", cpu_threads=6)
audio, t, cues, lines, bad = [], 0.35, {}, [], []
audio.append(np.zeros(int(t * 24000), np.float32))
for raw in (lesson / "script.txt").read_text(encoding="utf-8").splitlines():
    if not raw.strip(): continue
    toks = []
    for w in raw.split():
        m = re.match(r"\[(\w+)\](.*)", w); toks += [(x, m[1] if m and i == 0 else None) for i, x in enumerate(norm(m[2] if m else w))]
    text = re.sub(r"\[\w+\]", "", raw); a, sr = k.create(text, voice=voice, speed=1.0, lang="en-us"); a = a.astype(np.float32)
    loud = np.flatnonzero(np.abs(a) > .01); a = a[max(0, loud[0] - 700):loud[-1] + 2000]
    x16 = np.interp(np.arange(0, len(a), sr / 16000), np.arange(len(a)), a).astype(np.float32)
    heard = []
    for s in stt.transcribe(x16, language="en", beam_size=5, word_timestamps=True)[0]:
        for w in s.words:
            n = norm(w.word); heard += [(x, w.start + (w.end - w.start) * i / max(1, len(n))) for i, x in enumerate(n)]
    sm = difflib.SequenceMatcher(a=[x for x, _ in toks], b=[x for x, _ in heard], autojunk=False); at = {}
    for i, j, n in sm.get_matching_blocks():
        for d in range(n): at[i + d] = heard[j + d][1]
    if len(at) < len(toks): bad.append(f"{text!r} heard {' '.join(x for x, _ in heard)!r}")
    if len(at) < .55 * len(toks): sys.exit("cannot align: " + bad[-1])
    dur = len(a) / sr; xs = sorted(at); ys = [at[i] for i in xs]; pos = [-1] + xs + [len(toks)]; val = [0] + ys + [dur]
    for i, (_, c) in enumerate(toks):
        if c: assert c not in cues, c; cues[c] = round(t + float(np.interp(i, pos, val)), 3)
    lines.append({"t": round(t, 3), "end": round(t + dur, 3), "text": text}); gap = np.zeros(int(.22 * sr), np.float32); audio += [a, gap]; t += dur + .22
audio.append(np.zeros(int(1.6 * 24000), np.float32)); full = np.concatenate(audio); full *= .8 / np.abs(full).max(); build.mkdir(exist_ok=True, parents=True)
sf.write(build / "voice.wav", full, 24000)
(build / "cues.js").write_text("globalThis.CUES=" + json.dumps({"dur": round(len(full) / 24000, 3), "cues": cues, "lines": lines}, indent=1), encoding="utf-8")
print(f"{len(full)/24000:.1f} s, {len(cues)} cues"); print("\n".join(bad))
