// Optional Edge smoke test. Run from the repository root with playwright-core installed.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const path = require("node:path");
(async () => {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "msedge",
    headless: true,
    args: ["--disable-gpu"],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1366, height: 850 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("dialog", (d) => d.accept());
    await p.goto(require("node:url").pathToFileURL(path.resolve("src/mechfem/studio.html")).href);
    await p.evaluate(() => document.fonts.ready);
    async function coords(x, y) {
      const box = await p.locator("#board").boundingBox();
      const [a, b] = await p.evaluate((pos) => point(pos), [x, y]);
      return [a + box.x, b + box.y];
    }
    async function click(x, y) {
      await p.mouse.click(...(await coords(x, y)));
    }
    await p.click("#blank");
    await click(0, 0);
    await click(0, 3);
    assert.deepEqual(await p.evaluate(() => m.nodes.map((n) => n.slice(0, 2))), [
      [0, 0],
      [0, 3],
    ]);
    assert.equal(await p.evaluate(() => m.kind), "frame");
    await p.keyboard.press("Escape");
    await click(0, 0);
    await p.selectOption("#v2", "3");
    await click(0, 3);
    await p.fill("#v3", "10");
    await p.locator("#v3").blur();
    assert(Math.abs((await p.evaluate(() => ans.R[2])) - 30) < 1e-6);
    console.log("3 m vertical cantilever 10 kN horizontal load: OK");
    await p.click("#fit");

    for (const kind of ["beam", "frame", "truss"]) {
      await p.selectOption("#type", kind);
      await p.click("#blank");
      await p.mouse.move(...(await coords(0, 0)));
      await p.mouse.down();
      await p.keyboard.down("Shift");
      await p.mouse.move(...(await coords(0.5, 3)), { steps: 6 });
      await p.mouse.up();
      await p.keyboard.up("Shift");
      assert.deepEqual(await p.evaluate(() => m.nodes.map((n) => n.slice(0, 2))), [
        [0, 0],
        [0, 3],
      ]);
      assert.equal(await p.evaluate(() => m.edges.length), 1);
      await click(4, 3);
      await click(4, 0);
      assert.equal(await p.evaluate(() => m.edges.length), 3);
      console.log(kind, "drag+shift and chain: OK");
    }
    await p.selectOption("#preset", "0");
    await p.click("[data-tool=line]");
    await click(3, 0);
    await click(3, 1);
    assert.equal(await p.evaluate(() => m.nodes[1][4]), -10);
    assert.equal(await p.evaluate(() => m.kind), "frame");
    await p.click("#undo");
    assert.equal(await p.evaluate(() => m.kind), "beam");
    for (const width of [1366, 1024, 390]) {
      await p.setViewportSize({ width, height: 850 });
      await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
