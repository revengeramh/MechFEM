import math
import pytest
from mechfem import section_catalog, section_properties, material_catalog, material_properties


def test_catalog_units_and_rounded_mass_consistency():
    rows=section_catalog();assert len(rows)==24 and len({r['name'] for r in rows})==len(rows)
    assert {r['family'] for r in rows}=={'IPE','HEB','UPN','SHS','CHS'}
    for row in rows:
        s=section_properties(row['name']);assert s['area_m2']>0 and s['Iy_m4']>=s['Iz_m4']>0
        assert 7850*s['area_m2']==pytest.approx(s['mass_kg_m'],rel=.012)
        assert s['J_m4'] is None or s['J_m4']>0
    s=section_properties('IPE 200');assert s['area_m2']==pytest.approx(.00285) and s['Iy_m4']==pytest.approx(1940e-8)
    assert section_properties('HEB 200')['J_m4']==pytest.approx(59.7e-8)
    assert not section_properties('UPN 200')['minor_symmetric']
    assert section_properties('SHS 150x150x5')['J_m4'] is None
    c=section_properties('CHS 114.3x5');assert c['area_m2']==pytest.approx(math.pi*(.1143**2-.1043**2)/4);assert c['J_m4']==pytest.approx(2*c['Iy_m4'])
    rows[0]['A_cm2']=0;assert section_properties('IPE 100')['area_m2']>0


def test_material_thickness_bands_and_unit_conversion():
    assert len(material_catalog())==6
    assert material_properties('S355JR',16)['yield_or_proof_min_Pa']==355e6
    assert material_properties('S355JR',16.01)['yield_or_proof_min_Pa']==345e6
    assert material_properties('S235JR',120)['tensile_min_Pa']==350e6
    m=material_properties('EN AW-6060 T6 extrusion',5);assert m['G_Pa']==pytest.approx(26e9);assert m['yield_or_proof_min_Pa']==150e6
    assert material_properties('EN AW-6060 T6 extrusion',5.1)['yield_or_proof_min_Pa']==140e6
    for n,t in [('S355JR',141),('S355JR',2),('EN AW-6082 T6 hollow extrusion',16),('missing',10)]:
        with pytest.raises(ValueError):material_properties(n,t)
