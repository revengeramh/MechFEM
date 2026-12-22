"""Compare the JavaScript teaching models with the independent Python solvers.

Run explicitly with Python and Node installed. Units in the UI are GPa, cm²,
cm⁴, m, kN, and kN·m; the Python API uses SI. For line loads, integrate the
cubic Hermite shape functions using Gauss quadrature to obtain equivalent
nodal forces rather than reusing the JavaScript closed-form expressions.
"""
import json
from pathlib import Path
import subprocess

import numpy as np

from mechfem import solve_frame, solve_truss

LOCKS = [(), (0, 1), (1,), (0, 1, 2), (0,)]
ROOT = Path(__file__).resolve().parents[1]


def line_load(start, end, q0, q1):
    delta = end - start
    length = np.linalg.norm(delta)
    c, s = delta / length
    points, weights = np.polynomial.legendre.leggauss(3)
    f = np.zeros(6)
    for p, w in zip(points, weights):
        t = (p + 1) / 2
        n1, n2 = 1 - 3*t*t + 2*t**3, 3*t*t - 2*t**3
        h1, h2 = length*(t - 2*t*t + t**3), length*(-t*t + t**3)
        f += -1000*(q0*(1-t) + q1*t)*w*length/2 * np.array(
            [-s*n1, c*n1, h1, -s*n2, c*n2, h2])
    return f


def compare(case):
    model = case["model"]
    rows = np.array(model["nodes"], dtype=float)
    xy = rows[:, :2]
    edges = np.array(model["edges"])
    pairs = edges[:, :2].astype(int)
    e, a, i, _ = model["section"]
    e, a, i = e*1e9, a*1e-4, i*1e-8
    truss = model["kind"] == "truss"
    dofs = 2 if truss else 3
    fixed = [dofs*j + k for j, row in enumerate(rows)
             for k in LOCKS[int(row[2])] if k < dofs]
    f = (1000*rows[:, 3:3+dofs]).ravel()
    if truss:
        u, r = solve_truss(xy, pairs, e, a, f, fixed)
    else:
        for (start, end), (_, _, q0, q1) in zip(pairs, edges):
            ids = [3*start+k for k in range(3)] + [3*end+k for k in range(3)]
            f[ids] += line_load(xy[start], xy[end], q0, q1)
        u, r = solve_frame(xy, pairs, e, a, i, dict(enumerate(f)), fixed)
    ui_u = np.array(case["u"]).reshape(-1, 3)[:, :dofs].ravel()
    ui_r = np.array(case["R"]).reshape(-1, 3)[:, :dofs].ravel()*1000
    axial = []
    for start, end in pairs:
        delta = xy[end] - xy[start]
        length = np.linalg.norm(delta)
        relative = u.reshape(-1, dofs)[end, :2] - u.reshape(-1, dofs)[start, :2]
        axial.append(e*a*np.dot(relative, delta)/length**2)
    np.testing.assert_allclose(u, ui_u, rtol=1e-7, atol=1e-10)
    np.testing.assert_allclose(r, ui_r, rtol=1e-7, atol=1e-5)
    np.testing.assert_allclose(axial, np.array(case["axial"])*1000, rtol=1e-7, atol=1e-5)
    print(f"{model['kind']}: {len(rows)} nodes, {len(pairs)} members: parity OK")


def main():
    raw = subprocess.check_output(["node", str(ROOT / "tests/solver-parity.cjs")],
                                  encoding="utf-8", cwd=ROOT, timeout=30)
    for case in json.loads(raw):
        compare(case)


if __name__ == "__main__":
    main()
