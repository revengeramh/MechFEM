# MechFEM 1.0.1rc1 — unpublished Windows release candidate

This candidate supersedes the earlier withdrawn 1.0.0 distribution.
It is intended for review and validation, not public stable publication.

## Engineering
- Spatial free vibration; signed load combinations; exact simply-supported
  influence lines and moving axle trains; S-N fatigue and Miner damage.
- Geometric nonlinear and uniaxial elastoplastic trusses, MITC4 plates and
  linear flat-facet shells; see the documented validity limits.
- Reference catalog for 24 profiles and six materials; SI/US conversions,
  DXF planar centerline exchange and Abaqus INP export.
- Five newly exported Abaqus/Standard 2023 cases actually solved;
  20 nonzero comparisons agree with analytical reference within 0.00001%.

## Desktop
- New Home, recent recovery drafts, three themes, startup splash,
  resizable/collapsible panels and keyboard controls.
- Physical deformation scaling, playback speed, stress legends and
  nominal catalog profile rendering.
- PDF, Word and Excel reports for the advanced analyses; .mfem for both
  sketch editors; preserved DXF/INP extensions in native save.
- Optional stable release check and explicit checksum-verified download.

## Validation and release boundary
See the [roadmap audit](../docs/roadmap-audit.md), [numerical validation](../VALIDATION.md)
and [Windows guide](../docs/windows.md). The candidate is not a general
engineering design certification. The advanced solvers have scoped
assumptions, and actual Authenticode signing requires an authorized
publisher certificate. No automatic unsigned execution is performed.
