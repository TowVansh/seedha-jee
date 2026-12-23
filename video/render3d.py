"""Usage: render3d.py LESSON BUILD shots OUT.png t1 t2 ...    chosen moments, large
          render3d.py LESSON BUILD sheet                      every cue and halfway to the next one
          render3d.py LESSON BUILD strips OUT.png cue ...     ten frames across each of these moments, one row each, to see how it moves
          render3d.py LESSON BUILD numbers                    every number painted, with its time, held against LESSON/says.json (what the voice says)
          render3d.py LESSON BUILD video FFMPEG OUT.mp4       the finished film (with BUILD/mix.wav as sound, if it is there)"""
import base64, functools, http.server, io, json, os, subprocess, sys, threading, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
HERE = Path(__file__).resolve().parent; B = (HERE / sys.argv[2]).resolve(); FPS = 30; NT = os.name == "nt"; HIDE = {"creationflags": 0x08000000} if NT else {}
GL = os.environ.get("SEEDHA_GL", "d3d11" if NT else "vulkan"); WORKERS = int(os.environ.get("SEEDHA_WORKERS", 1 if NT else 3))
ARGS = {"d3d11": ["--use-angle=d3d11"], "vulkan": ["--use-angle=vulkan", "--enable-features=Vulkan", "--disable-vulkan-surface"], "gl-egl": ["--use-angle=gl-egl"], "cpu": ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]}[GL] + ["--disable-gpu-watchdog", "--enable-gpu", "--ignore-gpu-blocklist"] + ([] if NT else ["--no-sandbox"])
if NT: import ctypes; ctypes.windll.kernel32.SetPriorityClass(ctypes.c_void_p(-1), 0x4000)  # step aside for whatever else the computer is doing
class Hd(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, p): return str(B / "cues.js") if p.startswith("/cues.js") else super().translate_path(p)
    def log_message(self, *a): pass
Hd.extensions_map = {**Hd.extensions_map, ".js": "text/javascript"}
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Hd, directory=str(HERE))); threading.Thread(target=srv.serve_forever, daemon=True).start()
def session(fn):
    with sync_playwright() as p:
        b = p.chromium.launch(channel="chrome", headless=True, args=ARGS); g = b.new_page(); errs = []; g.on("pageerror", lambda e: errs.append(str(e))); g.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        g.goto(f"http://127.0.0.1:{srv.server_port}/frame3d.html?lesson={sys.argv[1]}")
        try: g.evaluate("ready"); r = fn(g)
        except Exception as e: raise SystemExit(f"{e}\n{errs[:4]}")
        b.close(); return r
raw = lambda g, t: base64.b64decode(g.evaluate("t=>shot(t)", t)); im = lambda g, t: Image.open(io.BytesIO(raw(g, t))).convert("RGB")
def grid(cells, path, w, cols):
    h = w * 16 // 9; S = Image.new("RGB", (cols * (w + 6), -(-len(cells) // cols) * (h + 24)), "#555")
    for i, (name, f) in enumerate(cells): S.paste(f.resize((w, h), Image.LANCZOS), (i % cols * (w + 6), i // cols * (h + 24) + 22)); ImageDraw.Draw(S).text((i % cols * (w + 6) + 4, i // cols * (h + 24) + 5), name, fill="white")
    S.save(path)
mode = sys.argv[3]
if mode == "shots":
    def f(g): print(g.evaluate("LESSON.gpu()")); a = time.time(); cs = g.evaluate("LESSON.cues"); ts = [cs[x.split("+")[0]] + float((x.split("+") + ["0"])[1]) if x[0].isalpha() else float(x) for x in sys.argv[5:]]; c = [(f"{x} {t:.1f}s", im(g, t)) for x, t in zip(sys.argv[5:], ts)]; print(round((time.time() - a) / len(c), 2), "s per frame"); grid(c, sys.argv[4], 480, 5)
    session(f)
elif mode == "strips":
    def f(g): cs = g.evaluate("LESSON.cues"); d = g.evaluate("LESSON.dur"); grid([(f"{c} {k * .15 - .3:+.2f}", im(g, min(d - .05, max(0, cs[c] + k * .15 - .3)))) for c in sys.argv[5:] for k in range(10)], sys.argv[4], 230, 10)
    session(f)
elif mode == "numbers":
    def f(g):
        S = g.evaluate("()=>{const o=[];for(let t=0;t<LESSON.dur;t+=.1){LESSON.draw(t);o.push([t,LESSON.seen.join('+')])}return o}"); runs = []
        for t, n in S:
            if not runs or runs[-1][2] != n: runs.append([t, t, n])
            runs[-1][1] = t
        print("  ".join(f"{a:.1f}{f'-{b:.1f}' if b > a else ''}:{n or '.'}" for a, b, n in runs)); f2 = HERE / sys.argv[1] / "says.json"; says = json.loads(f2.read_text()) if f2.exists() else {}; cs = g.evaluate("LESSON.cues")
        wrong = [f"{c}: voice {n}, picture {S[min(len(S) - 1, round((cs[c] + .6) * 10))][1] or 'nothing'}" for c, n in says.items() if str(n) not in S[min(len(S) - 1, round((cs[c] + .6) * 10))][1].split("+")]; print(f"{len(says) - len(wrong)} of {len(says)} spoken numbers match the picture", *wrong, sep="\n"); sys.exitcode = bool(wrong)
    session(f); sys.exit(sys.exitcode)
elif mode == "sheet":
    def f(g):
        cs = sorted((t, k) for k, t in g.evaluate("LESSON.cues").items()); d = g.evaluate("LESSON.dur"); cells = []
        for (a, k), (b, _) in zip(cs, cs[1:] + [(d, "")]):
            cells.append((f"{a:.1f} {k}", im(g, min(a + .3, d - .05))))
            if b - a > 1.1: cells.append((f"{(a + b) / 2 + .2:.1f} {k}..", im(g, (a + b) / 2 + .2)))
            if b - a > 1.6: print(f"gap {b - a:.1f}s after {k}")
        for i in range(0, len(cells), 40): grid(cells[i:i + 40], B / f"sheet{i // 40}.png", 230, 10)
        print(len(cells), "frames,", len(cs), "cues,", d, "s")
    session(f)
else:
    ff, out = sys.argv[4:6]; dur = session(lambda g: g.evaluate("LESSON.dur")); N = int(dur * FPS); K = WORKERS
    def part(k):
        a, z = N * k // K, N * (k + 1) // K; f = B / f"part{k}.mp4"; at = a; stuck = 0; e = subprocess.Popen([ff, "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", str(FPS), "-c:v", "mjpeg", "-i", "-", "-vf", "scale=out_range=tv:out_color_matrix=bt709,format=yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-threads", "4", str(f)], stdin=subprocess.PIPE, **HIDE)
        def run(g):
            nonlocal at
            while at < z: e.stdin.write(raw(g, at / FPS)); at += 1
        while at < z:  # if Chrome loses the graphics card, open it again and go on from the same frame
            was = at
            try: session(run)
            except (Exception, SystemExit) as x:
                stuck = 0 if at > was else stuck + 1; print(f"part {k}: starting again at frame {at}: {str(x)[:200]}", flush=True)
                if stuck > 4: raise
        e.stdin.close(); assert e.wait() == 0; return f
    with ThreadPoolExecutor(K) as x: parts = list(x.map(part, range(K)))
    (B / "parts.txt").write_text("".join(f"file '{q.name}'\n" for q in parts))
    subprocess.run([ff, "-y", "-loglevel", "error", "-f", "concat", "-i", str(B / "parts.txt"), *(["-i", str(B / "mix.wav")] if (B / "mix.wav").exists() else []), "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-movflags", "+faststart", out], check=True, **HIDE); print(out, round(Path(out).stat().st_size / 1e6, 1), "MB")
