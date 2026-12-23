"""One command per stage of a lesson. The heavy parts happen in the cloud, from the pushed branch.
Usage: make.py guess LESSON                       made-up word times, to draw the pictures before there is a voice             -> build_LESSON/cues.js
       make.py voice LESSON VOICE                 record it                                   -> build_LESSON/raw  (read the log: every line clear and natural?)
       make.py sound LESSON [WORDS_PER_SECOND]    place the words, fit the pace, add sounds, check the numbers, draw the contact sheet  -> build_LESSON  (look at sheet.png)
       make.py film LESSON POSTER_CUE+SECONDS     draw the film, add sound and captions, check it                          -> media/LESSON.mp4 .jpg .vtt
Add "resume" to wait for a cloud run that was already sent. SEEDHA_GPU=cpu draws a film without a graphics card. Set FFMPEG to the program, and SEEDHA_LISTEN to a Python that has torchaudio and faster_whisper."""
import json, os, re, shutil, subprocess, sys, time
from pathlib import Path
V = Path(__file__).resolve().parent; stage, lesson = sys.argv[1:3]; more = sys.argv[3:]; B = V / f"build_{lesson}"; B.mkdir(exist_ok=True); FF = os.environ.get("FFMPEG", "ffmpeg"); LISTEN = os.environ.get("SEEDHA_LISTEN", sys.executable)
HIDE = {"creationflags": 0x08000000} if os.name == "nt" else {}; ENV = {**os.environ, "PYTHONIOENCODING": "utf-8", "PYTHONUTF8": "1"}; CPU = os.environ.get("SEEDHA_GPU") == "cpu"  # draw without a graphics card: slower, but those machines start at once
def go(*a, py=sys.executable, check=True):
    p = subprocess.Popen([py, "-u", *map(str, a)], cwd=V, env=ENV, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding="utf-8", errors="replace", **HIDE)
    for line in p.stdout: print(line.rstrip()[:400], flush=True)
    if p.wait() and check: sys.exit(f"{a[0]} stopped with {p.returncode}")
def git(*a): return subprocess.run(["git", "-C", str(V), *a], capture_output=True, text=True, **HIDE).stdout.strip()
def cloud(job, out):
    name = f"seedha-{stage}-{lesson}{'-cpu' * CPU}"; f = B / f"{stage}{'-cpu' * CPU}.json"; branch = git("rev-parse", "--abbrev-ref", "HEAD"); assert not git("status", "--porcelain", "--untracked-files=no") and git("rev-parse", "HEAD") == git("rev-parse", f"origin/{branch}"), "commit and push first: the cloud draws the pushed branch"
    f.write_text(json.dumps({"branch": branch, "lesson": lesson, **job}), encoding="utf-8"); 
    if "resume" not in more: go("cloud.py", "send", name, f, *["cpu"] * CPU); time.sleep(30)  # until then it still shows the last run
    go("cloud.py", "wait", name, "DONE", 180); shutil.rmtree(out, ignore_errors=True); go("cloud.py", "get", name, out)
    log = "".join(p.read_text(encoding="utf-8", errors="replace") for p in out.glob("seedha*.log")); print("\n".join(x[:300] for x in re.findall(r'"data":"((?:[^"\\]|\\.)*)', log) if re.search(r"starting again|took \d{2,}s|rror|all done", x)))
if stage == "guess":
    from words import lines, plain, rest, tokens
    t, cues, said = .3, {}, []
    for l in lines(V / lesson):
        if rest(l): cues[rest(l)[2]] = round(t, 3); t += float(rest(l)[1]); continue
        a = t
        for w, c in tokens(l):
            if c: cues[c] = round(t, 3)
            t += .12 + .045 * len(w)
        said.append({"t": round(a, 3), "end": round(t, 3), "text": plain(l)}); t += .4
    (B / "cues.js").write_text("globalThis.CUES=" + json.dumps({"dur": round(t + 2, 3), "cues": cues, "lines": said}, indent=1), encoding="utf-8"); print(f"{t + 2:.0f} s, {len(cues)} cues")
if stage == "voice": cloud({"voices": more[:1], "do": ["voice"]}, B / "raw"); print((B / "raw" / f"{more[0]}.log").read_text(encoding="utf-8", errors="replace")[-9000:])
if stage == "sound":
    raw = next((B / "raw").rglob("voice.wav")).parent; go("align.py", lesson, raw, py=LISTEN); go("fit.py", lesson, raw, B, more[0] if more else 3.3, FF); go("sound.py", lesson, B, FF)
    both = [subprocess.Popen([sys.executable, "render3d.py", lesson, B.name, *a], cwd=V, env=ENV, stdout=open(B / f"{a[0]}.txt", "w"), stderr=subprocess.STDOUT, **HIDE) for a in (("numbers",), ("sheet",))]; codes = [p.wait() for p in both]
    print((B / "numbers.txt").read_text(encoding="utf-8")[-1500:], (B / "sheet.txt").read_text(encoding="utf-8")[-300:]); sys.exit(any(codes))
if stage == "film":
    cloud({"build": B.name, "files": {f"{B.name}/cues.js": (B / "cues.js").read_text(encoding="utf-8")}, "gl": "cpu" if CPU else "vulkan", "workers": 3, "crf": 23, "commands": [*[f"shots /kaggle/working/first.png 3 20 45 70"] * CPU, f"video ffmpeg {B.name}/film.mp4 {B.name}/web_film.mp4"], "do": ["graphics", "draw"]}, film := B / f"film{'-cpu' * CPU}")
    media = V.parent / "media"; go("finish.py", B, film / "web_film.mp4", media, lesson, more[0], FF); go("check_film.py", lesson, B, media / f"{lesson}.mp4", FF, "listen", py=LISTEN); print(round((media / f"{lesson}.mp4").stat().st_size / 1e6, 1), "MB")
