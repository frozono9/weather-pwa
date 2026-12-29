/* One WebGL sky behind every page. Swiping blends the scene parameters, so the
 * weather dissolves from city to city while the text slides, as on iOS. */
const FRAG = `precision highp float;
uniform vec2 res; uniform float t,cover,sunL,sunR,stars,rain,snow; uniform vec3 top,bot,cloudCol;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
void main(){
 vec2 uv=gl_FragCoord.xy/res; float asp=res.y/res.x; vec2 p=vec2(uv.x,(1.-uv.y)*asp);
 vec3 c=mix(bot,top,smoothstep(0.,1.,uv.y));
 float dR=length(p-vec2(.98,.36)), dL=length(p-vec2(.06,.34));
 float gR=exp(-dR*4.2)*sunR, gL=exp(-dL*4.2)*sunL;
 c+=vec3(1.,.86,.55)*(gR+gL)*.72;
 c=mix(c,vec3(1.,.96,.82),clamp(smoothstep(.16,.05,dR)*sunR+smoothstep(.16,.05,dL)*sunL,0.,1.)*.8);
 if(stars>.01){vec2 g=p*46.;vec2 id=floor(g);float r=h(id);vec2 o=vec2(h(id+7.),h(id+13.))*.7+.15;
  float s=smoothstep(.09,.0,length(fract(g)-o))*step(.86,r);
  c+=s*stars*(.45+.55*sin(t*(.6+r*2.)+r*40.))*vec3(.8,.88,1.);
  c+=stars*vec3(.07,.05,.09)*smoothstep(.45,.8,fbm(p*2.2+9.));}
 vec2 q=vec2(p.x*1.25+t*.010+.4,p.y*2.1);
 vec2 w=vec2(fbm(q*1.3+vec2(1.7,t*.005)),fbm(q*1.3+5.2))-.5;
 float d=fbm(q+w*.75), lit=fbm(q+w*.75+vec2(.06,-.14));
 float band=smoothstep(1.25,.45,p.y);
 float lo=.72-cover*.47;
 float a=smoothstep(lo,lo+.20,d*(.55+.45*band)+.02)*band;
 float shade=clamp(.93+(d-lit)*1.7-smoothstep(lo+.12,lo+.42,d)*.10,.66,1.12);
 vec3 cc=cloudCol*shade+vec3(1.,.82,.48)*(gR+gL)*.35;
 c=mix(c,cc,a*.88);
 if(rain>.01){vec2 r=vec2(p.x*95.+p.y*9.,p.y*2.2-t*2.6);float k=h(vec2(floor(r.x),3.));
  float y=fract(r.y+k*9.);c+=rain*.075*smoothstep(.5,.1,abs(fract(r.x)-.5))*smoothstep(.0,.16,y)*smoothstep(.24,.16,y)*step(.62,k);}
 if(snow>.01){for(int i=0;i<3;i++){float f=float(i);vec2 g=vec2(p.x+sin(t*.4+p.y*3.+f)*.03,p.y-t*(.10+f*.045))*(9.+f*6.);
  vec2 id=floor(g),o=vec2(h(id+f),h(id+f+9.))*.6+.2;c+=snow*.55*smoothstep(.13,.03,length(fract(g)-o))*step(.45,h(id+f+4.));}}
 gl_FragColor=vec4(c+(h(gl_FragCoord.xy)-.5)/200.,1.);
}`;
const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255);
//                        top        bottom     clouds     cover sunL sunR stars rain snow
const P = (a, b, c, ...n) => [...hex(a), ...hex(b), ...hex(c), ...n];
const SCENES = {
  sunny: { day: P('#4a92d4', '#3470d6', '#eef3f8', .40, 1, 0, 0, 0, 0), night: P('#070b18', '#141d38', '#39415a', .08, 0, 0, 1, 0, 0) },
  mostlySunny: { day: P('#3f86c9', '#3a72d9', '#eaf0f6', .52, 0, 1, 0, 0, 0), night: P('#080c19', '#17203a', '#4a5166', .3, 0, 0, 1, 0, 0) },
  partlyCloudy: { day: P('#4486c6', '#3a6fcc', '#dfe6ee', .62, 0, .55, 0, 0, 0), night: P('#090c14', '#191f30', '#5a5f6c', .48, 0, 0, .9, 0, 0) },
  mostlyCloudy: { day: P('#4685c2', '#3c70cb', '#d5dde6', .80, 0, .12, 0, 0, 0), night: P('#0a0d14', '#1a202f', '#666a75', .74, 0, 0, .55, 0, 0) },
  cloudy: { day: P('#747a84', '#46525f', '#a9adb4', .98, 0, 0, 0, 0, 0), night: P('#1b1f28', '#262e3a', '#565b66', .95, 0, 0, 0, 0, 0) },
  rain: { day: P('#747a84', '#46525f', '#a9adb4', .98, 0, 0, 0, .8, 0), night: P('#1b1f28', '#262e3a', '#565b66', .95, 0, 0, 0, .8, 0) },
  snow: { day: P('#747a84', '#46525f', '#a9adb4', .98, 0, 0, 0, 0, 1), night: P('#1b1f28', '#262e3a', '#565b66', .95, 0, 0, 0, 0, 1) },
  fog: { day: P('#747a84', '#46525f', '#9a9fa6', .98, 0, 0, 0, 0, 0), night: P('#1b1f28', '#262e3a', '#565b66', .95, 0, 0, 0, 0, 0) },
};
const lerp = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
export const sceneParams = (key, day) => lerp(SCENES[key].night, SCENES[key].day, day);
const css = c => `rgb(${c.map(x => Math.round(x * 255)).join(' ')})`;
export const gradient = p => `linear-gradient(${css(p.slice(0, 3))}, ${css(p.slice(3, 6))})`;
export const blend = lerp;

export function createSky(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return { draw: p => { canvas.style.background = gradient(p); }, resize() {}, thumb: () => null };
  let u;
  function build() {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
    u = Object.fromEntries(['res', 't', 'top', 'bot', 'cloudCol', 'cover', 'sunL', 'sunR', 'stars', 'rain', 'snow'].map(k => [k, gl.getUniformLocation(pr, k)]));
  }
  build();
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', build);
  const paint = (p, t, w, h) => {
    gl.viewport(0, 0, w, h);
    gl.uniform2f(u.res, w, h); gl.uniform1f(u.t, t);
    gl.uniform3fv(u.top, p.slice(0, 3)); gl.uniform3fv(u.bot, p.slice(3, 6)); gl.uniform3fv(u.cloudCol, p.slice(6, 9));
    ['cover', 'sunL', 'sunR', 'stars', 'rain', 'snow'].forEach((k, i) => gl.uniform1f(u[k], p[9 + i]));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  return {
    resize(height) {
      const k = Math.min(devicePixelRatio || 1, 2) * .6;   // clouds are soft: this saves a lot of battery
      canvas.width = Math.round(innerWidth * k); canvas.height = Math.round(height * k);
    },
    draw(p, t) { paint(p, t, canvas.width, canvas.height); },
    /** A still of a scene for the city list. Copied before the browser clears the buffer. */
    thumb(p, t, target) {
      paint(p, t, canvas.width, canvas.height);
      const c = target.getContext('2d'), sw = canvas.width, sh = sw * target.height / target.width;
      c.drawImage(canvas, 0, canvas.height * .06, sw, sh, 0, 0, target.width, target.height);
    },
  };
}
