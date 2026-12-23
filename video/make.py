"""One command per stage of a lesson. The heavy parts happen in the cloud, from the pushed branch.
Usage: make.py guess LESSON                       made-up word times, to draw the pictures before there is a voice             -> build_LESSON/cues.js
       make.py voice LESSON,LESSON VOICE          record them in one cloud run              -> build_LESSON/raw  (read the log: every line clear and natural?)
       make.py sound LESSON [WORDS_PER_SECOND]    place the words, fit the pace, add sounds, check the numbers, draw the contact sheet  -> build_LESSON  (look at sheet.png)
       make.py film LESSON,LESSON CUE+S,CUE+S     draw the films in one cloud run (the second list: the moment for each poster), add sound and captions, check them  -> media/LESSON.mp4 .jpg .vtt
Add "resume" to wait for a cloud run that was already sent. SEEDHA_GPU=cpu uses a machine without a graphics card: no queue, good for voices, far too slow for films. Set FFMPEG to the program, and SEEDHA_LISTEN to a Python that has torchaudio and faster_whisper."""
import json, os, re, shutil, subprocess, sys, time
from pathlib import Path
V = Path(__file__).resolve().parent; stage = sys.argv[1]; LESSONS = sys.argv[2].split(","); more = sys.argv[3:]; lesson = LESSONS[0]; BUILD = {l: V / f"build_{l}" for l in LESSONS}; B = BUILD[lesson]; [b.mkdir(exist_ok=True) for b in BUILD.values()]; FF = os.environ.get("FFMPEG", "ffmpeg"); LISTEN = os.environ.get("SEEDHA_LISTEN", sys.executable)
HIDE = {"creationflags": 0x08000000} if os.name == "nt" else {}; ENV = {**os.environ, "PYTHONIOENCODING": "utf-8", "PYTHONUTF8": "1"}; CPU = os.environ.get("SEEDHA_GPU") == "cpu"  # draw without a graphics card: slower, but those machines start at once
def go(*a, py=sys.executable, check=True):
    p = subprocess.Popen([py, "-u", *map(str, a)], cwd=V, env=ENV, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding="utf-8", errors="replace", **HIDE)
    for line in p.stdout: print(line.rstrip()[:400], flush=True)
    if p.wait() and check: sys.exit(f"{a[0]} stopped with {p.returncode}")
    return p.returncode
def git(*a): return subprocess.run(["git", "-C", str(V), *a], capture_output=True, text=True, **HIDE).stdout.strip()
def cloud(job):
    """run it for all lessons at once, so they wait in the queue once; brings back a folder with one folder per lesson"""
    name = f"seedha-{stage}-{'-'.join(LESSONS)}"[:44].strip("-") + "-cpu" * CPU; f = B / f"{stage}{'-cpu' * CPU}.json"; out = V / "build_tmp" / name; branch = git("rev-parse", "--abbrev-ref", "HEAD"); assert not git("status", "--porcelain", "--untracked-files=no") and git("rev-parse", "HEAD") == git("rev-parse", f"origin/{branch}"), "commit and push first: the cloud draws the pushed branch"
    missing = [l for l in LESSONS if not git("ls-files", f"{l}/script.txt") or not git("ls-files", f"{l}/scene3d.js") and stage == "film"]; assert not missing, f"not in git yet: {missing}"
    f.write_text(json.dumps({"branch": branch, "lessons": LESSONS, **job}), encoding="utf-8"); 
    if "resume" not in more: go("cloud.py", "send", name, f, *["cpu"] * CPU); time.sleep(30)  # until then it still shows the last run
    go("cloud.py", "wait", name, "DONE", 180); shutil.rmtree(out, ignore_errors=True); go("cloud.py", "get", name, out)
    log = "".join(p.read_text(encoding="utf-8", errors="replace") for p in out.glob("seedha*.log")); print("\n".join(x[:300] for x in re.findall(r'"data":"((?:[^"\\]|\\.)*)', log) if re.search(r"starting again|took \d{2,}s|rror|all done", x))); return out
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
if stage == "voice":
    out = cloud({"voices": more[:1], "do": ["voice"], "cpu": CPU})
    for l, b in BUILD.items(): shutil.rmtree(b / "raw", ignore_errors=True); shutil.copytree(out / l, b / "raw"); print("==", l); print((b / "raw" / f"{more[0]}.log").read_text(encoding="utf-8", errors="replace")[-9000:])
if stage == "sound":
    raw = next((B / "raw").rglob("voice.wav")).parent; go("align.py", lesson, raw, py=LISTEN); go("fit.py", lesson, raw, B, more[0] if more else 3.3, FF); go("sound.py", lesson, B, FF)
    both = [subprocess.Popen([sys.executable, "render3d.py", lesson, B.name, *a], cwd=V, env=ENV, stdout=open(B / f"{a[0]}.txt", "w"), stderr=subprocess.STDOUT, **HIDE) for a in (("numbers",), ("sheet",))]; codes = [p.wait() for p in both]
    print((B / "numbers.txt").read_text(encoding="utf-8")[-1500:], (B / "sheet.txt").read_text(encoding="utf-8")[-300:]); sys.exit(any(codes))
if stage == "film":
    posters = more[0].split(","); assert len(posters) == len(LESSONS); media = V.parent / "media"; wrong = []
    out = cloud({"files": {f"{b.name}/cues.js": (b / "cues.js").read_text(encoding="utf-8") for b in BUILD.values()}, "gl": "cpu" if CPU else "vulkan", "workers": 3, "crf": 23, "commands": [*["shots OUT/first.png 3 20 45 70"] * CPU, "video ffmpeg BUILD/film.mp4 BUILD/web_film.mp4"], "do": ["graphics", "draw"]})
    for (l, b), poster in zip(BUILD.items(), posters):  # one at a time: they share the list of films and the pages
        print("==", l); done = go("finish.py", b, out / l / "web_film.mp4", media, l, poster, FF, check=False) == 0 and go("check_film.py", l, b, media / f"{l}.mp4", FF, "listen", py=LISTEN, check=False) == 0
        if not done: wrong.append(l)
        if (media / f"{l}.mp4").exists(): print(round((media / f"{l}.mp4").stat().st_size / 1e6, 1), "MB")
    sys.exit(f"look at: {', '.join(wrong)}" if wrong else 0)
