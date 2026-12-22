"use strict";
// Units inside the section calculations: N, mm, MPa.
const Strength = (() => {
  const pi = Math.PI;
  function requireValue(test, key = "range") {
    if (!test) throw Error(key);
  }
  function stress(x, y, t, angle, S) {
    const c = (x + y) / 2,
      d = (x - y) / 2,
      r = Math.hypot(d, t),
      a = (angle * pi) / 90,
      h = d * Math.cos(a) + t * Math.sin(a),
      v = t * Math.cos(a) - d * Math.sin(a),
      p = c + r,
      q = c - r,
      vm = Math.hypot(c, Math.sqrt(3) * r),
      tr = Math.max(p, 0) - Math.min(q, 0);
    return {
      c,
      r,
      p,
      q,
      principal: r ? (Math.atan2(t, d) * 90) / pi : null,
      xp: c + h,
      yp: c - h,
      tp: v,
      absolute: tr / 2,
      vm,
      tr,
      nVM: vm ? S / vm : Infinity,
      nT: tr ? S / tr : Infinity,
    };
  }
  function section({ shape, b, h, D, d, tw, tf }) {
    let A, Ix, Iy, cy, width, height;
    const rect = (a, b) => (a * b ** 3) / 12;
    if (shape === "round") {
      requireValue(D > d, "diameter");
      A = (pi * (D ** 2 - d ** 2)) / 4;
      Ix = Iy = (A * (D ** 2 + d ** 2)) / 16;
      cy = D / 2;
      width = height = D;
    } else {
      width = b;
      height = h;
      cy = h / 2;
      if (shape === "rect") {
        A = b * h;
        Ix = rect(b, h);
        Iy = rect(h, b);
      } else if (shape === "box" || shape === "i") {
        requireValue(b > (shape === "box" ? 2 : 1) * tw && h > 2 * tf, "wall");
        const w = shape === "box" ? 2 * tw : tw,
          H = h - 2 * tf;
        A = 2 * b * tf + w * H;
        Ix = 2 * (rect(b, tf) + b * tf * ((h - tf) / 2) ** 2) + rect(w, H);
        Iy = 2 * rect(tf, b) + (shape === "box" ? 2 * (rect(H, tw) + tw * H * ((b - tw) / 2) ** 2) : rect(H, w));
      } else {
        requireValue(b > tw && h > tf, "wall");
        const H = h - tf;
        A = b * tf + tw * H;
        cy = (b * tf * (h - tf / 2) + (tw * H ** 2) / 2) / A;
        Ix = rect(b, tf) + b * tf * (h - tf / 2 - cy) ** 2 + rect(tw, H) + tw * H * (H / 2 - cy) ** 2;
        Iy = rect(tf, b) + rect(H, tw);
      }
    }
    return {
      area: A,
      cx: width / 2,
      cy,
      Ix,
      Iy,
      top: Ix / (height - cy),
      bottom: Ix / cy,
      rx: Math.sqrt(Ix / A),
      ry: Math.sqrt(Iy / A),
      polar: Ix + Iy,
    };
  }
  function solve(mode, f) {
    for (const [k, v] of Object.entries(f)) {
      if (k === "shape") continue;
      requireValue(Number.isFinite(v) && Math.abs(v) <= 1e10);
      if (["S", "G", "E", "b", "h", "tw", "tf", "D", "L", "A", "R", "wall"].includes(k)) requireValue(v > 0);
      if (k === "d" || k === "pressure") requireValue(v >= 0);
      if (k === "nu") requireValue(v > -1 && v < 0.5);
    }
    if (mode === "section") return section(f);
    const { x, y, t, angle, S, E, nu, N, V, M, T, L, A, G, D, d, alpha, dt, b, h } = f;
    let out = {},
      state;
    if (mode === "stress") {
      state = [x, y, t];
      out = { ex: (1000 * (x - nu * y)) / E, ey: (1000 * (y - nu * x)) / E, gxy: (2000 * t * (1 + nu)) / E };
    } else if (mode === "strain") {
      const k = E / (1000 * (1 - nu ** 2));
      state = [k * (f.ex + nu * f.ey), k * (f.ey + nu * f.ex), (E * f.gxy) / (2000 * (1 + nu))];
    } else if (mode === "shaft") {
      const { area, polar: J } = section({ shape: "round", D, d });
      const twist = (T * 1e6 * L * 1000) / (G * 1000 * J),
        tau = (T * 1e6 * D) / (2 * J);
      const normal = (N * 1000) / area - (M * 1e6 * D) / J;
      out = { area, J, tau, twist, degrees: (twist * 180) / pi, opposite: (N * 1000) / area + (M * 1e6 * D) / J };
      const bottom = stress(out.opposite, 0, tau, angle, S);
      out.lowerVM = bottom.vm;
      out.lowerTr = bottom.tr;
      state = [normal, 0, tau];
    } else if (mode === "thermal") {
      const mech = (1000 * N) / A,
        thermal = alpha * dt * 1e-6,
        restraint = (-E * 1000 * thermal * f.lock) / 100;
      requireValue(f.lock >= 0 && f.lock <= 100);
      out = {
        mech,
        free: thermal * L * 1000,
        restraint,
        reaction: (restraint * A) / 1000,
        delta: L * 1000 * (mech / (E * 1000) + thermal * (1 - f.lock / 100)),
      };
      state = [mech + restraint, 0, 0];
    } else if (mode === "beam") {
      requireValue(Math.abs(f.z) <= 100);
      const area = b * h,
        Ix = (b * h ** 3) / 12,
        z = (f.z * h) / 200,
        axial = (N * 1000) / area,
        edge = (M * 1e6 * h) / (2 * Ix),
        peak = (1500 * V) / area;
      out = { area, Ix, zmm: z, upper: axial - edge, lower: axial + edge, peak };
      state = [axial - (M * 1e6 * z) / Ix, 0, -peak * (1 - (f.z / 100) ** 2)];
    } else if (mode === "vessel") {
      requireValue(f.R >= 10 * f.wall, "thin");
      const hoop = (f.pressure * f.R) / f.wall;
      state = [hoop, hoop / 2, 0];
      out = { changeR: (f.R * (hoop - (nu * hoop) / 2)) / (E * 1000), delta: (L * (hoop / 2 - nu * hoop)) / E };
    } else throw Error("mode");
    return { ...out, sx: state[0], sy: state[1], shear: state[2], ...stress(...state, angle, S) };
  }
  // Recover a local plane-stress state directly from planar solver forces.
  // Shared section units are cm², cm⁴, mm; member forces are kN, kN·m.
  function memberPoint(kind, properties, force, height, rectangle, angle, yieldStrength = null) {
    const [,areaCm2,inertiaCm4,outer]=properties;
    requireValue(["beam","frame","truss"].includes(kind)&&[areaCm2,inertiaCm4,outer,force.N,force.V,force.M,height,angle].every(Number.isFinite));
    requireValue(areaCm2>0&&inertiaCm4>0&&outer>0&&Math.abs(height)<=100);
    requireValue(yieldStrength===null||(Number.isFinite(yieldStrength)&&yieldStrength>0));
    const area=areaCm2*100,inertia=inertiaCm4*10000,h=2*outer,b=area/h;
    const matches=Math.abs(b*h**3/12/inertia-1)<=1e-6;
    let sx=force.N*1000/area, shear=0;
    if(kind!=="truss"){
      requireValue(rectangle?matches:Math.abs(height)===100,"sectionGeometry");
      sx-=force.M*1e6*outer*height/(100*inertia);
      if(rectangle)shear=-1500*force.V/area*(1-(height/100)**2);
    }
    const o=stress(sx,0,shear,angle,yieldStrength??1);
    requireValue(Number.isFinite(sx)&&Number.isFinite(shear)&&Object.entries(o).every(([k,v])=>v===null||Number.isFinite(v)||(["nVM","nT"].includes(k)&&v===Infinity)));
    const axial=force.N*1000/area, bending=kind==="truss"?0:force.M*1e6*outer/inertia;
    requireValue([axial-bending,axial+bending].every(Number.isFinite)&&(!rectangle||Number.isFinite(1500*force.V/area)));
    return {sx,sy:0,shear,...o,normalTop:axial-bending,normalBottom:axial+bending,
      peakShear:kind==="truss"?0:rectangle?-1500*force.V/area:null,nVM:yieldStrength===null?null:o.nVM,nT:yieldStrength===null?null:o.nT,
      rectangularMatch:matches,width:b,height:h};
  }
  return { solve, stress, section, memberPoint };
})();
if (typeof module !== "undefined") module.exports = Strength;
