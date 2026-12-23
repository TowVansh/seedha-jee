"""Use the site like a student would. Usage: py test/page_check.py URL OUTDIR [phone|desk|dark] [PAGE]     URL ends with /; pages: home, or a lesson's name"""
import sys, math, pathlib
from playwright.sync_api import sync_playwright
url, out = sys.argv[1], pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True); only = sys.argv[3:]
# what each lesson's lab must do: the result line has to come out right
def dragged(c, g, w, name):
    """a finger or a mouse on the picture, in the picture's own units"""
    g.locator("#stage").scroll_into_view_if_needed(); g.wait_for_timeout(100); box = g.locator("#stage").bounding_box(); k = box["width"] / 440; pt = lambda x, y: (box["x"] + x * k, box["y"] + y * k)
    if name == "desk":
        def drag(a, z): g.mouse.move(*pt(*a)); g.mouse.down(); g.mouse.move(*pt(*z), steps=6); g.mouse.up()
        return drag, None
    s = c.new_cdp_session(g); T = lambda ty, q: s.send("Input.dispatchTouchEvent", {"type": ty, "touchPoints": [{"x": q[0], "y": q[1]}] if q else []})
    def drag(a, z):
        sy = g.evaluate("scrollY"); p, q = pt(*a), pt(*z); T("touchStart", p)
        for i in range(1, 7): T("touchMove", (p[0] + (q[0] - p[0]) * i / 6, p[1] + (q[1] - p[1]) * i / 6))
        T("touchEnd", None); assert g.evaluate("scrollY") == sy, "dragging a charge scrolled the page"
    def swipe(a):  # on empty space in the picture it must still scroll
        sy = g.evaluate("scrollY"); e = pt(*a); T("touchStart", e)
        for i in range(1, 9): T("touchMove", (e[0], e[1] - 15 * i))
        T("touchEnd", None); g.wait_for_timeout(300); assert g.evaluate("scrollY") != sy, "picture traps scrolling"
    return drag, swipe
def gauss(c, g, w, name, t):
    done = lambda: g.locator("#goals .done").count(); drag, swipe = dragged(c, g, w, name); assert "+226" in t("net"), t("net")
    g.locator("#size").fill("11"); assert "+226" in t("net") and done() == 1; g.locator("#size").fill("8"); drag, swipe = dragged(c, g, w, name)
    drag((190, 150), (70, 150)); assert "= 0 " in t("net"), t("net"); assert int(t("eP").split()[0]) > 50 and done() == 2
    if swipe: swipe((390, 300))
    g.click("#reset"); g.click("#addN"); g.click("#addN"); assert done() == 3; g.locator("#handles [data-i='0']").focus()
    for _ in range(14): g.keyboard.press("ArrowLeft")
    assert "−" in t("net"), "keyboard could not move a charge out: " + t("net")
    g.click("#reset"); g.locator("#tiltbox").screenshot(path=out / f"gauss-{name}-tilt.png")
def coulomb(c, g, w, name, t):
    done = lambda: g.locator("#goals .done").count(); at = lambda: g.evaluate("(()=>{const m=document.querySelector('#hT').transform.baseVal[0].matrix;return [m.e,m.f]})()"); assert "= 0" not in t("net")
    for i, (kind, far) in enumerate([("same", "8.0 cm from q, 16.0 cm from 4q"), ("opp", "12.0 cm from q, 24.0 cm from −4q"), ("nine", "7.5 cm from q, 22.5 cm from 9q")]):
        g.click(f"#kinds [data-k={kind}]"); drag, swipe = dragged(c, g, w, name); x = g.evaluate(f"Spot.spot('{kind}')"); drag(at(), (x + 3, 153)); assert t("net") == "Total push = 0" and t("far") == far, (t("net"), t("far")); assert done() == i + 1; g.locator("#lab").screenshot(path=out / f"coulomb-{name}-{kind}.png")
        drag, swipe = dragged(c, g, w, name); drag(at(), (x + 15, 150)); assert t("net") != "Total push = 0"
    if swipe: swipe((30, 30))
    g.click("#kinds [data-k=same]"); g.locator("#hT").focus()
    for k in ["ArrowDown"] * 8 + ["ArrowLeft"] * 8: g.keyboard.press(k)
    assert t("net") == "Total push = 0", "keyboard could not find the spot: " + t("net") + t("far")
def efield(c, g, w, name, t):
    done = lambda: g.locator("#goals .done").count(); tap = lambda i: g.click(f"#stage [data-i='{i}'] .halo"); assert t("net") == "Field = 0" and done() == 0
    tap(1); assert t("net") == "Field = 1 × kq/r²" and done() == 1, t("net"); tap(2); assert t("net") == "Field = √3 × kq/r²", t("net"); g.locator("#lab").screenshot(path=out / f"efield-{name}-two.png"); g.click("#reset")
    for i in (0, 2, 4): tap(i)
    assert t("net") == "Field = 0" and "3 charges" in t("far") and done() == 2; g.click("#reset"); g.locator("#stage [data-i='3']").focus(); g.keyboard.press("Enter"); g.keyboard.press("Space"); assert t("net") == "Field = 2 × kq/r²" and done() == 3, t("net")
def potential(c, g, w, name, t):
    done = lambda: g.locator("#goals .done").count(); at = lambda: g.evaluate("(()=>{const m=document.querySelector('#hT').transform.baseVal[0].matrix;return [m.e,m.f]})()"); tap = lambda i: g.click(f"#stage [data-i='{i}'] .b"); assert done() == 0 and "pushes left" in t("far"), t("far")
    drag, swipe = dragged(c, g, w, name); drag(at(), (222, 100)); assert "flat" in t("far") and "−" not in t("net") and "= 0" not in t("net") and done() == 1, (t("net"), t("far")); g.locator("#lab").screenshot(path=out / f"potential-{name}-high.png")
    tap(1); assert t("net") == "Potential = 0" and "right" in t("far") and done() == 2, (t("net"), t("far")); g.locator("#lab").screenshot(path=out / f"potential-{name}-steep.png"); tap(0); assert "−" in t("net") and "flat" in t("far") and done() == 3, (t("net"), t("far"))
    if swipe: dragged(c, g, w, name)[1]((400, 300))
    g.click("#reset"); g.locator("#hT").focus(); [g.keyboard.press("ArrowRight") for _ in range(16)]; assert "flat" in t("far"), "keyboard could not walk there"; g.locator("#stage [data-i='0']").focus(); g.keyboard.press("Enter"); assert t("net") == "Potential = 0"
def capacitor(c, g, w, name, t):
    done = lambda: g.locator("#goals .done").count(); assert t("net") == "12 V × 2 µF = 24 µC" and done() == 0, t("net"); g.click("#glass"); assert t("net") == "12 V × 6 µF = 72 µC" and done() == 1, t("net"); g.locator("#lab").screenshot(path=out / f"capacitor-{name}-on.png")
    g.click("#reset"); g.click("#battery"); g.click("#glass"); assert t("net") == "4 V × 6 µF = 24 µC" and done() == 2, t("net"); g.locator("#lab").screenshot(path=out / f"capacitor-{name}-off.png"); g.click("#glass"); g.locator("#gap").fill("2"); assert t("net") == "24 V × 1 µF = 24 µC" and done() == 3, t("net")
    g.click("#battery"); assert t("net") == "12 V × 1 µF = 12 µC", t("net")
def spot(g): return lambda: g.evaluate("(()=>{const m=document.querySelector('#hT').transform.baseVal[0].matrix;return [m.e,m.f]})()")
def sheets(c, g, w, name, t):
    done, at = lambda: g.locator("#goals .done").count(), spot(g); assert t("net") == "100 V/m at 1 m" and done() == 0, t("net")
    def go(kind, x): g.click(f"#kinds [data-k={kind}]"); drag, swipe = dragged(c, g, w, name); drag(at(), (x, 84)); return swipe
    swipe = go("point", 220); assert t("net") == "25 V/m at 2 m" and "4 times the area" in t("far"), (t("net"), t("far")); swipe and swipe((330, 250)); g.locator("#lab").screenshot(path=out / f"sheets-{name}-point.png")
    go("wire", 221); assert t("net") == "50 V/m at 2 m" and done() == 1, t("net"); g.locator("#lab").screenshot(path=out / f"sheets-{name}-wire.png"); go("sheet", 400); assert t("net") == "100 V/m at 4 m" and done() == 2, t("net"); g.locator("#lab").screenshot(path=out / f"sheets-{name}-sheet.png")
    go("shell", 100); assert t("net") == "0 V/m at 0.25 m" and done() == 3, t("net"); g.locator("#hT").focus(); [g.keyboard.press("ArrowRight") for _ in range(3)]; assert t("net") == "100 V/m at 1 m", t("net"); [g.keyboard.press("ArrowRight") for _ in range(4)]; assert t("net") == "25 V/m at 2 m", t("net")
def dipole(c, g, w, name, t):
    done, at = lambda: g.locator("#goals .done").count(), spot(g); assert t("net") == "Twist = ½ pE" and done() == 0, t("net"); drag, swipe = dragged(c, g, w, name); drag(at(), (221, 22)); assert t("net") == "Twist = pE" and t("far") == "Energy = 0" and done() == 1, (t("net"), t("far"))
    drag(at(), (120, 93)); assert t("net") == "Twist = 0" and t("far") == "Energy = pE" and "2pE" in t("cost") and done() == 2, (t("net"), t("far"), t("cost")); g.click("#go"); assert "stays" in t("cost") and t("net") == "Twist = 0"; drag, swipe = dragged(c, g, w, name)
    drag(at(), (256, 30)); assert "60°" in t("cost") and "½ pE" in t("cost") and done() == 3, t("cost"); g.locator("#lab").screenshot(path=out / f"dipole-{name}-sixty.png"); swipe and swipe((60, 215))
    g.click("#go"); g.wait_for_function("Turn.angle()===0", timeout=20000); assert t("far") == "Energy = −pE" and t("net") == "Twist = 0", (t("far"), t("net")); g.locator("#hT").focus(); g.keyboard.press("ArrowLeft"); g.keyboard.press("ArrowLeft"); assert t("net") == "Twist = ½ pE", t("net")
def conductor(c, g, w, name, t):
    done, at = lambda: g.locator("#goals .done").count(), spot(g); assert t("net") == "7.2 µC and 4.8 µC" and done() == 0, t("net")
    for i, (r, net, far) in enumerate([(1, "9 µC and 3 µC", "3 times"), (1.5, "8 µC and 4 µC", "2 times"), (3, "6 µC and 6 µC", "same field")]):
        drag, swipe = dragged(c, g, w, name); drag(at(), (322 + r * 20.5, 128 + r * 20.5)); assert t("net") == net and far in t("far") and done() == i + 1, (t("net"), t("far")); g.locator("#lab").screenshot(path=out / f"conductor-{name}-{r}.png")
    swipe and swipe((215, 310)); g.click("#reset"); g.locator("#hT").focus(); g.keyboard.press("ArrowLeft"); assert t("net") == "8 µC and 4 µC", t("net")
def combo(c, g, w, name, t):
    done = lambda: g.locator("#goals .done").count(); assert t("net") == "Together: 7 µF" and "24 µC and 60 µC" in t("far") and done() == 0, (t("net"), t("far")); g.locator("#a").fill("3"); g.locator("#b").fill("6"); assert t("net") == "Together: 9 µF" and done() == 0
    g.click("#kinds [data-k=ser]"); assert t("net") == "Together: 2 µF" and "24 µC in both" in t("far") and done() == 2, (t("net"), t("far")); g.locator("#lab").screenshot(path=out / f"combo-{name}-series.png"); g.locator("#a").fill("2"); assert t("net") == "Together: 1.5 µF"
    g.click("#kinds [data-k=par]"); assert done() == 3 and "24 µC and 72 µC" in t("far"), t("far"); g.locator("#a").fill("6"); assert t("net") == "Together: 12 µF"; g.locator("#lab").screenshot(path=out / f"combo-{name}-wide.png"); g.locator("#a").fill("1")
def complex(c, g, w, name, t):
    done, at = lambda: g.locator("#goals .done").count(), spot(g); assert t("net") == "w: size 1 at 45°" and "size 1 at 90°" in t("far") and done() == 0, (t("net"), t("far")); on = lambda r, d: (220 + 100 * r * math.cos(math.radians(d)), 165 - 100 * r * math.sin(math.radians(d)))
    for i, (r, d, net, far) in enumerate([(1, 90, "w: size 1 at 90°", "w² is size 1 at 180°"), (1, 240, "w: size 1 at 240°", "w³ is back at 1"), (.8, 30, "w: size 0.8 at 30°", "size 0.64 at 60°")]):
        drag, swipe = dragged(c, g, w, name); drag(at(), on(r, d)); assert t("net") == net and far in t("far") and done() == i + 1, (t("net"), t("far"), done()); g.locator("#lab").screenshot(path=out / f"complex-{name}-{d}.png")
    swipe and swipe((40, 300)); g.click("#reset"); g.locator("#hT").focus(); [g.keyboard.press("ArrowLeft") for _ in range(3)]; g.keyboard.press("ArrowUp"); assert t("net") == "w: size 1.1 at 90°", t("net")
def shapes(c, g, w, name, t):
    done, press = lambda: g.locator("#goals .done").count(), lambda k: g.click(f"[data-n='{k}']"); assert t("net") == "Tetrahedron" and "CH₄, 109.5°" in t("far") and done() == 0, (t("net"), t("far")); shot = lambda s: g.locator("#lab").screenshot(path=out / f"shapes-{name}-{s}.png"); seen = set(); bond = lambda lone: g.evaluate("l=>{const P=Build.places().slice(l),o=[];P.forEach((a,i)=>P.slice(i+1).forEach(b=>o.push(Math.acos(Math.max(-1,Math.min(1,a[0]*b[0]+a[1]*b[1]+a[2]*b[2])))*180/Math.PI)));return +Math.min(...o).toFixed(1)}", lone); assert bond(0) == 109.5
    press("b-"); assert t("net") == "Flat triangle" and bond(0) == 120; press("l+"); assert t("net") == "Pyramid" and "trigonal pyramidal" in t("far") and done() == 1 and bond(1) == 107, t("net"); shot("pyramid"); press("b+"); assert t("net") == "See-saw"; press("l+"); assert t("net") == "Flat square" and done() == 2 and bond(2) == 90, t("net"); shot("square"); g.click("#hide"); shot("hidden"); g.click("#hide")
    press("l+"); assert t("net") == "Straight line" and "XeF₂" in t("far") and done() == 3 and bond(3) == 180, t("net"); shot("line"); before = g.evaluate("Build.turned()"); drag, swipe = dragged(c, g, w, name); drag((120, 165), (260, 165)); assert abs(g.evaluate("Build.turned()")[0] - before[0]) > .5, "sideways does not turn it"; swipe and swipe((220, 300))
    press("l-"); assert t("net") == "Bent" and bond(2) == 104.5, bond(2)
    for k in ["l-", "l-", "b+", "b+", "b+", "b+", "l+", "b-", "b-", "b-", "l+"]: press(k); seen.add(t("net"))
    assert {"Octahedron", "Square pyramid", "Bent"} <= seen and g.locator("[data-n]:disabled").count() == 1, seen
def lesson(c, g, w, name, page, errs):
    g.goto(f"{url}{page}.html"); g.wait_for_timeout(500); t = lambda i: g.inner_text("#" + i)
    assert g.evaluate("document.documentElement.scrollWidth") <= w, "page is too wide"; g.screenshot(path=out / f"{page}-{name}-top.png")
    g.evaluate("vid.muted=true; vid.play()"); g.wait_for_timeout(2500); v = g.evaluate("({t:vid.currentTime,d:vid.duration,h:vid.videoHeight,w:vid.videoWidth,s:+vid.dataset.secs})"); assert v["t"] > 1 and abs(v["d"] - v["s"]) < 1.5 and v["h"] == 1280 and v["w"] == 720, v
    g.evaluate("vid.pause()"); g.wait_for_timeout(200); assert "watched: 0%" not in t("msg") and "got to 0:0" in t("msg"), t("msg")
    g.evaluate("vid.currentTime=+vid.dataset.ask-1"); g.wait_for_function("!vid.seeking"); g.evaluate("vid.play()"); g.wait_for_function("vid.currentTime>+vid.dataset.ask", timeout=15000); g.wait_for_timeout(500)  # the video stops at its question and goes on after a tap
    assert g.evaluate("vid.paused && vid.currentTime-vid.dataset.ask<1") and g.is_visible("#ask") and "?" in t("asked"), "the video did not stop at its question"; g.screenshot(path=out / f"{page}-{name}-ask.png")
    g.click("#ask [value=right]"); g.wait_for_function("!vid.paused && !vid.seeking", timeout=15000); g.wait_for_timeout(400); assert not g.is_visible("#ask") and g.evaluate("!vid.paused && vid.currentTime>=+vid.dataset.go"), "no answer after the tap"; assert "its question: right" in t("msg"), t("msg"); g.evaluate("vid.pause()")
    g.evaluate("vid.currentTime=vid.duration-.6"); g.wait_for_function("!vid.seeking"); g.evaluate("vid.play()"); g.wait_for_function("vid.ended", timeout=15000); g.wait_for_timeout(1300); assert g.is_visible("#then") and not g.is_visible("#ask"), "nothing to tap at the end"; g.locator(".screen").screenshot(path=out / f"{page}-{name}-then.png"); g.click("#replay"); g.wait_for_function("!vid.paused&&vid.currentTime<5", timeout=15000); assert not g.is_visible("#then"); g.evaluate("vid.pause()")
    globals()[page](c, g, w, name, t); g.locator("#lab").screenshot(path=out / f"{page}-{name}-lab.png")
    ids = g.evaluate("Object.values(QUESTIONS).flat().map(q=>[q.id,q.o.length])"); core = g.evaluate("(QUESTIONS.steps||[]).length+QUESTIONS.quiz.length")
    for qid, n in ids:      # every wrong option first, then the right one
        for o in list(range(1, n)) + [0]: g.click(f"#q-{qid} [data-o='{o}']"); assert len(g.inner_text(f"#q-{qid} .fb")) > 25
    assert t("score").startswith(f"0 of {core}"); g.locator("#check").screenshot(path=out / f"{page}-{name}-check.png")
    if page == "gauss": g.locator("#solve").screenshot(path=out / f"{page}-{name}-solve.png")
    g.click("#again")
    for qid, _ in ids: g.click(f"#q-{qid} [data-o='0']")
    g.check("#vHi"); assert t("score").startswith(f"{core} of {core}"), t("score"); assert f"{core}/{core}" in t("msg") and "Next topic: a video in Hinglish" in t("msg")
    g.reload(); assert t("score").startswith(f"{core} of {core}") and g.is_checked("#vHi"), "answers lost on reload"; assert f"{core}%2F{core}" in g.get_attribute("#wa", "href"); g.locator("#result").screenshot(path=out / f"{page}-{name}-end.png")
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True)
    for name, w, h, dark in [("phone", 360, 740, False), ("desk", 1280, 860, False), ("dark", 400, 800, True)]:
        if only and name != only[0]: continue
        c = b.new_context(viewport={"width": w, "height": h}, has_touch=name != "desk", is_mobile=name != "desk", color_scheme="dark" if dark else "light"); g = c.new_page(); errs = []
        g.on("pageerror", lambda e: errs.append(str(e))); g.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        g.goto(url); pages = g.evaluate("[...document.querySelectorAll('.cards a')].map(a=>a.dataset.id)")
        for page in pages:
            if only[1:] and page != only[1]: continue
            lesson(c, g, w, name, page, errs); assert not errs, errs; print(name, page, "ok", flush=True)
        if not only[1:] or only[1] == "home":
            g.goto(url); g.wait_for_timeout(600); assert g.evaluate("document.documentElement.scrollWidth") <= w, "page is too wide"; assert g.evaluate("[...document.images].every(i=>i.complete&&i.naturalWidth)"), "a poster is missing"; g.screenshot(path=out / f"home-{name}.png", full_page=True)
            g.evaluate("localStorage.clear()"); g.goto(url); assert not g.is_visible("#mine"), "results shown before anything was watched"; ids = g.evaluate("[...document.querySelectorAll('.cards a')].map(a=>a.dataset.id)")
            g.evaluate("([a,b])=>{localStorage.setItem(`seedha-${a}-1`,JSON.stringify({seen:1,at:90,marks:[4,6,6],vote:'a video in Hinglish',days:['2026-01-01','2026-01-03']}));localStorage.setItem(`seedha-${b}-1`,JSON.stringify({seen:.45,at:52,marks:[0,0,5],days:['2026-01-03','2026-01-04']}))}", ids[:2]); g.goto(url); m = g.inner_text("#msg"); assert "watched it all, 4 right first try of 6 answered" in m and "watched 45%, got to 0:52, no questions yet" in m and "Next topic: a video in Hinglish" in m and "Used on 3 different days" in m and len(m.splitlines()) == 5, m; assert "got%20to%200%3A52" in g.get_attribute("#wa", "href"); g.locator("#mine").screenshot(path=out / f"home-{name}-mine.png"); g.evaluate("localStorage.clear()")
            for i in range(g.locator(".cards a").count()): g.goto(url); g.locator(".cards a").nth(i).click(); g.wait_for_selector("#vid"); g.wait_for_function("!vid.paused&&vid.currentTime>.3", timeout=15000); assert "#" not in g.url, g.url
            assert not errs, errs; print(name, "home ok", flush=True)
        c.close()
    b.close()
