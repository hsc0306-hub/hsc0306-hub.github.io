'use strict';
/* 머리카락 보일라: 규칙, 상대, 화면 */
const MODES={
 hide:{n:'꼭꼭 숨어라',d:'잡히면 구경꾼. 끝까지 한 명이라도 버티면 숨은 쪽이 이겨요.'},
 spread:{n:'번지는 술래',d:'잡히면 나도 술래! 술래가 점점 늘어나요.'},
 jail:{n:'옥에서 구출',d:'잡히면 가운데 옥에 갇혀요. 친구가 옥에 3초 있으면 모두 풀려나요.'},
 lan:{n:'초롱 모으기',d:'흩어진 초롱을 다 주우면 이겨요. 주울 때마다 위치가 들켜요.'},
 moon:{n:'오그라드는 달밤',d:'놀이터가 점점 작아져요. 밖에 있으면 계속 들켜요.'}};
const ITEMS={cap:['도깨비감투','다음 공개 때 안 들켜요'],doll:['짚인형','다음 공개 때 가짜 자리가 보여요'],ice:['얼음!','잠깐 못 잡아요'],mag:['까치 귀띔','상대가 잠깐 다 보여요'],run:['축지 짚신','잠깐 아주 빨라요'],crow:['까치 소식','숨은 사람을 지금 모두 공개해요'],bell:['방울 달기','가장 가까운 사람 위치가 계속 보여요'],nose:['개코','가장 가까운 사람 쪽을 알려줘요']};
const POOL={D:{stick:['cap','doll','ice','mag','run'],gps:['cap','doll','ice','mag']},S:{stick:['crow','bell','nose','run'],gps:['crow','bell','nose']}};
const KS={hide:12,see:66,low:26,grab:9,catch:5.5,vD:9,vS:9.9,bag:22,pt:20,ice:5,mag:8,run:4.5,bell:9,nose:9,lan:9,jail:13,sp:1};
const KG={hide:60,see:0,low:0,grab:16,catch:12,vD:1.2,vS:1.35,bag:80,pt:60,ice:12,mag:20,run:0,bell:40,nose:40,lan:18,jail:22,sp:1};
const TIMES={stick:[120,180,300],gps:[600,1200,1800]},REVS={stick:[20,30,45],gps:[60,120,180]};
const BN=['덕구','순이','만복','꽃님','돌쇠','초롱','바우','달래','개똥','연이','칠성'];
const cam={x:0,y:0};
let S=null,view='home',meRole=null,lastQ=0,pre={},acts=[],actQ=0,me={x:0,y:0,still:0,mv:0,run:0,on:false,acc:0,dist:0},R={},T={},bots={},tH=0,tS=0,tP=0,solo=true,voice=store.get('boilla-voice');
let myName=String(store.get('boilla-name')||'').slice(0,8),myHair=store.get('boilla-hair');if(myHair==null){myHair=Math.random()*8|0;store.set('boilla-hair',myHair)}
const isHost=()=>!!S&&S.host===MYID,my=()=>S&&S.p[MYID],K=()=>S.cfg.move=='gps'?KG:KS,gps=()=>S&&S.cfg.move=='gps',playing=()=>S&&(S.ph=='hide'||S.ph=='play');
const defCfg=()=>Object.assign({move:'stick',sg:STAGES[0],w:'clear',sky:'auto',day:false,c:STAGES[0].c,R:135,mode:'hide',ti:1,rv:1,hn:1,bots:5,df:1,want:'D'},store.get('boilla-cfg2')||{});
const hourDay=()=>{const h=new Date().getHours();return h>=6&&h<18},skyOf=v=>v=='day'||v!='night'&&hourDay();
const newP=(n,h,bot)=>({n:String(n||'친구').slice(0,8),h:clamp(h|0,0,7),bot:bot?1:0,role:'',out:0,jail:0,x:0,y:0,mv:0,lx:null,ly:null,la:0,fx:{},it:[],sc:0,tot:0,ack:0,rd:0,still:0,oz:0,q:null,ca:0,al:0,wait:0,on:1});
/* ===== 소리 ===== */
let AC=null,mg,snd=store.get('boilla-snd')!==0;
function audio(){if(!AC){try{AC=new(window.AudioContext||webkitAudioContext)();mg=AC.createGain();mg.gain.value=snd?.8:0;const c=AC.createDynamicsCompressor();mg.connect(c);c.connect(AC.destination)}catch(e){}}if(AC&&AC.state!='running')AC.resume().catch(()=>{})}
function ton(f,d,v,ty,at,f2){if(!AC||!snd)return;const t=AC.currentTime+(at||0),o=AC.createOscillator(),g=AC.createGain();o.type=ty||'triangle';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(mg);o.start(t);o.stop(t+d+.02)}
let nb;function noi(d,v,f,q,at,ty){if(!AC||!snd)return;if(!nb){nb=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const a=nb.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}const t=AC.currentTime+(at||0),s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain();s.buffer=nb;s.loop=true;b.type=ty||'bandpass';b.frequency.value=f;b.Q.value=q||1;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b);b.connect(g);g.connect(mg);s.start(t,Math.random()*.5);s.stop(t+d+.02)}
const pluck=(f,v,at)=>{const j=1+rnd(-.004,.004);ton(f*j,.9,v,'triangle',at);ton(f*2*j,.35,v*.35,'sine',at);noi(.03,v*.5,2400,1,at)},drum=(v,at)=>{ton(120,.22,v,'sine',at,52);noi(.05,v*.35,500,1,at)},tak=(v,at)=>{ton(420,.06,v*.6,'square',at,240);noi(.05,v,1900,2,at)};
const SFX={tap(){tak(.12)},count(){drum(.6);tak(.2)},go(){[0,.12,.24].forEach(t=>drum(.6,t));pluck(587,.3,.3)},reveal(){[784,988,1175].forEach((f,i)=>pluck(f,.25,i*.07));noi(.4,.12,5200,2)},warn(){tak(.35)},pick(){pluck(659,.3);pluck(880,.3,.08);pluck(1175,.25,.16)},use(){noi(.35,.25,900,1);ton(300,.35,.25,'sawtooth',0,900)},caught(){drum(.9);noi(.3,.5,700,.8);ton(440,.6,.3,'sawtooth',.05,90)},got(){[523,659,784,1047].forEach((f,i)=>pluck(f,.3,i*.08));drum(.7)},free(){[392,523,659,880].forEach((f,i)=>pluck(f,.3,i*.06))},ice(){[1568,2093,2637].forEach((f,i)=>ton(f,.4,.12,'sine',i*.04))},win(){[523,587,784,880,1047,1175,1568].forEach((f,i)=>pluck(f,.3,i*.13));[0,.26,.52,.78].forEach(t=>drum(.6,t))},lose(){[523,440,392,294].forEach((f,i)=>pluck(f,.3,i*.24))},heart(v){ton(62,.16,v,'sine',0,40);ton(56,.18,v*.8,'sine',.17,38)},thunder(){noi(1.8,.7,140,.5,0,'lowpass')},step(){noi(.04,.05,rnd(700,1100),1)}};
let mT=0,mI=0;const PEN=[196,220,261.6,293.7,349.2,392,440,523.3],MEL=[5,-1,4,3,-1,2,3,-1,4,-1,2,1,-1,0,-1,-1,2,-1,3,4,-1,5,7,-1,5,4,-1,3,2,-1,-1,-1];
function music(dt){if(!AC||!snd||document.hidden)return;mT-=dt;if(mT>0)return;const hot=playing()&&S.t<30?1:0,b=hot?.17:view=='home'||S&&S.ph=='lobby'?.27:.24;mT=b;const m=MEL[mI%32],i=mI++;if(S&&S.ph=='play'&&gps())return;if(m>=0)pluck(PEN[m]*(i%128>=64?1.498:1),.07);if(S&&S.ph=='play'){if(i%8==0)drum(.13);if(i%8==3||i%8==6||hot&&i%2)tak(.035)}else if(i%16==0)drum(.09);if(i%11==0)for(let q=0;q<4;q++)ton(4300,.03,.012,'sine',q*.05)}
const buzz=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
function speak(t){if(!snd||voice===0||!(gps()||voice===1)||!window.speechSynthesis)return;try{const u=new SpeechSynthesisUtterance(t);u.lang='ko-KR';u.rate=1.15;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}}
/* ===== 방장: 규칙 ===== */
const alive=r=>Object.keys(S.p).filter(i=>{const p=S.p[i];return p.role==r&&!p.out&&!p.wait}),ev=(k,o)=>{S.ev.push(Object.assign({q:++S.eq,k},o));if(S.ev.length>14)S.ev.shift();tS=99};
function mkRoom(code){S={ep:1,rn:0,host:MYID,code,ph:'lobby',cfg:defCfg(),t:0,z:{x:0,y:0,r:135},rv:0,p:{},ord:[MYID],L:[],ev:[],eq:0,end:null,lan:0,lanN:0,jt:0,bt:0};S.p[MYID]=newP(myName||'나',myHair);S.p[MYID].rd=1}
function syncBots(){const c=S.cfg,hum=S.ord.filter(i=>!S.p[i].bot).length,want=clamp(c.bots,solo?1:0,MAXP-hum),b=Object.keys(S.p).filter(i=>S.p[i].bot);while(b.length>want){const i=b.pop();delete S.p[i];S.ord=S.ord.filter(x=>x!=i)}while(b.length<want){let k=0;while(S.p['bot'+k])k++;const i='bot'+k;S.p[i]=newP(BN[k%BN.length],(k*3+1)%8,1);S.p[i].rd=1;S.ord.push(i);b.push(i)}}
function startRound(){const c=S.cfg;S.rn++;S.ph='load';S.t=12;c.day=skyOf(c.sky);S.end=null;S.ev=[];S.L=[];S.loaded=0;if(c.move=='stick'){c.c=c.sg.c;c.R=135}tS=99;enterRound()}
function deal(){const c=S.cfg;for(const i of S.ord){const p=S.p[i];if(p&&!p.on&&!p.bot&&i!=MYID){p.wait=1;p.out=1;p.role='D'}}const ids=S.ord.filter(i=>S.p[i]&&!S.p[i].wait),n=ids.length,hn=clamp(c.hn,1,Math.max(1,n-1));let pool=ids.slice().sort(()=>Math.random()-.5);pool.sort((a,b)=>(S.p[a].wasS|0)-(S.p[b].wasS|0));
 if(solo){pool=pool.filter(i=>i!=MYID);c.want=='S'?pool.unshift(MYID):pool.push(MYID)}
 S.z={x:0,y:0,r:c.R,x0:0,y0:0,tx:0,ty:0};if(c.mode=='moon'){const q=randFree(0,c.R*.45);S.z.tx=q[0];S.z.ty=q[1]}
 pool.forEach((i,k)=>{const p=S.p[i],o=newP(p.n,p.h,p.bot);o.tot=p.tot;o.on=p.on;o.ack=p.ack;o.rd=p.rd;o.role=k<hn?'S':'D';o.wasS=k<hn?rnd(1,2):0;o.mv=(p.mv|0)+1;
  if(!gps()){const a=k/n*6.283,q=nearFree(Math.cos(a)*(k<hn?7:16),Math.sin(a)*(k<hn?7:16));o.x=q[0];o.y=q[1]}else if(p.bot){const q=randFree(c.R*(k<hn?.6:.25),c.R*.95);o.x=q[0];o.y=q[1]}else{o.x=p.x;o.y=p.y;o.on=p.on}
  S.p[i]=o});bots={};S.L=[];
 S.lan=0;S.lanN=c.mode=='lan'?clamp(6+n-hn,7,14):0;for(let i=0;i<S.lanN;i++)drop('lan');for(let i=0;i<2+(n>>2);i++)drop('bag');
 S.ph='ready';S.t=3.2;S.bt=K().bag;S.jt=0;S.bo=rnd(16,26);ev('ready')}
function drop(k){let q;for(let j=0;j<24;j++){q=randFree(gR*.18,S.z.r*.92,S.z,1);if(S.L.every(l=>hyp(l.x-q[0],l.y-q[1])>S.z.r*.22))break}S.L.push({i:++S.eq,k,x:+q[0].toFixed(1),y:+q[1].toFixed(1)})}
function reveal(role,why){for(const i in S.p){const p=S.p[i];if(p.role!=role||p.out||p.jail||p.wait)continue;if(role=='D'&&why!='lan'){if(p.fx.cap){delete p.fx.cap;continue}if(p.fx.doll){const q=randFree(S.z.r*.3,S.z.r*.9,S.z);p.lx=q[0];p.ly=q[1];p.la=.1;delete p.fx.doll;continue}}p.lx=p.x;p.ly=p.y;p.la=.1}}
function give(p){const o=POOL[p.role][S.cfg.move];let k=pick(o);if(p.it.includes(k))k=pick(o);p.it.push(k)}
function near(p,role,max){let b=null,bd=max||1e9;for(const i in S.p){const o=S.p[i];if(o===p||o.role!=role||o.out||o.jail||o.wait)continue;const d=hyp(o.x-p.x,o.y-p.y);if(d<bd){bd=d;b=i}}return b?[b,bd]:null}
function doCatch(i,by){const p=S.p[i],h=by&&S.p[by];if(!p||p.role!='D'||p.out||p.jail)return;p.q=null;p.fx={};p.oz=0;if(h){h.sc+=10;h.ca++}ev('catch',{a:i,b:by||'',m:S.cfg.mode});
 if(S.cfg.mode=='spread'){p.role='S';p.it=[];p.fx={dz:3};p.lx=null}else if(S.cfg.mode=='jail'){p.jail=1;if(!gps()||p.bot){const q=nearFree(rnd(-4,4),rnd(-4,4));p.x=q[0];p.y=q[1];p.mv++}}else p.out=1}
function useItem(i,k){const p=S.p[i],c=K();if(!p||p.out||p.jail||!p.it.includes(k)||!(S.ph=='play'||S.ph=='hide'&&p.role=='D'))return;let tg='';
 if(k=='bell'||k=='nose'){const n=near(p,'D');if(!n)return;tg=n[0]}
 p.it.splice(p.it.indexOf(k),1);if(k=='cap'||k=='doll')p.fx[k]=9999;else if(k=='ice')p.fx.ice=c.ice;else if(k=='mag')p.fx.mag=c.mag;else if(k=='run')p.fx.run=c.run;else if(k=='crow')reveal('D');else if(k=='bell')S.p[tg].fx.bell=c.bell;else if(k=='nose'){p.fx.nose=c.nose;p.nt=tg}
 if(k=='cap'&&!gps())p.fx.inv=6;ev('use',{a:i,i:k,b:tg})}
function act(i,a,g){const p=S.p[i];if(!p)return;if(a=='use')useItem(i,g);
 else if(a=='rd')p.rd=g?1:0;
 else if(a=='grab'&&gps()&&S.ph=='play'&&p.role=='S'){let b=null,bd=35;for(const j in S.p){const o=S.p[j];if(o.role!='D'||o.out||o.jail||o.fx.ice||o.q)continue;const d=hyp(o.x-p.x,o.y-p.y);if(d<bd){bd=d;b=j}}if(!b)ev('miss',{a:i});else if(S.p[b].bot)doCatch(b,i);else{S.p[b].q={by:i,t:12};tS=99}}
 else if(a=='ans'&&p.q){if(g)doCatch(i,p.q.by);else{ev('no',{a:i,b:p.q.by});p.q=null}}
 else if(a=='self'&&gps()&&S.ph=='play'&&p.role=='D'){const n=near(p,'S',120);doCatch(i,n&&n[0])}}
function finish(win,why){S.ph='end';S.t=0;for(const i in S.p){const p=S.p[i];if(p.wait)continue;if(p.role=='D'&&!p.out&&!p.jail)p.sc+=6;p.sc=Math.round(p.sc);p.tot+=p.sc;p.rd=p.bot||i==S.host?1:0}S.end={win,why};ev('end')}
function hostStep(dt){const c=S.cfg,k=K();S.t-=dt;
 if(S.ph=='load'){if(S.loaded&&S.t<9&&Object.keys(S.p).every(i=>S.p[i].bot||S.p[i].ld==S.rn||!S.p[i].on)||S.t<=0&&S.loaded||S.t<-15)deal();return}
 if(S.ph=='ready'){if(S.t<=0){S.ph='hide';S.t=k.hide;ev('hide')}return}
 if(S.ph=='hide'&&S.t<=0){S.ph='play';S.t=TIMES[c.move][c.ti];S.rv=REVS[c.move][c.rv];ev('go')}
 if(!playing())return;
 if(S.ph=='play'){const tot=TIMES[c.move][c.ti];
  if(c.mode=='moon'){const f=clamp((1-S.t/tot-.12)/.78,0,1);S.z.r=lerp(c.R,c.R*(gps()?.46:.4),f);S.z.x=S.z.tx*f;S.z.y=S.z.ty*f}
  S.rv-=dt;if(S.rv<=0){S.rv+=REVS[c.move][c.rv];if(S.t>3){reveal('D');reveal('S');ev('reveal')}}
  S.bt-=dt;if(S.bt<=0){S.bt=k.bag;if(S.L.filter(l=>l.k=='bag').length<3+(S.ord.length>>2))drop('bag')}
  if(c.w=='bolt'&&!gps()){S.bo-=dt;if(S.bo<=0){S.bo=rnd(18,30);for(const i in S.p)S.p[i].fx.fl=1.3;ev('bolt')}}}
 let res=0;
 for(const i in S.p){const p=S.p[i];if(p.out||p.wait)continue;for(const f in p.fx){p.fx[f]-=dt;if(p.fx[f]<=0)delete p.fx[f]}if(p.la)p.la+=dt;if(p.q&&(p.q.t-=dt)<=0)doCatch(i,p.q&&p.q.by);
  if(p.bot)botStep(i,p,dt);if(p.jail)continue;
  if(p.role=='D'&&S.ph=='play'){p.al+=dt;p.sc+=2*dt/k.pt}
  const o=hyp(p.x-S.z.x,p.y-S.z.y)>S.z.r+(gps()?12:1);p.oz=o?p.oz+dt:0;
  if(S.ph=='play'||p.role=='D')for(const l of S.L.slice())if(hyp(l.x-p.x,l.y-p.y)<(l.k=='lan'?k.lan:k.grab-(gps()?0:3))){if(l.k=='lan'){if(p.role!='D')continue;S.L.splice(S.L.indexOf(l),1);S.lan++;p.sc+=3;p.lx=p.x;p.ly=p.y;p.la=.1;ev('lan',{a:i});if(S.lan>=S.lanN)return finish('D','초롱을 모두 모았어요')}else if(p.it.length<2){S.L.splice(S.L.indexOf(l),1);give(p);ev('pick',{a:i})}}
  if(S.ph=='play'&&c.mode=='jail'&&p.role=='D'&&hyp(p.x,p.y)<k.jail)res=i}
 if(S.ph!='play')return;
 const jl=Object.keys(S.p).filter(i=>S.p[i].jail);if(res&&jl.length){S.jt+=dt;if(S.jt>3){S.jt=0;for(const i of jl){const p=S.p[i];p.jail=0;p.fx.ice=gps()?20:3}S.p[res].sc+=5*jl.length;ev('free',{a:res,n:jl.length})}}else S.jt=0;
 for(const h of alive('S')){const a=S.p[h];if(a.fx.dz)continue;for(const d of alive('D')){const b=S.p[d];if(b.jail||b.fx.ice)continue;if(gps()&&!a.bot&&!b.bot)continue;if(gps()&&!a.bot)continue;if(hyp(a.x-b.x,a.y-b.y)<k.catch&&los(a.x,a.y,b.x,b.y))doCatch(d,h)}}
 const dl=alive('D').filter(i=>!S.p[i].jail);if(!dl.length)return finish('S',c.mode=='jail'?'모두 옥에 갇혔어요':c.mode=='spread'?'모두 술래가 됐어요':'모두 찾아냈어요');if(!alive('S').length)return finish('D','술래가 모두 떠났어요');
 if(S.t<=0)finish(c.mode=='lan'?'S':'D',c.mode=='lan'?'초롱을 다 못 모았어요':dl.length+'명이 끝까지 숨었어요')}
/* ===== 컴퓨터 상대 ===== */
function sees(a,b){const bf=a.bot&&a.role=='S'?[.55,.72,1][S.cfg.df]:1;if(b.fx.bell||b.fx.fl||b.oz>4)return true;if(gps())return hyp(a.x-b.x,a.y-b.y)<45*bf;const d=hyp(a.x-b.x,a.y-b.y);return d<visR(b)*bf&&los(a.x,a.y,b.x,b.y)}
const visR=b=>b.fx.inv?6:(b.still>1.1?KS.low:KS.see)*(S.cfg.w=='fog'?.62:1);
function botStep(i,p,dt){const b=bots[i]||(bots[i]={t:0,g:null,F:null,ft:0,u:rnd(6,14),w:0}),D=p.role=='D',k=K(),df=S.cfg.df;if(p.jail||p.fx.dz||p.fx.ice&&!gps()){p.still+=dt;return}if(!D&&S.ph=='hide')return;
 b.t-=dt;b.u-=dt;if(b.u<=0){b.u=rnd(5,12);if(p.it.length){const n=near(p,D?'S':'D');const d=n?n[1]:999;const it=p.it[0];if(!D||it=='cap'&&S.rv<8||it=='doll'&&S.rv<8||(it=='ice'&&d<(gps()?30:14))||(it=='run'&&d<34)||it=='mag')useItem(i,it);else b.u=.8}}
 if(b.t<=0){b.t=D?rnd(.5,.9):rnd(.35,.6);let g=null;
  if(D){let th=[];for(const j of alive('S')){const o=S.p[j];if(sees(p,o)||p.fx.mag)th.push([o.x,o.y,1]);else if(o.la&&o.la<15)th.push([o.lx,o.ly,.6])}
   const nd=Math.min(...th.map(t=>hyp(t[0]-p.x,t[1]-p.y)),999),scared=nd<(gps()?70:48);
   if(scared||!b.g||hyp(b.g[0]-p.x,b.g[1]-p.y)<5||hyp(b.g[0]-S.z.x,b.g[1]-S.z.y)>S.z.r-4){if(!scared&&b.w<=0&&b.g){b.w=rnd(3,11);}
    let bs=-1e9;const jl=S.cfg.mode=='jail'&&Object.values(S.p).some(o=>o.jail);for(let n=0;n<12;n++){let q=randFree(0,S.z.r*.93,S.z,gps());if(n==0&&S.cfg.mode=='lan'){const l=S.L.filter(l=>l.k=='lan').sort((a,b)=>hyp(a.x-p.x,a.y-p.y)-hyp(b.x-p.x,b.y-p.y))[0];if(l)q=[l.x,l.y,45]}if(n==1&&jl)q=[0,0,40];if(n==2&&p.it.length<2){const l=S.L.find(l=>l.k=='bag');if(l)q=[l.x,l.y,18]}
     let s=(q[2]||0)-hyp(q[0]-p.x,q[1]-p.y)*.25+rnd(0,14);for(const t of th){const d=hyp(q[0]-t[0],q[1]-t[1]);s+=Math.min(d,90)*t[2]-(d<30?60:0);if(!los(q[0],q[1],t[0],t[1]))s+=18;const ax=q[0]-p.x,ay=q[1]-p.y,bx=t[0]-p.x,by=t[1]-p.y;if(hyp(bx,by)<50&&(ax*bx+ay*by)/(hyp(ax,ay)*hyp(bx,by)+.1)>.4)s-=70}if(s>bs){bs=s;g=q}}
    if(scared&&G){const M=flow(p.x,p.y),H=th.slice(0,3).map(t=>flow(t[0],t[1]));let hb=-1e9;for(let n=0;n<70;n++){const k=Math.random()*N*N|0;if(!walk(G[k])||M[k]<6)continue;const q=cxy(k);if(hyp(q[0]-S.z.x,q[1]-S.z.y)>S.z.r-3)continue;const e=Math.min(...H.map(h=>h[k]-M[k])),s=Math.min(e,14)*3+Math.min(...H.map(h=>h[k]))*.8-M[k]*.25+rnd(0,5);if(s>hb){hb=s;g=q}}}}
   if(scared)b.w=0}
  else{let bd=1e9,vis=0;for(const j of alive('D')){const o=S.p[j];if(o.jail||o.fx.ice)continue;const v=sees(p,o),d=hyp(o.x-p.x,o.y-p.y);if(v&&d<bd+(vis?0:1e4)){bd=d;vis=1;g=[o.x,o.y]}else if(!vis&&o.la&&o.la<(df==2?28:18)&&(b.seen||0)<o.la&&d<bd){const dd=hyp(o.lx-p.x,o.ly-p.y);if(dd>9&&dd<bd){bd=dd;g=[o.lx,o.ly]}}}
   if(g&&gps()&&df==0&&!vis&&Math.random()<.4)g=null;if(!g&&(!b.g||hyp(b.g[0]-p.x,b.g[1]-p.y)<8)){g=randFree(0,S.z.r*.9,S.z,gps());const l=p.it.length<2&&S.L.find(l=>l.k=='bag');if(l&&Math.random()<.4)g=[l.x,l.y]}b.vis=vis}
  if(g){b.g=g;b.F=flow(g[0],g[1])}}
 if(b.w>0&&D){b.w-=dt;p.still+=dt;return}if(!b.g)return;
 let v=(D?k.vD:k.vS)*(D?[.86,.95,1][df]:[.74,.83,.93][df]);if(p.fx.run)v*=1.45;if(gps()&&!D&&b.vis)v*=[1,1.12,1.5][df];
 let tx=b.g[0],ty=b.g[1];if(!clear(p.x,p.y,tx,ty)&&b.F){let c=cell(p.x,p.y);if(c>=0&&walk(G[c])){let best=c;for(let s=0;s<7;s++){let nx=c;for(const m of nb4(c))if(b.F[m]>=0&&b.F[m]<b.F[nx])nx=m;c=nx;const q=cxy(c);if(s<2||clear(p.x,p.y,q[0],q[1]))best=c;else break}const q=cxy(best);tx=q[0];ty=q[1]}}
 const d=hyp(tx-p.x,ty-p.y);if(d<.6){p.still+=dt;return}p.still=0;const s=Math.min(d,v*dt),nx=p.x+(tx-p.x)/d*s,ny=p.y+(ty-p.y)/d*s;if(free(nx,ny)||!free(p.x,p.y)){p.x=nx;p.y=ny}else if(free(nx,p.y))p.x=nx;else if(free(p.x,ny))p.y=ny;else{const q=nearFree(p.x,p.y);p.x=q[0];p.y=q[1];b.g=null}}
/* ===== 주고받기 ===== */
const cb={state(){if(view=='room')drawRoom();if(net&&net.ok&&!isHost())hi()},
 msg(o){if(o.k=='s'){const n=o.S;if(!n||!n.p||!n.cfg)return;if(S&&(n.ep<S.ep||n.ep==S.ep&&isHost()&&n.host!==MYID&&n.host>MYID))return;const fr=!S||n.rn!==S.rn,wasH=isHost();if(wasH&&n.host!==MYID)hi();S=n;S.at=now();if(!S.p[MYID]&&now()-(net.hi||0)>1500)hi();if(fr&&S.rn&&S.ph!='lobby'&&S.ph!='end')enterRound();onState()}
  else if(o.k=='hi'&&isHost()){let p=S.p[o.f];if(!p){if(S.ord.filter(i=>!S.p[i].bot).length>=MAXP)return;p=S.p[o.f]=newP(o.n,o.h);S.ord.push(o.f);if(S.ph!='lobby'){p.wait=1;p.out=1;p.role='D'}syncBots();if(S.ph=='lobby')toast(p.n+' 들어왔어요');SFX.pick()}p.on=1;if(S.ph=='lobby'||S.ph=='end'){p.n=String(o.n||'친구').slice(0,8);p.h=clamp(o.h|0,0,7)}tS=99;if(view=='room')drawRoom()}
  else if(o.k=='p'&&isHost()){const p=S.p[o.f];if(!p)return;p.on=1;if(Number.isFinite(o.x)&&Number.isFinite(o.y)&&(o.mv===p.mv||gps()&&!p.bot)){p.x=o.x;p.y=o.y;p.still=+o.s||0;p.dist=+o.d||0}if(o.ld)p.ld=o.ld;for(const a of Array.isArray(o.a)?o.a:[])if(a[0]>p.ack){p.ack=a[0];act(o.f,a[1],a[2])}if(view=='room'&&S.ph=='lobby')drawRoom()}
  else if(o.k=='bye'){if(isHost())dropP(o.f);else if(S&&o.f===S.host)delete net.seen[o.f]}
  else if(o.k=='kick'&&o.t===MYID)leave('방장이 방에서 내보냈어요.');
  else if(o.k=='c')chatIn(o.f,o.t)}};
const hi=()=>{if(net)net.hi=now();send({k:'hi',n:myName,h:myHair})};
function dropP(i){const p=S.p[i];if(!p||i===MYID)return;toastAll(p.n+' 나갔어요');delete S.p[i];S.ord=S.ord.filter(x=>x!=i);if(S.ph=='lobby')syncBots();if(view=='room')drawRoom()}
const toastAll=t=>ev('say',{t});
function sendState(){tS=0;const o=JSON.stringify(S,(k,v)=>typeof v=='number'&&!Number.isInteger(v)?Math.round(v*100)/100:v);const q=JSON.parse(o);q.cfg=S.cfg;send({k:'s',S:q})}
function doAct(a,g){if(!S)return;if(isHost()){act(MYID,a,g);onState()}else{acts.push([++actQ,a,g]);tP=99}}
function chat(t){t=String(t).trim().slice(0,30);if(!t)return;if(net)send({k:'c',t});chatIn(MYID,t)}
function chatIn(i,t){const p=S&&S.p[i];if(!p||typeof t!='string')return;const m=my();if(playing()&&m&&!m.out&&p.role!=m.role)return;toast(p.n+': '+t.slice(0,30));const r=R[i];if(r&&r.el){const e=document.createElement('div');e.className='say';e.textContent=t.slice(0,30);r.el.append(e);setTimeout(()=>e.remove(),3500)}SFX.tap()}
let last=now(),lastTick=0;
function tick(){const t=now(),dt=Math.min(3,(t-last)/1000);last=t;if(!S)return;
 if(isHost()){if(playing()){const p=S.p[MYID];if(p){p.x=me.x;p.y=me.y;p.still=me.still;p.dist=me.dist}}let r=dt;while(r>0){hostStep(Math.min(.1,r));r-=.1}
  if(net)for(const i of S.ord.slice()){const p=S.p[i];if(!p||p.bot||i==MYID)continue;const s=t-(net.seen[i]||net.born);p.on=s<(gps()?20000:6000)?1:0;if(s>(gps()?120000:S.ph=='lobby'?20000:25000))dropP(i)}
  tS+=dt;if(net&&tS>(playing()?gps()?2.5:.38:1.5))sendState();onState()}
 else if(net){tP+=dt;acts=acts.filter(a=>!my()||a[0]>my().ack);if(tP>(playing()&&!gps()?.3:acts.length?1:3)){tP=0;const o={k:'p',a:acts.slice(0,6),ld:me.ld};if(playing()){o.x=+me.x.toFixed(1);o.y=+me.y.toFixed(1);o.mv=me.mv;o.s=+me.still.toFixed(1);o.d=Math.round(me.dist)}send(o)}
  const lim=gps()?16000:7000,q=t-(net.seen[S.host]||S.at||t);if(q>lim){const c=S.ord.find(i=>i!=S.host&&S.p[i]&&!S.p[i].bot&&(i==MYID||t-(net.seen[i]||0)<lim));if(c===MYID){const old=S.host;S.ep++;S.host=MYID;for(const i of S.ord)net.seen[i]=t;if(S.p[old])net.seen[old]=t-lim;bots={};S.loaded=1;toastAll((S.p[MYID].n)+' 님이 방장을 이어받았어요');sendState()}}}}
setInterval(tick,100);
/* ===== 판 들어가기 ===== */
async function enterRound(){const rn=S.rn,c=S.cfg;view='play';closeSheet();$('home').hidden=true;document.body.classList.remove('title');clearMk();T={};lastQ=0;meRole=null;replay=null;day=!!c.day;setSrc('tr',[]);setSrc('ft',[]);showLoad('동네를 펼치는 중…');acts=[];me.dist=0;wx=gps()?'clear':c.w;
 $('sky').className=wx=='fog'?'fog':'';
 if(mapOk){await useMap(c.move=='stick'&&!!c.sg.v,c.c);if(!S||S.rn!==rn)return;drawZone({x:0,y:0,r:c.R});await buildGrid(c.R);if(!S||S.rn!==rn)return;decor(c.R);
  if(c.move=='stick'&&!mapVil&&!(G&&G.data)&&isHost()&&S.ph=='load'){toast('지도를 불러오지 못해 도깨비골에서 시작해요');c.sg=STAGES[0];return startRound()}}
 else gR=c.R;
 me.ld=rn;tP=99;if(isHost()){S.p[MYID].ld=rn;S.loaded=1}if(gps()){if(me.ll){const q=XY(me.ll[0],me.ll[1]);me.x=q[0];me.y=q[1]}startGps()}wake();follow=true;view='play';onState()}
/* ===== 상태가 바뀔 때 ===== */
function onState(){const m=my();if(!S)return;
 for(const e of S.ev)if(e.q>lastQ){const old=!lastQ&&e.k!='ready';lastQ=e.q;if(!old)onEv(e)}
 if(m){if(m.mv!==me.mv){me.mv=m.mv;if(!gps()){me.x=m.x;me.y=m.y;me.still=0}}if(meRole&&m.role!=meRole&&playing()){meRole=m.role;roleCard()}}
 if(S.ph!=pre.ph){pre.ph=S.ph;if(S.ph=='lobby'&&view!='home'){view='room';drawRoom()}if(S.ph=='end'&&view=='play')endView()}
 else if(S.ph=='lobby'&&view=='room'&&!isHost())drawRoom();
 if(view=='end'&&!isHost())drawEndBtns()}
const nm=i=>i===MYID?'나':S.p[i]?S.p[i].n:'누군가';
const ga=w=>{const c=w.charCodeAt(w.length-1);return w+(c>=0xac00&&(c-0xac00)%28?'이':'가')},eul=w=>{const c=w.charCodeAt(w.length-1);return w+(c>=0xac00&&(c-0xac00)%28?'을':'를')};
function onEv(e){const m=my(),mine=e.a===MYID,A=S.p[e.a];
 if(e.k=='ready'){hideLoad();countdown()}
 else if(e.k=='hide'){meRole=m&&m.role;roleCard()}
 else if(e.k=='go'){SFX.go();buzz([80,60,80]);word('찾는다!','',900);speak(meRole=='S'?'이제 찾으러 가세요':'술래가 출발했어요')}
 else if(e.k=='reveal'){SFX.reveal();buzz(120);toast('머리카락 보인다! 모두의 자리가 드러났어요');speak('머리카락 보인다')}
 else if(e.k=='bolt'){SFX.thunder();const b=$('bolt');b.style.transition='none';b.style.opacity=matchMedia('(prefers-reduced-motion:reduce)').matches?.1:.32;requestAnimationFrame(()=>{b.style.transition='opacity 1.4s';b.style.opacity=0})}
 else if(e.k=='catch'){const by=e.b?ga(nm(e.b)):'';if(mine){SFX.caught();buzz([300,80,300]);$('sky').classList.remove('caught');void $('sky').offsetWidth;$('sky').classList.add('caught');word('잡혔다!',e.m=='spread'?'이제 나도 술래':e.m=='jail'?'친구가 구하러 올 때까지 옥에서 기다려요':'이제 모두의 자리가 보여요',1700);speak('잡혔어요')}else if(e.b===MYID){SFX.got();buzz(200);word('잡았다!',nm(e.a)+' +10점',1100)}else{SFX.warn();toast((by?by+' ':'')+eul(nm(e.a))+' 잡았어요');speak(nm(e.a)+' 잡혔어요')}pop(e.a,'잡혔다')}
 else if(e.k=='free'){SFX.free();toast(ga(nm(e.a))+' '+e.n+'명을 풀어줬어요!');speak('옥이 열렸어요')}
 else if(e.k=='lan'){SFX.pick();toast('초롱 '+S.lan+'/'+S.lanN+' · '+ga(nm(e.a))+' 주웠어요');pop(e.a,'초롱!')}
 else if(e.k=='pick'){if(mine){SFX.pick();buzz(40);const k=m.it[m.it.length-1];if(k){toast(ITEMS[k][0]+': '+ITEMS[k][1]);speak(ITEMS[k][0]+'를 주웠어요')}}}
 else if(e.k=='use'){const I=ITEMS[e.i];if(mine){SFX[e.i=='ice'?'ice':'use']();pop(MYID,I[0])}else if(e.i=='crow'){SFX.reveal();toast('까치가 울었어요! 숨은 자리가 드러났어요');speak('까치가 울었어요')}else if(e.i=='bell'&&e.b===MYID){SFX.warn();buzz([60,40,60]);toast('방울이 달렸어요! 내 자리가 계속 보여요');speak('방울이 달렸어요')}else if(e.i=='ice')SFX.ice()}
 else if(e.k=='miss'&&mine){toast('곁에 잡을 사람이 없어요');SFX.warn()}else if(e.k=='no'&&e.b===MYID)toast(nm(e.a)+': 아직 안 잡혔대요');
 else if(e.k=='say')toast(e.t)}
/* ===== GPS ===== */
let wid=null,gErr='';
function startGps(){if(QA.has('fakegps')){me.on=true;me.acc=5;return}if(wid!=null)return;if(!navigator.geolocation){gErr='이 기기에서는 위치를 쓸 수 없어요.';return}
 wid=navigator.geolocation.watchPosition(p=>{me.on=true;gErr='';me.acc=p.coords.accuracy;me.ll=[p.coords.longitude,p.coords.latitude];if(S&&gps()&&view!='room'){const q=XY(me.ll[0],me.ll[1]),d=hyp(q[0]-me.x,q[1]-me.y);if(S.ph=='play'&&me.acc<35&&d>3&&d<80)me.dist+=d;if(d>2){me.still=0}me.x=q[0];me.y=q[1]}if(view=='room')gpsRoom()},e=>{gErr=e.code==1?'위치 권한이 꺼져 있어요. 브라우저 설정에서 이 사이트의 위치를 허용해 주세요.':'위치를 찾는 중이에요. 하늘이 보이는 곳으로 가 주세요.';if(e.code==1){navigator.geolocation.clearWatch(wid);wid=null}if(view=='room')drawRoom()},{enableHighAccuracy:true,maximumAge:1000,timeout:20000})}
function stopGps(){if(wid!=null)navigator.geolocation.clearWatch(wid);wid=null;me.on=false;me.ll=null}
let wl=null;async function wake(){try{if(navigator.wakeLock&&!document.hidden)wl=await navigator.wakeLock.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(view=='play')wake();if(AC)AC.resume()}else keys={}});
/* ===== 움직이기 ===== */
let keys={},joy=null,look=null;const tch=$('touch'),pad=$('pad');cam.b=0;cam.p=52;
// 왼쪽 원형 방향키: 손잡이를 민 쪽으로 어느 각도로든 달린다
const knob=$('knob'),padSet=e=>{const q=pad.getBoundingClientRect(),x=e.clientX-q.left-q.width/2,y=e.clientY-q.top-q.height/2,l=hyp(x,y),m=Math.min(l,50)/(l||1);joy.dx=l>12?x/l:0;joy.dy=l>12?y/l:0;knob.style.transform=`translate(${(x*m).toFixed(1)}px,${(y*m).toFixed(1)}px)`};
const padEnd=()=>{joy=null;pad.className='';knob.style.transform=''};
// 화면 끌기 방향 (골목 시점과 같은 설정을 쓴다): 0 손가락 그대로, 1 반대로
let drag=(store.get('boilla-alley')||{}).drag?1:0;const setDrag=v=>{drag=v;store.set('boilla-alley',Object.assign(store.get('boilla-alley')||{},{drag:v}))};
pad.addEventListener('pointerdown',e=>{e.preventDefault();audio();if(joy)return;joy={id:e.pointerId,dx:0,dy:0};pad.className='on';try{pad.setPointerCapture(e.pointerId)}catch(_){}padSet(e);$('quick').hidden=true});
pad.addEventListener('pointermove',e=>{if(joy&&e.pointerId==joy.id)padSet(e)});for(const k of['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(k,e=>{if(joy&&e.pointerId==joy.id)padEnd()});pad.oncontextmenu=e=>e.preventDefault();
// 나머지 화면을 끌면 시점이 돈다: 옆으로 돌리고, 위아래로 기울인다
tch.addEventListener('pointerdown',e=>{audio();$('quick').hidden=true;if(look)return;look={id:e.pointerId,x:e.clientX,y:e.clientY};try{tch.setPointerCapture(e.pointerId)}catch(_){}});
tch.addEventListener('pointermove',e=>{if(!look||e.pointerId!=look.id)return;const dr=drag?-1:1;cam.b=((cam.b+(e.clientX-look.x)*.38*dr+540)%360+360)%360-180;cam.p=clamp(cam.p-(e.clientY-look.y)*.16*dr,15,62);look.x=e.clientX;look.y=e.clientY;if(!store.get('boilla-t2')&&(look.n=(look.n||0)+1)>25)store.set('boilla-t2',1)});
for(const k of['pointerup','pointercancel','lostpointercapture'])tch.addEventListener(k,e=>{if(look&&e.pointerId==look.id)look=null});
$('north').onclick=()=>{cam.b=0;cam.p=52;SFX.tap()};
addEventListener('keydown',e=>{if(/INPUT/.test(e.target.tagName))return;keys[e.code]=1;if(view=='play'&&!e.repeat){if(e.code=='Digit1'||e.code=='KeyQ')slot(0);if(e.code=='Digit2'||e.code=='KeyE')slot(1);if(e.code=='Escape')menu()}if(/Arrow|Space/.test(e.code)&&view=='play')e.preventDefault()});addEventListener('keyup',e=>{delete keys[e.code]});addEventListener('blur',()=>{keys={};if(joy)padEnd();look=null});
const DEAD=.18;let stT=0;
function moveMe(dt){const m=my();if(!m||!playing())return;let x=0,y=0;const on=(...a)=>a.some(k=>keys[k]);if(on('KeyA','ArrowLeft'))x--;if(on('KeyD','ArrowRight'))x++;if(on('KeyW','ArrowUp'))y++;if(on('KeyS','ArrowDown'))y--;if(joy){x+=joy.dx;y-=joy.dy}let l=hyp(x,y);if(l>1){x/=l;y/=l;l=1}if(!gps()&&cam.b){const a=cam.b*Math.PI/180,X=x*Math.cos(a)+y*Math.sin(a),Y=y*Math.cos(a)-x*Math.sin(a);x=X;y=Y}
 const fake=gps()&&QA.has('fakegps');if(gps()&&!fake)return void(me.still+=dt);
 const stop=m.jail||m.out||m.fx.ice&&!fake||m.fx.dz||m.role=='S'&&S.ph=='hide';if(l<DEAD||stop){me.still+=dt;me.run=0;return}
 const v=(fake?12:m.role=='S'?KS.vS:KS.vD)*(m.fx.run?1.45:1)*Math.min(1,.35+l*.65),nx=me.x+x/l*v*dt,ny=me.y+y/l*v*dt;const ox=me.x,oy=me.y;
 if(fake||free(nx,ny)){me.x=nx;me.y=ny}else if(free(nx,me.y))me.x=nx;else if(free(me.x,ny))me.y=ny;else if(!free(me.x,me.y)){const q=nearFree(me.x,me.y);me.x=q[0];me.y=q[1]}
 const d=hyp(me.x-ox,me.y-oy);me.dist+=d;me.still=d>.001?0:me.still+dt;me.run=d>.001;stT-=dt;if(me.run&&stT<0){stT=.27;SFX.step()}}
/* ===== 누가 보이나 ===== */
function vis(i){const p=S.p[i],m=my();if(!p||p.wait)return null;if(i===MYID)return p.wait?null:'live';const all=!m||m.out||S.ph=='end'||S.ph=='ready';if(all||m.role==p.role)return p.out&&S.ph!='end'?null:'live';if(p.out)return null;if(S.ph=='hide'&&gps())return null;
 if(p.jail)return'live';if(p.fx.bell||p.fx.fl||p.oz>4||m.fx.mag)return'live';if(!gps()&&!(m.role=='S'&&S.ph=='hide')){const r=R[i]||p;if(hyp(r.x-me.x,r.y-me.y)<visR(p)&&los(me.x,me.y,r.x,r.y))return'live'}
 return p.la?'ghost':null}
function clearMk(){for(const i in R)R[i].mk&&R[i].mk.remove();R={};for(const i in IT)IT[i].remove();IT={}}
let IT={};
const mkEl=(cls,html)=>{const e=document.createElement('div');e.className=cls;e.innerHTML=html;return e};
function pop(i,t){const r=R[i];if(!r||!r.el||r.v=='')return;const e=mkEl('pop','');e.textContent=t;r.el.append(e);setTimeout(()=>e.remove(),1300)}
function drawDot(r,h,role,dir,fr,g){const k=[h,role,dir,fr,g,day].join();if(k===r.key)return;r.key=k;const c=r.h.firstChild,x=c.getContext('2d');x.clearRect(0,0,26,37);x.save();if(dir==3){x.translate(26,0);x.scale(-1,1)}x.drawImage(dot(h,role,dir==3?2:dir,fr,g,!day),0,0);x.restore()}
function drawMk(dt){if(!mapOk)return;const g0=gps(),f=1-Math.exp(-(g0?2.5:11)*dt),A=g0?.25:1.6,B=g0?.08:.5;
 for(const i in R)if(!S.p[i]){R[i].mk.remove();delete R[i]}
 for(const i in S.p){const p=S.p[i];let r=R[i];if(!r){const el=mkEl('mk','<div class="b"><div class="h"><canvas class="px" width="26" height="37"></canvas></div></div><div class="n"></div>');r=R[i]={x:p.x,y:p.y,el,h:el.querySelector('.h'),cv:null,dir:0,dT:0,v:'',vt:0,sp:0,vx:0,am:0,mk:new Pin(el)}}
  const ox=r.x,oy=r.y;if(i===MYID){r.x=me.x;r.y=me.y}else if(hyp(p.x-r.x,p.y-r.y)>(g0?200:40)||p.mv!==r.mv){r.x=p.x;r.y=p.y;r.mv=p.mv}else{r.x+=(p.x-r.x)*f;r.y+=(p.y-r.y)*f}
  // 걷기, 방향: 부드럽게 재고, 켜는 기준과 끄는 기준을 따로 둔다
  const e=1-Math.exp(-7*dt);let vx=(r.x-ox)/Math.max(dt,.004),vy=(r.y-oy)/Math.max(dt,.004);if(hyp(vx,vy)>60)vx=vy=0;r.vx+=(vx-r.vx)*e;r.sp+=(hyp(vx,vy)-r.sp)*e;if(r.sp>A)r.run=true;else if(r.sp<B)r.run=false;r.vy=(r.vy||0)+(vy-(r.vy||0))*e;
  // 화면에서 가는 쪽을 본다. 한쪽으로 0.12초 넘게 갈 때만 돌아선다
  {const a=map.getBearing()*Math.PI/180,sx=r.vx*Math.cos(a)-r.vy*Math.sin(a),sy=r.vx*Math.sin(a)+r.vy*Math.cos(a);if(r.run){const nd=Math.abs(sx)>Math.abs(sy)*(r.dir>1?.75:1.3)?(sx>0?2:3):sy>0?1:0;if(nd==r.dir)r.dT=0;else if((r.dT+=dt)>.12){r.dir=nd;r.dT=0}}}
  // 보임: 놓친 뒤에도 0.7초는 이어서 보여 준다
  let v=vis(i)||'';if(v=='live')r.vt=.7;else if((r.vt-=dt)>0&&r.v=='live'&&!p.out&&playing())v='live';
  if(v!==r.v){r.v=v;if(v){r.mk.setLngLat(v=='ghost'?LL(p.lx,p.ly):LL(r.x,r.y));r.mk.addTo()}else r.mk.hide()}
  if(!v)continue;const g=v=='ghost',hid=!g0&&p.role=='D'&&playing(),still=i===MYID?me.still:p.still;if(!hid||r.run)r.low=false;else if(still>1.1)r.low=true;
  const cls='pin mk '+(S.ph=='ready'?'':p.role)+(i===MYID?' me':'')+(g?' ghost':'')+(!g&&r.low?' low':'')+(!g&&p.fx.ice?' ice':'')+(!g&&(p.fx.inv||p.fx.cap&&i===MYID)?' cap':'')+(p.jail?' jail':'')+(p.fx.bell?' bell':'');if(cls!==r.cls){r.cls=cls;r.el.className=cls}
  const rl=S.ph=='ready'?'':p.role,wk=r.run&&!g&&!p.jail;r.wt=wk?(r.wt||0)+dt*7.5:0;drawDot(r,p.h,rl,r.low||g?0:r.dir,wk?(1+Math.floor(r.wt))%4:0,g);
  const nt=(i===MYID?'나':p.n)+(g?' '+ago(p.la):''),nn=r.el.children[1];if(nt!==r.nt){r.nt=nt;nn.textContent=nt}
  r.mk.setLngLat(g?LL(p.lx,p.ly):LL(r.x,r.y))}
 const ids={};if(S.ph!='end')for(const l of S.L){ids[l.i]=1;if(!IT[l.i]){const el=mkEl('it',ico(l.k));IT[l.i]=new Pin(el).setLngLat(LL(l.x,l.y)).addTo()}}
 if(S.cfg.mode=='jail'&&S.ph!='end'){ids.jail=1;if(!IT.jail)IT.jail=new Pin(mkEl('it','<svg viewBox="0 0 48 48"><path d="M2 16L24 4l22 12z" fill="#241a35" stroke="#ffe7a3" stroke-width="2"/><path d="M8 16v28M18 16v28M30 16v28M40 16v28M5 44h38M6 29h36" stroke="#d99b3a" stroke-width="4"/></svg>')).setLngLat(LL(0,0)).addTo()}
 for(const i in IT)if(!ids[i]){IT[i].hide();delete IT[i]}}
const ago=s=>s<60?Math.floor(s)+'초 전':Math.floor(s/60)+'분 전';
/* 화면 밖 화살표 */
function arrows(){const box=$('arws'),m=my(),out=[];if(view=='play'&&m&&mapOk&&S.ph=='play'){const w=innerWidth,H=innerHeight,L=[];
  if(m.fx.nose&&m.nt&&S.p[m.nt]){const o=S.p[m.nt];L.push([o.x,o.y,'#ff9d80',1])}
  if(m.role=='S'&&!m.out)for(const i in S.p){const o=S.p[i];if(o.role=='D'&&vis(i)=='ghost'&&o.la<25)L.push([o.lx,o.ly,'#46dcbc'])}
  if(S.cfg.mode=='jail'&&m.role=='D'&&!m.jail&&Object.values(S.p).some(p=>p.jail))L.push([0,0,'#ffe7a3']);
  if(S.cfg.mode=='lan'&&m.role=='D'&&!m.out)S.L.filter(l=>l.k=='lan').sort((a,b)=>hyp(a.x-me.x,a.y-me.y)-hyp(b.x-me.x,b.y-me.y)).slice(0,2).forEach(l=>L.push([l.x,l.y,'#ffd86d']));
  const mp=map.project(LL(me.x,me.y));for(const a of L){const p=map.project(LL(a[0],a[1]));if(!a[3]&&p.x>10&&p.x<w-10&&p.y>96&&p.y<H-100)continue;const an=Math.atan2(p.y-mp.y,p.x-mp.x);let x,y;if(a[3]){x=mp.x+Math.cos(an)*74;y=mp.y-20+Math.sin(an)*74}else{x=clamp(p.x,24,w-24);y=clamp(p.y,118,H-118)}out.push([x,y,an,a[2]])}}
 while(box.children.length<out.length)box.append(mkEl('arw','<svg viewBox="0 0 34 34"><path d="M4 6l27 11L4 28l6-11z" stroke="#1c1838" stroke-width="2.5"/></svg>'));for(let i=0;i<box.children.length;i++){const e=box.children[i],a=out[i];e.style.opacity=a?1:0;if(a){e.style.transform=`translate3d(${a[0].toFixed(1)}px,${a[1].toFixed(1)}px,0) rotate(${a[2].toFixed(2)}rad)`;if(e.c!==a[3]){e.c=a[3];e.querySelector('path').setAttribute('fill',a[3])}}}}
/* ===== 그리기 고리 ===== */
let lf=now(),follow=true,hudT=0,smp=0,hb=0,saidW=0;
function frame(){requestAnimationFrame(frame);const t=now(),dt=Math.min(.1,(t-lf)/1000);lf=t;frN++;music(dt);drawFx(dt);if(mapOk&&!(S&&gps()&&view=='play')&&!document.hidden)waves(dt);
 if(view=='home'&&mapOk){map.jumpTo({center:C,bearing:(map.getBearing()+dt*2.2),zoom:map.getZoom(),pitch:58});return}
 if(!S||!mapOk&&view!='play')return;
 if(view=='play'&&S.ph!='load'){if(!isHost()&&S.ph!='end')soft(dt);moveMe(dt);drawMk(dt);drawZone(S.z);arrows();if(mapOk&&gps()||S.ph=='ready')placeAll();
  if(!mapOk);else if(follow&&S.ph!='ready'){const k=1-Math.exp(-7*dt);cam.x+=(me.x-cam.x)*k;cam.y+=(me.y-cam.y)*k;if(!gps()){const a=cam.b*Math.PI/180;map.jumpTo({center:LL(cam.x+Math.sin(a)*9,cam.y+Math.cos(a)*9),zoom:lerp(map.getZoom(),zS(),k*.5),pitch:lerp(map.getPitch(),cam.p,Math.min(1,k*2.5)),bearing:cam.b})}else if(!map.isMoving()&&hyp(me.x-cam.gx||0,me.y-cam.gy||0)>4){cam.gx=me.x;cam.gy=me.y;map.easeTo({center:LL(me.x,me.y),duration:700})}}
  else if(S.ph=='ready'){cam.x=me.x;cam.y=me.y}
  smp-=dt;if(smp<=0&&playing()){smp=gps()?3:.8;for(const i in S.p){const p=S.p[i];if(p.out||p.wait)continue;const r=i===MYID?me:p;(T[i]=T[i]||[]).push([+(tot()-0),+r.x.toFixed(1),+r.y.toFixed(1)])}if(S.cfg.w=='snow'&&!gps())foot()}
  heart(dt);hudT-=dt;if(hudT<=0){hudT=.1;hud()}}
 if(view=='end')endFrame(dt)}
const zS=()=>clamp(Math.log2(Math.min(innerWidth,innerHeight*.8)*mLng*360/(512*112)),16.6,18.6);
let tT=0;const tot=()=>S.ph=='play'?TIMES[S.cfg.move][S.cfg.ti]-S.t:-S.t;
function soft(dt){S.t-=dt;if(S.ph=='play')S.rv-=dt;for(const i in S.p)if(S.p[i].la)S.p[i].la+=dt}
function foot(){const fs=[],m=my();for(const i in T){const p=S.p[i];if(!p||p.out||i===MYID||m&&!m.out&&p.role===m.role)continue;const a=T[i],n=a.length;for(let k=Math.max(0,n-13);k<n-1;k++)if(hyp(a[k][1]-me.x,a[k][2]-me.y)<60)fs.push({type:'Feature',properties:{o:(k-n+14)/18},geometry:{type:'Point',coordinates:LL(a[k][1],a[k][2])}})}setSrc('ft',fs)}
function heart(dt){const m=my();if(!m||m.role!='D'||m.out||m.jail||S.ph!='play')return;hb-=dt;const n=near(Object.assign({},m,{x:me.x,y:me.y}),'S');let d=1e9;for(const i in S.p){const o=S.p[i];if(o.role=='S'&&!o.out)d=Math.min(d,hyp(o.x-me.x,o.y-me.y))}const lim=gps()?90:46;if(d<lim&&hb<=0){const f=1-d/lim;hb=lerp(1.1,.42,f);SFX.heart(.25+f*.6);buzz(gps()?70:18)}if(gps()&&d<60&&now()-saidW>25000){saidW=now();speak('술래가 가까이 있어요')}}
/* ===== 위 정보 ===== */
const mmss=t=>{t=Math.max(0,Math.ceil(t));return(t/60|0)+':'+String(t%60).padStart(2,'0')};
let lastHot=-1;const setT=(e,t)=>{if(e.textContent!==t)e.textContent=t};
function hud(){const m=my(),on=S.ph!='ready'&&S.ph!='load'&&S.ph!='end';$('hud').hidden=$('foot').hidden=$('side').hidden=!on;{const st=on&&(!gps()||QA.has('fakegps'));$('touch').hidden=$('pad').hidden=!st;$('north').hidden=!st||!cam.b;document.body.classList.toggle('stick',!!st)}if(!on||!m)return;
 const D=m.role=='D';$('hud').className=D?'D':'S';const dl=alive('D').filter(i=>!S.p[i].jail).length,all=Object.values(S.p).filter(p=>!p.wait).length;
 const rh=m.wait?'다음 판부터 함께해요':m.out?'구경 중':m.jail?'옥에 갇힘':D?'숨는 사람':'술래';const sub=(S.cfg.mode=='lan'?`초롱 ${S.lan}/${S.lanN} · `:'')+`남은 사람 ${dl} · ${Math.floor(m.sc)}점`;const rk=rh+'|'+sub;if($('role').dataset.k!==rk){$('role').dataset.k=rk;$('role').innerHTML=esc(rh)+'<small>'+esc(sub)+'</small>'}
 setT($('clock'),mmss(S.t));let a,b='',fr=0,hot=0;
 if(S.ph=='hide'){a=D?'술래가 눈을 감고 있어요. 멀리 숨으세요!':'눈 감고 세는 중…';fr=S.t/K().hide}
 else{const every=REVS[S.cfg.move][S.cfg.rv];if(S.rv<S.t-3){a='머리카락 보일 때까지';b=S.rv>60?mmss(S.rv):Math.max(0,Math.ceil(S.rv))+'초';hot=S.rv<=5;const c=Math.ceil(S.rv);if(hot&&c!==lastHot&&c>0){lastHot=c;SFX.warn();if(c==5)speak('곧 자리가 드러나요')}if(gps()&&c==30&&lastHot!=30){lastHot=30;speak('30초 뒤 자리가 드러나요')}}else{a='이제 자리 공개는 없어요';b='끝까지 버티면 +6'}fr=S.rv/every}
 if(m.oz>0&&S.ph=='play'){a='놀이터 밖이에요! 돌아오세요';b=m.oz>4?'자리 공개 중':Math.ceil(4-m.oz)+'초';hot=1}else if(m.fx.bell){a='방울이 달려 자리가 보여요';b=Math.ceil(m.fx.bell)+'초';hot=1}
 setT($('revT'),a);setT($('revN'),b);$('revB').style.transform=`scaleX(${clamp(fr,0,1)})`;$('rev').className=hot?'hot':'';
 const bl=S.ph=='hide'&&!D,big=$('big');if(bl&&!big.dataset.w){big.hidden=false;big.className='blind';const n=Math.ceil(S.t);if(big.dataset.n!=n||big.dataset.k!='b'){big.dataset.k='b';big.dataset.n=n;big.innerHTML=`<h2>${n}</h2><p>꼭꼭 숨어라, 머리카락 보일라</p>${gps()?'<p style="font-weight:500;font-size:16px">진짜로 눈을 감고 기다려 주세요</p>':''}`;SFX.count();if(gps()&&n<=5)speak(String(n))}}else if(big.dataset.k=='b'&&!bl){big.hidden=true;big.dataset.k=''}
 for(let i=0;i<2;i++){const s=$('s'+i),k=!m.out&&!m.jail&&m.it[i]||'';if(s.dataset.k!==k){s.dataset.k=k;s.className='slot'+(k?'':' no');s.innerHTML=k?ico(k)+ITEMS[k][0]:'빈칸';s.setAttribute('aria-label',k?ITEMS[k].join(': '):'빈 아이템 칸')}}
 const ac=$('act'),al=gps()&&!m.out&&!m.jail&&S.ph=='play';ac.hidden=!al;if(al)setT(ac.children[1],D?'잡혔어요':'잡았다!');
 $('bloc').hidden=follow||!gps();
 let h='';if(S.ph=='play'&&!m.out){if(gps()&&!me.on)h=gErr||'내 위치를 찾는 중이에요';else if(gps()&&me.acc>40)h='위치 신호가 약해요 (오차 '+Math.round(me.acc)+'m)';else if(m.fx.nose&&S.p[m.nt])h=`${S.p[m.nt].n}까지 ${Math.round(hyp(S.p[m.nt].x-me.x,S.p[m.nt].y-me.y))}m`;else if(!gps()&&!store.get('boilla-t1')){h=D?'벽 뒤에 가만히 있으면 머리카락만 보여요':'사람 모양이 보이면 부딪혀 잡으세요';if(tot()>14)store.set('boilla-t1',1)}else if(S.cfg.mode=='jail'&&S.jt>0)h='구출 중… '+Math.ceil(3-S.jt)}else if(S.ph=='hide'&&D&&!gps())h=matchMedia('(pointer:coarse)').matches?'왼쪽 방향키로 달리고, 화면을 끌면 시점이 돌아요':'방향키나 WASD로 달리고, 마우스로 끌면 시점이 돌아요';
 $('hint').hidden=!h;setT($('hint'),h);
 const q=m.q,as=$('ask');if(q){if(as.hidden){as.hidden=false;as.innerHTML=`<b></b><div class="seg"><button class="btn p" id="aY">잡혔어요</button><button class="btn k" id="aN">아니에요</button></div>`;$('aY').onclick=()=>{as.hidden=true;doAct('ans',1)};$('aN').onclick=()=>{as.hidden=true;doAct('ans',0)};SFX.warn();buzz([200,80,200]);speak(nm(q.by)+' 님이 잡았대요. 맞아요?')}setT(as.firstChild,ga(nm(q.by))+' 잡았대요 ('+Math.max(0,Math.ceil(q.t))+')')}else as.hidden=true}
function slot(i){const m=my(),k=m&&m.it[i];if(!k||m.out||m.jail)return;audio();doAct('use',k)}
$('s0').onclick=()=>slot(0);$('s1').onclick=()=>slot(1);
{let ht=0;const a=$('act'),st=()=>{audio();const m=my();if(!m)return;if(m.role=='S')return void doAct('grab');ht=now();a.firstElementChild.style.transition='transform .9s linear';a.firstElementChild.style.transform='scaleX(1)';clearTimeout(a.t);a.t=setTimeout(()=>{doAct('self');en()},900);toast('꾹 누르고 있으면 잡힌 걸로 알려요')},en=()=>{clearTimeout(a.t);a.firstElementChild.style.transition='none';a.firstElementChild.style.transform=''};a.onpointerdown=st;a.onpointerup=a.onpointerleave=a.onpointercancel=en;a.oncontextmenu=e=>e.preventDefault()}
const sIco=()=>{$('bsnd').innerHTML=`<svg viewBox="0 0 24 24"><path d="M3 9h5l6-5v16l-6-5H3z" fill="#fff"/>${snd?'<path d="M17 8q3 4 0 8M20 5q5 7 0 14" stroke="#fff" stroke-width="2" fill="none"/>':'<path d="M17 9l6 6M23 9l-6 6" stroke="#fff" stroke-width="2.4"/>'}</svg>`};
$('bsnd').onclick=()=>{snd=!snd;store.set('boilla-snd',snd?1:0);audio();if(mg)mg.gain.value=snd?.8:0;sIco()};sIco();
$('bmenu').onclick=()=>menu();$('bloc').onclick=()=>{follow=true;cam.gx=1e9;map.easeTo({center:LL(me.x,me.y),zoom:17,duration:500})};
$('bchat').onclick=()=>{const q=$('quick');if(!q.hidden){q.hidden=true;return}const D=my()&&my().role=='D';q.innerHTML=(D?['이쪽 위험해!','나 구해줘!','모이자','난 숨었어']:['이쪽으로 갔어!','내가 막을게','흩어져서 찾자','여기 없어']).map(t=>`<button>${t}</button>`).join('')+'<form><input type="text" maxlength="30" placeholder="직접 쓰기" aria-label="같은 편에게 할 말"><button>보내기</button></form>';q.hidden=false;q.querySelectorAll(':scope>button').forEach(b=>b.onclick=()=>{chat(b.textContent);q.hidden=true});q.querySelector('form').onsubmit=e=>{e.preventDefault();chat(q.querySelector('input').value);q.hidden=true}};
let tt;function toast(t){const e=$('toast');e.textContent=t;e.className='on';clearTimeout(tt);tt=setTimeout(()=>e.className='',2600)}
let bt;function word(a,b,ms){const g=$('big');g.dataset.k='';g.dataset.w=1;g.hidden=false;g.className='word';g.style.background='transparent';g.innerHTML=`<h2 style="color:#ffe7a3;-webkit-text-stroke:12px #1c1838;paint-order:stroke fill">${a}</h2>${b?`<p style="background:#1c1838;padding:6px 14px">${esc(b)}</p>`:''}`;clearTimeout(bt);bt=setTimeout(()=>{g.hidden=true;g.style.background='';g.dataset.w=''},ms)}
function countdown(){const g=$('big'),rn=S.rn;let n=3;cam.gx=1e9;cam.b=0;cam.p=52;const f=()=>{if(!S||S.rn!==rn||view!='play'){g.hidden=true;return}if(n<1)return;g.dataset.k='';g.dataset.w=1;g.hidden=false;g.className='';g.style.background='';g.innerHTML=`<h2>${n}</h2>`;SFX.count();buzz(60);n--;setTimeout(f,1000)};f();if(mapOk&&!gps())map.easeTo({center:LL(me.x,me.y+9),zoom:zS(),pitch:52,bearing:0,duration:2800});else if(mapOk)map.easeTo({center:C,zoom:zoomFor(S.cfg.R)+.3,pitch:45,duration:2500})}
function roleCard(){const m=my(),g=$('big');if(!m)return;const D=m.role=='D';g.dataset.k='';g.dataset.w=1;g.hidden=false;g.style.background='';g.className=m.role+' word';g.innerHTML=`<div class="c">${face(m.h,m.role)}</div><h2>${D?'숨어라!':'술래!'}</h2><p>${D?'잡히지 말고 끝까지 숨으세요':'숨은 사람을 모두 찾으세요'}</p>`;SFX.go();buzz([100,50,100]);speak(D?'숨어라. 술래가 셀 동안 멀리 가세요':'당신이 술래예요. 눈을 감고 세어 주세요');clearTimeout(bt);bt=setTimeout(()=>{g.hidden=true;g.dataset.w=''},1900)}
const showLoad=t=>{$('load').hidden=false;$('load').textContent=t},hideLoad=()=>{$('load').hidden=true};
/* ===== 끝 화면 ===== */
let replay=null;
function endView(){setTimeout(()=>{if(!S||S.ph!='end')return;view='end';for(const i of['hud','foot','side','touch','pad','north','quick','ask','hint'])$(i).hidden=true;padEnd();look=null;$('arws').innerHTML='';$('sky').className='';setSrc('ft',[]);const m=my(),w=m&&m.role==S.end.win;w?SFX.win():SFX.lose();speak(S.end.win=='D'?'숨은 쪽이 이겼어요':'술래가 이겼어요');word(S.end.win=='D'?'못 찾겠다!':'다 찾았다!',S.end.why,2000);
  if(mapOk){drawZone({x:0,y:0,r:S.cfg.R});map.easeTo({center:C,zoom:zoomFor(S.cfg.R),pitch:20,bearing:0,duration:1500})}replay={t:-1.6,k:Object.keys(T).filter(i=>S.p[i])};setTimeout(()=>{if(view=='end'){drawEnd();if(mapOk)fitZone(S.cfg.R,{ms:900})}},1900)},900)}
const TC=['#ffd23f','#46dcbc','#ff8fb0','#8fdcff','#b9a2ff','#a8e05f','#ffb27a','#fff'];
function endFrame(dt){if(!replay||!mapOk)return;replay.t+=dt;const f=clamp(replay.t/11,0,1);if(replay.t>14)replay.t=0;if((replay.c=(replay.c||0)+dt)<.07&&f<1)return;replay.c=0;const fs=[];replay.k.forEach((i,n)=>{const a=T[i],p=S.p[i];if(!p||!a||a.length<2)return;const tm=TIMES[S.cfg.move][S.cfg.ti],e=a[a.length-1][0],t0=Object.values(T).reduce((m,q)=>Math.min(m,q[0][0]),0),te=Object.values(T).reduce((m,q)=>Math.max(m,q[q.length-1][0]),0),t=lerp(t0,te,f);const pts=a.filter(q=>q[0]<=t).slice(-60);if(pts.length>1)fs.push({type:'Feature',properties:{c:p.role=='S'?'#ff6a3d':TC[n%7]},geometry:{type:'LineString',coordinates:pts.map(q=>LL(q[1],q[2]))}});const l=pts[pts.length-1]||a[0],r=R[i];if(r){r.mk.setLngLat(LL(l[1],l[2]));r.mk.addTo();r.mk.put();if(r.v!=='rp'){r.v='rp';r.cls=r.key='';r.el.className='pin mk '+p.role+(i===MYID?' me':'');drawDot(r,p.h,p.role,0,0,false);r.el.children[1].textContent=i===MYID?'나':p.n}}});setSrc('tr',fs)}
function drawEnd(){const L=Object.keys(S.p).filter(i=>!S.p[i].wait).sort((a,b)=>S.p[b].sc-S.p[a].sc),best=(f)=>L.slice().sort((a,b)=>f(S.p[b])-f(S.p[a]))[0],tg={};const c=best(p=>p.ca),d=best(p=>p.dist||0);if(L.length>2&&!L.every(i=>i===MYID||S.p[i].bot)){if(S.p[c].ca>1)tg[c]='귀신같은 술래';if((S.p[d].dist||0)>100&&!tg[d])tg[d]='발바닥에 불났다'}
 sheet(`<h2>${S.end.win=='D'?'숨은 쪽 승리':'술래 승리'}</h2><p>${esc(S.end.why)}. 지도에서 모두가 지나온 길을 보여주고 있어요.</p><ol class="ppl">${L.map((i,n)=>{const p=S.p[i];return`<li><b class="rk">${n+1}</b>${face(p.h,p.role)}<div>${esc(i===MYID&&p.n!='나'?p.n+' (나)':p.n)} <em class="${p.role}">${p.role=='S'?'술래':'숨은이'}</em><div class="note">${tg[i]?tg[i]+' · ':''}${p.ca?p.ca+'명 잡음':p.role=='D'?mmss(p.al)+' 버팀':'0명 잡음'}${p.dist>5?' · '+(p.dist>999?(p.dist/1000).toFixed(1)+'km':Math.round(p.dist)+'m'):''} · 합계 ${p.tot}점</div></div><b class="pt">${p.sc}</b></li>`}).join('')}</ol>`,'<span id="eb" style="display:contents"></span>');drawEndBtns(1)}
function drawEndBtns(f){const e=$('eb');if(!e)return;const h=isHost();if(!f&&e.dataset.h===String(h))return;e.dataset.h=String(h);e.innerHTML=h?'<button class="btn s k" id="eS">설정 바꾸기</button><button class="btn" id="eA">한 판 더</button>':'<button class="btn s k" id="eX">나가기</button><button class="btn p" disabled>방장을 기다리는 중</button>';if(h){$('eS').onclick=()=>{back()};$('eA').onclick=()=>{audio();for(const i in S.p){S.p[i].wait=0}startRound()}}else $('eX').onclick=()=>leave()}
function back(){S.ph='lobby';for(const i in S.p){S.p[i].wait=0;S.p[i].role='';if(!S.p[i].bot&&i!=MYID)S.p[i].rd=0}S.ev=[];tS=99;clearMk();setSrc('tr',[]);view='room';pre.ph='lobby';drawRoom(1)}
/* ===== 종이 창 ===== */
function sheet(h,end){const s=$('sheet');const top=s.hidden?0:(s.querySelector('.in')||{}).scrollTop||0;s.hidden=false;s.className='sheet'+(view=='room'||view=='end'?' half':'');s.innerHTML=`<div class="in">${h}</div>${end?`<div class="end">${end}</div>`:''}`;s.firstChild.scrollTop=top}
const closeSheet=()=>{$('sheet').hidden=true;$('sheet').innerHTML='';lastR=''};
const hairPick=()=>`<div class="hairs">${DN.map((h,i)=>`<button data-hair="${i}" class="${i==myHair?'on':''}" aria-label="${h}">${face(i,'D')}</button>`).join('')}</div>`;
const bindHair=()=>$('sheet').querySelectorAll('[data-hair]').forEach(b=>b.onclick=()=>{myHair=+b.dataset.hair;store.set('boilla-hair',myHair);$('sheet').querySelectorAll('[data-hair]').forEach(x=>x.className=x===b?'on':'');SFX.tap()});
const err=t=>t?`<div class="err">${esc(t)}</div>`:'';
function drawPeek(){$('peek').innerHTML=face(myHair,'D');$('pN').textContent=DN[myHair]}
const turnPeek=d=>{audio();SFX.tap();myHair=(myHair+d+8)%8;store.set('boilla-hair',myHair);drawPeek()};
function home(){view='home';document.body.classList.add('title');closeSheet();$('home').hidden=false;$('big').hidden=true;$('toast').className='';hideLoad();for(const i of['hud','foot','side','touch','pad','north','quick','ask','hint'])$(i).hidden=true;$('arws').innerHTML='';clearMk();setSrc('tr',[]);setSrc('ft',[]);wx='clear';$('sky').className='';drawPeek();day=skyOf(store.get('boilla-sky')||'auto');document.body.classList.toggle('day',day);$('skyB').innerHTML=day?'<svg viewBox="0 0 24 24"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z" fill="#ffe7a3"/></svg>':'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5" fill="#ffd23f"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4M4 4l3 3M17 17l3 3M20 4l-3 3M7 17l-3 3" stroke="#ffd23f" stroke-width="2.4"/></svg>';if(mapOk){useMap(true,STAGES[0].c).then(()=>{if(view=='home'){G=null;decor(230);drawZone({x:0,y:0,r:135});map.jumpTo({center:C,zoom:innerWidth<700?16.5:17,pitch:58})}})}}
function leave(m){if(net){if(isHost()&&S&&S.ord.some(i=>i!=MYID&&!S.p[i].bot)){const n=S.ord.find(i=>i!=MYID&&!S.p[i].bot&&S.p[i].on);if(n){S.ep++;S.host=n;delete S.p[MYID];S.ord=S.ord.filter(i=>i!=MYID);sendState()}}send({k:'bye'});setTimeout(netClose,0)}S=null;pre={};acts=[];stopGps();try{wl&&wl.release()}catch(e){}history.replaceState(null,'',location.pathname+location.search);home();if(m)toast(m)}
function palSheet(m){const pc=cleanCode(location.hash.slice(1));$('home').hidden=true;view='join';sheet(`<h2>친구랑 하기</h2>${err(m)}<h3>내 이름</h3><input type="text" id="nm" maxlength="8" placeholder="이름 (8글자까지)" value="${esc(myName)}"><h3>내 머리카락</h3>${hairPick()}<h3>초대코드로 들어가기</h3><div class="seg"><input type="text" id="code" maxlength="6" autocapitalize="characters" autocomplete="off" placeholder="6글자" value="${pc}" style="flex:1 1 140px"><button class="on" id="jn" style="flex:0 0 110px">들어가기</button></div><p class="note">방은 최대 ${MAXP}명까지. 지금 같이 있는 친구와도, 멀리 있는 친구와도 할 수 있어요.</p>`,'<button class="btn s k" id="bk">뒤로</button><button class="btn" id="mk">새 방 만들기</button>');bindHair();$('bk').onclick=home;
 const nmOk=()=>{myName=$('nm').value.trim().slice(0,8);if(!myName){palSheet('이름을 먼저 적어 주세요.');return false}store.set('boilla-name',myName);audio();return true};
 $('mk').onclick=()=>{if(!nmOk())return;solo=false;const c=randS(6);mkRoom(c);if(S.cfg.bots>0)S.cfg.bots=0;netOpen(c,cb);history.replaceState(null,'','#'+c);view='room';pre.ph='lobby';room0()};
 $('jn').onclick=()=>{const c=cleanCode($('code').value);if(!nmOk())return;if(c.length!=6){palSheet('초대코드 6글자를 적어 주세요.');return}solo=false;S=null;netOpen(c,cb);history.replaceState(null,'','#'+c);view='room';pre={};drawRoom()}}
let geo=null,geoSt='',nearS=[];
const PK={park:'공원',school:'학교',college:'대학교',stadium:'경기장',railway:'역',library:'도서관',town_hall:'관공서',playground:'놀이터',museum:'박물관',attraction:'명소',castle:'옛터',garden:'정원'};
async function findMe(force){if(!mapOk||geoSt=='ing'||geo&&!force)return;if(!navigator.geolocation){geoSt='no';return}geoSt='ing';drawRoom(1);
 navigator.geolocation.getCurrentPosition(async p=>{geo=[p.coords.longitude,p.coords.latitude];geoSt='map';drawRoom(1);await lookAround();geoSt='ok';if(S&&view=='room'&&isHost()&&S.cfg.move=='stick'&&!room0.pick&&nearS[0])setCfg({sg:nearS[0]});else drawRoom(1)},e=>{geoSt=e.code==1?'deny':'no';drawRoom(1)},{enableHighAccuracy:false,timeout:15000,maximumAge:60000})}
/* 둘레 지도에서 이름난 곳을 찾아 동네로 만든다. 집 위치가 그대로 드러나지 않게 가운데는 200m쯤 칸에 맞춘다. */
async function lookAround(){const c=[Math.round(geo[0]*400)/400,Math.round(geo[1]*500)/500];nearS=[{n:'우리 동네',s:'지금 있는 곳 둘레',c,w:'clear',me:1}];
 await useMap(false,geo);if(view!='room')return;map.jumpTo({center:geo,zoom:14.05,pitch:0,bearing:0});await waitIdle(9000);let P=[],T0=[];try{P=map.querySourceFeatures('w',{sourceLayer:'poi'});T0=map.querySourceFeatures('w',{sourceLayer:'place'})}catch(e){}
 const nme=f=>f.properties['name:ko']||f.properties.name,D=f=>{const q=f.geometry.coordinates;return hyp((q[0]-geo[0])*mLng,(q[1]-geo[1])*mLat)};
 const t=T0.filter(f=>nme(f)&&/suburb|quarter|neighbourhood|village|town/.test(f.properties.class)).sort((a,b)=>D(a)-D(b))[0];if(t&&D(t)<2500)nearS[0].n='우리 동네 ('+nme(t).slice(0,9)+')';
 const got=[c];for(const f of P.filter(f=>f.geometry.type=='Point'&&nme(f)&&(PK[f.properties.class]||PK[f.properties.subclass])).sort((a,b)=>D(a)-D(b))){const q=f.geometry.coordinates,n=nme(f);if(D(f)>2600||nearS.length>8)break;if(nearS.some(x=>x.n==n)||got.some(g=>hyp((g[0]-q[0])*mLng,(g[1]-q[1])*mLat)<230))continue;got.push(q);const d=D(f);nearS.push({n:n.slice(0,14),s:(PK[f.properties.class]||PK[f.properties.subclass])+' · '+(d<950?Math.round(d/50)*50+'m':(d/1000).toFixed(1)+'km'),c:[+q[0].toFixed(5),+q[1].toFixed(5)],w:'clear'})}
 showStage.k=''}
async function room0(){room0.pick=0;S.cfg.day=skyOf(S.cfg.sky);drawRoom(1);await showStage();if(isHost()&&S&&S.cfg.move=='stick'){if(geo&&nearS[0])setCfg({sg:nearS[0]});else findMe()}}
async function showStage(){if(!S||!mapOk||view!='room')return;const c=S.cfg,k=[c.move,c.sg.n,c.c.join(),c.R,c.day].join();if(showStage.k===k)return;showStage.k=k;if(geoSt=='map'){showStage.k='';return}day=!!c.day;G=null;await useMap(c.move=='stick'&&!!c.sg.v,c.c);if(!S||view!='room')return;decor(c.R*1.3);const r=c.R;drawZone({x:0,y:0,r});wx=c.move=='stick'?c.w:'clear';$('sky').className=wx=='fog'?'fog':'';fitZone(r,{})}
let lastR='';
function setCfg(o){Object.assign(S.cfg,o);if('move'in o){if(o.move=='gps'){S.cfg.R=200;S.cfg.c=me.ll||S.cfg.gc||[126.978,37.5665];S.cfg.set=!!me.ll;if(!solo)S.cfg.bots=0;startGps()}else{S.cfg.R=135;S.cfg.c=S.cfg.sg.c;if(geo&&nearS[0]&&!room0.pick)S.cfg.sg=nearS[0],S.cfg.c=S.cfg.sg.c;else if(!geo)findMe()}}if(o.sg){S.cfg.c=o.sg.c;S.cfg.w=o.sg.w}if(o.sky){S.cfg.day=skyOf(o.sky);store.set('boilla-sky',o.sky)}if(solo&&S.cfg.bots<1)S.cfg.bots=5;syncBots();store.set('boilla-cfg2',Object.assign({},S.cfg,{sg:STAGES[0],c:STAGES[0].c,w:'clear',R:135,move:'stick',gc:undefined,set:0}));tS=99;SFX.tap();drawRoom(1);showStage()}
function gpsRoom(){if(!S||!gps())return drawRoom();if(isHost()&&!S.cfg.set&&me.ll){S.cfg.c=me.ll;S.cfg.set=true;tS=99;showStage.k='';showStage()}drawRoom()}
const stB=(x,i,c)=>`<button data-sg="${i}" class="${x.n==c.sg.n&&x.c[0]==c.sg.c[0]?'on':''}"><span>${esc(x.n)}<br><small>${esc(x.s)}</small></span></button>`;
const segs=(k,a,cur)=>`<div class="seg">${a.map(([v,t,s])=>`<button data-k="${k}" data-v="${v}" class="${String(v)==String(cur)?'on':''}">${t}${s?`<small>${s}</small>`:''}</button>`).join('')}</div>`;
function drawRoom(force){if(view!='room')return;if(!S){sheet(`<h2>방을 찾는 중…</h2>${err(net&&net.err)}<p>코드 ${esc(net?net.code:'')} 방의 방장을 기다리고 있어요. ${net&&now()-net.born>9000?'방이 닫혔거나 코드가 다를 수 있어요.':''}</p>`,'<button class="btn k" id="bk">나가기</button>');$('bk').onclick=()=>leave();if(net&&!drawRoom.t)drawRoom.t=setTimeout(()=>{drawRoom.t=0;if(!S){hi();drawRoom()}},3000);return}
 const c=S.cfg,h=isHost(),g=c.move=='gps',P=S.ord.filter(i=>S.p[i]),hum=P.filter(i=>!S.p[i].bot),m=my(),far=g&&me.ll&&c.set?hyp(...XYc(me.ll,c.c)):0;
 const key=JSON.stringify([c,h,geoSt,nearS.length,P.map(i=>[i,S.p[i].n,S.p[i].h,S.p[i].rd,S.p[i].on,S.p[i].tot]),me.on,gErr,net&&net.ok,net&&net.err,far>c.R*2?Math.round(far/50):0]);if(!force&&key===lastR)return;lastR=key;if(!h)showStage();
 const need=g&&!me.on,wait=hum.filter(i=>!S.p[i].rd),few=P.filter(i=>S.p[i].on).length<2;
 const head=solo?'<h2>혼자 놀기</h2>':`<div class="inv"><span>초대코드<br><b>${esc(S.code)}</b></span><button id="iv">초대 링크 보내기</button></div>${err(net&&net.err)}`;
 const ppl=solo?'':`<h3>모인 사람 ${hum.length}명</h3><ul class="ppl">${hum.map(i=>{const p=S.p[i];return`<li>${face(p.h,'D')}${esc(p.n)}${i===MYID?' (나)':''}<span>${i===S.host?'방장':!p.on?'연결 끊김':p.rd?'준비 끝':'준비 전'}${p.tot?' · '+p.tot+'점':''}</span>${h&&i!==MYID?`<button data-kick="${i}" class="note" style="min-height:44px;padding:0 6px">내보내기</button>`:''}</li>`}).join('')}</ul>`;
 let set='';
 if(h){const gl=g?`${me.ll||c.set?`<p class="note">지도를 톡 누르면 놀이터 가운데가 옮겨져요. 공원이나 운동장처럼 차가 없는 곳으로 정하세요.</p>`:''}<h3>놀이터 크기: 반지름 ${c.R}m</h3><input type="range" id="rr" min="60" max="400" step="20" value="${c.R}" aria-label="놀이터 반지름">`:`<h3>내 둘레 동네</h3>${geoSt=='ok'?`<div class="card">${nearS.map((x,i)=>stB(x,'n'+i,c)).join('')}</div>`:geoSt=='ing'||geoSt=='map'?'<p>내 위치 둘레를 찾아보는 중이에요…</p>':`<div class="seg"><button id="fm">내 위치로 동네 부르기</button></div>${geoSt=='deny'?'<p class="note">위치 권한이 꺼져 있어요. 브라우저 설정에서 이 사이트의 위치를 허용하면 우리 동네가 나와요.</p>':geoSt=='no'?'<p class="note">위치를 찾지 못했어요. 다시 눌러 주세요.</p>':''}`}${!solo&&geoSt=='ok'?'<p class="note">고른 동네는 방 친구들에게도 보여요.</p>':''}<h3>여행 가기</h3><div class="card">${STAGES.map((x,i)=>stB(x,'s'+i,c)).join('')}</div><h3>날씨</h3>${segs('w',[['clear','맑음'],['fog','안개'],['snow','눈'],['bolt','번개']],c.w)}${c.w!='clear'?`<p class="note">${WX[c.w]}</p>`:''}`;
  set=`<h3>어디서 할까요</h3>${segs('move',[['stick','집에서','방향키로 달리기'],['gps','밖에서','GPS로 진짜 뛰기']],c.move)}<h3>하늘</h3>${segs('sky',[['auto','지금 시간'],['day','낮'],['night','달밤']],c.sky)}${gl}<h3>놀이</h3><div class="card m">${Object.keys(MODES).map(k=>`<button data-k="mode" data-v="${k}" class="${k==c.mode?'on':''}"><span>${MODES[k].n}</span><small>${MODES[k].d}</small></button>`).join('')}</div>
  ${solo?`<h3>내 역할</h3>${segs('want',[['D','숨기'],['S','술래']],c.want)}`:''}<h3>시간</h3>${segs('ti',TIMES[c.move].map((t,i)=>[i,t/60+'분']),c.ti)}<h3>자리 공개 간격</h3>${segs('rv',REVS[c.move].map((t,i)=>[i,t<60?t+'초':t/60+'분']),c.rv)}<h3>술래 수</h3>${segs('hn',[1,2,3,4].filter(n=>n<Math.max(2,P.length)).map(n=>[n,n+'명']),c.hn)}
  <h3>${solo?'컴퓨터 상대':'컴퓨터 끼우기'}</h3>${segs('bots',(solo?[1,3,5,7,10]:[0,2,4,6]).map(n=>[n,n?n+'명':'없음']),c.bots)}${c.bots?`<h3>컴퓨터 솜씨</h3>${segs('df',[[0,'느긋'],[1,'보통'],[2,'날쌤']],c.df)}`:''}`}
 else set=`<h3>이번 판</h3><p><b>${MODES[c.mode].n}</b> · ${g?`밖에서 GPS로, 반지름 ${c.R}m`:esc(c.sg.n)} · ${c.day?'낮':'달밤'}<br>${TIMES[c.move][c.ti]/60}분 · 술래 ${c.hn}명<br><span class="note">${MODES[c.mode].d}</span></p>`;
 const gs=g?`${need?err(gErr||'내 위치를 찾고 있어요. 권한을 물으면 허용을 눌러 주세요.'):far>c.R*2?err('놀이터에서 '+(far>999?(far/1000).toFixed(1)+'km':Math.round(far)+'m')+' 떨어져 있어요.'):''}<p class="note">위치는 이 방 사람에게만, 판이 도는 동안만 암호화해 보내고 저장하지 않아요. 화면이 꺼지면 위치도 멈춰요.</p>`:'';
 sheet(head+(g?gs:'')+ppl+set,`<button class="btn s k" id="bk">${solo?'뒤로':'나가기'}</button>`+(h?`<button class="btn" id="go" ${need||few||net&&!net.ok&&!solo?'disabled':''}>${few?'친구를 기다리는 중':wait.length?'그래도 시작 ('+wait.length+'명 준비 전)':'시작'}</button>`:`<button class="btn ${m&&m.rd?'p':''}" id="rd">${g&&!me.on?'위치 켜고 준비':m&&m.rd?'준비 취소':'준비 끝!'}</button>`));
 const q=$('sheet');$('bk').onclick=()=>leave();q.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{audio();const k=b.dataset.k,v=b.dataset.v;setCfg({[k]:/^(move|mode|want|sky|w)$/.test(k)?v:+v})});
 q.querySelectorAll('[data-sg]').forEach(b=>b.onclick=()=>{audio();room0.pick=1;const v=b.dataset.sg;setCfg({sg:v[0]=='n'?nearS[+v.slice(1)]:STAGES[+v.slice(1)]})});if($('fm'))$('fm').onclick=()=>{audio();findMe(1)};
 q.querySelectorAll('.card').forEach(e=>{const o=e.querySelector('.on');if(o)e.scrollLeft=o.offsetLeft-60});
 q.querySelectorAll('[data-kick]').forEach(b=>b.onclick=()=>{send({k:'kick',t:b.dataset.kick});dropP(b.dataset.kick)});
 if($('rr'))$('rr').onchange=e=>setCfg({R:+e.target.value});
 if($('iv'))$('iv').onclick=async()=>{const u=HOME+'#'+S.code;try{if(navigator.share)await navigator.share({title:'머리카락 보일라',text:'숨바꼭질하자! 초대코드 '+S.code,url:u});else{await navigator.clipboard.writeText(u);toast('초대 링크를 복사했어요')}}catch(e){if(e.name!='AbortError')toast('코드 '+S.code+'를 알려 주세요')}};
 if($('go'))$('go').onclick=()=>{audio();if(g)safe(startRound);else startRound()};
 if($('rd'))$('rd').onclick=()=>{audio();if(g&&!me.on){startGps();drawRoom(1);return}const v=m&&m.rd?0:1;if(g&&v)safe(()=>{view='room';doAct('rd',1);drawRoom(1)});else{doAct('rd',v);if(m)m.rd=v;drawRoom(1)}}}
const XYc=(ll,c)=>[(ll[0]-c[0])*111320*Math.cos(c[1]*Math.PI/180),(ll[1]-c[1])*110574];
function safe(f){if(safe.ok)return f();const v=view;view='safe';sheet(`<h2>뛰기 전에 약속!</h2><div class="how">${ico('ice')}<div><b>차도와 물가에는 가지 않기</b>지도에 길이 보여도 차가 다니면 멈춰요.</div>${ico('mag')}<div><b>뛸 때는 화면 보지 않기</b>소리와 진동으로 알려줘요. 소리를 켜 두세요.</div>${ico('run')}<div><b>밤에는 밝은 곳에서</b>담을 넘거나 남의 집에 들어가지 않아요. 어린이는 어른과 함께해요.</div></div>`,'<button class="btn s k" id="sb">돌아가기</button><button class="btn" id="so">약속할게요</button>');$('so').onclick=()=>{safe.ok=1;view=v;audio();speak('좋아요');f()};$('sb').onclick=()=>{view=v;drawRoom(1)}}
function howSheet(from){view='how';$('home').hidden=true;sheet(`<h2>놀이법</h2><div class="how"><span>${face(1,'D')}</span><div><b>숨는 사람</b>끝날 때까지 잡히지 않으면 돼요. 버틴 만큼 점수를 받고, 끝까지 남으면 +6점.</div><span>${face(5,'S')}</span><div><b>술래</b>숨은 사람을 찾아 잡아요. 한 명에 10점. 집에서는 부딪히면, 밖에서는 손으로 잡고 '잡았다!'를 눌러요.</div><span>${face(3,'D',1)}</span><div><b>머리카락 보인다!</b>정해진 시간마다 모두의 자리에 머리카락이 삐죽 드러나요. 드러난 뒤 얼른 옮기세요.</div>${ico('bag')}<div><b>복주머니</b>가까이 가면 아이템을 주워요. 두 개까지 들 수 있어요.</div></div><h3>숨는 사람 아이템</h3><div class="how">${['cap','doll','ice','mag','run'].map(k=>ico(k)+`<div><b>${ITEMS[k][0]}</b>${ITEMS[k][1]}</div>`).join('')}</div><h3>술래 아이템</h3><div class="how">${['crow','bell','nose','run'].map(k=>ico(k)+`<div><b>${ITEMS[k][0]}</b>${ITEMS[k][1]}</div>`).join('')}</div><h3>놀이 다섯 가지</h3>${Object.values(MODES).map(m=>`<p><b>${m.n}</b><br>${m.d}</p>`).join('')}`,'<button class="btn" id="bk">알겠어요</button>');$('bk').onclick=home}
function menu(){if(!S||view!='play')return;if(!$('sheet').hidden){closeSheet();return}sheet(`<h2>잠깐!</h2><p>${solo?'나가면 이 판은 끝나요.':'친구들의 판은 계속돼요.'}</p>${segs('v',[[1,'목소리 안내 켜기'],[0,'끄기']],voice===0?0:voice===1||gps()?1:0)}<h3>화면 끌기</h3>${segs('drag',[[0,'손가락 그대로'],[1,'반대로']],drag)}`,'<button class="btn s k" id="mx">나가기</button><button class="btn" id="mc">계속하기</button>');$('mx').onclick=()=>leave();$('mc').onclick=closeSheet;$('sheet').querySelectorAll('[data-k=drag]').forEach(b=>b.onclick=()=>{SFX.tap();setDrag(+b.dataset.v);b.parentNode.querySelectorAll('button').forEach(o=>o.classList.toggle('on',o===b))});$('sheet').querySelectorAll('[data-k=v]').forEach(b=>b.onclick=()=>{voice=+b.dataset.v;store.set('boilla-voice',voice);closeSheet()})}
$('skyB').onclick=()=>{audio();SFX.tap();store.set('boilla-sky',day?'night':'day');const c=store.get('boilla-cfg2')||{};c.sky=day?'night':'day';store.set('boilla-cfg2',c);home()};
$('pL').onclick=()=>turnPeek(-1);$('pR').onclick=$('peek').onclick=()=>turnPeek(1);
$('hSolo').onclick=()=>{audio();SFX.tap();solo=true;mkRoom('');syncBots();if(S.cfg.bots<1)S.cfg.bots=5;syncBots();$('home').hidden=true;view='room';pre.ph='lobby';showStage.k='';room0()};
$('hPal').onclick=()=>{audio();SFX.tap();showStage.k='';palSheet()};$('hHow').onclick=()=>{audio();SFX.tap();howSheet()};
addEventListener('pagehide',()=>{if(net&&S&&S.ph=='lobby'&&!isHost())send({k:'bye'})});
addEventListener('error',e=>{if(e.message&&!/ResizeObserver/.test(e.message))(window.__errs=window.__errs||[]).push(e.message+' '+e.lineno)});addEventListener('unhandledrejection',e=>{(window.__errs=window.__errs||[]).push('P '+(e.reason&&e.reason.stack||e.reason))});
day=skyOf(store.get('boilla-sky')||'auto');initMap();if(mapOk){map.on('click',e=>{if(view=='room'&&S&&isHost()&&gps()){S.cfg.c=[e.lngLat.lng,e.lngLat.lat];S.cfg.set=true;tS=99;showStage();drawRoom(1);SFX.tap()}});map.on('dragstart',()=>{if(gps())follow=false})}
home();if(!mapOk&&!QA.has('qa')){for(const i of['hSolo','hPal'])$(i).disabled=true;document.querySelector('#home .sub').textContent='이 브라우저는 3D 지도를 그리지 못해요. 크롬, 사파리, 삼성 인터넷 최신판으로 열어 주세요.'}requestAnimationFrame(frame);if((mapOk||QA.has('qa'))&&cleanCode(location.hash.slice(1)).length==6)palSheet();
if(QA.has('qa'))window.BL={get S(){return S},me,get G(){return G},hostStep,finish,act,doAct,T,get view(){return view},startRound,setCfg};
