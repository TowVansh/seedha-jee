"""Quiet sound effects under the voice, each placed on the word it belongs to. All of them are made here from sine waves and noise.
Usage: sound.py LESSON_DIR BUILD_DIR FFMPEG     reads LESSON_DIR/sounds.json and BUILD_DIR/voice.wav + cues.js, writes BUILD_DIR/mix.wav"""
import json, os, re, subprocess, sys
from pathlib import Path
import numpy as np
SR = 48000; HIDE = {"creationflags": 0x08000000} if os.name == "nt" else {}; rng = np.random.default_rng(5)
def T(d): return np.arange(int(d * SR)) / SR
def env(t, a, d): return np.minimum(1, t / a) * np.exp(-np.maximum(0, t - a) / d)
def tone(f, t): return np.sin(2 * np.pi * np.cumsum(np.broadcast_to(f, t.shape)) / SR)
def band(x, lo, hi):
    """noise between two pitches, soft edges"""
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(F * np.exp(-(np.maximum(0, lo - f) / (lo * .35)) ** 2 - (np.maximum(0, f - hi) / (hi * .35)) ** 2), len(x))
def sweep(d, a, b, up=.5):
    """moving air: noise whose pitch glides from a to b; up = where it is loudest"""
    t = T(d); n = rng.standard_normal(len(t)); k = np.linspace(0, 1, 9); parts = [band(n, f * .7, f * 1.4) for f in a * (b / a) ** k]; pos = t / d * 8; out = sum(p * np.clip(1 - np.abs(pos - i), 0, 1) for i, p in enumerate(parts)); e = np.where(t < up * d, t / (up * d), (d - t) / ((1 - up) * d)); out *= np.sin(np.pi / 2 * e) ** 2; return out / np.abs(out).max()
def pop(f=420, d=.12): t = T(d); return tone(f * (1 + 1.1 * np.exp(-t / .02)), t) * env(t, .003, .03)
def tick(f=1700): t = T(.05); return (tone(f, t) + .4 * tone(f * 2.7, t)) * env(t, .001, .008)
def knock(f=260): t = T(.16); return (tone(f, t) + .6 * tone(f * 2.31, t) * np.exp(-t / .02)) * env(t, .002, .035)
def thud(f=95): t = T(.35); return tone(f * (1 + .9 * np.exp(-t / .03)), t) * env(t, .004, .08)
def ding(f=880, d=.9): t = T(d); return sum(a * tone(f * m, t) * np.exp(-t / (d * q)) for m, a, q in ((1, 1, .3), (2.004, .35, .2), (3.01, .16, .1))) * np.minimum(1, t / .004)
def run(n, d, f0=700, f1=1500, one=tick):
    out = np.zeros(int((d + .2) * SR))
    for i in range(n): s = one(f0 * (f1 / f0) ** (i / max(1, n - 1))); a = int(d * i / max(1, n - 1) * SR); out[a:a + len(s)] += s[:len(out) - a]
    return out
def squish(d=.3): t = T(d); return (tone(170 + 90 * np.sin(2 * np.pi * 9 * t) * np.exp(-t / .12), t) * .7 + band(rng.standard_normal(len(t)), 250, 900) * 6) * env(t, .02, d / 3.2)
def sparkle(notes=(1047, 1319, 1568, 2093, 2637), gap=.07):
    out = np.zeros(int((gap * len(notes) + 1) * SR))
    for i, f in enumerate(notes): s = ding(f, .9) * (.9 - .08 * i); a = int(i * gap * SR); out[a:a + len(s)] += s[:len(out) - a]
    return out
def swell(d=.9): t = T(d); e = np.sin(np.pi * t / d) ** 2; return (tone(220, t) + .7 * tone(330, t) + .4 * tone(466, t)) * e
def join(*xs): out = np.zeros(max(len(x) for x in xs)); [out.__iadd__(np.pad(x, (0, len(out) - len(x)))) for x in xs]; return out
def thunder(): t = T(1.9); n = lambda: rng.standard_normal(len(t)); return 30 * band(n(), 60, 320) * env(t, .02, .5) * (1 + .5 * np.sin(2 * np.pi * 7 * t)) + 2 * band(n(), 900, 6000) * env(t, .002, .05)
def pour(d=1.): t = T(d); return band(rng.standard_normal(len(t)), 320, 1500) * (.6 + .4 * np.sin(2 * np.pi * 11 * t + 2 * np.sin(2 * np.pi * 3 * t))) * np.sin(np.pi * np.minimum(1, t / d)) ** .7 * 3 + sum(np.roll(tone(620 * k * (1 + .8 * np.minimum(1, t / .05)), t) * env(t, .004, .03), int(a * SR)) * .5 for a, k in ((.12, 1), (.3, 1.3), (.45, .9), (.62, 1.5)))
MAKE = {"thunder": thunder, "pour": pour, "pop": pop, "pop2": lambda: pop(560), "tick": tick, "knock": knock, "knock2": lambda: knock(330), "knock3": lambda: knock(410), "thud": thud, "ding": ding, "low": lambda: ding(523, .8), "lock": lambda: join(tick(2300), np.concatenate([np.zeros(int(.07 * SR)), knock(620)])), "swell": swell, "sparkle": sparkle, "squish": squish,
        "poke": lambda: squish(.2), "air": lambda: sweep(.5, 500, 1800), "soft": lambda: sweep(.6, 350, 900) * .6, "rise": lambda: sweep(.7, 300, 2600, .8), "fall": lambda: sweep(.45, 2400, 400, .3), "suck": lambda: sweep(.6, 2600, 300, .85), "cut": lambda: sweep(.3, 2500, 6500, .4), "burst": lambda: join(sweep(.4, 1500, 500, .12), thud(120) * .8), "drop": lambda: (lambda t: tone(900 * np.exp(-t / .16) + 160, t) * env(t, .01, .12))(T(.35)), "zap": lambda: (lambda t: tone(1400 * np.exp(-t / .07) + 180 + 60 * np.sign(np.sin(2 * np.pi * 38 * t)), t) * env(t, .004, .1))(T(.35)),
        "up": lambda: (lambda t: tone(520 + 520 * t / .12, t) * env(t, .004, .05))(T(.16)), "down": lambda: (lambda t: tone(760 - 420 * np.minimum(1, t / .12), t) * env(t, .004, .05))(T(.16)), "clock": lambda: join(*(np.concatenate([np.zeros(i * SR), knock(700 + 120 * i) * .6]) for i in range(3))), "warn": lambda: np.concatenate([ding(740, .22), ding(740, .4)]), "paper": lambda: sweep(.22, 1800, 5200, .25), **{f"run{n}": (lambda n=n: run(n, .055 * n ** .75)) for n in (4, 8, 16, 20, 32)}}
GAIN = {"thunder": 1.3, "pour": .6, "sparkle": .5, "ding": .5, "low": .55, "swell": .4, "air": .5, "soft": .5, "rise": .5, "fall": .5, "suck": .55, "cut": .4, "paper": .5, "burst": .8, "thud": 1.1, "tick": .45, "warn": .5, "zap": .5, "squish": .7, "poke": .8}
if __name__ == "__main__":
    lesson, build, ff = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3]; cues = json.loads((build / "cues.js").read_text(encoding="utf-8").split("=", 1)[1]); plan = json.loads((lesson / "sounds.json").read_text(encoding="utf-8"))
    raw = subprocess.run([ff, "-loglevel", "error", "-i", str(build / "voice.wav"), "-af", "highpass=f=75,acompressor=threshold=-21dB:ratio=2.2:attack=6:release=140", "-ar", str(SR), "-ac", "1", "-f", "f32le", "-"], capture_output=True, check=True, **HIDE).stdout; v = np.frombuffer(raw, np.float32).astype(float); loud = np.sqrt(np.mean(v[np.abs(v) > .02] ** 2)); v *= .13 / loud
    fx = np.zeros((len(v) + 2 * SR, 2)); missing = [c for c in plan if c not in cues["cues"]]; assert not missing, missing
    for n, (cue, names) in enumerate(plan.items()):
        for name in names.split():
            s = MAKE[name](); s = s / np.abs(s).max() * .17 * GAIN.get(name, .7); a = max(0, int((cues["cues"][cue] - .03) * SR)); pan = .5 + .16 * ((n * 7 % 5) / 2 - 1); fx[a:a + len(s), 0] += s * np.cos(pan * np.pi / 2) * 1.2; fx[a:a + len(s), 1] += s * np.sin(pan * np.pi / 2) * 1.2
    fx = fx[:len(v)]; w = int(.03 * SR); talk = np.convolve(np.abs(v), np.ones(w) / w, "same"); fx *= (1 - .45 * np.clip(talk / .1, 0, 1))[:, None]  # step back while someone is speaking
    mix = v[:, None] + fx; pipe = lambda af, *out: subprocess.run([ff, "-y", "-hide_banner", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", af, *out], input=mix.astype(np.float32).tobytes(), capture_output=True, check=True, **HIDE).stderr.decode(errors="replace")
    was = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", pipe("ebur128", "-f", "null", "-"))[-1])  # one steady lift to the usual phone loudness, no pumping
    pipe(f"volume={-15 - was:.2f}dB,alimiter=limit=0.84:level=0:attack=3:release=60", "-ar", str(SR), "-c:a", "pcm_s16le", str(build / "mix.wav"))
    db = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9); print(f"{len(plan)} cues with sound, voice {db(v):.1f} dB, effects {db(fx):.1f} dB, {len(v) / SR:.1f} s, lifted {-15 - was:.1f} dB")
