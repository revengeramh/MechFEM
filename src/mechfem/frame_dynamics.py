
from .frame import assemble_frame_matrices
from .dynamics import newmark_analysis
from .damping import (
    rayleigh_damping,
    calculate_rayleigh_coefficients,
)


def analyze_frame_transient(
    nodes,
    elements,
    E,
    A,
    I,
    density,
    force_history,
    time,
    fixed_dofs,
    damping_matrix=None,
    initial_displacement=None,
    initial_velocity=None,
    beta=0.25,
    gamma=0.5,
    rayleigh_omega_1=None,
    rayleigh_omega_2=None,
    rayleigh_damping_ratio=None,
):
    """
    Perform transient dynamic analysis of a 2D frame.

    Supports either a user-provided damping matrix or
    automatically calculated Rayleigh damping.

    Rayleigh damping:
        C = alpha * M + beta_rayleigh * K

    Parameters
    ----------
    rayleigh_omega_1 : float, optional
        First natural circular frequency in rad/s.
    rayleigh_omega_2 : float, optional
        Second natural circular frequency in rad/s.
    rayleigh_damping_ratio : float, optional
        Target damping ratio.

    Returns
    -------
    dict
        Time history of displacement, velocity and acceleration.
    """

    K, M = assemble_frame_matrices(
        nodes,
        elements,
        E,
        A,
        I,
        density,
    )

    rayleigh_parameters = (
        rayleigh_omega_1,
        rayleigh_omega_2,
        rayleigh_damping_ratio,
    )

    use_rayleigh = any(
        value is not None for value in rayleigh_parameters
    )

    if use_rayleigh:
        if not all(
            value is not None for value in rayleigh_parameters
        ):
            raise ValueError(
                "All Rayleigh damping parameters must be provided."
            )

        if damping_matrix is not None:
            raise ValueError(
                "Provide either damping_matrix or Rayleigh "
                "parameters, not both."
            )

        alpha, beta_rayleigh = calculate_rayleigh_coefficients(
            rayleigh_omega_1,
            rayleigh_omega_2,
            rayleigh_damping_ratio,
        )

        damping_matrix = rayleigh_damping(
            stiffness_matrix=K,
            mass_matrix=M,
            alpha=alpha,
            beta=beta_rayleigh,
        )

    results = newmark_analysis(
        stiffness_matrix=K,
        mass_matrix=M,
        force_history=force_history,
        time=time,
        fixed_dofs=fixed_dofs,
        damping_matrix=damping_matrix,
        initial_displacement=initial_displacement,
        initial_velocity=initial_velocity,
        beta=beta,
        gamma=gamma,
    )

    return results
