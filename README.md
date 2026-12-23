# MechFEM

**Open-source computational mechanics and finite element analysis · Windows + Python**

> **Release status:** The 1.0.0 public distribution was withdrawn. The validated 1.0.1rc3 candidate is available as a development artifact, not a public stable release. The default branch remains a historical source snapshot; current engineering development is on [the development branch](https://github.com/revengeramh/MechFEM/tree/doobi/engineering-0.8). Check package/release metadata before installing.

**Sketch a structure, solve it and check the numbers.** MechFEM pairs a bilingual Windows app with a Python finite element library. Explore 2D and 3D trusses and frames, beam diagrams, in-plane buckling and planar vibration.

[![Tests](https://github.com/revengeramh/MechFEM/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/revengeramh/MechFEM/actions/workflows/tests.yml)
[![Windows release](https://img.shields.io/github/v/release/revengeramh/MechFEM?filter=windows-v*)](https://github.com/revengeramh/MechFEM/releases)
[![License](https://img.shields.io/badge/license-MIT-17665e)](LICENSE)

**[Published Windows downloads](https://github.com/revengeramh/MechFEM/releases)** · [PyPI package](https://pypi.org/project/mechfem/) · [Try the Python example](#run-the-same-case-in-python) · [Verification](VALIDATION.md) · [راهنمای فارسی](GUIDE-FA.md)

<a href="docs/bridge-depth.md">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/bridge-dark.png">
    <img alt="Bridge truss in MechFEM. The top chord carries 11.25 kN in compression under a 15 kN midspan load." src="docs/images/bridge.png">
  </picture>
</a>

## Development candidate — 1.0.1rc3

The candidate passed its 12-job test workflow (439 Python tests, 43 JavaScript numerical tests and 28 real Windows Edge UI tests), clean wheel/sdist installation, and native Windows installer and portable acceptance. It is an **unsigned review build**, not a stable public release. The candidate includes spatial modal analysis, nonlinear truss and uniaxial elastoplastic material response, MITC4 plate bending, linear faceted shells, load combinations, moving loads and fatigue. It also includes professional reports, project recovery, nominal catalog-profile rendering and DXF/Abaqus exchange. Methods have explicit scope limits and are not certified for engineering design.

| Explore the candidate | Evidence |
|---|---|
| [Windows build and portable ZIP](https://github.com/revengeramh/MechFEM/actions/runs/51207652737/artifacts/17609318509) | [Windows and numerical tests](https://github.com/revengeramh/MechFEM/actions/runs/51207652737) |
| [Python wheel and source candidate](https://github.com/revengeramh/MechFEM/actions/runs/51207652625/artifacts/17611096011) | [Package validation](https://github.com/revengeramh/MechFEM/actions/runs/51207652625) |
| [Full roadmap and limitations](https://github.com/revengeramh/MechFEM/blob/doobi/engineering-0.8/docs/roadmap-audit.md) | [Five additional actual Abaqus-export comparisons](https://github.com/revengeramh/MechFEM/blob/doobi/engineering-0.8/docs/abaqus/exported/README.md) |
| [Windows guide](https://github.com/revengeramh/MechFEM/blob/doobi/engineering-0.8/docs/windows.md) | [Persian user guide](https://github.com/revengeramh/MechFEM/blob/doobi/engineering-0.8/GUIDE-FA.md) |
| [Actual Windows UI screenshots](https://github.com/revengeramh/MechFEM/actions/runs/51207652737/artifacts/17610053020) | [Quality audit](https://github.com/revengeramh/MechFEM/blob/doobi/engineering-0.8/docs/quality-audit.md) |

The canvas-first CAD workspace includes a tabbed CommandManager, command search, a structure tree and property panel, pan/zoom/snap, live length and angle feedback, direct load/restraint actions and independently docked results. Member-point Mohr plots, stress summaries and sliders stay with the solved member. Normal mode playback has mode navigation, visual amplitude/speed and reference shape controls. The English and Persian interfaces were checked in actual Windows Edge, including geometry-to-solve cantilever validation and restored-language canvas fit. Searchable offline Help is included. The links below document the historical default-branch workflow; see the development branch for candidate capabilities.

[Light view](docs/images/bridge.png) · [Dark view](docs/images/bridge-dark.png) · [Theme and motion controls](docs/windows.md#appearance)

[Four comparisons with Abaqus/Standard 2023](docs/abaqus/) cover 28 values from a bridge, a space truss, a 3D cantilever and a pinned column. The input decks, numerical excerpts and Python checks are included.

## Learn & test · 0.7.0

[Follow a worked solution](docs/windows.md#learn--test) from a free-body diagram to an equilibrium check. Try the bridge with **Joints** and **Sections**, or choose **Virtual work** to calculate a joint displacement. The original sketch stays intact.

![Bridge truss with joint equilibrium and reaction forces](docs/images/learning.png)

**Question bank** offers 90 fixed exercises across 18 templates and three difficulty levels. **Exam** generates new numerical variants, gives progressive hints and grades each answer field. Export lessons and score reports to PDF, Word or Excel.

## Strength of Materials

[Explore the new tools](docs/windows.md#strength-of-materials) for plane stress, strain, shaft torsion, thermal restraint, rectangular beams, pressure vessels and section properties. Rotate the axes on an interactive Mohr circle and compare von Mises and Tresca yield ratios at a point.

![Mohr circle for a plane stress example with principal stresses of 100 and 0 MPa](docs/images/strength.png)

**Try it** · Open **Strength of Materials → Mohr circle**. With σx = 80, σy = 20 and τxy = 40 MPa, set θ to 45°. The new x face carries 90 MPa normal stress and −30 MPa shear. Rotate to 26.565° to bring shear close to zero.

**Sketch and reports** · [Dimension and constrain a sketch](docs/windows.md#precision-sketching), recover local drafts and [export PDF, Word or Excel reports](docs/windows.md#engineering-reports). Changing loads on a 100-node test frame took 5.49 ms per solve, down from 21.34 ms in our local benchmark. [Reproduce the measurement](docs/performance.md).

## What happens when the truss gets shallower?

The **Bridge truss** example spans 6 m. A pin and roller support a 15 kN downward load at midspan. Keep the span, load and member sections fixed, then change the height of joints D and E together.

| Truss depth | Compression in DE | Downward movement at B | Vertical reaction at each support |
|---:|---:|---:|---:|
| 2.0 m | 11.25 kN | 0.09656 mm | 7.50 kN |
| 1.5 m | 15.00 kN | 0.13114 mm | 7.50 kN |
| 1.0 m | 22.50 kN | 0.23976 mm | 7.50 kN |

Halving the depth doubles the top chord force. The same bending moment must be resisted with half the lever arm. The supports still carry equal shares of the load.

[Follow the section cut and virtual work calculation](docs/bridge-depth.md) or [inspect the Python implementation](examples/bridge_depth.py). The app shows tension in blue and compression in orange.

## Try the Windows app

Download the [installer or portable ZIP](https://github.com/revengeramh/MechFEM/releases). For the portable version, extract the entire folder before launching **MechFEM.exe**. Windows x64, .NET Framework 4.8 and WebView2 Runtime are required. Python is bundled.

1. Choose **Bridge truss** and open **Axial**. Check the sign and magnitude of the force in DE.
2. Select D and E in turn. Set each Y coordinate to 1 m, then compare the forces and the **Deflection** table with the last row above.
3. Select **Report** to export the sketch, axial forces, displacements and equilibrium check. The **Forces** sheet in Excel contains the signed member forces.
4. Open **Vibration & dynamics** to explore mode shapes, frequency response or a transient load. Set the density and excitation separately.

Choose **3D analysis** to rotate and edit a space truss or frame. Choose **Buckling** to compare a pinned column against Euler’s solution or use a compressed planar frame. [View a solved space frame](docs/images/space-frame.png) or [read the analysis guide](docs/windows.md#3d-analysis).

You can also [start from a photo or a word problem](docs/windows.md). Review the interpreted loads and restraints before solving. Online image recognition is optional and sends the selected image to an external API after confirmation.

## Run the same case in Python

From a terminal with Python 3.9+ and Git installed, run the following commands in a fresh virtual environment.

```sh
git clone https://github.com/revengeramh/MechFEM.git
cd MechFEM
python -m pip install .
python -m examples.bridge_depth
```

The example checks three depths against independent calculations and prints signed forces and displacements. The core solver requires NumPy. Matplotlib is optional.

## Explore the engineering

| Question | Implementation | Check |
|---|---|---|
| How does a space frame twist? | [3D frame solver](src/mechfem/advanced.py) | [Abaqus cantilever](docs/abaqus/cantilever.inp) |
| When does a column buckle? | [Planar buckling](src/mechfem/advanced.py) | [Effective lengths and convergence](tests/test_advanced.py) |
| How does a point load bend a beam? | [Euler–Bernoulli beam](src/mechfem/beam.py) | [Cantilever solution](VALIDATION.md#2-beam-element-validation) |
| Which truss members carry compression? | [Truss solver](src/mechfem/truss.py) | [Bridge benchmark](docs/bridge-depth.md) |
| What changes when the excitation frequency varies? | [Modal analysis](src/mechfem/modal.py) and [dynamic response](src/mechfem/dynamics.py) | [Frequency and time-domain tests](tests/test_windows_engine.py) |

The Windows interface uses a [JavaScript planar static solver](src/mechfem/studio.html) and calls [Python for 3D statics, buckling and dynamics](windows/engine.py). The bridge case exercises both the Windows static implementation and the separate Python truss solver.

**Scope.** The models assume linear elasticity and small displacements. Buckling is a linearized in-plane estimate. Dynamics uses the 2D sketch. The Windows interface uses one uniform symmetric section and accepts up to 100 nodes and 300 members. Self-weight must be entered as a load. An eigenvalue does not establish a safe working load. Pointwise yield comparisons are separate from the linear solver. No plastic redistribution or design-code checks are included.

[Theory](docs/theory.md) · [Python guide](docs/python.md) · [Examples](examples/) · [Windows guide and build](docs/windows.md) · [Change log](CHANGELOG.md) · [Report an issue](https://github.com/revengeramh/MechFEM/issues)

**Software Designer & Director** · [AmirMasouD Hadi](https://github.com/revengeramh) · امیرمسعود هادی

[MIT License](LICENSE)
