// 친구 방. Supabase Realtime 방송만 쓴다(저장 없음). 저마다 자기 블랙홀을 움직여 보내고, 삼킨 물건은 서로 합친다.
// 먼저 들어온 사람이 방장이고, 방장이 나가면 다음 사람이 이어받는다.
const SB_URL='https://norbmxiohsblcpgxezrn.supabase.co',SB_KEY='sb_publishable_yTIbDuqwKMk7tYIGnhU8gg_mIlK46iX';
export const HOME='https://hsc0306-hub.github.io/blackhole/',MAX=4;
const QA=new URLSearchParams(location.search);
export const HOSTED=/(^|\.)github\.io$|^localhost$|^127\./.test(location.hostname);
const AL='ABCDEFGHJKMNPQRSTUVWXYZ23456789',rid=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),v=>AL[v%AL.length]).join(''),ms=()=>performance.now();
export const clean=v=>String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,5),num=(v,d=0,m=1e7)=>typeof v=='number'&&Number.isFinite(v)?Math.min(m,Math.max(-m,v)):d;
export let net=null;export const peers=new Map();let sb=null,cb={};
export const setup=o=>{cb=o};
export const live=()=>[...peers.values()].filter(p=>p.j!=null&&ms()-p.seen<9000);
const before=(a,b)=>a.j-b.j||(a.id<b.id?-1:1);
export const isHost=()=>!!net&&net.j!=null&&live().every(p=>before(net,p)<0);
export const everyone=()=>net?[net,...live()].filter(p=>p.j!=null).sort(before):[];
const lib=()=>window.supabase?Promise.resolve():new Promise((ok,no)=>{const e=document.createElement('script');e.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.min.js';e.onload=ok;e.onerror=()=>{e.remove();no()};document.head.append(e)});
export function enter(code,made,nick){leave();const n=net={id:rid(8),code:made?rid(5):code,made,j:made?0:null,c:0,rd:0,ok:false,nick,ev:[],last:0,ch:null,re:0,tm:0};peers.clear();cb.say('방에 연결하는 중이에요');cb.room();n.tm=setInterval(()=>beat(),500);link(n)}
async function link(n){const got=m=>{if(net===n&&m&&typeof m=='object')try{hear(m)}catch(e){console.warn('msg',e)}};
 if(QA.has('bc')){const b=new BroadcastChannel('bh-'+n.code);b.onmessage=e=>got(e.data);n.ch={send:p=>b.postMessage(JSON.parse(JSON.stringify(p.payload))),close:()=>b.close()};joined(n);return}
 try{await lib()}catch{if(net===n){cb.say('연결하지 못했어요. 인터넷을 확인해 주세요');n.re=setTimeout(()=>{n.re=0;link(n)},4000)}return}
 if(net!==n)return;sb=sb||window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:false},realtime:{params:{eventsPerSecond:30}}});if(n.ch)try{sb.removeChannel(n.ch)}catch{}
 const h=n.ch=sb.channel('blackhole-'+n.code,{config:{broadcast:{self:false}}});h.on('broadcast',{event:'m'},({payload})=>{if(n.ch===h)got(payload)});
 h.subscribe(st=>{if(net!==n||n.ch!==h)return;if(st==='SUBSCRIBED')joined(n);else if(!n.re){n.ok=false;cb.say('연결이 끊겨 다시 잇는 중이에요');n.re=setTimeout(()=>{n.re=0;if(net===n&&!n.ok)link(n)},2500)}})}
function joined(n){n.ok=true;cb.say('');send({k:'hi'});if(n.j!=null){beat(1);cb.room();return}
 setTimeout(()=>{if(net!==n||n.j!=null)return;const l=live();if(l.length>=MAX){leave();cb.say('그 방은 4명이 꽉 찼어요');cb.gone();return}
  n.j=l.length?Math.max(...l.map(p=>p.j))+1:1;recolor(1);cb.say(l.length?'':'아직 아무도 없어요. 코드가 맞는지 확인해 주세요');beat(1);cb.room()},1500);cb.room()}
function recolor(first){const u=live().filter(p=>first||before(p,net)<0).map(p=>p.c);if(first||u.includes(net.c)){net.c=[0,1,2,3].find(c=>!u.includes(c))??0;cb.color(net.c)}}
export function send(o){const n=net;if(!n||!n.ok||!n.ch)return;o.f=n.id;n.ch.send({type:'broadcast',event:'m',payload:o})}
export function beat(force){const n=net,t=ms();if(!n||!n.ok||n.j==null)return;const x=cb.state(),hz=x.q?[10,10,10,8,7][live().length+1]||7:1.2;if(!force&&t-n.last<1000/hz-6)return;n.last=t;const e=n.ev.splice(0,60);send({k:'p',n:n.nick,c:n.c,j:n.j,rd:n.rd,...x,...(e.length?{e}:{})})}
function hear(m){const id=String(m.f||'').slice(0,12);if(!id||id===net.id)return;if(m.k==='hi'){beat(1);cb.world();return}if(m.k==='bye'){const p=peers.get(id);peers.delete(id);if(p)cb.left(p);cb.room();return}
 let p=peers.get(id);if(m.k==='p'){const nw=!p;if(!p){if(peers.size>=8)return;peers.set(id,p={id,j:null,seen:0,x:0,z:0,mx:0,mz:0,R:0,tx:0,tz:0,vx:0,vz:0,tR:0,lv:1,score:0,fl:0,open:0,blink:2,dn:0,hn:0,sq:0})}
  const old=[p.n,p.c,p.j,p.st].join();p.seen=ms();p.n=String(m.n||'친구').slice(0,8);p.c=num(m.c)&3;p.j=num(m.j,99);p.rd=num(m.rd);p.st=num(m.s);cb.peer(p,m,nw);if(net&&net.j!=null)recolor();if(old!==[p.n,p.c,p.j,p.st].join())cb.room()}
 else if(p){p.seen=ms();if(m.k==='w')cb.hearWorld(m)}}
export function leave(){const n=net;if(!n)return;send({k:'bye'});net=null;clearInterval(n.tm);clearTimeout(n.re);if(n.ch){const c=n.ch;if(c.close)setTimeout(()=>c.close(),50);else setTimeout(()=>{try{sb.removeChannel(c)}catch{}},300)}peers.clear()}
export function prune(){let g=false;for(const[k,p]of peers)if(ms()-p.seen>9000){peers.delete(k);cb.left(p);g=true}if(g)cb.room()}
addEventListener('pagehide',()=>{if(net)send({k:'bye'})});
