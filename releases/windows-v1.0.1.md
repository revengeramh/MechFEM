# MechFEM 1.0.1 · Windows x64 and Python

A bilingual computational mechanics and finite element analysis application and Python library for education and research. The release includes the full verified engineering workspace and the final accessibility/usability refinements.

## Engineering capabilities

- 2D beam, truss, frame and 3D truss/frame static analysis; equilibrium, normal/axial stresses, deflection, buckling, modal and dynamic analysis.
- Live member-point Mohr circle and stress distribution. Rectangular interior shear requires a consistent, explicitly confirmed geometry; an incompatible section retains a labeled outer-fiber preview and never enables an invalid report.
- Spatial free vibration, load combinations, simply supported influence lines/moving loads, uniaxial fatigue, geometric and material nonlinear pin-jointed bars, MITC4 plate bending and linear faceted shell analysis.
- CAD-style sketch, full-width and split results, bilingual help, reference section/material catalog, SI/US input, DXF and Abaqus INP export, learning and reports.
- Prominent support, optional decorative motion, B Nazanin/Times New Roman system fonts when installed, and clear physical stress labels.

## Install on Windows

Run `MechFEM-Setup.exe` or extract the entire `MechFEM-Portable.zip` and open `MechFEM.exe`. Windows x64, .NET Framework 4.8 and Edge WebView2 Runtime are required; Python is bundled. Compare the downloaded binaries with `SHA256SUMS.txt`. A checksum verifies file integrity, not the publisher's identity. Check the Authenticode signature separately; the 1.0.1 Windows distribution is unsigned and Windows may show a publisher warning.

## Python

```sh
python -m pip install mechfem==1.0.1
python -m pip install "mechfem[visualization]==1.0.1"
```

## Verification and limits

The release workflow verifies the exact source version and builds, checks the numerical and UI regression suites, verifies native executables and tests the distribution on a fresh Windows runner. The independent Python package workflow validates and installs the wheel and source distribution. See [VALIDATION.md](https://github.com/revengeramh/MechFEM/blob/main/VALIDATION.md) and [the scope audit](https://github.com/revengeramh/MechFEM/blob/main/docs/roadmap-audit.md). Results are limited to the documented model assumptions, and MechFEM is not a design-code or structural-safety certification.

MIT license. Software Designer & Director: AmirMasouD Hadi.

## User resources

- [Persian user manual — PDF](https://github.com/revengeramh/MechFEM/releases/download/windows-v1.0.1/MechFEM-User-Manual-FA-1.0.1.pdf)
- [Software overview — Full HD MP4](https://github.com/revengeramh/MechFEM/releases/download/windows-v1.0.1/MechFEM-1.0.1-Overview.mp4)
