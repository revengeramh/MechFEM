"use strict";
(() => {
  if (!window.AndroidMechFEM) return;
  document.body.classList.add("android-app");
  const fa = document.documentElement.lang === "fa";
  const label=(a,b)=>fa?a:b;
  const $id=id=>document.getElementById(id);
  const banner=document.createElement("div");
  banner.id="androidBuild";
  banner.textContent=label("اندروید • نسخه ی "+APP_VERSION+" • محاسبات آفلاین","Android • "+APP_VERSION+" • Offline analysis");
  document.querySelector("header").append(banner);
  if(typeof AndroidMechFEM.hasFont==="function"){
    const style=document.createElement("style");document.head.append(style);
    const applyFonts=()=>{
      style.textContent=(AndroidMechFEM.hasFont("fa")?'@font-face{font-family:"Mobile Persian";src:url("/font-fa.ttf?v='+Date.now()+'");unicode-range:U+0600-06FF,U+0750-077F,U+08A0-08FF,U+FB50-FDFF,U+FE70-FEFF}':'')+
      (AndroidMechFEM.hasFont("en")?'@font-face{font-family:"Mobile Latin";src:url("/font-en.ttf?v='+Date.now()+'")}':'')+
      'body.android-app{--text:"Mobile Persian","Mobile Latin","Nazanin UI","Times New Roman","Noto Naskh Arabic","Noto Serif",serif!important}';
    };
    applyFonts();
    const fontSettings=document.createElement("button");fontSettings.id="androidFonts";fontSettings.type="button";fontSettings.textContent=label("فونت‌ها","Fonts");
    const dialog=document.createElement("dialog");dialog.id="mobileFontDialog";
    dialog.innerHTML='<button id="mobileFontClose" type="button">×</button><h2>'+label("فونت دلخواه","Custom fonts")+'</h2><p>'+label("در اندروید فونت‌های بی‌نازنین و Times New Roman پیش‌فرض نیستند. فایل دارای مجوز خودتان را انتخاب کنید؛ فونت فقط در گوشی شما ذخیره می‌شود.","B Nazanin and Times New Roman are not standard Android fonts. Choose your licensed font file; it stays on your device.")+'</p><div class="row"><button id="mobileFaFont">B Nazanin</button><button id="mobileEnFont">Times New Roman</button></div><p id="mobileFontStatus" role="status"></p>';
    document.body.append(dialog);document.querySelector("header").append(fontSettings);
    fontSettings.onclick=()=>dialog.showModal();
    $id("mobileFontClose").onclick=()=>dialog.close();
    $id("mobileFaFont").onclick=()=>AndroidMechFEM.chooseFont("fa");
    $id("mobileEnFont").onclick=()=>AndroidMechFEM.chooseFont("en");
    window.mechfemMobileFontFinished=(lang,ok)=>{$id("mobileFontStatus").textContent=ok?label("فونت اعمال شد.","Font applied."):label("فایل معتبر فونت نیست.","Invalid font file.");if(ok)applyFonts()};
  }
  // Local project identity, visible to both languages, independent of installer source.
  const about=document.createElement("dialog");about.id="mobileAbout";about.setAttribute("aria-labelledby","mobileAboutTitle");
  about.innerHTML='<button id="mobileAboutClose" type="button" aria-label="'+label("بستن","Close")+'">×</button><h2 id="mobileAboutTitle">MechFEM</h2>'+
    '<p class="mobileAboutVersion">'+APP_VERSION+' Android</p><p>'+label("توسعه‌دهنده و مدیر پروژه","Project developer & director")+'</p>'+
    '<h3>امیرمسعود هادی</h3><h3 dir="ltr">AmirMasouD Hadi</h3><p>'+label("نرم‌افزار متن‌باز تحلیل اجزای محدود • مجوز MIT","Open-source finite element analysis • MIT license")+'</p>'+
    '<p>'+label("محاسبات آفلاین روی دستگاه شما انجام می‌شوند. این بسته هنوز در گوگل‌پلی منتشر نشده است.","Numerical analysis runs offline on your device. This build has not been published on Google Play.")+'</p>';
  document.body.append(about);
  const aboutButton=document.createElement("button");aboutButton.id="mobileAboutButton";aboutButton.type="button";aboutButton.textContent=label("درباره برنامه","About");
  document.querySelector("header").append(aboutButton);aboutButton.onclick=()=>about.showModal();
  $id("mobileAboutClose").onclick=()=>about.close();
  // The mobile help centre has a dedicated list and full-screen article view.
  // Avoid automatically opening the soft keyboard on entry.
  const guide=$id("guide"), topics=$id("helpTopics"), article=$id("helpArticle"), search=$id("helpSearch");
  const guideHeader=document.createElement("div");guideHeader.id="mobileGuideHeader";
  const guideTitle=document.createElement("h2");guideTitle.id="mobileGuideTitle";guideTitle.textContent=label("مرکز راهنمای MechFEM","MechFEM Help Center");
  const guideBack=document.createElement("button");guideBack.id="mobileGuideBack";guideBack.type="button";guideBack.textContent=label("← فهرست","← Topics");
  const guideClose=$id("close");guideClose.type="button";guideClose.setAttribute("aria-label",label("بستن راهنما","Close help"));guideClose.textContent="×";
  guideClose.autofocus=true;
  guideHeader.append(guideBack,guideTitle,guideClose);guide.prepend(guideHeader);
  guide.setAttribute("aria-labelledby","mobileGuideTitle");
  const viewport=()=>{
    const height=Math.floor(window.visualViewport?.height||innerHeight);
    document.documentElement.style.setProperty("--mobile-visible-height",height+"px");
    guide.style.setProperty("--guide-vh",height+"px");guide.dataset.keyboardCompact=String(height<270);
  };
  window.visualViewport?.addEventListener("resize",viewport);viewport();
  addEventListener("resize",viewport);viewport();
  function guidePage(page,focus=true){
    let was=guide.dataset.page;guide.dataset.page=page;
    if(page==="article"){search.blur();article.scrollTop=0; if(focus)article.focus({preventScroll:true});}
    else if(focus){guideBack.blur();topics.focus({preventScroll:true});}
    if(was!==page && page==="article")animateMobile(article,"mobileArticleEnter");
  }
  window.mechfemMobileGuideOpen=(contextual)=>{viewport();guidePage(contextual?"article":"topics",false);guideClose.focus({preventScroll:true});};
  topics.addEventListener("click",e=>{if(e.target.closest("button[data-topic]"))guidePage("article");});
  guideBack.onclick=()=>guidePage("topics");
  guide.addEventListener("cancel",e=>{if(guide.dataset.page==="article"){e.preventDefault();guidePage("topics");}});
  guide.addEventListener("close",()=>{guide.dataset.page="topics";});
  $id("helpClear").addEventListener("click",()=>guidePage("topics",false));
  // Preserve original credit text in a readable, separate footer card.
  const footer=document.querySelector("body>footer");
  if(footer){
    const name=footer.querySelector("b"),latin=footer.querySelector("b[dir=ltr]");
    const title=document.createElement("span");title.className="mobileCreditTitle";title.textContent=label("طراحی نرم‌افزار و دایرکتور","Software Designer & Director");
    if(name&&latin)footer.replaceChildren(title,name,latin);
    footer.classList.add("androidCredit");
  }
  function motionEnabled(){return document.documentElement.dataset.motion==="on"&&!matchMedia("(prefers-reduced-motion: reduce)").matches}
  function animateMobile(el,cls){
    if(!el||!motionEnabled())return;
    el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);
  }
  // The chosen local fonts can finish loading after the first SVG draw.
  // Recheck visual text bounds using their real glyph metrics.
  document.fonts?.addEventListener("loadingdone",()=>{
    declutterMobileMemberLabels($id("board"));
    declutterMobileMemberLabels($id("cadResultDiagram"));
  });
  // Native document picker handles Blob downloads, including project callbacks.
  downloadFile=window.mechfemMobileSave;
  // Windows-only update mechanisms are never invoked on Android.
  $id("updatePanel")?.remove();
  $id("newReleaseBadge")?.remove();
  // Android offers Latin OCR on-device. Online image requests are not enabled.
  const originalPhoto=$id("photo").onclick;
  $id("photo").onclick=()=>{
    originalPhoto();
    const d=$id("photoDialog");
    const cloud=$id("cloud");
    if(cloud) cloud.hidden=true;
    const note=d.querySelector("small");
    if(note)note.textContent=label("تشخیص آفلاین متن انگلیسی و هندسه روی گوشی انجام می‌شود؛ پیش از حل تمام ابعاد و بارها را بررسی کنید. تشخیص آنلاین در این نسخه فعال نیست.","English text and geometry are scanned on-device. Verify every dimension and load before solving. Online vision is not enabled in this build.");
  };
  // A two-finger gesture changes only the sketch viewport. Keep it separate
  // from page scrolling and from the existing single-finger drawing tools.
  const sketchStage=$id("stage"), sketchBoard=$id("board");
  const contacts=new Map();
  let multiTouch=false, previousPinch=null;
  function pinchGeometry(){
    const pair=[...contacts.values()].slice(0,2);
    if(pair.length!==2)return null;
    const r=sketchBoard.getBoundingClientRect();
    return {
      x:(pair[0].x+pair[1].x)/2-r.left,
      y:(pair[0].y+pair[1].y)/2-r.top,
      distance:Math.hypot(pair[0].x-pair[1].x,pair[0].y-pair[1].y)
    };
  }
  function consumeTouch(e){e.preventDefault();e.stopImmediatePropagation();}
  function cancelSketchGesture(){
    window.sketchWorkspace?.cancelPan();
    window.draft?.cancelGesture();
    sketchBoard.onpointercancel?.();
  }
  function captureTouch(id){
    try{sketchStage.setPointerCapture(id);}catch{
      // A pointer may have already ended when the OS cancels a gesture.
    }
  }
  document.addEventListener("pointerdown",e=>{
    if(e.pointerType!=="touch"||!sketchBoard.contains(e.target))return;
    contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(contacts.size<2&&!multiTouch)return;
    consumeTouch(e);
    if(!multiTouch){multiTouch=true;cancelSketchGesture();}
    for(const id of contacts.keys())captureTouch(id);
    previousPinch=pinchGeometry();
  },{capture:true,passive:false});
  document.addEventListener("pointermove",e=>{
    if(!contacts.has(e.pointerId))return;
    contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(!multiTouch)return;
    consumeTouch(e);
    const next=pinchGeometry(), old=previousPinch;
    previousPinch=next;
    if(!old||!next||old.distance<4||next.distance<4||!Number.isFinite(z)||z<=0)return;
    const scale=Math.max(0.00001,Math.min(1e5,z*next.distance/old.distance));
    const factor=scale/z;
    // Keep the model-space point under the moving midpoint fixed.
    ox=next.x+(ox-old.x)*factor;
    oy=next.y+(oy-old.y)*factor;
    z=scale;
    draw();
  },{capture:true,passive:false});
  function finishTouch(e){
    if(!contacts.has(e.pointerId))return;
    contacts.delete(e.pointerId);
    if(!multiTouch)return;
    consumeTouch(e);
    previousPinch=pinchGeometry();
    // Never let the remaining finger create, split or move an entity.
    if(!contacts.size){multiTouch=false;previousPinch=null;}
  }
  document.addEventListener("pointerup",finishTouch,{capture:true,passive:false});
  document.addEventListener("pointercancel",finishTouch,{capture:true,passive:false});
  window.addEventListener("blur",()=>{
    if(contacts.size)cancelSketchGesture();
    contacts.clear();multiTouch=false;previousPinch=null;
  });
  // A thumb-friendly local navigation strip, without changing solver callbacks.
  // Keep the result controls in two independently pannable rows. The
  // active item stays in sight without moving the vertical page.
  const resultToolbar=$id("cadResultToolbar"),resultActions=document.createElement("div");
  resultActions.id="mobileResultActions";resultActions.setAttribute("role","group");
  resultActions.setAttribute("aria-label",label("ابزار نتایج","Result tools"));
  for(const id of ["msOpen","cadExpandResults","cadCollapseResults","cadModelGuide"])resultActions.append($id(id));
  resultToolbar.append(resultActions);
  $id("views").addEventListener("click",e=>{
    const button=e.target.closest("[data-view]");
    if(button)requestAnimationFrame(()=>{
      const a=button.getBoundingClientRect(),r=$id("views").getBoundingClientRect();
      if(a.left<r.left||a.right>r.right)$id("views").scrollBy({left:a.left<r.left?a.left-r.left:a.right-r.right,behavior:"auto"});
    });
  });
  const navigation=document.createElement("nav");
  navigation.id="androidNav";navigation.setAttribute("aria-label",label("ناوبری اصلی","Main navigation"));
  let recentNav="mobileSketch";
  function navButton(id,icon,title,action) {
    const b=document.createElement("button");b.id=id;b.type="button";
    b.innerHTML='<span aria-hidden="true">'+icon+'</span><small>'+title+'</small>';
    b.onclick=()=>{
      if(id!=="mobileHelp")recentNav=id;
      for(const item of navigation.querySelectorAll("button"))item.removeAttribute("aria-current");
      b.setAttribute("aria-current","true");animateMobile(b,"mobileNavPress");action();
    };navigation.append(b);return b;
  }
  const scroll=(el)=>{if(!el)return;el.scrollIntoView({behavior:motionEnabled()?"smooth":"auto",block:"start"});animateMobile(el,"mobileSectionEnter")};
  function openResults(){
    const card=$id("cadResults");
    if(card.hidden)$id("cadCollapseResults").click();
    if(card.dataset.size!=="expanded")$id("cadExpandResults").click();
    scroll($id("cadResultToolbar"));
  }
  navButton("mobileSketch","◇",label("اسکچ","Sketch"),()=>{$id("cadTab-sketch").click();scroll($id("stage"));});
  navButton("mobileModel","▤",label("مدل","Model"),()=>{$id("cadTab-sketch").click();const el=$id("modelPanel");if(el){if(el.hidden)$id("modelPanelToggle").click();scroll(el);}});
  navButton("mobileSolve","▶",label("حل","Solve"),()=>{$id("run").click();openResults();});
  navButton("mobileResults","▥",label("نتایج","Results"),()=>openResults());
  navButton("mobileHelp","?",label("راهنما","Help"),()=>{$id("help").click();});
  document.body.append(navigation);
  const spacer=document.createElement("div");spacer.id="androidNavSpacer";spacer.setAttribute("aria-hidden","true");document.body.append(spacer);
  function navSize(){document.documentElement.style.setProperty("--mobile-nav-height",Math.ceil(navigation.getBoundingClientRect().height)+"px");}
  new ResizeObserver(navSize).observe(navigation);navSize();
  $id("mobileSketch").setAttribute("aria-current","true");
  guide.addEventListener("close",()=>{$id("mobileHelp").removeAttribute("aria-current");$id(recentNav)?.setAttribute("aria-current","true");});
  // Distinct, finite animation on user input, selection and real solve-state changes.
  document.addEventListener("pointerdown",e=>{
    if(!motionEnabled())return;
    const button=e.target.closest("button:not(:disabled)");
    if(button&&!button.closest("#androidNav"))animateMobile(button,"mobileTouch");
  },{passive:true});
  const solved=$id("cadSolveState");
  if(solved)new MutationObserver(()=>{if(solved.dataset.solved==="true"){
    animateMobile(solved,"mobileSolved");
    animateMobile($id("metrics"),"mobileSectionEnter");
  }}).observe(solved,{attributes:true,attributeFilter:["data-solved"]});
  window.mechfemAndroidBack=()=>{
    if(guide.open){if(guide.dataset.page==="article")guidePage("topics");else guide.close();return;}
    const open=Array.from(document.querySelectorAll("dialog[open]")).pop();if(open){open.close();return;}
    window.scrollTo({top:0,behavior:motionEnabled()?"smooth":"auto"});
  };
})();
