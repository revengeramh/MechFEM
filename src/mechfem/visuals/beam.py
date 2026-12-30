"""Beam visualization."""

import numpy as np
import matplotlib.pyplot as plt


def plot_beam_deformation(
    nodes, elements=None, displacements=None, scale=1.0, save_path=None, show=True
):
    """Plot Euler-Bernoulli beam deformation.

    Supports both:
        plot_beam_deformation(nodes, displacements)
        plot_beam_deformation(nodes, elements, displacements)
    """

    # Backward compatibility with the original API.
    if displacements is None:
        displacements = elements
        elements = None

    nodes = np.asarray(nodes, dtype=float)
    displacements = np.asarray(displacements, dtype=float)

    if nodes.ndim != 1 or len(nodes) < 2:
        raise ValueError("Invalid beam nodes.")

    if displacements.shape != (2 * len(nodes),):
        raise ValueError("Invalid displacement vector.")

    if not np.all(np.isfinite(nodes)) or not np.all(np.isfinite(displacements)):
        raise ValueError("Input values must be finite.")

    if not np.isfinite(scale) or scale <= 0:
        raise ValueError("Scale must be positive and finite.")

    if elements is None:
        elements = np.column_stack((np.arange(len(nodes) - 1), np.arange(1, len(nodes))))
    else:
        elements = np.asarray(elements, dtype=int)

    if elements.ndim != 2 or elements.shape[1] != 2:
        raise ValueError("Elements must have shape (n_elements, 2).")

    if len(elements) == 0:
        raise ValueError("At least one element is required.")

    if np.any(elements < 0) or np.any(elements >= len(nodes)):
        raise ValueError("Invalid element connectivity.")

    fig, ax = plt.subplots(figsize=(9, 5))

    deformed_x = []
    deformed_y = []

    previous_node = None

    for n1, n2 in elements:
        if n1 == n2:
            plt.close(fig)
            raise ValueError("Invalid zero-length element.")

        x1, x2 = nodes[n1], nodes[n2]
        L = x2 - x1

        if L <= 0:
            plt.close(fig)
            raise ValueError("Element length must be positive.")

        v1, theta1 = displacements[2 * n1 : 2 * n1 + 2]
        v2, theta2 = displacements[2 * n2 : 2 * n2 + 2]

        xi = np.linspace(0.0, 1.0, 30)

        N1 = 1 - 3 * xi**2 + 2 * xi**3
        N2 = L * (xi - 2 * xi**2 + xi**3)
        N3 = 3 * xi**2 - 2 * xi**3
        N4 = L * (-(xi**2) + xi**3)

        v = N1 * v1 + N2 * theta1 + N3 * v2 + N4 * theta2
        x = np.linspace(x1, x2, 30)

        if previous_node is not None and n1 != previous_node:
            deformed_x.append(np.nan)
            deformed_y.append(np.nan)

        start = 1 if previous_node == n1 else 0

        deformed_x.extend(x[start:])
        deformed_y.extend((scale * v)[start:])

        previous_node = n2

    ax.plot(nodes, np.zeros_like(nodes), "k--")
    ax.plot(deformed_x, deformed_y, "r-")

    ax.set_xlabel("X coordinate (m)")
    ax.set_ylabel("Deflection (m)")
    ax.set_title("MechFEM - Beam Deformation")
    ax.grid(True)
    ax.legend(["Original beam", "Deformed beam"])

    if save_path is not None:
        fig.savefig(save_path, dpi=300, bbox_inches="tight")

    if show:
        plt.show()

    return fig, ax
