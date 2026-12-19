
import numpy as np
import matplotlib.pyplot as plt

from mechfem import (
    assemble_frame_matrices,
    newmark_analysis,
)


def main():
    # Material and section properties
    E = 200e9
    A = 0.01
    I = 8e-6
    density = 7850.0

    # Cantilever geometry
    length = 2.0
    number_of_elements = 10

    nodes = np.array([
        [x, 0.0]
        for x in np.linspace(
            0.0,
            length,
            number_of_elements + 1,
        )
    ])

    elements = np.array([
        [i, i + 1]
        for i in range(number_of_elements)
    ])

    # Assemble global stiffness and mass matrices
    K, M = assemble_frame_matrices(
        nodes,
        elements,
        E,
        A,
        I,
        density,
    )

    # Fixed degrees of freedom at the left end
    fixed_dofs = [0, 1, 2]

    # Time discretization
    time = np.linspace(0.0, 0.2, 401)

    # Force history
    n_dofs = 3 * len(nodes)
    forces = np.zeros((len(time), n_dofs))

    tip_vertical_dof = 3 * (len(nodes) - 1) + 1

    pulse_duration = 0.02
    pulse_magnitude = 1000.0

    for i, t in enumerate(time):
        if t <= pulse_duration:
            forces[i, tip_vertical_dof] = (
                pulse_magnitude
                * np.sin(np.pi * t / pulse_duration)
            )

    # Transient dynamic analysis
    results = newmark_analysis(
        stiffness_matrix=K,
        mass_matrix=M,
        force_history=forces,
        time=time,
        fixed_dofs=fixed_dofs,
    )

    tip_displacement = (
        results["displacement"][:, tip_vertical_dof]
    )

    print("MechFEM - Frame Transient Dynamic Analysis")
    print("-------------------------------------------")
    print(f"Number of elements: {number_of_elements}")
    print(f"Total simulation time: {time[-1]:.3f} s")
    print(
        f"Maximum tip displacement: "
        f"{np.max(np.abs(tip_displacement)) * 1000:.6f} mm"
    )

    # Plot displacement time history
    fig, ax = plt.subplots(figsize=(10, 5))

    ax.plot(
        time,
        tip_displacement * 1000,
        linewidth=2,
        label="Tip displacement",
    )

    ax.axvline(
        pulse_duration,
        linestyle="--",
        label="End of force pulse",
    )

    ax.set_xlabel("Time (s)")
    ax.set_ylabel("Vertical displacement (mm)")
    ax.set_title("Cantilever Frame - Transient Response")
    ax.grid(True)
    ax.legend()

    plt.tight_layout()
    plt.show()


if __name__ == "__main__":
    main()
