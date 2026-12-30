"""Surfaces bridge adapters."""

import numpy as np
from mechfem.solvers.surface.plate import rectangular_plate
from mechfem.solvers.surface.shell import cylindrical_shell, folded_shell


def plate_analysis(request):
    nx, ny = request["nx"], request["ny"]
    if type(nx) is not int or type(ny) is not int or not (2 <= nx <= 20 and 2 <= ny <= 20):
        raise ValueError("parameters")
    keys = ("a", "b", "E", "nu", "t", "q")
    if any(type(request[k]) not in (int, float) or not np.isfinite(request[k]) for k in keys):
        raise ValueError("parameters")
    a, b, E, nu, t, q = (request[k] for k in keys)
    try:
        r = rectangular_plate(
            a,
            b,
            nx,
            ny,
            E * 1e9,
            nu,
            t * 1e-3,
            q * 1000,
            boundary=request["boundary"],
            loading=request["loading"],
        )
    except ValueError as exc:
        raise ValueError("plate") from exc
    return {k: v.tolist() if isinstance(v, np.ndarray) else v for k, v in r.items()}


def shell_analysis(request):
    kind = request["kind"]
    nx, ny = request["nx"], request["ny"]
    if (
        kind not in ("cylinder", "folded")
        or type(nx) is not int
        or type(ny) is not int
        or not 1 <= ny <= 8
        or (kind == "cylinder" and (not 4 <= nx <= 32 or nx % 4))
        or (kind == "folded" and not 1 <= nx <= 12)
    ):
        raise ValueError("parameters")
    keys = ("a", "b", "E", "nu", "t", "q", "drill", "angle")
    if any(type(request[k]) not in (int, float) or not np.isfinite(request[k]) for k in keys):
        raise ValueError("parameters")
    a, b, E, nu, t, q, drill, angle = (request[k] for k in keys)
    try:
        if kind == "cylinder":
            r = cylindrical_shell(
                a, b, nx, ny, E * 1e9, nu, t * 1e-3, q * 1000, drilling_penalty=drill
            )
        else:
            r = folded_shell(
                a, b, angle, nx, ny, E * 1e9, nu, t * 1e-3, q * 1000, drilling_penalty=drill
            )
    except ValueError as exc:
        raise ValueError("shell") from exc
    return {k: v.tolist() if isinstance(v, np.ndarray) else v for k, v in r.items()}
