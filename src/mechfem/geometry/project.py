"""Bounded, headless adapter for the planar MechFEM .mfem schema v1.

This adapter uses the existing SI Python solvers; it does not replace the
interactive JavaScript solver. Results are nodal displacements, equilibrium
reactions and signed member axial forces, not full stress/deflection contours.
"""

import json
from pathlib import Path

import numpy as np

from mechfem.solvers.planar.frame import assemble_frame_matrices, solve_frame
from mechfem.solvers.planar.truss import assemble_truss_matrices, solve_truss

LOCKS = [(), (0, 1), (1,), (0, 1, 2), (0,)]
MAX_FILE_BYTES = 2_000_000


def _numeric_row(row, width):
    return (
        isinstance(row, list)
        and len(row) == width
        and all(type(x) in (int, float) and abs(x) < 1e12 for x in row)
    )


def validate_project(model):
    """Validate the supported planar subset and fail on unknown fields.

    Legacy unversioned JSON is accepted. Spatial models, drafting rules and
    other auxiliary fields are not supported by this initial headless API.
    Validation checks the input schema, not structural stability.
    """
    if not isinstance(model, dict):
        raise ValueError("Project must be a JSON object.")
    allowed = {"kind", "nodes", "edges", "section", "schemaVersion"}
    if set(model) - allowed:
        raise ValueError("Unsupported project fields: " + ", ".join(sorted(set(model) - allowed)))
    version = model.get("schemaVersion", 1)
    if type(version) not in (int, float) or version != 1:
        raise ValueError("Unsupported project schema version.")
    kind = model.get("kind")
    if kind not in ("beam", "frame", "truss"):
        raise ValueError("Only planar beam, frame and truss projects are supported.")
    nodes, edges, section = (model.get(k) for k in ("nodes", "edges", "section"))
    if not isinstance(nodes, list) or not 2 <= len(nodes) <= 100:
        raise ValueError("Expected 2 to 100 nodes.")
    if not isinstance(edges, list) or not 1 <= len(edges) <= 300:
        raise ValueError("Expected 1 to 300 members.")
    if not _numeric_row(section, 4) or any(x <= 0 for x in section):
        raise ValueError("Section properties must be positive finite numbers.")
    points = set()
    for row in nodes:
        if not _numeric_row(row, 6) or row[2] not in range(5):
            raise ValueError("Invalid node coordinates, loads or support code.")
        if kind == "truss" and (row[2] == 3 or row[5]):
            raise ValueError("Truss joints do not support rotational restraints or moments.")
        if kind == "beam" and row[1]:
            raise ValueError("Beam model must lie on the x axis.")
        point = tuple(row[:2])
        if point in points:
            raise ValueError("Duplicate nodal coordinates.")
        points.add(point)
    if not any(row[2] for row in nodes):
        raise ValueError("At least one support is required.")
    seen, used = set(), set()
    for row in edges:
        if not _numeric_row(row, 4):
            raise ValueError("Invalid member data.")
        i, j, q0, q1 = row
        if (
            i != int(i)
            or j != int(j)
            or not (0 <= i < len(nodes) and 0 <= j < len(nodes))
            or i == j
        ):
            raise ValueError("Invalid member node indices.")
        i, j = int(i), int(j)
        pair = tuple(sorted((i, j)))
        if pair in seen:
            raise ValueError("Duplicate member.")
        if np.hypot(nodes[j][0] - nodes[i][0], nodes[j][1] - nodes[i][1]) < 1e-6:
            raise ValueError("Member length must be at least 1 µm.")
        if kind == "truss" and (q0 or q1):
            raise ValueError("Trusses do not support distributed transverse loads.")
        seen.add(pair)
        used.update(pair)
    if len(used) != len(nodes):
        raise ValueError("Every node must belong to at least one member.")
    return model


def _unique_object(pairs):
    data = {}
    for key, value in pairs:
        if key in data:
            raise ValueError(f"Duplicate JSON key: {key}")
        data[key] = value
    return data


def load_project(path):
    """Read and validate a UTF-8 project without modifying the input file."""
    with Path(path).open("rb") as stream:
        raw = stream.read(MAX_FILE_BYTES + 1)
    if len(raw) > MAX_FILE_BYTES:
        raise ValueError("Project exceeds the 2 MB input limit.")
    return validate_project(json.loads(raw.decode("utf-8-sig"), object_pairs_hook=_unique_object))


def _line_load(delta, q0, q1):
    """Consistent nodal force in SI for linearly varying local -y load."""
    length = np.linalg.norm(delta)
    c, s = delta / length
    a, b = -length * (7 * q0 + 3 * q1) / 20, -length * (3 * q0 + 7 * q1) / 20
    ma, mb = -(length**2) * (3 * q0 + 2 * q1) / 60, length**2 * (2 * q0 + 3 * q1) / 60
    return np.array([-s * a, c * a, ma, -s * b, c * b, mb])


def solve_project(model):
    """Return SI nodal results of a supported linear planar project.

    Positive axial force denotes tension. The initial headless interface does
    not report internal bending diagrams, shear diagrams, or interpolated
    maximum deflection. It rejects unsupported schemas rather than guessing.
    """
    validate_project(model)
    rows = np.asarray(model["nodes"], float)
    edges = np.asarray(model["edges"], float)
    xy, pairs = rows[:, :2], edges[:, :2].astype(int)
    e, a, i, _ = model["section"]
    e, a, i = e * 1e9, a * 1e-4, i * 1e-8
    truss = model["kind"] == "truss"
    dofs = 2 if truss else 3
    fixed = [dofs * j + k for j, row in enumerate(rows) for k in LOCKS[int(row[2])] if k < dofs]
    free = np.setdiff1d(np.arange(dofs * len(rows)), fixed)
    if not len(free):
        raise ValueError("No free degrees of freedom.")
    f = (1000 * rows[:, 3 : 3 + dofs]).ravel()
    if truss:
        k, _ = assemble_truss_matrices(xy, pairs, e, a, 1.0)
    else:
        k, _ = assemble_frame_matrices(xy, pairs, e, a, i, 1.0)
        for (start, end), (_, _, q0, q1) in zip(pairs, edges):
            ids = [3 * start + j for j in range(3)] + [3 * end + j for j in range(3)]
            f[ids] += _line_load(xy[end] - xy[start], 1000 * q0, 1000 * q1)
    kff = k[np.ix_(free, free)]
    diagonal = np.diag(kff)
    if not np.isfinite(kff).all() or np.any(diagonal <= 0):
        raise ValueError("Structure is unstable or improperly constrained.")
    scale = np.sqrt(diagonal)
    # Reject scaled stiffness eigenvalues <= 1e-11. This is a conservative
    # headless guard, not an identical replica of the UI Cholesky pivot test.
    eigen = np.linalg.eigvalsh(kff / np.outer(scale, scale))
    if eigen[0] <= 1e-11:
        raise ValueError("Structure is unstable or too ill-conditioned for this interface.")
    if truss:
        u, r = solve_truss(xy, pairs, e, a, f, fixed)
    else:
        u, r = solve_frame(xy, pairs, e, a, i, dict(enumerate(f)), fixed)
    u = u.reshape(-1, dofs)
    axial = []
    for start, end in pairs:
        delta = xy[end] - xy[start]
        axial.append(e * a * np.dot(u[end, :2] - u[start, :2], delta) / np.dot(delta, delta))
    if not all(np.isfinite(v).all() for v in (u, r, axial)):
        raise ValueError("Non-finite solution; review model and units.")
    return {
        "resultSchemaVersion": 1,
        "kind": model["kind"],
        "displacementComponents": ["ux_m", "uy_m"] + ([] if truss else ["rz_rad"]),
        "reactionComponents": ["fx_N", "fy_N"] + ([] if truss else ["mz_Nm"]),
        "displacements": u.tolist(),
        "reactions": r.reshape(-1, dofs).tolist(),
        "memberAxialForces_N": axial,
        "fixedDofs": fixed,
    }
