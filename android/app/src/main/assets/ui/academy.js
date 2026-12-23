"use strict";
// Every exercise carries its own independent calculation, units and guided checkpoints.
const Academy = (() => {
  const f = (x) => Number(x.toPrecision(7)).toString(),
    sum = (a) => a.reduce((s, x) => s + x, 0);
  const labels = [
    T("تیر ساده", "Simple beam"),
    T("طره", "Cantilever"),
    T("بار گسترده", "Uniform load"),
    T("خرپای مثلثی", "Triangle truss"),
    T("بار مثلثی", "Triangular load"),
    T("بار ترکیبی", "Combined loads"),
    T("خرپای پل", "Bridge truss"),
    T("دو دهانه", "Continuous beam"),
    T("واکنش معکوس", "Inverse reaction"),
    T("تنش محوری", "Axial stress"),
    T("انبساط آزاد", "Free expansion"),
    T("خمش", "Bending"),
    T("پیچش", "Torsion"),
    T("تنش حرارتی", "Thermal stress"),
    T("مخزن", "Cylinder"),
    T("دایره‌ی مور", "Mohr circle"),
    T("تسلیم", "Yield"),
    T("شفت مرکب", "Combined shaft"),
  ];
  const levels = [T("آسان", "Easy"), T("متوسط", "Medium"), T("دشوار", "Hard")];
  function problem(id, seed) {
    let n = Math.imul(seed + 3, 2654435761);
    const pick = (a, b) => {
      n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
      return a + Math.floor((n / 4294967296) * (b - a + 1));
    };
    const P = pick(4, 30),
      L = pick(4, 12),
      a = pick(1, L - 1),
      w = pick(2, 8),
      H = pick(2, 5),
      b = pick(5, 15) * 10,
      h = pick(10, 25) * 10,
      D = pick(4, 10) * 10,
      t = pick(4, 15),
      temp = pick(2, 8) * 10;
    let text,
      data,
      check,
      answers = [];
    function add(key, unit, value, rule, sub, hint) {
      answers.push({ key, unit, value, rule, sub, hint });
    }
    const moment = T("حول تکیه‌گاه چپ لنگر بگیرید.", "Take moments about the left support."),
      vertical = T("تعادل قائم را بنویسید.", "Balance the vertical forces."),
      units = T("نیرو را به نیوتن و طول را به میلی‌متر تبدیل کنید.", "Convert forces to N and lengths to mm."),
      power = T("توان قطر و واحد سطح را کنترل کنید.", "Check the power of the diameter and the area units.");
    const pin = node(0, 0, 1),
      roller = node(L, 0, 2),
      beam = (ns, es) => model("beam", ns, es);
    const simple =
      T("تیر با مفصل چپ و غلتک راست", "Beam with left pin and right roller") + " · L = " + L + " m · ";
    if ([0, 2, 4, 5, 8].includes(id)) {
      const point = [0, 5, 8].includes(id),
        q = id === 0 || id === 8 ? 0 : w,
        q0 = id === 4 ? 0 : q,
        F = point ? P : 0,
        W = ((q0 + q) * L) / 2,
        x = id === 4 ? (2 * L) / 3 : L / 2,
        B = (F * a + W * x) / L,
        A = F + W - B;
      data = point
        ? beam([pin, node(a, 0, 0, 0, -F), roller], [bar(0, 1, q), bar(1, 2, q)])
        : beam([pin, roller], [bar(0, 1, q0, q)]);
      text =
        simple +
        (point
          ? (id === 8 ? "P = ?" : "P = " + P + " kN") + " ↓ · x = " + a + " m " + T("از چپ", "from left")
          : "") +
        (q
          ? " · " +
            T("بار رو به پایین در تمام دهانه", "Downward over full span") +
            " · q = " +
            q0 +
            " → " +
            q +
            " kN/m"
          : "");
      if (id === 8) {
        text += " · R left = " + f(A) + " kN";
        add(
          "P",
          "kN",
          P,
          "P = R left · L/(L−x)",
          f(A) + " × " + L + " / " + (L - a),
          T("حول تکیه‌گاه راست لنگر بگیرید.", "Take moments about the right support."),
        );
      }
      if (q)
        add(
          "W",
          "kN",
          W,
          "W = (q₀+q₁)L/2",
          "(" + q0 + "+" + q + ") × " + L + " / 2",
          T("مساحت نمودار بار را بیابید.", "Find the area under the load diagram."),
        );
      add(
        "R right",
        "kN",
        B,
        "R right = Σ(Pᵢ xᵢ)/L",
        "(" + F + " × " + a + " + " + f(W) + " × " + f(x) + ") / " + L,
        moment,
      );
      if (id !== 8) add("R left", "kN", A, "R left = ΣPᵢ − R right", f(F + W) + " − " + f(B), vertical);
      check = (r) => [r.R.at(-2), B];
    } else if (id === 1) {
      text =
        T("طره با گیردار چپ و بار انتهایی", "Left-fixed cantilever with tip load") +
        " · L = " +
        L +
        " m · P = " +
        P +
        " kN ↓";
      data = beam([node(0, 0, 3), node(L, 0, 0, 0, -P)], [bar(0, 1)]);
      add("Ry", "kN", P, "Ry = P", P + "", vertical);
      add("Mz", "kN·m", P * L, "Mz = PL", P + " × " + L, moment);
      check = (r) => [r.R[2], P * L];
    } else if (id === 3 || id === 6) {
      const bridge = id === 6;
      text =
        labels[id] +
        " · L = " +
        L +
        " m · H = " +
        H +
        " m · P = " +
        P +
        " kN ↓ · " +
        T("بار در مرکز دهانه، کشش مثبت", "Midspan load, tension positive");
      data = bridge
        ? model(
            "truss",
            [pin, node(L / 2, 0, 0, 0, -P), roller, node(L / 4, H), node((3 * L) / 4, H)],
            [bar(0, 1), bar(1, 2), bar(0, 3), bar(3, 1), bar(1, 4), bar(4, 2), bar(3, 4)],
          )
        : model("truss", [pin, roller, node(L / 2, H, 0, 0, -P)], [bar(0, 1), bar(0, 2), bar(2, 1)]);
      const l = Math.hypot(L / (bridge ? 4 : 2), H);
      add("Ay", "kN", P / 2, "Ay = P/2", P + " / 2", T("از تقارن استفاده کنید.", "Use symmetry."));
      add(
        bridge ? "N AD" : "N AC",
        "kN",
        (-P * l) / (2 * H),
        "N = −Ay / sin θ",
        "−" + P / 2 + " × " + f(l) + " / " + H,
        T("تعادل قائم گره چپ را بنویسید.", "Balance vertical forces at A."),
      );
      add(
        bridge ? "N DE" : "N AB",
        "kN",
        ((bridge ? -1 : 1) * P * L) / (4 * H),
        bridge ? "N DE = −PL/(4H)" : "N AB = PL/(4H)",
        (bridge ? "−" : "") + P + " × " + L + " / " + 4 * H,
        bridge
          ? T("سه عضو AB و DB و DE را قطع کنید و حول B لنگر بگیرید.", "Cut AB, DB and DE. Take moments about B.")
          : T("مؤلفه‌ی افقی عضو مایل را متعادل کنید.", "Balance the horizontal component of the diagonal."),
      );
      check = (r) => [r.members[bridge ? 6 : 0].N, answers.at(-1).value];
    } else if (id === 7) {
      text =
        T(
          "تیر پیوسته با دو دهانه‌ی مساوی و سختی ثابت، بار یکنواخت رو به پایین روی هر دو دهانه",
          "Two equal continuous spans, constant EI, uniform downward load on both spans",
        ) +
        " · AB = BC = " +
        L +
        " m · q = " +
        w +
        " kN/m";
      data = beam([pin, roller, node(2 * L, 0, 2)], [bar(0, 1, w), bar(1, 2, w)]);
      add(
        "M B",
        "kN·m",
        (-w * L ** 2) / 8,
        "M B = −qL²/8",
        "−" + w + " × " + L + "² / 8",
        T(
          "در تکیه‌گاه وسط به دلیل تقارن شیب صفر است. از قضیه‌ی سه لنگر استفاده کنید.",
          "The central slope vanishes by symmetry. Apply the three-moment theorem.",
        ),
      );
      add("Ay", "kN", (3 * w * L) / 8, "Ay = qL/2 + M B/L", (w * L) / 2 + " − " + f((w * L) / 8), moment);
      add("By", "kN", (5 * w * L) / 4, "By = 2qL − 2Ay", 2 * w * L + " − " + f((6 * w * L) / 8), vertical);
      check = (r) => [r.R[4], (5 * w * L) / 4];
    } else if (id === 9 || id === 11) {
      text = "b = " + b + " mm · h = " + h + " mm · " + (id === 9 ? "N = " + P + " kN" : "M = " + P + " kN·m");
      if (id === 9) {
        add("A", "mm²", b * h, "A = bh", b + " × " + h, units);
        add("σ", "MPa", (P * 1000) / (b * h), "σ = N/A", P * 1000 + " / " + b * h, units);
      } else {
        add("I", "mm⁴", (b * h ** 3) / 12, "I = bh³/12", b + " × " + h + "³ / 12", power);
        add(
          "|σ|max",
          "MPa",
          (6 * P * 1e6) / (b * h * h),
          "|σ|max = Mh/(2I)",
          P * 1e6 + " × " + h + " / " + f((b * h ** 3) / 6),
          units,
        );
      }
    } else if (id === 10 || id === 13) {
      text =
        T("میله با افزایش دما", "Heated bar") +
        " · L = " +
        L +
        " m · α = 12 µ/K · ΔT = " +
        temp +
        " K · E = 200 GPa" +
        (id === 13 ? T("، دو انتها ثابت", " · fixed ends") : "");
      add("ε free", "µε", 12 * temp, "ε free = αΔT", "12 × " + temp, units);
      if (id === 10)
        add("ΔL", "mm", 0.012 * temp * L, "ΔL = ε free L", 12 * temp + " × 10⁻⁶ × " + 1000 * L, units);
      else
        add(
          "σ",
          "MPa",
          -2.4 * temp,
          "σ = −E αΔT",
          "−200000 × " + 12 * temp + " × 10⁻⁶",
          T("انبساط مهارشده تنش فشاری ایجاد می‌کند.", "Prevented expansion produces compression."),
        );
    } else if (id === 12 || id === 17) {
      const J = (Math.PI * D ** 4) / 32,
        tau = (P * 1e6 * D) / (2 * J),
        sigma = (32 * t * 1e6) / (Math.PI * D ** 3);
      text =
        T("شفت توپر", "Solid shaft") +
        " · D = " +
        D +
        " mm · T = " +
        P +
        " kN·m" +
        (id === 17 ? " · M = " + t + " kN·m" : "");
      add("J", "mm⁴", J, "J = πD⁴/32", "π × " + D + "⁴ / 32", power);
      add("τ max", "MPa", tau, "τ = TD/(2J)", P * 1e6 + " × " + D + " / " + f(2 * J), units);
      if (id === 17) {
        add("|σ|max", "MPa", sigma, "σ = 32M/(πD³)", 32 * t * 1e6 + " / " + f(Math.PI * D ** 3), units);
        add(
          "σ VM",
          "MPa",
          Math.hypot(sigma, Math.sqrt(3) * tau),
          "σ VM = √(σ²+3τ²)",
          "√(" + f(sigma) + "² + 3 × " + f(tau) + "²)",
          T("تنش خمشی و برشی را در تار بیرونی ترکیب کنید.", "Combine bending and shear at the outer surface."),
        );
      }
    } else if (id === 14) {
      text =
        T("استوانه‌ی جدارنازک با دو سر بسته", "Thin closed cylinder") +
        " · p = " +
        w +
        " MPa · R = " +
        h * 2 +
        " mm · t = " +
        t +
        " mm";
      add(
        "σ hoop",
        "MPa",
        (w * h * 2) / t,
        "σ hoop = pR/t",
        w + " × " + h * 2 + " / " + t,
        T("در امتداد طول برش بزنید.", "Make a longitudinal cut."),
      );
      add(
        "σ axial",
        "MPa",
        (w * h) / t,
        "σ axial = pR/(2t)",
        w + " × " + h * 2 + " / " + 2 * t,
        T("تعادل درپوش را بنویسید.", "Balance the end cap."),
      );
    } else {
      const x = 5 * P,
        y = -t,
        s = 4 * w,
        r = Strength.stress(x, y, s, 0, 250);
      text =
        T("تنش صفحه‌ای", "Plane stress") +
        " · σx = " +
        x +
        " MPa · σy = " +
        y +
        " MPa · τxy = " +
        s +
        " MPa · Sy = 250 MPa";
      if (id === 15) {
        add(
          "C",
          "MPa",
          r.c,
          "C = (σx + σy)/2",
          "(" + x + " − " + t + ") / 2",
          T("میانگین تنش‌های نرمال را بگیرید.", "Average the normal stresses."),
        );
        add(
          "R",
          "MPa",
          r.r,
          "R = √[((σx−σy)/2)² + τ²]",
          "√(" + f((x - y) / 2) + "² + " + s + "²)",
          T("نصف اختلاف تنش‌ها یک ضلع مثلث است.", "Half the stress difference is one leg."),
        );
        add(
          "σ₁",
          "MPa",
          r.p,
          "σ₁ = C + R",
          f(r.c) + " + " + f(r.r),
          T("نقطه‌ی راست دایره را بخوانید.", "Read the right intercept."),
        );
      } else {
        add(
          "σ VM",
          "MPa",
          r.vm,
          "σ VM = √(σx² − σxσy + σy² + 3τ²)",
          "√(" + x * x + " + " + x * t + " + " + t * t + " + " + 3 * s * s + ")",
          T("تنش خارج صفحه صفر است.", "The out-of-plane stress vanishes."),
        );
        add(
          "n VM",
          "—",
          r.nVM,
          "n VM = Sy / σ VM",
          "250 / " + f(r.vm),
          T("حد تسلیم را بر تنش معادل تقسیم کنید.", "Divide yield strength by equivalent stress."),
        );
      }
    }
    return { id, seed, title: labels[id], text, answers, data, check };
  }
  function grade(raw, v) {
    const s = String(raw)
      .trim()
      .replace(/[۰-۹٠-٩]/g, (d) => d.charCodeAt(0) % 16)
      .replace(/٫/g, ".")
      .replace(/−/g, "-");
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s) || !Number.isFinite(+s)) return "blank";
    if (Math.abs(+s - v) <= Math.max(1e-6, Math.abs(v) * 0.005)) return "ok";
    if (v * +s < 0) return "sign";
    const log = Math.log10(Math.abs(+s / v));
    if (v && +s && Math.abs(log - 3 * Math.round(log / 3)) < 0.003 && Math.abs(log) > 2) return "unit";
    return "wrong";
  }

  const methods = {
    matrix: T("ماتریس سختی", "Direct stiffness"),
    joints: T("روش گره‌ها", "Joints"),
    cut: T("روش مقاطع", "Sections"),
    work: T("کار مجازی", "Virtual work"),
    energy: T("کاستیلیانو", "Castigliano"),
    integrate: T("انتگرال‌گیری مستقیم", "Direct integration"),
  };
  const locks = [[], [0, 1], [1], [0, 1, 2], [0]];
  function lesson(d, method = "matrix", target) {
    const a = solve(d),
      tr = d.kind === "truss",
      j = d.nodes.length,
      m = d.edges.length,
      r = sum(d.nodes.map((n) => locks[n[2]].length)),
      degree = (tr ? m : 3 * m) + r - (tr ? 2 : 3) * j;
    const EA = d.section[0] * d.section[1] * 100,
      EI = d.section[0] * d.section[2] * 0.01;
    const lines = [],
      steps = [],
      choices = ["matrix"],
      add = (name, ...s) => steps.push({ name, lines: s.flat() });
    const reactions = d.nodes.flatMap((n, i) =>
      locks[n[2]].map((k) => [
        ["Rx", "Ry", "Mz"][k] + "(" + nameOf(i) + ")",
        a.R[3 * i + k],
        k === 2 ? "kN·m" : "kN",
      ]),
    );
    const targets = a.free.filter((i) => i % 3 !== 2);
    if (targets.length) choices.push("work", "energy");
    if (!targets.includes(target)) target = targets.sort((i, k) => Math.abs(a.u[k]) - Math.abs(a.u[i]))[0];
    if (!tr) choices.push("integrate");
    add(
      T("جسم آزاد", "Free body"),
      T(
        "واکنش‌ها را جایگزین قیدها کنید. نیرو به راست و بالا و لنگر پادساعت‌گرد مثبت است.",
        "Replace restraints with reactions. Right, up and counterclockwise are positive.",
      ),
      ...d.nodes.flatMap(([x, y, k, F, G, M], i) =>
        F || G || M
          ? [nameOf(i) + " (" + x + ", " + y + ") m   ·   (Fx, Fy, M) = (" + [F, G, M].join(", ") + ")"]
          : [],
      ),
      ...d.edges.flatMap((e, i) =>
        e[2] || e[3] ? [memberName(e) + "   q = " + e.slice(2).join(" → ") + " kN/m"] : [],
      ),
    );
    add(
      T("مجهول‌ها", "Unknowns"),
      reactions.map((v) => v[0]).join(" , "),
      T("تعداد درجات آزادی آزاد", "Free degrees of freedom") + " = " + a.free.length,
      T("تعداد گره، عضو و مؤلفه‌های واکنش", "Joint, member and reaction counts") +
        "   j = " +
        j +
        "   m = " +
        m +
        "   r = " +
        r,
      tr ? "N × " + m : "N, V, M × " + m,
    );
    add(
      T("معینی استاتیکی", "Determinacy"),
      (tr ? "m + r − 2j" : "3m + r − 3j") +
        " = " +
        (tr ? m : 3 * m) +
        " + " +
        r +
        " − " +
        (tr ? 2 : 3) * j +
        " = " +
        degree,
      degree
        ? T("نامعین؛ سازگاری تغییر شکل‌ها نیز لازم است.", "Indeterminate. Include deformation compatibility.")
        : T("معین استاتیکی", "Statically determinate"),
      T("پایداری با حل دستگاه سختی نیز بررسی شد.", "Stability also checked by stiffness factorization."),
    );
    // Resolve the three external reactions by eliminating the others.
    const columns = d.nodes.flatMap(([x, y, k]) => locks[k].map((c) => [+(c === 0), +(c === 1), [-y, x, 1][c]]));
    const balanceSteps = [];
    if (r === 3) {
      for (let i = 0; i < 3; i++) {
        const [x, y, z] = columns[(i + 1) % 3],
          [u, v, w] = columns[(i + 2) % 3];
        const normal = [y * w - z * v, z * u - x * w, x * v - y * u];
        const dot = (b) => sum(b.map((value, k) => value * normal[k]));
        const denom = dot(columns[i]);
        if (!denom) continue;
        const factors = normal.map((x) => x / denom);
        balanceSteps.push(
          reactions[i][0] +
            " = −(" +
            factors.map((v, k) => fmt(v) + " × (" + fmt(a.applied[k]) + ")").join(" + ") +
            ") = " +
            fmt(-dot(a.applied) / denom) +
            " " +
            reactions[i][2],
        );
      }
      balanceSteps.unshift(
        T(
          "دو واکنش دیگر را از سه معادله حذف کنید. ضرایب زیر به ترتیب در برآیند افقی، قائم و لنگر بارها ضرب می‌شوند.",
          "Eliminate the other two reactions. Apply the resulting coefficients to the horizontal, vertical and moment load totals, in order.",
        ),
      );
    } else
      balanceSteps.push(
        T(
          "تعداد واکنش‌ها بیش از سه است. از سازگاری تغییر شکل و سختی برای تعیین آن‌ها استفاده کنید.",
          "More than three reactions. Use stiffness and compatibility to resolve them.",
        ),
      );
    const equilibrium = ["ΣFx", "ΣFy", "ΣM₀"].map((s, i) => {
      const terms = d.nodes.flatMap(([x, y, k], n) =>
        locks[k].flatMap((l) => {
          const c = i === 2 ? [-y, x, 1][l] : +(i === l);
          return c ? [f(c) + "·" + ["Rx", "Ry", "Mz"][l] + "(" + nameOf(n) + ")"] : [];
        }),
      );
      return s + " = " + [...terms, fmt(a.applied[i])].join(" + ") + " = 0";
    });
    add(
      T("تعادل کلی", "Global equilibrium"),
      T(
        "بارهای گسترده را با نیرو و لنگر معادل جمع کنید.",
        "Include equivalent forces and moments of distributed loads.",
      ),
      ...equilibrium,
      ...balanceSteps,
    );
    // Solve equilibrium on successively isolated joints, or on one side of a cut.
    function isolate(ids, known) {
      const inside = new Set(ids),
        rhs = [0, 0, 0],
        cols = [];
      function force(x, y, u, v) {
        rhs[0] -= u;
        rhs[1] -= v;
        rhs[2] -= x * v - y * u;
      }
      for (const i of ids) {
        const [x, y, , u, v] = d.nodes[i];
        force(x, y, u + a.R[3 * i], v + a.R[3 * i + 1]);
      }
      a.members.forEach(({ i, j, c, s }, k) => {
        if (inside.has(i) === inside.has(j)) return;
        const sign = inside.has(i) ? 1 : -1,
          [x, y] = d.nodes[sign === 1 ? i : j];
        if (known.has(k)) force(x, y, sign * c * known.get(k), sign * s * known.get(k));
        else cols.push({ k, v: [sign * c, sign * s, sign * (x * s - y * c)] });
      });
      const size = cols.length;
      if (!size || size > 3 || (ids.length === 1 && size > 2)) return;
      const rows = rhs.map((v, i) => [...cols.map((c) => c.v[i]), v]),
        A = rows.map((r) => r.slice());
      for (let h = 0; h < size; h++) {
        let p = h;
        for (let i = h + 1; i < 3; i++) if (Math.abs(A[i][h]) > Math.abs(A[p][h])) p = i;
        if (Math.abs(A[p][h]) < 1e-9) return;
        [A[p], A[h]] = [A[h], A[p]];
        const scale = A[h][h];
        A[h] = A[h].map((v) => v / scale);
        for (let i = 0; i < 3; i++) if (i !== h) A[i] = A[i].map((v, k) => v - A[i][h] * A[h][k]);
      }
      const names = cols.map(({ k }) => "N(" + memberName(d.edges[k]) + ")");
      const derived = cols.map(({ k }, i) => [k, A[i][size]]);
      if (derived.some(([k, v]) => Math.abs(v - a.members[k].N) > 1e-5 * (1 + Math.abs(v)))) return;
      for (const [k, v] of derived) known.set(k, v);
      return [
        T("بخش جداشده", "Isolate") + " " + ids.map(nameOf).join(", "),
        ...rows
          .slice(0, ids.length === 1 ? 2 : 3)
          .map(
            (row, i) =>
              ["ΣFx", "ΣFy", "ΣM₀"][i] +
              "   " +
              names.map((n, k) => fmt(row[k]) + "·" + n).join(" + ") +
              " = " +
              fmt(row[size]),
          ),
        derived.map(([, v], i) => names[i] + " = " + fmt(v) + " kN").join("   ·   "),
      ];
    }
    const jointLines = [],
      cutLines = [];
    if (tr && degree === 0) {
      const known = new Map(),
        order = d.nodes.map((_, i) => i);
      for (let pass = 0; pass < j; pass++) {
        const before = known.size;
        for (const i of order) {
          const eq = isolate([i], known);
          if (eq) jointLines.push(...eq);
        }
        if (known.size === before) break;
      }
      if (known.size === m) choices.push("joints");
      for (const axis of [0, 1]) {
        order.sort((i, k) => d.nodes[i][axis] - d.nodes[k][axis]);
        for (let i = 1; i < j; i++) {
          if (d.nodes[order[i]][axis] === d.nodes[order[i - 1]][axis]) continue;
          const eq = isolate(order.slice(0, i), new Map());
          if (eq) cutLines.push(...eq);
        }
      }
      if (cutLines.length) choices.push("cut");
    }
    if (!choices.includes(method)) method = "matrix";

    if (method === "joints" || method === "cut") {
      lines.push(
        T(
          "کشش را مثبت فرض کنید. پس از یافتن واکنش‌ها دستگاه‌های زیر را حذف گاوسی کنید.",
          "Assume tension positive. Use the reactions below and eliminate the unknowns in each system.",
        ),
        ...reactions.map(([k, x, u]) => k + " = " + fmt(x) + " " + u),
        ...(method === "cut" ? cutLines : jointLines),
      );
    } else if (method === "matrix") {
      lines.push(
        "EA = " + fmt(EA) + " kN" + (tr ? "" : "   EI = " + fmt(EI) + " kN·m²"),
        "K = Σ Tᵀ k T   ·   Kff uf = Ff   ·   R = Ku − F",
        T(
          "مقادیر مقید صفرند. در هر سطر، ضرایب جابه‌جایی‌های آزاد را جمع کنید.",
          "Set restrained motion to zero. Assemble each free row below.",
        ),
      );
      const free = new Set(a.free),
        rows = new Map(a.free.map((i) => [i, []]));
      for (const [i, k, v] of a.stiffness())
        if (free.has(i) && free.has(k)) {
          rows.get(i).push([k, v]);
          if (i !== k) rows.get(k).push([i, v]);
        }
      for (const [i, row] of rows)
        lines.push(
          row.map(([k, v]) => fmt(v) + "·u" + (k + 1)).join(" + ") +
            " = " +
            fmt(a.F[i]) +
            "   ⇒ u" +
            (i + 1) +
            " = " +
            fmt(a.u[i]),
        );
      lines.push(
        T(
          "ترتیب هر گره X، Y و دوران است. واحدها متر، کیلونیوتن و رادیان هستند.",
          "Each node uses X, Y and rotation. Units are m, kN and rad.",
        ),
      );
    } else if (method === "integrate") {
      lines.push(
        "EI v″(x) = M₀ + V₀x − q₀x²/2 − sx³/6",
        "v(x) = v₀ + θ₀x + (M₀x²/2 + V₀x³/6 − q₀x⁴/24 − sx⁵/120)/EI",
        T(
          "شرایط اولیه و نیروهای انتهایی از حل سختی هستند. انتگرال‌گیری در دستگاه محلی هر عضو است.",
          "Start values and end forces come from the stiffness solution. Integrate along each local member.",
        ),
      );
      a.members.forEach(({ i, j, L, c, s, at }, k) => {
        const v = (i) => -s * a.u[3 * i] + c * a.u[3 * i + 1],
          { M, V } = at(0),
          q = d.edges[k][2],
          g = (d.edges[k][3] - q) / L;
        const end =
          v(i) +
          L * a.u[3 * i + 2] +
          ((M * L ** 2) / 2 + (V * L ** 3) / 6 - (q * L ** 4) / 24 - (g * L ** 5) / 120) / EI;
        lines.push(
          memberName(d.edges[k]) +
            "   (L, v₀, θ₀, M₀, V₀, q₀, s, EI) = " +
            [L, v(i), a.u[3 * i + 2], M, V, q, g, EI].map(fmt).join(", "),
          "v(L) = " + fmt(end * 1000) + " mm   ·   Δ vs FEM = " + fmt(1000 * (end - v(j))) + " mm",
        );
      });
    } else {
      const unit = JSON.parse(JSON.stringify(d));
      unit.nodes.forEach((n) => n.fill(0, 3));
      unit.edges.forEach((e) => e.fill(0, 2));
      unit.nodes[Math.floor(target / 3)][3 + (target % 3)] = 1;
      const aux = solve(unit);
      lines.push(
        "Q = 1 kN   ·   " + nameOf(Math.floor(target / 3)) + " / " + "XY"[target % 3],
        method === "work"
          ? "δ = Σ ∫ (Nn/EA + Mm/EI) dx"
          : "U(Q) = Σ ∫ [(N+Qn)²/EA + (M+Qm)²/EI] dx/2   ·   δ = ∂U/∂Q |₀",
        T(
          "بار واحد را در راستای انتخابی بگذارید. انتگرال خمش با سه نقطه‌ی گاوس محاسبه می‌شود.",
          "Apply a unit force in the selected direction. Use three-point Gauss integration for bending.",
        ),
      );
      const terms = a.members.map(({ L, N, at }, k) => {
        const b = aux.members[k],
          ax = (N * b.N * L) / EA;
        const flex = tr
          ? 0
          : sum(
              [-1, 0, 1].map((i) => {
                const x = (L * (1 + i * Math.sqrt(0.6))) / 2;
                return ((i ? 5 : 8) * L * at(x).M * b.at(x).M) / (18 * EI);
              }),
            );
        lines.push(memberName(d.edges[k]) + "   ·   " + fmt(1000 * ax) + " + " + fmt(1000 * flex) + " mm");
        return ax + flex;
      });
      lines.push(
        "δ = " +
          fmt(1000 * sum(terms)) +
          " mm   ·   Δ vs FEM = " +
          fmt(1000 * (sum(terms) - a.u[target])) +
          " mm",
      );
    }
    add(methods[method], lines);
    add(
      T("واکنش‌ها و نیروها", "Reactions and actions"),
      ...reactions.map(([k, x, u]) => k + " = " + fmt(x) + " " + u),
      ...a.members.map(
        (p, i) =>
          memberName(d.edges[i]) +
          "   N = " +
          fmt(p.N) +
          " kN" +
          (tr ? "" : "   ·   M(0), M(L) = " + fmt(p.at(0).M) + ", " + fmt(p.at(p.L).M) + " kN·m"),
      ),
    );
    add(
      T("نمودارها", "Diagrams"),
      T(
        "نمودار را از فهرست بالا تغییر دهید. کشش مثبت و شکل تغییر‌یافته بزرگ‌نمایی شده است.",
        "Switch diagram above. Tension is positive. Displacements are exaggerated.",
      ),
      "|N|max = " + fmt(a.peaks.N) + " kN   ·   |u|max ≈ " + fmt(a.peaks.D) + " mm",
    );
    add(
      T("کنترل جواب", "Check the answer"),
      ...a.applied.map(
        (x, i) =>
          ["ΣFx", "ΣFy", "ΣM₀"][i] + " = " + fmt(x) + " + (" + fmt(a.support[i]) + ") = " + fmt(x + a.support[i]),
      ),
    );
    return { a, steps, choices, method, target, targets };
  }
  return { lesson, problem, labels, levels, methods, grade };
})();
