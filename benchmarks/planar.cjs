const fs = require("node:fs"),
  vm = require("node:vm");
const input = fs.readFileSync(process.argv[2] || "src/mechfem/studio.html", "utf8");
const src = input.split("<script>")[1].split("let m,")[0];
const { solve, model, node, bar } = vm.runInNewContext(src + "\n({solve,model,node,bar})", {
  document: { getElementById: () => null },
});
const m = model(
  "frame",
  Array.from({ length: 100 }, (_, i) => node(i * 0.1, 0, i ? 0 : 3, 0, i === 99 ? -1 : 0)),
  Array.from({ length: 99 }, (_, i) => bar(i, i + 1)),
);
const runs = [];
for (let i = 0; i < 28; i++) {
  m.nodes[99][4] = -1 - i / 100;
  const t = performance.now(),
    r = solve(m);
  if (i >= 5) runs.push(performance.now() - t);
  const expected = (m.nodes[99][4] * 9.9 ** 3) / (3 * 16000);
  if (Math.abs(r.u[298] / expected - 1) > 1e-5) throw Error("cantilever");
}
console.log("100-node frame, changed load, median ms", runs.sort((a, b) => a - b)[11].toFixed(3));

console.log("Node process peak RSS MiB", (process.resourceUsage().maxRSS / 1024).toFixed(2));
