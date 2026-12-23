"""Usage: render3d.py LESSON BUILD shots OUT.png t1 t2 ...    chosen moments, large
          render3d.py LESSON BUILD sheet                      every cue and halfway to the next one
          render3d.py LESSON BUILD strips OUT.png cue ...     ten frames across each of these moments, one row each, to see how it moves
          render3d.py LESSON BUILD numbers                    every number painted, with its time, held against LESSON/says.json (what the voice says); also moments that stand still or jump, and pictures that depend on what was drawn before
          render3d.py LESSON BUILD video FFMPEG OUT.mp4 [WEB.mp4]   the finished film (with BUILD/mix.wav as sound, if it is there), and a lighter 720p copy"""
import asyncio, base64, functools, http.server, io, json, os, subprocess, sys, threading, time
from pathlib import Path
from PIL import Image, ImageDraw
from playwright.async_api import async_playwright
from playwright.sync_api import sync_playwright
HERE = Path(__file__).resolve().parent; B = (HERE / sys.argv[2]).resolve(); FPS = 30; NT = os.name == "nt"; HIDE = {"creationflags": 0x08000000} if NT else {}
GL = os.environ.get("SEEDHA_GL", "d3d11" if NT else "vulkan"); WORKERS = int(os.environ.get("SEEDHA_WORKERS", 1 if NT else 3))
ARGS = {"d3d11": ["--use-angle=d3d11"], "vulkan": ["--use-angle=vulkan", "--enable-features=Vulkan", "--disable-vulkan-surface"], "gl-egl": ["--use-angle=gl-egl"], "cpu": ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]}[GL] + ["--disable-gpu-watchdog", "--enable-gpu", "--ignore-gpu-blocklist"] + ([] if NT else ["--no-sandbox"])
if NT: import ctypes; ctypes.windll.kernel32.SetPriorityClass(ctypes.c_void_p(-1), 0x4000)  # step aside for whatever else the computer is doing
class Hd(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, p): return str(B / "cues.js") if p.startswith("/cues.js") else super().translate_path(p)
    def log_message(self, *a): pass
Hd.extensions_map = {**Hd.extensions_map, ".js": "text/javascript"}
http.server.ThreadingHTTPServer.request_queue_size = 128; srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Hd, directory=str(HERE))); threading.Thread(target=srv.serve_forever, daemon=True).start()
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
mode = sys.argv[3]; STILL = float(os.environ.get("SEEDHA_STILL", .05))  # how little a tenth of a second may change before it counts as standing still, in steps of 255
if mode == "shots":
    def f(g): print(g.evaluate("LESSON.gpu()")); a = time.time(); cs = g.evaluate("LESSON.cues"); ts = [cs[x.split("+")[0]] + float((x.split("+") + ["0"])[1]) if x[0].isalpha() else float(x) for x in sys.argv[5:]]; c = [(f"{x} {t:.1f}s", im(g, t)) for x, t in zip(sys.argv[5:], ts)]; print(round((time.time() - a) / len(c), 2), "s per frame"); grid(c, sys.argv[4], 480, 5)
    session(f)
elif mode == "strips":
    def f(g): cs = g.evaluate("LESSON.cues"); d = g.evaluate("LESSON.dur"); grid([(f"{c} {k * .15 - .3:+.2f}", im(g, min(d - .05, max(0, cs[c] + k * .15 - .3)))) for c in sys.argv[5:] for k in range(10)], sys.argv[4], 230, 10)
    session(f)
elif mode == "numbers":
    def f(g):
        S = g.evaluate("""()=>{const s=Object.assign(document.createElement('canvas'),{width:90,height:160}).getContext('2d',{willReadFrequently:true});s.imageSmoothingQuality='high';
          window.small=t=>{s.drawImage(LESSON.draw(t),0,0,90,160);return s.getImageData(0,0,90,160).data};window.apart=(a,b)=>{let d=0;for(let i=1;i<a.length;i+=4)d+=Math.abs(a[i]-b[i]);return d/(a.length/4)};
          window.kept=[];const o=[];let b;for(let i=0;i/10<LESSON.dur;i++){const a=small(i/10);if(i%10==5)kept.push([i/10,a]);o.push([i/10,LESSON.seen.join('|'),b?apart(a,b):1]);b=a}return o}"""); runs = []; D = [x[2] for x in S]; near = lambda t: max(((c, k) for k, c in cs.items() if c <= t + .05), default=(0, "start"))[1]; cs = g.evaluate("LESSON.cues")
        still, a = [], None
        for i, v in enumerate([*D, 1]):
            if v < STILL and a is None: a = i
            if v >= STILL and a is not None: still += [(a - 1, i - 1)] * (i - a > 4); a = None
        fast = [i for i in range(2, len(D) - 2) if D[i] > 6]; fine = g.evaluate("is=>is.map(i=>{const o=[];let b;for(let k=-5;k<4;k++){const a=small(i/10+k/30);if(b)o.push(apart(a,b));b=a}return o})", fast); cut = [i for i, f in zip(fast, fine) if any(f[m] > 9 and f[m] > 3 * max(f[m - 2:m] + f[m + 1:m + 3]) for m in range(2, 6))]
        other = g.evaluate("()=>kept.reverse().map(([t,a])=>[t,apart(a,small(t))]).filter(x=>x[1]>.4)")
        print("stands still:", ", ".join(f"{a / 10:.1f}-{b / 10:.1f}s ({near(a / 10)})" for a, b in still) or "never", "| jumps:", ", ".join(f"{i / 10:.1f}s ({near(i / 10)})" for i in cut) or "none", "| different when drawn in another order:", ", ".join(f"{t:.1f}s ({near(t)}) by {d:.1f}" for t, d in other) or "nothing")
        for t, n, _ in S:
            if not runs or runs[-1][2] != n: runs.append([t, t, n])
            runs[-1][1] = t
        print("  ".join(f"{a:.1f}{f'-{b:.1f}' if b > a else ''}:{n or '.'}" for a, b, n in runs)); f2 = HERE / sys.argv[1] / "says.json"; says = json.loads(f2.read_text(encoding="utf-8")) if f2.exists() else {}
        wrong = [f"{c}: voice {n}, picture {S[min(len(S) - 1, round((cs[c] + .4) * 10))][1] or 'nothing'}" for c, n in says.items() if not any(str(n) in x[1].split("|") for x in S[round(cs[c] * 10) + 1:round(cs[c] * 10) + 7])]; print(f"{len(says) - len(wrong)} of {len(says)} spoken numbers match the picture", *wrong, sep="\n"); sys.exitcode = bool(wrong)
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
    ff, out = sys.argv[4:6]; web = sys.argv[6] if len(sys.argv) > 6 else None; crf = os.environ.get("SEEDHA_CRF", "23"); dur = session(lambda g: g.evaluate("LESSON.dur")); N = int(dur * FPS)
    TV = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-c:v", "libx264", "-threads", "3"]
    async def part(b, k, K, files):
        """one stretch of the film, drawn in its own tab"""
        a, z = N * k // K, N * (k + 1) // K; at = a; stuck = 0; f = files[k] = B / f"part{k}.mp4"; w = B / f"partweb{k}.mp4"; loop = asyncio.get_running_loop()
        e = subprocess.Popen([ff, "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", str(FPS), "-c:v", "mjpeg", "-i", "-", "-filter_complex", "[0]scale=out_range=tv:out_color_matrix=bt709,format=yuv420p" + (",split[a][s];[s]scale=720:-2:flags=lanczos[b]" if web else "[a]"), "-map", "[a]", *TV, "-preset", "veryfast", "-crf", "18", str(f), *(["-map", "[b]", *TV, "-preset", "slow", "-crf", crf, "-maxrate", "1600k", "-bufsize", "3200k", "-x264-params", "aq-mode=3", "-g", "60", str(w)] if web else [])], stdin=subprocess.PIPE, **HIDE)
        try:
            while at < z:  # if a tab loses the graphics card, open a new one and go on from the same frame
                g = None; was = at
                try:
                    g = await b.new_page(); await g.goto(f"http://127.0.0.1:{srv.server_port}/frame3d.html?lesson={sys.argv[1]}"); await asyncio.wait_for(g.evaluate("ready"), 90)
                    while at < z:
                        j = base64.b64decode(await asyncio.wait_for(g.evaluate("t=>shot(t)", at / FPS), 40)); await loop.run_in_executor(None, e.stdin.write, j); at += 1
                        if (at - a) % 300 == 0: print(f"{time.time() - began:.0f} s: part {k} has {at - a} of {z - a}", flush=True)
                except Exception as x:
                    stuck = 0 if at > was else stuck + 1; print(f"part {k}: starting again at frame {at}: {str(x)[:200]}", flush=True)
                    if stuck > 2: raise
                finally:
                    if g: await asyncio.wait_for(g.close(), 30)
        finally: e.stdin.close(); code = e.wait()
        assert code == 0
    async def film(K):
        """all tabs share one Chrome: some graphics drivers draw for one program at a time"""
        files = {}
        async with async_playwright() as p:
            b = await p.chromium.launch(channel="chrome", headless=True, args=ARGS); await asyncio.gather(*(part(b, k, K, files) for k in range(K))); await b.close()
        return [files[k] for k in range(K)]
    began = time.time()
    try: parts = asyncio.run(film(WORKERS))
    except Exception as x:
        if WORKERS == 1: raise
        print(f"{WORKERS} tabs failed ({str(x)[:120]}), now with one", flush=True); parts = asyncio.run(film(1))
    print(f"{N} frames in {time.time() - began:.0f} s", flush=True)
    for name, to in (("part", out), ("partweb", web)):
        if not to: continue
        (B / "parts.txt").write_text("".join(f"file '{q.name.replace('part', name)}'\n" for q in parts))
        subprocess.run([ff, "-y", "-loglevel", "error", "-f", "concat", "-i", str(B / "parts.txt"), *(["-i", str(B / "mix.wav")] if (B / "mix.wav").exists() else []), "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-movflags", "+faststart", to], check=True, **HIDE); print(to, round(Path(to).stat().st_size / 1e6, 1), "MB")
