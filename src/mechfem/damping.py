
import numpy as np


def rayleigh_damping(
    stiffness_matrix,
    mass_matrix,
    alpha,
    beta,
):
    """
    Construct the Rayleigh damping matrix.

    C = alpha * M + beta * K

    Parameters
    ----------
    stiffness_matrix : ndarray
        Global stiffness matrix.
    mass_matrix : ndarray
        Global mass matrix.
    alpha : float
        Mass-proportional damping coefficient.
    beta : float
        Stiffness-proportional damping coefficient.

    Returns
    -------
    ndarray
        Global damping matrix.
    """

    K = np.asarray(stiffness_matrix, dtype=float)
    M = np.asarray(mass_matrix, dtype=float)

    if K.ndim != 2 or K.shape[0] != K.shape[1]:
        raise ValueError("Stiffness matrix must be square.")

    if M.shape != K.shape:
        raise ValueError(
            "Mass matrix must have the same shape as K."
        )

    if not np.all(np.isfinite(K)) or not np.all(np.isfinite(M)):
        raise ValueError("Matrices must contain only finite values.")

    if not np.allclose(K, K.T):
        raise ValueError("Stiffness matrix must be symmetric.")

    if not np.allclose(M, M.T):
        raise ValueError("Mass matrix must be symmetric.")

    for value, name in (
        (alpha, "alpha"),
        (beta, "beta"),
    ):
        if (
            not isinstance(value, (int, float, np.number))
            or isinstance(value, (bool, np.bool_))
            or not np.isfinite(value)
            or value < 0
        ):
            raise ValueError(
                f"{name} must be non-negative and finite."
            )

    C = alpha * M + beta * K

    if not np.all(np.isfinite(C)):
        raise ValueError("Damping matrix contains non-finite values.")

    return C
