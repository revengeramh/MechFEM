"use strict";
(() => {
  const d=panel("nonlinearDialog",T("خرپای غیرخطی","Nonlinear truss"));
  let ticket=0;
  const example=()=>({kind:"truss",nodes:[[-1,0,1,0,0,0],[1,0,1,0,0,0],[0,.3,0,0,-5,0]],edges:[[0,2,0,0],[1,2,0,0]],section:[10,1,1,1]});
  const plasticExample=()=>({kind:"truss",nodes:[[0,0,1,0,0,0],[2,0,2,30,0,0]],edges:[[0,1,0,0]],section:[200,1,1,1]});
  $("nonlinear").onclick=()=>{
    ++ticket;
    d.innerHTML=closeButton+`<h2>${T("تحلیل غیرخطی هندسی خرپا","Geometrically nonlinear truss")}</h2>
      <p>${T("خرپای دوبعدی با چرخش بزرگ و کرنش محوری کوچک؛ الاستیک یا الاستوپلاستیک همسانگرد. مسیر پایدار بدون عبور از نقطه‌ی حدی یا کمانش موضعی.","Planar bars with large rotations and small axial strains; elastic or isotropic elastoplastic law. Stable path only; no limit-point crossing or member buckling.")}</p>
      <div class="row"><label>${T("مدل","Model")} <select id="nlCase"><option value="example">${T("مثال دو عضو متقارن","Two-bar example")}</option><option value="plastic">${T("مثال کشش و باربرداری پلاستیک","Plastic bar loading/unloading example")}</option><option value="sketch">${T("خرپای ترسیم‌شده","Current truss sketch")}</option></select></label>
      <label>${T("گام بار","Load increments")} <input id="nlSteps" type="number" min="1" max="100" step="1" value="20"></label></div>
      <div class="row"><label><input id="nlPlastic" type="checkbox"> ${T("الاستوپلاستیک همسانگرد","Isotropic elastoplastic")}</label>
      <label>${T("تنش تسلیم","Yield stress")} (MPa)<input type="number" id="nlYield" min="0" step="any" value="250" disabled></label>
      <label>${T("مدول سخت‌شوندگی H","Hardening modulus H")} (MPa)<input type="number" id="nlH" min="0" step="any" value="10000" disabled></label></div>
      <label>${T("تاریخچه ضرایب بار (اختیاری)، از صفر شروع کنید؛ با کاما جدا کنید","Optional load factors, begin at zero, comma-separated")}<input id="nlHistory" dir="ltr" placeholder="0,0.5,1,0,-0.5"></label>
      <button id="nlRun" class="action">${T("حل غیرخطی","Solve nonlinear")}</button><p class="error" role="status" id="nlError"></p><div id="nlOut"></div>`;
    const invalidate=()=>{++ticket;$("nlOut").replaceChildren();$("nlError").textContent="";$("nlRun").disabled=false;};
    const inputs=()=>{$("nlYield").disabled=$("nlH").disabled=!$("nlPlastic").checked;$("nlSteps").disabled=Boolean($("nlHistory").value.trim());invalidate();};
    $("nlCase").onchange=()=>{if($("nlCase").value==="plastic"){$("nlPlastic").checked=true;$("nlHistory").value="0,0.5,1,0.5,0,-0.5,-1.1666666667";}else{$("nlPlastic").checked=false;$("nlHistory").value="";}inputs();};
    $("nlPlastic").onchange=inputs;$("nlHistory").oninput=inputs;
    for(const key of ["nlSteps","nlYield","nlH"])$(key).oninput=invalidate;
    $("nlRun").onclick=async()=>{
      invalidate();const id=ticket,model=$("nlCase").value==="example"?example():$("nlCase").value==="plastic"?plasticExample():structuredClone(m),steps=$("nlSteps").valueAsNumber;
      if(model.kind!=="truss"||!Number.isInteger(steps)||steps<1||steps>100){$("nlError").textContent=T("خرپا و تعداد گام معتبر انتخاب کنید.","Choose a truss and a valid increment count.");return;}
      $("nlRun").disabled=true;$("nlError").textContent=T("در حال حل…","Solving…");
      try{
        const req={action:"nonlinear_truss",model,steps};
        if($("nlPlastic").checked){req.yield_stress=$("nlYield").valueAsNumber;req.hardening=$("nlH").valueAsNumber;if(!(req.yield_stress>0)||!(req.hardening>=0)||![req.yield_stress,req.hardening].every(Number.isFinite))throw Error(T("پارامتر ماده را بررسی کنید.","Check material parameters."));}
        if($("nlHistory").value.trim()){
          req.factors=$("nlHistory").value.split(/[,،]/).map(s=>s.trim()===""?NaN:Number(s));
          if(req.factors.length<2||req.factors.length>101||req.factors[0]!==0||!req.factors.every(Number.isFinite))throw Error(T("تاریخچه بار معتبر وارد کنید.","Enter a valid load history."));
        }
        const r=await engine(req);if(id!==ticket||!d.open)return;
        $("nlError").textContent="";
        const geometry=model.nodes.map(a=>a.slice(0,2)),moved=geometry.map((a,i)=>a.map((v,j)=>v+r.displacements[2*i+j]));
        const all=[...geometry,...moved],xs=all.map(a=>a[0]),ys=all.map(a=>a[1]),xc=(Math.min(...xs)+Math.max(...xs))/2,yc=(Math.min(...ys)+Math.max(...ys))/2,fac=Math.min(560/Math.max(1e-10,Math.max(...xs)-Math.min(...xs)),200/Math.max(1e-10,Math.max(...ys)-Math.min(...ys)));
        const lines=(coords,col,dash)=>model.edges.map(([a,b])=>`<line x1="${340+(coords[a][0]-xc)*fac}" y1="${130-(coords[a][1]-yc)*fac}" x2="${340+(coords[b][0]-xc)*fac}" y2="${130-(coords[b][1]-yc)*fac}" stroke="${col}" stroke-width="3" ${dash?'stroke-dasharray="6 4"':''}/>`).join("");
        const nr=model.nodes.map((_,i)=>[nameOf(i),r.displacements[2*i]*1000,r.displacements[2*i+1]*1000,r.reactions[2*i]/1000,r.reactions[2*i+1]/1000]);
        const er=model.edges.map((e,i)=>[memberName(e),r.axial_forces[i]/1000,r.axial_strains[i],r.plastic_strains[i],r.accumulated_plastic_strains[i]]);
        const nh=["Node","Ux (mm)","Uy (mm)","Rx (kN)","Ry (kN)"],eh=["Member","N (kN)","Axial strain","Plastic strain","Cum. plastic strain"];
        $("nlOut").innerHTML=`<h3>${T("تغییرشکل واقعی (ضریب ۱)","True-scale deformed geometry (×1)")}</h3><svg viewBox="0 0 680 260" role="img" aria-label="Reference and deformed truss">${lines(geometry,"#999",true)}${lines(moved,"var(--accent,#13837b)",false)}</svg>
          <h3>${T("مسیر پاسخ","Equilibrium path")}</h3><label>${T("درجه آزادی","Degree of freedom")} <select id="nlDof">${nr.flatMap((row,i)=>["X","Y"].map((a,j)=>`<option value="${2*i+j}">${row[0]} · ${a}</option>`)).join("")}</select></label><div id="nlPath" dir="ltr"></div>
          <h3>${T("مسیر تنش-کرنش عضو","Member stress-strain path")}</h3><label>${T("عضو","Member")} <select id="nlMember">${er.map((row,i)=>`<option value="${i}">${row[0]}</option>`).join("")}</select></label><div id="nlMaterialPath" dir="ltr"></div>
          <p>${T("بیشترین باقیمانده‌ی تعادل در گام‌ها","Maximum equilibrium residual across increments")} = ${fmt(Math.max(...r.residual_norms))} N</p>
          <div class="scrollTable" dir="ltr" id="nlNodes">${table(nh,nr)}</div><div class="scrollTable" dir="ltr" id="nlMembers">${table(eh,er)}</div><button id="nlReport">${T("گزارش","Report")}</button><button id="nlCsv">CSV ↓</button>`;
        const plot=(xx,yy,xLabel,yLabel)=>{
          const xlo=Math.min(0,...xx),xhi=Math.max(0,...xx),ylo=Math.min(0,...yy),yhi=Math.max(0,...yy),X=x=>60+560*(x-xlo)/Math.max(xhi-xlo,1e-12),Y=y=>200-170*(y-ylo)/Math.max(yhi-ylo,1e-12);
          const points=xx.map((x,k)=>`${X(x)},${Y(yy[k])}`).join(" ");
          return `<svg viewBox="0 0 680 240" role="img" aria-label="Response path"><path d="M60 30V200H620 M${X(0)} 30V200 M60 ${Y(0)}H620" fill="none" stroke="currentColor" opacity=".55"/><polyline points="${points}" fill="none" stroke="var(--accent,#13837b)" stroke-width="3"/><circle cx="${X(xx.at(-1))}" cy="${Y(yy.at(-1))}" r="4" fill="#d48942"/><text x="5" y="35" fill="currentColor">${fmt(yhi)}</text><text x="5" y="195" fill="currentColor">${fmt(ylo)}</text><text x="60" y="218" fill="currentColor">${fmt(xlo)}</text><text x="560" y="218" fill="currentColor">${fmt(xhi)}</text><text x="280" y="235" fill="currentColor">${xLabel}</text><text x="5" y="15" fill="currentColor">${yLabel}</text></svg>`;
        };
        const chart=()=>{const j=+$("nlDof").value;$("nlPath").innerHTML=plot(r.displacement_path.map(row=>row[j]*1000),r.load_factors,"u (mm)","λ");};
        const materialChart=()=>{const j=+$("nlMember").value;$("nlMaterialPath").innerHTML=plot(r.axial_strain_path.map(row=>row[j]),r.axial_force_path.map(row=>row[j]/(model.section[1]*100)),"Strain","MPa");};
        $("nlMember").onchange=materialChart;materialChart();
        let peak=0;for(let i=1;i<r.displacements.length;i++)if(Math.abs(r.displacements[i])>Math.abs(r.displacements[peak]))peak=i;
        $("nlDof").value=peak;$("nlDof").onchange=chart;chart();
        $("nlReport").onclick=()=>analysisReport("nonlinear",{
          title:T("تحلیل غیرخطی خرپا","Nonlinear truss analysis"),model,
          inputs:[["E (GPa)",model.section[0]],["A (cm²)",model.section[1]],["Material",req.yield_stress===undefined?"Elastic":"Isotropic elastoplastic"],...(req.yield_stress===undefined?[]:[["Yield stress (MPa)",req.yield_stress],["Hardening H (MPa)",req.hardening]])],
          steps:[T("عضو هم‌چرخان و حل تعادل افزایشی نیوتن؛ تاریخچه بار و وضعیت ماده به ازای هر گام.","Corotational bar and incremental Newton equilibrium; load history and material state at each converged step."),"ε = (l − L)/L"],
          checks:[["Max residual (N)",Math.max(...r.residual_norms)],["Final load factor",r.load_factors.at(-1)],["Selected displacement DOF",$("nlDof").selectedOptions[0].textContent],["Selected member",$("nlMember").selectedOptions[0].textContent]],
          sections:[["Geometry",T("هندسه، قیود و بار مرجع","Geometry, restraints and reference loads"),["Node","x (m)","y (m)","Fixed","Fx (kN)","Fy (kN)"],model.nodes.map(([x,y,k,fx,fy],i)=>[nameOf(i),x,y,["—","X Y","Y","X Y","X"][k],fx,fy])],
            ["Connectivity",T("اتصال اعضا","Connectivity"),["Member","From","To"],model.edges.map(([a,b],i)=>[i+1,nameOf(a),nameOf(b)])],
            ["Motion",T("پاسخ نهایی گره‌ها","Final nodal response"),nh,nr],
            ["Members",T("پاسخ نهایی اعضا","Final member response"),eh,er],
            ["Increments",T("گام‌ها و همگرایی","Increments and convergence"),["Step","Load factor","Residual (N)","Iterations"],r.load_factors.map((v,k)=>[k,v,r.residual_norms[k],r.iterations[k]])],
            ["Nodal history",T("تاریخچه جابه‌جایی گره‌ها","Nodal displacement history"),["Step","Node","Ux (m)","Uy (m)"],r.displacement_path.flatMap((v,k)=>nr.map((row,i)=>[k,row[0],v[2*i],v[2*i+1]]))],
            ["Member history",T("تاریخچه پاسخ اعضا","Member response history"),["Step","Member","N (N)","Strain","Plastic strain","Cum. plastic strain"],r.load_factors.flatMap((_,k)=>er.map((row,i)=>[k,row[0],r.axial_force_path[k][i],r.axial_strain_path[k][i],r.plastic_strain_path[k][i],r.accumulated_plastic_strain_path[k][i]]))]],
          note:T("مسیر پایدار، کرنش کوچک؛ عبور از نقطه حدی، کمانش موضعی و تأیید ایمنی خارج از دامنه مدل.","Stable path, small axial strains; no limit-point crossing, member buckling or safety approval."),
          figures:[["#nlPath svg",T("مسیر تعادل انتخاب‌شده","Selected equilibrium path")],["#nlMaterialPath svg",T("مسیر تنش-کرنش عضو انتخاب‌شده","Selected member stress-strain path")]]
        });
        $("nlCsv").onclick=()=>downloadFile("MechFEM-nonlinear-truss.csv","\ufeff"+[nh,...nr,[],eh,...er,[],["Load factor","Residual (N)","Iterations",...nr.flatMap(row=>[row[0]+" Ux (m)",row[0]+" Uy (m)"]),...er.flatMap(row=>[row[0]+" N (N)",row[0]+" strain",row[0]+" plastic strain",row[0]+" cumulative plastic strain"])],...r.load_factors.map((a,k)=>[a,r.residual_norms[k],r.iterations[k],...r.displacement_path[k],...er.flatMap((_,i)=>[r.axial_force_path[k][i],r.axial_strain_path[k][i],r.plastic_strain_path[k][i],r.accumulated_plastic_strain_path[k][i]])])].map(row=>row.join(",")).join("\n"),"text/csv");
      }catch(e){if(id===ticket&&d.open)$("nlError").textContent=e.message;}
      finally{if(id===ticket&&d.open)$("nlRun").disabled=false;}
    };
    d.showModal();
  };
  d.addEventListener("close",()=>{++ticket;});
})();
