
import numpy as np
import pytest

from mechfem.damping import rayleigh_damping


def test_rayleigh_damping_matches_analytical_matrix():
    K = np.array([
        [100.0, -20.0],
        [-20.0, 80.0],
    ])

    M = np.array([
        [2.0, 0.0],
        [0.0, 3.0],
    ])

    alpha = 0.5
    beta = 0.01

    C = rayleigh_damping(K, M, alpha, beta)

    expected = alpha * M + beta * K

    assert np.allclose(C, expected)


def test_rayleigh_damping_matrix_is_symmetric():
    K = np.array([
        [100.0, -20.0],
        [-20.0, 80.0],
    ])

    M = np.diag([2.0, 3.0])

    C = rayleigh_damping(K, M, 0.5, 0.01)

    assert np.allclose(C, C.T)


def test_rayleigh_damping_with_zero_coefficients():
    K = np.eye(2) * 100.0
    M = np.eye(2) * 2.0

    C = rayleigh_damping(K, M, 0.0, 0.0)

    assert np.allclose(C, np.zeros((2, 2)))


def test_rayleigh_damping_with_only_mass_proportional_term():
    K = np.eye(2) * 100.0
    M = np.eye(2) * 2.0

    C = rayleigh_damping(K, M, 0.5, 0.0)

    assert np.allclose(C, 0.5 * M)


def test_rayleigh_damping_with_only_stiffness_proportional_term():
    K = np.eye(2) * 100.0
    M = np.eye(2) * 2.0

    C = rayleigh_damping(K, M, 0.0, 0.01)

    assert np.allclose(C, 0.01 * K)


@pytest.mark.parametrize(
    "alpha,beta",
    [
        (-0.1, 0.01),
        (0.1, -0.01),
        (np.nan, 0.01),
        (0.1, np.inf),
        (True, 0.01),
        (0.1, False),
    ],
)
def test_rayleigh_damping_rejects_invalid_coefficients(alpha, beta):
    K = np.eye(2)
    M = np.eye(2)

    with pytest.raises(ValueError):
        rayleigh_damping(K, M, alpha, beta)


def test_rayleigh_damping_rejects_non_square_stiffness():
    K = np.ones((2, 3))
    M = np.ones((2, 3))

    with pytest.raises(ValueError, match="square"):
        rayleigh_damping(K, M, 0.1, 0.01)


def test_rayleigh_damping_rejects_incompatible_matrix_shapes():
    K = np.eye(2)
    M = np.eye(3)

    with pytest.raises(ValueError, match="same shape"):
        rayleigh_damping(K, M, 0.1, 0.01)


def test_rayleigh_damping_rejects_non_finite_matrices():
    K = np.array([
        [100.0, 0.0],
        [0.0, np.nan],
    ])

    M = np.eye(2)

    with pytest.raises(ValueError, match="finite"):
        rayleigh_damping(K, M, 0.1, 0.01)


def test_rayleigh_damping_rejects_non_symmetric_matrices():
    K = np.array([
        [100.0, 10.0],
        [0.0, 80.0],
    ])

    M = np.eye(2)

    with pytest.raises(ValueError, match="symmetric"):
        rayleigh_damping(K, M, 0.1, 0.01)


def test_rayleigh_damping_does_not_modify_input_matrices():
    K = np.array([
        [100.0, -20.0],
        [-20.0, 80.0],
    ])

    M = np.diag([2.0, 3.0])

    K_original = K.copy()
    M_original = M.copy()

    rayleigh_damping(K, M, 0.1, 0.01)

    assert np.array_equal(K, K_original)
    assert np.array_equal(M, M_original)
