/* The little skies behind the city list. Drawn once per card at full resolution, so the clouds stay fine and soft. */
import { NOISE, program, mix, rgb } from './gl.js';
const FRAG = `precision highp float;
uniform vec2 res; uniform float seed,cover,wisp,glow,stars,rain,snow,flat_; uniform vec3 top,bot,lit,dark;
${NOISE}void main(){
 vec2 uv=vec2(gl_FragCoord.x/res.x,1.-gl_FragCoord.y/res.y),p=vec2(uv.x*res.x/res.y,uv.y),o=vec2(seed*3.17,seed*1.91);
 vec3 c=mix(top,bot,smoothstep(-.1,1.1,uv.y));
 float sx=.62+(fract(seed*.37)-.37)*.9; float sun=length((p-vec2(sx,-.12))*vec2(.55,1.));
 if(stars>.01){for(int i=0;i<3;i++){float f=float(i),z=3.1+f*1.7;vec2 q=p*z+o+f*17.,id=floor(q);float r=h(id+f*3.);
   vec2 at=vec2(h(id+7.1),h(id+13.7))*.8+.1;float size=(.0085+.0095*pow(h(id+3.3),4.))*z,v=.22+.78*pow(h(id+21.),1.6);
   vec3 tint=mix(vec3(1.,.86,.72),vec3(.82,.88,1.),h(id+31.));float l=length(fract(q)-at);
   c+=stars*v*step(.50+f*.12,r)*(smoothstep(size,size*.35,l)+.16*smoothstep(size*2.6,0.,l))*tint;}
  c+=stars*vec3(.030,.030,.042)*smoothstep(.45,.75,soft(p*.8+o));}
 // High thin streaks
 if(wisp>.01){vec2 q=mat2(.94,.34,-.34,.94)*p+o;float a=fbm(vec2(q.x*.75,q.y*5.)+soft(q*1.3)*1.1),m=smoothstep(.42,.68,soft(q*.8+4.));
  float hair=fbm(vec2(q.x*1.6,q.y*17.)+a*2.);c=mix(c,lit,wisp*m*smoothstep(.40,.92,a*.8+hair*.28)*.8);}
 // Clouds: the same shape sampled a little nearer the light gives the shading
 if(cover>.01){vec2 q=p*mix(vec2(.60,.92),vec2(.46,1.45),flat_)+o;float d=puff(q),e=puff(q+vec2(-.05,-.13));
  float lo=.70-cover*.42,a=smoothstep(lo,lo+.21,d+(.5-uv.y)*.10*(1.-flat_));
  float s=clamp(.52+(d-e)*mix(2.3,1.7,flat_)+(fbm(q*2.1+5.)-.5)*mix(1.45,1.1,flat_)+(.45-uv.y)*.22*(1.-flat_),0.,1.);
  c=mix(c,mix(dark,lit,s),a*mix(.93,1.,flat_));}
 // Sun just above the top edge, with the faint ring and spot a lens adds
 if(glow>.01){c=mix(c,vec3(.76,.755,.75),glow*.66*exp(-sun*1.15));c+=glow*vec3(.17,.14,.11)*exp(-sun*sun*11.);
  float r=length(p-vec2(sx,-.12));c+=glow*.052*vec3(exp(-pow((r-2.02)*3.6,2.)),exp(-pow((r-2.26)*3.6,2.)),.7*exp(-pow((r-2.44)*3.6,2.)))*smoothstep(1.3,.1,uv.y*.6);
  float k=length(p-vec2(sx+.865,.69));c+=step(.5,glow)*glow*.075*smoothstep(.118,.108,k)*(.75+.5*k/.118);
  c+=glow*.10*vec3(.8,.6,1.)*exp(-dot((p-vec2(sx+.60,.33))*vec2(6.,13.),(p-vec2(sx+.60,.33))*vec2(6.,13.)));}
 if(rain>.01){vec2 r=vec2(p.x*46.+p.y*7.,p.y*1.7);float k=h(vec2(floor(r.x),3.+seed)),y=fract(r.y+k*9.);
  c+=rain*.09*smoothstep(.16,.0,abs(fract(r.x)-.5))*smoothstep(.0,.2,y)*smoothstep(.34,.2,y)*step(.45,k);}
 if(snow>.01){for(int i=0;i<3;i++){float f=float(i);vec2 q=p*(3.2+f*1.9)+o,id=floor(q),at=vec2(h(id+f),h(id+f+9.))*.6+.2;
  c+=snow*.34*smoothstep(.13,.0,length(fract(q)-at))*step(.5,h(id+f+4.));}}
 gl_FragColor=vec4(c+(h(gl_FragCoord.xy)-.5)/160.,1.);
}`;
//                    top        bottom     lit        dark      cover wisp glow stars rain snow flat
const C = (a, b, l, d, ...n) => [...rgb(a), ...rgb(b), ...rgb(l), ...rgb(d), ...n];
const NIGHT = ['#1e1f38', '#282942'];
// Overcast has two looks, one pale and streaky, one darker and lumpy, so that two grey cities never match
const grey = (rain, snow, k = 0) => ({ day: C(...[['#8a95a4', '#7b8794', '#b6c0cb', '#8590a2'], ['#7d8691', '#6e7884', '#a9adb6', '#6d7682']][k], 1.35, 0, 0, 0, rain, snow, k ? .3 : 1), night: C('#23263a', '#2b3044', '#4a4f63', '#272b3c', 1.35, 0, 0, 0, rain, snow, k ? .3 : 1) });
const SCENES = {
  sunny: { day: C('#3f78b2', '#5c93c4', '#dfe8f2', '#a9b8c9', 0, .12, 1, 0, 0, 0, 0), night: C(...NIGHT, '#4a4d6d', '#2b2d48', 0, 0, 0, 1, 0, 0, 0) },
  mostlySunny: { day: C('#4378af', '#5f90c0', '#d5e0ec', '#a9b8c9', 0, .75, 1, 0, 0, 0, 0), night: C(...NIGHT, '#5c6082', '#2b2d48', 0, .55, 0, .85, 0, 0, 0) },
  partlyCloudy: { day: C('#4a7bb0', '#5d8fbd', '#c3c7d5', '#868ca2', .66, 0, .12, 0, 0, 0, 0), night: C(...NIGHT, '#50536f', '#2e3049', .60, 0, 0, .8, 0, 0, 0) },
  mostlyCloudy: { day: C('#5489b3', '#5c98bf', '#c6cedb', '#8794a7', .80, .2, .25, 0, 0, 0, 0), night: C(...NIGHT, '#50546c', '#2c2f45', .82, 0, 0, .5, 0, 0, 0) },
  cloudy: grey(0, 0), cloudy2: grey(0, 0, 1), rain: grey(.9, 0, 1), snow: grey(0, 1), fog: grey(0, 0),
};
const NAMES = ['cover', 'wisp', 'glow', 'stars', 'rain', 'snow', 'flat_'];

let gl, u, view;
function start() {
  view = document.createElement('canvas');
  gl = view.getContext('webgl', { alpha: false, antialias: false });
  if (!gl) return;
  u = program(gl, FRAG, ['res', 'seed', 'top', 'bot', 'lit', 'dark', ...NAMES]);
}

/** The iPhone's continuous corner, which starts curving earlier than a plain round one. */
export function corners(c, w, h, r) {
  const A = 1.52866483 * r, B = 1.08849323 * r, D = .86840689 * r, E = .66993427 * r, F = .065496 * r, G = .63149399 * r, H = .074911 * r, I = .37282392 * r, J = .16905899 * r;
  c.beginPath();
  for (const [x, y, sx, sy, swap] of [[w, 0, -1, 1, 0], [w, h, -1, -1, 1], [0, h, 1, -1, 0], [0, 0, 1, 1, 1]]) {
    const P = (a, b) => (swap ? [x + sx * b, y + sy * a] : [x + sx * a, y + sy * b]);
    c.lineTo(...P(A, 0)); c.bezierCurveTo(...P(B, 0), ...P(D, 0), ...P(E, F)); c.lineTo(...P(G, H));
    c.bezierCurveTo(...P(I, J), ...P(J, I), ...P(H, G)); c.lineTo(...P(F, E)); c.bezierCurveTo(...P(0, D), ...P(0, B), ...P(0, A));
  }
  c.closePath();
}

/** Paint one card. `day` runs from 0 (night) to 1. */
export function paintCard(target, key, day, seed, radius) {
  const s = SCENES[key === 'cloudy' && seed % 2 ? 'cloudy2' : key], p = mix(s.night, s.day, day), w = target.width, h = target.height, c = target.getContext('2d');
  if (!view || (gl && gl.isContextLost())) start();
  c.clearRect(0, 0, w, h); c.save(); corners(c, w, h, radius); c.clip();
  if (gl) {
    if (view.width !== w || view.height !== h) { view.width = w; view.height = h; }
    gl.viewport(0, 0, w, h); gl.uniform2f(u.res, w, h); gl.uniform1f(u.seed, seed);
    ['top', 'bot', 'lit', 'dark'].forEach((k, i) => gl.uniform3fv(u[k], p.slice(i * 3, i * 3 + 3)));
    NAMES.forEach((k, i) => gl.uniform1f(u[k], k === 'stars' ? p[12 + i] * Math.max(0, 1 - day * 2.5) : p[12 + i]));
    gl.drawArrays(gl.TRIANGLES, 0, 3); c.drawImage(view, 0, 0);
  } else {
    const css = i => `rgb(${p.slice(i, i + 3).map(x => Math.round(x * 255)).join(' ')})`, g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, css(0)); g.addColorStop(1, css(3)); c.fillStyle = g; c.fillRect(0, 0, w, h);
  }
  c.restore();
}
