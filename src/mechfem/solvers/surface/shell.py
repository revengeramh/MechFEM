"""Linear flat-facet shell: Q4 membrane plus MITC4 plate bending/shear.

Each element must be planar; curvature is represented only by a mesh of
planar facets. A weak spin-consistent drilling penalty stabilizes the
otherwise nonphysical normal rotation. It is not a curved MITC shell.
"""

import numpy as np
from mechfem.solvers._linalg import checked_cholesky
from mechfem.solvers.surface.plate import (
    _shape,
    _geometry,
    _GAUSS,
    _properties,
    plate_element,
    plate_resultants,
)


def _frame(coords):
    x = np.asarray(coords, float)
    if x.shape != (4, 3) or not np.isfinite(x).all():
        raise ValueError("Shell element requires four finite spatial points.")
    p = x - x[0]
    size = np.max(np.linalg.norm(p, axis=1))
    if not np.isfinite(size) or size <= 0:
        raise ValueError("Degenerate shell geometry.")
    ex = p[1] / size
    normal = np.cross(ex, p[3] / size)
    if np.linalg.norm(ex) <= 1e-12 or np.linalg.norm(normal) <= 1e-12:
        raise ValueError("Degenerate shell axes.")
    ex /= np.linalg.norm(ex)
    normal /= np.linalg.norm(normal)
    ey = np.cross(normal, ex)
    frame = np.vstack((ex, ey, normal))
    local = p @ frame.T
    if np.max(np.abs(local[:, 2])) > 1e-8 * size:
        raise ValueError("Warped quadrilateral: shell facets must be planar.")
    c, z = _geometry(local[:, :2])
    T = np.kron(np.eye(8), frame)
    return c, z, frame, T


def _membrane(E, nu, t, drill):
    _properties(E, nu, t, 5 / 6)
    E, nu, t, drill = map(float, (E, nu, t, drill))
    if not np.isfinite(drill) or not 0 < drill <= 0.1:
        raise ValueError("Drilling penalty must be in (0,0.1].")
    C = E * t / (1 - nu**2) * np.array([[1, nu, 0], [nu, 1, 0], [0, 0, (1 - nu) / 2]])
    return C, drill * E * t / (2 * (1 + nu))


def _membrane_matrices(z, xi, eta):
    n, dn = _shape(xi, eta)
    J = dn @ z
    g = np.linalg.solve(J, dn)
    B = np.zeros((3, 24))
    B[0, 0::6] = g[0]
    B[1, 1::6] = g[1]
    B[2, 0::6] = g[1]
    B[2, 1::6] = g[0]
    # Continuum spin about local z: (dv/dx-du/dy)/2. Penalize
    # only its difference from the interpolated drilling rotation.
    bd = np.zeros(24)
    bd[5::6] = n
    bd[0::6] = 0.5 * g[1]
    bd[1::6] = -0.5 * g[0]
    return B, bd, float(np.linalg.det(J))


# [w,beta_x,beta_y] = [w,-theta_y,theta_x] in the facet frame.
_P = np.zeros((12, 24))
for _i in range(4):
    _P[3 * _i, 6 * _i + 2] = 1
    _P[3 * _i + 1, 6 * _i + 4] = -1
    _P[3 * _i + 2, 6 * _i + 3] = 1


def _element(coords, E, nu, t, pressure, drill, shear_correction):
    c, z, frame, T = _frame(coords)
    C, alpha = _membrane(E, nu, t, drill)
    kb, fb = plate_element(c, E, nu, t, pressure, shear_correction=shear_correction)
    local = _P.T @ kb @ _P
    D = np.zeros((24, 24))
    for xi in _GAUSS:
        for eta in _GAUSS:
            B, bd, det = _membrane_matrices(z, xi, eta)
            local += (B.T @ C @ B) * det
            D += alpha * np.outer(bd, bd) * det
    K = T.T @ (local + D) @ T
    F = T.T @ _P.T @ fb
    if not np.isfinite(K).all() or not np.isfinite(F).all():
        raise ValueError("Non-finite shell element response.")
    return (K + K.T) / 2, F, frame, T, c, z, D, C


def shell_element(
    coords, E, nu, thickness, pressure=0.0, *, drilling_penalty=1e-4, shear_correction=5 / 6
):
    """Return global 24x24 stiffness and consistent local-normal pressure load.

    Four spatial CCW planar nodes; global DOFs are [Ux,Uy,Uz,Rx,Ry,Rz].
    The drilling penalty multiplies Gt, not a physical rotational stiffness.
    """
    return _element(coords, E, nu, thickness, pressure, drilling_penalty, shear_correction)[:2]


def solve_shell(
    nodes,
    elements,
    E,
    nu,
    thickness,
    pressure,
    fixed_dofs,
    *,
    nodal_loads=None,
    drilling_penalty=1e-4,
    shear_correction=5 / 6,
):
    """Dense small-displacement shell mesh solve, in global coordinates.

    Pressure is a scalar or per-facet value signed along its local normal;
    nodal loads are optional global translations/rotations forces/moments.
    Each facet is strictly planar. Centroid membrane, bending and shear
    resultants are in the corresponding facet's returned axes. Report the
    fraction of elastic strain energy in the nonphysical drill penalty as
    a diagnostic; assess penalty sensitivity and mesh convergence.
    """
    x = np.asarray(nodes, float)
    e = np.asarray(elements)
    if (
        x.ndim != 2
        or x.shape[1] != 3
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
        raise ValueError("Invalid shell mesh.")
    nd = 6 * len(x)
    fixed = np.asarray(fixed_dofs)
    if fixed.ndim != 1 or (fixed.size and fixed.dtype.kind not in "iu"):
        raise ValueError("Invalid shell restraints.")
    fixed = fixed.astype(int)
    if np.any(fixed < 0) or np.any(fixed >= nd) or len(np.unique(fixed)) != len(fixed):
        raise ValueError("Invalid shell restraints.")
    p = np.asarray(pressure, float)
    if p.ndim == 0:
        p = np.full(len(e), p)
    if p.shape != (len(e),) or not np.isfinite(p).all():
        raise ValueError("Invalid shell pressures.")
    F = np.zeros(nd) if nodal_loads is None else np.asarray(nodal_loads, float)
    if F.shape not in ((nd,), (len(x), 6)) or not np.isfinite(F).all():
        raise ValueError("Invalid shell nodal loads.")
    F = F.reshape(-1).copy()
    K = np.zeros((nd, nd))
    free = np.setdiff1d(np.arange(nd), fixed)
    edof = (6 * e[:, :, None] + np.arange(6)).reshape(-1, 24)
    data = []
    for row, ix, q in zip(e, edof, p):
        ke, fe, *extra = _element(x[row], E, nu, thickness, q, drilling_penalty, shear_correction)
        K[np.ix_(ix, ix)] += ke
        F[ix] += fe
        data.append(extra)
    if not np.isfinite(K).all() or not np.isfinite(F).all():
        raise ValueError("Non-finite shell system.")
    u = np.zeros(nd)
    if len(free):
        k = K[np.ix_(free, free)]
        diag = np.diag(k)
        if np.any(diag <= 0):
            raise ValueError("Unstable shell mesh or restraints.")
        scale = np.sqrt(diag)
        ks = k / scale[:, None] / scale
        try:
            L = checked_cholesky(ks)
            if np.min(np.diag(L)) < 1e-7:
                raise np.linalg.LinAlgError("Near mechanism")
            u[free] = np.linalg.solve(ks, F[free] / scale) / scale
        except np.linalg.LinAlgError as exc:
            raise ValueError("Unstable shell mesh or restraints.") from exc
    R = K @ u - F
    if (
        not np.isfinite(u).all()
        or not np.isfinite(R).all()
        or (len(free) and np.max(np.abs(R[free])) > 1e-6 * (1 + np.max(np.abs(F))))
    ):
        raise ValueError("Shell solve failed equilibrium tolerance.")
    frames = []
    Ns = []
    Ms = []
    Qs = []
    drill_energy = 0.0
    for ix, extra in zip(edof, data):
        frame, T, c, z, D, C = extra
        v = T @ u[ix]
        B, _, _ = _membrane_matrices(z, 0, 0)
        M, Q = plate_resultants(c, _P @ v, E, nu, thickness, shear_correction=shear_correction)
        frames.append(frame)
        Ns.append(C @ B @ v)
        Ms.append(M)
        Qs.append(Q)
        drill_energy += 0.5 * float(v @ D @ v)
    energy = 0.5 * float(u @ K @ u)
    return dict(
        displacements=u.reshape(-1, 6),
        reactions=R.reshape(-1, 6),
        loads=F.reshape(-1, 6),
        element_axes=np.asarray(frames),
        membrane_forces=np.asarray(Ns),
        moments=np.asarray(Ms),
        shear_forces=np.asarray(Qs),
        drilling_energy_fraction=max(0.0, drill_energy / energy) if energy > 0 else 0.0,
    )


def cylindrical_shell(
    radius, length, ncirc, nz, E, nu, thickness, pressure, *, drilling_penalty=1e-4
):
    """Open-ended regular faceted cylinder under uniform outward pressure.

    One circular end has axial translation fixed; the other is axially free.
    Three compatible tangential restraints eliminate in-plane rigid motion.
    ncirc must be a multiple of four. No end-cap pressure or bending loads.
    Exact simple membrane solution of the polygonal model and smooth-cylinder
    thin-shell reference are both returned for comparison.
    """
    radius, length, q = map(float, (radius, length, pressure))
    if (
        not np.isfinite([radius, length, q]).all()
        or min(radius, length) <= 0
        or not isinstance(ncirc, (int, np.integer))
        or isinstance(ncirc, bool)
        or ncirc < 4
        or ncirc % 4
        or not isinstance(nz, (int, np.integer))
        or isinstance(nz, bool)
        or nz < 1
    ):
        raise ValueError("Invalid cylinder mesh parameters.")
    from mechfem.geometry.mesh import cylindrical_surface_mesh

    mesh = cylindrical_surface_mesh(radius, length, ncirc, nz)
    nodes, e = mesh.nodes.copy(), mesh.elements.copy()
    fixed = [6 * i + 2 for i in range(ncirc)] + [1, 6 * (ncirc // 2) + 1, 6 * (ncirc // 4)]
    r = solve_shell(nodes, e, E, nu, thickness, q, fixed, drilling_penalty=drilling_penalty)
    radial = np.sum(r["displacements"][:, :2] * (nodes[:, :2] / radius), axis=1)
    exact = q * radius**2 / (E * thickness)
    polygon = exact * np.cos(np.pi / ncirc)
    r.update(
        nodes=nodes,
        elements=e,
        radial_displacement=radial,
        mean_radial_displacement=float(np.mean(radial)),
        analytical_smooth=float(exact),
        analytical_faceted=float(polygon),
    )
    return r


def folded_shell(
    panel_length, width, angle_degrees, nx, ny, E, nu, thickness, pressure, *, drilling_penalty=1e-4
):
    """Two equal planar shell panels joined along a straight fold.

    Fold angle rotates the second panel about the common transverse edge.
    First end is clamped, remaining edges free; pressure per local normal.
    Intended as a small educational curved/folded-geometry model, not a
    universal shell boundary-condition generator.
    """
    a, b, angle = map(float, (panel_length, width, angle_degrees))
    if (
        not np.isfinite([a, b, angle]).all()
        or min(a, b) <= 0
        or not -150 <= angle <= 150
        or not isinstance(nx, (int, np.integer))
        or isinstance(nx, bool)
        or nx < 1
        or not isinstance(ny, (int, np.integer))
        or isinstance(ny, bool)
        or ny < 1
    ):
        raise ValueError("Invalid folded shell mesh parameters.")
    from mechfem.geometry.mesh import folded_surface_mesh

    mesh = folded_surface_mesh(a, b, angle, nx, ny)
    nodes, e = mesh.nodes.copy(), mesh.elements.copy()
    m = 2 * nx + 1
    fixed = [6 * (j * m) + k for j in range(ny + 1) for k in range(6)]
    r = solve_shell(nodes, e, E, nu, thickness, pressure, fixed, drilling_penalty=drilling_penalty)
    r.update(nodes=nodes, elements=e)
    return r
