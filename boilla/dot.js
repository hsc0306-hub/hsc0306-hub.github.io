'use strict';
/* 도트 캐릭터: 24x32칸에 직접 찍는다. 앞(0)·뒤(1)·옆(2, 오른쪽 보기), 걸음 4장(0,2 선 자세 / 1,3 발 내딛기) */
const DW=24,DH=35,CW=26,CH=37,DN=['상투','사과머리','뽀글이','댕기','새싹','삐죽이','바가지','양갈래'],DHC=[['#2b2038','#54406b'],['#4a2a22','#7d4b38'],['#6b3622','#a35c37'],['#2b2038','#54406b'],['#3f9d58','#7fd486'],['#8a431d','#c87433'],['#2f2745','#5a4d7e'],['#4a2a22','#7d4b38']];
function dotGrid(h,role,dir,fr,only){const g=new Array(DW*DH).fill(null),[hc,hl]=DHC[h],sk='#ffd9b0',ss='#eeb088';
 const p=(x,y,c)=>{x|=0;y=(y|0)+3;if(x>=0&&y>=0&&x<DW&&y<DH)g[y*DW+x]=c},R=(x,y,w,q,c)=>{for(let j=0;j<q;j++)for(let i=0;i<w;i++)p(x+i,y+j,c)};
 const rows=(y,a,c)=>a.forEach((r,j)=>{if(r)R(r[0],y+j,r[1],1,c)});
 const step=fr==1||fr==3,b=step?-1:0; // 발을 내디딜 때 몸이 한 칸 올라간다
 const cl=role=='S'?['#d8431c','#a82d10','#5b2238']:role=='D'?['#19b08f','#0f8069','#33446b']:['#9a8ad6','#7565b0','#4a4478'];
 if(!only){
  // 다리
  const L=(x,y)=>{R(x,y,3,2,cl[2]);R(x,y+2,3,1,'#2a1c3a')};
  if(dir==2){if(fr==1){L(8,27);L(13,27)}else if(fr==3){L(9,27);L(12,26)}else{L(10,27);L(11,27)}}
  else{L(8,fr==1?26:27);L(13,fr==3?26:27)}
  // 몸
  const y=20+b;if(dir==2){R(8,y,8,7,cl[0]);R(8,y,2,7,cl[1]);R(8,y+6,8,1,cl[1])}else{R(7,y,10,7,cl[0]);R(15,y,2,7,cl[1]);R(7,y+6,10,1,cl[1]);}
  // 팔
  if(dir==2){const a=fr==1?1:fr==3?-2:0;R(10+a,y+1,3,4,cl[1]);R(10+a,y+5,3,1,sk)}else{const a=fr==1?1:0,c=fr==3?1:0;R(5,y+1+a,2,4,cl[0]);R(5,y+5+a,2,1,sk);R(17,y+1+c,2,4,cl[1]);R(17,y+5+c,2,1,ss)}
  // 옷깃과 고름
  if(dir==0){R(10,y,4,1,'#fff3d6');p(11,y+1,'#fff3d6');p(12,y+1,'#fff3d6');R(12,y+2,1,3,'#ffd23f');p(13,y+3,'#ffd23f')}else if(dir==2){R(13,y,3,1,'#fff3d6');p(14,y+1,'#ffd23f');p(14,y+2,'#ffd23f')}
 }
 const H=b; // 머리
 if(!only){rows(6+H,[[8,8],[6,12],[5,14],[4,16],[4,16],[4,16],[4,16],[4,16],[4,16],[4,16],[5,14],[5,14],[6,12],[8,8]],sk);
  if(dir==2)R(4,12+H,2,6,ss);else R(18,10+H,2,6,ss);R(7,18+H,10,1,ss);
  const e='#2a1c3a',w='#ffffff';
  if(dir==0){if(role=='S'){R(8,13+H,2,3,e);R(14,13+H,2,3,e);p(7,12+H,e);p(8,12+H,e);p(15,12+H,e);p(16,12+H,e);R(10,17+H,4,1,e);p(11,16+H,w)}
   else{R(8,12+H,2,4,e);R(14,12+H,2,4,e);p(8,12+H,w);p(14,12+H,w);R(6,16+H,2,1,'#ff9d80');R(16,16+H,2,1,'#ff9d80');R(11,17+H,2,1,'#c2513c')}}
  else if(dir==2){R(15,role=='S'?13+H:12+H,2,role=='S'?3:4,e);if(role=='S'){p(14,12+H,e);p(15,12+H,e);R(16,17+H,3,1,e)}else{p(15,12+H,w);R(13,16+H,2,1,'#ff9d80');p(18,17+H,'#c2513c')}p(9,14+H,ss);p(9,15+H,ss);p(8,14+H,ss)}}
 // 머리카락
 const cap=(d)=>{ // 앞머리 아래 끝을 d칸 내림
  rows(4+H,[[8,8],[6,12],[5,14],[4,16],[3,18]],hc);R(3,9+H,18,2+d,hc);
  if(dir==1){R(3,9+H,18,8,hc);R(4,17+H,16,1,hc);R(6,18+H,12,1,hc)}
  else if(dir==2){R(3,9+H,8,8,hc);R(4,17+H,5,1,hc)}
  else{R(3,11+H,2,4,hc);R(19,11+H,2,4,hc)}
  R(8,5+H,5,1,hl);R(6,6+H,4,1,hl);p(5,7+H,hl)};
 if(h==0){cap(0);R(10,0+H,4,1,hc);R(9,1+H,6,2,hc);R(10,3+H,4,1,'#f2562b');p(10,1+H,hl);p(11,1+H,hl)}
 if(h==1){cap(0);if(dir==0){p(9,11+H,hc);p(14,11+H,hc)}R(11,2+H,2,2,'#ff8fb0');p(10,3+H,'#ff8fb0');p(13,3+H,'#ff8fb0');R(8,0+H,2,2,hc);R(11,-1+H,2,3,hc);R(14,0+H,2,2,hc);p(8,0+H,hl)}
 if(h==2){const B=(x,y)=>{rows(y+H,[[x+1,3],[x,5],[x,5],[x,5],[x+1,3]],hc);p(x+1,y+1+H,hl);p(x+2,y+1+H,hl)};cap(0);for(const[x,y]of dir==1?[[2,6],[17,6],[2,11],[17,11],[5,2],[14,2],[10,1],[8,8],[12,12],[6,13]]:dir==2?[[2,6],[2,11],[4,14],[5,2],[10,1],[14,3],[7,7]]:[[1,6],[18,6],[1,11],[18,11],[5,2],[14,2],[10,1]])B(x,y)}
 if(h==3){cap(0);if(dir==0){R(18,16+H,3,5,hc);R(18,21+H,3,1,'#f2562b');R(17,22+H,2,2,'#f2562b');R(20,22+H,2,2,'#f2562b')}else{const x=dir==1?10:3,w=dir==1?4:3;R(x,18+H,w,6,hc);p(x+1,19+H,hl);p(x+1,21+H,hl);R(x,24+H,w,1,'#f2562b');R(x-1,25+H,2,2,'#f2562b');R(x+w-1,25+H,2,2,'#f2562b')}}
 if(h==4){R(11,2+H,2,5,'#2f7d45');R(6,0+H,5,2,hc);R(7,2+H,4,1,hc);R(13,0+H,5,2,hc);R(13,2+H,4,1,hc);R(7,0+H,2,1,hl);R(14,0+H,2,1,hl);if(!only&&dir!=1){R(7,7+H,4,1,'#ffeccf')}}
 if(h==5){cap(0);for(const[x,y]of dir==2?[[1,5],[2,10],[5,1],[10,0],[15,2]]:[[2,5],[19,5],[5,1],[11,-1],[16,1],[1,10],[20,10]]){R(x,y+2+H,3,3,hc);R(x+1,y+H,1,2,hc)}if(dir==0){p(7,11+H,hc);p(11,11+H,hc);p(12,11+H,hc);p(16,11+H,hc)}p(12,1+H,hl);p(6,3+H,hl)}
 if(h==6){cap(1);if(dir==0){R(3,12+H,2,4,hc);R(19,12+H,2,4,hc)}R(6,8+H,12,1,hl)}
 if(h==7){cap(0);const T=(x,m)=>{R(x,10+H,3,2,'#ffd23f');R(x-(m?1:0),12+H,4,6,hc);R(x,18+H,2,2,hc);p(x+(m?0:1),13+H,hl);p(x+(m?0:1),14+H,hl)};if(dir==2)T(4,0);else{T(1,1);T(20,0)}}
 // 술래 머리띠
 if(role=='S'&&!only){R(3,9+H,18,2,'#f2562b');R(3,9+H,18,1,'#ff8357');if(dir==1){R(10,11+H,2,4,'#f2562b');R(13,11+H,2,5,'#c23a12')}if(dir==2){R(1,10+H,2,2,'#f2562b');R(0,12+H,2,3,'#c23a12')}}
 // 테두리
 const o=g.slice(),oc=only?'#ffffff':'#2a1c3a';for(let y=0;y<DH;y++)for(let x=0;x<DW;x++)if(!g[y*DW+x]){const n=(i,j)=>i>=0&&j>=0&&i<DW&&j<DH&&g[j*DW+i];if(n(x-1,y)||n(x+1,y)||n(x,y-1)||n(x,y+1))o[y*DW+x]=oc}
 return o}
const DC={};
function dot(h,role,dir,fr,only,lt){const k=[h,role,dir,fr,only?1:0,lt?1:0].join();if(DC[k])return DC[k];const c=document.createElement('canvas');c.width=CW;c.height=CH;const g=c.getContext('2d'),a=dotGrid(h,role,dir,fr,only);if(lt&&!only){g.fillStyle='#fff3d6';for(let i=0;i<a.length;i++)if(a[i]){const x=i%DW+1,y=(i/DW|0)+1;g.fillRect(x-1,y,3,1);g.fillRect(x,y-1,1,3)}}for(let i=0;i<a.length;i++)if(a[i]){g.fillStyle=a[i];g.fillRect(i%DW+1,(i/DW|0)+1,1,1)}return DC[k]=c}
const DU={};
/* 그림표가 필요한 곳(목록, 첫 화면)에 쓰는 도트 그림 */
function face(h,role,only){h=clamp(h|0,0,7);const k=[h,role,only?1:0].join();return `<img class="px" alt="" draggable="false" src="${DU[k]=DU[k]||dot(h,role||'',0,0,only,1).toDataURL()}">`}
