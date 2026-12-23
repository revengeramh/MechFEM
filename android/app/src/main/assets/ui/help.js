"use strict";
(() => {
  const guide=$("guide"),root=$("guideContent"),topics=HELP_DATA[en?"en":"fa"];
  guide.classList.add("helpCenter");
  root.innerHTML=`<h2>${T("مرکز راهنمای MechFEM","MechFEM Help Center")}</h2><p class="sub">${T("راهنمای آفلاین، مثال‌ها، واحدها و رفع خطا. برای یافتن موضوع جست‌وجو کنید.","Offline guide, examples, units and troubleshooting. Search for a topic.")}</p>
  <div class="helpSearchRow"><label>${T("جست‌وجوی راهنما","Search help")} <input id="helpSearch" type="search" placeholder="${T("مثلاً مور، پوسته، تکیه‌گاه","e.g. Mohr, shell, support")}"></label><button id="helpClear">${T("پاک کردن","Clear")}</button><span id="helpCount" role="status"></span></div>
  <div class="helpLayout"><nav id="helpTopics" tabindex="0" aria-label="${T("موضوع‌ها؛ برای پیمایش بالا و پایین بروید","Topics; scroll up or down")}"></nav><article id="helpArticle" tabindex="0" aria-label="${T("متن راهنما","Help article")}"></article></div>`;
  let selected=0;
  const normalize=s=>String(s).toLowerCase().replace(/ي/g,"ی").replace(/ك/g,"ک").replace(/[\u200c\u200d\u064b-\u065f]/g," ").replace(/\s+/g," ").trim();
  const plain=s=>s.replace(/!??\[([^\]]+)\]\([^)]+\)/g,"$1").replace(/\*\*|__|`/g,"");
  function node(tag,text){const el=document.createElement(tag);el.textContent=plain(text);return el;}
  function renderBody(el,body){
    const lines=body.split("\n");let code=null,list=null,grid=null,paragraph=[];
    const flush=()=>{if(paragraph.length){el.append(node("p",paragraph.join(" ")));paragraph=[];}};
    for(const raw of lines){
      const line=raw.trim();
      if(line.startsWith("```")){
        flush();if(code){el.append(code);code=null;}else {code=document.createElement("pre");}
        list=grid=null;continue;
      }
      if(code){code.textContent+=raw+"\n";continue;}
      if(!line){flush();list=grid=null;continue;}
      if(line.startsWith("|")&&line.endsWith("|")){
        flush();if(/^\|[\s:|-]+\|$/.test(line))continue;
        if(!grid){grid=document.createElement("table");el.append(grid);}
        const row=grid.insertRow();line.slice(1,-1).split("|").forEach(v=>row.insertCell().textContent=plain(v.trim()));list=null;continue;
      }
      grid=null;
      if(/^[-*]\s+/.test(line)||/^\d+\.\s+/.test(line)||/^[۰-۹]+\.\s+/.test(line)){
        flush();const numbered=!/^[-*]/.test(line),tag=numbered?"ol":"ul";
        if(!list||list.tagName!==tag.toUpperCase()){list=document.createElement(tag);el.append(list);}
        list.append(node("li",line.replace(/^([-*]|[\d۰-۹]+\.)\s+/,"")));continue;
      }
      if(list&&/^\s{2,}/.test(raw)){list.lastElementChild.append(document.createTextNode(" "+plain(line)));continue;}
      list=null;
      if(/^#+\s+/.test(line)){flush();el.append(node("h4",line.replace(/^#+\s+/,"")));}
      else paragraph.push(line.replace(/^>\s*/,""));
    }
    flush();if(code)el.append(code);
  }
  function show(index){
    selected=index;
    const topic=topics[index],article=$("helpArticle");article.replaceChildren(node("h3",topic.title));
    renderBody(article,topic.body);
    for(const btn of $("helpTopics").children)btn.setAttribute("aria-current",String(+btn.dataset.topic===index));
    article.scrollTop=0;
  }
  function render(){
    const tokens=normalize($("helpSearch").value).split(" ").filter(Boolean);
    let matches=topics.map((topic,i)=>({topic,i})).filter(({topic})=>tokens.every(t=>normalize(topic.title+" "+topic.body).includes(t)));
    $("helpTopics").replaceChildren();$("helpTopics").scrollTop=0;
    for(const {topic,i} of matches){const btn=node("button",topic.title);btn.type="button";btn.dataset.topic=i;btn.onclick=()=>show(i);$("helpTopics").append(btn);}
    $("helpCount").textContent=String(matches.length)+" "+T("موضوع","topics");
    if(!matches.length){$("helpArticle").replaceChildren(node("p",T("موضوعی پیدا نشد. واژه دیگری امتحان کنید.","No topic found. Try another word.")));return;}
    show(matches.some(x=>x.i===selected)?selected:matches[0].i);
  }
  function open(topic){
    $("helpSearch").value="";
    if(topic){const q=normalize(topic),index=topics.findIndex(t=>normalize(t.title).includes(q));if(index>=0)selected=index;}
    render();
    if(!guide.open)guide.showModal();
    if(window.mechfemMobileGuideOpen){
      window.mechfemMobileGuideOpen(Boolean(topic));
    }else{
      $("helpTopics").querySelector('[aria-current="true"]')?.scrollIntoView({block:"nearest",inline:"nearest"});
      $("helpSearch").focus({preventScroll:true});
    }
  }
  window.openMechFEMHelp=open;
  $("help").textContent=T("راهنما","Help");$("help").onclick=()=>open();$("more").onclick=()=>open(T("رسم دقیق","Precision sketching"));
  $("helpClear").onclick=()=>{$("helpSearch").value="";render();$("helpSearch").focus();};
  $("helpSearch").oninput=render;
  window.addEventListener("keydown",e=>{if(e.key==="F1"&&!document.querySelector("dialog[open]:not(#guide)")){e.preventDefault();open();}});
  if($("memberStress")){const btn=node("button",T("راهنمای تنش نقطه‌ای","Point stress help"));btn.id="msHelpButton";btn.type="button";
    btn.onclick=()=>open(T("تنش نقطه‌ای عضو","Direct member-point stress"));$("msReport").after(btn);}
  render();
})();
