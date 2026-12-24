<h1><img src="https://raw.githubusercontent.com/revengeramh/MechFEM/main/docs/images/mechfem-mark.gif" alt="Animated MechFEM truss emblem" width="64" height="64" align="middle"> MechFEM</h1>

![MechFEM — Computational Mechanics & Finite Element Analysis for Windows and Android](mechfem-platform-banner.png)

**Open-source computational mechanics & finite element analysis** · Windows · Android · Python · English & فارسی

Sketch a structure, solve it, visualize the results, and check the engineering behind the numbers. MechFEM is a transparent educational and research platform for structural analysis and FEM, designed by **AmirMasouD Hadi**.

[![Version](https://img.shields.io/badge/version-1.0.2-1b7b76)](https://github.com/revengeramh/MechFEM/releases) [![Tests](https://github.com/revengeramh/MechFEM/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/revengeramh/MechFEM/actions/workflows/tests.yml) [![PyPI](https://img.shields.io/pypi/v/mechfem)](https://pypi.org/project/mechfem/) [![License](https://img.shields.io/badge/license-MIT-17665e)](LICENSE)

**[Windows downloads](https://github.com/revengeramh/MechFEM/releases/tag/windows-v1.0.2)** · **[Android downloads](https://github.com/revengeramh/MechFEM/releases/tag/android-v1.0.2)** · [Python package](https://pypi.org/project/mechfem/) · [User guide (English)](docs/windows.md) · [راهنمای فارسی PDF](https://github.com/revengeramh/MechFEM/releases/download/windows-v1.0.2/MechFEM-User-Manual-FA-1.0.2.pdf) · [راهنمای متنی](GUIDE-FA.md) · [Validation](VALIDATION.md)

## See MechFEM in action

**[Watch the 58-second Full HD software introduction (1.0.1 demonstration, MP4)](https://github.com/revengeramh/MechFEM/releases/download/windows-v1.0.1/MechFEM-1.0.1-Overview.mp4)** — real model creation, analytical verification, result views, Mohr circle, modal playback and help.

![MechFEM solved beam in drawing and result views](https://raw.githubusercontent.com/revengeramh/MechFEM/main/docs/images/v1.0.2-results.png)

The persistent results toolbar turns a drawing into an engineering workspace: reactions, axial force, shear, bending moment, displacement, normal or axial stress, and equilibrium. **Large details** expands the result across the workspace, while **Split view** restores the drawing and results side by side. The selected-member Mohr circle works directly with the solved member station. New in 1.0.2: a continuous sampled longitudinal stress contour with a common MPa scale, and accessible result scrolling across desktop and mobile layouts.

<table>
<tr><td><img alt="Persian sketch and header support" src="https://raw.githubusercontent.com/revengeramh/MechFEM/main/docs/images/v1.0.2-sketch-fa.png"></td><td><img alt="Full-width result workspace" src="https://raw.githubusercontent.com/revengeramh/MechFEM/main/docs/images/v1.0.2-large.png"></td></tr>
<tr><td align="center">Bilingual sketch workspace</td><td align="center">Full-width results</td></tr>
<tr><td><img alt="Member-point Mohr circle and stress distributions" src="https://raw.githubusercontent.com/revengeramh/MechFEM/main/docs/images/v1.0.2-mohr.png"></td><td><img alt="Searchable Help Center with vertical scrolling" src="https://raw.githubusercontent.com/revengeramh/MechFEM/main/docs/images/v1.0.2-help-scroll.png"></td></tr>
<tr><td align="center">Integrated mechanics of materials</td><td align="center">Independent scrollable offline help</td></tr>
</table>

These are actual 1.0.2 engineering interface captures, not design mockups. The animated emblem is illustrative and does not represent a calculated load history.

## Capabilities

| Area | MechFEM provides |
|---|---|
| Structural statics | Euler–Bernoulli beams, 2D trusses and frames, 3D trusses and frames; signed reactions, internal forces, displacement and equilibrium |
| Vibration and dynamics | Planar and spatial free vibration, normalized mode playback, Rayleigh damping, Newmark time integration and frequency response |
| Strength of materials | Member-point Mohr circle, normal and shear stresses, principal stresses, von Mises and Tresca, section geometry, shaft torsion, thermal restraint and thin-cylinder stress |
| Advanced analysis | Linear buckling, load combinations, simply supported influence lines, moving loads, uniaxial fatigue, geometric and material nonlinear pin-jointed bars |
| Plates and shells | MITC4 linear plate bending and linear flat-facet Q4/MITC4 shells within their documented scope |
| CAD-style workflow | Precise length/angle, snap, dimension, constraints, mirror, array, trim/extend, model tree, undo and view-only pan/zoom |
| Interchange and reports | Versioned `.mfem` projects, SI/US input, 24 nominal reference sections and six materials, planar DXF, Abaqus INP, PDF/Word/Excel reports |
| Learning | Worked equilibrium and stiffness examples, 90 exercises across 18 topics, hints, generated assessments and numerical grading |

## Windows installation

1. Download the [1.0.2 installer](https://github.com/revengeramh/MechFEM/releases/download/windows-v1.0.2/MechFEM-Setup.exe) or [portable ZIP](https://github.com/revengeramh/MechFEM/releases/download/windows-v1.0.2/MechFEM-Portable.zip) from the [official release](https://github.com/revengeramh/MechFEM/releases/tag/windows-v1.0.2). Compare the download's SHA-256 with the provided manifest before running it.
2. Run `MechFEM-Setup.exe`, or extract the entire portable ZIP and open `MechFEM.exe`.
3. Windows x64, .NET Framework 4.8 and Microsoft Edge WebView2 Runtime are required. Python is bundled, and ordinary analysis runs offline.

The 1.0.2 Windows installer is unsigned. A SHA-256 checksum verifies integrity, not the publisher's identity. Check the release notes and Authenticode signature separately. The application never executes downloaded updates automatically.

**Quick workflow:** choose a sample or draw a new sketch → define supports, loads and section → Solve → inspect diagrams and equilibrium → select a member for Mohr circle or export a report. On incompatible rectangular geometry, the app retains a labeled outer-fiber stress preview; valid width/depth and explicit re-solve are required for an interior shear result.

## Android application

**MechFEM for Android 1.0.2** brings the same engineering solver to phones and tablets, with a Persian/English touch interface, mobile sketch and model tools, large result cards, direct member Mohr circle, full-screen searchable help, offline English OCR and native file import/export.

| Package | Supported devices |
|---|---|
| [Universal 64-bit APK](https://github.com/revengeramh/MechFEM/releases/download/android-v1.0.2/MechFEM-Android-1.0.2-universal64.apk) | ARM64 / x86-64 |
| [Legacy 32-bit APK](https://github.com/revengeramh/MechFEM/releases/download/android-v1.0.2/MechFEM-Android-1.0.2-legacy32.apk) | ARMv7 / x86 |

Android 7.0+; a maintained System WebView is recommended. The apps are release-signed, work without Internet permission and are distributed via GitHub, not Google Play. Choose the compatible package and verify its SHA-256 before installation. [Android build & user guide](android/README.md) · [Privacy](android/PRIVACY.md).

## Python installation

```sh
python -m pip install mechfem==1.0.2
# Optional plots
python -m pip install "mechfem[visualization]==1.0.2"
```

Python 3.9+; NumPy is required, Matplotlib is optional. [Python guide](docs/python.md) · [Examples](examples/) · [Theory](docs/theory.md).

### Reproduce a reference case

```python
import numpy as np
from mechfem import solve_truss, calculate_truss_results

nodes = np.array([[0., 0.], [2., 0.], [1., 1.]])
elements = [(0, 1), (0, 2), (1, 2)]
E, A = 200e9, 1e-4
loads = np.zeros(6)
loads[5] = -10000
u, reactions = solve_truss(nodes, elements, E, A, loads, [0, 1, 3])
print(reactions)
print(calculate_truss_results(nodes, elements, E, A, u))
```

The two supports each carry 5 kN vertically. The bottom member carries 5 kN in tension; the two diagonals each carry about 7.071 kN in compression. Loads and properties in this Python example use consistent SI units.

## Verification, validation & scope

The project includes documented analytical comparisons, mesh convergence, signed force/energy and equilibrium checks, independent Python/JavaScript solver parity, browser interaction, fresh-runner Windows installer/portable acceptance, and clean wheel/sdist installs. The 1.0.2 reference suite includes **439 Python tests, 43 JavaScript numerical tests and 42 UI checks**. All 12 jobs in the [1.0.2 main test workflow](https://github.com/revengeramh/MechFEM/actions/runs/51469975488), [Windows publication and fresh-runner acceptance](https://github.com/revengeramh/MechFEM/actions/runs/51470105413), [package validation](https://github.com/revengeramh/MechFEM/actions/runs/51469975451), and [PyPI build and publication](https://github.com/revengeramh/MechFEM/actions/runs/51470207579) passed. The Android release APKs retain the existing certificate and were verified against published SHA-256 asset digests.

Selected commercial-solver references were actually run in Abaqus/Standard 2023: [four earlier cases](docs/abaqus/) and [five additional exported cases](docs/abaqus/exported/README.md) with 20 nonzero compared results within 0.00001% relative difference of the stated references. See [validation](VALIDATION.md), [quality audit](docs/quality-audit.md), [scope audit](docs/roadmap-audit.md) and [performance measurements](docs/performance.md).

**Limitations:** Ordinary structural solvers assume linear elasticity and small displacements, except the separately limited nonlinear pin-jointed and uniaxial material tools. Plate and shell models use documented linear formulations; GUI geometry templates are not a general solid/continuum mesher. Interior beam shear is valid only for the supported confirmed geometry. Numerical results and local yield ratios do not certify a design, capacity, safety or code compliance. Verify assumptions, units and independent references for your use case.

## Documentation and support

- [Android guide](android/README.md) · [Android release notes](releases/android-v1.0.2.md) · [Windows guide](docs/windows.md) · [Persian user guide (PDF)](https://github.com/revengeramh/MechFEM/releases/download/windows-v1.0.2/MechFEM-User-Manual-FA-1.0.2.pdf) · [Persian text](GUIDE-FA.md) · [Python API](docs/python.md)
- [Theoretical foundation](docs/theory.md) · [Numerical verification](VALIDATION.md) · [Release notes](releases/windows-v1.0.2.md) · [Changelog](CHANGELOG.md)
- [Report reproducible issues](https://github.com/revengeramh/MechFEM/issues) · [Contributing](CONTRIBUTING.md) · [MIT License](LICENSE)

**Software Designer & Director:** [AmirMasouD Hadi](https://github.com/revengeramh) · امیرمسعود هادی
