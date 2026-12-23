"""Finished pictures + sound -> what the page needs: NAME.mp4, NAME.jpg (poster), NAME.vtt (captions), and in times.json its length and where it stops to ask. Light work, no re-encoding of the pictures.
Usage: finish.py BUILD_DIR WEB_FILM.mp4 OUTDIR NAME POSTER_CUE+SECONDS FFMPEG"""
import json, os, subprocess, sys
from pathlib import Path
build, film, out, name, poster, ff = Path(sys.argv[1]), sys.argv[2], Path(sys.argv[3]), *sys.argv[4:7]; HIDE = {"creationflags": 0x08000000} if os.name == "nt" else {}
d = json.loads((build / "cues.js").read_text(encoding="utf-8").split("=", 1)[1]); ts = lambda t: f"{int(t // 60):02}:{t % 60:06.3f}"; cue, more = poster.split("+"); run = lambda *a: subprocess.run([ff, "-y", "-loglevel", "error", *map(str, a)], check=True, **HIDE)
(out / f"{name}.vtt").write_text("WEBVTT\n\n" + "\n".join(f"{ts(l['t'])} --> {ts(l['end'])}\n{l['text']}\n" for l in d["lines"]), encoding="utf-8")
run("-i", film, "-i", build / "mix.wav", "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "128k", "-shortest", "-movflags", "+faststart", out / f"{name}.mp4")
times = out / "times.json"; T = json.loads(times.read_text(encoding="utf-8")) if times.exists() else {}; k = d["cues"].get("think")
T[name] = {"secs": round(d["dur"]), **({"ask": round(k + .25, 2), "go": round(min(l["t"] for l in d["lines"] if l["t"] > k) - .12, 2)} if k else {})}; times.write_text(json.dumps(T, indent=1) + "\n", encoding="utf-8", newline="\n"); print(T[name])
run("-ss", d["cues"][cue] + float(more), "-i", film, "-frames:v", "1", "-q:v", "3", out / f"{name}.jpg")
subprocess.run([sys.executable, str(out.parent / "pages" / "build.py")], check=True, **HIDE)
