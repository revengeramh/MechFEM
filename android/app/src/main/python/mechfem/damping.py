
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


def calculate_rayleigh_coefficients(
    omega_1,
    omega_2,
    damping_ratio,
):
    """
    Calculate Rayleigh damping coefficients from two
    natural circular frequencies and a target damping ratio.

    Parameters
    ----------
    omega_1 : float
        First natural circular frequency in rad/s.
    omega_2 : float
        Second natural circular frequency in rad/s.
    damping_ratio : float
        Target dimensionless damping ratio.

    Returns
    -------
    tuple
        (alpha, beta), where alpha is mass-proportional
        and beta is stiffness-proportional.
    """

    values = (omega_1, omega_2, damping_ratio)

    for value, name in zip(
        values,
        ("omega_1", "omega_2", "damping_ratio"),
    ):
        if (
            not isinstance(value, (int, float, np.number))
            or isinstance(value, (bool, np.bool_))
            or not np.isfinite(value)
        ):
            raise ValueError(f"{name} must be finite.")

    if omega_1 <= 0 or omega_2 <= 0:
        raise ValueError("Natural frequencies must be positive.")

    if omega_1 == omega_2:
        raise ValueError("Natural frequencies must be distinct.")

    if damping_ratio < 0:
        raise ValueError("Damping ratio must be non-negative.")

    alpha = (
        2.0 * damping_ratio * omega_1 * omega_2
        / (omega_1 + omega_2)
    )

    beta = (
        2.0 * damping_ratio
        / (omega_1 + omega_2)
    )

    return alpha, beta

def calculate_rayleigh_coefficients_from_modes(
    modal_results,
    mode_1,
    mode_2,
    damping_ratio,
):
    """
    Calculate Rayleigh coefficients using natural frequencies
    obtained from modal analysis.

    Mode numbers are one-based.

    Parameters
    ----------
    modal_results : dict
        Result dictionary returned by modal_analysis.
    mode_1 : int
        First selected mode number.
    mode_2 : int
        Second selected mode number.
    damping_ratio : float
        Target damping ratio.

    Returns
    -------
    tuple
        Mass-proportional and stiffness-proportional coefficients.
    """

    if not isinstance(modal_results, dict):
        raise ValueError("modal_results must be a dictionary.")

    if "angular_frequencies" not in modal_results:
        raise ValueError(
            "modal_results must contain angular_frequencies."
        )

    frequencies = np.asarray(
        modal_results["angular_frequencies"],
        dtype=float,
    )

    if (
        frequencies.ndim != 1
        or frequencies.size == 0
        or not np.all(np.isfinite(frequencies))
        or np.any(frequencies <= 0)
    ):
        raise ValueError("Invalid angular frequencies.")

    for mode, name in (
        (mode_1, "mode_1"),
        (mode_2, "mode_2"),
    ):
        if (
            not isinstance(mode, (int, np.integer))
            or isinstance(mode, (bool, np.bool_))
            or mode < 1
            or mode > len(frequencies)
        ):
            raise ValueError(f"Invalid {name}.")

    if mode_1 == mode_2:
        raise ValueError("Selected modes must be distinct.")

    omega_1 = frequencies[mode_1 - 1]
    omega_2 = frequencies[mode_2 - 1]

    return calculate_rayleigh_coefficients(
        omega_1,
        omega_2,
        damping_ratio,
    )
