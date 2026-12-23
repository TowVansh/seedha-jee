"""Reading a script: its lines, its [cue] words, and one spelling for each word however speech-to-text writes it."""
import re
NUM = {"16": "sixteen", "60": "sixty", "36": "thirty six", "32": "thirty two", "64": "sixty four", "9": "nine", "4": "four", "3": "three", "2": "two", "8": "eight", "1": "one", "0": "zero", "+1": "plus one", "-1": "minus one", "1/8": "one eighth", "8th": "eighth", "1/2": "one half", "1/4": "one quarter", "4th": "quarter", "fourth": "quarter",
       "q1": "q one", "q2": "q two", "4q": "four q", "1/9": "one ninth", "9th": "ninth", "3rd": "third", "kilometer": "kilometre", "zeroes": "zeros", "coulombs": "coulomb's", "kay": "k", "cue": "q", "queue": "q",
       "cosine": "cos", "cause": "cos", "coz": "cos", "cosy": "cos", "kos": "cos", "koss": "cos", "costs": "cos", "naught": "nought", "not": "nought", "knot": "nought", "to": "two", "too": "two", "for": "four", "ate": "eight", "center": "centre", "gauss'": "gauss's", "gauss": "gauss's", "gausses": "gauss's", "goss's": "gauss's"}
def norm(w):
    w = re.sub(r"[^a-z0-9/+\-']", "", w.lower().replace("’", "'").replace("%", "")).strip("-"); return NUM.get(w, w).replace("-", " ").split()
def rest(line): return re.fullmatch(r"\(([\d.]+) (\w+)\)", line.strip())  # (3 think) = three quiet seconds
def plain(line): return re.sub(r"\[\w+\]", "", line)
def hold(line): return re.fullmatch(r"\(\+([\d.]+)\)", line.strip())  # (+0.5) = the line before it stays half a second longer
def lines(lesson, holds=False): return [l for l in (lesson / "script.txt").read_text(encoding="utf-8").splitlines() if l.strip() and (holds or not hold(l))]
def holds(lesson):
    """{number of a spoken line: extra quiet seconds after it}"""
    out, n = {}, -1
    for l in lines(lesson, True):
        if hold(l): out[n] = float(hold(l)[1])
        elif not rest(l): n += 1
    return out
def tokens(line):
    """[(word, cue or None)]"""
    out = []
    for w in line.split():
        m = re.match(r"\[(\w+)\](.*)", w); out += [(x, m[1] if m and i == 0 else None) for i, x in enumerate(norm(m[2] if m else w))]
    return out
