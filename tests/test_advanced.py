from pathlib import Path

import numpy as np
import pytest

from examples.abaqus_comparison import cases, reference
from mechfem.advanced import buckling_2d, solve_space


def test_abaqus_standard_2023():
    reports = reference(Path(__file__).resolve().parents[1] / "docs/abaqus/reports")
    assert sum(map(len, reports.values())) == 28
    for name, result in cases().items():
        np.testing.assert_allclose(result, reports[name], rtol=5e-5, atol=0)


@pytest.mark.parametrize("base,top,k", [
    ([1,1,0], [1,0,0], 1), ([1,1,1], [0,0,0], 2), ([1,1,1], [1,0,1], .5)])
def test_euler_effective_length(base, top, k):
    result = buckling_2d([[0,0], [0,3]], [[0,1]], [base,top], [-100e3], 200e9,.024,8e-5,24)
    expected = np.pi**2 * 200e9 * 8e-5 / (3*k)**2
    assert result["factors"][0]*100e3 == pytest.approx(expected, rel=1e-5)
    assert np.linalg.norm(result["shapes"][0], axis=1).max() == pytest.approx(1)


def test_buckling_direction_and_refinement():
    def solve(load,n):
        return buckling_2d([[0,0], [3,0]], [[1,0]], [[1,1,0], [0,1,0]],
                           [load], 200e9,.024,8e-5,n)["factors"][0]
    assert solve(-1,4) > solve(-1,16)
    assert solve(-1,8) == pytest.approx(2*solve(-2,8))
    with pytest.raises(ValueError, match="compression"):
        solve(1,8)


def test_rigid_frame_vertical_reactions_and_displacement():
    result = solve_space([[0,0,0],[0,0,2]], [[0,1]], [[1]*6,[0]*6], [[0]*6,[1500,0,0,0,0,0]],
                         200e9, .005, frame=(8e-5,6e-5,77e9,9e-5))
    np.testing.assert_allclose(result["reactions"][0], [-1500,0,0,0,-3000,0], atol=1e-8)
    assert result["u"][1,0] == pytest.approx(1500*2**3/(3*200e9*6e-5))


def test_space_truss_unstable():
    with pytest.raises(ValueError, match="mechanism"):
        solve_space([[0,0,0],[1,1,1]], [[0,1]], [[1]*3,[0]*3], [[0]*3,[0,0,1]], 2e11,.005)


@pytest.mark.parametrize("members", [[[1,1]], [[0,1],[1,0]], [[0,2]], [[0,.5]]])
def test_space_invalid_geometry(members):
    with pytest.raises(ValueError, match="geometry"):
        solve_space([[0,0,0],[1,1,1]],members,[[1]*3]*2,[[0]*3]*2,2e11,.005)
