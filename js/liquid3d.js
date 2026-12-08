/* Liquid glass 3D hero scene (plain WebGL, no libraries).
   Seven glossy blobs float in 3D and melt into each other (ray-marched metaballs).
   They follow the mouse, burst apart on click and spread out as you scroll.
   Loaded by js/script.js after the page has finished loading, so it never slows the first paint. */
(() => {
'use strict';
const cv = document.getElementById('gl');
const hero = document.querySelector('.hero');
if (!cv || !hero) return;

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = () => innerWidth < 900;
const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
if (!gl) { cv.remove(); return; }

const N = 6; // floating blobs (plus one that follows the mouse)
const STEPS = small() ? 44 : 64;
const hp = gl.getShaderPrecisionFormat && gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
const PREC = hp && hp.precision > 0 ? 'highp' : 'mediump';

const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS = `precision ${PREC} float;
#define STEPS ${STEPS}
uniform vec2 uRes;uniform float uTime;uniform vec4 uB[${N}];uniform vec4 uM;uniform vec3 uC;uniform float uR;
uniform vec3 uAcc;uniform vec3 uSky;
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float map(vec3 p){
  float d=length(p-uB[0].xyz)-uB[0].w;
  for(int i=1;i<${N};i++){d=smin(d,length(p-uB[i].xyz)-uB[i].w,.42);}
  return smin(d,length(p-uM.xyz)-uM.w,.5);
}
vec3 nrm(vec3 p){vec2 e=vec2(.0015,-.0015);
  return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}
vec3 env(vec3 d){
  vec3 c=mix(vec3(.05,.055,.075),vec3(.13,.15,.2),d.y*.5+.5);
  c+=uAcc*pow(max(dot(d,normalize(vec3(-.85,.35,.45))),0.),5.)*1.7;
  c+=uSky*pow(max(dot(d,normalize(vec3(.9,.15,.35))),0.),4.)*1.25;
  c+=vec3(1.)*smoothstep(.9,.985,dot(d,normalize(vec3(.15,.95,.35))))*2.2;
  c+=vec3(.85)*smoothstep(.05,0.,abs(d.y-.28))*smoothstep(-.1,.7,d.z)*.7;
  c+=uAcc*smoothstep(.06,0.,abs(d.x+.55))*smoothstep(.2,-.6,d.y)*.35;
  return c;
}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.y;
  vec3 ro=vec3(0.,0.,5.),rd=normalize(vec3(uv,-1.8));
  // skip rays that miss the whole cluster
  vec3 oc=ro-uC;float b=dot(oc,rd),c=dot(oc,oc)-uR*uR,h=b*b-c;
  if(h<0.){gl_FragColor=vec4(0.);return;}
  float t=max(-b-sqrt(h),0.),tEnd=-b+sqrt(h),md=1e3;bool hit=false;
  for(int i=0;i<STEPS;i++){
    float d=map(ro+rd*t);md=min(md,d);
    if(d<.002){hit=true;break;}
    t+=d*.9;if(t>tEnd)break;
  }
  if(!hit){ // soft coloured glow around the liquid
    float g=exp(-md*6.)*.16;gl_FragColor=vec4(mix(uAcc,uSky,.35)*g,g);return;
  }
  vec3 p=ro+rd*t,n=nrm(p);
  float fr=pow(1.-max(dot(n,-rd),0.),2.6);
  vec3 refl=env(reflect(rd,n));
  vec3 refr=env(refract(rd,n,.76))*vec3(.9,.95,1.)*1.25+uAcc*.05;
  vec3 film=.5+.5*cos(6.2831*(fr*1.25+vec3(0.,.33,.67)+uTime*.025)); // thin-film rainbow at the edges
  vec3 col=mix(refr,refl,.2+.8*fr);
  col+=film*fr*.32;
  col=mix(col,col*(.7+uAcc*.6),.3);
  col+=mix(uSky,uAcc,.5+.5*n.x)*pow(fr,1.5)*.45; // coloured rim light
  col+=pow(max(dot(reflect(rd,n),normalize(vec3(.25,.85,.55))),0.),90.)*1.4;
  col+=uSky*pow(max(dot(reflect(rd,n),normalize(vec3(-.6,-.3,.7))),0.),30.)*.35;
  col=col/(1.+col*.35); // soft tone map
  // real glass: clear in the middle, bright and solid at the edges, so the page shows through the drop
  float spec=pow(max(dot(reflect(rd,n),normalize(vec3(.25,.85,.55))),0.),90.);
  float a=clamp(.16+.95*fr+spec*1.5,0.,1.);
  gl_FragColor=vec4(col*a,a);
}`;

const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
const prog = gl.createProgram();
if (!vs || !fs) { cv.remove(); return; }
gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { cv.remove(); return; }
gl.useProgram(prog);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
const loc = gl.getAttribLocation(prog, 'p');
gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
const U = n => gl.getUniformLocation(prog, n);
const uRes = U('uRes'), uTime = U('uTime'), uB = U('uB'), uM = U('uM'), uC = U('uC'), uR = U('uR'), uAcc = U('uAcc'), uSky = U('uSky');
gl.uniform3f(uSky, .49, .77, 1);

const readAcc = () => {
  const v = getComputedStyle(document.documentElement).getPropertyValue('--acc-rgb').split(',').map(x => +x / 255);
  gl.uniform3f(uAcc, v[0] || 1, v[1] || .42, v[2] || .29);
};
readAcc();
addEventListener('accentchange', () => { readAcc(); if (!running) frame(performance.now()); });

// blob orbits: [speed, phase, x radius, y radius, z radius, size]
const ORB = [[.21, 0, 1.0, .62, .5, .5], [.17, 2.1, .8, .9, .6, .4], [.26, 4.2, 1.1, .5, .45, .34], [.13, 1.2, .5, 1.0, .7, .37], [.3, 3.3, .95, .75, .35, .28], [.23, 5.4, .62, .5, .8, .24]];
const B = new Float32Array(N * 4);
let W = 0, H = 0, scale = small() ? .5 : .85, cx = 0, cy = 0, world = 2.78;
const mouse = { x: 0, y: 0, tx: 0, ty: 0, on: 0, ton: 0 };
let scrollP = 0, pulse = 0, running = false, visible = true, raf = 0, start = performance.now();

const size = () => {
  const r = hero.getBoundingClientRect();
  W = r.width; H = r.height;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.max(1, Math.round(W * dpr * scale)); cv.height = Math.max(1, Math.round(H * dpr * scale));
  gl.viewport(0, 0, cv.width, cv.height);
  gl.uniform2f(uRes, cv.width, cv.height);
  // world units per screen-height unit at the blobs' depth (camera 5 units away, focal length 1.8)
  world = 5 / 1.8;
  const aspect = W / H;
  if (small()) { cx = aspect * .18 * world; cy = .2 * world; }  // phones: top-right, behind the badge area
  else { cx = aspect * .29 * world; cy = .02 * world; }          // desktop: right half, around the code editor
};

const frame = now => {
  const t = reduce ? 6 : (now - start) / 1000;
  mouse.x += (mouse.tx - mouse.x) * .08; mouse.y += (mouse.ty - mouse.y) * .08; mouse.on += (mouse.ton - mouse.on) * .05;
  pulse *= .94;
  const spread = (small() ? .62 : .95) * (1 + scrollP * 1.4 + pulse * .9);
  const rot = scrollP * 1.6;
  for (let i = 0; i < N; i++) {
    const [sp, ph, rx, ry, rz, s] = ORB[i], a = t * sp * 2 + ph;
    let x = Math.cos(a) * rx * spread, y = Math.sin(a * 1.3) * ry * spread, z = Math.sin(a * .7) * rz * spread;
    const xr = x * Math.cos(rot) - z * Math.sin(rot); z = x * Math.sin(rot) + z * Math.cos(rot); x = xr;
    B[i * 4] = cx + x; B[i * 4 + 1] = cy + y; B[i * 4 + 2] = z; B[i * 4 + 3] = s * (small() ? .7 : 1) * (1 - scrollP * .25);
  }
  gl.uniform4fv(uB, B);
  // the mouse blob: sits in the cluster when idle, follows the pointer when it is over the hero
  const mx = cx + (mouse.x - cx) * mouse.on, my = cy + (mouse.y - cy) * mouse.on;
  gl.uniform4f(uM, mx, my, .35 * mouse.on, (small() ? .24 : .34) * (.3 + .7 * mouse.on));
  gl.uniform3f(uC, cx, cy, 0);
  gl.uniform1f(uR, 2.8 * spread + 1.0);
  gl.uniform1f(uTime, t);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
};

// adaptive quality: if frames are slow, render fewer pixels
let acc = 0, cnt = 0, last = 0;
const loop = now => {
  raf = requestAnimationFrame(loop);
  if (last) { acc += now - last; cnt++; }
  last = now;
  if (cnt === 40) {
    const avg = acc / cnt; acc = 0; cnt = 0;
    if (avg > 26 && scale > .3) { scale = Math.max(.3, scale * .8); size(); }
  }
  frame(now);
};
const run = () => {
  const go = visible && !document.hidden && !reduce;
  if (go && !running) { running = true; last = 0; raf = requestAnimationFrame(loop); }
  else if (!go && running) { running = false; cancelAnimationFrame(raf); }
};

size(); frame(performance.now());
document.documentElement.classList.add('gl-on');
new ResizeObserver(() => { size(); if (!running) frame(performance.now()); }).observe(hero);
new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(hero);
document.addEventListener('visibilitychange', run);
addEventListener('scroll', () => { scrollP = Math.min(1, Math.max(0, scrollY / Math.max(1, H))); }, { passive: true });

let hr = null;
hero.addEventListener('pointerenter', () => { hr = hero.getBoundingClientRect(); });
addEventListener('scroll', () => { hr = null; }, { passive: true });
hero.addEventListener('pointermove', e => {
  if (!hr) hr = hero.getBoundingClientRect();
  // pointer position in world units at the blobs' depth
  mouse.tx = ((e.clientX - hr.left) - W / 2) / H * world;
  mouse.ty = -((e.clientY - hr.top) - H / 2) / H * world;
  mouse.ton = 1;
}, { passive: true });
hero.addEventListener('pointerleave', () => { mouse.ton = 0; hr = null; });
hero.addEventListener('pointerdown', e => { if (!e.target.closest('a, button')) pulse = 1; });
run();
})();
