'use strict';{
const $=s=>document.querySelector(s),T=THREE,TAU=Math.PI*2;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
let seed=77;const sr=(a=0,b=1)=>{seed=(seed*16807)%2147483647;return a+(b-a)*seed/2147483647};
const fmt=n=>{n=Math.floor(n);return n>=1e8?(n/1e8).toFixed(1)+'억':n>=1e4?(n/1e4).toFixed(1)+'만':''+n};

/* ───────── 숫자 조절은 여기서 ───────── */
const CFG={speed:5.6,dashCd:1.5,eatCd:4,baseDmg:8,dmgPerLv:1.1,baseHp:100,hpPerLv:1.07,xpBase:12,xpGrow:1.23,
 mobHp:17,mobHpPerZone:5,mobDmg:7,mobDmgPerZone:1.95,loot:3,lootPerZone:2.6,respawn:11,bossHp:[14,20,24],
 half:9.4,zones:[{z0:-16,arena:-54,gate:-68,lv:5},{z0:-70,arena:-112,gate:-127,lv:11},{z0:-129,arena:-172,gate:-187,lv:17}]};
const ZN=CFG.zones;
const WEAP=[
 {id:'homi',n:'녹슨 호미',d:'앞을 넓게 벤다',k:'arc',rate:.52,m:1,cost:0,seal:0,r:3},
 {id:'poker',n:'달군 부지깽이',d:'멀리 찌르고 여럿을 꿰뚫는다',k:'thrust',rate:.5,m:1.35,cost:60,seal:0,r:5},
 {id:'lid',n:'돌아오는 솥뚜껑',d:'던지면 휘돌아 다시 온다',k:'boom',rate:.95,m:1.55,cost:170,seal:0,r:7},
 {id:'axe',n:'맴맴 쌍도끼',d:'빙 돌며 둘레를 모두 벤다',k:'spin',rate:.72,m:2.3,cost:420,seal:1,r:3.5},
 {id:'bead',n:'콧바람 쇠구슬',d:'멀리서 빠르게 쏜다',k:'shot',rate:.24,m:2.7,cost:900,seal:1,r:9},
 {id:'anvil',n:'천둥 모루',d:'벼락과 함께 내리찍는다',k:'slam',rate:1.05,m:4,cost:2200,seal:2,r:6.5}];
const UPS=[{id:'tooth',n:'이빨 갈기',d:'공격력 +12%'},{id:'belly',n:'뱃심 키우기',d:'체력 +14%'},{id:'foot',n:'발바닥 징',d:'걸음 +3%, 구르기 더 자주'},{id:'nose',n:'콧심 기르기',d:'쇠를 더 멀리서 끌고, 꿀꺽 더 자주'}];
const PERKS=[['fast','잰 손놀림','공격이 15% 빨라진다'],['crit','급소 찾기','20% 확률로 두 배 넘게 아프게'],['orbit','맴도는 쇠공','쇠공이 곁을 돌며 때린다'],['trail','불똥 발자국','걸은 자리에 불이 남는다'],['chain','찌릿 쇳내','때리면 가끔 벼락이 옆으로 튄다'],['heal','쇠는 보약','쇳조각을 먹으면 체력이 찬다'],['shell','두꺼운 껍질','받는 피해가 12% 준다'],['boomroll','쿵 구르기','구르기가 끝나면 터진다'],['greedy','먹성','얻는 쇠가 20% 는다'],['fury','빈속의 힘','체력이 절반 아래면 40% 더 세다']];
const MOBN={kettle:'주전자',nail:'못도치',crab:'가위게',turtle:'솥뚜껑 거북',moth:'초롱나방',frog:'풀무개구리'};
const BOSS=[{n:'가마솥 대왕',s:'boss0',pat:['slam','ring','charge'],gift:'솥뚜껑 갑옷이 돋았다!'},{n:'자물쇠 장군',s:'boss1',pat:['rain','lines','summon','charge'],gift:'어깨에 자물쇠 갑옷이 생겼다!'},{n:'녹 이무기',s:'boss2',pat:['lines','ring','slam','rain','summon'],gift:'황금 뿔이 돋았다!'}];

/* ───────── 저장 ───────── */
const KEY='bulgasari-v1';
const fresh=()=>({lv:1,xp:0,iron:0,seal:0,own:['homi'],weap:'homi',up:{tooth:0,belly:0,foot:0,nose:0},perk:{},boss:0,cycle:0,time:0,pend:0,mute:false});
let S=fresh();
const load=o=>{if(o&&o.lv)S={...fresh(),...o,up:{...fresh().up,...o.up}}};
try{load(JSON.parse(localStorage.getItem(KEY)))}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
window.claude?.hot?.snapshot?.(()=>S);window.claude?.hot?.ready?.(d=>{if(d&&d.lv&&phase==='ready')load(d)});

/* ───────── 도트 그림(코드로 그림) ───────── */
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
function pix(w,h,draw,out='#1a1426'){
 const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),im=g.createImageData(w,h),d=im.data;
 const set=(x,y,col)=>{x|=0;y|=0;if(x<0||y<0||x>=w||y>=h)return;const i=(y*w+x)*4;if(!col){d[i+3]=0;return}const k=hex(col);d[i]=k[0];d[i+1]=k[1];d[i+2]=k[2];d[i+3]=255};
 const P={set,rect(x,y,a,b,col){for(let j=0;j<b;j++)for(let i=0;i<a;i++)set(x+i,y+j,col)},
  ell(cx,cy,rx,ry,r,rot=0){const m=Math.max(rx,ry)+1,co=Math.cos(rot),si=Math.sin(rot);for(let y=Math.floor(cy-m);y<=cy+m;y++)for(let x=Math.floor(cx-m);x<=cx+m;x++){const ax=x-cx,ay=y-cy,u=(ax*co+ay*si)/rx,v=(-ax*si+ay*co)/ry;if(u*u+v*v>1)continue;if(r===null||typeof r==='string'){set(x,y,r);continue}
   let s=-(ax/rx)*.45-(ay/ry)*.85+((x+y)&1?.09:-.09);set(x,y,r[s>.62?3:s>.12?2:s>-.42?1:0]||r[2])}},
  line(x0,y0,x1,y1,t,col){const n=Math.ceil(Math.hypot(x1-x0,y1-y0)*2)+1;for(let i=0;i<=n;i++){const x=lerp(x0,x1,i/n),y=lerp(y0,y1,i/n);if(t<=1)set(Math.round(x),Math.round(y),col);else P.ell(x,y,t/2,t/2,col)}},
  poly(p,r){const ys=p.map(q=>q[1]),a=Math.min(...ys),b=Math.max(...ys);for(let y=Math.floor(a);y<=b;y++){const X=[];p.forEach((q,i)=>{const e=p[(i+1)%p.length];if((q[1]<=y)!==(e[1]<=y))X.push(q[0]+(y-q[1])/(e[1]-q[1])*(e[0]-q[0]))});X.sort((m,n)=>m-n);for(let i=0;i<X.length;i+=2)for(let x=Math.round(X[i]);x<X[i+1];x++){const s=1-(y-a)/(b-a+1);set(x,y,typeof r==='string'?r:r[s>.75?3:s>.45?2:s>.2?1:0])}}},
  eye(x,y,s=1){P.ell(x,y,2.2*s,3*s,'#fff7e6');P.ell(x+.8*s,y+.4,1.4*s,2.2*s,'#1b1220');set(x+.2,y-1.2*s,'#ffffff')}};
 draw(P);
 const a=new Uint8Array(w*h);for(let i=0;i<w*h;i++)a[i]=d[i*4+3]?1:0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(!a[i]&&((x&&a[i-1])||(x<w-1&&a[i+1])||(y&&a[i-w])||(y<h-1&&a[i+w])))set(x,y,out)}
 g.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.magFilter=t.minFilter=T.NearestFilter;t.generateMipmaps=false;t.colorSpace=T.SRGBColorSpace;t.w=w;t.h=h;return t}
const R={iron:['#232c47','#3b4a72','#5870a3','#8ea9d6'],cop:['#7c3320','#b9552c','#e58a45','#ffc987'],rust:['#5d2520','#93402a','#c4643a','#e99a5c'],steel:['#4a5168','#7a849f','#adb8cf','#e9f0fb'],gold:['#8a4a12','#cf8420','#f7bf42','#fff0a0'],dark:['#1b1a2b','#2e2d45','#474763','#6c6e8c'],teal:['#15404a','#22707a','#3fa9a6','#8fe0cf'],red:['#6c1428','#a82836','#dd4d47','#ff9672'],green:['#23452f','#3d6f3f','#6da04c','#b4d472'],paper:['#b5682f','#eda044','#ffd071','#fff4c0']};
/* 주인공: 쇠 몸, 구리 코, 뱃속 불. ev는 삼킨 보스 수 */
const hero=(ev,f,mouth)=>pix(64,56,p=>{const b=[0,-1,0,1][f]||0,l=[0,3,0,-3][f]||0;
 p.line(16,34+b,8,28+b,4,R.iron[1]);p.line(8,28+b,6,21+b,3,R.iron[2]);p.ell(6,19+b,3.4,3.4,R.cop);
 for(const [x,s] of [[20,l],[40,-l]])p.ell(x+s,47-Math.abs(s)*.4,5,6,R.dark);
 p.ell(30,33+b,17,14,R.iron);
 for(let i=0;i<4;i++)p.poly([[17+i*6,24+b-Math.sin(i+1)*3],[20+i*6,14+b-Math.sin((i+.5)*.9)*3-ev],[24+i*6,23+b-Math.sin(i+1)*3]],ev>2?R.gold:R.cop);
 if(ev>0){p.ell(27,25+b,14,7,R.rust);p.ell(27,18+b,3,2,R.gold);p.line(14,27+b,40,27+b,1,R.rust[0])}
 p.ell(29,40+b,10,6,'#a83a1c');p.ell(29,40.5+b,8,4.5,'#ff8a2e');p.ell(29,41+b,5,2.6,'#ffe68a');
 for(const [x,s] of [[25,-l],[36,l]])p.ell(x+s,48-Math.abs(s)*.4,5,6,R.iron);
 for(const [x,s] of [[25,-l],[36,l]]){p.set(x+s-2,52,'#ffe9c4');p.set(x+s,53,'#ffe9c4');p.set(x+s+2,52,'#ffe9c4')}
 p.ell(43,27+b,12,11,R.iron);p.ell(35,17+b,4.5,5,R.iron);p.ell(35,18+b,2.3,3,'#e2795a');p.ell(48,16+b,4,4.5,R.iron);p.ell(48,17+b,2,2.6,'#e2795a');
 if(mouth){p.ell(51,32+b,7,6,'#4a0f1c');p.ell(51,34+b,5,3,'#ff7a3c');p.line(52,27+b,60,20+b,5,R.cop[2])}
 else{p.line(52,29+b,58,33+b,6,R.cop[1]);p.line(58,33+b,59,38+b,5,R.cop[2]);p.line(59,38+b,62,38+b,4,R.cop[3])}
 p.eye(47,25+b,1.25);p.ell(41,31+b,2.4,1.5,'#f08a72');p.line(44,20+b,49,20+b,2,R.iron[0]);
 if(ev>1){p.ell(18,34+b,6,6,R.gold);p.rect(17,32+b,2,5,'#3a1c10')}
 if(ev>2){p.poly([[40,17+b],[46,1+b],[47,17+b]],R.gold)}
});
const MOB={
 kettle:f=>pix(40,40,p=>{const y=f?2:0;p.line(30,22+y,38,14+y,4,R.rust[2]);p.line(8,13+y,20,5+y,2,R.dark[2]);p.line(20,5+y,30,12+y,2,R.dark[2]);p.ell(19,24+y,14,11-y*.6,R.rust);p.ell(19,14+y,8,3,R.rust);p.ell(19,11+y,2.4,2.4,R.gold);p.eye(17,23+y,1.1);p.eye(25,23+y,1.1);p.line(18,30+y,24,30+y,1,'#2a0d12');p.ell(13,36,4,3,R.dark);p.ell(26,36,4,3,R.dark)}),
 nail:f=>pix(44,40,p=>{for(let i=0;i<9;i++){const a=Math.PI*(1.02+i*.095),r=19+(i%2)*2-f;p.line(20,27,20+Math.cos(a)*r,27+Math.sin(a)*r,2,R.steel[2]);p.ell(20+Math.cos(a)*r,27+Math.sin(a)*r,2.2,1.6,R.steel[3])}p.ell(21,28,14,9,R.dark);p.ell(33,29,7,6,R.cop);p.ell(40,30,2,2,'#2a1220');p.eye(34,26,.9);p.ell(14+f*2,37,3,2.4,R.cop);p.ell(28-f*2,37,3,2.4,R.cop)}),
 crab:f=>pix(52,40,p=>{const o=f?5:1;for(const s of [-1,1]){const x=26+s*14;p.line(26+s*8,26,x,17,3,R.red[1]);p.line(x,17,x-s*o,3,3,R.steel[2]);p.line(x,17,x+s*(o+2),4,3,R.steel[3]);p.ell(x,18,3.4,3.4,R.gold);for(let i=0;i<3;i++)p.line(26+s*7,29,26+s*(12+i*3),37-(i==1&&f?2:0),2,R.red[0])}p.ell(26,27,12,8,R.red);p.eye(22,24,1);p.eye(30,24,1)}),
 turtle:f=>pix(56,42,p=>{p.ell(14+f,36,5,4,R.green);p.ell(38-f,36,5,4,R.green);p.ell(47,28,7,6,R.green);p.eye(49,26,1);p.ell(26,27,21,12,R.dark);p.ell(26,24,19,9,R.steel);p.ell(26,24,12,5.4,R.dark);p.ell(26,22,9,4,R.steel);p.ell(26,14,3.4,3.4,R.gold)}),
 moth:f=>pix(48,44,p=>{for(const s of [-1,1]){p.ell(24+s*13,f?14:20,9,f?9:6,R.teal,s*.5);p.ell(24+s*13,f?14:20,3,3,R.gold);p.ell(24+s*10,27,6,5,R.teal)}p.ell(24,24,8,11,R.paper);p.rect(18,13,13,3,R.red[1]);p.rect(19,33,11,3,R.red[1]);p.eye(21,23,.9);p.eye(27,23,.9);p.line(20,12,16,6,1,R.red[1]);p.line(28,12,32,6,1,R.red[1]);p.line(24,36,24,42,2,R.red[2])}),
 frog:f=>pix(48,40,p=>{p.ell(12,33,7,5,R.rust);p.ell(36,33,7,5,R.rust);p.ell(24,25-f,16,12+f,R.rust);for(let i=0;i<3;i++)p.line(11,22+i*5-f,37,22+i*5-f,1,R.rust[0]);p.ell(24,31,10+f*2,5+f,'#ff8a2e');p.ell(24,31,6+f,3,'#ffe68a');p.ell(16,12-f,5,5,R.rust);p.ell(32,12-f,5,5,R.rust);p.eye(16,12-f,1.1);p.eye(32,12-f,1.1)}),
 boss0:f=>pix(96,88,p=>{p.ell(26,80,9,7,R.dark);p.ell(68,80,9,7,R.dark);for(const s of [-1,1]){p.line(48+s*36,46,48+s*44,58+f*3,7,R.dark[1]);p.ell(48+s*44,61+f*3,6,6,R.dark)}p.ell(48,54,39,29,R.dark);p.ell(48,33,37,8,R.dark[0]);p.ell(48,31-f*3,35,11,R.steel);p.ell(48,28-f*3,24,7,R.dark);p.poly([[34,20-f*3],[36,6-f*3],[42,13-f*3],[48,3-f*3],[54,13-f*3],[60,6-f*3],[62,20-f*3]],R.gold);p.eye(36,50,2.4);p.eye(60,50,2.4);p.line(29,40,41,44,3,'#120d1c');p.line(67,40,55,44,3,'#120d1c');p.ell(48,67,15,7,'#3a0d14');p.ell(48,69,11,4,'#ff7a2f');p.poly([[38,61],[41,68],[44,61]],'#ffe9c4');p.poly([[52,61],[55,68],[58,61]],'#ffe9c4')}),
 boss1:f=>pix(96,100,p=>{p.ell(48,28,25,25,R.steel);p.ell(48,28,16,17,null);p.ell(30,92,10,7,R.red);p.ell(66,92,10,7,R.red);p.ell(48,64,36,28,R.gold);p.ell(48,68,28,20,R.cop);p.ell(10,64+f*3,8,9,R.red);p.line(86,64-f*3,90,20-f*3,4,R.steel[2]);p.ell(90,16-f*3,7,7,R.gold);p.rect(80,54-f*3,8,3,R.steel[3]);p.rect(82,60-f*3,6,3,R.steel[3]);p.eye(36,56,2.3);p.eye(60,56,2.3);p.line(29,46,42,51,3,'#3a1010');p.line(67,46,54,51,3,'#3a1010');p.ell(48,70,5,5,'#1a0f18');p.poly([[45,72],[51,72],[54,84],[42,84]],'#1a0f18')}),
 boss2:f=>pix(112,104,p=>{for(let i=0;i<22;i++){const t=i/21,x=18+Math.sin(t*5.2+f*.35)*15+t*40,y=95-t*52;p.ell(x,y,15-t*3,11,R.rust);if(i%3==0)p.poly([[x-15,y],[x-22+t*3,y-9],[x-11,y-7]],R.teal);p.ell(x+4,y+3,7,5,i%2?'#ff8a2e':'#d9531e')}p.ell(72,32,22,16,R.rust);p.ell(93,38,14,9,R.rust);p.poly([[60,20],[46,1],[70,15]],R.gold);p.poly([[74,17],[70,0],[84,18]],R.gold);p.eye(77,28,2.2);p.line(70,19,84,23,3,'#3a1010');p.ell(94,46+f*2,11,4+f,'#5a0f14');p.poly([[86,43],[89,51],[92,43]],'#fff2d0');p.poly([[97,43],[100,50],[103,43]],'#fff2d0');p.ell(102,34,2,1.6,'#2a0d12');p.line(100,40,109,54,2,R.gold[2]);p.line(62,42,54,56,3,R.teal[2]);p.line(66,46,60,60,3,R.teal[3])})};
const WSP={homi:p=>{p.line(4,16,18,16,4,'#8a5a34');p.line(18,16,25,10,3,R.steel[1]);p.poly([[23,3],[31,10],[25,22]],R.rust)},poker:p=>{p.line(2,16,22,16,3,R.dark[2]);p.line(20,16,31,16,3,'#ff7a2f');p.line(27,16,31,16,2,'#fff0a0')},lid:p=>{p.ell(17,17,13,10,R.steel);p.ell(17,16,8,6,R.dark);p.ell(17,14,3,3,R.gold)},axe:p=>{p.line(3,16,25,16,4,'#8a5a34');p.poly([[17,2],[29,3],[29,14],[20,14]],R.steel);p.poly([[20,18],[29,18],[29,29],[17,30]],R.steel)},bead:p=>{p.line(4,16,15,16,7,R.cop[1]);p.ell(22,16,8,8,R.steel);p.ell(20,13,2,2,'#ffffff')},anvil:p=>{p.line(2,16,16,16,4,'#8a5a34');p.rect(15,5,6,23,R.dark[2]);p.poly([[20,2],[30,4],[30,28],[20,30]],R.steel);p.line(23,9,27,15,2,'#ffe27a');p.line(27,15,23,20,2,'#ffe27a')}};
const TX={hero:[0,1,2,3].map(e=>[0,1,2,3].map(f=>hero(e,f)).concat(hero(e,0,1))),w:{}};
for(const k in MOB)TX[k]=[MOB[k](0),MOB[k](1)];for(const k in WSP)TX.w[k]=pix(34,34,WSP[k]);
TX.orb=pix(14,14,p=>{p.poly([[7,1],[12,6],[10,12],[4,12],[2,6]],R.steel);p.set(5,5,'#ffffff')},'#2a3350');
TX.child=[0,1].map(f=>pix(28,40,p=>{p.ell(10,37,3,2.4,R.dark);p.ell(18,37,3,2.4,R.dark);p.poly([[8,20],[20,20],[24,35],[4,35]],R.teal);p.line(20,24,25,18-f*3,3,'#f0b88a');p.ell(14,13,8,8,['#b87350','#e2a477','#f6c79b','#ffe0be']);p.ell(14,7,8,4.6,'#2a1a24');p.ell(5,14,2.6,3,'#2a1a24');p.set(12,14,'#1b1220');p.set(17,14,'#1b1220');p.line(13,17,16,17,1,'#a83a3a')}));

/* ───────── 3D 준비 ───────── */
const cv=$('#c'),ov=$('#ov'),og=ov.getContext('2d');
let rn;try{rn=new T.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance'})}catch(e){const b=$('#start');b.disabled=true;b.style.fontSize='18px';b.textContent='이 브라우저는 3D 화면을 못 그려요. 크롬이나 사파리로 열어 주세요';throw e}
rn.shadowMap.enabled=true;rn.shadowMap.type=T.PCFSoftShadowMap;rn.outputColorSpace=T.LinearSRGBColorSpace;rn.autoClear=true;
const sc=new T.Scene(),cam=new T.PerspectiveCamera(44,1,1,120);
const U={time:{value:0},pl:{value:new T.Vector3()},fogC:{value:new T.Color()},fogN:{value:22},fogF:{value:62},sunC:{value:new T.Color()},skyC:{value:new T.Color()}};
sc.fog=new T.Fog(0xffffff,22,62);sc.background=new T.Color();
const hemi=new T.HemisphereLight(0xffffff,0x554433,1.6),sun=new T.DirectionalLight(0xffffff,3);sc.add(hemi,sun,sun.target);
sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-20,right:20,top:22,bottom:-20,near:1,far:70});sun.shadow.bias=-.0012;sun.shadow.normalBias=.04;
const col=h=>new T.Color(h);
/* 지역마다 빛: 노을 → 등불 밤 → 쇳물 */
const MOOD=[{z:5,sun:'#ffc894',si:3.6,sky:'#ffd9c8',gr:'#6b5a4a',hi:1.55,fog:'#f5a27a',spr:'#fff0dc'},{z:-60,sun:'#ffae80',si:3.5,sky:'#f3c0c4',gr:'#5a4a55',hi:1.45,fog:'#e07f78',spr:'#ffe4d4'},{z:-80,sun:'#aab4ff',si:1.5,sky:'#a3a6dc',gr:'#4a3a58',hi:1.6,fog:'#4b4785',spr:'#e4ddff'},{z:-122,sun:'#aab4ff',si:1.4,sky:'#a29fd4',gr:'#4a3450',hi:1.55,fog:'#43397a',spr:'#e4ddff'},{z:-138,sun:'#ffab80',si:2.3,sky:'#b99ab0',gr:'#7a3020',hi:1.5,fog:'#6e3a48',spr:'#ffe0cc'},{z:-190,sun:'#ff9c70',si:2.4,sky:'#b894a4',gr:'#8a3018',hi:1.5,fog:'#743440',spr:'#ffd8c0'}].map(m=>({...m,sun:col(m.sun),sky:col(m.sky),gr:col(m.gr),fog:col(m.fog),spr:col(m.spr)}));
const sprTint=new T.Color(1,1,1);
function mood(z){let i=0;while(i<MOOD.length-2&&z<MOOD[i+1].z)i++;const a=MOOD[i],b=MOOD[i+1],t=smooth(0,1,clamp((z-a.z)/(b.z-a.z)));
 sun.color.lerpColors(a.sun,b.sun,t);sun.intensity=lerp(a.si,b.si,t);hemi.color.lerpColors(a.sky,b.sky,t);hemi.groundColor.lerpColors(a.gr,b.gr,t);hemi.intensity=lerp(a.hi,b.hi,t);
 sc.fog.color.lerpColors(a.fog,b.fog,t);sc.background.copy(sc.fog.color);U.fogC.value.copy(sc.fog.color);U.sunC.value.copy(sun.color);U.skyC.value.copy(hemi.color);sprTint.lerpColors(a.spr,b.spr,t)}

/* ───────── 땅 ───────── */
const road=z=>Math.sin(z*.07)*3.2+Math.sin(z*.023)*1.4,shore=z=>-11.4+Math.sin(z*.13)*.9+Math.sin(z*.31)*.35;
const n2=(x,z)=>Math.sin(x*1.3+Math.sin(z*.7)*2)*.5+Math.sin(z*1.1+x*.4)*.5;
const hgt=(x,z)=>{const s=shore(z);let y=0;if(x<s+1.2)y=-smooth(0,2.6,s+1.2-x)*1.8;if(x>10.8)y=Math.pow(x-10.8,1.25)*.34+n2(x*.4,z*.4)*.35*smooth(11,14,x);return y};
const noiseTex=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#d8d8d8';g.fillRect(0,0,256,256);for(let i=0;i<2600;i++){const v=sr()<.5?120+sr()*60|0:255,x=sr()*256,y=sr()*256,r=1+sr()*3;g.fillStyle=`rgba(${v},${v},${v},${.12+sr()*.2})`;for(const a of [-256,0,256])for(const b of [-256,0,256])if(x+a>-6&&x+a<262&&y+b>-6&&y+b<262){g.beginPath();g.ellipse(x+a,y+b,r*1.6,r,sr()*3,0,7);g.fill()}}const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.colorSpace=T.SRGBColorSpace;return t})();
{const nx=70,nz=230,g=new T.PlaneGeometry(64,230,nx,nz);g.rotateX(-Math.PI/2);g.translate(8,0,-90);const p=g.attributes.position,c=new Float32Array(p.count*3),uv=g.attributes.uv,k=new T.Color(),q=new T.Color();
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,hgt(x,z));const d=Math.abs(x-road(z)),w=n2(x*.8,z*.8),a=smooth(2.4,1.2,d+w*.5),b=smooth(-66,-73,z),e=smooth(-125,-134,z);
  k.set('#8f9a45').lerp(q.set('#c0a14a'),clamp(w*.5+.4));k.lerp(q.set('#4c6a62').lerp(col('#5f5f78'),clamp(w*.5+.5)),b);k.lerp(q.set('#5a4045').lerp(col('#3a2f3c'),clamp(w*.5+.5)),e);
  q.set('#d8a870').lerp(col('#8d82a0'),b).lerp(col('#8a5a4c'),e);k.lerp(q,a);
  if(z>-13&&z<9){k.lerp(q.set('#d9ac78'),smooth(8.5,6,Math.hypot(x,z+2)))}
  k.lerp(q.set('#5b4a40'),smooth(0,-.5,p.getY(i))*(x<0?1:0));c.set([k.r,k.g,k.b],i*3);uv.setXY(i,x*.17,z*.17)}
 g.setAttribute('color',new T.BufferAttribute(c,3));g.computeVertexNormals();const m=new T.Mesh(g,new T.MeshLambertMaterial({map:noiseTex,vertexColors:true}));m.receiveShadow=true;sc.add(m)}
/* 물: 앞쪽은 강물, 마지막 지역은 쇳물 */
const FOGF='varying vec2 V;uniform vec3 fogC;uniform float fogN,fogF;varying vec3 W;varying float D;vec3 fg(vec3 c){return mix(c,fogC,smoothstep(fogN,fogF,D));}\n',VW='varying vec3 W;varying float D;varying vec2 V;void main(){V=uv;vec4 w=modelMatrix*vec4(position,1.);W=w.xyz;vec4 v=viewMatrix*w;D=-v.z;gl_Position=projectionMatrix*v;}';
{const m=new T.ShaderMaterial({uniforms:U,vertexShader:VW,fragmentShader:FOGF+`uniform float time;uniform vec3 sunC,skyC;
 float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){vec2 p=W.xz;float a=n(p*.9+vec2(time*.35,time*.5)),b=n(p*2.1-vec2(time*.5,-time*.3)),r=a*.6+b*.4;
 float sh=-11.4+sin(p.y*.13)*.9+sin(p.y*.31)*.35;float d=sh-p.x;
 vec3 deep=skyC*vec3(.10,.19,.27),c=mix(deep,skyC*vec3(.62,.62,.72),smoothstep(.35,.8,r)*.75);
 float gl=smoothstep(.77,.9,n(p*vec2(1.2,4.2)+vec2(time*.8,time*.3)))*smoothstep(.45,.75,a);c+=sunC*gl*2.2;
 float fo=smoothstep(.13,.0,abs(fract(d*.42-time*.16+a*.25)-.5)-.02)*smoothstep(3.2,.1,d);c=mix(c,skyC*.95,fo*.5+smoothstep(.5,0.,d+a*.4-.2)*.5);
 float L=smoothstep(-125.,-133.,p.y);float cr=smoothstep(.32,.62,n(p*.7+vec2(0,time*.22))*.65+n(p*1.9+vec2(0,time*.35))*.35);vec3 lv=mix(vec3(3.2,.95,.12),vec3(.16,.035,.03),cr);lv+=vec3(2.,1.1,.25)*smoothstep(.7,.0,d);c=mix(c,lv,L);
 gl_FragColor=vec4(fg(c),1.);}`});const w=new T.Mesh(new T.PlaneGeometry(46,232).rotateX(-Math.PI/2).translate(-32,-.55,-90),m);sc.add(w);
 /* 논물 */const pad=m.clone();pad.uniforms=U;pad.fragmentShader=m.fragmentShader.replace('float d=sh-p.x;','float d=min(min(V.x,1.-V.x)*6.,min(V.y,1.-V.y)*9.)+.05;').replace('float L=smoothstep(-125.,-133.,p.y)','float L=0.');
 for(let i=0;i<4;i++){const z=-23-i*11.5,q=new T.Mesh(new T.PlaneGeometry(7,9).rotateX(-Math.PI/2),pad);q.position.set(15.6,2.2,z);sc.add(q)}}

/* ───────── 풍경 만들기(칸마다 하나로 합침) ───────── */
const CH={};const chunk=(z,k)=>{const i=Math.floor(-z/20),id=k+i;return CH[id]||(CH[id]={k,p:[],n:[],c:[]})};
const M4=new T.Matrix4(),N3=new T.Matrix3(),V=new T.Vector3(),EU=new T.Euler(),QU=new T.Quaternion(),SC=new T.Vector3(),kc=new T.Color();
function add(geo,color,x,y,z,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0,k='s',jit=.06,boost=1){const g=geo.index?geo.toNonIndexed():geo,c=chunk(z,k);M4.compose(V.set(x,y,z).clone(),QU.setFromEuler(EU.set(rx,ry,rz)),SC.set(sx,sy,sz));N3.getNormalMatrix(M4);const p=g.attributes.position,n=g.attributes.normal,vc=g.attributes.color;kc.set(color);const j=1+sr(-jit,jit);
 for(let i=0;i<p.count;i++){V.fromBufferAttribute(p,i).applyMatrix4(M4);c.p.push(V.x,V.y,V.z);V.fromBufferAttribute(n,i).applyMatrix3(N3).normalize();c.n.push(V.x,V.y,V.z);const s=vc?vc.getX(i):1;c.c.push(kc.r*j*s*boost,kc.g*j*s*boost,kc.b*j*s*boost)}}
const box=new T.BoxGeometry(1,1,1).translate(0,.5,0).toNonIndexed(),cyl=new T.CylinderGeometry(.5,.5,1,9).translate(0,.5,0).toNonIndexed(),cone=new T.CylinderGeometry(.32,.5,1,8).translate(0,.5,0).toNonIndexed(),ball=new T.IcosahedronGeometry(1,1),ball2=new T.SphereGeometry(1,12,9).toNonIndexed();
const rock=(()=>{const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),s=1+.22*Math.sin(x*5+y*3)*Math.cos(z*4+x);p.setXYZ(i,x*s,y*s*.8,z*s)}g.computeVertexNormals();return g})();
const roof=(()=>{const g=new T.PlaneGeometry(2,2,26,12),p=g.attributes.position,c=[];for(let i=0;i<p.count;i++){const u=p.getX(i),v=p.getY(i),a=Math.abs(v);p.setXYZ(i,u*(1+.05*a),(1-a)*(1-.35*a)+Math.pow(Math.abs(u),4)*.17+a*a*.08,v)}const q=g.toNonIndexed();q.computeVertexNormals();const n=q.attributes.normal;if(n.getY(0)<0)for(let i=0;i<q.attributes.position.count;i+=3){for(const at of [q.attributes.position,q.attributes.normal]){const s=at===n?-1:1,A=[0,1,2].map(j=>[at.getX(i+j)*s,at.getY(i+j)*s,at.getZ(i+j)*s]);at.setXYZ(i,...A[0]);at.setXYZ(i+1,...A[2]);at.setXYZ(i+2,...A[1])}}for(let i=0;i<q.attributes.position.count;i++){const s=(Math.floor(i/6)%2)?.78:1.12;c.push(s,s,s)}q.setAttribute('color',new T.Float32BufferAttribute(c,3));return q})();
const COL=[],LAMP=[],GLOW=[];const solid=(x,z,r)=>COL.push({x,z,r});
const house=(x,z,w,d,ry,o={})=>{const y=hgt(x,z)-.1,cs=Math.cos(ry),sn=Math.sin(ry),at=(a,b)=>[x+a*cs+b*sn,z-a*sn+b*cs];const put=(g,c,a,h,b,sx,sy,sz,k,bo)=>{const [X,Z]=at(a,b);add(g,c,X,y+h,Z,sx,sy,sz,0,ry,0,k,.04,bo)};
 put(box,'#8d8792',0,0,0,w+1,.4,d+1);put(box,o.wall||'#ead3a8',0,.4,0,w,2.1,d);for(const a of [-1,-.33,.33,1])put(box,'#6b3a24',a*w/2,.4,d/2+.02,.2,2.1,.2);put(box,'#6b3a24',0,2.3,0,w+.2,.22,d+.2);
 for(const a of [-.66,.66]){put(box,'#ffcf7a',a*w/2,.95,d/2+.03,w*.22,1.05,.06,'g',o.dim?.6:1.7);for(const t of [-1,0,1])put(box,'#6b3a24',a*w/2+t*w*.07,.95,d/2+.08,.06,1.05,.04)}
 put(box,'#7a4a2c',0,.4,d/2+.03,w*.24,1.7,.08);put(roof,o.roof||'#4a5474',0,2.45,0,w/2+.9,1.7,d/2+1);put(box,'#39415c',0,4,0,w+.5,.22,.34);GLOW.push([...at(0,d/2+.6),y+1.4,3,'#ff9a3d',.35])};
const lantern=(x,z,c='#ff7b3a',h=2.7)=>{const y=hgt(x,z);add(cyl,'#4a2f2a',x,y,z,.14,h,.14);add(box,'#4a2f2a',x+.32,y+h-.12,z,.85,.1,.1);add(ball2,c,x+.62,y+h-.62,z,.3,.38,.3,0,0,0,'g',0,2.2);add(cyl,'#3a2020',x+.62,y+h-.3,z,.3,.1,.3);add(cyl,'#3a2020',x+.62,y+h-1.04,z,.3,.08,.3);LAMP.push({x:x+.62,y:y+h-.6,z,c});GLOW.push([x+.62,z,y+h-.6,2.6,c,.6])};
const leaf=(()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,-.5,0,.32,0,.08,0,.5,0,0,-.5,0,0,.5,0,-.32,0,.08],3));g.setAttribute('normal',new T.Float32BufferAttribute(Array(6).fill([0,0,1]).flat(),3));return g})();
const tree=(x,z,s,cols,fruit)=>{const y=hgt(x,z)-.1,H=s*2.3;add(cone,'#5a3a30',x,y,z,s*.5,H,s*.5,0,0,sr(-.08,.08));for(const a of [-1,1])add(cone,'#5a3a30',x,y+H*.6,z,s*.22,s*1.4,s*.22,sr(-.4,.4),0,a*.8);
 for(let b=0;b<5;b++){const a=b*1.35+sr(),r=b?s*.85:0,bx=x+Math.cos(a)*r,bz=z+Math.sin(a)*r,by=y+H+s*(b?sr(-.15,.35):.65),R0=s*sr(.75,1);add(ball,cols[0],bx,by,bz,R0*.86,R0*.7,R0*.86);
  for(let i=0;i<24;i++){const u=sr(-.5,1),t=sr(0,TAU),q=Math.sqrt(Math.max(0,1-u*u)),S0=s*sr(.3,.5);add(leaf,cols[1+(sr()*(cols.length-1)|0)],bx+Math.cos(t)*q*R0*.95,by+u*R0*.8,bz+Math.sin(t)*q*R0*.95,S0,S0,S0,-Math.asin(clamp(u,-1,1)),Math.PI/2-t+sr(-.4,.4),sr(0,3),'l',.12)}
  if(fruit)for(let i=0;i<3;i++)add(ball2,fruit,bx+sr(-.7,.7)*R0,by-R0*sr(.3,.6),bz+R0*.75,.14)}};
const pine=(x,z,s,c='#3a4a50')=>{const y=hgt(x,z)-.1;add(cone,'#4a332e',x,y,z,s*.35,s*2.6,s*.35);for(let i=0;i<4;i++){add(new T.ConeGeometry(1,1,9).toNonIndexed(),c,x+sr(-.1,.1),y+s*(1.4+i*.75),z,s*(1.35-i*.27),s*1.15,s*(1.35-i*.27),sr(-.05,.05),sr(0,3),0)}};
const jar=(x,z,s)=>{const y=hgt(x,z);add(ball2,'#6b3a2c',x,y+s*.55,z,s*.55,s*.62,s*.55);add(cyl,'#7d4a34',x,y+s*1.02,z,s*.75,s*.14,s*.75);add(ball2,'#7d4a34',x,y+s*1.18,z,s*.1)};
const WARM=['#8a3a22','#e0622c','#f08a35','#ffb648','#d1452c'],PINK=['#7a4a78','#c87ab0','#e8a0c8','#a868b0','#ffc4dc'],ASH=['#3a2a35','#6a3a3a','#8a4a3a','#4a3a48'];
/* 마을: 대장간 */
house(5.9,-7.5,5.4,3.4,-.35);house(-6.2,-9,4.6,3.2,.4,{roof:'#a5673a'});house(15,3,5,3.4,-.6,{roof:'#a5673a'});house(16,-9,5,3.4,-.3);solid(5.9,-7.5,3.4);solid(-6.2,-9,3);
{const x=0,z=-6.6;add(cyl,'#7d7480',x,0,z,3.4,.35,3.4);add(cyl,'#6a5a62',x,.35,z,2.5,.9,2.5);add(cyl,'#ff7a25',x,1.2,z,1.9,.1,1.9,0,0,0,'g',0,3);for(let i=0;i<10;i++){const a=i/10*TAU;add(rock,'#8d8792',x+Math.cos(a)*1.2,1.2,z+Math.sin(a)*1.2,.3)}add(box,'#4a5168',5.2,0,-3.2,.7,.7,.5);add(box,'#7a849f',5.2,.7,-3.2,1.3,.35,.6);solid(x,z,1.9);solid(5.2,-3.2,.7);LAMP.push({x,y:2,z,c:'#ff7a25'});GLOW.push([x,z,1.8,5,'#ff7a25',.7])}
for(const [x,z,s] of [[-7.6,-3,1],[-8.6,-3.6,1.25],[-8.4,-2.2,.8],[-7.4,-4.2,.8],[8.2,-2.4,1.1],[8.9,-1.4,.8]]){jar(x,z,s);solid(x,z,s*.6)}
lantern(-3.4,-2);lantern(3.4,-10.5);lantern(-4,3.6);lantern(6.6,2);tree(-8.6,3.6,1.3,WARM,'#ff8a2a');solid(-8.6,3.6,.7);tree(9.8,6,1.2,WARM,'#ff8a2a');
/* 길가 나무와 돌 */
for(let z=2;z>-192;z-=2.7){const b=z<-69,e=z<-128,x=sr(12,24);if(e){sr()<.5?tree(x,z,sr(.9,1.4),ASH):add(rock,'#4a3a44',x,hgt(x,z),z,sr(.8,2),sr(1,3.2),sr(.8,1.6),0,sr(0,3))}else if(b){sr()<.55?tree(x,z,sr(1,1.6),PINK):pine(x,z,sr(1,1.5),'#34485e')}else if(x>19.5||z>-17||z<-66)sr()<.7?tree(x,z,sr(1,1.6),WARM,sr()<.4?'#ff8a2a':0):pine(x,z,sr(1,1.5),'#4a5a40');
 if(sr()<.6){const s=sr(.3,.8),X=shore(z)+sr(.2,1.1);add(rock,e?'#4a3a44':'#8a8088',X,hgt(X,z),z,s,s*.8,s,0,sr(0,3))}
 if(sr()<.33&&z<-14){const X=sr(-8.5,8.5);if(Math.abs(X-road(z))>2.6&&!ZN.some(q=>z<q.arena+2&&z>q.gate-3)){const s=sr(.5,1);add(rock,e?'#5a4550':b?'#777596':'#a0907c',X,.1,z,s,s*.8,s,0,sr(0,3));solid(X,z,s*.95)}}}
for(let i=0;i<4;i++){const z=-23-i*11.5;for(const s of [-1,1]){add(box,'#9a7a4a',15.6,2,z+s*4.7,7.6,.4,.5);add(box,'#9a7a4a',15.6+s*3.7,2,z,.5,.4,9.8)}for(let a=0;a<6;a++)for(let b=0;b<8;b++)for(let j=0;j<2;j++)add(leaf,j?'#d9b24a':'#9aa845',13+a*1.03,2.65,z-3.7+b*1.06,.5,1,.5,0,j*1.6,sr(-.2,.2),'l')}
for(let z=-20;z>-52;z-=9)lantern(road(z)+(z%2?3:-3),z,'#ffb04a',2.4);
/* 등불 장터 */
for(let i=0,z=-74;z>-111;z-=6.2,i++){const x=i%2?-7.6:7.9,c=['#d1493f','#3f7a8a','#d99a35','#7a4a8a'][i%4];for(const a of [-1.2,1.2])for(const b of [-.8,.8])add(cyl,'#5a3a30',x+a,0,z+b,.12,2.3-b*.3,.12);for(let k=0;k<5;k++)add(box,k%2?'#f6e3c0':c,x-1.2+k*.6,2.25,z,.6,.09,2.3,.18);add(box,'#8a5a38',x,0,z+.4,2.2,.8,.8);for(let k=0;k<6;k++)add(ball2,['#ff8a3a','#d8433f','#f3d36a'][k%3],x-.9+k*.36,.95,z+.4+sr(-.2,.2),.18);solid(x,z,1.45);lantern(x+(x<0?1.7:-2.9),z+1.4,['#ff7b3a','#ffc04a','#ff5a6a'][i%3]);if(i%2)house(15.5,z,5,3.4,-.35)}
for(let z=-73;z>-112;z-=6)for(let k=0;k<=8;k++){const x=-9+k*2.25,y=4.7-Math.sin(k/8*Math.PI)*1.1;if(k%8)add(ball2,['#ff7b3a','#ffd05a','#ff5a6a','#6ad0c0'][k%4],x,y-.3,z,.2,.26,.2,0,0,0,'g',0,2.2);if(k<8){const y2=4.7-Math.sin((k+1)/8*Math.PI)*1.1;add(box,'#2a2030',x+1.12,(y+y2)/2,z,2.25,.03,.03,0,0,Math.atan2(y2-y,2.25))}}
for(let i=0;i<14;i++){const z=-72-i*3.8,x=-14.5-sr(0,8);add(cyl,'#7a4a34',x,-.5,z,.8,.14,.8);add(box,'#ffb45a',x,-.36,z,.36,.44,.36,0,.7,0,'g',0,2.4);GLOW.push([x,z,0,2,'#ff9a3d',.5])}
for(let i=0;i<34;i++){const z=-2-i*1.9,x=-13.2-sr(0,7),s=sr(.45,.9);add(cyl,'#5f8a55',x,-.53,z,s*1.5,.05,s*1.5);if(sr()<.3)for(let k=0;k<6;k++)add(leaf,'#ffa8c0',x+Math.cos(k)*.12,-.2,z+Math.sin(k)*.12,.5,.6,.5,.4,k,0,'l')}
/* 쇳물 고개: 굴뚝과 화로 */
for(let i=0,z=-133;z>-190;z-=7.5,i++){const x=i%2?13.5:16;add(cone,'#5a4550',x,hgt(x,z),z,3,6.5,3);add(cyl,'#ff6a1f',x,hgt(x,z)+6.4,z,1.8,.2,1.8,0,0,0,'g',0,3);GLOW.push([x,z,hgt(x,z)+6.6,4.5,'#ff5a1f',.6]);lantern(road(z)+(i%2?3.2:-3.4),z,'#ff5a2a',2.3);const X=i%2?-8.6:8.8;add(box,'#4a5168',X,0,z-3,1,.6,.7);add(box,'#7a849f',X,.6,z-3,1.8,.4,.8);solid(X,z-3,.9)}
/* 울타리와 문 */
const GATE=[];
ZN.forEach((q,i)=>{for(const s of [-1,1]){for(let x=1.9;x<11;x+=.72){const h=1.5+sr(0,.35);add(cyl,i==2?'#4a3a48':'#7a5238',s*x,0,q.arena,.52,h,.52,sr(-.05,.05));}add(cyl,'#a83a2c',s*1.9,0,q.gate,.5,4,.5);add(box,'#8d8792',s*6.6,0,q.gate,8.8,1.9,.8);add(roof,'#4a5474',s*6.6,1.8,q.gate,4.7,.6,.9)}
 add(roof,i==2?'#8a3a2c':'#3f5a6a',0,3.9,q.gate,3.4,1.5,1.6);add(box,'#a83a2c',0,3.6,q.gate,4.6,.35,.5);lantern(-3.2,q.gate+1.4);lantern(2.6,q.gate+1.4);
 const mk=(w,h,c)=>{const G=new T.Group();for(let k=0;k<5;k++){const m=new T.Mesh(box,new T.MeshLambertMaterial({color:c}));m.scale.set(w/5*.86,h,.22);m.position.x=(k-2)*w/5;m.castShadow=true;G.add(m)}for(const y of [.3,.7]){const m=new T.Mesh(box,new T.MeshLambertMaterial({color:'#e0a53a'}));m.scale.set(w,.2,.3);m.position.y=h*y;G.add(m)}sc.add(G);return G};
 const a=mk(3.4,1.9,'#8a4a34');a.position.z=q.arena;const b=mk(3.5,3.5,'#7a2c28');b.position.z=q.gate;GATE.push({a,b,ao:0,bo:0})});
const mats={s:new T.MeshLambertMaterial({vertexColors:true}),l:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),g:new T.MeshBasicMaterial({vertexColors:true})};
mats.l.onBeforeCompile=s=>{s.uniforms.time=U.time;s.vertexShader='uniform float time;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position;transformed.x+=sin(time*1.6+position.y*1.3+position.z)*.05;transformed.y+=sin(time*2.1+position.x*2.)*.03;')};
for(const id in CH){const c=CH[id],g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(c.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(c.n,3));g.setAttribute('color',new T.Float32BufferAttribute(c.c,3));const m=new T.Mesh(g,mats[c.k]);m.castShadow=c.k!=='g';m.receiveShadow=c.k==='s';sc.add(m)}

/* ───────── 풀과 꽃 ───────── */
{const g=new T.BufferGeometry(),p=[],c=[];for(let b=0;b<5;b++){const a=b*2.4,x=Math.cos(a)*.12,z=Math.sin(a)*.12,h=.42+b%3*.13,lx=Math.cos(a*1.7)*.16,w=.055,ca=Math.cos(a)*w,sa=Math.sin(a)*w;const A=[x-ca,0,z-sa],B=[x+ca,0,z+sa],C=[x+lx,h,z+.06];p.push(...A,...B,...C,...B,...A,...C);c.push(.5,.5,.5,.5,.5,.5,1.3,1.3,1.2,.5,.5,.5,.5,.5,.5,1.3,1.3,1.2)}
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('normal',new T.Float32BufferAttribute(p.map((_,i)=>i%3==1?1:0),3));
 const fl=new T.BufferGeometry(),fp=[],fc=[];const tri=(a,b,d,q)=>{fp.push(...a,...b,...d,...b,...a,...d);for(let i=0;i<6;i++)fc.push(...q)};tri([-.02,0,0],[.02,0,0],[0,.5,0],[.25,.45,.2]);for(let k=0;k<5;k++){const a=k/5*TAU,b=a+.9;tri([0,.5,.02],[Math.cos(a)*.17,.5+Math.sin(a)*.17,.03],[Math.cos(b)*.17,.5+Math.sin(b)*.17,.03],[1,1,1])}tri([-.05,.46,.05],[.05,.46,.05],[0,.57,.05],[1.6,1.1,.2]);
 fl.setAttribute('position',new T.Float32BufferAttribute(fp,3));fl.setAttribute('color',new T.Float32BufferAttribute(fc,3));fl.setAttribute('normal',new T.Float32BufferAttribute(fp.map((_,i)=>i%3==1?1:0),3));
 const wind=()=>{const m=new T.MeshLambertMaterial({vertexColors:true});m.onBeforeCompile=s=>{s.uniforms.time=U.time;s.uniforms.pl=U.pl;s.vertexShader='uniform float time;uniform vec3 pl;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position;vec3 ip=instanceMatrix[3].xyz;float hh=position.y*position.y*3.;transformed.x+=sin(time*2.+ip.x*.6+ip.z*.4)*.09*hh;vec2 dd=ip.xz-pl.xz;float pp=smoothstep(1.5,.2,length(dd))*hh;transformed.xz+=normalize(dd+.001)*pp*.5;transformed.y-=pp*.18;')};return m};
 const gm=wind(),fm=wind(),o=new T.Object3D(),q=new T.Color();
 for(let ch=0;ch<20;ch++){const z0=8-ch*10,G=new T.InstancedMesh(g,gm,520),F=new T.InstancedMesh(fl,fm,46);let a=0,b=0;const Z=(z)=>z<-128?2:z<-69?1:0;
  for(let t=0;t<3000&&(a<520||b<46);t++){const x=sr(-11,20),z=z0-sr(0,10);if(Math.abs(x-road(z))<1.9+n2(x,z)*.4||(z>-13&&Math.hypot(x,z+2)<7.5)||x<shore(z)+.5||(x>11.8&&z<-17&&z>-63))continue;if(Z(z)==2&&sr()<.6)continue;o.position.set(x,hgt(x,z)-.03,z);o.rotation.y=sr(0,TAU);
   if(t%12==0&&b<46){o.rotation.y=sr(-.4,.4);o.scale.setScalar(sr(.9,1.5));o.updateMatrix();F.setMatrixAt(b,o.matrix);F.setColorAt(b++,q.set([['#ff7a8a','#ffd9e0','#ffcf4a','#ff9a5a'],['#b99aff','#ffb0e0','#8ad8ff'],['#ff7a3a','#ffb04a']][Z(z)][sr()*99%[4,3,2][Z(z)]|0]))}
   else if(a<520){o.scale.setScalar(sr(.8,1.6));o.updateMatrix();G.setMatrixAt(a,o.matrix);G.setColorAt(a++,q.set([['#a8b050','#d8b858','#8fa048'],['#5f8a80','#6a78a0','#7a6aa0'],['#8a5a4a','#a86a40','#6a4a50']][Z(z)][sr()*3|0]))}}
  G.count=a;F.count=b;G.receiveShadow=true;G.computeBoundingSphere();F.computeBoundingSphere();sc.add(G,F)}}

/* ───────── 빛 무늬, 꽃잎, 빛줄기 ───────── */
const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,255,255,.35)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
for(const [x,z,y,s,c,o] of GLOW){const m=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:c,opacity:o,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));m.position.set(x,y,z);m.scale.setScalar(s);sc.add(m)}
const PLT=[0,1,2].map(()=>{const l=new T.PointLight(0xff8a3a,0,11,1.6);sc.add(l);return l});
{const N=150,g=new T.BufferGeometry(),a=[];for(let i=0;i<N;i++)a.push(sr(),sr(),sr());g.setAttribute('position',new T.Float32BufferAttribute(a,3));
 const m=new T.ShaderMaterial({uniforms:{...U,px:{value:1}},transparent:true,depthWrite:false,vertexShader:`uniform float time,px;uniform vec3 pl;varying float K,Zz;varying float R;void main(){vec3 B=vec3(30.,9.,34.);vec3 s=position;K=step(.6,s.y*7.-floor(s.y*7.));vec3 v=K>.5?vec3(.3,.35,.2):vec3(1.5,-.8,.5);vec3 q=s*B+v*time*(.6+s.x*.7);q.x+=sin(time*.9+s.z*30.)*.8;vec3 c=pl+vec3(0.,4.,-5.);q=mod(q-c+B*.5,B)-B*.5+c;Zz=q.z;R=time*(1.+s.x)+s.y*20.;vec4 e=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*e;gl_PointSize=px*(K>.5?95.:170.)/-e.z*(.6+s.z*.7);}`,
 fragmentShader:`varying float K,Zz,R;void main(){vec2 p=gl_PointCoord-.5;float z2=smoothstep(-66.,-74.,Zz),z3=smoothstep(-125.,-133.,Zz);if(K>.5){float a=smoothstep(.5,0.,length(p));gl_FragColor=vec4(mix(vec3(1.8,1.2,.5),vec3(3.,.9,.2),z3),a*a*(.5+.5*sin(R*2.)));}else{float c=cos(R),s=sin(R);p=mat2(c,-s,s,c)*p;p.y*=1.6+sin(R*1.7);if(length(p)>.4||p.x+abs(p.y)*.4>.33)discard;gl_FragColor=vec4(mix(mix(vec3(1.,.42,.22),vec3(1.,.6,.8),z2),vec3(.3,.22,.24),z3),.9);}}`});
 const P=new T.Points(g,m);P.frustumCulled=false;sc.add(P);U.petals=m.uniforms.px}
const rays=[];for(let i=0;i<5;i++){const m=new T.Mesh(new T.PlaneGeometry(3.4,24),new T.ShaderMaterial({uniforms:{...U,k:{value:i*1.7}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,vertexShader:VW,fragmentShader:'uniform float time,k;uniform vec3 sunC;varying vec2 V;varying vec3 W;void main(){float a=smoothstep(0.,.5,V.x)*smoothstep(1.,.5,V.x)*smoothstep(0.,.45,V.y);a*=.55+.45*sin(time*.5+k*3.);a*=1.-smoothstep(-66.,-74.,W.z)*.55;gl_FragColor=vec4(sunC*a*.17,1.);}'}));m.rotation.set(-.35,0,-.75);sc.add(m);rays.push(m)}

/* ───────── 캐릭터 판 ───────── */
const TILT=-.42,plane=new T.PlaneGeometry(1,1).translate(0,.5,0),blobG=new T.CircleGeometry(.5,16).rotateX(-Math.PI/2),blobM=new T.MeshBasicMaterial({color:0x1a0d20,transparent:true,opacity:.34,depthWrite:false});
const PXU=1/22;
function sprite(t){const g=new T.Group(),m=new T.Mesh(plane,new T.MeshBasicMaterial({map:t,alphaTest:.5,side:T.DoubleSide,fog:true}));m.rotation.x=TILT;m.castShadow=true;const b=new T.Mesh(blobG,blobM);b.position.y=.04;g.add(m,b);g.m=m;g.b=b;sc.add(g);return g}
function pose(g,t,sc1,face,sx=1,sy=1){g.m.material.map=t;g.m.scale.set(t.w*PXU*sc1*sx*face,t.h*PXU*sc1*sy,1);g.b.scale.set(t.w*PXU*sc1*.8,1,t.w*PXU*sc1*.42)}
const HG=sprite(TX.hero[0][0]),WP=new T.Group(),WM=new T.Mesh(new T.PlaneGeometry(1.55,1.55).translate(.72,0,0),new T.MeshBasicMaterial({map:TX.w.homi,alphaTest:.5,side:T.DoubleSide}));WM.castShadow=true;WP.add(WM);WP.rotation.x=TILT;HG.add(WP);
const kid=sprite(TX.child[0]);kid.position.set(3.4,0,-3);
const obI=(n,geo,mat)=>{const m=new T.InstancedMesh(geo,mat,n);m.frustumCulled=false;m.count=0;m.setColorAt(0,new T.Color(1,1,1));sc.add(m);return m};
const orbM=obI(220,new T.PlaneGeometry(.55,.55).rotateX(TILT),new T.MeshBasicMaterial({map:TX.orb,alphaTest:.5}));
const parM=obI(420,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({fog:false}));
const shotM=obI(140,new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({fog:false}));
/* 바닥 예고, 휘두른 자국 */
const FX=(n,fs,add)=>Array.from({length:n},()=>{const m=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.ShaderMaterial({uniforms:{p:{value:0},k:{value:0},c:{value:new T.Color(1,1,1)},a:{value:1}},transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,side:T.DoubleSide,vertexShader:'varying vec2 V;void main(){V=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:fs}));m.visible=false;m.renderOrder=3;sc.add(m);return m});
const tele=FX(26,'varying vec2 V;uniform float p,k;uniform vec3 c;void main(){float r,e;if(k<.5){r=length(V-.5)*2.;if(r>1.)discard;e=smoothstep(.9,.96,r);}else{r=V.y;vec2 q=abs(V-.5)*2.;e=max(smoothstep(.86,.95,q.x),smoothstep(.97,.99,q.y));}float f=step(r,p);gl_FragColor=vec4(mix(c,vec3(1.8,1.2,.6),e*.6),.2+f*.3+e*.55);}');
const slash=FX(14,'varying vec2 V;uniform float p,k,a;uniform vec3 c;void main(){vec2 q=V-.5;float r=length(q)*2.,t=atan(q.y,q.x);if(k>1.5){float w=smoothstep(p-.28,p,r)*smoothstep(p+.02,p,r);gl_FragColor=vec4(c*w*(1.-p)*2.5,1.);return;}if(k>.5){float w=smoothstep(.5,.0,abs(q.y)*(2.+q.x*2.5))*smoothstep(-.5,-.3,q.x)*step(q.x+.5,p*3.);gl_FragColor=vec4(c*w*(1.-p)*2.,1.);return;}float u=(t+a)/(2.*a);if(u<0.||u>1.)discard;float h=p*1.7;float w=smoothstep(h-.75,h,u)*step(u,h)*smoothstep(.42,.86,r)*smoothstep(1.,.9,r);gl_FragColor=vec4(c*w*2.4*(1.-p*.6),1.);}',true);
const FXL=[];function fxS(k,x,z,size,ang,c,dur,arc=1.2,sx=1){const m=slash.find(q=>!q.visible);if(!m)return;m.visible=true;m.position.set(x,.35,z);m.scale.set(size,1,size*sx);m.rotation.y=ang;m.material.uniforms.k.value=k;m.material.uniforms.a.value=arc;m.material.uniforms.c.value.set(c);m.material.uniforms.p.value=0;FXL.push({m,t:0,dur})}

/* ───────── 화면 마무리: 번짐, 먼 곳 흐림, 색 ───────── */
let Q=2,rt,b1,b2;const quad=new T.Mesh(new T.PlaneGeometry(2,2)),qs=new T.Scene(),qc=new T.Camera();quad.frustumCulled=false;qs.add(quad);
const PV='varying vec2 V;void main(){V=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mB=new T.ShaderMaterial({uniforms:{t:{value:null},d:{value:new T.Vector2()},f:{value:0}},vertexShader:PV,fragmentShader:'varying vec2 V;uniform sampler2D t;uniform vec2 d;uniform float f;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-4;i<=4;i++){float g=exp(-float(i*i)*.12);vec3 c=min(texture2D(t,V+d*float(i)).rgb,vec3(6.));if(f>.5)c*=smoothstep(.85,1.7,max(c.r,max(c.g,c.b)));s+=c*g;w+=g;}gl_FragColor=vec4(s/w,1.);}',depthTest:false});
const mF=new T.ShaderMaterial({uniforms:{t:{value:null},b:{value:null},px:{value:new T.Vector2()},hurt:{value:0},bl:{value:1}},vertexShader:PV,fragmentShader:`varying vec2 V;uniform sampler2D t,b;uniform vec2 px;uniform float hurt,bl;
 void main(){float r=(smoothstep(.6,1.,V.y)*7.+smoothstep(.13,0.,V.y)*3.)*bl;vec3 c=texture2D(t,V).rgb;if(r>.4){float w=1.;for(int i=1;i<14;i++){float a=float(i)*2.4,q=sqrt(float(i)/13.);c+=min(texture2D(t,V+vec2(cos(a),sin(a))*q*r*px).rgb,vec3(4.));w+=1.;}c/=w;}
 c+=texture2D(b,V).rgb*.5;c*=.82;c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.02);
 float v=length((V-.5)*vec2(1.,.85));c*=1.-smoothstep(.42,.85,v)*.42;c=mix(c,vec3(.85,.08,.05),hurt*smoothstep(.25,.75,v)*.65);gl_FragColor=vec4(c,1.);}`,depthTest:false});
let W,H,DPR,dist=20;
function resize(){W=innerWidth;H=innerHeight;DPR=Math.min(devicePixelRatio||1,[1,1.25,1.75][Q]);rn.setPixelRatio(DPR);rn.setSize(W,H,false);const w=Math.max(2,W*DPR|0),h=Math.max(2,H*DPR|0);[rt,b1,b2].forEach(r=>r&&r.dispose());
 const o={type:T.HalfFloatType};rt=new T.WebGLRenderTarget(w,h,{...o,samples:Q>1?4:0});b1=new T.WebGLRenderTarget(w>>2||1,h>>2||1,o);b2=b1.clone();mF.uniforms.px.value.set(1/W,1/H);mF.uniforms.bl.value=Q?1:.6;U.petals.value=H/800*DPR;
 const d=Math.min(devicePixelRatio||1,2);ov.width=W*d;ov.height=H*d;og.setTransform(d,0,0,d,0,0);cam.aspect=W/H;dist=W<H?28:19.5;cam.updateProjectionMatrix();if(sun.shadow.map&&!Q){sun.shadow.map.dispose();sun.shadow.map=null}sun.shadow.mapSize.setScalar(Q?1536:768)}
addEventListener('resize',resize);
function render(){rn.setRenderTarget(rt);rn.render(sc,cam);const p=(m,o)=>{quad.material=m;rn.setRenderTarget(o);rn.render(qs,qc)};mB.uniforms.t.value=rt.texture;mB.uniforms.f.value=1;mB.uniforms.d.value.set(1.5/b1.width,0);p(mB,b1);mB.uniforms.t.value=b1.texture;mB.uniforms.f.value=0;mB.uniforms.d.value.set(0,1.5/b1.height);p(mB,b2);mF.uniforms.t.value=rt.texture;mF.uniforms.b.value=b2.texture;p(mF,null)}

/* ───────── 소리(계산으로 만듦) ───────── */
let AC,master,nbuf;const snd={};
function audio(){if(AC){AC.resume();return}try{AC=new(window.AudioContext||webkitAudioContext)();master=AC.createGain();master.gain.value=S.mute?0:.5;const cp=AC.createDynamicsCompressor();master.connect(cp).connect(AC.destination);nbuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;nextT=AC.currentTime+.2}catch(e){AC=null}}
function tone(f,t,d,v,type='sine',f2,at){if(!AC)return;at=at||AC.currentTime+t;const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,at);if(f2)o.frequency.exponentialRampToValueAtTime(f2,at+d);g.gain.setValueAtTime(0.0001,at);g.gain.linearRampToValueAtTime(v,at+.006);g.gain.exponentialRampToValueAtTime(.0001,at+d);o.connect(g).connect(master);o.start(at);o.stop(at+d+.02)}
function noise(d,v,f,q=1,at,type='bandpass'){if(!AC)return;at=at||AC.currentTime;const s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain();s.buffer=nbuf;b.type=type;b.frequency.value=f;b.Q.value=q;g.gain.setValueAtTime(v,at);g.gain.exponentialRampToValueAtTime(.0001,at+d);s.connect(b).connect(g).connect(master);s.start(at,Math.random()*.5);s.stop(at+d)}
const lastS={};function sfx(k){if(!AC)return;const n=AC.currentTime;if(n-(lastS[k]||0)<.045)return;lastS[k]=n;const r=rnd(.93,1.07);({hit(){tone(620*r,0,.13,.13,'triangle',410);tone(1730*r,0,.07,.05,'square');noise(.05,.2,2400)},swing(){noise(.12,.07,1100*r,.8)},orb(){tone(880*r,0,.07,.06,'sine',1320)},gulp(){tone(300,0,.16,.3,'sine',90);tone(140,.1,.18,.3,'sine',420)},eat(){noise(.35,.25,500,.6);tone(120,0,.3,.2,'sawtooth',320)},hurt(){tone(170,0,.2,.28,'sawtooth',70);noise(.12,.2,500)},dash(){noise(.2,.2,700,.7)},lv(){[523,659,784,1047].forEach((f,i)=>tone(f,i*.08,.28,.14,'triangle'))},boom(){tone(95,0,.45,.5,'sine',32);noise(.35,.35,300,.6,0,'lowpass')},shoot(){tone(420*r,0,.1,.08,'square',190)},buy(){tone(1200,0,.1,.12,'triangle');tone(1800,.07,.2,.1,'triangle');noise(.05,.15,3500)},gate(){tone(80,0,.7,.35,'sawtooth',50);noise(.6,.2,250)},no(){tone(180,0,.12,.12,'square',150)}})[k]?.()}
/* 배경 음악: 다섯 음으로 새로 지은 가락 */
let nextT=0,step=0;const SCALE=[0,3,5,7,10,12,15,17],MEL=[[4,-1,5,-1,4,3,2,-1,3,-1,2,1,0,-1,-1,-1],[0,-1,2,3,4,-1,3,-1,2,-1,1,2,0,-1,-1,1],[5,-1,4,5,7,-1,5,4,3,-1,4,-1,2,-1,-1,-1],[2,3,4,-1,2,-1,1,-1,0,-1,1,-1,0,-1,-1,-1]];
function music(){if(!AC||S.mute||document.hidden)return;const bz=boss&&!boss.down,sp=bz?.15:.2,root=[220,196,174.6][Math.min(2,zoneAt(P.z)<0?0:zoneAt(P.z))];while(nextT<AC.currentTime+.25){if(nextT<AC.currentTime)nextT=AC.currentTime+.05;const b=(step>>4)%4,i=step%16,n=MEL[b][i],q=phase==='playing'?1:.7;if(n>=0){const f=root*Math.pow(2,SCALE[n]/12);tone(f*2,0,.34,.055*q,'triangle',0,nextT);tone(f*4,0,.12,.016*q,'sine',0,nextT)}if(i%8==0)tone(root/2*(b==2?.75:1),0,.5,.11*q,'sine',0,nextT);if(i%4==0)tone(110,0,.12,.13*q,'sine',45,nextT);if(i%4==2||(bz&&i%2))noise(.04,.05*q,5200,1,nextT);if(i%8==4)noise(.09,.07*q,1500,1,nextT);step++;nextT+=sp}}

/* ───────── 상태 ───────── */
let phase='ready',result=null,modal=false,P,mobs=[],boss=null,orbs=[],pars=[],shots=[],teles=[],nums=[],fires=[],hitstop=0,slow=0,trauma=0,hurtFx=0,time=0,tick=0,onForge=false,camZ=0,spawns=[],bossIntro=0,evoT=0;
const zoneAt=z=>z>-15?-1:z>ZN[0].gate?0:z>ZN[1].gate?1:2;
const st=()=>{const u=S.up,p=k=>S.perk[k]||0,w=WEAP.find(q=>q.id===S.weap);return{w,maxHp:Math.round(CFG.baseHp*CFG.hpPerLv**(S.lv-1)*(1+.14*u.belly)),dmg:CFG.baseDmg*CFG.dmgPerLv**(S.lv-1)*(1+.12*u.tooth)*w.m*(P&&P.hp<P.max*.5?1+.4*p('fury'):1),rate:w.rate/(1+.15*p('fast')),spd:CFG.speed*(1+.03*u.foot),dashCd:CFG.dashCd*.96**u.foot,eatCd:CFG.eatCd*.95**u.nose,mag:2.4+.35*u.nose,def:.88**p('shell'),crit:.05+.2*p('crit'),loot:1+.2*p('greedy')}};
const need=()=>Math.round(CFG.xpBase*CFG.xpGrow**(S.lv-1));
function resetWorld(home=true){mobs.forEach(kill3);if(boss){kill3(boss);boss=null}orbs=[];shots=[];teles=[];fires=[];const m=st().maxHp;P={x:0,z:2.2,face:1,aim:0,atk:0,atkT:9,dash:0,dashCd:0,eatCd:0,inv:1,hp:m,max:m,fire:0,mouth:0,walk:0,safe:9,orb:0,combo:0,mx:0,mz:0,belly:P?P.belly:0};mobs=[];
 spawns=[];let s=seed;seed=991;ZN.forEach((q,i)=>{const n=17,types=[['kettle','kettle','nail','crab'],['crab','moth','turtle','nail','moth'],['frog','turtle','moth','frog','crab']][i];for(let k=0;k<n;k++){const t=k/(n-1),z=lerp(q.z0-4,q.arena+4,t)+sr(-1.5,1.5);spawns.push({x:sr(-7.5,7.5),z,ty:i==0&&k<4?'kettle':types[k%types.length],t:0,m:null,zone:i,pw:i+t*.9})}});seed=s;
 $('#boss').classList.add('hide');updGates(true)}
function kill3(m){sc.remove(m.g);m.g.m.material.dispose()}
function updGates(now){GATE.forEach((g,i)=>{const beat=S.boss>i,lock=boss&&boss.i===i;g.at=beat||(S.boss===i&&S.lv>=ZN[i].lv&&!lock)?1:0;g.bt=beat?1:0;if(now){g.ao=g.at;g.bo=g.bt}})}
const cyc=()=>S.cycle;
function mkMob(ty,x,z,pw,o={}){const hp=CFG.mobHp*CFG.mobHpPerZone**pw*5**cyc()*({kettle:.8,nail:.85,crab:1,turtle:2,moth:.9,frog:1.3}[ty]||1);const m={ty,x,z,hx:x,hz:z,hp,max:hp,dmg:CFG.mobDmg*CFG.mobDmgPerZone**pw*2**cyc(),loot:CFG.loot*CFG.lootPerZone**pw*2.4**cyc()*(ty==='turtle'?1.8:1),r:{turtle:.95,crab:.8}[ty]||.7,g:sprite(TX[ty][0]),t:rnd(1),cd:rnd(.6,1.8),st:'idle',kx:0,kz:0,fl:0,sq:0,face:1,y:0,sc:1,age:0,...o};mobs.push(m);return m}
function mkBoss(i){const q=ZN[i],pw=i+.95,hp=CFG.mobHp*CFG.mobHpPerZone**pw*CFG.bossHp[i]*5**cyc();boss=mkMob(BOSS[i].s,0,q.gate+6,pw,{hp,max:hp,boss:true,i,r:1.7,cd:2,dmg:CFG.mobDmg*CFG.mobDmgPerZone**pw*1.35*2**cyc(),loot:CFG.loot*CFG.lootPerZone**pw*22*2.4**cyc(),pn:0,sc:1});$('#boss').classList.remove('hide');$('#boss span').textContent=BOSS[i].n;say(BOSS[i].n,'체력을 다 깎고 꿀꺽 삼키자!');sfx('gate');trauma=.6;updGates()}

/* ───────── 때리기 ───────── */
function num(x,y,z,t,c,s=18){if(nums.length>50)nums.shift();nums.push({x:x+rnd(-.3,.3),y,z,t,c,s,a:0})}
function burst(x,y,z,n,c,sp=5,sz=.16,up=3){for(let i=0;i<n&&pars.length<400;i++){const a=rnd(TAU),v=rnd(.3,1)*sp;pars.push({x,y,z,vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:rnd(.2,1)*up,t:0,d:rnd(.25,.6),s:sz*rnd(.6,1.3),c:pick(c)})}}
const HOT=['#ffdf7a','#ff9a3a','#ff6a2a'].map(c=>col(c).multiplyScalar(2)),IRN=['#cfdcff','#8a9ac0','#e58a45'].map(col),SMK=['#d8c0a8','#a89080'].map(col);
function hurtMob(m,d,o={}){if(m.dead||m.down||m.age<.25)return;const s=st(),cr=!o.noCrit&&Math.random()<s.crit;d*=rnd(.92,1.08)*(cr?2.2:1);m.hp-=d;m.fl=.1;m.sq=.18;const dx=m.x-P.x,dz=m.z-P.z,l=Math.hypot(dx,dz)||1,k=(o.k??5)*(m.boss?.06:m.ty==='turtle'?.4:1);m.kx+=dx/l*k;m.kz+=dz/l*k;
 num(m.x,m.boss?4:2,m.z,fmt(Math.max(1,d))+(cr?'!':''),cr?'#ffd23f':'#ffffff',cr?27:19);burst(m.x,1,m.z,cr?9:5,HOT,5,.14);if(!o.quiet){sfx('hit');hitstop=Math.max(hitstop,cr?.06:.03);trauma=Math.max(trauma,cr?.3:.14)}
 if(m.st==='idle')m.st='chase';if(!o.chain&&S.perk.chain&&Math.random()<.18*S.perk.chain+.07){const e=mobs.filter(q=>q!==m&&!q.dead&&Math.hypot(q.x-m.x,q.z-m.z)<5)[0];if(e){bolts.push({a:m,b:e,t:0});hurtMob(e,d*.6,{chain:1,quiet:1})}}
 if(m.hp<=0){if(m.boss){m.hp=0;m.down=true;m.st='down';m.downT=0;teles=teles.filter(t=>t.m!==m);shots=shots.filter(q=>q.mine);slow=.8;trauma=1;sfx('boom');say('지금이야! 꿀꺽!','꿀꺽 단추를 눌러 삼키자');P.eatCd=0;mobs.forEach(q=>{if(q!==m&&q.minion)die(q)})}else die(m)}}
const bolts=[];
function die(m,eaten){if(m.dead)return;m.dead=true;burst(m.x,.8,m.z,14,IRN,6,.2,5);const s=st();let n=eaten?6:m.boss?34:4;const v=m.loot*(eaten?2:1)*s.loot/n;for(let i=0;i<n&&orbs.length<215;i++){const a=rnd(TAU),q=rnd(1,m.boss?7:3.4);orbs.push({x:m.x,y:.8,z:m.z,vx:Math.cos(a)*q,vz:Math.sin(a)*q,vy:rnd(3,6),v,t:0,get:!!eaten})}if(m.sp){m.sp.m=null;m.sp.t=CFG.respawn}}
function hurtP(d,x,z){if(P.inv>0||phase!=='playing')return;d=Math.max(1,Math.round(d*st().def));P.hp-=d;P.inv=.65;P.safe=0;hurtFx=1;trauma=Math.max(trauma,.5);sfx('hurt');num(P.x,2.4,P.z,'-'+d,'#ff6a5a',24);if(P.hp<=0)lose()}
const nearest=(r,f)=>{let b=null,bd=r;for(const m of mobs){if(m.dead||m.down||(f&&!f(m)))continue;const d=Math.hypot(m.x-P.x,m.z-P.z)-m.r;if(d<bd){bd=d;b=m}}return b};
const angd=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
function attack(){const s=st(),w=s.w,e=nearest(w.r);if(!e)return;const a=Math.atan2(-(e.z-P.z),e.x-P.x);P.aim=a;P.atk=s.rate;P.atkT=0;P.combo++;P.face=Math.cos(a)>=0?1:-1;const d=s.dmg*w.rate/.52,dx=Math.cos(a),dz=-Math.sin(a);sfx('swing');
 const each=(f,o)=>{for(const m of [...mobs])if(!m.dead&&f(m))hurtMob(m,d,o)};
 if(w.k==='arc'){fxS(0,P.x,P.z,w.r*2.3,a,'#ffd9a0',.2,1.15);each(m=>{const q=Math.hypot(m.x-P.x,m.z-P.z);return q<w.r+m.r&&angd(Math.atan2(-(m.z-P.z),m.x-P.x),a)<1.2})}
 if(w.k==='thrust'){fxS(1,P.x+dx*2.6,P.z+dz*2.6,5.6,a,'#ff8a3a',.18,1,.36);each(m=>{const X=m.x-P.x,Z=m.z-P.z,f=X*dx+Z*dz;return f>-.5&&f<5.3+m.r&&Math.abs(X*dz-Z*dx)<.7+m.r},{k:7})}
 if(w.k==='spin'){fxS(0,P.x,P.z,w.r*2.4,a,'#cfe0ff',.26,3.14);each(m=>Math.hypot(m.x-P.x,m.z-P.z)<w.r+m.r,{k:6})}
 if(w.k==='boom')shots.push({mine:1,k:'boom',x:P.x,z:P.z,vx:dx*13,vz:dz*13,d,t:0,hit:new Map(),r:.75});
 if(w.k==='shot'){shots.push({mine:1,k:'bead',x:P.x+dx*.8,z:P.z+dz*.8,vx:dx*19,vz:dz*19,d,t:0,hit:new Map(),r:.45,life:.6});sfx('shoot')}
 if(w.k==='slam'){const X=e.x,Z=e.z;slams.push({x:X,z:Z,t:.16,d})}}
const slams=[];
function doDash(){if(phase!=='playing'||modal||P.dashCd>0)return;const s=st();P.dash=.22;P.dashCd=s.dashCd;P.inv=Math.max(P.inv,.34);let x=P.mx,z=P.mz;if(!x&&!z){x=P.face}const l=Math.hypot(x,z)||1;P.dx=x/l;P.dz=z/l;sfx('dash');burst(P.x,.2,P.z,8,SMK,3,.25,1.5)}
function doEat(){if(phase!=='playing'||modal)return;if(boss&&boss.down&&!boss.eaten&&Math.hypot(boss.x-P.x,boss.z-P.z)<12){swallowBoss();return}
 const s=st();if(P.belly>=100){P.belly=0;P.mouth=.5;fxS(2,P.x,P.z,17,0,'#ff7a25',.6);fxS(2,P.x,P.z,12,0,'#ffd27a',.45);burst(P.x,.8,P.z,60,HOT,13,.3,4);trauma=.9;hitstop=.08;sfx('boom');P.inv=Math.max(P.inv,.5);shots=shots.filter(q=>q.mine);for(const m of [...mobs])if(!m.dead&&Math.hypot(m.x-P.x,m.z-P.z)<8+m.r)hurtMob(m,s.dmg*7,{k:14,noCrit:1,quiet:1});return}
 if(P.eatCd>0){return}P.eatCd=s.eatCd;P.mouth=.45;sfx('eat');fxS(2,P.x,P.z,11,0,'#9fd0ff',.3);let n=0;for(const m of mobs){if(m.dead||m.boss)continue;const d=Math.hypot(m.x-P.x,m.z-P.z);if(d<5.8){if(m.hp<m.max*.45){m.suck=.32;n++}else{m.kx-=(m.x-P.x)/d*9;m.kz-=(m.z-P.z)/d*9}}}for(const o of orbs)if(Math.hypot(o.x-P.x,o.z-P.z)<12)o.get=true;if(n>1)num(P.x,3,P.z,n+'마리 꿀꺽!','#9fe0ff',26)}
function swallowBoss(){boss.eaten=true;boss.suck=1.1;P.mouth=1.3;slow=1.1;P.inv=3;sfx('eat')}
function bossDone(){const b=boss,i=b.i;die(b,false);b.dead=true;b.loot=0;boss=null;$('#boss').classList.add('hide');S.boss=Math.max(S.boss,i+1);S.seal++;P.hp=P.max;P.belly=100;evoT=1.2;trauma=1;sfx('gulp');setTimeout(()=>sfx('lv'),300);burst(P.x,1.2,P.z,70,HOT,10,.3,8);orbs.forEach(o=>o.get=true);say(BOSS[i].gift,'봉인 쇠 1개를 얻었다 · 문이 열렸다');updGates();save();if(i===2)winT=2.6}
let winT=0;
function gain(v){S.xp+=v;S.iron+=v;let up=false;while(S.xp>=need()){S.xp-=need();S.lv++;up=true;if(S.lv%3===0)S.pend++}if(up){const o=P.max;P.max=st().maxHp;P.hp=Math.min(P.max,P.hp+P.max-o+P.max*.35);sfx('lv');fxS(2,P.x,P.z,7,0,'#ffd86a',.6);num(P.x,3.2,P.z,'레벨 '+S.lv+'!','#ffe07a',28);updGates();ZN.forEach((q,i)=>{if(S.lv>=q.lv&&S.boss===i&&!said[i+'-'+S.cycle]){said[i+'-'+S.cycle]=1;say('보스 울타리가 열렸다!',BOSS[i].n+'에게 갈 수 있다')}});save()}}
const said={};
function lose(){P.hp=0;phase='loss';result='loss';sfx('boom');const back=Math.round(S.iron*.1);S.iron-=back;save();setTimeout(()=>{if(phase!=='loss')return;sheet(`<h2>배가 고파 쓰러졌다</h2><p>레벨과 무기는 그대로다. 쇠 ${fmt(back)}개만 흘렸다. 대장간에서 힘을 키워 다시 가자.</p><div class="foot"><button class="btn" data-a="revive">마을에서 다시 하기</button></div>`)},700)}
function win(){phase='win';result='win';save();const t=S.time,m=t/60|0;sheet(`<h2>세상의 녹을 다 먹었다!</h2><p>불가사리가 녹 이무기까지 꿀꺽 삼켰다. ${m}분 ${Math.floor(t%60)}초, 레벨 ${S.lv}.</p><p>키운 힘을 그대로 가지고 더 센 ${S.cycle+2}회차에 갈 수 있다.</p><div class="foot"><button class="btn" data-a="cycle">${S.cycle+2}회차 가기</button></div>`)}

/* ───────── 적의 공격 ───────── */
function warn(m,k,x,z,dur,o,fn){teles.push({m,k,x,z,t:0,dur,fn,...o})}
function circle(m,x,z,r,dur,mul=1){warn(m,0,x,z,dur,{r},()=>{fxS(2,x,z,r*2.3,0,'#ff8a4a',.35);burst(x,.2,z,14,SMK,r*2.2,.28,3);trauma=Math.max(trauma,.3);sfx('boom');if(Math.hypot(P.x-x,P.z-z)<r+.25)hurtP(m.dmg*mul,x,z)})}
function lineA(m,x,z,a,len,w,dur,mul=1,fx=true){warn(m,1,x,z,dur,{a,len,w},()=>{const dx=Math.cos(a),dz=Math.sin(a);if(fx){for(let i=0;i<len;i+=1.1)burst(x+dx*i,.4,z+dz*i,3,HOT,3,.26,4);sfx('boom')}const X=P.x-x,Z=P.z-z,f=X*dx+Z*dz;if(fx&&f>-.3&&f<len&&Math.abs(X*dz-Z*dx)<w/2+.3)hurtP(m.dmg*mul,x,z)})}
function bullet(m,a,sp,mul=.8){if(shots.length<120)shots.push({x:m.x,z:m.z,vx:Math.cos(a)*sp,vz:Math.sin(a)*sp,d:m.dmg*mul,t:0,r:.34,life:3})}
function act(m,d,dx,dz){const a=Math.atan2(dz,dx);m.face=dx>=0?1:-1;
 if(m.ty==='kettle'){if(d<2.3){m.st='wind';m.wt=.5;circle(m,m.x+dx/d*1.1,m.z+dz/d*1.1,1.35,.5)}}
 else if(m.ty==='nail'){if(d<9){m.st='wind';m.wt=.6;lineA(m,m.x,m.z,a,8,.5,.6,1,false);m.after=()=>{bullet(m,a,10,1);sfx('shoot')}}}
 else if(m.ty==='crab'){if(d<7){m.st='wind';m.wt=.65;lineA(m,m.x,m.z,a,6.5,1.3,.65,1,false);m.after=()=>{m.st='rush';m.rt=.38;m.rx=Math.cos(a)*17;m.rz=Math.sin(a)*17;m.hitP=false}}}
 else if(m.ty==='turtle'){if(d<3.6){m.st='wind';m.wt=.85;circle(m,m.x,m.z,3,.85,1.3)}}
 else if(m.ty==='moth'){if(d<9){m.st='wind';m.wt=.55;m.after=()=>{for(const q of [-.3,0,.3])bullet(m,a+q,7);sfx('shoot')}}}
 else if(m.ty==='frog'){if(d<8){m.st='jump';m.wt=.75;m.jt=.75;m.jx=P.x;m.jz=P.z;m.sx=m.x;m.sz=m.z;circle(m,P.x,P.z,1.9,.75,1.2)}}
 if(m.st==='wind'||m.st==='jump')m.cd=rnd(1.5,2.5)}
function bossAct(m){const B=BOSS[m.i],k=B.pat[m.pn++%B.pat.length],rage=m.hp<m.max*.5,dx=P.x-m.x,dz=P.z-m.z,a=Math.atan2(dz,dx),sp=rage?.82:1;m.face=dx>=0?1:-1;m.cd=(rage?1.1:1.7);
 if(k==='slam'){m.st='jump';m.jt=m.wt=1*sp;m.sx=m.x;m.sz=m.z;m.jx=P.x;m.jz=clamp(P.z,ZN[m.i].gate+3,ZN[m.i].arena-2);circle(m,m.jx,m.jz,3.4,1*sp,1.3);if(rage)setTimeout(()=>{if(boss===m&&!m.down)for(let i=0;i<12;i++)bullet(m,i/12*TAU,6,.7)},1050*sp)}
 if(k==='ring'){m.st='wind';m.wt=.7*sp;m.after=()=>{const n=rage?16:12;for(let j=0;j<(rage?3:2);j++)later(j*.45,()=>{if(m.down)return;for(let i=0;i<n;i++)bullet(m,(i+j*.5)/n*TAU,6.2,.75);sfx('shoot')})}}
 if(k==='charge'){m.st='wind';m.wt=.85*sp;lineA(m,m.x,m.z,a,13,2.8,.85*sp,1,false);m.after=()=>{m.st='rush';m.rt=.7;m.rx=Math.cos(a)*19;m.rz=Math.sin(a)*19;m.hitP=false}}
 if(k==='rain'){m.st='wind';m.wt=1.2;for(let i=0;i<(rage?8:6);i++)later(i*.22,()=>{if(!m.down&&phase==='playing')circle(m,clamp(P.x+(i%3?rnd(-2.5,2.5):0),-9,9),P.z+(i%3?rnd(-2.5,2.5):0),1.8,.85)})}
 if(k==='lines'){m.st='wind';m.wt=1*sp;for(let i=0;i<(rage?5:3);i++)lineA(m,m.x,m.z,a+(i-(rage?2:1))*.42,16,1.4,(.95+(i%2)*.18)*sp)}
 if(k==='summon'){m.st='wind';m.wt=.8;m.after=()=>{for(let i=0;i<(m.i>1?3:2);i++)if(mobs.filter(q=>q.minion&&!q.dead).length<5){const n=mkMob(pick(m.i>1?['frog','moth']:['moth','nail']),clamp(m.x+rnd(-5,5),-8,8),m.z+rnd(1,4),m.i+.3,{minion:1,st:'chase'});n.max=n.hp*=.6;burst(n.x,.5,n.z,14,SMK,4,.3)}}}}
const LT=[];const later=(t,f)=>LT.push({t,f});

/* ───────── 한 걸음 계산 ───────── */
function push(o,r){for(const c of COL){const dx=o.x-c.x,dz=o.z-c.z;if(Math.abs(dz)>5)continue;const d=Math.hypot(dx,dz),k=r+c.r;if(d<k&&d>0){o.x=c.x+dx/d*k;o.z=c.z+dz/d*k;if(Math.abs(dx)<r*1.2)o.x+=(dx<0?-1:1)*.05}}}
function walls(o,isP){o.x=clamp(o.x,-CFG.half,CFG.half);o.z=clamp(o.z,ZN[2].gate+1.4,7);ZN.forEach((q,i)=>{const g=GATE[i],r=.7;for(const [z,open] of [[q.arena,g.at],[q.gate,g.bt]]){const pz=o.pz??o.z;if(open&&Math.abs(o.x)<1.55)continue;if(open&&Math.abs(o.z-z)<r&&Math.abs(o.x)<2.1){o.x=clamp(o.x,-1.5,1.5);continue}if((pz>=z&&o.z<z+r))o.z=z+r;else if(pz<z&&o.z>z-r)o.z=z-r}});o.pz=o.z}
function update(dt){tick++;time+=dt;S.time+=dt;const s=st();P.max=s.maxHp;
 for(let i=LT.length;i--;)if((LT[i].t-=dt)<=0)LT.splice(i,1)[0].f();
 /* 주인공 */
 const [ix,iz]=input();P.mx=ix;P.mz=iz;const mv=Math.hypot(ix,iz);if(P.dash>0){P.dash-=dt;P.x+=P.dx*17*dt;P.z+=P.dz*17*dt;if(Math.random()<.6)burst(P.x,.4,P.z,1,HOT,1,.2,1);if(P.dash<=0&&S.perk.boomroll){fxS(2,P.x,P.z,7,0,'#ffb04a',.35);sfx('boom');for(const m of [...mobs])if(Math.hypot(m.x-P.x,m.z-P.z)<3.2+m.r)hurtMob(m,s.dmg*(.9+.6*S.perk.boomroll),{k:9,quiet:1})}}
 else if(mv>.05){P.x+=ix*s.spd*dt;P.z+=iz*s.spd*dt;P.walk+=dt*s.spd*mv;if(P.atkT>.25&&Math.abs(ix)>.12)P.face=ix>0?1:-1}
 push(P,.5);walls(P,true);
 for(const k of ['dashCd','eatCd','inv','mouth','atk'])P[k]=Math.max(0,P[k]-dt);P.atkT+=dt;P.safe+=dt;hurtFx=Math.max(0,hurtFx-dt*2.5);
 if(P.z>-13)P.hp=Math.min(P.max,P.hp+P.max*.25*dt);else if(P.safe>5)P.hp=Math.min(P.max,P.hp+P.max*.025*dt);
 if(P.atk<=0&&P.dash<=0)attack();
 for(let i=slams.length;i--;){const q=slams[i];if((q.t-=dt)<=0){slams.splice(i,1);fxS(2,q.x,q.z,7.5,0,'#9fc8ff',.4);bolts.push({x:q.x,z:q.z,t:0});burst(q.x,.3,q.z,22,HOT,8,.24,5);trauma=Math.max(trauma,.45);sfx('boom');for(const m of [...mobs])if(!m.dead&&Math.hypot(m.x-q.x,m.z-q.z)<3.2+m.r)hurtMob(m,q.d,{k:8})}}
 /* 재능: 쇠공, 불똥 */
 if(S.perk.orbit){P.orb+=dt*3.4;const n=Math.min(4,S.perk.orbit);for(let i=0;i<n;i++){const a=P.orb+i/n*TAU,x=P.x+Math.cos(a)*2.4,z=P.z+Math.sin(a)*2.4;for(const m of mobs)if(!m.dead&&Math.hypot(m.x-x,m.z-z)<.5+m.r&&time>(m.ob||0)){m.ob=time+.45;hurtMob(m,s.dmg*.5,{k:4,quiet:1})}}}
 if(S.perk.trail&&mv>.1&&(P.fire-=dt)<=0){P.fire=.16;fires.push({x:P.x,z:P.z,t:1.6});}
 for(let i=fires.length;i--;){const f=fires[i];if((f.t-=dt)<=0){fires.splice(i,1);continue}if(Math.random()<dt*9)burst(f.x+rnd(-.3,.3),.1,f.z,1,HOT,.4,.26,2.2);for(const m of mobs)if(!m.dead&&Math.hypot(m.x-f.x,m.z-f.z)<.7+m.r&&time>(m.fb||0)){m.fb=time+.4;hurtMob(m,s.dmg*.22*S.perk.trail,{k:0,quiet:1,noCrit:1})}}
 /* 나타나기 */
 for(const q of spawns){if(q.zone>S.boss)continue;const d=Math.abs(q.z-P.z);if(q.m){if(d>30){kill3(q.m);q.m.dead=true;q.m.gone=true;mobs=mobs.filter(m=>m!==q.m);q.m=null;q.t=0}continue}if(q.t>0){q.t-=dt;continue}if(d<25&&(q.first===undefined||Math.hypot(q.x-P.x,q.z-P.z)>5)){q.first=1;q.m=mkMob(q.ty,q.x,q.z,q.pw,{sp:q})}}
 const bi=S.boss;if(bi<3&&!boss&&winT<=0&&S.lv>=ZN[bi].lv&&P.z<ZN[bi].arena-2.2&&P.z>ZN[bi].gate)mkBoss(bi);
 /* 적 */
 for(const m of mobs){if(m.dead)continue;m.t+=dt;m.age+=dt;m.fl=Math.max(0,m.fl-dt);m.sq=Math.max(0,m.sq-dt);
  if(m.suck!==undefined){m.suck-=dt;const k=1-Math.pow(.0005,dt/(m.boss?1.1:.32));m.x=lerp(m.x,P.x+P.face*.6,k);m.z=lerp(m.z,P.z,k);m.sc=Math.max(.05,m.sc-dt*(m.boss?.85:2.6));if(m.suck<=0){if(m.boss)bossDone();else{die(m,true);sfx('gulp');P.hp=Math.min(P.max,P.hp+P.max*.07);P.belly=Math.min(100,P.belly+14)}}continue}
  if(m.down){m.downT+=dt;if(m.downT>9&&!m.eaten)swallowBoss();continue}
  const dx=P.x-m.x,dz=P.z-m.z,d=Math.hypot(dx,dz)||1;m.x+=m.kx*dt;m.z+=m.kz*dt;const f=Math.pow(.004,dt);m.kx*=f;m.kz*=f;m.cd-=dt;
  const sp=({kettle:2.7,nail:2,crab:2.6,turtle:1.5,moth:2.4,frog:0,boss0:1.7,boss1:1.5,boss2:1.8})[m.ty];
  if(m.st==='idle'){m.x+=Math.sin(m.t*.7+m.hx)*.5*dt;if(d<7.5&&phase==='playing')m.st='chase'}
  else if(m.st==='chase'){const far=m.ty==='nail'||m.ty==='moth',w=far?(d>6?1:d<4?-.8:0):d>m.r+.8?1:0;m.x+=dx/d*sp*w*dt;m.z+=dz/d*sp*w*dt;if(far)m.x+=Math.sin(m.t*1.3)*1.1*dt;if(Math.abs(dx)>.4)m.face=dx>0?1:-1;if(m.cd<=0){m.boss?bossAct(m):act(m,d,dx,dz);if(m.cd<=0)m.cd=.12}if(!m.boss&&d>17){m.st='idle';m.x=lerp(m.x,m.hx,.02)}}
  else if(m.st==='wind'){if((m.wt-=dt)<=0){m.st='chase';const f=m.after;m.after=null;f&&f()}}
  else if(m.st==='jump'){m.wt-=dt;const k=clamp(1-m.wt/m.jt);m.x=lerp(m.sx,m.jx,k);m.z=lerp(m.sz,m.jz,k);m.y=Math.sin(k*Math.PI)*(m.boss?5:3);if(m.wt<=0){m.y=0;m.st='chase'}}
  else if(m.st==='rush'){m.rt-=dt;m.x+=m.rx*dt;m.z+=m.rz*dt;if(Math.random()<.5)burst(m.x,.2,m.z,1,SMK,2,.3,1);if(!m.hitP&&d<m.r+.7){m.hitP=true;hurtP(m.dmg*1.1)}if(m.rt<=0)m.st='chase'}
  if(m.st!=='jump'){for(const o of mobs)if(o!==m&&!o.dead&&!o.down){const X=m.x-o.x,Z=m.z-o.z,q=Math.hypot(X,Z),r=(m.r+o.r)*.85;if(q<r&&q>0&&!m.boss){m.x+=X/q*(r-q)*.4;m.z+=Z/q*(r-q)*.4}}push(m,m.r*.6)}
  if(m.boss){const q=ZN[m.i];m.x=clamp(m.x,-7.6,7.6);m.z=clamp(m.z,q.gate+2,q.arena-1.8)}else if(!m.minion){const q=ZN[m.sp.zone];m.x=clamp(m.x,-9,9);m.z=clamp(m.z,q.arena+1.2,m.sp.zone?q.z0+.6:-14.5)}else{const q=ZN[boss?boss.i:Math.min(2,S.boss)];m.x=clamp(m.x,-9,9);m.z=clamp(m.z,q.gate+1.5,q.arena-1.2)}}
 for(const m of mobs)if(m.dead&&!m.gone){kill3(m);m.gone=true}mobs=mobs.filter(m=>!m.dead);
 for(let i=teles.length;i--;){const q=teles[i];if(!q)continue;q.t+=dt;if(q.m.dead||q.m.suck!==undefined){teles.splice(i,1);continue}if(q.t>=q.dur){teles.splice(i,1);q.fn()}}
 /* 날아가는 것 */
 for(let i=shots.length;i--;){const q=shots[i];if(!q)continue;q.t+=dt;if(q.k==='boom'){if(q.t>.5){const X=P.x-q.x,Z=P.z-q.z,l=Math.hypot(X,Z)||1,v=Math.min(17,(q.t-.5)*50);q.vx=X/l*v;q.vz=Z/l*v;if(l<.8){shots.splice(i,1);continue}}else{q.vx*=1-dt*1.6;q.vz*=1-dt*1.6}}
  q.x+=q.vx*dt;q.z+=q.vz*dt;if(q.mine){let gone=false;for(const m of mobs)if(!m.dead&&!gone&&Math.hypot(m.x-q.x,m.z-q.z)<q.r+m.r&&time>(q.hit.get(m)||0)){q.hit.set(m,time+.4);hurtMob(m,q.k==='boom'?q.d*.62:q.d,{k:q.k==='boom'?3:2.5});if(q.k==='bead')gone=true}if(gone||q.t>(q.life||3))shots.splice(i,1)}
  else{if(Math.hypot(P.x-q.x,P.z-q.z)<q.r+.42&&P.inv<=0){hurtP(q.d);shots.splice(i,1);continue}if(q.t>q.life||Math.abs(q.x)>12)shots.splice(i,1)}}
 /* 쇳조각 */
 for(let i=orbs.length;i--;){const o=orbs[i];o.t+=dt;const X=P.x-o.x,Z=P.z-o.z,l=Math.hypot(X,Z);if(o.t>.35&&(l<s.mag||o.get)){const v=Math.min(24,5+o.t*13);o.x+=X/(l||1)*v*dt;o.z+=Z/(l||1)*v*dt;o.y=lerp(o.y,.9,.2);if(l<.75){orbs.splice(i,1);gain(o.v);P.belly=Math.min(100,P.belly+.8);if(S.perk.heal)P.hp=Math.min(P.max,P.hp+P.max*.004*S.perk.heal);sfx('orb');continue}}else{o.x+=o.vx*dt;o.z+=o.vz*dt;o.vy-=18*dt;o.y+=o.vy*dt;if(o.y<.35){o.y=.35;o.vy*=-.4;o.vx*=.6;o.vz*=.6}o.x=clamp(o.x,-9.6,9.6)}if(o.t>40)orbs.splice(i,1)}
 /* 대장간 */
 const near=Math.hypot(P.x,P.z+3.5)<1.35;if(near&&!onForge&&!auto)forge();onForge=near;
 if(S.pend>0&&!modal&&!boss?.suck&&phase==='playing'&&evoT<=0)perks();
 if(winT>0&&(winT-=dt)<=0)win()}
let auto=false;

/* ───────── 조작 ───────── */
const keys={};let joy=null,bot=null;
const input=()=>{if(bot)return bot;let x=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),z=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);if(joy){x=joy.x;z=joy.y}const l=Math.hypot(x,z);return l>1?[x/l,z/l]:[x,z]};
addEventListener('keydown',e=>{if(e.repeat)return;keys[e.code]=1;if(/Arrow|Space/.test(e.code)&&phase==='playing')e.preventDefault();if(phase==='ready'&&(e.code==='Enter'))start();if(e.code==='Space')doDash();if(e.code==='KeyE'||e.code==='KeyK')doEat();if(e.code==='Escape'||e.code==='KeyP')modal?closeSheet():pause()});
addEventListener('keyup',e=>keys[e.code]=0);const drop=()=>{for(const k in keys)keys[k]=0;joy=null};addEventListener('blur',drop);
document.addEventListener('visibilitychange',()=>{drop();save();if(AC)document.hidden?AC.suspend():AC.resume()});
cv.addEventListener('pointerdown',e=>{if(joy||phase!=='playing')return;joy={id:e.pointerId,ox:e.clientX,oy:e.clientY,x:0,y:0};try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointermove',e=>{if(!joy||joy.id!==e.pointerId)return;let x=(e.clientX-joy.ox)/52,y=(e.clientY-joy.oy)/52;const l=Math.hypot(x,y);if(l>1){joy.ox+=x/l*(l-1)*52;joy.oy+=y/l*(l-1)*52;x/=l;y/=l}joy.x=l<.12?0:x;joy.y=l<.12?0:y});
for(const k of ['pointerup','pointercancel'])cv.addEventListener(k,e=>{if(joy&&joy.id===e.pointerId)joy=null});
const tap=(q,f)=>$(q).addEventListener('pointerdown',e=>{e.preventDefault();f()});tap('#dash',doDash);tap('#eat',doEat);$('#pause').onclick=()=>pause();$('#start').onclick=()=>start();
function start(){if(phase!=='ready')return;audio();phase='playing';$('#title').classList.add('hide');$('#hud').classList.remove('hide');resetWorld();if(S.boss>2)winT=1.5;say(S.lv>1?'다시 왔구나!':'북쪽 길로 가자','적 가까이 가면 저절로 공격한다')}

/* ───────── 창 ───────── */
const box$=$('#sheet .box');function sheet(h){modal=true;drop();box$.innerHTML=h;$('#sheet').classList.remove('hide')}
function closeSheet(){if(phase!=='playing'||!modal||S.pend&&box$.dataset.k==='perk')return;modal=false;box$.dataset.k='';$('#sheet').classList.add('hide');save()}
const icon=id=>{const c=document.createElement('canvas');c.width=c.height=34;c.getContext('2d').drawImage(TX.w[id].image,0,0);return c};
const upCost=k=>Math.round(18*1.36**S.up[k]);let tab='w';
function forge(){if(boss)return;box$.dataset.k='forge';sheet(`<h2>쇠돌이네 대장간</h2><p>쇠 ${fmt(S.iron)}개 · 봉인 쇠 ${S.seal}개</p><div class="tabs"><button class="btn ${tab==='w'?'on':'g'}" data-a="tab" data-v="w">무기</button><button class="btn ${tab==='u'?'on':'g'}" data-a="tab" data-v="u">몸 키우기</button></div>`+(tab==='w'?WEAP.map(w=>{const o=S.own.includes(w.id),e=S.weap===w.id;return`<div class="row" data-w="${w.id}"><span></span><div>${w.n} <small>힘 ${Math.round(w.m*100)}</small><em>${w.d}${o?'':`<br>쇠 ${w.cost}${w.seal?' + 봉인 쇠 '+w.seal:''}`}</em></div><button class="btn ${e?'on':''}" data-a="weap" data-v="${w.id}" ${e||(!o&&(S.iron<w.cost||S.seal<w.seal))?'disabled':''}>${e?'쓰는 중':o?'들기':'만들기'}</button></div>`}).join(''):UPS.map(u=>{const c=upCost(u.id),n=S.up[u.id];return`<div class="row" style="grid-template-columns:minmax(0,1fr) auto"><div>${u.n} ${n}단계<em>${u.d}</em></div><button class="btn" data-a="up" data-v="${u.id}" ${S.iron<c||n>=20?'disabled':''}>${n>=20?'끝':'쇠 '+fmt(c)}</button></div>`}).join(''))+`<div class="foot"><button class="btn g" data-a="close">나가기</button></div>`);box$.querySelectorAll('[data-w]').forEach(r=>r.firstElementChild.append(icon(r.dataset.w)))}
function perks(){box$.dataset.k='perk';const a=[...PERKS].filter(p=>(S.perk[p[0]]||0)<4).sort(()=>Math.random()-.5).slice(0,3);if(!a.length){S.pend=0;return}sheet(`<h2>새 재주가 돋는다!</h2><p>하나를 고르자. 같은 것을 또 고르면 더 세진다.</p>`+a.map(p=>`<button class="row" style="grid-template-columns:minmax(0,1fr)" data-a="perk" data-v="${p[0]}"><span>${p[1]}${S.perk[p[0]]?' '+(S.perk[p[0]]+1)+'단계':''}<em>${p[2]}</em></span></button>`).join(''))}
function pause(){if(phase!=='playing'||modal)return;box$.dataset.k='pause';sheet(`<h2>잠깐 쉬기</h2><p>주황 원이나 줄이 보이면 피하자. 적의 체력 막대가 노랗게 바뀌면 꿀꺽 삼킬 수 있다. 쇠를 두 배로 준다.</p><div class="foot"><button class="btn" data-a="close">계속하기</button><button class="btn g" data-a="home" ${boss?'disabled':''}>마을로 가기</button></div><div class="foot"><button class="btn g" data-a="mute">소리 ${S.mute?'켜기':'끄기'}</button><button class="btn g" data-a="wipe">처음부터 하기</button></div>`)}
box$.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const v=b.dataset.v;({close:closeSheet,tab(){tab=v;forge()},
 weap(){const w=WEAP.find(q=>q.id===v);if(!S.own.includes(v)){if(S.iron<w.cost||S.seal<w.seal)return;S.iron-=w.cost;S.own.push(v)}S.weap=v;sfx('buy');save();forge()},
 up(){const c=upCost(v);if(S.iron<c)return;S.iron-=c;S.up[v]++;P.max=st().maxHp;sfx('buy');save();forge()},
 perk(){S.perk[v]=(S.perk[v]||0)+1;S.pend--;box$.dataset.k='';sfx('lv');P.inv=Math.max(P.inv,1);closeSheet()},
 home(){resetWorld();closeSheet()},mute(){S.mute=!S.mute;if(master)master.gain.value=S.mute?0:.5;save();modal=false;pause()},
 wipe(){if(b.dataset.ok){const m=S.mute;S=fresh();S.mute=m;P=null;save();resetWorld();closeSheet();say('처음부터 다시!','')}else{b.dataset.ok=1;b.textContent='정말 지울까? 한 번 더'}},
 revive(){phase='playing';result=null;resetWorld();closeSheet()},cycle(){S.cycle++;S.boss=0;S.seal++;phase='playing';result=null;S.time=0;resetWorld();closeSheet();say(S.cycle+1+'회차','적이 훨씬 세졌다')}})[b.dataset.a]?.()});
let msgT=0;function say(a,b){const m=$('#msg');m.textContent=a;if(b){const s=document.createElement('small');s.textContent=b;m.append(s)}m.style.opacity=1;msgT=2.6}

/* ───────── 그리기 ───────── */
const o3=new T.Object3D(),tc=new T.Color(),FL=new T.Color(3.5,3.2,2.8),vv=new T.Vector3();let camX=0,cz=4,zoom=1,lastHud='';
const scr=(x,y,z)=>{vv.set(x,y,z).project(cam);return[(vv.x+1)/2*W,(1-vv.y)/2*H,vv.z]};
function draw(dt){U.time.value+=dt;const hero=TX.hero[Math.min(3,S.boss+(S.cycle?3:0))];
 const mv=Math.hypot(P.mx,P.mz)>.05&&phase==='playing',f=P.mouth>0?4:mv?Math.floor(P.walk*1.5)%4:0;const br=mv?0:Math.sin(U.time.value*3)*.025;evoT=Math.max(0,evoT-dt);const size=1+Math.min(.45,S.boss*.12)+(evoT>0?Math.sin(evoT*14)*.18*evoT:0)+(P.mouth>.05?.06:0);
 pose(HG,hero[f],size,P.face,1-br+(P.dash>0?.15:0),1+br-(P.dash>0?.12:0));HG.position.set(P.x,phase==='loss'?-.2:0,P.z);HG.m.rotation.z=phase==='loss'?1.4:0;
 HG.m.material.color.copy(sprTint);if(P.inv>0&&hurtFx>0&&Math.floor(time*24)%2)HG.m.material.color.set('#ff6a5a');if(evoT>0)HG.m.material.color.lerp(FL,evoT*.6);
 /* 무기 */
 const w=st().w,q=P.atkT/Math.min(.26,w.rate*.8);WM.material.map=TX.w[w.id];WM.material.color.copy(sprTint);WM.visible=!(w.k==='boom'&&shots.some(s=>s.k==='boom'))&&phase!=='loss';const face=P.face;let ang=face>0?2.25:.9,off=0;if(q<1){const e=1-(1-q)**3,dir=P.combo%2?1:-1;if(w.k==='thrust'||w.k==='shot'){ang=P.aim;off=Math.sin(q*Math.PI)*(w.k==='thrust'?1.5:.5)}else if(w.k==='spin')ang=P.aim+e*TAU*dir;else ang=P.aim+(1.5-3*e)*dir}WP.position.set(q<1?0:-.95*face*size,1.05*size,.12);WP.rotation.set(TILT,0,0);WM.rotation.z=ang;WM.position.set(Math.cos(ang)*(.35+off),Math.sin(ang)*(.35+off),0);WM.scale.setScalar(q<1?1.35:.85);
 kid.m.material.color.copy(sprTint);pose(kid,TX.child[Math.floor(U.time.value*2)%2],1,-1);
 for(const m of mobs){const t=TX[m.ty][m.st==='wind'?1:Math.floor(m.t*(m.st==='idle'?2:5))%2],hop=m.ty==='kettle'&&m.st==='chase'?Math.abs(Math.sin(m.t*8))*.3:m.ty==='moth'?1+Math.sin(m.t*3)*.2:0,k=m.sq/.18,wi=m.st==='wind'?Math.sin(m.t*40)*.05:0;const ap=Math.min(1,m.age*4);pose(m.g,t,m.sc*(m.boss?1.25:1)*ap,m.face*(t===0?1:1),1+k*.22+wi,1-k*.2);m.g.position.set(m.x,0,m.z);m.g.m.position.y=m.y+hop;m.g.m.rotation.z=m.down?Math.sin(m.t*5)*.12:0;m.g.m.material.color.copy(m.fl>0?FL:sprTint);if(m.st==='wind'&&m.fl<=0)m.g.m.material.color.lerp(tc.set('#ff8a5a'),.35+Math.sin(m.t*30)*.2)}
 let n=0;for(const o of orbs){o3.position.set(o.x,o.y,o.z);o3.rotation.set(0,0,0);o3.scale.setScalar(1+Math.sin(time*9+o.x*5)*.12);o3.updateMatrix();orbM.setMatrixAt(n,o3.matrix);orbM.setColorAt(n++,tc.set('#ffffff').multiplyScalar(1.35))}orbM.count=n;orbM.instanceMatrix.needsUpdate=true;orbM.instanceColor.needsUpdate=true;
 n=0;for(let i=pars.length;i--;){const p=pars[i];p.t+=dt;if(p.t>p.d){pars.splice(i,1);continue}p.vy-=11*dt;p.x+=p.vx*dt;p.y=Math.max(.05,p.y+p.vy*dt);p.z+=p.vz*dt;o3.position.set(p.x,p.y,p.z);o3.quaternion.copy(cam.quaternion);o3.scale.setScalar(p.s*(1-p.t/p.d));o3.updateMatrix();parM.setMatrixAt(n,o3.matrix);parM.setColorAt(n++,p.c)}parM.count=n;parM.instanceMatrix.needsUpdate=true;parM.instanceColor.needsUpdate=true;
 n=0;const ball=(x,y,z,s,c,ry=0,sy=s)=>{if(n>=140)return;o3.position.set(x,y,z);o3.rotation.set(0,ry,0);o3.scale.set(s,sy,s);o3.updateMatrix();shotM.setMatrixAt(n,o3.matrix);shotM.setColorAt(n++,c)};const c1=tc.set('#ff5a3a').clone().multiplyScalar(2.6),c2=col('#cfe0ff').multiplyScalar(1.3),c3=col('#ffffff');for(const s of shots){if(s.k==='boom')ball(s.x,.9,s.z,.72,c2,s.t*20,.16);else if(s.mine)ball(s.x,.9,s.z,.26,c2);else{ball(s.x,.8,s.z,.3+Math.sin(s.t*20)*.04,c1)}}if(S.perk.orbit)for(let i=0,k=Math.min(4,S.perk.orbit);i<k;i++){const a=P.orb+i/k*TAU;ball(P.x+Math.cos(a)*2.4,.9,P.z+Math.sin(a)*2.4,.3,c3)}shotM.count=n;shotM.instanceMatrix.needsUpdate=true;shotM.instanceColor.needsUpdate=true;
 tele.forEach((m,i)=>{const q=teles[i];m.visible=!!q;if(!q)return;const u=m.material.uniforms;u.p.value=q.t/q.dur;u.k.value=q.k;u.c.value.set('#ff3a1a');if(q.k){m.scale.set(q.w,1,q.len);m.position.set(q.x+Math.cos(q.a)*q.len/2,.09+i*.002,q.z+Math.sin(q.a)*q.len/2);m.rotation.y=-q.a-Math.PI/2}else{m.scale.set(q.r*2,1,q.r*2);m.position.set(q.x,.09+i*.002,q.z);m.rotation.y=0}});
 for(let i=FXL.length;i--;){const e=FXL[i];e.t+=dt;e.m.material.uniforms.p.value=e.t/e.dur;if(e.t>=e.dur){e.m.visible=false;FXL.splice(i,1)}}
 GATE.forEach((g,i)=>{g.ao=lerp(g.ao,g.at,1-Math.pow(.03,dt));g.bo=lerp(g.bo,g.bt,1-Math.pow(.05,dt));g.a.position.y=-g.ao*2.3;g.b.position.y=-g.bo*4});
 /* 카메라 */
 trauma=Math.max(0,trauma-dt*1.9);const ti=phase==='ready',tx=ti?0:P.x*.75,tz=ti?1.2:P.z-(W<H?1.2:1.6),k=1-Math.pow(.002,dt);camX=lerp(camX,tx,k);cz=lerp(cz,tz,Math.abs(cz-tz)>14?1:k);zoom=lerp(zoom,ti?(W<H?.72:.62):boss?1.14:P.mouth>.8?.8:1,1-Math.pow(.05,dt));const sh=trauma*trauma*.55,pi=.66,D=dist*zoom;cam.position.set(camX+Math.sin(U.time.value*57)*sh,Math.sin(pi)*D+Math.sin(U.time.value*71)*sh,cz+Math.cos(pi)*D);cam.lookAt(camX,.9,cz);
 mood(cz);sc.fog.near=D+4;sc.fog.far=D+38;U.fogN.value=sc.fog.near;U.fogF.value=sc.fog.far;U.pl.value.set(P.x,0,P.z);
 sun.target.position.set(camX,0,cz-3);sun.position.set(camX-17,13,cz-14);
 LAMP.sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z+2)-Math.hypot(b.x-P.x,b.z-P.z+2));const nt=lerp(9,34,smooth(-62,-76,cz));PLT.forEach((l,i)=>{const a=LAMP[i];l.position.set(a.x,a.y,a.z+.4);l.color.set(a.c);l.intensity=nt*(1+Math.sin(U.time.value*9+i*2)*.06)*smooth(13,8,Math.hypot(a.x-P.x,a.z-P.z))});
 rays.forEach((r,i)=>{const s=11;let z=Math.round((cz-6)/s)*s+(i-2)*s*.8;r.position.set(-7+((i*37)%11)*1.4,6,z)});
 mF.uniforms.hurt.value=Math.max(hurtFx*.8,phase==='playing'&&P.hp<P.max*.3?.35+Math.sin(time*6)*.15:0);
 render();overlay(dt);if(phase!=='ready')hud();if(msgT>0&&(msgT-=dt)<=0)$('#msg').style.opacity=0}
const FONT="'Do Hyeon','Apple SD Gothic Neo',sans-serif";
function txt(t,x,y,s,c,a=1){og.globalAlpha=a;og.font=s+'px '+FONT;og.textAlign='center';og.lineWidth=Math.max(3,s*.2);og.lineJoin='round';og.strokeStyle='#1c0d1a';og.strokeText(t,x,y);og.fillStyle=c;og.fillText(t,x,y);og.globalAlpha=1}
function overlay(dt){og.clearRect(0,0,W,H);if(phase==='ready')return;
 for(const m of mobs){if(m.boss){if(m.down&&!m.eaten){const [x,y]=scr(m.x,5.4,m.z);txt('꿀꺽!',x,y+Math.sin(time*9)*6,38,'#ffd86a')}continue}if(m.hp>=m.max||m.suck!==undefined)continue;const [x,y]=scr(m.x,m.ty==='moth'?3.2:2.3,m.z),e=m.hp<m.max*.45,w=42;og.fillStyle='#160d18';og.fillRect(x-w/2-2,y-2,w+4,9);og.fillStyle=e?'#ffd23f':'#f0563f';og.fillRect(x-w/2,y,w*clamp(m.hp/m.max),5)}
 {const [x,y]=scr(0,.1,-3.5);if(!boss&&P.z>-16){og.strokeStyle='#ffd86a';og.lineWidth=4;og.beginPath();og.ellipse(x,y,W<H?54:60,W<H?33:37,0,0,TAU);og.stroke();txt('대장간',x,y+7,20,'#ffe9b0')}}
 ZN.forEach((q,i)=>{if(S.boss===i&&S.lv<q.lv&&Math.abs(P.z-q.arena)<20){const [x,y]=scr(0,2.6,q.arena);txt(`레벨 ${q.lv}부터`,x,y,24,'#ffd86a')}});
 for(let i=bolts.length;i--;){const b=bolts[i];b.t+=dt;if(b.t>.18){bolts.splice(i,1);continue}const [x0,y0]=b.a?scr(b.a.x,1,b.a.z):scr(b.x+1,12,b.z),[x1,y1]=b.a?scr(b.b.x,1,b.b.z):scr(b.x,.2,b.z);for(const [w,c] of [[9,'#6aa8ffaa'],[3,'#ffffff']]){og.strokeStyle=c;og.lineWidth=w;og.beginPath();og.moveTo(x0,y0);for(let k=1;k<7;k++)og.lineTo(lerp(x0,x1,k/7)+Math.sin(k*9+b.t*90)*13,lerp(y0,y1,k/7)+Math.cos(k*7+b.t*80)*7);og.lineTo(x1,y1);og.stroke()}}
 for(let i=nums.length;i--;){const n=nums[i];n.a+=dt;if(n.a>.8){nums.splice(i,1);continue}const [x,y]=scr(n.x,n.y,n.z),p=n.a<.1?.6+n.a*7:1.3-Math.min(.3,(n.a-.1)*2);txt(n.t,x,y-n.a*46,n.s*p|0,n.c,n.a>.55?1-(n.a-.55)/.25:1)}
 if(joy){og.globalAlpha=.5;og.strokeStyle='#fff0d6';og.lineWidth=3;og.beginPath();og.arc(joy.ox,joy.oy,52,0,TAU);og.stroke();og.fillStyle='#ffc75a';og.beginPath();og.arc(joy.ox+joy.x*40,joy.oy+joy.y*40,22,0,TAU);og.fill();og.globalAlpha=1}}
const E={lv:$('#lv span'),hp:$('#bars .bar i'),hpt:$('#bars .bar b'),xp:$('#bars .x i'),xpt:$('#bars .x b'),ir:$('#coin span'),goal:$('#goal'),bb:$('#boss i'),be:$('#belly i'),eat:$('#eat'),dash:$('#dash')};
function hud(){const s=st(),nx=need();E.hp.style.transform=`scaleX(${clamp(P.hp/P.max)})`;E.xp.style.transform=`scaleX(${clamp(S.xp/nx)})`;E.be.style.transform=`scaleX(${P.belly/100})`;if(boss)E.bb.style.transform=`scaleX(${clamp(boss.hp/boss.max)})`;
 const eatNow=boss&&boss.down,g=boss?(boss.down?'가까이 가서 꿀꺽 누르기':BOSS[boss.i].n+' 물리치기'):S.boss>2?'세상의 녹을 다 먹었다':S.lv<ZN[S.boss].lv?`쇠를 먹고 레벨 ${ZN[S.boss].lv} 되기`:`북쪽 울타리 안 ${BOSS[S.boss].n} 만나기`;
 const h=[S.lv,Math.ceil(P.hp),P.max,fmt(S.xp),nx,fmt(S.iron),g,P.belly>=100,eatNow].join();if(h!==lastHud){lastHud=h;E.lv.textContent=S.lv;E.hpt.textContent=`${fmt(Math.ceil(P.hp))} / ${fmt(P.max)}`;E.xpt.textContent=`쇠 ${fmt(S.xp)} / ${fmt(nx)}`;E.ir.textContent=fmt(S.iron);E.goal.textContent=g;E.eat.classList.toggle('full',P.belly>=100||!!eatNow);E.eat.textContent=eatNow?'꿀꺽!':P.belly>=100?'쇳물!':'꿀꺽'}
 E.eat.style.setProperty('--cd',(P.belly>=100?0:P.eatCd/s.eatCd*100)+'%');E.dash.style.setProperty('--cd',P.dashCd/s.dashCd*100+'%')}

/* ───────── 돌리기 ───────── */
let last=0,ft=0,fn=0,frozen=false;
function frame(t){requestAnimationFrame(frame);if(frozen)return;const raw=(t-last)/1000||.016;last=t;let dt=Math.min(.05,raw);
 if(!document.hidden&&raw<.5){ft+=raw;if(++fn>=70){const a=ft/fn;if(a>.029&&Q>0){Q--;resize()}ft=fn=0}}
 let g=dt;if(slow>0){slow-=dt;g*=.35}if(hitstop>0){hitstop-=dt;g=0}
 if(phase==='playing'&&!modal&&g>0){let r=g;while(r>1e-4){const h=Math.min(.02,r);if(phase==='playing'&&!modal)update(h);r-=h}}
 draw(modal?0.004:dt);music()}
resetWorld();resize();$('#start').textContent=S.lv>1?`이어하기 (레벨 ${S.lv})`:'시작하기';requestAnimationFrame(frame);

window.__omGame={getState:()=>({phase,result,players:{'player-1':{x:P.x,y:P.z}},lv:S.lv,boss:S.boss,hp:P.hp,iron:S.iron}),getStats:()=>({entities:mobs.length+orbs.length+shots.length,tick}),
 sendAction(a){a=a?.type||a;if(a==='win'){S.boss=3;win()}if(a==='lose'){P.inv=0;hurtP(1e12)}if(a==='restart'){phase='playing';result=null;resetWorld();closeSheet()}},
 runSelfTests(){const r={},s0=JSON.stringify(S);const m=mkMob('kettle',P.x+1,P.z,0,{age:1,sp:{zone:0}});hurtMob(m,5,{noCrit:1});r['적이 피해를 받는다']={pass:m.hp<m.max};die(m);r['잡으면 쇠가 나온다']={pass:orbs.length>0};const l=S.lv;gain(need()+1);r['쇠를 먹으면 레벨이 오른다']={pass:S.lv>l};r['체력이 숫자다']={pass:Number.isFinite(P.hp)};S=JSON.parse(s0);return r},
 dbg:{get S(){return S},set S(v){S=v;resetWorld()},get P(){return P},get mobs(){return mobs},get boss(){return boss},get teles(){return teles},get shots(){return shots},get modal(){return modal},get orbs(){return orbs},set bot(v){bot=v},set auto(v){auto=v},set frozen(v){frozen=v},update,draw,doEat,doDash,WEAP,UPS,upCost,ZN,CFG,
  closeSheet,get phase(){return phase},revive(){phase='playing';result=null;resetWorld();modal=false;$('#sheet').classList.add('hide')},pickPerk(){const a=PERKS.filter(p=>(S.perk[p[0]]||0)<4),p=pick(a);S.perk[p[0]]=(S.perk[p[0]]||0)+1;S.pend=0;modal=false;box$.dataset.k='';$('#sheet').classList.add('hide')},setQ(q){Q=q;resize()},info:()=>rn.info.render}};
}
