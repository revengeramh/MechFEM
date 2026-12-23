# Contributing to MechFEM

Contributions that improve numerical reproducibility, usability, documentation and tests are welcome. Work within the existing MIT license. Keep model assumptions and supported units explicit.

1. Create a branch from `main` and install the project with `python -m pip install -e ".[test,visualization]"`.
2. Run `python -m pytest -q`. For changes to the planar studio also run `node --test tests/studio.test.cjs tests/photo.test.cjs tests/strength.test.cjs tests/academy.test.cjs tests/project-format.test.cjs` and `python tests/check_solver_parity.py`.
3. For Windows interface changes run `python windows/compose.py`, use the Windows tests documented in `docs/windows.md`, and verify both languages, narrow layouts and numerical output rather than relying only on screenshots.
4. Provide a small reproducible model, independent analytical or numerical reference, tolerance, sign convention and units for changes to engineering solvers. Document unsupported conditions instead of silently approximating them.
5. Keep generated binaries and private credentials out of commits. Use pull requests and explain the tests and any limitations.

Report bugs with the software version, OS, steps, expected and actual output, and a minimal non-sensitive project file. Do not include personal or confidential engineering files.
