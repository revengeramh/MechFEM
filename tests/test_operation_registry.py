"""One trusted core definition is automatically shared by every transport."""

import json
import subprocess

import pytest

from mechfem import describe_api, run_analysis
from mechfem.__main__ import main
from mechfem.core.registry import Field, register, _OPERATIONS
from test_linux_host import authorized, host, http
from test_shared_build import adapters


@pytest.fixture
def new_operation(monkeypatch):
    # Simulate one new definition in a core operation family. No adapters edited.
    name = "test_force_per_area"
    monkeypatch.setattr("mechfem.core.registry._OPERATIONS", dict(_OPERATIONS))

    @register(name, (Field("force"), Field("area")), "N; m²", "Pa", category="engineering")
    def force_per_area(r):
        if r["area"] <= 0:
            raise ValueError("Positive area required.")
        return {"stress": r["force"] / r["area"]}

    return {"apiVersion": 1, "action": name, "force": 120, "area": 0.02}


def test_one_definition_all_interfaces(new_operation, host, adapters, tmp_path, capsys):
    request = new_operation
    expected = run_analysis(request)
    assert expected["result"] == {"stress": 6000}
    spec = describe_api()["actions"][request["action"]]
    assert [f["name"] for f in spec["fields"]] == ["force", "area"]
    assert spec["required"] == ["force", "area"]
    path = tmp_path / "request.json"
    path.write_text(json.dumps(request))
    assert main(["capabilities"]) == 0
    assert request["action"] in json.loads(capsys.readouterr().out)["actions"]
    assert main(["analyze", str(path)]) == 0
    assert json.loads(capsys.readouterr().out) == expected
    raw = json.dumps(request)
    status, data, _ = http(host, "POST", "/api/analysis", raw, authorized(host))
    assert status == 200 and json.loads(data) == expected
    caps = {"action": "analysis_catalogue"}
    query = {"action": "analysis_run", "request": request}
    windows, android = adapters
    for handler in (windows.Engine().respond, android.respond):
        assert request["action"] in json.loads(handler(json.dumps(caps)))["actions"]
        assert json.loads(handler(json.dumps(query))) == expected
    status, data, _ = http(host, "POST", "/api/solve", json.dumps(caps), authorized(host))
    assert status == 200 and request["action"] in json.loads(data)["actions"]
    status, data, _ = http(host, "POST", "/api/solve", json.dumps(query), authorized(host))
    assert status == 200 and json.loads(data) == expected


def test_generic_envelopes_remain_bounded(new_operation, adapters):
    req = new_operation
    windows, android = adapters
    for handler in (windows.Engine().respond, android.respond):
        for bad in [
            {"action": "analysis_run", "request": dict(req, area=0)},
            {"action": "analysis_run", "request": dict(req, force=True)},
            {"action": "analysis_run", "request": dict(req, path="private.txt")},
            {"action": "analysis_run", "request": dict(req, action="vision")},
            {"action": "analysis_catalogue", "extra": 1},
        ]:
            assert "error" in json.loads(handler(json.dumps(bad)))
        assert "error" in json.loads(
            handler('{"action":"analysis_catalogue","action":"analysis_run"}')
        )


def test_legacy_imports_reference_canonical_implementation():
    import mechfem.beam as old_beam
    from mechfem.solvers.planar import beam
    from mechfem.geometry import mesh
    import mechfem.mesh as old_mesh

    assert old_beam is beam
    assert old_mesh is mesh
