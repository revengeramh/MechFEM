const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const code=fs.readFileSync(path.join(__dirname,"../windows/photo.js"),"utf8");
const ctx={ $:()=>({}) };
vm.runInNewContext(code,ctx);
test("Dimension parsing converts millimetres, centimetres and newtons",()=>{
  const r=ctx.readLabels("1200 mm   80 cm   2 m   750 N   1.5 kN");
  assert.deepEqual([...r.lengths],[1.2,.8,2]);
  assert.deepEqual([...r.forces],[.75,1.5]);
});
test("Persian digits and decimal separator",()=>{
  const r=ctx.readLabels("۶ متر  ۲٫۵ کیلونیوتن");
  assert.equal(r.lengths[0],6);
  assert.equal(r.forces[0],2.5);
});
function fixture(lines){
  const width=500,height=250;
  const data=new Uint8ClampedArray(4*width*height).fill(255);
  for(const [x,y,a,b] of lines){
    for(let p=0;p<=1000;p++){
      const i=4*(Math.round(x+(a-x)*p/1000)+width*Math.round(y+(b-y)*p/1000));
      data.fill(0,i,i+3);
    }
  }
  return {width,height,getContext:()=>({getImageData:()=>({data})})};
}
test("Detect a point force at quarter span without inventing dimensions",()=>{
  const g=ctx.geometry(fixture([[50,180,450,180],[150,45,150,180]]));
  assert.equal(g.ratio,.25);
  assert.equal(g.triangle,false);
});
test("Detect symmetric triangular chords",()=>{
  const g=ctx.geometry(fixture([[50,180,450,180],[50,180,250,50],[250,50,450,180]]));
  assert.equal(g.triangle,true);
});
test("Blank input yields no inferred geometry",()=>{
  assert.equal(ctx.geometry(fixture([])),null);
});
