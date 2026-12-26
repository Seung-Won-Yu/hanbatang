// One village under the moon: three quarters that meet at the hill you start on, the places in them, and the ground itself.
// Heights and ground live on one grid that both the rules and the picture read.
import {dice} from './dice.js';

// Mist closes in at EDGE. Ghosts come out of it; you cannot go in, so you are never pushed to the rim of the screen.
export const SIZE = 5200, CELL = 10, N = SIZE / CELL + 1, EDGE = 240;
export const LEAVES = 0, MUD = 1, WATER = 2, PATH = 3;

// `ways` are the kinds of treasure a quarter gives up twice as easily; see RELICS.
export const ZONES = {
  market: {name: '장터', line: '돈 버는 보물과 막는 보물이 잘 나와요', ways: ['coin', 'guard']},
  ridge: {name: '은행나무 고개', line: '달리는 보물과 급소 보물이 잘 나와요', ways: ['run', 'crit']},
  grove: {name: '대숲', line: '많이 맞히는 보물과 버티는 보물이 잘 나와요', ways: ['hit', 'stand']},
};
export const QUARTERS = Object.keys(ZONES);

// name: [solid radius, flat radius around it]
export const SOLID = {
  house: [62, 120], spring: [66, 110], lantern: [44, 80], ginkgo: [78, 118], jangseung: [40, 60], scarecrow: [54, 90], cairn: [44, 70], reed: [0, 40], rock: [26, 44], stall: [54, 84],
  mat: [0, 170], jar: [40, 80], peddler: [54, 100], tavern: [92, 150], shrine: [80, 130], grave: [84, 140], sotdae: [0, 24], mortar: [42, 90], well: [38, 80], dolmen: [122, 210], crocks: [0, 0], bamboo: [0, 0],
};
// What stands where. The first jar and the dolmen belong to no quarter.
const PLACES = {
  market: ['peddler', 'peddler', 'tavern', 'mortar', 'shrine', 'jar', 'jar', 'jar', 'jar'],
  ridge: ['sotdae', 'sotdae', 'sotdae', 'grave', 'tavern', 'shrine', 'shrine', 'jar', 'jar', 'jar'],
  grove: ['grave', 'grave', 'well', 'mortar', 'peddler', 'shrine', 'shrine', 'jar', 'jar', 'jar'],
};
const DRESSING = {
  market: [['house', 5], ['mat', 3], ['lantern', 5], ['scarecrow', 2], ['reed', 4], ['rock', 3]],
  ridge: [['ginkgo', 8], ['cairn', 7], ['lantern', 2], ['rock', 9], ['reed', 5]],
  grove: [['spring', 3], ['cairn', 3], ['lantern', 1], ['rock', 5], ['reed', 5]],
};
const CROCKS = 12, TAU = Math.PI * 2, STEP = 160;

const smooth = t => (t = Math.max(0, Math.min(1, t))) * t * (3 - 2 * t);
// The borders between quarters wander a little. The ground shader bends them the same way.
export const bend = r => 0.24 * Math.sin(r * 0.0019 + 1) + 0.1 * Math.sin(r * 0.0053);

export function raise(seed) {
  const roll = dice(seed), h = new Float32Array(N * N), spill = new Uint8Array(N * N * 4), mid = SIZE / 2;
  const start = {x: mid + roll.range(-330, 330), y: mid + roll.range(-330, 330)}, turn = roll.range(0, TAU), order = [...QUARTERS];
  for (let i = 2; i > 0; i--) { const j = Math.floor(roll() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const sector = (x, y) => { const r = Math.hypot(x - start.x, y - start.y), t = (Math.atan2(y - start.y, x - start.x) + bend(r) - turn) / TAU * 3; return ((t % 3) + 3) % 3; };
  const zone = (x, y) => order[Math.min(2, sector(x, y) | 0)];
  // A spot in a quarter, off its borders and out of the mist.
  const spot = (where, m, close = 430) => {
    for (let i = 0; i < 400; i++) {
      const x = roll.range(m, SIZE - m), y = roll.range(m, SIZE - m), r = Math.hypot(x - start.x, y - start.y);
      if (r < close || zone(x, y) !== where) continue;
      const t = sector(x, y) % 1;
      if (Math.min(t, 1 - t) * r * TAU / 3 > 110 || i > 200) return {x, y};
    }
    return {x: roll.range(m, SIZE - m), y: roll.range(m, SIZE - m)};
  };
  // Of a handful of spots, the one farthest from what is already there: even spacing without a grid.
  const apart = (where, m, others, tries = 24, close) => {
    let best = null, far = -1;
    for (let i = 0; i < tries; i++) { const s = spot(where, m, close); let d = 1e9; for (const o of others) d = Math.min(d, Math.hypot(o.x - s.x, o.y - s.y) - (o.r > 120 ? o.r * 0.5 : 0)); if (d > far) { far = d; best = s; } }
    return best;
  };

  const hills = [{x: start.x, y: start.y, r: 330, h: 135}];
  const rise = (where, count, lo, hi, k0, k1) => { for (let i = 0; i < count; i++) { const s = apart(where, 330, hills, 14, 520), r = roll.range(lo, hi); hills.push({...s, r, h: r * roll.range(k0, k1), where}); } };
  rise('ridge', 9, 280, 400, 0.34, 0.42);
  rise('grove', 3, 260, 360, 0.16, 0.24);
  rise('market', 1, 260, 320, 0.10, 0.15);

  const props = [], places = [], walls = [], paths = [];
  const free = (x, y, r) => props.every(p => Math.hypot(p.x - x, p.y - y) > p.flat + r) && Math.hypot(x - start.x, y - start.y) > 180 + r;
  const onFlank = (x, y) => hills.some(o => o.h > 60 && Math.abs(Math.hypot(o.x - x, o.y - y) / o.r - 0.62) < 0.34);
  const add = (kind, x, y, more) => { const [r, flat] = SOLID[kind], p = {kind, x, y, r, flat, id: props.length, ...more}; props.push(p); return p; };
  const settle = (kind, x, y, where, more) => { const p = add(kind, x, y, {where, ...more}); places.push(p); return p; };

  // One free jar waits at the foot of the first slope.
  const down = roll.range(0, TAU);
  settle('jar', start.x + Math.cos(down) * 560, start.y + Math.sin(down) * 560, zone(start.x + Math.cos(down) * 560, start.y + Math.sin(down) * 560), {first: true});

  // The market street: two rows of stalls facing each other, lamps at both ends.
  const street = (() => {
    let best = null, far = -1;
    for (let i = 0; i < 30; i++) { const s = spot('market', 760, 700), d = -Math.abs(Math.hypot(s.x - start.x, s.y - start.y) - 1050) - hills.reduce((w, o) => w + Math.max(0, o.r + 420 - Math.hypot(o.x - s.x, o.y - s.y)), 0); if (!best || d > far) { far = d; best = s; } }
    const a = roll.range(-0.45, 0.45), c = Math.cos(a), s = Math.sin(a), at = (u, v) => [best.x + c * u - s * v, best.y + s * u + c * v];
    for (let i = 0; i < 4; i++) for (const side of [-1, 1]) if (free(...at((i - 1.5) * 205 + side * 26, side * 178), 60)) add('stall', ...at((i - 1.5) * 205 + side * 26, side * 178));
    for (const u of [-520, 520]) if (free(...at(u, 0), 60)) add('lantern', ...at(u, u > 0 ? 70 : -70));
    return {...best, at};
  })();

  // The dolmen lies as far out as the mist allows.
  { let best = null, far = 0; for (let i = 0; i < 40; i++) { const x = roll.range(EDGE + 330, SIZE - EDGE - 330), y = roll.range(EDGE + 330, SIZE - EDGE - 330), d = Math.hypot(x - start.x, y - start.y) - (onFlank(x, y) ? 500 : 0) - Math.max(0, 900 - Math.hypot(x - street.x, y - street.y)); if (d > far) { far = d; best = {x, y}; } } settle('dolmen', best.x, best.y, zone(best.x, best.y)); }

  for (const where of QUARTERS) {
    const slopes = hills.filter(o => o.where === where && o.h > 95).sort((a, b) => b.h - a.h);
    for (const kind of PLACES[where]) {
      if (kind === 'sotdae') {
        // Somewhere on the flank of a hill. Which side is settled once the ground is made.
        const o = slopes.shift() || hills[1];
        settle('sotdae', o.x + o.r * 0.72, o.y, where, {top: o});
        continue;
      }
      let best = null, far = -1e9;
      for (let i = 0; i < 46; i++) { const s = spot(where, EDGE + 90 + SOLID[kind][1] * 0.5, 560); if (!free(s.x, s.y, SOLID[kind][1])) continue; let d = Math.min(900, ...places.map(o => Math.hypot(o.x - s.x, o.y - s.y))) - (onFlank(s.x, s.y) ? 420 : 0) - (Math.hypot(s.x - street.x, s.y - street.y) < 560 ? 260 : 0); if (d > far) { far = d; best = s; } }
      if (best) settle(kind, best.x, best.y, where);
    }
  }
  // Feet have worn a path from place to place; follow it and it leads somewhere.
  for (let q = 0; q < 3; q++) {
    const a = turn + (q + 0.5) / 3 * TAU - bend(600), gate = {x: start.x + Math.cos(a) * 600, y: start.y + Math.sin(a) * 600}, where = order[q];
    const left = places.filter(p => p.where === where && p.kind !== 'sotdae');
    if (where === 'market') left.push(street);
    for (const side of [-1, 1]) { const x = gate.x - Math.sin(a) * 104 * side, y = gate.y + Math.cos(a) * 104 * side; if (free(x, y, 40)) add('jangseung', x, y); }
    paths.push([start, gate]);
    for (let from = gate; left.length;) {
      left.sort((m, n) => Math.hypot(m.x - from.x, m.y - from.y) - Math.hypot(n.x - from.x, n.y - from.y));
      const to = left.shift();
      paths.push([from, to]);
      from = to;
    }
  }
  const worn = [];
  for (const [from, to] of paths) {
    const d = Math.hypot(to.x - from.x, to.y - from.y) || 1, n = Math.ceil(d / 14), px = -(to.y - from.y) / d, py = (to.x - from.x) / d, bow = roll.range(-0.15, 0.15) * Math.min(d, 900), wob = roll.range(0, 6);
    for (let i = 0; i <= n; i++) { const t = i / n, s = Math.sin(t * Math.PI), off = s * bow + Math.sin(t * d * 0.012 + wob) * 14 * s; worn.push({x: from.x + (to.x - from.x) * t + px * off, y: from.y + (to.y - from.y) * t + py * off, r: 34 + 7 * Math.sin(i * 0.7)}); }
  }

  // Bamboo stands in rows that run outward from the hill, so the grove is all lanes. Paths and clearings stay open.
  for (let r = 560, row = 0; r < SIZE; r += 400, row++) for (let a = 0; a < TAU; a += 236 / (r + 150)) {
    const at = a + (row % 2 ? 118 / (r + 150) : 0) + roll.range(-0.03, 0.03), n = roll() < 0.3 ? 5 : 4, sway = roll.range(-0.3, 0.3), x = start.x + Math.cos(at) * r, y = start.y + Math.sin(at) * r, c = Math.cos(at + sway), s = Math.sin(at + sway), x2 = x + c * 74 * (n - 1), y2 = y + s * 74 * (n - 1);
    if (roll() < 0.05 || [[x, y], [x2, y2]].some(([u, v]) => u < 170 || v < 170 || u > SIZE - 170 || v > SIZE - 170 || zone(u, v) !== 'grove')) continue;
    const w = {x, y, x2, y2, dx: x2 - x, dy: y2 - y, ll: (x2 - x) ** 2 + (y2 - y) ** 2, r: 34, tall: true, kind: 'bamboo'};
    const gap = (u, v) => { const t = Math.max(0, Math.min(1, ((u - x) * w.dx + (v - y) * w.dy) / w.ll)); return Math.hypot(u - x - w.dx * t, v - y - w.dy * t); };
    if (props.some(p => gap(p.x, p.y) < p.r + 128) || worn.some(p => gap(p.x, p.y) < 84)) continue;
    walls.push(w);
    for (let i = 0; i < n; i++) add('bamboo', x + c * 74 * i + roll.range(-7, 7), y + s * 74 * i + roll.range(-7, 7), {k: roll.range(0.88, 1.12), flip: roll() < 0.5});
  }
  const clear = (x, y, r) => walls.every(w => { const t = Math.max(0, Math.min(1, ((x - w.x) * w.dx + (y - w.y) * w.dy) / w.ll)); return Math.hypot(x - w.x - w.dx * t, y - w.y - w.dy * t) > w.r + r; });
  for (const where of QUARTERS) for (const [kind, count] of DRESSING[where]) for (let i = 0; i < count; i++) for (let k = 0; k < 50; k++) {
    const {x, y} = spot(where, kind === 'rock' || kind === 'reed' ? 170 : EDGE + 60, 330), [r, flat] = SOLID[kind];
    if (!free(x, y, flat) || !clear(x, y, r + 46) || r && worn.some(p => Math.hypot(p.x - x, p.y - y) < r + 44) || kind !== 'cairn' && onFlank(x, y) && k < 34) continue;
    add(kind, x, y);
    break;
  }
  // Crocks by the wayside, there to be run through.
  for (const where of QUARTERS) for (let i = 0; i < CROCKS; i++) for (let k = 0; k < 40; k++) {
    const by = worn[Math.floor(roll() * worn.length)], far = roll.range(50, 130), a = roll.range(0, TAU), x = by.x + Math.cos(a) * far, y = by.y + Math.sin(a) * far;
    if (zone(x, y) !== where || !clear(x, y, 34) || x < EDGE + 40 || y < EDGE + 40 || x > SIZE - EDGE - 40 || y > SIZE - EDGE - 40 || props.some(p => Math.hypot(p.x - x, p.y - y) < p.r + 54) || Math.hypot(x - start.x, y - start.y) < 260) continue;
    add('crocks', x, y);
    break;
  }

  // The lie of the land
  const each = (x, y, r, f) => { for (let j = Math.max(0, Math.floor((y - r) / CELL)); j <= Math.min(N - 1, Math.ceil((y + r) / CELL)); j++) for (let i = Math.max(0, Math.floor((x - r) / CELL)); i <= Math.min(N - 1, Math.ceil((x + r) / CELL)); i++) f(j * N + i, i * CELL, j * CELL); };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i * CELL, y = j * CELL; h[j * N + i] = 5 * Math.sin(x * 0.011 + 1.3 * Math.sin(y * 0.007)) + 4 * Math.sin(y * 0.013 + Math.sin(x * 0.009) * 1.7); }
  for (const o of hills) each(o.x, o.y, o.r * 1.25, (k, x, y) => { const d = Math.hypot(o.x - x, o.y - y) / o.r; if (d < 1.25) h[k] += o.h * smooth(1 - d / 1.25); });
  for (let i = 0; i < 20; i++) {
    const a = roll.range(0, Math.PI), f = {...spot(i < 13 ? 'ridge' : 'grove', 300, 300), c: Math.cos(a), s: Math.sin(a), bend: roll.range(-0.0006, 0.0006), w: roll.range(34, 60), h: roll.range(14, 26), len: roll.range(320, 700)};
    each(f.x, f.y, f.len + 160, (k, x, y) => { const dx = x - f.x, dy = y - f.y, along = dx * f.c + dy * f.s, off = -dx * f.s + dy * f.c + along * along * f.bend; if (Math.abs(along) < f.len && Math.abs(off) < f.w * 2.6) h[k] += f.h * Math.exp(-((off / f.w) ** 2)) * smooth((f.len - Math.abs(along)) / 160); });
  }
  const at = (x, y) => {
    const gx = Math.max(0, Math.min(N - 1.001, x / CELL)), gy = Math.max(0, Math.min(N - 1.001, y / CELL)), i = gx | 0, j = gy | 0, u = gx - i, w = gy - j, k = j * N + i;
    return (h[k] * (1 - u) + h[k + 1] * u) * (1 - w) + (h[k + N] * (1 - u) + h[k + N + 1] * u) * w;
  };
  // A sotdae goes where a run at the hill gains the most over a walk, and its prize hangs just out of a walker's reach.
  const reach = (x, y, a, v) => { let top = 0; for (let d = 40; d <= 340; d += 10) { const t = (d - 44) / v; if (t < 0) continue; top = Math.max(top, at(x + Math.cos(a) * d, y + Math.sin(a) * d) + 345 * t - 525 * t * t); } return top; };
  for (const p of places) if (p.kind === 'sotdae') {
    let far = -1;
    for (let i = 0; i < 20; i++) for (const k of [0.62, 0.78, 0.94]) {
      const a = i / 20 * TAU, x = p.top.x + Math.cos(a) * p.top.r * k, y = p.top.y + Math.sin(a) * p.top.r * k;
      if (x < EDGE + 60 || y < EDGE + 60 || x > SIZE - EDGE - 60 || y > SIZE - EDGE - 60 || props.some(q => q !== p && Math.hypot(q.x - x, q.y - y) < (q.lamp || q.where ? 330 : q.flat + 60))) continue;
      let walk = 0, run = 0;
      for (let j = 0; j < 12; j++) { walk = Math.max(walk, reach(x, y, j / 12 * TAU, 172)); run = Math.max(run, reach(x, y, j / 12 * TAU, 275)); }
      if (run - walk > far) { far = run - walk; p.x = x; p.y = y; p.perch = walk - at(x, y) + Math.min(9, (run - walk) * 0.45); }
    }
    p.perch ??= 104;
  }
  for (const p of props) if (p.flat) {
    const level = at(p.x, p.y), wide = p.flat * 1.55;
    each(p.x, p.y, wide, (k, x, y) => { h[k] += (level - h[k]) * smooth((wide - Math.hypot(x - p.x, y - p.y)) / (wide - p.flat * 0.75)); });
  }
  for (const p of props) p.z = at(p.x, p.y);
  // Every place has a lamp beside it, dark until somebody comes.
  for (const p of places) { const side = p.x < mid ? 1 : -1, off = p.kind === 'sotdae' ? 42 : p.r + 30; p.lamp = {x: p.x + side * off, y: p.y + (p.kind === 'sotdae' ? 14 : p.r * 0.55 + 14)}; p.lamp.z = at(p.lamp.x, p.lamp.y); }

  // What lies on it
  const stamp = (kind, x, y, r, soft = 2.2) => each(x, y, r, (k, u, v) => { const d = Math.hypot(u - x, v - y) / r; if (d < 1) spill[k * 4 + kind] = Math.max(spill[k * 4 + kind], 255 * smooth((1 - d) * soft)); });
  // Ginkgo leaves drift downhill; where the ground is level they keep their last heading.
  const drift = (x, y, a, steps, w) => {
    for (let i = 0; i < steps; i++) {
      stamp(LEAVES, x, y, w * (0.85 + 0.25 * Math.sin(i * 0.21)) * Math.min(1, (steps - i) / 12) * 1.4, 1.1);
      const gx = at(x + 12, y) - at(x - 12, y), gy = at(x, y + 12) - at(x, y - 12), g = Math.hypot(gx, gy);
      if (g > 1.5) { const want = Math.atan2(-gy, -gx); a += Math.atan2(Math.sin(want - a), Math.cos(want - a)) * 0.12; }
      x += Math.cos(a) * 12;
      y += Math.sin(a) * 12;
      if (x < 90 || y < 90 || x > SIZE - 90 || y > SIZE - 90) break;
    }
  };
  drift(start.x + Math.cos(down) * 70, start.y + Math.sin(down) * 70, down, 40, 62);
  for (const p of props) {
    if (p.kind === 'ginkgo') { stamp(LEAVES, p.x, p.y, 190, 1.1); for (let i = 0; i < 2; i++) { const a = roll.range(0, 7); drift(p.x + Math.cos(a) * 90, p.y + Math.sin(a) * 90, a, Math.floor(roll.range(38, 62)), 60); } }
    const blob = (kind, r) => { const a = roll.range(0, 7); for (let i = 0; i < 5; i++) stamp(kind, p.x + Math.cos(a) * r * 1.1 + roll.range(-0.5, 0.5) * r, p.y + Math.sin(a) * r * 1.1 + roll.range(-0.4, 0.4) * r, r * roll.range(0.5, 0.95)); };
    if (p.kind === 'spring') blob(WATER, 120);
    if (p.kind === 'scarecrow') blob(MUD, 100);
    if (p.kind === 'tavern' || p.kind === 'house' || p.kind === 'peddler') for (let i = 0; i < 4; i++) stamp(PATH, p.x + roll.range(-70, 70), p.y + 40 + roll.range(-50, 60), roll.range(90, 130), 1.5);
  }
  for (let u = -480; u <= 480; u += 60) for (const v of [-70, 70]) stamp(PATH, ...street.at(u, v + roll.range(-24, 24)), roll.range(120, 165), 1.7);
  for (const p of worn) stamp(PATH, p.x, p.y, p.r);

  const wet = (x, y, kind) => {
    const i = Math.round(x / CELL), j = Math.round(y / CELL);
    return i >= 0 && j >= 0 && i < N && j < N ? spill[(j * N + i) * 4 + kind] / 255 : 0;
  };
  // Solid things by square, so a crowd only ever asks about what is next to it.
  const solids = [...props.filter(p => p.r > 0), ...walls], wide = Math.ceil(SIZE / STEP), squares = Array.from({length: wide * wide}, () => []), none = [];
  for (const p of solids) {
    const m = p.r + 62, x2 = p.x2 ?? p.x, y2 = p.y2 ?? p.y;
    for (let j = Math.max(0, Math.floor((Math.min(p.y, y2) - m) / STEP)); j <= Math.min(wide - 1, Math.floor((Math.max(p.y, y2) + m) / STEP)); j++) for (let i = Math.max(0, Math.floor((Math.min(p.x, x2) - m) / STEP)); i <= Math.min(wide - 1, Math.floor((Math.max(p.x, x2) + m) / STEP)); i++) squares[j * wide + i].push(p);
  }
  return {
    seed, start, turn, order, down, h, spill, props, places, solids, walls, height: at, wet, zone,
    crocks: props.filter(p => p.kind === 'crocks'),
    near: (x, y) => squares[Math.floor(y / STEP) * wide + Math.floor(x / STEP)] || none,
    slope: (x, y) => [(at(x + 8, y) - at(x - 8, y)) / 16, (at(x, y + 8) - at(x, y - 8)) / 16],
  };
}
