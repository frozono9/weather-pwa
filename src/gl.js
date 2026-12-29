/* What both skies share: the noise their clouds are made of, and the WebGL set-up. */
export const NOISE = `float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 g(vec2 p){float a=h(p)*6.2831;return vec2(cos(a),sin(a));}
float n(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
 return .5+.72*mix(mix(dot(g(i),f),dot(g(i+vec2(1,0)),f-vec2(1,0)),u.x),mix(dot(g(i+vec2(0,1)),f-vec2(0,1)),dot(g(i+1.),f-1.),u.x),u.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<7;i++){s+=a*n(p);p=mat2(1.58,1.22,-1.22,1.58)*p+7.3;a*=.5;}return s;}
float soft(vec2 p){float a=.56,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=mat2(1.58,1.22,-1.22,1.58)*p+7.3;a*=.45;}return s;}
float puff(vec2 p){vec2 w=vec2(soft(p*1.4+3.7),soft(p*1.4+9.2))-.5;return fbm(p+w*.55);}`;
export const rgb = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255);
export const mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);

/** Compile a full-screen fragment shader and return its uniform locations. */
export function program(gl, frag, names) {
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  return Object.fromEntries(names.map(k => [k, gl.getUniformLocation(pr, k)]));
}
