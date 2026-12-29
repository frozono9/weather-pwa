/* One WebGL sky behind every page. Swiping blends the scene parameters, so the
 * weather dissolves from city to city while the text slides, as on iOS. */
import { NOISE, program, mix, rgb } from './gl.js';
const FRAG = `precision highp float;
uniform vec2 res; uniform float t,cover,wisp,glow,stars,rain,snow,flat_; uniform vec3 top,bot,lit,dark;
${NOISE}
void main(){
 vec2 uv=vec2(gl_FragCoord.x/res.x,1.-gl_FragCoord.y/res.y); float asp=res.y/res.x; vec2 p=vec2(uv.x,uv.y*asp);
 vec3 c=mix(top,bot,smoothstep(.02,.98,uv.y));
 vec2 S=vec2(.165,.225); float r=length(p-S);
 if(stars>.01){for(int i=0;i<2;i++){float f=float(i),z=17.+f*9.;vec2 q=p*z+f*17.,id=floor(q);float k=h(id+f*3.);
   vec2 at=vec2(h(id+7.1),h(id+13.7))*.8+.1;float size=(.0026+.0028*pow(h(id+3.3),4.))*z,v=.22+.78*pow(h(id+21.),1.6);
   vec3 tint=mix(vec3(1.,.86,.72),vec3(.82,.88,1.),h(id+31.));float l=length(fract(q)-at);
   c+=stars*v*(.8+.2*sin(t*(.6+k*2.)+k*40.))*step(.55+f*.1,k)*smoothstep(size,size*.3,l)*tint;}
  c+=stars*vec3(.03,.03,.042)*smoothstep(.45,.75,soft(p*2.2+9.));}
 float upper=smoothstep(1.35,.55,p.y);
 // High thin streaks
 if(wisp>.01){vec2 q=mat2(.96,.28,-.28,.96)*p*2.1+vec2(t*.006,3.);float a=fbm(vec2(q.x*.8,q.y*4.6)+soft(q*1.3)*1.2),m=smoothstep(.44,.70,soft(q*.9+4.));
  float hair=fbm(vec2(q.x*1.7,q.y*14.)+a*2.);c=mix(c,lit,wisp*m*upper*smoothstep(.42,.88,a*.76+hair*.32)*.85);}
 // Clouds: the same shape sampled a little nearer the light gives the shading
 if(cover>.01){vec2 q=p*mix(vec2(1.75,2.5),vec2(1.25,3.0),flat_)+vec2(t*.010+.4,1.3);float d=puff(q),e=puff(q+vec2(-.05,-.13));
  float band=mix(upper,1.,flat_),lo=.70-cover*.42,a=smoothstep(lo,lo+.21,d-(1.-band)*.5+.02)*band;
  float s=clamp(.52+(d-e)*mix(2.3,1.7,flat_)+(fbm(q*2.1+5.)-.5)*mix(1.4,1.1,flat_)+(.35-uv.y)*.35,0.,1.);
  c=mix(c,mix(dark,lit,s),a*mix(.93,mix(.95,.35,smoothstep(.1,.9,uv.y)),flat_));}
 // The sun, its warm haze, and the ring and spots a lens adds
 if(glow>.01){c=mix(c,vec3(.80,.80,.80),glow*.78*exp(-r*r*7.)*smoothstep(1.2,.0,r));
  c=mix(c,vec3(1.),glow*clamp(1.15*exp(-pow(r*8.6,2.6))+.42*exp(-r*7.5),0.,1.));
  c+=glow*.055*vec3(exp(-pow((r-.72)*11.,2.)),exp(-pow((r-.66)*11.,2.)),.8*exp(-pow((r-.60)*11.,2.)))*smoothstep(-.9,.9,(p.x+p.y)-S.x-S.y);
  vec2 g=p-S;for(int i=0;i<4;i++){float f=float(i),w=i==0?.050:i==1?.048:i==2?.043:.060;vec2 at=i==0?vec2(.243,.283):i==1?vec2(.341,.418):i==2?vec2(.425,.538):vec2(.545,.690);
   float l=length(g-at);c+=glow*.036*smoothstep(w,w*.9,l)*(.55+.45*l/w);}
  vec2 b=(g-vec2(.14,.185))*vec2(13.,26.);c+=glow*.13*vec3(.7,.5,1.)*exp(-dot(b,b));}
 if(rain>.01){vec2 q=vec2(p.x*95.+p.y*9.,p.y*2.2-t*2.6);float k=h(vec2(floor(q.x),3.)),y=fract(q.y+k*9.);
  c+=rain*.075*smoothstep(.5,.1,abs(fract(q.x)-.5))*smoothstep(.0,.16,y)*smoothstep(.24,.16,y)*step(.62,k);}
 if(snow>.01){for(int i=0;i<3;i++){float f=float(i);vec2 q=vec2(p.x+sin(t*.4+p.y*3.+f)*.03,p.y-t*(.10+f*.045))*(9.+f*6.);
  vec2 id=floor(q),o=vec2(h(id+f),h(id+f+9.))*.6+.2;c+=snow*.55*smoothstep(.13,.03,length(fract(q)-o))*step(.45,h(id+f+4.));}}
 gl_FragColor=vec4(c+(h(gl_FragCoord.xy)-.5)/200.,1.);
}`;
//                    top        bottom     lit        dark      cover wisp glow stars rain snow flat
const P = (a, b, l, d, ...n) => [...rgb(a), ...rgb(b), ...rgb(l), ...rgb(d), ...n];
const NIGHT = ['#14152b', '#2a2b47'];
const grey = (rain, snow) => ({ day: P('#6f7a87', '#5f6c7a', '#a7aeb8', '#6a7582', 1.35, 0, 0, 0, rain, snow, 1), night: P('#1d202e', '#2b3040', '#4b5062', '#232736', 1.35, 0, 0, 0, rain, snow, 1) });
const SCENES = {
  sunny: { day: P('#2c639b', '#79a8e2', '#f0f5fa', '#a9b8c9', 0, .15, 1, 0, 0, 0, 0), night: P(...NIGHT, '#4a4d6d', '#2b2d48', 0, 0, 0, 1, 0, 0, 0) },
  mostlySunny: { day: P('#2c639b', '#79a8e2', '#eef3f9', '#a9b8c9', 0, 1, 1, 0, 0, 0, 0), night: P(...NIGHT, '#5c6082', '#2b2d48', 0, .55, 0, .9, 0, 0, 0) },
  partlyCloudy: { day: P('#336ca6', '#77a6de', '#d6dbe6', '#8e95a9', .66, .3, .3, 0, 0, 0, 0), night: P(...NIGHT, '#50536f', '#2a2c44', .60, 0, 0, .85, 0, 0, 0) },
  mostlyCloudy: { day: P('#3f7bab', '#76a8d6', '#ccd3df', '#8793a6', .84, .2, .1, 0, 0, 0, 0), night: P(...NIGHT, '#50546c', '#282b40', .82, 0, 0, .55, 0, 0, 0) },
  cloudy: grey(0, 0), rain: grey(.8, 0), snow: grey(0, 1), fog: grey(0, 0),
};
const NAMES = ['cover', 'wisp', 'glow', 'stars', 'rain', 'snow', 'flat_'];
export const sceneParams = (key, day) => { const p = mix(SCENES[key].night, SCENES[key].day, day); p[15] *= Math.max(0, 1 - day * 2.5); return p; };   // no stars once it is getting light
const css = c => `rgb(${c.map(x => Math.round(x * 255)).join(' ')})`;
export const gradient = p => `linear-gradient(${css(p.slice(0, 3))}, ${css(p.slice(3, 6))})`;
export const blend = mix;

export function createSky(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return { draw: p => { canvas.style.background = gradient(p); }, resize() {} };
  let u;
  const build = () => { u = program(gl, FRAG, ['res', 't', 'top', 'bot', 'lit', 'dark', ...NAMES]); };
  build();
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', build);
  return {
    resize(height) {
      const k = Math.min(devicePixelRatio || 1, 2) * .6;   // clouds are soft: this saves a lot of battery
      canvas.width = Math.round(innerWidth * k); canvas.height = Math.round(height * k);
    },
    draw(p, t) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u.res, canvas.width, canvas.height); gl.uniform1f(u.t, t);
      ['top', 'bot', 'lit', 'dark'].forEach((k, i) => gl.uniform3fv(u[k], p.slice(i * 3, i * 3 + 3)));
      NAMES.forEach((k, i) => gl.uniform1f(u[k], p[12 + i]));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
