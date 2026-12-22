// Local scans never leave the machine. The online path requires a separate click.
const photoDialog = $("photoDialog");
let pageImage = null,
  proposal = null,
  photoJob = 0;
function showPhoto() {
  const dialog = photoDialog;
  dialog.innerHTML =
    closeButton +
    "<h2>" +
    T("حل از روی عکس", "Solve from image") +
    "</h2>" +
    '<p class="sub">' +
    T(
      "یک شکل را صاف و نزدیک برش دهید. عددها، واحدها و تکیه‌گاه‌ها باید در تصویر باشند. عکس را اینجا بکشید یا با Ctrl+V بچسبانید.",
      "Crop to one level diagram with dimensions, units and supports visible. Drop the image here or paste with Ctrl+V.",
    ) +
    "</p>" +
    '<div class="row"><input id="photoFile" type="file" accept="image/png,image/jpeg,image/webp"><button class="primary" id="scan" disabled>' +
    T("تشخیص آفلاین", "Scan offline") +
    '</button><button id="cloud" disabled>' +
    T("تحلیل تصویری آنلاین", "Online vision") +
    "</button></div>" +
    "<small>" +
    T(
      "آفلاین برای تیر افقی تک‌بار و خرپای مثلثی ساده است. برای سازه‌های پیچیده‌تر، ارسال اختیاری به OpenAI به کلید API شخصی و اینترنت نیاز دارد.",
      "Offline mode handles single-load beams and simple triangular trusses. Optional OpenAI vision for more complex drawings requires internet and your own API key.",
    ) +
    "</small>" +
    '<div class="photoPair"><canvas id="sourceImage" hidden></canvas><svg id="sketchPreview" viewBox="0 0 520 258" hidden></svg></div>' +
    '<div id="scanInfo" role="status"></div><div id="reviewPhoto"></div><div id="worked"></div>';
  pageImage = proposal = null;
  dialog.showModal();
  $("photoFile").onchange = (e) => loadPhoto(e.target.files[0]);
  dialog.ondragover = (e) => e.preventDefault();
  dialog.ondrop = (e) => {
    e.preventDefault();
    loadPhoto(e.dataTransfer.files[0]);
  };
  dialog.onpaste = (e) => {
    if (e.clipboardData.files.length) loadPhoto(e.clipboardData.files[0]);
  };
  dialog.onclose = () => {
    photoJob++;
    pageImage = proposal = null;
    dialog.replaceChildren();
  };
  $("scan").onclick = () => scanPage(false);
  $("cloud").onclick = () => scanPage(true);
}
$("photo").onclick = showPhoto;
function info(msg) {
  $("scanInfo").textContent = msg;
}
async function loadPhoto(file) {
  const job = ++photoJob;
  proposal = pageImage = null;
  $("scan").disabled = $("cloud").disabled = true;
  $("sketchPreview").setAttribute("hidden",""); $("sourceImage").hidden=true;
  $("reviewPhoto").replaceChildren();
  $("worked").replaceChildren();
  info("");
  if (!file || file.size > 20000000 || !/^image\/(png|jpeg|webp)$/.test(file.type))
    return info(
      T("تصویر JPG، PNG یا WebP زیر ۲۰ مگابایت انتخاب کنید.", "Choose a JPG, PNG or WebP under 20 MB."),
    );
  try {
    const img = await createImageBitmap(file);
    if (job !== photoJob) {
      img.close();
      return;
    }
    const c = $("sourceImage"),
      ctx = c.getContext("2d", { willReadFrequently: true }),
      k = Math.min(1, 1900 / Math.max(img.width, img.height));
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    img.close();
    c.hidden = false;
    pageImage = c;
    $("scan").disabled = $("cloud").disabled = false;
  } catch {
    if (job === photoJob) info(T("عکس باز نشد.", "Cannot decode the image."));
  }
}
function geometry(c) {
  // Detect continuous strokes and inclined chords in a cropped, level diagram.
  const w = c.width,
    h = c.height,
    p = c.getContext("2d").getImageData(0, 0, w, h).data;
  const ink = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return false;
    const i = 4 * (Math.floor(y) * w + Math.floor(x));
    return p[i] + p[i + 1] + p[i + 2] < 505;
  };
  let best = 0,
    base = 0,
    a = 0,
    b = 0;
  for (let y = 0; y < h; y++) {
    let start = 0,
      last = -10;
    for (let x = 0; x < w; x++)
      if (ink(x, y)) {
        if (x - last > Math.max(3, w * 0.004)) start = x;
        last = x;
        if (x - start > best) {
          best = x - start;
          base = y;
          a = start;
          b = x;
        }
      }
  }
  if (best < w * 0.28) return null;
  let stem = 0,
    offset = null;
  for (let x = Math.floor(a); x <= b; x++) {
    let length = 0,
      gap = 0;
    for (let y = base - 1; y >= 0; y--) {
      if (ink(x, y)) {
        length++;
        gap = 0;
      } else if (++gap > 6) break;
    }
    if (length > stem) {
      stem = length;
      offset = (x - a) / best;
    }
  }
  let top = 0,
    score = 0;
  const mid = (a + b) / 2;
  for (let y = 0; y < base - h * 0.08; y += 2) {
    let count = 0;
    for (const end of [a, b])
      for (let i = 2; i < 19; i++) {
        const x = end + ((mid - end) * i) / 20,
          v = base + ((y - base) * i) / 20;
        if ([-4, -2, 0, 2, 4].some((d) => ink(x, v + d))) count++;
      }
    if (count > score) {
      top = y;
      score = count;
    }
  }
  return {
    a,
    b,
    base,
    ratio: stem > h * 0.07 ? offset : null,
    triangle: score >= 26,
    height: (base - top) / best,
  };
}
function readLabels(s) {
  const text = s
    .replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) % 16))
    .replace(/٫/g, ".")
    .replace(/کیلو\s*نیوتن/g, "kN")
    .replace(/متر/g, "m");
  const lengths = [...text.matchAll(/(\d+(?:\.\d+)?)\s*(mm|cm|m)\b/gi)].map(
    (t) => +t[1] * { m: 1, mm: 0.001, cm: 0.01 }[t[2].toLowerCase()],
  );
  const forces = [...text.matchAll(/(\d+(?:\.\d+)?)\s*(k?n)\b/gi)].map(
    (t) => +t[1] * (t[2].length === 1 ? 0.001 : 1),
  );
  return { lengths, forces };
}
async function ocrCanvas(canvas) {
  return engine({ action: "ocr", image: canvas.toDataURL("image/jpeg", 0.92).split(",")[1] });
}
// Short isolated dimension labels are often skipped by Windows OCR.
// Reflow separated ink clusters into one reading row with neutral context.
function dimensionRow(strip){
  const w=strip.width,h=strip.height, pixels=strip.getContext("2d").getImageData(0,0,w,h).data;
  const lines=[];
  for(let y=0;y<h;y++){
    let count=0;
    for(let x=0;x<w;x++)if(pixels[(y*w+x)*4]<155)count++;
    if(count<2||count>w*.48)continue;
    if(!lines.length||y-lines.at(-1)[1]>4)lines.push([y,y]);else lines.at(-1)[1]=y;
  }
  const crops=[];
  for(const [y,b] of lines){
    if(b-y<10||b-y>Math.max(100,w*.08))continue;
    const cols=[];
    for(let x=0;x<w;x++){
      let count=0;
      for(let j=y;j<=b;j++)if(pixels[4*(j*w+x)]<155)count++;
      if(count<2)continue;
      if(!cols.length||x-cols.at(-1)[1]>Math.max(18,(b-y)*1.3))cols.push([x,x]);else cols.at(-1)[1]=x;
    }
    for(const [a,d] of cols){
      if(d-a<(b-y)*.75||d-a>(b-y)*10)continue;
      crops.push([a,y,d-a+1,b-y+1]);
    }
  }
  if(!crops.length||crops.length>10)return null;
  const result=document.createElement("canvas");
  result.width=2200;result.height=120*Math.ceil(crops.length/4);
  const ctx=result.getContext("2d");ctx.fillStyle="white";ctx.fillRect(0,0,result.width,result.height);
  ctx.fillStyle="black";ctx.font="46px Arial";
  crops.forEach(([x,y,w,h],i)=>{
    const left=550*(i%4)+20,top=120*Math.floor(i/4)+34;
    ctx.fillText("Size",left,top+42);
    ctx.drawImage(strip,x,y,w,h,left+120,top,Math.min(375,w*44/h),44);
  });
  return result;
}


async function localScan(c, job) {
  const g = geometry(c);
  let raw = "",
    extra = "";
  try {
    raw = (await ocrCanvas(c)).text;
    if (g && job === photoJob && g.base < c.height - 30) {
      const strip = document.createElement("canvas"),
        y = g.base + 8,
        scale = Math.min(2, 2100 / c.width);
      strip.width = c.width * scale;
      strip.height = (c.height - y) * scale;
      strip.getContext("2d").drawImage(c, 0, y, c.width, c.height - y, 0, 0, strip.width, strip.height);
      extra = (await ocrCanvas(strip)).text;
      if(job===photoJob && !readLabels(extra).lengths.length){
        const row=dimensionRow(strip);
        if(row)extra=(await ocrCanvas(row)).text.replaceAll("Size"," ");
      }
    }
  } catch (e) {
    if (job === photoJob) info(e.message);
  }
  if (job !== photoJob) return;
  let { lengths, forces } = readLabels(raw);
  const bottom = readLabels(extra).lengths;
  if (bottom.length > lengths.length) lengths = bottom;
  if (!g && raw) {
    try {
      const r = parseQuestion(raw);
      openReview(r.data, r.description + " · OCR: " + raw);
      return;
    } catch {}
  }
  const ratio = g?.ratio;
  const tri = g?.triangle;
  const split = lengths.length === 2 && ratio != null && ratio > 0.03 && ratio < 0.97 && !tri;
  const span = split ? lengths[0] + lengths[1] : lengths.length === 1 ? lengths[0] : "";
  const distance = split ? lengths[0] : ratio != null && span ? (ratio>.96 ? span : +(span * ratio).toFixed(2)) : "";
  const height = tri && span ? +(span * g.height).toFixed(2) : "";
  const P = forces.length === 1 && !/k?n\s*\/\s*m/i.test(raw) ? forces[0] : "";
  const warning = T(
    "فرض اولیه را کنترل کنید. محل نیرو و ارتفاع تخمین هندسی‌اند. نوع تکیه‌گاه و همه اعداد باید با عکس مقایسه شوند.",
    "Check the proposal. Load position and height may be geometric estimates. Confirm restraints and all dimensions against the photo.",
  );
  info(
    (g
      ? T("خطوط شکل خوانده شد. ", "Diagram strokes detected. ")
      : T(
          "شکل تشخیص داده نشد. مدل را دستی تکمیل کنید. ",
          "No clear member found. Complete the model manually. ",
        )) + warning,
  );
  const panel = $("reviewPhoto");
  panel.innerHTML =
    "<details><summary>" +
    T("متن خوانده‌شده", "Recognized text") +
    '</summary><p id="ocrText"></p></details><div class="fields"><label>' +
    T("نوع شکل", "Diagram") +
    '<select id="scanType"><option value="beam">' +
    T("تیر ساده", "Simple beam") +
    '</option><option value="cant">' +
    T("گیردار چپ", "Left cantilever") +
    '</option><option value="truss">' +
    T("خرپای مثلثی", "Triangle truss") +
    "</option></select></label>" +
    field("L (m)", "spanPhoto", span) +
    field("P ↓ (kN)", "loadPhoto", P) +
    field("x (m)", "xPhoto", distance) +
    field("H (m)", "hPhoto", height) +
    '</div><button id="redraw">' +
    T("رسم با این اعداد", "Draw with these values") +
    '</button><div id="proposal"></div>';
  $("ocrText").textContent = raw + " " + extra;
  $("scanType").value = tri ? "truss" : ratio != null && ratio > 0.96 ? "cant" : "beam";
  function make() {
    const type = $("scanType").value,
      t = type === "truss",
      cant = type === "cant";
    $("hPhoto").parentElement.hidden = !t;
    $("xPhoto").parentElement.hidden = t;
    const [L, F, x, H] = ["spanPhoto", "loadPhoto", "xPhoto", "hPhoto"].map((id) => $(id).valueAsNumber);
    $("proposal").replaceChildren();
    $("worked").replaceChildren();
    $("sketchPreview").setAttribute("hidden","");
    if (!(L > 0 && F > 0 && (t ? H > 0 : x > 0 && x <= L))) return false;
    let data;
    if (t)
      data = model(
        "truss",
        [node(0, 0, 1), node(L, 0, 2), node(L / 2, H, 0, 0, -F)],
        [bar(0, 1), bar(0, 2), bar(2, 1)],
      );
    else {
      const left = node(0, 0, cant ? 3 : 1),
        end = node(L, 0, cant ? 0 : 2);
      if (x === L) {
        end[4] = -F;
        data = model("beam", [left, end], [bar(0, 1)]);
      } else data = model("beam", [left, node(x, 0, 0, 0, -F), end], [bar(0, 1), bar(1, 2)]);
    }
    data.section = m.section.slice();
    openReview(data, "", "proposal");
    return true;
  }
  $("redraw").onclick = () => {
    if (!make())
      info(
        T(
          "طول، نیرو و محل بار یا ارتفاع را با اعداد مثبت تکمیل کنید.",
          "Enter positive span, load and position or height.",
        ),
      );
  };
  $("scanType").onchange = make;
  panel.querySelectorAll(".fields input").forEach(
    (input) =>
      (input.oninput = () => {
        $("proposal").replaceChildren();
        $("worked").replaceChildren();
        $("sketchPreview").setAttribute("hidden","");
      }),
  );
  make();
}
async function scanPage(online) {
  if (!pageImage) return;
  if (
    online &&
    !confirm(
      T(
        "فقط همین تصویر برای تشخیص به OpenAI API فرستاده می‌شود و ممکن است هزینه داشته باشد. ادامه می‌دهید؟",
        "Send this image to the OpenAI API for recognition? API charges may apply.",
      ),
    )
  )
    return;
  const job = ++photoJob;
  $("scan").disabled = $("cloud").disabled = true;
  $("reviewPhoto").replaceChildren();
  $("worked").replaceChildren();
  $("sketchPreview").setAttribute("hidden","");
  info(T("در حال خواندن تصویر…", "Reading the image…"));
  try {
    if (!online) {
      await localScan(pageImage, job);
      return;
    }
    const result = await engine({
      action: "vision",
      image: pageImage.toDataURL("image/jpeg", 0.87).split(",")[1],
      en,
    });
    if (job !== photoJob) return;
    const r = result.drawing;
    info([r.question, r.uncertainties].join(" · "));
    if (r.kind === "unsupported") return;
    const data = model(
      r.kind,
      r.nodes.map((n) =>
        node(n.x, n.y, ["free", "pin", "floor", "fixed", "wall"].indexOf(n.support), n.fx, n.fy, n.moment),
      ),
      r.members.map((e) => bar(e.start, e.end, e.q0, e.q1)),
    );
    data.section = m.section.slice();
    openReview(
      data,
      T(
        "برداشت آنلاین است. پیش از حل با عکس مقایسه کنید.",
        "Online interpretation. Compare against the image before solving.",
      ),
    );
  } catch (e) {
    if (job === photoJob) info(e.message);
  } finally {
    if (job === photoJob) $("scan").disabled = $("cloud").disabled = false;
  }
}
function photoSketch(data) {
  const canvas = $("sketchPreview");
  const xs = data.nodes.map((n) => n[0]),
    ys = data.nodes.map((n) => n[1]);
  const left = Math.min(...xs),
    bottom = Math.min(...ys);
  const w = Math.max(...xs) - left,
    h = Math.max(...ys) - bottom;
  const z = Math.min(w ? 400 / w : Infinity, h ? 135 / h : Infinity);
  const pts = data.nodes.map(([x, y]) => [260 + z * (x - left - w / 2), 138 - z * (y - bottom - h / 2)]);
  let art = "";
  for (const [i, j, a, b] of data.edges) {
    const [x, y] = pts[i],
      [X, Y] = pts[j];
    art += line(x, y, X, Y, "var(--member, #163e48)", 4);
    if (a || b) art += txt((x + X) / 2, (y + Y) / 2 - 16, fmt(a) + " → " + fmt(b) + " kN/m");
  }
  data.nodes.forEach(([, , s, fx, fy, M], i) => {
    const [x, y] = pts[i];
    if (s === 3) art += line(x - 6, y - 15, x - 6, y + 15, "var(--reaction, #14816e)", 6);
    else if (s)
      art +=
        '<g transform="translate(' +
        x +
        " " +
        y +
        ") rotate(" +
        (s === 4 ? 90 : 0) +
        ')">' +
        poly(
          [
            [0, 0],
            [-10, 16],
            [10, 16],
            [0, 0],
          ],
          "var(--reaction, #008578)",
          "var(--support, #cdf3e5)",
        ) +
        (s !== 1 ? line(-12, 20, 12, 20, "var(--reaction, #008578)") : "") +
        "</g>";
    const f = Math.hypot(fx, fy);
    if (f) {
      const a = x - (fx / f) * 40,
        b = y + (fy / f) * 40;
      art +=
        arrow(a, b, x - (fx / f) * 6, y + (fy / f) * 6, "var(--load, #b76522)") +
        txt(Math.max(40, Math.min(480, a)), b - 6, fmt(f) + " kN");
    }
    if (M) art += txt(x + 22, y + 36, fmt(M) + " kN·m");
    art +=
      '<circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="4" fill="var(--marker, #c49c52)"/>' +
      txt(x + 11, y - 7, nameOf(i), "start");
  });
  canvas.innerHTML = art;
  canvas.removeAttribute("hidden");
}
function openReview(data, note, id = "reviewPhoto") {
  validate(data);
  if (!data.edges.length) throw Error(T("هیچ عضوی خوانده نشد.", "No members identified."));
  proposal = data;
  photoSketch(data);
  const panel = $(id);
  const supports = en
    ? ["Free", "Pin", "Floor roller", "Fixed", "Wall roller"]
    : ["آزاد", "مفصل", "غلتک زمین", "گیردار", "غلتک دیوار"];
  const input = (n, attr) => '<input type="number" step="any" value="' + n + '" ' + attr + ">";
  const nodes = data.nodes.map((r, i) => [
    nameOf(i),
    ...r.map((v, k) =>
      k === 2
        ? '<select data-node="' +
          i +
          '" data-index="2">' +
          supports
            .map(
              (s, u) => '<option value="' + u + '" ' + (v === u ? "selected" : "") + ">" + s + "</option>",
            )
            .join("") +
          "</select>"
        : input(v, 'data-node="' + i + '" data-index="' + k + '"'),
    ),
  ]);
  const edges = data.edges.map(([a, b, q, p], i) => [
    nameOf(a) + " → " + nameOf(b),
    input(q, 'data-edge="' + i + '" data-index="2"'),
    input(p, 'data-edge="' + i + '" data-index="3"'),
  ]);
  panel.innerHTML =
    '<p class="sub">' +
    note +
    '</p><div class="editable">' +
    table(
      [T("گره", "Node"), "X (m)", "Y (m)", T("تکیه‌گاه", "Support"), "Fx (kN)", "Fy (kN)", "M (kN·m)"],
      nodes,
    ) +
    "</div>" +
    (data.kind === "truss"
      ? ""
      : "<details><summary>" +
        T("اعضا و بار گسترده", "Members and distributed loads") +
        '</summary><div class="editable">' +
        table([T("عضو", "Member"), "q₀ (kN/m)", "q₁ (kN/m)"], edges) +
        "</div></details>") +
    "<small>" +
    T(
      "راست، بالا و پادساعت‌گرد مثبت‌اند. جنس و مقطع از مدل فعلی گرفته می‌شوند.",
      "Right, up and counterclockwise are positive. Material and section come from the current sketch.",
    ) +
    '</small><div class="row"><button id="solvePhoto" class="primary">' +
    T("تأیید و حل مرحله‌به‌مرحله", "Confirm and solve step by step") +
    '</button><button id="editPhoto">' +
    T("انتقال به محیط رسم", "Open in sketch") +
    "</button></div>";
  function readEdits() {
    const d = clone(data);
    panel.querySelectorAll("[data-index]").forEach((el) => {
      const row = el.hasAttribute("data-node") ? d.nodes[el.dataset.node] : d.edges[el.dataset.edge];
      row[el.dataset.index] = el.value === "" ? NaN : Number(el.value);
    });
    if (d.kind === "beam" && d.nodes.some((r) => r[1] !== 0)) d.kind = "frame";
    validate(d);
    return d;
  }
  panel.querySelectorAll("[data-index]").forEach(
    (el) =>
      (el.oninput = () => {
        $("worked").replaceChildren();
        try {
          photoSketch(readEdits());
        } catch {
          $("sketchPreview").setAttribute("hidden","");
        }
      }),
  );
  $("solvePhoto").onclick = () => {
    try {
      proposal = readEdits();
      $("worked").innerHTML = stepsFor(proposal);
      $("worked").scrollIntoView({ block: "start" });
    } catch (e) {
      $("worked").textContent = e.message;
    }
  };
  $("editPhoto").onclick = () => {
    try {
      const d = readEdits();
      photoDialog.close();
      replace(d);
    } catch (e) {
      $("worked").textContent = e.message;
    }
  };
}
function stepsFor(data) {
  const r = solve(data),
    rows = data.nodes,
    loads = r.applied;
  const eq = (s) => '<div class="eq">' + s + "</div>";
  const step = (n, title, body) =>
    '<div class="step"><h3><b>' + n + "</b>" + title + "</h3>" + body + "</div>";
  const forces = rows.flatMap(([x, y, , a, b, M], i) =>
    a || b || M ? [nameOf(i) + ": (" + fmt(a) + ", " + fmt(b) + ") kN, M = " + fmt(M) + " kN·m"] : [],
  );
  data.edges.forEach(([i, j, a, b], k) => {
    if (!a && !b) return;
    const t = r.members[k],
      Q = (t.L * (a + b)) / 2;
    forces.push(
      nameOf(i) +
        " → " +
        nameOf(j) +
        ": Q = (" +
        fmt(a) +
        " + " +
        fmt(b) +
        ") × " +
        fmt(t.L) +
        " / 2 = " +
        fmt(Q) +
        " kN, M" +
        nameOf(i) +
        " = " +
        fmt((-t.L * t.L * (a + 2 * b)) / 6) +
        " kN·m",
    );
  });
  let html = step(
    1,
    T("جسم آزاد و برآیند بارها", "Free body and applied loads"),
    eq(
      forces.join("<br>") +
        "<br>Σ Fx = " +
        fmt(loads[0]) +
        " kN · Σ Fy = " +
        fmt(loads[1]) +
        " kN<br>Σ M₀ = Σ(x Fy − y Fx + M) = " +
        fmt(loads[2]) +
        " kN·m",
    ),
  );
  const supports = rows.map((n, i) => i).filter((i) => rows[i][2]);
  const A = supports.find((i) => rows[i][2] === 1),
    B = supports.find((i) => rows[i][2] === 2);
  let detail = "";
  if (supports.length === 2 && A !== undefined && B !== undefined && rows[A][0] !== rows[B][0]) {
    const arm = rows[B][0] - rows[A][0],
      M = loads[2] - rows[A][0] * loads[1] + rows[A][1] * loads[0];
    detail =
      T(
        "گشتاور را حول مفصل بگیرید تا دو واکنش آن حذف شوند. سپس تعادل قائم و افقی را بنویسید.",
        "Take moments about the pin to eliminate both reactions there, then sum vertical and horizontal forces.",
      ) +
      eq(
        "Σ M" +
          nameOf(A) +
          " = 0 → R" +
          nameOf(B) +
          "y = −(" +
          fmt(M) +
          ") / (" +
          fmt(arm) +
          ") = " +
          fmt(r.R[3 * B + 1]) +
          " kN<br>R" +
          nameOf(A) +
          "y = −(" +
          fmt(loads[1]) +
          ") − (" +
          fmt(r.R[3 * B + 1]) +
          ") = " +
          fmt(r.R[3 * A + 1]) +
          " kN<br>R" +
          nameOf(A) +
          "x = " +
          fmt(-loads[0]) +
          " kN",
      );
  } else if (supports.length === 1 && rows[supports[0]][2] === 3) {
    const i = supports[0],
      [x, y] = rows[i];
    detail = eq(
      "Rx = −(" +
        fmt(loads[0]) +
        ") kN, Ry = −(" +
        fmt(loads[1]) +
        ") kN<br>M" +
        nameOf(i) +
        " = −(" +
        fmt(loads[2]) +
        " − " +
        fmt(x) +
        " × (" +
        fmt(loads[1]) +
        ") + " +
        fmt(y) +
        " × (" +
        fmt(loads[0]) +
        ")) = " +
        fmt(r.R[3 * i + 2]) +
        " kN·m",
    );
  } else {
    detail =
      T(
        "سختی اعضا را در دستگاه کلی جمع می‌کنیم. جابه‌جایی مقید صفر است. پس از حل جابه‌جایی‌های آزاد، واکنش‌ها از اختلاف نیروی داخلی و خارجی به دست می‌آیند.",
        "Assemble global member stiffness. Set restrained motion to zero, solve free displacements and subtract applied forces from the internal forces.",
      ) +
      eq("Kff uf = Ff &nbsp; → &nbsp; R = K u − F") +
      table(
        [T("گره", "Joint"), "ux (mm)", "uy (mm)"],
        rows.map((_, i) => [nameOf(i), 1000 * r.u[3 * i], 1000 * r.u[3 * i + 1]]),
      );
  }
  html += step(2, T("محاسبه واکنش‌ها", "Solve reactions"), detail);
  const tr = data.kind === "truss";
  let work = tr
    ? T(
        "کشش را مثبت بگیرید. در هر گره تصویر نیروی اعضا را با بار و واکنش جمع کنید. این معادلات باید صفر شوند.",
        "Assume tension positive. At each joint sum member projections, applied forces and reactions. Both equations must balance.",
      )
    : T(
        "برای هر عضو، x را از گره اول بگیرید. انتگرال منفی بار، تغییر برش و انتگرال برش، تغییر لنگر است.",
        "Measure x from each member start. Integrate negative loading for shear and shear for bending moment.",
      );
  if (tr) {
    rows.forEach((row, i) => {
      const terms = [[], []];
      r.members.forEach((part, k) => {
        if (part.i !== i && part.j !== i) return;
        const sign = part.i === i ? 1 : -1;
        [part.c, part.s].forEach((v, d) => {
          if (Math.abs(v) > 1e-10)
            terms[d].push("(" + fmt(sign * v) + ") N" + nameOf(part.i) + nameOf(part.j));
        });
      });
      work += eq(
        nameOf(i) +
          " : " +
          terms
            .map(
              (ls, d) =>
                "Σ F" +
                ["x", "y"][d] +
                " = " +
                [fmt(row[3 + d] + r.R[3 * i + d]), ...ls].join(" + ") +
                " = 0",
            )
            .join("<br>"),
      );
    });
  } else {
    r.members.forEach((part, k) => {
      const [, , a, b] = data.edges[k],
        s = (b - a) / part.L,
        t = part.at(0);
      work += eq(
        nameOf(part.i) +
          " → " +
          nameOf(part.j) +
          " &nbsp; 0 ≤ x ≤ " +
          fmt(part.L) +
          " m<br>V(x) = " +
          fmt(t.V) +
          " − (" +
          fmt(a) +
          ") x − (" +
          fmt(s / 2) +
          ") x²<br>M(x) = " +
          fmt(t.M) +
          " + (" +
          fmt(t.V) +
          ") x − (" +
          fmt(a / 2) +
          ") x² − (" +
          fmt(s / 6) +
          ") x³",
      );
    });
  }
  html += step(3, T("محاسبه نیروهای داخلی", "Internal forces"), work);
  html += step(
    4,
    T("جواب و کنترل تعادل", "Results and equilibrium check"),
    answer(data) +
      eq(
        ["Σ Fx", "Σ Fy", "Σ M₀"]
          .map(
            (t, i) =>
              t +
              " = " +
              fmt(loads[i]) +
              " + (" +
              fmt(r.support[i]) +
              ") = " +
              fmt(loads[i] + r.support[i]),
          )
          .join("<br>"),
      ),
  );
  return html;
}
