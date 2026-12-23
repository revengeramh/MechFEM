"use strict";
(() => {
  const d=panel("shellDialog",T("تحلیل پوسته","Shell analysis"));let ticket=0;
  $("shell").onclick=()=>{
    ++ticket;
    d.innerHTML=closeButton+`<h2>${T("پوسته خطی با اجزای تخت","Linear flat-facet shell")}</h2>
      <p>${T("غشا Q4 و خمش/برش MITC4؛ سطح منحنی با وجوه تخت تقریب زده می‌شود. سختی جریمه چرخش حول عمود، صرفاً عددی است. تغییرشکل کوچک؛ بدون کمانش یا تسلیم.","Q4 membrane plus MITC4 bending/shear. Curved geometry is approximated by flat facets. Drilling stiffness is a numerical penalty, not a physical material property. Small deflection; no buckling or yielding.")}</p>
      <label>${T("مدل","Model")}<select id="shKind"><option value="cylinder">${T("استوانه باز تحت فشار","Open cylinder under pressure")}</option><option value="folded">${T("دو صفحه تاشده، لبه گیر‌دار","Folded two-panel cantilever")}</option></select></label><p id="shSupport" class="sub"></p>
      <div class="fields"><label><span id="shALabel"></span> (m)<input id="shA" type="number" min="0" step="any" value="1"></label>
      <label><span id="shBLabel"></span> (m)<input id="shB" type="number" min="0" step="any" value="2"></label>
      <label>${T("زاویه تا","Fold angle")} (°)<input id="shAngle" type="number" min="-150" max="150" step="any" value="45" disabled></label>
      <label>${T("ضخامت","Thickness")} (mm)<input id="shT" type="number" min="0" step="any" value="10"></label>
      <label>E (GPa)<input id="shE" type="number" min="0" step="any" value="200"></label><label>ν<input id="shNu" type="number" step="any" value="0.3"></label>
      <label>${T("فشار در جهت عمود محلی","Pressure along local normal")} (kPa)<input id="shQ" type="number" step="any" value="1"></label>
      <label><span id="shNxLabel"></span><input id="shNx" type="number" min="4" max="32" step="4" value="16"></label>
      <label><span id="shNyLabel"></span><input id="shNy" type="number" min="1" max="8" step="1" value="2"></label>
      <label>${T("ضریب جریمه چرخش","Drilling penalty factor")}<input id="shDrill" type="number" min="0.000001" max="0.1" step="any" value="0.0001"></label></div>
      <button id="shRun" class="action">${T("حل پوسته","Solve shell")}</button><p class="error" id="shError" role="status"></p><div id="shOut"></div>`;
    const invalidate=()=>{++ticket;$("shOut").replaceChildren();$("shError").textContent="";$("shRun").disabled=false;};
    const kind=()=>{
      const cylinder=$("shKind").value==="cylinder";
      $("shALabel").textContent=cylinder?T("شعاع","Radius"):T("طول هر صفحه","Panel length");
      $("shBLabel").textContent=cylinder?T("طول محوری","Axial length"):T("عرض","Width");
      $("shNxLabel").textContent=cylinder?T("تقسیمات محیط (مضرب ۴)","Circumferential facets (multiple of 4)"):T("تقسیمات هر صفحه","Elements per panel");
      $("shNyLabel").textContent=cylinder?T("تقسیمات محوری","Axial elements"):T("تقسیمات عرض","Width elements");
      $("shAngle").disabled=cylinder;$("shNx").min=cylinder?4:1;$("shNx").max=cylinder?32:12;$("shNx").step=cylinder?4:1;$("shNx").value=cylinder?16:4;
      $("shSupport").textContent=cylinder?T("یک انتها مقید محوری، انتهای دیگر آزاد؛ بدون فشار درپوش.","One end restrained axially, other end free; no end-cap pressure."):T("لبه نخست کاملاً گیر‌دار، بقیه آزاد؛ فشار بر هر دو پنل.","First edge clamped, remaining edges free; pressure on both panels.");invalidate();
    };
    $("shKind").onchange=kind;kind();
    for(const key of ["shA","shB","shAngle","shT","shE","shNu","shQ","shNx","shNy","shDrill"])$(key).oninput=invalidate;
    $("shRun").onclick=async()=>{
      invalidate();const id=ticket,model=$("shKind").value;
      const values=["shA","shB","shAngle","shT","shE","shNu","shQ","shNx","shNy","shDrill"].map(k=>$(k).valueAsNumber),[a,b,angle,t,E,nu,q,nx,ny,drill]=values;
      if(!values.every(Number.isFinite)||Math.min(a,b,t,E,drill)<=0||drill>.1||nu<=-1||nu>=.5||!Number.isInteger(nx)||!Number.isInteger(ny)||ny<1||ny>8||(model==="cylinder"?(nx<4||nx>32||nx%4):(nx<1||nx>12||Math.abs(angle)>150))){$("shError").textContent=T("ورودی‌ها را بررسی کنید.","Check inputs.");return;}
      $("shRun").disabled=true;$("shError").textContent=T("در حال حل…","Solving…");
      try{
        const r=await engine({action:"shell",kind:model,a,b,angle,t,E,nu,q,nx,ny,drill});if(id!==ticket||!d.open)return;$("shError").textContent="";
        const cylinder=model==="cylinder",norm=r.displacements.map(v=>Math.hypot(...v.slice(0,3))*1000),w=cylinder?r.radial_displacement.map(v=>v*1000):norm,lo=Math.min(...w),hi=Math.max(...w),peak=Math.max(...norm);
        const proj=r.nodes.map(([x,y,z])=>[x-.65*y,z+.32*x+.42*y,x+y-.3*z]);const xx=proj.map(p=>p[0]),yy=proj.map(p=>p[1]),xmin=Math.min(...xx),xmax=Math.max(...xx),ymin=Math.min(...yy),ymax=Math.max(...yy),scale=Math.min(560/Math.max(xmax-xmin,1e-9),290/Math.max(ymax-ymin,1e-9));
        const X=p=>340+scale*(p[0]-(xmin+xmax)/2),Y=p=>155-scale*(p[1]-(ymin+ymax)/2),color=v=>`hsl(${240-240*(hi-lo>1e-8*Math.max(1e-12,Math.abs(lo),Math.abs(hi))?(v-lo)/(hi-lo):.5)},80%,48%)`;
        const cells=r.elements.map((e,i)=>({e,i,z:e.reduce((a,j)=>a+proj[j][2],0)/4,v:e.reduce((a,j)=>a+w[j],0)/4})).sort((x,y)=>x.z-y.z);
        const polygons=cells.map(({e,i,v})=>`<polygon data-shell-cell="${i}" points="${e.map(j=>`${X(proj[j])},${Y(proj[j])}`).join(" ")}" fill="${color(v)}" stroke="#777" stroke-width=".5"><title>${fmt(v)} mm</title></polygon>`).join("");
        const totals=key=>[0,1,2].map(j=>r[key].reduce((s,row)=>s+row[j]/1000,0));
        const nh=["Node","X (m)","Y (m)","Z (m)","Ux (mm)","Uy (mm)","Uz (mm)","Rx (rad)","Ry (rad)","Rz (rad)","Fx (kN)","Fy (kN)","Fz (kN)","Mx (kN·m)","My (kN·m)","Mz (kN·m)"],nr=r.nodes.map((row,i)=>[i+1,...row,...r.displacements[i].map((v,j)=>j<3?1000*v:v),...r.reactions[i].map(v=>v/1000)]);
        const eh=["Facet","Nx (kN/m)","Ny (kN/m)","Nxy (kN/m)","Mx (kN·m/m)","My (kN·m/m)","Mxy (kN·m/m)","Qx (kN/m)","Qy (kN/m)"],er=r.elements.map((e,i)=>[i+1,...r.membrane_forces[i].map(v=>v/1000),...r.moments[i].map(v=>v/1000),...r.shear_forces[i].map(v=>v/1000)]);
        const reference=cylinder?`<p dir="ltr">${T("جابجایی شعاعی میانگین","Mean radial displacement")} = <b id="shRadial">${fmt(r.mean_radial_displacement*1000)}</b> mm<br><span id="shFacetRef">${T("حل مرجع چندوجهی","Faceted reference")} = ${fmt(r.analytical_faceted*1000)} mm</span><br>${T("مرجع پوسته صاف","Smooth cylinder membrane reference")} = ${fmt(r.analytical_smooth*1000)} mm</p>`:"";
        $("shOut").innerHTML=`<h3>${T("بیشترین تغییر مکان گره","Maximum nodal movement")} · ${fmt(peak)} mm</h3>${reference}<div class="eq" dir="ltr">ΣF (kN): ${totals("loads").map(fmt).join(", ")}<br>ΣR (kN): ${totals("reactions").map(fmt).join(", ")}<br>${T("سهم انرژی جریمه عددی","Numerical drill energy fraction")}: ${fmt(100*r.drilling_energy_fraction)}%</div>
          ${peak>t*.2||r.drilling_energy_fraction>.01?`<p class="error">${T("اعتبار مدل تغییرشکل کوچک و حساسیت به جریمه چرخش را بررسی کنید.","Check small-deflection validity and sensitivity to the drilling penalty.")}</p>`:""}
          <h3>${cylinder?T("نقشه جابه‌جایی شعاعی (میانگین هر وجه)","Radial displacement map (facet average)"):T("نقشه بزرگی تغییر مکان (میانگین هر وجه)","Movement magnitude map (facet average)")}</h3><svg viewBox="0 0 680 350" role="img" aria-label="Shell displacement contour">${polygons}<defs><linearGradient id="shellLegend"><stop offset="0%" stop-color="hsl(240,80%,48%)"/><stop offset="25%" stop-color="hsl(180,80%,48%)"/><stop offset="50%" stop-color="hsl(120,80%,48%)"/><stop offset="75%" stop-color="hsl(60,80%,48%)"/><stop offset="100%" stop-color="hsl(0,80%,48%)"/></linearGradient></defs><rect x="100" y="310" width="480" height="12" fill="url(#shellLegend)"/><text x="100" y="340" fill="currentColor">${fmt(lo)} mm</text><text x="520" y="340" fill="currentColor">${fmt(hi)} mm</text></svg>
          <details><summary>${T("نتایج گره‌ها","Nodal results")}</summary><div class="scrollTable" dir="ltr">${table(nh,nr)}</div></details><details><summary>${T("برآیندهای مرکز وجه (محور محلی)","Facet centroid resultants (local axes)")}</summary><div class="scrollTable" dir="ltr">${table(eh,er)}</div></details><button id="shReport">${T("گزارش","Report")}</button><button id="shCsv">CSV ↓</button>`;
        $("shReport").onclick=()=>analysisReport("shell",{
          title:T("پوسته خطی با اجزای تخت","Linear flat-facet shell"),
          model:{kind:model,nodes:r.nodes,edges:r.elements},
          inputs:[["Model",$("shKind").selectedOptions[0].textContent],["Boundary",$("shSupport").textContent],[cylinder?"Radius (m)":"Panel length (m)",a],["Width / axial length (m)",b],...(!cylinder?[["Fold angle (°)",angle]]:[]),["t (mm)",t],["E (GPa)",E],["ν",nu],["q (kPa)",q],["nx",nx],["ny",ny],["Drilling penalty factor",drill]],
          steps:[T("غشا Q4 و خمش/برش MITC4 در محور محلی هر وجه؛ سختی چرخش حول عمود یک جریمه عددی است.","Q4 membrane and MITC4 bending/shear in facet-local axes; drilling stiffness is numerical."),"Kff uf = Ff"],
          checks:[["ΣF (kN)",totals("loads").map(fmt).join(" / ")],["ΣR (kN)",totals("reactions").map(fmt).join(" / ")],["ΣF + ΣR (kN)",totals("loads").map((v,j)=>fmt(v+totals("reactions")[j])).join(" / ")],["Drilling energy fraction",r.drilling_energy_fraction],["max |u| / t",peak/t],...(cylinder?[["Mean radial displacement (mm)",1000*r.mean_radial_displacement],["Faceted reference (mm)",1000*r.analytical_faceted],["Smooth reference (mm)",1000*r.analytical_smooth]]:[])],
          note:T("پوسته خطی، سطح منحنی با وجوه تخت؛ بدون کمانش، تسلیم یا تأیید ایمنی. حساسیت به جریمه و تغییرشکل کوچک را بررسی کنید.","Linear faceted shell; no buckling, yield or safety approval. Check sensitivity to penalty and small-deflection assumption."),
          sections:[["Geometry",T("هندسه گره‌ها","Nodal geometry"),nh.slice(0,4),nr.map(v=>v.slice(0,4))],
            ["Motion",T("جابه‌جایی گره‌ها","Nodal motion"),[nh[0],...nh.slice(4,10)],nr.map(v=>[v[0],...v.slice(4,10)])],
            ["Reactions",T("واکنش‌ها","Reactions"),[nh[0],...nh.slice(10)],nr.map(v=>[v[0],...v.slice(10)])],
            ["Connectivity",T("اتصال وجه‌ها","Facet connectivity"),["Facet","Node 1","Node 2","Node 3","Node 4"],r.elements.map((e,i)=>[i+1,...e.map(v=>v+1)])],
            ["Membrane",T("برآیندهای غشایی محلی","Local membrane resultants"),eh.slice(0,4),er.map(v=>v.slice(0,4))],
            ["Bending shear",T("خمش و برش محلی","Local bending and shear"),[eh[0],...eh.slice(4)],er.map(v=>[v[0],...v.slice(4)])],
            ["Local axes",T("محورهای محلی وجه","Facet local axes"),["Facet","Axis","X","Y","Z"],r.element_axes.flatMap((axes,i)=>axes.map((v,j)=>[i+1,["ex","ey","ez"][j],...v]))]],
          figures:[["#shOut svg",cylinder?T("نقشه جابه‌جایی شعاعی","Radial displacement map"):T("نقشه بزرگی جابه‌جایی","Movement magnitude map")]]
        });
        $("shCsv").onclick=()=>downloadFile("MechFEM-shell.csv","\ufeff"+[nh,...nr,[],eh,...er,[],["Facet","exX","exY","exZ","eyX","eyY","eyZ","ezX","ezY","ezZ"],...r.element_axes.map((axes,i)=>[i+1,...axes.flat()]),["Drilling energy fraction",r.drilling_energy_fraction],...(cylinder?[["Mean radial displacement (m)",r.mean_radial_displacement],["Faceted reference (m)",r.analytical_faceted],["Smooth reference (m)",r.analytical_smooth]]:[])].map(row=>row.join(",")).join("\n"),"text/csv");
      }catch(e){if(id===ticket&&d.open)$("shError").textContent=e.message;}
      finally{if(id===ticket&&d.open)$("shRun").disabled=false;}
    };d.showModal();
  };d.addEventListener("close",()=>{++ticket;});
})();
