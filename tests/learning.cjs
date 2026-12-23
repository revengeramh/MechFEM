const test = require("node:test"),
  assert = require("node:assert/strict");
const { launchBrowser } = require("./browser.cjs"),
  path = require("node:path"),
  { pathToFileURL } = require("node:url");
test("Lessons preserve the sketch, hints withhold solutions and a timed attempt grades on expiry", async () => {
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    page.setDefaultTimeout(20000);
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await page.goto(pathToFileURL(path.resolve(__dirname, "../dist/Windows/ui/english.html")).href, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.click("#begin");
    const snapshot = () => page.evaluate(() => JSON.stringify([m, ans.u, view, historyStack]));
    const before = await snapshot();
    await page.click('[data-cad-tab="learn"]');await page.click("#learn");
    await page.selectOption("#aModel", "7");
    await page.selectOption("#aMethod", "cut");
    assert.ok((await page.locator("#aLines").textContent()).includes("Isolate"));
    await page.click("#aTab1");
    await page.click("#q1_2");
    await page.click("#aHint");
    assert.equal(await page.locator(".review").count(), 0);
    const q = await page.evaluate(() => Academy.problem(1, 2));
    await page.fill("#answer0", String(q.answers[0].value));
    await page.fill("#answer1", String(-q.answers[1].value));
    await page.click("#aFinish");
    assert.equal(await page.locator(".rightStep").count(), 1);
    assert.match(await page.locator(".wrongStep").textContent(), /sign/);
    await page.click("#aTab2");
    await page.selectOption("#aTime", "5");
    await page.click("#aStart");
    await page.evaluate(() => {
      const now = Date.now();
      Date.now = () => now + 301000;
    });
    await page.waitForSelector(".review");
    assert.equal(await page.locator(".review").count(), 3);
    await page.click("#aBack");
    assert.equal(await page.locator("#aClear").count(), 1);
    await page.keyboard.press("Escape");
    assert.equal(await snapshot(), before);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});
