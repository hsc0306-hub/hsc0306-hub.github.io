'use strict';
/* 불 꺼지면 온다 — 숲 생존 게임. 숫자를 바꾸면 난이도가 바뀝니다. */
const config={
  day:75,night:50,finalNight:75,          // 낮·밤 길이(초)
  speed:6.4,carrySpeed:5.5,
  fuelDay:.3,fuelNight:.95,logFuel:12,coalFuel:36,rain:1.6,
  hunger:.38,starve:2.2,regen:1.6,
  radius:[0,40,62,84,106,130],            // 모닥불 단계별 안개 반지름
  need:[0,0,7,20,38,60],                  // 단계별 태운 장작 수
  cap:[10,18,30],
  wolf:{hp:36,dmg:10,sp:6.0},boar:{hp:70,dmg:15,sp:5.6},bear:{hp:190,dmg:24,sp:5.2},gob:{hp:26,dmg:7,sp:3.3},
  jangDmg:35,jangSpeed:5.3,shake:1
};
const T=THREE,$=id=>document.getElementById(id),PI=Math.PI;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const rngOf=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const R=Math.random,rr=(a,b)=>a+R()*(b-a),ico=n=>`<svg class="i"><use href="#${n}"/></svg>`;
const angLerp=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
const KEY='fire-out-save-v1',BEST='fire-out-best';

/* ───── 화면 준비 ───── */
const cv=$('view');
let ren;try{ren=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'})}catch(e){$('no3d').hidden=false;ren={shadowMap:{},info:{render:{}},render(){},setSize(){},setPixelRatio(){}}} // 3D를 못 켜면 안내만
ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;
ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.15;
const scene=new T.Scene();scene.fog=new T.Fog(0x0d1830,8,40);
const cam=new T.PerspectiveCamera(62,1,.1,135);
let pr=Math.min(devicePixelRatio||1,1.75);
function resize(){ren.setPixelRatio(pr);ren.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<.8?72:60;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
const hemi=new T.HemisphereLight(0xffffff,0x444444,1);scene.add(hemi);
const sun=new T.DirectionalLight(0xffffff,1);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.002;sun.shadow.normalBias=.05;
Object.assign(sun.shadow.camera,{left:-26,right:26,top:26,bottom:-26,near:1,far:110});scene.add(sun,sun.target);
const fireL=new T.PointLight(0xff8a3c,100,46,1.35);scene.add(fireL);
const spot=new T.SpotLight(0xfff0c8,0,34,.44,.45,1);scene.add(spot,spot.target);
const uT={value:0};

/* ───── 모양 만들기: 색 있는 조각을 하나로 합침 ───── */
const P=(g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>({g,c,x,y,z,rx,ry,rz});
const B=(w,h,d,c,...p)=>P(new T.BoxGeometry(w,h,d),c,...p);
const C=(a,b,h,n,c,...p)=>P(new T.CylinderGeometry(a,b,h,n),c,...p);
const K=(r,h,n,c,...p)=>P(new T.ConeGeometry(r,h,n),c,...p);
const S0=(r,c,...p)=>P(new T.IcosahedronGeometry(r,1),c,...p);
function geo(parts){
  const pos=[],col=[],m=new T.Matrix4(),e=new T.Euler(),q=new T.Quaternion(),one=new T.Vector3(1,1,1),cc=new T.Color();
  for(const p of parts){
    const g=p.g.index?p.g.toNonIndexed():p.g.clone();
    m.compose(new T.Vector3(p.x,p.y,p.z),q.setFromEuler(e.set(p.rx,p.ry,p.rz)),one);g.applyMatrix4(m);
    cc.set(p.c);const a=g.attributes.position.array;for(let i=0;i<a.length;i+=3){pos.push(a[i],a[i+1],a[i+2]);col.push(cc.r,cc.g,cc.b)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();return g;
}
const VC=new T.MeshLambertMaterial({vertexColors:true});
const mesh=(parts,mat=VC)=>{const m=new T.Mesh(parts.isBufferGeometry?parts:geo(parts),mat);m.castShadow=true;m.receiveShadow=true;return m};
const grp=(...c)=>{const g=new T.Group();if(c.length)g.add(...c);return g};
// 카메라 앞을 가리는 나무는 점점이 비쳐 보이게, 잎은 바람에 흔들리게
function leafMat(sway,still){const m=new T.MeshLambertMaterial({vertexColors:true});
  m.onBeforeCompile=s=>{s.uniforms.uT=uT;
    s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    #ifdef USE_INSTANCING
    float ph=instanceMatrix[3].x*.31+instanceMatrix[3].z*.17;float k=max(0.,position.y-${sway?'0.1':'1.5'})*${still?'.0':sway?'.16':'.022'};
    transformed.x+=sin(uT*1.4+ph)*k;transformed.z+=cos(uT*1.1+ph)*k;
    #endif`);
    s.fragmentShader=s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    float dd=length(vViewPosition);if(dd<6.5){float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(n>(dd-3.2)/3.3)discard;}`)};
  return m}
const treeMat=leafMat(0),grassMat=leafMat(1),seeMat=leafMat(0,1),see=g=>g.traverse(m=>{if(m.material===VC)m.material=seeMat});

/* ───── 땅 ───── */
const H=(x,z)=>{const r=Math.hypot(x,z);return(Math.sin(x*.07+1)*Math.cos(z*.06)*.9+Math.sin(x*.031-z*.043)*1.1)*ss(11,28,r)};
const vn=(x,z)=>{const h=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)},i=Math.floor(x),j=Math.floor(z),u=ss(0,1,x-i),v=ss(0,1,z-j);return lerp(lerp(h(i,j),h(i+1,j),u),lerp(h(i,j+1),h(i+1,j+1),u),v)};
{const g=new T.PlaneGeometry(340,340,136,136).rotateX(-PI/2),a=g.attributes.position,col=[],c=new T.Color(),c1=new T.Color('#5d6b34'),c2=new T.Color('#8a6a35'),c3=new T.Color('#3f5231'),dirt=new T.Color('#7a5a3c');
 for(let i=0;i<a.count;i++){const x=a.getX(i),z=a.getZ(i),r=Math.hypot(x,z);a.setY(i,H(x,z));const n=vn(x*.09,z*.09),n2=vn(x*.3+9,z*.3);
  c.copy(c3).lerp(c1,ss(.2,.6,n)).lerp(c2,ss(.45,.8,n2)*.8).lerp(dirt,1-ss(6,13,r+n2*4));c.multiplyScalar(.85+n2*.3);col.push(c.r,c.g,c.b)}
 g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();const m=new T.Mesh(g,VC);m.receiveShadow=true;scene.add(m)}

/* ───── 하늘 ───── */
const skyU={a:{value:new T.Color()},b:{value:new T.Color()},n:{value:0}};
const sky=new T.Mesh(new T.SphereGeometry(120,24,14),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:skyU,
 vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 v;uniform vec3 a,b;uniform float n;float h(vec3 p){return fract(sin(dot(p,vec3(12.98,78.2,37.7)))*43758.5);}
 void main(){vec3 d=normalize(v);vec3 c=mix(b,a,smoothstep(0.,.55,d.y));vec3 g=floor(d*90.);float s=step(.994,h(g))*smoothstep(.12,.4,d.y);vec3 f=fract(d*90.)-.5;c+=s*n*smoothstep(.4,.05,length(f))*.9;
 float m=dot(d,normalize(vec3(-.45,.5,.75)));c+=n*(smoothstep(.9965,.9975,m)*vec3(1.,.95,.8)+pow(max(m,0.),60.)*.18*vec3(.7,.8,1.));gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`}));sky.renderOrder=-1;scene.add(sky);
const pal={dt:new T.Color('#4f8fa8'),db:new T.Color('#e8c48f'),nt:new T.Color('#050a1a'),nb:new T.Color('#16294a'),kt:new T.Color('#5a4a72'),kb:new T.Color('#f0834a')};

/* ───── 안개 벽 ───── */
const mist=(()=>{const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d'),im=x.createImageData(256,128);
 for(let j=0;j<128;j++)for(let i=0;i<256;i++){const u=i/256*16,n=(vn(u,j*.05)*(1-i/256)+vn(u-16,j*.05)*(i/256)),k=(j*256+i)*4;im.data[k]=im.data[k+1]=im.data[k+2]=255;im.data[k+3]=255*ss(0,.75,j/128)*(.55+.45*n)}
 x.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.wrapS=T.RepeatWrapping;t.repeat.x=5;
 const m=new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,side:T.DoubleSide,fog:false}),g=new T.Group();
 for(let i=0;i<3;i++){const q=new T.Mesh(new T.CylinderGeometry(1,1,16,64,1,true),m);q.position.y=6;q.userData.o=i*2.6;g.add(q)}scene.add(g);return g})();
let mistR=40;

/* ───── 세계(씨앗으로 배치) ───── */
const MAXT=1250,Hsh=new Map();let trees=[],bushes=[],chests=[],kids=[],solids=[];
const LEAF=['#ffffff','#ffd9b0','#ffc08a','#e8ffd0'];
const pineG=geo([C(.2,.36,3.6,6,'#5b4030',0,1.8),K(1.9,2.7,7,'#2f5a41',0,3.9),K(1.5,2.4,7,'#376a49',0,5.4,0,0,.5),K(1.0,2.1,7,'#437a50',0,6.9,0,0,1)]);
const mapG=geo([C(.19,.34,3.2,6,'#6b5244',0,1.6),C(.08,.13,1.6,5,'#6b5244',.5,3,0,0,0,-.7),S0(1.55,'#c9542b',0,4.4),S0(1.15,'#dd7a33',1.1,3.9,.4),S0(1.2,'#b63f28',-.95,3.85,-.5),S0(.95,'#e59a3e',.1,5.5,-.3)]);
const mkInst=(g,n,mat,sh)=>{const m=new T.InstancedMesh(g,mat,n);m.castShadow=!!sh;m.receiveShadow=true;m.frustumCulled=false;m.count=0;scene.add(m);return m};
let chunks=[];
function chunked(g,mat,list,sh,cs){const by=new Map();list.forEach(o=>{const k=Math.floor(o.x/cs)*1000+Math.floor(o.z/cs);(by.get(k)||by.set(k,[]).get(k)).push(o)});
  by.forEach(L=>{const m=new T.InstancedMesh(g,mat,L.length);m.castShadow=!!sh;m.receiveShadow=true;L.forEach((o,k)=>{o.m=m;o.k=k;setI(m,k,o.x,o.y,o.z,o.s,o.ry);if(o.cl)m.setColorAt(k,TC.set(o.cl))});m.computeBoundingSphere();m.boundingSphere.radius+=2;scene.add(m);chunks.push(m)})}
const iStump=mkInst(geo([C(.32,.4,.45,7,'#5b4030',0,.2),C(.3,.3,.04,7,'#c9a26c',0,.44)]),MAXT,VC);
const grassG=geo([K(.07,.55,3,'#8e9a48',0,.25),K(.06,.45,3,'#a98f45',.14,.2,.06,0,0,-.3),K(.06,.5,3,'#75873f',-.12,.22,-.05,0,0,.3)]);
const iRock=mkInst(geo([P(new T.IcosahedronGeometry(.8,0),'#7d8078',0,.25),P(new T.IcosahedronGeometry(.45,0),'#6c7068',.7,.15,.3)]),130,VC,1);
const iBush=mkInst(geo([S0(.75,'#4c6b35',0,.5),S0(.55,'#5a7a3c',.55,.4,.2),S0(.5,'#446030',-.5,.38,-.1)]),60,VC,1);
const iBerry=mkInst(geo([[0,1.12,.35],[.4,.85,.55],[-.35,.9,.55],[.75,.75,.4],[-.65,.7,.3],[.1,.7,.75],[.2,1.05,-.4],[-.4,.8,-.5]].map(p=>S0(.13,'#e63b4e',...p))),60,VC);
const D=new T.Object3D(),TC=new T.Color();
const setI=(m,i,x,y,z,s=1,ry=0,rx=0,rz=0)=>{D.position.set(x,y,z);D.rotation.set(rx,ry,rz);D.scale.setScalar(s);D.updateMatrix();m.setMatrixAt(i,D.matrix);m.instanceMatrix.needsUpdate=true};
const hk=(x,z)=>(Math.floor(x/8)+500)*1000+Math.floor(z/8)+500;
const props=grp();scene.add(props);
const KD=[{n:'밤톨이',r:52,h:'#7a3f22',c:'#e6b04a',g:['wolf','wolf']},{n:'도토리',r:74,h:'#a9743a',c:'#5f9ec2',g:['wolf','wolf','wolf']},{n:'송이',r:96,h:'#e2d3bd',c:'#b0628f',g:['boar','boar','wolf']},{n:'단풍이',r:118,h:'#d2452c',c:'#6a9a52',g:['bear']}];

function person(o){ // 네모난 사람 모양. +z가 앞
  const mat=VC.clone(),k=o.k||1,g=grp(),b=grp();g.add(b);
  b.add(mesh([B(.62,.72,.38,o.shirt,0,1.12),B(.64,.12,.4,o.belt||'#3a2c24',0,.8)],mat));
  const head=mesh([B(.5,.48,.46,o.skin||'#f0c39c',0,.24),B(.07,.09,.03,'#1b1512',-.12,.24,.235),B(.07,.09,.03,'#1b1512',.12,.24,.235),...(o.hat||[])],mat);head.position.y=1.5;b.add(head);
  const limb=(x,y,w,h,c,c2,ex=[])=>{const m=mesh([B(w,h,w,c,0,-h/2),B(w*1.06,.16,w*1.15,c2,0,-h+.06,.02),...ex],mat);m.position.set(x,y,0);b.add(m);return m};
  const aL=limb(-.42,1.44,.2,.66,o.shirt,o.skin||'#f0c39c'),aR=limb(.42,1.44,.2,.66,o.shirt,o.skin||'#f0c39c'),lL=limb(-.16,.78,.25,.78,o.pants,o.shoe||'#4a3024'),lR=limb(.16,.78,.25,.78,o.pants,o.shoe||'#4a3024');
  if(o.extra)b.add(mesh(o.extra,mat));g.scale.setScalar(k);return{g,b,head,aL,aR,lL,lR,mat}}
function walk(p,ph,amt){const s=Math.sin(ph)*amt;p.lL.rotation.x=s;p.lR.rotation.x=-s;p.aL.rotation.x=-s*.8;if(!p.busy)p.aR.rotation.x=s*.8;p.b.position.y=Math.abs(Math.cos(ph))*.06*amt}
function beast(o){const mat=VC.clone(),g=grp(),b=grp();g.add(b);const[w,h,l]=o.body,y=o.leg+h/2;
  b.add(mesh([B(w,h,l,o.c,0,y),B(w*.9,h*.35,l*.96,o.c2,0,y-h*.36),...(o.back||[])],mat));
  const hd=mesh(o.head,mat);hd.position.set(0,y+h*.3,l/2);b.add(hd);
  const legs=[[-1,1],[1,1],[-1,-1],[1,-1]].map(([sx,sz])=>{const m=mesh([B(w*.28,o.leg+.1,w*.28,o.c2,0,-o.leg/2)],mat);m.position.set(sx*w*.34,o.leg,sz*l*.36);b.add(m);return m});
  return{g,b,head:hd,legs,mat}}
const EY='#ffd84a',BST={
 wolf:()=>beast({body:[.6,.62,1.35],leg:.55,c:'#6d7480',c2:'#4b515c',back:[B(.16,.16,.7,'#4b515c',0,1.0,-.95,.6)],head:[B(.5,.46,.5,'#6d7480',0,.1,.15),B(.26,.22,.36,'#8a919c',0,0,.5),B(.1,.08,.06,'#1a1a1f',0,.06,.69),B(.13,.24,.08,'#4b515c',-.16,.4,.05),B(.13,.24,.08,'#4b515c',.16,.4,.05),B(.09,.07,.02,EY,-.14,.17,.41),B(.09,.07,.02,EY,.14,.17,.41)]}),
 boar:()=>beast({body:[.85,.85,1.5],leg:.42,c:'#5a4236',c2:'#3e2d26',back:[B(.14,.22,1.3,'#2c201b',0,1.32,0)],head:[B(.62,.6,.55,'#5a4236',0,0,.2),B(.36,.32,.36,'#87695a',0,-.1,.6),K(.07,.3,5,'#f4ecdc',-.24,-.02,.68,.5),K(.07,.3,5,'#f4ecdc',.24,-.02,.68,.5),B(.09,.07,.02,EY,-.17,.13,.48),B(.09,.07,.02,EY,.17,.13,.48)]}),
 bear:()=>beast({body:[1.5,1.4,2.3],leg:.75,c:'#33291f',c2:'#241c16',back:[P(new T.BoxGeometry(.8,.12,.04),'#e8dcc0',0,1.6,1.17,0,0,.35),P(new T.BoxGeometry(.8,.12,.04),'#e8dcc0',0,1.6,1.17,0,0,-.35)],head:[B(.95,.85,.8,'#33291f',0,.15,.3),B(.5,.4,.45,'#6e5a44',0,0,.85),B(.2,.14,.06,'#111',0,.12,1.08),B(.28,.28,.12,'#241c16',-.38,.65,.2),B(.28,.28,.12,'#241c16',.38,.65,.2),B(.12,.09,.02,EY,-.24,.3,.71),B(.12,.09,.02,EY,.24,.3,.71)]}),
 rabbit:()=>beast({body:[.3,.32,.5],leg:.14,c:'#c9b196',c2:'#f0e6d6',back:[S0(.1,'#fff',0,.36,-.28)],head:[B(.27,.26,.27,'#c9b196',0,.08,.08),B(.07,.34,.05,'#c9b196',-.07,.36,.02),B(.07,.34,.05,'#c9b196',.07,.36,.02),B(.04,.05,.02,'#1a1a1f',-.1,.1,.22),B(.04,.05,.02,'#1a1a1f',.1,.1,.22)]})};
function goblin(){const p=person({k:.82,shirt:'#c79a4b',pants:'#6b4d7a',skin:'#4f8fb0',shoe:'#4f8fb0',hat:[K(.1,.36,6,'#f4ecdc',0,.62,.1),B(.56,.14,.52,'#26343d',0,.46),B(.26,.06,.03,'#f4ecdc',0,.08,.235),B(.16,.14,.12,'#3f7894',0,.17,.28)]});
  const jar=mesh([C(.3,.2,.42,8,'#8a4b30',0,.2),C(.22,.3,.12,8,'#a65f3d',0,.46),C(.2,.2,.02,8,'#7fc4e0',0,.52)],p.mat);jar.position.set(0,2.02,0);p.b.add(jar);p.jar=jar;p.aL.rotation.z=-.3;return p}
const kidModel=i=>person({k:.62,shirt:KD[i].c,pants:'#4a4a5c',hat:i==0?[S0(.38,'#7a3f22',0,.52,-.02),K(.1,.2,5,'#5a2c16',0,.94)]:i==1?[C(.34,.36,.24,8,'#7a532a',0,.55),K(.34,.12,8,'#8d6434',0,.72),C(.04,.04,.18,5,'#5a3c1e',0,.84)]:i==2?[C(.2,.56,.3,9,'#c9a27c',0,.62),C(.15,.15,.12,8,'#f4ecdc',0,.46)]:[B(.54,.1,.5,'#d2452c',0,.5),K(.18,.42,4,'#e4572f',0,.74),K(.14,.36,4,'#e4572f',.22,.66,0,0,0,-.8),K(.14,.36,4,'#e4572f',-.22,.66,0,0,0,.8)]});

/* 장승: 숲의 주인 */
const jang=(()=>{const g=grp(),b=grp();g.add(b);const wood='#6d5038',dk='#432f22',lt='#94714d';
  const body=mesh([C(.5,.62,2.5,9,wood,0,1.35),C(.62,.52,1.35,9,wood,0,3.2),C(.75,.68,.22,9,dk,0,3.95),C(.5,.6,.5,9,dk,0,4.25),B(1.5,.1,.3,dk,0,4.2,-.2),
   K(.2,.85,4,lt,0,3.2,.68,-.22),B(1.15,.16,.2,dk,0,3.7,.5),B(.95,.42,.12,'#1c0f0b',0,2.62,.52),
   ...[-.36,-.18,0,.18,.36].map(x=>B(.12,.17,.08,'#f1e4c4',x,2.75,.59)),...[-.28,-.1,.1,.28].map(x=>B(.12,.15,.08,'#f1e4c4',x,2.5,.59)),
   K(.24,1.3,5,dk,.55,.3,.2,.4,0,-1.1),K(.24,1.3,5,dk,-.55,.3,.2,.4,0,1.1),K(.24,1.2,5,dk,0,.3,-.5,-1.1),K(.2,1.1,5,dk,.1,.25,.6,1.2)],new T.MeshLambertMaterial({vertexColors:true}));b.add(body);
  const c=document.createElement('canvas');c.width=64;c.height=256;const x=c.getContext('2d');x.fillStyle='#1c0f0b';x.font='54px "Yeon Sung",serif';x.textAlign='center';[...'불을꺼라'].forEach((t,i)=>x.fillText(t,32,54+i*62));
  const txt=new T.Mesh(new T.PlaneGeometry(.46,1.8),new T.MeshLambertMaterial({map:new T.CanvasTexture(c),transparent:true}));txt.position.set(0,1.35,.63);txt.rotation.x=-.045;b.add(txt);
  const arm=s=>{const a=mesh([C(.08,.13,1.3,5,dk,0,-.6),C(.05,.08,.8,5,dk,.12,-1.45,.1,0,0,.35),C(.04,.06,.6,5,dk,-.14,-1.4,.1,0,0,-.4),C(.04,.06,.6,5,dk,0,-1.45,.22,-.4)]);a.position.set(s*.62,2.3,0);a.rotation.z=s*.5;b.add(a);return a};
  const eyeM=new T.MeshBasicMaterial({color:0x33241a,fog:false}),pup=new T.MeshBasicMaterial({color:0x120806});
  for(const s of[-1,1]){const e=new T.Mesh(new T.IcosahedronGeometry(.23,2),eyeM);e.position.set(s*.3,3.42,.5);b.add(e);const q=new T.Mesh(new T.IcosahedronGeometry(.085,1),pup);q.position.set(s*.3,3.42,.7);b.add(q)}
  scene.add(g);return{g,b,aL:arm(-1),aR:arm(1),eyeM,x:0,z:0,st:'idle',t:0,hop:0,cool:0,lit:0,yaw:0,thud:false}})();

/* 캠프 */
const camp=grp();scene.add(camp);
camp.add(mesh([...Array.from({length:11},(_,i)=>{const a=i/11*PI*2;return P(new T.IcosahedronGeometry(.34,0),i%2?'#80837c':'#6a6d67',Math.cos(a)*1.35,.12,Math.sin(a)*1.35,a)}),C(1.15,1.2,.06,12,'#241a15',0,.04),
  C(.13,.13,1.7,6,'#5b4030',0,.3,0,1.25,.3),C(.13,.13,1.7,6,'#6b4a34',0,.34,0,1.25,1.5),C(.13,.13,1.7,6,'#5b4030',0,.38,0,1.25,2.6)]));
const flames=[];{const cs=[0xff5a1e,0xff7a22,0xff9a2e,0xffc04a,0xffe48a];for(let i=0;i<9;i++){const m=new T.Mesh(new T.ConeGeometry(.42,1.5,6),new T.MeshBasicMaterial({color:cs[i%5],transparent:true,opacity:.85,fog:false,depthWrite:false}));m.userData={a:R()*7,r:i<5?.42:.12,s:rr(.7,1.1)};camp.add(m);flames.push(m)}}
const glow=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,150,60,.75)');g.addColorStop(.35,'rgba(255,100,30,.22)');g.addColorStop(1,'rgba(255,80,20,0)');x.fillStyle=g;x.fillRect(0,0,128,128);const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),blending:T.AdditiveBlending,depthWrite:false,fog:false}));s.position.y=1.3;camp.add(s);return s})();
const ringM=new T.Mesh(new T.RingGeometry(.985,1,72).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xffa04d,transparent:true,opacity:.5,depthWrite:false,fog:false}));ringM.position.y=.12;scene.add(ringM);
const BENCH={x:-5.2,z:2.6},bench=mesh([B(2.4,.16,1.1,'#a5743f',0,.95),B(.16,.9,.16,'#6b4a2c',-1,.45,.4),B(.16,.9,.16,'#6b4a2c',1,.45,.4),B(.16,.9,.16,'#6b4a2c',-1,.45,-.4),B(.16,.9,.16,'#6b4a2c',1,.45,-.4),B(2.4,.7,.1,'#8a5e34',0,1.5,-.5),B(.5,.14,.16,'#9aa0a6',.5,1.1,.1,0,.5),B(.06,.06,.6,'#5b4030',.4,1.1,.2,0,.5),B(.5,.35,.4,'#7a3f22',-.7,1.2,-.1)]);
bench.position.set(BENCH.x,0,BENCH.z);bench.rotation.y=2.1;camp.add(bench);
{const tent=mesh([B(2.6,.06,3.4,'#c65a35',-.85,.95,0,0,0,.95),B(2.6,.06,3.4,'#b34c2b',.85,.95,0,0,0,-.95),C(.05,.05,3.7,5,'#5b4030',0,2.02,0,PI/2),B(2.4,.06,3.2,'#3f3a33',0,.05)]);tent.position.set(4.2,0,-7.6);tent.rotation.y=-.5;camp.add(tent);
 for(const[a,r]of[[.6,3.1],[2.5,3.1],[4.4,3.2]]){const l=mesh([C(.3,.3,2,7,'#6b4a34',0,.3,0,0,0,PI/2),C(.27,.27,2.02,7,'#c9a26c',0,.3,0,0,0,PI/2)]);l.position.set(Math.cos(a)*r,0,Math.sin(a)*r);l.rotation.y=-a+PI/2;camp.add(l)}}
const built={bed:mesh([B(1.2,.3,2.2,'#8a5e34',0,.3),B(1.1,.18,1.6,'#4f7d8c',0,.52,.25),B(.9,.16,.42,'#f4ecdc',0,.54,-.8)]),garden:mesh([B(2.6,.25,2,'#5a3c28',0,.1),B(2.8,.3,.1,'#8a5e34',0,.15,1),B(2.8,.3,.1,'#8a5e34',0,.15,-1),...[-.9,0,.9].flatMap(x=>[-.5,.4].map(z=>K(.18,.5,5,'#7fae4c',x,.45,z)))]),roof:mesh([C(.08,.1,3.6,6,'#6b4a34',-2.2,1.8,-2.2),C(.08,.1,3.6,6,'#6b4a34',2.2,1.8,-2.2),B(5,.08,3,'#8f9aa0',0,3.7,-1.4,.12)]),map:mesh([B(1.3,.9,.08,'#d9c08a',0,1.4),B(.1,1.9,.1,'#6b4a34',-.6,.9,-.06),B(.1,1.9,.1,'#6b4a34',.6,.9,-.06),B(.2,.2,.02,'#c6452c',.2,1.5,.05),B(.7,.06,.02,'#5a7a3c',-.1,1.3,.05,0,0,.3)])};
built.bed.position.set(6.6,0,-1.6);built.bed.rotation.y=1.2;built.garden.position.set(-6.2,0,-3.6);built.garden.rotation.y=.7;built.map.position.set(-2.4,0,6.6);built.map.rotation.y=2.8;camp.add(...Object.values(built));
const fence=grp();for(let i=0;i<40;i++){const a=i/40*PI*2;if(i%10==5)continue;const m=mesh(geo([C(.13,.16,1.5,5,'#7a5638',0,.7),K(.13,.3,5,'#c9a26c',0,1.6),C(.13,.16,1.3,5,'#6b4a34',.55,.6),K(.13,.3,5,'#c9a26c',.55,1.4),B(1.5,.1,.08,'#8a5e34',.3,.8,.12)]));m.position.set(Math.cos(a)*11,0,Math.sin(a)*11);m.rotation.y=-a+PI/2;fence.add(m)}camp.add(fence);
see(camp);const RAID=[PI/4,PI*3/4,PI*5/4,PI*7/4]; // 울타리 틈 네 곳. 도깨비는 여기로 온다
const traps=RAID.map(a=>{const m=mesh([C(.7,.75,.1,10,'#59606a',0,.05),...Array.from({length:8},(_,i)=>K(.09,.35,4,'#aab2ba',Math.cos(i*PI/4)*.6,.25,Math.sin(i*PI/4)*.6)),B(.35,.08,.35,'#c6452c',0,.12)]);m.position.set(Math.cos(a)*13.2,H(Math.cos(a)*13.2,Math.sin(a)*13.2),Math.sin(a)*13.2);m.userData.cd=0;scene.add(m);return m});
const kidM=KD.map((k,i)=>{const m=kidModel(i);scene.add(m.g);return m});

/* 주인공 */
const OUT=[['#d9a441','#c6452c','#4f6b3c'],['#3f8fb0','#f2c14a','#7a4a63'],['#7fa04c','#3f5f9a','#a5632e'],['#b0628f','#3a9a8a','#4a4a6a']];
function makeHero(k){const o=OUT[k]||OUT[0],h=person({shirt:o[0],pants:'#34506b',hat:[B(.56,.26,.52,o[1],0,.5),B(.58,.1,.54,'#f4ecdc',0,.38),S0(.12,'#f4ecdc',0,.7)],extra:[B(.52,.62,.28,o[2],0,1.18,-.33),B(.6,.18,.2,'#8a6a45',0,1.58,-.34)]});scene.add(h.g);
  h.tools=[[C(.04,.05,1,5,'#8a5e34',0,-.1),B(.12,.26,.42,'#8b8e88',0,.3,.16)],[C(.04,.05,1.1,5,'#6b4a34',0,-.1),B(.08,.34,.5,'#c8d2da',0,.34,.18),B(.1,.2,.16,'#59606a',0,.34,-.08)],[C(.05,.06,1.2,5,'#3a2c24',0,-.1),B(.09,.44,.6,'#ff8a3c',0,.38,.2),B(.12,.24,.2,'#ffd27a',0,.38,-.1)]].map(p=>{const m=mesh(p);m.position.set(0,-.62,.12);m.rotation.x=1.35;h.aR.add(m);return m});
  h.lampM=mesh([C(.08,.06,.4,7,'#c6452c',0,-.66,.16,PI/2),C(.1,.08,.1,7,'#fff0c0',0,-.66,.38,PI/2)]);h.aL.add(h.lampM);h.k=k;return h}
let hero=makeHero(0);
function wear(k){if(hero.k===k)return;scene.remove(hero.g);hero=makeHero(k)}

/* 알갱이 효과 */
const PN=220,iP=mkInst(new T.BoxGeometry(1,1,1),PN,new T.MeshBasicMaterial({fog:false}));iP.count=PN;iP.castShadow=iP.receiveShadow=false;const ps=Array.from({length:PN},(_,i)=>{iP.setColorAt(i,TC.set('#fff'));setI(iP,i,0,-50,0,0);return{t:0}});let pi=0;
function puff(x,y,z,c,n=8,v=4,s=.13,up=3,g=12){for(let i=0;i<n;i++){const k=pi++%PN,p=ps[k];Object.assign(p,{x,y,z,vx:rr(-v,v),vy:rr(.4,1.2)*up,vz:rr(-v,v),t:rr(.35,.8),m:.8,s:s*rr(.6,1.4),g});iP.setColorAt(k,TC.set(c))}iP.instanceColor.needsUpdate=true}
function stepP(dt){for(let i=0;i<PN;i++){const p=ps[i];if(p.t<=0)continue;p.t-=dt;p.vy-=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;setI(iP,i,p.x,p.y,p.z,p.t>0?p.s*Math.min(1,p.t*3):0,p.t*5,p.t*4)}}
const rainL=(()=>{const n=420,a=new Float32Array(n*6);for(let i=0;i<n;i++){const x=rr(-16,16),y=rr(0,14),z=rr(-16,16);a.set([x,y,z,x+.05,y+.6,z],i*6)}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));const m=new T.LineSegments(g,new T.LineBasicMaterial({color:0x9fc0dc,transparent:true,opacity:.4}));m.frustumCulled=false;m.visible=false;scene.add(m);return m})();

/* ───── 소리 ───── */
let AC=null,MG,muted=!!store.get('fire-out-mute'),noiseB;
function audio(){if(AC){if(AC.state=='suspended')AC.resume();return}try{AC=new(window.AudioContext||window.webkitAudioContext)();MG=AC.createGain();MG.gain.value=muted?0:.7;const cp=AC.createDynamicsCompressor();MG.connect(cp);cp.connect(AC.destination);noiseB=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=noiseB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=R()*2-1}catch(e){AC=null}}
function tone(f,d,ty='sine',v=.2,to=f,at=0){if(!AC||muted)return;const t=AC.currentTime+at,o=AC.createOscillator(),g=AC.createGain();o.type=ty;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g);g.connect(MG);o.start(t);o.stop(t+d+.02)}
function nz(d,f,v=.2,ty='bandpass',q=1,at=0){if(!AC||muted)return;const t=AC.currentTime+at,s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain();s.buffer=noiseB;s.loop=true;b.type=ty;b.frequency.value=f;b.Q.value=q;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(b);b.connect(g);g.connect(MG);s.start(t,R());s.stop(t+d)}
const sfx={swing(){nz(.14,900,.12)},chop(){nz(.07,1500,.4);tone(190*rr(.9,1.1),.12,'triangle',.4,90)},fall(){nz(.7,300,.4,'lowpass');tone(80,.5,'sine',.5,35,.3)},hit(){nz(.09,700,.5);tone(150,.14,'square',.16,60)},pick(){tone(620*rr(.95,1.05),.08,'triangle',.18,930)},feed(){nz(.5,900,.25);tone(130,.3,'sine',.3,240)},hurt(){tone(220,.25,'sawtooth',.2,80);nz(.15,400,.4)},eat(){for(let i=0;i<3;i++)nz(.06,1200,.25,'bandpass',2,i*.12)},make(){[0,.14,.28].forEach((t,i)=>{tone(700+i*120,.1,'square',.09,500,t);nz(.05,2500,.2,'bandpass',2,t)})},up(){[392,494,587,784].forEach((f,i)=>tone(f,.4,'triangle',.2,f,i*.1))},dawn(){[330,392,494,587,659].forEach((f,i)=>tone(f,.7,'sine',.16,f,i*.13))},dusk(){tone(110,1.8,'sawtooth',.1,52);tone(116,1.8,'sawtooth',.08,55)},thud(v){tone(62,.3,'sine',.9*v,28);nz(.12,160,.7*v,'lowpass')},roar(){tone(95,.9,'sawtooth',.3,40);tone(143,.9,'square',.12,50);nz(.8,500,.35)},splash(){nz(.6,2200,.35,'highpass')},click(){tone(1500,.03,'square',.08)},growl(){tone(85,.4,'sawtooth',.13,60)},no(){tone(160,.12,'square',.08,130)}};
let musT=0,musI=0;const PEN=[220,261.6,293.7,329.6,392,440,523.3,587.3];
function music(dt,n){if(!AC||muted)return;musT-=dt;if(musT>0)return;musI++;if(n<.5){musT=.62;const pat=[0,-1,3,4,-1,2,-1,5,4,-1,3,-1,1,2,-1,-1][musI%16];if(pat>=0)tone(PEN[(pat+(musI>>4)%3)%8],1.3,'sine',.07)}else{musT=2.1;tone(PEN[musI%3]/4,2.6,'triangle',.1);if(musI%2)tone(PEN[[4,3,1,2][(musI>>1)%4]]*1.5,1.8,'sine',.025);for(let i=0;i<4;i++)tone(4200,.04,'sine',.018,4300,rr(0,1.8))}}
$('mute').onclick=()=>{muted=!muted;store.set('fire-out-mute',muted);audio();if(MG)MG.gain.value=muted?0:.7;muteI()};
const muteI=()=>$('mute').innerHTML=ico(muted?'mut':'snd');muteI();

/* ───── 상태 ───── */
let net=null,eid=0;const cli=()=>!!net&&net.host!==net.id,run=()=>mode=='play'||!!net&&(mode=='craft'||mode=='pause');
let S,mode='title',t=0,night=false,pl,ens=[],items=[],falls=[],near=null,shake=0,hold=0,goalT='',lastBy='',mapT=0,raidLeft=0,raidT=0,raidAng=0,wT=0,bossDue=false;
const fresh=()=>({v:1,seed:R()*1e9|0,nights:0,cyc:0,hp:100,hun:100,fuel:55,burn:0,lvl:1,bag:{wood:0,scrap:0,coal:0},stock:{wood:0,scrap:0},food:{berry:0,meat:0,cooked:0,carrot:0},band:1,axe:0,bagLv:0,map:0,bed:0,fence:0,fhp:0,traps:0,garden:0,roof:0,lamp:0,kids:[0,0,0,0],chests:[],trees:{},bush:{},got:0});
const load=()=>{const s=store.get(KEY);return s&&s.v==1&&Array.isArray(s.kids)?s:null};
const cap=()=>config.cap[S.bagLv],bagN=()=>S.bag.wood+S.bag.scrap+S.bag.coal,have=k=>(S.bag[k]||0)+(S.stock[k]||0);
const pay=(k,n)=>{const a=Math.min(S.bag[k],n);S.bag[k]-=a;n-=a;if(n)S.stock[k]-=n};
const crew=()=>net?Math.max(1,net.list.length):1;
const maxFuel=()=>100+(S.lvl-1)*20,fireR=()=>S.fuel<=0?0:7+Math.min(1,S.fuel/70)*7+S.lvl*.8;
const saved=()=>S.kids.filter(k=>k==2).length,perDawn=()=>1+saved()*2+(S.bed?1:0),finalN=()=>S.nights>=98,nightLen=()=>finalN()?config.finalNight:config.night;

function build(seed){const r=rngOf(seed);trees=[];bushes=[];chests=[];kids=[];Hsh.clear();solids=[];props.clear();
  const sites=[];const base=r()*PI*2;
  KD.forEach((k,i)=>{const a=base+i*2.2+r()*.5;sites.push({x:Math.cos(a)*k.r,z:Math.sin(a)*k.r,r:9,kid:i})});
  const free=(x,z,d)=>sites.every(s=>Math.hypot(s.x-x,s.z-z)>s.r+d);
  const place=(n,r0,r1,rad,fn)=>{for(let i=0,g=0;i<n&&g<n*40;g++){const a=r()*PI*2,q=Math.sqrt(lerp(r0*r0,r1*r1,r())),x=Math.cos(a)*q,z=Math.sin(a)*q;if(!free(x,z,rad+3))continue;sites.push({x,z,r:rad});fn(x,z,i);i++}};
  // 버려진 곳마다 상자 하나
  const mkChest=(x,z)=>{const i=chests.length,g=grp(mesh([B(1.1,.6,.75,'#8a5e34',0,.3),B(1.14,.1,.79,'#d2a13f',0,.12),B(.2,.24,.06,'#d2a13f',0,.55,.4)]));const l=mesh([B(1.1,.28,.75,'#a5743f',0,.14,.375),B(.16,.3,.79,'#d2a13f',0,.15,.375)]);l.position.set(0,.6,-.375);g.add(l);g.position.set(x,H(x,z),z);g.rotation.y=r()*6;props.add(g);chests.push({x,z,g,l,i,r:Math.hypot(x,z)})};
  const deco=[()=>[B(2.4,.06,2.6,'#5f7f8c',-.8,.85,0,0,0,.9),B(2.4,.06,2.6,'#4f6b78',.8,.85,0,0,0,-.9)],()=>[0,1,2,3,4,5].map(i=>P(new T.DodecahedronGeometry(.85-i*.12,0),i%2?'#8a8d85':'#73766f',(i%2)*.1,.4+i*.55,0,i)),()=>[C(1.1,1.2,1,10,'#73766f',0,.5),C(.85,.85,.02,10,'#12202a',0,1.01),C(.08,.08,2.4,5,'#6b4a34',-1,1.6),C(.08,.08,2.4,5,'#6b4a34',1,1.6),K(1.7,.8,4,'#8a4b30',0,3.1,0,0,PI/4)],()=>[C(1.1,1.8,5,9,'#5b4030',0,2.5),S0(3.2,'#a34a28',0,7),S0(2.4,'#c9682f',2,6),S0(2.4,'#8f3d25',-2,6.2,.6),...[0,1,2,3,4,5].map(i=>B(.16,1.4,.04,['#d2452c','#f4ecdc','#3f78a8','#e6b04a'][i%4],Math.cos(i)*1.55,2.2,Math.sin(i)*1.55,0,-i+PI/2)),P(new T.TorusGeometry(1.5,.1,5,12),'#d9c08a',0,2.9,0,PI/2)]];
  place(18,17,126,3.5,(x,z,i)=>{const m=mesh(deco[i%4]());m.position.set(x,H(x,z),z);m.rotation.y=r()*6;props.add(m);solids.push({x,z,r:i%4==0?1.3:i%4==3?1.8:1.2});const a=r()*6;mkChest(x+Math.cos(a)*3,z+Math.sin(a)*3)});
  sites.filter(s=>s.kid!=null).forEach(s=>{const i=s.kid,m=mesh([...Array.from({length:7},(_,j)=>{const a=j/7*4.4+.95+PI/2;return P(new T.DodecahedronGeometry(1.15,0),j%2?'#5e645e':'#4a504b',Math.cos(a)*2.5,.7,Math.sin(a)*2.5,j)}),P(new T.DodecahedronGeometry(2.4,0),'#545a54',0,2.9,-1)]),fa=Math.atan2(-s.x,-s.z);m.position.set(s.x,H(s.x,s.z),s.z);m.rotation.y=fa;props.add(m);solids.push({x:s.x-Math.sin(fa)*2.2,z:s.z-Math.cos(fa)*2.2,r:1.6});kids[i]={x:s.x,z:s.z,a:fa}});
  see(props);let n=0;chunks.forEach(m=>{scene.remove(m);m.dispose()});chunks=[];const step=6.6;
  for(let gx=-138;gx<138;gx+=step)for(let gz=-138;gz<138;gz+=step){const x=gx+r()*step*.85,z=gz+r()*step*.85,d=Math.hypot(x,z),ty=vn(x*.03+5,z*.03)+r()*.3>.62?1:0,s=.8+r()*.55,ry=r()*6,cl=LEAF[r()*4|0];
    if(d<14.5||d>138||n>=MAXT||r()<.1||!free(x,z,.3))continue;const tr={x,z,y:H(x,z)-.1,ty,s,ry,i:n,cl,hp:4,sh:0};n++;trees.push(tr);const key=hk(x,z);(Hsh.get(key)||Hsh.set(key,[]).get(key)).push(tr)}
  chunked(pineG,treeMat,trees.filter(q=>!q.ty),1,42);chunked(mapG,treeMat,trees.filter(q=>q.ty),1,42);iStump.count=n;
  let g=0;while(bushes.length<56&&g++<3000){const a=r()*PI*2,q=Math.sqrt(lerp(225,125*125,r())),b=bushes.length<9?lerp(15,36,r()):q,x=Math.cos(a)*b,z=Math.sin(a)*b;if(free(x,z,1))bushes.push({x,z,i:bushes.length})}
  iBush.count=iBerry.count=bushes.length;bushes.forEach(b=>setI(iBush,b.i,b.x,H(b.x,b.z),b.z,1,b.x));
  const gl=[];for(let i=0;i<2600;i++){const a=r()*PI*2,q=Math.sqrt(lerp(81,132*132,Math.pow(r(),1.25))),x=Math.cos(a)*q,z=Math.sin(a)*q;gl.push({x,z,y:H(x,z),s:.7+r()*.9,ry:r()*6})}chunked(grassG,grassMat,gl,0,42);
  iRock.count=130;for(let i=0;i<130;i++){const a=r()*PI*2,q=Math.sqrt(lerp(200,130*130,r())),x=Math.cos(a)*q,z=Math.sin(a)*q;setI(iRock,i,x,H(x,z)-.1,z,.4+r()*1.1,r()*6)}
}
const treeUp=tr=>!(S.trees[tr.i]>S.cyc);
function drawTree(tr,rx=0,rz=0){const up=treeUp(tr);setI(tr.m,tr.k,tr.x,tr.y,tr.z,up?tr.s:0,tr.ry,rx,rz);setI(iStump,tr.i,tr.x,tr.y,tr.z,up?0:tr.s)}
function refresh(){trees.forEach(t=>{t.hp=4;drawTree(t)});bushes.forEach(b=>setI(iBerry,b.i,b.x,H(b.x,b.z),b.z,S.bush[b.i]>S.cyc?0:1,b.x));chests.forEach(c=>c.l.rotation.x=S.chests.includes(c.i)?-1.9:0);
  for(const k in built)built[k].visible=!!S[k];fence.visible=S.fence>0&&S.fhp>0;traps.forEach((m,i)=>m.visible=i<S.traps);hero.tools.forEach((m,i)=>m.visible=i==S.axe);
  kidM.forEach((m,i)=>placeKid(i))}
function placeKid(i){const m=kidM[i],k=kids[i];m.busy=0;if(S.kids[i]==2){const a=[.95,2.2,3.9,5.1][i],x=Math.cos(a)*3.9,z=Math.sin(a)*3.9;m.g.position.set(x,0,z);m.g.rotation.y=Math.atan2(-x,-z);m.g.scale.setScalar(.62);k.x=x;k.z=z}else{m.g.position.set(k.x,H(k.x,k.z),k.z);m.g.rotation.y=k.a}m.g.visible=true}
function clearEn(){ens.forEach(e=>scene.remove(e.m.g));ens=[];items.forEach(i=>scene.remove(i.m));items=[];falls.forEach(f=>scene.remove(f.m));falls=[]}
function begin(s){S=s;build(S.seed);clearEn();refresh();t=0;night=false;raidLeft=0;if(!net)wear(0);const sl=net?mySlot():0;pl={x:[0,2.6,-2.6,4.4][sl],z:[4.5,4.3,4.3,1.5][sl],down:false,rv:0,ly:PI,yaw:PI,vx:0,vz:0,cd:0,sw:0,ph:0,inv:0,lamp:false,bat:100,carry:-1,dead:false};look.yaw=PI;look.pitch=.24;
  jang.st='idle';jang.x=RAID[0]?22:22;jang.z=-20;jang.yaw=Math.atan2(-22,20);jang.cool=0;mistR=config.radius[S.lvl];spawnDay();snap()}
const RKEY='fire-out-room-v1',ok1=s=>s&&s.v==1&&Array.isArray(s.kids)?s:null;const snap=()=>{if(!cli())store.set(net?RKEY:KEY,{...S,kids:S.kids.map(k=>k==1?0:k)})};

/* ───── 적과 동물 ───── */
function spawn(ty,x,z,o={}){const m=ty=='gob'?goblin():BST[ty](),c=config[ty]||{hp:8,sp:5.2},hp=c.hp*(1+S.nights*.009)*(1+(crew()-1)*.3);
  const bar=new T.Mesh(new T.PlaneGeometry(1,.1),new T.MeshBasicMaterial({color:0xe2473f,depthTest:false,fog:false}));bar.position.y=ty=='bear'?3:ty=='gob'?2.6:1.8;bar.visible=false;bar.renderOrder=5;m.g.add(bar);
  scene.add(m.g);const e={ty,m,x,z,hx:x,hz:z,hp,mx:hp,sp:c.sp||5,dmg:c.dmg||0,yaw:R()*6,st:'idle',t:rr(0,2),ph:R()*6,kx:0,kz:0,fl:0,bar,id:++eid,...o};ens.push(e);return e}
function scrapDay(){const Rn=config.radius[S.lvl];for(let i=0;i<4+S.lvl;i++){const a=R()*7,r=rr(18,Rn-3);drop('scrap',Math.cos(a)*r,Math.sin(a)*r)}}
function spawnDay(){scrapDay();if(cli())return;const Rn=config.radius[S.lvl];
  for(let i=ens.filter(e=>e.ty=='rabbit').length;i<7+S.lvl;i++){const a=R()*7,r=rr(17,Rn-3);spawn('rabbit',Math.cos(a)*r,Math.sin(a)*r)}
  if(S.lvl>1)for(let i=ens.filter(e=>e.ty=='wolf'&&e.kid==null).length;i<S.lvl;i++){const a=R()*7,r=rr(43,Rn-4);spawn('wolf',Math.cos(a)*r,Math.sin(a)*r)}
  KD.forEach((k,i)=>{if(S.kids[i]==0&&S.lvl>=i+2&&!kids[i].g){kids[i].g=1;k.g.forEach((ty,j)=>{const a=j*2.1;spawn(ty,kids[i].x+Math.cos(a)*5,kids[i].z+Math.sin(a)*5,{kid:i})})}})}
const ITG={wood:geo([C(.15,.15,.8,7,'#6b4a34',0,0,0,0,0,PI/2),C(.12,.12,.82,7,'#d2a970',0,0,0,0,0,PI/2)]),scrap:geo([C(.26,.26,.14,8,'#9aa6b0',0,0,0,PI/2),B(.6,.14,.12,'#c0763a',0,0,0,0,0,.6)]),coal:geo([P(new T.DodecahedronGeometry(.25,0),'#2b2b33')]),meat:geo([S0(.24,'#c74a48'),C(.05,.05,.5,5,'#f4ecdc',.25,0,0,0,0,1.5)]),berry:geo([S0(.14,'#e63b4e'),S0(.13,'#e63b4e',.18,.05)]),band:geo([B(.45,.3,.3,'#f4ecdc'),B(.2,.31,.08,'#d2452c'),B(.08,.31,.2,'#d2452c')])};
function drop(ty,x,z,n=1){for(let i=0;i<n;i++){const m=mesh(ITG[ty]);scene.add(m);items.push({ty,m,x:x+(n>1?rr(-.9,.9):0),z:z+(n>1?rr(-.9,.9):0),y:H(x,z)+1,vy:3,a:0,full:0})}while(items.length>90)scene.remove(items.shift().m)}
function hurtE(e,d,fx,fz,k=5){if(e.hp<=0)return;e.hp-=d;e.fl=.12;e.kx+=fx*k;e.kz+=fz*k;e.bar.visible=true;const y=H(e.x,e.z)+1;puff(e.x,y,e.z,e.ty=='gob'?'#7fc4e0':'#f4ecdc',7);sfx.hit();shake=Math.max(shake,.16);
  if(!e.boss&&(e.st=='wind'||e.st=='pour')){e.st='chase';e.t=.3}if(e.ty!='rabbit'&&e.ty!='gob'&&e.st!='chase')e.st='chase';
  if(e.hp<=0){e.st='dead';e.t=.55;puff(e.x,y,e.z,'#ffd27a',10,5)}}
function loot(e){const L={wolf:[['meat',2]],boar:[['meat',3]],bear:[['meat',5],['scrap',4],['coal',2]],rabbit:[['meat',1]],gob:[['scrap',e.boss?6:1+(R()<.5)],...(e.boss?[['coal',2]]:[])]}[e.ty];L.forEach(l=>drop(l[0],e.x,e.z,l[1]));if(e.ty=='gob'&&R()<.18)drop('coal',e.x,e.z)}
function hurtP(d,x,z,by){if(pl.inv>0||pl.dead||pl.down||!run())return;S.hp-=d;pl.inv=.8;lastBy=by;const a=Math.atan2(pl.x-x,pl.z-z);pl.vx+=Math.sin(a)*11;pl.vz+=Math.cos(a)*11;shake=.6;flash=.5;sfx.hurt();if(navigator.vibrate)try{navigator.vibrate(60)}catch(e){}if(S.hp<=0)faint()}
function faint(){if(!net){end(false);return}S.hp=0;S.hun=Math.max(S.hun,25);pl.down=true;pl.rv=0;pl.lamp=false;pl.carry=-1;atk=false;say('쓰러졌다!','친구가 곁에 3초 있으면 일어납니다.');net.now=1}
/* 살아 있는 사람들. 혼자면 나 하나 */
function alive(){const a=pl.down||pl.dead?[]:[pl];if(net)for(const k in net.rem)if(!net.rem[k].down)a.push(net.rem[k]);return a}
function nearP(x,z){let b=null,bd=1e9;for(const p of alive()){const d=(p.x-x)**2+(p.z-z)**2;if(d<bd){bd=d;b=p}}return b||{x:900,z:900}}
function hurtT(p,d,x,z,by){if(p===pl)hurtP(d,x,z,by);else if(p.id&&!(p.inv>uT.value)){p.inv=uT.value+.8;send({k:'hurt',to:p.id,d,x,z,by})}}
/* 모두에게 알림 */
function tell(w,a,b='',s=''){w=='say'?say(a,b):toast(a);if(s)sfx[s]();if(net&&!cli())send({k:'tell',w,a,b,s})}
let flash=0;
function solid(o,r){for(const s of solids){const dx=o.x-s.x,dz=o.z-s.z,d=Math.hypot(dx,dz),m=s.r+r;if(d<m&&d>.001){o.x=s.x+dx/d*m;o.z=s.z+dz/d*m}}
  const cx=Math.floor(o.x/8),cz=Math.floor(o.z/8);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const L=Hsh.get((cx+i+500)*1000+cz+j+500);if(L)for(const q of L){if(!treeUp(q))continue;const dx=o.x-q.x,dz=o.z-q.z,m=.36*q.s+r,d=dx*dx+dz*dz;if(d<m*m&&d>.0001){const k=m/Math.sqrt(d);o.x=q.x+dx*k;o.z=q.z+dz*k}}}}
function stepE(e,dt){const m=e.m;
  if(e.st=='dead')return deadE(e,dt);
  tintE(e,dt);e.t-=dt;
  const tp=nearP(e.x,e.z),dx=tp.x-e.x,dz=tp.z-e.z,d=Math.hypot(dx,dz)||.01;let mx=0,mz=0,sp=e.sp,want=e.yaw;
  if(e.ty=='rabbit'){if(d<8){mx=-dx/d;mz=-dz/d;e.st='run'}else{if(e.t<0){e.t=rr(1,3);e.a=R()<.5?null:R()*7}if(e.a!=null){mx=Math.sin(e.a);mz=Math.cos(e.a);sp=1.8}}if(Math.hypot(e.x,e.z)<15){mx=e.x/15;mz=e.z/15}}
  else if(e.ty=='gob'){const r=Math.hypot(e.x,e.z);
    if(e.st=='flee'){mx=e.x/r;mz=e.z/r;sp=6;if(r>42)return false}
    else if(e.st=='pour'){want=Math.atan2(-e.x,-e.z);m.jar.rotation.x=lerp(m.jar.rotation.x,1.6,dt*4);m.jar.position.z=.6;if(e.t<=0){S.fuel=Math.max(0,S.fuel-(e.boss?40:15));puff(0,1,0,'#9fd8f0',24,3,.16,5);puff(0,1.5,0,'#c8ccd0',12,1.5,.35,3,-1);sfx.splash();tell('toast','도깨비가 불에 물을 부었어요!');e.st='flee';m.jar.visible=false}}
    else if(d<2&&e.st!='wind'&&e.t<0){e.st='wind';e.t=.5}
    else if(e.st=='wind'){want=Math.atan2(dx,dz);if(e.t<=0){if(d<2.3)hurtT(tp,e.dmg,e.x,e.z,'물동이 도깨비');e.st='chase';e.t=1.6}}
    else if(S.fence&&S.fhp>0&&r<12.4&&r>10.5){S.fhp-=dt*7;if(R()<dt*4){puff(e.x*.9,1,e.z*.9,'#c9a26c',4);sfx.chop()}want=Math.atan2(-e.x,-e.z);if(S.fhp<=0){fence.visible=false;tell('toast','울타리가 무너졌어요!');sfx.fall()}}
    else if(r<2.6){e.st='pour';e.t=1.5}else{mx=-e.x/r;mz=-e.z/r}
    if(e.st!='pour')m.jar.position.z=lerp(m.jar.position.z,0,.2);
    traps.forEach((q,i)=>{if(q.visible&&q.userData.cd<=0&&Math.hypot(q.position.x-e.x,q.position.z-e.z)<1.5){q.userData.cd=9;hurtE(e,45,-e.x/r,-e.z/r,-4);if(e.hp<=0){if(net){S.stock.scrap++;net.dirty=1}else loot(e)}puff(e.x,.6,e.z,'#aab2ba',8)}})}
  else{const home=Math.hypot(e.x-e.hx,e.z-e.hz),inFire=Math.hypot(tp.x,tp.z)<fireR();
    if(e.st=='idle'){if(d<(e.kid!=null?11:9)&&!inFire){e.st='chase';e.t=.4;sfx.growl()}else{if(e.t<0){e.t=rr(1.5,4);e.a=R()<.4?null:home>7?Math.atan2(e.hx-e.x,e.hz-e.z):R()*7}if(e.a!=null){mx=Math.sin(e.a);mz=Math.cos(e.a);sp=1.4}}}
    else if(e.st=='chase'){const reach=e.ty=='bear'?3:1.9;if(home>30||inFire&&Math.hypot(e.x,e.z)<fireR()+3){e.st='back';e.t=4}else if(d<reach){if(e.t<=0){e.st='wind';e.t=e.ty=='bear'?.75:.5;sfx.growl()}want=Math.atan2(dx,dz)}else{mx=dx/d;mz=dz/d}}
    else if(e.st=='wind'){want=Math.atan2(dx,dz);if(e.t<=0){if(d<(e.ty=='bear'?3.8:2.5))hurtT(tp,e.dmg,e.x,e.z,{wolf:'늑대',boar:'멧돼지',bear:'반달곰'}[e.ty]);e.kx+=dx/d*4;e.kz+=dz/d*4;e.st='chase';e.t=e.ty=='bear'?1.1:.9}}
    else if(e.st=='back'){mx=(e.hx-e.x)/(home||1);mz=(e.hz-e.z)/(home||1);if(home<2||e.t<0)e.st='idle'}}
  const mv=Math.hypot(mx,mz);if(mv>.05)want=Math.atan2(mx,mz);
  e.x+=(mx*sp+e.kx)*dt;e.z+=(mz*sp+e.kz)*dt;const f=Math.exp(-7*dt);e.kx*=f;e.kz*=f;solid(e,.4);
  for(const o of ens)if(o!==e&&o.st!='dead'){const ax=e.x-o.x,az=e.z-o.z,q=ax*ax+az*az;if(q<1.1&&q>.0001){const k=(1.05-Math.sqrt(q))*.5/Math.sqrt(q);if(k>0){e.x+=ax*k;e.z+=az*k}}}
  const rad=Math.hypot(e.x,e.z),lim=config.radius[S.lvl];if(rad>lim&&e.ty!='gob'&&e.kid==null){e.x*=lim/rad;e.z*=lim/rad}
  animE(e,mv,sp,want,dt);return true}
function deadE(e,dt){const g=e.m.g;e.t-=dt;g.rotation.z=(1-e.t/.55)*1.5;g.scale.setScalar((e.boss?1.5:e.ty=='gob'?.82:1)*clamp(e.t/.3,.01,1));return e.t>0}
function tintE(e,dt){e.fl-=dt;e.m.mat.emissive.setHex(e.fl>0?0x99887a:e.st=='wind'?0x661a10:0)}
function animE(e,mv,sp,want,dt){const m=e.m,g=m.g;if(m.jar){const q=e.st=='pour';m.jar.visible=e.st!='flee';if(!q)m.jar.rotation.x=0}
  e.yaw=angLerp(e.yaw,want,1-Math.exp(-9*dt));g.position.set(e.x,H(e.x,e.z),e.z);g.rotation.y=e.yaw;e.ph+=mv*sp*dt*2.6;
  if(m.legs){const s=Math.sin(e.ph)*Math.min(.8,mv*.8);m.legs[0].rotation.x=m.legs[3].rotation.x=s;m.legs[1].rotation.x=m.legs[2].rotation.x=-s;m.b.position.y=e.ty=='rabbit'?Math.abs(Math.sin(e.ph*.6))*.35*mv:Math.abs(Math.cos(e.ph))*.05*mv;m.b.rotation.x=e.st=='wind'?.22:0;m.b.position.z=e.st=='wind'?-.25:0}
  else{walk(m,e.ph,Math.min(.8,mv));m.b.rotation.x=e.st=='wind'?-.25:0}
  if(e.bar.visible){e.bar.scale.x=Math.max(.01,e.hp/e.mx);e.bar.quaternion.copy(g.quaternion).invert().multiply(cam.quaternion)}}

/* 장승의 밤: 불빛 밖에서만 움직이고, 손전등을 비추면 멈춘다 */
// 불빛 밖에 있는 사람을 먼저 노린다
function jangP(){const f=fireR(),o=alive().filter(p=>Math.hypot(p.x,p.z)>=f);if(!o.length)return nearP(jang.x,jang.z);return o.reduce((a,b)=>Math.hypot(a.x-jang.x,a.z-jang.z)<Math.hypot(b.x-jang.x,b.z-jang.z)?a:b)}
function awayJ(r){const tp=jangP();for(let i=0;i<20;i++){const a=R()*7;jang.x=tp.x+Math.cos(a)*r;jang.z=tp.z+Math.sin(a)*r;if(Math.hypot(jang.x,jang.z)>fireR()+4)break}}
function stepJ(dt){const j=jang,n=night&&t>config.day+4;j.t+=dt;let shk=0;
  if(!n){j.st='idle';j.eyeM.color.setHex(0x33241a);j.b.position.y=lerp(j.b.position.y,0,.1);j.b.rotation.x*=.9}
  else{const tp=jangP(),dx=tp.x-j.x,dz=tp.z-j.z,d=Math.hypot(dx,dz)||.01,fr=fireR(),pr=Math.hypot(tp.x,tp.z),rage=1+S.nights*.0028+(finalN()?.08:0);
    if(j.st=='idle'){j.st='hunt';j.cool=1;j.hop=0;if(d>38)awayJ(30)}
    j.eyeM.color.setHex(0xff3b1f);
    if(j.cool>0){j.cool-=dt;if(j.st=='gone'&&j.cool<=0){j.st='hunt';awayJ(30)}}
    const lit=j.st!='gone'&&alive().some(p=>{const a=j.x-p.x,b=j.z-p.z,q=Math.hypot(a,b)||.01;return p.lamp&&q<24&&(Math.sin(p.ly)*a+Math.cos(p.ly)*b)/q>.88});j.isLit=lit;
    if(lit){j.lit+=dt;shk=.06;j.eyeM.color.setHex(0xffe0a0);if(R()<dt*8)nz(.05,1800,.08);if(j.lit>2.6){j.lit=0;leaveJ(8);tell('toast','장승이 물러갔어요')}}
    else if(j.st=='hunt'){j.lit=Math.max(0,j.lit-dt*.4);let tx=tp.x,tz=tp.z;const safe=pr<fr;
      if(safe){const a=Math.atan2(j.z,j.x)+.35;tx=Math.cos(a)*(fr+3.5);tz=Math.sin(a)*(fr+3.5)}
      const ex=tx-j.x,ez=tz-j.z,q=Math.hypot(ex,ez)||.01;
      if(!safe&&d<2.5){j.st='slam';j.hop=.42}
      else{j.hop+=dt/(safe?1.25:.62);const ph=j.hop%1;if(ph<.55){const v=(safe?2.4:config.jangSpeed*rage)/.55;if(q>.6){j.x+=ex/q*Math.min(v*dt,q);j.z+=ez/q*Math.min(v*dt,q)}j.b.position.y=Math.sin(ph/.55*PI)*.8;j.thud=true}else{j.b.position.y=0;if(j.thud){j.thud=false;const v=clamp(1-d/42,0,1);sfx.thud(v*v);if(d<14)shake=Math.max(shake,.22*(1-d/14));puff(j.x,H(j.x,j.z)+.2,j.z,'#7a6246',5,2.500,.14,1.5)}}
        const jr=Math.hypot(j.x,j.z);if(fr>0&&jr<fr+1.5){const k=(fr+1.5)/(jr||1);j.x*=k;j.z*=k}}}
    else if(j.st=='slam'){j.hop-=dt;j.b.rotation.x=-.3;if(j.hop<=0){sfx.roar();j.b.rotation.x=.5;if(d<3.4)hurtT(tp,config.jangDmg,j.x,j.z,'장승');leaveJ(8)}}
    j.yaw=angLerp(j.yaw,Math.atan2(dx,dz),1-Math.exp(-6*dt));if(j.st!='slam')j.b.rotation.x*=Math.exp(-6*dt)}
  const vis=j.st!='gone';j.g.visible=vis;if(vis){j.g.position.set(j.x+rr(-shk,shk),H(j.x,j.z),j.z+rr(-shk,shk));j.g.rotation.y=j.yaw;const w=n?-.9+Math.sin(j.t*3)*.25:0;j.aL.rotation.x=w;j.aR.rotation.x=w}}
function leaveJ(c){puff(jang.x,2,jang.z,'#5a4636',20,3,.25,3);jang.st='gone';jang.cool=c}

/* ───── 행동 ───── */
const J={wood:'장작',scrap:'고철',coal:'숯',meat:'생고기',berry:'산딸기',band:'붕대'};
function findNear(){const p=pl,dd=(o)=>Math.hypot(o.x-p.x,o.z-p.z);let b=null,bd=9;const c=(d,m,o)=>{if(d<m&&d<bd){bd=d;b=o}};
  if(p.down)return null;if(p.carry<0)kids.forEach((k,i)=>{if(S.kids[i]==0&&S.lvl>=i+2)c(dd(k),3.2,{ty:'kid',i,l:ens.some(e=>e.kid==i&&e.st!='dead')?'먼저 주변 짐승을 쫓아내세요':KD[i].n+' 업기'})});
  chests.forEach(k=>{if(!S.chests.includes(k.i))c(dd(k),2.6,{ty:'chest',c:k,l:'상자 열기'})});
  bushes.forEach(k=>{if(!(S.bush[k.i]>S.cyc))c(dd(k),2.3,{ty:'bush',b:k,l:'산딸기 따기'})});
  c(dd(BENCH),2.9,{ty:'bench',l:'작업대에서 만들기'});
  const f=Math.hypot(p.x,p.z);if(f<3.9)c(f-1,3,S.food.meat?{ty:'cook',l:`고기 굽기 (${S.food.meat})`}:have('wood')?{ty:'log',l:`장작 넣기 (${have('wood')})`}:S.bag.coal?{ty:'coal',l:`숯 넣기 (${S.bag.coal})`}:{ty:'none',l:'넣을 장작이 없어요'});
  return b}
function srv(o){const q=o;
  if(q.a=='hit'){const e=ens.find(e=>e.id===q.id);if(!e||e.hp<=0)return{};hurtE(e,q.d,q.x,q.z,q.p);return{kill:e.hp<=0?1:0}}
  if(q.a=='jang'){if(jang.st=='gone')return{};leaveJ(12);sfx.roar();return{ok:1}}
  if(q.a=='cut'){const g=trees[q.i];if(!g||!treeUp(g))return{};g.hp-=q.d;g.sh=.3;if(g.hp>0)return{};S.trees[g.i]=S.cyc+3;fell(g,q.r);if(net){send({k:'fell',i:g.i,r:q.r});net.dirty=1}return{fell:1}}
  if(net)net.dirty=1;
  if(q.a=='feed'){if(S.fuel>=maxFuel()-1)return{no:1};if(q.st){if(S.stock.wood<1)return{no:1};S.stock.wood--}const w=q.c?3:1;S.fuel=Math.min(maxFuel(),S.fuel+(q.c?config.coalFuel:config.logFuel));S.burn+=w;puff(0,1,0,'#ffb04a',14,1.6,.12,5,3);
    if(S.lvl<5&&S.burn>=config.need[S.lvl+1]){S.lvl++;tell('say',`모닥불 ${S.lvl}단계`,`안개가 걷혔습니다. ${KD[S.lvl-2].n}의 울음소리가 들려요.`,'up');spawnDay();shake=.4}return{ok:1}}
  if(q.a=='dep'){S.stock.wood+=q.w;S.stock.scrap+=q.s;return{ok:1}}
  if(q.a=='bush'){S.bush[q.i]=S.cyc+2;setI(iBerry,q.i,0,-9,0,0);return{ok:1}}
  if(q.a=='chest'){if(S.chests.includes(q.i))return{};S.chests.push(q.i);chests[q.i].l.rotation.x=-1.9;return{ok:1}}
  if(q.a=='up'){if(S.kids[q.i]!=0||ens.some(e=>e.kid==q.i&&e.st!='dead'))return{};S.kids[q.i]=1;return{ok:1}}
  if(q.a=='home'){if(S.kids[q.i]==2)return{};S.kids[q.i]=2;placeKid(q.i);tell('say',KD[q.i].n+' 구출!',`이제 새벽마다 ${perDawn()}밤씩 지나갑니다.`,'up');puff(0,2,0,'#ffd27a',20,3,.12,5);snap();return{ok:1}}
  if(q.a=='make'){const c=q.c,sh=!PERS.includes(q.i);if(sh&&REC[q.i].done()||S.stock.wood<(c.wood||0)||S.stock.scrap<(c.scrap||0))return{};S.stock.wood-=c.wood||0;S.stock.scrap-=c.scrap||0;if(sh){REC[q.i].go();refresh2()}return{ok:1}}
  return{}}
function ask(o,cb=()=>{}){if(cli())netAsk(o,cb);else cb(srv(o))}
const PERS=[0,1,8,9]; // 도끼·가방·손전등·붕대는 만든 사람 것
function stash(){const w=S.bag.wood,s=S.bag.scrap;if(!(w+s))return 0;S.bag.wood=S.bag.scrap=0;if(cli()){S.stock.wood+=w;S.stock.scrap+=s}ask({a:'dep',w,s});return w+s}
function act(){if(mode!='play'||!near||pl.down)return;const n=near;
  if(n.ty=='log'||n.ty=='coal'){if(S.fuel>=maxFuel()-1){toast('불이 충분히 커요');sfx.no();return}const c=n.ty=='coal',st=!c&&S.bag.wood<1;if(c)S.bag.coal--;else if(!st)S.bag.wood--;sfx.feed();ask({a:'feed',c,st},q=>{if(q.no){if(c)S.bag.coal++;else if(!st)S.bag.wood++}})}
  else if(n.ty=='cook'){S.food.cooked+=S.food.meat;S.food.meat=0;nz(.8,3000,.15,'highpass');toast('고기를 구웠어요')}
  else if(n.ty=='bench')openCraft();
  else if(n.ty=='bush'){S.bush[n.b.i]=S.cyc+2;setI(iBerry,n.b.i,0,-9,0,0);S.food.berry+=2;sfx.pick();puff(n.b.x,1,n.b.z,'#5a7a3c',7,2);toast('산딸기 +2');if(cli())ask({a:'bush',i:n.b.i});else if(net)net.dirty=1}
  else if(n.ty=='chest')ask({a:'chest',i:n.c.i},q=>{if(!q.ok)return;const c=n.c,r=rngOf(S.seed+c.i*77);c.l.rotation.x=-1.9;sfx.up();puff(c.x,H(c.x,c.z)+1,c.z,'#ffd27a',14,2,.1,4);const far=c.r/40|0;drop('scrap',c.x,c.z,3+far+(r()*2|0));if(r()<.55)drop('band',c.x,c.z);if(r()<.5)drop('coal',c.x,c.z,1+(far>1))});
  else if(n.ty=='kid')ask({a:'up',i:n.i},q=>{if(!q.ok){sfx.no();return}pl.carry=n.i;S.kids[n.i]=1;if(net)net.now=1;sfx.up();say(KD[n.i].n+'!','"집에 가고 싶어요…" 모닥불까지 데려가세요.')});
  else sfx.no();near=null}
function eat(){if(mode!='play'||pl.down)return;const f=S.food;if(S.hp<55&&S.band>0){S.band--;S.hp=Math.min(100,S.hp+45);sfx.make();toast('붕대로 체력을 회복했어요');return}
  if(S.hun>94){toast('배가 불러요');return}const k=f.cooked?'cooked':f.carrot?'carrot':f.berry?'berry':f.meat?'meat':null;if(!k){toast('먹을 것이 없어요. 산딸기를 찾아보세요');sfx.no();return}
  f[k]--;S.hun=Math.min(100,S.hun+{cooked:42,carrot:24,berry:11,meat:14}[k]);if(k=='meat'){S.hp=Math.max(1,S.hp-6);toast('생고기는 배가 아파요. 구워 드세요')}sfx.eat()}
function lamp(){if(mode!='play'||pl.down)return;if(!pl.lamp&&pl.bat<3){toast('건전지가 없어요. 불 옆에서 충전하세요');sfx.no();return}pl.lamp=!pl.lamp;sfx.click()}
const front=(o,r)=>{const dx=o.x-pl.x,dz=o.z-pl.z,d=Math.hypot(dx,dz);return d<r?d:99};
function target(r){let b=null,bd=99;for(const e of ens)if(e.st!='dead'){const d=front(e,r+(e.ty=='bear'?.9:0));if(d<bd){bd=d;b=e}}if(b)return b;
  if(S.axe==2&&jang.st!='gone'&&jang.st!='idle'&&front(jang,r+.5)<99)return jang;
  bd=99;const cx=Math.floor(pl.x/8),cz=Math.floor(pl.z/8);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const q of Hsh.get((cx+i+500)*1000+cz+j+500)||[]){if(!treeUp(q))continue;let d=front(q,r-.2);if(d<99){const a=Math.atan2(q.x-pl.x,q.z-pl.z);d+=(1-Math.cos(a-pl.yaw))*1.2;if(d<bd){bd=d;b=q}}}return b}
function swing(){if(pl.cd>0)return;pl.cd=.44;pl.sw=.3;pl.hitAt=.15;const g=target(3.1);if(g)pl.yaw=Math.atan2(g.x-pl.x,g.z-pl.z);sfx.swing()}
function strike(){const g=target(3);if(!g)return;const dx=g.x-pl.x,dz=g.z-pl.z,d=Math.hypot(dx,dz)||1;
  if(g===jang){sfx.hit();shake=.4;ask({a:'jang'},q=>{if(q.ok)toast('불도끼로 장승을 쫓아냈어요!')})}
  else if(typeof g.ty=='string'){const x=dx/d,z=dz/d,D=[13,21,36][S.axe];if(cli()){g.fl=.12;g.bar.visible=true;puff(g.x,H(g.x,g.z)+1,g.z,g.ty=='gob'?'#7fc4e0':'#f4ecdc',7);sfx.hit();shake=Math.max(shake,.16)}ask({a:'hit',id:g.id,d:D,x,z,p:g.ty=='bear'?1.5:6},q=>{if(q.kill)loot(g)})}
  else{const D=[1,2,4][S.axe],a=Math.atan2(dx,dz);g.sh=.3;sfx.chop();shake=Math.max(shake,.07);puff(lerp(pl.x,g.x,.75),H(g.x,g.z)+1.1,lerp(pl.z,g.z,.75),'#d2a970',6,2.500,.1);ask({a:'cut',i:g.i,d:D,r:a},q=>{if(q.fell){fell(g,a);g.mine=1}})}}
function fell(q,a){if(q.ft&&uT.value-q.ft<3)return;q.ft=uT.value;q.mine=0;S.trees[q.i]=S.cyc+3;drawTree(q);const m=mesh(q.ty?mapG:pineG);m.position.set(q.x,q.y,q.z);m.scale.setScalar(q.s);scene.add(m);falls.push({m,a,t:0,q});nz(.3,500,.3)}
function openCraft(){if(pl.down)return;if(Math.hypot(pl.x,pl.z)>14){toast('작업대는 캠프에 있어요');sfx.no();return}mode='craft';freeMouse();if(net)stash();$('hud').hidden=true;$('craft').hidden=false;drawCraft()}
const REC=[
 {n:()=>S.axe?'불도끼':'쇠도끼',d:()=>S.axe?'나무를 한 번에 베고, 장승도 쫓아냅니다':'나무를 두 번에 베고, 더 아프게 때립니다',c:()=>S.axe?{wood:8,scrap:14,coal:2}:{wood:4,scrap:5},done:()=>S.axe>1,go:()=>S.axe++},
 {n:()=>'큰 가방',d:()=>`가방 ${cap()}칸 → ${config.cap[S.bagLv+1]||cap()}칸`,c:()=>S.bagLv?{wood:4,scrap:12}:{wood:3,scrap:4},done:()=>S.bagLv>1,go:()=>S.bagLv++},
 {n:()=>'지도',d:()=>'상자와 아이들 위치가 지도에 보입니다',c:()=>({wood:5}),done:()=>S.map,go:()=>S.map=1},
 {n:()=>'침대',d:()=>'새벽마다 밤이 하나 더 지나갑니다',c:()=>({wood:14,scrap:5}),done:()=>S.bed,go:()=>S.bed=1},
 {n:()=>S.fence?'울타리 고치기':'울타리',d:()=>S.fence?`튼튼함 ${Math.max(0,Math.ceil(S.fhp))} / 100`:'도깨비가 부수는 동안 시간을 법니다',c:()=>S.fence?{wood:5}:{wood:14},done:()=>S.fence&&S.fhp>95,go:()=>{S.fence=1;S.fhp=100}},
 {n:()=>`덫 (${S.traps}/4)`,d:()=>'도깨비가 오는 길목에 놓습니다',c:()=>({wood:2,scrap:4}),done:()=>S.traps>3,go:()=>S.traps++},
 {n:()=>'텃밭',d:()=>'새벽마다 당근 2개가 자랍니다',c:()=>({wood:10}),done:()=>S.garden,go:()=>S.garden=1},
 {n:()=>'비 가림막',d:()=>'비가 와도 불이 빨리 꺼지지 않습니다',c:()=>({wood:8,scrap:6}),done:()=>S.roof,go:()=>S.roof=1},
 {n:()=>'밝은 손전등',d:()=>'건전지가 두 배 오래갑니다',c:()=>({scrap:7}),done:()=>S.lamp,go:()=>S.lamp=1},
 {n:()=>'붕대',d:()=>'체력 45 회복. 체력이 낮을 때 먹기 버튼으로 씁니다',c:()=>({scrap:3}),done:()=>false,go:()=>S.band++}];
const stockOf=k=>k=='coal'?S.bag.coal:have(k);
function drawCraft(){$('stk').innerHTML=['wood','scrap','coal'].map(k=>`<span>${ico(k)}${stockOf(k)}</span>`).join('');
  $('list').innerHTML=REC.map((r,i)=>{const dn=r.done(),c=r.c(),ok=!dn&&Object.keys(c).every(k=>stockOf(k)>=c[k]);return`<button data-i="${i}" class="${dn?'done':ok?'ok':''}"><b>${r.n()}</b><em>${dn?'완료':Object.keys(c).map(k=>`<i class="${stockOf(k)<c[k]?'no':''}">${ico(k)}${c[k]}</i>`).join('')}</em><span>${r.d()}</span></button>`}).join('')}
function make(i){const r=REC[i];if(r.done())return false;const c=r.c();if(!Object.keys(c).every(k=>stockOf(k)>=c[k])){sfx.no();return false}stash();
  ask({a:'make',i,c},q=>{if(!q.ok){sfx.no();return}S.bag.coal-=c.coal||0;if(PERS.includes(i))r.go();sfx.make();refresh2();if(net)saveMe();if(mode=='craft')drawCraft()});return true}
function refresh2(){for(const k in built)built[k].visible=!!S[k];fence.visible=S.fence>0&&S.fhp>0;traps.forEach((m,i)=>m.visible=i<S.traps);hero.tools.forEach((m,i)=>m.visible=i==S.axe)}
$('list').onclick=e=>{const b=e.target.closest('button');if(b){make(+b.dataset.i);drawCraft()}};
$('cx').onclick=()=>{mode='play';$('hud').hidden=false;$('craft').hidden=true};

/* ───── 하루의 흐름 ───── */
function dusk(){night=true;if(net)net.dirty=1;sfx.dusk();const f=finalN(),raid=f||S.cyc%2==1||S.cyc>5;raidLeft=raid?Math.round(Math.min(f?20:13,2+(S.cyc*.7|0)+(S.nights/14|0))*(1+(crew()-1)*.35)):0;bossDue=f||S.cyc>=5&&S.cyc%3==2;raidT=8;raidAng=R()*4|0;S.rain=S.cyc>1&&rngOf(S.seed+S.cyc*31)()<.3&&!f;
  if(f)tell('say','아흔아홉 번째 밤','장승이 마지막으로 불을 노립니다. 새벽까지 지키세요!');else if(raid)tell('say','도깨비가 온다','물동이로 불을 끄려 합니다. 막으세요!');else tell('say',S.rain?'비 오는 밤':'밤이 온다',S.rain?'불이 빨리 꺼집니다. 장작을 넉넉히 넣으세요.':'불빛 밖에는 장승이 돌아다닙니다.')}
function dawn(){const f=finalN();night=false;t=0;ens=ens.filter(e=>{if(e.ty=='gob'){scene.remove(e.m.g);return false}return true});raidLeft=0;S.rain=false;pl.lamp=false;
  if(f){S.nights=99;end(true);return}
  const n=perDawn();S.nights=Math.min(98,S.nights+n);S.cyc++;if(S.kids[1]==2)S.stock.wood+=4;if(S.kids[2]==2)S.stock.scrap+=3;
  trees.forEach(q=>{if(S.trees[q.i]==S.cyc){delete S.trees[q.i];q.hp=4;drawTree(q)}});bushes.forEach(b=>{if(S.bush[b.i]==S.cyc)setI(iBerry,b.i,b.x,H(b.x,b.z),b.z,1,b.x)});
  const g=myDawn();spawnDay();tell('say','새벽이 왔다',`${n}밤이 지났습니다.`+(g.length?` 캠프에 생긴 것: ${g.join(', ')}`:''),'dawn');snap();if(net){net.dirty=1;saveMe()}const b=store.get(BEST)||0;if(S.nights>b)store.set(BEST,S.nights)}
// 새벽에 각자 받는 것
function myDawn(){const g=[];if(S.garden){S.food.carrot+=2;g.push('당근 2')}if(S.kids[0]==2){S.food.berry+=3;g.push('산딸기 3')}if(S.kids[1]==2)g.push('장작 4');if(S.kids[2]==2)g.push('고철 3');if(S.kids[3]==2){S.food.cooked+=1;g.push('구운 고기 1')}
  pl.lamp=false;S.hp=Math.min(100,S.hp+15);if(pl.down){pl.down=false;S.hp=50}return g}
function end(w){pl.dead=!w;mode=w?'win':'loss';freeMouse();$('hud').hidden=$('craft').hidden=$('pause').hidden=true;if(net&&!cli()){net.over=w?1:2;net.dirty=1}
  setTimeout(()=>{if(mode!='win'&&mode!='loss')return;$('over').hidden=false;const k=saved(),hg=!net&&S.hun<=0&&lastBy=='배고픔';$('oh').textContent=w?'숲이 조용해졌다':net?'모두 쓰러졌다':hg?'배고파 쓰러졌다':'숲에 삼켜졌다';
   $('op').textContent=w?`99번째 밤을 넘겼습니다. 아이 ${k}명과 함께 숲을 내려갑니다.${k<4?' 아직 숲에 남은 아이가 있어요.':' 모두 집으로 돌아갑니다!'}`:net?`${S.nights+1}번째 밤, 일으켜 줄 사람이 없었습니다. 구한 아이 ${k}명.`:`${S.nights+1}번째 밤, ${lastBy}${lastBy=='배고픔'?'에':'에게'} 당했습니다. 구한 아이 ${k}명.`;overBtn()},w||net?600:1500);
  if(w){if(!cli())store.del(net?RKEY:KEY);store.set(BEST,99);sfx.up()}else sfx.roar()}
function overBtn(){const b=$('again');b.textContent=cli()?'방장이 다시 시작하길 기다리는 중':mode=='win'?'새 숲에서 다시':'마지막 새벽부터 다시';b.disabled=cli();b.classList.toggle('g',cli())}
/* ───── 매 순간 ───── */
const look={yaw:PI,pitch:.24},keys={},joy={x:0,y:0};let atk=false,useH=false,useT=0;
function step(dt){uT.value+=dt;const p=pl,C=cli();p.ly=look.yaw;t+=dt;if(C)t=night?Math.min(t,config.day+nightLen()-.05):Math.min(t,config.day-.05);else{if(!night&&t>=config.day)dusk();if(night&&t>=config.day+nightLen()){dawn();if(!run())return}}
  // 불
  const camped=Math.hypot(p.x,p.z);if(!C){S.fuel=Math.max(0,S.fuel-dt*(night?config.fuelNight*(1+S.nights*.009)*(finalN()?1.4:1):config.fuelDay)*(S.rain&&!S.roof?config.rain:1)*(1+(crew()-1)*.22));
  if(S.fuel<=0&&!S.out){S.out=1;if(night)tell('say','불이 꺼졌다!','장승이 캠프로 들어옵니다. 어서 장작을!');else tell('toast','모닥불이 꺼졌어요');nz(1,2500,.3,'highpass')}else if(S.fuel>0)S.out=0}
  // 배고픔과 체력
  if(p.down){const h=alive().some(o=>Math.hypot(o.x-p.x,o.z-p.z)<2.8);p.rv=h?p.rv+dt:Math.max(0,p.rv-dt);if(p.rv>=3){p.down=false;S.hp=45;p.inv=2;sfx.up();toast('친구가 일으켜 줬어요');net.now=1}}
  else if((S.hun=Math.max(0,S.hun-config.hunger*dt))<=0){S.hp-=config.starve*dt;lastBy='배고픔';if(S.hp<=0){faint();if(!run())return}}else if(S.hun>45&&S.hp<100)S.hp=Math.min(100,S.hp+config.regen*(camped<fireR()?1.6:.6)*dt);
  // 움직임
  let ix=joy.x+(keys.KeyD||0)-(keys.KeyA||0),iy=joy.y+(keys.KeyW||keys.ArrowUp||0)-(keys.KeyS||keys.ArrowDown||0);if(p.down)ix=iy=0;const il=Math.hypot(ix,iy);if(il>1){ix/=il;iy/=il}
  look.yaw+=((keys.ArrowLeft||0)-(keys.ArrowRight||0))*2.2*dt-joy.x*Math.max(.25,Math.abs(joy.y))*1.15*dt;
  const s=Math.sin(look.yaw),c=Math.cos(look.yaw),mx=s*iy-c*ix,mz=c*iy+s*ix,mv=Math.min(1,il),sp=p.carry>=0?config.carrySpeed:config.speed;
  p.x+=(mx*sp+p.vx)*dt;p.z+=(mz*sp+p.vz)*dt;const f=Math.exp(-8*dt);p.vx*=f;p.vz*=f;solid(p,.38);
  {const d=Math.hypot(p.x,p.z);if(d<1.75){const k=1.75/(d||.01);p.x*=k;p.z*=k||1}const L=config.radius[S.lvl]-1;if(d>L){p.x*=L/d;p.z*=L/d;if(uT.value-wT>4){wT=uT.value;toast(S.lvl<5?`안개가 짙어요. 장작 ${config.need[S.lvl+1]-S.burn}개를 더 태우면 걷힙니다`:'숲의 끝이에요')}}const bx=p.x-BENCH.x,bz=p.z-BENCH.z,b=Math.hypot(bx,bz);if(b<1.3){p.x=BENCH.x+bx/b*1.3;p.z=BENCH.z+bz/b*1.3}}
  if(mv>.05&&p.sw<=0)p.yaw=angLerp(p.yaw,Math.atan2(mx,mz),1-Math.exp(-13*dt));
  p.ph+=mv*sp*dt*1.75;p.inv-=dt;p.cd-=dt;if(p.sw>0){p.sw-=dt;if(p.hitAt>0){p.hitAt-=dt;if(p.hitAt<=0)strike()}}
  if(atk&&!p.down)swing();if(useH){useT-=dt;if(useT<=0){useT=.28;if(near&&(near.ty=='log'||near.ty=='coal'))act()}}
  // 손전등
  if(p.lamp){p.bat-=dt*(S.lamp?2.6:5.2);if(p.bat<=0){p.bat=0;p.lamp=false;toast('건전지가 다 됐어요')}}else if(camped<Math.max(5,fireR()))p.bat=Math.min(100,p.bat+dt*9);
  // 작업대에 내려놓기
  if(Math.hypot(p.x-BENCH.x,p.z-BENCH.z)<2.9&&!p.down&&stash()){toast('작업대에 재료를 내려놓았어요');sfx.pick()}
  if(p.carry>=0){const m=kidM[p.carry];if(camped<5.5){const i=p.carry;p.carry=-1;S.kids[i]=2;placeKid(i);S.kids[i]=C?2:1;ask({a:'home',i})}else{const a=p.yaw;m.g.position.set(p.x-Math.sin(a)*.5,H(p.x,p.z)+1.05,p.z-Math.cos(a)*.5);m.g.rotation.y=a;m.lL.rotation.x=m.lR.rotation.x=-1.2;m.aL.rotation.x=m.aR.rotation.x=-1.4}}
  // 습격
  if(C){netWorld(dt)}else{if(raidLeft>0){raidT-=dt;if(raidT<=0){raidT=finalN()?3.6:rr(3,5);raidLeft--;const a=RAID[(raidAng+(finalN()?raidLeft:raidLeft%2))%4]+rr(-.12,.12);const e=spawn('gob',Math.cos(a)*36,Math.sin(a)*36);if(bossDue){bossDue=false;e.boss=1;e.hp*=5;e.mx=e.hp;e.sp=2.5;e.dmg=18;e.m.g.scale.setScalar(1.5);tell('toast','우두머리 도깨비가 나타났어요!');sfx.roar()}}}
  traps.forEach(q=>{q.userData.cd-=dt;q.rotation.z=q.userData.cd>0?.35:0});
  ens=ens.filter(e=>{const k=stepE(e,dt);if(!k)scene.remove(e.m.g);return k});if(!run())return;stepJ(dt);if(!run())return;if(net)netHost(dt);if(!run())return}
  if(net)netStep(dt);
  // 물건 줍기
  items=items.filter(i=>{i.a+=dt;const g=H(i.x,i.z)+.35;i.vy-=14*dt;i.y=Math.max(g,i.y+i.vy*dt);const dx=p.x-i.x,dz=p.z-i.z,d=Math.hypot(dx,dz),heavy=i.ty in S.bag,full=heavy&&bagN()>=cap();
    if(d<3.4&&i.a>.35){if(full){if(!i.full&&d<1.6){i.full=1;toast(`가방이 가득 찼어요 (${cap()}칸)`)}}else{const v=(5+i.a*6)*dt;i.x+=dx/d*Math.min(v,d);i.z+=dz/d*Math.min(v,d);i.y=lerp(i.y,g+.5,.2);if(d<.9){if(heavy){S.bag[i.ty]++;if(i.ty=='wood')S.got++}else if(i.ty=='band')S.band++;else S.food[i.ty]++;sfx.pick();scene.remove(i.m);return false}}}
    i.m.position.set(i.x,i.y+Math.sin(i.a*3)*.07,i.z);i.m.rotation.y+=dt*1.6;return true});
  falls=falls.filter(q=>{q.t+=dt;const k=Math.min(1,q.t/.85),e=k*k*1.5;q.m.rotation.set(0,0,0);q.m.quaternion.setFromAxisAngle(new T.Vector3(Math.cos(q.a),0,-Math.sin(q.a)),e);if(k>=1){scene.remove(q.m);sfx.fall();shake=Math.max(shake,.3);const x=q.q.x+Math.sin(q.a)*1.1,z=q.q.z+Math.cos(q.a)*1.1;puff(x,H(x,z)+.5,z,q.q.ty?'#d0632f':'#3f7049',16,4,.2,3);if(q.q.mine)drop('wood',x,z,3);return false}return true});
  near=findNear()}
function trS(dt){for(const q of trees)if(q.sh>0){q.sh-=dt;drawTree(q,0,Math.sin(q.sh*50)*.05*Math.max(0,q.sh)/.3)}}

/* 화면 그리기용 값 */
const V=new T.Vector3(),cA=new T.Color(),cB=new T.Color();
function ambience(dt,nf,kf){skyU.a.value.copy(pal.dt).lerp(pal.kt,kf).lerp(pal.nt,nf);skyU.b.value.copy(pal.db).lerp(pal.kb,kf).lerp(pal.nb,nf);skyU.n.value=nf;
  scene.fog.color.copy(skyU.b.value).lerp(cB.set('#101f38'),nf*.5);scene.fog.near=lerp(26,9,nf);scene.fog.far=lerp(98,50,nf);
  hemi.color.set('#fff2dc').lerp(cA.set('#7f9ed8'),nf);hemi.groundColor.set('#7d6a48').lerp(cA.set('#232c3c'),nf);hemi.intensity=lerp(1.75,.95,nf);
  sun.color.set('#ffe2b4').lerp(cA.set('#ff9a5c'),kf).lerp(cA.set('#9db8f0'),nf);sun.intensity=lerp(2.5,.85,nf);
  const F=mode=='title'?80:S.fuel,on=F>0?1:0,fl=1+Math.sin(uT.value*11)*.05+Math.sin(uT.value*23.7)*.04;fireL.intensity=on*(24+Math.min(100,F)*.75)*fl*lerp(.3,1,nf);fireL.position.set(Math.sin(uT.value*7)*.12,2.2,Math.cos(uT.value*6)*.12);
  const fs=on*(.45+Math.min(120,F)/100*.75);flames.forEach((m,i)=>{const u=m.userData,k=(uT.value*u.s*1.6+u.a)%1;m.visible=on;m.position.set(Math.cos(u.a*3)*u.r*fs,.35+k*1.1*fs,Math.sin(u.a*3)*u.r*fs);m.scale.set((1-k)*fs*1.1,(1.15-k*.7)*fs,(1-k)*fs*1.1);m.rotation.y=u.a+uT.value;m.material.opacity=.9*(1-k*.6)});
  glow.visible=!!on;glow.scale.setScalar(fs*(6+nf*3)*fl);if(on&&R()<dt*7*fs)puff(rr(-.4,.4),1.4,rr(-.4,.4),'#ffb04a',1,.6,.07,3,-2);if(on&&R()<dt*2)nz(.03,rr(900,3000),.05);
  const rf=mode=='title'?0:fireR();ringM.visible=nf>.4&&rf>0;ringM.scale.setScalar(rf||1);ringM.position.y=.25;ringM.material.opacity=.28*nf;
  mistR=lerp(mistR,mode=='title'?70:config.radius[S.lvl],1-Math.exp(-1.2*dt));mist.children.forEach((m,i)=>{const r=mistR+1+m.userData.o;m.scale.set(r,1,r);m.rotation.y=uT.value*.01*(i-1)});mist.children[0].material.color.copy(scene.fog.color)}
function poseH(h,p,mv){h.busy=1;walk(h,p.ph,mv*.85);h.aR.rotation.x=p.sw>0?lerp(.7,-2.6,Math.pow(clamp(p.sw/.3,0,1),.7)):Math.sin(p.ph)*mv*.5-.25;h.aR.rotation.z=p.sw>0?-.2:0;if(p.lamp)h.aL.rotation.x=-1.35;h.lampM.visible=p.lamp||night;
  const dn=p.dead||p.down;h.g.position.set(p.x,H(p.x,p.z)+(dn?.25:0),p.z);h.g.rotation.x=dn?-1.45:0;h.g.rotation.y=p.yaw}
function heroPose(dt,mv){const p=pl;if(p.lamp&&mv<.1&&p.sw<=0)p.yaw=angLerp(p.yaw,look.yaw,.15);poseH(hero,p,mv);hero.g.visible=p.dead||p.down||!(p.inv>0&&Math.sin(p.inv*40)>.3)}
let camD=5.6,lastX=0,lastZ=0;
function view(dt){spots=[];trS(dt);stepP(dt);
  if(mode=='title'){uT.value+=dt;const a=.55+Math.sin(uT.value*.1)*.22;cam.position.set(Math.sin(a)*9.5,2.5,Math.cos(a)*9.5);const po=cam.aspect<.8;V.set(-1,po?2.2:3,-2);cam.lookAt(V);ambience(dt,1,0);jang.g.visible=true;const jx=po?-5.6:-4.4,jz=po?-8.2:-9.6;jang.g.position.set(jx,0,jz);jang.g.rotation.y=Math.atan2(cam.position.x-jx,cam.position.z-jz);jang.eyeM.color.setHex(0xff3b1f);jang.b.position.y=0;jang.aL.rotation.x=jang.aR.rotation.x=-.7;hero.g.position.set(po?1.9:2.9,0,po?-.4:-1);hero.g.rotation.set(0,-2.1,0);hero.g.position.y=0;hero.g.visible=true;walk(hero,0,0);hero.lampM.visible=true;sun.position.set(-22,30,30);sun.target.position.set(0,0,0);sky.position.copy(cam.position);return}
  const D0=config.day,N=nightLen(),nf=night?ss(D0-1,D0+7,t)*(1-ss(D0+N-5,D0+N,t)):0,kf=night?0:ss(D0-16,D0,t)*.9+(1-ss(0,8,t))*.45;
  const mv=clamp(Math.hypot(pl.x-lastX,pl.z-lastZ)/Math.max(dt,.001)/6,0,1);lastX=pl.x;lastZ=pl.z;heroPose(dt,run()?mv:0);if(net)netView(dt);
  kidM.forEach((m,i)=>{if(S.kids[i]==2){m.b.position.y=Math.abs(Math.sin(uT.value*3+i*1.7))*.12;m.aL.rotation.x=m.aR.rotation.x=-.5+Math.sin(uT.value*3+i)*.2;m.lL.rotation.x=m.lR.rotation.x=0}else if(S.kids[i]==0){m.b.position.y=0;m.head.rotation.x=.35;m.aL.rotation.x=m.aR.rotation.x=-2.3}});
  const cp=Math.cos(look.pitch),y=H(pl.x,pl.z),s=Math.sin(look.yaw),c=Math.cos(look.yaw);
  if(mode=='loss'&&lastBy=='장승'&&!net){jang.g.visible=true;jang.g.position.set(pl.x+s*4,y,pl.z+c*4);jang.g.rotation.y=look.yaw+PI;jang.eyeM.color.setHex(0xff3b1f);cam.position.set(pl.x+rr(-.03,.03),y+3.2,pl.z);cam.lookAt(pl.x+s*4,y+2.9,pl.z+c*4);hero.g.visible=false}
  else{camD=5.8;cam.position.set(pl.x-s*cp*camD,y+1.9+Math.sin(look.pitch)*camD,pl.z-c*cp*camD);const gy=H(cam.position.x,cam.position.z)+.35;if(cam.position.y<gy)cam.position.y=gy;shake=Math.max(0,shake-dt*1.6);const k=shake*shake*config.shake*(RM?0:1);cam.position.x+=rr(-k,k);cam.position.y+=rr(-k,k);cam.lookAt(pl.x+s*1.5,y+1.95,pl.z+c*1.5)}
  spot.intensity=pl.lamp?lerp(20,85,nf):0;spot.position.set(pl.x-c*.35,y+1.6,pl.z+s*.35);spot.target.position.set(pl.x+s*12,y+1.7,pl.z+c*12);
  sun.position.set(pl.x-20,y+34,pl.z+24);sun.target.position.set(pl.x,y,pl.z);sky.position.copy(cam.position);
  rainL.visible=!!S.rain;if(S.rain){rainL.position.set(cam.position.x+s*6,y+4-(uT.value*16%7),cam.position.z+c*6);if(R()<dt*20)nz(.12,3500,.03,'highpass')}
  ambience(dt,nf,kf);hudUp(dt,nf)}
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ───── 화면 글자 ───── */
let sayT;function say(a,b=''){const e=$('say');e.children[0].textContent=a;e.children[1].textContent=b;e.classList.remove('on');void e.offsetWidth;e.classList.add('on')}
let lastToast='',ltT=0;function toast(s){if(s==lastToast&&uT.value-ltT<1.5)return;lastToast=s;ltT=uT.value;const d=document.createElement('div');d.textContent=s;$('toasts').append(d);while($('toasts').children.length>2)$('toasts').firstChild.remove();setTimeout(()=>d.remove(),2600)}
const mkE=(c)=>{const d=document.createElement('div');d.className='mk';d.innerHTML=`<i style="background:${c}"></i><span></span>`;$('mks').append(d);return d},mkC=mkE('#ff7a3d'),mkK=mkE('#f2d06b');
let spots=[];function mark(e,x,y,z,txt,show){if(!show){e.hidden=true;return}e.hidden=false;V.set(x,y,z).project(cam);let a=V.x,b=V.y;if(V.z>1){a=-a;b=-1}const w=innerWidth,h=innerHeight;let px=(a+1)/2*w,py=(1-b)/2*h;if(V.z>1)px=a>0?w:0;px=clamp(px,46,w-46);py=clamp(py,h*.28,h*.6);for(let i=0;i<5&&spots.some(q=>Math.abs(q[0]-px)<74&&Math.abs(q[1]-py)<36);i++)py-=38;spots.push([px,py]);e.style.transform=`translate(${px|0}px,${py|0}px) translate(-50%,-50%)`;if(e.t!=txt)e.lastChild.textContent=e.t=txt}
function goal(){if(pl.down)return pl.rv>.1?`친구가 일으키는 중 ${Math.ceil(3-pl.rv)}`:'친구가 곁에 오면 일어날 수 있어요';if(net){const o=Object.values(net.rem).find(o=>o.down);if(o)return`${o.n} 곁으로 가서 일으키기`}if(pl.carry>=0)return`${KD[pl.carry].n} 데리고 모닥불로 돌아가기`;if(S.fuel<=0)return'모닥불에 장작 넣기';if(night)return ens.some(e=>e.ty=='gob'&&e.st!='flee')||raidLeft?'물동이 도깨비에게서 불 지키기':'새벽까지 불빛 안에서 버티기';
  if(S.got<3&&!S.cyc)return`나무를 베어 장작 모으기 (${S.got}/3)`;if(!S.burn)return'모닥불에 장작 넣기';const i=S.kids.findIndex(k=>k==0);if(i<0)return'99번째 밤까지 버티기';if(S.lvl<i+2)return`장작 ${config.need[S.lvl+1]-S.burn}개 더 태워 안개 걷기`;return`안개 숲에서 ${KD[i].n} 찾기`}
const tx=(id,s)=>{const e=$(id);if(e.t!==s){e.t=s;e.innerHTML=s}},sx=(id,v)=>$(id).style.transform=`scaleX(${clamp(v,0,1).toFixed(3)})`;
function hudUp(dt,nf){sx('hp',S.hp/100);sx('hun',S.hun/100);sx('fu',S.fuel/maxFuel());sx('bat',pl.bat/100);
  const f=S.food,fn=f.berry+f.cooked+f.carrot+f.meat;tx('bag',`<span>${ico('wood')}${S.bag.wood}</span><span>${ico('scrap')}${S.bag.scrap}</span>`+(S.bag.coal?`<span>${ico('coal')}${S.bag.coal}</span>`:'')+`<span>${ico('meat')}${fn}</span>`+(S.band?`<span>${ico('band')}${S.band}</span>`:'')+`<span style="color:${bagN()>=cap()?'#ff9287':'inherit'}">가방 ${bagN()}/${cap()}</span>`);tx('fn',fn+'');
  tx('night',`${S.nights+1}번째 밤`);const D0=config.day,N=nightLen();$('hand').style.left=(t<D0?t/D0*60:60+(t-D0)/N*40)+'%';tx('clockT',night?`새벽까지 ${Math.ceil(D0+N-t)}초`:`해 지기까지 ${Math.ceil(D0-t)}초`);tx('goal',goal());
  const a=$('act');if(near&&mode=='play'&&!pl.down){a.hidden=false;tx('act','<kbd>E</kbd>'+near.l)}else a.hidden=true;$('bF').classList.toggle('on',pl.lamp);
  const d=Math.hypot(pl.x,pl.z);mark(mkC,0,3,0,`모닥불 ${d|0}m`,d>12);const i=pl.carry<0?S.kids.findIndex((k,i)=>k==0&&S.lvl>=i+2):-1;if(i>=0){const k=kids[i];mark(mkK,k.x,H(k.x,k.z)+3,k.z,`${KD[i].n} ${Math.hypot(k.x-pl.x,k.z-pl.z)|0}m`,true)}else mkK.hidden=true;
  const jd=Math.hypot(jang.x-pl.x,jang.z-pl.z),dg=night&&jang.st!='gone'&&jang.st!='idle'&&d>fireR()?clamp(1.15-jd/20,0,.95):0;$('vig').style.opacity=Math.max(dg,S.hp<30?.55:0);flash=Math.max(0,flash-dt*1.6);$('flash').style.opacity=flash;
  const m=$('map');m.hidden=!S.map;mapT-=dt;if(S.map&&mapT<=0){mapT=.12;const x=m.getContext('2d'),Rn=config.radius[S.lvl]+6,k=100/Rn;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,208,208);x.beginPath();x.arc(104,104,102,0,7);x.fillStyle='rgba(20,38,33,.88)';x.fill();x.save();x.clip();x.translate(104,104);x.rotate(look.yaw+PI);const dot=(X,Z,r,c)=>{x.fillStyle=c;x.beginPath();x.arc(X*k,Z*k,r,0,7);x.fill()};x.fillStyle='rgba(255,122,61,.25)';x.beginPath();x.arc(0,0,fireR()*k,0,7);x.fill();dot(0,0,8,'#ff7a3d');chests.forEach(c=>{if(c.r<Rn&&!S.chests.includes(c.i))dot(c.x,c.z,5,'#d2a13f')});kids.forEach((q,i)=>{if(S.kids[i]==0&&S.lvl>=i+2)dot(q.x,q.z,8,'#f2d06b')});x.translate(pl.x*k,pl.z*k);x.rotate(-pl.yaw);x.fillStyle='#f4ecdc';x.beginPath();x.moveTo(0,13);x.lineTo(-8,-8);x.lineTo(8,-8);x.fill();x.restore()}}

/* ───── 조작 ───── */
const touchOn=()=>document.body.classList.add('touch');if(matchMedia('(pointer:coarse)').matches)touchOn();
const freeMouse=()=>{if(document.pointerLockElement)document.exitPointerLock();atk=useH=false;joy.x=joy.y=0;for(const k in keys)keys[k]=0};
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(mode=='craft'){if(e.code=='KeyC'||e.code=='Escape')$('cx').click();return}if(mode=='pause'){if(e.code=='Escape'||e.code=='KeyP')$('res').click();return}if(mode!='play')return;
  if(/^(Arrow|Space)/.test(e.code))e.preventDefault();keys[e.code]=1;if(e.repeat)return;if(e.code=='Space')atk=true;if(e.code=='KeyE'){act();useH=true;useT=.4}if(e.code=='KeyF')lamp();if(e.code=='KeyQ')eat();if(e.code=='KeyC')openCraft();if(e.code=='KeyP'||e.code=='Escape')pause()});
addEventListener('keyup',e=>{keys[e.code]=0;if(e.code=='Space')atk=false;if(e.code=='KeyE')useH=false});
function pause(){if(mode!='play')return;mode='pause';$('pp').textContent=net?'함께하는 중이라 게임은 계속 흘러갑니다. 나가면 방에서 빠집니다.':'새벽이 올 때마다 자동으로 저장됩니다.';freeMouse();$('pause').hidden=false}
addEventListener('blur',()=>{for(const k in keys)keys[k]=0;atk=useH=false});document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();if(AC)AC.suspend()}else if(AC)AC.resume()});
let jid=null,lid=null,lx=0,ly=0,j0=[0,0];const stick=$('stick'),nub=stick.firstElementChild;
const turn=(dx,dy,k)=>{look.yaw-=dx*k;look.pitch=clamp(look.pitch+dy*k*.8,-.18,.95)};
cv.addEventListener('pointerdown',e=>{if(mode!='play')return;e.preventDefault();
  if(e.pointerType=='mouse'){if(e.button==0)atk=true;if(!document.pointerLockElement&&cv.requestPointerLock)try{const p=cv.requestPointerLock();if(p&&p.catch)p.catch(()=>{})}catch(_){}lx=e.clientX;ly=e.clientY;return}
  touchOn();try{cv.setPointerCapture(e.pointerId)}catch(_){}if(e.clientX<innerWidth*.46&&jid==null){jid=e.pointerId;j0=[e.clientX,e.clientY];stick.style.cssText=`left:${e.clientX-58}px;top:${e.clientY-58}px;bottom:auto`}else if(lid==null){lid=e.pointerId;lx=e.clientX;ly=e.clientY}});
addEventListener('pointermove',e=>{if(mode!='play')return;if(e.pointerType=='mouse'){if(document.pointerLockElement)turn(e.movementX,e.movementY,.0024);else if(e.buttons){turn(e.clientX-lx,e.clientY-ly,.005);lx=e.clientX;ly=e.clientY}return}
  if(e.pointerId===jid){let x=(e.clientX-j0[0])/52,y=(e.clientY-j0[1])/52;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}joy.x=l<.15?0:x;joy.y=l<.15?0:-y;nub.style.translate=`${x*48}px ${y*48}px`}else if(e.pointerId===lid){turn(e.clientX-lx,e.clientY-ly,.0062);lx=e.clientX;ly=e.clientY}});
const upP=e=>{if(e.pointerType=='mouse'){atk=false;return}if(e.pointerId===jid){jid=null;joy.x=joy.y=0;nub.style.translate='';stick.style.cssText=''}if(e.pointerId===lid)lid=null};addEventListener('pointerup',upP);addEventListener('pointercancel',upP);
cv.addEventListener('contextmenu',e=>e.preventDefault());addEventListener('contextmenu',e=>e.preventDefault());
const hb=(id,dn,up)=>{const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();b.classList.add('dn');try{b.setPointerCapture(e.pointerId)}catch(_){}dn()});for(const n of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,()=>{b.classList.remove('dn');up&&up()})};
hb('bA',()=>atk=true,()=>atk=false);hb('bF',lamp);hb('bE',eat);hb('bC',openCraft);hb('act',()=>{act();useH=true;useT=.4},()=>useH=false);
$('pauseB').onclick=pause;$('res').onclick=()=>{mode='play';$('pause').hidden=true};
function toTitle(){if(net)netLeave();mode='title';wear(0);['pause','over','craft','hud','lobby'].forEach(i=>$(i).hidden=true);$('title').hidden=false;S=fresh();S.seed=7;build(7);clearEn();pl={x:0,z:4,yaw:0};refresh();setTitle()}
function setTitle(){const s=load(),b=store.get(BEST)||0;$('cont').hidden=!s;if(s)$('cont').textContent=`${s.nights+1}번째 밤부터 이어하기`;$('start').textContent=s?'새로 시작':'숲으로 들어가기';$('start').classList.toggle('g',!!s);$('how').textContent=(document.body.classList.contains('touch')?'왼쪽을 끌어 걷고, 오른쪽을 끌어 둘러봅니다. 도끼 버튼을 누르고 있으면 계속 휘두릅니다.':'WASD로 걷고, 마우스로 둘러봅니다. 클릭으로 휘두르고, E로 줍거나 불에 장작을 넣습니다.')+(b?` 최고 기록 ${b}밤.`:'')}
function go(s){audio();$('title').hidden=$('over').hidden=$('lobby').hidden=$('pause').hidden=$('craft').hidden=true;$('hud').hidden=false;begin(s);mode='play';say(s.cyc?`${s.nights+1}번째 밤을 앞두고`:'해가 지기 전에',s.cyc?'새벽부터 다시 시작합니다.':'나무를 베어 모닥불에 넣으세요.');sfx.up();try{cv.focus()}catch(e){}}
$('start').onclick=()=>go(fresh());$('cont').onclick=()=>go(load()||fresh());$('again').onclick=()=>net?netStart(mode=='win'?fresh():ok1(store.get(RKEY))||fresh()):go(mode=='win'?fresh():load()||fresh());$('home').onclick=toTitle;$('quit').onclick=toTitle;

/* ───── 반복 ───── */
let lt=0,slow=0,fr=0,ft=0,hold0=false;
function frame(now){if(hold0)return;requestAnimationFrame(frame);const raw=(now-lt)/1000||0,dt=Math.min(.05,raw);lt=now;if(run()){step(dt);music(dt,night?1:0)}view(dt);ren.render(scene,cam);
  if(mode=='play'&&raw<.5){fr++;ft+=raw;if(ft>3){const f=fr/ft;fr=ft=0;if(f<40&&slow<3){slow++;if(slow==1)pr=Math.min(pr,1.2);else if(slow==2){sun.castShadow=false}else pr=.85;resize()}}}}
toTitle();requestAnimationFrame(frame);

/* 검사용 */
window.__omGame={getState:()=>({phase:mode=='title'?'ready':mode=='win'||mode=='loss'?mode:'playing',result:mode=='win'?'win':mode=='loss'?'loss':null,mode,t,night,S,near:near&&near.l,ens:ens.length,jang:{x:jang.x,z:jang.z,st:jang.st},players:{'player-1':pl&&{x:pl.x,y:pl.z}}}),getStats:()=>({entities:ens.length+items.length,tick:uT.value,calls:ren.info.render.calls,tris:ren.info.render.triangles}),
 sendAction:a=>{if(a=='win'&&mode=='play')end(true);if(a=='lose'&&mode=='play'){lastBy='늑대';end(false)}if(a=='restart')go(fresh())},
 dbg:{stop(){hold0=true},sim(sec,fn){for(let i=0,n=sec*30;i<n&&run();i++){if(fn)fn(i);step(1/30)}},draw(){view(1/30);ren.render(scene,cam)},get pl(){return pl},get S(){return S},get net(){return net},get mode(){return mode},get ens(){return ens},look,joy,keys,jang,act,make,swing,eat,lamp,spawn,trees:()=>trees,kids:()=>kids,chests:()=>chests,set t(v){t=v},treeUp,fireR,atk(v){atk=v},hurt(d){pl.inv=0;hurtP(d,0,0,'늑대')},say(){return $('say').textContent},find(){near=findNear();return near}},
 runSelfTests:()=>{const o=REC.map(r=>r.n.toString()).length;return{'만들기 목록이 있다':{pass:o==10},'불빛 반지름이 숫자다':{pass:Number.isFinite(fireR())},'나무가 심어졌다':{pass:trees.length>400},'아이가 넷이다':{pass:kids.length==4}}}};
