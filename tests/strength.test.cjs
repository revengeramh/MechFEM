const { solve, stress, section } = require("../windows/strength.js");
const test = require("node:test"),
  assert = require("node:assert/strict");
const near = (x, y) =>
  assert.ok(Math.abs(x - y) < 1e-8 * Math.max(1, Math.abs(y)), x + " ≠ " + y);
const base = { S: 250, angle: 0 };
test("Mohr circle and rotation onto principal axes", () => {
  const r = stress(80, 20, 40, 45, 250);
  near(r.c, 50);
  near(r.r, 50);
  near(r.p, 100);
  near(r.q, 0);
  near(r.vm, 100);
  near(r.nT, 2.5);
  near(r.xp, 90);
  near(r.tp, -30);
  const p = stress(80, 20, 40, r.principal, 250);
  near(p.tp, 0);
  near(p.xp, 100);
});
test("Plane stress includes a third, zero principal stress", () => {
  for (const x of [-100, 100]) {
    const r = stress(x, x, 0, 15, 250);
    near(r.tr, 100);
    near(r.absolute, 50);
    near(r.vm, 100);
    assert.equal(r.principal, null);
  }
  near(stress(0, 0, 100, 0, 250).vm, 100 * Math.sqrt(3));
  assert.equal(stress(0, 0, 0, 0, 250).nVM, Infinity);
});
test("Hooke law round trip with engineering shear strain", () => {
  const f = { ...base, E: 200, nu: 0.3, x: 80, y: 20, t: 40 };
  const { ex, ey, gxy } = solve("stress", f);
  near(ex, 370);
  near(ey, -20);
  near(gxy, 520);
  const a = solve("strain", { ...base, E: 200, nu: 0.3, ex, ey, gxy });
  near(a.sx, 80);
  near(a.sy, 20);
  near(a.shear, 40);
});
test("Hollow shaft and combined surface stress", () => {
  const f = { ...base, D: 50, d: 30, G: 80, L: 2, T: 1, N: 0, M: 1 };
  const a = solve("shaft", f),
    J = (Math.PI * (50 ** 4 - 30 ** 4)) / 32;
  near(a.tau, 25e6 / J);
  near(a.twist, 2e9 / (80000 * J));
  near(a.sx, -2 * a.tau);
  near(a.vm, Math.sqrt(7) * a.tau);
  assert.throws(() => solve("shaft", { ...f, d: 50 }));
});
test("Thermal restraint and independent preload", () => {
  const f = { ...base, N: 0, A: 1000, E: 200, alpha: 12, dt: 40, L: 2 };
  near(solve("thermal", { ...f, lock: 0 }).delta, 0.96);
  const a = solve("thermal", { ...f, lock: 100 });
  near(a.delta, 0);
  near(a.sx, -96);
  near(a.reaction, -96);
  near(solve("thermal", { ...f, lock: 50, N: 48 }).sx, 0);
});
test("Rectangular beam shear and bending limits", () => {
  const f = { ...base, b: 100, h: 200, N: 0, V: 20, M: 10 };
  near(solve("beam", { ...f, z: 0 }).shear, -1.5);
  const a = solve("beam", { ...f, z: 100 });
  near(a.sx, -15);
  near(a.shear, 0);
  near(a.lower, 15);
});
test("Tube, box, I and T properties", () => {
  near(section({ shape: "round", D: 20, d: 0 }).polar, Math.PI * 5000);
  const f = { b: 100, h: 200, tw: 10, tf: 20 };
  for (const shape of ["box", "i"]) {
    const a = section({ ...f, shape });
    near(a.Ix, (100 * 200 ** 3 - (shape === "i" ? 90 : 80) * 160 ** 3) / 12);
    near(
      a.Iy,
      (40 * 100 ** 3 + 160 * (shape === "i" ? 10 ** 3 : 100 ** 3 - 80 ** 3)) /
        12,
    );
  }
  const t = section({ ...f, shape: "tee" });
  near(t.cy, (2000 * 190 + 1800 * 90) / 3800);
  assert.throws(() => section({ ...f, shape: "box", tw: 50 }));
});
test("Closed thin cylinder and limits", () => {
  const f = { ...base, pressure: 2, R: 400, wall: 8, L: 2, E: 200, nu: 0.3 };
  const a = solve("vessel", f);
  near(a.sx, 100);
  near(a.sy, 50);
  near(a.delta, 0.2);
  near(a.changeR, 0.17);
  assert.throws(() => solve("vessel", { ...f, wall: 50 }));
  assert.throws(() => solve("vessel", { ...f, nu: 0.5 }));
});
test("Contextual member stress uses signed solved forces and section units without guessing shear",()=>{
  const {memberPoint}=require("../windows/strength.js");
  const section=[200,200,6666.666666666667,100],force={N:20,V:20,M:10};
  const top=memberPoint("frame",section,force,100,false,0);
  near(top.sx,-14);near(top.shear,0);assert.equal(top.nVM,null);
  const mid=memberPoint("frame",section,force,0,true,45,250);
  near(mid.sx,1);near(mid.shear,-1.5);near(mid.vm,Math.sqrt(1+3*1.5**2));
  near(mid.nVM,250/mid.vm);
  assert.throws(()=>memberPoint("frame",section,force,0,false,0),/sectionGeometry/);
  assert.throws(()=>memberPoint("frame",[200,200,5000,100],force,0,true,0),/sectionGeometry/);
  const tr=memberPoint("truss",section,force,50,false,0);near(tr.sx,1);near(tr.shear,0);
});
