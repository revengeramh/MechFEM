"use strict";
// Accessible, independent, locally persisted panel layouts. Resizing changes
// the view, never project data, engineering state or undo history.
function attachSplitLayout({container,sidebar,toolbar,key,redraw,minimum=180,defaultWidth=304}) {
  const panelId=key+"Panel",toggleId=key+"PanelToggle",splitId=key+"Splitter";
  sidebar.id=panelId;
  container.classList.add("resizableLayout");
  const button=document.createElement("button");
  button.type="button";button.id=toggleId;button.setAttribute("aria-controls",panelId);
  toolbar.append(button);
  const splitter=document.createElement("button");
  splitter.type="button";splitter.id=splitId;splitter.className="panelSplitter";
  splitter.setAttribute("role","separator");splitter.setAttribute("aria-orientation","vertical");
  splitter.setAttribute("aria-label",T("تغییر عرض پنل","Resize panel"));
  splitter.setAttribute("aria-controls",panelId);
  sidebar.after(splitter);
  const prefix="mechfem.panel."+key+".";
  const old=Number(localStorage.getItem(prefix+"width"));
  let width=old>0?old:defaultWidth,collapsed=localStorage.getItem(prefix+"collapsed")==="yes",queued=false;
  const maxWidth=()=>Math.max(minimum,Math.min(560,Math.floor((container.clientWidth||Math.max(500,window.innerWidth-80))*.55)));
  const updateView=()=>{if(redraw&&!queued){queued=true;requestAnimationFrame(()=>{queued=false;if(container.isConnected)redraw();});}};
  const setWidth=(w,persist=true)=>{
    width=Math.max(minimum,Math.min(maxWidth(),Math.round(w)));
    container.style.setProperty("--panel-width",width+"px");
    splitter.setAttribute("aria-valuemin",String(minimum));splitter.setAttribute("aria-valuemax",String(maxWidth()));
    splitter.setAttribute("aria-valuenow",String(width));
    if(persist)localStorage.setItem(prefix+"width",String(width));
    updateView();
  };
  const show=()=>{
    sidebar.hidden=collapsed;splitter.hidden=collapsed;
    container.dataset.collapsed=String(collapsed);
    button.setAttribute("aria-expanded",String(!collapsed));
    button.textContent=collapsed?T("نمایش پنل","Show panel"):T("جمع کردن پنل","Collapse panel");
    updateView();
  };
  const fromPointer=e=>{
    const r=container.getBoundingClientRect();
    return getComputedStyle(container).direction==="rtl"?r.right-e.clientX:e.clientX-r.left;
  };
  splitter.onpointerdown=e=>{
    if(e.button!==0)return;
    splitter.setPointerCapture(e.pointerId);e.preventDefault();
  };
  splitter.onpointermove=e=>{if(splitter.hasPointerCapture(e.pointerId))setWidth(fromPointer(e));};
  splitter.onpointerup=e=>{if(splitter.hasPointerCapture(e.pointerId))splitter.releasePointerCapture(e.pointerId);};
  splitter.onkeydown=e=>{
    const rtl=getComputedStyle(container).direction==="rtl";
    if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
      e.preventDefault();setWidth(width+((e.key==="ArrowRight")!==rtl?16:-16));
    }else if(e.key==="Home"||e.key==="End"){
      e.preventDefault();setWidth(e.key==="Home"?minimum:maxWidth());
    }
  };
  button.onclick=()=>{collapsed=!collapsed;localStorage.setItem(prefix+"collapsed",collapsed?"yes":"no");show();};
  setWidth(width,false);show();
  return {toggle:()=>button.click()};
}
const planarLayout=document.querySelector("#workspace .layout");
const planarPanels=attachSplitLayout({
  container:planarLayout,sidebar:planarLayout.querySelector("aside"),toolbar:$("tools"),key:"model",
  redraw:()=>{if(m){if(window.sketchWorkspace)window.sketchWorkspace.resize();else{fit();draw();}}}
});
window.addEventListener("keydown",e=>{
  if(e.altKey&&e.key.toLowerCase()==="m"&&!document.querySelector("dialog[open]")&&!/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)){
    e.preventDefault();planarPanels.toggle();
  }
});
