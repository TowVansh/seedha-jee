"""Speaks a list of lines in one designed voice. Usage: speak.py VOICE_DIR JOBS.json      JOBS: [{text, seed, out}]
Its own process, because torch and faster-whisper crash when loaded together."""
import json, os, sys, time, numpy as np, torch, soundfile as sf
from pathlib import Path
from qwen_tts import Qwen3TTSModel
v = Path(sys.argv[1]); ref = json.loads((v / "voice.json").read_text(encoding="utf-8")); jobs = json.loads(Path(sys.argv[2]).read_text(encoding="utf-8"))
if os.name == "nt":  # weights read through a memory-mapped file crash on Windows here, so read each file the plain way
    import transformers.modeling_utils as MU
    DT = {"F32": torch.float32, "BF16": torch.bfloat16, "F16": torch.float16, "I64": torch.int64, "BOOL": torch.bool}
    class Whole:
        def __init__(self, path, **k):
            self.d = {}
            with open(path, "rb") as f:
                n = int.from_bytes(f.read(8), "little"); h = json.loads(f.read(n)); self.meta = h.pop("__metadata__", {"format": "pt"})
                for name, i in h.items():
                    a, z = i["data_offsets"]; f.seek(8 + n + a); self.d[name] = torch.frombuffer(bytearray(f.read(z - a)), dtype=DT[i["dtype"]]).reshape(i["shape"]) if z > a else torch.empty(i["shape"], dtype=DT[i["dtype"]])
        def keys(self): return self.d.keys()
        def get_slice(self, n): return Slice(self.d[n])
        def get_tensor(self, n): return self.d[n]
        def metadata(self): return self.meta
        def __enter__(self): return self
        def __exit__(self, *a): pass
    class Slice:
        def __init__(self, t): self.t = t
        def __getitem__(self, i): return self.t[i]
        def get_shape(self): return list(self.t.shape)
        def get_dtype(self): return next(k for k, v in DT.items() if v == self.t.dtype)
    MU.safe_open = Whole
gpu = torch.cuda.is_available(); new = gpu and torch.cuda.get_device_capability()[0] >= 8  # older cards have no fast bfloat16; without a card it is slow, but it works
m = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-Base", device_map="cuda:0" if gpu else "cpu", dtype=torch.bfloat16 if new else torch.float32, attn_implementation="sdpa")
c = m.create_voice_clone_prompt(ref_audio=str(v / "ref.wav"), ref_text=ref["ref_text"]); t = time.time()
def say(b, seed):
    """one batch; room for a slow reading of the longest line and no more, so a take that rambles cannot fill the card"""
    n = max(len(j["text"].split()) for j in b); torch.manual_seed(seed); out = None
    try: out = m.generate_voice_clone(text=[j["text"] for j in b], language=["English"] * len(b), voice_clone_prompt=c, max_new_tokens=int(12.5 * (n / 1.6 + 2.5)))
    except torch.OutOfMemoryError: pass
    torch.cuda.empty_cache()
    if out is None:
        if len(b) == 1: raise SystemExit("not enough graphics memory")
        h = len(b) // 2; say(b[:h], seed); say(b[h:], seed + 1); return
    for j, a in zip(b, out[0]): sf.write(j["out"], np.asarray(a, np.float32), out[1])
jobs.sort(key=lambda j: (j["seed"], len(j["text"].split())))
for i in range(0, len(jobs), 8): b = jobs[i:i + 8]; say(b, b[0]["seed"] * 1000 + i); print(i + len(b), "of", len(jobs), round(time.time() - t), "s", flush=True)
