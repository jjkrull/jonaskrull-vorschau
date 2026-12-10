var e=6,t=`
precision highp float;
uniform vec2  uRes;       // strip size, CSS px
uniform float uDpr;
uniform float uTime;
uniform float uTop;       // the sheet's bottom, in strip px from the top
uniform float uStretch;   // swells scale with the sheet's motion
uniform vec3  uInk;
uniform vec3  uGloss;
uniform vec3  uMound;     // x, height px, width px
uniform vec3  uSwell;     // x, height px, width px
uniform vec3  uRipples[${e}];  // x, age s, amplitude px

float edgeAt(float x) {
  // Broad slow swells at three scales, none in step with another.
  float e = uTop + 14.0;
  e += 9.0 * sin(x * 0.0071 + uTime * 0.55);
  e += 6.0 * sin(x * 0.0138 - uTime * 0.38 + 1.7);
  e += 3.0 * sin(x * 0.031 + uTime * 0.9 + 0.6);
  e = uTop + (e - uTop) * uStretch;

  // The cursor's mound and the hovered item's swell: soft bells.
  float dm = (x - uMound.x) / max(uMound.z, 1.0);
  e += uMound.y * exp(-dm * dm);
  float ds = (x - uSwell.x) / max(uSwell.z, 1.0);
  e += uSwell.y * exp(-ds * ds);

  // Ripples: a pair of crests running out from where the cursor stroked,
  // fading as they go.
  for (int i = 0; i < ${e}; i++) {
    vec3 r = uRipples[i];
    if (r.z <= 0.0) continue;
    float run = r.y * 260.0;
    float d = abs(x - r.x) - run;
    float crest = exp(-d * d / (55.0 * 55.0));
    e += r.z * exp(-r.y * 1.9) * crest * cos(d * 0.045);
  }
  return e;
}

void main() {
  vec2 p = gl_FragCoord.xy / uDpr;
  p.y = uRes.y - p.y;                 // y down, from the strip's top
  float edge = edgeAt(p.x);
  float d = p.y - edge;               // negative inside the ink
  float alpha = 1.0 - smoothstep(-0.8, 0.8, d);
  if (alpha <= 0.0) { gl_FragColor = vec4(0.0); return; }

  // The surface's slope, for a rim that reads as a lit, wet curve rather
  // than a flat cut-out: where the edge faces down it catches the light.
  float slope = (edgeAt(p.x + 1.5) - edgeAt(p.x - 1.5)) / 3.0;
  float facing = 1.0 / sqrt(1.0 + slope * slope);     // 1 flat, less on steep flanks
  float band = 1.0 - smoothstep(-7.0, 0.0, d);       // 1 deep inside … 0 at the edge
  float rim = (1.0 - band) * facing;
  vec3 col = mix(uInk, uGloss, rim * 0.5);
  gl_FragColor = vec4(col * alpha, alpha);
}
`,n=(e,t,n)=>Math.min(n,Math.max(t,e)),r=(e,t,n,r)=>e+(t-e)*(1-Math.exp(-n*r));function i(e){let t=e.match(/[\d.]+/g);return!t||t.length<3?[.05,.06,.09]:[Number(t[0])/255,Number(t[1])/255,Number(t[2])/255]}function a(a){let{canvas:o,sheet:s,overlap:c}=a,l=a.paint??s,u=o.getContext(`webgl`,{alpha:!0,premultipliedAlpha:!0,antialias:!1}),d={start(){},stop(){},destroy(){},setPointer(){},setHover(){},supported:!1};if(!u)return d;let f=(e,t)=>{let n=u.createShader(e);return n?(u.shaderSource(n,t),u.compileShader(n),u.getShaderParameter(n,u.COMPILE_STATUS)?n:(console.error(`[menu-edge]`,u.getShaderInfoLog(n)),u.deleteShader(n),null)):null},p=f(u.VERTEX_SHADER,`
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`),m=f(u.FRAGMENT_SHADER,t),h=u.createProgram();if(!p||!m||!h)return d;if(u.attachShader(h,p),u.attachShader(h,m),u.linkProgram(h),!u.getProgramParameter(h,u.LINK_STATUS))return console.error(`[menu-edge]`,u.getProgramInfoLog(h)),d;u.useProgram(h);let g=u.createBuffer();u.bindBuffer(u.ARRAY_BUFFER,g),u.bufferData(u.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),u.STATIC_DRAW);let _=u.getAttribLocation(h,`aPos`);u.enableVertexAttribArray(_),u.vertexAttribPointer(_,2,u.FLOAT,!1,0,0),u.enable(u.BLEND),u.blendFunc(u.ONE,u.ONE_MINUS_SRC_ALPHA);let v=e=>u.getUniformLocation(h,e),y=v(`uRes`),b=v(`uDpr`),x=v(`uTime`),S=v(`uTop`),C=v(`uStretch`),w=v(`uInk`),T=v(`uGloss`),E=v(`uMound`),D=v(`uSwell`),O=v(`uRipples`),k=new Float32Array(18),A=0,j=0,M=1,N=0,P=!1,F=0,I=0,L=NaN,R=0,z={x:0,y:0,active:!1,lastX:0,lastY:0},B=null,V={x:0,h:0,w:120},H={x:0,h:0,w:150},U=Array.from({length:e},()=>({x:0,age:0,amp:0})),W=0,G=NaN,K=()=>c+14,q=()=>{let e=o.getBoundingClientRect();A=Math.max(1,e.width),j=Math.max(1,e.height),M=Math.min(window.devicePixelRatio||1,1.5),o.width=Math.round(A*M),o.height=Math.round(j*M),u.viewport(0,0,o.width,o.height),u.uniform2f(y,A,j),u.uniform1f(b,M)},J=()=>{let e=i(getComputedStyle(l).backgroundColor);if(u.uniform3f(w,e[0],e[1],e[2]),.2126*e[0]+.7152*e[1]+.0722*e[2]<.5){let t=i(getComputedStyle(document.body).backgroundColor);u.uniform3f(T,e[0]*.55+t[0]*.45,e[1]*.55+t[1]*.45,e[2]*.55+t[2]*.45)}else u.uniform3f(T,e[0]*.8,e[1]*.81,e[2]*.83)},Y=(t,n)=>{let r=U[W];W=(W+1)%e,r.x=t,r.age=0,r.amp=n},ee=e=>{let t=s.getBoundingClientRect().bottom,i=Number.isNaN(L)?0:(t-L)/Math.max(e,.001);L=t,R=r(R,i,14,e);let a=1+n(-R/1600,0,1),o=z.active?1-n(Math.abs(z.y-K())/170,0,1):0,c=o*o*30;if(V.h=r(V.h,c,9,e),V.x=V.h>.5?r(V.x,z.x,12,e):z.x,z.active&&o>.15){Number.isNaN(G)&&(G=z.x);let e=z.x-G;Math.abs(e)>48&&(Y(z.x,n(Math.abs(e)/6,5,14)*o),G=z.x)}else G=NaN;for(let t of U)t.amp<=0||(t.age+=e,t.age>4&&(t.amp=0));B===null?H.h=r(H.h,0,7,e):(H.x=H.h>.5?r(H.x,B,10,e):B,H.h=r(H.h,16,7,e)),u.uniform1f(C,a)},X=()=>{for(let t=0;t<e;t++){let e=U[t];k[t*3]=e.x,k[t*3+1]=e.age,k[t*3+2]=e.amp}u.uniform3fv(O,k),u.uniform1f(x,I),u.uniform1f(S,c),u.uniform3f(E,V.x,V.h,V.w),u.uniform3f(D,H.x,H.h,H.w),u.clearColor(0,0,0,0),u.clear(u.COLOR_BUFFER_BIT),u.drawArrays(u.TRIANGLES,0,3)},Z=e=>{if(N=0,!P)return;let t=Math.min(.05,(e-(F||e))/1e3);F=e,I+=t,ee(t),X(),N=requestAnimationFrame(Z)},Q=new ResizeObserver(()=>{q(),P&&X()}),$=(e,t)=>{let n=o.getBoundingClientRect();return{x:e-n.left,y:t-n.top}};return{supported:!0,start(){P||(P=!0,F=0,L=NaN,q(),J(),Q.observe(o),N=requestAnimationFrame(Z))},stop(){P=!1,N&&cancelAnimationFrame(N),N=0,Q.disconnect()},destroy(){this.stop(),u.deleteProgram(h),u.deleteShader(p),u.deleteShader(m),u.deleteBuffer(g)},setPointer(e,t){if(e===null||t===null){z.active=!1;return}let n=$(e,t);z.x=n.x,z.y=n.y,z.active=!0},setHover(e){B=e===null?null:$(e,0).x}}}function o(){let e=document.getElementById(`sw-nav`),t=document.getElementById(`sw-nav-toggle`),n=document.getElementById(`sw-menu`);if(!e||!t||!n)return;let r=document.getElementById(`sw-nav-toggle-label`),i=document.getElementById(`sw-menu-scrim`),o=n.querySelector(`.sw-menu__list`),s=!1,c=!1,l=document.getElementById(`sw-menu-edge`),u=window.matchMedia(`(prefers-reduced-motion: reduce)`).matches,d=l instanceof HTMLCanvasElement&&!u?a({canvas:l,sheet:n,paint:n.querySelector(`.sw-menu__fill`),overlap:parseFloat(getComputedStyle(n).getPropertyValue(`--edge-overlap`))||44}):null;d?.supported||(n.dataset.edge=`static`);let f=0,p=()=>{document.documentElement.style.setProperty(`--sw-nav-h`,`${Math.round(e.getBoundingClientRect().height)}px`)};p();let m=0,h=()=>{m||=requestAnimationFrame(()=>{m=0,p()})};window.addEventListener(`resize`,h,{passive:!0}),document.fonts?.ready&&document.fonts.ready.then(p);let g=t=>{t.target===e&&t.propertyName.startsWith(`padding`)&&p()};e.addEventListener(`transitionend`,g);let _=a=>{if(s=a,e.dataset.menuOpen=String(a),n.dataset.state=a?`open`:`closed`,t.setAttribute(`aria-expanded`,String(a)),r&&(r.textContent=(a?r.dataset.close:r.dataset.open)??``),a?n.removeAttribute(`inert`):n.setAttribute(`inert`,``),i&&(i.dataset.state=a?`open`:`closed`,a?i.removeAttribute(`inert`):i.setAttribute(`inert`,``)),d?.supported&&(window.clearTimeout(f),a?d.start():f=window.setTimeout(()=>d.stop(),800)),document.documentElement.style.overflow=a?`hidden`:``,document.documentElement.dataset.menuOpen=String(a),document.dispatchEvent(new CustomEvent(`sw:menu`,{detail:{open:a}})),a){let e=n.querySelector(`a`);e instanceof HTMLElement&&e.focus()}},v=()=>{let t=window.scrollY>60;t!==c&&(c=t,e.classList.toggle(`is-scrolled`,t))},y=e=>{e.key===`Escape`&&s&&(_(!1),t.focus())},b=e=>{let t=e.target?.closest(`.sw-menu__link`);if(!(t instanceof HTMLElement))return;let n=t.querySelector(`.sw-menu__label`)?.getBoundingClientRect()??t.getBoundingClientRect();d?.setHover(n.left+n.width/2)},x=e=>{let t=e.relatedTarget;o&&t&&o.contains(t)||d?.setHover(null)},S=e=>{s&&d?.setPointer(e.clientX,e.clientY)},C=()=>d?.setPointer(null,null);t.addEventListener(`click`,()=>_(!s)),i?.addEventListener(`click`,()=>_(!1)),o?.addEventListener(`pointerover`,b),o?.addEventListener(`pointerout`,x),window.addEventListener(`pointermove`,S,{passive:!0}),document.addEventListener(`mouseleave`,C),window.addEventListener(`scroll`,v,{passive:!0}),document.addEventListener(`keydown`,y),v(),document.addEventListener(`astro:before-swap`,()=>{window.removeEventListener(`scroll`,v),window.removeEventListener(`resize`,h),window.removeEventListener(`pointermove`,S),document.removeEventListener(`mouseleave`,C),e.removeEventListener(`transitionend`,g),cancelAnimationFrame(m),document.removeEventListener(`keydown`,y),document.documentElement.style.overflow=``,delete document.documentElement.dataset.menuOpen,window.clearTimeout(f),d?.destroy()},{once:!0})}o(),document.addEventListener(`astro:after-swap`,o);