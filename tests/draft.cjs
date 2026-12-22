// Requires the composed Windows UI, Edge and playwright-core.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { launchBrowser } = require("./browser.cjs");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

test("Precision editing, load interpolation, recovery and report appendix", async () => {
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("dialog", (d) => d.accept());
    page.setDefaultTimeout(20000);
    await page.goto(pathToFileURL(path.resolve(__dirname, "../dist/Windows/ui/english.html")).href, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.check("#skipIntro");
    await page.click("#begin");
    const edit = async (command, fields = {}) => {
      await page.evaluate(() => {
        sel = ["e", 0];
      });
      await page.click('#precision [data-cmd="' + command + '"]');
      for (const [k, v] of Object.entries(fields)) {
        if (["axis", "side", "ref", "rule"].includes(k)) await page.selectOption("#dr" + k, String(v));
        else await page.fill("#dr" + k, String(v));
      }
      await page.click("#draftEdit .action");
    };
    const data = () => page.evaluate(() => m);
    const cross = async (x) =>
      page.evaluate(
        (x) =>
          replace(
            model("frame", [node(0, 0, 3), node(4, 0), node(x, -2), node(x, 2)], [bar(0, 1, 2, 6), bar(2, 3)]),
          ),
        x,
      );
    await cross(2);
    assert.deepEqual(await page.evaluate(() => window.draft.snapAt(point([2, 0]), false).pos), [2, 0]);
    await page.evaluate(() => {
      setTool("line");
      place(point([2, 0]), false);
    });
    assert.deepEqual((await data()).edges, [
      [0, 4, 2, 4],
      [4, 1, 4, 6],
      [2, 4, 0, 0],
      [4, 3, 0, 0],
    ]);
    await page.click("#undo");
    await edit("trim");
    assert.deepEqual((await data()).edges, [
      [0, 1, 2, 4],
      [2, 1, 0, 0],
      [1, 3, 0, 0],
    ]);
    await cross(6);
    await edit("extend");
    assert.deepEqual((await data()).edges, [
      [0, 1, 2, 8],
      [2, 1, 0, 0],
      [1, 3, 0, 0],
    ]);
    await page.evaluate(() => replace(model("frame", [node(0, 0, 3), node(4, 0, 0, 0, -5)], [bar(0, 1, 2, 6)])));
    await edit("array", { dx: 4, count: 2 });
    assert.deepEqual((await data()).edges, [
      [0, 1, 2, 6],
      [1, 2, 0, 0],
      [2, 3, 0, 0],
    ]);
    await page.click("#undo");
    await edit("mirror");
    assert.deepEqual((await data()).nodes[2], [-4, 0, 0, 0, 0, 0]);
    await page.click("#undo");
    await edit("axis", { rule: "v" });
    assert.deepEqual((await data()).nodes[1].slice(0, 2), [0, 4]);
    await edit("size", { L: 3, A: 90 });
    await edit("move", { dx: 1, dy: 2 });
    const moved = await data();
    assert.deepEqual(
      moved.nodes.map((n) => n.slice(0, 2)),
      [
        [1, 2],
        [1, 5],
      ],
    );
    await page.click("#undo");
    await page.click("#redo");
    assert.deepEqual(await data(), moved);
    await page.reload();
    await page.click("#recovery");
    await page.locator("#shelf .draftRow").first().click();
    assert.deepEqual(await data(), moved);
    await page.click("#print");
    await page.waitForSelector("#previewReport img");
    const tables = page.locator("#previewReport table");
    const count = await tables.count();
    await page.check("#withMatrix");
    assert.equal(await tables.count(), count + 2);
    assert.equal(await page.locator("#previewReport img").count(), 2);
    await page.fill("#projectName", "<test> & run");
    assert.equal(await page.locator("#previewReport h1").textContent(), "<test> & run");
    for (const [id, suffix] of [
      ["#toWord", ".docx"],
      ["#toBook", ".xlsx"],
    ]) {
      const done = page.waitForEvent("download");
      await page.click(id);
      const item = await done;
      assert.ok(item.suggestedFilename().endsWith(suffix));
      assert.equal(await item.failure(), null);
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});
