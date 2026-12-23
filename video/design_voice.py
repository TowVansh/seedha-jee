"""Designs new, made-up teacher voices from a description (Qwen3-TTS VoiceDesign, Apache 2.0). Usage: design_voice.py OUT_DIR"""
import os; os.environ["HF_DEACTIVATE_ASYNC_LOAD"] = "1"
import json, sys, torch, soundfile as sf
from pathlib import Path
from qwen_tts import Qwen3TTSModel
TEXT = "Okay, look at this. One charge, sitting right here. Watch what happens when I pull it outside. The number drops to zero! Strange, right? Let's see why."
D = {"teacher_f": "Young Indian woman, about twenty five, natural educated Indian English accent. A brilliant, friendly physics teacher talking to one student. Warm, clear, lively and curious, crisp consonants, medium brisk pace, light emphasis on key words.",
     "teacher_m": "Young Indian man, about twenty seven, natural educated Indian English accent. A brilliant, friendly physics teacher talking to one student. Warm, clear, confident and lively, crisp consonants, medium brisk pace, light emphasis on key words."}
m = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign", device_map="cuda:0", dtype=torch.bfloat16, attn_implementation="sdpa")
for name, d in D.items():
    o = Path(sys.argv[1]) / name; o.mkdir(parents=True, exist_ok=True); torch.manual_seed(7)
    w, r = m.generate_voice_design(text=TEXT, language="English", instruct=d); sf.write(o / "ref.wav", w[0], r); print(name, len(w[0]) / r)
    (o / "voice.json").write_text(json.dumps({"design": d, "ref_text": TEXT}, indent=1), encoding="utf-8")
