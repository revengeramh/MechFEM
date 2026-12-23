# MechFEM 1.0.1rc5 — unpublished usability refinement

- Large details gives the entire canvas workspace to result details; Split view restores the drawing and results together.
- Persian interface glyphs use installed B Nazanin, Latin text and digits use Times New Roman, with readable system fallbacks. No font files are redistributed.
- Persian guide version numbers use ordinary period separators.
- Support and the update badge remain visible in the main header.
- Optional short ribbon and result transitions respect reduced-motion preferences.

Scientific algorithms and result values are unchanged. Verify exact Windows UI and numerical acceptance evidence before publication.

## Verified engineering source

Commit `f17edb339811837ca7a3e24dba8c671302040e2e`. [Windows and numerical tests](https://github.com/revengeramh/MechFEM/actions/runs/51216165710) passed all 12 jobs (439 Python, 43 JS numerical, 30 real Windows interaction tests) and [package validation](https://github.com/revengeramh/MechFEM/actions/runs/51216165707) passed. [Windows candidate](https://github.com/revengeramh/MechFEM/actions/runs/51216165710/artifacts/17614341149), [Python distributions](https://github.com/revengeramh/MechFEM/actions/runs/51216165707/artifacts/17614241185), [UI captures](https://github.com/revengeramh/MechFEM/actions/runs/51216165710/artifacts/17612668967). An independent local Windows check confirmed actual installed B Nazanin Persian glyphs and Times New Roman Latin glyphs, and result panel widths about 656 px split / 1416 px expanded at 1440 px viewport. The docs-only commit follows this engineering build; stable publication is not claimed.
