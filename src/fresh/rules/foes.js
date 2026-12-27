// The crowd: who comes, from where, how each kind walks. The leaders are in chiefs.js and the lords in lords.js.
import {CORD, hidden, hurt, near, seen, wound} from './run.js';
import {awe, chill} from './goods.js';
import {SIZE, EDGE, MUD, WATER} from './land.js';
import {LAST, NIGHT, STAR, TOWNS, along} from './towns.js';
import {callChiefs, stepChief} from './chiefs.js';
import {foretell} from './signs.js';
import {bewitch} from './hero.js';

export const FOES = {
  crowd: {speed: 64, r: 15, xp: 1, looks: 3}, wisp: {speed: 104, r: 11, xp: 1, hp: 0.7}, drowned: {speed: 54, r: 17, xp: 1, hp: 1.2},
  brute: {speed: 58, r: 41, xp: 20, big: true}, gloom: {speed: 58, r: 29, xp: 20, big: true}, bulga: {speed: 74, r: 34, xp: 20, big: true}, yagwang: {speed: 215, r: 29, xp: 20, big: true},
  mite: {speed: 0, r: 26, xp: 0, big: true}, thief: {speed: 0, r: 26, xp: 0, big: true}, drake: {speed: 0, r: 30, xp: 0, big: true},
};
export const NAMED = {brute: '두억시니', gloom: '어둑시니', bulga: '불가사리', yagwang: '야광귀', wisp: '귀신불', drowned: '물귀신', mite: '지네', thief: '땅속 나라 도둑', drake: '강철이'};
export const LOOKS = ['달걀귀신', '몽달귀신', '처녀귀신'];
const MOST = 660, SPRINT = 360;

// Every star earned on the way buys this many seconds in the last village: what makes leaving early worth the danger.
export const BOUGHT = 90;
// How long the night has outstayed itself, in minutes. Every one of them makes the crowd half as hard again and hit a quarter harder, and in the last village more than half harder: that is what ends a stay.
export const limit = run => run.town < LAST ? NIGHT : STAR + 60 + run.stars * BOUGHT;
export const late = run => Math.max(0, (run.t - limit(run)) / 60);
export const toughness = (run, town = run.town, t = run.t) => along(TOWNS[town].crowd.hp, t) * 1.5 ** late(run) * (1 + run.curse * 0.25) * (1 + run.pass * 0.12);
// A look into the well weighs more here than anywhere: what it costs is safety.
const sore = run => (run.town < LAST ? 1.25 : 1.6) ** late(run) * (1 + run.curse * 0.5);
export const bite = (run, town = run.town) => TOWNS[town].crowd.dmg * sore(run), blow = run => TOWNS[run.town].blow * sore(run);

export function hatch(run, kind, x, y, more = {}) {
  const d = FOES[kind], town = more.old && run.town ? run.town - 1 : run.town, t = more.old ? NIGHT : run.t, {crowd} = TOWNS[town], quick = 1 + 0.35 * Math.max(0, Math.min(1, (t - 300) / 180));
  const hp = more.hp ?? toughness(run, town, t) * (d.hp || 1);
  const f = {id: run.ids++, kind, look: 0, x, y, vx: 0, vy: 0, kx: 0, ky: 0, hp, max: hp, r: d.r, dmg: bite(run, town), speed: d.speed * (d.big ? 1 : crowd.speed * quick * (1 + 0.08 * late(run)) * run.roll.range(0.88, 1.12)), big: d.big, flash: 0, slow: 0, burn: 0, sear: 0, frost: 0, sore: 0, stone: 0, held: 0, ram: 0, soft: 1, wait: run.roll.range(1, 3), state: 'walk', age: run.roll() * 9, tick: 0, ...more};
  f.hid = hidden(run, f);
  run.foes.push(f);
  return f;
}
// The farthest corner of the screen from the hero, who is not in the middle of it at the end of the hill.
const rim = ({eye}) => Math.hypot(eye.x + Math.abs(eye.dx), eye.y + Math.abs(eye.dy));
// How far off you have to be that way to be out of sight, below a little further, since they stand taller than the ground they stand on.
function brink(run, a) {
  const h = run.hero, c = Math.cos(a), s = Math.sin(a), spot = {r: s > 0 ? -165 : -110}, most = rim(run) + 200;
  let r = 120;
  for (; r < most; r += 30) { spot.x = h.x + c * r; spot.y = h.y + s * r; if (!seen(run, spot)) break; }
  return r;
}
// They come over the hill at `reach`, or further where the ground falls away and you could see them start. The faster they are being mown down the closer in that is, up to just past the edge of the screen.
export function edge(run, lead = false) {
  const h = run.hero, {reach, surge} = run;
  const from = a => { const r = brink(run, a); return r + Math.max(0, reach - r) * (1 - surge); };
  for (let i = 0; i < 12; i++) {
    const a = lead && run.roll() < 0.6 ? h.face + run.roll.range(-0.9, 0.9) : run.roll() * 6.283, r = from(a), x = h.x + Math.cos(a) * r, y = h.y + Math.sin(a) * r;
    if (x > 60 && y > 60 && x < SIZE - 60 && y < SIZE - 60) return [x, y];
  }
  const a = Math.atan2(SIZE / 2 - h.y, SIZE / 2 - h.x), r = from(a);
  return [h.x + Math.cos(a) * r, h.y + Math.sin(a) * r];
}
export const clampIn = v => Math.max(60, Math.min(SIZE - 60, v));

// The first minute of a new village still belongs to the last one's ghosts: what you grew into, you get to enjoy once. By the third they are gone.
const older = run => run.town > 0 && run.roll() < Math.max(0, Math.min(1, (180 - run.t) / 120));
export function someGhost(run) {
  const old = older(run), town = old ? run.town - 1 : run.town, t = old ? NIGHT : run.t, {own, also} = TOWNS[town].crowd, m = t / 60;
  let kind = own;
  if (town === 0) kind = m > 1.3 && run.roll() < 0.07 ? 'wisp' : m > 2 && run.roll() < 0.05 ? 'drowned' : 'crowd';
  else if (run.roll() < 1 / 3) kind = run.roll.pick(also);
  return {kind, old, look: kind === 'crowd' ? (town ? (run.roll() * 3) | 0 : run.roll() < (t - 150) / 420 ? 2 : run.roll() < (t - 40) / 300 ? 1 : 0) : 0};
}
// How many the hour calls for. Past the first few score, the rest hang back from whoever is not mowing them down yet.
const FEW = 80;
const calls = run => { const all = along(TOWNS[run.town].crowd.many, run.t, false); return Math.min(all, FEW) + Math.max(0, all - FEW) * (0.45 + 0.55 * run.heat); };
export function spawner(run, dt) {
  if (run.after > 0) return;
  const {t, foes} = run, want = Math.min(MOST, calls(run) * (1 + run.curse * 0.25) * (1 + run.surge * 0.7) * (1 + late(run) * 0.1)) * (run.boss ? 0.5 : 1);
  run.spawn -= dt;
  if (run.spawn <= 0 && foes.length < want) {
    run.spawn = Math.max(0.12, 0.22 - late(run) * 0.012);
    // The faster they fall, the more sides they come from at once, and two more for every time the chain has doubled.
    // Every well you looked into makes each of those sides fuller still: more to be killed by, and more to kill.
    const batch = Math.ceil(Math.min(run.heat > 0.6 ? 26 : 14, 2 + Math.ceil((want - foes.length) * 0.16)) * (1 + run.curse * 0.25));
    for (let side = 1 + Math.round(run.surge * 2 * Math.max(1, run.chain.fold)); side > 0; side--) {
      const [x, y] = edge(run, true), pack = run.ids;
      for (let i = 0; i < batch && foes.length < MOST; i++) { const {kind, ...g} = someGhost(run); hatch(run, kind, x + run.roll.range(-70, 70), y + run.roll.range(-70, 70), {...g, pack}); }
    }
  }
  welcome(run);
  teach(run);
  callChiefs(run);
  passThrough(run, dt);
  // Between the leaders a ring closes in, or a flight of lights comes over.
  // The very first minute is short of company, so it has one more of these: a file of hats that walks straight through you, then the ring.
  const first = run.town === 0 && !run.pass, wave = Math.floor((t + 22) / 45) + (first && t > 47 ? 1 : 0), n0 = wave - (first && wave > 2 ? 1 : 0);
  if (wave > run.waves && !run.boss && !(run.beaten && t < run.beaten.t + 4)) { // a lord that fell has a moment to himself
    run.waves = wave;
    const [x, y] = edge(run), pack = run.ids;
    if (first && wave === 1) file(run, pack);
    else if (wave % 2) {
      for (let i = 0; i < Math.min(60, 12 + n0 * 6); i++) hatch(run, 'wisp', x + run.roll.range(-90, 90), y + run.roll.range(-90, 90), {old: older(run)});
      if (run.town && t > 80) { run.rush = {left: 3, wait: 1, a: run.roll() * 6.283}; run.events.push({t: 'rush', town: run.town}); }
    }
    else for (let i = 0, n = Math.min(80, (first && wave === 2 ? 10 : 22) + n0 * 5); i < n; i++) {
      // Where the hill ends on that side they join the ring from another.
      const a = i / n * 6.283, r = Math.max(run.reach * 0.86, brink(run, a)), g = someGhost(run), spot = {x: clampIn(run.hero.x + Math.cos(a) * r), y: clampIn(run.hero.y + Math.sin(a) * r), r: -60}, [x, y] = seen(run, spot) ? edge(run) : [spot.x, spot.y];
      hatch(run, 'crowd', x, y, {old: g.old, look: g.look, pack});
    }
    run.events.push({t: 'wave', n: wave});
  }
}

// Whoever sets out is met on the road: tight clumps right in his way, one after another through the first minute, soft enough to go at one blow of whatever he does best.
const MET = [1.6, 6, 11, 17, 30, 38, 54]; // the file of hats comes at 23, the ring at 47
// And before the first leader is due the ground turns red twice, for little: whoever has stood still so far learns here to step out of a red road, not from the leader's own.
const TAUGHT = 62;
export const greeted = t => MET.filter(m => m <= t).length;
function welcome(run) {
  if (run.town || run.t > 60 || !(run.t >= MET[run.greet])) return;
  const h = run.hero, a = h.v > 40 ? Math.atan2(h.vy, h.vx) : h.face, r = Math.max(400, brink(run, a) + 30), spot = {x: clampIn(h.x + Math.cos(a) * r), y: clampIn(h.y + Math.sin(a) * r), r: -60}, [x, y] = seen(run, spot) ? edge(run) : [spot.x, spot.y], pack = run.ids; // where the hill ends on that side they come from another
  for (let i = 0, n = Math.min(18, 12 + run.greet * 3); i < n; i++) { const b = i * 2.4, d = 13 * Math.sqrt(i); hatch(run, 'crowd', x + Math.cos(b) * d, y + Math.sin(b) * d, {pack, hp: toughness(run) * 0.6}); }
  run.greet++;
}
function teach(run) {
  if (run.town || run.pass || run.called || run.taught || run.t < TAUGHT) return;
  run.taught = true;
  run.rush = {left: 2, wait: 0.8, a: run.roll() * 6.283};
  run.events.push({t: 'rush', town: 0});
}

// From the second village on, every other wave goes through you as well: three times over, wherever you are by then, and the ground says so first.
// However well you mow, that one spot has to be given up for a breath. In the reeds it is water coming down, in the fort a file of lights.
function passThrough(run, dt) {
  const r = run.rush, h = run.hero;
  if (!r) return;
  if (run.boss && !run.boss.dead) { run.rush = null; return; }
  if (run.hush > 0 || (r.wait -= dt) > 0) return; // a charm that stops them stops this too
  const x = h.x + h.vx * 0.3, y = h.y + h.vy * 0.3, dmg = blow(run) * (run.town ? 0.65 : 0.35), far = 430;
  if (run.town === 1) foretell(run, {shape: 'disc', x, y, r: 104, time: 1.15, dmg, by: '물귀신의 큰물', mark: 'splash'});
  else foretell(run, {shape: 'road', x: x - Math.cos(r.a) * far, y: y - Math.sin(r.a) * far, a: r.a, l: far * 2, w: 96, time: 1.15, dmg, by: '귀신불 행렬', mark: 'march'});
  r.a += run.roll.range(0.7, 1.3); r.wait = 1.35;
  if (--r.left <= 0) run.rush = null;
}

// Hats in single file, going somewhere else in a hurry. Stand in their way and they go through you; step aside and they turn round.
// They come from a side where there is ground enough for all of them to stand in line.
function file(run, pack) {
  const h = run.hero, far = run.reach + 13 * 34, room = v => v > 80 && v < SIZE - 80;
  let a = Math.atan2(SIZE / 2 - h.y, SIZE / 2 - h.x);
  for (let i = 0; i < 12; i++) { const b = run.roll() * 6.283; if (room(h.x + Math.cos(b) * far) && room(h.y + Math.sin(b) * far)) { a = b; break; } }
  const c = Math.cos(a), s = Math.sin(a), first = Math.max(run.reach, brink(run, a));
  for (let i = 0; i < 14; i++) { const d = first + i * 34; hatch(run, 'crowd', h.x + c * d, h.y + s * d, {look: 1, pack, line: {x: -c, y: -s, left: (d + 260) / 215}}); }
}

// What one ghost means to do this moment: how fast, and which way.
const go = {v: 0, x: 0, y: 0};
const TURN = 2.8; // seconds between two throws of water, whoever throws
const WALK = {
  // Straight on, in a line. Round both sides, like the horns of a moon. All stopping together, then all coming at once.
  crowd(run, f, d, dt) {
    if (f.line) { if ((f.line.left -= dt) > 0) { go.v = 215; go.x = f.line.x; go.y = f.line.y; return; } f.line = null; }
    if (f.look === 1) { go.v *= 0.9; if (d > 130) { const s = f.id & 1 ? 0.75 : -0.75, x = go.x; go.x = x * 0.75 - go.y * s; go.y = go.y * 0.75 + x * s; } }
    else if (f.look === 2 && d > 90) go.v *= Math.sin(run.t * 1.7 + (f.pack || 0)) > 0.5 ? 0.05 : 1.45;
  },
  // It goes by you, and comes back.
  wisp(run, f, d, dt) {
    if (f.past > 0) { f.past -= dt; go.x = f.ax; go.y = f.ay; go.v *= 1.2; return; }
    if (d < 40) { f.past = 0.8; f.ax = go.x; f.ay = go.y; }
    const s = Math.sin(f.age * 5) * 0.6, x = go.x; go.x = x - go.y * s; go.y += x * s;
  },
  // One in five stands off and throws. The rest wade in.
  drowned(run, f, d, dt) {
    if (f.id % 5) return;
    // With a lord up there is enough on the ground to read already.
    if (run.boss && !run.boss.dead) return;
    f.wait -= dt;
    if (d < 250 && !f.hid) go.v *= d < 170 ? -0.5 : 0;
    const h = run.hero;
    // They take turns: however many stand about, there is time between two throws to plant your feet. Nothing unclean is thrown over the rope.
    if (f.wait < 0 && !(run.cord > CORD / 2) && d < 380 && run.clock > (run.thrown || 0) && foretell(run, {shape: 'disc', x: h.x + h.vx * 0.45, y: h.y + h.vy * 0.45, r: 50, time: 1.05, dmg: f.dmg, by: '물귀신의 물벼락', mark: 'splash', water: true, thrown: {x: f.x, y: f.y}})) { f.wait = 2.7; f.puff = 1; run.thrown = run.clock + TURN; }
  },
};
// How much room the crowd leaves round a leader.
const BERTH = 8;
export function stepFoes(run, dt) {
  const {foes, hero: h, land} = run, hz = h.z - land.height(h.x, h.y), cold = chill((run.relics.ice || 0) * run.stat.oft), body = h.kind === 'haetae' ? 9 + 7 * h.body : 15, stray = Math.max(run.reach * 1.75, rim(run) + 400), fear = awe(run.relics.cheoyong || 0);
  run.close = 0;
  for (let i = foes.length - 1; i >= 0; i--) {
    const f = foes[i];
    if (f.dead) { foes[i] = foes[foes.length - 1]; foes.pop(); continue; }
    f.age += dt;
    f.flash = Math.max(0, f.flash - dt * 7);
    f.slow -= dt; f.burn -= dt; f.stone -= dt; f.frost -= dt; f.sore -= dt;
    f.puff = Math.max(0, (f.puff || 0) - dt * 2.5);
    if (f.off) continue;
    f.hid = hidden(run, f);
    if (f.burn > 0 && (f.tick -= dt) <= 0) { f.tick = 0.4; hurt(run, f, f.sear * 0.4, {dot: true, raw: true, src: 'burn'}); if (f.dead) continue; }
    const dx = h.x - f.x, dy = h.y - f.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    if (f.ally > 0) { bewitch(run, f, dt); continue; }
    if (d < 144) run.close++;
    if (d > stray && !f.boss && !f.line && f.state !== 'flee') { const [x, y] = edge(run, true); f.x = x; f.y = y; continue; }
    // Nobody but the leaders can find a hero under the hat. They mill about where he was.
    const lost = run.veil > 0 && !f.chief && !f.boss;
    if (!f.boss) {
      go.v = f.speed; go.x = ux; go.y = uy;
      // A charm stops everything about them, what they were about to do as well as their feet.
      if (run.hush > 0) go.v = 0; else if (f.chief) stepChief(run, f, dt, d, go); else WALK[f.kind](run, f, d, dt);
      if (f.kind !== 'wisp') { const [gx, gy] = land.slope(f.x, f.y); go.v *= 1 - Math.max(-0.35, Math.min(0.62, (gx * go.x + gy * go.y) * 1.5)); if (land.wet(f.x, f.y, MUD) > 0.4) go.v *= 0.4; else if (run.town && f.kind !== 'drowned' && !f.chief && land.wet(f.x, f.y, WATER) > 0.4) go.v *= 0.6; }
      if (f.skirt > 0) { f.skirt -= dt; if (f.state !== 'rush') { go.x = f.tx * 0.92 + ux * 0.25; go.y = f.ty * 0.92 + uy * 0.25; } }
      // They come at a run while they are being mown down, faster still until they are on the screen, and slow to a shuffle close by.
      if (!f.chief) go.v *= 1 + run.surge * (f.hid ? 3 : d > 240 ? 1.6 : 0);
      go.v = Math.min(go.v, f.chief ? 640 : SPRINT);
      if (d < run.cord && !f.chief && !f.big) go.v *= 0.4;
      if (f.slow > 0) go.v *= f.chief ? 0.75 : 0.45;
      if (f.frost > 0) go.v *= 1 - cold * (f.chief ? 0.5 : 1);
      if (lost && d < 84 + f.r) go.v *= -0.4;
      if (f.held > 0) { f.held -= dt; go.v *= f.big ? 0.5 : 0.16; }
      // A red-topped gate is there to keep them out: they cannot come through it, so there is a breath to leave in.
      if (run.way2 && !f.chief) { const gx = f.x - run.way2.x, gy = f.y - run.way2.y, q = Math.hypot(gx, gy); if (q < 104) { go.x = gx / (q || 1); go.y = gy / (q || 1); } }
      if (f.stone > 0) go.v = 0;
      f.vx = go.x * go.v; f.vy = go.y * go.v;
      f.x += (f.vx + f.kx) * dt; f.y += (f.vy + f.ky) * dt;
      const k = Math.exp(-7 * dt); f.kx *= k; f.ky *= k;
      // The small ones keep out of a leader's way, so that you can always see which one it is.
      if (f.chief && run.frame % 3 === 0) near(run, f.x, f.y, f.r + BERTH, (g, q, gx, gy) => { if (g.big || g.boss || g.stone > 0) return; const w = (f.r + BERTH + g.r - q) * 0.12; g.x += gx / q * w; g.y += gy / q * w; }, true);
      let px = 0, py = 0, met = 0;
      near(run, f.x, f.y, f.r * 0.25, (g, q, gx, gy) => {
        if (g === f || met > 6) return;
        met++;
        const gap = (f.r + g.r) * 0.92 - q;
        if (gap > 0) { const w = g.big && !f.big ? 1 : f.big && !g.big ? 0.08 : 0.5; px -= gx / q * gap * w; py -= gy / q * gap * w; }
      }, true);
      f.x += px * 0.45; f.y += py * 0.45;
      if (f.kind !== 'wisp' && (f.id + run.frame) % 3 === 0) { const p = walls(run, f, f.r * 0.8, false); if (p) { if (f.state === 'rush') f.wait = 0; else if (ux * hitX + uy * hitY < -0.2) skirt(f, p, h); } }
    }
    // A lord's own body is as good as a wall.
    if (f.boss && !f.open && d < f.r + body && hz < 34) { h.x = f.x + dx / d * (f.r + body); h.y = f.y + dy / d * (f.r + body); }
    if (d < f.r + body + (f.boss ? 3 : 0) && !f.mild && hz < (f.kind === 'wisp' ? 74 : 26 + f.r * 0.35) && f.stone <= 0 && !lost && !(run.hush > 0) && !(f.held > 0) && !(f.ram > run.t)) wound(run, f.dmg * (1 - fear), f.kind === 'crowd' ? LOOKS[f.look] : NAMED[f.kind], f);
  }
}
// Pushes o out of whatever solid it is in, and says what that was. Bamboo is a wall: too tall to jump, and only its ends let you by.
export function walls(run, o, r, over) {
  let hit = null;
  for (const p of run.land.near(o.x, o.y)) {
    if (p.gone || over && !p.tall && p.r < 46) continue;
    let cx = p.x, cy = p.y;
    if (p.ll) { const t = Math.max(0, Math.min(1, ((o.x - cx) * p.dx + (o.y - cy) * p.dy) / p.ll)); cx += p.dx * t; cy += p.dy * t; }
    const dx = o.x - cx, dy = o.y - cy, q = p.r + r, d2 = dx * dx + dy * dy;
    if (d2 >= q * q) continue;
    const d = Math.sqrt(d2) || 1, nx = dx / d, ny = dy / d;
    o.x = cx + nx * q; o.y = cy + ny * q;
    const into = o.vx * nx + o.vy * ny;
    if (into < 0) { o.vx -= into * nx; o.vy -= into * ny; }
    hit = p; hitX = nx; hitY = ny;
  }
  const m = o === run.hero ? EDGE : 70;
  if (o.x < m) { o.x = m; o.vx = Math.max(0, o.vx); } else if (o.x > SIZE - m) { o.x = SIZE - m; o.vx = Math.min(0, o.vx); }
  if (o.y < m) { o.y = m; o.vy = Math.max(0, o.vy); } else if (o.y > SIZE - m) { o.y = SIZE - m; o.vy = Math.min(0, o.vy); }
  return hit;
}
let hitX = 0, hitY = 0;
// A ghost with something solid between it and you goes round by the nearer end, so a lane of bamboo lets them through in a line.
function skirt(f, p, h) {
  let tx = -hitY, ty = hitX;
  if (p.ll) { const by = (x, y) => Math.hypot(f.x - x, f.y - y) + Math.hypot(h.x - x, h.y - y), far = by(p.x + p.dx, p.y + p.dy) < by(p.x, p.y) ? 1 : -1, l = Math.sqrt(p.ll); tx = p.dx / l * far; ty = p.dy / l * far; }
  else if (tx * (h.x - f.x) + ty * (h.y - f.y) < 0) { tx = -tx; ty = -ty; }
  f.tx = tx; f.ty = ty; f.skirt = 0.45;
}
