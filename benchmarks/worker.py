"""Measure a packaged Windows engine, including cold start and JSON I/O."""
import ctypes
import json
import statistics
import subprocess
import sys
from time import perf_counter

def peak(process):
    class Memory(ctypes.Structure):
        _fields_ = [("cb",ctypes.c_ulong),("faults",ctypes.c_ulong),
                    ("peak",ctypes.c_size_t),("other",ctypes.c_size_t*7)]
    mem=Memory()
    mem.cb=ctypes.sizeof(mem)
    if not ctypes.windll.psapi.GetProcessMemoryInfo(ctypes.c_void_p(int(process._handle)), ctypes.byref(mem), mem.cb):
        raise ctypes.WinError()
    return mem.peak / 2**20

def measure(exe, worker):
    request = {"action":"buckle","model":{"kind":"frame","nodes":[[0,0,1,0,0,0],[0,3,4,0,-100,0]],
               "edges":[[0,1,0,0]],"section":[200,240,8000,100]},"divisions":16,"axial":[-100]}
    times, peaks = [], []
    p=None
    try:
        for i in range(11):
            request["axial"]=[-100 if i%2==0 else -120]
            request["model"]["nodes"][1][4]=request["axial"][0]
            start=perf_counter()
            if p is None:
                p=subprocess.Popen([exe]+(["--worker"] if worker else []),stdin=subprocess.PIPE,stdout=subprocess.PIPE)
            p.stdin.write((json.dumps(request)+"\n").encode())
            p.stdin.flush()
            if not worker:
                p.stdin.close()
            result=json.loads(p.stdout.readline())
            times.append(1000*(perf_counter()-start))
            assert abs(result["factors"][0]*abs(request["axial"][0])-17546)<.01, result.get("error")
            peaks.append(peak(p))
            if not worker:
                p.wait(timeout=10)
                p=None
        print("cold ms %.3f, changed ms %.3f, repeat ms %.3f, total ms %.3f, peak MiB %.2f" %
              (times[0],times[1],statistics.median(times[2:]),sum(times),max(peaks)))
    finally:
        if p is not None:
            if not p.stdin.closed:
                p.stdin.close()
            p.wait(timeout=10)

if __name__=="__main__":
    measure(sys.argv[1],"--worker" in sys.argv)
