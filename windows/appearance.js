// Apply preferences before the first paint, including after a language switch.
(() => {
  "use strict";
  const root = document.documentElement;
  const dark = matchMedia("(prefers-color-scheme: dark)");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const prefs = root.dataset;
  const key = (name) => "mechfem." + name;
  const byId = (id) => document.getElementById(id);
  const icons = {
    moon: "M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z",
    sun: "M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M19 5l-1.5 1.5M5 19l1.5-1.5M19 19l-1.5-1.5",
    sparkle: "M10 4Q10 12 2 13Q10 14 10 22Q11 14 18 13Q11 12 10 4ZM18 2v6m-3-3h6",
    still: "M8 5v14M16 5v14",
    select: "M4 3l16 9-7 1-3 7ZM13 13l6 7",
    line: "M3 16h5v5H3zM16 3h5v5h-5zM8 16l8-8",
    split: "M2 12h7m6 0h7M12 3v3m0 12v3M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
    run: "M6 4l14 8-14 8Z",
    settings: "M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8ZM12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10l2 2M19 5l-2 2M7 17l-2 2",
  };
  const icon = (name) =>
    '<svg aria-hidden="true" viewBox="0 0 24 24" class="toolIcon"><path d="' + icons[name] + '"/></svg>';
  const title = (fa, en) => (root.lang === "fa" ? fa : en);
  function toggleInfo(id, pressed, name, label, action) {
    const button = byId(id);
    if (button.dataset.icon !== name) {
      button.innerHTML = icon(name);
      button.dataset.icon = name;
    }
    button.setAttribute("aria-label", label);
    button.setAttribute("aria-pressed", pressed);
    button.title = action;
  }
  const palettes=["midnight","graphite","ivory"];
  const paletteNames={midnight:"Midnight",graphite:"Graphite",ivory:"Ivory"};
  function selectPalette(name) {
    if(!palettes.includes(name))return;
    localStorage.setItem(key("palette"),name);
    localStorage.setItem(key("theme"),name==="ivory"?"light":"dark");
    if(name!=="ivory")localStorage.setItem(key("lastDarkPalette"),name);
    apply();
  }
  function apply() {
    const stored=localStorage.getItem(key("palette")),legacy=localStorage.getItem(key("theme"));
    prefs.palette=palettes.includes(stored)?stored:legacy==="light"?"ivory":legacy==="dark"?"midnight":dark.matches?"midnight":"ivory";
    prefs.theme=prefs.palette==="ivory"?"light":"dark";
    prefs.motion = localStorage.getItem(key("motion")) || (reduce.matches ? "off" : "on");
    if (!byId("effects")) return;
    const night = prefs.theme === "dark",
      moving = prefs.motion === "on";
    toggleInfo(
      "theme",
      night,
      night ? "sun" : "moon",
      title("حالت تیره", "Dark mode"),
      night
        ? title("تغییر به حالت روشن", "Switch to light mode")
        : title("تغییر به حالت تیره", "Switch to dark mode"),
    );
    toggleInfo(
      "effects",
      moving,
      moving ? "sparkle" : "still",
      title("جلوه‌های حرکتی", "Motion effects"),
      moving
        ? title("خاموش کردن جلوه‌های حرکتی", "Disable motion effects")
        : title("روشن کردن جلوه‌های حرکتی", "Enable motion effects"),
    );
    if(byId("paletteChoice"))byId("paletteChoice").value=prefs.palette;
    if(byId("settingsMotion"))byId("settingsMotion").checked=moving;
    if (!moving) {
      document.querySelectorAll(".flow, .pulse").forEach((el) => el.remove());
      document
        .getAnimations()
        .filter((a) => a.id === "feedback")
        .forEach((a) => a.cancel());
    }
  }
  apply();
  dark.addEventListener("change", apply);
  reduce.addEventListener("change", apply);

  function reveal(el, delay = 0) {
    el.getAnimations()
      .filter((a) => a.id === "feedback")
      .forEach((a) => a.cancel());
    el.animate(
      [
        { opacity: 0.45, transform: "translateY(7px)" },
        { opacity: 1, transform: "none" },
      ],
      { id: "feedback", duration: 320, delay, easing: "cubic-bezier(.16,.82,.25,1)", fill: "backwards" },
    );
  }
  // Trace the actual members once. Geometry and numerical labels stay fixed.
  function trace() {
    const board = byId("board");
    const flow = document.createElementNS(board.namespaceURI, "g");
    flow.setAttribute("class", "flow");
    flow.setAttribute("aria-hidden", "true");
    for (const member of board.querySelectorAll(".member")) {
      const line = member.cloneNode(false);
      line.removeAttribute("class");
      line.setAttribute("pathLength", "1");
      flow.append(line);
    }
    board.append(flow);
    setTimeout(() => flow.remove(), 850);
  }
  function feedback() {
    if (prefs.motion !== "on") return;
    if (byId("notice").hidden) {
      trace();
      byId("metrics")
        .querySelectorAll("div")
        .forEach((el, i) => reveal(el, i * 55));
    } else {
      reveal(byId("notice"));
    }
    reveal(byId("output"));
  }
  addEventListener("DOMContentLoaded", () => {
    apply();
    byId("theme").onclick = () => {
      const switchTheme = () => {
        const last=localStorage.getItem(key("lastDarkPalette"));
        selectPalette(prefs.theme==="dark"?"ivory":last==="graphite"?"graphite":"midnight");
      };
      if (prefs.motion === "off" || !document.startViewTransition) return switchTheme();
      const rect = byId("theme").getBoundingClientRect();
      root.style.setProperty(
        "--origin",
        rect.left + rect.width / 2 + "px " + (rect.top + rect.height / 2) + "px",
      );
      document.startViewTransition(switchTheme);
    };
    byId("effects").onclick = () => {
      localStorage.setItem(key("motion"), prefs.motion === "on" ? "off" : "on");
      apply();
    };
    const settings=document.createElement("dialog");settings.id="appearanceDialog";settings.setAttribute("aria-label",title("تنظیمات ظاهر","Appearance settings"));
    settings.innerHTML='<button class="x" type="button" id="appearanceClose">×</button><h2>'+title("تنظیمات ظاهر","Appearance settings")+'</h2>'+
      '<label>'+title("پوسته رنگی","Palette")+'<select id="paletteChoice">'+palettes.map(name=>'<option value="'+name+'">'+paletteNames[name]+'</option>').join("")+'</select></label>'+
      '<div class="palettePreviews">'+palettes.map(name=>'<button type="button" data-palette-choice="'+name+'" class="palettePreview '+name+'"><span></span><b>'+paletteNames[name]+'</b></button>').join("")+'</div>'+
      '<label><input id="settingsMotion" type="checkbox"> '+title("جلوه‌های حرکتی","Motion effects")+'</label><p class="sub">'+title("تنظیمات روی همین دستگاه ذخیره می‌شوند.","Preferences are saved on this device.")+'</p><button id="followSystem">'+title("پیروی از تنظیمات ویندوز","Follow Windows preferences")+'</button>';
    document.body.append(settings);
    byId("appearanceSettings").innerHTML=icon("settings");byId("appearanceSettings").setAttribute("aria-label",title("تنظیمات ظاهر","Appearance settings"));byId("appearanceSettings").title=title("تنظیمات ظاهر","Appearance settings");
    byId("appearanceSettings").onclick=()=>{apply();settings.showModal();};
    byId("appearanceClose").onclick=()=>settings.close();
    byId("paletteChoice").onchange=e=>selectPalette(e.target.value);
    settings.querySelectorAll("[data-palette-choice]").forEach(b=>b.onclick=()=>selectPalette(b.dataset.paletteChoice));
    byId("settingsMotion").onchange=e=>{localStorage.setItem(key("motion"),e.target.checked?"on":"off");apply();};
    byId("followSystem").onclick=()=>{for(const name of ["theme","palette","motion","lastDarkPalette"])localStorage.removeItem(key(name));apply();};
    for (const b of document.querySelectorAll("[data-tool], #run")) {
      b.insertAdjacentHTML("afterbegin", icon(b.dataset.tool || "run"));
    }
    byId("run").addEventListener("click", feedback);
    byId("preset").addEventListener("change", feedback);
    byId("views").addEventListener("click", (e) => {
      if (prefs.motion !== "on" || !e.target.dataset.view) return;
      reveal(byId("output"));
      reveal(byId("views").querySelector(".active"));
      for (const curve of document.querySelectorAll("#board > polyline, #plot > polyline")) {
        curve.setAttribute("pathLength", "1");
        curve.classList.add("drawCurve");
      }
    });
    byId("board").addEventListener("pointerup", (e) => {
      if (prefs.motion !== "on" || e.button !== 0) return;
      const stage = byId("stage"),
        box = stage.getBoundingClientRect();
      const pulse = document.createElement("span");
      pulse.className = "pulse";
      pulse.style.left = e.clientX - box.left + "px";
      pulse.style.top = e.clientY - box.top + "px";
      stage.append(pulse);
      setTimeout(() => pulse.remove(), 500);
    });
  });
})();
