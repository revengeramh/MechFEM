import numpy as np
import pytest

from mechfem import analyze_space_modal, assemble_space_matrices

E, A, RHO, G = 210e9, .004, 7850., 80e9
IY, IZ, J = 1.5e-6, 3e-6, 2e-6
FRAME = (IY, IZ, G, J)


def line(n, direction=(1., 0., 0.), length=2.):
    return np.linspace(0, length, n+1)[:, None] * np.asarray(direction), [(i,i+1) for i in range(n)]


@pytest.mark.parametrize("direction", [(1., 0., 0.), (0., 0., 1.), (1/3, 2/3, 2/3)])
def test_consistent_mass_and_rigid_translation(direction):
    points, edges = line(3, direction)
    for frame, d in ((None, 3), (FRAME, 6)):
        K, M = assemble_space_matrices(points, edges, E, A, RHO, frame=frame)
        np.testing.assert_array_equal(M, M.T)
        assert np.linalg.eigvalsh(M).min() > 0
        for axis in range(3):
            u = np.zeros((len(points), d))
            u[:, axis] = 1
            q = u.ravel()
            assert q @ M @ q == pytest.approx(RHO*A*2)
            assert np.linalg.norm(K@q) < 1e-5


def test_single_truss_axial_frequency():
    p, e = line(1)
    r = analyze_space_modal(p, e, [[1]*3, [0,1,1]], E, A, RHO)
    assert r["angular_frequencies"][0] == pytest.approx(np.sqrt(3*E/RHO)/2)


def test_axial_and_torsional_cantilever_convergence():
    exact_axial = np.pi/4*np.sqrt(E/RHO)
    exact_torsion = np.pi/4*np.sqrt(G*J/(RHO*(IY+IZ)))
    errors = []
    for n in (4, 8, 16):
        p,e = line(n)
        row=[]
        for dof, expected in ((0, exact_axial),(3, exact_torsion)):
            fixed = np.ones((n+1, 6), int)
            fixed[1:,dof] = 0
            r = analyze_space_modal(p,e,fixed,E,A,RHO,frame=FRAME,num_modes=1)
            row.append(abs(r["angular_frequencies"][0]/expected-1))
        errors.append(row)
    assert np.all(np.diff(errors, axis=0) < 0)
    assert max(errors[-1]) < 5e-4


@pytest.mark.parametrize("direction", [(1.,0.,0.), (0.,0.,1.), (1/3,2/3,2/3)])
def test_cantilever_bending_and_eigenvectors(direction):
    p,e = line(12, direction)
    fixed=np.zeros((len(p),6),int);fixed[0]=1
    r=analyze_space_modal(p,e,fixed,E,A,RHO,frame=FRAME,num_modes=2)
    beta=1.875104068711961
    expected=beta**2/4*np.sqrt(E*np.array([IY,IZ])/(RHO*A))
    np.testing.assert_allclose(r["angular_frequencies"], expected, rtol=2e-5)
    K,M=assemble_space_matrices(p,e,E,A,RHO,frame=FRAME)
    modes=r["mode_shapes"]
    np.testing.assert_allclose(modes.T@M@modes,np.eye(2),atol=1e-10)
    free=~fixed.astype(bool).ravel()
    for mode,value in zip(modes.T,r["eigenvalues"]):
        np.testing.assert_array_equal(mode[~free],0)
        ku=(K@mode)[free];mu=(M@mode)[free]*value
        assert np.linalg.norm(ku-mu)/np.linalg.norm(mu)<1e-6


@pytest.mark.parametrize("density", [0,-1,float("nan"),float("inf")])
def test_bad_density(density):
    p,e=line(1)
    with pytest.raises(ValueError,match="Density"):
        assemble_space_matrices(p,e,E,A,density)


def test_mechanism_and_no_free_dofs_rejected():
    p,e=line(1)
    with pytest.raises(ValueError,match="mechanism"):
        analyze_space_modal(p,e,[[1]*3,[0]*3],E,A,RHO)
    with pytest.raises(ValueError,match="No free"):
        analyze_space_modal(p,e,[[1]*3,[1]*3],E,A,RHO)
