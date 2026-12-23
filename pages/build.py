"""Writes index.html and one page per lesson, from lessons.json, each lesson's own middle part in this folder, and media/times.json (length and stopping point of each film).
Usage: py pages/build.py"""
import json
from html import escape as e
from pathlib import Path
P = Path(__file__).resolve().parent; ROOT = P.parent; read = lambda f: f.read_text(encoding="utf-8"); times = json.loads(read(ROOT / "media/times.json")); L = [{**l, **times[l["id"]]} for l in json.loads(read(P / "lessons.json")) if l["id"] in times and (ROOT / f"media/{l['id']}.mp4").exists()]  # a lesson is listed once its film is there
SITE = "https://towvansh.github.io/seedha-jee/"
def page(name, title, about, desc, body, scripts=(), attrs="", picture="share.jpg"):
    (ROOT / f"{name}.html").write_text(f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<meta name="claude:search" content="{e(about)}">
<meta property="og:type" content="website">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{SITE}{"" if name == "index" else name + ".html"}">
<meta property="og:image" content="{SITE}media/{picture}">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#ffd21f">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ccircle cx='16' cy='16' r='15' fill='%23d8232a'/%3E%3Cpath d='M16 8v16M8 16h16' stroke='%23fff' stroke-width='4'/%3E%3C/svg%3E">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anybody:wdth,wght@110,800&family=Mukta:wght@400;600;700&display=swap">
<link rel="stylesheet" href="style.css">
</head><body{attrs}>
{body}
<footer class="band"><div class="wrap"><p>Seedha JEE. No login. Your answers stay on this device unless you send them. Written and built with AI assistance; the numbers are checked by independent calculation. Found a mistake? Tell the person who sent you this.</p></div></footer>
{"".join(f'<script src="{s}"></script>' + chr(10) for s in scripts)}</body></html>
""", encoding="utf-8", newline="\n")
groups = []  # lessons of one chapter, in order
for l in L:
    if not groups or groups[-1][0]["chapter"] != l["chapter"]: groups.append([])
    groups[-1].append(l)
place = {l["id"]: (k + 1, len(g)) for g in groups for k, l in enumerate(g)}; subjects = [s for s in dict.fromkeys(l["subject"] for l in L)]
for i, l in enumerate(L):
    t, n, name = e(l["title"]), l["id"], f'{l["title"]} in {l["secs"]} seconds'; after = L[i + 1] if i + 1 < len(L) else None
    step = lambda k, sign: f'<a class="step" href="{L[k]["id"]}.html" title="{e(L[k]["title"])}" aria-label="{"Next" if sign == "›" else "Back"}: {e(L[k]["title"])}">{sign}</a>' if 0 <= k < len(L) else f'<span class="step off" aria-hidden="true">{sign}</span>'
    buttons = "".join(f'<button value="{"right" if k == l["right"] else "wrong"}">{e(c)}</button>' for k, c in enumerate(l["choices"]))
    page(n, name, l["about"], f'{l["title"]} for JEE in a {l["secs"]}-second 3D video. No login, no intro speech.', f"""<header class="band hero"><div class="wrap two">
  <div><nav aria-label="Lessons"><a class="brand" href="./">Seedha JEE</a><span>{f'{place[n][0]} of {place[n][1]}' if place[n][1] > 1 else e(l['subject'])}</span>{step(i - 1, "‹")}{step(i + 1, "›")}</nav>
    <h1>{e(name)}</h1><p>No reading. Press play.</p><p class="row"><a class="btn" href="#check">Skip to questions</a></p></div>
  <div class="screen"><video id="vid" data-ask="{l["ask"]}" data-go="{l["go"]}" data-secs="{l["secs"]}" controls playsinline preload="metadata" poster="media/{n}.jpg" width="720" height="1280"><source src="media/{n}.mp4" type="video/mp4"><track kind="captions" src="media/{n}.vtt" srclang="en" label="English"></video>
    <div id="ask" hidden role="group" aria-labelledby="asked"><p id="asked">{e(l["question"])}</p>{buttons}<button value="skipped">Show me</button></div>
    <div id="then" hidden><a class="btn" href="#lab">Try it yourself</a><a class="btn go" href="{after["id"] + ".html#play" if after else "./"}">{"Next: " + e(after["title"]) if after else "All videos"}</a><button id="replay">Watch again</button></div></div>
</div></header>

<main>
{read(P / f"{n}.html")}
<section class="band end" id="result"><div class="wrap two">
  <div><h2>Your result</h2><p class="big" id="score"></p><p id="scoreNote"></p>
    <div class="row">{f'<a class="btn go" href="{after["id"]}.html">Next: {e(after["title"])}</a>' if after else ""}<button id="again">Clear answers and retry</button></div></div>
  <div><fieldset><legend>What do you want for the next topic?</legend>
      <label><input type="radio" name="vote" value="a video in English" id="vEn"> A video like this, in English</label>
      <label><input type="radio" name="vote" value="a video in Hinglish" id="vHi"> A video like this, in Hinglish</label>
      <label><input type="radio" name="vote" value="a full lecture" id="vLec"> A full lecture</label></fieldset>
    <p>Send your result to whoever shared this page. It contains no name.</p><p id="msg"></p>
    <div class="row"><button id="copy">Copy result</button><a class="btn" id="wa" href="https://wa.me/" rel="noopener">Send on WhatsApp</a></div><p id="copied" role="status"></p></div>
</div></section>
</main>""", [f"questions-{n}.js", *l["scripts"], "lesson.js", f"{n}.js"], f' data-lesson="{n}" data-title="{t}"', f"{n}.jpg")
card = lambda l: f'  <li><a href="{l["id"]}.html#play" data-id="{l["id"]}"><span class="pic"><img src="media/{l["id"]}.jpg" alt="" width="720" height="1280"><i class="play"></i><i class="seen"></i></span><b>{f'{place[l["id"]][0]}. ' if place[l["id"]][1] > 1 else ""}{e(l["title"])}</b><span>{l["secs"]} seconds</span></a></li>'
what = {"Physics": "Physics"}.get(" ".join(subjects), "JEE"); part = lambda g: f'<section class="band"><div class="wrap"><h2>{e(g[0]["subject"])}: {e(g[0]["chapter"])}</h2><ol class="cards">' + "\n" + "\n".join(map(card, g)) + "\n</ol></div></section>"
page("index", "Seedha JEE", f"Home page of Seedha JEE, short 3D video lessons for JEE {', '.join(s.lower() for s in subjects)} where almost every spoken word has its own picture. Lists the lessons by chapter with length and progress. Bold yellow page.", f"JEE {', '.join(s.lower() for s in subjects)} in short 3D videos. No login, no intro speech.", f"""<header class="band hero home"><div class="wrap"><p class="brand">Seedha JEE</p><h1>{what} you watch, not read</h1></div></header>
<main>{chr(10).join(map(part, groups))}
<section class="band end" id="mine" hidden><div class="wrap"><h2>So far</h2><p id="msg"></p><p>Send it to whoever shared this page. It contains no name.</p><div class="row"><a class="btn go" id="wa" href="https://wa.me/" rel="noopener">Send on WhatsApp</a><button id="copy">Copy</button></div><p id="copied" role="status"></p></div></section></main>""", ["home.js"])
print("pages:", ", ".join(["index", *(l["id"] for l in L)]))
