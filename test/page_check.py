"""Drive the page like a phone user. Usage: py test/page_check.py URL OUTDIR [phone|desk|dark]"""
import sys, pathlib
from playwright.sync_api import sync_playwright
url, out = sys.argv[1], pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True)
    for name, w, h, dark in [("phone", 360, 740, False), ("desk", 1280, 860, False), ("dark", 400, 800, True)]:
        if len(sys.argv) > 3 and name != sys.argv[3]: continue
        c = b.new_context(viewport={"width": w, "height": h}, has_touch=name != "desk", is_mobile=name != "desk", color_scheme="dark" if dark else "light")
        g = c.new_page(); errs = []
        g.on("pageerror", lambda e: errs.append(str(e))); g.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        g.goto(url); g.wait_for_timeout(600)
        t = lambda i: g.inner_text("#" + i)
        assert g.evaluate("document.documentElement.scrollWidth") <= w, "page is too wide"
        g.screenshot(path=out / f"{name}-top.png")
        g.evaluate("vid.muted=true; vid.play()"); g.wait_for_timeout(2500)
        v = g.evaluate("({t:vid.currentTime,d:vid.duration,w:vid.videoWidth,h:vid.videoHeight})"); assert v["t"] > 1 and v["d"] > 100 and v["h"] == 1280, v
        g.evaluate("vid.pause()"); assert "watched: 0%" not in t("msg"), t("msg")
        g.evaluate("vid.currentTime=+vid.dataset.ask-1"); g.wait_for_function("!vid.seeking"); g.evaluate("vid.play()"); g.wait_for_function("vid.currentTime>+vid.dataset.ask", timeout=15000); g.wait_for_timeout(500)  # the video stops at its question and goes on after a tap
        assert g.evaluate("vid.paused && vid.currentTime-vid.dataset.ask<1") and g.is_visible("#ask"), "the video did not stop at its question"; g.screenshot(path=out / f"{name}-ask.png")
        g.click("#ask [value=right]"); g.wait_for_function("!vid.paused && !vid.seeking", timeout=15000); g.wait_for_timeout(400); assert not g.is_visible("#ask") and g.evaluate("!vid.paused && vid.currentTime-vid.dataset.ask>2.8"), "no answer after the tap"; assert "its question: right" in t("msg"), t("msg"); g.evaluate("vid.pause()")
        assert "+226" in t("net"), t("net")
        g.locator("#size").fill("11"); assert "+226" in t("net") and g.locator("#goals .done").count() == 1
        g.locator("#size").fill("8")
        g.locator("#stage").scroll_into_view_if_needed(); box = g.locator("#stage").bounding_box(); k = box["width"] / 440
        pt = lambda x, y: (box["x"] + (220 + x * 10) * k, box["y"] + (170 - y * 10) * k)
        sy = g.evaluate("scrollY"); a, z = pt(-3, 2), pt(-15, 2)
        if name == "desk":
            g.mouse.move(*a); g.mouse.down(); g.mouse.move(*z, steps=6); g.mouse.up()
        else:
            s = c.new_cdp_session(g); T = lambda ty, q: s.send("Input.dispatchTouchEvent", {"type": ty, "touchPoints": [{"x": q[0], "y": q[1]}] if q else []})
            T("touchStart", a)
            for i in range(1, 7): T("touchMove", (a[0] + (z[0] - a[0]) * i / 6, a[1]))
            T("touchEnd", None)
            assert g.evaluate("scrollY") == sy, "dragging a charge scrolled the page"
        assert "= 0 " in t("net"), t("net"); assert int(t("eP").split()[0]) > 50
        assert g.locator("#goals .done").count() == 2
        if name != "desk":  # a swipe on empty space in the picture must still scroll
            e = pt(17, -13); T("touchStart", e)
            for i in range(1, 9): T("touchMove", (e[0], e[1] - 15 * i))
            T("touchEnd", None); g.wait_for_timeout(300); assert g.evaluate("scrollY") != sy, "picture traps scrolling"
        g.click("#reset"); g.click("#addN"); g.click("#addN"); assert g.locator("#goals .done").count() == 3
        g.locator("#handles [data-i='0']").focus()
        for _ in range(14): g.keyboard.press("ArrowLeft")
        assert "-" in t("net") or "−" in t("net"), "keyboard could not move a charge out: " + t("net")
        g.click("#reset"); g.locator("#lab").screenshot(path=out / f"{name}-lab.png")
        ids = g.evaluate("Object.values(QUESTIONS).flat().map(q=>[q.id,q.o.length])")
        for qid, n in ids:      # every wrong option first, then the right one
            for o in list(range(1, n)) + [0]:
                g.click(f"#q-{qid} [data-o='{o}']"); assert len(g.inner_text(f"#q-{qid} .fb")) > 25
        assert t("score").startswith("0 of 6")
        g.locator("#solve").screenshot(path=out / f"{name}-solve.png"); g.locator("#check").screenshot(path=out / f"{name}-check.png")
        g.click("#again")
        for qid, _ in ids: g.click(f"#q-{qid} [data-o='0']")
        g.check("#vThis"); assert t("score").startswith("6 of 6"), t("score"); assert "6/6" in t("msg") and "a page to drag" in t("msg")
        g.reload(); assert t("score").startswith("6 of 6") and g.is_checked("#vThis"), "answers lost on reload"
        assert "6%2F6" in g.get_attribute("#wa", "href")
        g.locator("#tiltbox").screenshot(path=out / f"{name}-why.png"); g.locator("#result").screenshot(path=out / f"{name}-end.png")
        assert not errs, errs; print(name, "ok"); c.close()
    b.close()
