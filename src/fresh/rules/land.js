// The table: a cloth with hills under it, spilled things on it, and places to visit.
// Heights and spills live on one grid that both the rules and the picture read.
import {dice} from './dice.js';

export const SIZE = 3000, CELL = 10, N = SIZE / CELL + 1;
export const BUTTER = 0, SYRUP = 1, WATER = 2, STAIN = 3;

// name: [solid radius, flat radius around it]
export const SOLID = {
  bottle: [62, 120], cup: [66, 110], candle: [44, 80], butter: [78, 130], salt: [36, 70], jam: [54, 90], sugar: [44, 70], cookie: [0, 40], berry: [22, 40],
  plate: [0, 170], fork: [0, 60], snack: [40, 80], vending: [54, 100], pot: [80, 130], blender: [42, 90], milk: [38, 80], cloche: [122, 210],
};
const PLACES = [['cloche', 1, 1500], ['vending', 2, 500], ['pot', 3, 420], ['blender', 1, 700], ['milk', 3, 520], ['snack', 11, 260]];
const DRESSING = [['plate', 3], ['bottle', 2], ['cup', 3], ['butter', 3], ['jam', 2], ['candle', 6], ['fork', 3], ['salt', 2], ['sugar', 5], ['cookie', 9], ['berry', 8]];

const smooth = t => (t = Math.max(0, Math.min(1, t))) * t * (3 - 2 * t);

export function layTable(seed) {
  const roll = dice(seed), h = new Float32Array(N * N), spill = new Uint8Array(N * N * 4);
  const start = {x: roll.range(1050, 1950), y: roll.range(1050, 1950)};
  const hills = [{x: start.x, y: start.y, r: 330, h: 135}];
  for (let i = 0; i < 60 && hills.length < 9; i++) {
    const hill = {x: roll.range(250, SIZE - 250), y: roll.range(250, SIZE - 250), r: roll.range(230, 400), h: 0};
    hill.h = hill.r * roll.range(0.26, 0.38);
    if (hills.every(o => Math.hypot(o.x - hill.x, o.y - hill.y) > (o.r + hill.r) * 0.95)) hills.push(hill);
  }
  const folds = Array.from({length: 9}, () => {
    const a = roll.range(0, Math.PI);
    return {x: roll.range(300, SIZE - 300), y: roll.range(300, SIZE - 300), c: Math.cos(a), s: Math.sin(a), bend: roll.range(-0.0006, 0.0006), w: roll.range(34, 60), h: roll.range(14, 26), len: roll.range(320, 700)};
  });

  const props = [];
  const free = (x, y, r) => props.every(p => Math.hypot(p.x - x, p.y - y) > p.flat + r) && Math.hypot(x - start.x, y - start.y) > 180 + r;
  const put = (kind, away) => {
    const [solid, flat] = SOLID[kind];
    for (let i = 0; i < 90; i++) {
      const x = roll.range(170, SIZE - 170), y = roll.range(190, SIZE - 130);
      if (Math.hypot(x - start.x, y - start.y) < away - i * 6 || !free(x, y, flat)) continue;
      // Only the gentle parts of the cloth can hold a cup.
      if (hills.some(o => Math.abs(Math.hypot(o.x - x, o.y - y) / o.r - 0.62) < 0.34) && i < 60) continue;
      const p = {kind, x, y, r: solid, flat, id: props.length};
      props.push(p);
      return p;
    }
    return null;
  };
  // One snack box waits at the foot of the first slope.
  const down = roll.range(0, Math.PI * 2);
  props.push({kind: 'snack', x: start.x + Math.cos(down) * 560, y: start.y + Math.sin(down) * 560, r: SOLID.snack[0], flat: SOLID.snack[1], id: 0, first: true});
  for (const [kind, count, away] of PLACES) for (let i = 0; i < count; i++) put(kind, away);
  for (const [kind, count] of DRESSING) for (let i = 0; i < count; i++) put(kind, 260);

  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i * CELL, y = j * CELL;
    let v = 5 * Math.sin(x * 0.011 + 1.3 * Math.sin(y * 0.007)) + 4 * Math.sin(y * 0.013 + Math.sin(x * 0.009) * 1.7);
    for (const o of hills) {
      const d = Math.hypot(o.x - x, o.y - y) / o.r;
      if (d < 1.25) v += o.h * smooth(1 - d / 1.25);
    }
    for (const f of folds) {
      const dx = x - f.x, dy = y - f.y, along = dx * f.c + dy * f.s, off = -dx * f.s + dy * f.c + along * along * f.bend;
      if (Math.abs(along) < f.len && Math.abs(off) < f.w * 2.6) v += f.h * Math.exp(-((off / f.w) ** 2)) * smooth((f.len - Math.abs(along)) / 160);
    }
    h[j * N + i] = v;
  }
  const at = (x, y) => {
    const gx = Math.max(0, Math.min(N - 1.001, x / CELL)), gy = Math.max(0, Math.min(N - 1.001, y / CELL)), i = gx | 0, j = gy | 0, u = gx - i, w = gy - j, k = j * N + i;
    return (h[k] * (1 - u) + h[k + 1] * u) * (1 - w) + (h[k + N] * (1 - u) + h[k + N + 1] * u) * w;
  };
  for (const p of props) {
    const level = at(p.x, p.y), reach = p.flat * 1.55, a = Math.max(0, Math.floor((p.x - reach) / CELL)), b = Math.min(N - 1, Math.ceil((p.x + reach) / CELL));
    for (let j = Math.max(0, Math.floor((p.y - reach) / CELL)); j <= Math.min(N - 1, Math.ceil((p.y + reach) / CELL)); j++) for (let i = a; i <= b; i++) {
      const d = Math.hypot(i * CELL - p.x, j * CELL - p.y);
      const k = smooth((reach - d) / (reach - p.flat * 0.75));
      h[j * N + i] += (level - h[j * N + i]) * k;
    }
    p.z = level;
  }

  const stamp = (kind, x, y, r) => {
    for (let j = Math.max(0, Math.floor((y - r) / CELL)); j <= Math.min(N - 1, Math.ceil((y + r) / CELL)); j++) for (let i = Math.max(0, Math.floor((x - r) / CELL)); i <= Math.min(N - 1, Math.ceil((x + r) / CELL)); i++) {
      const d = Math.hypot(i * CELL - x, j * CELL - y) / r;
      const k = (j * N + i) * 4 + kind;
      if (d < 1) spill[k] = Math.max(spill[k], 255 * smooth((1 - d) * 2.2));
    }
  };
  // Butter runs downhill the way it would melt; where the cloth is level it keeps its last heading.
  const run = (x, y, a, steps, w) => {
    for (let i = 0; i < steps; i++) {
      stamp(BUTTER, x, y, w * (0.85 + 0.25 * Math.sin(i * 0.21)) * Math.min(1, (steps - i) / 12));
      const gx = at(x + 12, y) - at(x - 12, y), gy = at(x, y + 12) - at(x, y - 12), g = Math.hypot(gx, gy);
      if (g > 1.5) {
        const want = Math.atan2(-gy, -gx);
        a += Math.atan2(Math.sin(want - a), Math.cos(want - a)) * 0.12;
      }
      x += Math.cos(a) * 12;
      y += Math.sin(a) * 12;
      if (x < 90 || y < 90 || x > SIZE - 90 || y > SIZE - 90) break;
    }
  };
  run(start.x + Math.cos(down) * 70, start.y + Math.sin(down) * 70, down, 40, 62);
  for (const p of props) {
    if (p.kind === 'butter') for (let i = 0; i < 2; i++) { const a = roll.range(0, 7); run(p.x + Math.cos(a) * 90, p.y + Math.sin(a) * 90, a, Math.floor(roll.range(38, 62)), 60); }
    const blob = (kind, r) => { const a = roll.range(0, 7); for (let i = 0; i < 5; i++) stamp(kind, p.x + Math.cos(a) * r * 1.1 + roll.range(-0.5, 0.5) * r, p.y + Math.sin(a) * r * 1.1 + roll.range(-0.4, 0.4) * r, r * roll.range(0.5, 0.95)); };
    if (p.kind === 'cup' || p.kind === 'bottle') blob(WATER, 120);
    if (p.kind === 'jam') blob(SYRUP, 100);
    if (p.kind === 'milk') blob(STAIN, 60);
  }

  const wet = (x, y, kind) => {
    const i = Math.round(x / CELL), j = Math.round(y / CELL);
    return i >= 0 && j >= 0 && i < N && j < N ? spill[(j * N + i) * 4 + kind] / 255 : 0;
  };
  return {
    seed, start, down, h, spill, props, height: at, wet,
    slope: (x, y) => [(at(x + 8, y) - at(x - 8, y)) / 16, (at(x, y + 8) - at(x, y - 8)) / 16],
    solids: props.filter(p => p.r > 0), places: props.filter(p => PLACES.some(q => q[0] === p.kind)),
  };
}
