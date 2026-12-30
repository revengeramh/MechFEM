"""Truss visualization."""

import numpy as np
import matplotlib.pyplot as plt


def plot_truss_axial_forces(nodes, elements, axial_forces, save_path=None, show=True):
    """Plot axial force distribution in a 2D truss."""

    nodes = np.asarray(nodes, dtype=float)
    elements = np.asarray(elements, dtype=int)
    axial_forces = np.asarray(axial_forces, dtype=float)

    if nodes.ndim != 2 or nodes.shape[1] != 2:
        raise ValueError("Nodes must have shape (n_nodes, 2).")

    if elements.ndim != 2 or elements.shape[1] != 2:
        raise ValueError("Elements must have shape (n_elements, 2).")

    if axial_forces.shape != (len(elements),):
        raise ValueError("Invalid axial force vector.")

    if not np.all(np.isfinite(nodes)) or not np.all(np.isfinite(axial_forces)):
        raise ValueError("Input values must be finite.")

    if np.any(elements < 0) or np.any(elements >= len(nodes)):
        raise ValueError("Invalid element connectivity.")

    fig, ax = plt.subplots(figsize=(9, 6))

    for i, (n1, n2) in enumerate(elements):
        if n1 == n2:
            plt.close(fig)
            raise ValueError("Invalid zero-length element.")

        x = nodes[[n1, n2], 0]
        y = nodes[[n1, n2], 1]

        ax.plot(x, y, "o-", linewidth=3)

        ax.text(np.mean(x), np.mean(y), f"{axial_forces[i]:.2f} N", fontsize=9)

    ax.set_xlabel("X coordinate (m)")
    ax.set_ylabel("Y coordinate (m)")
    ax.set_title("MechFEM - Truss Axial Forces")
    ax.axis("equal")
    ax.grid(True)

    if save_path is not None:
        fig.savefig(save_path, dpi=300, bbox_inches="tight")

    if show:
        plt.show()

    return fig, ax


def plot_truss_stresses(nodes, elements, axial_stresses, save_path=None, show=True):
    """Plot axial stress distribution in a 2D truss."""

    nodes = np.asarray(nodes, dtype=float)
    elements = np.asarray(elements, dtype=int)
    axial_stresses = np.asarray(axial_stresses, dtype=float)

    if nodes.ndim != 2 or nodes.shape[1] != 2:
        raise ValueError("Nodes must have shape (n_nodes, 2).")

    if elements.ndim != 2 or elements.shape[1] != 2:
        raise ValueError("Elements must have shape (n_elements, 2).")

    if axial_stresses.shape != (len(elements),):
        raise ValueError("Invalid stress vector.")

    if not np.all(np.isfinite(nodes)) or not np.all(np.isfinite(axial_stresses)):
        raise ValueError("Input values must be finite.")

    if np.any(elements < 0) or np.any(elements >= len(nodes)):
        raise ValueError("Invalid element connectivity.")

    fig, ax = plt.subplots(figsize=(9, 6))

    for i, (n1, n2) in enumerate(elements):
        if n1 == n2:
            plt.close(fig)
            raise ValueError("Invalid zero-length element.")

        x = nodes[[n1, n2], 0]
        y = nodes[[n1, n2], 1]

        ax.plot(x, y, "o-", linewidth=3)

        ax.text(np.mean(x), np.mean(y), f"{axial_stresses[i] / 1e6:.2f} MPa", fontsize=9)

    ax.set_xlabel("X coordinate (m)")
    ax.set_ylabel("Y coordinate (m)")
    ax.set_title("MechFEM - Truss Axial Stresses")
    ax.axis("equal")
    ax.grid(True)

    if save_path is not None:
        fig.savefig(save_path, dpi=300, bbox_inches="tight")

    if show:
        plt.show()

    return fig, ax
