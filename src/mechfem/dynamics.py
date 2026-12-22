
import numpy as np


def newmark_analysis(
    stiffness_matrix,
    mass_matrix,
    force_history,
    time,
    fixed_dofs,
    damping_matrix=None,
    initial_displacement=None,
    initial_velocity=None,
    beta=0.25,
    gamma=0.5,
):
    """
    Perform linear transient dynamic analysis using Newmark-beta.

    Parameters
    ----------
    stiffness_matrix : ndarray
        Global stiffness matrix.
    mass_matrix : ndarray
        Global mass matrix.
    force_history : ndarray
        Applied force at each time step, shape (n_steps, n_dofs).
    time : ndarray
        Strictly increasing time values.
    fixed_dofs : array-like
        Constrained degrees of freedom.
    damping_matrix : ndarray, optional
        Global damping matrix. Defaults to zero.
    initial_displacement : ndarray, optional
        Initial displacement vector.
    initial_velocity : ndarray, optional
        Initial velocity vector.
    beta : float
        Newmark-beta parameter.
    gamma : float
        Newmark-gamma parameter.

    Returns
    -------
    dict
        Time history of displacement, velocity and acceleration.
    """

    K = np.asarray(stiffness_matrix, dtype=float)
    M = np.asarray(mass_matrix, dtype=float)
    F = np.asarray(force_history, dtype=float)
    t = np.asarray(time, dtype=float)

    if K.ndim != 2 or K.shape[0] != K.shape[1]:
        raise ValueError("Stiffness matrix must be square.")

    n_dofs = K.shape[0]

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

    if F.ndim != 2 or F.shape[1] != n_dofs:
        raise ValueError(
            "force_history must have shape (n_steps, n_dofs)."
        )

    if t.ndim != 1:
        raise ValueError("Time values must be one-dimensional.")

    if len(F) != len(t) or len(t) < 2:
        raise ValueError(
            "Force history and time must have equal lengths "
            "of at least two."
        )

    if not np.all(np.isfinite(F)):
        raise ValueError("Force history must contain finite values.")

    if not np.all(np.isfinite(t)):
        raise ValueError("Time values must be finite.")

    dt_values = np.diff(t)

    if np.any(dt_values <= 0):
        raise ValueError("Time values must be strictly increasing.")

    if (
        not isinstance(beta, (int, float, np.number))
        or isinstance(beta, (bool, np.bool_))
        or not np.isfinite(beta)
        or beta <= 0
    ):
        raise ValueError("beta must be positive and finite.")

    if (
        not isinstance(gamma, (int, float, np.number))
        or isinstance(gamma, (bool, np.bool_))
        or not np.isfinite(gamma)
        or gamma <= 0
    ):
        raise ValueError("gamma must be positive and finite.")

    try:
        fixed_raw = np.asarray(fixed_dofs, dtype=float)
    except (TypeError, ValueError, OverflowError) as exc:
        raise ValueError("Invalid fixed degrees of freedom.") from exc

    if fixed_raw.ndim != 1 or not np.all(np.isfinite(fixed_raw)):
        raise ValueError("fixed_dofs must be a finite one-dimensional array.")

    if np.any(fixed_raw != np.floor(fixed_raw)):
        raise ValueError("Fixed degrees of freedom must be integers.")

    fixed_dofs = fixed_raw.astype(int)

    if np.any(fixed_dofs < 0) or np.any(fixed_dofs >= n_dofs):
        raise ValueError("Invalid fixed degree of freedom.")

    if len(np.unique(fixed_dofs)) != len(fixed_dofs):
        raise ValueError("Duplicate fixed degrees of freedom.")

    free_dofs = np.setdiff1d(
        np.arange(n_dofs),
        fixed_dofs,
    )

    if len(free_dofs) == 0:
        raise ValueError("No free degrees of freedom.")

    def initial_vector(values, name):
        if values is None:
            return np.zeros(n_dofs, dtype=float)

        try:
            vector = np.asarray(values, dtype=float)
        except (TypeError, ValueError, OverflowError) as exc:
            raise ValueError(f"{name} must be a valid vector.") from exc

        if vector.shape != (n_dofs,):
            raise ValueError(f"{name} must have shape (n_dofs,).")

        if not np.all(np.isfinite(vector)):
            raise ValueError(f"{name} must contain finite values.")

        return vector.copy()

    u0 = initial_vector(
        initial_displacement,
        "initial_displacement",
    )

    v0 = initial_vector(
        initial_velocity,
        "initial_velocity",
    )

    u0[fixed_dofs] = 0.0
    v0[fixed_dofs] = 0.0

    Kff = K[np.ix_(free_dofs, free_dofs)]
    Mff = M[np.ix_(free_dofs, free_dofs)]
    Cff = C[np.ix_(free_dofs, free_dofs)]

    try:
        np.linalg.cholesky(Mff)
    except np.linalg.LinAlgError as exc:
        raise ValueError(
            "The reduced mass matrix must be positive definite."
        ) from exc

    n_steps = len(t)

    displacement = np.zeros((n_steps, n_dofs))
    velocity = np.zeros((n_steps, n_dofs))
    acceleration = np.zeros((n_steps, n_dofs))

    displacement[0] = u0
    velocity[0] = v0

    F0 = F[0, free_dofs]
    rhs0 = (
        F0
        - Cff @ v0[free_dofs]
        - Kff @ u0[free_dofs]
    )

    try:
        acceleration[0, free_dofs] = np.linalg.solve(Mff, rhs0)
    except np.linalg.LinAlgError as exc:
        raise ValueError("Unable to calculate initial acceleration.") from exc

    for i in range(1, n_steps):
        dt = t[i] - t[i - 1]

        a0 = 1.0 / (beta * dt**2)
        a1 = gamma / (beta * dt)
        a2 = 1.0 / (beta * dt)
        a3 = 1.0 / (2.0 * beta) - 1.0
        a4 = gamma / beta - 1.0
        a5 = dt * (gamma / (2.0 * beta) - 1.0)

        effective_K = Kff + a0 * Mff + a1 * Cff

        u_prev = displacement[i - 1, free_dofs]
        v_prev = velocity[i - 1, free_dofs]
        acc_prev = acceleration[i - 1, free_dofs]

        effective_force = (
            F[i, free_dofs]
            + Mff @ (a0 * u_prev + a2 * v_prev + a3 * acc_prev)
            + Cff @ (a1 * u_prev + a4 * v_prev + a5 * acc_prev)
        )

        try:
            u_next = np.linalg.solve(
                effective_K,
                effective_force,
            )
        except np.linalg.LinAlgError as exc:
            raise ValueError(
                "Unable to solve the effective dynamic system."
            ) from exc

        acc_next = (
            a0 * (u_next - u_prev)
            - a2 * v_prev
            - a3 * acc_prev
        )

        v_next = (
            v_prev
            + dt * (
                (1.0 - gamma) * acc_prev
                + gamma * acc_next
            )
        )

        displacement[i, free_dofs] = u_next
        velocity[i, free_dofs] = v_next
        acceleration[i, free_dofs] = acc_next

    if (
        not np.all(np.isfinite(displacement))
        or not np.all(np.isfinite(velocity))
        or not np.all(np.isfinite(acceleration))
    ):
        raise ValueError("Dynamic analysis produced non-finite results.")

    return {
        "time": t.copy(),
        "displacement": displacement,
        "velocity": velocity,
        "acceleration": acceleration,
    }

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

    if (
        t.ndim != 1
        or t.size < 2
        or not np.all(np.isfinite(t))
    ):
        raise ValueError(
            "time must be a finite one-dimensional array "
            "with at least two values."
        )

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

    force_history[:, dof] = (
        amplitude
        * np.sin(2.0 * np.pi * frequency * t + phase)
    )

    return force_history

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

    if (
        freq.ndim != 1
        or freq.size == 0
        or not np.all(np.isfinite(freq))
    ):
        raise ValueError(
            "frequencies must be a non-empty finite one-dimensional array."
        )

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

        dynamic_stiffness = (
            Kff
            - omega**2 * Mff
            + 1j * omega * Cff
        )

        try:
            response = np.linalg.solve(
                dynamic_stiffness,
                Ff,
            )
        except np.linalg.LinAlgError as exc:
            raise ValueError(
                "Unable to solve the frequency response system."
            ) from exc

        displacement[i, free_dofs] = response

    if not np.all(np.isfinite(displacement)):
        raise ValueError(
            "Frequency response analysis produced non-finite results."
        )

    return {
        "frequency": freq.copy(),
        "displacement": displacement,
        "amplitude": np.abs(displacement),
        "phase": np.angle(displacement),
    }
