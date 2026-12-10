import{A as e,E as t,H as n,M as r,R as i,T as a,_ as o,c as s,d as c,g as l,i as u,j as d,n as f,o as p,r as m,s as h,v as g,w as _,x as v,z as y}from"./three.module.BR24986c.js";var b=class extends d{constructor(){super();let e=new f;e.deleteAttribute(`uv`);let t=new g({side:1}),n=new g,r=new _(16777215,900,28,2);r.position.set(.418,16.199,.3),this.add(r);let i=new l(e,t);i.position.set(-.757,13.219,.717),i.scale.set(31.713,28.305,28.591),this.add(i);let a=new l(e,n);a.position.set(-10.906,2.009,1.846),a.rotation.set(0,-.195,0),a.scale.set(2.328,7.905,4.651),this.add(a);let o=new l(e,n);o.position.set(-5.607,-.754,-.758),o.rotation.set(0,.994,0),o.scale.set(1.97,1.534,3.955),this.add(o);let s=new l(e,n);s.position.set(6.167,.857,7.803),s.rotation.set(0,.561,0),s.scale.set(3.927,6.285,3.687),this.add(s);let c=new l(e,n);c.position.set(-2.017,.018,6.124),c.rotation.set(0,.333,0),c.scale.set(2.002,4.566,2.064),this.add(c);let u=new l(e,n);u.position.set(2.291,-.756,-2.621),u.rotation.set(0,-.286,0),u.scale.set(1.546,1.552,1.496),this.add(u);let d=new l(e,n);d.position.set(-2.193,-.369,-5.547),d.rotation.set(0,.516,0),d.scale.set(3.875,3.487,2.986),this.add(d);let p=new l(e,x(50));p.position.set(-16.116,14.37,8.208),p.scale.set(.1,2.428,2.739),this.add(p);let m=new l(e,x(50));m.position.set(-16.109,18.021,-8.207),m.scale.set(.1,2.425,2.751),this.add(m);let h=new l(e,x(17));h.position.set(14.904,12.198,-1.832),h.scale.set(.15,4.265,6.331),this.add(h);let v=new l(e,x(43));v.position.set(-.462,8.89,14.52),v.scale.set(4.38,5.441,.088),this.add(v);let y=new l(e,x(20));y.position.set(3.235,11.486,-12.541),y.scale.set(2.5,2,.1),this.add(y);let b=new l(e,x(100));b.position.set(0,20,0),b.scale.set(1,.1,1),this.add(b)}dispose(){let e=new Set;this.traverse(t=>{t.isMesh&&(e.add(t.geometry),e.add(t.material))});for(let t of e)t.dispose()}};function x(e){let t=new o;return t.color.setScalar(e),t}var S=new h(`#f0a830`),C=new h(`#fff1d6`);new h(`#dfe8ff`);function w(t,r,a,o=38){let s=new n({canvas:r,antialias:!0,alpha:!0,powerPreference:`high-performance`});s.setPixelRatio(Math.min(window.devicePixelRatio,2)),s.outputColorSpace=e,s.toneMapping=4,s.toneMappingExposure=1.05,s.setClearColor(0,0);let c=new d,l=new v(o,1,.1,200),u=new i,f=new i,m=-1e9,h=window.matchMedia(`(prefers-reduced-motion: reduce)`).matches,g=a({renderer:s,scene:c,camera:l,mouse:u,active:()=>performance.now()-m<2e3,reduced:h,dark:document.documentElement.classList.contains(`dark`)}),_=e=>{let n=t.getBoundingClientRect();f.set((e.clientX-n.left)/n.width*2-1,-((e.clientY-n.top)/n.height*2-1)),f.clampScalar(-1.4,1.4),m=performance.now()};window.addEventListener(`pointermove`,_,{passive:!0});let y=()=>{let e=t.clientWidth,n=t.clientHeight;e&&n&&(s.setSize(e,n,!1),l.aspect=e/n,l.updateProjectionMatrix())},b=new ResizeObserver(y);b.observe(t),y();let x=!0,S=new IntersectionObserver(([e])=>x=e.isIntersecting);S.observe(t);let C=new p,w=h?4:0,T=0,E=()=>{T=requestAnimationFrame(E);let e=Math.min(C.getDelta(),.05);x&&!document.hidden&&(h||(w+=e),u.lerp(f,1-Math.exp(-e*3)),g(w,e),s.render(c,l))};return g(w,0),s.render(c,l),h||E(),requestAnimationFrame(()=>t.classList.add(`is-ready`)),()=>{cancelAnimationFrame(T),window.removeEventListener(`pointermove`,_),b.disconnect(),S.disconnect(),c.traverse(e=>{let t=e;t.geometry?.dispose?.();let n=t.material;(Array.isArray(n)?n:n?[n]:[]).forEach(e=>e.dispose())}),s.dispose()}}function T(e,t=1){return new r({transparent:!0,depthWrite:!1,blending:2,side:2,uniforms:{uColor:{value:e.clone()},uIntensity:{value:t},uTime:{value:0}},vertexShader:`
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
      }`})}function E(e,t=.6){return new r({transparent:!0,depthWrite:!1,blending:2,uniforms:{uColor:{value:e.clone()},uIntensity:{value:t}},vertexShader:`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,fragmentShader:`uniform vec3 uColor; uniform float uIntensity; varying vec2 vUv;
      void main(){ float d = length(vUv - 0.5) * 2.0; float a = smoothstep(1.0, 0.0, d); a = a * a * uIntensity;
      gl_FragColor = vec4(uColor * a, a); }`})}function D(e,n,r=new h(`#9aa3b5`)){let i=new Float32Array(e*3);for(let t=0;t<e;t++)i[t*3]=(Math.random()-.5)*n.x,i[t*3+1]=(Math.random()-.5)*n.y,i[t*3+2]=(Math.random()-.5)*n.z;let o=new u;o.setAttribute(`position`,new m(i,3));let s=new t({color:r,size:.05,transparent:!0,opacity:.28,depthWrite:!1,blending:2,sizeAttenuation:!0});return new a(o,s)}function O(e,t,n){let r=e.geometry.getAttribute(`position`);for(let e=0;e<r.count;e++){let i=r.getX(e)+n*.06,a=r.getY(e)+Math.sin(e+i)*n*.02;i>t.x/2&&(i-=t.x),a>t.y/2&&(a-=t.y),r.setXY(e,i,a)}r.needsUpdate=!0}function k(e,t=.32,n){let r=new c,a=n??new g({color:10133672,metalness:.9,roughness:.35}),o=t/2,u=[new i(0,o),new i(-o*.87,-o*.5),new i(o*.87,-o*.5)],d=new s(.025,.025,e,10);d.rotateZ(Math.PI/2);for(let e of u){let t=new l(d,a);t.position.set(0,e.x,e.y),r.add(t)}let f=t,p=new s(.012,.012,1,6);for(let t=0;t<3;t++){let n=u[t],i=u[(t+1)%3];for(let t=-e/2;t<e/2-f;t+=f){let e=new y(t,n.x,n.y),o=new y(t+f,i.x,i.y),s=e.clone().add(o).multiplyScalar(.5),c=o.clone().sub(e),u=new l(p,a);u.position.copy(s),u.scale.y=c.length(),u.quaternion.setFromUnitVectors(new y(0,1,0),c.normalize()),r.add(u)}}return r}export{D as a,k as c,O as i,b as l,C as n,w as o,T as r,E as s,S as t};