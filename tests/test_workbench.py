import numpy as np
import pytest

from mechfem.workbench import analyze, example, curves


@pytest.mark.parametrize("kind", ["Beam", "Frame", "Truss"])
def test_equilibrium_and_modes(kind):
    model = example(kind)
    result = analyze(model)
    rows = np.array(model["nodes"])
    total = result["reactions"] + rows[:,2:5]
    np.testing.assert_allclose(total[:,:2].sum(axis=0), 0, atol=1e-6)
    moment = rows[:,0]*total[:,1] - rows[:,1]*total[:,0] + total[:,2]
    assert abs(moment.sum()) < 1e-6
    assert np.all(result["hz"] > 0)
    assert np.all(result["modes"][:,rows[:,5:].astype(bool)] == 0)


def test_cantilever_tip_and_stress():
    model = example("Beam")
    result = analyze(model)
    E, _, I, _, c = model["properties"]
    assert result["u"][-1,1] == pytest.approx(-1000*4**3/(3*E*I))
    assert result["stress"][0,1] == pytest.approx(4000*c/I)
    assert result["stress"][0,0] == pytest.approx(-4000*c/I)


def test_truss_signs():
    result = analyze(example("Truss"))
    assert result["stress"][0,0] > 0
    assert result["stress"][1,1] < 0
    np.testing.assert_allclose(result["reactions"][:2,1],5000)


def test_rotated_frame_rigid_motion():
    xy = np.array([[0.,0.],[3.,4.]])
    u = np.array([[0.,0.,.01],[-.04,.03,.01]])
    _, drift, stress = curves(xy,[(0,1)],u,2e11,.05,"Frame")
    np.testing.assert_allclose(drift[0,-1],u[1,:2])
    np.testing.assert_allclose(stress,0,atol=1e-6)


@pytest.mark.parametrize("edge", [[1,0],[0,0],[0,9],[.5,1]])
def test_bad_connectivity(edge):
    model = example("Truss")
    model["members"].append(edge)
    with pytest.raises(ValueError):
        analyze(model)
