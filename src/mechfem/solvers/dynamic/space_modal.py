"""Consistent-mass linear vibration of 3D trusses and Euler–Bernoulli frames."""

import numpy as np

from mechfem.solvers.advanced import _frame3d, _geometry, _factor
from mechfem.solvers.dynamic.modal import modal_analysis


def assemble_space_matrices(nodes, members, E, A, density, *, frame=None):
    """Assemble global stiffness and consistent mass matrices in SI units.

    Truss nodes have three translational DOFs. Frame nodes have translations
    followed by rotations about global X, Y, Z. The optional frame tuple is
    (Iy, Iz, G, J): sectional second moments, shear modulus and torsion constant.
    The torsional mass uses the polar area moment Iy + Iz, which need not equal J.
    Bending neglects rotary inertia and shear deformation (Euler–Bernoulli).
    Uniform material and section are assumed for all members.
    """
    if not np.isscalar(density) or not np.isfinite(density) or density <= 0:
        raise ValueError("Density must be finite and positive.")
    d = 3 if frame is None else 6
    xyz, edges, _ = _geometry(nodes, members, np.zeros((len(nodes), d)), 3, d, E, A)
    if frame is not None and (len(frame) != 4 or not np.isfinite(frame).all() or min(frame) <= 0):
        raise ValueError("Invalid frame properties.")
    K = np.zeros((d * len(xyz), d * len(xyz)))
    M = np.zeros_like(K)
    for i, j in edges:
        delta = xyz[j] - xyz[i]
        h = np.linalg.norm(delta)
        if not np.isfinite(h) or h <= 0:
            raise ValueError("Invalid member length.")
        axis = delta / h
        if frame is None:
            T = np.kron(np.eye(2), axis)
            k = T.T @ (E * A / h * np.array([[1.0, -1.0], [-1.0, 1.0]])) @ T
            m = density * A * h / 6 * np.kron([[2.0, 1.0], [1.0, 2.0]], np.eye(3))
        else:
            Iy, Iz, G, J = frame
            kl, T = _frame3d(axis, h, E, A, Iy, Iz, G, J)
            ml = np.zeros((12, 12))
            for pair, line_mass in (([0, 6], density * A), ([3, 9], density * (Iy + Iz))):
                ml[np.ix_(pair, pair)] = line_mass * h / 6 * np.array([[2.0, 1.0], [1.0, 2.0]])
            for ids, sign in (([1, 5, 7, 11], 1), ([2, 4, 8, 10], -1)):
                # Exact integral of the products of cubic Hermite functions.
                q = sign * h
                ml[np.ix_(ids, ids)] = (
                    density
                    * A
                    * h
                    / 420
                    * np.array(
                        [
                            [156, 22 * q, 54, -13 * q],
                            [22 * q, 4 * h * h, 13 * q, -3 * h * h],
                            [54, 13 * q, 156, -22 * q],
                            [-13 * q, -3 * h * h, -22 * q, 4 * h * h],
                        ]
                    )
                )
            k, m = T.T @ kl @ T, T.T @ ml @ T
        idx = np.r_[d * i : d * (i + 1), d * j : d * (j + 1)]
        K[np.ix_(idx, idx)] += k
        M[np.ix_(idx, idx)] += m
    if not np.isfinite(K).all() or not np.isfinite(M).all():
        raise ValueError("Non-finite assembled matrices.")
    return (K + K.T) / 2, (M + M.T) / 2


def analyze_space_modal(nodes, members, fixed, E, A, density, *, frame=None, num_modes=None):
    """Natural frequencies (Hz) and mass-normalized global modes for stable 3D models.

    Fixed is a per-node boolean or 0/1 mask; its shape is (n, 3) for trusses
    and (n, 6) for frames. Constrained modes, mechanisms and free bodies are
    rejected rather than giving misleading near-zero frequencies.
    """
    d = 3 if frame is None else 6
    _, _, mask = _geometry(nodes, members, fixed, 3, d, E, A)
    K, M = assemble_space_matrices(nodes, members, E, A, density, frame=frame)
    free = ~mask.ravel()
    if not free.any():
        raise ValueError("No free degrees of freedom.")
    _factor(K[np.ix_(free, free)])
    return modal_analysis(K, M, np.flatnonzero(mask), num_modes=num_modes)
