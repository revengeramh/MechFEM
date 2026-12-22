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
