// 소리: 백색소음 14가지와 효과음을 모두 브라우저에서 합성
const NOISES = { white: '화이트 노이즈', pink: '핑크 노이즈', brown: '브라운 노이즈', rain: '빗소리', wave: '파도', stream: '시냇물', wind: '바람', bird: '새소리', cricket: '풀벌레', fire: '모닥불', breezeChime: '풍경 소리', savanna: '사바나 초원', bells: '썰매 방울', space: '우주 울림' };
const Snd = (() => {
  let ac, master, fxBus, bufs = {}, live = {};
  const mk = (sec, f) => { const b = ac.createBuffer(1, ac.sampleRate * sec, ac.sampleRate), d = b.getChannelData(0); f(d); // 이음매를 부드럽게
    const n = ac.sampleRate * .25 | 0, L = d.length; for (let i = 0; i < n; i++) d[L - n + i] = d[L - n + i] * (1 - i / n) + d[i] * (i / n); return b; };
  const init = () => {
    if (ac) { ac.resume(); return ac; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
    ac = new A(); master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination); fxBus = ac.createGain(); fxBus.connect(ac.destination);
    bufs.white = mk(5, d => { for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * .5; });
    bufs.pink = mk(6, d => { let a = 0, b = 0, c = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; a = .99765 * a + w * .099; b = .963 * b + w * .2965; c = .57 * c + w * 1.0527; d[i] = (a + b + c + w * .1848) * .13; } });
    bufs.brown = mk(7, d => { let l = 0; for (let i = 0; i < d.length; i++) { l = (l + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.2; } });
    return ac;
  };
  const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
  const filt = (type, f, q, to) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
  const lfo = (param, rate, depth, bag) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = rate; g.gain.value = depth; o.connect(g); g.connect(param); o.start(); bag.push(o); };
  const loop = (b, to, bag, rate = 1) => { const s = ac.createBufferSource(); s.buffer = bufs[b]; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(0, Math.random() * 3); bag.push(s); };
  const ping = (to, f, t0, dur, v, type = 'sine', f2) => { const t = ac.currentTime + t0, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + Math.min(.02, dur * .3)); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(to); o.start(t); o.stop(t + dur + .05); };
  const burst = (to, t0, dur, v, f, q = 1) => { const t = ac.currentTime + t0, s = ac.createBufferSource(), g = ac.createGain(); s.buffer = bufs.white; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(filt('bandpass', f, q, g)); g.connect(to); s.start(t, Math.random() * 4); s.stop(t + dur + .02); };
  const every = (bag, a, b, f) => { let id; const go = () => { id = setTimeout(() => { if (ac.state === 'running') f(); go(); }, 1000 * (a + Math.random() * (b - a))); }; go(); bag.push({ stop: () => clearTimeout(id) }); };
  const chirp = o => { const f = 2400 + Math.random() * 1900, n = 2 + Math.random() * 4 | 0; for (let i = 0; i < n; i++) ping(o, f * (1 + Math.random() * .12), i * .13, .1, .11, 'sine', f * (Math.random() > .5 ? 1.35 : .78)); };
  const cricket = (o, f = 4300) => { for (let i = 0; i < 7; i++) ping(o, f, i * .045, .036, .05, 'triangle'); };
  const REC = {
    white: (o, b) => loop('white', gain(.5, o), b), pink: (o, b) => loop('pink', gain(1, o), b), brown: (o, b) => loop('brown', gain(1.2, o), b),
    rain: (o, b) => { loop('pink', filt('highpass', 700, .4, gain(1.1, o)), b); loop('brown', gain(.35, o), b); every(b, .03, .14, () => burst(o, 0, .035, .12, 2500 + Math.random() * 3500, 5)); },
    wave: (o, b) => { const g = gain(.45, o); lfo(g.gain, .09, .4, b); loop('brown', g, b); const h = gain(.13, o); lfo(h.gain, .09, .12, b); loop('white', filt('lowpass', 1900, .3, h), b); },
    stream: (o, b) => { const f = filt('bandpass', 900, .8, gain(.9, o)); lfo(f.frequency, .43, 260, b); loop('pink', f, b); every(b, .06, .22, () => { const q = 500 + Math.random() * 900; ping(o, q, 0, .07, .05, 'sine', q * 1.7); }); },
    wind: (o, b) => { const g = gain(.8, o), f = filt('lowpass', 520, 2.4, g); lfo(f.frequency, .07, 290, b); lfo(g.gain, .11, .4, b); loop('pink', f, b); },
    bird: (o, b) => { loop('pink', filt('lowpass', 500, .3, gain(.15, o)), b); every(b, .7, 3.2, () => chirp(o)); every(b, 4, 9, () => { ping(o, 780, 0, .3, .12, 'sine', 740); ping(o, 620, .38, .45, .12, 'sine', 600); }); },
    cricket: (o, b) => { loop('pink', filt('lowpass', 420, .3, gain(.12, o)), b); every(b, .5, .9, () => cricket(o)); every(b, .8, 1.7, () => cricket(o, 3650)); },
    fire: (o, b) => { loop('brown', filt('lowpass', 420, .5, gain(.7, o)), b); every(b, .03, .3, () => burst(o, 0, .012 + Math.random() * .04, .12 + Math.random() * .4, 1200 + Math.random() * 3200, 2)); },
    breezeChime: (o, b) => { loop('pink', filt('lowpass', 450, .3, gain(.18, o)), b); every(b, 1.2, 4.5, () => { const S = [1047, 1175, 1319, 1568, 1760, 2093]; for (let i = 0, n = 1 + Math.random() * 3 | 0; i < n; i++) { const f = S[Math.random() * 6 | 0]; ping(o, f, i * .19, 2.4, .1); ping(o, f * 2.76, i * .19, 1, .03); } }); },
    savanna: (o, b) => { loop('pink', filt('lowpass', 380, 1, gain(.4, o)), b); every(b, .6, 1.3, () => cricket(o, 3100)); every(b, 5, 12, () => { for (let i = 0; i < 4; i++) ping(o, 480, i * .24, .16, .08, 'sine', 420); }); every(b, 3, 8, () => chirp(o)); },
    bells: (o, b) => { loop('pink', filt('lowpass', 400, .3, gain(.08, o)), b); every(b, .38, .42, () => { for (const f of [4200, 5350, 6700, 7900]) ping(o, f * (1 + Math.random() * .02), 0, .16, .025, 'triangle'); }); },
    space: (o, b) => { [55, 82.6, 110.4, 165.2].forEach((f, i) => { const g = gain(.12, o), s = ac.createOscillator(); s.type = i ? 'sine' : 'triangle'; s.frequency.value = f; s.connect(g); s.start(); b.push(s); lfo(g.gain, .04 + i * .023, .09, b); }); const f = filt('bandpass', 420, 4, gain(.35, o)); lfo(f.frequency, .05, 220, b); loop('pink', f, b); every(b, 6, 13, () => ping(o, 880 * (1 + (Math.random() * 3 | 0) * .25), 0, 4, .035)); },
  };
  return {
    init, get ac() { return ac; }, NOISES,
    mix(on, vol, mix) { // 켜진 소리만 남기고 부드럽게 바꿈
      if (!ac) return;
      master.gain.setTargetAtTime(on ? (vol / 100) ** 1.4 * 1.5 : 0, ac.currentTime, .25);
      for (const k in live) if (!on || !(k in mix)) { const l = live[k]; delete live[k]; l.g.gain.setTargetAtTime(0, ac.currentTime, .2); setTimeout(() => { l.bag.forEach(s => { try { s.stop(); } catch (e) { } }); l.g.disconnect(); }, 1200); }
      if (on) for (const k in mix) { if (!live[k] && REC[k]) { const g = gain(0, master), bag = []; REC[k](g, bag); live[k] = { g, bag }; } live[k]?.g.gain.setTargetAtTime((mix[k] / 100) * 1.3, ac.currentTime, .25); }
    },
    fade(sec) { if (ac) master.gain.setTargetAtTime(0, ac.currentTime, sec / 3); },
    fx(name, vol) {
      if (!ac || !vol) return; const v = gain(vol / 100, fxBus), p = (...a) => ping(v, ...a);
      ({ pop: () => { p(520, 0, .13, .4, 'sine', 900); p(784, .11, .2, .3); }, found: () => [659, 784, 988, 1319].forEach((f, i) => p(f, i * .1, .35, .32, 'triangle')), rare: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => { p(f, i * .1, .6, .3, 'triangle'); p(f * 2, i * .1, .4, .08); }), shh: () => { burst(v, 0, .5, .5, 4200, .8); p(150, 0, .3, .5, 'sine', 80); }, leave: () => p(620, 0, .2, .25, 'sine', 260), happy: () => { p(660, 0, .15, .28); p(880, .12, .25, .28); }, tap: () => p(700, 0, .1, .3, 'sine', 1050), bell: () => { for (let k = 0; k < 3; k++) [880, 1320, 2217, 2960].forEach((f, i) => p(f, k * 1.1, 1.8 - i * .3, .38 / (i + 1))); }, win: () => [523, 523, 523, 698, 880, 1047].forEach((f, i) => p(f, [0, .13, .26, .4, .56, .72][i], .5, .35, 'triangle')), step: () => p(980, 0, .07, .22) })[name]?.();
    },
  };
})();
