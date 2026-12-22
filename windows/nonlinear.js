"use strict";
(() => {
  const d=panel("nonlinearDialog",T("خرپای غیرخطی","Nonlinear truss"));
  let ticket=0;
  const example=()=>({kind:"truss",nodes:[[-1,0,1,0,0,0],[1,0,1,0,0,0],[0,.3,0,0,-5,0]],edges:[[0,2,0,0],[1,2,0,0]],section:[10,1,1,1]});
  $("nonlinear").onclick=()=>{
    ++ticket;
    d.innerHTML=closeButton+`<h2>${T("تحلیل غیرخطی هندسی خرپا","Geometrically nonlinear truss")}</h2>
      <p>${T("خرپای دوبعدی با مفصل ایده‌آل، چرخش بزرگ و قانون الاستیک محوری. مسیر پایدار با بار ثابت‌جهت؛ بدون عبور از نقطه‌ی حدی، کمانش موضعی یا بررسی تسلیم.","Planar pin-jointed bars with large rotations and elastic axial law. Stable path under fixed-direction loads only; no limit-point crossing, member buckling or yield checks.")}</p>
      <div class="row"><label>${T("مدل","Model")} <select id="nlCase"><option value="example">${T("مثال دو عضو متقارن","Two-bar example")}</option><option value="sketch">${T("خرپای ترسیم‌شده","Current truss sketch")}</option></select></label>
      <label>${T("گام بار","Load increments")} <input id="nlSteps" type="number" min="1" max="100" step="1" value="20"></label></div>
      <button id="nlRun" class="action">${T("حل غیرخطی","Solve nonlinear")}</button><p class="error" role="status" id="nlError"></p><div id="nlOut"></div>`;
    const invalidate=()=>{++ticket;$("nlOut").replaceChildren();$("nlError").textContent="";$("nlRun").disabled=false;};
    $("nlCase").onchange=invalidate;$("nlSteps").oninput=invalidate;
    $("nlRun").onclick=async()=>{
      invalidate();const id=ticket,model=$("nlCase").value==="example"?example():structuredClone(m),steps=$("nlSteps").valueAsNumber;
      if(model.kind!=="truss"||!Number.isInteger(steps)||steps<1||steps>100){$("nlError").textContent=T("خرپا و تعداد گام معتبر انتخاب کنید.","Choose a truss and a valid increment count.");return;}
      $("nlRun").disabled=true;$("nlError").textContent=T("در حال حل…","Solving…");
      try{
        const r=await engine({action:"nonlinear_truss",model,steps});if(id!==ticket||!d.open)return;
        $("nlError").textContent="";
        const geometry=model.nodes.map(a=>a.slice(0,2)),moved=geometry.map((a,i)=>a.map((v,j)=>v+r.displacements[2*i+j]));
        const all=[...geometry,...moved],xs=all.map(a=>a[0]),ys=all.map(a=>a[1]),xc=(Math.min(...xs)+Math.max(...xs))/2,yc=(Math.min(...ys)+Math.max(...ys))/2,fac=Math.min(560/Math.max(1e-10,Math.max(...xs)-Math.min(...xs)),200/Math.max(1e-10,Math.max(...ys)-Math.min(...ys)));
        const lines=(coords,col,dash)=>model.edges.map(([a,b])=>`<line x1="${340+(coords[a][0]-xc)*fac}" y1="${130-(coords[a][1]-yc)*fac}" x2="${340+(coords[b][0]-xc)*fac}" y2="${130-(coords[b][1]-yc)*fac}" stroke="${col}" stroke-width="3" ${dash?'stroke-dasharray="6 4"':''}/>`).join("");
        const nr=model.nodes.map((_,i)=>[nameOf(i),r.displacements[2*i]*1000,r.displacements[2*i+1]*1000,r.reactions[2*i]/1000,r.reactions[2*i+1]/1000]);
        const er=model.edges.map((e,i)=>[memberName(e),r.axial_forces[i]/1000,r.axial_strains[i]]);
        const nh=["Node","Ux (mm)","Uy (mm)","Rx (kN)","Ry (kN)"],eh=["Member","N (kN)","Axial strain"];
        $("nlOut").innerHTML=`<h3>${T("تغییرشکل واقعی (ضریب ۱)","True-scale deformed geometry (×1)")}</h3><svg viewBox="0 0 680 260" role="img" aria-label="Reference and deformed truss">${lines(geometry,"#999",true)}${lines(moved,"var(--accent,#13837b)",false)}</svg>
          <h3>${T("مسیر پاسخ","Equilibrium path")}</h3><label>${T("درجه آزادی","Degree of freedom")} <select id="nlDof">${nr.flatMap((row,i)=>["X","Y"].map((a,j)=>`<option value="${2*i+j}">${row[0]} · ${a}</option>`)).join("")}</select></label><div id="nlPath" dir="ltr"></div>
          <p>${T("بیشترین باقیمانده‌ی تعادل در گام‌ها","Maximum equilibrium residual across increments")} = ${fmt(Math.max(...r.residual_norms))} N</p>
          <div class="scrollTable" dir="ltr" id="nlNodes">${table(nh,nr)}</div><div class="scrollTable" dir="ltr">${table(eh,er)}</div><button id="nlCsv">CSV ↓</button>`;
        const chart=()=>{const j=+$("nlDof").value,v=r.displacement_path.map(row=>row[j]*1000),lo=Math.min(0,...v),hi=Math.max(0,...v),span=Math.max(hi-lo,1e-12),X=x=>60+560*(x-lo)/span,Y=x=>200-170*x,points=v.map((a,k)=>`${X(a)},${Y(r.load_factors[k])}`).join(" ");$("nlPath").innerHTML=`<svg viewBox="0 0 680 240" role="img" aria-label="Load-displacement path"><path d="M60 30V200H620" fill="none" stroke="currentColor"/><polyline points="${points}" fill="none" stroke="var(--accent,#13837b)" stroke-width="3"/><text x="12" y="35" fill="currentColor">λ=1</text><text x="60" y="218" fill="currentColor">${fmt(lo)}</text><text x="560" y="218" fill="currentColor">${fmt(hi)}</text><text x="300" y="235" fill="currentColor">u (mm)</text></svg>`;};
        let peak=0;for(let i=1;i<r.displacements.length;i++)if(Math.abs(r.displacements[i])>Math.abs(r.displacements[peak]))peak=i;
        $("nlDof").value=peak;$("nlDof").onchange=chart;chart();
        $("nlCsv").onclick=()=>downloadFile("MechFEM-nonlinear-truss.csv","\ufeff"+[nh,...nr,[],eh,...er,[],["Load factor","Residual (N)","Iterations",...nr.flatMap(row=>[row[0]+" Ux (m)",row[0]+" Uy (m)"])],...r.load_factors.map((a,k)=>[a,r.residual_norms[k],r.iterations[k],...r.displacement_path[k]])].map(row=>row.join(",")).join("\n"),"text/csv");
      }catch(e){if(id===ticket&&d.open)$("nlError").textContent=e.message;}
      finally{if(id===ticket&&d.open)$("nlRun").disabled=false;}
    };
    d.showModal();
  };
  d.addEventListener("close",()=>{++ticket;});
})();
