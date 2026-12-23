"use strict";
(() => {
  const d=panel("plateDialog",T("تحلیل صفحات","Plate analysis"));let ticket=0;
  $("plate").onclick=()=>{
    ++ticket;
    d.innerHTML=closeButton+`<h2>${T("صفحه Mindlin–Reissner (MITC4)","Mindlin–Reissner plate (MITC4)")}</h2>
      <p>${T("صفحه مستطیلی همسانگرد، الاستیک خطی؛ اثر برش عرضی و خمش لحاظ شده است. تغییرشکل کوچک و بدون تنش غشایی یا کمانش.","Rectangular isotropic linear elastic plate; includes transverse shear and bending. Small deflection; no membrane stress or buckling.")}</p>
      <div class="fields"><label>${T("طول","Length")} a (m)<input id="plA" type="number" step="any" min="0" value="1"></label>
      <label>${T("عرض","Width")} b (m)<input id="plB" type="number" step="any" min="0" value="1"></label>
      <label>${T("ضخامت","Thickness")} (mm)<input id="plT" type="number" step="any" min="0" value="10"></label>
      <label>E (GPa)<input id="plE" type="number" step="any" min="0" value="200"></label><label>ν<input id="plNu" type="number" step="any" value="0.3"></label>
      <label>${T("فشار عرضی (جهت مثبت w)","Transverse pressure (positive w)")} (kPa)<input id="plQ" type="number" step="any" value="1"></label>
      <label>${T("تقسیمات طول","X elements")}<input id="plNx" type="number" min="2" max="20" step="1" value="8"></label>
      <label>${T("تقسیمات عرض","Y elements")}<input id="plNy" type="number" min="2" max="20" step="1" value="8"></label>
      <label>${T("مرز","Boundary")}<select id="plBoundary"><option value="simply_supported">${T("تکیه‌گاه ساده (مقید مماسی)","Hard simply supported")}</option><option value="clamped">${T("گیردار","Clamped")}</option></select></label>
      <label>${T("توزیع بار","Pressure distribution")}<select id="plLoading"><option value="sine">${T("سینوسی نیم‌موج","Single sine mode")}</option><option value="uniform">${T("یکنواخت","Uniform")}</option></select></label></div>
      <button id="plRun" class="action">${T("حل صفحه","Solve plate")}</button><p class="error" id="plError" role="status"></p><div id="plOut"></div>`;
    const invalidate=()=>{++ticket;$("plOut").replaceChildren();$("plError").textContent="";$("plRun").disabled=false;};
    for(const k of ["plA","plB","plT","plE","plNu","plQ","plNx","plNy"])$(k).oninput=invalidate;
    for(const k of ["plBoundary","plLoading"])$(k).onchange=invalidate;
    $("plRun").onclick=async()=>{
      invalidate();const id=ticket;
      const vals=["plA","plB","plT","plE","plNu","plQ","plNx","plNy"].map(k=>$(k).valueAsNumber),[a,b,t,E,nu,q,nx,ny]=vals;
      if(!vals.every(Number.isFinite)||Math.min(a,b,t,E)<=0||nu<=-1||nu>=.5||![nx,ny].every(v=>Number.isInteger(v)&&v>=2&&v<=20)){$("plError").textContent=T("ورودی‌ها را بررسی کنید.","Check input values.");return;}
      $("plRun").disabled=true;$("plError").textContent=T("در حال حل…","Solving…");
      try{
        const r=await engine({action:"plate",a,b,t,E,nu,q,nx,ny,boundary:$("plBoundary").value,loading:$("plLoading").value});
        if(id!==ticket||!d.open)return;$("plError").textContent="";
        const w=r.displacements.map(row=>row[0]*1000),peak=Math.max(...w.map(Math.abs)),lo=Math.min(...w),hi=Math.max(...w);
        const scale=Math.min(560/a,290/b),X=x=>340+(x-a/2)*scale,Y=y=>165-(y-b/2)*scale;
        const fill=value=>`hsl(${240-240*(hi>lo?(value-lo)/(hi-lo):.5)},80%,48%)`;
        const polys=r.elements.map((e,i)=>{const avg=e.reduce((v,j)=>v+w[j],0)/4;return `<polygon points="${e.map(j=>`${X(r.nodes[j][0])},${Y(r.nodes[j][1])}`).join(" ")}" fill="${fill(avg)}" stroke="#777" stroke-width=".5" data-plate-cell="${i}"><title>${fmt(avg)} mm</title></polygon>`;}).join("");
        const analytical=Object.hasOwn(r,"analytical_center"),error=analytical&&r.analytical_center!==0?100*Math.abs(r.center_displacement/r.analytical_center-1):null;
        const sum=r.reactions.reduce((v,row)=>v+row[0]/1000,0),force=r.loads.reduce((v,row)=>v+row[0]/1000,0);
        const nh=["Node","x (m)","y (m)","w (mm)","βx (rad)","βy (rad)","Rz (kN)","Rβx (kN·m)","Rβy (kN·m)"],nr=r.nodes.map((row,i)=>[i+1,...row,w[i],...r.displacements[i].slice(1),...r.reactions[i].map(v=>v/1000)]);
        const eh=["Element","Mx (kN·m/m)","My (kN·m/m)","Mxy (kN·m/m)","Qx (kN/m)","Qy (kN/m)"],er=r.moments.map((row,i)=>[i+1,...row.map(v=>v/1000),...r.shear_forces[i].map(v=>v/1000)]);
        $("plOut").innerHTML=`<h3>${T("تغییر مکان مرکز","Center deflection")} · <span id="plCenter" dir="ltr">${fmt(r.center_displacement*1000)}</span> mm</h3>
          <div dir="ltr" class="eq">max |w| = ${fmt(peak)} mm<br>ΣF = ${fmt(force)} kN · ΣR = ${fmt(sum)} kN${analytical?`<br><span id="plAnalytic">${T("حل تحلیلی","Analytical center")}: ${fmt(r.analytical_center*1000)} mm</span>${error===null?"":` · Δ = ${fmt(error)}%`}`:""}</div>
          ${peak>t*.2?`<p class="error">${T("نسبت تغییرشکل به ضخامت بزرگ است؛ اعتبار فرض تغییرشکل کوچک را بررسی کنید.","Deflection is large compared with thickness; verify the small-deflection assumption.")}</p>`:""}
          <h3>${T("نقشه تغییرشکل (میانگین گره‌های هر المان)","Deflection map (element nodal average)")}</h3><svg viewBox="0 0 680 365" role="img" aria-label="Plate displacement contour">${polys}<defs><linearGradient id="plateLegend"><stop offset="0%" stop-color="hsl(240,80%,48%)"/><stop offset="25%" stop-color="hsl(180,80%,48%)"/><stop offset="50%" stop-color="hsl(120,80%,48%)"/><stop offset="75%" stop-color="hsl(60,80%,48%)"/><stop offset="100%" stop-color="hsl(0,80%,48%)"/></linearGradient></defs><rect x="100" y="325" width="480" height="12" fill="url(#plateLegend)"/><text x="100" y="355" fill="currentColor">${fmt(lo)} mm</text><text x="520" y="355" fill="currentColor">${fmt(hi)} mm</text></svg>
          <details><summary>${T("نتایج گره‌ها","Nodal results")}</summary><div dir="ltr" class="scrollTable">${table(nh,nr)}</div></details><details><summary>${T("برآیندهای مرکز المان","Element centroid resultants")}</summary><div dir="ltr" class="scrollTable">${table(eh,er)}</div></details><button id="plReport">${T("گزارش","Report")}</button><button id="plCsv">CSV ↓</button>`;
        $("plReport").onclick=()=>analysisReport("plate",{
          title:T("صفحه Mindlin–Reissner (MITC4)","Mindlin–Reissner plate (MITC4)"),
          model:{kind:"MITC4",nodes:r.nodes,edges:r.elements},
          inputs:[["a (m)",a],["b (m)",b],["t (mm)",t],["E (GPa)",E],["ν",nu],["q (kPa)",q],["nx",nx],["ny",ny],["Boundary",$("plBoundary").selectedOptions[0].textContent],["Pressure distribution",$("plLoading").selectedOptions[0].textContent]],
          steps:[T("خمش و برش عرضی با المان چهارگرهی؛ تغییرشکل کوچک.","Four-node bending and transverse shear element; small deflection."),"Kff uf = Ff"],
          checks:[["ΣF (kN)",force],["ΣR (kN)",sum],["ΣF + ΣR (kN)",force+sum],["Center w (mm)",r.center_displacement*1000],["max |w| / t",peak/t],...(analytical?[["Analytical center (mm)",r.analytical_center*1000],...(error===null?[]:[["Relative error (%)",error]])]:[])],
          note:T("فقط خمش خطی صفحه؛ بدون غشا، کمانش یا کنترل ایمنی. اعتبار تغییرشکل کوچک باید بررسی شود.","Linear plate bending only; no membrane, buckling or safety check. Verify small-deflection validity."),
          sections:[["Motion",T("هندسه و جابه‌جایی گره‌ها","Geometry and nodal motion"),nh.slice(0,6),nr.map(v=>v.slice(0,6))],
            ["Reactions",T("واکنش‌ها","Reactions"),[nh[0],...nh.slice(6)],nr.map(v=>[v[0],...v.slice(6)])],
            ["Connectivity",T("اتصال المان‌ها","Element connectivity"),["Element","Node 1","Node 2","Node 3","Node 4"],r.elements.map((e,i)=>[i+1,...e.map(v=>v+1)])],
            ["Resultants",T("برآیندهای مرکز المان","Element centroid resultants"),eh,er]],
          figures:[["#plOut svg",T("نقشه تغییرشکل؛ میانگین المان","Deflection map; element averages")]]
        });
        $("plCsv").onclick=()=>downloadFile("MechFEM-plate.csv","\ufeff"+[nh,...nr,[],eh,...er,["Center deflection (mm)",r.center_displacement*1000],...(analytical?[["Analytical center (mm)",r.analytical_center*1000]]:[])].map(row=>row.join(",")).join("\n"),"text/csv");
      }catch(e){if(id===ticket&&d.open)$("plError").textContent=e.message;}
      finally{if(id===ticket&&d.open)$("plRun").disabled=false;}
    };
    d.showModal();
  };d.addEventListener("close",()=>{++ticket;});
})();
