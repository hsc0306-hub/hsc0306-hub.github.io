// 그림 친구: 사진에서 종이를 지우고 그림만 오려 냄. 이 기기의 IndexedDB에만 저장.
const DB = {
  open: () => DB.p ||= new Promise((ok, no) => { const r = indexedDB.open('shh-friends', 1); r.onupgradeneeded = () => r.result.createObjectStore('draw', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }),
  async run(mode, f) { const d = await DB.open(); return new Promise((ok, no) => { const t = d.transaction('draw', mode), r = f(t.objectStore('draw')); t.oncomplete = () => ok(r?.result); t.onerror = () => no(t.error); }); },
  all: () => DB.run('readonly', s => s.getAll()).catch(() => []), put: d => DB.run('readwrite', s => s.put(d)).catch(() => { }), del: id => DB.run('readwrite', s => s.delete(id)).catch(() => { }), clear: () => DB.run('readwrite', s => s.clear()).catch(() => { }),
};
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
async function shrink(file, max = 420) { // 원본을 작게 줄여 보관
  const u = URL.createObjectURL(file);
  try { const i = await loadImg(u), k = Math.min(1, max / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, i.naturalWidth * k | 0); c.height = Math.max(1, i.naturalHeight * k | 0); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .88); } finally { URL.revokeObjectURL(u); }
}
async function cutout(src, level = 50) { // level 0~100: 클수록 종이를 더 많이 지움
  const im = await loadImg(src), W = im.width, H = im.height, n = W * H, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const D = g.getImageData(0, 0, W, H), d = D.data;
  // 구역별 종이 밝기(그림자 보정): 24px 칸마다 밝은 쪽 값
  const B = 24, bw = Math.ceil(W / B), bh = Math.ceil(H / B), raw = new Float32Array(bw * bh), lum = new Float32Array(n), sat = new Float32Array(n);
  for (let i = 0; i < n; i++) { const r = d[i * 4], q = d[i * 4 + 1], b = d[i * 4 + 2]; lum[i] = r * .3 + q * .59 + b * .11; sat[i] = Math.max(r, q, b) - Math.min(r, q, b); }
  const all = Float32Array.from(lum).sort(), white = all[n * .85 | 0];
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const v = []; for (let j = y * B; j < Math.min(H, y * B + B); j += 2) for (let i = x * B; i < Math.min(W, x * B + B); i += 2) v.push(lum[j * W + i]); v.sort((a, b) => a - b); raw[y * bw + x] = v[v.length * .85 | 0]; }
  const bg = raw.map((_, k) => { const x = k % bw, y = k / bw | 0; let m = white * .6; for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) if (raw[(y + j) * bw + x + i] && x + i >= 0 && x + i < bw) m = Math.max(m, raw[(y + j) * bw + x + i]); return m; });
  const dl = 52 - level * .42, ds = 62 - level * .42, ink = new Uint8Array(n);
  for (let i = 0; i < n; i++) { const x = i % W, y = i / W | 0; if (bg[(y / B | 0) * bw + (x / B | 0)] - lum[i] > dl || sat[i] > ds) ink[i] = 1; }
  // 선을 조금 두껍게 해 틈을 막고 바깥에서부터 채움
  const grow = (a, r) => { let s = a; for (let k = 0; k < r; k++) { const o = s.slice(); for (let i = 0; i < n; i++) if (s[i]) { const x = i % W; if (x) o[i - 1] = 1; if (x < W - 1) o[i + 1] = 1; if (i >= W) o[i - W] = 1; if (i < n - W) o[i + W] = 1; } s = o; } return s; };
  const wall = grow(ink, 2); let out = new Uint8Array(n); const st = [];
  const push = i => { if (!out[i] && !wall[i]) { out[i] = 1; st.push(i); } };
  for (let x = 0; x < W; x++) { push(x); push(n - W + x); } for (let y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
  while (st.length) { const i = st.pop(), x = i % W; if (x) push(i - 1); if (x < W - 1) push(i + 1); if (i >= W) push(i - W); if (i < n - W) push(i + W); }
  out = grow(out, 1);
  // 작은 얼룩은 버리고 큰 덩어리만 남김
  const lab = new Int32Array(n), size = [0]; let id = 0;
  for (let s = 0; s < n; s++) if (!out[s] && !lab[s]) { id++; let c0 = 0; const q = [s]; lab[s] = id; while (q.length) { const i = q.pop(), x = i % W; c0++; for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < n && !out[j] && !lab[j]) { lab[j] = id; q.push(j); } } size.push(c0); }
  const big = Math.max(...size, 1); let x0 = W, x1 = 0, y0 = H, y1 = 0;
  for (let i = 0; i < n; i++) if (out[i] || size[lab[i]] < big * .004) d[i * 4 + 3] = 0; else { const x = i % W, y = i / W | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 - x0 < 8 || y1 - y0 < 8) return null;
  g.putImageData(D, 0, 0); const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext('2d').drawImage(c, -x0, -y0); return o.toDataURL('image/png');
}
