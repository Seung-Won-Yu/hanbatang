// All sound is made here: a midnight kitchen trio and the noises food makes.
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
// how busy the table is, 0..1, and where we are: menu, table, boss, late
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

// ---- music: ii-V-I with a detour, swung, thicker as the table fills
const CHORDS = [[50, 53, 57, 60, 64], [43, 53, 59, 62, 64], [48, 52, 55, 59, 62], [45, 55, 61, 64, 70], [50, 53, 57, 60, 65], [49, 53, 59, 63, 66], [48, 52, 57, 59, 64], [45, 55, 58, 61, 67]];
const RIFF = [[0, 74], [1.5, 72], [2, 69], [3.5, 65], [4.5, 67], [6, 69], [7.5, 64], [9, 62], [10.5, 65], [11, 67], [12.5, 73], [14, 76], [15.5, 74]];
function tick() {
  if (ac.state !== 'running') return;
  const bpm = mood === 'late' ? 172 : mood === 'boss' ? 156 : mood === 'menu' ? 104 : 126 + heat * 14, half = 30 / bpm;
  if (next < ac.currentTime - 0.3) next = ac.currentTime + 0.05;
  while (next < ac.currentTime + 0.24) {
    const swing = beat % 2 ? half * 0.30 : 0;
    play(next + swing, beat, half);
    next += half; beat++;
  }
}
function play(t, i, half) {
  const bar = (i >> 3) % 8, s = i % 8, late = mood === 'late', up = late ? 1 : mood === 'boss' ? -2 : 0, c = CHORDS[bar], root = c[0] + up, live = mood !== 'menu', h = live ? heat : 0;
  // walking bass
  if (s % 2 === 0) { const step = [0, 7, 12, bar % 2 ? 11 : 10][s / 2], n = root - 12 + (s === 6 ? CHORDS[(bar + 1) % 8][0] - c[0] + (bar % 2 ? 1 : -1) : step === 12 ? (c[2] - c[0]) % 12 : step); tone(music, t, hz(n), half * 1.9, 0.62, {type: 'triangle', cut: 620, a: 0.008}); hiss(music, t, 0.02, 0.05, {f: 900}); }
  else if (h > 0.55 && s === 7) tone(music, t, hz(root - 5), half, 0.4, {type: 'triangle', cut: 560});
  // brushes and spoon
  hiss(music, t, s % 4 === 2 ? 0.16 : 0.06, s % 4 === 2 ? 0.17 : 0.07, {type: 'highpass', f: 5200});
  if (live && (s === 2 || s === 6)) hiss(music, t, 0.12, 0.16 + h * 0.18, {f: 1900, q: 0.5});
  if (live && h > 0.2 && s % 4 === 0) tone(music, t, 120, 0.16, 0.7, {to: 44});
  if (live && h > 0.62 && s % 2) { tone(music, t, 3150, 0.06, 0.035); tone(music, t, 4720, 0.05, 0.025); }
  // vibes: chord stabs, then the tune comes in once things get going
  const stab = mood === 'boss' || late ? s % 2 === 1 : s === 1 || s === 4 && bar % 2 || s === 7 && h > 0.4;
  if (stab) c.slice(1).forEach((n, k) => tone(music, t + k * 0.006, hz(n + 12 + up), late ? 0.22 : 0.6, late ? 0.1 : 0.075, {type: late ? 'triangle' : 'sine'}));
  if (!live || h > 0.3) { const at = i % 16; for (const [w, n] of RIFF) if (Math.floor(w) === at && (bar >> 1) % 2 === 0) { tone(music, t, hz(n + up), 0.75, 0.13); tone(music, t, hz(n + up) * 4, 0.14, 0.03); } }
}

// ---- noises
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
let run = 0, runAt = 0;
export function hear(name, v = 0) {
  if (!ac || ac.state !== 'running' || muted) return;
  const t = ac.currentTime, gap = {hit: 0.045, fall: 0.05, star: 0.028, fire: 0.07, coin: 0.04, blast: 0.05}[name] || 0;
  if (gap && t - (last[name] || -1) < gap) return;
  last[name] = t;
  const o = fx, r = 0.94 + Math.random() * 0.12;
  switch (name) {
    case 'hit': hiss(o, t, 0.045, 0.10, {f: 1500 * r}); break;
    case 'crit': tone(o, t, 1500 * r, 0.07, 0.10, {type: 'triangle', to: 700}); hiss(o, t, 0.06, 0.14, {f: 2600}); break;
    case 'fall': tone(o, t, 260 * r, 0.09, 0.16, {to: 90}); hiss(o, t, 0.08, 0.12, {f: 700 * r, to: 300}); break;
    case 'jump': tone(o, t, 260, 0.13, 0.16, {to: 560}); break;
    case 'hop': { const k = 2 ** (SCALE[Math.min(5, v)] / 12); tone(o, t, 523 * k, 0.2, 0.2, {type: 'triangle'}); tone(o, t, 1046 * k, 0.12, 0.08); hiss(o, t, 0.05, 0.1, {f: 3400}); break; }
    case 'land': hiss(o, t, 0.07, 0.10, {f: 420, to: 160}); tone(o, t, 150, 0.08, 0.18, {to: 70}); break;
    case 'full': [0, 0.06, 0.12].forEach((d, i) => tone(o, t + d, 880 * 1.26 ** i, 0.1, 0.1, {type: 'triangle'})); break;
    case 'fizz': hiss(o, t, 0.75, 0.55, {type: 'highpass', f: 900, to: 5200}); hiss(o, t, 0.22, 0.6, {f: 420, to: 140}); tone(o, t, 170, 0.34, 0.75, {to: 38}); tone(o, t, 620, 0.09, 0.22, {type: 'square', to: 180, cut: 1800}); break;
    case 'lasso': tone(o, t, 220, 0.28, 0.28, {type: 'sawtooth', to: 880, cut: 1500}); hiss(o, t + 0.2, 0.12, 0.34, {f: 900, to: 300}); tone(o, t + 0.2, 140, 0.2, 0.5, {to: 50}); break;
    case 'crack': hiss(o, t, 0.09, 0.26, {f: 4200 * r, to: 1800}); tone(o, t, 1900 * r, 0.12, 0.09, {type: 'triangle', to: 1200}); break;
    case 'pop': tone(o, t, 380 * r, 0.07, 0.28, {to: 900}); hiss(o, t, 0.05, 0.16, {f: 1800 * r}); break;
    case 'blast': hiss(o, t, 0.26, 0.26, {f: 600 * r, to: 130}); tone(o, t, 130, 0.22, 0.34, {to: 42}); break;
    case 'star': run = t - runAt < 0.5 ? Math.min(run + 1, 10) : 0; runAt = t; tone(o, t, 784 * 2 ** (SCALE[run] / 12), 0.12, 0.075); tone(o, t, 1568 * 2 ** (SCALE[run] / 12), 0.07, 0.03); break;
    case 'coin': tone(o, t, 1320 * r, 0.08, 0.08, {type: 'triangle'}); tone(o, t + 0.05, 1980 * r, 0.16, 0.08, {type: 'triangle'}); break;
    case 'level': [0, 4, 7, 12].forEach((n, i) => tone(o, t + i * 0.055, 523 * 2 ** (n / 12), 0.4, 0.13, {type: 'triangle'})); break;
    case 'pick': tone(o, t, 660, 0.09, 0.15, {type: 'triangle'}); tone(o, t + 0.07, 990, 0.2, 0.15, {type: 'triangle'}); hiss(o, t, 0.05, 0.1, {f: 3000}); break;
    case 'open': hiss(o, t, 0.18, 0.2, {f: 900, to: 3400}); [0, 4, 9, 14].forEach((n, i) => tone(o, t + 0.1 + i * 0.07, 587 * 2 ** (n / 12), 0.5, 0.12)); break;
    case 'blend': [[0, 0], [0, 7], [0.12, 4], [0.12, 11], [0.26, 7], [0.26, 14], [0.4, 12], [0.4, 19]].forEach(([d, n]) => tone(o, t + d, 392 * 2 ** (n / 12), 0.7, 0.13, {type: 'triangle'})); hiss(o, t, 0.6, 0.12, {type: 'highpass', f: 6000}); break;
    case 'wound': tone(o, t, 210, 0.2, 0.36, {type: 'sawtooth', to: 80, cut: 900}); hiss(o, t, 0.12, 0.3, {f: 800, to: 300}); break;
    case 'block': tone(o, t, 1250, 0.3, 0.16, {type: 'triangle', to: 1180}); tone(o, t, 1870, 0.22, 0.1); break;
    case 'heal': [0, 5, 9].forEach((n, i) => tone(o, t + i * 0.06, 698 * 2 ** (n / 12), 0.25, 0.12)); break;
    case 'slam': tone(o, t, 110, 0.5, 0.9, {to: 30}); hiss(o, t, 0.4, 0.5, {f: 380, to: 90}); break;
    case 'boss': tone(o, t, 98, 1.6, 0.4, {type: 'sawtooth', cut: 300, cutTo: 1500}); tone(o, t, 103.8, 1.6, 0.4, {type: 'sawtooth', cut: 300, cutTo: 1500}); tone(o, t + 0.05, 2100, 1.4, 0.12); break;
    case 'midnight': for (let i = 0; i < 6; i++) { tone(o, t + i * 0.62, 196, 1.5, 0.34); tone(o, t + i * 0.62, 392 * 1.19, 1.1, 0.12); tone(o, t + i * 0.62, 1174, 0.5, 0.05); } break;
    case 'win': [0, 4, 7, 11, 14, 19].forEach((n, i) => tone(o, t + i * 0.1, 523 * 2 ** (n / 12), 1.1, 0.15, {type: 'triangle'})); break;
    case 'lose': [7, 3, 0, -5].forEach((n, i) => tone(o, t + i * 0.2, 262 * 2 ** (n / 12), 0.6, 0.2, {type: 'triangle'})); break;
    case 'print': for (let i = 0; i < 9; i++) hiss(o, t + i * 0.055, 0.035, 0.12, {f: 2400 + 300 * (i % 3), q: 4}); break;
    case 'tick': tone(o, t, 880, 0.035, 0.07, {type: 'triangle'}); break;
  }
}
