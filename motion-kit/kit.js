// 성철의 오락실 — 모션 게임 공통 키트
// 카메라, 동작 인식(MediaPipe Pose), 화면 좌표 변환, 효과음/배경음악을 모든 모션 게임이 함께 씁니다.

export const $ = id => document.getElementById(id);

// ---------- 캔버스 ----------
export function makeCanvas(cv){
  const s = {cv, g: cv.getContext('2d'), W: 0, H: 0};
  const fit = () => { const d = Math.min(devicePixelRatio || 1, 2); s.W = innerWidth; s.H = innerHeight; cv.width = s.W*d; cv.height = s.H*d; s.g.setTransform(d,0,0,d,0,0); };
  addEventListener('resize', fit); fit();
  return s;
}
export function showScreen(id){ for (const el of document.querySelectorAll('.screen')) el.classList.toggle('on', el.id === id); }
export function toggleFull(){ const d = document.documentElement; (document.fullscreenElement ? document.exitFullscreen() : d.requestFullscreen?.())?.catch?.(() => {}); }
export function best(key, v){ try{ if (v == null) return +localStorage.getItem('mk-' + key) || 0; localStorage.setItem('mk-' + key, v); }catch(e){ return 0; } }

// ---------- 동작 인식 ----------
// 좌표는 모두 "거울 화면" 기준 0~1 (x는 화면 왼쪽이 0). 각 사람: {pts:[{x,y,ok}x33], cx, sw, ar}
export const Pose = {
  video: null, lm: null, stream: null, lastVT: -1, persons: [], ar: 4/3,
  async start(numPoses = 1, status = () => {}){
    if (!this.video){ this.video = document.createElement('video'); this.video.playsInline = true; this.video.muted = true; }
    if (!this.stream){
      status('카메라 켜는 중…');
      this.stream = await navigator.mediaDevices.getUserMedia({video:{width:960, height:540, facingMode:'user'}, audio:false});
      this.video.srcObject = this.stream; await this.video.play();
    }
    if (!this.lm || this.lm._n !== numPoses){
      status('동작 인식 불러오는 중…');
      const base = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
      const vision = await import(base + '/vision_bundle.mjs');
      const files = await vision.FilesetResolver.forVisionTasks(base + '/wasm');
      const opt = d => ({baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task', delegate:d}, runningMode:'VIDEO', numPoses});
      try { this.lm = await vision.PoseLandmarker.createFromOptions(files, opt('GPU')); }
      catch(e){ this.lm = await vision.PoseLandmarker.createFromOptions(files, opt('CPU')); }
      this.lm._n = numPoses;
    }
    status('');
  },
  // 새 프레임이 있으면 갱신하고 true
  detect(){
    const v = this.video;
    if (!this.lm || !v || v.readyState < 2 || v.currentTime === this.lastVT) return false;
    this.lastVT = v.currentTime;
    this.ar = v.videoWidth / v.videoHeight;
    const r = this.lm.detectForVideo(v, performance.now());
    this.persons = (r.landmarks || []).map(lm => {
      const pts = lm.map(p => ({x: 1 - p.x, y: p.y, ok: (p.visibility ?? 1) > 0.45}));
      const a = pts[11], b = pts[12];
      return {pts, cx: (a.x + b.x)/2, cy: (a.y + b.y)/2, sw: Math.hypot((a.x - b.x)*this.ar, a.y - b.y), ok: a.ok && b.ok};
    }).filter(p => p.ok).sort((a,b) => a.cx - b.cx);
    return true;
  },
  // 가장 가운데에 있는 한 사람
  main(){ return this.persons.reduce((a,b) => !a || Math.abs(b.cx - .5) < Math.abs(a.cx - .5) ? b : a, null); },
  // 화면을 가득 채우는(cover) 거울 영상 기준 좌표 변환
  cover(W, H){
    const vw = this.ar, vh = 1, s = Math.max(W/vw, H/vh), dw = vw*s, dh = vh*s, ox = (W - dw)/2, oy = (H - dh)/2;
    return {map: p => ({x: ox + p.x*dw, y: oy + p.y*dh, ok: p.ok}), ox, oy, dw, dh};
  },
  drawVideo(g, W, H, alpha = 1){
    if (!this.video || this.video.readyState < 2) return;
    const c = this.cover(W, H);
    g.save(); g.globalAlpha = alpha; g.translate(c.ox + c.dw, c.oy); g.scale(-1, 1); g.drawImage(this.video, 0, 0, c.dw, c.dh); g.restore();
  },
  // 몸 기준 좌표(어깨 중심 원점, 어깨너비=1) → 거리와 상관없이 팔 닿는 범위가 일정
  body(p, i){ const q = p.pts[i]; return {u: (q.x - p.cx)*this.ar/p.sw, v: (q.y - p.cy)/p.sw, ok: q.ok}; },
  // 손바닥 위치 두 개 (화면 왼쪽 손 먼저), 원본 좌표
  hands(p){
    return [[15,19],[16,20]].map(([w,f]) => { const a = p.pts[w], b = p.pts[f]; return {x: a.x + (b.x - a.x)*1.2, y: a.y + (b.y - a.y)*1.2, ok: a.ok}; }).sort((a,b) => a.x - b.x);
  },
};
export const SKELETON = [[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28]];

// ---------- 소리 ----------
export const Sound = {
  ac: null, out: null, nb: null,
  init(){
    if (this.ac){ this.ac.resume(); return; }
    this.ac = new (window.AudioContext || window.webkitAudioContext)();
    this.out = this.ac.createGain(); this.out.gain.value = 0.6; this.out.connect(this.ac.destination);
    this.nb = this.ac.createBuffer(1, this.ac.sampleRate/2, this.ac.sampleRate);
    const d = this.nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random()*2 - 1;
  },
  get t(){ return this.ac ? this.ac.currentTime : 0; },
  tone(t, f, type = 'triangle', a = 0.2, dur = 0.15, f2 = 0, lp = 0){
    if (!this.ac) return; const ac = this.ac;
    const o = ac.createOscillator(), gn = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    gn.gain.setValueAtTime(a, t); gn.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    let n = o; if (lp){ const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); n = fl; }
    n.connect(gn); gn.connect(this.out); o.start(t); o.stop(t + dur + 0.02);
  },
  noise(t, f = 3000, a = 0.2, dur = 0.08, type = 'highpass'){
    if (!this.ac) return; const ac = this.ac;
    const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), gn = ac.createGain();
    s.buffer = this.nb; fl.type = type; fl.frequency.value = f; gn.gain.setValueAtTime(a, t); gn.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(fl); fl.connect(gn); gn.connect(this.out); s.start(t); s.stop(t + dur + 0.02);
  },
  // 자주 쓰는 효과음
  good(){ const t = this.t; this.tone(t, 880, 'triangle', 0.25, 0.1); this.tone(t + 0.06, 1320, 'triangle', 0.22, 0.15); },
  great(){ const t = this.t; [784, 988, 1175, 1568].forEach((f,i) => this.tone(t + i*0.05, f, 'triangle', 0.2, 0.14)); },
  pop(){ const t = this.t; this.noise(t, 1500, 0.4, 0.12, 'bandpass'); this.tone(t, 600, 'sine', 0.2, 0.08, 1200); },
  bad(){ const t = this.t; this.tone(t, 180, 'sawtooth', 0.2, 0.3, 60, 900); this.noise(t, 600, 0.15, 0.15); },
  beep(hi){ this.tone(this.t, hi ? 1046 : 523, 'square', 0.14, hi ? 0.4 : 0.14); },
  whoosh(){ this.noise(this.t, 1200, 0.25, 0.25, 'bandpass'); },
};

// 신나는 반복 배경음악. update()를 매 프레임 호출.
export class Music {
  constructor(bpm = 124, key = 0){ this.bpm = bpm; this.key = key; this.on = false; }
  start(at){ this.next = at; this.step = 0; this.on = true; }
  stop(){ this.on = false; }
  get beat(){ return 60/this.bpm; }
  update(){
    const S = Sound; if (!this.on || !S.ac) return;
    const st = this.beat/2, k = Math.pow(2, this.key/12);
    const prog = [[110,220,277,330],[147,220,294,370],[123,247,311,370],[165,247,330,415]];
    while (this.next < S.t + 0.15){
      const t = this.next, s = this.step, ch = prog[Math.floor(s/8) % 4];
      if (s % 4 === 0) S.tone(t, 130, 'sine', 0.55, 0.18, 45);
      if (s % 4 === 2) S.noise(t, 1800, 0.25, 0.12, 'bandpass');
      S.noise(t, 8000, s % 2 ? 0.08 : 0.04, 0.03);
      if (s % 2 === 1) S.tone(t, ch[0]*k, 'sawtooth', 0.22, st*0.9, 0, 700);
      if (s >= 16) S.tone(t, ch[1 + (s % 3)]*2*k, 'square', 0.04, st*0.8);
      this.next += st; this.step++;
    }
  }
}

// 공통 시작 흐름: 버튼 → 카메라/모델 준비. 실패 메시지는 status로.
export async function startCamera(numPoses, statusEl){
  Sound.init();
  try { await Pose.start(numPoses, m => statusEl.textContent = m); return true; }
  catch(e){
    console.error(e);
    statusEl.textContent = e && e.name === 'NotAllowedError' ? '카메라 권한을 허용해 주세요.' : '카메라나 동작 인식을 켜지 못했어요. 인터넷과 카메라를 확인해 주세요.';
    return false;
  }
}

// 파티클/떠오르는 글자
export class FX {
  constructor(){ this.p = []; this.txt = []; }
  burst(x, y, colors, n = 24, sp = 500){ for (let i = 0; i < n; i++){ const a = Math.random()*Math.PI*2, s = sp*(0.3 + Math.random()*0.7); this.p.push({x, y, vx: Math.cos(a)*s, vy: Math.sin(a)*s, life: 0.7, c: colors[i % colors.length], r: 4 + Math.random()*5}); } }
  text(x, y, s, c = '#fff', size = 48){ this.txt.push({x, y, s, c, size, life: 0.9}); }
  draw(g, dt, font = 'sans-serif', stroke = '#14213d'){
    this.p = this.p.filter(p => (p.life -= dt) > 0);
    for (const p of this.p){ p.x += p.vx*dt; p.y += p.vy*dt; p.vy += 900*dt; g.globalAlpha = Math.min(1, p.life*2); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); }
    g.globalAlpha = 1; g.textAlign = 'center'; g.textBaseline = 'middle';
    this.txt = this.txt.filter(o => (o.life -= dt) > 0);
    for (const o of this.txt){ o.y -= 70*dt; g.globalAlpha = Math.min(1, o.life*2.5); g.font = `${o.size}px ${font}`; g.lineWidth = o.size*0.14; g.strokeStyle = stroke; g.strokeText(o.s, o.x, o.y); g.fillStyle = o.c; g.fillText(o.s, o.x, o.y); }
    g.globalAlpha = 1;
  }
}
