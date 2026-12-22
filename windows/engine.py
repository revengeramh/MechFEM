"""JSON bridge for the Windows host. All solver inputs use SI units."""
import json
import os
import sys

os.environ["OPENBLAS_NUM_THREADS"] = "1"
import numpy as np
from mechfem.damping import rayleigh_damping
from mechfem.dynamics import harmonic_force_history, newmark_analysis, frequency_response_analysis
from mechfem.frame import assemble_frame_matrices
from mechfem.truss import assemble_truss_matrices
from mechfem.modal import modal_analysis
from mechfem.advanced import solve_space, buckling_2d


def advanced(request):
    model = request["model"]
    nodes = np.asarray(model["nodes"], float)
    edges = np.asarray(model["edges"], float)
    E, A, I, *_ = model["section"]
    if request["action"] == "space":
        is_frame = model["kind"] == "frame3"
        if model["kind"] not in ("truss3", "frame3") or nodes.shape[1:] != (9,):
            raise ValueError("geometry")
        d = 6 if is_frame else 3
        frame = None
        if is_frame:
            _, _, Iy, Iz, G, J = model["section"]
            frame = (Iy*1e-8, Iz*1e-8, G*1e9, J*1e-8)
        elif np.any(nodes[:, 6:]):
            raise ValueError("geometry")
        result = solve_space(nodes[:, :3], edges, model["fixed"], nodes[:, 3:3+d]*1000,
                             E*1e9, A*1e-4, frame=frame)
    else:
        if model["kind"] not in ("frame", "beam") or not np.isin(nodes[:, 2], np.arange(5)).all():
            raise ValueError("geometry")
        locks = np.array([[0,0,0], [1,1,0], [0,1,0], [1,1,1], [1,0,0]])
        result = buckling_2d(nodes[:, :2], edges[:, :2], locks[nodes[:, 2].astype(int)],
                             np.asarray(request["axial"], float)*1000, E*1e9, A*1e-4,
                             I*1e-8, request["divisions"])
    return {k: v.tolist() if isinstance(v, np.ndarray) else v for k, v in result.items()}


def calculate(request):
    if request["action"] in ("space", "buckle"):
        return advanced(request)
    model = request["model"]
    truss = model["kind"] == "truss"
    rows = np.asarray(model["nodes"], float)
    pairs = np.asarray(model["edges"], float)
    if not (2 <= len(rows) <= 100 and 1 <= len(pairs) <= 300):
        raise ValueError("size")
    if rows.shape[1:] != (6,) or pairs.shape[1:] != (4,):
        raise ValueError("shape")
    E, A, I, _ = np.asarray(model["section"], float)
    rho = float(request["rho"])
    props = [E*1e9, A*1e-4, I*1e-8, rho]
    if not np.isfinite(props).all() or min(props) <= 0:
        raise ValueError("properties")
    xy = rows[:, :2]
    edges = pairs[:, :2].astype(int)
    if not np.isin(pairs[:, :2], np.arange(len(rows))).all():
        raise ValueError("edge")
    n = 2 if truss else 3
    locks = [[], [0,1], [1], [0,1,2], [0]]
    fixed = [n*i+j for i, row in enumerate(rows) for j in locks[int(row[2])] if j<n]
    if truss:
        K, M = assemble_truss_matrices(xy, edges, props[0], props[1], rho)
    else:
        # A planar frame also represents a beam, including axial vibrations.
        K, M = assemble_frame_matrices(xy, edges, *props)
    modal = modal_analysis(K, M, fixed)
    hz = modal["natural_frequencies"]
    if hz[0] < 1e-7*hz[-1]:
        raise ValueError("unstable")
    if request["action"] == "modal":
        shapes = modal["mode_shapes"][:, :12].T.reshape(-1, len(rows), n)
        if truss:
            shapes = np.pad(shapes, ((0,0),(0,0),(0,1)))
        return {"hz":hz[:12].tolist(),"shapes":shapes.tolist()}
    def dof(key):
        index, axis = map(int,request[key])
        target = index*n+axis
        if not (0<=index<len(rows) and 0<=axis<2) or target in fixed:
            raise ValueError("fixed")
        return target
    source, target = dof("source"), dof("target")
    P, f, end, zeta = (float(request[k]) for k in ("amplitude","frequency","duration","damping"))
    if not (0<P<=1e8 and 0<f<=1e6 and 0<end<=10000 and 0<=zeta<=100):
        raise ValueError("parameters")
    # Mass proportional damping, specified at the fundamental frequency.
    C = rayleigh_damping(K, M, 2*zeta/100*2*np.pi*hz[0], 0.0)
    if request["action"] == "sweep":
        F = np.zeros(len(K))
        F[source] = P*1000
        freq = np.unique(np.r_[np.linspace(0,f,401), hz[hz<=f]])
        result = frequency_response_analysis(K,M,F,freq,fixed,C)
        return {"x":freq.tolist(),"y":(1000*result["amplitude"][:,target]).tolist(),
                "phase":np.degrees(result["phase"][:,target]).tolist()}
    if request["action"] != "transient":
        raise ValueError("action")
    steps = max(500, int(np.ceil(50*max(f,hz[0])*end)))
    if steps>6000:
        raise ValueError("steps")
    time = np.linspace(0,end,steps+1)
    F = harmonic_force_history(time,len(K),P*1000,f,source)
    result = newmark_analysis(K,M,F,time,fixed,damping_matrix=C)
    return {"x":time.tolist(),"y":(1000*result["displacement"][:,target]).tolist(),
            "v":result["velocity"][:,target].tolist(),"a":result["acceleration"][:,target].tolist()}


if __name__ == "__main__":
    try:
        data = json.loads(sys.stdin.buffer.read(6000000))
        if data.get("action") == "vision":
            from vision import read_image
            response = read_image(data)
        else:
            response = calculate(data)
        print(json.dumps(response, allow_nan=False))
    except Exception as exc:
        code = str(exc)
        print(json.dumps({"error":code if code in ("fixed","steps","parameters","network","key","image",
                                                    "geometry","mechanism","compression","mesh") else "invalid"}))
