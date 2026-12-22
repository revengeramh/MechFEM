const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  vm = require("node:vm"),
  path = require("node:path");
const read = (p) => fs.readFileSync(path.join(__dirname, "..", p), "utf8");
const { Academy, solve, examples } = vm.runInNewContext(
  read("src/mechfem/studio.html").split("<script>")[1].split("let m,")[0] +
    "\nconst T=(fa,en)=>en;\n" +
    read("windows/academy.js") +
    "\n({Academy,solve,examples})",
  { document: { getElementById: () => null }, Strength: require("../windows/strength.js") },
);
test("All seeded statics answers agree with independent stiffness solutions", () => {
  for (let i = 0; i < 18; i++)
    for (let s = 0; s < 24; s++) {
      const q = Academy.problem(i, s);
      assert.ok(q.answers.length >= 2);
      for (const a of q.answers) assert.equal(Academy.grade(String(a.value), a.value), "ok");
      if (i < 9) {
        const a = solve(q.data),
          [x, y] = q.check(a);
        assert.ok(Math.abs(x - y) < 1e-6, [i, s, x, y].join("/"));
        const values = [
          [a.R.at(-2), a.R[1]],
          [a.R[1], a.R[2]],
          [a.R[1]],
          [a.R[1], a.members[1]?.N, a.members[0]?.N],
          [a.R[1]],
          [a.R[1]],
          [a.R[1], a.members[2]?.N, a.members[6]?.N],
          [a.members[0].at(a.members[0].L).M, a.R[1], a.R[4]],
          [-q.data.nodes[1][4], a.R[7]],
        ][i];
        values.forEach((v, k) => assert.ok(Math.abs(v - q.answers.slice(-values.length)[k].value) < 1e-6));
      }
    }
});
test("Worked methods recover FEM motion without mutating the input", () => {
  const covered = new Set();
  for (const [, data] of examples) {
    const before = JSON.stringify(data);
    for (const key of Academy.lesson(data).choices) {
      const l = Academy.lesson(data, key);
      assert.equal(l.steps.length, 8);
      assert.equal(l.method, key);
      const content = l.steps[4].lines.join("\n");
      assert.doesNotMatch(content, /NaN|undefined|Infinity/);
      if (["work", "integrate", "energy"].includes(key)) assert.match(content, /Δ vs FEM = 0 mm/);
      covered.add(key);
    }
    assert.equal(JSON.stringify(data), before);
  }
  assert.equal(covered.size, 6);
});
test("Grading handles signs, Persian decimal input and empty answers", () => {
  for (const [x, y, expected] of [
    ["−۱٫۲", -1.2, "ok"],
    ["-20", 20, "sign"],
    ["20000", 20, "unit"],
    ["", 0, "blank"],
    ["1x", 1, "blank"],
    ["10.049", 10, "ok"],
    ["10.06", 10, "wrong"],
  ])
    assert.equal(Academy.grade(x, y), expected);
});

test("Fixed bank has five distinct variants per topic and progressive hints", () => {
  for (let i = 0; i < 18; i++) {
    const qs = [1, 2, 3, 4, 5].map((s) => Academy.problem(i, s));
    assert.equal(new Set(qs.map((q) => q.text)).size, 5);
    for (const q of qs)
      for (const r of q.answers) assert.ok(r.rule && r.sub && r.hint && Number.isFinite(r.value));
  }
});
test("Unit-load summation matches translations including restrained and distributed models", () => {
  for (const [, d] of examples) {
    const l = Academy.lesson(d);
    for (const k of l.targets) {
      for (const method of ["work", "energy"]) {
        const out = Academy.lesson(d, method, k);
        assert.match(out.steps[4].lines.at(-1), /Δ vs FEM = 0 mm/);
      }
    }
  }
});
