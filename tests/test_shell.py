import numpy as np
import pytest
from mechfem import shell_element,solve_shell,cylindrical_shell,folded_shell,rectangular_plate


def test_shell_six_rigid_modes_and_rotated_invariance():
    x=np.array([[0,0,0],[2,0,0],[1.8,1.2,0],[-.1,1,0]])
    K,F=shell_element(x,2e9,.3,.05,1000)
    eig=np.linalg.eigvalsh(K);assert sum(eig>eig[-1]*1e-10)==18
    for j in range(3):
        axis=np.eye(3)[j]; translation=np.column_stack([np.tile(axis,(4,1)),np.zeros((4,3))]).ravel()
        rotation=np.column_stack([np.cross(axis,x),np.tile(axis,(4,1))]).ravel()
        assert np.linalg.norm(K@translation)<1e-6
        assert np.linalg.norm(K@rotation)<1e-6
    theta=.6;R=np.array([[1,0,0],[0,np.cos(theta),-np.sin(theta)],[0,np.sin(theta),np.cos(theta)]])
    K2,F2=shell_element(x@R.T+[2,-3,5],2e9,.3,.05,1000);T=np.kron(np.eye(8),R)
    np.testing.assert_allclose(K2,T@K@T.T,atol=1e-6,rtol=1e-11)
    np.testing.assert_allclose(F2,T@F,atol=1e-9)


def test_flat_shell_reduces_to_plate_with_membrane_restraints():
    p=rectangular_plate(1,1,4,4,2e11,.3,.01,1000,boundary='clamped')
    x=np.c_[p['nodes'],np.zeros(len(p['nodes']))];fixed=[]
    for i,(a,b,_) in enumerate(x):
        fixed.extend(6*i+j for j in (0,1,5))
        if a in (0,1) or b in (0,1):fixed.extend(6*i+j for j in (2,3,4))
    r=solve_shell(x,p['elements'],2e11,.3,.01,1000,fixed)
    np.testing.assert_allclose(r['displacements'][:,2],p['displacements'][:,0],rtol=1e-10,atol=1e-12)
    np.testing.assert_allclose(r['moments'],p['moments'],rtol=1e-9,atol=1e-9)
    np.testing.assert_allclose(r['membrane_forces'],0,atol=1e-9)


def test_folded_two_panel_constant_membrane_patch_and_drill_sensitivity():
    a,b=1.,2.;theta=np.pi/3;x=np.array([[0,0,0],[a,0,0],[a+a*np.cos(theta),0,a*np.sin(theta)],[0,b,0],[a,b,0],[a+a*np.cos(theta),b,a*np.sin(theta)]])
    e=[[0,1,4,3],[1,2,5,4]];E,t,strain=2e9,.01,1e-4;traction=E*t*strain
    f=np.zeros((6,6));f[3:,1]=traction*a*np.array([.5,1,.5])
    for drill in (1e-6,1e-4,1e-2):
        r=solve_shell(x,e,E,0.,t,0,np.arange(18),nodal_loads=f,drilling_penalty=drill)
        np.testing.assert_allclose(r['displacements'][3:,1],strain*b,atol=1e-10)
        np.testing.assert_allclose(r['membrane_forces'],[[0,traction,0],[0,traction,0]],atol=1e-6)
        np.testing.assert_allclose(r['moments'],0,atol=1e-6)
        assert r['drilling_energy_fraction']<1e-10
        assert r['reactions'][:,1].sum()==pytest.approx(-2*traction*a)


def test_cylinder_exact_faceted_membrane_and_continuum_convergence():
    R,L,E,t,nu,q=1.,2.,2e11,.01,.3,1000.;errors=[]
    for n in (8,16,32):
        r=cylindrical_shell(R,L,n,2,E,nu,t,q)
        exact=q*R**2/(E*t)*np.cos(np.pi/n)
        np.testing.assert_allclose(r['radial_displacement'],exact,rtol=1e-8,atol=1e-13)
        np.testing.assert_allclose(r['displacements'][:,2],-nu*exact/R*r['nodes'][:,2],rtol=1e-8,atol=1e-13)
        np.testing.assert_allclose(r['membrane_forces'][:,0],q*R*np.cos(np.pi/n),rtol=1e-8)
        errors.append(abs(r['mean_radial_displacement']/r['analytical_smooth']-1))
        assert r['drilling_energy_fraction']<1e-10
    assert errors[0]>errors[1]>errors[2] and errors[2]<.005


def test_folded_cantilever_pressure_reactions():
    r=folded_shell(1,1,45,2,2,2e11,.3,.03,100)
    assert len(r['elements'])==8 and np.max(np.abs(r['displacements']))>0
    np.testing.assert_allclose(np.sum(r['reactions'][:,:3],axis=0),-np.sum(r['loads'][:,:3],axis=0),atol=1e-7)
    # Global moment equilibrium about the origin includes nodal couples.
    total=r['loads']+r['reactions'];np.testing.assert_allclose(np.sum(np.cross(r['nodes'],total[:,:3])+total[:,3:],axis=0),0,atol=1e-7)


def test_shell_invalid_geometry_and_supports():
    x=[[0,0,0],[1,0,0],[1,1,.01],[0,1,0]]
    with pytest.raises(ValueError,match='Warped'):shell_element(x,1e6,.3,.1)
    x[2][2]=0
    with pytest.raises(ValueError):solve_shell(x,[[0,1,2,3]],1e6,.3,.1,10,[])
    with pytest.raises(ValueError):shell_element(x,1e6,.3,.1,drilling_penalty=0)
    with pytest.raises(ValueError):cylindrical_shell(1,1,7,2,1e6,.3,.1,10)
