"use strict";
// Uniaxial elastic stress-life interpolation and explicit Miner damage.
function fatigueCurve(n,s){
  if(!Array.isArray(n)||!Array.isArray(s)||n.length<2||n.length!==s.length||
    n.some((v,i)=>!Number.isFinite(v)||v<1||(i>0&&v<=n[i-1]))||
    s.some((v,i)=>!Number.isFinite(v)||v<=0||(i>0&&v>=s[i-1])))throw Error("S-N data must have increasing lives and decreasing positive amplitudes");
  const ln=n.map(Math.log),ls=s.map(Math.log);
  if(ln.some((v,i)=>i>0&&v<=ln[i-1])||ls.some((v,i)=>i>0&&v>=ls[i-1]))throw Error("S-N knots exceed logarithmic coordinate precision");
  return {n,s,ln,ls};
}
function fatigueLife(c,a){
  if(!Number.isFinite(a)||a<0)throw Error("Invalid stress amplitude");
  if(a===0)return Infinity;
  const {n,s,ln,ls}=c,last=s.length-1,tol=8*Number.EPSILON;
  if(a/s[last]<1-tol||a/s[0]>1+tol)throw Error("Stress outside supplied S-N data; no extrapolation");
  a=Math.max(s[last],Math.min(s[0],a));
  const exact=s.indexOf(a);if(exact>=0)return n[exact];
  const i=s.findIndex(v=>v<a)-1;
  const ratio=(Math.log(a)-ls[i])/(ls[i+1]-ls[i]);
  const life=Math.exp(ln[i]+ratio*(ln[i+1]-ln[i]));
  if(!Number.isFinite(life)||life<1)throw Error("Invalid interpolated life");
  return life;
}
function fatigueDamage(n,s,blocks,su=null){
  const curve=fatigueCurve(n,s);
  if(!Array.isArray(blocks)||!blocks.length||blocks.some(row=>!Array.isArray(row)||row.length!==3||!row.every(Number.isFinite)||row[0]<0||row[2]<0))throw Error("Invalid fatigue blocks");
  if(su!==null&&(!Number.isFinite(su)||su<=0))throw Error("Ultimate strength must be positive");
  const rows=blocks.map(([a,mean,count])=>{
    if(su===null&&mean!==0)throw Error("Nonzero mean stress requires explicit Goodman correction");
    if(su!==null&&(mean>=su||a>=su-mean))throw Error("Ultimate strength must exceed every tensile maximum stress");
    const eq=su===null?a:a/(1-Math.max(0,mean)/su),life=fatigueLife(curve,eq);
    return {equivalent_amplitude:eq,life_cycles:life,block_damage:count/life};
  });
  const total=rows.reduce((a,r)=>a+r.block_damage,0);
  if(!Number.isFinite(total))throw Error("Non-finite damage");
  return {rows,total_damage:total,spectrum_repeats_to_unity:total===0?Infinity:1/total};
}
if(typeof module!=="undefined")module.exports={fatigueCurve,fatigueLife,fatigueDamage};
else (()=>{
  const d=panel("fatigueDialog",T("تحلیل خستگی","Fatigue analysis"));
  $("fatigue").onclick=()=>{
    d.innerHTML=closeButton+`<h2>${T("خستگی؛ روش تنش-عمر","Fatigue: stress-life method")}</h2>
      <p>${T("نمونه‌ی آموزشی؛ داده‌های واقعی S-N و چرخه‌ها را وارد کنید. تنش‌ها بر حسب MPa هستند. مدل تک‌محوره‌ی الاستیک است و کنترل تسلیم، ایمنی یا شمارش چرخه انجام نمی‌دهد.","Illustrative example; enter your actual S-N data and counted stress cycles. Stresses are in MPa. Uniaxial elastic model; no yield, safety-code or cycle-counting check.")}</p>
      <label>${T("منحنی S-N، هر سطر: تعداد چرخه تا شکست، دامنه‌ی تنش","S-N curve, each line: cycles to failure, stress amplitude")}<textarea id="fatSN" rows="4" dir="ltr">10000,400\n100000,200\n1000000,100</textarea></label>
      <label>${T("بلوک بار، هر سطر: دامنه‌ی تنش (نصف بازه)، تنش میانگین، تعداد چرخه","Load blocks, each line: stress amplitude (half range), mean stress, counted cycles")}<textarea id="fatBlocks" rows="4" dir="ltr">200,0,20000\n100,0,100000</textarea></label>
      <div class="row"><label><input id="fatGoodman" type="checkbox"> ${T("اصلاح گودمن کششی؛ بدون امتیاز فشار","Tensile Goodman correction; no compression credit")}</label><label>${T("استحکام کششی نهایی","Ultimate tensile strength")} (MPa)<input type="number" id="fatSu" value="500" min="0" step="any" disabled></label></div>
      <button id="fatRun" class="action">${T("محاسبه","Calculate")}</button><p class="error" role="status" id="fatError"></p><div id="fatOut"></div>`;
    const invalidate=()=>{$("fatOut").replaceChildren();$("fatError").textContent="";};
    for(const id of ["fatSN","fatBlocks","fatSu"])$(id).oninput=invalidate;
    $("fatGoodman").onchange=()=>{$("fatSu").disabled=!$("fatGoodman").checked;invalidate();};
    const parse=(id,cols)=>{
      const rows=$(id).value.split(/\r?\n/).filter(v=>v.trim()).map(v=>v.split(/[,،]/).map(s=>s.trim()===""?NaN:Number(s)));
      if(!rows.length||rows.length>100||rows.some(r=>r.length!==cols||!r.every(Number.isFinite)))throw Error("Enter 1–100 valid comma-separated rows");
      return rows;
    };
    $("fatRun").onclick=()=>{
      invalidate();
      try{
        const sn=parse("fatSN",2),blocks=parse("fatBlocks",3),n=sn.map(r=>r[0]),s=sn.map(r=>r[1]);
        const out=fatigueDamage(n,s,blocks,$("fatGoodman").checked?$("fatSu").valueAsNumber:null);
        const headers=["Block","Amplitude (MPa)","Mean (MPa)","Cycles","Equivalent (MPa)","Life (cycles)","Damage"];
        const rows=blocks.map((b,i)=>[i+1,...b,out.rows[i].equivalent_amplitude,out.rows[i].life_cycles,out.rows[i].block_damage]);
        const ln=n.map(Math.log10),ls=s.map(Math.log10),X=v=>70+540*(Math.log10(v)-ln[0])/(ln.at(-1)-ln[0]),Y=v=>185-150*(Math.log10(v)-ls.at(-1))/(ls[0]-ls.at(-1));
        const points=sn.map(([N,S])=>`${X(N)},${Y(S)}`).join(" "),markers=out.rows.filter(r=>Number.isFinite(r.life_cycles)).map(r=>`<circle cx="${X(r.life_cycles)}" cy="${Y(r.equivalent_amplitude)}" r="5" fill="#d48942"/>`).join("");
        $("fatOut").innerHTML=`<h3>${T("منحنی تنش-عمر (لگاریتمی)","S-N curve (log-log)")}</h3><svg viewBox="0 0 680 230" role="img" aria-label="S-N curve, log-log" dir="ltr"><path d="M70 20V185H610" stroke="currentColor" fill="none"/><polyline points="${points}" stroke="var(--accent,#13837b)" stroke-width="3" fill="none"/>${markers}<text x="70" y="210" fill="currentColor">${fmt(n[0])}</text><text x="565" y="210" fill="currentColor">${fmt(n.at(-1))}</text><text x="6" y="40" fill="currentColor">${fmt(s[0])}</text><text x="6" y="185" fill="currentColor">${fmt(s.at(-1))}</text><text x="280" y="225" fill="currentColor">N (cycles)</text><text x="6" y="13" fill="currentColor">S (MPa)</text></svg>
          <h3>${T("آسیب تجمعی ماینر","Miner cumulative damage")} · <span id="fatTotal" dir="ltr">${fmt(out.total_damage)}</span></h3>
          <p>${T("تکرار تخمینی همین طیف تا آسیب واحد","Estimated repeats of this spectrum to D=1")}: <b id="fatRepeats" dir="ltr">${fmt(out.spectrum_repeats_to_unity)}</b>. ${T("حد آسیب واحد یک فرض مدل است، نه تضمین ایمنی یا عمر واقعی.","Unity damage is a model assumption, not a safety guarantee or actual lifespan.")}</p>
          <div class="scrollTable" dir="ltr">${table(headers,rows)}</div><button id="fatReport">${T("گزارش","Report")}</button><button id="fatCsv">CSV ↓</button>`;
        $("fatReport").onclick=()=>analysisReport("fatigue",{
          title:T("خستگی؛ روش تنش-عمر","Fatigue: stress-life method"),model:{kind:"S-N / Miner"},
          inputs:[["Goodman",$("fatGoodman").checked?"Enabled":"Disabled"],...($("fatGoodman").checked?[["Ultimate tensile strength (MPa)",$("fatSu").valueAsNumber]]:[])],
          sections:[["SN curve",T("داده‌های منحنی تنش-عمر","S-N curve data"),["Cycles to failure","Amplitude (MPa)"],sn],
          ["Blocks",T("بلوک‌های بار و آسیب","Load blocks and damage"),headers,rows]],
          steps:[T("درون‌یابی لگاریتمی منحنی؛ بدون برون‌یابی.","Log-log interpolation of S-N data; no extrapolation."),"Sa,eq = Sa / (1 − max(Sm,0)/Su)  (Goodman enabled)","D = Σ ni/Ni"],
          checks:[["Miner D",out.total_damage],["Repeats to D=1",out.spectrum_repeats_to_unity]],
          note:T("حد آسیب واحد فرض مدل است؛ کنترل تسلیم، ایمنی، شمارش چرخه یا تضمین عمر وجود ندارد.","Unity damage is a model assumption; no yield, safety, cycle counting, or lifetime guarantee."),
          figures:[["#fatOut svg",T("منحنی تنش-عمر لگاریتمی","Log-log S-N curve")]]
        });
        $("fatCsv").onclick=()=>downloadFile("MechFEM-fatigue.csv","\ufeff"+[["S-N cycles","S-N amplitude (MPa)"],...sn,[],["Goodman ultimate strength (MPa)",$("fatGoodman").checked?$("fatSu").value:"disabled"],headers,...rows,["Total damage",out.total_damage],["Spectrum repeats",out.spectrum_repeats_to_unity]].map(r=>r.join(",")).join("\n"),"text/csv");
      }catch(e){$("fatError").textContent=e.message;}
    };
    d.showModal();$("fatRun").click();
  };
})();
