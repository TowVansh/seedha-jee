"""Draws media/share.jpg, the picture a chat app shows next to a shared link: the posters of five lessons on yellow. Needs Playwright and Chrome.
Usage: py pages/share.py LESSON,LESSON,LESSON,LESSON,LESSON"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parent.parent; pics = "".join(f'<i><img src="{(ROOT / f"media/{l}.jpg").as_uri()}"></i>' for l in sys.argv[1].split(",")); page = ROOT / "media/share.tmp.html"
page.write_text(f"""<!DOCTYPE html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anybody:wdth,wght@110,800&display=swap"><style>*{{box-sizing:border-box;margin:0}}body{{width:1200px;height:630px;background:#ffd21f;color:#16140d;font:800 66px/1.05 Anybody,sans-serif;font-stretch:110%;padding:44px 48px 0;overflow:hidden}}
b{{display:block;font-size:34px;margin-bottom:10px}}div{{display:flex;gap:19px;margin-top:32px}}i{{width:205px;height:352px;overflow:hidden;border-radius:14px}}img{{width:100%;margin-top:-12px}}</style><b>Seedha JEE</b>JEE you watch, not read<div>{pics}</div>""", encoding="utf-8")
try:
    with sync_playwright() as p: b = p.chromium.launch(channel="chrome", headless=True); g = b.new_page(viewport={"width": 1200, "height": 630}); g.goto(page.as_uri()); g.evaluate("document.fonts.ready"); g.wait_for_timeout(300); g.screenshot(path=str(ROOT / "media/share.jpg"), type="jpeg", quality=82); b.close()
finally: page.unlink()
print("media/share.jpg", round((ROOT / "media/share.jpg").stat().st_size / 1000), "kB")
