"use strict";
// The data file is generated at composition from the Python package's JSON.
const engineeringCatalog=typeof module!=="undefined"?require("../src/mechfem/catalog.json"):CATALOG_DATA;
function catalogMaterial(name,t){
  const m=engineeringCatalog.materials.find(v=>v.name===name);
  if(!m||!Number.isFinite(t)||t<=0||t<m.min_t_mm)throw Error("Thickness outside reference range");
  const b=m.bands.find(v=>t<=v[0]);if(!b)throw Error("Thickness outside reference range");
  return {...m,thickness_mm:t,G_GPa:m.E_GPa/(2*(1+m.nu)),yield_MPa:b[1],tensile_MPa:b[2]};
}
function catalogSection(name){const s=engineeringCatalog.sections.find(v=>v.name===name);if(!s)throw Error("Unknown section");return {...s};}
function applyCatalogSelection(old,mode,s,mat,axis="major"){
  const values=old.slice();let density=null;
  if(mat){values[0]=mat.E_GPa;density=mat.rho_kg_m3;if(mode==="frame3")values[4]=mat.G_GPa;}
  if(s){
    values[1]=s.A_cm2;
    if(mode==="frame3"){
      if(!s.minor_symmetric||s.J_cm4===null)throw Error("This profile is not supported by the 3D frame section model");
      values[2]=s.Iy_cm4;values[3]=s.Iz_cm4;values[5]=s.J_cm4;
    }else if(mode!=="truss3"){
      if(axis!=="major"&&axis!=="minor")throw Error("Invalid bending axis");
      if(axis==="minor"&&!s.minor_symmetric&&mode!=="truss")throw Error("Asymmetric minor-axis bending is not supported");
      values[2]=axis==="major"?s.Iy_cm4:s.Iz_cm4;values[3]=(axis==="major"?s.h_mm:s.b_mm)/2;
    }
  }
  return {section:values,density,profile:s?.name??null};
}
if(typeof module!=="undefined")module.exports={catalogMaterial,catalogSection,applyCatalogSelection};
else {
  const catalogDialog=panel("catalogDialog",T("کتابخانه مقاطع و مواد","Section & material library"));
  window.showEngineeringCatalog=({mode,section,onApply})=>{
    const spatial=mode==="frame3"||mode==="truss3";
    catalogDialog.innerHTML=closeButton+`<h2>${T("کتابخانه مرجع مقاطع و مواد","Reference section & material library")}</h2>
      <p>${T("داده‌ها مقادیر اسمی منتخب از منابع صنعتی هستند، نه ظرفیت مجاز یا تضمین تأمین. جنس و مقطع مستقل انتخاب می‌شوند. برای سازه واقعی گواهی محصول را بررسی کنید.","Curated nominal industry data, not allowable capacity or product availability. Material and geometry are selected independently. Check actual product certificates.")}</p>
      <div class="row"><label><input id="catUseSection" type="checkbox" checked> ${T("اعمال مقطع","Apply section")}</label><label>${T("خانواده","Family")}<select id="catFamily"><option value="all">${T("همه","All")}</option>${[...new Set(engineeringCatalog.sections.map(r=>r.family))].map(x=>`<option>${x}</option>`).join("")}</select></label><label>${T("مقطع","Section")}<select id="catSection"></select></label></div>
      ${spatial?"":`<label>${T("محور خمش دوبعدی","Planar bending axis")}<select id="catAxis"><option value="major">${T("اصلی y-y","Major y-y")}</option><option value="minor">${T("فرعی z-z","Minor z-z")}</option></select></label>`}
      <div id="catSectionData" dir="ltr"></div>
      <div class="row"><label><input id="catUseMaterial" type="checkbox"> ${T("اعمال ماده","Apply material")}</label><label>${T("جنس","Material")}<select id="catMaterial">${engineeringCatalog.materials.map(r=>`<option>${r.name}</option>`).join("")}</select></label><label>${T("ضخامت مرجع","Governing thickness")} (mm)<input id="catThickness" type="number" min="0" step="any" value="5.7"></label></div>
      <div id="catMaterialData" dir="ltr"></div><p id="catNotice" class="error" role="status"></p><button id="catApply" class="action">${T("اعمال به مدل جاری","Apply to current model")}</button><button id="catCsv">CSV ↓</button>`;
    const choices=()=>{
      const f=$("catFamily").value,rows=engineeringCatalog.sections.filter(r=>f==="all"||r.family===f);$("catSection").innerHTML=rows.map(r=>`<option>${r.name}</option>`).join("");
    };
    let values=null;
    const update=()=>{
      const s=catalogSection($("catSection").value),axis=spatial?"major":$("catAxis").value;
      $("catSectionData").innerHTML=table(["h (mm)","b (mm)","tw (mm)","tf (mm)","Mass (kg/m)","A (cm²)","Iy (cm⁴)","Iz (cm⁴)","J (cm⁴)"],[[s.h_mm,s.b_mm,s.tw_mm,s.tf_mm,s.mass_kg_m,s.A_cm2,s.Iy_cm4,s.Iz_cm4,s.J_cm4??"—"]])+`<p class="sub">${s.basis}<br>${s.source}</p>`;
      let mat=null,matError="";
      try{mat=catalogMaterial($("catMaterial").value,$("catThickness").valueAsNumber);$("catMaterialData").innerHTML=table(["E (GPa)","G (GPa)","ν","Density (kg/m³)","α (1/K)","Yield/proof min (MPa)","Tensile min (MPa)"],[[mat.E_GPa,mat.G_GPa,mat.nu,mat.rho_kg_m3,mat.alpha_per_K.toExponential(4),mat.yield_MPa,mat.tensile_MPa]])+`<p class="sub">${mat.kind}<br>${mat.source}<br>${mat.elastic_source===mat.source?"":mat.elastic_source}</p>`;}
      catch(e){matError=T("ضخامت خارج از بازه مرجع است.","Thickness outside reference range.");$("catMaterialData").textContent=matError;}
      values=null;$("catNotice").textContent="";
      try{
        if($("catUseMaterial").checked&&!mat)throw Error(matError);
        if(!$("catUseSection").checked&&!$("catUseMaterial").checked)throw Error(T("مقطع یا ماده را انتخاب کنید.","Select section or material."));
        values=applyCatalogSelection(section,mode,$("catUseSection").checked?s:null,$("catUseMaterial").checked?mat:null,axis);
      }catch(e){$("catNotice").textContent=e.message;}
      $("catApply").disabled=!values;
      $("catCsv").onclick=()=>downloadFile("MechFEM-reference.csv","\ufeff"+[["Section",s.name],["A (cm2)",s.A_cm2],["Iy (cm4)",s.Iy_cm4],["Iz (cm4)",s.Iz_cm4],["J (cm4)",s.J_cm4??"not supplied"],["Source",s.source],...(mat?[["Material",mat.name],["Thickness (mm)",mat.thickness_mm],["E (GPa)",mat.E_GPa],["G (GPa)",mat.G_GPa],["Density (kg/m3)",mat.rho_kg_m3],["Yield/proof minimum (MPa)",mat.yield_MPa],["Tensile minimum (MPa)",mat.tensile_MPa],["Material source",mat.source]]:[])].map(r=>r.join(",")).join("\n"),"text/csv");
    };
    const sectionChanged=()=>{const s=catalogSection($("catSection").value);$("catThickness").value=Math.max(s.tw_mm,s.tf_mm);update();};
    $("catFamily").onchange=()=>{choices();sectionChanged();};$("catSection").onchange=sectionChanged;
    for(const k of ["catUseSection","catUseMaterial","catMaterial"])$(k).onchange=update;
    $("catThickness").oninput=update;if(!spatial)$("catAxis").onchange=update;
    $("catApply").onclick=()=>{if(!values)return;if(confirm(T("خواص انتخاب‌شده برای همه اعضای مدل جاری تغییر کند؟", "Replace selected shared properties for all members of the current model?"))){onApply(values);catalogDialog.close();}};
    choices();sectionChanged();catalogDialog.showModal();
  };
  $("catalog").onclick=()=>showEngineeringCatalog({mode:m.kind,section:m.section,onApply:r=>update(()=>{m.section=r.section;})});
}
