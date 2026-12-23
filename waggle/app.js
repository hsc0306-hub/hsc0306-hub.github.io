// 와글와글 팀대항전 — 연결 · 큰 화면(진행자) · 폰(참가자)
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const SB = 'https://norbmxiohsblcpgxezrn.supabase.co', KEY = 'sb_publishable_yTIbDuqwKMk7tYIGnhU8gg_mIlK46iX';
const LOCAL = new URLSearchParams(location.search).has('local');           // 같은 브라우저 탭끼리 시험용
const ONLINE = LOCAL || /github\.io$|^localhost$|^127\./.test(location.hostname);
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const rid = () => Math.random().toString(36).slice(2, 9);
let toastT; const toast = m => { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 3200); };

/* ── 소리 ── */
let AC, mute = false;
const wake = () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch {} };
addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);
function tone(f, d = .12, type = 'square', v = .06, at = 0) { if (!AC || mute || AC.state !== 'running') return; const t = AC.currentTime + at, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d); }
const fanfare = () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, .28, 'triangle', .12, i * .13));

/* ── 마스코트 ── */
const MC = [['#a8693a','r'],['#f4f4fa','l'],['#f08a32','p'],['#2b3350','k'],['#63b84a','f'],['#f7a8b8','g'],['#ffffff','d'],['#f5a623','t'],['#9aa7b5','o'],['#ffd93b','k'],['#6a6272','p'],['#d9b48a','r']];
const TC = ['#2468e8','#8a3fb8','#187a3e','#c2268a','#0d7f8c','#5a4bd6','#1b2550','#8a5a1c','#c4291c','#3d6b12','#0b63a5','#6b3040'];
function mascot(c, still) {
  const [f, k] = MC[c % 12], t = TC[c % 12], I = '#1b2550'; let e = '', x = '';
  if ('rdto'.includes(k)) { const r = k === 'o' ? 17 : 11, q = k === 'd' ? I : f; e = `<circle cx="24" cy="20" r="${r}" fill="${q}"/><circle cx="76" cy="20" r="${r}" fill="${q}"/>`; }
  if (k === 'l') e = `<ellipse cx="36" cy="2" rx="8" ry="22" fill="${f}"/><ellipse cx="64" cy="2" rx="8" ry="22" fill="${f}"/><ellipse cx="36" cy="4" rx="4" ry="14" fill="#ffb9c6"/><ellipse cx="64" cy="4" rx="4" ry="14" fill="#ffb9c6"/>`;
  if ('pg'.includes(k)) e = `<path d="M18 36L20 4 46 18zM82 36L80 4 54 18z" fill="${f}"/>`;
  if (k === 'f') e = `<circle cx="32" cy="14" r="13" fill="${f}"/><circle cx="68" cy="14" r="13" fill="${f}"/>`;
  if (k === 'k') x = (f === '#2b3350' ? '<ellipse cx="50" cy="44" rx="26" ry="20" fill="#fff"/>' : '') + '<path d="M40 46h20l-10 11z" fill="#f08a32"/>';
  else if (k === 'g') x = '<ellipse cx="50" cy="50" rx="12" ry="8" fill="#e87d93"/><circle cx="46" cy="50" r="2"/><circle cx="54" cy="50" r="2"/>';
  else if (k === 'f') x = `<path d="M34 48q16 14 32 0" fill="none" stroke="${I}" stroke-width="3"/>`;
  else x = `<ellipse cx="50" cy="51" rx="14" ry="10" fill="#fff" opacity=".85"/><ellipse cx="50" cy="46" rx="5" ry="4"/>`;
  if (k === 'd') x = '<ellipse cx="34" cy="37" rx="9" ry="11"/><ellipse cx="66" cy="37" rx="9" ry="11"/>' + x;
  if (k === 't') x += `<path d="M50 14v10M41 16v7M59 16v7" stroke="${I}" stroke-width="4"/>`;
  const ey = k === 'f' ? 14 : 38, w = k === 'd' ? '#fff' : I;
  return `<svg class="m ${still ? 'still' : ''}" viewBox="0 -8 100 118" aria-hidden="true"><g fill="${I}"><rect class="legs" x="38" y="88" width="9" height="20" rx="4"/><rect class="legs b" x="53" y="88" width="9" height="20" rx="4"/></g><rect x="30" y="62" width="40" height="32" rx="12" fill="${t}" stroke="#fff" stroke-width="3"/>${e}<ellipse cx="50" cy="38" rx="35" ry="31" fill="${f}"/><g fill="${I}">${x}</g><circle cx="35" cy="${ey}" r="4.5" fill="${w}"/><circle cx="65" cy="${ey}" r="4.5" fill="${w}"/></svg>`;
}

/* ── 연결 ── 큰 화면→폰은 실시간 채널, 폰→큰 화면은 전용 통로(폰끼리는 서로 안 받음) */
function makeNet(code, isHost, onMsg, onReady) {
  if (code === 'SOLO') return null;
  const dn = 'wg-dn-' + code, up = 'wg-up-' + code;
  if (LOCAL) { const inn = new BroadcastChannel(isHost ? up : dn), out = new BroadcastChannel(isHost ? dn : up); inn.onmessage = e => onMsg(e.data); setTimeout(onReady, 50); return { send: m => out.postMessage(m) }; }
  if (!window.supabase) { toast('연결 도구를 불러오지 못했어요. 새로고침해 주세요.'); return { send() {} }; }
  const sb = window.supabase.createClient(SB, KEY, { auth: { persistSession: false } });
  const inn = sb.channel(isHost ? up : dn, { config: { broadcast: { self: false } } }).on('broadcast', { event: 'm' }, p => onMsg(p.payload));
  inn.subscribe(s => { if (s === 'SUBSCRIBED') onReady(); else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') toast('연결이 불안정해요. 자동으로 다시 연결하고 있어요.'); });
  const topic = isHost ? dn : up;
  return { send: (m, bye) => fetch(SB + '/realtime/v1/api/broadcast', { method: 'POST', keepalive: !!bye, headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: [{ topic, event: 'm', payload: m }] }) }).catch(() => {}) };
}

/* ══ 큰 화면 ══ */
const PTS = [100, 80, 65, 55, 45, 40, 35, 30, 25, 20, 15, 10], QUIZ_SEC = 12;
let H = null, SOLO = false;
function startHost(resume) {
  const old = resume && store.get('wg-host');
  H = old || { code: String(10000 + Math.floor(Math.random() * 90000)), T: {}, P: {}, did: {}, log: [], at: Date.now() };
  if (SOLO) { H.code = 'SOLO'; H.T = { '우리 팀': { c: 0, adj: 0 }, '불꽃팀': { c: 2, adj: 0, bot: 1 }, '번개팀': { c: 4, adj: 0, bot: .85 }, '바람팀': { c: 1, adj: 0, bot: .7 } }; H.P = { me: { tm: '우리 팀', nm: '나' } }; }
  $('#home').hidden = true; $('#host').hidden = false;
  H.net = makeNet(H.code, true, hostGet, () => { H.live = true; push(); });
  H.ph = 'lobby'; SOLO ? menu() : lobby();
  clearInterval(H.hb); H.hb = setInterval(push, clamp(Object.keys(H.P).length * 60, 4000, 12000));
}
const save = () => { if (!SOLO) store.set('wg-host', { code: H.code, T: H.T, P: H.P, did: H.did, log: H.log, at: Date.now() }); };
const teams = () => Object.keys(H.T).map(id => ({ id, ...H.T[id] }));
const mem = id => Object.values(H.P).filter(p => p.tm === id).length;
const total = () => { const s = {}; for (const t in H.T) s[t] = H.T[t].adj || 0; for (const g of H.log) for (const t in g.pt) if (t in s) s[t] += g.pt[t]; return s; };
const ranked = sc => { const L = teams().map(t => ({ ...t, s: sc[t.id] || 0 })).sort((a, b) => b.s - a.s); L.forEach((x, i) => x.r = i && L[i - 1].s === x.s ? L[i - 1].r : i + 1); return L; };
let pushT;
function push() { // 현재 상태를 폰에 알림. 중간에 들어와도 이걸로 따라잡음
  clearTimeout(pushT); if (!H) return; const R = H.R, m = { k: 'st', ph: H.ph, tm: teams().map(t => [t.id, t.c]), n: Object.keys(H.P).length };
  if (R && ['intro', 'count', 'play', 'result'].includes(H.ph)) Object.assign(m, { g: R.g.id, r: R.id, sd: R.seed, left: Math.round(R.t0 - performance.now()), dur: R.g.dur, res: R.res });
  if (H.ph === 'quiz') Object.assign(m, H.Q.pub, { left: Math.round(H.Q.end - performance.now()) });
  if (H.ph === 'final') m.tot = ranked(total()).map(t => [t.id, t.r, t.s]);
  if (SOLO) playerGet(m); else H.net?.send(m);
}
const soon = () => { clearTimeout(pushT); pushT = setTimeout(push, 400); };
function hostGet(m) {
  if (m.k === 'hi') return soon();
  if (m.k === 'bye') { delete H.P[m.id]; if (H.ph === 'lobby') lobbyTeams(); return; }
  if (!m.id || !m.tm) return;
  const tm = String(m.tm).slice(0, 10), nm = String(m.nm || '').slice(0, 8), before = H.P[m.id]?.tm;
  if (!H.T[tm]) { if (m.k !== 'join' || Object.keys(H.T).length >= 12) return soon(); const used = teams().map(t => t.c); H.T[tm] = { c: [...Array(12).keys()].find(i => !used.includes(i)) ?? 0, adj: 0 }; }
  H.P[m.id] = { tm, nm }; if (before !== tm) { save(); if (H.ph === 'lobby') lobbyTeams(); if (H.ph === 'menu') sideBar(); }
  if (m.k === 'join') return soon();
  const R = H.R;
  if (m.k === 's' && R && m.r === R.id && ['play', 'count'].includes(H.ph)) R.S[m.id] = { tm, nm, s: Number(m.s) || 0 };
  if (m.k === 'a' && H.ph === 'quiz' && H.Q && !H.Q.shown && m.r === H.Q.pub.r && m.i === H.Q.i) { const A = H.Q.A[H.Q.i]; if (!A[m.id]) { A[m.id] = { tm, nm, a: m.a, t: clamp((H.Q.end - performance.now()) / QUIZ_SEC / 1000, 0, 1) }; const e = $('#qn'); if (e) e.textContent = Object.keys(A).length + '명 답했어요'; } }
}
const scr = h => { clearTimeout(H.tm); cancelAnimationFrame(H.af); $('#scr').innerHTML = h; document.body.classList.toggle('racing', ['count', 'play', 'quiz'].includes(H.ph)); document.body.classList.toggle('split', SOLO && ['count', 'play', 'quiz'].includes(H.ph)); fit(); };
// 옛 TV 브라우저도 되도록 화면 크기를 직접 재서 --w, --h(1%)로 알려 줌
function fit() { const h = $('#host'), W = h.clientWidth, T = h.clientHeight; if (!W) return; h.style.setProperty('--w', W / 100 + 'px'); h.style.setProperty('--h', T / 100 + 'px'); h.classList.toggle('narrow', W <= 700); const l = $('#scr .lane'); if (l) h.style.setProperty('--m', Math.max(16, Math.min(l.clientHeight * .92, W * .15)) + 'px'); }
addEventListener('resize', fit);
const click = (s, f) => document.querySelectorAll('#scr ' + s).forEach(b => b.onclick = () => f(b));
const setPh = p => { H.ph = p; };

function lobby() {
  setPh('lobby'); const url = location.origin + location.pathname + (LOCAL ? '?local' : '') + '#' + H.code; let q = '';
  try { const c = qrcode(0, 'M'); c.addData(url); c.make(); q = c.createSvgTag({ scalable: true, margin: 4 }); } catch { q = '<p>QR을 만들지 못했어요. 아래 번호로 들어와 주세요.</p>'; }
  scr(`<div class="bar lb"><h2>QR 찍고 우리 팀에 모여요!</h2><button class="btn l" data-z="-1">QR 작게</button><button class="btn l" data-z="1">QR 크게</button><button class="btn y" id="nx">게임 고르기</button></div><div class="bunting"></div><div class="pad lob"><div class="card"><div class="qr">${q}</div><div class="j">참가 번호</div><div class="j code">${H.code}</div></div><p>폰 카메라로 QR을 찍고 이름과 팀을 고르면 끝. 앱 설치도 가입도 없어요.</p><div class="chips" id="tms"></div></div>`);
  const size = d => { const z = clamp((store.get('wg-qr2') || 1) + d * .2, .4, 2); store.set('wg-qr2', z); $('#scr .qr').style.setProperty('--qz', z); }; size(0); click('[data-z]', b => size(+b.dataset.z));
  lobbyTeams(); click('#nx', menu); H.next = menu; push();
}
function lobbyTeams() { const e = $('#tms'); if (!e) return; const T = teams(); e.innerHTML = T.length ? T.map(t => `<div class="chip"><span>${mascot(t.c, 1)}</span>${esc(t.id)} <small>${mem(t.id)}명</small></div>`).join('') : '<p>첫 번째 팀을 기다리고 있어요</p>'; }

const CATS = ['몸풀기', '순발력', '두뇌', '올림픽', '퀴즈쇼', '추첨'];
function menu(cat) {
  if (typeof cat !== 'string') cat = H.cat || CATS[0]; H.cat = cat; setPh('menu');
  const list = cat === '퀴즈쇼' ? QUIZ.map((q, i) => `<button class="bib" data-q="${q.id}"><i>${i + 1}</i><b>${q.n}</b><small>${q.d}</small></button>`) : cat === '추첨' ? LOTS.map((q, i) => `<button class="bib" data-l="${i}"><i>${i + 1}</i><b>${q[0]}</b><small>${q[1]}</small></button>`) : GAMES.map((g, i) => g.cat === cat ? `<button class="bib ${H.did[g.id] ? 'did' : ''}" data-g="${i}"><i>${i + 1}</i><b>${g.n}</b><small>${H.did[g.id] ? '했어요 · ' : ''}${g.d}</small></button>` : '');
  scr(`<div class="bar"><h2>어떤 종목으로 겨룰까요?</h2>${SOLO ? '<button class="btn l" id="out">처음으로</button>' : '<button class="btn l" id="back">QR 보기</button>'}<button class="btn" id="fin">시상식</button></div><div class="tabs">${CATS.map(c => `<button class="${c === cat ? 'on' : ''}">${c}</button>`).join('')}</div><div class="menu"><div><div class="bibs">${list.join('')}</div></div><div class="side" id="side"></div></div>`);
  sideBar(); click('.tabs button', b => menu(b.textContent)); click('[data-g]', b => intro(GAMES[b.dataset.g])); click('[data-q]', b => quizIntro(QUIZ.find(q => q.id === b.dataset.q))); click('[data-l]', b => lot(+b.dataset.l)); click('#back', lobby); click('#out', () => location.reload()); click('#fin', final); H.next = null; push();
}
function sideBar() {
  const e = $('#side'); if (!e) return; const L = ranked(total());
  e.innerHTML = '<h3>종합 순위</h3>' + (L.length ? L.map(t => `<button class="tm" data-t="${esc(t.id)}"><span>${mascot(t.c, 1)}</span><b>${t.r}위 ${esc(t.id)}</b>${t.s}점</button>${H.open === t.id ? '<div class="adj"><button data-v="10">+10</button><button data-v="-10">-10</button><button data-v="x">팀 빼기</button></div>' : ''}`).join('') : '<p>아직 팀이 없어요. QR로 먼저 들어와 주세요.</p>') + (H.log.length ? `<button class="tm" id="undo"><b>↩ 마지막 판(${esc(H.log[H.log.length - 1].n)}) 취소</b></button>` : '');
  e.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { H.open = H.open === b.dataset.t ? null : b.dataset.t; sideBar(); });
  e.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { if (b.dataset.v === 'x') { for (const p in H.P) if (H.P[p].tm === H.open) delete H.P[p]; delete H.T[H.open]; H.open = null; soon(); } else H.T[H.open].adj += +b.dataset.v; save(); sideBar(); });
  const u = $('#undo'); if (u) u.onclick = () => { H.log.pop(); save(); sideBar(); toast('마지막 판 점수를 뺐어요'); };
}

/* 한 판: 소개 → 3·2·1 → 레이스 → 결과 */
function intro(g) {
  if (!teams().length) return toast('먼저 팀이 들어와야 시작할 수 있어요');
  setPh('intro'); H.R = { g, id: rid(), seed: Math.floor(Math.random() * 1e9), S: {}, t0: 0 };
  scr(`<div class="mid"><h1>${g.n}</h1><p>${g.d} · ${g.dur}초</p><p>팀원 평균으로 겨뤄요. 인원이 달라도 공평해요.</p><div class="row"><button class="btn y" id="go">시작!</button><button class="btn l" id="try">연습 판 (점수 없음)</button><button class="btn" id="bk">다른 게임</button></div></div>`);
  H.next = () => count(false); click('#go', H.next); click('#try', () => count(true)); click('#bk', menu); push();
}
function count(tryout) {
  const R = H.R; R.tryout = tryout; setPh('count'); R.t0 = performance.now() + 3600; let n = 3; H.next = null; push();
  const f = () => { if (n) { scr(`<div class="mid"><div class="num">${n}</div></div>`); tone(440, .2, 'square', .1); n--; H.tm = setTimeout(f, 1200); } else race(); }; f();
}
function race() {
  const R = H.R, g = R.g, T = teams(); setPh('play'); tone(880, .5, 'square', .1); if (SOLO) bots(R);
  scr(`<div class="bar"><h2>${g.n}</h2><div class="say" id="say">시작!</div><div class="clock" id="ck">${g.dur}</div></div><div class="lanes">${T.map(t => `<div class="lane" data-t="${esc(t.id)}"><div class="who"><em>-</em>${esc(t.id)}</div><div class="run"><span>${mascot(t.c)}</span></div><div class="sc">0</div></div>`).join('')}</div>`);
  const el = [...document.querySelectorAll('#scr .lane')].map((l, i) => ({ t: T[i].id, w: l.querySelector('.who'), e: l.querySelector('em'), r: l.querySelector('.run span'), s: l.querySelector('.sc') }));
  const say = m => { const e = $('#say'); if (e) e.textContent = m; };
  let lead = '', lastS = 99, nextD = 0; const grace = 1300 + Math.min(6000, Object.keys(H.P).length * 25);
  const loop = () => {
    const now = performance.now(), left = g.dur - (now - R.t0) / 1000, s = Math.max(0, Math.ceil(left));
    if (s !== lastS) { lastS = s; const c = $('#ck'); c.textContent = s; c.classList.toggle('hot', s <= 5); if (s <= 5 && s) tone(660, .1); if (s === 5) say('5초 남았어요!'); if (!s) { say('점수를 모으고 있어요…'); tone(330, .7, 'sawtooth', .08); } }
    if (now > nextD) {
      nextD = now + 300; const sc = avg(R), L = ranked(sc), mx = Math.max(.01, L[0].s), pr = clamp(1 - left / g.dur, .02, 1);
      for (const e of el) { const x = L.find(l => l.id === e.t); if (!x) continue; const k = clamp(x.s / mx, 0, 1) * pr * 100; e.r.style.left = k + '%'; e.r.style.transform = `translateX(${-k}%)`; e.s.textContent = fmt(x.s); e.e.textContent = x.s > 0 ? x.r : '-'; e.w.classList.toggle('top', x.r === 1 && x.s > 0); }
      if (L[0].s > 0 && L[1]?.s !== L[0].s && L[0].id !== lead) { if (lead && left > 5.5) { say(`${L[0].id}, 역전!`); tone(988, .15, 'triangle', .1); } else if (!lead) say(`${L[0].id} 선두!`); lead = L[0].id; }
    }
    if (left * 1000 < -grace) return result(); H.af = requestAnimationFrame(loop);
  }; loop();
}
const fmt = n => Number.isInteger(n) ? n : n.toFixed(1);
function avg(R) { const s = {}, c = {}; for (const p of Object.values(R.S)) { s[p.tm] = (s[p.tm] || 0) + p.s; c[p.tm] = (c[p.tm] || 0) + 1; } for (const t in s) s[t] = Math.max(0, Math.round(s[t] / c[t] * 10) / 10); return s; }
function result(R = H.R) {
  setPh('result'); const sc = avg(R), L = ranked(sc), pt = {}; L.forEach(t => pt[t.id] = t.s > 0 ? PTS[t.r - 1] : 0);
  if (!R.tryout) { H.log.push({ n: R.g.n, pt }); H.did[R.g.id] = 1; save(); }
  R.res = L.map(t => [t.id, t.r, t.s, R.tryout ? 0 : pt[t.id]]); const best = Object.values(R.S).filter(p => p.s > 0).sort((a, b) => b.s - a.s).slice(0, 3);
  scr(`<div class="mid"><h1 style="font-size:clamp(28px,calc(var(--w)*5),84px)">${R.g.n}${R.tryout ? ' 연습' : ''} 결과</h1><div class="rank">${L.map(t => `<div class="rk"><i style="font-style:normal">${t.r}</i><span>${mascot(t.c, 1)}</span><b>${esc(t.id)}</b><small>${fmt(t.s)}${R.g.u}</small><em style="font-style:normal">${R.tryout ? '' : '+' + pt[t.id]}</em></div>`).join('')}</div>${best.length ? `<p>개인 최고 기록: ${best.map(b => `${esc(b.nm || '참가자')}(${esc(b.tm)}) ${fmt(b.s)}${R.g.u}`).join(' · ')}</p>` : ''}<div class="row"><button class="btn y" id="nx">다음 게임</button><button class="btn l" id="ag">${R.tryout ? '이제 진짜로' : '한 번 더'}</button><button class="btn" id="fin">시상식</button></div></div>`);
  if (L[0]?.s > 0) { fanfare(); confetti(120); } H.next = menu; click('#nx', menu); click('#ag', () => R.quiz ? quizIntro(R.quiz) : intro(R.g)); click('#fin', final); push();
}
function final() {
  setPh('final'); H.next = null; const L = ranked(total()); if (!L.length) { setPh('menu'); return toast('아직 시상할 팀이 없어요'); }
  const box = (t, c) => t ? `<div class="${c}"><span>${mascot(t.c, 1)}</span><b>${esc(t.id)}</b><i>${t.r}위<small>${t.s}점</small></i></div>` : `<div></div>`;
  scr(`<div class="bar"><h2>오늘의 우승팀은?</h2><button class="btn l" id="bk">게임 더 하기</button></div><div class="mid"><div class="pod">${box(L[1], 's')}${box(L[0], 'g')}${box(L[2], 'z')}</div>${L.length > 3 ? `<p>${L.slice(3).map(t => `${t.r}위 ${esc(t.id)} ${t.s}점`).join(' · ')}</p>` : ''}</div>`);
  click('#bk', menu); const show = (c, ms, f) => setTimeout(() => { const e = $('#scr .pod .' + c); if (e) { e.classList.add('show'); f(); } }, ms);
  show('z', 900, () => tone(523, .4, 'triangle', .12)); show('s', 2300, () => tone(659, .4, 'triangle', .12)); show('g', 4300, () => { fanfare(); confetti(260); push(); });
}

/* 퀴즈쇼 */
const QUIZ = [
  { id: 'ox', n: 'OX 퀴즈', d: '맞으면 O, 틀리면 X', mk: r => mix(r, OX).slice(0, 10).map(([q, a]) => ({ q, o: ['O', 'X'], a: a === 'O' ? 0 : 1 })) },
  { id: 'com', n: '상식 퀴즈', d: '아는 듯 헷갈리는 네 가지 보기', mk: r => mix(r, TRIVIA).slice(0, 10).map(x => four(r, x)) },
  { id: 'cho', n: '초성 퀴즈', d: '초성만 보고 단어 맞히기', mk: r => mix(r, WORDS).slice(0, 10).map(w => four(r, [cho(w), w, ...mix(r, WORDS.filter(x => cho(x) !== cho(w))).sort((a, b) => Math.abs(a.length - w.length) - Math.abs(b.length - w.length)).slice(0, 3)])) },
  { id: 'my', n: '우리 팀 퀴즈', d: '직접 쓴 문제로 겨루기', mk: r => parseQ(store.get('wg-quiz') || SAMPLE).map(x => x.length === 2 ? { q: x[0], o: ['O', 'X'], a: x[1].toUpperCase() === 'O' ? 0 : 1 } : four(r, x)) },
];
const SAMPLE = '우리 팀장님이 가장 좋아하는 점심 메뉴는? | 김치찌개 | 돈가스 | 초밥 | 샐러드\n우리 사무실은 3층에 있다 | O';
const parseQ = t => t.split('\n').map(l => l.split(/[|\t]/).map(s => s.trim()).filter(Boolean)).filter(x => x.length >= 2 && (x.length > 2 || /^[ox]$/i.test(x[1])));
const four = (r, [q, a, ...w]) => { const o = mix(r, [a, ...w.slice(0, 3)]); return { q, o, a: o.indexOf(a) }; };
function quizIntro(z) {
  if (!teams().length) return toast('먼저 팀이 들어와야 시작할 수 있어요'); setPh('intro'); H.R = null;
  const my = z.id === 'my';
  scr(`<div class="mid"><h1>${z.n}</h1><p>${my ? '한 줄에 한 문제. 문제 | 정답 | 오답 | 오답 | 오답 — OX는 문제 | O' : '빨리 맞힐수록 점수가 커요. 모두 10문제예요.'}</p>${my ? `<textarea id="qe" rows="7" style="max-width:900px;color:var(--ink)" aria-label="문제 입력"></textarea>` : ''}<div class="row"><button class="btn y" id="go">시작!</button><button class="btn" id="bk">뒤로</button></div></div>`);
  const e = $('#qe'); if (e) { e.value = store.get('wg-quiz') || SAMPLE; e.oninput = () => store.set('wg-quiz', e.value); }
  const go = () => { const L = z.mk(Math.random); if (!L.length) return toast('문제를 한 줄 이상 적어 주세요'); H.Q = { z, L, i: -1, A: [], id: rid() }; quizNext(); };
  H.next = my ? null : go; click('#go', go); click('#bk', menu); push();
}
function quizNext() {
  const Q = H.Q; Q.i++; if (Q.i >= Q.L.length) return quizEnd(); const x = Q.L[Q.i]; setPh('quiz'); Q.shown = false; Q.A[Q.i] = {}; Q.end = performance.now() + QUIZ_SEC * 1000; Q.pub = { r: Q.id, i: Q.i, o: x.o, show: null }; H.next = reveal;
  scr(`<div class="bar"><h2>${Q.z.n} ${Q.i + 1}/${Q.L.length}</h2><div class="say" id="qn">0명 답했어요</div><div class="clock" id="ck">${QUIZ_SEC}</div></div><div class="mid qz"><h1>${esc(x.q)}</h1><div class="ans">${x.o.map((o, i) => `<div class="c${i}">${esc(o)}<small></small></div>`).join('')}</div><div class="row" id="qb"><button class="btn l">정답 보기</button></div></div>`);
  click('#qb button', reveal); push(); tone(740, .15, 'triangle', .1);
  if (SOLO) teams().filter(t => t.bot).forEach(t => setTimeout(() => hostGet({ k: 'a', id: 'bot-' + t.id, nm: t.id, tm: t.id, r: Q.id, i: Q.i, a: Math.random() < t.bot * .7 ? x.a : Math.floor(Math.random() * x.o.length) }), 1500 + Math.random() * 7000));
  const i = Q.i, f = () => { if (H.ph !== 'quiz' || Q.shown || Q.i !== i) return; const s = Math.max(0, Math.ceil((Q.end - performance.now()) / 1000)), c = $('#ck'); c.textContent = s; c.classList.toggle('hot', s <= 3); if (Q.end + 700 < performance.now()) return reveal(); H.tm = setTimeout(f, 200); }; f();
}
function reveal() {
  const Q = H.Q; if (!Q || Q.shown) return; Q.shown = true; const x = Q.L[Q.i], A = Object.values(Q.A[Q.i]);
  document.querySelectorAll('#scr .ans div').forEach((d, i) => { d.classList.add(i === x.a ? 'hit' : 'dim'); d.querySelector('small').textContent = A.filter(a => a.a === i).length + '명'; });
  Q.pub.show = x.a; push(); tone(1047, .4, 'triangle', .12); $('#ck').textContent = '끝';
  H.next = quizNext; $('#qb').innerHTML = `<button class="btn y">${Q.i + 1 < Q.L.length ? '다음 문제' : '결과 보기'}</button>`; click('#qb button', quizNext);
}
function quizEnd() { const Q = H.Q, S = {}; Q.A.forEach((A, i) => { for (const id in A) { S[id] = S[id] || { tm: A[id].tm, nm: A[id].nm, s: 0 }; if (A[id].a === Q.L[i].a) S[id].s += Math.round(50 + 50 * A[id].t); } }); H.R = { g: { id: 'q-' + Q.z.id, n: Q.z.n, u: '점', dur: 0 }, id: Q.id, seed: 0, t0: 0, S, quiz: Q.z }; result(); }

/* 경품 추첨 — 당첨자는 먼저 고르게 뽑고, 화면은 그 결과를 보여줌 */
const LOTS = [['두구두구 뽑기', '이름이 빠르게 바뀌다 멈춰요'], ['돌림판', '빙글빙글 돌아 한 명'], ['오리 경주', '먼저 도착한 오리가 당첨']];
const fair = n => { const b = new Uint32Array(1), lim = Math.floor(2 ** 32 / n) * n; do crypto.getRandomValues(b); while (b[0] >= lim); return b[0] % n; };
function lot(k) {
  setPh('lot'); H.next = null; H.won = H.won || []; let busy = false;
  scr(`<div class="bar"><h2>${LOTS[k][0]}</h2><button class="btn l" id="bk">뒤로</button></div><div class="lot"><aside><b class="j">추첨 명단 <span id="ln"></span></b><textarea id="ls" aria-label="추첨 명단" placeholder="이름을 한 줄에 하나씩"></textarea><div class="row"><button class="btn y" id="pp">참가자 넣기</button><button class="btn l" id="nn">번호 넣기</button></div><input id="nm" type="number" min="1" max="999" value="30" aria-label="마지막 번호"><b class="j">당첨</b><div class="win" id="wn"></div><button class="btn l" id="rs">당첨 비우기</button></aside><div class="st"><div id="stg" style="display:contents"><div class="slot">두근두근</div></div><button class="btn y" id="go">뽑기!</button></div></div>`);
  const ls = $('#ls'), g = $('#stg'), names = () => [...new Set(ls.value.split('\n').map(s => s.trim()).filter(Boolean))], pool = () => names().filter(n => !H.won.includes(n));
  const wins = () => { $('#wn').innerHTML = H.won.map(w => `<span>${esc(w)}</span>`).join(''); $('#ln').textContent = `${pool().length}명 남음`; };
  ls.value = store.get('wg-lot') || ''; ls.oninput = () => { store.set('wg-lot', ls.value); wins(); }; const put = a => { ls.value = a.join('\n'); ls.oninput(); };
  click('#pp', () => { const c = {}; const a = Object.values(H.P).map(p => { const n = `${p.nm || '참가자'} (${p.tm})`; c[n] = (c[n] || 0) + 1; return c[n] > 1 ? `${n} ${c[n]}` : n; }); a.length ? put(a) : toast('들어온 참가자가 없어요'); });
  click('#nn', () => put([...Array(clamp(+$('#nm').value || 1, 1, 999))].map((_, i) => `${i + 1}번`))); click('#rs', () => { H.won = []; wins(); }); click('#bk', menu); wins();
  const done = w => { busy = false; if (H.ph !== 'lot' || !g.isConnected) return; H.won.push(w); wins(); fanfare(); confetti(180); $('#go').hidden = false; $('#go').textContent = '한 명 더!'; };
  click('#go', () => {
    const p = pool(); if (busy) return; if (!p.length) return toast(names().length ? '모두 당첨됐어요' : '명단을 먼저 넣어 주세요'); busy = true; $('#go').hidden = true; const w = p[fair(p.length)], rnd = () => p[Math.floor(Math.random() * p.length)];
    const some = n => mix(Math.random, [w, ...mix(Math.random, p.filter(x => x !== w)).slice(0, n - 1)]);
    if (k === 0) { let d = 40; g.innerHTML = '<div class="slot"></div>'; const e = g.firstChild; const f = () => { d *= 1.09; const end = d > 480; e.textContent = end ? w : rnd(); tone(end ? 1047 : 500, .05); end ? done(w) : setTimeout(f, d); }; f(); }
    if (k === 1) {
      const S = some(12), n = S.length, c = document.createElement('canvas'); c.width = c.height = 900; g.innerHTML = ''; g.append(c); const x = c.getContext('2d'), col = ['#fff', '#ffcb1f', '#2468e8', '#23a455'], a = Math.PI * 2 / n, to = Math.PI * 12 - Math.PI / 2 - (S.indexOf(w) + .2 + Math.random() * .6) * a, t0 = performance.now(); let last = 0;
      const f = t => { const u = clamp((t - t0) / 6000, 0, 1), r = to * (1 - (1 - u) ** 3); x.clearRect(0, 0, 900, 900); S.forEach((s, i) => { x.fillStyle = col[(i + (n % 4 === 1 && i === n - 1 ? 1 : 0)) % 4]; x.beginPath(); x.moveTo(450, 460); x.arc(450, 460, 420, r + i * a, r + (i + 1) * a); x.fill(); x.save(); x.translate(450, 460); x.rotate(r + (i + .5) * a); x.fillStyle = i % 4 > 1 ? '#fff' : '#1b2550'; x.font = '40px Jua'; x.textAlign = 'right'; x.textBaseline = 'middle'; x.fillText(s, 395, 0, 290); x.restore(); }); x.fillStyle = '#1b2550'; x.beginPath(); x.arc(450, 460, 46, 0, 7); x.moveTo(415, 4); x.lineTo(485, 4); x.lineTo(450, 80); x.fill(); const k = Math.floor(r / a); if (k !== last) { last = k; tone(700, .03); } if (u < 1) requestAnimationFrame(f); else { const e = document.createElement('div'); e.className = 'j'; e.style.fontSize = 'clamp(28px,calc(var(--w)*5),80px)'; e.textContent = w + ' 당첨!'; g.append(e); done(w); } }; requestAnimationFrame(f);
    }
    if (k === 2) {
      const S = some(8); g.innerHTML = `<div class="duck">${S.map(s => `<div class="lane"><div class="who">${esc(s)}</div><div class="run"><span>${mascot(9)}</span></div></div>`).join('')}</div>`; fit(); const e = [...g.querySelectorAll('.run span')], pos = S.map(() => 0), wi = S.indexOf(w); let t = 0;
      const f = () => { t++; const base = t / 36 * 88; pos.forEach((_, i) => { const tgt = i === wi ? base : base * (.93 - i * .012) + (t < 26 ? 9 : 0); pos[i] = Math.max(pos[i], Math.min(i === wi ? 88 : 83, tgt + (t < 28 ? Math.random() * 14 - 8 : 0))); e[i].style.left = pos[i] + '%'; }); tone(500 + t * 12, .05); if (t < 36) setTimeout(f, 220); else setTimeout(() => { const d = document.createElement('div'); d.className = 'j'; d.style.cssText = 'position:absolute;font-size:clamp(30px,calc(var(--w)*6),100px);background:var(--sun);color:var(--ink);padding:.2em .6em;border-radius:16px'; d.textContent = w + ' 당첨!'; g.append(d); done(w); }, 500); }; f();
    }
  }); push();
}

function confetti(n) {
  const c = $('#conf'), r = c.getBoundingClientRect(), g = c.getContext('2d'); c.width = r.width; c.height = r.height; const P = Array.from({ length: n }, () => ({ x: Math.random() * r.width, y: -Math.random() * r.height * .6, v: 120 + Math.random() * 220, a: Math.random() * 6, c: ['#fff', '#ffcb1f', '#2468e8', '#23a455'][Math.floor(Math.random() * 4)] })); let t = performance.now(), end = t + 4500;
  const f = now => { const d = (now - t) / 1000; t = now; g.clearRect(0, 0, c.width, c.height); for (const p of P) { p.y += p.v * d; p.a += d * 4; g.fillStyle = p.c; g.save(); g.translate(p.x + Math.sin(p.a) * 14, p.y); g.rotate(p.a); g.fillRect(-5, -8, 10, 16 * Math.abs(Math.cos(p.a))); g.restore(); } if (now < end) requestAnimationFrame(f); else g.clearRect(0, 0, c.width, c.height); }; requestAnimationFrame(f);
}
function bots(R) { for (const t of teams().filter(t => t.bot)) { const goal = R.g.avg * t.bot * (.75 + Math.random() * .4); const iv = setInterval(() => { if (H.R !== R || H.ph !== 'play') return clearInterval(iv); const u = clamp((performance.now() - R.t0) / 1000 / R.g.dur, 0, 1); hostGet({ k: 's', id: 'bot-' + t.id, nm: t.id, tm: t.id, r: R.id, s: Math.round(goal * clamp(u + Math.sin(u * 9 + t.c) * .05, 0, 1)) }); }, 500); } }

/* ══ 폰 ══ */
let P = null;
function startPlayer(code) {
  $('#home').hidden = true; $('#player').hidden = false;
  P = { code, ...(SOLO ? { id: 'me', nm: '나', tm: '우리 팀', ok: true } : (!LOCAL && store.get('wg-me-' + code)) || { id: rid() }), st: null };
  if (SOLO) return; P.ok = false; view(`<div class="pc"><h1>방에 들어가는 중…</h1></div>`);
  P.net = makeNet(code, false, playerGet, () => { P.net.send({ k: 'hi', id: P.id }); if (P.tm) join(); setTimeout(() => { if (!P.st) { view(`<div class="pc"><h1>방을 찾지 못했어요</h1><p>참가 번호 ${esc(code)}이 맞는지, 큰 화면이 켜져 있는지 확인해 주세요.</p><button class="btn y" id="re">다시 해 보기</button></div>`); $('#re').onclick = () => location.reload(); } }, 7000); });
  addEventListener('pagehide', () => P.net.send({ k: 'bye', id: P.id }, true)); addEventListener('pageshow', e => { if (e.persisted && P.tm) join(); });
}
const view = h => { const p = $('#player'); p.style.setProperty('--tc', P.c != null ? TC[P.c] : '#d9482b'); p.innerHTML = h; };
const ptop = v => `<div class="ptop"><span>${mascot(P.c || 0, 1)}</span><b>${esc(P.tm)} · ${esc(P.nm)}</b><i id="my">${v}</i></div>`;
const join = () => { P.tryJ = Date.now(); P.net.send({ k: 'join', id: P.id, nm: P.nm, tm: P.tm }); };
const wait = (h, p) => view(ptop(P.last || '준비') + `<div class="pc"><div class="mm">${mascot(P.c || 0)}</div><h1>${h}</h1><p>${p}</p></div>`);
function joinForm(err) {
  P.form = true; const T = P.st.tm; view(`<div class="pc"><h1>어느 팀이에요?</h1><form class="form"><label>내 이름<input id="fn" maxlength="8" autocomplete="off" placeholder="예: 성철"></label>${T.length ? `<div><b>들어갈 팀 고르기</b><div class="chips" id="ft"></div></div>` : ''}<label>${T.length ? '또는 새 팀 만들기' : '우리 팀 이름'}<input id="fm" maxlength="10" autocomplete="off" placeholder="예: 총무팀"></label><button class="btn y">들어가기</button><p id="fe">${err || ''}</p></form></div>`);
  $('#fn').value = P.nm || ''; let sel = ''; formTeams(); $('#player form').onclick = e => { const c = e.target.closest('.chip'); if (!c) return; e.preventDefault(); P.sel = sel = c.dataset.t; $('#fm').value = ''; formTeams(); };
  $('#fm').oninput = () => { P.sel = ''; formTeams(); };
  $('#player form').onsubmit = e => { e.preventDefault(); const nm = $('#fn').value.trim(), tm = P.sel || $('#fm').value.trim(); if (!nm) return $('#fe').textContent = '이름을 적어 주세요'; if (!tm) return $('#fe').textContent = '팀을 고르거나 새로 만들어 주세요';
    try { DeviceMotionEvent?.requestPermission?.().catch(() => {}); } catch {} // 아이폰 동작 센서 허용
    P.nm = nm; P.tm = tm; P.form = false; P.tries = 0; if (!LOCAL) store.set('wg-me-' + P.code, { id: P.id, nm, tm }); join(); view('<div class="pc"><h1>들어가는 중…</h1></div>'); };
}
const formTeams = () => { const e = $('#ft'); if (e) e.innerHTML = P.st.tm.map(([id, c]) => `<button type="button" class="chip ${P.sel === id ? 'on' : ''}" data-t="${esc(id)}"><span>${mascot(c, 1)}</span>${esc(id)}</button>`).join(''); };
function playerGet(m) {
  if (m.k !== 'st' || !P) return; const had = P.st; P.st = m;
  if (!P.tm || P.form) { if (!P.form || (had && !had.tm.length && m.tm.length)) joinForm(); else formTeams(); return; }
  const t = m.tm.find(x => x[0] === P.tm);
  if (!t) { P.ok = false; if (P.tries > 2) { P.tm = ''; return joinForm(m.tm.length >= 12 ? '팀은 12개까지예요. 있는 팀을 골라 주세요.' : '팀을 다시 골라 주세요.'); } if (Date.now() - (P.tryJ || 0) > 1500) { P.tries = (P.tries || 0) + 1; join(); } return; }
  P.c = t[1]; P.ok = true; P.tries = 0; const key = [m.ph, m.r, m.i, m.show].join(); if (key === P.key) return; P.key = key;
  const g = GAMES.find(x => x.id === m.g);
  if (m.ph === 'count' || m.ph === 'play') { if (P.run !== m.r && g) runGame(g, m); return; }
  if (m.ph === 'quiz') return quizPhone(m);
  stopGame();
  if (m.ph === 'intro' && g) { view(ptop('준비') + `<div class="pc"><h1>${g.n}</h1><p>${g.d}</p>${g.mic && !P.mic ? '<button class="btn y" id="mic">마이크 켜기</button>' : ''}<p>큰 화면을 봐 주세요!</p></div>`); const b = $('#mic'); if (b) b.onclick = async () => { try { const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); wake(); const an = AC.createAnalyser(); AC.createMediaStreamSource(s).connect(an); P.mic = an; b.textContent = '마이크 준비 완료!'; } catch { b.textContent = '마이크 없이 박수로 할게요'; } }; return; }
  if (m.ph === 'result' && m.res) { const r = m.res.find(x => x[0] === P.tm); if (r) return wait(`${r[1]}위!`, `팀 평균 ${fmt(r[2])} · ${r[3] ? `+${r[3]}점` : '이번 판은 점수가 없어요'}`); }
  if (m.ph === 'final' && m.tot) { const r = m.tot.find(x => x[0] === P.tm); return wait(r ? '큰 화면을 봐 주세요!' : '시상식', '오늘의 우승팀을 발표하고 있어요'); }
  if (m.ph === 'lot') return wait('경품 추첨 중', '이름이 불릴지도 몰라요. 큰 화면을 봐 주세요!');
  wait('입장 완료!', '곧 게임이 시작돼요. 화면을 켜 두세요.');
}
let G = null;
function stopGame() { if (G) { G.dead = true; G.off.forEach(f => f()); G = null; } }
const up = m => { const o = { id: P.id, nm: P.nm, tm: P.tm, ...m }; SOLO ? hostGet(o) : P.net.send(o); };
function runGame(g, m) {
  stopGame(); P.run = m.r; const t0 = performance.now() + m.left, t1 = t0 + g.dur * 1000; let sd = m.sd || 1, score = 0, sent = -1;
  const a = G = { off: [], dead: false, color: TC[P.c || 0], mic: P.mic,
    rnd() { sd = (sd + 0x6d2b79f5) | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; },
    set(v) { if (a.dead || a.over) return; score = Math.max(0, v); const e = $('#my'); if (e) e.textContent = score; }, add(n) { a.set(score + n); },
    fx(t, bad) { if (!a.el) return; const e = document.createElement('div'); e.className = 'fx ' + (bad ? 'bad' : ''); e.textContent = t; a.el.parentNode.append(e); setTimeout(() => e.remove(), 600); },
    tick() { tone(520, .04, 'square', .03); }, note(f) { tone(f, .18, 'triangle', .12); }, buzz(n) { try { navigator.vibrate?.(n); } catch {} },
    good(t) { tone(880, .09, 'triangle', .1); if (t) a.fx(t); }, bad(t) { tone(150, .18, 'sawtooth', .06); a.buzz(80); if (t) a.fx(t, 1); const e = a.el; e.classList.remove('shk'); void e.offsetWidth; e.classList.add('shk'); },
    on(t, ev, f) { const h = e => { if (!a.dead && !a.over) { if (ev === 'pointerdown' && e.cancelable && e.target.tagName !== 'INPUT') e.preventDefault(); f(e); } }; t.addEventListener(ev, h, { passive: false }); a.off.push(() => t.removeEventListener(ev, h)); },
    after(ms, f) { const i = setTimeout(() => !a.dead && !a.over && f(), ms); a.off.push(() => clearTimeout(i)); }, every(ms, f) { const i = setInterval(() => !a.dead && !a.over && f(), ms); a.off.push(() => clearInterval(i)); },
    raf(f) { let l = performance.now(); const h = n => { if (a.dead || a.over) return; f(clamp((n - l) / 1000, 0, .05)); l = n; requestAnimationFrame(h); }; requestAnimationFrame(h); } };
  const send = f => { if (score !== sent || f) { sent = score; up({ k: 's', r: m.r, s: score }); } };
  const begin = () => { if (a.dead) return; view(ptop(0) + '<div class="tb"><u></u></div><div class="play"><div id="gm" style="flex:1;min-height:0;display:flex;flex-direction:column;position:relative"></div></div>'); a.el = $('#gm'); const bar = $('#player .tb u'); g.run(a); send(1);
    const gap = SOLO ? 250 : clamp((P.st.n || 1) * 30, 700, 4000); let iv = setInterval(() => send(), gap), bi = setInterval(() => bar.style.width = clamp((t1 - performance.now()) / g.dur / 10, 0, 100) + '%', 100); a.off.push(() => { clearInterval(iv); clearInterval(bi); });
    const e = setTimeout(() => { a.over = true; clearInterval(iv); a.off.push(() => 0); P.last = score; const n = P.st.n || 1; setTimeout(() => up({ k: 's', r: m.r, s: score }), SOLO ? 0 : Math.random() * Math.min(5000, n * 20)); wait('그만!', `내 기록 ${score}${g.u}`); }, t1 - performance.now()); a.off.push(() => clearTimeout(e)); };
  if (t0 > performance.now()) { let n; const c = () => { if (a.dead) return; const s = Math.ceil((t0 - performance.now()) / 1200); if (s <= 0) return begin(); if (s !== n) { n = s; view(ptop('준비') + `<div class="pc"><p>${g.d}</p><div class="num" style="font-size:180px">${s}</div></div>`); } setTimeout(c, 40); }; c(); }
  else if (t1 - performance.now() > 1500) begin(); else wait('이번 판은 끝나 가요', '다음 판부터 함께해요');
}
function quizPhone(m) {
  stopGame(); const k = m.r + m.i, mine = P.qk === k ? P.qa : null;
  if (m.show != null) { const ok = mine === m.show; return wait(mine == null ? '시간 초과!' : ok ? '정답이에요!' : '아쉬워요!', `정답은 ${esc(m.o[m.show])}`); }
  if (mine != null) return; const ox = m.o.length === 2;
  view(ptop(`${m.i + 1}번`) + `<div class="play"><div class="opts" style="--c:${ox ? 2 : 1}">${m.o.map((o, i) => `<button class="opt c${i}" style="color:#fff${ox ? ';font-size:90px' : ''}">${esc(o)}</button>`).join('')}</div></div>`);
  document.querySelectorAll('#player .opt').forEach((b, i) => b.onclick = () => { P.qk = k; P.qa = i; up({ k: 'a', r: m.r, i: m.i, a: i }); wait('답을 보냈어요', `내 답: ${esc(m.o[i])}`); });
}

/* ── 시작 ── */
$('#jog').innerHTML = [2, 5, 1].map(c => `<div><span>${mascot(c)}</span></div>`).join('');
$('#goHost').onclick = () => { if (!ONLINE) return $('#homeMsg').textContent = '이 체험판에서는 혼자 연습만 할 수 있어요. 여럿이 하려면 웹사이트에 올려야 해요.'; startHost(false); };
$('#goJoin').onclick = () => { if (!ONLINE) return $('#goHost').onclick(); $('#homeMsg').innerHTML = '<span class="go"><input id="ci" inputmode="numeric" maxlength="5" placeholder="큰 화면의 참가 번호 5자리" aria-label="참가 번호" style="flex:1 1 200px"><button class="btn" id="cg">들어가기</button></span>'; $('#ci').focus(); $('#cg').onclick = () => { const c = $('#ci').value.trim(); if (!/^\d{5}$/.test(c)) return toast('숫자 5자리를 넣어 주세요'); location.hash = c; startPlayer(c); }; };
$('#goSolo').onclick = () => { SOLO = true; document.body.classList.add('duo'); try { DeviceMotionEvent?.requestPermission?.().catch(() => {}); } catch {} startPlayer('SOLO'); startHost(false); };
$('#snd').onclick = e => { mute = !mute; e.target.textContent = mute ? '소리 켜기' : '소리 끄기'; };
$('#full').onclick = () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); } catch {} };
if (!document.documentElement.requestFullscreen) $('#full').hidden = true;
addEventListener('keydown', e => { if (!H || /INPUT|TEXTAREA/.test(e.target.tagName)) return; if ([' ', 'PageDown', 'ArrowRight'].includes(e.key)) { if (e.target.tagName === 'BUTTON' && e.key !== 'PageDown' && e.key !== 'ArrowRight') { if (H.next && !e.repeat && e.key === ' ') e.preventDefault(); else return; } if (H.next && !e.repeat) { const n = H.next; e.preventDefault(); n(); } } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && P?.net && P.tm && !P.form) join(); });
try { let wl; const lock = async () => { try { wl = await navigator.wakeLock?.request('screen'); } catch {} }; addEventListener('pointerdown', () => { if (!wl || wl.released) lock(); }); } catch {}
const oldH = store.get('wg-host');
if (ONLINE && /^#\d{5}$/.test(location.hash)) startPlayer(location.hash.slice(1));
else if (ONLINE && oldH && Date.now() - oldH.at < 12 * 36e5 && Object.keys(oldH.T).length) { const b = document.createElement('button'); b.className = 'btn'; b.textContent = `하던 방 이어서 열기 (${oldH.code})`; b.onclick = () => startHost(true); $('.go').prepend(b); }
