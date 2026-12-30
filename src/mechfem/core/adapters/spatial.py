"""Spatial bridge adapters."""

import numpy as np
from mechfem.solvers.advanced import solve_space, buckling_2d
from mechfem.solvers.dynamic.space_modal import analyze_space_modal


def advanced(request):
    model = request["model"]
    nodes = np.asarray(model["nodes"], float)
    edges = np.asarray(model["edges"], float)
    E, A, I, *_ = model["section"]
    if request["action"] in ("space", "space_modal"):
        is_frame = model["kind"] == "frame3"
        if model["kind"] not in ("truss3", "frame3") or nodes.shape[1:] != (9,):
            raise ValueError("geometry")
        d = 6 if is_frame else 3
        frame = None
        if is_frame:
            _, _, Iy, Iz, G, J = model["section"]
            frame = (Iy * 1e-8, Iz * 1e-8, G * 1e9, J * 1e-8)
        elif np.any(nodes[:, 6:]):
            raise ValueError("geometry")
        if request["action"] == "space_modal":
            rho, count = request["rho"], request["count"]
            if (
                not isinstance(rho, (int, float))
                or isinstance(rho, bool)
                or not np.isfinite(rho)
                or rho <= 0
                or type(count) is not int
                or not 1 <= count <= 12
            ):
                raise ValueError("parameters")
            mask = np.asarray(model["fixed"])
            free = np.count_nonzero(mask == 0)
            modal = analyze_space_modal(
                nodes[:, :3],
                edges,
                mask,
                E * 1e9,
                A * 1e-4,
                rho,
                frame=frame,
                num_modes=min(free, count),
            )
            return {
                "hz": modal["natural_frequencies"].tolist(),
                "shapes": modal["mode_shapes"].T.reshape(-1, len(nodes), d).tolist(),
            }
        result = solve_space(
            nodes[:, :3],
            edges,
            model["fixed"],
            nodes[:, 3 : 3 + d] * 1000,
            E * 1e9,
            A * 1e-4,
            frame=frame,
        )
    else:
        if model["kind"] not in ("frame", "beam") or not np.isin(nodes[:, 2], np.arange(5)).all():
            raise ValueError("geometry")
        locks = np.array([[0, 0, 0], [1, 1, 0], [0, 1, 0], [1, 1, 1], [1, 0, 0]])
        result = buckling_2d(
            nodes[:, :2],
            edges[:, :2],
            locks[nodes[:, 2].astype(int)],
            np.asarray(request["axial"], float) * 1000,
            E * 1e9,
            A * 1e-4,
            I * 1e-8,
            request["divisions"],
        )
    return {k: v.tolist() if isinstance(v, np.ndarray) else v for k, v in result.items()}
