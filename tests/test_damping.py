import numpy as np
import pytest

from mechfem.damping import rayleigh_damping
from mechfem.damping import calculate_rayleigh_coefficients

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
