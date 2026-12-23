"""The learning map: every lesson of JEE Main and Advanced, what it needs, and the order to teach in.
py map/map.py check          every need exists and comes earlier, every syllabus topic has a lesson, nothing is there for no reason
py map/map.py next [N]       the lessons to make next: first what the live videos need, then on along the path
py map/map.py show LESSON    one lesson: its idea, what it needs, what needs it
py map/map.py words LESSON   words in that lesson's script that the map teaches somewhere it does not build on"""
import json, re, sys
from pathlib import Path
P = Path(__file__).resolve().parent; ROOT = P.parent; read = lambda f: f.read_text(encoding="utf-8"); SUBJECTS = ("Maths", "Physics", "Chemistry"); PARTS = ("Start from zero", "Class 11", "Class 12", "Only in JEE Advanced")
rows = lambda f: [l.strip() for l in read(P / f).splitlines() if l.strip() and not l.startswith("#")]

def load():
    chapters, lessons, bad = {}, {}, []
    for f in ("maths.txt", "physics.txt", "chemistry.txt"):
        for l in rows(f):
            if l.startswith("["):
                cid, rest = l[1:].split("]", 1); subject, title, part = (x.strip() for x in rest.split("|")); ch = {"id": cid, "subject": subject, "title": title, "part": int(part), "lessons": []}
                if cid in chapters: bad.append(f"chapter {cid} is there twice")
                chapters[cid] = ch; continue
            p = [x.strip() for x in l.split("|")]
            if len(p) != 5: bad.append(f"{f}: not five parts: {l[:70]}"); continue
            i, title, needs, idea, words = p
            if i in lessons: bad.append(f"lesson {i} is there twice")
            lessons[i] = {"id": i, "title": title, "needs": [] if needs == "-" else needs.split(), "idea": idea, "words": [] if words == "-" else [w.strip().lower() for w in words.split(",")], "chapter": ch["id"], "subject": ch["subject"], "part": ch["part"]}; ch["lessons"].append(i)
    order = rows("order.txt"); bad += [f"order.txt has no chapter {c}" for c in chapters if c not in order] + [f"order.txt: unknown chapter {c}" for c in order if c not in chapters] + [f"order.txt has {c} twice" for c in set(order) if order.count(c) > 1]
    order = [c for c in dict.fromkeys(order) if c in chapters]; path = [i for c in order for i in chapters[c]["lessons"]]; place = {i: k for k, i in enumerate(path)}
    for i in path: lessons[i]["place"] = place[i]
    before = {}  # everything a lesson builds on, directly or not
    for i in path: before[i] = set().union(*({n} | before.get(n, set()) for n in lessons[i]["needs"])) if lessons[i]["needs"] else set()
    return chapters, lessons, order, path, before, bad

def live(lessons):
    """Lesson => the video that teaches it, for every lesson that has one."""
    times = json.loads(read(ROOT / "media/times.json")); out = {i: i for i in lessons if i in times and (ROOT / f"media/{i}.mp4").exists()}
    return out | {i: f for i, f in (l.split() for l in rows("films.txt")) if f in out}

def advanced_only(lessons, before):
    main = {i for t in topics() if t["exam"] == "Main" for i in t["lessons"]}; return set(lessons) - main - set().union(*(before[i] for i in main))

def for_page():
    """What the map page needs: every chapter with its row, the chapters it needs and its lessons."""
    chapters, lessons, order, path, before, bad = load(); film, adv = live(lessons), advanced_only(lessons, before); needs = {c: list(dict.fromkeys(lessons[n]["chapter"] for i in chapters[c]["lessons"] for n in lessons[i]["needs"] if lessons[n]["chapter"] != c)) for c in order}
    up = {}
    for c in order: up[c] = set().union(*({n} | up[n] for n in needs[c])) if needs[c] else set()
    arrows = {c: [n for n in needs[c] if not any(n in up[m] for m in needs[c] if m != n)] for c in order}  # only the arrows that say something new
    row, lane, r, heads = {}, {}, 1, []
    for part in range(len(PARTS)):
        heads.append(r); start = r + 1; lane = {}
        for c in (c for c in order if chapters[c]["part"] == part): s = chapters[c]["subject"]; row[c] = max([start, lane.get(s, 0) + 1] + [row[n] + 1 for n in arrows[c]]); lane[s] = row[c]; r = max(r, row[c])
        r += 1
    return {"parts": [[p, h] for p, h in zip(PARTS, heads)], "next": coming(lessons, path, before)[0][0], "chapters": [{"id": c, "s": SUBJECTS.index(chapters[c]["subject"]), "t": chapters[c]["title"], "r": row[c], "n": arrows[c], "l": [{"i": i, "t": lessons[i]["title"], "d": lessons[i]["idea"], "n": lessons[i]["needs"], "f": film.get(i, 0), "a": int(i in adv)} for i in chapters[c]["lessons"]]} for c in order]}

def topics():
    """The official lists, one topic a line: text => lessons. A line in brackets is a unit's name."""
    out, unit = [], ""
    for f, exam in (("syllabus-main.txt", "Main"), ("syllabus-advanced.txt", "Advanced")):
        if not (P / f).exists(): continue
        for l in rows(f):
            if l.startswith("["): unit = l.strip("[]"); continue
            text, _, ids = l.partition("=>"); out.append({"exam": exam, "unit": unit, "text": text.strip(), "lessons": ids.split()})
    return out

def spoken(word, text): return re.search(rf"(?<![a-z-]){re.escape(word)}(?:s|es)?(?![a-z-])", text) is not None

def unknown_words(i, text, chapters, lessons, before):
    """Words in this text that belong to a lesson this one does not build on."""
    text = text.lower(); out = []
    for j, l in lessons.items():
        if j == i or j in before[i] or not (l["subject"] == lessons[i]["subject"] or l["part"] == 0): continue
        out += [(w, j) for w in l["words"] if spoken(w, text) and not any(w in v for v in lessons[i]["words"]) and not any(w in v for k in before[i] for v in lessons[k]["words"])]
    return out

def check():
    chapters, lessons, order, path, before, bad = load(); note = []; T = topics()
    for i in lessons:
        for n in lessons[i]["needs"]:
            if n not in lessons: bad.append(f"{i} needs {n}, which does not exist")
            elif i in path and n in path and lessons[n]["place"] >= lessons[i]["place"]: bad.append(f"{i} [{lessons[i]['chapter']}] needs {n} [{lessons[n]['chapter']}], which comes later")
        if not lessons[i]["needs"] and lessons[i]["part"] > 0 and i != "set": bad.append(f"{i} needs nothing but is not in the first part")
    for a, b in (l.split() for l in rows("pairs.txt")):
        if a not in lessons or b not in lessons: bad.append(f"pairs: {a if a not in lessons else b} does not exist")
        elif a not in before.get(b, ()): bad.append(f"pairs: {b} should build on {a}")
    if T:
        used = {i for t in T for i in t["lessons"]}; needed = set().union(*before.values()); main = {i for t in T if t["exam"] == "Main" for i in t["lessons"]}; main |= set().union(*(before.get(i, set()) for i in main))
        bad += [f"{t['exam']}, {t['unit']}: no lesson for: {t['text']}" for t in T if not t["lessons"]] + [f"{t['exam']}, {t['unit']}: unknown lesson {i}" for t in T for i in t["lessons"] if i not in lessons]
        bad += [f"{i} is on no list and nothing needs it" for i in path if i not in used and i not in needed] + [f"{i} is taught as Advanced only, but Main needs it" for i in path if i in main and lessons[i]["part"] == 3]
    ignore = {tuple(l.split(" ", 1)) for l in rows("words-ok.txt")} if (P / "words-ok.txt").exists() else set()
    bad += [f"{i} says '{w}', taught in {j}, but does not build on it" for i in path for w, j in unknown_words(i, lessons[i]["title"] + ". " + lessons[i]["idea"], chapters, lessons, before) if (i, w) not in ignore]
    site = [l["id"] for l in json.loads(read(ROOT / "pages/lessons.json"))]; site_ch = {l["id"]: (l["subject"], l["chapter"]) for l in json.loads(read(ROOT / "pages/lessons.json"))}
    for i in site:
        if i not in lessons: bad.append(f"the site has {i}, the map does not")
        elif site_ch[i] != (lessons[i]["subject"], chapters[lessons[i]["chapter"]]["title"]): bad.append(f"{i}: the site says {site_ch[i]}, the map says {lessons[i]['subject'], chapters[lessons[i]['chapter']]['title']}")
    for s in SUBJECTS:
        mine = [i for i in site if i in lessons and lessons[i]["subject"] == s]
        if mine != sorted(mine, key=lambda i: lessons[i]["place"]): bad.append(f"{s}: the site's order is not the map's order: {mine}")
    return chapters, lessons, order, path, before, bad

def coming(lessons, path, before):
    """First the gaps under a live video in its own chapter, then everything else the live videos build on, then the rest of the path."""
    made = set(live(lessons)); holes = set().union(*(before[i] for i in made)) - made if made else set()
    chapter = lambda i: lessons[i]["chapter"]; count = lambda i: sum(chapter(m) == chapter(i) for m in made); gaps = sorted((i for i in path if i in holes and any(i in before[m] and chapter(m) == chapter(i) for m in made)), key=lambda i: -count(i))
    return gaps + [i for i in path if i in holes and i not in gaps] + [i for i in path if i not in holes and i not in made], holes

if __name__ == "__main__":
    a = sys.argv[1:] or ["check"]
    if a[0] == "check":
        chapters, lessons, order, path, before, bad = check(); print("\n".join(bad)); print(f"{len(bad)} problems. {len(lessons)} lessons in {len(chapters)} chapters: " + ", ".join(f"{s} {sum(l['subject'] == s for l in lessons.values())}" for s in SUBJECTS)); sys.exit(bool(bad))
    chapters, lessons, order, path, before, bad = load(); name = lambda i: f"{i:22}{lessons[i]['title']}  [{lessons[i]['subject']}, {chapters[lessons[i]['chapter']]['title']}]"
    if a[0] == "next":
        todo, holes = coming(lessons, path, before); n = int(a[1]) if len(a) > 1 else 10; print(f"{len(holes)} lessons under the live videos are not made yet; {len(todo)} to go in all"); print("\n".join(name(i) for i in todo[:n]))
    elif a[0] == "show":
        i = a[1]; l = lessons[i]; print(name(i), "\n ", l["idea"], "\n  needs:", ", ".join(l["needs"]) or "nothing", "\n  needed by:", ", ".join(j for j in path if i in lessons[j]["needs"]) or "nothing yet")
    elif a[0] == "words":
        i = a[1]; text = re.sub(r"\[[^\]]*\]|\([^)]*\)", " ", read(ROOT / f"video/{i}/script.txt")); w = unknown_words(i, re.sub(r"\s+", " ", text), chapters, lessons, before); print("\n".join(f"'{x}' is taught in {j}, which {i} does not build on" for x, j in w) or "every known word is covered")
