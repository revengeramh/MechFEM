"""Linear static load combinations and signed response envelopes."""

import numpy as np
from mechfem.solvers._linalg import checked_cholesky


def solve_load_combinations(stiffness, load_cases, coefficients, fixed_dofs):
    """Solve explicitly supplied combinations on one unchanged linear model.

    stiffness: (n,n), load_cases: (n_cases,n), coefficients: (n_combo,n_cases).
    Zero prescribed displacements only. Loads are equivalent global nodal
    loads in consistent units; coefficients are dimensionless and user-defined.
    Returns combined forces, displacements, residual reactions and signed
    componentwise envelopes with zero-based governing combination indices.
    No design-code load factors are inferred.
    """
    K = np.asarray(stiffness, dtype=float)
    F = np.asarray(load_cases, dtype=float)
    C = np.asarray(coefficients, dtype=float)
    fixed = np.asarray(fixed_dofs)
    if K.ndim != 2 or K.shape[0] != K.shape[1] or not K.size or not np.isfinite(K).all():
        raise ValueError("Invalid stiffness matrix.")
    n = K.shape[0]
    if not np.allclose(K, K.T, rtol=1e-10, atol=1e-12):
        raise ValueError("Stiffness matrix must be symmetric.")
    if F.ndim != 2 or not F.shape[0] or F.shape[1] != n or not np.isfinite(F).all():
        raise ValueError("Invalid load cases.")
    if C.ndim != 2 or not C.shape[0] or C.shape[1] != F.shape[0] or not np.isfinite(C).all():
        raise ValueError("Invalid combination coefficients.")
    if fixed.ndim != 1 or (fixed.size and fixed.dtype.kind not in "iu"):
        raise ValueError("Invalid fixed degrees of freedom.")
    fixed = fixed.astype(int)
    if np.any(fixed < 0) or np.any(fixed >= n) or len(np.unique(fixed)) != len(fixed):
        raise ValueError("Invalid fixed degrees of freedom.")
    free = np.setdiff1d(np.arange(n), fixed)
    loads = C @ F
    u = np.zeros_like(loads)
    if len(free):
        Kff = K[np.ix_(free, free)]
        scale = np.sqrt(np.maximum(np.diag(Kff), 0))
        if not np.isfinite(scale).all() or np.any(scale <= 0):
            raise ValueError("Unstable structure.")
        try:
            L = checked_cholesky(Kff / scale[:, None] / scale)
            if np.min(np.diag(L)) < 1e-7:
                raise np.linalg.LinAlgError("Near mechanism")
            u[:, free] = (
                np.linalg.solve(L.T, np.linalg.solve(L, loads[:, free].T / scale[:, None]))
                / scale[:, None]
            ).T
        except np.linalg.LinAlgError as exc:
            raise ValueError("Unstable structure.") from exc
    R = u @ K.T - loads
    if not np.isfinite(u).all() or not np.isfinite(R).all():
        raise ValueError("Non-finite response.")
    if np.any(np.abs(R[:, free]) > 1e-7 * (1 + np.max(np.abs(loads), axis=1)[:, None])):
        raise ValueError("Equilibrium residual too large.")
    R[:, free] = 0

    def envelope(x):
        return dict(
            minimum=x.min(axis=0),
            maximum=x.max(axis=0),
            minimum_case=x.argmin(axis=0),
            maximum_case=x.argmax(axis=0),
        )

    return dict(
        loads=loads,
        displacements=u,
        reactions=R,
        displacement_envelope=envelope(u),
        reaction_envelope=envelope(R),
    )
