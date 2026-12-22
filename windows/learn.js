"use strict";
(() => {
  const A = Academy,
    title = T("یادگیری و آزمون", "Learn & test"),
    d = panel("learnLab", title);
  $("strength").insertAdjacentHTML("beforebegin", '<button id="learn">' + title + "</button>");
  const B = (id, t, active = false) =>
    '<button id="' + id + '" ' + (active ? 'class="action"' : "") + ">" + t + "</button>";
  const opt = (v, t) => '<option value="' + v + '">' + safeText(t) + "</option>";
  const choose = (id, opts) => '<select id="' + id + '" aria-label="' + id + '">' + opts + "</select>";
  const row = (x) => '<div class="row">' + x + "</div>";
  const words = [T("حل تشریحی", "Worked solution"), T("بانک سؤال", "Question bank"), T("آزمون", "Exam")],
    parts = [T("همه‌ی مباحث", "All topics"), T("استاتیک", "Statics"), T("مقاومت مصالح", "Strength of Materials")];
  const num = (x) => String(+x.toPrecision(7)),
    random = (n) => Math.floor(Math.random() * n);
  const heading = (label, content) => "<h3>" + label + "</h3>" + content;
  const plot = '<svg id="studyPlot" viewBox="0 0 720 330"></svg>';
  const storage = "mechfem.scores.7";
  let timer,
    exam,
    source,
    description,
    inverse,
    index = 0,
    tab = 0,
    topic = 0,
    level = 0;
  function drawLesson(data, answer, mode) {
    const X = data.nodes.map((n) => n[0]),
      Y = data.nodes.map((n) => n[1]),
      x = Math.min(...X),
      y = Math.min(...Y),
      w = Math.max(...X) - x,
      h = Math.max(...Y) - y;
    const z = Math.min(520 / (w || 1), 150 / (h || 1));
    $("studyPlot").innerHTML = sketchMarkup(
      data,
      answer,
      mode,
      720,
      330,
      z,
      360 - z * (x + w / 2),
      165 + z * (y + h / 2),
      null,
      null,
      true,
    );
  }
  function shell(i) {
    tab = i;
    d.innerHTML =
      closeButton +
      "<h2>" +
      title +
      '</h2><div id="aTabs">' +
      words.map((w, k) => B("aTab" + k, w, k === i)).join("") +
      '</div><section id="aBody"></section>';
    words.forEach(
      (_, k) =>
        ($("aTab" + k).onclick = () => {
          if (exitExam()) open(k);
        }),
    );
    if (!d.open) d.showModal();
    d.scrollTop = 0;
  }
  function exitExam() {
    if (exam && !confirm(T("آزمون نیمه‌تمام کنار گذاشته شود؟", "Discard the current attempt?"))) return false;
    clearInterval(timer);
    exam = null;
    return true;
  }
  d.oncancel = (e) => {
    if (!exitExam()) e.preventDefault();
  };

  function open(i) {
    if (!i) return teach(m, T("اسکچ فعلی", "Current sketch"));
    shell(i);
    catalog(i === 2);
  }
  $("learn").onclick = () => open(tab);
  window.teachSketch = teach;
  function teach(data, name, inv = null) {
    source = JSON.parse(JSON.stringify(data));
    description = name;
    inverse = inv;
    index = 0;
    shell(0);
    $("aBody").innerHTML =
      row(
        B("aCurrent", T("اسکچ فعلی", "Current sketch")) +
          B("aText", T("ورود صورت سؤال", "Enter word problem")) +
          choose("aModel", opt("", T("مثال آماده", "Examples")) + examples.map(([s], i) => opt(i, s)).join("")) +
          '<span class="spacer"></span>' +
          B("aExport", T("گزارش", "Report")),
      ) + '<p id="aDesc"></p><div id="aError" role="alert"></div><div id="aContent"></div>';
    $("aDesc").textContent = description;
    $("aCurrent").onclick = () => teach(m, T("اسکچ فعلی", "Current sketch"));
    $("aText").onclick = () => {
      d.close();
      if (!$("problem").open) $("ask").click();
    };
    $("aModel").onchange = (e) => {
      if (e.target.value !== "") {
        const [s, v] = examples[+e.target.value];
        teach(v, s);
      }
    };
    setup();
  }
  function setup(key = "matrix", target) {
    let l;
    try {
      l = A.lesson(source, key, target);
    } catch (e) {
      $("aError").textContent = e.message;
      $("aContent").replaceChildren();
      $("aExport").disabled = true;
      return;
    }
    const { steps, method, choices, a, targets } = l;
    if (inverse)
      steps[0].lines.unshift(
        "P = RA L/(L−x) = " +
          fmt(inverse.force) +
          " × " +
          fmt(inverse.L) +
          " / " +
          fmt(inverse.L - inverse.x) +
          " = " +
          fmt(inverse.P) +
          " kN",
      );
    const diagrams = ["FBD", "R", "N", ...(source.kind === "truss" ? [] : ["V", "M"]), "D", "stress"];
    $("aContent").innerHTML =
      '<div id="aGrid"><div>' +
      row(
        choose("aMethod", choices.map((k) => opt(k, A.methods[k])).join("")) +
          (["work", "energy"].includes(method)
            ? choose(
                "aTarget",
                targets.map((i) => opt(i, nameOf(Math.floor(i / 3)) + " / " + "XY"[i % 3])).join(""),
              )
            : "") +
          choose(
            "aView",
            diagrams.map((k) => opt(k, k === "FBD" ? T("جسم آزاد", "Free body") : labels[k] || k)).join(""),
          ),
      ) +
      plot +
      '<div id="aSteps"></div></div><div id="aWork"></div></div>';
    $("aMethod").value = method;
    $("aMethod").onchange = (e) => {
      index = 4;
      setup(e.target.value);
    };
    if ($("aTarget")) {
      $("aTarget").value = l.target;
      $("aTarget").onchange = (e) => {
        index = 4;
        setup(method, +e.target.value);
      };
    }
    $("aView").onchange = () => drawLesson(source, a, $("aView").value);
    function view() {
      $("aView").value = index < 4 ? "FBD" : index === 6 ? (source.kind === "truss" ? "N" : "M") : "R";
      $("aView").onchange();
      $("aSteps").innerHTML = steps.map((s, i) => B("aStep" + i, i + 1 + " · " + s.name, index === i)).join("");
      steps.forEach(
        (_, i) =>
          ($("aStep" + i).onclick = () => {
            index = i;
            view();
          }),
      );
      const s = steps[index];
      $("aWork").innerHTML =
        "<small>" +
        T("مرحله", "Step") +
        ' <bdi dir="ltr">' +
        (index + 1) +
        " / 8</bdi></small><progress max='8' value='" +
        (index + 1) +
        "'></progress>" +
        heading(
          s.name,
          '<div id="aLines">' +
            s.lines.map((line) => '<p dir="auto">' + safeText(line) + "</p>").join("") +
            "</div>",
        ) +
        row(
          B("aPrev", T("قبلی", "Back")) +
            B("aNext", index === 7 ? T("تمرین کن", "Practice") : T("مرحله‌ی بعد", "Next step"), true),
        );
      $("aLines").scrollTop = 0;
      $("aPrev").disabled = !index;
      $("aPrev").onclick = () => {
        index--;
        view();
      };
      $("aNext").onclick = () => {
        if (index === 7) return open(1);
        index++;
        view();
      };
    }
    view();
    $("aExport").onclick = () =>
      engineeringReport("lesson", {
        report: {
          title: words[0] + " · " + A.methods[method],
          model: source,
          steps: [description, T("نمای انتخابی", "Selected view") + " · " + $("aView").value],
          checks: [],
          note: T("محاسبات آموزشی خطی با تغییر شکل کوچک", "Linear small-displacement teaching example"),
          sections: steps.map((s, i) => ({
            name: "Step " + (i + 1),
            title: i + 1 + " · " + s.name,
            head: ["#", s.name],
            rows: s.lines.map((v, k) => [k + 1, v]),
          })),
        },
      });
  }
  const list = () =>
    A.labels
      .map((_, i) => i)
      .filter(
        (i) => (!topic || Math.floor(i / 9) === topic - 1) && (!level || Math.floor((i % 9) / 3) === level - 1),
      );
  const category = (i) => A.levels[Math.floor((i % 9) / 3)] + " · " + parts[Math.floor(i / 9) + 1];
  function saved() {
    try {
      return JSON.parse(localStorage.getItem(storage) || "[]");
    } catch {
      return [];
    }
  }
  function catalog(test) {
    $("aBody").innerHTML =
      row(
        choose("aTopic", parts.map((s, i) => opt(i, s)).join("")) +
          choose("aLevel", [T("همه‌ی سطوح", "All levels"), ...A.levels].map((s, i) => opt(i, s)).join("")) +
          (test ? "" : B("aRandom", T("تمرین تصادفی", "Random practice"), true)),
      ) + '<div id="aList"></div>';
    $("aLevel").value = level;
    $("aTopic").value = topic;
    function fill() {
      topic = +$("aTopic").value;
      level = +$("aLevel").value;
      const ids = list();
      if (test) {
        const history = saved();
        $("aList").innerHTML =
          heading(
            T("آزمون شخصی", "Self-assessment"),
            "<p>" +
              T(
                "پاسخ عددی را در واحد خواسته‌شده وارد کنید. برای هر مرحله یک امتیاز دارید. خطای نسبی تا نیم درصد پذیرفته می‌شود. پاسخ‌ها بعد از پایان آزمون نمایش داده می‌شوند.",
                "Enter a number in the requested unit. Each checkpoint earns one point with 0.5% tolerance. Solutions appear after submission.",
              ) +
              "</p>",
          ) +
          row(
            T("تعداد سؤال", "Questions") +
              choose("aCount", [3, 5, 10, 15].map((i) => opt(i, i)).join("")) +
              T("زمان", "Duration") +
              choose(
                "aTime",
                opt(0, T("بدون محدودیت", "Untimed")) + [5, 10, 20, 30].map((i) => opt(i, i + " min")).join(""),
              ) +
              B("aStart", T("شروع آزمون", "Start exam"), true),
          ) +
          heading(
            T("ده نتیجه‌ی اخیر روی این دستگاه", "Last ten local results"),
            history.map((s) => '<p dir="ltr">' + safeText(s) + "</p>").join("") || "—",
          ) +
          (history.length ? B("aClear", T("پاک کردن سابقه", "Clear history")) : "");
        if (history.length)
          $("aClear").onclick = () => {
            if (confirm(T("سابقه پاک شود؟", "Clear history?"))) {
              localStorage.removeItem(storage);
              fill();
            }
          };
        $("aStart").onclick = () => {
          const count = +$("aCount").value,
            minutes = +$("aTime").value,
            questions = [],
            pool = [];
          while (questions.length < count) {
            if (!pool.length) pool.push(...ids);
            const id = pool.splice(random(pool.length), 1)[0];
            let q = A.problem(id, random(1e8));
            for (let trial = 0; trial < 50 && questions.some((v) => v.id === id && v.text === q.text); trial++)
              q = A.problem(id, random(1e8));
            questions.push(q);
          }
          start(questions, minutes, false);
        };
        return;
      }
      $("aList").innerHTML =
        "<p>" +
        ids.length * 5 +
        " " +
        T("تمرین ثابت، به‌علاوه نمونه‌های تصادفی", "fixed exercises plus randomized variants") +
        '</p><div class="bank">' +
        ids
          .map(
            (i) =>
              "<article><small>" +
              category(i) +
              "</small><h3>" +
              A.labels[i] +
              "</h3>" +
              row([1, 2, 3, 4, 5].map((n) => B("q" + i + "_" + n, n)).join("")) +
              "</article>",
          )
          .join("") +
        "</div>";
      for (const i of ids)
        for (let n = 1; n <= 5; n++) $("q" + i + "_" + n).onclick = () => start([A.problem(i, n)], 0, true);
      $("aRandom").onclick = () => start([A.problem(ids[random(ids.length)], random(1e8))], 0, true);
    }
    $("aLevel").onchange = $("aTopic").onchange = fill;
    fill();
  }
  function start(questions, minutes, practice) {
    exam = {
      questions,
      practice,
      minutes,
      values: questions.map((q) => q.answers.map(() => "")),
      hints: questions.map(() => 0),
      pos: 0,
      deadline: minutes ? Date.now() + 60000 * minutes : 0,
    };
    $("aBody").innerHTML = row('<b id="aClock" dir="ltr"></b><span id="aNav"></span>') + '<div id="aTask"></div>';
    // Keep the close control and Escape consistent while an attempt is active.
    d.querySelector(".x").onclick = () => {
      if (exitExam()) d.close();
    };
    task();
    if (minutes) {
      const tick = () => {
        const s = Math.max(0, Math.ceil((exam.deadline - Date.now()) / 1000));
        $("aClock").textContent = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
        if (!s) finish();
      };
      timer = setInterval(tick, 500);
      tick();
    }
  }
  function task() {
    const { pos, questions, values, hints, practice } = exam,
      q = questions[pos];
    $("aNav").innerHTML = questions
      .map((_, i) => B("aGo" + i, i + 1 + (values[i].every((v) => v.trim()) ? " ✓" : ""), pos === i))
      .join("");
    questions.forEach(
      (_, i) =>
        ($("aGo" + i).onclick = () => {
          exam.pos = i;
          task();
        }),
    );
    $("aTask").innerHTML =
      '<div class="exercise"><div><small>' +
      category(q.id) +
      "</small>" +
      heading(q.title, '<p dir="auto">' + safeText(q.text) + "</p>") +
      (q.data ? plot : "") +
      '</div><div id="aFields">' +
      q.answers
        .map(
          (a, i) =>
            '<label dir="ltr">' +
            (i + 1) +
            ". " +
            a.key +
            '<input autocomplete="off" inputmode="decimal" id="answer' +
            i +
            '"><small>' +
            a.unit +
            "</small></label>",
        )
        .join("") +
      row(
        B("aHint", T("راهنمایی", "Hint")) +
          (pos + 1 < questions.length ? B("aForward", T("بعدی", "Next")) : "") +
          B("aFinish", practice ? T("تصحیح و حل", "Check & solve") : T("پایان آزمون", "Submit exam"), true),
      ) +
      '<div id="aClue"></div></div></div>';
    if (q.data) {
      const data = JSON.parse(JSON.stringify(q.data));
      if (q.id === 8) data.nodes[1][4] = -1;
      drawLesson(data, null, "FBD");
      if (q.id === 8)
        $("studyPlot")
          .querySelectorAll("text.load")
          .forEach((el) => (el.textContent = "P ?"));
    }
    q.answers.forEach((_, i) => {
      const el = $("answer" + i);
      el.value = values[pos][i];
      el.oninput = () => (values[pos][i] = el.value);
    });
    function clue() {
      const hintsList = q.answers.flatMap((a, i) => [i + 1 + " · " + a.hint, a.rule]);
      $("aClue").innerHTML = hintsList
        .slice(0, hints[pos])
        .map((s) => '<p dir="auto">' + safeText(s) + "</p>")
        .join("");
      $("aHint").disabled = hints[pos] >= hintsList.length;
    }
    clue();
    $("aHint").onclick = () => {
      hints[pos]++;
      clue();
    };
    if ($("aForward"))
      $("aForward").onclick = () => {
        exam.pos++;
        task();
      };
    $("aFinish").onclick = () => {
      if (practice || confirm(T("آزمون پایان یابد و پاسخ‌ها تصحیح شوند؟", "Submit all answers for grading?")))
        finish();
    };
  }

  function finish() {
    if (!exam) return;
    const { questions, values, hints, practice, minutes } = exam;
    clearInterval(timer);
    exam = null;
    const messages = {
      ok: T("درست", "Correct"),
      sign: T("علامت را کنترل کنید", "Check sign"),
      unit: T("تبدیل واحدها را بررسی کنید", "Check units"),
      blank: T("خالی یا نامعتبر", "Missing or invalid"),
      wrong: T("جایگذاری را بازبینی کنید", "Recheck substitution"),
    };
    let score = 0,
      total = 0;
    const parts = questions.map((q, i) => {
      const rows = q.answers.map((a, k) => {
        const code = A.grade(values[i][k], a.value);
        if (code === "ok") score++;
        total++;
        return [a.key, values[i][k].slice(0, 45) || "—", a.value, a.unit, messages[code]];
      });
      return {
        name: "Q" + (i + 1),
        title: i + 1 + " · " + q.title,
        head: [
          T("مجهول", "Unknown"),
          T("پاسخ شما", "Your answer"),
          T("پاسخ", "Answer"),
          T("واحد", "Unit"),
          T("نتیجه", "Feedback"),
        ],
        rows,
      };
    });
    const result = score + " / " + total + "   ·   " + Math.round((score / total) * 100) + "%";
    if (!practice)
      try {
        localStorage.setItem(
          storage,
          JSON.stringify([new Date().toLocaleString() + " · " + result, ...saved()].slice(0, 10)),
        );
      } catch {}
    shell(practice ? 1 : 2);
    const title = T("کارنامه", "Results") + " · " + result;
    $("aBody").innerHTML =
      heading(
        title,
        row(
          B("aRetry", T("تلاش دوباره", "Retry")) +
            B("aBack", T("بازگشت", "Back")) +
            B("aSave", T("گزارش", "Report"), true),
        ),
      ) +
      questions
        .map(
          (q, i) =>
            '<article class="review">' +
            heading(parts[i].title, '<p dir="auto">' + safeText(q.text) + "</p>") +
            q.answers
              .map((a, k) => {
                const r = parts[i].rows[k];
                return (
                  '<div class="' +
                  (r[4] === messages.ok ? "rightStep" : "wrongStep") +
                  '"><b>' +
                  (k + 1) +
                  " · " +
                  r[4] +
                  "</b> · " +
                  T("پاسخ شما", "Your answer") +
                  " <bdi>" +
                  safeText(r[1]) +
                  '</bdi><p dir="ltr">' +
                  a.key +
                  "   ·   " +
                  a.rule +
                  " = " +
                  a.sub +
                  " = " +
                  num(a.value) +
                  " " +
                  a.unit +
                  "</p></div>"
                );
              })
              .join("") +
            (q.data ? B("aWalk" + i, words[0]) : "") +
            "</article>",
        )
        .join("");
    questions.forEach((q, i) => {
      if (q.data) $("aWalk" + i).onclick = () => teach(q.data, q.text);
    });
    $("aBack").onclick = () => open(practice ? 1 : 2);
    $("aRetry").onclick = () => {
      shell(practice ? 1 : 2);
      start(questions, minutes, practice);
    };
    $("aSave").onclick = () =>
      engineeringReport("lesson", {
        noFigure: true,
        report: {
          title,
          model: { kind: words[practice ? 1 : 2] },
          steps: questions.map((q, i) => i + 1 + " · " + q.text),
          checks: [],
          note: T("تعداد راهنمایی‌ها", "Hints used") + " · " + hints.reduce((a, b) => a + b, 0),
          sections: parts,
        },
      });
  }
})();
