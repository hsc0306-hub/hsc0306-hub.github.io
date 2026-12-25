'use strict';
/* 친구 방: Supabase Realtime 방송. 내용은 방 코드로 만든 열쇠로 암호화해서 보내고 어디에도 저장하지 않는다.
   방장이 판 전체(S)를 계산해 보내고, 각자 자기 위치만 보낸다. 방장이 끊기면 다음 사람이 이어받는다. */
const SB_URL='https://norbmxiohsblcpgxezrn.supabase.co',SB_KEY='sb_publishable_yTIbDuqwKMk7tYIGnhU8gg_mIlK46iX';
const HOME='https://hsc0306-hub.github.io/boilla/',QA=new URLSearchParams(location.search),MAXP=12;
const now=()=>performance.now(),AL='ABCDEFGHJKMNPQRSTUVWXYZ23456789',randS=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),v=>AL[v%AL.length]).join('');
let net=null;
const MYID=(()=>{let i=null;try{i=sessionStorage.getItem('boilla-id')}catch(e){}if(!i){i=randS(8);try{sessionStorage.setItem('boilla-id',i)}catch(e){}}return i})();
const cleanCode=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);
function lib(){return window.supabase?Promise.resolve():new Promise((ok,no)=>{const e=document.createElement('script');e.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.min.js';e.onload=ok;e.onerror=()=>{e.remove();no()};document.head.append(e)})}
const b64=a=>{let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode.apply(null,a.subarray(i,i+8192));return btoa(s)},u64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
let sbc=null;
async function netOpen(code,cb){const n=net={code,ok:false,err:'',cb,seen:{},ch:null,re:0,dead:false,born:now()};const te=new TextEncoder();
 try{const h=new Uint8Array(await crypto.subtle.digest('SHA-256',te.encode('boilla-ch-'+code)));n.name='boilla-'+Array.from(h.slice(0,10),v=>v.toString(16).padStart(2,'0')).join('');
 const k=await crypto.subtle.importKey('raw',te.encode(code),'PBKDF2',false,['deriveKey']);n.key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:te.encode('boilla-v1'),iterations:60000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}catch(e){n.err='이 주소에서는 친구 방을 열 수 없어요.';cb.state();return}
 if(net===n)connect(n)}
async function connect(n){if(n.dead)return;
 const got=async p=>{if(net!==n)return;try{const a=u64(p.d),t=await crypto.subtle.decrypt({name:'AES-GCM',iv:a.slice(0,12)},n.key,a.slice(12)),o=JSON.parse(new TextDecoder().decode(t));if(net===n&&o&&typeof o.f=='string'&&o.f!==MYID){n.seen[o.f]=now();n.cb.msg(o)}}catch(e){if(QA.has('qa'))console.warn('recv',e)}};
 if(QA.has('bc')){const b=new BroadcastChannel(n.name);b.onmessage=e=>{if(!window.__drop||Math.random()>window.__drop)got(e.data)};n.ch={send:p=>b.postMessage(p.payload),close:()=>b.close()};n.ok=true;n.cb.state();return}
 try{await lib()}catch(e){n.err='연결하지 못했어요. 인터넷을 확인해 주세요.';n.cb.state();n.re=setTimeout(()=>connect(n),4000);return}
 if(net!==n)return;sbc=sbc||window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:false},realtime:{params:{eventsPerSecond:20}}});
 const old=n.ch;if(old)try{sbc.removeChannel(old)}catch(e){}
 const h=n.ch=sbc.channel(n.name,{config:{broadcast:{self:false}}});h.on('broadcast',{event:'m'},({payload})=>{if(n.ch===h&&payload)got(payload)});
 h.subscribe(st=>{if(net!==n||n.ch!==h)return;if(st=='SUBSCRIBED'){n.ok=true;n.err='';n.cb.state()}else if(!n.re){n.ok=false;n.err='연결이 끊겨 다시 잇는 중이에요';n.cb.state();n.re=setTimeout(()=>{n.re=0;if(net===n&&!n.ok)connect(n)},2500)}})}
async function send(o){const n=net;if(!n||!n.ok||!n.ch)return;o.f=MYID;try{const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},n.key,new TextEncoder().encode(JSON.stringify(o)))),a=new Uint8Array(12+c.length);a.set(iv);a.set(c,12);const q=n.ch.send({type:'broadcast',event:'m',payload:{d:b64(a)}});if(q&&q.catch)q.catch(()=>{})}catch(e){}}
function netClose(){const n=net;if(!n)return;net=null;n.dead=true;clearTimeout(n.re);if(n.ch)setTimeout(()=>{try{n.ch.close?n.ch.close():sbc.removeChannel(n.ch)}catch(e){}},400)}
