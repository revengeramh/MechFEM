
import numpy as np
import pytest

from mechfem import (
    newmark_analysis,
    harmonic_force_history,
    frequency_response_analysis,
)


def test_newmark_free_vibration_matches_analytical_solution():
    omega = 2.0 * np.pi * 2.0
    mass = 1.0
    stiffness = omega**2 * mass

    time = np.linspace(0.0, 1.0, 1001)
    forces = np.zeros((len(time), 1))

    results = newmark_analysis(
        stiffness_matrix=np.array([[stiffness]]),
        mass_matrix=np.array([[mass]]),
        force_history=forces,
        time=time,
        fixed_dofs=[],
        initial_displacement=np.array([1.0]),
        initial_velocity=np.array([0.0]),
    )

    exact_displacement = np.cos(omega * time)
    exact_velocity = -omega * np.sin(omega * time)
    exact_acceleration = -omega**2 * np.cos(omega * time)

    assert np.allclose(
        results["displacement"][:, 0],
        exact_displacement,
        atol=2e-4,
    )

    assert np.allclose(
        results["velocity"][:, 0],
        exact_velocity,
        atol=2.5e-3,
    )

    assert np.allclose(
        results["acceleration"][:, 0],
        exact_acceleration,
        atol=3e-2,
    )


def test_newmark_constant_force_matches_analytical_solution():
    mass = 2.0
    stiffness = 200.0
    force = 10.0

    omega = np.sqrt(stiffness / mass)
    time = np.linspace(0.0, 1.0, 1001)

    forces = np.full((len(time), 1), force)

    results = newmark_analysis(
        stiffness_matrix=np.array([[stiffness]]),
        mass_matrix=np.array([[mass]]),
        force_history=forces,
        time=time,
        fixed_dofs=[],
    )

    exact_displacement = (
        force / stiffness
        * (1.0 - np.cos(omega * time))
    )

    assert np.allclose(
        results["displacement"][:, 0],
        exact_displacement,
        atol=2e-4,
    )


def test_newmark_fixed_dofs_remain_zero():
    stiffness = np.diag([100.0, 25.0])
    mass = np.eye(2)

    time = np.linspace(0.0, 1.0, 101)
    forces = np.ones((len(time), 2))

    results = newmark_analysis(
        stiffness_matrix=stiffness,
        mass_matrix=mass,
        force_history=forces,
        time=time,
        fixed_dofs=[0],
    )

    assert np.all(results["displacement"][:, 0] == 0.0)
    assert np.all(results["velocity"][:, 0] == 0.0)
    assert np.all(results["acceleration"][:, 0] == 0.0)


def test_newmark_returns_finite_results():
    time = np.linspace(0.0, 1.0, 101)
    forces = np.ones((len(time), 1))

    results = newmark_analysis(
        stiffness_matrix=np.array([[100.0]]),
        mass_matrix=np.array([[1.0]]),
        force_history=forces,
        time=time,
        fixed_dofs=[],
    )

    for key in ("displacement", "velocity", "acceleration"):
        assert np.all(np.isfinite(results[key]))


def test_newmark_rejects_non_increasing_time():
    with pytest.raises(ValueError, match="strictly increasing"):
        newmark_analysis(
            stiffness_matrix=np.array([[100.0]]),
            mass_matrix=np.array([[1.0]]),
            force_history=np.zeros((3, 1)),
            time=np.array([0.0, 0.1, 0.1]),
            fixed_dofs=[],
        )


def test_harmonic_force_history_matches_analytical_solution():
    time = np.linspace(0.0, 1.0, 1001)

    amplitude = 100.0
    frequency = 5.0
    phase = np.pi / 4
    dof = 2

    forces = harmonic_force_history(
        time=time,
        n_dofs=4,
        amplitude=amplitude,
        frequency=frequency,
        dof=dof,
        phase=phase,
    )

    expected = amplitude * np.sin(
        2.0 * np.pi * frequency * time + phase
    )

    assert forces.shape == (len(time), 4)
    assert np.allclose(forces[:, dof], expected)
    assert np.all(forces[:, :dof] == 0.0)
    assert np.all(forces[:, dof + 1:] == 0.0)


def test_harmonic_force_history_has_correct_amplitude():
    time = np.linspace(0.0, 1.0, 10001)

    amplitude = 250.0

    forces = harmonic_force_history(
        time=time,
        n_dofs=2,
        amplitude=amplitude,
        frequency=2.0,
        dof=1,
    )

    assert np.isclose(
        np.max(np.abs(forces[:, 1])),
        amplitude,
        atol=1e-8,
    )


def test_harmonic_force_history_rejects_invalid_dof():
    time = np.linspace(0.0, 1.0, 101)

    with pytest.raises(ValueError, match="degree of freedom"):
        harmonic_force_history(
            time=time,
            n_dofs=2,
            amplitude=100.0,
            frequency=5.0,
            dof=2,
        )


def test_harmonic_force_history_rejects_invalid_frequency():
    time = np.linspace(0.0, 1.0, 101)

    with pytest.raises(ValueError, match="frequency"):
        harmonic_force_history(
            time=time,
            n_dofs=2,
            amplitude=100.0,
            frequency=0.0,
            dof=1,
        )


def test_frequency_response_matches_analytical_solution():
    stiffness = 100.0
    mass = 1.0
    damping = 2.0
    force = 1.0

    frequencies = np.array([0.0, 1.0, 2.0])

    results = frequency_response_analysis(
        stiffness_matrix=np.array([[stiffness]]),
        mass_matrix=np.array([[mass]]),
        damping_matrix=np.array([[damping]]),
        force_vector=np.array([force]),
        frequencies=frequencies,
        fixed_dofs=[],
    )

    omega = 2.0 * np.pi * frequencies

    expected = force / (
        stiffness
        - omega**2 * mass
        + 1j * omega * damping
    )

    assert np.allclose(
        results["displacement"][:, 0],
        expected,
    )

    assert np.allclose(
        results["amplitude"][:, 0],
        np.abs(expected),
    )

    assert np.allclose(
        results["phase"][:, 0],
        np.angle(expected),
    )

    assert np.array_equal(results["frequency"], frequencies)


def test_frequency_response_zero_frequency_matches_static_solution():
    results = frequency_response_analysis(
        stiffness_matrix=np.array([[200.0]]),
        mass_matrix=np.array([[2.0]]),
        force_vector=np.array([10.0]),
        frequencies=np.array([0.0]),
        fixed_dofs=[],
    )

    assert np.isclose(
        results["displacement"][0, 0].real,
        0.05,
    )

    assert np.isclose(
        results["displacement"][0, 0].imag,
        0.0,
    )


def test_frequency_response_fixed_dofs_remain_zero():
    results = frequency_response_analysis(
        stiffness_matrix=np.diag([100.0, 200.0]),
        mass_matrix=np.eye(2),
        force_vector=np.array([10.0, 20.0]),
        frequencies=np.array([1.0, 2.0]),
        fixed_dofs=[0],
    )

    assert np.all(results["displacement"][:, 0] == 0.0)
    assert np.all(results["amplitude"][:, 0] == 0.0)


def test_frequency_response_rejects_negative_frequency():
    with pytest.raises(ValueError, match="non-negative"):
        frequency_response_analysis(
            stiffness_matrix=np.array([[100.0]]),
            mass_matrix=np.array([[1.0]]),
            force_vector=np.array([1.0]),
            frequencies=np.array([-1.0]),
            fixed_dofs=[],
        )


def test_frequency_response_rejects_invalid_force_shape():
    with pytest.raises(ValueError, match="force_vector"):
        frequency_response_analysis(
            stiffness_matrix=np.eye(2),
            mass_matrix=np.eye(2),
            force_vector=np.array([1.0]),
            frequencies=np.array([1.0]),
            fixed_dofs=[],
        )


def test_frequency_response_rejects_all_dofs_fixed():
    with pytest.raises(ValueError, match="No free degrees"):
        frequency_response_analysis(
            stiffness_matrix=np.eye(2),
            mass_matrix=np.eye(2),
            force_vector=np.ones(2),
            frequencies=np.array([1.0]),
            fixed_dofs=[0, 1],
        )


def test_frequency_response_rejects_singular_resonance():
    natural_frequency = np.sqrt(100.0) / (2.0 * np.pi)

    with pytest.raises(ValueError, match="Unable to solve"):
        frequency_response_analysis(
            stiffness_matrix=np.array([[100.0]]),
            mass_matrix=np.array([[1.0]]),
            force_vector=np.array([1.0]),
            frequencies=np.array([natural_frequency]),
            fixed_dofs=[],
        )
