"""Direct stiffness in space and linearized planar instability. SI units throughout."""

import numpy as np
from mechfem.solvers._linalg import checked_cholesky

from mechfem.solvers.planar.frame import frame_element_stiffness


def _geometry(nodes, members, fixed, dimension, dof, E, A):
    xyz = np.asarray(nodes, dtype=float)
    edges = np.asarray(members, dtype=float)
    restraints = np.asarray(fixed, dtype=float)
    n = len(xyz)
    if not (
        2 <= n <= 100
        and 1 <= len(edges) <= 300
        and xyz.shape == (n, dimension)
        and edges.shape == (len(edges), 2)
        and restraints.shape == (n, dof)
        and np.isin(restraints, [0, 1]).all()
        and np.isfinite(xyz).all()
        and np.isin(edges, np.arange(n)).all()
        and np.isfinite([E, A]).all()
        and min(E, A) > 0
    ):
        raise ValueError("geometry")
    edges = edges.astype(int)
    if (
        len(np.unique(np.sort(edges, axis=1), axis=0)) != len(edges)
        or len(np.unique(xyz, axis=0)) != n
        or np.any(edges[:, 0] == edges[:, 1])
    ):
        raise ValueError("geometry")
    return xyz, edges, restraints.astype(bool)


def _factor(K):
    # Diagonal scaling avoids comparing rotational and translational pivots directly.
    scale = np.sqrt(np.diag(K))
    if not len(scale) or np.any(scale <= 0) or not np.isfinite(K).all():
        raise ValueError("mechanism")
    try:
        L = checked_cholesky(K / scale[:, None] / scale)
    except np.linalg.LinAlgError as exc:
        raise ValueError("mechanism") from exc
    if np.min(np.diag(L)) < 1e-6:
        raise ValueError("mechanism")
    return scale[:, None] * L


def _frame3d(axis, length, E, A, Iy, Iz, G, J):
    # Local y is horizontal. Use global Y as the fallback reference for vertical bars.
    ref = [0, 0, 1] if abs(axis[2]) < 0.999999 else [0, 1, 0]
    y = np.cross(ref, axis)
    y /= np.linalg.norm(y)
    rotation = np.array([axis, y, np.cross(axis, y)])
    transform = np.kron(np.eye(4), rotation)
    k = np.zeros((12, 12))
    for pair, rigidity in (([0, 6], E * A), ([3, 9], G * J)):
        k[np.ix_(pair, pair)] = rigidity / length * np.array([[1, -1], [-1, 1]])
    for ids, inertia, sign in (([1, 5, 7, 11], Iz, 1), ([2, 4, 8, 10], Iy, -1)):
        b, c = 6 * sign * length, length**2
        k[np.ix_(ids, ids)] = (
            E
            * inertia
            / length**3
            * np.array(
                [[12, b, -12, b], [b, 4 * c, -b, 2 * c], [-12, -b, 12, -b], [b, 2 * c, -b, 4 * c]]
            )
        )
    return k, transform


def solve_space(nodes, members, fixed, loads, E, A, *, frame=None):
    """3D truss or rigid frame. Masks and loads use XYZ then rotations XYZ.

    Pass (Iy, Iz, G, J) for Euler–Bernoulli frame members, otherwise pins.
    Reactions are global. Member end actions are local, tension is positive.
    """
    d = 3 if frame is None else 6
    xyz, edges, mask = _geometry(nodes, members, fixed, 3, d, E, A)
    F = np.asarray(loads, dtype=float)
    if F.shape != mask.shape or not np.isfinite(F).all():
        raise ValueError("geometry")
    if frame is not None and (len(frame) != 4 or not np.isfinite(frame).all() or min(frame) <= 0):
        raise ValueError("geometry")
    K = np.zeros((F.size, F.size))
    parts = []
    for i, j in edges:
        delta = xyz[j] - xyz[i]
        length = np.linalg.norm(delta)
        axis = delta / length
        if frame is None:
            T = np.kron(np.eye(2), axis)
            k = E * A / length * np.array([[1, -1], [-1, 1]])
        else:
            k, T = _frame3d(axis, length, E, A, *frame)
        ids = np.r_[d * i : d * (i + 1), d * j : d * (j + 1)]
        K[np.ix_(ids, ids)] += T.T @ k @ T
        parts.append((ids, k, T))
    free = ~mask.ravel()
    u = np.zeros(F.size)
    if free.any():
        L = _factor(K[np.ix_(free, free)])
        u[free] = np.linalg.solve(L.T, np.linalg.solve(L, F.ravel()[free]))
    reaction = K @ u - F.ravel()
    if np.linalg.norm(reaction[free]) > 1e-7 * (1 + np.linalg.norm(F)):
        raise ValueError("mechanism")
    reaction[free] = 0
    ends = np.array([k @ (T @ u[ids]) for ids, k, T in parts])
    return dict(
        u=u.reshape(F.shape),
        reactions=reaction.reshape(F.shape),
        axial=-ends[:, 0],
        stress=-ends[:, 0] / A,
        ends=ends,
    )


def buckling_2d(nodes, members, fixed, axial, E, A, I, divisions=16):
    """In-plane frame eigenbuckling. Reference axial forces in N, tension positive.

    Solve K v = lambda H v, with H the negative initial-stress stiffness.
    Each original member has constant reference axial force. Only positive
    load multipliers are returned. Displacements are normalized, not physical.
    """
    xy, edges, mask = _geometry(nodes, members, fixed, 2, 3, E, A)
    axial = np.asarray(axial, dtype=float)
    if (
        axial.shape != (len(edges),)
        or not np.isfinite(axial).all()
        or not np.isfinite(I)
        or I <= 0
        or not isinstance(divisions, int)
        or divisions < 2
        or divisions > 40
    ):
        raise ValueError("geometry")
    if not np.any(axial < 0):
        raise ValueError("compression")
    n = len(xy) + (divisions - 1) * len(edges)
    if n > 400:
        raise ValueError("mesh")
    points = list(xy)
    K = np.zeros((3 * n, 3 * n))
    H = np.zeros_like(K)
    paths = []
    for (i, j), force in zip(edges, axial):
        delta = (xy[j] - xy[i]) / divisions
        h = np.linalg.norm(delta)
        c, s = delta / h
        T = np.kron(np.eye(2), [[-s, c, 0], [0, 0, 1]])
        k = frame_element_stiffness(E, A, I, 0, 0, *delta)
        # Integral of the products of first derivatives of cubic Hermite functions.
        a, b = 3 * h, h * h
        g = (
            -force
            / (30 * h)
            * np.array([[36, a, -36, a], [a, 4 * b, -a, -b], [-36, -a, 36, -a], [a, -b, -a, 4 * b]])
        )
        g = T.T @ g @ T
        path = [int(i)]
        for step in range(1, divisions):
            path.append(len(points))
            points.append(xy[i] + step * delta)
        path.append(int(j))
        paths.append(path)
        for p, q in zip(path, path[1:]):
            ids = np.r_[3 * p : 3 * p + 3, 3 * q : 3 * q + 3]
            K[np.ix_(ids, ids)] += k
            H[np.ix_(ids, ids)] += g
    free = np.ones(3 * n, dtype=bool)
    free[: mask.size] = ~mask.ravel()
    ix = np.ix_(free, free)
    L = _factor(K[ix])
    tmp = np.linalg.solve(L, H[ix])
    reduced = np.linalg.solve(L, tmp.T)
    values, vectors = np.linalg.eigh((reduced + reduced.T) / 2)
    keep = np.where(values > 1e-10 * np.max(np.abs(values)))[0][::-1][:3]
    if not len(keep):
        raise ValueError("compression")
    modes = np.zeros((len(keep), 3 * n))
    modes[:, free] = np.linalg.solve(L.T, vectors[:, keep]).T
    modes = modes.reshape(-1, n, 3)
    # Sample interior displacement too. A curvature mode can have zero
    # translation at every mesh station and still have nonzero rotations.
    samples = list(modes.transpose(1, 0, 2)[:, :, :2])
    smooth = []
    for path in paths:
        indices = [path[0]]
        for p, q in zip(path, path[1:]):
            dx, dy = points[q] - points[p]
            vec = np.array([-dy, dx])
            h2 = vec @ vec
            a, b = modes[:, p], modes[:, q]
            drift = ((b[:, :2] - a[:, :2]) @ vec) / h2
            for t in (0.25, 0.5, 0.75):
                bend = t * (1 - t) * ((1 - t) * (a[:, 2] - drift) - t * (b[:, 2] - drift))
                indices.append(len(points))
                points.append((1 - t) * points[p] + t * points[q])
                samples.append((1 - t) * a[:, :2] + t * b[:, :2] + bend[:, None] * vec)
            indices.append(q)
        smooth.append(indices)
    modes = np.stack(samples, axis=1)
    peak = np.linalg.norm(modes, axis=2).max(axis=1)
    modes /= np.maximum(peak[:, None, None], 1e-14)
    return dict(factors=1 / values[keep], shapes=modes, points=np.asarray(points), paths=smooth)
