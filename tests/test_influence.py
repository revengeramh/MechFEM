import numpy as np
import pytest
from mechfem import beam_influence, moving_load_response, moving_load_envelope


def test_exact_unit_load_ordinates_and_shear_jump():
    z = [-1, 0, 2, 4, 6, 10, 11]
    a = beam_influence(10, 4, z, side="before")
    b = beam_influence(10, 4, z, side="after")
    np.testing.assert_allclose(a['reaction_left'], [0,1,.8,.6,.4,0,0])
    np.testing.assert_allclose(a['reaction_right'], [0,0,.2,.4,.6,1,0])
    np.testing.assert_allclose(a['moment'], [0,0,1.2,2.4,1.6,0,0], atol=1e-14)
    np.testing.assert_allclose(b['shear']-a['shear'], [0,0,0,1,0,0,0])


def test_train_superposition_and_equilibrium():
    s = np.array([0,2,4,6,9,10,12,13])
    a = moving_load_response(10, 4, s, [80,120], [0,2])
    r1 = beam_influence(10,4,s)
    r2 = beam_influence(10,4,s-2)
    for k in a:
        np.testing.assert_allclose(a[k], 80*r1[k]+120*r2[k], atol=1e-12)
    np.testing.assert_allclose(a['reaction_left']+a['reaction_right'], [80,200,200,200,200,200,120,0])


def test_exact_envelope_two_axles():
    # 100 kN at midspan, second 100 kN 2 m behind: 250+150=400 kNm.
    r = moving_load_envelope(10,5,[100,100],[0,2])
    assert r['moment']['maximum'] == pytest.approx(400)
    assert r['moment']['minimum'] == 0
    assert r['reaction_left']['maximum'] == pytest.approx(180)
    assert r['reaction_right']['maximum'] == pytest.approx(180)
    # At the two relevant one-sided shear crossings, ordinates sum to +/- 0.8.
    assert r['shear']['maximum'] == pytest.approx(80)
    assert r['shear']['minimum'] == pytest.approx(-80)
    for key, extrema in r.items():
        for bound in ('minimum','maximum'):
            value = moving_load_response(10,5,extrema[bound+'_position'],[100,100],[0,2],side=extrema[bound+'_side'])[key]
            assert value == pytest.approx(extrema[bound])


@pytest.mark.parametrize('args', [(0,0,[1],[0]),(10,10,[1],[0]),(10,5,[],[]),(10,5,[1],[-1]),(10,5,[-1],[0]),(10,5,[np.inf],[0]),(10,5,[1],[2]),(10,5,[1,2],[0])])
def test_invalid_train(args):
    with pytest.raises(ValueError):
        moving_load_envelope(*args)


def test_reaction_discontinuity_at_simultaneous_entry_exit():
    r = moving_load_response(10,5,10,[1,1],[0,10])
    assert r['reaction_left'] == 1 and r['reaction_right'] == 1
    assert moving_load_response(10,5,10,[1,1],[0,10],side='before')['reaction_left'] == 0
    assert moving_load_response(10,5,10,[1,1],[0,10],side='after')['reaction_right'] == 0
