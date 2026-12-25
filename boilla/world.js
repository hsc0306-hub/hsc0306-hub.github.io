'use strict';
/* 지도, 동네, 그림 */
const $=i=>document.getElementById(i),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,hyp=Math.hypot,rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
/* w: 맑음 clear, 안개 fog, 눈 snow, 번개 bolt */
const WX={clear:'맑은 밤',fog:'안개: 멀리 안 보여요',snow:'눈: 발자국이 남아요',bolt:'번개: 번쩍할 때 다 보여요'};
const STAGES=[
 {n:'도깨비골',s:'한옥 마을과 개울',v:1,c:[131.5,38.6],w:'clear'},
 {n:'경복궁',s:'서울',c:[126.9770,37.5790],w:'clear'},
 {n:'북촌 한옥마을',s:'서울',c:[126.9848,37.5822],w:'snow'},
 {n:'명동 골목',s:'서울',c:[126.9850,37.5633],w:'bolt'},
 {n:'전주 한옥마을',s:'전북 전주',c:[127.1525,35.8147],w:'fog'},
 {n:'감천문화마을',s:'부산',c:[129.0106,35.0972],w:'clear'},
 {n:'해운대',s:'부산',c:[129.1603,35.1602],w:'bolt'},
 {n:'시부야',s:'도쿄',c:[139.6995,35.6600],w:'bolt'},
 {n:'베네치아',s:'이탈리아',c:[12.3365,45.4352],w:'fog'},
 {n:'에펠탑',s:'파리',c:[2.2965,48.8575],w:'clear'},
 {n:'타임스스퀘어',s:'뉴욕',c:[-73.9855,40.7580],w:'snow'}];
let C=[131.5,38.6],mLat=110574,mLng=87000;
function setC(c){C=c;const a=c[1]*Math.PI/180;mLat=111132-560*Math.cos(2*a);mLng=111413*Math.cos(a)-93.5*Math.cos(3*a)}setC(C);
const LL=(x,y)=>[C[0]+x/mLng,C[1]+y/mLat],XY=(lng,lat)=>[(lng-C[0])*mLng,(lat-C[1])*mLat];
/* ---- 도깨비골: 직접 만든 마을 ---- */
const VIL=(()=>{setC([131.5,38.6]);let sd=7;const r=()=>(sd=(sd*16807)%2147483647)/2147483647,F=[];
 const poly=(k,pts,p)=>F.push({type:'Feature',properties:Object.assign({k},p),geometry:{type:'Polygon',coordinates:[pts.concat([pts[0]]).map(a=>LL(a[0],a[1]))]}});
 const line=(k,pts,p)=>F.push({type:'Feature',properties:Object.assign({k},p),geometry:{type:'LineString',coordinates:pts.map(a=>LL(a[0],a[1]))}});
 const river=x=>-52+Math.sin(x/70)*24+x*.12,W=11;
 const up=[],dn=[];for(let x=-420;x<=420;x+=14){up.push([x,river(x)+W]);dn.push([x,river(x)-W])}poly('water',up.concat(dn.reverse()));
 const ys=[-150,-104,-4,38,78,118,158],xs=[-168,-118,-70,-22,26,76,124,172];
 for(const y of ys)line('road',[-420,-200,-90,0,90,200,420].map(x=>[x,y+Math.sin(x/60+y)*5]),{});
 for(const x of xs)line('road',[-420,-160,-90,-40,20,80,160,420].map(y=>[x+Math.sin(y/50+x)*5,y]),{b:1});
 const box=(x,y,w,h,a,hh,c)=>{const q=[[-w,-h],[w,-h],[w,h],[-w,h]].map(([u,v])=>[x+u*Math.cos(a)-v*Math.sin(a),y+u*Math.sin(a)+v*Math.cos(a)]);poly('bld',q,{render_height:hh,render_min_height:0,c})};
 for(let gx=-9;gx<9;gx++)for(let gy=-8;gy<9;gy++){const x=gx*48+3+r()*4,y=gy*41+16+r()*4;if(Math.abs(y-river(x))<27||hyp(x,y)<24)continue;const t=r(),a=(r()-.5)*.22;
  if(t<.42){box(x,y+9,14,4.5,a,5+r()*2,0);box(x-10,y-4,4.5,9,a,5,0)}else if(t<.7){box(x-8,y+5,6.5,7,a,5+r()*3,0);box(x+9,y-5,6.5,6,a,5+r()*3,0)}
  else if(t<.84){box(x,y,11,8,a,9+r()*5,1)}else for(let i=0;i<7;i++){const u=x+(r()-.5)*34,v=y+(r()-.5)*28;const n=6,rr=2.4+r()*1.6;poly('tree',Array.from({length:n},(_,j)=>[u+Math.cos(j/n*6.28)*rr,v+Math.sin(j/n*6.28)*rr]),{h:6+r()*6})}
 }
 poly('green',Array.from({length:24},(_,i)=>[Math.cos(i/24*6.28)*22,Math.sin(i/24*6.28)*22]));
 return{type:'FeatureCollection',features:F}})();
/* ---- 낮과 달밤 ---- */
let day=false;
const PAL={n:{bg:'#262a5c',green:'#3b6a63',lcG:'#24504f',lcS:'#5c5570',lcE:'#2b4a5a',pk:'#24564f',wt:'#0d2d63',wl:'#6f9be0',rc:'#1b1d47',r1:'#7a6cab',r2:'#675d95',rv:'#6a5f8e',out:'#0b0824',oo:.66,zg:'#ffd86d',zl:'#fff2c2',b0:'#40466f',b1:'#7b4b63',h:['#444a78','#3c4478','#7b4b63'],tree:'#2f8a76',tx:'#d9d3ff',px:'#ffe7a3',th:'#1b1d47',sh:.3,li:'#cfd4ff',li2:.42},
 d:{bg:'#d9e5b2',green:'#a5cf7d',lcG:'#a9d183',lcS:'#f0dca6',lcE:'#c6dc9c',pk:'#a2d07c',wt:'#56b8d8',wl:'#e4f8ff',rc:'#c4a979',r1:'#fff0c9',r2:'#f8ead0',rv:'#f6e6c4',out:'#35566b',oo:.5,zg:'#ff8a4d',zl:'#ffffff',b0:'#5d7089',b1:'#d9795a',h:['#d98a63','#b9708a','#7391b5'],tree:'#5fa653',tx:'#5b4a35',px:'#8a3d1c',th:'#fff8e6',sh:.24,li:'#fff3d8',li2:.3}};
/* ---- 지도 모양 ---- */
const EMPTY={type:'FeatureCollection',features:[]};
let map,mapVil=null,mapDay=false,mapOk=true;
function styleFor(vil){const Z=PAL[day?'d':'n'],src=vil?'v':'w',ls=[];
 const L=(id,type,sl,kf,paint,layout,extra)=>{const l=Object.assign({id,type,source:src,paint,layout:layout||{}},extra);const f=[];if(sl=='transportation'&&!vil)f.push(['!=',['get','class'],'ferry']);if(vil){if(!kf)return;f.push(['==',['get','k'],kf])}else l['source-layer']=sl;if(extra&&extra.filter)f.push(extra.filter);if(f.length)l.filter=f.length>1?['all',...f]:f[0];else delete l.filter;ls.push(l)};
 ls.push({id:'bg',type:'background',paint:{'background-color':Z.bg}});
 L('lc','fill','landcover','green',{'fill-color':vil?Z.green:['match',['get','class'],['wood','grass'],Z.lcG,['sand'],Z.lcS,Z.lcE]});
 if(!vil)L('pk','fill','park',null,{'fill-color':Z.pk,'fill-opacity':.7});
 L('wt','fill','water','water',{'fill-color':Z.wt});
 L('wv','fill','water','water',{'fill-pattern':day?'wavD':'wavN'});
 L('wl','line','water','water',{'line-color':Z.wl,'line-width':1.6,'line-opacity':.7});
 const mj=['match',['get','class'],['motorway','trunk','primary','secondary'],true,false];
 L('rd0','line','transportation','road',{'line-color':Z.rc,'line-width':vil?['interpolate',['exponential',2],['zoom'],14,2.2,18,26]:['interpolate',['exponential',1.8],['zoom'],14,['case',mj,7,3.4],18,['case',mj,46,21]]},{'line-cap':'round','line-join':'round'});
 L('rd','line','transportation','road',{'line-color':vil?Z.rv:['case',mj,Z.r1,Z.r2],'line-width':vil?['interpolate',['exponential',2],['zoom'],14,1.5,18,21]:['interpolate',['exponential',1.8],['zoom'],14,['case',mj,5,2],18,['case',mj,40,16]]},{'line-cap':'round','line-join':'round'});
 const sc=(a,b)=>['interpolate',['exponential',2],['zoom'],14,['literal',a],18,['literal',b]];
 L('sh','fill','building','bld',{'fill-color':day?'#5a5a2a':'#07061c','fill-opacity':Z.sh,'fill-translate':sc(day?[1,.6]:[.7,.5],day?[15,9]:[10,7])},{},{minzoom:14});
 const cr=k=>['interpolate',['exponential',2],['zoom'],14,['*',['get','r'],k*.06],18,['*',['get','r'],k]];
 if(day)ls.push({id:'dec',type:'circle',source:'dec',paint:{'circle-radius':cr(1),'circle-color':['get','c'],'circle-pitch-alignment':'map'}});
 else ls.push({id:'dg',type:'circle',source:'dec',paint:{'circle-radius':cr(13),'circle-color':'#ffb550','circle-blur':1,'circle-opacity':.42,'circle-pitch-alignment':'map'}},{id:'dec',type:'circle',source:'dec',paint:{'circle-radius':cr(1),'circle-color':'#ffe9a8'}});
 ls.push({id:'out',type:'fill',source:'out',paint:{'fill-color':Z.out,'fill-opacity':Z.oo}});
 ls.push({id:'tr',type:'line',source:'tr',paint:{'line-color':['get','c'],'line-width':4,'line-opacity':.85},layout:{'line-cap':'round','line-join':'round'}});
 ls.push({id:'ft',type:'circle',source:'ft',paint:{'circle-radius':4.5,'circle-color':day?'#7d97b8':'#e9f2ff','circle-opacity':['get','o'],'circle-pitch-alignment':'map'}});
 ls.push({id:'zg',type:'line',source:'zn',paint:{'line-color':Z.zg,'line-width':18,'line-blur':16,'line-opacity':.6}},{id:'zl',type:'line',source:'zn',paint:{'line-color':Z.zl,'line-width':3.5}});
 const hr=['coalesce',['get','render_height'],7],h=vil?hr:['min',['+',4,['*',hr,.35]],20],b=['coalesce',['get','render_min_height'],0];
 L('bw','fill-extrusion','building','bld',{'fill-extrusion-pattern':day?'winD':'winN','fill-extrusion-height':h,'fill-extrusion-base':b,'fill-extrusion-opacity':.93},{},{minzoom:13});
 L('br','fill-extrusion','building','bld',{'fill-extrusion-color':vil?['match',['get','c'],0,Z.b0,Z.b1]:['interpolate',['linear'],hr,4,Z.h[0],20,Z.h[1],80,Z.h[2]],'fill-extrusion-height':['+',h,.7],'fill-extrusion-base':h,'fill-extrusion-opacity':1},{},{minzoom:13});
 if(vil)L('tree','fill-extrusion',null,'tree',{'fill-extrusion-color':Z.tree,'fill-extrusion-height':['get','h'],'fill-extrusion-base':1.5});
 if(!vil){const nm=['coalesce',['get','name:ko'],['get','name']];
  L('tn','symbol','transportation_name',null,{'text-color':Z.tx,'text-halo-color':Z.th,'text-halo-width':1.6},{'symbol-placement':'line','text-field':nm,'text-font':['Noto Sans Regular'],'text-size':12},{minzoom:15,source:'wt'});
  L('pn','symbol','poi',null,{'text-color':Z.px,'text-halo-color':Z.th,'text-halo-width':1.6},{'text-field':nm,'text-font':['Noto Sans Regular'],'text-size':12,'text-max-width':7},{minzoom:15.5,source:'wt',filter:['<=',['coalesce',['get','rank'],99],8]})}
 const S={version:8,light:{anchor:'map',position:[1.3,215,35],color:Z.li,intensity:Z.li2},sources:{out:{type:'geojson',data:EMPTY},zn:{type:'geojson',data:EMPTY},tr:{type:'geojson',data:EMPTY},ft:{type:'geojson',data:EMPTY},dec:{type:'geojson',data:EMPTY}},layers:ls};
 if(vil)S.sources.v={type:'geojson',data:VIL,attribution:''};else{S.sources.w={type:'vector',url:'https://tiles.openfreemap.org/planet'};S.sources.wt=Object.assign({},S.sources.w);S.glyphs='https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf'}
 return S}
function winImg(d){const n=64,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d');g.fillStyle=d?'#f4e3c3':'#3a3768';g.fillRect(0,0,n,n);if(d){g.fillStyle='#e6d0a8';for(let i=0;i<4;i++)g.fillRect(0,i*16,n,2)}const on=[1,0,1,1,0,1,0,0,1,0,1,1,0,1,0,1];for(let i=0;i<16;i++){g.fillStyle=d?(on[i]?'#7fb2cc':'#5f95b5'):on[i]?(i%3?'#ffd27a':'#ffb45e'):'#2a2852';g.fillRect((i%4)*16+4,(i>>2)*16+4,8,9)}return g.getImageData(0,0,n,n)}
// 잔물결: 천천히 흐르는 무늬
const WC=document.createElement('canvas');WC.width=WC.height=128;const WG=WC.getContext('2d',{willReadFrequently:true});
function wavImg(d,t){const g=WG,n=128;g.clearRect(0,0,n,n);g.lineWidth=2.4;g.lineCap='round';for(let i=0;i<14;i++){const x=(i*47+t*(i%2?5:-4))%n,y=(i*29)%n+Math.sin(t*.9+i)*2.5,w=11+(i*7)%15,a=.24+.2*Math.sin(t*.8+i*1.9);g.strokeStyle=d?`rgba(255,255,255,${a+.12})`:`rgba(150,190,255,${a*.8})`;for(const ox of[-n,0,n])for(const oy of[-n,0,n]){g.beginPath();g.moveTo(x+ox-w,y+oy);g.quadraticCurveTo(x+ox,y+oy-5,x+ox+w,y+oy);g.stroke()}}return g.getImageData(0,0,n,n)}
let wT=0,wA=0,wN=0;function waves(dt){wT+=dt;wA+=dt;if(wA<.12)return;wA=0;wN++;map.triggerRepaint()}
const wavLive=d=>({width:128,height:128,data:new Uint8Array(wavImg(d,wT).data.buffer),n:-1,render(){if(this.n===wN)return false;this.n=wN;this.data=new Uint8Array(wavImg(d,wT).data.buffer);return true}});
function initMap(){
 try{const c=document.createElement('canvas'),g=c.getContext('webgl2')||c.getContext('webgl');if(!g)throw 0;const l=g.getExtension('WEBGL_lose_context');l&&l.loseContext()}catch(e){mapOk=false;return false}
 try{map=new maplibregl.Map({container:'map',style:styleFor(true),center:C,zoom:16.6,pitch:55,bearing:-20,attributionControl:{compact:true},pixelRatio:Math.min(devicePixelRatio||1,1.6),antialias:false,maxPitch:65,minZoom:12,maxZoom:19,fadeDuration:0,localIdeographFontFamily:'"Noto Sans KR",sans-serif',dragRotate:false,pitchWithRotate:false})}catch(e){mapOk=false;return false}
 mapVil=true;mapDay=day;map.on('styleimagemissing',e=>{if(map.hasImage(e.id))return;if(/^win/.test(e.id))map.addImage(e.id,winImg(e.id=='winD'),{pixelRatio:2});else if(/^wav/.test(e.id))map.addImage(e.id,wavLive(e.id=='wavD'),{pixelRatio:2})});map.on('render',placeAll);
 map.on('error',e=>{window.__me=(window.__me||0)+1});map.touchZoomRotate.disableRotation();map.keyboard.disable();return true}
const waitIdle=ms=>new Promise(ok=>{let d=0;const f=()=>{if(!d){d=1;map.off('idle',f);ok()}};map.on('idle',f);setTimeout(f,ms);map.triggerRepaint()});
async function useMap(vil,c){setC(c);document.body.classList.toggle('day',day);if(mapVil!==vil||mapDay!==day){mapVil=vil;mapDay=day;zKey='';map.setStyle(styleFor(vil),{diff:false});await new Promise(ok=>{let n=0;const t=setInterval(()=>{if(map.getSource('zn')||++n>80){clearInterval(t);ok()}},50)})}}
const circ=(x,y,r,n=72)=>Array.from({length:n+1},(_,i)=>LL(x+Math.cos(i/n*2*Math.PI)*r,y+Math.sin(i/n*2*Math.PI)*r));
let zKey='';
function drawZone(z){if(!mapOk)return;const k=[z.x,z.y,z.r].map(v=>v.toFixed(1)).join()+C.join()+mapVil;if(k===zKey||!map.getSource('zn'))return;zKey=k;const c=circ(z.x,z.y,z.r),d=.12;
 map.getSource('zn').setData({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:c}});
 map.getSource('out').setData({type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[[[C[0]-d,C[1]-d],[C[0]+d,C[1]-d],[C[0]+d,C[1]+d],[C[0]-d,C[1]+d],[C[0]-d,C[1]-d]],c.slice().reverse()]}})}
const setSrc=(id,fs)=>{const s=map&&map.getSource(id);if(s)s.setData({type:'FeatureCollection',features:fs})};
/* 등불(밤)과 풀꽃(낮) */
function decor(R){const fs=[],D=(x,y,r,c)=>fs.push({type:'Feature',properties:{r,c},geometry:{type:'Point',coordinates:LL(x,y)}});let sd=11;const q=()=>(sd=(sd*16807)%2147483647)/2147483647;
 const n=day?170:34;for(let i=0;i<n*3&&fs.length<n*(day?1.6:1);i++){const a=q()*6.283,d=Math.sqrt(q())*R*1.02,x=Math.cos(a)*d,y=Math.sin(a)*d;if(G){const k=cell(x,y);if(k<0||G[k]!==0)continue;if(!day){let w=0;for(const m of nb4(k))for(const u of nb4(m))if(G[u]===1)w=1;if(!w)continue}}if(day){const c=['#6fb04e','#7fbf58','#ff8fb0','#ffffff','#ffd23f','#6fb04e'][q()*6|0];D(x,y,c[1]=='6'||c[1]=='7'?4.5:3.2,c);D(x+1.2,y+.7,3.4,'#5f9f45')}else D(x,y,4,'#ffe9a8')}
 setSrc('dec',fs)}
/* ---- 막힌 곳 표 (건물 1, 물 2, 큰길 3) ---- */
const N=112;let G=null,gR=140,gH=150;
const cell=(x,y)=>{const i=Math.floor((x+gH)/(2*gH)*N),j=Math.floor((y+gH)/(2*gH)*N);return i<0||j<0||i>=N||j>=N?-1:j*N+i},cxy=k=>[((k%N)+.5)/N*2*gH-gH,((k/N|0)+.5)/N*2*gH-gH];
async function buildGrid(R){gR=R;gH=R*1.06;G=null;
 map.jumpTo({center:C,pitch:0,bearing:0,zoom:zoomFor(R*1.08)});await waitIdle(mapVil?2500:9000);
 const cv=document.createElement('canvas');cv.width=cv.height=N;const g=cv.getContext('2d',{willReadFrequently:true});g.fillStyle='#000';g.fillRect(0,0,N,N);const s=N/(2*gH);
 const P=c=>{const a=XY(c[0],c[1]);return[(a[0]+gH)*s,(a[1]+gH)*s]};
 const path=geo=>{g.beginPath();const T=geo.type,rs=T=='Polygon'||T=='MultiLineString'?geo.coordinates:T=='MultiPolygon'?geo.coordinates.flat():T=='LineString'?[geo.coordinates]:[];for(const r of rs)r.forEach((c,i)=>{const p=P(c);i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])})};
 let fs;if(mapVil)fs=(l=>VIL.features.filter(f=>f.properties.k===l));else fs=l=>{try{return map.querySourceFeatures('w',{sourceLayer:l})}catch(e){return[]}};
 const W=fs('water'),B=fs(mapVil?'bld':'building'),D=fs(mapVil?'road':'transportation');
 for(const f of W){path(f.geometry);g.fillStyle='#00f';g.fill('evenodd')}
 const big=/^(motorway|trunk|primary|secondary|rail)$/;
 for(const f of D){const p=f.properties,br=mapVil?p.b:p.brunnel=='bridge';if(br&&!/^(motorway|rail)/.test(p.class||'')){path(f.geometry);g.strokeStyle='#000';g.lineWidth=Math.max(2,7*s);g.stroke()}}
 for(const f of D)if(big.test(f.properties.class||'')&&f.properties.brunnel!='tunnel'){path(f.geometry);g.strokeStyle='#0f0';g.lineWidth=16*s;g.stroke()}
 for(const f of B){path(f.geometry);g.fillStyle='#f00';g.fill('evenodd')}
 const d=g.getImageData(0,0,N,N).data,q=new Uint8Array(N*N);for(let i=0;i<N*N;i++){const r=d[i*4],gg=d[i*4+1],b=d[i*4+2];q[i]=r>120?1:b>120?2:gg>90?3:0}
 for(let i=0;i<N*N;i++){const p=cxy(i);if(hyp(p[0],p[1])>R)q[i]=9}
 // 가장 넓게 이어진 땅만 쓴다
 const id=new Int32Array(N*N);let best=0,bn=0,c=0,tot=0;for(let i=0;i<N*N;i++){if(q[i]!=9)tot++;if(id[i]||!walk(q[i]))continue;c++;let n=0;const st=[i];id[i]=c;while(st.length){const k=st.pop();n++;for(const m of nb4(k))if(!id[m]&&walk(q[m])){id[m]=c;st.push(m)}}if(n>bn){bn=n;best=c}}
 if(bn<tot*.22){for(let i=0;i<N*N;i++)if(q[i]!=9)q[i]=0;G=q;G.open=1;return}
 for(let i=0;i<N*N;i++)if(walk(q[i])&&id[i]!=best)q[i]=4;G=q;G.data=W.length+B.length+D.length}
const walk=v=>v===0||v===3,nb4=k=>{const o=[],i=k%N;if(i)o.push(k-1);if(i<N-1)o.push(k+1);if(k>=N)o.push(k-N);if(k<N*N-N)o.push(k+N);return o};
const free=(x,y)=>{if(!G)return hyp(x,y)<gR;const k=cell(x,y);return k>=0&&walk(G[k])};
function los(ax,ay,bx,by){if(!G)return true;const d=hyp(bx-ax,by-ay),n=Math.ceil(d/(gH/N*1.4));for(let i=1;i<n;i++){const k=cell(lerp(ax,bx,i/n),lerp(ay,by,i/n));if(k>=0&&G[k]===1)return false}return true}
const clear=(ax,ay,bx,by)=>{const d=hyp(bx-ax,by-ay),n=Math.ceil(d/(gH/N));for(let i=1;i<=n;i++)if(!free(lerp(ax,bx,i/n),lerp(ay,by,i/n)))return false;return true};
function nearFree(x,y){if(free(x,y))return[x,y];let b=null,bd=1e9;if(!G){const h=hyp(x,y);return[x/h*gR*.95,y/h*gR*.95]}for(let k=0;k<N*N;k++)if(walk(G[k])){const p=cxy(k),d=hyp(p[0]-x,p[1]-y);if(d<bd){bd=d;b=p}}return b||[x,y]}
function randFree(r0,r1,z,safe){for(let i=0;i<300;i++){const a=rnd(0,6.283),r=Math.sqrt(rnd(r0*r0,r1*r1)),x=(z?z.x:0)+Math.cos(a)*r,y=(z?z.y:0)+Math.sin(a)*r;if(free(x,y)&&!(safe&&G&&G[cell(x,y)]===3))return[x,y]}return nearFree(z?z.x:0,z?z.y:0)}
const Q=new Int32Array(N*N);
function flow(tx,ty){if(!G)return null;const D=new Int16Array(N*N).fill(-1),p=nearFree(tx,ty),s=cell(p[0],p[1]);let a=0,b=0;Q[b++]=s;D[s]=0;while(a<b){const k=Q[a++],i=k%N;for(const m of[i?k-1:-1,i<N-1?k+1:-1,k-N,k+N])if(m>=0&&m<N*N&&D[m]<0&&walk(G[m])){D[m]=D[k]+1;Q[b++]=m}}return D}
// 종이 창에 가리지 않는 곳에 놀이터를 맞춘다
function fitZone(R,o){const wide=innerWidth>=800,sh=$('sheet').hidden||wide?0:$('sheet').offsetHeight,vh=innerHeight-sh-(o.top||0),z=clamp(Math.log2(Math.min(innerWidth-(wide&&!$('sheet').hidden?490:0),vh)*.9*mLng*360/(512*2*R)),13.6,18.5),mpp=mLng*360/(512*2**z),dy=(innerHeight/2-(o.top||0)-vh/2)*mpp,dx=wide&&!$('sheet').hidden?-245*mpp:0,q={center:LL(dx,-dy),zoom:z,pitch:o.pitch||0,bearing:0};o.ms?map.easeTo(Object.assign(q,{duration:o.ms})):map.jumpTo(q)}
const zoomFor=R=>{const px=Math.min(innerWidth,innerHeight*.62);return clamp(Math.log2(px*mLng*360/(512*2*R)),13.6,18.5)};
/* ---- 지도 위에 올리는 것: 지도와 같은 순간에 옮기고, 나타나고 사라질 때는 천천히 ---- */
const MK=new Set();
class Pin{constructor(el,dy){this.el=el;this.dy=dy||0;this.on=false;el.classList.add('pin')}
 setLngLat(l){this.ll=l;return this}
 addTo(){if(!this.on){this.on=true;clearTimeout(this.t);if(!this.el.parentNode)$('pins').append(this.el);MK.add(this);this.put();requestAnimationFrame(()=>{if(this.on)this.el.style.opacity=1})}return this}
 hide(){if(!this.on)return;this.on=false;this.el.style.opacity=0;this.t=setTimeout(()=>{MK.delete(this);this.el.remove()},260)}
 remove(){this.on=false;clearTimeout(this.t);MK.delete(this);this.el.remove()}
 put(){if(!this.ll||!mapOk)return;const p=map.project(this.ll);this.el.style.transform=`translate3d(${p.x.toFixed(1)}px,${(p.y+this.dy).toFixed(1)}px,0)`;const z=Math.round(p.y);if(Math.abs(z-(this.z||0))>6){this.z=z;this.el.style.zIndex=Math.max(1,z)}}}
let camF=-1,frN=0;function placeAll(){camF=frN;for(const m of MK)m.put()}
/* ---- 머리카락 친구들 ---- */
const HAIR=[['상투','<path d="M13 38c0-15 8-22 19-22s19 7 19 22c-6-9-12-11-19-11s-13 2-19 11z"/><path d="M27 17c-6-9 0-15 5-15s11 6 5 15z"/><path d="M25 16h14v4H25z" fill="#f2562b"/>'],
['사과머리','<path d="M12 40c-1-16 8-23 20-23s21 7 20 23c-5-7-9-10-20-10s-15 3-20 10z"/><path d="M32 18C24 14 22 6 27 1c1 6 3 6 5 1 2 5 4 5 6 0 4 5 1 13-6 16z"/><circle cx="32" cy="18" r="3.4" fill="#ff8fb0"/>'],
['뽀글이','<g><circle cx="16" cy="32" r="8"/><circle cx="20" cy="21" r="9"/><circle cx="32" cy="16" r="10"/><circle cx="44" cy="21" r="9"/><circle cx="48" cy="32" r="8"/></g>'],
['댕기','<path d="M12 42c-2-17 8-25 20-25s22 8 20 25c-4-9-10-14-20-14s-16 5-20 14z"/><path d="M49 34c9 6 8 18 5 27l-6-3c3-8 2-16-3-19z"/><path d="M47 57l9 4-3 10-4-4-5 2z" fill="#f2562b"/>'],
['새싹','<path d="M31 24V10h3v14z"/><path d="M32 12C22 13 20 4 20 4s11-3 12 8zM33 12c10 1 12-8 12-8s-11-3-12 8z" fill="#46b56a"/>'],
['삐죽이','<path d="M11 41L9 25l9 4 0-14 9 8 5-17 6 17 9-8 0 14 9-4-3 16c-5-8-10-11-20-11s-17 3-22 11z"/>'],
['바가지','<path d="M10 40c-2-17 9-25 22-25s24 8 22 25l-3 1V36H13v5z"/>'],
['양갈래','<path d="M12 40c-1-16 9-23 20-23s21 7 20 23c-5-9-11-12-20-12s-15 3-20 12z"/><path d="M12 32C2 30 0 42 4 50c4-3 9-8 9-16zM52 32c10-2 12 10 8 18-4-3-9-8-9-16z"/><circle cx="12" cy="33" r="3" fill="#ffd23f"/><circle cx="52" cy="33" r="3" fill="#ffd23f"/>']];
const HC=['#241a35','#3b2320','#5a2d1f','#241a35','#241a35','#73371c','#2b2140','#3b2320'];
const hair=(h,o)=>`<g fill="${HC[h]}" stroke="${o||'#fff3d6'}" stroke-width="1.6" stroke-linejoin="round">${HAIR[h][1]}</g>`;
function face(h,r,g){h=clamp(h|0,0,7);if(g)return `<svg viewBox="0 0 64 74">${hair(h,'#fff')}<path d="M10 44c8 5 36 5 44 0" stroke="#fff" stroke-width="2" stroke-dasharray="4 4" fill="none"/></svg>`;
 return `<svg viewBox="0 0 64 74"><path d="M18 58c2-5 26-5 28 0l4 14H14z" fill="${r=='S'?'#c23a12':r=='D'?'#12a58a':'#8d7fc4'}" stroke="#fff3d6" stroke-width="1.6"/><circle cx="32" cy="42" r="20" fill="#ffd9b0" stroke="#fff3d6" stroke-width="1.6"/>${hair(h)}${r=='S'?'<path d="M12 36c10 3 30 3 40 0v6c-10 3-30 3-40 0z" fill="#f2562b"/><path d="M18 45l9 4M46 45l-9 4" stroke="#241a35" stroke-width="2.6" stroke-linecap="round"/><circle cx="24" cy="51" r="2.6" fill="#241a35"/><circle cx="40" cy="51" r="2.6" fill="#241a35"/><path d="M27 57l3-2 3 2 3-2" stroke="#241a35" stroke-width="2" fill="none"/>':'<circle cx="24" cy="45" r="3" fill="#241a35"/><circle cx="40" cy="45" r="3" fill="#241a35"/><circle cx="25" cy="44" r="1" fill="#fff"/><circle cx="41" cy="44" r="1" fill="#fff"/><circle cx="18" cy="51" r="3" fill="#ff9d80"/><circle cx="46" cy="51" r="3" fill="#ff9d80"/><path d="M29 52q3 3 6 0" stroke="#241a35" stroke-width="2" fill="none" stroke-linecap="round"/>'}</svg>`}
const ICO={
 cap:'<path d="M8 32c2-16 10-22 16-22s14 6 16 22z" fill="#5a3fa0"/><path d="M4 32h40v6H4z" fill="#241a35"/><path d="M14 14L9 3l10 7zM34 14l5-11-10 7z" fill="#ffd23f"/>',
 doll:'<path d="M24 4v40M8 18h32" stroke="#d99b3a" stroke-width="7" stroke-linecap="round"/><circle cx="24" cy="10" r="8" fill="#ebb75c"/><path d="M14 44l10-14 10 14" fill="none" stroke="#d99b3a" stroke-width="6"/><path d="M17 26h14" stroke="#c23a12" stroke-width="4"/>',
 ice:'<path d="M24 3l18 10v21L24 45 6 34V13z" fill="#8fdcff"/><path d="M24 3v20l18-10M24 23v22M24 23L6 13" stroke="#fff" stroke-width="3" fill="none"/>',
 mag:'<path d="M6 26c4-12 16-16 26-10l12 4-11 4c0 10-10 16-20 14L4 44z" fill="#241a35"/><path d="M18 26c4 8 12 6 14 0z" fill="#fff"/><circle cx="31" cy="18" r="2" fill="#fff"/><path d="M40 19l7 1-7 2z" fill="#ffb02e"/>',
 run:'<path d="M6 34c6-4 10-14 12-22l10 4c0 8 6 12 14 14v8H6z" fill="#d99b3a"/><path d="M6 38h36v5H6z" fill="#8a5a1c"/><path d="M1 14h11M0 22h9" stroke="#46b56a" stroke-width="4"/>',
 crow:'<path d="M6 26c4-12 16-16 26-10l12 4-11 4c0 10-10 16-20 14L4 44z" fill="#241a35"/><path d="M36 8l5-6M42 12l6-3" stroke="#f2562b" stroke-width="3.5"/><circle cx="31" cy="18" r="2" fill="#fff"/>',
 bell:'<path d="M24 6a4 4 0 0 1 4 4c8 2 10 9 10 24H10c0-15 2-22 10-24a4 4 0 0 1 4-4z" fill="#ffc531"/><path d="M6 34h36v5H6z" fill="#c78a10"/><circle cx="24" cy="42" r="4" fill="#241a35"/>',
 nose:'<path d="M22 6c4 0 5 4 5 10 0 7 13 10 13 18 0 7-7 9-11 6-3 4-11 4-14 0-4 2-9-1-8-7 1-7 9-9 10-17 0-6 1-10 5-10z" fill="#ff9d80"/><circle cx="19" cy="36" r="3" fill="#8a3a22"/><circle cx="31" cy="36" r="3" fill="#8a3a22"/>',
 bag:'<path d="M14 14h20l-3 7c10 5 13 11 11 18-1 5-5 7-18 7S7 44 6 39c-2-7 1-13 11-18z" fill="#e2433f"/><path d="M13 20h22" stroke="#ffd23f" stroke-width="4"/><path d="M14 14c2-8 6-4 10-10 4 6 8 2 10 10z" fill="#ff7a5c"/><circle cx="24" cy="33" r="6" fill="#ffd23f"/>',
 lan:'<path d="M20 2h8v6h-8z" fill="#241a35"/><path d="M12 10h24v26H12z" fill="#ffd86d"/><path d="M12 10h24v26H12zM20 10v26M28 10v26M12 23h24" fill="none" stroke="#8a3a22" stroke-width="3"/><path d="M24 36v10" stroke="#e2433f" stroke-width="4"/>'};
const ico=k=>`<svg viewBox="0 0 48 48">${ICO[k]}</svg>`;
/* ---- 날씨 그림 ---- */
let wx='clear';const FP=[];
function drawFx(dt){const c=$('fx'),w=innerWidth,h=innerHeight;if(c.width!=w||c.height!=h){c.width=w;c.height=h}const g=c.getContext('2d');g.clearRect(0,0,w,h);const n=wx=='snow'?70:wx=='bolt'?80:wx=='clear'?(day?22:12):0;while(FP.length<n)FP.push({x:rnd(0,w),y:rnd(0,h),s:rnd(.5,1),p:rnd(0,6)});FP.length=n;
 if(wx=='snow'){g.fillStyle=day?'#fff':'#eef3ff';for(const p of FP){p.y+=55*p.s*dt;p.p+=dt;p.x+=Math.sin(p.p)*14*dt;if(p.y>h)p.y=-5;g.globalAlpha=.75*p.s;g.fillRect(p.x,p.y,3.5*p.s,3.5*p.s)}}
 else if(wx=='bolt'){g.strokeStyle=day?'#5f7f9c':'#b7c6ff';g.globalAlpha=.32;g.lineWidth=1.3;g.beginPath();for(const p of FP){p.y+=820*p.s*dt;p.x-=130*dt;if(p.y>h){p.y=-20;p.x=rnd(0,w+100)}g.moveTo(p.x,p.y);g.lineTo(p.x-3,p.y+17*p.s)}g.stroke()}
 else if(n&&day)for(const p of FP){p.p+=dt;p.x+=(16+Math.sin(p.p)*12)*dt;p.y+=(20*p.s+Math.cos(p.p*.8)*8)*dt;if(p.y>h+8){p.y=-8;p.x=rnd(-60,w)}if(p.x>w+8)p.x=-8;g.save();g.translate(p.x,p.y);g.rotate(p.p*.7);g.globalAlpha=.8;g.fillStyle=p.s>.75?'#ffb3c8':'#ffe3ea';g.beginPath();g.ellipse(0,0,4.6*p.s,2.6*p.s,0,0,7);g.fill();g.restore()}
 else if(n)for(const p of FP){p.p+=dt;p.x+=Math.cos(p.p*.7+p.s*9)*13*dt;p.y+=Math.sin(p.p)*11*dt;g.globalAlpha=(.35+.3*Math.sin(p.p*.6));g.fillStyle='#d8ff8a';g.beginPath();g.arc(p.x,p.y,2.4,0,7);g.fill();g.globalAlpha*=.25;g.beginPath();g.arc(p.x,p.y,7,0,7);g.fill()}
 g.globalAlpha=1}
