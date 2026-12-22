import numpy as np
import pytest
from mechfem import write_abaqus_inp,solve_frame


def data(deck,keyword):
    lines=deck.splitlines();index=next(i for i,l in enumerate(lines) if l.lower().startswith(keyword.lower()));out=[]
    for line in lines[index+1:]:
        if line.startswith('*'):break
        out.append([float(v) for v in line.split(',')])
    return out


def test_planar_truss_deck_dofs_and_si_properties():
    x=[[0,0],[2,0],[1,1]];e=[[0,1],[0,2],[1,2]]
    deck=write_abaqus_inp(x,e,200e9,1e-4,[0,0,0,0,0,-10000],[0,1,3])
    assert '*Element, type=T2D2' in deck
    assert data(deck,'*Solid Section')==[[1e-4]]
    assert data(deck,'*Boundary')==[[1,1,1],[1,2,2],[2,2,2]]
    assert data(deck,'*Cload')==[[3,2,-10000]]
    assert data(deck,'*Element,')==[[1,1,2],[2,1,3],[3,2,3]]


def test_planar_frame_uniform_load_and_out_of_plane_dof_mapping():
    deck=write_abaqus_inp([[0,0],[3,4]],[[0,1]],200e9,.01,[0,0,0,0,0,2500],[0,1,2],frame=8e-6,distributed=[[1000,1000]])
    assert '*Element, type=B23' in deck
    assert data(deck,'*Beam General Section')[0]==[.01,8e-6,0,8e-6,8e-6]
    assert data(deck,'*Beam General Section')[1]==[0,0,-1]
    assert data(deck,'*Boundary')==[[1,1,1],[1,2,2],[1,6,6]]
    assert data(deck,'*Cload')==[[2,6,2500]]
    assert '*Dload\n1, PX, 800\n1, PY, -600' in deck


def test_planar_varying_equivalent_loads_analytical_tip_and_resultant():
    args=([[0,0],[2,0]],[[0,1]],200e9,.01,np.zeros(6),[0,1,2])
    with pytest.raises(ValueError,match='Varying'):write_abaqus_inp(*args,frame=8e-6,distributed=[[0,1000]])
    deck=write_abaqus_inp(*args,frame=8e-6,distributed=[[0,1000]],allow_equivalent=True)
    assert 'WARNING' in deck and '*Dload' not in deck
    values=data(deck,'*Cload');f=np.zeros((2,3))
    for node,d,v in values:f[int(node)-1,[1,2,6].index(d)]=v
    assert f[:,1].sum()==pytest.approx(-1000)
    assert f[:,2].sum()+2*f[1,1]==pytest.approx(-1000*4/3)
    u,_=solve_frame(args[0],args[1],args[2],args[3],8e-6,{i:v for i,v in enumerate(f.ravel()) if v},args[5])
    assert u[4]==pytest.approx(-11*1000*2**4/(120*200e9*8e-6))


def test_spatial_frame_per_element_orientation_and_truss():
    x=[[0,0,0],[1,0,0],[1,0,2]];e=[[0,1],[1,2]];f=np.zeros((3,6));f[2,4]=3
    deck=write_abaqus_inp(x,e,210e9,.01,f,np.arange(6),frame=(2e-5,3e-5,80e9,4e-5))
    assert '*Element, type=B33' in deck and '*Cload\n3, 5, 3' in deck
    assert '0.01, 2e-05, 0, 3e-05, 4e-05\n0, 1, 0' in deck
    assert '0.01, 2e-05, 0, 3e-05, 4e-05\n1, 0, 0' in deck
    truss=write_abaqus_inp(x,e,1e9,.01,np.zeros((3,3)),[0,1,2]);assert '*Element, type=T3D2' in truss


def test_invalid_export_does_not_drop_loads_or_geometry():
    with pytest.raises(ValueError):write_abaqus_inp([[0,0],[1,0]],[[0,1]],1e6,.1,[0,0,0,0],[0,1],distributed=[[1,1]])
    with pytest.raises(ValueError):write_abaqus_inp([[0,0],[1,0]],[[0,1]],1e6,.1,[0,0,0,0],[])
    with pytest.raises(ValueError):write_abaqus_inp([[0,0],[1,0],[3,0]],[[0,1]],1e6,.1,[0]*6,[0,1])


def test_archived_real_abaqus_export_cases_are_reproducible():
    from examples.abaqus_export_validation import decks,HERE,compare_reference
    for name,deck in decks().items():assert (HERE/(name+'.inp')).read_text(encoding='ascii')==deck
    count,error=compare_reference();assert count==20 and error<.00001
