// Requires the composed Windows UI, Edge and playwright-core.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { launchBrowser } = require("./browser.cjs");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

// Verify actual Office exports against solved preview tables, not merely file names.
async function checkAnalysisReport(page, button, figures, minTables, pdf=false) {
  const {execFileSync}=require("node:child_process");
  await page.click(button);
  await page.waitForFunction(()=>!document.querySelector("#toWord").disabled);
  assert.equal(await page.locator("#previewReport img").count(),figures);
  assert.equal(await page.locator("#reportMsg").textContent(),"");
  const tables=await page.locator("#previewReport table").evaluateAll(ts=>ts.map(t=>[...t.rows].map(r=>[...r.cells].map(c=>c.textContent))));
  assert.ok(tables.length>=minTables);
  const files=[];
  for(const id of ["#toWord","#toBook"]){
    const done=page.waitForEvent("download");await page.click(id);
    const item=await done;assert.equal(await item.failure(),null);files.push(await item.path());
  }
  execFileSync(process.env.PYTHON||"python",[path.resolve(__dirname,"check_extended_reports.py"),...files,String(figures)],{input:JSON.stringify(tables),stdio:["pipe","inherit","inherit"],timeout:30000});
  if(pdf){
    await page.evaluate(()=>{window.print=()=>{};window.pdfFinished=()=>{};});
    await page.click("#toPdf");
    await page.waitForSelector("#printReport",{state:"attached"});
    const bytes=await page.pdf({printBackground:true});
    assert.ok(bytes.subarray(0,5).toString()==="%PDF-");
    await page.evaluate(()=>document.querySelector("#printReport").remove());
  }
  await page.keyboard.press("Escape");
  await page.waitForSelector("#reportDialog",{state:"hidden"});
}

test("Planar deformation playback uses physical scale without changing the solved model",async()=>{
  const browser=await launchBrowser();
  try{
    const page=await browser.newPage({reducedMotion:"reduce"});page.setDefaultTimeout(20000);
    const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve(__dirname,"../dist/Windows/ui/english.html")).href,{waitUntil:"domcontentloaded",timeout:60000});
    await page.click("#begin");await page.evaluate(()=>replace(examples[1][1]));
    const before=await page.evaluate(()=>JSON.stringify([m,ans.u,ans.R]));
    await page.click('[data-view="D"]');await page.selectOption("#deformScaleMode","real");
    const error=await page.evaluate(()=>{
      const k=0,r=ans.members[k],end=r.at(r.L),[x,y]=point(m.nodes[r.j]);
      const vertices=document.querySelector("#board [data-deformed]").points;
      const actual=vertices.getItem(vertices.numberOfItems-1);
      return Math.hypot(actual.x-(x+end.ux*z),actual.y-(y-end.uy*z));
    });
    assert.ok(error<.001);
    const poly=page.locator("#board [data-deformed]").first();
    const actual=await poly.getAttribute("points");
    await page.selectOption("#deformScaleMode","custom");await page.fill("#deformScale","20");
    const custom=await poly.getAttribute("points");assert.notEqual(custom,actual);
    await page.click("#deformPlay");
    await page.waitForFunction(v=>document.querySelector("#board [data-deformed]").getAttribute("points")!==v,custom);
    await page.click("#deformPlay");
    assert.equal(await poly.getAttribute("points"),custom);
    await page.click('[data-view="stress"]');assert.equal(await page.locator("#stressLegend").count(),1);
    assert.match(await page.locator("#stressLegend").textContent(),/Outer-fiber normal stress/);
    assert.match(await page.locator("#output th").last().textContent(),/Peak absolute outer-fiber normal stress.*MPa/);
    assert.match(await page.locator("#cadResultTitle").textContent(),/Normal stress/);
    assert.equal(await page.locator("#deformControls").isVisible(),false);
    assert.equal(await page.evaluate(()=>JSON.stringify([m,ans.u,ans.R])),before);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test("Planar and spatial panels resize, collapse and persist without editing projects",async()=>{
  const browser=await launchBrowser();
  try{
    const page=await browser.newPage({reducedMotion:"reduce",viewport:{width:1280,height:840}});
    const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve(__dirname,"../dist/Windows/ui/english.html")).href,{waitUntil:"domcontentloaded",timeout:60000});
    await page.click("#begin");
    const before=await page.evaluate(()=>JSON.stringify([m,ans.u,ans.R]));
    const b=await page.locator("#board").boundingBox();await page.mouse.move(b.x+73.2,b.y+88.7);
    assert.match(await page.locator("#xy").textContent(),/Cursor: .*Grid point:/);
    const width=()=>page.locator("#modelPanel").evaluate(el=>el.getBoundingClientRect().width);
    const original=await width();
    await page.locator("#modelSplitter").press("ArrowRight");
    assert.ok(await width()>original);
    const widened=await width();
    await page.click("#modelPanelToggle");
    assert.equal(await page.locator("#modelPanel").isVisible(),false);
    assert.equal(await page.locator("#modelPanelToggle").getAttribute("aria-expanded"),"false");
    await page.keyboard.press("Alt+m");assert.equal(await page.locator("#modelPanel").isVisible(),true);
    assert.ok(Math.abs(await width()-widened)<1);
    assert.equal(await page.evaluate(()=>JSON.stringify([m,ans.u,ans.R])),before);
    await page.click("#modelPanelToggle");await page.reload();await page.click("#begin");
    assert.equal(await page.locator("#modelPanel").isVisible(),false);
    await page.click("#modelPanelToggle");assert.ok(Math.abs(await width()-widened)<1);
    await page.click('[data-cad-tab="analysis"]');await page.click("#space3");await page.click("#portal");
    const spaceBefore=await page.evaluate(()=>sessionStorage.getItem("mechfem.space"));
    const spaceWidth=()=>page.locator("#spatialPanel").evaluate(el=>el.getBoundingClientRect().width);
    const start=await spaceWidth();
    await page.locator("#spatialSplitter").press("ArrowRight");assert.ok(await spaceWidth()>start);
    await page.click("#spatialPanelToggle");assert.equal(await page.locator("#spatialPanel").isVisible(),false);
    await page.click("#spatialPanelToggle");assert.equal(await page.locator("#spatialPanel").isVisible(),true);
    assert.equal(await page.evaluate(()=>sessionStorage.getItem("mechfem.space")),spaceBefore);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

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
    await page.click('[data-cad-tab="model"]');await page.click("#recovery");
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

test("Project downloads round-trip and invalid versions preserve the open project", async () => {
  const fs = require("node:fs/promises");
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    page.setDefaultTimeout(20000);
    page.on("dialog", dialog => dialog.accept());
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve(__dirname, "../dist/Windows/ui/english.html")).href,
      { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.click("#begin");
    await page.selectOption("#preset", "7");
    const result = () => page.evaluate(() => JSON.stringify([m, ans.u, ans.R]));
    const before = await result();
    async function download(button) {
      const pending = page.waitForEvent("download");
      await page.click(button);
      const file = await pending;
      assert.equal(await file.failure(), null);
      assert.ok(file.suggestedFilename().endsWith(".mfem"));
      return fs.readFile(await file.path());
    }
    const saved = await download("#save");
    const project = JSON.parse(saved);
    assert.equal(project.schemaVersion, 1);
    await page.selectOption("#preset", "1");
    assert.notEqual(await result(), before);
    await page.locator("#file").setInputFiles({name:"bridge.mfem",mimeType:"application/json",buffer:saved});
    await page.waitForFunction(expected => JSON.stringify([m,ans.u,ans.R]) === expected, before);
    const bad = Buffer.from(JSON.stringify({...project,schemaVersion:999}));
    await page.locator("#file").setInputFiles({name:"future.mfem",mimeType:"application/json",buffer:bad});
    await page.waitForSelector("#notice", { state:"visible" });
    assert.equal(await result(), before);

    await page.click('[data-cad-tab="analysis"]');await page.click("#space3");
    await page.click("#portal");
    await page.click("#tripod");
    const snapshot3 = () => page.evaluate(() => {
      const d = JSON.parse(sessionStorage.getItem("mechfem.space")).data;
      return JSON.stringify([d.kind, d.nodes, d.edges, d.fixed, d.section]);
    });
    const before3 = await snapshot3();
    const saved3 = await download("#export3");
    assert.equal(JSON.parse(saved3).schemaVersion,1);
    await page.click("#portal");
    assert.notEqual(await snapshot3(),before3);
    await page.locator("#read3").setInputFiles({name:"space.json",mimeType:"application/json",buffer:saved3});
    await page.waitForFunction(expected => {
      const d = JSON.parse(sessionStorage.getItem("mechfem.space")).data;
      return JSON.stringify([d.kind, d.nodes, d.edges, d.fixed, d.section]) === expected;
    }, before3);
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
});

test("Word and Excel exports preserve bridge values in English and Persian", async () => {
  const { execFileSync } = require("node:child_process");
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    page.setDefaultTimeout(20000);
    await page.goto(pathToFileURL(path.resolve(__dirname, "../dist/Windows/ui/english.html")).href,
      {waitUntil:"domcontentloaded",timeout:60000});
    await page.click("#begin");
    await page.selectOption("#preset","7");
    async function report(lang) {
      await page.click("#print");
      await page.waitForSelector("#previewReport img");
      await page.fill("#projectName",lang==="fa"?"خرپای پل":"Bridge validation");
      const files = [];
      for (const id of ["#toWord","#toBook"]) {
        const pending = page.waitForEvent("download");
        await page.click(id);
        const item = await pending;
        assert.equal(await item.failure(),null);
        files.push(await item.path());
      }
      execFileSync(process.env.PYTHON || "python",
        [path.resolve(__dirname,"check_bridge_reports.py"),...files,lang],
        {stdio:"inherit",timeout:30000});
      await page.keyboard.press("Escape");
      await page.waitForSelector("#reportDialog",{state:"hidden"});
    }
    await report("en");
    await page.click("#language");
    await page.waitForURL("**/studio.html");
    await report("fa");
  } finally {
    await browser.close();
  }
});

test("3D vibration uses the real Python bridge, selects modes and clears stale results", async () => {
  const {spawnSync} = require("node:child_process");
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    page.setDefaultTimeout(20000);
    const errors=[];
    page.on("pageerror", e=>errors.push(e.message));
    page.on("dialog", dialog=>dialog.accept());
    await page.exposeFunction("realSpaceEngine", payload => {
      const r=spawnSync(process.env.PYTHON || "python",
        [path.resolve(__dirname,"../windows/engine.py")],
        { input:JSON.stringify(payload),encoding:"utf8",timeout:20000 });
      if(r.status!==0) throw Error(r.stderr || "Python bridge failed");
      const data=JSON.parse(r.stdout);
      if(data.error) throw Error(data.error);
      return data;
    });
    await page.goto(pathToFileURL(path.resolve(__dirname,"../dist/Windows/ui/english.html")).href,{waitUntil:"domcontentloaded",timeout:60000});
    await page.click("#begin");
    await page.evaluate(()=>{ engine=window.realSpaceEngine; });
    await page.click('[data-cad-tab="analysis"]');await page.click("#space3");
    await page.click("#modal3");
    await page.waitForSelector("#spaceHz table");
    assert.equal(await page.locator("#spaceMode option").count(),3);
    const before=await page.locator("#spaceShape").textContent();
    await page.selectOption("#spaceMode","1");
    assert.notEqual(await page.locator("#spaceShape").textContent(),before);
    assert.ok(await page.locator("#spacePlot [data-moved]").count()>0);
    await page.click("#play3");
    await page.waitForFunction(()=>document.querySelector("#play3").getAttribute("aria-pressed")==="true");
    await page.click("#play3");assert.equal(await page.locator("#play3").getAttribute("aria-pressed"),"false");
    await checkAnalysisReport(page,"#modalReport3",1,5);
    await page.fill("#rho3","1000");
    assert.equal(await page.locator("#spaceHz").count(),0);
    await page.click("#modal3");
    await page.waitForSelector("#spaceHz");
    await page.click("#portal");
    await page.click("#modal3");
    await page.waitForSelector("#spaceHz");
    assert.equal(await page.locator("#spaceMode option").count(),6);
    await page.click("#run3");
    await page.waitForSelector("#report3");
    assert.equal(await page.locator("#spaceHz").count(),0);
    await page.selectOption("#scaleMode3","real");assert.ok((await page.locator("#motionScale3").textContent()).startsWith("×1"));
    const endpoints=()=>page.locator("#spacePlot [data-moved]").evaluateAll(lines=>lines.map(l=>["x1","y1","x2","y2"].map(k=>l.getAttribute(k))));
    const real=await endpoints();
    await page.selectOption("#scaleMode3","custom");await page.fill("#scale3","25");
    assert.notDeepEqual(await endpoints(),real);
    await page.selectOption("#stressMode3","stress");assert.equal(await page.locator("#stressLegend3").count(),1);
    assert.equal(await page.locator("#solid").isDisabled(),true);
    await page.click("#play3");await page.keyboard.press("Escape");
    await page.waitForFunction(()=>document.querySelector("#play3").getAttribute("aria-pressed")==="false");
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
});

test("Load combinations edit independent load cases, preserve sketch and export envelopes", async () => {
  const browser=await launchBrowser();
  try {
    const page=await browser.newPage({reducedMotion:"reduce"});
    page.setDefaultTimeout(20000);
    page.on("dialog", d=>d.accept());
    const errors=[];
    page.on("pageerror", e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve(__dirname,"../dist/Windows/ui/english.html")).href,{waitUntil:"domcontentloaded",timeout:60000});
    await page.click("#begin");
    await page.evaluate(()=>replace(examples[0][1]));
    const before=await page.evaluate(()=>JSON.stringify([m,ans.u,ans.R]));
    await page.click('[data-cad-tab="analysis"]');await page.click("#loadCases");
    await page.selectOption("#lcCase","1");
    await page.fill('#lcLoads input[data-field="nodal"][data-row="1"][data-col="1"]',"5");
    await page.click("#lcRun");
    await page.waitForSelector("#lcCsv");
    assert.equal(await page.locator("#lcOutput table").count(),4);
    await checkAnalysisReport(page,"#lcReport",0,10);
    const pending=page.waitForEvent("download");
    await page.click("#lcCsv");
    const file=await pending;
    assert.equal(file.suggestedFilename(),"MechFEM-load-combinations.csv");
    assert.equal(await file.failure(),null);
    await page.fill('#lcFactors input[data-row="0"][data-col="0"]',"2");
    assert.equal(await page.locator("#lcCsv").count(),0);
    await page.click("#lcRun");
    await page.waitForSelector("#lcCsv");
    await page.keyboard.press("Escape");
    assert.equal(await page.evaluate(()=>JSON.stringify([m,ans.u,ans.R])),before);
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
});

test("Moving load dialogue shows exact governing moment and invalidates on edit",async()=>{
  const browser=await launchBrowser();
  try{
    const page=await browser.newPage({reducedMotion:"reduce"});
    page.on("dialog",d=>d.accept());
    const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve(__dirname,"../dist/Windows/ui/english.html")).href,{waitUntil:"domcontentloaded",timeout:60000});
    await page.click("#begin");
    await page.click('[data-cad-tab="analysis"]');await page.click("#influence");
    await page.waitForSelector("#infCsv");
    const rows=page.locator("#infEnvelope tbody tr");
    assert.equal(await rows.count(),4);
    assert.equal(Number(await rows.nth(3).locator("td").nth(4).textContent()),400);
    await checkAnalysisReport(page,"#infReport",2,4);
    await page.fill("#infL","4");
    assert.equal(await page.locator("#infCsv").count(),0);
    await page.click("#infRun");
    assert.ok(await page.locator("#infError").textContent());
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test("Fatigue dialog checks Miner estimate, enables Goodman and rejects extrapolation",async()=>{
  const browser=await launchBrowser();
  try{
    const page=await browser.newPage({reducedMotion:"reduce"});
    page.on("dialog",d=>d.accept());const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve(__dirname,"../dist/Windows/ui/english.html")).href,{waitUntil:"domcontentloaded",timeout:60000});
    await page.click("#begin");await page.click('[data-cad-tab="advanced"]');await page.click("#fatigue");await page.waitForSelector("#fatCsv");
    assert.equal(Number(await page.locator("#fatTotal").textContent()),.3);
    await checkAnalysisReport(page,"#fatReport",1,3,true);
    await page.fill("#fatBlocks","160,100,100000");assert.equal(await page.locator("#fatTotal").count(),0);
    await page.click("#fatRun");assert.ok(await page.locator("#fatError").textContent());
    await page.check("#fatGoodman");await page.click("#fatRun");await page.waitForSelector("#fatTotal");
    assert.equal(Number(await page.locator("#fatTotal").textContent()),1);
    await page.fill("#fatBlocks","10,0,100");await page.click("#fatRun");assert.ok(await page.locator("#fatError").textContent());
    assert.equal(await page.locator("#fatCsv").count(),0);assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test("Nonlinear truss dialog uses real engine and preserves sketch",async()=>{
  const {spawnSync}=require("node:child_process"),browser=await launchBrowser();
  try{
    const page=await browser.newPage({reducedMotion:"reduce"});page.setDefaultTimeout(20000);
    page.on("dialog",d=>d.accept());const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.exposeFunction("realNonlinearEngine",payload=>{
      const p=spawnSync(process.env.PYTHON||"python",[path.resolve(__dirname,"../windows/engine.py")],{input:JSON.stringify(payload),encoding:"utf8",timeout:20000});
      if(p.status!==0)throw Error(p.stderr||"Python failed");const r=JSON.parse(p.stdout);if(r.error)throw Error(r.error);return r;
    });
    await page.goto(pathToFileURL(path.resolve(__dirname,"../dist/Windows/ui/english.html")).href,{waitUntil:"domcontentloaded",timeout:60000});
    await page.click("#begin");await page.evaluate(()=>{engine=window.realNonlinearEngine;replace(examples[0][1]);});
    const before=await page.evaluate(()=>JSON.stringify(m));await page.click('[data-cad-tab="advanced"]');await page.click("#nonlinear");await page.click("#nlRun");await page.waitForSelector("#nlCsv");
    const rows=page.locator("#nlNodes tbody tr");assert.equal(await rows.count(),3);assert.ok(Number(await rows.nth(2).locator("td").nth(2).textContent())<0);
    await page.fill("#nlSteps","40");assert.equal(await page.locator("#nlCsv").count(),0);await page.click("#nlRun");await page.waitForSelector("#nlCsv");
    await page.selectOption("#nlCase","plastic");assert.equal(await page.locator("#nlCsv").count(),0);
    await page.click("#nlRun");await page.waitForSelector("#nlCsv");
    const final=Number(await page.locator("#nlNodes tbody tr").nth(1).locator("td").nth(1).textContent());
    assert.ok(Math.abs(final+3.5)<.001);assert.ok(Math.abs(Number(await page.locator("#nlMembers tbody tr td").nth(4).textContent())-.01)<1e-6);
    assert.equal(await page.locator("#nlMaterialPath svg").count(),1);
    await checkAnalysisReport(page,"#nlReport",2,8);
    assert.deepEqual(errors,[]);await page.keyboard.press("Escape");assert.equal(await page.evaluate(()=>JSON.stringify(m)),before);
  }finally{await browser.close();}
});

test("Plate dialog uses actual MITC4 engine and pressure/mesh inputs",async()=>{
  const {spawnSync}=require("node:child_process"),browser=await launchBrowser();
  try{
    const page=await browser.newPage({reducedMotion:"reduce"});page.setDefaultTimeout(30000);
    page.on("dialog",d=>d.accept());const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.exposeFunction("realPlateEngine",payload=>{
      const p=spawnSync(process.env.PYTHON||"python",[path.resolve(__dirname,"../windows/engine.py")],{input:JSON.stringify(payload),encoding:"utf8",timeout:30000});
      if(p.status!==0)throw Error(p.stderr||"Python failed");const r=JSON.parse(p.stdout);if(r.error)throw Error(r.error);return r;
    });
    await page.goto(pathToFileURL(path.resolve(__dirname,"../dist/Windows/ui/english.html")).href,{waitUntil:"domcontentloaded",timeout:60000});
    await page.click("#begin");await page.evaluate(()=>{engine=window.realPlateEngine;replace(examples[0][1]);});
    const before=await page.evaluate(()=>JSON.stringify(m));await page.click('[data-cad-tab="advanced"]');await page.click("#plate");await page.click("#plRun");await page.waitForSelector("#plCsv");
    assert.ok(Math.abs(Number(await page.locator("#plCenter").textContent())-.14021)<.002);
    assert.equal(await page.locator("#plOut [data-plate-cell]").count(),64);assert.equal(await page.locator("#plAnalytic").count(),1);
    await checkAnalysisReport(page,"#plReport",1,5);
    await page.selectOption("#plBoundary","clamped");assert.equal(await page.locator("#plCsv").count(),0);await page.click("#plRun");await page.waitForSelector("#plCsv");
    assert.equal(await page.locator("#plAnalytic").count(),0);assert.deepEqual(errors,[]);
    await page.keyboard.press("Escape");assert.equal(await page.evaluate(()=>JSON.stringify(m)),before);
  }finally{await browser.close();}
});

test("Shell dialog uses native facet solver, cylinder benchmark and folded mesh",async()=>{
  const {spawnSync}=require("node:child_process"),browser=await launchBrowser();
  try{
    const page=await browser.newPage({reducedMotion:"reduce"});page.setDefaultTimeout(30000);
    page.on("dialog",d=>d.accept());const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.exposeFunction("realShellEngine",payload=>{
      const p=spawnSync(process.env.PYTHON||"python",[path.resolve(__dirname,"../windows/engine.py")],{input:JSON.stringify(payload),encoding:"utf8",timeout:30000});
      if(p.status!==0)throw Error(p.stderr||"Python failed");const r=JSON.parse(p.stdout);if(r.error)throw Error(r.error);return r;
    });
    await page.goto(pathToFileURL(path.resolve(__dirname,"../dist/Windows/ui/english.html")).href,{waitUntil:"domcontentloaded",timeout:60000});
    await page.click("#begin");await page.evaluate(()=>{engine=window.realShellEngine;replace(examples[0][1]);});
    const before=await page.evaluate(()=>JSON.stringify(m));await page.click('[data-cad-tab="advanced"]');await page.click("#shell");await page.click("#shRun");await page.waitForSelector("#shCsv");
    assert.ok(Math.abs(Number(await page.locator("#shRadial").textContent())-.0004903926)<1e-8);
    assert.equal(await page.locator("#shOut [data-shell-cell]").count(),32);
    await checkAnalysisReport(page,"#shReport",1,8);
    await page.selectOption("#shKind","folded");assert.equal(await page.locator("#shCsv").count(),0);await page.click("#shRun");await page.waitForSelector("#shCsv");
    assert.equal(await page.locator("#shFacetRef").count(),0);assert.equal(await page.locator("#shOut [data-shell-cell]").count(),16);assert.deepEqual(errors,[]);
    await page.keyboard.press("Escape");assert.equal(await page.evaluate(()=>JSON.stringify(m)),before);
  }finally{await browser.close();}
});

test("Reference catalog applies chosen properties, protects unsupported axes and 3D sections",async()=>{
  const browser=await launchBrowser();
  try{
    const page=await browser.newPage({reducedMotion:"reduce"});page.setDefaultTimeout(30000);
    page.on("dialog",d=>d.accept());const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve(__dirname,"../dist/Windows/ui/english.html")).href,{waitUntil:"domcontentloaded",timeout:60000});
    await page.click("#begin");await page.evaluate(()=>replace(examples[0][1]));const before=await page.evaluate(()=>m.section.slice());
    await page.click('[data-cad-tab="model"]');await page.click("#catalog");await page.selectOption("#catSection","UPN 200");await page.selectOption("#catAxis","minor");assert.equal(await page.locator("#catApply").isDisabled(),true);
    await page.selectOption("#catAxis","major");await page.selectOption("#catSection","IPE 200");await page.check("#catUseMaterial");await page.selectOption("#catMaterial","S355JR");
    await page.fill("#catThickness","141");assert.equal(await page.locator("#catApply").isDisabled(),true);await page.fill("#catThickness","8.5");await page.click("#catApply");
    assert.deepEqual(await page.evaluate(()=>m.section.slice()),[210,28.5,1940,100]);await page.keyboard.press("Control+z");assert.deepEqual(await page.evaluate(()=>m.section.slice()),before);
    await page.click('[data-cad-tab="analysis"]');await page.click("#space3");await page.click("#portal");await page.locator("details").filter({has:page.locator("#catalog3")}).locator("summary").click();await page.click("#catalog3");
    await page.selectOption("#catSection","SHS 150x150x5");assert.equal(await page.locator("#catApply").isDisabled(),true);
    await page.selectOption("#catSection","IPE 200");await page.click("#catApply");
    assert.equal(Number(await page.locator('input[data-prop="1"]').inputValue()),28.5);assert.equal(Number(await page.locator('input[data-prop="5"]').inputValue()),6.92);
    assert.equal(await page.locator("#profilePreview3").getAttribute("data-profile"),"IPE 200");
    assert.equal(await page.locator("#profilePreview3 svg path").count(),1);
    assert.equal(await page.evaluate(()=>JSON.parse(sessionStorage.getItem("mechfem.space")).data.profile),"IPE 200");
    const webgl=await page.evaluate(()=>Boolean(document.createElement("canvas").getContext("webgl2")));
    await page.click("#solid");
    if(webgl){assert.match(await page.locator("#profileView3").textContent(),/physical dimensions/);assert.equal(await page.locator("#gpu").isVisible(),true);assert.equal(await page.evaluate(()=>document.querySelector("#gpu").getContext("webgl2").getError()),0);await page.click("#solid");}
    else assert.match(await page.locator("#spaceStatus").textContent(),/unavailable/);
    const pending=page.waitForEvent("download");await page.click("#export3");const file=await pending;
    const saved=await require("node:fs/promises").readFile(await file.path());assert.equal(JSON.parse(saved).profile,"IPE 200");
    await page.click("#tripod");await page.locator("#read3").setInputFiles({name:"profile.mfem",mimeType:"application/json",buffer:saved});
    await page.waitForFunction(()=>JSON.parse(sessionStorage.getItem("mechfem.space")).data.profile==="IPE 200");
    await page.locator("details").filter({has:page.locator("#catalog3")}).locator("summary").click();
    await page.fill('input[data-prop="1"]',"30");
    assert.equal(await page.locator("#profilePreview3").getAttribute("data-profile"),"custom");
    assert.equal(await page.evaluate(()=>JSON.parse(sessionStorage.getItem("mechfem.space")).data.profile),undefined);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test("Unit converter edits planar model in US units without changing topology",async()=>{
  const browser=await launchBrowser();
  try{
    const page=await browser.newPage({reducedMotion:"reduce"});page.setDefaultTimeout(30000);
    page.on("dialog",d=>d.accept());const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve(__dirname,"../dist/Windows/ui/english.html")).href,{waitUntil:"domcontentloaded",timeout:60000});
    await page.click("#begin");await page.evaluate(()=>replace(examples[0][1]));const before=await page.evaluate(()=>JSON.stringify(m));
    await page.click('[data-cad-tab="model"]');await page.click("#units");await page.selectOption("#unitFrom","in");await page.selectOption("#unitTo","mm");assert.match(await page.locator("#unitResult").textContent(),/25.4 mm/);
    await page.click("#unitModelTab");await page.selectOption("#unitSystem","us");
    assert.ok(Math.abs(Number(await page.locator('[data-model-unit="n1-0"]').inputValue())-3/.3048)<1e-10);
    await page.fill('[data-model-unit="n1-4"]',"-2");await page.selectOption("#unitSystem","metric");assert.ok(Math.abs(Number(await page.locator('[data-model-unit="n1-4"]').inputValue())+8.896443230521)<1e-10);
    assert.equal(await page.evaluate(()=>JSON.stringify(m)),before);await page.click("#unitApply");
    assert.ok(Math.abs(await page.evaluate(()=>m.nodes[1][4])+8.896443230521)<1e-10);assert.deepEqual(await page.evaluate(()=>m.edges),JSON.parse(before).edges);
    await page.keyboard.press("Control+z");assert.equal(await page.evaluate(()=>JSON.stringify(m)),before);
    await page.click('[data-cad-tab="analysis"]');await page.click("#space3");await page.locator("details").filter({has:page.locator("#units3")}).locator("summary").click();await page.click("#units3");await page.click("#unitModelTab");await page.selectOption("#unitSystem","us");
    await page.fill('[data-model-unit="rho"]',"490");await page.click("#unitApply");
    assert.ok(Math.abs(Number(await page.locator("#rho3").inputValue())-490*16.01846337396)<1e-6);assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test("DXF import previews and applies geometry atomically; export produces real DXF",async()=>{
  const {spawnSync}=require("node:child_process"),fs=require("node:fs"),browser=await launchBrowser();
  try{
    const page=await browser.newPage({reducedMotion:"reduce"});page.setDefaultTimeout(30000);
    page.on("dialog",d=>d.accept());const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.exposeFunction("realDxfEngine",payload=>{
      const p=spawnSync(process.env.PYTHON||"python",[path.resolve(__dirname,"../windows/engine.py")],{input:JSON.stringify(payload),encoding:"utf8",timeout:30000});
      if(p.status!==0)throw Error(p.stderr||"Python failed");const r=JSON.parse(p.stdout);if(r.error)throw Error(r.detail||r.error);return r;
    });
    await page.goto(pathToFileURL(path.resolve(__dirname,"../dist/Windows/ui/english.html")).href,{waitUntil:"domcontentloaded",timeout:60000});
    await page.click("#begin");await page.evaluate(()=>{engine=window.realDxfEngine;replace(examples[0][1]);});
    const before=await page.evaluate(()=>JSON.stringify(m));await page.click('[data-cad-tab="model"]');await page.click("#exchange");
    const raw=[0,"SECTION",2,"HEADER",9,"$INSUNITS",70,4,0,"ENDSEC",0,"SECTION",2,"ENTITIES",0,"LWPOLYLINE",90,3,70,1,10,0,20,0,10,2000,20,0,10,2000,20,1000,0,"CIRCLE",10,0,20,0,40,1,0,"ENDSEC",0,"EOF"].join("\n")+"\n";
    await page.locator("#dxfFile").setInputFiles({name:"profile.dxf",mimeType:"text/plain",buffer:Buffer.from(raw)});await page.click("#dxfRead");await page.waitForFunction(()=>document.querySelector("#dxfError").textContent.includes("Unsupported"));
    assert.equal(await page.evaluate(()=>JSON.stringify(m)),before);await page.check("#dxfIgnore");await page.click("#dxfRead");await page.waitForSelector("#dxfApply");
    assert.match(await page.locator("#dxfCounts").textContent(),/3 nodes.*3 members/);assert.match(await page.locator("#dxfImportReport").textContent(),/CIRCLE: 1/);assert.equal(await page.evaluate(()=>JSON.stringify(m)),before);
    await page.click("#dxfApply");assert.deepEqual(await page.evaluate(()=>m.nodes),[[0,0,0,0,0,0],[2,0,0,0,0,0],[2,1,0,0,0,0]]);
    await page.click('[data-cad-tab="model"]');await page.click("#exchange");await page.selectOption("#dxfOutUnit","mm");const pending=page.waitForEvent("download");await page.click("#dxfWrite");const download=await pending;assert.equal(download.suggestedFilename(),"MechFEM-geometry.dxf");const content=fs.readFileSync(await download.path(),"utf8");assert.match(content,/\$INSUNITS\s+70\s+4/);assert.equal((content.match(/\nLINE\n/g)||[]).length,3);
    await page.keyboard.press("Escape");await page.keyboard.press("Control+z");assert.equal(await page.evaluate(()=>JSON.stringify(m)),before);assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test("Abaqus export creates B23 and B33 decks and requires explicit varying-load approval",async()=>{
  const {spawnSync}=require("node:child_process"),fs=require("node:fs"),browser=await launchBrowser();
  try{
    const page=await browser.newPage({reducedMotion:"reduce"});page.setDefaultTimeout(30000);
    page.on("dialog",d=>d.accept());const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.exposeFunction("realAbaqusEngine",payload=>{
      const p=spawnSync(process.env.PYTHON||"python",[path.resolve(__dirname,"../windows/engine.py")],{input:JSON.stringify(payload),encoding:"utf8",timeout:30000});
      if(p.status!==0)throw Error(p.stderr||"Python failed");const r=JSON.parse(p.stdout);if(r.error)throw Error(r.detail||r.error);return r;
    });
    await page.goto(pathToFileURL(path.resolve(__dirname,"../dist/Windows/ui/english.html")).href,{waitUntil:"domcontentloaded",timeout:60000});
    await page.click("#begin");await page.evaluate(()=>{engine=window.realAbaqusEngine;replace(examples[3][1]);});
    const before=await page.evaluate(()=>JSON.stringify(m));await page.click('[data-cad-tab="model"]');await page.click("#exchange");await page.click("#abaqusExport");
    await page.click("#abWrite");assert.match(await page.locator("#abStatus").textContent(),/explicit/);await page.check("#abEquivalent");
    let pending=page.waitForEvent("download");await page.click("#abWrite");let file=await pending;assert.equal(file.suggestedFilename(),"MechFEM-B23.inp");let content=fs.readFileSync(await file.path(),"utf8");assert.match(content,/type=B23/);assert.match(content,/WARNING: varying line loads/);assert.match(content,/\*Cload/);
    assert.equal(await page.evaluate(()=>JSON.stringify(m)),before);await page.keyboard.press("Escape");await page.keyboard.press("Escape");
    await page.click('[data-cad-tab="analysis"]');await page.click("#space3");await page.click("#portal");await page.click("#abaqus3");pending=page.waitForEvent("download");await page.click("#abWrite");file=await pending;content=fs.readFileSync(await file.path(),"utf8");assert.match(content,/type=B33/);assert.match(content,/MEMBER_1/);assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test("Contextual Mohr circle follows live selected member and validates section geometry",async()=>{
  const browser=await launchBrowser();
  try{
    const page=await browser.newPage({reducedMotion:"reduce"});const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve(__dirname,"../dist/Windows/ui/english.html")).href,{waitUntil:"domcontentloaded",timeout:60000});
    await page.click("#begin");
    await page.evaluate(()=>replace(model("frame",[node(0,0,3),node(2,0,0,0,-10)],[bar(0,1)])));
    await page.evaluate(()=>{m.section=[200,200,6666.666666666667,100];refresh();});
    await page.click("#msOpen");await page.fill("#msStation","50");
    assert.equal(await page.locator("#msCircle circle").count()>0,true);
    assert.ok((await page.locator("#msTable").textContent()).includes("von Mises"));
    assert.match(await page.locator("#msSummary").textContent(),/Major in-plane principal stress/);
    const before=await page.evaluate(()=>JSON.stringify(m));
    await page.check("#msRect");await page.fill("#msHeight","0");
    assert.equal(await page.locator("#msError").textContent(),"");
    await page.fill("#msYield","250");assert.match(await page.locator("#msTable").textContent(),/n VM/);
    await page.fill("#msStation","101");assert.equal(await page.locator("#msReport").isDisabled(),true);
    await page.fill("#msStation","25");assert.equal(await page.locator("#msReport").isDisabled(),false);
    assert.equal(await page.locator("#memberStressMarker").count(),1);
    assert.ok(await page.locator("#msDistribution line").count()>0);
    await checkAnalysisReport(page,"#msReport",2,2);
    assert.equal(await page.evaluate(()=>JSON.stringify(m)),before);
    const shear=async()=>Number(await page.locator("#msTable tr").filter({hasText:"τxy (MPa)"}).locator("td").last().textContent());
    const priorShear=await shear();
    await page.evaluate(()=>update(()=>m.nodes[1][4]*=2));
    await page.waitForFunction(old=>Math.abs(Number([...document.querySelectorAll("#msTable tr")].find(r=>r.textContent.includes("τxy (MPa)")).lastElementChild.textContent)-2*old)<1e-6,priorShear);
    assert.equal(await page.locator("#msReport").isDisabled(),false);
    await page.evaluate(()=>{m.section[2]=5000;refresh();});
    await page.waitForFunction(()=>!document.querySelector("#msRect").checked);
    const inconsistent=await page.evaluate(()=>JSON.stringify(m.section));
    await page.check("#msRect");assert.match(await page.locator("#msError").textContent(),/inconsistent/);
    assert.equal(await page.locator("#msPreviewNotice").isVisible(),true);
    assert.equal(await page.locator("#msRectFix").isVisible(),true);
    assert.ok(await page.locator("#msCircle circle").count()>0);
    assert.match(await page.locator("#msTable").textContent(),/von Mises/);
    assert.doesNotMatch(await page.locator("#msTable").textContent(),/τ\(y=0\)/);
    assert.equal(await page.locator("#msReport").isDisabled(),true);
    assert.equal(await page.evaluate(()=>JSON.stringify(m.section)),inconsistent);
    await page.click("#msRectApply");assert.match(await page.locator("#msRectInputError").textContent(),/positive/);
    await page.fill("#msRectWidth","100");await page.fill("#msRectDepth","200");
    await page.click("#msRectApply");
    await page.waitForFunction(()=>m.section[1]===200&&Math.abs(m.section[2]-6666.666666666667)<1e-8&&document.querySelector("#msRect").checked);
    assert.equal(await page.locator("#msPreviewNotice").isVisible(),false);
    assert.equal(await page.locator("#msRectFix").isVisible(),false);
    assert.equal(await page.locator("#msReport").isDisabled(),false);
    assert.ok(await page.locator("#msCircle circle").count()>0);
    assert.match(await page.locator("#msTable").textContent(),/τ\(y=0\)/);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test("Grouped sketch tools, viewport pan, grid and member shortcuts preserve engineering state",async()=>{
  const browser=await launchBrowser();
  try{
    const page=await browser.newPage({reducedMotion:"reduce",viewport:{width:1280,height:900}});
    const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve(__dirname,"../dist/Windows/ui/english.html")).href,{waitUntil:"domcontentloaded",timeout:60000});
    await page.click("#begin");
    assert.equal(await page.locator("#workspaceRibbon .ribbonGroup").count(),4);
    await page.click("#ribbonToggle");assert.equal(await page.locator("#workspaceRibbon").isVisible(),false);
    await page.click("#ribbonToggle");assert.equal(await page.locator("#workspaceRibbon").isVisible(),true);
    const before=await page.evaluate(()=>JSON.stringify([m,ans.u,ans.R]));
    const box=await page.locator("#board").boundingBox(),origin=await page.evaluate(()=>[ox,oy,z]);
    await page.mouse.move(box.x+90,box.y+100);await page.mouse.down({button:"middle"});
    await page.mouse.move(box.x+140,box.y+130,{steps:5});await page.mouse.up({button:"middle"});
    const shifted=await page.evaluate(()=>[ox,oy,z]);
    assert.ok(Math.abs(shifted[0]-origin[0]-50)<2);assert.ok(Math.abs(shifted[1]-origin[1]-30)<2);assert.equal(shifted[2],origin[2]);
    await page.click("#panTool");assert.equal(await page.locator("#panTool").getAttribute("aria-pressed"),"true");
    const box2=await page.locator("#board").boundingBox();
    await page.mouse.move(box2.x+100,box2.y+100);await page.mouse.down();await page.mouse.move(box2.x+120,box2.y+130,{steps:4});await page.mouse.up();
    await page.keyboard.press("Escape");assert.equal(await page.locator("#panTool").getAttribute("aria-pressed"),"false");
    await page.uncheck("#gridVisual");assert.equal(await page.locator('#board rect[fill="url(#dots)"]').evaluate(el=>getComputedStyle(el).display),"none");
    await page.check("#gridVisual");await page.click("#fit");
    const b=await page.locator("#board").boundingBox(),member=await page.evaluate(()=>{
      const [i,j]=m.edges[0],x=(m.nodes[i][0]+m.nodes[j][0])/2,y=(m.nodes[i][1]+m.nodes[j][1])/2;
      return point([x,y]);
    });
    await page.mouse.click(b.x+member[0],b.y+member[1]);
    await page.locator('[data-quick="mohr"]').click();assert.equal(await page.locator("#memberStress").evaluate(el=>el.open),true);
    assert.equal(await page.evaluate(()=>JSON.stringify([m,ans.u,ans.R])),before);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test("CAD command tabs, feature tree and result dock keep solved data unchanged",async()=>{
  const browser=await launchBrowser();
  try{
    const page=await browser.newPage({reducedMotion:"reduce",viewport:{width:1440,height:900}});
    const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve(__dirname,"../dist/Windows/ui/english.html")).href,{waitUntil:"domcontentloaded",timeout:60000});
    await page.click("#begin");await page.evaluate(()=>replace(examples[1][1]));
    const before=await page.evaluate(()=>JSON.stringify([m,ans.u,ans.R]));
    assert.equal(await page.locator('[data-cad-tab="sketch"]').getAttribute("aria-selected"),"true");
    assert.equal(await page.locator("#vibrate").isVisible(),false);
    await page.click('[data-cad-tab="analysis"]');
    assert.equal(await page.locator("#vibrate").isVisible(),true);assert.equal(await page.locator("#fatigue").isVisible(),false);
    await page.click('[data-cad-tab="sketch"]');
    assert.equal(await page.locator("#cadJoints .cadTreeRow").count(),await page.evaluate(()=>m.nodes.length));
    await page.locator("#cadJoints .cadTreeRow").last().click();
    assert.equal(await page.locator("#cadJoints .cadTreeRow").last().getAttribute("aria-pressed"),"true");
    await page.click("#cadMemberSummary");await page.locator("#cadMembers .cadTreeRow").first().click();
    assert.equal(await page.evaluate(()=>sel[0]),"e");
    assert.equal(await page.locator("#cadResultBody").isVisible(),false);
    await page.click("#cadCollapseResults");assert.equal(await page.locator("#cadResultBody").isVisible(),true);
    await page.click("#cadCollapseResults");assert.equal(await page.locator("#cadResultBody").isVisible(),false);
    await page.click('[data-view="D"]');assert.equal(await page.locator("#cadResultBody").isVisible(),true);
    await page.click("#msOpen");
    assert.equal(await page.locator("#cadResults").getAttribute("data-size"),"expanded");
    assert.equal(await page.locator("#memberStress").evaluate(el=>el.open),true);
    const large=await page.locator("#cadResults").boundingBox();assert.ok(large.width>1200,JSON.stringify(large));
    assert.equal(await page.locator("#board").isVisible(),false);
    await page.click("#cadExpandResults");assert.equal(await page.locator("#cadResults").getAttribute("data-size"),"normal");
    const canvas=await page.locator("#board").boundingBox();assert.ok(canvas.width>500&&canvas.height>=170,JSON.stringify(canvas));
    const split=await page.locator("#cadResults").boundingBox();assert.ok(split.width<large.width*.7&&split.y<canvas.y+100,JSON.stringify(split));
    assert.equal(await page.locator("#memberStress").evaluate(el=>el.open),true);
    await page.fill("#cadCommandSearch","Vibration");
    assert.equal(await page.locator("#cadCommandMatches button").count(),1);
    await page.locator("#cadCommandMatches button").first().click();assert.equal(await page.locator("#dynamics").isVisible(),true);
    await page.keyboard.press("Escape");
    assert.equal(await page.evaluate(()=>JSON.stringify([m,ans.u,ans.R])),before);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test("Planar modal result player uses actual eigenmodes and preserves static model",async()=>{
  const browser=await launchBrowser();
  try{
    const page=await browser.newPage({reducedMotion:"reduce",viewport:{width:1440,height:900}});
    const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.exposeFunction("realModalEngine",payload=>{
      const r=require("node:child_process").spawnSync(process.env.PYTHON||"python",[path.resolve(__dirname,"../windows/engine.py")],{input:JSON.stringify(payload),encoding:"utf8",timeout:20000});
      if(r.status!==0)throw Error(r.stderr||"Python bridge failed");
      const data=JSON.parse(r.stdout);if(data.error)throw Error(data.error);return data;
    });
    await page.goto(pathToFileURL(path.resolve(__dirname,"../dist/Windows/ui/english.html")).href,{waitUntil:"domcontentloaded",timeout:60000});
    await page.click("#begin");await page.evaluate(()=>{replace(examples[1][1]);engine=window.realModalEngine;});
    const before=await page.evaluate(()=>JSON.stringify([m,ans.u,ans.R]));
    await page.click('[data-cad-tab="analysis"]');await page.click("#vibrate");await page.click("#calculate");
    await page.waitForSelector("#modeNumber");assert.ok(await page.locator("#modeNumber option").count()>1);
    const points=()=>page.locator("#modeDeformed polyline").evaluateAll(els=>els.map(el=>el.getAttribute("points")));
    const initial=await points();await page.click("#modeNext");assert.notDeepEqual(await points(),initial);
    await page.locator("#modeAmplitude").press("Home");assert.equal(await page.locator("#modeAmplitudeValue").textContent(),"0%");
    const stationary=await points();await page.locator("#modeAmplitude").press("End");assert.notDeepEqual(await points(),stationary);
    await page.uncheck("#modeReference");assert.equal(await page.locator("#modeOriginal").isVisible(),false);
    await page.click("#pause");assert.equal(await page.locator("#pause").getAttribute("aria-pressed"),"true");
    await page.click("#pause");assert.equal(await page.locator("#pause").getAttribute("aria-pressed"),"false");
    if(process.env.MECHFEM_SCREENSHOTS){
      const fs=require("node:fs");fs.mkdirSync(process.env.MECHFEM_SCREENSHOTS,{recursive:true});
      await page.locator("#dynamics").screenshot({path:path.join(process.env.MECHFEM_SCREENSHOTS,"modal-en.png")});
    }
    assert.equal(await page.locator("#dynamicResult").isVisible(),true);
    await page.keyboard.press("Escape");assert.equal(await page.evaluate(()=>JSON.stringify([m,ans.u,ans.R])),before);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test("Draw a cantilever from blank using CAD canvas and contextual property navigation",async()=>{
  const browser=await launchBrowser();
  try{
    const page=await browser.newPage({reducedMotion:"reduce",viewport:{width:1440,height:900}});
    page.on("dialog",d=>d.accept());const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve(__dirname,"../dist/Windows/ui/english.html")).href,{waitUntil:"domcontentloaded",timeout:60000});
    await page.click("#begin");await page.selectOption("#type","beam");await page.click("#blank");
    const canvasPoint=async xy=>{
      const b=await page.locator("#board").boundingBox(),p=await page.evaluate(x=>point(x),xy);
      return [b.x+p[0],b.y+p[1]];
    };
    await page.mouse.click(...await canvasPoint([0,0]));
    await page.waitForFunction(()=>m.nodes.length===1);
    await page.mouse.move(...await canvasPoint([2,0]));
    assert.match(await page.locator("#cadHover text").textContent(),/2 m/);
    await page.mouse.click(...await canvasPoint([2,0]));
    await page.waitForFunction(()=>m.edges.length===1);
    await page.keyboard.press("Escape");
    await page.locator("#cadJoints .cadTreeRow").first().click();
    await page.locator("#cadSelectionActions button").filter({hasText:"Restraint"}).click();
    await page.selectOption("#v2","3");
    await page.locator("#cadJoints .cadTreeRow").last().click();
    await page.locator("#cadSelectionActions button").filter({hasText:"Joint load"}).click();
    await page.fill("#v4","-10");await page.press("#v4","Tab");
    await page.click("#run");
    const result=await page.evaluate(()=>{
      if(!ans)return null;
      const L=dist(m.nodes[0],m.nodes[1]),E=m.section[0]*1e9,I=m.section[2]*1e-8;
      return {length:L,computed:ans.u[4],analytical:-10000*L**3/(3*E*I)};
    });
    assert.ok(result);assert.ok(Math.abs(result.length-2)<1e-8);
    assert.ok(Math.abs(result.computed-result.analytical)<1e-9);
    assert.equal(await page.locator("#cadSolveState").textContent(),"Solved");
    await page.click('[data-view="D"]');assert.ok(await page.locator("#board [data-deformed]").count()>0);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});


test("Result commands and model help remain reachable at 1280x720 in both languages",async()=>{
  const browser=await launchBrowser();
  try{
    for(const file of ["english.html","studio.html"]){
      const page=await browser.newPage({reducedMotion:"reduce",viewport:{width:1280,height:720}});
      const errors=[];page.on("pageerror",e=>errors.push(e.message));
      await page.goto(pathToFileURL(path.resolve(__dirname,"../dist/Windows/ui",file)).href,{waitUntil:"domcontentloaded",timeout:60000});
      await page.click("#begin");await page.evaluate(()=>replace(examples[1][1]));
      const model=await page.evaluate(()=>JSON.stringify([m,ans.u,ans.R]));
      const font=await page.locator("#cadResultToolbar button").first().evaluate(e=>getComputedStyle(e).fontFamily);
      assert.match(font,/Nazanin UI/);assert.match(font,/Times New Roman/);
      await page.click("#cadModelGuide");
      assert.equal(await page.locator("#cadModelGuideDialog").isVisible(),true);
      const modelHelp=await page.locator("#cadModelGuideDialog").boundingBox();assert.ok(modelHelp.height<460&&modelHelp.y>0,JSON.stringify(modelHelp));
      assert.ok((await page.locator("#lesson").textContent()).length>0);
      await page.click("#more");assert.equal(await page.locator("#guide").isVisible(),true);
      await page.fill("#helpSearch",file==="studio.html"?"پوسته":"shell");
      const help=await page.locator("#helpArticle").evaluate(e=>({scroll:e.scrollWidth,client:e.clientWidth}));
      assert.ok(help.scroll<=help.client+1,JSON.stringify(help));
      assert.match(await page.locator("#helpArticle").evaluate(e=>getComputedStyle(e).fontFamily),/Nazanin UI.*Times New Roman/);
      await page.click("#close");
      for(const key of ["R","N","V","M","D","stress","eq"]){
        await page.locator('[data-view="'+key+'"]').click();
        const bounds=await page.evaluate(()=>{
          const r=document.querySelector("#cadResultToolbar").getBoundingClientRect(),data=document.querySelector("#cadResults").getBoundingClientRect(),b=document.querySelector("#board").getBoundingClientRect();
          return {top:r.top,bottom:r.bottom,dataTop:data.top,dataBottom:data.bottom,bTop:b.top,scroll:document.documentElement.scrollWidth,width:innerWidth,height:innerHeight};
        });
        assert.ok(bounds.top>=0&&bounds.bottom<bounds.bTop&&bounds.dataTop<bounds.height/2&&bounds.dataBottom<=bounds.height+1&&bounds.scroll<=bounds.width+1,JSON.stringify(bounds));
        assert.ok(await page.locator(["V","M"].includes(key)?"#output #plot":"#output table").count()>0,key);
      }
      const split=await page.locator("#cadResults").boundingBox();
      await page.click("#cadExpandResults");
      const fullscreen=await page.locator("#cadResults").boundingBox();
      assert.ok(fullscreen.width>split.width*1.6,JSON.stringify({split,fullscreen}));
      assert.equal(await page.locator("#board").isVisible(),false);
      await page.click("#cadExpandResults");assert.equal(await page.locator("#board").isVisible(),true);
      await page.click("#msOpen");
      assert.equal(await page.locator("#msCircle").isVisible(),true);
      assert.ok(await page.locator("#msCircle circle").count()>0);
      assert.equal(await page.locator("#board").isVisible(),false);
      await page.click("#cadExpandResults");assert.equal(await page.locator("#board").isVisible(),true);
      assert.equal(await page.locator("#msCircle").isVisible(),true);
      const overflow=await page.locator("#cadResultBody").evaluate(e=>[e.scrollWidth,e.clientWidth]);
      assert.ok(overflow[0]<=overflow[1]+1,JSON.stringify(overflow));
      await page.click("#cadCollapseResults");assert.equal(await page.locator("#modelPanel").isVisible(),true);
      assert.equal(await page.evaluate(()=>JSON.stringify([m,ans.u,ans.R])),model);
      assert.deepEqual(errors,[]);await page.close();
    }
  }finally{await browser.close();}
});
