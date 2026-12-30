"""Corotational pin-jointed bars with elastic or elastoplastic axial law."""

import numpy as np
from mechfem.solvers._linalg import checked_cholesky
from mechfem.solvers.material.plasticity import uniaxial_return_mapping


class NonlinearConvergenceError(RuntimeError):
    """The stable load-controlled equilibrium path could not be resolved."""


def corotational_truss_element(reference_vector, current_vector, E, A):
    """Return internal force, consistent tangent, tension-positive N and strain.

    Vectors point from the first to second node, in 2D or 3D. A is the
    reference area. Large rotations are exact; the axial law is linear
    elastic N = EA (l-L)/L (small axial strain assumption). No local buckling.
    """
    f, K, N, strain, _, _ = _element_response(reference_vector, current_vector, E, A)
    return f, K, N, strain


def _element_response(reference_vector, current_vector, E, A, sy=None, H=0.0, ep=0.0, p=0.0):
    d0, d = np.asarray(reference_vector, float), np.asarray(current_vector, float)
    E, A = float(E), float(A)
    if (
        d0.shape not in ((2,), (3,))
        or d.shape != d0.shape
        or not np.isfinite(d0).all()
        or not np.isfinite(d).all()
        or not np.isfinite([E, A]).all()
        or min(E, A) <= 0
    ):
        raise ValueError("Invalid truss element data.")
    L, l = np.linalg.norm(d0), np.linalg.norm(d)
    if not np.isfinite([L, l]).all() or L <= 0 or l <= 1e-10 * L:
        raise ValueError("Zero or collapsed truss length.")
    n = d / l
    strain = (l - L) / L
    if sy is None:
        stress, tangent = E * strain, E
    else:
        stress, tangent, ep, p = uniaxial_return_mapping(
            strain, E, sy, H, plastic_strain=ep, accumulated_plastic_strain=p
        )
    force = A * stress
    nn = np.outer(n, n)
    k = (tangent * A / L) * nn + (force / l) * (np.eye(len(d)) - nn)
    f = force * np.r_[-n, n]
    K = np.block([[k, -k], [-k, k]])
    if not np.isfinite(f).all() or not np.isfinite(K).all():
        raise ValueError("Non-finite truss element response.")
    return f, K, force, strain, ep, p


def solve_nonlinear_truss(
    nodes,
    elements,
    E,
    A,
    loads,
    fixed_dofs,
    *,
    steps=20,
    max_iterations=50,
    rtol=1e-8,
    atol=1e-8,
    yield_stress=None,
    hardening=0.0,
    load_factors=None,
):
    """Trace stable static equilibria under proportional, fixed-direction loads.

    Nodes are (n,2) or (n,3), elements are integer node pairs, E and A are
    scalar or per-member. Loads and zero-constrained DOFs use flattened
    node-major translation order. Consistent force/length units are required.
    Newton with residual backtracking and scaled positive-definite tangent
    checks is performed at each increment. Failure raises an exception; it
    never represents an unconverged state as a result. The solver does not
    trace post-limit-point/snap-through or perform displacement control.
    Optional yield_stress and hardening (scalar or per member) enable
    isotropic uniaxial elastoplasticity. An explicit load_factors history
    beginning at zero overrides the default uniform 0..1 increments and
    may unload or reverse. Plastic state is committed only at convergence.
    Refine increments and check the small-axial-strain assumption.
    """
    x = np.asarray(nodes, float)
    pairs = np.asarray(elements)
    if (
        x.ndim != 2
        or x.shape[1] not in (2, 3)
        or len(x) < 2
        or not np.isfinite(x).all()
        or pairs.ndim != 2
        or pairs.shape[1] != 2
        or not len(pairs)
        or pairs.dtype.kind not in "iu"
        or np.any(pairs < 0)
        or np.any(pairs >= len(x))
        or np.any(pairs[:, 0] == pairs[:, 1])
    ):
        raise ValueError("Invalid truss geometry.")
    d = x.shape[1]
    nd = x.size
    ne = len(pairs)

    def property_array(v, allow_zero=False):
        y = np.asarray(v, float)
        if y.ndim == 0:
            y = np.full(ne, y)
        if y.shape != (ne,) or not np.isfinite(y).all() or np.any(y < 0 if allow_zero else y <= 0):
            raise ValueError("Invalid elastic member properties.")
        return y

    E, A = property_array(E), property_array(A)
    H = property_array(hardening, allow_zero=True)
    sy = None if yield_stress is None else property_array(yield_stress)
    if sy is None and np.any(H):
        raise ValueError("Hardening requires a yield stress.")
    F = np.asarray(loads, float)
    if F.shape not in ((nd,), x.shape) or not np.isfinite(F).all():
        raise ValueError("Invalid nodal forces.")
    F = F.reshape(-1)
    fixed = np.asarray(fixed_dofs)
    if fixed.ndim != 1 or (fixed.size and fixed.dtype.kind not in "iu"):
        raise ValueError("Invalid constrained degrees of freedom.")
    fixed = fixed.astype(int)
    if np.any(fixed < 0) or np.any(fixed >= nd) or len(np.unique(fixed)) != len(fixed):
        raise ValueError("Invalid constrained degrees of freedom.")
    if (
        isinstance(steps, bool)
        or not isinstance(steps, (int, np.integer))
        or steps < 1
        or isinstance(max_iterations, bool)
        or not isinstance(max_iterations, (int, np.integer))
        or max_iterations < 1
        or not np.isfinite([rtol, atol]).all()
        or rtol < 0
        or atol < 0
        or rtol + atol <= 0
    ):
        raise ValueError("Invalid nonlinear solution controls.")
    factors = (
        np.linspace(0, 1, steps + 1) if load_factors is None else np.asarray(load_factors, float)
    )
    if factors.ndim != 1 or len(factors) < 2 or not np.isfinite(factors).all() or factors[0] != 0:
        raise ValueError("Load history needs at least two finite factors and must start at zero.")
    committed_ep = np.zeros(ne)
    committed_p = np.zeros(ne)
    free = np.setdiff1d(np.arange(nd), fixed)
    ref = x[pairs[:, 1]] - x[pairs[:, 0]]
    dofs = np.concatenate(
        [d * pairs[:, 0, None] + np.arange(d), d * pairs[:, 1, None] + np.arange(d)], axis=1
    )
    lengths = np.linalg.norm(ref, axis=1)
    if not np.isfinite(lengths).all() or np.any(lengths <= 0):
        raise ValueError("Zero or invalid initial member length.")

    # Assemble force and the consistent Hessian at the current displacement.
    def evaluate(u):
        q = u.reshape(x.shape)
        f = np.zeros(nd)
        K = np.zeros((nd, nd))
        n = []
        eps = []
        ep = []
        p = []
        for k, (i, j) in enumerate(pairs):
            fe, ke, force, strain, ep_trial, p_trial = _element_response(
                ref[k],
                ref[k] + q[j] - q[i],
                E[k],
                A[k],
                None if sy is None else sy[k],
                H[k],
                committed_ep[k],
                committed_p[k],
            )
            ep.append(ep_trial)
            p.append(p_trial)
            ix = dofs[k]
            f[ix] += fe
            K[np.ix_(ix, ix)] += ke
            n.append(force)
            eps.append(strain)
        if not np.isfinite(f).all() or not np.isfinite(K).all():
            raise ValueError("Non-finite assembly.")
        return f, K, np.asarray(n), np.asarray(eps), np.asarray(ep), np.asarray(p)

    def factor(K):
        if not free.size:
            return np.empty(0), np.empty((0, 0))
        k = K[np.ix_(free, free)]
        diag = np.diag(k)
        if np.any(diag <= 0):
            raise np.linalg.LinAlgError("Nonpositive tangent")
        scale = np.sqrt(diag)
        ks = k / scale[:, None] / scale
        L = checked_cholesky(ks)
        if np.min(np.diag(L)) < 1e-6:
            raise np.linalg.LinAlgError("Near mechanism")
        return scale, L

    def norm(r):
        return float(np.max(np.abs(r))) if len(r) else 0.0

    u = np.zeros(nd)
    path = [u.copy()]
    residuals = [0.0]
    iterations = [0]
    force_path = [np.zeros(ne)]
    strain_path = [np.zeros(ne)]
    plastic_path = [committed_ep.copy()]
    accumulated_path = [committed_p.copy()]
    state = evaluate(u)
    try:
        factor(state[1])
    except np.linalg.LinAlgError as exc:
        raise NonlinearConvergenceError("Initial tangent is unstable or singular.") from exc
    for load_factor in factors[1:]:
        target = F * load_factor
        if not np.isfinite(target).all():
            raise ValueError("Non-finite factored loads.")
        tolerance = atol + rtol * norm(target[free])
        if not np.isfinite(tolerance):
            raise ValueError("Non-finite residual tolerance.")
        state = evaluate(u)
        for it in range(max_iterations + 1):
            residual = target[free] - state[0][free]
            error = norm(residual)
            if error <= tolerance:
                break
            if it == max_iterations:
                raise NonlinearConvergenceError(
                    f"Iteration limit at load factor {load_factor:.6g}."
                )
            try:
                scale, L = factor(state[1])
                delta = np.linalg.solve(L.T, np.linalg.solve(L, residual / scale)) / scale
            except np.linalg.LinAlgError as exc:
                raise NonlinearConvergenceError(
                    f"Unstable tangent at load factor {load_factor:.6g}."
                ) from exc
            accepted = False
            for backtrack in range(24):
                trial = u.copy()
                trial[free] += delta * 2.0 ** (-backtrack)
                try:
                    candidate = evaluate(trial)
                    factor(candidate[1])
                except (ValueError, np.linalg.LinAlgError):
                    continue
                if norm(target[free] - candidate[0][free]) < error:
                    u, state = trial, candidate
                    accepted = True
                    break
            if not accepted:
                raise NonlinearConvergenceError(
                    f"Cannot find a stable improving step at load factor {load_factor:.6g}."
                )
        # Commit only this converged equilibrium; every trial above used
        # the previous increment's committed history, including line search.
        committed_ep, committed_p = state[4].copy(), state[5].copy()
        force_path.append(state[2])
        strain_path.append(state[3])
        plastic_path.append(committed_ep.copy())
        accumulated_path.append(committed_p.copy())
        path.append(u.copy())
        residuals.append(error)
        iterations.append(it)
    f, K, n, eps, ep, p = state
    reaction = f - F * factors[-1]
    return dict(
        displacements=u,
        reactions=reaction,
        axial_forces=n,
        axial_strains=eps,
        load_factors=factors,
        displacement_path=np.asarray(path),
        residual_norms=np.asarray(residuals),
        iterations=np.asarray(iterations),
        plastic_strains=ep,
        accumulated_plastic_strains=p,
        axial_force_path=np.asarray(force_path),
        axial_strain_path=np.asarray(strain_path),
        plastic_strain_path=np.asarray(plastic_path),
        accumulated_plastic_strain_path=np.asarray(accumulated_path),
    )
