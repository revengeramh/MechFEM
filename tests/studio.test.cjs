// Run with node --test tests/studio.test.cjs, no npm dependencies.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const html = fs.readFileSync(path.join(__dirname, "../src/mechfem/studio.html"), "utf8");
const source = html.split("<script>")[1].split("let m,")[0];
const { solve, examples, node, bar, model, deformationMagnification, deformationPhase } = vm.runInNewContext(
  source + "\n({solve, examples, node, bar, model, deformationMagnification, deformationPhase})",
  {document: {getElementById: () => null}}
);
const close = (x, y) => assert.ok(Math.abs(x - y) < 1e-7, x + " differs from " + y);
test("Nine teaching models balance and recover end displacements", () => {
  assert.equal(examples.length, 9);
  for (const [, m] of examples) {
    const { members, applied, support, u } = solve(m);
    applied.forEach((f,i) => close(f + support[i], 0));
    for (const r of members) {
      close(r.at(r.L).ux, u[3*r.j]);
      close(r.at(r.L).uy, u[3*r.j+1]);
    }
  }
});
test("Simply supported center load", () => {
  const { R, peaks } = solve(examples[0][1]);
  close(R[1], 5);
  close(R[7], 5);
  close(peaks.M, 15);
  close(peaks.D, 1000 * 10 * 6**3 / (48 * 16000));
  close(peaks.stress, 18.75);
});
test("Cantilever", () => {
  const { R, peaks } = solve(examples[1][1]);
  close(R[2], 20);
  close(peaks.D, 1000 * 5 * 4**3 / (3 * 16000));
});
test("Uniform load recovers within-member displacement", () => {
  const { members, peaks } = solve(examples[2][1]);
  close(peaks.D, 1000 * 5 * 4 * 6**4 / (384 * 16000));
  close(members[0].at(3).V, 0);
  close(peaks.M, 18);
});
test("Triangular load yields correct centroid and shear root", () => {
  const { R, peaks } = solve(examples[3][1]);
  close(R[1], 6);
  close(R[4], 12);
  close(peaks.M, 4 * Math.sqrt(12));
});
test("Trapezoidal load unchanged by subdivision", () => {
  const a = solve(model("beam",[node(0,0,1),node(6,0,2)],[bar(0,1,2,8)]));
  const b = solve(model("beam",[node(0,0,1),node(2),node(6,0,2)],[bar(0,1,2,4),bar(1,2,4,8)]));
  close(a.R[1], 12);
  close(a.R[1], b.R[1]);
  close(a.members[0].at(2).uy,b.u[4]);
  close(a.peaks.M,b.peaks.M);
});
test("Truss member signs", () => {
  const { members } = solve(examples[6][1]);
  close(members[0].N, 4.5);
  close(members[1].N, -7.5);
});
test("Inclined frame under normal distributed load", () => {
  const { R } = solve(model("frame",[node(0,0,3),node(3,4)],[bar(0,1,2)]));
  close(R[0], -8);
  close(R[1], 6);
  close(R[2], 25);
});
test("Unstable or malformed models do not return results", () => {
  assert.throws(()=>solve(model("beam",[node(0,0,2),node(3,0,2)],[bar(0,1)])));
  assert.throws(()=>solve(model("truss",[node(0,0,1),node(3)],[bar(0,1)])));
  assert.throws(()=>solve(model("frame",[node(0,0,3),node(1)],[bar(0,1),bar(1,0)])));
});

test("Bridge example matches a section cut and virtual work at joint B", () => {
  const reference = examples.find(([title]) => title === "خرپای پل")[1];
  for (const h of [1, 1.5, 2]) {
    const input = structuredClone(reference);
    input.nodes[3][1] = input.nodes[4][1] = h;
    const { R, u, members } = solve(input);
    const diagonal = Math.hypot(1.5, h);
    const top = -15 * 6 / (4 * h); // kN
    const web = 15 * diagonal / (2 * h);
    const work = 3 * top ** 2 + 6 * (top / 2) ** 2 + 4 * web ** 2 * diagonal;
    close(R[1], 7.5);
    close(R[7], 7.5);
    close(members[6].N, top);
    close(1000 * u[4], -1000 * work / (15 * 1e6)); // mm, EA = 1e6 kN
  }
});

test("Sparse upper triangle reconstructs support and free DOF residuals", () => {
  for (const [, m] of examples) {
    const { stiffness, u, R, F, free } = solve(m);
    const residual = F.map(x => -x);
    for(const [i,j,x] of stiffness()){
      assert.ok(i<=j && x!==0);
      residual[i]+=x*u[j];
      if(j!==i) residual[j]+=x*u[i];
    }
    residual.forEach((r,i)=>close(r,R[i]));
    free.forEach(i=>close(residual[i],0));
  }
});
test("Repeated solves refresh loads, geometry, section, and supports", () => {
  const m = model("frame", [node(0,0,3),node(4,0,0,0,-1)], [bar(0,1)]);
  const d = solve(m).u[4];
  m.nodes[1][4] = -2;
  close(solve(m).u[4],2*d);
  m.edges[0] = bar(0,1,1);
  close(solve(m).R[1],6);
  m.edges[0] = bar(0,1);
  m.nodes[1][0] = 2;
  close(solve(m).u[4],d/4);
  m.section[2] *= 2;
  close(solve(m).u[4],d/8);
  m.nodes[1][2] = 2;
  close(solve(m).u[4],0);
  m.nodes[1][2] = 0;
  m.nodes[0][2] = 1;
  assert.throws(()=>solve(m));
});

test("Load combinations preserve source and compute signed governing load cases",()=>{
  const {loadCaseOf,combinePlanarModel,loadComboResults}=require("../windows/loadcases.js");
  const base=structuredClone(examples[0][1]),original=JSON.stringify(base);
  const a=loadCaseOf(base),b=loadCaseOf(base);
  b.nodal=b.nodal.map(row=>row.map(x=>-x/2));
  const result=loadComboResults(base,[a,b],[[1,0],[1.2,1.6],[0,2]],solve);
  close(result.solutions[0].R[1],5);
  close(result.solutions[1].R[1],2);
  close(result.solutions[2].R[1],-5);
  assert.equal(result.reaction[1][1],3);
  close(result.reaction[1][2],5);
  assert.equal(result.reaction[1][3],1);
  assert.equal(JSON.stringify(base),original);
  assert.throws(()=>combinePlanarModel(base,[a,b],[1,NaN]));
  assert.throws(()=>combinePlanarModel(base,[a,b],[1]));
});
test("Distributed load combinations preserve exact resultant and bending",()=>{
  const {loadCaseOf,loadComboResults}=require("../windows/loadcases.js");
  const base=model("beam",[node(0,0,1),node(6,0,2)],[bar(0,1,2,2)]);
  const a=loadCaseOf(base),b=loadCaseOf(base);b.distributed=[[4,4]];
  const r=loadComboResults(base,[a,b],[[1,1],[-1,0]],solve);
  close(r.solutions[0].R[1],18);
  close(r.solutions[0].peaks.M,27);
  close(r.solutions[1].R[1],-6);
});

test("Simply supported influence ordinates and exact moving train envelope",()=>{
  const {beamInfluence,movingLoadResponse,movingLoadEnvelope}=require("../windows/influence.js");
  const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);
  const a=beamInfluence(10,4,4,"before"),b=beamInfluence(10,4,4,"after");
  close(a[0],.6);close(a[1],.4);close(a[3],2.4);close(b[2]-a[2],1);
  const e=movingLoadEnvelope(10,5,[100,100],[0,2]);
  close(e[0].maximum,180);close(e[1].maximum,180);close(e[2].minimum,-80);close(e[2].maximum,80);close(e[3].maximum,400);
  for(let i=0;i<4;i++)for(const type of ["minimum","maximum"])close(movingLoadResponse(10,5,e[i][type+"_position"],[100,100],[0,2],e[i][type+"_side"])[i],e[i][type]);
  assert.deepEqual(movingLoadResponse(10,5,10,[1,1],[0,10]).slice(0,2),[1,1]);
  assert.throws(()=>movingLoadEnvelope(10,5,[100],[1]));
});

test("Stress-life log-log interpolation, Goodman and Miner damage",()=>{
  const {fatigueCurve,fatigueLife,fatigueDamage}=require("../windows/fatigue.js");
  const n=[1e4,1e5,1e6],s=[400,200,100],c=fatigueCurve(n,s),close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10*Math.max(1,Math.abs(b)),`${a} != ${b}`);
  assert.equal(fatigueLife(c,200),1e5);close(fatigueLife(c,Math.sqrt(400*200)),Math.sqrt(1e4*1e5));
  assert.equal(fatigueLife(c,0),Infinity);
  const r=fatigueDamage(n,s,[[200,0,20000],[100,0,100000]]);close(r.total_damage,.3);close(r.spectrum_repeats_to_unity,10/3);
  const g=fatigueDamage(n,s,[[160,100,50000],[200,-100,50000]],500);close(g.rows[0].equivalent_amplitude,200);close(g.total_damage,1);
  assert.throws(()=>fatigueLife(c,99));assert.throws(()=>fatigueDamage(n,s,[[100,1,1]]));assert.throws(()=>fatigueDamage(n,s,[[100,400,1]],500));
});

test("Reference library preserves units, strength bands, and rejects unsupported section transfer",()=>{
  const {catalogMaterial,catalogSection,applyCatalogSelection}=require("../windows/catalog.js");
  const s=catalogSection("IPE 200"),m=catalogMaterial("S355JR",16);
  assert.equal(m.yield_MPa,355);assert.equal(catalogMaterial("S355JR",16.01).yield_MPa,345);
  assert.throws(()=>catalogMaterial("EN AW-6082 T6 hollow extrusion",16));
  const old=[200,50,8000,100];assert.deepEqual(applyCatalogSelection(old,"frame",s,m).section,[210,28.5,1940,100]);
  assert.deepEqual(old,[200,50,8000,100]);assert.deepEqual(applyCatalogSelection(old,"beam",s,null,"minor").section,[200,28.5,142,50]);
  assert.throws(()=>applyCatalogSelection(old,"frame",catalogSection("UPN 200"),null,"minor"));
  assert.throws(()=>applyCatalogSelection([200,1,2,3,80,4],"frame3",catalogSection("SHS 150x150x5"),null));
  const sp=applyCatalogSelection([200,1,2,3,80,4],"frame3",s,m);assert.deepEqual(sp.section,[210,28.5,1940,142,210/2.6,6.92]);assert.equal(sp.density,7850);
});

test("SI and US customary unit conversion is dimension checked; model conversion round trips",()=>{
  const {convertEngineeringUnits:c,convertModelValue:m}=require("../windows/units.js");
  const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10*Math.max(1,Math.abs(b)),`${a} != ${b}`);
  close(c(1,"in","mm"),25.4);close(c(1,"ksi","MPa"),6.894757293168);close(c(1,"kip·ft","kN·m"),1.3558179483314004);
  close(c(1,"in⁴","mm⁴"),25.4**4);close(c(-40,"°F","°C"),-40);close(c(18,"Δ°F","Δ°C"),10);
  assert.throws(()=>c(1,"lbm","lbf"));assert.throws(()=>c(1,"°C","Δ°C"));assert.throws(()=>c(-1,"K","°C"));
  for(const key of ["length","force","moment","line","E","A","I","outer","density"])close(m(m(123.45,key,true),key,true,true),123.45);
  close(m(-2,"force",true,true),-8.896443230521);
});

test("Deformation display scale and phase have physical units and zero-state limits",()=>{
  close(deformationMagnification(.002,100,46,"auto",1),230);
  close(deformationMagnification(.002,100,46,"real",99),1);
  close(deformationMagnification(.002,100,46,"custom",25),25);
  close(deformationMagnification(0,100,46,"auto",1),1);
  close(deformationMagnification(.002,100,46,"custom",NaN),230);
  close(deformationPhase(0,1),0);
  close(deformationPhase(.5,1),1);
  close(deformationPhase(1,1),0);
  close(deformationPhase(.5,1,true),-1);
  close(deformationPhase(0,1,true),1);
});

test("Nominal section meshes preserve dimension, voids and local frame axes",()=>{
  const {matchingProfile,nominalProfileGeometry,sectionBasis}=require("../windows/profile.js");
  const {sections}=require("../src/mechfem/catalog.json");
  const area=tri=>Math.abs((tri[1][1]-tri[0][1])*(tri[2][2]-tri[0][2])-(tri[1][2]-tri[0][2])*(tri[2][1]-tri[0][1]))/2;
  for(const s of sections){
    const model={kind:"truss3",profile:s.name,section:[200,s.A_cm2,1,1,80,1]};
    assert.equal(matchingProfile(model).name,s.name);
    const mesh=nominalProfileGeometry(s),vertices=mesh.triangles.flat();
    assert.ok(vertices.every(v=>v.length===3&&v.every(Number.isFinite)));
    const bounds=j=>Math.max(...vertices.map(v=>v[j]))-Math.min(...vertices.map(v=>v[j]));
    close(bounds(1),s.b_mm/1000);close(bounds(2),s.h_mm/1000);
    const {b_mm:b,h_mm:h,tw_mm:w,tf_mm:f}=s;
    const expected=(s.family==="SHS"?b*h-(b-2*w)*(h-2*f):s.family==="CHS"?Math.PI*((h/2)**2-(h/2-w)**2):2*b*f+w*(h-2*f))*1e-6;
    const cap=mesh.triangles.filter(tri=>tri.every(v=>v[0]===0)).reduce((sum,t)=>sum+area(t),0);
    assert.ok(Math.abs(cap/expected-1)<.002);
    assert.equal(mesh.loops.length,["SHS","CHS"].includes(s.family)?2:1);
    model.section[1]*=1.1;assert.equal(matchingProfile(model),null);
  }
  assert.deepEqual(sectionBasis([0,0,0],[1,0,0]),[[1,0,0],[0,1,0],[0,0,1]]);
  assert.deepEqual(sectionBasis([0,0,0],[0,0,1]),[[0,0,1],[1,0,0],[0,1,0]]);
  assert.equal(sectionBasis([0,0,0],[0,0,0]),null);
  const frame={kind:"frame3",profile:"IPE 200",section:[200,28.5,1940,142,77,6.92]};
  assert.equal(matchingProfile(frame).name,"IPE 200");
  frame.section[2]=1941;assert.equal(matchingProfile(frame),null);
});

test("Live member stress matches independent cantilever mechanics at several stations and signs",()=>{
  const {memberPoint}=require("../windows/strength.js");
  for(const length of [1,2.4,5])for(const P of [-12,7]){
    const b=100,h=200,A=b*h,I=b*h**3/12,c=h/2;
    const m=model("frame",[node(0,0,3),node(length,0,0,4,P)],[bar(0,1)]);
    m.section=[200,A/100,I/10000,c];
    const r=solve(m).members[0];
    for(const fraction of [.1,.5,.9]){
      const x=length*fraction,f=r.at(x);
      // Negative global Fy means downward; local diagram V is opposite the
      // applied end-force sign, and M is Fy times the remaining span.
      close(f.N,4);close(f.V,-P);close(f.M,P*(length-x));
      const o=memberPoint("frame",m.section,f,100,false,0);
      close(o.sx,4000/A-P*(length-x)*1e6*c/I);close(o.shear,0);
      const mid=memberPoint("frame",m.section,f,0,true,0);
      close(mid.sx,4000/A);close(mid.shear,1500*P/A);
    }
  }
});
