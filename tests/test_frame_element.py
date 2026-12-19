import numpy as np

from mechfem.frame import frame_element_stiffness


def test_frame_element_stiffness_symmetry():
    k = frame_element_stiffness(
        E=200e9,
        A=0.01,
        I=8e-6,
        x1=0.0,
        y1=0.0,
        x2=4.0,
        y2=0.0,
    )

    assert k.shape == (6, 6)
    assert np.allclose(k, k.T)


def test_frame_element_stiffness_positive_semidefinite():
    k = frame_element_stiffness(
        E=200e9,
        A=0.01,
        I=8e-6,
        x1=0.0,
        y1=0.0,
        x2=4.0,
        y2=0.0,
    )

    eigenvalues = np.linalg.eigvalsh(k)

    assert np.all(eigenvalues >= -1e-5)
