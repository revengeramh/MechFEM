
import numpy as np

from mechfem import solve_truss, analyze_truss


def main():
    # Geometry: 2D triangular truss
    nodes = np.array([
        [0.0, 0.0],
        [2.0, 0.0],
        [1.0, 1.5]
    ])

    elements = np.array([
        [0, 1],
        [0, 2],
        [1, 2]
    ])

    # Material and cross-section
    E = 200e9
    A = 0.01

    # External loads
    loads = np.zeros(2 * len(nodes))
    loads[2 * 2 + 1] = -10000.0

    # Fixed degrees of freedom
    fixed_dofs = [
        0, 1,
        3
    ]

    # Solve structural displacements and support reactions
    displacements, reactions = solve_truss(
        nodes,
        elements,
        E,
        A,
        loads,
        fixed_dofs
    )

    # Calculate element-level structural results
    results = analyze_truss(
        nodes,
        elements,
        E,
        A,
        displacements
    )

    print("\nMECHFEM - STRUCTURAL ANALYSIS")
    print("=" * 55)

    print("\nNODAL DISPLACEMENTS")

    for i in range(len(nodes)):
        ux = displacements[2 * i]
        uy = displacements[2 * i + 1]

        print(
            f"Node {i}: "
            f"Ux = {ux:.6e} m, "
            f"Uy = {uy:.6e} m"
        )

    print("\nSUPPORT REACTIONS")
    print("-" * 55)

    for dof in fixed_dofs:
        print(f"DOF {dof}: {reactions[dof]:.4f} N")

    print("\nELEMENT RESULTS")
    print("-" * 55)

    for i in range(len(elements)):
        print(f"\nElement {i + 1}: {elements[i]}")
        print(f"Length: {results['lengths'][i]:.4f} m")
        print(
            f"Axial deformation: "
            f"{results['elongations'][i]:.6e} m"
        )
        print(
            f"Axial strain: "
            f"{results['strains'][i]:.6e}"
        )
        print(
            f"Axial stress: "
            f"{results['stresses'][i] / 1e6:.4f} MPa"
        )
        print(
            f"Axial force: "
            f"{results['axial_forces'][i] / 1e3:.4f} kN"
        )
        print(
            f"Strain energy: "
            f"{results['strain_energies'][i]:.6f} J"
        )

    total_energy = np.sum(results["strain_energies"])

    print("\n" + "=" * 55)
    print(f"Total strain energy: {total_energy:.6f} J")
    print("Analysis completed successfully.")


if __name__ == "__main__":
    main()
