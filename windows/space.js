"use strict";
function spaceExample(kind) {
  const frame = kind === "frame3";
  const nodes = frame
    ? [
        [0, 0, 0],
        [4, 0, 0],
        [4, 3, 0],
        [0, 3, 0],
        [0, 0, 3],
        [4, 0, 3],
        [4, 3, 3],
        [0, 3, 3],
      ]
    : [
        [-2, -1, 0],
        [2, -1, 0],
        [0, 2, 0],
        [0, 0, 3],
      ];
  const edges = frame
    ? [
        [0, 4],
        [1, 5],
        [2, 6],
        [3, 7],
        [4, 5],
        [5, 6],
        [6, 7],
        [7, 4],
      ]
    : [
        [0, 3],
        [1, 3],
        [2, 3],
      ];
  const data = {
    kind,
    edges,
    nodes: nodes.map((x) => x.concat(0, 0, 0, 0, 0, 0)),
    fixed: nodes.map((x) => Array(frame ? 6 : 3).fill(+(x[2] === 0))),
    section: [200, 50, 8000, 6000, 77, 9000],
  };
  data.nodes[frame ? 6 : 3].splice(3, 3, 2, -3, -12);
  return data;
}
function validateSpace(v) {
  const finite = (row, n) => Array.isArray(row) && row.length === n && row.every(Number.isFinite);
  const d = v.kind === "frame3" ? 6 : 3;
  if (
    !["frame3", "truss3"].includes(v.kind) ||
    !finite(v.section, 6) ||
    v.section.some((x) => x <= 0) ||
    !Array.isArray(v.nodes) ||
    v.nodes.length < 1 ||
    v.nodes.length > 100 ||
    !v.nodes.every((r) => finite(r, 9) && (d === 6 || !r.slice(6).some(Boolean))) ||
    !Array.isArray(v.fixed) ||
    v.fixed.length !== v.nodes.length ||
    !v.fixed.every((r) => finite(r, d) && r.every((x) => x === 0 || x === 1)) ||
    !Array.isArray(v.edges) ||
    v.edges.length > 300 ||
    !v.edges.every(
      (r) => finite(r, 2) && r.every((i) => Number.isInteger(i) && i >= 0 && i < v.nodes.length) && r[0] !== r[1],
    )
  )
    throw Error("Invalid model");
  const out={ kind: v.kind, nodes: v.nodes, edges: v.edges, section: v.section, fixed: v.fixed };
  if(matchingProfile(v))out.profile=v.profile;
  return out;
}
(() => {
  const d = panel("spaceDialog", T("تحلیل سه‌بعدی", "3D analysis"));
  let data = spaceExample("truss3"),
    current = 3,
    result = null,
    modalResult = null,
    modeIndex = 0,
    density3 = 7850,
    count3 = 6,
    startNode = null,
    version = 0,
    dirty3 = false;
  let yaw = -0.56,
    pitch = 0.38;
  const frame = () => data.kind === "frame3";
  const remember = () => sessionStorage.setItem("mechfem.space", JSON.stringify({ data, current, dirty3 }));
  try {
    const raw = JSON.parse(sessionStorage.getItem("mechfem.space"));
    if (raw) {
      data = validateSpace(raw.data);
      current = raw.current;
      dirty3 = raw.dirty3;
    }
  } catch {}
  window.addEventListener("beforeunload", (e) => {
    if (dirty3 && !window.switching) {
      e.preventDefault();
      e.returnValue = "";
    }
  });
  const availableMotion3=()=>Boolean(d.open&&!document.hidden&&(result||modalResult)&&$("showMoved")?.checked);
  const playback3=createDeformationPlayback(()=>draw3(),availableMotion3,()=>+$("speed3").value,()=>Boolean(modalResult));
  const stopMotion3=()=>playback3.stop();
  d.addEventListener("close",()=>{stopMotion3();if($("spacePlot"))draw3();});
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&playback3.running()){stopMotion3();draw3();}});
  function invalidate() {
    stopMotion3();
    version++;
    dirty3 = true;
    localDrafts.record("space",data);
    result = modalResult = null;
    $("spaceOut").replaceChildren();
    $("spaceStatus").textContent = "";
    remember();
    draw3();
  }
  function message(s) {
    $("spaceStatus").textContent = s;
  }
  function switchModel(next) {
    if (dirty3 && !confirm(T("تغییرات ذخیره‌نشده‌ی مدل سه‌بعدی کنار گذاشته شود؟", "Discard unsaved 3D changes?")))
      return;
    stopMotion3();
    data = next;
    current = Math.max(
      0,
      data.nodes.findIndex((row) => row.slice(3).some(Boolean)),
    );
    dirty3 = false;
    startNode = null;
    result = modalResult = null;
    version++;
    yaw = -0.56;
    pitch = 0.38;
    remember();
    layout();
  }
  let renderSolid, queued=false;
  function updateProfilePreview(profile) {
    const box=$("profilePreview3");const name=profile?.name||"custom";
    if(box.dataset.profile===name)return;box.dataset.profile=name;
    if(!profile){box.textContent=T("مقطع دلخواه: هندسه مقطع مشخص نیست.","Custom properties: section geometry is unspecified.");return;}
    const {loops}=nominalProfileGeometry(profile),scale=110000/Math.max(profile.h_mm,profile.b_mm);
    const d=loops.map(loop=>"M"+loop.map(([y,z])=>[85+y*scale,70-z*scale].join(",")).join(" L")+" Z").join(" ");
    box.innerHTML=`<svg viewBox="0 0 170 140" role="img" aria-label="Nominal section profile"><path d="${d}" fill-rule="evenodd" fill="var(--accent,#13837b)" stroke="currentColor" stroke-width="1"/></svg><small dir="ltr">${profile.name} · ${profile.h_mm} × ${profile.b_mm} mm</small><p class="sub">${T("ابعاد اسمی؛ گوشه‌ها و شیب نورد ساده‌سازی شده‌اند.","Nominal dimensions; rolled radii and taper are simplified.")}</p>`;
  }
  function draw3() {
    if(!availableMotion3()&&playback3.running())stopMotion3();
    $("motionControls3").hidden=!(result||modalResult);
    $("play3").disabled=!$("showMoved").checked;
    $("play3").setAttribute("aria-pressed",playback3.running());
    $("play3").textContent=playback3.running()?T("توقف پخش","Stop playback"):T("پخش تغییرشکل","Play deformation");
    $("scaleMode3").disabled=Boolean(modalResult);
    $("scale3").disabled=!modalResult&&$("scaleMode3").value!=="custom";
    $("stressMode3").disabled=!result;
    const stressView=Boolean(result&&$("stressMode3").value==="stress");
    const profile=matchingProfile(data);updateProfilePreview(profile);
    $("solid").disabled=stressView;
    const graph = $("spacePlot");
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      a = Math.cos(pitch),
      b = Math.sin(pitch);
    const project = ([x, y, z]) => [c * x - s * y, b * (s * x + c * y) - a * z];
    const xyz = data.nodes.map(project);
    const bounds = [0, 1].map((j) => {
      const v = xyz.map((r) => r[j]);
      return [Math.min(...v), Math.max(...v)];
    });
    const scale = Math.min(
      495 / Math.max(1e-8, bounds[0][1] - bounds[0][0]),
      245 / Math.max(1e-8, bounds[1][1] - bounds[1][0]),
    );
    const pts = xyz.map((q) =>
      q.map((x, j) => (j ? 195 : 335) + (x - (bounds[j][0] + bounds[j][1]) / 2) * scale),
    );
    const accent = "var(--curve,#118075)",
      cold = "var(--tension,#216bc4)",
      warm = "var(--load,#cc5918)";
    const depth = data.nodes.map(([x,y,z])=>scale*(a*(s*x+c*y)+b*z));
    const center = (Math.max(...depth)+Math.min(...depth))/2;
    const active = !stressView && $("solid").checked && renderSolid?.(data,result,pts,depth.map(v=>v-center),scale,{profile,project,signature:[yaw,pitch],depthProject:([x,y,z])=>a*(s*x+c*y)+b*z});
    $("gpu").hidden = !active;
    $("profileView3").textContent=active==="profile"?T("هندسه اسمی مقطع با ابعاد واقعی؛ بدون جزئیات اتصال.","Nominal profile geometry at physical dimensions; connection details omitted."):
      active?T("شکل گرد نمایشی است؛ هندسه مقطع معلوم نیست.","Illustrative round rendering; section geometry is not shown."):
      profile?(stressView?T("نمای تنش خطی است؛ برای هندسه مقطع نمای علامت نیرو را انتخاب کنید.","Stress uses wireframe; choose force-sign view for profile rendering."):T("مقطع اسمی انتخاب شده؛ برای نمایش سه‌بعدی WebGL را فعال کنید.","Nominal profile selected; enable WebGL for 3D geometry.")):"";
    const stressPeak=result?Math.max(0,...result.stress.map(Math.abs))/1e6:0;
    const stressColor3=x=>"hsl("+(160-150*x/(stressPeak||1))+",75%,var(--stress-lightness,40%))";
    let html = "";
    ["X", "Y", "Z"].forEach((v, i) => {
      const [x, y] = project([+(i === 0), +(i === 1), +(i === 2)]);
      html +=
        arrow(47, 338, 47 + x * 34, 338 + y * 34, [warm, accent, cold][i]) + txt(47 + x * 48, 342 + y * 48, v);
    });
    for (const [k, [i, j]] of data.edges.entries()) {
      const color = stressView ? stressColor3(Math.abs(result.stress[k])/1e6) : !result
        ? "var(--member,#23405b)"
        : Math.abs(result.axial[k]) < 1e-5
          ? "#8795a7"
          : result.axial[k] > 0
            ? cold
            : warm;
      html += line(...pts[i], ...pts[j], color, 4, active ? 'class="underlay"' : "");
    }
    $("motionScale3").textContent="";
    const moved = modalResult ? modalResult.shapes[modeIndex] : result?.u;
    if (moved && $("showMoved").checked) {
      const mag = Math.max(...moved.map((r) => Math.hypot(...r.slice(0, 3))));
      const custom=$("scale3").valueAsNumber,phase=playback3.phase();
      const magnification=modalResult
        ? (Number.isFinite(custom)&&custom>=0&&custom<=1000000?custom:1)
        : deformationMagnification(mag,scale,29,$("scaleMode3").value,custom);
      $("motionScale3").textContent=modalResult?"×"+fmt(magnification)+" auto · "+fmt(100*phase)+"%":"×"+fmt(magnification)+" · "+fmt(100*phase)+"%";
      if (mag > 1e-16) {
        const pxFactor=modalResult?29*magnification/mag:scale*magnification;
        const shifted = moved.map((v, i) => project(v).map((x, j) => pts[i][j] + x*pxFactor*phase));
        for (const [i, j] of data.edges)
          html += line(...shifted[i], ...shifted[j], accent, 2, 'stroke-dasharray="5 4" data-moved="true"');
      }
    }
    pts.forEach(([x, y], i) => {
      if (frame() && data.fixed[i].every(Boolean)) {
        html += line(x - 13, y + 9, x + 13, y + 9, accent, 4);
        for (let j = -10; j <= 10; j += 5) html += line(x + j, y + 10, x + j - 4, y + 16, accent, 1.5);
      } else if (data.fixed[i].some(Boolean))
        html += poly(
          [
            [x, y],
            [x - 10, y + 15],
            [x + 10, y + 15],
            [x, y],
          ],
          accent,
          "var(--support,#caede7)",
        );
      const load = data.nodes[i].slice(3, 6),
        f = Math.hypot(...load);
      if (f > 0 && !modalResult) {
        const [dx, dy] = project(load).map((q) => q / f);
        html +=
          arrow(x - 56 * dx, y - 56 * dy, x - 8 * dx, y - 8 * dy, warm) +
          txt(x - 60 * dx, y - 60 * dy - 5, fmt(f) + " kN");
      }
      if (i === current || i === startNode)
        html += '<circle cx="' + x + '" cy="' + y + '" r="14" fill="#f0bc6166"/>';
      html +=
        `<circle cx="${x}" cy="${y}" r="7" fill="var(--joint,white)" stroke="${i === current ? warm : accent}" stroke-width="3" data-node="${i}"/>` +
        txt(x + 13, y - 9, nameOf(i), "start");
    });
    if(stressView){
      html+='<g id="stressLegend3"><rect x="454" y="12" width="211" height="57" rx="4" fill="var(--joint,white)" opacity=".93"/>'+txt(460,25,"|σ axial| (MPa)","start");
      for(let k=0;k<5;k++)html+='<rect x="'+(460+40*k)+'" y="32" width="40" height="10" fill="'+stressColor3(stressPeak*k/4)+'"/>';
      html+=txt(460,57,"0","start")+txt(660,57,fmt(stressPeak),"end")+"</g>";
    }
    graph.innerHTML = html;
    $("spaceCount").textContent =
      data.nodes.length + T(" گره • ", " nodes • ") + data.edges.length + T(" عضو", " members");
  }
  function options(n) {
    return data.nodes
      .map((_, i) => `<option value="${i}" ${i === n ? "selected" : ""}>${nameOf(i)}</option>`)
      .join("");
  }
  function editNode() {
    const dims = frame() ? 6 : 3,
      labels = ["X", "Y", "Z", "Fx", "Fy", "Fz", "Mx", "My", "Mz"];
    $("nodeList").innerHTML = options(current);
    $("nodeFields").innerHTML = data.nodes[current]
      .slice(0, 3 + dims)
      .map(
        (x, i) =>
          `<label>${labels[i]} (${i < 3 ? "m" : i < 6 ? "kN" : "kN·m"})<input type="number" step="any" data-axis="${i}" value="${x}"></label>`,
      )
      .join("");
    $("fixFields").innerHTML = data.fixed[current]
      .map(
        (x, i) =>
          `<label><input type="checkbox" data-restraint="${i}" ${x ? "checked" : ""}> ${["X", "Y", "Z", "Rx", "Ry", "Rz"][i]}</label>`,
      )
      .join("");
    $("first3").innerHTML = options(current);
    $("second3").innerHTML = options((current + 1) % data.nodes.length);
    $("removeNode").disabled = data.nodes.length === 1;
    $("edgeList").innerHTML = data.edges
      .map((e, i) => `<option value="${i}">${i + 1} · ${memberName(e)}</option>`)
      .join("");
    $("removeEdge").disabled = !data.edges.length;
    draw3();
  }
  function connect(i, j) {
    if (i === j || data.edges.length >= 300 || data.edges.some((e) => e.includes(i) && e.includes(j))) {
      message(
        T(
          "دو گره مجزا و بدون اتصال قبلی انتخاب کنید. حداکثر ۳۰۰ عضو.",
          "Choose two distinct, unconnected nodes. Limit 300 members.",
        ),
      );
      return;
    }
    data.edges.push([i, j]);
    invalidate();
    editNode();
    $("edgeList").value = data.edges.length - 1;
  }
  function layout() {
    d.innerHTML =
      closeButton +
      `<h2>${T("تحلیل سه‌بعدی سازه", "3D structural analysis")}</h2>
    <div class="row"><button id="tripod" class="${frame() ? "" : "active"}">${T("خرپای فضایی", "Space truss")}</button>
    <button id="portal" class="${frame() ? "active" : ""}">${T("قاب فضایی", "Space frame")}</button>
    <span class="spacer"></span><button id="blank3">${T("مدل خالی", "New model")}</button><button id="import3">${T("باز کردن", "Open")}</button><input type="file" accept=".mfem,.json" id="read3" hidden>
    <button id="export3">${T("ذخیره", "Save")} .mfem</button><button id="abaqus3">Abaqus INP</button>
    <button id="run3" class="action">${T("حل سه‌بعدی", "Solve 3D")}</button></div>
    <div class="row"><label>${T("چگالی (kg/m³)", "Density (kg/m³)")} <input id="rho3" type="number" min="0.000001" step="any" required value="${density3}"></label>
    <label>${T("حداکثر مود", "Maximum modes")} <input id="count3" type="number" min="1" max="12" step="1" required value="${count3}"></label>
    <button id="modal3" class="action">${T("تحلیل مودال سه‌بعدی", "3D modal analysis")}</button></div>
    <p class="sub">${T("ارتعاش آزاد خطی، بدون اثر بارهای استاتیکی؛ برای همگرایی اعضا را تقسیم کنید.", "Linear free vibration, without static prestress; refine members and check convergence.")}</p>
    <div class="spaceLayout"><section class="step">
      <div class="row"><strong>${T("گره", "Node")}</strong><select id="nodeList"></select><button id="addNode">+ ${T("گره", "Node")}</button><button class="danger" id="removeNode">${T("حذف", "Delete")}</button></div>
      <div id="nodeFields" class="fields triple" dir="ltr"></div>
      <small>${T("راستاهای مهارشده", "Restrained directions")}</small><div dir="ltr" class="row" id="fixFields"></div>
      <details><summary>${T("جنس و مقطع مشترک", "Material & section")}</summary>
      <div class="fields" dir="ltr">${["E (GPa)", "A (cm²)", "Iy (cm⁴)", "Iz (cm⁴)", "G (GPa)", "J (cm⁴)"]
        .slice(0, frame() ? 6 : 2)
        .map(
          (l, i) =>
            `<label>${l}<input data-prop="${i}" type="number" min="0" step="any" value="${data.section[i]}"></label>`,
        )
        .join("")}</div><div id="profilePreview3"></div><button id="catalog3">${T("کتابخانه مقاطع و مواد","Section & material library")}</button><button id="units3">${T("واحدها","Units")}</button></details>
      <div class="row"><select id="first3"></select> ↔ <select id="second3"></select><button id="addEdge">+ ${T("عضو", "Member")}</button></div>
      <div class="row"><select id="edgeList" dir="ltr"></select><button id="removeEdge" class="danger">${T("حذف عضو", "Remove member")}</button></div></section>
      <div><div class="row"><span class="tag" id="spaceCount"></span><span class="spacer"></span><label><input type="checkbox" id="solid"> WebGL</label><button id="join3">${T("رسم عضو", "Draw member")}</button><button id="reset3">${T("نمای اولیه", "Reset view")}</button></div>
      <div class="viewport"><canvas id="gpu" hidden width="1340" height="784"></canvas>
      <svg id="spacePlot" viewBox="0 0 670 392" aria-label="3D"></svg>
      <div id="cube" dir="ltr">
        <button data-face="xy">XY</button><button data-face="xz">XZ</button><button data-face="yz">YZ</button>
      </div></div>
      <label><input id="showMoved" type="checkbox" checked> ${T("خط‌چین سبز، اتصال گره‌های جابه‌جا شده", "Green dashes join displaced nodes")}</label>
      <div class="row" id="motionControls3" hidden>
      <label>${T("مقیاس تغییرشکل","Deformation scale")} <select id="scaleMode3"><option value="auto">${T("خودکار","Auto")}</option><option value="real">${T("واقعی","Actual")} ×1</option><option value="custom">${T("دلخواه","Custom")}</option></select></label>
      <label>× <input id="scale3" type="number" min="0" max="1000000" step="any" value="10" disabled></label>
      <label>${T("سرعت پخش","Playback speed")} <select id="speed3"><option value="0.25">0.25</option><option value="0.5" selected>0.5</option><option value="1">1</option><option value="2">2</option></select> Hz</label>
      <button id="play3" aria-pressed="false">${T("پخش تغییرشکل","Play deformation")}</button><small id="motionScale3" dir="ltr"></small>
      <label>${T("رنگ اعضا","Member colors")} <select id="stressMode3"><option value="axial">${T("علامت نیروی محوری","Axial force sign")}</option><option value="stress">${T("بزرگی تنش محوری","Direct stress magnitude")}</option></select></label>
      <small>${T("نمایش، نه تحلیل زمانی؛ مقیاس مود فیزیکی نیست.","Display, not time analysis; modal scale is nonphysical.")}</small></div>
      <p class="sub" id="profileView3"></p><p class="sub" id="spaceTip"></p></div></div>
      <p role="status" class="error" id="spaceStatus"></p><div id="spaceOut"></div>`;
    $("blank3").onclick = () =>
      switchModel({
        kind: data.kind,
        nodes: [Array(9).fill(0)],
        fixed: [Array(frame() ? 6 : 3).fill(1)],
        edges: [],
        section: data.section.slice(),
        ...(data.profile?{profile:data.profile}:{})
      });
    $("abaqus3").onclick=()=>showAbaqusExport(data);
    $("units3").onclick=()=>showEngineeringUnits({model:data,density:density3,onApply:r=>{data=validateSpace(r.model);density3=r.density;invalidate();layout();}});
    $("catalog3").onclick=()=>showEngineeringCatalog({mode:data.kind,section:data.section,onApply:r=>{
      data.section=r.section;if(r.profile)data.profile=r.profile;if(r.density!==null)density3=r.density;invalidate();layout();
    }});
    $("tripod").onclick = () => switchModel(spaceExample("truss3"));
    $("portal").onclick = () => switchModel(spaceExample("frame3"));
    $("nodeList").onchange = (e) => {
      current = +e.target.value;
      editNode();
    };
    $("addNode").onclick = () => {
      if (data.nodes.length >= 100) {
        message(T("حداکثر ۱۰۰ گره.", "Limit 100 nodes."));
        return;
      }
      const [x, y, z] = data.nodes[current];
      current = data.nodes.length;
      data.nodes.push([x + 1, y, z, 0, 0, 0, 0, 0, 0]);
      data.fixed.push(Array(frame() ? 6 : 3).fill(0));
      invalidate();
      editNode();
    };
    $("removeNode").onclick = () => {
      if (!confirm(T("گره و اعضای متصل به آن حذف شوند؟", "Delete this node and its connected members?"))) return;
      data.nodes.splice(current, 1);
      data.fixed.splice(current, 1);
      startNode = null;
      data.edges = data.edges
        .filter((e) => !e.includes(current))
        .map((e) => e.map((n) => (n > current ? n - 1 : n)));
      current = Math.min(data.nodes.length - 1, current);
      invalidate();
      editNode();
    };
    d.oninput = (e) => {
      const el = e.target,
        { axis, prop, restraint } = el.dataset;
      if (axis !== undefined || prop !== undefined) {
        const valid = Number.isFinite(el.valueAsNumber) && (prop === undefined || el.valueAsNumber > 0);
        el.setCustomValidity(valid ? "" : T("مقدار معتبر وارد کنید.", "Enter a valid value."));
        if (valid) {
          if (axis !== undefined) data.nodes[current][+axis] = el.valueAsNumber;
          else {data.section[+prop] = el.valueAsNumber;if(data.profile&&!matchingProfile(data))delete data.profile;}
        }
        invalidate();
      } else if (restraint !== undefined) {
        data.fixed[current][+restraint] = +el.checked;
        invalidate();
      }
    };
    for (const id of ["rho3","count3"]) $(id).oninput = () => {
      version++;
      if ($(id).checkValidity()) {
        if(id === "rho3") density3 = $(id).valueAsNumber;
        else count3 = $(id).valueAsNumber;
      }
      if (modalResult) { modalResult = null; $("spaceOut").replaceChildren(); draw3(); }
      message("");
    };
    $("showMoved").onchange = draw3;
    $("scaleMode3").onchange=draw3;
    $("scale3").oninput=draw3;
    $("stressMode3").onchange=draw3;
    $("play3").onclick=()=>playback3.toggle();
    $("addEdge").onclick = () => connect(+$("first3").value, +$("second3").value);
    $("removeEdge").onclick = () => {
      data.edges.splice(+$("edgeList").value, 1);
      invalidate();
      editNode();
    };
    $("reset3").onclick = () => {
      yaw = -0.56;
      pitch = 0.38;
      draw3();
    };
    const tip = () => {
      $("spaceTip").textContent = $("join3").classList.contains("active")
        ? T("برای اتصال روی دو گره کلیک کنید.", "Click two nodes to connect them.")
        : T(
            "برای چرخش، ماوس را بکشید. برای ویرایش، گره را انتخاب کنید.",
            "Drag to orbit. Select a joint to edit its location, loads and restraints.",
          );
    };
    $("join3").onclick = () => {
      startNode = null;
      $("join3").classList.toggle("active");
      draw3();
      tip();
    };
    const g = $("spacePlot");
    renderSolid=null;
    $("solid").onchange=()=>{
      if($("solid").checked&&!renderSolid)renderSolid=memberRenderer($("gpu"));
      if(!renderSolid){
        $("solid").checked=false;
        message(T("WebGL در دسترس نیست. نمایش خطی فعال است.","WebGL is unavailable. Using wireframe."));
      }
      draw3();
    };
    $("gpu").onwebglcontextlost=()=>{$("solid").checked=false;draw3()};
    $("cube").onclick=e=>{
      if(!e.target.dataset.face)return;
      [yaw,pitch]={xy:[0,-Math.PI/2],xz:[0,0],yz:[-Math.PI/2,0]}[e.target.dataset.face];
      draw3();
    };
    let drag = null;
    g.onpointerdown = (e) => {
      if (e.target.dataset.node !== undefined) {
        const i = +e.target.dataset.node;
        if ($("join3").classList.contains("active")) {
          if (startNode === null) startNode = i;
          else {
            const from = startNode;
            startNode = null;
            connect(from, i);
          }
        }
        current = i;
        editNode();
        return;
      }
      g.setPointerCapture(e.pointerId);
      drag = [e.clientX, e.clientY, yaw, pitch];
    };
    g.onpointermove = (e) => {
      if (drag) {
        yaw = drag[2] + (e.clientX - drag[0]) * 0.009;
        pitch = Math.max(-1.5, Math.min(1.5, drag[3] + (e.clientY - drag[1]) * 0.009));
        if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;draw3()})}
      }
    };
    g.onlostpointercapture =
      g.onpointerup =
      g.onpointercancel =
        () => {
          drag = null;
        };
    function valid() {
      const bad = d.querySelector("input:invalid");
      if (!bad) return true;
      if (bad.closest("details")) bad.closest("details").open = true;
      bad.reportValidity();
      return false;
    }
    $("export3").onclick = () => {
      if (valid()) {
        const snapshot = JSON.stringify(data);
        downloadFile("MechFEM-3D.mfem", encodeProject(data), "application/json", () => {
          if (JSON.stringify(data) === snapshot) {
            dirty3 = false;
            remember();
          }
        });
      }
    };
    $("import3").onclick = () => $("read3").click();
    $("read3").onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        if (file.size > 500000) throw Error();
        switchModel(validateSpace(decodeProject(await file.text())));
      } catch {
        message(T("فایل سه‌بعدی معتبر نیست.", "Invalid 3D model file."));
      }
      e.target.value = "";
    };
    $("run3").onclick = async () => {
      if (!valid()) return;
      if (!data.edges.length) {
        message(T("حداقل یک عضو اضافه کنید.", "Add a member first."));
        return;
      }
      stopMotion3();
      const id = ++version;
      message(T("در حال حل…", "Solving…"));
      try {
        const r = await engine({ action: "space", model: data });
        if (id !== version) return;
        modalResult = null;
        result = r;
        message("");
        results3();
        draw3();
      } catch (e) {
        if (id === version) message(e.message);
      }
    };
    $("modal3").onclick = async () => {
      if (!valid()) return;
      if (!data.edges.length) {
        message(T("حداقل یک عضو اضافه کنید.", "Add a member first."));
        return;
      }
      const id = ++version;
      result = modalResult = null;
      $("spaceOut").replaceChildren();
      draw3();
      message(T("در حال حل…", "Solving…"));
      try {
        const r = await engine({action:"space_modal", model:data, rho:density3, count:count3});
        if (id !== version) return;
        modalResult = r;
        $("scale3").value=1;
        modeIndex = 0;
        message("");
        modalResults3();
        draw3();
      } catch(e) { if(id === version) message(e.message); }
    };
    const spatialLayout=d.querySelector(".spaceLayout");
    attachSplitLayout({container:spatialLayout,sidebar:spatialLayout.querySelector("section"),
      toolbar:$("spaceCount").parentElement,key:"spatial",minimum:238,defaultWidth:340,redraw:draw3});
    tip();
    editNode();
    if (modalResult) modalResults3();
    else if (result) results3();
  }
  function modalResults3() {
    const {hz, shapes} = modalResult;
    $("spaceOut").innerHTML = `<div class="row"><h3>${T("فرکانس طبیعی (Hz)", "Natural frequencies (Hz)")}</h3>
      <label>${T("مود", "Mode")} <select id="spaceMode">${hz.map((v,i)=>`<option value="${i}">${i+1} · ${fmt(v)} Hz</option>`).join("")}</select></label>
      <button id="modalReport3">${T("گزارش","Report")}</button><button id="modalCsv3">CSV ↓</button></div>
      <div dir="ltr" class="scrollTable" id="spaceHz">${table(["Mode", "Hz"], hz.map((v,i)=>[i+1,v]))}</div>
      <p>${T("شکل مود نرمال‌شده نسبت به جرم است، نه جابه‌جایی واقعی. مود پیچشی ممکن است فقط مؤلفه دورانی داشته باشد.", "Modes are mass-normalized, not physical displacements. Pure torsional modes may have only rotational components.")}</p>
      <div dir="ltr" class="scrollTable" id="spaceShape"></div>`;
    const modeColumns = ["Node","Ux","Uy","Uz",...(frame()?["Rx","Ry","Rz"]:[])];
    const rows = i => shapes[i].map((r,j)=>[nameOf(j),...r]);
    const selectMode = () => {
      stopMotion3();
      modeIndex = +$("spaceMode").value;
      $("spaceShape").innerHTML = table(modeColumns,rows(modeIndex));
      draw3();
    };
    $("spaceMode").value=modeIndex;
    $("spaceMode").onchange=selectMode;
    $("modalReport3").onclick=()=>{stopMotion3();draw3();return analysisReport("spatial-modes",{
      title:T("ارتعاش آزاد سه‌بعدی","3D free vibration"),model:data,
      inputs:[["Density (kg/m³)",density3],["E (GPa)",data.section[0]],["A (cm²)",data.section[1]],...(data.profile?[["Nominal profile",data.profile]]:[]),...(frame()?[["Iy (cm⁴)",data.section[2]],["Iz (cm⁴)",data.section[3]],["G (GPa)",data.section[4]],["J (cm⁴)",data.section[5]]]:[])],
      steps:["K φ = ω² M φ   ·   φᵀ M φ = 1   ·   f = ω/(2π)",T("شکل مود نرمال‌شده نسبت به جرم است، نه جابه‌جایی فیزیکی.","Mode shapes are mass-normalized, not physical displacements.")],
      checks:[["Selected mode",modeIndex+1],["Selected frequency (Hz)",hz[modeIndex]],["Translation overlay",$("showMoved").checked?"Enabled":"Disabled"],["Display scale (relative to auto)",$("scale3").valueAsNumber]],
      sections:[["Geometry",T("هندسه و قیود","Geometry and restraints"),["Node","X (m)","Y (m)","Z (m)","Fixed"],data.nodes.map((p,i)=>[nameOf(i),...p.slice(0,3),["X","Y","Z","Rx","Ry","Rz"].filter((_,j)=>data.fixed[i][j]).join(" ")||"—"])],
        ["Connectivity",T("اتصال اعضا","Member connectivity"),["Member","From","To"],data.edges.map(([a,b],i)=>[i+1,nameOf(a),nameOf(b)])],
        ["Frequencies",T("فرکانس طبیعی","Natural frequencies"),["Mode","Hz"],hz.map((v,i)=>[i+1,v])],
        ["Selected mode",T("شکل مود انتخاب‌شده","Selected mode shape"),modeColumns,rows(modeIndex)],
        ["All modes",T("مولفه‌های همه مودها","All mode components"),["Mode","Node","Component","Mass-normalized value"],shapes.flatMap((_,i)=>rows(i).flatMap(([node,...values])=>values.map((v,j)=>[i+1,node,modeColumns[j+1],v]))) ]],
      note:T("ارتعاش آزاد حول وضعیت خطی؛ بدون پاسخ اجباری یا تأیید ایمنی.","Linear free vibration; no forced response or safety approval."),
      figures:[["#spacePlot",T("هندسه و نمایش بزرگ‌نمایی‌شده مود در صورت فعال بودن","Geometry and magnified mode overlay if enabled")]]
    });};
    $("modalCsv3").onclick=()=>downloadFile("MechFEM-3D-modes.csv",
      "\ufeff"+[["Mode","Hz"],...hz.map((v,i)=>[i+1,v]),[],["Selected mode",modeIndex+1],modeColumns,...rows(modeIndex)].map(r=>r.join(",")).join("\n"),"text/csv");
    selectMode();
  }
  function results3() {
    stopMotion3();
    $("scale3").value=10;
    const { u, reactions, axial, stress, ends } = result;
    const peak = Math.max(...u.map((row) => Math.hypot(...row.slice(0, 3)))) * 1000;
    const tables = [
      [
        ["Node", "Ux (mm)", "Uy (mm)", "Uz (mm)", ...(frame() ? ["Rx (rad)", "Ry (rad)", "Rz (rad)"] : [])],
        u.map((row, i) => [nameOf(i), ...row.map((x, j) => (j < 3 ? x * 1000 : x))]),
      ],
      [
        ["Node", "Fx (kN)", "Fy (kN)", "Fz (kN)", ...(frame() ? ["Mx (kN·m)", "My (kN·m)", "Mz (kN·m)"] : [])],
        reactions.map((row, i) => [nameOf(i), ...row.map((x) => x / 1000)]),
      ],
      [
        ["Member", "N (kN)", "N/A (MPa)"],
        axial.map((x, i) => [memberName(data.edges[i]), x / 1000, stress[i] / 1e6]),
      ],
    ];
    if (frame())
      tables.push([
        ["Member", "End", "Fx (kN)", "Fy (kN)", "Fz (kN)", "Mx (kN·m)", "My (kN·m)", "Mz (kN·m)"],
        ends.flatMap((r, i) =>
          [0, 1].map((j) => [
            memberName(data.edges[i]),
            nameOf(data.edges[i][j]),
            ...r.slice(6 * j, 6 * j + 6).map((x) => x / 1000),
          ]),
        ),
      ]);
    const labels = [
      T("جابه‌جایی گره‌ها", "Nodal displacement"),
      T("واکنش‌ها", "Reactions"),
      T("محوری و تنش مستقیم", "Axial force & direct stress"),
      T("نیروهای انتهایی محلی", "Local end actions"),
    ];
    $("spaceOut").innerHTML =
      `<div class="row"><h3>${T("بیشترین جابه‌جایی گره", "Peak nodal movement")} · ${fmt(peak)} mm</h3><span class="spacer"></span><button id="report3">${T("گزارش","Report")}</button><button id="csv3">CSV ↓</button></div>
      <p>${T("در نمایش علامت نیرو، آبی برای کشش و نارنجی برای فشار است. تنش محوری خمش را در بر نمی‌گیرد.", "In force-sign view, blue indicates tension and orange compression. Direct stress excludes bending.")}</p>` +
      tables
        .map(
          ([h, r], i) =>
            `<details ${i === 0 ? "open" : ""}><summary>${labels[i]}</summary><div dir="ltr" class="scrollTable">${table(h, r)}</div></details>`,
        )
        .join("");
    $("report3").onclick=()=>{stopMotion3();draw3();return engineeringReport("space",{data,result,tables,labels});};
    $("csv3").onclick = () =>
      downloadFile(
        "MechFEM-3D.csv",
        "\ufeff" +
          tables
            .map(([h, r], i) => [labels[i], h.join(","), ...r.map((row) => row.join(","))].join("\n"))
            .join("\n\n"),
        "text/csv",
      );
    d.scrollTop = 0;
  }
  window.recoverSpace = draft=>{
    const next=validateSpace(draft);
    switchModel(next);
    if(data===next){dirty3=true;remember();d.showModal()}
  };
  $("space3").onclick = () => {
    if (!d.children.length) layout();
    d.showModal();
    d.scrollTop = 0;
  };
})();
