const {test}=require("node:test");
const assert=require("node:assert/strict");
const {launchBrowser}=require("./browser.cjs");
const {pathToFileURL}=require("node:url");
const path=require("node:path");
if(process.env.MECHFEM_SCREENSHOTS)require("node:fs").mkdirSync(process.env.MECHFEM_SCREENSHOTS,{recursive:true});
async function swipe(page,client,x,y,dx,dy) {
 for(let n=0;n<=8;n++){
  await client.send("Input.dispatchTouchEvent",{type:n?"touchMove":"touchStart",touchPoints:[{x:Math.round(x+dx*n/8),y:Math.round(y+dy*n/8)}]});
  await page.waitForTimeout(22);
 }
 await client.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
 await page.waitForTimeout(220);
}
const stub=()=>{window.AndroidMechFEM={message(){},save(){},contact(){},hasFont(){return false},chooseFont(){},print(){},open(){}}};
for(const [width,height,file] of [[360,640,"studio.html"],[393,873,"english.html"],[820,1180,"studio.html"],[844,390,"english.html"]])
test("Android native touch gestures and mobile result controls "+width+"x"+height,async()=>{
 const b=await launchBrowser();
 try{
  const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  await p.addInitScript(stub);await p.goto(pathToFileURL(path.resolve(__dirname,"../dist/Android/assets/ui/"+file)).href);
  await p.click("#begin");
  await p.evaluate(()=>{replace(model("beam",[node(0,0,1),node(2,0,0,0,-10),node(4,0,2)],[bar(0,1),bar(1,2)]))});
  const old=await p.evaluate(()=>JSON.stringify([m,ans.u,ans.R,ans.peaks]));
  await p.click("#mobileResults"); await p.click('[data-view="stress"]');await p.waitForTimeout(120);
  const c=await p.context().newCDPSession(p);
  assert.equal(await p.locator("#cadResultToolbar button").first().evaluate(e=>getComputedStyle(e).borderRadius),"999px");
  const diagram=await p.locator("#cadResultDiagram").evaluate(el=>{
   const labels=[...el.querySelectorAll(".mobileMemberValue:not([visibility=hidden])")].map(e=>{const r=e.getBBox();return {x:r.x,y:r.y,w:r.width,h:r.height,text:e.textContent,dir:getComputedStyle(e).direction}});
   const other=[...el.querySelectorAll("text:not(.mobileMemberValue)")].map(e=>{const r=e.getBBox();return {x:r.x,y:r.y,w:r.width,h:r.height}});
   return {labels,other,viewWidth:el.viewBox.baseVal.width,diagramWidth:el.getBoundingClientRect().width,legend:el.querySelector("#stressLegend")!==null,
     toolbarHeight:document.querySelector("#cadResultToolbar").getBoundingClientRect().height,navTop:document.querySelector("#androidNav").getBoundingClientRect().top}
  });
  assert.equal(diagram.legend,true);
  if(diagram.viewWidth<=550){
   assert.ok(diagram.labels.length>0,JSON.stringify(diagram));
   for(const a of diagram.labels){assert.equal(a.dir,"ltr");assert.match(a.text,/^[\d.\-]+$/);for(const b of diagram.other){assert.ok(!(a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y),JSON.stringify({a,b}));}}
   assert.ok(diagram.toolbarHeight<145,JSON.stringify(diagram));
  }
  if(process.env.MECHFEM_SCREENSHOTS&&width===360){await p.locator("#cadResultToolbar").scrollIntoViewIfNeeded();await p.screenshot({path:process.env.MECHFEM_SCREENSHOTS+"/Android-stress-fa.png"});}
  // Passive result content, including the diagram, must allow page gestures.
  await p.locator("#cadResultDiagram").evaluate(el=>el.scrollIntoView({block:"start"}));await p.waitForTimeout(60);
  const g=await p.locator("#cadResultDiagram").boundingBox();const nav=await p.locator("#androidNav").boundingBox();
  const sy=Math.min(nav.y-12,g.y+g.height-6),sx=g.x+g.width/2;
  const before=await p.evaluate(()=>window.scrollY);
  if(sy>Math.max(115,g.y+65)&&await p.evaluate(()=>document.documentElement.scrollHeight-innerHeight-window.scrollY>25)){
   await swipe(p,c,sx,sy,0,-65);assert.ok(await p.evaluate(()=>window.scrollY)>before, "Swipe over result diagram must scroll page");
  }
  assert.equal(await p.evaluate(()=>JSON.stringify([m,ans.u,ans.R,ans.peaks])),old);
  // A larger model makes the load cases dialog overflow on every test size.
  await p.evaluate(()=>{
   replace(model("beam",Array.from({length:16},(_,i)=>node(i,0,i===0?1:i===15?2:0)),Array.from({length:15},(_,i)=>bar(i,i+1))));
   document.querySelector("#loadCases").click();
  });
  const d=p.locator("#loadCasesDialog"); await d.waitFor({state:"visible"});
  await d.evaluate(e=>e.scrollTop=0); await p.waitForTimeout(80);
  const table=d.locator(".scrollTable").first();
  const geom=await table.evaluate(e=>{
   const r=e.getBoundingClientRect(),d=e.closest("dialog");
   return {x:r.x,y:r.y,w:r.width,h:r.height,scroll:d.scrollTop,range:d.scrollHeight-d.clientHeight,dialog:d.getBoundingClientRect().toJSON(),over:getComputedStyle(e).overscrollBehaviorY}
  });
  assert.equal(geom.over,"auto");assert.ok(geom.range>0);
  // Start directly over an editable numeric field rather than the gutter.
  const input=table.locator('input').first();await input.evaluate(e=>e.scrollIntoView({block:"center",inline:"nearest"}));await p.waitForTimeout(100);
  const inp=await input.boundingBox();const db=await d.boundingBox();
  const startY=Math.min(db.y+db.height-10,inp.y+inp.height/2);
  const yShift=Math.min(100,startY-db.y-5);
  assert.ok(yShift>=40);
  const scroll1=await d.evaluate(e=>e.scrollTop);
  await swipe(p,c,inp.x+Math.min(inp.width/2,36),startY,0,-yShift);
  assert.ok(await d.evaluate(e=>e.scrollTop)>scroll1,"Vertical scroll must start over a field");
  // Horizontal swipe on the same table reveals other load columns.
  // Add real load cases until the factors table is wider than a phone.
  await p.evaluate(()=>{for(let i=0;i<6;i++)document.querySelector("#lcAddCase").click()});
  const wide=d.locator("#lcFactors .scrollTable");
  const horizontalRange=await wide.evaluate(e=>e.scrollWidth-e.clientWidth);
  if(width<600)assert.ok(horizontalRange>30,"Test must exercise a genuinely wide table");
  if(horizontalRange>30){
   await wide.locator("thead").evaluate(e=>e.scrollIntoView({block:"center",inline:"nearest"}));await p.waitForTimeout(100);
   const t=await wide.evaluate(e=>{e.scrollLeft=0;const r=e.getBoundingClientRect();return {x:r.x,w:r.width,y:r.y,h:r.height}});const dr=await d.boundingBox();
   let ty=Math.max(dr.y+12,t.y+15);ty=Math.min(ty,dr.y+dr.height-12);
   await swipe(p,c,t.x+t.w-20,ty,-Math.min(180,t.w-45),0);assert.ok(await wide.evaluate(e=>e.scrollLeft)>0,"Horizontal scroll must reveal other columns");
  }
  await d.locator("#lcRun").evaluate(e=>e.scrollIntoView({block:"center"}));await p.waitForTimeout(50);
  await d.locator("#lcRun").click();assert.ok(await d.locator("#lcOutput").evaluate(e=>e.textContent.length>10));
  if(process.env.MECHFEM_SCREENSHOTS&&width===360){await d.evaluate(e=>e.scrollTop=0);await p.screenshot({path:process.env.MECHFEM_SCREENSHOTS+"/Android-loadcases-fa.png"});}
  await d.evaluate(e=>e.close());
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
});

// Open the real dialogs, not synthetic stand-ins, in both languages and
// portrait/landscape. The final visible control must remain reachable.
for(const [width,height,file] of [[360,640,"studio.html"],[844,390,"english.html"]])
test("Android dialog viewport audit "+width+"x"+height,async()=>{
 const b=await launchBrowser();try{
  const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));await p.addInitScript(stub);
  await p.goto(pathToFileURL(path.resolve(__dirname,"../dist/Android/assets/ui/"+file)).href);
  await p.click("#begin");
  await p.evaluate(()=>replace(model("beam",[node(0,0,1),node(2,0,0,0,-10),node(4,0,2)],[bar(0,1),bar(1,2)])));
  const commands=["loadCases","plate","shell","nonlinear","fatigue","influence","buckle","verification","space3","exchange","strength","catalog","units","exact","photo","appearanceSettings","mobileAboutButton","support"];
  for(const id of commands){
   await p.evaluate(id=>document.getElementById(id).click(),id);
   let dialog=p.locator("dialog[open]").last();await dialog.waitFor({state:"visible"});
   const box=await dialog.boundingBox();assert.ok(box.x>=-1&&box.y>=-1&&box.x+box.width<=width+1&&box.y+box.height<=height+1,id+" "+JSON.stringify(box));
   const last=dialog.locator("button:visible:enabled, input:visible:enabled, select:visible:enabled").last();
   if(await last.count()){
    await last.evaluate(el=>el.scrollIntoView({block:"center",inline:"nearest",behavior:"instant"}));
    const r=await last.boundingBox(),db=await dialog.boundingBox();
    assert.ok(r.y+r.height>db.y&&r.y<db.y+db.height&&r.x+r.width>db.x&&r.x<db.x+db.width,id+" inaccessible final control");
   }
   await dialog.evaluate(e=>e.close());
  }
  await p.click("#mobileHelp");assert.ok(await p.locator("#guide").isVisible());
  await p.locator("#helpTopics button").last().evaluate(e=>e.scrollIntoView({block:"center"}));
  await p.locator("#helpTopics button").last().click();assert.ok(await p.locator("#helpArticle").isVisible());
  await p.click("#close");assert.deepEqual(errors,[]);
 }finally{await b.close()}
});

test("Android legacy WebView built-in compatibility keeps load table usable",async()=>{
 const b=await launchBrowser();try{
  const p=await b.newPage({viewport:{width:360,height:640},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
  await p.addInitScript(stub);await p.addInitScript(()=>{delete window.structuredClone;delete Object.hasOwn;delete Array.prototype.at;delete Element.prototype.replaceChildren;delete DocumentFragment.prototype.replaceChildren;delete Element.prototype.getAnimations;delete Document.prototype.getAnimations;});
  await p.goto(pathToFileURL(path.resolve(__dirname,"../dist/Android/assets/ui/english.html")).href);
  await p.click("#begin");
  await p.evaluate(()=>{replace(model("beam",[node(0,0,1),node(2,0,0,0,-10),node(4,0,2)],[bar(0,1),bar(1,2)]));document.querySelector("#loadCases").click()});
  await p.locator("#loadCasesDialog").waitFor({state:"visible"});
  const cloned=await p.evaluate(()=>{const a={nested:[[1,-2,3]],unknown:undefined};const c=structuredClone(a);c.nested[0][0]=42;return [a.nested[0].at(-1),a.nested[0][0],Object.hasOwn(c,"unknown")]});
  assert.deepEqual(cloned,[3,1,true]);await p.click("#lcRun");assert.ok(await p.locator("#lcOutput").evaluate(e=>e.textContent.length>10));
 }finally{await b.close()}
});

/* Pinch is a viewport operation, including when a drawing tool is active. */
for(const [width,height,file] of [[393,873,"english.html"],[360,640,"studio.html"],[844,390,"english.html"]])
test("Android sketch pinch preserves geometry and undo history "+width+"x"+height,async()=>{
 const b=await launchBrowser();
 try{
  const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));await p.addInitScript(stub);
  await p.goto(pathToFileURL(path.resolve(__dirname,"../dist/Android/assets/ui/"+file)).href);
  await p.click("#begin");
  await p.evaluate(()=>{replace(model("beam",[node(0,0,1),node(2,0,0,0,-10),node(4,0,2)],[bar(0,1),bar(1,2)]));document.querySelector("#mobileSketch").click()});
  await p.locator("#board").evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));await p.waitForTimeout(300);
  const c=await p.context().newCDPSession(p),r=await p.locator("#board").boundingBox();
  const x=r.x+r.width/2,y=Math.max(r.y+15,Math.min(r.y+r.height/2,height-100));
  const touch=async(type,points)=>{await c.send("Input.dispatchTouchEvent",{type,touchPoints:points.map(([x,y,id])=>({x:Math.round(x),y:Math.round(y),id}))});await p.waitForTimeout(35)};
  const state=()=>p.evaluate(()=>({z,ox,oy,m:JSON.stringify(m),history:historyStack.length,redo:redoStack.length,scroll:scrollY}));
  for(const name of ["select","line","split"]){
   await p.evaluate(name=>{setTool(name);fit();draw()},name);
   const a=await state(),d=22;
   await touch("touchStart",[[x-d,y,1]]);
   await touch("touchStart",[[x-d,y,1],[x+d,y,2]]);
   for(let i=1;i<=5;i++)await touch("touchMove",[[x-d-i*5,y,1],[x+d+i*5,y,2]]);
   const out=await state();
   assert.ok(out.z>a.z*1.8);assert.equal(out.m,a.m);assert.equal(out.history,a.history);assert.equal(out.redo,a.redo);assert.equal(out.scroll,a.scroll);
   const rx=x-r.x,ry=y-r.y;
   assert.ok(Math.abs((rx-a.ox)/a.z-(rx-out.ox)/out.z)<.04);
   assert.ok(Math.abs((ry-a.oy)/a.z-(ry-out.oy)/out.z)<.04);
   for(let i=1;i<=5;i++)await touch("touchMove",[[x-d-25+i*5,y,1],[x+d+25-i*5,y,2]]);
   assert.ok((await state()).z<out.z*.62);
   await touch("touchEnd",[[x-d,y,1]]);await touch("touchMove",[[x-d+12,y-10,1]]);await touch("touchEnd",[]);
   const end=await state();assert.equal(end.m,a.m);assert.equal(end.history,a.history);
  }
  await p.evaluate(()=>{setTool("select");fit();draw()});
  const old=await state();await p.evaluate(()=>document.querySelector("#plus").click());assert.ok((await state()).z>old.z);
  await p.evaluate(()=>document.querySelector("#minus").click());assert.ok(Math.abs((await state()).z-old.z)<1e-8);
  await p.evaluate(()=>{setTool("line");fit();draw()});const before=await state();
  await touch("touchStart",[[r.x+r.width*.3,y-8,7]]);await touch("touchMove",[[r.x+r.width*.7,y-8,7]]);await touch("touchEnd",[]);
  assert.notEqual((await state()).m,before.m,"Single finger drawing must still work");
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
});
