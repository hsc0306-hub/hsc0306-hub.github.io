// 3D 물건 모양. 물건 한 종류 = 한 덩어리 모양이라 많이 놓아도 가볍다.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
let seed=11;const R=()=>(seed=(seed*16807)%2147483647)/2147483647,rr=(a,b)=>a+R()*(b-a);
// 간판 글자 그림판(왼쪽 위 칸은 흰색)
const SIGN=['','분식','빵집','책방','꽃집','약국','문구점','카페','버스','정류장','음료','택시'];
export function atlas(){const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1024,512);
 x.fillStyle='#241434';x.font='92px Jua,"Apple SD Gothic Neo","Noto Sans KR",sans-serif';x.textAlign='center';x.textBaseline='middle';
 SIGN.forEach((s,i)=>x.fillText(s,(i%4)*256+128,Math.floor(i/4)*128+66,236));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
const C=new T.Color(),M4=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),V=new T.Vector3(),V1=new T.Vector3(1,1,1);
class Kit{constructor(){this.g=[]}
 add(g,col,x=0,y=0,z=0,o={}){if(g.index)g=g.toNonIndexed();else g=g.clone();E.set(o.rx||0,o.ry||0,o.rz||0);const s=o.s||[1,1,1];g.applyMatrix4(M4.compose(V.set(x,y,z),Q.setFromEuler(E),V1.set(...s)));
  const n=g.attributes.position.count,c=new Float32Array(n*3),e=new Float32Array(n),uv=g.attributes.uv;C.set(col);
  for(let i=0;i<n;i++){const h=o.em?1:.74+.26*Math.min(1,Math.max(0,g.attributes.position.getY(i))/.9);c[i*3]=C.r*h;c[i*3+1]=C.g*h;c[i*3+2]=C.b*h;e[i]=o.em||0;
   if(o.sign){const k=o.sign;uv.setXY(i,(k%4+uv.getX(i))/4,1-(Math.floor(k/4)+1-uv.getY(i))/4)}else uv.setXY(i,.02,.98)}
  for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);
  g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('em',new T.BufferAttribute(e,1));this.g.push(g);return this}
 box(w,h,d,c,x,y,z,o){return this.add(new T.BoxGeometry(w,h,d),c,x,y,z,o)}
 rb(w,h,d,r,c,x,y,z,o){return this.add(new RoundedBoxGeometry(w,h,d,2,r),c,x,y,z,o)}
 cyl(a,b,h,c,x,y,z,o={}){return this.add(new T.CylinderGeometry(a,b,h,o.n||12),c,x,y,z,o)}
 sph(r,c,x,y,z,o={}){return this.add(new T.SphereGeometry(r,o.n||12,o.m||9),c,x,y,z,o)}
 tor(r,t,c,x,y,z,o={}){return this.add(new T.TorusGeometry(r,t,6,o.n||18),c,x,y,z,o)}
 rod(a,b,r,c){const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),g=new T.CylinderGeometry(r,r,d.length(),6);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));return this.add(g,c,...A.add(B).multiplyScalar(.5).toArray())}
 done(){return mergeGeometries(this.g)}}
const K=f=>()=>{const k=new Kit;f(k);return k.done()};
const wood='#7a4c2c',dark='#3b2a26',stone='#a59a8a',tile='#4b5264',plaster='#f3e5c8',glass='#2c3d55',lit='#ffb95a';
function leaves(k,blobs,pal,n,sz=.42){for(const b of blobs)k.add(new T.IcosahedronGeometry(b[3]*.84,1),pal[1],b[0],b[1],b[2],{s:[1,.85,1]});const g=new T.PlaneGeometry(sz,sz*.75);
 for(let i=0;i<n;i++){const b=blobs[i%blobs.length],v=new T.Vector3(R()-.5,R()-.5,R()-.5).normalize().multiplyScalar(b[3]*rr(.86,1.06));k.add(g,pal[Math.floor(R()*pal.length)],b[0]+v.x,b[1]+v.y*.88,b[2]+v.z,{rx:R()*6,ry:R()*6,rz:R()*6})}}
const persim=(k,x,y,z,r=.24)=>{k.sph(r,'#ff7a1c',x,y,z,{s:[1,.82,1],em:.18,n:r<.17?7:10,m:r<.17?5:7});k.add(new T.ConeGeometry(r*.6,r*.3,4),'#5f7a2a',x,y+r*.8,z)};
function roof(k,w,d,h,y,col){const g=new T.PlaneGeometry(w,d,84,10);g.rotateX(-Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)/w*2,v=Math.min(1,Math.abs(p.getZ(i)/d*2));p.setY(i,h*Math.pow(1-v,1.45)+.36*Math.pow(Math.abs(u),3)*(.4+v*.6)+(Math.round((p.getX(i)/w+.5)*84)%2)*.1)}g.computeVertexNormals();k.add(g,col,0,y,0);
 const u=g.clone();u.index.array.reverse();u.computeVertexNormals();k.add(u,'#5b3b28',0,y-.1,0);k.box(w*.96,.26,.32,'#343949',0,y+h+.1,0);for(const e of[-1,1])k.box(.3,.4,.4,'#343949',e*w*.48,y+h+.28,0)}
function hanok(k,w,d,col=tile){k.box(w+.8,.45,d+.8,stone,0,.22,0);k.box(w,1.9,d,plaster,0,1.4,0);
 for(let i=0;i<=4;i++)for(const e of[-1,1])k.box(.18,1.95,.18,wood,-w/2+i*w/4,1.4,e*d/2);
 for(const e of[-1,1]){k.box(w+.1,.17,.15,wood,0,2.3,e*(d/2+.03));k.box(w+.1,.13,.15,wood,0,.6,e*(d/2+.03))}
 for(let i=0;i<3;i++){const x=-w/2+(i+.5)*w/4+.02;k.box(w/4-.28,1.3,.05,lit,x,1.45,d/2+.02,{em:1.1});for(let j=-1;j<2;j++)k.box(.05,1.3,.05,wood,x+j*(w/4-.3)/3,1.45,d/2+.05);for(let j=-1;j<2;j++)k.box(w/4-.28,.045,.05,wood,x,1.45+j*.36,d/2+.05)}
 k.box(w*.95,.12,.9,wood,0,.58,d/2+.5);k.box(.1,.5,.1,wood,-w*.44,.25,d/2+.85);k.box(.1,.5,.1,wood,w*.44,.25,d/2+.85);
 const a=new T.Shape();a.moveTo(-d/2,0);a.lineTo(d/2,0);a.lineTo(0,1.35);for(const e of[-1,1])k.add(new T.ShapeGeometry(a),plaster,e*w/2,2.35,0,{ry:e*Math.PI/2});
 roof(k,w+1.5,d+2,1.85,2.35,col)}
function car(k,c,top=c,taxi){k.rb(3.3,.62,1.55,.18,c,0,.62,0);k.rb(1.85,.62,1.35,.2,top,-.1,1.15,0);k.box(1.5,.4,1.39,glass,-.1,1.17,0);k.box(1.89,.38,1.1,glass,-.1,1.17,0);
 for(const x of[-1.05,1.05])for(const z of[-.72,.72]){k.cyl(.34,.34,.24,'#1f1c22',x,.34,z,{rx:Math.PI/2});k.cyl(.17,.17,.26,'#d8d8dc',x,.34,z,{rx:Math.PI/2,n:8})}
 for(const z of[-.52,.52]){k.box(.06,.17,.3,'#fff0c0',1.66,.68,z,{em:1.8});k.box(.06,.15,.3,'#ff4030',-1.66,.7,z,{em:1})}if(taxi){k.box(.3,.24,.8,'#fff3b0',-.1,1.56,0,{em:.9})}}
function bus(k,c,w2='#f6f1df'){k.rb(6,1.2,2.1,.2,c,0,1.05,0);k.rb(5.9,1.25,2.02,.24,w2,0,1.95,0);k.rb(5.7,.24,1.85,.1,c,0,2.62,0);for(let i=0;i<6;i++)k.box(.76,.7,2.06,glass,-2.2+i*.88,2,0);k.box(5.94,.78,1.5,glass,0,1.95,0);
 for(const x of[-1.9,1.9])for(const z of[-.95,.95]){k.cyl(.47,.47,.32,'#1f1c22',x,.47,z,{rx:Math.PI/2,n:16});k.cyl(.22,.22,.34,w2,x,.47,z,{rx:Math.PI/2})}
 for(const z of[-.7,.7]){k.sph(.17,'#fff0c0',3,.95,z,{em:2});k.box(.06,.2,.3,'#ff4030',-3,1,z,{em:1})}k.add(new T.PlaneGeometry(1.3,.34),lit,3.02,2.5,0,{ry:Math.PI/2,sign:8,em:.9})}
function sign(k,i,col,x,y,z,w=2.6,h=.8,ry=0){k.box(w+.16,h+.14,.16,dark,x,y,z,{ry});const s=ry?[.09*Math.sin(ry),0]:[0,.09];k.add(new T.PlaneGeometry(w,h),col,x+s[0],y,z+(ry?0:.09),{ry,sign:i,em:.85})}
function shop(k,i,wall,col,aw){k.box(5.8,4.6,5,wall,0,2.3,0);k.box(6.05,.35,5.25,'#d9cdbd',0,4.7,0);k.box(5.5,.3,4.7,'#8d8478',0,4.76,0);
 k.box(2.9,1.7,.08,lit,-1,1.15,2.52,{em:.95});for(let j=0;j<4;j++)k.box(.08,1.7,.1,dark,-2.4+j*.94,1.15,2.55);k.box(1.2,2,.1,'#5d3a2a',1.75,1,2.52);k.box(.8,1.2,.05,lit,1.75,1.25,2.58,{em:.7});
 for(let j=0;j<8;j++)k.box(.72,.08,1.1,j%2?aw:'#fff6e6',-2.52+j*.72,2.35,3,{rx:.38});sign(k,i,col,0,3.05,2.56,3.4,.82);
 for(let j=0;j<3;j++){k.box(.95,.75,.06,j==1?'#6f86a8':lit,-1.7+j*1.7,4.02,2.52,{em:j==1?.15:.8})}for(const e of[-1,1])for(let j=0;j<3;j++)k.box(.06,1,.9,(j+e)%2?lit:'#6f86a8',e*2.92,3,-1.5+j*1.5,{em:(j+e)%2?.8:.1});
 k.box(1.1,.7,.9,'#c9c5bd',-1.4,5.2,-1);k.cyl(.33,.33,.05,'#6b6863',-1.4,5.57,-1);k.cyl(.7,.7,1,'#3f7fb8',1.5,5.4,-.9);k.cyl(.75,.75,.12,'#33658f',1.5,5.95,-.9)}
function tower(k,w,d,h,c1,c2){k.box(w,h,d,c1,0,h/2,0);k.box(w+.25,1.5,d+.25,c2,0,.75,0);k.box(w+.2,.4,d+.2,c2,0,h,0);const n=Math.floor((h-2)/1.35);
 for(let f=0;f<n;f++)for(let s=0;s<4;s++){const W=s%2?d:w,m=Math.floor(W/1.15);for(let j=0;j<m;j++){const on=R()<.5,u=(j-(m-1)/2)*(W/m),y=2.4+f*1.35,a=s*Math.PI/2,D=(s%2?w:d)/2+.03;k.add(new T.PlaneGeometry(W/m*.7,.86),on?(R()<.7?'#ffc265':'#ffe6b0'):'#4a6488',Math.cos(a)*u+Math.sin(a)*D,y,-Math.sin(a)*u+Math.cos(a)*D,{ry:a,em:on?rr(.6,1.1):.08})}}
 k.box(w*.4,1.2,d*.4,c2,0,h+.7,0);k.cyl(.05,.05,2.2,'#ddd',w*.3,h+1.2,0,{n:5});k.sph(.13,'#ff3a3a',w*.3,h+2.4,0,{em:2.5,n:8,m:6});k.box(w*.5,1.9,.1,lit,0,.95,d/2+.14,{em:.8});k.box(w*.6,.14,1.2,c2,0,2,d/2+.6)}
// lv: 삼킬 수 있는 단계, r: 바닥 반지름, h: 높이
export const DEF={
 persim:{n:'감',lv:1,r:.24,h:.45,g:K(k=>persim(k,0,.2,0))},
 cabbage:{n:'배추',lv:1,r:.4,h:.6,g:K(k=>{k.sph(.32,'#b9d977',0,.32,0,{n:9});for(let i=0;i<7;i++)k.sph(.26,i%2?'#5f9a3c':'#7db04a',Math.cos(i*.9)*.24,.2,Math.sin(i*.9)*.24,{s:[1,.95,.4],ry:-i*.9+1.57,rx:.3,n:7,m:5})})},
 rice:{n:'벼',lv:1,r:.35,h:1,g:K(k=>{for(let i=0;i<15;i++){const a=i*2.4,q=.05+R()*.2;k.add(new T.ConeGeometry(.045,rr(.75,1.05),3),i%3?'#d8b24a':'#a7b04a',Math.cos(a)*q,.45,Math.sin(a)*q,{rx:Math.sin(a)*.35,rz:-Math.cos(a)*.35});if(i%2)k.sph(.07,'#ffd76a',Math.cos(a)*(q+.2),.88,Math.sin(a)*(q+.2),{s:[1,1.7,1],n:5,m:4})}})},
 rock:{n:'돌멩이',lv:1,r:.35,h:.4,g:K(k=>{k.add(new T.DodecahedronGeometry(.33),stone,0,.2,0,{s:[1.1,.75,.9]});k.add(new T.DodecahedronGeometry(.17),'#8d8375',.3,.1,.14)})},
 jar:{n:'장독',lv:2,r:.5,h:1.1,g:K(k=>{k.add(new T.LatheGeometry([[0,0],[.28,0],[.42,.25],[.47,.52],[.38,.82],[.3,.9],[.34,.97]].map(a=>new T.Vector2(...a)),18),'#7c4025',0,0,0);k.tor(.44,.02,'#9a5a38',0,.6,0,{rx:Math.PI/2});k.cyl(.38,.41,.1,'#955732',0,1.0,0,{n:18});k.sph(.09,'#955732',0,1.09,0,{n:8})})},
 pumpkin:{n:'호박',lv:2,r:.5,h:.8,g:K(k=>{for(let i=0;i<8;i++)k.sph(.3,i%2?'#e98a2a':'#f29b38',Math.cos(i*.785)*.22,.32,Math.sin(i*.785)*.22,{n:9,m:7});k.cyl(.05,.08,.25,'#55702b',0,.68,0,{rz:.3,n:6});k.sph(.2,'#6d9438',.2,.64,.1,{s:[1.2,.2,1],n:7,m:5})})},
 basket:{n:'감 바구니',lv:2,r:.55,h:.8,g:K(k=>{k.cyl(.52,.4,.45,'#b98a4c',0,.23,0,{n:14});k.tor(.52,.05,'#8f6533',0,.45,0,{rx:Math.PI/2});for(let i=0;i<6;i++)persim(k,Math.cos(i)*.27,.52,Math.sin(i)*.27,.19);persim(k,0,.68,0,.19)})},
 bench:{n:'의자',lv:3,r:.95,h:.8,g:K(k=>{for(let i=0;i<3;i++)k.box(1.8,.1,.2,'#b67a45',0,.5,-.24+i*.24);for(let i=0;i<2;i++)k.box(1.8,.18,.08,'#b67a45',0,.78+i*.26,-.4,{rx:-.15});for(const x of[-.7,.7]){k.box(.1,.5,.6,dark,x,.25,0);k.box(.1,.65,.08,dark,x,.8,-.42)}})},
 bike:{n:'자전거',lv:3,r:.9,h:1.1,g:K(k=>{const c='#e0483c';for(const x of[-.58,.58]){k.tor(.38,.05,'#26242a',x,.42,0,{n:20});for(let i=0;i<3;i++)k.box(.74,.02,.02,'#ddd',x,.42,0,{rz:i*1.05})}
  k.rod([-.58,.42,0],[-.2,.92,0],.04,c);k.rod([-.2,.92,0],[.4,.95,0],.04,c);k.rod([-.05,.42,0],[.4,.95,0],.04,c);k.rod([-.05,.42,0],[-.58,.42,0],.04,c);k.rod([-.05,.42,0],[-.24,1.05,0],.04,c);k.rod([.58,.42,0],[.36,1.15,0],.04,c);k.box(.32,.08,.16,dark,-.25,1.08,0);k.box(.07,.06,.62,dark,.36,1.17,0);k.box(.34,.26,.34,'#c79a5b',.68,1.0,0)})},
 crow:{n:'허수아비',lv:3,r:.6,h:2.3,g:K(k=>{k.cyl(.06,.06,2,wood,0,1,0,{n:6});k.cyl(.05,.05,1.8,wood,0,1.35,0,{rz:Math.PI/2,n:6});k.cyl(.2,.36,.75,'#c2503d',0,1.2,0,{n:9});for(const e of[-1,1]){k.cyl(.12,.17,.6,'#c2503d',e*.45,1.35,0,{rz:Math.PI/2,n:8});for(let i=0;i<4;i++)k.box(.26,.03,.03,'#e3c060',e*.88,1.28+i*.05,0,{rz:e*(i-1.5)*.3})}
  k.sph(.27,'#ead29a',0,1.85,0);for(const e of[-1,1])k.sph(.045,'#222',e*.1,1.9,.25,{n:6,m:5});k.box(.16,.03,.03,'#a33',0,1.75,.26);k.add(new T.ConeGeometry(.52,.36,14),'#d9b04c',0,2.14,0);k.box(.2,.2,.02,'#4d76b0',.05,1.15,.34)})},
 well:{n:'우물',lv:4,r:1.1,h:2.5,g:K(k=>{for(let j=0;j<3;j++)for(let i=0;i<11;i++){const a=(i+j*.5)*.571;k.add(new T.DodecahedronGeometry(.27),i%2?stone:'#8d8375',Math.cos(a)*.85,.2+j*.3,Math.sin(a)*.85,{ry:a})}k.cyl(.8,.8,.04,'#1c4a5c',0,.75,0,{em:.2});for(const e of[-1,1])k.box(.13,2,.13,wood,e*.95,1.3,0);roof(k,2.6,1.6,.5,2.2,'#a5713a');k.cyl(.07,.07,1.9,wood,0,1.9,0,{rz:Math.PI/2,n:6})})},
 wall:{n:'돌담',lv:4,r:1.0,h:1.2,g:K(k=>{const c=['#b3a792','#93887a','#c4b8a2'];for(let j=0;j<3;j++)for(let i=0;i<5;i++)k.add(new T.DodecahedronGeometry(.27),c[(i+j)%3],-.86+i*.4+(j%2)*.12,.2+j*.31,0,{rx:R()*3,ry:R()*3,s:[1.05,.85,1.1]});k.box(2.05,.12,.85,tile,0,1.1,0);k.cyl(.12,.12,2.05,'#3a3f4d',0,1.2,0,{rz:Math.PI/2,n:8})})},
 hay:{n:'볏짚',lv:4,r:1.1,h:1.8,g:K(k=>{k.cyl(.8,.8,1.5,'#d9b050',0,.8,0,{rx:Math.PI/2,n:18});for(let i=0;i<3;i++)k.tor(.25+i*.2,.03,'#b98b34',0,.8,.76,{});for(const z of[-.4,.4])k.tor(.81,.035,'#8f6533',0,.8,z)})},
 lamp:{n:'등불',lv:4,r:.55,h:2.8,lamp:[.55,2.05],g:K(k=>{k.cyl(.07,.11,2.6,wood,0,1.3,0,{n:8});k.box(.85,.09,.09,wood,.25,2.5,0);k.sph(.3,'#ff9a3c',.55,2.05,0,{s:[1,1.2,1],em:2,n:12});k.cyl(.14,.14,.08,dark,.55,2.42,0);k.cyl(.14,.14,.08,dark,.55,1.7,0);k.cyl(.22,.26,.2,stone,0,.1,0)})},
 tree:{n:'감나무',lv:5,r:1.0,h:4.4,fruit:1,g:K(k=>{k.cyl(.17,.34,2.2,'#6b4a32',0,1.1,0,{n:8});for(let i=0;i<4;i++)k.rod([0,1.7,0],[Math.cos(i*1.6)*.9,2.8,Math.sin(i*1.6)*.9],.08,'#6b4a32');const b=[[0,3.6,0,1],[.85,3,.2,.85],[-.8,3.05,.3,.85],[.1,2.9,.9,.8],[0,3,-.85,.85]];leaves(k,b,['#6d8430','#8fa038','#c79a34','#d9772c','#a8a23c'],520,.34);for(let i=0;i<16;i++){const q=b[i%5],a=R()*6.3;persim(k,q[0]+Math.cos(a)*q[3]*.95,q[1]+rr(-.35,.4),q[2]+Math.sin(a)*q[3]*.95,.16)}})},
 pine:{n:'소나무',lv:5,r:.9,h:4.8,g:K(k=>{k.cyl(.15,.3,2.6,'#7a4a34',.1,1.3,0,{rz:-.08,n:8});leaves(k,[[.2,4,0,.9],[1,3.2,.2,.7],[-.8,3.0,-.2,.8],[.2,2.9,.7,.6]],['#38602f','#4a7a38','#5c8a3e'],380,.32)})},
 tractor:{n:'경운기',lv:5,r:1.7,h:1.8,g:K(k=>{const c='#d8432f';k.rb(1.5,.7,.9,.12,c,.7,.95,0);k.box(1.7,.35,1.4,'#3f7a4a',-.9,.85,0);for(const e of[-1,1])k.box(1.7,.35,.08,'#2f6238',-.9,1.15,e*.68);k.cyl(.05,.05,.8,dark,1.1,1.6,.2,{n:6});for(const z of[-.65,.65]){k.cyl(.55,.55,.3,'#26242a',.7,.55,z,{rx:Math.PI/2,n:14});k.cyl(.25,.25,.33,'#f0c040',.7,.55,z,{rx:Math.PI/2,n:10});k.cyl(.4,.4,.24,'#26242a',-1.1,.4,z,{rx:Math.PI/2,n:12})}for(let i=0;i<5;i++)k.sph(.24,'#b9d977',-1.4+i*.27,1.15,(i%2-.5)*.6,{n:8,m:6});k.sph(.12,'#fff0c0',1.48,1.05,0,{em:1.6,n:8})})},
 stop:{n:'정류장',lv:5,r:1.7,h:2.7,g:K(k=>{for(const x of[-1.4,1.4])for(const z of[-.6,.6])k.box(.1,2.3,.1,'#44505f',x,1.15,z);k.box(3.3,.16,1.7,'#3fa05a',0,2.38,0);k.box(2.7,1.3,.05,'#9cc4d4',0,1.35,-.6);k.box(2.4,.12,.5,'#b67a45',0,.55,-.25);k.box(3.1,.1,1.5,'#b0a99c',0,.05,0);sign(k,9,'#fff3c4',0,2.72,.1,2.1,.52)})},
 bus:{n:'초록 버스',lv:6,r:2.9,h:2.8,g:K(k=>bus(k,'#3fa34d'))},
 pav:{n:'정자',lv:6,r:2.9,h:4.4,g:K(k=>{k.box(4.4,.5,4.4,stone,0,.25,0);k.box(4.1,.14,4.1,'#b67a45',0,.6,0);for(const x of[-1.7,1.7])for(const z of[-1.7,1.7])k.cyl(.15,.17,2.2,'#a33d2c',x,1.7,z);for(const z of[-1.75,1.75])k.box(3.4,.1,.08,'#2f7a63',0,1.05,z);k.box(3.8,.2,3.8,'#2f7a63',0,2.8,0);roof(k,5.6,5.6,1.7,2.85,tile);k.sph(.22,lit,0,2.45,0,{em:1.6})})},
 barn:{n:'헛간',lv:6,r:2.7,h:3.8,g:K(k=>{k.box(3.8,2,3,'#a8713f',0,1,0);for(let i=0;i<9;i++)k.box(.05,2,.06,'#75482a',-1.75+i*.44,1,1.51);k.box(1.4,1.7,.1,'#5a3521',0,.85,1.52);roof(k,5,4.3,1.7,2,'#c9983f')})},
 hanok:{n:'기와집',lv:7,r:3.9,h:4.5,g:K(k=>hanok(k,5.6,3.8))},
 hanok2:{n:'초가집',lv:7,r:3.7,h:4.5,g:K(k=>hanok(k,5,3.6,'#d0a04a'))},
 hall:{n:'큰 기와집',lv:8,r:5.4,h:6.8,g:K(k=>{const q=new Kit;hanok(q,6.2,4.2,'#3f4f63');k.g.push(q.done().scale(1.42,1.42,1.42));k.box(3.4,.2,1,stone,0,.1,5.1)})},
 // 도시
 can:{n:'음료 캔',lv:1,r:.22,h:.5,g:K(k=>{k.cyl(.17,.17,.44,'#e23d4e',0,.24,0);k.cyl(.175,.175,.13,'#fff3e0',0,.26,0);k.cyl(.14,.17,.05,'#d4d7dc',0,.48,0)})},
 ball:{n:'공',lv:1,r:.32,h:.6,g:K(k=>{k.sph(.31,'#ff8f3a',0,.31,0,{n:14,m:10});k.tor(.31,.018,dark,0,.31,0);k.tor(.31,.018,dark,0,.31,0,{ry:1.57});k.tor(.31,.018,dark,0,.31,0,{rx:1.57})})},
 pot:{n:'꽃 화분',lv:1,r:.35,h:.75,g:K(k=>{k.cyl(.3,.22,.36,'#c4683c',0,.18,0);k.sph(.27,'#5d8f3c',0,.45,0,{n:8,m:6});for(let i=0;i<7;i++)k.sph(.1,['#ff7fa8','#ffd24a','#fff'][i%3],Math.cos(i*.9)*.2,.55+(i%2)*.12,Math.sin(i*.9)*.2,{n:7,m:5})})},
 parcel:{n:'택배 상자',lv:1,r:.4,h:.5,g:K(k=>{k.box(.62,.46,.5,'#c79a63',0,.23,0);k.box(.64,.47,.1,'#efe0bb',0,.235,0);k.box(.2,.02,.14,'#fff',.18,.47,.15)})},
 cone:{n:'고깔',lv:2,r:.42,h:.9,g:K(k=>{k.box(.7,.08,.7,'#e2551f',0,.04,0);k.cyl(.05,.27,.8,'#ff6a2a',0,.46,0);k.cyl(.135,.185,.17,'#fff',0,.48,0);k.cyl(.075,.11,.1,'#fff',0,.68,0)})},
 hyd:{n:'소화전',lv:2,r:.42,h:1,g:K(k=>{const c='#e0382f';k.cyl(.27,.3,.12,c,0,.06,0);k.cyl(.2,.22,.7,c,0,.42,0);k.sph(.22,c,0,.78,0);k.cyl(.06,.06,.12,'#ffd24a',0,1,0,{n:6});for(const e of[-1,1])k.cyl(.1,.1,.18,'#ffd24a',e*.26,.52,0,{rz:Math.PI/2,n:8})})},
 bin:{n:'쓰레기통',lv:2,r:.45,h:1.05,g:K(k=>{k.cyl(.36,.3,.85,'#3f8a6a',0,.43,0,{n:14});for(let i=0;i<8;i++)k.box(.04,.7,.04,'#2d6a50',Math.cos(i*.785)*.34,.44,Math.sin(i*.785)*.34);k.cyl(.4,.4,.1,'#2d6a50',0,.9,0,{n:14});k.sph(.3,'#2d6a50',0,.93,0,{s:[1,.5,1]})})},
 kick:{n:'킥보드',lv:3,r:.75,h:1.2,g:K(k=>{const c='#37c08a';k.rb(1.1,.09,.28,.04,'#2b2b33',0,.2,0);for(const x of[-.55,.55])k.cyl(.15,.15,.1,'#1f1c22',x,.15,0,{rx:Math.PI/2});k.rod([.5,.2,0],[.38,1.15,0],.04,c);k.box(.07,.06,.55,dark,.38,1.15,0);k.sph(.06,'#fff0c0',.46,1.02,0,{em:1.8,n:6})})},
 post:{n:'우체통',lv:3,r:.55,h:1.5,g:K(k=>{k.box(.7,.9,.55,'#e0382f',0,.85,0);k.cyl(.35,.35,.55,'#e0382f',0,1.3,0,{rx:Math.PI/2,n:16});k.box(.42,.07,.03,'#3a0f10',0,1.18,.285);k.box(.4,.25,.02,'#fff3e0',0,.8,.285);k.box(.5,.42,.4,'#5c5a60',0,.21,0)})},
 vend:{n:'자판기',lv:4,r:.85,h:2.2,g:K(k=>{k.rb(1.3,2.1,.9,.08,'#e23d4e',0,1.06,0);k.box(.95,1.15,.04,'#fff6dc',-.1,1.35,.45,{em:.9});for(let i=0;i<4;i++)for(let j=0;j<3;j++)k.cyl(.075,.075,.25,['#3aa0e0','#5cc060','#ff9d2c','#a050d0'][(i+j)%4],-.43+i*.22,.98+j*.36,.48,{n:7,em:.4});k.box(.7,.2,.05,'#2b1a22',-.1,.35,.45);sign(k,10,'#fff3c4',0,2.02,.4,.9,.25)})},
 light:{n:'신호등',lv:4,r:.5,h:3.6,g:K(k=>{k.cyl(.08,.12,3.5,'#555c66',0,1.75,0,{n:8});k.rod([0,3.3,0],[1.4,3.45,0],.05,'#555c66');k.box(1.1,.42,.3,'#26242a',1.2,3.35,0);k.sph(.13,'#ff4030',.87,3.35,.14,{em:.3,n:8});k.sph(.13,'#ffc030',1.2,3.35,.14,{em:.3,n:8});k.sph(.14,'#38ff8a',1.53,3.35,.14,{em:2,n:8})})},
 slamp:{n:'가로등',lv:4,r:.5,h:3.6,lamp:[.6,3.1],g:K(k=>{k.cyl(.07,.13,3.4,'#3a4252',0,1.7,0,{n:8});k.cyl(.24,.28,.25,'#2e3441',0,.12,0);k.rod([0,3.3,0],[.6,3.4,0],.05,'#3a4252');k.cyl(.12,.3,.22,'#2e3441',.6,3.32,0);k.sph(.2,'#ffc56e',.6,3.15,0,{em:2.2,n:10})})},
 stall:{n:'떡볶이 포차',lv:5,r:1.7,h:2.8,g:K(k=>{k.box(2.6,.9,1.3,'#b5522f',0,.55,0);k.box(2.8,.1,1.5,'#d9cdbd',0,1.05,0);k.box(1,.1,.8,'#e0382f',-.6,1.12,0);for(let i=0;i<8;i++)k.cyl(.06,.06,.32,'#ffd9b0',-.95+i*.1,1.19,(i%3-1)*.2,{rz:1.57,ry:i,n:6});for(let i=0;i<5;i++)k.cyl(.09,.09,.3,'#e8b060',.3+i*.2,1.22,0,{n:7});for(const x of[-1.25,1.25])for(const z of[-.65,.65])k.box(.07,1.5,.07,'#ddd',x,1.75,z);for(let i=0;i<8;i++)k.box(.38,.1,1.9,i%2?'#e0382f':'#fff6e6',-1.33+i*.38,2.5,0);sign(k,1,'#ffe08a',0,2.24,.92,1.7,.42);k.sph(.14,'#ffd080',0,2.2,0,{em:2,n:8})})},
 ctree:{n:'가로수',lv:5,r:.95,h:4.2,g:K(k=>{k.box(1.5,.12,1.5,'#8b8178',0,.06,0);k.cyl(.13,.24,2.2,'#6b5442',0,1.1,0,{n:8});leaves(k,[[0,3.3,0,1.05],[.6,2.8,.3,.75],[-.6,2.8,-.2,.75]],['#e0a02c','#f0b838','#d08a24','#f6cc58'],460,.34)})},
 car:{n:'자동차',lv:5,r:1.65,h:1.5,g:K(k=>car(k,'#e8564a','#f7e8dc'))},
 car2:{n:'자동차',lv:5,r:1.65,h:1.5,g:K(k=>car(k,'#4a8fd8','#e8f0f7'))},
 taxi:{n:'택시',lv:5,r:1.65,h:1.6,g:K(k=>car(k,'#ff9f2c','#ffb552',1))},
 cbus:{n:'시내버스',lv:6,r:2.9,h:2.8,g:K(k=>bus(k,'#3a7fd0'))},
 truck:{n:'트럭',lv:6,r:2.6,h:2.8,g:K(k=>{k.rb(1.5,1.7,1.9,.15,'#f0c040',1.8,1.3,0);k.box(.9,.7,1.94,glass,2,1.6,0);k.box(.06,.7,1.5,glass,2.55,1.6,0);k.box(3.5,2.1,2,'#f3efe6',-.8,1.65,0);k.box(3.52,.4,2.02,'#e8682c',-.8,1.5,0);k.box(5,.25,1.6,dark,0,.55,0);for(const x of[-1.7,-.6,1.8])for(const z of[-.85,.85])k.cyl(.43,.43,.3,'#1f1c22',x,.43,z,{rx:Math.PI/2,n:14});for(const z of[-.65,.65])k.box(.06,.2,.35,'#fff0c0',2.57,.9,z,{em:1.8})})},
 fount:{n:'분수대',lv:6,r:2.5,h:2.6,g:K(k=>{k.cyl(2.4,2.5,.55,'#cfc6ba',0,.28,0,{n:24});k.cyl(2.1,2.1,.06,'#2a86a8',0,.56,0,{n:24,em:.35});k.cyl(.25,.4,1.4,'#cfc6ba',0,1,0);k.cyl(1.05,.5,.28,'#cfc6ba',0,1.7,0,{n:18});k.cyl(.9,.9,.05,'#5cc8e8',0,1.85,0,{em:.5,n:16});k.cyl(.05,.2,.8,'#d8f6ff',0,2.2,0,{em:.6,n:8});for(let i=0;i<8;i++)k.rod([Math.cos(i*.785)*1,1.75,Math.sin(i*.785)*1],[Math.cos(i*.785)*1.4,.6,Math.sin(i*.785)*1.4],.045,'#c8f0ff')})},
 shop1:{n:'가게',lv:7,r:3.7,h:6,g:K(k=>shop(k,1,'#c76a4c','#ffe08a','#e0382f'))},
 shop2:{n:'가게',lv:7,r:3.7,h:6,g:K(k=>shop(k,2,'#e8c48c','#fff3d0','#d8803c'))},
 shop3:{n:'가게',lv:7,r:3.7,h:6,g:K(k=>shop(k,3,'#6f93a8','#c8f0ff','#3a6fb0'))},
 shop4:{n:'가게',lv:7,r:3.7,h:6,g:K(k=>shop(k,4,'#d892a4','#ffd0e4','#c84a86'))},
 tower:{n:'빌딩',lv:8,r:4.6,h:16,g:K(k=>tower(k,6.4,6,13.5,'#8a7f9c','#5d5470'))},
 tower2:{n:'빌딩',lv:8,r:4.6,h:20,g:K(k=>tower(k,6,6,17.5,'#b0725e','#7d4a40'))}
};
// 사람과 동물
function head(k,y,hair,hat){k.sph(.36,'#ffd2a8',0,y,0,{n:16,m:12});for(const e of[-1,1]){k.sph(.055,'#241a22',e*.13,y+.02,.33,{s:[1,1.35,.6],n:8,m:6});k.sph(.02,'#fff',e*.13+.02,y+.05,.375,{n:5,m:4,em:.6});k.sph(.065,'#ff9a90',e*.23,y-.09,.27,{s:[1,.65,.5],n:7,m:5})}k.sph(.04,'#b8433c',0,y-.13,.335,{s:[1.5,1,.5],n:7,m:5});
 k.add(new T.SphereGeometry(.4,16,8,0,6.3,0,1.45),hair,0,y+.03,-.05,{rx:-.28});if(hat){k.cyl(.62,.64,.05,hat,0,y+.2,0,{n:18});k.cyl(.27,.38,.28,hat,0,y+.34,0,{n:14});k.cyl(.385,.39,.07,'#8a3c2c',0,y+.25,0,{n:14})}}
export const PEOPLE=[
 {c:'#fff3e0',p:'#4d6fae',g:K(k=>{head(k,1.32,'#3a2a26','#ecc865');k.cyl(.2,.3,.62,'#fff3e0',0,.72,0);k.box(.12,.4,.05,'#e0503c',0,.8,.26)})},
 {c:'#b05fc0',p:'#e86a7a',g:K(k=>{head(k,1.32,'#d9d4de');k.sph(.17,'#d9d4de',0,1.62,-.25);k.cyl(.2,.36,.62,'#b05fc0',0,.74,0);k.cyl(.36,.42,.25,'#e86a7a',0,.42,0);k.sph(.05,'#ffd24a',0,.9,.24,{n:6})})},
 {c:'#ffcf4a',p:'#3f8a6a',g:K(k=>{head(k,1.26,'#4a2f22');for(const e of[-1,1])k.sph(.14,'#4a2f22',e*.36,1.45,-.05);k.cyl(.18,.3,.56,'#ffcf4a',0,.7,0);k.box(.36,.42,.2,'#e8564a',0,.76,-.28)})},
 {c:'#4aa0d8',p:'#3a3550',g:K(k=>{head(k,1.32,'#241d22');k.add(new T.SphereGeometry(.4,14,6,0,6.3,0,1.3),'#e8564a',0,1.36,0,{rx:-.1});k.box(.42,.05,.3,'#e8564a',0,1.44,.4);k.cyl(.2,.29,.62,'#4aa0d8',0,.72,0)})}];
export const LEG=K(k=>{k.cyl(.1,.09,.36,'#fff',0,-.17,0,{n:8});k.rb(.18,.12,.3,.05,'#6b4a3a',0,-.37,.05)}),ARM=K(k=>{k.cyl(.08,.065,.38,'#fff',0,-.18,0,{n:8});k.sph(.085,'#ffd2a8',0,-.4,0,{n:8,m:6})});
const beast=(c,c2,dog)=>K(k=>{k.sph(.25,c,0,.42,-.05,{s:[.85,.85,1.5],n:12});k.sph(.17,c2,0,.36,.1,{s:[.9,.9,1.2],n:10});k.sph(.24,c,0,.66,.36,{n:14,m:10});k.sph(.11,c2,0,.6,.55,{s:[1.1,.8,.8],n:8});k.sph(.035,'#5a2a30',0,.64,.645,{n:6,m:5});
 for(const e of[-1,1]){k.sph(.04,'#241a22',e*.1,.71,.565,{s:[1,1.3,.6],n:7,m:5});if(dog)k.sph(.1,c2,e*.21,.66,.33,{s:[.45,1.3,.8],n:8});else k.add(new T.ConeGeometry(.09,.17,4),c,e*.13,.9,.33)}k.rod([0,.5,-.38],[0,.85,-.62],.05,c);k.sph(.07,c2,0,.87,-.63,{n:7,m:5});for(let i=0;i<3;i++)k.box(.2,.04,.07,c2=='#fff3df'&&!dog?'#b8621e':c,0,.615,-.25+i*.15)});
export const BEAST=[beast('#f09a3e','#fff3df'),beast('#a4a0b0','#f4f0ff'),beast('#e8c48c','#fff3df',1),
 K(k=>{k.sph(.25,'#fff6e6',0,.42,0,{s:[.85,.9,1.15]});k.sph(.15,'#fff6e6',0,.72,.2);k.add(new T.ConeGeometry(.05,.13,5),'#ffb02c',0,.71,.38,{rx:1.57});for(let i=0;i<3;i++)k.sph(.05,'#e0382f',0,.88,.12+i*.07,{n:6,m:5});for(const e of[-1,1]){k.sph(.025,'#222',e*.1,.76,.31,{n:5,m:4});k.sph(.15,'#e8d4b0',e*.2,.44,-.03,{s:[.35,.8,1.3],n:8})}k.add(new T.ConeGeometry(.13,.3,5),'#e8d4b0',0,.58,-.3,{rx:-.9})})];
export const PAW=K(k=>k.cyl(.055,.06,.26,'#e8b878',0,-.12,0,{n:7}));
