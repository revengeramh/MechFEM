import numpy as np
import pytest
from mechfem import uniaxial_return_mapping,solve_nonlinear_truss,NonlinearConvergenceError


def test_elastic_plastic_unload_reverse():
    E,sy,H=200000,250,10000
    a=uniaxial_return_mapping(.001,E,sy,H)
    assert a==pytest.approx((200,E,0,0))
    b=uniaxial_return_mapping(.0065,E,sy,H)
    assert b==pytest.approx((300,E*H/(E+H),.005,.005))
    c=uniaxial_return_mapping(.005,E,sy,H,plastic_strain=b[2],accumulated_plastic_strain=b[3])
    assert c==pytest.approx((0,E,.005,.005))
    d=uniaxial_return_mapping(-.00175,E,sy,H,plastic_strain=c[2],accumulated_plastic_strain=c[3])
    assert d==pytest.approx((-350,E*H/(E+H),0,.01))
    # The tangent is the derivative with the committed state fixed.
    h=1e-8
    fd=(uniaxial_return_mapping(.0065+h,E,sy,H)[0]-uniaxial_return_mapping(.0065-h,E,sy,H)[0])/(2*h)
    assert fd==pytest.approx(b[1],rel=1e-7)


def test_perfect_plastic_constitutive_limit():
    r=uniaxial_return_mapping(.02,200000,250)
    assert r==pytest.approx((250,0,.01875,.01875))


def test_plastic_bar_force_path_and_reversed_load_exact():
    args=([[0,0],[2,0]],[[0,1]],200e9,1e-4,[0,0,30000,0],[0,1,3])
    for factors in ([0,1,0,-350/300],[0,.25,.5,.75,1,.5,0,-.5,-350/300]):
        r=solve_nonlinear_truss(*args,yield_stress=250e6,hardening=10e9,load_factors=factors)
        peak=factors.index(1); unload=next(i for i in range(peak+1,len(factors)) if factors[i]==0)
        assert r['displacement_path'][peak,2]==pytest.approx(.013,abs=1e-9)
        assert r['displacement_path'][unload,2]==pytest.approx(.01,abs=1e-9)
        assert r['displacements'][2]==pytest.approx(-.0035,abs=1e-9)
        assert r['axial_forces'][0]==pytest.approx(-35000)
        assert r['reactions'][0]==pytest.approx(35000)
        assert r['plastic_strains'][0]==pytest.approx(0,abs=1e-9)
        assert r['accumulated_plastic_strains'][0]==pytest.approx(.01)
        np.testing.assert_allclose(r['axial_force_path'][:,0],30000*np.array(factors),atol=1e-3)
        assert np.all(np.diff(r['accumulated_plastic_strain_path'][:,0])>=0)


def test_perfect_plastic_force_control_cannot_go_beyond_yield():
    with pytest.raises(NonlinearConvergenceError):
        solve_nonlinear_truss([[0,0],[1,0]],[[0,1]],200e9,1e-4,[0,0,30000,0],[0,1,3],yield_stress=250e6)


@pytest.mark.parametrize('args',[(0,0,1,0),(0,1,0,0),(0,1,1,-1),(np.nan,1,1,0)])
def test_invalid_material(args):
    with pytest.raises(ValueError):uniaxial_return_mapping(*args)


def test_invalid_history_and_state():
    with pytest.raises(ValueError):uniaxial_return_mapping(0,1,1,plastic_strain=.1,accumulated_plastic_strain=.05)
    args=([[0,0],[1,0]],[[0,1]],100,1,[0,0,1,0],[0,1,3])
    for kw in ({'load_factors':[1,0]},{'load_factors':[0,np.nan]},{'hardening':1},{'yield_stress':0}):
        with pytest.raises(ValueError):solve_nonlinear_truss(*args,**kw)


def test_perfect_plastic_unload_at_first_yield():
    r=solve_nonlinear_truss([[0,0],[1,0]],[[0,1]],200e9,1e-4,[0,0,25000,0],[0,1,3],yield_stress=250e6,load_factors=[0,.5,1,0])
    assert r['displacements'][2]==pytest.approx(0,abs=1e-12)


def test_two_series_members_yield_independently_and_retain_committed_state():
    # Member one yields; member two remains elastic. Both carry the same force.
    r=solve_nonlinear_truss([[0,0],[1,0],[3,0]],[[0,1],[1,2]],200e9,1e-4,
        [0,0,0,0,30000,0],[0,1,3,5],yield_stress=[250e6,400e6],hardening=10e9,
        load_factors=[0,.5,1,.5,0])
    assert r['displacement_path'][2,4]==pytest.approx(.0095,abs=1e-9)
    assert r['displacements'][4]==pytest.approx(.005,abs=1e-9)
    np.testing.assert_allclose(r['plastic_strains'],[.005,0],atol=1e-9)
    np.testing.assert_allclose(r['axial_force_path'][2],[30000,30000],atol=1e-3)
