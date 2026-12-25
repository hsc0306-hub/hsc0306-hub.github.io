/* 사진을 폰 안에서만 살펴보는 일꾼: 배경 지우기(U2-Netp) + 이름 맞히기(TinyCLIP) */
importScripts('ort.wasm.min.js');
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = new URL('./', self.location.href).href;
const V = 'nemone-ai-1', BIG = { 'eye.onnx': 41931975, 'cut.onnx': 4574861, 'ort-wasm-simd-threaded.wasm': 11246032 };
const total = Object.values(BIG).reduce((a, b) => a + b);
const got = {};
let last = -1;
const tell = () => { const p = Math.min(100, Math.floor(Object.values(got).reduce((a, b) => a + b, 0) / total * 100)); if (p !== last) postMessage({ pct: last = p }); };
async function big(name) {
  let cache = null;
  try { cache = await caches.open(V); const hit = await cache.match(name); if (hit) { const b = await hit.arrayBuffer(); if (b.byteLength === BIG[name]) { got[name] = BIG[name]; tell(); return b; } } } catch {}
  const r = await fetch(name);
  if (!r.ok) throw new Error(name + ' ' + r.status);
  const parts = [], rd = r.body.getReader(); let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; got[name] = Math.min(n, BIG[name]); tell(); }
  const blob = new Blob(parts);
  if (blob.size !== BIG[name]) throw new Error(name + ' size');
  try { await cache?.put(name, new Response(blob)); } catch {}
  return blob.arrayBuffer();
}
let cut, eye, L, vec;
const ready = (async () => {
  const [w, a, b, l, v] = await Promise.all([big('ort-wasm-simd-threaded.wasm'), big('eye.onnx'), big('cut.onnx'), fetch('labels.json').then(r => r.json()), fetch('labels.bin').then(r => r.arrayBuffer())]);
  ort.env.wasm.wasmBinary = w;
  const o = { executionProviders: ['wasm'] };
  cut = await ort.InferenceSession.create(b, o); eye = await ort.InferenceSession.create(a, o);
  L = l; vec = new Int8Array(v);
})();
ready.then(() => postMessage({ ready: 1 }), e => postMessage({ fail: String(e && e.message || e) }));
const norm = (px, n, mean, std, k) => { const o = new Float32Array(3 * n * n); for (let i = 0; i < n * n; i++) for (let c = 0; c < 3; c++) o[c * n * n + i] = (px[i * 4 + c] / k - mean[c]) / std[c]; return new ort.Tensor('float32', o, [1, 3, n, n]); };
async function mask(px) {
  let mx = 1; for (let i = 0; i < px.length; i++) if (i % 4 < 3 && px[i] > mx) mx = px[i];
  const r = await cut.run({ [cut.inputNames[0]]: norm(px, 320, [.485, .456, .406], [.229, .224, .225], mx) });
  const d = r[cut.outputNames[0]].data, o = new Float32Array(320 * 320); let a = 1e9, b = -1e9;
  for (let i = 0; i < o.length; i++) { if (d[i] < a) a = d[i]; if (d[i] > b) b = d[i]; }
  for (let i = 0; i < o.length; i++) o[i] = (d[i] - a) / (b - a + 1e-6);
  return o;
}
async function name(list) {
  const s = new Float32Array(512);
  for (const px of list) { const y = (await eye.run({ x: norm(px, 224, [.48145466, .4578275, .40821073], [.26862954, .26130258, .27577711], 255) })).y.data; const n = Math.hypot(...y); for (let i = 0; i < 512; i++) s[i] += y[i] / n; }
  const best = {};
  L.forEach((id, k) => { let d = 0, q = 0; for (let i = 0; i < 512; i++) { const v = vec[k * 512 + i]; d += v * s[i]; q += v * v; } d /= Math.sqrt(q); if (!(best[id] > d)) best[id] = d; });
  return Object.entries(best).sort((a, b) => b[1] - a[1]).slice(0, 6);
}
onmessage = async ({ data: { id, k, x } }) => { try { await ready; postMessage({ id, out: [k === 'mask' ? await mask(x[0]) : await name(x)] }); } catch (e) { postMessage({ id, err: String(e && e.message || e) }); } };
