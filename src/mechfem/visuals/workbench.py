"""SI model adapter and element interpolation for the desktop workbench."""

import numpy as np

from mechfem.solvers.planar.beam import solve_beam
from mechfem.solvers.planar.frame import solve_frame
from mechfem.solvers.planar.truss import solve_truss, calculate_truss_results
from mechfem.solvers.dynamic.modal import (
    analyze_beam_modal,
    analyze_frame_modal,
    analyze_truss_modal,
)

# Rows: x, y, Fx, Fy, M, lock X, lock Y, lock rotation
EXAMPLES = {
    "Truss": (
        [[0, 0, 0, 0, 0, 1, 1, 0], [4, 0, 0, 0, 0, 0, 1, 0], [2, 3, 0, -10000, 0, 0, 0, 0]],
        [[0, 1], [0, 2], [1, 2]],
    ),
    "Frame": (
        [
            [0, 0, 0, 0, 0, 1, 1, 1],
            [0, 3, 0, 0, 0, 0, 0, 0],
            [4, 3, 10000, 0, 0, 0, 0, 0],
            [4, 0, 0, 0, 0, 1, 1, 1],
        ],
        [[0, 1], [1, 2], [2, 3]],
    ),
    "Beam": (
        [[i, 0, 0, -1000 if i == 4 else 0, 0, 0, int(i == 0), int(i == 0)] for i in range(5)],
        [[i, i + 1] for i in range(4)],
    ),
}
FIELDS = ["E (Pa)", "Area (m²)", "I (m⁴)", "Density (kg/m³)", "Outer fiber c (m)"]


def example(kind):
    nodes, members = EXAMPLES[kind]
    return dict(
        kind=kind,
        properties=[2e11, 0.01, 8e-6, 7850, 0.05],
        nodes=[row[:] for row in nodes],
        members=[e[:] for e in members],
    )


def analyze(model):
    kind = model["kind"]
    active = {"Beam": [1, 2], "Truss": [0, 1], "Frame": [0, 1, 2]}[kind]
    props = np.asarray(model["properties"], float)
    if props.shape != (5,) or not np.isfinite(props).all() or min(props) <= 0:
        raise ValueError("Enter positive, finite section and material properties.")
    E, A, I, rho, c = props
    rows = np.asarray(model["nodes"], float)
    edges = np.asarray(model["members"], float)
    if rows.ndim != 2 or rows.shape[1] != 8 or not 2 <= len(rows) <= 120:
        raise ValueError("Use 2 to 120 nodes with eight fields per row.")
    if not np.isfinite(rows).all() or not np.isin(rows[:, 5:], [0, 1]).all():
        raise ValueError("Check coordinates, loads and support flags.")
    if (
        edges.ndim != 2
        or edges.shape[1] != 2
        or not 1 <= len(edges) <= 500
        or not np.isin(edges, np.arange(len(rows))).all()
    ):
        raise ValueError("Each member needs two existing node numbers.")
    edges = edges.astype(int)
    if len(set(map(tuple, np.sort(edges, axis=1)))) != len(edges):
        raise ValueError("Remove duplicate members.")
    xy = rows[:, :2]
    if np.any(np.all(xy[edges[:, 0]] == xy[edges[:, 1]], axis=1)):
        raise ValueError("A member has zero length.")
    if kind == "Beam" and np.any(rows[:, [1, 2, 5]]):
        raise ValueError("Beam nodes use X, Fy, M, Y lock and rotation lock only.")
    if kind == "Truss" and np.any(rows[:, [4, 7]]):
        raise ValueError("Truss joints cannot carry moments or rotation locks.")
    fixed = np.flatnonzero(rows[:, 5:][:, active].ravel()).tolist()
    loads = rows[:, 2:5][:, active].ravel()
    if not fixed:
        raise ValueError("Add supports before solving.")
    if kind == "Beam":
        args = (xy[:, 0], edges, E, I)
        modal = analyze_beam_modal(*args, A, rho, fixed)
        u, r = solve_beam(*args, loads, fixed)
    elif kind == "Frame":
        args = (xy, edges, E, A, I)
        modal = analyze_frame_modal(*args, rho, fixed)
        u, r = solve_frame(*args, dict(enumerate(loads)), fixed)
    else:
        args = (xy, edges, E, A)
        modal = analyze_truss_modal(*args, rho, fixed)
        u, r = solve_truss(*args, loads, fixed)
    hz = modal["natural_frequencies"]
    if hz[0] < hz[-1] * 1e-7:
        raise ValueError("Ill-conditioned model. Check supports, geometry and units.")

    def expand(vector):
        full = np.zeros((len(rows), 3))
        full[:, active] = vector.reshape(len(rows), -1)
        return full

    displacement = expand(u)
    _, _, stress = curves(xy, edges, displacement, E, c, kind)
    if kind == "Truss":
        _, axial = calculate_truss_results(*args, u)
        stress[:] = axial[:, None]
    modes = np.array([expand(v) for v in modal["mode_shapes"].T])
    if not all(np.isfinite(a).all() for a in (u, r, stress, hz, modes)):
        raise ValueError("Non-finite solution. Check units.")
    return dict(
        xy=xy, edges=edges, u=displacement, reactions=expand(r), stress=stress, hz=hz, modes=modes
    )


def curves(xy, edges, u, E, c, kind):
    """Cubic Hermite bending, linear axial field, signed extreme fiber stress."""
    t = np.linspace(0, 1, 25)
    points, offsets, stresses = [], [], []
    for i, j in edges:
        delta = xy[j] - xy[i]
        length = np.linalg.norm(delta)
        axis = delta / length
        normal = np.array([-axis[1], axis[0]])
        d = u[j, :2] - u[i, :2]
        drift = u[i, :2] + t[:, None] * d
        axial = E * (d @ axis) / length
        bending = np.zeros_like(t)
        if kind != "Truss":
            slope = d @ normal / length
            a, b = u[i, 2] - slope, u[j, 2] - slope
            correction = length * (a * t * (1 - t) ** 2 + b * t * t * (t - 1))
            drift += correction[:, None] * normal
            bending = E * c * ((6 * t - 4) * a + (6 * t - 2) * b) / length
        points.append(xy[i] + t[:, None] * delta)
        offsets.append(drift)
        stresses.append(np.r_[axial - bending, axial + bending])
    stresses = np.asarray(stresses)
    return (
        np.array(points),
        np.array(offsets),
        np.column_stack((stresses.min(axis=1), stresses.max(axis=1))),
    )
