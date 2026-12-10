import{D as e,F as t,G as n,J as r,N as i,O as a,P as o,W as s,b as c,c as l,i as u,k as d,l as f,m as p,n as m,r as h,u as g,w as _,x as v,y}from"./three.module.Cvl3rfFt.js";var b=class extends o{constructor(){super();let t=new m;t.deleteAttribute(`uv`);let n=new v({side:1}),r=new v,i=new e(16777215,900,28,2);i.position.set(.418,16.199,.3),this.add(i);let a=new y(t,n);a.position.set(-.757,13.219,.717),a.scale.set(31.713,28.305,28.591),this.add(a);let o=new y(t,r);o.position.set(-10.906,2.009,1.846),o.rotation.set(0,-.195,0),o.scale.set(2.328,7.905,4.651),this.add(o);let s=new y(t,r);s.position.set(-5.607,-.754,-.758),s.rotation.set(0,.994,0),s.scale.set(1.97,1.534,3.955),this.add(s);let c=new y(t,r);c.position.set(6.167,.857,7.803),c.rotation.set(0,.561,0),c.scale.set(3.927,6.285,3.687),this.add(c);let l=new y(t,r);l.position.set(-2.017,.018,6.124),l.rotation.set(0,.333,0),l.scale.set(2.002,4.566,2.064),this.add(l);let u=new y(t,r);u.position.set(2.291,-.756,-2.621),u.rotation.set(0,-.286,0),u.scale.set(1.546,1.552,1.496),this.add(u);let d=new y(t,r);d.position.set(-2.193,-.369,-5.547),d.rotation.set(0,.516,0),d.scale.set(3.875,3.487,2.986),this.add(d);let f=new y(t,x(50));f.position.set(-16.116,14.37,8.208),f.scale.set(.1,2.428,2.739),this.add(f);let p=new y(t,x(50));p.position.set(-16.109,18.021,-8.207),p.scale.set(.1,2.425,2.751),this.add(p);let h=new y(t,x(17));h.position.set(14.904,12.198,-1.832),h.scale.set(.15,4.265,6.331),this.add(h);let g=new y(t,x(43));g.position.set(-.462,8.89,14.52),g.scale.set(4.38,5.441,.088),this.add(g);let _=new y(t,x(20));_.position.set(3.235,11.486,-12.541),_.scale.set(2.5,2,.1),this.add(_);let b=new y(t,x(100));b.position.set(0,20,0),b.scale.set(1,.1,1),this.add(b)}dispose(){let e=new Set;this.traverse(t=>{t.isMesh&&(e.add(t.geometry),e.add(t.material))});for(let t of e)t.dispose()}};function x(e){let t=new c;return t.color.setScalar(e),t}var S=new f(`#f0a830`),C=new f(`#fff1d6`),w=new f(`#dfe8ff`);function T(e,t,n,a=38){let c=new r({canvas:t,antialias:!0,alpha:!0,powerPreference:`high-performance`});c.setPixelRatio(Math.min(window.devicePixelRatio,2)),c.outputColorSpace=i,c.toneMapping=4,c.toneMappingExposure=1.05,c.setClearColor(0,0);let u=new o,d=new _(a,1,.1,200),f=new s,p=new s,m=-1e9,h=window.matchMedia(`(prefers-reduced-motion: reduce)`).matches,g=n({renderer:c,scene:u,camera:d,mouse:f,active:()=>performance.now()-m<2e3,reduced:h,dark:document.documentElement.classList.contains(`dark`)}),v=t=>{let n=e.getBoundingClientRect();p.set((t.clientX-n.left)/n.width*2-1,-((t.clientY-n.top)/n.height*2-1)),p.clampScalar(-1.4,1.4),m=performance.now()};window.addEventListener(`pointermove`,v,{passive:!0});let y=()=>{let t=e.clientWidth,n=e.clientHeight;t&&n&&(c.setSize(t,n,!1),d.aspect=t/n,d.updateProjectionMatrix())},b=new ResizeObserver(y);b.observe(e),y();let x=!0,S=new IntersectionObserver(([e])=>x=e.isIntersecting);S.observe(e);let C=new l,w=h?4:0,T=0,E=e=>{T=requestAnimationFrame(E),window.__protoNow=e??performance.now();let t=Math.min(C.getDelta(),.05);x&&!document.hidden&&(h||(w+=t),f.lerp(p,1-Math.exp(-t*3)),g(w,t),c.render(u,d))};return g(w,0),c.render(u,d),h||E(),requestAnimationFrame(()=>e.classList.add(`is-ready`)),()=>{cancelAnimationFrame(T),window.removeEventListener(`pointermove`,v),b.disconnect(),S.disconnect(),u.traverse(e=>{let t=e;t.geometry?.dispose?.();let n=t.material;(Array.isArray(n)?n:n?[n]:[]).forEach(e=>e.dispose())}),c.dispose()}}function E(e,n=1){return new t({transparent:!0,depthWrite:!1,blending:2,side:2,uniforms:{uColor:{value:e.clone()},uIntensity:{value:n},uTime:{value:0}},vertexShader:`
      varying float vLen;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      varying vec3 vWorld;
      void main() {
        vLen = -position.y;                       // 0 an der Linse, 1 am Ende
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * mv;
      }`,fragmentShader:`
      uniform vec3 uColor;
      uniform float uIntensity;
      uniform float uTime;
      varying float vLen;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      varying vec3 vWorld;
      float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      float noise(vec3 p) {
        vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
      }
      void main() {
        float facing = abs(dot(normalize(vNormalV), normalize(vViewDir)));
        float edge = pow(facing, 2.2);                       // Mitte hell, Rand weich
        float fall = pow(1.0 - clamp(vLen, 0.0, 1.0), 1.1);  // nach unten ausblenden
        float core = smoothstep(0.12, 0.0, vLen) * 1.5;       // heller Austritt
        float haze = 0.65 + 0.35 * noise(vWorld * 1.3 + vec3(0.0, -uTime * 0.25, uTime * 0.15));
        float a = (edge * fall * haze + core * edge) * uIntensity;
        gl_FragColor = vec4(uColor * a, a);
      }`})}function D(e,n=.6){return new t({transparent:!0,depthWrite:!1,blending:2,uniforms:{uColor:{value:e.clone()},uIntensity:{value:n}},vertexShader:`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,fragmentShader:`uniform vec3 uColor; uniform float uIntensity; varying vec2 vUv;
      void main(){ float d = length(vUv - 0.5) * 2.0; float a = smoothstep(1.0, 0.0, d); a = a * a * uIntensity;
      gl_FragColor = vec4(uColor * a, a); }`})}function O(e,t,n=new f(`#9aa3b5`)){let r=new Float32Array(e*3);for(let n=0;n<e;n++)r[n*3]=(Math.random()-.5)*t.x,r[n*3+1]=(Math.random()-.5)*t.y,r[n*3+2]=(Math.random()-.5)*t.z;let i=new u;i.setAttribute(`position`,new h(r,3));let o=new d({color:n,size:.05,transparent:!0,opacity:.28,depthWrite:!1,blending:2,sizeAttenuation:!0});return new a(i,o)}function k(e,t,n){let r=e.geometry.getAttribute(`position`);for(let e=0;e<r.count;e++){let i=r.getX(e)+n*.06,a=r.getY(e)+Math.sin(e+i)*n*.02;i>t.x/2&&(i-=t.x),a>t.y/2&&(a-=t.y),r.setXY(e,i,a)}r.needsUpdate=!0}function A(e,t=.32,r){let i=new p,a=r??new v({color:10133672,metalness:.9,roughness:.35}),o=t/2,c=[new s(0,o),new s(-o*.87,-o*.5),new s(o*.87,-o*.5)],l=new g(.025,.025,e,10);l.rotateZ(Math.PI/2);for(let e of c){let t=new y(l,a);t.position.set(0,e.x,e.y),i.add(t)}let u=t,d=new g(.012,.012,1,6);for(let t=0;t<3;t++){let r=c[t],o=c[(t+1)%3];for(let t=-e/2;t<e/2-u;t+=u){let e=new n(t,r.x,r.y),s=new n(t+u,o.x,o.y),c=e.clone().add(s).multiplyScalar(.5),l=s.clone().sub(e),f=new y(d,a);f.position.copy(c),f.scale.y=l.length(),f.quaternion.setFromUnitVectors(new n(0,1,0),l.normalize()),i.add(f)}}return i}export{k as a,D as c,E as i,A as l,w as n,O as o,C as r,T as s,S as t,b as u};