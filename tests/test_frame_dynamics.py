
import numpy as np
import pytest

from mechfem import (
    analyze_frame_transient,
    harmonic_force_history,
)


def create_frame_test_data():
    nodes = [
        [0.0, 0.0],
        [1.0, 0.0],
    ]

    elements = [[0, 1]]

    time = np.linspace(0.0, 0.1, 101)

    force_history = np.zeros((len(time), 6))
    force_history[:, 4] = 100.0

    return {
        "nodes": nodes,
        "elements": elements,
        "E": 200e9,
        "A": 0.01,
        "I": 8e-6,
        "density": 7850.0,
        "force_history": force_history,
        "time": time,
        "fixed_dofs": [0, 1, 2],
    }


def test_frame_transient_analysis_returns_valid_results():
    data = create_frame_test_data()

    results = analyze_frame_transient(**data)

    assert np.array_equal(results["time"], data["time"])

    assert results["displacement"].shape == (101, 6)
    assert results["velocity"].shape == (101, 6)
    assert results["acceleration"].shape == (101, 6)

    assert np.all(np.isfinite(results["displacement"]))
    assert np.all(np.isfinite(results["velocity"]))
    assert np.all(np.isfinite(results["acceleration"]))

    assert np.all(results["displacement"][:, :3] == 0.0)
    assert np.all(results["velocity"][:, :3] == 0.0)
    assert np.all(results["acceleration"][:, :3] == 0.0)

    assert np.any(results["displacement"][-1, 3:] != 0.0)


def test_frame_transient_analysis_rejects_invalid_force_shape():
    data = create_frame_test_data()
    data["force_history"] = np.zeros((101, 3))

    with pytest.raises(ValueError, match="force_history"):
        analyze_frame_transient(**data)


def test_frame_transient_analysis_with_rayleigh_damping():
    data = create_frame_test_data()

    results = analyze_frame_transient(
        **data,
        rayleigh_omega_1=10.0,
        rayleigh_omega_2=30.0,
        rayleigh_damping_ratio=0.05,
    )

    assert results["displacement"].shape == (101, 6)
    assert results["velocity"].shape == (101, 6)
    assert results["acceleration"].shape == (101, 6)

    assert np.all(np.isfinite(results["displacement"]))
    assert np.all(np.isfinite(results["velocity"]))
    assert np.all(np.isfinite(results["acceleration"]))


def test_frame_transient_analysis_rejects_partial_rayleigh_parameters():
    data = create_frame_test_data()

    with pytest.raises(
        ValueError,
        match="All Rayleigh damping parameters",
    ):
        analyze_frame_transient(
            **data,
            rayleigh_omega_1=10.0,
        )


def test_frame_transient_analysis_rejects_both_damping_methods():
    data = create_frame_test_data()

    with pytest.raises(
        ValueError,
        match="either damping_matrix or Rayleigh",
    ):
        analyze_frame_transient(
            **data,
            damping_matrix=np.eye(6),
            rayleigh_omega_1=10.0,
            rayleigh_omega_2=30.0,
            rayleigh_damping_ratio=0.05,
        )


def test_frame_transient_analysis_with_rayleigh_mode_selection():
    data = create_frame_test_data()

    results = analyze_frame_transient(
        **data,
        rayleigh_mode_1=1,
        rayleigh_mode_2=2,
        rayleigh_damping_ratio=0.05,
    )

    assert results["displacement"].shape == (101, 6)
    assert results["velocity"].shape == (101, 6)
    assert results["acceleration"].shape == (101, 6)

    assert np.all(np.isfinite(results["displacement"]))
    assert np.all(np.isfinite(results["velocity"]))
    assert np.all(np.isfinite(results["acceleration"]))


def test_frame_transient_analysis_rejects_invalid_rayleigh_mode():
    data = create_frame_test_data()

    with pytest.raises(
        ValueError,
        match="positive integers",
    ):
        analyze_frame_transient(
            **data,
            rayleigh_mode_1=0,
            rayleigh_mode_2=2,
            rayleigh_damping_ratio=0.05,
        )


def test_frame_transient_analysis_rejects_partial_mode_selection():
    data = create_frame_test_data()

    with pytest.raises(
        ValueError,
        match="Both mode numbers",
    ):
        analyze_frame_transient(
            **data,
            rayleigh_mode_1=1,
            rayleigh_damping_ratio=0.05,
        )


def test_frame_transient_analysis_rejects_mixed_rayleigh_selection():
    data = create_frame_test_data()

    with pytest.raises(
        ValueError,
        match="either Rayleigh frequencies or mode numbers",
    ):
        analyze_frame_transient(
            **data,
            rayleigh_omega_1=10.0,
            rayleigh_omega_2=30.0,
            rayleigh_mode_1=1,
            rayleigh_mode_2=2,
            rayleigh_damping_ratio=0.05,
        )


def test_frame_transient_analysis_with_harmonic_loading():
    data = create_frame_test_data()

    data["force_history"] = harmonic_force_history(
        time=data["time"],
        n_dofs=6,
        amplitude=100.0,
        frequency=5.0,
        dof=4,
    )

    results = analyze_frame_transient(**data)

    assert results["displacement"].shape == (101, 6)
    assert results["velocity"].shape == (101, 6)
    assert results["acceleration"].shape == (101, 6)

    assert np.all(np.isfinite(results["displacement"]))
    assert np.all(np.isfinite(results["velocity"]))
    assert np.all(np.isfinite(results["acceleration"]))

    assert np.all(results["displacement"][:, :3] == 0.0)

    assert np.any(
        np.abs(results["displacement"][:, 4]) > 0.0
    )
