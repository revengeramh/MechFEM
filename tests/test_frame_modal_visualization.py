
import matplotlib
matplotlib.use("Agg")

import matplotlib.pyplot as plt
import numpy as np
import pytest

from mechfem import plot_frame_mode_shape


def test_frame_mode_shape_plot():
    nodes = np.array([
        [0.0, 0.0],
        [1.0, 0.0],
        [2.0, 0.0],
    ])

    elements = np.array([
        [0, 1],
        [1, 2],
    ])

    mode_shape = np.array([
        0.0, 0.0, 0.0,
        0.0, 0.1, 0.05,
        0.0, 0.2, 0.0,
    ])

    fig, ax = plot_frame_mode_shape(
        nodes,
        elements,
        mode_shape,
        scale=2.0,
        show=False,
    )

    assert fig is not None
    assert ax is not None
    assert ax.get_title() == "2D Frame Deformation"
    assert len(ax.lines) == 6

    plt.close(fig)


def test_frame_mode_shape_invalid_vector():
    nodes = np.array([
        [0.0, 0.0],
        [1.0, 0.0],
    ])

    elements = np.array([[0, 1]])
    invalid_mode_shape = np.array([0.0, 0.0, 0.0])

    with pytest.raises(ValueError):
        plot_frame_mode_shape(
            nodes,
            elements,
            invalid_mode_shape,
            show=False,
        )


def test_frame_mode_shape_invalid_scale():
    nodes = np.array([
        [0.0, 0.0],
        [1.0, 0.0],
    ])

    elements = np.array([[0, 1]])
    mode_shape = np.zeros(6)

    with pytest.raises(ValueError):
        plot_frame_mode_shape(
            nodes,
            elements,
            mode_shape,
            scale=0.0,
            show=False,
        )


def test_frame_mode_shape_invalid_points_per_element():
    nodes = np.array([
        [0.0, 0.0],
        [1.0, 0.0],
    ])

    elements = np.array([[0, 1]])
    mode_shape = np.zeros(6)

    with pytest.raises(ValueError):
        plot_frame_mode_shape(
            nodes,
            elements,
            mode_shape,
            points_per_element=1,
            show=False,
        )
