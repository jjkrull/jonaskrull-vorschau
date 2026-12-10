import{B as e,E as t,F as n,G as r,J as i,K as a,P as o,S as s,W as c,l,p as u,q as d,y as f}from"./three.module.Cvl3rfFt.js";import{effScroll as p,setEffFloatEnd as m,tune as h}from"./tune.Dbrgpm8O.js";import{a as g,i as _,n as v,o as y,s as ee}from"./handoff.Cf8LS3uJ.js";var b=-.9,x=1.9,S=`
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
`,C=`
out vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`,w=`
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

#define FLOOR_Y ${b.toFixed(1)}
#define FOCAL 1.9

${S}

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
`,T=(e,t,n)=>e+(t-e)*n,E=(e,t,n)=>Math.min(n,Math.max(t,e)),te=(e,t,n)=>{let r=E((n-e)/(t-e),0,1);return r*r*(3-2*r)},ne=(e,t,n,r)=>e+(t-e)*(1-Math.exp(-n*r)),re=[{scale:1,steps:48,shadow:6,floorShadow:4,ao:3},{scale:.8,steps:40,shadow:5,floorShadow:3,ao:2},{scale:.62,steps:32,shadow:4,floorShadow:3,ao:2},{scale:.48,steps:26,shadow:3,floorShadow:2,ao:2}],D=1e3/60,ie=14,O=.08,ae=.01,k=1e3,oe=class{target;tier=1;appliedTier=-1;baseW=2;baseH=2;windowStart=0;windowFrames=0;windowMisses=0;goodWindows=0;goodNeeded=3;settleUntil=0;lastRender=0;scene=new o;camera=new s(-1,1,1,-1,0,1);material;blobs=Array.from({length:7},()=>new a(0,0,0,.3));tints=new Float32Array(7);kick=Array.from({length:7},()=>new r);cam={uRo:{value:new r},uFw:{value:new r},uRt:{value:new r},uUp:{value:new r}};colors={uInk:{value:new l},uMid:{value:new l},uSilver:{value:new l},uBg:{value:new l},uBg2:{value:new l},uWarm:{value:new l},uCool:{value:new l}};mouse=new c;mouseTarget=new c;pointerActive=!1;pointerLast=-1/0;_clarity=.15;time=0;up=new r(0,1,0);tmp=new r;constructor(){this.target=new d(2,2,{depthBuffer:!1,stencilBuffer:!1}),this.material=new n({glslVersion:u,vertexShader:C,fragmentShader:w,uniforms:{...this.cam,...this.colors,uSteps:{value:48},uBlobCount:{value:7},uShadowBlobs:{value:4},uShadowSteps:{value:6},uFloorShadowSteps:{value:4},uAoSteps:{value:3},uRes:{value:new c(2,2)},uBlobs:{value:this.blobs},uBlobTint:{value:this.tints},uK:{value:.5}},depthTest:!1,depthWrite:!1});let e=new f(new t(2,2),this.material);e.frustumCulled=!1,this.scene.add(e)}setPalette(e){this.colors.uInk.value.copy(e.ink),this.colors.uMid.value.copy(e.mid),this.colors.uSilver.value.copy(e.silver),this.colors.uBg.value.copy(e.bg),this.colors.uBg2.value.copy(e.bg2),this.colors.uWarm.value.copy(e.warm),this.colors.uCool.value.copy(e.cool)}setSize(e,t){let n=Math.max(2,Math.round(e)),r=Math.max(2,Math.round(t));(n!==this.baseW||r!==this.baseH||this.appliedTier!==this.tier)&&(this.baseW=n,this.baseH=r,this.applyTier())}get quality(){return this.tier}applyTier(){let e=re[this.tier];this.appliedTier=this.tier;let t=Math.max(2,Math.round(this.baseW*e.scale)),n=Math.max(2,Math.round(this.baseH*e.scale));(t!==this.target.width||n!==this.target.height)&&(this.target.setSize(t,n),this.material.uniforms.uRes.value.set(t,n));let r=this.material.uniforms;r.uSteps.value=e.steps,r.uShadowSteps.value=e.shadow,r.uFloorShadowSteps.value=e.floorShadow,r.uAoSteps.value=e.ao}resetWindow(e){this.windowStart=e,this.windowFrames=0,this.windowMisses=0}setTier(e,t){e=Math.max(0,Math.min(re.length-1,e)),e!==this.tier&&(this.tier=e,this.applyTier(),this.resetWindow(t),this.settleUntil=t+k)}govern(e,t=D){let n=this.lastRender?e-this.lastRender:t;if(this.lastRender=e,e<this.settleUntil){this.resetWindow(e);return}if(this.windowFrames++,n>t+ie&&this.windowMisses++,e-this.windowStart<k||this.windowFrames<10)return;let r=this.windowMisses/this.windowFrames;r>O?(this.goodWindows=0,this.setTier(this.tier+1,e)):r<ae&&this.tier>0?(this.goodWindows++,this.goodWindows>=this.goodNeeded&&(this.goodWindows=0,this.goodNeeded=Math.min(this.goodNeeded*2,48),this.setTier(this.tier-1,e))):this.goodWindows=0,this.resetWindow(e)}pause(){this.lastRender=0,this.settleUntil=performance.now()+k*.5}get clarity(){return this._clarity}project(e,t){let n=this.blobs[e],r=this.cam,i=this.tmp.set(n.x,n.y,n.z).sub(r.uRo.value),a=i.dot(r.uFw.value);if(a<=.1)return t.visible=!1,t;let o=this.material.uniforms.uRes.value,s=i.dot(r.uRt.value)/a*x,c=i.dot(r.uUp.value)/a*x;return t.x=.5+s*(o.y/Math.max(1,o.x)),t.y=.5+c,t.r=n.w/a*x,t.visible=!0,t}setPointer(e,t,n,r){this.pointerActive=n,n&&(this.mouseTarget.set(E(e,-1.2,1.2),E(t,-1.2,1.2)),this.pointerLast=r)}burst(){for(let e=0;e<7;e++){let t=this.blobs[e],n=this.tmp.set(t.x,t.y+.3,t.z),r=n.length()||1;n.divideScalar(r);let i=2.4+1.2*(1-E(r/1.6,0,1));this.kick[e].addScaledVector(n,i).y+=.8}this._clarity=Math.min(this._clarity,.05)}update(e,t){this.time+=e;let n=this.time,r=!this.pointerActive||t-this.pointerLast>2500,i;if(r)this.mouseTarget.set(Math.sin(n*.21)*.45,Math.cos(n*.17)*.25),i=.04+.18*(.5+.5*Math.sin(n*.28));else{let e=this.mouseTarget;i=1-te(.1,.8,Math.hypot(e.x,e.y+.05))}this.mouse.lerp(this.mouseTarget,1-Math.exp(-(r?1.2:5)*e)),this._clarity=ne(this._clarity,i,r?1.4:3.2,e);let a=this.material.uniforms.uRes.value,o=a.x/Math.max(1,a.y),s=Math.max(5.2,5.9/o),c=this.mouse.x*.14+.3,l=this.mouse.y*.08+.2,u=this.tmp.set(0,-.2,0),d=this.cam;d.uRo.value.set(Math.sin(c)*Math.cos(l),Math.sin(l),Math.cos(c)*Math.cos(l)).multiplyScalar(s).add(u),d.uFw.value.subVectors(u,d.uRo.value).normalize(),d.uRt.value.crossVectors(this.up,d.uFw.value).normalize(),d.uUp.value.crossVectors(d.uFw.value,d.uRt.value);let f=o>1.2?-.75:0,p=this.mouse.x*1.4+f,m=this.mouse.y*.8,h=this._clarity,g=h*h*(3-2*h),_=n*.09+.4,v=Math.cos(_),y=Math.sin(_);this.material.uniforms.uK.value=T(.14,.75,g);let ee=Math.exp(-2.6*e);for(let e=0;e<7;e++){let t,r,i;if(e<4){let a=n*.16+e*Math.PI/2;t=Math.cos(a)*1.25+Math.sin(n*.5+e*1.7)*.12,r=.05+Math.sin(n*.45+e*2.3)*.22+e%2*.25,i=Math.sin(a)*.7+Math.cos(n*.4+e*3.1)*.1;let o=.12;t+=(p-t)*o,r+=(m-r)*o,i+=(.3-i)*o}else{let a=n*(.3+.07*e)+e*2.1;t=Math.cos(a)*1.9+f*.6,r=-.1+Math.sin(a*1.6+e)*.45,i=Math.sin(a)*1.1}let a=-1.05+2.1*e/6,o=.16*Math.sin(e*2.4),s=-.45+.03*Math.sin(e*1.3),c=e<4?.27+.03*Math.sin(e*2+n*.55):.1,l=this.kick[e];l.multiplyScalar(ee),this.blobs[e].set(T(t,a*v-o*y+f*1.4,g)+l.x*.35,Math.max(-.65,T(r,s,g)+l.y*.35),T(i,-a*y+o*v,g)+l.z*.35,T(c,.4,g));let u=(e*.37+.11)%1;this.tints[e]=T(u,.12,g*.85)}}render(e){e.setRenderTarget(this.target),e.render(this.scene,this.camera),e.setRenderTarget(null)}dispose(){this.target.dispose(),this.material.dispose()}},se=`sw-type-field`,A=260,ce=20,j=Math.PI/180;function M(){if(document.getElementById(se))return;let e=document.createElement(`style`);e.id=se,e.textContent=`.tf__w{display:inline-block;white-space:nowrap}.tf__g{display:inline-block}`,document.head.appendChild(e)}function N(e){let t=[],n=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),r=[];for(let e=n.nextNode();e;e=n.nextNode())e.data.trim()&&r.push(e);for(let e of r){let n=document.createDocumentFragment(),r=e.data.split(/(\s+)/);for(let e of r){if(!e)continue;if(/^\s+$/.test(e)){n.appendChild(document.createTextNode(` `));continue}let r=document.createElement(`span`);r.className=`tf__w`;for(let n of Array.from(e)){let e=document.createElement(`span`);e.className=`tf__g`,e.textContent=n,r.appendChild(e),t.push(e)}n.appendChild(r)}e.replaceWith(n)}return t}function le(e,t={}){M();let n=t.labelled??e,r=(e.textContent??``).replace(/\s+/g,` `).trim();r&&!n.getAttribute(`aria-label`)&&n.setAttribute(`aria-label`,r);for(let t of Array.from(e.children))t.setAttribute(`aria-hidden`,`true`);let i=N(e),a=i.length,o=new Float32Array(a),s=new Float32Array(a),c=new Float32Array(a),l=new Float32Array(a),u=0,d=0,f=new Float32Array(a),p=new Float32Array(a),m=new Float32Array(a),h=new Float32Array(a),g=new Float32Array(a),_=new Float32Array(a),v=new Float32Array(a),y=new Float32Array(a),ee=new Float32Array(a),b=new Uint8Array(a),x=!1,S=!1,C=!1,w=e=>{let t=0,n=0,r=e;for(;r;)t+=r.offsetLeft,n+=r.offsetTop,r=r.offsetParent;return{x:t,y:n}},T=()=>{let t=w(e);for(let e=0;e<a;e++){let n=w(i[e]),r=i[e].offsetWidth;o[e]=n.x-t.x+r/2,s[e]=n.y-t.y+i[e].offsetHeight/2,c[e]=r/2,l[e]=i[e].offsetHeight||1}S=a>0},E=new ResizeObserver(()=>{S=!1});E.observe(e),document.fonts?.ready.then(()=>{S=!1});let te=()=>{let e=t.mask;if(C||!e)return;let n=i[0];if(!n)return;let r=n.getBoundingClientRect(),a=d+s[0]-n.offsetHeight/2-window.scrollY;Math.abs(r.top-a)>1||(e.style.overflow=`visible`,C=!0)};return{update:(t,n)=>{if(a===0)return;S||T();let r=Math.min(t,1/30),C=e.getBoundingClientRect();if(u=C.left,d=C.top+window.scrollY,v.fill(0),y.fill(0),ee.fill(0),n){let{x:e,y:t,r,impact:i,sag:f,push:p}=n,m=i>.001||f>.001,h=Math.max(2.2*r,40);for(let n=0;n<a;n++){let a=u+o[n]-e,g=d+s[n]-t;if(m){let e=a/h,t=g/(l[n]*.6),r=Math.exp(-e*e)*Math.exp(-t*t),o=e*r*2.4;y[n]+=(i*12+f*5)*r,v[n]+=(i*10+f*3)*o,ee[n]+=(i*8+f*2)*o}if(p>.001){let e=r+c[n]*1.1+4,t=Math.hypot(a,g),i=e-t;if(i>0){let r=t>.001?a/t:a>=0?1:-1,o=t>.001?g/t:0;o<0&&(o*=.5);let s=Math.min(1,i/e);v[n]+=r*i*p,y[n]+=o*i*p,ee[n]+=(a>=0?1:-1)*p*s*22}}}(p>.001||i>.05)&&te()}let w=!1;for(let e=0;e<a;e++)h[e]+=(A*(v[e]-f[e])-ce*h[e])*r,g[e]+=(A*(y[e]-p[e])-ce*g[e])*r,_[e]+=(A*(ee[e]-m[e])-ce*_[e])*r,f[e]+=h[e]*r,p[e]+=g[e]*r,m[e]+=_[e]*r,Math.abs(f[e])+Math.abs(p[e])+Math.abs(m[e])<.05&&Math.abs(h[e])+Math.abs(g[e])+Math.abs(_[e])<.5&&v[e]===0&&y[e]===0&&ee[e]===0?b[e]&&(f[e]=p[e]=m[e]=h[e]=g[e]=_[e]=0,i[e].style.transform=``,b[e]=0):(w=!0,b[e]=1,i[e].style.transform=`translate3d(${f[e].toFixed(2)}px, ${p[e].toFixed(2)}px, 0) rotate(${(m[e]*j).toFixed(4)}rad)`);x=w},get moving(){return x},destroy(){E.disconnect();for(let e=0;e<a;e++)i[e].style.transform=``;C&&t.mask&&t.mask.style.removeProperty(`overflow`)}}}var ue=.22,de=.24,fe=.6,pe=.46,me=.54,he=.63,ge=.67,_e=.68,ve=.82,ye=.85,be=.62,xe=24,Se=.2,Ce=.11,we=.2,Te=.5,Ee=.62,De=.8,Oe=1.5,ke=`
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
`,Ae=`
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
uniform float uGlow;     // PROTOTYP: 1 = Lichtpunkt, 2 = Gobo-Spot statt Lack-Tropfen
uniform float uTime;
uniform float uSpotSize;  // PROTOTYP: Verfolger-Lichtfleck, Größe in Radien
uniform float uSpotSoft;  // PROTOTYP: 0 hart … 1 weich

varying vec2 vUv;

${S}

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

// PROTOTYP: ein Lichtpunkt — heißer weißer Kern, Bernstein nach außen.
vec3 lightPoint(vec2 dq, float r) {
  float rr = length(dq) / r;
  float core = 1.0 - smoothstep(0.0, 0.55, rr);
  vec3 c = mix(uAccent * 1.15, vec3(1.0, 0.98, 0.92), core * core);
  return c * (1.0 - 0.15 * smoothstep(0.45, 1.0, rr));
}

// PROTOTYP: Gobo-Spot — ein Punktring, der sich dreht, wie ein Gobo auf dem Boden.
float goboDots(vec2 p, float rot) {
  float r = length(p);
  float a = atan(p.y, p.x) + rot;
  float seg = 6.2831853 / 8.0;
  float ca = mod(a, seg) - seg * 0.5;
  vec2 q = vec2(r * sin(ca), r * cos(ca) - 0.62);
  float ring = 1.0 - smoothstep(0.15, 0.22, length(q));
  return max(ring, 1.0 - smoothstep(0.17, 0.24, r));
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
  // PROTOTYP: der Lichtpunkt hat keine harte Kante
  float soft = mix(uSoft, max(uSoft, r * (uGlow > 2.5 ? 0.04 : uGlow > 1.5 ? 0.12 : 0.35)), min(uGlow, 1.0) * (1.0 - uShape));
  float alpha = 1.0 - smoothstep(-soft, soft * 0.6, sd);

  // Surface: chrome, then the picture (object-fit: cover).
  float aspect = size.x / size.y;
  vec2 s = aspect > uTexAspect ? vec2(1.0, uTexAspect / aspect) : vec2(aspect / uTexAspect, 1.0);
  vec2 tuv = (vUv - 0.5) * s + 0.5;
  vec3 col = (uGlow > 0.5 ? lightPoint(dq, r) : chrome(dq, r)) * mix(1.0, 0.93, uDim);
  if (uGlow > 2.5) {
    // Verfolger: Lichtfleck statt Scheibe — weißes Plateau, weich nach außen
    // auslaufend wie der Lightspot; wird erst beim Aufgehen zur festen Form.
    float dv = length(dq) / (r * uSpotSize);
    col = mix(vec3(0.74, 0.77, 1.0), vec3(0.98, 0.98, 1.0), 1.0 - smoothstep(0.15, 1.05, dv));
    float spot = (1.0 - smoothstep(mix(0.85, 0.2, uSpotSoft), mix(1.02, 1.3, uSpotSoft), dv)) * 0.92;
    alpha = mix(spot, alpha, smoothstep(0.0, 0.35, uShape));
  } else if (uGlow > 1.5) {
    // Gobo-Spot: nur das Muster leuchtet, dazwischen ein Hauch Licht
    float gm = goboDots(dq / r, uTime * 0.6);
    col = mix(uAccent * 1.3, vec3(0.95, 0.93, 1.0), 0.55 * gm);
    alpha *= mix(1.0, 0.1 + 0.9 * gm, 1.0 - uShape);
  }
  if (uMix > 0.001) {
    // The lead card shows its own picture; the open frame is the flat card.
    vec3 pic = uCard > 0.5 ? cardRest(texture2D(uMap, tuv).rgb) : uPanel;
    // PROTOTYP: das aufgegangene Licht bleibt als warmer Schein oben in der Karte
    if (uGlow > 0.5 && uCard < 0.5) { vec2 g = (vUv - vec2(0.5, 1.05)) * vec2(1.3, 2.0); pic += uAccent * 0.07 * exp(-dot(g, g) * 2.5) * uShape; }
    col = mix(col, pic, uMix);
  }

  // Soft shadow on the page under the floating droplet.
  vec2 sq = (dq + vec2(0.0, r * 0.6)) / vec2(r * 1.3, r * 0.5);
  float shadow = (1.0 - smoothstep(0.3, 1.6, length(sq))) * 0.26 * uFloat * (1.0 - uShape);

  shadow *= 1.0 - min(uGlow, 1.0); // PROTOTYP: Licht wirft keinen Schatten
  float a = (alpha + shadow * (1.0 - alpha)) * uOpacity;
  // PROTOTYP: Schein um den Lichtpunkt, nur solange er eine Kugel ist
  float dd = length(dq) / r;
  float halo = min(uGlow, 1.0) * (uGlow > 2.5 ? 0.0 : uGlow > 1.5 ? 0.45 : 1.0) * (1.0 - uShape) * (1.0 - alpha) * exp(-max(dd - 1.0, 0.0) * 2.2) * (1.0 - smoothstep(1.7, 2.3, dd));
  gl_FragColor = vec4(col * alpha * uOpacity + (uGlow > 2.5 ? vec3(0.8, 0.83, 1.0) : uAccent) * halo * 1.15 * uOpacity, a + halo * 0.25 * uOpacity);
}
`,je=(e,t,n)=>Math.min(n,Math.max(t,e)),P=(e,t,n)=>e+(t-e)*n,F=(e,t,n)=>{let r=je((n-e)/(t-e),0,1);return r*r*(3-2*r)},Me=(e,t,n,r)=>e+(t-e)*(1-Math.exp(-n*r));function I(e,t,n){let r=0,i=0,a=e;for(;a&&a!==t;)r+=a.offsetLeft,i+=a.offsetTop,a=a.offsetParent;n.set(r,i,e.offsetWidth,e.offsetHeight)}function L(e){let t=document.createElement(`span`),n=document.createElement(`canvas`);n.width=n.height=1;let r=n.getContext(`2d`,{willReadFrequently:!0});return(n,i,a=!0)=>{try{if(!r)throw Error(`no 2d context`);t.style.color=n,e.appendChild(t);let i=getComputedStyle(t).color;t.remove(),r.fillStyle=i,r.fillRect(0,0,1,1);let[o,s,c]=r.getImageData(0,0,1,1).data,u=new l(o/255,s/255,c/255);return a?u.convertSRGBToLinear():u}catch{t.remove();let e=new l(i);return a?e.convertSRGBToLinear():e}}}function R(e){return{accent:e(`var(--hero-accent, #7c3aed)`,`#7c3aed`),ink:e(`var(--hero-ink, var(--color-foreground))`,`#0c1016`),mid:e(`var(--hero-mid, var(--gray-500))`,`#7a7f86`),silver:e(`var(--hero-chrome, var(--gray-200))`,`#e2e5e8`),bg:e(`var(--color-background-secondary)`,`#e6ebef`),bg2:e(`var(--color-background-tertiary)`,`#d9dfe4`),warm:e(`var(--hero-warm, #ffffff)`,`#ffffff`),cool:e(`var(--hero-cool, #f4f7fa)`,`#f4f7fa`)}}function z(u){let{canvas:d,root:b,stage:x,runway:S,thumb:C,full:w,copy:T,heroPanel:E,heroFloor:te,heroBaseline:ne,heroHead:re,reelHead:D,paletteScope:ie,overlay:O,workHead:ae,leadCard:k,radius:se=16}=u,A=new i({canvas:d,alpha:!0,antialias:!0,premultipliedAlpha:!0,powerPreference:`high-performance`});A.setClearColor(0,0),A.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5)),A.autoClear=!0;let ce=new o,j=new s(0,1,0,-1,-10,10);j.position.set(0,0,1),j.lookAt(new r(0,0,0));let M=new oe,N={uInk:{value:new l},uMid:{value:new l},uSilver:{value:new l},uAccent:{value:new l},uPanel:{value:new l},uBg:{value:new l},uBg2:{value:new l},uWarm:{value:new l},uCool:{value:new l}},z=L(ie??document.body),B=()=>{let e=R(z);M.setPalette(e),N.uInk.value.copy(e.ink),N.uMid.value.copy(e.mid),N.uSilver.value.copy(e.silver),N.uAccent.value.copy(e.accent),N.uPanel.value.copy(z(`var(--reel-card-bg, #0c1016)`,`#0c1016`,!1)),N.uBg.value.copy(e.bg),N.uBg2.value.copy(e.bg2),N.uWarm.value.copy(e.warm),N.uCool.value.copy(e.cool)};B();let Ne={...N,uMap:{value:M.target.texture},uTexAspect:{value:16/9},uStart:{value:new a},uEnd:{value:new a},uProgress:{value:0},uVelocity:{value:0},uBend:{value:26},uRadius:{value:se},uShape:{value:0},uMix:{value:0},uFloat:{value:0},uOpacity:{value:0},uSquash:{value:1},uDrop:{value:new r},uSoft:{value:.75},uDim:{value:0},uCard:{value:0},uCardRest:{value:new r(1,1,1)},uCardBg:{value:new l(.9,.9,.9)},uGlow:{value:(e=>e.endsWith(`verfolger`)?3:e.startsWith(`strahlen-kongo`)?2:+!!e.startsWith(`strahlen`))(new URLSearchParams(location.search).get(`variant`)??``)},uTime:{value:0},uSpotSize:{value:1},uSpotSoft:{value:.6}},V=new n({uniforms:Ne,vertexShader:ke,fragmentShader:Ae,transparent:!0,premultipliedAlpha:!0,depthTest:!1,depthWrite:!1}),H=new f(new t(1,1,48,48),V);H.frustumCulled=!1,ce.add(H);let Pe=null,Fe=16/9,U=k?.querySelector(`.card__img--rest`)??null;(async()=>{if(!k||!U)return;try{await U.decode()}catch{return}if(!U.naturalWidth)return;let t;try{t=await createImageBitmap(U,{imageOrientation:`flipY`,premultiplyAlpha:`none`,colorSpaceConversion:`none`})}catch{return}let n=new e(t);n.colorSpace=``,n.flipY=!1,n.needsUpdate=!0,Pe=n,Fe=U.naturalWidth/U.naturalHeight;let r=getComputedStyle(U),i=(e,t)=>{let n=r.filter.match(RegExp(e+`\\(([\\d.]+)\\)`));return n?parseFloat(n[1]):t};Ne.uCardRest.value.set(i(`grayscale`,1),i(`contrast`,1),parseFloat(r.opacity)||1),Ne.uCardBg.value.copy(z(getComputedStyle(k).backgroundColor,`#e6ebef`,!1))})();let Ie=(new URLSearchParams(location.search).get(`variant`)??``).startsWith(`strahlen`),Le=re?le(re):null,Re=D?le(D):null,ze=ae?le(ae,{mask:ae.querySelector(`.sh__mask`)}):null,Be={x:0,y:0,r:0,impact:0,sag:0,push:0},Ve={x:0,y:0,r:0,impact:0,sag:0,push:0},He={x:0,y:0,r:0,impact:0,sag:0,push:0},Ue=0,We=0,Ge=1,Ke=0,qe=0,Je=0,Ye=new a,W=new a,Xe=new a,Ze=new a,Qe=new a,$e=()=>{Ue=window.innerWidth,We=window.innerHeight,A.setSize(Ue,We,!1),j.left=0,j.right=Ue,j.top=0,j.bottom=-We,j.updateProjectionMatrix(),I(C,x,Ye),I(w,x,W),Ge=Math.max(1,S.offsetHeight-x.offsetHeight),Je=T?T.offsetTop+T.offsetHeight:0,Ke=parseFloat(getComputedStyle(document.documentElement).getPropertyValue(`--sw-nav-h`))||0,qe=ae?.37*(parseFloat(getComputedStyle(ae).fontSize)||0):0;let e=Math.min(window.devicePixelRatio||1,Oe)*De,t=Math.min(1600,Math.round(W.z*e)),n=Math.round(t*(W.w/Math.max(1,W.z)));if(M.setSize(t,n),O){let e=x.getBoundingClientRect().left+W.x;O.style.left=`${e}px`,O.style.top=`${W.y}px`,O.style.width=`${W.z}px`,O.style.height=`${W.w}px`}},G=0,et=!1,tt=!1,nt=!1,K=0,rt=0,it=NaN,at=0,q={x:NaN,y:0,r:20,landR:30,floor:0,panelBottom:0},ot={x:0,y:0,r:0,squash:1,impact:0,t:0,yMax:0},J=new c,Y=0,st=1,ct=!1,lt=!1,ut=!1,dt=!1,ft=!1,pt=-1,mt=-1,ht=1/0,gt=NaN,_t=u.velocity??(()=>{let e=S.getBoundingClientRect().top,t=Number.isNaN(it)?0:it-e;return it=e,je(t/42,-1,1)}),vt=e=>{e!==lt&&k&&(lt=e,k.classList.toggle(`is-in`,e))},yt=e=>{e!==ut&&(ut=e,e?b.dataset.reelOpen=``:delete b.dataset.reelOpen)},bt=e=>{e!==dt&&(dt=e,e?b.dataset.reelClear=``:delete b.dataset.reelClear)},xt=e=>{if(window.__protoBall=null,G=0,!et)return;let t=Math.min(.05,(e-(at||e))/1e3);at=e,t>.003&&(ht=Math.min(ht,t*1e3));let n=x.getBoundingClientRect(),r=S.getBoundingClientRect();Xe.set(n.left+Ye.x,n.top+Ye.y,Ye.z,Ye.w),Ze.set(n.left+W.x,n.top+W.y,W.z,W.w);let i=window.scrollY;if(Ie){let e=r.top+i;m(e,e+Ge*ye)}let a=Ie?p(e):i,o=Number.isNaN(gt)||Math.abs(i-gt)>=.5||Math.abs(a-i)>=.5;gt=i;let s=We||1,c=a/s,l=r.top+i,u=l+Ge*ye,d=je(-r.top,0,Ge);T&&(T.style.transform=`translate3d(0, ${-Math.min(d,Je).toFixed(1)}px, 0)`);let f=E?.getBoundingClientRect()??null,C=(f?f.bottom:-1e5)+i,w=window.__heroDroplet;c<.05&&w&&w.r>0&&e-w.at<400&&(q.x=w.x,q.y=w.y+i,q.r=Math.max(6,w.r)),Number.isNaN(q.x)&&(q.x=f?f.left+f.width*.42:Ue*.4,q.y=f?f.top+i+f.height*.5:i+s*.5,q.r=f?f.height*.05:18),q.panelBottom=C,q.landR=f?f.height*v:30;let D=ne?.getBoundingClientRect()??null,ie=D?null:te?.getBoundingClientRect()??null;if(q.floor=D?D.top+i:ie?ie.top+i-4:C+.3*s,Ie&&D&&re){let e=re.getBoundingClientRect().left;q.landX=D.left-(D.left-e)*.28}let O=g(q,a,s,ot),oe=d/Ge,se=Ie?je(a-l,0,Ge)/Ge:oe,N=je(se/ue,0,1),le=F(_e,ve,se),De=F(de,fe,oe);Math.abs(De-pt)>5e-4&&(pt=De,b.style.setProperty(`--reel-read`,De.toFixed(4)));let Oe=F(pe,me,oe)*(1-F(he,ge,oe));Math.abs(Oe-mt)>5e-4&&(mt=Oe,b.style.setProperty(`--reel-foot`,Oe.toFixed(4)));let ke=Ie?a:i,Ae=ke>=l&&ke<u;if(!tt){K=N,Ne.uVelocity.value=0,it=NaN,vt(!!k&&i>=u),yt(!1);return}K=Me(K,N,9,t),Math.abs(K-N)<.001&&(K=N);let I=O.x,L=O.y-i,R=O.r,z=1,B=0,V=0,H=1,U=!1,$e=0,lt=0,ut=0,dt=0,bt=0,X=!1,Z=0,St=0,Ct=!1,wt=`ball`,Tt=!0,Et=Xe.x+Xe.z/2,Dt=Xe.y+Xe.w/2,Ot=Xe.w*Se,kt=Ze.x+Ze.z/2,At=Ze.y+Ze.w/2,Q=Ze.w*Ce;if(ke<l){vt(!1),X=!0,z=O.squash,B=y(O.yMax,C),H=ee(O.yMax,O.r,C),V=H;let e=_*s,t=l-e>40?je((a-e)/(l-e),0,1):+(a>=l),n=F(0,1,t);if(rt=n,U=B>0,$e=O.impact,lt=+(O.t>=.62)*F(6,0,q.floor-(O.y+O.r*O.squash))*(1-n)*(1-n),t>0){X=!1,bt=1;let e=F(.15,1,n)**.65,t=n*(1-n),r=a/110;I=P(O.x,Et,n)+Math.sin(r)*14*t,L=P(Ie?Math.max(O.y-i,110+O.r):O.y-i,Dt,e)+Math.sin(r*1.6)*10*t,R=P(O.r,Ot,n)}Tt=B>0&&L-R*2<s+40&&L+R*2>-40}else if(Ae){vt(!1),rt=1,B=1,wt=`frame`;let e=F(.62,_e,se);I=P(Et,kt,e),L=P(Dt,At,e),R=P(Ot,Q,e),Z=F(0,.3,K)*(1-le),St=F(.08,.5,K)*(1-le),V=1-Z}else if(k){rt=1;let e=k.getBoundingClientRect();Qe.set(e.left,e.top,e.width,e.height);let t=e.left+e.width/2,n=e.top+i+e.height/2,r=Math.min(n-be*s,e.top+i-Ke-xe),a=r-u>40?je((i-u)/(r-u),0,1):1,o=ae?.getBoundingClientRect()??null,c=o?o.top+i+qe:e.top+i-120,l=o?o.bottom+i:c+80,d=o?o.left+o.width/2:t,f=u+W.y+W.w/2,p=e.height*we,m=P(d,t,.3),h=Math.exp(-(((a-Te)/.04)**2));if(B=1,V=1,a<Te){let e=a/Te;R=Q,I=P(kt,d,e),z=1-.28*h,L=P(f+Q,c,e*e)-i-R*z}else if(a<Ee){let e=F(0,1,(a-Te)/.12);R=Q,I=d,z=1-.28*h,L=P(c-Q*z,l+Q,e)-i}else if(a<.85){let e=F(0,1,(a-Ee)/.22999999999999998);R=P(Q,p,e),I=P(d,m,e),L=P(l+Q,n,e)-i}else{let e=(a-.85)/.15;wt=`card`,Ct=!0,R=p,I=m,L=n-i,Z=F(0,.35,e),St=Pe?F(0,.25,e):0,B=1-F(.88,.93,a),V=1-Z}ut=F(.46,.54,a)*(1-F(Ee,.78,a)),dt=h,vt(a>=.88),Tt=B>0&&L-R*2<s+40&&L+R*2>-40}else rt=1,B=1,V=1,I=kt,L=At,R=Q,Tt=L+R*2>-40&&L-R*2<s+40;if(!ct||X?(J.set(I,L),Y=R,st=z,ct=!0):(J.x=Me(J.x,I,9,t),J.y=Me(J.y,L,9,t),Y=Me(Y,R,9,t),st=Me(st,z,14,t)),Le&&(Be.x=J.x,Be.y=J.y+i,Be.r=Y,Be.impact=$e,Be.sag=lt,Be.push=.45*lt,(U||Le.moving)&&Le.update(t,U?Be:null)),Re){Ve.x=J.x,Ve.y=J.y+i,Ve.r=Y,Ve.push=bt;let e=bt>.001;(e||Re.moving)&&Re.update(t,e?Ve:null)}if(ze){He.x=J.x,He.y=J.y+i,He.r=Y,He.impact=dt,He.sag=0,He.push=ut;let e=ut>.001||dt>.001;(e||ze.moving)&&ze.update(t,e?He:null)}if(!Tt){nt||=(A.clear(),!0),yt(!1),G=requestAnimationFrame(xt);return}nt=!1;let $=Ne;if(wt===`frame`)$.uStart.value.copy(Xe),$.uEnd.value.copy(Ze),$.uProgress.value=K,$.uBend.value=26;else if(wt===`card`)$.uStart.value.copy(Qe),$.uEnd.value.copy(Qe),$.uProgress.value=0,$.uBend.value=0;else{let e=Y*Math.max(5.4,2*(h().spotSize*1.3+.6));$.uStart.value.set(J.x-e/2,J.y-e/2+Y*.5,e,e),$.uEnd.value.copy($.uStart.value),$.uProgress.value=0,$.uBend.value=10}$.uShape.value=Z,$.uMix.value=St,$.uFloat.value=V,$.uOpacity.value=B,$.uSquash.value=st,$.uDrop.value.set(J.x,J.y,Y),$.uTime.value=performance.now()/1e3,$.uSpotSize.value=h().spotSize,$.uSpotSoft.value=h().spotSoft,window.__protoBall={x:J.x,y:J.y,r:Y,shape:Z,opacity:B,at:e},$.uSoft.value=P(2,.75,H),$.uDim.value=1-H,$.uCard.value=+!!Ct,Ct&&Pe?($.uMap.value=Pe,$.uTexAspect.value=Fe):($.uMap.value=M.target.texture,$.uTexAspect.value=M.target.width/Math.max(1,M.target.height));let jt=o?_t():0;$.uVelocity.value=Me($.uVelocity.value,jt,12,t),wt===`frame`&&St>.001?(ft=!o&&K>=1&&le===0,yt(K>.9&&le<.02)):(ft=!1,yt(!1)),ft||A.render(ce,j),G=requestAnimationFrame(xt)},X=()=>{et&&!G&&(at=0,G=requestAnimationFrame(xt))},Z=new Map,St=new IntersectionObserver(e=>{for(let t of e)Z.set(t.target,t.isIntersecting);tt=Array.from(Z.values()).some(Boolean),X()},{rootMargin:`150% 0px`}),Ct=()=>{document.visibilityState===`hidden`||document.documentElement.dataset.menuOpen===`true`?(G&&cancelAnimationFrame(G),G=0,M.pause()):(at=0,X())},wt=e=>{e.clientX,e.clientY,performance.now()},Tt=e=>{e.clientX,e.clientY},Et=()=>{$e(),X()},Dt=new ResizeObserver(Et),Ot=document.documentElement.classList.contains(`dark`),kt=new MutationObserver(()=>{let e=document.documentElement.classList.contains(`dark`);e!==Ot&&(Ot=e,B(),X())});return $e(),{get progress(){return K},get travel(){return rt},start(){et||(et=!0,window.__heroDropletArc=q,St.observe(S),k&&St.observe(k),Dt.observe(x),window.addEventListener(`resize`,Et),window.addEventListener(`pointermove`,wt,{passive:!0}),window.addEventListener(`pointerdown`,Tt,{passive:!0}),document.addEventListener(`visibilitychange`,Ct),document.addEventListener(`sw:menu`,Ct),kt.observe(document.documentElement,{attributes:!0,attributeFilter:[`class`]}),X())},stop(){et=!1,G&&cancelAnimationFrame(G),G=0,St.disconnect(),Dt.disconnect(),kt.disconnect(),window.removeEventListener(`resize`,Et),window.removeEventListener(`pointermove`,wt),window.removeEventListener(`pointerdown`,Tt),document.removeEventListener(`visibilitychange`,Ct),document.removeEventListener(`sw:menu`,Ct),window.__heroDropletArc===q&&delete window.__heroDropletArc,yt(!1),bt(!1)},destroy(){this.stop(),T&&T.style.removeProperty(`transform`),H.geometry.dispose(),V.dispose(),M.dispose(),Le?.destroy(),Re?.destroy(),ze?.destroy(),Pe?.dispose(),A.dispose()}}}export{z as createReelMorph};