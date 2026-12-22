## MechFEM 0.5.0 for Windows

Start with **Bridge truss**, change the height of a joint and select **Report** to export the solved model. Both Persian and English are available.

- **Sketch.** Press L for precise lengths and angles, or double-click a member to set its dimensions. Snap to midpoints and intersections, constrain directions, select groups, move, mirror, repeat, trim and extend. Undo and redo are available in the planar editor.
- **Projects.** Save 2D sketches as `.mfem`, open earlier JSON files and recover up to ten recent local 2D or 3D drafts.
- **Reports.** Preview and export PDF, editable Word documents or numerical Excel workbooks from static, buckling and dynamics results. Planar reports can include the stiffness matrix and equivalent load vector.
- **Performance.** Reuse the planar stiffness factorization for load changes. A background worker handles 3D, buckling and dynamics with a bounded result cache. See [timings and test conditions](https://github.com/revengeramh/MechFEM/blob/windows-v0.5.0/docs/performance.md).
- **3D.** Switch to XY, XZ or YZ, or enable WebGL for shaded members. The regular line view remains available.

### Installation

Use **MechFEM-Setup.exe** and select a writable location, or extract the entire **MechFEM-Portable.zip** and run **MechFEM.exe**. Windows x64, .NET Framework 4.8 and WebView2 Runtime are required. Python is included. The installer is unsigned. Verify the two binaries against **SHA256SUMS.txt**.

Save your project files before upgrading. Recovery uses local storage shared by installations in the same Windows profile. The 3D editor retains its own JSON format.

[Windows guide](https://github.com/revengeramh/MechFEM/blob/windows-v0.5.0/docs/windows.md) · [راهنمای فارسی](https://github.com/revengeramh/MechFEM/blob/windows-v0.5.0/GUIDE-FA.md) · [Verification](https://github.com/revengeramh/MechFEM/blob/windows-v0.5.0/VALIDATION.md)

MechFEM is an educational linear analysis tool. Review loads, restraints and units before using results. It does not check design codes or yielding.
