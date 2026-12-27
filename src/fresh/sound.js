// All sound is made here: a farmers' percussion band that grows as the crowd falls, and the noises of the night.
// music and fx go through `under`, which gives way whenever something is about to hurt; what warns you does not.
let ac, master, music, fx, warn, under, noise, air = {}, muted = false, next = 0, beat = 0, heat = 0, now = {mood: 'menu'}, last = {};
const LOUD = {menu: 0.72, run: 0.46, chief: 0.26, hold: 0.18};
export function wake() {
  if (ac) { if (ac.state !== 'running' && ac.state !== 'closed') ac.resume(); return; }
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return;
  ac = new AC();
  const squash = ac.createDynamicsCompressor(), gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
  squash.threshold.value = -16; squash.ratio.value = 5; squash.attack.value = 0.004; squash.release.value = 0.18;
  // Nothing leaves louder than the speaker can take: straight up to 0.7, then bent, and never past 0.97.
  const lid = ac.createWaveShaper(), curve = new Float32Array(4097);
  for (let i = 0; i < 4097; i++) { const x = (i / 2048 - 1) * 4, a = Math.abs(x); curve[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.27 * Math.tanh((a - 0.7) / 0.27)); }
  lid.curve = curve; lid.connect(ac.destination);
  const quarter = gain(0.25, lid); master = gain(muted ? 0 : 0.8, quarter); squash.connect(master);
  under = gain(1, squash); music = gain(LOUD.menu, under); fx = gain(0.62, under); warn = gain(0.9, squash);
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  air = {rain: breath('highpass', 1500, 0.4, under), drops: breath('bandpass', 5200, 2.2, under), wind: breath('bandpass', 420, 1.4, squash)};
  next = ac.currentTime + 0.1;
  setInterval(tick, 90);
}
// Rain and wind: noise that is always running, and only let through when it belongs.
function breath(type, f, q, to) {
  const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noise; s.loop = true; l.type = type; l.frequency.value = f; l.Q.value = q; g.gain.value = 0;
  s.connect(l).connect(g).connect(to); s.start();
  return {g: g.gain, f: l.frequency, v: 0};
}
const let_ = (a, v, slow = 0.4) => { if (a.v !== v) { a.v = v; a.g.setTargetAtTime(v, ac.currentTime, slow); } };
export function mute(v) { muted = v; if (master) master.gain.setTargetAtTime(v ? 0 : 0.8, ac.currentTime, 0.03); }
export function rest(v) { if (ac) v ? ac.suspend() : ac.resume(); }
// `mood` is menu, run, rain, sky or a lord's name; `h` how badly the crowd is losing, 0..1; `caught` how many times the chain has burst; `chief` while a leader is about; `hold` while a paper is open.
export function scene(mood, h = 0, {caught = 0, chief = false, hold = false} = {}) {
  if (mood !== now.mood) { beat = 0; if (ac) next = Math.max(next, ac.currentTime + 0.08); }
  now = {mood, caught, chief, hold};
  heat += (h - heat) * 0.04;
  if (!ac) return;
  let_(air.rain, mood === 'rain' ? 0.10 : 0); let_(air.drops, mood === 'rain' ? 0.05 : 0);
  let_(air.wind, mood === 'sky' ? 0.62 : 0, 0.15);
  if (mood === 'sky') air.wind.f.setTargetAtTime(420 + 260 * Math.sin(ac.currentTime * 1.9) + 120 * Math.sin(ac.currentTime * 5.3), ac.currentTime, 0.1);
}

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

// Rhythms, twelve strokes to the bar and ten for the centipede: D both hands, k the low skin, d the stick, r a light roll, B the big drum alone.
const JANGDAN = {
  menu: 'D..d..k..rrd' + 'k..d..k..rrd',                  // gutgeori, slow and swaying
  flee: 'B.....B..B..' + 'B.....B.....',                  // one drum, and your own feet
  run: 'D..D..D.dkd.' + 'D..D..D.dkd.' + 'D.dkd.D.dkd.' + 'D..D..D.dkd.', // jajinmori
  mite: 'D..k.D.k.d' + 'D..k.D.dkd',                      // eotmori, five and five: it limps, like something with too many legs
  thief: 'D.....D.k.d.' + 'D..d..D.k.d.' + 'D.....D.k.d.' + 'D..B..B.B.B.', // taryeong, heavy as his feet
  drake: 'D.dkd.k.dkd.' + 'D.dkdkD.dkdk',                 // hwimori, no room to breathe
};
const PACE = {menu: 58, flee: 74, run: 100, mite: 118, thief: 88, drake: 138};
// Tunes on five notes (A C D E G). [stroke, note, strokes held]
const TUNE = [[0, 69, 5], [6, 72, 2], [8, 74, 4], [12, 76, 5], [18, 74, 2], [20, 72, 4], [24, 69, 3], [27, 67, 3], [30, 69, 6], [36, 64, 5], [42, 67, 2], [44, 69, 4],
  [48, 76, 5], [54, 79, 2], [56, 81, 4], [60, 79, 3], [63, 76, 3], [66, 74, 6], [72, 72, 2], [74, 74, 4], [78, 72, 2], [80, 69, 4], [84, 67, 5], [90, 69, 6]];
const rhythm = () => now.mood === 'run' ? heat > 0.16 || now.caught ? 'run' : 'flee' : now.mood;
function tick() {
  if (ac.state !== 'running') return;
  const J = rhythm();
  music.gain.setTargetAtTime(now.mood === 'menu' ? LOUD.menu : now.hold ? LOUD.hold : now.chief && now.mood === 'run' ? LOUD.chief : LOUD.run, ac.currentTime, 0.25);
  // Rain has no beat, and neither has the wind.
  if (!PACE[J]) { next = ac.currentTime + 0.1; return; }
  const stroke = 60 / (PACE[J] + (J === 'run' ? heat * 14 + (now.caught ? 6 + now.caught * 6 : 0) : 0)) / 3;
  if (next < ac.currentTime - 0.3) next = ac.currentTime + 0.05;
  while (next < ac.currentTime + 0.24) { play(next, beat, stroke, J); next += stroke; beat++; }
}
function play(t, i, len, J) {
  const o = music, lord = J === 'mite' || J === 'thief' || J === 'drake', bar = J === 'mite' ? 10 : 12, h = J === 'run' ? heat : lord ? Math.max(0.5, heat) : 0, s = i % bar, c = JANGDAN[J][i % JANGDAN[J].length], v = s % 3 ? 0.62 : 0.85;
  if (c === 'D') { kung(o, t, v); deok(o, t, v * 0.8); } else if (c === 'k') kung(o, t, v * 0.8); else if (c === 'd') deok(o, t, v * 0.75); else if (c === 'r') deok(o, t, 0.28); else if (c === 'B') buk(o, t, s ? 0.62 : 0.9);
  if (J === 'menu') {
    // Crickets in the grass round the yard.
    if (Math.random() < 0.11) { const f = 3900 + Math.random() * 900; for (let q = 0; q < 5; q++) tone(o, t + q * 0.042, f, 0.034, 0.05, {type: 'triangle', a: 0.008}); }
  } else if (J !== 'flee') {
    if (s === 0 || s === 6 || h > 0.5 && s === 9) buk(o, t, 0.55 + h * 0.3);
    // The small gong and the reed come in when the chain has caught, and stay.
    if (now.caught && (s % 3 === 0 || h > (now.caught > 1 ? 0.3 : 0.6) && (s === 5 || s === 8 || s === 11))) kkwaeng(o, t, (s % 6 ? 0.5 : 0.8) * (0.5 + h * 0.4), s % 6 === 0);
  }
  if (i % (J === 'menu' ? 96 : 48) === 0) jing(o, t, J === 'menu' || J === 'flee' ? 0.35 : 0.5 + h * 0.4);
  if (lord) { // Two notes that never settle, lower for each lord.
    const root = {mite: 45, thief: 40, drake: 47}[J];
    if (s === 0) tone(o, t, hz(root + (i % (bar * 4) >= bar * 2 ? 1 : 0)), len * bar * 0.95, 0.20, {type: 'sawtooth', cut: 260, cutTo: 520, a: 0.05});
    if (now.caught && s % 6 === 0) reed(o, t, root + 24 + [0, 3, 5, 3, 7, 5][(i / 6 | 0) % 6], len * 5, 0.7);
    return;
  }
  if (J === 'flee') { if (i % 48 === 24) pluck(o, t, 57, len * 9, 0.7); if (i % 96 === 72) pluck(o, t, 52, len * 9, 0.7); return; }
  // Strings carry the tune while things are calm; the reed takes it over once the night is yours.
  for (const [at, n, hold] of TUNE) if (at === i % 96) {
    if (now.caught) reed(o, t, n + (h > 0.8 && n <= 78 ? 12 : 0), hold * len * 0.95, 0.75 + h * 0.3);
    if (now.caught > 2) reed(o, t, n - 5, hold * len * 0.9, 0.35 + h * 0.2); // a second reed under the first
    if (!now.caught || at % 12 === 0) { pluck(o, t, n - 12, hold * len * 1.6, J === 'menu' ? 1 : 0.85); if (at % 12 === 0) pluck(o, t, n - 24, hold * len * 2, 0.8); }
  }
  if (J === 'menu' && s === 9 && i % 24 > 12) pluck(o, t, 64, len * 4, 0.4);
}

// ---- noises
const SCALE = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24];
let run = 0, runAt = 0;
const GAP = {hit: 0.045, glance: 0.16, fall: 0.083, orb: 0.028, puff: 0.05, splash: 0.05, fire: 0.07, coin: 0.04, blast: 0.05, rocket: 0.09, bolt: 0.08, rope: 0.14, tteok: 0.12, coins: 0.08, thorn: 0.08, dokkaebi: 0.12, haetae: 0.09, rabbit: 0.12, sangmo: 0.16, fox: 0.09, reaper: 0.16, grind: 0.3, warn: 0.3, charm: 0.09, tag: 0.05, foxfire: 0.07, count: 0.1, eat: 0.12, regrow: 0.2, boulder: 0.1, sap: 0.7};
export function hear(name, v = 0) {
  if (!ac || ac.state !== 'running' || muted) return;
  const t = ac.currentTime, gap = GAP[name] || 0;
  if (gap && t - (last[name] || -1) < gap) return;
  last[name] = t;
  const o = fx, r = 0.94 + Math.random() * 0.12;
  switch (name) {
    // What is about to hurt is heard over everything else, and everything else steps back for it.
    case 'warn': under.gain.cancelScheduledValues(t); under.gain.setTargetAtTime(0.36, t, 0.02); under.gain.setTargetAtTime(1, t + 0.42, 0.12); [0, 0.13].forEach((d, i) => { tone(warn, t + d, 880 + i * 294, 0.11, 0.24, {type: 'square', cut: 2400}); tone(warn, t + d, 440 + i * 147, 0.13, 0.20, {type: 'triangle'}); }); break;
    case 'omen': [0, 0.55].forEach(d => tone(warn, t + d, 73, 0.6, 0.5, {to: 69, a: 0.05})); hiss(warn, t, 1.2, 0.10, {f: 260, to: 520, a: 0.4}); break;
    case 'chief': [0, 0.8].forEach((d, i) => [1, 1.006, 1.98, 2.9].forEach((m, k) => tone(warn, t + d, (92 - i * 8) * m, 2.2 / (1 + k * 0.4), 0.34 / (1 + k * 0.7), {a: 0.02}))); break;
    case 'hit': hiss(o, t, 0.045, 0.10, {f: 1500 * r}); break;
    case 'glance': tone(o, t, 2100 * r, 0.10, 0.07, {type: 'triangle'}); tone(o, t, 3170 * r, 0.06, 0.04); break;
    case 'crit': tone(o, t, 1500 * r, 0.07, 0.10, {type: 'triangle', to: 700}); hiss(o, t, 0.06, 0.14, {f: 2600}); break;
    case 'fall': tone(o, t, 240 * r * (1 + v * 0.9), 0.09, 0.15 + v * 0.05, {to: 90 * (1 + v)}); hiss(o, t, 0.08, 0.12, {f: 700 * r * (1 + v), to: 300}); break;
    case 'jump': tone(o, t, 260, 0.13, 0.16, {to: 560}); break;
    case 'hop': { const n = SCALE[Math.min(6, v | 0)]; tone(o, t, 440 * 2 ** (n / 12), 0.2, 0.2, {type: 'triangle'}); deok(o, t, 0.6); break; }
    case 'land': hiss(o, t, 0.07, 0.10, {f: 420, to: 160}); tone(o, t, 150, 0.08, 0.18, {to: 70}); break;
    case 'full': [0, 0.07].forEach((d, i) => kkwaeng(o, t + d, 0.9 + i * 0.3, i > 0)); break;
    case 'thump': kung(o, t, 1.1); buk(o, t, 1); hiss(o, t, 0.5, 0.5, {f: 700, to: 90}); kkwaeng(o, t + 0.02, 1.3); break;
    case 'drum': buk(o, t, 0.8); break;
    case 'march': hiss(o, t, 0.55, 0.26, {f: 380, to: 2200, a: 0.05}); tone(o, t, 196 * r, 0.5, 0.10, {to: 294, a: 0.04}); break;
    case 'splash': hiss(o, t, 0.22, 0.16, {f: 900 * r, to: 2600}); tone(o, t, 300 * r, 0.14, 0.10, {to: 760}); break;
    case 'gong': jing(o, t, 1.6); [0, 0.09, 0.18, 0.36].forEach(d => kkwaeng(o, t + d, 1.1)); reed(o, t + 0.05, 81, 0.6, 1.1); break;
    case 'ground': buk(o, t, 0.7); deok(o, t + 0.09, 0.8); deok(o, t + 0.18, 0.8); break;
    case 'chant': kkwaeng(o, t, 0.9); kkwaeng(o, t + 0.12, 0.7, false); tone(o, t, 330 * 1.12 ** v, 0.22, 0.10, {type: 'sawtooth', to: 262 * 1.12 ** v, cut: 1400}); break;
    case 'shatter': kung(o, t, 0.7); hiss(o, t, 0.34, 0.42, {f: 2600, to: 320}); [1180, 1560, 930, 1320].forEach((f, i) => tone(o, t + 0.03 + i * 0.035, f * r, 0.12, 0.11, {type: 'triangle', to: f * 0.6})); break;
    case 'lasso': tone(o, t, 220, 0.28, 0.28, {type: 'sawtooth', to: 880, cut: 1500}); hiss(o, t + 0.2, 0.12, 0.34, {f: 900, to: 300}); tone(o, t + 0.2, 140, 0.2, 0.5, {to: 50}); break;
    case 'crack': hiss(o, t, 0.09, 0.26, {f: 4200 * r, to: 1800}); tone(o, t, 1900 * r, 0.12, 0.09, {type: 'triangle', to: 1200}); break;
    case 'puff': tone(o, t, 210 * r, 0.09, 0.26, {to: 330}); hiss(o, t, 0.05, 0.10, {f: 700 * r}); break;
    case 'blast': hiss(o, t, 0.26, 0.26, {f: 600 * r, to: 130}); tone(o, t, 130, 0.22, 0.34, {to: 42}); break;
    case 'orb': run = t - runAt < 0.5 ? Math.min(run + 1, 10) : 0; runAt = t; tone(o, t, 660 * 2 ** (SCALE[run] / 12), 0.12, 0.075); tone(o, t, 1320 * 2 ** (SCALE[run] / 12), 0.07, 0.03); break;
    case 'coin': tone(o, t, 1320 * r, 0.08, 0.08, {type: 'triangle'}); tone(o, t + 0.05, 1980 * r, 0.16, 0.08, {type: 'triangle'}); break;
    case 'level': [0, 3, 7, 12].forEach((n, i) => pluck(o, t + i * 0.055, 69 + n, 0.5, 0.9)); jing(o, t, 0.4); break;
    case 'pick': deok(o, t, 0.8); kung(o, t + 0.08, 0.7); pluck(o, t + 0.08, 76, 0.3, 0.6); break;
    case 'open': tone(o, t, 330, 0.10, 0.22, {type: 'triangle', to: 180}); hiss(o, t, 0.12, 0.2, {f: 500, to: 1400}); [0, 5, 7, 12].forEach((n, i) => pluck(o, t + 0.12 + i * 0.07, 69 + n, 0.6, 0.8)); break;
    case 'lid': tone(o, t, 330, 0.10, 0.22, {type: 'triangle', to: 180}); hiss(o, t, 0.12, 0.2, {f: 500, to: 1400}); break;
    // What was in it, `v` being how fine: paper, wood, a small gong, and for the finest a run of shell before the great one.
    case 'prize': {
      if (v === 0) hiss(o, t + 0.06, 0.16, 0.16, {f: 2600, to: 900}); else if (v === 1) deok(o, t + 0.06, 1.1); else if (v === 2) kkwaeng(o, t + 0.06, 1);
      const at = v === 3 ? 0.42 : 0.1;
      if (v === 3) for (let i = 0; i < 9; i++) tone(o, t + 0.03 + i * 0.042, 1180 * 2 ** (SCALE[i % 7] / 12) * (i > 6 ? 2 : 1), 0.16, 0.06, {type: 'triangle'});
      [[0, 7], [0, 5, 12], [0, 5, 7, 12], [0, 4, 7, 12, 16]][v].forEach((n, i) => pluck(o, t + at + i * 0.07, 69 + n, 0.6, 0.8));
      if (v > 1) jing(o, t + at, v === 3 ? 1.5 : 0.6);
      if (v === 3) kkwaeng(o, t + at, 1.1);
      break;
    }
    // The six ways one ghost takes the next. The faster they go, the higher they ring; `v` is how fast, 0..1.
    case 'rocket': hiss(o, t, 0.10, 0.10, {f: 1800 * r, to: 3600}); hiss(o, t + 0.2, 0.2, 0.17, {f: 560 * r * (1 + v), to: 150}); tone(o, t + 0.2, 120 * (1 + v * 0.6), 0.15, 0.20, {to: 46}); break;
    case 'bolt': hiss(o, t, 0.07, 0.19, {type: 'highpass', f: 3600 * r}); tone(o, t, 1700 * r * (1 + v * 0.7), 0.09, 0.08, {type: 'square', to: 240, cut: 3200}); break;
    case 'rope': tone(o, t, 170 * (1 + v * 0.7), 0.36, 0.11, {type: 'sawtooth', to: 420 * (1 + v * 0.7), cut: 1100}); deok(o, t + 0.5, 0.75); break;
    case 'tteok': kung(o, t, 0.30 + v * 0.12); hiss(o, t, 0.10, 0.11, {f: 300 * r * (1 + v), to: 110}); break;
    case 'coins': [0, 0.03].forEach((d, i) => tone(o, t + d, (1500 + i * 720) * r * (1 + v * 0.5), 0.10, 0.055, {type: 'triangle'})); break;
    case 'thorn': tone(o, t, 430 * r * (1 + v * 0.8), 0.06, 0.12, {type: 'triangle', to: 900 * (1 + v * 0.8)}); hiss(o, t, 0.05, 0.13, {f: 2300 * r}); break;
    // And the six heroes' own.
    case 'dokkaebi': hiss(o, t + 0.05, 0.10, 0.13, {type: 'highpass', f: 2600 * r}); buk(o, t + 0.15, 0.55 + v * 0.2); tone(o, t + 0.15, 150 * r * (1 + v * 0.5), 0.2, 0.22, {to: 48}); break;
    case 'haetae': hiss(o, t, 0.08, 0.20, {f: 3800 * r, to: 1500}); tone(o, t, 1500 * r * (1 + v * 0.5), 0.11, 0.07, {type: 'triangle', to: 980}); tone(o, t, 170, 0.09, 0.12, {to: 80}); break;
    case 'rabbit': tone(o, t, 900 * r * (1 + v * 0.4), 0.26, 0.05, {to: 300}); tone(o, t + 0.28, 200 * r * (1 + v * 0.5), 0.10, 0.24, {to: 320}); hiss(o, t + 0.28, 0.06, 0.10, {f: 640 * r}); break;
    case 'sangmo': tone(o, t, 250 * r * (1 + v * 0.6), 0.22, 0.12, {type: 'sawtooth', to: 760 * (1 + v * 0.4), cut: 1500}); deok(o, t + 0.2, 0.85); break;
    case 'fox': hiss(o, t, 0.16, 0.13, {f: 1500 * r * (1 + v * 0.5), to: 320}); tone(o, t, 620 * r * (1 + v * 0.6), 0.13, 0.09, {to: 180}); break;
    case 'reaper': hiss(o, t, 0.05, 0.14, {f: 5200 * r}); tone(o, t, 196 * (1 + v * 0.3), 0.5, 0.13, {to: 185, a: 0.01}); tone(o, t + 0.03, 393 * (1 + v * 0.3), 0.36, 0.06); break;
    case 'bell': [0, 0.06, 0.12].forEach((d, i) => tone(o, t + d, 2100 * (1 + i * 0.13) * r, 0.12, 0.05, {type: 'triangle'})); break;
    case 'grind': hiss(o, t, 0.5, 0.07, {f: 240, to: 330}); break;
    case 'fold': hiss(o, t, 0.20, 0.17, {f: 420, to: 3400}); tone(o, t, 330, 0.18, 0.08, {to: 990}); break;
    case 'knell': buk(o, t, 1.3); buk(o, t + 0.20, 0.9); buk(o, t + 0.36, 1.1); jing(o, t, 1.4); break;
    case 'burst': jing(o, t, 2); buk(o, t, 1.2); [0, 4, 7, 12, 16, 19].forEach((n, i) => { reed(o, t + 0.05 + i * 0.075, 69 + n, i === 5 ? 1 : 0.11, 1); kkwaeng(o, t + i * 0.075, 0.6 + i * 0.1); }); buk(o, t + 0.45, 1); break;
    case 'grow': jing(o, t, 1.2); [0, 3, 5, 7, 10, 12].forEach((n, i) => reed(o, t + 0.06 + i * 0.09, 69 + n, i === 5 ? 0.7 : 0.12, 0.9)); [0, 0.27, 0.54].forEach(d => { buk(o, t + d, 0.8); kkwaeng(o, t + d, 0.9); }); break;
    case 'wound': tone(o, t, 210, 0.2, 0.36, {type: 'sawtooth', to: 80, cut: 900}); hiss(o, t, 0.12, 0.3, {f: 800, to: 300}); break;
    case 'sap': tone(warn, t, 196, 0.22, 0.12, {type: 'triangle', to: 147}); hiss(warn, t, 0.18, 0.07, {f: 700, to: 260}); break;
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
    case 'no': tone(o, t, 196, 0.12, 0.22, {type: 'triangle', to: 150}); deok(o, t, 0.3); break;
    case 'drop': hiss(o, t, 0.10, 0.12, {f: 900, to: 300}); break;
    // masks, stars and the road
    case 'mask': jing(o, t, 1); [0, 5, 7, 12, 10, 12].forEach((n, i) => { reed(o, t + 0.05 + i * 0.1, 69 + n, i === 5 ? 0.9 : 0.13, 1); kkwaeng(o, t + i * 0.1, 0.7, !(i % 2)); }); break;
    case 'gold': [0, 4, 7, 12, 16].forEach((n, i) => tone(o, t + i * 0.07, hz(81 + n), 0.6, 0.10, {type: 'triangle'})); break;
    case 'gate': jing(o, t, 1.3); [0, 7, 12].forEach((n, i) => pluck(o, t + 0.1 + i * 0.16, 57 + n, 1.6, 1.1)); break;
    case 'town': jing(o, t, 1.1); buk(o, t, 1); [0, 0.24, 0.48].forEach(d => kung(o, t + d, 0.9)); [0, 3, 7].forEach((n, i) => pluck(o, t + 0.5 + i * 0.14, 64 + n, 1, 1)); break;
    case 'flit': tone(o, t, 990, 0.16, 0.10, {to: 1980}); hiss(o, t, 0.14, 0.10, {f: 3000, to: 5200}); break;
    // the fox and the messenger
    case 'charm': tone(o, t, 1240 * r, 0.22, 0.055, {to: 1660 * r}); tone(o, t + 0.04, 1860 * r, 0.18, 0.03); break;
    case 'sway': [0, 4, 9].forEach((n, i) => tone(o, t + i * 0.05, hz(76 + n), 0.5, 0.07, {type: 'sine', to: hz(75 + n)})); break;
    case 'foxfire': hiss(o, t, 0.20, 0.18, {f: 1400 * r, to: 240}); tone(o, t, 520 * r, 0.16, 0.12, {to: 130}); break;
    case 'tag': hiss(o, t, 0.035, 0.12, {f: 5200 * r}); break;
    case 'readout': tone(o, t, 147, 1.6, 0.34, {to: 139, a: 0.01}); tone(o, t, 294.5, 1.2, 0.14); hiss(o, t, 0.5, 0.20, {f: 2600, to: 300}); buk(o, t + 0.04, 0.9); break;
    // the leaders
    case 'daze': [0, 0.1, 0.2].forEach((d, i) => tone(o, t + d, 1400 - i * 260, 0.13, 0.10, {type: 'triangle'})); tone(o, t, 120, 0.25, 0.5, {to: 50}); break;
    case 'eat': tone(o, t, 1700 * r, 0.05, 0.10, {type: 'square', cut: 3000}); tone(o, t + 0.05, 1200 * r, 0.06, 0.08, {type: 'triangle'}); break;
    case 'filings': hiss(o, t, 0.4, 0.26, {type: 'highpass', f: 3200, to: 1600}); METAL.slice(0, 3).forEach((m, i) => tone(o, t, 900 * m * r, 0.2, 0.05)); break;
    case 'steal': [0, 0.06, 0.12, 0.18].forEach((d, i) => tone(o, t + d, 1900 - i * 330, 0.10, 0.10, {type: 'triangle'})); hiss(o, t, 0.25, 0.14, {f: 2600, to: 600}); break;
    case 'count': deok(o, t, 0.8); tone(o, t, 880, 0.06, 0.08, {type: 'triangle'}); break;
    case 'vanish': hiss(o, t, 0.3, 0.12, {f: 600, to: 3600}); break;
    // the lords
    case 'breathe': hiss(o, t, 0.8, 0.30, {f: 300, to: 900, a: 0.1}); tone(o, t, 82, 0.7, 0.4, {type: 'sawtooth', to: 55, cut: 500}); break;
    case 'dash': tone(o, t, 65, 0.5, 0.6, {type: 'sawtooth', to: 130, cut: 420}); hiss(o, t, 0.4, 0.22, {f: 400, to: 1500}); break;
    case 'coil': tone(o, t, 98, 0.9, 0.4, {type: 'sawtooth', to: 65, cut: 380}); hiss(o, t, 0.9, 0.16, {f: 500, to: 200}); break;
    case 'squeeze': tone(o, t, 82, 0.4, 0.8, {to: 36}); hiss(o, t, 0.3, 0.42, {f: 900, to: 140}); break;
    case 'sky': hiss(o, t, 1.4, 0.34, {f: 240, to: 2600, a: 0.3}); tone(o, t, 110, 1.2, 0.30, {type: 'sawtooth', to: 440, cut: 700}); break;
    case 'crash': tone(o, t, 98, 0.9, 1.1, {to: 26}); hiss(o, t, 0.8, 0.7, {f: 520, to: 70}); buk(o, t, 1.3); break;
    case 'bite': deok(o, t, 1.2); tone(o, t, 160, 0.18, 0.5, {to: 60}); break;
    case 'boulder': kung(o, t, 0.9); hiss(o, t, 0.2, 0.26, {f: 500, to: 120}); break;
    case 'blow': hiss(o, t, 0.7, 0.30, {f: 500, to: 1700, a: 0.08}); break;
    case 'headless': tone(o, t, 330, 0.3, 0.26, {type: 'sawtooth', to: 90, cut: 1200}); hiss(o, t, 0.16, 0.34, {f: 1500, to: 300}); buk(o, t, 0.9); break;
    case 'regrow': tone(o, t, 110, 0.5, 0.26, {type: 'sawtooth', to: 260, cut: 700}); break;
    case 'bound': jing(o, t, 1.2); buk(o, t, 1.2); [0, 3, 7].forEach((n, i) => kkwaeng(o, t + i * 0.09, 1)); break;
    // those you meet
    case 'asked': [0, 1, 6].forEach((n, i) => tone(o, t + i * 0.22, hz(64 + n), 1.4, 0.12, {to: hz(63 + n), a: 0.05})); break;
    case 'met': jing(o, t, 1.2); [0, 5, 9, 12, 17].forEach((n, i) => pluck(o, t + i * 0.11, 69 + n, 1, 1)); break;
    case 'friend': [0, 4, 7].forEach((n, i) => pluck(o, t + i * 0.09, 72 + n, 0.6, 0.9)); break;
  }
}
