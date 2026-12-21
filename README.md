# MechFEM | کارگاه استاتیک

**[راهنمای فارسی](GUIDE-FA.md)** · [Offline studio](src/mechfem/studio.html) · [Verification](VALIDATION.md)

برای شروع، مخزن را دانلود و از حالت فشرده خارج کنید. فایل `src/mechfem/studio.html` را در مرورگر باز کنید. در ویندوز می‌توانید روی `Start-MechFEM.cmd` هم دوبار کلیک کنید. محیط آموزشی به اینترنت، سرور یا نصب پایتون نیاز ندارد.

## Start with a drawing

Open the local [studio page](src/mechfem/studio.html) in a modern browser.
The Persian interface includes nine worked models. Select a node to change
its support, point load or applied moment. Select a member to split it or
apply uniform, triangular or trapezoidal transverse loading.
The studio updates reactions, axial forces, shear, bending moments, normal
stress and displacement after each edit. Print the current view or save a
JSON project. No model data is sent to a server.

The standalone Windows build opens the same local page by default.
Use `MechFEM.exe --advanced` for the existing desktop workbench with
vibration modes and tabulated reports. The two interfaces have distinct
JSON formats. The browser solver is implemented in JavaScript in the HTML
file. Run its numerical tests with `node --test tests/studio.test.cjs`.
Run the Python tests separately with `python -m pytest`.

### Scope

The studio uses direct stiffness, linear elasticity and small displacements.
Trusses have ideal pins. Beams and frames include axial displacement and
Euler–Bernoulli bending with rigid internal connections. One symmetric
section is shared by all members. Normal stress excludes shear. Deflection
peaks are sampled estimates. The studio accepts up to 100 nodes and 300
members. Load is applied explicitly, including any desired self-weight.
This teaching tool does not check design codes, buckling or yielding.

## Python library and advanced analysis


![MechFEM - Finite Element Analysis in Python](mechfem-banner.png)
**An Open-Source Python Framework for Computational Mechanics and Finite Element Analysis**

MechFEM is a modular Python framework for computational mechanics and structural finite element analysis (FEA).

The project provides numerical implementations for beam, truss, and frame structures, together with static analysis, modal analysis, transient dynamics, frequency response, damping utilities, visualization, and engineering verification.

The main goals are transparency, reproducibility, modularity, and analytical validation.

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

## Quick Start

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
python -m pip install "mechfem[visualization]"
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

The following example performs modal analysis of a simply supported or otherwise constrained beam model, depending on the selected boundary conditions.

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

`examples/beam_modal_example.py`

## Documentation

- [Theoretical Foundation and FEM Formulations](docs/theory.md)
- [Validation Documentation](VALIDATION.md)

## Technology Stack

- Python
- NumPy
- Matplotlib
- pytest
- setuptools
- GitHub Actions

## Running Tests

Install the testing dependencies:

```bash
python -m pip install -e ".[test,visualization]"
```

Run the complete test suite:

```bash
pytest -v
```

## Project Structure

```text
MechFEM/
├── src/
│   └── mechfem/
│       ├── __init__.py
│       ├── beam.py
│       ├── truss.py
│       ├── frame.py
│       ├── structural_analysis.py
│       ├── convergence.py
│       ├── modal.py
│       ├── dynamics.py
│       ├── frame_dynamics.py
│       ├── damping.py
│       └── visualization.py
├── tests/
├── examples/
├── docs/
├── .github/
│   └── workflows/
├── pyproject.toml
├── VALIDATION.md
├── LICENSE
└── README.md
```

## Verification and Validation

MechFEM uses analytical solutions, numerical benchmarks, and automated tests to evaluate its implementations.

Validation activities include:

- Analytical benchmark comparisons.
- Structural equilibrium checks.
- Mesh refinement studies.
- Modal frequency verification.
- Transient dynamic response verification.
- Frequency response verification.
- Numerical consistency checks.
- Automated regression testing.

Passing automated tests does not guarantee accuracy for every possible engineering configuration. Users should independently verify their models, boundary conditions, material properties, and numerical results before using the software in engineering applications.

## Development Status

**Current version:** 0.1.0

**Release stage:** Initial release preparation.

The project includes beam, truss, and frame analysis, structural post-processing, mesh convergence, modal analysis, linear transient dynamics, frequency response, damping utilities, visualization, and automated tests.

Future development may include nonlinear structural analysis, solid mechanics, plate elements, and advanced numerical methods.

## Contributing

Contributions, suggestions, bug reports, and research collaborations are welcome.

## License

This project is distributed under the MIT License. See [LICENSE](LICENSE) for details.

## Links

- **Repository:** https://github.com/revengeramh/MechFEM
- **Issues:** https://github.com/revengeramh/MechFEM/issues
- **Maintainer:** [revengeramh](https://github.com/revengeramh)
## Desktop workbench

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
plot and numerical tables. See [Persian guide](GUIDE-FA.md).

The desktop adapter assumes uniform properties, symmetric outer fibers,
small displacements and nodal loading. Stress colors use signed normal stress
of greatest magnitude, excluding shear. The displacement summary uses nodes
only. Desktop limits are 120 nodes and 500 members. Refine the mesh before
interpreting higher modes. Transient and forced response remain Python APIs.

### Mouse sketch and Windows executable

Choose Sketch and use Member to chain endpoints, right-click to finish.
Set Grid in meters, use the wheel to zoom and Fit to recenter. Node adds
a joint, Move drags it, Erase deletes joints or members, Ctrl+Z undoes.
Crossings are unconnected unless drawn as separate members sharing a node.
Apply updates the node table. Assign supports and loads before solving.

To build on Windows with a Tk-enabled Python, install the visualization
extra and PyInstaller, then run `build-windows.cmd`. The single-file
`dist/MechFEM.exe` includes its Python runtime. From an empty writable
directory run the executable with `--self-test` to exercise the sketch,
solvers and PDF export. This writes verification.pdf and verified.txt.
