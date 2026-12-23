"""script.txt -> voice.wav + cues.js. Each [cue] is timed from the spoken word after it. A line like (3 think) is 3 seconds of silence with its own cue. Needs qwen_tts and faster_whisper.
Every line is spoken several times. Of the takes that speech-to-text hears word for word at a sensible pace, the most natural sounding one is kept (rate.py). Takes are cached in BUILD_DIR/takes.
Four takes of every line, then more takes of the lines that were not clear. SEEDHA_GPUS=2 shares the speaking between two graphics cards.
Usage: voice.py LESSON_DIR BUILD_DIR VOICE_DIR [extra takes]      VOICE_DIR holds ref.wav and voice.json (see design_voice.py)"""
import difflib, hashlib, json, os, re, subprocess, sys
from pathlib import Path
import numpy as np, soundfile as sf
lesson, build, vdir = map(Path, sys.argv[1:4]); EXTRA = int(sys.argv[4]) if len(sys.argv) > 4 else 4; RATE = 24000; PAUSE = .28
HIDE = {"creationflags": 0x08000000} if os.name == "nt" else {}
ref = json.loads((vdir / "voice.json").read_text(encoding="utf-8")); (build / "takes").mkdir(parents=True, exist_ok=True)
NUM = {"16": "sixteen", "60": "sixty", "36": "thirty six", "32": "thirty two", "64": "sixty four", "9": "nine", "4": "four", "3": "three", "2": "two", "8": "eight", "1": "one", "0": "zero", "+1": "plus one", "-1": "minus one", "1/8": "one eighth", "8th": "eighth", "1/2": "one half", "1/4": "one quarter", "4th": "quarter", "fourth": "quarter",
       "cosine": "cos", "cause": "cos", "coz": "cos", "cosy": "cos", "kos": "cos", "koss": "cos", "costs": "cos", "naught": "nought", "not": "nought", "knot": "nought", "to": "two", "too": "two", "for": "four", "ate": "eight", "center": "centre", "gauss'": "gauss's", "gauss": "gauss's", "gausses": "gauss's", "goss's": "gauss's"}
def norm(w):
    w = re.sub(r"[^a-z0-9/+\-']", "", w.lower().replace("’", "'").replace("%", "")).strip("-"); return NUM.get(w, w).replace("-", " ").split()
script = [l for l in (lesson / "script.txt").read_text(encoding="utf-8").splitlines() if l.strip()]; rest = lambda l: re.fullmatch(r"\(([\d.]+) (\w+)\)", l.strip()); raws = [l for l in script if not rest(l)]; plain = lambda raw: re.sub(r"\[\w+\]", "", raw)
def path(text, take): return build / "takes" / (hashlib.sha256(f"{ref}|{text}|{take}".encode()).hexdigest()[:20] + ".wav")
def speak(jobs):
    jobs = [j for j in jobs if not Path(j["out"]).exists()]
    if not jobs: return
    N = int(os.environ.get("SEEDHA_GPUS", 1)); ps = []
    for i in range(min(N, len(jobs))):
        f = build / f"jobs{i}.json"; f.write_text(json.dumps(jobs[i::N]), encoding="utf-8"); log = open(build / f"speak{i}.log", "w")
        ps.append((i, subprocess.Popen([sys.executable, str(Path(__file__).with_name("speak.py")), str(vdir), str(f)], stdin=subprocess.DEVNULL, stdout=log, stderr=log, env={**os.environ, **({"CUDA_VISIBLE_DEVICES": str(i)} if N > 1 else {})}, **HIDE)))
    for i, p in ps:
        if p.wait(): sys.exit(f"speaking failed, code {p.returncode}: " + (build / f"speak{i}.log").read_text(errors="replace")[-600:])
def rate(raws, takes):
    r = subprocess.run([sys.executable, str(Path(__file__).with_name("rate.py")), str(build / "mos.json"), *(str(path(plain(x), k)) for k in takes for x in raws)], capture_output=True, text=True, **HIDE)
    if r.returncode: print("no naturalness scores:", r.stderr[-300:]); return {}
    return json.loads((build / "mos.json").read_text())
def record(raws, takes): speak([{"text": plain(r), "seed": 100 + k, "out": str(path(plain(r), k))} for k in takes for r in raws])
record(raws, range(4)); mos = rate(raws, range(4))
from faster_whisper import WhisperModel
stt = WhisperModel("small.en", device="cpu", compute_type="int8", cpu_threads=max(2, min(8, os.cpu_count() // 2)))
def hear(raw, take):
    toks = []
    for w in raw.split():
        m = re.match(r"\[(\w+)\](.*)", w); toks += [(x, m[1] if m and i == 0 else None) for i, x in enumerate(norm(m[2] if m else w))]
    a, sr = sf.read(path(plain(raw), take), dtype="float32"); assert sr == RATE; pk = max(1e-4, float(np.abs(a).max())); loud = np.flatnonzero(np.abs(a) > .02 * pk)
    a = a[max(0, loud[0] - 700):loud[-1] + 2600].copy(); a *= .085 / max(1e-4, float(np.sqrt(np.mean(a ** 2)))); n = min(400, len(a) // 4); a[:n] *= np.linspace(0, 1, n); a[-1600:] *= np.linspace(1, 0, min(1600, len(a)))
    x16 = np.interp(np.arange(0, len(a), sr / 16000), np.arange(len(a)), a).astype(np.float32); x16 = np.concatenate([np.zeros(3200, np.float32), x16, np.zeros(6400, np.float32)]); heard = []
    for s in stt.transcribe(x16, language="en", beam_size=5, word_timestamps=True, condition_on_previous_text=False)[0]:
        for w in s.words:
            n = norm(w.word); heard += [(x, max(0, w.start - .2) + (w.end - w.start) * i / max(1, len(n))) for i, x in enumerate(n)]
    sm = difflib.SequenceMatcher(a=[x for x, _ in toks], b=[x for x, _ in heard], autojunk=False); at = {}
    for i, j, n in sm.get_matching_blocks():
        for d in range(n): at[i + d] = heard[j + d][1]
    pace = len(toks) / (len(a) / sr); clarity = len(at) / max(len(toks), len(heard), 1); odd = 0 if len(toks) < 4 else max(0, 1.7 - pace) + max(0, pace - 3.9)
    return {"score": round(clarity - .5 * odd, 3), "mos": mos.get(str(path(plain(raw), take)), 0), "a": a, "toks": toks, "at": at, "heard": heard, "pace": pace, "clarity": clarity, "take": take}
audio, t, cues, lines, bad = [np.zeros(int(.3 * RATE), np.float32)], .3, {}, [], []
got = {r: [hear(r, k) for k in range(4)] for r in raws}; weak = [r for r in raws if max(x["score"] for x in got[r]) < .995]; print(len(weak), "lines need more takes", flush=True)
if weak and EXTRA:
    record(weak, range(4, 4 + EXTRA)); mos.update(rate(weak, range(4, 4 + EXTRA)))
    for r in weak: got[r] += [hear(r, k) for k in range(4, 4 + EXTRA)]
for raw in script:
    if rest(raw): cues[rest(raw)[2]] = round(t, 3); s = float(rest(raw)[1]); audio.append(np.zeros(int(s * RATE), np.float32)); t += int(s * RATE) / RATE; continue
    top = max(x["score"] for x in got[raw]); b = max((x for x in got[raw] if x["score"] >= top - .005), key=lambda x: x["mos"] - .5 * abs(x["pace"] - 3)); a, toks, at = b["a"], b["toks"], b["at"]; print(f"{b['clarity']:.2f} {b['pace']:.1f}w/s natural {b['mos']:.2f} (others {' '.join(f"{x['mos']:.1f}" for x in got[raw] if x is not b)}) {plain(raw)}", flush=True)
    if len(at) < len(toks): bad.append(f"{plain(raw)!r} heard {' '.join(x for x, _ in b['heard'])!r}")
    if len(toks) > 2 and len(at) < .55 * len(toks): sys.exit("cannot align: " + bad[-1])
    d = len(a) / RATE; xs = sorted(at); pos = [-1] + xs + [len(toks)]; val = [0] + [at[i] for i in xs] + [d]
    for i, (_, c) in enumerate(toks):
        if c: assert c not in cues, c; cues[c] = round(t + float(np.interp(i, pos, val)), 3)
    lines.append({"t": round(t, 3), "end": round(t + d, 3), "text": plain(raw)}); audio += [a, np.zeros(int(PAUSE * RATE), np.float32)]; t += len(a) / RATE + int(PAUSE * RATE) / RATE
audio.append(np.zeros(int(2.2 * RATE), np.float32)); full = np.concatenate(audio); full *= .85 / np.abs(full).max(); sf.write(build / "voice.wav", full, RATE)
(build / "cues.js").write_text("globalThis.CUES=" + json.dumps({"dur": round(len(full) / RATE, 3), "cues": cues, "lines": lines}, indent=1), encoding="utf-8")
print(f"{len(full) / RATE:.1f} s, {len(cues)} cues"); print("\n".join(bad))
