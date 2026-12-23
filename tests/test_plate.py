import numpy as np
import pytest
from mechfem import plate_element,plate_resultants,rectangular_plate,solve_plate


def test_rigid_modes_and_constant_shear_on_distorted_quad():
    x=np.array([[0,0],[2,0],[1.8,1.2],[-.1,1.]])
    E,nu,t=2e9,.25,.1
    K,F=plate_element(x,E,nu,t,3)
    np.testing.assert_allclose(K,K.T)
    eigen=np.linalg.eigvalsh(K); assert sum(eigen>1e-10*eigen[-1])==9
    for a,b,c in [(1,0,0),(0,1,0),(0,0,1)]:
        u=np.column_stack([a+b*x[:,0]+c*x[:,1],np.full(4,b),np.full(4,c)]).ravel()
        assert np.linalg.norm(K@u)<1e-6
    u=np.column_stack([.02*x[:,0]-.03*x[:,1],np.zeros(4),np.zeros(4)])
    for xi,eta in [(-.5,.5),(0,0),(.5,-.5)]:
        M,Q=plate_resultants(x,u,E,nu,t,xi=xi,eta=eta)
        np.testing.assert_allclose(M,0,atol=1e-10)
        np.testing.assert_allclose(Q,5/6*E*t/(2*(1+nu))*np.array([.02,-.03]))
    area=.5*abs(x[:,0]@np.roll(x[:,1],-1)-x[:,1]@np.roll(x[:,0],-1))
    assert F.sum()==pytest.approx(3*area)


def test_constant_curvature_patch_and_energy():
    x=np.array([[0,0],[2,0],[2,1],[0,1.]])
    E,nu,t=3e9,.2,.03;kx,ky=.01,-.02
    D=E*t**3/(12*(1-nu**2)); expected=D*np.array([kx+nu*ky,ky+nu*kx,0])
    u=np.column_stack([.5*kx*x[:,0]**2+.5*ky*x[:,1]**2,kx*x[:,0],ky*x[:,1]])
    K,_=plate_element(x,E,nu,t)
    for xi,eta in [(-.7,.4),(0,0),(.5,-.5)]:
        M,Q=plate_resultants(x,u,E,nu,t,xi=xi,eta=eta)
        np.testing.assert_allclose(M,expected,atol=1e-9)
        np.testing.assert_allclose(Q,0,atol=1e-8)
    assert .5*u.ravel()@K@u.ravel()==pytest.approx(.5*2*np.dot([kx,ky,0],expected))


@pytest.mark.parametrize('t',[.1,.01,.001])
def test_mindlin_sine_analytical_convergence_thin_and_thick(t):
    # Use small pressure to retain validity of small-deflection theory.
    E,nu,q=2e11,.3,.01;D=E*t**3/(12*(1-nu**2));S=5/6*E*t/(2*(1+nu));k2=2*np.pi**2
    analytic=q/(D*k2**2)+q/(S*k2)
    errors=[]
    for n in (4,8,16):
        r=rectangular_plate(1,1,n,n,E,nu,t,q,loading='sine')
        assert r['analytical_center']==pytest.approx(analytic)
        errors.append(abs(r['center_displacement']/analytic-1))
        assert np.sum(r['reactions'][:,0])==pytest.approx(-np.sum(r['loads'][:,0]),abs=1e-8)
    assert errors[0]>errors[1]>errors[2] and errors[2]<.003
    assert r['loads'][:,0].sum()==pytest.approx(4*q/np.pi**2,rel=1e-5)
    # Four center-adjacent centroids approximate the exact midspan moments.
    M=np.mean(r['moments'][[7*16+7,7*16+8,8*16+7,8*16+8]],axis=0)
    exact=-q*(1+nu)/(4*np.pi**2)
    np.testing.assert_allclose(M[:2],exact,rtol=.025)
    assert M[2]==pytest.approx(0,abs=1e-9)


def test_clamped_uniform_plate_symmetry_and_force():
    r=rectangular_plate(2,1,6,4,2e11,.25,.03,1000,boundary='clamped')
    assert r['center_displacement']>0
    np.testing.assert_allclose(r['displacements'][:,0].reshape(5,7),r['displacements'][:,0].reshape(5,7)[:,::-1],atol=1e-10)
    assert r['loads'][:,0].sum()==pytest.approx(2000)
    assert r['reactions'][:,0].sum()==pytest.approx(-2000)
    assert 'analytical_center' not in r


def test_invalid_plate_mesh_or_geometry():
    x=[[0,0],[1,0],[1,1],[0,1]]
    for y in [x[::-1],[[0,0],[1,0],[0,1],[1,1]],[[0,0],[1,0],[1,0],[0,1]]]:
        with pytest.raises(ValueError):plate_element(y,1e6,.2,.1)
    with pytest.raises(ValueError):plate_element(x,1e6,.5,.1)
    with pytest.raises(ValueError):solve_plate(x,[[0,1,2,3]],1e6,.2,.1,10,[])
    with pytest.raises(ValueError):solve_plate(x,[[0,1,2,3],[0,1,2,3]],1e6,.2,.1,10,[])
    with pytest.raises(ValueError):rectangular_plate(1,1,True,4,1e6,.2,.1,10)
