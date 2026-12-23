"""Poster and captions for the page. Usage: finish.py FFMPEG MP4 OUTDIR"""
import json, subprocess, sys
from pathlib import Path
ff, mp4, out = sys.argv[1], sys.argv[2], Path(sys.argv[3]); d = json.loads((Path(__file__).parent / "build/cues.js").read_text(encoding="utf-8").split("=", 1)[1])
ts = lambda t: f"{int(t // 60):02}:{t % 60:06.3f}"
(out / "gauss.vtt").write_text("WEBVTT\n\n" + "\n".join(f"{ts(l['t'])} --> {ts(l['end'])}\n{l['text'].replace('J E E', 'JEE')}\n" for l in d["lines"]), encoding="utf-8")
subprocess.run([ff, "-y", "-loglevel", "error", "-ss", str(d["cues"]["s1"] + .4), "-i", mp4, "-frames:v", "1", "-vf", "scale=720:-1", "-q:v", "4", str(out / "gauss.jpg")], check=True, creationflags=0x08000000)
