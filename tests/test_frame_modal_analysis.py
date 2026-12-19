
import numpy as np
import pytest

from mechfem import analyze_frame_modal
from mechfem.frame import assemble_frame_matrices


E = 200e9
A = 0.01
I = 8e-6
DENSITY = 7850.0


def test_frame_modal_single_element_against_eigenvalue_solution():
    nodes = [[0.0, 0.0], [2.0, 0.0]]
    elements = [[0, 1]]
    fixed_dofs = [0, 1, 2]

    K, M = assemble_frame_matrices(
        nodes, elements, E, A, I, DENSITY
    )

    free_dofs = [3, 4, 5]

    Kff = K[np.ix_(free_dofs, free_dofs)]
    Mff = M[np.ix_(free_dofs, free_dofs)]

    expected_eigenvalues = np.sort(
        np.linalg.eigvals(
            np.linalg.solve(Mff, Kff)
        ).real
    )

    expected_frequencies = (
        np.sqrt(expected_eigenvalues) / (2.0 * np.pi)
    )

    results = analyze_frame_modal(
        nodes,
        elements,
        E,
        A,
        I,
        DENSITY,
        fixed_dofs,
    )

    assert np.allclose(
        results["eigenvalues"],
        expected_eigenvalues,
    )

    assert np.allclose(
        results["natural_frequencies"],
        expected_frequencies,
    )


def test_frame_modal_shapes_respect_boundary_conditions():
    nodes = [
        [0.0, 0.0],
        [1.0, 0.0],
        [2.0, 0.0],
    ]

    elements = [[0, 1], [1, 2]]

    fixed_dofs = [0, 1, 2]

    results = analyze_frame_modal(
        nodes,
        elements,
        E,
        A,
        I,
        DENSITY,
        fixed_dofs,
    )

    mode_shapes = results["mode_shapes"]

    assert mode_shapes.shape[0] == 9
    assert np.allclose(mode_shapes[0:3, :], 0.0)


def test_frame_modal_num_modes():
    nodes = [[0.0, 0.0], [1.0, 0.0]]
    elements = [[0, 1]]

    results = analyze_frame_modal(
        nodes,
        elements,
        E,
        A,
        I,
        DENSITY,
        [0, 1, 2],
        num_modes=1,
    )

    assert len(results["natural_frequencies"]) == 1
    assert results["mode_shapes"].shape == (6, 1)


def test_frame_modal_frequencies_are_positive_and_ordered():
    nodes = [
        [0.0, 0.0],
        [1.0, 0.0],
        [2.0, 0.0],
    ]

    elements = [[0, 1], [1, 2]]

    results = analyze_frame_modal(
        nodes,
        elements,
        E,
        A,
        I,
        DENSITY,
        [0, 1, 2],
    )

    frequencies = results["natural_frequencies"]

    assert np.all(frequencies > 0)
    assert np.all(np.diff(frequencies) >= 0)


def test_frame_modal_invalid_num_modes():
    nodes = [[0.0, 0.0], [1.0, 0.0]]
    elements = [[0, 1]]

    with pytest.raises(ValueError):
        analyze_frame_modal(
            nodes,
            elements,
            E,
            A,
            I,
            DENSITY,
            [0, 1, 2],
            num_modes=10,
        )
