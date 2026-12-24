# Changelog

All notable changes to MechFEM are documented in this file.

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

### Historical pre-release iterations

## 1.0.1rc6 · review fixes

- Keep a clearly labelled valid extreme-fiber stress diagram when the requested rectangular-section geometry is inconsistent. Do not calculate invalid interior shear; allow explicit actual section dimensions and re-solve.
- Independent vertical scrollports for all Help Center topics and article text.
- Move prominent two-row Support to the visual right of appearance settings with Telegram, Email and GitHub shortcuts.
- Add optional animated schematic, result-card reveal and visible interaction feedback; no result interpolation.
- Label axial and outer-fiber normal stresses with their physical meaning and MPa values.

## 1.0.1rc5 · usability refinement

- Use installed B Nazanin for Persian text and native digits, Times New Roman for Latin script and digits throughout both interfaces.
- Make Large details use the full results workspace; Split view visibly restores the drawing alongside results.
- Use periods instead of Persian decimal separators in historical version numbers in the Persian guide.
- Move Support and the update badge into the always-visible application header.
- Add optional subtle ribbon, result, model-guide and solved-status transitions without changing engineering state.

## 1.0.1rc4 · results-workspace candidate

- Moved static result commands above the drawing, with a dedicated side-by-side results workspace, expanded Mohr details and one-click return to the sketch.
- Moved model-specific help into its own dialog; responsive searchable help with wrapped text and tables.
- Added bilingual compact-window acceptance coverage without changing mechanical calculations.

## 1.0.1rc3 · CAD usability candidate

- Canvas-first workspace with tabbed command manager, command search, model tree and docked results.
- Rapid contextual member-point stress controls, principal-result summary and compact plots with expandable numeric details.
- Planar normal mode playback uses persistent SVG paths, selectable modes, normalized amplitude/speed and reference toggle.
- Engineering solvers and sign conventions unchanged. Windows acceptance and release artifacts must be checked before approval.

## 1.0.1rc2 · refinement candidate

- Reorganized sketch commands into a responsive ribbon, with viewport pan,
  grid visibility, persistent ribbon state, resizable drawing space and
  contextual member shortcuts.
- Added live member-point Mohr circle, signed normal/shear stress, optional
  yield ratios, stress distribution, station marker and report exports.
  Interior shear is allowed only for explicitly confirmed consistent
  rectangular geometry; no copied or guessed member forces.
- Added comprehensive bilingual offline searchable Help, F1 and contextual
  guidance, detailed tutorials and troubleshooting.
- Added analytical/interaction checks, corrected tiny-view grid behavior,
  updated repository release status and added actual Windows UI preview
  capture. No stable publication or publisher signature is claimed.

## 1.0.1rc1 · release candidate

- Completed the expanded 0.8/0.9 engineering roadmap within the documented scopes: spatial consistent-mass modal analysis, load combinations, exact moving-load envelopes, stress-life fatigue, geometric and uniaxial material nonlinearity, MITC4 plate bending and linear faceted shells.
- Added reference section/material catalog, SI and US customary conversion/input editing, planar DXF interchange and Abaqus INP export. Actually solved five exported cases in Abaqus/Standard 2023; all 20 nonzero compared results agreed with analytical references within 0.00001%.
- Added Home, three persistent palettes, native animated splash, collapsible/resizable model panels, actual-scale deformation animation and legends, nominal physical catalog section geometry and expanded professional reports.
- Standardized 2D/3D .mfem project extension, preserving legacy JSON; corrected native DXF/INP save names.
- Added optional startup update check, user-requested checksum-verified installer download, and opt-in Authenticode signing workflow. Actual publisher signing requires a trusted credential and is not claimed for this candidate.
- Retained separate explicit publication gates and added a [roadmap audit](docs/roadmap-audit.md).

## 1.0.0 · withdrawn publication, historical source milestone

- Stabilized the existing documented educational and research workflow.
- Retains the validated numerical methods and versioned project format from 1.0.0rc1.
- Windows and Python distributions share a source version and explicit, separate
  release gates. This marks a stable software interface, not a design certification.

## 1.0.0rc1 · release candidate

- Added independent JS/Python planar solver parity, transient verification,
  and stricter dynamic input validation.
- Versioned 2D and 3D project files; retained loading of legacy JSON files.
- Added real UI roundtrip and bilingual report export tests, native executable
  smoke checks, fresh-runner installer/portable acceptance, and installed
  wheel/sdist analytical checks.
- Unified application, report, and installer version metadata, and made both
  release workflows explicitly opt in to publication.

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
