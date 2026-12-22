"use strict";
(() => {
  const title = T("مقاومت مصالح", "Strength of Materials"),
    lab = panel("strengthLab", title);
  $("buckle").insertAdjacentHTML("beforebegin", '<button id="strength">' + title + "</button>");
  const modes = {
    stress: [
      T("دایره‌ی مور", "Mohr circle"),
      "x y t E nu",
      T(
        "تنش‌های صفحه‌ای را وارد کنید. زاویه‌ی مثبت، چرخش پادساعت‌گرد محورهاست. نقطه‌ی طلایی تنش روی صفحه‌ی جدید است.",
        "Enter plane stresses. Rotate the axes counterclockwise for positive angles. Gold marks the transformed x face.",
      ),
      "C = (σx + σy)/2   ·   R = hypot((σx − σy)/2, τxy)",
      "εx = (σx − νσy)/E   ·   γxy = 2(1 + ν)τxy/E",
    ],
    strain: [
      T("کرنش و قانون هوک", "Strain & Hooke"),
      "ex ey gxy E nu",
      T(
        "کرنش برشی مهندسی و کرنش‌های نرمال را بر حسب میکروکرنش وارد کنید. فرض تنش صفحه‌ای و ماده‌ی همسانگرد است.",
        "Use engineering shear strain and normal strains in microstrain. Isotropic plane stress is assumed.",
      ),
      "σx = E(εx + νεy)/(1 − ν²)   ·   τxy = Eγxy/[2(1 + ν)]",
    ],
    shaft: [
      T("پیچش و بار مرکب", "Shaft & combined loads"),
      "D d T L G N M",
      T(
        "شفت دایره‌ای یکنواخت است. برای شفت توپر قطر داخلی را صفر بگذارید. ارزیابی تسلیم برای تار بالایی است. تنش تار مقابل هم محاسبه می‌شود.",
        "Uniform circular shaft. Set inner diameter to zero for a solid shaft. Yield ratios refer to the upper surface. Check the opposite face too.",
      ),
      "J = π(D⁴ − d⁴)/32   ·   φ = TL/(GJ)",
      "τ = TD/(2J)   ·   σx = N/A − MD/J",
    ],
    thermal: [
      T("محوری و حرارتی", "Axial & thermal"),
      "N A L E alpha dt lock",
      T(
        "درصد مهار فقط روی انبساط حرارتی اعمال می‌شود. صفر یعنی انبساط آزاد و صد یعنی مهار کامل حرارتی. نیروی محوری مستقل است.",
        "Restraint applies to thermal expansion only. Use 0% for free expansion or 100% for full thermal restraint. Axial preload is independent.",
      ),
      "σT = −kEαΔT   ·   k = restraint / 100",
      "σx = N/A + σT   ·   ΔL = L[N/(EA) + (1 − k)αΔT]",
    ],
    beam: [
      T("خمش و برش", "Bending & shear"),
      "b h N V M z",
      T(
        "مقطع مستطیلی توپر است. ارتفاع نسبی از مرکز بین ۱۰۰− و ۱۰۰+ است. برش مثبت نمودار روی وجه مثبت عضو رو به پایین است. ورود از اسکچ فقط نیروها را می‌خواند. ابعاد را بررسی کنید.",
        "Solid rectangle. Height ranges from −100% at bottom to +100% at top. Positive diagram shear acts downward on the positive face. Import reads forces only. Check dimensions.",
      ),
      "σx = N/A − My/I   ·   I = bh³/12",
      "τxy = −3V/(2A) [1 − (2y/h)²]",
    ],
    vessel: [
      T("مخزن جدارنازک", "Pressure vessel"),
      "pressure R wall L E nu",
      T(
        "استوانه‌ی دوسربسته با فشار داخلی نسبی، دور از انتها. شعاع میانگین حداقل ده برابر ضخامت باشد. تنش شعاعی نادیده گرفته می‌شود.",
        "Closed cylinder under gauge pressure away from ends. Mean radius must be at least ten wall thicknesses. Radial stress is neglected.",
      ),
      "σx = pR/t   ·   σy = pR/(2t)",
      "ΔR = R(σx − νσy)/E   ·   ΔL = L(σy − νσx)/E",
    ],
    section: [
      T("طراحی مقطع", "Section designer"),
      "",
      T(
        "مبدأ در گوشه‌ی پایین چپ مستطیل محیطی است. ممان‌ها حول محورهای مرکزی هستند. انتقال به اسکچ، خواص مشترک همه‌ی اعضا را تغییر می‌دهد.",
        "Origin at bottom left of the bounding box. Moments refer to centroidal axes. Apply changes the shared properties of all sketch members.",
      ),
      "A = ΣAi   ·   ȳ = ΣAi yi / A",
      "Ix = Σ(Ixi + Ai Δyi²)   ·   S = Ix/c",
    ],
  };
  const shapes = {
    rect: [T("مستطیل", "Rectangle"), "b h"],
    round: [T("دایره و لوله", "Circle / tube"), "D d"],
    box: [T("قوطی", "Box"), "b h tw tf"],
    i: [T("تیرآهن I", "I section"), "b h tw tf"],
    tee: [T("سپری T", "T section"), "b h tw tf"],
  };
  const fields = {
    x: ["σx", "MPa", 80],
    y: ["σy", "MPa", 20],
    t: ["τxy", "MPa", 40],
    angle: [T("زاویه", "Angle"), "°", 20],
    S: [T("حد تسلیم", "Yield strength"), "MPa", 250],
    E: ["E", "GPa", 200],
    nu: ["ν", "", 0.3],
    G: ["G", "GPa", 77],
    D: [T("قطر بیرونی", "Outer D"), "mm", 60],
    d: [T("قطر داخلی", "Inner d"), "mm", 0],
    T: [T("گشتاور پیچشی", "Torque"), "kN·m", 1],
    N: [T("نیروی محوری", "Axial N"), "kN", 0],
    M: [T("لنگر خمشی", "Moment M"), "kN·m", 0],
    V: [T("برش", "Shear V"), "kN", 25],
    L: [T("طول", "Length"), "m", 2],
    b: [T("عرض", "Width"), "mm", 100],
    h: [T("ارتفاع", "Height"), "mm", 200],
    tw: [T("ضخامت قائم", "Web thickness"), "mm", 8],
    tf: [T("ضخامت بال", "Flange thickness"), "mm", 12],
    z: [T("ارتفاع نسبی", "Height ratio"), "%", 50],
    A: [T("مساحت", "Area"), "mm²", 1000],
    alpha: ["α", "µ/K", 12],
    dt: ["ΔT", "°C", 40],
    lock: [T("مهار حرارتی", "Restraint"), "%", 100],
    ex: ["εx", "µε", 370],
    ey: ["εy", "µε", -20],
    gxy: ["γxy", "µε", 520],
    pressure: [T("فشار", "Pressure"), "MPa", 2],
    R: [T("شعاع", "Radius"), "mm", 400],
    wall: [T("ضخامت", "Thickness"), "mm", 8],
  };
  const units = {
    sx: "σx / MPa",
    sy: "σy / MPa",
    shear: "τxy / MPa",
    ex: "εx / µε",
    ey: "εy / µε",
    gxy: "γxy / µε",
    c: "C / MPa",
    r: "τmax (2D) / MPa",
    p: "σ₁ (2D) / MPa",
    q: "σ₂ (2D) / MPa",
    principal: "θ₁ / °",
    xp: "σx′ / MPa",
    yp: "σy′ / MPa",
    tp: "τx′y′ / MPa",
    absolute: "τmax (3D) / MPa",
    vm: "Von Mises / MPa",
    tr: "Tresca / MPa",
    nVM: "n · Von Mises",
    nT: "n · Tresca",
    area: "A / mm²",
    Ix: "Ix / mm⁴",
    Iy: "Iy / mm⁴",
    cx: "x̄ / mm",
    cy: "ȳ / mm",
    top: "S top / mm³",
    bottom: "S bottom / mm³",
    rx: "rx / mm",
    ry: "ry / mm",
    polar: "Ix + Iy / mm⁴",
    J: "J / mm⁴",
    tau: "τ surface / MPa",
    twist: "φ / rad",
    degrees: "φ / °",
    opposite: "σ bottom / MPa",
    lowerVM: "σVM bottom / MPa",
    lowerTr: "σTr bottom / MPa",
    mech: "σ axial / MPa",
    free: "ΔL free / mm",
    restraint: "σ thermal / MPa",
    reaction: "F thermal / kN",
    delta: "ΔL / mm",
    upper: "σ top / MPa",
    lower: "σ bottom / MPa",
    peak: "τ diagram (y=0) / MPa",
    zmm: "y / mm",
    changeR: "ΔR / mm",
  };
  const options = (o) =>
    Object.entries(o)
      .map(([k, v]) => '<option value="' + k + '">' + v[0] + "</option>")
      .join("");
  let mode = "stress",
    shape = "rect",
    current,
    imported = "";
  const drafts = {};
  lab.innerHTML =
    closeButton +
    "<h2>" +
    title +
    '</h2><div id="sTabs">' +
    Object.entries(modes)
      .map(([k, v]) => '<button data-case="' + k + '">' + v[0] + "</button>")
      .join("") +
    '</div><section id="sLayout"><div><p id="sHint"></p><div id="sSetup"></div><div id="sFields"></div><div class="row"><button id="sReset">' +
    T("مثال آماده", "Reset example") +
    '</button><button id="sApply">' +
    T("اعمال روی اسکچ", "Apply to sketch") +
    '</button></div><p id="sError" role="alert"></p></div><div><div id="sCards"></div><svg id="sPlot" viewBox="0 0 520 236"></svg><div id="sRange"><input aria-label="θ" type="range" min="-90" max="90" step="0.5" id="sSlider"><output id="sDegree" dir="ltr"></output></div><div dir="ltr" id="sRot"></div><div id="sMethod"></div><div class="row"><button class="action" id="sReport">' +
    T("گزارش مهندسی", "Engineering report") +
    '</button><span id="sStatus"></span></div><div id="sTable"></div></div></section>';
  const show = (x) => (x === null ? "—" : x === Infinity ? "∞" : String(+x.toPrecision(7)));
  const table = (rows) =>
    '<table dir="ltr">' +
    rows.map(([k, v]) => "<tr><td>" + k + "</td><td><b>" + show(v) + "</b></td></tr>").join("") +
    "</table>";
  function chart(f, o) {
    const line = (a, b, c, d, color = "#8097a6", w = 1) =>
      '<line x1="' +
      a +
      '" y1="' +
      b +
      '" x2="' +
      c +
      '" y2="' +
      d +
      '" stroke="' +
      color +
      '" stroke-width="' +
      w +
      '"/>';
    const label = (x, y, s) => '<text x="' + x + '" y="' + y + '" text-anchor="middle">' + s + "</text>";
    const dot = (x, y, c) => '<circle cx="' + x + '" cy="' + y + '" r="5" fill="' + c + '"/>';
    if (mode === "section") {
      const { b, h, D, d, tw, tf } = f,
        W = D || b,
        H = D || h,
        k = Math.min(340 / W, 190 / H),
        X = 260 - (W * k) / 2,
        Y = 118 - (H * k) / 2;
      const box = (x, y, w, h) => "M" + x + " " + y + "h" + w + "v" + h + "h-" + w + "Z";
      let path = box(0, 0, b, h);
      if (shape === "box") path += box(tw, tf, b - 2 * tw, h - 2 * tf);
      if (shape === "i" || shape === "tee")
        path =
          box(0, 0, b, tf) +
          box((b - tw) / 2, tf, tw, h - tf * (shape === "i" ? 2 : 1)) +
          (shape === "i" ? box(0, h - tf, b, tf) : "");
      const ring = (r) =>
        "M" + -r + " 0a" + r + " " + r + " 0 1 0 " + 2 * r + " 0a" + r + " " + r + " 0 1 0 " + -2 * r + " 0";
      const yy = Y + (H - o.cy) * k;
      return (
        '<path fill="#21968c" fill-opacity=".45" fill-rule="evenodd" stroke="#14887f" vector-effect="non-scaling-stroke" transform="' +
        (D ? "translate(260 118)" : "translate(" + X + " " + Y + ")") +
        " scale(" +
        k +
        ')" d="' +
        (D ? ring(D / 2) + (d ? ring(d / 2) : "") : path) +
        '"/>' +
        line(40, yy, 480, yy) +
        line(260, 10, 260, 226) +
        dot(260, yy, "#e79a27") +
        label(466, yy - 6, "x") +
        label(274, 18, "y") +
        label(90, 224, show(W) + " × " + show(H) + " mm")
      );
    }
    const k = 92 / (o.r || 1),
      X = (s) => 260 + (s - o.c) * k,
      Y = (t) => 113 - t * k;
    return (
      line(26, 113, 492, 113) +
      line(260, 8, 260, 213, "#92a6b455") +
      (Math.abs(o.c) * k < 218 ? line(X(0), 8, X(0), 213) : "") +
      label(465, 104, "σ (MPa)") +
      label(222, 19, "τ (MPa)") +
      '<circle cx="260" cy="113" r="' +
      o.r * k +
      '" fill="#199783" fill-opacity=".07" stroke="#189687" stroke-width="2.5"/>' +
      line(X(o.sx), Y(o.shear), X(o.sy), Y(-o.shear), "#4198ce", 2) +
      dot(X(o.sx), Y(o.shear), "#4198ce") +
      line(260, 113, X(o.xp), Y(o.tp), "#da9927", 3) +
      dot(X(o.xp), Y(o.tp), "#da9927") +
      label(92, 139, "σ₂ = " + show(o.q)) +
      label(425, 139, "σ₁ = " + show(o.p)) +
      label(260, 230, "C = " + show(o.c) + " MPa")
    );
  }

  function render() {
    const sec = mode === "section",
      keys = (sec ? shapes[shape][1] : modes[mode][1] + " S angle").split(" ");
    current = null;
    imported = "";
    for (const b of $("sTabs").children) b.setAttribute("aria-pressed", b.dataset.case === mode);
    $("sHint").textContent = modes[mode][2];
    $("sRange").hidden = sec;
    $("sApply").hidden = !sec;
    $("sSetup").innerHTML = sec
      ? '<select aria-label="Section" id="sShape">' + options(shapes) + "</select>"
      : mode === "beam" && ans
        ? '<div class="row"><select id="sMember" aria-label="Member">' +
          m.edges.map((e, i) => '<option value="' + i + '">' + memberName(e) + "</option>").join("") +
          '</select><label>x/L % <input id="sStation" required step="any" type="number" value="50" min="0" max="100"></label><button id="sRead">' +
          T("از اسکچ", "From sketch") +
          "</button></div>"
        : "";
    if (sec) {
      $("sShape").value = shape;
      $("sShape").onchange = (e) => {
        shape = e.target.value;
        render();
      };
    }
    if ($("sRead")) {
      if (sel?.[0] === "e") $("sMember").value = sel[1];
      $("sRead").onclick = () => {
        const pos = $("sStation").valueAsNumber;
        if (!Number.isFinite(pos) || pos < 0 || pos > 100) {
          $("sStation").reportValidity();
          return;
        }
        const i = +$("sMember").value,
          r = ans.members[i],
          a = r.at((pos * r.L) / 100);
        for (const key of ["N", "M", "V"]) $("s_" + key).value = a[key];
        imported = memberName(m.edges[i]) + " · x/L = " + pos + "%";
        refreshLab();
      };
    }
    $("sFields").innerHTML = keys
      .map((k) => {
        const [name, unit, val] = fields[k],
          v = drafts[mode]?.[k] ?? (mode === "beam" && k === "M" ? 15 : val);
        return (
          "<label>" +
          name +
          ' <small dir="ltr">' +
          unit +
          '</small><input type="number" step="any" required dir="ltr" id="s_' +
          k +
          '" value="' +
          v +
          '"></label>'
        );
      })
      .join("");
    refreshLab();
  }
  function refreshLab() {
    const sec = mode === "section",
      f = {};
    for (const el of $("sFields").querySelectorAll("input")) f[el.id.slice(2)] = el.valueAsNumber;
    if (sec) f.shape = shape;
    else {
      $("sSlider").value = Math.abs(f.angle) <= 90 ? f.angle : (((f.angle % 180) + 270) % 180) - 90;
      $("sDegree").textContent = "θ = " + f.angle + "°";
    }
    let o;
    try {
      o = Strength.solve(mode, f);
      if (sec && (o.area <= 0 || o.Ix <= 0 || o.Iy <= 0)) throw Error("range");
      if (Object.entries(o).some(([k, x]) => x !== null && !Number.isFinite(x) && !["nVM", "nT"].includes(k)))
        throw Error("range");
      $("sError").textContent = "";
    } catch (e) {
      current = null;
      $("sError").textContent =
        {
          diameter: T(
            "قطر داخلی باید از قطر بیرونی کوچک‌تر باشد.",
            "Inner diameter must be smaller than outer diameter.",
          ),
          wall: T("ضخامت‌ها با ابعاد مقطع سازگار نیستند.", "Thicknesses must fit inside the section."),
          thin: T("نسبت شعاع به ضخامت کمتر از ۱۰ است.", "Radius / thickness must be at least 10."),
        }[e.message] ||
        T(
          "مقادیر را بررسی کنید. ابعاد و مدول‌ها مثبت، مهار بین صفر و صد و نسبت پواسون بین ۱− و ۰٫۵ باشد.",
          "Check all fields. Use positive dimensions and moduli, 0–100% restraint, −1 < ν < 0.5 and −100 ≤ height ≤ 100.",
        );
      for (const id of ["sCards", "sPlot", "sMethod", "sTable", "sStatus", "sRot"]) $(id).replaceChildren();
      $("sReport").disabled = $("sApply").disabled = true;
      return;
    }
    drafts[mode] = { ...drafts[mode], ...f };
    $("sReport").disabled = false;
    $("sApply").disabled = shape === "tee";
    const highlights = {
      section: ["area", "Ix", "Iy"],
      shaft: ["tau", "degrees", "vm"],
      thermal: ["sx", "delta", "reaction"],
      beam: ["sx", "shear", "vm"],
      vessel: ["sx", "sy", "changeR"],
    }[mode] || ["p", "q", "r"];
    $("sCards").innerHTML = highlights
      .map((k) => "<div>" + units[k] + "<b>" + show(o[k]) + "</b></div>")
      .join("");
    $("sPlot").innerHTML = chart(f, o);
    $("sRot").textContent = sec
      ? ""
      : "σx′ = " + show(o.xp) + "   ·   σy′ = " + show(o.yp) + "   ·   τ′ = " + show(o.tp) + " MPa";
    const steps = [modes[mode][2], ...modes[mode].slice(3)];
    if (imported) steps.push(imported);
    if (sec) {
      steps.push(
        T(
          "ممان قطبی فقط برای مقطع دایره‌ای ثابت پیچش است. مقطع T به دلیل نامتقارن بودن به اسکچ منتقل نمی‌شود.",
          "Polar moment equals the torsion constant for circular sections only. The asymmetric T section cannot be applied to the sketch.",
        ),
      );
    } else {
      steps.push(
        "σ₁,₂ = C ± R   ·   σ₃ = 0",
        "σx′ = C + (σx − C) cos 2θ + τxy sin 2θ",
        "σVM = √(C² + 3R²)   ·   σTr = max(σ₁,0) − min(σ₂,0)",
        "n = Sy / σeq",
        T(
          "آبی صفحه‌ی اولیه و طلایی صفحه‌ی چرخیده است. ضریب کمتر از یک یعنی عبور از حد تسلیم در نقطه‌ی بررسی‌شده.",
          "Blue marks the original face and gold the rotated face. A ratio below one exceeds yield at this point.",
        ),
      );
    }
    $("sMethod").innerHTML =
      "<details><summary>" +
      T("روابط و فرض‌ها", "Equations & assumptions") +
      "</summary>" +
      steps.map((s) => '<p dir="auto">' + safeText(s) + "</p>").join("") +
      "</details>";
    const status = sec
      ? shapes[shape][0]
      : ["VM", "T"]
          .map(
            (k) => (k === "T" ? "n Tresca" : "n VM") + " = " + show(o["n" + k]) + (o["n" + k] <= 1 ? " ⚠" : ""),
          )
          .join("  ·  ");
    $("sStatus").textContent = (imported ? imported + " · " : "") + status;
    const rows = Object.entries(o).map(([k, v]) => [units[k], v]);
    $("sTable").innerHTML = table(rows);
    const inputs = Object.entries(f).map(([k, v]) =>
      k === "shape" ? ["Shape", shapes[shape][0]] : [fields[k][0] + " " + fields[k][1], v],
    );
    const group = (name, title, rows) => ({
      name,
      title,
      head: [T("کمیت", "Quantity"), T("مقدار", "Value")],
      rows,
    });
    current = {
      title: modes[mode][0],
      steps,
      model: { kind: title },
      checks: [],
      note: T(
        "این محاسبه‌ی آموزشی جایگزین کنترل آیین‌نامه‌ای نیست.",
        "Educational calculation. Design-code checks are excluded.",
      ),
      sections: [
        group("Inputs", T("ورودی‌ها", "Inputs"), inputs),
        group(
          "Results",
          T("نتایج", "Results"),
          rows.map(([k, v]) => [k, Number.isFinite(v) ? v : show(v)]),
        ),
      ],
    };
  }
  $("sTabs").onclick = (e) => {
    if (e.target.dataset.case) {
      mode = e.target.dataset.case;
      render();
    }
  };
  $("sReset").onclick = () => {
    delete drafts[mode];
    render();
  };
  $("sFields").oninput = (e) => {
    if (["s_N", "s_V", "s_M"].includes(e.target.id)) imported = "";
    refreshLab();
  };
  $("sSlider").oninput = () => {
    $("s_angle").value = $("sSlider").value;
    refreshLab();
  };
  $("sApply").onclick = () => {
    if (!current || shape === "tee") return;
    const { area, Ix, cy } = Strength.section(drafts.section);
    if (
      confirm(
        T("مشخصات مقطع برای تمام اعضای دوبعدی تغییر کند؟", "Replace section properties for all planar members?"),
      )
    ) {
      update(() => m.section.splice(1, 3, area / 100, Ix / 10000, cy));
      lab.close();
    }
  };
  $("sReport").onclick = () => engineeringReport("strength", { report: current });
  $("strength").onclick = () => {
    render();
    lab.showModal();
  };
})();
