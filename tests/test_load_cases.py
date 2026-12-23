import numpy as np
import pytest
from mechfem import assemble_frame_matrices, solve_frame, solve_load_combinations


def test_combinations_beam_analytic_and_envelope():
    E,A,I=200e9,.005,8e-6
    nodes=[[0,0],[2,0],[4,0]]
    elements=[[0,1],[1,2]]
    K,_=assemble_frame_matrices(nodes,elements,E,A,I,7850)
    fixed=[0,1,7]
    F=np.zeros((2,9))
    F[0,4]=-1000
    F[1,4]=500
    C=[[1,0],[1.2,1.6],[0,2]]
    r=solve_load_combinations(K,F,C,fixed)
    for i,force in enumerate([-1000,-400,1000]):
        assert r["displacements"][i,4]==pytest.approx(force*4**3/(48*E*I))
        np.testing.assert_allclose(r["reactions"][i,[1,7]],[-force/2]*2,atol=1e-8)
        u,R=solve_frame(nodes,elements,E,A,I,dict(enumerate(r["loads"][i])),fixed)
        np.testing.assert_allclose(u,r["displacements"][i],atol=1e-10)
    assert r["displacement_envelope"]["minimum_case"][4]==0
    assert r["displacement_envelope"]["maximum_case"][4]==2
    assert r["reaction_envelope"]["maximum_case"][1]==0


@pytest.mark.parametrize("K,F,C,fixed", [
    ([[1,2],[0,1]],[[0,1]],[[1]],[0]),
    ([[1,0],[0,0]],[[0,1]],[[1]],[0]),
    ([[1,0],[0,1]],[[1]],[[1]],[0]),
    ([[1,0],[0,1]],[[0,1]],[[1,2]],[0]),
    ([[1,0],[0,1]],[[0,1]],[[float("nan")]],[0]),
    ([[1,0],[0,1]],[[0,1]],[[1]],[.5]),
    ([[1,0],[0,1]],[[0,1]],[[1]],[0,0]),
])
def test_invalid_load_combination(K,F,C,fixed):
    with pytest.raises(ValueError):
        solve_load_combinations(K,F,C,fixed)


def test_all_constrained_loads_become_reactions():
    r=solve_load_combinations(np.eye(2),[[10,5],[-5,1]],[[2,-1]],[0,1])
    np.testing.assert_array_equal(r["displacements"],[[0,0]])
    np.testing.assert_array_equal(r["reactions"],[[-25,-9]])
