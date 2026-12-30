const {test}=require("node:test");
const assert=require("node:assert/strict");
const {launchBrowser}=require("./browser.cjs");
const {spawn}=require("node:child_process");
const path=require("node:path");

test("Local web/PWA discovers core operations and solves through generated fields", async()=>{
    const root=path.resolve(__dirname,"..");
    const portable=process.env.MECHFEM_PORTABLE_EXECUTABLE;
    const child=spawn(portable||process.env.PYTHON||"python3",
        [...(portable?[]:[path.join(root,"tests/registry_probe_host.py")]),"--port","0","--no-browser"],
        {cwd:portable?path.dirname(portable):root,env:portable?{HOME:"/tmp",PATH:"/usr/bin:/bin",LANG:"C.UTF-8"}:process.env});
    let browser;
    try {
        const origin=await new Promise((resolve,reject)=>{
            const timer=setTimeout(()=>reject(Error("Host did not start")),20000);
            child.stdout.on("data",chunk=>{
                const m=String(chunk).match(/http:\/\/127\.0\.0\.1:\d+/);
                if(m){clearTimeout(timer);resolve(m[0]);}
            });
            child.on("exit",code=>{clearTimeout(timer);reject(Error("Host exited "+code));});
            child.on("error",reject);
        });
        browser=await launchBrowser();
        for(const [language,viewport] of [["english",{width:1366,height:850}],["studio",{width:390,height:844}]]){
            const page=await browser.newPage({viewport,reducedMotion:"reduce",isMobile:language==="studio",hasTouch:language==="studio"});
            const errors=[];page.on("pageerror",err=>errors.push(err.message));
            await page.goto(origin+"/"+language+".html");
            if(await page.locator("#begin").isVisible())await page.click("#begin");
            await page.click('[data-cad-tab="advanced"]');
            await page.click("#analysisConsole");
            await page.waitForSelector("#analysisAction");
            assert.equal(await page.locator("#analysisAction option").count(),portable?23:24);
            await page.selectOption("#analysisAction","mesh_line");
            await page.fill('[data-parameter="length"]',"3");
            await page.fill('[data-parameter="nx"]',"3");
            await page.click("#analysisConsoleRun");
            await page.waitForFunction(()=>document.querySelector("#analysisConsoleResult").textContent.includes('"mesh_line"'));
            const actual=JSON.parse(await page.locator("#analysisConsoleResult").textContent());
            assert.equal(actual.result.elements.length,3);
            // Change operation: generated fields adapt without an action-specific form.
            await page.selectOption("#analysisAction","mesh_rectangle");
            await page.fill('[data-parameter="a"]',"2");
            await page.fill('[data-parameter="b"]',"1");
            await page.fill('[data-parameter="nx"]',"3");
            await page.fill('[data-parameter="ny"]',"2");
            await page.click("#analysisConsoleRun");
            await page.waitForFunction(()=>document.querySelector("#analysisConsoleResult").textContent.includes('"mesh_rectangle"'));
            assert.equal(JSON.parse(await page.locator("#analysisConsoleResult").textContent()).result.elements.length,6);
            if(!portable){
                // Only the test host registered this operation. No JavaScript form was added.
                await page.selectOption("#analysisAction","registry_probe");
                await page.fill('[data-parameter="force"]',"120");
                await page.fill('[data-parameter="area"]',"0.02");
                await page.click("#analysisConsoleRun");
                await page.waitForFunction(()=>document.querySelector("#analysisConsoleResult").textContent.includes('"registry_probe"'));
                assert.equal(JSON.parse(await page.locator("#analysisConsoleResult").textContent()).result.stress,6000);
            }
            assert.deepEqual(errors,[]);
            await page.close();
        }
    } finally {if(browser)await browser.close();child.kill("SIGINT");}
});
