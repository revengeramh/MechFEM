"""Standalone Abaqus/Standard linear static truss and beam INP exporter."""

import numpy as np


def _row(*values):
    return ", ".join(
        str(int(v)) if isinstance(v, (int, np.integer)) else format(float(v), ".16g")
        for v in values
    )


def write_abaqus_inp(
    nodes,
    elements,
    E,
    A,
    loads,
    fixed_dofs,
    *,
    frame=None,
    poisson=0.3,
    distributed=None,
    allow_equivalent=False,
    title="Linear static model",
):
    """Return an SI Abaqus/Standard input deck (m, N, Pa).

    2D/3D pins use T2D2/T3D2. A planar Euler–Bernoulli frame uses B23;
    set frame=I (m⁴). A spatial frame uses B33; set frame=(Iy,Iz,G,J).
    The flat DOF ordering matches MechFEM: translations, then rotations.
    Planar frame distributed actions are N/m [q0,q1], positive downward
    in the member's local transverse direction. Uniform loads are actual
    global X/Y line loads. Nonuniform varying loads require explicit
    allow_equivalent=True: consistent nodal loads preserve the linear
    nodal solution but do not preserve interior element force diagrams.
    Geometry, loads and restraints only; no nonlinear, dynamic or shell
    transfer. Five representative generated decks have been run in
    Abaqus/Standard 2023; verify other models independently.
    """
    x = np.asarray(nodes, float)
    e = np.asarray(elements)
    E, A, nu = map(float, (E, A, poisson))
    if (
        x.ndim != 2
        or x.shape[1] not in (2, 3)
        or len(x) < 2
        or not np.isfinite(x).all()
        or len(np.unique(x, axis=0)) != len(x)
        or e.ndim != 2
        or e.shape[1] != 2
        or not len(e)
        or e.dtype.kind not in "iu"
        or np.any(e < 0)
        or np.any(e >= len(x))
        or np.any(e[:, 0] == e[:, 1])
        or len(np.unique(e)) != len(x)
        or len({tuple(sorted(r)) for r in e}) != len(e)
        or not np.isfinite([E, A, nu]).all()
        or min(E, A) <= 0
        or not -1 < nu < 0.5
    ):
        raise ValueError("Invalid Abaqus export geometry or properties.")
    dim = x.shape[1]
    beam = frame is not None
    dof = (3 if dim == 2 else 6) if beam else dim
    if beam:
        if dim == 2:
            I = float(frame)
            if not np.isfinite(I) or I <= 0:
                raise ValueError("Invalid planar bending inertia.")
            # I22 and J are required general-section entries but unused in B23.
            Iy = Iz = J = I
            G = E / (2 * (1 + nu))
        else:
            prop = np.asarray(frame, float)
            if prop.shape != (4,) or not np.isfinite(prop).all() or np.any(prop <= 0):
                raise ValueError("Invalid spatial section properties.")
            Iy, Iz, G, J = prop
    F = np.asarray(loads, float)
    if F.shape not in ((len(x), dof), (len(x) * dof,)) or not np.isfinite(F).all():
        raise ValueError("Invalid Abaqus nodal loads.")
    F = F.reshape(len(x), dof).copy()
    fixed = np.asarray(fixed_dofs)
    if (
        fixed.ndim != 1
        or not fixed.size
        or fixed.dtype.kind not in "iu"
        or np.any(fixed < 0)
        or np.any(fixed >= F.size)
        or len(np.unique(fixed)) != len(fixed)
    ):
        raise ValueError("Invalid or absent Abaqus restraints.")
    if type(allow_equivalent) is not bool:
        raise ValueError("Invalid equivalent-load switch.")
    q = np.zeros((len(e), 2)) if distributed is None else np.asarray(distributed, float)
    if q.shape != (len(e), 2) or not np.isfinite(q).all() or (np.any(q) and (not beam or dim != 2)):
        raise ValueError("Distributed actions are supported only on planar frame members.")
    deltas = x[e[:, 1]] - x[e[:, 0]]
    lengths = np.linalg.norm(deltas, axis=1)
    if not np.isfinite(lengths).all() or np.any(lengths <= 0):
        raise ValueError("Zero or invalid Abaqus member length.")
    axes = deltas / lengths[:, None]
    line_loads = []
    converted = []
    for k, ((i, j), (q0, q1), L, axis) in enumerate(zip(e, q, lengths, axes), 1):
        if not q0 and not q1:
            continue
        c, s = axis
        if q0 == q1:
            if s * q0:
                line_loads.append(f"{k}, PX, {s * q0:.16g}")
            if -c * q0:
                line_loads.append(f"{k}, PY, {-c * q0:.16g}")
        else:
            if not allow_equivalent:
                raise ValueError(
                    "Varying line loads require explicit equivalent-nodal export approval."
                )
            f0 = -L * (7 * q0 + 3 * q1) / 20
            f1 = -L * (3 * q0 + 7 * q1) / 20
            F[i] += np.array([-s * f0, c * f0, -(L**2) * (3 * q0 + 2 * q1) / 60])
            F[j] += np.array([-s * f1, c * f1, L**2 * (2 * q0 + 3 * q1) / 60])
            converted.append(k)
    if not np.isfinite(F).all():
        raise ValueError("Non-finite equivalent loads.")
    # Do not allow the title to inject arbitrary keyword lines.
    clean = " ".join(str(title).split())[:100]
    kind = ("B23" if dim == 2 else "B33") if beam else ("T2D2" if dim == 2 else "T3D2")
    deck = [
        "*Heading",
        "MechFEM: " + clean,
        "** SI: m, N, Pa; Abaqus/Standard, small-displacement static only.",
    ]
    if dim == 2 and beam:
        deck.append(
            "** B23: I11 is the model bending inertia. I22/J entries are unused positive placeholders, not measured properties."
        )
    if converted:
        deck.extend(
            [
                "** WARNING: varying line loads converted to equivalent nodal forces/moments.",
                "** Nodal displacements/reactions are equivalent; interior member load/stress recovery is not.",
            ]
        )
        deck.extend("** Equivalent-nodal member: " + str(i) for i in converted)
    deck.append("*Node, nset=ALLN")
    deck.extend(_row(i, *r) for i, r in enumerate(x, 1))
    deck.append(f"*Element, type={kind}, elset=ALLE")
    deck.extend(_row(i, int(a) + 1, int(b) + 1) for i, (a, b) in enumerate(e, 1))
    if not beam:
        deck.extend(
            [
                "*Solid Section, elset=ALLE, material=ELASTIC",
                _row(A),
                "*Material, name=ELASTIC",
                "*Elastic",
                _row(E, nu),
            ]
        )
    elif dim == 2:
        deck.extend(
            [
                "*Beam General Section, section=GENERAL, elset=ALLE",
                _row(A, Iy, 0, Iz, J),
                "0, 0, -1",
                _row(E, G),
            ]
        )
    else:
        for k, axis in enumerate(axes, 1):
            ref = [0, 0, 1] if abs(axis[2]) < 0.999999 else [0, 1, 0]
            y = np.cross(ref, axis)
            y /= np.linalg.norm(y)
            deck.extend(
                [
                    f"*Elset, elset=MEMBER_{k}",
                    str(k),
                    f"*Beam General Section, section=GENERAL, elset=MEMBER_{k}",
                    _row(A, Iy, 0, Iz, J),
                    _row(*y),
                    _row(E, G),
                ]
            )
    abaqus_dofs = [1, 2, 6] if dim == 2 and beam else list(range(1, dof + 1))
    deck.append("*Boundary")
    for i in sorted(fixed):
        node, local = divmod(int(i), dof)
        d = abaqus_dofs[local]
        deck.append(_row(node + 1, d, d))
    deck.extend(["*Step, name=LINEAR_STATIC, nlgeom=NO", "*Static", "1., 1., 1.e-5, 1."])
    if np.any(F):
        deck.append("*Cload")
        for i, row in enumerate(F, 1):
            for d, v in zip(abaqus_dofs, row):
                if v:
                    deck.append(_row(i, d, v))
    if line_loads:
        deck.extend(["*Dload", *line_loads])
    deck.extend(
        [
            "*Output, field",
            "*Node Output, nset=ALLN",
            "U, RF" + (", UR, RM" if beam else ""),
            "*Element Output, elset=ALLE",
            "SF, SM" if beam else "S",
            "*End Step",
        ]
    )
    return "\n".join(deck) + "\n"
