"""Linear isotropic Mindlin-Reissner plates using MITC4 shear interpolation."""

import numpy as np
from mechfem.solvers._linalg import checked_cholesky

_GAUSS = (-1 / np.sqrt(3), 1 / np.sqrt(3))


def _shape(xi, eta):
    # Counterclockwise nodes: (-1,-1), (1,-1), (1,1), (-1,1).
    n = 0.25 * np.array(
        [(1 - xi) * (1 - eta), (1 + xi) * (1 - eta), (1 + xi) * (1 + eta), (1 - xi) * (1 + eta)]
    )
    dn = 0.25 * np.array(
        [[-(1 - eta), 1 - eta, 1 + eta, -(1 + eta)], [-(1 - xi), -(1 + xi), 1 + xi, 1 - xi]]
    )
    return n, dn


def _properties(E, nu, t, kappa):
    E, nu, t, kappa = map(float, (E, nu, t, kappa))
    if (
        not np.isfinite([E, nu, t, kappa]).all()
        or E <= 0
        or t <= 0
        or not -1 < nu < 0.5
        or kappa <= 0
    ):
        raise ValueError("Invalid plate properties.")
    D = E * t**3 / (12 * (1 - nu**2))
    S = kappa * E * t / (2 * (1 + nu))
    Db = D * np.array([[1, nu, 0], [nu, 1, 0], [0, 0, (1 - nu) / 2]])
    Ds = S * np.eye(2)
    if not np.isfinite(Db).all() or not np.isfinite(Ds).all() or D <= 0 or S <= 0:
        raise ValueError("Invalid plate stiffness scale.")
    return Db, Ds


def _geometry(coords):
    c = np.asarray(coords, float)
    if c.shape != (4, 2) or not np.isfinite(c).all():
        raise ValueError("Plate element requires four finite planar points.")
    z = c - c[0]
    scale = np.max(np.abs(z))
    if not np.isfinite(scale) or scale <= 0:
        raise ValueError("Degenerate plate geometry.")
    # For a bilinear map the Jacobian determinant is affine in parent
    # coordinates; strict positivity at the corners ensures valid orientation.
    for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        _, dn = _shape(i, j)
        if np.linalg.det(dn @ (z / scale)) <= 1e-12:
            raise ValueError("Invalid, inverted or degenerate quadrilateral.")
    return c, z


def _covariant_shear(z, xi, eta, axis):
    n, dn = _shape(xi, eta)
    J = dn @ z
    row = np.zeros(12)
    row[0::3] = dn[axis]
    row[1::3] = -J[axis, 0] * n
    row[2::3] = -J[axis, 1] * n
    return row


def _matrices(z, xi, eta):
    n, dn = _shape(xi, eta)
    J = dn @ z
    grad = np.linalg.solve(J, dn)
    B = np.zeros((3, 12))
    B[0, 1::3] = grad[0]
    B[1, 2::3] = grad[1]
    B[2, 1::3] = grad[1]
    B[2, 2::3] = grad[0]
    # Tying points sample the two covariant shear components at the edge
    # midpoints, then interpolate each across the parent's opposing edges.
    sx = 0.5 * (
        (1 - eta) * _covariant_shear(z, 0, -1, 0) + (1 + eta) * _covariant_shear(z, 0, 1, 0)
    )
    sy = 0.5 * ((1 - xi) * _covariant_shear(z, -1, 0, 1) + (1 + xi) * _covariant_shear(z, 1, 0, 1))
    Bs = np.linalg.solve(J, np.vstack((sx, sy)))
    return n, B, Bs, float(np.linalg.det(J))


def plate_element(coords, E, nu, thickness, pressure=0.0, *, shear_correction=5 / 6):
    """Return 12x12 MITC4 stiffness and consistent transverse load vector.

    Four CCW nodes; DOFs at each node are w, beta_x, beta_y. beta denotes
    slopes of the normal director, so shear is grad(w)-beta. Positive
    pressure acts in the positive w direction. Pressure may be a scalar
    or a callable q(x,y). Bending and tied shear use 2x2 Gauss integration.
    """
    c, z = _geometry(coords)
    Db, Ds = _properties(E, nu, thickness, shear_correction)
    K = np.zeros((12, 12))
    f = np.zeros(12)
    for xi in _GAUSS:
        for eta in _GAUSS:
            n, B, Bs, det = _matrices(z, xi, eta)
            q = float(pressure(*(n @ c)) if callable(pressure) else pressure)
            if not np.isfinite(q):
                raise ValueError("Invalid plate pressure.")
            K += (B.T @ Db @ B + Bs.T @ Ds @ Bs) * det
            f[0::3] += q * n * det
    K = (K + K.T) / 2
    if not np.isfinite(K).all() or not np.isfinite(f).all():
        raise ValueError("Non-finite plate element response.")
    return K, f


def plate_resultants(
    coords, displacement, E, nu, thickness, *, xi=0.0, eta=0.0, shear_correction=5 / 6
):
    """Return signed bending resultants [Mx, My, Mxy] and shear [Qx,Qy].

    Moments follow Db times the director curvature, not an independently
    recovered stress tensor. Shear is the assumed MITC strain. Both are per
    unit length and evaluated at the specified parent coordinates.
    """
    _, z = _geometry(coords)
    Db, Ds = _properties(E, nu, thickness, shear_correction)
    u = np.asarray(displacement, float)
    if (
        u.shape not in ((12,), (4, 3))
        or not np.isfinite(u).all()
        or not (-1 <= xi <= 1 and -1 <= eta <= 1)
    ):
        raise ValueError("Invalid plate evaluation state.")
    _, B, Bs, _ = _matrices(z, xi, eta)
    return Db @ B @ u.reshape(-1), Ds @ Bs @ u.reshape(-1)


def solve_plate(nodes, elements, E, nu, thickness, pressure, fixed_dofs, *, shear_correction=5 / 6):
    """Solve a planar MITC4 mesh with zero prescribed DOFs and transverse pressure.

    Dense assembly; suitable for small meshes. Each node has three DOFs in
    the order [w,beta_x,beta_y]. Return reactions, nodal and centroid outputs.
    All data use consistent units. Linear elasticity, small displacements and
    rotations; no membrane, in-plane load, dynamics, yielding or shell geometry.
    """
    x = np.asarray(nodes, float)
    e = np.asarray(elements)
    if (
        x.ndim != 2
        or x.shape[1] != 2
        or len(x) < 4
        or not np.isfinite(x).all()
        or e.ndim != 2
        or e.shape[1] != 4
        or not len(e)
        or e.dtype.kind not in "iu"
        or np.any(e < 0)
        or np.any(e >= len(x))
        or any(len(set(row)) != 4 for row in e)
        or len(np.unique(e)) != len(x)
        or len({tuple(sorted(row)) for row in e}) != len(e)
    ):
        raise ValueError("Invalid plate mesh.")
    nd = 3 * len(x)
    fixed = np.asarray(fixed_dofs)
    if fixed.ndim != 1 or (fixed.size and fixed.dtype.kind not in "iu"):
        raise ValueError("Invalid plate restraints.")
    fixed = fixed.astype(int)
    if np.any(fixed < 0) or np.any(fixed >= nd) or len(np.unique(fixed)) != len(fixed):
        raise ValueError("Invalid plate restraints.")
    free = np.setdiff1d(np.arange(nd), fixed)
    K = np.zeros((nd, nd))
    F = np.zeros(nd)
    edof = (3 * e[:, :, None] + np.arange(3)).reshape(-1, 12)
    for row, ix in zip(e, edof):
        ke, fe = plate_element(
            x[row], E, nu, thickness, pressure, shear_correction=shear_correction
        )
        K[np.ix_(ix, ix)] += ke
        F[ix] += fe
    if not np.isfinite(K).all() or not np.isfinite(F).all():
        raise ValueError("Non-finite plate system.")
    u = np.zeros(nd)
    if len(free):
        k = K[np.ix_(free, free)]
        diag = np.diag(k)
        if np.any(diag <= 0):
            raise ValueError("Unstable plate mesh or restraints.")
        scale = np.sqrt(diag)
        ks = k / scale[:, None] / scale
        try:
            c = checked_cholesky(ks)
            if np.min(np.diag(c)) < 1e-7:
                raise np.linalg.LinAlgError("Near mechanism")
            u[free] = np.linalg.solve(ks, F[free] / scale) / scale
        except np.linalg.LinAlgError as exc:
            raise ValueError("Unstable plate mesh or restraints.") from exc
    R = K @ u - F
    if (
        not np.isfinite(u).all()
        or not np.isfinite(R).all()
        or (len(free) and np.max(np.abs(R[free])) > 1e-6 * (1 + np.max(np.abs(F))))
    ):
        raise ValueError("Plate solve failed equilibrium tolerance.")
    result = [
        plate_resultants(x[row], u[ix], E, nu, thickness, shear_correction=shear_correction)
        for row, ix in zip(e, edof)
    ]
    moments, shear = map(np.asarray, zip(*result))
    return dict(
        displacements=u.reshape(-1, 3),
        reactions=R.reshape(-1, 3),
        loads=F.reshape(-1, 3),
        moments=moments,
        shear_forces=shear,
    )


def rectangular_plate(
    a,
    b,
    nx,
    ny,
    E,
    nu,
    thickness,
    pressure,
    *,
    boundary="simply_supported",
    loading="uniform",
    shear_correction=5 / 6,
):
    """Structured rectangular plate convenience solver; nx,ny elements.

    Boundary is hard simply supported (w=0 and tangential beta=0 on edges)
    or fully clamped. Uniform or fundamental sine pressure. The sine case
    with simply supported edges has an exact Mindlin analytical center value.
    Return FE center displacement (bilinear interpolation if needed), plus mesh.
    """
    a, b, q = map(float, (a, b, pressure))
    if (
        not np.isfinite([a, b, q]).all()
        or min(a, b) <= 0
        or not isinstance(nx, (int, np.integer))
        or isinstance(nx, bool)
        or not isinstance(ny, (int, np.integer))
        or isinstance(ny, bool)
        or min(nx, ny) < 2
        or boundary not in ("simply_supported", "clamped")
        or loading not in ("uniform", "sine")
    ):
        raise ValueError("Invalid rectangular plate parameters.")
    from mechfem.geometry.mesh import rectangular_mesh

    mesh = rectangular_mesh(a, b, nx, ny)
    nodes, edges = mesh.nodes.copy(), mesh.elements.copy()
    fixed = []
    for j in range(ny + 1):
        for i in range(nx + 1):
            k = 3 * (j * (nx + 1) + i)
            vx = i in (0, nx)
            hy = j in (0, ny)
            if vx or hy:
                fixed.append(k)
                if boundary == "clamped" or hy:
                    fixed.append(k + 1)
                if boundary == "clamped" or vx:
                    fixed.append(k + 2)
    load = (
        q
        if loading == "uniform"
        else lambda x, y: q * np.sin(np.pi * x / a) * np.sin(np.pi * y / b)
    )
    result = solve_plate(
        nodes, edges, E, nu, thickness, load, fixed, shear_correction=shear_correction
    )
    u = result["displacements"][:, 0].reshape(ny + 1, nx + 1)
    i, j = nx // 2, ny // 2
    fx, fy = nx / 2 - i, ny / 2 - j
    center = (1 - fy) * ((1 - fx) * u[j, i] + fx * u[j, i + 1]) + fy * (
        (1 - fx) * u[j + 1, i] + fx * u[j + 1, i + 1]
    )
    result.update(nodes=nodes, elements=edges, center_displacement=float(center))
    if boundary == "simply_supported" and loading == "sine":
        Db, Ds = _properties(E, nu, thickness, shear_correction)
        k2 = (np.pi / a) ** 2 + (np.pi / b) ** 2
        result["analytical_center"] = float(q / (Db[0, 0] * k2 * k2) + q / (Ds[0, 0] * k2))
    return result
