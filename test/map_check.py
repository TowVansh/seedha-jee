"""Open the map and every chapter in it like a student would. Usage: py test/map_check.py URL OUTDIR [phone|small|desk]     URL ends with /
Checks: nothing sticks out sideways, no text is cut, no boxes overlap, no arrow runs behind a box, every arrow points down, the search finds a lesson, a made lesson leads to its video."""
import sys, pathlib
from playwright.sync_api import sync_playwright
url, out = sys.argv[1], pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True); only = sys.argv[3:]
LOOK = """([hostQ, boxQ]) => { const host = document.querySelector(hostQ), o = host.getBoundingClientRect(), bad = [], B = [...host.querySelectorAll(boxQ)].map(e => { const b = e.getBoundingClientRect(); if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) bad.push('cut text: ' + e.textContent); if (b.height < 40) bad.push('small to tap: ' + e.textContent); return { t: e.id.slice(2), x: b.left - o.left, y: b.top - o.top, r: b.right - o.left, d: b.bottom - o.top }; });
  B.forEach((a, i) => B.slice(i + 1).forEach(b => { if (a.x < b.r - 1 && b.x < a.r - 1 && a.y < b.d - 1 && b.y < a.d - 1) bad.push('overlap: ' + a.t + ' ' + b.t); }));
  const G = [...host.querySelectorAll(':scope > .lines g')].filter(g => getComputedStyle(g).display !== 'none'); for (const g of G) { const p = g.querySelector('path'), n = p.getTotalLength(), [from, to] = g.dataset.k.split(' '), hit = new Set(); for (let s = 0; s <= n; s += 3) { const q = p.getPointAtLength(s); for (const b of B) if (q.x > b.x + 2 && q.x < b.r - 2 && q.y > b.y + 2 && q.y < b.d - 2) hit.add(b.t); } hit.delete(from); for (const h of hit) bad.push(`arrow ${from} -> ${to} runs behind ${h}`); if (p.getPointAtLength(n).y <= p.getPointAtLength(0).y) bad.push(`arrow ${from} -> ${to} points up`); }
  for (const e of host.querySelectorAll(boxQ)) { const t = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n; while (n = t.nextNode()) for (const m of n.data.matchAll(/[^\\s\\-\\u00AD]+/g)) { const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); if (new Set([...r.getClientRects()].filter(b => b.width > 7).map(b => Math.round(b.top))).size > 1) bad.push('word broken: ' + m[0]); } }
  return { bad, boxes: B.length, arrows: G.length }; }"""
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True); wrong = 0
    for name, w, h, dark in (("phone", 390, 844, False), ("small", 360, 640, True), ("desk", 1280, 860, False)):
        if only and name not in only: continue
        c = b.new_context(viewport={"width": w, "height": h}, color_scheme="dark" if dark else "light", has_touch=w < 700, is_mobile=w < 700, device_scale_factor=2 if w < 700 else 1); g = c.new_page(); g.set_default_timeout(5000); errs = []; g.on("pageerror", lambda e: errs.append(str(e))); g.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        g.goto(url + "map.html"); g.evaluate("document.fonts.ready"); g.wait_for_timeout(400); r = g.evaluate(LOOK, ["#map", ".ch"]); bad = r["bad"]; boxes, arrows = r["boxes"], r["arrows"]; g.screenshot(path=out / f"map_{name}.png", full_page=name == "desk")
        if g.evaluate("document.documentElement.scrollWidth > innerWidth"): bad.append("the page scrolls sideways")
        if g.evaluate("document.querySelector('.lanes').getBoundingClientRect().bottom > document.querySelector('.part').getBoundingClientRect().top + 1"): bad.append("the lane names cover the first heading")
        for ch in g.evaluate("MAP.chapters.map(c => c.id)"):
            g.evaluate("id => document.getElementById('c-' + id).click()", ch); g.wait_for_timeout(30); r = g.evaluate(LOOK, [".flow", ".les"]); bad += [f"{ch}: {x}" for x in r["bad"]]; boxes += r["boxes"]; arrows += r["arrows"]
            if g.evaluate("document.querySelector('#box').scrollWidth > document.querySelector('#box').clientWidth"): bad.append(f"{ch}: scrolls sideways")
            g.locator("#shut").click()
        tap = (lambda q: g.locator(q).tap()) if w < 700 else (lambda q: g.locator(q).click()); tap("#c-electrostatics"); g.wait_for_timeout(100); high = g.evaluate("document.querySelector('#one').offsetHeight / document.querySelector('#box').clientHeight")
        if high > .45: bad.append(f"the panel covers {high:.0%} of the chapter")
        tap("#shut"); g.mouse.move(2, 2); g.wait_for_timeout(100)
        if g.evaluate("document.querySelector('#map').classList.contains('lit')"): bad.append("the map stays faded after a chapter is closed")
        g.evaluate("scrollTo(0, 2600)"); g.wait_for_timeout(100); top = g.evaluate("[...document.querySelectorAll('.lane')].map(e => Math.round(e.getBoundingClientRect().top))")
        if any(t < 0 or t > 4 for t in top): bad.append(f"the lane names do not stay on top: {top}")
        g.locator("#find").fill("electric flux"); g.locator("#found button").first.click(); g.wait_for_timeout(150); one = g.locator("#one").inner_text(); link = g.locator("#one a").get_attribute("href"); g.screenshot(path=out / f"map_{name}_flux.png")
        if "Electric Flux" not in one or link != "gauss.html#play": bad.append(f"search for flux gave {one!r} {link}")
        g.keyboard.press("Escape"); g.wait_for_timeout(100)
        if g.evaluate("document.querySelector('#box').open"): bad.append("Escape does not close the chapter")
        bad += errs; wrong += len(bad); print(f"{name}: {boxes} boxes, {arrows} arrows, {len(bad)} problems"); [print("  ", x) for x in bad[:25]]; c.close()
    b.close()
sys.exit(bool(wrong))
