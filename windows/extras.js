"use strict";

function panel(id, title) {
  const modal = document.createElement("dialog");
  modal.id = id;
  modal.setAttribute("aria-label", title);
  document.body.appendChild(modal);
  return modal;
}

const homepage = "https://github.com/revengeramh/MechFEM";
const contact = {
  repo: homepage,
  releases: homepage+"/releases",
  issues: homepage + "/issues",
  email: "mailto:amirmasoodhadi@gmail.com",
  telegram: "https://t.me/masterofanything",
};

function destination(key, text, css = "") {
  return `<a href="${contact[key]}" data-out="${key}" class="${css}" target="_blank" rel="noopener noreferrer">${text}</a>`;
}
document.addEventListener("click", (e) => {
  const link = e.target.closest("a[data-out]");
  if (link && bridge && Object.hasOwn(contact, link.dataset.out)) {
    e.preventDefault();
    bridge.postMessage(link.dataset.out);
  }
});

const intro = panel("welcome", T("خوش آمدید", "Welcome"));
const supportPanel = panel("supportPanel", T("پشتیبانی", "Support"));
const maker = T("امیرمسعود هادی", "AmirMasouD Hadi");
const emblem = `<div class="sky" dir="ltr">
  <div class="brand">MechFEM <span>v${APP_VERSION}</span></div>
  <svg viewBox="0 0 720 154" aria-hidden="true">
    <path class="draft" d="M0 120H720 M20 130H700 M235 0V154 M440 0V154 M645 0V154 M0 28H720"/>
    <g class="wire" fill="none" stroke-linejoin="round">
      <path d="M-10 120H740 M40 120L130 82L235 120L337 54L440 120L542 28L645 120L747 28"/>
      <path class="goldwire" d="M40 120L130 82L337 54L542 28L747 28 M130 82V120 M337 54V120 M542 28V120"/>
    </g>
    <g fill="#fbe3ad">${[
      [40, 120],
      [130, 82],
      [235, 120],
      [337, 54],
      [440, 120],
      [542, 28],
      [645, 120],
      [130, 120],
      [337, 120],
      [542, 120],
    ]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4"/>`)
      .join("")}</g>
    <path class="beamLight" d="M40 120L130 82L337 54L542 28L747 28" pathLength="1"/>
  </svg></div>`;
intro.innerHTML = `${emblem}<div class="introBody">
  <h2>${T("به MechFEM خوش آمدید", "Welcome to MechFEM")}</h2>
  <p>${T("سلام، من امیرمسعود هادی هستم. MechFEM را ساختم تا بتوانید با تغییر یک بار یا جابه‌جایی یک گره، اثرش را روی کل سازه ببینید. برای شروع، خرپای پل را امتحان کنید.", "Hi, I’m AmirMasouD Hadi. I built MechFEM so you can move a joint or change a load and see how the structure responds. Try the bridge truss to get started.")}</p>
  <div class="homeGrid" id="homeActions">
    <button id="homePlanar"><b>2D</b><span>${T("ترسیم دوبعدی","2D sketch")}</span></button>
    <button id="homeSpatial"><b>3D</b><span>${T("تحلیل فضایی","3D analysis")}</span></button>
    <button id="homePhoto"><b>▧</b><span>${T("حل از تصویر","From photo")}</span></button>
    <button id="homeLearn"><b>◎</b><span>${T("مرکز آموزش","Learning center")}</span></button>
    <button id="homeExamples"><b>▤</b><span>${T("کتابخانه مثال‌ها","Example library")}</span></button>
    <button id="homeSettings"><b>⚙</b><span>${T("تنظیمات ظاهر","Appearance settings")}</span></button>
  </div>
  <div class="row"><h3>${T("پروژه‌های اخیر (بازیابی محلی)","Recent local drafts")}</h3><span class="spacer"></span><button id="homeRecovery">${T("همه نسخه‌ها","All drafts")}</button></div><div id="homeRecent"></div>
  <div class="starRow">
    <div>${T("اگر برنامه برایتان مفید بود، با یک ستاره در گیت‌هاب از پروژه حمایت کنید.", "If MechFEM helps you, please consider giving the project a star on GitHub.")}
    <div dir="ltr">${destination("repo", "github.com/revengeramh/MechFEM")}</div></div>
    ${destination("repo", "☆ &nbsp; Star on GitHub", "goldLink")}
  </div>
  <div class="row">
    <label><input id="skipIntro" type="checkbox"> ${T("دیگر نشان نده", "Don’t show again")}</label>
    <span class="spacer"></span>
    <button id="tryBridge">${T("خرپای پل", "Try bridge")}</button>
    <button class="action" autofocus id="begin">${T("شروع کار", "Get started")}</button>
  </div></div>`;
$("skipIntro").checked = localStorage.getItem("mechfem.skipIntro") === "yes";
$("skipIntro").onchange = (e) => localStorage.setItem("mechfem.skipIntro", e.target.checked ? "yes" : "no");
$("begin").onclick = () => intro.close();
const exampleShelf=panel("homeExampleDialog",T("کتابخانه مثال‌ها","Example library"));
function refreshHome(){
  const list=$("homeRecent");list.replaceChildren();
  localDrafts.recent().slice(0,4).forEach(item=>{const b=document.createElement("button");b.className="homeDraft";b.textContent=(item.kind==="space"?"3D":"2D")+" · "+item.nodes+T(" گره"," nodes")+" · "+new Date(item.time).toLocaleString(en?"en-US":"fa-IR");b.onclick=()=>{intro.close();localDrafts.recover(item.index);};list.append(b);});
  if(!list.children.length)list.textContent=T("هنوز نسخه‌ای ذخیره نشده است.","No local drafts yet.");
}
function showHome(){refreshHome();if(!intro.open)intro.showModal();}
$("home").onclick=showHome;
for(const [id,target] of [["homePlanar","blank"],["homeSpatial","space3"],["homePhoto","photo"],["homeLearn","learn"],["homeSettings","appearanceSettings"],["homeRecovery","recovery"]])$(id).onclick=()=>{intro.close();$(target).click();};
$("homeExamples").onclick=()=>{
  intro.close();exampleShelf.innerHTML=closeButton+`<h2>${T("کتابخانه مثال‌ها","Example library")}</h2><div class="homeExamplesGrid" id="homeExampleList"></div>`;
  examples.forEach(([label,data],i)=>{const b=document.createElement("button");b.textContent=label+" · "+data.nodes.length+T(" گره"," nodes");b.dataset.example=i;b.onclick=()=>{exampleShelf.close();replace(data);};$("homeExampleList").append(b);});exampleShelf.showModal();
};
window.addEventListener("DOMContentLoaded",refreshHome);

$("tryBridge").onclick = () => {
  intro.close();
  replace(examples[7][1]);
  if ($("preset").value === "7") document.querySelector('[data-view="N"]').click();
};
supportPanel.innerHTML =
  closeButton +
  `
  <h2>${T("پشتیبانی و ارتباط با سازنده", "Support & feedback")}</h2>
  <p>${maker} · <bdi>MechFEM ${APP_VERSION}</bdi></p>
  <p class="sub">${T("برای گزارش خطا، نسخه‌ی برنامه و مراحلی را که به خطا منتهی شد بنویسید. فایل شخصی را در گزارش عمومی قرار ندهید.", "Include the app version and steps to reproduce the issue. Keep private files out of public reports.")}</p>
  ${[
    ["email", T("ایمیل", "Email"), "amirmasoodhadi@gmail.com"],
    ["telegram", T("تلگرام", "Telegram"), "@masterofanything"],
    ["issues", T("گزارش عمومی خطا", "Public issue tracker"), "GitHub Issues ↗"],
    ["repo", T("مخزن پروژه", "Repository"), "revengeramh/MechFEM ↗"],
  ]
    .map(
      ([id, label, txt]) =>
        `<div class="step row"><b>${label}</b><span class="spacer"></span><bdi dir="ltr">${destination(id, txt)}</bdi></div>`,
    )
    .join("")}
  <button id="again">${T("نمایش پیام خوشامد", "Show welcome message")}</button>`;
$("support").onclick = () => supportPanel.showModal();
$("again").onclick = () => {
  supportPanel.close();
  showHome();
};
const changingLanguage = sessionStorage.getItem("switching");
sessionStorage.removeItem("switching");
if (
  !checking &&
  !changingLanguage &&
  !$("skipIntro").checked &&
  (en || localStorage.getItem("language") !== "en")
)
  intro.showModal();

function columnExample() {
  const example = model("frame", [node(0, 0, 1), node(0, 3, 4, 0, -100)], [bar(0, 1)]);
  example.section = [200, 240, 8000, 100];
  return example;
}

const pendingDownloads = new Map();
window.projectFinished = (uri, ok) => {
  const finish = pendingDownloads.get(uri);
  pendingDownloads.delete(uri);
  if (ok && finish) finish();
};
function downloadFile(name, text, type, finish) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  if (finish && bridge) pendingDownloads.set(a.href, finish);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const buckling = panel("buckling", T("کمانش", "Buckling"));
$("buckle").onclick = () => {
  const ready = ans && m.kind !== "truss" && ans.members.some((r) => r.N < -1e-7);
  buckling.innerHTML =
    closeButton +
    `
    <h2>${T("کمانش خطی درون صفحه", "In-plane eigenvalue buckling")}</h2>
    <p class="sub">${T("همه‌ی بارهای مرجع با ضریب λ تغییر می‌کنند. شکل مود بزرگ‌نمایی شده و بار بحرانی به معنی ظرفیت مجاز نیست.", "All reference loads scale together by λ. The mode is exaggerated. The critical load is not an allowable capacity.")}</p>
    <div class="row"><select id="buckCase"><option value="model" ${ready ? "" : "disabled"}>${T("مدل فعلی", "Current sketch")}</option>
    <option value="example" ${ready ? "" : "selected"}>${T("مثال ستون مفصلی", "Pinned column example")}</option></select>
    <label>${T("تقسیم هر عضو", "Divisions per member")} <select id="subdiv">${[2, 4, 8, 16, 24, 32].map((n) => `<option ${n === 16 ? "selected" : ""}>${n}</option>`).join("")}</select></label>
    <button class="action" id="buckRun">${T("محاسبه‌ی کمانش", "Solve buckling")}</button></div>
    <div id="buckInputs"></div><div id="buckOut" aria-live="polite"></div>`;
  const describe = () => {
    $("buckOut").replaceChildren();
    const example = $("buckCase").value === "example";
    $("buckInputs").innerHTML = example
      ? `<div class="fields">${[
          ["colH", T("ارتفاع", "Height") + " (m)", 3],
          ["colP", T("فشار", "Compression") + " (kN)", 100],
          ["colE", "E (GPa)", 200],
          ["colI", "I (cm⁴)", 8000],
        ]
          .map(
            ([id, label, value]) =>
              `<label>${label}<input id="${id}" type="number" value="${value}" min="0" step="any"></label>`,
          )
          .join("")}</div>
    <small>${T("ستون با دو انتهای مفصلی، سطح مقطع ۲۴۰ سانتی‌متر مربع. این مثال مستقل از اسکچ است.", "Pinned ends, A = 240 cm². This example is separate from your sketch.")}</small>`
      : `<p>${T("نیروهای محوری تحلیل استاتیکی اسکچ استفاده می‌شوند.", "The reference forces come from the static solution of your sketch.")}</p>`;
    if (!ready)
      $("buckInputs").insertAdjacentHTML(
        "beforeend",
        `<p class="sub">${T("برای استفاده از اسکچ، یک تیر یا قاب پایدار با عضو فشاری بسازید.", "To use your sketch, solve a stable beam or frame with a compressed member.")}</p>`,
      );
  };
  $("buckCase").onchange = describe;
  describe();
  let ticket = 0;
  buckling.oninput = (e) => {
    if (e.target.id === "buckMode") return;
    ticket++;
    $("buckOut").replaceChildren();
  };
  $("buckRun").onclick = async () => {
    const id = ++ticket,
      out = $("buckOut"),
      example = $("buckCase").value === "example";
    const data = example ? columnExample() : m;
    if (example) {
      const [h, p, e, I] = ["colH", "colP", "colE", "colI"].map((k) => $(k).valueAsNumber);
      if (![h, p, e, I].every((x) => Number.isFinite(x) && x > 0)) {
        out.textContent = T("عدد مثبت وارد کنید.", "Enter positive values.");
        return;
      }
      data.nodes[1][1] = h;
      data.nodes[1][4] = -p;
      data.section[0] = e;
      data.section[2] = I;
    }
    out.textContent = T("در حال حل…", "Solving…");
    try {
      const axial = solve(data).members.map((r) => r.N);
      const result = await engine({ action: "buckle", model: data, axial, divisions: +$("subdiv").value });
      if (id !== ticket || !out.isConnected) return;
      const { factors, shapes, points, paths } = result;
      const p = example ? -data.nodes[1][4] : null;
      const target = example
        ? (Math.PI ** 2 * data.section[0] * data.section[2] * 0.01) / data.nodes[1][1] ** 2
        : null;
      out.innerHTML = `<div class="resultsPair"><div>
      <h3>${T("ضریب بحرانی", "Critical factor")} · λ₁ = ${+factors[0].toPrecision(10)}</h3>
      ${example ? `<div class="eq">Pcr = ${(p * factors[0]).toFixed(3)} kN<br>π²EI/L² = ${target.toFixed(3)} kN<br>Δ = ${(100 * Math.abs((p * factors[0]) / target - 1)).toPrecision(3)}%</div>` : ""}
      ${table(
        [T("مود", "Mode"), "λ", ...(example ? ["P (kN)"] : [])],
        factors.map((x, i) => [i + 1, +x.toPrecision(10) + "", ...(example ? [(x * p).toFixed(3)] : [])]),
      )}
      <label>${T("شکل مود", "Mode shape")} <select id="buckMode">${factors.map((x, i) => `<option value="${i}">${i + 1}</option>`).join("")}</select></label>
      <p class="sub">${T("با افزایش تقسیمات، همگرایی را کنترل کنید. فقط کمانش الاستیک خطی بررسی می‌شود.", "Increase subdivisions to check convergence. Linear elastic buckling only.")}</p></div>
      <svg id="buckPlot" viewBox="0 0 360 300"></svg></div>`;
      const render = () => {
        const shape = shapes[+$("buckMode").value];
        const [a, b] = [0, 1].map((d) => {
          const v = points.map((r) => r[d]);
          return [Math.min(...v), Math.max(...v)];
        });
        const scale = 218 / Math.max(a[1] - a[0], b[1] - b[0]);
        const pt = (i, k) => [
          180 + (points[i][0] - (a[0] + a[1]) / 2) * scale + 29 * k * shape[i][0],
          150 - (points[i][1] - (b[0] + b[1]) / 2) * scale - 29 * k * shape[i][1],
        ];
        $("buckPlot").innerHTML = paths
          .map(
            (path) =>
              poly(
                path.map((i) => pt(i, 0)),
                "#859aaa",
                "none",
                2,
              ) +
              poly(
                path.map((i) => pt(i, 1)),
                "var(--curve,#008578)",
                "none",
                3,
              ),
          )
          .join("");
      };
      const report=document.createElement("button");
      report.textContent=T("گزارش کمانش","Buckling report");
      report.id="buckReport";
      report.onclick=()=>engineeringReport("buckle",{data,axial,result,p,target});
      out.prepend(report);
      $("buckMode").onchange = render;
      render();
    } catch (e) {
      if (id === ticket) out.textContent = e.message;
    }
  };
  buckling.showModal();
};
