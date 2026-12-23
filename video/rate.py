"""How natural does each recording sound, from 1 to 5? A listening model (UTMOS, by way of SpeechMOS) scores them, because nobody can listen to every take.
Usage: rate.py OUT.json FILE.wav ...      Its own process, for the same reason as speak.py"""
import json, sys, numpy as np, soundfile as sf, torch
gpu = "cuda" if torch.cuda.is_available() else "cpu"; m = torch.hub.load("tarepan/SpeechMOS:v1.2.0", "utmos22_strong", trust_repo=True).eval().to(gpu); out = {}
for f in sys.argv[2:]:
    x, sr = sf.read(f, dtype="float32"); loud = np.flatnonzero(np.abs(x) > .02 * max(1e-4, np.abs(x).max())); x = x[loud[0]:loud[-1] + 1]
    with torch.inference_mode(): out[f] = float(m(torch.from_numpy(x)[None].to(gpu), sr))
json.dump(out, open(sys.argv[1], "w"))
