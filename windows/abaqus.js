"use strict";
(() => {
  const d=panel("abaqusDialog",T("خروجی Abaqus","Abaqus export"));let ticket=0;
  window.showAbaqusExport=model=>{
    ++ticket;const data=structuredClone(model),spatial=["truss3","frame3"].includes(data.kind),beam=["beam","frame","frame3"].includes(data.kind),type=beam?(spatial?"B33":"B23"):(spatial?"T3D2":"T2D2"),varying=!spatial&&beam?data.edges.filter(e=>e[2]!==e[3]).length:0;
    d.innerHTML=closeButton+`<h2>${T("خروجی فایل ورودی Abaqus/Standard","Abaqus/Standard input file export")}</h2><p dir="ltr">${type} · ${T("تحلیل استاتیک خطی","Linear static")} · SI (m, N, Pa)</p>
      <p>${T("مدل فعلی، مقطع مشترک، قیود صفر و بارهای استاتیک منتقل می‌شوند. پنج نمونه مرجع در Abaqus 2023 اعتبارسنجی شده‌اند؛ مدل جدید را در آن نرم‌افزار بررسی کنید.","Transfers current model, shared section, zero restraints and static loads. Five reference decks have been validated in Abaqus 2023; verify each new model in that software.")}</p>
      <p>${T("مودال، غیرخطی، صفحات و پوسته‌ها در این خروجی پشتیبانی نمی‌شوند.","Modal, nonlinear, plate and shell models are not supported by this export.")}</p>
      <label>${T("نسبت پواسون (برای ماده الاستیک)","Poisson ratio (elastic material)")}<input id="abNu" type="number" step="any" value="0.3" ${spatial&&beam?"disabled":""}></label>
      ${spatial&&beam?`<p>${T("مدول برشی G از مدل سه‌بعدی استفاده می‌شود.","Shear modulus G is taken from the spatial frame model.")}</p>`:""}
      ${!spatial&&beam?`<p>${T("بار گسترده یکنواخت به صورت DLOAD منتقل می‌شود. بار خطی متغیر با بار گره‌ای معادل، پاسخ گره‌ای را حفظ می‌کند اما نیرو و تنش داخل عضو یکسان نخواهد بود.","Uniform line loads transfer as DLOAD. Consistent nodal equivalents for varying line loads preserve nodal response, not internal member forces or stresses.")}</p><label><input type="checkbox" id="abEquivalent"> ${T("اجازه تبدیل بارهای متغیر به گره‌ای معادل","Allow equivalent nodal loads for varying line loads")} (${varying})</label>`:""}
      <button id="abWrite" class="action">INP ↓</button><p class="error" role="status" id="abStatus"></p>`;
    $("abWrite").onclick=async()=>{
      const id=++ticket,b=$("abWrite"),out=$("abStatus"),nu=$("abNu").valueAsNumber,allow=Boolean($("abEquivalent")?.checked);
      if(!(nu>-1&&nu<.5)){out.textContent=T("نسبت پواسون معتبر نیست.","Invalid Poisson ratio.");return;}
      if(varying&&!allow){out.textContent=T("برای بارهای متغیر باید گزینه بار معادل را صریحاً فعال کنید.","Varying line loads require explicit equivalent-nodal approval.");return;}
      b.disabled=true;out.textContent=T("در حال ساخت فایل…","Preparing file…");
      try{const r=await engine({action:"abaqus_write",model:data,poisson:nu,allow_equivalent:allow});if(id!==ticket||!d.open)return;downloadFile("MechFEM-"+type+".inp",r.text,"text/plain");out.textContent=r.equivalent_members?T("فایل دارای هشدار بار معادل است.","The file includes the equivalent-load warning."):T("فایل آماده شد.","File prepared.");}
      catch(e){if(id===ticket&&d.open)out.textContent=e.message;}
      finally{if(id===ticket&&d.open)b.disabled=false;}
    };d.showModal();
  };d.addEventListener("close",()=>{++ticket;});
})();
