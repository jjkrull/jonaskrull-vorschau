import{C as e,S as t,_ as n,a as r,b as i,d as a,g as o,h as s,i as c,m as l,n as u,o as d,s as f,u as p,v as m,w as h,x as g,y as _}from"./handoff.CV3RHDmY.js";var v=-.9,y=1.9,b=`
float softbox(vec3 r, vec3 dir, vec2 size, float edge) {
  vec3 up = abs(dir.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
  vec3 tx = normalize(cross(up, dir));
  vec3 ty = cross(dir, tx);
  float f = dot(r, dir);
  if (f <= 0.0) return 0.0;
  vec2 uv = vec2(dot(r, tx), dot(r, ty)) / f;
  vec2 a = size - abs(uv);
  return smoothstep(0.0, edge, a.x) * smoothstep(0.0, edge, a.y);
}

const vec3 KEY = vec3(-0.55, 0.8, 0.4);

vec3 env(vec3 r) {
  float t = r.y * 0.5 + 0.5;
  vec3 col = mix(uBg2 * 0.3 * uCool, uBg * 0.9, smoothstep(-0.2, 0.9, t));
  col += softbox(r, normalize(KEY), vec2(0.7, 0.24), 0.1) * 2.2 * uWarm;
  col += softbox(r, normalize(vec3(0.9, 0.3, -0.25)), vec2(0.14, 0.85), 0.08) * 1.4 * uCool;
  col += softbox(r, normalize(vec3(0.0, -0.1, 1.0)), vec2(1.1, 0.4), 0.2) * 0.45;
  col += uBg * 0.5 * smoothstep(0.0, -0.6, r.y);
  return col;
}

vec3 dropletColor(float t) {
  return t < 0.5 ? mix(uInk, uMid, t * 2.0) : mix(uMid, uSilver, (t - 0.5) * 2.0);
}

// Filmic roll-off and sRGB encode, as the hero does it.
vec3 finish(vec3 col) {
  col = clamp((col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14), 0.0, 1.0);
  return pow(col, vec3(1.0 / 2.2));
}
`,x=`
out vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`,S=`
precision highp float;

uniform int uSteps, uBlobCount, uShadowSteps, uAoSteps, uFloorShadowSteps, uShadowBlobs;
uniform vec2  uRes;
uniform vec3  uRo, uFw, uRt, uUp;
uniform vec4  uBlobs[7];
uniform float uBlobTint[7];
uniform float uK;
uniform vec3  uInk, uMid, uSilver, uBg, uBg2, uWarm, uCool;

in vec2 vUv;
out vec4 fragColor;

#define FLOOR_Y ${v.toFixed(1)}
#define FOCAL 1.9

${b}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float map(vec3 p) {
  float d = 1e5;
  for (int i = 0; i < uBlobCount; i++) {
    vec4 bl = uBlobs[i];
    d = smin(d, length(p - bl.xyz) - bl.w, uK);
  }
  return d;
}

// The body only: shadows and occlusion ignore the tiny strays, which cast
// nothing you could see and cost a full loop each.
float mapShadow(vec3 p) {
  float d = 1e5;
  for (int i = 0; i < uShadowBlobs; i++) {
    vec4 bl = uBlobs[i];
    d = smin(d, length(p - bl.xyz) - bl.w, uK);
  }
  return d;
}

float tintAt(vec3 p) {
  float wsum = 0.0, tsum = 0.0;
  for (int i = 0; i < uBlobCount; i++) {
    vec4 bl = uBlobs[i];
    float di = length(p - bl.xyz) - bl.w;
    float w = exp(-9.0 * max(di, 0.0));
    wsum += w; tsum += w * uBlobTint[i];
  }
  return wsum > 0.0 ? tsum / wsum : 0.5;
}

vec3 calcNormal(vec3 p, float eps) {
  vec2 e = vec2(eps, -eps);
  return normalize(
    e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) +
    e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx)
  );
}

float softShadow(vec3 ro, vec3 rd, int steps) {
  float res = 1.0, t = 0.08;
  for (int i = 0; i < steps; i++) {
    float h = mapShadow(ro + rd * t);
    res = min(res, 8.0 * h / t);
    t += clamp(h, 0.08, 0.45);
    if (res < 0.01 || t > 6.0) break;
  }
  return clamp(res, 0.0, 1.0);
}

float ambientOcclusion(vec3 p, vec3 n) {
  float occ = 0.0, sca = 1.0;
  for (int i = 0; i < uAoSteps; i++) {
    float h = 0.05 + 0.18 * float(i);
    occ += (h - mapShadow(p + n * h)) * sca;
    sca *= 0.7;
  }
  return clamp(1.0 - 1.4 * occ, 0.0, 1.0);
}

vec3 shade(vec3 p, vec3 n, vec3 rd, float tint) {
  vec3 v = -rd;
  vec3 r = reflect(rd, n);
  vec3 L = normalize(KEY);
  float ao = ambientOcclusion(p, n);
  float sh = softShadow(p + n * 0.03, L, uShadowSteps);
  float ndl = max(dot(n, L), 0.0);
  float fres = pow(1.0 - max(dot(n, v), 0.0), 5.0);
  vec3 albedo = dropletColor(tint);
  float bounce = smoothstep(0.2, -1.0, n.y) * smoothstep(1.5, FLOOR_Y, p.y);
  vec3 diffuse = albedo * ((0.22 + 0.62 * ndl * sh) * ao + bounce * 0.35 * uBg);
  float gloss = mix(0.7, 1.0, tint);
  vec3 spec = env(r) * ao * mix(0.05, 1.0, fres) * gloss;
  vec3 h = normalize(L + v);
  spec += pow(max(dot(n, h), 0.0), 160.0) * 0.7 * sh;
  return diffuse + spec;
}

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  vec3 ro = uRo;
  vec3 rd = normalize(uFw * FOCAL + uRt * uv.x + uUp * uv.y);
  vec3 L = normalize(KEY);
  float px = 1.0 / (uRes.y * FOCAL);

  // --- Cyclorama: analytic floor, gradient wall ------------------------------
  vec3 col;
  float tFloor = rd.y < -1e-4 ? (FLOOR_Y - ro.y) / rd.y : 1e5;
  if (tFloor < 40.0) {
    vec3 p = ro + rd * tFloor;
    float dist = length(p.xz);
    vec3 albedo = mix(uBg2, uBg, 0.75) * uWarm;
    float sh = softShadow(p + vec3(0.0, 0.04, 0.0), L, uFloorShadowSteps);
    // Contact darkening: how close the sculpture hovers over this point.
    float near = map(p + vec3(0.0, 0.12, 0.0));
    float contact = 1.0 - 0.55 * exp(-near * 2.2);
    float pool = 1.0 - 0.45 * smoothstep(1.2, 6.0, dist);
    vec3 light = uCool * 0.38 + uWarm * 0.55 * mix(0.22, 1.0, sh);
    col = albedo * light * pool * contact;
    // The floor sweeps up into the wall: fade toward the wall colour with depth.
    col = mix(col, mix(uBg2, uBg, 0.45) * uCool, smoothstep(2.0, 9.0, -p.z));
  } else {
    float t = clamp(rd.y * 1.6 + 0.35, 0.0, 1.0);
    col = mix(mix(uBg2, uBg, 0.45) * uCool, uBg * 0.98, t);
  }

  // --- Sculpture ---------------------------------------------------------------
  float t = 0.0, d = 0.0, minD = 1e5, tMin = 0.0;
  bool hit = false;
  for (int i = 0; i < uSteps; i++) {
    vec3 p = ro + rd * t;
    d = map(p);
    float m = d / max(t * px, 1e-4);
    if (m < minD) { minD = m; tMin = t; }
    if (d < 0.0008 * t) { hit = true; break; }
    t += d * 0.85;
    if (t > 14.0) break;
  }
  float cover = hit ? 1.0 : 1.0 - smoothstep(0.0, 1.0, minD);
  if (cover > 0.0) {
    float ts = hit ? t : tMin;
    vec3 p = ro + rd * ts;
    vec3 n = calcNormal(p, 0.002 + 0.0015 * ts);
    vec3 s = shade(p, n, rd, tintAt(p));
    col = mix(col, s, cover);
  }

  // Vignette, filmic roll-off, grain, sRGB encode — as the hero does it.
  col *= 1.0 - 0.18 * smoothstep(0.45, 1.2, length(uv * vec2(0.8, 1.3)));
  col = finish(col);
  // Dither of about one 8-bit step: keeps gradients smooth without a visible
  // grain on the dark theme.
  col = clamp(col + (hash(gl_FragCoord.xy * 0.37) - 0.5) * (1.5 / 255.0), 0.0, 1.0);
  fragColor = vec4(col, 1.0);
}
`,C=(e,t,n)=>e+(t-e)*n,w=(e,t,n)=>Math.min(n,Math.max(t,e)),ee=(e,t,n)=>{let r=w((n-e)/(t-e),0,1);return r*r*(3-2*r)},te=(e,t,n,r)=>e+(t-e)*(1-Math.exp(-n*r)),ne=[{scale:1,steps:48,shadow:6,floorShadow:4,ao:3},{scale:.8,steps:40,shadow:5,floorShadow:3,ao:2},{scale:.62,steps:32,shadow:4,floorShadow:3,ao:2},{scale:.48,steps:26,shadow:3,floorShadow:2,ao:2}],T=1e3/60,E=14,D=.08,O=.01,k=1e3,re=class{target;tier=1;appliedTier=-1;baseW=2;baseH=2;windowStart=0;windowFrames=0;windowMisses=0;goodWindows=0;goodNeeded=3;settleUntil=0;lastRender=0;scene=new n;camera=new s(-1,1,1,-1,0,1);material;blobs=Array.from({length:7},()=>new t(0,0,0,.3));tints=new Float32Array(7);kick=Array.from({length:7},()=>new g);cam={uRo:{value:new g},uFw:{value:new g},uRt:{value:new g},uUp:{value:new g}};colors={uInk:{value:new p},uMid:{value:new p},uSilver:{value:new p},uBg:{value:new p},uBg2:{value:new p},uWarm:{value:new p},uCool:{value:new p}};mouse=new i;mouseTarget=new i;pointerActive=!1;pointerLast=-1/0;_clarity=.15;time=0;up=new g(0,1,0);tmp=new g;constructor(){this.target=new e(2,2,{depthBuffer:!1,stencilBuffer:!1}),this.material=new m({glslVersion:a,vertexShader:x,fragmentShader:S,uniforms:{...this.cam,...this.colors,uSteps:{value:48},uBlobCount:{value:7},uShadowBlobs:{value:4},uShadowSteps:{value:6},uFloorShadowSteps:{value:4},uAoSteps:{value:3},uRes:{value:new i(2,2)},uBlobs:{value:this.blobs},uBlobTint:{value:this.tints},uK:{value:.5}},depthTest:!1,depthWrite:!1});let t=new l(new o(2,2),this.material);t.frustumCulled=!1,this.scene.add(t)}setPalette(e){this.colors.uInk.value.copy(e.ink),this.colors.uMid.value.copy(e.mid),this.colors.uSilver.value.copy(e.silver),this.colors.uBg.value.copy(e.bg),this.colors.uBg2.value.copy(e.bg2),this.colors.uWarm.value.copy(e.warm),this.colors.uCool.value.copy(e.cool)}setSize(e,t){let n=Math.max(2,Math.round(e)),r=Math.max(2,Math.round(t));(n!==this.baseW||r!==this.baseH||this.appliedTier!==this.tier)&&(this.baseW=n,this.baseH=r,this.applyTier())}get quality(){return this.tier}applyTier(){let e=ne[this.tier];this.appliedTier=this.tier;let t=Math.max(2,Math.round(this.baseW*e.scale)),n=Math.max(2,Math.round(this.baseH*e.scale));(t!==this.target.width||n!==this.target.height)&&(this.target.setSize(t,n),this.material.uniforms.uRes.value.set(t,n));let r=this.material.uniforms;r.uSteps.value=e.steps,r.uShadowSteps.value=e.shadow,r.uFloorShadowSteps.value=e.floorShadow,r.uAoSteps.value=e.ao}resetWindow(e){this.windowStart=e,this.windowFrames=0,this.windowMisses=0}setTier(e,t){e=Math.max(0,Math.min(ne.length-1,e)),e!==this.tier&&(this.tier=e,this.applyTier(),this.resetWindow(t),this.settleUntil=t+k)}govern(e,t=T){let n=this.lastRender?e-this.lastRender:t;if(this.lastRender=e,e<this.settleUntil){this.resetWindow(e);return}if(this.windowFrames++,n>t+E&&this.windowMisses++,e-this.windowStart<k||this.windowFrames<10)return;let r=this.windowMisses/this.windowFrames;r>D?(this.goodWindows=0,this.setTier(this.tier+1,e)):r<O&&this.tier>0?(this.goodWindows++,this.goodWindows>=this.goodNeeded&&(this.goodWindows=0,this.goodNeeded=Math.min(this.goodNeeded*2,48),this.setTier(this.tier-1,e))):this.goodWindows=0,this.resetWindow(e)}pause(){this.lastRender=0,this.settleUntil=performance.now()+k*.5}get clarity(){return this._clarity}project(e,t){let n=this.blobs[e],r=this.cam,i=this.tmp.set(n.x,n.y,n.z).sub(r.uRo.value),a=i.dot(r.uFw.value);if(a<=.1)return t.visible=!1,t;let o=this.material.uniforms.uRes.value,s=i.dot(r.uRt.value)/a*y,c=i.dot(r.uUp.value)/a*y;return t.x=.5+s*(o.y/Math.max(1,o.x)),t.y=.5+c,t.r=n.w/a*y,t.visible=!0,t}setPointer(e,t,n,r){this.pointerActive=n,n&&(this.mouseTarget.set(w(e,-1.2,1.2),w(t,-1.2,1.2)),this.pointerLast=r)}burst(){for(let e=0;e<7;e++){let t=this.blobs[e],n=this.tmp.set(t.x,t.y+.3,t.z),r=n.length()||1;n.divideScalar(r);let i=2.4+1.2*(1-w(r/1.6,0,1));this.kick[e].addScaledVector(n,i).y+=.8}this._clarity=Math.min(this._clarity,.05)}update(e,t){this.time+=e;let n=this.time,r=!this.pointerActive||t-this.pointerLast>2500,i;if(r)this.mouseTarget.set(Math.sin(n*.21)*.45,Math.cos(n*.17)*.25),i=.04+.18*(.5+.5*Math.sin(n*.28));else{let e=this.mouseTarget;i=1-ee(.1,.8,Math.hypot(e.x,e.y+.05))}this.mouse.lerp(this.mouseTarget,1-Math.exp(-(r?1.2:5)*e)),this._clarity=te(this._clarity,i,r?1.4:3.2,e);let a=this.material.uniforms.uRes.value,o=a.x/Math.max(1,a.y),s=Math.max(5.2,5.9/o),c=this.mouse.x*.14+.3,l=this.mouse.y*.08+.2,u=this.tmp.set(0,-.2,0),d=this.cam;d.uRo.value.set(Math.sin(c)*Math.cos(l),Math.sin(l),Math.cos(c)*Math.cos(l)).multiplyScalar(s).add(u),d.uFw.value.subVectors(u,d.uRo.value).normalize(),d.uRt.value.crossVectors(this.up,d.uFw.value).normalize(),d.uUp.value.crossVectors(d.uFw.value,d.uRt.value);let f=o>1.2?-.75:0,p=this.mouse.x*1.4+f,m=this.mouse.y*.8,h=this._clarity,g=h*h*(3-2*h),_=n*.09+.4,v=Math.cos(_),y=Math.sin(_);this.material.uniforms.uK.value=C(.14,.75,g);let b=Math.exp(-2.6*e);for(let e=0;e<7;e++){let t,r,i;if(e<4){let a=n*.16+e*Math.PI/2;t=Math.cos(a)*1.25+Math.sin(n*.5+e*1.7)*.12,r=.05+Math.sin(n*.45+e*2.3)*.22+e%2*.25,i=Math.sin(a)*.7+Math.cos(n*.4+e*3.1)*.1;let o=.12;t+=(p-t)*o,r+=(m-r)*o,i+=(.3-i)*o}else{let a=n*(.3+.07*e)+e*2.1;t=Math.cos(a)*1.9+f*.6,r=-.1+Math.sin(a*1.6+e)*.45,i=Math.sin(a)*1.1}let a=-1.05+2.1*e/6,o=.16*Math.sin(e*2.4),s=-.45+.03*Math.sin(e*1.3),c=e<4?.27+.03*Math.sin(e*2+n*.55):.1,l=this.kick[e];l.multiplyScalar(b),this.blobs[e].set(C(t,a*v-o*y+f*1.4,g)+l.x*.35,Math.max(-.65,C(r,s,g)+l.y*.35),C(i,-a*y+o*v,g)+l.z*.35,C(c,.4,g));let u=(e*.37+.11)%1;this.tints[e]=C(u,.12,g*.85)}}render(e){e.setRenderTarget(this.target),e.render(this.scene,this.camera),e.setRenderTarget(null)}dispose(){this.target.dispose(),this.material.dispose()}},ie=`sw-type-field`,A=260,ae=20,j=Math.PI/180;function M(){if(document.getElementById(ie))return;let e=document.createElement(`style`);e.id=ie,e.textContent=`.tf__w{display:inline-block;white-space:nowrap}.tf__g{display:inline-block}`,document.head.appendChild(e)}function N(e){let t=[],n=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),r=[];for(let e=n.nextNode();e;e=n.nextNode())e.data.trim()&&r.push(e);for(let e of r){let n=document.createDocumentFragment(),r=e.data.split(/(\s+)/);for(let e of r){if(!e)continue;if(/^\s+$/.test(e)){n.appendChild(document.createTextNode(` `));continue}let r=document.createElement(`span`);r.className=`tf__w`;for(let n of Array.from(e)){let e=document.createElement(`span`);e.className=`tf__g`,e.textContent=n,r.appendChild(e),t.push(e)}n.appendChild(r)}e.replaceWith(n)}return t}function oe(e,t={}){M();let n=t.labelled??e,r=(e.textContent??``).replace(/\s+/g,` `).trim();r&&!n.getAttribute(`aria-label`)&&n.setAttribute(`aria-label`,r);for(let t of Array.from(e.children))t.setAttribute(`aria-hidden`,`true`);let i=N(e),a=i.length,o=new Float32Array(a),s=new Float32Array(a),c=new Float32Array(a),l=0,u=0,d=new Float32Array(a),f=new Float32Array(a),p=new Float32Array(a),m=new Float32Array(a),h=new Float32Array(a),g=new Float32Array(a),_=new Float32Array(a),v=new Float32Array(a),y=new Float32Array(a),b=new Uint8Array(a),x=!1,S=!1,C=!1,w=e=>{let t=0,n=0,r=e;for(;r;)t+=r.offsetLeft,n+=r.offsetTop,r=r.offsetParent;return{x:t,y:n}},ee=()=>{let t=w(e);for(let e=0;e<a;e++){let n=w(i[e]),r=i[e].offsetWidth;o[e]=n.x-t.x+r/2,s[e]=n.y-t.y+i[e].offsetHeight/2,c[e]=r/2}S=a>0},te=new ResizeObserver(()=>{S=!1});te.observe(e),document.fonts?.ready.then(()=>{S=!1});let ne=()=>{let e=t.mask;if(C||!e)return;let n=i[0];if(!n)return;let r=n.getBoundingClientRect(),a=u+s[0]-n.offsetHeight/2-window.scrollY;Math.abs(r.top-a)>1||(e.style.overflow=`visible`,C=!0)};return{update:(t,n)=>{if(a===0)return;S||ee();let r=Math.min(t,1/30),C=e.getBoundingClientRect();if(l=C.left,u=C.top+window.scrollY,_.fill(0),v.fill(0),y.fill(0),n){let{x:e,y:t,r,impact:i,sag:d,push:f}=n,p=i>.001||d>.001,m=Math.max(2.2*r,40);for(let n=0;n<a;n++){let a=l+o[n]-e,h=u+s[n]-t;if(p){let e=a/m,t=Math.exp(-e*e),r=e*t*2.4;v[n]+=(i*12+d*5)*t,_[n]+=(i*10+d*3)*r,y[n]+=(i*8+d*2)*r}if(f>.001){let e=r+c[n]*1.1+4,t=Math.hypot(a,h),i=e-t;if(i>0){let r=t>.001?a/t:a>=0?1:-1,o=t>.001?h/t:0;o<0&&(o*=.5);let s=Math.min(1,i/e);_[n]+=r*i*f,v[n]+=o*i*f,y[n]+=(a>=0?1:-1)*f*s*22}}}(f>.001||i>.05)&&ne()}let w=!1;for(let e=0;e<a;e++)m[e]+=(A*(_[e]-d[e])-ae*m[e])*r,h[e]+=(A*(v[e]-f[e])-ae*h[e])*r,g[e]+=(A*(y[e]-p[e])-ae*g[e])*r,d[e]+=m[e]*r,f[e]+=h[e]*r,p[e]+=g[e]*r,Math.abs(d[e])+Math.abs(f[e])+Math.abs(p[e])<.05&&Math.abs(m[e])+Math.abs(h[e])+Math.abs(g[e])<.5&&_[e]===0&&v[e]===0&&y[e]===0?b[e]&&(d[e]=f[e]=p[e]=m[e]=h[e]=g[e]=0,i[e].style.transform=``,b[e]=0):(w=!0,b[e]=1,i[e].style.transform=`translate3d(${d[e].toFixed(2)}px, ${f[e].toFixed(2)}px, 0) rotate(${(p[e]*j).toFixed(4)}rad)`);x=w},get moving(){return x},destroy(){te.disconnect();for(let e=0;e<a;e++)i[e].style.transform=``;C&&t.mask&&t.mask.style.removeProperty(`overflow`)}}}var se=.22,ce=.24,le=.6,ue=.46,de=.54,fe=.63,pe=.67,me=.68,he=.82,ge=.85,_e=.62,ve=24,ye=.2,be=.11,xe=.2,Se=.5,Ce=.62,P=.8,F=1.5,I=`
uniform vec4 uStart;   // x, y, w, h in viewport px, y down
uniform vec4 uEnd;
uniform float uProgress;
uniform float uVelocity;
uniform float uBend;   // px of bend at full velocity

varying vec2 vUv;

const float SPREAD = 0.38;   // how far apart the corners' timings are
const float TILT   = 0.055;  // radians, peak mid-travel

vec2 rectPoint(vec4 r, vec2 uv) {
  // PlaneGeometry uv: (0,0) bottom-left, (1,1) top-right. Viewport px is y-down.
  return vec2(r.x + r.z * uv.x, r.y + r.w * (1.0 - uv.y));
}

vec2 rotateAbout(vec2 p, vec2 c, float a) {
  float s = sin(a), k = cos(a);
  p -= c;
  return vec2(p.x * k - p.y * s, p.x * s + p.y * k) + c;
}

void main() {
  // Per-vertex delay by distance from the top-right corner, weighted toward
  // x so the right EDGE leads as a rounded front rather than the corner
  // alone spiking out. Bottom-left (0,0) trails at delay 1.
  float dx = 1.0 - uv.x;
  float dy = 1.0 - uv.y;
  float delay = sqrt(dx * dx * 0.65 + dy * dy * 0.35);
  float t0 = delay * SPREAD;
  float local = smoothstep(t0, t0 + (1.0 - SPREAD), uProgress);

  vec2 p = mix(rectPoint(uStart, uv), rectPoint(uEnd, uv), local);

  // Swing: rotate about the interpolated centre, peaking mid-travel.
  vec2 c0 = uStart.xy + uStart.zw * 0.5;
  vec2 c1 = uEnd.xy + uEnd.zw * 0.5;
  vec2 c = mix(c0, c1, uProgress);
  p = rotateAbout(p, c, -sin(local * 3.14159265) * TILT);

  // Scroll bend: the centre of the sheet leads, the sides trail. On the
  // droplet this reads as a liquid stretch.
  float across = uv.x * 2.0 - 1.0;
  p.y -= uVelocity * (1.0 - across * across) * uBend;

  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p.x, -p.y, 0.0, 1.0);
}
`,L=`
precision highp float;

uniform sampler2D uMap;
uniform float uTexAspect;
uniform vec4 uStart;
uniform vec4 uEnd;
uniform float uProgress;
uniform float uRadius;
uniform float uShape;    // 0 droplet … 1 rounded frame
uniform float uMix;      // 0 chrome … 1 the picture
uniform float uFloat;    // shadow under the floating droplet
uniform float uOpacity;
uniform float uSquash;   // vertical scale of the droplet, 1 = round
uniform vec3 uDrop;      // droplet centre (viewport px) and radius
uniform float uSoft;     // half-width of the edge, px: wide in the scene's fog
uniform float uDim;      // 1 = still under the scene's vignette
uniform float uCard;     // 1 = the picture is a work card at rest
uniform vec3 uCardRest;  // grayscale, contrast, opacity of that rest look
uniform vec3 uCardBg;    // the card's own backdrop, sRGB
uniform vec3 uInk, uMid, uSilver, uBg, uBg2, uWarm, uCool;
uniform vec3 uAccent;    // the ball's own colour (--hero-accent)
uniform vec3 uPanel;     // the open frame's fill: the statement card, sRGB

varying vec2 vUv;

${b}

float roundedBox(vec2 q, vec2 b, float r) {
  vec2 d = abs(q) - b + vec2(r);
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}

// A chrome droplet, lit by the studio, seen head on. Beyond its radius the
// normal flattens out, so as the shape blooms into the frame the surface
// becomes a still slab of the same metal for the picture to rise through.
vec3 chrome(vec2 dq, float r) {
  float rr = length(dq) / r;
  float z = sqrt(max(0.0, 1.0 - rr * rr));
  vec3 n = normalize(mix(vec3(dq / r, z), vec3(0.0, 0.0, 1.0), smoothstep(0.82, 1.0, rr)));
  vec3 rd = vec3(0.0, 0.0, -1.0);
  vec3 v = -rd;
  vec3 refl = reflect(rd, n);
  vec3 L = normalize(KEY);
  float ndl = max(dot(n, L), 0.0);
  float fres = pow(1.0 - max(dot(n, v), 0.0), 5.0);
  // Glossy lacquer in the accent colour, matching the hero's stray droplet.
  // Lifted a little so the lit side reads as the brand colour itself.
  vec3 albedo = uAccent * 1.2;
  // The underside picks up the bright floor it floats over.
  float bounce = smoothstep(0.2, -1.0, n.y);
  vec3 diffuse = albedo * ((0.22 + 0.62 * ndl) + bounce * 0.3 * uBg);
  vec3 spec = env(refl) * mix(0.05, 1.0, fres) * 0.45;
  vec3 h = normalize(L + v);
  spec += pow(max(dot(n, h), 0.0), 160.0) * 0.7;
  return finish(diffuse + spec);
}

// The work card's rest treatment, as the stylesheet applies it: grayscale,
// contrast, then the picture at partial opacity over the card's backdrop.
vec3 cardRest(vec3 c) {
  float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(c, vec3(luma), uCardRest.x);
  c = (c - 0.5) * uCardRest.y + 0.5;
  return mix(uCardBg, clamp(c, 0.0, 1.0), uCardRest.z);
}

void main() {
  vec2 size = mix(uStart.zw, uEnd.zw, uProgress);
  vec2 centre = mix(uStart.xy + uStart.zw * 0.5, uEnd.xy + uEnd.zw * 0.5, uProgress);
  vec2 q = (vUv - 0.5) * size;                       // local px, y up
  vec2 dc = vec2(uDrop.x - centre.x, centre.y - uDrop.y);
  float r = max(uDrop.z, 1.0);
  // Squash: shorter and wider, the same area, about its own centre.
  vec2 squash = vec2(sqrt(uSquash), 1.0 / uSquash);
  vec2 dq = (q - dc) * squash;

  // Shape: a rounded box that starts as the droplet itself — half-size r,
  // corner radius r, centred on it — and inflates into the frame: ball, then
  // pill, then the frame. Its centre slides to the frame's as it grows.
  vec2 bc = dc * (1.0 - uShape);
  vec2 bh = mix(vec2(r), size * 0.5, uShape);
  float br = mix(r, uRadius, uShape);
  vec2 qq = (q - bc) * mix(squash, vec2(1.0), uShape);
  float sd = roundedBox(qq, bh, br);
  float alpha = 1.0 - smoothstep(-uSoft, uSoft, sd);

  // Surface: chrome, then the picture (object-fit: cover).
  float aspect = size.x / size.y;
  vec2 s = aspect > uTexAspect ? vec2(1.0, uTexAspect / aspect) : vec2(aspect / uTexAspect, 1.0);
  vec2 tuv = (vUv - 0.5) * s + 0.5;
  vec3 col = chrome(dq, r) * mix(1.0, 0.93, uDim);
  if (uMix > 0.001) {
    // The lead card shows its own picture; the open frame is the flat card.
    vec3 pic = uCard > 0.5 ? cardRest(texture2D(uMap, tuv).rgb) : uPanel;
    col = mix(col, pic, uMix);
  }

  // Soft shadow on the page under the floating droplet.
  vec2 sq = (dq + vec2(0.0, r * 0.6)) / vec2(r * 1.3, r * 0.5);
  float shadow = (1.0 - smoothstep(0.3, 1.6, length(sq))) * 0.26 * uFloat * (1.0 - uShape);

  float a = (alpha + shadow * (1.0 - alpha)) * uOpacity;
  gl_FragColor = vec4(col * alpha * uOpacity, a);
}
`,we=(e,t,n)=>Math.min(n,Math.max(t,e)),R=(e,t,n)=>e+(t-e)*n,z=(e,t,n)=>{let r=we((n-e)/(t-e),0,1);return r*r*(3-2*r)},Te=(e,t,n,r)=>e+(t-e)*(1-Math.exp(-n*r));function B(e,t,n){let r=0,i=0,a=e;for(;a&&a!==t;)r+=a.offsetLeft,i+=a.offsetTop,a=a.offsetParent;n.set(r,i,e.offsetWidth,e.offsetHeight)}function V(e){let t=document.createElement(`span`),n=document.createElement(`canvas`);n.width=n.height=1;let r=n.getContext(`2d`,{willReadFrequently:!0});return(n,i,a=!0)=>{try{if(!r)throw Error(`no 2d context`);t.style.color=n,e.appendChild(t);let i=getComputedStyle(t).color;t.remove(),r.fillStyle=i,r.fillRect(0,0,1,1);let[o,s,c]=r.getImageData(0,0,1,1).data,l=new p(o/255,s/255,c/255);return a?l.convertSRGBToLinear():l}catch{t.remove();let e=new p(i);return a?e.convertSRGBToLinear():e}}}function Ee(e){return{accent:e(`var(--hero-accent, #7c3aed)`,`#7c3aed`),ink:e(`var(--hero-ink, var(--color-foreground))`,`#0c1016`),mid:e(`var(--hero-mid, var(--gray-500))`,`#7a7f86`),silver:e(`var(--hero-chrome, var(--gray-200))`,`#e2e5e8`),bg:e(`var(--color-background-secondary)`,`#e6ebef`),bg2:e(`var(--color-background-tertiary)`,`#d9dfe4`),warm:e(`var(--hero-warm, #ffffff)`,`#ffffff`),cool:e(`var(--hero-cool, #f4f7fa)`,`#f4f7fa`)}}function H(e){let{canvas:a,root:v,stage:y,runway:b,thumb:x,full:S,copy:C,heroPanel:w,heroFloor:ee,heroBaseline:te,heroHead:ne,reelHead:T,paletteScope:E,overlay:D,workHead:O,leadCard:k,radius:ie=16}=e,A=new h({canvas:a,alpha:!0,antialias:!0,premultipliedAlpha:!0,powerPreference:`high-performance`});A.setClearColor(0,0),A.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5)),A.autoClear=!0;let ae=new n,j=new s(0,1,0,-1,-10,10);j.position.set(0,0,1),j.lookAt(new g(0,0,0));let M=new re,N={uInk:{value:new p},uMid:{value:new p},uSilver:{value:new p},uAccent:{value:new p},uPanel:{value:new p},uBg:{value:new p},uBg2:{value:new p},uWarm:{value:new p},uCool:{value:new p}},H=V(E??document.body),De=()=>{let e=Ee(H);M.setPalette(e),N.uInk.value.copy(e.ink),N.uMid.value.copy(e.mid),N.uSilver.value.copy(e.silver),N.uAccent.value.copy(e.accent),N.uPanel.value.copy(H(`var(--reel-card-bg, #0c1016)`,`#0c1016`,!1)),N.uBg.value.copy(e.bg),N.uBg2.value.copy(e.bg2),N.uWarm.value.copy(e.warm),N.uCool.value.copy(e.cool)};De();let Oe={...N,uMap:{value:M.target.texture},uTexAspect:{value:16/9},uStart:{value:new t},uEnd:{value:new t},uProgress:{value:0},uVelocity:{value:0},uBend:{value:26},uRadius:{value:ie},uShape:{value:0},uMix:{value:0},uFloat:{value:0},uOpacity:{value:0},uSquash:{value:1},uDrop:{value:new g},uSoft:{value:.75},uDim:{value:0},uCard:{value:0},uCardRest:{value:new g(1,1,1)},uCardBg:{value:new p(.9,.9,.9)}},ke=new m({uniforms:Oe,vertexShader:I,fragmentShader:L,transparent:!0,premultipliedAlpha:!0,depthTest:!1,depthWrite:!1}),Ae=new l(new o(1,1,48,48),ke);Ae.frustumCulled=!1,ae.add(Ae);let je=null,Me=16/9,U=k?.querySelector(`.card__img--rest`)??null;(async()=>{if(!k||!U)return;try{await U.decode()}catch{return}if(!U.naturalWidth)return;let e;try{e=await createImageBitmap(U,{imageOrientation:`flipY`,premultiplyAlpha:`none`,colorSpaceConversion:`none`})}catch{return}let t=new _(e);t.colorSpace=``,t.flipY=!1,t.needsUpdate=!0,je=t,Me=U.naturalWidth/U.naturalHeight;let n=getComputedStyle(U),r=(e,t)=>{let r=n.filter.match(RegExp(e+`\\(([\\d.]+)\\)`));return r?parseFloat(r[1]):t};Oe.uCardRest.value.set(r(`grayscale`,1),r(`contrast`,1),parseFloat(n.opacity)||1),Oe.uCardBg.value.copy(H(getComputedStyle(k).backgroundColor,`#e6ebef`,!1))})();let Ne=ne?oe(ne):null,Pe=T?oe(T):null,Fe=O?oe(O,{mask:O.querySelector(`.sh__mask`)}):null,W={x:0,y:0,r:0,impact:0,sag:0,push:0},Ie={x:0,y:0,r:0,impact:0,sag:0,push:0},Le={x:0,y:0,r:0,impact:0,sag:0,push:0},Re=0,ze=0,Be=1,Ve=0,He=0,Ue=0,We=new t,G=new t,Ge=new t,Ke=new t,qe=new t,Je=()=>{Re=window.innerWidth,ze=window.innerHeight,A.setSize(Re,ze,!1),j.left=0,j.right=Re,j.top=0,j.bottom=-ze,j.updateProjectionMatrix(),B(x,y,We),B(S,y,G),Be=Math.max(1,b.offsetHeight-y.offsetHeight),Ue=C?C.offsetTop+C.offsetHeight:0,Ve=parseFloat(getComputedStyle(document.documentElement).getPropertyValue(`--sw-nav-h`))||0,He=O?.37*(parseFloat(getComputedStyle(O).fontSize)||0):0;let e=Math.min(window.devicePixelRatio||1,F)*P,t=Math.min(1600,Math.round(G.z*e)),n=Math.round(t*(G.w/Math.max(1,G.z)));if(M.setSize(t,n),D){let e=y.getBoundingClientRect().left+G.x;D.style.left=`${e}px`,D.style.top=`${G.y}px`,D.style.width=`${G.z}px`,D.style.height=`${G.w}px`}},K=0,Ye=!1,Xe=!1,Ze=!1,q=0,Qe=0,$e=NaN,et=0,J={x:NaN,y:0,r:20,landR:30,floor:0,panelBottom:0},tt={x:0,y:0,r:0,squash:1,impact:0,t:0,yMax:0},Y=new i,X=0,nt=1,rt=!1,it=!1,at=!1,ot=!1,st=!1,ct=-1,lt=-1,ut=1/0,dt=NaN,ft=e.velocity??(()=>{let e=b.getBoundingClientRect().top,t=Number.isNaN($e)?0:$e-e;return $e=e,we(t/42,-1,1)}),pt=e=>{e!==it&&k&&(it=e,k.classList.toggle(`is-in`,e))},mt=e=>{e!==at&&(at=e,e?v.dataset.reelOpen=``:delete v.dataset.reelOpen)},ht=e=>{e!==ot&&(ot=e,e?v.dataset.reelClear=``:delete v.dataset.reelClear)},gt=e=>{if(K=0,!Ye)return;let t=Math.min(.05,(e-(et||e))/1e3);et=e,t>.003&&(ut=Math.min(ut,t*1e3));let n=y.getBoundingClientRect(),i=b.getBoundingClientRect();Ge.set(n.left+We.x,n.top+We.y,We.z,We.w),Ke.set(n.left+G.x,n.top+G.y,G.z,G.w);let a=window.scrollY,o=Number.isNaN(dt)||Math.abs(a-dt)>=.5;dt=a;let s=ze||1,l=a/s,p=i.top+a,m=p+Be*ge,h=we(-i.top,0,Be);C&&(C.style.transform=`translate3d(0, ${-Math.min(h,Ue).toFixed(1)}px, 0)`);let g=w?.getBoundingClientRect()??null,_=(g?g.bottom:-1e5)+a,x=window.__heroDroplet;l<.05&&x&&x.r>0&&e-x.at<400&&(J.x=x.x,J.y=x.y+a,J.r=Math.max(6,x.r)),Number.isNaN(J.x)&&(J.x=g?g.left+g.width*.42:Re*.4,J.y=g?g.top+a+g.height*.5:a+s*.5,J.r=g?g.height*.05:18),J.panelBottom=_,J.landR=g?g.height*u:30;let S=te?.getBoundingClientRect()??null,ne=S?null:ee?.getBoundingClientRect()??null;J.floor=S?S.top+a:ne?ne.top+a-4:_+.3*s;let T=r(J,a,s,tt),E=h/Be,D=we(E/se,0,1),re=z(me,he,E),ie=z(ce,le,E);Math.abs(ie-ct)>5e-4&&(ct=ie,v.style.setProperty(`--reel-read`,ie.toFixed(4)));let N=z(ue,de,E)*(1-z(fe,pe,E));Math.abs(N-lt)>5e-4&&(lt=N,v.style.setProperty(`--reel-foot`,N.toFixed(4)));let oe=a>=p&&a<m;if(!Xe){q=D,Oe.uVelocity.value=0,$e=NaN,pt(!!k&&a>=m),mt(!1);return}q=Te(q,D,9,t),Math.abs(q-D)<.001&&(q=D);let P=T.x,F=T.y-a,I=T.r,L=1,B=0,V=0,Ee=1,H=!1,De=0,ke=0,Ae=0,U=0,Je=0,it=!1,at=0,ot=0,ht=!1,Z=`ball`,_t=!0,vt=Ge.x+Ge.z/2,yt=Ge.y+Ge.w/2,bt=Ge.w*ye,xt=Ke.x+Ke.z/2,St=Ke.y+Ke.w/2,Q=Ke.w*be;if(a<p){pt(!1),it=!0,L=T.squash,B=d(T.yMax,_),Ee=f(T.yMax,T.r,_),V=Ee;let e=c*s,t=p-e>40?we((a-e)/(p-e),0,1):+(a>=p),n=z(0,1,t);if(Qe=n,H=B>0,De=T.impact,ke=+(T.t>=.62)*z(6,0,J.floor-(T.y+T.r*T.squash))*(1-n)*(1-n),t>0){it=!1,Je=1;let e=z(.15,1,n)**.65,t=n*(1-n),r=a/110;P=R(T.x,vt,n)+Math.sin(r)*14*t,F=R(T.y,yt+a,e)-a+Math.sin(r*1.6)*10*t,I=R(T.r,bt,n)}_t=B>0&&F-I*2<s+40&&F+I*2>-40}else if(oe){pt(!1),Qe=1,B=1,Z=`frame`;let e=z(.62,me,E);P=R(vt,xt,e),F=R(yt,St,e),I=R(bt,Q,e),at=z(0,.3,q)*(1-re),ot=z(.08,.5,q)*(1-re),V=1-at}else if(k){Qe=1;let e=k.getBoundingClientRect();qe.set(e.left,e.top,e.width,e.height);let t=e.left+e.width/2,n=e.top+a+e.height/2,r=Math.min(n-_e*s,e.top+a-Ve-ve),i=r-m>40?we((a-m)/(r-m),0,1):1,o=O?.getBoundingClientRect()??null,c=o?o.top+a+He:e.top+a-120,l=o?o.bottom+a:c+80,u=o?o.left+o.width/2:t,d=m+G.y+G.w/2,f=e.height*xe,p=R(u,t,.3),h=Math.exp(-(((i-Se)/.04)**2));if(B=1,V=1,i<Se){let e=i/Se;I=Q,P=R(xt,u,e),L=1-.28*h,F=R(d+Q,c,e*e)-a-I*L}else if(i<Ce){let e=z(0,1,(i-Se)/.12);I=Q,P=u,L=1-.28*h,F=R(c-Q*L,l+Q,e)-a}else if(i<.85){let e=z(0,1,(i-Ce)/.22999999999999998);I=R(Q,f,e),P=R(u,p,e),F=R(l+Q,n,e)-a}else{let e=(i-.85)/.15;Z=`card`,ht=!0,I=f,P=p,F=n-a,at=z(0,.35,e),ot=je?z(0,.25,e):0,B=1-z(.88,.93,i),V=1-at}Ae=z(.46,.54,i)*(1-z(Ce,.78,i)),U=h,pt(i>=.88),_t=B>0&&F-I*2<s+40&&F+I*2>-40}else Qe=1,B=1,V=1,P=xt,F=St,I=Q,_t=F+I*2>-40&&F-I*2<s+40;if(!rt||it?(Y.set(P,F),X=I,nt=L,rt=!0):(Y.x=Te(Y.x,P,9,t),Y.y=Te(Y.y,F,9,t),X=Te(X,I,9,t),nt=Te(nt,L,14,t)),Ne&&(W.x=Y.x,W.y=Y.y+a,W.r=X,W.impact=De,W.sag=ke,W.push=.45*ke,(H||Ne.moving)&&Ne.update(t,H?W:null)),Pe){Ie.x=Y.x,Ie.y=Y.y+a,Ie.r=X,Ie.push=Je;let e=Je>.001;(e||Pe.moving)&&Pe.update(t,e?Ie:null)}if(Fe){Le.x=Y.x,Le.y=Y.y+a,Le.r=X,Le.impact=U,Le.sag=0,Le.push=Ae;let e=Ae>.001||U>.001;(e||Fe.moving)&&Fe.update(t,e?Le:null)}if(!_t){Ze||=(A.clear(),!0),mt(!1),K=requestAnimationFrame(gt);return}Ze=!1;let $=Oe;if(Z===`frame`)$.uStart.value.copy(Ge),$.uEnd.value.copy(Ke),$.uProgress.value=q,$.uBend.value=26;else if(Z===`card`)$.uStart.value.copy(qe),$.uEnd.value.copy(qe),$.uProgress.value=0,$.uBend.value=0;else{let e=X*5.4;$.uStart.value.set(Y.x-e/2,Y.y-e/2+X*.5,e,e),$.uEnd.value.copy($.uStart.value),$.uProgress.value=0,$.uBend.value=10}$.uShape.value=at,$.uMix.value=ot,$.uFloat.value=V,$.uOpacity.value=B,$.uSquash.value=nt,$.uDrop.value.set(Y.x,Y.y,X),$.uSoft.value=R(2,.75,Ee),$.uDim.value=1-Ee,$.uCard.value=+!!ht,ht&&je?($.uMap.value=je,$.uTexAspect.value=Me):($.uMap.value=M.target.texture,$.uTexAspect.value=M.target.width/Math.max(1,M.target.height));let Ct=o?ft():0;$.uVelocity.value=Te($.uVelocity.value,Ct,12,t),Z===`frame`&&ot>.001?(st=!o&&q>=1&&re===0,mt(q>.9&&re<.02)):(st=!1,mt(!1)),st||A.render(ae,j),K=requestAnimationFrame(gt)},Z=()=>{Ye&&!K&&(et=0,K=requestAnimationFrame(gt))},_t=new Map,vt=new IntersectionObserver(e=>{for(let t of e)_t.set(t.target,t.isIntersecting);Xe=Array.from(_t.values()).some(Boolean),Z()},{rootMargin:`150% 0px`}),yt=()=>{document.visibilityState===`hidden`||document.documentElement.dataset.menuOpen===`true`?(K&&cancelAnimationFrame(K),K=0,M.pause()):(et=0,Z())},bt=e=>{e.clientX,e.clientY,performance.now()},xt=e=>{e.clientX,e.clientY},St=()=>{Je(),Z()},Q=new ResizeObserver(St),$=document.documentElement.classList.contains(`dark`),Ct=new MutationObserver(()=>{let e=document.documentElement.classList.contains(`dark`);e!==$&&($=e,De(),Z())});return Je(),{get progress(){return q},get travel(){return Qe},start(){Ye||(Ye=!0,window.__heroDropletArc=J,vt.observe(b),k&&vt.observe(k),Q.observe(y),window.addEventListener(`resize`,St),window.addEventListener(`pointermove`,bt,{passive:!0}),window.addEventListener(`pointerdown`,xt,{passive:!0}),document.addEventListener(`visibilitychange`,yt),document.addEventListener(`sw:menu`,yt),Ct.observe(document.documentElement,{attributes:!0,attributeFilter:[`class`]}),Z())},stop(){Ye=!1,K&&cancelAnimationFrame(K),K=0,vt.disconnect(),Q.disconnect(),Ct.disconnect(),window.removeEventListener(`resize`,St),window.removeEventListener(`pointermove`,bt),window.removeEventListener(`pointerdown`,xt),document.removeEventListener(`visibilitychange`,yt),document.removeEventListener(`sw:menu`,yt),window.__heroDropletArc===J&&delete window.__heroDropletArc,mt(!1),ht(!1)},destroy(){this.stop(),C&&C.style.removeProperty(`transform`),Ae.geometry.dispose(),ke.dispose(),M.dispose(),Ne?.destroy(),Pe?.destroy(),Fe?.destroy(),je?.dispose(),A.dispose()}}}export{H as createReelMorph};