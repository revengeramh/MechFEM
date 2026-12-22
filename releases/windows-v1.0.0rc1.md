# MechFEM 1.0.0rc1 · Windows x64

Release candidate for the first stable educational and research release. This
candidate retains the documented linear-elastic, small-displacement scope:
planar and space trusses and frames, in-plane eigenbuckling, planar vibration
and dynamics, strength-of-materials tools, and bilingual instruction.

## Changes since Windows 0.7.1

- Independent checks compare all nine planar teaching models in the JavaScript
  and Python solvers; the existing four Abaqus/Standard benchmarks remain.
- The average-acceleration Newmark method has independent energy, convergence
  and damped-response tests; modal mass normalization and invalid dynamic
  inputs are checked.
- The editor saves versioned project files and still reads legacy unversioned
  files. Unsupported versions are rejected without overwriting the open project.
- Integration tests exercise actual save/reopen, English/Persian report exports,
  and the native executable. Windows CI validates both the installer and portable
  ZIP on a fresh hosted runner, including file checksums and uninstall behavior.
- The Python wheel and source package are tested as installed distributions,
  including analytical examples without optional visualization dependencies.

## Install and test

Windows x64, .NET Framework 4.8 and WebView2 Runtime are required. The installer
is unsigned. Verify the SHA256 checksums before running it. Python is bundled.
For the portable ZIP, extract the entire folder before running MechFEM.exe.

For a quick check, choose Bridge truss. At a 2 m depth, the upper chord DE should
carry 11.25 kN compression; vertical displacement of B is −0.09656 mm and each
vertical support reaction is 7.50 kN. Change both D and E to Y = 1 m: expect
22.50 kN compression and −0.23976 mm at B. Save, reopen, and export a report.
See the Windows guide and validation documentation.

## Limitations

This is a release candidate, not an engineering design certification. It does
not implement nonlinear materials or geometry, continuum or shell elements,
out-of-plane or local buckling, or design-code compliance. The graphical editor
uses a shared symmetric cross-section and its documented size limits; self-weight
must be entered as load. Dynamic settings/results are not stored in planar
project files. Results must be independently checked before use in design.
