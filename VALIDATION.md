# MechFEM - Numerical Verification and Validation

[Abaqus/Standard 2023 comparison](docs/abaqus/) covers a plane truss, a space truss, bending and torsion of a cantilever, and the first three planar buckling factors. Run `python -m examples.abaqus_comparison` to reproduce the checks from printed results.

The CI **solver parity** check runs all nine planar teaching models in both the JavaScript UI solver and the Python API. It compares nodal displacements, support reactions and axial member forces in SI units, using independent Gauss integration for distributed loads. Run `python tests/check_solver_parity.py` from the repository root with Node.js and the package installed. This complements, not replaces, analytical and Abaqus checks.

## 1. Introduction

This document describes the numerical verification and validation strategy of the MechFEM finite element framework.

The purpose of these tests is to evaluate the mathematical consistency, numerical behavior, and implementation reliability of the developed finite element modules.

The current validation activities include:

- Euler-Bernoulli beam analysis.
- Two-dimensional truss analysis.
- Two-dimensional frame analysis.
- Structural post-processing.
- Mesh convergence analysis.
- Undamped modal analysis.
- Transient dynamic analysis using the Newmark-beta method.
- Harmonic force generation.
- Frequency-domain response analysis.
- Rayleigh damping formulation.
- Numerical matrix verification.

## 2. Beam Element Validation

The Euler-Bernoulli beam element stiffness matrix is checked for symmetry.

A cantilever beam subjected to a transverse tip load is compared against the analytical Euler-Bernoulli beam solution.

The analytical tip displacement is:

$$
\delta = \frac{FL^3}{3EI}
$$

The analytical tip rotation is:

$$
\theta = \frac{FL^2}{2EI}
$$

The numerical results are compared with these analytical expressions.

## 3. Two-Dimensional Truss Validation

The [bridge depth study](docs/bridge-depth.md) compares three geometries with equilibrium and virtual work. Reproduce it with `python -m examples.bridge_depth`. Both the [Python example](examples/bridge_depth.py) and [Windows static solver test](tests/studio.test.cjs) check the top chord force and the vertical displacement at joint B.

The two-dimensional truss element stiffness matrix is checked for symmetry.

A triangular truss model is used to verify:

- Nodal displacement calculations.
- Support reaction calculations.
- Structural equilibrium.
- Axial force calculations.
- Normal stress calculations.

The element length is calculated as:

$$
L = \sqrt{(x_2-x_1)^2+(y_2-y_1)^2}
$$

The axial deformation of an element is:

$$
\delta = c(u_2-u_1)+s(v_2-v_1)
$$

The axial strain is:

$$
\varepsilon = \frac{\delta}{L}
$$

The corresponding linear elastic stress is:

$$
\sigma = E\varepsilon
$$

## 4. Analytical Displacement Validation

For a one-dimensional axial bar subjected to an axial force, the analytical displacement is:

$$
\delta = \frac{FL}{AE}
$$

Where:

- F: Applied axial force.
- L: Bar length.
- A: Cross-sectional area.
- E: Young's modulus.

The numerical displacement is compared against the analytical solution.

## 5. Structural Analysis Validation

The structural post-processing module is evaluated using simple axial member configurations.

The validation includes:

- Element length calculation.
- Axial elongation calculation.
- Axial strain calculation.
- Normal stress calculation.
- Axial force calculation.
- Element strain energy calculation.

For a linearly elastic axial member, the strain energy is:

$$
U = \frac{1}{2}N\delta
$$

The numerical results are checked against the corresponding analytical relationships.

## 6. Mesh Convergence Validation

Mesh convergence analysis is evaluated using multiple beam discretizations.

The numerical displacement results are compared against an analytical reference solution.

The absolute error is:

$$
e_{\mathrm{abs}} = |u_h-u_{\mathrm{ref}}|
$$

The relative error is:

$$
e_{\mathrm{rel}} = \frac{|u_h-u_{\mathrm{ref}}|}{|u_{\mathrm{ref}}|}
$$

The validation checks include:

- Correct mesh refinement ordering.
- Finite displacement values.
- Non-negative error values.
- Expected error reduction with mesh refinement.
- Convergence rate calculation.

## 7. Modal Analysis Validation

Modal analysis is verified using the generalized eigenvalue problem:

$$
\mathbf{K}\boldsymbol{\phi} = \omega^2\mathbf{M}\boldsymbol{\phi}
$$

The numerical implementation is evaluated through:

- Natural frequency calculation.
- Angular frequency calculation.
- Mode shape reconstruction.
- Boundary condition enforcement.
- Positive eigenvalue verification.
- Mass matrix symmetry and positive definiteness.
- Finite numerical results.

### 7.1 Analytical Single-Element Truss Benchmark

A single horizontal truss element is considered.

The first node is fully constrained, and the transverse degree of freedom at the second node is constrained.

The remaining free degree of freedom represents axial vibration.

For a truss element with consistent mass formulation, the reduced stiffness and mass matrices are:

$$
K_{ff} = \frac{EA}{L}
$$

$$
M_{ff} = \frac{\rho AL}{3}
$$

The angular natural frequency is:

$$
\omega = \sqrt{\frac{K_{ff}}{M_{ff}}}
$$

Simplifying:

$$
\omega = \frac{1}{L}\sqrt{\frac{3E}{\rho}}
$$

The analytical natural frequency in Hertz is:

$$
f = \frac{1}{2\pi L}\sqrt{\frac{3E}{\rho}}
$$

The numerical natural frequency calculated by MechFEM is compared against this analytical result.

This benchmark verifies the consistent mass matrix and generalized eigenvalue solver for the specified single-element configuration.

## 8. Transient Dynamic Analysis Validation

Transient dynamic analysis is implemented using the Newmark-beta time integration method.

The governing equation of motion is:

$$
\mathbf{M}\ddot{\mathbf{u}}+\mathbf{C}\dot{\mathbf{u}}+\mathbf{K}\mathbf{u}=\mathbf{F}(t)
$$

Where:

- M: Global mass matrix.
- C: Damping matrix.
- K: Global stiffness matrix.
- u: Displacement vector.
- du/dt: Velocity vector.
- d2u/dt2: Acceleration vector.
- F(t): Time-dependent force vector.

The Newmark-beta method calculates displacement, velocity, and acceleration at successive time steps.

The automated verification includes:

- Free-vibration response compared with an analytical single-degree-of-freedom solution.
- Constant-force response compared with an analytical solution.
- Enforcement of fixed degrees of freedom.
- Finite displacement, velocity, and acceleration results.
- Validation of strictly increasing time values.
- Input and matrix consistency checks.

For an undamped single-degree-of-freedom system with zero initial velocity and initial displacement u0, the analytical free-vibration displacement is:

$$
u(t) = u_0\cos(\omega_n t)
$$

The natural angular frequency is:

$$
\omega_n = \sqrt{\frac{k}{m}}
$$

The numerical displacement history is compared against this analytical response.

## 9. Harmonic Force Validation

The harmonic force generation function is verified against:

$$
F(t) = F_0\sin(2\pi f t+\varphi)
$$

Where:

- F0: Force amplitude.
- f: Excitation frequency in Hz.
- phi: Initial phase in radians.

The automated tests evaluate:

- Correct force history dimensions.
- Agreement with the analytical harmonic expression.
- Correct force amplitude.
- Correct degree-of-freedom assignment.
- Rejection of invalid frequencies and degree-of-freedom indices.

## 10. Frequency Response Validation

The frequency-domain response of a linear system is governed by:

$$
\left(\mathbf{K}-\omega^2\mathbf{M}+i\omega\mathbf{C}\right)\mathbf{X}=\mathbf{F}
$$

Where:

- omega: Excitation angular frequency.
- i: Imaginary unit.
- X: Complex displacement response.
- F: Complex force amplitude vector.

The implementation returns:

- Excitation frequencies.
- Complex displacement responses.
- Displacement amplitudes.
- Displacement phases.

The automated tests include:

- Comparison with the analytical single-degree-of-freedom frequency response.
- Verification of amplitude and phase calculations.
- Static-response agreement at zero excitation frequency.
- Enforcement of fixed degrees of freedom.
- Rejection of negative frequencies.
- Detection of singular frequency-response systems.
- Validation of force vector dimensions.

For a single-degree-of-freedom system, the analytical complex response is:

$$
X(\omega) = \frac{F_0}{k-\omega^2m+i\omega c}
$$

The numerical response is compared with this expression.

## 11. Rayleigh Damping Validation

Rayleigh damping is represented by:

$$
\mathbf{C} = \alpha\mathbf{M}+\beta\mathbf{K}
$$

Where:

- alpha: Mass-proportional damping coefficient.
- beta: Stiffness-proportional damping coefficient.

For a specified damping ratio zeta at two distinct natural circular frequencies omega1 and omega2, the coefficients are calculated as:

$$
\alpha = \frac{2\zeta\omega_1\omega_2}{\omega_1+\omega_2}
$$

$$
\beta = \frac{2\zeta}{\omega_1+\omega_2}
$$

The damping implementation is evaluated through:

- Matrix dimension consistency.
- Matrix symmetry.
- Finite coefficient validation.
- Non-negative coefficient validation.
- Calculation of coefficients from two natural frequencies.
- Calculation of coefficients using selected modal frequencies.

The damping matrix is subsequently used by the transient dynamic analysis functionality.

## 12. Automated Testing

The project uses pytest for automated unit and numerical verification.

GitHub Actions runs Python and JavaScript tests on pushes and pull requests to the main branch.

The automated tests cover:

- Element stiffness matrix properties.
- Analytical displacement benchmarks.
- Structural stability checks.
- Material and geometry validation.
- Structural post-processing.
- Mesh convergence behavior.
- Modal analysis.
- Transient dynamic analysis.
- Harmonic force generation.
- Frequency response analysis.
- Rayleigh damping functionality.
- Visualization functionality.
- Example script execution.

Passing automated tests confirms that the tested cases satisfy their specified assertions. It does not establish accuracy for every possible structural configuration.

## 13. Expanded release-candidate numerical validation

The historical beam, truss, frame, linear dynamics and visualization cases
remain regression tests. The candidate adds separate analytical and numerical
checks for the following scoped capabilities.

| Method | Independent or invariant check | Acceptance scope |
|---|---|---|
| 3D statics | Earlier Abaqus truss and cantilever results; global equilibrium | Shared-section linear truss and Euler–Bernoulli frame |
| 3D modal | Axial, torsional and flexural frequencies, mass-normalization and mode orthogonality | Consistent mass; no prestress or forced 3D response |
| Load combinations | Linear superposition; signed governing extrema | Fixed model and user-specified factors |
| Influence/moving loads | Exact simply-supported reaction, shear and moment ordinates and events | Quasi-static axle loads with one-sided shear extrema |
| Fatigue | Log-log interpolation, Goodman tensile correction, Miner summation | User-supplied uniaxial S-N data, no extrapolation or yield check |
| Corotational truss | Exact two-bar equilibrium, rigid-motion/tangent checks | Small axial strain and stable force-controlled path |
| Material nonlinearity | Uniaxial return mapping, hardening, reversed load history | Isotropic elastoplastic bars, no general plasticity model |
| MITC4 plate | Rigid modes, constant-curvature/shear patches, energy, mesh convergence | Single sinusoidal mode below 0.3% center-deflection error at 16×16 in tested thin/thick cases |
| Flat-facet shell | Six rigid modes, rotated invariance, flat-plate reduction, folded membrane patch | Faceted cylinder exact discrete membrane reference; below 0.5% error vs smooth reference at 32 facets |
| Exchange | Actual five exported Abaqus/Standard 2023 jobs; DXF entity/units roundtrip | 20 nonzero exported values with maximum relative difference below 0.00001%; variable line loads use equivalent nodal loads |

See the actual [Abaqus export verification](docs/abaqus/exported/README.md),
[Python analysis guide](docs/python.md), and tests/test_space_modal.py,
tests/test_load_cases.py, tests/test_influence.py, tests/test_fatigue.py,
tests/test_nonlinear.py, tests/test_plasticity.py, tests/test_plate.py,
tests/test_shell.py and tests/test_abaqus_export.py. The release-candidate
CI separately executes Python 3.9–3.15, Windows Python 3.15, JS/Python
parity, Edge integration, native Windows executable and clean-runner
installed/portable acceptance, wheel/sdist checks and installed example
smoke tests. Office archives are checked against computed report tables.
See the [roadmap audit](docs/roadmap-audit.md) for product limitations.

## 14. Remaining independent validation

This is verification of selected numerical models, not certification for
production design. Further independent multi-element nonlinear and
plate/shell comparisons with external FEM codes, more load/boundary
combinations, material testing, and design-code review are valuable next
steps. Plane stress/strain continuum elements and general nonlinear
frames or shells are not claimed. A commercial solver comparison of a few
linear exported decks must not be extrapolated to all analyses.

---

**Project:** MechFEM

**Repository:** https://github.com/revengeramh/MechFEM
