import{C as e,E as t,F as n,G as r,I as i,K as a,R as o,T as s,U as c,_ as l,a as u,b as d,f,g as p,h as m,j as h,l as g,m as _,n as v,o as y,q as b,s as x,t as S,u as C,v as w,w as T,x as E,y as D,z as O}from"./three.module.Cvl3rfFt.js";import{a as k,c as A,i as j,l as M,n as N,o as P,r as ee,s as te,t as F}from"./base.CvpazvZ4.js";import{a as ne,c as re,o as ie}from"./handoff.28NduvZk.js";var I=class e extends D{constructor(t,i={}){super(t),this.isReflector=!0,this.type=`Reflector`,this.camera=new T;let o=this,l=i.color===void 0?new g(8355711):new g(i.color),u=i.textureWidth||512,d=i.textureHeight||512,f=i.clipBias||0,p=i.shader||e.ReflectorShader,h=i.multisample===void 0?4:i.multisample,_=new s,v=new r,y=new r,x=new r,S=new w,C=new r(0,0,-1),E=new a,D=new r,O=new r,k=new a,A=new w,j=this.camera,M=new b(u,d,{samples:h,type:m}),N=new n({name:p.name===void 0?`unspecified`:p.name,uniforms:c.clone(p.uniforms),fragmentShader:p.fragmentShader,vertexShader:p.vertexShader});N.uniforms.tDiffuse.value=M.texture,N.uniforms.color.value=l,N.uniforms.textureMatrix.value=A,this.material=N,this.onBeforeRender=function(e,t,n){if(y.setFromMatrixPosition(o.matrixWorld),x.setFromMatrixPosition(n.matrixWorld),S.extractRotation(o.matrixWorld),v.set(0,0,1),v.applyMatrix4(S),D.subVectors(y,x),D.dot(v)>0)return;D.reflect(v).negate(),D.add(y),S.extractRotation(n.matrixWorld),C.set(0,0,-1),C.applyMatrix4(S),C.add(x),O.subVectors(y,C),O.reflect(v).negate(),O.add(y),j.position.copy(D),j.up.set(0,1,0),j.up.applyMatrix4(S),j.up.reflect(v),j.lookAt(O),j.far=n.far,j.updateMatrixWorld(),j.projectionMatrix.copy(n.projectionMatrix),A.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),A.multiply(j.projectionMatrix),A.multiply(j.matrixWorldInverse),A.multiply(o.matrixWorld),_.setFromNormalAndCoplanarPoint(v,y),_.applyMatrix4(j.matrixWorldInverse),E.set(_.normal.x,_.normal.y,_.normal.z,_.constant);let r=j.projectionMatrix;k.x=(Math.sign(E.x)+r.elements[8])/r.elements[0],k.y=(Math.sign(E.y)+r.elements[9])/r.elements[5],k.z=-1,k.w=(1+r.elements[10])/r.elements[14],E.multiplyScalar(2/E.dot(k)),r.elements[2]=E.x,r.elements[6]=E.y,r.elements[10]=E.z+1-f,r.elements[14]=E.w,o.visible=!1;let i=e.getRenderTarget(),a=e.xr.enabled,s=e.shadowMap.autoUpdate;e.xr.enabled=!1,e.shadowMap.autoUpdate=!1,e.setRenderTarget(M),e.state.buffers.depth.setMask(!0),e.autoClear===!1&&e.clear(),e.render(t,j),e.xr.enabled=a,e.shadowMap.autoUpdate=s,e.setRenderTarget(i);let c=n.viewport;c!==void 0&&e.state.viewport(c),o.visible=!0},this.getRenderTarget=function(){return M},this.dispose=function(){M.dispose(),o.material.dispose()}}};I.ReflectorShader={name:`ReflectorShader`,uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null}},vertexShader:`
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

		}`};var ae=7,oe=2.35,L=-2.1;function R(a,s,c=`grau`){return P(a,s,({scene:a,camera:s,renderer:m,mouse:b,active:T})=>{s.position.set(0,-.2,7.2),s.lookAt(0,.5,0),a.environment=new e(m).fromScene(new M,.04).texture,a.add(new S(16777215,.15));let P=A(16);P.position.set(0,oe,0),a.add(P);let R=c!==`grau`;if(R){a.background=new g(263173);let e=new I(new t(40,20),{textureWidth:1024,textureHeight:512,color:new g(9079434)});e.rotation.x=-Math.PI/2,e.position.y=-2.11,a.add(e);let r=new D(new t(40,20),new d({color:263173,transparent:!0,opacity:.72}));r.rotation.x=-Math.PI/2,r.position.y=L,a.add(r);let i=new D(new t(30,12),new n({transparent:!0,depthWrite:!1,blending:2,uniforms:{uC:{value:F}},vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,fragmentShader:`uniform vec3 uC; varying vec2 vUv; void main(){ vec2 d=(vUv-vec2(0.5,0.62))*vec2(1.0,2.2); float g=exp(-dot(d,d)*7.0); gl_FragColor=vec4(uC*g*0.10,1.0);}`}));i.position.set(0,.8,-6),a.add(i)}else{let e=new D(new t(40,20),new E({color:328966,roughness:.55,metalness:.3}));e.rotation.x=-Math.PI/2,e.position.y=L,a.add(e)}let z=null;if(c===`led`){z=new n({uniforms:{uTime:{value:0},uA:{value:F},uW:{value:N}},vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,fragmentShader:`
          uniform float uTime; uniform vec3 uA; uniform vec3 uW; varying vec2 vUv;
          void main(){
            vec2 grid = vec2(96.0, 30.0);
            vec2 cell = floor(vUv * grid) / grid;
            vec2 f = fract(vUv * grid) - 0.5;
            float dotm = smoothstep(0.42, 0.25, length(f));
            float w1 = sin(cell.x * 9.0 - uTime * 0.6 + sin(cell.y * 4.0 + uTime * 0.3) * 1.5);
            float w2 = sin(cell.x * 3.0 + cell.y * 6.0 + uTime * 0.4);
            float lvl = smoothstep(0.2, 1.0, w1 * 0.6 + w2 * 0.4);
            float scan = smoothstep(0.985, 1.0, sin(cell.y * 30.0 - uTime * 2.0));
            vec3 c = mix(uA, uW, scan) * (0.05 + lvl * 0.32 + scan * 0.25);
            float edge = smoothstep(0.0, 0.03, vUv.x) * smoothstep(1.0, 0.97, vUv.x);
            gl_FragColor = vec4(c * dotm * edge, 1.0);
          }`});let e=new D(new t(16,5),z);e.position.set(0,.45,-3.2),a.add(e)}let B=[];if(c===`publikum`){let e=new d({color:65794}),t=new y(.2,.7,4,10),n=new i(.13,12,10),o=new y(.032,.5,3,6),s=new p(t,e,70),c=new p(n,e,70),l=new p(o,e,70),u=(e,t)=>e+Math.random()*(t-e),m=[],g=[],_=[],v=[],b=new w;for(let e=0;e<70;e++){let e=u(2.2,4.6),t=u(-7,7)*(1+(e-2.2)*.08),n=u(.9,1.1),i=L+.55*n+.35;m.push(new w().compose(new r(t,i,e),new h,new r(1,n,1))),g.push(b.clone().makeTranslation(t,i+.65*n,e));let a=Math.random()<.22,o=Math.random()<.5?-1:1,s=new h().setFromEuler(new f(0,0,o*u(.15,.5)));_.push(a?new w().compose(new r(t+o*.22,i+.85*n,e),s,new r(1,1,1)):new w().makeScale(0,0,0)),v.push(Math.random()*Math.PI*2)}[[s,m],[c,g],[l,_]].forEach(([e,t])=>{let n=e;t.forEach((e,t)=>n.setMatrixAt(t,e)),n.frustumCulled=!1,a.add(n),B.push({m:n,base:t,ph:v})})}let V=new E({color:1710878,metalness:.6,roughness:.4}),H=new C(.07,1,1,48,1,!0);H.translate(0,-.5,0);let U=[];for(let e=0;e<ae;e++){let n=(e-3)*1.45,i=e%2==0?F:N,o=new _;o.position.set(n,2.0500000000000003,0),a.add(o);let s=new D(new v(.42,.14,.34),V);s.position.y=.06,o.add(s);let c=new _;o.add(c);let l=new D(new C(.17,.2,.42,24),V);l.position.y=.05,c.add(l);let u=new d({color:i.clone().multiplyScalar(2.2)}),f=new D(new x(.15,24),u);f.rotation.x=Math.PI/2,f.position.y=-.17,c.add(f);let p=ee(i,.9),m=new D(H,p);m.position.y=-.17,c.add(m);let h=new D(new t(2.6,2.6),te(i,.5));h.rotation.x=-Math.PI/2,h.position.y=-2.0900000000000003,a.add(h),U.push({pivot:o,head:c,beam:m,beamMat:p,pool:h,lens:u,cur:new r(n,L,0),color:i})}let se=new r(18,7,6),ce=k(R?1400:900,se);a.add(ce);let le=(()=>{let e=document.createElement(`canvas`);e.width=e.height=128;let t=e.getContext(`2d`),n=t.createRadialGradient(64,64,0,64,64,64);return n.addColorStop(0,`rgba(255,250,235,1)`),n.addColorStop(.18,`rgba(255,236,190,1)`),n.addColorStop(.33,`rgba(240,168,48,0.75)`),n.addColorStop(.6,`rgba(240,168,48,0.18)`),n.addColorStop(1,`rgba(240,168,48,0)`),t.fillStyle=n,t.fillRect(0,0,128,128),new u(e)})(),W=new o(new O({map:le,blending:2,depthWrite:!1,transparent:!0,toneMapped:!1})),G=.11,K=new r(1.6,-.6,2.4);W.position.copy(K),a.add(W);let q={x:0,y:0,r:0,at:0},ue={},J=new r,Y=new r,X=new r,de=(e,t)=>t.height/(2*e*Math.tan(l.degToRad(s.fov/2))),fe=new r(0,-1,0),Z=new r,Q=new r,pe=new r,$=0;return(e,t)=>{$+=(+!!T()-$)*(1-Math.exp(-t*2));let n=b.x*7,r=-b.y*3+1;U.forEach((i,a)=>{let o=e*.55+a*.6,s=Math.sin(e*.35)*.9;Q.set(i.pivot.position.x*(1+s)*.8+Math.sin(o)*1.6,L,Math.cos(o*.8)*1.6+1.2),pe.set(n+(a-3)*.35,L,r),Q.lerp(pe,$*.85),i.cur.lerp(Q,1-Math.exp(-t*2.4)),Z.copy(i.cur).sub(i.pivot.position);let c=Z.length();i.head.quaternion.setFromUnitVectors(fe,Z.normalize());let l=.38+.1*Math.sin(e*.5+a);i.beam.scale.set(l*c*.42,c*1.15,l*c*.42),i.beamMat.uniforms.uTime.value=e;let u=.75+.35*Math.max(0,Math.sin(e*1.3-a*.9));i.beamMat.uniforms.uIntensity.value=u,i.pool.material.uniforms.uIntensity.value=u*.9,i.pool.position.set(i.cur.x,-2.0900000000000003,i.cur.z);let d=.6+l*c*.18;i.pool.scale.set(d,d,1)}),j(ce,se,t),s.position.x=b.x*.4,s.lookAt(0,.5,0),s.updateMatrixWorld(),z&&(z.uniforms.uTime.value=e),B.forEach(({m:t,base:n,ph:r})=>{let i=new w;n.forEach((n,a)=>{i.copy(n).premultiply(new w().makeTranslation(0,Math.max(0,Math.sin(e*4.2+r[a]))*.05,0)),t.setMatrixAt(a,i)}),t.instanceMatrix.needsUpdate=!0});let i=m.domElement.getBoundingClientRect(),a=Math.max(1,window.innerHeight),o=re(window.scrollY/a),c=window.__heroDropletArc;if(s.getWorldDirection(X),o>0&&c&&!Number.isNaN(c.x)&&i.height>=1){let e=ne(c,window.scrollY,a,ue);if(ie(e.yMax,c.panelBottom)>=1)W.visible=!1;else{W.visible=!0,J.set((e.x-i.left)/i.width*2-1,-((e.y-window.scrollY-i.top)/i.height)*2+1,.5),J.unproject(s),Y.copy(J).sub(s.position).normalize();let t=K.clone().sub(s.position).dot(X);W.position.copy(s.position).addScaledVector(Y,t/Y.dot(X));let n=e.r/de(t,i);W.scale.set(n*6,n*6*e.squash,1)}}else{W.visible=!0,W.position.set(K.x+Math.sin(e*.7)*.35+b.x*.3,K.y+Math.sin(e*1.1)*.18,K.z);let t=1+.06*Math.sin(e*9)*Math.sin(e*3.3);if(W.scale.set(G*6*t,G*6*t,1),i.height>=1){J.copy(W.position).project(s);let e=W.position.clone().sub(s.position).dot(X);q.x=i.left+(J.x+1)/2*i.width,q.y=i.top+(1-J.y)/2*i.height,q.r=G*de(e,i),q.at=performance.now(),window.__heroDroplet=q}}}})}export{R as mountStrahlen};