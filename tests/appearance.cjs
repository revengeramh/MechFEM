// Run after python windows/compose.py with playwright-core and Edge installed.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { launchBrowser } = require("./browser.cjs");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

test("Windows appearance, localization and motion preserve the model", async () => {
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage({ colorScheme: "dark", reducedMotion: "reduce" });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(20000);
    await page.goto(pathToFileURL(path.resolve(__dirname, "../dist/Windows/ui/studio.html")).href, { waitUntil: "domcontentloaded", timeout: 60000 });
    assert.equal(await page.locator("#welcome").isVisible(), true);
    await page.click("#begin");
    const state = () => page.evaluate(() => ({ ...document.documentElement.dataset }));
    assert.deepEqual(await state(), { theme: "dark", motion: "off" });
    await page.selectOption("#preset", "7");
    await page.click("#run");
    assert.equal(await page.locator(".flow").count(), 0);
    await page.click("[data-view=N]");
    const result = () => page.evaluate(() => JSON.stringify([m, ans.R, ans.peaks]));
    const before = await result();
    await page.click("#theme");
    assert.deepEqual(await state(), { theme: "light", motion: "off" });
    await page.click("#effects");
    await page.click("#language");
    await page.waitForURL("**/english.html");
    assert.deepEqual(await state(), { theme: "light", motion: "on" });
    assert.equal(await page.inputValue("#preset"), "7");
    assert.equal(await page.locator("#views .active").getAttribute("data-view"), "N");
    assert.equal(await result(), before);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.click("#theme");
    await page.waitForFunction(() => document.documentElement.dataset.theme === "dark");
    const count = await page.evaluate(() => {
      document.getElementById("run").click();
      return document.querySelectorAll(".flow line").length;
    });
    assert.equal(count, 7);
    await page.waitForSelector(".flow", { state: "detached" });
    assert.equal(await result(), before);
    await page.emulateMedia({ media: "print" });
    assert.equal(
      await page.locator("#stage").evaluate((el) => getComputedStyle(el).backgroundColor),
      "rgb(255, 255, 255)",
    );
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});

test("Persian UI uses half-space and Persian yeh for ezafe after heh", () => {
  const fs = require("node:fs");
  const ui = path.resolve(__dirname, "../dist/Windows/ui");
  for (const file of fs.readdirSync(ui).filter((name) => /\.(js|html)$/.test(name))) {
    const content = fs.readFileSync(path.join(ui, file), "utf8");
    assert.doesNotMatch(content, /\u0647\u0654|\u06c0|\u0647\u200c\u064a/u, file);
  }
});
