// One night on the hills. Pure rules: no drawing, no clock but the one passed in.
import {dice} from './dice.js';
import {raise, EDGE, SIZE, ZONES, LEAVES, MUD, WATER} from './land.js';
import {ARMS, BURST, MOST, GRADES, NAMES, RELICS, RIPE, SKILLS, VOWS, WAYS, awe, bargain, chill, knell, links, mending, namesake, plenty, veil, ward} from './goods.js';
import {link, owing, stepLinks} from './chain.js';
import {HEROES} from './heroes.js';
import {shed, stepSerpent} from './serpent.js';

export const NIGHT = 420, STEP = 1 / 60;
export const RUN = 172, G = 1050, LEAP = 345, HOP = 0.12, ARM_SLOTS = 4, SKILL_SLOTS = 4;
// What each hero begins with. Grown up, each one holds its ground in its own way.
const SIGNATURE = {
  dokkaebi: {id: 'club', name: '도깨비 방망이', c: '#f3b52a', mate: 'might', line: '휘두를 때마다 금빛 불티가 튀어요', dmg: 5, every: 0.17, n: 1, size: 1, up: {dmg: 1.6, size: 0.13, rate: 0.1, burst: 0.2}, grown: {name: '금 나와라 뚝딱', line: '서 있어도 신명이 차고, 제자리에서 땅을 내리쳐요'}},
  haetae: {id: 'scale', name: '돌비늘', c: '#2aa79b', mate: 'tonic', line: '가까운 적에게 비늘을 날려요. 들이받는 힘도 세져요', dmg: 17, every: 0.95, n: 2, size: 1, up: {dmg: 5.5, n: 0.5, rate: 0.1, burst: 0.2}, grown: {name: '돌이 된 해태', line: '멈춰 서면 둘레의 적이 돌로 굳고 비늘이 사방으로 나가요'}},
  rabbit: {id: 'ricecake', name: '찹쌀떡', c: '#cfd8e2', mate: 'twin', line: '사방으로 튀어요. 공중에서는 더 자주 튀어요', dmg: 7, every: 1.05, n: 6, size: 1, up: {dmg: 2, n: 1, rate: 0.1, burst: 0.2}, grown: {name: '떡비', line: '달에서 떡이 쏟아져 적들 머리 위로 떨어져요'}},
  sangmo: {id: 'streamer', name: '상모 띠', c: '#f0c050', mate: 'yard', line: '닿은 적은 붙들려 때리지 못해요. 원을 닫으면 조여요', dmg: 9, every: 0.3, n: 1, size: 1, up: {dmg: 2.8, size: 0.16, burst: 0.25}, grown: {name: '열두 발 상모', line: '제자리에서도 띠가 스스로 돌아 원을 닫아요'}},
};
const UP_NAME = {dmg: '피해', n: '평균 개수', size: '크기', rate: '빠르기', last: '지속', bounce: '튕김', burst: '큰 한 방'};
export const FOES = {
  crowd: {hp: 9, speed: 64, dmg: 6, r: 15, xp: 1, looks: 3}, wisp: {hp: 6, speed: 118, dmg: 5, r: 11, xp: 1}, brute: {hp: 70, speed: 52, dmg: 13, r: 28, xp: 5, big: true},
  drowned: {hp: 28, speed: 42, dmg: 8, r: 17, xp: 3}, gloom: {hp: 260, speed: 46, dmg: 15, r: 36, xp: 14, big: true}, serpent: {hp: 5800, speed: 34, dmg: 24, r: 100, xp: 0, big: true},
};
const HASH = 60, HW = Math.ceil(SIZE / HASH) + 2;

export function newRun({hero = 'dokkaebi', seed = 1} = {}) {
  const land = raise(seed), s = land.start, sig = SIGNATURE[hero];
  const run = {
    seed, land, roll: dice(seed ^ 0x5bd1e995), t: 0, over: null, menu: null, queue: [], events: [], ids: 1, reach: 620,
    hero: {kind: hero, x: s.x, y: s.y, z: land.height(s.x, s.y), vx: Math.cos(land.down) * 60, vy: Math.sin(land.down) * 60, vz: 0, v: 60, top: RUN * HEROES[hero].speed, air: false, face: land.down, hp: HEROES[hero].hp, safe: 1, chain: 0, keep: 0, sinceLand: 9, sinceTap: 9, airT: 0, jumps: 0, slide: false, vigor: 0, body: 1, trail: [], spent: 0},
    foes: [], shots: [], spit: [], falls: [], zones: [], blasts: [], orbs: [], coins: [], treats: [], path: [], heads: new Int32Array(HW * HW), links: [],
    arms: [{...sig, sig: true, lv: 1, cd: 0.4, rate: 1, last: 1, burst: 1}], skills: [], relics: {}, sown: [], vows: {}, way: null, burst: 0, embers: [],
    chain: {by: {}, all: 0, kinds: []}, due: owing(), fuses: [], fell: {x: s.x, y: s.y}, swell: 0, row: null, eye: {x: 205, y: 420},
    heat: 0, surge: 0, pace: 0, still: 0, stood: 0, force: 1, brisk: 1, wide: 1, lurk: 0, veil: 0, grind: 1, knell: 0, boon: 0, names: 0,
    level: 1, xp: 0, coin: 0, opened: 0, curse: 0, meal: false, fed: 0, hush: 0, dropAt: 0, zone: null, inZone: 0, been: {}, spawn: 0, waves: 0, done: {},
    tally: {kills: 0, lamps: 0, places: 0, top: 0, hops: 0, best: 0, air: 0, dist: 0, bursts: 0, linked: 0, fastest: 0, dmg: {}, first: null},
  };
  tune(run);
  run.hero.hp = run.stat.hp;
  return run;
}

// ---- growth
export function tune(run) {
  const f = k => run.relics[k] || 0, s = {dmg: 1, rate: 1, size: 1, n: 0, xp: 1, luck: 1, hp: HEROES[run.hero.kind].hp + (run.level - 1) * 2, speed: HEROES[run.hero.kind].speed};
  for (const r of run.skills) s[SKILLS[r.id].stat] += r.add;
  for (const k in VOWS) s[k] += (run.vows[k] || 0) * VOWS[k].by;
  s.speed += Math.min(0.5, f('sandals') * 0.05);
  s.xp += f('inkstone') * 0.1;
  s.luck += f('feather') * 0.2;
  s.crit = 0.05 + f('dagger') * 0.08;
  s.critDmg = 2 + f('sword') * 0.35;
  s.oft = 1 + f('pearl') * 0.5;
  if (run.stat && s.hp > run.stat.hp) run.hero.hp += s.hp - run.stat.hp;
  run.stat = s;
  // All the weapons together over a second, and the best of them once: treasures that strike by themselves borrow these.
  run.power = run.swat = 0;
  for (const a of run.arms) { const blow = a.dmg * (a.n + s.n); run.power += blow * a.rate * s.rate / a.every; run.swat = Math.max(run.swat, blow); }
  const {by, all} = links(run.relics);
  run.chain = {by, all, kinds: Object.keys(by).map(way => ({id: WAYS[way].chain, v: by[way]}))};
  if (all >= BURST && !run.burst) { run.burst = run.t || 0.01; run.events.push({t: 'burst', id: namesake(run.relics, true)}); }
}
const has = (run, k) => run.relics[k] || 0;
// A chance past one happens once for sure, and maybe again.
const often = (run, p) => Math.floor(p) + (run.roll() < p % 1 ? 1 : 0);
export const need = level => Math.round(5 + level * 5 + level * level * 1.5);
// Every price in the village follows the next jar's.
export const boxPrice = run => Math.round(14 * 1.21 ** run.opened * bargain(has(run, 'mapae')));
export const askPrice = run => Math.round(boxPrice(run) * 1.5), mealPrice = run => Math.round(boxPrice(run) * 0.5);

function grade(run) {
  const luck = run.stat.luck;
  return run.roll.weighted(GRADES, g => g.weight * (g.mul > 1 ? luck ** (g.mul) : 1));
}
export function offers(run) {
  const {roll} = run, list = [], open = [];
  // A weapon that is ripe always shows its last form: the plan pays off when it is ready, not when luck says so.
  for (const a of run.arms) if (list.length < 2 && ripe(run, a)) list.push({kind: 'grow', id: a.id, name: a.grown.name, c: a.c, line: a.grown.line, grade: GRADES[3], tag: `${a.name} 진화`, rows: []});
  const owns = id => run.skills.some(r => r.id === id), room = SKILL_SLOTS - run.skills.length;
  const skill = id => () => {
    const own = run.skills.find(r => r.id === id), g = grade(run), r = SKILLS[id], add = r.by * g.mul, now = own?.add || 0, show = v => r.unit === '%' ? `+${Math.round(v * 100)}%` : `+${Math.round(v * 10) / 10}`, of = run.arms.find(a => a.mate === id && !a.big);
    return {kind: 'skill', id, name: r.name, line: r.line, grade: g, tag: own ? `${own.lv} → ${own.lv + 1}` : '새 재주', add, mate: own ? null : of?.name, rows: [[r.line, show(now), show(now + add)]]};
  };
  // One card is always the weapon raised furthest, or the skill it ripens with. A place is kept for that skill.
  const main = run.arms.filter(a => !a.big).sort((a, b) => b.lv - a.lv)[0], lacks = main && !owns(main.mate);
  if (main && !list.some(o => o.id === main.id)) list.push(lacks && room && (main.lv >= RIPE || main.lv > 1 && roll() < 0.4) ? skill(main.mate)() : armUp(run, main));
  for (const a of run.arms) if (!list.some(o => o.id === a.id)) open.push({w: a.sig ? 2.2 : 2, make: () => armUp(run, a)});
  if (run.arms.length < ARM_SLOTS) for (const id of Object.keys(ARMS)) if (!run.arms.some(a => a.id === id)) open.push({w: run.level < 6 ? 1.1 : 0.55, make: () => ({kind: 'arm', id, name: ARMS[id].name, c: ARMS[id].c, line: ARMS[id].line, tag: '새 무기', mate: SKILLS[ARMS[id].mate].name, rows: []})});
  for (const id of Object.keys(SKILLS)) if (!list.some(o => o.id === id) && (owns(id) || room > (lacks && id !== main.mate ? 1 : 0))) open.push({w: owns(id) ? 1.1 : 0.7, make: skill(id)});
  while (list.length < 3 && open.length) {
    const pick = roll.weighted(open, o => o.w);
    open.splice(open.indexOf(pick), 1);
    list.push(pick.make());
  }
  return list;
}
export const ripe = (run, a) => !a.big && a.lv >= RIPE && run.skills.some(r => r.id === a.mate);
const ROUND = v => Math.round(v * 10) / 10;
function armUp(run, a) {
  const g = grade(run), keys = Object.keys(a.up), rows = [], add = {};
  while (rows.length < 2 && keys.length) {
    const k = keys.splice(Math.floor(run.roll() * keys.length), 1)[0], by = a.up[k] * g.mul;
    add[k] = by;
    rows.push(k === 'dmg' || k === 'n' || k === 'bounce' ? [UP_NAME[k], ROUND(a[k]), ROUND(a[k] + by)] : [UP_NAME[k], `${Math.round(a[k] * 100)}%`, `${Math.round((a[k] + by) * 100)}%`]);
  }
  return {kind: 'up', id: a.id, name: a.name, c: a.c, line: a.line, grade: g, tag: `${a.lv} → ${a.lv + 1}`, add, mate: a.big || run.skills.some(r => r.id === a.mate) ? null : SKILLS[a.mate].name, rows};
}
export function choose(run, i) {
  const m = run.menu, o = m.options?.[i];
  run.menu = null;
  if (m.kind === 'level' && o) {
    if (o.kind === 'arm') run.arms.push({...ARMS[o.id], id: o.id, lv: 1, cd: 0.2, rate: 1, last: 1, burst: 1, bounce: ARMS[o.id].bounce || 0});
    else if (o.kind === 'grow') grow(run, run.arms.find(v => v.id === o.id));
    else if (o.kind === 'up') { const a = run.arms.find(v => v.id === o.id); a.lv++; for (const k in o.add) a[k] += o.add[k]; }
    else { const r = run.skills.find(v => v.id === o.id); if (r) { r.add += o.add; r.lv++; } else run.skills.push({id: o.id, add: o.add, lv: 1}); }
  } else if (m.kind === 'peddler' && o && run.coin >= o.price) {
    // One bought, three new ones laid out, and everything in the village dearer.
    run.coin -= o.price;
    run.opened++;
    if (more(run)) { take(run, o.id); run.events.push({t: 'twin', id: o.id}); }
    take(run, o.id);
    m.options = m.place.stock = wares(run);
    run.menu = m;
    return;
  } else if (m.kind === 'tavern' && o && !o.off && run.coin >= o.price) {
    run.coin -= o.price;
    if (o.id === 'pack') run.meal = true;
    else { run.hero.hp = run.stat.hp; run.fed = 60; }
    run.events.push({t: 'meal', id: o.id, x: run.hero.x, y: run.hero.y});
  } else if (m.kind === 'shrine' && o) run.vows[o.id] = (run.vows[o.id] || 0) + 1;
  else if (m.kind === 'first' && o) { run.way = RELICS[o.id].way; take(run, o.id); }
  else if (m.kind === 'mortar' && o) {
    if (!--run.relics[o.id]) delete run.relics[o.id];
    if (o.id === 'ginseng') run.sown.pop();
    take(run, o.to);
    run.queue.push({kind: 'box', id: o.to, from: 'mortar'});
  } else if (m.kind === 'well' && i === 0) { run.curse += 0.25; run.events.push({t: 'well'}); }
  if (m.place && (o || m.kind === 'well' && i === 0) && m.kind !== 'peddler' && m.kind !== 'tavern') m.place.used = true;
  if (m.place) m.place.shut = true; // until you have stepped away once
  tune(run);
  nextMenu(run);
}
function grow(run, a) {
  a.big = true;
  a.name = a.grown.name;
  a.line = a.grown.line;
  a.dmg *= 1.35;
  if (a.id === 'jegi') { a.n = a.n * 3; a.bounce += 5; }
  if (a.id === 'brush') { a.n = a.n * 2.4; a.size *= 1.25; }
  if (a.id === 'kite') { a.n = Math.max(8, a.n * 2); a.size *= 1.15; }
  if (a.id === 'ember') { a.n = Math.max(4, a.n * 1.6); a.size *= 1.15; }
  if (a.id === 'drum') { a.size *= 1.2; a.rate *= 1.25; }
  if (a.id === 'syrup') { a.n += 1; a.last *= 1.4; }
  run.tally.grown = (run.tally.grown || 0) + 1;
  run.tally.grownAt ??= run.t;
  run.events.push({t: 'grow', id: a.id, name: a.name});
}
function take(run, id) {
  run.relics[id] = (run.relics[id] || 0) + 1;
  if (id === 'ginseng') run.sown.push(run.t);
  if (id === 'jamyeong') run.knell = Math.min(run.knell || 99, knell(run.relics.jamyeong));
  if (RELICS[id].grade === 2) run.way ??= RELICS[id].way;
  tune(run);
}
const more = run => run.roll() < plenty(has(run, 'horn'));
// Six in ten are common. Luck weighs on everything above that. A quarter gives up its own two ways twice as easily, and the way you chose comes five times as easily anywhere.
const RARE = [60, 28, 10, 2], ALL = Object.keys(RELICS);
function anyRelic(run, fine, own) {
  const {luck} = run.stat, {ways} = ZONES[run.land.zone(run.hero.x, run.hero.y)], g = fine ? run.roll() < 0.1 * luck ? 3 : 2 : run.roll.weighted([0, 1, 2, 3], v => RARE[v] * (v ? luck : 1));
  return run.roll.weighted(ALL.filter(k => RELICS[k].grade === g && (!own || RELICS[k].way === own)), k => (ways.includes(RELICS[k].way) ? 2 : 1) * (RELICS[k].way === run.way ? 5 : 1));
}
// Three on the mat, one of them always of your way.
function wares(run) {
  const ids = [anyRelic(run, false, run.way)];
  while (ids.length < 3) { const id = anyRelic(run); if (!ids.includes(id)) ids.push(id); }
  return ids.map(id => ({id, price: askPrice(run)}));
}
// The free jar settles what kind of night this will be: three ways to chain, one of them what this hero is good at.
function begin(run) {
  const ways = [HEROES[run.hero.kind].way];
  while (ways.length < 3) { const w = run.roll.pick(Object.keys(WAYS)); if (!ways.includes(w)) ways.push(w); }
  return ways.sort(() => run.roll() - 0.5).map(w => ({id: WAYS[w].chain}));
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

// Running well hits harder: every hop in time, and every step faster than a walk.
export const might = run => 1 + run.hero.chain * 0.12 + Math.min(1.4, Math.max(0, run.hero.v / (RUN * run.stat.speed) - 1)) * 0.6;
const FAR = 192, CLOSE = 96;
export function hurt(run, f, base, o = {}) {
  if (f.dead) return;
  const {stat, hero: h} = run, n = has(run, 'claw'), m = has(run, 'ring'), c = has(run, 'cheoyong');
  let dmg = base, crit = 0;
  if (o.gone) dmg = o.gone; // sent off outright
  else if (!o.raw) {
    const d = m || c ? Math.hypot(f.x - h.x, f.y - h.y) : 0;
    dmg *= stat.dmg * run.force * (f.sore > 0 ? 1 + 0.08 * has(run, 'peach') : 1) * (c && d < CLOSE ? 1 + 0.05 * c : 1) * (f.stone > 0 ? 1.25 : 1) * might(run);
    crit = often(run, stat.crit + (n && (f.hp >= f.max || f.elite || f.boss) ? n * 0.1 : 0) + (m && d > FAR ? m * 0.12 : 0));
    dmg *= 1 + (stat.critDmg - 1) * crit;
  }
  f.hp -= dmg;
  if (o.dot) f.flash = Math.max(f.flash, 0.25);
  else if (run.t > (f.lit || 0)) { f.flash = 1; f.lit = run.t + 0.3; } // a blink each time it can be seen as one
  const src = o.src || 'etc';
  run.tally.dmg[src] = (run.tally.dmg[src] || 0) + Math.min(dmg, dmg + f.hp);
  if (!o.quiet && (!o.dot || run.roll() < 0.3)) run.events.push({t: 'hit', x: f.x, y: f.y, n: dmg, crit: crit > 0, dot: o.dot, big: f.big});
  if (o.push && !f.boss) { const k = o.push * (f.big ? 0.25 : 1), d = Math.hypot(o.dx, o.dy) || 1; f.kx += o.dx / d * k; f.ky += o.dy / d * k; }
  if (!o.dot && !o.dry) {
    const lit = often(run, has(run, 'flint') * 0.12 * stat.oft) + (o.fire && run.roll() < 0.35 ? 0.6 : 0);
    if (lit) { f.sear = (f.burn > 0 ? f.sear : 0) + dmg * 0.5 * lit; f.burn = 2; }
    if (has(run, 'ice')) f.frost = 1.5;
    if (has(run, 'peach')) f.sore = 3;
  }
  if (f.hp <= 0) { if (crit) run.names++; fall(run, f); }
}

const DROPS = [['persimmon', 50], ['scoop', 25], ['firework', 15], ['charm', 10]];
function fall(run, f) {
  if (f.boss && f.tier > 1) return shed(run, f, -1);
  f.dead = true;
  run.tally.kills++;
  run.pace += f.big ? 4 : 1;
  const {roll, hero} = run;
  run.events.push({t: 'fall', x: f.x, y: f.y, kind: f.kind, look: f.look, r: f.r, stone: f.stone > 0, burn: f.burn > 0});
  if (f.boss) return finish(run, true);
  const xp = FOES[f.kind].xp * (f.elite ? 5 : 1);
  // Whatever falls in the mist rolls back out to where you can reach it.
  const x = Math.max(EDGE - 20, Math.min(SIZE - EDGE + 20, f.x)), y = Math.max(EDGE - 20, Math.min(SIZE - EDGE + 20, f.y));
  if (run.orbs.length < 420) run.orbs.push({x, y, n: xp, c: (roll() * 5) | 0, born: run.t});
  else run.orbs[(roll() * run.orbs.length) | 0].n += xp;
  if (roll() < (f.big ? 1 : 0.15) * (1 + run.curse) && run.coins.length < 400) run.coins.push({x: x + 8, y: y + 4, n: f.big ? 7 : 1, born: run.t});
  if (f.elite) run.treats.push({x, y, kind: f.grave ? 'fine' : 'box'});
  else if (run.t > run.dropAt && roll() < 0.014) { run.dropAt = run.t + 9; run.treats.push({x, y, kind: roll.weighted(DROPS, d => d[1])[0]}); }
  if (f.kind === 'gloom') run.zones.push({kind: 'rot', x: f.x, y: f.y, r: 62, life: 7, dps: 0, foul: 9});
  for (let i = often(run, has(run, 'soul') * 0.1 * run.stat.oft); i > 0; i--) spirit(run, f);
  link(run, f);
  if (hero.kind === 'rabbit') {
    if (hero.air) { if ((hero.hops || 0) < 3) hero.jumps = 1; run.tally.air++; }
    if (roll() < (hero.air ? 0.36 : 0.18)) blast(run, f.x, f.y, 50 * run.stat.size, 9 * run.arms[0].burst + run.arms[0].dmg * 0.6, 'puff', 0.09, {src: 'ricecake', dry: true});
  }
}

// A paper soul goes after somebody else with all the strength its ghost had. Twelve are up at once; past that they gather into one.
function spirit(run, f) {
  const up = run.shots.filter(s => s.kind === 'soul');
  if (up.length >= 12) up[(run.roll() * 12) | 0].dmg += f.max;
  else shoot(run, {kind: 'soul', x: f.x, y: f.y, a: run.roll() * 6.283, v: 260, life: 3.2, r: 13, dmg: f.max, raw: true, home: true, src: 'soul', shard: true});
}
function shoot(run, s) {
  if (run.shots.length > 340) return;
  run.shots.push({pierce: 0, bounce: 0, seen: [], spin: run.roll() * 6, ...s, vx: Math.cos(s.a) * s.v, vy: Math.sin(s.a) * s.v, age: 0});
}

// ---- hero
function leap(run, power, own = true) {
  const h = run.hero;
  h.air = true;
  h.own = own; // a jump you asked for, or one the hero took alone
  h.vz = LEAP * power;
  h.airT = 0;
  h.sinceTap = 9;
}
function moveHero(run, input, dt) {
  const h = run.hero, {land} = run, slick = h.kind === 'haetae', top = RUN * run.stat.speed * (slick ? 1 + (1 - h.body) * 0.55 : 1);
  const push = Math.min(1, Math.hypot(input.x, input.y)), ax = push ? input.x / Math.hypot(input.x, input.y) : 0, ay = push ? input.y / Math.hypot(input.x, input.y) : 0;
  let v = Math.hypot(h.vx, h.vy);
  const ground0 = land.height(h.x, h.y), ginkgo = !h.air && land.wet(h.x, h.y, LEAVES) > 0.35, mud = !h.air && land.wet(h.x, h.y, MUD) > 0.4, water = !h.air && land.wet(h.x, h.y, WATER) > 0.4;
  h.onLeaves = ginkgo; h.onWater = water;
  h.sinceTap += dt;
  h.keep -= dt;
  if (input.tap) h.sinceTap = 0;
  h.slide = !h.air && (input.hold && v > top * 0.6 || input.slide && v > top * 0.35);
  const [gx, gy] = land.slope(h.x, h.y);
  if (!h.air) {
    h.sinceLand += dt;
    // Once a hero who lets go has slowed down, the feet hold: no hill or leaf carries off somebody who means to stand.
    const held = !push && !h.slide && v < (slick ? 110 : 60), pull = held ? 0 : h.slide || ginkgo ? 980 : slick ? 620 : 240;
    h.vx -= gx * pull * dt; h.vy -= gy * pull * dt;
    v = Math.hypot(h.vx, h.vy);
    const grip = h.slide ? 0.42 : ginkgo ? 0.55 : slick ? 0.5 : 1;
    if (push && !h.slide) {
      const want = Math.max(top * push, v * (v > top ? 1 : 0)), a = (grip < 1 ? 620 : 1700) * dt, dx = ax * want - h.vx, dy = ay * want - h.vy, d = Math.hypot(dx, dy) || 1;
      h.vx += dx / d * Math.min(d, a); h.vy += dy / d * Math.min(d, a);
    } else if (push) turn(h, ax, ay, 2.7 * dt);
    else if (!h.slide) { const k = Math.exp(-(!held && (slick || ginkgo) ? 1.1 : 9) * dt); h.vx *= k; h.vy *= k; }
    v = Math.hypot(h.vx, h.vy);
    const drag = mud ? 3.2 : h.slide || ginkgo ? (v > top ? 0.22 : 0.5) : v > top ? (slick ? 0.32 : 1.5) : 0;
    if (drag && (v > top || mud || h.slide)) { const k = Math.exp(-drag * dt); h.vx *= k; h.vy *= k; }
    if (h.sinceLand > 0.3 && !h.slide && !ginkgo && h.keep <= 0) h.chain = h.steps = 0;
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
  walls(run, h, h.kind === 'haetae' ? 15 * h.body : 15, h.z - ground0 > 30);
  const ground = land.height(h.x, h.y);
  if (h.air) {
    h.airT += dt;
    h.vz -= G * dt;
    h.z += h.vz * dt;
    if (h.z <= ground && h.vz < 0) land_(run, ground, top);
  } else {
    // Over a crest at speed the feet leave the grass.
    const free = h.z + climb * dt - 0.5 * G * dt * dt;
    if (free > ground + 1.4 && v > top * 1.5) { h.air = true; h.own = false; h.vz = Math.max(40, climb); h.airT = 0.1; h.z = free; }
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
  h.steps = (h.steps || 0) + 1;
  if (has(run, 'scroll') && h.steps % 3 === 0) fold(run);
}
// The road folds: three keys gone in one step, and everybody on them struck.
function fold(run) {
  const h = run.hero, v = Math.hypot(h.vx, h.vy) || 1, from = {x: h.x, y: h.y}, up = h.z - run.land.height(h.x, h.y), hit = new Set();
  for (let i = 0; i < 6; i++) {
    near(run, h.x, h.y, 40, f => hit.add(f));
    h.x += h.vx / v * 24; h.y += h.vy / v * 24;
    walls(run, h, 15, true);
  }
  h.z = run.land.height(h.x, h.y) + up;
  h.safe = Math.max(h.safe, 0.25);
  for (const f of hit) hurt(run, f, run.power * 0.15 * has(run, 'scroll'), {src: 'scroll', push: 120, dx: h.vy, dy: -h.vx, dry: true});
  run.events.push({t: 'fold', x: h.x, y: h.y, from});
}
function land_(run, ground, top) {
  const h = run.hero, fallV = -h.vz, [gx, gy] = run.land.slope(h.x, h.y);
  h.z = ground; h.air = false; h.vz = 0; h.sinceLand = 0;
  h.vx -= gx * fallV * 0.55; h.vy -= gy * fallV * 0.55;
  run.events.push({t: 'land', x: h.x, y: h.y, hard: fallV / 400});
  near(run, h.x, h.y, 36, (f, d, dx, dy) => hurt(run, f, 5 + h.chain * 3, {push: 160, dx, dy, src: 'stomp', dry: true}));
  if (Math.hypot(h.x - run.fell.x, h.y - run.fell.y) > 30) run.swell = 0;
  run.fell = {x: h.x, y: h.y};
  if (h.kind === 'rabbit') h.jumps = h.hops = 0;
  if (h.kind === 'dokkaebi' && h.vigor >= 1) {
    const a = run.arms[0], v = Math.max(1, Math.hypot(h.vx, h.vy));
    h.vigor = 0;
    run.tally.bursts++;
    run.tally.first ??= run.t;
    blast(run, h.x, h.y, 150 * a.size * run.stat.size, (32 + a.dmg * 4) * a.burst, 'thump', 0, {src: 'burst', push: 420});
    const k = Math.max(top * 1.7, v) / v;
    h.vx *= k; h.vy *= k;
    leap(run, 1.45, h.own);
    h.safe = Math.max(h.safe, 0.85);
  }
}
// Pushes o out of whatever solid it is in, and says what that was. Bamboo is a wall: too tall to jump, and only its ends let you by.
function walls(run, o, r, over) {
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

// The one thing each hero does.
function habit(run, dt) {
  const h = run.hero, sig = run.arms[0], fast = h.v / (RUN * run.stat.speed);
  const ram = h.kind === 'haetae' ? fast > 1.05 : (h.slide || h.onLeaves) && fast > 1.3;
  if (ram && h.z - run.land.height(h.x, h.y) < 26) near(run, h.x, h.y, 20 * (h.kind === 'haetae' ? 0.5 + h.body : 1), (f, d, dx, dy) => {
    if (f.ram > run.t) return;
    f.ram = run.t + 0.3;
    if (h.kind === 'haetae') {
      run.tally.first ??= run.t;
      h.safe = Math.max(h.safe, 0.32);
      if (!f.boss) f.stone = 1.6;
      hurt(run, f, (20 + sig.dmg * 1.5) * fast * (0.55 + h.body * 0.6) * sig.burst, {push: 240, dx: dx + h.vx, dy: dy + h.vy, src: 'ram', dry: false});
      beat(run, 1, 1.6);
      if (f.dead) { h.body = Math.min(1, h.body + 0.02); h.hp = Math.min(run.stat.hp, h.hp + 1.6); for (let i = 0; i < 4; i++) shoot(run, {kind: 'shard', x: f.x, y: f.y, a: h.face + (i - 1.5) * 0.6, v: 420, life: 0.4, r: 9, dmg: sig.dmg * 0.6, src: 'shard', shard: true, pierce: 1}); }
    } else hurt(run, f, 7 * fast * fast, {push: 260, dx: dx + h.vx, dy: dy + h.vy, src: 'ram', dry: true});
  });
  if (h.kind === 'dokkaebi') {
    const was = h.vigor;
    h.vigor = Math.min(1, h.vigor + dt * (sig.big ? 0.45 : 0) + dt * (h.v / 860 + (h.air ? 0.05 : 0)) + (h.sinceLand === 0 ? 0.05 + h.chain * 0.03 : 0));
    if (was < 1 && h.vigor >= 1) run.events.push({t: 'full'});
    if (sig.big && h.vigor >= 1 && !h.air && h.v < 60) leap(run, 1.05, false);
  } else if (h.kind === 'haetae') {
    h.body = Math.max(0.45, Math.min(1, h.body + (h.onWater ? 0.6 : -0.005) * dt));
    if (h.onWater && !h.wasWet) run.events.push({t: 'freeze', x: h.x, y: h.y});
    h.wasWet = h.onWater;
    const calm = sig.big && h.v < 60;
    near(run, h.x, h.y, (calm ? 120 : 66) * sig.size, f => { f.slow = Math.max(f.slow, 0.3); if (calm && !f.boss && run.roll() < dt * 1.6) { f.stone = Math.max(f.stone, 1.4); h.body = Math.min(1, h.body + 0.004); } });
  } else if (h.kind === 'rabbit') { if (h.air && h.airT > 1) run.tally.first ??= run.t; }
  else if (h.kind === 'sangmo') lasso(run, h, sig, dt);
}
function lasso(run, h, sig, dt) {
  // Grown up, the streamer turns by itself while you stand.
  if (sig.big && h.v < 60) {
    if ((sig.whirl = (sig.whirl ?? 1) - dt * run.stat.rate * run.brisk * 1.3) <= 0) {
      sig.whirl = 1.7;
      const R = 118 * sig.size * run.stat.size * run.wide, loop = Array.from({length: 26}, (_, i) => ({x: h.x + Math.cos(i / 26 * 6.283) * R, y: h.y + Math.sin(i / 26 * 6.283) * R})), inside = [];
      near(run, h.x, h.y, R, f => inside.push(f));
      run.events.push({t: 'lasso', loop, x: h.x, y: h.y, n: inside.length});
      if (inside.length) run.tally.bursts++;
      for (const f of inside) { f.held = Math.max(f.held || 0, 0.8); hurt(run, f, (26 + sig.dmg * 3.2) * sig.burst, {push: 170, dx: f.x - h.x, dy: f.y - h.y, src: 'lasso'}); }
    }
  }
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
        for (const f of inside) hurt(run, f, (52 + sig.dmg * 6.5) * sig.burst * (1 + Math.min(2, inside.length * 0.08)), {push: 300, dx: cx - f.x, dy: cy - f.y, src: 'lasso'});
        h.trail = [{x: h.x, y: h.y}];
        // The tug holds everyone close by for a moment, a gap to leave through.
        if (inside.length) near(run, h.x, h.y, 170, f => { if (!f.big) f.held = Math.max(f.held || 0, 1.3); });
        // Closing it snaps you out of the ring, faster for every one caught.
        if (inside.length) { h.hp = Math.min(run.stat.hp, h.hp + Math.min(8, inside.length * 1.1)); const k = Math.min(2.5 * h.top, h.v * 1.25 + inside.length * 9) / Math.max(60, h.v); if (k > 1) { h.vx *= k; h.vy *= k; } h.safe = Math.max(h.safe, 0.9); }
        break;
      }
    }
  }
  if (sig.tick <= 0) {
    sig.tick = sig.every;
    const seen = new Set();
    for (let i = 0; i < h.trail.length; i += 2) near(run, h.trail[i].x, h.trail[i].y, 14, f => { if (!seen.has(f)) { seen.add(f); f.held = 0.7; hurt(run, f, sig.dmg * 0.6, {src: 'streamer', dry: true}); } });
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
function fire(run, a) {
  const h = run.hero, {roll, stat} = run, size = a.size * stat.size * run.wide, {dmg} = a, base = {x: h.x, y: h.y, dmg, src: a.id};
  const target = closest(run, h.x, h.y, 420), aim = target ? Math.atan2(target.y - h.y, target.x - h.x) : h.face;
  switch (a.id) {
    case 'club': for (let i = 0; i < count(run, a); i++) shoot(run, {...base, kind: 'spark', a: (h.v > 40 ? h.face + Math.PI : roll() * 6.28) + roll.range(-0.42, 0.42), v: roll.range(190, 270), life: 0.5, r: 14 * size, pierce: 2, push: 60}); return true;
    case 'scale': if (!target) return false; { const calm = a.big && h.v < 60, n = count(run, a) * (calm ? 3 : 1); for (let i = 0; i < n; i++) shoot(run, {...base, kind: 'chip', a: calm ? aim + i / n * 6.283 : aim + (i - (n - 1) / 2) * 0.17, v: 470, life: 0.9, r: 11 * size, pierce: 3, chill: 1}); } return true;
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
    default: return true;
  }
}
function someone(run, reach) {
  const h = run.hero;
  for (let i = 0; i < 6 && run.foes.length; i++) { const f = run.foes[(run.roll() * run.foes.length) | 0]; if (!f.dead && Math.hypot(f.x - h.x, f.y - h.y) < reach) return f; }
  return null;
}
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
function attacks(run, dt) {
  const h = run.hero, fast = Math.max(0, h.v / (RUN * run.stat.speed) - 1), quick = run.stat.rate * (1 + Math.min(1.3, fast) * 0.45) * run.brisk;
  run.quick = quick;
  for (const a of run.arms) {
    if (a.id === 'streamer') continue;
    if (a.id === 'ember') { swing(run, a, dt); continue; }
    a.cd -= dt * quick * a.rate * (a.id === 'ricecake' && h.air ? 1.1 : 1);
    if (a.cd > 0) continue;
    if (fire(run, a)) { a.cd += a.every; if (a.cd < 0) a.cd = 0; run.events.push({t: 'fire', id: a.id}); }
    else a.cd = 0.1;
  }
}
// How hot the night is running: ghosts falling a second against thirty. The music and the size of the crowd follow it.
function warm(run, dt) {
  const k = Math.exp(-dt / 3);
  run.pace *= k;
  run.heat = Math.min(1, run.pace / 3 / 32);
  // The better the chain, the harder they pour in: a night that has caught should never run out of ghosts to melt.
  run.surge = run.heat * (0.3 + 0.7 * run.chain.all / MOST);
  run.tally.fastest = Math.max(run.tally.fastest, run.pace / 3);
  if (run.heat >= 0.98 && !run.full) { run.full = true; run.events.push({t: 'joy'}); } else if (run.heat < 0.55) run.full = false;
  if (run.heat > 0.9) run.tally.joyed = (run.tally.joyed || 0) + dt;
}
// What the treasures make of this very moment: standing, running, off the ground, rich, long at it. Different treasures multiply.
export const STILL = 0.3;
function temper(run, dt) {
  const h = run.hero, by = (k, v) => 1 + has(run, k) * v, was = run.stood;
  run.still = h.v < 60 ? run.still + dt : 0;
  const stood = run.still > STILL;
  run.stood = Math.max(0, Math.min(1, was + (stood ? dt / 0.5 : -dt / 0.25)));
  if (was < 1 && run.stood >= 1 && (has(run, 'brazier') || has(run, 'straw') || has(run, 'post') || has(run, 'quern'))) run.events.push({t: 'ground', x: h.x, y: h.y});
  let old = 0;
  for (const at of run.sown) old += Math.min(10, (run.t - at) / 60) * 0.05;
  run.force = by('sandals', 0.05) * (stood ? by('post', 0.012 * Math.min(10, run.still)) : 1) * (h.air && h.own ? by('plank', 0.35) : 1) * by('gourd', 0.12 * Math.min(1, run.coin / boxPrice(run))) * by('ledger', 0.01 * Math.floor(run.names / NAMES)) * (1 + old) * (run.fed > 0 ? 1.3 : 1) * (run.boon > 0 ? 2 : 1);
  run.brisk = stood ? by('brazier', 0.12) : 1;
  run.wide = stood ? by('straw', 0.12) : 1;
  // The millstone goes round once a second while you hold still.
  if (stood && has(run, 'quern') && (run.grind -= dt) <= 0) { run.grind = 1; near(run, h.x, h.y, 96 * run.stat.size * run.wide, f => hurt(run, f, run.power * 0.2 * has(run, 'quern'), {src: 'quern', dry: true})); run.events.push({t: 'grind', x: h.x, y: h.y, r: 96 * run.stat.size * run.wide}); }
  // The goblin's hat: three seconds of holding still, and the crowd loses sight of you.
  if (run.still <= 0) run.lurk = run.veil = 0;
  else if (has(run, 'gamtu') && run.veil <= 0 && (run.lurk += dt) >= 3) { run.lurk = 0; run.veil = veil(has(run, 'gamtu')); run.events.push({t: 'veil', x: h.x, y: h.y}); }
  run.veil -= dt;
  // Bells ring for every eight keys run at better than a walk.
  if (has(run, 'bell') && h.v > RUN * HEROES[h.kind].speed * 1.3 && (h.rung = (h.rung || 0) + h.v * dt) > 384) { h.rung = 0; blast(run, h.x, h.y, 120 * run.stat.size, run.power * 0.12 * has(run, 'bell'), 'bell', 0, {src: 'bell', push: 60, dry: true}); }
  // The drum that sounds by itself sends off everyone in sight.
  run.boon -= dt;
  if (has(run, 'jamyeong') && (run.knell -= dt) <= 0) {
    run.knell = knell(has(run, 'jamyeong')); run.boon = 5;
    run.events.push({t: 'knell', x: h.x, y: h.y});
    for (const f of [...run.foes]) if (Math.abs(f.x - h.x) < run.eye.x && Math.abs(f.y - h.y) < run.eye.y) hurt(run, f, run.swat, {gone: f.elite || f.boss ? 0 : f.hp, src: 'jamyeong', dry: true, quiet: true});
  }
}

function stepShots(run, dt) {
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
function stepZones(run, dt) {
  const h = run.hero;
  for (let i = run.zones.length - 1; i >= 0; i--) {
    const z = run.zones[i];
    if ((z.life -= dt) <= 0) { run.zones.splice(i, 1); continue; }
    if (z.foul && !h.air && Math.hypot(h.x - z.x, h.y - z.y) < z.r) wound(run, z.foul, z.by || '어둑시니의 그늘');
    if (!z.dps || (z.tick -= dt) > 0) continue;
    z.tick = 0.3;
    near(run, z.x, z.y, z.r * 0.8, f => { if (z.slow) f.slow = Math.max(f.slow, 0.5); hurt(run, f, z.dps * 0.42, {src: z.src, dry: run.roll() < 0.6}); });
  }
}
function stepBlasts(run, dt) {
  const due = [];
  for (let i = run.blasts.length - 1; i >= 0; i--) if ((run.blasts[i].delay -= dt) <= 0) due.push(...run.blasts.splice(i, 1));
  for (const b of due) {
    run.events.push({t: 'blast', x: b.x, y: b.y, r: b.r, kind: b.kind});
    near(run, b.x, b.y, b.r, (f, d, dx, dy) => { hurt(run, f, b.dmg, {src: b.src, push: b.push || 90, dx, dy, dry: b.dry}); });
  }
}

// ---- foes
export function hatch(run, kind, x, y, more = {}) {
  const d = FOES[kind], m = run.t / 60, hard = (1 + m * 0.28 + m * m * 0.17 + m ** 3 * 0.045) * (1 + run.curse * 1.1) * (run.t > NIGHT ? 2 ** ((run.t - NIGHT) / 25) : 1), look = more.look || 0;
  const hp = d.hp * hard * [1, 2.3, 5][look] * (more.elite ? 5 : 1);
  const f = {id: run.ids++, kind, look, x, y, vx: 0, vy: 0, kx: 0, ky: 0, hp, max: hp, r: d.r * (more.elite ? 1.5 : 1), dmg: d.dmg * (1 + m * 0.06) * (1 + run.curse) * (run.t > NIGHT ? 2 : 1), speed: d.speed * run.roll.range(0.88, 1.12) * [1, 1.1, 1.2][look], big: d.big || more.elite, flash: 0, slow: 0, burn: 0, sear: 0, frost: 0, sore: 0, stone: 0, ram: 0, wait: run.roll.range(1, 3), state: 'walk', age: run.roll() * 9, tick: 0, ...more};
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
  const t = run.t, late = t > NIGHT, m = t / 60, want = Math.min(700, (15 + t * 0.42 + m * m * 5 + Math.max(0, m - 3) ** 3 * 5) * (1 + run.curse * 0.7) * (1 + run.surge * 0.9) * (late ? 2 : 1)) * (run.boss ? 0.5 : 1);
  run.spawn -= dt;
  if (run.spawn <= 0 && run.foes.length < want) {
    run.spawn = 0.22;
    // The faster they fall, the more sides they come from at once.
    const batch = Math.min(run.heat > 0.6 ? 26 : 14, 2 + Math.ceil((want - run.foes.length) * 0.16));
    for (let side = 1 + Math.round(run.surge * 2); side > 0; side--) {
      const [x, y] = edge(run, true);
      for (let i = 0; i < batch; i++) {
        const r = run.roll(), look = late ? 2 : r < (t - 190) / 420 ? 2 : r < (t - 40) / 420 ? 1 : 0;
        hatch(run, 'crowd', x + run.roll.range(-70, 70), y + run.roll.range(-70, 70), {look});
      }
    }
    if (t > 85 && run.roll() < 0.02 + m * 0.04) hatch(run, 'brute', ...edge(run, true));
    if (t > 80 && run.roll() < 0.05) { const [fx, fy] = edge(run, true); for (let i = 0; i < 4 + m; i++) hatch(run, 'wisp', fx + run.roll.range(-50, 50), fy + run.roll.range(-50, 50)); }
    if (t > 115 && run.roll() < 0.04 + m * 0.04) hatch(run, 'drowned', ...edge(run, true));
    if (t > 165 && run.roll() < 0.045) hatch(run, 'gloom', ...edge(run, true));
  }
  // Something bigger every so often.
  const wave = Math.floor(t / 45);
  if (wave > run.waves && !run.boss) {
    run.waves = wave;
    const [x, y] = edge(run);
    if (wave % 2) for (let i = 0; i < 16 + wave * 6; i++) hatch(run, 'wisp', x + run.roll.range(-90, 90), y + run.roll.range(-90, 90));
    else for (let i = 0, n = 22 + wave * 4; i < n; i++) { const a = i / n * 6.283; hatch(run, 'crowd', clampIn(run.hero.x + Math.cos(a) * run.reach * 0.86), clampIn(run.hero.y + Math.sin(a) * run.reach * 0.86), {look: wave > 5 ? 2 : wave > 2 ? 1 : 0}); }
    if (wave >= 2 && wave % 2 === 0) hatch(run, wave % 4 ? 'brute' : 'gloom', ...edge(run), {elite: true});
    run.events.push({t: 'wave', n: wave});
  }
}
const clampIn = v => Math.max(60, Math.min(SIZE - 60, v));

function stepFoes(run, dt) {
  const {foes, hero: h, land} = run, hz = h.z - land.height(h.x, h.y), cold = chill(has(run, 'ice') * run.stat.oft), body = h.kind === 'haetae' ? 9 + 7 * h.body : 15;
  for (let i = foes.length - 1; i >= 0; i--) {
    const f = foes[i];
    if (f.dead) { foes[i] = foes[foes.length - 1]; foes.pop(); continue; }
    f.age += dt;
    f.flash = Math.max(0, f.flash - dt * 7);
    f.slow -= dt; f.burn -= dt; f.stone -= dt; f.frost -= dt; f.sore -= dt;
    if (f.burn > 0 && (f.tick -= dt) <= 0) { f.tick = 0.4; hurt(run, f, f.sear * 0.4, {dot: true, raw: true, src: 'burn'}); if (f.dead) continue; }
    if (f.boss) { stepSerpent(run, f, dt); }
    const dx = h.x - f.x, dy = h.y - f.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    if (d > run.reach * 1.75 && !f.boss) { const [x, y] = edge(run, true); f.x = x; f.y = y; continue; }
    let v = f.speed, wx = ux, wy = uy;
    if (f.kind === 'brute' && !f.boss) {
      f.wait -= dt;
      if (f.state === 'walk' && f.wait < 0 && d < 300) { f.state = 'aim'; f.wait = 0.7; f.ax = ux; f.ay = uy; run.events.push({t: 'aim', id: f.id}); }
      else if (f.state === 'aim') { v = 0; f.ax += (ux - f.ax) * dt * 2; f.ay += (uy - f.ay) * dt * 2; if (f.wait < 0) { f.state = 'rush'; f.wait = 0.75; const q = Math.hypot(f.ax, f.ay) || 1; f.ax /= q; f.ay /= q; } }
      else if (f.state === 'rush') { v = 390; wx = f.ax; wy = f.ay; if (f.wait < 0) { f.state = 'walk'; f.wait = run.roll.range(2, 3.4); } }
    } else if (f.kind === 'drowned') {
      f.wait -= dt;
      if (d < 250) v *= d < 170 ? -0.5 : 0;
      // It lobs a gout of water at where you are heading. No more than six are ever up at once: the rest hold theirs back.
      if (f.wait < 0 && d < 380 && run.falls.length < 6) { f.wait = 2.7; f.puff = 1; run.falls.push({x: h.x + h.vx * 0.45, y: h.y + h.vy * 0.45, r: 50, left: 1, dmg: f.dmg, from: {x: f.x, y: f.y}}); }
      f.puff = Math.max(0, (f.puff || 0) - dt * 2.5);
    } else if (f.kind === 'wisp') { const s = Math.sin(f.age * 5) * 0.7; wx = ux - uy * s; wy = uy + ux * s; }
    if (f.kind !== 'wisp') { const [gx, gy] = land.slope(f.x, f.y); v *= 1 - Math.max(-0.35, Math.min(0.62, (gx * wx + gy * wy) * 1.5)); if (land.wet(f.x, f.y, MUD) > 0.4) v *= 0.4; }
    if (f.skirt > 0) { f.skirt -= dt; if (f.state !== 'rush') { wx = f.tx * 0.92 + ux * 0.25; wy = f.ty * 0.92 + uy * 0.25; } }
    // They come at a run while they are being mown down, and slow to a shuffle close by.
    if (d > 240 && !f.elite && !f.boss) v *= 1 + run.surge * 1.6;
    if (f.slow > 0 && !f.boss) v *= 0.45;
    if (f.frost > 0) v *= 1 - cold * (f.elite || f.boss ? 0.5 : 1);
    // Nobody but the leaders can find a hero under the hat. They mill about where he was.
    const lost = run.veil > 0 && !f.elite && !f.boss;
    if (lost && d < 84 + f.r) v *= -0.4;
    if (run.hush > (f.boss ? 4 : 0)) v = 0;
    if (f.held > 0) { f.held -= dt; if (!f.boss) v *= f.big ? 0.5 : 0.16; }
    if (f.stone > 0) v = 0;
    f.vx = wx * v; f.vy = wy * v;
    f.x += (f.vx + f.kx) * dt; f.y += (f.vy + f.ky) * dt;
    const k = Math.exp(-7 * dt); f.kx *= k; f.ky *= k;
    if (!f.boss) {
      let px = 0, py = 0, seen = 0;
      near(run, f.x, f.y, f.r * 0.25, (g, q, gx, gy) => {
        if (g === f || seen > 6) return;
        seen++;
        const gap = (f.r + g.r) * 0.92 - q;
        if (gap > 0) { const w = g.big && !f.big ? 1 : f.big && !g.big ? 0.08 : 0.5; px -= gx / q * gap * w; py -= gy / q * gap * w; }
      });
      f.x += px * 0.45; f.y += py * 0.45;
      if (f.kind !== 'wisp' && (f.id + run.frame) % 3 === 0) { const p = walls(run, f, f.r * 0.8, false); if (p && ux * hitX + uy * hitY < -0.2) skirt(f, p, h); }
    }
    if (d < f.r + body && hz < (f.kind === 'wisp' ? 74 : 26 + f.r * 0.35) && f.stone <= 0 && !lost && !(run.hush > 0) && !(f.held > 0) && !(f.ram > run.t)) wound(run, f.dmg * (1 - awe(has(run, 'cheoyong'))), f.boss ? '강철이' : f.kind === 'crowd' ? ['달걀귀신', '몽달귀신', '처녀귀신'][f.look] : {wisp: '귀신불', brute: '두억시니', drowned: '물귀신', gloom: '어둑시니'}[f.kind], f);
  }
}
export function spit(run, x, y, a, v, dmg, more = {}) {
  if (run.spit.length < 160) run.spit.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 9, life: 3.4, age: 0, dmg, ...more});
}
// Haetae turns what is thrown at it away with its scales while it charges, or while it stands as stone. Each one wears it down.
const shielded = run => run.hero.kind === 'haetae' && run.hero.body > 0.5 && (run.hero.v > RUN * run.stat.speed * 1.05 || run.arms[0].big && run.hero.v < 60);
function turnAway(run, a, dmg) {
  const h = run.hero, sig = run.arms[0];
  h.body = Math.max(0.45, h.body - 0.04);
  shoot(run, {kind: 'chip', x: h.x, y: h.y, a, v: 520, life: 0.8, r: 12, dmg: dmg + sig.dmg * 2, src: 'shard', pierce: 3, push: 80});
  run.events.push({t: 'block', x: h.x, y: h.y});
}
// Water that is on its way down. The patch on the ground has been filling all the while.
function stepFalls(run, dt) {
  const h = run.hero;
  for (let i = run.falls.length - 1; i >= 0; i--) {
    const w = run.falls[i];
    if ((w.left -= dt) > 0) continue;
    run.falls.splice(i, 1);
    run.events.push({t: 'splash', x: w.x, y: w.y, r: w.r});
    if (h.z - run.land.height(h.x, h.y) > 44 || Math.hypot(w.x - h.x, w.y - h.y) > w.r) continue;
    if (shielded(run)) turnAway(run, Math.atan2(w.from.y - h.y, w.from.x - h.x), w.dmg); else wound(run, w.dmg, '물귀신의 물벼락');
  }
}
function stepSpit(run, dt) {
  const h = run.hero, up = h.z - run.land.height(h.x, h.y);
  for (let i = run.spit.length - 1; i >= 0; i--) {
    const s = run.spit[i];
    s.age += dt; s.x += s.vx * dt; s.y += s.vy * dt;
    const hit = up < 44 && Math.hypot(s.x - h.x, s.y - h.y) < s.r + 11;
    if (hit && shielded(run)) turnAway(run, Math.atan2(-s.vy, -s.vx), s.dmg);
    else if (hit) wound(run, s.dmg, s.from || '강철이의 불길');
    if (hit || (s.life -= dt) < 0) run.spit.splice(i, 1);
  }
}
// A ring on the ground: be in the air when it passes.
function stepRings(run, dt) {
  const h = run.hero;
  if (run.rings) for (let i = run.rings.length - 1; i >= 0; i--) {
    const r = run.rings[i];
    r.r += r.v * dt;
    if (!r.hit && Math.abs(Math.hypot(h.x - r.x, h.y - r.y) - r.r) < 15) { r.hit = true; if (h.z - run.land.height(h.x, h.y) < 20) wound(run, 20, '강철이의 꼬리질'); }
    if (r.r > 520) run.rings.splice(i, 1);
  }
}
export function wound(run, dmg, by) {
  const h = run.hero;
  if (h.safe > 0 || run.over) return;
  if (run.roll() < ward(has(run, 'lid'))) { h.safe = 0.6; run.events.push({t: 'block', id: 'lid', x: h.x, y: h.y}); near(run, h.x, h.y, 72, (f, d, dx, dy) => hurt(run, f, run.swat, {src: 'lid', push: 260, dx, dy, dry: true})); return; }
  h.hp -= dmg;
  h.safe = 0.6;
  // The bowl you carried goes down by itself when you need it, even out of a blow that would have ended the night.
  if (run.meal && h.hp < run.stat.hp * 0.3) { run.meal = false; h.hp = run.stat.hp; h.safe = 1.2; run.events.push({t: 'meal', id: 'gulp', x: h.x, y: h.y}); return; }
  run.events.push({t: 'wound', x: h.x, y: h.y, n: dmg});
  if (h.hp <= 0) { h.hp = 0; run.cause = by; finish(run, false); }
}
function finish(run, won) {
  run.over = {won, t: run.t, cause: run.cause};
  run.events.push({t: 'over', won});
}

// ---- things on the ground
function gather(run, dt) {
  const h = run.hero, pull = 90 + run.heat * 200, lamp = run.swat * 0.06 * has(run, 'lamp');
  for (let i = run.orbs.length - 1; i >= 0; i--) {
    const s = run.orbs[i], dx = h.x - s.x, dy = h.y - s.y, d = Math.hypot(dx, dy) || 1;
    if (d < pull || s.v) { s.v = Math.min(900, (s.v || 60) + 1100 * dt); s.x += dx / d * s.v * dt; s.y += dy / d * s.v * dt; }
    if (lamp && s.v && !(s.hit > run.t)) { let one = null; near(run, s.x, s.y, 8, f => { one ??= f; }); if (one) { s.hit = run.t + 0.12; hurt(run, one, lamp, {src: 'lamp', dry: true}); } }
    if (d < 20 || s.v && d < s.v * dt + 14) {
      run.orbs.splice(i, 1);
      run.xp += s.n * run.stat.xp * (1 + run.curse);
      run.events.push({t: 'orb', c: s.c});
      while (run.xp >= need(run.level)) { run.xp -= need(run.level); run.level++; tune(run); h.hp = Math.min(run.stat.hp, h.hp + run.stat.hp * 0.12); run.queue.push({kind: 'level'}); run.events.push({t: 'level'}); }
    }
  }
  for (let i = run.coins.length - 1; i >= 0; i--) {
    const s = run.coins[i];
    if (s.wait > 0) { s.wait -= dt; s.x += s.vx * dt; s.y += s.vy * dt; if (s.wait <= 0) s.v = 160; continue; }
    const dx = h.x - s.x, dy = h.y - s.y, d = Math.hypot(dx, dy) || 1;
    if (d < pull || s.v) { s.v = Math.min(900, (s.v || 60) + 1100 * dt); s.x += dx / d * s.v * dt; s.y += dy / d * s.v * dt; }
    if (d < 20 || s.v && d < s.v * dt + 14) { run.coins.splice(i, 1); run.coin += Math.round(s.n * (1 + run.curse)); run.events.push({t: 'coin'}); }
  }
  for (let i = run.treats.length - 1; i >= 0; i--) {
    const s = run.treats[i];
    if (Math.hypot(h.x - s.x, h.y - s.y) > 34) continue;
    run.treats.splice(i, 1);
    if (s.kind === 'persimmon') { h.hp = Math.min(run.stat.hp, h.hp + 20); run.events.push({t: 'heal', x: h.x, y: h.y}); }
    else if (s.kind === 'scoop') { for (const o of run.orbs) o.v = 300; run.events.push({t: 'scoop'}); }
    else if (s.kind === 'firework') { run.events.push({t: 'firework', x: h.x, y: h.y}); near(run, h.x, h.y, 470, f => hurt(run, f, 0, {gone: f.boss || f.elite ? f.max * 0.05 : f.hp, src: 'firework', dry: true})); }
    else if (s.kind === 'charm') { run.hush = 5; run.events.push({t: 'hush', x: h.x, y: h.y}); }
    else gift(run, s.kind === 'fine' ? 'grave' : 'big', s.kind === 'fine');
  }
  for (const p of run.land.crocks) if (!p.used && Math.abs(p.x - h.x) < 40 && Math.abs(p.y - h.y) < 34) {
    p.used = true;
    run.events.push({t: 'crock', x: p.x, y: p.y});
    if (run.roll() < 0.08) run.treats.push({x: p.x, y: p.y, kind: 'persimmon'});
    else for (let i = 0; i < 3; i++) run.orbs.push({x: p.x + run.roll.range(-26, 26), y: p.y + run.roll.range(-20, 20), n: Math.max(1, Math.round(need(run.level) * 0.04)), c: (run.roll() * 5) | 0, born: run.t});
  }
}
function gift(run, from, fine) {
  const id = anyRelic(run, fine), twin = more(run);
  take(run, id);
  if (twin) take(run, id);
  run.queue.push({kind: 'box', id, from, twin});
  run.events.push({t: 'open'});
}
export const STAY = {jar: 0.45, peddler: 0.5, tavern: 0.5, mortar: 0.5, grave: 0.8, well: 0.6, dolmen: 2, shrine: 5};
// The dolmen will not open before OPENS. A sotdae's prize hangs just above what a walking jump can touch from anywhere: it takes a run at the hill, or a hero with wings of its own.
export const OPENS = 240;
function visit(run, dt) {
  const h = run.hero, price = boxPrice(run), zone = run.land.zone(h.x, h.y);
  // Say where you are once you are properly there.
  if (zone !== run.zone) { run.zone = zone; run.inZone = 0; }
  if ((run.inZone += dt) > 0.8 && !run.been[zone] && Math.hypot(h.x - run.land.start.x, h.y - run.land.start.y) > 480) { run.been[zone] = true; run.events.push({t: 'zone', id: zone}); }
  run.near = null;
  for (const p of run.land.places) {
    const dx = p.x - h.x, dy = p.y - h.y;
    if (dx > 420 || dx < -420 || dy > 420 || dy < -420) { if (p.stay) p.stay = 0; p.shut = false; continue; }
    const d = Math.hypot(dx, dy), inside = d < (p.kind === 'shrine' ? 150 : p.r + 46);
    if (!p.lit && d < p.r + 96) light(run, p, price);
    if (!inside) p.shut = false;
    // Nobody trades while the serpent is up.
    if (p.used || p.gone || run.boss && p.kind !== 'jar') continue;
    if (d < p.r + 170 && (!run.near || d < run.near.d)) run.near = {p, d};
    if (p.kind === 'sotdae') { if (d < 54 && h.air && h.z - p.z > p.perch) { p.used = true; run.tally.places++; gift(run, 'sotdae'); run.events.push({t: 'box', x: p.x, y: p.y, z: p.perch}); } continue; }
    if (!inside || p.shut) { p.stay = Math.max(0, (p.stay || 0) - dt * 0.6); continue; }
    if (p.kind === 'jar' && !p.first && run.coin < price || p.kind === 'mortar' && !poundable(run).length || p.kind === 'dolmen' && run.t < OPENS) continue;
    p.stay = (p.stay || 0) + dt;
    if (p.stay < STAY[p.kind]) continue;
    p.stay = 0;
    if (p.kind === 'jar') { if (!p.first) { run.coin -= price; run.opened++; } p.used = true; run.tally.places++; run.events.push({t: 'box', x: p.x, y: p.y}); if (p.first) run.queue.push({kind: 'first', options: begin(run)}); else gift(run, 'jar'); }
    else if (p.kind === 'dolmen') { p.used = p.gone = true; run.tally.bossAt = run.t; run.boss = shed(run, hatch(run, 'serpent', p.x, p.y, {boss: true, tier: 4, stone: 0}), 0); run.events.push({t: 'boss', x: p.x, y: p.y}); }
    else if (p.kind === 'grave') {
      // Whoever lies here gets up angry, with thirty more behind.
      p.used = true; run.tally.places++;
      hatch(run, run.t < 170 || run.roll() < 0.5 ? 'brute' : 'gloom', p.x, p.y + 10, {elite: true, grave: true});
      for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283, r = run.roll.range(170, 250); hatch(run, 'crowd', clampIn(p.x + Math.cos(a) * r), clampIn(p.y + Math.sin(a) * r), {look: run.t > 260 ? 2 : run.t > 110 ? 1 : 0}); }
      run.events.push({t: 'grave', x: p.x, y: p.y});
    }
    else if (p.kind === 'peddler') { p.stock = p.stock ? p.stock.map(o => ({...o, price: askPrice(run)})) : wares(run); run.queue.push({kind: 'peddler', place: p, options: p.stock}); }
    else if (p.kind === 'tavern') run.queue.push({kind: 'tavern', place: p, options: [{id: 'eat', price: mealPrice(run)}, {id: 'pack', price: mealPrice(run), off: run.meal}]});
    else if (p.kind === 'shrine') run.queue.push({kind: 'shrine', place: p, options: Object.keys(VOWS).map(id => ({id}))});
    else if (p.kind === 'mortar') run.queue.push({kind: 'mortar', place: p, options: poundable(run).map(id => ({id, to: ground(run, id)}))});
    else if (p.kind === 'well') run.queue.push({kind: 'well', place: p});
  }
}
// The first time anyone comes by, the lamp beside a place takes light and coins spill out: more for those who come running.
function light(run, p, price) {
  const fast = run.hero.v > RUN * run.stat.speed * 1.4, sum = Math.max(3, Math.round(price * (fast ? 0.3 : 0.2))), n = Math.min(7, sum), {x, y} = p.lamp;
  p.lit = run.t || 0.01;
  run.tally.lamps++;
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + run.roll.range(-0.3, 0.3), v = run.roll.range(110, 230); run.coins.push({x, y, n: Math.floor(sum / n) + (i < sum % n ? 1 : 0), born: run.t, wait: run.roll.range(0.22, 0.4), vx: Math.cos(a) * v, vy: Math.sin(a) * v}); }
  run.events.push({t: 'lamp', x, y, n: sum, fast});
}
// What the night was worth, in nyang.
export const bill = run => Math.round(run.tally.kills * 12 + run.t * 9 + run.tally.bursts * 25 + run.level * 60 + (run.over?.won ? 5000 : 0)) * 10;
// The mortar pounds one treasure into another as rare, of your way when there is one. What is not of your way comes first.
export const poundable = run => ALL.filter(k => run.relics[k] && RELICS[k].grade < 3).sort((a, b) => (RELICS[a].way === run.way) - (RELICS[b].way === run.way) || run.relics[b] - run.relics[a]).slice(0, 4);
function ground(run, id) {
  const others = ALL.filter(k => k !== id && RELICS[k].grade === RELICS[id].grade), own = others.filter(k => RELICS[k].way === run.way);
  return run.roll.pick(own.length ? own : others);
}
// What a night is called: the treasure's word and the hero's kind.
export const called = run => { const id = namesake(run.relics, run.burst); return id ? `${RELICS[id].word} ${HEROES[run.hero.kind].kin}` : ''; };

export function step(run, input, dt = STEP) {
  if (run.over) return;
  if (run.menu) { return; }
  run.t += dt;
  run.frame = (run.frame || 0) + 1;
  const h = run.hero;
  h.safe -= dt;
  run.fed -= dt;
  run.hush -= dt;
  h.hp = Math.min(run.stat.hp, h.hp + mending(has(run, 'yakgwa')) * run.stat.hp * dt);
  if (run.t > NIGHT && !run.late) { run.late = true; run.events.push({t: 'midnight'}); }
  sort(run);
  moveHero(run, input, dt);
  warm(run, dt);
  temper(run, dt);
  habit(run, dt);
  attacks(run, dt);
  stepShots(run, dt);
  stepZones(run, dt);
  stepBlasts(run, dt);
  stepLinks(run, dt);
  stepFoes(run, dt);
  stepSpit(run, dt);
  stepFalls(run, dt);
  stepRings(run, dt);
  gather(run, dt);
  visit(run, dt);
  spawner(run, dt);
  nextMenu(run);
}
