// 몽글이와 친구들의 윷놀이 — 컴퓨터 대결 · 한 화면 · 온라인(초대코드)
(() => {
const $ = id => document.getElementById(id);
const T = [
  {nm:'몽글이', col:'#d8463b', img:'img/c0.webp'},
  {nm:'퐁당이', col:'#2f6fb3', img:'img/c1.webp'},
  {nm:'말랑이', col:'#8a5cc7', img:'img/c2.webp'},
  {nm:'귤이',   col:'#e9801f', img:'img/c3.webp'},
];
const RN = {'-1':'빽도',1:'도',2:'개',3:'걸',4:'윷',5:'모'};
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const STEP_MS = 560;                       // 한 칸 이동 시간
const wait = ms => new Promise(r => setTimeout(r, RM ? Math.min(ms, 60) : ms));
const clone = o => JSON.parse(JSON.stringify(o));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- 윷판 좌표 ---------- */
const P = {}, A = 560, Z = 40, C = 300;
P[0]=[A,A]; for(let i=1;i<5;i++)P[i]=[A,A-(A-Z)*i/5]; P[5]=[A,Z];
for(let i=6;i<10;i++)P[i]=[A-(A-Z)*(i-5)/5,Z]; P[10]=[Z,Z];
for(let i=11;i<15;i++)P[i]=[Z,Z+(A-Z)*(i-10)/5]; P[15]=[Z,A];
for(let i=16;i<20;i++)P[i]=[Z+(A-Z)*(i-15)/5,A];
const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
P[22]=[C,C]; P[20]=lerp(P[5],P[22],1/3); P[21]=lerp(P[5],P[22],2/3); P[23]=lerp(P[22],P[15],1/3); P[24]=lerp(P[22],P[15],2/3);
P[25]=lerp(P[10],P[22],1/3); P[26]=lerp(P[10],P[22],2/3); P[27]=lerp(P[22],P[0],1/3); P[28]=lerp(P[22],P[0],2/3);
const HOME = [A, A+80];
const SUC = {20:21,21:22,23:24,24:15,25:26,26:22,27:28,28:0};
const DIST = {0:.5,5:6,10:6,20:8,21:7,22:3,23:7,24:6,25:5,26:4,27:2,28:1};
for(let i=1;i<20;i++) if(DIST[i]==null) DIST[i] = i<5 ? 20-i : i<10 ? (10-i)+6 : 20-i;

/* ---------- 규칙 ---------- */
function fresh(n, np, extra){
  return Object.assign({n, np, turn:0, pcs:Array.from({length:np},()=>Array.from({length:n},()=>({node:null,via:null,done:false}))),
    queue:[], canThrow:true, last:null, lastTeam:0, msg:`${T[0].nm} 팀부터 윷을 던져요!`, win:null, rev:0, ai:[], seats:[], names:[], started:true}, extra||{});
}
function stepF(node, via, r){
  let n = node===null ? 'S' : node, v = via; const path = [];
  for(let k=1;k<=r;k++){
    const first = k===1;
    if(n==='S'){ n=1; path.push(n); continue; }
    if(n===0) return {fin:true, path};
    if(first && n===5){ n=20; v='A'; }
    else if(first && n===10){ n=25; v='B'; }
    else if(n===22){ if(first || v==='B'){ n=27; v='B'; } else n=23; }
    else if(SUC[n]!=null){ n=SUC[n]; if(n===15) v=null; }
    else n = n+1===20 ? 0 : n+1;
    path.push(n);
    if(n===0) return {fin:true, path};
  }
  return {node:n, via:v, path};
}
function stepB(node, via){
  const m={20:[5,null],21:[20,'A'],23:[22,'A'],24:[23,'A'],25:[10,null],26:[25,'B'],27:[22,'B'],28:[27,'B']};
  let to;
  if(node===22) to = via==='B' ? {node:26,via:'B'} : {node:21,via:'A'};
  else if(m[node]) to = {node:m[node][0], via:m[node][1]};
  else if(node===0) to = {node:19, via:null};
  else to = {node:node-1, via:null};
  to.path=[to.node]; return to;
}
const groups=(G,t)=>{const g={};G.pcs[t].forEach((p,i)=>{if(!p.done&&p.node!==null)(g[p.node]??=[]).push(i)});return g};
function options(G,t,r){
  const o=[], g=groups(G,t);
  for(const k in g){ const p=G.pcs[t][g[k][0]]; o.push({node:+k, idx:g[k], to: r<0 ? stepB(p.node,p.via) : stepF(p.node,p.via,r)}); }
  if(r>0){ const i=G.pcs[t].findIndex(p=>!p.done&&p.node===null); if(i>=0) o.push({node:null, idx:[i], to:stepF(null,null,r)}); }
  return o;
}
const anyMove = G => G.queue.some(r => options(G,G.turn,r).length);
function endTurn(G){ G.turn=(G.turn+1)%G.np; G.canThrow=true; G.queue=[]; G.msg=(G.msg?G.msg+' → ':'')+`${T[G.turn].nm} 팀 차례`; }
function settle(G){
  if(G.canThrow) return;
  if(!anyMove(G)){ if(G.queue.length) G.msg=`움직일 말이 없어요 (${G.queue.map(r=>RN[r]).join(', ')} 무효)`; G.queue=[]; endTurn(G); return; }
  G.queue = G.queue.filter(r => options(G,G.turn,r).length);
  if(!G.msg) G.msg='말을 눌러 갈 곳을 확인하세요';
}
function doThrow(G){
  const st=[0,1,2,3].map(()=>Math.random()<.6?1:0);
  const f=st.reduce((a,b)=>a+b,0);
  let r = f===0 ? 5 : f; if(f===1 && st[0]===1) r=-1;
  G.sticks=st; G.last=r; G.lastTeam=G.turn; G.queue.push(r);
  G.canThrow = r===4 || r===5;
  G.msg = G.canThrow ? `${RN[r]}! 한 번 더 던져요` : '';
  const ev={type:'throw', team:G.turn, r, sticks:st};
  settle(G); return ev;
}
function doMove(G, qi, opt){
  const t=G.turn, r=G.queue[qi];
  G.queue.splice(qi,1);
  const caught=[];
  opt.idx.forEach(i=>{const p=G.pcs[t][i]; if(opt.to.fin){p.done=true;p.node=null;p.via=null} else {p.node=opt.to.node;p.via=opt.to.via}});
  if(!opt.to.fin) G.pcs.forEach((arr,o)=>{ if(o===t) return; arr.forEach(p=>{ if(!p.done&&p.node===opt.to.node){ p.node=null; p.via=null; if(!caught.includes(o)) caught.push(o); } }); });
  const g = opt.idx.length>1 ? `${opt.idx.length}동이 업고 ` : '';
  G.msg = opt.to.fin ? `${g}말이 나갔어요!` : caught.length ? `${caught.map(o=>T[o].nm).join('·')} 말을 잡았어요! 한 번 더!` : `${g}${RN[r]}!`;
  if(!opt.to.fin && !caught.length){ const own=G.pcs[t].filter(p=>!p.done&&p.node===opt.to.node).length; if(own>opt.idx.length) G.msg+=` 업었다 (${own}동)`; }
  const ev={type:'move', team:t, from:opt.node, count:opt.idx.length, path:opt.to.path, fin:!!opt.to.fin, caught, to:opt.to.node};
  if(caught.length) G.canThrow=true;
  if(G.pcs[t].every(p=>p.done)){ G.win=t; G.queue=[]; return ev; }
  if(G.canThrow) return ev;
  if(!G.queue.length){ endTurn(G); return ev; }
  settle(G); return ev;
}

/* ---------- 상태 ---------- */
let mode='ai', npSet=2, nSet=4;
let G=fresh(4,2,{ai:[false,true]}), V=G, sel=null, busy=false, animQ=[];
// online
let sb=null, ch=null, me=null, code=null, joinedAt=0, present=[], isHost=false, gotState=false, skipT=null;
// 탭마다 다른 참가자 ID (새로고침해도 유지)
try{ me=sessionStorage.getItem('yut-me'); if(!me){ me='p'+Math.random().toString(36).slice(2,10); sessionStorage.setItem('yut-me',me); } }catch(e){ me='p'+Math.random().toString(36).slice(2,10); }
const mySeat = () => V.seats ? V.seats.indexOf(me) : -1;
const humanTurn = () => {
  if(V.win!=null || !V.started) return false;
  if(mode==='local') return true;
  if(mode==='ai') return !V.ai[V.turn];
  return mode==='on' && !!ch && V.seats[V.turn]===me;
};
const canAct = () => !busy && animQ.length===0 && humanTurn();

function act(fn){
  const g=clone(G), ev=fn(g); g.rev=(G.rev||0)+1; sel=null;
  if(mode==='on') send(g, ev);
  enqueue(g, ev);
}
function enqueue(g, ev){ G=g; animQ.push([g,ev]); if(!busy) drain(); }
async function drain(){
  busy=true;
  while(animQ.length){ const [g,ev]=animQ.shift(); await play(ev); V=g; render(); }
  busy=false; render(); saveLocal(); aiTick(); hostWatch();
}
async function play(ev){
  if(!ev) return;
  if(ev.type==='throw') await tossAnim(ev);
  else if(ev.type==='move') await flyPiece(ev);
}

/* ---------- 윷 던지기 애니메이션 (윷판 위) ---------- */
async function tossAnim(ev){
  const mat=$('mat'), toss=$('toss'), word=$('word');
  mat.querySelectorAll('.tstick').forEach(e=>e.remove());
  word.className='word'; word.textContent=RN[ev.r]+'!'; word.style.setProperty('--c',T[ev.team].col);
  $('msg').textContent=`${T[ev.team].nm} 팀이 윷을 던져요…`; $('res').innerHTML='&nbsp;';
  toss.classList.add('show');
  const anims=[];
  ev.sticks.forEach((s,i)=>{
    const el=document.createElement('div'); el.className='tstick';
    el.innerHTML=`<div class="flip"><i class="f">${i===0?'<b>✕</b>':''}</i><i class="r"></i></div>`;
    mat.appendChild(el);
    const fx=(i-1.5)*44+(Math.random()*10-5), fy=Math.random()*14-7, fr=Math.random()*16-8;
    const sx=(Math.random()*160-80), r0=Math.random()*90-45, r1=Math.random()*360-180;
    const dur=RM?1:2200+i*150;            // 윷이 날아가 떨어지는 시간
    anims.push(el.animate([
      {transform:`translate(${sx}px,330px) rotate(${r0}deg) scale(.9)`},
      {transform:`translate(${(sx+fx)/2}px,-170px) rotate(${r1}deg) scale(1.25)`,offset:.48},
      {transform:`translate(${fx}px,${fy+14}px) rotate(${fr+8}deg) scale(1)`,offset:.86},
      {transform:`translate(${fx}px,${fy}px) rotate(${fr}deg) scale(1)`}
    ],{duration:dur,easing:'cubic-bezier(.25,.6,.35,1)',fill:'forwards'}).finished);
    const spins=(3+Math.floor(Math.random()*2))*360+(s?0:180);
    el.firstElementChild.animate([{transform:'rotateX(0deg)'},{transform:`rotateX(${spins}deg)`}],{duration:dur*.86,easing:'cubic-bezier(.2,.5,.4,1)',fill:'forwards'});
  });
  await Promise.all(anims).catch(()=>{});
  word.classList.add('on');
  const res=$('res'); res.textContent=RN[ev.r]+'!'; res.style.color=T[ev.team].col;
  await wait(2600);                      // 결과를 보여 주는 시간
  toss.classList.remove('show'); await wait(700);
  word.classList.remove('on');
}

/* ---------- 말 이동 애니메이션 ---------- */
async function flyPiece(ev){
  render({hideTeam:ev.team, hideNode:ev.from, hideCount:ev.count});
  const layer=sv.querySelector('#fly');
  const start=ev.from===null?HOME:P[ev.from];
  const g=document.createElementNS(NS,'g'); g.setAttribute('class','flyer');
  g.innerHTML=pieceInner(ev.team,ev.count,false);
  layer.appendChild(g);
  const tr=p=>`translate(${p[0]}px,${p[1]}px)`;
  g.style.transform=tr(start);
  let cur=start; const inner=g.firstElementChild;
  for(const n of ev.path){
    const to=P[n], d=RM?1:STEP_MS;
    const a=g.animate([{transform:tr(cur)},{transform:tr(to)}],{duration:d,easing:'ease-in-out',fill:'forwards'});
    inner.animate([{transform:'translateY(0) scale(1)'},{transform:'translateY(-30px) scale(1.14)'},{transform:'translateY(0) scale(1,.9)'},{transform:'translateY(0) scale(1)'}],{duration:d,easing:'ease-out'});
    await a.finished.catch(()=>{}); cur=to; await wait(130);
  }
  if(ev.caught && ev.caught.length){
    const t=document.createElementNS(NS,'text'); t.setAttribute('x',cur[0]); t.setAttribute('y',cur[1]-52); t.setAttribute('text-anchor','middle');
    t.setAttribute('font-family','Jua'); t.setAttribute('font-size','32'); t.setAttribute('fill',T[ev.team].col); t.setAttribute('stroke','#fff'); t.setAttribute('stroke-width','5'); t.setAttribute('paint-order','stroke'); t.textContent='잡았다!';
    layer.appendChild(t);
    sv.querySelectorAll(`.pc[data-n="${ev.to}"]`).forEach(v=>{ if(+v.dataset.t!==ev.team) v.animate([{opacity:1,transform:v.style.transform},{opacity:0,transform:tr(HOME)}],{duration:RM?1:800,fill:'forwards'}); });
    await wait(1000);
  }
  if(ev.fin){ g.animate([{opacity:1,transform:tr(cur)},{opacity:0,transform:tr([cur[0],cur[1]+40])}],{duration:RM?1:500,fill:'forwards'}); await wait(520); }
  await wait(200);
}

/* ---------- 컴퓨터 ---------- */
let aiT=null;
function aiTick(){
  clearTimeout(aiT);
  if(mode!=='ai' || V.win!=null || busy || !V.ai[V.turn]) return;
  aiT=setTimeout(async ()=>{
    if(mode!=='ai' || V.win!=null || busy || !V.ai[V.turn]) return;
    const t=G.turn;
    if(G.canThrow){ act(doThrow); return; }
    let best=null;
    G.queue.forEach((r,qi)=>options(G,t,r).forEach(o=>{
      const before=o.node===null?20:DIST[o.node];
      let sc=o.to.fin?60:(before-DIST[o.to.node])*3;
      if(!o.to.fin){
        if(G.pcs.some((a,k)=>k!==t&&a.some(p=>!p.done&&p.node===o.to.node))) sc+=80;
        if(G.pcs[t].some(p=>!p.done&&p.node===o.to.node)) sc+=6;
      }
      if(r<0) sc-=4; sc+=Math.random();
      if(!best||sc>best.sc) best={sc,qi,o};
    }));
    if(!best) return;
    sel=best.o.node===null?'new':best.o.node; render(null,true);
    await wait(1000);
    act(g=>doMove(g,best.qi,options(g,t,g.queue[best.qi]).find(x=>x.node===best.o.node)));
  }, G.canThrow?1000:700);
}

/* ---------- 그리기 ---------- */
const sv=$('b'), NS='http://www.w3.org/2000/svg';
function drawBoard(){
  const L=(a,b)=>`<line x1="${P[a][0]}" y1="${P[a][1]}" x2="${P[b][0]}" y2="${P[b][1]}"/>`;
  let h=`<defs><pattern id="hj" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="var(--paper)"/><path d="M0 40L40 0" stroke="var(--line)" stroke-opacity=".08"/></pattern></defs>
  <rect x="6" y="6" width="588" height="588" rx="30" fill="url(#hj)" stroke="var(--line)" stroke-width="4"/>
  <g stroke="var(--line)" stroke-width="5" stroke-linecap="round">${L(0,5)}${L(5,10)}${L(10,15)}${L(15,0)}${L(5,15)}${L(10,0)}</g><g>`;
  for(let i=0;i<=28;i++){ const big=[0,5,10,15,22].includes(i);
    h+=`<circle cx="${P[i][0]}" cy="${P[i][1]}" r="${big?24:15}" fill="${big?'var(--gold)':'var(--paper)'}" stroke="var(--line)" stroke-width="4"/>`; }
  h+=`</g><text x="${A-60}" y="${A-36}" text-anchor="middle" font-family="Jua" font-size="16" fill="var(--mute)">출발·도착</text>
  <g id="pcs"></g><g id="dsts"></g><g id="fly"></g>`;
  sv.innerHTML=h;
}
const pieceInner=(k,c,ring)=>`<g>${ring?`<circle class="ring" r="36" fill="var(--gold)" opacity=".6"/>`:''}<circle r="27" fill="${T[k].col}" opacity=".2"/><image href="${T[k].img}" x="-32" y="-38" width="64" height="64"/>${c>1?`<circle cx="22" cy="-26" r="12" fill="${T[k].col}" stroke="#fff" stroke-width="3"/><text x="22" y="-21" text-anchor="middle" fill="#fff" font-family="Jua" font-size="15">${c}</text>`:''}</g>`;
function movables(force){
  const m={}; if(V.canThrow || (!humanTurn() && !force)) return m;
  V.queue.forEach((r,qi)=>options(V,V.turn,r).forEach(o=>{ const k=o.node===null?'new':o.node; (m[k]??=[]).push({qi,r,to:o.to}); }));
  return m;
}
function render(hide, aiShow){
  const t=V.turn, mv=(canAct()||aiShow)?movables(aiShow):{};
  // 팀 카드
  let th='';
  for(let k=0;k<V.np;k++){
    let w=V.pcs[k].filter(p=>!p.done&&p.node===null).length; const fin=V.pcs[k].filter(p=>p.done).length;
    if(hide&&hide.hideTeam===k&&hide.hideNode===null) w--;
    const can=k===t&&mv.new&&!hide;
    const who = mode==='on' ? (V.names[k]||'') : mode==='ai' ? (V.ai[k]?'컴퓨터':'나') : '';
    th+=`<div class="team${k===t&&V.win==null&&V.started?' act':''}" style="--c:${T[k].col}"><div class="nm"><img src="${T[k].img}" alt=""><span>${T[k].nm} 팀${who?`<span class="who">${esc(who)}</span>`:''}</span>${mode==='on'&&V.seats[k]===me?'<span class="me">나</span>':''}</div>
      <div class="tray" data-team="${k}">${Array.from({length:Math.max(0,w)},(_,i)=>`<img src="${T[k].img}" alt="기다리는 말" class="${can&&i===0?(sel==='new'?'sel':'can'):''}" ${can&&i===0?'data-new="1" role="button" tabindex="0"':''}>`).join('')}<span class="fin">나간 말 ${fin}/${V.n}</span></div></div>`;
  }
  $('teams').innerHTML=th;
  // 말
  const all=[];
  for(let k=0;k<V.np;k++){ const g=groups(V,k); for(const n in g){ let c=g[n].length; if(hide&&hide.hideTeam===k&&hide.hideNode===+n) c-=hide.hideCount; if(c>0) all.push({n:+n,k,c}); } }
  sv.querySelector('#pcs').innerHTML=all.map(({n,k,c})=>{ const [x,y]=P[n], can=!hide&&k===t&&mv[n];
    return `<g class="pc${can?' can':''}${can&&sel===n?' sel':''}" data-n="${n}" data-t="${k}" style="transform:translate(${x}px,${y}px)">${pieceInner(k,c,can)}</g>`; }).join('');
  // 갈 곳
  let d='';
  if(!hide && sel!=null && mv[sel]){
    const seen={};
    mv[sel].forEach(o=>{ const key=o.to.fin?'fin':o.to.node; if(seen[key]) return; seen[key]=1;
      const [x,y]=o.to.fin?P[0]:P[o.to.node], c=T[t].col;
      d+=`<g class="dst" data-qi="${o.qi}" role="button" tabindex="0" aria-label="${RN[o.r]} 칸으로 이동"><circle cx="${x}" cy="${y}" r="30" fill="${c}" fill-opacity=".18" stroke="${c}" stroke-width="4" stroke-dasharray="7 6"/><rect x="${x-30}" y="${y+22}" width="60" height="26" rx="13" fill="${c}"/><text x="${x}" y="${y+41}" text-anchor="middle" fill="#fff" font-family="Jua" font-size="17">${o.to.fin?'골인':RN[o.r]}</text></g>`; });
  }
  sv.querySelector('#dsts').innerHTML=d;
  if(!hide) sv.querySelector('#fly').innerHTML='';
  $('queue').innerHTML=V.queue.length?`<span class="qlabel">남은 이동</span>`+V.queue.map(q=>`<span class="chip">${RN[q]}</span>`).join(''):'';
  // 던지기 버튼
  const b=$('throw'); b.disabled=!(V.canThrow&&canAct()); b.style.background=T[t].col;
  let label=V.canThrow?`${T[t].nm} 팀 윷 던지기`:'말을 골라 옮기세요';
  if(mode==='on'){ if(!ch) label='방에 들어가 주세요'; else if(!V.started) label='시작을 기다리는 중'; else if(V.seats[t]!==me) label=`${T[t].nm} 팀 차례`; }
  if(mode==='ai'&&V.ai[t]) label='컴퓨터 차례';
  if(V.win!=null) label='게임 끝';
  b.textContent=label;
  if(!busy){ $('msg').textContent=V.msg||''; const res=$('res'); if(V.last!=null){res.textContent=RN[V.last]+'!';res.style.color=T[V.lastTeam].col} else res.innerHTML='&nbsp;'; }
  // 설정
  $('mAi').classList.toggle('on',mode==='ai'); $('mLocal').classList.toggle('on',mode==='local'); $('mOn').classList.toggle('on',mode==='on');
  $('localOpts').hidden=mode==='on'; $('online').hidden=mode!=='on';
  document.querySelectorAll('[data-np]').forEach(e=>e.classList.toggle('on',+e.dataset.np===npSet));
  document.querySelectorAll('[data-n]').forEach(e=>e.classList.toggle('on',+e.dataset.n===nSet));
  renderRoom();
  if(V.win!=null && !busy){ $('wimg').src=T[V.win].img; $('wtxt').textContent=`${T[V.win].nm} 팀 승리!`; $('over').classList.add('show'); }
  else $('over').classList.remove('show');
}

/* ---------- 입력 ---------- */
function pick(k){ if(!canAct()) return; sel = sel===k ? null : k; render(); }
function goTo(qi){
  if(!canAct()||sel==null) return; const key=sel;
  act(g=>doMove(g,qi,options(g,g.turn,g.queue[qi]).find(o=>(o.node===null?'new':o.node)===key)));
}
$('throw').addEventListener('click',()=>{ if(canAct()&&V.canThrow) act(doThrow); });
sv.addEventListener('click',e=>{
  const d=e.target.closest('.dst'); if(d){ goTo(+d.dataset.qi); return; }
  const g=e.target.closest('.pc.can'); if(g){ pick(+g.dataset.n); return; }
  if(sel!=null){ sel=null; render(); }
});
sv.addEventListener('keydown',e=>{ if(e.key==='Enter'){ const d=e.target.closest('.dst'); if(d) goTo(+d.dataset.qi); } });
$('teams').addEventListener('click',e=>{ if(e.target.dataset?.new) pick('new'); });
$('teams').addEventListener('keydown',e=>{ if(e.key==='Enter'&&e.target.dataset?.new) pick('new'); });

function newLocal(m){
  leaveRoom(true); clearTimeout(aiT); mode=m||mode; sel=null; animQ=[];
  G=V=fresh(nSet,npSet,{ai:mode==='ai'?Array.from({length:npSet},(_,i)=>i>0):[]});
  render(); saveLocal(); aiTick();
}
$('mAi').onclick=()=>newLocal('ai'); $('mLocal').onclick=()=>newLocal('local');
$('mOn').onclick=()=>{ if(mode==='on') return; clearTimeout(aiT); mode='on'; animQ=[]; sel=null; G=V=fresh(nSet,2,{started:false,msg:'방을 만들거나 초대코드로 들어가세요'}); showErr(''); render(); };
document.querySelectorAll('[data-np]').forEach(e=>e.onclick=()=>{ npSet=+e.dataset.np; newLocal(); });
document.querySelectorAll('[data-n]').forEach(e=>e.onclick=()=>{ nSet=+e.dataset.n; newLocal(); });
$('reset').onclick=()=>newLocal();
$('again').onclick=()=>{ if(mode==='on') startOnline(); else newLocal(); };

function saveLocal(){ if(mode==='on') return; try{ localStorage.setItem('yut-local',JSON.stringify({mode,npSet,nSet,G:V})); }catch(e){} }

/* ---------- 온라인 (Supabase Realtime) ---------- */
const SB_URL='https://norbmxiohsblcpgxezrn.supabase.co', SB_KEY='sb_publishable_yTIbDuqwKMk7tYIGnhU8gg_mIlK46iX';
const showErr=s=>{ $('err').textContent=s; };
const CH='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const mkCode=()=>Array.from({length:5},()=>CH[Math.floor(Math.random()*CH.length)]).join('');
const nick=()=>($('nick').value.trim()||'친구').slice(0,8);
try{ $('nick').value=localStorage.getItem('yut-nick')||''; }catch(e){}
$('nick').addEventListener('change',()=>{ try{ localStorage.setItem('yut-nick',$('nick').value.trim()); }catch(e){} });

function send(state, ev){ if(!ch) return; ch.send({type:'broadcast',event:'st',payload:{s:state,ev:ev||null,from:me}}).catch(()=>{}); }
function validState(s){ return s && typeof s==='object' && Array.isArray(s.pcs) && s.np>=2 && s.np<=4 && s.pcs.length===s.np && Number.isFinite(s.rev) && Array.isArray(s.seats); }
function recv(p){
  if(!p || !validState(p.s)) return;
  const s=p.s; s.names=(s.names||[]).map(x=>String(x||'').slice(0,8));
  if(s.rev<=(G.rev||0) && gotState) return;
  const animate = gotState && p.ev && s.rev===(G.rev||0)+1 && G.started && s.started;
  gotState=true;
  if(animate){ enqueue(s,p.ev); }
  else { G=V=s; animQ=[]; sel=null; if(!busy) render(); }
  showErr('');
}
function hostOf(){ return present.slice().sort((a,b)=>a.j-b.j||(a.id<b.id?-1:1))[0]; }
function onPresence(){
  const st=ch.presenceState(); present=[];
  for(const k in st){ const m=st[k][0]; if(m) present.push({id:k, j:+m.j||0, nm:String(m.nm||'친구').slice(0,8)}); }
  const h=hostOf(); isHost=!!h && h.id===me;
  if(isHost && gotState && !G.started){
    // 대기실: 들어온 순서대로 자리 배정 (최대 4명)
    const ids=present.map(p=>p.id);
    let seats=G.seats.filter(id=>ids.includes(id));
    present.slice().sort((a,b)=>a.j-b.j).forEach(p=>{ if(!seats.includes(p.id)&&seats.length<4) seats.push(p.id); });
    const names=seats.map(id=>(present.find(p=>p.id===id)||{}).nm||'');
    if(JSON.stringify(seats)!==JSON.stringify(G.seats)||JSON.stringify(names)!==JSON.stringify(G.names)){
      const g=clone(G); g.seats=seats; g.names=names; g.np=Math.max(2,seats.length);
      g.pcs=Array.from({length:g.np},()=>Array.from({length:g.n},()=>({node:null,via:null,done:false})));
      g.rev=(G.rev||0)+1; g.msg=seats.length<2?'친구를 기다리는 중…':`${seats.length}명 입장! 방장이 시작을 누르면 시작해요`;
      G=V=g; send(g,null);
    }
  }
  render(); hostWatch();
}
function hostWatch(){
  clearTimeout(skipT);
  if(mode!=='on'||!isHost||!G.started||G.win!=null) return;
  const id=G.seats[G.turn]; if(!id || present.some(p=>p.id===id)) return;
  skipT=setTimeout(()=>{
    if(!isHost||busy||present.some(p=>p.id===G.seats[G.turn])||G.win!=null) return;
    act(g=>{ const who=T[g.turn].nm; g.msg=`${who} 팀이 자리를 비워 건너뛰어요`; g.queue=[]; endTurn(g); return {type:'skip'}; });
  },10000);
}
async function enterRoom(c, create){
  if(!window.supabase){ showErr('연결 도구를 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.'); return; }
  leaveRoom(true);
  sb ??= window.supabase.createClient(SB_URL,SB_KEY,{realtime:{params:{eventsPerSecond:20}}});
  code=c; gotState=false; present=[]; joinedAt=Date.now(); isHost=!!create;
  if(create){ G=V=fresh(nSet,2,{started:false,seats:[me],names:[nick()],msg:'친구를 기다리는 중…',rev:1}); gotState=true; }
  else { G=V=fresh(nSet,2,{started:false,msg:'방에 연결하는 중…',rev:0}); }
  ch=sb.channel('yut-'+c,{config:{broadcast:{self:false},presence:{key:me}}});
  ch.on('broadcast',{event:'st'},({payload})=>recv(payload));
  ch.on('broadcast',{event:'hello'},()=>{ if(isHost&&gotState) send(G,null); });
  ch.on('presence',{event:'sync'},onPresence);
  ch.on('presence',{event:'join'},()=>{ if(isHost&&gotState) setTimeout(()=>send(G,null),300); });
  try{ const u=new URL(location.href); u.searchParams.set('room',c); history.replaceState(null,'',u); }catch(e){}
  render();
  ch.subscribe(async status=>{
    if(status==='SUBSCRIBED'){
      await ch.track({nm:nick(), j:create?joinedAt-60000:joinedAt});
      if(create) send(G,null); else ch.send({type:'broadcast',event:'hello',payload:{}}).catch(()=>{});
      setTimeout(()=>{ if(code===c&&!gotState) showErr('방을 찾지 못했어요. 코드를 확인하거나, 방장이 아직 방에 있는지 물어보세요.'); },6000);
    } else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'){ showErr('연결이 불안정해요. 잠시 후 다시 들어와 주세요.'); }
  });
}
function leaveRoom(quiet){
  clearTimeout(skipT);
  if(ch){ try{ sb.removeChannel(ch); }catch(e){} }
  ch=null; code=null; present=[]; isHost=false; gotState=false;
  try{ const u=new URL(location.href); if(u.searchParams.has('room')){ u.searchParams.delete('room'); history.replaceState(null,'',u); } }catch(e){}
  if(!quiet){ G=V=fresh(nSet,2,{started:false,msg:'방을 만들거나 초대코드로 들어가세요'}); render(); }
}
function startOnline(){
  if(!isHost) { showErr('방장만 시작할 수 있어요.'); return; }
  if(G.seats.length<2){ showErr('2명 이상 모이면 시작할 수 있어요.'); return; }
  const seats=G.seats.slice(0,4), names=G.names.slice(0,4);
  act(g=>{ Object.assign(g,fresh(g.n,seats.length,{seats,names,started:true,msg:`게임 시작! ${T[0].nm} 팀부터`})); return {type:'reset'}; });
}
function renderRoom(){
  const inRoom=mode==='on'&&!!ch;
  $('lobby').hidden=inRoom; $('inroom').hidden=!inRoom;
  if(!inRoom) return;
  $('codeOut').textContent=code;
  $('plist').innerHTML=(V.seats||[]).map((id,k)=>`<div><img src="${T[k].img}" alt=""><b style="color:${T[k].col}">${T[k].nm} 팀</b> ${esc(V.names[k]||'')}${id===me?' (나)':''}${present.length&&!present.some(p=>p.id===id)?' · 자리 비움':''}</div>`).join('');
  const seat=mySeat();
  $('roomMsg').textContent = !gotState ? '방에 연결하는 중…' : seat<0 ? '자리가 다 차서 관전 중이에요' : V.started ? `나는 ${T[seat].nm} 팀` : isHost ? '친구가 다 모이면 시작을 눌러 주세요' : '방장이 시작하길 기다리는 중';
  $('start').hidden=!isHost; $('start').disabled=(V.seats||[]).length<2;
  $('start').textContent=V.started?'처음부터 다시':'게임 시작';
  $('hostOpts').hidden=!isHost||V.started;
  document.querySelectorAll('[data-on]').forEach(e=>e.classList.toggle('on',+e.dataset.on===V.n));
}
$('create').onclick=()=>enterRoom(mkCode(),true);
const joinInput=()=>{ const c=$('codeIn').value.toUpperCase().replace(/[^A-Z0-9]/g,''); if(c.length!==5){ showErr('초대코드 5자리를 입력해 주세요.'); return; } enterRoom(c,false); };
$('join').onclick=joinInput;
$('codeIn').addEventListener('keydown',e=>{ if(e.key==='Enter') joinInput(); });
$('leave').onclick=()=>leaveRoom();
$('start').onclick=startOnline;
document.querySelectorAll('[data-on]').forEach(e=>e.onclick=()=>{ if(!isHost||G.started) return; const g=clone(G); g.n=+e.dataset.on; g.pcs=g.pcs.map(()=>Array.from({length:g.n},()=>({node:null,via:null,done:false}))); g.rev++; G=V=g; send(g,null); render(); });
$('copyLink').onclick=async()=>{ const u=location.origin+location.pathname+'?room='+code;
  try{ if(navigator.share){ await navigator.share({title:'윷놀이 하자!',text:`초대코드 ${code}`,url:u}); return; } await navigator.clipboard.writeText(u); showErr('초대 링크를 복사했어요!'); }catch(e){ showErr('초대코드를 직접 알려 주세요: '+code); } };

/* ---------- 시작 ---------- */
drawBoard();
const qc=(new URLSearchParams(location.search).get('room')||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
if(qc.length===5){ mode='on'; $('codeIn').value=qc; G=V=fresh(nSet,2,{started:false}); render(); enterRoom(qc,false); }
else{
  try{ const d=JSON.parse(localStorage.getItem('yut-local')||'null');
    if(d&&d.G&&Array.isArray(d.G.pcs)&&d.mode!=='on'){ mode=d.mode; npSet=d.npSet||2; nSet=d.nSet||4; G=V=d.G; } }catch(e){}
  render(); aiTick();
}
window.addEventListener('pagehide',()=>{ if(ch) try{ sb.removeChannel(ch); }catch(e){} });
})();
