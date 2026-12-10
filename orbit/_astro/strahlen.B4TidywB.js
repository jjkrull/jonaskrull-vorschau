import{C as e,E as t,F as n,G as r,I as i,K as a,R as o,T as s,U as c,_ as l,a as u,b as d,f,g as p,h as m,j as h,l as g,m as _,n as v,o as y,q as b,s as x,t as S,u as C,v as w,w as T,x as E,y as D,z as O}from"./three.module.Cvl3rfFt.js";import{a as k,l as A,n as j,o as M,r as N,s as ee,t as te,u as ne}from"./base.BMsLNjkC.js";import{a as re,c as ie,o as ae}from"./handoff.28NduvZk.js";var oe=class e extends D{constructor(t,i={}){super(t),this.isReflector=!0,this.type=`Reflector`,this.camera=new T;let o=this,l=i.color===void 0?new g(8355711):new g(i.color),u=i.textureWidth||512,d=i.textureHeight||512,f=i.clipBias||0,p=i.shader||e.ReflectorShader,h=i.multisample===void 0?4:i.multisample,_=new s,v=new r,y=new r,x=new r,S=new w,C=new r(0,0,-1),E=new a,D=new r,O=new r,k=new a,A=new w,j=this.camera,M=new b(u,d,{samples:h,type:m}),N=new n({name:p.name===void 0?`unspecified`:p.name,uniforms:c.clone(p.uniforms),fragmentShader:p.fragmentShader,vertexShader:p.vertexShader});N.uniforms.tDiffuse.value=M.texture,N.uniforms.color.value=l,N.uniforms.textureMatrix.value=A,this.material=N,this.onBeforeRender=function(e,t,n){if(y.setFromMatrixPosition(o.matrixWorld),x.setFromMatrixPosition(n.matrixWorld),S.extractRotation(o.matrixWorld),v.set(0,0,1),v.applyMatrix4(S),D.subVectors(y,x),D.dot(v)>0)return;D.reflect(v).negate(),D.add(y),S.extractRotation(n.matrixWorld),C.set(0,0,-1),C.applyMatrix4(S),C.add(x),O.subVectors(y,C),O.reflect(v).negate(),O.add(y),j.position.copy(D),j.up.set(0,1,0),j.up.applyMatrix4(S),j.up.reflect(v),j.lookAt(O),j.far=n.far,j.updateMatrixWorld(),j.projectionMatrix.copy(n.projectionMatrix),A.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),A.multiply(j.projectionMatrix),A.multiply(j.matrixWorldInverse),A.multiply(o.matrixWorld),_.setFromNormalAndCoplanarPoint(v,y),_.applyMatrix4(j.matrixWorldInverse),E.set(_.normal.x,_.normal.y,_.normal.z,_.constant);let r=j.projectionMatrix;k.x=(Math.sign(E.x)+r.elements[8])/r.elements[0],k.y=(Math.sign(E.y)+r.elements[9])/r.elements[5],k.z=-1,k.w=(1+r.elements[10])/r.elements[14],E.multiplyScalar(2/E.dot(k)),r.elements[2]=E.x,r.elements[6]=E.y,r.elements[10]=E.z+1-f,r.elements[14]=E.w,o.visible=!1;let i=e.getRenderTarget(),a=e.xr.enabled,s=e.shadowMap.autoUpdate;e.xr.enabled=!1,e.shadowMap.autoUpdate=!1,e.setRenderTarget(M),e.state.buffers.depth.setMask(!0),e.autoClear===!1&&e.clear(),e.render(t,j),e.xr.enabled=a,e.shadowMap.autoUpdate=s,e.setRenderTarget(i);let c=n.viewport;c!==void 0&&e.state.viewport(c),o.visible=!0},this.getRenderTarget=function(){return M},this.dispose=function(){M.dispose(),o.material.dispose()}}};oe.ReflectorShader={name:`ReflectorShader`,uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null}},vertexShader:`
		uniform mat4 textureMatrix;
		varying vec4 vUv;

		#include <common>
		#include <logdepthbuf_pars_vertex>

		void main() {

			vUv = textureMatrix * vec4( position, 1.0 );

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

			#include <logdepthbuf_vertex>

		}`,fragmentShader:`
		uniform vec3 color;
		uniform sampler2D tDiffuse;
		varying vec4 vUv;

		#include <logdepthbuf_pars_fragment>

		float blendOverlay( float base, float blend ) {

			return( base < 0.5 ? ( 2.0 * base * blend ) : ( 1.0 - 2.0 * ( 1.0 - base ) * ( 1.0 - blend ) ) );

		}

		vec3 blendOverlay( vec3 base, vec3 blend ) {

			return vec3( blendOverlay( base.r, blend.r ), blendOverlay( base.g, blend.g ), blendOverlay( base.b, blend.b ) );

		}

		void main() {

			#include <logdepthbuf_fragment>

			vec4 base = texture2DProj( tDiffuse, vUv );
			gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );

			#include <tonemapping_fragment>
			#include <colorspace_fragment>

		}`};var P=new g(.32,.13,1),se=new g(`#b9a2ff`),ce=19,le=1.45,ue=2.35,F=-2.1,I=`
  float gHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float gNoise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(gHash(i), gHash(i + vec2(1, 0)), f.x), mix(gHash(i + vec2(0, 1)), gHash(i + vec2(1, 1)), f.x), f.y);
  }
  float gobo(float g, vec2 p, float rot) {
    if (g < 0.5) return 1.0;
    float r = length(p);
    float a = atan(p.y, p.x) + rot;
    if (g < 1.5) {
      float s = smoothstep(0.15, 0.45, sin(a * 6.0));
      return max(s, 1.0 - smoothstep(0.12, 0.18, r));
    }
    if (g < 2.5) {
      float seg = 6.2831853 / 8.0;
      float ca = mod(a, seg) - seg * 0.5;
      vec2 q = vec2(r * sin(ca), r * cos(ca) - 0.62);
      float ring = 1.0 - smoothstep(0.15, 0.21, length(q));
      return max(ring, 1.0 - smoothstep(0.17, 0.23, r));
    }
    vec2 rp = vec2(cos(rot) * p.x - sin(rot) * p.y, sin(rot) * p.x + cos(rot) * p.y);
    return smoothstep(0.48, 0.56, gNoise(rp * 3.2 + 7.0));
  }`;function de(e){return new n({transparent:!0,depthWrite:!1,blending:2,side:2,uniforms:{uColor:{value:e.clone()},uIntensity:{value:1},uTime:{value:0},uGobo:{value:0},uRot:{value:0}},vertexShader:`
      varying float vLen; varying vec3 vNormalV; varying vec3 vViewDir; varying vec3 vWorld; varying vec2 vUv;
      void main() {
        vLen = -position.y; vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * mv;
      }`,fragmentShader:`
      uniform vec3 uColor; uniform float uIntensity; uniform float uTime; uniform float uGobo; uniform float uRot;
      varying float vLen; varying vec3 vNormalV; varying vec3 vViewDir; varying vec3 vWorld; varying vec2 vUv;
      ${I}
      float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      float noise(vec3 p) {
        vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
      }
      void main() {
        float facing = abs(dot(normalize(vNormalV), normalize(vViewDir)));
        float edge = pow(facing, 1.6);
        float fall = pow(1.0 - clamp(vLen, 0.0, 1.0), 1.1);
        float core = smoothstep(0.12, 0.0, vLen) * 1.5;
        float haze = 0.6 + 0.4 * noise(vWorld * 1.3 + vec3(0.0, -uTime * 0.25, uTime * 0.15));
        // Gobo im Dunst: einzelne Schäfte rund um den Kegel
        float ang = vUv.x * 6.2831853;
        float shaft = gobo(uGobo, vec2(cos(ang), sin(ang)) * 0.62, uRot);
        float g = uGobo > 0.5 ? 0.08 + 1.5 * shaft : 1.0;
        float a = (edge * fall * haze * g + core * edge) * uIntensity;
        gl_FragColor = vec4(uColor * a, a);
      }`})}function fe(e){return new n({transparent:!0,depthWrite:!1,blending:2,uniforms:{uColor:{value:e.clone()},uIntensity:{value:.6},uGobo:{value:0},uRot:{value:0}},vertexShader:`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,fragmentShader:`
      uniform vec3 uColor; uniform float uIntensity; uniform float uGobo; uniform float uRot; varying vec2 vUv;
      ${I}
      void main(){
        vec2 p = (vUv - 0.5) * 2.0; float d = length(p);
        float a;
        if (uGobo < 0.5) { a = smoothstep(1.0, 0.0, d); a *= a; }
        else { a = (1.0 - smoothstep(0.82, 0.95, d)) * (0.07 + 1.3 * gobo(uGobo, p / 0.9, uRot)); }
        a *= uIntensity;
        gl_FragColor = vec4(uColor * a, a);
      }`})}function pe(e){let t=document.createElement(`canvas`);t.width=t.height=256;let n=t.getContext(`2d`),r=n.createRadialGradient(128,128,40,128,128,128);r.addColorStop(0,`${e}55`),r.addColorStop(1,`${e}00`),n.fillStyle=r,n.fillRect(0,0,256,256),n.fillStyle=`#ffffff`,n.shadowColor=e,n.shadowBlur=14;let i=52.7;for(let e=0;e<8;e++){let t=e/8*Math.PI*2;n.beginPath(),n.arc(128+Math.cos(t)*i,128+Math.sin(t)*i,15,0,Math.PI*2),n.fill()}return n.beginPath(),n.arc(128,128,17,0,Math.PI*2),n.fill(),new u(t)}function me(){let e=document.createElement(`canvas`);e.width=e.height=256;let t=e.getContext(`2d`),n=t.createRadialGradient(128,128,96,128,128,128);n.addColorStop(0,`rgba(220,225,255,0.25)`),n.addColorStop(1,`rgba(220,225,255,0)`),t.fillStyle=n,t.fillRect(0,0,256,256);let r=t.createRadialGradient(128,128,0,128,128,102);return r.addColorStop(0,`rgba(255,255,255,1)`),r.addColorStop(.9,`rgba(240,242,255,0.92)`),r.addColorStop(1,`rgba(240,242,255,0)`),t.fillStyle=r,t.beginPath(),t.arc(128,128,102,0,Math.PI*2),t.fill(),new u(e)}function he(){let e=document.createElement(`canvas`);e.width=e.height=128;let t=e.getContext(`2d`),n=t.createRadialGradient(64,64,0,64,64,64);return n.addColorStop(0,`rgba(255,250,235,1)`),n.addColorStop(.18,`rgba(255,236,190,1)`),n.addColorStop(.33,`rgba(240,168,48,0.75)`),n.addColorStop(.6,`rgba(240,168,48,0.18)`),n.addColorStop(1,`rgba(240,168,48,0)`),t.fillStyle=n,t.fillRect(0,0,128,128),new u(e)}function ge(a,s,c={}){let u=c.bg??`grau`,m=c.palette===`kongo`,b=c.traveller??`punkt`;return ee(a,s,({scene:c,camera:T,renderer:ee,mouse:I,active:ge})=>{T.position.set(0,-.2,7.2),T.lookAt(0,.5,0),c.environment=new e(ee).fromScene(new ne,.04).texture,c.add(new S(16777215,.15));let _e=A(35.55);_e.position.set(0,ue,0),c.add(_e);let ve=m?P:te,ye=u!==`grau`;if(ye){c.background=new g(m?262921:263173);let e=new oe(new t(60,20),{textureWidth:1024,textureHeight:512,color:new g(9079434)});e.rotation.x=-Math.PI/2,e.position.y=-2.11,c.add(e);let r=new D(new t(60,20),new d({color:m?262921:263173,transparent:!0,opacity:.72}));r.rotation.x=-Math.PI/2,r.position.y=F,c.add(r);let i=new D(new t(50,12),new n({transparent:!0,depthWrite:!1,blending:2,uniforms:{uC:{value:ve}},vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,fragmentShader:`uniform vec3 uC; varying vec2 vUv; void main(){ vec2 d=(vUv-vec2(0.5,0.62))*vec2(0.7,2.2); float g=exp(-dot(d,d)*7.0); gl_FragColor=vec4(uC*g*0.12,1.0);}`}));i.position.set(0,.8,-6),c.add(i)}else{let e=new D(new t(60,20),new E({color:328966,roughness:.55,metalness:.3}));e.rotation.x=-Math.PI/2,e.position.y=F,c.add(e)}let L=null;if(u===`led`){L=new n({uniforms:{uTime:{value:0},uA:{value:ve},uW:{value:m?se:N}},vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,fragmentShader:`
          uniform float uTime; uniform vec3 uA; uniform vec3 uW; varying vec2 vUv;
          void main(){
            vec2 grid = vec2(180.0, 30.0);
            vec2 cell = floor(vUv * grid) / grid;
            vec2 f = fract(vUv * grid) - 0.5;
            float dotm = smoothstep(0.42, 0.25, length(f));
            float w1 = sin(cell.x * 17.0 - uTime * 0.6 + sin(cell.y * 4.0 + uTime * 0.3) * 1.5);
            float w2 = sin(cell.x * 6.0 + cell.y * 6.0 + uTime * 0.4);
            float lvl = smoothstep(0.2, 1.0, w1 * 0.6 + w2 * 0.4);
            float scan = smoothstep(0.985, 1.0, sin(cell.y * 30.0 - uTime * 2.0));
            vec3 c = mix(uA, uW, scan) * (0.05 + lvl * 0.32 + scan * 0.25);
            float edge = smoothstep(0.0, 0.02, vUv.x) * smoothstep(1.0, 0.98, vUv.x);
            gl_FragColor = vec4(c * dotm * edge, 1.0);
          }`});let e=new D(new t(30,5),L);e.position.set(0,.45,-3.2),c.add(e)}let be=[];if(u===`publikum`){let e=new d({color:65794}),t=new p(new y(.2,.7,4,10),e,150),n=new p(new i(.13,12,10),e,150),a=new p(new y(.032,.5,3,6),e,150),o=(e,t)=>e+Math.random()*(t-e),s=[],l=[],u=[],m=[];for(let e=0;e<150;e++){let e=o(2.2,4.6),t=o(-15,15),n=o(.9,1.1),i=F+.55*n+.35;s.push(new w().compose(new r(t,i,e),new h,new r(1,n,1))),l.push(new w().makeTranslation(t,i+.65*n,e));let a=Math.random()<.22,c=Math.random()<.5?-1:1,d=new h().setFromEuler(new f(0,0,c*o(.15,.5)));u.push(a?new w().compose(new r(t+c*.22,i+.85*n,e),d,new r(1,1,1)):new w().makeScale(0,0,0)),m.push(Math.random()*Math.PI*2)}[[t,s],[n,l],[a,u]].forEach(([e,t])=>{t.forEach((t,n)=>e.setMatrixAt(n,t)),e.frustumCulled=!1,c.add(e),be.push({m:e,base:t,ph:m})})}let xe=new E({color:1710878,metalness:.6,roughness:.4}),Se=new C(.07,1,1,64,1,!0);Se.translate(0,-.5,0);let Ce=m?e=>e%2==0?P:e%4==1?se:j:e=>e%2==0?te:N,we=e=>e===P?1.7:1,R=[];for(let e=0;e<ce;e++){let n=(e-9)*le,i=Ce(e),a=new _;a.position.set(n,2.0500000000000003,0),c.add(a);let o=new D(new v(.42,.14,.34),xe);o.position.y=.06,a.add(o);let s=new _;a.add(s);let l=new D(new C(.17,.2,.42,24),xe);l.position.y=.05,s.add(l);let u=new d({color:i.clone().multiplyScalar(2.2),toneMapped:!1}),f=new D(new x(.15,24),u);f.rotation.x=Math.PI/2,f.position.y=-.17,s.add(f);let p=de(i),m=new D(Se,p);m.position.y=-.17,s.add(m);let h=fe(i),g=new D(new t(2.6,2.6),h);g.rotation.x=-Math.PI/2,g.position.y=-2.0900000000000003,c.add(g),R.push({pivot:a,head:s,beam:m,beamMat:p,pool:g,poolMat:h,lens:u,cur:new r(n,F,1),color:i,gobo:0,rot:0,spin:.5,flash:0})}let Te=new r(34,7,6),Ee=M(ye?2600:1600,Te,m?new g(`#a59cd8`):void 0);c.add(Ee);let z=-1e9,De=!1,Oe=e=>{z=e;let t=[1,2,3,0,2][Math.floor(Math.random()*5)],n=Math.random()<.4,r=(Math.random()<.5?-1:1)*(.3+Math.random()*.7);R.forEach((e,i)=>{e.gobo=n&&i%2?0:t,e.spin=i%2?-r:r,e.flash=.6})},B=document.createElement(`div`);B.textContent=`Klick auf einen Scheinwerfer: Gobo wechseln`,Object.assign(B.style,{position:`absolute`,top:`14px`,right:`18px`,zIndex:`3`,padding:`6px 12px`,borderRadius:`999px`,font:`500 12px/1.2 ui-sans-serif, system-ui, sans-serif`,color:`#e8e4ff`,background:`rgb(20 16 40 / 0.55)`,border:`1px solid rgb(255 255 255 / 0.12)`,backdropFilter:`blur(6px)`,transition:`opacity .6s`,opacity:`0`,pointerEvents:`none`}),a.appendChild(B),setTimeout(()=>{De||(B.style.opacity=`1`)},1500);let ke=new r,Ae=(e,t)=>{let n=s.getBoundingClientRect(),r=-1,i=46;return R.forEach((a,o)=>{a.head.getWorldPosition(ke).project(T);let s=Math.hypot(n.left+(ke.x+1)/2*n.width-e,n.top+(1-ke.y)/2*n.height-t);s<i&&(i=s,r=o)}),r},V=-1,je=0,Me=e=>{let t=a.getBoundingClientRect();return e.clientX>=t.left&&e.clientX<=t.right&&e.clientY>=t.top&&e.clientY<=t.bottom},Ne=e=>{if(!s.isConnected)return window.removeEventListener(`pointermove`,Ne);let t=Me(e)?Ae(e.clientX,e.clientY):-1;t!==V&&(V=t,document.documentElement.style.cursor=t>=0?`pointer`:``)},Pe=e=>{if(!s.isConnected)return window.removeEventListener(`click`,Pe);if(!Me(e)||e.target.closest(`a,button,input,textarea,select,[data-proto-switch]`))return;let t=Ae(e.clientX,e.clientY);if(t>=0){let e=R[t];e.gobo=(e.gobo+1)%4,e.flash=1,z=je}else Oe(je);De||(De=!0,B.style.opacity=`0`)};window.addEventListener(`pointermove`,Ne,{passive:!0}),window.addEventListener(`click`,Pe);let H=new o(new O({map:b===`gobo`?pe(m?`#7b5cff`:`#f0a830`):b===`verfolger`?me():he(),color:b===`gobo`?new g(m?`#cdbfff`:`#ffe6b8`):b===`verfolger`?new g(.85,.85,.9):new g(16777215),blending:2,depthWrite:!1,transparent:!0,toneMapped:!1})),U=b===`gobo`?.22:b===`verfolger`?.26:.11,W=b===`gobo`?2/.66:b===`verfolger`?256/102:6,Fe=new r(3.5,5.2,4.6),Ie=de(new g(.82,.85,1));Ie.uniforms.uIntensity.value=.75;let G=new D(new C(.02,1,1,48,1,!0).translate(0,-.5,0),Ie);G.visible=b===`verfolger`,G.position.copy(Fe),c.add(G);let K=U,q=b===`verfolger`?new r(1.4,.35,2):new r(1.6,-.6,2.4);H.position.copy(q),c.add(H);let J={x:0,y:0,r:0,at:0},Le={},Y=new r,X=new r,Z=new r,Re=(e,t)=>t.height/(2*e*Math.tan(l.degToRad(T.fov/2))),ze=new r(0,-1,0),Q=new r,Be=new r,$=new r,Ve=0;return(e,t)=>{je=e,e-z>7&&Oe(e),Ve+=(+!!ge()-Ve)*(1-Math.exp(-t*3)),Y.set(I.x,I.y,.5).unproject(T),X.copy(Y).sub(T.position).normalize(),$.copy(T.position).addScaledVector(X,(1-T.position.z)/X.z),R.forEach((n,r)=>{let i=e*.55+r*.6,a=Math.sin(e*.35)*.5;Be.set(n.pivot.position.x*(1+a*.6)+Math.sin(i)*1.6,F,Math.cos(i*.8)*1.6+1.2),Q.set($.x+(n.pivot.position.x-$.x)*.12,$.y,$.z).sub(n.pivot.position),Q.y>-.15&&(Q.y=-.15);let o=(F-n.pivot.position.y)/Q.y,s=n.pivot.position.x+Q.x*o,c=l.clamp(n.pivot.position.z+Q.z*o,-3,4);Be.lerp(Q.set(s,F,c),Ve*(V===r?1:.85)),n.cur.lerp(Be,1-Math.exp(-t*3.2)),Q.copy(n.cur).sub(n.pivot.position);let u=Q.length();n.head.quaternion.setFromUnitVectors(ze,Q.normalize());let d=(n.gobo?.3:.38)+.08*Math.sin(e*.5+r);n.beam.scale.set(d*u*.42,u*1.15,d*u*.42),n.rot+=t*n.spin,n.flash=Math.max(0,n.flash-t*1.5);let f=(.75+.3*Math.max(0,Math.sin(e*1.3-r*.9))+n.flash*.9+(V===r?.5:0))*we(n.color),p=n.beamMat.uniforms;p.uTime.value=e,p.uIntensity.value=f,p.uGobo.value=n.gobo,p.uRot.value=n.rot;let m=n.poolMat.uniforms;m.uIntensity.value=f*.9,m.uGobo.value=n.gobo,m.uRot.value=n.rot,n.pool.position.set(n.cur.x,-2.0900000000000003,n.cur.z);let h=.6+d*u*.18;n.pool.scale.set(h,h,1),n.lens.color.copy(n.color).multiplyScalar(2.2+n.flash*2+(V===r?1.5:0))}),k(Ee,Te,t),T.position.x=I.x*.4,T.lookAt(0,.5,0),T.updateMatrixWorld(),L&&(L.uniforms.uTime.value=e);let n=new w,r=new w;be.forEach(({m:t,base:i,ph:a})=>{i.forEach((i,o)=>{r.copy(i).premultiply(n.makeTranslation(0,Math.max(0,Math.sin(e*4.2+a[o]))*.05,0)),t.setMatrixAt(o,r)}),t.instanceMatrix.needsUpdate=!0});let i=ee.domElement.getBoundingClientRect(),a=Math.max(1,window.innerHeight),o=ie(window.scrollY/a),s=window.__heroDropletArc;if(T.getWorldDirection(Z),H.material.rotation=b===`gobo`?e*.6:0,o>0&&s&&!Number.isNaN(s.x)&&i.height>=1){let e=re(s,window.scrollY,a,Le);if(ae(e.yMax,s.panelBottom)>=1)H.visible=!1;else{H.visible=!0,Y.set((e.x-i.left)/i.width*2-1,-((e.y-window.scrollY-i.top)/i.height)*2+1,.5),Y.unproject(T),X.copy(Y).sub(T.position).normalize();let t=q.clone().sub(T.position).dot(Z);H.position.copy(T.position).addScaledVector(X,t/X.dot(Z));let n=e.r/Re(t,i);H.scale.set(n*W,n*W*e.squash,1),K=n}}else{H.visible=!0,H.position.set(q.x+Math.sin(e*.7)*.35+I.x*.3,q.y+Math.sin(e*1.1)*.18,q.z);let t=1+.06*Math.sin(e*9)*Math.sin(e*3.3);if(H.scale.set(U*W*t,U*W*t,1),K=U*t,i.height>=1){Y.copy(H.position).project(T);let e=H.position.clone().sub(T.position).dot(Z);J.x=i.left+(Y.x+1)/2*i.width,J.y=i.top+(1-Y.y)/2*i.height,J.r=U*Re(e,i),J.at=performance.now(),window.__heroDroplet=J}}if(b===`verfolger`){G.visible=H.visible,Q.copy(H.position).sub(Fe);let t=Q.length();G.quaternion.setFromUnitVectors(ze,Q.normalize()),G.scale.set(K*1.7,t*2,K*1.7),Ie.uniforms.uTime.value=e}}})}export{ge as mountStrahlen};