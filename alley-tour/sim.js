// 싸움 규칙. 화면과 상관없이 혼자 돌아가서 따로 검사할 수 있다
import {HEROES,FOES,BOSSES,BARK,stageDef,LANDS} from './data.js';
export const CFG={zMin:-1.1,zMax:2.3,g:22,jump:8.4,hitstop:.06,inv:1.1,skillCd:5,foeHpStage:.07,foeDmgStage:.045,mateDmg:.3,mateHurt:.5,foeHp:1.5,bossHp:1.7,reviveT:1.6,lives:3,tokens:2};
// 악당 기술: 준비, 움직임, 쉬는 시간
export const MV={punch:{w:.55,a:.22,r:.55},peb:{w:.6,a:.15,r:.9},charge:{w:.7,a:1.0,r:.9},lunge:{w:.65,a:.35,r:.8},band:{w:.6,a:.15,r:.9},mus:{w:.6,a:.15,r:.9},snow:{w:.6,a:.15,r:.9},fuse:{w:1.15,a:.1,r:0},pop:{w:.35,a:1.5,r:.8},
 slam:{w:.5,a:1.0,r:1.1},fan:{w:.7,a:.2,r:1},sum:{w:.8,a:.2,r:.8},spin:{w:.7,a:2.2,r:1.3},beam:{w:1.05,a:.55,r:1.1},rain:{w:.8,a:.3,r:1.3},rocket:{w:.7,a:.2,r:1}};
const cl=(v,a,b)=>v<a?a:v>b?b:v,sg=v=>v<0?-1:1;
export class Sim{
 constructor({ci,n,heroes,pieces=0,seed=1}){this.d=stageDef(ci,n);this.ci=ci;this.n=n;this.pieces=pieces;this.rs=seed*7919+1;this.t=0;this.ev=[];this.evN=0;this.id=10;this.ents=[];this.items=[];this.wave=-1;this.lock=null;this.lives=CFG.lives;this.st='play';this.endT=0;this.combo=0;this.comboT=0;this.best=0;this.sayT=0;this.gust=0;this.haz=null;this.hazT=9;this.bossId=0;this.kills=0;this.hurtN=0;this.reinf=null;
  const mult=1+pieces*.06;this.H=heroes.map((h,i)=>{const d=HEROES[h.k];return{id:i+1,hero:1,k:h.k,human:!!h.human,peer:h.peer||'',x:-1.2-i*.9+2.4,y:0,z:[.6,1.5,-.2,1.9][i],vx:0,vy:0,vz:0,f:1,st:'free',t:0,hp:Math.round(d.hp*mult),mhp:Math.round(d.hp*mult),sp:0,cd:0,inv:0,hs:0,cb:0,cbT:0,spdT:0,powT:0,sh:0,slow:0,rev:0,score:0,r:.42,mv:'',mult,ai:{t:0,a:0},last:{a:0,j:0,s:0,u:0},buf:{a:0,j:0,s:0,u:0}}});
  // 상자 놓기
  const boxes=ci===0?2:1;this.d.waves.forEach((w,i)=>{for(let b=0;b<boxes;b++)this.crate(w.x-5.2+this.rr(-1,1)+b*2.4,this.rr(-.8,2))});
  const hu=this.H.filter(h=>h.human).length;this.pw=hu+(this.H.length-hu)*.3;this.hp=(1+(n-1)*CFG.foeHpStage+pieces*.1);this.dm=(1+(n-1)*CFG.foeDmgStage+pieces*.05)*Math.min(1,.38+.28*this.pw);this.say(this.H[(n+ci)%this.H.length],this.d.line,3.4)}
 R(){this.rs=(this.rs*16807)%2147483647;return(this.rs&0xffffff)/0x1000000}
 rr(a,b){return a+(b-a)*this.R()} pick(a){return a[Math.floor(this.R()*a.length)]}
 e(...a){this.evN++;this.ev.push([this.evN,...a]);if(this.ev.length>40)this.ev.shift()}
 say(o,t,d=1.7,force=1){if(!t||(!force&&this.sayT>0))return;this.sayT=.9;this.e('say',o.id,t,d)}
 bark(h,k,p=1){if(this.R()<p)this.say(h,this.pick(BARK[h.k][k]),1.5,k==='ult'||k==='skill'||k==='help'||k==='low'?1:0)}
 get foes(){return this.ents.filter(e=>e.foe&&e.st!=='dead')}
 crate(x,z){this.ents.push({id:++this.id,k:'crate',crate:1,x,y:0,z,vx:0,vy:0,vz:0,f:1,st:'free',t:0,hp:1,mhp:1,r:.45,hs:0,inv:0})}
 spawn(k,x,z,boss){const b=boss?BOSSES[k]:null,d=b||FOES[k],hp=Math.round(d.hp*this.hp*(boss?CFG.bossHp*(.26+.33*this.pw):CFG.foeHp*(.45+.29*this.pw)));const o={id:++this.id,foe:1,k:b?b.k:k,key:k,boss:b?1:0,x,y:b?7:0,z,vx:0,vy:0,vz:0,f:-1,st:'spawn',t:0,hp,mhp:hp,r:d.r,hs:0,inv:0,mv:'',cd:this.rr(.4,1.6),tg:0,wob:this.rr(0,6),poise:0,ph:1,mi:0,s:b?b.s:1,hitSet:[]};this.ents.push(o);if(b){this.bossId=o.id;this.e('boss',o.id)}else if(this.R()<.3)this.say(o,this.pick(d.say),1.6,0);return o}
 item(k,x,z){this.items.push({id:++this.id,k,x,y:.3,z,vy:4.5,t:0})}
 proj(k,x,y,z,vx,vy,vz,o){const p={id:++this.id,pr:1,k,x,y,z,vx,vy,vz,t:0,f:sg(vx),life:2,dmg:8,r:.5,team:0,own:0,hit:[],...o};this.ents.push(p);return p}
 dmgFoe(h,o,d,kx,knock,o2={}){if(o.inv>0||o.st==='dead'||o.st==='spawn'||o.y<-.3)return false;
  if(o.crate){o.st='dead';o.t=0;this.e('crate',o.x,o.z);const r=this.R();this.item(r<.36?'food':r<.56?'candy':r<.68?'coin':r<.78?'shoe':r<.88?'fist':r<.97?'shield':'heart',o.x,o.z);return true}
  const F=FOES[o.key];if(F?.guard&&!knock&&!o2.pierce&&o.st!=='hurt'&&o.st!=='rec'&&sg(h.x-o.x)===o.f){this.e('guard',o.x,o.y+.9,o.z);o.hs=.05;return false}
  d*=(h.powT>0?2:1)*(h.mult||1)*(h.human===false?CFG.mateDmg:1);if(o.boss&&o.st==='stun')d*=1.35;d=Math.max(1,Math.round(d));o.hp-=d;o.hs=CFG.hitstop;o.fl=.12;h.sp=Math.min(100,(h.sp||0)+(o2.ult?0:h.human===false?3:4.5));h.score+=d;
  this.combo++;this.comboT=2;this.best=Math.max(this.best,this.combo);this.e('hit',o.x,o.y+.8*o.s,o.z,d,knock?1:0);
  const dir=kx?sg(kx):sg(o.x-h.x);
  if(o.hp<=0){this.kill(o,dir,h);return true}
  if(o.boss){o.poise+=d;if(o.ph===1&&o.hp<o.mhp/2){o.ph=2;this.say(o,BOSSES[o.key].hurt,2.4);this.e('rage',o.x,o.z);this.stun(o,1.6)}else if(o.poise>o.mhp*.17&&(o.st==='rec'||o.st==='walk')){o.poise=0;this.stun(o,1.5)}return true}
  if(knock){o.st='down';o.t=0;o.y=Math.max(o.y,.05);o.vy=5+Math.abs(kx||0)*.15;o.vx=dir*(4.2+Math.abs(kx||0)*.5)}else if(!(o.st==='act'&&o.mv==='charge')){o.st='hurt';o.t=0;o.vx=dir*1.4}
  return true}
 stun(o,t){o.st='stun';o.t=0;o.stT=t;o.y=0;o.vx=o.vz=o.vy=0;this.e('stun',o.x,o.z)}
 kill(o,dir,h){o.hp=0;o.st='dead';o.t=0;o.vx=dir*(o.boss?1.5:5.5);o.vy=o.boss?5:7;o.y=Math.max(o.y,.05);this.kills++;if(h)h.score+=o.boss?3000:FOES[o.key].pt;this.e('kill',o.x,o.y+.6,o.z,o.boss);
  if(o.boss){for(const f of this.foes)if(f!==o){f.hp=0;f.st='dead';f.t=0;f.vx=sg(f.x-o.x)*5;f.vy=6;this.e('kill',f.x,.6,f.z,0)}this.reinf=null}
  else if(this.R()<.24){const r=this.R();this.item(r<.3?'food':r<.55?'candy':r<.88?'coin':this.pick(['shoe','fist','shield']),o.x,o.z)}}
 dmgHero(h,d,kx,knock,o2={}){if(h.inv>0||h.st==='ko'||h.st==='ult'||h.st==='skill'&&h.k==='deokgu'||this.st!=='play')return false;if(h.sh>0){h.sh--;h.inv=.5;this.e('guard',h.x,h.y+.9,h.z);return true}
  d=Math.max(1,Math.round(d*this.dm*(h.human?1:CFG.mateHurt)));h.hp-=d;h.hs=CFG.hitstop;h.fl=.12;h.sp=Math.min(100,h.sp+4);if(h.human)this.hurtN++;this.e('ouch',h.x,h.y+.9,h.z,d,h.id);const dir=kx?sg(kx):-h.f;
  if(h.hp<=0){h.hp=0;h.st='ko';h.t=0;h.rev=0;h.vx=dir*3;h.vy=5;h.y=Math.max(.05,h.y);this.say(h,BARK[h.k].low[0],2);return true}
  if(o2.bind){h.st='bind';h.t=0;h.mash=0;this.e('bind',h.x,h.z)}else if(knock){h.st='down';h.t=0;h.vx=dir*4.5;h.vy=4.6;h.y=Math.max(.05,h.y)}else{h.st='hurt';h.t=0;h.vx=dir*2;h.inv=.35}
  this.bark(h,'hurt',.3);if(h.hp<h.mhp*.25&&!h.lowS){h.lowS=1;this.bark(h,'low')}return true}
 melee(h,rx,rz,d,knock,o2={}){let n=0;for(const o of this.ents){if(!(o.foe||o.crate)||o.st==='dead')continue;const dx=(o.x-h.x)*(o2.all?1:h.f),rr=rx+o.r*(o.s||1)*.6;if((o2.all?Math.abs(dx)<rr:dx>-.35&&dx<rr)&&Math.abs(o.z-h.z)<rz+o.r*(o.s>1?o.s*.5:.3)&&Math.abs(o.y-h.y)<1.5+(o.boss?1:0))if(this.dmgFoe(h,o,d,o2.all?(o.x-h.x):h.f*(o2.kb||1),knock,o2))n++}if(n){h.hs=CFG.hitstop*(knock?1.5:1)}return n}
 area(x,z,r,d,knock,own,bind){for(const h of this.H)if(h.y<1.3&&Math.hypot(h.x-x,(h.z-z)*1.15)<r)this.dmgHero(h,d,h.x-x||.1,knock,{bind})}
 // ───────── 친구
 hero(h,inp,dt){const D=HEROES[h.k],B=h.buf;for(const k of['a','j','s','u']){if(inp[k]!==h.last[k]){B[k]=.22;h.last[k]=inp[k]}else B[k]-=dt}
  h.inv-=dt;h.cd=Math.max(0,h.cd-dt);h.spdT-=dt;h.powT-=dt;h.slow-=dt;h.fl-=dt;if(h.hp>h.mhp*.5)h.lowS=0;if(h.hs>0){h.hs-=dt;return}h.t+=dt;
  const sp=D.spd*(h.spdT>0?1.45:1)*(h.slow>0?.5:1),ice=this.d.land.id==='po';let mx=inp.mx||0,mz=inp.mz||0;const ml=Math.hypot(mx,mz);if(ml>1){mx/=ml;mz/=ml}
  const go=(k)=>{const a=ice&&h.y<=0?7:30;h.vx+=cl(mx*sp*k-h.vx,-a*dt,a*dt);h.vz+=cl(mz*sp*.72*k-h.vz,-a*dt,a*dt)},stop=()=>{const a=ice?8:26;h.vx+=cl(-h.vx,-a*dt,a*dt);h.vz+=cl(-h.vz,-a*dt,a*dt)};
  const ult=()=>{if(B.u>0&&h.sp>=100){B.u=0;h.sp=0;h.st='ult';h.t=0;h.y=0;h.vx=h.vz=h.vy=0;h.did=0;this.e('ult',h.id);this.bark(h,'ult');return 1}},skill=()=>{if(B.s>0&&h.cd<=0){B.s=0;h.cd=CFG.skillCd;h.st='skill';h.t=0;h.did=0;if(mx)h.f=sg(mx);h.vz=0;this.bark(h,'skill',.6);this.e('skill',h.id);return 1}},atk=c=>{B.a=0;h.st='atk';h.cb=c;h.t=0;h.did=0;if(mx)h.f=sg(mx);
   // 살짝 줄을 맞춰 준다
   let b=null,bd=9;for(const o of this.ents)if((o.foe||o.crate)&&o.st!=='dead'){const dx=(o.x-h.x)*h.f,dz=Math.abs(o.z-h.z);if(dx>-.4&&dx<D.rng+1&&dz<1.1&&dx+dz<bd){bd=dx+dz;b=o}}if(b)h.vz=cl((b.z-h.z)*6,-3,3);else h.vz=0;h.vx=h.f*1.5;this.e('swing',h.id,c)};
  switch(h.st){
   case'free':go(1);if(mx)h.f=sg(mx);if(ult()||skill())break;if(B.j>0){B.j=0;h.st='jump';h.t=0;h.vy=CFG.jump;h.did=0;this.e('jump',h.id)}else if(B.a>0)atk(h.cbT>0?h.cb:0);h.cbT-=dt;break;
   case'jump':go(1);if(B.a>0&&!h.did){B.a=0;h.did=1;h.mv='ja';h.jt=h.t;this.e('swing',h.id,9)}if(h.did===1&&h.t-h.jt>.08){if(this.melee(h,D.rng*.9,.8,D.dmg[D.dmg.length-1]*.8,1)||h.t-h.jt>.3)h.did=2}
    if(h.vy<=0&&h.y<=0){h.st='free';h.mv='';h.t=0;this.e('land',h.x,h.z)}break;
   case'atk':{const L=D.dmg.length-1,du=D.dur[h.cb],last=h.cb===L;stop();if(!h.did&&h.t>du*.38){h.did=1;const n=this.melee(h,D.rng*(last?1.15:1),.75,D.dmg[h.cb],last,{kb:last?4:1});if(n)this.bark(h,'atk',.12)}
    if(h.did&&B.j>0&&h.t>du*.5){h.st='free';break}if(h.t>du){if(ult()||skill())break;if(!last&&B.a>0)atk(h.cb+1);else{h.st='free';h.cb=last?0:h.cb+1;h.cbT=last?0:.3}}break}
   case'skill':this.skill(h,dt);break;
   case'ult':if(!h.did&&h.t>.75){h.did=1;this.ult(h)}if(h.t>1.15){h.st='free';h.inv=.6}break;
   case'hurt':stop();if(h.t>.28)h.st='free';break;
   case'bind':h.vx=h.vz=0;if(B.a>0||B.j>0){B.a=B.j=0;h.mash++}if(h.t>1.7||h.mash>5||!h.human&&h.t>1){h.st='free';h.inv=.5;this.e('guard',h.x,.8,h.z)}break;
   case'down':if(h.y<=0){stop();if(h.t>.95){h.st='free';h.inv=CFG.inv}}break;
   case'ko':{if(h.y<=0)stop();let near=null;for(const o of this.H)if(o!==h&&o.st==='free'&&Math.hypot(o.x-h.x,o.z-h.z)<1)near=o;if(near&&h.t>1){if(h.rev===0)this.bark(near,'help');h.rev+=dt/CFG.reviveT*(near.human?1:.7)}else h.rev=Math.max(0,h.rev-dt*.3);if(h.rev>=1)this.up(h,.5);break}
   case'win':stop();break}
  h.vy-=CFG.g*dt;h.x+=h.vx*dt;h.y+=h.vy*dt;h.z+=h.vz*dt;if(h.y<=0){h.y=0;if(h.vy<0)h.vy=0}this.bound(h)}
 up(h,q){h.st='free';h.hp=Math.round(h.mhp*q);h.inv=2;h.rev=0;h.lowS=0;this.bark(h,'up');this.e('up',h.x,h.z)}
 bound(h){const L=this.lock;let a=.3,b=this.d.len-.3;if(L){a=L-5.4;b=L+5.4}else{const lead=this.leader();a=Math.max(a,lead.x-8);b=Math.min(b,lead.x+8);const nx=this.d.waves[this.wave+1];if(nx)b=Math.min(b,nx.x+1)}h.x=cl(h.x,a,b);h.z=cl(h.z,CFG.zMin,CFG.zMax)}
 leader(){let b=null;for(const h of this.H)if(h.human&&h.st!=='ko'&&(!b||h.x>b.x))b=h;return b||this.H.find(h=>h.human)||this.H[0]}
 skill(h,dt){const k=h.k;if(k==='maru'){h.vx=h.f*2.2;for(const[i,t]of[[0,.12],[1,.34],[2,.56]])if(h.did===i&&h.t>t){h.did++;this.melee(h,1.95,1.3,13,i===2,{all:1,kb:4,pierce:1});this.e('ring',h.x,h.z,1.9)}if(h.t>.75)h.st='free'}
  else if(k==='bora'){h.vx=0;if(!h.did&&h.t>.2){h.did=1;this.proj('top',h.x+h.f*.8,0,h.z,h.f*6,0,0,{dmg:9,r:.75,life:1.9,team:1,own:h.id,tick:.24,slowT:.7})}if(h.t>.45)h.st='free'}
  else if(k==='deokgu'){h.vx=h.f*9;if(h.t-(h.hT||0)>.1||h.t<.03){h.hT=h.t;this.melee(h,1.1,.95,12,1,{kb:6,pierce:1})}if(h.t>.55){h.st='free';h.hT=0;h.vx=0}}
  else{h.vx=-h.f*.8;if(!h.did&&h.t>.2){h.did=1;this.proj('gust',h.x+h.f*.8,.1,h.z,h.f*9,0,0,{dmg:20,r:.95,life:.95,team:1,own:h.id,knock:1})}if(h.t>.5)h.st='free'}}
 ult(h){const k=h.k,c=h.x+h.f*2.5;if(k==='maru'){let i=0;const T=this.foes;for(let j=0;j<5;j++){const o=T[j%Math.max(1,T.length)];const x=o&&j<T.length*2?o.x:c+this.rr(-3.5,3.5),z=o&&j<T.length*2?o.z:this.rr(-.6,2);this.proj('yut',x,7+j*1.6,z,0,-15,0,{dmg:34,r:1.5,life:3,team:1,own:h.id,knock:1,drop:1})}}
  else if(k==='bora')for(let j=0;j<6;j++){const a=j/6*6.283;this.proj('top',h.x+Math.cos(a)*.6,0,h.z+Math.sin(a)*.4,Math.cos(a)*4.5,0,Math.sin(a)*3.2,{dmg:9,r:.8,life:3,team:1,own:h.id,tick:.26,bounce:1,ult:1})}
  else if(k==='deokgu')this.proj('ddak',c,8,.6,0,-16,0,{dmg:62,r:4.6,life:3,team:1,own:h.id,knock:1,drop:1,rx:1});
  else this.proj('torn',h.x+h.f*1.2,0,h.z,h.f*2.2,0,0,{dmg:8,r:1.9,life:3,team:1,own:h.id,tick:.2,pull:1,ult:1})}
 // ───────── 컴퓨터 친구
 think(h,dt){const a=h.ai;a.t-=dt;const I=a.I||(a.I={mx:0,mz:0,a:0,j:0,s:0,u:0});if(h.st==='ko'||this.st!=='play'){I.mx=I.mz=0;return I}
  if(a.t<=0){a.t=this.rr(.1,.22);const D=HEROES[h.k];I.mx=I.mz=0;const F=this.foes.filter(f=>f.st!=='spawn'&&f.y>-.3),ko=this.H.find(o=>o!==h&&o.st==='ko'&&o.t>1.2),bomb=F.find(f=>f.mv==='fuse'&&f.st==='wind'&&Math.hypot(f.x-h.x,f.z-h.z)<2.3),mk=this.ents.find(p=>p.k==='mark'&&Math.hypot(p.x-h.x,p.z-h.z)<p.r+.3),ln=this.ents.find(p=>p.k==='lane'&&Math.abs(p.z-h.z)<.8);
   const to=(x,z,s=.25)=>{const dx=x-h.x,dz=z-h.z;I.mx=Math.abs(dx)>s?cl(dx*1.5,-1,1):0;I.mz=Math.abs(dz)>.15?cl(dz*1.8,-1,1):0};
   if(bomb||mk){const o=bomb||mk;I.mx=h.x>=o.x?1:-1;I.mz=h.z>o.z?1:-1}else if(ln){I.mz=h.z>ln.z&&h.z<CFG.zMax-.3||h.z<CFG.zMin+.8?1:-1}
   else if(ko&&(h.id+ko.id)%2||ko&&!F.length)to(ko.x,ko.z,.5);
   else{const it=this.items.find(i=>i.t>.8&&Math.hypot(i.x-h.x,i.z-h.z)<4&&(i.k!=='food'||h.hp<h.mhp*.5)&&!(i.k==='heart'||i.k==='fist'));
    let b=null,bd=99;F.forEach((f,i)=>{const d=Math.abs(f.x-h.x)+Math.abs(f.z-h.z)*1.3+((i+h.id)%3)*1.2;if(d<bd){bd=d;b=f}});
    if(b){const rng=D.rng*.8+(b.boss?b.r*.6:0),sd=h.x<b.x?-1:1,dx=Math.abs(b.x-h.x);if(h.sp>=100&&(b.boss||F.length>=4)&&this.R()<.3)I.u++;else if(h.cd<=0&&dx<(h.k==='bora'||h.k==='haneul'?4:1.9)&&Math.abs(b.z-h.z)<.6&&this.R()<.35){I.mx=-sd*.3;I.s++}
      else if(dx<rng+.25&&Math.abs(b.z-h.z)<.55){I.mx=sg(b.x-h.x)*.15;if(this.R()<.62)I.a++}else to(b.x+sd*rng,b.z)}
    else if(it)to(it.x,it.z,.1);else{const l=this.leader(),o=[0,-1.3,-1.9,-2.5][h.id-1]||-1.5;to(l.x+o,cl(l.z+[0,.9,-.8,.3][h.id-1],CFG.zMin,CFG.zMax),.6)}}}
  return I}
 // ───────── 악당
 foe(o,dt){o.fl-=dt;if(o.hs>0){o.hs-=dt;return}o.t+=dt;o.cd-=dt;const D=o.boss?BOSSES[o.key]:FOES[o.key],fast=o.ph===2?1.35:1;let T=this.H.find(h=>h.id===o.tg);if(!T||T.st==='ko'||this.R()<.004){let bd=99;T=null;for(const h of this.H)if(h.st!=='ko'){const d=Math.hypot(h.x-o.x,h.z-o.z)+this.R()*2;if(d<bd){bd=d;T=h}}o.tg=T?T.id:0}
  const water=this.d.land.id==='it';
  switch(o.st){
   case'spawn':if(o.boss){if(o.y<=0){o.y=0;if(!o.did){o.did=1;this.e('slam',o.x,o.z,2)}}if(o.t>1.7){o.st='walk';o.did=0;this.say(o,D.say[0],2)}}else if(o.t>.5)o.st='walk';break;
   case'walk':{if(!T){o.vx=o.vz=0;break}const dx=T.x-o.x,dz=T.z-o.z;o.f=sg(dx);const busy=this.ents.filter(e=>e.foe&&!e.boss&&(e.st==='wind'||e.st==='act')).length,tok=Math.min(this.H.length+1,CFG.tokens+(this.n>3?1:0)+(this.n>7?1:0));
     const want=D.far?4.2:o.boss?1.6:o.cd>0?1.9:.9,tx=T.x-sg(dx)*want;let vx=tx-o.x,vz=dz+(o.cd>0&&!o.boss?Math.sin(o.wob+this.t*.7)*1.1:0);const l=Math.hypot(vx,vz)||1,s=D.spd*fast*(l<.3?0:1);o.vx=vx/l*s;o.vz=vz/l*s;
     for(const q of this.ents)if(q!==o&&q.foe&&q.st!=='dead'&&!q.boss){const a=o.x-q.x,b=o.z-q.z,m=Math.hypot(a,b);if(m<.95&&m>.01){o.vx+=a/m*1.6;o.vz+=b/m*1.6}}
     if(o.cd<=0&&(o.boss||busy<tok)){const mvs=D.mv;let m=o.boss?mvs[o.mi++%mvs.length]:this.pick(mvs);if(m==='sum'&&this.foes.length>4)m=mvs[0];const near=Math.abs(dx)<1.15+o.r*.4&&Math.abs(dz)<.55,inl=Math.abs(dz)<.5&&Math.abs(dx)<(D.rng||8);
      if(o.boss?(m!=='charge'&&m!=='rocket'||Math.abs(dz)<.6||o.cd<-1.2):m==='punch'?near:m==='fuse'?Math.hypot(dx,dz)<1.5:m==='pop'?Math.abs(dx)<5:inl){o.mv=m;o.st='wind';o.t=0;o.did=0;o.hitSet=[];o.vx=o.vz=0;this.e('wind',o.id);if(this.R()<(o.boss?.5:.2))this.say(o,this.pick(D.say),1.5,o.boss);if(m==='beam'){o.bz=T.z;this.proj('lane',o.x,0,o.bz,0,0,0,{life:MV.beam.w/fast,f:o.f,team:2,r:.55})}}else if(o.boss)o.mi--}break}
   case'wind':o.vx=o.vz=0;if(T&&o.mv!=='beam'&&o.t<MV[o.mv].w*.6)o.f=sg(T.x-o.x);if(o.t>MV[o.mv].w/fast){o.st='act';o.t=0;o.did=0;if(T){o.tx=T.x;o.tz=T.z}}break;
   case'act':this.act(o,D,T,dt,fast);break;
   case'rec':o.vx*=.85;o.vz=0;if(o.t>MV[o.mv].r/fast){o.st='walk';o.mv='';o.cd=o.boss?this.rr(.5,1.1)/fast:this.rr(1.2,2.8)}break;
   case'stun':o.vx=o.vz=0;if(o.t>o.stT){o.st='walk';o.cd=.5}break;
   case'hurt':o.vx*=.9;o.vz=0;if(o.t>.38){o.st='walk';o.cd=Math.max(o.cd,.35)}break;
   case'down':if(o.y<=0){o.vx*=.85;o.vz=0;if(!o.fell){o.fell=1;this.e('land',o.x,o.z)}
      // 날아간 악당이 다른 악당을 쓰러뜨린다
      if(o.t>1.05){o.st='walk';o.fell=0;o.cd=.6}}else{o.vz=0;for(const q of this.foes)if(q!==o&&!q.boss&&q.st!=='down'&&Math.abs(q.x-o.x)<.7&&Math.abs(q.z-o.z)<.5&&q.y<1){q.st='down';q.t=0;q.vy=4;q.y=.05;q.vx=o.vx*.6;q.hp-=5;this.e('hit',q.x,.7,q.z,5,0);if(q.hp<=0)this.kill(q,sg(o.vx),this.H[0])}}break;
   case'dead':if(o.y<=0&&o.t>.3)o.vx*=.9;break}
  o.vy-=CFG.g*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;const pit=water&&!o.boss&&(o.st==='down'||o.st==='hurt'||o.st==='dead')&&(o.z>2.05||o.st==='down'&&o.z>1.55&&o.y<=0&&o.t<1);
  if(pit&&!o.wet){o.wet=1;this.e('splash',o.x,2.9);if(o.st!=='dead'){o.hp=0;o.st='dead';o.t=.4;this.kills++}o.vz=3;o.vy=3}
  if(o.y<=0&&!o.wet&&!(o.mv==='pop'&&o.st==='act')){o.y=0;if(o.vy<0)o.vy=0}
  if(o.st!=='dead'){const L=this.lock??o.x;o.x=cl(o.x,Math.max(.4,L-(o.boss?4.9:5.7)),Math.min(this.d.len-.2,L+(o.boss?4.9:5.7)));o.z=cl(o.z,CFG.zMin,CFG.zMax)}}
 end(o){o.st='rec';o.t=0;o.y=Math.max(0,o.y)}
 act(o,D,T,dt,fast){const m=o.mv,dm=D.dmg,hx=o.x+o.f*.8*o.s,touch=(r,rz,d,kn,x)=>{for(const h of this.H)if(!o.hitSet.includes(h.id)&&Math.abs(h.x-o.x)<r&&Math.abs(h.z-o.z)<rz&&h.y<1.1*o.s){if(this.dmgHero(h,d,x||h.x-o.x,kn))o.hitSet.push(h.id)}};
  const shoot=(k,vx,vz,p)=>this.proj(k,hx,1*o.s,o.z,vx,p?.vy||0,vz,{dmg:dm,r:.42,life:1.6,team:2,...p});const aim=s=>{const dx=(T?T.x:o.x+o.f)-o.x,dz=(T?T.z:o.z)-o.z,l=Math.hypot(dx,dz)||1;return[dx/l*s,dz/l*s]};
  if(m==='punch'){if(!o.did){o.did=1;o.vx=o.f*2;for(const h of this.H){const dx=(h.x-o.x)*o.f;if(dx>-.3&&dx<1.35+o.r*.4&&Math.abs(h.z-o.z)<.6&&h.y<1)this.dmgHero(h,dm,o.f,0)}this.e('foeswing',o.id)}if(o.t>MV.punch.a)this.end(o)}
  else if(m==='charge'||m==='lunge'){const ch=m==='charge';o.vx=o.f*(ch?(o.boss?9:7.5):9)*fast;touch(ch?.85*o.s:1.25,.6,dm,1,o.f);if(o.t>MV[m].a*(o.boss?1.1:1)||this.lock!=null&&Math.abs(o.x-this.lock)>(o.boss?4.8:5.6)&&sg(o.x-this.lock)===o.f){o.vx=0;if(o.boss&&this.lock!=null&&Math.abs(o.x-this.lock)>4.7){this.e('slam',o.x,o.z,1.4);this.stun(o,1.4)}else this.end(o)}}
  else if(m==='peb'||m==='band'||m==='mus'||m==='snow'){if(!o.did){o.did=1;const a=aim(m==='peb'?8:6.5);shoot(m,a[0],a[1],m==='mus'||m==='snow'?{vy:3.2,grav:9,pud:m==='mus'}:m==='band'?{bind:1}:{});this.e('throw',o.id)}if(o.t>.2)this.end(o)}
  else if(m==='fuse'){o.hp=0;o.st='dead';o.t=.7;this.boom(o.x,o.z,1.9,dm);this.kills++}
  else if(m==='pop'){const u=o.t/MV.pop.a;if(u<.72){o.y=-2.5*o.s;o.vy=0;if(T&&u<.55){o.x+=cl(T.x-o.x,-4.5*dt,4.5*dt);o.z+=cl(T.z-o.z,-3*dt,3*dt)}if(!o.did&&u>.45){o.did=1;this.proj('mark',o.x,0,o.z,0,0,0,{life:.45,r:.95*o.s,team:2,fol:o.id})}}else if(o.did===1){o.did=2;o.y=0;o.vy=6;this.area(o.x,o.z,1.05*o.s,dm,1);this.e('slam',o.x,o.z,1*o.s)}if(u>=1&&o.y<=0)this.end(o)}
  else if(m==='slam'){if(!o.did){o.did=1;const t=.95;o.vy=CFG.g*t/2;const x=T?T.x:o.x,z=T?T.z:o.z;o.vx=(x-o.x)/t;o.vz=(z-o.z)/t;this.proj('mark',x,0,z,0,0,0,{life:t,r:2,team:2})}else if(o.did===1&&o.t>.3&&o.y<=0){o.did=2;o.vx=o.vz=0;this.area(o.x,o.z,2,dm*1.2,1);this.e('slam',o.x,o.z,2);if(o.ph===2)for(const s of[-1,1])this.proj('wave',o.x,0,o.z,s*6,0,0,{dmg:dm*.8,r:.6,life:1.1,team:2,knock:1});this.end(o)}}
  else if(m==='fan'){if(!o.did){o.did=1;const n=o.ph===2?7:5;for(let i=0;i<n;i++){const a=(i-(n-1)/2)*.28;shoot('shot',Math.cos(a)*o.f*6,Math.sin(a)*6,{dmg:dm*.7,kk:o.k})}this.e('throw',o.id)}if(o.t>.25)this.end(o)}
  else if(m==='sum'){if(!o.did){o.did=1;const k=D.min;for(let i=0;i<(o.ph===2?3:2);i++)this.spawn(k[i%k.length],o.x+this.rr(-2.5,2.5),this.rr(-.8,2));this.e('throw',o.id)}if(o.t>.25)this.end(o)}
  else if(m==='spin'){if(T){o.vx+=cl(sg(T.x-o.x)*5*fast-o.vx,-9*dt,9*dt);o.vz=cl(T.z-o.z,-1,1)*1.8}if(Math.floor(o.t/.5)!==o.did){o.did=Math.floor(o.t/.5);o.hitSet=[]}touch(1.15*o.s,.9,dm*.7,1);if(o.t>MV.spin.a){o.vx=o.vz=0;this.stun(o,1.3)}}
  else if(m==='beam'){if(!o.did){o.did=1;this.e('beam',o.x,o.bz,o.f);this.proj('beam',o.x,0,o.bz,0,0,0,{life:.5,f:o.f,team:2,r:.55})}for(const h of this.H)if((h.x-o.x)*o.f>0&&Math.abs(h.z-o.bz)<.6&&h.y<1.5&&!o.hitSet.includes(h.id)&&this.dmgHero(h,dm,o.f,1))o.hitSet.push(h.id);if(o.t>MV.beam.a)this.end(o)}
  else if(m==='rain'){if(!o.did){o.did=1;const n=o.ph===2?7:5;for(let i=0;i<n;i++){const h=i<2?this.pick(this.H):null,x=h?h.x:(this.lock??o.x)+this.rr(-5.5,5.5),z=h?h.z:this.rr(-.9,2.1),d=.9+i*.13;this.proj('mark',x,0,z,0,0,0,{life:d,r:1.05,team:2});this.proj('rock',x,11*d,z,0,-11,0,{dmg:dm,r:1.05,life:4,team:2,drop:1,knock:1,kk:o.k})}}if(o.t>.4)this.end(o)}
  else if(m==='rocket'){if(!o.did){o.did=1;const a=aim(5.5);shoot('fist',a[0],a[1],{r:.6*o.s,life:2,knock:1,home:T?.9:0,tgt:T?.id,kk:o.k});if(o.ph===2)shoot('fist',a[0],-a[1]+1.5,{r:.6*o.s,life:2,knock:1,home:.9,tgt:T?.id,kk:o.k});this.e('throw',o.id)}if(o.t>.25)this.end(o)}}
 boom(x,z,r,d){this.e('boom',x,z,r);this.area(x,z,r,d,1);for(const f of this.foes)if(Math.hypot(f.x-x,f.z-z)<r)this.dmgFoe({x,hero:0,f:1,score:0,sp:0,powT:0},f,26,f.x-x||.1,1,{pierce:1})}
 pr(p,dt){p.t+=dt;const own=this.H.find(h=>h.id===p.own);if(p.fol){const o=this.ents.find(e=>e.id===p.fol);if(o){p.x=o.x;p.z=o.z}}
  if(p.grav)p.vy-=p.grav*dt;if(p.home){const h=this.H.find(h=>h.id===p.tgt);if(h&&p.t<p.home){p.vx+=cl(sg(h.x-p.x)*6-p.vx,-8*dt,8*dt);p.vz+=cl(cl(h.z-p.z,-1,1)*3-p.vz,-9*dt,9*dt);p.f=sg(p.vx)}}
  if(p.slowT&&p.t>p.slowT)p.vx*=Math.pow(.02,dt);if(p.bounce){const L=this.lock??p.x;if(p.x<L-5.6&&p.vx<0||p.x>L+5.6&&p.vx>0)p.vx*=-1;if(p.z<CFG.zMin&&p.vz<0||p.z>CFG.zMax&&p.vz>0)p.vz*=-1}
  p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;let dead=p.t>p.life;
  if(p.team===1&&own){if(p.drop){if(p.y<=0){p.y=0;dead=true;this.e(p.k==='ddak'?'ddak':'slam',p.x,p.z,p.k==='ddak'?4.6:1.4);for(const o of this.ents)if((o.foe||o.crate)&&o.st!=='dead'&&Math.abs(o.x-p.x)<p.r&&(p.rx||Math.abs(o.z-p.z)<p.r))this.dmgFoe(own,o,p.dmg,o.x-p.x||.1,1,{ult:1,pierce:1})}}
   else{if(p.tick&&Math.floor(p.t/p.tick)!==p.tk){p.tk=Math.floor(p.t/p.tick);p.hit=[]}for(const o of this.ents)if((o.foe||o.crate)&&o.st!=='dead'&&!p.hit.includes(o.id)){const dx=o.x-p.x,dz=o.z-p.z,d=Math.hypot(dx,dz);if(p.pull&&d<3.2&&!o.boss&&o.foe){o.x-=dx*2.2*dt;o.z-=dz*2.2*dt}if(d<p.r+o.r*(o.s||1)*.5){p.hit.push(o.id);this.dmgFoe(own,o,p.dmg,p.vx||dx||.1,p.knock&&1,{ult:p.ult,pierce:1})}}}}
  else if(p.team===2&&!['mark','lane','beam'].includes(p.k)){if(p.drop){if(p.y<=0){dead=true;this.area(p.x,p.z,p.r,p.dmg,1);this.e('slam',p.x,p.z,1)}}else if(p.k==='pud'){for(const h of this.H)if(h.y<=0&&Math.hypot(h.x-p.x,h.z-p.z)<p.r)h.slow=.2}
   else{for(const h of this.H)if(!dead&&Math.abs(h.x-p.x)<p.r+.25&&Math.abs(h.z-p.z)<.5&&h.st!=='ko'&&p.y-h.y<1.7&&p.y-h.y>-1){if(this.dmgHero(h,p.dmg,p.vx,p.knock,{bind:p.bind})&&p.k!=='wave')dead=true}if(p.grav&&p.y<=0){dead=true;if(p.pud)this.proj('pud',p.x,0,p.z,0,0,0,{life:5,r:.9,team:2});else this.e('land',p.x,p.z)}}}
  p.dead=dead}
 step(dt,inputs){this.t+=dt;this.sayT-=dt;if(this.comboT>0&&(this.comboT-=dt)<=0)this.combo=0;
  this.H.forEach((h,i)=>this.hero(h,(h.human&&inputs[i])||this.think(h,dt),dt));for(const o of this.ents)if(o.foe)this.foe(o,dt);else if(o.pr)this.pr(o,dt);else o.t+=dt;
  this.ents=this.ents.filter(o=>o.pr?!o.dead:!(o.st==='dead'&&o.t>(o.boss?2.2:o.crate?.02:1.1)));
  for(const i of this.items){i.t+=dt;i.vy-=14*dt;i.y=Math.max(0,i.y+i.vy*dt);if(i.t>.5)for(const h of this.H)if(!i.got&&h.st!=='ko'&&Math.hypot(h.x-i.x,h.z-i.z)<.75&&h.y<1.2){if(!h.human&&i.k==='food'&&h.hp>h.mhp*.7)continue;i.got=1;this.take(h,i)}}this.items=this.items.filter(i=>!i.got&&i.t<16);
  if(this.st==='play')this.flow(dt);else this.endT+=dt}
 take(h,i){const k=i.k;if(k==='food')h.hp=Math.min(h.mhp,h.hp+Math.round(h.mhp*.35));if(k==='candy')h.sp=Math.min(100,h.sp+45);if(k==='shoe')h.spdT=10;if(k==='fist')h.powT=9;if(k==='shield')h.sh=3;if(k==='coin')h.score+=500;if(k==='heart')this.lives=Math.min(5,this.lives+1);this.e('item',h.id,k);this.bark(h,'item',.35)}
 flow(dt){const W=this.d.waves,nx=W[this.wave+1],lead=this.leader();
  // 길을 가로지르는 회전목마와 택시
  if((this.d.land.id==='fr'||this.d.land.id==='us')&&this.n>1&&this.lock!=null&&!this.bossId){this.hazT-=dt;if(this.hazT<=0){this.hazT=this.rr(9,13);const z=this.rr(-.7,1.9),f=this.R()<.5?1:-1,x=this.lock-f*11;this.proj('lane',x,0,z,0,0,0,{life:1.5,f,team:2,r:.6});this.haz={t:1.5,x,z,f};this.e('honk')}}
  if(this.haz&&(this.haz.t-=dt)<=0){const q=this.haz;this.haz=null;this.proj('car',q.x,0,q.z,q.f*11,0,0,{dmg:16,r:1.1,life:2.2,team:3,knock:1})}
  for(const p of this.ents)if(p.k==='car'){for(const h of this.H)if(Math.abs(h.x-p.x)<1.1&&Math.abs(h.z-p.z)<.6&&h.y<1)this.dmgHero(h,14,p.vx,1);for(const o of this.foes)if(!p.hit.includes(o.id)&&Math.abs(o.x-p.x)<1.1&&Math.abs(o.z-p.z)<.6){p.hit.push(o.id);this.dmgFoe({x:p.x,f:1,score:0,sp:0,powT:0},o,24,p.vx,1,{pierce:1})}}
  if(this.d.land.id==='eg'&&this.n>1){const c=this.t%19;this.gust=c>12?Math.min(1,(c-12)/1.5,(19-c)/1.5):0}
  if(this.lock==null){if(nx&&lead.x>nx.x-2.2){this.wave++;this.lock=nx.x;this.hazT=this.rr(4,7);nx.list.forEach((k,i)=>{const side=i%3===2&&this.n>2?-1:1;this.spawn(k,nx.x+side*this.rr(3,5.4),this.rr(-.8,2))});this.reinf=nx.list.length&&!nx.boss?nx.list.slice(0,1+Math.ceil(this.n/3)):null;if(nx.boss)this.spawn(nx.boss,nx.x+3.4,.6,1);this.e('lock')}}
  else{const F=this.foes;if(this.reinf&&F.length<=1){const L=this.reinf;this.reinf=null;L.forEach((k,i)=>this.spawn(k,this.lock+(i%2?-1:1)*this.rr(3.6,5.4),this.rr(-.8,2)))}
   else if(!F.length&&!this.reinf){if(this.wave===W.length-1){if(!this.ents.some(o=>o.boss)){this.st='win';this.endT=0;for(const h of this.H){if(h.st==='ko')this.up(h,.3);h.st='win';h.t=0;h.y=0}this.bark(this.leader(),'win');this.e('win')}}else{this.lock=null;this.e('go')}}}
  if(this.H.filter(h=>h.human).every(h=>h.st==='ko')){const h=this.H.find(h=>h.human&&h.t>(this.H.some(o=>o.st!=='ko')?5:1.8));if(h){if(this.lives>0){this.lives--;for(const q of this.H)if(q.human)this.up(q,1);this.e('life')}else{this.st='lose';this.endT=0;this.e('lose')}}}}
}
// 친구 화면으로 보낼 짧은 기록
const q=v=>Math.round(v*50);
export const pack=s=>({n:s.st,l:s.lock,w:s.wave,lv:s.lives,c:s.combo,g:+s.gust.toFixed(2),b:s.bossId,
 h:s.H.map(h=>[h.id,q(h.x),q(h.y),q(h.z),h.f,h.st,q(h.t),h.hp,h.mhp,Math.round(h.sp),q(h.cd),h.cb,h.score,(h.spdT>0?1:0)|(h.powT>0?2:0)|(h.sh>0?4:0)|(h.inv>0?8:0)|(h.did?16:0),q(h.rev)]),
 o:s.ents.filter(o=>!o.pr).slice(0,16).map(o=>[o.id,o.key||o.k,q(o.x),q(o.y),q(o.z),o.f,o.st,q(o.t),o.hp,o.mhp,o.mv||'',o.ph||1]),
 p:s.ents.filter(o=>o.pr).slice(0,22).map(o=>[o.id,o.k,q(o.x),q(o.y),q(o.z),o.f,q(o.r),q(o.life-o.t),o.kk||'']),i:s.items.slice(0,8).map(i=>[i.id,i.k,q(i.x),q(i.y),q(i.z)]),e:s.ev.slice(-9)});
