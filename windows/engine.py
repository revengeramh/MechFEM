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
from mechfem.space_modal import analyze_space_modal
from mechfem.nonlinear import solve_nonlinear_truss, NonlinearConvergenceError
from mechfem.plate import rectangular_plate
from mechfem.shell import cylindrical_shell, folded_shell
from mechfem.dxf import read_dxf, write_dxf
from mechfem.abaqus_export import write_abaqus_inp


def advanced(request):
    model = request["model"]
    nodes = np.asarray(model["nodes"], float)
    edges = np.asarray(model["edges"], float)
    E, A, I, *_ = model["section"]
    if request["action"] in ("space", "space_modal"):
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
        if request["action"] == "space_modal":
            rho, count = request["rho"], request["count"]
            if (not isinstance(rho, (int, float)) or isinstance(rho, bool)
                    or not np.isfinite(rho) or rho <= 0
                    or type(count) is not int or not 1 <= count <= 12):
                raise ValueError("parameters")
            mask = np.asarray(model["fixed"])
            free = np.count_nonzero(mask == 0)
            modal = analyze_space_modal(nodes[:, :3], edges, mask, E*1e9, A*1e-4,
                                        rho, frame=frame, num_modes=min(free, count))
            return {"hz": modal["natural_frequencies"].tolist(),
                    "shapes": modal["mode_shapes"].T.reshape(-1, len(nodes), d).tolist()}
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


def plate_analysis(request):
    nx,ny=request["nx"],request["ny"]
    if type(nx) is not int or type(ny) is not int or not (2<=nx<=20 and 2<=ny<=20):
        raise ValueError("parameters")
    keys=("a","b","E","nu","t","q")
    if any(type(request[k]) not in (int,float) or not np.isfinite(request[k]) for k in keys):
        raise ValueError("parameters")
    a,b,E,nu,t,q=(request[k] for k in keys)
    try:
        r=rectangular_plate(a,b,nx,ny,E*1e9,nu,t*1e-3,q*1000,
                            boundary=request["boundary"],loading=request["loading"])
    except ValueError as exc:
        raise ValueError("plate") from exc
    return {k:v.tolist() if isinstance(v,np.ndarray) else v for k,v in r.items()}


def shell_analysis(request):
    kind=request["kind"];nx,ny=request["nx"],request["ny"]
    if (kind not in ("cylinder","folded") or type(nx) is not int or type(ny) is not int or
            not 1<=ny<=8 or (kind=="cylinder" and (not 4<=nx<=32 or nx%4)) or
            (kind=="folded" and not 1<=nx<=12)):
        raise ValueError("parameters")
    keys=("a","b","E","nu","t","q","drill","angle")
    if any(type(request[k]) not in (int,float) or not np.isfinite(request[k]) for k in keys):raise ValueError("parameters")
    a,b,E,nu,t,q,drill,angle=(request[k] for k in keys)
    try:
        if kind=="cylinder":r=cylindrical_shell(a,b,nx,ny,E*1e9,nu,t*1e-3,q*1000,drilling_penalty=drill)
        else:r=folded_shell(a,b,angle,nx,ny,E*1e9,nu,t*1e-3,q*1000,drilling_penalty=drill)
    except ValueError as exc:raise ValueError("shell") from exc
    return {k:v.tolist() if isinstance(v,np.ndarray) else v for k,v in r.items()}


class DxfBridgeError(ValueError):
    pass


def dxf_exchange(request):
    try:
        unit=request.get("unit")
        if unit is not None and not isinstance(unit,str):raise ValueError("Invalid drawing units.")
        if request["action"]=="dxf_read":
            text=request["text"]
            if not isinstance(text,str) or len(text)>1000000:raise ValueError("DXF file exceeds 1 million characters.")
            ignore=request.get("ignore_unsupported",False)
            return read_dxf(text,unit=unit,ignore_unsupported=ignore,max_nodes=100,max_elements=300)
        nodes,edges=request["nodes"],request["elements"]
        if len(nodes)>100 or len(edges)>300:raise ValueError("DXF exceeds desktop model limits.")
        return {"text":write_dxf(nodes,edges,unit=unit or "m")}
    except (ValueError,TypeError,KeyError,IndexError,OverflowError) as exc:
        raise DxfBridgeError(str(exc)) from exc


class AbaqusBridgeError(ValueError):
    pass


def abaqus_exchange(request):
    try:
        model=request["model"];kind=model["kind"]
        if kind not in ("truss","beam","frame","truss3","frame3"):raise ValueError("Unsupported model type.")
        spatial=kind in ("truss3","frame3");beam=kind in ("beam","frame","frame3")
        rows=np.asarray(model["nodes"],float);edges=np.asarray(model["edges"],float);section=np.asarray(model["section"],float)
        if (rows.ndim!=2 or rows.shape[1]!=(9 if spatial else 6) or not 2<=len(rows)<=100 or
                edges.ndim!=2 or edges.shape[1]!=(2 if spatial else 4) or not 1<=len(edges)<=300 or
                section.shape!=((6,) if spatial else (4,)) or not np.isfinite(rows).all() or not np.isfinite(edges).all() or
                not np.isfinite(section).all() or np.any(section<=0) or not np.isin(edges[:,:2],np.arange(len(rows))).all()):
            raise ValueError("Invalid desktop model data.")
        d=(6 if beam else 3) if spatial else (3 if beam else 2)
        E,A=section[0]*1e9,section[1]*1e-4;frame=None;q=None
        if spatial:
            mask=np.asarray(model["fixed"])
            if mask.shape!=(len(rows),d) or not np.isin(mask,(0,1)).all() or (not beam and np.any(rows[:,6:])):
                raise ValueError("Invalid spatial restraints or truss rotations.")
            x=rows[:,:3];F=rows[:,3:3+d]*1000;fixed=np.flatnonzero(mask.ravel())
            if beam:frame=(section[2]*1e-8,section[3]*1e-8,section[4]*1e9,section[5]*1e-8)
        else:
            if not np.isin(rows[:,2],np.arange(5)).all() or (not beam and (np.any(rows[:,2]==3) or np.any(rows[:,5]) or np.any(edges[:,2:]))) or (kind=="beam" and np.any(rows[:,1])):
                raise ValueError("Invalid planar restraints or truss loads.")
            x=rows[:,:2];F=rows[:,3:3+d]*1000;locks=[[],[0,1],[1],[0,1,2],[0]]
            fixed=[d*i+j for i,row in enumerate(rows) for j in locks[int(row[2])] if j<d]
            if beam:frame=section[2]*1e-8;q=edges[:,2:]*1000
        deck=write_abaqus_inp(x,edges[:,:2].astype(int),E,A,F,fixed,frame=frame,
            poisson=request.get("poisson",.3),distributed=q,allow_equivalent=request.get("allow_equivalent",False))
        return {"text":deck,"equivalent_members":int(np.count_nonzero(q[:,0]!=q[:,1])) if q is not None else 0}
    except (ValueError,TypeError,KeyError,IndexError,OverflowError) as exc:raise AbaqusBridgeError(str(exc)) from exc


def calculate(request):
    if request["action"]=="abaqus_write":
        return abaqus_exchange(request)
    if request["action"] in ("dxf_read","dxf_write"):
        return dxf_exchange(request)
    if request["action"] == "shell":
        return shell_analysis(request)
    if request["action"] == "plate":
        return plate_analysis(request)
    if request["action"] in ("space", "buckle", "space_modal"):
        return advanced(request)
    model = request["model"]
    if model["kind"] not in ("beam", "frame", "truss"):
        raise ValueError("geometry")
    truss = model["kind"] == "truss"
    rows = np.asarray(model["nodes"], float)
    pairs = np.asarray(model["edges"], float)
    if not (2 <= len(rows) <= 100 and 1 <= len(pairs) <= 300):
        raise ValueError("size")
    if rows.shape[1:] != (6,) or pairs.shape[1:] != (4,):
        raise ValueError("shape")
    if not np.isfinite(rows).all() or not np.isfinite(pairs).all():
        raise ValueError("geometry")
    if not np.isin(rows[:, 2], np.arange(5)).all():
        raise ValueError("geometry")
    if truss and (np.any(rows[:, 2] == 3) or np.any(rows[:, 5]) or np.any(pairs[:, 2:])):
        raise ValueError("geometry")
    if model["kind"] == "beam" and np.any(rows[:, 1]):
        raise ValueError("geometry")
    E, A, I, _ = np.asarray(model["section"], float)
    nonlinear = request["action"] == "nonlinear_truss"
    if nonlinear and not truss:
        raise ValueError("geometry")
    rho = 1.0 if nonlinear else float(request["rho"])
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
    if nonlinear:
        steps = request["steps"]
        if type(steps) is not int or not 1 <= steps <= 100:
            raise ValueError("parameters")
        factors = request.get("factors")
        if factors is not None and (not isinstance(factors, list) or not 2 <= len(factors) <= 101
                or any(type(v) not in (int,float) or not np.isfinite(v) for v in factors) or factors[0] != 0):
            raise ValueError("parameters")
        sy, H = request.get("yield_stress"), request.get("hardening",0)
        if (type(H) not in (int,float) or not np.isfinite(H) or H<0 or
                (sy is not None and (type(sy) not in (int,float) or not np.isfinite(sy) or sy<=0)) or
                (sy is None and H != 0)):
            raise ValueError("parameters")
        try:
            result = solve_nonlinear_truss(xy, edges, props[0], props[1], rows[:, 3:5]*1000,
                                          fixed, steps=steps, load_factors=factors,
                                          yield_stress=None if sy is None else sy*1e6, hardening=H*1e6)
        except NonlinearConvergenceError as exc:
            raise ValueError("nonlinear") from exc
        return {k: v.tolist() for k,v in result.items()}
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
        raw = np.asarray(request[key], float)
        if raw.shape != (2,) or not np.isfinite(raw).all() or not np.equal(raw, np.floor(raw)).all():
            raise ValueError("fixed")
        index, axis = map(int, raw)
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


# A process belongs to one Windows session. Never retain photos or failures.
class Engine:
    def __init__(self, limit=8 * 1024 * 1024):
        self.cache = {}
        self.limit = limit
        self.used = 0

    def respond(self, raw):
        try:
            data = json.loads(raw)
            if data.get("action") == "vision":
                from vision import read_image
                return json.dumps(read_image(data), allow_nan=False)
            # File exchange is session-local but not memoized; avoid retaining source CAD text.
            if data.get("action") in ("dxf_read","dxf_write","abaqus_write"):
                return json.dumps(calculate(data),allow_nan=False)
            key = json.dumps(data, sort_keys=True, separators=(",", ":"), allow_nan=False)
            if key in self.cache:
                self.cache[key] = self.cache.pop(key)
                return self.cache[key]
            value = json.dumps(calculate(data), allow_nan=False, separators=(",", ":"))
            size = len(key) + len(value)
            if size <= self.limit:
                while self.used + size > self.limit or len(self.cache) >= 12:
                    first = next(iter(self.cache))
                    self.used -= len(first) + len(self.cache.pop(first))
                self.cache[key] = value
                self.used += size
            return value
        except DxfBridgeError as exc:
            return json.dumps({"error":"dxf","detail":str(exc)[:250]})
        except AbaqusBridgeError as exc:
            return json.dumps({"error":"abaqus","detail":str(exc)[:250]})
        except Exception as exc:
            code = str(exc)
            known = ("fixed", "steps", "parameters", "network", "key", "image",
                     "geometry", "mechanism", "compression", "mesh", "nonlinear", "plate", "shell")
            return json.dumps({"error": code if code in known else "invalid"})


if __name__ == "__main__":
    engine = Engine()
    if sys.argv[1:] == ["--worker"]:
        for line in sys.stdin.buffer:
            print(engine.respond(line) if len(line) <= 6000001 else '{"error":"invalid"}', flush=True)
    else:
        print(engine.respond(sys.stdin.buffer.read(6000000)))
