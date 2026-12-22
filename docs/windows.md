# MechFEM for Windows

[Windows releases](https://github.com/revengeramh/MechFEM/releases) · [Release notes](../releases/windows-v0.5.0.md)

Run **MechFEM-Setup.exe** on Windows x64. Setup installs for the current user
and creates Start menu and desktop shortcuts. The portable distribution
works by extracting the entire folder and launching MechFEM.exe.
The program uses WinForms with an embedded WebView2 surface. It requires
Microsoft Edge WebView2 Runtime and .NET Framework 4.8. No Python install,
external browser tab, network service or account is needed. Choose a writable installation directory. The installer is unsigned.

## Getting started

The welcome panel can open the bridge example or the main workspace. The star link opens GitHub in your browser. No account action is automated. To revisit the greeting or undo **Don’t show again**, choose **Support → Show welcome message**. The support panel opens email, Telegram or the public issue tracker. Do not include private files in reports.

## Precision sketching

- **L** opens **Length & angle**. Enter a start point in metres, a length and a counterclockwise angle from +X. Use 90° to draw upwards and −90° to draw downwards. Drawing off the beam axis changes a beam to a frame.
- Enable **Snap** to find midpoints and interior intersections. Placing an endpoint there splits the member and interpolates its distributed load. Crossing two lines without placing a joint leaves them unconnected.
- Double-click a member for **Dimension**. Its second joint follows the first. **Constraints** replaces the previous dimension or direction with a horizontal, vertical, parallel or perpendicular rule. Select **Release** to remove the rule. An inconsistent edit is rejected.
- In selection mode, Ctrl-click members or drag from empty space around their endpoints. Use **Move** to translate all selected joints, including shared ones. **Mirror** about X = constant or Y = constant and **Array** copy geometry. Assign loads, restraints and constraints separately to new joints and members. Existing joints at matching coordinates are reused.
- Right-click for the editing menu. **Trim** and **Extend** move one free, unloaded and unshared end to a reference member. Distributed loads follow their original linear slope. Inspect the resulting end values.
- Use **F** to fit, **Esc** to exit drawing, **Ctrl+Z** to undo and **Ctrl+Y** or **Ctrl+Shift+Z** to redo.

## Saving and recovery

**Ctrl+S** saves 2D geometry, loads, supports, section and geometric rules as a JSON-based `.mfem` file. Use **Ctrl+O** for this format or older planar JSON files. Save the 3D model separately in its editor.

Open **Recovery** for up to ten recent drafts across the 2D and 3D editors on this Windows profile. Edits in quick succession can share one entry. **Clear drafts** removes the local history after confirmation. Store permanent work separately. Removing profile data may erase recovery copies.

## Engineering reports

Select **Report** after a successful solution. Enter a project name and analyst, check the figures and units, and select PDF (A4), Word (.docx) or Excel (.xlsx). Office is optional. Numerical results are stored as numbers in the workbook. Each analysis includes its own output tables. Long response histories are easiest to filter in Excel.

For planar statics the report shows the support reactions and a bending moment or axial force diagram. **Stiffness appendix** adds the load and displacement vectors and the nonzero upper triangle of the symmetric global stiffness matrix. Indices start at 1 with X, Y and rotation for each node. Truss rotations are unused. Mirror the off-diagonal entries to reconstruct K. Use metres, kN and radians with this appendix.

See [benchmark results and reproduction steps](performance.md) for the solver and Windows worker.

## 3D analysis

Use **XY**, **XZ** or **YZ** for a principal view, **Reset view** to return to the default orientation and **WebGL** for shaded members where supported. Member thickness is illustrative. Reports use line diagrams.

Choose **3D analysis** to work independently of the planar sketch. Try the tripod and click **Solve 3D**. Drag the background to orbit. Select a joint to set coordinates in m, nodal forces in kN and frame moments in kN·m. Checked axes are restrained. **New model** starts with one restrained node in the selected structural type. Add nodes, then choose **Draw member** and pick two nodes. Use the node lists if two points overlap in projection.

The editor assumes a shared section. Enter E and G in GPa, A in cm² and Iy, Iz and torsional constant J in cm⁴. The global axes are right handed. Member x runs from the first joint to the second. Local y follows global Z crossed with local x, using global Y as the reference for nearly vertical members. Local z completes the triad. The truss has three translations per joint. Rigid frames add three rotations, Euler–Bernoulli bending and Saint-Venant torsion. Only nodal loads are supported.

The dashed overlay connects displaced joints at a magnified scale. It omits bending between joints. Reaction components are global. Member end actions are local. Axial stress is N/A. Save geometry and loads using **Save JSON** in the 3D window. Use the matching **Open** control to reload. The CSV contains displacements in mm, rotations in rad, forces in kN, moments in kN·m and stresses in MPa.

## Planar buckling

Open **Buckling**. The example uses a pinned 3 m column under 100 kN of reference compression. Compare the first multiplier times the reference force with π²EI/L². Switch to **Current sketch** for a stable planar beam or rigid frame with at least one compressed member. Check convergence by increasing subdivisions, up to 400 refined nodes.

The solver uses the signed static member forces. Compression contributes destabilizing geometric stiffness and tension contributes stabilizing stiffness. All loads scale proportionally. The first three positive multipliers are shown when available. Mode shapes use normalized translations with cubic interpolation. The model excludes out-of-plane and local buckling, joint imperfections, yielding, follower loads and postbuckling. The factors are educational estimates.

## Appearance

Use the **moon or sun** in the top bar to switch themes. The **sparkle or pause** button turns motion effects on or off. Both choices start from Windows preferences and are remembered across restarts and language changes.

On **Solve**, a brief highlight traces the members. This is visual feedback only. For physical mode shapes, open **Vibration & dynamics**. With effects off, mode playback starts paused and **Play** remains available. Print and PDF output use a light background.

[Light theme](images/bridge.png) · [Dark theme](images/bridge-dark.png)

## Read a diagram

Select **From photo** and drop in one cropped, level image. The Windows OCR path looks for a horizontal beam
with a single downward load or a symmetric triangular truss. It infers a
support template and may estimate distances from pixels. Check every
value in the editable preview before solving. The worked solution shows
load resultants, support equilibrium, joint equations or member diagrams,
and the numerical balance check.

Online recognition is optional. Set a personal OPENAI_API_KEY in the Windows
user environment, restart MechFEM and confirm each image submission. This
sends a JPEG to the OpenAI Responses API and may incur charges. The default
model is gpt-4.1, configurable via MECHFEM_VISION_MODEL. No credentials
ship with the program. The model proposes geometry and loads only. Local
numerical code computes results. Check the [image input guide](https://developers.openai.com/api/docs/guides/images-vision)
and [structured output guide](https://developers.openai.com/api/docs/guides/structured-outputs)
for model compatibility. Never commit keys or source photos.


## Model and solve

Switch between English and Persian in the toolbar. Sketch a beam, truss or
frame, select joints to set loads and restraints, and inspect diagrams.
Word problem supports five single-load templates in either language.
Review the parsed dimensions and assumptions before solving. To infer one
unknown force or moment from a measured support reaction or axial force,
choose Unknown load on sketch. The program checks the result by solving
the updated model. It does not interpret arbitrary textbook prose or images.

Vibration and dynamics uses the repository's mass and stiffness assembly,
modal analysis, Rayleigh damping, frequency response and Newmark integration.
Use the same sketch and specify density and a separate harmonic excitation.
Static loads are excluded. Export traces as CSV. Shapes and playback speed
are scaled for visibility. Refine the mesh and check time resolution before
interpreting higher modes. The JSON file stores the static model, not a run
history or the dynamic controls.

## Build and verify

From the repository root, use PowerShell 7 on 64-bit Windows with .NET Framework 4.8, Python with
NumPy and PyInstaller, the extracted Microsoft.Web.WebView2 NuGet package
(tested with 1.0.2903.40) and NSIS 3 (tested with 3.0.4.1).

```powershell
python -m pip install -e ".[test,visualization]" pyinstaller
./build-windows.ps1 -WebViewSDK C:\SDK\WebView2 -MakeNSIS C:\NSIS\Bin\makensis.exe
python -m pytest
node --test tests/studio.test.cjs tests/photo.test.cjs
$check = Start-Process dist/Windows/MechFEM.exe -ArgumentList '--self-test' -Wait -PassThru
$check.ExitCode
```

The installer is dist/MechFEM-Setup.exe. The native smoke test runs the
question templates, inverse load calculation all three dynamics modes, a pinned column and a space truss.
An exit code of zero indicates success. The static interface is assembled
from src/mechfem/studio.html and the localized resources in windows/.
When editing Persian strings, keep windows/en.json in sync.

To run the optional appearance, sketch and report tests, install Edge and Node.js, then run the following from the repository root.

```powershell
python windows/compose.py
npm install --no-save --package-lock=false playwright-core
node --test tests/appearance.cjs tests/draft.cjs
```

## Modeling assumptions and limits

- **Windows editor** — Up to 100 nodes and 300 members with one shared symmetric section. The Python library has no equivalent editor limit.
- **Mechanics** — The direct stiffness method assumes linear elasticity and small displacements. Truss joints are ideal pins. Beam and frame elements include axial motion and Euler–Bernoulli bending with rigid internal connections.
- **Loads** — Enter all loads explicitly, including any self-weight.
- **Results** — Peak displacement is a sampled estimate. Reported normal stress includes axial and bending effects. The app does not evaluate shear stress, yielding or code compliance.
