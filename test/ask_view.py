"""What a student sees when a video stops to ask: the drawn picture of that moment with the page's question and answers on top, on a small phone. Look at it before a film is drawn.
Usage: py test/ask_view.py http://localhost:8125/ OUT.png LESSON ...     needs video/build_LESSON/cues.js (from make.py guess, voice or sound)"""
import base64, io, subprocess, sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
url, out, lessons = sys.argv[1], sys.argv[2], sys.argv[3:]; V = Path(__file__).resolve().parent.parent / "video"; HIDE = {"creationflags": 0x08000000} if sys.platform == "win32" else {}; pics = []
for n in lessons: subprocess.run([sys.executable, "render3d.py", n, f"build_{n}", "shots", f"build_{n}/ask.png", "think+.25"], cwd=V, check=True, capture_output=True, **HIDE)
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True); g = b.new_page(viewport={"width": 360, "height": 740}, device_scale_factor=2)
    for n in lessons:
        f = io.BytesIO(); Image.open(V / f"build_{n}/ask.png").crop((0, 22, 480, 22 + 853)).save(f, "PNG"); g.goto(f"{url}{n}.html")
        g.evaluate("p=>{const n=document.createElement('img');n.src=p;n.style='display:block;width:100%;border-radius:10px';vid.replaceWith(n);ask.hidden=false;return n.decode()}", "data:image/png;base64," + base64.b64encode(f.getvalue()).decode())
        pics.append(Image.open(io.BytesIO(g.locator(".screen").screenshot())).convert("RGB"))
    b.close()
S = Image.new("RGB", (sum(i.width + 10 for i in pics), max(i.height for i in pics)), "#777"); x = 0
for i in pics: S.paste(i, (x, 0)); x += i.width + 10
S.save(out)
