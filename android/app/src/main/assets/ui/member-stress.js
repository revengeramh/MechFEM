"use strict";
(() => {
  const panel=document.createElement("details");
  panel.id="memberStress";panel.className="memberStress pad";
  panel.innerHTML=`<summary>${T("مقاومت مصالح عضو انتخابی · دایره مور","Selected member strength · Mohr circle")}</summary>
    <p class="sub" id="msHelp"></p><div id="msBody" hidden>
      <section class="msControls"><div class="msFields">
        <label>${T("عضو","Member")} <select id="msMember"></select></label>
        <label>x/L (%) <div class="msRange"><input id="msStationSlider" aria-label="x/L (%)" type="range" min="0" max="100" step="1" value="50"><input id="msStation" aria-label="x/L exact (%)" type="number" min="0" max="100" step="any" value="50"></div></label>
        <label>${T("تار مقطع","Section point")} <select id="msFiber"><option value="100">${T("تار بالایی","Top fiber")}</option><option value="-100">${T("تار پایینی","Bottom fiber")}</option></select></label>
        <label id="msRectLabel"><input id="msRect" type="checkbox"> ${T("تأیید مقطع مستطیلی توپر","Confirm solid rectangular section")}</label>
        <label id="msHeightLabel" hidden>y/c (%) <input id="msHeight" type="number" min="-100" max="100" value="0" step="any"></label>
        <label>θ (°) <div class="msRange"><input id="msAngleSlider" aria-label="θ (°)" type="range" min="-180" max="180" step="1" value="0"><input id="msAngle" aria-label="θ exact (°)" type="number" step="any" value="0"></div></label>
        <label>${T("تنش تسلیم اختیاری","Optional yield strength")} (MPa) <input id="msYield" type="number" min="0" step="any" placeholder="—"></label>
      </div>
      <p class="sub" id="msAssumption"></p><p class="error" id="msError" role="status"></p>
      <section id="msRectFix" hidden class="msRectFix">
        <strong>${T("تعریف مقطع مستطیلی واقعی","Define actual rectangular section")}</strong>
        <p class="sub">${T("عرض و ارتفاع واقعی مقطع را وارد کنید. فقط با دکمه زیر، خواص مقطع همه اعضا تغییر می‌کند و سازه دوباره حل می‌شود؛ واگرد قابل استفاده است.","Enter the actual section dimensions. Only Apply changes the shared section of all members and re-solves the structure; Undo is available.")}</p>
        <div class="msFields">
          <label>${T("عرض","Width")} (mm)<input id="msRectWidth" type="number" min="0" step="any" placeholder="—"></label>
          <label>${T("ارتفاع","Depth")} (mm)<input id="msRectDepth" type="number" min="0" step="any" placeholder="—"></label>
        </div>
        <button id="msRectApply" type="button">${T("اعمال مقطع و حل دوباره","Apply section & re-solve")}</button>
        <p id="msRectInputError" class="error" role="status"></p>
      </section>
      </section>
      <section class="msVisual"><p id="msPreviewNotice" class="msPreviewNotice" role="status" hidden></p><div class="msCharts"><svg id="msCircle" viewBox="0 0 500 260" role="img" aria-label="Member Mohr circle"></svg><svg id="msDistribution" viewBox="0 0 640 225" role="img" aria-label="Member stress distribution"></svg></div><div id="msSummary" class="msSummary" dir="ltr"></div>
      <details class="msDetails"><summary>${T("جدول کامل مقادیر","Full numeric results")}</summary><div id="msTable" class="scrollTable" dir="ltr"></div></details>
      <button id="msReport">${T("گزارش تنش نقطه‌ای","Point stress report")}</button></section>
    </div>`;
  $("output").after(panel);
  const open=document.createElement("button");open.id="msOpen";open.type="button";open.textContent=T("دایره مور عضو","Member Mohr circle");
  $("views").after(open);open.onclick=()=>{panel.open=true;sync(true);};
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
  function distribution(o,height,rectangle){
    const y=h=>112-h*.8,ns=Math.max(Math.abs(o.normalTop),Math.abs(o.normalBottom),1e-12),
      ss=Math.max(Math.abs(o.peakShear||0),1e-12),X=v=>160+110*v/ns,Q=v=>480+110*v/ss;
    const label=(x,y,v)=>`<text x="${x}" y="${y}" text-anchor="middle">${v}</text>`;
    const line=(x,y,a,b,color,w=1.5)=>`<line x1="${x}" y1="${y}" x2="${a}" y2="${b}" stroke="${color}" stroke-width="${w}"/>`;
    const dot=(x,y,color)=>`<circle cx="${x}" cy="${y}" r="5" fill="${color}"/>`;
    const n=o.normalTop*(height+100)/200+o.normalBottom*(100-height)/200;
    let html=label(160,20,"σx (MPa)")+line(160,32,160,192,"#8296a0")+line(30,112,290,112,"#8296a055")+
      line(X(o.normalTop),32,X(o.normalBottom),192,"#279e90",3)+dot(X(n),y(height),"#e6a034")+
      label(160,208,T("بالا: ","Top: ")+show(o.normalTop)+" · "+T("پایین: ","Bottom: ")+show(o.normalBottom))+
      label(480,20,"τxy (MPa)");
    if(rectangle){
      const pts=Array.from({length:41},(_,i)=>{const h=-100+i*5;return Q(o.peakShear*(1-(h/100)**2))+","+y(h);}).join(" ");
      html+=line(480,32,480,192,"#8296a0")+line(340,112,620,112,"#8296a055")+
        `<polyline points="${pts}" fill="none" stroke="#279e90" stroke-width="3"/>`+
        dot(Q(o.shear),y(height),"#e6a034")+label(480,208,"τ(y=0) = "+show(o.peakShear));
    }else html+=label(480,112,T("هندسه لازم است","Geometry required"))+label(480,135,T("فقط تار بیرونی","Extreme fiber only"));
    return html;
  }
  function renderMarker(){
    svg.querySelector("#memberStressMarker")?.remove();
    if(!panel.open||!snapshot||previousAns!==ans)return;
    const i=+$("msMember").value,e=m.edges[i],p=$("msStation").valueAsNumber/100;
    if(!e||!Number.isFinite(p)||p<0||p>1)return;
    const a=point(m.nodes[e[0]]),b=point(m.nodes[e[1]]),dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);
    if(!L)return;
    let x=a[0]+p*dx,y=a[1]+p*dy;
    const g=document.createElementNS("http://www.w3.org/2000/svg","g");g.id="memberStressMarker";g.setAttribute("pointer-events","none");
    const l=document.createElementNS(g.namespaceURI,"line");l.setAttribute("x1",x+dy/L*10);l.setAttribute("y1",y-dx/L*10);l.setAttribute("x2",x-dy/L*10);l.setAttribute("y2",y+dx/L*10);l.setAttribute("stroke","#e6a034");l.setAttribute("stroke-width","3");
    const dot=document.createElementNS(g.namespaceURI,"circle");dot.setAttribute("cx",x);dot.setAttribute("cy",y);dot.setAttribute("r","4");dot.setAttribute("fill","#e6a034");g.append(l,dot);svg.append(g);
  }
  window.memberStressView={onDraw:renderMarker};
  panel.addEventListener("toggle",renderMarker);
  function calculate(){
    snapshot=null;$("msReport").disabled=true;renderMarker();
    const tr=m?.kind==="truss",index=+$("msMember").value,member=ans?.members[index];
    $("msError").textContent="";$("msSummary").replaceChildren();$("msTable").replaceChildren();$("msCircle").replaceChildren();$("msDistribution").replaceChildren();$("msDistribution").hidden=tr;
    if(!member)return;
    const p=$("msStation").valueAsNumber,angle=$("msAngle").valueAsNumber,S=$("msYield").value===""?null:$("msYield").valueAsNumber;
    if(Number.isFinite(p))$("msStationSlider").value=String(p);
    if(Number.isFinite(angle))$("msAngleSlider").value=String(angle>=-180&&angle<=180?angle:((angle+180)%360+360)%360-180);
    const requested=!tr&&$("msRect").checked;
    let rectangle=requested,height=rectangle?$("msHeight").valueAsNumber:+$("msFiber").value,fallback=false;
    $("msPreviewNotice").hidden=true;$("msPreviewNotice").textContent="";
    $("msRectFix").hidden=true;$("msRectInputError").textContent="";
    $("msHeightLabel").hidden=!rectangle;$("msFiber").disabled=rectangle||tr;
    const assume=()=>tr?T("خرپای مفصلی: فقط تنش محوری یکنواخت.","Pin-jointed truss: uniform axial stress only."):
      rectangle?T("مقطع مستطیلی توپر تأییدشده؛ برش سهموی و تنش نرمال خطی. دور از ناپیوستگی و بارهای متمرکز.","Confirmed solid rectangle: parabolic shear and linear normal stress. Away from discontinuities and concentrated loads."):
      T("فقط تار بیرونی، تنش برشی صفر در مدل تیر متقارن و بدون کشش سطحی. هندسه مقطع از A و I حدس زده نمی‌شود.","Extreme fiber only: zero beam shear on a traction-free outer surface. Geometry is not inferred from A and I.");
    $("msAssumption").textContent=assume();
    if(!Number.isFinite(p)||p<0||p>100||!Number.isFinite(angle)||Math.abs(angle)>1e6||(S!==null&&(!Number.isFinite(S)||S<=0))){
      $("msError").textContent=T("ورودی‌ها را بررسی کنید.","Check input ranges.");return;
    }
    try{
      const f=member.at(p*member.L/100);
      let o;
      try{o=Strength.memberPoint(m.kind,m.section,f,height,rectangle,angle,S);}
      catch(e){
        if(!requested||e.message!=="sectionGeometry")throw e;
        // Do not imply that the requested rectangular-section shear is valid.
        // Recover a fresh extreme-fiber result from the same current solution.
        fallback=true;rectangle=false;height=+$("msFiber").value;
        o=Strength.memberPoint(m.kind,m.section,f,height,false,angle,S);
        $("msHeightLabel").hidden=true;$("msFiber").disabled=false;$("msRectFix").hidden=false;
        $("msAssumption").textContent=assume();
        $("msError").textContent=T("خواص A، I و c با مستطیل توپر سازگار نیستند. برش داخلی محاسبه نشده؛ مقطع واقعی را تعریف کنید یا تیک مستطیل را بردارید.","A, I and c are inconsistent with a solid rectangle. Interior shear is not calculated; enter the actual dimensions or clear the rectangle option.");
        $("msPreviewNotice").hidden=false;$("msPreviewNotice").textContent=T("نمایش معتبر تنش تار بیرونی — نه نتیجه مقطع مستطیلی درخواست‌شده.","Valid extreme-fiber results — not the requested rectangular-section result.");
      }
      const quantities=[["x (m)",f.x],["N (kN)",f.N],...(tr?[]:[["V (kN)",f.V],["M (kN·m)",f.M]]),
        ["σx (MPa)",o.sx],["τxy (MPa)",o.shear],...(tr?[]:[["σ top (MPa)",o.normalTop],["σ bottom (MPa)",o.normalBottom],...(rectangle?[["τ(y=0) (MPa)",o.peakShear]]:[])]),["σ₁ (MPa)",o.p],["σ₂ (MPa)",o.q],
        ["τmax, 3D (MPa)",o.absolute],["von Mises (MPa)",o.vm],["Tresca (MPa)",o.tr],
        ["σx′ (MPa)",o.xp],["σy′ (MPa)",o.yp],["τ′ (MPa)",o.tp],...(S===null?[]:[["n VM",o.nVM],["n Tresca",o.nT]])];
      $("msTable").innerHTML=table(["Quantity","Value"],quantities.map(([k,v])=>[k,show(v)]));
      for(const [label,value] of [[T("تنش اصلی بزرگ‌تر در صفحه σ₁","Major in-plane principal stress σ₁"),o.p],[T("تنش اصلی کوچک‌تر در صفحه σ₂","Minor in-plane principal stress σ₂"),o.q],[T("بیشینه برش سه‌بعدی τmax","Maximum 3D shear τmax"),o.absolute],[T("تنش معادل ون مایزز","von Mises equivalent stress"),o.vm]]) {
        const card=document.createElement("div"),name=document.createElement("small"),number=document.createElement("b");
        name.textContent=label;number.textContent=show(value)+" MPa";card.append(name,number);$("msSummary").append(card);
      }
      $("msCircle").innerHTML=circle(o);if(!tr)$("msDistribution").innerHTML=distribution(o,height,rectangle);
      const inputs=[["Member",memberName(m.edges[index])],["x/L (%)",p],["y/c (%)",tr?"—":height],["θ (°)",angle],["A (cm²)",m.section[1]],["I (cm⁴)",m.section[2]],["c (mm)",m.section[3]],["Section model",tr?"Truss":rectangle?"Confirmed solid rectangle":"Extreme fiber"],...(S===null?[]:[["Yield (MPa)",S]])];
      if(fallback)return;
      snapshot={title:T("تنش نقطه‌ای عضو و دایره مور","Member point stress and Mohr circle"),model:{kind:m.kind},inputs,
        sections:[["Point stress",T("نتایج نقطه‌ای","Point results"),["Quantity","Value"],quantities]],
        steps:[$("msAssumption").textContent,"σx = N/A − My/I",...(rectangle?["τxy = −3V/(2A)(1 − (y/c)²)"]:[]),"C = (σx + σy)/2; R = hypot((σx − σy)/2, τxy)"],
        note:T("فقط ارزیابی نقطه‌ای مدل خطی؛ ضریب تسلیم کنترل ایمنی سازه یا آیین‌نامه نیست.","Pointwise linear-model evaluation; yield ratio is not structural safety or design-code approval."),figures:[["#msCircle","Mohr circle"],...(!tr?[["#msDistribution","Section stress diagram"]]:[])]};
      $("msReport").disabled=false;renderMarker();
    }catch(e){$("msError").textContent=e.message==="sectionGeometry"?T("A، I و c با مقطع مستطیلی توپر سازگار نیستند. حالت تار بیرونی را انتخاب کنید یا مدل مقطع را اصلاح کنید.","A, I and c are inconsistent with a solid rectangle. Use an extreme fiber or correct the section properties."):T("تنش نقطه‌ای قابل محاسبه نیست. ورودی‌ها را بررسی کنید.","Point stress unavailable. Check the inputs.");}
  }
  function sync(force=false){
    const ready=Boolean(ans?.members.length);open.disabled=!ready;$("msBody").hidden=!ready;
    $("msHelp").textContent=ready?T("از نتیجه حل فعلی استفاده می‌کند؛ عضو و موقعیت را تغییر دهید.","Uses the live solved model; select a member and station."):T("ابتدا مدل پایدار را حل کنید.","Solve a stable model first.");
    if(!ready){snapshot=null;$("msReport").disabled=true;$("msPreviewNotice").hidden=true;$("msRectFix").hidden=true;previousAns=null;renderMarker();return;}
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
  $("msRectApply").onclick=()=>{
    const b=$("msRectWidth").valueAsNumber,h=$("msRectDepth").valueAsNumber,A=b*h/100,I=b*h**3/120000,c=h/2;
    if(![b,h,A,I,c].every(v=>Number.isFinite(v)&&v>0)){
      $("msRectInputError").textContent=T("عرض و ارتفاع واقعی و مثبت را وارد کنید.","Enter positive, finite actual width and depth.");return;
    }
    const before=JSON.stringify(m.section);
    const target=[m.section[0],A,I,c];
    if(JSON.stringify(target)!==before)update(()=>m.section.splice(1,3,A,I,c));
    if(JSON.stringify(m.section)!==JSON.stringify(target)){
      $("msRectInputError").textContent=T("تغییر مقطع پذیرفته نشد. ورودی‌ها را بررسی کنید.","Section change was not accepted. Check the dimensions.");return;
    }
    previousSection=JSON.stringify([m.kind,m.section]);
    $("msRect").checked=true;sync(true);
  };
  for(const [slider,input] of [["msStationSlider","msStation"],["msAngleSlider","msAngle"]])$(slider).addEventListener("input",()=>{$(input).value=$(slider).value;calculate();});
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
