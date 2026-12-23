{
const $ = s => document.querySelector(s), body = document.body, KEY = 'shh-friends-v1';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const pick = a => a[Math.random() * a.length | 0], ran = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const today = () => { const d = new Date(); return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`; };
const mmss = s => `${String(s / 60 | 0).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

// ── 설정 ─────────────────────────────────────────
const DEF = () => ({ done: false, theme: 'xmas', mic: true, dev: '', level: 1, th: [30, 50, 65, 80], sens: 0, qDb: -58, vDb: -30, meter: true, mSize: 'm', cloud: false, showLv: true, noisy: 'hide', warn: true, freq: 5, custom: false, showCnt: true, cntMode: 'total', goalOn: false, goalN: 10, goalMode: 'total', promise: '', cast: 'base', tag: true, nOn: true, nVol: 30, mix: { ...SCENES.xmas.noise }, fx: true, fxVol: 30, motion: 'auto', intro: true, hide: 'full', alpha: 0, max: 24, signOn: true, sign: '집중 시간', sIcon: 'pencil', sSize: 'm', sPos: null, tMin: 40, tSec: 0, tView: 'num', tSize: 'm', tBell: true, tNoise: false, tFade: false, tPos: null, cls: [{ id: 'c1', name: '1반', dex: {} }], cur: 'c1', log: { d: '', a: [] } });
let S = DEF(); try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { }
if (!SCENES[S.theme]) S.theme = 'xmas';
let sv; const save = () => { clearTimeout(sv); sv = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }, 200); };
addEventListener('pagehide', () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } });
const LV = [['침묵', '말하지 않기', '#4c78a8'], ['속삭임', '짝에게만 들리게', '#3f9460'], ['짝 대화', '둘이서 이야기', '#b97a10'], ['모둠 활동', '모둠끼리 이야기', '#cf5a30']];
const cls = () => S.cls.find(c => c.id === S.cur) || S.cls[0];
const mq = matchMedia('(prefers-reduced-motion:reduce)'), RM = () => S.motion === 'on' || (S.motion === 'auto' && mq.matches);
const fx = n => S.fx && Snd.fx(n, S.fxVol);

const I = { pause: 'M9 5v14M15 5v14', play: 'M8 5l11 7-11 7Z', again: 'M4 12a8 8 0 1 0 3-6.2M4 4v5h5', sign: 'M4 5h16v9H4ZM12 14v7M8 21h8', theme: 'M3 18l6-9 4 6 3-4 5 7ZM16 6h.01', noise: 'M4 9v6h4l5 4V5L8 9ZM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12', timer: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM12 9v4l3 2M9 2h6', cast: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.500 20a6.500 6.500 0 0 1 13 0M16 4.500a3.500 3.500 0 0 1 0 6.500M18 14a6 6 0 0 1 3.500 6', draw: 'M4 20l1-5L16 4l4 4L9 19ZM13 7l4 4', dex: 'M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1ZM12 6v14', set: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4', full: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', x: 'M6 6l12 12M18 6L6 18', none: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM6 6l12 12', book: 'M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1ZM12 6v14', pencil: 'M4 20l1-5L16 4l4 4L9 19ZM13 7l4 4', pair: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM3 19a5 5 0 0 1 9-3 5 5 0 0 1 9 3', group: 'M12 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM5 13a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5ZM19 13a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5ZM7 20a5 5 0 0 1 10 0M1.500 18a4 4 0 0 1 5-3M22.500 18a4 4 0 0 0-5-3', shh: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM9 9h.01M15 9h.01M12 12v6', mic: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3ZM5 11a7 7 0 0 0 14 0M12 18v3' };
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;

// ── 상태 ─────────────────────────────────────────
let started = false, paused = false, noisy = false, manual = false, preview = null, total = 0, quiet = 0, nextIn = 6, hideIn = 5, goalDone = false, open = null, level = 0, draws = [], timer = null, dexTab = S.theme, calib = null;
const friends = [], bits = [], fall = [];

// ── 화면 크기와 배경 ───────────────────────────────
const cv = $('#cv'), g = cv.getContext('2d'); let W, H, K, ox, oy, dpr, vx0, vx1, yMax;
const size = () => {
  W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2); K = Math.max(W / 1600, H / 900); ox = (W - 1600 * K) / 2; oy = H - 900 * K;
  cv.width = W * dpr; cv.height = H * dpr; cv.style.cssText = `width:${W}px;height:${H}px`; vx0 = -ox / K; vx1 = vx0 + W / K; yMax = clamp(900 - 128 / K, 765, 850);
  for (const e of [$('#bk'), $('#ft')]) e.style.cssText = `width:${1600 * K}px;height:${900 * K}px;left:${ox}px;top:${oy}px`;
  const c = $('#conf'); c.width = W; c.height = H; if (window.Flakes) window.Flakes();
};
addEventListener('resize', () => { size(); place(); });
const thumbs = {}, thumb = k => thumbs[k] ||= SCENES[k].back();
const FALL = { snow: [70, '#fff'], leaf: [16, '#f0a04c'], petal: [18, '#ffc2d4'], bubble: [34, '#e8ffff'], dust: [26, '#fff1c4'], twinkle: [30, '#fff'] };
window.Flakes = () => { const [n] = FALL[SCENES[S.theme].fall]; fall.length = 0; for (let i = 0; i < (RM() ? n / 4 : n) * clamp(W / 1100, .4, 1); i++) fall.push({ x: Math.random(), y: Math.random(), r: ran(.5, 1), p: ran(0, 6) }); };
function scene() { const s = SCENES[S.theme]; $('#bk').src = thumb(S.theme); $('#ft').src = s.front(); document.documentElement.style.setProperty('--ac', s.c); Flakes(); }

// ── 친구들 ────────────────────────────────────────
const sprites = {};
const sprite = (id, uri) => { if (sprites[id]) return sprites[id]; const o = sprites[id] = { ok: 0 }; loadImg(uri).then(i => { const c = document.createElement('canvas'), k = Math.min(1, 460 / Math.max(i.width, i.height * .8)); c.width = i.width * k; c.height = i.height * k; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); o.c = c; o.ok = 1; }).catch(() => { }); return o; };
const myDraws = () => draws.filter(d => d.cls === cls().id);
const zone = f => { const k = SCENES[S.theme].kind; return f.gait === 'float' ? (k === 'sea' ? [230, 640] : k === 'space' ? [330, 600] : [360, 560]) : [k === 'sea' ? 730 : 655, yMax]; };
function choose() {
  const base = friendList[S.theme], mine = myDraws(), n = quiet / (S.freq * 60);
  let pool = S.cast === 'draw' && mine.length ? [] : base.map(f => [f, f.rare === 0 ? 1 : f.rare === 1 ? (n >= 2 ? .6 : 0) : (n >= 5 ? .4 : 0)]);
  if (S.cast !== 'base') { const w = pool.reduce((a, p) => a + p[1], 0) / Math.max(1, mine.length) || 1; pool = pool.concat(mine.map(d => [d, w])); }
  const here = new Set(friends.map(f => f.src.id)); pool = pool.map(([f, w]) => [f, here.has(f.id) ? w * .08 : w]);
  let r = Math.random() * pool.reduce((a, p) => a + p[1], 0); for (const [f, w] of pool) if ((r -= w) <= 0 && w) return f; return pool[0][0];
}
function spawn(src, pv) {
  const mine = !!src.cls, f = { src, pv, mine, gait: src.gait, w: 128 * (mine ? { s: .65, m: .92, l: 1.35 }[src.size] : src.size), t: ran(0, 9), dir: Math.random() < .5 ? 1 : -1, wait: 0, hop: 0, sp: mine ? sprite('d' + src.id + (src.v || 0), src.img) : sprite(src.id, src.uri) };
  const [a, b] = zone(f); f.y = ran(a, b); f.x = f.dir > 0 ? vx0 - 90 : vx1 + 90; f.tx = ran(vx0 + 70, vx1 - 70); f.ty = f.y; f.speed = { walk: 46, waddle: 34, hop: 42, float: 40 }[f.gait] * (RM() ? .7 : 1);
  while (friends.filter(q => !q.bye).length >= S.max) leave(friends.find(q => !q.bye));
  friends.push(f); if (pv) return f;
  total++; record(src, mine); draw$(); checkGoal(); return f;
}
function record(src, mine) {
  const d = new Date().toDateString(); if (S.log.d !== d) S.log = { d, a: [] };
  const e = S.log.a.find(x => x.id === src.id); e ? e.n++ : S.log.a.push({ id: src.id, name: src.name || '그림 친구', n: 1, mine });
  if (mine) { fx('pop'); return save(); }
  const x = cls().dex; if (x[src.id]) { x[src.id].n++; fx('pop'); } else { x[src.id] = { n: 1, d: today() }; toast(src.name, src.rare === 2 ? '아주 귀한 친구 발견!' : '새로 발견!', src.uri); fx(src.rare === 2 ? 'rare' : 'found'); if (src.rare === 2) confetti(60); }
  save();
}
const leave = f => { f.bye = 1; f.alert = 0; f.wait = 0; f.dir = f.x < (vx0 + vx1) / 2 ? -1 : 1; f.tx = f.dir < 0 ? vx0 - 260 : vx1 + 260; f.ty = f.y; };
const heart = f => bits.push({ k: 'h', x: f.x, y: f.y - f.w * 1.1, t: 0 });
const goalCount = () => S.goalMode === 'total' ? total : friends.filter(f => !f.bye && !f.pv).length;
function checkGoal() { if (S.goalOn && !goalDone && goalCount() >= S.goalN) { goalDone = true; fx('win'); confetti(160); const e = $('#goal'); e.innerHTML = `<h2>목표 성공!</h2><p>친구 ${S.goalN}마리가 모였어요${S.promise ? '<br>약속: ' + esc(S.promise) : ''}</p><button class="b p big" data-act="goalok">좋아요!</button>`; e.hidden = false; } }

function setNoisy(v) {
  if (v === noisy) return; noisy = v; body.classList.toggle('noisy', v); $('#fog').style.opacity = v ? .9 : 0; $('#red').classList.toggle('on', v && S.warn);
  if (v) { fx('shh'); hideIn = 5; quiet *= .6; friends.forEach(f => f.alert = 1); if (S.warn && !RM()) { const w = $('#world'); w.classList.remove('quake'); void w.offsetWidth; w.classList.add('quake'); } }
  else { friends.forEach(f => { if (!f.bye && f.alert) heart(f); f.alert = 0; }); if (friends.length) fx('happy'); }
}
function draw$() {
  const now = friends.filter(f => !f.bye && !f.pv).length, c = $('#cnt'); c.hidden = !S.showCnt; c.querySelector('b').textContent = S.goalOn ? `${goalCount()}/${S.goalN}` : S.cntMode === 'total' ? total : now;
  c.querySelector('.fill').style.width = S.goalOn ? Math.min(100, goalCount() / S.goalN * 100) + '%' : 0;
}

// ── 매 순간 ───────────────────────────────────────
function tick(dt) {
  if (!started || paused) return;
  const stop = noisy;
  if (preview) { if (!stop && (preview.t -= dt) <= 0) { if (preview.q.length) { spawn(preview.q.shift(), true); preview.t = 2; } else if (preview.end) endPreview(); else { preview.end = 1; preview.t = 12; } } }
  else if (!stop) { quiet += dt; if ((nextIn -= dt) <= 0) { spawn(choose()); nextIn = S.freq * 60 * ran(.75, 1.25); } }
  if (stop && S.noisy === 'hide' && (hideIn -= dt) <= 0) { hideIn = 5; const L = friends.filter(f => !f.bye); for (let i = 0, n = Math.max(1, Math.ceil(L.length * .25)); i < n && L.length; i++) leave(L.splice(Math.random() * L.length | 0, 1)[0]); if (L.length || friends.length) fx('leave'); draw$(); }
  for (let i = friends.length; i--;) {
    const f = friends[i]; if (stop && !f.bye) { f.moving = 0; continue; }
    f.t += dt; if (f.hop > 0) f.hop -= dt;
    if (f.wait > 0) { f.wait -= dt; f.moving = 0; if (f.wait <= 0) { const [a, b] = zone(f); f.tx = clamp(f.x + ran(-420, 420), vx0 + 60, vx1 - 60); f.ty = clamp(f.y + ran(-70, 70), a, b); f.dir = f.tx > f.x ? 1 : -1; } continue; }
    const dx = f.tx - f.x, dy = f.ty - f.y, d = Math.hypot(dx, dy), v = f.speed * (f.bye ? 5 : 1) * dt; f.moving = 1;
    if (d <= v) { if (f.bye) { friends.splice(i, 1); draw$(); continue; } f.x = f.tx; f.y = f.ty; f.wait = ran(2, 9); } else { f.x += dx / d * v; f.y += dy / d * v; }
  }
}
function paint(dt, now) {
  g.setTransform(dpr * K, 0, 0, dpr * K, ox * dpr, oy * dpr); g.clearRect(vx0 - 5, -oy / K - 5, W / K + 10, H / K + 10);
  const move = started && !paused, kind = SCENES[S.theme].fall, col = FALL[kind][1], top = -oy / K, vh = 900 - top; g.fillStyle = g.strokeStyle = col;
  for (const p of fall) {
    if (move || !started) { p.p += dt; const sp = noisy ? 2.4 : 1; if (kind === 'bubble') p.y -= dt * .05 * p.r * sp; else if (kind === 'dust') p.x += dt * .015 * p.r; else if (kind !== 'twinkle') p.y += dt * .05 * p.r * sp; if (p.y > 1.03) { p.y = -.03; p.x = Math.random(); } if (p.y < -.03) { p.y = 1.03; p.x = Math.random(); } if (p.x > 1.02) p.x = -.02; }
    const x = vx0 + p.x * (vx1 - vx0) + Math.sin(p.p) * 14, y = top + p.y * vh; g.globalAlpha = .85 * p.r; g.beginPath();
    if (kind === 'bubble') { g.lineWidth = 2; g.arc(x, y, 7 * p.r, 0, 7); g.stroke(); }
    else if (kind === 'leaf' || kind === 'petal') { g.ellipse(x, y, 8 * p.r, 4 * p.r, p.p, 0, 7); g.fill(); }
    else if (kind === 'twinkle') { g.globalAlpha = .5 + .5 * Math.sin(p.p * 2); g.arc(x, top + p.y * vh * .55, 3 * p.r, 0, 7); g.fill(); }
    else { g.arc(x, y, (kind === 'snow' ? 5 : 3) * p.r, 0, 7); g.fill(); }
  }
  g.globalAlpha = 1; friends.sort((a, b) => a.y - b.y);
  for (const f of friends) {
    if (!f.sp.ok) continue; const c = f.sp.c, fl = f.gait === 'float', [a, b] = zone(f), k = fl ? 1 : .82 + .4 * clamp((f.y - a) / (b - a || 1), 0, 1);
    let w = f.w * k, h = w * c.height / c.width; if (f.mine) { const m = Math.min(1, f.w * k * 1.15 / h); w *= m; h *= m; } f.bw = w; f.bh = h;
    let up = 0, rot = 0, sq = 1; const rm = RM(), T = f.t * (f.bye ? 2 : 1);
    if (fl) { up = rm ? 0 : Math.sin(T * 1.6) * 12; rot = rm ? 0 : Math.sin(T * 1.1) * .05; } else if (f.moving && !rm) { if (f.gait === 'hop') { const u = Math.abs(Math.sin(T * 4.2)); up = u * 30 * k; sq = .95 + u * .08; } else if (f.gait === 'waddle') { rot = Math.sin(T * 6) * .11; up = Math.abs(Math.sin(T * 6)) * 4; } else { up = Math.abs(Math.sin(T * 6.5)) * 7; rot = Math.sin(T * 6.5) * .025; } } else if (!rm) sq = 1 + Math.sin(T * 2.4) * .014;
    if (f.hop > 0) up += Math.sin(f.hop / .5 * Math.PI) * 46;
    if (f.alert && !rm) f.x += 0;
    if (!fl) { g.fillStyle = '#1b103033'; g.beginPath(); g.ellipse(f.x, f.y, w * .36 * (1 - up / 200), 7 * k, 0, 0, 7); g.fill(); }
    g.save(); g.translate(f.x, f.y - up); g.rotate(rot); g.scale(f.dir * (f.mine && f.src.flip ? -1 : 1), sq); g.drawImage(c, -w / 2, -h * .97, w, h); g.restore();
    if (f.mine && S.tag && f.src.name) label(f.src.name, f.x, f.y - up - h - 16);
    if (f.alert) { const y = f.y - h * .95 - 34 + (rm ? 0 : Math.sin(now / 120 + f.t) * 3); g.fillStyle = '#fff'; g.beginPath(); g.arc(f.x + 8, y, 21, 0, 7); g.fill(); g.beginPath(); g.moveTo(f.x, y + 15); g.lineTo(f.x + 2, y + 32); g.lineTo(f.x + 16, y + 16); g.fill(); g.fillStyle = '#e2333f'; g.font = '30px Jua'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', f.x + 8, y + 2); }
  }
  for (let i = bits.length; i--;) { const b = bits[i]; b.t += dt; if (b.t > 1.5) { bits.splice(i, 1); continue; } g.globalAlpha = 1 - b.t / 1.5; if (b.k === 'h') { const x = b.x + Math.sin(b.t * 5) * 6, y = b.y - b.t * 46; g.fillStyle = '#ff5c7c'; g.beginPath(); g.moveTo(x, y + 12); g.bezierCurveTo(x - 26, y - 6, x - 12, y - 22, x, y - 8); g.bezierCurveTo(x + 12, y - 22, x + 26, y - 6, x, y + 12); g.fill(); } else label(b.s, b.x, b.y - b.t * 10); g.globalAlpha = 1; }
}
function label(s, x, y) { g.font = '22px Jua'; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(s).width + 26; g.fillStyle = '#fffcf4'; g.beginPath(); g.roundRect ? g.roundRect(x - w / 2, y - 16, w, 32, 16) : g.rect(x - w / 2, y - 16, w, 32); g.fill(); g.fillStyle = '#33262b'; g.fillText(s, x, y + 1); }
cv.addEventListener('pointerdown', e => { if (open) return show(null); if (!started) return; const x = (e.clientX - ox) / K, y = (e.clientY - oy) / K; const f = [...friends].reverse().find(f => f.bw && Math.abs(f.x - x) < f.bw / 2 && y < f.y + 6 && y > f.y - f.bh); if (f && !f.alert) { f.hop = .5; heart(f); if (!f.mine) bits.push({ k: 't', s: f.src.name, x: f.x, y: f.y - f.bh - 18, t: 0 }); fx('tap'); } });

// ── 마이크 ────────────────────────────────────────
const Mic = { on: false, msg: '', list: [], hot: 0, cold: 0, db: -90,
  async start() {
    if (!navigator.mediaDevices?.getUserMedia) return Mic.fail('이 화면에서는 마이크를 쓸 수 없어요. 크롬이나 엣지에서 열어 주세요.');
    try { Mic.stop(); const st = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: S.dev ? { ideal: S.dev } : undefined, echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const ac = Snd.init(); Mic.st = st; Mic.an = ac.createAnalyser(); Mic.an.fftSize = 2048; Mic.src = ac.createMediaStreamSource(st); const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 120; Mic.src.connect(hp); hp.connect(Mic.an); Mic.buf = new Float32Array(2048); Mic.on = true; Mic.msg = ''; S.mic = true; manual = false; setNoisy(false);
      Mic.list = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput'); st.getTracks()[0].onended = () => { Mic.stop(); toast('마이크 연결이 끊겼어요', '쉿! 단추로 이어서 할 수 있어요'); ui(); };
    } catch (e) { Mic.fail(e.name === 'NotFoundError' ? '연결된 마이크를 찾지 못했어요.' : '마이크가 허용되지 않았어요. 주소창 옆 자물쇠에서 마이크를 허용하거나, 크롬·엣지에서 열어 주세요.'); }
    save(); ui(); },
  fail(m) { Mic.on = false; Mic.msg = m; toast('마이크 없이 시작했어요', '쉿! 단추로 알려 줄 수 있어요'); ui(); },
  stop() { Mic.st?.getTracks().forEach(t => { t.onended = null; t.stop(); }); Mic.src?.disconnect(); Mic.on = false; Mic.st = null; level = 0; },
  read(dt) {
    if (!Mic.on) return; Mic.an.getFloatTimeDomainData(Mic.buf); let s = 0; for (const v of Mic.buf) s += v * v; const db = Math.max(-90, 10 * Math.log10(s / 2048 + 1e-9)); Mic.db = db;
    if (calib) { calib.t -= dt; calib.v.push(db); if (calib.t <= 0) nextCalib(); }
    const raw = clamp(12 + (db - S.qDb) / Math.max(8, S.vDb - S.qDb) * 53 + S.sens, 0, 100); level += (raw - level) * Math.min(1, dt * (raw > level ? 9 : 4));
    if (paused || calib) return; const th = S.th[S.level]; if (level > th) { Mic.hot += dt; Mic.cold = 0; } else if (level < th - 4) { Mic.cold += dt; Mic.hot = Math.max(0, Mic.hot - dt * 2); }
    if (!manual) { if (!noisy && Mic.hot > .7) setNoisy(true); else if (noisy && Mic.cold > 1.3) setNoisy(false); }
  } };
function nextCalib() {
  const v = calib.v.sort((a, b) => a - b), m = v[v.length * .6 | 0]; if (!calib.step) { calib.q = m; calib = { step: 1, t: 5, v: [], q: m }; fx('step'); }
  else { const q = calib.q; calib = null; if (m - q < 6) toast('두 소리가 비슷해요', '평소 목소리로 한 번 더 해 주세요'); else { S.qDb = q; S.vDb = m; S.sens = 0; save(); toast('우리 교실에 맞췄어요', '이제 기준선이 우리 반에 딱 맞아요'); fx('found'); } } render();
}
const setShh = v => { manual = v; if (paused) return ui(); setNoisy(v); if (!v) Mic.hot = 0; ui(); };

// ── 떠 있는 것들 ────────────────────────────────────
const SZ = { s: .72, m: 1, l: 1.5 };
function place() {
  const p = (e, pos, dx, dy) => { if (e.hidden) return; if (!pos) { e.style.left = e.style.top = e.style.right = e.style.bottom = e.style.transform = ''; return; } e.style.right = e.style.bottom = 'auto'; e.style.transform = 'none'; e.style.left = clamp(pos[0] * W, 4, Math.max(4, W - e.offsetWidth - 4)) + 'px'; e.style.top = clamp(pos[1] * H, 4, Math.max(4, H - e.offsetHeight - 4)) + 'px'; };
  p($('#sign'), S.sPos); p($('#timer'), S.tPos); $('#sign').classList.toggle('moved', !!S.sPos || W <= 700);
}
const drag = (e, key) => { let d; e.addEventListener('pointerdown', v => { if (v.target.closest('button')) return; const r = e.getBoundingClientRect(); d = [v.clientX - r.left, v.clientY - r.top]; e.setPointerCapture(v.pointerId); }); e.addEventListener('pointermove', v => { if (d) { S[key] = [(v.clientX - d[0]) / W, (v.clientY - d[1]) / H]; place(); } }); e.addEventListener('pointerup', () => { d = null; save(); }); e.addEventListener('dblclick', () => { S[key] = null; place(); save(); }); };
drag($('#sign'), 'sPos'); drag($('#timer'), 'tPos');
function ui() {
  const root = document.documentElement.style; root.setProperty('--a', S.alpha / 100); body.classList.toggle('rm', RM());
  $('#lvl').hidden = !S.showLv; $('#lvl').innerHTML = `<span class="lv" style="background:${LV[S.level][2]}">${S.level}</span><span>${LV[S.level][0]}</span>`;
  const s = $('#sign'); s.hidden = !S.signOn || !S.sign.trim(); s.style.fontSize = (W <= 700 ? 25 : 32) * SZ[S.sSize] + 'px'; s.innerHTML = (S.sIcon === 'none' ? '' : ic(S.sIcon)) + `<span>${esc(S.sign)}</span>`;
  $('#meter').hidden = !Mic.on || !S.meter; $('#meter').className = 'float ' + S.mSize; $('#cloud').toggleAttribute('hidden', !Mic.on || !S.cloud);
  const pl = $('#pill'); pl.hidden = !(paused || preview); pl.textContent = paused ? '잠시 멈췄어요' : '미리보기 중'; pl.style.top = paused ? '' : (W <= 700 ? '150px' : '92px');
  const D = [['pause', paused ? 'play' : 'pause', paused ? '계속하기' : '일시정지'], ['again', 'again', '처음부터'], ['sign', 'sign', '표지판', 1], ['theme', 'theme', '테마', 1], ['noise', 'noise', '백색소음', 1], ['timer', 'timer', '타이머', 1], ['cast', 'cast', '등장 친구', 1], ['draw', 'draw', '그림 친구', 1], ['dex', 'dex', '도감', 1], ['settings', 'set', '설정', 1], ['full', 'full', '전체 화면']];
  const k = $('#dock'), sl = k.scrollLeft; k.innerHTML = `<button class="sh" data-act="shh" aria-pressed="${manual}">쉿!</button>` + D.map(([a, i, t, o]) => `<button ${o ? `data-open="${a}" aria-expanded="${open === a}"` : `data-act="${a}"`}>${ic(i)}${t}</button>`).join(''); k.scrollLeft = sl;
  draw$(); drawTimer(); place();
}
const meters = () => { if (!Mic.on) return; const th = S.th[S.level], c = level > th ? '#e2333f' : level > th - 10 ? '#f0962a' : '#4aa564'; document.querySelectorAll('.bar').forEach(b => { b.firstChild.style.width = level + '%'; b.firstChild.style.background = c; b.lastChild.style.left = th + '%'; }); $('#meter b').textContent = Math.round(level); if (S.cloud) { $('#cloud').style.transform = `scale(${.6 + level / 80})`; $('#cloud path').setAttribute('fill', level > th ? '#ff9a9a' : level > th - 10 ? '#ffe0a8' : '#fff'); $('#cf').innerHTML = level > th ? '<path d="M52 50l10 6M96 50l-10 6M64 74q11-10 22 0"/>' : '<path d="M54 54q6 6 12 0M84 54q6 6 12 0M68 68q7 6 14 0"/>'; } };
let tt; const toast = (a, b = '', img = '') => { const e = $('#toast'); e.hidden = true; void e.offsetWidth; e.innerHTML = (img ? `<img src="${img}" alt="">` : '') + `<span>${b ? `<small>${esc(b)}</small>` : ''}${esc(a)}</span>`; e.hidden = false; clearTimeout(tt); tt = setTimeout(() => e.hidden = true, 3600); };
const cg = $('#conf').getContext('2d'); let cf = [];
const confetti = n => { if (RM()) return; for (let i = 0; i < n; i++) cf.push({ x: Math.random() * W, y: ran(-H * .5, -10), v: ran(180, 380), r: ran(5, 11), p: ran(0, 6), c: pick(['#ff6b6b', '#ffd45e', '#5bc58a', '#5bb0f0', '#c79bff']) }); };
const conf = dt => { if (!cf.length) return; cg.clearRect(0, 0, W, H); cf = cf.filter(p => p.y < H + 20); for (const p of cf) { p.y += p.v * dt; p.p += dt * 6; cg.fillStyle = p.c; cg.save(); cg.translate(p.x + Math.sin(p.p) * 14, p.y); cg.rotate(p.p); cg.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 1.6); cg.restore(); } if (!cf.length) cg.clearRect(0, 0, W, H); };

// ── 타이머 ────────────────────────────────────────
const tLeft = () => timer ? timer.run ? Math.max(0, Math.ceil((timer.end - Date.now()) / 1000)) : timer.left : 0;
let tShown = '';
function drawTimer(force = true) {
  const e = $('#timer'); if (!timer) { e.hidden = true; return; } const L = tLeft(), k = timer.all ? L / timer.all : 0, key = L + timer.run + S.tView; if (!force && key === tShown) return; tShown = key; e.hidden = false; e.style.fontSize = 16 * SZ[S.tSize] + 'px'; e.classList.toggle('done', !!timer.done);
  let v; if (S.tView === 'num') v = `<div class="t">${mmss(L)}</div>`;
  else if (S.tView === 'ring') { const a = k * Math.PI * 2, x = 60 + 50 * Math.sin(a), y = 60 - 50 * Math.cos(a); v = `<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="54" fill="#fff" stroke="#33262b" stroke-width="5"/>${k >= 1 ? '<circle cx="60" cy="60" r="50" fill="var(--ac)"/>' : `<path d="M60 60V10A50 50 0 ${k > .5 ? 1 : 0} 1 ${x} ${y}Z" fill="var(--ac)"/>`}<circle cx="60" cy="60" r="26" fill="#fffcf4"/><text x="60" y="67" text-anchor="middle" font-family="Jua" font-size="18" fill="#33262b">${mmss(L)}</text></svg>`; }
  else { const u = 14 + (1 - k) * 42, d = 106 - (1 - k) * 38; v = `<svg viewBox="0 0 120 124"><clipPath id="ha"><path d="M30 14H90Q90 44 62 60H58Q30 44 30 14Z"/></clipPath><clipPath id="hb"><path d="M58 60H62Q90 76 90 106H30Q30 76 58 60Z"/></clipPath><path d="M30 14H90Q90 44 62 60Q90 76 90 106H30Q30 76 58 60Q30 44 30 14Z" fill="#eaf6fb"/><rect clip-path="url(#ha)" x="20" y="${u}" width="80" height="60" fill="#f0b44c"/><path clip-path="url(#hb)" d="M20 124V${d + 10}Q60 ${d - 14} 100 ${d + 10}V124Z" fill="#f0b44c"/>${timer.run && L ? '<path d="M60 56V104" stroke="#f0b44c" stroke-width="3"/>' : ''}<path d="M30 14H90Q90 44 62 60Q90 76 90 106H30Q30 76 58 60Q30 44 30 14Z" fill="none" stroke="#33262b" stroke-width="4"/><path d="M22 12H98M22 108H98" stroke="#8a5a38" stroke-width="9" stroke-linecap="round"/></svg><div style="font:400 1.5em Jua">${mmss(L)}</div>`; }
  e.innerHTML = v + `<div class="r">${timer.done ? '<b>시간이 끝났어요</b>' : `<button data-act="tpause">${timer.run ? '멈춤' : '계속'}</button>`}<button data-act="tstop">${timer.done ? '닫기' : '끝내기'}</button></div>`; if (force) return; place();
}
function timerTick() { if (!timer) return; if (timer.run && !timer.done && tLeft() <= 0) { timer = { ...timer, run: false, left: 0, done: true }; if (S.tBell && Snd.init()) Snd.fx('bell', Math.max(45, S.fxVol)); confetti(80); if (S.tFade && S.nOn) { Snd.fade(8); setTimeout(() => { S.nOn = false; noise(); save(); render(); }, 8000); } } drawTimer(false); }

const noise = () => { if (started) Snd.mix(S.nOn && !paused, S.nVol, S.mix); };
const nextGap = () => nextIn = Math.min(nextIn, S.freq * 60 * ran(.75, 1.25));
const endPreview = () => { preview = null; friends.filter(f => f.pv).forEach(leave); ui(); render(); };
function setTheme(k) { S.theme = k; dexTab = k; S.mix = { ...SCENES[k].noise }; friends.length = 0; preview = null; scene(); noise(); nextIn = Math.min(nextIn, 4); }

// ── 창 ───────────────────────────────────────────
const A = (k, v) => `data-set="${k}" data-v='${JSON.stringify(v)}' aria-pressed="${S[k] === v}"`;
const sw = (k, t) => `<label class="sw"><input type="checkbox" data-tg="${k}" ${S[k] ? 'checked' : ''}>${t}</label>`;
const seg = (k, a) => `<div class="seg">${a.map(([v, t, l]) => `<button ${A(k, v)} ${l ? `aria-label="${l}"` : ''}>${t}</button>`).join('')}</div>`;
const card = (k, v, t, s, pre = '') => `<button class="card" ${A(k, v)}>${pre}<span><b>${t}</b><small>${s}</small></span></button>`;
const rng = (k, t, a, b, v = S[k], u = '') => `<label class="rg"><span>${t}</span><input type="range" data-rg="${k}" data-u="${u}" min="${a}" max="${b}" value="${v}"><output>${Math.round(v)}${u}</output></label>`;
const sml = [['s', '작게'], ['m', '보통'], ['l', '크게']];
const levels = () => `<div class="cards">${LV.map((l, i) => card('level', i, l[0], l[1], `<span class="lv" style="background:${l[2]}">${i}</span>`)).join('')}</div>`;
const themes = () => Object.entries(SCENES).map(([k, s]) => `<button class="card th" data-theme="${k}" aria-pressed="${S.theme === k}"><img src="${thumb(k)}" alt=""><span><b>${s.name}</b><small>${s.sub}</small></span></button>`).join('');
const PN = {
  goal: () => ['오늘의 목표', `<div class="row"><span>친구</span><button class="b" data-act="gm" aria-label="한 마리 줄이기">−</button><b class="jua" style="font-size:36px">${S.goalN}</b><button class="b" data-act="gp" aria-label="한 마리 늘리기">+</button><span>마리가 모이면 성공</span></div><div class="chips">${[5, 10, 15, 20, 30].map(n => `<button class="b" ${A('goalN', n)}>${n}마리</button>`).join('')}</div><p class="hint">켜면 왼쪽 위 마리 수가 막대처럼 차올라요.</p><div>세는 방법</div>${seg('goalMode', [['total', '온 친구 모두'], ['now', '지금 있는 친구']])}<label>성공하면<input type="text" id="promise" data-tx="promise" maxlength="30" placeholder="약속 (예: 자유 시간 5분)" value="${esc(S.promise)}"></label><div class="chips">${['자유 시간 5분', '칭찬 도장', '보드게임', '바깥 놀이'].map(t => `<button class="b" ${A('promise', t)}>${t}</button>`).join('')}</div>`, 'goalOn'],
  level: () => ['목소리 크기', levels() + '<p class="hint">활동에 맞는 단계를 고르면 기준선이 함께 바뀌어요. 숫자 키 0~3으로도 바꿀 수 있어요.</p>'],
  sign: () => ['활동 표지판', `<textarea id="signtx" data-tx="sign" rows="2" maxlength="20" aria-label="표지판 문구" placeholder="문구 (20자까지, 두 줄)">${esc(S.sign)}</textarea><div class="chips">${[['집중 시간', 'pencil'], ['조용히 독서 중', 'book'], ['짝 활동 중', 'pair'], ['모둠 활동 중', 'group'], ['시험 중', 'shh'], ['자습 시간', 'pencil'], ['정리 시간', 'none']].map(([t, i]) => `<button class="b" data-sign="${t}|${i}" aria-pressed="${S.sign === t}">${t}</button>`).join('')}</div><div>그림</div>${seg('sIcon', [['none', '없음'], ['book', ic('book'), '책'], ['pencil', ic('pencil'), '연필'], ['pair', ic('pair'), '짝'], ['group', ic('group'), '모둠'], ['shh', ic('shh'), '쉿']])}<div>크기</div>${seg('sSize', sml)}<p class="hint">표지판을 끌어서 옮기고, 두 번 누르면 제자리로 돌아와요.</p>`, 'signOn'],
  theme: () => ['테마', `<div class="cards two">${themes()}</div>`],
  noise: () => ['백색소음', rng('nVol', '전체 음량', 0, 100) + `<p class="hint">소리는 3개까지 겹칠 수 있어요.</p><div class="chips">${Object.entries(NOISES).map(([k, t]) => `<button class="b" data-mix="${k}" aria-pressed="${k in S.mix}">${t}</button>`).join('')}</div>${Object.keys(S.mix).map(k => rng('mix.' + k, NOISES[k], 0, 100, S.mix[k])).join('')}<button class="b" data-act="mixdef">테마 기본 소리로</button><p class="hint">마이크는 스피커에서 멀리 두세요. 브라운 노이즈·빗소리·파도처럼 낮은 소리가 마이크에 덜 섞여요.</p>`, 'nOn'],
  timer: () => ['집중 타이머', `<div class="row" style="justify-content:center"><input type="number" id="tmin" data-nm="tMin" min="0" max="180" inputmode="numeric" value="${S.tMin}" aria-label="분">분<input type="number" id="tsec" data-nm="tSec" min="0" max="59" inputmode="numeric" value="${S.tSec}" aria-label="초">초</div><div class="chips">${[5, 10, 15, 20, 40, 45, 50].map(n => `<button class="b" data-min="${n}" aria-pressed="${S.tMin === n && !S.tSec}">${n}분</button>`).join('')}</div><div>표시</div>${seg('tView', [['num', '숫자'], ['ring', '원형'], ['sand', '모래시계']])}<div>크기</div>${seg('tSize', sml)}${sw('tBell', '끝나면 종소리')}${sw('tNoise', '시작할 때 백색소음 켜기')}${sw('tFade', '끝나면 백색소음 서서히 끄기')}<button class="b p big" id="tgo" data-act="tstart">${mmss(S.tMin * 60 + S.tSec)} 시작</button>`],
  cast: () => ['등장 친구', `<div class="cards">${card('cast', 'base', '기본 친구만', '테마마다 정해진 친구들이 와요')}${card('cast', 'mix', '기본 친구 + 그림 친구', '우리 반이 그린 친구도 섞여서 와요')}${card('cast', 'draw', '그림 친구만', '우리 반이 그린 친구만 와요')}</div><p class="hint">${myDraws().length ? `${esc(cls().name)} 그림 친구 ${myDraws().length}명이 기다리고 있어요.` : '아직 그림 친구가 없어요. 없을 때는 기본 친구가 와요.'}</p>${sw('tag', '그림 친구 이름표 보이기')}<button class="b" data-open="draw">그림 친구 만들기</button>`],
  draw: () => { const m = myDraws(); return [`그림 친구 <small class="hint">${esc(cls().name)} · ${m.length}/40명</small>`, camOn ? `<video id="cam" autoplay playsinline muted style="width:100%;max-height:52vh;border-radius:18px;background:#000"></video><div class="row"><button class="b p big" data-act="shoot">찰칵!</button><button class="b" data-act="camoff">그만하기</button></div>` : `<div class="row"><button class="b p" data-act="pick">사진 고르기</button><button class="b" data-act="camera">카메라로 찍기</button></div><p class="hint">흰 종이에 그린 그림을 밝은 곳에서, 위에서 찍어 주세요. 여러 장을 한꺼번에 골라도 되고 이 화면에 끌어다 놓아도 돼요. 사진은 이 기기에만 저장돼요.</p>${busy ? `<p>${busy}</p>` : ''}<div class="dw">${m.map(d => `<div><div class="pv"><img src="${d.img}" alt="${esc(d.name)}" ${d.flip ? 'style="transform:scaleX(-1)"' : ''}></div><input type="text" id="n${d.id}" data-dn="${d.id}" maxlength="10" value="${esc(d.name)}" placeholder="이름" aria-label="이름"><div class="seg">${sml.map(([v, t]) => `<button data-ds="${d.id}|size|${v}" aria-pressed="${d.size === v}">${t}</button>`).join('')}</div><div class="chips">${[['walk', '살금살금'], ['waddle', '뒤뚱뒤뚱'], ['hop', '깡충깡충'], ['float', '둥실둥실']].map(([v, t]) => `<button class="b" style="padding:4px 11px;font-size:14px" data-ds="${d.id}|gait|${v}" aria-pressed="${d.gait === v}">${t}</button>`).join('')}</div><label class="rg" style="grid-template-columns:auto 1fr"><span>종이 지우기</span><input type="range" data-cut="${d.id}" min="0" max="100" value="${d.cut}"></label><div class="row"><button class="b" data-ds="${d.id}|flip|${d.flip ? '' : 1}">좌우 바꾸기</button><button class="b" data-call="${d.id}">불러보기</button><button class="lnk" data-act="deldraw" data-id="${d.id}" data-sure="1">지우기</button></div></div>`).join('')}</div>`, 0, 1]; },
  dex: () => { const c = cls(), L = friendList[dexTab], n = L.filter(f => c.dex[f.id]).length, all = Object.keys(c.dex).filter(k => friendById[k]).length; const kind = ['자주 만나요|조용하면 가장 먼저 놀러 오는 친구들이에요.', '가끔 만나요|조용한 시간이 쌓여야 얼굴을 내밀어요.', '아주 귀해요|오래 조용해야 만날 수 있는 귀한 친구예요.']; return [`우리 반 도감 <small class="hint">${esc(c.name)} · 이 테마 ${n}/${L.length}종, 모두 ${all}/73종</small>`, `<div class="chips">${S.cls.map(k => `<button class="b" data-cls="${k.id}" aria-pressed="${k.id === c.id}">${esc(k.name)}</button>`).join('')}<button class="b" data-act="addcls">+ 반 추가</button></div><div class="row"><input type="text" id="cname" data-cn="1" maxlength="12" value="${esc(c.name)}" aria-label="반 이름" style="width:170px"><button class="lnk" data-act="cleardex" data-sure="1">이 반 도감 비우기</button>${S.cls.length > 1 ? '<button class="lnk" data-act="delcls" data-sure="1">이 반 지우기</button>' : ''}</div><div class="chips">${Object.entries(SCENES).map(([k, s]) => `<button class="b" data-tab="${k}" aria-pressed="${dexTab === k}">${s.name}</button>`).join('')}</div>${kind.map((t, r) => { const [a, b] = t.split('|'); return `<h3>${a}</h3><p class="hint" style="margin-top:-12px">${b}</p><div class="dex">${L.filter(f => f.rare === r).map(f => { const x = c.dex[f.id]; return `<div class="fr r${r} ${x ? 'yes' : 'no'}"><img src="${f.uri}" alt="">${x ? `<b>${f.name}</b>${x.n}번 만났어요<br>처음 ${esc(x.d)}` : '아직 못 만났어요'}</div>`; }).join('')}</div>`; }).join('')}<p class="hint">도감은 이 기기에만 저장돼요. 파일로 내보내 다른 컴퓨터로 옮길 수 있어요.</p><div class="row"><button class="b" data-act="export">내보내기</button><button class="b" data-act="import">가져오기</button></div>`, 0, 1]; },
  log: () => { const a = S.log.d === new Date().toDateString() ? S.log.a : []; return ['오늘 만난 친구', a.length ? `<div class="dex">${a.map(x => { const d = x.mine && draws.find(q => q.id === x.id), u = d ? d.img : friendById[x.id]?.uri; return `<div class="fr yes">${u ? `<img src="${u}" alt="">` : ''}<b>${esc(x.name)}</b>${x.n}번</div>`; }).join('')}</div>` : '<p>아직 만난 친구가 없어요. 조용히 기다려 볼까요?</p>', 0, 1]; },
  help: () => ['도움말', `<h3>이렇게 써요</h3><p>교실이 조용하면 친구들이 한 마리씩 놀러 와요. 소리가 기준선을 넘으면 깜짝 놀라 멈추고, 계속 시끄러우면 하나둘 숨어요.</p><p>마이크가 없으면 「쉿!」 단추를 누르세요. 다시 누르면 조용해진 것으로 알아요.</p><h3>단축키</h3><div class="keys" style="justify-content:start">${KEYS.map(([k, t]) => `<span><kbd>${k}</kbd> ${t}</span>`).join('')}</div><h3>마이크와 저장</h3><p>소리 크기만 재고 녹음하거나 보내지 않아요. 설정, 도감, 그림 친구는 이 기기의 브라우저에만 남아요.</p>`],
  settings: () => ['설정', `<h3>마이크</h3>${Mic.on ? `<select id="dev" aria-label="마이크 장치">${Mic.list.map(d => `<option value="${esc(d.deviceId)}" ${d.deviceId === S.dev ? 'selected' : ''}>${esc(d.label || '마이크')}</option>`).join('')}</select><button class="b" data-act="micoff">마이크 끄기</button>` : `<button class="b p" data-act="micon">마이크 켜기</button><p class="hint">${Mic.msg || '마이크 없이 쓰는 중이에요. 「쉿!」 단추나 H 키로 켜고 꺼요.'}</p>`}
<h3>소음계</h3><div class="bar" style="flex:none"><i></i><u style="left:${S.th[S.level]}%"></u></div>${rng('sens', '소리 민감도', -30, 30)}<p class="hint">막대가 너무 쉽게 차면 왼쪽, 잘 오르지 않으면 오른쪽으로 옮겨 주세요.</p>${sw('meter', '화면에 소리 막대 보이기')}${seg('mSize', sml)}<p class="hint">0~100은 우리 교실에 맞춘 크기예요. 데시벨 값은 아니에요. 기준선에 가까우면 주황, 넘으면 빨강이에요.</p>${sw('cloud', '화면에 소리 구름 보이기')}
<h3>목소리 크기와 기준선</h3>${levels()}${rng('th', '기준선', 10, 95, S.th[S.level])}<p class="hint">옮긴 자리는 ${S.level}단계 「${LV[S.level][0]}」에 기억해요.</p>${sw('showLv', '화면에 목소리 크기 보이기')}
<h3>우리 교실에 맞추기</h3>${calib ? `<p class="jua" style="font-size:26px;text-align:center">${calib.step ? '이제 평소 목소리로 이야기해요' : '모두 조용히 해 주세요'} <b id="cal"></b></p>` : `<p class="hint">5초는 조용히, 5초는 평소 목소리로 우리 반 소리를 배워요.</p><button class="b" data-act="calib" ${Mic.on ? '' : 'disabled'}>${Mic.on ? '맞추기 시작' : '마이크를 켜면 쓸 수 있어요'}</button>`}
<h3>시끄러울 때</h3><div class="cards">${card('noisy', 'hide', '친구들이 숨어요', '모두 멈췄다가 조용해질 때까지 5초마다 몇 마리씩 숨어요')}${card('noisy', 'freeze', '장면이 멈춰요', '친구들은 그대로, 새 친구는 오지 않아요')}</div>${sw('warn', '빨간 테두리와 화면 흔들림으로 경고하기')}
<h3>등장 빈도</h3><div class="cards two">${[[8, '느긋하게', '약 8분에 한 마리'], [5, '보통', '약 5분에 한 마리'], [2, '활발하게', '약 2분에 한 마리']].map(([v, t, s]) => `<button class="card" data-freq="${v}" aria-pressed="${!S.custom && S.freq === v}"><span><b>${t}</b><small>${s}</small></span></button>`).join('')}<button class="card" data-freq="0" aria-pressed="${S.custom}"><span><b>직접 정하기</b><small>1~30분</small></span></button></div>${S.custom ? rng('freq', '한 마리에', 1, 30, S.freq, '분') : ''}
<h3>마리 수</h3>${sw('showCnt', '화면에 마리 수 보이기')}${seg('cntMode', [['total', '누적 등장 수'], ['now', '지금 있는 수']])}<button class="b" data-open="goal">오늘의 목표 정하기</button>
<h3>미리보기</h3><p class="hint">이 테마의 모든 친구를 2초 간격으로 불러 봐요. 도감과 마리 수에는 남지 않아요.</p><button class="b" data-act="preview">${preview ? '미리보기 끝내기' : '모든 친구 불러보기'}</button>
<h3>효과음</h3>${sw('fx', '효과음')}${rng('fxVol', '크기', 0, 100)}
<h3>화면</h3><div>움직임 줄이기</div>${seg('motion', [['auto', '자동'], ['on', '켜기'], ['off', '끄기']])}${sw('intro', '시작할 때 소개 보기')}<div>아래 단추 숨기기</div>${seg('hide', [['full', '전체 화면에서'], ['always', '늘'], ['never', '안 숨김']])}<p class="hint">4초 동안 움직임이 없으면 단추가 사라져요. 마리 수와 소리 막대는 남아요.</p>${rng('alpha', '창 투명도', 0, 80, S.alpha, '%')}${rng('max', '한 화면 친구 수', 5, 40)}
<h3>기록</h3><div class="chips"><button class="b" data-open="log">오늘 만난 친구</button><button class="b" data-open="help">도움말</button><button class="b" data-act="guide">처음 안내 다시 보기</button><button class="b" data-act="wipe" data-sure="1">모든 기록 지우기</button></div>`],
};
const KEYS = [['Space', '일시정지'], ['H', '쉿!'], ['0~3', '목소리 크기'], ['F', '전체 화면'], ['S', '설정'], ['T', '타이머'], ['C', '도감'], ['Esc', '창 닫기']];
let camOn = null, busy = '';
function render() {
  const p = $('#panel'); if (!open) { p.hidden = true; return; } const act = document.activeElement, fid = act?.id && p.contains(act) ? act.id : '', sc = p.querySelector('.bd')?.scrollTop || 0, same = p.dataset.o === open, [t, h, tg, wide] = PN[open]();
  p.hidden = false; p.className = wide ? 'wide' : ''; p.dataset.o = open; p.setAttribute('aria-label', open); p.innerHTML = `<header><h2>${t}</h2>${tg ? `<label class="sw"><input type="checkbox" data-tg="${tg}" aria-label="켜기" ${S[tg] ? 'checked' : ''}></label>` : ''}<button class="x" data-act="close" aria-label="닫기">${ic('x')}</button></header><div class="bd">${h}</div>`;
  if (same) p.querySelector('.bd').scrollTop = sc; if (fid) document.getElementById(fid)?.focus(); if (camOn && open === 'draw') $('#cam').srcObject = camOn;
}
function show(n) { if (camOn && n !== 'draw') camStop(); open = open === n ? null : n; if (open === 'dex') dexTab = S.theme; render(); ui(); }
const camStop = () => { camOn?.getTracks().forEach(t => t.stop()); camOn = null; };

const after = k => { save(); if (['nVol', 'nOn', 'mix'].includes(k)) noise(); if (k === 'motion') Flakes(); if (k === 'goalOn' || k === 'goalN' || k === 'goalMode') { goalDone = goalCount() >= S.goalN; } if (k === 'warn') $('#red').classList.toggle('on', noisy && S.warn); if (k === 'level') { Mic.hot = Mic.cold = 0; } ui(); };
async function addFiles(files) {
  files = [...files].filter(f => f.type.startsWith('image/')); if (!files.length) return; let room = 40 - myDraws().length, bad = 0;
  for (let i = 0; i < files.length; i++) { if (room <= 0) { toast('한 반에 40명까지예요', '더 넣으려면 몇 명을 지워 주세요'); break; } busy = `오려 내는 중이에요 (${i + 1}/${files.length})`; if (open === 'draw') render(); await new Promise(r => setTimeout(r, 20)); try { const src = await shrink(files[i]), img = await cutout(src); if (!img) { bad++; continue; } const d = { id: 'd' + Date.now().toString(36) + i, cls: cls().id, name: '', size: 'm', gait: pick(['walk', 'waddle', 'hop']), flip: '', cut: 50, src, img, v: 0 }; draws.push(d); await DB.put(d); room--; } catch (e) { bad++; } }
  busy = ''; if (S.cast === 'base' && myDraws().length) { S.cast = 'mix'; save(); toast('그림 친구도 함께 나와요', '등장 친구에서 바꿀 수 있어요'); } if (bad) toast(`${bad}장은 그림을 찾지 못했어요`, '밝은 곳에서 다시 찍어 주세요'); render();
}
async function saveFile(name, text) {
  let d = null; try { d = window.claude?.use && await window.claude.use('downloads'); } catch (e) { }
  if (d) { try { await d.save({ filename: name, data: text }); } catch (e) { toast('저장하지 않았어요'); } return; }
  if (window.claude?.use) return toast('여기서는 파일로 저장할 수 없어요'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
async function doImport(f) {
  try { const j = JSON.parse(await f.text()); if (j.app !== 'shh-friends' || !Array.isArray(j.cls)) throw 0; let n = 0;
    for (const c of j.cls.slice(0, 30)) { let t = S.cls.find(k => k.name === c.name); if (!t) S.cls.push(t = { id: 'c' + Date.now().toString(36) + n, name: String(c.name).slice(0, 12), dex: {} }); n++; for (const k in c.dex) if (friendById[k]) { const x = c.dex[k], q = t.dex[k]; t.dex[k] = { n: Math.max(+x.n || 1, q?.n || 0), d: q?.d || String(x.d).slice(0, 16) }; }
      for (const d of (j.draws || []).filter(d => d.cls === c.id && /^data:image\/(png|jpeg);base64,[\w+/=]+$/.test(d.img) && /^data:image\/(png|jpeg);base64,[\w+/=]+$/.test(d.src))) { if (draws.some(x => x.id === d.id) || draws.filter(x => x.cls === t.id).length >= 40) continue; const o = { id: String(d.id).replace(/\W/g, '').slice(0, 30), cls: t.id, name: String(d.name || '').slice(0, 10), size: SZ[d.size] ? d.size : 'm', gait: ['walk', 'waddle', 'hop', 'float'].includes(d.gait) ? d.gait : 'walk', flip: d.flip ? '1' : '', cut: clamp(+d.cut || 50, 0, 100), src: d.src, img: d.img, v: 0 }; draws.push(o); await DB.put(o); } }
    save(); toast('도감을 가져왔어요', `${n}개 반`); render();
  } catch (e) { toast('이 파일은 읽을 수 없어요', '내보내기로 만든 파일을 골라 주세요'); }
}

const ACT = {
  close: () => show(null), shh: () => setShh(!manual), goalok: () => $('#goal').hidden = true,
  pause: () => { paused = !paused; if (paused) { setNoisy(false); } else if (manual) setNoisy(true); noise(); ui(); },
  again: () => { friends.length = 0; total = 0; quiet = 0; nextIn = 6; goalDone = false; preview = null; paused = false; manual = false; Mic.hot = 0; setNoisy(false); noise(); toast('처음부터 다시 시작해요', '도감은 그대로 있어요'); ui(); render(); },
  full: () => { try { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); p?.catch(() => toast('전체 화면을 켤 수 없어요')); } catch (e) { toast('이 기기는 전체 화면을 지원하지 않아요'); } },
  gm: () => { S.goalN = Math.max(1, S.goalN - 1); after('goalN'); render(); }, gp: () => { S.goalN = Math.min(99, S.goalN + 1); after('goalN'); render(); },
  mixdef: () => { S.mix = { ...SCENES[S.theme].noise }; after('mix'); render(); },
  tstart: () => { const n = S.tMin * 60 + S.tSec; if (!n) return toast('시간을 먼저 정해 주세요'); Snd.init(); timer = { all: n, end: Date.now() + n * 1000, run: true }; if (S.tNoise) { S.nOn = true; } show(null); after('nOn'); },
  tpause: () => { if (timer.run) timer = { ...timer, run: false, left: tLeft() }; else timer = { ...timer, run: true, end: Date.now() + timer.left * 1000 }; drawTimer(); }, tstop: () => { timer = null; drawTimer(); },
  micon: async () => { await Mic.start(); render(); }, micoff: () => { Mic.stop(); S.mic = false; if (!manual) setNoisy(false); save(); ui(); render(); },
  calib: () => { if (Mic.on) { calib = { step: 0, t: 5, v: [] }; setNoisy(false); render(); } },
  preview: () => { if (preview) return endPreview(); preview = { q: [...friendList[S.theme]], t: 0 }; show(null); },
  guide: () => { show(null); step = 0; startUI(); },
  wipe: async () => { S = { ...DEF(), done: true, intro: S.intro }; draws = []; await DB.clear(); friends.length = 0; total = 0; Mic.on && (S.mic = true); scene(); noise(); save(); ui(); render(); toast('모두 지웠어요'); },
  pick: () => $('#pick').click(), import: () => $('#imp').click(),
  camera: async () => { try { camOn = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } }); render(); } catch (e) { $('#snap').click(); } },
  camoff: () => { camStop(); render(); },
  shoot: async () => { const v = $('#cam'), c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; if (!c.width) return; c.getContext('2d').drawImage(v, 0, 0); fx('step'); const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .92)); camStop(); addFiles([b]); },
  deldraw: async e => { const id = e.dataset.id; draws = draws.filter(d => d.id !== id); await DB.del(id); friends.filter(f => f.src.id === id).forEach(leave); render(); },
  addcls: () => { const c = { id: 'c' + Date.now().toString(36), name: `${S.cls.length + 1}반`, dex: {} }; S.cls.push(c); S.cur = c.id; save(); render(); },
  delcls: () => { const id = S.cur; draws.filter(d => d.cls === id).forEach(d => DB.del(d.id)); draws = draws.filter(d => d.cls !== id); S.cls = S.cls.filter(c => c.id !== id); S.cur = S.cls[0].id; save(); render(); },
  cleardex: () => { cls().dex = {}; save(); render(); },
  export: () => saveFile(`shh-dogam-${new Date().toLocaleDateString('sv')}.json`, JSON.stringify({ app: 'shh-friends', v: 1, cls: S.cls, draws })),
  next: () => { step++; startUI(); }, back: () => { step--; startUI(); }, go: () => begin(),
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.sure && !b.classList.contains('ok')) { const t = b.textContent; b.classList.add('ok'); b.textContent = '한 번 더 누르면 지워요'; setTimeout(() => { if (b.isConnected) { b.classList.remove('ok'); b.textContent = t; } }, 3000); return; }
  if (d.act) return ACT[d.act](b); if (d.open) return show(d.open);
  if (d.set) { S[d.set] = JSON.parse(d.v); after(d.set); if (d.set === 'mic') return startUI(); return render(); }
  if (d.theme) { setTheme(d.theme); save(); ui(); if (!started || !$('#start').hidden) startUI(); return render(); }
  if (d.sign) { [S.sign, S.sIcon] = d.sign.split('|'); S.signOn = true; after('sign'); return render(); }
  if (d.mix) { if (d.mix in S.mix) delete S.mix[d.mix]; else { const k = Object.keys(S.mix); if (k.length >= 3) return toast('소리는 3개까지 겹칠 수 있어요', '하나를 먼저 꺼 주세요'); S.mix[d.mix] = 40; S.nOn = true; } after('mix'); return render(); }
  if (d.min) { S.tMin = +d.min; S.tSec = 0; save(); return render(); }
  if (d.freq) { S.custom = d.freq === '0'; if (!S.custom) S.freq = +d.freq; nextGap(); save(); return render(); }
  if (d.tab) { dexTab = d.tab; return render(); } if (d.cls) { S.cur = d.cls; save(); return render(); }
  if (d.ds) { const [id, k, v] = d.ds.split('|'), x = draws.find(q => q.id === id); x[k] = v; DB.put(x); friends.filter(f => f.src.id === id).forEach(f => { f.gait = x.gait; f.w = 128 * { s: .65, m: .92, l: 1.35 }[x.size]; f.ty = f.y = clamp(f.y, ...zone(f)); }); return render(); }
  if (d.call) { spawn(draws.find(q => q.id === d.call), true); return show(null); }
});
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset; if (d.rg) { const v = +t.value; t.nextElementSibling.textContent = v + d.u; if (d.rg.startsWith('mix.')) S.mix[d.rg.slice(4)] = v; else if (d.rg === 'th') S.th[S.level] = v; else S[d.rg] = v; if (d.rg === 'freq') nextGap(); if (d.rg === 'nVol' || d.rg.startsWith('mix')) noise(); if (d.rg === 'alpha') document.documentElement.style.setProperty('--a', v / 100); if (d.rg === 'th') document.querySelectorAll('.bar u').forEach(u => u.style.left = v + '%'); save(); }
  if (d.tx) { S[d.tx] = d.tx === 'sign' ? t.value.split('\n').slice(0, 2).join('\n') : t.value; save(); if (d.tx === 'sign') ui(); }
  if (d.nm) { S[d.nm] = clamp(parseInt(t.value) || 0, 0, d.nm === 'tMin' ? 180 : 59); $('#tgo').textContent = mmss(S.tMin * 60 + S.tSec) + ' 시작'; save(); }
  if (d.dn) { const x = draws.find(q => q.id === d.dn); x.name = t.value; DB.put(x); } if (d.cn) { cls().name = t.value.trim() || '우리 반'; save(); }
});
document.addEventListener('change', async e => {
  const t = e.target, d = t.dataset; if (d.tg) { S[d.tg] = t.checked; after(d.tg); render(); } if (t.id === 'dev') { S.dev = t.value; await Mic.start(); render(); } if (d.rg === 'fxVol') fx('pop'); if (d.cn) render();
  if (d.cut) { const x = draws.find(q => q.id === d.cut), im = await cutout(x.src, +t.value); if (!im) return toast('그림이 모두 지워져요', '왼쪽으로 조금 옮겨 주세요'); x.cut = +t.value; x.img = im; x.v++; DB.put(x); render(); }
  if (t.type === 'file') { const f = [...t.files]; t.value = ''; if (t.id === 'imp') f[0] && doImport(f[0]); else addFiles(f); }
});
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.files.length && started) { if (open !== 'draw') show('draw'); addFiles(e.dataTransfer.files); } });
addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!$('#goal').hidden) $('#goal').hidden = true; else if (open) show(null); return; }
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && !/range|checkbox/.test(e.target.type) || e.ctrlKey || e.metaKey || e.altKey || !started || !$('#start').hidden || e.repeat) return;
  if (e.code === 'Space') { if (e.target.tagName === 'BUTTON' && open) return; e.preventDefault(); e.target.blur?.(); ACT.pause(); }
  const k = { KeyH: () => setShh(!manual), KeyF: ACT.full, KeyS: () => show('settings'), KeyT: () => show('timer'), KeyC: () => show('dex') }[e.code]; if (k) k();
  if (/^[0-3]$/.test(e.key)) { S.level = +e.key; after('level'); render(); toast(LV[S.level][0], `${S.level}단계 · ${LV[S.level][1]}`); }
});
addEventListener('keyup', e => { if (e.code === 'Space' && e.target.tagName === 'BUTTON' && !open && started && $('#start').hidden) e.preventDefault(); });
let idleT; const wake = () => { body.classList.remove('idle'); clearTimeout(idleT); if (S.hide === 'never') return; idleT = setTimeout(() => { if (started && !open && $('#start').hidden && (S.hide === 'always' || document.fullscreenElement)) body.classList.add('idle'); }, 4000); };
for (const ev of ['pointermove', 'pointerdown', 'keydown', 'fullscreenchange']) document.addEventListener(ev, wake);

// ── 시작 안내 ──────────────────────────────────────
let step = S.done ? 3 : 0;
function startUI() {
  const e = $('#start'), dots = `<div class="dots">${[0, 1, 2].map(i => `<i class="${i === step ? 'on' : ''}"></i>`).join('')}</div>`; e.hidden = false; const go = (a, b = '') => `<div class="go">${b}${a}</div>`, bk = '<button class="b big" data-act="back">이전</button>';
  e.innerHTML = `<div class="box">` + (step === 0 ? dots + `<h1>쉿! 조용히 하면 친구들이 놀러 와요</h1><p>어디로 놀러 갈지 골라 주세요.</p><div class="grid">${themes()}</div>` + go('<button class="b p big" data-act="next">다음</button>') :
    step === 1 ? dots + `<h1>교실 소리를 들어도 될까요?</h1><p>소리 크기만 재요. 녹음하거나 어디로 보내지 않아요.</p><div class="cards two">${card('mic', true, '마이크 쓰기', '교실 소리 크기를 재요', ic('mic'))}${card('mic', false, '마이크 없이 쓰기', '선생님이 「쉿!」 단추로 알려 줘요', ic('shh'))}</div>` + go('<button class="b p big" data-act="next">다음</button>', bk) :
      step === 2 ? dots + `<h1>준비됐어요</h1><p>조용히 기다리면 첫 친구가 살금살금 나와요.</p><div class="keys">${KEYS.slice(0, 6).map(([k, t]) => `<span><kbd>${k}</kbd> ${t}</span>`).join('')}</div>` + go(`<button class="b p big" data-act="go">${S.mic ? '마이크 켜고 시작하기' : '마이크 없이 시작하기'}</button>`, bk) :
        `<h1>쉿! 살금살금 친구들</h1><p>${esc(cls().name)} · ${SCENES[S.theme].name} · ${S.mic ? '마이크 쓰기' : '마이크 없이'}</p>` + go(`<button class="b p big" data-act="go">시작하기</button>`, '<button class="b big" data-act="guide">처음 안내</button>')) + '</div>';
}
async function begin() {
  $('#start').hidden = true; S.done = true; save(); Snd.init(); if (!started) { started = true; nextIn = 6; } noise(); ui(); wake(); navigator.wakeLock?.request('screen').catch(() => { });
  if (S.mic && !Mic.on) await Mic.start(); else if (!S.mic && Mic.on) { Mic.stop(); ui(); }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && started) { Snd.ac?.resume(); navigator.wakeLock?.request('screen').catch(() => { }); } });
function intro() {
  if (!S.intro || RM()) return; const e = $('#intro'), F = ['xmas0', 'forest1', 'sea4', 'farm0', 'safari10']; e.hidden = false;
  e.innerHTML = `<span class="gr"></span><span class="ttl">${[...'쉿! 살금살금 친구들'].map((c, i) => c === ' ' ? ' ' : `<span style="animation-delay:${.2 + i * .07}s">${c}</span>`).join('')}</span><span class="sub">조용하면 오고, 떠들면 숨어요</span>${F.map((k, i) => `<img src="${friendById[k].uri}" alt="" style="left:${4 + i * 19}%;animation-delay:${.5 - i * .1}s">`).join('')}<em>누르면 건너뛰어요</em>`;
  const end = () => e.hidden = true; e.onclick = end; setTimeout(end, 6000);
}

// ── 출발 ─────────────────────────────────────────
$('#fog').innerHTML = [[-14, -16, 62, 44], [44, -20, 70, 46], [-10, 36, 60, 50], [36, 44, 62, 48], [62, 28, 56, 56], [12, 66, 74, 50]].map(([x, y, w, h], i) => `<i style="left:${x}%;top:${y}%;width:${w}%;height:${h}%;animation-delay:-${i * 2}s"></i>`).join('');
size(); scene(); ui(); startUI(); intro(); DB.all().then(a => { draws = a || []; if (open) render(); });
let last = performance.now();
const step$ = dt => { Mic.read(dt); tick(dt); timerTick(); if (calib && $('#cal')) $('#cal').textContent = Math.ceil(calib.t); };
const loop = now => { const dt = Math.min(.1, (now - last) / 1000); last = now; step$(dt); paint(dt, now); meters(); conf(dt); requestAnimationFrame(loop); };
requestAnimationFrame(loop);
window.__shh = { step: step$, friends, get S() { return S; }, get total() { return total; }, get noisy() { return noisy; }, Mic, addFiles };
}
