"""Usage: render.py sheet            one picture just after every cue, as contact sheets, plus a check for still stretches
          render.py video FFMPEG OUT  the finished MP4"""
import base64, io, subprocess, sys, threading
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from playwright.sync_api import sync_playwright
HERE = Path(__file__).parent; B = HERE / "build"; FPS = 30; HIDE = 0x08000000
def session(fn):
    with sync_playwright() as p:
        b = p.chromium.launch(channel="chrome", headless=True); g = b.new_page(); errs = []; g.on("pageerror", lambda e: errs.append(str(e)))
        g.goto((HERE / "frame.html").as_uri()); g.evaluate("ready"); r = fn(g); b.close(); assert not errs, errs[:2]; return r
def sheet(g):
    from PIL import Image, ImageChops, ImageDraw, ImageStat
    L = g.evaluate("({dur:LESSON.dur,cues:LESSON.cues,lines:CUES.lines})"); im = lambda t: Image.open(io.BytesIO(base64.b64decode(g.evaluate("t=>shot(t,.8)", t)))).convert("RGB").resize((270, 480))
    items = sorted((t, c) for c, t in L["cues"].items()); n = 0
    for s in range(0, len(items), 24):
        S = Image.new("RGB", (8 * 276, 3 * 510), "#555")
        for i, (t, c) in enumerate(items[s:s + 24]): S.paste(im(t + .55), (i % 8 * 276, i // 8 * 510 + 26)); ImageDraw.Draw(S).text((i % 8 * 276 + 4, i // 8 * 510 + 6), f"{t:.1f}s  {c}", fill="white")
        S.save(B / f"sheet{n}.png"); n += 1
    t, last, still = 0, None, 0
    while t < L["dur"]:
        f = im(t); d = 9 if last is None else sum(ImageStat.Stat(ImageChops.difference(f, last)).mean) / 3; still = still + .5 if d < .35 else 0
        if still >= 1.5: print(f"still for {still}s at {t:.1f}s")
        last = f; t += .5
    print(n, "sheets,", len(items), "cues,", L["dur"], "s")
def video(ff, out):
    dur = session(lambda g: g.evaluate("LESSON.dur")); N = int(dur * FPS); K = 6
    def part(k):
        a, z = N * k // K, N * (k + 1) // K; f = B / f"part{k}.mp4"
        def run(g):
            e = subprocess.Popen([ff, "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", str(FPS), "-c:v", "mjpeg", "-i", "-", "-vf", "scale=out_range=tv:out_color_matrix=bt709,format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-crf", "23", "-threads", "2", str(f)], stdin=subprocess.PIPE, creationflags=HIDE)
            for i in range(a, z): e.stdin.write(base64.b64decode(g.evaluate("t=>shot(t)", i / FPS)))
            e.stdin.close(); assert e.wait() == 0
        session(run); return f
    with ThreadPoolExecutor(K) as ex: parts = list(ex.map(part, range(K)))
    (B / "parts.txt").write_text("".join(f"file '{p.name}'\n" for p in parts))
    subprocess.run([ff, "-y", "-loglevel", "error", "-f", "concat", "-i", str(B / "parts.txt"), "-i", str(B / "voice.wav"), "-c:v", "copy", "-c:a", "aac", "-b:a", "96k", "-ar", "48000", "-shortest", "-movflags", "+faststart", out], check=True, creationflags=HIDE)
    print(out, round(Path(out).stat().st_size / 1e6, 1), "MB")
session(sheet) if sys.argv[1] == "sheet" else video(sys.argv[2], sys.argv[3])
