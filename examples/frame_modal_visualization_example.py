
import numpy as np

from mechfem import (
    analyze_frame_modal,
    plot_frame_mode_shape,
)


def main():
    E = 200e9
    A = 0.01
    I = 8e-6
    density = 7850.0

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

    fixed_dofs = [0, 1, 2]

    results = analyze_frame_modal(
        nodes,
        elements,
        E,
        A,
        I,
        density,
        fixed_dofs,
        num_modes=5,
    )

    print("MechFEM - Frame Modal Analysis")
    print("--------------------------------")

    print("\nNatural Frequencies (Hz):")

    for i, frequency in enumerate(
        results["natural_frequencies"],
        start=1,
    ):
        print(f"Mode {i}: {frequency:.6f} Hz")

    first_mode = results["mode_shapes"][:, 0]

    print("\nFirst Mode Shape:")
    print(first_mode)

    plot_frame_mode_shape(
        nodes,
        elements,
        first_mode,
        scale=100.0,
        show=True,
    )


if __name__ == "__main__":
    main()
