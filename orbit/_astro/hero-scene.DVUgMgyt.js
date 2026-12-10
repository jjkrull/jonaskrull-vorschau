import{E as e,F as t,G as n,J as r,K as i,P as a,S as o,W as s,_ as c,c as l,h as u,l as d,p as f,q as p,y as m}from"./three.module.Cvl3rfFt.js";import{a as h,c as g,o as _}from"./handoff.Cf8LS3uJ.js";var v=11,y=-1,b=1.9,x=1,S=`
  out vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`,C=`
  precision highp float;

  // Loop bounds are uniforms on purpose: with constant bounds the Direct3D
  // compiler behind Chrome-on-Windows unrolls the nested loops and can take
  // 10-20 s to compile. Uniform bounds cannot be unrolled.
  uniform int uSteps, uBlobCount, uShadowSteps, uAoSteps;

  uniform vec2  uRes;
  uniform vec3  uRo, uFw, uRt, uUp;   // camera basis
  uniform float uMirror;              // 1 = render the under-floor reflection
  uniform float uClarity;
  uniform vec4  uBlobs[${v}];     // xyz centre, w radius
  uniform float uBlobTint[${v}];  // 0 ink .. 1 chrome
  uniform float uK;                   // smooth-union radius of the main body
  uniform vec3  uInk, uMid, uSilver, uBg, uBg2;
  uniform vec3  uAccent;              // the stray droplet that leaves with the reel
  uniform vec3  uWarm, uCool;         // key / fill light tints

  in vec2 vUv;
  out vec4 fragColor;

  #define FLOOR_Y ${y.toFixed(1)}
  #define FOCAL 1.9
  #define MIN_ASPECT 1.0

  float smin(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
  }

  float map(vec3 p) {
    float d = 1e5;
    for (int i = 0; i < uBlobCount; i++) {
      vec4 bl = uBlobs[i];
      d = smin(d, length(p - bl.xyz) - bl.w, i < 8 ? uK : 0.32);
    }
    return d;
  }

  // Which droplet tone dominates at p — evaluated once, at the hit point.
  // \`accent\` is how much of p belongs to the last droplet: the stray one that
  // falls out of the panel and travels the page, drawn in the accent colour.
  float tintAt(vec3 p, out float accent) {
    float wsum = 0.0, tsum = 0.0, asum = 0.0;
    for (int i = 0; i < uBlobCount; i++) {
      vec4 bl = uBlobs[i];
      float di = length(p - bl.xyz) - bl.w;
      float w = exp(-9.0 * max(di, 0.0));
      wsum += w; tsum += w * uBlobTint[i];
      if (i == 10) asum = w;
    }
    accent = wsum > 0.0 ? smoothstep(0.35, 0.9, asum / wsum) : 0.0;
    return wsum > 0.0 ? tsum / wsum : 0.5;
  }

  vec3 calcNormal(vec3 p, float eps) {
    vec2 e = vec2(eps, -eps);
    return normalize(
      e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) +
      e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx)
    );
  }

  float softShadow(vec3 ro, vec3 rd) {
    float res = 1.0, t = 0.06;
    for (int i = 0; i < uShadowSteps; i++) {
      float h = map(ro + rd * t);
      res = min(res, 9.0 * h / t);
      t += clamp(h, 0.06, 0.4);
      if (res < 0.01 || t > 5.0) break;
    }
    return clamp(res, 0.0, 1.0);
  }

  float ambientOcclusion(vec3 p, vec3 n) {
    float occ = 0.0, sca = 1.0;
    for (int i = 0; i < uAoSteps; i++) {
      float h = 0.04 + 0.16 * float(i);
      occ += (h - map(p + n * h)) * sca;
      sca *= 0.7;
    }
    return clamp(1.0 - 1.5 * occ, 0.0, 1.0);
  }

  // Studio: gradient dome + three softboxes, read through the reflection.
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
    // Bright floor below: reflected into downward-facing surfaces.
    col += uBg * 0.5 * smoothstep(0.0, -0.6, r.y);
    return col;
  }

  vec3 dropletColor(float t) {
    return t < 0.5 ? mix(uInk, uMid, t * 2.0) : mix(uMid, uSilver, (t - 0.5) * 2.0);
  }

  vec3 shade(vec3 p, vec3 n, vec3 rd, float tint, float accent) {
    vec3 v = -rd;
    vec3 r = reflect(rd, n);
    vec3 L = normalize(KEY);

    float ao = ambientOcclusion(p, n);
    float sh = uMirror > 0.5 ? 1.0 : softShadow(p + n * 0.03, L);
    float ndl = max(dot(n, L), 0.0);
    float fres = pow(1.0 - max(dot(n, v), 0.0), 5.0);

    // The accent is lifted a little so its lit side reads as the brand colour
    // itself rather than a shaded version of it.
    vec3 albedo = mix(dropletColor(tint), uAccent * 1.2, accent);
    // Bounce from the bright floor lifts the underside (and the reflection).
    float bounce = smoothstep(0.2, -1.0, n.y) * smoothstep(1.5, FLOOR_Y, p.y);
    vec3 diffuse = albedo * ((0.22 + 0.62 * ndl * sh) * ao + bounce * 0.35 * uBg);

    float gloss = mix(0.7, 1.0, tint);
    // The accent droplet is glossy lacquer rather than chrome: the room's
    // reflection is dimmer on it, so its colour carries.
    vec3 spec = env(r) * ao * mix(0.05, 1.0, fres) * gloss * mix(1.0, 0.45, accent);

    vec3 h = normalize(L + v);
    spec += pow(max(dot(n, h), 0.0), 160.0) * 0.7 * sh;

    return diffuse + spec;
  }

  void main() {
    vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.y, uRes.x / MIN_ASPECT);
    vec3 ro = uRo;
    vec3 rd = normalize(uFw * FOCAL + uRt * uv.x + uUp * uv.y);
    if (uMirror > 0.5) {
      ro.y = 2.0 * FLOOR_Y - ro.y;
      rd.y = -rd.y;
    }
    float px = 1.0 / (min(uRes.y, uRes.x / MIN_ASPECT) * FOCAL);

    float t = 0.0, d = 0.0, minD = 1e5, tMin = 0.0;
    bool hit = false;
    for (int i = 0; i < uSteps; i++) {
      vec3 p = ro + rd * t;
      d = map(p);
      float m = d / max(t * px, 1e-4);
      if (m < minD) { minD = m; tMin = t; }
      if (d < 0.0008 * t) { hit = true; break; }
      t += d * 0.85;
      if (t > 16.0) break;
    }

    // Soft silhouette: pixels that grazed the surface get partial coverage.
    float cover = hit ? 1.0 : 1.0 - smoothstep(0.0, 1.0, minD);
    if (cover <= 0.0) { fragColor = vec4(0.0); return; }

    float ts = hit ? t : tMin;
    vec3 p = ro + rd * ts;
    vec3 n = calcNormal(p, 0.002 + 0.0015 * ts);
    float accent;
    float tint = tintAt(p, accent);
    vec3 col = shade(p, n, rd, tint, accent);
    fragColor = vec4(col, cover);
  }
`,w=`
  precision highp float;

  uniform int uBlobCount, uRoomSteps, uShadowSteps, uAoSteps;

  uniform sampler2D tScene;
  uniform sampler2D tMirror;
  uniform vec2  uRes;
  uniform vec2  uMirrorTexel;
  uniform vec3  uRo, uFw, uRt, uUp;
  uniform vec3  uBg, uBg2, uInk;
  uniform vec3  uWarm, uCool;
  uniform vec4  uBlobs[${v}];
  uniform float uK;

  in vec2 vUv;
  out vec4 fragColor;

  #define FLOOR_Y ${y.toFixed(1)}
  #define BACK_Z -3.8
  #define SIDE_X 7.5
  #define FOCAL 1.9
  #define MIN_ASPECT 1.0

  float smin(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
  }

  // The sculpture, for shadows and occlusion on the room.
  float blobs(vec3 p) {
    float d = 1e5;
    for (int i = 0; i < uBlobCount; i++) {
      vec4 bl = uBlobs[i];
      d = smin(d, length(p - bl.xyz) - bl.w, i < 8 ? uK : 0.32);
    }
    return d;
  }

  // Studio cyclorama: floor sweeping up into a back wall, side walls.
  float room(vec3 p) {
    float d = smin(p.y - FLOOR_Y, p.z - BACK_Z, 1.8);
    d = smin(d, SIDE_X - abs(p.x), 2.5);
    return d;
  }

  vec3 roomNormal(vec3 p) {
    vec2 e = vec2(0.01, -0.01);
    return normalize(
      e.xyy * room(p + e.xyy) + e.yyx * room(p + e.yyx) +
      e.yxy * room(p + e.yxy) + e.xxx * room(p + e.xxx)
    );
  }

  float softShadow(vec3 ro, vec3 rd) {
    float res = 1.0, t = 0.08;
    for (int i = 0; i < uShadowSteps; i++) {
      float h = blobs(ro + rd * t);
      res = min(res, 7.0 * h / t);
      t += clamp(h, 0.08, 0.45);
      if (res < 0.01 || t > 7.0) break;
    }
    return clamp(res, 0.0, 1.0);
  }

  float occlusion(vec3 p, vec3 n) {
    float occ = 0.0, sca = 1.0;
    for (int i = 0; i < uAoSteps; i++) {
      float h = 0.06 + 0.22 * float(i);
      occ += (h - blobs(p + n * h)) * sca;
      sca *= 0.75;
    }
    return clamp(1.0 - 0.9 * occ, 0.0, 1.0);
  }

  // Blurred reflection lookup: 3x5 taps, taller than wide.
  vec4 mirrorBlur(vec2 uv, vec2 radius) {
    vec4 acc = vec4(0.0);
    float wsum = 0.0;
    for (int j = -1; j <= 1; j++) {
      for (int i = -2; i <= 2; i++) {
        float w = (1.0 - abs(float(i)) * 0.3) * (1.0 - abs(float(j)) * 0.4);
        acc += texture(tMirror, uv + vec2(float(j), float(i)) * uMirrorTexel * radius) * w;
        wsum += w;
      }
    }
    return acc / wsum;
  }

  // Cheap value noise for surface texture.
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float fbm(vec2 p) {
    return 0.5 * vnoise(p) + 0.25 * vnoise(p * 2.1 + 3.7) + 0.125 * vnoise(p * 4.3 + 9.1);
  }

  const vec3 KEY = vec3(-0.55, 0.8, 0.4);

  void main() {
    vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.y, uRes.x / MIN_ASPECT);
    vec3 ro = uRo;
    vec3 rd = normalize(uFw * FOCAL + uRt * uv.x + uUp * uv.y);

    // --- Room --------------------------------------------------------------
    float t = 0.0;
    for (int i = 0; i < uRoomSteps; i++) {
      float d = room(ro + rd * t);
      if (d < 0.002 * t) break;
      t += d;
      if (t > 40.0) break;
    }
    vec3 p = ro + rd * t;
    vec3 n = roomNormal(p);
    vec3 L = normalize(KEY);

    float floorness = smoothstep(0.6, 0.95, n.y);
    float dist = length(p.xz);

    // Surface: matte studio paint with a fine mottle; hairline grid on the floor.
    vec3 albedo = mix(uBg2, uBg, mix(0.7, 0.25, floorness));
    albedo *= mix(uCool, uWarm, floorness);
    albedo *= 0.94 + 0.12 * fbm(mix(p.xy, p.xz, floorness) * 1.6);
    vec2 g = abs(fract(p.xz / 0.6) - 0.5) * 0.6;
    float line = 1.0 - smoothstep(0.0, 0.012 + t * 0.004, min(g.x, g.y));
    albedo *= 1.0 - 0.08 * line * floorness * (1.0 - smoothstep(0.0, 10.0, t));

    // Lighting: key with true soft shadow from the sculpture, a wide soft
    // pool of light on the floor, ambient occlusion where the droplets hover.
    float sh = softShadow(p + n * 0.04, L);
    float ao = occlusion(p, n);
    float ndl = max(dot(n, L), 0.0);
    float pool = 1.0 - 0.45 * smoothstep(1.5, 7.0, dist);
    vec3 light = uCool * 0.38 + uWarm * 0.55 * ndl * mix(0.22, 1.0, sh);
    vec3 col = albedo * light * pool * mix(0.4, 1.0, ao);
    // Wall falls off toward the top of the frame.
    col *= 1.0 - 0.25 * smoothstep(0.5, 3.5, p.y);

    // --- Floor reflection (planar, from the mirror pass) ----------------------
    if (floorness > 0.01) {
      float down = clamp(-rd.y * 3.5, 0.0, 1.0);
      float f = 0.5 + 0.45 * pow(1.0 - down, 2.0);
      vec2 radius = vec2(0.5 + 0.5 * down, 0.5 + 2.2 * down);
      vec4 refl = mirrorBlur(vUv, radius);
      col = mix(col, refl.rgb, refl.a * f * floorness);
    }

    // --- Sculpture, with a light 4-neighbour blend on its silhouette ---------
    vec4 s = texture(tScene, vUv);
    vec2 tx = 1.0 / uRes;
    vec4 s1 = texture(tScene, vUv + vec2(tx.x, 0.0));
    vec4 s2 = texture(tScene, vUv - vec2(tx.x, 0.0));
    vec4 s3 = texture(tScene, vUv + vec2(0.0, tx.y));
    vec4 s4 = texture(tScene, vUv - vec2(0.0, tx.y));
    float edge = abs(s1.a - s2.a) + abs(s3.a - s4.a);
    vec4 sm = (s * 2.0 + s1 + s2 + s3 + s4) / 6.0;
    s = mix(s, sm, clamp(edge * 2.0, 0.0, 1.0));
    col = mix(col, s.rgb, s.a);

    // Vignette, filmic roll-off, grain, sRGB encode.
    col *= 1.0 - 0.2 * smoothstep(0.4, 1.15, length(uv * vec2(0.8, 1.3)));
    col = clamp((col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14), 0.0, 1.0);
    col = pow(col, vec3(1.0 / 2.2));
    // Dither, after the sRGB encode: about one 8-bit step, enough to keep the
    // wide gradients from banding without being seen. Added before the encode
    // (as it was), the curve multiplied it near black into a coarse speckle
    // that read as carpet on the dark theme.
    col = clamp(col + (hash(gl_FragCoord.xy * 0.37) - 0.5) * (1.5 / 255.0), 0.0, 1.0);

    fragColor = vec4(col, 1.0);
  }
`,T=null,E=null;function D(e,t,n){try{if(T||=document.createElement(`span`),!E){let e=document.createElement(`canvas`);e.width=e.height=1,E=e.getContext(`2d`,{willReadFrequently:!0})}if(!E)throw Error(`no 2d context`);T.style.color=t,e.appendChild(T);let n=getComputedStyle(T).color;T.remove(),E.fillStyle=n,E.fillRect(0,0,1,1);let[r,i,a]=E.getImageData(0,0,1,1).data;return new d(r/255,i/255,a/255).convertSRGBToLinear()}catch{return new d(n).convertSRGBToLinear()}}function O(e){return{ink:D(e,`var(--hero-ink, var(--color-foreground))`,`#0c1016`),mid:D(e,`var(--hero-mid, var(--gray-500))`,`#7a7f86`),silver:D(e,`var(--hero-chrome, var(--gray-200))`,`#e2e5e8`),accent:D(e,`var(--hero-accent, #7c3aed)`,`#7c3aed`),bg:D(e,`var(--color-background-secondary)`,`#e6ebef`),bg2:D(e,`var(--color-background-tertiary)`,`#d9dfe4`),warm:D(e,`var(--hero-warm, #ffffff)`,`#ffffff`),cool:D(e,`var(--hero-cool, #f4f7fa)`,`#f4f7fa`)}}var k=c.lerp,A=c.clamp,j=c.damp,M=[{dpr:1.25,march:.8,mirror:.55,steps:64,shadow:10,ao:4,room:44,roomShadow:12,roomAo:4},{dpr:1,march:.72,mirror:.5,steps:56,shadow:8,ao:3,room:40,roomShadow:10,roomAo:4},{dpr:1,march:.6,mirror:.45,steps:48,shadow:6,ao:3,room:32,roomShadow:8,roomAo:3},{dpr:1,march:.5,mirror:.4,steps:40,shadow:5,ao:2,room:28,roomShadow:6,roomAo:3}],N=1e3/60,P=1e3/30,F=14,I=.08,L=.01,R=1e3,z=class{canvas;renderer;quadCam=new o(-1,1,1,-1,0,1);marchScene=new a;compScene=new a;march;composite;rtScene;rtMirror;camera={uRo:{value:new n},uFw:{value:new n},uRt:{value:new n},uUp:{value:new n}};colors={uInk:{value:new d},uMid:{value:new d},uSilver:{value:new d},uAccent:{value:new d},uBg:{value:new d},uBg2:{value:new d},uWarm:{value:new d},uCool:{value:new d}};blobs=Array.from({length:v},()=>new i(0,0,0,.3));tints=new Float32Array(v);pointer={x:0,y:0,active:!1,last:-1/0};pendingPointer={x:0,y:0,dirty:!1};mouse=new s;mouseTarget=new s;clarity=.2;scroll=0;lastScrollY=-1;clock=new l;time=0;raf=0;running=!1;narrow=!1;width=0;height=0;tmpTarget=new n;tmpView=new n;tmpArc=new n;arcPoint={x:0,y:0,r:0,squash:1,impact:0,t:0,yMax:0};up=new n(0,1,0);handoff={x:0,y:0,r:0,at:0};tier=1;appliedTier=-1;tierCeiling=0;lowVisibility=!1;ema=0;windowStart=0;windowFrames=0;windowMisses=0;goodWindows=0;goodNeeded=3;settleUntil=0;lastRender=0;frameIndex=0;throttled=!1;reducedMotion=!1;onStats=null;constructor(n){this.canvas=n,this.renderer=new r({canvas:n,antialias:!1,alpha:!1,powerPreference:`high-performance`}),this.renderer.autoClear=!0;let i={depthBuffer:!1,stencilBuffer:!1,type:u};this.rtScene=new p(1,1,i),this.rtMirror=new p(1,1,i),this.march=new t({glslVersion:f,vertexShader:S,fragmentShader:C,uniforms:{...this.camera,...this.colors,uSteps:{value:56},uBlobCount:{value:v},uShadowSteps:{value:8},uAoSteps:{value:3},uRes:{value:new s(1,1)},uMirror:{value:0},uClarity:{value:.2},uBlobs:{value:this.blobs},uBlobTint:{value:this.tints},uK:{value:.55}},depthTest:!1,depthWrite:!1}),this.composite=new t({glslVersion:f,vertexShader:S,fragmentShader:w,uniforms:{...this.camera,uBg:this.colors.uBg,uBg2:this.colors.uBg2,uInk:this.colors.uInk,uWarm:this.colors.uWarm,uCool:this.colors.uCool,uBlobCount:{value:v},uRoomSteps:{value:40},uShadowSteps:{value:10},uAoSteps:{value:4},uBlobs:{value:this.blobs},uK:{value:.55},tScene:{value:this.rtScene.texture},tMirror:{value:this.rtMirror.texture},uRes:{value:new s(1,1)},uMirrorTexel:{value:new s(1,1)}},depthTest:!1,depthWrite:!1});let a=new e(2,2),o=new m(a,this.march);o.frustumCulled=!1,this.marchScene.add(o);let c=new m(a,this.composite);c.frustumCulled=!1,this.compScene.add(c),window.addEventListener(`pointermove`,this.onPointer,{passive:!0}),window.addEventListener(`pointerdown`,this.onPointer,{passive:!0}),document.addEventListener(`mouseleave`,this.onLeave)}setPalette(e){this.colors.uInk.value.copy(e.ink),this.colors.uMid.value.copy(e.mid),this.colors.uSilver.value.copy(e.silver),this.colors.uAccent.value.copy(e.accent),this.colors.uBg.value.copy(e.bg),this.colors.uBg2.value.copy(e.bg2),this.colors.uWarm.value.copy(e.warm),this.colors.uCool.value.copy(e.cool),this.reducedMotion&&this.frame()}resize(e,t){if(e<2||t<2)return;let n=this.narrow;this.narrow=e<700,this.width=e,this.height=t,this.narrow!==n&&this.narrow&&this.tier<2&&(this.tier=2),this.applyTier(!0),this.reducedMotion&&this.frame()}effectiveTier(){return this.lowVisibility?M.length-1:this.tier}setVisibility(e){let t=e<.45?!0:e>.55?!1:this.lowVisibility;t!==this.lowVisibility&&(this.lowVisibility=t,this.applyTier(),this.resetWindow(performance.now()),this.settleUntil=performance.now()+R)}applyTier(e=!1){if(this.width<2||this.height<2)return;let t=this.effectiveTier();if(!e&&t===this.appliedTier)return;this.appliedTier=t;let n=M[t];this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,n.dpr)),this.renderer.setSize(this.width,this.height,!1);let r=this.renderer.getPixelRatio(),i=Math.round(this.width*r),a=Math.round(this.height*r);this.rtScene.setSize(Math.max(2,Math.round(i*n.march)),Math.max(2,Math.round(a*n.march))),this.rtMirror.setSize(Math.max(2,Math.round(i*n.march*n.mirror)),Math.max(2,Math.round(a*n.march*n.mirror))),this.composite.uniforms.uRes.value.set(i,a),this.composite.uniforms.uMirrorTexel.value.set(1/this.rtMirror.width,1/this.rtMirror.height);let o=this.march.uniforms;o.uSteps.value=n.steps,o.uShadowSteps.value=n.shadow,o.uAoSteps.value=n.ao;let s=this.composite.uniforms;s.uRoomSteps.value=n.room,s.uShadowSteps.value=n.roomShadow,s.uAoSteps.value=n.roomAo}setActive(e){this.reducedMotion?(this.stopLoop(),e&&this.frame()):e&&!this.running?this.startLoop():!e&&this.running&&this.stopLoop()}startLoop(){this.running=!0,this.clock.getDelta(),this.lastRender=0,this.resetWindow(performance.now()),this.settleUntil=performance.now()+R;let e=t=>{this.running&&(this.raf=requestAnimationFrame(e),this.tick(t))};this.raf=requestAnimationFrame(e)}stopLoop(){this.running=!1,cancelAnimationFrame(this.raf),this.raf=0,this.pushStats()}dispose(){this.stopLoop(),window.removeEventListener(`pointermove`,this.onPointer),window.removeEventListener(`pointerdown`,this.onPointer),document.removeEventListener(`mouseleave`,this.onLeave),this.rtScene.dispose(),this.rtMirror.dispose(),this.march.dispose(),this.composite.dispose(),this.renderer.dispose()}onPointer=e=>{this.pendingPointer.x=e.clientX,this.pendingPointer.y=e.clientY,this.pendingPointer.dirty=!0};onLeave=()=>{this.pointer.active=!1};consumePointer(e){let t=this.pendingPointer;if(!t.dirty)return;t.dirty=!1;let n=this.canvas.getBoundingClientRect();if(n.width<1||n.height<1)return;let r=(t.x-n.left)/n.width*2-1,i=-((t.y-n.top)/n.height*2-1);r<-1.5||r>1.5||i<-1.8||i>1.8||(this.pointer.x=A(r,-1.2,1.2),this.pointer.y=A(i,-1.2,1.2),this.pointer.active=!0,this.pointer.last=e)}publishDroplet(e,t,n){let r=this.camera,i=this.tmpView.set(e.x,e.y,e.z).sub(r.uRo.value),a=i.dot(r.uFw.value);if(a<=.1||n.width<1||n.height<1)return;let o=Math.min(n.height,n.width/x),s=i.dot(r.uRt.value)/a*b,c=i.dot(r.uUp.value)/a*b,l=this.handoff;l.x=n.left+n.width*.5+s*o,l.y=n.top+n.height*.5-c*o,l.r=e.w/a*b*o,l.at=t,window.__heroDroplet=l}resetWindow(e){this.windowStart=e,this.windowFrames=0,this.windowMisses=0}setTier(e,t){e=A(e,this.tierCeiling,M.length-1),e!==this.tier&&(this.tier=e,this.applyTier(),this.resetWindow(t),this.settleUntil=t+R)}govern(e,t,n){if(this.ema=this.ema===0?t:this.ema*.9+t*.1,e<this.settleUntil||this.lowVisibility){this.resetWindow(e);return}if(this.windowFrames++,t>n+F&&this.windowMisses++,e-this.windowStart<R||this.windowFrames<10)return;let r=this.windowMisses/this.windowFrames;r>I?(this.goodWindows=0,this.setTier(this.tier+1,e)):r<L&&this.tier>this.tierCeiling?(this.goodWindows++,this.goodWindows>=this.goodNeeded&&(this.goodWindows=0,this.goodNeeded=Math.min(this.goodNeeded*2,48),this.setTier(this.tier-1,e))):this.goodWindows=0,this.resetWindow(e)}pushStats(){this.onStats&&this.onStats({ms:this.ema,fps:this.ema>0?1e3/this.ema:0,tier:this.tier,low:this.lowVisibility,running:this.running,throttled:this.throttled})}tick(e){let t=window.scrollY,n=this.lastScrollY>=0&&Math.abs(t-this.lastScrollY)<1;this.lastScrollY=t;let r=!this.pendingPointer.dirty&&(!this.pointer.active||e-this.pointer.last>3e3);this.throttled=r&&n;let i=this.throttled?P:N;if(this.lastRender&&e-this.lastRender<i-1.5)return;let a=this.lastRender?e-this.lastRender:i;this.lastRender=e,this.frameIndex++,this.govern(e,a,i),this.frame(e),this.frameIndex%10==0&&this.pushStats()}frame(e=performance.now()){let t=Math.min(this.clock.getDelta(),1/30);this.time+=t;let n=this.reducedMotion?4:this.time;this.consumePointer(e);let r=this.pointer,i=!r.active||e-r.last>3e3,a=A(window.scrollY/Math.max(window.innerHeight,1),0,1);this.scroll=j(this.scroll,a,6,t);let o;if(this.reducedMotion)this.mouseTarget.set(0,0),o=1;else if(i)this.mouseTarget.set(Math.sin(n*.23)*.5,Math.cos(n*.19)*.3),o=.1+.35*(.5+.5*Math.sin(n*.3));else{this.mouseTarget.set(r.x,r.y);let e=Math.hypot(r.x,r.y+.05);o=1-c.smoothstep(e,.12,.85)}o=Math.min(1,Math.max(o,a*1.4)),this.mouse.lerp(this.mouseTarget,1-Math.exp(-(i?1.2:5)*t)),this.clarity=j(this.clarity,o,i?1.4:3.5,t),this.march.uniforms.uClarity.value=this.clarity;let s=this.scroll,l=this.mouse.x*.16+.18,u=this.mouse.y*.1+.17+s*.25,d=this.tmpTarget.set(0,-.15+s*.6,0),f=this.camera;f.uRo.value.set(Math.sin(l)*Math.cos(u),Math.sin(u),Math.cos(l)*Math.cos(u)).multiplyScalar(5.6).add(d),f.uFw.value.subVectors(d,f.uRo.value).normalize(),f.uRt.value.crossVectors(this.up,f.uFw.value).normalize(),f.uUp.value.crossVectors(f.uFw.value,f.uRt.value);let p=this.mouse.x*1.9,m=this.mouse.y*1.1+0,v=this.clarity,y=v*v*(3-2*v),S=n*.08+.5,C=Math.cos(S),w=Math.sin(S),T=k(.55,.8,y);this.march.uniforms.uK.value=T,this.composite.uniforms.uK.value=T;for(let e=0;e<8;e++){let t=.2+.25*(.5+.5*Math.sin(e*2.9)),r=Math.sin(n*.4+e*1.7)*1.1,i=Math.cos(n*.33+e*2.3)*.45-.05,a=Math.sin(n*.29+e*3.1)*.65;r+=(p-r)*t,i+=(m-i)*t,a+=(.4-a)*t;let o=-1.15+2.3*e/7,s=.18*Math.sin(e*2.4),c=-.5+.03*Math.sin(e*1.3),l=.3+.16*Math.sin(e*2+n*.55);this.blobs[e].set(k(r,o*C-s*w,y),k(i,c,y),k(a,-o*w+s*C,y),k(l,.44,y));let u=(e*.37+.11)%1;this.tints[e]=k(u,.12,y*.85)}for(let e=0;e<3;e++){let t=n*(.32+.09*e)+e*2.1;this.blobs[8+e].set(Math.cos(t)*1.7,-.05+Math.sin(t*1.6+e)*.5,Math.sin(t)*1,.11+.05*Math.sin(n*.8+e*4)),this.tints[8+e]=.95}let E=this.blobs[10],D=this.canvas.getBoundingClientRect(),O=window.__heroDropletArc;if(O&&!Number.isNaN(O.x)&&D.height>=1){let e=window.scrollY,t=Math.max(1,window.innerHeight),n=g(e/t);if(n>0){let r=h(O,e,t,this.arcPoint);if(_(r.yMax,O.panelBottom)>=1)E.w=-.08;else{let t=k(Math.max(.5,this.tmpView.set(E.x,E.y,E.z).sub(f.uRo.value).dot(f.uFw.value)),3,n),i=Math.min(D.height,D.width/x),a=(r.x-D.left-D.width*.5)/i*(t/b),o=-(r.y-e-D.top-D.height*.5)/i*(t/b),s=this.tmpArc.copy(f.uRo.value).addScaledVector(f.uFw.value,t).addScaledVector(f.uRt.value,a).addScaledVector(f.uUp.value,o);E.x=k(E.x,s.x,n),E.y=k(E.y,s.y,n),E.z=k(E.z,s.z,n),E.w=k(E.w,r.r*t/(b*i),n)}}}this.publishDroplet(E,e,D);let M=this.renderer,N=this.march.uniforms;N.uRes.value.set(this.rtScene.width,this.rtScene.height),N.uMirror.value=0,M.setRenderTarget(this.rtScene),M.render(this.marchScene,this.quadCam),N.uRes.value.set(this.rtMirror.width,this.rtMirror.height),N.uMirror.value=1,M.setRenderTarget(this.rtMirror),M.render(this.marchScene,this.quadCam),M.setRenderTarget(null),M.render(this.compScene,this.quadCam)}};function B(e,t){let n=document.querySelector(`.hero`)??document.body,r=window.matchMedia(`(prefers-reduced-motion: reduce)`),i;try{i=new z(t)}catch{return()=>{}}i.reducedMotion=r.matches,i.setPalette(O(n));let a=new ResizeObserver(([e])=>{let{width:t,height:n}=e.contentRect;i.resize(t,n)});a.observe(e),i.resize(e.clientWidth,e.clientHeight);let o=!0,s=()=>i.setActive(o&&document.visibilityState===`visible`&&document.documentElement.dataset.menuOpen!==`true`),c=new IntersectionObserver(([e])=>{o=e.isIntersecting&&e.intersectionRatio>.02,i.setVisibility(e.intersectionRatio),s()},{threshold:[0,.03,.45,.55,1]});c.observe(e),document.addEventListener(`visibilitychange`,s),document.addEventListener(`sw:menu`,s),s();let l=document.documentElement.classList.contains(`dark`),u=new MutationObserver(()=>{let e=document.documentElement.classList.contains(`dark`);e!==l&&(l=e,i.setPalette(O(n)))});u.observe(document.documentElement,{attributes:!0,attributeFilter:[`class`]});let d=()=>{i.reducedMotion=r.matches,i.setActive(!1),s()};r.addEventListener(`change`,d);let f=window.setTimeout(()=>e.classList.add(`is-ready`),250);return()=>{window.clearTimeout(f),r.removeEventListener(`change`,d),document.removeEventListener(`visibilitychange`,s),document.removeEventListener(`sw:menu`,s),u.disconnect(),c.disconnect(),a.disconnect(),i.dispose()}}export{B as mountHeroScene};