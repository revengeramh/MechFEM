
import numpy as np

from mechfem import analyze_frame_modal


E = 200e9
I = 8e-6
A = 0.01
DENSITY = 7850.0
LENGTH = 2.0


def analytical_cantilever_frequency():
    beta = 1.875104068711961

    return (
        beta**2
        / (2.0 * np.pi * LENGTH**2)
        * np.sqrt(E * I / (DENSITY * A))
    )


def frame_frequency(number_of_elements):
    nodes = [
        [x, 0.0]
        for x in np.linspace(
            0.0,
            LENGTH,
            number_of_elements + 1,
        )
    ]

    elements = [
        [i, i + 1]
        for i in range(number_of_elements)
    ]

    results = analyze_frame_modal(
        nodes,
        elements,
        E,
        A,
        I,
        DENSITY,
        fixed_dofs=[0, 1, 2],
        num_modes=1,
    )

    return results["natural_frequencies"][0]


def test_frame_modal_frequency_converges_to_analytical_solution():
    exact_frequency = analytical_cantilever_frequency()

    frequency_2 = frame_frequency(2)
    frequency_4 = frame_frequency(4)
    frequency_8 = frame_frequency(8)

    error_2 = abs(frequency_2 - exact_frequency)
    error_4 = abs(frequency_4 - exact_frequency)
    error_8 = abs(frequency_8 - exact_frequency)

    assert error_4 < error_2
    assert error_8 < error_4

    assert error_8 / exact_frequency < 0.01


def test_frame_modal_frequency_is_finite_and_positive():
    frequency = frame_frequency(8)

    assert np.isfinite(frequency)
    assert frequency > 0
