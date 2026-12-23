# MechFEM for Python

Install with `python -m pip install .` in a checkout and run `python -m examples.bridge_depth` to [verify a bridge truss](bridge-depth.md). Use SI units throughout the examples.

## Solve a cantilever

A 1 kN load acts downward at the free end of a 2 m cantilever. Each node has a vertical displacement and a rotation. Constraining degrees of freedom 0 and 1 fixes the left end.

```python
from mechfem import solve_beam

u, reactions = solve_beam(
    nodes=[0.0, 2.0],
    elements=[[0, 1]],
    E=200e9,
    I=8e-6,
    loads=[0.0, 0.0, -1000.0, 0.0],
    fixed_dofs=[0, 1],
)
print(f"Tip displacement = {u[2] * 1000:.4f} mm")  # -1.6667 mm
print(f"Vertical reaction = {reactions[0]:.0f} N")  # 1000 N
```

## Features

### 1. Beam Analysis
- Euler-Bernoulli beam element formulation.
- Global stiffness matrix assembly.
- Consistent mass matrix assembly.
- Boundary condition handling.
- Nodal displacement calculation.
- Support reaction calculation.
- Analytical response verification.

### 2. Truss Analysis
- Two-dimensional truss element formulation.
- Element stiffness matrix calculation.
- Global stiffness matrix assembly.
- Nodal displacement calculation.
- Support reaction calculation.
- Axial force calculation.
- Normal stress calculation.

### 3. Frame Analysis
- Two-dimensional frame element formulation.
- Six-degree-of-freedom element stiffness matrix.
- Global stiffness and mass matrix assembly.
- Linear static analysis.
- Nodal displacement calculation.
- Support reaction calculation.
- Frame deformation visualization.

### 4. Structural Analysis
- Element length calculation.
- Axial deformation analysis.
- Strain and stress calculation.
- Axial force calculation.
- Element strain energy calculation.
- Element-specific material properties.

### 5. Mesh Convergence
- Beam mesh refinement studies.
- Displacement comparison between mesh sizes.
- Absolute error calculation.
- Relative error calculation.
- Convergence rate estimation.
- Analytical reference comparison.

### 6. Modal Analysis
- Generalized eigenvalue problem solution.
- Natural frequency calculation.
- Angular frequency calculation.
- Mode shape extraction.
- Beam modal analysis.
- Truss modal analysis.
- Frame modal analysis.
- Optional extraction of a specified number of modes.

### 7. Dynamic Analysis
- Linear transient dynamic analysis.
- Newmark-beta time integration.
- Harmonic force history generation.
- Frequency-domain response analysis.
- Complex displacement response.
- Response amplitude and phase calculation.
- Frame transient dynamic analysis.
- Support for user-defined damping matrices.

### 8. Damping
- Rayleigh damping matrix calculation.
- Mass-proportional and stiffness-proportional damping.
- Rayleigh coefficient calculation from target natural frequencies.
- Rayleigh coefficient calculation from modal analysis results.
- Rayleigh damping integration with frame transient analysis.

### 9. Visualization
- Beam deformation plots.
- Truss axial force visualization.
- Truss stress visualization.
- Frame deformation plots.
- Truss mode shape visualization.
- Frame mode shape visualization.
- Original and deformed mode shape comparison.

### 10. Verification and Testing
- Automated testing with pytest.
- Analytical benchmark verification.
- Numerical consistency checks.
- Regression testing.
- Continuous integration with GitHub Actions.


## Installation

Clone the repository:

```bash
git clone https://github.com/revengeramh/MechFEM.git
cd MechFEM
```

Install the core package:

```bash
python -m pip install .
```

The core installation includes NumPy and supports structural analysis, modal analysis, and dynamic analysis.

### Optional Dependencies

Install visualization support:

```bash
python -m pip install ".[visualization]"
```

Install testing dependencies:

```bash
python -m pip install ".[test]"
```

Install both testing and visualization dependencies:

```bash
python -m pip install ".[test,visualization]"
```

**Note:** Matplotlib is optional. Visualization functions are available when the visualization extra is installed.

## Python imports by analysis type

### Beam Analysis

```python
from mechfem import (
    solve_beam,
    assemble_beam_matrices,
)
```

### Truss Analysis

```python
from mechfem import (
    solve_truss,
    calculate_truss_results,
    assemble_truss_matrices,
)
```

### Frame Analysis

```python
from mechfem import (
    solve_frame,
    assemble_frame_matrices,
)
```

### 3D statics and planar buckling

```python
from mechfem import solve_space, buckling_2d

# Axial 3D bar with transverse motions restrained
space = solve_space(
    [[0., 0., 0.], [2., 0., 0.]], [[0, 1]],
    [[1, 1, 1], [0, 1, 1]],
    [[0., 0., 0.], [1000., 0., 0.]],
    200e9, .01,
)
print(space["u"][1, 0])  # 1e-6 m

# Pinned column under 100 kN of reference compression
column = buckling_2d(
    [[0., 0.], [3., 0.]], [[0, 1]],
    [[1, 1, 0], [0, 1, 0]], [-100e3],
    200e9, .024, 8e-5, divisions=24,
)
print(column["factors"][0] * 100e3)  # approx. 17.546 MN, in N
```

All inputs use SI: coordinates in m, E and G in Pa, areas in m², section
inertias in m⁴, nodal forces in N, and moments in N·m. The fixed arrays
use 1 for restrained and 0 for free degrees of freedom in global axis
order. A space frame sets `frame=(Iy, Iz, G, J)` and uses six restraints
and six loads per node; trusses use three. Planar buckling accepts signed
axial forces (compression negative) and returns load multipliers and
normalized mode shapes. It predicts ideal in-plane linear elastic
buckling, not allowable design loads. See [validation examples](abaqus/).

### Modal Analysis

```python
from mechfem import (
    modal_analysis,
    analyze_beam_modal,
    analyze_truss_modal,
    analyze_frame_modal,
)
```

### Transient Dynamic Analysis

```python
from mechfem import (
    newmark_analysis,
    harmonic_force_history,
    analyze_frame_transient,
)
```

### Frequency Response Analysis

```python
from mechfem import frequency_response_analysis
```

### Rayleigh Damping

```python
from mechfem import (
    rayleigh_damping,
    calculate_rayleigh_coefficients,
    calculate_rayleigh_coefficients_from_modes,
)
```


### Visualization

Install the optional visualization dependency before importing these functions:

```bash
python -m pip install ".[visualization]"
```

```python
from mechfem import (
    plot_beam_deformation,
    plot_truss_axial_forces,
    plot_truss_stresses,
    plot_frame_deformation,
    plot_truss_mode_shape,
    plot_frame_mode_shape,
)
```


## Beam Modal Analysis Example

The following example performs modal analysis of a cantilever fixed at its left end. The first two degrees of freedom are the vertical displacement and rotation at node 0.

```python
import numpy as np
from mechfem import analyze_beam_modal

nodes = np.linspace(0.0, 2.0, 11)

elements = np.array([
    [i, i + 1]
    for i in range(10)
])

results = analyze_beam_modal(
    nodes=nodes,
    elements=elements,
    E=200e9,
    I=8e-6,
    A=0.01,
    density=7850.0,
    fixed_dofs=[0, 1],
    num_modes=5,
)

print(results["natural_frequencies"])
```

A complete example is available in:

[examples/beam_modal_example.py](../examples/beam_modal_example.py)


## Optional Tk desktop workbench

On Windows, run `python desktop.py --advanced` from an extracted checkout with NumPy,
Matplotlib and Tk available. Alternatively, from the project root run

```sh
python -m pip install -e ".[visualization]"
python -m mechfem.gui
```

Use New model to start from a cantilever, triangle truss or portal frame.
Double-click nodes to edit coordinates, forces, moments and constraints.
Enter one zero-based node pair per member. Run analysis refreshes the static
solution and undamped modes. The chart selector includes normal stress bounds,
nodal motion and frequencies. Animate uses arbitrary amplitude and playback
speed. Save as writes a validated JSON model. PDF report includes the active
plot and numerical tables. The Tk and Windows apps use different project formats.

The desktop adapter assumes uniform properties, symmetric outer fibers,
small displacements and nodal loading. Stress colors use signed normal stress
of greatest magnitude, excluding shear. The displacement summary uses nodes
only. Desktop limits are 120 nodes and 500 members. Refine the mesh before
interpreting higher modes. Use the [Windows app](windows.md) or the Python API for transient and forced response.

### Mouse sketch

Choose Sketch and use Member to chain endpoints, right-click to finish.
Set Grid in meters, use the wheel to zoom and Fit to recenter. Node adds
a joint, Move drags it, Erase deletes joints or members, Ctrl+Z undoes.
Crossings are unconnected unless drawn as separate members sharing a node.
Apply updates the node table. Assign supports and loads before solving.

### Spatial modal analysis (development)

The spatial truss and Euler–Bernoulli frame use consistent mass matrices and
the generalized eigenproblem. For a stable constrained model, frequencies
are returned in Hz and eigenvectors are mass-normalized with the same global
degree-of-freedom ordering as the static spatial solver.

```python
from mechfem import analyze_space_modal

modes = analyze_space_modal(
    [[0, 0, 0], [2, 0, 0]],
    [[0, 1]],
    [[1] * 6, [0] * 6],
    E=210e9, A=0.004, density=7850,
    frame=(1.5e-6, 3e-6, 80e9, 2e-6),
    num_modes=2,
)
print(modes["natural_frequencies"])
```

All inputs use SI units. The optional frame tuple contains two area second
moments, shear modulus and Saint-Venant torsion constant. The torsional
mass uses the *polar area second moment* (the sum of the two bending
inertias), not the torsion constant. Euler–Bernoulli bending ignores shear
deformation and bending rotary inertia; the implementation is not suitable
for thick beams or high-frequency modes where these are significant.
Use finer member subdivisions and demonstrate convergence. The API does
not accept free bodies or mechanisms. The same solver is exposed in the
Windows 3D analysis dialogue.

### Linear load combinations

`solve_load_combinations(K, F, C, fixed_dofs)` accepts one linear stiffness
matrix, a row of global equivalent nodal loads per load case, and a row of
user-specified coefficients per combination. It returns combined forces,
displacements and reactions, plus signed componentwise minima/maxima and
zero-based governing combination indices. No automatic design-code factors,
nonlinear interaction, imposed displacement or moving-load effects are
included. Reconstruct distributed-load member end actions with the correct
equivalent loads if postprocessing a combination.

### Simply supported beam influence lines and moving axle trains

`beam_influence(span, section, positions, side="after")` gives the influence
ordinates of upward left/right reactions, signed section shear (vertical-force
sum on the left cut) and positive sagging moment for a downward unit point load.
The coordinates are distances from the left support; positions outside the span
contribute zero. At the section, `before` and `after` describe a load arriving
from the left and leaving to the right, respectively. Their shear ordinates
therefore differ by exactly one. Use consistent force/length units.

```python
from mechfem import moving_load_envelope

# 10 m span, midspan response, two 100 kN axles spaced 2 m apart.
result = moving_load_envelope(10, 5, [100, 100], [0, 2])
print(result["moment"]["maximum"])  # 400 kN m
```

`moving_load_response` also evaluates a train at a scalar or array of leading
axle positions. Offsets are measured behind the leading axle, with at least
one zero offset. The `at` option includes axles on the supports; `before`
and `after` specify one-sided limits at load events. `moving_load_envelope`
checks every axle's entry, section crossing, and exit, plus both one-sided
limits. Since each response is affine between events, the reported signed
extrema are exact for this model (not a sampling-grid estimate). It returns
the governing leading position and side for every extremum. This tool is not
a general influence-line method for continuous or indeterminate structures;
it excludes dynamic impact, distributed loads and design-code factors.

### Uniaxial fatigue: stress-life and Miner damage

Use `stress_life(sn_cycles, sn_amplitude, equivalent_amplitude)` for
piecewise linear interpolation in log-life versus log-amplitude coordinates.
Supply at least two increasing positive lives (cycles >= 1) and strictly
decreasing positive stress amplitudes for fully reversed loading. No
extrapolation beyond the measured curve is allowed. A zero amplitude causes
no cyclic damage in this elastic model, but is not a static safety check.

```python
from mechfem import fatigue_damage

r = fatigue_damage([1e4, 1e5, 1e6], [400, 200, 100],
                   [200, 100], [20000, 100000])
print(r['total_damage'])  # 0.3 = 20000/100000 + 100000/1000000
```

All stresses must use a consistent unit. The input stress amplitudes are half
ranges, and cycle counts must already be known. Nonzero mean stresses require
explicit `mean_stresses` and `ultimate_strength` to enable the modified Goodman
correction for tensile means, `S_eq = S_a / (1 - max(S_m, 0)/S_u)`; compressive
means receive no beneficial credit. Positive ultimate strength must exceed
all tensile maxima. Use applicable measured S-N data including surface,
geometry, environment, material and notch effects; the example is synthetic.
The returned `block_damage` is `count/life_cycles`, `total_damage` is the
linear sum, and `spectrum_repeats_to_unity` is `1/total_damage` if nonzero.
A unity threshold is a model assumption, not a safety factor or guaranteed
service life. This does not perform rainflow counting, yield checks, plastic
strain-life, multiaxial fatigue, crack growth or reliability assessment.

References for the Goodman equation and linear damage accumulation:
[NASA report 19800004812, p. 17](https://ntrs.nasa.gov/api/citations/19800004812/downloads/19800004812.pdf)
and [NACA TN 3293 (experimental examination of cumulative damage)](https://ntrs.nasa.gov/api/citations/19930084130/downloads/19930084130.pdf).

### Geometrically nonlinear elastic trusses (0.9 development)

`solve_nonlinear_truss(nodes, elements, E, A, loads, fixed_dofs, steps=20)`
accepts planar or spatial pin-jointed bars with zero constrained translations,
scalar or elementwise elastic modulus and area, and proportional static loads
of fixed direction. With reference length L and current length l, its axial
law is N = EA(l-L)/L (tension positive) and its spatial internal force is
N[-n,n], where n is the current unit direction. The consistent tangent has
material EA/L times n⊗n and geometric N/l times (I-n⊗n) terms. The
formulation permits arbitrary rigid rotations but assumes small elastic axial
strains; it excludes material yielding, member buckling and bending.

```python
from mechfem import solve_nonlinear_truss
r = solve_nonlinear_truss([[-1,0],[1,0],[0,.3]], [[0,2],[1,2]],
                          10e9, 1e-4, [0,0,0,0,0,-5000],
                          [0,1,2,3], steps=20)
print(r['displacements'], r['axial_forces'])
```

The solver runs proportional load increments with consistent Newton tangent,
residual backtracking and scaled positive-definite tangent checks. It returns
displacements, residual reactions, axial forces/strains, full displacement
history, each load factor, free-degree residual norm and iteration count.
`NonlinearConvergenceError` indicates that a stable path could not be resolved;
no unconverged result is returned. Load control cannot trace unstable paths,
snap-through or post-limit-point behavior; use finer increments to check branch
and solution convergence. No follower loads or prescribed nonzero displacement.
The comparison tests cover exact axial response, rigid rotation, finite-difference
tangent, symmetric two-bar equilibrium at finite displacement, and rejected
initial mechanism and beyond-limit-point loading.

Reference: [L. L. Yaw, 2D Co-rotational Truss Formulation](https://gab.wallawalla.edu/~louie.yaw/Co-rotational_docs/2Dcorot_truss.pdf),
and [OpenSees corotational truss documentation](https://opensees.berkeley.edu/OpenSees/manuals/comparisonManual/632.htm).

### Uniaxial elastoplastic material and reversed loading

Set `yield_stress` and `hardening` (stress units) to enable rate-independent
uniaxial isotropic hardening in the corotational truss solver. The yield radius
is `sigma_y + H*p`, with cumulative plastic strain `p`. The elastic trial
stress uses the committed plastic strain; when the yield function is positive,
the plastic increment is `f/(E+H)` in the trial-stress direction, and the
consistent post-yield tangent is `E*H/(E+H)`. `hardening` is H, not that slope.
Every equilibrium iteration and line search starts from the previous converged
material state; only a converged increment commits the new state. The public
`uniaxial_return_mapping` can also evaluate this law independently.

```python
from mechfem import solve_nonlinear_truss
r = solve_nonlinear_truss([[0,0],[2,0]], [[0,1]], 200e9, 1e-4,
    [0,0,30000,0], [0,1,3], yield_stress=250e6, hardening=10e9,
    load_factors=[0, .5, 1, .5, 0, -.5, -350/300])
print(r['plastic_strains'], r['accumulated_plastic_strains'])
```

The explicit history starts at zero and overrides the uniform increment
count. Its factors may reverse sign; returned forces and reactions refer to
the final factor. Displacement, axial-force, axial-strain, plastic-strain and
cumulative-plastic-strain histories include the initial zero state. Synthetic
benchmark: 300 MPa tensile peak gives 0.005 irreversible strain, unload to
zero retains that strain, reverse to -350 MPa gives plastic strain zero and
cumulative plastic strain 0.01. The material permits H=0, but a force-controlled
structure can lose stiffness beyond yield and is then rejected. This model
assumes uniaxial small engineering strain, with no necking, damage,
Bauschinger/kinematic hardening, multiaxial yield or local member buckling.

Reference: [OpenSees uniaxial HardeningMaterial return mapping](https://opensees.berkeley.edu/OpenSees/api/doxygen2/html/HardeningMaterial_8cpp-source.html), isotropic-only specialization.

### Reissner–Mindlin plate bending, MITC4 (0.9 development)

The `plate_element(coords,E,nu,thickness,pressure=0)` uses four CCW planar
nodes, each with transverse motion and two director slopes `[w,beta_x,beta_y]`.
The curvature vector is `[beta_x,x, beta_y,y, beta_x,y+beta_y,x]` and shear is
`grad(w)-beta`. Interpolating covariant shear at opposite edge midpoints (MITC4)
and using full 2x2 quadrature avoids the zero-energy mechanism of one-point
shear integration and mitigates shear locking. The isotropic bending and shear
rigidities are `D=Et^3/[12(1-nu^2)]`, `S=kappa Gt`, with default κ=5/6.
`solve_plate` assembles a mesh of these elements under constant or callable
transverse pressure; restraints are zero prescribed DOF indices. It returns
nodal motions, residual reactions, consistent loads, and element-centroid
bending/shear resultants. `plate_resultants` evaluates a specified point.

```python
from mechfem import rectangular_plate
r = rectangular_plate(1, 1, 8, 8, 200e9, .3, .01, 1000,
                      boundary="simply_supported", loading="sine")
print(r['center_displacement'], r['analytical_center'])
```

The convenience mesh supports hard simply supported edges (w and tangential
rotation fixed) or clamped edges, constant pressure or `q0 sin(pi x/a) sin(pi y/b)`.
For the hard simply supported sine case the director is proportional to the
gradient of the sine mode. Substituting into the Reissner–Mindlin equilibrium
equations gives exact center displacement `q0/(D k^4)+q0/(S k^2)`, where
`k^2=(pi/a)^2+(pi/b)^2`. This includes both bending and transverse shear.
The test compares independent analytical displacement and bending moment,
checks reactions and integrated pressure, rigid modes and a constant curvature
patch, and converges from 4×4 to 16×16 elements for thickness-to-span ratios
0.1, 0.01 and 0.001. All 16×16 center errors are below 0.3% on the tested
square. The model is linear elastic, small displacement and rotation, isotropic
and flat. It excludes membrane loads, geometric nonlinearity, shell curvature
and through-thickness 3D stress. Refine the mesh and check theory applicability.
Dense assembly is intended for small meshes.

References: [Bathe and Brezzi, Analysis of MITC4 and MITC9 plate bending elements](https://web.mit.edu/kjb/www/Publications_Prior_to_1998/A_Simplified_Analysis_of_Two_Plate_Bending_Elements_The_MITC4_and_MITC9_Elements.pdf)
and [Bathe et al., Displacement and Stress Convergence of the MITC Plate Bending Elements](https://web.mit.edu/kjb/www/Publications_Prior_to_1998/Displacement_and_Stress_Convergence_of_the_MITC_Plate_Bending_Elements.pdf).

### Flat-facet shell analysis (0.9 development)

`shell_element` combines a fully integrated isoparametric Q4 plane-stress
membrane and MITC4 plate bending/shear in a local facet frame. Each strictly
planar quadrilateral has six global DOF per node `[Ux,Uy,Uz,Rx,Ry,Rz]`.
The local director slopes are `[-theta_y,theta_x]`. A small numerical penalty
(default `1e-4*Gt`) couples the interpolated drilling rotation to the membrane
continuum spin `(v,x-u,y)/2`. This preserves all six rigid modes and an affine
membrane patch; it is not physical rotational stiffness. `solve_shell` returns
centroid local membrane, bending and shear resultants with the element axes,
reactive forces/moments, and the fraction of strain energy in the drill penalty.
Loads may be per-face normal pressures plus global nodal forces and moments.

```python
from mechfem import cylindrical_shell, folded_shell
c = cylindrical_shell(1, 2, 16, 2, 200e9, .3, .01, 1000)
print(c['mean_radial_displacement'], c['analytical_faceted'])
f = folded_shell(1, 1, 45, 2, 2, 200e9, .3, .03, 100)
```

The open-cylinder convenience model fixes axial displacement at one circular
end, allows free axial contraction at the other, removes rigid in-plane
motion by three compatible tangential restraints, and applies pressure to the
facets (no end caps). The smooth membrane reference is radial displacement
`q R²/(Et)`; for a regular N-facet polygon under face-normal pressure the
exact membrane displacement is that reference times `cos(pi/N)`. This follows
from circumferential force equilibrium of the two neighboring chords at each
joint and chord extension `u_r/R`. Tests recover both the radial and axial
Poisson displacement, hoop force, and converge to the smooth exact value
with 8,16,32 facets (32-facet error below 0.5%). Additional benchmarks check
rigid modes, rotated-frame invariance, flat plate equivalence, a folded
constant membrane patch at three drill penalties, and global force/moment
balance for a folded cantilever. The surface is represented by planar facets;
warped elements are rejected. Thin curved shells with bending, complex stress
fields, geometric/material nonlinearities or local buckling are not validated
by this simple membrane example. Refine the mesh and vary the drill penalty.

References: [Jin and Austin, Analysis and Evaluation of a Shell Finite Element with Drilling Degree of Freedom](https://drum.lib.umd.edu/items/586c9ea6-c6e4-429f-963e-d3542c73a06b),
[OpenSees ShellMITC4 documentation](https://opensees.berkeley.edu/OpenSees/manuals/usermanual/640.htm),
and [Abaqus shell section behavior: drilling penalty](https://docs.software.vt.edu/abaqusv2026/English/SIMACAEELMRefMap/simaelm-c-shellsectionbehavior.htm).
The formulation here is a flat-facet small-displacement implementation, not an
implementation of the general curved OpenSees or Abaqus element.

### Reference section and material catalog

`section_catalog()` lists 24 curated nominal steel-profile geometries:
IPE, HE B (HEB/IPB), tapered UPN (also called UNP), hot-finished SHS and
circular hollow sections. `section_properties(name)` returns geometric
properties with explicit units, including SI `area_m2`, `Iy_m4`, `Iz_m4`
and `J_m4`; a null J indicates unavailable torsion data. For I/HE/channel
profiles y-y is the strong axis. UPN is unsymmetric about its minor axis;
do not treat arbitrary axes or the shear center as interchangeable.

`material_properties(name, thickness_mm)` returns one of six curated
reference materials (S235JR, S275JR, S355JR, EN AW-6060 T6 extrusion and
EN AW-6082 T6 open/hollow extrusions) with nominal ambient elastic
properties and minimum yield or 0.2%-proof and tensile strengths for the
specified product thickness. It refuses out-of-range thickness. These are
not design allowables, certified lot properties or fatigue data. Verify
product form, grade, temper, thickness and service environment. G for steel
is derived from E and ν; aluminum ν is inferred from rounded typical E/G.

```python
from mechfem import section_properties, material_properties
s = section_properties('IPE 200')
m = material_properties('S355JR', 8.5)
print(s['area_m2'], s['Iy_m4'], m['E_Pa'])
```

Sources: [ArcelorMittal IPE](https://orangebook.arcelormittal.com/node/232),
[HE](https://orangebook.arcelormittal.com/node/16),
[UPN and steel grades, 2024 catalog pp. 14, 100–101](https://sections.arcelormittal.com/sections/repository/Sections/Sections_MB_ArcelorMittal_FR_EN_DE.pdf),
[SCI P374 worked examples for SHS](https://steelconstruction.info/images/6/6b/SCI_P374.pdf),
[SSAB Domex Tube 355J2H nominal CHS dimensions](https://www.ssab.com/en/brands-and-products/ssab-domex/product-offer/tube-355-j2h)
(CHS area and inertia calculated from the circle-annulus formulas),
[structural steel physical reference](https://steelconstruction.info/upload/Wiki-Files/6/64/Bauforumstahl_EPD_2018.pdf#page=3),
[Hydro 6060](https://www.hydro.com/Document/Doc/Hydro%20EN%20AW%206060.PDF?docId=7822)
and [Hydro 6082](https://www.hydro.com/Document/Index?id=7824&name=Hydro+EN+AW+6082.PDF).

### Unit conversion

`convert_units(value, from_unit, to_unit)` converts finite scalar quantities
within a dimension. It supports common SI/metric and US customary lengths,
areas, section moduli, area moments, forces, moments, stresses, line loads,
mass/density, angle, absolute/difference temperature, frequency and energy.
Use `unit_catalog()` for exact unit strings and their SI scaling/offset.
Mass (`lbm`) is distinct from force (`lbf`), and absolute temperature (`°F`)
is distinct from a temperature difference (`Δ°F`). A mismatched dimension
or absolute temperature below 0 K is rejected. The international foot
(0.3048 m), inch (0.0254 m), avoirdupois pound (0.45359237 kg) and standard
gravity (9.80665 m/s²) define the conversion factors.

```python
from mechfem import convert_units
print(convert_units(1, 'ksi', 'MPa'))   # about 6.894757
print(convert_units(2, 'kip', 'kN'))    # about 8.896443
```

Reference: [NIST SP 811, Appendix B](https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors)
and [exact pound-force note](https://www.nist.gov/pml/special-publication-811/nist-guide-si-footnotes).

### DXF centerline exchange

`read_dxf(text, unit=None, tolerance=1e-7, ignore_unsupported=False)` parses
ASCII group-code DXF LINE, straight LWPOLYLINE and straight legacy 2D
POLYLINE records into nodes in metres and zero-based member pairs. It reads
supported `$INSUNITS` codes (m, mm, cm, in, ft, yd); unitless or unsupported
units require an explicit override. Endpoints within the specified metric
merge tolerance are shared, duplicate members are counted and removed, and
ambiguous merges or zero-length members are refused. Intersections away
from endpoints are not split. Curved bulges, nonplanar coordinates beyond
tolerance, non-default extrusion/OCS and paper space are rejected. Other
entity types can be ignored only with explicit opt-in and a returned count.
`write_dxf(nodes, elements, unit="m")` writes R2000 LINE centerlines and
unit metadata; input coordinates are always in metres. Isolated or coincident
nodes are not represented and are rejected at export.

```python
from mechfem import read_dxf, write_dxf
text = write_dxf([[0,0],[2,0],[2,1]], [[0,1],[1,2]], unit='mm')
result = read_dxf(text)
print(result['nodes'], result['elements'])
```

This is geometry-only interchange, not a comprehensive CAD reader; no loads,
materials, constraints, layers, blocks or section shapes are reconstructed.
An independent `ezdxf 1.4.5` round-trip read/audit and generated-polyline import
were passed, with zero audit errors/fixes. Optional reproduction:
`python -m pip install ezdxf==1.4.5` then `python tests/check_dxf_interop.py`.
The core package does not depend on ezdxf. No proprietary CAD application
was executed during this check.

Documentation: [Autodesk LINE group codes](https://help.autodesk.com/cloudhelp/2020/ENU/AutoCAD-DXF/files/GUID-FCEF5726-53AE-4C43-B4EA-C84EB8686A66.htm),
[LWPOLYLINE](https://help.autodesk.com/cloudhelp/2024/ENU/AutoCAD-DXF/files/GUID-748FC305-F3F2-4F74-825A-61F04D757A50.htm),
[POLYLINE](https://help.autodesk.com/cloudhelp/2023/ENU/AutoCAD-DXF/files/GUID-ABF6B778-BE20-4B49-9B58-A94E64CEFFF3.htm)
and [HEADER unit code](https://help.autodesk.com/cloudhelp/2026/ENU/AutoCAD-DXF/files/GUID-A85E8E67-27CD-4C59-BE61-4DC9FADBE74A.htm).

### Abaqus/Standard input-file export

`write_abaqus_inp(nodes,elements,E,A,loads,fixed_dofs,frame=None)` produces
an SI metre/newton/pascal small-displacement static deck. Pin-jointed
planar/spatial trusses use T2D2/T3D2 with a solid axial section. For a planar
Euler–Bernoulli beam/frame set `frame=I` (m⁴); the deck uses B23, planar
DOFs 1/2/6 and first section axis (0,0,-1). The required unused I22 and J
values of the planar general-section record are explicitly labelled as
placeholders, not real properties. For a spatial beam/frame set
`frame=(Iy,Iz,G,J)`; B33 sections use per-member local axes identical to
MechFEM's cross-product orientation, with the vertical fallback. Geometry,
common elastic section, nodal forces/moments and zero restraints transfer.
The output requests field displacement, reactions and section results.

```python
from mechfem import write_abaqus_inp
text = write_abaqus_inp([[0,0],[2,0]], [[0,1]], 200e9, .01,
    [0,0,0,0,-1000,0], [0,1,2], frame=8e-6)
with open('cantilever.inp', 'w') as f:
    f.write(text)
```

Uniform planar transverse line loads (`distributed` pairs in N/m,
positive in MechFEM's local downward direction) are exported as actual
uniform global PX/PY DLOADs. Varying line loads require explicit
`allow_equivalent=True`: the linear beam's consistent nodal loads preserve
nodal displacements and reactions but not interior section-load/stress
recovery. Such decks carry a clear warning. Tests inspect the generated
node/element/constraint/force cards, spatial local axes, line-load
components and the independent triangular cantilever tip-deflection
and resultant benchmark. Five generated benchmark decks have been executed in Abaqus/Standard 2023;
all completed, and 20 observed quantities matched analytical references
within 0.00001%. See [the benchmark archive](abaqus/exported/README.md).
Run and check other decks there before relying on results.
An independent meshio 5.3.5 parser read the T2D2/T3D2 geometries correctly;
its Abaqus reader does not support B23, so that is not a beam solver check.
No modal/dynamic/nonlinear/plate/shell export or automatic mesh refinement.

References: [Abaqus beam selection including B23/B33](https://docs.software.vt.edu/abaqusv2026/English/SIMACAEELMRefMap/simaelm-c-beamelem.htm),
[beam general section cards](https://docs.software.vt.edu/abaqusv2026/English/SIMACAEKEYRefMap/simakey-r-beamgeneralsection.htm),
[beam section behavior](https://docs.software.vt.edu/abaqusv2026/English/SIMACAEELMRefMap/simaelm-c-beamsectionbehavior.htm),
[orientation](https://docs.software.vt.edu/abaqusv2026/English/SIMACAEELMRefMap/simaelm-c-beamcrosssection.htm),
[beam line loads](https://docs.software.vt.edu/abaqusv2026/English/SIMACAEPRCRefMap/simaprc-c-loaddistributed.htm).
