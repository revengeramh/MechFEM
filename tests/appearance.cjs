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
    assert.deepEqual(await state(), { palette: "midnight", theme: "dark", motion: "off" });
    await page.selectOption("#preset", "7");
    await page.click("#run");
    assert.equal(await page.locator(".flow").count(), 0);
    await page.click("[data-view=N]");
    const result = () => page.evaluate(() => JSON.stringify([m, ans.R, ans.peaks]));
    const before = await result();
    await page.click("#theme");
    assert.deepEqual(await state(), { palette: "ivory", theme: "light", motion: "off" });
    await page.click("#effects");
    await page.click("#language");
    await page.waitForURL("**/english.html");
    await page.waitForFunction(()=>m.nodes.length>1&&Math.max(...m.nodes.map(r=>point(r)[0]))-Math.min(...m.nodes.map(r=>point(r)[0]))>100);
    assert.deepEqual(await state(), { palette: "ivory", theme: "light", motion: "on" });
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

test("Three named palettes, home routes and recent drafts are real and preserve model",async()=>{
  const browser=await launchBrowser();
  try{
    const page=await browser.newPage({colorScheme:"dark",reducedMotion:"reduce"});page.setDefaultTimeout(20000);
    const errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
    await page.goto(pathToFileURL(path.resolve(__dirname,"../dist/Windows/ui/english.html")).href,{waitUntil:"domcontentloaded",timeout:60000});
    assert.equal(await page.locator("#homeActions button").count(),6);await page.click("#homeExamples");await page.click('[data-example="7"]');
    const before=await page.evaluate(()=>JSON.stringify([m,ans.R,ans.peaks]));
    await page.click("#appearanceSettings");await page.selectOption("#paletteChoice","graphite");
    assert.equal(await page.evaluate(()=>document.documentElement.dataset.palette),"graphite");
    assert.equal(await page.locator("#stage").evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(29, 33, 37)");
    await page.click("#appearanceClose");await page.click("#theme");assert.equal(await page.evaluate(()=>document.documentElement.dataset.palette),"ivory");
    await page.click("#theme");assert.equal(await page.evaluate(()=>document.documentElement.dataset.palette),"graphite");assert.equal(await page.evaluate(()=>JSON.stringify([m,ans.R,ans.peaks])),before);
    await page.evaluate(()=>localDrafts.record("plane",m));await page.click("#home");assert.ok(await page.locator("#homeRecent .homeDraft").count()>0);await page.click("#begin");
    await page.click("#home");await page.click("#homeSpatial");assert.equal(await page.locator("#spaceDialog").isVisible(),true);await page.keyboard.press("Escape");
    await page.click("#language");await page.waitForURL("**/studio.html");assert.equal(await page.evaluate(()=>document.documentElement.dataset.palette),"graphite");
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test("Update status presents only valid version labels and never runs an installer",async()=>{
  const browser=await launchBrowser();
  try{
    const page=await browser.newPage({reducedMotion:"reduce"});const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve(__dirname,"../dist/Windows/ui/english.html")).href,{waitUntil:"domcontentloaded",timeout:60000});
    await page.click("#begin");assert.equal(await page.locator("body>header #support").isVisible(),true);
    for(const [key,target] of [["telegram","https://t.me/masterofanything"],["email","mailto:amirmasoodhadi@gmail.com"],["repo","https://github.com/revengeramh/MechFEM"]]){
      const link=page.locator("#supportIcon-"+key);assert.equal(await link.isVisible(),true);assert.equal(await link.getAttribute("href"),target);assert.equal(await link.getAttribute("data-out"),key);
    }
    const theme=await page.locator("header .appearance").boundingBox(),support=await page.locator("#topSupportGroup").boundingBox();assert.ok(support.x>=theme.x+theme.width-2);
    const supportLabel=await page.locator("#support").boundingBox(),icons=await page.locator("#topSupportGroup .topSupportIcon").first().boundingBox();assert.ok(icons.y>supportLabel.y+supportLabel.height-2&&icons.width>=32);

    await page.click("#ribbonToggle");assert.equal(await page.locator("#support").isVisible(),true);await page.click("#ribbonToggle");await page.click("#support");
    assert.equal(await page.locator("#checkRelease").isDisabled(),true);
    await page.evaluate(()=>window.mechfemUpdateStatus({state:"available",version:"<unsafe>"}));
    assert.equal(await page.locator("#newReleaseBadge").isVisible(),false);
    await page.evaluate(()=>window.mechfemUpdateStatus({state:"available",version:"1.2.3"}));
    assert.match(await page.locator("#updateStatus").textContent(),/1.2.3/);
    assert.equal(await page.locator("#downloadUpdate").isDisabled(),true);
    await page.evaluate(()=>window.mechfemUpdateStatus({state:"downloaded",version:"1.2.3"}));
    assert.match(await page.locator("#updateStatus").textContent(),/No installation/);
    await page.evaluate(()=>window.mechfemUpdateStatus({state:"current"}));
    assert.equal(await page.locator("#newReleaseBadge").isVisible(),false);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test("Offline searchable Help Center supports both languages and contextual member help",async()=>{
  const browser=await launchBrowser();
  try{
    const page=await browser.newPage({reducedMotion:"reduce"});const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve(__dirname,"../dist/Windows/ui/english.html")).href,{waitUntil:"domcontentloaded",timeout:60000});
    await page.click("#begin");await page.keyboard.press("F1");
    assert.equal(await page.locator("#guide").isVisible(),true);
    await page.fill("#helpSearch","MITC4");assert.ok(await page.locator("#helpTopics button").count()>=2);
    await page.fill("#helpSearch","xyz-not-a-real-topic");assert.match(await page.locator("#helpArticle").textContent(),/No topic/);
    await page.click("#helpClear");assert.ok(await page.locator("#helpTopics button").count()>25);
    async function scrollTopics(){
      const nav=page.locator("#helpTopics"),last=nav.locator("button").last();
      const dims=await nav.evaluate(e=>({scroll:e.scrollHeight,client:e.clientHeight}));
      assert.ok(dims.scroll>dims.client+100, JSON.stringify(dims));
      await nav.hover();await page.mouse.wheel(0,700);
      await page.waitForFunction(()=>document.querySelector("#helpTopics").scrollTop>0);
      await last.click();assert.equal(await last.getAttribute("aria-current"),"true");
      assert.equal(await page.locator("#helpArticle h3").textContent(),await last.textContent());
    }
    await scrollTopics();
    await page.click("#close");await page.click("#msOpen");await page.click("#msHelpButton");
    assert.match(await page.locator("#helpArticle h3").textContent(),/Direct member-point stress/);
    await page.click("#close");await page.click("#language");await page.waitForURL("**/studio.html");
    const faTheme=await page.locator("header .appearance").boundingBox(),faSupport=await page.locator("#topSupportGroup").boundingBox();assert.ok(faSupport.x>=faTheme.x+faTheme.width-2);
    await page.click("#help");await scrollTopics();await page.fill("#helpSearch","پوسته");
    assert.ok(await page.locator("#helpTopics button").count()>=1);
    await page.locator("#helpTopics button").filter({hasText:"تحلیل پوسته"}).click();
    assert.match(await page.locator("#helpArticle").textContent(),/جریمه/);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test("Capture verified engineering workspace previews for review",{
  skip:!process.env.MECHFEM_SCREENSHOTS
},async()=>{
  const fs=require("node:fs");const output=process.env.MECHFEM_SCREENSHOTS;
  fs.mkdirSync(output,{recursive:true});
  const browser=await launchBrowser();
  try{
    const page=await browser.newPage({viewport:{width:1440,height:1000},colorScheme:"dark",reducedMotion:"reduce"});
    const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve(__dirname,"../dist/Windows/ui/english.html")).href,{waitUntil:"domcontentloaded",timeout:60000});
    await page.click("#begin");await page.selectOption("#preset","0");
    assert.equal(await page.locator("#workspaceRibbon").isVisible(),true);
    await page.screenshot({path:path.join(output,"sketch-en.png"),fullPage:true});
    await page.click("[data-view=M]");await page.screenshot({path:path.join(output,"results-en.png"),fullPage:true});
    await page.click("#cadExpandResults");await page.screenshot({path:path.join(output,"results-expanded-en.png"),fullPage:true});
    await page.click("#cadCollapseResults");await page.click("#cadModelGuide");await page.locator("#cadModelGuideDialog").screenshot({path:path.join(output,"model-guide-en.png")});await page.click("#cadModelGuideClose");
    await page.locator("#material > summary").click();
    await page.locator("#material details > summary").click();
    await page.fill("#width","100");await page.fill("#height","200");await page.click("#rect");
    await page.click("#msOpen");await page.check("#msRect");await page.fill("#msHeight","30");await page.fill("#msYield","250");
    assert.equal(await page.locator("#msError").textContent(),"");assert.ok(await page.locator("#msDistribution line").count()>0);
    await page.locator("#memberStress").screenshot({path:path.join(output,"member-stress-en.png")});
    await page.screenshot({path:path.join(output,"member-workspace-en.png"),fullPage:true});
    await page.click("#cadExpandResults");await page.screenshot({path:path.join(output,"member-split-en.png"),fullPage:true});
    await page.click("#msHelpButton");assert.equal(await page.locator("#guide").isVisible(),true);
    await page.locator("#guide").screenshot({path:path.join(output,"help-en.png")});
    await page.locator("#helpTopics").hover();await page.mouse.wheel(0,900);
    await page.waitForFunction(()=>document.querySelector("#helpTopics").scrollTop>0);
    await page.locator("#guide").screenshot({path:path.join(output,"help-scroll-en.png")});
    await page.click("#close");await page.click("#cadCollapseResults");await page.click("#language");await page.waitForURL("**/studio.html");
    await page.waitForFunction(()=>m.nodes.length>1&&Math.max(...m.nodes.map(r=>point(r)[0]))-Math.min(...m.nodes.map(r=>point(r)[0]))>100);
    await page.screenshot({path:path.join(output,"sketch-fa.png"),fullPage:true});
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});


test("Optional CAD micro-interactions respect motion settings and keep numerical state",async()=>{
  const browser=await launchBrowser();
  try{
    const page=await browser.newPage({reducedMotion:"no-preference",viewport:{width:1440,height:900}});
    const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve(__dirname,"../dist/Windows/ui/english.html")).href,{waitUntil:"domcontentloaded",timeout:60000});
    await page.click("#begin");await page.evaluate(()=>replace(examples[1][1]));
    const before=await page.evaluate(()=>JSON.stringify([m,ans.u,ans.R]));
    const motion=()=>page.locator("#cadPane-analysis").evaluate(e=>getComputedStyle(e).animationName);
    const trace=()=>page.locator("#cadMotionMark .motionTrace").evaluate(e=>getComputedStyle(e).animationName);
    assert.match(await trace(),/mfemWireSweep/);
    await page.click('[data-cad-tab="analysis"]');
    assert.match(await motion(),/mfemRibbonReveal/);
    await page.click('[data-view="M"]');
    assert.match(await page.locator("#cadResults").evaluate(e=>getComputedStyle(e).animationName),/mfemResultReveal/);
    await page.click("#effects");
    assert.equal(await motion(),"none");
    assert.equal(await trace(),"none");
    assert.equal(await page.locator("#cadResults").evaluate(e=>getComputedStyle(e).animationName),"none");
    await page.click("#effects");await page.emulateMedia({reducedMotion:"reduce"});
    assert.equal(await motion(),"none");
    assert.equal(await trace(),"none");
    assert.equal(await page.evaluate(()=>JSON.stringify([m,ans.u,ans.R])),before);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});
