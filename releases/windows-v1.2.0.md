# MechFEM 1.2.0 — Windows

- A single operation registry describes 23 current analysis operations and their
  input metadata for the core, API, CLI and generated analysis console.
- Solver, geometry, exchange and visualization responsibilities are organized
  into cohesive modules. Existing public imports and `.mfem` projects remain
  compatible.
- The desktop workflow keeps the existing bilingual GUI and engineering views.

Windows x64, .NET Framework 4.8 and Edge WebView2 Runtime are required. The
release is unsigned; verify the SHA-256 manifest and signature status of the
published installer separately. The portable native self-test passed. Public
Windows workflow checks the installer and portable packages in an isolated
runner before publication. Results
remain educational/research numerical verification, not safety certification.
