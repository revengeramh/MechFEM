"""Compare four SI-unit models against printed Abaqus/Standard results."""
from pathlib import Path
import re
import sys

import numpy as np

from examples.bridge_depth import bridge
from mechfem.advanced import buckling_2d, solve_space


def cases():
    force, uy, reactions = bridge(2)
    tripod = solve_space(
        [[-2,-1,0], [2,-1,0], [0,2,0], [0,0,3]], [[0,3], [1,3], [2,3]],
        [[1]*3]*3 + [[0]*3], [[0]*3]*3 + [[2000,-3000,-12000]], 200e9, .005)
    beam = solve_space(
        [[0,0,0], [4,0,0]], [[0,1]], [[1]*6, [0]*6],
        [[0]*6, [2000,-3000,-12000,1000,0,0]], 200e9, .005,
        frame=(8e-5,6e-5,77e9,9e-5))
    column = buckling_2d([[0,0], [0,3]], [[0,1]], [[1,1,0], [1,0,0]],
                         [-100000], 200e9, .024, 8e-5, 16)
    return {
        "bridge": np.array([uy, force/.005, *reactions]),
        "tripod": np.r_[tripod["u"][3], tripod["reactions"][:3, 2], tripod["stress"]],
        "cantilever": np.r_[beam["u"][1], beam["reactions"][0]],
        "column": column["factors"]
    }


def reference(folder):
    """Read Abaqus .dat files or their archived, numerical-only table excerpts."""
    def rows(case, heading, count):
        text = (folder / (case + ".dat")).read_text(encoding="ascii", errors="replace")
        block = re.split(heading, text, maxsplit=1)[1]
        data = [line.split() for line in block.splitlines() if re.match(r"^\s*\d+\s+", line)]
        return np.array([[float(x) for x in row[1:]] for row in data[:count]])

    u = r"NODE FOOT-\s+U1"
    stress = r"ELEMENT\s+PT FOOT-\s+S11"
    b = rows("bridge", u, 5)
    t = rows("tripod", u, 4)
    return {
        "bridge": np.array([b[1,1], rows("bridge", stress, 7)[6,-1], b[0,3], b[2,3]]),
        "tripod": np.r_[t[3,:3], t[:3,5], rows("tripod", stress, 3)[:,-1]],
        "cantilever": np.r_[rows("cantilever", u, 1)[0],
                             rows("cantilever", r"NODE FOOT-\s+RF1", 1)[0]],
        "column": rows("column", r"MODE NO\s+EIGENVALUE", 3)[:,0]
    }


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    data = reference(Path(sys.argv[1]) if len(sys.argv) > 1 else root/"docs/abaqus/reports")
    for name, actual in cases().items():
        expected = data[name]
        np.testing.assert_allclose(actual, expected, rtol=5e-5, atol=0)
        err = 100 * np.max(np.abs(actual/expected - 1))
        print(f"{name:12s} {len(expected):2d} values, maximum relative difference {err:.7g}%")
