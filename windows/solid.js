// A depth-tested orthographic member overlay. Joints remain SVG hit targets.
function memberRenderer(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) return null;
  const program = gl.createProgram();
  function shader(kind, src) {
    const s = gl.createShader(kind);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return false;
    gl.attachShader(program, s);
    gl.deleteShader(s);
    return true;
  }
  if (
    !shader(
      gl.VERTEX_SHADER,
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
      gl.FRAGMENT_SHADER,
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
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  ["a", "b", "paint"].forEach((name, i) => {
    const field = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(field);
    gl.vertexAttribPointer(field, 3, gl.FLOAT, false, 36, 12 * i);
    gl.vertexAttribDivisor(field, 1);
  });
  return (data, result, pts, depth, scale) => {
    if (gl.isContextLost()) return false;
    const vertices = [];
    data.edges.forEach(([i, j], k) => {
      const N = result?.axial[k] || 0;
      vertices.push(
        ...pts[i],
        depth[i],
        ...pts[j],
        depth[j],
        ...(Math.abs(N) < 1e-5 ? [0.49, 0.74, 0.84] : N < 0 ? [1, 0.67, 0.28] : [0.31, 0.7, 1]),
      );
    });
    gl.uniform1f(
      gl.getUniformLocation(program, "radius"),
      Math.min(12, Math.max(3, scale * Math.sqrt((data.section[1] * 0.0001) / Math.PI))),
    );
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.DYNAMIC_DRAW);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 34, data.edges.length);
    return true;
  };
}
