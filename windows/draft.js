"use strict";
const localDrafts = (() => {
  const key = "mechfem.recovery.v1";
  const read = () => {
    try {
      const a = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(a) ? a : [];
    } catch {
      return [];
    }
  };
  function record(kind, data) {
    if (checking) return;
    try {
      const list = read(),
        now = Date.now(),
        item = { kind, time: now, data };
      if (list[0]?.kind === kind && now - list[0].time < 1500) list.shift();
      localStorage.setItem(key, JSON.stringify([item, ...list].slice(0, 10)));
      $("recovery").title =
        T("ذخیره‌ی خودکار در همین دستگاه", "Autosaved on this device") + " · " + new Date(now).toLocaleTimeString();
    } catch {
      $("recovery").textContent = T("خطا در ذخیره", "Backup failed");
    }
  }
  const shelf = panel("shelf", T("بازیابی", "Recovery"));
  const recent = () => read().map((r,index)=>({index,kind:r?.kind,time:r?.time,nodes:r?.data?.nodes?.length})).filter(r=>["space","plane"].includes(r.kind)&&Number.isFinite(r.time)&&Number.isInteger(r.nodes));
  function recover(index) {
    const item=read()[index];if(!item)return;
    try{if(item.kind==="space")window.recoverSpace(item.data);else{replace(item.data);if(JSON.stringify(m)===JSON.stringify(item.data)) saved="";}}
    catch(e){alert(e.message);}
  }
  function show() {
    const list = read();
    shelf.innerHTML =
      closeButton +
      "<h2>" +
      T("بازیابی پروژه", "Recover a project") +
      '</h2><p class="sub">' +
      T(
        "۱۰ نسخه‌ی آخر روی این دستگاه ذخیره می‌شوند. برای نگهداری دائمی، فایل پروژه را ذخیره کنید.",
        "Up to ten recent drafts on this device. Save a project file for permanent storage.",
      ) +
      "</p>";
    list.forEach(({ kind, time, data },index) => {
      if(!data||!Array.isArray(data.nodes))return;
      const b = document.createElement("button");
      b.className = "draftRow";
      b.textContent =
        new Date(time).toLocaleString(en ? "en-US" : "fa-IR") +
        "   ·   " +
        (kind === "space" ? "3D" : "2D") +
        "   ·   " +
        data.nodes.length +
        T(" گره", " nodes");
      b.onclick = () => {
        shelf.close();
        recover(index);
      };
      shelf.append(b);
    });
    if (!list.length) shelf.append(T("هنوز نسخه‌ای ذخیره نشده است.", "No drafts yet."));
    else {
      const clear = document.createElement("button");
      clear.textContent = T("پاک کردن نسخه‌ها", "Clear drafts");
      clear.onclick = () => {
        if (confirm(T("همه‌ی نسخه‌های بازیابی پاک شوند؟", "Delete all local recovery drafts?"))) {
          localStorage.removeItem(key);
          shelf.close();
        }
      };
      shelf.append(clear);
    }
    shelf.showModal();
  }
  return { record, show, recent, recover };
})();

window.draft = (() => {
  const selected = new Set(),
    menu = document.createElement("div");
  const editor = panel("draftEdit", T("ویرایش هندسه", "Edit geometry"));
  let box = null;
  const round = (x) => +x.toFixed(9),
    sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
  const cross = (u, v) => u[0] * v[1] - u[1] * v[0];
  const at = (p, q, t) => [0, 1].map((i) => round(p[i] + t * (q[i] - p[i])));
  const ends = (e) => e.slice(0, 2).map((i) => m.nodes[i]);
  const chord = (e) => {
    const [a, b] = ends(e);
    return sub(b, a);
  };
  const commands = {
    size: T("اندازه", "Dimension"),
    axis: T("قیود", "Constraints"),
    mirror: T("قرینه", "Mirror"),
    array: T("تکرار", "Array"),
    trim: T("کوتاه‌کردن", "Trim"),
    extend: T("امتداد", "Extend"),
    move: T("انتقال", "Move"),
  };
  $("undo").insertAdjacentHTML("afterend", '<button id="redo">' + T("ازنو", "Redo") + "</button>");
  $("tools").insertAdjacentHTML(
    "afterend",
    `<div id="precision">
   <button id="exact" class="primary">⊕ ${T("طول و زاویه", "Length & angle")}</button>
   ${Object.entries(commands)
     .map(([k, t]) => `<button data-cmd="${k}">${t}</button>`)
     .join("")}
   <label><input id="smart" type="checkbox" checked> ${T("جذب", "Snap")}</label>
   <output dir="ltr" id="xy"></output></div>`,
  );
  $("support").insertAdjacentHTML(
    "beforebegin",
    '<button id="recovery">↶ ' + T("بازیابی", "Recovery") + "</button>",
  );
  $("recovery").onclick = localDrafts.show;
  $("file").accept = ".json,.mfem";
  $("save").onclick = () => {
    const snapshot = JSON.stringify(m);
    downloadFile("MechFEM.mfem", encodeProject(m), "application/json", () => {
      if (JSON.stringify(m) === snapshot) saved = snapshot;
    });
    localDrafts.record("plane", m);
  };
  const tip = T(
    "با کشیدن کادر از فضای خالی یا Ctrl و کلیک، اعضا را انتخاب کنید.",
    "Drag a box from empty space or Ctrl-click to select members.",
  );
  $("precision").title = tip;
  function reset() {
    selected.clear();
    box = null;
    menu.hidden = true;
  }
  function changed() {
    reset();
    localDrafts.record("plane", m);
  }
  function sync() {
    $("redo").disabled = !redoStack.length;
    $("precision").dataset.count = selected.size;
    if (selected.size) $("xy").textContent = selected.size + T(" عضو", " selected");
  }
  $("redo").onclick = () => {
    if (!redoStack.length) return;
    historyStack.push(m);
    m = redoStack.pop();
    sel = null;
    ans = null;
    $("type").value = m.kind;
    changed();
    setTool("select");
    fit();
    refresh();
  };
  const bad = () => {
    throw Error(
      T(
        "هندسه یا قید معتبر نیست. طول، اتصال و جهت اعضا را بررسی کنید.",
        "Invalid geometry or constraint. Check lengths, joints and directions.",
      ),
    );
  };
  function validateRules(data) {
    if (data.rules === undefined) return;
    if (!Array.isArray(data.rules) || data.rules.length > 300) bad();
    for (const r of data.rules) {
      if (
        !Array.isArray(r) ||
        r.length !== 5 ||
        !["h", "v", "parallel", "normal", "angle"].includes(r[2]) ||
        !r.slice(0, 2).every((i) => Number.isInteger(i) && data.nodes[i]) ||
        r[0] === r[1] ||
        !Number.isFinite(r[3]) ||
        !Number.isFinite(r[4])
      )
        bad();
      if (["parallel", "normal"].includes(r[2]) && !r.slice(3).every((i) => Number.isInteger(i) && data.nodes[i]))
        bad();
    }
  }
  function removeJoint(index) {
    if (!m.rules) return;
    m.rules = m.rules.filter((r) => {
      const positions = ["parallel", "normal"].includes(r[2]) ? [0, 1, 3, 4] : [0, 1];
      if (positions.some((k) => r[k] === index)) return false;
      for (const k of positions) if (r[k] > index) r[k]--;
      return true;
    });
  }
  function constrain() {
    if (!m.rules?.length) return;

    const linked = (i, j) => m.edges.some(([a, b]) => (a === i && b === j) || (a === j && b === i));
    m.rules = m.rules.filter(
      ([i, j, k, a, b]) => linked(i, j) && (!["parallel", "normal"].includes(k) || linked(a, b)),
    );
    for (let pass = 0; pass <= m.rules.length; pass++) {
      let changed = false;
      for (const [i, j, k, a, b] of m.rules) {
        const p = m.nodes[i],
          q = m.nodes[j],
          v = sub(q, p);
        let angle =
          k === "h"
            ? 0
            : k === "v"
              ? Math.PI / 2
              : k === "angle"
                ? (a * Math.PI) / 180
                : Math.atan2(...chord([a, b]).reverse()) + (k === "normal" ? Math.PI / 2 : 0);
        const length = k === "angle" ? b : Math.hypot(...v);
        if (k !== "angle" && v[0] * Math.cos(angle) + v[1] * Math.sin(angle) < 0) angle += Math.PI;
        const next = [round(p[0] + length * Math.cos(angle)), round(p[1] + length * Math.sin(angle))];
        if (dist(next, q) > 1e-7) {
          q.splice(0, 2, ...next);
          changed = true;
        }
      }
      if (!changed) return;
    }
    bad();
  }
  function intersection(a, b, c, d) {
    const ab = sub(b, a),
      cd = sub(d, c),
      den = cross(ab, cd);
    if (Math.abs(den) < 1e-12) return null;
    return [cross(sub(c, a), cd) / den, cross(sub(c, a), ab) / den];
  }
  function snapAt(p, lock) {
    if (!$("smart").checked || nearest(p) >= 0) return null;
    const near = [];
    let best = 10,
      chosen = null;
    const consider = (pos, label) => {
      if (lock && start !== null && pos.every((v, i) => v !== m.nodes[start][i])) return;
      const delta = dist(p, point(pos));
      if (delta < best) {
        best = delta;
        chosen = { pos, label };
      }
    };
    for (const e of m.edges) {
      const [a, b] = ends(e),
        u = point(a),
        v = point(b);
      if (Math.abs(cross(sub(v, u), sub(p, u))) > 11 * dist(u, v)) continue;
      if (p.some((x, i) => x < Math.min(u[i], v[i]) - 11 || x > Math.max(u[i], v[i]) + 11)) continue;
      for (const [c, d] of near) {
        const pair = intersection(a, b, c, d);
        if (pair && pair.every((t) => t > 0 && t < 1)) consider(at(a, b, pair[0]), T("تقاطع", "Crossing"));
      }
      near.push([a, b]);
      consider(at(a, b, 0.5), T("وسط", "Midpoint"));
    }
    return chosen;
  }
  function connectAt(n, force = false) {
    if (!force && !$("smart").checked) return;
    const p = m.nodes[n];
    for (let k = m.edges.length - 1; k >= 0; k--) {
      const edge = m.edges[k],
        [i, j, u, v] = edge;
      if (i === n || j === n) continue;
      const [a, b] = ends(edge),
        t = dist(a, p) / dist(a, b);
      if (t > 0 && t < 1 && dist(at(a, b, t), p) < 1e-7) {
        const q = u + (v - u) * t;
        m.edges.splice(k, 1, bar(i, n, u, q), bar(n, j, q, v));
      }
    }
  }
  function joint(p) {
    const id = m.nodes.findIndex((q) => dist(p, q) < 1e-7);
    return id >= 0 ? id : m.nodes.push(node(...p)) - 1;
  }
  const list = () => (selected.size ? [...selected] : sel?.[0] === "e" ? [sel[1]] : []);
  function cut(index, limit, extend, side) {
    const e = m.edges[index],
      [i, j, q, r] = e,
      [a, b] = ends(e);
    const pair = intersection(a, b, ...ends(m.edges[limit]));
    if (!pair || pair[1] < -1e-9 || pair[1] > 1 + 1e-9) bad();
    const t = pair[0],
      end = e[side],
      p = m.nodes[end];
    if (extend ? (side === 0 ? t >= 0 : t <= 1) : t <= 0 || t >= 1) bad();
    if (p.slice(2).some(Boolean) || m.edges.filter(([u, v]) => u === end || v === end).length > 1)
      throw Error(
        T("سر عضو باید آزاد و بدون بار گره‌ای باشد.", "Choose an unshared end without supports or nodal loads."),
      );
    const target = at(a, b, t),
      id = m.nodes.findIndex((v) => dist(v, target) < 1e-7);
    e[side + 2] = q + t * (r - q);
    if (id < 0) p.splice(0, 2, ...target);
    else {
      e[side] = id;
      removeJoint(end);
      m.nodes.splice(end, 1);
      for (const row of m.edges) for (let c = 0; c < 2; c++) if (row[c] > end) row[c]--;
    }
    connectAt(e[side], true);
    sel = null;
  }
  const input = (label, key, val) =>
    `<label>${label}<input type="number" step="any" required id="dr${key}" value="${val}"></label>`;
  const select = (label, key, values, chosen) =>
    `<label>${label}<select id="dr${key}">${values.map(([v, t]) => `<option value="${v}" ${v === chosen ? "selected" : ""}>${t}</option>`).join("")}</select></label>`;
  function open(cmd) {
    menu.hidden = true;
    const ids = list(),
      idx = ids[0],
      e = m.edges[idx],
      paths = m.edges.map((v, i) => [i, memberName(v)]);
    if (cmd !== "exact" && !ids.length) {
      fail(tip);
      return;
    }
    const first = start ?? (sel?.[0] === "n" ? sel[1] : 0),
      p = m.nodes[first] || [0, 0];
    const v = e ? chord(e) : [1, 0],
      length = Math.hypot(...v),
      angle = (Math.atan2(v[1], v[0]) * 180) / Math.PI;
    const len = input(T("طول (m)", "Length (m)"), "L", cmd === "exact" ? 2 : round(length));
    const ang = input(T("زاویه (°)", "Angle (°)"), "A", cmd === "exact" ? 0 : round(angle));
    const ref = select(
      T("عضو مرجع", "Reference member"),
      "ref",
      paths.filter(([i]) => i !== idx),
      ids[1],
    );
    const delta = input("ΔX (m)", "dx", 2) + input("ΔY (m)", "dy", 0);
    const fields = {
      exact: input("X₀ (m)", "x", p[0]) + input("Y₀ (m)", "y", p[1]) + len + ang,
      size: len + ang,
      axis:
        select(T("قید", "Constraint"), "rule", [
          ["h", T("افقی", "Horizontal")],
          ["v", T("عمودی", "Vertical")],
          ["parallel", T("موازی", "Parallel")],
          ["normal", T("عمود", "Perpendicular")],
          ["none", T("حذف قید", "Release")],
        ]) + ref,
      mirror:
        select(T("محور", "Axis"), "axis", [
          ["x", "X ="],
          ["y", "Y ="],
        ]) + input("m", "offset", 0),
      array: delta + input(T("تعداد کپی", "Copies"), "count", 2),
      move: delta,
      trim:
        ref +
        select(
          T("سر متحرک", "Moving end"),
          "side",
          e
            ? [
                [0, nameOf(e[0])],
                [1, nameOf(e[1])],
              ]
            : [],
          1,
        ),
    };
    const copies = ["mirror", "array"].includes(cmd);
    editor.innerHTML =
      closeButton +
      `<h2>${commands[cmd] || $("exact").textContent} ${cmd === "exact" ? "" : copies || cmd === "move" ? " · " + ids.length : " · " + memberName(e)}</h2>
      <p class="sub">${
        copies
          ? T(
              "فقط هندسه کپی می‌شود. بار و قید را جداگانه تعریف کنید.",
              "Geometry only. Assign new loads and restraints separately.",
            )
          : ["size", "axis"].includes(cmd)
            ? T(
                "گره دوم تابع گره اول است. قید قبلی این عضو جایگزین می‌شود.",
                "The second joint follows the first. This replaces its previous rule.",
              )
            : ["trim", "extend"].includes(cmd)
              ? T(
                  "یک سر آزاد و عضو مرزی را انتخاب کنید. بار گسترده به صورت خطی ادامه می‌یابد.",
                  "Choose the free end and a boundary. Distributed loading follows its linear slope.",
                )
              : ""
      }</p>
      <form><div class="fields">${fields[cmd] || fields.trim}</div><button class="action">${T("اعمال", "Apply")}</button></form>`;
    const val = (k) => $("dr" + k).value,
      num = (k) => +$("dr" + k).value;
    editor.querySelector("form").onsubmit = (ev) => {
      ev.preventDefault();
      editor.close();
      setTool("select");
      update(() => {
        if (cmd === "exact") {
          const x = num("x"),
            y = num("y"),
            l = num("L"),
            a = (num("A") * Math.PI) / 180;
          if (l <= 0) bad();
          const i = joint([x, y]),
            j = joint([round(x + l * Math.cos(a)), round(y + l * Math.sin(a))]);
          connectAt(i);
          connectAt(j);
          m.edges.push(bar(i, j));
          sel = ["n", j];
        } else if (["axis", "size"].includes(cmd)) {
          const [i, j] = e,
            k = cmd === "size" ? "angle" : val("rule");
          m.rules = (m.rules || []).filter(([a, b]) => !((a === i && b === j) || (a === j && b === i)));
          if (k === "angle" && num("L") <= 0) bad();
          if (k !== "none") {
            const refMember = m.edges[numSafe("ref")];
            if (["parallel", "normal"].includes(k) && !refMember) bad();
            m.rules.push([i, j, k, ...(k === "angle" ? [num("A"), num("L")] : refMember?.slice(0, 2) || [0, 0])]);
          }
        } else if (cmd === "trim" || cmd === "extend") {
          if (!val("ref")) bad();
          cut(idx, num("ref"), cmd === "extend", num("side"));
        } else if (cmd === "move") {
          for (const i of new Set(ids.flatMap((k) => m.edges[k].slice(0, 2)))) {
            m.nodes[i][0] += num("dx");
            m.nodes[i][1] += num("dy");
          }
        } else {
          const count = cmd === "array" ? num("count") : 1;
          if (!Number.isInteger(count) || count < 1 || count * ids.length + m.edges.length > 300) bad();
          for (let n = 1; n <= count; n++)
            for (const k of ids) {
              const pair = ends(m.edges[k]).map(([x, y]) =>
                joint(
                  (cmd === "array"
                    ? [x + n * num("dx"), y + n * num("dy")]
                    : val("axis") === "x"
                      ? [2 * num("offset") - x, y]
                      : [x, 2 * num("offset") - y]
                  ).map(round),
                ),
              );
              m.edges.push(bar(...pair));
            }
        }
        sel = cmd === "exact" ? sel : null;
      }, true);
      function numSafe(k) {
        return $("dr" + k)?.value || "-1";
      }
    };
    editor.showModal();
  }
  $("exact").onclick = () => open("exact");
  menu.id = "rightMenu";
  menu.hidden = true;
  document.body.append(menu);
  menu.innerHTML = Object.entries(commands)
    .map(([k, t]) => `<button data-cmd="${k}">${t}</button>`)
    .join("");
  document.addEventListener("pointerdown", (e) => {
    if (!menu.contains(e.target)) menu.hidden = true;
  });
  document.addEventListener("click", (e) => {
    if (e.target.dataset.cmd) open(e.target.dataset.cmd);
  });
  function context(e) {
    const hitEdge = hit(eventPos(e));
    if (hitEdge && !selected.has(hitEdge[0])) {
      reset();
      sel = ["e", hitEdge[0]];
      inspector();
      draw();
    }
    if (!list().length) return;
    menu.hidden = false;
    menu.style.left = Math.max(0, Math.min(innerWidth - menu.offsetWidth - 6, e.clientX)) + "px";
    menu.style.top = Math.max(0, Math.min(innerHeight - menu.offsetHeight - 6, e.clientY)) + "px";
  }
  svg.addEventListener("dblclick", (e) => {
    if (tool !== "select") return;
    const edge = hit(eventPos(e));
    if (!edge) return;
    reset();
    sel = ["e", edge[0]];
    open("size");
  });
  svg.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0) return;
      const p = eventPos(e),
        edge = hit(p);
      if (tool === "select" && e.ctrlKey && edge) {
        e.stopImmediatePropagation();
        const k = edge[0];
        selected.has(k) ? selected.delete(k) : selected.add(k);
        sel = selected.size ? ["e", [...selected][0]] : null;
        inspector();
        draw();
        sync();
        return;
      }
      reset();
      if (tool === "select" && !edge && nearest(p) < 0) {
        box = p;
        svg.setPointerCapture(e.pointerId);
        e.stopImmediatePropagation();
      }
    },
    true,
  );
  svg.addEventListener(
    "pointermove",
    (e) => {
      const p = eventPos(e),
        pos = world(p),
        lock = tool === "line" && snapAt(p, e.shiftKey);
      const raw=[(p[0]-ox)/z,(oy-p[1])/z],format=coords=>coords.map(v=>+v.toFixed(4)).join(" , ")+" m";
      $("xy").textContent=T("نشانگر","Cursor")+": "+format(raw)+" · "+(lock?lock.label:T("نقطه شبکه","Grid point"))+": "+format(lock?lock.pos:pos);
      if (box) {
        e.stopImmediatePropagation();
        $("preview").innerHTML =
          `<rect x="${Math.min(box[0], p[0])}" y="${Math.min(box[1], p[1])}" width="${Math.abs(p[0] - box[0])}" height="${Math.abs(p[1] - box[1])}" fill="#48cbb42b" stroke="#34b9a3" stroke-dasharray="4 3"/>`;
      }
    },
    true,
  );
  svg.addEventListener(
    "pointerup",
    (e) => {
      if (!box) return;
      e.stopImmediatePropagation();
      const p = eventPos(e);
      m.edges.forEach((edge, k) => {
        if (
          ends(edge).every((v) =>
            point(v).every((x, i) => x >= Math.min(p[i], box[i]) && x <= Math.max(p[i], box[i])),
          )
        )
          selected.add(k);
      });
      box = null;
      sel = selected.size ? ["e", [...selected][0]] : null;
      inspector();
      draw();
      sync();
    },
    true,
  );
  svg.addEventListener("pointercancel", reset);
  window.addEventListener(
    "keydown",
    (e) => {
      if (document.querySelector("dialog[open]") || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      const k = e.key.toLowerCase();
      if (e.ctrlKey) {
        const id =
          k === "y" || (k === "z" && e.shiftKey)
            ? "redo"
            : k === "z"
              ? "undo"
              : k === "s"
                ? "save"
                : k === "o"
                  ? "open"
                  : null;
        if (id) {
          e.preventDefault();
          $(id).click();
        }
      } else if (k === "l") open("exact");
      else if (k === "f") $("fit").click();
    },
    true,
  );
  sync();
  return {
    sync,
    reset,
    cancelGesture: () => { box = null; menu.hidden = true; },
    changed,
    context,
    constrain,
    removeJoint,
    validateRules,
    snapAt,
    connectAt,
    includes: (i) => selected.has(i),
  };
})();
