"""Regression tests for UI units and the Windows dynamics bridge."""
import importlib.util
from pathlib import Path

import numpy as np
import pytest


spec = importlib.util.spec_from_file_location(
    "mechfem_engine", Path(__file__).resolve().parents[1] / "windows/engine.py"
)
engine = importlib.util.module_from_spec(spec)
spec.loader.exec_module(engine)


def request(kind="beam"):
    return {
        "model": {
            "kind": kind,
            "nodes": [[0,0,1,0,0,0],[3,0,0,0,-10,0],[6,0,2,0,0,0]],
            "edges": [[0,1,0,0],[1,2,0,0]],
            "section": [200,50,8000,100],
        },
        "rho": 7850,
        "source": [1,1],
        "target": [1,1],
        "frequency": 5,
        "duration": .25,
        "amplitude": 1,
        "damping": 2,
        "action": "modal",
    }


def test_simple_beam_first_mode():
    data = engine.calculate(request())
    expected = np.pi/(2*6**2)*np.sqrt(200e9*8e-5/(7850*.005))
    assert data["hz"][0] == pytest.approx(expected, rel=.005)
    assert data["shapes"][0][0][1] == 0


def test_zero_frequency_recovers_static_deflection():
    req = request()
    req["action"] = "sweep"
    data = engine.calculate(req)
    assert data["y"][0] == pytest.approx(1000*1000*6**3/(48*200e9*8e-5))


def test_transient_starts_from_rest():
    req = request("frame")
    req["action"] = "transient"
    data = engine.calculate(req)
    assert data["x"][-1] == .25
    assert data["y"][0] == data["v"][0] == 0
    assert np.isfinite(data["a"]).all()
    assert max(data["y"]) > 0


def test_truss_has_translations_only():
    req = request("truss")
    req["model"]["nodes"][1][1] = 4
    req["model"]["edges"].append([0,2,0,0])
    result = engine.calculate(req)
    assert len(result["hz"]) == 3
    assert all(node[2] == 0 for shape in result["shapes"] for node in shape)


def test_constrained_excitation_is_rejected():
    req = request()
    req.update(action="sweep",source=[0,1])
    with pytest.raises(ValueError, match="fixed"):
        engine.calculate(req)


def test_pinned_column_interface_units():
    r = engine.calculate(dict(action="buckle", divisions=16, axial=[-100],
        model=dict(kind="frame", nodes=[[0,0,1,0,0,0],[0,3,4,0,-100,0]],
                   edges=[[0,1,0,0]], section=[200,240,8000,100])))
    assert r["factors"][0] == pytest.approx(175.46, rel=1e-6)


def test_space_interface_units():
    r = engine.calculate(dict(action="space",
        model=dict(kind="frame3", nodes=[[0]*9, [4,0,0,2,-3,-12,1,0,0]],
                   edges=[[0,1]], fixed=[[1]*6,[0]*6], section=[200,50,8000,6000,77,9000])))
    assert r["u"][1][2] == pytest.approx(-.016)
    assert r["reactions"][0][3] == pytest.approx(-1000)
