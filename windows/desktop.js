"use strict";
const en = document.documentElement.lang === "en",
  T = (fa, eng) => (en ? eng : fa);
const bridge = window.chrome?.webview;
const checking = location.search === "?check=1";
const langPage = en ? "studio.html" : "english.html";
const authors =
  '<div style="text-align:center"><small>' +
  T("طراحی نرم‌افزار و دایرکتور", "Software Designer & Director") +
  '</small><br><b>امیرمسعود هادی</b> · <b dir="ltr">AmirMasouD Hadi</b></div>';
const guide = [
  ["از عکس تا مدل", "From photo to model", "عکس یک شکل را انتخاب کنید. برای تیر تک‌بار یا خرپای مثلثی، تشخیص آفلاین را بزنید. در حالت آنلاین با رضایت شما عکس برای تشخیص به OpenAI فرستاده می‌شود. قبل از حل، نقاط، تکیه‌گاه‌ها، واحدها و بارها را بررسی کنید.", "Select a close-up of one diagram. Scan simple beams or triangular trusses offline. Online vision sends the image to OpenAI only after confirmation. Check geometry, supports, units and loads before solving."],
  [
    "یک تیر را در یک دقیقه حل کنید",
    "Solve your first beam in a minute",
    "نمونه‌ی تیر ساده را باز کنید. روی گره B بزنید، نیروی قائم را به ‎−20 kN تغییر دهید و Enter بزنید. سهم هر تکیه‌گاه ۱۰ کیلونیوتن و لنگر وسط دهانه ۳۰ کیلونیوتن‌متر است. در «بررسی تعادل» ببینید چرا.",
    "Open the midspan example. Select B, set the vertical force to −20 kN and press Enter. Each support carries 10 kN and the midspan moment is 30 kN·m. Open Equilibrium to follow the calculation.",
  ],
  [
    "از متن شروع کنید",
    "Start from a question",
    "در «حل از روی متن» یکی از الگوها را برگزینید و عددهای آن را عوض کنید. قبل از حل، طول، محل نیرو و واحدها را کنترل کنید. برای مسئله‌های دیگر مدل را رسم کنید.",
    "Choose Word problem, try a template and change its numbers. Check the span, units and load position before solving. Draw custom structures on the canvas.",
  ],
  [
    "از صفحه‌ی خالی تا سازه",
    "Sketch a model",
    "نوع مدل و «رسم از صفر» را انتخاب کنید. دو سر عضو را کلیک کنید یا بکشید. Shift راستا را قفل می‌کند. Esc به انتخاب برمی‌گردد. برای اتصال یا بار بین دو گره، عضو را تقسیم کنید. تقاطع بدون گره اتصال نیست.",
    "Choose the model type and New sketch. Click endpoints or drag. Hold Shift to align, Esc to select. Split members for intermediate loads or joints. Crossing lines do not connect automatically.",
  ],
  [
    "ترسیم دقیق",
    "Draw to scale",
    "با کلید L طول و زاویه را بنویسید. برای رسم عمودی زاویه را ۹۰ درجه بگذارید. برای ویرایش اندازه، روی عضو دوبار کلیک کنید. با Ctrl و کلیک یا کشیدن کادر، چند عضو را انتخاب کنید. قرینه و تکرار فقط هندسه را کپی می‌کنند.",
    "Press L to enter a length and angle. Use 90° for a vertical. Double-click a member to dimension it. Ctrl-click or drag a selection box for several members. Mirror and Array copy geometry only.",
  ],
  [
    "تکیه‌گاه و بار را بشناسید",
    "Choose supports and loads",
    "مفصل دو حرکت را می‌بندد، غلتک زمینی فقط حرکت قائم را و گیردار دوران را هم. بار رو به پایین منفی است. بار گسترده‌ی مثبت در تیر افقی به پایین است. در خرپا نیرو را فقط به گره بدهید.",
    "A pin blocks both translations. A floor roller blocks vertical motion. A fixed end also blocks rotation. Downward point loads are negative. A positive distributed load on a horizontal beam acts downwards. Apply truss forces at joints.",
  ],
  [
    "پاسخ را بخوانید",
    "Read the results",
    "در نمای محوری، مثبت کشش و منفی فشار است. از نوار زیر نمودار برای خواندن مقدار در فاصله‌ی دلخواه استفاده کنید. شکل تغییر یافته بزرگ‌نمایی شده است. برای تحلیل ارتعاش، چگالی و مقطع را کنترل کنید.",
    "Positive axial force is tension and negative is compression. Move the slider under a diagram to inspect a section. Deformed shapes are magnified. Check section and density before vibration analysis.",
  ],
  [
    "ذخیره و گزارش",
    "Save and report",
    "با Ctrl+S مدل دوبعدی را ذخیره کنید. در «بازیابی» ده نسخه‌ی اخیر مدل‌ها را می‌بینید. بعد از حل، «گزارش» را بزنید، نام پروژه و تحلیلگر را وارد کنید و فایل PDF، Word یا Excel بگیرید.",
    "Use Ctrl+S to save the planar model. Recovery keeps up to ten recent drafts locally. After solving, open Report, enter a project and analyst and export PDF, Word or Excel.",
  ],
  [
    "حدود مدل",
    "Model assumptions",
    "تحلیل دوبعدی خطی با تغییر شکل کوچک و مقطع یکنواخت متقارن. خمش اویلر–برنولی، اتصال صلب قاب و اتصال مفصلی خرپا. وزن را وارد کنید. تحلیل کمانش بخش جداگانه‌ای دارد. کنترل آیین‌نامه‌ای انجام نمی‌شود.",
    "Linear small-displacement 2D model with a uniform symmetric section, Euler–Bernoulli bending, rigid frame joints and pinned trusses. Add self-weight explicitly. Buckling is a separate analysis. No code checks.",
  ],
];
$("guideContent").innerHTML =
  '<div class="hero"><strong>MechFEM</strong><h2>' +
  T("اولین مسئله، از شکل تا جواب", "Your first model, from sketch to results") +
  "</h2></div>" +
  guide
    .map(
      ([fa, eng, a, b], i) =>
        '<div class="step"><h3><b>0' + (i + 1) + "</b>" + T(fa, eng) + "</h3>" + T(a, b) + "</div>",
    )
    .join("") +
  authors;
function swap() {
  window.switching = true;
  sessionStorage.setItem("switching", "yes");
  localStorage.setItem("language", en ? "fa" : "en");
  sessionStorage.setItem("work", JSON.stringify({ m, sel, view, saved, historyStack, redoStack, preset: $("preset").value }));
  location.replace(langPage);
}
$("language").onclick = swap;
if (!checking && !en && localStorage.getItem("language") === "en") location.replace(langPage);
else {
  const raw = checking ? null : sessionStorage.getItem("work");
  sessionStorage.removeItem("work");
  if (raw) {
    const w = JSON.parse(raw);
    replace(w.m);
    $("preset").value = w.preset || "";
    saved = w.saved;
    sel = w.sel;
    view = w.view;
    historyStack = w.historyStack;
    redoStack = w.redoStack || [];
    refresh();
  } else replace(examples[0][1]);
}
const closeButton = '<button class="x" type="button" onclick="this.closest(\'dialog\').close()">×</button>';
const problemExamples = [
  T(
    "تیر ساده به طول ۶ متر با بار ۱۲ کیلونیوتن در فاصله ۲ متر از چپ. واکنش‌ها را بیابید.",
    "Simply supported beam, span 6 m, point load 12 kN at 2 m from the left. Find reactions.",
  ),
  T(
    "تیر یک‌سرگیردار به طول ۴ متر و نیروی ۵ کیلونیوتن در انتهای آزاد",
    "Cantilever length 4 m with a 5 kN load at the free end",
  ),
  T(
    "تیر ساده به طول ۸ متر با بار یکنواخت ۳ کیلونیوتن بر متر",
    "Simply supported beam span 8 m under a uniform load of 3 kN/m",
  ),
  T(
    "خرپای مثلثی دهانه ۶ متر ارتفاع ۴ متر بار ۱۲ کیلونیوتن در رأس. نیروی اعضا را پیدا کنید.",
    "Symmetric triangular truss span 6 m height 4 m apex load 12 kN. Find member forces.",
  ),
  T(
    "تیر ساده به طول ۶ متر بار مجهول وسط دهانه، واکنش چپ ۸ کیلونیوتن",
    "Simply supported beam span 6 m, unknown midspan load, left reaction 8 kN",
  ),
];
function parseQuestion(raw) {
  const text = raw
    .toLowerCase()
    .replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) % 16))
    .replace(/٫/g, ".")
    .replace(/[‌ـ]/g, "")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/کیلو\s*نیوتن/g, "kn")
    .replace(/نیوتن/g, "n")
    .replace(/\s*بر\s*متر/g, "/m")
    .replace(/متری?/g, "m")
    .replace(/\bmet(?:er|re)s?\b/g, "m")
    .replace(/\s+/g, " ");
  const lengths = [...text.matchAll(/(\d+(?:\.\d+)?)\s*(mm|cm|m)(?![a-z])/g)].map(
    (r) => +r[1] * { mm: 0.001, cm: 0.01, m: 1 }[r[2]],
  );
  const forces = [...text.matchAll(/(\d+(?:\.\d+)?)\s*(kn|n)(?![a-z])/g)];
  const unsupported = T(
    "از یکی از الگوها استفاده کنید. یک بار قائم رو به پایین، طول و واحدها را بنویسید. برای بارهای ترکیبی از رسم کمک بگیرید.",
    "Use a template with one downward load and explicit length and force units. Sketch combined loads.",
  );
  const truss = /خرپا|truss/.test(text),
    cant = /گیردار|طره|cantilever/.test(text);
  const uniform = /یکنواخت|uniform|udl|kn\s*\/\s*m|\bn\s*\/\s*m/.test(text);
  const inverse = /بار مجهول|نیروی مجهول|unknown (?:point |midspan )?load/.test(text);
  if (
    /\d[,٬]\d|\d\s*[x×]\s*\d|[−-]\s*\d|از سمت راست.*از سمت چپ/.test(text) ||
    !/خرپا|تیر|beam|truss|cantilever/.test(text) ||
    !lengths.length ||
    lengths.length > 2 ||
    forces.length !== 1 ||
    /افقی|مورب|رو به بالا|upward|inclined|horizontal|kn\s*[·.]?\s*m\b|بار مثلثی|مثلثی.*گسترده|ذوزنقه|trapezoid|triangular load|دو سر گیردار|fixed.fixed/.test(
      text,
    ) ||
    (truss && (uniform || lengths.length !== 2 || cant)) ||
    (uniform && lengths.length !== 1) ||
    (inverse && (cant || uniform || truss || !/واکنش چپ|left reaction/.test(text)))
  )
    throw Error(unsupported);
  const L = lengths[0],
    a = lengths[1] ?? (cant ? L : L / 2),
    right = /از (?:سمت )?راست|from (?:the )?right/.test(text);
  const x = right ? L - a : a,
    force = +forces[0][1] * (forces[0][2] === "n" ? 0.001 : 1);
  if (!(L > 0 && force > 0 && a > 0) || (!truss && !uniform && !(x > 0 && (x < L || (cant && x === L)))))
    throw Error(unsupported);
  const P = inverse ? (force * L) / (L - x) : force;
  const left = node(0, 0, cant ? 3 : 1),
    end = node(L, 0, cant ? 0 : 2);
  let data, description;
  if (truss) {
    data = model("truss", [left, end, node(L / 2, a, 0, 0, -P)], [bar(0, 1), bar(0, 2), bar(2, 1)]);
    description =
      T(
        "خرپای متقارن، بار در رأس، مفصل چپ و غلتک راست",
        "Symmetric truss, apex load, left pin and right roller",
      ) +
      " · H = " +
      fmt(a) +
      " m";
  } else {
    description = cant
      ? T("گیردار چپ، انتهای راست آزاد", "Fixed left, free right")
      : T("مفصل چپ و غلتک راست", "Left pin and right roller");
    if (uniform) data = model("beam", [left, end], [bar(0, 1, P)]);
    else if (x === L) {
      end[4] = -P;
      data = model("beam", [left, end], [bar(0, 1)]);
    } else data = model("beam", [left, node(x, 0, 0, 0, -P), end], [bar(0, 1), bar(1, 2)]);
    description += uniform
      ? T(" • بار یکنواخت کل دهانه", " • Full-span uniform load")
      : " · x = " + fmt(x) + " m";
  }
  data.section = m.section.slice();
  description +=
    " · L = " +
    fmt(L) +
    " m · " +
    (inverse
      ? "Rᴀ = " + fmt(force) + " kN"
      : (uniform ? "q = " : "P = ") + fmt(P) + (uniform ? " kN/m" : " kN") + " ↓");
  return { data, description, inverse, P, x, L, force };
}
function answer(model, extra = "") {
  const a = solve(model);
  return (
    extra +
    "<h3>" +
    labels.R +
    "</h3>" +
    table(
      [T("گره", "Node"), "Rx (kN)", "Ry (kN)", "M (kN·m)"],
      model.nodes.flatMap((r, i) => (r[2] ? [[nameOf(i), ...a.R.slice(i * 3, i * 3 + 3)]] : [])),
    ) +
    "<h3>" +
    T("نیروهای داخلی هر عضو", "Member forces") +
    "</h3>" +
    table(
      [T("عضو", "Member"), "N (kN)", T("وضعیت", "State"), "|V|max (kN)", "|M|max (kN·m)"],
      a.members.map((r, i) => [
        memberName(model.edges[i]),
        r.N,
        Math.abs(r.N) < 1e-8 ? "—" : r.N > 0 ? T("کشش", "Tension") : T("فشار", "Compression"),
        ...["V", "M"].map((k) => Math.max(...r.samples.map((s) => Math.abs(s[k])))),
      ]),
    )
  );
}
$("ask").onclick = () => {
  const d = $("problem");
  d.innerHTML =
    closeButton +
    "<h2>" +
    T("حل مسئله", "Solve a problem") +
    '</h2><p class="sub">' +
    T(
      "یک مسئله‌ی تک‌بار با واحدها بنویسید. این ابزار الگوهای زیر را می‌شناسد. برای هندسه‌های دیگر، از مدل فعلی استفاده کنید.",
      "Use a single load with units. The offline reader supports the templates below. For other geometries solve the current sketch.",
    ) +
    '</p><div class="row">' +
    [
      T("تیر ساده", "Simple beam"),
      T("طره", "Cantilever"),
      T("بار گسترده", "Uniform"),
      T("خرپا", "Truss"),
      T("بار مجهول", "Unknown load"),
    ]
      .map((s, i) => '<button data-example="' + i + '">' + s + "</button>")
      .join("") +
    '</div><textarea id="question" rows="3" dir="auto"></textarea><div class="row"><button id="readText" class="primary">' +
    T("بررسی صورت سؤال", "Review interpretation") +
    '</button><button id="current">' +
    T("حل مدل فعلی", "Solve current sketch") +
    '</button><button id="identifyLoad">' +
    T("بار مجهول روی اسکچ", "Unknown load on sketch") +
    '</button></div><div id="review"></div>';
  d.showModal();
  const q = $("question"),
    review = $("review");
  q.value = problemExamples[0];
  q.oninput = () => review.replaceChildren();
  d.querySelectorAll("[data-example]").forEach(
    (b) =>
      (b.onclick = () => {
        q.value = problemExamples[b.dataset.example];
        q.oninput();
      }),
  );
  $("identifyLoad").onclick = () => inversePanel(review);
  $("current").onclick = () => {
    try {
      review.innerHTML = answer(m);
    } catch (e) {
      review.textContent = e.message;
    }
  };
  $("readText").onclick = () => {
    try {
      const r = parseQuestion(q.value);
      review.innerHTML =
        '<div class="tint">' +
        T(
          "برداشت برنامه را قبل از حل بررسی کنید. بار قائم رو به پایین است. مقطع و جنس از مدل فعلی گرفته می‌شوند.",
          "Check the assumptions before solving. Loads act downward. Section and material come from the current model.",
        ) +
        '<p id="summary"></p><button id="accept" class="action">' +
        T("تأیید و حل", "Confirm and solve") +
        '</button></div><div id="solution"></div>';
      $("summary").textContent = r.description;
      $("accept").onclick = () => {
        $("solution").innerHTML =
          answer(
            r.data,
            r.inverse
              ? '<div class="eq">P = Rᴀ L / (L − x) = ' +
                  fmt(r.force) +
                  " × " +
                  fmt(r.L) +
                  " / " +
                  fmt(r.L - r.x) +
                  " = " +
                  fmt(r.P) +
                  " kN</div>"
              : "",
          ) +
          '<button id="showModel" class="primary">' +
          T("باز کردن شکل و نمودارها", "Open sketch and diagrams") +
          "</button>";
        $("showModel").onclick = () => {
          d.close();
          replace(r.data);
        };
        const teach = document.createElement("button");
        teach.textContent = T("حل تشریحی", "Worked solution");
        teach.onclick = () => window.teachSketch(r.data,r.description,r.inverse?r:null);
        $("solution").append(teach);
        $("solution").scrollIntoView({ block: "nearest" });
      };
    } catch (e) {
      review.textContent = e.message;
    }
  };
};
// Superposition for one unknown nodal force or moment on the current sketch.
function inverseLoad(input, nodeId, axis, measurement, target) {
  validate(input);
  if (!Number.isFinite(target)) throw Error(T("مقدار معلوم را وارد کنید.", "Enter the measured value."));
  const base = clone(input);
  base.nodes[nodeId][axis + 3] = 0;
  const [type, id, dir] = measurement.split(":");
  const read = (r) => (type === "N" ? r.members[+id].N : r.R[3 * +id + +dir]);
  const initial = read(solve(base));
  base.nodes[nodeId][axis + 3] = 1;
  const sensitivity = read(solve(base)) - initial;
  if (Math.abs(sensitivity) < 1e-8)
    throw Error(
      T(
        "این مقدار به بار انتخابی حساس نیست. واکنش یا عضو دیگری انتخاب کنید.",
        "This measurement is insensitive to the selected load. Choose another reaction or member.",
      ),
    );
  const value = (target - initial) / sensitivity;
  base.nodes[nodeId][axis + 3] = value;
  if (Math.abs(read(solve(base)) - target) > 1e-6 * (1 + Math.abs(target)))
    throw Error(T("کنترل نتیجه ناموفق بود.", "The inverse solution did not pass verification."));
  return { base, value, initial, sensitivity };
}
function inversePanel(review) {
  if (!ans) {
    review.textContent = T("ابتدا یک مدل پایدار رسم کنید.", "Create a stable model first.");
    return;
  }
  const directions = ["X", "Y", "M"];
  const loads = [],
    measurements = [];
  const opt = (key, label) => '<option value="' + key + '">' + label + "</option>";
  m.nodes.forEach((row, i) => {
    const blocked = [[], [0, 1], [1], [0, 1, 2], [0]][row[2]];
    directions.slice(0, m.kind === "truss" ? 2 : 3).forEach((label, k) => {
      const units = k === 2 ? "kN·m" : "kN";
      if (blocked.includes(k))
        measurements.push(opt("R:" + i + ":" + k, nameOf(i) + " / R" + label + " (" + units + ")"));
      else
        loads.push(
          opt(i + ":" + k, nameOf(i) + " / " + (k === 2 ? "M" : "F" + label) + " (" + units + ")"),
        );
    });
  });
  m.edges.forEach((e, i) => measurements.push(opt("N:" + i, memberName(e) + " / N (kN)")));
  if (!loads.length) {
    review.textContent = T("مدل درجه آزادی مناسب ندارد.", "No free load direction.");
    return;
  }
  review.innerHTML =
    "<p>" +
    T(
      "مؤلفه‌ی انتخابی با مجهول جایگزین می‌شود. سایر بارهای موجود ثابت می‌مانند. مقادیر علامت‌دار وارد کنید. نیروی محوری مثبت کشش است.",
      "The unknown replaces the selected component. All other loads stay fixed. Enter signed values. Positive axial force means tension.",
    ) +
    '</p><div class="fields"><label>' +
    T("بار مجهول", "Unknown load") +
    '<select dir="ltr" id="unknown">' +
    loads.join("") +
    "</select></label><label>" +
    T("واکنش یا نیروی محوری معلوم", "Known response") +
    '<select dir="ltr" id="measurement">' +
    measurements.join("") +
    "</select></label>" +
    field(T("مقدار معلوم", "Known value"), "given", 5) +
    '</div><button class="primary" id="identify">' +
    T("محاسبه‌ی مجهول", "Find unknown") +
    '</button><div id="identified"></div>';
  const region = $("identified");
  for (const id of ["unknown", "measurement", "given"]) $(id).oninput = () => region.replaceChildren();
  $("identify").onclick = () => {
    try {
      const [i, k] = $("unknown").value.split(":").map(Number),
        target = $("given").valueAsNumber;
      const r = inverseLoad(m, i, k, $("measurement").value, target);
      region.innerHTML =
        answer(
          r.base,
          "<p>" +
            T(
              "با برهم‌نهی، پاسخ بارهای ثابت را از مقدار معلوم کم می‌کنیم و بر پاسخ بار واحد تقسیم می‌کنیم.",
              "Subtract the response to fixed loads from the known value, then divide by the unit-load response.",
            ) +
            '</p><div class="eq">' +
            nameOf(i) +
            " / " +
            directions[k] +
            " = (" +
            fmt(target) +
            " − (" +
            fmt(r.initial) +
            ")) / (" +
            fmt(r.sensitivity) +
            ") = " +
            fmt(r.value) +
            (k === 2 ? " kN·m" : " kN") +
            "</div>",
        ) +
        '<button id="useLoad" class="action">' +
        T("اعمال بار به مدل", "Apply to sketch") +
        "</button>";
      $("useLoad").onclick = () => {
        $("problem").close();
        update(() => {
          m.nodes[i][k + 3] = r.value;
          view = "R";
          sel = ["n", i];
        });
      };
    } catch (err) {
      region.textContent = err.message;
    }
  };
}
let pending = null,
  animation = null;
function engine(payload) {
  if (!bridge)
    return Promise.reject(Error(T("نسخه‌ی نصب‌شده را اجرا کنید.", "Run the installed application.")));
  if (pending) return Promise.reject(Error(T("محاسبه در حال اجراست.", "Calculation in progress.")));
  return new Promise((resolve, reject) => {
    pending = { resolve, reject };
    bridge.postMessage(payload);
  });
}
bridge?.addEventListener("message", (e) => {
  if (!pending) return;
  const request = pending;
  pending = null;
  const errors = {
    offline: T("حل‌گر محلی در دسترس نیست. میزبان محلی را اجرا کنید؛ تحلیل استاتیکی دوبعدی همچنان در مرورگر قابل اجراست.", "Local solver unavailable. Start the local host; planar static analysis still works in the browser."),
    busy: T("حل‌گر مشغول است؛ دوباره تلاش کنید.", "Solver is busy; try again."),
    geometry: T("مختصات، اعضای تکراری، مقطع و قیود را بررسی کنید.", "Check coordinates, duplicate members, section and restraints."),
    mechanism: T("مدل ناپایدار است. مهارها و اتصال اعضا را بررسی کنید.", "Unstable model. Check restraints and connectivity."),
    abaqus: T("مدل برای خروجی Abaqus مناسب نیست.", "The model is not suitable for this Abaqus export."),
    dxf: T("فایل DXF یا واحد آن را بررسی کنید.", "Check the DXF file or drawing units."),
    shell: T("مشخصات پوسته، شبکه و قیود را بررسی کنید؛ حل به تعادل نرسید.", "Check shell geometry, material, mesh and restraints; equilibrium could not be resolved."),
    plate: T("مشخصات صفحه، شبکه و قیود را بررسی کنید؛ حل به تعادل نرسید.", "Check plate properties, mesh and restraints; equilibrium could not be resolved."),
    nonlinear: T("مسیر پایدار همگرا نشد. بار و قیود را بررسی کنید یا گام‌های بار را افزایش دهید.", "Stable path did not converge. Check loads and restraints or use more load increments."),
    compression: T("کمانش مثبت پیدا نشد. بار فشاری و جهت آن را بررسی کنید.", "No positive mode. Check compressive loading and direction."),
    mesh: T("تعداد تقسیمات را کاهش دهید. حداکثر ۴۰۰ گره پس از تقسیم مجاز است.", "Reduce subdivisions to stay within 400 refined nodes."),
    key:T("کلید شخصی OPENAI_API_KEY در ویندوز تنظیم نشده یا معتبر نیست. از تشخیص آفلاین استفاده کنید.","Set a valid OPENAI_API_KEY in Windows or use offline mode."),
    network:T("پاسخ سرویس تصویر دریافت نشد. اتصال، مدل و اعتبار API را بررسی کنید.","Vision unavailable. Check connectivity, model and API billing."),
    image:T("تصویر ناقص است. فقط یک شکل را برش دهید.","Incomplete image. Crop to a single diagram."),
    ocr:T("بسته OCR زبان انگلیسی ویندوز در دسترس نیست.","Windows English OCR is unavailable."),
    fixed: T("درجه آزادی انتخاب‌شده مقید است.", "The selected direction is restrained."),
    parameters: T(
      "پارامترهای بار، زمان و میرایی را بررسی کنید.",
      "Check force, time and damping settings.",
    ),
    steps: T(
      "برای دقت کافی زمان کوتاه‌تری انتخاب کنید.",
      "Reduce duration to keep adequate time resolution.",
    ),
    analysis: T("درخواست تحلیل معتبر نیست.", "Invalid analysis request."),
    invalid: T(
      "پایداری، قیود، جرم و میرایی را بررسی کنید. در تشدید از میرایی مثبت استفاده کنید.",
      "Check stability, restraints, mass and damping. Use positive damping at resonance.",
    ),
  };
  if (e.data.error) request.reject(Object.assign(Error((errors[e.data.error] || errors.invalid)+(["dxf","abaqus","analysis"].includes(e.data.error)&&typeof e.data.detail==="string"?" "+e.data.detail:"")),{code:e.data.error}));
  else request.resolve(e.data);
});
function modeShape(data) {
  const out=$("dynamicResult");
  out.innerHTML=`<div class="modeToolbar">
    <button id="modePrevious" aria-label="${T("مود قبلی","Previous mode")}">‹</button>
    <label>${T("مود","Mode")} <select id="modeNumber">${data.hz.map((f,i)=>'<option value="'+i+'">'+T("مود ","Mode ")+(i+1)+" · "+fmt(f)+" Hz</option>").join("")}</select></label>
    <button id="modeNext" aria-label="${T("مود بعدی","Next mode")}">›</button>
    <button id="pause" aria-pressed="false"></button>
    <label>${T("دامنه نمایشی","Visual amplitude")} <input id="modeAmplitude" type="range" min="0" max="200" value="100" step="5"><output id="modeAmplitudeValue">100%</output></label>
    <label>${T("سرعت نمایش","Playback speed")} <select id="modeSpeed"><option value=".25">0.25 Hz</option><option value=".5" selected>0.5 Hz</option><option value="1">1 Hz</option><option value="2">2 Hz</option></select></label>
    <label><input id="modeReference" type="checkbox" checked> ${T("شکل اولیه","Reference shape")}</label>
    <span id="modeFrequency" dir="ltr"></span></div>
    <p class="sub">${T("دامنه و سرعت فقط برای نمایش نرمال شده‌اند، نه جابه‌جایی یا فرکانس واقعی حرکت.","Shape amplitude and playback speed are normalized for visualization; neither is physical response amplitude or playback frequency.")}</p>
    <svg id="motion" viewBox="0 0 800 285" role="img" aria-label="${T("شکل مود","Mode shape")}"><g id="modeOriginal"></g><g id="modeDeformed"></g></svg>
    <div id="modeTable">${table([T("مود","Mode"),"f (Hz)","ω (rad/s)","T (s)"],data.hz.map((f,i)=>[i+1,f,2*Math.PI*f,1/f]))}</div>`;
  const xs=m.nodes.map(r=>r[0]),ys=m.nodes.map(r=>r[1]);
  const dx=Math.max(...xs)-Math.min(...xs),dy=Math.max(...ys)-Math.min(...ys);
  const zoom=Math.min(650/(dx||1),170/(dy||.01)),cx=Math.min(...xs)+dx/2,cy=Math.min(...ys)+dy/2;
  let paused=document.documentElement.dataset.motion==="off",curves=[],factor=1,paths=[],phase=0,last=null,lastDraw=0;
  function prepare(){
    const n=+$("modeNumber").value,u=data.shapes[n];
    curves=m.edges.map(([i,j])=>{
      const [x,y]=m.nodes[i],vx=m.nodes[j][0]-x,vy=m.nodes[j][1]-y,L=Math.hypot(vx,vy),c=vx/L,s=vy/L;
      const drift=((u[j][1]-u[i][1])*c-(u[j][0]-u[i][0])*s)/L;
      return Array.from({length:31},(_,index)=>{
        const t=index/30,bend=m.kind==="truss"?0:L*((u[i][2]-drift)*t*(1-t)**2+(u[j][2]-drift)*t*t*(t-1));
        return [400+zoom*(x+t*vx-cx),140-zoom*(y+t*vy-cy),
          (1-t)*u[i][0]+t*u[j][0]-s*bend,-((1-t)*u[i][1]+t*u[j][1]+c*bend)];
      });
    });
    factor=36/(Math.max(...curves.flat().map(p=>Math.hypot(p[2],p[3])))||1);
    $("modeOriginal").innerHTML=curves.map(row=>poly(row.map(([x,y])=>[x,y]),"#a1aeb1","none",2)).join("");
    $("modeDeformed").innerHTML=curves.map(row=>poly(row.map(([x,y])=>[x,y]),"var(--curve, #10695e)","none",4)).join("");
    paths=[...$("modeDeformed").querySelectorAll("polyline")];
    $("modePrevious").disabled=n===0;$("modeNext").disabled=n===data.hz.length-1;
    $("modeFrequency").textContent=fmt(data.hz[n])+" Hz";
    $("modeTable").querySelectorAll("tbody tr").forEach((row,i)=>row.classList.toggle("modeSelected",i===n));
    phase=0;last=null;drawMotion(1);
  }
  function drawMotion(t){
    const scale=factor*t*(+$("modeAmplitude").value/100);
    paths.forEach((path,i)=>path.setAttribute("points",curves[i].map(([x,y,u,v])=>(x+scale*u).toFixed(3)+","+(y+scale*v).toFixed(3)).join(" ")));
  }
  function updatePlay(){
    $("pause").textContent=paused?T("پخش","Play"):T("توقف","Pause");
    $("pause").setAttribute("aria-pressed",String(!paused));
  }
  $("modeNumber").onchange=prepare;
  $("modePrevious").onclick=()=>{$("modeNumber").value=String(+$("modeNumber").value-1);prepare();};
  $("modeNext").onclick=()=>{$("modeNumber").value=String(+$("modeNumber").value+1);prepare();};
  $("modeTable").querySelectorAll("tbody tr").forEach((row,i)=>{
    row.tabIndex=0;row.setAttribute("role","button");row.onclick=()=>{$("modeNumber").value=String(i);prepare();};
    row.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();row.click();}};
  });
  $("modeAmplitude").oninput=()=>{$("modeAmplitudeValue").textContent=$("modeAmplitude").value+"%";drawMotion(paused?1:Math.cos(phase));};
  $("modeReference").onchange=()=>$("modeOriginal").style.display=$("modeReference").checked?"":"none";
  $("pause").onclick=()=>{paused=!paused;last=null;updatePlay();if(paused)drawMotion(1);};
  prepare();updatePlay();
  function frame(now){
    if(!$("dynamics").open||!$("motion")?.isConnected)return;
    if(!paused){
      if(last!==null)phase+=Math.min(.1,(now-last)/1000)*2*Math.PI*(+$("modeSpeed").value);
      last=now;if(now-lastDraw>=30){lastDraw=now;drawMotion(Math.cos(phase));}
    }
    animation=requestAnimationFrame(frame);
  }
  animation=requestAnimationFrame(frame);
}
function showHistory(data) {
  const sweep = !!data.phase,
    labels = sweep
      ? [
          ["y", T("دامنه", "Amplitude"), "mm"],
          ["phase", T("فاز", "Phase"), "°"],
        ]
      : [
          ["y", T("جابه‌جایی", "Displacement"), "mm"],
          ["v", T("سرعت", "Velocity"), "m/s"],
          ["a", T("شتاب", "Acceleration"), "m/s²"],
        ];
  const unit = sweep ? "Hz" : "s";
  $("dynamicResult").innerHTML =
    '<div class="row"><select id="series">' +
    labels.map(([k, t, u], i) => '<option value="' + i + '">' + t + " (" + u + ")</option>").join("") +
    '</select><b dir="ltr" id="peak"></b></div><svg viewBox="0 0 820 275" id="trace"></svg><input id="probe" type="range" min="0" max="' +
    (data.x.length - 1) +
    '" style="width:100%;accent-color:var(--curve, #126158)"><div class="eq" id="sample"></div><button id="csv">CSV ↓</button>';
  $("series").onchange = () => {
    const [key, , units] = labels[+$("series").value],
      Y = data[key],
      X = data.x;
    const hi = Math.max(0, ...Y),
      lo = Math.min(0, ...Y),
      range = hi - lo || 1;
    const pts = X.map((x, i) => [95 + (690 * x) / X[X.length - 1], 225 - (190 * (Y[i] - lo)) / range]);
    const top = Y.reduce((best, y, i) => (Math.abs(y) > Math.abs(Y[best]) ? i : best), 0);
    $("peak").textContent =
      "max |y| = " + fmt(Math.abs(Y[top])) + " " + units + "  @  " + fmt(X[top]) + " " + unit;
    let markup = "";
    for (let i = 0; i <= 4; i++) {
      const y = 225 - i * 47.5,
        x = 95 + i * 172.5;
      markup +=
        line(95, y, 785, y, "var(--grid-axis, #d6dfdf)", 1) +
        txt(85, y + 5, fmt(lo + (range * i) / 4), "end") +
        txt(x, 253, fmt((i * X[X.length - 1]) / 4));
    }
    $("trace").innerHTML = markup + poly(pts, "var(--curve, #117267)", "none", 2) + '<g id="marker"></g>';
    $("probe").value = top;
    $("probe").oninput = () => {
      const i = +$("probe").value,
        [x, y] = pts[i];
      $("marker").innerHTML =
        line(x, 24, x, 228, "var(--marker, #c69442)", 1) + '<circle cx="' + x + '" cy="' + y + '" fill="var(--marker, #c69442)" r="5"/>';
      $("sample").textContent = fmt(X[i]) + " " + unit + "     →     " + fmt(Y[i]) + " " + units;
    };
    $("probe").oninput();
    $("csv").onclick = () => {
      const link = document.createElement("a");
      link.href = URL.createObjectURL(
        new Blob([[unit + "," + units, ...X.map((x, i) => x + "," + Y[i])].join("\n")], {
          type: "text/csv",
        }),
      );
      link.download = "MechFEM-" + key + ".csv";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 4000);
    };
  };
  $("series").onchange();
}
let density = 7850;
$("vibrate").onclick = () => {
  const d = $("dynamics");
  if (!ans) {
    fail(
      T("ابتدا اتصالات و تکیه‌گاه‌های سازه را کامل کنید.", "Complete the structure and supports first."),
    );
    $("notice").scrollIntoView();
    return;
  }
  const options = m.nodes
    .flatMap((r, i) =>
      [0, 1]
        .filter((j) => ![1, 3, j ? 2 : 4].includes(r[2]))
        .map((j) => '<option value="' + i + "," + j + '">' + nameOf(i) + " / " + "XY"[j] + "</option>"),
    )
    .join("");
  d.innerHTML =
    closeButton +
    "<h2>" +
    T("ارتعاشات و دینامیک", "Vibration and dynamics") +
    "</h2>" +
    '<div class="fields"><label>' +
    T("نوع تحلیل", "Analysis") +
    '<select id="analysis"><option value="modal">' +
    T("مودال", "Normal modes") +
    '</option><option value="sweep">' +
    T("پاسخ فرکانسی", "Frequency response") +
    '</option><option value="transient">' +
    T("پاسخ زمانی", "Transient response") +
    "</option></select></label>" +
    field(T("چگالی", "Density") + " (kg/m³)", "rho", density) +
    "</div>" +
    '<div class="fields" id="excitation"><label>' +
    T("اعمال نیرو", "Excitation") +
    '<select id="source">' +
    options +
    "</select></label><label>" +
    T("اندازه‌گیری", "Response") +
    '<select id="target">' +
    options +
    "</select></label>" +
    field(T("دامنه نیرو", "Force") + " (kN)", "amplitude", 1) +
    field(T("میرایی مود اول", "Mode 1 damping") + " (%)", "damping", 2) +
    field("f (Hz)", "frequency", 10) +
    field(T("مدت", "Duration") + " (s)", "duration", 1) +
    "</div>" +
    '<p id="aboutAnalysis" class="sub"></p><button id="calculate" class="primary">' +
    T("محاسبه", "Calculate") +
    '</button><section id="dynamicResult" class="reading" hidden></section>';
  const preferred =
    Array.from($("source").options).find(
      (o) => o.value.endsWith(",1") && m.nodes[+o.value.split(",")[0]][4],
    ) || Array.from($("source").options).find((o) => o.value.endsWith(",1"));
  if (preferred) $("source").value = $("target").value = preferred.value;
  const clear = () => {
    cancelAnimationFrame(animation);animation=null;
    $("dynamicResult").hidden = true;
  };
  const settings = () => {
    clear();
    const a = $("analysis").value;
    $("excitation").hidden = a === "modal";
    $("duration").parentElement.hidden = a !== "transient";
    $("frequency").parentElement.firstChild.textContent =
      a === "sweep" ? T("تا فرکانس", "Upper limit") + " (Hz)" : "f (Hz)";
    $("frequency").value = a === "sweep" ? 100 : 5;
    $("aboutAnalysis").textContent =
      a === "modal"
        ? T(
            "حداکثر ۱۲ مود اول بدون میرایی. تیر با المان قاب و حرکت محوری مدل می‌شود. بارهای استاتیک در تحلیل ارتعاش وارد نمی‌شوند.",
            "First 12 undamped modes at most. Beams include axial motion. Static loads are excluded.",
          )
        : T(
            "نیروی مستقل سینوسی روی گره انتخابی، میرایی متناسب با جرم. بارهای استاتیک وارد نمی‌شوند. ",
            "Independent sinusoidal force at the chosen node, mass-proportional damping. Static loads excluded. ",
          ) +
          (a === "sweep"
            ? T("بازه از صفر تا فرکانس انتخابی.", "Sweep starts at 0 Hz.")
            : T(
                "روش نیومارک با شرایط اولیه صفر. برای مودهای بالا همگرایی زمانی را کنترل کنید.",
                "Newmark integration from rest. Check time resolution for high modes.",
              ));
    $("calculate").disabled = a !== "modal" && !options;
  };
  $("analysis").onchange = settings;
  d.oninput = (e) => {
    if (!["series", "modeNumber", "probe", "modeAmplitude", "modeSpeed", "modeReference"].includes(e.target.id)) clear();
  };
  d.onclose = clear;
  settings();
  d.showModal();
  $("calculate").onclick = async () => {
    clear();
    density = +$("rho").value;
    const payload = { model: m, action: $("analysis").value, rho: density };
    for (const id of ["amplitude", "duration", "frequency", "damping"]) payload[id] = +$(id).value;
    for (const id of ["source", "target"]) payload[id] = $(id).value.split(",").map(Number);
    const output = $("dynamicResult");
    output.hidden = false;
    output.textContent = T("در حال محاسبه…", "Calculating…");
    const controls = [...d.querySelectorAll("select,input,#calculate")];
    controls.forEach((el) => (el.disabled = true));
    try {
      const data = await engine(payload);
      if (!d.open || output !== $("dynamicResult")) return;
      if (data.hz) modeShape(data);
      else showHistory(data);
      const report=document.createElement("button");
      report.textContent=T("گزارش تحلیل","Analysis report");
      report.id="dynReport";
      report.onclick=()=>engineeringReport(payload.action,{payload,data});
      output.prepend(report);
    } catch (err) {
      output.textContent = err.message;
    } finally {
      controls.forEach((el) => (el.disabled = false));
    }
  };
};
if (checking && bridge) {
  (async () => {
    for (const text of problemExamples) solve(parseQuestion(text).data);
    const inverse = inverseLoad(m, 1, 1, "R:0:1", 8);
    if (Math.abs(inverse.value + 16) > 1e-6) throw Error("inverse");
    const payload = {
      model: m,
      rho: 7850,
      source: [1, 1],
      target: [1, 1],
      amplitude: 1,
      damping: 2,
      duration: 0.5,
      frequency: 10,
    };
    for (const action of ["modal", "sweep", "transient"]) {
      const data = await engine({ ...payload, action });
      if (!(data.hz?.length || data.y?.length)) throw Error(action);
    }
    const column = await engine({action:"buckle", model:columnExample(), axial:[-100], divisions:16});
    if (Math.abs(column.factors[0] - 175.46) > .001) throw Error("buckling");
    const space = await engine({action:"space", model:spaceExample("truss3")});
    if (Math.abs(space.u[3][2] + 2.3077311e-5) > 1e-11) throw Error("space");
    const vibration3 = await engine({action:"space_modal", model:spaceExample("truss3"), rho:7850, count:6});
    if (vibration3.hz.length !== 3 || !(vibration3.hz[0] > 0) || vibration3.shapes[0][0].some(Boolean)) throw Error("space_modal");
    // Confirm the packaged Python worker carries the shared analytical catalogue.
    const verification = await engine({action:"verification",case:"cantilever-tip"});
    if (verification.case !== "cantilever-tip" || verification.rows.length !== 4 ||
        verification.rows.slice(0,3).some(r=>r.status!=="pass") ||
        verification.rows[3].status!=="unsupported") throw Error("verification");
    // Exercise the real WebView2 PDF export without opening a Save dialog.
    replace(examples[7][1]);
    await engineeringReport("plane");
    if (!document.querySelector("#previewReport img")) throw Error("report");
    window.nativePdfResult = undefined;
    $("toPdf").click();
    const deadline = Date.now() + 20000;
    while (window.nativePdfResult === undefined && Date.now() < deadline)
      await new Promise(resolve => setTimeout(resolve, 100));
    if (window.nativePdfResult !== true) throw Error("pdf");
    bridge.postMessage("verified");
  })().catch(() => bridge.postMessage("failed"));
}
