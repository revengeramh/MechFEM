"use strict";
(() => {
  // CommandManager: keep the core sketch controls persistent, and show one
  // contextual command category at a time instead of a wall of buttons.
  const bar=document.querySelector("#workspace .bar"),ribbon=document.createElement("section");
  ribbon.id="workspaceRibbon";ribbon.setAttribute("aria-label",T("ابزارهای مهندسی","Engineering tools"));
  const tabs=document.createElement("div");tabs.id="cadTabs";tabs.setAttribute("role","tablist");
  const groups=[
    ["model",T("پروژه","Model"),["photo","ask","recovery","catalog","units","exchange"]],
    ["analysis",T("تحلیل","Analysis"),["space3","buckle","vibrate","loadCases","influence"]],
    ["advanced",T("پیشرفته","Advanced"),["fatigue","nonlinear","plate","shell","analysisConsole"]],
    ["learn",T("آموزش و راهنما","Learn & Help"),["strength","learn","verification"]]
  ];
  const appearance=document.querySelector("body>header .appearance"),supportGroup=document.createElement("div");
  supportGroup.id="topSupportGroup";supportGroup.setAttribute("role","group");supportGroup.setAttribute("aria-label",T("راه‌های پشتیبانی","Support channels"));
  const icons={
    email:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    telegram:'<path d="m3 10 18-7-4 18-5-6-3 3v-5l9-7-11 8z"/>',
    repo:'<path d="M9 19c-4 1-4-2-5-3m10 6v-4c0-1-.2-2-.7-2.5 2.4-.3 5-1.2 5-5.5C18.3 8.7 18 8 17 7.2c.3-.8.3-2-.1-3.2-1.2 0-2.3.6-3 1a9 9 0 0 0-5.7 0c-.7-.5-1.8-1-3-1-.4 1.2-.4 2.4-.1 3.2C4.1 8 3.8 8.7 3.8 10c0 4.3 2.6 5.2 5 5.5-.5.5-.7 1.5-.7 2.5v4"/><path d="M2 12a10 10 0 1 1 20 0"/>'
  };
  function supportIcon(key,label){
    const link=document.createElement("a");link.className="topSupportIcon";link.id="supportIcon-"+key;
    link.href=contact[key];link.dataset.out=key;link.target="_blank";link.rel="noopener noreferrer";
    link.title=label;link.setAttribute("aria-label",label);
    link.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icons[key]+'</svg>';
    return link;
  }
  const headset='<svg class="supportHeadset" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="12" width="5" height="7" rx="2"/><rect x="16" y="12" width="5" height="7" rx="2"/><path d="M18 19c0 2-2 3-5 3"/></svg>';
  $("support").insertAdjacentHTML("afterbegin",headset);
  $("support").classList.add("topSupport");
  const supportTitle=document.createElement("div"),supportLinks=document.createElement("div");
  supportTitle.className="topSupportTitle";supportLinks.className="topSupportLinks";
  supportTitle.append($("support"),$("newReleaseBadge"));
  supportLinks.append(supportIcon("telegram",T("پشتیبانی تلگرام","Telegram support")),supportIcon("email",T("پشتیبانی ایمیل","Email support")),supportIcon("repo",T("مخزن گیت‌هاب","GitHub repository")));
  supportGroup.append(supportTitle,supportLinks);
  // In both LTR and RTL, the support group is physically to the right of the theme.
  if(en)appearance.after(supportGroup);else appearance.before(supportGroup);
  const sketch=document.createElement("div");
  sketch.id="cadSketchIntro";sketch.className="cadCommandPane";
  sketch.textContent=T("۱. رسم اعضا   ·   ۲. انتخاب گره برای بار و تکیه‌گاه   ·   ۳. حل و نمایش نتایج",
    "1. Draw members   ·   2. Select joints for loads and supports   ·   3. Solve and inspect results");
  const motionMark=document.createElement("span");motionMark.id="cadMotionMark";motionMark.setAttribute("aria-hidden","true");
  motionMark.innerHTML='<svg viewBox="0 0 136 36" aria-hidden="true"><g class="motionWire" fill="none"><path d="M4 31H132 M12 27L40 8L68 27L96 8L124 27 M12 27H124 M40 8H96 M40 8V27 M96 8V27"/><path class="motionTrace" d="M12 27L40 8L68 27L96 8L124 27" pathLength="100"/></g><g class="motionNodes"><circle cx="12" cy="27" r="3"/><circle cx="40" cy="8" r="3"/><circle cx="68" cy="27" r="3"/><circle cx="96" cy="8" r="3"/><circle cx="124" cy="27" r="3"/></g></svg>';
  sketch.append(motionMark);
  const panes=new Map([["sketch",sketch]]);
  ribbon.append(tabs,sketch);
  for(const [key,title,ids] of groups){
    const group=document.createElement("section"),buttons=document.createElement("div");
    group.className="ribbonGroup cadCommandPane";group.id="cadPane-"+key;group.setAttribute("aria-label",title);
    buttons.className="ribbonCommands";
    for(const id of ids){const command=$(id);if(command){command.dataset.commandGroup=key;buttons.append(command);}}
    group.append(buttons);ribbon.append(group);panes.set(key,group);
  }
  function showCommands(key){
    for(const [name,pane] of panes)pane.hidden=name!==key;
    for(const tab of tabs.children)tab.setAttribute("aria-selected",String(tab.dataset.cadTab===key));
  }
  for(const [key,label] of [["sketch",T("اسکچ","Sketch")],...groups.map(([k,t])=>[k,t])]){
    const button=document.createElement("button");button.type="button";button.dataset.cadTab=key;
    button.textContent=label;button.setAttribute("role","tab");button.id="cadTab-"+key;button.setAttribute("aria-controls",panes.get(key).id);
    panes.get(key).setAttribute("role","tabpanel");panes.get(key).setAttribute("aria-labelledby",button.id);
    button.onclick=e=>{
      const change=()=>{showCommands(key);if(key==="sketch")openSketch();};
      if(e.isTrusted)smoothDock(change,false);else change();
    };tabs.append(button);
  }
  tabs.addEventListener("keydown",e=>{
    if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;
    const buttons=[...tabs.children],i=buttons.indexOf(document.activeElement);
    const step=(e.key==="ArrowRight"?1:-1)*(document.documentElement.dir==="rtl"?-1:1);
    const next=e.key==="Home"?0:e.key==="End"?buttons.length-1:(i+step+buttons.length)%buttons.length;
    e.preventDefault();buttons[next].focus();buttons[next].click();
  });
  bar.after(ribbon);bar.querySelector(".extras")?.remove();
  const toggle=document.createElement("button");toggle.id="ribbonToggle";toggle.type="button";toggle.setAttribute("aria-controls","workspaceRibbon");
  bar.append(toggle);
  const preference="mechfem.ribbonCollapsed";
  const setRibbon=collapsed=>{ribbon.hidden=collapsed;toggle.setAttribute("aria-expanded",String(!collapsed));
    toggle.textContent=collapsed?T("ابزارها","Tools"):T("جمع کردن","Collapse");};
  setRibbon(localStorage.getItem(preference)==="yes");
  toggle.onclick=e=>{
    const change=()=>{setRibbon(!ribbon.hidden);localStorage.setItem(preference,ribbon.hidden?"yes":"no");};
    if(e.isTrusted)smoothDock(change,false);else change();
  };
  showCommands("sketch");
  // A real command search: commands remain the original controls; a search
  // result opens its tab and invokes the same handler, never a new solver.
  const search=document.createElement("input");search.id="cadCommandSearch";search.type="search";
  search.placeholder=T("جستجوی ابزار…","Find command…");search.setAttribute("aria-label",search.placeholder);
  const suggestions=document.createElement("div");suggestions.id="cadCommandMatches";suggestions.hidden=true;
  const searchBox=document.createElement("div");searchBox.className="cadSearch";searchBox.append(search,suggestions);bar.append(searchBox);
  function closeSearch(){suggestions.hidden=true;suggestions.replaceChildren();}
  function findCommands(){
    const term=search.value.trim().toLocaleLowerCase();suggestions.replaceChildren();
    if(!term){closeSearch();return;}
    const commands=[...ribbon.querySelectorAll("[data-command-group]"),...document.querySelectorAll("#tools button,#precision button,#run,#save,#open,#support")];
    for(const command of commands.filter(c=>c.textContent.toLocaleLowerCase().includes(term)).slice(0,12)){
      const option=document.createElement("button");option.type="button";option.textContent=command.textContent.trim();
      option.disabled=command.disabled;option.onclick=()=>{
        if(command.dataset.commandGroup){setRibbon(false);showCommands(command.dataset.commandGroup);}
        closeSearch();search.value="";command.focus();command.click();
      };suggestions.append(option);
    }
    if(!suggestions.children.length){const empty=document.createElement("span");empty.textContent=T("ابزاری پیدا نشد","No matching command");suggestions.append(empty);}
    suggestions.hidden=false;
  }
  search.addEventListener("input",findCommands);
  search.addEventListener("keydown",e=>{
    if(e.key==="Escape"){closeSearch();search.blur();}
    if(e.key==="ArrowDown"){e.preventDefault();suggestions.querySelector("button:not(:disabled)")?.focus();}
    if(e.key==="Enter"){e.preventDefault();suggestions.querySelector("button:not(:disabled)")?.click();}
  });
  document.addEventListener("pointerdown",e=>{if(!searchBox.contains(e.target))closeSearch();});
  const tools=$("tools"),stage=$("stage");
  for(const [key,shortcut] of [["select","V"],["line","B"],["split","S"]]){
    const button=tools.querySelector('[data-tool="'+key+'"]');
    button.title=button.textContent.trim()+" ("+shortcut+")";
    button.setAttribute("aria-keyshortcuts",shortcut);
  }
  $("exact").setAttribute("aria-keyshortcuts","L");$("fit").setAttribute("aria-keyshortcuts","F");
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
  // Compose/layout changes the canvas size substantially. A restored project
  // (notably a language change) may have been fitted while the pre-CAD
  // canvas still had zero/tiny dimensions. Fit exactly once when the final
  // viewport is measurable, then preserve the user's pan/zoom on resizes.
  let initialFit=true;
  function resize(){
    // A mobile viewport can resize while the initial model is being restored.
    if(!m)return;
    const width=svg.clientWidth,height=svg.clientHeight;
    if(width<1||height<1)return;
    if(initialFit&&width>150&&height>120){initialFit=false;fit();draw();return;}
    if(!Number.isFinite(z)||z<=0||!Number.isFinite(W)||!Number.isFinite(H)){fit();draw();return;}
    if(width===W&&height===H)return;
    // Keep the model-space point at the center fixed, preserving user zoom.
    ox+=(width-W)/2;oy+=(height-H)/2;W=width;H=height;draw();
  }
  window.sketchWorkspace={resize,onDraw:updateReadout,cancelPan:()=>{
    dragPan=null;stage.classList.remove("panning");
  }};
  new ResizeObserver(()=>resize()).observe(stage);
  window.onresize=resize;
  updateReadout();

  // Feature tree and property manager: keep model navigation separate from
  // the current editor (which retains the existing numeric binding).
  const aside=$("modelPanel"),tree=document.createElement("section");
  tree.id="cadFeatureTree";tree.className="card";
  tree.innerHTML='<header class="cadPanelTitle">'+T("مدل سازه","Structure tree")+'</header><div id="cadTreeSummary"></div><details open><summary id="cadJointSummary"></summary><div id="cadJoints" class="cadTreeList"></div></details><details><summary id="cadMemberSummary"></summary><div id="cadMembers" class="cadTreeList"></div></details>';
  aside.prepend(tree);
  const propCard=$("props").closest("section");propCard.classList.add("cadPropertyManager");
  let treeKey="";
  function updateTree(){
    if(!m)return;
    const key=JSON.stringify([m.nodes,m.edges,sel,m.kind]);
    if(key===treeKey)return;treeKey=key;
    $("cadTreeSummary").textContent=m.kind.toUpperCase()+" · "+m.nodes.length+" "+T("گره","joints")+" · "+m.edges.length+" "+T("عضو","members");
    const counts=document.createElement("small");counts.className="cadModelCounts";counts.dir=document.documentElement.dir;
    const supports=m.nodes.filter(n=>n[2]).length,loads=m.nodes.filter(n=>n.slice(3).some(Boolean)).length+m.edges.filter(e=>e.slice(2).some(Boolean)).length;
    counts.textContent=T("تکیه‌گاه‌ها: ","Supports: ")+supports+" · "+T("محل بارها: ","Loaded entities: ")+loads;
    $("cadTreeSummary").append(counts);
    $("cadJointSummary").textContent=T("گره‌ها","Joints")+" ("+m.nodes.length+")";
    $("cadMemberSummary").textContent=T("اعضا","Members")+" ("+m.edges.length+")";
    for(const [type,rows,list] of [["n",m.nodes,$("cadJoints")],["e",m.edges,$("cadMembers")]]){
      const scroll=list.scrollTop,focused=list.contains(document.activeElement)?document.activeElement?.dataset.index:null;
      const frag=document.createDocumentFragment();
      rows.forEach((v,i)=>{
        const btn=document.createElement("button");btn.type="button";btn.dataset.index=String(i);btn.dataset.entity=type;
        btn.className="cadTreeRow";btn.setAttribute("aria-pressed",String(sel?.[0]===type&&sel[1]===i));
        const icon=document.createElement("span");icon.className="cadTreeIcon";icon.textContent=type==="n"?(v[2]?"◇":v.slice(3).some(Boolean)?"↓":"○"):"╱";
        const title=document.createElement("span");title.textContent=type==="n"?nameOf(i):memberName(v);
        if(type==="n"&&v[2])btn.title=T("گره مقید","Restrained joint");
        else if(v.slice(type==="n"?3:2).some(Boolean))btn.title=T("دارای بار","Loaded entity");
        const detail=document.createElement("small");detail.dir="ltr";
        detail.textContent=type==="n"?fmt(v[0])+", "+fmt(v[1]):fmt(dist(m.nodes[v[0]],m.nodes[v[1]]))+" m";
        btn.append(icon,title,detail);
        btn.onclick=()=>{window.draft?.reset();setTool("select");sel=[type,i];inspector();draw();results();};
        frag.append(btn);
      });
      list.replaceChildren(frag);list.scrollTop=scroll;if(focused!==null)list.querySelector('[data-index="'+focused+'"]')?.focus({preventScroll:true});
    }
  }
  const main=stage.closest(".layout").querySelector(":scope > div");main.classList.add("cadMain");
  // Keep the result selector above the drawing. A dedicated results workspace
  // shares the actual sketch, while the property tree returns on demand.
  const layoutRoot=stage.closest(".layout"),resultsCard=$("output").closest("section"),metric=$("metrics");
  resultsCard.id="cadResults";
  const body=document.createElement("div");body.id="cadResultBody";body.append($("output"),$("memberStress"));
  const toolbar=document.createElement("nav");toolbar.id="cadResultToolbar";toolbar.className="cadResultToolbar";
  toolbar.setAttribute("aria-label",T("نتایج تحلیل","Analysis results"));
  const title=document.createElement("strong");title.textContent=T("نتایج","Results");toolbar.append(title,$("views"),$("msOpen"));
  const expand=document.createElement("button");expand.type="button";expand.id="cadExpandResults";
  const collapse=document.createElement("button");collapse.type="button";collapse.id="cadCollapseResults";
  const guideButton=document.createElement("button");guideButton.id="cadModelGuide";guideButton.type="button";
  guideButton.textContent=T("راهنمای مدل","Model guide");
  toolbar.append(expand,collapse,guideButton);
  ribbon.after(toolbar);
  const measureToolbar=()=>document.documentElement.style.setProperty("--result-toolbar-height",Math.ceil(toolbar.getBoundingClientRect().height)+"px");
  new ResizeObserver(measureToolbar).observe(toolbar);measureToolbar();
  const caption=document.createElement("h2");caption.id="cadResultTitle";
  // Keep numerical summary inside the single scroll surface, below the active result.
  const resultDiagram=document.createElementNS("http://www.w3.org/2000/svg","svg");
  resultDiagram.id="cadResultDiagram";resultDiagram.setAttribute("role","img");
  resultDiagram.setAttribute("aria-label",T("نمای سازه و نتایج","Structure and result diagram"));
  resultDiagram.style.display="none";
  body.prepend(resultDiagram);body.append(metric);
  resultsCard.replaceChildren(caption,body);
  // Large details retains a readable copy of the actual solved schematic
  // for views that otherwise only have a numeric table. The live sketch
  // remains in the side-by-side mode; it is never modified by this preview.
  function renderResultDiagram(){
    const visible=Boolean(m)&&resultsCard.dataset.size==="expanded"&&ans?.members.length&&["R","N","stress","eq"].includes(view)&&!$("memberStress").open;
    resultDiagram.style.display=visible?"block":"none";
    if(!visible){resultDiagram.replaceChildren();return;}
    const width=Math.max(320,Math.min(1050,body.clientWidth-30)),height=260;
    const xs=m.nodes.map(n=>n[0]),ys=m.nodes.map(n=>n[1]);
    const xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=Math.min(...ys),ymax=Math.max(...ys);
    const scale=Math.min((width-145)/Math.max(xmax-xmin,.01),(height-145)/Math.max(ymax-ymin,.01),300);
    const px=width/2-(xmin+xmax)*scale/2,py=(height+36)/2+(ymin+ymax)*scale/2;
    resultDiagram.setAttribute("viewBox","0 0 "+width+" "+height);
    resultDiagram.style.setProperty("--mobile-result-aspect",String(width/height));
    resultDiagram.innerHTML=sketchMarkup(m,ans,view,width,height,scale,px,py,sel,null,true,null,"result-stress");
    declutterMobileMemberLabels(resultDiagram);
  }
  new ResizeObserver(()=>renderResultDiagram()).observe(body);
  const guideCard=$("lesson").closest("details"),modelGuide=document.createElement("dialog");
  modelGuide.id="cadModelGuideDialog";modelGuide.setAttribute("aria-labelledby","cadModelGuideTitle");
  const guideHeader=document.createElement("header");guideHeader.className="cadDialogHeader";
  const guideTitle=document.createElement("h2");guideTitle.id="cadModelGuideTitle";guideTitle.textContent=guideButton.textContent;
  const guideClose=document.createElement("button");guideClose.id="cadModelGuideClose";guideClose.type="button";
  guideClose.textContent=T("بستن","Close");guideClose.onclick=()=>modelGuide.close();guideHeader.append(guideTitle,guideClose);
  const guideBody=document.createElement("div");guideBody.className="cadDialogBody";
  const guideContext=document.createElement("div");guideContext.className="cadGuideContext";
  const guideSteps=document.createElement("ol");guideSteps.className="cadGuideSteps";
  for(const [fa,enText] of [
    ["هندسه و مقطع اعضا را در پنل خواص بررسی کنید.","Check geometry and member section in the property panel."],
    ["بارها و تکیه‌گاه‌ها را روی گره‌ها یا اعضای مربوط تعریف کنید.","Apply loads and restraints to the relevant joints or members."],
    ["حل را بزنید؛ سپس از نوار بالای بوم، واکنش‌ها، نیروها و تعادل را بررسی کنید.","Select Solve, then inspect reactions, forces and equilibrium from the Results toolbar."]
  ]){const li=document.createElement("li");li.textContent=T(fa,enText);guideSteps.append(li);}
  guideBody.append(guideContext,$("lesson"),guideSteps,$("more"));
  modelGuide.append(guideHeader,guideBody);document.body.append(modelGuide);guideCard.remove();
  // Closing this local help before opening the searchable guide avoids stacked dialogs.
  $("more").addEventListener("click",()=>modelGuide.close(),true);
  guideButton.onclick=()=>{guideContext.textContent=$("kind").textContent;if(!modelGuide.open)modelGuide.showModal();};
  function resultCaption(){
    caption.textContent=$("memberStress").open?T("تنش نقطه‌ای و دایره مور","Point stress & Mohr circle"):
      ($("views").querySelector(".active")?.textContent||T("نتایج تحلیل","Analysis results"));
    renderResultDiagram();
  }
  // Decorative reveal only: actual solved numbers and geometry are never interpolated.
  function resultFeedback(){
    if(document.documentElement.dataset.motion!=="on"||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    requestAnimationFrame(()=>{
      if(resultsCard.hidden||document.documentElement.dataset.motion!=="on"||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
      const desktop=!document.querySelector('link[href="android-mobile.css"]')&&matchMedia("(min-width:900px) and (hover:hover) and (pointer:fine)").matches;
      const items=[body,...metric.querySelectorAll("div")];
      items.forEach((el,i)=>{
        el.getAnimations().filter(a=>a.id==="feedback").forEach(a=>a.cancel());
        const frames=desktop?[{opacity:.78,transform:i===0?"none":"translateY(3px)"},{opacity:1,transform:"none"}]:
          i===0?[{opacity:.1,transform:"translateY(10px)"},{opacity:1,transform:"none"}]:[{opacity:.15,transform:"translateY(7px)"},{opacity:1,transform:"none"}];
        const a=el.animate(frames,{duration:desktop?(i===0?295:312):(i===0?430:360),delay:i===0?0:(i-1)*(desktop?32:48),easing:"cubic-bezier(.18,.8,.24,1)"});
        a.id="feedback";
      });
    });
  }
  function setResultSize(mode){
    const changed=resultsCard.dataset.size!==mode;
    resultsCard.dataset.size=mode;layoutRoot.dataset.results=mode;document.body.dataset.resultMode=mode;
    resultsCard.hidden=mode==="collapsed";body.hidden=mode==="collapsed";
    expand.setAttribute("aria-pressed",String(mode==="expanded"));
    expand.textContent=mode==="expanded"?T("نمای دوپنجره","Split view"):T("جزئیات بزرگ","Large details");
    expand.title=mode==="expanded"?T("رسم سازه و نتایج در کنار هم","Show drawing and results side by side"):T("نتایج به صورت تمام‌عرض، بدون بوم رسم","Show full-width results without the drawing");
    collapse.setAttribute("aria-expanded",String(mode!=="collapsed"));
    collapse.textContent=mode==="collapsed"?T("نمای نتایج","Result details"):T("بازگشت به اسکچ","Back to sketch");
    $("modelPanelToggle").hidden=mode!=="collapsed";
    if(changed)requestAnimationFrame(()=>{if(m&&resultsCard.dataset.size===mode&&svg.clientWidth>150&&svg.clientHeight>120){fit();draw();}});
    resultCaption();
    if(changed&&mode!=="collapsed")resultFeedback();
  }
  // Narrow screens use page scrolling, not an inaccessible nested viewport.
  // Position the active result immediately below the toolbar on opening.
  function focusResults(){
    if(!matchMedia("(max-width:899px), (max-height:539px)").matches&&!document.body.classList.contains("android-app"))return;
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(resultsCard.hidden)return;
      const target=resultsCard.dataset.size==="normal"?stage.closest(".card"):resultsCard;
      (target||resultsCard).scrollIntoView({block:"start",behavior:"auto"});
    }));
  }
  function closeStress(){$("memberStress").open=false;body.dataset.stress="false";resultCaption();}
  function openSketch(){closeStress();setResultSize("collapsed");}
  // Snapshot-based desktop dock transitions: the real viewport remains
  // correctly laid out and interactive. The animation never changes FE data
  // or interpolates a physical result. Older WebViews use the direct layout.
  let dockTransition=null,dockEpoch=0;
  function smoothDock(change,refit=true){
    const root=document.documentElement;
    const epoch=++dockEpoch;
    if(dockTransition){dockTransition.skipTransition();dockTransition=null;}
    const enabled=root.dataset.motion==="on"&&!document.querySelector('link[href="android-mobile.css"]')&&
      matchMedia("(min-width:900px) and (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)").matches&&
      typeof document.startViewTransition==="function";
    if(!enabled){root.classList.remove("mfem-dock-transition","mfem-result-transition");change();return;}
    root.classList.add("mfem-dock-transition");
    root.classList.toggle("mfem-result-transition",refit);
    let applied=false;
    const update=()=>{
      if(epoch!==dockEpoch||applied)return;
      applied=true;change();
      if(refit&&m&&svg.clientWidth>150&&svg.clientHeight>120){fit();draw();}
    };
    try{
      const animation=document.startViewTransition(update);
      dockTransition=animation;
      animation.updateCallbackDone.catch(()=>update());
      animation.finished.catch(()=>{}).finally(()=>{
        if(epoch===dockEpoch){root.classList.remove("mfem-dock-transition","mfem-result-transition");dockTransition=null;}
      });
    }catch(_){update();root.classList.remove("mfem-dock-transition","mfem-result-transition");}
  }
  window.mechfemSmoothDock=change=>smoothDock(change,false);
  expand.onclick=()=>smoothDock(()=>{setResultSize(resultsCard.dataset.size==="expanded"?"normal":"expanded");focusResults();});
  collapse.onclick=()=>smoothDock(()=>{if(resultsCard.dataset.size==="collapsed"){setResultSize("normal");focusResults();}else openSketch();});
  $("msOpen").addEventListener("click",()=>{setResultSize("expanded");body.dataset.stress="true";body.scrollTop=0;caption.textContent=T("تنش نقطه‌ای و دایره مور","Point stress & Mohr circle");resultFeedback();focusResults();},true);
  $("memberStress").addEventListener("toggle",()=>{body.dataset.stress=String($("memberStress").open);body.scrollTop=0;resultCaption();});
  $("blank").addEventListener("click",openSketch,true);
  $("preset").addEventListener("change",openSketch,true);
  $("run").addEventListener("click",()=>{closeStress();setResultSize("normal");resultFeedback();},true);
  $("views").addEventListener("click",e=>{
    if(!e.target.closest("[data-view]"))return;
    closeStress();setResultSize(resultsCard.dataset.size==="expanded"?"expanded":"normal");body.scrollTop=0;resultCaption();resultFeedback();focusResults();
  });
  tools.addEventListener("click",e=>{if(e.target.closest('[data-tool="line"],[data-tool="split"]'))openSketch();});
  setResultSize("collapsed");
  const status=document.createElement("span");status.id="cadSolveState";status.setAttribute("role","status");info.prepend(status);
  const quick=document.createElement("div");quick.id="cadSelectionActions";info.insertBefore(quick,info.querySelector(".spacer"));
  let quickKey="";
  function actionField(id){
    openSketch();
    if(aside.hidden)$("modelPanelToggle").click();
    const el=$(id);if(!el)return;
    el.closest("details")?.setAttribute("open","");
    el.focus({preventScroll:true});el.scrollIntoView({block:"nearest"});
  }
  function updateQuick(){
    const key=JSON.stringify([sel,!!ans,m?.kind]);
    if(key===quickKey)return;quickKey=key;quick.replaceChildren();
    if(!sel)return;
    const commands=sel[0]==="n"?[[T("تکیه‌گاه","Restraint"),()=>actionField("v2")],[T("بار گره","Joint load"),()=>actionField("v4")]]:
      [...(m.kind==="truss"?[]:[[T("بار گسترده","Member load"),()=>actionField("q0")]]),
        [T("تقسیم دقیق","Split at distance"),()=>actionField("cut")],...(ans?[[T("دایره مور","Mohr"),()=>$("msOpen").click()]]:[])];
    for(const [label,action] of commands){const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=action;quick.append(b);}
  }
  // Non-modal CAD hover highlights and live drawing dimensions. These are
  // SVG adornments only and never change entities, constraints or results.
  const svgNS="http://www.w3.org/2000/svg";
  function hoverClear(){svg.querySelector("#cadHover")?.remove();}
  svg.addEventListener("pointerleave",hoverClear);
  svg.addEventListener("pointermove",e=>{
    hoverClear();
    if(e.buttons||panning||held||dragPan)return;
    const p=eventPos(e);
    const g=document.createElementNS(svgNS,"g");g.id="cadHover";g.setAttribute("pointer-events","none");
    const shape=(tag,attrs)=>{const el=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));g.append(el);return el;};
    if(tool==="select"){
      const i=nearest(p),edge=hit(p);
      if(i>=0){const [x,y]=point(m.nodes[i]);shape("circle",{cx:x,cy:y,r:12,fill:"none",stroke:"var(--accent,#197caa)","stroke-width":2.5});}
      else if(edge){const [a,b]=m.edges[edge[0]],v=point(m.nodes[a]),w=point(m.nodes[b]);
        shape("line",{x1:v[0],y1:v[1],x2:w[0],y2:w[1],stroke:"var(--accent,#197caa)","stroke-width":7,opacity:.45});}
      else return;
    }else if(tool==="line"&&start!==null){
      const a=m.nodes[start],b=endpoint(p,e.shiftKey),dx=b[0]-a[0],dy=b[1]-a[1];
      const [x,y]=point(b),length=Math.hypot(dx,dy),angle=Math.atan2(dy,dx)*180/Math.PI;
      const label=fmt(length)+" m  ·  "+fmt(angle)+"°";
      const tx=Math.max(8,Math.min(W-150,x+14)),ty=Math.max(12,Math.min(H-25,y+20));
      shape("rect",{x:tx,y:ty,width:142,height:24,rx:4,fill:"var(--surface,white)",stroke:"var(--accent,#197caa)"});
      const t=shape("text",{x:tx+7,y:ty+16,fill:"var(--ink,#173a4d)","font-size":12,"stroke-width":0});t.textContent=label;
    }else return;
    svg.append(g);
  });

  function updateModelStatus(){
    status.textContent=ans?T("حل شده","Solved"):T("مدل کامل نیست","Model incomplete");
    status.dataset.solved=String(!!ans);
    updateTree();updateQuick();resultCaption();
  }
  const observer=new MutationObserver(updateModelStatus);
  observer.observe($("props"),{childList:true});
  observer.observe($("metrics"),{childList:true});
  updateModelStatus();
  window.addEventListener("keydown",e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||e.defaultPrevented||document.querySelector("dialog[open]")||/INPUT|SELECT|TEXTAREA|BUTTON|SUMMARY/.test(e.target.tagName))return;
    const map={v:"select",b:"line",s:"split"};
    const key=e.key.toLowerCase();
    if(map[key]){e.preventDefault();document.querySelector('[data-tool="'+map[key]+'"]').click();}
    else if(key==="/"){e.preventDefault();search.focus();}
  });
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
  requestAnimationFrame(resize);
})();
