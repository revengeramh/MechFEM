"use strict";
const engineeringUnits=typeof module!=="undefined"?require("../src/mechfem/units.json"):UNITS_DATA;
function convertEngineeringUnits(value,from,to){
  const a=Object.hasOwn(engineeringUnits,from)?engineeringUnits[from]:null,b=Object.hasOwn(engineeringUnits,to)?engineeringUnits[to]:null;
  if(!a||!b||a.category!==b.category||!Number.isFinite(value))throw Error("Incompatible units or invalid value");
  let si=value*a.scale+a.offset;
  if(a.category==="Temperature"&&si<0){if(si>=-1e-12)si=0;else throw Error("Absolute temperature below zero kelvin");}
  const out=(si-b.offset)/b.scale;if(!Number.isFinite(out))throw Error("Non-finite conversion");return out;
}
const modelUnitPairs={length:["m","ft"],force:["kN","kip"],moment:["kN·m","kip·ft"],line:["kN/m","kip/ft"],E:["GPa","ksi"],A:["cm²","in²"],I:["cm⁴","in⁴"],outer:["mm","in"],density:["kg/m³","lbm/ft³"]};
function convertModelValue(value,key,imperial,toCanonical=false){
  const pair=modelUnitPairs[key];if(!pair)throw Error("Unknown model quantity");
  return toCanonical?convertEngineeringUnits(value,pair[Number(imperial)],pair[0]):convertEngineeringUnits(value,pair[0],pair[Number(imperial)]);
}
if(typeof module!=="undefined")module.exports={convertEngineeringUnits,convertModelValue};
else {
  const unitsDialog=panel("unitsDialog",T("تبدیل واحدها","Unit conversion"));
  window.showEngineeringUnits=({model,density=null,onApply})=>{
    const draft=structuredClone(model),spatial=["truss3","frame3"].includes(model.kind);let rho=density,imperial=false;
    const categories=[...new Set(Object.values(engineeringUnits).map(r=>r.category))];
    const categoryFa={Length:"طول",Area:"مساحت","Section modulus":"مدول مقطع","Second moment of area":"ممان دوم سطح",Force:"نیرو",Moment:"گشتاور","Stress / Pressure":"تنش / فشار","Distributed load":"بار گسترده",Mass:"جرم","Mass density":"چگالی","Mass per length":"جرم بر طول",Angle:"زاویه",Temperature:"دما","Temperature change":"تغییر دما",Frequency:"فرکانس",Energy:"انرژی"};
    unitsDialog.innerHTML=closeButton+`<h2>${T("تبدیل واحدهای مهندسی","Engineering unit conversion")}</h2><div class="row"><button id="unitConvertTab" class="active">${T("مبدل","Converter")}</button><button id="unitModelTab">${T("ورودی‌های مدل","Model values")}</button></div>
      <div id="unitConvertPane"><div class="fields"><label>${T("کمیت","Quantity")}<select id="unitCategory">${categories.map(x=>`<option value="${x}">${T(categoryFa[x],x)}</option>`).join("")}</select></label><label>${T("مقدار","Value")}<input id="unitValue" type="number" step="any" value="1"></label><label>${T("از","From")}<select id="unitFrom" dir="ltr"></select></label><label>${T("به","To")}<select id="unitTo" dir="ltr"></select></label></div><p class="eq" dir="ltr" id="unitResult"></p><button id="unitSwap">${T("جابه‌جایی","Swap units")}</button></div>
      <div id="unitModelPane" hidden><p>${T("همان مدل را در واحدهای متریک داخلی یا US customary ویرایش کنید. فایل پروژه و موتور حل همچنان واحدهای متریک مشخص دارند؛ تغییر سیستم به تنهایی عدد داخلی را عوض نمی‌کند.","Edit the same model in native metric or US customary units. Project files and the solver retain their existing metric conventions; switching the display alone does not change model values.")}</p>
      <label>${T("سیستم نمایش","Display system")}<select id="unitSystem"><option value="metric">Metric (m, kN)</option><option value="us">US (ft, kip)</option></select></label><div id="unitModelFields"></div><p role="status" id="unitModelError" class="error"></p><button id="unitApply" class="action">${T("اعمال مقادیر","Apply values")}</button></div>`;
    const display=v=>String(Number(v.toPrecision(13)));
    const convert=()=>{try{$("unitResult").textContent=display(convertEngineeringUnits($("unitValue").valueAsNumber,$("unitFrom").value,$("unitTo").value))+" "+$("unitTo").value;}catch(e){$("unitResult").textContent=e.message;}};
    const options=()=>{const a=Object.keys(engineeringUnits).filter(k=>engineeringUnits[k].category===$("unitCategory").value);for(const id of ["unitFrom","unitTo"])$(id).innerHTML=a.map(k=>`<option>${k}</option>`).join("");$("unitTo").selectedIndex=Math.min(1,a.length-1);convert();};
    $("unitCategory").onchange=options;$("unitValue").oninput=convert;$("unitFrom").onchange=$("unitTo").onchange=convert;
    $("unitSwap").onclick=()=>{const a=$("unitFrom").value;$("unitFrom").value=$("unitTo").value;$("unitTo").value=a;convert();};options();
    let fields=new Map();
    const unit=key=>modelUnitPairs[key][Number(imperial)];
    const numeric=(id,key,value,set,disabled=false,positive=false)=>{fields.set(id,{key,set,positive});return `<input type="number" step="any" required ${disabled?"disabled":""} ${positive?'min="0"':""} data-model-unit="${id}" value="${display(convertModelValue(value,key,imperial))}">`;};
    function render(){
      fields=new Map();const locked=Boolean(draft.rules?.length),truss=["truss","truss3"].includes(draft.kind);
      const nodeCols=spatial?[["X","length",0],["Y","length",1],["Z","length",2],["Fx","force",3],["Fy","force",4],["Fz","force",5],...(truss?[]:[["Mx","moment",6],["My","moment",7],["Mz","moment",8]])]:[["X","length",0],["Y","length",1],["Fx","force",3],["Fy","force",4],...(truss?[]:[["Mz","moment",5]])];
      const nr=draft.nodes.map((r,i)=>[nameOf(i),...nodeCols.map(([_,key,j])=>numeric(`n${i}-${j}`,key,r[j],v=>r[j]=v,!spatial&&key==="length"&&(locked||(draft.kind==="beam"&&j===1))))]);
      const secCols=spatial?[["E","E",0],["A","A",1],...(truss?[]:[["Iy","I",2],["Iz","I",3],["G","E",4],["J","I",5]])]:[["E","E",0],["A","A",1],["I","I",2],["c","outer",3]];
      const sc=secCols.map(([l,key,j])=>`<label>${l} (${unit(key)})${numeric(`s${j}`,key,draft.section[j],v=>draft.section[j]=v,false,true)}</label>`).join("");
      const er=spatial||truss?"":table(["Member",`q0 (${unit("line")})`,`q1 (${unit("line")})`],draft.edges.map((r,i)=>[memberName(r),numeric(`e${i}-2`,"line",r[2],v=>r[2]=v),numeric(`e${i}-3`,"line",r[3],v=>r[3]=v)]));
      $("unitModelFields").innerHTML=`<h3>${T("مقطع مشترک","Shared section")}</h3><div class="fields" dir="ltr">${sc}${rho===null?"":`<label>ρ (${unit("density")})${numeric("rho","density",rho,v=>rho=v,false,true)}</label>`}</div>${locked?`<p>${T("مختصات دارای قید هندسی در این پنجره قفل هستند.","Coordinates are locked here while geometric rules exist.")}</p>`:""}<h3>${T("مختصات و بارهای گره‌ها","Nodal coordinates and loads")}</h3><div class="scrollTable" dir="ltr">${table(["Node",...nodeCols.map(([l,key])=>`${l} (${unit(key)})`)],nr)}</div>${er?`<h3>${T("بار گسترده اعضا (محور محلی)","Member distributed loads (local axis)")}</h3><div class="scrollTable" dir="ltr">${er}</div>`:""}`;
      validateFields();
    }
    function validateFields(){const invalid=[...$("unitModelFields").querySelectorAll("input:not(:disabled)")].some(el=>{const f=fields.get(el.dataset.modelUnit);try{return (f.positive&&el.valueAsNumber<=0)||!Number.isFinite(convertModelValue(el.valueAsNumber,f.key,imperial,true));}catch{return true;}});$("unitApply").disabled=invalid;return !invalid;}
    $("unitModelFields").oninput=e=>{const f=fields.get(e.target.dataset.modelUnit);if(!f)return;try{if(!f.positive||e.target.valueAsNumber>0)f.set(convertModelValue(e.target.valueAsNumber,f.key,imperial,true));$("unitModelError").textContent="";}catch(err){$("unitModelError").textContent=err.message;}validateFields();};
    $("unitSystem").onchange=()=>{if(!validateFields()){$("unitSystem").value=imperial?"us":"metric";return;}imperial=$("unitSystem").value==="us";render();};
    $("unitApply").onclick=()=>{if(!validateFields())return;try{
      if(spatial){validateSpace(draft);if(new Set(draft.nodes.map(r=>r.slice(0,3).join(","))).size!==draft.nodes.length)throw Error(T("گره‌های هم‌مکان مجاز نیستند.","Coincident nodes are not allowed."));}else{validate(draft);window.draft?.validateRules(draft);}
      if(confirm(T("مقادیر مدل جاری جایگزین شوند؟","Replace values in the current model?"))){onApply({model:structuredClone(draft),density:rho});unitsDialog.close();}
    }catch(e){$("unitModelError").textContent=e.message;}};
    const tab=(modelTab)=>{$("unitConvertPane").hidden=modelTab;$("unitModelPane").hidden=!modelTab;$("unitConvertTab").classList.toggle("active",!modelTab);$("unitModelTab").classList.toggle("active",modelTab);};
    $("unitConvertTab").onclick=()=>tab(false);$("unitModelTab").onclick=()=>tab(true);render();unitsDialog.showModal();
  };
  $("units").onclick=()=>showEngineeringUnits({model:m,onApply:r=>update(()=>{m=r.model;},true)});
}
