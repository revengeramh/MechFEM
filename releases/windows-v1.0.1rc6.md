# MechFEM 1.0.1rc6 — unpublished review fixes

- Incompatible rectangle properties never silently erase valid point-stress information or enable an invalid rectangular shear report. An explicit extreme-fiber preview and actual width/depth editor are available.
- Scroll the complete help list and the article independently.
- Prominent two-row Support is to the right of appearance settings with direct contact links.
- Optional animated engineering illustration and stronger visual transitions are decorative and do not interpolate solved results.
- Stress diagrams, tables and reports identify absolute normal/axial stress and distinguish them from shear and equivalent stress.

Engineering algorithms and verification assumptions are preserved. Verify the candidate before public release.

## Verified candidate evidence

All 12 test jobs passed on engineering source commit `d46e95101f7da6a17876a1376291c03bcf93855e`: 439 Python, 43 JavaScript numerical and 30 composed Windows UI tests, plus native installer/portable acceptance on a fresh runner. Package wheel/sdist validation passed separately.

- [Windows candidate](https://github.com/revengeramh/MechFEM/actions/runs/51219930032/artifacts/17615222059)
- [Python candidate](https://github.com/revengeramh/MechFEM/actions/runs/51219929970/artifacts/17615204189)
- [Verified UI screenshots](https://github.com/revengeramh/MechFEM/actions/runs/51219930032/artifacts/17615940748)

This candidate remains unsigned and is not a public stable release.
