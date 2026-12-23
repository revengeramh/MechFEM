"use strict";
// Only the packaged, offline WebView is granted access to native methods.
(() => {
  const host = window.AndroidMechFEM;
  if (!host) return;
  const listeners = new Set();
  window.chrome = window.chrome || {};
  window.chrome.webview = {
    addEventListener(type, fn) { if(type === "message") listeners.add(fn); },
    postMessage(payload) {
      if (typeof payload === "object") host.message(JSON.stringify(payload));
      else if (payload === "pdf") host.print();
      else if (payload === "checkUpdates" || payload === "downloadUpdate")
        window.mechfemUpdateStatus?.({state:"error"});
      else if (["repo","releases","issues","email","telegram"].includes(payload)) host.contact(payload);
    },
  };
  window.mechfemMobileReceive = raw => {
    let data; try { data = JSON.parse(raw); } catch(e) { data = {error:"invalid"}; }
    for(const fn of listeners) fn({data});
  };
  window.mechfemMobilePrintFinished = ok => { if(document.getElementById("printReport"))window.pdfFinished(ok); };
  window.print = () => host.print();
  window.mechfemMobileSave = (name,text,mime,finish) => {
    const id="mobile-"+Date.now()+"-"+Math.random();
    if (finish) pendingDownloads.set(id,finish);
    const reader=new FileReader();
    reader.onerror=()=>window.projectFinished(id,false);
    reader.onload=()=>host.save(id,name,mime,String(reader.result).split(",")[1]);
    reader.readAsDataURL(new Blob([text],{type:mime}));
  };
})();
