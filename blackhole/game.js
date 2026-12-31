import * as T from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {DEF,PEOPLE,LEG,ARM,BEAST,PAW,atlas} from './props.js?v=3';
import {HALF,TEX,LOOK,QUEST,paint,layout,rng} from './maps.js?v=3';
import {snd} from './sound.js?v=3';
import * as NT from './net.js?v=3';
const net=()=>NT.net,peers=NT.peers;
const $=i=>document.getElementById(i),cl=(v,a,b)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t;
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>1&&!matchMedia('(hover:hover)').matches,Qs=new URLSearchParams(location.search);
// ── 규칙 숫자 ──
const GROW=[0,9,11,13,16,19,23,28,34];// 대결에서 단계마다 다시 자라는 시간(초)
const TIME=120,RAD=[.8,1.15,1.6,2.2,3,4.1,5.5,7.2],PTS=[1,2,5,12,26,60,130,260],SHARE=[.16,.2,.25,.29,.36,.42,.48];
const NEW=[['','감과 배추','장독과 호박','자전거와 의자','등불과 돌담','감나무와 경운기','초록 버스와 정자','기와집','큰 기와집'],['','캔과 화분','고깔과 쓰레기통','킥보드와 우체통','가로등과 자판기','자동차와 포차','시내버스와 분수대','가게 건물','높은 빌딩']];
// ── 화면 ──
// nodraw: 그림 없이 규칙과 접속만 검사할 때 쓴다
const rd=Qs.has('nodraw')?{shadowMap:{},setPixelRatio(){},setSize(){},render(){}}:new T.WebGLRenderer({canvas:$('c'),antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:Qs.has('test')});
rd.shadowMap.enabled=true;rd.shadowMap.type=T.PCFSoftShadowMap;rd.toneMapping=T.ACESFilmicToneMapping;rd.toneMappingExposure=1.1;
let pr=Math.min(devicePixelRatio||1,touch?1.6:1.75),fancy=!Qs.has('nodraw');
const S=new T.Scene(),cam=new T.PerspectiveCamera(36,1,.5,260);S.fog=new T.Fog('#fff',40,120);S.background=new T.Color();
const hemi=new T.HemisphereLight('#fff','#777',1.3),sun=new T.DirectionalLight('#fff',4);sun.castShadow=true;sun.shadow.mapSize.setScalar(touch?1536:2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;S.add(hemi,sun,sun.target);
const holeL=new T.PointLight('#a050ff',30,10);S.add(holeL);
const U={uH:{value:[0,1,2,3].map(()=>new T.Vector3())},uK:{value:[0,1,2,3].map(()=>new T.Vector3(.5,.2,.8))},uT:{value:0},uC:{value:new T.Vector4()},uA:{value:1}};
let atl=atlas();
const NOISE=`float h2(vec2 a){return fract(sin(dot(a,vec2(12.98,78.23)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
// 물건 재질: 스스로 빛나는 곳, 잔무늬, 블랙홀을 가리면 비치기
const mat=new T.MeshStandardMaterial({vertexColors:true,map:atl,roughness:.78,metalness:0,side:T.DoubleSide,shadowSide:T.FrontSide});
mat.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float em;varying float vE;varying vec3 vO;varying vec4 vC;').replace('#include <project_vertex>','#include <project_vertex>\nvE=em;vO=position;vC=gl_Position;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vE;varying vec3 vO;varying vec4 vC;uniform vec4 uC;uniform float uA;'+NOISE)
 .replace('#include <color_fragment>',`#include <color_fragment>
  vec2 sp=vC.xy/vC.w-uC.xy;sp.x*=uA;if(vC.w<uC.z-.4&&length(sp)<uC.w){float b=h2(floor(gl_FragCoord.xy)+.5);if(b>.28+.72*smoothstep(uC.w*.75,uC.w,length(sp)))discard;}
  float q=ns(vO.xy*7.+vO.z*5.)*.6+ns(vO.zy*19.+vO.x*13.)*.4;diffuseColor.rgb*=.86+.26*q;`)
 .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vE;')};
// 땅 재질: 구멍, 물, 가까이 보는 잔무늬
const gm=new T.MeshStandardMaterial({roughness:1}),gU={mk:{value:null}};
gm.onBeforeCompile=s=>{Object.assign(s.uniforms,U,gU);
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vW;').replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xz;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vW;uniform vec3 uH[4];uniform vec3 uK[4];uniform float uT;uniform sampler2D mk;float wt;vec3 ge;'+NOISE)
 .replace('#include <map_fragment>',`for(int i=0;i<4;i++)if(uH[i].z>0.&&distance(vW,uH[i].xy)<uH[i].z)discard;
  #include <map_fragment>
  vec4 k=texture2D(mk,vMapUv);float d=ns(vW*9.)*.5+ns(vW*23.)*.35+ns(vW*2.1)*.35;
  diffuseColor.rgb*=.72+.46*d;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.9,1.08,.72),k.g*ns(vW*5.)*.6);
  wt=smoothstep(.42,.6,k.r+(ns(vW*3.+uT*.4)-.5)*.12);
  float w=sin(vW.x*1.9+uT*1.1+sin(vW.y*2.6+uT*.6)*1.4)+sin(vW.x*1.1-vW.y*3.1+uT*.9+sin(vW.x*1.3)*2.);
  vec3 wc=mix(vec3(.10,.33,.36),vec3(.03,.15,.24),smoothstep(.6,1.,k.r));wc+=vec3(1.,.62,.36)*smoothstep(1.15,1.9,w)*.42+vec3(.2,.16,.16)*ns(vW*1.3+uT*.25);
  wc=mix(vec3(.95,.88,.78),wc,smoothstep(.0,.35,wt-.25*step(.5,.0)));diffuseColor.rgb=mix(diffuseColor.rgb,wc,wt);
  ge=vec3(0.);for(int i=0;i<4;i++)if(uH[i].z>0.){float g=1.-smoothstep(uH[i].z,uH[i].z*1.35,distance(vW,uH[i].xy));diffuseColor.rgb=mix(diffuseColor.rgb,uK[i],g*.45);ge+=uK[i]*g*g*.6;}`)
 .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=ge+diffuseColor.rgb*wt*.25;')};
const ground=new T.Mesh(new T.PlaneGeometry(200,200),gm);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;{const u=ground.geometry.attributes.uv,p=ground.geometry.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,p.getX(i)/TEX+.5,p.getY(i)/TEX+.5)}S.add(ground);
// ── 블랙홀(반지름 1로 만들고 키운다) ──
const hv='varying vec2 u;varying vec2 p;void main(){u=uv;p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const COL=[{rim:[2.4,1,2.6],a:[.2,.045,.6],b:[.95,.3,.55],k:[.5,.2,.8],c:'#c79bff'},{rim:[.5,2.3,2.2],a:[.02,.2,.34],b:[.25,.95,.7],k:[.1,.6,.62],c:'#5fe3d6'},{rim:[2.8,1.15,.5],a:[.45,.07,.06],b:[1,.62,.15],k:[.85,.3,.12],c:'#ff9f6e'},{rim:[1.3,2.4,.45],a:[.08,.24,.05],b:[.8,.95,.2],k:[.35,.65,.12],c:'#b9ee66'}];
function makeHole(){const H=new T.Group(),ca={value:new T.Vector3()},cb={value:new T.Vector3()};S.add(H);
const sm=(f,o={})=>new T.ShaderMaterial({uniforms:{uT:U.uT,ca,cb},vertexShader:hv,fragmentShader:'varying vec2 u;varying vec2 p;uniform float uT;uniform vec3 ca;uniform vec3 cb;'+NOISE+f,...o});
const deep=new T.Mesh(new T.CircleGeometry(1.03,72),sm(`void main(){float d=length(p),a=atan(p.y,p.x);float w=pow(abs(.5+.5*sin(a*3.+log(d+.02)*7.+uT*2.2)),2.4),v=pow(abs(.5+.5*sin(a*5.+log(d+.02)*9.+uT*3.)),5.);vec3 c=mix(vec3(.012,.0,.03),ca,w*smoothstep(.1,.75,d))+cb*v*smoothstep(.3,1.,d)*.5;float r=uT*.25;vec2 q=mat2(cos(r),-sin(r),sin(r),cos(r))*p*14.,g=floor(q);c+=step(.95,h2(g))*smoothstep(.4,.0,length(fract(q)-.5))*vec3(1.5,1.4,2.)*smoothstep(.1,.4,d);gl_FragColor=vec4(c,1.);}`));deep.rotation.x=-Math.PI/2;deep.position.y=-1.05;
const well=new T.Mesh(new T.CylinderGeometry(1,1.02,1.05,72,1,true),sm(`void main(){float s=pow(abs(.5+.5*sin(u.x*50.2655+u.y*5.+uT*4.)),3.);vec3 c=mix(ca*.6,cb*1.05,pow(clamp(u.y,0.,1.),2.6));gl_FragColor=vec4(c*(.4+s*.85),1.);}`,{side:T.BackSide}));well.position.y=-.525;
const rim=new T.Mesh(new T.TorusGeometry(1,.026,8,90),new T.MeshBasicMaterial());rim.rotation.x=Math.PI/2;rim.position.y=.02;H.add(deep,well,rim);
const face=new T.Group();face.position.set(0,-.16,-.02);face.rotation.x=-.78;H.add(face);const eyes=[];const bm=c=>new T.MeshBasicMaterial({color:c});
for(const e of[-1,1]){const g=new T.Group();g.position.x=e*.235;const w=new T.Mesh(new T.SphereGeometry(.18,24,16),bm('#fff8ee'));w.scale.set(.85,1.1,.3);const b=new T.Mesh(new T.SphereGeometry(.105,18,12),bm('#1a0f33'));b.scale.set(.9,1.1,.3);b.position.z=.045;const l=new T.Mesh(new T.SphereGeometry(.036,10,8),bm('#fff'));l.position.set(.04,.05,.08);b.add(l);l.position.z=.6*.1;l.scale.z=2;g.add(w,b);face.add(g);eyes.push([g,b])}
const mouth=new T.Mesh(new T.CircleGeometry(.12,24),bm('#ff6f91')),smile=new T.Mesh(new T.TorusGeometry(.1,.02,8,20,Math.PI),bm('#ffb0c8'));mouth.position.set(0,-.27,.05);smile.position.set(0,-.2,.05);smile.rotation.z=Math.PI;face.add(mouth,smile);
const swirl=new T.Group();H.add(swirl);{const m=new T.MeshBasicMaterial({color:new T.Color(1.5,.8,1.9),transparent:true,opacity:.5,blending:T.AdditiveBlending,depthWrite:false});for(let i=0;i<12;i++){const pts=[],d0=1.5+(i%4)*.42;for(let t=0;t<=12;t++){const f=t/12,a=i*.5236+f*1.25,d=d0-(d0-.92)*f;pts.push(new T.Vector3(Math.cos(a)*d,.05+.3*Math.sin(f*2.6)*(.4+i%3*.3),Math.sin(a)*d))}swirl.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),26,.007+.004*(i%3),4),m))}swirl.m=m}
 return{H,rim,eyes,mouth,smile,swirl,col(i){const c=COL[i];rim.material.color.setRGB(...c.rim);swirl.m.color.setRGB(...c.rim.map(v=>v*.65));ca.value.set(...c.a);cb.value.set(...c.b)}}}
const me=makeHole();me.col(0);const swirl=me.swirl,friend=[];let myC=0;
const arrow=new T.Mesh(new T.ConeGeometry(.16,.34,4),new T.MeshBasicMaterial({color:new T.Color(1.3,.85,.12)}));arrow.geometry.rotateX(Math.PI/2);S.add(arrow);
const ring=new T.Mesh(new T.RingGeometry(.93,1,64),new T.MeshBasicMaterial({color:new T.Color(2.2,1.3,2.4),transparent:true,depthWrite:false,side:2}));ring.rotation.x=-Math.PI/2;ring.position.y=.1;S.add(ring);
// 부스러기와 꽃잎
const NB=220,bits=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({roughness:.8}),NB),bit=[...Array(NB)].map(()=>({l:0,p:new T.Vector3(),v:new T.Vector3(),s:.1}));let bi=0;bits.frustumCulled=false;S.add(bits);
const NP=touch?90:160,pets=new T.InstancedMesh(new T.PlaneGeometry(.2,.12),new T.MeshBasicMaterial({side:2}),NP),pet=[...Array(NP)].map((_,i)=>({x:Math.random(),y:Math.random(),z:Math.random(),g:i%3==0,r:Math.random()*6}));pets.frustumCulled=false;S.add(pets);
const O=new T.Object3D(),CO=new T.Color(),ZERO=new T.Matrix4().makeScale(0,0,0);
function burst(x,y,z,n,cols,pw=4,s=.14){for(let i=0;i<n;i++){const b=bit[bi=(bi+1)%NB],a=Math.random()*6.3;b.l=.7+Math.random()*.4;b.p.set(x,y,z);b.v.set(Math.cos(a)*pw*(.3+Math.random()*.7),pw*(.6+Math.random()),Math.sin(a)*pw*(.3+Math.random()*.7));b.s=s*(.6+Math.random()*.8);bits.setColorAt(bi,CO.set(cols[i%cols.length]))}if(bits.instanceColor)bits.instanceColor.needsUpdate=true}
// ── 후처리 ──
let comp,look;const LK={uniforms:{tDiffuse:{value:null},px:{value:new T.Vector2()},sc:{value:new T.Vector3(1,.62,.28)}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 px;uniform vec3 sc;varying vec2 u;void main(){float b=smoothstep(.7,1.,u.y)*1.9+smoothstep(.1,0.,u.y)*1.4;vec3 c=texture2D(tDiffuse,u).rgb;if(b>.05){for(int i=0;i<12;i++){float a=float(i)*2.4,r=sqrt(float(i)+.5)*1.15;c+=texture2D(tDiffuse,u+vec2(cos(a),sin(a))*r*b*px).rgb;}c/=13.;}
 vec2 q=u-vec2(-.05,1.15);float a=atan(q.y,q.x);float ray=pow(abs(.5+.5*sin(a*46.)*sin(a*19.+1.)),2.)*smoothstep(1.35,.1,length(q));c+=sc*(ray*.24+smoothstep(.9,0.,length(q))*.18);c*=1.-.4*pow(length(u-.5)*1.25,3.);gl_FragColor=vec4(c,1.);}`};
// 폰 그래픽칩에서 생긴 깨진 숫자(NaN, 무한대)가 빛 번짐으로 퍼지지 않게 먼저 거른다
const SAFE={uniforms:{tDiffuse:{value:null}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`uniform sampler2D tDiffuse;varying vec2 u;bool bad(float x){return (floatBitsToUint(x)&0x7f800000u)==0x7f800000u;}bool bad3(vec3 c){return bad(c.r)||bad(c.g)||bad(c.b);}
 void main(){vec3 c=texture2D(tDiffuse,u).rgb;if(bad3(c)){c=vec3(.12,.04,.3);vec2 p=2./vec2(textureSize(tDiffuse,0));for(int i=0;i<4;i++){vec3 n=texture2D(tDiffuse,u+p*vec2(i<2?-1.:1.,i%2==0?-1.:1.)).rgb;if(!bad3(n)){c=n;break;}}}gl_FragColor=vec4(clamp(c,0.,24.),1.);}`};
// 그래도 화면이 새까맣게 나오면 효과를 끄고 그대로 그린다
let chk=0,dark=0;const pxb=new Uint8Array(4);
function watch(){if(!fancy)return;chk++;if(chk>300?chk%240:chk%20)return;const g=rd.getContext(),w=g.drawingBufferWidth,k=g.drawingBufferHeight;let n=0;for(const[x,y]of[[.2,.4],[.8,.4],[.2,.6],[.8,.6]]){g.readPixels(w*x|0,k*y|0,1,1,g.RGBA,g.UNSIGNED_BYTE,pxb);if(pxb[0]+pxb[1]+pxb[2]<3)n++}dark=n>2?dark+1:0;if(dark>1){fancy=false;size()}}
function size(){const w=innerWidth,h=innerHeight;cam.aspect=w/h;cam.updateProjectionMatrix();rd.setPixelRatio(pr);rd.setSize(w,h,false);U.uA.value=w/h;comp?.dispose();comp=null;
 if(fancy){comp=new EffectComposer(rd,new T.WebGLRenderTarget(w*pr,h*pr,{type:T.HalfFloatType,samples:touch?2:4}));comp.addPass(new RenderPass(S,cam));comp.addPass(new ShaderPass(SAFE));const bl=new UnrealBloomPass(new T.Vector2(w/2,h/2),.36,.55,.96);comp.addPass(bl);look=new ShaderPass(LK);look.uniforms.px.value.set(1.6/w,1.6/h);if(cur)look.uniforms.sc.value.setFromColor(CO.set(LOOK[cur.id].sun));comp.addPass(look);comp.addPass(new OutputPass())}}
addEventListener('resize',size);
// ── 맵 세우기 ──
const GEO={},geo=t=>GEO[t]||(GEO[t]=DEF[t].g());let pG,bG,lG,aG,wG,cur=null;const cache={};
const SPARE={persim:70};
function clearMap(){if(!cur)return;for(const m of cur.mesh){S.remove(m);m.dispose();m.geometry.dispose();if(m.material!=mat)m.material.dispose()}cur=null}
function build(id,seed=7){clearMap();const r=rng(seed),L=LOOK[id];const P=cache[id]||(cache[id]=(()=>{const p=paint(id,touch?3072:4096,rng(5));const f=(c,s)=>{const t=new T.CanvasTexture(c);if(s)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};const mm=document.createElement('canvas');mm.width=mm.height=220;mm.getContext('2d').drawImage(p.color,0,0,220,220);return{at:p.at,mm,c:f(p.color,1),m:f(p.mask)}})());
 gm.map=P.c;gU.mk.value=P.m;gm.needsUpdate=true;S.background.set(L.bg);S.fog.color.set(L.fog);hemi.color.set(L.sky);hemi.groundColor.set(L.gnd);sun.color.set(L.sun);if(look)look.uniforms.sc.value.setFromColor(CO.set(L.sun));
 const list=layout(id,P.at,r);for(const t in SPARE)if(id==0)for(let i=0;i<SPARE[t];i++)list.push({t,x:0,z:0,ry:0,off:1});
 const w=cur={id,at:P.at,mm:P.mm,mesh:[],by:{},props:[],people:[],glow:null};const cnt={};for(const p of list)cnt[p.t]=(cnt[p.t]||0)+1;
 const inst=(g,n,m=mat)=>{const a=new T.InstancedMesh(g,m,n);a.castShadow=a.receiveShadow=true;a.frustumCulled=false;S.add(a);w.mesh.push(a);return a};
 for(const t in cnt)w.by[t]={m:inst(geo(t),cnt[t]),n:0};
 for(const q of list){const d=DEF[q.t],b=w.by[q.t],p={t:q.t,d,i:b.n++,m:b.m,x:q.x,z:q.z,y:0,ry:q.ry,s:q.off?1:.92+r()*.16,ax:0,az:0,tl:0,st:q.off?2:0,lv:d.lv,drive:q.drive,wb:0,ck:0,vx:0,vy:0,vz:0,t0:0,o0:q.drive?(q.drive[0]?q.z:q.x):0,id:w.props.length,te:-1,x0:q.x,z0:q.z,ry0:q.ry,dr0:q.drive};if(d.lv>5)p.s=1;w.props.push(p);p.off=q.off;place(p)}
 // 등불 밑 빛 웅덩이
 const lp=w.props.filter(p=>p.d.lamp);const gg=new T.CircleGeometry(2.6,24);gg.rotateX(-Math.PI/2);w.glow=new T.InstancedMesh(gg,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;void main(){float d=length(u-.5)*2.;gl_FragColor=vec4(vec3(1.,.52,.16)*pow(max(0.,1.-d),1.7)*.62,1.);}'}),lp.length);w.glow.frustumCulled=false;
 lp.forEach((p,i)=>{p.gl=i;const a=p.d.lamp[0];O.position.set(p.x+Math.cos(p.ry)*a,.06,p.z-Math.sin(p.ry)*a);O.rotation.set(0,0,0);O.scale.setScalar(1);O.updateMatrix();w.glow.setMatrixAt(i,O.matrix)});S.add(w.glow);w.mesh.push(w.glow);
 // 풀과 꽃
 const NG=touch?9000:20000,NF=id?260:620;const g=mergeGeometries([[0,0,.42,0],[.13,.05,.32,.35],[-.1,.1,.36,-.3],[.03,-.13,.28,.2]].map(([x,z,l,a])=>{const c=new T.ConeGeometry(.04,l,3,1,true);c.translate(0,l/2,0);c.rotateZ(-a);c.translate(x,0,z);return c}));const gmm=new T.MeshStandardMaterial({roughness:1});gmm.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform vec3 uH[4];uniform float uT;').replace('#include <begin_vertex>','#include <begin_vertex>\nvec3 ip=instanceMatrix[3].xyz;for(int i=0;i<4;i++)if(uH[i].z>0.)transformed*=smoothstep(uH[i].z*1.02,uH[i].z*1.3+.1,distance(ip.xz,uH[i].xy));transformed.x+=sin(uT*1.8+ip.x*.6+ip.z*.4)*.1*position.y*2.;')};
 const scat=(ge,n,cols,y,a,b)=>{const m=new T.InstancedMesh(ge,gmm,n);m.receiveShadow=true;m.frustumCulled=false;let i=0,k=0;while(i<n&&k++<n*12){const x=(r()-.5)*96,z=(r()-.5)*96;if(P.at(x,z)!='g')continue;O.position.set(x,y,z);O.rotation.set((r()-.5)*.8,r()*6,(r()-.5)*.8);O.scale.setScalar(a+r()*(b-a));O.updateMatrix();m.setMatrixAt(i,O.matrix);m.setColorAt(i++,CO.set(cols[i%cols.length]))}m.count=i;S.add(m);w.mesh.push(m)};
 scat(g,id?NG*.35:NG,['#86a742','#a2b64f','#6b9038','#c9b95a'],0,.6,1.35);scat(new T.IcosahedronGeometry(.1,0),NF,['#ff8fb0','#fff3e0','#ffcf4a','#c890ff'],.4,.7,1.4);
 // 맵 바깥 언덕이나 빌딩 그림자
 {const n=40,far=new T.InstancedMesh(id?new T.BoxGeometry(1,1,1):new T.SphereGeometry(1,16,10),new T.MeshStandardMaterial({roughness:1}),n);for(let i=0;i<n;i++){const s=i%4,t=(Math.floor(i/4)/10-.45)*126,D=(id?60:73)+r()*5;O.position.set(s==0?-D:s==1?D:t,0,s==2?-D:s==3?D+2:t);O.rotation.set(0,r()*(id?0:3),0);if(id)O.scale.set(9,s==3?.6:8+r()*22,9);else O.scale.set(9+r()*4,s==3?.7:3+r()*4,9+r()*4);O.updateMatrix();far.setMatrixAt(i,O.matrix);far.setColorAt(i,CO.set(id?['#75698c','#8a6f86','#67607f'][i%3]:['#7f9a45','#93a34a','#6f8c3e'][i%3]))}S.add(far);w.mesh.push(far)}
 // 사람과 동물
 pG||=PEOPLE.map(p=>p.g());bG||=BEAST.map(b=>b());lG||=LEG();aG||=ARM();wG||=PAW();
 const np=id?18:12,nb=id?8:10,pm=pG.map(g=>inst(g,Math.ceil(np/4))),bms=bG.map(g=>inst(g,Math.ceil(nb/4)+1)),lm=inst(lG,np*2),am=inst(aG,np*2),wm=inst(wG,nb*4);w.crowd=[...pm,...bms,lm,am,wm];w.lm=lm;w.am=am;w.wm=wm;const ci=[0,0,0,0,0,0,0,0];
 for(const m of w.crowd)for(let i=0;i<m.count;i++)m.setMatrixAt(i,ZERO);
 for(let i=0;i<np+nb;i++){const b=i>=np,k=b?4+(id&&(i-np)%4==3?0:(i-np)%4):i%4;let x,z,c=0;do{x=(r()-.5)*84;z=(r()-.5)*84}while((!'gre'.includes(P.at(x,z))||Math.hypot(x,z)<6||w.props.some(p=>p.d.lv>4&&Math.hypot(p.x-x,p.z-z)<p.d.r+.5))&&c++<80);
  const q={b,k,i:ci[k]++,m:b?bms[k-4]:pm[k],li:b?(i-np)*4:i*2,x,z,y:0,a:r()*6.3,v:0,ph:r()*6,st:0,vy:0,cd:0,nx:r()*3,sp:0,s:b?1.05:1.05};if(!b){CO.set(PEOPLE[k].p);lm.setColorAt(i*2,CO);lm.setColorAt(i*2+1,CO);CO.set(PEOPLE[k].c);am.setColorAt(i*2,CO);am.setColorAt(i*2+1,CO)}w.people.push(q)}
 // 물건 점수의 합으로 단계 문턱을 정한다
 const sum=Array(9).fill(0);for(const p of w.props)if(!p.off)sum[p.lv]+=PTS[p.lv-1];w.th=[0];let c=0;for(let i=1;i<8;i++){c+=sum[i];w.th.push(Math.round(Math.max(w.th[i-1]+PTS[i]*2,c*SHARE[i-1])))}w.max=c+sum[8];
 w.th0=w.th;for(const m of w.mesh)if(m.isInstancedMesh)m.instanceMatrix.needsUpdate=true}
function place(p){if(p.st==2){p.m.setMatrixAt(p.i,ZERO)}else{O.position.set(p.x,p.y,p.z);O.rotation.set(0,p.ry,0);if(p.tl){QA.setFromAxisAngle(AX.set(p.ax,0,p.az),p.tl);O.quaternion.premultiply(QA)}O.scale.setScalar(p.s*(p.sq||1));O.updateMatrix();p.m.setMatrixAt(p.i,O.matrix)}p.m.instanceMatrix.needsUpdate=true}
const QA=new T.Quaternion(),AX=new T.Vector3();
// ── 게임 상태 ──
const G={on:false,mode:'title',id:0,shake:0};let best={};try{best=JSON.parse(localStorage.getItem('blackhole-best')||'{}')}catch{}
const h={x:0,z:0,vx:0,vz:0,R:.8,fx:1,fz:0,open:0,blink:2,sq:0};
const SPOT=[[-14,0],[14,0],[0,-15],[0,15]];
function reset(id,seed,np=1){build(id,seed);const sc=[1,.75,.64,.55][np-1]||.55;cur.th=cur.th0.map(v=>Math.round(v*sc));Object.assign(h,{x:0,z:0,vx:0,vz:0,R:RAD[0],fx:1,fz:0,open:0,sq:0});Object.assign(G,{id,t:TIME,lv:1,mass:0,score:0,combo:0,ct:0,vac:0,vcd:0,scd:0,slow:0,pcd:0,ate:{},num:0,shot:[],pops:[],tip:0,fin:0,big:0,last:99,clear:false,shake:0,shown:0,co:false,vs:false,dead:0,inv:0,dn:0,dby:'',dam:0,gone:0,l20:0,stun:0,hn:0,hto:'',qd:0});h.inv=0;
 const r=rng(seed+99);r();G.q=QUEST[id].map(a=>{const[t,n]=a[Math.floor(r()*a.length)];const have=cur.props.filter(p=>p.t==t&&!p.off).length;return{t,n:Math.min(Math.round(n*(1+(np-1)*.45)),Math.max(1,Math.floor(have*.8))),c:0}});hud(true)}
const rd2=v=>Math.round(v*100)/100,ev=e=>{if(net()&&G.mode=='play')net().ev.push(e)};
const now=()=>Math.round((TIME-G.t)*10)/10;
function quest(p){for(const q of G.q)if(q.t==p.t&&q.c<q.n){q.c++;if(q.c==q.n){G.qd++;if(!net())G.score+=500;toast('부탁 하나 끝!','+500점');snd.quest()}}}
const need=p=>p.lv-(p.ck?1:0);
function gain(p){const pt=PTS[p.d.lv-1];G.mass+=pt*boost();G.combo=G.ct>0?G.combo+1:1;G.ct=1.3;const add=pt*10+Math.min(G.combo,20)*2;G.score+=add;G.num++;G.ate[p.t]=(G.ate[p.t]||0)+1;h.open=Math.min(1,h.open+.5);h.sq=Math.min(.12,h.sq+.02+p.d.lv*.012);
 snd.gulp(p.d.lv,G.combo);if(p.d.lv>2||G.combo%5==0)float('+'+add,p.x,p.d.h*.5+1,p.z,p.d.lv>4?'#ffdf9e':'#fff');if(p.d.lv>5){G.shake=.35;buzz(25)}
 p.mine=1;p.te=now();ev(['e',p.id,p.te]);if(!G.vs)quest(p);levelUp();checkClear(p);hud()}
// 많이 뒤처진 사람은 더 빨리 자란다
function boost(){if(!G.vs)return 1;let m=0;for(const p of NT.live())if(p.q)m=Math.max(m,p.lv);return m-G.lv>=2?1.7:m-G.lv==1?1.25:1}
// 대결: 먹을 것이 제자리에 다시 자란다
function regrow(p){if(p.te<0||now()<p.te+GROW[p.d.lv])return;if(p.off){p.used=0;p.te=-1;p.got=0;return}for(const b of[h,...peers.values()])if(b.R>.1&&Math.hypot(b.x-p.x0,b.z-p.z0)<b.R+p.d.r+1.2)return;Object.assign(p,{st:0,x:p.x0,z:p.z0,y:0,ry:p.ry0,tl:0,ck:0,wb:0,got:0,by:null,mv:0,go:0,drive:p.dr0,gw:.45,sq:.05});if(p.gl!=null){const a=p.d.lamp[0];O.position.set(p.x+Math.cos(p.ry)*a,.06,p.z-Math.sin(p.ry)*a);O.rotation.set(0,0,0);O.scale.setScalar(1);O.updateMatrix();cur.glow.setMatrixAt(p.gl,O.matrix);cur.glow.instanceMatrix.needsUpdate=true}place(p)}
function levelUp(){
 while(G.lv<8&&G.mass>=cur.th[G.lv]){G.lv++;G.slow=.35;G.rg=1;toast(`${G.lv}단계!`,`이제 ${NEW[G.id][G.lv]}도 삼켜요`);snd.up(G.lv);buzz(40)}}
function checkClear(p){if(G.vs)return;if(!G.clear&&cur.props.every(q=>q.off||q.st==1||q.st==2||q==p)){G.clear=true;if(!net())G.score+=3000+Math.round(G.t)*50;toast('마을을 몽땅 꿀꺽!',net()?'더 삼킬 것이 없어요':'남은 시간도 점수로 바꿔요');if(net())G.t0-=Math.max(0,G.t-1.5)*1000;G.t=Math.min(G.t,1.5)}}
function targetR(){if(G.dead>0)return 0;const l=G.lv,a=cur.th[l-1],b=cur.th[l]??cur.max;return RAD[l-1]+((RAD[l]??8.2)-RAD[l-1])*.45*cl((G.mass-a)/(b-a),0,1)}
function vacuum(){if(!G.on||G.vcd>0||G.dead>0)return;G.vac=2.2;G.vcd=9;snd.vac();buzz(20)}
function spit(){if(!G.on||G.scd>0||G.dead>0)return;if(G.num<1){tip('먼저 하나 삼켜야 뱉을 수 있어요');return}G.scd=1;const R=h.R;let bt=null,bs=1e9;for(const p of cur.props){if(p.st||p.ck)continue;const dx=p.x-h.x,dz=p.z-h.z,d=Math.hypot(dx,dz),n=p.lv-G.lv;if(d>R*2+9||d<R*.6)continue;const dot=(dx*h.fx+dz*h.fz)/d;if(n!=1&&!(p.d.fruit&&n>1))continue;const sc=d*(1.7-dot);if(sc<bs){bs=sc;bt=p}}
 let fr=null;if(G.vs)for(const p of NT.live()){if(!p.q||p.st!=1||p.fl&6)continue;const dx=p.x-h.x,dz=p.z-h.z,d=Math.hypot(dx,dz);if(d<R*2+p.R+10&&(dx*h.fx+dz*h.fz)/d>.55)fr=p}if(fr){G.hn++;G.hto=fr.id;bt=null}
 const tx=fr?fr.x:bt?bt.x:h.x+h.fx*(R+6),tz=fr?fr.z:bt?bt.z:h.z+h.fz*(R+6);G.shot.push({x:h.x,z:h.z,sx:h.x,sz:h.z,tx,tz,p:bt,k:0});const lo=cur.th[G.lv-1],hi=cur.th[G.lv]??cur.max;G.mass=Math.max(lo,G.mass-(hi-lo)*.06);h.sq=-.12;h.open=1;snd.spit();hud()}
function crack(p){p.ck=1;p.wb=1;p.ax=Math.cos(p.id);p.az=Math.sin(p.id);p.tl=.13}
function fruit(q,p){const k=rng(q.id*7+3);k();q.used=1;q.st=3;const b=k()*6.3;q.x=p.x+Math.cos(b)*.8;q.z=p.z+Math.sin(b)*.8;q.y=2.6;q.s=1;q.vx=Math.cos(b)*(1.5+k()*2);q.vz=Math.sin(b)*(1.5+k()*2);q.vy=3}
function hit(s,far){const p=s.p;snd.crack();G.shake=.3;if(!p||p.st){burst(s.tx,.2,s.tz,10,['#cfa878','#8a6540']);return}burst(p.x,p.d.h*.5,p.z,22,p.d.fruit?['#ff7a1c','#8fa038','#c79a34']:['#d9cdbd','#a59a8a','#7a4c2c'],5,.2);crack(p);const drop=[];if(!far){if(p.d.fruit)for(const q of cur.props)if(q.off&&q.st==2&&!q.used&&drop.length<6){drop.push(q.id);fruit(q,p)}ev(['c',p.id,drop])}
 if(p.d.fruit){float('감이 우수수!',p.x,4,p.z,'#ffb35c')}else float('금이 갔어요!',p.x,Math.min(5,p.d.h+.5),p.z,'#ffdf9e')}
// ── 한 걸음 ──
const inp={x:0,z:0};
function step(dt){const g=G;U.uT.value+=dt;if(g.mode=='play'){if(net())g.t=TIME-(performance.now()-g.t0)/1000;else g.t-=dt;const s=Math.ceil(g.t);if(s!=g.last){g.last=s;$('tm').textContent=`${Math.floor(Math.max(0,s)/60)}:${String(Math.max(0,s)%60).padStart(2,'0')}`;$('tm').classList.toggle('low',s<=10);if(s<=10&&s>0)snd.tick(s)}if(g.t<=0)finale();else if(net())versus(dt)}
 friendsMove(dt); g.ct-=dt;g.scd-=dt;g.vcd-=dt;g.vac-=dt;g.pcd-=dt;g.tip-=dt;
 if(g.mode=='play'&&!(g.dead>0)&&g.t<=TIME){let ix=inp.x,iz=inp.z;const l=Math.hypot(ix,iz);if(l>1){ix/=l;iz/=l}G.stun=(G.stun||0)-dt;const sp=(5.4+h.R*1.75)*(G.stun>0?.35:1),k=1-Math.exp(-dt*9);h.vx+=(ix*sp-h.vx)*k;h.vz+=(iz*sp-h.vz)*k;if(l>.15){h.fx=ix/Math.min(1,l);h.fz=iz/Math.min(1,l);const q=Math.hypot(h.fx,h.fz);h.fx/=q;h.fz/=q}}else{h.vx*=.9;h.vz*=.9}
 const px=h.x,pz=h.z,B=HALF+1-h.R*.5;h.x=cl(h.x+h.vx*dt,-B,B);h.z=cl(h.z+h.vz*dt,-B,B);const mx=h.x-px,mz=h.z-pz;
 if(g.mode!='title')h.R+=(targetR()-h.R)*(1-Math.exp(-dt*5));const R=h.R,eat=g.mode=='play'&&!(g.dead>0)&&g.t<=TIME,pull=g.vac>0?R*2.4+1.5:0;
 for(const p of cur.props){
  if(p.st==2){if(g.vs&&g.mode=='play')regrow(p);continue}
  if(p.gw>0){p.gw-=dt;const k=1-Math.max(0,p.gw)/.45;p.sq=p.gw>0?k*(1+.5*Math.sin(k*3.14)):1;place(p)}
  if(p.st==1){p.t0+=dt;p.vy-=(16+(p.by?p.by.R:R)*7)*dt;p.y+=p.vy*dt;const b=p.by||h,dx=b.x-p.x,dz=b.z-p.z;p.x+=(p.by?b.mx:mx)+dx*dt*3.2;p.z+=(p.by?b.mz:mz)+dz*dt*3.2;p.ry+=dt*2.5;p.tl=Math.min(.95,p.tl+dt*(2.4-Math.min(1.7,p.d.lv*.2)));p.sq=Math.max(.6,1-p.t0*.4);if(!p.got&&p.t0>.16){p.got=1;gain(p)}if(p.y<-(p.d.h*p.sq+(p.by?p.by.R:R)*.55)||p.t0>2.2){p.st=2;if(!p.got){p.got=1;gain(p)}}place(p);continue}
  if(p.st==3){p.vy-=14*dt;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;p.ry+=dt*4;const f=p.fl||0;if(p.y<f){p.y=f;p.vy*=-.4;p.vx*=.6;p.vz*=.6;if(Math.abs(p.vy)<1){p.st=g.mode=='play'?0:4;p.y=f}}place(p);continue}if(p.st==4)continue;
  let dirty=false;
  if(p.drive&&G.mode!='fin'){const[ax,d,v]=p.drive,el=G.mode=='title'?U.uT.value:TIME-G.t,q=d*((((p.o0*d+50+v*el)%100)+100)%100-50);if(ax)p.z=q;else p.x=q;if(g.id==0&&!ax)p.z=roadZ(p.x)+(d>0?1.3:-1.3);dirty=true}
  const dx=h.x-p.x,dz=h.z-p.z,d=Math.hypot(dx,dz);
  if(eat&&d<R+p.d.r+pull){const n=need(p);
   if(n<=g.lv){const fr=p.d.r*p.s;if(d<Math.max(R*.42,R-fr*.45)){p.st=1;p.t0=0;p.vy=0;const l=d||1;p.ax=dz/l;p.az=-dx/l;if(p.gl!=null){cur.glow.setMatrixAt(p.gl,ZERO);cur.glow.instanceMatrix.needsUpdate=true}continue}
    if(pull){const f=(1-d/(R+p.d.r+pull))*(7+R*2)/(1+p.d.lv*.12);p.x+=dx/d*f*dt+(-dz/d)*f*.35*dt;p.z+=dz/d*f*dt+(dx/d)*f*.35*dt;p.drive=null;p.mv=1;p.ry+=dt*3;p.y=.12*Math.abs(Math.sin(U.uT.value*14+p.i));p.wb=.2;if(p.gl!=null&&!p.go){p.go=1;cur.glow.setMatrixAt(p.gl,ZERO);cur.glow.instanceMatrix.needsUpdate=true}dirty=true}
    else if(d<R+fr*.3){const l=d||1;p.ax=dz/l;p.az=-dx/l;p.tl=Math.min(.35,(R+fr*.3-d)/fr*.5);p.wb=.15;dirty=true}}
   else if(d<R+p.d.r*.6){if(p.wb<=0){snd.bump();if(n==g.lv+1)tip('조금만 더 크면 삼켜요. 뱉기로 맞히면 금이 가요!');else tip('아직 너무 커요. 작은 것부터!')}p.wb=.35;dirty=true}}
  if(p.wb>0){p.wb-=dt;dirty=true;if(need(p)>g.lv||p.ck){const a=Math.sin(U.uT.value*38)*.035;if(!p.ck){p.ax=1;p.az=.4;p.tl=a}else p.tl=.13+a}if(p.wb<=0){p.y=0;if(!p.ck)p.tl=0;if(p.mv){p.mv=0;ev(['m',p.id,rd2(p.x),rd2(p.z)])}}}
  if(dirty)place(p)}
 crowd(dt,R);
 for(let i=g.shot?.length-1;i>=0;i--){const s=g.shot[i];s.k+=dt*2.6;if(s.k>=1){hit(s);g.shot.splice(i,1)}}
 // 눈, 입, 흔들림
 h.open=Math.max(0,h.open-dt*2.2);h.blink-=dt;if(h.blink<-.13)h.blink=1.5+Math.random()*3;h.sq*=Math.exp(-dt*7);
 for(const b of bit)if(b.l>0){b.l-=dt;b.v.y-=13*dt;b.p.addScaledVector(b.v,dt)}
 if(g.mode=='fin')fin(dt);g.shake=Math.max(0,(g.shake||0)-dt);if(g.rg>0)g.rg-=dt*1.4}
const roadZ=x=>{const f=(a,b,c,d,t)=>{const u=1-t;return u*u*u*a+3*u*u*t*b+3*u*t*t*c+t*t*t*d};let lo=0,hi=1;const X=x<0?[-60,-30,-14,0]:[0,14,30,60],Z=x<0?[1,3,-2,0]:[0,2,-3,0];for(let i=0;i<14;i++){const m=(lo+hi)/2;f(...X,m)<x?lo=m:hi=m}return f(...Z,lo)};
function crowd(dt,R){const g=G,eat=g.mode=='play'&&!(g.dead>0)&&g.t<=TIME;for(const q of cur.people){q.cd-=dt;const dx=q.x-h.x,dz=q.z-h.z,d=Math.hypot(dx,dz)||1;
  if(q.st==0){const fear=eat&&d<R+(q.b?3.2:3.8);if(fear){let a=Math.atan2(dz,dx);if(Math.abs(q.x)>44||Math.abs(q.z)>44)a+=1.3;q.a+=wrap(a-q.a)*Math.min(1,dt*9);q.v=4.6+R*1.05;q.run=1}else{q.run=0;q.nx-=dt;if(q.nx<0){q.nx=1.5+Math.random()*3;q.go=Math.random()<.65;q.na=q.a+(Math.random()-.5)*3}q.a+=wrap((q.na??q.a)-q.a)*dt*3;q.v=q.go?1.3:0}
   const nx=q.x+Math.cos(q.a)*q.v*dt,nz=q.z+Math.sin(q.a)*q.v*dt;if(cur.at(nx,nz)=='w'||Math.abs(nx)>47||Math.abs(nz)>47){q.a+=2.2;q.na=q.a}else{q.x=nx;q.z=nz}
   for(const p of cur.props)if(p.d.lv>5&&!p.st){const ex=q.x-p.x,ez=q.z-p.z,e=Math.hypot(ex,ez),m=p.d.r*.86+.3;if(e<m&&e>0){q.x=p.x+ex/e*m;q.z=p.z+ez/e*m}}
   if(eat&&q.cd<0&&R>.7&&d<R*.72){q.st=1;q.vy=0;q.t0=0;h.open=1}}
  else if(q.st==1){q.vy-=20*dt;q.y+=q.vy*dt;q.x+=(h.x-q.x)*dt*4;q.z+=(h.z-q.z)*dt*4;if(q.y<-1.6){q.st=2;const a=Math.random()*6.3,D=R+3.5;q.ox=Math.cos(a)*D/1.1;q.oz=Math.sin(a)*D/1.1;q.vy=9.5;snd.oops();h.sq=-.1;
    if(g.mode=='play'&&g.pcd<=0){g.pcd=3;if(net())g.score=Math.max(0,g.score-100);else g.t=Math.max(.1,g.t-3);float(net()?'앗! -100점':'앗! -3초',q.x,2,q.z,'#ff8f8f')}}}
  else{q.vy-=18*dt;q.y+=q.vy*dt;q.x+=q.ox*dt;q.z+=q.oz*dt;q.a+=dt*7;if(q.y<=0&&q.vy<0){q.y=0;q.st=0;q.cd=3;q.x=cl(q.x,-46,46);q.z=cl(q.z,-46,46)}}
  // 그리기
  q.ph+=dt*(q.st?16:q.v*2.6);const sw=q.st?1:Math.min(1,q.v/3)*.8+(q.v>0?.2:0),bob=q.st?0:Math.abs(Math.sin(q.ph))*.07*sw,yaw=Math.PI/2-q.a,c=Math.cos(yaw),s=Math.sin(yaw);O.scale.setScalar(q.s);O.rotation.order='YXZ';
  O.position.set(q.x,q.y+bob,q.z);O.rotation.set(q.run?.16:0,yaw,q.b?0:Math.sin(q.ph)*.05*sw);O.updateMatrix();q.m.setMatrixAt(q.i,O.matrix);const at=(m,i,lx,ly,lz,rx,rz=0)=>{lx*=q.s;lz*=q.s;O.position.set(q.x+c*lx+s*lz,q.y+bob+ly*q.s,q.z-s*lx+c*lz);O.rotation.set(rx,yaw,rz);O.updateMatrix();m.setMatrixAt(i,O.matrix)};
  const a=Math.sin(q.ph)*sw;if(q.b){for(let i=0;i<4;i++)at(cur.wm,q.li+i,i%2?.11:-.11,.27,i<2?.2:-.25,(i==0||i==3?a:-a)*.9);if(q.k==7)for(let i=0;i<2;i++)cur.wm.setMatrixAt(q.li+i,ZERO)}
  else{for(const e of[0,1]){at(cur.lm,q.li+e,e?.13:-.13,.43,0,e?a*.9:-a*.9);const up=q.run||q.st;at(cur.am,q.li+e,e?.27:-.27,.98,0,up?-2.6+a*.4*(e?1:-1):(e?-a:a)*.7,e?.25:-.25)}}O.rotation.order='XYZ'}
 for(const m of cur.crowd)m.instanceMatrix.needsUpdate=true}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
// ── 마지막: 삼킨 것이 와르르 ──
function finale(){G.mode='fin';G.on=false;G.fin=0;$('hud').classList.add('hide');joyOff();toast('시간 끝!','삼킨 것을 세어 볼까요?');$('hud').classList.remove('hide');for(const i of['top','mini','joy','bp','bs'])$(i).style.visibility='hidden';snd.stop();
 for(const p of cur.props)if(p.st==1){if(!p.got){p.got=1;p.mine=1;G.num++}p.st=2;place(p)}G.mode='fin';
 for(let i=0;i<3;i++){U.uH.value[i+1].z=0}G.pops=cur.props.filter(p=>G.vs?p.mine:p.st==2&&(p.mine||p.got&&G.co)).sort((a,b)=>a.d.lv-b.d.lv);const big=G.pops.filter(p=>p.d.lv>4),sml=G.pops.filter(p=>p.d.lv<=4).sort(()=>Math.random()-.5).slice(0,110);G.pops=[...sml,...big.slice(-26)];G.pi=0;G.R0=h.R}
function fin(dt){const g=G;g.fin+=dt;const n=g.pops.length,T1=.7,T2=3.6;const want=Math.floor(cl((g.fin-T1)/(T2-T1),0,1)*n);while(g.pi<want){const p=g.pops[g.pi++],k=g.pi/n,a=g.pi*2.4,D=(h.R+1.2+Math.sqrt(g.pi)*.42+p.d.r);const sc=Math.min(1,2.2/p.d.r);p.st=3;p.tl=0;p.sq=sc;p.x=h.x;p.z=h.z;p.y=.1;const vy=9+k*4,ft=vy*2/14;p.vx=Math.cos(a)*D/ft;p.vz=Math.sin(a)*D/ft;p.vy=vy;p.fl=0;if(g.pi%3==0)snd.gulp(1+g.pi%5,g.pi/4);h.open=1}
 if(g.fin>T2+1.5&&!g.shown){g.shown=1;results()}}
function results(){if(net()){netResults();return}const g=G,k=g.q.filter(q=>q.c>=q.n).length;const old=best[g.id]||{s:0,p:0};const nb=g.score>old.p;best[g.id]={s:Math.max(old.s,k),p:Math.max(old.p,g.score)};try{localStorage.setItem('blackhole-best',JSON.stringify(best))}catch{}
 $('et').textContent=g.clear?'마을을 몽땅 꿀꺽!':k==3?'부탁을 모두 끝냈어요!':k?'잘 먹었습니다!':'아직 배고파요';$('stars').innerHTML='<b>★</b>'.repeat(k)+'<s>★</s>'.repeat(3-k);
 $('res').innerHTML=g.q.map(q=>`<div class="${q.c>=q.n?'ok':''}"><span>${DEF[q.t].n} 삼키기</span><span>${q.c} / ${q.n}</span></div>`).join('')+`<div><span>삼킨 물건</span><span>${g.num}개</span></div><div><span>가장 커진 단계</span><span>${g.lv}단계</span></div><div><span>${nb&&old.p?'새 최고 점수!':'최고 점수'}</span><span>${best[g.id].p.toLocaleString()}</span></div>`;
 $('end').classList.remove('hide');$('hud').classList.add('hide');const t0=performance.now();(function c(){const f=cl((performance.now()-t0)/1100,0,1);$('sc').textContent=Math.round(g.score*(1-(1-f)**3)).toLocaleString()+'점';if(f<1)requestAnimationFrame(c)})();k?snd.win():snd.quest()}
// ── 화면 글자 ──
let tT;function toast(a,b=''){const e=$('toast');e.innerHTML=a+(b?`<small>${b}</small>`:'');e.classList.add('on');clearTimeout(tT);tT=setTimeout(()=>e.classList.remove('on'),1700)}
function tip(a){if(G.tip>0)return;G.tip=5;toast('',a)}
const FL=[...Array(14)].map(()=>{const e=document.createElement('div');e.className='fl hide';$('hud').append(e);return{e,l:0,p:new T.Vector3()}});let fi=0;
function float(t,x,y,z,c){const f=FL[fi=(fi+1)%FL.length];f.e.textContent=t;f.e.style.color=c;f.l=1.1;f.p.set(x,y,z);f.e.classList.remove('hide')}
const buzz=n=>{try{navigator.vibrate?.(n)}catch{}};
function hud(all){const g=G,lo=cur.th[g.lv-1],hi=cur.th[g.lv]??cur.max;$('lt').textContent=`블랙홀 ${g.lv}단계`;$('bar').firstChild.style.width=cl((g.mass-lo)/(hi-lo)*100,0,100)+'%';$('nx').textContent=g.lv<8?`다음엔 ${NEW[g.id][g.lv+1]}도 꿀꺽!`:'이제 뭐든지 꿀꺽!';
 if(g.vs){rankHud();return}$('qs').innerHTML=(g.co?'<em>함께 할 부탁</em>':'<em>오늘의 부탁</em>')+g.q.map(q=>`<div class="${q.c>=q.n?'ok':''}"><span>${DEF[q.t].n}</span><span>${q.c>=q.n?'끝!':q.c+' / '+q.n}</span></div>`).join('')}
// ── 그리기 ──
function poseHole(o,p,dt,play,vac,slot,c){const t=U.uT.value,r=Math.max(.001,p.R*(1+(p.sq||0))),bk=p.inv>0&&Math.floor(t*8)%2;o.H.visible=p.R>.05;o.H.position.set(p.x,0,p.z);o.H.scale.setScalar(r);U.uH.value[slot].set(p.x,p.z,p.R>.05?r:0);U.uK.value[slot].set(...COL[c].k);o.rim.visible=!bk;
 const bl=p.blink<0?.12:1;for(const[g,b]of o.eyes){g.scale.y=bl*(1+p.open*.12);b.position.x=lerp(b.position.x,cl(p.vx/12,-1.4,1.4)*.06+(play?0:Math.sin(t)*.03),.2);b.position.y=lerp(b.position.y,-cl(p.vz/12,-1.4,1.4)*.06+.01,.2)}o.mouth.scale.setScalar(Math.max(.001,p.open));o.smile.visible=p.open<.15;
 o.swirl.rotation.y=-t*(vac?9:1.2);const ws=vac?1.55:.8;o.swirl.scale.lerp(v.set(ws,ws,ws),.15);o.swirl.m.opacity=vac?.95:.32}
const TAG=[0,1,2].map(()=>{const e=document.createElement('div');e.className='tag hide';$('hud').append(e);return e});
// 미니맵: 나, 친구, 지금 삼킬 수 있는 것(대결) 또는 부탁받은 것
const MC=$('map'),mx2=MC.getContext('2d');let mt=0;
function minimap(){const t=performance.now();if(t-mt<90||G.mode!='play')return;mt=t;const c=mx2,W=220,k=W/TEX,X=v=>cl(v*k+W/2,6,W-6);c.globalAlpha=1;c.drawImage(cur.mm,0,0);c.fillStyle='#2b1a3f55';c.fillRect(0,0,W,W);
 for(const p of cur.props){if(p.st!=0||p.off)continue;const n=need(p);if(p.d.lv>6){c.fillStyle='#4a3560';const q=p.d.r*k*1.1;c.fillRect(X(p.x)-q/2,X(p.z)-q/2,q,q)}if(G.vs?n==G.lv:G.q.some(q=>q.t==p.t&&q.c<q.n)){c.fillStyle=G.vs?'#ffe27a99':'#ffe27a';const q=G.vs?3:6;c.fillRect(X(p.x)-q/2,X(p.z)-q/2,q,q)}}
 const dot=(x,z,R,i,me)=>{const q=Math.max(11,R*k);c.beginPath();c.arc(X(x),X(z),q,0,7);c.fillStyle=COL[i].c;c.fill();c.lineWidth=me?5:3;c.strokeStyle=me?'#fff':'#1a0f2c';c.stroke()};
 if(net())for(const p of NT.live())if(p.q&&p.st==1&&!(p.fl&2))dot(p.x,p.z,p.R,p.c);if(!(G.dead>0))dot(h.x,h.z,h.R,myC,1)}
function drawFriends(dt){minimap();let i=0;if(net()&&(G.mode=='play'||G.mode=='fin'))for(const p of NT.live()){if(i>2)break;if(p.st!=1||p.rd!=net().rd||!p.q)continue;const o=friend[i]||(friend[i]=makeHole());if(o.c!==p.c)o.col(o.c=p.c);poseHole(o,p,dt,true,p.fl&1,i+1,p.c);
  const e=TAG[i++];e.classList.toggle('hide',G.mode!='play'||!!(p.fl&2));v.set(p.x,0,p.z-p.R*1.05).project(cam);const w=innerWidth,H=innerHeight,m=e.offsetWidth/2+8,X=(v.x*.5+.5)*w,Y=(-v.y*.5+.5)*H-14,far=X<-20||X>w+20||Y<0||Y>H+40;const s=p.n+(G.co?'':p.R>h.R*1.12?' · 커요!':h.R>p.R*1.12?' · 삼킬 수 있어요':'');if(e.textContent!==s)e.textContent=s;e.style.color=COL[p.c].c;e.style.opacity=far?.8:1;e.style.transform=`translate(${cl(X,m,w-m)}px,${cl(Y,w<=640?190:110,H-(w<=640?150:30))}px) translate(-50%,-50%)`}
 for(;i<3;i++){if(friend[i])friend[i].H.visible=false;U.uH.value[i+1].z=0;TAG[i].classList.add('hide')}}
let lt=0,fr=0;const cp=new T.Vector3(),ct=new T.Vector3(),v=new T.Vector3();let cz=1;
function draw(dt,snap){const t=U.uT.value,R=h.R,play=G.mode!='title',asp=cam.aspect;let D=(12.5+R*5.4)*cl(1.25/asp,.92,1.75);if(G.mode=='fin')D=Math.max(D,30*cl(1.2/asp,.9,1.7));
 if(play)ct.set(h.x+h.vx*.12,0,h.z+h.vz*.12-R*.1);else{const a=t*.05;ct.set(Math.sin(a*2)*1.2,0,.4+Math.cos(a*2)*.5);D=25*cl(1.1/asp,.85,1.5)}
 cz=snap?D:lerp(cz,D,1-Math.exp(-dt*2.6));v.set(ct.x,cz*.77,ct.z+cz*.7);if(snap)cp.copy(v);else cp.lerp(v,1-Math.exp(-dt*7));cam.position.copy(cp);if(G.shake>0){cam.position.x+=(Math.random()-.5)*G.shake*(.4+R*.12);cam.position.y+=(Math.random()-.5)*G.shake*(.4+R*.12)}
 cam.rotation.set(-Math.atan2(.77,.7)+.035,0,0);cam.updateMatrixWorld();S.fog.near=cz*1.45;S.fog.far=cz*1.45+75;
 const e=cz*.95+4;sun.target.position.set(cp.x,0,cp.z-cz*.7);sun.position.set(cp.x-17*3,30,cp.z-cz*.7-5*3);if(sun.shadow.camera.right!=e){Object.assign(sun.shadow.camera,{left:-e,right:e,top:e,bottom:-e,near:1,far:140});sun.shadow.camera.updateProjectionMatrix()}sun.intensity=G.id?3.5:4.1;
 poseHole(me,h,dt,play,G.vac>0,0,myC);holeL.position.set(h.x,1+R*.4,h.z);holeL.intensity=18+R*R*16;holeL.distance=5+R*3.2;holeL.color.set(COL[myC].c);
 v.set(h.x,0,h.z).project(cam);const dp=cp.distanceTo(me.H.position);U.uC.value.set(v.x,v.y,play?dp-R:0,play?(R*1.25)/(dp*Math.tan(18*Math.PI/180)):0);drawFriends(dt);
 ring.visible=G.rg>0;if(G.rg>0){const f=1-G.rg;ring.position.set(h.x,.12,h.z);ring.scale.setScalar(R*(1+f*2.4));ring.material.opacity=G.rg}
 // 부탁 물건을 가리키는 화살표
 let bp=null;if(G.on){let bd=1e9;for(const p of cur.props)if(p.st==0&&need(p)<=G.lv&&G.q.some(q=>q.t==p.t&&q.c<q.n)){const d=(p.x-h.x)**2+(p.z-h.z)**2;if(d<bd){bd=d;bp=p}}}arrow.visible=!!bp;if(bp){const a=Math.atan2(bp.z-h.z,bp.x-h.x),d=R*1.22+.4;arrow.position.set(h.x+Math.cos(a)*d,.35+.1*Math.sin(t*6),h.z+Math.sin(a)*d);arrow.rotation.y=Math.PI/2-a;arrow.scale.setScalar(.8+R*.32)}
 for(let i=0;i<NB;i++){const b=bit[i];if(b.l>0){O.position.copy(b.p);O.rotation.set(b.l*9,b.l*7,0);O.scale.setScalar(b.s*Math.min(1,b.l*3))}else O.scale.setScalar(0);O.updateMatrix();bits.setMatrixAt(i,O.matrix)}
 let sh=0;for(const s of G.shot||[]){if(sh++>3)break;O.position.set(lerp(s.sx,s.tx,s.k),.5+Math.sin(s.k*3.14)*(2+R*.6),lerp(s.sz,s.tz,s.k));O.rotation.set(s.k*12,s.k*9,0);O.scale.setScalar(.35+R*.13);O.updateMatrix();bits.setMatrixAt(sh,O.matrix)}bits.instanceMatrix.needsUpdate=true;
 for(let i=0;i<NP;i++){const p=pet[i];p.x=(p.x+dt*.018*(1+p.r*.1))%1;p.y-=dt*.03;if(p.y<0)p.y+=1;O.position.set(ct.x+(p.x-.5)*cz*2.1+Math.sin(t+p.r)*.6,p.y*cz*.42+.2,ct.z+(p.z-.55)*cz*1.7);O.rotation.set(t*1.3+p.r,t+p.r,p.r);O.scale.setScalar((p.g?.55:1)*(.6+cz*.022));O.updateMatrix();pets.setMatrixAt(i,O.matrix)}pets.instanceMatrix.needsUpdate=true;
 for(const f of FL)if(f.l>0){f.l-=dt;f.p.y+=dt*1.6;v.copy(f.p).project(cam);const m=f.e.offsetWidth/2+10,X=cl((v.x*.5+.5)*innerWidth,m,innerWidth-m),Y=Math.max((-v.y*.5+.5)*innerHeight,innerWidth<=640?205:120);f.e.style.transform=`translate(${X}px,${Y}px) translate(-50%,-50%) scale(${Math.min(1,(1.1-f.l)*8+.3)})`;f.e.style.opacity=Math.min(1,f.l*3);if(f.l<=0)f.e.classList.add('hide')}
 if(play){$('bs').firstElementChild.style.height=cl(G.vcd/9*100,0,100)+'%';$('bp').firstElementChild.style.height=cl(G.scd*100,0,100)+'%'}
 if(touch){rd.shadowMap.autoUpdate=false;rd.shadowMap.needsUpdate=snap||(fr++&1)==0}
 comp?comp.render(dt):rd.render(S,cam)}
function petCol(){const c=LOOK[G.id].pet;for(let i=0;i<NP;i++){if(pet[i].g)CO.setRGB(2.4,1.7,.7);else CO.set(c[i%3]);pets.setColorAt(i,CO)}pets.instanceColor.needsUpdate=true}
let acc=0,nf=0,paused=false,slowN=0;
function loop(n){requestAnimationFrame(loop);if(Qs.get('test')==='')return;let dt=(n-lt)/1000;lt=n;if(net())netTick();if(dt>.5||document.hidden){return}if(paused&&!net()){return}
 acc+=dt;if(++nf==60){const f=60/acc;if(f<38&&++slowN>1){slowN=0;if(pr>1.05){pr=Math.max(1,pr-.3);size()}else if(fancy){fancy=false;rd.shadowMap.type=T.PCFShadowMap;size()}}else if(f>=38)slowN=0;acc=nf=0}
 dt=Math.min(dt,.05);const k=G.slow>0?.35:1;G.slow-=dt;step(net()?dt:dt*k);if(!Qs.has('nodraw')){draw(dt);watch()}}
// ── 조작 ──
const keys={},KM={ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0],ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1]};
const kin=()=>{let x=0,z=0;for(const k in keys)if(keys[k]&&KM[k]){x+=KM[k][0];z+=KM[k][1]}inp.x=x;inp.z=z};
addEventListener('keydown',e=>{if(e.target.tagName=='INPUT')return;if(KM[e.code]||e.code=='Space'&&G.on)e.preventDefault();if(e.repeat)return;keys[e.code]=1;kin();if(G.mode=='play'){if(e.code=='Space')vacuum();if(e.code=='KeyX'||e.code=='ShiftLeft')spit();if(e.code=='Escape'||e.code=='KeyP')pause(!paused)}});
addEventListener('keyup',e=>{keys[e.code]=0;kin()});addEventListener('blur',()=>{for(const k in keys)keys[k]=0;kin();joyOff()});
let jid=null,jx=0,jy=0;const J=$('joy');function joyOff(){jid=null;inp.x=inp.z=0;J.classList.remove('on');J.style.left=J.style.top='';J.firstElementChild.style.transform=''}
$('c').addEventListener('pointerdown',e=>{if(!G.on||jid!=null)return;jid=e.pointerId;jx=e.clientX;jy=e.clientY;try{$('c').setPointerCapture(jid)}catch{}J.classList.add('on');J.style.left=jx+'px';J.style.top=jy+'px'});
$('c').addEventListener('pointermove',e=>{if(e.pointerId!=jid)return;let x=e.clientX-jx,y=e.clientY-jy;const l=Math.hypot(x,y),m=52;if(l>m){x*=m/l;y*=m/l}J.firstElementChild.style.transform=`translate(${x}px,${y}px)`;inp.x=x/m;inp.z=y/m});
for(const t of['pointerup','pointercancel'])$('c').addEventListener(t,e=>{if(e.pointerId==jid)joyOff()});
$('bs').onpointerdown=e=>{e.preventDefault();vacuum()};$('bp').onpointerdown=e=>{e.preventDefault();spit()};addEventListener('contextmenu',e=>e.preventDefault());
// ── 화면 바꾸기 ──
const show=(...a)=>{for(const i of['title','hud','pause','end','duo','room'])$(i).classList.toggle('hide',!a.includes(i))};
function stars(){document.querySelectorAll('.map').forEach(b=>{const k=best[b.dataset.m]?.s||0;b.querySelector('.star').textContent='★'.repeat(k)+'☆'.repeat(3-k);b.setAttribute('aria-pressed',b.dataset.m==G.id)})}
function title(id=G.id){paused=false;G.mode='title';G.on=false;G.t0=0;$('again').textContent='한 판 더';$('home').textContent='맵 고르기';$('home').classList.remove('hide');reset(id,7);G.mode='title';h.R=2.1;for(const p of cur.props)if(!p.st&&Math.hypot(p.x,p.z)<2.4+p.d.r){p.st=2;place(p)}petCol();stars();show('title');snd.stop();draw(0,true)}
const asp=()=>innerWidth/innerHeight;
function start(o){snd.init();paused=false;const n=o&&o.np?o:null;if(!n&&net())return;reset(n?n.id:G.id,n?n.seed:1+Math.floor(Math.random()*9e5),n?n.np:1);petCol();if(n){G.co=n.co;G.vs=!n.co;G.t0=performance.now()-n.el*1000;G.seed=n.seed;G.np=n.np;const sp=SPOT[net().c];h.x=sp[0];h.z=sp[1];h.inv=G.inv=4;hud()}G.mode='play';G.on=true;for(const i of['top','mini','joy','bp','bs'])$(i).style.visibility='';J.classList.toggle('hide',!touch);show('hud');joyOff();draw(0,true);if(n)toast(n.co?'다 같이 부탁을 채워요!':'누가 가장 많이 삼킬까요?',n.co?'서로 삼키지 않아요':'나보다 작은 블랙홀도 삼킬 수 있어요');else toast('작은 것부터 꿀꺽!',touch?'화면 왼쪽을 끌어서 움직여요':'방향키로 움직여요');snd.music(G.id)}
function pause(b){if(G.mode!='play')return;if(net()){show('hud',...(b?['pause']:[]));paused=b;$('pt').textContent=b?'게임은 계속되고 있어요':'잠깐 멈춤';joyOff();return}$('pt').textContent='잠깐 멈춤';paused=b;G.on=!b;show('hud',...(b?['pause']:[]));joyOff();b?snd.stop():snd.music(G.id);acc=nf=0}
document.querySelectorAll('.map').forEach(b=>b.onclick=()=>{if(+b.dataset.m!=G.id)title(+b.dataset.m)});$('start').onclick=()=>start();$('again').onclick=()=>net()?(NT.isHost()?go():toRoom()):start();$('home').onclick=()=>net()?toRoom():title();$('quit').onclick=()=>{if(net())NT.leave();title()};$('re').onclick=()=>pause(false);$('pz').onclick=()=>pause(true);$('snd').onclick=()=>{$('wav').style.visibility=snd.mute()?'hidden':''};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G.on&&!net())pause(true)});
$('how').textContent=touch?'끌어서 움직이기 · 세게 빨기는 끌어당기기 · 뱉기는 큰 물건에 금 내기':'방향키 움직이기 · 스페이스 세게 빨기 · X 뱉기';if(touch)document.querySelectorAll('.kb').forEach(e=>e.remove());
// ── 친구 방 ──
let pick={id:0,co:false};const nick=()=>{const v=$('nick').value.trim().slice(0,8)||'블랙홀'+(10+Math.floor(Math.random()*89));$('nick').value=v;try{localStorage.setItem('blackhole-nick',v)}catch{}return v};
const say=t=>{$('nmsg').textContent=t;$('rmsg').textContent=t};
const eaten=()=>{let o='';for(const p of cur.props){const v=p.te<0?0:Math.round(p.te*10)+1;o+=String.fromCharCode(40+Math.floor(v/80),40+v%80)}return o};
function world(){const n=net();if(!n||!n.ok||n.j==null||G.mode!='play'||!G.t0)return;n.ws=performance.now();NT.send({k:'w',rd:n.rd,id:G.id,sd:G.seed,co:G.co?1:0,np:G.np,el:TIME-G.t,T:eaten(),ck:cur.props.filter(p=>p.ck&&!p.st).map(p=>p.id).slice(0,80)})}
function take(p,by,te){if(!p||!(te>p.te+.05))return;p.te=te;if(G.vs&&now()>=te+GROW[p.d.lv])return;if(p.off&&!p.used){p.used=1;return}if(p.st==1||p.st==2)return;if(p.off&&!p.used)p.used=1;p.by=by||null;p.got=1;if(p.gl!=null){cur.glow.setMatrixAt(p.gl,ZERO);cur.glow.instanceMatrix.needsUpdate=true}if(by&&Math.hypot(by.x-h.x,by.z-h.z)<cz*1.8){p.st=1;p.t0=0;p.vy=0;const dx=by.x-p.x,dz=by.z-p.z,l=Math.hypot(dx,dz)||1;p.ax=dz/l;p.az=-dx/l;if(l>by.R*2){p.st=2;place(p)}else by.open=Math.min(1,by.open+.5)}else{p.st=2;place(p)}if(!G.vs)quest(p);checkClear()}
const okId=i=>Number.isInteger(i)&&i>=0&&i<cur.props.length;
NT.setup({say,room:roomUI,world,color(c){myC=c;me.col(c)},gone(){show('duo')},left(p){if(G.co&&p.q&&G.mode!='title')G.gone+=Math.round(p.score);if(G.mode=='play')float(p.n+' 나갔어요',h.x,3,h.z,'#ffdf9e')},
 state(){const g=G;if(g.mode=='play'||g.mode=='fin'&&g.t0){const b={s:g.mode=='play'?1:2,q:[rd2(h.x),rd2(h.z),rd2(h.vx),rd2(h.vz),rd2(h.R),g.lv,Math.round(g.score),(g.vac>0?1:0)|(g.dead>0?2:0)|(g.inv>0?4:0)]};if(g.dn)b.d=[g.dn,g.dby,g.dam];if(g.hn)b.h=[g.hn,g.hto];return b}return{s:0}},
 peer(p,m,nw){if(Array.isArray(m.q)&&m.rd===net().rd){const q=m.q.map(v=>NT.num(v)),f=!p.q||p.qr!==m.rd;if(f)Object.assign(p,{dn:0,hn:0,qr:m.rd});p.q=1;p.tx=cl(q[0],-60,60);p.tz=cl(q[1],-60,60);p.vx=cl(q[2],-40,40);p.vz=cl(q[3],-40,40);p.tR=cl(q[4],0,12);p.lv=q[5];p.score=Math.max(0,q[6]);p.fl=q[7];p.qt=performance.now();p.inv=p.fl&4?1:0;if(f||Math.hypot(p.tx-p.x,p.tz-p.z)>9){p.x=p.tx;p.z=p.tz;p.R=p.tR}
   if(G.mode=='play'){if(Array.isArray(m.d)&&m.d[0]>p.dn){p.dn=m.d[0];if(m.d[1]===net().id)devour(p,cl(NT.num(m.d[2]),0,5000))}if(Array.isArray(m.h)&&m.h[0]>p.hn){p.hn=m.h[0];if(m.h[1]===net().id&&G.vs&&!(G.dead>0))struck(p)}
    if(Array.isArray(m.e))for(const e of m.e.slice(0,60)){if(!Array.isArray(e)||!okId(e[1]))continue;const o=cur.props[e[1]];if(e[0]=='e')take(o,p,cl(NT.num(e[2],now()),0,TIME));else if(e[0]=='m'&&!o.st){o.drive=null;o.x=cl(NT.num(e[2]),-50,50);o.z=cl(NT.num(e[3]),-50,50);place(o)}else if(e[0]=='c'&&!o.st&&!o.ck){hit({p:o,tx:o.x,tz:o.z},1);if(Array.isArray(e[2]))for(const i of e[2].slice(0,6))if(okId(i)&&cur.props[i].off&&!cur.props[i].used)fruit(cur.props[i],o)}}}}
  else if(m.rd!==net().rd)p.q=0},
 hearWorld(m){const n=net(),rd=NT.num(m.rd),el=NT.num(m.el);if(rd>n.rd&&n.j!=null){if(el>TIME-8){say('지금 판이 곧 끝나요. 다음 판부터 함께 해요');return}n.rd=rd;for(const p of peers.values())p.q=0;start({id:m.id?1:0,seed:cl(Math.floor(NT.num(m.sd,1)),1,2e6),co:!!m.co,np:cl(NT.num(m.np,2),1,4),el})}
  if(rd!==n.rd||G.mode!='play')return;if(typeof m.T=='string'&&m.T.length==cur.props.length*2)for(let i=0;i<cur.props.length;i++){const v=(m.T.charCodeAt(i*2)-40)*80+m.T.charCodeAt(i*2+1)-40;if(v>0)take(cur.props[i],null,cl((v-1)/10,0,TIME))}if(Array.isArray(m.ck))for(const i of m.ck)if(okId(i)&&!cur.props[i].ck&&!cur.props[i].st)crack(cur.props[i]);if(NT.isHost())return;const d=el-(TIME-G.t);if(!G.clear&&Math.abs(d)>.6&&d<20)G.t0-=d*1000}});
function devour(p,n){G.score+=500+n;G.mass+=Math.max(6,((cur.th[G.lv]??cur.max)-cur.th[G.lv-1])*.22);h.open=1;h.sq=.14;G.shake=.4;toast(p.n+' 꿀꺽!',`+${500+n}점`);snd.up(3);buzz(60);levelUp();hud()}
function struck(p){const lo=cur.th[G.lv-1],hi=cur.th[G.lv]??cur.max;G.mass-=(hi-lo)*.3;if(G.mass<lo){if(G.lv>1){G.lv--;const l=cur.th[G.lv-1];G.mass=l+(lo-l)*.7;toast('작아졌어요!',p.n+'에게 맞았어요')}else G.mass=lo}G.stun=.7;G.shake=.4;h.sq=-.15;float(p.n+'에게 맞았어요!',h.x,2,h.z,'#ff8f8f');snd.crack();buzz(40);hud()}
function versus(dt){G.inv-=dt;h.inv=G.inv;G.rk=(G.rk||0)-dt;if(G.rk<0){G.rk=.4;hud()}if(G.dead>0){G.dead-=dt;if(G.dead<=0){let b=SPOT[0],bs=-1;for(const s of[...SPOT,[-30,0],[30,0],[0,-32],[0,33]]){let d=99;for(const p of NT.live())if(p.q)d=Math.min(d,Math.hypot(p.x-s[0],p.z-s[1])-p.R);if(d>bs){bs=d;b=s}}h.x=b[0];h.z=b[1];h.vx=h.vz=0;h.R=.1;G.inv=3.5;toast('다시 태어났어요!','잠깐은 아무도 못 삼켜요')}return}
 if(G.vs&&G.inv<=0)for(const p of NT.live()){if(!p.q||p.st!=1||p.fl&2||p.R<h.R*1.12)continue;if(Math.hypot(p.x-h.x,p.z-h.z)<p.R*.72){G.dn++;G.dby=p.id;G.dam=Math.min(5000,Math.round(G.score*.2));G.score-=G.dam;G.lv=Math.max(1,G.lv-1,...NT.live().filter(q=>q.q).map(q=>Math.min(8,q.lv)-3));G.mass=cur.th[G.lv-1];G.dead=2.2;G.vac=0;p.open=1;toast(p.n+'에게 꿀꺽!',`-${G.dam}점 · 금방 다시 태어나요`);snd.oops();buzz(120);NT.beat(1);hud();break}}}
function friendsMove(dt){for(const p of peers.values()){const ox=p.x,oz=p.z;if(p.q){const a=Math.min(.35,(performance.now()-p.qt)/1000),k=1-Math.exp(-dt*11);p.x+=(p.tx+p.vx*a-p.x)*k;p.z+=(p.tz+p.vz*a-p.z)*k;p.R+=(p.tR-p.R)*(1-Math.exp(-dt*7))}p.mx=p.x-ox;p.mz=p.z-oz;p.open=Math.max(0,p.open-dt*2.2);p.blink-=dt;if(p.blink<-.13)p.blink=1.5+Math.random()*3}}
let pt=0;function netTick(){const t=performance.now();NT.beat();if(t-pt>1000){pt=t;NT.prune()}if(G.mode=='play'&&t-(net()?.ws||0)>(NT.isHost()?2000:3500))world()}
const rows=()=>[{me:1,n:net().nick,c:net().c,s:Math.round(G.score)},...NT.live().filter(p=>p.q).map(p=>({n:p.n,c:p.c,s:Math.round(p.score)}))].sort((a,b)=>b.s-a.s);
const row=(a,b,c,me)=>{const d=document.createElement('div'),x=document.createElement('span'),y=document.createElement('span');x.textContent=a;y.textContent=b;if(c)x.style.color=c;if(me)d.className='me';d.append(x,y);return d};
function rankHud(){const e=$('qs');e.innerHTML='<em>지금 순위</em>';rows().forEach((r,i)=>e.append(row(`${i+1}. ${r.n}`,r.s.toLocaleString(),COL[r.c].c,r.me)))}
function netResults(){const g=G,draw=()=>{if(!net()||G.mode!='fin')return;const L=rows(),k=G.qd,e=$('res'),sum=L.reduce((a,r)=>a+r.s,0)+k*500+(g.gone||0);if(G.co){$('et').textContent=G.clear?'다 같이 몽땅 꿀꺽!':k==3?'부탁을 모두 끝냈어요!':'함께 잘 먹었습니다!';$('stars').innerHTML='<b>★</b>'.repeat(k)+'<s>★</s>'.repeat(3-k);$('sc').textContent=sum.toLocaleString()+'점'}else{const m=L.findIndex(r=>r.me);$('et').textContent=L.length<2?'혼자 남았어요':m==0?'내가 1등!':L[0].n+' 1등!';$('stars').innerHTML='';$('sc').textContent=L[m].s.toLocaleString()+'점'}
  e.innerHTML='';L.forEach((r,i)=>e.append(row((G.co?'':`${i+1}등 `)+r.n+(r.me?' (나)':''),r.s.toLocaleString()+'점',COL[r.c].c,r.me)));if(G.co)for(const q of G.q)e.append(row(DEF[q.t].n+' 삼키기',`${q.c} / ${q.n}`,q.c>=q.n?'#9ff0a0':''));$('again').textContent=NT.isHost()?'한 판 더':'방으로';$('home').classList.toggle('hide',!NT.isHost());$('home').textContent='방으로'};draw();const iv=setInterval(()=>{if(!net()||$('end').classList.contains('hide'))clearInterval(iv);else draw()},700);$('hud').classList.add('hide');$('end').classList.remove('hide');snd.win()}
function toRoom(){const n=net();if(!n)return title();G.on=false;title(pick.id);show('room');roomUI()}
function go(){const n=net();if(!n||!NT.isHost()||!n.ok)return;n.rd=Math.max(n.rd,...NT.live().map(p=>p.rd||0))+1;for(const p of peers.values())p.q=0;const np=cl(NT.everyone().length,1,4);start({id:pick.id,seed:1+Math.floor(Math.random()*9e5),co:pick.co,np,el:0});NT.beat(1);world();setTimeout(world,350)}
function roomUI(){const n=net();if(!n){if(!$('room').classList.contains('hide'))show('duo');return}if(G.mode=='title')show('room');const hst=NT.isHost(),L=$('plist');$('rcode').textContent=n.code;L.innerHTML='';const all=NT.everyone();for(let i=0;i<4;i++){const p=all[i],d=document.createElement('div');if(p){const b=document.createElement('i');b.style.background=COL[p.c].c;d.append(b,(p.nick||p.n)+(p===n?' (나)':'')+(i==0?' · 방장':'')+(p.st?' · 하는 중':''))}else{d.className='em';d.textContent='빈 자리'}L.append(d)}
 document.querySelectorAll('#ropt button').forEach(b=>{const v=b.dataset.r;b.disabled=!hst;b.setAttribute('aria-pressed',v=='m0'?!pick.id:v=='m1'?!!pick.id:v=='vs'?!pick.co:pick.co)});$('ropt').classList.toggle('hide',!hst);$('rgo').classList.toggle('hide',!hst);$('rgo').textContent=all.length>1?`${all.length}명이 시작하기`:'친구를 기다리는 중';$('rgo').disabled=all.length<2||!n.ok;$('rwait').classList.toggle('hide',hst)}
document.querySelectorAll('#ropt button').forEach(b=>b.onclick=()=>{const v=b.dataset.r;if(v=='vs')pick.co=false;else if(v=='co')pick.co=true;else{pick.id=+v[1];title(pick.id);show('room')}roomUI()});
$('rgo').onclick=go;$('rout').onclick=()=>{NT.leave();title()};$('dback').onclick=()=>title();$('friend').onclick=()=>{snd.init();show('duo');say('')};$('mk').onclick=()=>{pick.id=G.id;NT.enter('',true,nick())};
const join=()=>{const c=NT.clean($('code').value);$('code').value=c;if(c.length<5){say('코드 5글자를 적어 주세요');return}NT.enter(c,false,nick())};$('jn').onclick=join;$('code').onkeydown=e=>{if(e.key=='Enter')join()};
$('inv').onclick=async()=>{const u=NT.HOME+'?room='+net().code;try{if(navigator.share&&touch){await navigator.share({title:'꿀꺽! 블랙홀',text:'블랙홀 게임 같이 하자! 방 코드 '+net().code,url:u});return}await navigator.clipboard.writeText(u);say('초대 링크를 복사했어요. 친구에게 붙여 넣어 주세요')}catch(e){if(e?.name!='AbortError')say('링크: '+u)}};
try{$('nick').value=localStorage.getItem('blackhole-nick')||''}catch{}
if(NT.HOSTED){$('arc').classList.remove('hide')}else{$('friend').classList.add('hide');$('flink').classList.remove('hide')}
size();title(0);{const c=NT.clean(Qs.get('room'));if(c&&NT.HOSTED){show('duo');$('code').value=c;say('이름을 적고 들어가기를 눌러 주세요');history.replaceState(null,'',location.pathname+(Qs.has('bc')?location.search.replace(/room=[^&]*&?/,''):''))}}$('load').remove();requestAnimationFrame(n=>{lt=n;loop(n)});
document.fonts?.load('40px Jua','분식빵집').then(()=>{const a=atlas();mat.map=a;atl.dispose();atl=a;mat.needsUpdate=true}).catch(()=>{});
if(Qs.has('test'))window.__g={NT,go,take,G,h,inp,step,draw,start,title,vacuum,spit,need,pause,get cur(){return cur},rd,RAD,scene:S,cam};
