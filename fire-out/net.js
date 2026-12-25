'use strict';
/* 친구랑 하기 (Supabase Realtime 방송, 최대 4명)
   방장이 시간·불·짐승·장승을 계산하고, 각자 자기 몸과 가방을 계산한다.
   손님이 세계를 바꾸는 일은 방장에게 부탁(netAsk)하고 답이 올 때까지 다시 보낸다. 방장이 나가면 다음 사람이 이어받는다. */
const SB_URL='https://norbmxiohsblcpgxezrn.supabase.co',SB_KEY='sb_publishable_yTIbDuqwKMk7tYIGnhU8gg_mIlK46iX',NMAX=4,HZ=[8,8,8,7,6];
const HOME='https://hsc0306-hub.github.io/fire-out/',ONLINE=/github\.io$|^localhost$|^127\./.test(location.hostname);
const ME='fire-out-me-v1',NM='fire-out-name',num=v=>typeof v=='number'&&isFinite(v),now=()=>performance.now(),r2=v=>Math.round(v*100)/100;
const TYS=['wolf','boar','bear','gob','rabbit'],STS=['idle','chase','wind','back','flee','pour','run','dead'],JST=['idle','hunt','slam','gone'];
const SH=['seed','nights','cyc','fuel','burn','lvl','stock','map','bed','fence','fhp','traps','garden','roof','kids','chests','trees','bush','rain'];
let sb=null,myName=String(store.get(NM)||'').slice(0,8);
const isHost=()=>!!net&&net.host===net.id,inList=id=>net.list.some(p=>p.id===id),mySlot=()=>{const p=net.list.find(p=>p.id===net.id);return p?p.s:0};
const cleanL=l=>(Array.isArray(l)?l:[]).slice(0,NMAX).filter(p=>p&&typeof p.id=='string').map(p=>({id:p.id.slice(0,12),n:String(p.n||'친구').slice(0,8),s:clamp(p.s|0,0,3)}));
const freeSlot=l=>[0,1,2,3].find(s=>!l.some(p=>p.s==s))||0;
function sbLib(){return window.supabase?Promise.resolve():new Promise((ok,no)=>{const e=document.createElement('script');e.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.min.js';e.onload=ok;e.onerror=()=>{e.remove();no()};document.head.append(e)})}
function netOpen(code,host){const id=Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>(v%36).toString(36)).join('');
  net={code,id,host:host?id:null,ep:host?1:0,list:host?[{id,n:myName,s:0}]:[],seen:{},rem:{},st:'lobby',rn:0,over:0,ok:false,born:now(),err:'',acc:0,wt:0,dirty:0,now:0,q:0,wait:new Map(),done:{},c:0};
  net.iv=setInterval(netTick,500);netConn();drawLobby()}
function netConn(){const n=net;n.ok=false;sbLib().then(()=>{if(net!==n)return;sb=sb||window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:false},realtime:{params:{eventsPerSecond:30}}});
  const old=n.ch;n.ch=null;if(old)try{sb.removeChannel(old)}catch(e){}
  const h=n.ch=sb.channel('fireout-'+n.code,{config:{broadcast:{self:false}}});h.on('broadcast',{event:'m'},({payload})=>{if(net===n&&n.ch===h)try{recv(payload)}catch(e){console.warn(e)}});
  h.subscribe(st=>{if(net!==n||n.ch!==h)return;if(st=='SUBSCRIBED'){n.ok=true;n.err='';if(isHost())room();else hi();drawLobby()}else if(!n.re){n.ok=false;n.re=setTimeout(()=>{n.re=0;if(net===n&&!n.ok)netConn()},2000);drawLobby()}})
 }).catch(()=>{if(net!==n)return;n.err='연결하지 못했습니다. 인터넷을 확인해 주세요.';drawLobby();n.re||(n.re=setTimeout(()=>{n.re=0;if(net===n&&!n.ok)netConn()},4000))})}
function send(o){if(!net||!net.ch||!net.ok)return;o.f=net.id;try{const q=net.ch.send({type:'broadcast',event:'m',payload:o});q&&q.catch&&q.catch(()=>{})}catch(e){}}
const hi=()=>send({k:'hi',n:myName}),room=()=>send({k:'room',ep:net.ep,list:net.list,st:net.st});
/* 부탁하고 답 받기 */
function netAsk(o,cb){const q=++net.q;net.wait.set(q,{o,cb,at:now(),n:0});send({k:'ask',q,rn:net.rn,o})}
function netLeave(m){const n=net;if(!n)return;if(isHost()&&n.list.length>1)hand();send({k:'bye'});clearInterval(n.iv);clearTimeout(n.re);for(const k in n.rem)dropRem(k);net=null;if(n.ch)setTimeout(()=>{try{sb.removeChannel(n.ch)}catch(e){}},400);if(m){openLobby();$('lmsg').textContent=m}}
// 방장을 다음 사람에게 넘김 (화면을 끄거나 나갈 때)
function hand(){const n=net,p=n.list.find(p=>p.id!==n.id&&now()-(n.seen[p.id]||0)<5000);if(!p)return;if(n.rn)world();n.ep++;n.host=p.id;send({k:'give',to:p.id,ep:n.ep,list:n.list})}
function promote(ep){const n=net;n.host=n.id;n.ep=ep;n.now=n.dirty=1;for(const p of n.list)n.seen[p.id]=now();for(const w of n.wait.values())if(run())w.cb(srv(w.o));n.wait.clear();
  if(n.rn){raidT=5;for(const e of ens){const k=e.kid!=null?kids[e.kid]:e;e.hx=k.x;e.hz=k.z;e.t=1;if(e.x==null){e.x=e.tx;e.z=e.tz}}toast('이제 내가 방장이에요')}
  if(mode=='win'||mode=='loss')overBtn();room();drawLobby()}
function netTick(){const n=net,t0=now(),play=n.st=='play',lim=play?7000:25000;n.c++;n.seen[n.id]=t0;
  for(const w of n.wait)if(t0-w[1].at>900){w[1].at=t0;if(++w[1].n>9)n.wait.delete(w[0]);else send({k:'ask',q:w[0],rn:n.rn,o:w[1].o})}
  if(isHost()){const l=n.list.filter(p=>p.id===n.id||t0-(n.seen[p.id]||0)<lim);if(l.length!=n.list.length){n.list=l;syncRem();room();drawLobby()}else if(n.c%3==0)room();if(play&&(!run()||document.hidden))world()}
  else{if(n.host&&t0-(n.seen[n.host]||0)>lim){const a=n.list.filter(p=>p.id!==n.host&&(p.id===n.id||t0-(n.seen[p.id]||0)<lim));if(a[0]&&a[0].id===n.id){n.list=a;syncRem();promote(n.ep+1)}}
    else if(!n.host||!inList(n.id)||n.c%3==0)hi();if(!n.host||n.st!='play')drawLobby()}}
/* 보내는 것 */
function world(){const n=net,o={};if(!S)return;for(const k of SH)o[k]=S[k];n.wt=0;n.dirty=0;send({k:'w',ep:n.ep,rn:n.rn,over:n.over,t:r2(t),night,rl:raidLeft,bd:bossDue,g:kids.map(k=>k.g?1:0),S:o})}
const myP=()=>[r2(pl.x),r2(pl.z),r2(pl.yaw),r2(look.yaw),(pl.lamp?1:0)|(pl.down?2:0)|(pl.sw>0||atk?4:0),S.axe,Math.max(0,S.hp|0),pl.carry];
function moveRem(dt){const f=1-Math.exp(-11*dt);for(const k in net.rem){const o=net.rem[k];if(o.tx==null)continue;const dx=(o.tx-o.x)*f,dz=(o.tz-o.z)*f;o.x+=dx;o.z+=dz;const v=Math.hypot(dx,dz)/Math.max(dt,.001);o.mv=lerp(o.mv,clamp(v/6,0,1),.3);o.ph+=v*dt*1.75;o.yaw=angLerp(o.yaw,o.ty,f);o.sw-=dt;if(o.hit&&o.sw<-.12)o.sw=.3}}
function netStep(dt){const n=net;moveRem(dt);n.acc+=dt;n.wt+=dt;const iv=1/HZ[Math.min(4,n.list.length)];if(!isHost()){if(n.acc>=iv||n.now){n.acc=n.now=0;send({k:'p',rn:n.rn,p:myP()})}return}
  if(n.list.length<2){n.acc=n.wt=0;return}
  if(n.wt>1.2||n.dirty&&n.wt>.15)world();
  if(n.acc>=iv||n.now){n.acc=n.now=0;const rs=Object.values(n.rem),e=ens.filter(e=>rs.some(r=>Math.abs(r.x-e.x)<80&&Math.abs(r.z-e.z)<80)).map(e=>[e.id,TYS.indexOf(e.ty),r2(e.x),r2(e.z),r2(e.yaw),Math.max(0,STS.indexOf(e.st)),r2(Math.max(0,e.hp/e.mx)),e.boss?1:0,e.kid==null?-1:e.kid]);
    send({k:'s',ep:n.ep,rn:n.rn,t:r2(t),fu:r2(S.fuel),p:myP(),e,j:[r2(jang.x),r2(jang.z),r2(jang.b.position.y),r2(jang.yaw),JST.indexOf(jang.st),jang.isLit?1:0]})}}
/* 방장이 살피는 것: 모두 쓰러졌는지, 업힌 아이가 버려졌는지 */
function netHost(dt){const n=net;if(!alive().length){end(false);return}
  S.kids.forEach((k,i)=>{if(k!=1){kids[i].lost=0;return}if(pl.carry==i||Object.values(n.rem).some(r=>r.carry==i)){kids[i].lost=0;return}kids[i].lost=(kids[i].lost||0)+dt;if(kids[i].lost>4){S.kids[i]=0;placeKid(i);n.dirty=1;tell('toast',KD[i].n+', 무서워서 숨은 곳으로 돌아갔어요')}})}
/* 받는 것 */
function dropRem(k){const o=net.rem[k];if(!o)return;scene.remove(o.h.g);o.mk.remove();delete net.rem[k]}
function syncRem(){const n=net;for(const k in n.rem)if(!inList(k)||n.st!='play')dropRem(k)}
function setP(f,a){const n=net,q=n.list.find(p=>p.id===f);if(!q||!Array.isArray(a)||a.length!=8||!a.every(num)||!n.rn||mode=='title')return;let o=n.rem[f];
  if(!o||o.h.k!==q.s){dropRem(f);o=n.rem[f]={id:f,x:a[0],z:a[1],yaw:a[2],ph:0,sw:0,h:makeHero(q.s),mk:mkE(OUT[q.s][0]),mv:0};o.h.tools.forEach((m,i)=>m.visible=i==0)}
  o.n=q.n;o.tx=a[0];o.tz=a[1];o.ty=a[2];o.ly=a[3];o.lamp=!!(a[4]&1);const d=!!(a[4]&2);if(d&&!o.down)toast(q.n+' 쓰러짐! 곁으로 가 주세요');o.down=d;o.hit=!!(a[4]&4);o.hp=a[6];o.carry=a[7];o.h.tools.forEach((m,i)=>m.visible=i==a[5]);if(Math.hypot(o.x-o.tx,o.z-o.tz)>12){o.x=o.tx;o.z=o.tz}}
const pickS=o=>{const q={};for(const k of SH)if(o[k]!==undefined&&o[k]!==null)q[k]=o[k];q.lvl=clamp(q.lvl|0,1,5);q.kids=[0,1,2,3].map(i=>clamp((q.kids||[])[i]|0,0,2));q.chests=Array.isArray(q.chests)?q.chests.filter(num):[];for(const k of['trees','bush'])if(!q[k]||typeof q[k]!='object')q[k]={};q.stock={wood:+(q.stock&&q.stock.wood)||0,scrap:+(q.stock&&q.stock.scrap)||0};q.rain=!!o.rain;for(const k of['seed','nights','cyc','fuel','burn','fhp','traps'])q[k]=num(q[k])?q[k]:0;return q};
function saveMe(){if(net&&S)store.set(ME,{seed:S.seed,axe:S.axe,bagLv:S.bagLv,lamp:S.lamp,band:S.band,food:S.food,hun:S.hun})}
function recvW(o){const n=net,q=pickS(o.S||{});
  if(o.rn!==n.rn){if(o.over)return;n.rn=o.rn;n.over=0;n.st='play';const s=Object.assign(fresh(),q),m=store.get(ME);if(m&&m.seed===s.seed)for(const k of['axe','bagLv','lamp','band','food','hun'])if(m[k]!=null)s[k]=m[k];wear(mySlot());go(s);t=o.t;night=!!o.night}
  else{const c=S.cyc,l=S.lvl;Object.assign(S,q);if(S.cyc!==c){myDawn();saveMe();const b=store.get(BEST)||0;if(S.nights>b)store.set(BEST,S.nights)}if(S.cyc!==c||S.lvl!==l)scrapDay()}
  if(!!o.night!==night){night=!!o.night;t=o.t}raidLeft=o.rl|0;bossDue=!!o.bd;(Array.isArray(o.g)?o.g:[]).forEach((g,i)=>{if(kids[i])kids[i].g=g});
  for(const q of trees){const u=treeUp(q);if(u!==q.up){q.up=u;if(u)q.hp=4;drawTree(q)}}bushes.forEach(b=>{const u=!(S.bush[b.i]>S.cyc);if(u!==b.up){b.up=u;setI(iBerry,b.i,b.x,H(b.x,b.z),b.z,u?1:0,b.x)}});chests.forEach(c=>c.l.rotation.x=S.chests.includes(c.i)?-1.9:0);
  kidM.forEach((m,i)=>{if(S.kids[i]!=1)placeKid(i)});refresh2();if(mode=='craft')drawCraft();if(pl.carry>=0&&S.kids[pl.carry]!=1&&!n.wait.size)pl.carry=-1;
  if(o.over&&run())end(o.over==1)}
function recv(o){const n=net;if(!o||typeof o.f!='string'||o.f===n.id)return;const f=o.f;n.seen[f]=now();
  if(o.k=='hi'){if(!isHost())return;const q=n.list.find(p=>p.id===f),nm=String(o.n||'친구').slice(0,8);if(q){if(q.n!==nm){q.n=nm;drawLobby()}room()}
    else if(n.list.length>=NMAX)send({k:'full',to:f});else{n.list.push({id:f,n:nm,s:freeSlot(n.list)});if(n.st=='play')toast(nm+' 들어왔어요');sfx.pick();n.dirty=1;n.wt=1;room();drawLobby()}}
  else if(o.k=='full'){if(o.to===n.id&&!n.host)netLeave('방이 꽉 찼습니다. 최대 4명까지 들어갈 수 있어요.')}
  else if(o.k=='bye'){n.seen[f]=-1e6;const p=n.list.find(p=>p.id===f);n.list=n.list.filter(p=>p.id!==f);if(p&&n.st=='play')toast(p.n+' 나갔어요');if(!isHost()&&f===n.host&&n.list[0]&&n.list[0].id===n.id){syncRem();promote(n.ep+1);return}syncRem();if(isHost())room();drawLobby()}
  else if(o.k=='room'){if(!num(o.ep)||o.ep<n.ep||isHost()&&o.ep==n.ep&&n.id<f){if(isHost())room();return}n.ep=o.ep;n.host=f;n.list=cleanL(o.list);n.st=o.st=='play'?'play':'lobby';if(!inList(n.id))hi();syncRem();if(mode=='win'||mode=='loss')overBtn();drawLobby()}
  else if(o.k=='give'){if(o.to===n.id&&num(o.ep)&&o.ep>n.ep){n.list=cleanL(o.list);promote(o.ep)}else if(num(o.ep)&&o.ep>n.ep){n.ep=o.ep;n.host=String(o.to);n.seen[n.host]=now()}}
  else if(o.k=='w'){if(!isHost()&&f===n.host&&num(o.rn)&&num(o.t)&&o.S&&inList(n.id))recvW(o)}
  else if(!n.rn||o.rn!=null&&o.rn!==n.rn)return;
  else if(o.k=='p')setP(f,o.p);
  else if(o.k=='s'){if(isHost()||f!==n.host)return;setP(f,o.p);if(num(o.t)){if(Math.abs(o.t-t)>.6)t=o.t;else t+=(o.t-t)*.2}if(num(o.fu))S.fuel=o.fu;if(Array.isArray(o.j)&&o.j.every(num))n.j=o.j;if(Array.isArray(o.e))recvE(o.e)}
  else if(o.k=='ask'){if(!isHost()||!o.o||!num(o.q)||!run())return;const d=n.done[f]||(n.done[f]=new Map());if(!d.has(o.q)){d.set(o.q,srv(o.o));if(d.size>60)d.delete(d.keys().next().value)}send({k:'ans',to:f,q:o.q,r:d.get(o.q)})}
  else if(o.k=='ans'){if(o.to!==n.id)return;const w=n.wait.get(o.q);if(w){n.wait.delete(o.q);w.cb(o.r||{})}}
  else if(o.k=='hurt'){if(o.to===n.id&&num(o.d))hurtP(clamp(o.d,0,60),+o.x||0,+o.z||0,String(o.by).slice(0,10))}
  else if(o.k=='tell'){if(f!==n.host||!run())return;const a=String(o.a).slice(0,60),b=String(o.b||'').slice(0,120);o.w=='say'?say(a,b):toast(a);if(o.s&&Object.hasOwn(sfx,o.s))sfx[o.s]();else if(o.w=='say')sfx.dusk()}
  else if(o.k=='fell'){const q=trees[o.i];if(q&&num(o.r))fell(q,o.r)}}
function recvE(l){const on=new Set();for(const a of l.slice(0,90)){if(!Array.isArray(a)||a.length!=9||!a.every(num)||!TYS[a[1]])continue;const[id,ty,x,z,yaw,st,hp,boss,kid]=a,s=STS[st]||'idle';on.add(id);let e=ens.find(e=>e.id===id);
    if(!e){if(s=='dead')continue;e=spawn(TYS[ty],x,z,{id,yaw});eid=Math.max(eid,id);if(kid>=0)e.kid=kid;if(boss){e.boss=1;e.hp*=5;e.mx=e.hp;e.sp=2.5;e.dmg=18;e.m.g.scale.setScalar(1.5)}}
    if(e.st=='dead')continue;e.tx=x;e.tz=z;e.ty2=yaw;if(hp*e.mx<e.hp-.5)e.bar.visible=true;e.hp=hp*e.mx;
    if(s!==e.st){if(e.st=='pour'&&s=='flee'){puff(0,1,0,'#9fd8f0',24,3,.16,5);sfx.splash()}if(s=='wind')sfx.growl();if(s=='dead'){e.t=.55;puff(e.x,H(e.x,e.z)+1,e.z,'#ffd27a',10,5)}e.st=s}}
  ens=ens.filter(e=>{if(on.has(e.id)||e.st=='dead')return true;scene.remove(e.m.g);return false})}
/* 손님 화면의 세계: 받은 위치로 부드럽게 */
function netWorld(dt){const f=1-Math.exp(-10*dt);ens=ens.filter(e=>{if(e.st=='dead'){const k=deadE(e,dt);if(!k)scene.remove(e.m.g);return k}tintE(e,dt);if(e.tx==null)return true;const dx=(e.tx-e.x)*f,dz=(e.tz-e.z)*f;e.x+=dx;e.z+=dz;const v=Math.hypot(dx,dz)/dt;animE(e,clamp(v/3,0,1),Math.max(v,1),e.ty2,dt);return true});
  const j=jang,a=net.j;j.t+=dt;if(!a)return;const st=JST[a[4]]||'idle';if(st!==j.st){if(st=='gone'){puff(j.x,2,j.z,'#5a4636',20,3,.25,3);if(j.st=='slam')sfx.roar()}else if(j.st=='gone'){j.x=a[0];j.z=a[1]}j.st=st}
  if(Math.hypot(a[0]-j.x,a[1]-j.z)>9){j.x=a[0];j.z=a[1]}j.x+=(a[0]-j.x)*f;j.z+=(a[1]-j.z)*f;j.yaw=angLerp(j.yaw,a[3],f);j.b.position.y=lerp(j.b.position.y,a[2],f*1.4>1?1:f*1.4);
  if(a[2]>.25)j.thud=true;else if(j.thud&&a[2]<.1){j.thud=false;const d=Math.hypot(pl.x-j.x,pl.z-j.z),v=clamp(1-d/42,0,1);sfx.thud(v*v);if(d<14)shake=Math.max(shake,.22*(1-d/14))}
  const n=st!='idle',k=a[5]?.06:0;j.eyeM.color.setHex(!n?0x33241a:a[5]?0xffe0a0:0xff3b1f);j.b.rotation.x=lerp(j.b.rotation.x,st=='slam'?-.3:0,f);j.g.visible=st!='gone';j.g.position.set(j.x+rr(-k,k),H(j.x,j.z),j.z+rr(-k,k));j.g.rotation.y=j.yaw;j.aL.rotation.x=j.aR.rotation.x=n?-.9+Math.sin(j.t*3)*.25:0}
function netView(dt){for(const k in net.rem){const o=net.rem[k];if(o.tx==null)continue;poseH(o.h,o,o.mv);
    const d=Math.hypot(o.x-pl.x,o.z-pl.z);mark(o.mk,o.x,H(o.x,o.z)+2.7,o.z,o.n+(o.down?' 쓰러짐!':'')+(d>12?` ${d|0}m`:''),true);o.mk.style.color=o.down?'#ff9287':'';
    if(o.carry>=0&&kidM[o.carry]&&S.kids[o.carry]==1){const m=kidM[o.carry];m.g.position.set(o.x-Math.sin(o.yaw)*.5,H(o.x,o.z)+1.05,o.z-Math.cos(o.yaw)*.5);m.g.rotation.y=o.yaw;m.lL.rotation.x=m.lR.rotation.x=-1.2;m.aL.rotation.x=m.aR.rotation.x=-1.4}}}
/* 시작 */
function netStart(s){const n=net;if(!isHost())return;n.rn=1+Math.floor(R()*1e9);n.st='play';n.over=0;n.done={};wear(mySlot());go(s);saveMe();room();world();n.now=1}
/* 대기실 */
function openLobby(){mode='title';$('title').hidden=true;$('lobby').hidden=false;$('lname').value=myName;$('lmsg').textContent='';drawLobby()}
function drawLobby(){if($('lobby').hidden)return;const n=net,inR=!!(n&&n.host&&inList(n.id)&&(isHost()||n.ep));$('l0').hidden=!!n;$('l1').hidden=!inR;$('lback').textContent=n?'방에서 나가기':'처음 화면';if(!n)return;
  if(!inR){$('lmsg').textContent=n.err||(!n.ok?'연결하는 중…':now()-n.born>9000?`${n.code} 방의 방장을 기다리는 중입니다. 코드가 맞는지, 방장이 게임 화면을 켜 두었는지 확인해 주세요.`:`${n.code} 방을 찾는 중…`);return}
  $('code').textContent=n.code;const u=$('who');u.textContent='';for(const p of n.list){const l=document.createElement('li'),i=document.createElement('i');i.style.background=OUT[p.s][0];l.append(i,p.n+(p.id===n.id?' (나)':'')+(p.id===n.host?' · 방장':''));u.append(l)}if(n.list.length<NMAX){const l=document.createElement('li');l.className='no';l.textContent=`빈자리 ${NMAX-n.list.length}`;u.append(l)}
  const h=isHost(),s=ok1(store.get(RKEY));$('lgo').hidden=!h;$('lcont').hidden=!h||!s;if(s)$('lcont').textContent=`${s.nights+1}번째 밤부터 이어하기`;$('lgo').textContent=s?'새로 시작':'숲으로 들어가기';$('lgo').classList.toggle('g',!!s);
  $('lmsg').textContent=!n.ok?n.err||'연결하는 중…':n.st=='play'?'숲으로 들어가는 중…':h?n.list.length<2?'코드를 친구에게 보내세요. 먼저 시작해도 친구가 나중에 들어올 수 있어요.':'모두 모이면 들어가세요!':'방장이 시작하면 바로 들어갑니다.'}
const setN=()=>{myName=$('lname').value.trim().slice(0,8)||'친구'+(10+Math.floor(R()*90));$('lname').value=myName;store.set(NM,myName)};
$('multi').onclick=()=>{audio();if(ONLINE)openLobby();else{$('how').textContent='친구랑 하기는 G1 오락실에서 할 수 있어요: ';const a=document.createElement('a');a.href=HOME;a.target='_blank';a.rel='noopener';a.textContent=HOME;a.style.color='#ffb48a';$('how').append(a)}};
$('lmake').onclick=()=>{setN();netOpen(String(10000+crypto.getRandomValues(new Uint32Array(1))[0]%90000),true)};
$('ljoin').onclick=()=>{const c=$('lin').value.replace(/\D/g,'');if(c.length!=5){$('lmsg').textContent='초대코드 숫자 5개를 적어 주세요.';return}setN();audio();netOpen(c,false)};
$('lin').addEventListener('keydown',e=>{if(e.key=='Enter')$('ljoin').click()});
$('lgo').onclick=()=>{if(isHost())netStart(fresh())};$('lcont').onclick=()=>{if(isHost())netStart(ok1(store.get(RKEY))||fresh())};
$('lback').onclick=()=>{if(net){netLeave();$('lmsg').textContent='';drawLobby();if(/room=/.test(location.search))history.replaceState(null,'',location.pathname)}else toTitle()};
$('lshare').onclick=async()=>{const url=location.origin+location.pathname+'?room='+net.code,b=$('lshare');try{if(navigator.share&&matchMedia('(pointer:coarse)').matches)await navigator.share({title:'불 꺼지면 온다',text:'같이 숲에서 버티자! 초대코드 '+net.code,url});else{await navigator.clipboard.writeText(url);b.textContent='링크를 복사했어요';setTimeout(()=>b.textContent='초대 링크 보내기',1800)}}catch(e){if(e.name!='AbortError')$('lmsg').textContent='이 주소를 보내세요: '+url}};
addEventListener('pagehide',()=>{if(net){saveMe();if(isHost()&&net.list.length>1)hand();send({k:'bye'})}});
document.addEventListener('visibilitychange',()=>{const n=net;if(!n)return;if(document.hidden){if(isHost()&&n.st=='play'&&n.list.length>1)hand()}else{const t0=now();for(const p of n.list)n.seen[p.id]=t0;if(!n.ok&&!n.re)netConn();else if(isHost())room();else hi()}});
{const c=(new URLSearchParams(location.search).get('room')||'').replace(/\D/g,'');if(c.length==5&&ONLINE){openLobby();$('lin').value=c;$('lmsg').textContent='초대받은 방이에요. 이름을 적고 들어가기를 누르세요.'}}
if(/github\.io$/.test(location.hostname))$('hub').hidden=false;
