const {test}=require("node:test");
const assert=require("node:assert/strict");
const {launchBrowser}=require("./browser.cjs");
const {pathToFileURL}=require("node:url");
const path=require("node:path");
const sizes=[[1366,768],[1280,720],[1024,600],[820,1180],[390,844]];
for(const [width,height] of sizes)test("All result panels remain reachable "+width+"x"+height,async()=>{
 const b=await launchBrowser();
 try{
  const page=await b.newPage({viewport:{width,height},reducedMotion:"reduce"});
  const errors=[];page.on("pageerror",e=>errors.push(e.stack||e.message));
  await page.goto(pathToFileURL(path.resolve(__dirname,"../dist/Windows/ui/"+(width===1280||width===820?"studio.html":"english.html"))).href);
  await page.click("#begin");await page.evaluate(()=>replace(model("beam",[node(0,0,3),node(2,0,0,0,-10)],[bar(0,1)])));
  const before=await page.evaluate(()=>JSON.stringify([m,ans.R,ans.peaks]));
  const reachable=async(selector)=>{
   await page.locator(selector).last().scrollIntoViewIfNeeded();
   const r=await page.locator(selector).last().evaluate(el=>{
    const b=el.getBoundingClientRect(),scroll=document.querySelector("#cadResultBody").getBoundingClientRect();
    const narrow=innerWidth<900||innerHeight<540;
    return {top:b.top,bottom:b.bottom,clipTop:narrow?document.querySelector("#cadResultToolbar").getBoundingClientRect().bottom:scroll.top,clipBottom:narrow?innerHeight:scroll.bottom,viewport:innerHeight};
   });
   assert.ok(r.bottom>Math.max(0,r.clipTop)&&r.top<Math.min(r.viewport,r.clipBottom),selector+" "+JSON.stringify(r));
  };
  for(const key of ["R","N","V","M","D","stress","eq"]){
   await page.locator('[data-view="'+key+'"]').click();await page.waitForTimeout(70);
   const main=await page.evaluate(()=>({page:document.documentElement.scrollWidth,w:innerWidth,body:document.querySelector("#cadResultBody").scrollWidth,client:document.querySelector("#cadResultBody").clientWidth}));
   assert.ok(main.page<=main.w+1 && main.body<=main.client+1,JSON.stringify(main));
   await reachable(["V","M","D"].includes(key)?"#position":"#output table tr:last-child");
   await reachable("#metrics");
  }
  await page.click("#msOpen");await page.waitForTimeout(100);
  if(width>=900){
   const initial=await page.evaluate(()=>{const box=document.querySelector("#cadResultBody").getBoundingClientRect();return [...document.querySelectorAll(".msCharts svg")].every(e=>{const r=e.getBoundingClientRect();return r.top>=box.top&&r.bottom<=box.bottom+1;});});
   assert.ok(initial,"Both Mohr and distribution charts must be completely visible on open");
  }
  await reachable("#msCircle");await reachable("#msDistribution");await reachable("#msReport");
  await page.locator(".msDetails summary").click();await reachable("#msTable tr:last-child");
  await page.check("#msRect");await reachable("#msRectApply");await page.uncheck("#msRect");
  assert.equal(await page.evaluate(()=>JSON.stringify([m,ans.R,ans.peaks])),before);
  assert.deepEqual(errors,[]);
 }finally{await b.close();}
});
for(const [width,height,file] of [[390,844,"studio.html"],[820,1180,"english.html"],[844,390,"english.html"]])test("Android mobile results "+width+"x"+height,async()=>{
 const b=await launchBrowser();try{
  const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
  const errors=[];p.on("pageerror",e=>errors.push(e.stack||e.message));
  await p.addInitScript(()=>{window.AndroidMechFEM={message(){},save(){},contact(){},hasFont(){return false},chooseFont(){},print(){},open(){}}});
  await p.goto(pathToFileURL(path.resolve(__dirname,"../android/app/src/main/assets/ui/"+file)).href);
  await p.click("#begin");await p.evaluate(()=>replace(model("beam",[node(0,0,3),node(2,0,0,0,-10)],[bar(0,1)])));
  assert.equal(await p.locator("body").evaluate(e=>e.classList.contains("android-app")),true);
  await p.click("#mobileResults");await p.waitForTimeout(100);
  // Simulate a resize callback between navigation and model initialization.
  await p.evaluate(()=>{const modelBefore=m;try{m=undefined;window.sketchWorkspace.resize();fit();draw();}finally{m=modelBefore;}});
  const old=await p.evaluate(()=>JSON.stringify([m,ans.R,ans.peaks]));
  const check=async(selector)=>{
   await p.locator(selector).last().evaluate(el=>el.scrollIntoView({block:"center",behavior:"auto"}));
   await p.waitForTimeout(50);
   const v=await p.locator(selector).last().evaluate(el=>{
    const r=el.getBoundingClientRect(),nav=document.querySelector("#androidNav").getBoundingClientRect(),toolbar=document.querySelector("#cadResultToolbar");
    return {top:r.top,bottom:r.bottom,low:getComputedStyle(toolbar).position==="sticky"?Math.max(0,toolbar.getBoundingClientRect().bottom):0,high:nav.top,wide:document.documentElement.scrollWidth,w:innerWidth};
   });
   assert.ok(v.wide<=v.w+1&&v.bottom>v.low&&v.top<v.high,selector+" "+JSON.stringify(v));
  };
  for(const key of ["R","N","V","M","D","stress","eq"]){
   await p.locator('[data-view="'+key+'"]').click();await p.waitForTimeout(80);
   if(["R","N","stress","eq"].includes(key)){assert.ok(await p.locator("#cadResultDiagram").isVisible());await check("#cadResultDiagram");}
   await check(["V","M","D"].includes(key)?"#position":"#output table tr:last-child");
  }
  await p.click("#msOpen");await p.waitForTimeout(100);
  await check("#msCircle");await check("#msDistribution");await check("#msStation");await check("#msReport");
  await p.locator(".msDetails summary").click();await check("#msTable tr:last-child");
  assert.equal(await p.evaluate(()=>JSON.stringify([m,ans.R,ans.peaks])),old);
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
});
