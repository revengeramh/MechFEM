// A depth-tested orthographic member overlay. Joints remain SVG hit targets.
function memberRenderer(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) return null;
  const program = gl.createProgram();
  function shader(target,kind, src) {
    const s = gl.createShader(kind);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return false;
    gl.attachShader(target, s);
    gl.deleteShader(s);
    return true;
  }
  if (
    !shader(
      program,gl.VERTEX_SHADER,
      `#version 300 es
 in vec3 a;
 in vec3 b;
 in vec3 paint;
 uniform float radius;
 out vec3 shade;
 void main(){
   vec3 axis=normalize(b-a);
   vec3 u=normalize(cross(axis,abs(axis.z)>.95?vec3(0,1,0):vec3(0,0,1)));
   float t=float(gl_VertexID/2)*6.2831853/16.;
   vec3 n=u*cos(t)+cross(axis,u)*sin(t);
   vec3 p=mix(a,b,float(gl_VertexID%2))+n*radius;
   gl_Position=vec4(p.x/335.-1.,1.-p.y/196.,p.z/2000.,1.);
   shade=paint*(.68+.32*dot(n,normalize(vec3(-.2,-.7,-1.))));
 }`,
    ) ||
    !shader(
      program,gl.FRAGMENT_SHADER,
      `#version 300 es
 precision mediump float;
 in vec3 shade;
 out vec4 frag;
 void main(){frag=vec4(shade,1.0);}`,
    )
  )
    return null;
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  const cylinderVAO=gl.createVertexArray(),cylinderBuffer=gl.createBuffer();
  gl.bindVertexArray(cylinderVAO);
  gl.bindBuffer(gl.ARRAY_BUFFER,cylinderBuffer);
  ["a", "b", "paint"].forEach((name, i) => {
    const field = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(field);
    gl.vertexAttribPointer(field, 3, gl.FLOAT, false, 36, 12 * i);
    gl.vertexAttribDivisor(field, 1);
  });
  const profileProgram=gl.createProgram();
  const profileOK=shader(profileProgram,gl.VERTEX_SHADER,`#version 300 es
    in vec3 position; in vec3 color; out vec3 shade;
    uniform float depthScale;
    void main(){gl_Position=vec4(position.x/335.-1.,1.-position.y/196.,position.z/depthScale,1.);shade=color;}`)&&
    shader(profileProgram,gl.FRAGMENT_SHADER,`#version 300 es
    precision mediump float; in vec3 shade; out vec4 frag;
    void main(){frag=vec4(shade,1.);}`);
  let profileVAO=null,profileBuffer=null;
  if(profileOK){
    gl.linkProgram(profileProgram);
    if(gl.getProgramParameter(profileProgram,gl.LINK_STATUS)){
      profileVAO=gl.createVertexArray();profileBuffer=gl.createBuffer();
      gl.bindVertexArray(profileVAO);gl.bindBuffer(gl.ARRAY_BUFFER,profileBuffer);
      ["position","color"].forEach((name,i)=>{
        const field=gl.getAttribLocation(profileProgram,name);gl.enableVertexAttribArray(field);
        gl.vertexAttribPointer(field,3,gl.FLOAT,false,24,12*i);gl.vertexAttribDivisor(field,0);
      });
    }
  }
  let cachedName="",mesh=null,bufferKey="",vertexCount=0,far=2000;
  const colorOf=N=>Math.abs(N)<1e-5?[.49,.74,.84]:N<0?[1,.67,.28]:[.31,.7,1];
  function renderProfile(data,result,pts,depth,scale,camera){
    if(cachedName!==camera.profile.name){mesh=nominalProfileGeometry(camera.profile);cachedName=camera.profile.name;}
    const key=JSON.stringify([camera.profile.name,camera.signature,scale,data.nodes.map(n=>n.slice(0,3)),data.edges,result?.axial.map(n=>Math.abs(n)<1e-5?0:Math.sign(n))]);
    gl.useProgram(profileProgram);gl.bindVertexArray(profileVAO);gl.bindBuffer(gl.ARRAY_BUFFER,profileBuffer);
    if(key!==bufferKey){
      const vertices=new Float32Array(data.edges.length*mesh.triangles.length*18);
      let offsetIndex=0;far=2000;
      data.edges.forEach(([i,j],k)=>{
      const basis=sectionBasis(data.nodes[i].slice(0,3),data.nodes[j].slice(0,3));
      if(!basis)return;
      const paint=colorOf(result?.axial[k]||0);
      for(const tri of mesh.triangles){
        const vv=tri.map(([t,y,z])=>{
          const offset=basis[1].map((v,q)=>v*y+basis[2][q]*z);
          const xy=camera.project(offset);
          return [(1-t)*pts[i][0]+t*pts[j][0]+scale*xy[0],(1-t)*pts[i][1]+t*pts[j][1]+scale*xy[1],(1-t)*depth[i]+t*depth[j]+scale*camera.depthProject(offset)];
        });
        const normal=normalized3(cross3(vv[1].map((v,q)=>v-vv[0][q]),vv[2].map((v,q)=>v-vv[0][q])));
        const shade=normal?(.65+.35*Math.abs((.2*normal[0]+.7*normal[1]+normal[2])/Math.hypot(.2,.7,1))):.8;
        for(const v of vv){vertices.set(v,offsetIndex);vertices.set(paint.map(c=>c*shade),offsetIndex+3);offsetIndex+=6;far=Math.max(far,Math.abs(v[2])*1.05);}
      }
      });
      vertexCount=offsetIndex/6;
      gl.bufferData(gl.ARRAY_BUFFER,vertices.subarray(0,offsetIndex),gl.DYNAMIC_DRAW);
      bufferKey=key;
    }
    gl.uniform1f(gl.getUniformLocation(profileProgram,"depthScale"),far);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,vertexCount);
    return "profile";
  }
  return (data, result, pts, depth, scale,camera) => {
    if (gl.isContextLost()) return false;
    if(camera?.profile&&profileVAO)return renderProfile(data,result,pts,depth,scale,camera);
    gl.useProgram(program);gl.bindVertexArray(cylinderVAO);gl.bindBuffer(gl.ARRAY_BUFFER,cylinderBuffer);
    const vertices = [];
    data.edges.forEach(([i, j], k) => {
      const N = result?.axial[k] || 0;
      vertices.push(
        ...pts[i],
        depth[i],
        ...pts[j],
        depth[j],
        ...colorOf(N),
      );
    });
    gl.uniform1f(
      gl.getUniformLocation(program, "radius"),
      Math.min(12, Math.max(3, scale * Math.sqrt((data.section[1] * 0.0001) / Math.PI))),
    );
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.DYNAMIC_DRAW);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 34, data.edges.length);
    return "illustrative";
  };
}
