"""Reproduce MechFEM's Bridge truss example with a variable depth (SI units)."""
from math import hypot

import numpy as np

from mechfem import calculate_truss_results, solve_truss

SPAN = 6.0
LOAD = 15_000.0  # downward magnitude, N
E = 200e9
AREA = 0.005
DEPTHS = (1.0, 1.5, 2.0)


def bridge(depth):
    """Return signed top chord force, midspan vertical movement and reactions."""
    if not np.isfinite(depth) or depth <= 0:
        raise ValueError("Depth must be positive and finite.")
    # Joints A, B, C on the lower chord, D and E on the upper chord.
    nodes = np.array([
        [0, 0], [SPAN / 2, 0], [SPAN, 0],
        [SPAN / 4, depth], [3 * SPAN / 4, depth],
    ])
    members = np.array([[0, 1], [1, 2], [0, 3], [3, 1], [1, 4], [4, 2], [3, 4]])
    loads = np.zeros(2 * len(nodes))
    loads[3] = -LOAD  # B, vertical
    # Joint A is pinned. The roller at C restrains only vertical movement.
    u, reactions = solve_truss(nodes, members, E, AREA, loads, [0, 1, 5])
    forces, _ = calculate_truss_results(nodes, members, E, AREA, u)
    return forces[-1], u[3], reactions[[1, 5]]


def by_hand(depth):
    """Use equilibrium and virtual work, independent of matrix assembly."""
    diagonal = hypot(SPAN / 4, depth)
    top = -LOAD * SPAN / (4 * depth)
    bottom = -top / 2
    web = LOAD * diagonal / (2 * depth)  # magnitude in all four diagonals
    # For a single load P, unit-load forces in its direction are N_i / P.
    sum_n2l = top**2 * SPAN / 2 + bottom**2 * SPAN + 4 * web**2 * diagonal
    return top, -sum_n2l / (E * AREA * LOAD)


def main():
    print("Depth (m)     DE (kN)     B vertical (mm)    Ay, Cy (kN)")
    for depth in DEPTHS:
        force, uy, reactions = bridge(depth)
        np.testing.assert_allclose([force, uy], by_hand(depth), rtol=1e-9, atol=0)
        np.testing.assert_allclose(reactions, [LOAD / 2] * 2, rtol=1e-9)
        print(f"{depth:9.1f}  {force/1000:10.3f}  {1000*uy:18.7f}"
              f"    {reactions[0]/1000:.2f}, {reactions[1]/1000:.2f}")


if __name__ == "__main__":
    main()
