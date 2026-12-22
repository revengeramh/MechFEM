"use strict";
(() => {
  const panel=document.createElement("details");
  panel.id="memberStress";panel.className="memberStress pad";
  panel.innerHTML=`<summary>${T("مقاومت مصالح عضو انتخابی · دایره مور","Selected member strength · Mohr circle")}</summary>
    <p class="sub" id="msHelp"></p><div id="msBody" hidden>
      <div class="msFields">
        <label>${T("عضو","Member")} <select id="msMember"></select></label>
        <label>x/L (%) <input id="msStation" type="number" min="0" max="100" step="any" value="50"></label>
        <label>${T("تار مقطع","Section point")} <select id="msFiber"><option value="100">${T("تار بالایی","Top fiber")}</option><option value="-100">${T("تار پایینی","Bottom fiber")}</option></select></label>
        <label id="msRectLabel"><input id="msRect" type="checkbox"> ${T("تأیید مقطع مستطیلی توپر","Confirm solid rectangular section")}</label>
        <label id="msHeightLabel" hidden>y/c (%) <input id="msHeight" type="number" min="-100" max="100" value="0" step="any"></label>
        <label>θ (°) <input id="msAngle" type="number" step="any" value="0"></label>
        <label>${T("تنش تسلیم اختیاری","Optional yield strength")} (MPa) <input id="msYield" type="number" min="0" step="any" placeholder="—"></label>
      </div>
      <p class="sub" id="msAssumption"></p><p class="error" id="msError" role="status"></p>
      <div class="msResult"><div id="msTable" class="scrollTable" dir="ltr"></div>
       <svg id="msCircle" viewBox="0 0 500 260" role="img" aria-label="Member Mohr circle"></svg></div>
      <button id="msReport">${T("گزارش تنش نقطه‌ای","Point stress report")}</button>
    </div>`;
  $("output").after(panel);
  const open=document.createElement("button");open.id="msOpen";open.type="button";open.textContent=T("دایره مور عضو","Member Mohr circle");
  $("views").after(open);open.onclick=()=>{panel.open=true;panel.scrollIntoView({block:"nearest"});sync(true);};
  let previousSection="",previousAns=null,previousSelection="",snapshot=null;
  const show=x=>x===null?"—":x===Infinity?"∞":fmt(x);
  function circle(o){
    const c=o.c,r=o.r,k=100/(r||Math.max(Math.abs(c)*.15,1)),X=v=>250+(v-c)*k,Y=v=>125-v*k;
    const label=(x,y,v)=>`<text x="${x}" y="${y}" text-anchor="middle">${v}</text>`;
    const line=(x,y,a,b,color,w=1.5)=>`<line x1="${x}" y1="${y}" x2="${a}" y2="${b}" stroke="${color}" stroke-width="${w}"/>`;
    const dot=(x,y,color)=>`<circle cx="${x}" cy="${y}" r="5" fill="${color}"/>`;
    return line(20,125,480,125,"#8a9baa")+line(250,18,250,231,"#8a9baa55")+
      (Math.abs(X(0)-250)<225?line(X(0),16,X(0),230,"#8a9baa"):"")+
      `<circle cx="250" cy="125" r="${r*k}" fill="#159b8c15" stroke="#159b8c" stroke-width="2.5"/>`+
      line(X(o.sx),Y(o.shear),X(o.sy),Y(-o.shear),"#338bcc",2)+dot(X(o.sx),Y(o.shear),"#338bcc")+
      line(250,125,X(o.xp),Y(o.tp),"#e6a034",3)+dot(X(o.xp),Y(o.tp),"#e6a034")+
      label(450,114,"σ (MPa)")+label(250,15,"τ (MPa)")+label(145,245,"σ₂ = "+show(o.q))+label(355,245,"σ₁ = "+show(o.p))+
      label(250,258,"C = "+show(c)+" MPa");
  }
  function calculate(){
    snapshot=null;$("msReport").disabled=true;
    const tr=m?.kind==="truss",index=+$("msMember").value,member=ans?.members[index];
    $("msError").textContent="";$("msTable").replaceChildren();$("msCircle").replaceChildren();
    if(!member)return;
    const p=$("msStation").valueAsNumber,angle=$("msAngle").valueAsNumber,S=$("msYield").value===""?null:$("msYield").valueAsNumber;
    const rectangle=!tr&&$("msRect").checked,height=rectangle?$("msHeight").valueAsNumber:+$("msFiber").value;
    $("msHeightLabel").hidden=!rectangle;$("msFiber").disabled=rectangle||tr;
    $("msAssumption").textContent=tr?T("خرپای مفصلی: فقط تنش محوری یکنواخت.","Pin-jointed truss: uniform axial stress only."):
      rectangle?T("مقطع مستطیلی توپر تأییدشده؛ برش سهموی و تنش نرمال خطی. دور از ناپیوستگی و بارهای متمرکز.","Confirmed solid rectangle: parabolic shear and linear normal stress. Away from discontinuities and concentrated loads."):
      T("فقط تار بیرونی، تنش برشی صفر در مدل تیر متقارن و بدون کشش سطحی. هندسه مقطع از A و I حدس زده نمی‌شود.","Extreme fiber only: zero beam shear on a traction-free outer surface. Geometry is not inferred from A and I.");
    if(!Number.isFinite(p)||p<0||p>100||!Number.isFinite(angle)||Math.abs(angle)>1e6||(S!==null&&(!Number.isFinite(S)||S<=0))){
      $("msError").textContent=T("ورودی‌ها را بررسی کنید.","Check input ranges.");return;
    }
    try{
      const f=member.at(p*member.L/100),o=Strength.memberPoint(m.kind,m.section,f,height,rectangle,angle,S);
      const quantities=[["x (m)",f.x],["N (kN)",f.N],...(tr?[]:[["V (kN)",f.V],["M (kN·m)",f.M]]),
        ["σx (MPa)",o.sx],["τxy (MPa)",o.shear],["σ₁ (MPa)",o.p],["σ₂ (MPa)",o.q],
        ["τmax, 3D (MPa)",o.absolute],["von Mises (MPa)",o.vm],["Tresca (MPa)",o.tr],
        ["σx′ (MPa)",o.xp],["σy′ (MPa)",o.yp],["τ′ (MPa)",o.tp],...(S===null?[]:[["n VM",o.nVM],["n Tresca",o.nT]])];
      $("msTable").innerHTML=table(["Quantity","Value"],quantities.map(([k,v])=>[k,show(v)]));
      $("msCircle").innerHTML=circle(o);
      const inputs=[["Member",memberName(m.edges[index])],["x/L (%)",p],["y/c (%)",tr?"—":height],["θ (°)",angle],["A (cm²)",m.section[1]],["I (cm⁴)",m.section[2]],["c (mm)",m.section[3]],["Section model",tr?"Truss":rectangle?"Confirmed solid rectangle":"Extreme fiber"],...(S===null?[]:[["Yield (MPa)",S]])];
      snapshot={title:T("تنش نقطه‌ای عضو و دایره مور","Member point stress and Mohr circle"),model:{kind:m.kind},inputs,
        sections:[["Point stress",T("نتایج نقطه‌ای","Point results"),["Quantity","Value"],quantities]],
        steps:[$("msAssumption").textContent,"σx = N/A − My/I",...(rectangle?["τxy = −3V/(2A)(1 − (y/c)²)"]:[]),"C = (σx + σy)/2; R = hypot((σx − σy)/2, τxy)"],
        note:T("فقط ارزیابی نقطه‌ای مدل خطی؛ ضریب تسلیم کنترل ایمنی سازه یا آیین‌نامه نیست.","Pointwise linear-model evaluation; yield ratio is not structural safety or design-code approval."),figures:[["#msCircle","Mohr circle"]]};
      $("msReport").disabled=false;
    }catch(e){$("msError").textContent=e.message==="sectionGeometry"?T("A، I و c با مقطع مستطیلی توپر سازگار نیستند. حالت تار بیرونی را انتخاب کنید یا مدل مقطع را اصلاح کنید.","A, I and c are inconsistent with a solid rectangle. Use an extreme fiber or correct the section properties."):T("تنش نقطه‌ای قابل محاسبه نیست. ورودی‌ها را بررسی کنید.","Point stress unavailable. Check the inputs.");}
  }
  function sync(force=false){
    const ready=Boolean(ans?.members.length);open.disabled=!ready;$("msBody").hidden=!ready;
    $("msHelp").textContent=ready?T("از نتیجه حل فعلی استفاده می‌کند؛ عضو و موقعیت را تغییر دهید.","Uses the live solved model; select a member and station."):T("ابتدا مدل پایدار را حل کنید.","Solve a stable model first.");
    if(!ready){snapshot=null;$("msReport").disabled=true;previousAns=null;return;}
    const section=JSON.stringify([m.kind,m.section]),selection=JSON.stringify(sel);
    if(section!==previousSection){$("msRect").checked=false;previousSection=section;}
    if(force||previousAns!==ans||previousSelection!==selection){
      const old=+$("msMember").value;
      $("msMember").innerHTML=m.edges.map((e,i)=>`<option value="${i}">${memberName(e)}</option>`).join("");
      const index=sel?.[0]==="e"?sel[1]:Math.min(old,m.edges.length-1);
      $("msMember").value=String(index);
      if($("position")&&$("member")?.value===$("msMember").value)$("msStation").value=+$("position").value/10;
      $("msRectLabel").hidden=m.kind==="truss";
      previousAns=ans;previousSelection=selection;
      calculate();
    }
  }
  for(const id of ["msStation","msFiber","msRect","msHeight","msAngle","msYield"])$(id).addEventListener("input",calculate);
  $("msMember").onchange=()=>{
    sel=["e",+$("msMember").value];inspector();draw();results();calculate();
  };
  $("output").addEventListener("input",e=>{
    if(e.target.id==="position"&&$("member")?.value===$("msMember").value){
      $("msStation").value=+e.target.value/10;calculate();
    }
  });
  $("msReport").onclick=()=>{if(snapshot&&previousAns===ans)analysisReport("member-stress",snapshot);};
  const observer=new MutationObserver(()=>sync());
  observer.observe($("output"),{childList:true});
  observer.observe($("props"),{childList:true});
  sync(true);
})();
