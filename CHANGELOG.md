# Changelog

All notable changes to MechFEM are documented in this file.

## 1.2.0 - registry-driven architecture and touch navigation (candidate)

- Register operations in the shared core and expose their metadata and typed inputs through the CLI, API, and generated UI without duplicating per-operation wiring.
- Organize solver, geometry, exchange, visualization, and core modules by responsibility; retain compatible public imports and existing project files.
- Add a generated analysis console, operation catalogue, and cross-interface numerical equivalence checks.
- Support two-finger pinch zoom and midpoint panning in Android Sketch without changing geometry, undo history, or existing zoom buttons. Preserve single-finger drawing and selection.
- Confirm the existing load-table scrolling and normal-stress view on a physical Honor 200.

## 1.1.1 - mobile usability and responsive motion

- Restore touch scrolling on results, dialogs and wide tables.
- Prevent overlapping stress labels and preserve the MPa scale on compact screens.
- Apply rounded controls, mobile motion and older WebView compatibility.
- Adjust desktop animation durations to 1.2 times the original timing.
- Preserve solvers, project format and the 1.1.0 Android signing certificate.

## 1.1.0 — modular cross-platform analysis and reproducibility

- Polish the desktop interface with rounded controls, subtle glass-like chrome, responsive motion feedback and reduced-motion support; engineering diagrams remain opaque.

- Consolidate canonical Python and desktop UI source for Windows, Linux and Android; retain platform adapters and existing project format.
- Add a versioned 23-action headless API and CLI, four independent structured mesh builders, local loopback/PWA and optional read-only MCP stdio.
- Add nine downloadable teaching models, live bilingual verification and independently executed CalculiX/FreeCAD checks with raw evidence.
- Validate Cholesky factorization with an independent scaled fallback when a numerical backend produces invalid results; preserve rejection of non-positive-definite inputs.
- Move the Android 64-bit release to NumPy 2.6.0 with 16 KB ELF alignment; keep legacy 32-bit NumPy 1.26.2. Both signed APKs passed native emulator acceptance. A one-time signing certificate change requires exporting projects, uninstalling earlier versions and reinstalling 1.1.0.

## 1.0.2 — stress contours and accessible result workspace

- Display sampled absolute extreme-fiber normal stress along planar beams and frames using one zero-to-global-peak MPa scale. Trusses retain uniform absolute axial stress. Red denotes the displayed maximum, not material failure.
- Place the active diagrams before the numeric tables. Results and Mohr controls remain reachable at compact desktop, tablet, phone and landscape layouts; retain the split view and full-width view.
- Retain the validated numerical solvers, signed internal forces, cross-section restrictions and explicit assumptions. Add analytical contour, responsive viewport and bilingual Android/desktop regression checks.
- Restore Android's reproducible application manifest and use a single version source for the in-app Android badge and About panel.

## 1.0.1 — stable educational and research release

- Unifies the validated 0.8/0.9 engineering roadmap, bilingual Windows application, contextual Mohr/stress workspace and Python library.
- Includes split/full-width result views, improved sketch editing, scrollable Help Center, accessible support, optional motion graphics and precise stress labels.
- Keeps scientific assumptions and limitations explicit, with analytical and Abaqus reference cases, Python/JavaScript parity and Windows acceptance gates.
- Includes an updated Persian manual, repository overview and release documentation. Software stability is not an engineering design or safety certification.

[Historical pre-release notes](docs/archive/pre-release-history.md) are retained separately.

## [0.7.1](https://github.com/revengeramh/MechFEM/releases/tag/windows-v0.7.1) · Windows

- Standardized Persian ezafe after final heh in the interface, reports and Persian guide. Added a regression test for the packaged UI.

## [0.7.0](https://github.com/revengeramh/MechFEM/releases/tag/windows-v0.7.0) · Windows

- Added bilingual, eight-step lessons from planar sketches, built-in examples and supported word problems.
- Added six model-dependent solution methods, free-body diagrams and worked reports.
- Added 90 fixed exercises, randomized practice, timed self-assessments, progressive hints and per-step grading in statics and strength of materials.
- Added numerical regression tests and an optional Edge test for lesson isolation, hints and timeout submission.

## [0.6.0](https://github.com/revengeramh/MechFEM/releases/tag/windows-v0.6.0) · Windows

- Added a bilingual Strength of Materials panel with an interactive Mohr circle, stress transformations and strain calculations, von Mises and Tresca comparisons and yield ratios.
- Added circular shafts under combined loads, thermal restraint, rectangular beam stresses and closed thin cylinders.
- Added section properties, symmetric section transfer to the planar sketch, member force import and PDF, Word and Excel reports.
- Added eight analytical regression tests to both CI and release verification.

## [0.5.0](https://github.com/revengeramh/MechFEM/releases/tag/windows-v0.5.0) · Windows

- Reused a sparse planar factorization for load edits and added a persistent numerical worker with bounded caching. [Performance measurements](docs/performance.md)
- Added dimension and direction constraints, midpoint and crossing snaps, group selection, array, mirror, move, trim, extend and redo.
- Added local draft recovery, planar .mfem files, optional shaded WebGL members and principal 3D projections.
- Added bilingual engineering reports with PDF, Word and Excel export and an optional planar stiffness appendix.

## [0.4.0](https://github.com/revengeramh/MechFEM/releases/tag/windows-v0.4.0) · Windows

- Added editable 3D space trusses and frames, nodal loading, support reactions, local end actions and CSV export.
- Added planar eigenbuckling with mesh refinement and a pinned column example.
- Compared four models with Abaqus/Standard 2023. The repository includes decks, numerical excerpts and a regression check.
- Added a bilingual welcome, optional GitHub link and a support panel.

## [0.3.0](https://github.com/revengeramh/MechFEM/releases/tag/windows-v0.3.0) · Windows

- Added persistent light, dark and motion preferences in English and Persian.
- Added feedback for sketching, solving and switching diagrams. Reduced motion starts vibration playback paused.
- Improved labels on diagonal members and deflected frames. Preserved the example selection on language changes.
- Added an Edge test covering appearance, model preservation and print colors.

## [0.2.0](https://github.com/revengeramh/MechFEM/releases/tag/windows-v0.2.0) · Windows

- Added a bilingual Windows application with mouse sketching, editable loads, member diagrams and equilibrium checks.
- Connected the sketch to modal, transient and frequency response calculations.
- Added single-load problem templates, inverse load calculation and editable image import.
- Shipped a directory-selectable installer, portable ZIP, Persian guide and SHA-256 checksums.

## [0.1.0] - Initial Release

### Added

- Finite element analysis for beams, trusses, and frames.
- Structural displacement, reaction, stress, strain, and force calculations.
- Modal analysis and natural frequency calculations.
- Transient dynamic analysis using the Newmark-beta method.
- Harmonic force generation and frequency response analysis.
- Rayleigh damping utilities.
- Structural deformation and mode shape visualization.
- Engineering examples and automated test suite.
- Validation documentation and theoretical foundation.

### Compatibility

- Python 3.9+
- NumPy 1.24+
- Optional Matplotlib support for visualization.
