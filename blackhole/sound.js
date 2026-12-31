// 계산으로 만드는 소리와 배경 음악
let A,out,mus,off=false,timer,st=0,nx=0,noise;
const now=()=>A.currentTime;
function tone(f,f2,d,type='sine',v=.2,t=0,to=out){if(!A||off)return;const s=now()+t,o=A.createOscillator(),g=A.createGain();o.type=type;o.frequency.setValueAtTime(f,s);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),s+d);g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(v,s+.008);g.gain.exponentialRampToValueAtTime(.0001,s+d);o.connect(g).connect(to);o.start(s);o.stop(s+d+.02)}
function hiss(d,f,f2,v=.2,t=0,q=1){if(!A||off)return;const s=now()+t,b=A.createBufferSource(),l=A.createBiquadFilter(),g=A.createGain();b.buffer=noise;b.loop=true;l.type='bandpass';l.Q.value=q;l.frequency.setValueAtTime(f,s);l.frequency.exponentialRampToValueAtTime(f2,s+d);g.gain.setValueAtTime(.0001,s);g.gain.linearRampToValueAtTime(v,s+Math.min(.1,d*.2));g.gain.exponentialRampToValueAtTime(.0001,s+d);b.connect(l).connect(g).connect(out);b.start(s);b.stop(s+d+.02)}
const S=[0,2,4,7,9],hz=n=>261.6*2**(n/12),pen=i=>hz(S[((i%5)+5)%5]+12*Math.floor(i/5));let last=0;
export const snd={
 init(){try{if(!A){A=new(window.AudioContext||window.webkitAudioContext)();const c=A.createDynamicsCompressor();out=A.createGain();out.gain.value=.75;out.connect(c).connect(A.destination);mus=A.createGain();mus.gain.value=.5;mus.connect(out);noise=A.createBuffer(1,A.sampleRate,A.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}A.resume()}catch{A=null}},
 mute(){off=!off;if(out)out.gain.value=off?0:.75;return off},
 gulp(l,c){if(!A)return;const t=performance.now();if(t-last<28)return;last=t;const f=pen(Math.min(14,Math.floor(c)))*(l>4?.5:1);tone(f*.6,f*1.5,.1,'sine',.2);tone(f*1.5,f*1.4,.12,'triangle',.07,.05);if(l>3){tone(170-l*12,38,.28+l*.03,'sine',.42);hiss(.25,900,180,.2)}},
 up(l){[0,2,4,5+l%3].forEach((n,i)=>tone(pen(n+3),pen(n+3),.24,'triangle',.18,i*.08));hiss(.6,400,4500,.1)},
 vac(){hiss(2.2,260,1500,.4,0,2);tone(70,190,2.1,'sawtooth',.06)},spit(){tone(260,820,.12,'square',.09);hiss(.14,1800,500,.2)},crack(){hiss(.2,2600,300,.4);tone(140,45,.2,'triangle',.4)},
 bump(){tone(105,70,.12,'triangle',.22)},oops(){tone(520,900,.12,'square',.07);tone(900,360,.25,'square',.07,.12)},tick(s){tone(s<4?1000:760,s<4?1000:760,.07,'square',.07)},
 quest(){[4,5,7,9].forEach((n,i)=>tone(pen(n+2),pen(n+2),.3,'sine',.2,i*.1))},win(){[0,2,4,5,7,9,10].forEach((n,i)=>tone(pen(n+2),pen(n+2),.42,'triangle',.18,i*.12))},
 music(id){if(!A)return;clearInterval(timer);st=0;nx=now()+.1;const B=id?.2:.24,bass=id?[0,0,9,9,5,5,7,7]:[0,0,7,7,9,9,5,5],mel=id?[4,-1,5,7,-1,5,4,-1,2,-1,4,5,-1,4,2,-1]:[4,-1,2,4,5,-1,4,-1,7,-1,5,4,2,-1,0,-1];
  timer=setInterval(()=>{if(off){nx=now()+.1;return}while(nx<now()+.25){const t=nx-now(),bar=Math.floor(st/8)%8,k=st%16,m=mel[k];if(m>=0)tone(pen(m+(bar%4==3?1:0)),pen(m+(bar%4==3?1:0)),.3,id?'triangle':'sine',.1,t,mus);if(st%4==0)tone(hz(bass[bar]-24),hz(bass[bar]-24),.4,'triangle',.24,t,mus);if(st%4==2)tone(hz(bass[bar]-5),hz(bass[bar]-5),.14,'sine',.07,t,mus);if(id&&st%4==0)tone(120,42,.11,'sine',.24,t,mus);nx+=B;st++}},60)},
 stop(){clearInterval(timer)}};
