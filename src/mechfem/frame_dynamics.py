
from .frame import assemble_frame_matrices
from .dynamics import newmark_analysis
from .modal import modal_analysis
from .damping import (
    rayleigh_damping,
    calculate_rayleigh_coefficients,
    calculate_rayleigh_coefficients_from_modes,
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
    rayleigh_mode_1=None,
    rayleigh_mode_2=None,
):
    """
    Perform transient dynamic analysis of a 2D frame.

    Supports three damping options:
    1. User-provided damping matrix.
    2. Rayleigh damping from two circular frequencies.
    3. Rayleigh damping from two selected mode numbers.

    Rayleigh damping:
        C = alpha * M + beta_rayleigh * K

    Mode numbers are one-based.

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

    frequency_parameters = (
        rayleigh_omega_1,
        rayleigh_omega_2,
        rayleigh_damping_ratio,
    )

    mode_parameters = (
        rayleigh_mode_1,
        rayleigh_mode_2,
        rayleigh_damping_ratio,
    )

    use_frequency_rayleigh = any(
        value is not None
        for value in frequency_parameters
    )

    use_mode_rayleigh = (
        rayleigh_mode_1 is not None
        or rayleigh_mode_2 is not None
    )

    if use_frequency_rayleigh and use_mode_rayleigh:
        raise ValueError(
            "Provide either Rayleigh frequencies or mode numbers, "
            "not both."
        )

    if use_frequency_rayleigh:
        if not all(
            value is not None
            for value in frequency_parameters
        ):
            raise ValueError(
                "All Rayleigh frequency parameters must be provided."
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

    elif use_mode_rayleigh:
        if (
            rayleigh_mode_1 is None
            or rayleigh_mode_2 is None
            or rayleigh_damping_ratio is None
        ):
            raise ValueError(
                "Both mode numbers and the Rayleigh damping "
                "ratio must be provided."
            )

        if damping_matrix is not None:
            raise ValueError(
                "Provide either damping_matrix or Rayleigh "
                "parameters, not both."
            )

        if (
            not isinstance(rayleigh_mode_1, int)
            or isinstance(rayleigh_mode_1, bool)
            or not isinstance(rayleigh_mode_2, int)
            or isinstance(rayleigh_mode_2, bool)
            or rayleigh_mode_1 < 1
            or rayleigh_mode_2 < 1
        ):
            raise ValueError(
                "Rayleigh mode numbers must be positive integers."
            )

        modal_results = modal_analysis(
            stiffness_matrix=K,
            mass_matrix=M,
            fixed_dofs=fixed_dofs,
            num_modes=max(
                rayleigh_mode_1,
                rayleigh_mode_2,
            ),
        )

        alpha, beta_rayleigh = (
            calculate_rayleigh_coefficients_from_modes(
                modal_results=modal_results,
                mode_1=rayleigh_mode_1,
                mode_2=rayleigh_mode_2,
                damping_ratio=rayleigh_damping_ratio,
            )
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
