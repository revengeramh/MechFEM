"""Planar legacy bridge calculations using canonical solvers."""

from dataclasses import dataclass

import numpy as np
from mechfem.solvers.dynamic.damping import rayleigh_damping
from mechfem.solvers.dynamic.dynamics import (
    harmonic_force_history,
    newmark_analysis,
    frequency_response_analysis,
)
from mechfem.solvers.planar.frame import assemble_frame_matrices
from mechfem.solvers.planar.truss import assemble_truss_matrices
from mechfem.solvers.dynamic.modal import modal_analysis
from mechfem.solvers.material.nonlinear import (
    solve_nonlinear_truss,
    NonlinearConvergenceError,
)


@dataclass(frozen=True)
class PlanarInputs:
    rows: np.ndarray
    xy: np.ndarray
    edges: np.ndarray
    props: list
    fixed: list
    truss: bool
    n: int
    rho: float


def _prepare(request, nonlinear=False):
    """Validate legacy geometry and convert project units to SI."""
    model = request["model"]
    if model["kind"] not in ("beam", "frame", "truss"):
        raise ValueError("geometry")
    truss = model["kind"] == "truss"
    rows = np.asarray(model["nodes"], float)
    pairs = np.asarray(model["edges"], float)
    if not (2 <= len(rows) <= 100 and 1 <= len(pairs) <= 300):
        raise ValueError("size")
    if rows.shape[1:] != (6,) or pairs.shape[1:] != (4,):
        raise ValueError("shape")
    if not np.isfinite(rows).all() or not np.isfinite(pairs).all():
        raise ValueError("geometry")
    if not np.isin(rows[:, 2], np.arange(5)).all():
        raise ValueError("geometry")
    if truss and (np.any(rows[:, 2] == 3) or np.any(rows[:, 5]) or np.any(pairs[:, 2:])):
        raise ValueError("geometry")
    if model["kind"] == "beam" and np.any(rows[:, 1]):
        raise ValueError("geometry")
    E, A, I, _ = np.asarray(model["section"], float)
    if nonlinear and not truss:
        raise ValueError("geometry")
    rho = 1.0 if nonlinear else float(request["rho"])
    props = [E * 1e9, A * 1e-4, I * 1e-8, rho]
    if not np.isfinite(props).all() or min(props) <= 0:
        raise ValueError("properties")
    xy = rows[:, :2]
    edges = pairs[:, :2].astype(int)
    if not np.isin(pairs[:, :2], np.arange(len(rows))).all():
        raise ValueError("edge")
    n = 2 if truss else 3
    locks = [[], [0, 1], [1], [0, 1, 2], [0]]
    fixed = [n * i + j for i, row in enumerate(rows) for j in locks[int(row[2])] if j < n]
    return PlanarInputs(rows, xy, edges, props, fixed, truss, n, rho)


def nonlinear_response(request):
    """Solve an explicitly specified nonlinear truss loading path."""
    inputs = _prepare(request, nonlinear=True)
    rows, xy, edges, props, fixed = (
        inputs.rows,
        inputs.xy,
        inputs.edges,
        inputs.props,
        inputs.fixed,
    )
    steps = request["steps"]
    if type(steps) is not int or not 1 <= steps <= 100:
        raise ValueError("parameters")
    factors = request.get("factors")
    if factors is not None and (
        not isinstance(factors, list)
        or not 2 <= len(factors) <= 101
        or any(type(v) not in (int, float) or not np.isfinite(v) for v in factors)
        or factors[0] != 0
    ):
        raise ValueError("parameters")
    sy, H = request.get("yield_stress"), request.get("hardening", 0)
    if (
        type(H) not in (int, float)
        or not np.isfinite(H)
        or H < 0
        or (sy is not None and (type(sy) not in (int, float) or not np.isfinite(sy) or sy <= 0))
        or (sy is None and H != 0)
    ):
        raise ValueError("parameters")
    try:
        result = solve_nonlinear_truss(
            xy,
            edges,
            props[0],
            props[1],
            rows[:, 3:5] * 1000,
            fixed,
            steps=steps,
            load_factors=factors,
            yield_stress=None if sy is None else sy * 1e6,
            hardening=H * 1e6,
        )
    except NonlinearConvergenceError as exc:
        raise ValueError("nonlinear") from exc
    return {k: v.tolist() for k, v in result.items()}


def _modes(model):
    """Assemble and check the same planar eigenproblem for every dynamic action."""
    truss, xy, edges, props, rho, fixed = (
        model.truss,
        model.xy,
        model.edges,
        model.props,
        model.rho,
        model.fixed,
    )
    if truss:
        K, M = assemble_truss_matrices(xy, edges, props[0], props[1], rho)
    else:
        # A planar frame also represents a beam, including axial vibrations.
        K, M = assemble_frame_matrices(xy, edges, *props)
    modal = modal_analysis(K, M, fixed)
    hz = modal["natural_frequencies"]
    if hz[0] < 1e-7 * hz[-1]:
        raise ValueError("unstable")
    return K, M, modal, hz


def modal_response(request):
    inputs = _prepare(request)
    rows, n, truss = inputs.rows, inputs.n, inputs.truss
    _, _, modal, hz = _modes(inputs)
    shapes = modal["mode_shapes"][:, :12].T.reshape(-1, len(rows), n)
    if truss:
        shapes = np.pad(shapes, ((0, 0), (0, 0), (0, 1)))
    return {"hz": hz[:12].tolist(), "shapes": shapes.tolist()}


def _dof(request, key, model):
    n, rows, fixed = model.n, model.rows, model.fixed
    raw = np.asarray(request[key], float)
    if raw.shape != (2,) or not np.isfinite(raw).all() or not np.equal(raw, np.floor(raw)).all():
        raise ValueError("fixed")
    index, axis = map(int, raw)
    target = index * n + axis
    if not (0 <= index < len(rows) and 0 <= axis < 2) or target in fixed:
        raise ValueError("fixed")
    return target


def _dynamic_parameters(request):
    """Shared SI matrices, input bounds, source, target and damping."""
    model = _prepare(request)
    K, M, _, hz = _modes(model)
    source, target = _dof(request, "source", model), _dof(request, "target", model)
    P, f, end, zeta = (float(request[k]) for k in ("amplitude", "frequency", "duration", "damping"))
    if not (0 < P <= 1e8 and 0 < f <= 1e6 and 0 < end <= 10000 and 0 <= zeta <= 100):
        raise ValueError("parameters")
    # Mass proportional damping, specified at the fundamental frequency.
    C = rayleigh_damping(K, M, 2 * zeta / 100 * 2 * np.pi * hz[0], 0.0)
    return K, M, C, hz, model.fixed, source, target, P, f, end


def sweep_response(request):
    K, M, C, hz, fixed, source, target, P, f, _ = _dynamic_parameters(request)
    F = np.zeros(len(K))
    F[source] = P * 1000
    freq = np.unique(np.r_[np.linspace(0, f, 401), hz[hz <= f]])
    result = frequency_response_analysis(K, M, F, freq, fixed, C)
    return {
        "x": freq.tolist(),
        "y": (1000 * result["amplitude"][:, target]).tolist(),
        "phase": np.degrees(result["phase"][:, target]).tolist(),
    }


def transient_response(request):
    K, M, C, hz, fixed, source, target, P, f, end = _dynamic_parameters(request)
    steps = max(500, int(np.ceil(50 * max(f, hz[0]) * end)))
    if steps > 6000:
        raise ValueError("steps")
    time = np.linspace(0, end, steps + 1)
    F = harmonic_force_history(time, len(K), P * 1000, f, source)
    result = newmark_analysis(K, M, F, time, fixed, damping_matrix=C)
    return {
        "x": time.tolist(),
        "y": (1000 * result["displacement"][:, target]).tolist(),
        "v": result["velocity"][:, target].tolist(),
        "a": result["acceleration"][:, target].tolist(),
    }
