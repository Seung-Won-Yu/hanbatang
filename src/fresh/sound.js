// All sound is made here: a farmers' percussion band that grows with your spirits, and the noises of the night.
let ac, master, music, fx, noise, muted = false, next = 0, beat = 0, heat = 0, mood = 'menu', last = {};
export function wake() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return;
  ac = new AC();
  const squash = ac.createDynamicsCompressor();
  squash.threshold.value = -16; squash.ratio.value = 5; squash.attack.value = 0.004; squash.release.value = 0.18;
  master = ac.createGain(); master.gain.value = muted ? 0 : 0.8;
  music = ac.createGain(); music.gain.value = 0.34;
  fx = ac.createGain(); fx.gain.value = 0.62;
  music.connect(squash); fx.connect(squash); squash.connect(master); master.connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  next = ac.currentTime + 0.1;
  setInterval(tick, 90);
}
export function mute(v) { muted = v; if (master) master.gain.setTargetAtTime(v ? 0 : 0.8, ac.currentTime, 0.03); }
export function rest(v) { if (ac) v ? ac.suspend() : ac.resume(); }
// how high spirits run, 0..1, and where we are: menu, play, boss, late
export function scene(m, h = 0) { mood = m; heat += (h - heat) * 0.04; }

const hz = n => 440 * 2 ** ((n - 69) / 12);
function tone(out, at, f, len, vol, {type = 'sine', to, a = 0.004, cut, q = 0.7, cutTo} = {}) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, at);
  if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + len);
  g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + a); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  let end = o;
  if (cut) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.Q.value = q; l.frequency.setValueAtTime(cut, at); if (cutTo) l.frequency.exponentialRampToValueAtTime(cutTo, at + len); o.connect(l); end = l; }
  end.connect(g).connect(out); o.start(at); o.stop(at + len + 0.02);
}
function hiss(out, at, len, vol, {type = 'bandpass', f = 2000, to, q = 0.8, a = 0.002} = {}) {
  const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noise; s.loop = true; l.type = type; l.Q.value = q; l.frequency.setValueAtTime(f, at);
  if (to) l.frequency.exponentialRampToValueAtTime(to, at + len);
  g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + a); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  s.connect(l).connect(g).connect(out); s.start(at, Math.random() * 0.8); s.stop(at + len + 0.02);
}

// ---- the band. Each drum is a couple of oscillators and a breath of noise.
const kung = (o, t, v = 1) => { tone(o, t, 124, 0.34, 0.85 * v, {to: 62, a: 0.002}); tone(o, t, 210, 0.07, 0.25 * v, {to: 120}); hiss(o, t, 0.05, 0.10 * v, {f: 420}); };
const deok = (o, t, v = 1) => { tone(o, t, 760, 0.075, 0.26 * v, {type: 'triangle', to: 560, a: 0.001}); hiss(o, t, 0.05, 0.42 * v, {f: 2300, q: 1.1}); };
const buk = (o, t, v = 1) => { tone(o, t, 92, 0.5, 0.95 * v, {to: 48, a: 0.003}); hiss(o, t, 0.04, 0.16 * v, {f: 260}); };
const METAL = [1, 1.52, 2.14, 2.83, 3.61, 4.4];
const kkwaeng = (o, t, v = 1, open = true) => METAL.forEach((m, i) => tone(o, t, 640 * m * (1 + 0.004 * Math.sin(i * 9)), (open ? 0.30 : 0.07) / (1 + i * 0.3), 0.085 * v / (1 + i * 0.35), {type: i % 2 ? 'sine' : 'triangle', a: 0.001}));
const jing = (o, t, v = 1) => [1, 1.006, 1.98, 2.41, 3.02, 4.1].forEach((m, i) => tone(o, t, 146 * m, 3.2 / (1 + i * 0.4), 0.22 * v / (1 + i * 0.6), {a: 0.02}));
const pluck = (o, t, n, len, v = 1) => { const f = hz(n); tone(o, t, f, len, 0.20 * v, {type: 'triangle', cut: 2600, cutTo: 500, a: 0.002}); tone(o, t, f * 2.003, len * 0.4, 0.05 * v); hiss(o, t, 0.02, 0.05 * v, {f: 3000}); };
// The reed: nasal, slides into its note and shakes on the way out.
function reed(o, t, n, len, v = 1) {
  const a = ac.createOscillator(), w = ac.createOscillator(), wg = ac.createGain(), l = ac.createBiquadFilter(), g = ac.createGain(), f = hz(n);
  a.type = 'sawtooth'; a.frequency.setValueAtTime(f * 0.93, t); a.frequency.exponentialRampToValueAtTime(f, t + 0.06);
  w.frequency.value = 5.6; wg.gain.setValueAtTime(0, t); wg.gain.linearRampToValueAtTime(f * 0.022, t + len); w.connect(wg).connect(a.frequency);
  l.type = 'bandpass'; l.frequency.value = 1500; l.Q.value = 1.1;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.15 * v, t + 0.03); g.gain.setValueAtTime(0.15 * v, t + len * 0.75); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  a.connect(l).connect(g).connect(o); a.start(t); w.start(t); a.stop(t + len + 0.02); w.stop(t + len + 0.02);
}

// Rhythms, twelve strokes to the bar: D both hands, k the low skin, d the stick, r a light roll.
const JANGDAN = {
  menu: 'D..d..k..rrd' + 'k..d..k..rrd',                  // gutgeori, slow and swaying
  play: 'D..D..D.dkd.' + 'D..D..D.dkd.' + 'D.dkd.D.dkd.' + 'D..D..D.dkd.', // jajinmori
  boss: 'D.dkd.k.dkd.', late: 'D.dkdkD.dkdk',             // hwimori
};
const PACE = {menu: 58, play: 100, boss: 124, late: 136};
// Tunes on five notes (A C D E G). [stroke, note, strokes held]
const TUNE = [[0, 69, 5], [6, 72, 2], [8, 74, 4], [12, 76, 5], [18, 74, 2], [20, 72, 4], [24, 69, 3], [27, 67, 3], [30, 69, 6], [36, 64, 5], [42, 67, 2], [44, 69, 4],
  [48, 76, 5], [54, 79, 2], [56, 81, 4], [60, 79, 3], [63, 76, 3], [66, 74, 6], [72, 72, 2], [74, 74, 4], [78, 72, 2], [80, 69, 4], [84, 67, 5], [90, 69, 6]];
function tick() {
  if (ac.state !== 'running') return;
  const stroke = 60 / (PACE[mood] + (mood === 'play' ? heat * 16 : 0)) / 3;
  if (next < ac.currentTime - 0.3) next = ac.currentTime + 0.05;
  while (next < ac.currentTime + 0.24) { play(next, beat, stroke); next += stroke; beat++; }
}
function play(t, i, len) {
  const o = music, live = mood !== 'menu', h = live ? mood === 'play' ? heat : Math.max(0.6, heat) : 0, J = JANGDAN[mood], s = i % 12, c = J[i % J.length], v = s % 3 ? 0.62 : 0.85;
  // the hourglass drum never stops
  if (c === 'D') { kung(o, t, v); deok(o, t, v * 0.8); } else if (c === 'k') kung(o, t, v * 0.8); else if (c === 'd') deok(o, t, v * 0.75); else if (c === 'r') deok(o, t, 0.28);
  if (h > 0.16 && (s === 0 || s === 6 || h > 0.5 && s === 9)) buk(o, t, 0.55 + h * 0.3);
  if (h > 0.34 && (s % 3 === 0 || h > 0.6 && (s === 5 || s === 8 || s === 11))) kkwaeng(o, t, (s % 6 ? 0.5 : 0.8) * (0.45 + h * 0.45), s % 6 === 0);
  if (live ? i % 48 === 0 : i % 96 === 0) jing(o, t, live ? 0.5 + h * 0.4 : 0.4);
  // strings carry the tune while things are calm; the reed takes it over at full swing
  const up = mood === 'boss' ? -2 : mood === 'late' ? 3 : 0, loud = h > 0.55;
  for (const [at, n, hold] of TUNE) if (at === i % 96) {
    if (loud) reed(o, t, n + up + (h > 0.85 ? 12 : 0) - 12 * (n > 78 && h > 0.85), hold * len * 0.95, 0.75 + h * 0.3);
    if (!loud || at % 12 === 0) { pluck(o, t, n - 12 + up, hold * len * 1.6, live ? 0.85 : 1); if (at % 12 === 0) pluck(o, t, n - 24 + up, hold * len * 2, 0.8); }
  }
  if (!live && s === 9 && (i % 24) > 12) pluck(o, t, 64, len * 4, 0.4);
}

// ---- noises
const SCALE = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24];
let run = 0, runAt = 0;
export function hear(name, v = 0) {
  if (!ac || ac.state !== 'running' || muted) return;
  const t = ac.currentTime, gap = {hit: 0.045, fall: 0.05, orb: 0.028, puff: 0.05, splash: 0.05, fire: 0.07, coin: 0.04, blast: 0.05, rocket: 0.09, bolt: 0.08, rope: 0.14, tteok: 0.12, coins: 0.08, thorn: 0.08, grind: 0.3, fire: 0.07}[name] || 0;
  if (gap && t - (last[name] || -1) < gap) return;
  last[name] = t;
  const o = fx, r = 0.94 + Math.random() * 0.12;
  switch (name) {
    case 'hit': hiss(o, t, 0.045, 0.10, {f: 1500 * r}); break;
    case 'crit': tone(o, t, 1500 * r, 0.07, 0.10, {type: 'triangle', to: 700}); hiss(o, t, 0.06, 0.14, {f: 2600}); break;
    case 'fall': tone(o, t, 260 * r, 0.09, 0.16, {to: 90}); hiss(o, t, 0.08, 0.12, {f: 700 * r, to: 300}); break;
    case 'jump': tone(o, t, 260, 0.13, 0.16, {to: 560}); break;
    case 'hop': { const n = SCALE[Math.min(6, v)]; tone(o, t, 440 * 2 ** (n / 12), 0.2, 0.2, {type: 'triangle'}); deok(o, t, 0.6); break; }
    case 'land': hiss(o, t, 0.07, 0.10, {f: 420, to: 160}); tone(o, t, 150, 0.08, 0.18, {to: 70}); break;
    case 'full': [0, 0.07].forEach((d, i) => kkwaeng(o, t + d, 0.9 + i * 0.3, i > 0)); break;
    case 'thump': kung(o, t, 1.1); buk(o, t, 1); hiss(o, t, 0.5, 0.5, {f: 700, to: 90}); kkwaeng(o, t + 0.02, 1.3); break;
    case 'drum': buk(o, t, 0.8); break;
    case 'splash': hiss(o, t, 0.22, 0.16, {f: 900 * r, to: 2600}); tone(o, t, 300 * r, 0.14, 0.10, {to: 760}); break;
    case 'gong': jing(o, t, 1.6); [0, 0.09, 0.18, 0.36].forEach(d => kkwaeng(o, t + d, 1.1)); reed(o, t + 0.05, 81, 0.6, 1.1); break;
    case 'ground': buk(o, t, 0.7); deok(o, t + 0.09, 0.8); deok(o, t + 0.18, 0.8); break;
    case 'chant': kkwaeng(o, t, 0.9); kkwaeng(o, t + 0.12, 0.7, false); tone(o, t, 330 * 1.12 ** v, 0.22, 0.10, {type: 'sawtooth', to: 262 * 1.12 ** v, cut: 1400}); break;
    case 'lasso': tone(o, t, 220, 0.28, 0.28, {type: 'sawtooth', to: 880, cut: 1500}); hiss(o, t + 0.2, 0.12, 0.34, {f: 900, to: 300}); tone(o, t + 0.2, 140, 0.2, 0.5, {to: 50}); break;
    case 'crack': hiss(o, t, 0.09, 0.26, {f: 4200 * r, to: 1800}); tone(o, t, 1900 * r, 0.12, 0.09, {type: 'triangle', to: 1200}); break;
    case 'puff': tone(o, t, 210 * r, 0.09, 0.26, {to: 330}); hiss(o, t, 0.05, 0.10, {f: 700 * r}); break;
    case 'blast': hiss(o, t, 0.26, 0.26, {f: 600 * r, to: 130}); tone(o, t, 130, 0.22, 0.34, {to: 42}); break;
    case 'orb': run = t - runAt < 0.5 ? Math.min(run + 1, 10) : 0; runAt = t; tone(o, t, 660 * 2 ** (SCALE[run] / 12), 0.12, 0.075); tone(o, t, 1320 * 2 ** (SCALE[run] / 12), 0.07, 0.03); break;
    case 'coin': tone(o, t, 1320 * r, 0.08, 0.08, {type: 'triangle'}); tone(o, t + 0.05, 1980 * r, 0.16, 0.08, {type: 'triangle'}); break;
    case 'level': [0, 3, 7, 12].forEach((n, i) => pluck(o, t + i * 0.055, 69 + n, 0.5, 0.9)); jing(o, t, 0.4); break;
    case 'pick': deok(o, t, 0.8); kung(o, t + 0.08, 0.7); pluck(o, t + 0.08, 76, 0.3, 0.6); break;
    case 'open': tone(o, t, 330, 0.10, 0.22, {type: 'triangle', to: 180}); hiss(o, t, 0.12, 0.2, {f: 500, to: 1400}); [0, 5, 7, 12].forEach((n, i) => pluck(o, t + 0.12 + i * 0.07, 69 + n, 0.6, 0.8)); break;
    // The six ways one ghost takes the next. The faster they go, the higher they ring; `v` is how fast, 0..1.
    case 'rocket': hiss(o, t, 0.10, 0.10, {f: 1800 * r, to: 3600}); hiss(o, t + 0.2, 0.2, 0.17, {f: 560 * r * (1 + v), to: 150}); tone(o, t + 0.2, 120 * (1 + v * 0.6), 0.15, 0.20, {to: 46}); break;
    case 'bolt': hiss(o, t, 0.07, 0.19, {type: 'highpass', f: 3600 * r}); tone(o, t, 1700 * r * (1 + v * 0.7), 0.09, 0.08, {type: 'square', to: 240, cut: 3200}); break;
    case 'rope': tone(o, t, 170 * (1 + v * 0.7), 0.36, 0.11, {type: 'sawtooth', to: 420 * (1 + v * 0.7), cut: 1100}); deok(o, t + 0.5, 0.75); break;
    case 'tteok': kung(o, t, 0.30 + v * 0.12); hiss(o, t, 0.10, 0.11, {f: 300 * r * (1 + v), to: 110}); break;
    case 'coins': [0, 0.03].forEach((d, i) => tone(o, t + d, (1500 + i * 720) * r * (1 + v * 0.5), 0.10, 0.055, {type: 'triangle'})); break;
    case 'thorn': tone(o, t, 430 * r * (1 + v * 0.8), 0.06, 0.12, {type: 'triangle', to: 900 * (1 + v * 0.8)}); hiss(o, t, 0.05, 0.13, {f: 2300 * r}); break;
    case 'bell': [0, 0.06, 0.12].forEach((d, i) => tone(o, t + d, 2100 * (1 + i * 0.13) * r, 0.12, 0.05, {type: 'triangle'})); break;
    case 'grind': hiss(o, t, 0.5, 0.07, {f: 240, to: 330}); break;
    case 'fold': hiss(o, t, 0.20, 0.17, {f: 420, to: 3400}); tone(o, t, 330, 0.18, 0.08, {to: 990}); break;
    case 'knell': buk(o, t, 1.3); buk(o, t + 0.20, 0.9); buk(o, t + 0.36, 1.1); jing(o, t, 1.4); break;
    case 'burst': jing(o, t, 2); buk(o, t, 1.2); [0, 4, 7, 12, 16, 19].forEach((n, i) => { reed(o, t + 0.05 + i * 0.075, 69 + n, i === 5 ? 1 : 0.11, 1); kkwaeng(o, t + i * 0.075, 0.6 + i * 0.1); }); buk(o, t + 0.45, 1); break;
    case 'grow': jing(o, t, 1.2); [0, 3, 5, 7, 10, 12].forEach((n, i) => reed(o, t + 0.06 + i * 0.09, 69 + n, i === 5 ? 0.7 : 0.12, 0.9)); [0, 0.27, 0.54].forEach(d => { buk(o, t + d, 0.8); kkwaeng(o, t + d, 0.9); }); break;
    case 'wound': tone(o, t, 210, 0.2, 0.36, {type: 'sawtooth', to: 80, cut: 900}); hiss(o, t, 0.12, 0.3, {f: 800, to: 300}); break;
    case 'block': tone(o, t, 1250, 0.3, 0.16, {type: 'triangle', to: 1180}); tone(o, t, 1870, 0.22, 0.1); break;
    case 'lamp': hiss(o, t, 0.16, 0.12, {f: 900, to: 2600}); [0, 7, 12].forEach((n, i) => pluck(o, t + 0.05 + i * 0.05, 74 + n, 0.35, 0.55)); break;
    case 'crock': hiss(o, t, 0.10, 0.24, {f: 3200 * r, to: 1200}); tone(o, t, 620 * r, 0.10, 0.14, {type: 'triangle', to: 240}); break;
    case 'heal': [0, 5, 9].forEach((n, i) => tone(o, t + i * 0.06, 698 * 2 ** (n / 12), 0.25, 0.12)); break;
    case 'slam': tone(o, t, 110, 0.5, 0.9, {to: 30}); hiss(o, t, 0.4, 0.5, {f: 380, to: 90}); break;
    case 'boss': jing(o, t, 2); tone(o, t, 73, 1.8, 0.45, {type: 'sawtooth', cut: 240, cutTo: 1100}); tone(o, t, 77.8, 1.8, 0.45, {type: 'sawtooth', cut: 240, cutTo: 1100}); for (let i = 0; i < 8; i++) buk(o, t + 0.25 + i * (0.2 - i * 0.012), 0.4 + i * 0.09); break;
    case 'midnight': for (let i = 0; i < 4; i++) jing(o, t + i * 0.95, 1.7); break;
    case 'win': jing(o, t, 1.5); [0, 3, 5, 7, 10, 12, 10, 12].forEach((n, i) => { reed(o, t + i * 0.14, 69 + n, i === 7 ? 1.1 : 0.16, 1); kkwaeng(o, t + i * 0.14, i % 2 ? 0.5 : 0.9, !(i % 2)); }); buk(o, t, 1); buk(o, t + 0.98, 1); break;
    case 'lose': [72, 69, 67, 64].forEach((n, i) => pluck(o, t + i * 0.26, n - 12, 0.9, 1.2)); jing(o, t + 0.8, 0.9); break;
    case 'print': hiss(o, t, 0.32, 0.16, {f: 1200, to: 3200}); tone(o, t + 0.72, 150, 0.12, 0.5, {to: 70}); hiss(o, t + 0.72, 0.05, 0.3, {f: 700}); break;
    case 'tick': deok(o, t, 0.5); break;
  }
}
