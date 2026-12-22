"""Independent dynamic benchmarks for the default average-acceleration method."""
import numpy as np
import pytest

from mechfem import modal_analysis, newmark_analysis


def free_response(k, m, time, u0, v0, c=None):
    return newmark_analysis(
        k, m, np.zeros((len(time), len(u0))), time, [],
        damping_matrix=c, initial_displacement=u0, initial_velocity=v0,
    )


def test_average_acceleration_conserves_coupled_mechanical_energy():
    k = np.array([[8., -3.], [-3., 5.]])
    m = np.array([[2., .3], [.3, 1.]])
    time = np.linspace(0, 10, 1001)
    result = free_response(k, m, time, [.7, -.2], [.4, .1])
    u, v = result["displacement"], result["velocity"]
    energy = .5 * (np.einsum("ni,ij,nj->n", u, k, u)
                   + np.einsum("ni,ij,nj->n", v, m, v))
    np.testing.assert_allclose(energy, energy[0], rtol=2e-9, atol=1e-10)


def test_average_acceleration_second_order_time_convergence():
    omega = 7.
    errors = []
    for steps in (40, 80, 160):
        time = np.linspace(0, 1, steps + 1)
        result = free_response([[omega**2]], [[1.]], time, [1.], [0.])
        errors.append(np.max(np.abs(result["displacement"][:, 0] - np.cos(omega*time))))
    ratios = np.array(errors[:-1]) / errors[1:]
    assert np.all((ratios > 3.8) & (ratios < 4.2)), errors


def test_underdamped_free_response_matches_closed_form():
    mass, omega, zeta = 2., 10., .12
    u0, v0 = .02, -.04
    w_d = omega*np.sqrt(1-zeta**2)
    time = np.linspace(0, 2, 2001)
    expected = np.exp(-zeta*omega*time)*(
        u0*np.cos(w_d*time) + (v0+zeta*omega*u0)/w_d*np.sin(w_d*time))
    result = free_response([[mass*omega**2]], [[mass]], time, [u0], [v0],
                           [[2*mass*zeta*omega]])
    np.testing.assert_allclose(result["displacement"][:, 0], expected, atol=1e-6)


def test_modal_mass_normalization_for_nondiagonal_mass():
    k = np.array([[8., -3.], [-3., 5.]])
    m = np.array([[2., .3], [.3, 1.]])
    modes = modal_analysis(k, m, [])
    phi = modes["mode_shapes"]
    np.testing.assert_allclose(phi.T @ m @ phi, np.eye(2), atol=1e-12)
    np.testing.assert_allclose(k @ phi, (m @ phi)*modes["eigenvalues"], atol=1e-12)


@pytest.mark.parametrize("time", [0.0, [[0.0], [0.1]], [[0.0, 0.1]]])
def test_newmark_rejects_nonvector_time(time):
    with pytest.raises(ValueError, match="one-dimensional"):
        newmark_analysis([[1.]], [[1.]], [[0.], [0.]], time, [])
