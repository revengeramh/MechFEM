// Verify the new contours in the actual bilingual UI and the Android assets.
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {launchBrowser}=require("./browser.cjs");
const {pathToFileURL}=require("node:url");
const path=require("node:path");
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
const pages=[
 "dist/Windows/ui/english.html","dist/Windows/ui/studio.html",
 "android/app/src/main/assets/ui/english.html","android/app/src/main/assets/ui/studio.html",
];
for(const file of pages)test("Pointwise stress scale "+file,async()=>{
 const browser=await launchBrowser();
 try{
  const page=await browser.newPage({viewport:{width:1366,height:850},reducedMotion:"reduce"});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  // Android bridge is native-only. Stub only the host, never the numerical solver.
  if(file.startsWith("android/"))await page.addInitScript(()=>{window.Android={getFontState:()=>JSON.stringify({}),getAppearance:()=>JSON.stringify({}),getVersion:()=>"1.0.2rc1",getInsets:()=>JSON.stringify({}),getTheme:()=>"light"};});
  await page.goto(pathToFileURL(path.resolve(__dirname,"..",file)).href);
  if(await page.locator("#begin").isVisible())await page.click("#begin");
  // Exercise actual markup rendering from the solved model without relying on native dialogs.
  const data=await page.evaluate(()=>{
    const read=(input)=>{
      const solved=solve(input),W=1000,H=500;
      const wrapped=document.createElementNS("http://www.w3.org/2000/svg","svg");
      wrapped.innerHTML=sketchMarkup(input,solved,"stress",W,H,100,100,250,null,null,true);
      document.body.append(wrapped);
      const members=[...wrapped.querySelectorAll("line[data-stress-member]")].map(l=>{
        const id=l.getAttribute("stroke").slice(5,-1);
        const grad=wrapped.querySelector("#"+id);
        const stops=[...grad.querySelectorAll("stop")].map(s=>({f:+s.getAttribute("offset"),v:+s.dataset.stressMpa,c:getComputedStyle(s).stopColor}));
        const coords=["x1","y1","x2","y2"].map(k=>+grad.getAttribute(k));
        return {stops,coords};
      });
      const legend=[...wrapped.querySelectorAll("#study-stress-legend stop")].map(s=>({v:+s.dataset.stressMpa,c:getComputedStyle(s).stopColor}));
      const rendered=wrapped.outerHTML;
      wrapped.remove();
      return {members,legend,peak:solved.peaks.stress,rendered};
    };
    return {
      cantilever:read(model("beam",[node(0,0,3),node(2,0,0,0,-10)],[bar(0,1)])),
      shared:read(model("beam",[node(0,0,3),node(1),node(2,0,0,0,-10)],[bar(0,1),bar(1,2)])),
      reversed:read(model("beam",[node(0,0,3),node(2,0,0,0,-10)],[bar(1,0)])),
      unloaded:read(model("beam",[node(0,0,3),node(2)],[bar(0,1)])),
      truss:read(model("truss",[node(0,0,1),node(2,0,2,10)],[bar(0,1)])),
    };
  });
  const a=data.cantilever.members[0].stops;
  close(a[0].v,25);close(a.find(s=>s.f===0.5).v,12.5);close(a.at(-1).v,0);
  assert.notEqual(a[0].c,a.at(-1).c);
  assert.equal(a[0].c,data.cantilever.legend.at(-1).c);
  assert.equal(a.at(-1).c,data.cantilever.legend[0].c);
  assert.notEqual(a[0].c,"rgb(0, 0, 0)");
  close(data.shared.members[0].stops.at(-1).v,12.5);
  assert.equal(data.shared.members[0].stops.at(-1).c,data.shared.members[1].stops[0].c);
  assert.equal(data.shared.members[1].stops[0].c,data.shared.legend[10].c);
  close(data.reversed.members[0].stops[0].v,0);
  close(data.reversed.members[0].stops.at(-1).v,25);
  assert.ok(data.reversed.members[0].coords[0]>data.reversed.members[0].coords[2]);
  assert.ok(data.unloaded.members[0].stops.every(s=>s.v===0&&s.c===data.unloaded.legend[0].c));
  assert.ok(data.truss.members[0].stops.every(s=>Math.abs(s.v-2)<1e-6&&s.c===data.truss.legend.at(-1).c));
  assert.ok(data.cantilever.legend.every((s,i)=>i===0||s.v>=data.cantilever.legend[i-1].v));
  // Android's native bridge is not present in the browser harness; numerical and
  // SVG data above must still be identical. Windows must be error free.
  if(!file.startsWith("android/"))assert.deepEqual(errors,[]);
  if(file==="dist/Windows/ui/english.html"){
    await page.evaluate(()=>replace(model("beam",[node(0,0,3),node(2,0,0,0,-10)],[bar(0,1)])));
    await page.click('[data-view="stress"]');
    const dest=process.env.MECHFEM_SCREENSHOTS;
    if(dest){require("node:fs").mkdirSync(dest,{recursive:true});await page.locator("#board").screenshot({path:path.join(dest,"MechFEM-cantilever-contour.png")});}
  }
 }finally{await browser.close();}
});
