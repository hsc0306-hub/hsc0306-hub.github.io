/* 깍두기 빙고 규칙 엔진 — 화면·통신과 상관없는 순수 규칙. 방장 기기에서만 돌고 결과(S)를 모두에게 보낸다. */
(function(root){
'use strict';
const ANIMALS={강아지:'🐶',고양이:'🐱',호랑이:'🐯',사자:'🦁',곰:'🐻',판다:'🐼',코알라:'🐨',토끼:'🐰',여우:'🦊',원숭이:'🐵',돼지:'🐷',소:'🐮',쥐:'🐭',햄스터:'🐹',개구리:'🐸',닭:'🐔',병아리:'🐥',펭귄:'🐧',독수리:'🦅',오리:'🦆',부엉이:'🦉',늑대:'🐺',말:'🐴',꿀벌:'🐝',나비:'🦋',달팽이:'🐌',거북이:'🐢',뱀:'🐍',문어:'🐙',게:'🦀',물고기:'🐟',돌고래:'🐬',고래:'🐳',상어:'🦈',악어:'🐊',코끼리:'🐘',기린:'🦒',얼룩말:'🦓',캥거루:'🦘',양:'🐑',낙타:'🐫',공룡:'🦕'};
const FOODS={사과:'🍎',배:'🍐',귤:'🍊',레몬:'🍋',바나나:'🍌',수박:'🍉',포도:'🍇',딸기:'🍓',체리:'🍒',복숭아:'🍑',파인애플:'🍍',키위:'🥝',토마토:'🍅',당근:'🥕',옥수수:'🌽',고구마:'🍠',감자:'🥔',버섯:'🍄',빵:'🍞',치즈:'🧀',달걀:'🥚',햄버거:'🍔',피자:'🍕',핫도그:'🌭',감자튀김:'🍟',초밥:'🍣',라면:'🍜',도시락:'🍱',주먹밥:'🍙',만두:'🥟',떡꼬치:'🍡',아이스크림:'🍦',도넛:'🍩',쿠키:'🍪',케이크:'🍰',초콜릿:'🍫',사탕:'🍬',우유:'🥛',팝콘:'🍿',카레:'🍛'};
const PACKS={
 나라:'대한민국,일본,중국,미국,캐나다,영국,프랑스,독일,이탈리아,스페인,스위스,러시아,인도,태국,베트남,몽골,호주,브라질,멕시코,이집트,터키,그리스,덴마크,스웨덴,케냐,칠레,페루,쿠바,필리핀,네팔',
 직업:'의사,간호사,선생님,경찰관,소방관,요리사,가수,배우,화가,작가,기자,판사,변호사,과학자,농부,어부,군인,조종사,운전사,미용사,개발자,건축가,수의사,약사,사진사,디자이너,축구선수,유튜버,우주비행사,은행원',
 운동:'축구,야구,농구,배구,탁구,테니스,수영,태권도,유도,씨름,양궁,골프,볼링,스키,스케이트,달리기,줄넘기,체조,권투,펜싱,역도,하키,핸드볼,배드민턴,사이클,승마,서핑,등산,요가,마라톤',
 학교:'칠판,분필,책상,의자,교과서,공책,연필,지우개,필통,가방,실내화,급식,운동장,교실,복도,도서관,선생님,친구,숙제,시험,방학,소풍,체육복,청소,종소리,가위,풀,색종이,자,크레파스'
};
for(const k in PACKS) PACKS[k]=PACKS[k].split(',');
const norm=w=>String(w).replace(/\s+/g,'').toLowerCase();
const clean=w=>String(w==null?'':w).replace(/[\u0000-\u001f<>]/g,'').replace(/\s+/g,' ').trim().slice(0,10);
function parseWords(txt){ const seen=new Set(),out=[]; for(const r of String(txt).split(/[,\n\r、，;/]+/)){ const w=clean(r),k=norm(w); if(!k||seen.has(k)) continue; seen.add(k); out.push(w); if(out.length>=100) break; } return out; }
const LC={};
function linesOf(n){ if(LC[n]) return LC[n]; const L=[]; let i,j;
  for(i=0;i<n;i++){ const a=[]; for(j=0;j<n;j++) a.push(i*n+j); L.push(a); }
  for(i=0;i<n;i++){ const a=[]; for(j=0;j<n;j++) a.push(j*n+i); L.push(a); }
  const d=[],e=[]; for(i=0;i<n;i++){ d.push(i*n+i); e.push(i*n+n-1-i); } L.push(d,e); return LC[n]=L; }
const doneLines=(m,n)=>linesOf(n).map((l,i)=>l.every(c=>m>>c&1)?i:-1).filter(i=>i>=0);
const lineCount=(m,n)=>doneLines(m,n).length;
const bits=m=>{ let c=0; while(m){ m&=m-1; c++; } return c; };
const shuffle=(a,r=Math.random)=>{ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(r()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const SPEED={turn:[15,30,60],draw:[4,6,10]};
const MAXP=12;
const BOTS=['지우개','몽당이','풀떡이','자몽이','연필깎이'];

const defOpt=()=>({theme:'num',size:5,goal:3,mode:'turn',sec:30,range:1,words:[],topic:'나라'});
const newState=(host)=>({e:0,v:1,host,round:0,phase:'lobby',opt:defOpt(),ps:[],turn:null,called:[],dl:0,end:false,rk:0});
const P=(S,id)=>S.ps.find(p=>p.id===id);
const cells=S=>S.opt.size*S.opt.size;

function join(S,id,n){
  n=clean(n).slice(0,8)||'친구'; let p=P(S,id);
  if(p){ const ch=p.n!==n||!p.on||p.gone; p.n=n; p.on=true; p.gone=false; return ch; }
  if(S.ps.length>=MAXP) return false;
  const used=new Set(S.ps.map(p=>p.c)); let c=0; while(used.has(c)) c++;
  p={id,n,c,b:null,m:0,rdy:false,on:true,gone:false,bot:false,r:0,w:0}; S.ps.push(p);
  if(S.phase==='fill'&&S.opt.theme!=='topic') p.b=deal(S);
  return true;
}
function addBot(S){ if(S.phase!=='lobby'||S.ps.length>=MAXP) return false; const nm=BOTS.find(n=>!S.ps.some(p=>p.n===n)); if(!nm) return false;
  let k=1; while(P(S,'bot'+k)) k++; join(S,'bot'+k,nm); P(S,'bot'+k).bot=true; return true; }
function leave(S,id){ const p=P(S,id); if(!p) return false;
  if(S.phase==='lobby'||(S.phase==='play'&&!p.b)){ S.ps=S.ps.filter(q=>q!==p); return true; }
  p.on=false; p.gone=true; return true; }
function setOpt(S,o){
  if(S.phase!=='lobby') return false; const t=S.opt, b=JSON.stringify(t);
  if(['num','animal','food','words','topic'].includes(o.theme)) t.theme=o.theme;
  if([3,4,5].includes(o.size)&&o.size!==t.size){ t.size=o.size; t.goal={3:1,4:2,5:3}[o.size]; }
  if(o.goal>=1&&o.goal<=5) t.goal=o.goal|0;
  t.goal=Math.min(t.goal,{3:3,4:4,5:5}[t.size]);
  if(SPEED[o.mode]&&o.mode!==t.mode){ t.mode=o.mode; t.sec=SPEED[o.mode][1]; }
  if(SPEED[t.mode].includes(o.sec)) t.sec=o.sec;
  if([1,2,3].includes(o.range)) t.range=o.range;
  if(Array.isArray(o.words)) t.words=parseWords(o.words.join('\n'));
  if(o.topic!=null) t.topic=clean(o.topic);
  return b!==JSON.stringify(t);
}
function pool(S){ if(S.mat&&S.phase!=='lobby') return S.mat; const o=S.opt,c=cells(S);
  if(o.theme==='num') return Array.from({length:c*o.range},(_,i)=>String(i+1));
  if(o.theme==='animal') return Object.keys(ANIMALS);
  if(o.theme==='food') return Object.keys(FOODS);
  if(o.theme==='words') return o.words; return []; }
const deal=(S,r)=>shuffle(pool(S),r).slice(0,cells(S));
function startErr(S){ const o=S.opt;
  if(S.ps.filter(p=>!p.gone).length<2) return '두 명부터 할 수 있어요. 친구를 부르거나 컴퓨터를 넣어 주세요';
  if(o.theme==='words'&&o.words.length<cells(S)) return `낱말이 ${cells(S)-o.words.length}개 더 필요해요`;
  if(o.theme==='topic'&&!o.topic) return '주제를 적어 주세요'; return null; }
function start(S,r=Math.random){
  if(S.phase!=='lobby'&&S.phase!=='over') return false;
  S.ps=S.ps.filter(p=>!p.gone&&(p.on||p.bot)); if(startErr(S)) { S.phase='lobby'; return true; }
  S.round++; S.phase='fill'; S.called=[]; S.turn=null; S.end=false; S.rk=0; S.dl=0;
  /* 재료가 너무 많으면 서로 겹치는 칸이 없어 심심하다. 판마다 칸 수의 1.5배만 추려 다 같이 쓴다 (숫자는 고른 범위 그대로). */
  S.mat=null; S.mat=S.opt.theme==='num'?pool(S):shuffle(pool(S),r).slice(0,Math.ceil(cells(S)*1.5));
  for(const p of S.ps){ p.m=0; p.r=0; p.at=0; p.rdy=p.bot; p.b=S.opt.theme==='topic'?null:deal(S,r); }
  return true;
}
function validBoard(S,b){ const c=cells(S); if(!Array.isArray(b)||b.length!==c) return null;
  const o=b.map(clean), k=new Set(o.map(norm)); if(k.has('')||k.size!==c) return null;
  if(S.opt.theme!=='topic'){ const q=new Set(pool(S).map(norm)); if(!o.every(w=>q.has(norm(w)))) return null; } return o; }
function ready(S,id,b){ const p=P(S,id); if(S.phase!=='fill'||!p||p.rdy) return false; const x=validBoard(S,b); if(!x) return false; p.b=x; p.rdy=true; return true; }
function unready(S,id){ const p=P(S,id); if(S.phase!=='fill'||!p||!p.rdy) return false; p.rdy=false; return true; }
function begin(S,now,r=Math.random){
  if(S.phase!=='fill') return false;
  if(S.opt.theme==='topic'){
    if(!S.ps.some(p=>p.b&&p.rdy)) return false;
    const seen=new Set(),u=[]; const add=w=>{ const k=norm(w); if(!seen.has(k)){ seen.add(k); u.push(w); } };
    for(const p of S.ps) if(p.rdy&&p.b&&!p.bot) p.b.forEach(add);
    for(const p of S.ps){ if(p.bot) p.b=shuffle(u,r).slice(0,cells(S)); else if(!p.rdy) p.b=null; }
  }
  S.phase='play'; for(const p of S.ps) p.rdy=true;
  if(S.opt.mode==='turn'){ const c=S.ps.filter(p=>p.b&&!p.gone); S.turn=null; setTurn(S,c[Math.floor(r()*c.length)],now+1200); }
  else S.dl=now+3000;
  return true;
}
const calledSet=S=>new Set(S.called.map(c=>norm(c.w)));
const canCall=(S,p,cs)=>p.b&&!p.gone&&p.b.some(w=>!cs.has(norm(w)));
function setTurn(S,p,now){ S.turn=p?p.id:null; if(p) S.dl=now+(p.bot?1500+Math.random()*1500:p.on?S.opt.sec*1000:2500); }
function nextTurn(S,now){ const cs=calledSet(S), i=S.ps.findIndex(p=>p.id===S.turn), L=S.ps.length;
  for(let k=1;k<=L;k++){ const p=S.ps[(i+k)%L]; if(canCall(S,p,cs)){ setTurn(S,p,now+600); return; } }
  S.turn=null; S.dl=now+12000; }
function doCall(S,w,by,now){ const k=norm(w); S.called.push({w,by});
  for(const p of S.ps){ if(!p.b) continue; const i=p.b.findIndex(x=>norm(x)===k); if(i<0) continue;
    if(S.opt.mode==='turn') setMark(S,p,i,now); } }
function setMark(S,p,i,now){ if(p.m>>i&1) return false; p.m|=1<<i; if(!p.at&&lineCount(p.m,S.opt.size)>=S.opt.goal) p.at=now; return true; }
function call(S,id,w,now){ const p=P(S,id); if(S.phase!=='play'||S.opt.mode!=='turn'||S.end||S.turn!==id||!p||!p.b) return false;
  const x=p.b.find(q=>norm(q)===norm(w)); if(!x||calledSet(S).has(norm(x))) return false; doCall(S,x,id,now); nextTurn(S,now); return true; }
function mark(S,id,i,now){ const p=P(S,id); if(S.phase!=='play'||S.opt.mode!=='draw'||!p||!p.b||!(i>=0&&i<cells(S))||!calledSet(S).has(norm(p.b[i]))) return false; return setMark(S,p,i,now); }
function bingo(S,id,now){ const p=P(S,id); if(S.phase!=='play'||!p||!p.b||p.r||lineCount(p.m,S.opt.size)<S.opt.goal) return false;
  p.r=++S.rk;
  if(!S.end){ S.end=true; S.turn=null; S.dl=now+(S.ps.some(q=>q.b&&!q.r&&!q.gone&&lineCount(q.m,S.opt.size)>=S.opt.goal)?4000:2200); }
  return true; }
function finish(S){ S.phase='over'; S.turn=null; S.dl=0;
  const a=S.ps.filter(p=>p.b); a.sort((x,y)=>(x.r||99)-(y.r||99)||lineCount(y.m,S.opt.size)-lineCount(x.m,S.opt.size)||bits(y.m)-bits(x.m));
  a.forEach((p,i)=>{ const q=a[i-1]; const tie=q&&!q._b&&!p.r&&lineCount(q.m,S.opt.size)===lineCount(p.m,S.opt.size)&&bits(q.m)===bits(p.m); p._b=!!p.r; p._r=tie?q._r:i+1; });
  a.forEach(p=>{ p.r=p._r; if(p._b) p.bg=true; else p.bg=false; delete p._r; delete p._b; if(p.r===1) p.w++; }); }
/* 한 줄 완성에 가까운 칸을 고른다 */
function best(S,p){ const cs=calledSet(S),n=S.opt.size; let b=-1,v=-1;
  p.b.forEach((w,i)=>{ if(cs.has(norm(w))) return; let s=Math.random()*1.5; for(const l of linesOf(n)) if(l.includes(i)){ const k=l.filter(c=>p.m>>c&1).length; s+=k*k; } if(s>v){ v=s; b=i; } }); return b; }
function tick(S,now){
  if(S.phase==='fill'){ const h=S.ps.filter(p=>!p.bot&&p.on&&!p.gone); return h.length&&h.every(p=>p.rdy)?begin(S,now):false; }
  if(S.phase!=='play') return false;
  if(S.end){ if(now>=S.dl){ finish(S); return true; } }
  let ch=false;
  if(S.opt.mode==='draw'){ const cs=calledSet(S), last=S.called.length?norm(S.called[S.called.length-1].w):'';
    for(const p of S.ps) if(p.b&&(p.bot||!p.on)) p.b.forEach((w,i)=>{ const k=norm(w); if(!(p.m>>i&1)&&cs.has(k)&&(k!==last||S.dl-now<(S.opt.sec-1)*1000)&&Math.random()<.2) ch=setMark(S,p,i,now)||ch; }); }
  /* 빙고를 외칠 수 있는데 안 누르면 컴퓨터는 잠시 뒤, 사람은 12초 뒤 자동으로 외친다 */
  for(const p of S.ps) if(p.b&&p.at&&!p.r&&!p.gone&&now-p.at>=(p.bot?2600:12000)) ch=bingo(S,p.id,now)||ch;
  if(S.end) return ch;
  if(S.opt.mode==='turn'){
    const p=P(S,S.turn);
    if(!p){ if(S.turn!==null||now>=S.dl){ if(S.turn===null){ finish(S); return true; } nextTurn(S,now); return true; } return ch; }
    if(p.gone){ nextTurn(S,now); return true; }
    if(!p.on&&!p.bot&&S.dl-now>2500){ S.dl=now+2500; ch=true; }
    if(now>=S.dl){ const i=best(S,p); if(i<0) nextTurn(S,now); else call(S,p.id,p.b[i],now); return true; }
  }else if(now>=S.dl){
    const cs=calledSet(S), u=[...new Map(S.ps.filter(p=>p.b&&!p.gone).flatMap(p=>p.b).map(w=>[norm(w),w])).entries()].filter(([k])=>!cs.has(k));
    if(!u.length){ finish(S); return true; }
    doCall(S,u[Math.floor(Math.random()*u.length)][1],null,now); S.dl=now+(u.length===1?12000:S.opt.sec*1000); return true;
  }
  return ch;
}
function toLobby(S){ if(S.phase==='lobby') return false; S.phase='lobby'; S.ps=S.ps.filter(p=>!p.gone&&(p.on||p.bot)); for(const p of S.ps){ p.b=null; p.m=0; p.r=0; p.rdy=false; p.at=0; } S.called=[]; S.turn=null; S.end=false; S.dl=0; return true; }
root.Bingo={ANIMALS,FOODS,PACKS,SPEED,MAXP,norm,clean,parseWords,linesOf,doneLines,lineCount,bits,shuffle,newState,P,cells,join,addBot,leave,setOpt,pool,deal,startErr,start,validBoard,ready,unready,begin,call,mark,bingo,tick,toLobby};
})(typeof window!=='undefined'?window:module.exports);
