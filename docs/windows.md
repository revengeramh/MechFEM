# MechFEM for Windows

[Windows releases](https://github.com/revengeramh/MechFEM/releases) · [1.0.2 release notes](../releases/windows-v1.0.2.md) · [0.7.1 release notes](../releases/windows-v0.7.1.md)

Run **MechFEM-Setup.exe** on Windows x64. Setup installs for the current user
and creates Start menu and desktop shortcuts. The portable distribution
works by extracting the entire folder and launching MechFEM.exe.
The program uses WinForms with an embedded WebView2 surface. It requires
Microsoft Edge WebView2 Runtime and .NET Framework 4.8. No Python install,
external browser tab, network service or account is needed. Choose a writable installation directory. An unsigned distribution is explicitly identified; a trusted publisher certificate is required for Authenticode signing. Verify SHA-256 before running setup.

## Getting started

The **Home** welcome panel opens a new 2D sketch, 3D analysis, photo reader, learning center, the example library or appearance settings. Recent local recovery drafts can be opened directly, or view the full recovery list. **Try bridge** opens the bridge example; **Get started** returns to the workspace. The star link opens GitHub in your browser; no account action is automated. Reopen Home any time, or choose **Support → Show welcome message**. Support and the update badge are always visible to the right of appearance settings, with shortcuts for Telegram, Email and GitHub. The support panel opens email, Telegram or the public issue tracker. Do not include private files in reports.

## CAD workspace and result dock

The Sketch tab keeps direct drawing controls visible. Model, Analysis, Advanced and Learn & Help tabs reveal only the relevant commands. Search by visible command name, or press / to focus the command field. V switches to selection, B starts member drawing, S splits an existing member, L opens length and angle, F fits the view. Hover highlights nodes and members; when drawing, a live length and angle callout follows the endpoint. The structure tree selects joints and members without modifying the model; edit exact values in the property panel or use contextual restraint/load/stress shortcuts in the status bar. The always-visible Results toolbar above the canvas opens reactions, axial force, shear, bending moment, deformation, stress or equilibrium in a dedicated side-by-side workspace. Use Back to sketch to restore the property tree or Large details to give the entire workspace to results. Split view restores the live drawing next to the results. Full-width reaction, axial force, normal stress and equilibrium views retain a read-only solved schematic before the numeric table. The active chart appears before the numerical summary; narrow screens use one document scroll surface, while desktop results have their own vertical scroll area. Model guide opens independently. On narrow windows, split view places drawing and results in two panels; Large details still expands to the entire work area. The Persian UI uses locally installed B Nazanin glyphs (including Persian numerals) with a readable system fallback. Latin letters and digits use Times New Roman in both languages. Short ribbon and result transitions can be disabled using Motion effects and respect reduced-motion preferences. They do not animate physical result values. Click Member Mohr circle to inspect the solved member in the enlarged results workspace; move the station and angle sliders or enter precise numeric values. The detailed table remains available below the diagrams.

Normal modes now provide previous/next mode, a selectable frequency table, normalized visual amplitude and playback speed, and a toggle for the original shape. These controls do not modify the solved modes, physical frequencies, or static project.

## Learn & test

Select **Learn & test → Worked solution** above the sketch. Use a stable planar sketch, a built-in example, or **Enter word problem**. For text, first confirm the parsed geometry and load, then choose **Worked solution**. The offline reader supports the templates described below. A photo can be reviewed and opened in the sketch first.

1. Inspect the free-body diagram. Orange arrows represent applied forces. Green arrows are assumed reaction directions.
2. Identify unknown reactions and free degrees of freedom.
3. Check determinacy using the number of members m, reaction components r and joints j. The count assumes a stable axial truss or rigid-jointed planar frame without internal releases. If the model is unstable, correct it in the sketch first.
4. Sum forces and moments. When there are three independent external reactions, eliminate two at a time. For more reactions the solver also uses compatibility.
5. Select a method from those available for the model.
6. Read support reactions, member axial forces and bending end values where applicable.
7. Compare the force and amplified displacement diagrams in the view selector.
8. Check the three global balance residuals. **Report** exports all steps and the currently selected view. The equilibrium residual checks internal consistency only.

| Method | Scope |
| --- | --- |
| Direct stiffness | Free equations with coefficients and solved displacements in kN, m and radians. The three indices per joint represent X, Y and rotation. |
| Joints | Stable determinate planar trusses that can be solved by successively isolating joints with at most two remaining unknowns. |
| Sections | Available cuts in determinate trusses, generated by grouping joints in X or Y order. Up to three independent unknowns are recovered on a cut. Other member forces remain available from stiffness. |
| Virtual work | Select a free translation. A unit force gives axial and bending contributions to the chosen motion. |
| Castigliano | Differentiate the elastic energy with respect to an auxiliary load at the selected translation. Both energy methods use three-point Gauss integration for bending and exclude shear deformation. |
| Direct integration | Integrate moment over EI along each beam or frame member using initial displacements, rotations and end actions from the stiffness solution. Compare the local end displacement with the nodal result. |

### Practice and exams

Open **Question bank**. Pick statics or strength of materials and filter by Easy, Medium or Hard. Each of the 18 topics has five reproducible exercises. Choose **Random practice** for a different set of parameters. Each hint reveals a concept or equation before any numerical answer. Select **Check & solve** to see the rule, substitution and result at every checkpoint.

Open **Exam** to generate 3, 5, 10 or 15 questions. Choose untimed or 5, 10, 20 or 30 minutes. Navigate with the numbered buttons. The timer submits the attempt on expiry. Enter signed numbers in the displayed units, without unit text. Persian and Latin digits, decimal points, Persian decimal separators and scientific notation are accepted.

Each checkpoint earns one point within 0.5% of the unrounded reference or an absolute tolerance of 0.000001, whichever is larger. Hints do not reduce the score. Feedback identifies missing values, sign errors and likely powers-of-1000 conversion errors. It grades numerical entries, not handwritten reasoning. **Retry** repeats the same questions. **Back** lets you generate a different set. Export the review before leaving it. Only the last ten exam timestamps and scores persist locally. **Clear history** removes them. This is a self-assessment tool, not a proctored exam.

[Regression cases](../tests/academy.test.cjs) check fixed variants, statics results, grading and energy-method displacements against the sketch solver.

## Strength of Materials

Open **Strength of Materials** above the sketch. Each tab starts with editable example data. Change any input to recalculate, open **Equations & assumptions** for the model, or use **Reset example**. The yield strength and elastic constants are independent inputs. Confirm units and properties for each exercise. Save a PDF, Word or Excel report before leaving the app. These calculator inputs are separate from project files.

| Tool | Exercise and interpretation |
| --- | --- |
| Mohr circle | Enter σx, σy and τxy in MPa. Positive θ rotates the axes counterclockwise. The stress radius rotates by −2θ. The blue point is the original x face and gold is the rotated face. The graph is centered on C. |
| Strain & Hooke | Enter normal and engineering shear strains in microstrain. The isotropic plane-stress relation uses E in GPa and −1 < ν < 0.5. |
| Shaft & combined loads | Use a uniform circular section with inner diameter zero for a solid shaft. Combine axial force, bending about one axis and torque. The circle and yield ratios use the upper surface. The table also gives equivalent stresses on the opposite side. |
| Axial & thermal | Model uniform temperature change and an independent axial preload. The percentage specifies how much free thermal expansion is prevented. It does not solve for the stiffness of a support. |
| Bending & shear | Choose a solved planar member and station from 0 to 100% along its length. **From sketch** copies N, V and M. Specify the actual solid rectangular width and depth separately. Positive V acts down on the positive cut face. Evaluate stresses at −100% (bottom), 0 (centroid) or +100% (top), or a point in between. |
| Pressure vessel | Use a closed cylinder, mean radius at least ten wall thicknesses and internal gauge pressure. The hoop and longitudinal membrane stresses neglect radial stress and end effects. |
| Section designer | Choose a rectangle, solid or hollow circle, rectangular tube, I or T section with sharp corners. The centroid is measured from the lower left of the enclosing rectangle. Moments are centroidal. **Apply to sketch** updates A, Ix and extreme-fiber distance for every planar member after confirmation. E is retained. Only symmetric shapes can be transferred. Undo restores the previous properties. |

### Reading yield ratios

The two displayed principal values describe the plane. For absolute shear and Tresca the third principal stress is zero. With in-plane principal stresses p and q, Tresca equivalent stress is max(p,q,0) − min(p,q,0). Von Mises equivalent stress is √(p² − pq + q²). The ratios n VM and n Tresca divide the specified uniaxial yield strength by the corresponding equivalent stress. A value of 1 indicates first yield by that criterion under proportional scaling. Zero equivalent stress gives ∞. A dash means no unique principal angle. These local comparisons do not locate a structure's critical point or establish allowable loads.

[Analytical regression examples](../tests/strength.test.cjs) can be run with `node --test tests/strength.test.cjs`.

### Direct member-point stress in the sketch

After solving a stable planar model, open **Member Mohr circle** beside the
result tabs. Choose a member and station (x/L), then a top or bottom extreme
fiber. The panel follows the live analysis and reports signed N, V and M,
local normal/shear stress, principal stresses, von Mises and Tresca, and a
rotatable Mohr circle without copying loads into a separate calculator.
The active station is marked on the sketch. A signed normal-stress diagram
shows the two extreme fibers; for a confirmed rectangular section the
parabolic shear diagram and selected point are displayed too.
For a truss, only uniform axial stress is used. To evaluate interior shear,
explicitly confirm a solid rectangular section: A, I and c must agree with
that geometry. If they are incompatible, the requested interior shear remains blocked, but a clearly labelled, freshly calculated extreme-fiber preview remains visible. Enter actual width and depth, then Apply section & re-solve to update the shared section and re-solve; Undo is available. Clear the rectangle option to export the ordinary extreme-fiber result. A new section resets
that confirmation. Yield strength is optional and never assumed; pointwise
yield ratios are not design-code safety checks. Export a point stress report
from the same panel. The beam assumptions exclude localized stresses near
supports, connections and concentrated loads.

## Precision sketching

- **L** opens **Length & angle**. Enter a start point in metres, a length and a counterclockwise angle from +X. Use 90° to draw upwards and −90° to draw downwards. Drawing off the beam axis changes a beam to a frame.
- Enable **Snap** to find midpoints and interior intersections. Placing an endpoint there splits the member and interpolates its distributed load. Crossing two lines without placing a joint leaves them unconnected.
- Double-click a member for **Dimension**. Its second joint follows the first. **Constraints** replaces the previous dimension or direction with a horizontal, vertical, parallel or perpendicular rule. Select **Release** to remove the rule. An inconsistent edit is rejected.
- In selection mode, Ctrl-click members or drag from empty space around their endpoints. Use **Move** to translate all selected joints, including shared ones. **Mirror** about X = constant or Y = constant and **Array** copy geometry. Assign loads, restraints and constraints separately to new joints and members. Existing joints at matching coordinates are reused.
- Right-click for the editing menu. **Trim** and **Extend** move one free, unloaded and unshared end to a reference member. Distributed loads follow their original linear slope. Inspect the resulting end values.
- The live pointer readout distinguishes raw cursor coordinates from the snapped grid/geometry target. Use **F** to fit, **Esc** to exit drawing, **Ctrl+Z** to undo and **Ctrl+Y** or **Ctrl+Shift+Z** to redo.

## Saving and recovery

**Ctrl+S** saves 2D geometry, loads, supports, section and geometric rules as a JSON-based `.mfem` file. New project files include `schemaVersion: 1` at the top level; legacy unversioned files remain readable, while unsupported future versions are rejected without replacing the open model. Use **Ctrl+O** for this format or older planar JSON files. Save the 3D model separately in its editor as a .mfem file (legacy JSON remains readable).

Open **Recovery** for up to ten recent drafts across the 2D and 3D editors on this Windows profile. Edits in quick succession can share one entry. **Clear drafts** removes the local history after confirmation. Store permanent work separately. Removing profile data may erase recovery copies.

## Windows update checks

The installed Windows app checks the public MechFEM GitHub Releases list on
startup, separately from the numerical engine. The check is optional in
**Support → Software updates**, sends no model/project data, ignores drafts,
prereleases and non-Windows tags, and never interrupts a solve. A newer stable
Windows release with both the installer and checksum manifest appears in
the support pane. Network errors leave the app usable.

**Download and verify installer** asks for a filename, downloads the official
release installer to a temporary file, verifies its SHA-256 against that
release's manifest and only then moves it to the selected destination.
An incomplete or mismatched download cannot replace an existing installer.
The app does not execute setup or grant publisher trust automatically.
A checksum provides file integrity against the published manifest, not
an Authenticode signature. Check the publisher signature before executing.
The native self-test checks version selection and checksum handling with
local fixtures; CI does not contact the release API or download an update.

## Optional publisher signing

Distributions remain unsigned unless an authorized code-signing
certificate is configured. The local Windows build accepts
`-SigningThumbprint` (an existing CurrentUser/My certificate) and
`-TimestampUrl` (the publisher's RFC 3161 service). It signs the application,
bundled solver executable and final installer, then requires successful
Authenticode verification with the selected certificate and timestamp.
The script does not generate a certificate, export a private key, or install
a trusted root. See [Microsoft SignTool documentation](https://learn.microsoft.com/en-us/windows/win32/seccrypto/using-signtool-to-sign-a-file).

The manual Windows release workflow can opt into signing with an authorized,
importable PFX stored only in protected GitHub Actions secrets
`MECHFEM_SIGNING_PFX_BASE64` and `MECHFEM_SIGNING_PASSWORD`, plus
repository variable `MECHFEM_TIMESTAMP_URL`. Do not share private keys or
passwords in chat or commit them to the repository. A hardware-backed
certificate requires an appropriately authorized signing environment rather
than an exportable PFX. The signing branch signs the payload before repackaging,
verifies the setup and payload on a fresh runner, and computes checksums after
signing. A public release requires signing or an explicit unsigned-release
choice. Without a trusted publisher certificate, no signature is claimed;
signed-release acceptance must be performed when credentials are available.

## Workspace layout

The Windows app shows a native animated loading splash while the local WebView
initializes; no artificial delay or network dependency is introduced. In both
the planar editor and the 3D dialog, **Collapse panel** hides the left/right
model inspector without changing geometry or results. Drag the divider or use
the arrow keys while it is focused to change the panel width; Home/End set the
bounds. On narrow screens the divider is hidden. Preferences are stored locally
and separately for 2D and 3D. Alt+M toggles the planar panel.
DXF and Abaqus INP downloads retain their original extension in the native save dialog.

## Deformation and stress visualization

In the planar **Deformation** view and in solved 3D models, choose Auto
(screen-fit displacement), Actual ×1, or Custom (physical magnification).
Changing scale/zoom never changes the computed solution. The displayed
multiplication factor is relative to physical coordinates, not arbitrary
pixels. **Play deformation** animates a smooth transition from the undeformed
state to the selected displacement and back. Playback frequency controls
visualization only; it is not a dynamic or time-history solution. Playback
stops on model changes, leaving the view or closing the 3D dialog.

The planar stress contour displays the absolute extreme-fiber normal stress at sampled stations along each beam or frame (axial plus bending); a truss displays its uniform absolute axial stress. Every member shares the same zero-to-global-peak color scale in MPa. Blue represents zero and red the largest displayed value—not a yield or failure threshold. The member label remains the member peak. This line contour is not a two-dimensional cross-section or continuum von Mises plot. The 3D **Member colors** selector
can show sign of axial force or magnitude of direct axial stress (MPa),
excluding bending. The latter uses a color-calibrated line diagram, not WebGL
shading. 3D modal overlays are mass-normalized and nonphysical: their scale is
relative to the automatic overlay and playback oscillates in both directions.
A torsional-only mode may have no translational overlay.

## Engineering reports

Select **Report** after a successful solution. Enter a project name and analyst, check the figures and units, and select PDF (A4), Word (.docx) or Excel (.xlsx). Office is optional. Numerical results are stored as numbers in the workbook. Each analysis includes its own output tables. Long response histories are easiest to filter in Excel.

The same three export formats are available after solving 3D free vibration,
load combinations, moving loads, fatigue, nonlinear truss, plate and shell.
Reports record input dimensions, load and material parameters, method and scope,
governing results and computed checks without changing the open sketch.
The 3D modal workbook includes every mode component; a rotational-only mode may
not have a translational overlay. Nonlinear reports retain each converged step
and its displacement and member-state history in separate long-form tables.
Plate and shell reports include connectivity, nodal motion/reactions and
element centroid resultants (shell axes are explicit). The report diagrams
capture the selected mode or path, S-N curve, shear/moment influence lines,
or displacement contour; load combinations use tabulated envelopes.
Checks are numerical diagnostics, not design approval. The GUI invalidates
solved reports when relevant inputs change. Large histories can be lengthy in
Word/PDF; use Excel for filtering.

For planar statics the report shows the support reactions and a bending moment or axial force diagram. **Stiffness appendix** adds the load and displacement vectors and the nonzero upper triangle of the symmetric global stiffness matrix. Indices start at 1 with X, Y and rotation for each node. Truss rotations are unused. Mirror the off-diagonal entries to reconstruct K. Use metres, kN and radians with this appendix.

See [benchmark results and reproduction steps](performance.md) for the solver and Windows worker.

## 3D analysis

Use **XY**, **XZ** or **YZ** for a principal view, **Reset view** to return to the default orientation and **WebGL** for shaded members where supported. When a matching catalog profile is assigned, WebGL extrudes its nominal physical dimensions around the same local member axes as the frame solver. IPE/HEB/UPN and SHS use sharp-corner idealizations (rolling radii and channel taper are omitted); CHS uses a 64-segment circular annulus. End connections are not modeled. A cross-section preview is available without WebGL. The chosen catalog identifier is saved in .mfem and recovery only while its section properties match; changing geometry properties clears it. Custom numeric section properties use illustrative round members rather than guessing geometry. Reports use line diagrams.

Choose **3D analysis** to work independently of the planar sketch. Try the tripod and click **Solve 3D**. Drag the background to orbit. Select a joint to set coordinates in m, nodal forces in kN and frame moments in kN·m. Checked axes are restrained. **New model** starts with one restrained node in the selected structural type. Add nodes, then choose **Draw member** and pick two nodes. Use the node lists if two points overlap in projection.

The editor assumes a shared section. Enter E and G in GPa, A in cm² and Iy, Iz and torsional constant J in cm⁴. The global axes are right handed. Member x runs from the first joint to the second. Local y follows global Z crossed with local x, using global Y as the reference for nearly vertical members. Local z completes the triad. The truss has three translations per joint. Rigid frames add three rotations, Euler–Bernoulli bending and Saint-Venant torsion. Only nodal loads are supported.

The dashed overlay connects displaced joints at a magnified scale. It omits bending between joints. Reaction components are global. Member end actions are local. Axial stress is N/A. Save geometry and loads using **Save JSON** in the 3D window. Use the matching **Open** control to reload. The CSV contains displacements in mm, rotations in rad, forces in kN, moments in kN·m and stresses in MPa.

## Planar buckling

Open **Buckling**. The example uses a pinned 3 m column under 100 kN of reference compression. Compare the first multiplier times the reference force with π²EI/L². Switch to **Current sketch** for a stable planar beam or rigid frame with at least one compressed member. Check convergence by increasing subdivisions, up to 400 refined nodes.

The solver uses the signed static member forces. Compression contributes destabilizing geometric stiffness and tension contributes stabilizing stiffness. All loads scale proportionally. The first three positive multipliers are shown when available. Mode shapes use normalized translations with cubic interpolation. The model excludes out-of-plane and local buckling, joint imperfections, yielding, follower loads and postbuckling. The factors are educational estimates.

## Appearance

Use the **moon or sun** in the top bar to switch between the last dark palette and Ivory. **Appearance settings** offers three named palettes: Midnight (blue-black), Graphite (neutral charcoal) and Ivory (warm light), plus motion effects and Follow Windows preferences. The **sparkle or pause** button also turns effects on/off. Choices are remembered across restarts and language changes. Printed diagrams retain white paper.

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
An exit code of zero indicates success. The native release smoke also exercises WebView2 PDF printing to a temporary file and checks the PDF signature. The CI distribution check verifies checksums, runs the extracted portable and installed executable without Python in PATH, and checks that uninstall preserves a project file. CI uses `windows/verify-native.ps1` to enforce the native check with a bounded timeout. The static interface is assembled
from src/mechfem/studio.html and the localized resources in windows/.
When editing Persian strings, keep windows/en.json in sync.

The CI also runs appearance, sketch/report, and learning integration tests on Windows with Edge. To reproduce them locally, install Edge and Node.js, then run the following from the repository root.

```powershell
python windows/compose.py
npm install --no-save --package-lock=false playwright-core@1.66.1
node --test tests/appearance.cjs tests/draft.cjs tests/learning.cjs
```

## Modeling assumptions and limits

- **Windows editor** — Up to 100 nodes and 300 members with one shared symmetric section. The Python library has no equivalent editor limit.
- **Mechanics** — The direct stiffness method assumes linear elasticity and small displacements. Truss joints are ideal pins. Beam and frame elements include axial motion and Euler–Bernoulli bending with rigid internal connections.
- **Loads** — Enter all loads explicitly, including any self-weight.
- **Results** — Peak displacement is a sampled estimate. Reported normal stress includes axial and bending effects. The linear solver excludes yielding and shear stress recovery. Separate point calculations are available under Strength of Materials. Code compliance is excluded.

## Release procedure

The sole build version is `project.version` in pyproject.toml. The Windows build
uses it for the UI, reports and installer. Candidate branches run CI without
publishing. The Windows release and PyPI workflows are separate, manual
dispatches with an exact `expected_version` and `publish` defaulting to false.
Publication is allowed only from main, after that workflow's checks and explicit
opt-in; use the build-only setting for a dry run. Archive the tested artifact
hashes and confirm version notes before publishing.

### Spatial free vibration (0.8 development)

Open **3D analysis**, choose a truss or frame, enter a positive density in
kg/m³ and a maximum number of modes (1–12), then choose **3D modal analysis**.
The frequency table contains up to the requested number of unconstrained
modes. Select a mode to view its mass-normalized components and the exaggerated
nodal translation overlay. Pure torsional modes may show no translation;
their rotations remain in the table. Export the frequencies and selected
mode as CSV. Use **Solve 3D** to return to the static result. Static loads
are not included as prestress; consistent-mass Euler–Bernoulli assumptions
apply, so refine the mesh and check convergence. Density and mode settings
are session inputs; modal results are not saved in model files.

### Load combinations (0.8 development)

Open **Load combinations** from a stable planar sketch. Case C1 captures
the current loads; C2 starts empty. Edit each case's nodal and member-end
distributed-load intensities, add cases (up to 8) and enter explicit factors
for combinations K1, K2, etc. (up to 12). Select **Solve combinations** to
see absolute response peaks for each combination and signed nodal displacement,
reaction and member-end envelopes with governing combination numbers. CSV
exports those tables. The sketch is unchanged; cases and results are not
retained when reopening this dialog. This is linear superposition, not an
automatic design-code load generator; no factors are implied to be safe.

### Influence lines and moving loads (0.8 development)

Open **Influence lines**. Enter the span and strictly interior section
coordinate (m), a comma-separated list of downward axle forces (kN), and
matching offsets behind the leading axle (m), with at least one zero offset.
The diagrams show unit-load influence ordinates for both support reactions,
signed shear and sagging moment; the shear jump is shown at the section.
The table reports exact signed extrema over the complete crossing, their
governing leading axle positions and one-sided limits. Drag the position
slider for the instantaneous response, or export the governing envelope to
CSV. The open sketch is not modified. This is an analytical straight simply
supported beam tool, not a continuous-beam or general frame moving-load solver;
no dynamic impact or code checks are included.

### Fatigue analysis (0.8 development)

Open **Fatigue**. Supply measured S-N pairs (cycles to failure, stress
amplitude in MPa) in increasing life order, and counted load blocks
(amplitude in MPa, mean in MPa, number of cycles), comma-separated per row.
The example data are synthetic, not a material specification. For nonzero
mean stress explicitly enable the tensile Goodman correction and enter the
ultimate tensile strength. The solver refuses to extrapolate beyond the
curve and applies no beneficial compressive mean correction. It plots the
log-log curve and equivalent loading points, gives block lives and Miner
damage, reports the estimated repeats of the same spectrum to D=1, and
exports the input curve and result table as CSV. Edit any input to clear old
results. This standalone tool is for uniaxial elastic stress-life estimates;
no rainflow counting, fatigue strength guarantee or design-code check.

### Geometrically nonlinear elastic truss (0.9 development)

Open **Nonlinear**, select the two-bar example or the current planar truss
sketch, choose 1–100 proportional load increments, then **Solve nonlinear**.
This uses the native Python solver. The example is synthetic; verify elastic
strain applicability for real structures. Reference and true-scale deformed
geometry, load-displacement path for a selectable translation, residual norm,
nodal results and member axial forces/strains are displayed. CSV includes
all load increments. The sketch is unchanged and editing inputs invalidates
old results. A failed or unstable step produces an error, not a purported
solution. The default elastic mode does not model yielding. Neither mode
traces snap-through, bending or member buckling. Repeat using more increments
to assess convergence.

The **Nonlinear** dialog also provides an isotropic elastoplastic checkbox,
yield stress and hardening modulus H (MPa), and optional comma-separated load
factors beginning at zero (up to 101 values, including the initial zero).
The single-bar plastic example demonstrates loading, unloading and reversal;
any material parameters are synthetic. The current truss sketch is also
supported. The response plots include a selectable member's stress-strain
history, and the CSV and member table include plastic and cumulative plastic
strain. H is the isotropic hardening modulus, not the post-yield slope. For
H=0 force control can fail beyond yield; the solver does not return a false
converged solution. This is not a multiaxial plasticity or failure model.

### Plate analysis (0.9 development)

Open **Plate** to solve an isotropic rectangular Mindlin–Reissner plate using
MITC4. Enter dimensions (m), thickness (mm), modulus (GPa), Poisson ratio,
transverse pressure (kPa) and 2–20 element subdivisions in each direction.
Choose hard simply supported or clamped edges and uniform or single sine mode
pressure. The engine uses SI internally. The center deflection, maximum nodal
absolute displacement, summed force and reactions are displayed, and the
simply supported sine case includes its analytical Mindlin center value and
relative error. The color map shows the average nodal displacement in each
element; full nodal and centroid bending/shear results are in tables and CSV.
This is a standalone flat plate tool, not a general shell solver, and assumes
small deflection linear elastic behavior. The interface flags a large
deflection relative to thickness as a reason to reconsider the theory.

### Flat-facet shell analysis (0.9 development)

Open **Shell** and choose an open cylinder under pressure, or a two-panel
folded cantilever with a clamped first edge. Dimensions are in m, thickness
in mm, modulus in GPa, and normal pressure in kPa. Cylinder mesh supports
4–32 circumferential facets in multiples of four and 1–8 axial subdivisions;
folded panels allow 1–12 subdivisions per panel and 1–8 across their width.
The native linear Q4 membrane + MITC4 bending/shear solver uses a tunable
spin-consistent drilling penalty. View the projected facet displacement map,
summed global force equilibrium, drill-energy fraction, nodal and local centroid
resultants; export including each facet's local coordinate axes to CSV. The
cylinder compares the numerical radial displacement against the polygonal
and smooth membrane solutions. This educational model approximates curved
surfaces with planar facets and does not trace nonlinear or buckling behavior.
Check mesh convergence, penalty sensitivity, and small-deflection validity.

### Reference library

Open **Library** above the planar sketch, or **Section & material library**
in the 3D editor's shared material/section panel. Choose any of the 24
curated section geometries and six reference materials. The thickness field
controls strength-band lookup; confirm source and product applicability.
A checkbox independently enables transfer of geometry or material. Planar
transfer uses the selected major/minor second moment and the corresponding
extreme-fiber distance; it is undoable. Asymmetric minor-axis UPN bending
is rejected. Spatial frame transfer requires a symmetric profile with a
known Saint-Venant J; no polar-moment substitute is made. Spatial material
transfer includes E, G and the modal density; planar material transfer uses
only E (enter density separately for vibration). The model stores numerical
properties; the reference table and source are available separately as CSV.
No design selection or grade certification is performed.

### Unit conversion and US customary input

Open **Units**, either above the planar sketch or in the spatial editor's
material panel. The Converter handles dimension-checked engineering units
including SI and US customary. Open **Model values** to edit nodal coordinates,
nodal forces/moments, common section properties and planar member line loads
in native metric or US customary (ft, kip, ksi, in²/in⁴). Spatial density is
also available. Change the display system without changing the underlying
model; edits are held in a draft until **Apply values**. Geometric-rule
coordinates and a beam's vertical coordinates are locked in this dialog.
Supports and connectivity remain unchanged. Files and solvers retain their
existing metric unit conventions; the standard editor after applying and
analysis result tables continue to show metric units. Planar changes can be
undone. This is an alternate input editor, not a global unit-label toggle.

### DXF geometry exchange

Open **Exchange** to read an ASCII DXF (up to 1 MB) and preview planar LINE
or straight polyline member centerlines. The default uses the drawing's
INSUNITS if supported; select an explicit override when needed. Unknown
entity types can be skipped only by checking the option; the preview reports
what was ignored and how many duplicate members were removed. Curved bulges,
nonplanar geometry and non-default extrusion axes are not approximated.
Choose a planar frame or truss and confirm **Replace sketch geometry**.
The action is undoable; it creates unloaded, unrestrained nodes, retains
the current shared section, and replaces old loads and rules. Crossings
remain unconnected until explicitly joined. Maximum 100 nodes/300 members.
Export current sketch centerlines as an R2000 DXF with chosen units, without
loads, materials, supports or isolated nodes. The native local engine reads
and writes the file; no upload or account is needed. The source CAD text is
not retained in the engine calculation cache.

### Abaqus input deck

In **Exchange** choose **Export current model INP**, or use **Abaqus INP**
in the spatial editor. The static truss or beam/frame model is exported in
SI, converts the current sketch's loads and restraints, and uses T2D2/T3D2
or Euler–Bernoulli B23/B33. Uniform planar line loads are actual Abaqus
DLOADs. Varying line loads require an explicit checkbox because consistent
nodal equivalents reproduce the nodal solution, not interior member
stresses/forces. Such files contain the warning. Five generated benchmark decks were solved in Abaqus/Standard 2023 with
analytical agreement; [see the validation archive](abaqus/exported/README.md).
Verify each new deck and its results in Abaqus/Standard.
No modal, transient, nonlinear, plate or shell analysis settings transfer.


## Worked workflow: inspect a solved beam

Open a simple beam with a 10 kN downward midspan load on a 6 m span.
Both vertical reactions are 5 kN and midspan bending moment is 15 kN·m.
Change the load to 20 kN; reactions become 10 kN and moment 30 kN·m.
Select a member, open Member Mohr circle and choose a station. For a known
solid rectangular cross section, set b=100 mm, h=200 mm using the rectangular
section tool; then explicitly confirm rectangular geometry in the contextual
stress panel. The program uses actual solved forces; compare top and bottom,
and y/c=0 for shear. For arbitrary sections leave the rectangle unconfirmed.
Export the result-point report. Changing a model or section invalidates
or recalculates its results, and optimizations must not change actual forces.

## Troubleshooting and verification checklist

- Instability: ensure independent supports, shared intersections and
  nonzero member lengths. Crossings without explicit joints do not connect.
- Wrong signs or reactions: confirm global positive right/up/counterclockwise,
  and local distributed load direction along the member. Check equilibrium.
- Unexpected displacement or stress: check GPa, cm², cm⁴, mm, kN and kN·m;
  visual deformation exaggeration is not a physical displacement.
- Modal results: use positive density, valid restraints and mesh refinement;
  inspect rotations for pure torsion. A static load is not prestress.
- Nonlinear convergence: refine increments; an unstable or unconverged step
  is not a valid solution. Check small-strain applicability.
- Plate/shell: refine mesh, check forces, thickness and small deflection;
  for shells inspect drilling penalty sensitivity and local axes.
- Fatigue: use measured material data and counted cycles; do not extrapolate.
- Export: verify input units, section, model and scope in the target application.
- Startup: extract all portable files, not just the executable; ensure
  WebView2 and .NET Framework 4.8 are installed. For a clean installation, keep
  existing project files and recovery records backed up.
- View: use Fit, the model panel toggle (Alt+M), and the wireframe fallback if
  WebGL is unavailable. F1 opens the searchable offline Help Center.
- Report: solve first, check assumptions and result tables, then generate.
  Do not treat successful numerical tests or a yield ratio as code approval.

## Sketch workspace controls

The engineering ribbon groups model/data, structural, advanced and learning
commands without changing their functions. Collapse it for more drawing area.
The viewport can be resized vertically. Use middle-mouse dragging, the Pan
button or hold Space on the drawing surface to pan without modifying model
coordinates. Wheel zoom is centered at the pointer; Fit restores the complete
model. Grid visibility and grid snapping are independent: hiding grid dots
does not disable snap. The status shows the physical-to-pixel zoom factor.
The selected-member inspector offers direct Axial, Shear, Moment, Deformation
and Mohr circle actions where applicable. These are views of the same solved
model, never independent copies of loads.

The searchable Help Center has independently scrollable topic and article panes. All topics remain reachable with the mouse wheel, scrollbar or keyboard; search, Clear and Close are unchanged.

The animated schematic in the Sketch ribbon and staggered results-card reveals are decorative, not engineering time histories. They respect the Motion effects switch and system reduced-motion preference.

The stress legend and results explicitly identify sampled peak absolute outer-fiber normal stress for beams/frames, and absolute axial stress for trusses (MPa). These are not von Mises or shear stress.
