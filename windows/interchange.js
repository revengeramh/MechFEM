"use strict";
(() => {
  const d=panel("exchangeDialog",T("تبادل فایل مهندسی","Engineering file exchange"));let ticket=0;
  const options=(auto=false)=>(auto?`<option value="">${T("از فایل (INSUNITS)","From file (INSUNITS)")}</option>`:"")+["m","mm","cm","in","ft","yd"].map(u=>`<option value="${u}">${u}</option>`).join("");
  $("exchange").onclick=()=>{
    ++ticket;
    d.innerHTML=closeButton+`<h2>${T("ورود و خروج DXF","DXF import & export")}</h2><p>${T("تبادل هندسه دوبعدی مرکز اعضا، نه بار و تکیه‌گاه. LINE و پلی‌لاین مستقیم با مختصات صفحه XY؛ کمان، منحنی و هندسه فضایی پشتیبانی نمی‌شوند. تقاطع‌ها خودکار گره نمی‌سازند.","Planar member centerline geometry only, not loads or restraints. LINE and straight polylines in the XY plane; arcs, curves and spatial geometry are unsupported. Crossings are not automatically joined.")}</p>
      <h3>${T("ورود هندسه","Import geometry")}</h3><label>${T("فایل DXF متنی","ASCII DXF file")}<input id="dxfFile" type="file" accept=".dxf,text/plain"></label>
      <div class="row"><label>${T("واحد ترسیم","Drawing unit")}<select id="dxfInUnit">${options(true)}</select></label><label>${T("نوع مدل جدید","New model type")}<select id="dxfKind"><option value="frame">${T("قاب دوبعدی","Planar frame")}</option><option value="truss">${T("خرپا","Truss")}</option></select></label><label><input type="checkbox" id="dxfIgnore"> ${T("نادیده گرفتن انواع ناشناخته (با گزارش)","Ignore unknown entity types (reported)")}</label></div>
      <button id="dxfRead" class="action">${T("خواندن و پیش‌نمایش","Read & preview")}</button><p id="dxfError" class="error" role="status"></p><div id="dxfPreview"></div>
      <h3>${T("خروج هندسه مدل جاری","Export current sketch geometry")}</h3><label>${T("واحد فایل خروجی","Output drawing unit")}<select id="dxfOutUnit">${options()}</select></label><button id="dxfWrite">DXF ↓</button><p id="dxfOutStatus" role="status"></p><h3>${T("فایل ورودی Abaqus","Abaqus input deck")}</h3><button id="abaqusExport">${T("خروجی مدل جاری","Export current model")} INP</button>`;
    const invalidate=()=>{++ticket;$("dxfPreview").replaceChildren();$("dxfError").textContent="";$("dxfRead").disabled=false;};
    for(const k of ["dxfFile","dxfInUnit","dxfKind","dxfIgnore"])$(k).onchange=invalidate;
    $("dxfRead").onclick=async()=>{
      invalidate();const id=ticket,file=$("dxfFile").files[0];
      if(!file||file.size>1000000){$("dxfError").textContent=T("فایل متنی DXF تا یک مگابایت انتخاب کنید.","Select an ASCII DXF file up to 1 MB.");return;}
      $("dxfRead").disabled=true;$("dxfError").textContent=T("در حال خواندن…","Reading…");
      try{
        const unit=$("dxfInUnit").value||null,text=await file.text(),r=await engine({action:"dxf_read",text,unit,ignore_unsupported:$("dxfIgnore").checked});
        if(id!==ticket||!d.open)return;$("dxfError").textContent="";
        const model={kind:$("dxfKind").value,nodes:r.nodes.map(p=>[...p,0,0,0,0]),edges:r.elements.map(e=>[...e,0,0]),section:m.section.slice()};validate(model);
        const xs=r.nodes.map(p=>p[0]),ys=r.nodes.map(p=>p[1]),xc=(Math.min(...xs)+Math.max(...xs))/2,yc=(Math.min(...ys)+Math.max(...ys))/2,scale=Math.min(580/Math.max(1e-10,Math.max(...xs)-Math.min(...xs)),250/Math.max(1e-10,Math.max(...ys)-Math.min(...ys))),X=p=>340+(p[0]-xc)*scale,Y=p=>145-(p[1]-yc)*scale;
        $("dxfPreview").innerHTML=`<h3 id="dxfCounts">${r.nodes.length} ${T("گره","nodes")} · ${r.elements.length} ${T("عضو","members")}</h3><p dir="ltr" id="dxfUnitInfo"></p><svg viewBox="0 0 680 290" role="img" aria-label="DXF member geometry">${r.elements.map(([i,j])=>`<line x1="${X(r.nodes[i])}" y1="${Y(r.nodes[i])}" x2="${X(r.nodes[j])}" y2="${Y(r.nodes[j])}" stroke="var(--accent,#13837b)" stroke-width="3"/>`).join("")}${r.nodes.map((p,i)=>`<circle cx="${X(p)}" cy="${Y(p)}" r="4" fill="currentColor"/><text x="${X(p)+6}" y="${Y(p)-6}" fill="currentColor">${nameOf(i)}</text>`).join("")}</svg><p id="dxfImportReport"></p><button id="dxfApply" class="action">${T("جایگزینی هندسه مدل","Replace sketch geometry")}</button>`;
        $("dxfUnitInfo").textContent=`DXF INSUNITS: ${r.declared_unit??r.declared_unit_code} → ${r.unit} · merge ${r.tolerance_m} m`;
        const ignored=Object.entries(r.ignored_entities).map(([k,v])=>`${k}: ${v}`).join(", ");
        $("dxfImportReport").textContent=T("اعضای تکراری حذف‌شده: ","Duplicate members removed: ")+r.duplicate_edges+". "+T("موارد نادیده گرفته‌شده: ","Ignored entities: ")+(ignored||T("هیچ","none"))+". "+T("پس از اعمال، بارها و قیود جدید تعریف کنید.","Define new loads and restraints after applying.");
        $("dxfApply").onclick=()=>{
          if(id!==ticket)return;
          if(confirm(T("هندسه، بارها و قیود مدل فعلی با هندسه واردشده جایگزین شوند؟ (قابل واگرد)","Replace current geometry, loads and restraints with imported unloaded geometry? (Undoable)"))){
            update(()=>{m=structuredClone(model);sel=["n",0];},true);$("type").value=m.kind;d.close();
          }
        };
      }catch(e){if(id===ticket&&d.open)$("dxfError").textContent=e.message;}
      finally{if(id===ticket&&d.open)$("dxfRead").disabled=false;}
    };
    $("abaqusExport").onclick=()=>showAbaqusExport(m);
    $("dxfWrite").onclick=async()=>{
      const out=$("dxfOutStatus"),button=$("dxfWrite"),unit=$("dxfOutUnit").value;button.disabled=true;out.textContent=T("در حال ساخت فایل…","Preparing file…");
      try{const r=await engine({action:"dxf_write",unit,nodes:m.nodes.map(row=>row.slice(0,2)),elements:m.edges.map(row=>row.slice(0,2))});if(!out.isConnected||!d.open)return;downloadFile("MechFEM-geometry.dxf",r.text,"text/plain");out.textContent="";}
      catch(e){if(out.isConnected)out.textContent=e.message;}
      finally{if(button.isConnected)button.disabled=false;}
    };d.showModal();
  };d.addEventListener("close",()=>{++ticket;});
})();
