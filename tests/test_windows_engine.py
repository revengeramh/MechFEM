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


def test_worker_reuses_only_successful_results(monkeypatch):
    import json
    calls = []

    def solve(data):
        calls.append(data["frequency"])
        if data["frequency"] < 0:
            raise ValueError("parameters")
        return {"value": data["frequency"]}

    monkeypatch.setattr(engine, "calculate", solve)
    worker = engine.Engine()
    for i in [5, 5, 6, -1, -1, 5]:
        result = json.loads(worker.respond(json.dumps(dict(request(), frequency=i))))
        assert result == ({"value": i} if i > 0 else {"error": "parameters"})
    assert calls == [5, 6, -1, -1]
    assert len(worker.cache) == 2
    assert "error" in json.loads(worker.respond(b"{"))
    assert len(worker.cache) == 2


def test_worker_enforces_size_and_count_limits(monkeypatch):
    import json
    monkeypatch.setattr(engine, "calculate", lambda d: {"n": d["n"]})
    for limit in [1, 47, 2048]:
        worker = engine.Engine(limit=limit)
        for n in range(30):
            assert json.loads(worker.respond(json.dumps({"n": n}))) == {"n": n}
            assert worker.used == sum(len(k) + len(v) for k, v in worker.cache.items())
            assert worker.used <= limit
        assert len(worker.cache) == {1: 0, 47: 2, 2048: 12}[limit]


def test_worker_never_caches_vision(monkeypatch):
    import sys
    import types
    monkeypatch.setitem(sys.modules, "vision", types.SimpleNamespace(read_image=lambda d: {}))
    worker = engine.Engine()
    assert worker.respond('{"action":"vision","image":"mock"}') == "{}"
    assert not worker.cache


@pytest.mark.parametrize("lock", [-1, 0.5, 5, float("nan")])
def test_dynamic_support_codes_are_exact(lock):
    req = request()
    req["model"]["nodes"][0][2] = lock
    with pytest.raises(ValueError, match="geometry"):
        engine.calculate(req)


@pytest.mark.parametrize("source", [[1.5, 1], [1, 0.5], [1, float("inf")]])
def test_dynamic_excitation_indices_are_exact(source):
    req = request()
    req.update(action="sweep", source=source)
    with pytest.raises(ValueError, match="fixed"):
        engine.calculate(req)


def test_dynamic_rejects_unknown_geometry():
    req = request("unknown")
    with pytest.raises(ValueError, match="geometry"):
        engine.calculate(req)


def space_modal_request():
    return dict(action="space_modal", rho=7850, count=12,
        model=dict(kind="truss3",nodes=[[0]*9,[2,0,0,0,0,0,0,0,0]],
                   edges=[[0,1]],fixed=[[1]*3,[0,1,1]],section=[200,50,8000,6000,77,9000]))


def test_space_modal_bridge_units_and_count():
    result = engine.calculate(space_modal_request())
    expected = np.sqrt(3*200e9/7850)/2/(2*np.pi)
    assert result["hz"] == pytest.approx([expected])
    assert np.shape(result["shapes"]) == (1,2,3)
    assert result["shapes"][0][0] == [0,0,0]


@pytest.mark.parametrize("change", [{"rho":0},{"rho":True},{"count":0},{"count":13},{"count":2.5},{"count":True}])
def test_space_modal_bridge_rejects_bad_options(change):
    with pytest.raises(ValueError,match="parameters"):
        engine.calculate(dict(space_modal_request(), **change))


def test_space_modal_frame_bridge_rotations():
    req=space_modal_request()
    req["model"].update(kind="frame3",fixed=[[1]*6,[1,1,1,0,1,1]])
    result=engine.calculate(req)
    expect=np.sqrt(3*77e9*9000/(7850*(8000+6000)))/2/(2*np.pi)
    assert result["hz"] == pytest.approx([expect])
    assert result["shapes"][0][1][:3] == [0,0,0]
    assert abs(result["shapes"][0][1][3]) > 0


def test_nonlinear_truss_bridge_units_and_failure():
    model=dict(kind="truss",nodes=[[0,0,1,0,0,0],[2,0,2,20,0,0]],edges=[[0,1,0,0]],section=[200,10,1,1])
    req=dict(action="nonlinear_truss",model=model,steps=4)
    r=engine.calculate(req)
    assert r['displacements'][2]==pytest.approx(.0002)
    assert r['reactions'][0]==pytest.approx(-20000)
    assert len(r['displacement_path'])==5
    model['nodes'][1][2]=0
    with pytest.raises(ValueError,match="nonlinear"):engine.calculate(req)


def test_nonlinear_elastoplastic_bridge_history_and_units():
    model=dict(kind="truss",nodes=[[0,0,1,0,0,0],[2,0,2,30,0,0]],edges=[[0,1,0,0]],section=[200,1,1,1])
    req=dict(action="nonlinear_truss",model=model,steps=4,yield_stress=250,hardening=10000,factors=[0,1,0,-350/300])
    r=engine.calculate(req)
    assert r['displacement_path'][1][2]==pytest.approx(.013)
    assert r['displacement_path'][2][2]==pytest.approx(.01)
    assert r['accumulated_plastic_strains'][0]==pytest.approx(.01)
    req['factors']=[0]*102
    with pytest.raises(ValueError,match="parameters"):engine.calculate(req)


def test_plate_bridge_units_and_mesh_validation():
    req=dict(action="plate",a=1,b=1,E=200,nu=.3,t=10,q=1,nx=8,ny=8,boundary="simply_supported",loading="sine")
    r=engine.calculate(req)
    assert len(r['nodes'])==81 and len(r['elements'])==64
    assert r['analytical_center']==pytest.approx(.0001402096882996822)
    assert r['center_displacement']==pytest.approx(r['analytical_center'],rel=.01)
    req['nx']=21
    with pytest.raises(ValueError,match="parameters"):engine.calculate(req)


def test_shell_bridge_cylinder_units_and_folded_model():
    req=dict(action="shell",kind="cylinder",a=1,b=2,E=200,nu=.3,t=10,q=1,nx=16,ny=2,drill=.0001,angle=45)
    r=engine.calculate(req)
    assert len(r['nodes'])==48 and len(r['elements'])==32
    assert r['mean_radial_displacement']==pytest.approx(.0000005*np.cos(np.pi/16))
    req.update(kind="folded",nx=2,ny=2,t=30)
    r=engine.calculate(req);assert len(r['elements'])==8 and 'analytical_smooth' not in r
    req.update(kind="cylinder",nx=7)
    with pytest.raises(ValueError,match="parameters"):engine.calculate(req)


def test_dxf_bridge_roundtrip_and_explicit_error():
    import json
    r=engine.calculate(dict(action="dxf_write",unit="mm",nodes=[[0,0],[2,3]],elements=[[0,1]]))
    result=engine.calculate(dict(action="dxf_read",text=r['text'],unit=None,ignore_unsupported=False))
    assert result['nodes']==[[0.,0.],[2.,3.]]
    error=json.loads(engine.Engine().respond(json.dumps(dict(action="dxf_read",text="invalid"))))
    assert error['error']=="dxf" and error['detail']


def test_abaqus_bridge_planar_and_spatial_units():
    req=request();req['action']='abaqus_write';r=engine.calculate(req);assert '*Element, type=B23' in r['text'] and '2, 2, -10000' in r['text']
    model=dict(kind='frame3',nodes=[[0,0,0,0,0,0,0,0,0],[2,0,0,1,2,3,4,5,6]],edges=[[0,1]],fixed=[[1]*6,[0]*6],section=[200,50,8000,6000,77,9000])
    r=engine.calculate(dict(action='abaqus_write',model=model));assert '*Element, type=B33' in r['text'] and '2, 6, 6000' in r['text']
    req['model']['edges'][0][2:]=[0,5]
    import json
    r=json.loads(engine.Engine().respond(json.dumps(req)));assert r['error']=='abaqus' and 'Varying' in r['detail']
    req['allow_equivalent']=True;assert engine.calculate(req)['equivalent_members']==1
