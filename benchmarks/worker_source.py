"""Portable worker timing from source, including analytical result checks."""
import json
import statistics
import subprocess
import sys
from pathlib import Path
from time import perf_counter

ROOT = Path(__file__).resolve().parents[1]
ENGINE = ROOT / "windows" / "engine.py"


def measure(worker):
    request = {
        "action": "buckle",
        "model": {"kind": "frame", "nodes": [[0, 0, 1, 0, 0, 0], [0, 3, 4, 0, -100, 0]],
                  "edges": [[0, 1, 0, 0]], "section": [200, 240, 8000, 100]},
        "divisions": 16, "axial": [-100],
    }
    times = []
    p = None
    try:
        for i in range(11):
            request["axial"] = [-100 if i % 2 == 0 else -120]
            request["model"]["nodes"][1][4] = request["axial"][0]
            start = perf_counter()
            if p is None:
                p = subprocess.Popen([sys.executable, str(ENGINE)] + (["--worker"] if worker else []),
                                     stdin=subprocess.PIPE, stdout=subprocess.PIPE)
            p.stdin.write((json.dumps(request) + "\n").encode())
            p.stdin.flush()
            if not worker:
                p.stdin.close()
            result = json.loads(p.stdout.readline())
            times.append(1000 * (perf_counter() - start))
            assert abs(result["factors"][0] * abs(request["axial"][0]) - 17546) < .01
            if not worker:
                p.wait(timeout=10)
                p = None
    finally:
        if p is not None:
            if not p.stdin.closed:
                p.stdin.close()
            p.wait(timeout=10)
    return times


if __name__ == "__main__":
    for worker in (False, True):
        t = measure(worker)
        print(f"{'persistent' if worker else 'one-shot'}: cold={t[0]:.3f} ms, "
              f"changed={t[1]:.3f} ms, repeat median={statistics.median(t[2:]):.3f} ms, "
              f"total={sum(t):.3f} ms")
