# Measuring MechFEM 0.5.0

The two experiments below measure solver work separately from mouse input, drawing, image recognition and report export. Timings are examples from a single Windows x64 machine. They depend on hardware, package versions, antivirus activity and startup state.

| Workload | 0.4.0 | 0.5.0 development build |
| --- | ---: | ---: |
| 100-node planar frame, changing load, median | 21.34 ms | 5.49 ms |
| Pinned column, first request | 170.65 ms | 165.45 ms |
| Same column, new load | 168.64 ms | 2.26 ms |
| Previously solved column loads, median | 168.60 ms | 0.15 ms |
| All 11 column requests, including startup | 1852 ms | 169 ms |

## Planar solver

The [planar benchmark](../benchmarks/planar.cjs) runs the JavaScript solver under Node.js 24.22.0. It uses a 9.9 m horizontal cantilever with 99 equal members. The tip force changes on every call. Each solution must match the tip displacement PL³/(3EI) within a relative tolerance of 0.00001. The median covers 23 calls after five warmups.

The solver assembles sparse rows, scales the free degrees of freedom and stores a Cholesky factor in skyline form. The geometry, restraints, connectivity, section and structural type identify the reusable factor. Changing any of these triggers a fresh factorization. Applied loads, reactions and member responses are computed again. A densely connected frame or poor node ordering can widen the skyline.

## Windows engine

The [worker benchmark](../benchmarks/worker.py) alternates two compressive loads on a 3 m pinned column with 16 subdivisions. Each response must give a first critical load within 0.01 kN of 17546 kN. The first request includes launching the executable. The second uses a different load. The last nine repeat one of the two prior requests. Measurements include JSON I/O up to receipt of the response. The benchmark also reports peak working set of the engine process, excluding the user interface.

The 0.4.0 binary was packaged with Python 3.12. This local 0.5.0 measurement used Python 3.15. Both releases use Python 3.12 in the Windows build workflow. The first launch can take longer on another run. The main benefit is avoiding repeated launches and recomputation of identical numerical requests. The worker retains up to 12 successful numerical requests and responses with an 8 MiB combined serialized size limit. It excludes photos and errors. The limit applies to the cache, not total process memory. The worker exits with the desktop app.

## Reproduce

From a checkout including both release tags, extract the two portable archives into separate directories named `old` and `new`. Run the following in PowerShell 7 on Windows.

```powershell
git show windows-v0.4.0:src/mechfem/studio.html | Set-Content -Encoding utf8NoBOM "$env:TEMP/MechFEM-before.html"
node benchmarks/planar.cjs "$env:TEMP/MechFEM-before.html"
node benchmarks/planar.cjs
python benchmarks/worker.py old/Dynamics/Dynamics.exe
python benchmarks/worker.py new/Dynamics/Dynamics.exe --worker
```

Use the worker flag only with 0.5.0 or later. For numerical checks against reference results, see the [Abaqus comparisons](abaqus/).

## Release-candidate remeasurement (Linux x86_64 cloud, 2026-12-22)

Node 24.24.0, same 100-node analytical cantilever and load sequence, three
fresh processes per implementation. The median of each run's 23 post-warmup
measurements was 32.873 ms for the archived 0.4.0 source and 7.300 ms for
the candidate (4.50× faster). Median process peak RSS was 168.33 MiB and
86.18 MiB respectively (48.8% lower). RSS includes Node and the VM,
not just the stiffness matrix. All tip-displacement assertions passed.

The independent [portable worker-source benchmark](../benchmarks/worker_source.py)
ran under Python 3.12.16 / NumPy 2.5.5 with one BLAS thread; its source
environment includes optional visualization dependencies, unlike the
packaged Windows numerical engine:

| Source worker workload | New process per request | Persistent worker |
| --- | ---: | ---: |
| First request | 386.149 ms | 314.995 ms |
| Different load | 373.886 ms | 2.093 ms |
| Repeat median | 328.166 ms | 0.144 ms |
| All 11 requests | 4040.174 ms | 318.509 ms |

Every buckling response matched the specified analytical benchmark within
0.01 kN. These are measurements from one machine, not guaranteed performance
on another computer. They separate algorithmic latency and cache effects
from rendering; they do not establish GPU rendering speed or advanced
dense-solver scalability.
