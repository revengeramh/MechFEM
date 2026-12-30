"""Forcing dynamics."""

import numpy as np
from mechfem.solvers._linalg import checked_cholesky


def harmonic_force_history(
    time,
    n_dofs,
    amplitude,
    frequency,
    dof,
    phase=0.0,
):
    """
    Generate a harmonic force history.

    The applied force is defined as:

        F(t) = amplitude * sin(2*pi*frequency*t + phase)

    Parameters
    ----------
    time : array-like
        Time values.
    n_dofs : int
        Total number of degrees of freedom.
    amplitude : float
        Force amplitude.
    frequency : float
        Excitation frequency in Hz.
    dof : int
        Degree of freedom where the force is applied.
    phase : float, optional
        Initial phase in radians. Defaults to zero.

    Returns
    -------
    ndarray
        Force history with shape (n_steps, n_dofs).
    """

    try:
        t = np.asarray(time, dtype=float)
    except (TypeError, ValueError, OverflowError) as exc:
        raise ValueError("time must contain valid numeric values.") from exc

    if t.ndim != 1 or t.size < 2 or not np.all(np.isfinite(t)):
        raise ValueError("time must be a finite one-dimensional array with at least two values.")

    if np.any(np.diff(t) <= 0):
        raise ValueError("Time values must be strictly increasing.")

    if (
        not isinstance(n_dofs, (int, np.integer))
        or isinstance(n_dofs, (bool, np.bool_))
        or n_dofs < 1
    ):
        raise ValueError("n_dofs must be a positive integer.")

    if (
        not isinstance(dof, (int, np.integer))
        or isinstance(dof, (bool, np.bool_))
        or dof < 0
        or dof >= n_dofs
    ):
        raise ValueError("Invalid degree of freedom.")

    for value, name in (
        (amplitude, "amplitude"),
        (frequency, "frequency"),
        (phase, "phase"),
    ):
        if (
            not isinstance(value, (int, float, np.number))
            or isinstance(value, (bool, np.bool_))
            or not np.isfinite(value)
        ):
            raise ValueError(f"{name} must be finite.")

    if amplitude < 0:
        raise ValueError("amplitude must be non-negative.")

    if frequency <= 0:
        raise ValueError("frequency must be positive.")

    force_history = np.zeros(
        (len(t), n_dofs),
        dtype=float,
    )

    force_history[:, dof] = amplitude * np.sin(2.0 * np.pi * frequency * t + phase)

    return force_history
