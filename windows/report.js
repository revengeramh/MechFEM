"use strict";
$("print").textContent = T("گزارش", "Report");
$("print").onclick = () => engineeringReport("plane");
const reportDialog = panel("reportDialog", T("گزارش مهندسی", "Engineering report"));
const safeText = (x) =>
  String(x)
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function reportData(mode, source) {
  const space = mode === "space",
    planar = mode === "plane",
    model = source.dataModel || m;
  const titles = {
    plane: T("تحلیل استاتیکی دوبعدی", "Planar statics"),
    space: T("تحلیل استاتیکی سه‌بعدی", "3D statics"),
    buckle: T("کمانش درون صفحه", "Planar buckling"),
    modal: T("ارتعاش آزاد", "Free vibration"),
    transient: T("پاسخ زمانی", "Time response"),
    sweep: T("پاسخ فرکانسی", "Frequency response"),
  };
  const sections = [],
    add = (name, title, head, rows) => sections.push({ name, title, head, rows });
  const steps = [],
    checks = [];
  const act = space ? source.result : null;
  const note = T(
    "مدل الاستیک خطی برای آموزش است. نتایج برای تأیید ایمنی سازه کافی نیستند.",
    "Linear elastic teaching model. Independent verification is required before design use.",
  );
  const title = titles[mode],
    unit = ["E (GPa)", "A (cm²)", "I (cm⁴)", "c (mm)"];
  if (space) unit.splice(2, 2, "Iy (cm⁴)", "Iz (cm⁴)", "G (GPa)", "J (cm⁴)");
  if (["truss", "truss3"].includes(model.kind)) unit.length = 2;
  add("Section", T("مشخصات مقطع مشترک", "Shared section"), unit, [model.section.slice(0, unit.length)]);
  if (space) {
    if(model.profile)steps.push(T("مقطع اسمی مرجع","Nominal reference profile")+" · "+model.profile);
    const frame = model.kind === "frame3";
    add(
      "Joints",
      T("گره‌ها و قیود", "Geometry and restraints"),
      ["ID", "X (m)", "Y (m)", "Z (m)", "Fixed"],
      model.nodes.map((p, i) => [
        nameOf(i),
        ...p.slice(0, 3),
        ["X", "Y", "Z", "Rx", "Ry", "Rz"].filter((_, j) => model.fixed[i][j]).join(" ") || "—",
      ]),
    );
    add(
      "Loads",
      T("بارهای گره‌ای", "Global nodal actions"),
      ["ID", "Fx (kN)", "Fy (kN)", "Fz (kN)", ...(frame ? ["Mx (kN·m)", "My (kN·m)", "Mz (kN·m)"] : [])],
      model.nodes.map((p, i) => [nameOf(i), ...p.slice(3, frame ? 9 : 6)]),
    );
    source.tables.forEach(([h, r], i) =>
      add(["Motion", "Reactions", "Axial", "End actions"][i], source.labels[i], h, r),
    );
    const balance = [0, 0, 0, 0, 0, 0];
    model.nodes.forEach(([x, y, z, ...loads], i) => {
      const [a, b, c, d, e, f] = loads.map((t, j) => t + (act.reactions[i][j] || 0) / 1000);
      [a, b, c, d + y * c - z * b, e + z * a - x * c, f + x * b - y * a].forEach((v, j) => (balance[j] += v));
    });
    checks.push(
      ["ΣF (kN)", balance.slice(0, 3).map(fmt).join(" / ")],
      ["ΣM (kN·m)", balance.slice(3).map(fmt).join(" / ")],
    );
    steps.push(
      "Kff uf = Ff   ·   R = Ku − F   ·   σ = N/A",
      T(
        "بارها و واکنش‌ها سراسری و نیروهای انتهایی محلی هستند. خط‌چین، جابه‌جایی بزرگ‌نمایی‌شده‌ی گره‌هاست.",
        "Reactions use global axes. End actions use member axes. Dashed chords show magnified joint movements.",
      ),
    );
  } else {
    const staticLoads = planar || mode === "buckle",
      tr = model.kind === "truss";
    add(
      "Geometry",
      T("هندسه و قیود", "Geometry and restraints"),
      ["ID", "X (m)", "Y (m)", "Fixed", ...(staticLoads ? ["Fx (kN)", "Fy (kN)", "Mz (kN·m)"] : [])],
      model.nodes.map(([x, y, k, ...load], i) => [
        nameOf(i),
        x,
        y,
        ["—", "X Y", "Y", "X Y Rz", "X"][k],
        ...(staticLoads ? load : []),
      ]),
    );
    add(
      "Members",
      T("اعضا و بار گسترده", "Connectivity and member loads"),
      ["ID", "From", "To", "L (m)", ...(!tr && staticLoads ? ["q₀ (kN/m)", "q₁ (kN/m)"] : [])],
      model.edges.map(([i, j, u, v], k) => [
        k + 1,
        nameOf(i),
        nameOf(j),
        dist(model.nodes[i], model.nodes[j]),
        ...(!tr && staticLoads ? [u, v] : []),
      ]),
    );
    if (planar) {
      const r = ans;
      steps.push(
        T(
          "۱. ماتریس سختی هر عضو را به محورهای سراسری منتقل و دستگاه را مونتاژ کنید.",
          "1. Transform each member to global axes and assemble the stiffness matrix.",
        ),
        "K = Σ Tᵀ k T   ·   EA = " +
          fmt(model.section[0] * model.section[1] * 100) +
          " kN" +
          (tr ? "" : "   ·   EI = " + fmt(model.section[0] * model.section[2] * 0.01) + " kN·m²"),
        T(
          "۲. قیود را اعمال کنید و جابه‌جایی‌های آزاد را بیابید.",
          "2. Apply restraints and solve for free displacements.",
        ),
        "Kff uf = Ff   ·   DOF = " + r.free.length,
        T(
          "۳. واکنش‌ها و نیروهای داخلی را محاسبه و تعادل را کنترل کنید.",
          "3. Recover reactions and member forces, then check equilibrium.",
        ),
        "R = Ku − F   ·   σ = |N|/A" + (tr ? "" : " + |M|c/I"),
      );
      ["ΣFx (kN)", "ΣFy (kN)", "ΣMz (kN·m)"].forEach((key, i) =>
        checks.push([
          key,
          fmt(r.applied[i]) + " + (" + fmt(r.support[i]) + ") = " + fmt(r.applied[i] + r.support[i]),
        ]),
      );
      add(
        "Reactions",
        T("واکنش‌ها", "Support reactions"),
        ["ID", "Rx (kN)", "Ry (kN)", "Mz (kN·m)"],
        model.nodes.flatMap((p, i) => (p[2] ? [[nameOf(i), ...r.R.slice(3 * i, 3 * i + 3)]] : [])),
      );
      add(
        "Displacement",
        T("جابه‌جایی", "Joint motion"),
        ["ID", "Ux (mm)", "Uy (mm)", ...(tr ? [] : ["θ (rad)"])],
        model.nodes.map((p, i) => [
          nameOf(i),
          1000 * r.u[3 * i],
          1000 * r.u[3 * i + 1],
          ...(tr ? [] : [r.u[3 * i + 2]]),
        ]),
      );
      add(
        "Forces",
        T("نیروها و بیشینه‌های نمونه‌برداری‌شده", "Member forces and sampled peaks"),
        ["ID", "N (kN)", ...(tr ? [] : ["|V| (kN)", "|M| (kN·m)"]), "|u| (mm)", tr ? T("بیشینه قدرمطلق تنش محوری (MPa)","Peak absolute axial stress (MPa)") : T("بیشینه قدرمطلق تنش نرمال تار بیرونی (MPa)","Peak absolute outer-fiber normal stress (MPa)")],
        r.members.map((v, i) => [
          i + 1,
          v.N,
          ...(tr ? ["D", "stress"] : ["V", "M", "D", "stress"]).map((k) =>
            Math.max(...v.samples.map((p) => Math.abs(p[k]))),
          ),
        ]),
      );
      add(
        "DOF",
        T("بردار معادل و جواب", "Assembled vector and solution"),
        ["DOF", "Free", "F (kN, kN·m)", "u (m, rad)"],
        r.F.map((x, i) => [i + 1, +r.free.includes(i), x, r.u[i]]),
      );
      add(
        "Stiffness",
        T(
          "ماتریس سختی سراسری، نیمه‌ی بالایی، به ترتیب X و Y و دوران برای هر گره",
          "Global K, upper triangle, X / Y / rotation per node (kN, m, rad)",
        ),
        ["Row", "Column", "Kij"],
        r.stiffness().map(([i, j, x]) => [i + 1, j + 1, x]),
      );
    } else if (mode === "buckle") {
      const { axial, result, p, target } = source;
      steps.push(
        "(K + λ KG) φ = 0",
        T("تقسیمات هر عضو", "Subdivisions per member") + " = " + $("subdiv").value,
        T("مود نمایش‌داده‌شده", "Displayed mode") + " = " + (1 + +$("buckMode").value),
        T(
          "بارها متناسب افزایش می‌یابند. شکل مود نرمال شده است.",
          "Proportional loading. Mode shapes are normalized.",
        ),
        "λ₁ = " + result.factors[0].toPrecision(9),
      );
      if (p) checks.push(["π²EI/L² (kN)", fmt(target)], ["λ₁ P (kN)", fmt(result.factors[0] * p)]);
      add(
        "Compression",
        T("نیروی محوری مرجع", "Reference axial force"),
        ["ID", "N (kN)"],
        axial.map((x, i) => [i + 1, x]),
      );
      add(
        "Modes",
        T("ضرایب بار", "Load factors"),
        ["Mode", "λ", ...(p ? ["Pcr (kN)"] : [])],
        result.factors.map((x, i) => [i + 1, x, ...(p ? [p * x] : [])]),
      );
    } else {
      const { payload: q, data: r } = source;
      steps.push(
        "ρ = " + q.rho + " kg/m³",
        T("بارهای استاتیکی اسکچ در این تحلیل وارد نشده‌اند.", "The static sketch loads are excluded."),
      );
      if (r.hz) {
        steps.push(
          "Kφ = ω²Mφ   ·   f = ω / (2π)",
          T("مود نمایش‌داده‌شده", "Displayed mode") + " = " + (1 + +$("modeNumber").value),
        );
        add(
          "Modes",
          T("فرکانس طبیعی", "Natural frequencies"),
          ["Mode", "f (Hz)", "T (s)"],
          r.hz.map((x, i) => [i + 1, x, 1 / x]),
        );
      } else {
        const dof = ([i, j]) => nameOf(+i) + " / " + "XY"[+j];
        steps.push(
          "M ü + C u̇ + K u = F(t)",
          $("series").selectedOptions[0].textContent + (r.phase ? "" : " · t = " + q.duration + " s"),
          dof(q.source) +
            " → " +
            dof(q.target) +
            "   ·   " +
            q.amplitude +
            " kN   ·   ζ₁ = " +
            q.damping +
            "%   ·   " +
            q.frequency +
            " Hz",
        );
        add(
          "Response",
          T("تاریخچه‌ی پاسخ", "Response history"),
          r.phase ? ["f (Hz)", "u (mm)", "φ (°)"] : ["t (s)", "u (mm)", "v (m/s)", "a (m/s²)"],
          r.x.map((x, i) => [x, r.y[i], ...(r.phase ? [r.phase[i]] : [r.v[i], r.a[i]])]),
        );
      }
    }
  }
  return { title, sections, steps, checks, note, model };
}

// New analysis modules provide their solved snapshot directly. Never re-run a model
// or consult the editable sketch when exporting a report.
function analysisReport(mode, {title,model,inputs=[],sections=[],steps=[],checks=[],note,figures=[]}) {
  const clean = v => typeof v === "number" && !Number.isFinite(v) ? String(v) : v;
  const section = ([name,title,head,rows]) => ({name,title,head,rows:rows.map(row=>row.map(clean))});
  const all = inputs.length ? [["Inputs",T("ورودی‌ها","Inputs"),["Quantity","Value"],inputs],...sections] : sections;
  return engineeringReport(mode,{report:{title,model,steps,checks:checks.map(row=>row.map(clean)),note,sections:all.map(section)},figures,noFigure:!figures.length});
}

function reportFigure(mode, source, selector) {
  const el = selector ? document.querySelector(selector) : $(
    mode === "lesson" ? "studyPlot" : mode === "strength" ? "sPlot" : mode === "space"
      ? "spacePlot"
      : mode === "buckle"
        ? "buckPlot"
        : mode === "modal"
          ? "motion"
          : mode === "plane"
            ? "board"
            : "trace",
  );
  if (!el || !(el instanceof SVGElement)) throw Error("Report diagram not found");
  const copy = el.cloneNode(true);
  if (selector) {
    // The exported SVG has no application stylesheet. Preserve legend gradients,
    // use a white-paper palette and resolve CSS-dependent SVG paints.
    copy.setAttribute("color","#183648");
    copy.querySelectorAll("*").forEach(node=>{
      for (const attr of ["stroke","fill"]) {
        const val=node.getAttribute(attr);
        if (val==="currentColor") node.setAttribute(attr,"#183648");
        else if (val?.startsWith("var(")) node.setAttribute(attr,val.match(/^var\(--[^,]+,\s*(.+)\)$/)?.[1] || "#13837b");
      }
    });
  }
  const box = el.viewBox.baseVal;
  const width = box.width || W,
    height = box.height || H;
  copy.setAttribute("viewBox", "0 0 " + width + " " + height);
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("width", width);
  copy.setAttribute("height", height);
  if (!selector) copy.querySelectorAll(".flow,#preview,#dots,rect[fill^='url'],#marker,#memberStressMarker").forEach((v) => v.remove());
  copy
    .querySelectorAll("text")
    .forEach((t) =>
      t.setAttribute(
        "style",
        "font:15px Times New Roman;paint-order:stroke;stroke:white;stroke-width:3;fill:#123347",
      ),
    );
  const xml = new XMLSerializer().serializeToString(copy);
  const img = new Image();
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml);
  return img.decode().then(() => {
    const canvas = document.createElement("canvas");
    const ratio = Math.min(1500 / width, 590 / height);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return { url: canvas.toDataURL("image/png"), ratio: width / height };
  });
}

async function engineeringReport(mode, source = {}) {
  if (mode === "plane" && !ans) {
    fail(T("قبل از گزارش، مدل را حل کنید.", "Solve a stable model before creating a report."));
    return;
  }
  const r = source.report || reportData(mode, { ...source, dataModel: source.payload?.model || source.data || m });
  const d = reportDialog;
  d.innerHTML =
    closeButton +
    `<h2>${T("گزارش مهندسی", "Engineering report")}</h2>
 <div class="fields"><label>${T("نام پروژه", "Project")}<input id="projectName" maxlength="80"></label>
 <label>${T("تحلیلگر", "Analyst")}<input id="analyst" maxlength="80"></label></div>
 <div class="row"><button class="action" id="toPdf">PDF</button><button id="toWord">Word</button><button id="toBook">Excel</button>
 ${mode === "plane" ? '<label><input type="checkbox" id="withMatrix"> ' + T("پیوست سختی", "Stiffness appendix") + "</label>" : ""}
 <span class="spacer"></span><small id="reportMsg"></small></div><article class="paper" id="previewReport"></article>`;
  d.showModal();
  $("projectName").value = sessionStorage.getItem("title05" + mode + r.title) || r.title;
  $("analyst").value = sessionStorage.getItem("analyst05") || "";
  const buttons = [$("toPdf"), $("toWord"), $("toBook")];
  buttons.forEach((b) => (b.disabled = true));
  try {
    if (mode === "plane") {
      const prev = [z, ox, oy, view, sel];
      try {
        fit();
        sel = null;
        view = "R";
        draw();
        r.figure = await reportFigure(mode, source);
        view = m.kind === "truss" ? "N" : "M";
        draw();
        r.diagram = await reportFigure(mode, source);
        r.diagramName = view === "N" ? "N (kN)" : "M (kN·m)";
      } finally {
        [z, ox, oy, view, sel] = prev;
        draw();
      }
    } else if (source.figures?.length) {
      r.figure = await reportFigure(mode,source,source.figures[0][0]);
      r.figureName = source.figures[0][1];
      if (source.figures[1]) {
        r.diagram = await reportFigure(mode,source,source.figures[1][0]);
        r.diagramName = source.figures[1][1];
      }
    } else if (!source.noFigure) r.figure = await reportFigure(mode, source);
  } catch (e) {
    $("reportMsg").textContent = T("تصویر آماده نشد.", "Diagram unavailable.");
    console.error(e);
  }
  const today = new Date().toLocaleDateString("sv-SE"),
    rows = r.sections;
  function preview() {
    r.project = $("projectName").value.trim() || r.title;
    r.analyst = $("analyst").value.trim();
    sessionStorage.setItem("title05" + mode + r.title, r.project);
    sessionStorage.setItem("analyst05", r.analyst);
    r.meta = [
      r.analyst,
      today,
      r.model.kind,
      r.model.nodes && r.model.nodes.length + T(" گره", " joints"),
      r.model.edges && r.model.edges.length + T(" عضو", " members"),
    ]
      .filter(Boolean)
      .join("   ·   ");
    r.sections = rows.filter((s) => !["Stiffness", "DOF"].includes(s.name) || $("withMatrix")?.checked);
    const fig = (v, title) => (v ? `<figure><figcaption>${safeText(title)}</figcaption><img src="${v.url}"></figure>` : "");
    const pretty = (x) => (typeof x === "number" ? String(+x.toPrecision(7)) : safeText(x));
    $("previewReport").innerHTML =
      `<div class="mast">△ &nbsp; MechFEM &nbsp; / &nbsp; ${APP_VERSION} <span>${today}</span></div>
    <h1>${safeText(r.project)}</h1><b>${r.title}</b><p>${safeText(r.meta)}</p>
    ${fig(r.figure, r.figureName || r.title)}${fig(r.diagram, r.diagramName)}
    <div class="method">${r.steps.map((s) => '<p dir="auto">' + safeText(s) + "</p>").join("")}
    ${r.checks.map(([k, x]) => '<p dir="ltr">' + safeText(k) + " &nbsp; " + safeText(x) + "</p>").join("")}</div>
    ${r.sections
      .map(
        (
          s,
        ) => `<h3>${s.title}</h3><table dir="ltr">${s.head[0]==="#"?'<colgroup><col style="width:9%"><col></colgroup>':""}<thead><tr>${s.head.map((x) => "<th>" + safeText(x) + "</th>").join("")}</tr></thead>
    <tbody>${s.rows.map((row) => "<tr>" + row.map((x) => "<td>" + pretty(x) + "</td>").join("") + "</tr>").join("")}</tbody></table>`,
      )
      .join("")}
    <p class="foot">${r.note}</p>`;
  }
  preview();
  buttons.forEach((b) => (b.disabled = false));
  d.oninput = preview;
  $("toBook").onclick = () => officeExport(r, true);
  $("toWord").onclick = () => officeExport(r, false);
  $("toPdf").onclick = async () => {
    const paper = $("previewReport").cloneNode(true);
    paper.id = "printReport";
    document.body.append(paper);
    $("toPdf").disabled = true;
    await Promise.all([...paper.querySelectorAll("img")].map((img) => img.decode()));
    if (bridge) bridge.postMessage("pdf");
    else {
      window.print();
      window.pdfFinished(true);
    }
  };
}
window.pdfFinished = (ok) => {
  $("printReport")?.remove();
  $("toPdf").disabled = false;
  $("reportMsg").textContent = ok ? T("خروجی آماده شد.", "Export complete.") : T("ذخیره نشد.", "Not saved.");
};
// Small dependency-free OPC package writer. Stored ZIP entries need no codec.
function zipEntries(files) {
  const encoder = new TextEncoder(),
    parts = [],
    index = [];
  const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
    for (let i = 0; i < 8; i++) n = (n >>> 1) ^ (n & 1 ? 0xedb88320 : 0);
    return n;
  });
  function pack(format, ...numbers) {
    const buf = new Uint8Array([...format].reduce((n, x) => n + Number(x), 0)),
      v = new DataView(buf.buffer);
    let pos = 0;
    [...format].forEach((x, i) => {
      v["setUint" + 8 * x](pos, numbers[i], true);
      pos += Number(x);
    });
    return buf;
  }
  let offset = 0,
    total = 0;
  for (const [path, value] of Object.entries(files)) {
    const name = encoder.encode(path),
      bytes = typeof value === "string" ? encoder.encode(value) : value;
    let crc = 0xffffffff;
    for (const x of bytes) crc = crcTable[(crc ^ x) & 255] ^ (crc >>> 8);
    const common = pack("2222244422", 20, 0, 0, 0, 33, ~crc, bytes.length, bytes.length, name.length, 0);
    const local = pack("4", 0x04034b50);
    parts.push(local, common, name, bytes);
    const head = pack("42", 0x02014b50, 20),
      end = pack("22244", 0, 0, 0, 0, offset);
    index.push(head, common, end, name);
    total += head.length + common.length + end.length + name.length;
    offset += local.length + common.length + name.length + bytes.length;
  }
  const n = Object.keys(files).length;
  return new Blob([...parts, ...index, pack("42222442", 0x06054b50, 0, 0, n, n, total, offset, 0)]);
}
function officeExport(r, excel) {
  const root = "http://schemas.openxmlformats.org/",
    office = root + "officeDocument/2006/relationships",
    files = {};
  const prefix = excel ? "xl" : "word",
    main = excel ? "workbook.xml" : "document.xml";
  const rels = (rows) =>
    '<Relationships xmlns="' +
    root +
    'package/2006/relationships">' +
    rows
      .map(([type, target], i) => `<Relationship Id="rId${i + 1}" Type="${office}/${type}" Target="${target}"/>`)
      .join("") +
    "</Relationships>";
  const overrides = [];
  function entry(name, kind, xml) {
    files[prefix + "/" + name] = xml;
    overrides.push(
      `<Override PartName="/${prefix}/${name}" ContentType="application/vnd.openxmlformats-officedocument.${kind}+xml"/>`,
    );
  }
  files["_rels/.rels"] = rels([["officeDocument", prefix + "/" + main]]);
  const images = [r.figure, r.diagram].filter(Boolean);
  images.forEach(
    (img, i) =>
      (files[prefix + "/media/view" + i + ".png"] = Uint8Array.from(atob(img.url.split(",")[1]), (s) =>
        s.charCodeAt(0),
      )),
  );
  const drawings = root + "drawingml/2006/",
    a = drawings + "main";
  function picture(i, p) {
    const width = Math.min(5700000, 2100000 * images[i].ratio),
      cx = Math.round(width),
      cy = Math.round(width / images[i].ratio);
    const extent = `cx="${cx}" cy="${cy}"`;
    const body = `<${p}:pic><${p}:nvPicPr><${p}:cNvPr id="${i + 1}" name="Model ${i + 1}"/><${p}:cNvPicPr/></${p}:nvPicPr><${p}:blipFill><a:blip r:embed="rId${i + 1}"/><a:stretch><a:fillRect/></a:stretch></${p}:blipFill><${p}:spPr><a:xfrm><a:off x="0" y="0"/><a:ext ${extent}/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></${p}:spPr></${p}:pic>`;
    if (excel)
      return `<xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${Math.max(20, r.steps.length+r.checks.length+6) + 12 * i}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:ext ${extent}/>${body}<xdr:clientData/></xdr:oneCellAnchor>`;
    return `<w:p><w:r><w:drawing><wp:inline><wp:extent ${extent}/><wp:docPr id="${i + 1}" name="Diagram ${i + 1}"/><a:graphic><a:graphicData uri="${drawings}picture">${body}</a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
  }
  if (excel) {
    const ns = root + "spreadsheetml/2006/main";
    const sheets = [
      {
        name: "Report",
        head: ["MechFEM " + APP_VERSION, r.title],
        rows: [[r.project], [r.meta], ...r.steps.map((s) => [s]), ...r.checks, [r.note]],
      },
      ...r.sections,
    ];
    const rel = sheets.map((s, i) => ["worksheet", "worksheets/sheet" + (i + 1) + ".xml"]);
    files["xl/_rels/workbook.xml.rels"] = rels([...rel, ["styles", "styles.xml"]]);
    entry(
      main,
      "spreadsheetml.sheet.main",
      `<workbook xmlns="${ns}" xmlns:r="${office}"><sheets>${sheets.map((s, i) => `<sheet name="${s.name}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`,
    );
    entry(
      "styles.xml",
      "spreadsheetml.styles",
      `<styleSheet xmlns="${ns}"><fonts count="2"><font><sz val="11"/><name val="Times New Roman"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="12"/><name val="Times New Roman"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF14394B"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFill="1" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
    );
    if (images.length) {
      files["xl/worksheets/_rels/sheet1.xml.rels"] = rels([["drawing", "../drawings/drawing1.xml"]]);
      files["xl/drawings/_rels/drawing1.xml.rels"] = rels(
        images.map((_, i) => ["image", "../media/view" + i + ".png"]),
      );
      entry(
        "drawings/drawing1.xml",
        "drawing",
        `<xdr:wsDr xmlns:xdr="${drawings}spreadsheetDrawing" xmlns:a="${a}" xmlns:r="${office}">${images.map((_, i) => picture(i, "xdr")).join("")}</xdr:wsDr>`,
      );
    }
    sheets.forEach((s, i) => {
      const rows = [s.head, ...s.rows]
        .map(
          (row, k) =>
            `<row r="${k + 1}" ht="21" customHeight="1">${row
              .map((x, j) => {
                const id = String.fromCharCode(65 + j) + (k + 1);
                return typeof x === "number"
                  ? `<c r="${id}"><v>${x}</v></c>`
                  : `<c r="${id}" s="${k ? 0 : 1}" t="inlineStr"><is><t>${safeText(x)}</t></is></c>`;
              })
              .join("")}</row>`,
        )
        .join("");
      const filter = i
        ? `<autoFilter ref="A1:${String.fromCharCode(64 + s.head.length)}${s.rows.length + 1}"/>`
        : "";
      entry(
        rel[i][1],
        "spreadsheetml.worksheet",
        `<worksheet xmlns="${ns}" xmlns:r="${office}"><sheetViews><sheetView workbookViewId="0" showGridLines="${i ? 1 : 0}"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="${s.head[0]==="#"?1:s.head.length}" width="${i ? 21 : 64}" customWidth="1"/>${s.head[0]==="#"?'<col min="2" max="2" width="90" customWidth="1"/>':""}</cols><sheetData>${rows}</sheetData>${filter}${!i && images.length ? '<drawing r:id="rId1"/>' : ""}</worksheet>`,
      );
    });
  } else {
    files["word/_rels/document.xml.rels"] = rels(images.map((_, i) => ["image", "media/view" + i + ".png"]));
    const para = (x, size = 21, color = "183648", bold = false) =>
      `<w:p><w:pPr>${/[\u0600-\u06ff]/.test(x) ? "<w:bidi/>" : ""}<w:spacing w:after="70"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:cs="B Nazanin"/>${bold ? "<w:b/>" : ""}<w:color w:val="${color}"/><w:sz w:val="${size}"/><w:szCs w:val="${size + 3}"/></w:rPr><w:t xml:space="preserve">${safeText(x)}</w:t></w:r></w:p>`;
    let content =
      para("MechFEM    /    " + APP_VERSION, 26, "13756C", true) +
      para(r.project, 40, "102F41", true) +
      para(r.title, 28) +
      para(r.meta);
    images.forEach((_, i) => (content += (i ? para(r.diagramName) : r.figureName ? para(r.figureName) : "") + picture(i, "pic")));
    for (const line of [...r.steps, ...r.checks.map((v) => v.join("    "))]) content += para(line);
    for (const s of r.sections) {
      const width = j=>s.head[0]==="#"?(j?8500:900):Math.floor(9400 / s.head.length);
      content +=
        para(s.title, 25, "12655C", true) +
        '<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/></w:tblPr><w:tblGrid>' +
        s.head.map((_,j) => `<w:gridCol w:w="${width(j)}"/>`).join("") +
        "</w:tblGrid>";
      [s.head, ...s.rows].forEach((row, i) => {
        content +=
          "<w:tr><w:trPr><w:cantSplit/>" +
          (i ? "" : "<w:tblHeader/>") +
          "</w:trPr>" +
          row
            .map(
              (x,j) =>
                `<w:tc><w:tcPr><w:tcW w:w="${width(j)}" w:type="dxa"/><w:shd w:fill="${i ? (i % 2 ? "ECF3F3" : "F8FAFA") : "193A4B"}"/></w:tcPr>${para(typeof x === "number" ? +x.toPrecision(7) : x, 17, i ? "163846" : "FFFFFF", !i)}</w:tc>`,
            )
            .join("") +
          "</w:tr>";
      });
      content += "</w:tbl>";
    }
    entry(
      main,
      "wordprocessingml.document.main",
      `<w:document xmlns:w="${root}wordprocessingml/2006/main" xmlns:wp="${drawings}wordprocessingDrawing" xmlns:a="${a}" xmlns:pic="${drawings}picture" xmlns:r="${office}"><w:body>${content + para(r.note)}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1080" w:bottom="1080" w:left="1120" w:right="1120" w:header="480" w:footer="480" w:gutter="0"/></w:sectPr></w:body></w:document>`,
    );
  }
  files["[Content_Types].xml"] =
    `<Types xmlns="${root}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>${overrides.join("")}</Types>`;
  downloadFile(
    "MechFEM-report." + (excel ? "xlsx" : "docx"),
    zipEntries(files),
    "application/vnd.openxmlformats-officedocument." +
      (excel ? "spreadsheetml.sheet" : "wordprocessingml.document"),
  );
}
