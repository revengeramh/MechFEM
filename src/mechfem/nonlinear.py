"""Corotational pin-jointed bars with elastic engineering axial strain."""
import numpy as np


class NonlinearConvergenceError(RuntimeError):
    """The stable load-controlled equilibrium path could not be resolved."""


def corotational_truss_element(reference_vector, current_vector, E, A):
    """Return internal force, consistent tangent, tension-positive N and strain.

    Vectors point from the first to second node, in 2D or 3D. A is the
    reference area. Large rotations are exact; the axial law is linear
    elastic N = EA (l-L)/L (small axial strain assumption). No local buckling.
    """
    d0, d = np.asarray(reference_vector, float), np.asarray(current_vector, float)
    E,A = float(E),float(A)
    if (d0.shape not in ((2,),(3,)) or d.shape != d0.shape or
            not np.isfinite(d0).all() or not np.isfinite(d).all() or
            not np.isfinite([E,A]).all() or min(E,A)<=0):
        raise ValueError("Invalid truss element data.")
    L,l = np.linalg.norm(d0),np.linalg.norm(d)
    if not np.isfinite([L,l]).all() or L <= 0 or l <= 1e-10*L:
        raise ValueError("Zero or collapsed truss length.")
    n = d/l
    strain = (l-L)/L
    force = E*A*strain
    nn = np.outer(n,n)
    k = (E*A/L)*nn + (force/l)*(np.eye(len(d))-nn)
    f = force*np.r_[-n,n]
    K = np.block([[k,-k],[-k,k]])
    if not np.isfinite(f).all() or not np.isfinite(K).all():
        raise ValueError("Non-finite truss element response.")
    return f,K,force,strain


def solve_nonlinear_truss(nodes, elements, E, A, loads, fixed_dofs, *, steps=20,
                          max_iterations=50, rtol=1e-8, atol=1e-8):
    """Trace stable static equilibria under proportional, fixed-direction loads.

    Nodes are (n,2) or (n,3), elements are integer node pairs, E and A are
    scalar or per-member. Loads and zero-constrained DOFs use flattened
    node-major translation order. Consistent force/length units are required.
    Newton with residual backtracking and scaled positive-definite tangent
    checks is performed at each increment. Failure raises an exception; it
    never represents an unconverged state as a result. The solver does not
    trace post-limit-point/snap-through or perform displacement control.
    Refine load increments and check applicability of the elastic axial law.
    """
    x=np.asarray(nodes,float); pairs=np.asarray(elements)
    if (x.ndim!=2 or x.shape[1] not in (2,3) or len(x)<2 or not np.isfinite(x).all() or
            pairs.ndim!=2 or pairs.shape[1]!=2 or not len(pairs) or pairs.dtype.kind not in "iu" or
            np.any(pairs<0) or np.any(pairs>=len(x)) or np.any(pairs[:,0]==pairs[:,1])):
        raise ValueError("Invalid truss geometry.")
    d=x.shape[1]; nd=x.size; ne=len(pairs)
    def property_array(v):
        y=np.asarray(v,float)
        if y.ndim==0:y=np.full(ne,y)
        if y.shape!=(ne,) or not np.isfinite(y).all() or np.any(y<=0):
            raise ValueError("Invalid elastic member properties.")
        return y
    E,A=property_array(E),property_array(A)
    F=np.asarray(loads,float)
    if F.shape not in ((nd,),x.shape) or not np.isfinite(F).all():
        raise ValueError("Invalid nodal forces.")
    F=F.reshape(-1)
    fixed=np.asarray(fixed_dofs)
    if fixed.ndim!=1 or (fixed.size and fixed.dtype.kind not in "iu"):
        raise ValueError("Invalid constrained degrees of freedom.")
    fixed=fixed.astype(int)
    if np.any(fixed<0) or np.any(fixed>=nd) or len(np.unique(fixed))!=len(fixed):
        raise ValueError("Invalid constrained degrees of freedom.")
    if (isinstance(steps,bool) or not isinstance(steps,(int,np.integer)) or steps<1 or
            isinstance(max_iterations,bool) or not isinstance(max_iterations,(int,np.integer)) or max_iterations<1 or
            not np.isfinite([rtol,atol]).all() or rtol<0 or atol<0 or rtol+atol<=0):
        raise ValueError("Invalid nonlinear solution controls.")
    free=np.setdiff1d(np.arange(nd),fixed)
    ref=x[pairs[:,1]]-x[pairs[:,0]]
    dofs=np.concatenate([d*pairs[:,0,None]+np.arange(d),d*pairs[:,1,None]+np.arange(d)],axis=1)
    lengths=np.linalg.norm(ref,axis=1)
    if not np.isfinite(lengths).all() or np.any(lengths<=0):raise ValueError("Zero or invalid initial member length.")
    # Assemble force and the consistent Hessian at the current displacement.
    def evaluate(u):
        q=u.reshape(x.shape); f=np.zeros(nd); K=np.zeros((nd,nd)); n=[]; eps=[]
        for k,(i,j) in enumerate(pairs):
            fe,ke,force,strain=corotational_truss_element(ref[k],ref[k]+q[j]-q[i],E[k],A[k])
            ix=dofs[k]; f[ix]+=fe;K[np.ix_(ix,ix)]+=ke;n.append(force);eps.append(strain)
        if not np.isfinite(f).all() or not np.isfinite(K).all():raise ValueError("Non-finite assembly.")
        return f,K,np.asarray(n),np.asarray(eps)
    def factor(K):
        if not free.size:return np.empty(0),np.empty((0,0))
        k=K[np.ix_(free,free)]; diag=np.diag(k)
        if np.any(diag <= 0):raise np.linalg.LinAlgError("Nonpositive tangent")
        scale=np.sqrt(diag); ks=k/scale[:,None]/scale
        L=np.linalg.cholesky(ks)
        if np.min(np.diag(L))<1e-6:raise np.linalg.LinAlgError("Near mechanism")
        return scale,L
    def norm(r):return float(np.max(np.abs(r))) if len(r) else 0.
    u=np.zeros(nd); path=[u.copy()]; residuals=[0.]; iterations=[0]
    state=evaluate(u)
    try:factor(state[1])
    except np.linalg.LinAlgError as exc:raise NonlinearConvergenceError("Initial tangent is unstable or singular.") from exc
    for step in range(1,steps+1):
        target=F*(step/steps); tolerance=atol+rtol*norm(target[free])
        for it in range(max_iterations+1):
            residual=target[free]-state[0][free]; error=norm(residual)
            if error<=tolerance:break
            if it==max_iterations:raise NonlinearConvergenceError(f"Iteration limit at load factor {step/steps:.6g}.")
            try:
                scale,L=factor(state[1]); delta=np.linalg.solve(L.T,np.linalg.solve(L,residual/scale))/scale
            except np.linalg.LinAlgError as exc:
                raise NonlinearConvergenceError(f"Unstable tangent at load factor {step/steps:.6g}.") from exc
            accepted=False
            for backtrack in range(24):
                trial=u.copy();trial[free]+=delta*2.**(-backtrack)
                try:
                    candidate=evaluate(trial);factor(candidate[1])
                except (ValueError,np.linalg.LinAlgError):continue
                if norm(target[free]-candidate[0][free])<error:
                    u,state=trial,candidate;accepted=True;break
            if not accepted:raise NonlinearConvergenceError(f"Cannot find a stable improving step at load factor {step/steps:.6g}.")
        path.append(u.copy());residuals.append(error);iterations.append(it)
    f,K,n,eps=state
    reaction=f-F
    return dict(displacements=u,reactions=reaction,axial_forces=n,axial_strains=eps,
                load_factors=np.linspace(0,1,steps+1),displacement_path=np.asarray(path),
                residual_norms=np.asarray(residuals),iterations=np.asarray(iterations))
