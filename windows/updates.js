"use strict";
(() => {
  const preference="mechfem.updateCheck";
  supportPanel.insertAdjacentHTML("beforeend",`<section class="step" id="updatePanel">
    <h3>${T("به‌روزرسانی نرم‌افزار","Software updates")}</h3>
    <p>${T("فقط انتشار پایدار ویندوز از GitHub بررسی می‌شود؛ هیچ داده پروژه‌ای ارسال نمی‌شود.","Only stable Windows releases on GitHub are checked; no project data is sent.")}</p>
    <label><input id="autoUpdateCheck" type="checkbox"> ${T("بررسی نسخه جدید هنگام اجرا","Check for updates at startup")}</label>
    <div class="row"><button id="checkRelease">${T("بررسی نسخه جدید","Check for updates")}</button>
    <button id="downloadUpdate" hidden>${T("دریافت و بررسی فایل نصب","Download and verify installer")}</button>
    ${destination("releases",T("صفحه انتشارها","Release page")+" ↗")}</div>
    <p id="updateStatus" role="status"></p></section>`);
  const badge=document.createElement("button");badge.type="button";badge.id="newReleaseBadge";badge.hidden=true;
  $("support").after(badge);badge.onclick=()=>supportPanel.showModal();
  const auto=$("autoUpdateCheck"),check=$("checkRelease"),download=$("downloadUpdate"),status=$("updateStatus");
  auto.checked=localStorage.getItem(preference)!=="off";auto.onchange=()=>localStorage.setItem(preference,auto.checked?"on":"off");
  let currentState="idle";
  window.mechfemUpdateStatus=({state,version}={})=>{
    if(!["checking","current","available","downloading","downloaded","downloadFailed","unavailable"].includes(state))return;
    if(["available","downloading","downloaded","downloadFailed"].includes(state)&&!/^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(version||""))return;
    currentState=state;
    const candidate=["available","downloading","downloaded","downloadFailed"].includes(state);
    badge.hidden=!candidate;badge.textContent=candidate?T("نسخه جدید","Update")+" "+version:"";
    check.disabled=!bridge||["checking","downloading"].includes(state);
    download.hidden=!["available","downloadFailed"].includes(state);
    download.disabled=!bridge;
    status.textContent={
      checking:T("در حال بررسی GitHub…","Checking GitHub…"),
      current:T("نسخه پایدار جدیدتری یافت نشد.","No newer stable Windows release found."),
      available:T("نسخه پایدار جدید در دسترس است: ","New stable version available: ")+version,
      downloading:T("در حال دریافت و کنترل SHA-256…","Downloading and verifying SHA-256…"),
      downloaded:T("فایل دریافت شد و SHA-256 مطابق است. نصب خودکار انجام نشده؛ امضای ناشر را پیش از اجرا بررسی کنید.","Download completed and SHA-256 matches. No installation was performed; verify the publisher signature before running."),
      downloadFailed:T("دریافت یا تطبیق SHA-256 ناموفق بود. فایل نصب جایگزین نشد.","Download or SHA-256 verification failed. The destination installer was not replaced."),
      unavailable:T("بررسی نسخه ممکن نشد. بعداً دوباره تلاش کنید.","Could not check the release. Try again later.")
    }[state];
  };
  const request=()=>{
    if(!bridge||["checking","downloading"].includes(currentState))return;
    window.mechfemUpdateStatus({state:"checking"});bridge.postMessage("checkUpdates");
  };
  check.onclick=request;
  download.onclick=()=>{
    if(!bridge||!["available","downloadFailed"].includes(currentState))return;
    if(confirm(T("فقط فایل نصب را دریافت و SHA-256 را کنترل کنیم؟ نصب خودکار انجام نمی‌شود.","Download the installer and verify its SHA-256? It will not be executed automatically.")))bridge.postMessage("downloadUpdate");
  };
  check.disabled=!bridge;auto.disabled=!bridge;
  status.textContent=bridge?T("برای بررسی دستی دکمه را بزنید.","Use the button to check manually."):T("بررسی و دریافت خودکار در نسخه ویندوز فعال است.","Automatic checking and verified download are available in the Windows app.");
  if(bridge&&!checking&&auto.checked)setTimeout(request,500);
})();
