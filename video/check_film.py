"""Checks a finished film, not the scene: right length, 3D picture never missing, nothing frozen, loudness, and with "listen" that each word is heard when its picture was drawn for it.
Usage: check_film.py LESSON_DIR BUILD_DIR FILM.mp4 FFMPEG [listen]      ends with an error if something is wrong"""
import difflib, json, os, re, subprocess, sys
from pathlib import Path
import numpy as np
if os.name == "nt": import ctypes; ctypes.windll.kernel32.SetPriorityClass(ctypes.c_void_p(-1), 0x40)  # only use what nothing else on the computer wants
from words import lines, norm, rest, tokens
lesson, build, film, ff = Path(sys.argv[1]), Path(sys.argv[2]), *sys.argv[3:5]; HIDE = {"creationflags": 0x08000000} if os.name == "nt" else {}; W, H, FPS = 90, 160, 30; bad = []
d = json.loads((build / "cues.js").read_text(encoding="utf-8").split("=", 1)[1]); order = sorted((t, c) for c, t in d["cues"].items()); near = lambda t: max((q for q in order if q[0] <= t + .05), default=(0, "start"))[1]
get = lambda *a: subprocess.run([ff, "-hide_banner", "-i", film, *a, "-"], capture_output=True, check=True, **HIDE)
def runs(flags, least):
    out = []; s = None
    for i, v in enumerate([*flags, False]):
        if v and s is None: s = i
        if not v and s is not None:
            if i - s >= least: out.append((s, i))
            s = None
    return out
say = lambda rs: ", ".join(f"{a / FPS:.1f}-{b / FPS:.1f}s ({near(a / FPS)})" for a, b in rs[:12]) + (f" and {len(rs) - 12} more" if len(rs) > 12 else "")
def check(ok, good, wrong):
    print(("ok     " + good) if ok else ("WRONG  " + wrong), flush=True); bad.extend([] if ok else [wrong])
x = np.frombuffer(get("-vf", f"scale={W}:{H}:flags=area", "-f", "rawvideo", "-pix_fmt", "gray").stdout, np.uint8).reshape(-1, H, W); n = len(x)
check(abs(n - d["dur"] * FPS) < 4, f"{n} pictures, {n / FPS:.1f} s, as long as the voice", f"{n / FPS:.1f} s of pictures for {d['dur']} s of voice")
top = x[:, 4:96].reshape(n, -1).mean(1); black = runs(top < 6, 1); check(not black, f"3D picture always there (darkest moment {top.min():.0f} of 255)", "3D picture missing: " + say(black))
move = np.concatenate([[1], np.abs(np.diff(x.astype(np.int16), axis=0)).mean((1, 2))]); still = runs(move < .02, 15); check(not still, "never frozen for half a second", "frozen: " + say(still))
jump = [i for i in range(2, n - 2) if move[i] > 9 and move[i] > 3 * max(move[i - 2], move[i - 1], move[i + 1], move[i + 2])]; print("       sudden changes, to look at:", ", ".join(f"{i / FPS:.2f}s ({near(i / FPS)})" for i in jump) or "none")
info = get("-map", "0:a?", "-af", "ebur128=peak=true", "-f", "null").stderr.decode(errors="replace") if b"Audio:" in subprocess.run([ff, "-hide_banner", "-i", film], capture_output=True, **HIDE).stderr else ""
if not info: check(False, "", "no sound")
else:
    loud, peak = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", info)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", info)[-1]); check(-16.5 < loud < -13.5 and peak < -.5, f"loudness {loud} LUFS, peak {peak} dB", f"loudness {loud} LUFS, peak {peak} dB")
if "listen" in sys.argv and info:
    from faster_whisper import WhisperModel
    a = np.frombuffer(get("-map", "0:a", "-ac", "1", "-ar", "16000", "-f", "f32le").stdout, np.float32); heard = []
    for s in WhisperModel("small.en", device="cpu", compute_type="int8", cpu_threads=4).transcribe(a, language="en", beam_size=5, word_timestamps=True, condition_on_previous_text=False)[0]:
        for w in s.words: k = norm(w.word); heard += [(q, w.start + (w.end - w.start) * i / max(1, len(k))) for i, q in enumerate(k)]
    want = [t for l in lines(lesson) if not rest(l) for t in tokens(l)]; off = {}; hit = 0
    for i, j, m in difflib.SequenceMatcher(a=[w for w, _ in want], b=[w for w, _ in heard], autojunk=False).get_matching_blocks():
        hit += m; off.update({want[i + q][1]: heard[j + q][1] - d["cues"][want[i + q][1]] for q in range(m) if want[i + q][1] in d["cues"]})
    v = np.array(list(off.values())); far = {c: round(float(o), 2) for c, o in off.items() if abs(o) > .45}
    check(hit > .93 * len(want) and abs(np.median(v)) < .12 and len(far) < .06 * len(v), f"{hit} of {len(want)} words heard; {len(v)} picture words, middle {np.median(v) * 1000:+.0f} ms, 9 in 10 within {np.quantile(np.abs(v), .9) * 1000:.0f} ms", f"{hit} of {len(want)} words heard, middle {np.median(v):+.2f} s, far off: {far}")
    if far: print("       listen to these:", far)
sys.exit(bool(bad))
