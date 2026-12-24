/* 한밤의 간식 도둑 — 난이도와 손맛은 config 한곳에서 바꿉니다. */
{
const config = {
  night: 165,                 // 한 밤의 길이(초)
  needs: [7, 12, 17],         // 아기 고양이마다 필요한 배부름
  walk: 2.5, run: 4.9,        // 고양이 속도
  loadSlow: 0.07,             // 간식 하나마다 느려지는 비율
  carry: 3,                   // 처음에 들 수 있는 개수
  runNoise: 31, walkNoise: 3, decay: 8, stillDecay: 13,
  cup: 34, bell: 22, squeak: 15, grab: 4, gold: 100,
  warn: 55,                   // 뒤척이기 시작하는 소음
  owner: 4.2, ownerBack: 2.2, wakeDelay: .95, loseSight: 3.2,
  reach: 0.85, shake: 1,
  vac: 1.7, vacRide: 3.7, vacBattery: 7, vacCharge: 8, vacBump: 26, trip: 1.9, // 로봇청소기
  thunderGap: 11, thunderLen: 3.4, sleepwalk: 1.25, darkSight: 4.2, starTime: 40, // 밤마다 바뀌는 규칙
};
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const hyp = Math.hypot, rnd = (a, b) => a + Math.random() * (b - a);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} } };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const touch = matchMedia('(pointer:coarse)').matches;

/* 밤마다 규칙이 하나씩 바뀐다: 첫째 밤은 기본, 그다음은 천둥 → 몽유병 → 정전 */
const NIGHTS = {
  calm: { n: '고요한 밤', d: '', i: '<path d="M34 8a18 18 0 1 0 10 28A20 20 0 0 1 34 8z" fill="#ffe27a"/>' },
  thunder: { n: '천둥 치는 밤', d: '우르릉 울릴 때는 달려도 안 들려요', i: '<path d="M14 26a9 9 0 0 1 2-17 12 12 0 0 1 22 3 8 8 0 0 1 0 15z" fill="#cfd8ff"/><path d="M27 24l-9 14h8l-4 12 14-17h-8l5-9z" fill="#ffd23d"/>' },
  walk: { n: '몽유병 밤', d: '주인이 자면서 걸어 다녀요. 부딪히지 마세요!', i: '<circle cx="26" cy="22" r="14" fill="#ffd2b0"/><path d="M12 17C16 4 36 4 40 17z" fill="#8b7be8"/><path d="M17 24q3 3 6 0M29 24q3 3 6 0" stroke="#3a2a4f" stroke-width="2.500" fill="none"/><path d="M8 42h16M28 42h16" stroke="#ff9db0" stroke-width="7" stroke-linecap="round"/>' },
  dark: { n: '정전된 밤', d: '깜깜해서 주인도 멀리 못 봐요', i: '<path d="M18 40h16v6H18z" fill="#cfd8ff"/><path d="M26 6a15 15 0 0 0-8 28h16a15 15 0 0 0-8-28z" fill="#5a4f86"/><path d="M8 8l36 36" stroke="#ff6f91" stroke-width="5" stroke-linecap="round"/>' } };
const nightKind = n => n < 2 ? 'calm' : ['thunder', 'walk', 'dark'][(n - 2) % 3];
const OPT = Object.assign({ m: 80, s: 80, k: 100 }, store.get('snack-set', {})); for (const k in OPT) if (!(OPT[k] >= 0 && OPT[k] <= 100)) OPT[k] = 80;

/* ───────── 3D 기본 ───────── */
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const C = h => new THREE.Color(h).convertSRGBToLinear();
scene.background = new THREE.Color('#2c2350');
const cam = new THREE.PerspectiveCamera(38, 1, .1, 80);

const grad = new THREE.DataTexture(new Uint8Array([95, 165, 225, 255]), 4, 1, THREE.LuminanceFormat);
grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
const mats = {};
const M = (h, glow = 0) => mats[h + glow] ||= new THREE.MeshToonMaterial({ color: C(h), gradientMap: grad, emissive: glow ? C(h) : new THREE.Color(0), emissiveIntensity: glow });
const G = {
  ball: new THREE.SphereGeometry(1, 24, 18), small: new THREE.SphereGeometry(1, 12, 9),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 24), cone: new THREE.ConeGeometry(1, 1, 20), tor: new THREE.TorusGeometry(1, .22, 10, 28),
};
function add(p, geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, cast = true) {
  const m = new THREE.Mesh(geo, typeof mat === 'string' ? M(mat) : mat);
  m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = cast; m.receiveShadow = true; p.add(m); return m;
}
const boxCache = {};
function rbox(w, h, d, r = .1) {
  const k = [w, h, d, r].join();
  if (boxCache[k]) return boxCache[k];
  r = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
  const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r, q = r * .6;
  s.moveTo(-x, -y - r + 0); s.lineTo(x, -y - r); s.quadraticCurveTo(x + r, -y - r, x + r, -y);
  s.lineTo(x + r, y); s.quadraticCurveTo(x + r, y + r, x, y + r); s.lineTo(-x, y + r);
  s.quadraticCurveTo(-x - r, y + r, -x - r, y); s.lineTo(-x - r, -y); s.quadraticCurveTo(-x - r, -y - r, -x, -y - r);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - q * 2, bevelEnabled: true, bevelSize: q, bevelOffset: -q, bevelThickness: q, bevelSegments: 3, curveSegments: 5 });
  g.translate(0, 0, -(d / 2 - q)); return boxCache[k] = g;
}
const box = (p, w, h, d, mat, x, y, z, r = .1, cast = true) => add(p, rbox(w, h, d, r), mat, x, y, z, 1, 1, 1, cast);
const grp = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g };

/* 빛 */
const hemi = new THREE.HemisphereLight(C('#a9b4ff'), C('#5b4a86'), .85); scene.add(hemi);
const moon = new THREE.DirectionalLight(C('#c9d6ff'), .85); moon.position.set(-9, 15, -4); scene.add(moon, moon.target);
moon.castShadow = true; moon.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 1024 : 2048); moon.shadow.bias = -.002; moon.shadow.normalBias = .03;
Object.assign(moon.shadow.camera, { left: -13, right: 13, top: 11, bottom: -11, near: 1, far: 34 });
const fridgeL = new THREE.PointLight(C('#ffd98a'), 1.05, 8, 1.6); fridgeL.position.set(7.1, 1.7, -3.7); scene.add(fridgeL);
const homeL = new THREE.PointLight(C('#ff9f6b'), 1.2, 6.5, 1.6); homeL.position.set(-7, 2, 3.8); scene.add(homeL);
const roomL = new THREE.PointLight(C('#ffe2ad'), 0, 26, 1); roomL.position.set(0, 6.5, 0); scene.add(roomL);

/* ───────── 부엌 ───────── */
const W = 9, D = 6.5;
let solids = [], owns = [], hides = [], squeaks, props, spots, hideRings, goldSpot, rug, home, SEAT, STAND; // 모두 막는 것 / 주인만 막는 것
const solid = (x, z, w, d, tall = true) => solids.push({ x, z, w: w / 2, d: d / 2, tall });
const K = grp(scene), L = grp(scene); let room = K;
function shell(o) {
  const cv = document.createElement('canvas'); cv.width = 1152; cv.height = 832; const g = cv.getContext('2d');
  g.fillStyle = '#b98a72'; g.fillRect(0, 0, 1152, 832);
  for (let r = 0; r < 13; r++) for (let x = -(r * 97 % 190); x < 1152; x += 192) {
    g.fillStyle = ['#c4937a', '#bb8a72', '#cb9c80', '#b4836c'][(r * 3 + Math.round(x / 192) * 5 + 40) % 4];
    g.beginPath(); const X = x + 2, Y = r * 64 + 2, w = 188, h = 60, q = 7;
    g.moveTo(X + q, Y); g.arcTo(X + w, Y, X + w, Y + h, q); g.arcTo(X + w, Y + h, X, Y + h, q); g.arcTo(X, Y + h, X, Y, q); g.arcTo(X, Y, X + w, Y, q); g.fill();
    g.strokeStyle = '#a3745f55'; g.lineWidth = 2; g.beginPath(); g.moveTo(X + 20, Y + 22); g.bezierCurveTo(X + 70, Y + 12, X + 110, Y + 34, X + 165, Y + 24); g.stroke();
  }
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
  const f = add(room, new THREE.PlaneGeometry(W * 2, D * 2), new THREE.MeshToonMaterial({ map: t, gradientMap: grad }), 0, 0, 0, 1, 1, 1, false); f.rotation.x = -Math.PI / 2;
  // 벽
  box(room, 18.6, 3.4, .3, o.back, 0, 1.7, -D - .15, .05); box(room, 18.6, .28, .36, o.trim, 0, .14, -D - .1, .04, false);
  box(room, .3, 3.4, 13.3, o.side, -W - .15, 1.7, 0, .05, false); box(room, .3, 1.1, 13.3, o.side, W + .15, .55, 0, .05, false);
  box(room, 18.9, .35, .3, o.side, 0, .1, D + .15, .05, false);
  for (let x = -8; x < 9; x += 1.6) add(room, G.small, o.dot, x, 2.75 - (Math.round(x / 1.6) % 2 ? .3 : 0), -D + .02, .09, .09, .02, false);
  // 창문 + 달
  const w = grp(room, o.win, 2.05, -D + .04);
  box(w, 2.6, 1.9, .12, '#fff4dc', 0, 0, 0, .1, false);
  const sky = box(w, 2.3, 1.6, .06, M('#4c56b8', .7), 0, 0, .06, .08, false); sky.receiveShadow = false;
  add(w, G.ball, M('#fff3b8', 1), .5, .3, .1, .34, .34, .03, false);
  for (const [a, b] of [[-.8, .45], [-.3, .1], [-.75, -.35], [.1, .55]]) add(w, G.small, M('#ffffff', 1), a, b, .11, .035, .035, .01, false);
  box(w, .09, 1.7, .1, '#fff4dc', 0, 0, .1, .03, false); box(w, 2.4, .09, .1, '#fff4dc', 0, 0, .1, .03, false);
  if (!o.beam) return;
  // 바닥에 드리운 달빛
  const lg = new THREE.BufferGeometry(); const q = [];
  const pane = (x, z) => { const s = (z) => (z + 5) * .55; const A = [x + s(z), z], B = [x + 1.25 + s(z), z], E = [x + 1.25 + s(z + 1.5), z + 1.5], F = [x + s(z + 1.5), z + 1.5]; for (const p of [A, F, B, B, F, E]) q.push(p[0], .012, p[1]) };
  pane(-5.6, -4.4); pane(-4.2, -4.4); pane(-5.6, -2.75); pane(-4.2, -2.75);
  lg.setAttribute('position', new THREE.Float32BufferAttribute(q, 3));
  scene.userData.beam = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ color: C('#cdd8ff'), transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide })); room.add(scene.userData.beam);
}
shell({ back: '#7f8fd6', side: '#7787ce', trim: '#f3e6ff', dot: '#a7b4ec', win: -4.5, beam: true });
// 싱크대
{
  const k = grp(room, 1.6, 0, -5.65); solid(1.6, -5.65, 8.2, 1.6);
  box(k, 8.2, 1.35, 1.5, '#8fd3c4', 0, .72, 0, .1); box(k, 8.4, .18, 1.7, '#fff4dc', 0, 1.46, .02, .08);
  for (let i = 0; i < 6; i++) { const x = -3.4 + i * 1.36; box(k, 1.2, 1, .08, '#a9e3d6', x, .72, .76, .1); add(k, G.small, '#ffcf5c', x + .4, .9, .84, .07) }
  box(k, 1.5, .1, 1, '#c9d2ee', -1.9, 1.52, .05, .05); box(k, 1.25, .1, .75, '#8d99c9', -1.9, 1.55, .05, .05);
  const t = add(k, G.tor, '#dfe5ff', -1.9, 1.85, -.35, .22, .32, .22); t.rotation.y = Math.PI / 2;
  // 냄비, 병, 식빵, 화분
  add(k, G.cyl, '#ff7d7d', .6, 1.8, -.1, .42, .5, .42); add(k, G.cyl, '#ff9b94', .6, 2.08, -.1, .46, .07, .46); add(k, G.small, '#fff4dc', .6, 2.17, -.1, .09); box(k, 1.25, .1, .12, '#7a4a62', .6, 1.95, -.1, .04);
  for (const [x, c, h] of [[2, '#ffcf5c', .6], [2.4, '#ff9a6b', .48], [2.75, '#b8a2ff', .55]]) { add(k, G.cyl, c, x, 1.55 + h / 2, -.25, .15, h, .15); add(k, G.cyl, '#fff4dc', x, 1.6 + h, -.25, .11, .1, .11) }
  box(k, .75, .55, .5, '#e9a65f', 3.5, 1.82, 0, .2); add(k, G.cyl, '#e07a54', -3.5, 1.75, -.2, .25, .4, .25);
  for (let i = 0; i < 7; i++) { const a = i * .9; add(k, G.small, i % 2 ? '#63c98b' : '#4fb87c', -3.5 + Math.cos(a) * .22, 2.1 + (i % 3) * .1, -.2 + Math.sin(a) * .2, .17, .25, .17) }
  // 선반
  box(room, 3.4, .12, .5, '#fff4dc', 3.6, 2.55, -6.2, .05);
  [['#ff9db0', .3], ['#ffd37a', .4], ['#9fe0d0', .28], ['#b8a2ff', .36], ['#ffb27a', .3]].forEach(([c, h], i) => add(room, G.cyl, c, 2.3 + i * .62, 2.62 + h / 2, -6.2, .2, h, .2));
}
// 냉장고 (문이 살짝 열려 있음)
{
  const f = grp(room, 7.1, 0, -5.55); solid(7.1, -5.55, 2.1, 1.7);
  box(f, 2, 3.5, .12, '#ffb3a1', 0, 1.75, -.74, .05); box(f, .14, 3.5, 1.5, '#ffb3a1', -.95, 1.75, 0, .06); box(f, .14, 3.5, 1.5, '#ffb3a1', .95, 1.75, 0, .06);
  box(f, 2.04, .16, 1.55, '#ffc3b4', 0, 3.47, 0, .07); box(f, 2.04, .16, 1.55, '#ffb3a1', 0, .1, 0, .07);
  const inn = box(f, 1.8, 3.25, .05, M('#ffe9b0', .95), 0, 1.78, -.64, .03, false); inn.receiveShadow = false;
  for (const y of [1.15, 1.95, 2.7]) box(f, 1.76, .06, 1.2, M('#eaf3ff', .35), 0, y, -.05, .02, false);
  const it = [[-.5, 1.35, '#ff7d7d'], [0, 1.4, '#7fd6a6'], [.5, 1.32, '#ffcf5c'], [-.45, 2.15, '#b8a2ff'], [.35, 2.2, '#ff9a6b'], [-.2, 2.9, '#9fe0d0'], [.45, 2.88, '#ffcf5c']];
  for (const [x, y, c] of it) add(f, G.ball, M(c, .25), x, y, 0, .2, .2, .2, false);
  const d = grp(f, .98, 1.75, .72); d.rotation.y = 1.15 + .5; box(d, .16, 3.45, 1.9, '#ffb3a1', 0, 0, .95, .08);
  box(d, .1, .8, .08, '#fff4dc', .13, .1, 1.7, .03);
  d.rotation.y = .5;
}
// 안락의자 (주인 자리)
const chair = grp(room, -6.7, 0, -4.3); solid(-6.7, -4.3, 2.5, 2.2); chair.rotation.y = .25;
{
  box(chair, 2.3, .8, 2, '#d96b8f', 0, .5, 0, .25); box(chair, 2.3, 1.9, .6, '#c95a80', 0, 1.2, -.85, .28);
  box(chair, .5, 1.25, 1.9, '#e67d9e', -1.05, .7, .05, .23); box(chair, .5, 1.25, 1.9, '#e67d9e', 1.05, .7, .05, .23);
}
// 스탠드 조명
{ const l = grp(room, -8.45, 0, -2.3); solid(-8.45, -2.3, .6, .6, false); add(l, G.cyl, '#7a4a62', 0, .05, 0, .35, .1, .35); add(l, G.cyl, '#7a4a62', 0, 1, 0, .05, 2, .05); const s = add(l, new THREE.CylinderGeometry(.3, .55, .6, 20), M('#ffd08a', .12), 0, 2.1, 0); scene.userData.shade = s }
// 식탁: 고양이는 밑으로 지나갈 수 있다
const tableTop = [];
{
  const t = grp(room, 1, 0, -.5); owns.push({ x: 1, z: -.5, w: 2.1, d: 1.2 });
  const tm = new THREE.MeshToonMaterial({ color: C('#f2b872'), gradientMap: grad, transparent: true });
  const cl = new THREE.MeshToonMaterial({ color: C('#fff4dc'), gradientMap: grad, transparent: true });
  tableTop.push(tm, cl);
  box(t, 4.2, .2, 2.4, tm, 0, 1.4, 0, .1); box(t, 1.5, .06, 2.46, cl, 0, 1.5, 0, .03, false);
  add(t, G.cyl, cl, 0, 1.6, 0, .4, .14, .4); for (const [x, z, c] of [[-.15, .05, '#ff7d7d'], [.17, .08, '#ffcf5c'], [0, -.15, '#8fd38a']]) { const m = M(c).clone(); m.transparent = true; tableTop.push(m); add(t, G.ball, m, x, 1.78, z, .18) }
  for (const x of [-1.8, 1.8]) for (const z of [-.9, .9]) add(t, G.cyl, '#c98a52', x, .68, z, .11, 1.36, .11);
  for (const [x, z] of [[-1.75, -.5], [3.75, -.5]]) { const s = grp(room, x, 0, z); solid(x, z, .8, .8, false); add(s, G.cyl, '#ff9db0', 0, .72, 0, .45, .18, .45); for (const a of [.8, 2.4, 3.9, 5.5]) add(s, G.cyl, '#c98a52', Math.cos(a) * .28, .33, Math.sin(a) * .28, .06, .66, .06) }
}
// 양탄자: 발소리를 줄여 준다
rug = { x: -2.6, z: 3.7, w: 2.7, d: 1.25 };
box(room, 5.4, .05, 2.5, '#7a6fd0', rug.x, .02, rug.z, .02, false); box(room, 4.9, .05, 2, '#9c92ea', rug.x, .03, rug.z, .02, false);
for (let i = -2; i <= 2; i++) add(room, G.cyl, '#ffd9e4', rug.x + i * .95, .05, rug.z, .28, .03, .28, false);
// 화분
{ const p = grp(room, 8.2, 0, 5.4); solid(8.2, 5.4, .9, .9); add(p, new THREE.CylinderGeometry(.45, .32, .7, 20), '#e07a54', 0, .35, 0); for (let i = 0; i < 8; i++) { const a = i * .785; const l = add(p, G.ball, i % 2 ? '#4fb87c' : '#63c98b', Math.cos(a) * .4, 1.1 + (i % 3) * .28, Math.sin(a) * .4, .17, .55, .3); l.rotation.set(Math.sin(a) * .6, -a, -Math.cos(a) * .6) } }
// 우리집 방석
home = { x: -6.9, z: 4.4, r: 1.55, s: 1 };
const homeG = grp(scene, home.x, 0, home.z);
{ const h = homeG; add(h, G.cyl, '#ffd27a', 0, .06, 0, 1.55, .12, 1.55, false); const t = add(h, G.tor, '#ff9d6b', 0, .16, 0, 1.45, 1.45, .8); t.rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i++) add(h, G.cyl, '#fff0c4', Math.cos(i) * .8, .1, Math.sin(i * 1.05) * .8, .13, .06, .13, false) }
const homeRing = add(scene, new THREE.RingGeometry(1.75, 1.9, 48), new THREE.MeshBasicMaterial({ color: C('#7dffcf'), transparent: true, opacity: 0, depthWrite: false }), home.x, .03, home.z, 1, 1, 1, false); homeRing.rotation.x = -Math.PI / 2;

/* 삐걱 마루 */
const mkSqueaks = l => l.map(([x, z, r]) => {
  const g = grp(room, x, 0, z); g.rotation.y = r; const b = box(g, 2, .1, .62, '#e0ab7a', 0, .03, 0, .04, false);
  for (const a of [-.85, .85]) add(g, G.small, '#7a4a62', a, .09, 0, .06, .02, .06, false);
  for (const a of [-.35, .3]) { const c = box(g, .55, .02, .04, '#8a5a48', a, .085, a * .3, .01, false); c.rotation.y = a } return { x, z, g, b, in: false, r: 1 };
});
squeaks = mkSqueaks([[3.4, -3.1, 0], [-1.6, -2.9, .1], [5.9, -1.7, 1.57], [-4.1, .5, 1.5], [1.4, 2.3, 0], [-.4, 5.3, 0]]);

/* 숨는 곳 */
function peek(p, x, y, z, s = 1) { const g = grp(p, x, y, z); g.scale.setScalar(s); g.visible = false;
  for (const a of [-1, 1]) { add(g, G.small, M('#ffffff', .8), a * .15, 0, 0, .12, .14, .06, false); add(g, G.small, '#241a38', a * .15, 0, .05, .06, .09, .04, false); const e = add(g, G.cone, '#ff9a3d', a * .22, .28, -.05, .13, .22, .07, false); e.rotation.z = -a * .25 } return g }
{
  const b = grp(room, 4.9, 0, 4.9); b.rotation.y = -.2; const c = '#d9a066'; // 상자
  box(b, 1.7, .9, .1, c, 0, .45, .6, .03); box(b, 1.7, .9, .1, c, 0, .45, -.6, .03); box(b, .1, .9, 1.2, c, .82, .45, 0, .03); box(b, .1, .9, 1.2, c, -.82, .45, 0, .03); box(b, 1.6, .08, 1.15, '#a87545', 0, .08, 0, .03);
  const f1 = box(b, 1.7, .07, .5, '#e6b27c', 0, .82, .84, .03); f1.rotation.x = .7; const f2 = box(b, .5, .07, 1.2, '#e6b27c', 1.03, .82, 0, .03); f2.rotation.z = -.7;
  add(b, G.small, '#ff7d7d', -.4, .45, .66, .16, .12, .02, false); for (const a of [-.14, 0, .14]) add(b, G.small, '#ff7d7d', -.4 + a, .62, .66, .06, .07, .02, false);
  hides.push({ x: 4.9, z: 4.9, r: 1.45, ex: [0, -1.35], g: b, peek: peek(b, 0, .98, .2, 1.2) });
  const k = grp(room, 8.55, 0, 1.6); box(k, .3, .1, 2.6, '#7a4a62', .25, 2.6, 0, .04); // 커튼
  for (let i = 0; i < 6; i++) add(k, G.cyl, i % 2 ? '#ff8fa8' : '#ffa5b8', .1, 1.3, -1 + i * .4, .26, 2.55, .26);
  const pk = peek(k, -.22, .7, 0, 1.2); pk.rotation.y = -Math.PI / 4; hides.push({ x: 8.3, z: 1.6, r: 1.35, ex: [-1, 0], open: true, g: k, peek: pk });
  const l = grp(room, -3.9, 0, -5.5); add(l, new THREE.CylinderGeometry(.8, .62, .95, 22), '#b8a2ff', 0, .48, 0); const t = add(l, G.tor, '#d6c8ff', 0, .95, 0, .8, .8, .6); t.rotation.x = Math.PI / 2; // 빨래
  for (const [x, z, c] of [[-.3, .1, '#fff4dc'], [.3, -.15, '#ff9db0'], [.05, .3, '#9fe0d0'], [0, -.3, '#ffd37a']]) add(l, G.ball, c, x, .98, z, .4, .24, .36);
  hides.push({ x: -3.9, z: -5.5, r: 1.55, ex: [0, 1.35], g: l, peek: peek(l, 0, 1.3, .35, 1.2) });
}
const mkRings = () => hides.map(h => { const m = add(room, new THREE.RingGeometry(.86, 1, 40), new THREE.MeshBasicMaterial({ color: C('#9fe8ff'), transparent: true, opacity: 0, depthWrite: false }), h.x, .035, h.z, 1.25, 1.25, 1, false); m.rotation.x = -Math.PI / 2; return m });
hideRings = mkRings();

/* 소리 나는 물건 */
function mkProps(cups, bells, ducks = []) {
  const props = [];
  for (const [x, z] of cups) {
    const g = grp(room, x, 0, z), m = grp(g); const glass = new THREE.MeshToonMaterial({ color: C('#e6f4ff'), gradientMap: grad });
    add(m, G.cyl, glass, 0, .3, 0, .19, .56, .19); add(m, G.cyl, glass, 0, .68, 0, .1, .24, .1); add(m, G.cyl, '#6fa8ff', 0, .82, 0, .12, .08, .12); box(m, .3, .2, .02, '#6fa8ff', 0, .32, .19, .01, false);
    props.push({ kind: 'cup', x, z, x0: x, z0: z, g, m, down: 0, vx: 0, vz: 0, dir: 0 });
  }
  for (const [x, z] of bells) {
    const g = grp(room, x, .22, z), m = grp(g); add(m, G.ball, '#ffcf5c', 0, 0, 0, .22); const r = add(m, G.tor, '#e08a2e', 0, 0, 0, .21, .21, .15); r.rotation.x = Math.PI / 2; add(m, G.small, '#7a4a62', 0, -.12, .17, .06);
    props.push({ kind: 'bell', x, z, x0: x, z0: z, g, m, vx: 0, vz: 0, cool: 0 });
  }
  for (const [x, z] of ducks) { // 삑삑 오리
    const g = grp(room, x, .2, z), m = grp(g); add(m, G.ball, '#ffe04d', 0, 0, 0, .24, .19, .29); add(m, G.ball, '#ffe04d', 0, .27, .13, .17); add(m, G.cone, '#ff8a3d', 0, .25, .33, .08, .14, .05, false).rotation.x = Math.PI / 2; add(m, G.cone, '#ffe04d', 0, .1, -.3, .1, .2, .08).rotation.x = -.8;
    for (const s of [-1, 1]) add(m, G.small, '#241a38', s * .08, .31, .27, .027, .035, .02, false);
    props.push({ kind: 'bell', duck: 1, x, z, x0: x, z0: z, g, m, vx: 0, vz: 0, cool: 0 });
  }
  return props;
}
props = mkProps([[5.1, -3.3], [-.6, 1.6], [6.6, 3], [2.1, -2.9], [-3.2, -1.2]], [[2.9, 3.4], [-4.6, 2]]);

/* ───────── 간식 ───────── */
const KIND = { anchovy: { n: '멸치', v: 1, t: 9 }, cheese: { n: '치즈', v: 2, t: 13 }, cookie: { n: '생강 쿠키', v: 2, t: 11 }, fish: { n: '생선', v: 3, t: 12 }, gold: { n: '황금 참치', v: 9, t: 1e9 } };
const cheeseGeo = (() => { const s = new THREE.Shape(); s.moveTo(-.3, -.22); s.lineTo(.34, 0); s.lineTo(-.3, .22); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: .24, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }); g.rotateX(-Math.PI / 2); return g })();
function snackMesh(k) {
  const g = new THREE.Group();
  if (k === 'cheese') { add(g, cheeseGeo, M('#ffd24d', .15), 0, .02, 0); for (const [x, y, z] of [[-.1, .3, .02], [.08, .29, -.03], [-.33, .15, .05]]) add(g, G.small, '#e8a92e', x, y, z, .06, .04, .06, false) }
  else if (k === 'cookie') { const b = grp(g, 0, .1, 0), c = M('#d98a4a', .12), w = M('#ffffff', .3); b.rotation.x = -.35; add(b, G.cyl, c, 0, 0, -.22, .17, .09, .17); add(b, G.ball, c, 0, 0, .06, .16, .05, .19); for (const q of [-1, 1]) { add(b, G.ball, c, q * .2, 0, -.02, .13, .045, .075); add(b, G.ball, c, q * .11, 0, .25, .085, .045, .14); add(b, G.small, w, q * .06, .05, -.24, .025, .02, .03, false); add(b, G.small, w, q * .27, .04, -.02, .015, .02, .06, false) } add(b, G.small, '#ff6f91', 0, .05, .02, .035, .03, .035, false); add(b, G.small, '#58c9a5', 0, .05, .12, .035, .03, .035, false) }
  else {
    const c = { anchovy: '#b9d3ff', fish: '#7fc4ff', gold: '#ffd23d' }[k], s = { anchovy: .6, fish: 1, gold: 1.35 }[k], gl = k === 'gold' ? .5 : .12; g.userData.s = s;
    const b = grp(g, 0, .14 * s, 0); b.scale.setScalar(s);
    add(b, G.ball, M(c, gl), 0, 0, 0, .36, .14, .19); const t = add(b, G.cone, M(c, gl), -.42, 0, 0, .19, .24, .07); t.rotation.z = -Math.PI / 2; t.rotation.x = Math.PI / 2;
    add(b, G.small, '#ffffff', .22, .1, .08, .05, .04, .05, false); add(b, G.small, '#241a38', .235, .13, .08, .025, .025, .025, false);
    add(b, G.ball, M('#fff4dc', .1), .02, .02, .05, .2, .125, .15, false);
  } return g;
}
const mkSpots = l => l.map(([k, x, z]) => {
  const g = grp(room, x, Math.abs(x - rug.x) < rug.w && Math.abs(z - rug.z) < rug.d ? .06 : 0, z); if (k !== 'gold') add(g, G.cyl, '#fff4dc', 0, .03, 0, k === 'anchovy' ? .34 : .42, .06, k === 'anchovy' ? .34 : .42, false);
  const m = snackMesh(k); m.position.y = .08; g.add(m); return { k, x, z, g, m, on: true, t: 0, pop: 1 };
});
spots = mkSpots([['fish', 5.9, -3.75], ['fish', 6.9, -3.55], ['fish', 7.9, -3.75], ['cheese', 1, -.5], ['cheese', 3.1, -4.35], ['cheese', 7.2, 4], ['anchovy', -.6, 3.4], ['anchovy', -1.2, -4.25], ['anchovy', 3.3, 1.7], ['anchovy', -3.6, -3.5], ['gold', 4.9, -4.3]]);
const ROOMS = []; const pack = o => ROOMS.push({ g: room, solids, owns, hides, squeaks, props, spots, hideRings, rug, home, ...o });
pack({ name: '부엌', SEAT: { x: -6.65, z: -4.1, a: .25 }, STAND: { x: -6, z: -2.6 }, glow: [7.1, 1.7, -3.7], gold: '싱크대 앞에', hungry: 1, hint: '냉장고 앞 생선이 가장 배불러요' });

/* ───────── 거실 ───────── */
room = L; solids = []; owns = []; hides = [];
shell({ back: '#b784c4', side: '#a877b8', trim: '#ffe9d6', dot: '#cfa3d8', win: 0 });
rug = { x: 0, z: -.1, w: 3.4, d: 2.1 };
box(room, 6.8, .05, 4.2, '#3f9c94', rug.x, .02, rug.z, .02, false); box(room, 6.2, .05, 3.6, '#7fd0c0', rug.x, .03, rug.z, .02, false); box(room, 5.6, .05, 3, '#5bb5a8', rug.x, .04, rug.z, .02, false);
{ // 소파
  const s = grp(room, 0, 0, -5.2); solid(0, -5.2, 5.2, 2);
  box(s, 5, .8, 1.9, '#4f8fd0', 0, .5, 0, .25); box(s, 5, 1.8, .6, '#437fbe', 0, 1.15, -.75, .28); for (const x of [-2.4, 2.4]) box(s, .55, 1.2, 1.9, '#5f9fe0', x, .7, .05, .24);
  const a = box(s, .9, .85, .35, '#ffcf5c', -1.55, 1.25, -.2, .16); a.rotation.set(-.25, .1, .15); const b = box(s, .85, .8, .35, '#ff8fa8', 1.6, 1.22, -.2, .16); b.rotation.set(-.25, -.1, -.2);
}
{ // 낮은 탁자
  const t = grp(room, 0, 0, -.3); solid(0, -.3, 2.7, 1.3, false); box(t, 2.7, .16, 1.3, '#f2b872', 0, .62, 0, .08); for (const x of [-1.1, 1.1]) for (const z of [-.45, .45]) add(t, G.cyl, '#c98a52', x, .28, z, .08, .56, .08);
  add(t, G.cyl, '#ff7d7d', -.7, .84, .1, .15, .28, .15); add(t, G.cyl, '#7a4a3a', -.7, .985, .1, .125, .01, .125, false); const h = add(t, G.tor, '#ff7d7d', -.53, .84, .1, .09, .09, .09); box(t, .75, .09, .5, '#8b7be8', .35, .75, -.1, .03).rotation.y = .3; box(t, .6, .08, .45, '#ffcf5c', .37, .84, -.08, .03).rotation.y = -.1; box(t, .16, .07, .5, '#3a2a4f', .95, .74, .2, .03).rotation.y = -.4;
}
{ // 텔레비전(뒷모습)과 바닥 불빛
  const t = grp(room, 0, 0, 5.8); solid(0, 5.8, 3, .8, false); box(t, 3, .5, .8, '#c98a52', 0, .27, 0, .1); box(t, 2.5, 1.25, .16, '#3a2f5c', 0, 1.25, 0, .1); box(t, 1.1, .5, .12, '#4d4076', 0, 1.2, .12, .08, false); box(t, 2.3, 1.05, .04, M('#9fd8ff', .9), 0, 1.25, -.1, .04, false);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1.2, .075, 5.3, 1.2, .075, 5.3, 3, .075, 2, -1.2, .075, 5.3, 3, .075, 2, -3, .075, 2], 3));
  L.userData.tv = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ transparent: true, opacity: .25, depthWrite: false, side: THREE.DoubleSide })); room.add(L.userData.tv);
}
const bulbs = [], BC = ['#ff6f7d', '#ffd23d', '#7dffcf', '#8fc4ff', '#ff9ae0'];
const bulb = (p, x, y, z, r, i) => { const b = add(p, G.small, M(BC[i % 5], .85), x, y, z, r, r, r, false); b.userData.r = r; bulbs.push(b) };
{ // 트리와 선물
  const t = grp(room, -7.5, 0, -5); solid(-7.83, -5.33, 2.36, 2.36); add(t, new THREE.CylinderGeometry(.5, .38, .6, 20), '#d9606f', 0, .3, 0); add(t, G.cyl, '#8a5a48', 0, .7, 0, .16, .5, .16);
  [[1.35, 1.5, 1.35], [1.1, 1.35, 2.15], [.8, 1.15, 2.9]].forEach(([r, h, y], k) => { add(t, G.cone, k % 2 ? '#43b07c' : '#369c6c', 0, y, 0, r, h, r); for (let i = 0; i < 7 - k; i++) { const a = i / (7 - k) * 6.283 + k * .5; bulb(t, Math.cos(a) * r * .8, y - h * .3, Math.sin(a) * r * .8, .1, i + k) } });
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .15 : .33; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) } star.closePath(); add(t, new THREE.ExtrudeGeometry(star, { depth: .1, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }), M('#ffe04d', .7), 0, 3.6, -.05);
  const gift = (x, z, w, h, c, r) => { const g = grp(room, x, 0, z); box(g, w, h, w, c, 0, h / 2, 0, .06); box(g, w + .03, h + .02, .14, r, 0, h / 2, 0, .02, false); box(g, .14, h + .02, w + .03, r, 0, h / 2, 0, .02, false); for (const s of [-1, 1]) { const b = add(g, G.tor, r, s * .13, h + .1, 0, .12, .09, .12); b.rotation.z = s * .5 } };
  gift(-8.45, -3.5, .75, .6, '#ff8fa8', '#fff4dc'); solid(-8.55, -3.35, .95, 1.75, false); gift(-8.5, -2.75, .5, .4, '#8fc4ff', '#ffd23d');
}
for (let i = 0; i < 26; i++) { const x = -8.6 + i * .7; if (Math.abs(x) > 1.5) bulb(room, x, 3.12 - Math.abs(Math.sin(i * .628)) * .32, -D + .1, .075, i) } // 벽 전구
{ // 책장
  const b = grp(room, 5.7, 0, -5.85); solid(5.7, -5.85, 4.2, 1.2); box(b, 4.2, 2.5, .1, '#a8704a', 0, 1.25, -.5, .04); for (const x of [-2.05, 0, 2.05]) box(b, .12, 2.5, 1.05, '#c98a52', x, 1.25, 0, .04); for (const y of [.1, .9, 1.7, 2.48]) box(b, 4.25, .12, 1.1, '#d99a60', 0, y, 0, .04);
  const cs = ['#ff7d7d', '#ffcf5c', '#6fa8ff', '#7fd6a6', '#b8a2ff', '#fff4dc', '#ff9a6b']; for (let r = 0; r < 3; r++) for (const s of [-1, 1]) { let x = s < 0 ? -1.9 : .15, n = 0; while (x < (s < 0 ? -.35 : 1.7)) { const w = .14 + ((n * 7 + r * 3) % 4) * .03, h = .45 + ((n * 5 + r) % 4) * .05; box(b, w, h, .6, cs[(n * 3 + r * 2 + (s > 0 ? 1 : 0)) % 7], x + w / 2, .17 + r * .8 + h / 2, .1, .03, false); x += w + .02; n++ } }
  add(b, G.cyl, '#ff9db0', -1.2, 2.7, 0, .22, .34, .22); for (let i = 0; i < 6; i++) add(b, G.small, '#4fb87c', -1.2 + Math.cos(i) * .18, 2.98 + (i % 2) * .1, Math.sin(i) * .16, .15, .2, .15); add(b, G.ball, '#8fc4ff', 1.1, 2.84, 0, .28); add(b, G.cyl, '#c98a52', 1.1, 2.57, 0, .2, .06, .2);
}
{ // 숨는 곳: 선물 상자, 캣타워, 텐트
  const g = grp(room, -4.1, 0, -5.4); for (const [x, z, w, d] of [[0, .6, 1.5, .1], [0, -.6, 1.5, .1], [.7, 0, .1, 1.2], [-.7, 0, .1, 1.2]]) box(g, w, 1, d, '#e5555f', x, .5, z, .03); box(g, .24, 1.02, .04, '#ffe9a8', 0, .5, .66, .01, false); const lid = box(g, 1.65, .16, 1.4, '#ff7d86', -.95, .55, .35, .05); lid.rotation.z = 1.25; box(g, 1.35, .08, 1.1, '#a83a52', 0, .1, 0, .03);
  hides.push({ x: -4.1, z: -5.4, r: 1.5, ex: [0, 1.35], g, peek: peek(g, 0, 1.08, .2, 1.2) });
  const t = grp(room, -8.1, 0, 2.3); box(t, 1.5, .16, 1.5, '#e9d3b4', 0, .08, 0, .06); box(t, 1.15, 1, 1.15, '#d9b88c', 0, .66, 0, .2); add(t, G.cyl, '#4a3a5e', .56, .62, 0, .34, .08, .34, false).rotation.z = Math.PI / 2; add(t, G.cyl, '#c9a06b', -.2, 1.75, -.2, .15, 1.2, .15); add(t, G.cyl, '#e9d3b4', -.2, 2.35, -.2, .62, .16, .62); add(t, G.cyl, '#ff9db0', -.2, 2.45, -.2, .5, .08, .5); add(t, G.cyl, '#fff4dc', .3, 2.05, -.2, .012, .55, .012, false); add(t, G.small, '#ff6f91', .3, 1.75, -.2, .11);
  const pt = peek(t, .64, .62, 0, .95); pt.rotation.y = Math.PI / 2; hides.push({ x: -8.1, z: 2.3, r: 1.5, ex: [1.35, 0], g: t, peek: pt });
  const e = grp(room, 7.7, 0, -2.6); e.rotation.y = -.7; const cone = add(e, new THREE.ConeGeometry(1.15, 2.2, 6), '#ffe0b0', 0, 1.1, 0); const c2 = add(e, new THREE.ConeGeometry(.5, .95, 6), '#ff8f6b', 0, 1.75, 0); const door = new THREE.Shape(); door.moveTo(-.45, 0); door.lineTo(0, 1.15); door.lineTo(.45, 0); door.closePath(); const dm = add(e, new THREE.ShapeGeometry(door), new THREE.MeshBasicMaterial({ color: C('#5a3a66'), side: THREE.DoubleSide }), 0, .02, 1.02, 1, 1, 1, false); dm.rotation.x = -.45; for (const a of [-.25, .2]) add(e, G.cyl, '#c98a52', a * .3, 2.3, a * .2, .035, .45, .035).rotation.z = a;
  hides.push({ x: 7.7, z: -2.6, r: 1.6, ex: [-1.3, .6], g: e, peek: peek(e, 0, .42, 1.02, 1.1) });
}
hideRings = mkRings();
{ const p = grp(room, 3.6, 0, 5.7); solid(3.6, 5.7, .8, .8, false); add(p, new THREE.CylinderGeometry(.4, .3, .55, 20), '#8b7be8', 0, .28, 0); for (let i = 0; i < 7; i++) { const a = i * .9; const l = add(p, G.ball, i % 2 ? '#4fb87c' : '#63c98b', Math.cos(a) * .28, .8 + (i % 3) * .16, Math.sin(a) * .28, .14, .4, .22); l.rotation.set(Math.sin(a) * .6, -a, -Math.cos(a) * .6) } }
squeaks = mkSqueaks([[-4.9, -1.9, .1], [4.7, .6, 1.5], [-3.2, 3.2, 0], [3, -3.1, 0], [-5.9, 4.9, .2]]);
props = mkProps([[-5, -3.6], [4.3, 3.1], [-2.6, 2.5]], [[-5.7, 1.5]], [[2.3, 2.8], [5.6, -3.4], [-1.9, 4.6]]);
spots = mkSpots([['fish', -6, -3.6], ['fish', -7, -3.1], ['fish', -6.2, -2.5], ['cookie', -1.9, -1.6], ['cookie', 2, -1.5], ['cookie', 0, .95], ['cheese', 5.7, -4.6], ['anchovy', -3.9, 1.4], ['anchovy', 2.8, 4.3], ['anchovy', -6.6, .1], ['anchovy', 4.2, -1.3], ['gold', -7.1, 4.7]]);
home = { x: 6.9, z: 4.4, r: 1.55, s: -1 };
const vac = (() => { // 로봇청소기
  const g = grp(room), d = { x: 8.3, z: .9, a: -Math.PI / 2 }; box(room, .3, .7, .9, '#fff4dc', 8.88, .36, .9, .1);
  add(g, G.cyl, '#fff4dc', 0, .17, 0, .56, .2, .56); add(g, G.cyl, '#8b7be8', 0, .1, 0, .6, .1, .6); add(g, G.cyl, '#d9d3ff', 0, .28, 0, .4, .03, .4, false); const led = add(g, G.cyl, M('#7dffcf', .9), 0, .3, -.2, .07, .03, .07, false); box(g, .62, .15, .06, '#3a2f5c', 0, .19, .54, .05, false);
  const eyes = [-1, 1].map(s => add(g, G.small, M('#7dffcf', 1), s * .15, .2, .575, .05, .08, .02, false)); const brush = grp(g, .42, .04, .4); for (let i = 0; i < 3; i++) { const b = box(brush, .3, .02, .03, '#ffcf5c', 0, 0, 0, .01, false); b.rotation.y = i * 1.047 }
  const s = new THREE.Shape(); s.moveTo(-.3, .55); s.lineTo(-.75, 2.1); s.quadraticCurveTo(0, 2.45, .75, 2.1); s.lineTo(.3, .55); s.closePath(); const beam = add(g, new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: C('#ff7a8c'), transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide }), 0, .085, 0, 1, 1, 1, false); beam.rotation.x = Math.PI / 2;
  const ring = add(g, new THREE.RingGeometry(.72, .82, 40), new THREE.MeshBasicMaterial({ color: C('#9fe8ff'), transparent: true, opacity: 0, depthWrite: false }), 0, .09, 0, 1, 1, 1, false); ring.rotation.x = -Math.PI / 2;
  return { g, led, eyes, brush, beam, ring, dock: d, x: d.x, z: d.z, a: d.a, st: 'dock', t: 3, bat: 0, cool: 0, wait: 0, v: 0, way: null, path: null, pt: 0, ways: [[-4.6, -2.9], [-4.4, 2.6], [4.1, 1.6], [4.2, -2.6], [0, 3], [0, -2.9], [-6, 3.8], [6.2, -.6]] };
})();
pack({ name: '거실', SEAT: { x: 0, z: -4.95, a: 0 }, STAND: { x: 0, z: -3.5 }, glow: [-6, 2.2, -3.2], gold: '캣타워 아래에', hungry: 1.4, hint: '트리 옆 생선이 가장 배불러요', vac, tv: L.userData.tv, bulbs });
room = scene;


/* ───────── 고양이 ───────── */
function makeCat(o) {
  const g = new THREE.Group(), body = grp(g), f = { g, body, legs: [], tail: [] };
  add(body, G.ball, o.c, 0, .4, -.1, .3, .29, .42); add(body, G.ball, o.belly, 0, .34, .06, .235, .23, .3);
  if (o.stripe) for (const z of [-.32, -.14, .04]) add(body, G.ball, o.stripe, 0, .47, z, .26, .24, .045);
  const h = f.head = grp(body, 0, .7, .3);
  add(h, G.ball, o.c, 0, 0, 0, .4, .34, .345); add(h, G.ball, o.belly, 0, -.1, .2, .21, .15, .17);
  if (o.patch) add(h, G.ball, o.patch, .19, .1, .06, .24, .23, .27);
  if (o.stripe) for (const a of [-.13, 0, .13]) add(h, G.ball, o.stripe, a, .25, .12, .035, .1, .15);
  f.ears = [-1, 1].map(s => { const e = grp(h, s * .25, .27, -.02); e.rotation.z = -s * .35; add(e, G.cone, s > 0 && o.patch ? o.patch : o.c, 0, .08, 0, .15, .28, .1); add(e, G.cone, '#ff9db0', 0, .07, .05, .09, .18, .06, false); return e });
  f.eyes = [-1, 1].map(s => { const e = grp(h, s * .165, .02, .3); add(e, G.small, '#241a38', 0, 0, 0, .075, .095, .045, false); add(e, G.small, M('#ffffff', 1), .025, .04, .04, .028, .032, .015, false); add(e, G.small, M('#ffffff', 1), -.022, -.035, .04, .014, .014, .01, false); return e });
  add(h, G.small, '#ff7d95', 0, -.055, .365, .04, .028, .025, false);
  for (const s of [-1, 1]) { add(h, G.small, M('#ff9db0', .15), s * .27, -.1, .24, .065, .04, .03, false); for (const a of [-.03, .04]) { const w = add(h, G.cyl, '#fff4dc', s * .36, -.08 + a, .2, .008, .26, .008, false); w.rotation.z = Math.PI / 2 + s * a * 5 } }
  f.mouth = add(h, G.small, '#b8405f', 0, -.14, .345, .05, .02, .03, false);
  for (const [x, z] of [[-.16, .15], [.16, .15], [-.16, -.32], [.16, -.32]]) { const l = grp(body, x, .26, z); add(l, G.cyl, o.c, 0, -.1, 0, .08, .22, .08); add(l, G.small, o.sock || o.belly, 0, -.2, .025, .1, .065, .12); f.legs.push(l) }
  let p = grp(body, 0, .5, -.48); for (let i = 0; i < 6; i++) { add(p, G.small, i > 3 ? (o.tip || o.belly) : o.c, 0, 0, 0, .085 - i * .004); f.tail.push(p); p = grp(p, 0, .1, -.055) }
  if (o.scarf) { // 도둑 보자기
    const t = add(body, G.tor, o.scarf, 0, .53, .2, .25, .25, .3); t.rotation.x = Math.PI / 2 - .35;
    add(body, G.small, o.scarf, 0, .42, .44, .08); for (const s of [-1, 1]) { const k = add(body, G.cone, o.scarf, s * .1, .34, .45, .075, .2, .05); k.rotation.z = s * .5 }
  }
  return f;
}
function animCat(f, t, sp, run) {
  const a = t * (run ? 19 : 11), k = Math.min(1, sp);
  f.legs.forEach((l, i) => l.rotation.x = Math.sin(a + (i === 0 || i === 3 ? 0 : Math.PI)) * .75 * k);
  f.body.position.y = Math.abs(Math.sin(a)) * (run ? .11 : .025) * k; f.body.rotation.x = run ? Math.sin(a * 2) * .06 * k : k * .05;
  f.head.rotation.z = Math.sin(t * 1.7) * .05; f.head.position.y = .7 - (k && !run ? .08 : 0) + Math.sin(t * 2.4) * .012;
  f.tail.forEach((s, i) => { s.rotation.z = Math.sin(t * (run ? 9 : 2.6) - i * .6) * .2; if (i) s.rotation.x = run ? -.18 : .12 + Math.sin(t * 1.3) * .05 });
  const b = (t * .31 + f.body.id * .13) % 1 < .035 ? .1 : 1; f.eyes.forEach(e => e.scale.y = b);
}
const catF = makeCat({ c: '#ff9a3d', belly: '#fff0d6', stripe: '#e8761f', scarf: '#2fae7a' }); scene.add(catF.g); catF.g.scale.setScalar(1.08);
const stack = grp(catF.body, 0, .72, -.22);
const kits = [{ c: '#f7f2ff', belly: '#ffffff', patch: '#ffb06b' }, { c: '#8f96bd', belly: '#eef0ff', stripe: '#6b7199' }, { c: '#5a4668', belly: '#fff0d6', sock: '#ffffff', tip: '#ffffff' }].map((o, i) => {
  const f = makeCat(o), a = [-2.45, -1.55, -.6][i]; f.g.position.set(home.x + Math.cos(a) * .95, .12, home.z + Math.sin(a) * .8); f.g.rotation.y = .5; f.g.scale.setScalar(.5); scene.add(f.g); return f;
});

/* ───────── 주인 ───────── */
const own = (() => {
  const g = new THREE.Group(), f = { g }; scene.add(g); const b = f.b = grp(g);
  const pj = '#6fa8ff', pj2 = '#a9ccff', sk = M('#ffd2b0', .22);
  f.legs = [-1, 1].map(s => { const l = grp(b, s * .27, .75, 0); add(l, G.cyl, pj, 0, -.3, 0, .21, .62, .21); add(l, G.ball, '#ff9db0', 0, -.64, .1, .22, .13, .34); return l });
  add(b, G.ball, pj, 0, 1.2, 0, .62, .66, .52); for (const y of [.95, 1.2, 1.45]) { add(b, G.small, '#fff4dc', 0, y, .53 - Math.abs(y - 1.2) * .22, .05, .05, .03, false) }
  for (const [x, y, z] of [[-.35, 1.3, .4], [.36, 1.02, .4], [.38, 1.48, .27], [-.4, .98, .32], [-.5, 1.4, -.2], [.5, 1.2, -.2]]) add(b, G.small, pj2, x, y, z, .09, .09, .07, false);
  f.arms = [-1, 1].map(s => { const a = grp(b, s * .55, 1.5, 0); add(a, G.ball, pj, s * .05, -.25, 0, .18, .38, .18); add(a, G.small, sk, s * .06, -.6, .02, .15); return a });
  const h = f.h = grp(b, 0, 2.1, .05);
  add(h, G.ball, sk, 0, 0, 0, .58, .52, .52); for (const s of [-1, 1]) { add(h, G.small, sk, s * .57, -.04, 0, .12, .15, .09); add(h, G.small, M('#ff9d8f', .1), s * .33, -.15, .4, .11, .07, .05, false) }
  add(h, G.small, '#ffb890', 0, -.06, .53, .09, .08, .08);
  for (const a of [-.42, -.2, .05, .28, .45]) add(h, G.small, '#7a4a3a', a, .27, .34 - Math.abs(a) * .3, .15, .1, .12);
  f.open = grp(h); f.shut = grp(h);
  for (const s of [-1, 1]) { add(f.open, G.small, '#ffffff', s * .2, .03, .46, .11, .12, .06, false); add(f.open, G.small, '#241a38', s * .2, .03, .515, .05, .06, .03, false); const br = box(f.open, .24, .055, .05, '#7a4a3a', s * .21, .2, .5, .02, false); br.rotation.z = s * .35; const e = add(f.shut, G.tor, '#7a4a3a', s * .2, .02, .47, .08, .035, .08, false) }
  f.mouth = add(h, G.small, '#a83a52', 0, -.24, .46, .1, .06, .05, false);
  const cap = grp(h, 0, .28, -.05); add(cap, G.tor, '#fff4dc', 0, .04, 0, .47, .47, .5).rotation.x = Math.PI / 2; add(cap, G.cone, '#8b7be8', 0, .34, 0, .46, .66, .46); const t = grp(cap, 0, .62, 0); t.rotation.z = -1.9; add(t, G.cone, '#8b7be8', 0, .2, 0, .17, .5, .17); add(t, G.small, '#fff4dc', 0, .47, 0, .13);
  const br = f.broom = grp(f.arms[1], .08, -.6, .1); add(br, G.cyl, '#c98a52', 0, .1, .5, .04, 1.7, .04).rotation.x = Math.PI / 2; add(br, G.cone, '#ffcf5c', 0, .1, 1.45, .26, .5, .14).rotation.x = -Math.PI / 2; br.visible = false;
  return f;
})();

/* 주인 길찾기 */
const inflate = .42; let OB = []; const all = () => [...solids, ...owns, ...hides.filter(h => !h.open).map(h => ({ x: h.x, z: h.z, w: .75, d: .6 }))];
const blocked = (x, z) => x < -W + .4 || x > W - .4 || z < -D + .4 || z > D - .4 || OB.some(o => Math.abs(x - o.x) < o.w + inflate && Math.abs(z - o.z) < o.d + inflate);
const GW = 36, GH = 26, cx = i => -W + .25 + i * .5, cz = j => -D + .25 + j * .5;
const grid = new Uint8Array(GW * GH);
function load(i) {
  const R = ROOMS[i]; S.room = i; ({ solids, owns, hides, squeaks, props, spots, hideRings, rug, home, SEAT, STAND } = R); goldSpot = spots[spots.length - 1]; V = R.vac || null;
  ROOMS.forEach(q => q.g.visible = q === R); OB = all(); homeG.position.set(home.x, 0, home.z); homeRing.position.set(home.x, .03, home.z); homeL.position.set(home.x, 2, home.z - .6); fridgeL.position.set(...R.glow);
  kits.forEach((f, i) => { const a = [-2.45, -1.55, -.6][i]; f.g.position.set(home.x + Math.cos(a) * .95, .12, home.z + Math.sin(a) * .8) });
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) grid[j * GW + i] = blocked(cx(i), cz(j)) ? 1 : 0;
  toSeat(); toHome(); look.d = undefined; look.x = home.x; look.z = home.z;
}
const toSeat = () => Object.assign(O, { x: SEAT.x, z: SEAT.z, a: SEAT.a, st: 'sleep', t: 0, warned: false, stun: 0, v: 0 }), toHome = () => Object.assign(cat, { x: home.x + home.s * .9, z: home.z + .3, a: home.s * 1.2, v: 0, vx: 0, vz: 0, ride: false, gx: undefined });
function cell(x, z) { let i = clamp(Math.round((x + W - .25) * 2), 0, GW - 1), j = clamp(Math.round((z + D - .25) * 2), 0, GH - 1); if (!grid[j * GW + i]) return j * GW + i; let b = 0, bd = 1e9; for (let n = 0; n < grid.length; n++) if (!grid[n]) { const d = hyp(cx(n % GW) - x, cz(n / GW | 0) - z); if (d < bd) { bd = d; b = n } } return b }
const clearWalk = (a, b, c, d) => { const n = Math.ceil(hyp(c - a, d - b) / .2); for (let i = 1; i < n; i++) if (blocked(lerp(a, c, i / n), lerp(b, d, i / n))) return false; return true };
function route(x, z, tx, tz) {
  const s = cell(x, z), e = cell(tx, tz), from = new Int16Array(grid.length).fill(-1), Q = [e]; from[e] = e;
  for (let q = 0; q < Q.length && from[s] < 0; q++) { const n = Q[q], i = n % GW, j = n / GW | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const I = i + a, J = j + b, m = J * GW + I; if (I < 0 || J < 0 || I >= GW || J >= GH || grid[m] || from[m] >= 0 || (a && b && (grid[j * GW + I] || grid[J * GW + i]))) continue; from[m] = n; Q.push(m) } }
  if (from[s] < 0) return { x: tx, z: tz };
  let n = s, best = s; for (let k = 0; k < 60 && n !== e; k++) { n = from[n]; if (clearWalk(x, z, cx(n % GW), cz(n / GW | 0))) best = n; else break }
  if (best === e && !blocked(tx, tz)) return { x: tx, z: tz };
  return best === s && s !== e ? { x: cx(from[s] % GW), z: cz(from[s] / GW | 0) } : { x: cx(best % GW), z: cz(best / GW | 0) };
}
const sees = (a, b, c, d) => { const n = Math.ceil(hyp(c - a, d - b) / .25); for (let i = 1; i < n; i++) { const x = lerp(a, c, i / n), z = lerp(b, d, i / n); if (solids.some(o => o.tall && Math.abs(x - o.x) < o.w && Math.abs(z - o.z) < o.d)) return false } return true };

/* ───────── 소리 ───────── */
const snd = (() => {
  let ac, out, mus, sfx, on = store.get('snack-sound', true), next = 0, step = 0;
  const mel = [0, 0, 3, 0, 7, 0, 6, 5, 3, 0, 0, 3, 5, 0, 3, 0, -2, 0, 2, 0, 5, 0, 3, 2, 0, 0, -5, 0, 0, 0, 0, 0], bass = [0, 7, 0, 7, -2, 5, -5, 0];
  const f = n => 440 * 2 ** ((n - 9) / 12);
  function tone(fr, t, d, v, type = 'sine', to, dst) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(fr, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(dst || sfx); o.start(t); o.stop(t + d + .02) }
  let nb; function hiss(t, d, v, fr, q = 1) { if (!nb) { nb = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1 } const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; b.type = 'bandpass'; b.frequency.value = fr; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b).connect(g).connect(sfx); s.start(t, Math.random() * .2, d) }
  const fx = {
    step: t => hiss(t, .05, .05, 500), run: t => hiss(t, .07, .16, 700), squeak: t => { tone(500, t, .16, .12, 'triangle', 900); tone(880, t + .13, .2, .1, 'triangle', 420) },
    cup: t => { hiss(t, .25, .35, 3800, 2); for (const [d, p] of [[0, 2100], [.09, 2700], [.17, 1900], [.27, 2500]]) tone(p, t + d, .3, .11) }, bell: t => { for (const d of [0, .1, .22]) { tone(2400, t + d, .25, .08); tone(3150, t + d, .2, .05) } },
    grab: t => { tone(420, t, .1, .2, 'triangle', 720); tone(860, t + .07, .12, .14, 'triangle') }, eat: t => { hiss(t, .06, .3, 1300, 3); hiss(t + .09, .06, .25, 1000, 3); tone(620, t, .12, .12, 'triangle', 900) },
    grow: t => [0, 4, 7, 12].forEach((n, i) => tone(f(n + 12), t + i * .09, .35, .16, 'triangle')), wake: t => { tone(180, t, .5, .3, 'sawtooth', 420); tone(f(6), t + .1, .6, .14, 'square', f(7)) }, stir: t => tone(130, t, .5, .22, 'sawtooth', 80),
    caught: t => [7, 4, 1, -3].forEach((n, i) => tone(f(n), t + i * .14, .25, .2, 'triangle')), hide: t => { hiss(t, .18, .2, 900); tone(300, t, .15, .1, 'sine', 200) }, meow: t => { tone(520, t, .16, .1, 'triangle', 850); tone(850, t + .15, .26, .1, 'triangle', 480) },
    bump: t => { tone(150, t, .22, .35, 'sine', 60); hiss(t, .1, .3, 600) }, vac: t => tone(118, t, .4, .035, 'sawtooth', 112), beep: t => { tone(1100, t, .09, .1, 'triangle'); tone(1480, t + .1, .14, .1, 'triangle') }, duck: t => { for (const d of [0, .17]) tone(900, t + d, .12, .13, 'square', 1500) },
    star0: t => tone(f(19), t, .4, .2, 'triangle'), star1: t => tone(f(23), t, .4, .2, 'triangle'), star2: t => tone(f(26), t, .6, .2, 'triangle'), ui: t => tone(620, t, .07, .12, 'triangle', 840),
    thunder: t => { for (const [d, v, q] of [[0, 1.1, 240], [.12, 1.3, 120], [.7, 1, 160], [1.500, .8, 100], [2.300, .5, 90]]) { hiss(t + d, .5, v, q, .5); tone(52 + d * 4, t + d, .7, .22 * v, 'triangle', 34) } },
    win: t => [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => tone(f(n + 12), t + i * .12, .4, .17, 'triangle')), lose: t => [5, 3, 0, -5].forEach((n, i) => tone(f(n), t + i * .22, .5, .17, 'triangle')), gold: t => [12, 16, 19, 24].forEach((n, i) => tone(f(n + 12), t + i * .06, .4, .1)),
  };
  setInterval(() => { if (!ac || ac.state !== 'running') return; const chase = S.phase === 'playing' && O.st === 'chase', sp = chase ? .125 : .21; if (next < ac.currentTime) next = ac.currentTime + .05;
    while (next < ac.currentTime + .25) { if (S.phase !== 'paused') { const k = step % 32; if (step % 4 === 0) tone(f(bass[(step / 4 | 0) % 8] - 24), next, .22, .16, 'triangle', 0, mus); const n = mel[k]; if (n || k % 8 === 0) tone(f(n + (chase ? 12 : 0)), next, .13, chase ? .07 : .06, 'triangle', 0, mus); if (step % 2) hissQ(next, chase) } step++; next += sp } }, 60);
  const hissQ = (t, c) => { if (c) hiss(t, .03, .05, 6000) };
  return {
    init() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = on ? .8 : 0; out.connect(ac.destination); mus = ac.createGain(); mus.connect(out); sfx = ac.createGain(); sfx.connect(out); this.vol() } catch { ac = null } } ac?.resume?.().catch(() => {}) },
    play(n) { if (ac?.state === 'running') fx[n](ac.currentTime) }, sleep(b) { if (ac) (b ? ac.suspend() : ac.resume()).catch(() => {}) },
    vol() { if (ac) { mus.gain.value = .9 * OPT.m / 80; sfx.gain.value = OPT.s / 80 } },
    toggle() { on = !on; store.set('snack-sound', on); if (out) out.gain.value = on ? .8 : 0; return on }, get on() { return on },
  };
})();

/* ───────── 상태 ───────── */
const S = { phase: 'ready', night: 1, t: 0, noise: 0, fed: [0, 0, 0], needs: [...config.needs], bag: [], cap: config.carry, spd: 1, quiet: 1, caught: 0, tick: 0, score: 0, tut: 0, kind: 'calm', th: 0, mask: 0, bolt: 0, zoom: 0, ripT: 0, queue: [], shake: 0, freeze: 0, light: 0, lost: 0, room: 0 };
let V = null;
const cat = { ride: false, x: 0, z: 0, a: 1.2, v: 0, vx: 0, vz: 0, run: false, hide: -1, near: null, st: 0, under: 0 };
const O = { stun: 0, x: 0, z: 0, a: .25, st: 'sleep', t: 0, lx: 0, lz: 0, lost: 0, path: null, pt: 0, zz: 0, warned: false, v: 0 };
const input = { x: 0, z: 0, m: 0 };
const nightName = n => ['첫째', '둘째', '셋째', '넷째', '다섯째', '여섯째', '일곱째', '여덟째', '아홉째', '열째'][n - 1] ? ['첫째', '둘째', '셋째', '넷째', '다섯째', '여섯째', '일곱째', '여덟째', '아홉째', '열째'][n - 1] + ' 밤' : n + '번째 밤';

function reset(night = 1, rm = S.room) {
  load(rm); if (V) Object.assign(V, { x: V.dock.x, z: V.dock.z, a: V.dock.a, st: 'dock', t: 3, bat: 0, cool: 0, wait: 0, path: null, pt: 0 });
  Object.assign(S, { phase: 'playing', night, t: 0, noise: 0, fed: [0, 0, 0], needs: config.needs.map(n => Math.round(n * ROOMS[rm].hungry) + Math.min(6, Math.round((night - 1) * 1.2))), bag: [], cap: config.carry, spd: 1, quiet: 1, caught: 0, score: 0, queue: [], shake: 0, freeze: 0, lost: 0, kind: nightKind(night), th: 6, mask: 0, bolt: 0, zoom: 0 }); O.wp = 0; bits.forEach(b => b.l = 0); rips.forEach(r => r.userData.l = 0);
  cat.hide = -1; cat.near = null; cat.under = 0;
  hides.forEach(h => h.peek.visible = false); props.forEach(resetProp); spots.forEach(s => { s.on = s.k !== 'gold'; s.t = 0; s.pop = 1 });
  stack.clear(); say(''); $('world').innerHTML = ''; ['title', 'up', 'end', 'paused', 'set'].forEach(i => $(i).hidden = true); $('hud').classList.add('on'); if (night > 1) S.tut = 9; tip(V && night < 4 ? '로봇청소기 옆에서 ‘타기’! 소리 없이 달려요. 앞은 쿵!' : '', V && night < 4 ? 6 : 99); hud(true);
  { const N = NIGHTS[S.kind]; $('ii').innerHTML = N.i; $('in').textContent = nightName(night); $('id').textContent = night > 1 ? N.n + '\n' + N.d : '소리 내지 말고 간식을 날라요'; const e = $('intro'); e.className = ''; if (!S.fast) { void e.offsetWidth; e.className = 'on' } }
}
const resetProp = p => { p.x = p.x0; p.z = p.z0; p.vx = p.vz = 0; p.down = 0; p.m.rotation.set(0, 0, 0); p.m.position.set(0, 0, 0) };
const slot = () => S.fed.findIndex((f, i) => f < S.needs[i]);

/* 화면 글자 */
const v3 = new THREE.Vector3();
function scr(x, y, z) { v3.set(x, y, z).project(cam); return [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight, v3.z] }
function pop(t, x, y, z, c = '') { if (S.fast) return; const [a, b] = scr(x, y, z), e = document.createElement('div'); e.className = 'pop ' + c; e.textContent = t; e.style.left = clamp(a, 50, innerWidth - 50) + 'px'; e.style.top = b + 'px'; $('world').append(e); setTimeout(() => e.remove(), c === 'zz' ? 1800 : 1100) }
let sayT = 0; function say(t, s = 1.6) { $('say').hidden = !t; $('say').textContent = t; sayT = s }
let tipT = 0, tipS = ''; function tip(t, s = 99) { if (t !== tipS) { tipS = t; if (t) $('tip').textContent = t; $('tip').style.opacity = t ? 1 : 0 } tipT = s }

function noise(n, x, z, txt) { ripple(x, z, clamp(n / 12, 1, 3.4), S.mask > 0 ? '#8fc4ff' : n > 12 ? '#ff6f91' : '#fff4dc'); if (S.mask > 0) { if (txt) pop(txt, x, 1, z); return } if (O.st === 'sleep') S.noise = Math.min(100, S.noise + n * S.quiet * (1 + Math.min(6, S.night - 1) * .08)); if (txt) pop(txt, x, 1, z) }
function wake() { S.noise = 100; O.st = 'wake'; O.t = 0; O.tripAt = 0; O.stun = 0; if (S.kind !== 'walk') { O.x = SEAT.x; O.z = SEAT.z } O.lx = cat.x; O.lz = cat.z; O.lost = 0; S.shake = .5; S.zoom = 1; ripple(O.x, O.z, 4, '#ff6f91'); snd.play('wake'); say('누구야!!', 1.6); tip('들켰다! 방석으로 뛰거나 숨어요', 3) }

function act() {
  if (S.phase !== 'playing' || S.freeze > 0) return;
  if (cat.hide >= 0) { const h = hides[cat.hide]; h.peek.visible = false; cat.hide = -1; const d = h.ex; cat.x = h.x + d[0]; cat.z = h.z + d[1]; cat.gx = undefined; snd.play('hide'); return }
  const n = cat.near; if (!n) return;
  if (n.off) { getOff(); return }
  if (n.vac) { cat.ride = true; V.st = 'ride'; V.bat = config.vacBattery; cat.x = V.x; cat.z = V.z; cat.a = V.a; cat.vx = cat.vz = 0; snd.play('beep'); pop('부웅~', V.x, 1.4, V.z, 'big'); return }
  if (n.hide !== undefined) { cat.hide = n.hide; hides[n.hide].peek.visible = true; cat.x = hides[n.hide].x; cat.z = hides[n.hide].z; snd.play('hide'); cat.vx = cat.vz = 0;
    if ((O.st === 'chase') && O.lost < .3 && hyp(O.x - cat.x, O.z - cat.z) < 2.6) { say('거기 숨은 거 다 봤다!', 1.4); O.saw = true } else O.saw = false; return }
  const s = n.spot;
  if (S.bag.length >= S.cap) { pop('등이 꽉 찼어!', cat.x, 1.5, cat.z); return }
  s.on = false; s.t = KIND[s.k].t; S.bag.push(s.k); const m = snackMesh(s.k); m.position.y = S.bag.length > 1 ? (S.bag.length - 1) * .25 : 0; m.rotation.y = rnd(-.4, .4); stack.add(m); m.scale.setScalar(.85); m.userData.sq = 1;
  snd.play('grab'); pop(KIND[s.k].n + '!', s.x, 1, s.z);
  if (s.k === 'gold') { snd.play('gold'); if (O.st === 'sleep') { S.noise = 100; wake() } } else noise(config.grab, s.x, s.z);
  if (S.tut < 2) S.tut = 2;
}
function deliver() {
  const n = S.bag.length, bonus = n >= 3 ? n - 2 : 0; S.queue = S.bag.map((k, i) => ({ k, v: KIND[k].v + (i === n - 1 ? bonus : 0), d: i * .16, b: i === n - 1 ? bonus : 0 })); S.bag = []; stack.clear(); if (S.tut < 3) S.tut = 3;
}
function caught() {
  if (cat.ride) { cat.ride = false; V.st = 'back' }
  S.caught++; S.freeze = 1.5; S.shake = .7; snd.play('caught'); const n = S.bag.length; S.lost += n; say(n ? '요 녀석! 간식 압수!' : '어서 자야지~', 1.5); S.bag = [];
  O.st = 'caught'; O.t = 0; if (cat.hide >= 0) { hides[cat.hide].peek.visible = false; cat.hide = -1 } $('fade').style.opacity = 0; S.fadeAt = .75;
}
function finish(win) {
  S.phase = win ? 'win' : 'loss'; snd.play(win ? 'win' : 'lose'); $('vig').style.opacity = 0; const best = store.get('snack-best', 0); if (win && S.night > best) store.set('snack-best', S.night); if (win) store.set('snack-next', { n: S.night + 1, r: 1 - S.room });
  const left = Math.ceil(config.night - S.t); $('eh2').textContent = win ? '모두 배불리 꿀잠!' : '해가 떠 버렸어요';
  const k = S.fed.filter((f, i) => f >= S.needs[i]).length;
  const st = win ? 1 | (S.caught ? 0 : 2) | (left >= config.starTime ? 4 : 0) : 0; if (win) { const a = store.get('snack-stars', [0, 0]); a[S.room] = (a[S.room] | 0) | st; store.set('snack-stars', a); [1, 2, 4].forEach((b, i) => st & b && !S.fast && setTimeout(() => snd.play('star' + i), 1300 + i * 230)) }
  $('stars').hidden = $('goals').hidden = !win; $('stars').innerHTML = starRow(st, 1); $('goals').innerHTML = [['셋 모두 배불리', 1], [S.caught ? `안 잡히기 (${S.caught}번 잡힘)` : '한 번도 안 잡히기', 2], [`${config.starTime}초 넘게 남기기 (${left}초)`, 4]].map(([t, b]) => `<li class="${st & b ? 'on' : ''}">${st & b ? '★' : '☆'} ${t}</li>`).join('');
  $('ep').textContent = win ? `다음은 ${NIGHTS[nightKind(S.night + 1)].n}이에요.` : `아기 고양이 ${k}마리를 배불리 먹였어요. ${S.lost > 2 ? '간식을 세 개 이상 뺏겼으니, 조금씩 날라 보세요.' : '한 번에 세 개씩 나르면 덤을 받아요.'}`;
  $('next').textContent = win ? '다음 밤 (' + ROOMS[1 - S.room].name + ')' : '다시 도전'; $('again').hidden = !win; setTimeout(() => { if (S.phase === 'win' || S.phase === 'loss') { $('end').hidden = false; $('next').focus({ preventScroll: true }) } }, S.fast ? 0 : 1100);
}
const starRow = (st, big) => [1, 2, 4].map((b, i) => `<svg class="${st & b ? 'on' : ''}" ${big ? `style="animation-delay:${.15 + i * .23}s"` : ''} viewBox="0 0 24 24"><path d="M12 2l3 6.700 7.200.8-5.400 4.900 1.500 7.200L12 18l-6.300 3.600 1.500-7.200L1.800 9.500 9 8.700z"/></svg>`).join('');
const ICON = {
  spd: '<circle cx="26" cy="30" r="14" fill="#ff9a3d"/><circle cx="14" cy="16" r="6" fill="#ff9a3d"/><circle cx="26" cy="11" r="6" fill="#ff9a3d"/><circle cx="38" cy="16" r="6" fill="#ff9a3d"/><path d="M4 28h6M2 36h8M5 44h8" stroke="#3a2a4f" stroke-width="3" stroke-linecap="round"/>',
  quiet: '<path d="M8 12c0-4 14-4 14 0v16c10 2 22 4 22 12 0 4-4 5-8 5H16c-6 0-8-3-8-8z" fill="#9c92ea"/><path d="M8 18h14" stroke="#fff" stroke-width="4"/>',
  cap: '<path d="M10 22h32l-3 22H13z" fill="#2fae7a"/><path d="M17 22c0-16 18-16 18 0" fill="none" stroke="#2fae7a" stroke-width="5"/><path d="M26 27v12M20 33h12" stroke="#fff" stroke-width="4" stroke-linecap="round"/>' };
const PICK = { spd: ['날쌘 발', '15% 빨라져요'], quiet: ['말랑 발바닥', '소리가 30% 줄어요'], cap: ['큰 보자기', '하나 더 들어요'] };
function offer(i) {
  S.phase = 'upgrade'; $('uh').textContent = ['첫째', '둘째'][i] + '가 배불러요!'; $('picks').innerHTML = Object.entries(PICK).map(([k, p]) => `<button data-k="${k}"><svg viewBox="0 0 52 52">${ICON[k]}</svg><b>${p[0]}</b><span>${p[1]}</span></button>`).join(''); $('up').hidden = false; S.pickAt = performance.now() + 350;
  if (i === 1) { goldSpot.on = true; goldSpot.pop = 0 }
}
function pick(k) { if (S.phase !== 'upgrade') return; if (k === 'spd') S.spd *= 1.15; if (k === 'quiet') S.quiet *= .7; if (k === 'cap') S.cap++; $('up').hidden = true; S.phase = 'playing'; snd.play('meow'); clearKeys(); if (goldSpot.on) { tip(ROOMS[S.room].gold + ' 황금 참치가 나타났다! 집으면 주인이 바로 깨요', 5); snd.play('gold') } }

/* ───────── 한 걸음 ───────── */
function push(e, r, list) { for (const o of list) { const dx = e.x - o.x, dz = e.z - o.z, px = clamp(dx, -o.w, o.w), pz = clamp(dz, -o.d, o.d); let nx = dx - px, nz = dz - pz, d = hyp(nx, nz); if (d >= r) continue; if (d > 1e-5) { e.x += nx / d * (r - d); e.z += nz / d * (r - d) } else { const a = o.w - Math.abs(dx), b = o.d - Math.abs(dz); if (a < b) e.x = o.x + Math.sign(dx || 1) * (o.w + r); else e.z = o.z + Math.sign(dz || 1) * (o.d + r) } } e.x = clamp(e.x, -W + r, W - r); e.z = clamp(e.z, -D + r, D - r) }
const fits = (x, z, r) => Math.abs(x) <= W - r + .02 && Math.abs(z) <= D - r + .02 && !OB.some((o, i) => (i < solids.length || i >= solids.length + owns.length) && hyp(Math.max(0, Math.abs(x - o.x) - o.w), Math.max(0, Math.abs(z - o.z) - o.d)) < r - .04);
// 가구 틈에 끼이면 마지막으로 괜찮았던 자리로 되돌린다
function settle(r) { if (fits(cat.x, cat.z, r)) { cat.gx = cat.x; cat.gz = cat.z } else if (cat.gx !== undefined && fits(cat.gx, cat.gz, r)) { cat.x = cat.gx; cat.z = cat.gz } }
const angTo = (a, b, t) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * Math.min(1, t) };
const atHome = () => hyp(cat.x - home.x, cat.z - home.z) < home.r;

function update(dt) {
  S.tick++; S.t += dt; S.shake = Math.max(0, S.shake - dt * 1.4);
  if (S.freeze > 0) { S.freeze -= dt; if (S.fadeAt && S.freeze < S.fadeAt) { S.fadeAt = 0; stack.clear(); toHome(); O.st = 'back'; O.t = 0; $('fade').style.opacity = 1; setTimeout(() => $('fade').style.opacity = 0, S.fast ? 0 : 380) } if (S.freeze <= 0) tip('간식만 뺏겼어요. 다시 살금살금!', 2.5) }
  /* 고양이 */
  const free = S.freeze <= 0 && cat.hide < 0, load = 1 - S.bag.length * config.loadSlow, run = input.m > .7;
  const ride = cat.ride, top = ride ? config.vacRide * clamp(input.m / .5, 0, 1) : (run ? config.run : config.walk * clamp(input.m / .5, 0, 1)) * load * S.spd, tx = free ? input.x * top : 0, tz = free ? input.z * top : 0, k = 1 - Math.exp(-dt * (ride ? 5 : 14));
  cat.vx = lerp(cat.vx, tx, k); cat.vz = lerp(cat.vz, tz, k); cat.v = hyp(cat.vx, cat.vz); cat.run = run && !ride && cat.v > 2.6;
  if (free) { const n = Math.max(1, Math.ceil(cat.v * dt / .15)); for (let i = 0; i < n; i++) { cat.x += cat.vx * dt / n; cat.z += cat.vz * dt / n; push(cat, ride ? .5 : .32, solids); push(cat, ride ? .5 : .3, OB.slice(solids.length + owns.length)); settle(ride ? .5 : .3) } if (cat.v > .3) cat.a = angTo(cat.a, Math.atan2(cat.vx, cat.vz), dt * 13) }
  const onRug = Math.abs(cat.x - rug.x) < rug.w && Math.abs(cat.z - rug.z) < rug.d;
  /* 소음 */
  let gain = 0; if (free && !ride && cat.v > .4 && !atHome()) gain = (cat.run ? config.runNoise : config.walkNoise) * (1 + S.bag.length * .06) * (onRug ? .35 : 1) * S.quiet * (1 + Math.min(6, S.night - 1) * .08);
  if (S.kind === 'thunder') { S.th -= dt; S.mask = Math.max(0, S.mask - dt); S.bolt = Math.max(0, S.bolt - dt * 1.3); if (S.th < 0) { S.th = config.thunderGap; S.mask = config.thunderLen; S.bolt = 1; snd.play('thunder'); S.shake = Math.max(S.shake, .3); if (O.st === 'sleep') pop('우르릉! 지금 뛰어!', cat.x, 2.1, cat.z, 'big') } }
  if (S.mask > 0) gain = 0;
  if (O.st === 'sleep') { S.noise = clamp(S.noise + (gain - (cat.v > .4 ? config.decay : config.stillDecay)) * dt, 0, 100); }
  cat.st -= cat.v * dt; if (!ride && cat.v > .5 && cat.st < 0) { cat.st = cat.run ? .8 : .7; snd.play(cat.run ? 'run' : 'step'); if (cat.run && !calm) puff(cat.x, cat.z); if (cat.run && !onRug) ripple(cat.x, cat.z, 1.1 * S.quiet, S.mask > 0 ? '#8fc4ff' : '#fff4dc') }
  for (const s of squeaks) { const c = Math.cos(s.g.rotation.y), n = Math.sin(s.g.rotation.y), dx = cat.x - s.x, dz = cat.z - s.z, u = dx * c - dz * n, w = dx * n + dz * c, inn = free && !ride && Math.abs(u) < 1.05 && Math.abs(w) < .42; if (inn && !s.in && cat.v > .3) { snd.play('squeak'); noise(config.squeak * (cat.run ? 1.5 : 1), s.x, s.z, '삐걱!'); s.r = 0 } s.in = inn; s.r = Math.min(1, s.r + dt * 3); s.b.position.y = .03 - Math.sin(s.r * Math.PI) * .06; s.b.rotation.z = Math.sin(s.r * 12) * (1 - s.r) * .05 }
  for (const p of props) {
    if (p.kind === 'cup') { if (!p.down && free && hyp(cat.x - p.x, cat.z - p.z) < .5) { p.down = .01; p.dir = Math.atan2(p.x - cat.x, p.z - cat.z); snd.play('cup'); burst(p.x, .4, p.z, 12, ['#e6f4ff', '#6fa8ff', '#ffffff'], 1); noise(config.cup, p.x, p.z, '쨍그랑!'); S.shake = Math.max(S.shake, .2) } if (p.down) { p.down += dt; const a = Math.min(1, p.down * 4); p.m.rotation.set(0, p.dir, 0); p.m.rotateX(a * Math.PI / 2); p.m.position.y = a * .19; if (p.down > 22 && hyp(cat.x - p.x, cat.z - p.z) > 3) resetProp(p) } }
    else { p.cool -= dt; const dx = p.x - cat.x, dz = p.z - cat.z, d = hyp(dx, dz); if (free && d < .52) { p.vx = dx / (d || 1) * (cat.v + .6); p.vz = dz / (d || 1) * (cat.v + .6); if (p.cool < 0) { p.cool = 1; snd.play(p.duck ? 'duck' : 'bell'); noise(config.bell, p.x, p.z, p.duck ? '삑삑!' : '딸랑딸랑!') } } p.x += p.vx * dt; p.z += p.vz * dt; p.vx *= 1 - dt * 1.6; p.vz *= 1 - dt * 1.6; const e = { x: p.x, z: p.z }; push(e, .24, OB); if (e.x !== p.x) p.vx *= -.6; if (e.z !== p.z) p.vz *= -.6; p.x = e.x; p.z = e.z; p.m.rotation.z -= p.vx * dt * 4; p.m.rotation.x += p.vz * dt * 4 }
    p.g.position.x = p.x; p.g.position.z = p.z;
  }
  if (S.fed[2] >= 0) for (const s of spots) if (!s.on && s.k !== 'gold') { s.t -= dt; if (s.t <= 0) { s.on = true; s.pop = 0 } }
  /* 가까운 것 */
  cat.near = null; if (free) { let b = 1.05; for (const s of spots) if (s.on) { const d = hyp(cat.x - s.x, cat.z - s.z); if (d < b) { b = d; cat.near = { spot: s } } } if (!cat.near && ride) cat.near = { off: 1 }; if (!cat.near && V && V.st === 'roam' && hyp(cat.x - V.x, cat.z - V.z) < 1.35) cat.near = { vac: 1 }; if (!cat.near) hides.forEach((h, i) => { if (hyp(cat.x - h.x, cat.z - h.z) < h.r) cat.near = { hide: i } }) }
  /* 방석 */
  if (free && atHome() && S.bag.length) deliver();
  for (const q of S.queue) { q.d -= dt; if (q.d <= 0 && !q.ok) { q.ok = 1; const i = slot(); if (i < 0) continue; S.fed[i] = Math.min(S.needs[i], S.fed[i] + q.v); S.score += q.v; kits[i].hop = 1; S.kp = i; burst(kits[i].g.position.x, .7, kits[i].g.position.z, 5, ['#ffd23d', '#ff9db0', '#fff4dc'], .5); { const e = $('k' + i); if (!S.fast) { e.classList.remove('pop1'); void e.offsetWidth; e.classList.add('pop1') } } snd.play('eat'); pop('+' + (q.v - q.b), kits[i].g.position.x, 1.3, kits[i].g.position.z); if (q.b) pop('한꺼번에! +' + q.b, home.x + .6, 2.3, home.z, 'big'); if (S.fed[i] >= S.needs[i]) { snd.play('grow'); burst(kits[i].g.position.x, .9, kits[i].g.position.z, 20, ['#ff6f91', '#ffd23d', '#7dffcf', '#8fc4ff'], 1.3); S.queue = S.queue.filter(z => !z.ok); if (i === 2) finish(true); else offer(i); break } } }
  S.queue = S.queue.filter(q => !q.ok);
  if (V) vacuum(dt);
  owner(dt);
  if (S.t >= config.night && S.phase === 'playing') finish(false);
}
function getOff() { cat.ride = false; V.st = V.bat > 2 ? 'roam' : 'back'; V.path = null; V.cool = 1.5; cat.x = V.x - Math.sin(V.a) * .95; cat.z = V.z - Math.cos(V.a) * .95; push(cat, .32, solids); if (!fits(cat.x, cat.z, .3)) { cat.x = V.x; cat.z = V.z } settle(.3); snd.play('beep') }
function vacuum(dt) {
  V.t -= dt; V.cool -= dt; V.v = 0; const d = hyp(cat.x - V.x, cat.z - V.z);
  if (V.st === 'ride') {
    V.x = cat.x; V.z = cat.z; V.a = cat.a; V.v = cat.v; V.bat -= dt;
    if (V.bat <= 0) { getOff(); V.st = 'back'; pop('배터리 끝!', V.x, 1.3, V.z) }
  } else if (V.st === 'dock') { if (V.t <= 0) { V.st = 'roam'; V.path = null; V.way = null; snd.play('beep') } }
  else if (V.wait > 0) V.wait -= dt;
  else {
    if (V.st === 'roam' && (!V.way || hyp(V.way[0] - V.x, V.way[1] - V.z) < .7)) V.way = V.ways[Math.random() * V.ways.length | 0];
    const T = V.st === 'back' ? [V.dock.x - .5, V.dock.z] : V.way; V.pt -= dt; if (V.pt <= 0 || !V.path || hyp(V.path.x - V.x, V.path.z - V.z) < .1) { V.path = route(V.x, V.z, T[0], T[1]); V.pt = .5 }
    const dx = V.path.x - V.x, dz = V.path.z - V.z, l = hyp(dx, dz), w = Math.atan2(dx, dz); if (l > .02) { V.a = angTo(V.a, w, dt * 5); if (Math.cos(V.a - w) > .8) { const m = Math.min(l, config.vac * dt); V.x += dx / l * m; V.z += dz / l * m; V.v = config.vac } }
    if (V.st === 'back' && hyp(T[0] - V.x, T[1] - V.z) < .4) { V.st = 'dock'; V.t = config.vacCharge; V.x = V.dock.x; V.z = V.dock.z; V.a = V.dock.a }
  }
  if (V.st !== 'ride' && cat.hide < 0 && S.freeze <= 0 && d < .82) { // 부딪힘: 앞에 있으면 쿵, 옆이나 뒤면 살짝 밀림
    const nx = (cat.x - V.x) / (d || 1), nz = (cat.z - V.z) / (d || 1), front = nx * Math.sin(V.a) + nz * Math.cos(V.a) > .45; cat.x += nx * (.82 - d); cat.z += nz * (.82 - d); push(cat, .32, solids); settle(.3);
    if (front && V.st !== 'dock' && V.cool <= 0 && !atHome()) { V.cool = 3; V.wait = 1.3; cat.vx = nx * 7; cat.vz = nz * 7; S.shake = Math.max(S.shake, .3); snd.play('bump'); noise(config.vacBump, V.x, V.z, '쿵!'); if (S.bag.length) { const k = S.bag.pop(); stack.remove(stack.children[stack.children.length - 1]); S.lost++; pop(KIND[k].n + ' 꿀꺽!', V.x, 1.7, V.z) } }
  }
  if (O.st === 'chase' && !(O.stun > 0) && V.st !== 'ride' && V.st !== 'dock' && (O.tripAt || 0) < S.t && hyp(O.x - V.x, O.z - V.z) < .8) { O.stun = config.trip; O.tripAt = S.t + 6; V.wait = 1; say('어이쿠!', 1.6); snd.play('bump'); S.shake = .5 }
  V.hum = (V.hum || 0) - dt; if (V.v > .1 && V.hum < 0 && d < 5) { V.hum = .42; snd.play('vac') }
}
function go(tx, tz, sp, dt) { O.pt -= dt; if (O.pt <= 0 || !O.path || hyp(O.path.x - O.x, O.path.z - O.z) < .12) { O.path = route(O.x, O.z, tx, tz); O.pt = .18 } const dx = O.path.x - O.x, dz = O.path.z - O.z, d = hyp(dx, dz); O.v = sp; if (d > .02) { const m = Math.min(d, sp * dt); O.x += dx / d * m; O.z += dz / d * m; O.a = angTo(O.a, Math.atan2(dx, dz), dt * 9) } return hyp(tx - O.x, tz - O.z) }
function owner(dt) {
  O.t += dt; O.v = 0; const d = hyp(cat.x - O.x, cat.z - O.z), sp = config.owner + Math.min(5, S.night - 1) * .15;
  if (O.st === 'sleep') { if (S.noise >= 100) wake(); else if (S.noise > config.warn && !O.warned) { O.warned = true; snd.play('stir'); say('음냐…?', 1.3) } else if (S.noise < config.warn - 15) O.warned = false; O.zz -= dt; if (O.zz < 0 && S.noise < config.warn) { O.zz = 1.5; pop('Z', O.x + .4, 2.6, O.z, 'zz') } }
  if (O.st === 'sleep' && S.kind === 'walk') sleepwalk(dt, d);
  else if (O.st === 'wake') { O.a = angTo(O.a, Math.atan2(cat.x - O.x, cat.z - O.z), dt * 5); if (O.t > config.wakeDelay) { O.st = 'chase'; O.t = 0; if (S.kind !== 'walk') { O.x = STAND.x; O.z = STAND.z } O.path = null } }
  else if (O.st === 'chase' && O.stun > 0) { O.stun -= dt; O.lost += dt; if (cat.hide < 0) { O.lx = cat.x; O.lz = cat.z } }
  else if (O.st === 'chase') {
    const vis = cat.hide < 0 ? sees(O.x, O.z, cat.x, cat.z) && (S.kind !== 'dark' || d < config.darkSight) : O.saw; if (vis) { O.lx = cat.x; O.lz = cat.z; O.lost = 0 } else O.lost += dt;
    const under = S.room === 0 && Math.abs(cat.x - 1) < 2 && Math.abs(cat.z + .5) < 1.1; cat.under = under ? cat.under + dt : 0;
    const r = under && cat.under > 1.6 ? 2 : O.saw && cat.hide >= 0 ? 1.7 : config.reach, left = go(O.lx, O.lz, sp, dt);
    if (cat.under > 1.6 && d < 2.6 && O.sweep !== 1) { O.sweep = 1; say('빗자루 휙휙!', 1.2) } if (!under) O.sweep = 0;
    if (atHome()) { O.st = 'back'; O.t = 0; say('뭐야, 자고 있었네', 1.8); S.noise = 35 }
    else if (d < r && (vis || cat.hide < 0) && S.freeze <= 0) caught();
    else if (O.lost > config.loseSight && (left < 1.2 || O.lost > 6)) { O.st = 'back'; O.t = 0; say('내가 꿈을 꿨나?', 1.8); O.saw = false }
    if (O.st === 'chase' && O.t > 22) { O.st = 'back'; O.t = 0; say('아이고 숨차…', 1.8) }
    if (O.st === 'chase') S.noise = 100;
  } else if (O.st === 'caught') { O.a = angTo(O.a, Math.atan2(cat.x - O.x, cat.z - O.z), dt * 8) }
  else if (O.st === 'back') {
    S.noise = Math.max(30, S.noise - dt * 25); const l = go(STAND.x, STAND.z, config.ownerBack, dt);
    if (O.t > 2.2 && cat.hide < 0 && !atHome() && d < 3.2 && S.bag.length && sees(O.x, O.z, cat.x, cat.z)) { O.st = 'chase'; O.t = 0; O.lost = 0; O.saw = false; say('거기 서!', 1.3); snd.play('wake') }
    else if (l < .3) { O.st = 'sleep'; O.t = 0; if (S.kind !== 'walk') { O.x = SEAT.x; O.z = SEAT.z; O.a = SEAT.a } S.noise = 25; O.warned = false; say('쿨…', 1) }
  }
}

// 몽유병: 눈을 감고 방을 돈다. 닿으면 깬다.
function sleepwalk(dt, d) {
  const P = S.room ? [[-3, -3.2], [-4.6, 2.2], [2.8, 2.4], [4.4, -2.4]] : [[-2.4, -3.6], [4.2, -2.2], [4, 2.6], [-3, 1.6]];
  if (S.t < 3) return; if (O.x === SEAT.x && O.z === SEAT.z) { O.x = STAND.x; O.z = STAND.z; O.path = null }
  const w = P[O.wp % P.length]; if (S.noise < config.warn && go(w[0], w[1], config.sleepwalk, dt) < .35) O.wp++;
  if (cat.hide < 0 && S.freeze <= 0 && d < .8 && !atHome()) { pop('콩!', O.x, 2, O.z, 'big'); snd.play('bump'); wake() }
}
/* 소리 물결과 알갱이 */
const rips = Array.from({ length: 10 }, () => { const m = add(scene, new THREE.RingGeometry(.88, 1, 40), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), 0, .1, 0, 1, 1, 1, false); m.rotation.x = -Math.PI / 2; m.visible = false; m.userData = { l: 0, r: 1 }; return m }); let ri = 0;
function ripple(x, z, r, c) { if (S.fast) return; const m = rips[ri++ % 10]; m.position.set(x, .1, z); m.material.color.copy(C(c)); m.userData = { l: 1, r } }
const bits = Array.from({ length: 48 }, () => ({ l: 0 })), bitM = new THREE.InstancedMesh(G.small, new THREE.MeshBasicMaterial({ color: 0xffffff }), 48), bitD = new THREE.Object3D(); let bi = 0; bitM.frustumCulled = false; scene.add(bitM); for (let i = 0; i < 48; i++) bitM.setColorAt(i, C('#ffffff'));
function burst(x, y, z, n, cs, v = 1) { if (S.fast) return; for (let i = 0; i < n; i++) { const k = bi++ % 48, a = Math.random() * 6.28, q = (.6 + Math.random()) * 1.6 * v; bits[k] = { l: 1, x, y, z, vx: Math.cos(a) * q, vz: Math.sin(a) * q, vy: 2 + Math.random() * 2.4, s: rnd(.05, .1) }; bitM.setColorAt(k, C(cs[i % cs.length])) } bitM.instanceColor.needsUpdate = true }
function poseFx(dt) {
  for (const m of rips) { const u = m.userData; u.l = Math.max(0, u.l - dt * 1.7); m.visible = u.l > 0; m.material.opacity = u.l * .7; m.scale.setScalar(.25 + (1 - u.l) * u.r) }
  bits.forEach((b, i) => { if (b.l > 0) { b.l -= dt * 1.3; b.vy -= 9 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < .06) { b.y = .06; b.vy *= -.4; b.vx *= .6; b.vz *= .6 } bitD.position.set(b.x, b.y, b.z); bitD.scale.setScalar(b.s * clamp(b.l * 3, 0, 1)) } else bitD.scale.setScalar(0); bitD.updateMatrix(); bitM.setMatrixAt(i, bitD.matrix) }); bitM.instanceMatrix.needsUpdate = true;
}
/* 같은 마디에 붙은 조각들을 한 덩어리로 합쳐 그리기 횟수를 줄인다(색은 꼭짓점에 담는다) */
const inkM = new THREE.MeshToonMaterial({ gradientMap: grad, vertexColors: true });
function fuse(list, parent, world) {
  const by = new Map(); for (const c of list) { const m = c.material; if (!c.isMesh || !m.isMeshToonMaterial || m.transparent || m.map) continue; const k = (m.emissiveIntensity ? m.uuid : 'ink') + c.castShadow; (by.get(k) || by.set(k, []).get(k)).push(c) }
  for (const l of by.values()) { if (l.length < 2) continue; const ink = !l[0].material.emissiveIntensity, P = [], N = [], K = [];
    for (const m of l) { m.updateMatrix(); const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); g.applyMatrix4(world ? m.matrixWorld : m.matrix); const p = g.attributes.position.array, n = g.attributes.normal.array, c = m.material.color; for (let i = 0; i < p.length; i++) { P.push(p[i]); N.push(n[i]) } for (let i = 0; i < p.length; i += 3) K.push(c.r, c.g, c.b); m.parent.remove(m) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); if (ink) g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
    const m = new THREE.Mesh(g, ink ? inkM : l[0].material); m.castShadow = l[0].castShadow; m.receiveShadow = true; parent.add(m) }
}
function fuseTree(o, keep) { for (const c of [...o.children]) if (!c.isMesh && !keep.has(c)) fuseTree(c, keep); fuse(o.children.filter(c => c.isMesh && !keep.has(c) && !c.children.length), o) }
function bake(R) {
  const moving = [...R.props, ...R.spots, ...R.hides].map(o => o.g), skip = new Set([...moving, ...R.squeaks.map(o => o.g)]); if (R.vac) skip.add(R.vac.g); const keep = new Set([scene.userData.beam, scene.userData.shade, R.tv, ...(R.bulbs || []), ...R.hideRings]), all = []; R.g.updateMatrixWorld(true);
  (function walk(o) { for (const c of o.children) { if (skip.has(c) || keep.has(c)) continue; if (c.isMesh && !c.children.length) all.push(c); walk(c) } })(R.g); fuse(all, R.g, true); moving.forEach(g => fuseTree(g, new Set()));
  if (R.vac) fuseTree(R.vac.g, new Set([R.vac.led, ...R.vac.eyes, R.vac.beam, R.vac.ring]));
}
ROOMS.forEach(bake); [catF, ...kits].forEach(f => fuseTree(f.g, new Set([f.mouth, stack]))); fuseTree(own.g, new Set([own.mouth])); fuseTree(homeG, new Set());

/* 먼지 */
const puffs = Array.from({ length: 12 }, () => { const m = add(scene, G.small, new THREE.MeshBasicMaterial({ color: C('#f3e6ff'), transparent: true, opacity: 0, depthWrite: false }), 0, 0, 0, .1, .1, .1, false); m.userData.l = 0; return m }); let pi = 0;
function puff(x, z) { const p = puffs[pi++ % 12]; p.position.set(x + rnd(-.1, .1), .12, z + rnd(-.1, .1)); p.userData.l = 1 }

/* ───────── 그리기 ───────── */
const look = { x: -5, z: 3 }; let clock = 0;
function pose(dt) {
  clock += dt; const T = clock, ready = S.phase === 'ready', awake = !['sleep'].includes(O.st);
  catF.g.visible = cat.hide < 0; const lift = O.st === 'caught' ? .8 : 0;
  catF.g.position.set(cat.x, lerp(catF.g.position.y, lift + (atHome() ? .1 : 0), .2), cat.z); catF.g.rotation.y = ready ? .75 * home.s : cat.a; if (cat.ride) catF.g.position.y = .33; animCat(catF, T, cat.ride ? 0 : cat.v / 2, cat.run); if (V) poseVac(T, dt);
  if (O.st === 'caught') catF.legs.forEach((l, i) => l.rotation.x = Math.sin(T * 22 + i) * .8);
  stack.rotation.z = Math.sin(T * 7) * .05 * Math.min(1, cat.v); stack.children.forEach(m => { m.userData.sq = Math.max(0, (m.userData.sq || 0) - dt * 4); const q = Math.sin(m.userData.sq * Math.PI) * .4; m.scale.set(.85 * (1 + q), .85 * (1 - q * .6), .85 * (1 + q)) });
  catF.ears.forEach((e, i) => e.rotation.x = awake ? -.45 : Math.sin(T * 3 + i * 2) * .05);
  kits.forEach((f, i) => { const r = S.fed[i] / S.needs[i], s = lerp(.5, .82, r); f.g.scale.setScalar(lerp(f.g.scale.x, s, .1)); f.hop = Math.max(0, (f.hop || 0) - dt * 2.4); animCat(f, T + i * 1.3, 0, false); const wait = slot() === i && S.bag.length; f.g.position.y = .12 + Math.sin(f.hop * Math.PI) * .5 + (wait ? Math.abs(Math.sin(T * 7)) * .12 : 0); f.g.rotation.y = angTo(f.g.rotation.y, Math.atan2(cat.x - f.g.position.x, cat.z - f.g.position.z), dt * 4); const full = r >= 1; if (full) f.eyes.forEach(e => e.scale.y = .13); f.mouth.scale.y = slot() === i && !full ? .03 + Math.abs(Math.sin(T * 5)) * .04 : .02 });
  /* 주인 자세 */
  const nap = O.st === 'sleep', sit = nap && O.x === SEAT.x && O.z === SEAT.z, up = O.st === 'wake' ? (S.kind === 'walk' ? 1 : clamp((O.t - .2) * 2, 0, 1)) : sit ? 0 : 1, w = O.v > 0 ? 1 : 0, a = T * (O.st === 'chase' ? 13 : 7);
  own.g.position.set(O.x, lerp(.12, 0, up), O.z); own.g.rotation.y = O.a; own.g.rotation.x = lerp(own.g.rotation.x, O.stun > .4 ? 1.35 : 0, 1 - Math.exp(-dt * 12)); own.shut.visible = nap || O.st === 'back'; own.open.visible = !own.shut.visible;
  own.legs.forEach((l, i) => l.rotation.x = lerp(-1.35, Math.sin(a + i * Math.PI) * .7 * w, up)); own.b.position.y = Math.abs(Math.sin(a)) * .08 * w + (sit ? 0 : 0); own.b.position.z = lerp(-.25, 0, up);
  const br = sit ? Math.sin(T * 1.9) : 0; own.h.rotation.set(sit ? .28 + br * .05 : 0, 0, sit ? .2 + (S.noise > config.warn ? Math.sin(T * 16) * .07 : 0) : Math.sin(a) * .05 * w); own.mouth.scale.set(.1, sit ? .05 + (br + 1) * .035 : O.st === 'chase' || O.st === 'wake' ? .12 : .04, .05);
  own.broom.visible = O.st === 'chase' || O.st === 'wake'; own.arms[0].rotation.x = O.st === 'chase' ? -1.4 + Math.sin(a) * .3 : Math.sin(a) * .5 * w; own.arms[1].rotation.x = O.st === 'chase' ? -.5 + Math.sin(T * 9) * .5 : own.broom.visible ? -.8 : -Math.sin(a) * .5 * w; own.arms.forEach((q, i) => q.rotation.z = (i ? 1 : -1) * (sit ? .1 : .25));
  if (O.st === 'caught') own.arms.forEach(q => q.rotation.x = -1.9); if (nap && !sit) own.arms.forEach((q, i) => q.rotation.x = -1.5 + Math.sin(T * 2 + i) * .08); poseFx(dt); if (sit) own.b.scale.y = 1 + br * .02; else own.b.scale.y = 1;
  /* 불빛, 새벽 */
  const on = ['wake', 'chase', 'caught'].includes(O.st) || (O.st === 'back' && O.t < 1.5); S.light = lerp(S.light, on ? 1 : 0, 1 - Math.exp(-dt * 9)); const dawn = ready ? 0 : clamp((S.t / config.night - .6) / .4, 0, 1);
  const dk = S.kind === 'dark' && !ready ? 1 : 0, bl = calm ? S.bolt * .3 : S.bolt * S.bolt; roomL.intensity = S.light * .85 * (1 - dk); hemi.intensity = (.85 + S.light * .15 * (1 - dk) + dawn * .15) * (1 - dk * .72) + bl * .7; moon.intensity = .85 * (1 - dk * .62); fridgeL.intensity = 1.05 * (1 - dk * .8); hemi.color.lerpColors(C1, C2, dawn).lerp(C3, S.light * .5); moon.color.lerpColors(M1, M2, dawn); scene.userData.beam.material.opacity = .3 * (1 - S.light * .7); scene.userData.beam.material.color.copy(moon.color); scene.userData.shade.material.emissiveIntensity = .12 + S.light * .9; homeL.intensity = 1.1 + dk * .5 + Math.sin(T * 3) * .06;
  /* 간식 */
  spots.forEach((s, i) => { s.pop = Math.min(1, s.pop + dt * 2.5); s.m.visible = s.on; if (s.k === 'gold') s.g.visible = s.on; const n = cat.near?.spot === s, q = s.pop < 1 ? Math.sin(s.pop * 2.2) * 1.2 : 1; s.m.scale.setScalar(q * (n ? 1.2 : 1)); s.m.position.y = .1 + (n ? .12 : 0) + Math.sin(T * 3 + i) * .035; s.m.rotation.y = T * (s.k === 'gold' ? 1.6 : .5) + i });
  homeRing.material.opacity = S.bag.length ? .5 + Math.sin(T * 5) * .3 : 0; hideRings.forEach((r, i) => r.material.opacity = cat.hide >= 0 ? 0 : (O.st === 'chase' || O.st === 'wake') ? .5 + Math.sin(T * 8) * .3 : cat.near?.hide === i ? .7 : .16);
  hides.forEach((h, i) => { const k = cat.hide === i ? 1 : 0; h.g.scale.y = 1 + Math.sin(T * 9) * .018 * k; h.peek.scale.y = 1.2 * ((T * .4) % 1 < .05 ? .1 : 1) });
  const under = Math.abs(cat.x - 1) < 2.5 && cat.z > -3.2 && cat.z < .9; tableTop.forEach(m => m.opacity = lerp(m.opacity, under ? .28 : 1, .15));
  puffs.forEach(p => { const l = p.userData.l = Math.max(0, p.userData.l - dt * 2.4); p.material.opacity = l * .55; p.scale.setScalar(.08 + (1 - l) * .2); p.position.y = .12 + (1 - l) * .25 });
  /* 카메라 */
  const port = innerWidth / innerHeight < .8, asp = innerWidth / innerHeight; let dist = port ? 19 : asp < 1.2 ? 17 : 15.5, pit = port ? 1.02 : .9, lx, lz;
  if (ready) { lx = home.x + (port ? .2 : 3.1) * home.s; lz = home.z - .4; dist = port ? 11.5 : 8.5; pit = .55 } else { lx = clamp(cat.x + cat.vx * .25, port ? -7 : -4.2, port ? 7 : 4.2); lz = clamp(cat.z + cat.vz * .2 + (port ? .6 : -.1), -4, 4) }
  const e = 1 - Math.exp(-dt * (ready ? 9 : 4.5)); look.x = lerp(look.x, lx, e); look.z = lerp(look.z, lz, e); look.d = lerp(look.d ?? dist, dist, e * .6); look.p = lerp(look.p ?? pit, pit, e * .6); const sh = calm ? 0 : S.shake * S.shake * .35 * config.shake * OPT.k / 100;
  S.zoom *= Math.exp(-dt * 3.5); const dz = look.d * (1 - (calm ? 0 : S.zoom * .13 * OPT.k / 100)); cam.position.set(look.x + Math.sin(T * 61) * sh, Math.sin(look.p) * dz + Math.sin(T * 53) * sh, look.z + Math.cos(look.p) * dz); cam.lookAt(look.x, ready ? .75 : .3, look.z);
}
function poseVac(T, dt) {
  const g = V.g, dock = V.st === 'dock'; g.position.set(V.x, Math.sin(T * 30) * .006 * (V.v > 0), V.z); g.rotation.y = V.a; V.brush.rotation.y = T * 12; V.eyes.forEach(e => e.scale.y = dock ? .02 : V.wait > 0 ? .035 : (T * .3) % 1 < .04 ? .01 : .08);
  V.beam.visible = V.st === 'roam' || V.st === 'back'; V.beam.material.opacity = .28 + Math.sin(T * 5) * .08; V.ring.material.opacity = cat.near?.vac ? .9 : V.st === 'roam' ? .3 : 0; V.led.material = M(V.st === 'ride' ? (V.bat < 2 && Math.sin(T * 20) > 0 ? '#ff6f91' : '#7dffcf') : dock ? '#ffcf5c' : '#7dffcf', .9);
  const R = ROOMS[1], f = .5 + .5 * Math.sin(T * 2.1) * Math.sin(T * 5.3); R.tv.material.opacity = (.2 + f * .1) * (1 - S.light * .8); R.tv.material.color.setHSL(.56 + Math.sin(T * .7) * .08, .6, .6); R.bulbs.forEach((b, i) => b.scale.setScalar(b.userData.r * (Math.sin(T * 2.4 + i * 2.1) > 0 ? 1.25 : .8)));
}
const C1 = C('#a9b4ff'), C2 = C('#ffd9c9'), C3 = C('#fff0d0'), M1 = C('#c9d6ff'), M2 = C('#ffb98a');

/* ───────── HUD ───────── */
const FACE = {
  sleep: '<circle cx="20" cy="21" r="16" fill="#ffd2b0"/><path d="M4 16C8 2 32 2 36 16z" fill="#8b7be8"/><path d="M10 22q3 3 6 0M24 22q3 3 6 0" fill="none" stroke="#3a2a4f" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="20" cy="30" rx="3" ry="2.4" fill="#a83a52"/>',
  warn: '<circle cx="20" cy="21" r="16" fill="#ffd2b0"/><path d="M4 16C8 2 32 2 36 16z" fill="#8b7be8"/><path d="M10 22q3 3 6 0" fill="none" stroke="#3a2a4f" stroke-width="2.4" stroke-linecap="round"/><circle cx="27" cy="22" r="3.4" fill="#fff"/><circle cx="27" cy="22" r="1.7" fill="#3a2a4f"/><path d="M16 31h8" stroke="#a83a52" stroke-width="2.4" stroke-linecap="round"/>',
  awake: '<circle cx="20" cy="21" r="16" fill="#ffb3a1"/><path d="M4 16C8 2 32 2 36 16z" fill="#8b7be8"/><circle cx="13" cy="22" r="3.6" fill="#fff"/><circle cx="27" cy="22" r="3.6" fill="#fff"/><circle cx="13" cy="22" r="1.8" fill="#3a2a4f"/><circle cx="27" cy="22" r="1.8" fill="#3a2a4f"/><path d="M9 17l7 2M31 17l-7 2" stroke="#3a2a4f" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="20" cy="31" rx="5" ry="3.6" fill="#a83a52"/>' };
const kc = ['#f7f2ff', '#8f96bd', '#5a4668'];
$('kits').innerHTML = kc.map((c, i) => `<div class="kit pill" id="k${i}"><svg viewBox="0 0 40 34"><path d="M5 3l9 7h12l9-7-1 17c0 8-6 13-14 13S6 28 6 20z" fill="${c}" stroke="#3a2a4f" stroke-width="2"/><g fill="${i > 1 ? '#fff' : '#3a2a4f'}"><circle cx="14" cy="19" r="2.4"/><circle cx="26" cy="19" r="2.4"/></g><path d="M18 24h4l-2 2z" fill="#ff7d95"/></svg><small></small><div class="bar"><i></i></div></div>`).join('');
let hk = ''; const setT = (e, t) => { if (e.textContent !== t) e.textContent = t };
function hud() {
  const m = O.st === 'sleep' ? (S.noise > config.warn ? 'warn' : 'sleep') : O.st === 'back' ? 'warn' : 'awake', cur = slot();
  if (m !== hk) { hk = m; $('face').innerHTML = FACE[m]; $('noise').className = 'pill ' + (m === 'sleep' ? '' : m) } $('noise').classList.toggle('masked', S.mask > 0 && O.st === 'sleep'); { const g = $('gloom'), on = S.kind === 'dark'; g.hidden = !on; if (on) { const [x, y] = scr(cat.x, .5, cat.z); g.style.background = `radial-gradient(circle at ${x | 0}px ${y | 0}px,transparent ${Math.min(innerWidth, innerHeight) * .24 | 0}px,#120c28c4 ${Math.min(innerWidth, innerHeight) * .62 | 0}px)` } } $('vig').style.opacity = O.st === 'chase' && S.freeze <= 0 && cat.hide < 0 ? clamp(1.1 - hyp(cat.x - O.x, cat.z - O.z) / 6, 0, .8) : 0;
  setT($('nt'), O.st === 'back' ? '졸려서 돌아가는 중' : S.mask > 0 && m !== 'awake' ? '천둥 소리에 안 들려요!' : { sleep: S.kind === 'walk' ? '자면서 걷는 중' : '쿨쿨 자는 중', warn: '뒤척뒤척… 멈춰!', awake: '주인이 깼다!' }[m]); $('nb').style.width = S.noise + '%';
  for (let i = 0; i < 3; i++) { const e = $('k' + i), f = S.fed[i] >= S.needs[i]; { const c = 'kit pill' + (f ? ' full' : i === cur ? ' now' : ''); if (e.dataset.c !== c) { e.dataset.c = c; e.className = c } } setT(e.querySelector('small'), f ? '꿀잠' : `${S.fed[i]}/${S.needs[i]}`); e.querySelector('i').style.width = S.fed[i] / S.needs[i] * 100 + '%' }
  const mn = Math.floor(clamp(S.t / config.night, 0, 1) * 360 / 10) * 10, h = Math.floor(mn / 60); setT($('clk'), `${h || 12}:${String(mn % 60).padStart(2, '0')}`); setT($('ngt'), S.t > config.night * .8 ? '곧 해 떠요' : nightName(S.night)); $('clock').classList.toggle('late', S.t > config.night * .8);
  const full = S.bag.length >= S.cap; setT($('bag'), S.bag.length ? `간식 ${S.bag.length}/${S.cap}${full ? ' 꽉 참!' : S.bag.length > 2 ? ' 덤 받아요!' : ''}` : `빈 등 0/${S.cap}`); if (cat.ride) setT($('bag'), `배터리 ${Math.ceil(V.bat)}초${S.bag.length ? ' · 간식 ' + S.bag.length : ''}`);
  const a = $('act'), n = cat.near; setT(a, cat.hide >= 0 ? '나가기' : n?.off ? '내리기' : n?.vac ? '타기' : n?.hide !== undefined ? '숨기' : '집기'); a.classList.toggle('can', cat.hide >= 0 || !!n);
  if (!$('say').hidden) { const [x, y] = scr(O.x, 3.1, O.z); $('say').style.left = clamp(x, 90, innerWidth - 90) + 'px'; $('say').style.top = clamp(y, 150, innerHeight - 60) + 'px' }
  edge($('eo'), O.x, O.z, O.st !== 'sleep' || (S.kind === 'walk' && S.t > 3)); edge($('eh'), home.x, home.z, S.bag.length > 0);
}
function edge(e, x, z, show) { const [a, b] = scr(x, .8, z), p = 34, t = 150, B = innerHeight - 150, off = a < 0 || a > innerWidth || b < 90 || b > innerHeight - 10; e.hidden = !(show && off && S.phase === 'playing'); if (e.hidden) return; const X = clamp(a, p + 8, innerWidth - p - 8), Y = clamp(b, t, B); e.style.left = X + 'px'; e.style.top = Y + 'px'; e.style.setProperty('--a', Math.atan2(a - X || a - innerWidth / 2, -(b - Y || 0)) + 'rad') }
function tutorial(dt) {
  if (sayT > 0 && (sayT -= dt) <= 0) say('');
  if (tipT < 90) { if ((tipT -= dt) <= 0) tip('', 99); return }
  const go = touch ? '왼쪽을 살짝 밀면 살금살금, 끝까지 밀면 달리기' : '방향키로 살금살금, Shift를 누르면 달리기';
  if (S.tut === 0) { tip(go); if (hyp(cat.x - home.x, cat.z - home.z) > 2.6) S.tut = 1 }
  else if (S.tut === 1) tip(touch ? '반짝이는 간식 옆에서 ‘집기’!' : '간식 옆에서 스페이스로 집기!');
  else if (S.tut === 2) tip(S.bag.length < 3 ? '하나 더? 많이 들면 느려지지만, 세 개면 덤을 받아요' : '방석으로 돌아가요!');
  else if (S.tut === 3) { S.tut = 9; tip(ROOMS[S.room].hint, 4) }
}

/* ───────── 조작 ───────── */
const keys = new Set(), clearKeys = () => { keys.clear(); joy.id = null; joy.x = joy.y = 0; knob() };
const KM = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ShiftLeft: 'run', ShiftRight: 'run' };
const joy = { id: null, x: 0, y: 0, ox: 0, oy: 0 };
function knob() { $('joy').firstElementChild.style.transform = `translate(${joy.x * 52}px,${joy.y * 52}px)`; if (joy.id === null) { $('joy').style.cssText = `left:100px;top:${innerHeight - 110}px;opacity:.6` } }
function read() { if (joy.id !== null) { const m = hyp(joy.x, joy.y); input.m = m < .15 ? 0 : m > .8 ? 1 : Math.min(.5, m * .8); input.x = m ? joy.x / m : 0; input.z = m ? joy.y / m : 0; return } if (S.bot) return; const x = keys.has('r') - keys.has('l'), z = keys.has('d') - keys.has('u'), m = hyp(x, z); input.m = m ? (keys.has('run') ? 1 : .5) : 0; input.x = m ? x / m : 0; input.z = m ? z / m : 0 }
addEventListener('keydown', e => { if (e.code in KM) { keys.add(KM[e.code]); if (S.phase === 'playing') e.preventDefault() } if (e.repeat) return; if (S.phase === 'playing' && (e.code === 'Space' || e.code === 'KeyE')) { e.preventDefault(); act() } if ((e.code === 'Escape' || e.code === 'KeyP') && !$('set').hidden) $('setok').click(); else if (e.code === 'Escape' || e.code === 'KeyP') pause(S.phase === 'playing'); if (S.phase === 'upgrade' && /^Digit[123]$/.test(e.code)) pick(Object.keys(PICK)[e.code[5] - 1]) });
addEventListener('keyup', e => keys.delete(KM[e.code]));
$('c').addEventListener('pointerdown', e => { if (S.phase !== 'playing' || joy.id !== null || (e.pointerType === 'mouse' && !touch)) return; joy.id = e.pointerId; joy.ox = clamp(e.clientX, 70, innerWidth - 70); joy.oy = clamp(e.clientY, 70, innerHeight - 70); joy.x = joy.y = 0; $('joy').style.cssText = `left:${joy.ox}px;top:${joy.oy}px;opacity:1`; knob() });
addEventListener('pointermove', e => { if (e.pointerId !== joy.id) return; let x = (e.clientX - joy.ox) / 52, y = (e.clientY - joy.oy) / 52, m = hyp(x, y); if (m > 1) { x /= m; y /= m } joy.x = x; joy.y = y; knob() });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; knob() } });
$('act').addEventListener('pointerdown', e => { e.preventDefault(); act() }); $('act').addEventListener('click', e => { if (e.detail === 0 && e.pointerType === '') act() });
function pause(b) { if (b && S.phase === 'playing') { S.phase = 'paused'; $('paused').hidden = false; clearKeys() } else if (!b && S.phase === 'paused') { S.phase = 'playing'; $('paused').hidden = true; clearKeys() } }
addEventListener('blur', () => { clearKeys(); pause(true) }); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); clearKeys() } snd.sleep(document.hidden) });
addEventListener('contextmenu', e => e.preventDefault());
const muteIcon = () => { $('mute').innerHTML = `<svg viewBox="0 0 24 24" fill="#3a2a4f"><path d="M3 9h4l6-5v16l-6-5H3z"/>${snd.on ? '<path d="M16 8c2 2 2 6 0 8M18.500 5c4 4 4 10 0 14" fill="none" stroke="#3a2a4f" stroke-width="2.200" stroke-linecap="round"/>' : '<path d="M16 9l6 6M22 9l-6 6" stroke="#ff6f91" stroke-width="2.600" stroke-linecap="round"/>'}</svg>`; $('mute').setAttribute('aria-label', snd.on ? '소리 끄기' : '소리 켜기') };
$('mute').onclick = () => { snd.toggle(); muteIcon(); $('mute').blur() }; $('pauseb').onclick = () => { $('pauseb').blur(); pause(true) }; $('resume').onclick = () => { snd.init(); pause(false) };
const nextN = () => { const q = store.get('snack-next', null); return q && q.n > 1 && q.n < 1000 ? q : null };
$('start').onclick = () => { snd.init(); snd.play('meow'); reset(S.resume || nextN()?.n || 1) }; $('fresh').onclick = () => { snd.init(); snd.play('meow'); reset(1) };
function title() { S.phase = 'ready'; S.kind = 'calm'; S.mask = S.bolt = S.freeze = S.light = 0; S.bag = []; S.fed = [0, 0, 0]; stack.clear(); say(''); tip(''); cat.hide = -1; cat.ride = false; if (V) Object.assign(V, { x: V.dock.x, z: V.dock.z, a: V.dock.a, st: 'dock', t: 3, bat: 0 }); $('fade').style.opacity = $('vig').style.opacity = 0; $('gloom').hidden = true; $('intro').className = ''; $('hud').classList.remove('on'); ['up', 'end', 'paused', 'set'].forEach(i => $(i).hidden = true); $('title').hidden = false; titleText(); showRoom(nextN()?.r ? 1 : S.room && !nextN() ? S.room : 0) }
function titleText() { const q = nextN(), a = store.get('snack-stars', [0, 0]); $('start').textContent = q ? nightName(q.n) + ' 이어서' : '살금살금 시작'; $('fresh').hidden = !q; [0, 1].forEach(i => $('r' + i).innerHTML = ROOMS[i].name + `<span class="stars">${starRow(a[i] | 0)}</span>`) }
let setFrom = 'title'; function openSet(from) { setFrom = from; $(from).hidden = true; $('set').hidden = false; for (const [i, k] of [['vm', 'm'], ['vs', 's'], ['vk', 'k']]) { $(i).value = OPT[k]; $(i).oninput = () => { OPT[k] = +$(i).value; snd.init(); snd.vol(); store.set('snack-set', OPT) }; $(i).onchange = () => { if (k === 's') snd.play('grab'); if (k === 'k') S.shake = .7 } } $('setok').focus({ preventScroll: true }) }
$('opt').onclick = () => openSet('title'); $('opt2').onclick = () => openSet('paused'); $('setok').onclick = () => { $('set').hidden = true; $(setFrom).hidden = false; snd.play('ui') }; $('toT').onclick = $('toT2').onclick = title; $('retry').onclick = () => reset(S.night);
const showRoom = i => { load(i); store.set('snack-room', i); [0, 1].forEach(k => $('r' + k).setAttribute('aria-pressed', k === i)) }; $('r0').onclick = () => showRoom(0); $('r1').onclick = () => showRoom(1); $('next').onclick = () => { snd.init(); { const w = S.phase === 'win'; reset(S.night + (w ? 1 : 0), w ? 1 - S.room : S.room) } }; $('again').onclick = () => reset(S.night);
$('picks').onclick = e => { const b = e.target.closest('button'); if (b && performance.now() > S.pickAt) pick(b.dataset.k) };
$('how').textContent = (touch ? '왼쪽 밀기: 이동 · 오른쪽 버튼: 집기, 숨기' : '방향키 이동 · Shift 달리기 · 스페이스 집기, 숨기') + (store.get('snack-best', 0) ? ` · 최고 기록: ${nightName(store.get('snack-best', 0))}` : '');
$('joy').hidden = !touch;

function size() { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); knob() }
addEventListener('resize', size); size(); muteIcon();
showRoom(nextN() ? nextN().r : store.get('snack-room', 0) ? 1 : 0); titleText();
{ const vis = ROOMS.map(r => r.g.visible); ROOMS.forEach(r => r.g.visible = true); renderer.compile(scene, cam); ROOMS.forEach((r, i) => r.g.visible = vis[i]) } // 첫 장면이 끊기지 않게 미리 준비
let last = performance.now(), slowN = 0, seenN = 0, ratio = Math.min(devicePixelRatio || 1, 1.75);
const oops = () => { S.phase = 'err'; ['title', 'up', 'end', 'paused', 'set'].forEach(i => $(i).hidden = true); $('hud').classList.remove('on'); $('err').hidden = false };
function frame(now) { try { tick(now) } catch (e) { console.error(e); oops(); return } requestAnimationFrame(frame) }
function tick(now) { if (S.manual) return; const raw = now - last, dt = Math.min(.05, raw / 1000); last = now; if (S.phase === 'playing' && raw < 250) { seenN++; if (raw > 22) slowN++; if (seenN >= 90) { if (slowN > 45 && ratio > .7) { ratio = Math.max(.7, ratio - .25); renderer.setPixelRatio(ratio); size() } slowN = seenN = 0 } } tickAll(dt); renderer.render(scene, cam) }
let acc = 0;
function tickAll(dt) { read(); if (S.phase === 'playing') { acc += dt; while (acc >= 1 / 120 && S.phase === 'playing') { acc -= 1 / 120; update(1 / 120) } } pose(S.phase === 'paused' || S.phase === 'upgrade' ? 0 : dt); if (S.phase !== 'ready') { hud(); if (S.phase === 'playing') tutorial(dt) } }
requestAnimationFrame(frame);
window.claude?.hot?.snapshot?.(() => ({ night: S.night, room: S.room })); window.claude?.hot?.ready?.(d => { if (d?.room !== undefined) showRoom(d.room ? 1 : 0); if (d?.night > 1) { S.resume = d.night; $('start').textContent = nightName(d.night) + '부터 이어 하기' } });

/* 검사용 */
window.__omGame = {
  S, O, cat, input, config, get spots() { return spots }, get home() { return home }, get V() { return V }, get hides() { return hides }, get props() { return props }, showRoom, reset, cam, scene, act, pick, tickAll, route, draw: () => renderer.render(scene, cam), info: () => renderer.info.render,
  getState: () => ({ phase: S.phase === 'upgrade' || S.phase === 'paused' ? 'playing' : S.phase, result: S.phase === 'win' ? 'win' : S.phase === 'loss' ? 'loss' : null, players: { 'player-1': { x: cat.x, y: cat.z } } }),
  getStats: () => ({ entities: spots.length + props.length + (V ? 6 : 5), tick: S.tick }),
  sendAction: a => { if (a === 'win') { S.phase = 'playing'; S.fed = [...S.needs]; finish(true) } if (a === 'lose') { S.phase = 'playing'; S.t = config.night; finish(false) } if (a === 'restart') reset(1) },
  runSelfTests: () => { const r = {}, was = S.room; for (const i of [0, 1]) { load(i); const n = ROOMS[i].name; r[n + ': 주인이 모든 간식까지 길을 찾는다'] = { pass: spots.every(s => { let x = STAND.x, z = STAND.z; for (let k = 0; k < 80; k++) { if (hyp(x - s.x, z - s.z) < 1.9) return true; const p = route(x, z, s.x, s.z); x = p.x; z = p.z } return false }) }; r[n + ': 간식이 가구에 막히지 않는다'] = { pass: spots.every(s => { const e = { x: s.x, z: s.z }; push(e, .32, solids); push(e, .3, OB.slice(solids.length + owns.length)); return hyp(e.x - s.x, e.z - s.z) < .9 }) } } { for (const i of [0, 1]) { load(i); const N = 90, ok = (a, b) => fits(-W + a * .2, -D + b * .2, .32), seen = new Set(), Q = [[Math.round((home.x + W) / .2), Math.round((home.z + D) / .2)]]; while (Q.length) { const [a, b] = Q.pop(), k = a * 1000 + b; if (a < 0 || b < 0 || a > N || b > 65 || seen.has(k) || !ok(a, b)) continue; seen.add(k); Q.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]) } const lost = []; for (let a = 0; a <= N; a++) for (let b = 0; b <= 65; b++) if (ok(a, b) && !seen.has(a * 1000 + b)) lost.push([-W + a * .2, -D + b * .2].map(q => +q.toFixed(1))); r[ROOMS[i].name + ': 고양이가 갇히는 틈이 없다'] = { pass: !lost.length, detail: JSON.stringify(lost.slice(0, 12)) }; r[ROOMS[i].name + ': 숨은 뒤 나올 자리가 있다'] = { pass: hides.every(h => fits(h.x + h.ex[0], h.z + h.ex[1], .3)), detail: hides.map(h => fits(h.x + h.ex[0], h.z + h.ex[1], .3)).join() } } } load(was); return r },
};
}
