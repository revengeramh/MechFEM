import numpy as np
import pytest
from mechfem import stress_life, fatigue_damage

N = [1e4, 1e5, 1e6]
S = [400, 200, 100]


def test_power_law_and_knots():
    np.testing.assert_array_equal(stress_life(N,S,S),N)
    assert float(stress_life(N,S,np.sqrt(200*400))) == pytest.approx(np.sqrt(1e4*1e5))
    assert np.isinf(stress_life(N,S,0))
    # A different second slope: log-log midpoint must use its local segment.
    assert stress_life([100,1000,1e6],[100,80,40],np.sqrt(80*40)) == pytest.approx(np.sqrt(1000*1e6))


def test_miner_no_correction():
    r=fatigue_damage(N,S,[200,100,0],[20000,100000,1000000])
    np.testing.assert_allclose(r['block_damage'],[.2,.1,0])
    assert r['total_damage']==pytest.approx(.3)
    assert r['spectrum_repeats_to_unity']==pytest.approx(10/3)
    assert np.isinf(fatigue_damage(N,S,[200],[0])['spectrum_repeats_to_unity'])


def test_goodman_tensile_only_and_scale_invariance():
    r=fatigue_damage(N,S,[160,200],[50000,50000],mean_stresses=[100,-100],ultimate_strength=500)
    np.testing.assert_allclose(r['equivalent_amplitude'],[200,200])
    assert r['total_damage']==pytest.approx(1)
    scaled=fatigue_damage(N,np.array(S)*1e6,[160e6,200e6],[50000,50000],mean_stresses=[100e6,-100e6],ultimate_strength=500e6)
    assert scaled['total_damage']==pytest.approx(1)


@pytest.mark.parametrize('amp',[99,401,-1,np.nan,np.inf])
def test_invalid_amplitude_no_extrapolation(amp):
    with pytest.raises(ValueError):stress_life(N,S,amp)


@pytest.mark.parametrize('n,s',[([1,1],[2,1]),([0,2],[2,1]),([1,2],[1,2]),([1,2],[2,2]),([1],[2]),([1,2],[2,0])])
def test_invalid_curve(n,s):
    with pytest.raises(ValueError):stress_life(n,s,1)


def test_invalid_blocks():
    for args,kwargs in [(([100],[-1]),{}),(([100,200],[1]),{}),(([100],[1]),{'mean_stresses':[1]}),(([100],[1]),{'mean_stresses':[400],'ultimate_strength':500}),(([100],[1]),{'ultimate_strength':0}),(([400],[1]),{'mean_stresses':[10],'ultimate_strength':500})]:
        with pytest.raises(ValueError): fatigue_damage(N,S,*args,**kwargs)
