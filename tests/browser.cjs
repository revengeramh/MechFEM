// Prefer the Windows Edge channel, but allow a local Chromium executable.
const { chromium } = require("playwright-core");

function launchBrowser() {
  const executablePath = process.env.BROWSER_EXECUTABLE;
  return chromium.launch({
    ...(executablePath ? { executablePath } : { channel: process.env.BROWSER_CHANNEL || "msedge" }),
    headless: true,
    args: ["--disable-gpu"],
  });
}

module.exports = { launchBrowser };
