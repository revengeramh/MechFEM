"use strict";
// Catalog-only geometry. Dimensions are nominal; rolled corner radii and
// channel flange taper are not supplied by the reference records.
const profileCatalog=typeof module!=="undefined"?require("../src/mechfem/catalog.json"):engineeringCatalog;
function matchingProfile(model) {
  if(!model||!["frame3","truss3"].includes(model.kind)||typeof model.profile!=="string"||!Array.isArray(model.section))return null;
  const s=profileCatalog.sections.find(r=>r.name===model.profile);
  if(!s)return null;
  const equals=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=1e-8*Math.max(Math.abs(a),Math.abs(b),1e-12);
  if(!equals(model.section[1],s.A_cm2))return null;
  if(model.kind==="frame3"&&(!s.minor_symmetric||s.J_cm4===null||!equals(model.section[2],s.Iy_cm4)||!equals(model.section[3],s.Iz_cm4)||!equals(model.section[5],s.J_cm4)))return null;
  return s;
}
function cross3(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
function normalized3(v){const n=Math.hypot(...v);return n?v.map(x=>x/n):null;}
function sectionBasis(a,b) {
  const x=normalized3(b.map((v,i)=>v-a[i]));if(!x)return null;
  const y=normalized3(cross3(Math.abs(x[2])<.999999?[0,0,1]:[0,1,0],x));
  return [x,y,cross3(x,y)];
}
// A unit-length extrusion mesh in [axial fraction, local y (m), local z (m)].
// With cap quads and only exterior/hole boundaries, no interior duplicate walls.
function nominalProfileGeometry(s) {
  const h=s.h_mm/1000,b=s.b_mm/1000,w=s.tw_mm/1000,f=s.tf_mm/1000;
  if(![h,b,w,f].every(v=>Number.isFinite(v)&&v>0))throw Error("Invalid profile geometry");
  const rect=(y0,z0,y1,z1)=>[[y0,z0],[y1,z0],[y1,z1],[y0,z1]];
  let caps=[],loops=[];
  const bottom=-h/2,top=h/2,left=-b/2,right=b/2;
  if(["IPE","HEB"].includes(s.family)){
    if(2*f>=h||w>=b)throw Error("Invalid I profile");
    caps=[rect(left,bottom,right,bottom+f),rect(-w/2,bottom+f,w/2,top-f),rect(left,top-f,right,top)];
    loops=[[[left,bottom],[right,bottom],[right,bottom+f],[w/2,bottom+f],[w/2,top-f],[right,top-f],[right,top],[left,top],[left,top-f],[-w/2,top-f],[-w/2,bottom+f],[left,bottom+f]]];
  }else if(s.family==="UPN"){
    if(2*f>=h||w>=b)throw Error("Invalid channel");
    caps=[rect(left,bottom,right,bottom+f),rect(left,bottom+f,left+w,top-f),rect(left,top-f,right,top)];
    loops=[[[left,bottom],[right,bottom],[right,bottom+f],[left+w,bottom+f],[left+w,top-f],[right,top-f],[right,top],[left,top]]];
    // Center at the centroid of the idealized sharp-corner channel, not the
    // bounding box. The actual rolled centroid differs due to fillets/taper.
    const areas=[b*f,w*(h-2*f),b*f],cy=areas[1]*(left+w/2)/areas.reduce((a,v)=>a+v,0);
    for(const a of [...caps,...loops])for(const point of a)point[0]-=cy;
  }else if(s.family==="SHS"){
    if(2*w>=b||2*f>=h)throw Error("Invalid hollow profile");
    caps=[rect(left,bottom,right,bottom+f),rect(left,bottom+f,left+w,top-f),rect(right-w,bottom+f,right,top-f),rect(left,top-f,right,top)];
    loops=[rect(left,bottom,right,top),rect(left+w,bottom+f,right-w,top-f).reverse()];
  }else if(s.family==="CHS"){
    const ro=h/2,ri=ro-w;if(!(ri>0)||Math.abs(h-b)>1e-9)throw Error("Invalid circular hollow profile");
    const circle=r=>Array.from({length:64},(_,i)=>[r*Math.cos(i*Math.PI/32),r*Math.sin(i*Math.PI/32)]);
    const outer=circle(ro),inner=circle(ri);
    caps=outer.map((p,i)=>[p,outer[(i+1)%outer.length],inner[(i+1)%outer.length],inner[i]]);
    loops=[outer,inner.slice().reverse()];
  }else throw Error("Unsupported profile family");
  const triangles=[];
  function quad(a,b,c,d){triangles.push([a,b,c],[a,c,d]);}
  for(const [a,b,c,d] of caps){
    quad([0,...d],[0,...c],[0,...b],[0,...a]);
    quad([1,...a],[1,...b],[1,...c],[1,...d]);
  }
  for(const loop of loops)for(let i=0;i<loop.length;i++){
    const a=loop[i],b=loop[(i+1)%loop.length];quad([0,...a],[0,...b],[1,...b],[1,...a]);
  }
  return {triangles,loops};
}
if(typeof module!=="undefined")module.exports={matchingProfile,nominalProfileGeometry,sectionBasis};
