// One night on the table. Pure rules: no drawing, no clock but the one passed in.
import {dice} from './dice.js';
import {layTable, SIZE, BUTTER, SYRUP, WATER} from './land.js';
import {ARMS, BLENDS, FOODS, GRADES, RECIPES, SOAK, TASTES, chance} from './pantry.js';
import {HEROES} from './heroes.js';
import {bakeCake, stepCake} from './cake.js';

export const NIGHT = 420, STEP = 1 / 60;
export const RUN = 172, G = 1050, LEAP = 345, HOP = 0.12, ARM_SLOTS = 4, RECIPE_SLOTS = 4;
const SIGNATURE = {
  chik: {id: 'fizz', name: '거품', taste: null, line: '달리는 반대쪽으로 거품을 뿜어요', dmg: 5, every: 0.17, n: 1, size: 1, up: {dmg: 1.6, size: 0.13, rate: 0.1, burst: 0.2}},
  kkong: {id: 'icicle', name: '고드름', taste: null, line: '가까운 적에게 고드름을 던져요. 들이받는 힘도 세져요', dmg: 12, every: 0.95, n: 1, size: 1, up: {dmg: 4, n: 0.5, rate: 0.1, burst: 0.2}},
  peong: {id: 'kernel', name: '옥수수알', taste: null, line: '사방으로 튀어요. 공중에서는 더 자주 튀어요', dmg: 7, every: 1.05, n: 6, size: 1, up: {dmg: 2, n: 1, rate: 0.1, burst: 0.2}},
  jjuk: {id: 'string', name: '치즈 실', taste: null, line: '닿은 적은 붙들려 물지 못해요. 원을 닫으면 조여요', dmg: 7, every: 0.3, n: 1, size: 1, up: {dmg: 2.4, size: 0.16, burst: 0.25}},
};
const UP_NAME = {dmg: '피해', n: '평균 개수', size: '크기', rate: '빠르기', last: '지속', bounce: '튕김', burst: '큰 한 방'};
export const FOES = {
  mold: {hp: 9, speed: 64, dmg: 6, r: 15, xp: 1, looks: 3}, fly: {hp: 6, speed: 118, dmg: 5, r: 11, xp: 1}, bread: {hp: 70, speed: 52, dmg: 13, r: 28, xp: 5, big: true},
  spore: {hp: 28, speed: 42, dmg: 8, r: 17, xp: 3}, tomato: {hp: 260, speed: 46, dmg: 15, r: 36, xp: 14, big: true}, cake: {hp: 3400, speed: 34, dmg: 24, r: 100, xp: 0, big: true},
};
const HASH = 60, HW = Math.ceil(SIZE / HASH) + 2;

export function newRun({hero = 'chik', seed = 1} = {}) {
  const land = layTable(seed), s = land.start, sig = SIGNATURE[hero];
  const run = {
    seed, land, roll: dice(seed ^ 0x5bd1e995), t: 0, over: null, menu: null, queue: [], events: [], ids: 1, reach: 620,
    hero: {kind: hero, x: s.x, y: s.y, z: land.height(s.x, s.y), vx: Math.cos(land.down) * 60, vy: Math.sin(land.down) * 60, vz: 0, v: 60, top: RUN * HEROES[hero].speed, air: false, face: land.down, hp: HEROES[hero].hp, safe: 1, chain: 0, keep: 0, sinceLand: 9, sinceTap: 9, airT: 0, jumps: 0, slide: false, pressure: 0, body: 1, trail: [], spent: 0},
    foes: [], shots: [], spit: [], zones: [], blasts: [], echoes: [], stars: [], coins: [], treats: [], path: [], heads: new Int32Array(HW * HW), links: [],
    arms: [{...sig, sig: true, lv: 1, cd: 0.4, rate: 1, last: 1, burst: 1}], recipes: [], foods: {}, broth: {}, blends: [], soaked: [],
    level: 1, xp: 0, coin: 0, opened: 0, curse: 0, foil: 4, geyser: 0, spawn: 0, waves: 0, done: {},
    tally: {kills: 0, top: 0, hops: 0, best: 0, air: 0, dist: 0, bursts: 0, dmg: {}, first: null, blendAt: {}},
  };
  tune(run);
  run.hero.hp = run.stat.hp;
  return run;
}

// ---- growth
export function tune(run) {
  const f = k => run.foods[k] || 0, s = {dmg: 1, rate: 1, size: 1, n: 0, xp: 1, luck: 1, hp: HEROES[run.hero.kind].hp, speed: HEROES[run.hero.kind].speed};
  for (const r of run.recipes) s[RECIPES[r.id].stat] += r.add;
  s.speed += f('cube') * 0.07;
  s.xp += f('kelp') * 0.12;
  s.luck += f('anchovy') * 0.15;
  s.crit = 0.05 + f('sea') * 0.08;
  s.critDmg = 2 + f('soy') * 0.35;
  const taste = Object.fromEntries(Object.keys(TASTES).map(k => [k, run.broth[k] || 0]));
  for (const [k, n] of Object.entries(run.foods)) if (FOODS[k].taste) taste[FOODS[k].taste] += n;
  for (const a of run.arms) if (a.taste) taste[a.taste]++;
  run.taste = taste;
  run.soaked = Object.keys(taste).filter(k => taste[k] >= SOAK);
  if (run.soaked.includes('salt')) s.crit += 0.1;
  if (run.soaked.includes('umami')) s.xp += 0.2;
  for (const [id, b] of Object.entries(BLENDS)) if (!run.blends.includes(id) && b.of.every(k => run.soaked.includes(k))) {
    run.blends.push(id);
    run.tally.blendAt[id] = run.t;
    run.events.push({t: 'blend', id});
  }
  if (run.stat && s.hp > run.stat.hp) run.hero.hp += s.hp - run.stat.hp;
  run.stat = s;
}
const has = (run, k) => run.foods[k] || 0;
const blend = (run, k) => run.blends.includes(k);
export const need = level => Math.round(5 + level * 5 + level * level * 1.15);
export const boxPrice = run => Math.round(18 * 1.27 ** run.opened * 0.88 ** has(run, 'coupon'));

function grade(run) {
  const luck = run.stat.luck;
  return run.roll.weighted(GRADES, g => g.weight * (g.mul > 1 ? luck ** (g.mul) : 1));
}
export function offers(run) {
  const {roll} = run, list = [], open = [];
  for (const a of run.arms) open.push({w: a.sig ? 2.2 : 2, make: () => armUp(run, a)});
  if (run.arms.length < ARM_SLOTS) for (const id of Object.keys(ARMS)) if (!run.arms.some(a => a.id === id)) open.push({w: run.level < 6 ? 1.1 : 0.55, make: () => ({kind: 'arm', id, name: ARMS[id].name, taste: ARMS[id].taste, line: ARMS[id].line, tag: '새 공격', rows: []})});
  for (const id of Object.keys(RECIPES)) {
    const own = run.recipes.find(r => r.id === id);
    if (own || run.recipes.length < RECIPE_SLOTS) open.push({w: own ? 1.1 : 0.7, make: () => {
      const g = grade(run), r = RECIPES[id], add = r.by * g.mul, now = own?.add || 0, show = v => r.unit === '%' ? `+${Math.round(v * 100)}%` : `+${Math.round(v * 10) / 10}`;
      return {kind: 'recipe', id, name: r.name, line: r.line, grade: g, tag: own ? `${own.lv} → ${own.lv + 1}` : '새 조리법', add, rows: [[r.line, show(now), show(now + add)]]};
    }});
  }
  while (list.length < 3 && open.length) {
    const pick = roll.weighted(open, o => o.w);
    open.splice(open.indexOf(pick), 1);
    list.push(pick.make());
  }
  return list;
}
const ROUND = v => Math.round(v * 10) / 10;
function armUp(run, a) {
  const g = grade(run), keys = Object.keys(a.up), rows = [], add = {};
  while (rows.length < 2 && keys.length) {
    const k = keys.splice(Math.floor(run.roll() * keys.length), 1)[0], by = a.up[k] * g.mul;
    add[k] = by;
    rows.push(k === 'dmg' || k === 'n' || k === 'bounce' ? [UP_NAME[k], ROUND(a[k]), ROUND(a[k] + by)] : [UP_NAME[k], `${Math.round(a[k] * 100)}%`, `${Math.round((a[k] + by) * 100)}%`]);
  }
  return {kind: 'up', id: a.id, name: a.name, taste: a.taste, line: a.line, grade: g, tag: `${a.lv} → ${a.lv + 1}`, add, rows};
}
export function choose(run, i) {
  const m = run.menu, o = m.options?.[i];
  run.menu = null;
  if (m.kind === 'level' && o) {
    if (o.kind === 'arm') run.arms.push({...ARMS[o.id], id: o.id, lv: 1, cd: 0.2, rate: 1, last: 1, burst: 1, bounce: ARMS[o.id].bounce || 0});
    else if (o.kind === 'up') { const a = run.arms.find(v => v.id === o.id); a.lv++; for (const k in o.add) a[k] += o.add[k]; }
    else { const r = run.recipes.find(v => v.id === o.id); if (r) { r.add += o.add; r.lv++; } else run.recipes.push({id: o.id, add: o.add, lv: 1}); }
  } else if (m.kind === 'vend' && o && !o.sold && run.coin >= o.price) {
    run.coin -= o.price;
    o.sold = true;
    eat(run, o.id);
  } else if (m.kind === 'pot' && o) run.broth[o.id] = (run.broth[o.id] || 0) + 1;
  else if (m.kind === 'blender' && o) {
    run.foods[o.id] -= 2;
    const better = Object.keys(FOODS).filter(k => FOODS[k].taste === FOODS[o.id].taste && FOODS[k].grade > FOODS[o.id].grade);
    const got = run.roll.pick(better);
    eat(run, got);
    run.queue.push({kind: 'box', id: got, from: 'blender'});
  } else if (m.kind === 'milk' && i === 0) { run.curse += 0.25; run.events.push({t: 'milk'}); }
  if (m.place && (o || m.kind === 'milk' && i === 0) && m.kind !== 'vend') m.place.used = true;
  if (m.place) m.place.rest = 2.5;
  tune(run);
  nextMenu(run);
}
function eat(run, id) {
  run.foods[id] = (run.foods[id] || 0) + 1;
  tune(run);
}
function anyFood(run) {
  const g = run.roll.weighted([0, 1, 2], v => [100, 38 * run.stat.luck, 9 * run.stat.luck ** 1.6][v]);
  // Boxes lean a little towards tastes already on the plate, so a blend is a plan and not a lottery.
  return run.roll.weighted(Object.keys(FOODS).filter(k => FOODS[k].grade === g), k => 1 + Math.min(3, FOODS[k].taste ? run.taste[FOODS[k].taste] : 0) * 0.5);
}
function nextMenu(run) {
  if (run.menu || !run.queue.length) return;
  run.menu = run.queue.shift();
  if (run.menu.kind === 'level') run.menu.options = offers(run);
}

// ---- helpers
function sort(run) {
  run.heads.fill(-1);
  const {foes, heads, links} = run;
  for (let i = 0; i < foes.length; i++) {
    const f = foes[i], c = cell(f.x) + cell(f.y) * HW;
    links[i] = heads[c];
    heads[c] = i;
  }
}
const cell = v => Math.max(0, Math.min(HW - 1, (v / HASH) | 0));
export function near(run, x, y, r, each) {
  const pad = r + 40, x1 = cell(x + pad), y1 = cell(y + pad);
  for (let cy = cell(y - pad); cy <= y1; cy++) for (let cx = cell(x - pad); cx <= x1; cx++) for (let i = run.heads[cx + cy * HW]; i >= 0; i = run.links[i]) {
    const f = run.foes[i];
    if (!f || f.dead) continue;
    const dx = f.x - x, dy = f.y - y, q = r + f.r;
    if (dx * dx + dy * dy < q * q) each(f, Math.hypot(dx, dy) || 1, dx, dy);
  }
}
function closest(run, x, y, reach, skip) {
  let best = null, at = reach * reach;
  for (const f of run.foes) {
    if (f.dead || skip?.includes(f.id)) continue;
    const d = (f.x - x) ** 2 + (f.y - y) ** 2;
    if (d < at) { at = d; best = f; }
  }
  return best;
}
export function blast(run, x, y, r, dmg, kind, delay = 0, more = {}) {
  if (run.blasts.length < 160) run.blasts.push({x, y, r, dmg, kind, delay, ...more});
}

// The first promise: how well you run is how hard you hit. Each kept beat and each step above a walk adds to every blow.
export const might = run => 1 + run.hero.chain * 0.12 + Math.min(1.4, Math.max(0, run.hero.v / (RUN * run.stat.speed) - 1)) * 0.6;
export function hurt(run, f, base, o = {}) {
  if (f.dead) return;
  const {roll, stat} = run, soaked = run.soaked;
  let dmg = base * stat.dmg * (1 + has(run, 'kimchi') * 0.09 * (run.t / 60)) * (1 + f.sour * (0.07 * has(run, 'juice') + (soaked.includes('sour') ? 0.15 : 0)));
  if (!o.dot) dmg *= might(run);
  if (f.big) dmg *= 1 + has(run, 'vinegar') * 0.3;
  if (f.frozen > 0) dmg *= 1.25;
  const crit = !o.dot && roll() < stat.crit;
  if (crit) dmg *= stat.critDmg;
  f.hp -= dmg;
  f.flash = o.dot ? Math.max(f.flash, 0.25) : 1;
  const src = o.src || 'etc';
  run.tally.dmg[src] = (run.tally.dmg[src] || 0) + Math.min(dmg, dmg + f.hp);
  if (!o.dot || roll() < 0.3) run.events.push({t: 'hit', x: f.x, y: f.y, n: dmg, crit, dot: o.dot, taste: o.taste});
  if (o.push && !f.boss) { const k = o.push * (f.big ? 0.25 : 1), d = Math.hypot(o.dx, o.dy) || 1; f.kx += o.dx / d * k; f.ky += o.dy / d * k; }
  if (!o.dot && !o.dry) for (let i = 0; i <= Math.min(3, has(run, 'msg')); i++) {
    if (roll() < chance(has(run, 'gochu'), 0.16) + (soaked.includes('hot') ? 0.12 : 0) || o.taste === 'hot' && roll() < 0.35) f.burn = Math.max(f.burn, 2.5);
    if (soaked.includes('sweet')) f.slow = Math.max(f.slow, 1.2);
    if (has(run, 'juice') || soaked.includes('sour') || o.taste === 'sour') f.sour = Math.min(5, f.sour + 1);
    if (blend(run, 'maep') && roll() < 0.3) f.glaze = 6;
  }
  if (f.hp <= 0) fall(run, f, o);
}

function fall(run, f, o) {
  if (f.boss && f.tier > 1) return bakeCake(run, f, -1);
  f.dead = true;
  run.tally.kills++;
  const {roll, hero} = run;
  run.events.push({t: 'fall', x: f.x, y: f.y, kind: f.kind, look: f.look, r: f.r, frozen: f.frozen > 0, taste: o.taste, burn: f.burn > 0});
  if (f.boss) return finish(run, true);
  const xp = FOES[f.kind].xp * (f.elite ? 5 : 1);
  if (run.stars.length < 420) run.stars.push({x: f.x, y: f.y, n: xp, c: (roll() * 5) | 0, born: run.t});
  else run.stars[(roll() * run.stars.length) | 0].n += xp;
  if (roll() < (f.big ? 1 : 0.16) * (1 + run.curse)) run.coins.push({x: f.x + 8, y: f.y + 4, n: f.big ? 7 : 1, born: run.t});
  if (f.elite) run.treats.push({x: f.x, y: f.y, kind: 'box'});
  else if (roll() < 0.0035) run.treats.push({x: f.x, y: f.y, kind: roll() < 0.6 ? 'berry' : 'spoon'});
  if (f.kind === 'tomato') run.zones.push({kind: 'rot', x: f.x, y: f.y, r: 62, life: 7, dps: 0, foul: 9});
  const n = has(run, 'crystal');
  if (n && !o.shard) for (let i = 0; i < 2 + n; i++) shoot(run, {kind: 'crystal', x: f.x, y: f.y, a: roll() * 6.283, v: 380, life: 0.45, r: 9, dmg: 7 + n * 2, taste: 'salt', src: 'crystal', shard: true, pierce: 1});
  if (f.burn > 0 && has(run, 'capsa')) blast(run, f.x, f.y, 58, 20 + has(run, 'capsa') * 14, 'fire', 0.06, {taste: 'hot', src: 'capsa', dry: run.blasts.length > 30});
  if (f.glaze > 0 && f.burn > 0) blast(run, f.x, f.y, 66, 12 + run.t * 0.04, 'glaze', 0.08, {taste: 'hot', src: 'maep', ignite: true, dry: true});
  if (hero.kind === 'peong') {
    if (hero.air) { if ((hero.hops || 0) < 3) hero.jumps = 1; run.tally.air++; }
    if (roll() < (hero.air ? 0.36 : 0.18)) blast(run, f.x, f.y, 50 * run.stat.size, 9 * run.arms[0].burst + run.arms[0].dmg * 0.6, 'pop', 0.09, {src: 'kernel', dry: true});
  }
}

function shoot(run, s) {
  if (run.shots.length > 340) return;
  run.shots.push({pierce: 0, bounce: 0, seen: [], spin: run.roll() * 6, ...s, vx: Math.cos(s.a) * s.v, vy: Math.sin(s.a) * s.v, age: 0});
}

// ---- hero
function leap(run, power, h = run.hero) {
  h.air = true;
  h.vz = LEAP * power * (1 + has(run, 'floss') * 0.07);
  h.airT = 0;
  h.sinceTap = 9;
}
function moveHero(run, input, dt) {
  const h = run.hero, {land} = run, ice = h.kind === 'kkong', top = RUN * run.stat.speed * (ice ? 1 + (1 - h.body) * 0.55 : 1);
  const push = Math.min(1, Math.hypot(input.x, input.y)), ax = push ? input.x / Math.hypot(input.x, input.y) : 0, ay = push ? input.y / Math.hypot(input.x, input.y) : 0;
  let v = Math.hypot(h.vx, h.vy);
  const ground0 = land.height(h.x, h.y), butter = !h.air && land.wet(h.x, h.y, BUTTER) > 0.35, syrup = !h.air && land.wet(h.x, h.y, SYRUP) > 0.4, water = !h.air && land.wet(h.x, h.y, WATER) > 0.4;
  h.onButter = butter; h.onWater = water;
  h.sinceTap += dt;
  h.keep -= dt;
  if (input.tap) h.sinceTap = 0;
  h.slide = !h.air && (input.hold && v > top * 0.6 || input.slide && v > top * 0.35);
  const [gx, gy] = land.slope(h.x, h.y);
  if (!h.air) {
    h.sinceLand += dt;
    const pull = h.slide || butter ? 980 : ice ? 620 : 240;
    h.vx -= gx * pull * dt; h.vy -= gy * pull * dt;
    v = Math.hypot(h.vx, h.vy);
    const grip = h.slide ? 0.42 : butter ? 0.55 : ice ? 0.5 : 1;
    if (push && !h.slide) {
      const want = Math.max(top * push, v * (v > top ? 1 : 0)), a = (grip < 1 ? 620 : 1700) * dt, dx = ax * want - h.vx, dy = ay * want - h.vy, d = Math.hypot(dx, dy) || 1;
      h.vx += dx / d * Math.min(d, a); h.vy += dy / d * Math.min(d, a);
    } else if (push) turn(h, ax, ay, 2.7 * dt);
    else if (!h.slide) { const k = Math.exp(-(ice || butter ? 1.1 : 9) * dt); h.vx *= k; h.vy *= k; }
    v = Math.hypot(h.vx, h.vy);
    const drag = syrup ? 3.2 : h.slide || butter ? (v > top ? 0.22 : 0.5) : v > top ? (ice ? 0.32 : 1.5) : 0;
    if (drag && (v > top || syrup || h.slide)) { const k = Math.exp(-drag * dt); h.vx *= k; h.vy *= k; }
    if (h.sinceLand > 0.3 && !h.slide && !butter && h.keep <= 0) h.chain = 0;
  } else if (push) {
    turn(h, ax, ay, 2.2 * dt);
    if (v < top) { h.vx += ax * 560 * dt; h.vy += ay * 560 * dt; }
  }
  // Up. A tap in the air spends a stored jump, or waits for the ground.
  if (h.sinceTap < HOP) {
    if (!h.air) {
      if (h.sinceLand < HOP && h.airT > 0.2) hop(run, top);
      else leap(run, 1);
      run.events.push({t: 'jump', x: h.x, y: h.y, chain: h.chain});
    } else if (h.jumps > 0 && h.airT > 0.12) { h.jumps--; h.hops = (h.hops || 0) + 1; leap(run, Math.max(0.42, 0.92 - h.hops * 0.07)); run.events.push({t: 'jump', x: h.x, y: h.y, chain: 0, mid: true}); }
  }
  v = Math.hypot(h.vx, h.vy);
  const cap = RUN * 3.4;
  if (v > cap) { h.vx *= cap / v; h.vy *= cap / v; v = cap; }
  const climb = gx * h.vx + gy * h.vy;
  h.x += h.vx * dt; h.y += h.vy * dt;
  walls(run, h, h.kind === 'kkong' ? 15 * h.body : 15, h.z - ground0 > 30);
  const ground = land.height(h.x, h.y);
  if (h.air) {
    h.airT += dt;
    h.vz -= G * (1 - Math.min(0.4, has(run, 'floss') * 0.07)) * dt;
    h.z += h.vz * dt;
    if (h.z <= ground && h.vz < 0) land_(run, ground, top);
  } else {
    // Over a crest at speed the feet leave the cloth.
    const free = h.z + climb * dt - 0.5 * G * dt * dt;
    if (free > ground + 1.4 && v > top * 1.5) { h.air = true; h.vz = Math.max(40, climb); h.airT = 0.1; h.z = free; }
    else h.z = ground;
  }
  if (v > 20) h.face = Math.atan2(h.vy, h.vx);
  h.v = v; h.top = top;
  run.tally.top = Math.max(run.tally.top, v);
  run.tally.dist += v * dt;
}
function turn(h, ax, ay, by) {
  const v = Math.hypot(h.vx, h.vy), a = Math.atan2(h.vy, h.vx), d = Math.atan2(ay, ax) - a, diff = Math.atan2(Math.sin(d), Math.cos(d)), t = Math.max(-by, Math.min(by, diff));
  const k = v * (1 - Math.abs(t) * 0.12);
  h.vx = Math.cos(a + t) * k; h.vy = Math.sin(a + t) * k;
}
// A habit done well keeps the beat too, for the ones who would rather not jump.
function beat(run, n, keep) {
  const h = run.hero;
  h.chain = Math.min(5, h.chain + n);
  h.keep = Math.max(h.keep, keep);
  run.tally.best = Math.max(run.tally.best, h.chain);
}
function hop(run, top) {
  const h = run.hero, v = Math.hypot(h.vx, h.vy) || 1;
  h.chain = Math.min(5, h.chain + 1);
  const gain = Math.min(top * 2.5, Math.max(v, top * 0.9) + top * 0.13) / v;
  if (gain > 1) { h.vx *= gain; h.vy *= gain; }
  run.tally.hops++;
  run.tally.best = Math.max(run.tally.best, h.chain);
  leap(run, 0.92);
  run.events.push({t: 'hop', x: h.x, y: h.y, chain: h.chain});
}
function land_(run, ground, top) {
  const h = run.hero, fallV = -h.vz, [gx, gy] = run.land.slope(h.x, h.y);
  h.z = ground; h.air = false; h.vz = 0; h.sinceLand = 0;
  h.vx -= gx * fallV * 0.55; h.vy -= gy * fallV * 0.55;
  run.events.push({t: 'land', x: h.x, y: h.y, hard: fallV / 400});
  near(run, h.x, h.y, 36, (f, d, dx, dy) => hurt(run, f, 5 + h.chain * 3, {push: 160, dx, dy, src: 'stomp', dry: true}));
  if (has(run, 'jelly')) blast(run, h.x, h.y, 80 + h.chain * 8, 16 + has(run, 'jelly') * 16, 'ring', 0, {src: 'jelly', taste: 'sweet', push: 220});
  if (h.kind === 'peong') h.jumps = h.hops = 0;
  if (h.kind === 'chik' && h.pressure >= 1) {
    const a = run.arms[0], v = Math.max(1, Math.hypot(h.vx, h.vy));
    h.pressure = 0;
    run.tally.bursts++;
    run.tally.first ??= run.t;
    blast(run, h.x, h.y, 150 * a.size * run.stat.size, (32 + a.dmg * 4) * a.burst, 'fizz', 0, {src: 'burst', push: 420});
    const k = Math.max(top * 1.7, v) / v;
    h.vx *= k; h.vy *= k;
    leap(run, 1.45);
    h.safe = Math.max(h.safe, 0.85);
  }
}
function walls(run, o, r, over) {
  for (const p of run.land.solids) {
    if (p.gone || over && p.r < 46) continue;
    const dx = o.x - p.x, dy = o.y - p.y, q = p.r + r, d2 = dx * dx + dy * dy;
    if (d2 >= q * q) continue;
    const d = Math.sqrt(d2) || 1, nx = dx / d, ny = dy / d;
    o.x = p.x + nx * q; o.y = p.y + ny * q;
    const into = o.vx * nx + o.vy * ny;
    if (into < 0) { o.vx -= into * nx; o.vy -= into * ny; }
  }
  const m = 70;
  if (o.x < m) { o.x = m; o.vx = Math.max(0, o.vx); } else if (o.x > SIZE - m) { o.x = SIZE - m; o.vx = Math.min(0, o.vx); }
  if (o.y < m) { o.y = m; o.vy = Math.max(0, o.vy); } else if (o.y > SIZE - m) { o.y = SIZE - m; o.vy = Math.min(0, o.vy); }
}

// The one thing each hero does.
function habit(run, dt) {
  const h = run.hero, sig = run.arms[0], fast = h.v / (RUN * run.stat.speed);
  const ram = h.kind === 'kkong' ? fast > 1.05 : (h.slide || h.onButter) && fast > 1.3;
  if (ram && h.z - run.land.height(h.x, h.y) < 26) near(run, h.x, h.y, 20 * (h.kind === 'kkong' ? 0.5 + h.body : 1), (f, d, dx, dy) => {
    if (f.ram > run.t) return;
    f.ram = run.t + 0.3;
    if (h.kind === 'kkong') {
      run.tally.first ??= run.t;
      h.safe = Math.max(h.safe, 0.32);
      if (!f.boss) f.frozen = 1.6;
      hurt(run, f, (15 + sig.dmg * 1.3) * fast * (0.55 + h.body * 0.6) * sig.burst, {push: 240, dx: dx + h.vx, dy: dy + h.vy, src: 'ram', dry: false});
      beat(run, 1, 1.6);
      if (f.dead) { h.body = Math.min(1, h.body + 0.02); h.hp = Math.min(run.stat.hp, h.hp + 0.7); for (let i = 0; i < 4; i++) shoot(run, {kind: 'shard', x: f.x, y: f.y, a: h.face + (i - 1.5) * 0.6, v: 420, life: 0.4, r: 9, dmg: sig.dmg * 0.6, src: 'shard', shard: true, pierce: 1}); }
    } else hurt(run, f, 7 * fast * fast, {push: 260, dx: dx + h.vx, dy: dy + h.vy, src: 'ram', dry: true});
  });
  if (h.kind === 'chik') {
    const was = h.pressure;
    h.pressure = Math.min(1, h.pressure + dt * (h.v / 860 + (h.air ? 0.05 : 0)) + (h.sinceLand === 0 ? 0.05 + h.chain * 0.03 : 0));
    if (was < 1 && h.pressure >= 1) run.events.push({t: 'full'});
  } else if (h.kind === 'kkong') {
    h.body = Math.max(0.45, Math.min(1, h.body + (h.onWater ? 0.6 : -0.0075) * dt));
    if (h.onWater && !h.wasWet) run.events.push({t: 'freeze', x: h.x, y: h.y});
    h.wasWet = h.onWater;
    near(run, h.x, h.y, 66 * sig.size, f => { f.slow = Math.max(f.slow, 0.3); });
  } else if (h.kind === 'peong') { if (h.air && h.airT > 1) run.tally.first ??= run.t; }
  else if (h.kind === 'jjuk') lasso(run, h, sig, dt);
}
function lasso(run, h, sig, dt) {
  const t = h.trail, last = t[t.length - 1], most = Math.round(64 * sig.size * run.stat.size * Math.max(1, h.v / RUN));
  sig.tick = (sig.tick || 0) - dt;
  if (!last || Math.hypot(h.x - last.x, h.y - last.y) > 12) {
    t.push({x: h.x, y: h.y});
    while (t.length > most) t.shift();
    const n = t.length;
    if (n > 8) {
      const a = t[n - 2], b = t[n - 1];
      for (let i = n - 8; i > 0; i--) if (cross(a, b, t[i - 1], t[i]) || i < n - 16 && Math.hypot(b.x - t[i].x, b.y - t[i].y) < 26) {
        const loop = t.slice(i), box = {x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9};
        let area = 0, cx = 0, cy = 0;
        loop.forEach((p, j) => { const q = loop[(j + 1) % loop.length]; area += p.x * q.y - q.x * p.y; cx += p.x; cy += p.y; box.x0 = Math.min(box.x0, p.x); box.x1 = Math.max(box.x1, p.x); box.y0 = Math.min(box.y0, p.y); box.y1 = Math.max(box.y1, p.y); });
        if (Math.abs(area) / 2 < 3200) continue;
        cx /= loop.length; cy /= loop.length;
        const inside = run.foes.filter(f => !f.dead && f.x > box.x0 && f.x < box.x1 && f.y > box.y0 && f.y < box.y1 && within(loop, f.x, f.y));
        // Whatever is stuck to the thread goes in with whatever is ringed by it.
        const stuck = new Set(inside);
        for (let j = 0; j < loop.length; j += 2) near(run, loop[j].x, loop[j].y, 46, f => { if (!f.dead && !stuck.has(f)) { stuck.add(f); inside.push(f); } });
        run.events.push({t: 'lasso', loop, x: cx, y: cy, n: inside.length});
        if (inside.length) { run.tally.bursts++; run.tally.first ??= run.t; beat(run, inside.length > 3 ? 2 : 1, 5); }
        for (const f of inside) hurt(run, f, (40 + sig.dmg * 5) * sig.burst * (1 + Math.min(2, inside.length * 0.08)), {push: 300, dx: cx - f.x, dy: cy - f.y, src: 'lasso'});
        h.trail = [{x: h.x, y: h.y}];
        // Closing it snaps you out of the ring, faster for every one caught.
        if (inside.length) { h.hp = Math.min(run.stat.hp, h.hp + Math.min(8, inside.length * 0.8)); const k = Math.min(2.5 * h.top, h.v * 1.25 + inside.length * 9) / Math.max(60, h.v); if (k > 1) { h.vx *= k; h.vy *= k; } h.safe = Math.max(h.safe, 0.9); }
        break;
      }
    }
  }
  if (sig.tick <= 0) {
    sig.tick = sig.every;
    const seen = new Set();
    for (let i = 0; i < h.trail.length; i += 2) near(run, h.trail[i].x, h.trail[i].y, 14, f => { if (!seen.has(f)) { seen.add(f); f.held = 0.7; hurt(run, f, sig.dmg * 0.35, {src: 'string', dry: true}); } });
  }
}
const side = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
const cross = (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
export function within(loop, x, y) {
  let hit = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) if (loop[i].y > y !== loop[j].y > y && x < (loop[j].x - loop[i].x) * (y - loop[i].y) / (loop[j].y - loop[i].y) + loop[i].x) hit = !hit;
  return hit;
}

// ---- attacks
function count(run, a, n = a.n) {
  const whole = n + run.stat.n;
  return Math.floor(whole) + (run.roll() < whole % 1 ? 1 : 0);
}
function fire(run, a, echo) {
  const h = run.hero, {roll, stat} = run, k = echo ? 0.7 : 1, size = a.size * stat.size, dmg = a.dmg * k, base = {x: h.x, y: h.y, dmg, taste: a.taste, src: a.id, echo};
  const target = closest(run, h.x, h.y, 420), aim = target ? Math.atan2(target.y - h.y, target.x - h.x) : h.face;
  switch (a.id) {
    case 'fizz': for (let i = 0; i < count(run, a); i++) shoot(run, {...base, kind: 'foam', a: (h.v > 40 ? h.face + Math.PI : roll() * 6.28) + roll.range(-0.42, 0.42), v: roll.range(190, 270), life: 0.5, r: 14 * size, pierce: 2, push: 60}); return true;
    case 'icicle': if (!target) return false; { const n = count(run, a); for (let i = 0; i < n; i++) shoot(run, {...base, kind: 'icicle', a: aim + (i - (n - 1) / 2) * 0.17, v: 470, life: 0.9, r: 11 * size, pierce: 3, chill: 1}); } return true;
    case 'kernel': { const n = count(run, a), o = roll() * 6.28; for (let i = 0; i < n; i++) shoot(run, {...base, kind: 'kernel', a: o + i / n * 6.283, v: 330, life: 0.62, r: 10 * size, pierce: 1, push: 70}); } return true;
    case 'salt': if (!target) return false; { const n = count(run, a); for (let i = 0; i < n; i++) shoot(run, {...base, kind: 'grain', a: aim + roll.range(-0.42, 0.42), v: roll.range(360, 480), life: 0.38 * size, r: 8 * size, pierce: 1, push: 50}); } return true;
    case 'lemon': { const n = count(run, a); for (let i = 0; i < n; i++) shoot(run, {...base, kind: 'lemon', a: aim + i / n * 6.283, v: 430, life: 1.5, r: 18 * size, pierce: 99, back: true}); } return true;
    case 'peas': if (!target) return false; { const n = count(run, a); for (let i = 0; i < n; i++) shoot(run, {...base, kind: 'pea', a: aim + roll.range(-0.2, 0.2), v: 440, life: 1.3, r: 8 * size, bounce: a.bounce, push: 40}); } return true;
    case 'honey': { const n = count(run, a); for (let i = 0; i < n; i++) { const f = run.foes.length ? run.foes[(roll() * run.foes.length) | 0] : null, ok = f && Math.hypot(f.x - h.x, f.y - h.y) < 420; lob(run, ok ? f.x : h.x + roll.range(-160, 160), ok ? f.y : h.y + roll.range(-160, 160), {...base, r: 60 * size, last: a.last}); } } return true;
    case 'wasabi': blast(run, h.x, h.y, 118 * size, dmg, 'wasabi', 0, {taste: 'hot', src: 'wasabi', push: 380, echo}); return true;
    default: return true;
  }
}
const lob = (run, x, y, s) => run.shots.push({...s, kind: 'honey', lob: true, sx: s.x, sy: s.y, tx: x, ty: y, age: 0, life: 0.55, spin: 0, seen: []});

function attacks(run, dt) {
  const h = run.hero, fast = Math.max(0, h.v / (RUN * run.stat.speed) - 1), quick = run.stat.rate * (1 + Math.min(1.3, fast) * 0.45 + has(run, 'cheong') * 0.45 * Math.min(1, fast));
  run.quick = quick;
  for (const a of run.arms) {
    if (a.id === 'string') continue;
    if (a.id === 'oil') {
      a.cd -= h.air ? 0 : h.v * dt;
      if (a.cd <= 0) { a.cd = 34; oil(run, a, 1); if (blend(run, 'dan')) run.echoes.push({a, t: 0.16, oil: true, x: h.x, y: h.y}); }
      continue;
    }
    a.cd -= dt * quick * a.rate * (a.id === 'kernel' && h.air ? 1.1 : 1);
    if (a.cd > 0) continue;
    if (fire(run, a, false)) { a.cd += a.every; if (a.cd < 0) a.cd = 0; run.events.push({t: 'fire', id: a.id}); if (blend(run, 'dan')) run.echoes.push({a, t: 0.16}); }
    else a.cd = 0.1;
  }
  for (let i = run.echoes.length - 1; i >= 0; i--) {
    const e = run.echoes[i];
    if ((e.t -= dt) > 0) continue;
    run.echoes.splice(i, 1);
    if (e.oil) oil(run, e.a, 0.7, e.x + run.roll.range(-26, 26), e.y + run.roll.range(-26, 26)); else fire(run, e.a, true);
  }
  if (blend(run, 'eol')) {
    const last = run.path[run.path.length - 1];
    if (!h.air && (!last || Math.hypot(last.x - h.x, last.y - h.y) > 66)) { run.path.push({x: h.x, y: h.y}); if (run.path.length > 9) run.path.shift(); }
    if ((run.geyser -= dt) <= 0 && run.path.length > 4) { run.geyser = 2.3; run.path.forEach((p, i) => blast(run, p.x, p.y, 56 * run.stat.size, 30, 'geyser', i * 0.09, {taste: 'hot', src: 'eol', push: 120, ignite: true})); run.path = []; }
  }
}
function oil(run, a, k, x = run.hero.x, y = run.hero.y) {
  run.zones.push({kind: 'fire', x, y, r: 24 * a.size * run.stat.size, life: 1.9 * a.last, max: 1.9 * a.last, dps: a.dmg * k, taste: 'hot', src: 'oil', tick: 0});
}

function stepShots(run, dt) {
  const {shots, hero: h} = run;
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i];
    s.age += dt;
    if (s.lob) {
      const k = Math.min(1, s.age / s.life);
      s.x = s.sx + (s.tx - s.sx) * k; s.y = s.sy + (s.ty - s.sy) * k;
      if (k >= 1) { run.zones.push({kind: 'honey', x: s.x, y: s.y, r: s.r, life: 2.6 * s.last, max: 2.6 * s.last, dps: s.dmg, taste: 'sweet', src: 'honey', tick: 0, slow: 0.4}); run.events.push({t: 'splat', x: s.x, y: s.y}); shots.splice(i, 1); }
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
    s.x += s.vx * dt; s.y += s.vy * dt;
    let gone = s.age > s.life;
    if (!gone) near(run, s.x, s.y, s.r, (f, d, dx, dy) => {
      if (gone || s.seen.includes(f.id)) return;
      s.seen.push(f.id);
      if (s.chill && !f.boss) f.slow = Math.max(f.slow, 1);
      hurt(run, f, s.dmg, {taste: s.taste, src: s.src, push: s.push, dx: s.vx, dy: s.vy, shard: s.shard, dry: s.shard});
      if (s.bounce > 0) {
        s.bounce--;
        const g = closest(run, s.x, s.y, 220, s.seen);
        if (g) { const q = Math.hypot(g.x - s.x, g.y - s.y) || 1, v = Math.hypot(s.vx, s.vy); s.vx = (g.x - s.x) / q * v; s.vy = (g.y - s.y) / q * v; s.age = Math.min(s.age, s.life - 0.4); } else gone = true;
      } else if (s.pierce-- <= 0) gone = true;
    });
    if (gone) shots.splice(i, 1);
  }
}
function stepZones(run, dt) {
  const h = run.hero;
  for (let i = run.zones.length - 1; i >= 0; i--) {
    const z = run.zones[i];
    if ((z.life -= dt) <= 0) { run.zones.splice(i, 1); continue; }
    if (z.foul && !h.air && Math.hypot(h.x - z.x, h.y - z.y) < z.r) wound(run, z.foul, '썩은 토마토');
    if (!z.dps || (z.tick -= dt) > 0) continue;
    z.tick = 0.3;
    near(run, z.x, z.y, z.r * 0.8, f => { if (z.slow) f.slow = Math.max(f.slow, 0.5); hurt(run, f, z.dps * 0.42, {taste: z.taste, src: z.src, dry: run.roll() < 0.6}); });
  }
}
function stepBlasts(run, dt) {
  const due = [];
  for (let i = run.blasts.length - 1; i >= 0; i--) if ((run.blasts[i].delay -= dt) <= 0) due.push(...run.blasts.splice(i, 1));
  for (const b of due) {
    run.events.push({t: 'blast', x: b.x, y: b.y, r: b.r, kind: b.kind, echo: b.echo});
    near(run, b.x, b.y, b.r, (f, d, dx, dy) => { if (b.ignite) f.burn = Math.max(f.burn, 2); hurt(run, f, b.dmg, {taste: b.taste, src: b.src, push: b.push || 90, dx, dy, dry: b.dry}); });
  }
}

// ---- foes
export function hatch(run, kind, x, y, more = {}) {
  const d = FOES[kind], m = run.t / 60, hard = (1 + m * 0.36 + m * m * 0.15) * (1 + run.curse * 1.1) * (run.t > NIGHT ? 2 ** ((run.t - NIGHT) / 25) : 1), look = more.look || 0;
  const hp = d.hp * hard * [1, 2.3, 5][look] * (more.elite ? 7 : 1);
  const f = {id: run.ids++, kind, look, x, y, vx: 0, vy: 0, kx: 0, ky: 0, hp, max: hp, r: d.r * (more.elite ? 1.5 : 1), dmg: d.dmg * (1 + m * 0.08) * (1 + run.curse) * (run.t > NIGHT ? 2 : 1), speed: d.speed * run.roll.range(0.88, 1.12) * [1, 1.1, 1.2][look], big: d.big || more.elite, flash: 0, slow: 0, burn: 0, sour: 0, frozen: 0, glaze: 0, ram: 0, wait: run.roll.range(1, 3), state: 'walk', age: run.roll() * 9, tick: 0, ...more};
  run.foes.push(f);
  return f;
}
function edge(run, lead = false) {
  const h = run.hero;
  for (let i = 0; i < 12; i++) {
    const a = lead && run.roll() < 0.6 ? h.face + run.roll.range(-0.9, 0.9) : run.roll() * 6.283, x = h.x + Math.cos(a) * run.reach, y = h.y + Math.sin(a) * run.reach;
    if (x > 60 && y > 60 && x < SIZE - 60 && y < SIZE - 60) return [x, y];
  }
  const a = Math.atan2(SIZE / 2 - h.y, SIZE / 2 - h.x);
  return [h.x + Math.cos(a) * run.reach, h.y + Math.sin(a) * run.reach];
}
function spawner(run, dt) {
  const t = run.t, late = t > NIGHT, m = t / 60, want = Math.min(late ? 420 : 380, (12 + t * 0.36 + m * m * 5) * (1 + run.curse * 0.7) * (late ? 2 : 1)) * (run.boss ? 0.55 : 1);
  run.spawn -= dt;
  if (run.spawn <= 0 && run.foes.length < want) {
    run.spawn = 0.22;
    const batch = Math.min(14, 2 + Math.ceil((want - run.foes.length) * 0.16)), [x, y] = edge(run, true);
    for (let i = 0; i < batch; i++) {
      const r = run.roll(), look = late ? 2 : r < (t - 190) / 420 ? 2 : r < (t - 75) / 260 ? 1 : 0;
      hatch(run, 'mold', x + run.roll.range(-70, 70), y + run.roll.range(-70, 70), {look});
    }
    if (t > 70 && run.roll() < 0.1 + m * 0.012) hatch(run, 'bread', ...edge(run, true));
    if (t > 80 && run.roll() < 0.05) { const [fx, fy] = edge(run, true); for (let i = 0; i < 4 + m; i++) hatch(run, 'fly', fx + run.roll.range(-50, 50), fy + run.roll.range(-50, 50)); }
    if (t > 100 && run.roll() < 0.10 + m * 0.012) hatch(run, 'spore', ...edge(run, true));
    if (t > 165 && run.roll() < 0.045) hatch(run, 'tomato', ...edge(run, true));
  }
  // Something bigger every so often.
  const wave = Math.floor(t / 45);
  if (wave > run.waves && !run.boss) {
    run.waves = wave;
    const [x, y] = edge(run);
    if (wave % 2) for (let i = 0; i < 16 + wave * 6; i++) hatch(run, 'fly', x + run.roll.range(-90, 90), y + run.roll.range(-90, 90));
    else for (let i = 0, n = 22 + wave * 4; i < n; i++) { const a = i / n * 6.283; hatch(run, 'mold', clampIn(run.hero.x + Math.cos(a) * run.reach * 0.86), clampIn(run.hero.y + Math.sin(a) * run.reach * 0.86), {look: wave > 5 ? 2 : wave > 2 ? 1 : 0}); }
    if (wave >= 2 && wave % 2 === 0) hatch(run, wave % 4 ? 'bread' : 'tomato', ...edge(run), {elite: true});
    run.events.push({t: 'wave', n: wave});
  }
}
const clampIn = v => Math.max(60, Math.min(SIZE - 60, v));

function stepFoes(run, dt) {
  const {foes, hero: h, land} = run, hz = h.z - land.height(h.x, h.y), glue = blend(run, 'maep'), body = h.kind === 'kkong' ? 9 + 7 * h.body : 15;
  for (let i = foes.length - 1; i >= 0; i--) {
    const f = foes[i];
    if (f.dead) { foes[i] = foes[foes.length - 1]; foes.pop(); continue; }
    f.age += dt;
    f.flash = Math.max(0, f.flash - dt * 7);
    f.slow -= dt; f.burn -= dt; f.frozen -= dt; f.glaze -= dt;
    if (f.burn > 0 && (f.tick -= dt) <= 0) { f.tick = 0.4; hurt(run, f, 3.2 + run.t * 0.012, {dot: true, taste: 'hot', src: 'burn'}); if (f.dead) continue; }
    if (f.boss) { stepCake(run, f, dt); }
    const dx = h.x - f.x, dy = h.y - f.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    if (d > run.reach * 1.75 && !f.boss) { const [x, y] = edge(run, true); f.x = x; f.y = y; continue; }
    let v = f.speed, wx = ux, wy = uy;
    if (f.kind === 'bread' && !f.boss) {
      f.wait -= dt;
      if (f.state === 'walk' && f.wait < 0 && d < 300) { f.state = 'aim'; f.wait = 0.7; f.ax = ux; f.ay = uy; run.events.push({t: 'aim', id: f.id}); }
      else if (f.state === 'aim') { v = 0; f.ax += (ux - f.ax) * dt * 2; f.ay += (uy - f.ay) * dt * 2; if (f.wait < 0) { f.state = 'rush'; f.wait = 0.75; const q = Math.hypot(f.ax, f.ay) || 1; f.ax /= q; f.ay /= q; } }
      else if (f.state === 'rush') { v = 390; wx = f.ax; wy = f.ay; if (f.wait < 0) { f.state = 'walk'; f.wait = run.roll.range(2, 3.4); } }
    } else if (f.kind === 'spore') {
      f.wait -= dt;
      if (d < 250) v *= d < 170 ? -0.5 : 0;
      if (f.wait < 0 && d < 380) { f.wait = 2.7; for (let k = -1; k <= 1; k++) spit(run, f.x, f.y, Math.atan2(dy, dx) + k * 0.24, 155, f.dmg); f.puff = 1; }
      f.puff = Math.max(0, (f.puff || 0) - dt * 2.5);
    } else if (f.kind === 'fly') { const s = Math.sin(f.age * 5) * 0.7; wx = ux - uy * s; wy = uy + ux * s; }
    if (f.kind !== 'fly') { const [gx, gy] = land.slope(f.x, f.y); v *= 1 - Math.max(-0.35, Math.min(0.62, (gx * wx + gy * wy) * 1.5)); if (land.wet(f.x, f.y, SYRUP) > 0.4) v *= 0.4; }
    if (f.slow > 0 && !f.boss) v *= 0.45;
    if (f.held > 0) { f.held -= dt; if (!f.boss) v *= f.big ? 0.5 : 0.16; }
    if (f.frozen > 0) v = 0;
    f.vx = wx * v; f.vy = wy * v;
    f.x += (f.vx + f.kx) * dt; f.y += (f.vy + f.ky) * dt;
    const k = Math.exp(-7 * dt); f.kx *= k; f.ky *= k;
    if (!f.boss) {
      let px = 0, py = 0, seen = 0;
      near(run, f.x, f.y, f.r * 0.25, (g, q, gx, gy) => {
        if (g === f || seen > 6) return;
        seen++;
        const gap = (f.r + g.r) * (glue && f.glaze > 0 && g.glaze > 0 ? 0.62 : 0.92) - q;
        if (gap > 0) { const w = g.big && !f.big ? 1 : f.big && !g.big ? 0.08 : 0.5; px -= gx / q * gap * w; py -= gy / q * gap * w; }
      });
      f.x += px * 0.45; f.y += py * 0.45;
      if (f.kind !== 'fly' && (f.id + run.frame) % 3 === 0) walls(run, f, f.r * 0.8, false);
    }
    if (d < f.r + body && hz < (f.kind === 'fly' ? 74 : 26 + f.r * 0.35) && f.frozen <= 0 && !(f.held > 0) && !(f.ram > run.t)) wound(run, f.dmg, f.boss ? '웨딩케이크' : {mold: '곰팡이', fly: '초파리', bread: '식빵곰팡이', spore: '포자버섯', tomato: '썩은 토마토'}[f.kind], f);
  }
}
export function spit(run, x, y, a, v, dmg, more = {}) {
  if (run.spit.length < 160) run.spit.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 9, life: 3.4, age: 0, dmg, ...more});
}
function stepSpit(run, dt) {
  const h = run.hero, up = h.z - run.land.height(h.x, h.y);
  for (let i = run.spit.length - 1; i >= 0; i--) {
    const s = run.spit[i];
    s.age += dt; s.x += s.vx * dt; s.y += s.vy * dt;
    const hit = up < 44 && Math.hypot(s.x - h.x, s.y - h.y) < s.r + 11;
    if (hit) wound(run, s.dmg, s.from || '포자');
    if (hit || (s.life -= dt) < 0) run.spit.splice(i, 1);
  }
}
// A ring on the ground: be in the air when it passes.
function stepRings(run, dt) {
  const h = run.hero;
  if (run.rings) for (let i = run.rings.length - 1; i >= 0; i--) {
    const r = run.rings[i];
    r.r += r.v * dt;
    if (!r.hit && Math.abs(Math.hypot(h.x - r.x, h.y - r.y) - r.r) < 15) { r.hit = true; if (h.z - run.land.height(h.x, h.y) < 20) wound(run, 20, '케이크가 뛴 자리'); }
    if (r.r > 520) run.rings.splice(i, 1);
  }
}
export function wound(run, dmg, by) {
  const h = run.hero;
  if (h.safe > 0 || run.over) return;
  if (has(run, 'foil') && run.foil <= 0) { run.foil = Math.max(5, 16 - has(run, 'foil') * 2); h.safe = 0.8; run.events.push({t: 'block', x: h.x, y: h.y}); return; }
  h.hp -= dmg;
  h.safe = 0.6;
  run.events.push({t: 'wound', x: h.x, y: h.y, n: dmg});
  if (h.hp <= 0) { h.hp = 0; run.cause = by; finish(run, false); }
}
function finish(run, won) {
  run.over = {won, t: run.t, cause: run.cause};
  run.events.push({t: 'over', won});
}

// ---- things on the ground
function gather(run, dt) {
  const h = run.hero, pull = 62;
  for (let i = run.stars.length - 1; i >= 0; i--) {
    const s = run.stars[i], dx = h.x - s.x, dy = h.y - s.y, d = Math.hypot(dx, dy) || 1;
    if (d < pull || s.v) { s.v = Math.min(900, (s.v || 60) + 1100 * dt); s.x += dx / d * s.v * dt; s.y += dy / d * s.v * dt; }
    if (d < 20 || s.v && d < s.v * dt + 14) {
      run.stars.splice(i, 1);
      run.xp += s.n * run.stat.xp * (1 + run.curse);
      run.events.push({t: 'star', c: s.c});
      if (blend(run, 'sae')) shoot(run, {kind: 'candy', x: h.x, y: h.y, a: run.roll() * 6.283, v: 300, life: 1.2, r: 10, dmg: 13, taste: 'sour', src: 'sae', home: true, c: s.c});
      while (run.xp >= need(run.level)) { run.xp -= need(run.level); run.level++; run.queue.push({kind: 'level'}); run.events.push({t: 'level'}); }
    }
  }
  for (let i = run.coins.length - 1; i >= 0; i--) {
    const s = run.coins[i], dx = h.x - s.x, dy = h.y - s.y, d = Math.hypot(dx, dy) || 1;
    if (d < pull || s.v) { s.v = Math.min(900, (s.v || 60) + 1100 * dt); s.x += dx / d * s.v * dt; s.y += dy / d * s.v * dt; }
    if (d < 20 || s.v && d < s.v * dt + 14) { run.coins.splice(i, 1); run.coin += Math.round(s.n * (1 + run.curse)); run.events.push({t: 'coin'}); }
  }
  for (let i = run.treats.length - 1; i >= 0; i--) {
    const s = run.treats[i];
    if (Math.hypot(h.x - s.x, h.y - s.y) > 34) continue;
    run.treats.splice(i, 1);
    if (s.kind === 'berry') { h.hp = Math.min(run.stat.hp, h.hp + 20); run.events.push({t: 'heal', x: h.x, y: h.y}); }
    else if (s.kind === 'spoon') { for (const o of run.stars) o.v = 300; run.events.push({t: 'spoon'}); }
    else gift(run);
  }
}
function gift(run) {
  const id = anyFood(run);
  eat(run, id);
  run.queue.push({kind: 'box', id});
  run.events.push({t: 'open'});
}
export const STAY = {snack: 0.35, vending: 0.45, blender: 0.45, milk: 0.6, cloche: 1.1, pot: 5};
function visit(run, dt) {
  const h = run.hero;
  run.near = null;
  for (const p of run.land.places) {
    // Nobody shops while the cake is up.
    if (p.used || p.gone || run.boss && p.kind !== 'snack') continue;
    p.rest = Math.max(0, (p.rest || 0) - dt);
    const d = Math.hypot(p.x - h.x, p.y - h.y), inside = d < (p.kind === 'pot' ? 150 : p.r + 46);
    if (d < p.r + 170) { p.known = true; if (!run.near || d < run.near.d) run.near = {p, d}; }
    if (!inside || p.rest > 0) { p.stay = Math.max(0, (p.stay || 0) - dt * 0.6); continue; }
    if (p.kind === 'snack' && !p.first && run.coin < boxPrice(run)) continue;
    if (p.kind === 'blender' && !mashable(run).length) continue;
    p.stay = (p.stay || 0) + dt;
    if (p.stay < STAY[p.kind]) continue;
    p.stay = 0;
    if (p.kind === 'snack') { if (!p.first) { run.coin -= boxPrice(run); run.opened++; } p.used = true; gift(run); run.events.push({t: 'box', x: p.x, y: p.y}); }
    else if (p.kind === 'cloche') { p.used = p.gone = true; run.boss = bakeCake(run, hatch(run, 'cake', p.x, p.y, {boss: true, tier: 4, frozen: 0}), 0); run.events.push({t: 'boss', x: p.x, y: p.y}); }
    else if (p.kind === 'vending') { p.stock ??= [0, 0, 0].map(() => { const id = anyFood(run), g = FOODS[id].grade; return {id, base: [16, 34, 80][g]}; }); run.queue.push({kind: 'vend', place: p, options: p.stock}); for (const o of p.stock) o.price ??= Math.round(o.base * (1 + run.opened * 0.12)); }
    else if (p.kind === 'pot') run.queue.push({kind: 'pot', place: p, options: Object.keys(TASTES).map(id => ({id}))});
    else if (p.kind === 'blender') run.queue.push({kind: 'blender', place: p, options: mashable(run).map(id => ({id}))});
    else if (p.kind === 'milk') run.queue.push({kind: 'milk', place: p});
  }
}
// What the night was worth, in won.
export const bill = run => Math.round(run.tally.kills * 12 + run.t * 9 + run.tally.bursts * 25 + run.level * 60 + (run.over?.won ? 5000 : 0)) * 10;
export const mashable = run => Object.keys(run.foods).filter(k => run.foods[k] >= 2 && FOODS[k].taste && FOODS[k].grade < 2).slice(0, 4);

export function step(run, input, dt = STEP) {
  if (run.over) return;
  if (run.menu) { return; }
  run.t += dt;
  run.frame = (run.frame || 0) + 1;
  const h = run.hero;
  h.safe -= dt;
  run.foil -= dt;
  h.hp = Math.min(run.stat.hp, h.hp + has(run, 'pack') * 0.7 * dt);
  if (run.t > NIGHT && !run.late) { run.late = true; run.events.push({t: 'midnight'}); }
  sort(run);
  moveHero(run, input, dt);
  habit(run, dt);
  attacks(run, dt);
  stepShots(run, dt);
  stepZones(run, dt);
  stepBlasts(run, dt);
  stepFoes(run, dt);
  stepSpit(run, dt);
  stepRings(run, dt);
  gather(run, dt);
  visit(run, dt);
  spawner(run, dt);
  nextMenu(run);
}
