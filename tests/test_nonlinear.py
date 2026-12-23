import numpy as np
import pytest
from mechfem import corotational_truss_element,solve_nonlinear_truss,NonlinearConvergenceError


def test_exact_axial_extension_and_reaction():
    r=solve_nonlinear_truss([[0,0],[2,0]],[[0,1]],200e9,.001,[0,0,20000,0],[0,1,3],steps=4)
    assert r['displacements'][2]==pytest.approx(.0002)
    assert r['axial_forces'][0]==pytest.approx(20000)
    assert r['reactions'][0]==pytest.approx(-20000)
    assert np.max(r['residual_norms'])<1e-3
    np.testing.assert_allclose(r['displacement_path'][:,2],np.linspace(0,.0002,5),rtol=1e-8)


def test_large_rigid_rotation_zero_force_and_consistent_tangent():
    f,K,N,eps=corotational_truss_element([1,0],[0,1],1000,1)
    np.testing.assert_allclose(f,0);assert eps==0
    d=np.array([.85,.3]);f,K,*_=corotational_truss_element([1,0],d,1000,2)
    numerical=np.zeros((4,4));h=1e-6
    for j in range(4):
        v=np.eye(2)[j%2]*h*(1 if j>=2 else -1)
        numerical[:,j]=(corotational_truss_element([1,0],d+v,1000,2)[0]-corotational_truss_element([1,0],d-v,1000,2)[0])/(2*h)
    np.testing.assert_allclose(K,numerical,rtol=1e-8,atol=1e-6)
    np.testing.assert_allclose(K,K.T)


def test_two_bar_exact_nonlinear_equilibrium_and_refinement():
    # Prescribe a desired apex only in the analytical equilibrium calculation.
    x=np.array([[-1,0],[1,0],[0,.3]])
    y=.24; L=np.hypot(1,.3);l=np.hypot(1,y);EA=1e6
    load=2*EA*((l-L)/L)*y/l
    for steps in (5,20,50):
        r=solve_nonlinear_truss(x,[[0,2],[1,2]],EA,1,[0,0,0,0,0,load],[0,1,2,3],steps=steps)
        assert r['displacements'][5]==pytest.approx(y-.3,abs=1e-8)
        assert r['displacements'][4]==pytest.approx(0,abs=1e-10)
        assert r['reactions'][1]+r['reactions'][3]==pytest.approx(-load)
        np.testing.assert_allclose(r['axial_forces'],EA*(l-L)/L,rtol=1e-7)


def test_beyond_limit_point_fails_without_result():
    x=[[-1,0],[1,0],[0,.3]];L=np.hypot(1,.3); l=L**(1/3);y=np.sqrt(l*l-1)
    peak=2e6*(l-L)/L*y/l
    with pytest.raises(NonlinearConvergenceError):
        solve_nonlinear_truss(x,[[0,2],[1,2]],1e6,1,[0,0,0,0,0,peak*1.05],[0,1,2,3],steps=100)


def test_3d_rotation_and_scalar_per_member_properties():
    v=np.array([2.,3.,4.]);L=np.linalg.norm(v);force=100
    # Three-dimensional translation of one bar is constrained in y/z; use a
    # horizontal reference for the pure axial benchmark.
    r=solve_nonlinear_truss([[0,0,0],[L,0,0]],[[0,1]],[10000],[2],[0,0,0,force,0,0],[0,1,2,4,5])
    assert r['displacements'][3]==pytest.approx(force*L/20000)
    f,*_=corotational_truss_element(v,[0,0,L],10000,1);np.testing.assert_allclose(f,0,atol=1e-10)


def test_initial_mechanism_and_invalid_geometry_rejected():
    with pytest.raises(NonlinearConvergenceError):solve_nonlinear_truss([[0,0],[1,0]],[[0,1]],1,1,[0,0,0,0],[0,1])
    with pytest.raises(ValueError):solve_nonlinear_truss([[0,0],[0,0]],[[0,1]],1,1,[0,0,0,0],[0,1,3])
    with pytest.raises(ValueError):solve_nonlinear_truss([[0,0],[1,0]],[[0,1]],1,1,[0,0,0,0],[0,0,1])
