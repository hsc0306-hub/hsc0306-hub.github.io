// 폰에서 하는 미니게임 33종. run(a)의 a: el(놀이판) rnd() add(n) set(n) good() bad() every() after() raf() on() note()
const ri = (r, n) => Math.floor(r() * n), pick = (r, a) => a[ri(r, a.length)];
const mix = (r, a) => { a = [...a]; for (let i = a.length; i > 1;) { const j = ri(r, i--); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// 보기 고르기 공통 틀: gen() → {q, o:[], a:정답번호 또는 함수, k:[클래스]}
function ask(a, gen, cols = 2) {
  a.el.innerHTML = `<div class="q"></div><div class="opts" style="--c:${cols}"></div>`;
  const q = a.el.children[0], os = a.el.children[1]; let lock = false;
  const next = () => {
    const x = gen(); q.innerHTML = x.q; os.innerHTML = '';
    x.o.forEach((t, i) => {
      const b = document.createElement('button'); b.innerHTML = t; b.className = 'opt ' + (x.k?.[i] || '');
      b.dataset.ok = +(typeof x.a === 'function' ? x.a(i) : x.a === i);
      a.on(b, 'pointerdown', () => {
        if (lock) return;
        if (b.dataset.ok === '1') { a.add(1); a.good(); next(); }
        else { lock = true; b.classList.add('no'); a.bad(); a.after(700, () => { lock = false; next(); }); }
      });
      os.append(b);
    });
  };
  next();
}
// 캔버스 공통 틀
function canvas(a, draw) {
  a.el.innerHTML = '<canvas></canvas>'; const c = a.el.firstChild, g = c.getContext('2d'), s = { w: 0, h: 0, c };
  const fit = () => { const r = a.el.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); s.w = r.width; s.h = r.height; c.width = r.width * d; c.height = r.height * d; g.setTransform(d, 0, 0, d, 0, 0); };
  fit(); a.on(window, 'resize', fit);
  s.at = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  a.raf(dt => { g.clearRect(0, 0, s.w, s.h); draw(g, s, dt); });
  return s;
}
const txt = (g, t, x, y, px, col = '#1b2550') => { g.fillStyle = col; g.font = `${px}px Jua, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); };
const disc = (g, x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const PAL = { 빨강: '#e5362b', 파랑: '#2468e8', 노랑: '#ffcb1f', 초록: '#23a455' }, PK = Object.keys(PAL);

const GAMES = [
// ── 몸풀기
{ id:'tap', cat:'몸풀기', n:'박 터뜨리기', d:'화면을 마구 두드리기', dur:20, u:'번', avg:120, run(a) {
  a.el.innerHTML = `<button class="fill"><svg viewBox="0 0 200 200" class="gourd"><path d="M100 0V32" stroke="#1b2550" stroke-width="5"/><path class="l" d="M100 30a72 72 0 0 0 0 144z" fill="#ffcb1f"/><path class="r" d="M100 30a72 72 0 0 1 0 144z" fill="#f2a900"/></svg><b>두드려요!</b></button>`;
  const b = a.el.firstChild, L = b.querySelector('.l'), R = b.querySelector('.r'); let n = 0;
  a.on(b, 'pointerdown', () => { n++; a.add(1); a.tick(); const k = n % 30; L.style.transform = `translateX(${-k / 2}px) rotate(${k / 3}deg)`; R.style.transform = `translateX(${k / 2}px) rotate(${-k / 3}deg)`; if (!k) a.good('팡!'); });
}},
{ id:'shake', cat:'몸풀기', n:'흔들흔들 사과나무', d:'폰을 힘껏 흔들기', dur:20, u:'개', avg:70, run(a) {
  a.el.innerHTML = `<div class="fill"><svg viewBox="0 0 200 200" class="tree"><rect x="88" y="120" width="24" height="70" fill="#8a5a33"/><circle cx="100" cy="80" r="66" fill="#23a455"/><g fill="#e5362b"><circle cx="70" cy="70" r="9"/><circle cx="120" cy="50" r="9"/><circle cx="130" cy="96" r="9"/><circle cx="90" cy="112" r="9"/></g></svg><b>흔들어요!</b></div>`;
  const t = a.el.querySelector('svg'), b = a.el.querySelector('b'); let hot = false, seen = false, last = 0;
  const hit = () => { const now = performance.now(); if (now - last < 110) return; last = now; a.add(1); a.tick(); t.style.transform = `rotate(${(hot = !hot) ? 9 : -9}deg)`; };
  let px = 0, py = 0, pz = 0;
  a.on(window, 'devicemotion', e => { const v = e.accelerationIncludingGravity; if (!v || v.x == null) return; const d = Math.hypot(v.x - px, v.y - py, v.z - pz); px = v.x; py = v.y; pz = v.z; if (!seen) { seen = true; return; } if (d > 11) hit(); });
  a.after(700, () => { if (seen) return; b.textContent = '좌우로 빠르게 문질러 흔들어요!'; strokes(a, a.el, hit); });
}},
{ id:'rub', cat:'몸풀기', n:'문질문질', d:'좌우로 빠르게 문지르기', dur:20, u:'번', avg:75, run(a) {
  a.el.innerHTML = `<div class="fill"><svg viewBox="0 0 260 150" class="lamp"><path d="M30 60c20 0 28 20 45 28h100c26 0 30-36 55-36v26c-20 0-24 44-74 46H96C60 122 52 84 26 78z" fill="#ffcb1f" stroke="#1b2550" stroke-width="5"/><path d="M85 86c0-34 80-34 80 0z" fill="#f2a900" stroke="#1b2550" stroke-width="5"/><circle cx="125" cy="54" r="8" fill="#e5362b"/></svg><b>요술램프를 문질러요!</b></div>`;
  const s = a.el.querySelector('svg'); let k = 1;
  strokes(a, a.el, () => { a.add(1); a.tick(); s.style.transform = `translateX(${(k = -k) * 14}px)`; });
}},
{ id:'sprint', cat:'몸풀기', n:'100미터 달리기', d:'왼발 오른발 번갈아 누르기', dur:15, u:'걸음', avg:75, run(a) {
  a.el.innerHTML = '<div class="q">왼발부터!</div><div class="feet"><button class="opt b0">왼발</button><button class="opt b1">오른발</button></div>';
  const q = a.el.firstChild, bs = [...a.el.querySelectorAll('button')]; let f = 0, lock = 0;
  const mark = () => bs.forEach((b, i) => b.classList.toggle('on', i === f)); mark();
  bs.forEach((b, i) => a.on(b, 'pointerdown', () => { if (performance.now() < lock) return; if (i === f) { a.add(1); a.tick(); f = 1 - f; q.textContent = '달려요!'; } else { lock = performance.now() + 350; q.textContent = '발이 꼬였어요!'; a.bad(); } mark(); }));
}},
{ id:'shout', cat:'몸풀기', n:'함성 대결', d:'폰에 대고 크게 소리치기', dur:10, u:'점', avg:500, mic:true, run(a) {
  a.el.innerHTML = '<div class="fill"><div class="meter"><i></i></div><b>소리 질러요!</b></div>';
  const bar = a.el.querySelector('i'), b = a.el.querySelector('b');
  if (a.mic) { const buf = new Uint8Array(a.mic.fftSize); a.every(100, () => { a.mic.getByteTimeDomainData(buf); let s = 0; for (const v of buf) s += (v - 128) ** 2; const l = clamp((Math.sqrt(s / buf.length) - 3) / 50, 0, 1); bar.style.height = l * 100 + '%'; a.add(Math.round(l * 12)); }); }
  else { b.textContent = '마이크가 꺼져 있어 박수로 대신해요. 두드려요!'; let l = 0; a.on(a.el, 'pointerdown', () => { l = Math.min(1, l + .22); a.tick(); }); a.every(100, () => { l *= .86; bar.style.height = l * 100 + '%'; a.add(Math.round(l * 9)); }); }
}},
// ── 순발력
{ id:'mole', cat:'순발력', n:'두더지 잡기', d:'두더지만 톡, 폭탄은 피하기', dur:30, u:'점', avg:28, run(a) {
  a.el.innerHTML = '<div class="grid g3">' + '<button class="hole"></button>'.repeat(9) + '</div>';
  const h = [...a.el.querySelectorAll('button')], st = Array(9).fill(0);
  const M = '<svg viewBox="0 0 100 100"><path d="M15 100V52a35 35 0 0 1 70 0v48z" fill="#8a5a33"/><circle cx="37" cy="48" r="5"/><circle cx="63" cy="48" r="5"/><ellipse cx="50" cy="66" rx="17" ry="12" fill="#e9c79f"/><circle cx="50" cy="60" r="6" fill="#e5362b"/></svg>';
  const B = '<svg viewBox="0 0 100 100"><circle cx="48" cy="60" r="34" fill="#1b2550"/><path d="M62 32c6-14 16-14 22-10" fill="none" stroke="#8a5a33" stroke-width="6"/><circle cx="86" cy="22" r="8" fill="#ffcb1f"/></svg>';
  const clear = i => { st[i] = 0; h[i].innerHTML = ''; h[i].classList.remove('up'); };
  h.forEach((b, i) => a.on(b, 'pointerdown', () => { if (st[i] === 1) { a.add(1); a.good(); clear(i); } else if (st[i] === 2) { a.add(-2); a.bad('펑! -2'); clear(i); } }));
  a.every(560, () => { const i = ri(a.rnd, 9), bomb = a.rnd() < .2; if (st[i]) return; st[i] = bomb ? 2 : 1; h[i].innerHTML = bomb ? B : M; h[i].classList.add('up'); const tag = h[i].firstChild; a.after(950, () => { if (h[i].firstChild === tag) clear(i); }); });
}},
{ id:'react', cat:'순발력', n:'순간포착', d:'초록불이 켜지면 바로 누르기', dur:28, u:'점', avg:620, run(a) {
  a.el.innerHTML = '<button class="fill lamp0"><b>기다려요…</b></button>'; const b = a.el.firstChild, t = b.firstChild; let on = 0, n = 0, wait = 0, id = 0;
  const arm = () => { if (n >= 5) { t.textContent = '5번 모두 끝! 결과를 기다려요'; b.className = 'fill'; return; } on = 0; wait = 1; b.className = 'fill lamp0'; t.textContent = `기다려요… (${n + 1}/5)`; const k = ++id; a.after(1200 + a.rnd() * 2200, () => { if (k !== id) return; on = performance.now(); b.className = 'fill lamp1'; t.textContent = '지금!'; }); };
  a.on(b, 'pointerdown', () => { if (!wait) return; wait = 0; n++; if (on) { const r = Math.round(performance.now() - on), p = clamp(Math.round((900 - r) / 3.75), 0, 200); a.add(p); a.good(); t.textContent = `${(r / 1000).toFixed(3)}초 · +${p}`; } else { id++; a.bad(); t.textContent = '너무 빨랐어요! 0점'; } a.after(900, arm); }); arm();
}},
{ id:'piano', cat:'순발력', n:'피아노 건반', d:'맨 아래 줄 검은 건반 누르기', dur:20, u:'개', avg:50, run(a) {
  a.el.innerHTML = '<div class="keys"></div>'; const k = a.el.firstChild, r = Array.from({ length: 5 }, () => ri(a.rnd, 4)); let lock = 0, n = 0; const N = [523, 587, 659, 784, 880, 784, 659, 587];
  const draw = () => k.innerHTML = [...r].reverse().map(c => [0, 1, 2, 3].map(i => `<i class="${i === c ? 'x' : ''}"></i>`).join('')).join(''); draw();
  a.on(k, 'pointerdown', e => { if (performance.now() < lock) return; const q = k.getBoundingClientRect(), c = clamp(Math.floor((e.clientX - q.left) / q.width * 4), 0, 3); if (c === r[0]) { a.add(1); a.note(N[n++ % 8]); r.shift(); r.push(ri(a.rnd, 4)); draw(); } else { lock = performance.now() + 600; a.bad('삐끗!'); } });
}},
{ id:'stop10', cat:'순발력', n:'10초를 멈춰라', d:'감으로 딱 10초에 멈추기', dur:40, u:'점', avg:750, run(a) {
  a.el.innerHTML = '<div class="q big">0.00</div><button class="opt b1 wide">시작</button><p class="hint">3번 중 가장 좋은 기록이 점수예요</p>'; const [q, b, p] = a.el.children; let t0 = 0, n = 0, best = 0;
  a.raf(() => { if (!t0) return; const t = (performance.now() - t0) / 1000; q.textContent = t < 3 ? t.toFixed(2) : '?.??'; });
  a.on(b, 'pointerdown', () => { if (n >= 3) return; if (!t0) { t0 = performance.now(); b.textContent = '멈춤!'; return; } const t = (performance.now() - t0) / 1000; if (t < .4) return; t0 = 0; n++; const s = Math.max(0, Math.round(1000 - Math.abs(t - 10) * 500)); best = Math.max(best, s); a.set(best); q.textContent = t.toFixed(2); a.good(); p.textContent = `이번 ${s}점 · 최고 ${best}점 · ${3 - n}번 남음`; b.textContent = n < 3 ? '다시 시작' : '끝! 결과를 기다려요'; });
}},
{ id:'hold', cat:'순발력', n:'레몬즙 짜기', d:'꾹 눌렀다 떼며 초록 칸 지키기', dur:25, u:'방울', avg:110, run(a) {
  a.el.innerHTML = '<button class="fill"><div class="gauge"><u></u><i></i></div><b>눌러서 힘 조절!</b></button>'; const z = a.el.querySelector('u'), m = a.el.querySelector('i'); let v = 0, p = 0, T = 0, acc = 0, dn = false; const ph = a.rnd() * 6;
  a.on(a.el, 'pointerdown', () => dn = true); for (const e of ['pointerup', 'pointercancel']) a.on(window, e, () => dn = false);
  a.raf(dt => { T += dt; v += (dn ? 2.1 : -1.9) * dt; v *= .985; p = clamp(p + v * dt, 0, 1); if (p === 0 || p === 1) v = 0; const c = .5 + .3 * Math.sin(T * .9 + ph) * Math.cos(T * .37); z.style.bottom = (c - .12) * 100 + '%'; m.style.bottom = p * 100 + '%'; const ok = Math.abs(p - c) < .12; m.className = ok ? 'ok' : ''; if (ok && (acc += dt) > .1) { acc = 0; a.add(1); } });
}},
{ id:'stack', cat:'순발력', n:'탑 쌓기', d:'움직이는 블록을 딱 맞춰 놓기', dur:35, u:'층', avg:18, run(a) {
  let B = [{ x: .5, w: .5 }], x = 0, dir = 1, lock = 0, n = 0; const cols = Object.values(PAL);
  const s = canvas(a, (g, s, dt) => { const H = s.h / 11, top = B[B.length - 1]; if (lock > 0) lock -= dt; else x += dir * dt * (.75 + n * .022); if (x > 1) dir = -1; if (x < 0) dir = 1; const vis = B.slice(-7); vis.forEach((b, i) => { g.fillStyle = cols[(B.length - vis.length + i) % 4]; g.fillRect((b.x - b.w / 2) * s.w, s.h - H * (i + 1), b.w * s.w, H - 3); }); if (lock <= 0) { g.fillStyle = '#1b2550'; g.fillRect((x - top.w / 2) * s.w, s.h - H * (vis.length + 2), top.w * s.w, H - 3); } });
  a.on(s.c, 'pointerdown', () => { if (lock > 0) return; const t = B[B.length - 1]; let d = x - t.x; if (Math.abs(d) < .018) { d = 0; a.good('딱!'); } const w = t.w - Math.abs(d); if (w <= .01) { a.bad('무너졌어요!'); lock = 1; B = [{ x: .5, w: .5 }]; } else { B.push({ x: t.x + d / 2, w }); n++; a.add(1); a.tick(); } x = dir > 0 ? 0 : 1; });
}},
{ id:'wires', cat:'순발력', n:'폭탄 해체', d:'지시대로 전선 자르기', dur:25, u:'개', avg:18, run(a) {
  ask(a, () => { const t = pick(a.rnd, PK), not = a.rnd() < .35, ink = pick(a.rnd, PK), o = mix(a.rnd, PK); return { q: `<span style="color:${PAL[ink]}">${t}</span> 선${not ? '은 <u>빼고</u> 아무거나' : '을'} 잘라요`, o: o.map(c => `<i class="wire" style="background:${PAL[c]}"></i>${c}`), a: i => not ? o[i] !== t : o[i] === t }; }, 1);
}},
{ id:'balloon', cat:'순발력', n:'색깔 풍선', d:'말한 색 풍선만 터뜨리기', dur:30, u:'점', avg:26, run(a) {
  let L = [], want = pick(a.rnd, PK), sp = 0; a.every(6000, () => { want = pick(a.rnd, PK.filter(k => k !== want)); a.tick(); });
  const s = canvas(a, (g, s, dt) => { if ((sp -= dt) < 0) { sp = .36; L.push({ x: .1 + a.rnd() * .8, y: 1.1, k: a.rnd() < .4 ? want : pick(a.rnd, PK), v: .24 + a.rnd() * .16 }); } const R = Math.min(s.w, s.h) * .085; L = L.filter(b => b.y > -.1); for (const b of L) { b.y -= b.v * dt; g.strokeStyle = '#1b2550'; g.lineWidth = 2; g.beginPath(); g.moveTo(b.x * s.w, b.y * s.h + R); g.lineTo(b.x * s.w, b.y * s.h + R * 2); g.stroke(); disc(g, b.x * s.w, b.y * s.h, R, PAL[b.k]); disc(g, b.x * s.w - R * .35, b.y * s.h - R * .35, R * .2, '#fff'); } g.fillStyle = PAL[want]; g.fillRect(0, 0, s.w, 52); txt(g, want + '만 터뜨려요!', s.w / 2, 27, 26, want === '노랑' ? '#1b2550' : '#fff'); });
  a.on(s.c, 'pointerdown', e => { const [x, y] = s.at(e), R = Math.min(s.w, s.h) * .12; for (let i = L.length; i--;) if (Math.hypot(L[i].x * s.w - x, L[i].y * s.h - y) < R) { if (L[i].k === want) { a.add(1); a.good(); } else { a.add(-1); a.bad('-1'); } L.splice(i, 1); break; } });
}},
{ id:'dodge', cat:'순발력', n:'운석 피하기', d:'손가락으로 우주선 움직이기', dur:30, u:'점', avg:65, run(a) {
  let x = .5, L = [], sp = 0, stun = 0, t = 0, el = 0;
  const s = canvas(a, (g, s, dt) => { el += dt; g.fillStyle = '#1b2550'; g.fillRect(0, 0, s.w, s.h); for (let i = 0; i < 30; i++) disc(g, (i * 97 % 100) / 100 * s.w, ((i * 53 % 100) / 100 * s.h + el * 60) % s.h, 1.5, '#fff'); if ((sp -= dt) < 0) { sp = Math.max(.2, .5 - el * .01); L.push({ x: a.rnd(), y: -.05, r: .03 + a.rnd() * .035, v: .42 + a.rnd() * .3 + el * .008, star: a.rnd() < .22 }); } stun -= dt; if (stun <= 0 && (t += dt) > .5) { t = 0; a.add(1); } const sy = s.h * .86, k = Math.min(s.w, s.h); L = L.filter(m => m.y < 1.1 && !m.x0); for (const m of L) { m.y += m.v * dt; const X = m.x * s.w, Y = m.y * s.h, r = m.r * k * 1.3; disc(g, X, Y, r, m.star ? '#ffcb1f' : '#c98b5e'); if (!m.star) disc(g, X + r * .25, Y - r * .2, r * .3, '#8a5a33'); if (Math.hypot(X - x * s.w, Y - sy) < r + 14) { if (m.star) { m.x0 = 1; a.add(3); a.good('+3'); } else if (stun <= 0) { m.x0 = 1; stun = 1.6; a.bad('쾅!'); } } } if (stun <= 0 || Math.floor(el * 10) % 2) { const X = x * s.w; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(X, sy - 26); g.lineTo(X + 18, sy + 18); g.lineTo(X - 18, sy + 18); g.fill(); disc(g, X, sy, 6, '#2468e8'); g.fillStyle = '#e5362b'; g.fillRect(X - 7, sy + 18, 14, 8 + Math.random() * 8); } });
  for (const ev of ['pointerdown', 'pointermove']) a.on(s.c, ev, e => { x = clamp(s.at(e)[0] / s.w, .04, .96); });
}},
{ id:'beat', cat:'순발력', n:'박자왕', d:'박자에 맞춰 두드리기', dur:26, u:'점', avg:70, run(a) {
  a.el.innerHTML = '<button class="fill"><div class="pulse"><i></i></div><b>원이 겹칠 때 톡!</b></button>'; const i = a.el.querySelector('i'), t = a.el.querySelector('b'); let gap = .62, next = 1.2, T = 0, n = 0, done = -1, ticked = -1;
  a.raf(dt => { T += dt; if (T >= next && ticked < n) { ticked = n; a.note(n % 4 ? 440 : 660); } if (T > next + gap / 2) { n++; next += gap; if (n % 10 === 0) gap = Math.max(.36, gap - .08); } const d = next - T; i.style.transform = `scale(${1 + clamp(d / gap, -.2, 1) * 1.4})`; });
  a.on(a.el.firstChild, 'pointerdown', () => { if (done === n) return; done = n; const d = Math.abs(T - next); if (d < .07) { a.add(3); t.textContent = '완벽해요! +3'; } else if (d < .15) { a.add(1); t.textContent = '좋아요 +1'; } else { t.textContent = T < next ? '빨라요' : '느려요'; a.buzz(40); } });
}},
{ id:'snow', cat:'순발력', n:'참호 눈싸움', d:'움직임을 예측해 눈덩이 던지기', dur:30, u:'명중', avg:14, run(a) {
  let B = [], T = 0, cool = 0; const E = [0, 1, 2].map(i => ({ p: a.rnd() * 6, v: .7 + i * .35, hit: 0 }));
  const pos = (e, i, s) => [s.w * (.5 + .4 * Math.sin(T * e.v + e.p)), s.h * (.2 + i * .17)];
  const s = canvas(a, (g, s, dt) => { T += dt; cool -= dt; g.fillStyle = '#cfeaff'; g.fillRect(0, 0, s.w, s.h); E.forEach((e, i) => { const [x, y] = pos(e, i, s); e.hit -= dt; if (e.hit <= 0) { disc(g, x, y, 22, '#ffd9b8'); g.fillStyle = ['#e5362b', '#2468e8', '#23a455'][i]; g.beginPath(); g.moveTo(x - 23, y - 8); g.lineTo(x, y - 40); g.lineTo(x + 23, y - 8); g.fill(); disc(g, x - 7, y + 1, 3, '#1b2550'); disc(g, x + 7, y + 1, 3, '#1b2550'); } else txt(g, '철퍽!', x, y, 24); g.fillStyle = '#fff'; g.fillRect(0, y + 18, s.w, 18); }); g.fillStyle = '#fff'; g.fillRect(0, s.h * .88, s.w, s.h); for (const b of B) { b.t += dt / .38; const k = Math.min(1, b.t); disc(g, s.w / 2 + (b.x - s.w / 2) * k, s.h * .92 + (b.y - s.h * .92) * k - Math.sin(k * 3.14) * 40, 15 - k * 7, '#8fc4ec'); if (b.t >= 1) E.forEach((e, i) => { const [x, y] = pos(e, i, s); if (!b.d && e.hit <= 0 && Math.hypot(x - b.x, y - b.y) < 34) { b.d = 1; e.hit = 1; a.add(1); a.good(); } }); } B = B.filter(b => b.t < 1); });
  a.on(s.c, 'pointerdown', e => { if (cool > 0) return; cool = .28; const [x, y] = s.at(e); B.push({ x, y, t: 0 }); a.tick(); });
}},
{ id:'flagup', cat:'순발력', n:'청기 백기', d:'구령대로 깃발 들기', dur:30, u:'번', avg:18, run(a) {
  ask(a, () => { const o = [['청', '올려'], ['백', '올려'], ['청', '내려'], ['백', '내려']], t = ri(a.rnd, 4), [c, v] = o[t], w = pick(a.rnd, o.filter(x => x[0] !== c)); const m = ri(a.rnd, 3); return { q: m === 0 ? `${c}기 ${v}!` : m === 1 ? `${w[0]}기 ${w[1].replace('려', '리')}지 말고 ${c}기 ${v}!` : `${c}기 ${v}, ${w[0]}기 ${w[1] === '올려' ? '올리지' : '내리지'} 마!`, o: o.map(x => `<span class="fl ${x[0] === '청' ? 'cb' : 'cw'} ${x[1] === '내려' ? 'dn' : ''}"></span>${x[0]}기 ${x[1]}`), a: t }; });
}},
// ── 두뇌
{ id:'rps', cat:'두뇌', n:'가위바위보', d:'이기라면 이기고 지라면 지기', dur:25, u:'번', avg:18, run(a) {
  const H = ['✌️', '✊', '🖐️']; ask(a, () => { const c = ri(a.rnd, 3), m = ri(a.rnd, 3); return { q: `<span class="em">${H[c]}</span>${['비겨요!', '이겨요!', '져요!'][m]}`, o: H.map(x => `<span class="em">${x}</span>`), a: (c + m) % 3 }; }, 3);
}},
{ id:'odd', cat:'두뇌', n:'홀짝 계산기', d:'답이 홀수일까 짝수일까', dur:25, u:'개', avg:20, run(a) { ask(a, () => { const x = 2 + ri(a.rnd, 18), y = 2 + ri(a.rnd, 18), mul = a.rnd() < .25; return { q: `<span class="big">${x} ${mul ? '×' : '+'} ${y}</span>`, o: ['홀', '짝'], k: ['b0', 'b1'], a: (mul ? x * y : x + y) % 2 ? 0 : 1 }; }); }},
{ id:'lr', cat:'두뇌', n:'왼쪽 오른쪽', d:'동물과 음식을 나눠 보내기', dur:25, u:'개', avg:28, run(a) { const A = [...'🐶🐱🐰🦊🐻🐼🐯🐷🐸🐵'], F = [...'🍎🍌🍇🍕🍔🍩🍙🍗🍓🥕']; let n = 0; ask(a, () => { const sw = Math.floor(n++ / 8) % 2, an = a.rnd() < .5; return { q: `<span class="em xl">${pick(a.rnd, an ? A : F)}</span>${sw ? '<u>자리가 바뀌었어요!</u>' : '어느 쪽?'}`, o: sw ? ['← 음식', '동물 →'] : ['← 동물', '음식 →'], k: ['b0', 'b1'], a: an === !!sw ? 1 : 0 }; }); }},
{ id:'gugu', cat:'두뇌', n:'구구단 릴레이', d:'빠르게 정답 고르기', dur:25, u:'개', avg:14, run(a) { ask(a, () => { const x = 2 + ri(a.rnd, 8), y = 2 + ri(a.rnd, 8), r = x * y, o = mix(a.rnd, [...new Set([r + x, r - y, r + 2, r - 1, r + 10])].filter(v => v > 0 && v !== r)).slice(0, 3); const all = mix(a.rnd, [r, ...o]); return { q: `<span class="big">${x} × ${y}</span>`, o: all, a: all.indexOf(r) }; }); }},
{ id:'hunt', cat:'두뇌', n:'숫자 사냥', d:'1부터 차례대로 누르기', dur:35, u:'번', avg:27, run(a) {
  let n = 1; const v = mix(a.rnd, [...Array(25)].map((_, i) => i + 1)), nx = mix(a.rnd, [...Array(25)].map((_, i) => i + 26)); a.el.innerHTML = '<div class="q">1</div><div class="grid g5">' + v.map(k => `<button>${k}</button>`).join('') + '</div>'; const q = a.el.firstChild;
  a.el.querySelectorAll('button').forEach((b, i) => a.on(b, 'pointerdown', () => { if (+b.textContent !== n) { a.bad(); return; } a.add(1); a.tick(); b.textContent = n <= 25 ? nx[i] : ''; if (n > 25) b.style.visibility = 'hidden'; q.textContent = ++n > 50 ? '모두 찾았어요!' : n; }));
}},
{ id:'memory', cat:'두뇌', n:'반짝 기억', d:'반짝인 칸을 기억해 누르기', dur:40, u:'점', avg:22, run(a) {
  a.el.innerHTML = '<div class="q"></div><div class="grid g4">' + '<button></button>'.repeat(16) + '</div>'; const q = a.el.firstChild, b = [...a.el.querySelectorAll('button')]; let k = 3, S, got, open;
  const go = () => { open = false; got = 0; b.forEach(x => x.className = ''); S = new Set(mix(a.rnd, b.map((_, i) => i)).slice(0, k)); q.textContent = `잘 봐요! ${k}칸`; S.forEach(i => b[i].className = 'lit'); a.after(700 + k * 170, () => { b.forEach(x => x.className = ''); q.textContent = '어디였을까요?'; open = true; }); };
  b.forEach((x, i) => a.on(x, 'pointerdown', () => { if (!open || x.className) return; if (S.has(i)) { x.className = 'lit'; a.tick(); if (++got === k) { open = false; a.add(k); a.good(`+${k}`); k = Math.min(9, k + 1); a.after(500, go); } } else { open = false; x.className = 'no'; S.forEach(j => b[j].classList.add('lit')); a.bad(); k = Math.max(3, k - 1); a.after(900, go); } })); go();
}},
{ id:'safe', cat:'두뇌', n:'금고 열기', d:'업 다운으로 비밀번호 찾기', dur:45, u:'개', avg:3, run(a) {
  let s = 1 + ri(a.rnd, 100), v = '', lo = 1, hi = 100; a.el.innerHTML = '<div class="q"></div><div class="pin"></div><div class="grid pad">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, '지움', 0, '확인'].map(k => `<button>${k}</button>`).join('') + '</div>'; const q = a.el.children[0], p = a.el.children[1]; const show = m => { q.textContent = m || `${lo} ~ ${hi} 사이`; p.textContent = v || '–'; }; show();
  a.el.querySelectorAll('button').forEach(b => a.on(b, 'pointerdown', () => { const k = b.textContent; a.tick(); if (k === '지움') v = ''; else if (k === '확인') { const n = +v; v = ''; if (!n) return; if (n === s) { a.add(1); a.good('철컥!'); s = 1 + ri(a.rnd, 100); lo = 1; hi = 100; } else { if (n < s) lo = Math.max(lo, n + 1); else hi = Math.min(hi, n - 1); return show(`${n}보다 ${n < s ? '업 ▲' : '다운 ▼'} (${lo}~${hi})`); } } else if (v.length < 3) v += k; show(); }));
}},
{ id:'hue', cat:'두뇌', n:'다른 색 찾기', d:'색이 다른 한 칸 찾기', dur:30, u:'개', avg:18, run(a) {
  let n = 0; const go = () => { const k = Math.min(7, 2 + Math.floor(n / 3)), t = ri(a.rnd, k * k), h = ri(a.rnd, 360), d = Math.max(5, 22 - n * .8); a.el.innerHTML = `<div class="grid" style="--g:${k}">` + [...Array(k * k)].map((_, i) => `<button data-ok="${+(i === t)}" style="background:hsl(${h} 65% ${i === t ? 50 + d : 50}%)"></button>`).join('') + '</div>'; }; go();
  a.on(a.el, 'pointerdown', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.ok === '1') { n++; a.add(1); a.good(); go(); } else { a.bad(); a.add(-1); } });
}},
{ id:'type', cat:'두뇌', n:'덕담 빨리 치기', d:'문장을 똑같이 입력하기', dur:45, u:'글자', avg:55, run(a) {
  const L = mix(a.rnd, LINES); let i = 0; a.el.innerHTML = '<div class="q line"></div><input class="typing" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="문장 입력" placeholder="여기에 입력"><p class="hint">다 치면 자동으로 넘어가요</p>'; const [q, inp] = a.el.children; const show = () => q.textContent = L[i % L.length]; show(); a.after(50, () => inp.focus());
  a.on(inp, 'input', () => { const s = L[i % L.length]; if (inp.value.trim() === s) { a.add(s.replace(/ /g, '').length); a.good(); i++; show(); a.after(0, () => { inp.blur(); inp.value = ''; inp.focus(); }); } });
}},
{ id:'cho', cat:'두뇌', n:'스피드 초성', d:'초성 보고 단어 고르기', dur:30, u:'개', avg:14, run(a) { ask(a, () => { const w = pick(a.rnd, WORDS), pool = mix(a.rnd, WORDS.filter(x => cho(x) !== cho(w))).sort((x, y) => Math.abs(x.length - w.length) - Math.abs(y.length - w.length)).slice(0, 3), o = mix(a.rnd, [w, ...pool]); return { q: `<span class="big">${cho(w)}</span>`, o, a: o.indexOf(w) }; }); }},
{ id:'quizrun', cat:'두뇌', n:'스피드 상식', d:'시간 안에 많이 맞히기', dur:45, u:'개', avg:9, run(a) { let L = []; ask(a, () => { if (!L.length) L = mix(a.rnd, TRIVIA); const [q, r, ...w] = L.pop(), o = mix(a.rnd, [r, ...w]); return { q, o, a: o.indexOf(r) }; }, 1); }},
{ id:'nation', cat:'두뇌', n:'국기 퀴즈', d:'국기 보고 나라 맞히기', dur:30, u:'개', avg:14, run(a) { let L = []; ask(a, () => { if (!L.length) L = mix(a.rnd, FLAGS); const [f, n] = L.pop(), o = mix(a.rnd, [n, ...mix(a.rnd, FLAGS.filter(x => x[1] !== n)).slice(0, 3).map(x => x[1])]); return { q: `<span class="em xl">${f}</span>`, o, a: o.indexOf(n) }; }); }},
// ── 올림픽
{ id:'hurdle', cat:'올림픽', n:'허들', d:'허들 앞에서 톡, 뛰어넘기', dur:30, u:'개', avg:22, run(a) {
  let y = 0, v = 0, H = [1.4], T = 0, stun = 0;
  const s = canvas(a, (g, s, dt) => { const gy = s.h * .72, sp = stun > 0 ? .12 : .62 + T * .012; T += dt; stun -= dt; g.fillStyle = '#bfe6ff'; g.fillRect(0, 0, s.w, gy); g.fillStyle = '#d9482b'; g.fillRect(0, gy, s.w, s.h); g.fillStyle = '#fff'; g.fillRect(0, gy + 8, s.w, 4); y += v * dt; v += 9 * dt; if (y > 0) { y = 0; v = 0; } H = H.map(h => h - sp * dt); if (H[H.length - 1] < 1) H.push(H[H.length - 1] + .62 + a.rnd() * .5); const X = s.w * .22, Y = gy + y * s.h * .3; for (let i = 0; i < H.length; i++) { const x = H[i] * s.w; g.strokeStyle = '#1b2550'; g.lineWidth = 5; g.strokeRect(x - 5, gy - s.h * .1, 10, s.h * .1); g.fillStyle = '#ffcb1f'; g.fillRect(x - 13, gy - s.h * .11, 26, 10); if (stun <= 0 && Math.abs(x - X) < 14 && y > -.33) { stun = .8; H.splice(i--, 1); a.bad('걸렸어요!'); } else if (x < X - 20) { H.splice(i--, 1); a.add(1); a.good(); } } const sw = Math.sin(T * 18) * 14; g.strokeStyle = '#1b2550'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(X, Y - 26); g.lineTo(X + sw, Y); g.moveTo(X, Y - 26); g.lineTo(X - sw, Y); g.stroke(); g.fillStyle = a.color; g.fillRect(X - 10, Y - 56, 20, 32); disc(g, X, Y - 68, 14, '#ffd9b8'); });
  a.on(s.c, 'pointerdown', () => { if (y === 0) { v = -2.9; a.tick(); } });
}},
{ id:'archery', cat:'올림픽', n:'양궁', d:'바람을 읽고 과녁 한가운데로', dur:35, u:'점', avg:55, run(a) {
  let T = a.rnd() * 9, n = 0, A = [], wind = 0; const nw = () => wind = ri(a.rnd, 7) - 3; nw(); const RC = ['#fff', '#fff', '#26315f', '#26315f', '#2468e8', '#2468e8', '#e5362b', '#e5362b', '#ffcb1f', '#ffcb1f']; let ax = 0, ay = 0;
  const s = canvas(a, (g, s, dt) => { T += dt; const R = Math.min(s.w, s.h) * .4, cx = s.w / 2, cy = s.h * .52; RC.forEach((c, i) => { disc(g, cx, cy, R * (10 - i) / 10, c); g.strokeStyle = '#8b93b5'; g.lineWidth = 1; g.stroke(); }); A.forEach(p => { disc(g, cx + p[0] * R, cy + p[1] * R, 7, '#1b2550'); disc(g, cx + p[0] * R, cy + p[1] * R, 3, '#fff'); }); ax = .75 * Math.sin(T * 1.7) * Math.cos(T * .6); ay = .75 * Math.cos(T * 1.3); if (n < 10) { g.strokeStyle = a.color; g.lineWidth = 5; const X = cx + ax * R, Y = cy + ay * R; g.beginPath(); g.arc(X, Y, 22, 0, 7); g.moveTo(X - 32, Y); g.lineTo(X + 32, Y); g.moveTo(X, Y - 32); g.lineTo(X, Y + 32); g.stroke(); } txt(g, n < 10 ? (wind ? `바람 ${wind < 0 ? '← ' : ''}${Math.abs(wind)}${wind > 0 ? ' →' : ''} · 남은 화살 ${10 - n}` : `바람 없음 · 남은 화살 ${10 - n}`) : '모두 쐈어요!', s.w / 2, 22, 20); });
  a.on(s.c, 'pointerdown', () => { if (n >= 10) return; n++; const x = ax + wind * .07, y = ay, p = Math.max(0, 10 - Math.floor(Math.hypot(x, y) * 10)); A.push([x, y]); a.add(p); p > 7 ? a.good(`${p}점!`) : a.bad(`${p}점`); nw(); });
}},
{ id:'hoop', cat:'올림픽', n:'농구 슛', d:'힘 게이지를 골대에 맞추기', dur:30, u:'점', avg:24, run(a) {
  let T = 0, p = 0, z = .6, ball = null; const s = canvas(a, (g, s, dt) => { T += dt * 1.5; p = Math.abs((T % 2) - 1); const hx = s.w * .78, hy = s.h * .3; g.fillStyle = '#fff'; g.fillRect(hx + 22, hy - 60, 12, 90); g.strokeStyle = '#e5362b'; g.lineWidth = 6; g.beginPath(); g.moveTo(hx - 24, hy); g.lineTo(hx + 22, hy); g.stroke(); g.strokeStyle = '#1b2550'; g.lineWidth = 2; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(hx - 22 + i * 11, hy + 3); g.lineTo(hx - 12 + i * 6, hy + 36); g.stroke(); } const by = s.h * .9, L = s.w * .86, x0 = s.w * .07; g.fillStyle = '#bfe6ff'; g.fillRect(x0, by - 14, L, 28); g.fillStyle = '#23a455'; g.fillRect(x0 + L * (z - .1), by - 14, L * .2, 28); g.fillStyle = '#ffcb1f'; g.fillRect(x0 + L * (z - .03), by - 14, L * .06, 28); g.fillStyle = '#1b2550'; g.fillRect(x0 + L * p - 4, by - 24, 8, 48); let bx = s.w * .16, b = s.h * .68; if (ball) { ball.t += dt / .6; const k = Math.min(1, ball.t); bx += (hx + ball.d * s.w - bx) * k; b += (hy - b) * k - Math.sin(k * 3.14) * s.h * .24; if (ball.t > 1) { if (ball.p) { a.add(ball.p); a.good(ball.p === 3 ? '깔끔해요! +3' : '+2'); } else a.bad('아깝다!'); ball = null; z = .3 + a.rnd() * .55; } } disc(g, bx, b, 20, '#f08a32'); g.strokeStyle = '#1b2550'; g.lineWidth = 2; g.beginPath(); g.arc(bx, b, 20, 0, 7); g.moveTo(bx - 20, b); g.lineTo(bx + 20, b); g.moveTo(bx, b - 20); g.lineTo(bx, b + 20); g.stroke(); });
  a.on(s.c, 'pointerdown', () => { if (ball) return; const d = p - z; ball = { t: 0, d: Math.abs(d) < .1 ? 0 : d * .5, p: Math.abs(d) < .03 ? 3 : Math.abs(d) < .1 ? 2 : 0 }; });
}},
{ id:'chute', cat:'올림픽', n:'낙하산 착지', d:'최대한 늦게, 그러나 안전하게', dur:35, u:'점', avg:420, run(a) {
  let h = 1000, v = 0, op = 0, n = 0, wait = .8, acc = 260; const nx = () => { h = 1000; v = 0; op = 0; acc = 220 + a.rnd() * 200; };
  const s = canvas(a, (g, s, dt) => { const Y = m => s.h * (.92 - m / 1000 * .84); g.fillStyle = '#bfe6ff'; g.fillRect(0, 0, s.w, s.h); g.fillStyle = '#23a455'; g.fillRect(0, Y(0), s.w, s.h); g.fillStyle = '#ffb3ab'; g.fillRect(0, Y(150), s.w, Y(0) - Y(150)); txt(g, '150m 아래에서 펴면 위험!', s.w / 2, Y(75), 17, '#a3190f'); if (n < 3) { if (wait > 0) wait -= dt; else if (op) { h -= 260 * dt; if (h <= 0) { h = 0; n++; wait = 9; a.after(700, () => { nx(); wait = .8; }); } } else { v += acc * dt; h -= v * dt; if (h <= 0) { h = 0; n++; wait = 9; a.bad('쿵! 0점'); a.after(900, () => { nx(); wait = .8; }); } } } const y = Y(h), X = s.w / 2; if (op) { g.fillStyle = a.color; g.beginPath(); g.arc(X, y - 62, 46, Math.PI, 0); g.fill(); g.strokeStyle = '#1b2550'; g.lineWidth = 2; g.beginPath(); g.moveTo(X - 46, y - 62); g.lineTo(X, y - 20); g.lineTo(X + 46, y - 62); g.stroke(); } disc(g, X, y - 22, 13, '#ffd9b8'); g.fillStyle = a.color; g.fillRect(X - 10, y - 12, 20, 14); txt(g, n < 3 ? `${Math.max(0, Math.round(h))}m · ${n + 1}/3번째` : '3번 모두 끝!', s.w / 2, s.h - 20, 24, '#fff'); });
  a.on(s.c, 'pointerdown', () => { if (op || wait > 0 || n >= 3) return; op = 1; if (h >= 150) { const p = Math.round(300 * (1 - (h - 150) / 850)); a.add(p); a.good(`+${p}`); } else a.bad('너무 늦었어요 0점'); });
}},
];
// 좌우로 문지르기 감지
function strokes(a, el, hit) { let x0 = null, d = 0; a.on(el, 'pointerdown', e => { x0 = e.clientX; }); a.on(window, 'pointerup', () => { x0 = null; }); a.on(el, 'pointermove', e => { if (x0 == null) return; const m = e.clientX - x0; if (Math.abs(m) > 45 && Math.sign(m) !== d) { d = Math.sign(m); x0 = e.clientX; hit(); } else if (Math.sign(m) === d) x0 = e.clientX; }); }
