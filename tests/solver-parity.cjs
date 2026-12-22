// Export the unchanged teaching models and results from the real UI solver.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const html = fs.readFileSync(path.join(__dirname, "../src/mechfem/studio.html"), "utf8");
const { solve, examples } = vm.runInNewContext(
  html.split("<script>")[1].split("let m,")[0] + "\n({solve, examples})",
  { document: { getElementById: () => null } }
);
const cases = examples.map(([name, model]) => {
  const { u, R, members } = solve(model);
  return { name, model, u, R, axial: members.map(member => member.N) };
});
process.stdout.write(JSON.stringify(cases));
