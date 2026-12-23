"""Runs on a free Kaggle machine; cloud.py fills in JOB and sends it. Results land in /kaggle/working."""
import os, re, shutil, subprocess, sys, time
from pathlib import Path
JOB = {}
T = time.time(); OUT = Path("/kaggle/working"); R = Path("/tmp/seedha"); V = R / "video"; PY = sys.executable
def sh(c, check=True, tail=1500, **k):
    a = time.time(); r = subprocess.run(c, shell=True, text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, **k)
    print(f"[{time.time() - T:.0f}s, took {time.time() - a:.0f}s] {c[:200]}\n{(r.stdout or '')[-tail:]}", flush=True)
    if check and r.returncode: raise SystemExit(f"failed with {r.returncode}")
    return r.stdout or ""
sh(f"git clone -q --depth 1 -b {JOB['branch']} https://github.com/TowVansh/seedha-jee {R} && git -C {R} log -1 --format=%h; nproc; free -g | head -2; nvidia-smi --query-gpu=name,driver_version,memory.total --format=csv,noheader", check=False)
for name, text in JOB.get("files", {}).items(): (V / name).parent.mkdir(parents=True, exist_ok=True); (V / name).write_text(text, encoding="utf-8")

LESSONS = JOB.get("lessons", [])
def voice():
    """every line of each lesson in each voice: two voices take a graphics card each, one voice gets both, and without cards two takes have to do"""
    n = len(JOB["voices"])
    sh(f"{PY} -m pip install -q qwen-tts faster-whisper 2>&1 | tail -4")
    sh(f"""{PY} -c "from huggingface_hub import snapshot_download as d; d('Qwen/Qwen3-TTS-12Hz-1.7B-Base'); d('Systran/faster-whisper-small.en')" 2>&1 | tail -2""")
    for lesson in LESSONS:
        out = OUT / lesson; out.mkdir(exist_ok=True)
        ps = [(v, subprocess.Popen([PY, "voice.py", lesson, f"build_{lesson}_{v}", f"voices/{v}"], cwd=V, env={**os.environ, **({"SEEDHA_TAKES": "2"} if JOB.get("cpu") else {"SEEDHA_GPUS": "2"} if n == 1 else {"CUDA_VISIBLE_DEVICES": str(i % 2)})}, stdout=open(out / f"{v}.log", "w"), stderr=subprocess.STDOUT)) for i, v in enumerate(JOB["voices"])]
        for v, p in ps:
            print(lesson, v, "finished with", p.wait(), f"{time.time() - T:.0f}s", flush=True); print((out / f"{v}.log").read_text(errors="replace")[-3500:], flush=True); (out / v).mkdir(exist_ok=True)
            for f in ("voice.wav", "cues.js", "speak0.log"):
                if (V / f"build_{lesson}_{v}" / f).exists(): shutil.copy(V / f"build_{lesson}_{v}" / f, out / v / f)

def graphics():
    """Chrome, and the drawing half of the graphics driver, which these machines leave out"""
    sh("curl -sL -o /tmp/chrome.deb https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb && apt-get update -qq; apt-get install -y -qq /tmp/chrome.deb libvulkan1 libegl1 libgl1 vulkan-tools ffmpeg > /tmp/apt.log 2>&1; google-chrome --version; tail -2 /tmp/apt.log", check=False)
    sh(f"{PY} -m pip install -q playwright pillow 2>&1 | tail -2")
    v = sh("nvidia-smi --query-gpu=driver_version --format=csv,noheader | head -1", check=False).strip().splitlines()[-1:]
    if not v or not re.fullmatch(r"[\d.]+", v[0]): return
    v = v[0]; D = f"/tmp/NVIDIA-Linux-x86_64-{v}"
    sh("ldconfig -p | grep -iE 'nvidia|cuda' | awk '{print $1}' | sort -u | tr '\\n' ' '; ls /dev | grep -iE 'nvidia|dri'", check=False)
    for site in ("https://us.download.nvidia.com/tesla", "https://us.download.nvidia.com/XFree86/Linux-x86_64"):
        sh(f"curl -sfL -o /tmp/drv.run {site}/{v}/NVIDIA-Linux-x86_64-{v}.run; ls -la /tmp/drv.run", check=False)
        if Path("/tmp/drv.run").exists() and Path("/tmp/drv.run").stat().st_size > 5e7: break
    sh(f"cd /tmp && rm -rf {D} && sh drv.run -x > /dev/null 2>&1; cd {D} && for f in *.so.{v}; do b=${{f%%.so.*}}; ln -sf $f $b.so.0; ln -sf $f $b.so.1; done; ls | grep -E 'EGL_nvidia|GLX_nvidia|eglcore|glvkspirv' | tr '\\n' ' '", check=False)
    Path("/tmp/vk.json").write_text('{"file_format_version":"1.0.0","ICD":{"library_path":"%s/libGLX_nvidia.so.0","api_version":"1.3.0"}}' % D); Path("/tmp/egl.json").write_text('{"file_format_version":"1.0.0","ICD":{"library_path":"%s/libEGL_nvidia.so.0"}}' % D)
    os.environ.update({"VK_ICD_FILENAMES": "/tmp/vk.json", "VK_DRIVER_FILES": "/tmp/vk.json", "__EGL_VENDOR_LIBRARY_FILENAMES": "/tmp/egl.json", "LD_LIBRARY_PATH": D + ":" + os.environ.get("LD_LIBRARY_PATH", "")})
    sh("vulkaninfo --summary 2>&1 | grep -iE 'deviceName|driverInfo|error' | head", check=False)

def speed():
    """which way of drawing works here, and how fast"""
    for gl in ("vulkan", "gl-egl", "cpu"):
        sh(f"timeout 170 {PY} render3d.py {LESSONS[0]} build_{LESSONS[0]} shots {OUT}/speed_{gl}.png {' '.join(JOB['shots'])}", check=False, cwd=V, env={**os.environ, "SEEDHA_GL": gl})

def draw():
    """one film after the other; a lesson that fails does not stop the rest"""
    for lesson in LESSONS:
        b = V / f"build_{lesson}"; out = OUT / lesson; out.mkdir(exist_ok=True)
        for c in JOB["commands"]: sh(f"{PY} render3d.py {lesson} {b.name} {c.replace('BUILD', b.name).replace('OUT', str(out))}", check=False, cwd=V, env={**os.environ, "SEEDHA_GL": JOB["gl"], "SEEDHA_WORKERS": str(JOB.get("workers", 3)), "SEEDHA_CRF": str(JOB.get("crf", 23))})
        for f in b.glob("*"):
            if f.suffix in (".png", ".mp4") and not f.name.startswith("part"): shutil.copy(f, out / f.name)
for step in JOB["do"]: globals()[step]()
print(f"all done in {time.time() - T:.0f}s", flush=True)
