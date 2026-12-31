// 두 맵의 땅 그림과 물건 놓기
import {DEF} from './props.js?v=2';
export const HALF=48,TEX=104;
export function rng(s){return()=>(s=(s*16807)%2147483647)/2147483647}
const stream=x=>27+Math.sin(x*.1)*3;
export const LOOK=[
 {bg:'#eeb27c',fog:'#f3bd88',sky:'#ffd9b8',gnd:'#77628a',sun:'#ffb765',pet:['#ffb3c6','#ffd9a0','#ff9d5c']},
 {bg:'#c98aa6',fog:'#d79aac',sky:'#ffd0dc',gnd:'#5c558c',sun:'#ff9d78',pet:['#ffd24a','#ffb3c6','#ffe6b0']}];
// 땅 그림: g=색, m=표시(빨강 물, 초록 풀, 파랑 길)
export function paint(id,size,r){const mk=n=>{const c=document.createElement('canvas');c.width=c.height=n;return c.getContext('2d',{willReadFrequently:n<1000})},g=mk(size),m=mk(512);
 const both=f=>{for(const c of[g,m]){c.save();const k=c.canvas.width/TEX;c.scale(k,k);c.translate(TEX/2,TEX/2);f(c,c===m);c.restore()}},rr=(a,b)=>a+r()*(b-a);
 const spots=(cols,n,a,b,al)=>{g.save();const k=size/TEX;g.scale(k,k);g.globalAlpha=al;for(let i=0;i<n;i++){g.fillStyle=cols[i%cols.length];g.beginPath();g.arc(r()*TEX,r()*TEX,rr(a,b),0,7);g.fill()}g.restore()};
 if(id==0){both((c,k)=>{c.fillStyle=k?'#00ff00':'#8aa348';c.fillRect(-60,-60,120,120)});spots(['#668a3a','#a9b355','#789640','#c4ac5c'],2600,.3,1.9,.12);
  both((c,k)=>{ // 논
   for(const[x,z]of[[17,9],[30,9],[17,17],[30,17]]){c.fillStyle=k?'#000':'#6f5a34';c.fillRect(x,z-1,11.5,6.6);if(!k){c.fillStyle='#8f7a42';c.fillRect(x+.5,z-.5,10.5,5.6)}}
   for(let i=0;i<5;i++){c.fillStyle=k?'#000':i%2?'#7d5a36':'#8a6540';c.fillRect(-42,30.5+i*2.6,22,1.7)}
   const roads=(w,col)=>{c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(-60,1);c.bezierCurveTo(-30,3,-14,-2,0,0);c.bezierCurveTo(14,2,30,-3,60,0);c.moveTo(0,0);c.bezierCurveTo(-3,-14,4,-26,0,-60);c.moveTo(0,0);c.bezierCurveTo(2,12,-2,22,0,60);c.stroke()};
   if(k)roads(5.6,'#0000ff');else{roads(6.4,'#a09650');roads(5.6,'#bb9160');roads(4.7,'#cfa878')}
   for(const[w,a]of k?[[7,.35],[6.2,.35],[5.4,1]]:[[7.4,1]]){c.strokeStyle=k?`rgba(255,0,0,${a})`:'#b7a578';c.lineWidth=w;c.beginPath();for(let x=-60;x<=60;x+=2)c.lineTo(x,stream(x));c.stroke()}
   c.fillStyle=k?'#0000ff':'#9a6b40';c.fillRect(-2.6,22.4,5.2,9.2);if(!k)for(let i=0;i<13;i++){c.fillStyle=i%2?'#b07c4a':'#a47143';c.fillRect(-2.6,22.4+i*.708,5.2,.62)}
  })}
 else{both((c,k)=>{c.fillStyle=k?'#000':'#b9aba4';c.fillRect(-60,-60,120,120)});
  if(1){g.save();const k=size/TEX;g.scale(k,k);g.lineWidth=.045;g.strokeStyle='#9c8e8a';for(let i=0;i<=TEX;i+=1.3){g.beginPath();g.moveTo(i,0);g.lineTo(i,TEX);g.moveTo(0,i);g.lineTo(TEX,i);g.stroke()}g.restore()}spots(['#c9bcb0','#a1949a','#cbb4a4'],1500,.3,1.5,.09);
  both((c,k)=>{ // 공원
   c.fillStyle=k?'#00ff00':'#86a350';c.fillRect(5.5,-26.5,21,21);if(!k){c.strokeStyle='#e0cba4';c.lineWidth=2;c.beginPath();c.moveTo(5.5,-16);c.lineTo(26.5,-16);c.moveTo(16,-26.5);c.lineTo(16,-5.5);c.stroke();c.fillStyle='#e0cba4';c.beginPath();c.arc(16,-16,4.3,0,7);c.fill()}else{c.fillStyle='#000';c.fillRect(5.5,-17,21,2);c.fillRect(15,-26.5,2,21);c.beginPath();c.arc(16,-16,4.3,0,7);c.fill()}
   for(const a of k?[1.12,1.06,1]:[1.16]){c.fillStyle=k?`rgba(255,0,0,${a==1?1:.35})`:'#cbb68e';c.beginPath();c.ellipse(22,-9.6,3.7*a,2.7*a,0,0,7);c.fill()}
   for(const p of[-32,0,32]){c.fillStyle=k?'#0000ff':'#8a7f86';c.fillRect(p-4.4,-60,8.8,120);c.fillRect(-60,p-4.4,120,8.8)}
   if(!k){for(const p of[-32,0,32]){c.fillStyle='#565064';c.fillRect(p-4,-60,8,120);c.fillRect(-60,p-4,120,8)}
    c.fillStyle='#ffd062';for(const p of[-32,0,32])for(let i=-60;i<60;i+=3){let n=false;for(const q of[-32,0,32])if(Math.abs(i+.8-q)<7)n=true;if(!n){c.fillRect(p-.09,i,.18,1.7);c.fillRect(i,p-.09,1.7,.18)}}
    c.fillStyle='#f6eee4';for(const p of[-32,0,32])for(const q of[-32,0,32])for(let i=0;i<7;i++){const o=-3.6+i*1.1;for(const e of[-5.9,4.5]){c.fillRect(p+o,q+e,.62,1.5);c.fillRect(p+e,q+o,1.5,.62)}}}
  });spots(['#4a4458','#6a6276'],300,.2,1,.06)}
 // 잔 얼룩
 for(let i=0;i<26000;i++){g.globalAlpha=.11;g.fillStyle=r()<.5?'#3c2c22':'#fff0c8';const q=rr(1,4);g.fillRect(r()*size,r()*size,q,q)}g.globalAlpha=1;
 const D=m.getImageData(0,0,512,512).data;const at=(x,z)=>{const i=((Math.min(511,Math.max(0,Math.floor((z+TEX/2)/TEX*512)))*512)+Math.min(511,Math.max(0,Math.floor((x+TEX/2)/TEX*512))))*4;return D[i]>100?'w':D[i+1]>100?'g':D[i+2]>100?'r':'e'};
 return{color:g.canvas,mask:m.canvas,at}}
export function layout(id,at,r){const L=[],rr=(a,b)=>a+r()*(b-a);
 const free=(x,z,q)=>L.every(p=>Math.hypot(p.x-x,p.z-z)>q+DEF[p.t].r*.92+.12);
 const put=(t,x,z,ry=0,o={})=>{L.push({t,x,z,ry,...o})};
 const sc=(t,n,x0,x1,z0,z1,ok='ge',gap=.1)=>{for(let i=0,k=0;i<n&&k<n*40;k++){const x=rr(x0,x1),z=rr(z0,z1);if(!ok.includes(at(x,z))||Math.hypot(x,z)<2.2||!free(x,z,DEF[t].r+gap))continue;put(t,x,z,['vend','post','bench','bike'].includes(t)?rr(-.55,.55):r()*6.28);i++}};
 const group=(t,cx,cz,n,q,ok='gre')=>{for(let i=0,k=0;i<n&&k<200;k++){const x=cx+rr(-q,q),z=cz+rr(-q,q);if(!ok.includes(at(x,z))||!free(x,z,DEF[t].r))continue;put(t,x,z,r()*6.28);i++}};
 if(id==0){
  put('hall',-18,-37,0);put('hall',21,-37,-.1);
  for(const[x,z,a,t]of[[-13,-11,.12,0],[-29,-11,-.05,1],[-42,-22,.3,0],[13,-12,-.12,0],[29,-13,.05,0],[42,-24,-.35,1],[-12,-24,.1,1],[-28,13,.05,0],[-41,12,.1,1],[8,-41,0,1],[-41,-38,.2,0],[41,-40,-.2,0]])put(t?'hanok2':'hanok',x,z,a);
  put('pav',-13,14,.2);put('pav',34,-28,0);put('barn',14,38,.1);put('barn',38,35,-.3);put('barn',-30,-25,.2);
  put('bus',12,1.4,3.1,{drive:[0,-1,2.2]});put('bus',-26,1.8,0,{drive:[0,1,2.2]});put('stop',-7,-4.6,0);put('stop',22,-4.6,0);put('stop',-34,6.3,0);
  put('tractor',12,24-1.5,.3);put('tractor',-17,38,1);put('tractor',44,6,2);put('tractor',8,-27,1.4);
  for(const[x,z,n]of[[-18.5,-6,6],[-33,-6,5],[8.5,-6.3,5],[25,-7.6,5],[-33.5,17.5,5],[-17,-19.4,4],[-24,-29,6],[16,-29,6],[36,-17.5,4]])for(let i=0;i<n;i++)if(free(x+i*2.06,z,.6))put('wall',x+i*2.06,z,0);
  for(const[x,z]of[[-8,-8.5],[-23,-9],[18.6,-9],[34.6,-10],[-34,15],[-24,-36],[14,-36],[3,-33]])for(let i=0;i<5;i++)for(let j=0;j<2;j++)if(free(x+i*1.05-2,z+j*1.05,.5))put('jar',x+i*1.05-2,z+j*1.05,0);
  put('well',-20,-15.5);put('well',20.8,-18);put('well',-20,8.5);
  for(let i=-3;i<=3;i++)if(i)for(const e of[-1,1])if(free(i*12+e*2,e*4.4,.6))put('lamp',i*12+e*2,e*4.4,e>0?0:3.14);for(const z of[-12,-22,-34,10,20,38])put('lamp',z%4?3.8:-3.8,z,z%4?3.14:0);
  for(const[x,z]of[[17,9],[30,9],[17,17],[30,17]]){for(let i=0;i<8;i++)for(let j=0;j<3;j++)put('rice',x+1.1+i*1.32,z+.3+j*1.7,r()*6);put('crow',x+5.7,z+5.9,rr(-.5,.5))}
  for(let i=0;i<5;i++)for(let j=0;j<14;j++)if(free(-41+j*1.5,31.3+i*2.6,.4))put('cabbage',-41+j*1.5,31.3+i*2.6,r()*6);put('crow',-42.6,36,.4);put('crow',-18.4,34,-.4);
  for(let i=0;i<6;i++)put('persim',rr(-3,3)+(i%2?3.2:-3.2),rr(-2,2),0);for(const[x,z]of[[4,2.4],[-4.4,2.7],[5.6,-2],[-5,-1.9],[2.6,4.6]])group('persim',x,z,4,1.3);
  sc('tree',30,-46,46,-46,46,'g',.5);sc('pine',14,-46,46,-46,46,'g',.5);
  for(const p of L.filter(p=>p.t=='tree').slice(0,16))group('persim',p.x,p.z,3,2);
  sc('hay',12,-46,46,6,46,'g');sc('pumpkin',22,-46,46,-44,46,'g');sc('basket',14,-46,46,-40,44,'g');sc('bench',11,-44,44,-40,44,'g');sc('bike',10,-44,44,-42,42,'gr');sc('rock',34,-46,46,-46,46,'gr')}
 else{
  // 건물
  const S=['shop1','shop2','shop3','shop4'];let s=0;const sh=(x,z,a)=>put(S[s++%4],x,z,a);
  for(const x of[-23,-16,-9]){sh(x,-9.4,0);if(x!=-16)sh(x,-23,0)}for(const x of[-23,-9]){sh(x,22.6,0);sh(x,9.6,0)}for(const x of[9,23]){sh(x,22.6,0)}
  put('tower',16,10.2,0);put('tower2',-16,16,0);put('tower',-16,-41,0);put('tower2',16,-42,0);put('tower',42,-16,0);put('tower2',-42,16,0);put('tower',42,18,0);put('tower2',42,-42,0);put('tower',-42,-42,0);
  sh(-42,-20,0);sh(-42,-11,0);sh(-24,-41,0);sh(24,-41,0);sh(42,-8,0);sh(-9,42,0);sh(9,42,0);sh(-22,42,0);
  put('fount',16,-16);
  // 달리는 차: [축, 방향, 속도]
  const D=[['car',0,0,1],['taxi',0,1,-1],['car2',0,0,-1],['taxi',1,0,1],['car',1,1,-1],['car2',1,-1,1],['car',0,-1,1],['taxi',1,1,1]];
  D.forEach(([t,ax,ln,d],i)=>{const o=ln*32+(ax?-d:d)*2,p=-40+i*11;put(t,ax?o:p,ax?p:o,ax?(d>0?-Math.PI/2:Math.PI/2):(d>0?0:Math.PI),{drive:[ax,d,rr(4,6)]})});
  put('cbus',-20,-30,0,{drive:[0,1,3.4]});put('cbus',34-4,14,Math.PI/2,{drive:[1,-1,3.4]});put('truck',-34+4,-20,Math.PI/2);put('truck',20,34.2,Math.PI);put('truck',24,14.5,.0);
  // 세운 차
  for(const[x,z,a]of[[5.9,9,1.57],[5.9,24,1.57],[-5.9,-15,1.57],[-5.9,20,1.57],[37.7,8,1.57],[-37.7,8,1.57],[-16,-5.9,0],[22,5.9,0],[-12,37.8,0],[12,-37.8,0]])if(free(x,z,1.2))put(['car','car2','taxi'][Math.floor(r()*3)],x,z,a);
  for(const p of[-32,0,32])for(const q of[-32,0,32])for(const[e,f]of[[1,1],[-1,-1]])put('light',p+e*4.9,q+f*4.9,e>0?Math.PI:0);
  for(const p of[-32,0,32])for(let i=-42;i<=42;i+=12)for(const e of[-1,1]){const a=p+e*4.8,b=i+e*3;if([-32,0,32].some(q=>Math.abs(b-q)<6))continue;if(free(a,b,.35))put('slamp',a,b,e>0?Math.PI:0);if(free(b,a,.35))put('slamp',b,a,e>0?Math.PI/2:-Math.PI/2)}
  put('stop',-13,5.6,0);put('stop',10,-5.6,0);put('stop',-20,-37.4,0);put('stop',20,27,0);
  for(const[x,z]of[[-19,13],[-12,-15],[10,14.5],[-10,28-1],[12,27-1],[-39,29-1]])if(free(x,z,1.4))put('stall',x,z,0);
  sc('ctree',14,6,26,-26,-6,'g',.3);for(const p of[-32,0,32])for(let i=-45;i<=45;i+=9){for(const[x,z]of[[p+5.5,i],[i,p-5.5]])if(at(x,z)=='e'&&free(x,z,.7))put('ctree',x,z,r()*6)}
  for(let i=0;i<8;i++)put('can',rr(1.6,3.8)*(i%2?1:-1),rr(1.6,3.8)*(i%4<2?1:-1),0);for(const[x,z]of[[5,5],[-5,5],[5,-5],[-5,-5]]){group('can',x,z,4,1.6);group('parcel',x*1.2,z*1.2,3,2);group('pot',x*1.3,z*1.3,3,2)}
  sc('pot',34,-46,46,-46,46,'e');sc('parcel',30,-46,46,-46,46,'e');sc('can',40,-46,46,-46,46,'eg');sc('ball',18,-46,46,-46,46,'eg');
  sc('cone',34,-44,44,-44,44,'er');sc('hyd',18,-46,46,-46,46,'e');sc('bin',26,-46,46,-46,46,'eg');sc('kick',18,-46,46,-46,46,'e');sc('post',12,-46,46,-46,46,'e');sc('bench',14,-46,46,-46,46,'eg');sc('bike',12,-46,46,-46,46,'e');sc('vend',12,-46,46,-46,46,'e')}
 for(const[x,z]of[[-14,0],[14,0],[0,-15],[0,15]])for(const t of id?['can','can','parcel','pot']:['persim','persim','cabbage','persim'])group(t,x,z,2,3.4);
 return L}
export const QUEST=[[[['persim',18],['cabbage',20],['jar',12],['pumpkin',7],['rice',20]],[['crow',3],['bike',4],['bench',4],['wall',10],['hay',5]],[['tree',8],['bus',1],['hanok',2],['pav',1],['barn',2]]],
 [[['can',16],['pot',14],['parcel',14],['cone',10],['bin',8]],[['kick',6],['post',4],['vend',4],['slamp',8],['bench',5]],[['taxi',2],['cbus',1],['ctree',9],['fount',1],['stall',3]]]];
