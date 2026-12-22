"use strict";
// Exact, quasi-static simply supported beam; no dynamic/design-code factors.
const influenceKeys=["reaction_left","reaction_right","shear","moment"];
function influenceGeometry(L,x) {
  if(!Number.isFinite(L)||!Number.isFinite(x)||!(0<x&&x<L)) throw Error("Section must be strictly inside a finite span");
}
function beamInfluence(L,x,z,side="after") {
  influenceGeometry(L,x);
  if(!Number.isFinite(z)||!["before","after"].includes(side)) throw Error("Invalid load position or side");
  if(z<0||z>L)return [0,0,0,0];
  const a=(L-z)/L;
  const left=side==="before"?z<=x:z<x;
  return [a,z/L,left?-z/L:a,z<=x?z*((L-x)/L):x*a];
}
function trainGeometry(L,x,loads,offsets) {
  influenceGeometry(L,x);
  if(!Array.isArray(loads)||!Array.isArray(offsets)||!loads.length||loads.length!==offsets.length||
    ![...loads,...offsets].every(v=>Number.isFinite(v)&&v>=0)||Math.min(...offsets)!==0) throw Error("Axle loads and offsets must be nonnegative; at least one offset must be zero");
  const cuts=offsets.map(v=>v+x), ends=offsets.map(v=>v+L);
  if(ends.some((v,i)=>!Number.isFinite(v)||v<=cuts[i]||cuts[i]<=offsets[i]))throw Error("Axle offsets exceed coordinate precision");
  return {L,x,loads,offsets,cuts,ends};
}
function trainValues(g,s,side) {
  if(!Number.isFinite(s)||!["before","at","after"].includes(side))throw Error("Invalid train position or side");
  const {L,x,loads,offsets,cuts,ends}=g,out=[0,0,0,0];
  for(let i=0;i<loads.length;i++){
    const active=side==="before"?s>offsets[i]&&s<=ends[i]:side==="after"?s>=offsets[i]&&s<ends[i]:s>=offsets[i]&&s<=ends[i];
    if(!active)continue;
    const z=Math.min(L,Math.max(0,s-offsets[i])),a=(L-z)/L;
    const left=side==="before"?s<=cuts[i]:s<cuts[i];
    [a,z/L,left?-z/L:a,z<=x?z*((L-x)/L):x*a].forEach((v,j)=>out[j]+=v*loads[i]);
  }
  if(!out.every(Number.isFinite))throw Error("Non-finite response");
  return out;
}
function movingLoadResponse(L,x,s,loads,offsets,side="at") {
  return trainValues(trainGeometry(L,x,loads,offsets),s,side);
}
function movingLoadEnvelope(L,x,loads,offsets) {
  const g=trainGeometry(L,x,loads,offsets),events=[...new Set([...g.offsets,...g.cuts,...g.ends])].sort((a,b)=>a-b);
  const out=influenceKeys.map(()=>({minimum:Infinity,maximum:-Infinity}));
  for(const side of ["before","at","after"])for(const s of events)trainValues(g,s,side).forEach((v,j)=>{
    const r=out[j];
    if(v<r.minimum)Object.assign(r,{minimum:v,minimum_position:s,minimum_side:side});
    if(v>r.maximum)Object.assign(r,{maximum:v,maximum_position:s,maximum_side:side});
  });
  return out;
}
if(typeof module!=="undefined")module.exports={beamInfluence,movingLoadResponse,movingLoadEnvelope};
else (()=>{
  const d=panel("influenceDialog",T("خط تأثیر و بار متحرک","Influence lines & moving loads"));
  $("influence").onclick=()=>{
    d.innerHTML=closeButton+`<h2>${T("خط تأثیر تیر ساده","Simply supported beam influence lines")}</h2>
      <p>${T("تیر مستقیم با تکیه‌گاه ساده و بارهای متمرکز رو به پایین؛ بدون اثر دینامیکی یا کنترل آیین‌نامه. مستقل از مدل جاری.","Straight simply supported beam with downward point loads; no dynamic effects or design-code checks. Independent of the current sketch.")}</p>
      <div class="fields"><label>${T("دهانه","Span")} (m)<input id="infL" type="number" min="0" step="any" value="10" required></label>
      <label>${T("محل مقطع از چپ","Section from left")} (m)<input id="infX" type="number" step="any" value="5" required></label>
      <label>${T("بار محورها؛ با کاما جدا کنید","Axle loads, comma-separated")} (kN)<input id="infLoads" value="100,100" required></label>
      <label>${T("فاصله از محور پیشرو","Offsets behind leading axle")} (m)<input id="infOffsets" value="0,2" required></label></div>
      <button id="infRun" class="action">${T("محاسبه","Calculate")}</button><p id="infError" role="status" class="error"></p><div id="infOut"></div>`;
    const parse=id=>$(id).value.split(/[,،]/).map(s=>s.trim()===""?NaN:Number(s));
    const labels=["Rᴀ","Rʙ","V","M"], units=["kN","kN","kN","kN·m"];
    const invalidate=()=>{$("infOut").replaceChildren();$("infError").textContent="";};
    for(const id of ["infL","infX","infLoads","infOffsets"])$(id).oninput=invalidate;
    $("infRun").onclick=()=>{
      invalidate();
      try {
        const L=$("infL").valueAsNumber,x=$("infX").valueAsNumber,loads=parse("infLoads"),offsets=parse("infOffsets");
        if(loads.length>100)throw Error("Maximum 100 axles");
        const env=movingLoadEnvelope(L,x,loads,offsets),end=L+Math.max(...offsets),g=trainGeometry(L,x,loads,offsets);
        const rows=env.map((r,j)=>[labels[j]+" ("+units[j]+")",r.minimum,r.minimum_position,r.minimum_side,r.maximum,r.maximum_position,r.maximum_side]);
        const headers=["Response","Min","Lead (m)","Side","Max","Lead (m)","Side"];
        const sample=[0,x,x,L],values=sample.map((z,i)=>beamInfluence(L,x,z,i===1?"before":"after"));
        const charts=labels.map((label,j)=>{
          const ymax=Math.max(1e-12,...values.map(v=>Math.abs(v[j]))),X=z=>40+600*z/L,Y=v=>75-55*v/ymax;
          const points=sample.map((z,i)=>`${X(z)},${Y(values[i][j])}`).join(" ");
          return `<div><b>${label} (${j===3?"m":"1"})</b><svg viewBox="0 0 680 150" role="img" aria-label="${label} influence line"><path d="M40 75H640 M40 10V130" stroke="currentColor" fill="none" opacity=".55"/><polyline points="${points}" fill="none" stroke="var(--accent,#13837b)" stroke-width="3"/><text x="40" y="145" fill="currentColor">0</text><text x="620" y="145" fill="currentColor">${fmt(L)} m</text><text x="40" y="15" fill="currentColor">+${fmt(ymax)}</text><text x="40" y="130" fill="currentColor">−${fmt(ymax)}</text></svg></div>`;
        }).join("");
        $("infOut").innerHTML=`<h3>${T("خطوط تأثیر برای بار واحد","Unit-load influence lines")}</h3><div dir="ltr">${charts}</div>
          <h3>${T("کمینه و بیشینه‌ی دقیق در کل عبور","Exact extrema over full crossing")}</h3><p>${T("Before و After حد چپ و راست در رویداد عبور بار هستند.","Before/after denote the one-sided limits at load events.")}</p><div dir="ltr" class="scrollTable" id="infEnvelope">${table(headers,rows)}</div>
          <label>${T("موقعیت محور پیشرو","Leading axle position")} (m)<input id="infPosition" type="range" min="0" max="${end}" step="any" value="${x}"></label><p id="infReading" dir="ltr"></p><button id="infReport">${T("گزارش","Report")}</button><button id="infCsv">CSV ↓</button>`;
        const read=()=>{const s=$("infPosition").valueAsNumber,v=trainValues(g,s,"at");$("infReading").textContent=fmt(s)+" m · "+v.map((a,j)=>labels[j]+" = "+fmt(a)+" "+units[j]).join(" · ");};
        $("infPosition").oninput=read;read();
        $("infReport").onclick=()=>analysisReport("influence",{
          title:T("خطوط تأثیر و بار متحرک","Influence lines and moving loads"),model:{kind:T("تیر دو سر ساده","Simply supported beam")},
          inputs:[["Span (m)",L],["Section from left (m)",x]],
          steps:[T("رویدادهای ورود/خروج و عبور از مقطع شامل هر دو حد یک‌طرفه بررسی می‌شوند.","Entry, exit and section-crossing events include both one-sided limits."),"RA = (L − z)/L; RB = z/L"],
          checks:[["Leading axle (m)",$("infPosition").valueAsNumber],...trainValues(g,$("infPosition").valueAsNumber,"at").map((v,j)=>[labels[j]+" ("+units[j]+")",v])],
          sections:[["Axles",T("بار محورها","Axles"),["Axle","Load (kN)","Offset (m)"],loads.map((v,i)=>[i+1,v,offsets[i]])],
            ["Influence",T("رویدادهای خط تأثیر واحد","Unit-load influence events"),["z (m)","Side","RA","RB","V","M (m)"],sample.map((v,i)=>[v,i===1?"before":"after",...values[i]])],
            ["Envelope",T("پوش دقیق پاسخ","Exact response envelope"),headers,rows]],
          note:T("بارهای نقطه‌ای شبه‌استاتیکی؛ دینامیک، ضربه و کنترل آیین‌نامه مستثنی.","Quasi-static point loads; dynamics, impact and design-code checks are excluded."),
          figures:[["#infOut svg[aria-label='V influence line']","V"],["#infOut svg[aria-label='M influence line']","M"]]
        });
        $("infCsv").onclick=()=>downloadFile("MechFEM-moving-load.csv","\ufeff"+[headers,...rows].map(r=>r.join(",")).join("\n"),"text/csv");
      }catch(e){$("infError").textContent=e.message;}
    };
    d.showModal();$("infRun").click();
  };
})();
