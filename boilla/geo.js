'use strict';
/* 지도 조각(OpenMapTiles)과 땅 높이 조각을 읽어 골목 짓기용 자료로 바꾼다 */
function mvt(buf){const b=new Uint8Array(buf),dv=new DataView(b.buffer,b.byteOffset,b.byteLength),td=new TextDecoder();
 const R=(s,e,f)=>{let p=s;const vi=()=>{let r=0,m=1,c;do{c=b[p++];r+=(c&127)*m;m*=128}while(c&128);return r};while(p<e){const t=vi(),n=Math.floor(t/8),w=t&7;if(w==0)f(n,vi());else if(w==2){const l=vi(),a=p;p+=l;f(n,null,a,p)}else if(w==5){f(n,dv.getFloat32(p,true));p+=4}else if(w==1){f(n,dv.getFloat64(p,true));p+=8}else throw Error('mvt')}};
 const pk=(s,e)=>{const o=[];let p=s;while(p<e){let r=0,m=1,c;do{c=b[p++];r+=(c&127)*m;m*=128}while(c&128);o.push(r)}return o},zz=v=>v%2?-(v+1)/2:v/2;
 const L={};R(0,b.length,(n,v,s,e)=>{if(n!=3)return;const l={k:[],v:[],f:[],x:4096},raw=[];let nm='';
  R(s,e,(n,v,s,e)=>{if(n==1)nm=td.decode(b.subarray(s,e));else if(n==2)raw.push([s,e]);else if(n==3)l.k.push(td.decode(b.subarray(s,e)));else if(n==4){let x;R(s,e,(n,v,s,e)=>{x=n==1?td.decode(b.subarray(s,e)):n==6?zz(v):v});l.v.push(x)}else if(n==5)l.x=v});
  for(const[s,e]of raw){let T=0,tg=[],g=[];R(s,e,(n,v,s,e)=>{if(n==2)tg=pk(s,e);else if(n==3)T=v;else if(n==4)g=pk(s,e)});const p={},rs=[];for(let i=0;i<tg.length;i+=2)p[l.k[tg[i]]]=l.v[tg[i+1]];let x=0,y=0,i=0,c=null;while(i<g.length){const h=g[i++],id=h&7,k=h>>3;for(let j=0;j<k;j++){if(id==7){if(c)c.push(c[0]);continue}x+=zz(g[i++]);y+=zz(g[i++]);if(id==1){c=[];rs.push(c)}c.push([x/l.x,y/l.x])}}l.f.push({T,p,g:rs})}
  L[nm]=l.f});return L}
/* 돌려주는 것: 가운데에서 동쪽 x, 북쪽 y (미터). b 건물 [높이,점들], r 길 [종류,점들], n 길 이름 [이름,점들], w 물, g 풀밭, h 높이표 */
async function loadPlace(lng,lat,R,quick){const Z=14,n=2**Z,a=lat*Math.PI/180,mx=111413*Math.cos(a)-93.5*Math.cos(3*a),my=111132-560*Math.cos(2*a);
 const X=l=>(l+180)/360*n,Y=t=>{const s=Math.sin(t*Math.PI/180);return(.5-Math.log((1+s)/(1-s))/(4*Math.PI))*n},iY=y=>Math.atan(Math.sinh(Math.PI*(1-2*y/n)))*180/Math.PI;
 const get=async u=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);try{const r=await fetch(u,{signal:c.signal});if(!r.ok)throw Error(r.status);return r}finally{clearTimeout(t)}};
 const U=(await(await get('https://tiles.openfreemap.org/planet')).json()).tiles[0],o={b:[],r:[],n:[],w:[],g:[],h:null,pl:''},seen=new Set();let pd=2500;
 for(let tx=Math.floor(X(lng-R/mx));tx<=Math.floor(X(lng+R/mx));tx++)for(let ty=Math.floor(Y(lat+R/my));ty<=Math.floor(Y(lat-R/my));ty++){const L=mvt(await(await get(U.replace('{z}',Z).replace('{x}',tx).replace('{y}',ty))).arrayBuffer());
  const P=q=>[((tx+q[0])/n*360-180-lng)*mx,(iY(ty+q[1])-lat)*my],near=r=>{let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const q of r){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1])}return x0<R&&x1>-R&&y0<R&&y1>-R};
  const each=(l,f)=>{for(const q of L[l]||[])for(const g of q.g){const r=g.map(P);if(near(r))f(q,r)}};
  each('building',(f,r)=>{let A=0;for(let i=0;i<r.length-1;i++)A+=r[i][0]*r[i+1][1]-r[i+1][0]*r[i][1];if(A>-16)return;const k=r[0].map(v=>v.toFixed(0)).join()+r.length;if(seen.has(k))return;seen.add(k);o.b.push([f.p.render_height||0,r.slice(0,-1).reverse()])});
  each('transportation',(f,r)=>{if(f.T==2&&f.p.brunnel!='tunnel'&&!/rail|transit|ferry|aerial/.test(f.p.class))o.r.push([f.p.class,r])});
  each('transportation_name',(f,r)=>{const m=f.p['name:ko']||f.p.name;if(m)o.n.push([m,r])});
  for(const f of L.place||[])if(/suburb|quarter|neighbourhood|village|town|hamlet/.test(f.p.class)&&f.g[0]){const q=P(f.g[0][0]),d=Math.hypot(...q)*(/town/.test(f.p.class)?2:1),m=f.p['name:ko']||f.p.name;if(m&&d<pd){pd=d;o.pl=String(m)}}
  each('water',(f,r)=>{if(f.T==3)o.w.push(r)});for(const l of['park','landcover'])each(l,(f,r)=>{if(f.T==3)o.g.push(r)})}
 o.b=o.b.filter(b=>b[1].length>2);
 if(quick)return o;
 try{const HN=Math.ceil(R/5)+1,C={},h=new Float32Array(HN*HN);for(let j=0;j<HN;j++)for(let i=0;i<HN;i++){const gx=X(lng+(i*10-R)/mx),gy=Y(lat+(j*10-R)/my),k=Math.floor(gx)+'/'+Math.floor(gy);if(!C[k]){const im=await createImageBitmap(await(await get('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/14/'+k+'.png')).blob()),c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.drawImage(im,0,0);C[k]=g.getImageData(0,0,256,256).data}const D=C[k],u=Math.min(254,(gx%1)*256),v=Math.min(254,(gy%1)*256),p=u|0,q=v|0,e=(x,y)=>{const t=(y*256+x)*4;return D[t]*256+D[t+1]+D[t+2]/256-32768},s=u-p,t=v-q;h[j*HN+i]=(e(p,q)*(1-s)+e(p+1,q)*s)*(1-t)+(e(p,q+1)*(1-s)+e(p+1,q+1)*s)*t}o.h={n:HN,s:10,d:h}}catch(e){}
 return o}
/* 놀이터 안에 든 길 길이 (미터) */
const roadLen=(o,R)=>{let s=0;for(const[,p]of o.r)for(let i=1;i<p.length;i++){const n=Math.ceil(Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])/5)||1;for(let k=0;k<n;k++){const t=(k+.5)/n;if(Math.hypot(p[i-1][0]+(p[i][0]-p[i-1][0])*t,p[i-1][1]+(p[i][1]-p[i-1][1])*t)<R)s+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])/n}}return s};
/* 내 자리에 길이 거의 없으면 (산, 논, 강가) 가까운 골목으로 가운데를 옮긴다 */
async function loadNear(lng,lat,R){const L=await loadPlace(lng,lat,R,1);let b=[roadLen(L,R),lng,lat,0];if(b[0]<700){const c=Math.cos(lat*Math.PI/180);for(const d of[300,700]){for(let i=0;i<8;i++){const a=i*Math.PI/4,x=lng+Math.sin(a)*d/(111320*c),y=lat+Math.cos(a)*d/111132;try{const s=roadLen(await loadPlace(x,y,R,1),R);if(s>b[0]*1.3)b=[s,x,y,d]}catch(e){}}if(b[0]>=700)break}}if(b[0]<250)throw Error('noroad');const o=await loadPlace(b[1],b[2],R);o.moved=b[3];return o}
/* 지도를 못 받을 때, 그리고 시험할 때 쓰는 언덕 골목 */
function madePlace(R){const r=[],n=[],q=(k,nm,p)=>{r.push([k,p]);n.push([nm,p])},S=(f,a,b,k=16)=>Array.from({length:k+1},(_,i)=>f(a+(b-a)*i/k));
 q('secondary','큰길',S(t=>[t,92+Math.sin(t/90)*8],-R,R));q('minor','언덕길',S(t=>[Math.sin(t/38)*13+t*.12,t],94,-R,22));
 q('minor','우물길',S(t=>[t,24+Math.sin(t/40)*9],-R,R));q('minor','감나무길',S(t=>[t,-48+Math.sin(t/30+1)*10],-R,R));q('minor','돌담길',S(t=>[-72+Math.sin(t/30)*7,t],96,-R));q('minor','빨래터길',S(t=>[78+Math.sin(t/26+2)*8,t],92,-R));
 q('path','고양이 골목',S(t=>[t,62+Math.sin(t/16)*4],-72,76));q('path','달빛 골목',S(t=>[t,-12+Math.sin(t/20)*5],-74,80));q('path','쪽문 골목',S(t=>[36+Math.sin(t/14)*4,t],62,-44,10));q('path','장독대 골목',S(t=>[-36+Math.sin(t/14)*4,t],62,-46,10));q('path','바람 골목',S(t=>[t,-88+Math.sin(t/20)*6],-74,86));
 const HN=Math.ceil(R/5)+1,d=new Float32Array(HN*HN);for(let j=0;j<HN;j++)for(let i=0;i<HN;i++){const x=i*10-R,y=j*10-R;d[j*HN+i]=30-17*Math.min(1,Math.max(0,(y+70)/170))+4*Math.sin(x/55)+2*Math.cos((x-y)/40)}
 return{b:[],r,n,w:[],g:[],h:{n:HN,s:10,d},made:1}}
