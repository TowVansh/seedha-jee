"""Heavy steps run on free Kaggle machines, so the computer you work on stays free.
Usage: cloud.py send NAME JOB.json [cpu]    start a run (needs a Kaggle key; the branch it names must be pushed; SEEDHA_GPU=NvidiaTeslaP100 asks for the other machine)
       cloud.py wait NAME [STATE] [MINUTES] until it is RUNNING, or finished
       cloud.py get NAME DIR                bring the results back"""
import functools, json, os, re, subprocess, sys, tempfile, time
from pathlib import Path
HERE = Path(__file__).resolve().parent; HIDE = {"creationflags": 0x08000000} if os.name == "nt" else {}; K = [sys.executable, "-m", "kaggle", "-W"]
def kag(*a): r = subprocess.run(K + list(a), capture_output=True, text=True, encoding="utf-8", errors="replace", env={**os.environ, "PYTHONUTF8": "1"}, **HIDE); return r.returncode, (r.stdout + r.stderr).strip()
@functools.cache
def user():
    for _ in range(8):  # the connection may drop for a moment
        m = os.environ.get("KAGGLE_USERNAME") or next(iter(re.findall(r"username: *([\w-]+)", kag("config", "view")[1])), None)
        if m: return m
        time.sleep(15)
    sys.exit("Kaggle does not answer")
def state(name): s = kag("kernels", "status", f"{user()}/{name}")[1]; return next((x for x in ("QUEUED", "RUNNING", "COMPLETE", "ERROR", "CANCEL") if x in s.upper()), s[-200:])
if __name__ == "__main__":
    do, name = sys.argv[1:3]
    if do == "send":
        job = json.loads(Path(sys.argv[3]).read_text(encoding="utf-8")); gpu = "cpu" not in sys.argv[4:]; d = Path(tempfile.mkdtemp()); code = (HERE / "cloud_job.py").read_text(encoding="utf-8"); assert code.count("\nJOB = {}\n") == 1
        (d / "run.py").write_text(code.replace("\nJOB = {}\n", f"\nJOB = {job!r}\n"), encoding="utf-8", newline="\n")
        (d / "kernel-metadata.json").write_text(json.dumps({"id": f"{user()}/{name}", "title": name, "code_file": "run.py", "language": "python", "kernel_type": "script", "is_private": True, "enable_gpu": gpu, "enable_internet": True, **({"machine_shape": os.environ.get("SEEDHA_GPU", "NvidiaTeslaT4")} if gpu else {}), "dataset_sources": [], "competition_sources": [], "kernel_sources": []}))
        for n in range(100):  # only two graphics runs may wait or run at once, and Kaggle limits how often one may ask: try again until it works
            c, o = kag("kernels", "push", "-p", str(d))
            if "session count" not in o and "429" not in o: break
            print(time.strftime("%H:%M:%S"), "no place yet, waiting", flush=True) if not n else None; time.sleep(240)
        print(o[-400:]); sys.exit(c or int("push error" in o.lower()))
    if do == "wait":
        want = sys.argv[3] if len(sys.argv) > 3 else "DONE"; end = time.time() + 60 * float(sys.argv[4] if len(sys.argv) > 4 else 180); last = ""
        while time.time() < end:
            s = state(name)
            if s != last: print(time.strftime("%H:%M:%S"), s, flush=True); last = s
            if s in ("COMPLETE", "ERROR", "CANCEL", want): sys.exit(0)
            time.sleep(30)
        sys.exit("still " + last)
    if do == "get": Path(sys.argv[3]).mkdir(parents=True, exist_ok=True); c, o = kag("kernels", "output", f"{user()}/{name}", "-p", sys.argv[3], "-o"); print(o[-600:]); sys.exit(c)
