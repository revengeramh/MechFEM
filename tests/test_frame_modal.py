
import numpy as np
import pytest

from mechfem.frame import assemble_frame_matrices


E = 200e9
A = 0.01
I = 8e-6
DENSITY = 7850.0


def test_frame_global_matrices_have_correct_dimensions():
    nodes = [[0.0, 0.0], [2.0, 0.0]]
    elements = [[0, 1]]

    K, M = assemble_frame_matrices(
        nodes, elements, E, A, I, DENSITY
    )

    assert K.shape == (6, 6)
    assert M.shape == (6, 6)


def test_frame_global_matrices_are_symmetric():
    nodes = [[0.0, 0.0], [2.0, 0.0]]
    elements = [[0, 1]]

    K, M = assemble_frame_matrices(
        nodes, elements, E, A, I, DENSITY
    )

    assert np.allclose(K, K.T)
    assert np.allclose(M, M.T)


def test_frame_mass_matrix_is_positive_definite():
    nodes = [[0.0, 0.0], [2.0, 0.0]]
    elements = [[0, 1]]

    _, M = assemble_frame_matrices(
        nodes, elements, E, A, I, DENSITY
    )

    eigenvalues = np.linalg.eigvalsh(M)

    assert np.all(eigenvalues > 0)


def test_frame_horizontal_axial_mass_terms():
    L = 2.0
    nodes = [[0.0, 0.0], [L, 0.0]]
    elements = [[0, 1]]

    _, M = assemble_frame_matrices(
        nodes, elements, E, A, I, DENSITY
    )

    expected = DENSITY * A * L / 6.0

    assert np.isclose(M[0, 0], 2.0 * expected)
    assert np.isclose(M[0, 3], expected)
    assert np.isclose(M[3, 0], expected)
    assert np.isclose(M[3, 3], 2.0 * expected)


def test_frame_inclined_element_matrices_are_symmetric():
    nodes = [[0.0, 0.0], [2.0, 2.0]]
    elements = [[0, 1]]

    K, M = assemble_frame_matrices(
        nodes, elements, E, A, I, DENSITY
    )

    assert np.allclose(K, K.T)
    assert np.allclose(M, M.T)

    assert np.all(np.isfinite(K))
    assert np.all(np.isfinite(M))


@pytest.mark.parametrize(
    "density",
    [0, -1, np.nan, np.inf],
)
def test_frame_matrix_assembly_rejects_invalid_density(density):
    with pytest.raises(ValueError):
        assemble_frame_matrices(
            [[0.0, 0.0], [2.0, 0.0]],
            [[0, 1]],
            E,
            A,
            I,
            density,
        )


def test_frame_matrix_assembly_rejects_invalid_connectivity():
    with pytest.raises(ValueError):
        assemble_frame_matrices(
            [[0.0, 0.0], [2.0, 0.0]],
            [[0, 2]],
            E,
            A,
            I,
            DENSITY,
        )
