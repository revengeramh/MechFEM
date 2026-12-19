
import numpy as np
import pytest

from mechfem import newmark_analysis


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
        atol=2e-2,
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
