# MechFEM

**Source version: 1.0.1rc6 (release candidate; not a public release).** The candidate supersedes the withdrawn 1.0.0 publication. Published Windows and PyPI distributions may have different versions. See the [roadmap audit](docs/roadmap-audit.md) and [candidate notes](releases/windows-v1.0.1rc6.md).

**Sketch a structure, solve it and check the numbers.** MechFEM pairs a bilingual Windows app with a Python finite element library. Explore 2D and 3D trusses and frames, planar and spatial vibration, load combinations, fatigue, nonlinear pin-jointed bars, linear plate bending and flat-facet shells.

[![Tests](https://github.com/revengeramh/MechFEM/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/revengeramh/MechFEM/actions/workflows/tests.yml)
[![Windows release](https://img.shields.io/github/v/release/revengeramh/MechFEM?filter=windows-v*)](https://github.com/revengeramh/MechFEM/releases)
[![License](https://img.shields.io/badge/license-MIT-17665e)](LICENSE)

**[Download for Windows](https://github.com/revengeramh/MechFEM/releases)** · [Try the Python example](#run-the-same-case-in-python) · [Verification](VALIDATION.md) · [راهنمای فارسی](GUIDE-FA.md)

**Verified rc6 development candidate:** [Windows installer and portable ZIP](https://github.com/revengeramh/MechFEM/actions/runs/51219930032/artifacts/17615222059) · [Python wheel/sdist](https://github.com/revengeramh/MechFEM/actions/runs/51219929970/artifacts/17615204189) · [Actual UI captures](https://github.com/revengeramh/MechFEM/actions/runs/51219930032/artifacts/17615940748). The binaries were built from engineering source commit `d46e95101f7d`; no stable publication or publisher signature is claimed.

![Actual Windows Edge rc6: split moment result workspace](docs/images/rc6-results.png)

![Full-width moment result detail](docs/images/rc6-large.png)

<table>
<tr><td><img alt="Persian sketch" src="docs/images/rc6-sketch-fa.png"></td><td><img alt="Member Mohr circle and stress" src="docs/images/rc6-mohr.png"></td></tr>
<tr><td align="center">Persian drawing workspace</td><td align="center">Member stress and Mohr circle</td></tr>
<tr><td><img alt="Modal analysis" src="docs/images/rc6-modal.png"></td><td><img alt="Model guide" src="docs/images/rc6-model-guide.png"></td></tr>
<tr><td align="center">Modal analysis</td><td align="center">Contextual model guide</td></tr>
</table>

![Scrollable searchable Help Center](docs/images/rc6-help-scroll.png)

[Windows acceptance](https://github.com/revengeramh/MechFEM/actions/runs/51219930032): all 12 jobs passed, including 439 Python, 43 JavaScript numerical and 30 Windows Edge interaction tests. [Package validation](https://github.com/revengeramh/MechFEM/actions/runs/51219929970) passed separately. The interface uses B Nazanin for Persian glyphs and Times New Roman for Latin script with available installed fonts. The rc6 review preserves a valid labeled extreme-fiber preview when rectangular geometry is inconsistent, offers explicit actual section dimensions and re-solve, makes all Help Center topics vertically scrollable, places three support shortcuts below the prominent header label, and adds optional visible motion and precise stress labels. Full-width and split results are both verified.

[Four earlier Abaqus/Standard 2023 comparisons](docs/abaqus/) cover 28 values; [five additional exported models](docs/abaqus/exported/README.md) were actually solved in Abaqus/Standard 2023 and compared against 20 nonzero analytical results (largest relative difference below 0.00001%). Decks, numerical references and reproduction checks are included. The comparison does not imply validation of every solver or arbitrary Abaqus model.

## Canvas-first CAD workspace

Use the Sketch, Model, Analysis and Advanced command tabs, searchable command field and structure tree. The persistent Results toolbar above the canvas opens reactions, axial force, shear, bending moment, deformation, stress and equilibrium in a dedicated side-by-side workspace. Select Back to sketch to return to the property tree, or Large details for a full-width result workspace. Split view restores the drawing alongside the results. Model guide is a compact independent dialog. The searchable bilingual Help Center wraps long text and tables. Planar normal modes include mode navigation, visual amplitude, playback speed and undeformed reference visibility.

## Learn & test · 0.7.0

[Follow a worked solution](docs/windows.md#learn--test) from a free-body diagram to an equilibrium check. Try the bridge with **Joints** and **Sections**, or choose **Virtual work** to calculate a joint displacement. The original sketch stays intact.

![Bridge truss with joint equilibrium and reaction forces](docs/images/learning.png)

**Question bank** offers 90 fixed exercises across 18 templates and three difficulty levels. **Exam** generates new numerical variants, gives progressive hints and grades each answer field. Export lessons and score reports to PDF, Word or Excel.

## Strength of Materials

[Explore the new tools](docs/windows.md#strength-of-materials) for plane stress, strain, shaft torsion, thermal restraint, rectangular beams, pressure vessels and section properties. Rotate the axes on an interactive Mohr circle and compare von Mises and Tresca yield ratios at a point.

![Mohr circle for a plane stress example with principal stresses of 100 and 0 MPa](docs/images/strength.png)

**Try it** · Open **Strength of Materials → Mohr circle**. With σx = 80, σy = 20 and τxy = 40 MPa, set θ to 45°. The new x face carries 90 MPa normal stress and −30 MPa shear. Rotate to 26.565° to bring shear close to zero.

**Sketch and reports** · [Dimension and constrain a sketch](docs/windows.md#precision-sketching), recover local drafts and [export PDF, Word or Excel reports](docs/windows.md#engineering-reports). Changing loads on a 100-node test frame took 5.49 ms per solve, down from 21.34 ms in our local benchmark. [Reproduce the measurement](docs/performance.md).

## Expanded engineering and desktop tools

The refined sketch workspace groups engineering commands, allows view-only
pan and zoom, and follows selected-member results. The contextual stress
panel integrates the live solver's N/V/M with Mohr circle, normal-stress
distribution and optional confirmed rectangular-section shear. A searchable
offline Help Center is built from the full bilingual manuals. See
[quality audit](docs/quality-audit.md), [Windows guide](docs/windows.md) and
[Persian manual](GUIDE-FA.md).


- Spatial free vibration with consistent mass, signed load-combination
  envelopes, exact simply-supported influence lines and moving axle trains,
  uniaxial S-N fatigue with Miner damage, stable-path corotational truss and
  isotropic elastoplastic material response.
- MITC4 plate bending and Q4/MITC4 linear faceted shell analysis. The
  Windows dialogs use specified template geometries; Python permits
  valid element meshes. See [numerical validation](VALIDATION.md).
- Reference material and section data, SI and US customary input
  conversion, planar DXF centerline exchange and Abaqus INP export.
- Home and recent recovery drafts, three appearance palettes, resizable
  panels, physical deformation scale and playback, stress legends,
  nominal catalog profile rendering, and PDF/Word/Excel reports for the
  seven advanced analyses. Windows can check stable releases and verify a
  downloaded setup's SHA-256 without executing it.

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

**Scope.** The ordinary beam, frame, truss, plate and shell models assume linear elasticity and small displacements. The separate nonlinear truss solver models rotating pin-jointed bars with small axial strains and an optional uniaxial isotropic-hardening law; it does not model general nonlinear frame/shell behavior or limit-point crossing. Buckling is a linearized in-plane estimate. Forced dynamics uses the 2D sketch; spatial free vibration is supported separately. The Windows sketch editors use shared section properties with up to 100 nodes and 300 members, and self-weight must be entered explicitly. No design-code approval, capacity or safety certification is implied.

[Theory](docs/theory.md) · [Python guide](docs/python.md) · [Examples](examples/) · [Windows guide and build](docs/windows.md) · [Change log](CHANGELOG.md) · [Report an issue](https://github.com/revengeramh/MechFEM/issues)

**Software Designer & Director** · [AmirMasouD Hadi](https://github.com/revengeramh) · امیرمسعود هادی

[MIT License](LICENSE)
