const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const html = fs.readFileSync(path.join(__dirname, "../src/mechfem/studio.html"), "utf8");
const { encodeProject, decodeProject, examples, solve } = vm.runInNewContext(
  html.split("<script>")[1].split("let m,")[0] + "\n({encodeProject, decodeProject, examples, solve})",
  { document: { getElementById: () => null } },
);
const compare = (a,b) => assert.equal(JSON.stringify(a),JSON.stringify(b));

test("Legacy models and schema v1 preserve all fields and engineering results", () => {
  for (const [, original] of examples) {
    const snapshot = JSON.stringify(original);
    const encoded = encodeProject(original);
    assert.equal(JSON.parse(encoded).schemaVersion, 1);
    const legacy = decodeProject(snapshot);
    const reopened = decodeProject(encoded);
    compare(original,reopened);
    compare(legacy,reopened);
    const a=solve(original), b=solve(reopened);
    compare(a.u,b.u);
    compare(a.R,b.R);
    compare(a.members.map(x=>x.N),b.members.map(x=>x.N));
    assert.equal(JSON.stringify(original),snapshot);
  }
});

test("3D data and planar geometric rules survive project encoding", () => {
  const cases = [
    { ...structuredClone(examples[1][1]), rules: [[0,1,"h",0,0]] },
    { kind:"truss3",nodes:[[0,0,0,0,0,0,0,0,0],[1,1,1,0,0,0,0,0,0]],
      edges:[[0,1]],fixed:[[1,1,1],[0,0,0]],section:[200,50,8000,6000,77,9000] },
  ];
  for (const data of cases) compare(decodeProject(encodeProject(data)),data);
});

test("Invalid and unsupported project versions fail without implicit migration", () => {
  for (const invalid of ["{","null","[]","5",'{"schemaVersion":2}','{"schemaVersion":"1"}'])
    assert.throws(()=>decodeProject(invalid));
});
