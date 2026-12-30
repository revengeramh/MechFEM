const {test}=require("node:test");
const assert=require("node:assert/strict");
const {request}=require("../windows/analysis-console.js");

test("a new core action is handled without a frontend implementation", ()=>{
    const catalogue={apiVersion:1,actions:{new_stress:{
        fields:[{name:"force",type:"number",required:true},
            {name:"area",type:"number",required:true},
            {name:"notes",type:"string",required:false}]
    }}};
    assert.deepEqual(request(catalogue,"new_stress",{force:"120",area:"0.02"}),
        {apiVersion:1,action:"new_stress",force:120,area:.02});
    assert.throws(()=>request(catalogue,"new_stress",{force:"120",area:""}),/Required/);
});
test("generic controls retain explicit JSON types and reject malformed values",()=>{
    const catalogue={apiVersion:1,actions:{test:{
        fields:[{name:"nodes",type:"array",required:true},{name:"model",type:"object",required:true},
            {name:"allow",type:"boolean",required:true},{name:"nx",type:"integer",required:true}]
    }}};
    const values={nodes:"[1,2]",model:'{"kind":"beam"}',allow:"false",nx:"4"};
    assert.deepEqual(request(catalogue,"test",values),
        {apiVersion:1,action:"test",nodes:[1,2],model:{kind:"beam"},allow:false,nx:4});
    assert.throws(()=>request(catalogue,"test",{...values,nx:"1.2"}));
    assert.throws(()=>request(catalogue,"test",{...values,model:"[]"}));
});
