import pytest
from mechfem import unit_catalog,convert_units


def test_exact_engineering_conversions_and_temperature():
    for v,a,b,expected in [(1,'in','mm',25.4),(1,'ft','m',.3048),(1,'lbf','N',4.4482216152605),(1,'ksi','MPa',6.894757293168),(1,'kip·ft','kN·m',1.3558179483314004),(1,'in⁴','mm⁴',25.4**4),(1,'lbm/ft³','kg/m³',16.01846337396),(32,'°F','°C',0),(-40,'°C','°F',-40),(18,'Δ°F','Δ°C',10),(60,'rpm','Hz',1)]:
        assert convert_units(v,a,b)==pytest.approx(expected,rel=1e-10,abs=1e-10)


def test_roundtrip_all_groups_and_invalid_conversion():
    units=unit_catalog()
    for a,r in units.items():
        for b,s in units.items():
            if r['category']==s['category']:
                assert convert_units(convert_units(42,a,b),b,a)==pytest.approx(42)
    for args in [(1,'lbm','lbf'),(1,'°C','Δ°C'),(1,'m','N'),(1,'bad','m'),(float('nan'),'m','in'),(-1,'K','°C')]:
        with pytest.raises(ValueError):convert_units(*args)
