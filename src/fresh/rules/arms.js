// Weapons: what each hero begins with, how every one of them goes off, and what is in the air or on the ground because of it.
import {blast, closest, hurt, near, wound} from './run.js';
import {inscribe, RUN} from './hero.js';
import {within} from './signs.js';

// What each hero begins with. Grown up, each one holds its ground in its own way.
export const SIGNATURE = {
  dokkaebi: {id: 'club', name: '도깨비 방망이', c: '#f3b52a', mate: 'might', line: '휘두를 때마다 금빛 불티가 튀어요', dmg: 5, every: 0.17, n: 1, size: 1, up: {dmg: 1.6, size: 0.13, rate: 0.1, burst: 0.2}, grown: {name: '금 나와라 뚝딱', line: '서 있어도 신명이 차고, 제자리에서 땅을 내리쳐요'}},
  haetae: {id: 'scale', name: '돌비늘', c: '#2aa79b', mate: 'tonic', line: '가까운 적에게 비늘을 날려요. 들이받는 힘도 세져요', dmg: 20, every: 0.95, n: 2, size: 1, up: {dmg: 6.6, n: 0.5, rate: 0.1, burst: 0.2}, grown: {name: '돌이 된 해태', line: '서거나 힘껏 달리면 둘레가 돌로 굳었다 깨져요. 서면 비늘도 사방으로 나가요'}},
  rabbit: {id: 'ricecake', name: '찹쌀떡', c: '#cfd8e2', mate: 'twin', line: '사방으로 튀어요. 공중에서는 더 자주 튀어요', dmg: 7, every: 1.05, n: 6, size: 1, up: {dmg: 2, n: 1, rate: 0.1, burst: 0.2}, grown: {name: '떡비', line: '달에서 떡이 쏟아져 적들 머리 위로 떨어져요'}},
  sangmo: {id: 'streamer', name: '상모 띠', c: '#f0c050', mate: 'yard', line: '닿은 적은 붙들려 때리지 못해요. 원을 닫으면 조여요', dmg: 10.5, every: 0.3, n: 1, size: 1, up: {dmg: 3.2, size: 0.16, burst: 0.25}, grown: {name: '열두 발 상모', line: '제자리에서도 띠가 스스로 돌아 원을 닫아요'}},
  fox: {id: 'bead', name: '여우 구슬', c: '#7fd6ff', mate: 'letters', line: '구슬이 귀신 사이를 오가요. 홀린 귀신도 세져요', dmg: 10, every: 0.9, n: 1, size: 1, up: {dmg: 3.2, n: 0.5, size: 0.12, burst: 0.2}, grown: {name: '아홉 구슬', line: '가만히 서서 꼬리만 흔들어도 둘레의 귀신이 홀려요'}},
  reaper: {id: 'roll', name: '이름표', c: '#cfd6ea', mate: 'letters', line: '보이는 귀신의 이름을 적어요. 큰 귀신부터 적어요', dmg: 12.5, every: 0.85, n: 2, size: 1, up: {dmg: 4.2, n: 0.6, rate: 0.1, burst: 0.2}, grown: {name: '저승길 부름', line: '가만히 서 있어도 둘레의 이름이 저절로 적혀요'}},
};

export function shoot(run, s) {
  if (run.shots.length > 340) return;
  run.shots.push({pierce: 0, bounce: 0, seen: [], spin: run.roll() * 6, ...s, vx: Math.cos(s.a) * s.v, vy: Math.sin(s.a) * s.v, age: 0});
}
// A paper soul goes after somebody else with all the strength its ghost had. Twelve are up at once; past that they gather into one.
export function spirit(run, f) {
  const up = run.shots.filter(s => s.kind === 'soul');
  if (up.length >= 12) up[(run.roll() * 12) | 0].dmg += f.max;
  else shoot(run, {kind: 'soul', x: f.x, y: f.y, a: run.roll() * 6.283, v: 260, life: 3.2, r: 13, dmg: f.max, raw: true, home: true, src: 'soul', shard: true});
}

function count(run, a, n = a.n) {
  // The rabbit pounds one more cake for every five levels.
  const whole = n + run.stat.n + (a.id === 'ricecake' ? Math.floor(run.level / 5) : 0);
  return Math.floor(whole) + (run.roll() < whole % 1 ? 1 : 0);
}
function fire(run, a) {
  const h = run.hero, {roll, stat} = run, size = a.size * stat.size * run.wide, {dmg} = a, base = {x: h.x, y: h.y, dmg, src: a.id};
  const target = closest(run, h.x, h.y, 420), aim = target ? Math.atan2(target.y - h.y, target.x - h.x) : h.face;
  switch (a.id) {
    // Two in three fly off behind him as he runs, the third goes for whoever is nearest. Before the first card they all do, and further: a beginner would never hit a thing.
    case 'club': for (let i = 0, n = count(run, a); i < n; i++) shoot(run, {...base, kind: 'spark', a: (target && ((a.nth = (a.nth || 0) + 1) % 3 === 0 || run.level < 2) ? aim : h.v > 40 ? h.face + Math.PI : roll() * 6.28) + roll.range(-0.42, 0.42), v: roll.range(190, 270), life: run.level < 2 ? 0.8 : 0.5, r: 14 * size, pierce: 2, push: 60}); return true;
    case 'scale': if (!target) return false; { const calm = a.big && h.v < 60, n = count(run, a) * (calm ? 3 : 1); for (let i = 0; i < n; i++) shoot(run, {...base, kind: 'chip', a: calm ? aim + i / n * 6.283 : aim + (i - (n - 1) / 2) * 0.17, v: 470, life: 0.9, r: 11 * size, pierce: a.big || h.v > 60 ? 3 : 1, chill: 1}); } return true;
    case 'ricecake': {
      const n = count(run, a), o = roll() * 6.28;
      for (let i = 0; i < n; i++) shoot(run, {...base, kind: 'cake', a: o + i / n * 6.283, v: 330, life: 0.62, r: 10 * size, pierce: 1, push: 70});
      if (a.big) for (let i = 0; i < Math.min(9, n); i++) { const f = someone(run, 330); if (f) blast(run, f.x, f.y, 46 * size, dmg * 1.5 * a.burst, 'puff', 0.05 + i * 0.05, {src: 'ricecake', push: 60, dry: i > 2}); }
      return true;
    }
    case 'brush': if (!target && !a.big) return false; { const n = count(run, a); run.events.push({t: 'swing', x: h.x, y: h.y, a: aim, size, c: '#7466c9'}); for (let i = 0; i < n; i++) shoot(run, {...base, kind: 'ink', a: a.big ? aim + i / n * 6.283 + roll.range(-0.1, 0.1) : aim + roll.range(-0.42, 0.42), v: roll.range(360, 480), life: 0.38 * size, r: 8 * size, pierce: a.big ? 2 : 1, push: 50}); } return true;
    case 'kite': { const n = count(run, a); for (let i = 0; i < n; i++) shoot(run, {...base, kind: 'kite', a: aim + i / n * 6.283, v: 430, life: 1.5, r: 18 * size, pierce: 99, back: true, bend: a.big ? 2.1 : 0}); } return true;
    case 'jegi': if (!target) return false; { const n = count(run, a); for (let i = 0; i < n; i++) shoot(run, {...base, kind: 'jegi', a: a.big ? roll() * 6.283 : aim + roll.range(-0.2, 0.2), v: 440, life: 1.3, r: 8 * size, bounce: a.bounce, push: 40}); } return true;
    case 'syrup': {
      const n = count(run, a);
      for (let i = 0; i < n; i++) { const f = someone(run, 420); lob(run, f ? f.x : h.x + roll.range(-160, 160), f ? f.y : h.y + roll.range(-160, 160), {...base, r: 60 * size, last: a.last}); }
      if (a.big) puddle(run, h.x, h.y, 105 * size, 2.2, dmg);
      return true;
    }
    case 'drum': for (let i = 0; i < (a.big ? 3 : 1); i++) blast(run, h.x, h.y, (118 + i * 42) * size, dmg * (1 - i * 0.2), 'drum', i * 0.14, {src: 'drum', push: i ? 140 : 380, dry: i > 0}); return true;
    case 'bead': if (!target) return false; { const n = count(run, a) * (a.big ? 2 : 1); for (let i = 0; i < n; i++) shoot(run, {...base, kind: 'bead', a: aim + (i - (n - 1) / 2) * 0.5, v: 400, life: 1.7, r: 13 * size, pierce: 99, back: true, bend: i % 2 ? -1.4 : 1.4, push: 30}); } return true;
    case 'roll': {
      // The big ones first, and they can be written down over and over.
      const list = [];
      near(run, h.x, h.y, 330 * size, (f, d) => { if (!f.body && (!f.tags || f.big && f.tags < 8)) list.push([f.big ? d - 1e4 : d, f]); });
      if (!list.length) return false;
      list.sort((p, q) => p[0] - q[0]);
      for (let i = Math.min(list.length, count(run, a)) - 1; i >= 0; i--) { const f = list[i][1]; inscribe(run, f, f.big ? 2 : 1); hurt(run, f, dmg * (a.big ? 0.8 : 0.65), {src: 'roll'}); run.events.push({t: 'tag', x: h.x, y: h.y, to: {x: f.x, y: f.y}}); }
      return true;
    }
    default: return true;
  }
}
// Anyone at all within reach. Most of the crowd is still on its way in while you run, so whoever is asked first is seldom the one: ask on down the line.
function someone(run, reach) {
  const h = run.hero, n = run.foes.length, from = (run.roll() * n) | 0, stride = STRIDES.find(s => n % s);
  for (let i = 0; i < n; i++) { const f = run.foes[(from + i * stride) % n]; if (!f.dead && !f.off && !f.hid && !(f.ally > 0) && Math.hypot(f.x - h.x, f.y - h.y) < reach) return f; }
  return null;
}
// Steps that share no factor with the length of the line, so that everyone in it is asked once, and nobody next to the last.
const STRIDES = [97, 101, 103];
const lob = (run, x, y, s) => run.shots.push({...s, kind: 'syrup', lob: true, sx: s.x, sy: s.y, tx: x, ty: y, age: 0, life: 0.55, spin: 0, seen: []});
const puddle = (run, x, y, r, life, dps) => run.zones.push({kind: 'syrup', x, y, r, life, max: life, dps, src: 'syrup', tick: 0, slow: 0.4});

// Cans of embers swing round the hero, standing or running.
function swing(run, a, dt) {
  const h = run.hero, size = a.size * run.stat.size * run.wide, n = Math.min(14, Math.floor(a.n + run.stat.n));
  a.spin = (a.spin || 0) + dt * 3.3 * Math.sqrt(run.quick * a.rate);
  run.embers.length = 0;
  for (let i = 0; i < n; i++) {
    const out = a.big && i % 2, R = (out ? 128 : 78) * size, w = (out ? -0.72 : 1) * a.spin + i / n * 6.283, e = {x: h.x + Math.cos(w) * R, y: h.y + Math.sin(w) * R, r: 15 * size, w: w + (out ? -1.57 : 1.57)};
    run.embers.push(e);
    near(run, e.x, e.y, e.r, (f, d, dx, dy) => { if (f.lit > run.t) return; f.lit = run.t + 0.32 / Math.max(1, run.quick * a.rate * 0.7); hurt(run, f, a.dmg, {fire: true, src: 'ember', push: 110, dx: f.x - h.x, dy: f.y - h.y}); });
  }
  if (a.big && (a.cd -= dt) <= 0) { a.cd = 0.55; run.zones.push({kind: 'fire', x: h.x, y: h.y, r: 96 * size, wide: true, life: 0.7, max: 0.7, dps: a.dmg * 0.8, src: 'ember', tick: 0}); }
}
// Until it is grown, what a hero begins with goes off this much as often while they stand: the early night belongs to whoever keeps moving.
const IDLE = 0.55;
export function attacks(run, dt) {
  const h = run.hero, fast = Math.max(0, h.v / (RUN * run.stat.speed) - 1), quick = run.stat.rate * (1 + Math.min(1.3, fast) * 0.45) * run.brisk;
  run.quick = quick;
  for (const a of run.arms) {
    if (a.id === 'streamer') continue;
    if (a.id === 'ember') { swing(run, a, dt); continue; }
    a.cd -= dt * quick * a.rate * (a.id === 'ricecake' && h.air ? 1.1 : 1) * (a.sig && !a.big && h.v < 60 ? IDLE : 1);
    if (a.cd > 0) continue;
    if (fire(run, a)) { a.cd += a.every; if (a.cd < 0) a.cd = 0; run.events.push({t: 'fire', id: a.id}); }
    else a.cd = 0.1;
  }
}

export function stepShots(run, dt) {
  const {shots, hero: h} = run;
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i];
    s.age += dt;
    if (s.lob) {
      const k = Math.min(1, s.age / s.life);
      s.x = s.sx + (s.tx - s.sx) * k; s.y = s.sy + (s.ty - s.sy) * k;
      if (k >= 1) { puddle(run, s.x, s.y, s.r, 2.6 * s.last, s.dmg); run.events.push({t: 'splat', x: s.x, y: s.y}); shots.splice(i, 1); }
      continue;
    }
    if (s.back && s.age > 0.45) {
      const dx = h.x - s.x, dy = h.y - s.y, d = Math.hypot(dx, dy) || 1, k = 1 - Math.exp(-6 * dt);
      s.vx += (dx / d * 560 - s.vx) * k; s.vy += (dy / d * 560 - s.vy) * k;
      if (!s.turned) { s.turned = true; s.seen.length = 0; }
      if (d < 26) { shots.splice(i, 1); continue; }
    }
    if (s.home) {
      const f = closest(run, s.x, s.y, 300);
      if (f) { const d = Math.hypot(f.x - s.x, f.y - s.y) || 1, k = 1 - Math.exp(-9 * dt); s.vx += ((f.x - s.x) / d * 480 - s.vx) * k; s.vy += ((f.y - s.y) / d * 480 - s.vy) * k; }
    }
    if (s.bend && !s.turned) { const w = s.bend * dt * 2, c = Math.cos(w), q = Math.sin(w), vx = s.vx; s.vx = vx * c - s.vy * q; s.vy = vx * q + s.vy * c; }
    s.x += s.vx * dt; s.y += s.vy * dt;
    let gone = s.age > s.life;
    if (!gone) near(run, s.x, s.y, s.r, (f, d, dx, dy) => {
      if (gone || s.seen.includes(f.id)) return;
      s.seen.push(f.id);
      if (s.chill && !f.boss) f.slow = Math.max(f.slow, 1);
      hurt(run, f, s.dmg, {src: s.src, push: s.push, dx: s.vx, dy: s.vy, raw: s.raw, dry: s.shard});
      if (s.bounce > 0) {
        s.bounce--;
        const g = closest(run, s.x, s.y, 220, s.seen);
        if (g) { const q = Math.hypot(g.x - s.x, g.y - s.y) || 1, v = Math.hypot(s.vx, s.vy); s.vx = (g.x - s.x) / q * v; s.vy = (g.y - s.y) / q * v; s.age = Math.min(s.age, s.life - 0.4); } else gone = true;
      } else if (s.pierce-- <= 0) gone = true;
    });
    if (gone) shots.splice(i, 1);
  }
}
export function stepZones(run, dt) {
  const h = run.hero;
  for (let i = run.zones.length - 1; i >= 0; i--) {
    const z = run.zones[i];
    if (!z) continue;
    if ((z.life -= dt) <= 0) { run.zones.splice(i, 1); continue; }
    if (z.warn > 0) { z.warn -= dt; continue; }
    if (z.foul && !h.air && (z.fan ? within({...z, shape: 'fan'}, h.x, h.y, 4) : Math.hypot(h.x - z.x, h.y - z.y) < z.r)) wound(run, z.foul, z.by || '어둑시니의 그늘');
    if (!z.dps || (z.tick -= dt) > 0) continue;
    z.tick = 0.3;
    near(run, z.x, z.y, z.r * 0.8, f => { if (z.slow) f.slow = Math.max(f.slow, 0.5); hurt(run, f, z.dps * 0.42, {src: z.src, dry: run.roll() < 0.6}); });
  }
}
export function stepBlasts(run, dt) {
  const due = [];
  for (let i = run.blasts.length - 1; i >= 0; i--) if ((run.blasts[i].delay -= dt) <= 0) due.push(...run.blasts.splice(i, 1));
  for (const b of due) {
    run.events.push({t: 'blast', x: b.x, y: b.y, r: b.r, kind: b.kind});
    near(run, b.x, b.y, b.r, (f, d, dx, dy) => { hurt(run, f, b.dmg, {src: b.src, push: b.push || 90, dx, dy, dry: b.dry}); });
  }
}
// Every weapon goes off once more, whatever it was waiting for.
export function volley(run) {
  for (const a of run.arms) {
    // These two are always out already, so they lash out once all round instead.
    if (a.id === 'ember' || a.id === 'streamer') blast(run, run.hero.x, run.hero.y, 104 * a.size * run.stat.size, a.dmg * 1.6, 'drum', 0, {src: a.id, push: 60});
    else fire(run, a);
  }
  run.events.push({t: 'volley', x: run.hero.x, y: run.hero.y});
}
