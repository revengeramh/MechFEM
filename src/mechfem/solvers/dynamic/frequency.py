"""Frequency dynamics."""

import numpy as np
from mechfem.solvers._linalg import checked_cholesky


def frequency_response_analysis(
    stiffness_matrix,
    mass_matrix,
    force_vector,
    frequencies,
    fixed_dofs,
    damping_matrix=None,
):
    """
    Perform frequency-domain response analysis of a linear system.

    The frequency-domain equation is:

        (K - omega**2 * M + 1j * omega * C) * X = F

    Parameters
    ----------
    stiffness_matrix : ndarray
        Global stiffness matrix.
    mass_matrix : ndarray
        Global mass matrix.
    force_vector : ndarray
        Harmonic force amplitude vector.
    frequencies : array-like
        Excitation frequencies in Hz.
    fixed_dofs : array-like
        Constrained degrees of freedom.
    damping_matrix : ndarray, optional
        Global damping matrix. Defaults to zero.

    Returns
    -------
    dict
        frequency : Excitation frequencies in Hz.
        displacement : Complex displacement response.
        amplitude : Displacement response amplitudes.
        phase : Displacement response phases in radians.
    """

    K = np.asarray(stiffness_matrix, dtype=float)
    M = np.asarray(mass_matrix, dtype=float)

    if K.ndim != 2 or K.shape[0] != K.shape[1]:
        raise ValueError("Stiffness matrix must be square.")

    n_dofs = K.shape[0]

    if n_dofs == 0:
        raise ValueError("Matrices must not be empty.")

    if M.shape != K.shape:
        raise ValueError("Mass matrix must have the same shape as K.")

    if not np.all(np.isfinite(K)) or not np.all(np.isfinite(M)):
        raise ValueError("Matrices must contain only finite values.")

    if not np.allclose(K, K.T):
        raise ValueError("Stiffness matrix must be symmetric.")

    if not np.allclose(M, M.T):
        raise ValueError("Mass matrix must be symmetric.")

    if damping_matrix is None:
        C = np.zeros_like(K)
    else:
        C = np.asarray(damping_matrix, dtype=float)

    if C.shape != K.shape:
        raise ValueError("Damping matrix must have the same shape as K.")

    if not np.all(np.isfinite(C)):
        raise ValueError("Damping matrix must contain finite values.")

    if not np.allclose(C, C.T):
        raise ValueError("Damping matrix must be symmetric.")

    try:
        F = np.asarray(force_vector, dtype=complex)
    except (TypeError, ValueError, OverflowError) as exc:
        raise ValueError("force_vector must be a valid numeric vector.") from exc

    if F.shape != (n_dofs,):
        raise ValueError("force_vector must have shape (n_dofs,).")

    if not np.all(np.isfinite(F)):
        raise ValueError("force_vector must contain finite values.")

    try:
        freq = np.asarray(frequencies, dtype=float)
    except (TypeError, ValueError, OverflowError) as exc:
        raise ValueError("frequencies must contain numeric values.") from exc

    if freq.ndim != 1 or freq.size == 0 or not np.all(np.isfinite(freq)):
        raise ValueError("frequencies must be a non-empty finite one-dimensional array.")

    if np.any(freq < 0):
        raise ValueError("Frequencies must be non-negative.")

    try:
        fixed_raw = np.asarray(fixed_dofs, dtype=float)
    except (TypeError, ValueError, OverflowError) as exc:
        raise ValueError("Invalid fixed degrees of freedom.") from exc

    if fixed_raw.ndim != 1 or not np.all(np.isfinite(fixed_raw)):
        raise ValueError("fixed_dofs must be a finite one-dimensional array.")

    if np.any(fixed_raw != np.floor(fixed_raw)):
        raise ValueError("Fixed degrees of freedom must be integers.")

    fixed = fixed_raw.astype(int)

    if np.any(fixed < 0) or np.any(fixed >= n_dofs):
        raise ValueError("Invalid fixed degree of freedom.")

    if len(np.unique(fixed)) != len(fixed):
        raise ValueError("Duplicate fixed degrees of freedom.")

    free_dofs = np.setdiff1d(
        np.arange(n_dofs),
        fixed,
    )

    if len(free_dofs) == 0:
        raise ValueError("No free degrees of freedom.")

    Kff = K[np.ix_(free_dofs, free_dofs)]
    Mff = M[np.ix_(free_dofs, free_dofs)]
    Cff = C[np.ix_(free_dofs, free_dofs)]

    Ff = F[free_dofs]

    displacement = np.zeros(
        (len(freq), n_dofs),
        dtype=complex,
    )

    for i, frequency in enumerate(freq):
        omega = 2.0 * np.pi * frequency

        dynamic_stiffness = Kff - omega**2 * Mff + 1j * omega * Cff

        try:
            response = np.linalg.solve(
                dynamic_stiffness,
                Ff,
            )
        except np.linalg.LinAlgError as exc:
            raise ValueError("Unable to solve the frequency response system.") from exc

        displacement[i, free_dofs] = response

    if not np.all(np.isfinite(displacement)):
        raise ValueError("Frequency response analysis produced non-finite results.")

    return {
        "frequency": freq.copy(),
        "displacement": displacement,
        "amplitude": np.abs(displacement),
        "phase": np.angle(displacement),
    }
