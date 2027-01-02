'use strict';
/* 블록 섬, 물건, 캐릭터의 모양을 만드는 곳 */
const T3=THREE,V=(x=0,y=0,z=0)=>new T3.Vector3(x,y,z),rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const HALF=30; // 섬 반쪽 길이
const COARSE=matchMedia('(pointer:coarse)').matches;

/* ---- 모서리가 둥근 블록을 한 덩어리로 합치는 도구 ---- */
class Bld{
  constructor(){this.p=[];this.n=[];this.c=[]}
  add(geo,color,m){const g=geo.index?geo.toNonIndexed():geo;if(m)g.applyMatrix4(m);const P=g.attributes.position.array,N=g.attributes.normal.array,c=new T3.Color(color);
    for(let i=0;i<P.length;i++){this.p.push(P[i]);this.n.push(N[i])}for(let i=0;i<P.length/3;i++)this.c.push(c.r,c.g,c.b);return this}
  box(w,h,d,x,y,z,color,o={}){const r=Math.min(o.r??.07,w/2.01,h/2.01,d/2.01),g=new T3.BoxGeometry(w,h,d,3,3,3).toNonIndexed(),P=g.attributes.position,N=g.attributes.normal,s=[w/2,h/2,d/2];
    for(let i=0;i<P.count;i++){const q=[P.getX(i),P.getY(i),P.getZ(i)],inn=[],dd=[];
      for(let k=0;k<3;k++){const t=Math.round((q[k]/s[k]+1)*1.5);q[k]=[-s[k],-s[k]+r,s[k]-r,s[k]][t];inn[k]=clamp(q[k],-s[k]+r,s[k]-r);dd[k]=q[k]-inn[k]}
      const l=Math.hypot(...dd)||1;P.setXYZ(i,inn[0]+dd[0]/l*r,inn[1]+dd[1]/l*r,inn[2]+dd[2]/l*r);N.setXYZ(i,dd[0]/l,dd[1]/l,dd[2]/l)}
    return this.add(g,color,mat(x,y,z,o.rx,o.ry,o.rz))}
  plain(w,h,d,x,y,z,color,o={}){return this.add(new T3.BoxGeometry(w,h,d),color,mat(x,y,z,o.rx,o.ry,o.rz))}
  cyl(r1,r2,h,x,y,z,color,o={}){return this.add(new T3.CylinderGeometry(r1,r2,h,o.s||14,1,!!o.open),color,mat(x,y,z,o.rx,o.ry,o.rz))}
  studs(w,d,x,y,z,color,gap=.5,r=.15){const nx=Math.max(1,Math.floor(w/gap)),nz=Math.max(1,Math.floor(d/gap));for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)this.cyl(r,r,.1,x+(i-(nx-1)/2)*gap,y+.05,z+(j-(nz-1)/2)*gap,color,{s:9});return this}
  geo(){const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T3.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T3.Float32BufferAttribute(this.c,3));g.computeBoundingSphere();return g}
  mesh(m=PLASTIC){const o=new T3.Mesh(this.geo(),m);o.castShadow=o.receiveShadow=true;return o}
}
function mat(x,y,z,rx=0,ry=0,rz=0){return new T3.Matrix4().compose(V(x,y,z),new T3.Quaternion().setFromEuler(new T3.Euler(rx,ry,rz)),V(1,1,1))}
const PLASTIC=new T3.MeshStandardMaterial({vertexColors:true,roughness:.34,metalness:0}),MATTE=new T3.MeshStandardMaterial({vertexColors:true,roughness:.85});

/* ---- 던질 물건 10가지 ---- */
// r 맞는 크기, hh 반높이, v 빠르기, range 거리, carry 들고 뛰는 빠르기, w 무게, b 튕김, fr 미끄러짐
const wheel=(b,x,y,z,r,c='#23222a')=>b.cyl(r,r,.34,x,y,z,c,{rz:Math.PI/2,s:16}).cyl(r*.5,r*.5,.38,x,y,z,'#cfd3da',{rz:Math.PI/2,s:10});
const ITEMS={
 trash:{name:'쓰레기통',r:.85,hh:.8,v:31,range:36,carry:1,w:1,b:.45,fr:1.6,make(){const b=new Bld().cyl(.62,.5,1.3,0,-.1,0,'#3fa34d',{s:16});for(let i=0;i<8;i++){const a=i*Math.PI/4;b.box(.1,1.1,.1,Math.sin(a)*.58,-.1,Math.cos(a)*.58,'#2f7d3b')}
   return b.cyl(.7,.7,.16,0,.6,0,'#2b6e35',{s:16}).studs(.9,.9,0,.68,0,'#2b6e35',.45).mesh()}},
 tire:{name:'타이어',r:.9,hh:.75,v:28,range:34,carry:1,w:1,b:.6,fr:.5,roll:1,make(){const g=new T3.TorusGeometry(.56,.24,10,20);const b=new Bld().add(g,'#2a2830',mat(0,0,0,0,Math.PI/2));for(let i=0;i<12;i++){const a=i*Math.PI/6;b.box(.5,.1,.16,0,Math.sin(a)*.78,Math.cos(a)*.78,'#3b3842',{rx:-a})}return b.cyl(.34,.34,.3,0,0,0,'#ffc928',{rz:Math.PI/2}).mesh()}},
 toilet:{name:'변기',r:.95,hh:.85,v:27,range:32,carry:.98,w:1.2,b:.3,fr:3,make(){return new Bld().box(.7,.6,.8,0,-.55,.05,'#eef3f7',{r:.15}).cyl(.56,.4,.45,0,-.1,.2,'#f8fbff',{s:18}).cyl(.5,.5,.06,0,.15,.2,'#6ec1ea',{s:18}).box(1.15,.95,.42,0,.35,-.5,'#f8fbff',{r:.1}).box(1.2,.14,.48,0,.86,-.5,'#dfe8ee').box(.95,1.05,.12,0,.66,-.2,'#ff9fb2',{r:.05,rx:-.15}).box(.22,.1,.1,.4,.62,-.26,'#ffc928').mesh()}},
 fridge:{name:'냉장고',r:1.2,hh:1.35,v:24,range:28,carry:.9,w:2,b:.28,fr:3.4,make(){return new Bld().box(1.5,2.6,1.25,0,0,0,'#8fd6cf',{r:.14}).box(1.42,1.5,.14,0,-.48,.64,'#a8e5de',{r:.06}).box(1.42,.86,.14,0,.78,.64,'#a8e5de',{r:.06}).box(.1,.7,.14,-.55,-.1,.76,'#f5f0e6').box(.1,.42,.14,-.55,.72,.76,'#f5f0e6').box(.26,.26,.05,.25,.82,.73,'#ff6b4a').box(.2,.34,.05,.4,-.1,.73,'#ffc928').studs(1.5,1.2,0,1.3,0,'#7cc6bf').mesh()}},
 vend:{name:'자판기',r:1.25,hh:1.4,v:22,range:27,carry:.88,w:2,b:.25,fr:3.4,cans:1,make(){const b=new Bld().box(1.7,2.7,1.2,0,0,0,'#d8342a',{r:.1}).box(1.3,1.35,.1,-.1,.5,.6,'#20314a',{r:.04});for(let i=0;i<4;i++)for(let j=0;j<3;j++)b.cyl(.1,.1,.3,-.55+i*.3,.95-j*.42,.67,['#ffc928','#4fc3f7','#8bd450','#ff8a65'][(i+j)%4],{s:8});return b.box(1.1,.34,.08,-.1,-.75,.61,'#161a24').box(.16,.3,.08,.68,.3,.62,'#f5f0e6').studs(1.6,1.1,0,1.35,0,'#b92a21').mesh()}},
 sofa:{name:'소파',r:1.35,hh:.75,v:22,range:27,carry:.92,w:1.8,b:.75,fr:2.2,make(){return new Bld().box(2.7,.55,1.25,0,-.35,0,'#8a5bc7',{r:.12}).box(1.15,.3,1,-.58,.02,.1,'#a87be0',{r:.12}).box(1.15,.3,1,.58,.02,.1,'#a87be0',{r:.12}).box(2.7,1.05,.4,0,.2,-.55,'#7a4db6',{r:.14}).box(.4,.8,1.25,-1.3,0,0,'#7a4db6',{r:.14}).box(.4,.8,1.25,1.3,0,0,'#7a4db6',{r:.14}).box(.5,.5,.2,.7,.36,-.2,'#ffc928',{r:.1,rx:-.3,rz:.2}).mesh()}},
 piano:{name:'피아노',r:1.4,hh:1.05,v:20,range:25,carry:.84,w:2.2,b:.3,fr:3.2,make(){const b=new Bld().box(2.4,1.9,.8,0,.05,-.2,'#5d3322',{r:.08}).box(2.3,.22,.7,0,-.1,.5,'#6f3e2a').box(2.1,.1,.44,0,.05,.56,'#fffaf0',{r:.02});for(let i=0;i<10;i++)if(i%7!==2&&i%7!==6)b.plain(.1,.1,.26,-.9+i*.2,.12,.46,'#1b1518');return b.box(.14,.95,.14,-1,-.57,.72,'#4a2819').box(.14,.95,.14,1,-.57,.72,'#4a2819').box(.9,.5,.06,0,.62,.24,'#fff4df').studs(2.3,.6,0,1,-.2,'#4a2819').mesh()}},
 car:{name:'자동차',r:1.6,hh:.85,v:23,range:28,carry:.84,w:2.6,b:.3,fr:.55,roll:1,make(){const b=new Bld().box(1.9,.62,3.7,0,-.2,0,'#f2b81c',{r:.16}).box(1.65,.66,1.9,0,.4,-.2,'#fff4df',{r:.14}).box(1.68,.4,1.5,0,.42,-.2,'#2b4257',{r:.05}).box(1.4,.42,1.96,0,.42,-.2,'#2b4257',{r:.05}).studs(1.5,1.6,0,.73,-.2,'#fff4df').studs(1.6,.7,0,.11,1.35,'#f2b81c');for(const x of[-.9,.9])for(const z of[-1.2,1.2])wheel(b,x,-.48,z,.42);for(const x of[-.6,.6])b.cyl(.17,.17,.1,x,-.12,1.86,'#fffbe0',{rx:Math.PI/2}).box(.34,.16,.08,x,-.1,-1.85,'#d8342a');return b.box(1.9,.18,.16,0,-.42,1.86,'#cfd3da').box(1.9,.18,.16,0,-.42,-1.86,'#cfd3da').mesh()}},
 heli:{name:'헬기',r:1.55,hh:1.05,v:17,range:40,carry:.84,w:2.4,b:.1,fr:3,fly:1,boom:3.1,make(){const b=new Bld().box(1.5,1.35,2,0,0,.3,'#2f80ed',{r:.4}).box(1.3,.8,.7,0,.12,1.12,'#bfe9ff',{r:.25}).box(.42,.42,2.3,0,.25,-1.7,'#2f80ed',{r:.12}).box(.12,1,.6,0,.62,-2.7,'#ffc928').cyl(.1,.1,.5,0,.85,.2,'#cfd3da').box(.1,.1,2.2,-.66,-.95,.3,'#3b3842').box(.1,.1,2.2,.66,-.95,.3,'#3b3842').studs(1,1,0,.66,.3,'#2f80ed',.5);for(const x of[-.55,.55])for(const z of[-.3,.9])b.box(.08,.4,.08,x,-.75,z,'#3b3842');const m=b.mesh(),ro=new Bld().box(4.2,.06,.28,0,0,0,'#3b3842').box(.28,.06,4.2,0,0,0,'#3b3842').mesh();ro.position.set(0,1.1,.2);m.add(ro);m.userData.rotor=ro;return m}},
 truck:{name:'트럭',r:2,hh:1.45,v:18,range:22,carry:.72,w:4,b:.15,fr:1.6,roll:1,shock:2.9,make(){const b=new Bld().box(2.2,1.9,3.4,0,.35,-.85,'#f5f0e6',{r:.1}).box(2.24,.5,3.44,0,.3,-.85,'#e8402c',{r:.05}).box(2.1,1.6,1.3,0,.1,1.7,'#1e63c9',{r:.18}).box(1.8,.6,.12,0,.42,2.33,'#2b4257').box(2.14,.5,.6,0,.42,1.85,'#2b4257',{r:.04}).box(2.1,.25,5,0,-.75,.1,'#3b3842').studs(2.1,3.2,0,1.3,-.85,'#f5f0e6',.7,.2);for(const x of[-1,1])for(const z of[-1.7,-.6,1.6])wheel(b,x,-.95,z,.5);for(const x of[-.7,.7])b.cyl(.18,.18,.1,x,-.3,2.36,'#fffbe0',{rx:Math.PI/2});return b.mesh()}},
 can:{name:'음료수 캔',r:.5,hh:.22,v:12,range:9,carry:1,w:.2,b:.5,fr:2,make(){return new Bld().cyl(.17,.17,.42,0,0,0,pick(['#ffc928','#4fc3f7','#8bd450','#ff8a65']),{s:10}).cyl(.14,.14,.46,0,0,0,'#dfe3e8',{s:10}).mesh()}},
};
const BAG=['trash','trash','tire','toilet','fridge','fridge','vend','sofa','piano','car','car','heli','truck','truck'];

/* ---- 블록 캐릭터 ---- */
const FACES={};
function face(kind){if(FACES[kind])return FACES[kind];const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.lineCap='round';g.strokeStyle=g.fillStyle='#2a1a22';g.lineWidth=7;
  const dot=(x,y,r)=>{g.beginPath();g.arc(x,y,r,0,7);g.fill()};
  if(kind==='hit'){for(const x of[38,90]){g.beginPath();g.moveTo(x-13,34);g.lineTo(x+13,60);g.moveTo(x+13,34);g.lineTo(x-13,60);g.stroke()}g.beginPath();g.ellipse(64,94,20,14,0,0,7);g.fill();g.fillStyle='#ff7c8c';g.fillRect(56,96,18,22)}
  else if(kind==='scared'){for(const x of[38,90]){g.fillStyle='#fff';g.beginPath();g.arc(x,46,19,0,7);g.fill();g.lineWidth=4;g.stroke();g.fillStyle='#2a1a22';dot(x,46,6)}g.beginPath();g.ellipse(64,96,17,21,0,0,7);g.fill();g.fillStyle='#e8402c';g.beginPath();g.ellipse(64,107,10,8,0,0,7);g.fill()}
  else if(kind==='mean'){dot(40,54,9);dot(88,54,9);g.lineWidth=9;g.beginPath();g.moveTo(22,28);g.lineTo(54,40);g.moveTo(106,28);g.lineTo(74,40);g.stroke();g.fillStyle='#fff';g.fillRect(36,82,56,20);g.lineWidth=5;g.strokeRect(36,82,56,20);for(let i=1;i<4;i++){g.beginPath();g.moveTo(36+i*14,82);g.lineTo(36+i*14,102);g.stroke()}}
  else{dot(40,48,9);dot(88,48,9);g.fillStyle='#fff';dot(43,45,3);dot(91,45,3);g.fillStyle='#ff9d8a';g.globalAlpha=.6;dot(24,70,9);dot(104,70,9);g.globalAlpha=1;g.fillStyle='#2a1a22';g.beginPath();if(kind==='happy'){g.moveTo(38,76);g.quadraticCurveTo(64,122,90,76);g.fill()}else{g.moveTo(44,80);g.quadraticCurveTo(64,98,84,80);g.stroke()}}
  const t=new T3.CanvasTexture(c);t.colorSpace=T3.SRGBColorSpace;t.anisotropy=4;return FACES[kind]=t}
const LOOKS=[['두부','#f5f0e6','#1e63c9','#3a4a6b','cap'],['콩콩이','#8bd450','#ffc928','#5b3a86','band'],['깍두기','#ff8a65','#e8402c','#fff4df','hair'],['단무지','#ffd54a','#2f9e6e','#6b4a2e','cone'],['찐빵','#f7d0b2','#ff8fb0','#3b6fb5','bun'],['번개발','#b98258','#4fc3f7','#2a2830','hair'],['보리차','#c98e62','#8a5bc7','#d9b26a','cap'],['왕눈이','#f2b81c','#3b3842','#e8402c','band'],['라면왕','#f7d0b2','#e8402c','#ffc928','pot'],['젤리','#ff9fd0','#7ad6c8','#ff6b9d','bun'],['감자','#dcb07a','#5f8f3e','#7a4a2a','pot'],['호빵','#fff4df','#ff7043','#5d3322','cone']];
function makeChar(look,big=1){
  const [name,skin,shirt,pants,hat]=look,root=new T3.Group(),body=new T3.Group();root.add(body);body.position.y=1.1;
  const part=(b,x,y,z)=>{const m=b.mesh();m.position.set(x,y,z);body.add(m);return m};
  const dark=new T3.Color(shirt).multiplyScalar(.75);
  const torso=part(new Bld().box(1,.92,.56,0,0,0,shirt,{r:.07}).box(1.02,.14,.58,0,-.4,0,'#3b3842',{r:.03}).box(.2,.12,.06,0,-.4,.29,'#ffc928',{r:.02}).box(.44,.34,.05,0,.1,.28,dark,{r:.02}),0,.18,0);
  const h=new Bld().box(.7,.64,.66,0,.34,0,skin,{r:.12}).cyl(.2,.2,.12,0,.02,0,skin);
  const c2=pants;
  if(hat==='cap')h.box(.76,.24,.72,0,.66,0,shirt,{r:.1}).box(.6,.08,.36,0,.58,.44,shirt,{r:.03});
  else if(hat==='band')h.box(.75,.14,.71,0,.54,0,'#e8402c',{r:.04});
  else if(hat==='hair')h.box(.78,.26,.74,0,.66,-.02,'#3a2420',{r:.1}).box(.78,.4,.2,0,.42,-.3,'#3a2420',{r:.08}).box(.3,.18,.14,.16,.56,.32,'#3a2420',{r:.05});
  else if(hat==='cone')h.cyl(.05,.3,.62,0,.96,0,'#ff7043',{s:14}).cyl(.19,.23,.13,0,.92,0,'#fff',{s:14}).box(.74,.08,.7,0,.66,0,'#ff7043',{r:.02});
  else if(hat==='bun')h.box(.77,.24,.73,0,.64,-.02,'#7a3b2a',{r:.1}).box(.3,.3,.3,-.26,.86,-.1,'#7a3b2a',{r:.1}).box(.3,.3,.3,.26,.86,-.1,'#7a3b2a',{r:.1}).box(.77,.4,.18,0,.4,-.3,'#7a3b2a',{r:.08});
  else if(hat==='pot')h.cyl(.44,.4,.34,0,.72,0,'#c9ced6',{s:18}).box(1.2,.08,.14,0,.78,0,'#3b3842').cyl(.46,.46,.05,0,.88,0,'#dfe3e8',{s:18});
  else if(hat==='horn')h.box(.78,.2,.74,0,.66,0,'#2a2830',{r:.08}).box(.16,.34,.16,-.3,.86,0,'#ffc928',{r:.05,rz:.35}).box(.16,.34,.16,.3,.86,0,'#ffc928',{r:.05,rz:-.35});
  if(hat==='band'||hat==='cap')h.studs(.5,.5,0,hat==='cap'?.78:.66,0,hat==='cap'?shirt:skin,.5,.19);
  const head=part(h,0,.66,0),fm=new T3.MeshStandardMaterial({map:face('normal'),transparent:true,roughness:.5,polygonOffset:true,polygonOffsetFactor:-2}),fp=new T3.Mesh(new T3.PlaneGeometry(.58,.58),fm);fp.position.set(0,.33,.335);head.add(fp);
  const limb=(w,len,c,foot)=>new Bld().box(w,len,.4,0,-len/2+.1,0,c,{r:.07}).box(w*1.02,.2,foot?.5:.42,0,-len+.1,foot?.05:0,foot?'#2a2830':skin,{r:.07});
  const armL=part(limb(.3,.86,shirt),-.67,.5,0),armR=part(limb(.3,.86,shirt),.67,.5,0),legL=part(limb(.46,.86,c2,1),-.26,-.34,0),legR=part(limb(.46,.86,c2,1),.26,-.34,0);
  root.scale.setScalar(big);
  const parts={torso,head,armL,armR,legL,legR},home={};for(const k in parts)home[k]={p:parts[k].position.clone()};
  return{name,color:shirt,root,body,parts,home,fm,setFace(k){if(fm.map!==face(k))fm.map=face(k)}}
}

/* ---- 섬 ---- */
const boxes=[]; // 부딪히는 상자 {x0,x1,z0,z1,h}
const addBox=(x,z,w,d,h,extra={})=>{const b={x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,h,...extra};boxes.push(b);return b};
const SUN=V(-.78,.36,-.52).normalize();
const SWAY={value:0};
function buildWorld(scene){
  const W={walls:[]};
  scene.fog=new T3.Fog('#f2a387',45,170);
  /* 하늘 */
  const sky=new T3.Mesh(new T3.SphereGeometry(190,24,16),new T3.ShaderMaterial({side:T3.BackSide,depthWrite:false,fog:false,uniforms:{sun:{value:SUN}},vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 d;uniform vec3 sun;void main(){vec3 n=normalize(d);float h=clamp(n.y,0.,1.);vec3 c=mix(vec3(1.,.50,.30),vec3(.86,.34,.38),smoothstep(0.,.22,h));c=mix(c,vec3(.30,.20,.46),smoothstep(.15,.75,h));float s=max(dot(n,sun),0.);c+=vec3(1.,.62,.25)*pow(s,7.)*.55+vec3(1.,.85,.5)*smoothstep(.9965,.998,s)*1.6;
   float b=sin(n.x*9.+n.y*40.)*.5+sin(n.z*13.-n.y*27.)*.5;c+=vec3(.35,.14,.1)*smoothstep(.35,1.,b)*smoothstep(.04,.16,h)*(1.-smoothstep(.2,.45,h));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}`}));scene.add(sky);
  /* 빛: 낮은 해 = 긴 그림자 */
  scene.add(new T3.HemisphereLight('#ffc9b0','#6a5a8c',1.55));
  const sun=new T3.DirectionalLight('#ffbe7a',3.5);sun.position.copy(SUN).multiplyScalar(70);sun.castShadow=true;const sc=sun.shadow.camera;sc.left=-44;sc.right=44;sc.top=30;sc.bottom=-30;sc.near=10;sc.far=130;sun.shadow.mapSize.set(COARSE?1536:2048,COARSE?1536:2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;scene.add(sun);W.sun=sun;
  /* 물 */
  const wm=new T3.ShaderMaterial({uniforms:{t:SWAY,sun:{value:SUN}},vertexShader:'uniform float t;varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);p.y+=sin(p.x*.35+t*1.1)*.12+sin(p.z*.5-t*.9)*.1;w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
   fragmentShader:`uniform float t;uniform vec3 sun;varying vec3 w;
   void main(){vec2 p=w.xz;vec3 n=normalize(vec3(cos(p.x*.9+t*1.3+sin(p.y*.7))*.16+cos(p.x*2.3-p.y*1.7+t*2.)*.1,1.,cos(p.y*1.1-t*1.1+sin(p.x*.6))*.16+sin(p.y*2.9+p.x*1.3+t*1.7)*.1));
   vec3 v=normalize(cameraPosition-w);float f=pow(1.-max(dot(n,v),0.),3.);vec3 c=mix(vec3(.03,.16,.24),vec3(.95,.42,.28),clamp(f*1.1+.08,0.,1.));
   float s=pow(max(dot(reflect(-sun,n),v),0.),90.);c+=vec3(1.,.72,.36)*s*2.2;
   float e=max(abs(p.x),abs(p.y))-30.6;float foam=smoothstep(.9,.0,abs(e-.5-sin(t*1.4+p.x*.6+p.y*.6)*.35));c=mix(c,vec3(1.,.86,.76),foam*.75*step(e,3.));
   float d=length(cameraPosition-w);c=mix(c,vec3(.89,.36,.24),smoothstep(50.,165.,d));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}`});
  const water=new T3.Mesh(new T3.PlaneGeometry(380,380,70,70).rotateX(-Math.PI/2),wm);water.position.y=-1.3;scene.add(water);
  /* 바닥: 돌기가 찍힌 판 */
  const C=1024,cv=document.createElement('canvas');cv.width=cv.height=C;const g=cv.getContext('2d'),N=60,s=C/N;
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){const x=(i+.5-30),z=(j+.5-30),ax=Math.abs(x),az=Math.abs(z),road=(ax<3.2||az<3.2),plaza=Math.hypot(x,z)<8.6,ring=!road&&!plaza&&(Math.abs(Math.hypot(x,z)-22)<1.1);
    let c;if(plaza)c=(i+j)%2?'#d9a878':'#cf9b6c';else if(road){c=(i+j)%2?'#8b7f95':'#857a90';if((ax<.6&&Math.floor(az/2)%2)||(az<.6&&Math.floor(ax/2)%2))c='#f6d98a'}else if(ring)c='#e0b98a';else{const k=Math.sin(x*.45)+Math.cos(z*.38+x*.2);c=k>.6?'#7fb54a':k<-.7?'#659f45':'#72aa47'}
    g.fillStyle=c;g.fillRect(i*s,j*s,s+1,s+1);const cx=(i+.5)*s,cz=(j+.5)*s;g.fillStyle='#0000002b';g.beginPath();g.arc(cx+1.4,cz+1.2,s*.3,0,7);g.fill();g.fillStyle='#ffffff33';g.beginPath();g.arc(cx-.5,cz-.5,s*.29,0,7);g.fill();g.fillStyle=c;g.beginPath();g.arc(cx,cz,s*.26,0,7);g.fill()}
  const gt=new T3.CanvasTexture(cv);gt.colorSpace=T3.SRGBColorSpace;gt.anisotropy=8;
  const ground=new T3.Mesh(new T3.PlaneGeometry(60,60).rotateX(-Math.PI/2),new T3.MeshStandardMaterial({map:gt,roughness:.75}));ground.receiveShadow=true;scene.add(ground);
  const S=new Bld(); // 안 움직이는 것 모두
  for(const [w,d,x,z] of[[61.2,.6,0,30.3],[61.2,.6,0,-30.3],[.6,61.2,30.3,0],[.6,61.2,-30.3,0]])S.box(w,2.4,d,x,-1.1,z,'#e8c58f',{r:.1});
  /* 집 4채 */
  const house=(x,z,w,d,h,wall,roof,door)=>{addBox(x,z,w,d,h+2);S.box(w,h,d,x,h/2,z,wall,{r:.1});
    for(let y=.6;y<h;y+=.6)S.plain(w+.03,.04,d+.03,x,y,z,new T3.Color(wall).multiplyScalar(.8));
    for(let i=0;i<4;i++)S.box(w+.8-i*w*.24,.55,d+.8,x,h+.27+i*.55,z,roof,{r:.08});S.studs(w*.26,d,x,h+2.2,z,roof,1,.3);
    for(const sg of[1,-1]){S.box(1.3,2.2,.12,x,1.1,z+sg*(d/2+.03),door,{r:.05}).box(.16,.16,.1,x+.42,1.1,z+sg*(d/2+.12),'#ffc928');
      for(const k of[-1,1]){S.box(1.5,1.4,.1,x+k*w*.3,2.1,z+sg*(d/2+.03),'#fff4df');W.win.push([x+k*w*.3,2.1,z+sg*(d/2+.1),0,1.15,1.05])}
      S.box(.1,1.4,1.6,x+sg*(w/2+.03),2.1,z,'#fff4df');W.win.push([x+sg*(w/2+.1),2.1,z,Math.PI/2,1.25,1.05])}};
  W.win=[];
  house(-16,-15,8,6.5,3.9,'#f1e0c3','#d8342a','#1e63c9');house(16.5,-16,7,7,4.6,'#7ec8e3','#ffc928','#e8402c');house(-17,16,7,7,4.4,'#ffb199','#3a6ea5','#fff4df');house(16,15.5,8.5,6,3.8,'#c9e2a5','#8a5bc7','#ffc928');
  /* 가운데 분수 */
  addBox(0,0,4.6,4.6,1);S.box(4.6,1,4.6,0,.5,0,'#e9ddd0',{r:.15}).box(3.8,.1,3.8,0,1,0,'#4fc3f7').box(1,2.6,1,0,1.3,0,'#e9ddd0').box(2,.3,2,0,2.6,0,'#e9ddd0').studs(1.6,1.6,0,2.75,0,'#4fc3f7');
  /* 상자 더미 */
  for(const [x,z,h] of[[-9.5,-24,1.5],[9,24.5,1.5],[25,6.5,1.5],[-25,-4.5,1.5],[24,-5,3],[-7,24,3],[-25.5,6,3],[7,-25,3]]){addBox(x,z,2.2,2.2,h);for(let y=0;y<h;y+=1.5)S.box(2.2,1.46,2.2,x,y+.73,z,y?'#ff8a65':'#4a90d9',{r:.1});S.studs(2,2,x,h-.03,z,h>2?'#ff8a65':'#4a90d9',.7,.22)}
  /* 나무 */
  const trees=[[-8,-10.5],[9.5,-9],[-9,10],[8,11],[-26,-25],[26,-26],[-26,25],[26,25.5],[-26,14],[27,-13],[13,27],[-13,-27],[5.5,18],[-5.5,-18.5]];
  W.trees=trees;trees.forEach(([x,z],i)=>{addBox(x,z,1,1,6);const c=['#3f9142','#4fa64a','#e88aa6','#e2762f'][i%4],c1=new T3.Color(c).multiplyScalar(1.15);S.box(.8,2.4,.8,x,1.2,z,'#7a4a2a').box(3,1.1,3,x,2.8,z,c,{r:.14}).box(2.3,1,2.3,x,3.8,z,c1,{r:.14}).box(1.3,.9,1.3,x,4.7,z,c,{r:.14}).studs(1.2,1.2,x,5.13,z,c,.6,.2).studs(2.9,2.9,x,3.33,z,c,.95,.24)});
  /* 등불 */
  W.lamps=[[4.6,8.5],[-4.6,-8.5],[8.5,-4.6],[-8.5,4.6],[4.4,22],[-4.4,-22],[22,-4.2],[-22,4.2]];
  for(const[x,z]of W.lamps){addBox(x,z,.5,.5,4);S.box(.5,.4,.5,x,.2,z,'#3b3842').box(.2,3.3,.2,x,1.9,z,'#3b3842',{r:.04}).box(.8,.14,.8,x,4.35,z,'#3b3842').box(.7,.1,.7,x,3.52,z,'#3b3842')}
  const sm=S.mesh(PLASTIC);scene.add(sm);
  /* 부서지는 담 */
  const wall=(x,z,w,d,c)=>{const b=new Bld(),h=2.5,L=Math.max(w,d),al=w>d;for(let r=0;r<5;r++)for(let k=0;k<4;k++){const cc=new T3.Color(c).multiplyScalar((r+k)%2?1:.88);b.box(al?L/4-.02:w,.48,al?d:L/4-.02,al?-L/2+L/8+k*L/4:0,.25+r*.5,al?0:-L/2+L/8+k*L/4,cc,{r:.05})}b.studs(w,d,0,h,0,c,.6,.2);const m=b.mesh();m.position.set(x,0,z);scene.add(m);W.walls.push({mesh:m,box:addBox(x,z,w,d,h,{wall:true}),hp:3,color:c,x,z,w,d})};
  wall(0,-12.5,5,.9,'#e8402c');wall(0,12.5,5,.9,'#1e63c9');wall(-12.5,0,.9,5,'#ffc928');wall(12.5,0,.9,5,'#2f9e6e');wall(-5.5,-25.5,.9,4.4,'#8a5bc7');wall(17.5,5.8,4.6,.9,'#ff8a65');wall(-17.5,-6,4.6,.9,'#4fc3f7');wall(5.2,-20,.9,4.4,'#ff8fb0');wall(-20.5,9.5,4.4,.9,'#8bd450');wall(21,-10.2,4.4,.9,'#f5f0e6');
  W.walls.forEach(w=>w.box.ref=w);
  /* 창문 불빛, 등불 알 */
  const wg=new Bld();for(const[x,y,z,r,w,h]of W.win)wg.plain(w,h,.06,x,y,z,'#ffc66b',{ry:r});for(const[x,z]of W.lamps)wg.plain(.5,.66,.5,x,3.9,z,'#ffdf9a');
  const glowM=new T3.Mesh(wg.geo(),new T3.MeshBasicMaterial({vertexColors:true,toneMapped:false}));scene.add(glowM);
  const soft=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d'),r=q.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.35,'#ffffff66');r.addColorStop(1,'#fff0');q.fillStyle=r;q.fillRect(0,0,64,64);return new T3.CanvasTexture(c)})();W.soft=soft;
  for(const[x,z]of W.lamps){const sp=new T3.Sprite(new T3.SpriteMaterial({map:soft,color:'#ffb057',blending:T3.AdditiveBlending,depthWrite:false,transparent:true,opacity:.75}));sp.position.set(x,3.9,z);sp.scale.setScalar(4);scene.add(sp);
    const pool=new T3.Mesh(new T3.PlaneGeometry(9,9).rotateX(-Math.PI/2),new T3.MeshBasicMaterial({map:soft,color:'#ff9a3d',blending:T3.AdditiveBlending,depthWrite:false,transparent:true,opacity:.34}));pool.position.set(x,.03,z);scene.add(pool)}
  /* 빛줄기 */
  const shaft=new T3.MeshBasicMaterial({color:'#ffc27a',transparent:true,opacity:.085,blending:T3.AdditiveBlending,depthWrite:false,side:T3.DoubleSide,fog:false});
  const fade=document.createElement('canvas');fade.width=64;fade.height=128;{const q=fade.getContext('2d'),im=q.createImageData(64,128);for(let y=0;y<128;y++)for(let x=0;x<64;x++){const a=Math.sin(x/63*Math.PI)**1.5*Math.sin(y/127*Math.PI),i=(y*64+x)*4;im.data[i]=im.data[i+1]=im.data[i+2]=255*a;im.data[i+3]=255}q.putImageData(im,0,0)}shaft.map=new T3.CanvasTexture(fade);
  for(let i=0;i<9;i++){const m=new T3.Mesh(new T3.PlaneGeometry(rnd(2,4.5),34),shaft);m.position.set(-24+i*6,8,-20+((i*17)%40));m.quaternion.setFromUnitVectors(V(0,1,0),SUN);m.rotateY(.9+i*.2);scene.add(m)}
  /* 먼 섬: 미리 흐리게 그린 그림(먼 곳 흐림) */
  const far=document.createElement('canvas');far.width=1024;far.height=128;{const q=far.getContext('2d');q.filter='blur(5px)';const hill=(y,c,f)=>{q.fillStyle=c;q.beginPath();q.moveTo(-20,140);for(let x=-20;x<=1044;x+=32)q.lineTo(x,y+Math.round((Math.sin(x*f*6.283/1024)+Math.sin(x*f*2*6.283/1024+1))*2)*6);q.lineTo(1044,140);q.fill()};hill(62,'#c9637a',3);for(const o of[-1024,0,1024])for(let i=0;i<46;i++){q.fillStyle=i%3?'#a04c70':'#8a4068';const x=i*22.26+o,h=20+((i*37)%38);q.fillRect(x,108-h,15,h+30)}for(let i=0;i<60;i++){q.fillStyle='#ffd08a';q.fillRect((i*71)%1024,84+((i*13)%22),5,5)}}
  const ft=new T3.CanvasTexture(far);ft.colorSpace=T3.SRGBColorSpace;ft.wrapS=T3.RepeatWrapping;ft.repeat.x=3;const fm=new T3.Mesh(new T3.CylinderGeometry(160,160,26,48,1,true),new T3.MeshBasicMaterial({map:ft,transparent:true,side:T3.BackSide,fog:false,depthWrite:false,toneMapped:false}));fm.position.y=10;scene.add(fm);
  /* 풀과 꽃 */
  const free=(x,z)=>Math.abs(x)>3.8&&Math.abs(z)>3.8&&Math.hypot(x,z)>9&&!boxes.some(b=>x>b.x0-.3&&x<b.x1+.3&&z>b.z0-.3&&z<b.z1+.3);
  const swayMat=new T3.MeshStandardMaterial({vertexColors:true,roughness:.8,side:T3.DoubleSide});swayMat.onBeforeCompile=sh=>{sh.uniforms.uT=SWAY;sh.vertexShader='uniform float uT;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 ip=instanceMatrix*vec4(0.,0.,0.,1.);float bw=position.y*position.y*.5;transformed.x+=sin(uT*2.+ip.x*.6+ip.z*.4)*bw;transformed.z+=cos(uT*1.6+ip.z*.7)*bw*.6;')};
  const scatter=(bld,n,sh)=>{const m=new T3.InstancedMesh(bld.geo(),swayMat,n),d=new T3.Object3D();for(let i=0;i<n;i++){let x,z,k=0;do{x=rnd(-29,29);z=rnd(-29,29)}while(!free(x,z)&&k++<30);d.position.set(x,0,z);d.rotation.y=rnd(6.3);d.scale.setScalar(rnd(.7,1.3));d.updateMatrix();m.setMatrixAt(i,d.matrix)}m.receiveShadow=true;m.castShadow=sh;scene.add(m)};
  const gr=new Bld();for(let i=0;i<5;i++){const a=i*1.26,t=new T3.ConeGeometry(.055,.55,3);gr.add(t,i%2?'#8ccb52':'#5f9f3c',mat(Math.cos(a)*.14,.25,Math.sin(a)*.14,Math.sin(a)*.3,0,-Math.cos(a)*.3))}scatter(gr,COARSE?700:1300,false);
  for(const c of['#ffc928','#ff6f91','#fff4df'])scatter(new Bld().cyl(.03,.03,.4,0,.2,0,'#4f8a35',{s:5}).cyl(.15,.15,.07,0,.42,0,c,{s:6}).cyl(.07,.07,.1,0,.45,0,'#ff8a3d',{s:6}),COARSE?70:120,false);
  /* 꽃잎과 빛 알갱이 */
  const mk=(n,size,col,add,sp)=>{const p=new Float32Array(n*3),q=new Float32Array(n);for(let i=0;i<n;i++){p[i*3]=rnd(-34,34);p[i*3+1]=rnd(11);p[i*3+2]=rnd(-34,34);q[i]=rnd(99)}const ge=new T3.BufferGeometry();ge.setAttribute('position',new T3.BufferAttribute(p,3));ge.setAttribute('q',new T3.BufferAttribute(q,1));
    const m=new T3.Points(ge,new T3.ShaderMaterial({transparent:true,depthWrite:false,blending:add?T3.AdditiveBlending:T3.NormalBlending,uniforms:{t:SWAY,s:{value:size*innerHeight},c:{value:new T3.Color(col)}},vertexShader:`uniform float t,s;attribute float q;varying float a;void main(){vec3 p=position;p.y=mod(p.y-t*${sp}+q,11.);p.x=mod(p.x+t*${add?'.3':'1.1'}+34.+sin(t+q)*1.5,68.)-34.;p.z+=sin(t*.7+q)*1.4;a=${add?'.5+.5*sin(t*2.+q*7.)':'1.'}*smoothstep(0.,.8,p.y)*smoothstep(11.,9.,p.y);vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=s/max(-m.z,1.)*(.7+.5*sin(t*3.+q));}`,fragmentShader:`uniform vec3 c;varying float a;void main(){vec2 u=gl_PointCoord-.5;float d=${add?'smoothstep(.5,0.,length(u))':'step(abs(u.x)+abs(u.y)*.6,.34)'};if(d*a<.02)discard;gl_FragColor=vec4(c,d*a);\n#include <colorspace_fragment>\n}`}));m.frustumCulled=false;scene.add(m)};
  mk(130,.1,'#ffa9bd',false,'.55');mk(110,.13,'#ffc46b',true,'-.25');
  return W;
}
