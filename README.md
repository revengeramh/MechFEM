<h1><img src="https://raw.githubusercontent.com/revengeramh/MechFEM/main/docs/images/mechfem-mark.gif" alt="Animated MechFEM truss emblem" width="64" height="64" align="middle"> MechFEM</h1>

![MechFEM — Computational Mechanics & Finite Element Analysis for Windows, Android and Linux](mechfem-platform-banner.png)

**Open-source computational mechanics & finite element analysis** · Windows · Android · Linux · Python · English & فارسی

Sketch a structure, solve it, visualize the results, and check the engineering behind the numbers. MechFEM is a transparent educational and research platform for structural analysis and FEM, designed by **AmirMasouD Hadi**.

[![Version](https://img.shields.io/badge/release-1.2.0-1b7b76)](https://github.com/revengeramh/MechFEM/releases) [![Tests](https://github.com/revengeramh/MechFEM/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/revengeramh/MechFEM/actions/workflows/tests.yml) [![PyPI](https://img.shields.io/pypi/v/mechfem)](https://pypi.org/project/mechfem/) [![License](https://img.shields.io/badge/license-MIT-17665e)](LICENSE)

**[Windows 1.2.0](https://github.com/revengeramh/MechFEM/releases/tag/windows-v1.2.0)** · **[Android 1.2.0](https://github.com/revengeramh/MechFEM/releases/tag/android-v1.2.0)** · **[Linux 1.2.0](https://github.com/revengeramh/MechFEM/releases/tag/linux-v1.2.0)** · [Python 1.2.0](https://pypi.org/project/mechfem/1.2.0/) · [User guide (English)](docs/windows.md) · [راهنمای فارسی PDF (1.0.2)](https://github.com/revengeramh/MechFEM/releases/download/windows-v1.0.2/MechFEM-User-Manual-FA-1.0.2.pdf) · [راهنمای متنی](GUIDE-FA.md) · [Validation](VALIDATION.md)

## Official website & interactive Live Lab

[![Explore the official MechFEM website](https://img.shields.io/badge/Official_Website-Explore_MechFEM-7f3c83?style=for-the-badge)](https://revengeramh.github.io/MechFEM/)

**[Launch the Live Lab in your browser](https://revengeramh.github.io/MechFEM/#bridge)** — explore structural mechanics with interactive bridge, beam, vibration and stress demonstrations. The redesigned website includes light and dark themes, metallic engineering visuals, the Mechanics Studio, section-property tools, material references, analytical verification examples, documentation, and downloads. No installation is required to use the web demonstrations.


## See MechFEM in action

**[Watch the 58-second Full HD software introduction (1.0.1 demonstration, MP4)](https://github.com/revengeramh/MechFEM/releases/download/windows-v1.0.1/MechFEM-1.0.1-Overview.mp4)** — real model creation, analytical verification, result views, Mohr circle, modal playback and help.

![MechFEM 1.1.0 desktop: rounded glass chrome and solved beam](docs/images/v1.1.0-desktop.png)

Actual 1.1.0 desktop interface capture. The engineering result plot remains opaque and stationary; the surrounding controls use subtle glass and motion effects.

The persistent results toolbar turns a drawing into an engineering workspace: reactions, axial force, shear, bending moment, displacement, normal or axial stress, and equilibrium. **Large details** expands the result across the workspace, while **Split view** restores the drawing and results side by side. The selected-member Mohr circle works directly with the solved member station. New in 1.0.2: a continuous sampled longitudinal stress contour with a common MPa scale, and accessible result scrolling across desktop and mobile layouts.

<table>
<tr><td><img alt="Persian sketch and header support" src="https://raw.githubusercontent.com/revengeramh/MechFEM/windows-v1.0.2/docs/images/v1.0.2-sketch-fa.png"></td><td><img alt="Full-width result workspace" src="https://raw.githubusercontent.com/revengeramh/MechFEM/windows-v1.0.2/docs/images/v1.0.2-large.png"></td></tr>
<tr><td align="center">Bilingual sketch workspace</td><td align="center">Full-width results</td></tr>
<tr><td><img alt="Member-point Mohr circle and stress distributions" src="https://raw.githubusercontent.com/revengeramh/MechFEM/windows-v1.0.2/docs/images/v1.0.2-mohr.png"></td><td><img alt="Searchable Help Center with vertical scrolling" src="https://raw.githubusercontent.com/revengeramh/MechFEM/windows-v1.0.2/docs/images/v1.0.2-help-scroll.png"></td></tr>
<tr><td align="center">Integrated mechanics of materials</td><td align="center">Independent scrollable offline help</td></tr>
</table>

The four historical captures are archived at the published 1.0.2 tag; they illustrate the established engineering workflow, not the new 1.1.0 appearance. The animated emblem is illustrative and does not represent a calculated load history.

The 1.1.0 desktop workspace uses rounded capsule controls, subtle translucent toolbars and responsive motion feedback without changing solved values or the clarity of engineering diagrams.

## What's new in 1.2.0

The new architecture registers each analysis operation in one core catalogue,
exposes the same typed metadata through CLI/API, and generates its interactive
analysis controls from the catalogue. The solver, geometry, exchange and
visualization modules are arranged by responsibility. Existing public imports
and project files remain compatible. Android Sketch now supports two-finger
pinch zoom without editing model geometry. See the [development history](CHANGELOG.md)
and [API documentation](docs/api.md).

## What's new in 1.1.1

The maintenance release improves Android touch scrolling from numeric fields and wide tables, compact rounded result controls, readable mobile stress labels, and older System WebView compatibility. Desktop menu motion is shorter (1.2× the initial timing); the numerical core and project format are unchanged. See [Android release notes](releases/android-v1.1.1.md) and [Windows release notes](releases/windows-v1.1.1.md).

## Verification center and programmable interfaces

Version 1.1.0 adds a bilingual live [Verification Center](docs/verification-center.md). It checks nine elementary mechanics benchmarks against analytical references, exposes discrepancies and tolerances, and exports reproducible model files and JSON results. This is numerical verification, not physical validation or safety certification. The release source also includes a [versioned 23-action analysis API](docs/api.md), [reusable structured meshes](docs/mesh.md), [optional local MCP adapter](docs/mcp.md), and [independent CalculiX/FreeCAD checks](benchmarks/external/). These features are introduced in 1.1.0.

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

## Local web / PWA

The local host includes a [local web app](docs/local-web.md) with an installable manifest and a versioned offline shell, plus authenticated loopback endpoints for planar projects. The browser-only mode supports core planar analysis without the local host; advanced calculations need the local Python engine. No public server or installation on all OSes is claimed.

## Linux portable

The [official 1.2.0 Linux x86_64 release](https://github.com/revengeramh/MechFEM/releases/tag/linux-v1.2.0) includes a [portable archive](https://github.com/revengeramh/MechFEM/releases/download/linux-v1.2.0/MechFEM-Linux-1.2.0-x86_64.tar.gz) and [SHA-256 manifest](https://github.com/revengeramh/MechFEM/releases/download/linux-v1.2.0/SHA256SUMS.txt). It bundles the numerical engine and serves the same bilingual local browser/PWA interface. See [portable setup and limits](docs/linux-portable.md) and [development traceability](docs/development-checklist.md).

## Linux source-based host

Version 1.1.0 includes a source-based local browser host for Linux using the existing bilingual UI and solver. No hosted public service is included. See [setup, limitations and local security](docs/linux.md).

## Windows installation (1.2.0)

1. Download the [1.2.0 installer](https://github.com/revengeramh/MechFEM/releases/download/windows-v1.2.0/MechFEM-Setup.exe) or [portable ZIP](https://github.com/revengeramh/MechFEM/releases/download/windows-v1.2.0/MechFEM-Portable.zip) from the [official release](https://github.com/revengeramh/MechFEM/releases/tag/windows-v1.2.0). Compare the download's SHA-256 with the [provided SHA-256 manifest](https://github.com/revengeramh/MechFEM/releases/download/windows-v1.2.0/SHA256SUMS.txt) before running it.
2. Run `MechFEM-Setup.exe`, or extract the entire portable ZIP and open `MechFEM.exe`.
3. Windows x64, .NET Framework 4.8 and Microsoft Edge WebView2 Runtime are required. Python is bundled, and ordinary analysis runs offline.

The 1.2.0 Windows installer is unsigned. A SHA-256 checksum verifies integrity, not the publisher's identity. Check the release notes and Authenticode signature separately. The application never executes downloaded updates automatically.

**Quick workflow:** choose a sample or draw a new sketch → define supports, loads and section → Solve → inspect diagrams and equilibrium → select a member for Mohr circle or export a report. On incompatible rectangular geometry, the app retains a labeled outer-fiber stress preview; valid width/depth and explicit re-solve are required for an interior shear result.

## Android application (1.2.0 signed downloads)

**MechFEM for Android 1.2.0** brings the same engineering solver to phones and tablets, with a Persian/English touch interface, mobile sketch and model tools, large result cards, direct member Mohr circle, full-screen searchable help, offline English OCR and native file import/export.

| Package | Supported devices |
|---|---|
| [Universal 64-bit APK](https://github.com/revengeramh/MechFEM/releases/download/android-v1.2.0/MechFEM-Android-1.2.0-universal64.apk) | ARM64 / x86-64 |
| [Legacy 32-bit APK](https://github.com/revengeramh/MechFEM/releases/download/android-v1.2.0/MechFEM-Android-1.2.0-legacy32.apk) | ARMv7 / x86 |

**Important one-time migration:** 1.1.0 uses a new release signing certificate. Android cannot install it over 1.0.2 or earlier installations. Export all `.mfem` projects and preserve imported fonts before uninstalling the old app; uninstalling removes local recovery drafts and preferences. Install the matching 1.2.0 package and import your backups. The [previous signed 1.0.2 release](https://github.com/revengeramh/MechFEM/releases/tag/android-v1.0.2) remains available. 1.2.0 uses the same certificate as 1.1.0 and 1.1.1, so a supported installation of either version can update in place. Back up projects before upgrading.

Android 7.0+; a maintained System WebView is recommended. The apps are release-signed, work without Internet permission and are distributed via GitHub, not Google Play. Choose the compatible package and verify its [SHA-256 checksum](https://github.com/revengeramh/MechFEM/releases/download/android-v1.2.0/SHA256SUMS.txt) before installation. [Android build & user guide](android/README.md) · [Privacy](android/PRIVACY.md).

## Python installation

```sh
python -m pip install mechfem==1.2.0
# Optional plots
python -m pip install "mechfem[visualization]==1.2.0"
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

## Reproducible project files

Open the [nine downloadable `.mfem` examples](examples/projects/) directly in the Windows or Android interface. The models match the built-in teaching examples and are tested against the project format.

The [headless CLI](docs/cli.md) and [versioned API](docs/api.md) support explicit, reproducible calculation requests.

## Verification, validation & scope

The 1.2.0 architecture passed all 15 [release candidate CI checks](https://github.com/revengeramh/MechFEM/pull/8/checks), including Python 3.9–3.15, Windows native build and fresh-runner acceptance, composed UI and MCP. The independent [Windows](https://github.com/revengeramh/MechFEM/actions/runs/52866465267), [Linux](https://github.com/revengeramh/MechFEM/actions/runs/52866460449) and [PyPI](https://github.com/revengeramh/MechFEM/actions/runs/52866453764) publication workflows succeeded. Both Android packages retain the 1.1.1 release certificate; pinch zoom, scrolling and stress display were checked on a physical Honor 200 with the equivalent private test build.

The final 1.1.0 source passed all 14 CI jobs, including the Python 3.9–3.15 test matrix, Windows native build and fresh-runner distribution acceptance, JavaScript numerical parity, composed UI and MCP checks. The [final source CI](https://github.com/revengeramh/MechFEM/actions/runs/52401692156), [Windows publication](https://github.com/revengeramh/MechFEM/actions/runs/52402578927), [Linux publication](https://github.com/revengeramh/MechFEM/actions/runs/52402631838) and [PyPI publication](https://github.com/revengeramh/MechFEM/actions/runs/52402689249) all succeeded. The 1.1.0rc1 candidate passed 563 Python, 44 JavaScript and 47 browser checks, with actual platform tests. See [development traceability](docs/development-checklist.md) and [independent benchmarks](benchmarks/external/). Both official Android 1.1.0 APKs were signed with the same new certificate, verified for the expected ABIs and APK Signature Scheme v2/v3, and passed native instrumentation on API 35 x86_64 (16 KB pages) and API 30 x86 (4 KB pages). All 180 64-bit ELF library load alignments were verified; physical ARM devices have not been independently tested. The previous release evidence below is retained for comparison.

The project includes documented analytical comparisons, mesh convergence, signed force/energy and equilibrium checks, independent Python/JavaScript solver parity, browser interaction, fresh-runner Windows installer/portable acceptance, and clean wheel/sdist installs. The 1.0.2 reference suite includes **439 Python tests, 43 JavaScript numerical tests and 42 UI checks**. All 12 jobs in the [1.0.2 main test workflow](https://github.com/revengeramh/MechFEM/actions/runs/51469975488), [Windows publication and fresh-runner acceptance](https://github.com/revengeramh/MechFEM/actions/runs/51470105413), [package validation](https://github.com/revengeramh/MechFEM/actions/runs/51469975451), and [PyPI build and publication](https://github.com/revengeramh/MechFEM/actions/runs/51470207579) passed. The Android release APKs retain the existing certificate and were verified against published SHA-256 asset digests.

Selected commercial-solver references were actually run in Abaqus/Standard 2023: [four earlier cases](docs/abaqus/) and [five additional exported cases](docs/abaqus/exported/README.md) with 20 nonzero compared results within 0.00001% relative difference of the stated references. See [validation](VALIDATION.md), [quality audit](docs/quality-audit.md), [scope audit](docs/roadmap-audit.md) and [performance measurements](docs/performance.md).

**Limitations:** Ordinary structural solvers assume linear elasticity and small displacements, except the separately limited nonlinear pin-jointed and uniaxial material tools. Plate and shell models use documented linear formulations; GUI geometry templates are not a general solid/continuum mesher. Interior beam shear is valid only for the supported confirmed geometry. Numerical results and local yield ratios do not certify a design, capacity, safety or code compliance. Verify assumptions, units and independent references for your use case.

## Documentation and support

- [Android guide](android/README.md) · [Android 1.2.0 release notes](releases/android-v1.2.0.md) · [Windows guide](docs/windows.md) · [Persian user guide (1.0.2 PDF)](https://github.com/revengeramh/MechFEM/releases/download/windows-v1.0.2/MechFEM-User-Manual-FA-1.0.2.pdf) · [Persian text](GUIDE-FA.md) · [Python API](docs/python.md)
- [Theoretical foundation](docs/theory.md) · [Numerical verification](VALIDATION.md) · [Windows 1.2.0 release notes](releases/windows-v1.2.0.md) · [Linux 1.2.0 release notes](releases/linux-v1.2.0.md) · [Changelog](CHANGELOG.md)
- [GitHub Discussions](https://github.com/revengeramh/MechFEM/discussions) · [Report reproducible issues](https://github.com/revengeramh/MechFEM/issues) · [Contributing](CONTRIBUTING.md) · [Development roadmap](ROADMAP.md) · [Repository hygiene](docs/repository-hygiene.md) · [MIT License](LICENSE)

**Software Designer & Director:** [AmirMasouD Hadi](https://github.com/revengeramh) · امیرمسعود هادی

### Development architecture

See the [registry-driven operation architecture](docs/operation-architecture.md)
for the released architecture, compatibility boundaries and extension workflow.
