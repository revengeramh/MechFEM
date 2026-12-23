# Engineering roadmap and scope — 1.0.1

Version 1.0.1 unifies the Windows application and Python package within the scopes documented below. Earlier development milestones are retained for transparency.

## 0.5 — Performance and sketching

| Requested feature | Delivered and verified | Boundary |
| --- | --- | --- |
| Sparse solver | Sparse planar assembly and scaled skyline Cholesky; reused factorization | Windows planar sketch; more advanced Python models currently use dense systems |
| Responsiveness / multithreading | Native background numerical worker; viewport updates via animation frames; WebGL rendering | No claim of parallel factorization of every solver |
| Cache / permanent engine | Persistent JSON worker, bounded successful-result cache | 12 entries / 8 MiB serialized cache, not total process memory |
| Recovery | Ten local drafts spanning planar/spatial models; home recovery shelf | Permanent project saves remain separate |
| GPU | WebGL depth-tested members and catalog profile meshes, wireframe fallback | Performance depends on hardware; no GPU numerical solve |
| Smart snap, dimension, direction constraints | Endpoint/midpoint/intersection, dimension editing, horizontal/vertical/parallel/perpendicular rules | Existing members can be split when placing an explicit joint |
| Length/angle, mirror, trim, extend, array | Precise operations and geometric group movement | Trim/extend require an unconstrained free/unloaded end |
| Group selection, context menu, undo/redo | Mouse selection and keyboard shortcuts | Undo/redo for planar model; 3D uses separate recovery |
| View cube, live coordinates | Principal 3D views, orbit, raw pointer and snapped target coordinates | 3D is an independent editor |

See [performance measurements](performance.md), [precision sketching](windows.md#precision-sketching), the native engine tests and Edge integration.

## 0.6 — Strength of materials

Mohr circle, von Mises, Tresca, yield ratios, circular shaft torsion and
combined loading, thermal restraint, rectangular beam bending/shear,
thin-cylinder stress and geometric section designer are delivered with
formula steps and analytical tests. Section transfers are restricted to
supported symmetric planar shapes. Pointwise yield ratios and stress
calculator results are not design-code safety approvals.

## 0.7 — Learning and reporting

- FBD, unknowns, determinacy count, equilibrium, substitution, solution,
  diagrams and balance checks. Six methods: stiffness, joints, sections,
  virtual work, Castigliano, direct integration; availability depends on
  model and assumptions.
- Ninety reproducible exercises in 18 topics, randomized variants,
  easy/medium/hard levels, timed or untimed exams, step hints and numerical
  grading/feedback.
- Branded title block, project/analyst fields, diagram, formulas, steps,
  checks, result tables and optional planar stiffness appendix. PDF, Word
  and Excel reports; seven advanced analysis modes also have their own
  report data. The optional K appendix is presently planar, not a complete
  stiffness dump for every analysis. Archived UI tests verify real Office
  table values and native PDF generation.

## 0.8 / 0.9 — Engineering

| Analysis | Delivered scope | Verification |
| --- | --- | --- |
| 3D modal | Consistent-mass truss/frame free vibration, normalized modes and overlay | Axial, torsional and bending frequency benchmarks |
| Load combinations | Defined independent cases and signed min/max governing combinations | Linear superposition, equilibrium, unchanged sketch |
| Influence and moving loads | Simply-supported unit-load ordinates and quasi-static train envelope | Closed-form and exact axle-event cases |
| Fatigue | Uniaxial S-N log-log interpolation, optional tensile Goodman and Miner damage | Analytical comparisons; no extrapolation/cycle counting |
| Geometric nonlinear | Corotational pin-jointed bars, stable load path | Exact equilibrium, tangents and rigid-motion checks |
| Material nonlinear | Uniaxial isotropic elastoplastic bars, reverse loading and history | Consistency, unloading and plastic strain tests |
| Plates | MITC4 Reissner–Mindlin linear bending; Python meshed models, GUI rectangular templates | Patch tests, energy, mesh convergence; tested 16×16 sine cases <0.3% center-deflection error |
| Shells | Linear Q4 membrane + MITC4 flat-facet bending/shear; Python valid meshes, GUI cylinder/folded templates | Rigid modes, flat plate, folded patch, cylinder discrete reference and <0.5% smooth-reference error at 32 facets |

The model scope is intentionally explicit. General nonlinear frames,
general plasticity/shell instability, design-code checks and arbitrary
continuum elements are not claimed. See [validation](../VALIDATION.md).

## Next-generation interface and product workflow

| Requested feature | Delivered | Boundary |
| --- | --- | --- |
| Home, recent projects, example library | Home cards, recent recovery drafts and examples | Draft entries are local recovery records, not a filesystem-wide recent-file scan |
| Splash, themes, customization | Native marquee on runtime startup; Midnight, Graphite, Ivory; persisted preferences | No fake startup delay |
| Collapsible/resizable panels, shortcuts | Independent inspector sizes and collapse state; accessible keyboard divider and shortcuts | Divider hidden on narrow screens |
| Deformation animation, legend | Actual/custom/auto scale with playback speed, signed modal overlay, calibrated planar normal and 3D axial stress | Static animation is visualization, not a time-history analysis |
| Real 3D section rendering | Nominal dimensions from explicitly chosen catalog profiles and matching section properties | Sharp-corner rolled approximations, discretized CHS, no guessed geometry or connection solids |
| Standard project file | Versioned .mfem for 2D and 3D, legacy JSON support | Recovery distinct from intentional save |
| Material/section library | 24 nominal IPE/HEB(IPB)/UPN(UNP)/SHS/CHS records and six reference materials | Axis/section restrictions enforced; no design resistance claims |
| SI/Imperial | Dimension-checked converter and alternate input editor | Canonical metric storage, not a global label-only switch |
| DXF | ASCII LINE and straight polyline import/preview/export, explicit units | Planar centerline exchange, not arbitrary CAD geometry or load metadata |
| Abaqus INP | SI exported T2D2/T3D2/B23/B33 models; uniform true DLOAD, opt-in equivalent nodal loads for varying loads | Five actually solved Abaqus 2023 decks with 20 nonzero compared results, max relative difference <0.00001%; not arbitrary Abaqus interoperability |
| Update check and delivery | Automatic optional stable-release check + user-selected, checksum-verified installer download | Native local fixture tests; live network behavior depends on GitHub reachability. No unsigned automatic execution |
| Digital signature | Opt-in Authenticode signing and verification path, explicit unsigned-publication gate | Actual trusted publisher signing is **pending a valid authorized credential**. No signature is claimed for unsigned distributions |

## Integrated engineering workspace

The workspace includes live member-point stress and Mohr circle, signed
stress diagrams, organized sketch controls, non-editing pan/zoom and
offline searchable bilingual Help, independent vertical scrollports, a full-width/split results dock, optional decorative motion, and clearly labeled stress types. See [quality audit](quality-audit.md).

## Release gate

- Run the full Python 3.9–3.15 and Windows matrix, independent Python/JS
  parity, actual Edge interaction and Office archive checks.
- Build x64 installer and portable distribution; verify on a fresh runner,
  installed/portable executables, checksums and safe uninstallation.
- Build and install wheel/sdist separately; run analytical smoke checks.
- Review scoped methods, original and exported Abaqus references, and
  actual release artifacts before publication.
- For a signed public distribution, configure a trusted authorized signing
  credential and run the signed verification path. If an unsigned release
  is knowingly chosen, it must be explicitly permitted.

The supplied benchmarks and checks establish behavior only for the
reported configurations. Further broad independent solver validation is
appropriate before professional engineering-design use.
