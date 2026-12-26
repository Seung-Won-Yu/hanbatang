// Every blow, painted once at load like a woodblock print: flat colour, one ink edge, no blur.
// Each effect is a strip of eight pictures. A flash of cream, then the body in its colour, then ink curling away.
export const FRAMES = 8;
const CELL = 256, INK = '#1b0f16', CREAM = '#fff6dc', TAU = Math.PI * 2;
const dice = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const at = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
const ease = k => 1 - (1 - k) ** 3;

// The painter works on a disc of radius 100 round (0,0).
function painter(g) {
  const path = pts => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
  const p = {
    g,
    // A cut shape: its ink edge first, then its colour.
    cut(pts, fill, edge = 6) { path(pts); if (edge) { g.lineWidth = edge * 2; g.strokeStyle = INK; g.stroke(); } if (fill) { g.fillStyle = fill; g.fill(); } },
    line(pts, w, c) { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.lineWidth = w; g.strokeStyle = c; g.stroke(); },
    rub(pts) { g.globalCompositeOperation = 'destination-out'; path(pts); g.fillStyle = '#000'; g.fill(); g.globalCompositeOperation = 'source-over'; },
    // The brush running dry: thin slivers lifted out along the stroke.
    dry(n, r0, r1, rnd, wide = 0.05) { for (let i = 0; i < n; i++) { const a = rnd() * TAU, q = r0 + (r1 - r0) * rnd(), w = wide * (0.4 + rnd()); p.rub([at(a - w * 0.3, q), at(a + w, q + 7 * rnd()), at(a + w * 4.4, q + 2), at(a + w, q - 3 * rnd())]); } },
    burst(n, r0, r1, rnd, turn = 0) { return Array.from({length: n * 2}, (_, i) => at(turn + (i + (i % 2 ? 0 : (rnd() - 0.5) * 0.6)) / (n * 2) * TAU, i % 2 ? r0 : r1 * (0.66 + 0.34 * rnd()))); },
    // A tongue of flame or a wave crest: rises from a, leans round by `hook`.
    tongue(a, r0, r1, w, hook) {
      const L = [], R = [];
      for (let i = 0; i <= 10; i++) { const t = i / 10, b = a + hook * t * t, r = r0 + (r1 - r0) * t, s = w * Math.sin(Math.PI * Math.min(1, 0.22 + t * 0.78)) * (1 - t * 0.25); const [x, y] = at(b, r), [nx, ny] = at(b + Math.PI / 2, s); L.push([x + nx, y + ny]); R.push([x - nx, y - ny]); }
      return [...L, ...R.reverse()];
    },
    curl(x, y, r, turn, w, c, wind = 1.5) { const pts = []; for (let i = 0; i <= 26; i++) { const t = i / 26; const [dx, dy] = at(turn + t * TAU * wind, r * (1 - t * 0.86)); pts.push([x + dx, y + dy]); } p.line(pts, w, c); },
  };
  return p;
}

const DRAW = {
  // A blow lands.
  star(p, k, f) {
    const r = dice(7 + (f > 1 ? 1 : 0)), size = [58, 98, 96, 98, 98, 98, 98, 98][f];
    if (f < 3) p.cut(p.burst(f ? 9 : 7, f ? 34 : 30, size, r, 0.2), f === 1 ? CREAM : '#fff', f ? 6 : 4);
    if (f === 2) p.rub(p.burst(8, 16, 56, r, 0.5));
    if (f > 2) for (let i = 0; i < 9; i++) { const a = 0.2 + i / 9 * TAU + r() * 0.3, d = 52 + 40 * ease((f - 2) / 5) * (0.7 + 0.3 * r()), l = 24 * (1 - (f - 3) / 5.2) * (0.6 + r() * 0.6), w = 6.5 * (1 - (f - 3) / 5.4); p.cut([at(a, d - l), at(a + w / d, d), at(a, d + l * 0.35), at(a - w / d, d)], CREAM, 3); }
  },
  // Sin'gijeon: flames off a temple beam.
  petal(p, k, f) {
    const r = dice(21), n = 10;
    if (f === 0) return p.cut(p.burst(9, 34, 66, r), CREAM, 5);
    const out = [0, 74, 94, 99, 99, 98, 97, 96][f], hole = [0, 0, 14, 34, 52, 64, 74, 82][f], fat = [0, 17, 17, 15, 12, 8.5, 5.5, 3][f];
    const t = Array.from({length: n}, (_, i) => [i / n * TAU + r() * 0.2, 0.75 + 0.25 * r(), 0.55 + r() * 0.35]);
    const lay = (c, a, b, w, edge) => { for (const [an, len, hook] of t) { const far = hole + (out * len - hole) * b; if (far > hole + 6) p.cut(p.tongue(an, hole + (out - hole) * a, far, w, hook), c, edge); } };
    if (f < 6) lay('#d8341a', 0, 1, fat, 5);
    if (f < 3) p.cut(p.burst(12, out * 0.40, out * 0.52, r), '#d8341a', 0);
    if (f < 6) lay('#ff8e24', 0.04, 0.78, fat * 0.66, 0);
    if (f < 4) { lay('#ffd873', 0.06, 0.56, fat * 0.42, 0); if (f < 3) p.cut(p.burst(10, out * 0.22, out * 0.40, r, 0.3), CREAM, 0); }
    if (f > 3) for (let i = 0; i < 7; i++) p.curl(...at(i / 7 * TAU + 0.4, 46 + 5.5 * f), 17 - f * 1.3, i * 1.7, 4.6 - f * 0.35, INK, 1.3);
  },
  // Where lightning goes to ground.
  zap(p, k, f) {
    const r = dice(40 + f), n = 7, reach = [60, 98, 98, 92, 88, 84, 80, 76][f], w = [15, 12, 9, 7, 5, 3.6, 2.6, 1.6][f];
    const arms = Array.from({length: n}, (_, i) => { let a = i / n * TAU + r() * 0.4; const pts = [[0, 0]]; for (let q = 1; q < 5; q++) { a += (q % 2 ? 1 : -1) * (0.22 + 0.2 * r()); pts.push(at(a, reach * q / 4 * (0.78 + 0.22 * r()))); } return pts; });
    const shape = (pts, m) => { const L = [], R = []; pts.forEach(([x, y], i) => { const [x1, y1] = pts[Math.min(i + 1, pts.length - 1)], [x0, y0] = pts[Math.max(0, i - 1)], d = Math.hypot(x1 - x0, y1 - y0) || 1, s = m * (1 - i / (pts.length - 0.7)); L.push([x - (y1 - y0) / d * s, y + (x1 - x0) / d * s]); R.push([x + (y1 - y0) / d * s, y - (x1 - x0) / d * s]); }); return [...L, ...R.reverse()]; };
    for (const a of arms) p.cut(shape(a, w), f > 4 ? INK : '#8fb0ff', f > 4 ? 0 : 5);
    if (f < 5) for (const a of arms) p.cut(shape(a, w * 0.55), '#fff', 0);
    if (f < 3) p.cut(p.burst(8, 20, 44 - f * 6, r), '#fff', f ? 4 : 5);
  },
  // The bolt itself, lying along x from edge to edge so it can be stretched between two ghosts.
  bolt(p, k, f) {
    const r = dice(90 + f), n = 7, w = [20, 26, 20, 15, 11, 7, 4.5, 2.5][f], y = i => i % n ? (i % 2 ? 1 : -1) * (6 + 40 * r() ** 1.4) : 0, mid = Array.from({length: n + 1}, (_, i) => [-103 + 206 * i / n + (i % n ? (r() - 0.5) * 22 : 0), y(i)]);
    const band = m => [...mid.map(([x, v], i) => [x, v - m * (0.5 + 0.5 * Math.sin(Math.PI * (i + 0.4) / (n + 0.8)))]), ...mid.map(([x, v], i) => [x + 5, v + m * (0.5 + 0.5 * Math.sin(Math.PI * (i + 0.4) / (n + 0.8)))]).reverse()];
    p.cut(band(w), f > 5 ? INK : '#8fb0ff', f > 5 ? 0 : 6);
    if (f < 6) p.cut(band(w * 0.52), '#fff', 0);
    if (f > 0 && f < 5) for (const i of [2, 4, 5]) { const [x, v] = mid[i], s = v < 0 ? -1 : 1; p.cut([[x, v], [x + 14, v + s * 18], [x + 8, v + s * 20], [x + 26, v + s * 44], [x + 2, v + s * 24], [x + 8, v + s * 20]], '#c9d8ff', 4); }
  },
  // Geumjul: the straw rope draws tight round a clump, then bursts.
  knot(p, k, f) {
    const r = dice(60);
    if (f < 4) {
      const R = [82, 76, 66, 57][f], n = 26, w = 12;
      p.g.beginPath(); p.g.arc(0, 0, R, 0, TAU); p.g.lineWidth = w * 2 + 10; p.g.strokeStyle = INK; p.g.stroke();
      p.g.beginPath(); p.g.arc(0, 0, R, 0, TAU); p.g.lineWidth = w * 2; p.g.strokeStyle = '#b98a3e'; p.g.stroke();
      for (let i = 0; i < n; i++) { const a = i / n * TAU + f * 0.3, d = TAU / n; p.cut([at(a, R - w), at(a + d * 0.62, R - w), at(a + d * 1.5, R + w), at(a + d * 0.88, R + w)], i % 2 ? '#f3d68e' : '#e2b95e', 0); p.line([at(a, R - w), at(a + d * 0.88, R + w)], 2.6, INK); }
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + f * 0.3 + 0.2; const [x, y] = at(a, R + 2); p.cut([[x - 6, y], [x + 6, y], [x + 4, y + 11], [x + 11, y + 12], [x + 7, y + 27], [x - 3, y + 25], [x + 1, y + 14], [x - 7, y + 13]], '#fffaf0', 3.4); }
      return;
    }
    const q = (f - 4) / 3;
    if (f === 4) { p.cut(p.burst(11, 48, 98, r), CREAM, 6); p.rub(p.burst(9, 14, 42, r, 0.3)); }
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + r() * 0.3, d = 58 + 34 * ease(q) * (0.6 + 0.4 * r()), l = (22 - 11 * q) * (0.6 + 0.6 * r()), b = a + (r() - 0.5) * 1.6; const [x, y] = at(a, d), [dx, dy] = at(b, l / 2), [nx, ny] = at(b + Math.PI / 2, (i % 3 ? 3.4 : 6) * (1 - 0.6 * q)); p.cut([[x - dx - nx, y - dy - ny], [x + dx - nx, y + dy - ny], [x + dx + nx, y + dy + ny], [x - dx + nx, y - dy + ny]], i % 4 ? '#e9c573' : '#fffaf0', 3); }
  },
  // Tteokme: the ground rolls away like the waves painted under a sun and moon.
  swell(p, k, f) {
    const r = dice(33), R = [34, 52, 66, 76, 83, 88, 91, 93][f], tall = [26, 34, 32, 27, 21, 15, 9, 5][f], n = 16;
    const crest = (a, r0, h, w, c, edge) => p.cut([at(a - w, r0), at(a - w * 0.55, r0 + h * 0.50), at(a - w * 0.10, r0 + h * 0.86), at(a + w * 0.60, r0 + h), at(a + w * 1.25, r0 + h * 0.80), at(a + w * 0.80, r0 + h * 0.74), at(a + w * 0.62, r0 + h * 0.50), at(a + w * 0.80, r0 + h * 0.20), at(a + w * 1.10, r0)], c, edge);
    const each = (r0, h, w, c, e, o = 0) => { for (let i = 0; i < n; i++) crest((i + o) / n * TAU + (r() - 0.5) * 0.02, r0, h, w, c, e); };
    if (f < 6) each(R - tall * 0.95, tall * 0.8, 0.20, '#1c6684', 4, 0.5);
    each(R - tall * 0.45, tall * 1.02, 0.20, f > 5 ? '#1c6684' : '#3fa7c4', 4.5);
    if (f < 6) each(R - tall * 0.15, tall * 0.70, 0.13, '#a8e6ee', 0);
    if (f < 5) each(R + tall * 0.18, tall * 0.38, 0.08, '#fffdf2', 0);
    p.g.globalCompositeOperation = 'destination-out'; p.g.beginPath(); p.g.arc(0, 0, Math.max(0, R - tall * 0.86), 0, TAU); p.g.fill(); p.g.globalCompositeOperation = 'source-over';
    if (f > 3) p.dry((f - 3) * 14, R - tall, R + tall, r, 0.05);
  },
  // Coins jump to the next coin.
  coin(p, k, f) {
    const r = dice(50), coin = (x, y, s, w) => { const e = Array.from({length: 18}, (_, i) => { const [a, b] = at(i / 18 * TAU, s); return [x + a * w, y + b]; }); p.cut(e, '#f2b62e', 4.5); p.cut(e.map(([a, b]) => [x + (a - x) * 0.78, y + (b - y) * 0.78]), '#ffdf7e', 0); const q = s * 0.27; p.cut([[x - q * w, y - q], [x + q * w, y - q], [x + q * w, y + q], [x - q * w, y + q]], INK, 0); };
    if (f < 3) { p.cut(p.burst(12, [30, 56, 62][f], [60, 98, 99][f], r), ['#fff', '#ffd45a', '#ffd45a'][f], 5); if (f === 2) p.rub(p.burst(12, 44, 74, r, 0.13)); if (f) coin(0, 0, f === 1 ? 50 : 40, 1); return; }
    const q = (f - 3) / 4;
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.3 + r() * 0.3; const [x, y] = at(a, 40 + 46 * ease(q + 0.12)); coin(x, y, 15 * (1 - q * 0.72), 0.4 + 0.6 * Math.abs(Math.cos(f * 1.3 + i))); }
    if (f < 6) for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU, d = 62 + 9 * f; p.cut([at(a - 0.035, d - 12), at(a, d + 6 - f), at(a + 0.035, d - 12)], '#ffe9a0', 2.5); }
  },
  // Eomnamu: thorns out of the ground. Stands on the bottom edge.
  briar(p, k, f) {
    const h = [34, 118, 178, 168, 166, 132, 78, 26][f], r = dice(12);
    const spike = (x, lean, tall, w) => {
      const tip = [x + lean * tall, 92 - tall], body = [[x - w, 96], [x - w * 0.62 + lean * tall * 0.4, 92 - tall * 0.45], tip, [x + w * 0.70 + lean * tall * 0.4, 92 - tall * 0.42], [x + w, 96]];
      for (const [q, s] of [[0.24, -1], [0.38, 1], [0.55, -1], [0.68, 1]]) { const bx = x + lean * tall * q + s * w * (1 - q) * 0.7, by = 92 - tall * q; p.cut([[bx, by + 9], [bx + s * (15 - 8 * q), by - 9], [bx, by - 6]], '#e9cf96', 4); }
      p.cut(body, '#7c4a2a', 5.5); p.cut([[x - w * 0.55, 94], [x - w * 0.30 + lean * tall * 0.4, 92 - tall * 0.45], tip, [x + w * 0.05 + lean * tall * 0.4, 92 - tall * 0.42], [x + w * 0.1, 94]], '#c98a4c', 0); p.cut([[tip[0] - lean * tall * 0.22 - w * 0.34, tip[1] + tall * 0.22], tip, [tip[0] - lean * tall * 0.22 + w * 0.36, tip[1] + tall * 0.22]], '#fff0c4', 0);
    };
    spike(-46, -0.24, h * 0.62, 12); spike(48, 0.26, h * 0.58, 12); spike(-20, -0.09, h * 0.84, 14); spike(24, 0.12, h * 0.80, 14); spike(1, 0.01, h, 16);
    for (let i = 0; i < 9; i++) { const x = -72 + i * 18 + r() * 8, y = 92 - (f && f < 5 ? (10 + 34 * r()) * Math.sin(f / 5 * Math.PI) : 0), s = 5 + 5 * r(); p.cut([[x - s, y + 2], [x - s * 0.3, y - s], [x + s, y - s * 0.4], [x + s * 0.7, y + s * 0.6]], '#5a3f2a', 3); }
  },
  // A ghost comes undone: the cloud scroll from a painted beam, unwinding to a thread of ink. Takes a tint.
  cloud(p, k, f) {
    const s = [0.70, 0.98, 1.06, 1, 0.88, 0.74, 0.60, 0.44][f], up = [0, 2, 5, 9, 14, 20, 26, 32][f];
    const puffs = [[-40, 18, 36], [40, 20, 33], [2, -18, 46]].map(([x, y, q]) => [x * (0.8 + 0.35 * k), y * (0.8 + 0.3 * k) - up, q * s]);
    const lobe = ([x, y, q], c, e) => p.cut(Array.from({length: 11}, (_, i) => { const [a, b] = at(i / 11 * TAU + 0.2, q); return [x + a, y + b]; }), c, e);
    if (f < 6) { for (const q of puffs) lobe(q, '#fff', 7); for (const q of puffs) lobe(q, '#fff', 0); for (const [x, y, q] of puffs) lobe([x + q * 0.10, y + q * 0.36, q * 0.60], '#bcc6d6', 0); }
    puffs.forEach(([x, y, q], i) => p.curl(x, y, q * 0.70, i * 2.2 - 0.8 + k * 1.5, f < 6 ? 7 - f * 0.4 : 4.6 - (f - 6) * 1.6, INK, 1.05));
    if (f > 2 && f < 6) { const r = dice(5 + f); for (let i = 0; i < (f - 2) * 6; i++) { const [x, y] = at(r() * TAU, 66 * Math.sqrt(r())), q = 4 + 7 * r(); p.rub([[x - q * 2.6, y - up], [x, y - q * 0.6 - up], [x + q * 2.6, y + 2 - up], [x, y + q * 0.7 - up]]); } }
  },
  // One stroke of a wide brush: a wet head, and hairs that part behind it. Takes a tint.
  swipe(p, k, f) {
    const r = dice(70), head = [-1.7, -0.5, 0.45, 0.95, 1.15, 1.25, 1.32, 1.38][f], tail = [-2.4, -2.4, -2.2, -1.6, -0.8, -0.05, 0.6, 1.05][f], span = head - tail, n = 9;
    const hair = Array.from({length: n}, (_, i) => { const q = 60 + 36 * i / (n - 1), mid = 1 - Math.abs(i / (n - 1) - 0.56) * 1.5; return {q, a: tail + span * (0.52 - 0.52 * mid) * (0.35 + 0.9 * r()) + (f > 2 ? span * 0.25 * r() : 0), b: head - 0.16 * (1 - mid) - 0.10 * r(), w: (3.6 + 1.5 * r()) * (f > 4 ? 1 - (f - 4) * 0.2 : 1)}; });
    const lay = (h, m, c) => { const O = [], I = []; for (let i = 0; i <= 14; i++) { const t = i / 14, an = h.a + (h.b - h.a) * t, w = (h.w + m) * Math.min(1, t * 2.6 + 0.04) * (t > 0.92 ? 0.7 : 1); O.push(at(an, h.q + w)); I.push(at(an, h.q - w)); } p.cut([...O, ...I.reverse()], c, 0); };
    for (const h of hair) if (h.b > h.a) lay(h, 4.5, INK);
    for (const [i, h] of hair.entries()) if (h.b > h.a) lay(h, -0.2, i < 3 ? '#c3c9da' : '#fff');
  },
  // One loaded brush, once round. Takes a tint.
  enso(p, k, f) {
    const r = dice(81), R = [38, 58, 72, 81, 86, 89, 91, 92][f], w = [16, 17, 14, 11, 8, 5.5, 3.6, 2][f], from = 0.7;
    const O = [], I = [];
    for (let i = 0; i <= 44; i++) { const t = i / 44, a = from + t * TAU * 1.02, m = w * (0.55 + 0.45 * Math.sin(t * 9 + 1) ** 2) * (1 - 0.55 * t); O.push(at(a, R + m)); I.push(at(a, R - m * 0.8)); }
    p.cut([...O, ...I.reverse()], '#fff', f < 6 ? 4 : 2);
    p.dry(6 + f * 11, R - w, R + w, r, 0.055);
  },
  // Fire that stays: eight pictures of one flame, round and round. Stands on the bottom edge.
  flame(p, k, f) {
    const a = f / FRAMES * TAU, tongue = (x, h, w, lean, m) => [[x - w * m, 84], [x - w * 1.12 * m, 84 - h * 0.30], [x - w * 0.55 * m + lean * 0.4, 84 - h * 0.62 * m], [x + lean, 84 - h * m], [x + w * 0.42 * m + lean * 0.5, 84 - h * 0.58 * m], [x + w * 1.10 * m, 84 - h * 0.26], [x + w * m, 84]];
    const set = [[-30, 92 + 22 * Math.sin(a), 21, 13 * Math.sin(a + 1)], [32, 84 + 24 * Math.sin(a + 2.4), 20, 13 * Math.sin(a + 3)], [0, 152 + 20 * Math.sin(a + 4.2), 32, 17 * Math.sin(a + 4.6)]];
    for (const [x, h, w, l] of set) p.cut(tongue(x, h, w, l, 1), '#d8341a', 7);
    for (const [x, h, w, l] of set) p.cut(tongue(x, h, w, l, 1), '#d8341a', 0);
    for (const [x, h, w, l] of set) p.cut(tongue(x, h * 0.80, w * 0.74, l * 0.8, 1), '#ff8e24', 0);
    for (const [x, h, w, l] of set.slice(2)) p.cut(tongue(x, h * 0.52, w * 0.52, l * 0.5, 1), '#ffe28a', 0);
  },
  // What they throw at you: a thorned ember with a torn tail, flying to the right. Nothing else on the hill is this red.
  curse(p, k, f) {
    const a = f / FRAMES * TAU, w = i => Math.sin(a + i * 2.1);
    p.cut([[34, -25], [-20, -30 + 3 * w(0)], [-62, -19 + 5 * w(1)], [-40, -10], [-97, 0 + 7 * w(2)], [-42, 9], [-66, 21 + 5 * w(3)], [-20, 30 + 3 * w(4)], [34, 25]], '#c3123f', 6);
    p.cut(Array.from({length: 16}, (_, i) => at(a / 4 + i / 16 * TAU, i % 2 ? 33 : 47).map((v, j) => j ? v : v + 40)), '#ff2350', 7);
    p.cut(Array.from({length: 8}, (_, i) => at(a / 4 + i / 8 * TAU, 21).map((v, j) => j ? v : v + 40)), CREAM, 0);
  },
  // A gob of ink off the brush, eight throws of it, flying to the right.
  ink(p, k, f) {
    const r = dice(300 + f * 7), hairs = Array.from({length: 6}, (_, i) => [-24 + i * 9.6, 58 + 72 * r()]);
    const blob = m => { for (const [y, l] of hairs) p.cut([[36, y * 0.9 - 6 - m], [36 - l, y * 1.15], [36, y * 0.9 + 6 + m]], m ? '#cfc4ff' : '#33245c', 0); p.cut(Array.from({length: 14}, (_, i) => at(i / 14 * TAU, (31 + 5 * r()) + m).map((v, j) => j ? v : v + 48)), m ? '#cfc4ff' : '#33245c', 0); };
    blob(4); blob(0);
    p.cut([[34, -19], [58, -22], [66, -13], [48, -12]], '#8d7be0', 0);
  },
  // The ring that opens when you stand your ground, one quarter of it: a painted band for each hero.
  ring(p, k, f) {
    const g = p.g; g.translate(-100, -100); g.scale(2, 2);
    const arc = (q, w, c) => { g.beginPath(); g.arc(0, 0, q, -0.2, Math.PI / 2 + 0.2); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
    const [base, one, two, three] = [['#1f4f86', '#ffd45a', '#f6efe0', '#d8432c'], ['#1c6b58', '#7ad0a8', '#f6efe0', '#17335c'], ['#b8405a', '#fff3e0', '#ffc9b8', '#ffd45a'], ['#1d3f7a', '#e8412e', '#ffd45a', '#fffaf0']][f % 4];
    arc(91, 13, INK); arc(91, 10, base);
    const n = 12;
    for (let i = -1; i <= n; i++) {
      const a = (i + 0.5) / n * Math.PI / 2, d = Math.PI / 2 / n, on = (b, q) => at(a + b * d, q);
      if (f % 4 === 0) { p.cut(Array.from({length: 10}, (_, j) => { const [x, y] = on(0, 91), [u, v] = at(j / 10 * TAU, 3.4); return [x + u, y + v]; }), i % 3 ? one : three, 1.1); }
      else if (f % 4 === 1) for (const [q, c] of [[1, one], [0.62, two], [0.30, three]]) p.cut([...Array.from({length: 7}, (_, j) => { const t = (j / 6 - 0.5) * 2; return on(t * 0.5 * q, 86.4 + 9 * q * Math.sqrt(1 - t * t * 0.96)); })], c, q === 1 ? 0.9 : 0);
      else if (f % 4 === 2) for (let j = 0; j < 5; j++) { const [x, y] = on(0, 91), [u, v] = at(j / 5 * TAU + a, 2.5); p.cut(Array.from({length: 7}, (_, m) => { const [s, t] = at(m / 7 * TAU, 1.8); return [x + u + s, y + v + t]; }), i % 2 ? one : two, 0); if (j === 4) p.cut(Array.from({length: 6}, (_, m) => { const [s, t] = at(m / 6 * TAU, 1.5); return [x + s, y + t]; }), three, 0); }
      else p.cut([on(-0.5, 86.4), on(0, 86.4), on(0.62, 95.6), on(0.12, 95.6)], [one, two, three][(i + 3) % 3], 0.8);
    }
    arc(84.6, 1.3, one); arc(97.4, 1.3, one);
  },
};

export function paintStrokes() {
  const names = Object.keys(DRAW), c = document.createElement('canvas'), W = CELL * FRAMES, H = CELL * names.length, row = {};
  c.width = W; c.height = H;
  const g = c.getContext('2d'), p = painter(g), k = (CELL / 2 - 4) / 100;
  g.lineJoin = 'miter'; g.miterLimit = 3; g.lineCap = 'butt';
  names.forEach((name, j) => {
    row[name] = j;
    for (let f = 0; f < FRAMES; f++) { g.save(); g.beginPath(); g.rect(f * CELL + 1, j * CELL + 1, CELL - 2, CELL - 2); g.clip(); g.translate((f + 0.5) * CELL, (j + 0.5) * CELL); g.scale(k, k); DRAW[name](p, f / (FRAMES - 1), f); g.restore(); }
  });
  // Where one picture lies on the sheet.
  return {canvas: c, cell: (name, f) => { const x = Math.max(0, Math.min(FRAMES - 1, f | 0)), y = row[name]; return [(x * CELL + 1) / W, (y * CELL + 1) / H, ((x + 1) * CELL - 1) / W, ((y + 1) * CELL - 1) / H]; }};
}
