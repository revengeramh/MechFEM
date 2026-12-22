"use strict";
(() => {
  // Organize the existing commands without changing their handlers or model.
  const bar=document.querySelector("#workspace .bar"),ribbon=document.createElement("section");
  ribbon.id="workspaceRibbon";ribbon.setAttribute("aria-label",T("ابزارهای مهندسی","Engineering tools"));
  const groups=[
    [T("ورود و داده‌ها","Model & data"),["photo","ask","recovery","catalog","units","exchange"]],
    [T("تحلیل سازه","Structural analysis"),["space3","buckle","vibrate","loadCases","influence"]],
    [T("تحلیل پیشرفته","Advanced analysis"),["fatigue","nonlinear","plate","shell"]],
    [T("آموزش و راهنما","Learning & support"),["strength","learn","support","newReleaseBadge"]]
  ];
  for(const [title,ids] of groups){
    const group=document.createElement("section"),label=document.createElement("h3"),buttons=document.createElement("div");
    group.className="ribbonGroup";label.textContent=title;buttons.className="ribbonCommands";
    for(const id of ids){const command=$(id);if(command)buttons.append(command);}
    group.append(label,buttons);ribbon.append(group);
  }
  bar.after(ribbon);
  bar.querySelector(".extras")?.remove();
  const toggle=document.createElement("button");toggle.id="ribbonToggle";toggle.type="button";toggle.setAttribute("aria-controls","workspaceRibbon");
  bar.append(toggle);
  const preference="mechfem.ribbonCollapsed";
  const setRibbon=collapsed=>{ribbon.hidden=collapsed;toggle.setAttribute("aria-expanded",String(!collapsed));
    toggle.textContent=collapsed?T("نمایش ابزارها","Show tools"):T("جمع کردن ابزارها","Collapse tools");};
  setRibbon(localStorage.getItem(preference)==="yes");
  toggle.onclick=()=>{setRibbon(!ribbon.hidden);localStorage.setItem(preference,ribbon.hidden?"yes":"no");};

  const tools=$("tools"),stage=$("stage");
  const pan=document.createElement("button");pan.id="panTool";pan.type="button";pan.textContent=T("حرکت نما","Pan");
  pan.title=T("کشیدن نما بدون تغییر مدل؛ کلید وسط ماوس نیز فعال است.","Move view without editing; middle mouse also pans.");
  tools.insertBefore(pan,$("fit"));
  tools.insertAdjacentHTML("beforeend",`<label class="gridVisualLabel"><input id="gridVisual" type="checkbox" checked> ${T("نمایش شبکه","Show grid")}</label>`);
  const info=document.createElement("div");info.className="sketchStatus";info.innerHTML=`<span id="zoomReadout" dir="ltr"></span><span class="spacer"></span><small>${T("چرخ ماوس: بزرگ‌نمایی · کلید وسط: حرکت نما · F: نمای کامل","Wheel: zoom · Middle mouse: pan · F: fit")}</small>`;
  stage.after(info);
  $("gridVisual").onchange=()=>stage.classList.toggle("noGrid",!$("gridVisual").checked);
  let panning=false,held=false,dragPan=null;
  function setPan(v){panning=v;pan.setAttribute("aria-pressed",String(v));stage.classList.toggle("panMode",v||held);}
  pan.onclick=()=>setPan(!panning);
  setPan(false);
  tools.addEventListener("click",e=>{if(e.target.closest("[data-tool]"))setPan(false);});
  function stopPan(e){
    if(!dragPan||e.pointerId!==dragPan.id)return;
    if(stage.hasPointerCapture(e.pointerId))stage.releasePointerCapture(e.pointerId);
    dragPan=null;stage.classList.remove("panning");e.preventDefault();e.stopImmediatePropagation();
  }
  stage.addEventListener("pointerdown",e=>{
    if(!e.target.closest("#board")||e.button!==1&&!(e.button===0&&(panning||held)))return;
    if(!Number.isFinite(ox)||!Number.isFinite(oy))return;
    e.preventDefault();e.stopImmediatePropagation();stage.setPointerCapture(e.pointerId);
    dragPan={id:e.pointerId,x:e.clientX,y:e.clientY,ox,oy};stage.classList.add("panning");
  },true);
  stage.addEventListener("pointermove",e=>{
    if(!dragPan||e.pointerId!==dragPan.id)return;
    e.preventDefault();e.stopImmediatePropagation();
    ox=dragPan.ox+e.clientX-dragPan.x;oy=dragPan.oy+e.clientY-dragPan.y;draw();
  },true);
  stage.addEventListener("pointerup",stopPan,true);stage.addEventListener("pointercancel",stopPan,true);
  stage.addEventListener("auxclick",e=>{if(e.button===1)e.preventDefault();});
  stage.addEventListener("lostpointercapture",()=>{dragPan=null;stage.classList.remove("panning");});
  window.addEventListener("keydown",e=>{
    if(e.key==="Escape"){setPan(false);return;}
    if(e.code==="Space"&&!/INPUT|SELECT|TEXTAREA|BUTTON|SUMMARY/.test(e.target.tagName)&&!document.querySelector("dialog[open]")){
      held=true;stage.classList.add("panMode");e.preventDefault();
    }
  });
  window.addEventListener("keyup",e=>{if(e.code==="Space"){held=false;stage.classList.toggle("panMode",panning);}});
  window.addEventListener("blur",()=>{held=false;stage.classList.toggle("panMode",panning);});
  function updateReadout(){
    $("zoomReadout").textContent=Number.isFinite(z)&&z>0?"1 m = "+fmt(z)+" px":"—";
  }
  function resize(){
    const width=svg.clientWidth,height=svg.clientHeight;
    if(width<1||height<1)return;
    if(!Number.isFinite(z)||z<=0||!Number.isFinite(W)||!Number.isFinite(H)){fit();draw();return;}
    if(width===W&&height===H)return;
    // Keep the model-space point at the center fixed, preserving user zoom.
    ox+=(width-W)/2;oy+=(height-H)/2;W=width;H=height;draw();
  }
  window.sketchWorkspace={resize,onDraw:updateReadout};
  new ResizeObserver(()=>resize()).observe(stage);
  window.onresize=resize;
  updateReadout();

  function selectionActions(){
    const props=$("props");
    if(props.querySelector(".memberQuickActions")||sel?.[0]!=="e"||!ans?.members[sel[1]])return;
    const group=document.createElement("div");group.className="memberQuickActions";
    const title=document.createElement("strong");title.textContent=T("نتایج همین عضو","Results for this member");group.append(title);
    for(const [key,label] of [["N",T("محوری","Axial")],["V",T("برش","Shear")],["M",T("لنگر","Moment")],["D",T("تغییرشکل","Deformation")],["mohr",T("دایره مور","Mohr circle")]]){
      if(m.kind==="truss"&&["V","M"].includes(key))continue;
      const btn=document.createElement("button");btn.type="button";btn.dataset.quick=key;btn.textContent=label;
      btn.onclick=()=>{if(key==="mohr")$("msOpen").click();else document.querySelector('[data-view="'+key+'"]')?.click();};
      group.append(btn);
    }
    props.append(group);
  }
  new MutationObserver(selectionActions).observe($("props"),{childList:true});
  selectionActions();
})();
