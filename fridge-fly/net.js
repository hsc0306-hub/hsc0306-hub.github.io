'use strict';
/* 친구 방. 저장하는 것은 없고 모두 오가는 말뿐이다.
   방장이 규칙을 계산하고, 친구는 자기 캐릭터의 움직임과 집기·던지기만 보낸다. */
const SB_URL='https://norbmxiohsblcpgxezrn.supabase.co',SB_KEY='sb_publishable_yTIbDuqwKMk7tYIGnhU8gg_mIlK46iX';
const QS=new URLSearchParams(location.search),GAME_URL='https://hsc0306-hub.github.io/fridge-fly/',HOSTED=/(^|\.)github\.io$|^localhost$|^127\./.test(location.hostname);
const ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789',rid=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),v=>ABC[v%ABC.length]).join('');
const cleanCode=v=>String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,4),cleanName=v=>String(v||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,8)||'친구';
const MAXP=6;let sbc=null;
const sbLib=()=>window.supabase?Promise.resolve():new Promise((ok,no)=>{const e=document.createElement('script');e.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.min.js';e.onload=ok;e.onerror=()=>{e.remove();no(Error('link'))};document.head.append(e)});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
class Room{
  constructor(code,name,on){Object.assign(this,{code,on,id:rid(8),P:new Map(),me:{n:cleanName(name),j:1e9},lobby:null,ok:false,gone:false})}
  raw(o){if(!this.ok||this.gone)return;const m={...o,f:this.id};try{this.ch.send({type:'broadcast',event:'m',payload:m})}catch(e){}}
  hello(){this.last=performance.now();this.raw({k:'p',p:{...this.me,lb:this.isHost()?this.lobby:null}})}
  hear(m){if(this.gone||!m||typeof m!=='object')return;const f=String(m.f||'').slice(0,12);if(!f||f===this.id)return;const q=this.P.get(f);if(q)q.seen=performance.now();
    if(m.k==='hi')return this.hello();if(m.k==='bye'){if(this.P.delete(f))this.on.peers();return}
    if(m.k==='p'){const p=m.p;if(!p||typeof p!=='object'||(!q&&this.P.size>=MAXP+2))return;const n={id:f,n:cleanName(p.n),j:+p.j||1e9,lb:p.lb||null,seen:performance.now()};this.P.set(f,n);if(!q||q.j!==n.j||JSON.stringify(q.lb)!==JSON.stringify(n.lb))this.on.peers();return}
    if(q)this.on.msg(m,f)}
  link(){return new Promise((done,no)=>{const name='fridge-'+this.code.toLowerCase();if(QS.get('net')==='test'){const b=new BroadcastChannel(name);b.onmessage=e=>this.hear(e.data);this.ch={send:p=>b.postMessage(JSON.parse(JSON.stringify(p.payload))),close:()=>b.close()};this.ok=true;return done()}
    if(this.ch)try{sbc.removeChannel(this.ch)}catch(e){}const h=this.ch=sbc.channel(name,{config:{broadcast:{self:false}}});h.on('broadcast',{event:'m'},({payload})=>{if(this.ch===h)this.hear(payload)});
    h.subscribe(s=>{if(this.gone||this.ch!==h)return;if(s==='SUBSCRIBED'){this.ok=true;this.raw({k:'hi'});done()}else{this.ok=false;no(Error('link'));if(!this.re)this.re=setTimeout(()=>{this.re=0;this.link().catch(()=>{})},2500)}})})}
  async open(make){if(QS.get('net')!=='test'){await sbLib();sbc=sbc||window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:false},realtime:{params:{eventsPerSecond:30}}})}
    try{await Promise.race([this.link(),wait(12000).then(()=>{throw Error('link')})]);
      if(make)this.me.j=1;else{this.raw({k:'hi'});for(let i=0;i<20&&!this.list().length;i++){await wait(200);if(i%5===4)this.raw({k:'hi'})}await wait(250);const l=this.list();if(!l.length)throw Error('none');if(l.length>=MAXP)throw Error('full');this.me.j=Math.max(...l.map(p=>p.j))+1}}catch(e){this.leave();throw e}
    this.hello();this.tm=setInterval(()=>{const t=performance.now();let c=false;if(t-this.tick>7000&&this.list().length)this.me.j=Math.max(...this.list().map(p=>p.j))+1,c=true;this.tick=t;for(const[k,p]of this.P)if(t-p.seen>8000){this.P.delete(k);c=true}if(t-this.last>1000)this.hello();if(c)this.on.peers()},500);this.tick=performance.now();
    this.vis=()=>{if(!document.hidden){for(const p of this.P.values())p.seen=performance.now();this.raw({k:'hi'})}};this.bye=()=>this.raw({k:'bye'});document.addEventListener('visibilitychange',this.vis);addEventListener('pagehide',this.bye)}
  list(){return[...this.P.values()].filter(p=>p.j<1e9)}
  all(){return[{id:this.id,...this.me},...this.list()].sort((a,b)=>a.j-b.j||(a.id<b.id?-1:1))}
  host(){return this.all()[0]}isHost(){return this.me.j<1e9&&this.host().id===this.id}has(id){return id===this.id||this.P.has(id)}
  leave(){if(this.gone)return;this.raw({k:'bye'});this.gone=true;clearInterval(this.tm);clearTimeout(this.re);document.removeEventListener('visibilitychange',this.vis);removeEventListener('pagehide',this.bye);const c=this.ch;setTimeout(()=>{try{c&&(c.close?c.close():sbc.removeChannel(c))}catch(e){}},250)}
}

/* ===== 방과 게임 잇기 ===== */
const RM={room:null,round:0,atk:null,num:8,dur:180,spec:null,acc:0,n:0,need:0,end:null};window.RM=RM;
const r2=v=>Math.round(v*100)/100,KINDS=Object.keys(ITEMS),vec=a=>{const v=V(...(Array.isArray(a)?a:[]).slice(0,3).map(x=>clamp(+x||0,-90,90)));return v};
const inRoom=()=>!!RM.room,guest=()=>!!RM.room&&!!RM.spec&&!RM.hosting;
const allC=()=>[G.thrower,...G.runners];
function flags(c){return(c.roll>0?1:0)|(c.dance>0?2:0)|(c.panic>0?4:0)|(c.onG?8:0)|(c.alive?16:0)|(c.doomed?32:0)}
const packC=c=>[r2(c.pos.x),r2(c.pos.y),r2(c.pos.z),r2(c.vel.x),r2(c.vel.z),r2(c.yaw),flags(c)];
function feed(c,a){if(!Array.isArray(a)||a.slice(0,7).some(v=>!Number.isFinite(v)))return;c.net={x:clamp(a[0],-30,30),y:clamp(a[1],0,12),z:clamp(a[2],-30,30),vx:clamp(a[3],-14,14),vz:clamp(a[4],-14,14),yaw:a[5],f:a[6],age:0};
  if(a[6]&1&&!(c.nf&1)){c.roll=config.rollTime;c.rd=V(Math.sin(a[5]),0,Math.cos(a[5]))}if(a[6]&2&&!(c.nf&2))c.dance=1.4;if(a[6]&4)c.panic=Math.max(c.panic,.25);c.nf=a[6]}
function netMove(c,dt){const n=c.net;if(!n)return;n.age+=dt;const e=Math.min(n.age,.25),k=1-Math.exp(-13*dt),tx=n.x+n.vx*e,tz=n.z+n.vz*e;if(Math.hypot(tx-c.pos.x,tz-c.pos.z)>7)c.pos.set(tx,n.y,tz);c.pos.x+=(tx-c.pos.x)*k;c.pos.z+=(tz-c.pos.z)*k;c.pos.y+=(n.y-c.pos.y)*k;c.vel.set(n.vx,0,n.vz);c.onG=!!(n.f&8);c.face=n.yaw;if(c.roll>0)c.roll-=dt;if(!(n.f&2))c.dance=0}
function packI(i){return[i.id,KINDS.indexOf(i.kind),i.state==='rest'?0:i.state==='fly'?1:2,r2(i.pos.x),r2(i.pos.y),r2(i.pos.z),r2(i.vel.x),r2(i.vel.y),r2(i.vel.z),(i.hot?1:0)|(i.fly>0?2:0)|(i.did?4:0),r2(i.land?.x||0),r2(i.land?.z||0),r2(i.yaw)]}
function netTick(rt){const R=RM.room;if(!R||G.phase!=='playing'||!RM.spec)return;RM.acc+=rt;if(RM.acc<.1)return;RM.acc=0;
  if(RM.hosting){const all=RM.n++%20===0,t=performance.now();R.raw({k:'s',r:RM.round,t:r2(G.time),c:allC().map(packC),h:G.thrower.hold?.id||0,i:G.items.filter(i=>{if(i.state!=='rest')i.mv=t;return i.state!=='held'&&(all||t-(i.mv||0)<700)}).map(packI),ii:G.items.map(i=>i.id),w:W.walls.map(w=>w.hp),am:G.thrower.ai.aim>0&&G.thrower.ai.ap?[r2(G.thrower.ai.aim),r2(G.thrower.ai.ap.x),r2(G.thrower.ai.ap.z)]:0});
    for(const c of allC())if(c.own&&!R.has(c.own)){say(c.name+' 나감, 컴퓨터가 이어서 해요',1.6);c.own=null;c.net=null;c.face=null;if(c.hold){c.ai.held=0;c.ai.aim=0}}}
  else if(G.me?.alive&&!G.me.doomed)R.raw({k:'u',r:RM.round,c:packC(G.me)})}
function makeSpec(){return{k:'start',r:RM.round,dur:G.dur,t:{own:G.thrower.own||0,n:G.thrower.name},rs:G.runners.map(r=>({l:LOOKS.indexOf(r.look),own:r.own||0,n:r.name,p:packC(r)})),i:G.items.map(packI)}}
const sendUp=o=>{if(guest())RM.room.raw({...o,r:RM.round})};
function applySnap(m){if(m.r!==RM.round||G.phase!=='playing')return;if(Math.abs(G.time-m.t)>.35)G.time=m.t;const cs=allC(),now=performance.now(),T=G.thrower;
  m.c.forEach((a,i)=>{const c=cs[i];if(!c)return;if(!(a[6]&16)){if(c.alive&&!c.doomed&&(c.lost=(c.lost||0)+1)>25){c.alive=false;c.root.visible=false;scene.remove(c.root);drawTeam();if(c===G.me){nextSpec()}}return}if(c!==G.me&&!c.doomed)feed(c,a)});
  const ids=new Set(m.ii);for(const it of[...G.items])if(!ids.has(it.id)&&!(G.cine&&G.cine.it===it)){if(T.hold===it)T.hold=null;if(it.state==='fly'&&it.pos.y<0){snd.splash();puff(V(it.pos.x,-1,it.pos.z),20,'#ffffff',1.8)}dropItem(it)}
  for(const a of m.i){let it=G.items.find(i=>i.id===a[0]);const p=V(a[3],a[4],a[5]);if(!it){const k=KINDS[a[1]];if(!k)continue;it=addItem(k,p);it.id=a[0];it.pos.copy(p);it.yaw=a[12];if(a[2]===1){it.state='fly';it.spin.set(6,2,3);it.bounces=0}}
    if(it.lock>now)continue;
    if(a[2]===0){if(it.state==='held')T.hold=null;it.state='rest';it.hot=false;it.tgt=p;it.yaw=a[12]}
    else{if(it.state!=='fly'||(a[9]&1&&!it.hot)){const was=it.state;if(T.hold===it)T.hold=null;it.state='fly';it.life=0;it.bounces=0;it.did=!!(a[9]&4);it.spin.set(rnd(3,6),rnd(-3,3),0);it.aimYaw=Math.atan2(a[6],a[8]);if(was==='held'){T.throwT=.32;snd.throw(it.d.w);it.pos.copy(p)}}
      it.hot=!!(a[9]&1);it.fly=a[9]&2?1:0;it.vel.set(a[6],a[7],a[8]);it.land=V(a[10],0,a[11]);const e=it.pos.distanceTo(p);it.pos.lerp(p,e>5?1:.3)}}
  if(!(RM.hl>now)&&(T.hold?.id||0)!==m.h){const it=G.items.find(i=>i.id===m.h);if(it){T.hold=null;grab(T,it)}else T.hold=null}
  m.w.forEach((h,i)=>{const w=W.walls[i];if(w&&w.hp>0&&h<=0){w.hp=0;breakWall(w)}else if(w)w.hp=h});
  if(T!==G.me){T.ai.aim=m.am?m.am[0]:0;if(m.am)T.ai.ap=V(m.am[1],1,m.am[2])}}
function onMsg(m,f){const R=RM.room,hid=R.host().id;
  if(RM.hosting){if(m.r!==RM.round&&m.k!=='need')return;const T=G.thrower;
    if(m.k==='need'){if(RM.spec&&G.phase==='playing')R.raw(RM.spec);return}if(G.phase!=='playing')return;
    if(m.k==='u'){const c=allC().find(c=>c.own===f);if(c&&c.alive&&!c.doomed)feed(c,m.c)}
    if(m.k==='g'&&T.own===f&&!T.hold){const it=G.items.find(i=>i.id===m.i);if(it&&it.state==='rest'&&it.pos.distanceTo(T.pos)<8)grab(T,it)}
    if(m.k==='t'&&T.own===f&&T.hold){const v=vec(m.v);if(v.length()>70)v.setLength(70);launch(T,{o:vec(m.o),v,T:clamp(+m.T||.5,.2,5)},G.runners[m.g])}return}
  if(f!==hid)return;
  if(m.k==='start'){if(m.r===RM.round&&RM.spec)return;if(m.t.own!==R.id&&!m.rs.some(r=>r.own===R.id)){RM.skip=m.r;return}RM.round=m.r;RM.spec=m;RM.hosting=false;RM.end=null;begin(m);return}
  if(m.k==='s'){if(m.r!==RM.round||!RM.spec){const t=performance.now();if(RM.skip!==m.r&&t-RM.need>1000){RM.need=t;R.raw({k:'need'})}return}applySnap(m);return}
  if(m.r!==RM.round||G.phase!=='playing')return;
  if(m.k==='h'){const v=G.runners[m.v];if(!v||!v.alive||v.doomed)return;const d=ITEMS[KINDS[m.n]]||ITEMS.trash;let it=G.items.find(i=>i.id===m.i);if(!it)it={gone:true,d,pos:vec(m.ip),vel:V(),mesh:null};if(v!==G.me)v.pos.copy(vec(m.p));v.doomed=true;G.queue.push({v,it,dir:vec([m.d[0],0,m.d[1]]),shock:!!m.s,name:d.name})}
  if(m.k==='b')bangFx(ITEMS[KINDS[m.n]]||ITEMS.heli,vec(m.p));
  if(m.k==='end')RM.end=m}

/* ===== 대기실 화면 ===== */
const nameIn=$('#nick'),codeIn=$('#code');try{nameIn.value=localStorage.getItem('fridge-name')||''}catch(e){}
function note(t){$('#note').textContent=t||''}
function showLobby(t){RM.spec=null;RM.hosting=false;RM.end=null;document.exitPointerLock?.();for(const s of['#menu','#hud','#end'])$(s).classList.add('hide');$('#lobby').classList.remove('hide');$('#enter').classList.toggle('hide',inRoom());$('#inside').classList.toggle('hide',!inRoom());note(t);if(G.phase!=='ready')demo();drawLobby()}
function drawLobby(){const R=RM.room;if(!R||$('#lobby').classList.contains('hide'))return;const h=R.isHost(),all=R.all(),lb=h?null:R.host().lb;if(h){if(!all.some(p=>p.id===RM.atk))RM.atk=all[0].id;R.lobby={d:RM.dur,n:RM.num,a:RM.atk,p:G.phase==='playing'?1:0}}else if(lb){RM.dur=lb.d;RM.num=lb.n;RM.atk=lb.a}
  $('#rcode').textContent=R.code;const box=$('#people');box.textContent='';all.forEach((p,i)=>{const b=document.createElement('button'),a=document.createElement('b'),s=document.createElement('small');b.className='bk';b.style.setProperty('--c',p.id===RM.atk?'#e8402c':LOOKS[i%12][2]==='#3b3842'?'#8a5bc7':'#fff4df');b.style.color=p.id===RM.atk?'#fff':'';a.textContent=p.n+(p.id===R.id?' (나)':'');s.textContent=(p.id===RM.atk?'공격':'술래팀')+(i?'':' · 방장');b.append(a,s);b.disabled=!h;b.onclick=()=>{RM.atk=p.id;snd.tick();drawLobby();R.hello()};box.append(b)});
  for(const[id,v]of[['#rTime',RM.dur],['#rNum',RM.num]])for(const x of $(id).children){x.setAttribute('aria-pressed',+x.dataset.v===v);x.disabled=!h}
  $('#go').classList.toggle('hide',!h);const need=all.length<2&&RM.num===0;$('#go').disabled=need;$('#wait').textContent=h?(all.length<2?'친구가 들어오면 여기에 보여요':'공격할 사람을 누르면 바뀌어요. 한 판마다 차례로 돌아가요'):lb?.p?'지금 한 판 하는 중이에요. 끝나면 함께 해요':'방장이 시작하면 함께 시작해요'}
const onPeers=()=>{const R=RM.room;if(!R)return;if(G.phase==='playing'&&(RM.hosting?!R.isHost():guest()&&R.host().id!==RM.hostId)){showLobby('방장이 나가서 방으로 돌아왔어요')}drawLobby()};
async function enter(make,code){snd.init();if(!HOSTED){note('');$('#outside').classList.remove('hide');return}if(!make&&code.length<4)return note('코드 4글자를 적어 주세요');if(RM.busy)return;RM.busy=true;note(make?'방을 만드는 중…':'들어가는 중…');try{localStorage.setItem('fridge-name',nameIn.value.trim())}catch(e){}
  const R=new Room(code,nameIn.value,{peers:onPeers,msg:onMsg});R.me.n=cleanName(nameIn.value);try{await R.open(make);RM.room=R;RM.spec=null;RM.atk=null;showLobby('');R.hello()}catch(e){note(e.message==='none'?'그런 방이 없어요. 코드를 다시 봐 주세요':e.message==='full'?'방이 꽉 찼어요 (최대 6명)':'연결이 안 돼요. 잠시 뒤 다시 해 주세요')}RM.busy=false}
function leaveRoom(){RM.room?.leave();RM.room=null;RM.spec=null;RM.hosting=false;G.num=+$('#oNum [aria-pressed=true]').dataset.v;G.dur=+$('#oTime [aria-pressed=true]').dataset.v;G.role=$('#oRole [aria-pressed=true]').dataset.v}
function hostStart(){const R=RM.room;if(!R||!R.isHost())return;const all=R.all();RM.hosting=true;RM.hostId=R.id;RM.end=null;RM.round=Math.random()*1e9|0;if(!all.some(p=>p.id===RM.atk))RM.atk=all[0].id;G.dur=RM.dur;G.num=Math.max(all.length-1,RM.num,1);RM.plan={atk:all.find(p=>p.id===RM.atk),rs:all.filter(p=>p.id!==RM.atk)};G.role=RM.atk===R.id?'atk':'run';begin(null);RM.spec=makeSpec();R.raw(RM.spec);setTimeout(()=>{if(RM.hosting&&G.phase==='playing')R.raw(RM.spec)},700);R.lobby={d:RM.dur,n:RM.num,a:RM.atk,p:1};R.hello()}
function hostEnd(win){const R=RM.room;R.raw({k:'end',r:RM.round,w:win,t:r2(G.time),n:G.throws,kl:G.thrower.kills});const all=R.all(),i=all.findIndex(p=>p.id===RM.atk);RM.atk=all[(i+1)%all.length].id;R.lobby={d:RM.dur,n:RM.num,a:RM.atk,p:0};R.hello()}
async function invite(){const u=GAME_URL+'?room='+RM.room.code,t='냉장고가 날아온다! 같이 하자. 방 코드 '+RM.room.code;try{if(navigator.share){await navigator.share({title:'냉장고가 날아온다!',text:t,url:u});return}}catch(e){if(e.name==='AbortError')return}try{await navigator.clipboard.writeText(t+'\n'+u);note('초대 링크를 복사했어요. 친구에게 붙여 넣어 주세요')}catch(e){note(u)}}
$('#friend').onclick=()=>{snd.init();showLobby('')};$('#lback').onclick=()=>{$('#make').classList.remove('hide');leaveRoom();home()};$('#make').onclick=()=>enter(true,rid(4));$('#join').onclick=()=>enter(false,cleanCode(codeIn.value));$('#go').onclick=hostStart;$('#inv').onclick=invite;
codeIn.oninput=()=>codeIn.value=cleanCode(codeIn.value);codeIn.onkeydown=e=>{if(e.key==='Enter')$('#join').click()};
for(const[id,k]of[['#rTime','dur'],['#rNum','num']])$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!RM.room?.isHost())return;RM[k]=+b.dataset.v;snd.tick();drawLobby();RM.room.hello()});
{const c=cleanCode(QS.get('room'));if(c.length===4){codeIn.value=c;$('#make').classList.add('hide');$('#join').style.setProperty('--c','#ffc928');showLobby('친구가 초대했어요! 이름을 적고 들어가기를 눌러요')}}
