import numpy as np
import pytest
from mechfem import read_dxf,write_dxf


def wrap(entities,unit=4):
    return '\n'.join(map(str,[0,'SECTION',2,'HEADER',9,'$INSUNITS',70,unit,0,'ENDSEC',0,'SECTION',2,'ENTITIES',*entities,0,'ENDSEC',0,'EOF']))+'\n'


def test_roundtrip_all_units_geometry():
    x=[[0,0],[2,0],[1,1]];e=[[0,1],[1,2],[2,0]]
    for unit in ('m','mm','cm','in','ft','yd'):
        r=read_dxf(write_dxf(x,e,unit=unit));assert r['unit']==unit;np.testing.assert_allclose(r['nodes'],x);assert r['elements']==e


def test_polyline_merge_duplicates_and_unknown_units():
    p=[0,'LWPOLYLINE',90,3,70,1,10,0,20,0,10,1000,20,0,10,1000,20,1000]
    line=[0,'LINE',10,1000,20,0,11,0,21,0]
    r=read_dxf(wrap(p+line));assert len(r['nodes'])==3 and len(r['elements'])==3 and r['duplicate_edges']==1
    with pytest.raises(ValueError,match='units'):read_dxf(wrap(line,0))
    r=read_dxf(wrap(line,0),unit='cm');np.testing.assert_allclose(r['nodes'],[[10,0],[0,0]])
    legacy=[0,'POLYLINE',70,0,0,'VERTEX',10,0,20,0,0,'VERTEX',10,2,20,0,0,'SEQEND']
    assert read_dxf(wrap(legacy,6))['nodes']==[[0,0],[2,0]]


def test_reject_nonplanar_curved_and_unsupported_unless_opt_in():
    line=[0,'LINE',10,0,20,0,11,1,21,0]
    r=read_dxf(wrap(line+[0,'CIRCLE',10,0,20,0,40,1],6),ignore_unsupported=True)
    assert r['ignored_entities']=={'CIRCLE':1}
    with pytest.raises(ValueError,match='Unsupported'):read_dxf(wrap(line+[0,'CIRCLE',10,0,20,0,40,1],6))
    with pytest.raises(ValueError,match='Nonplanar'):read_dxf(wrap(line+[31,1],6))
    with pytest.raises(ValueError,match='Curved'):read_dxf(wrap([0,'LWPOLYLINE',90,2,10,0,20,0,42,1,10,1,20,0],6))
    with pytest.raises(ValueError,match='extrusion'):read_dxf(wrap(line+[210,1,220,0,230,0],6))
    with pytest.raises(ValueError):read_dxf(wrap(line,6),max_nodes=1)
    with pytest.raises(ValueError):read_dxf('AutoCAD Binary DXF\x00')
    with pytest.raises(ValueError):read_dxf(wrap(line,6).replace('EOF','BAD'))


def test_crossings_not_implicitly_split_and_merge_tolerance():
    line1=[0,'LINE',10,-1,20,0,11,1,21,0];line2=[0,'LINE',10,0,20,-1,11,0,21,1]
    r=read_dxf(wrap(line1+line2,6));assert len(r['nodes'])==4 and len(r['elements'])==2
    line3=[0,'LINE',10,1.00000001,20,0,11,2,21,0]
    assert len(read_dxf(wrap(line1+line3,6))['nodes'])==3
