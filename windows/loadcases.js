"use strict";
// Independent load sets on a fixed planar model. Never modify the open sketch.
function loadCaseOf(model) {
  return { nodal:model.nodes.map(r=>r.slice(3)), distributed:model.edges.map(e=>e.slice(2)) };
}
function combinePlanarModel(base,cases,factors) {
  if (!Array.isArray(cases)||!cases.length||factors.length!==cases.length||
      !factors.every(Number.isFinite)) throw Error("Invalid load factors");
  const valid = (rows,n,d)=>Array.isArray(rows)&&rows.length===n&&rows.every(r=>Array.isArray(r)&&r.length===d&&r.every(Number.isFinite));
  for (const c of cases) if (!valid(c.nodal,base.nodes.length,3)||!valid(c.distributed,base.edges.length,2))
    throw Error("Invalid load case");
  const sum=(field,i,j)=>cases.reduce((a,c,k)=>a+factors[k]*c[field][i][j],0);
  return {...base,section:base.section.slice(),
    nodes:base.nodes.map((r,i)=>[...r.slice(0,3),...Array.from({length:3},(_,j)=>sum("nodal",i,j))]),
    edges:base.edges.map((r,i)=>[...r.slice(0,2),sum("distributed",i,0),sum("distributed",i,1)])};
}
function loadComboResults(base,cases,combinations,solver=solve) {
  const solutions=combinations.map(row=>solver(combinePlanarModel(base,cases,row)));
  if (!solutions.length) throw Error("No combinations");
  const envelope = rows => rows[0].map((_,i)=>{
    const x=rows.map(r=>r[i]);
    const lo=Math.min(...x),hi=Math.max(...x);
    return [lo,x.indexOf(lo)+1,hi,x.indexOf(hi)+1];
  });
  return {solutions,displacement:envelope(solutions.map(r=>r.u)),reaction:envelope(solutions.map(r=>r.R)),
    memberEnds:envelope(solutions.map(r=>r.members.flatMap(p=>[p.at(0),p.at(p.L)].flatMap(v=>[v.N,v.V,v.M]))))};
}

if (typeof module !== "undefined") module.exports={loadCaseOf,combinePlanarModel,loadComboResults};
else (() => {
  const d=panel("loadCasesDialog",T("ترکیب بارها","Load combinations"));
  $("loadCases").onclick=()=>{
    const base=structuredClone(m), initial=loadCaseOf(base);
    let cases=[initial,{nodal:initial.nodal.map(r=>r.map(()=>0)),distributed:initial.distributed.map(r=>r.map(()=>0))}];
    let combos=[[1,0],[0,1],[1,1]],selected=0,out=null;
    const mark=()=>{out=null;$("lcOutput").replaceChildren()};
    const num=(v,attrs)=>`<input type="number" step="any" value="${v}" required ${attrs}>`;
    d.innerHTML=closeButton+`<h2>${T("حالات بار و ترکیب خطی","Load cases and linear combinations")}</h2>
      <p>${T("مدل جاری ثابت می‌ماند. ضرایب را خودتان وارد کنید؛ کنترل آیین‌نامه انجام نمی‌شود.","The current model is held fixed. Enter your own factors; no design code check is performed.")}</p>
      <div class="row"><label>${T("حالت بار","Load case")} <select id="lcCase"></select></label>
      <button id="lcAddCase">+ ${T("حالت","Case")}</button><button id="lcAddCombo">+ ${T("ترکیب","Combination")}</button></div>
      <details open><summary>${T("بارهای گره‌ای و گسترده","Nodal and distributed loads")}</summary><div id="lcLoads"></div></details>
      <div id="lcFactors"></div><button id="lcRun" class="action">${T("محاسبه‌ی ترکیب‌ها","Solve combinations")}</button>
      <p id="lcError" role="status" class="error"></p><div id="lcOutput"></div>`;
    const rows=(labels,values,field)=>values.map((row,i)=>[labels[i],...row.map((v,j)=>num(v,`data-field="${field}" data-row="${i}" data-col="${j}"`))]);
    const rawTable=(headers,rs)=>'<div class="scrollTable" dir="ltr"><table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join("")+'</tr></thead><tbody>'+rs.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>';
    function inputs(){
      $("lcCase").innerHTML=cases.map((_,i)=>`<option value="${i}" ${i===selected?"selected":""}>C${i+1}</option>`).join("");
      const c=cases[selected];
      $("lcLoads").innerHTML=rawTable(["Node","Fx (kN)","Fy (kN)","Mz (kN·m)"],rows(base.nodes.map((_,i)=>nameOf(i)),c.nodal,"nodal"))+
        (base.kind==="truss"?"":rawTable(["Member","q0 (kN/m)","q1 (kN/m)"],rows(base.edges.map(e=>memberName(e)),c.distributed,"distributed")));
      if (base.kind==="truss") $("lcLoads").querySelectorAll('[data-col="2"]').forEach(el=>{el.disabled=true;});
      $("lcFactors").innerHTML=rawTable(["Combo",...cases.map((_,i)=>"C"+(i+1))],combos.map((r,i)=>["K"+(i+1),...r.map((v,j)=>num(v,`data-field="combo" data-row="${i}" data-col="${j}"`))]));
      $("lcAddCase").disabled=cases.length>=8;
      $("lcAddCombo").disabled=combos.length>=12;
    }
    const valid=()=>{const bad=d.querySelector("input:invalid");if(bad){bad.reportValidity();return false;}return true;};
    $("lcCase").onchange=()=>{if(!valid()){$("lcCase").value=selected;return;}selected=+$("lcCase").value;inputs();};
    $("lcAddCase").onclick=()=>{if(!valid())return;cases.push({nodal:initial.nodal.map(r=>r.map(()=>0)),distributed:initial.distributed.map(r=>r.map(()=>0))});combos.forEach(r=>r.push(0));selected=cases.length-1;mark();inputs();};
    $("lcAddCombo").onclick=()=>{if(!valid())return;combos.push(cases.map(()=>0));mark();inputs();};
    d.oninput=e=>{
      const {field,row,col}=e.target.dataset;
      if(!field)return;
      mark();
      if(!e.target.checkValidity())return;
      (field==="combo"?combos:cases[selected][field])[+row][+col]=e.target.valueAsNumber;
    };
    $("lcRun").onclick=()=>{
      if(!valid())return;
      mark();$("lcError").textContent="";
      try {
        out=loadComboResults(base,cases,combos);
        const peaks=out.solutions.map((r,i)=>["K"+(i+1),r.peaks.N,r.peaks.V,r.peaks.M,r.peaks.D,r.peaks.stress]);
        const dofNames=base.nodes.flatMap((_,i)=>["X","Y","Rz"].map(a=>nameOf(i)+" · "+a));
        const displacement=out.displacement.map((r,i)=>[dofNames[i],...r]);
        const reaction=out.reaction.map((r,i)=>[dofNames[i],...r]);
        const members=out.memberEnds.map((r,i)=>[memberName(base.edges[Math.floor(i/6)])+" · "+(Math.floor(i/3)%2+1)+" · "+["N","V","M"][i%3],...r]);
        const headings=["Response","Min","K","Max","K"];
        const sections=[
          [T("بیشینه‌های قدرمطلق","Absolute peaks"),["Combo","N (kN)","V (kN)","M (kN·m)","D (mm)","stress (MPa)"],peaks],
          [T("جابه‌جایی (m, rad)","Displacement (m, rad)"),headings,displacement],
          [T("واکنش (kN, kN·m)","Reaction (kN, kN·m)"),headings,reaction],
          [T("انتهای اعضا (kN, kN·m)","Member ends (kN, kN·m)"),headings,members]];
        $("lcOutput").innerHTML='<div class="row"><button id="lcReport">'+T("گزارش","Report")+'</button><button id="lcCsv">CSV ↓</button></div>'+sections.map(([label,h,r],i)=>`<details ${i===0?"open":""}><summary>${label}</summary><div dir="ltr" class="scrollTable">${table(h,r)}</div></details>`).join("");
        $("lcReport").onclick=()=>analysisReport("combinations",{
          title:T("حالات بار و ترکیب خطی","Load cases and linear combinations"),model:base,
          inputs:[["E (GPa)",base.section[0]],["A (cm²)",base.section[1]],...(base.kind==="truss"?[]:[["I (cm⁴)",base.section[2]],["c (mm)",base.section[3]]])],
          steps:["Fcomb = Σ γi Fi   ·   Kff uf = Ff",T("کمینه و بیشینه علامت‌دار و شماره ترکیب حاکم در هر مؤلفه ثبت شده است.","Signed minima/maxima and governing combination indices are reported per component.")],
          checks:[["Load cases",cases.length],["Combinations",combos.length]],
          sections:[["Geometry",T("هندسه و قیود","Geometry and restraints"),["Node","x (m)","y (m)","Fixed"],base.nodes.map(([x,y,k],i)=>[nameOf(i),x,y,["—","X Y","Y","X Y Rz","X"][k]])],
            ["Connectivity",T("اتصال اعضا","Member connectivity"),["Member","From","To"],base.edges.map(([a,b],i)=>[i+1,nameOf(a),nameOf(b)])],
            ["Nodal loads",T("حالات بار گره‌ای","Nodal load cases"),["Case","Node","Fx (kN)","Fy (kN)","Mz (kN·m)"],cases.flatMap((c,k)=>c.nodal.map((row,i)=>["C"+(k+1),nameOf(i),...row]))],
            ["Member loads",T("حالات بار گسترده","Distributed load cases"),["Case","Member","q0 (kN/m)","q1 (kN/m)"],cases.flatMap((c,k)=>c.distributed.map((row,i)=>["C"+(k+1),memberName(base.edges[i]),...row]))],
            ["Factors",T("ضرایب ترکیب","Combination factors"),["Combination","Case","Factor"],combos.flatMap((row,i)=>row.map((v,j)=>["K"+(i+1),"C"+(j+1),v]))],
            ...sections.map(([title,h,r],i)=>[["Peaks","Displacements","Reactions","Member ends"][i],title,h,r])],
          note:T("برهم‌نهی فقط برای مدل خطی با هندسه و قیود یکسان؛ ضرایب کاربر هستند و کنترل آیین‌نامه انجام نمی‌شود.","Superposition applies only to a linear model with unchanged geometry/restraints; user factors, no design-code check.")
        });
        $("lcCsv").onclick=()=>downloadFile("MechFEM-load-combinations.csv","\ufeff"+sections.map(([label,h,r])=>[label,h.join(","),...r.map(x=>x.join(","))].join("\n")).join("\n\n"),"text/csv");
      }catch(e){$("lcError").textContent=e.message;}
    };
    inputs();d.showModal();
  };
})();
