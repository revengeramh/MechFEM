
import numpy as np
import pytest

from mechfem.damping import (
    rayleigh_damping,
    calculate_rayleigh_coefficients,
    calculate_rayleigh_coefficients_from_modes,
)


def test_rayleigh_damping_matrix_matches_analytical_solution():
    K = np.array([
        [100.0, -20.0],
        [-20.0, 80.0],
    ])

    M = np.array([
        [2.0, 0.0],
        [0.0, 3.0],
    ])

    alpha = 0.5
    beta = 0.002

    C = rayleigh_damping(K, M, alpha, beta)

    expected = alpha * M + beta * K

    assert np.allclose(C, expected)
    assert np.allclose(C, C.T)


def test_rayleigh_damping_zero_coefficients():
    K = np.eye(2) * 100.0
    M = np.eye(2)

    C = rayleigh_damping(K, M, 0.0, 0.0)

    assert np.allclose(C, np.zeros((2, 2)))


def test_rayleigh_damping_rejects_non_square_stiffness():
    K = np.array([[1.0, 2.0]])
    M = np.eye(2)

    with pytest.raises(ValueError, match="square"):
        rayleigh_damping(K, M, 0.1, 0.01)


def test_rayleigh_damping_rejects_mismatched_mass_matrix():
    K = np.eye(2)
    M = np.eye(3)

    with pytest.raises(ValueError, match="same shape"):
        rayleigh_damping(K, M, 0.1, 0.01)


@pytest.mark.parametrize(
    "matrix",
    [
        np.array([
            [1.0, np.nan],
            [0.0, 1.0],
        ]),
        np.array([
            [1.0, np.inf],
            [0.0, 1.0],
        ]),
    ],
)
def test_rayleigh_damping_rejects_nonfinite_matrices(matrix):
    with pytest.raises(ValueError, match="finite"):
        rayleigh_damping(matrix, np.eye(2), 0.1, 0.01)


def test_rayleigh_damping_rejects_non_symmetric_stiffness():
    K = np.array([
        [100.0, 10.0],
        [0.0, 100.0],
    ])

    with pytest.raises(ValueError, match="symmetric"):
        rayleigh_damping(K, np.eye(2), 0.1, 0.01)


def test_rayleigh_damping_rejects_non_symmetric_mass():
    M = np.array([
        [1.0, 0.5],
        [0.0, 1.0],
    ])

    with pytest.raises(ValueError, match="symmetric"):
        rayleigh_damping(np.eye(2), M, 0.1, 0.01)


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
    with pytest.raises(ValueError):
        rayleigh_damping(
            np.eye(2),
            np.eye(2),
            alpha,
            beta,
        )


def test_rayleigh_coefficients_match_analytical_values():
    omega_1 = 10.0
    omega_2 = 20.0
    damping_ratio = 0.05

    alpha, beta = calculate_rayleigh_coefficients(
        omega_1,
        omega_2,
        damping_ratio,
    )

    expected_alpha = (
        2.0 * damping_ratio * omega_1 * omega_2
        / (omega_1 + omega_2)
    )

    expected_beta = (
        2.0 * damping_ratio
        / (omega_1 + omega_2)
    )

    assert np.isclose(alpha, expected_alpha)
    assert np.isclose(beta, expected_beta)


def test_rayleigh_coefficients_reproduce_target_damping_ratio():
    omega_1 = 12.0
    omega_2 = 35.0
    damping_ratio = 0.04

    alpha, beta = calculate_rayleigh_coefficients(
        omega_1,
        omega_2,
        damping_ratio,
    )

    zeta_1 = alpha / (2.0 * omega_1) + beta * omega_1 / 2.0
    zeta_2 = alpha / (2.0 * omega_2) + beta * omega_2 / 2.0

    assert np.isclose(zeta_1, damping_ratio)
    assert np.isclose(zeta_2, damping_ratio)


def test_rayleigh_coefficients_support_zero_damping():
    alpha, beta = calculate_rayleigh_coefficients(
        10.0,
        20.0,
        0.0,
    )

    assert alpha == 0.0
    assert beta == 0.0


@pytest.mark.parametrize(
    "omega_1,omega_2,damping_ratio",
    [
        (0.0, 20.0, 0.05),
        (10.0, 0.0, 0.05),
        (-10.0, 20.0, 0.05),
        (10.0, -20.0, 0.05),
        (10.0, 10.0, 0.05),
        (10.0, 20.0, -0.05),
        (np.nan, 20.0, 0.05),
        (10.0, np.inf, 0.05),
        (10.0, 20.0, np.nan),
        (True, 20.0, 0.05),
    ],
)
def test_rayleigh_coefficients_reject_invalid_inputs(
    omega_1,
    omega_2,
    damping_ratio,
):
    with pytest.raises(ValueError):
        calculate_rayleigh_coefficients(
            omega_1,
            omega_2,
            damping_ratio,
        )


def test_rayleigh_coefficients_from_modal_results():
    modal_results = {
        "angular_frequencies": np.array([10.0, 20.0, 30.0]),
        "natural_frequencies": np.array([
            10.0 / (2.0 * np.pi),
            20.0 / (2.0 * np.pi),
            30.0 / (2.0 * np.pi),
        ]),
    }

    alpha, beta = calculate_rayleigh_coefficients_from_modes(
        modal_results=modal_results,
        mode_1=1,
        mode_2=3,
        damping_ratio=0.05,
    )

    expected_alpha = (
        2.0 * 0.05 * 10.0 * 30.0 / 40.0
    )

    expected_beta = (
        2.0 * 0.05 / 40.0
    )

    assert np.isclose(alpha, expected_alpha)
    assert np.isclose(beta, expected_beta)


def test_rayleigh_coefficients_from_modes_rejects_same_mode():
    modal_results = {
        "angular_frequencies": np.array([10.0, 20.0]),
    }

    with pytest.raises(ValueError, match="distinct"):
        calculate_rayleigh_coefficients_from_modes(
            modal_results,
            mode_1=1,
            mode_2=1,
            damping_ratio=0.05,
        )


def test_rayleigh_coefficients_from_modes_rejects_invalid_mode():
    modal_results = {
        "angular_frequencies": np.array([10.0, 20.0]),
    }

    with pytest.raises(ValueError, match="mode_2"):
        calculate_rayleigh_coefficients_from_modes(
            modal_results,
            mode_1=1,
            mode_2=3,
            damping_ratio=0.05,
        )


def test_rayleigh_coefficients_from_modes_requires_angular_frequencies():
    modal_results = {
        "natural_frequencies": np.array([1.0, 2.0]),
    }

    with pytest.raises(ValueError, match="angular_frequencies"):
        calculate_rayleigh_coefficients_from_modes(
            modal_results,
            mode_1=1,
            mode_2=2,
            damping_ratio=0.05,
        )


def test_rayleigh_coefficients_from_modes_rejects_invalid_frequency_values():
    modal_results = {
        "angular_frequencies": np.array([10.0, np.nan]),
    }

    with pytest.raises(ValueError, match="Invalid angular frequencies"):
        calculate_rayleigh_coefficients_from_modes(
            modal_results,
            mode_1=1,
            mode_2=2,
            damping_ratio=0.05,
        )
