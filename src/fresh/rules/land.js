// One village under the moon: three quarters that meet at the hill you start on, the places in them, and the ground itself.
// Heights and ground live on one grid that both the rules and the picture read. What each village is made of is in towns.js.
import {dice} from './dice.js';
import {TOWNS} from './towns.js';

// Mist closes in at EDGE. Ghosts come out of it; you cannot go in, so you are never pushed to the rim of the screen.
export const SIZE = 5200, CELL = 10, N = SIZE / CELL + 1, EDGE = 240;
export const LEAVES = 0, MUD = 1, WATER = 2, PATH = 3;

// name: [solid radius, flat radius around it]
export const SOLID = {
  house: [62, 120], spring: [66, 110], lantern: [44, 80], ginkgo: [78, 118], jangseung: [40, 60], scarecrow: [54, 90], cairn: [44, 70], reed: [0, 40], rock: [26, 44], stall: [54, 84],
  mat: [0, 170], jar: [40, 80], peddler: [54, 100], tavern: [92, 150], shrine: [80, 130], grave: [84, 140], sotdae: [0, 24], mortar: [42, 90], well: [38, 80], dolmen: [122, 210], crocks: [0, 0], bamboo: [0, 0],
  reedbed: [0, 50], pagoda: [50, 86], plinth: [36, 60], stonelamp: [24, 56], boat: [62, 96], willow: [40, 90], totem: [20, 44], rampart: [0, 0], banner: [14, 40], deadtree: [40, 86], beaconfire: [26, 56], silvergrass: [0, 40], gatehouse: [108, 170], ribs: [0, 44],
  pass: [0, 120], toad: [34, 62], captive: [42, 78], foxbead: [0, 54], rollbook: [28, 56],
};
// What nobody has told you about: not on the map, and no lamp beside it.
export const SECRET = {toad: 0, captive: 1, foxbead: 1, rollbook: 2};
const CROCKS = 12, TAU = Math.PI * 2, STEP = 160;

const smooth = t => (t = Math.max(0, Math.min(1, t))) * t * (3 - 2 * t);
// The borders between quarters wander a little. The ground shader bends them the same way.
export const bend = r => 0.24 * Math.sin(r * 0.0019 + 1) + 0.1 * Math.sin(r * 0.0053);

export function raise(seed, town = 0, secrets = ['toad', 'captive']) {
  const Q = TOWNS[town].quarters, QUARTERS = Object.keys(Q);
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
  for (const where of QUARTERS.toSorted((p, q) => Q[q].lay.hills[0] - Q[p].lay.hills[0])) rise(where, ...Q[where].lay.hills);
  // A levee is a long bank that runs down from one end to the other: get up on it and it carries you.
  const levees = [];
  for (const where of QUARTERS) for (let i = 0; i < (Q[where].lay.levees || 0); i++) {
    let best = null, far = -1;
    for (let k = 0; k < 30; k++) {
      const s = spot(where, 620, 760), a = roll.range(0, TAU), d = Math.min(...levees.map(o => Math.hypot(o.x - s.x, o.y - s.y)), 1200) - hills.reduce((w, o) => w + Math.max(0, o.r + 260 - Math.hypot(o.x - s.x, o.y - s.y)), 0) * 0.6 - [-1, 1].reduce((w, e) => w + (zone(s.x + Math.cos(a) * 480 * e, s.y + Math.sin(a) * 480 * e) === where ? 0 : 400), 0);
      if (!best || d > far) { far = d; best = {...s, a, c: Math.cos(a), s: Math.sin(a), len: roll.range(560, 720), w: roll.range(105, 130), top: roll.range(120, 150), dry: Q[where].lay.dry}; }
    }
    levees.push(best);
  }

  const props = [], places = [], walls = [], paths = [];
  const free = (x, y, r) => props.every(p => Math.hypot(p.x - x, p.y - y) > p.flat + r) && Math.hypot(x - start.x, y - start.y) > 180 + r;
  const bankAt = (o, x, y) => { const dx = x - o.x, dy = y - o.y, along = dx * o.c + dy * o.s, off = -dx * o.s + dy * o.c, e = Math.abs(along) - o.len; return {along: along / o.len, off: Math.hypot(off, Math.max(0, e)), beyond: e > 0}; };
  const onFlank = (x, y) => hills.some(o => o.h > 60 && Math.abs(Math.hypot(o.x - x, o.y - y) / o.r - 0.62) < 0.34) || levees.some(o => bankAt(o, x, y).off < o.w * 1.7);
  const add = (kind, x, y, more) => { const [r, flat] = SOLID[kind], p = {kind, x, y, r, flat, id: props.length, ...more}; props.push(p); return p; };
  const settle = (kind, x, y, where, more) => { const p = add(kind, x, y, {where, ...more}); places.push(p); return p; };

  // One free jar waits at the foot of the first slope.
  const down = roll.range(0, TAU), OFF = 770;
  settle('jar', start.x + Math.cos(down) * OFF, start.y + Math.sin(down) * OFF, zone(start.x + Math.cos(down) * OFF, start.y + Math.sin(down) * OFF), {first: true});

  // The market street: two rows of stalls facing each other, lamps at both ends.
  const main = QUARTERS.find(k => Q[k].lay.street), street = main && (() => {
    let best = null, far = -1;
    for (let i = 0; i < 30; i++) { const s = spot(main, 760, 700), d = -Math.abs(Math.hypot(s.x - start.x, s.y - start.y) - 1050) - hills.reduce((w, o) => w + Math.max(0, o.r + 420 - Math.hypot(o.x - s.x, o.y - s.y)), 0); if (!best || d > far) { far = d; best = s; } }
    const a = roll.range(-0.45, 0.45), c = Math.cos(a), s = Math.sin(a), at = (u, v) => [best.x + c * u - s * v, best.y + s * u + c * v];
    for (let i = 0; i < 4; i++) for (const side of [-1, 1]) if (free(...at((i - 1.5) * 205 + side * 26, side * 178), 60)) add('stall', ...at((i - 1.5) * 205 + side * 26, side * 178));
    for (const u of [-520, 520]) if (free(...at(u, 0), 60)) add('lantern', ...at(u, u > 0 ? 70 : -70));
    return {...best, at};
  })();

  // The dolmen lies as far out as the mist allows.
  { let best = null, far = 0; for (let i = 0; i < 40; i++) { const x = roll.range(EDGE + 330, SIZE - EDGE - 330), y = roll.range(EDGE + 330, SIZE - EDGE - 330), d = Math.hypot(x - start.x, y - start.y) - (onFlank(x, y) ? 500 : 0) - (street ? Math.max(0, 900 - Math.hypot(x - street.x, y - street.y)) : 0); if (d > far) { far = d; best = {x, y}; } } settle('dolmen', best.x, best.y, zone(best.x, best.y)); }

  for (const where of QUARTERS) {
    const slopes = hills.filter(o => o.where === where && o.h > 95).sort((a, b) => b.h - a.h);
    for (const kind of Q[where].places) {
      if (kind === 'sotdae') {
        // Somewhere on the flank of a hill. Which side is settled once the ground is made.
        const o = slopes.shift() || hills[1];
        settle('sotdae', o.x + o.r * 0.72, o.y, where, {top: o});
        continue;
      }
      let best = null, far = -1e9;
      for (let i = 0; i < 46; i++) { const s = spot(where, EDGE + 90 + SOLID[kind][1] * 0.5, 560); if (!free(s.x, s.y, SOLID[kind][1])) continue; let d = Math.min(900, ...places.map(o => Math.hypot(o.x - s.x, o.y - s.y))) - (onFlank(s.x, s.y) ? 420 : 0) - (street && Math.hypot(s.x - street.x, s.y - street.y) < 560 ? 260 : 0); if (d > far) { far = d; best = s; } }
      if (best) settle(kind, best.x, best.y, where);
    }
  }
  // Things nobody mentions, well away from the start and from everything else.
  const hidden = [];
  for (const kind of secrets) if (SECRET[kind] === town) {
    let best = null, far = -1e9;
    for (let i = 0; i < 60; i++) { const s = spot(roll.pick(QUARTERS), EDGE + 120, 1100); if (!free(s.x, s.y, SOLID[kind][1])) continue; const d = Math.min(900, ...places.map(o => Math.hypot(o.x - s.x, o.y - s.y))) - (onFlank(s.x, s.y) ? 420 : 0); if (d > far) { far = d; best = s; } }
    if (best) hidden.push(add(kind, best.x, best.y, {secret: true}));
  }
  // Feet have worn a path from place to place; follow it and it leads somewhere.
  for (let q = 0; q < 3; q++) {
    const a = turn + (q + 0.5) / 3 * TAU - bend(600), gate = {x: start.x + Math.cos(a) * 600, y: start.y + Math.sin(a) * 600}, where = order[q];
    const left = places.filter(p => p.where === where && p.kind !== 'sotdae');
    if (where === main) left.push(street);
    for (const side of [-1, 1]) { const x = gate.x - Math.sin(a) * 104 * side, y = gate.y + Math.cos(a) * 104 * side; if (free(x, y, 40)) add(['jangseung', 'totem', 'banner'][town], x, y); }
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

  // Is there a path within r of here? The trodden spots are kept by square, because the ground asks this tens of thousands of times.
  const PACE = 128, trod = new Map();
  for (const p of worn) { const k = Math.floor(p.y / PACE) * 1000 + Math.floor(p.x / PACE), l = trod.get(k); if (l) l.push(p); else trod.set(k, [p]); }
  const onPath = (x, y, r) => {
    for (let j = Math.floor((y - r) / PACE); j <= Math.floor((y + r) / PACE); j++) for (let i = Math.floor((x - r) / PACE); i <= Math.floor((x + r) / PACE); i++) { const l = trod.get(j * 1000 + i); if (l) for (const p of l) if ((p.x - x) ** 2 + (p.y - y) ** 2 < r * r) return true; }
    return false;
  };
  // A line of something solid, if nothing that matters is in its way: walls to go round, or over if they are low enough to jump.
  const fence = (kind, x, y, x2, y2, gap, r, tall, clear) => {
    if ([[x, y], [x2, y2]].some(([u, v]) => u < 170 || v < 170 || u > SIZE - 170 || v > SIZE - 170)) return false;
    const w = {x, y, x2, y2, dx: x2 - x, dy: y2 - y, ll: (x2 - x) ** 2 + (y2 - y) ** 2, r, tall, kind};
    const off = (u, v) => { const t = Math.max(0, Math.min(1, ((u - x) * w.dx + (v - y) * w.dy) / w.ll)); return Math.hypot(u - x - w.dx * t, v - y - w.dy * t); };
    if (props.some(p => off(p.x, p.y) < p.r + clear) || worn.some(p => off(p.x, p.y) < r + 50)) return false;
    walls.push(w);
    const l = Math.sqrt(w.ll), n = Math.max(2, Math.round(l / gap) + 1);
    for (let i = 0; i < n; i++) add(kind, x + w.dx * i / (n - 1), y + w.dy * i / (n - 1), {k: tall ? roll.range(0.88, 1.12) : 1, flip: roll() < 0.5, piece: true});
    return true;
  };
  // Bamboo stands in rows that run outward from the hill, so the grove is all lanes. Paths and clearings stay open.
  const bamboo = QUARTERS.find(k => Q[k].lay.bamboo);
  if (bamboo) for (let r = 560, row = 0; r < SIZE; r += 400, row++) for (let a = 0; a < TAU; a += 236 / (r + 150)) {
    const at = a + (row % 2 ? 118 / (r + 150) : 0) + roll.range(-0.03, 0.03), n = roll() < 0.3 ? 5 : 4, sway = roll.range(-0.3, 0.3), x = start.x + Math.cos(at) * r, y = start.y + Math.sin(at) * r, c = Math.cos(at + sway), s = Math.sin(at + sway), x2 = x + c * 74 * (n - 1), y2 = y + s * 74 * (n - 1);
    if (roll() < 0.05 || [[x, y], [x2, y2]].some(([u, v]) => u < 170 || v < 170 || u > SIZE - 170 || v > SIZE - 170 || zone(u, v) !== 'grove')) continue;
    const w = {x, y, x2, y2, dx: x2 - x, dy: y2 - y, ll: (x2 - x) ** 2 + (y2 - y) ** 2, r: 34, tall: true, kind: 'bamboo'};
    const gap = (u, v) => { const t = Math.max(0, Math.min(1, ((u - x) * w.dx + (v - y) * w.dy) / w.ll)); return Math.hypot(u - x - w.dx * t, v - y - w.dy * t); };
    if (props.some(p => gap(p.x, p.y) < p.r + 128) || worn.some(p => gap(p.x, p.y) < 84)) continue;
    walls.push(w);
    for (let i = 0; i < n; i++) add('bamboo', x + c * 74 * i + roll.range(-7, 7), y + s * 74 * i + roll.range(-7, 7), {k: roll.range(0.88, 1.12), flip: roll() < 0.5});
  }
  // What is left of the fort's walls: broken runs of stone, some across your way and some along it.
  const ruin = QUARTERS.find(k => Q[k].lay.ramparts);
  if (ruin) for (let i = 0, laid = 0; i < 260 && laid < 26; i++) {
    const s = spot(ruin, 260, 520), n = 2 + Math.floor(roll() * 4), a = roll.range(-0.42, 0.42), l = 74 * n, x2 = s.x + Math.cos(a) * l, y2 = s.y + Math.sin(a) * l;
    if (zone(x2, y2) !== ruin || walls.some(w => Math.hypot(w.x + w.dx / 2 - s.x - Math.cos(a) * l / 2, w.y + w.dy / 2 - s.y - Math.sin(a) * l / 2) < 250)) continue;
    if (fence('rampart', s.x, s.y, x2, y2, 74, 30, false, 110)) laid++;
  }
  const clear = (x, y, r) => walls.every(w => { const t = Math.max(0, Math.min(1, ((x - w.x) * w.dx + (y - w.y) * w.dy) / w.ll)); return Math.hypot(x - w.x - w.dx * t, y - w.y - w.dy * t) > w.r + r; });
  for (const where of QUARTERS) for (const [kind, count] of Q[where].dressing) for (let i = 0; i < count; i++) for (let k = 0; k < 50; k++) {
    const {x, y} = spot(where, SOLID[kind][0] < 30 ? 170 : EDGE + 60, 330), [r, flat] = SOLID[kind];
    if (!free(x, y, flat) || !clear(x, y, r + 46) || r && onPath(x, y, r + 44) || !['cairn', 'silvergrass', 'totem'].includes(kind) && onFlank(x, y) && k < 34) continue;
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
  for (const o of levees) each(o.x, o.y, o.len + o.w * 2.4, (k, x, y) => { const {along, off} = bankAt(o, x, y); if (off < o.w * 2.4) h[k] += o.top * (0.16 + 0.84 * smooth((1.06 - along) / 2.06)) * smooth((1 - off / (o.w * 2.4)) * 1.9); });
  // Pools lie where the ground gives way a little, clear of anything you would want to walk up to.
  const pools = [];
  for (const where of QUARTERS) for (let i = 0; i < (Q[where].lay.pools || 0); i++) for (let k = 0; k < 20; k++) {
    const s = spot(where, 200, 420), r = roll.range(110, 200);
    if (places.some(p => Math.hypot(p.x - s.x, p.y - s.y) < p.r + r + 70) || pools.some(p => Math.hypot(p.x - s.x, p.y - s.y) < (p.r + r) * 0.8) || onFlank(s.x, s.y)) continue;
    pools.push({...s, r}); each(s.x, s.y, r * 1.2, (j, x, y) => { h[j] -= 12 * smooth(1 - Math.hypot(x - s.x, y - s.y) / (r * 1.2)); });
    break;
  }
  const folds = QUARTERS.flatMap(where => Array(Q[where].lay.folds || 0).fill(where));
  for (const where of folds) {
    const a = roll.range(0, Math.PI), f = {...spot(where, 300, 300), c: Math.cos(a), s: Math.sin(a), bend: roll.range(-0.0006, 0.0006), w: roll.range(34, 60), h: roll.range(14, 26), len: roll.range(320, 700)};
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
  if (town !== 1) drift(start.x + Math.cos(down) * 70, start.y + Math.sin(down) * 70, down, 40, 62);
  for (const p of props) {
    if (p.kind === 'ginkgo') { stamp(LEAVES, p.x, p.y, 190, 1.1); for (let i = 0; i < 2; i++) { const a = roll.range(0, 7); drift(p.x + Math.cos(a) * 90, p.y + Math.sin(a) * 90, a, Math.floor(roll.range(38, 62)), 60); } }
    const blob = (kind, r) => { const a = roll.range(0, 7); for (let i = 0; i < 5; i++) stamp(kind, p.x + Math.cos(a) * r * 1.1 + roll.range(-0.5, 0.5) * r, p.y + Math.sin(a) * r * 1.1 + roll.range(-0.4, 0.4) * r, r * roll.range(0.5, 0.95)); };
    if (p.kind === 'spring') blob(WATER, 120);
    if (p.kind === 'scarecrow' && !town) blob(MUD, 100);
    if (p.kind === 'tavern' || p.kind === 'house' || p.kind === 'peddler') for (let i = 0; i < 4; i++) stamp(PATH, p.x + roll.range(-70, 70), p.y + 40 + roll.range(-50, 60), roll.range(90, 130), 1.5);
  }
  const pool = (x, y, r) => { const a = roll.range(0, 7); for (let i = 0; i < 6; i++) stamp(WATER, x + Math.cos(a + i) * r * 0.42, y + Math.sin(a + i) * r * 0.36, r * roll.range(0.62, 0.92)); };
  for (const p of pools) pool(p.x, p.y, p.r);
  // A levee keeps the river out: there is water all along the foot of it. On the dry ridge the grass lies down along the top instead.
  for (const o of levees) for (let u = -o.len; u <= o.len; u += 52) {
    if (o.dry) { stamp(LEAVES, o.x + o.c * u, o.y + o.s * u, 88, 1.1); continue; }
    for (const side of [-1, 1]) { const v = side * (o.w * 2.05 + 26 * Math.sin(u * 0.012 + side)), x = o.x + o.c * u - o.s * v, y = o.y + o.s * u + o.c * v; if (x > 90 && y > 90 && x < SIZE - 90 && y < SIZE - 90 && !places.some(p => Math.hypot(p.x - x, p.y - y) < p.r + 120) && !onPath(x, y, 70)) stamp(WATER, x, y, roll.range(74, 98)); }
  }
  // Paddies that dried out and split. Walking into a crack costs you your pace; a jump takes you over.
  const paddy = QUARTERS.find(k => Q[k].lay.cracks);
  if (paddy) {
    const g = 236, knot = (i, j) => { const q = Math.sin(i * 127.1 + j * 311.7 + seed % 997) * 43758.5453, w = Math.sin(i * 269.5 + j * 183.3 + seed % 991) * 28001.8384; return [(i + 0.5 + (q - Math.floor(q) - 0.5) * 0.62) * g, (j + 0.5 + (w - Math.floor(w) - 0.5) * 0.62) * g]; };
    for (let j = 0; j < SIZE / g; j++) for (let i = 0; i < SIZE / g; i++) for (const [di, dj] of [[1, 0], [0, 1]]) {
      const [x, y] = knot(i, j), [x2, y2] = knot(i + di, j + dj), l = Math.hypot(x2 - x, y2 - y), gone = Math.sin(i * 91.7 + j * 47.3 + di * 13) > 0.72;
      if (gone) continue;
      for (let t = 0; t <= 1; t += 11 / l) { const wob = Math.sin(t * l * 0.05 + i * 3 + j) * 9, u = x + (x2 - x) * t - (y2 - y) / l * wob, v = y + (y2 - y) * t + (x2 - x) / l * wob; if (u < 110 || v < 110 || u > SIZE - 110 || v > SIZE - 110 || zone(u, v) !== paddy || props.some(p => p.flat && !p.piece && Math.hypot(p.x - u, p.y - v) < p.flat * 0.8 + 20) || onPath(u, v, 52)) continue; stamp(MUD, u, v, 23 + 5 * Math.sin(t * 9 + i), 2.8); each(u, v, 26, (k, a, b) => { h[k] = Math.min(h[k], h[k] - 0.9 * smooth(1 - Math.hypot(a - u, b - v) / 26)); }); }
    }
  }
  if (street) for (let u = -480; u <= 480; u += 60) for (const v of [-70, 70]) stamp(PATH, ...street.at(u, v + roll.range(-24, 24)), roll.range(120, 165), 1.7);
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
    seed, town, start, turn, order, down, h, spill, props, places, hidden, solids, walls, height: at, wet, zone,
    crocks: props.filter(p => p.kind === 'crocks'),
    // The way on, raised on the first open ground near (x, y) once the lord of the village is beaten.
    // `exact` puts it back where it stood.
    open(x, y, exact) {
      const fits = (u, v) => u > EDGE + 90 && v > EDGE + 90 && u < SIZE - EDGE - 90 && v < SIZE - EDGE - 90 && solids.every(p => { const t = p.ll ? Math.max(0, Math.min(1, ((u - p.x) * p.dx + (v - p.y) * p.dy) / p.ll)) : 0; return p.gone || Math.hypot(u - p.x - (p.dx || 0) * t, v - p.y - (p.dy || 0) * t) > p.r + 110; });
      let at_ = {x: Math.max(EDGE + 90, Math.min(SIZE - EDGE - 90, x)), y: Math.max(EDGE + 90, Math.min(SIZE - EDGE - 90, y))};
      if (!exact) out: for (let r = 190; r < 1500; r += 60) for (let i = 0; i < 20; i++) { const a = i / 20 * TAU + r, u = x + Math.cos(a) * r, v = y + Math.sin(a) * r; if (fits(u, v)) { at_ = {x: u, y: v}; break out; } }
      const p = add('pass', at_.x, at_.y, {where: zone(at_.x, at_.y), z: at(at_.x, at_.y)});
      p.lamp = {x: p.x + 92, y: p.y + 20, z: at(p.x + 92, p.y + 20)};
      places.push(p);
      return p;
    },
    near: (x, y) => squares[Math.floor(y / STEP) * wide + Math.floor(x / STEP)] || none,
    slope: (x, y) => [(at(x + 8, y) - at(x - 8, y)) / 16, (at(x, y + 8) - at(x, y - 8)) / 16],
  };
}
