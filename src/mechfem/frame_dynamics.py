from .frame import assemble_frame_matrices
from .dynamics import newmark_analysis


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
):
    """
    Perform transient dynamic analysis of a 2D frame.

    The global stiffness and mass matrices are assembled
    automatically before applying Newmark-beta integration.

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
