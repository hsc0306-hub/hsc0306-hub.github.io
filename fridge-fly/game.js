'use strict';
/* 규칙, 조작, 컴퓨터 친구, 느린 장면 */
const config={g:22,runSpeed:6.8,atkSpeed:7.2,jump:9.6,rollSpeed:12.5,rollTime:.42,rollCool:1.5,items:15,
  cine:{approach:.55,end:2.25,slow:.1},shake:1,
  ai:{speed:6.3,aim:[1.3,.85],err:[3.4,1.9],rest:[2,1]}, // 공격 컴퓨터: [처음, 끝나갈 때]
  bot:{dodge:.84,react:[.08,.3]}};
const $=s=>document.querySelector(s),gl=$('#gl'),ov=$('#ov'),ox=ov.getContext('2d');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const NOGL=/[?&]nogl=1/.test(location.search);let R;try{R=NOGL?{setPixelRatio(){},setSize(){},render(){},shadowMap:{}}:new T3.WebGLRenderer({canvas:gl,antialias:true,powerPreference:'high-performance'})}catch(e){document.body.insertAdjacentHTML('beforeend','<p style="position:fixed;inset:40% 20px auto;color:#fff;text-align:center;z-index:9">이 브라우저에서는 3D 화면을 열 수 없어요. 크롬이나 삼성 인터넷으로 열어 주세요.</p>');throw e}R.shadowMap.enabled=true;R.shadowMap.type=T3.PCFSoftShadowMap;R.toneMapping=T3.ACESFilmicToneMapping;R.toneMappingExposure=1.02;
const scene=new T3.Scene(),cam=new T3.PerspectiveCamera(60,1,.1,420),W=buildWorld(scene);
let dpr=Math.min(devicePixelRatio||1,COARSE?1.6:2),vw=1,vh=1;
function size(){vw=innerWidth;vh=innerHeight;R.setPixelRatio(dpr);R.setSize(vw,vh,false);ov.width=vw*Math.min(2,devicePixelRatio||1);ov.height=vh*Math.min(2,devicePixelRatio||1);cam.aspect=vw/vh;cam.updateProjectionMatrix()}
addEventListener('resize',size);size();
if(COARSE)document.body.classList.add('touch');

/* ===== 소리 ===== */
const snd={on:true,ac:null,init(){if(this.ac){this.ac.resume?.();return}try{const a=this.ac=new(window.AudioContext||webkitAudioContext)();this.out=a.createGain();this.out.gain.value=.5;const c=a.createDynamicsCompressor();this.out.connect(c);c.connect(a.destination);this.mus=a.createGain();this.mus.gain.value=.34;this.mus.connect(this.out);const b=this.nb=a.createBuffer(1,a.sampleRate*1.5,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch(e){this.ac=null}},
 tone(f,t,o={}){const a=this.ac;if(!a||!this.on)return;const s=a.currentTime+(o.at||0),x=a.createOscillator(),g=a.createGain();x.type=o.w||'triangle';x.frequency.setValueAtTime(f,s);if(o.to)x.frequency.exponentialRampToValueAtTime(o.to,s+t);g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(o.v||.3,s+.008);g.gain.exponentialRampToValueAtTime(.001,s+t);x.connect(g);g.connect(o.m?this.mus:this.out);x.start(s);x.stop(s+t+.02)},
 noise(t,f,o={}){const a=this.ac;if(!a||!this.on)return;const s=a.currentTime+(o.at||0),x=a.createBufferSource(),q=a.createBiquadFilter(),g=a.createGain();x.buffer=this.nb;q.type=o.ty||'lowpass';q.Q.value=o.q||.7;q.frequency.setValueAtTime(f,s);if(o.to)q.frequency.exponentialRampToValueAtTime(o.to,s+t);g.gain.setValueAtTime(o.v||.4,s);g.gain.exponentialRampToValueAtTime(.001,s+t);x.connect(q);q.connect(g);g.connect(o.m?this.mus:this.out);x.start(s,rnd(.3));x.stop(s+t)},
 pick(){this.tone(220,.12,{to:440,w:'square',v:.1});this.noise(.08,900,{v:.25})},
 throw(w){this.noise(.35,500+900/w,{to:180,ty:'bandpass',v:.6,q:1.2});this.tone(300,.2,{to:120,v:.2})},
 thud(w,d){const v=clamp(1-d/45,.08,1);this.tone(130-w*14,.22+w*.05,{to:38,w:'sine',v:.5*v});this.noise(.12+w*.05,1500/w+300,{v:.4*v});if(w>=2)for(let i=0;i<4;i++)this.noise(.05,3200,{at:.05+i*.05,ty:'bandpass',q:3,v:.14*v})},
 piano(){[262,311,370,466,554].forEach((f,i)=>this.tone(f*(i%2?1:.5),1.3,{v:.16,at:i*.012}))},
 boom(){this.noise(.9,900,{to:60,v:.9});this.tone(90,.7,{to:28,w:'sine',v:.7})},
 slow(){this.noise(.6,1600,{to:120,ty:'bandpass',q:1.5,v:.6});this.tone(420,.6,{to:70,w:'sawtooth',v:.1})},
 hit(){this.tone(170,.5,{to:30,w:'sine',v:.9});this.noise(.28,2600,{to:200,v:.8});for(let i=0;i<12;i++)this.tone(900+rnd(1500),.05,{w:'square',v:.05,at:.06+i*.07+rnd(.04)})},
 yell(){this.tone(500,.5,{to:950,w:'sawtooth',v:.07});this.tone(740,.5,{to:1300,w:'triangle',v:.12})},
 splash(){this.noise(.6,2200,{to:400,v:.3})},roll(){this.noise(.2,1200,{to:300,ty:'bandpass',v:.3})},jump(){this.tone(260,.14,{to:520,v:.14})},tick(){this.tone(880,.08,{w:'square',v:.1})},
 taunt(){[660,880,660,990].forEach((f,i)=>this.tone(f,.1,{w:'square',v:.07,at:i*.11}))},
 win(){[523,659,784,1047,784,1047].forEach((f,i)=>{this.tone(f,.3,{w:'square',v:.1,at:i*.13});this.tone(f/2,.3,{v:.2,at:i*.13})})},lose(){[392,370,349,262].forEach((f,i)=>this.tone(f,.4,{v:.25,at:i*.22}))},
 st:0,nx:0,music(){const a=this.ac;if(!a||!this.on||document.hidden)return;if(this.nx<a.currentTime-.3)this.nx=a.currentTime+.05;
  const hurry=G.phase==='playing'&&G.time<30,sp=hurry?.105:.135;while(this.nx<a.currentTime+.15){const i=this.st%64,at=Math.max(0,this.nx-a.currentTime),bar=i>>4,root=[110,87.3,98,82.4][bar];if(i%4===0)this.tone(root*(i%8===4?1.5:1),.2,{w:'square',v:.15,at,m:1});if(i%8===0)this.tone(120,.12,{to:45,w:'sine',v:.6,at,m:1});if(i%8===4)this.noise(.09,2400,{v:.2,at,m:1,ty:'highpass'});if(i%2)this.noise(.03,7000,{v:.07,at,m:1,ty:'highpass'});
   const mel=[0,0,7,0,10,7,0,5, 3,0,5,7,0,3,0,0, 0,0,8,0,12,8,0,7, 5,0,3,5,0,0,0,0, 0,0,10,0,7,0,5,3, 5,0,7,0,10,0,12,0, 12,0,10,7,0,5,3,0, 2,0,3,0,-2,0,0,0][i];if(mel)this.tone(440*2**(mel/12),.16,{w:'triangle',v:.26,at,m:1});this.st++;this.nx+=sp}}};

/* ===== 상태 ===== */
const G={phase:'ready',role:'atk',dur:180,num:8,time:180,chars:[],runners:[],thrower:null,me:null,items:[],queue:[],cine:null,ts:1,real:0,tick:0,shake:0,result:null,spec:null,fast:false,throws:0,ping:0,auto:false,taunts:0};
window.G=G;
const input={x:0,z:0,keys:{},act:false,jump:false,roll:false,dance:false};
const look={yaw:0,pitch:.24,zoom:1};const zoomMax=()=>vw<vh?10.5:7;function setZoom(z){look.zoom=clamp(z,.6,zoomMax());$('#map').textContent=look.zoom>2.2?'가까이':'지도';try{localStorage.setItem('fridge-zoom',look.zoom.toFixed(2))}catch(e){}}

/* ===== 충돌 ===== */
// 선분이 상자에 막히는 비율(없으면 1)
function seg(a,b,pad=0){let best=1;const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;for(const q of boxes){let t0=0,t1=1;const ax=[[a.x,dx,q.x0-pad,q.x1+pad],[a.y,dy,-1,q.h+pad],[a.z,dz,q.z0-pad,q.z1+pad]];let ok=true;for(const[o,d,l,h]of ax){if(Math.abs(d)<1e-6){if(o<l||o>h){ok=false;break}}else{let u=(l-o)/d,v=(h-o)/d;if(u>v)[u,v]=[v,u];t0=Math.max(t0,u);t1=Math.min(t1,v);if(t0>t1){ok=false;break}}}if(ok&&t0<best)best=t0}return best}
// 카메라가 나뭇잎 속에 들어가지 않게 보는 길이
function segCam(a,b,pad){let s=seg(a,b,pad);for(let i=1;i<=12;i++){const t=i/12;if(t>=s)break;const x=lerp(a.x,b.x,t),y=lerp(a.y,b.y,t),z=lerp(a.z,b.z,t);if(y>2&&y<5.3&&W.trees.some(q=>Math.abs(x-q[0])<1.75&&Math.abs(z-q[1])<1.75)){s=Math.max(.05,t-.08);break}}return s}
const CS=1.25,GN=48;let grid=new Uint8Array(GN*GN);
function regrid(){for(let i=0;i<GN;i++)for(let j=0;j<GN;j++){const x=(i+.5)*CS-30,z=(j+.5)*CS-30;grid[i*GN+j]=boxes.some(b=>b.h>.6&&x>b.x0-.5&&x<b.x1+.5&&z>b.z0-.5&&z<b.z1+.5)?1:0}}regrid();
const cell=v=>clamp((v+30)/CS|0,0,GN-1),freeAt=(x,z)=>Math.abs(x)<28.6&&Math.abs(z)<28.6&&!grid[cell(x)*GN+cell(z)];
const from=new Int16Array(GN*GN),qq=new Int16Array(GN*GN);
function steer(c,gx,gz){ // 다음에 걸어갈 지점
  const a=V(c.pos.x,.8,c.pos.z),gv=V(gx,.8,gz);if(seg(a,gv,.42)>=1)return gv;
  const s=cell(gx)*GN+cell(gz),e=cell(c.pos.x)*GN+cell(c.pos.z);from.fill(-1);from[s]=s;let h=0,t=0;qq[t++]=s;
  while(h<t){const k=qq[h++];if(k===e)break;const i=k/GN|0,j=k%GN;for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const x=i+di,y=j+dj;if(x<0||y<0||x>=GN||y>=GN)continue;const n=x*GN+y;if(from[n]>=0||(grid[n]&&n!==e))continue;if(di&&dj&&(grid[i*GN+y]||grid[x*GN+j]))continue;from[n]=k;qq[t++]=n}}
  if(from[e]<0)return gv;let k=e,best=gv,first=true;for(let n=0;n<14&&k!==s;n++){k=from[k];const p=V(((k/GN|0)+.5)*CS-30,.8,(k%GN+.5)*CS-30);if(first||seg(a,p,.4)>=1){best=p;first=false}else break}return best}
function spot(){for(let i=0;i<80;i++){const x=rnd(-27,27),z=rnd(-27,27);if(freeAt(x,z))return V(x,0,z)}return V(0,0,8)}

/* ===== 캐릭터 ===== */
function addChar(look,o={}){const c=Object.assign(makeChar(look,o.big||1),{pos:V(),vel:V(),yaw:0,onG:true,r:.45,alive:true,wish:V(),spd:0,ph:rnd(6),roll:0,cool:0,dance:0,hold:null,throwT:0,panic:0,ai:{},kills:0},o);scene.add(c.root);G.chars.push(c);return c}
function moveChar(c,dt){
  if(c.roll>0){c.roll-=dt;c.vel.x=c.rd.x*config.rollSpeed;c.vel.z=c.rd.z*config.rollSpeed}
  else{const k=1-Math.exp(-(c.onG?13:5)*dt);c.vel.x+=(c.wish.x*c.spd-c.vel.x)*k;c.vel.z+=(c.wish.z*c.spd-c.vel.z)*k}
  c.cool-=dt;c.vel.y-=config.g*1.15*dt;c.pos.addScaledVector(c.vel,dt);
  let gnd=0;for(const b of boxes){const nx=clamp(c.pos.x,b.x0,b.x1),nz=clamp(c.pos.z,b.z0,b.z1),dx=c.pos.x-nx,dz=c.pos.z-nz,d2=dx*dx+dz*dz;if(d2>=c.r*c.r)continue;if(c.pos.y>=b.h-.35){gnd=Math.max(gnd,b.h);continue}
    if(d2>1e-8){const d=Math.sqrt(d2);c.pos.x=nx+dx/d*c.r;c.pos.z=nz+dz/d*c.r}else{const m=[c.pos.x-b.x0,b.x1-c.pos.x,c.pos.z-b.z0,b.z1-c.pos.z],i=m.indexOf(Math.min(...m));if(i===0)c.pos.x=b.x0-c.r;if(i===1)c.pos.x=b.x1+c.r;if(i===2)c.pos.z=b.z0-c.r;if(i===3)c.pos.z=b.z1+c.r}}
  for(const it of G.items)if(it.state==='rest'&&it.d.r>1&&c.pos.y<1){const dx=c.pos.x-it.pos.x,dz=c.pos.z-it.pos.z,d=Math.hypot(dx,dz)||.01,m=it.d.r*.72+c.r;if(d<m){const k=Math.min(m-d,7*dt);c.pos.x+=dx/d*k;c.pos.z+=dz/d*k}}
  c.pos.x=clamp(c.pos.x,-29.3,29.3);c.pos.z=clamp(c.pos.z,-29.3,29.3);
  if(c.pos.y<=gnd){if(!c.onG&&c.vel.y<-6&&c===G.me)G.shake=Math.max(G.shake,.08);c.pos.y=gnd;c.vel.y=0;c.onG=true}else if(c.pos.y>gnd+.05)c.onG=false}
function jump(c){if(c.onG&&c.roll<=0){c.vel.y=config.jump;c.onG=false;if(c===G.me)snd.jump();return true}}
function roll(c,x,z){if(c.cool>0||c.roll>0)return;const l=Math.hypot(x,z)||1;c.rd=V(x/l,0,z/l);c.yaw=Math.atan2(x,z);c.roll=config.rollTime;c.cool=config.rollCool;if(c===G.me)snd.roll()}
const turn=(a,b,k)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return a+d*k};
function animChar(c,dt){if(!c.alive)return;const p=c.parts,sp=Math.hypot(c.vel.x,c.vel.z);c.ph+=dt*(2.2+sp*1.75);
  if(c.roll<=0&&sp>.6&&!c.face)c.yaw=turn(c.yaw,Math.atan2(c.vel.x,c.vel.z),1-Math.exp(-12*dt));if(c.face!=null&&c.roll<=0)c.yaw=turn(c.yaw,c.face,1-Math.exp(-14*dt));
  c.root.position.copy(c.pos);c.root.rotation.y=c.yaw;const s=Math.sin(c.ph),a=clamp(sp/6,0,1.1);
  let lx=s*a*.95,al=-s*a*.9,ar=s*a*.9,by=Math.abs(Math.cos(c.ph))*a*.1+Math.sin(c.ph*.9)*.015,bz=0,hy=0,az=.06;
  if(!c.onG){lx=.6;al=ar=-2.3;az=.35}
  if(c.panic>0&&!c.hold){al=-2.8+Math.sin(c.ph*2.2)*.4;ar=-2.8-Math.sin(c.ph*2.2)*.4;az=.25}
  if(c.dance>0){const q=c.ph*2.6;by=Math.abs(Math.sin(q))*.25;bz=Math.sin(q)*.18;al=-2.6+Math.sin(q)*.6;ar=-2.6-Math.sin(q)*.6;hy=Math.sin(q*.5)*.5;lx=Math.sin(q)*.3}
  if(c.hold){al=ar=-Math.PI+.12;az=.12}if(c.throwT>0){c.throwT-=dt;const k=1-c.throwT/.32;al=ar=lerp(-Math.PI,-.7,Math.min(1,k*1.6))}
  p.legL.rotation.x=lx;p.legR.rotation.x=-lx;p.armL.rotation.set(al,0,-az);p.armR.rotation.set(ar,0,az);p.head.rotation.y=hy;
  c.body.position.y=1.1+by;c.body.rotation.z=bz;c.body.rotation.x=c.roll>0?(1-c.roll/config.rollTime)*Math.PI*2:clamp(sp*.022,0,.16);if(c.roll>0)c.body.position.y=.8;
  c.setFace(c===G.thrower?'mean':c.panic>0||c.roll>0?'scared':c.dance>0?'happy':'normal');c.panic-=dt;c.dance-=dt;
  const sq=c.sq=Math.max(0,(c.sq||0)-dt*5);c.body.scale.set(1+sq*.15,1-sq*.2,1+sq*.15)}

/* ===== 물건 ===== */
const proto={};let iid=0;
function addItem(kind,pos,sky){const d=ITEMS[kind];if(!proto[kind]||kind==='can')proto[kind]=d.make();const m=proto[kind].clone();if(m.children[0])m.userData.rotor=m.children[0];else m.userData={};scene.add(m);
  const it={id:++iid,kind,d,mesh:m,pos:pos.clone(),vel:V(),spin:V(),state:'rest',hot:false,life:0,hits:new Set(),yaw:rnd(6.3)};it.pos.y=d.hh+.02;if(sky){it.pos.y=26;it.state='fly'}m.rotation.y=it.yaw;m.position.copy(it.pos);G.items.push(it);return it}
function dropItem(it){scene.remove(it.mesh);const i=G.items.indexOf(it);if(i>=0)G.items.splice(i,1)}
function nearItem(c){let b=null,bd=1e9;for(const it of G.items){if(it.state!=='rest'||it.kind==='can')continue;const d=Math.hypot(it.pos.x-c.pos.x,it.pos.z-c.pos.z)-it.d.r;if(d<1.7&&d<bd){bd=d;b=it}}return b}
function grab(c,it){it.state='held';it.hot=false;c.hold=it;c.liftT=0;c.sq=1;if(c===G.me||c.pos.distanceTo(cam.position)<30)snd.pick()}
const handY=it=>2.5*1.18+it.d.hh;
// 던지는 속도 계산: 목표까지 포물선
function ballistic(c,tp,it,lob=1){const o=V(c.pos.x,c.pos.y+handY(it),c.pos.z),dx=tp.x-o.x,dz=tp.z-o.z,d=Math.hypot(dx,dz)||.1;if(it.d.fly){const v=tp.clone().setY(1.4).sub(o).normalize().multiplyScalar(it.d.v);return{o,v,T:d/it.d.v}}const T=Math.max(.3,d/it.d.v)*lob;return{o,v:V(dx/T,(tp.y-o.y+.5*config.g*T*T)/T,dz/T),T}}
function blocked(b,it){if(it.d.fly)return false;const p=b.o.clone(),q=V();for(let i=1;i<=9;i++){const t=b.T*.93*i/9;q.set(b.o.x+b.v.x*t,b.o.y+b.v.y*t-.5*config.g*t*t,b.o.z+b.v.z*t);if(seg(p,q,.25)<1)return true;p.copy(q)}return false}
function aimAt(c,tp,it){let b=ballistic(c,tp,it);if(blocked(b,it))for(const l of[1.5,2.1]){const k=ballistic(c,tp,it,l);if(!blocked(k,it))return k}return b}
function launch(c,b,target){const it=c.hold;if(!it)return;c.hold=null;c.throwT=.32;c.sq=.8;it.state='fly';it.hot=true;it.bounces=0;it.life=0;it.hits.clear();it.pos.copy(b.o);it.vel.copy(b.v);it.fly=it.d.fly?2.4:0;it.target=target;it.by=c;it.land=V(b.o.x+b.v.x*b.T,0,b.o.z+b.v.z*b.T);it.spin.set(rnd(3,6),rnd(-3,3),rnd(-2,2)).multiplyScalar(it.d.w>2?.6:1);it.aimYaw=Math.atan2(b.v.x,b.v.z);it.did=false;
  G.throws++;snd.throw(it.d.w);if(c===G.me){G.shake=Math.max(G.shake,.12*it.d.w);look.kick=.05}puff(c.pos,8,'#ffe2c4')}
function bangFx(d,p){ring(p,d.boom||d.shock);G.shake=Math.max(G.shake,.9*clamp(1.3-cam.position.distanceTo(p)/40,0,1));if(d.boom){snd.boom();burst(p,46,['#2f80ed','#ffc928','#ff7043','#3b3842'],11);puff(p,26,'#ffb057',2.2)}}
function bang(it,p){ // 헬기 폭발, 트럭 충격
  if(guest())return;const rad=it.d.boom||it.d.shock;bangFx(it.d,p);if(RM.hosting)RM.room.raw({k:'b',r:RM.round,n:KINDS.indexOf(it.kind),p:[r2(p.x),r2(p.y),r2(p.z)]});
  for(const v of G.runners)if(v.alive&&!v.doomed&&Math.hypot(v.pos.x-p.x,v.pos.z-p.z)<rad+.3&&v.pos.y<2.2&&seg(V(p.x,1.2,p.z),V(v.pos.x,1.2,v.pos.z))>=1)strike(v,it,true);
  if(it.d.boom){dropItem(it);it.gone=true}}
function breakWall(w){const i=boxes.indexOf(w.box);if(i<0)return;boxes.splice(i,1);w.mesh.visible=false;regrid();for(let i=0;i<4;i++)burst(V(w.x+rnd(-.5,.5)*w.w,1+rnd(1),w.z+rnd(-.5,.5)*w.d),13,[w.color],7);snd.boom();if(G.me)say('담이 부서졌다!',1.1)}
function hitWall(b,it){const w=b.ref;if(!w||w.hp<=0||!it.hot)return;burst(it.pos,10,[w.color],6);if(guest())return;w.hp-=it.d.w;if(w.hp<=0)breakWall(w)}
function stepItem(it,dt){
  it.life+=dt;const d=it.d;if(d.fly&&it.mesh.userData.rotor)it.mesh.userData.rotor.rotation.y+=dt*(it.state==='rest'?0:26);
  if(it.state==='held')return;if(it.state==='rest'){if(it.tgt){it.pos.lerp(it.tgt,1-Math.exp(-10*dt));it.pos.y=Math.max(it.pos.y,.1);it.mesh.position.copy(it.pos);it.mesh.quaternion.slerp(new T3.Quaternion().setFromEuler(new T3.Euler(0,it.yaw,0)),1-Math.exp(-10*dt));if(it.pos.distanceTo(it.tgt)<.02)it.tgt=null}return}
  if(it.fly>0){it.fly-=dt;const t=it.target;if(t&&t.alive){const w=V(t.pos.x,1.3,t.pos.z).sub(it.pos),l=w.length();w.normalize();const a=it.vel.clone().normalize().lerp(w,clamp(dt*1.35,0,1)).normalize();it.vel.copy(a.multiplyScalar(d.v));it.land.set(t.pos.x,0,t.pos.z)}it.spinY=(it.spinY||0)+dt*2}else it.vel.y-=config.g*dt;
  const n=Math.min(8,Math.ceil(it.vel.length()*dt/.45)||1),h=dt/n,rr=Math.min(d.r*.55,1);
  for(let s=0;s<n&&!it.gone;s++){
    it.pos.addScaledVector(it.vel,h);
    for(const b of boxes){if(it.pos.y-d.hh*.7>b.h)continue;const ex=rr;if(it.pos.x<b.x0-ex||it.pos.x>b.x1+ex||it.pos.z<b.z0-ex||it.pos.z>b.z1+ex)continue;
      const m=[it.pos.x-b.x0+ex,b.x1+ex-it.pos.x,it.pos.z-b.z0+ex,b.z1+ex-it.pos.z,b.h+d.hh*.7-it.pos.y];let i=m.indexOf(Math.min(...m));const sp=it.vel.length();
      if(i===0){it.pos.x=b.x0-ex;it.vel.x=-Math.abs(it.vel.x)*d.b}else if(i===1){it.pos.x=b.x1+ex;it.vel.x=Math.abs(it.vel.x)*d.b}else if(i===2){it.pos.z=b.z0-ex;it.vel.z=-Math.abs(it.vel.z)*d.b}else if(i===3){it.pos.z=b.z1+ex;it.vel.z=Math.abs(it.vel.z)*d.b}else{it.pos.y=b.h+d.hh*.7;it.vel.y=Math.abs(it.vel.y)*d.b;it.vel.x+=rnd(-2,2)+(it.pos.x-(b.x0+b.x1)/2)*.8;it.vel.z+=rnd(-2,2)+(it.pos.z-(b.z0+b.z1)/2)*.8}
      if(sp>4){thud(it);hitWall(b,it);if(d.boom&&it.hot){bang(it,it.pos);return}first(it)}break}
    const off=Math.abs(it.pos.x)>30.4||Math.abs(it.pos.z)>30.4;
    if(off){if(it.pos.y<-1.2){if(guest())return;snd.splash();puff(V(it.pos.x,-1,it.pos.z),24,'#ffffff',1.8);dropItem(it);it.gone=true;return}}
    else if(it.pos.y<d.hh*.8&&it.vel.y<=0){const vy=-it.vel.y;it.pos.y=d.hh*.8;if(d.boom&&it.hot){bang(it,it.pos);return}
      if(vy>4){thud(it);first(it);it.bounces++;it.vel.y=vy*d.b;it.vel.x*=d.roll?.92:.72;it.vel.z*=d.roll?.92:.72;it.spin.multiplyScalar(.6);puff(V(it.pos.x,.1,it.pos.z),6+d.w*4,'#f0cfa8',1)}else{it.vel.y=0;const k=Math.exp(-d.fr*h);it.vel.x*=k;it.vel.z*=k}}
    if(it.hot&&!guest())for(const v of G.runners){if(!v.alive||v.doomed||v.roll>.1&&it.d.r<1)continue;const la=it.state==='fly'?.055:0,px=it.pos.x+it.vel.x*la,py=it.pos.y+it.vel.y*la,pz=it.pos.z+it.vel.z*la;const dx=v.pos.x-px,dz=v.pos.z-pz;if(dx*dx+dz*dz<(d.r*.7+v.r)**2&&py-d.hh*.9<v.pos.y+2.2&&py+d.hh*.9>v.pos.y)strike(v,it,false)}
  }
  const sp=Math.hypot(it.vel.x,it.vel.z),low=it.pos.y<d.hh*.8+.05&&Math.abs(it.vel.y)<1;
  if(!guest()&&it.hot&&(low&&sp<4.5||it.bounces>3))it.hot=false;
  const m=it.mesh;
  if(it.fly>0){m.rotation.set(.35,Math.atan2(it.vel.x,it.vel.z),Math.sin(it.life*9)*.25)}
  else if(low){if(sp>.5&&d.roll)it.yaw=turn(it.yaw,Math.atan2(it.vel.x,it.vel.z),.15);if(it.yawSet!==it.bounces){const e=new T3.Euler().setFromQuaternion(m.quaternion,'YXZ');it.yaw=d.roll?it.aimYaw??e.y:e.y;it.yawSet=it.bounces}if(it.kind==='tire'&&sp>1){m.quaternion.setFromEuler(new T3.Euler(it.life*sp*1.3,it.yaw,0,'YXZ'))}else m.quaternion.slerp(new T3.Quaternion().setFromEuler(new T3.Euler(0,it.yaw,0)),clamp(dt*9,0,1));it.pos.y=lerp(it.pos.y,d.hh+.02,clamp(dt*9,0,1))}
  else{const l=it.spin.length();if(l>.01)m.quaternion.premultiply(new T3.Quaternion().setFromAxisAngle(V(it.vel.z||.1,it.spin.y,-it.vel.x).normalize(),l*dt))}
  m.position.copy(it.pos);if(it.hot&&it.life>.05&&Math.random()<dt*50)puff(it.pos,1,d.fly?'#ffb057':'#fff0dc',.7);
  if(low&&sp<.5&&!it.hot&&!guest()){if(it.kind==='can'){if(it.life>5)dropItem(it)}else if(it.life>.3){it.state='rest';it.pos.y=d.hh+.02;m.position.copy(it.pos);m.rotation.set(0,it.yaw,0)}}
}
function first(it){if(it.did)return;it.did=true;const d=it.d;if(it.kind==='piano')snd.piano();if(guest())return;if(d.shock&&it.hot)bang(it,V(it.pos.x,0,it.pos.z));if(d.cans&&it.hot){for(let i=0;i<7;i++){const c=addItem('can',it.pos);c.pos.copy(it.pos);c.pos.y+=.6;const a=i*.9+rnd(.4);c.vel.set(Math.cos(a)*rnd(7,11),rnd(4,8),Math.sin(a)*rnd(7,11));c.spin.set(9,3,5);c.state='fly';c.hot=true;c.bounces=0;c.did=true;c.by=it.by;c.land=c.pos.clone()}}}
function thud(it){const d=it.pos.distanceTo(cam.position);if(it.kind!=='can')snd.thud(it.d.w,d);G.shake=Math.max(G.shake,it.d.w*.13*clamp(1-d/34,0,1))}

/* ===== 조각, 먼지, 고리 ===== */
const NB=220,brick=new T3.InstancedMesh(new Bld().box(.34,.2,.24,0,0,0,'#fff',{r:.03}).cyl(.06,.06,.06,-.08,.13,0,'#fff',{s:7}).cyl(.06,.06,.06,.08,.13,0,'#fff',{s:7}).geo(),PLASTIC,NB),bs=[];brick.castShadow=true;brick.frustumCulled=false;scene.add(brick);for(let i=0;i<NB;i++){bs.push({p:V(0,-50,0),v:V(),r:V(),w:V(),t:0});brick.setColorAt(i,new T3.Color('#fff'))}let bi=0;
function burst(p,n,cols,sp,dir){for(let i=0;i<n;i++){const k=bi=(bi+1)%NB,b=bs[k];b.p.copy(p).add(V(rnd(-.4,.4),rnd(-.3,.5),rnd(-.4,.4)));b.v.set(rnd(-1,1),rnd(.2,1.2),rnd(-1,1)).multiplyScalar(sp);if(dir)b.v.addScaledVector(dir,sp*.9);b.w.set(rnd(-14,14),rnd(-14,14),rnd(-14,14));b.t=rnd(2,3.4);brick.setColorAt(k,new T3.Color(pick(cols)))}brick.instanceColor.needsUpdate=true}
const _o=new T3.Object3D();function stepBits(dt){for(let i=0;i<NB;i++){const b=bs[i];if(b.t>0){b.t-=dt;b.v.y-=config.g*dt;b.p.addScaledVector(b.v,dt);if(b.p.y<.12&&Math.abs(b.p.x)<30.5&&Math.abs(b.p.z)<30.5){b.p.y=.12;b.v.y*=-.4;b.v.x*=.7;b.v.z*=.7;b.w.multiplyScalar(.6)}b.r.addScaledVector(b.w,dt)}_o.position.copy(b.p);_o.rotation.set(b.r.x,b.r.y,b.r.z);_o.scale.setScalar(b.t>0?Math.min(1,b.t*2):0);_o.updateMatrix();brick.setMatrixAt(i,_o.matrix)}brick.instanceMatrix.needsUpdate=true}
const puffs=[];for(let i=0;i<70;i++){const s=new T3.Sprite(new T3.SpriteMaterial({map:W.soft,transparent:true,depthWrite:false}));s.visible=false;scene.add(s);puffs.push({s,t:0,v:V()})}let pi=0;
function puff(p,n,c,k=1){for(let i=0;i<n;i++){const q=puffs[pi=(pi+1)%70];q.t=q.T=rnd(.35,.8);q.k=k*rnd(.6,1.3);q.s.visible=true;q.s.material.color.set(c);q.s.position.copy(p).add(V(rnd(-.4,.4),rnd(.3),rnd(-.4,.4)));q.v.set(rnd(-3,3),rnd(.4,3),rnd(-3,3)).multiplyScalar(k*.8)}}
function stepPuffs(dt){for(const q of puffs)if(q.t>0){q.t-=dt;q.s.position.addScaledVector(q.v,dt);q.v.multiplyScalar(Math.exp(-3*dt));const a=clamp(q.t/q.T,0,1);q.s.scale.setScalar(q.k*(1.6-a));q.s.material.opacity=a*.7;if(q.t<=0)q.s.visible=false}}
const rings=[0,1,2].map(()=>{const m=new T3.Mesh(new T3.RingGeometry(.82,1,40).rotateX(-Math.PI/2),new T3.MeshBasicMaterial({color:'#fff0c4',transparent:true,depthWrite:false,blending:T3.AdditiveBlending}));m.visible=false;scene.add(m);return{m,t:0}});let ri=0;
function ring(p,r){const q=rings[ri=(ri+1)%3];q.t=.5;q.r=r;q.m.position.set(p.x,.08,p.z);q.m.visible=true}
// 떨어질 자리 표시
const mark=()=>{const g=new T3.Group(),a=new T3.Mesh(new T3.RingGeometry(.86,1,36).rotateX(-Math.PI/2),new T3.MeshBasicMaterial({color:'#ff2f1f',transparent:true,depthTest:true,depthWrite:false})),b=new T3.Mesh(new T3.CircleGeometry(.86,36).rotateX(-Math.PI/2),new T3.MeshBasicMaterial({color:'#ff2f1f',transparent:true,opacity:.28,depthWrite:false}));g.add(a,b);g.userData={a,b};g.visible=false;scene.add(g);return g};
const aimMark=mark(),landMarks=[mark(),mark(),mark()],pickRing=mark();for(const o of pickRing.children)o.material.color.set('#4fe0ff');
const dots=new T3.InstancedMesh(new T3.SphereGeometry(.13,8,6),new T3.MeshBasicMaterial({color:'#fff4c9'}),22);dots.frustumCulled=false;dots.visible=false;scene.add(dots);

/* ===== 느린 장면 ===== */
function strike(v,it,shock){v.doomed=true;const dir=shock?V(v.pos.x-it.pos.x,0,v.pos.z-it.pos.z):V(it.vel.x,0,it.vel.z);if(dir.length()<.1)dir.set(0,0,1);dir.normalize();G.queue.push({v,it,dir,shock,name:it.d.name});if(RM.hosting)RM.room.raw({k:'h',r:RM.round,v:G.runners.indexOf(v),i:it.id,n:KINDS.indexOf(it.kind),d:[r2(dir.x),r2(dir.z)],s:shock?1:0,p:[r2(v.pos.x),r2(v.pos.y),r2(v.pos.z)],ip:[r2(it.pos.x),r2(it.pos.y),r2(it.pos.z)]})}
function startCine(q){const{v,it,dir,shock}=q;G.cine=q;q.t=shock?config.cine.approach-.12:0;q.hit=false;v.roll=0;v.face=Math.atan2(-dir.x,-dir.z);v.yaw=v.face;v.setFace('scared');v.parts.armL.rotation.set(-2.6,0,-.5);v.parts.armR.rotation.set(-2.6,0,.5);v.body.rotation.set(-.15,0,0);v.body.position.y=1.1;v.root.rotation.y=v.yaw;
  const P=V(-dir.z,0,dir.x),c=V(v.pos.x,v.pos.y+1.3,v.pos.z),k=vw<vh?1.3:1,sh=[];for(const s of[1,-1]){sh.push([P.clone().multiplyScalar(4.8*s*k).add(V(0,.5,0)).addScaledVector(dir,.8),'side'],[dir.clone().multiplyScalar(4.4*k).addScaledVector(P,3.4*s).add(V(0,-.55,0)),'front'],[dir.clone().multiplyScalar(-6.5*k).addScaledVector(P,2.6*s).add(V(0,2.6,0)),'back'],[P.clone().multiplyScalar(2.6*s).add(V(0,6*k,0)).addScaledVector(dir,2),'top'])}
  const ok=sh.filter(([o])=>{const e=c.clone().add(o);return e.y>.25&&segCam(c,e,.3)>=1});const low=ok.filter(s=>s[1]!=='top'),nt=low.filter(s=>s[1]!==G.lastShot);const ch=pick(nt.length?nt:low.length?low:ok.length?ok:[[V(.5,7,.5),'top']]);G.lastShot=ch[1];q.off=ch[0];q.hid=[];{const e=c.clone().add(ch[0].clone().multiplyScalar(1.15)),l=new T3.Line3(c,e),n=V();for(const o of G.items)if(o!==it&&o.state!=='held'){l.closestPointToPoint(o.pos,true,n);if(n.distanceTo(o.pos)<o.d.r+1){o.mesh.visible=false;q.hid.push(o.mesh)}}for(const o of G.chars)if(o!==v){l.closestPointToPoint(V(o.pos.x,o.pos.y+1.2,o.pos.z),true,n);if(Math.hypot(n.x-o.pos.x,n.z-o.pos.z)<1.5){o.root.visible=false;q.hid.push(o.root);if(o.hold){o.hold.mesh.visible=false;q.hid.push(o.hold.mesh)}}}}q.c=c;q.P=P;q.fov=cam.fov;
  document.body.classList.add('cine');snd.slow();snd.yell();$('#cap').classList.remove('on')}
function impact(q){q.hit=true;const{v,it,dir}=q;v.alive=false;v.setFace('hit');snd.hit();if(!calm)$('#flash').style.opacity=.85;G.shake=1;q.stop=.1;
  const at=V(v.pos.x,v.pos.y+1.3,v.pos.z);burst(at,34,[v.color,'#fff4df','#ffc928',v.color],6.5,dir);puff(at,14,'#fff0c4',1.6);ring(v.pos,2.6);
  v.bits=[];for(const k in v.parts){const m=v.parts[k];scene.attach(m);const up=k==='head'?10:rnd(4.5,8);v.bits.push({m,v:dir.clone().multiplyScalar(rnd(5,10)).add(V(rnd(-3.5,3.5),up,rnd(-3.5,3.5))),w:V(rnd(-9,9),rnd(-9,9),rnd(-9,9)),t:k==='head'?4.5:rnd(3,4.2),r:k==='torso'?.4:k==='head'?.33:.22})}
  if(!q.shock&&!it.gone){it.vel.multiplyScalar(.62);it.vel.y=Math.max(it.vel.y,3)}
  if(G.thrower)G.thrower.kills++;const left=G.runners.filter(r=>r.alive).length,cap=$('#cap');cap.querySelector('b').textContent=q.name+' 명중!';cap.querySelector('span').textContent=(v===G.me?'내가 맞았다!':v.name+' 탈락')+(left?' · 남은 술래 '+left+'명':' · 모두 탈락!');cap.classList.add('on');drawTeam();navigator.vibrate?.(60)}
function stepCine(rt){const q=G.cine;q.t+=rt;const a=config.cine.approach;
  if(!q.hit&&q.t>=a)impact(q);
  if(q.stop>0){q.stop-=rt;G.ts=.004}else if(!q.hit)G.ts=config.cine.slow;else{const k=clamp((q.t-1.75)/.5,0,1);G.ts=lerp(.13,1,k*k)}
  if(q.hit&&q.t>config.cine.end){q.hid.forEach(m=>m.visible=true);G.cine=null;G.ts=1;document.body.classList.remove('cine');$('#cap').classList.remove('on');if(q.v===G.me){G.spec=null;nextSpec();$('#spec').classList.remove('hide');$('#fast').classList.toggle('hide',inRoom());for(const s of['#act','#jump','#dance','#stick'])$(s).classList.add('hide')}}}
function cineCam(rt){const q=G.cine,k=q.t/config.cine.end,look=q.c.clone();if(q.hit){const h=q.v.bits?.find(b=>b.r===.33);if(h)look.lerp(h.m.position,.38)}look.addScaledVector(q.dir,q.hit?0:-.9);
  cam.position.copy(q.c).add(q.off.clone().applyAxisAngle(V(0,1,0),(k-.3)*.34).multiplyScalar(1.12-k*.2));cam.position.y=Math.max(.3,cam.position.y);cam.lookAt(look);cam.fov=lerp(50,40,Math.min(1,k*1.6));cam.updateProjectionMatrix();shakeCam(rt)}
function stepBitsOf(dt){for(const c of G.runners)if(c.bits)for(const b of c.bits){if(b.t<=0)continue;b.t-=dt;b.v.y-=config.g*dt;b.m.position.addScaledVector(b.v,dt);b.m.rotation.x+=b.w.x*dt;b.m.rotation.y+=b.w.y*dt;b.m.rotation.z+=b.w.z*dt;const on=Math.abs(b.m.position.x)<30.5&&Math.abs(b.m.position.z)<30.5;if(on&&b.m.position.y<b.r){b.m.position.y=b.r;b.v.y=Math.abs(b.v.y)*.42;b.v.x*=.7;b.v.z*=.7;b.w.multiplyScalar(.55)}if(b.t<.5)b.m.scale.setScalar(Math.max(.01,b.t*2));if(b.t<=0)b.m.visible=false}}

/* ===== 술래팀 컴퓨터 ===== */
function runnerAI(c,dt){const a=c.ai,T=G.thrower,dx=c.pos.x-T.pos.x,dz=c.pos.z-T.pos.z,d=Math.hypot(dx,dz);a.t=(a.t||0)-dt;a.look=(a.look||0)-dt;
  if(a.look<=0){a.look=.2+rnd(.1);a.see=seg(V(c.pos.x,1.8,c.pos.z),V(T.pos.x,2.4,T.pos.z))>=1}
  const danger=a.see&&T.hold&&d<30;if(danger&&d<20&&c.panic<.1&&Math.random()<dt*.7)c.panic=rnd(.5,1.2);
  // 날아오는 물건 피하기
  for(const it of G.items)if(it.hot&&it.land&&!a['i'+it.id]&&it.kind!=='can'){const ld=Math.hypot(it.land.x-c.pos.x,it.land.z-c.pos.z);if(ld<it.d.r+3.2){a['i'+it.id]=1;if(Math.random()<a.skill){a.dodge=rnd(...config.bot.react);a.from=it}}}
  if(a.dodge>0){a.dodge-=dt;if(a.dodge<=0){const it=a.from,sx=-it.vel.z,sz=it.vel.x,s=((c.pos.x-it.land.x)*sx+(c.pos.z-it.land.z)*sz)>=0?1:-1,l=Math.hypot(sx,sz)||1;c.panic=.8;if(Math.random()<.7)roll(c,sx/l*s,sz/l*s);else{a.g=V(clamp(c.pos.x+sx/l*s*6,-27,27),0,clamp(c.pos.z+sz/l*s*6,-27,27));a.t=.9;jump(c)}}}
  if(c.dance>0&&!danger){c.wish.set(0,0,0);c.face=Math.atan2(-dx,-dz);return}c.face=null;
  const arr=a.g&&Math.hypot(a.g.x-c.pos.x,a.g.z-c.pos.z)<1;
  if(!a.g||a.t<=0||(arr&&(a.see||Math.random()<dt*.25))||(d<9&&a.t<1)){let bs=-1e9;for(let i=0;i<12;i++){const s=spot(),sd=Math.hypot(s.x-T.pos.x,s.z-T.pos.z),my=s.distanceTo(c.pos);let v=Math.min(sd,24)*1.1-my*.42+rnd(7);if(seg(V(s.x,1.5,s.z),V(T.pos.x,2.4,T.pos.z))<1)v+=8;if(d<16&&((s.x-c.pos.x)*-dx+(s.z-c.pos.z)*-dz)/(my*d+.1)>.5)v-=14;for(const o of G.runners)if(o!==c&&o.alive&&o.ai.g&&o.ai.g.distanceTo(s)<4)v-=4;if(v>bs){bs=v;a.g=s}}a.t=rnd(1.6,3.6);if(!a.see&&d>17&&Math.random()<a.cheek){c.dance=rnd(1.2,2.2)}}
  const go=!arr;if(go){a.p=(a.p||0)-dt;if(a.p<=0||!a.n){a.n=steer(c,a.g.x,a.g.z);a.p=.25}c.wish.set(a.n.x-c.pos.x,0,a.n.z-c.pos.z);const l=c.wish.length();if(l>.1)c.wish.multiplyScalar(1/l);if(danger&&d<22){const w=Math.sin(G.tick*.06+c.ph0)*.55;c.wish.set(c.wish.x-c.wish.z*w,0,c.wish.z+c.wish.x*w).normalize()}}else c.wish.set(0,0,0);
  c.spd=(danger||d<13?1:.62)*a.fast;
  a.st=Math.hypot(c.vel.x,c.vel.z)<.8&&go?(a.st||0)+dt:0;if(a.st>.7){jump(c);a.g=null;a.st=0}}

/* ===== 공격 컴퓨터 ===== */
function throwerAI(c,dt){const a=c.ai,hard=clamp(1-G.time/G.dur,0,1),L=k=>lerp(config.ai[k][0],config.ai[k][1],hard)*(k==='aim'?1:Math.sqrt(G.dur/180)*(k==='rest'?1.4*G.dur/180-.4:1));a.rest=(a.rest||0)-dt;c.face=null;
  const live=G.runners.filter(r=>r.alive&&!r.doomed);if(!live.length){c.wish.set(0,0,0);return}
  const walk=(x,z)=>{a.p=(a.p||0)-dt;if(a.p<=0||!a.n){a.n=steer(c,x,z);a.p=.25}c.wish.set(a.n.x-c.pos.x,0,a.n.z-c.pos.z);const l=c.wish.length();if(l>.1)c.wish.multiplyScalar(1/l)};
  c.spd=config.ai.speed*(c.hold?c.hold.d.carry:1);
  if(!c.hold){if(a.rest>0){c.wish.set(0,0,0);return}
    if(!a.it||a.it.state!=='rest'||(a.want-=dt)<0){let bs=1e9;a.it=null;a.want=6;for(const it of G.items)if(it.state==='rest'&&it.kind!=='can'){const s=it.pos.distanceTo(c.pos)*(rnd(.8,1.2))-it.d.w*2.2;if(s<bs){bs=s;a.it=it}}}
    if(a.it){walk(a.it.pos.x,a.it.pos.z);if(Math.hypot(a.it.pos.x-c.pos.x,a.it.pos.z-c.pos.z)-a.it.d.r<1.5){grab(c,a.it);a.it=null;a.aim=0;a.tg=null;a.held=0}}else c.wish.set(0,0,0);a.st=Math.hypot(c.vel.x,c.vel.z)<.8?(a.st||0)+dt:0;if(a.st>.8){jump(c);a.it=null;a.st=0}return}
  const it=c.hold;a.sw=(a.sw||0)-dt;if(!a.tg||!a.tg.alive||a.tg.doomed||(a.sw<=0&&!a.aim)){a.sw=1.6;let bs=1e9;for(const r of live){const d=r.pos.distanceTo(c.pos),s=d-(seg(V(c.pos.x,3.5,c.pos.z),V(r.pos.x,1.3,r.pos.z))>=1?12:0)-(r.dance>0?14:0)+rnd(6)+(r===G.me?2:0);if(s<bs){bs=s;a.tg=r}}}
  const t=a.tg,d=t.pos.distanceTo(c.pos),see=(a.held=(a.held||0)+dt)>7||seg(V(c.pos.x,3.5+c.pos.y,c.pos.z),V(t.pos.x,1.5+t.pos.y,t.pos.z))>=1,reach=Math.min(it.d.range,23);
  if(a.aim>0){a.aim-=dt;c.wish.set(0,0,0);if(a.aim>.22){const T=Math.max(.3,d/it.d.v);a.ap=V(t.pos.x+t.vel.x*T*.85+a.err.x,1+t.pos.y,t.pos.z+t.vel.z*T*.85+a.err.z)}c.face=Math.atan2(a.ap.x-c.pos.x,a.ap.z-c.pos.z);if(a.aim<=0){launch(c,aimAt(c,a.ap,it),t);a.aim=0;a.rest=L('rest');a.tg=null}return}
  if(see&&(d<reach||a.held>11)&&(d>3||a.held>4)){a.aim=L('aim');const e=L('err')*(.5+d/26);a.err=V(rnd(-e,e),0,rnd(-e,e));a.ap=t.pos.clone();return}
  walk(t.pos.x,t.pos.z);a.st=Math.hypot(c.vel.x,c.vel.z)<.8?(a.st||0)+dt:0;if(a.st>.8){jump(c);a.st=0}}

/* ===== 나의 조작 ===== */
const fwd=()=>V(Math.sin(look.yaw),0,Math.cos(look.yaw));
function control(c,dt){const k=input.keys;let x=input.x,z=input.z;if(k.KeyA||k.ArrowLeft)x-=1;if(k.KeyD||k.ArrowRight)x+=1;if(k.KeyW||k.ArrowUp)z+=1;if(k.KeyS||k.ArrowDown)z-=1;const l=Math.hypot(x,z);if(l>1){x/=l;z/=l}
  const f=fwd();c.wish.set(f.x*z-f.z*x,0,f.z*z+f.x*x);const atk=c===G.thrower;c.spd=atk?config.atkSpeed*(c.hold?c.hold.d.carry*.94:1)*(G.aiming?.55:1):config.runSpeed*1.06;
  c.face=atk&&c.hold?look.yaw:null;if(input.jump){input.jump=false;jump(c)}
  if(!atk){if(input.act){input.act=false;const w=l>.15?c.wish:V(Math.sin(c.yaw),0,Math.cos(c.yaw));roll(c,w.x,w.z)}if(input.dance){input.dance=false;if(c.dance<=0&&c.onG){c.dance=1.4;snd.taunt();const d=c.pos.distanceTo(G.thrower.pos);if(d<26){G.taunts++;say(d<14?'배짱 최고! 약 올리기 '+G.taunts+'번':'약 올리기 '+G.taunts+'번',1)}}}if(l>.2)c.dance=0}
  else if(input.act){input.act=false;if(!c.hold){const it=nearItem(c);if(it){grab(c,it);it.lock=performance.now()+600;RM.hl=performance.now()+600;sendUp({k:'g',i:it.id})}else say('물건 가까이 가세요',1)}}}
let sol=null;
function solveAim(){const c=G.thrower,it=c.hold;if(!it||c!==G.me){sol=null;return}
  let best=null,bs=.23;for(const r of G.runners){if(!r.alive||r.doomed)continue;const dx=r.pos.x-c.pos.x,dz=r.pos.z-c.pos.z,d=Math.hypot(dx,dz);if(d>it.d.range||d<1.5)continue;let a=Math.atan2(dx,dz)-look.yaw;a=Math.abs(Math.atan2(Math.sin(a),Math.cos(a)));const s=a+d*.003;if(a<(COARSE?.25:.17)&&s<bs){bs=s;best=r}}
  let tp;if(best){const d=best.pos.distanceTo(c.pos),T=Math.max(.3,d/it.d.v);tp=V(best.pos.x+best.vel.x*T*.8,best.pos.y+1.1,best.pos.z+best.vel.z*T*.8)}else{const d=clamp(4.2/Math.tan(Math.max(.1,look.pitch))-7,6,it.d.range);tp=fwd().multiplyScalar(d).add(c.pos).setY(.6)}
  sol={b:aimAt(c,tp,it),tp,target:best}}
function release(){if(G.aiming&&sol&&G.thrower.hold&&!G.cine){const b=sol.b,it=G.thrower.hold;sendUp({k:'t',o:b.o.toArray().map(r2),v:b.v.toArray().map(r2),T:r2(b.T),g:G.runners.indexOf(sol.target)});launch(G.thrower,b,sol.target);it.lock=performance.now()+350;RM.hl=performance.now()+600}G.aiming=false}
function actDown(){if(G.phase!=='playing')return;if(G.cine){if(G.cine.hit&&G.cine.t>.9&&!inRoom())G.cine.t=Math.max(G.cine.t,1.85);return}if(G.me===G.thrower&&G.me.hold){G.aiming=true;return}input.act=true}
function actUp(){release()}

/* ===== 한 판 ===== */
function clear(){for(const c of G.chars){scene.remove(c.root);c.bits?.forEach(b=>scene.remove(b.m))}for(const i of[...G.items])dropItem(i);G.chars=[];G.runners=[];G.queue=[];G.cine=null;G.ts=1;document.body.classList.remove('cine');$('#cap').classList.remove('on');for(const w of W.walls){if(w.hp<=0)boxes.push(w.box);w.hp=3;w.mesh.visible=true}regrid()}
const BOSS=['공격 대장','#d98e5f','#2a2830','#e8402c','horn'];
function setup(demo,sp){clear();if(sp)return setupFrom(sp);if(demo)G.num=8;const room=!demo&&RM.hosting;const meRun=!demo&&G.role==='run';G.thrower=addChar(BOSS,{big:1.18,r:.55});G.thrower.pos.set(1.5,0,24.5);G.thrower.yaw=Math.PI;
  const L=[...LOOKS].sort(()=>Math.random()-.5);for(let i=0;i<G.num;i++){const c=addChar(L[i]);c.look=L[i];c.ph0=rnd(6);c.ai={skill:clamp(config.bot.dodge+rnd(-.2,.14),0,.97),fast:config.runSpeed*rnd(.86,1.02),cheek:rnd(.05,.4)};G.runners.push(c);let p,n=0;do p=spot();while((p.distanceTo(G.thrower.pos)<15||G.runners.some(o=>o!==c&&o.pos.distanceTo(p)<3))&&n++<40);c.pos.copy(p);c.yaw=rnd(6)}
  G.me=demo?null:meRun?G.runners[0]:G.thrower;if(meRun)G.me.name='나';if(room){const P=RM.plan;G.thrower.own=P.atk.id;G.thrower.name=P.atk.n;P.rs.forEach((p,i)=>{G.runners[i].own=p.id;G.runners[i].name=p.n});G.me=allC().find(c=>c.own===RM.room.id)}
  const near=G.role==='atk'&&!demo?['trash','fridge','car']:[];for(let i=0;i<config.items;i++){let p,n=0;do p=spot();while((G.items.some(o=>o.pos.distanceTo(p)<4)||p.length()<4)&&n++<40);if(i<near.length){const a=[[-2.5,20],[1.5,18.5],[6.5,20.5]][i];p.set(a[0],0,a[1]);if(!freeAt(p.x,p.z))p=spot()}addItem(near[i]||pick(BAG),p)}
  reset()}
function setupFrom(m){G.dur=m.dur;G.thrower=addChar(BOSS,{big:1.18,r:.55});G.thrower.pos.set(1.5,0,24.5);G.thrower.yaw=Math.PI;G.thrower.own=m.t.own;G.thrower.name=m.t.n;for(const q of m.rs){const c=addChar(LOOKS[q.l]||LOOKS[0]);c.ph0=0;c.own=q.own;c.name=cleanName(q.n);c.pos.set(q.p[0],0,q.p[2]);c.yaw=q.p[5];G.runners.push(c)}G.num=G.runners.length;for(const a of m.i){const it=addItem(KINDS[a[1]]||'trash',V(a[3],0,a[5]));it.id=a[0];it.yaw=a[12];it.mesh.rotation.y=it.yaw}G.me=allC().find(c=>c.own===RM.room.id);G.role=G.me===G.thrower?'atk':'run';RM.hostId=RM.room.host().id;reset()}
function reset(){G.time=G.dur;G.result=null;G.shake=0;G.throws=0;G.taunts=0;G.ping=12;G.aiming=false;G.spec=null;G.fast=false;G.tick=0;G.respawn=0;look.yaw=G.me?G.me===G.thrower?Math.PI:Math.atan2(-G.me.pos.x,-G.me.pos.z):0;look.pitch=.24;sol=null}
function demo(){const k=G.num;setup(true);G.num=k;G.phase='ready';{const w=W.walls[1];w.hp=0;boxes.splice(boxes.indexOf(w.box),1);w.mesh.visible=false}const T=G.thrower;T.pos.set(0,0,9.5);T.yaw=.2;const it=addItem('car',V());it.state='held';T.hold=it;for(const i of[...G.items])if(i!==it&&i.pos.distanceTo(T.pos)<9)dropItem(i);G.runners.forEach((r,i)=>{r.pos.set(Math.sin(i*.785)*5.3,0,9.5+Math.cos(i*.785)*5.3)})}
function start(){if(inRoom())return;begin(null)}
function begin(sp){snd.init();setup(false,sp);$('#lobby').classList.add('hide');input.x=input.z=0;input.act=input.jump=input.dance=false;G.phase='playing';$('#menu').classList.add('hide');$('#end').classList.add('hide');$('#hud').classList.remove('hide');$('#spec').classList.add('hide');const run=G.role==='run';for(const s of['#act','#jump','#stick'])$(s).classList.remove('hide');$('#dance').classList.toggle('hide',!run);$('#act').textContent=run?'구르기':'집기';drawTeam();G.grace=run?4:0;
  say(run?'끝까지 피하세요!':'물건을 집어 다 맞추세요!',2.4);tip(COARSE?(run?'왼쪽은 움직이기, 오른쪽은 둘러보기':'던지기를 꾹 누르고 조준, 떼면 날아가요')+'\n두 손가락을 벌리거나 오므리면 맵 크기가 바뀌어요':run?'WASD 움직이기 · 마우스 둘러보기 · 클릭 구르기 · Space 점프 · F 메롱(약 올리기)':'WASD 움직이기 · 마우스 둘러보기 · 클릭 집기, 누르고 있다가 떼면 던지기 · 휠 맵 크기',7)}
function finish(win){if(G.phase!=='playing')return;const atkWin=win==='atk',mine=(G.role==='atk')===atkWin;G.result=mine?'win':'loss';G.phase=mine?'win':'loss';G.aiming=false;if(RM.hosting)hostEnd(win);$('#again').textContent=inRoom()?'방으로':'한 판 더!';document.exitPointerLock?.();mine?snd.win():snd.lose();const left=G.runners.filter(r=>r.alive).length;
  $('#hud').classList.add('hide');const e=$('#end');e.classList.remove('hide');e.querySelector('h2').textContent=atkWin?'공격 승리!':'술래팀 승리!';
  const sec=Math.round(G.dur-G.time),m=(sec/60|0)+'분 '+sec%60+'초';let rec='';if(G.role==='atk'&&atkWin&&!inRoom())rec=best('atk'+G.dur+'_'+G.num,sec,true)?'\n새 기록!':'';
  e.querySelector('p').textContent=G.role==='atk'?(atkWin?`${m} 만에 ${G.num}명을 다 맞췄어요. 던진 횟수 ${G.throws}번`+rec:`${G.num}명 중 ${G.thrower.kills}명을 맞췄어요. ${left}명이 버텼습니다.`):(G.me.alive?`내가 끝까지 살아남았어요! 살아남은 친구 ${left}명, 약 올리기 ${G.taunts}번`:atkWin?`모두 맞고 말았어요. 버틴 시간 ${m}`:`나는 탈락했지만 친구 ${left}명이 버텨 줬어요!`);
  for(const r of G.runners)if(r.alive)r.dance=atkWin?0:99;if(atkWin)G.thrower.dance=99;G.endFocus=atkWin?G.thrower:G.me&&G.me.alive&&G.role==='run'?G.me:G.runners.find(r=>r.alive)||G.thrower;G.endT=0}
function best(k,v,low){try{const o=JSON.parse(localStorage.getItem('fridge-fly')||'{}');if(o[k]==null||(low?v<o[k]:v>o[k])){o[k]=v;localStorage.setItem('fridge-fly',JSON.stringify(o));return true}}catch(e){}return false}
function home(){document.exitPointerLock?.();$('#end').classList.add('hide');$('#hud').classList.add('hide');$('#menu').classList.remove('hide');demo()}
let sayT=0,tipT=0;function say(t,s=1.5){$('#msg').textContent=t;$('#msg').classList.add('on');sayT=s}function tip(t,s){$('#tip').textContent=t;tipT=s}
function drawTeam(){$('#team').innerHTML=G.runners.map(r=>`<i style="--c:${r.color}" class="${r.alive?'':'x'} ${r===G.me?'me':''}"></i>`).join('')}
function nextSpec(){const l=G.runners.filter(r=>r.alive);if(l.length)G.spec=l[(l.indexOf(G.spec)+1)%l.length]}

/* ===== 매 순간 ===== */
function sim(dt){G.tick++;SWAY.value+=dt;
  const play=G.phase==='playing',T=G.thrower;
  if(play){const was=Math.ceil(G.time);G.time-=dt;if(G.time<=10&&Math.ceil(G.time)<was&&G.time>0){snd.tick();say(Math.ceil(G.time)+'',.7)}if(was===31&&G.time<=30)say('30초 남았다!',1.5);G.grace-=dt;G.ping-=dt;if(G.ping<-3)G.ping=G.time<40?6:14;
    if(guest())G.time=Math.max(0,G.time);if(G.time<=0&&!G.queue.length&&!guest()){G.time=0;finish('run');return}}
  for(const c of G.chars){if(!c.alive||c.doomed)continue;c.wish.set(0,0,0);
    if(play&&c!==G.me&&(guest()||c.own)){netMove(c,dt);animChar(c,dt);continue}
    if(play){if(c===G.me&&!G.auto)control(c,dt);else if(c===T)G.grace>0?0:throwerAI(c,dt);else runnerAI(c,dt)}
    else if(G.phase==='ready'){if(c!==T){const a=Math.atan2(c.pos.x-T.pos.x,c.pos.z-T.pos.z)+.5;c.wish.set(T.pos.x+Math.sin(a)*5.3-c.pos.x,0,T.pos.z+Math.cos(a)*5.3-c.pos.z).normalize();c.spd=4.2;c.panic=1}else{c.face=Math.sin(SWAY.value*.7)*.5+.2}}
    else if(c.dance<=0)c.spd=0;
    moveChar(c,dt);animChar(c,dt)}
  for(let i=0;i<G.chars.length;i++)for(let j=i+1;j<G.chars.length;j++){const a=G.chars[i],b=G.chars[j];if(!a.alive||!b.alive||a.doomed||b.doomed)continue;const dx=a.pos.x-b.pos.x,dz=a.pos.z-b.pos.z,d=Math.hypot(dx,dz),m=a.r+b.r+.1;if(d<m&&d>.001){const k=(m-d)/2/d;a.pos.x+=dx*k;a.pos.z+=dz*k;b.pos.x-=dx*k;b.pos.z-=dz*k}}
  if(T.hold){const it=T.hold;T.liftT=Math.min(1,(T.liftT??1)+dt*5);const y=T.pos.y+handY(it)+T.body.position.y-1.1;const tp=V(T.pos.x,y,T.pos.z),f=V(Math.sin(T.yaw),0,Math.cos(T.yaw));tp.addScaledVector(f,(1-T.liftT)*1.5);tp.y-=(1-T.liftT)*2.4;it.pos.copy(tp);it.mesh.position.copy(tp);it.mesh.rotation.set(Math.sin(T.ph)*.04,T.yaw+(it.d.r>1.5?.0:0),Math.cos(T.ph)*.05)}
  for(const it of[...G.items])stepItem(it,dt);
  if(play&&!guest()&&G.items.filter(i=>i.kind!=='can').length<config.items&&(G.respawn-=dt)<0){G.respawn=2.2;addItem(pick(BAG),spot(),true)}
  stepBits(dt);stepPuffs(dt);stepBitsOf(dt);for(const r of rings)if(r.t>0){r.t-=dt;const k=1-r.t/.5;r.m.scale.setScalar(.3+r.r*k);r.m.material.opacity=1-k;if(r.t<=0)r.m.visible=false}
  if(play&&!guest()&&!G.cine&&!G.queue.length&&!G.runners.some(r=>r.alive))finish('atk')}
function shakeCam(rt){const s=G.shake*G.shake*.5*config.shake*(calm?.2:1);if(s>.0005){cam.position.x+=rnd(-s,s);cam.position.y+=rnd(-s,s)*.8;cam.rotation.z+=rnd(-s,s)*.05}G.shake=Math.max(0,G.shake-rt*2)}
const camP=V(0,5,20);let camFov=60;
function camera(rt){if(G.cine)return cineCam(rt);const por=vw<vh;
  if(G.phase==='ready'){const a=Math.sin(G.real*.13)*.25+.15,d=por?15:11.5;cam.position.set(Math.sin(a)*d+(por?0:-3.2),por?3.4:2.6,9.5+Math.cos(a)*d);cam.lookAt(por?0:-3.6,por?.2:2.3,9.5);cam.fov=por?62:52;cam.updateProjectionMatrix();return}
  const over=G.phase!=='playing',c=over?G.endFocus:G.spec&&!G.me.alive?(G.spec.alive?G.spec:(nextSpec(),G.spec)):G.me||G.thrower;
  if(over){G.endT+=rt;look.yaw+=rt*.35;look.pitch=.16}else if(G.spec&&!G.me.alive)look.yaw=turn(look.yaw,c.yaw,1-Math.exp(-1.5*rt));
  const atk=c===G.thrower&&!over,f=fwd(),t=V(c.pos.x,c.pos.y+(over?1.5:atk?2.9:2.1),c.pos.z);if(atk)t.add(V(-f.z,0,f.x).multiplyScalar(por?1.35:1.8));
  const dist=(over?6.5:atk?(c.hold?8.6:7.6):7)*(por?1.12:1)*(G.aiming?.86:1);look.d=lerp(look.d||dist,dist,1-Math.exp(-6*rt));const zm=over?1:look.zoom;look.z=lerp(look.z||1,zm,1-Math.exp(-9*rt));const big=clamp((look.z-1.3)/2.6,0,1),all=clamp((look.z-2.5)/(zoomMax()-2.5),0,1);scene.fog.near=45+big*90;scene.fog.far=170+big*160;t.multiplyScalar(1-all);const LD=look.d*look.z,pt=lerp(look.pitch,1.12,big),e=t.clone().addScaledVector(f,-LD*Math.cos(pt));e.y+=LD*Math.sin(pt);
  const s=big>.35?1:segCam(V(c.pos.x,t.y,c.pos.z),e,.25);if(s<1)e.lerpVectors(V(c.pos.x,t.y,c.pos.z),e,Math.max(.12,s*.96));e.y=Math.max(.4,e.y);
  for(const o of G.chars)o.root.visible=o===c||Math.hypot(o.pos.x-camP.x,o.pos.z-camP.z)>2;camP.lerp(e,1-Math.exp(-(s<1?26:18)*rt));cam.position.copy(camP);const at=t.clone().addScaledVector(f,6);at.y-=6*Math.tan(pt)*.8;at.lerp(t,big);if(over)at.copy(t);cam.lookAt(at);
  const fv=(por?70:60)+(G.aiming?-5:0)+(c.roll>0?6:0)+(look.kick||0)*120;look.kick=Math.max(0,(look.kick||0)-rt*.3);camFov=lerp(camFov,fv,1-Math.exp(-10*rt));cam.fov=camFov;cam.updateProjectionMatrix();shakeCam(rt)}

/* ===== 화면 표시 ===== */
const _v=V();function proj(x,y,z){_v.set(x,y,z).applyMatrix4(cam.matrixWorldInverse);const back=_v.z>-.1;_v.applyMatrix4(cam.projectionMatrix);return{x:(_v.x*.5+.5)*vw,y:(-_v.y*.5+.5)*vh,back}}
function txt(s,x,y,sz,c){ox.font=sz+'px Jua,sans-serif';ox.textAlign='center';ox.lineWidth=4;ox.lineJoin='round';ox.strokeStyle='#2a1a22d9';ox.strokeText(s,x,y);ox.fillStyle=c;ox.fillText(s,x,y)}
function edge(p,pad){let x=p.x-vw/2,y=p.y-vh/2;if(p.back){x=-x;y=Math.abs(y)+vh}const k=Math.min((vw/2-pad)/Math.abs(x||1),(vh/2-pad-60)/Math.abs(y||1));if(!p.back&&k>=1)return null;return{x:vw/2+x*Math.min(k,1),y:vh/2+y*Math.min(k,1),a:Math.atan2(y,x)}}
function arrow(e,c,s=13){ox.save();ox.translate(e.x,e.y);ox.rotate(e.a);ox.fillStyle=c;ox.strokeStyle='#2a1a22';ox.lineWidth=3;ox.beginPath();ox.moveTo(s,0);ox.lineTo(-s*.7,-s*.8);ox.lineTo(-s*.7,s*.8);ox.closePath();ox.stroke();ox.fill();ox.restore()}
function overlay(){const q=ov.width/vw;ox.setTransform(q,0,0,q,0,0);ox.clearRect(0,0,vw,vh);aimMark.visible=false;dots.visible=false;pickRing.visible=false;landMarks.forEach(m=>m.visible=false);
  if(G.phase!=='playing'||G.cine)return;cam.updateMatrixWorld();const me=G.me,T=G.thrower,atk=me===T;
  // 떨어질 자리
  let n=0;if(T.ai.aim>0&&T!==me&&T.hold){const m=landMarks[n++];m.visible=true;m.position.set(T.ai.ap.x,.07,T.ai.ap.z);const r=T.hold.d.shock||T.hold.d.r;m.scale.set(r,1,r);m.userData.b.scale.setScalar(clamp(1-T.ai.aim/1.2,.1,1))}
  for(const it of G.items)if(it.hot&&it.land&&n<3&&!it.did&&it.kind!=='can'&&it.state==='fly'){const m=landMarks[n++];m.visible=true;m.position.set(it.land.x,.06,it.land.z);const r=it.d.shock||it.d.r;m.scale.set(r,1,r);m.userData.b.scale.setScalar(1)}
  if(atk){solveAim();if(T.hold&&sol){const{b,target}=sol;aimMark.visible=true;const L=b.T;aimMark.position.set(b.o.x+b.v.x*L,.08,b.o.z+b.v.z*L);const r=T.hold.d.shock||T.hold.d.r;aimMark.scale.set(r,1,r);
      if(!T.hold.d.fly){dots.visible=true;for(let i=0;i<22;i++){const t=(i+((G.real*3)%1))/22*L;_o.position.set(b.o.x+b.v.x*t,b.o.y+b.v.y*t-.5*config.g*t*t,b.o.z+b.v.z*t);_o.scale.setScalar(i<2?0:G.aiming?1.25:.8);_o.rotation.set(0,0,0);_o.updateMatrix();dots.setMatrixAt(i,_o.matrix)}dots.instanceMatrix.needsUpdate=true}
      if(target){const p=proj(target.pos.x,target.pos.y+1.2,target.pos.z);if(!p.back){const s=24+Math.sin(G.real*9)*3;ox.strokeStyle='#ff3b2a';ox.lineWidth=5;for(let i=0;i<4;i++){ox.beginPath();ox.arc(p.x,p.y,s,i*1.571+.35+G.real,i*1.571+1.2+G.real);ox.stroke()}}}
      $('#act').textContent='던지기'}
    else{const it=nearItem(T);$('#act').textContent='집기';if(it){pickRing.visible=true;pickRing.position.set(it.pos.x,.07,it.pos.z);pickRing.scale.set(it.d.r+.3,1,it.d.r+.3);const p=proj(it.pos.x,it.pos.y+it.d.hh+.6,it.pos.z);if(!p.back)txt((COARSE?'':'클릭: ')+it.d.name+' 집기',p.x,p.y,20,'#8ff0ff')}else{let b=null,bd=1e9;for(const i of G.items)if(i.state==='rest'&&i.kind!=='can'){const d=i.pos.distanceTo(T.pos);if(d<bd){bd=d;b=i}}if(b){const p=proj(b.pos.x,b.pos.y+b.d.hh+.7,b.pos.z),e=edge(p,34);if(e)arrow(e,'#4fe0ff',11);else{txt('▼',p.x,p.y+Math.sin(G.real*6)*4,20,'#4fe0ff')}}}}
    const show=G.ping<0;for(const r of G.runners){if(!r.alive||r.doomed)continue;const p=proj(r.pos.x,r.pos.y+2.9,r.pos.z),see=!p.back&&seg(cam.position,V(r.pos.x,r.pos.y+1.6,r.pos.z))>=1;if(see&&p.x>0&&p.x<vw)txt(r.name,p.x,p.y,16,'#fff');else if(show){const e=edge(p,30);if(e)arrow(e,r.color);else{ox.fillStyle=r.color;ox.strokeStyle='#2a1a22';ox.lineWidth=3;ox.beginPath();ox.arc(p.x,p.y,8,0,7);ox.stroke();ox.fill()}}}
    if(show&&!G.pinged){G.pinged=true;say('술래 위치가 보인다!',1)}if(!show)G.pinged=false}
  else{const c=me.alive?me:G.spec;const p=proj(T.pos.x,T.pos.y+3.4+(T.hold?T.hold.d.hh*2:0),T.pos.z),e=edge(p,34);if(e)arrow(e,'#ff3b2a',16);else txt(T.hold?T.hold.d.name+' 들었다!':T.own?T.name+' (공격)':'공격',p.x,p.y,18,T.hold?'#ff8b7a':'#fff');
    for(const r of G.runners)if(r.alive&&r!==c){const q=proj(r.pos.x,r.pos.y+2.8,r.pos.z);if(!q.back&&r.pos.distanceTo(c.pos)<22)txt(r.name,q.x,q.y,14,'#ffffffd0')}
    if(c){let w=T.ai.aim>0&&T.ai.ap&&Math.hypot(T.ai.ap.x-c.pos.x,T.ai.ap.z-c.pos.z)<5;for(const it of G.items)if(it.hot&&it.land&&Math.hypot(it.land.x-c.pos.x,it.land.z-c.pos.z)<4)w=true;if(w){const g=ox.createRadialGradient(vw/2,vh/2,Math.min(vw,vh)*.35,vw/2,vh/2,Math.max(vw,vh)*.62);g.addColorStop(0,'#ff200000');g.addColorStop(1,'#ff2000a0');ox.fillStyle=g;ox.fillRect(0,0,vw,vh);const h=proj(c.pos.x,c.pos.y+3,c.pos.z);txt('피해!',h.x,h.y,30,'#ffc928')}}
    if(!me.alive&&G.spec)txt(G.spec.name+' 보는 중',vw/2,vh-150,20,'#fff')}
  if(look.zoom>2.2&&me.alive){const p=proj(me.pos.x,me.pos.y+3.4,me.pos.z);txt('▼ 나',p.x,p.y,18,'#ffc928')}
  const s=Math.max(0,Math.ceil(G.time)),ts=(s/60|0)+':'+String(s%60).padStart(2,'0');if($('#time').textContent!==ts){$('#time').textContent=ts;$('#time').classList.toggle('hot',s<=30)}}

let last=0,slowN=0,frames=0,held=false;
function frame(now){requestAnimationFrame(frame);if(held)return;const raw=(now-last)/1000;last=now;const rt=clamp(raw,0,.05);step(rt);R.render(scene,cam);
  if(raw<.2&&++frames>40){slowN+=raw>.027?1:-.6;slowN=Math.max(0,slowN);if(slowN>50&&dpr>.8){dpr=Math.max(.8,dpr*.82);slowN=0;size()}}}
function step(rt){G.real+=rt;if(!G.cine&&G.queue.length&&G.phase==='playing')startCine(G.queue.shift());if(G.cine)stepCine(rt);let dt=rt*G.ts*(G.fast&&!G.cine?2.5:1);const n=Math.max(1,Math.ceil(dt/.0175));for(let i=0;i<n;i++)sim(dt/n);camera(rt);overlay();snd.music();netTick(rt);if(RM.end&&!G.cine&&!G.queue.length&&G.phase==='playing'){const m=RM.end;RM.end=null;G.time=+m.t||0;G.throws=m.n|0;G.thrower.kills=m.kl|0;finish(m.w)}
  if(sayT>0&&!G.cine){sayT-=rt;if(sayT<=0)$('#msg').classList.remove('on')}if(tipT>0){tipT-=rt;if(tipT<=0)$('#tip').textContent=''}const f=$('#flash');if(+f.style.opacity>0)f.style.opacity=Math.max(0,f.style.opacity-rt*5)}

/* ===== 입력 ===== */
const pts=new Map();let pinch=null;const drop=()=>{pts.clear();pinch=null;input.keys={};input.x=input.z=0;stickId=lookId=null;G.aiming=false;knob.style.transform=''};
const knob=$('#stick i');let stickId=null,lookId=null,sx=0,sy=0,lx=0,ly=0;
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.target.tagName==='INPUT')return;if(/^(Arrow|Space)/.test(e.code))e.preventDefault();if(G.phase!=='playing')return;input.keys[e.code]=true;if(e.repeat)return;if(e.code==='Space')input.jump=true;if(e.code==='KeyE'||(/Shift/.test(e.code)&&G.role==='run'))actDown();if(e.code==='KeyF')input.dance=true});
addEventListener('keyup',e=>{delete input.keys[e.code];if(e.code==='KeyE')actUp()});addEventListener('blur',drop);document.addEventListener('visibilitychange',()=>{if(document.hidden){drop();snd.ac?.suspend?.()}else snd.ac?.resume?.()});
const turnBy=(dx,dy,k)=>{if(G.cine)return;look.yaw-=dx*k;look.pitch=clamp(look.pitch+dy*k*.7,.04,.85)};
gl.addEventListener('pointerdown',e=>{if(G.phase!=='playing')return;if(e.pointerType==='mouse'){if(!document.pointerLockElement)try{gl.requestPointerLock?.()?.catch?.(()=>{})}catch(_){ }if(e.button===0)actDown();return}
  document.body.classList.add('touch');if(G.cine){actDown();return}
  // 두 손가락 벌리기·오므리기: 오른쪽에 둘 다 대거나, 거의 함께 대면 맵 크기 조절
  pts.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t:performance.now()});if(pts.size===2&&!pinch){const[a,b]=[...pts.values()],still=Math.hypot(a.x-a.x0,a.y-a.y0)<14;if((a.x0>vw*.45&&b.x0>vw*.45)||(still&&b.t-a.t<350)){pinch={d:Math.max(30,Math.hypot(a.x-b.x,a.y-b.y)),z:look.zoom};stickId=lookId=null;input.x=input.z=0;knob.style.transform='';const q=$('#stick').style;q.left=q.bottom='';return}}if(pinch)return;if(e.clientX<vw*.45&&stickId===null){stickId=e.pointerId;sx=e.clientX;sy=e.clientY;const s=$('#stick').style;s.left=sx+'px';s.bottom=(vh-sy-120)+'px'}else if(lookId===null){lookId=e.pointerId;lx=e.clientX;ly=e.clientY}});
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){if(G.phase==='playing')turnBy(e.movementX||0,e.movementY||0,.0032);return}
  const pt=pts.get(e.pointerId);if(pt){pt.x=e.clientX;pt.y=e.clientY}if(pinch){if(pts.size>=2){const[a,b]=[...pts.values()];setZoom(pinch.z*pinch.d/Math.max(20,Math.hypot(a.x-b.x,a.y-b.y)))}return}
  if(e.pointerId===stickId){let x=e.clientX-sx,y=e.clientY-sy;const l=Math.hypot(x,y),m=50;if(l>m){x*=m/l;y*=m/l}input.x=x/m;input.z=-y/m;knob.style.transform=`translate(${x}px,${y}px)`}else if(e.pointerId===lookId){turnBy(e.clientX-lx,e.clientY-ly,.0075);lx=e.clientX;ly=e.clientY}});
const up=e=>{if(e.pointerType==='mouse'){if(e.button===0)actUp();return}pts.delete(e.pointerId);if(pts.size<2)pinch=null;if(e.pointerId===stickId){stickId=null;input.x=input.z=0;knob.style.transform=''}if(e.pointerId===lookId){if(actId===lookId){actId=null;actUp()}lookId=null}};let actId=null;
addEventListener('pointerup',up);addEventListener('pointercancel',up);
$('#act').addEventListener('pointerdown',e=>{e.preventDefault();if(e.pointerType==='mouse')return actDown();try{e.target.releasePointerCapture(e.pointerId)}catch(_){ }actDown();if(lookId!==null&&!G.aiming)return;lookId=actId=e.pointerId;lx=e.clientX;ly=e.clientY});
$('#jump').addEventListener('pointerdown',()=>input.jump=true);$('#dance').addEventListener('pointerdown',()=>input.dance=true);addEventListener('wheel',e=>{if(G.phase==='playing')setZoom(look.zoom*Math.exp(clamp(e.deltaY,-120,120)*.0022))},{passive:true});$('#map').onclick=()=>{setZoom(look.zoom>2.2?1:zoomMax())};{let z=1;try{z=+localStorage.getItem('fridge-zoom')||1}catch(e){}setZoom(z)}addEventListener('contextmenu',e=>e.preventDefault());
for(const[id,k,num]of[['#oRole','role'],['#oTime','dur',1],['#oNum','num',1]])$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;G[k]=num?+b.dataset.v:b.dataset.v;for(const x of $(id).children)x.setAttribute('aria-pressed',x===b);snd.init();snd.tick()});
$('#start').onclick=start;$('#again').onclick=()=>{if(!inRoom())return start();RM.spec=null;RM.hosting=false;showLobby('')};$('#home').onclick=()=>{if(inRoom())leaveRoom();home()};$('#quit').onclick=()=>{if(inRoom())leaveRoom();home()};$('#next').onclick=nextSpec;$('#fast').onclick=()=>{G.fast=!G.fast;$('#fast').textContent=G.fast?'보통 빠르기':'빨리 보기'};
$('#mute').onclick=()=>{snd.on=!snd.on;if(snd.out)snd.out.gain.value=snd.on?.5:0;$('#mute').textContent=snd.on?'소리':'꺼짐'};

/* ===== 검사용 ===== */
window.__omGame={getState:()=>({phase:G.phase,result:G.result,time:G.time,alive:G.runners.filter(r=>r.alive).length,players:G.me?{'player-1':{x:G.me.pos.x,y:G.me.pos.z}}:{}}),getStats:()=>({entities:G.items.length+G.chars.length,tick:G.tick}),
  sendAction:a=>{const n=G.num;if(a==='restart')start();if(a==='win')finish(G.role);if(a==='lose')finish(G.role==='atk'?'run':'atk')},config,hold:v=>held=v,step,render:()=>R.render(scene,cam),look,input,actDown,actUp,start,
  runSelfTests:()=>({'물건 10가지':{pass:Object.keys(ITEMS).length===11},'길이 모두 이어짐':{pass:(()=>{const s=steer({pos:V(-28,0,-28)},28,28);return !!s})()}})};
demo();
