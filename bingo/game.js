(()=>{
'use strict';
const B=window.Bingo, $=i=>document.getElementById(i), now=()=>Date.now();
const el=(t,c,x)=>{ const e=document.createElement(t); if(c) e.className=c; if(x!=null) e.textContent=x; return e; };
const COL=['#d9342b','#2478d4','#1f9d55','#e87b00','#8a4fd0','#e0488f','#0b9c9c','#8a5a34','#5b6b7b','#a08c00','#3b3fb5','#b0146a'];
const col=p=>COL[p.c%COL.length];
const pen=c=>`<svg class="pen" viewBox="0 0 14 30" aria-hidden="true"><path d="M2 9h10v18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z" fill="${c}"/><path d="M2 9l5-8 5 8z" fill="#f0cf9f"/><path d="M5.4 3.6L7 1l1.6 2.6z" fill="${c}"/><path d="M5 9v20" stroke="#fff5"/></svg>`;
const LS={get(k,d){ try{ const v=localStorage.getItem('bingo-'+k); return v==null?d:JSON.parse(v); }catch(e){ return d; } },set(k,v){ try{ localStorage.setItem('bingo-'+k,JSON.stringify(v)); }catch(e){} }};
const SS={get(k){ try{ return JSON.parse(sessionStorage.getItem('bingo-'+k)); }catch(e){ return null; } },set(k,v){ try{ v==null?sessionStorage.removeItem('bingo-'+k):sessionStorage.setItem('bingo-'+k,JSON.stringify(v)); }catch(e){} }};
let me=SS.get('me'); if(!me){ me=Math.random().toString(36).slice(2,10); SS.set('me',me); }

let S=null, code=null, solo=false, net=null;
const isHost=()=>!!S&&S.host===me, mine=()=>S&&B.P(S,me);

/* ================= 소리 ================= */
let ac=null, snd=LS.get('snd',true), voice=LS.get('voice',true);
function audio(){ if(!ac){ try{ ac=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ return null; } } if(ac.state==='suspended') ac.resume().catch(()=>{}); return ac; }
addEventListener('pointerdown',()=>{ if(snd) audio(); },{passive:true}); addEventListener('keydown',()=>{ if(snd) audio(); });
let nz=null;
function noise(t,d,f,q,g){ if(!nz){ nz=ac.createBuffer(1,ac.sampleRate,ac.sampleRate); const a=nz.getChannelData(0); for(let i=0;i<a.length;i++) a[i]=Math.random()*2-1; }
  const s=ac.createBufferSource(),b=ac.createBiquadFilter(),v=ac.createGain(); s.buffer=nz; b.type='bandpass'; b.frequency.value=f; b.Q.value=q; v.gain.setValueAtTime(0,t); v.gain.linearRampToValueAtTime(g,t+d*.2); v.gain.linearRampToValueAtTime(0,t+d); s.connect(b).connect(v).connect(ac.destination); s.start(t,Math.random()*.5); s.stop(t+d+.02); }
function wood(t,f,g=.25,d=.35){ [[1,1],[3.93,.28],[9.2,.08]].forEach(([m,a])=>{ const o=ac.createOscillator(),v=ac.createGain(); o.frequency.value=f*m; v.gain.setValueAtTime(g*a,t); v.gain.exponentialRampToValueAtTime(.0005,t+d/Math.sqrt(m)); o.connect(v).connect(ac.destination); o.start(t); o.stop(t+d+.05); }); }
function sfx(k){ if(!snd||document.hidden||!audio()) return; const t=ac.currentTime+.01, j=.96+Math.random()*.08;
  if(k==='tap') wood(t,520*j,.12,.12);
  else if(k==='no'){ wood(t,190,.2,.15); wood(t+.09,160,.2,.18); }
  else if(k==='mark') for(let i=0;i<3;i++) noise(t+i*.1,.09,3200*j+i*350,1.1,.3);
  else if(k==='call'){ noise(t,.05,1700,3,.5); noise(t+.12,.05,1900,3,.45); noise(t+.2,.16,2600,1.4,.22); }
  else if(k==='turn'){ wood(t,784,.25,.5); wood(t+.13,1047,.25,.6); }
  else if(k==='line'){ noise(t,.32,2600,.8,.35); [523,659,784].forEach((f,i)=>wood(t+.12+i*.08,f,.22,.5)); }
  else if(k==='ready') [392,523,659,1047].forEach((f,i)=>wood(t+i*.07,f,.24,.5));
  else if(k==='bingo') [523,523,523,698,880,1047].forEach((f,i)=>{ wood(t+[0,.11,.22,.36,.5,.68][i],f,.3,.8); wood(t+[0,.11,.22,.36,.5,.68][i],f/2,.15,.6); });
  else if(k==='tick') wood(t,1250,.13,.07);
  else if(k==='join'){ wood(t,440*j,.18,.2); wood(t+.08,587*j,.18,.25); }
}
function say(w){ if(!snd||!voice||document.hidden||!window.speechSynthesis) return; try{ speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(w); u.lang='ko-KR'; u.rate=.95; speechSynthesis.speak(u); }catch(e){} }

/* ================= 통신 (Supabase Realtime 방송) =================
   방장이 규칙을 돌리고 상태 전체를 보낸다. 방장이 사라지면 남은 사람 중 한 명이 이어받는다(e = 방장 교체 횟수). */
const SB_URL='https://norbmxiohsblcpgxezrn.supabase.co', SB_KEY='sb_publishable_yTIbDuqwKMk7tYIGnhU8gg_mIlK46iX';
let sb=null, seen={}, lastHost=0, lastSelf=0, joinSent=0, openedAt=0, creating=0, lastLoop=0, pingAt=0;
function lib(){ return window.supabase?Promise.resolve():new Promise((ok,no)=>{ const s=document.createElement('script'); s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.min.js'; s.onload=ok; s.onerror=()=>{ s.remove(); no(); }; document.head.append(s); }); }
function connect(c){
  if(net){ const o=net; net=null; try{ sb.removeChannel(o); }catch(e){} }
  sb??=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:false},realtime:{params:{eventsPerSecond:20}}});
  const ch=sb.channel('bingo-'+c,{config:{broadcast:{self:true}}}); net=ch; openedAt=lastSelf=now();
  ch.on('broadcast',{event:'m'},({payload})=>{ if(net===ch) recv(payload); });
  ch.subscribe(st=>{ if(net!==ch) return; ch.ok=st==='SUBSCRIBED'; if(ch.ok){ lastSelf=now(); if(isHost()) push(); send({k:'hello'}); } });
}
function send(o){ if(net&&net.ok){ o.f=me; try{ const r=net.send({type:'broadcast',event:'m',payload:o}); if(r&&r.catch) r.catch(()=>{}); }catch(e){} } }
function push(){ if(!net) return; const s={...S,left:S.dl?S.dl-now():0}; send({k:'st',s}); }
const newer=(a,b)=>a.e!==b.e?a.e>b.e:a.host!==b.host?a.host<b.host:a.v>b.v;
function okState(s){ return s&&typeof s==='object'&&Array.isArray(s.ps)&&s.ps.length<=B.MAXP&&Array.isArray(s.called)&&s.opt&&[3,4,5].includes(s.opt.size)&&Array.isArray(s.opt.words)&&Number.isFinite(s.v)&&Number.isFinite(s.e)&&['lobby','fill','play','over'].includes(s.phase); }
function recv(m){
  if(!m||typeof m!=='object') return; const t=now();
  if(m.f===me){ lastSelf=t; return; }
  if(m.k==='st'){
    if(!okState(m.s)) return;
    if(creating&&t-creating<2500){ creating=0; createRoom(); return; }  /* 우연히 같은 코드의 방이 이미 있음 */
    if(S&&isHost()){ if(!newer(m.s,S)){ push(); return; } }
    else if(S&&!newer(m.s,S)){ if(m.s.host===S.host&&m.s.e===S.e) lastHost=t; return; }
    lastHost=t; const s=m.s; s.dl=s.left?t+s.left:0; delete s.left; setS(s); checkIn(); return;
  }
  if(m.k==='hb'){ if(!S||m.e>S.e||(m.e===S.e&&m.h===S.host&&m.v!==S.v)) send({k:'hello'}); if(S&&m.h===S.host&&m.e===S.e) lastHost=t; else if(isHost()&&m.e<S.e) push(); return; }
  if(m.k==='kick'&&m.id===me){ leaveRoom(true); toast('방장이 자리를 정리했어요'); return; }
  if(m.k==='bye'&&S&&m.f===S.host) lastHost=Math.min(lastHost,t-7000);
  if(!isHost()) return;
  if(m.k==='hello'){ push(); return; }
  seen[m.f]=t;
  if(m.k==='ping'){ const p=B.P(S,m.f); if(p&&!p.on&&!p.gone){ p.on=true; commit(); } return; }
  if(m.k==='bye'){ const p=B.P(S,m.f); if(p){ if(S.phase==='lobby') B.leave(S,m.f); else p.on=false; commit(); } return; }
  if(m.k==='act') handle(m.f,m.t,m.d);
}
/* 내 자리가 없거나 자리 비움이면 다시 앉는다 */
function checkIn(){ if(!S||isHost()||!net) return; const p=mine(); if(p&&p.on&&!p.gone) return; if(now()-joinSent<2000) return; joinSent=now(); act('join',nick()); }
function handle(id,t,d){
  const T=now(); let ok=false;
  if(t==='join') ok=B.join(S,id,d);
  else if(t==='leave') ok=B.leave(S,id);
  else if(t==='ready') ok=B.ready(S,id,d);
  else if(t==='unready') ok=B.unready(S,id);
  else if(t==='call') ok=typeof d==='string'&&B.call(S,id,d,T);
  else if(t==='mark') ok=B.mark(S,id,d,T);
  else if(t==='bingo') ok=B.bingo(S,id,T);
  if(ok) commit(); else if(id!==me) push();
}
function act(t,d){ if(isHost()) handle(me,t,d); else send({k:'act',t,d}); }
function commit(){ S.v++; if(net) SS.set('host',{code,S}); push(); setS(S); }
function takeover(){ const T=now(),old=B.P(S,S.host); S.e++; S.host=me; if(old){ if(S.phase==='lobby') B.leave(S,old.id); else old.on=false; }
  for(const p of S.ps) if(p.at) p.at=T; for(const p of S.ps) seen[p.id]=T; if(S.dl&&S.dl<T+800) S.dl=T+800; const p=mine(); if(p){ p.on=true; } else B.join(S,me,nick()); commit(); toast('방장이 자리를 비워 내가 이어받았어요'); }
function loop(){
  const t=now(), gap=t-lastLoop>4000; lastLoop=t;
  if(gap){ lastHost=lastSelf=t; for(const k in seen) seen[k]=t; if(net){ if(!net.ok&&code) connect(code); else send({k:'hello'}); } }
  if(net){
    if(t-pingAt>4000){ pingAt=t; if(isHost()) send({k:'hb',e:S.e,v:S.v,h:me}); else send({k:S?'ping':'hello'}); checkIn(); }
    const dead=t-lastSelf>10000; $('net').hidden=!dead; if(dead&&t-openedAt>10000) connect(code);
    if(!S) $('invite').textContent=t-joinT>7000?`${code} 방을 아직 못 찾았어요. 코드가 맞는지, 방장이 화면을 켜 두었는지 확인해 주세요. 계속 찾는 중…`:`${code} 방에 들어가는 중…`;
    if(S&&isHost()&&!dead){ let ch=false; for(const p of S.ps) if(!p.bot&&p.id!==me&&p.on&&t-(seen[p.id]||(seen[p.id]=t))>14000){ if(S.phase==='lobby'){ B.leave(S,p.id); ch=true; break; } p.on=false; ch=true; } if(ch) commit(); }
    if(S&&!isHost()&&!dead&&t-lastSelf<6000){ const q=S.ps.filter(p=>!p.bot&&!p.gone&&p.on&&p.id!==S.host).findIndex(p=>p.id===me); if(q>=0&&t-lastHost>11000+q*3500) takeover(); }
  } else $('net').hidden=true;
  if(S&&isHost()&&(!net||t-lastSelf<10000)&&B.tick(S,t)) commit();
  clock();
}
setInterval(loop,200);
document.addEventListener('visibilitychange',()=>{ if(document.hidden){ if(ac) ac.suspend().catch(()=>{}); try{ speechSynthesis.cancel(); }catch(e){} } else { if(ac) ac.resume().catch(()=>{}); loop(); } });
addEventListener('pagehide',()=>send({k:'bye'}));

/* ================= 방 ================= */
const nick=()=>B.clean($('nick').value).slice(0,8)||'친구';
let joinT=0;
$('nick').value=LS.get('nick','');
$('nick').addEventListener('input',()=>LS.set('nick',$('nick').value.trim()));
function needNick(){ if(B.clean($('nick').value)) return false; toast('이름을 먼저 적어 주세요'); sfx('no'); $('nick').focus(); return true; }
function setUrl(c){ try{ const u=new URL(location.href); c?u.searchParams.set('room',c):u.searchParams.delete('room'); history.replaceState(null,'',u); }catch(e){} }
function fresh(){ const s=B.newState(me); const o=LS.get('opt',null); if(o){ B.setOpt(s,{size:o.size,mode:o.mode}); B.setOpt(s,o); } B.join(s,me,nick()); return s; }
async function withLib(f){ try{ await lib(); }catch(e){ toast('인터넷 연결을 확인하고 다시 눌러 주세요'); busy(false); return; } f(); }
const busy=b=>['bCreate','bJoin'].forEach(i=>$(i).disabled=b);
function createRoom(){ busy(true); withLib(()=>{ code=String(10000+Math.floor(Math.random()*90000)); solo=false; S=null; creating=now(); seen={}; connect(code); setUrl(code); SS.set('room',code); S=fresh(); commit(); busy(false); }); }
function joinRoom(c){ busy(true); $('invite').hidden=false; $('invite').textContent=`${c} 방에 들어가는 중…`; withLib(()=>{ code=c; solo=false; S=null; creating=0; seen={}; joinT=now();
  const h=SS.get('host'); if(h&&h.code===c&&okState(h.S)&&h.S.host===me){ S=h.S; const p=mine(); if(p){ p.on=true; p.gone=false; } S.dl=S.dl?now()+4000:0; }
  setUrl(c); SS.set('room',c); connect(c); if(S) commit(); busy(false); }); }
function leaveRoom(quiet){ if(S&&!quiet&&net){ if(isHost()) send({k:'act',t:'leave'}); else act('leave'); send({k:'bye'}); }
  const o=net; net=null; if(o) setTimeout(()=>{ try{ sb.removeChannel(o); }catch(e){} },300);
  S=null; code=null; solo=false; creating=0; SS.set('room',null); SS.set('host',null); setUrl(null); $('invite').hidden=true; $('over').hidden=$('hist').hidden=true; view('home'); }
$('bCreate').onclick=()=>{ if(!needNick()){ sfx('tap'); createRoom(); } };
$('fJoin').onsubmit=e=>{ e.preventDefault(); const c=$('codeIn').value.replace(/\D/g,''); if(c.length!==5){ toast('초대코드 숫자 5자리를 적어 주세요'); sfx('no'); return; } if(!needNick()){ sfx('tap'); joinRoom(c); } };
$('bSolo').onclick=()=>{ sfx('tap'); solo=true; code=null; S=fresh(); mine().n=B.clean($('nick').value).slice(0,8)||'나'; B.addBot(S); B.addBot(S); commit(); };
$('bShare').onclick=async()=>{ const u=location.origin+location.pathname+'?room='+code; sfx('tap');
  try{ if(navigator.share){ await navigator.share({title:'깍두기 빙고',text:`빙고 한 판 하자! 초대코드 ${code}`,url:u}); return; } await navigator.clipboard.writeText(u); toast('초대 링크를 복사했어요. 친구에게 붙여넣어 주세요'); }
  catch(e){ if(e&&e.name==='AbortError') return; try{ await navigator.clipboard.writeText(u); toast('초대 링크를 복사했어요'); }catch(_){ toast('친구에게 초대코드를 알려 주세요: '+code); } } };
let askCb=null;
document.querySelectorAll('[data-leave]').forEach(b=>b.onclick=()=>{ if(S&&S.phase==='play'){ $('askT').textContent='지금 나가면 이번 판은 끝나요. 나갈까요?'; $('ask').hidden=false; $('askNo').focus(); askCb=()=>leaveRoom(); } else leaveRoom(); });
$('askNo').onclick=()=>$('ask').hidden=true; $('askYes').onclick=()=>{ $('ask').hidden=true; askCb&&askCb(); };
addEventListener('keydown',e=>{ if(e.key==='Escape'){ $('ask').hidden=true; $('hist').hidden=true; } });

let tt=0; function toast(s){ const t=$('toast'); t.textContent=s; t.classList.add('on'); clearTimeout(tt); tt=setTimeout(()=>t.classList.remove('on'),2600); }
function view(v){ if(document.body.dataset.view!==v){ document.body.dataset.view=v; scrollTo(0,0); } }

/* ================= 그리기 ================= */
let prev=null;
function snap(){ const p=mine(); return {phase:S.phase,round:S.round,n:S.ps.length,called:S.called.length,m:p?p.m:0,lines:p&&p.b?B.lineCount(p.m,S.opt.size):0,turn:S.turn,end:S.end}; }
function setS(s){
  S=s; const a=prev, b=snap(); prev=b;
  if(a){
    if(b.phase==='lobby'&&a.phase==='lobby'&&b.n>a.n) sfx('join');
    if(b.phase==='play'&&a.phase==='fill') sfx('ready');
  }
  $('invite').hidden=true;
  render();
}
function render(){
  if(S.phase==='lobby'){ view('lobby'); lobby(); } else { view('game'); game(); }
  results();
}
/* ---- 대기실 ---- */
const OPT={theme:[['num','숫자'],['animal','동물'],['food','음식'],['words','낱말 직접 넣기'],['topic','주제 빙고']],size:[[3,'3×3'],[4,'4×4'],[5,'5×5']],goal:[1,2,3,4,5].map(n=>[n,n+'줄']),mode:[['turn','돌아가며 부르기'],['draw','자동 추첨']]};
function chips(k,list){ const box=document.querySelector(`[data-o=${k}]`), sig=JSON.stringify(list); if(box.sig!==sig){ box.sig=sig; box.replaceChildren(...list.map(([v,t])=>{ const b=el('button','',t); b.type='button'; b.v=v; b.onclick=()=>{ sfx('tap'); opt({[k]:v}); }; return b; })); }
  for(const b of box.children){ const on=b.v===S.opt[k]; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on); b.disabled=!isHost(); } }
function opt(o){ if(isHost()&&B.setOpt(S,o)){ LS.set('opt',S.opt); commit(); } }
function lobby(){
  const h=isHost(), o=S.opt, c=B.cells(S);
  $('codeBox').hidden=solo; $('soloBox').hidden=!solo; $('codeOut').textContent=code||'';
  $('pCount').textContent=`${S.ps.length}/${B.MAXP}`;
  $('plist').replaceChildren(...S.ps.map(p=>{ const d=el('div','pl'+(p.on?'':' off')); d.innerHTML=pen(col(p)); d.append(el('b','',p.n)); if(p.id===S.host||p.id===me) d.append(el('small','',p.id===me?'나':'방장')); if(p.w) d.append(el('small','',p.w+'승'));
    if(h&&p.id!==me){ const x=el('button','','✕'); x.setAttribute('aria-label',p.n+' 내보내기'); x.onclick=()=>{ sfx('tap'); send({k:'kick',id:p.id}); B.leave(S,p.id); commit(); }; d.append(x); } return d; }));
  if(h&&S.ps.filter(p=>p.bot).length<5&&S.ps.length<B.MAXP){ const a=el('button','pl add','+ 컴퓨터 넣기'); a.onclick=()=>{ sfx('tap'); if(B.addBot(S)) commit(); }; $('plist').append(a); }
  $('opts').classList.toggle('ro',!h);
  chips('theme',OPT.theme); chips('size',OPT.size); chips('goal',OPT.goal.slice(0,o.size)); chips('mode',OPT.mode); chips('range',[1,2,3].map(n=>[n,`1~${c*n}`]));
  chips('sec',B.SPEED[o.mode].map(s=>[s,s+'초'])); $('secT').textContent=o.mode==='turn'?'한 번에 생각할 시간':'몇 초마다 뽑을까요?';
  $('rangeBox').hidden=o.theme!=='num'; $('wordBox').hidden=o.theme!=='words'; $('topicBox').hidden=o.theme!=='topic';
  $('wCount').textContent=o.words.length<c?`${o.words.length}/${c}개`:`${o.words.length}개`; $('wView').textContent=o.words.join(', ')||'방장이 낱말을 적고 있어요';
  if(document.activeElement!==$('words')&&h&&JSON.stringify(B.parseWords($('words').value))!==JSON.stringify(o.words)) $('words').value=o.words.join(', ');
  if(document.activeElement!==$('topic')) $('topic').value=o.topic; $('topic').readOnly=!h;
  const er=B.startErr(S); $('bStart').hidden=!h; $('bStart').disabled=!!er; $('startMsg').textContent=h?(er||''):'방장이 시작하면 바로 시작돼요'; $('startMsg').hidden=h&&!er;
}
const packBtns=(box,f)=>{ for(const k of Object.keys(B.PACKS)){ const b=el('button','',k); b.type='button'; b.onclick=()=>{ sfx('tap'); f(k); }; $(box).append(b); } };
packBtns('wPacks',k=>{ $('words').value=B.PACKS[k].join(', '); opt({words:B.PACKS[k]}); }); packBtns('tPacks',k=>{ $('topic').value=k; opt({topic:k}); });
let wt=0; $('words').oninput=()=>{ clearTimeout(wt); wt=setTimeout(()=>opt({words:B.parseWords($('words').value)}),250); };
$('topic').oninput=()=>opt({topic:$('topic').value});
$('bStart').onclick=()=>{ if(!isHost()) return; clearTimeout(wt); if(S.opt.theme==='words') B.setOpt(S,{words:B.parseWords($('words').value)}); B.start(S); sfx('ready'); commit(); };

/* ---- 공책 ---- */
const PATHS=['M50 13C78 8 92 30 88 54C84 82 58 92 36 86C12 78 8 48 20 28C30 12 56 6 76 20','M18 28L82 17L20 46L86 37L16 65L84 57L26 84L80 77','M20 21C40 42 60 59 82 80M80 19C62 40 42 59 19 82','M52 11C24 12 8 36 14 58C22 86 56 94 76 78C96 60 90 26 66 15C54 9 40 12 30 20'];
const pic=()=>S.opt.theme==='animal'?B.ANIMALS:S.opt.theme==='food'?B.FOODS:null;
function face(c,w){ c.replaceChildren(); const L=[...w].length, m=pic(); let k;
  if(m&&m[w]){ c.classList.add('pic'); c.append(el('span','em',m[w]),el('span','',w)); k=L<=3?.21:L===4?.19:.16; }
  else { c.classList.remove('pic'); c.append(el('span','',w)); k=L<=2?.46:L===3?.33:L===4?.25:Math.min(.29,.95/Math.ceil(L/2)); }
  c.style.setProperty('--k',k); }
let draft=null, dKey='', sel=-1, gKey='', shown=0, opti=0, pend=0, strikes='', lastCall=0;
function buildGrid(g,words,click){ const n=S.opt.size; g.style.setProperty('--n',n); g.replaceChildren(...words.map((w,i)=>{ const c=el('button','cell'); c.type='button'; face(c,w); if(click) c.onclick=()=>click(i,c); else c.tabIndex=-1; return c; })); }
function markSvg(i,fresh){ const s=document.createElementNS('http://www.w3.org/2000/svg','svg'); s.setAttribute('viewBox','0 0 100 100'); const d=PATHS[(i*7+S.round)%PATHS.length]; s.innerHTML=d.split('M').filter(Boolean).map(x=>`<path pathLength="100" d="M${x}"/>`).join(''); return s; }
function paintMarks(g,m,animate){ [...g.children].forEach((c,i)=>{ const on=!!(m>>i&1), has=!!c.querySelector('svg'); if(on&&!has){ c.append(markSvg(i)); c.classList.toggle('fresh',animate); c.setAttribute('aria-pressed','true'); } }); }
function strike(m,animate){ const n=S.opt.size, d=B.doneLines(m,n), key=d.join(); if(key===strikes) return; const old=new Set(strikes?strikes.split(','):[]); strikes=key; const u=100/n;
  $('strike').innerHTML=d.map(k=>{ const l=B.linesOf(n)[k], a=l[0], b=l[n-1]; let x1=(a%n+.5)*u,y1=((a/n|0)+.5)*u,x2=(b%n+.5)*u,y2=((b/n|0)+.5)*u; const dx=Math.sign(x2-x1)*u*.38, dy=Math.sign(y2-y1)*u*.38; x1-=dx;y1-=dy;x2+=dx;y2+=dy; const w=(k%2?1:-1)*1.6; return `<path pathLength="100" class="${animate&&!old.has(String(k))?'fresh':''}" d="M${x1} ${y1}Q${(x1+x2)/2+(dy?w:0)} ${(y1+y2)/2+(dx?w:0)} ${x2} ${y2}"/>`; }).join(''); }
function mini(p){ const n=S.opt.size, d=el('div','mini'); d.style.cssText=`grid-template-columns:repeat(${n},1fr);--c:${col(p)}`; for(let i=0;i<n*n;i++) d.append(el('i',p.m>>i&1?'k':'')); return d; }
const setNow=(w,idle)=>{ const n=$('now'), key=(idle?'i':'w')+w; if(n.key===key) return; n.key=key; n.replaceChildren(); const m=pic(); if(!idle&&m&&m[w]) n.append(el('span','em',m[w])); n.append(el('span','',w)); n.className='now new'+(idle?' idle':'')+([...w].length>5?' long':''); setTimeout(()=>n.classList.remove('new'),460); };
function game(){
  const p=mine(), fill=S.phase==='fill', n=S.opt.size, c=n*n;
  document.body.style.setProperty('--me',p?col(p):COL[0]);
  $('fillBar').hidden=!fill; $('playBar').hidden=fill;
  $('bSnd').innerHTML=snd?ICO.snd:ICO.mute; $('bSnd').classList.toggle('no',!snd); $('bVoice').innerHTML=ICO.voice; $('bVoice').classList.toggle('no',!voice||!snd);
  const rv=$('rivals'), sx=rv.scrollLeft;
  rv.replaceChildren(...S.ps.filter(q=>q.id!==me&&!q.gone).map(q=>{ const d=el('div','rv'+(S.turn===q.id?' turn':'')+(q.on?'':' off')); d.style.setProperty('--c',col(q)); if(q.b||fill) d.append(mini(q)); const t=el('div'); t.append(el('b','',q.n)); const L=q.b?B.lineCount(q.m,n):0;
    let s; if(!q.on) s='자리 비움'; else if(fill) s=q.rdy?'준비 완료':'적는 중'; else if(!q.b) s='구경 중'; else if(q.r&&(S.phase!=='over'||q.bg)) s='빙고!'; else { const g=S.opt.goal-L; s=g<=0?'빙고 직전!':g===1&&S.opt.goal>1&&L?'1줄 남음':L+'줄'; if(g<=1&&L) d.classList.add('near'); }
    t.append(el('small','',s)); d.append(t); return d; })); rv.scrollLeft=sx;
  if(fill) return fillView(p,c);
  /* ---- 진행 ---- */
  const g=$('grid'), key=S.round+'|play|'+(p&&p.b?p.b.join('|'):'x')+n;
  if(gKey!==key){ gKey=key; opti=0; pend=0; strikes=''; $('strike').innerHTML=''; shown=0; sel=-1;
    if(p&&p.b) buildGrid(g,p.b,tapCell); else { g.replaceChildren(); g.style.setProperty('--n',1); g.append(el('p','cell','')); face(g.firstChild,'다음 판에 함께해요'); g.firstChild.style.setProperty('--k',.09); }
    if(p) paintMarks(g,p.m,false); shown=S.called.length; }
  if(S.called.length>shown){ shown=S.called.length; pend=0; const w=S.called[shown-1].w; sfx('call'); say(w); }
  const last=S.called[S.called.length-1];
  if(p&&p.b){ const lw=last&&B.norm(last.w); [...g.children].forEach((x,i)=>x.classList.toggle('last',S.opt.mode==='turn'&&!!last&&B.norm(p.b[i])===lw));
    const before=g.querySelectorAll('svg').length, m=p.m|opti; paintMarks(g,m,true); if(g.querySelectorAll('svg').length>before) setTimeout(()=>sfx('mark'),S.opt.mode==='turn'?180:0);
    const ol=strikes?strikes.split(',').length:0; strike(m,true); if((strikes?strikes.split(',').length:0)>ol) setTimeout(()=>{ sfx('line'); try{ navigator.vibrate&&navigator.vibrate(60); }catch(e){} },350); }
  const myT=S.turn===me&&!S.end, tp=B.P(S,S.turn), wh=$('who'); g.classList.toggle('mine',myT);
  if(last) setNow(last.w); else setNow(S.opt.mode==='turn'?'시작!':'곧 뽑아요',true);
  let t; if(S.end){ const w=S.ps.filter(q=>q.r).sort((a,b)=>a.r-b.r)[0]; t=w?`${w.id===me?'내가':w.n} 빙고!`:''; if(w&&w.id!==me&&p&&p.b&&!p.r&&B.lineCount(p.m,n)>=S.opt.goal) t+=' 나도 얼른 눌러요!'; }
  else if(S.opt.mode==='draw') t=last?(p&&p.b?'내 공책에서 찾아 눌러요':'추첨 중'):'잠시 뒤 시작해요';
  else t=myT?'내 차례! 지울 칸을 골라요':tp?`${tp.n} 차례`:'부를 게 없어요. 빙고를 외쳐요!';
  if(wh.textContent!==t){ wh.textContent=t; wh.className='who'; if(myT){ void wh.offsetWidth; wh.className='who me'; sfx('turn'); } }
  $('bHist').innerHTML=''; $('bHist').append(el('b','',S.called.length+'개'),' 부른 것');
  const L=p&&p.b?B.lineCount(p.m,n):0, G=S.opt.goal, b=$('bBingo'), go=p&&p.b&&!p.r&&L>=G; b.disabled=!go; b.classList.toggle('go',!!go);
  if(go) b.textContent='빙고!'; else if(p&&p.r&&(S.phase!=='over'||p.bg)) b.textContent='빙고 외쳤어요!'; else if(!p||!p.b) b.textContent='구경 중이에요'; else { const d=el('span','dots'); for(let i=0;i<G;i++) d.append(el('i',i<L?'k':'')); b.replaceChildren(d,`${L}/${G}줄`); }
  if(!$('hist').hidden) histList();
}
function shake(c){ c.classList.remove('no'); void c.offsetWidth; c.classList.add('no'); sfx('no'); }
function tapCell(i,c){
  const p=mine(); if(!p||!p.b||S.phase!=='play'||S.end) return; const w=p.b[i], k=B.norm(w), called=S.called.some(x=>B.norm(x.w)===k);
  if(S.opt.mode==='turn'){
    if(p.m>>i&1) return; if(S.turn!==me){ shake(c); const q=B.P(S,S.turn); if(q) toast(`지금은 ${q.n} 차례예요`); return; }
    if(now()-pend<2500) return; pend=isHost()?0:now(); c.classList.add('last'); act('call',w);
  } else { if((p.m|opti)>>i&1) return; if(!called){ shake(c); return; }
    if(!isHost()){ opti|=1<<i; const r=S.round; setTimeout(()=>{ const q=mine(); if(S&&S.round===r&&S.phase==='play'&&q&&!(q.m>>i&1)) act('mark',i); },2500); } act('mark',i); if(!isHost()) game(); }
}
$('bBingo').onclick=()=>{ act('bingo'); sfx('tap'); };
function histList(){ $('histList').replaceChildren(...S.called.slice().reverse().map(x=>{ const m=pic(), s=el('span','',(m&&m[x.w]?m[x.w]+' ':'')+x.w), q=B.P(S,x.by); if(q) s.style.setProperty('--c',col(q)); return s; })); if(!S.called.length) $('histList').append(el('p','','아직 없어요')); }
$('bHist').onclick=()=>{ sfx('tap'); histList(); $('hist').hidden=false; }; $('bHistX').onclick=()=>$('hist').hidden=true;
$('hist').onclick=e=>{ if(e.target===$('hist')) $('hist').hidden=true; };

/* ---- 칸 채우기 ---- */
function fillView(p,c){
  const topic=S.opt.theme==='topic', key=S.round+'|'+c+(p?'':'x');
  if(dKey!==key||!draft){ dKey=key; sel=-1; draft=p&&p.b?p.b.slice():Array(c).fill(''); gKey=''; }
  const rdy=!!(p&&p.rdy), g=$('grid'), gk='fill|'+key+draft.join('|');
  g.classList.remove('mine'); $('strike').innerHTML=''; strikes='';
  if(gKey!==gk){ gKey=gk; buildGrid(g,draft,tapFill); }
  const done=draft.filter(Boolean).length; let nx=sel>=0?sel:draft.indexOf('');
  [...g.children].forEach((x,i)=>{ x.classList.toggle('sel',!rdy&&(i===sel||(topic&&i===nx))); });
  setNow(topic?S.opt.topic:rdy?'준비 완료':'칸을 배치해요',true);
  const hs=S.ps.filter(q=>!q.bot&&!q.gone&&q.on), rn=hs.filter(q=>q.rdy).length;
  $('who').className='who'; $('who').textContent=hs.length>1?`${rn}/${hs.length}명 준비`:`${S.opt.goal}줄이면 빙고`;
  const hasPack=topic&&B.PACKS[S.opt.topic];
  $('fWord').hidden=!topic||rdy; $('wordIn').placeholder=nx>=0?`${S.opt.topic} 적기 (${done}/${c})`:'고칠 칸을 눌러요';
  $('fillMsg').textContent=rdy?'다른 사람을 기다리고 있어요':topic?(done<c?`${c-done}칸 더 적어요`:'다 적었어요! 칸을 누르면 고칠 수 있어요'):sel>=0?'바꿀 칸을 하나 더 눌러요':'두 칸을 누르면 자리를 바꿔요';
  $('bMix').textContent=hasPack&&done<c?'나머지 채워 줘':'섞기'; $('bMix').disabled=rdy||(topic&&!hasPack&&done<2);
  $('bReady').textContent=rdy?'다시 고치기':'준비 완료'; $('bReady').disabled=!rdy&&done<c;
  $('bForce').hidden=!(isHost()&&rdy&&rn<hs.length);
}
function tapFill(i){ const p=mine(); if(!p||p.rdy) return; sfx('tap');
  if(S.opt.theme==='topic'){ sel=i; $('wordIn').value=draft[i]; $('wordIn').focus(); game(); return; }
  if(sel<0) sel=i; else { if(sel!==i) [draft[sel],draft[i]]=[draft[i],draft[sel]]; sel=-1; } game(); }
$('fWord').onsubmit=e=>{ e.preventDefault(); const list=$('wordIn').value.split(/[,，、\n]+/).map(B.clean).filter(Boolean); if(!list.length||!draft) return; let dup='';
  for(const w of list){ const i=sel>=0?sel:draft.indexOf(''); if(i<0) break; if(draft.some((x,j)=>j!==i&&B.norm(x)===B.norm(w))){ dup=w; continue; } draft[i]=w; sel=-1; }
  $('wordIn').value=''; if(dup){ toast('이미 적은 낱말이에요: '+dup); sfx('no'); } else sfx('mark'); game(); if(draft.includes('')) $('wordIn').focus(); else $('wordIn').blur(); };
$('bMix').onclick=()=>{ sfx('tap'); sel=-1; const pk=S.opt.theme==='topic'&&B.PACKS[S.opt.topic];
  if(pk&&draft.includes('')){ const have=new Set(draft.map(B.norm)), r=B.shuffle(pk.filter(w=>!have.has(B.norm(w)))); draft=draft.map(w=>w||r.pop()||''); } else draft=B.shuffle(draft.filter(Boolean)).concat(draft.filter(w=>!w)); game(); };
$('bReady').onclick=()=>{ const p=mine(); if(!p) return; sfx('tap'); sel=-1; if(p.rdy) act('unready'); else act('ready',draft); };
$('bForce').onclick=()=>{ if(isHost()&&B.begin(S,now())) commit(); };

/* ---- 결과 ---- */
let ovKey='', peek=null;
function results(){
  const o=S.phase==='over'; if(!o){ if(!$('over').hidden) $('over').hidden=true; ovKey=''; if(S.end&&!fxDone){ fxDone=true; sfx('bingo'); const w=S.ps.find(p=>p.r===1); if(w) confetti(col(w)); } if(!S.end) fxDone=false; return; }
  const a=S.ps.filter(p=>p.b).sort((x,y)=>x.r-y.r), k=S.round+'|'+peek+isHost();
  if(ovKey!==k){ const first=!ovKey.startsWith(S.round+'|'); if(first){ peek=null; $('hist').hidden=$('ask').hidden=true; } ovKey=S.round+'|'+peek+isHost();
    const w=a.filter(p=>p.r===1), T=w.length>1?'공동 1등!':w[0]?(w[0].id===me?'내가 1등!':w[0].n+' 1등!'):'끝!'; $('ovT').textContent=T;
    $('ovList').replaceChildren(...a.flatMap((p,i)=>{ const b=el('button','rk'+(p.r===1?' first':'')); b.type='button'; b.style.animationDelay=first?i*60+'ms':'0s'; b.append(el('span','no1',p.r+'등')); const t=el('div','t',p.n+(p.id===me?' (나)':'')); t.append(el('small','',`${p.bg?'빙고! ':''}${B.lineCount(p.m,S.opt.size)}줄 · ${B.bits(p.m)}칸 · ${p.w}승`)); b.append(t,mini(p)); b.setAttribute('aria-expanded',peek===p.id); b.onclick=()=>{ peek=peek===p.id?null:p.id; sfx('tap'); results(); };
      if(peek!==p.id) return [b]; const d=el('div','big-mini'), g=el('div','grid'); d.style.setProperty('--me',col(p)); buildGrid(g,p.b,null); paintMarks(g,p.m,false); d.append(g); return [b,d]; })); }
  $('ovBtns').hidden=!isHost(); $('ovMsg').textContent=isHost()?'':'방장이 다음 판을 시작하면 이어져요'; $('over').hidden=false;
}
let fxDone=false;
$('bAgain').onclick=()=>{ if(isHost()){ sfx('ready'); B.start(S); commit(); } }; $('bLobby').onclick=()=>{ if(isHost()){ sfx('tap'); B.toLobby(S); commit(); } };
function confetti(c){ const f=$('fx'); f.replaceChildren(); for(let i=0;i<46;i++){ const s=el('i'); s.style.cssText=`left:${Math.random()*100}%;background:${[c,'#ffcb3d','#fff','#74b893'][i%4]};--t:${2+Math.random()*1.8}s;--x:${Math.random()*120-60}px;--r:${Math.random()*900-450}deg;animation-delay:${Math.random()*.5}s`; f.append(s); } setTimeout(()=>f.replaceChildren(),4800); }

/* ---- 시계 ---- */
let lastTick=-1;
function clock(){ if(!S||S.phase!=='play'){ $('bar').style.transform='scaleX(0)'; return; } const total=(S.end?4:S.opt.sec)*1000, l=Math.max(0,S.dl-now()), tp=B.P(S,S.turn), on=!(tp&&tp.bot); $('bar').style.transform=`scaleX(${on?Math.min(1,l/total):0})`;
  const my=S.turn===me&&!S.end, s=Math.ceil(l/1000); $('bar').parentNode.classList.toggle('hot',my&&s<=5); if(my&&s<=5&&s>0&&s!==lastTick){ lastTick=s; sfx('tick'); } if(!my) lastTick=-1; }

const ICO={snd:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 9q3 3 0 6M18.5 6.5q5.500 5.500 0 11"/></svg>',mute:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 9l6 6M22 9l-6 6"/></svg>',voice:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 5h18v11H11l-5 4v-4H3z"/><path d="M8 10.500h8" stroke-linecap="round"/></svg>'};
$('bSnd').onclick=()=>{ snd=!snd; LS.set('snd',snd); if(!snd) try{ speechSynthesis.cancel(); }catch(e){} game(); sfx('tap'); toast(snd?'소리를 켰어요':'소리를 껐어요'); };
$('bVoice').onclick=()=>{ voice=!voice; LS.set('voice',voice); game(); toast(voice?'부른 것을 읽어 줘요':'읽어 주기를 껐어요'); };

/* ---- 시작 ---- */
lastLoop=now();
const q=(new URLSearchParams(location.search).get('room')||'').replace(/\D/g,'').slice(0,5), rs=SS.get('room');
if(q.length===5){ $('codeIn').value=q;
  if(rs===q&&B.clean($('nick').value)) joinRoom(q);
  else { $('invite').hidden=false; $('invite').textContent=`초대받은 방 ${q}`; $('bJoin').classList.add('red'); $('bCreate').classList.remove('red'); if(!$('nick').value) $('nick').focus(); }
}
})();
