"""Compare v1 operation responses against a separately checked-out baseline."""

import os, json, subprocess, sys
from pathlib import Path

candidate = Path(__file__).resolve().parents[1]
if len(sys.argv) != 2:
    raise SystemExit("Usage: python scripts/check_operation_equivalence.py BASELINE_SOURCE")
base = Path(sys.argv[1]).resolve()
if not (base / "src/mechfem/analysis.py").is_file():
    raise SystemExit("Baseline source checkout not found.")
sys.path.insert(0, str(candidate / "src"))
sys.path.insert(0, str(candidate / "tests"))
from test_shared_build import bridge_requests
from mechfem.analysis import describe_api
from mechfem.dxf import write_dxf

spec = describe_api()["actions"]
queries = []
for item in bridge_requests():
    action = item["action"]
    fields = spec[action]["required"] + spec[action]["optional"]
    queries.append(
        dict(apiVersion=1, action=action, **{k: v for k, v in item.items() if k in fields})
    )
queries += [
    *[json.loads(p.read_text()) for p in (candidate / "examples/api").glob("*.json")],
    dict(apiVersion=1, action="mesh_line", length=3, nx=3),
    dict(apiVersion=1, action="mesh_rectangle", a=2, b=1, nx=3, ny=2),
    dict(apiVersion=1, action="mesh_cylinder", radius=1, length=1, ncirc=8, nz=2),
    dict(apiVersion=1, action="mesh_folded", panel_length=1, width=1, angle_degrees=45, nx=2, ny=3),
    dict(apiVersion=1, action="verification", case="cantilever-tip"),
    dict(apiVersion=1, action="dxf_read", text=write_dxf([[0, 0], [1, 1]], [[0, 1]], unit="mm")),
    dict(apiVersion=1, action="influence", span=4, section=2, positions=[2]),
    dict(
        apiVersion=1,
        action="moving_load_response",
        span=4,
        section=2,
        leading_positions=[2],
        axle_loads=[100],
        axle_offsets=[0],
    ),
    dict(
        apiVersion=1,
        action="moving_load_envelope",
        span=4,
        section=2,
        axle_loads=[100],
        axle_offsets=[0],
    ),
    dict(
        apiVersion=1,
        action="fatigue",
        sn_cycles=[1e3, 1e6],
        sn_amplitude=[100, 10],
        stress_amplitudes=[0, 100],
        counts=[10, 1],
    ),
    dict(
        apiVersion=1,
        action="load_combinations",
        stiffness=[[2.0, 0.0], [0.0, 3.0]],
        load_cases=[[4.0, 6.0]],
        coefficients=[[1.0]],
        fixed_dofs=[0],
    ),
]
actions = {q["action"] for q in queries}
assert actions == set(spec), (len(actions), set(spec) - actions)
code = 'import json,sys;from mechfem.analysis import run_analysis,describe_api; data=json.load(sys.stdin);print(json.dumps({"spec":describe_api(),"results":[run_analysis(q) for q in data]},allow_nan=False))'


def run(root):
    env = {
        **os.environ,
        "PYTHONPATH": str(root / "src"),
        "OPENBLAS_NUM_THREADS": "1",
        "MPLCONFIGDIR": "/tmp/mechfem-mpl",
    }
    p = subprocess.run(
        [sys.executable, "-c", code],
        input=json.dumps(queries),
        text=True,
        capture_output=True,
        env=env,
        cwd=root,
        check=True,
    )
    return json.loads(p.stdout)


a, b = run(base), run(candidate)
for name, old in a["spec"]["actions"].items():
    assert all(b["spec"]["actions"][name][k] == v for k, v in old.items()), name
for q, old, new in zip(queries, a["results"], b["results"]):
    assert old == new, q["action"]
print(f"{len(queries)} exact pre/post JSON comparisons across all {len(actions)} actions: PASS.")
