// One run through three villages. Pure rules: no drawing, no clock but the one passed in.
// This file holds the run itself, what a blow does, and the order things happen in. Everything else lives with its own kind:
//   hero.js the six you can play    arms.js their weapons      foes.js the crowd      chiefs.js the leaders    lords.js the lords
//   signs.js what is about to hurt  cards.js what a level gives  village.js the places  masks.js the masks       road.js from village to village
import {dice} from './dice.js';
import {EDGE, SIZE} from './land.js';
import {MOST, NAMES, RELICS, SKILLS, VOWS, WAYS, brace, knell, links, mending, namesake, rest, veil, ward} from './goods.js';
import {OWN, link, owing, stepLinks} from './chain.js';
import {HEROES} from './heroes.js';
import {NIGHT, TOWNS} from './towns.js';
import {SIGNATURE, attacks, spirit, stepBlasts, stepShots, stepZones, volley} from './arms.js';
import {RUN, habit, moveHero} from './hero.js';
import {FOES, clampIn, late, spawner, stepFoes} from './foes.js';
import {bounty} from './chiefs.js';
import {stepLord, struck, summon} from './lords.js';
import {stepSigns} from './signs.js';
import {accept, advise, offers, sated, tie} from './cards.js';
import {mood, offerTals, firm, poise, shape, wear, wears} from './masks.js';
import {RAIN, arrive, cross, leave, prizes, setOut} from './road.js';
import {boxPrice, gather, more, take, visit, wares} from './village.js';

export {BOUGHT, FOES, NAMED, hatch, late, limit} from './foes.js';
export {RUN} from './hero.js';
export {banish, need, offers, redraw, ripe, waiting} from './cards.js';
export {STAY, affords, askPrice, boxPrice, mealPrice, poundable} from './village.js';
export {starsNow} from './road.js';
export {NIGHT, OPENS} from './towns.js';
export const STEP = 1 / 60;
const HASH = 60, HW = Math.ceil(SIZE / HASH) + 2;

// `open` is what the ledger has unlocked so far, and nothing means everything. `fresh` is what it unlocked last time, which has to turn up tonight.
// `pass` is how many times over the mountains; every one makes the leaders a little worse.
export function newRun({hero = 'dokkaebi', seed = 1, open = null, fresh = [], pass = 0, secrets, town = 0} = {}) {
  const run = {
    seed, open, fresh, pass, secrets: secrets || ['toad', 'captive'], roll: dice(seed ^ 0x5bd1e995), clock: 0, town: 0, over: null, won: null, stay: false, menu: null, queue: [], events: [], ids: 1, reach: 620, frame: 0,
    hero: {kind: hero, top: RUN * HEROES[hero].speed, hp: HEROES[hero].hp, vigor: 0, body: 1, spent: 0},
    path: [], heads: new Int32Array(HW * HW), arms: [{...SIGNATURE[hero], sig: true, lv: 1, cd: 0.4, rate: 1, last: 1, burst: 1}], skills: [], relics: {}, sown: [], vows: {}, tals: [], extra: {}, banned: [], armCap: 9, way: null, burst: 0, embers: [],
    chain: {by: {}, sum: 0, all: 0, fold: 0, kinds: []}, fold: 0, due: owing(), eye: {x: 205, y: 420, dx: 0, dy: 0}, stars: 0,
    heat: 0, surge: 0, pace: 0, still: 0, stood: 0, root: 0, cord: 0, force: 1, brisk: 1, wide: 1, lurk: 0, veil: 0, grind: 1, knell: 0, boon: 0, spree: 0, sure: 0, encore: 0, names: 0, close: 0, waited: 0, dealing: false,
    level: 1, xp: 0, coin: 0, curse: 0, cursed: 0, meal: false, fed: 0, after: 0, met: [], done: {},
    tally: {kills: 0, lamps: 0, places: 0, top: 0, hops: 0, best: 0, air: 0, dist: 0, bursts: 0, linked: 0, fastest: 0, dmg: {}, first: null, chiefs: 0, lords: 0, relics: 0, jumps: 0, peddlers: 0, grown: 0, shrines: 0, graves: 0, clean: 0, mortar: 0, sotdae: 0, dodged: 0, stars: 0, cakes: 0, fed: 0, stood: 0, longest: 0, jars: 0, wells: 0, brides: 0, wounds: 0, crits: 0, burst: 0},
  };
  arrive(run, town);
  tune(run);
  run.hero.hp = run.stat.hp;
  return run;
}

// ---- growth
export function tune(run) {
  const f = k => run.relics[k] || 0, s = {dmg: 1, rate: 1, size: 1, n: 0, xp: 1, luck: 1, hp: HEROES[run.hero.kind].hp + (run.level - 1) * 2, speed: HEROES[run.hero.kind].speed};
  for (const r of run.skills) s[SKILLS[r.id].stat] += r.add;
  for (const k in VOWS) s[k] += (run.vows[k] || 0) * VOWS[k].by;
  for (const k in run.extra) s[k] += run.extra[k];
  s.speed += Math.min(0.5, f('sandals') * 0.05);
  s.xp += f('inkstone') * 0.1;
  s.luck += f('feather') * 0.2;
  s.crit = 0.05 + f('dagger') * 0.08;
  s.critDmg = 2 + f('sword') * 0.35;
  s.oft = 1 + f('pearl') * 0.5;
  // What a level alone does for each of them.
  if (run.hero.kind === 'sangmo') s.crit += run.level * 0.01;
  s.tough = run.hero.kind === 'haetae' ? Math.max(0.6, 1 - run.level * 0.01) : 1;
  shape(run, s);
  if (run.stat && s.hp > run.stat.hp) run.hero.hp += s.hp - run.stat.hp;
  run.stat = s;
  // All the weapons together over a second, and the best of them once: treasures that strike by themselves borrow these.
  run.power = run.swat = 0;
  for (const a of run.arms) { const blow = a.dmg * (a.n + s.n); run.power += blow * a.rate * s.rate / a.every; run.swat = Math.max(run.swat, blow); }
  s.fist = 5 + run.swat * 0.5; // a heel coming down
  const {by, sum, all, fold} = links(run.relics);
  run.chain = {by, sum, all, fold, kinds: Object.keys(by).map(way => ({id: WAYS[way].chain, v: by[way]}))};
  if (all) run.chain.kinds.push({id: run.hero.kind, v: sum * OWN[run.arms[0].big ? 1 : 0]});
  if (fold > run.fold) {
    if (!run.burst) { run.burst = run.clock || 0.01; run.tally.burst = 1; }
    run.fold = fold;
    run.events.push({t: 'burst', id: namesake(run.relics, true), fold});
  }
}
const has = (run, k) => run.relics[k] || 0;
// A chance past one happens once for sure, and maybe again.
export const often = (run, p) => Math.floor(p) + (run.roll() < p % 1 ? 1 : 0);

// What you answer when the game stops to ask. Nothing at all is an answer too.
export function choose(run, i) {
  const m = run.menu, o = m?.options?.[i];
  if (!m) return;
  run.menu = null;
  if (m.kind === 'level') { if (o) accept(run, o); else if (run.picks.pass > 0) run.picks.pass--; else { run.menu = m; return; } }
  else if (m.kind === 'peddler' && o && run.coin >= o.price) {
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
  } else if (m.kind === 'shrine' && o) { run.vows[o.id] = (run.vows[o.id] || 0) + 1; run.tally.shrines++; if (m.place.hurt === run.tally.wounds) run.tally.clean++; }
  else if (m.kind === 'mask' && o) wear(run, o.id);
  else if (m.kind === 'road') {
    // Turned round in the gate: it opens again once you have stepped away from it.
    if (i === -1 && m.back) { run.way2.shut = true; nextMenu(run); return; }
    if (o || !(m.left > 0)) leave(run, m);
    if (o) { take(run, o.id); run.events.push({t: 'open'}); if (--m.left > 0) { m.options = prizes(run); run.menu = m; return; } m.options = null; run.menu = m; return; }
    if (m.left > 0) { run.menu = m; return; }
    cross(run);
  } else if (m.kind === 'win') { if (i === 1) { run.stay = true; run.events.push({t: 'stay'}); } else { finish(run); return; } }
  else if (m.kind === 'mortar' && o) {
    const {sum, all, fold} = run.chain; // what the paper compares with: the treasure that went in still counted then
    if (!--run.relics[o.id]) delete run.relics[o.id];
    if (o.id === 'ginseng') run.sown.pop();
    take(run, o.to);
    run.tally.mortar++;
    run.queue.push({kind: 'box', id: o.to, from: 'mortar', was: {sum, all, fold}});
  } else if (m.kind === 'well' && i === 0) { run.curse++; run.events.push({t: 'well'}); }
  if (m.place && (o || m.kind === 'well' && i === 0) && m.kind !== 'peddler' && m.kind !== 'tavern') m.place.used = true;
  if (m.place) m.place.shut = true; // until you have stepped away once
  tune(run);
  nextMenu(run);
}
// Cards wait until you stop of your own accord. Nobody has to wait longer than twenty seconds, and the first few come at once.
function nextMenu(run) {
  if (run.menu || !run.queue.length || run.over) return;
  // Cards that could only be more of the same are never dealt.
  if (run.queue.some(m => m.kind === 'level') && sated(run)) { const n = run.queue.length; run.queue = run.queue.filter(m => m.kind !== 'level'); for (let i = run.queue.length; i < n; i++) tie(run); tune(run); run.dealing = false; run.waited = 0; if (!run.queue.length) return; }
  let i = run.queue.findIndex(m => m.kind !== 'level');
  if (i < 0) {
    if (!run.dealing && !(run.still > STILL || (!run.hero.air || run.hero.sinceLand < 0.05) && run.waited > Math.min(20, run.level * 3))) return;
    run.dealing = true;
    i = 0;
  }
  run.menu = run.queue.splice(i, 1)[0];
  // Cards that were already on the table when a run was put away are still the same cards.
  if (run.menu.kind === 'level') run.menu.options ??= offers(run);
  else if (run.menu.kind === 'mask') { run.menu.options ??= offerTals(run); if (!run.menu.options.length) run.menu = null; }
  else if (run.menu.kind === 'road' && run.menu.to === undefined) setOut(run, run.menu);
  if (!run.queue.some(m => m.kind === 'level')) { run.dealing = false; run.waited = 0; }
}
// Somebody tapped the waiting cards.
export function deal(run) { if (run.queue.some(m => m.kind === 'level')) { run.dealing = true; nextMenu(run); } }
// A pile of cards taken at one go. It stops at a last form, which is a moment of its own. Says how many it took.
export function sweep(run) {
  let n = 0;
  while (run.menu?.kind === 'level' && run.menu.options[0].kind !== 'grow') { choose(run, advise(run, run.menu.options)); n++; }
  return n;
}

// ---- who is where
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
// What of the hill is on the screen: `eye` is half its width and height on the ground, and how far its middle is from the hero. A hill hides nothing but lifts what stands on it.
const TILT = Math.tan(40 * Math.PI / 180);
export function seen(run, o) {
  const {hero: h, eye, land} = run, r = o.r || 0;
  return Math.abs(o.x - h.x - eye.dx) < eye.x - r && Math.abs(o.y - h.y - eye.dy - (land.height(o.x, o.y) - land.height(h.x, h.y)) * TILT) < eye.y - r;
}
// The crowd falls where you can watch it fall: until it is on the screen it is `hid`, and nothing you have finds it, ties it or touches it. Grown, your reach is wider than a phone held upright, and what died on its way in left you standing in an empty field. Leaders and lords can be fought from anywhere.
export const hidden = (run, f) => !f.elite && !f.lord && !seen(run, f);
// Whoever is within r of a spot. The crowd still off the screen is left out unless `all` is asked for: see `hidden`.
export function near(run, x, y, r, each, all = false) {
  const pad = r + 40, x1 = cell(x + pad), y1 = cell(y + pad);
  for (let cy = cell(y - pad); cy <= y1; cy++) for (let cx = cell(x - pad); cx <= x1; cx++) for (let i = run.heads[cx + cy * HW]; i >= 0; i = run.links[i]) {
    const f = run.foes[i];
    if (!f || f.dead || f.off || f.hid && !all || f.ally > 0) continue;
    const dx = f.x - x, dy = f.y - y, q = r + f.r;
    if (dx * dx + dy * dy < q * q) each(f, Math.hypot(dx, dy) || 1, dx, dy);
  }
}
export function closest(run, x, y, reach, skip) {
  let best = null, at = reach * reach;
  for (const f of run.foes) {
    if (f.dead || f.off || f.hid || f.ally > 0 || f.body || skip?.includes(f.id)) continue;
    let d = (f.x - x) ** 2 + (f.y - y) ** 2;
    if (d >= reach * reach) continue;
    // Of many heads the one already hurt is finished first, or none would ever come off.
    if (f.lord?.each) d *= 0.2 + 0.8 * f.hp / f.lord.each;
    if (d < at) { at = d; best = f; }
  }
  return best;
}
export function blast(run, x, y, r, dmg, kind, delay = 0, more = {}) {
  if (run.blasts.length < 160) run.blasts.push({x, y, r, dmg, kind, delay, ...more});
}
// Running well hits harder: every hop in time, and every step faster than a walk.
export const might = run => 1 + run.hero.chain * 0.12 + Math.min(1.4, Math.max(0, run.hero.v / (RUN * run.stat.speed) - 1)) * 0.6;
// A habit done well keeps the beat too, for the ones who would rather not jump.
export function beat(run, n, keep) {
  const h = run.hero;
  h.chain = Math.min(5, h.chain + n);
  h.keep = Math.max(h.keep, keep);
  run.tally.best = Math.max(run.tally.best, h.chain);
}

// ---- a blow, and what comes of it
const FAR = 192, CLOSE = 96;
// A leader or a lord takes the first of what you pour into it in full, and less and less of whatever comes on top within the same second.
// Grown well, you still end it sooner; nobody ends it in one breath. `full` is how many seconds it would last against exactly what it takes in full.
export function dull(run, b, dmg, full) {
  const even = b.max / full;
  b.flow = (b.flow || 0) * Math.exp((b.at0 ?? run.clock) - run.clock) + dmg;
  b.at0 = run.clock;
  return b.flow > even ? dmg * (b.flow / even) ** -0.6 : dmg;
}
export function hurt(run, f, base, o = {}) {
  if (f.dead || f.off || f.ally > 0) return;
  if (f.hid && !o.far) return;
  const {stat, hero: h} = run, n = has(run, 'claw'), m = has(run, 'ring'), c = has(run, 'cheoyong');
  let dmg = base, crit = 0;
  if (o.gone) dmg = o.gone; // sent off outright
  else if (!o.raw) {
    const d = m || c ? Math.hypot(f.x - h.x, f.y - h.y) : 0;
    dmg *= stat.dmg * run.force * (f.sore > 0 ? 1 + 0.08 * has(run, 'peach') : 1) * (c && d < CLOSE ? 1 + 0.05 * c : 1) * (f.stone > 0 ? 1.25 : 1) * might(run) * f.soft;
    crit = often(run, stat.crit + (n && (f.hp >= f.max || f.elite || f.boss) ? n * 0.1 : 0) + (m && d > FAR ? m * 0.12 : 0));
    if (run.sure > 0 && !crit) crit = 1;
    dmg *= 1 + (stat.critDmg - 1) * crit;
  }
  const src = o.src || 'etc', by = src === 'burn' && f.fuel || src; // a flame belongs to whatever lit it
  if (f.lord) dmg = struck(run, f, dmg, src, !!o.gone); else { if (f.chief && !o.gone) dmg = dull(run, f, dmg, 22); f.hp -= dmg; }
  if (o.dot) f.flash = Math.max(f.flash, 0.25);
  else if (run.t > (f.lit || 0)) { f.flash = 1; f.lit = run.t + 0.3; } // a blink each time it can be seen as one
  run.tally.dmg[by] = (run.tally.dmg[by] || 0) + (f.lord ? dmg : Math.min(dmg, dmg + f.hp));
  if (f.body && !dmg) return;
  if (f.lord && !dmg) { if (!(f.rang > run.clock)) { f.rang = run.clock + 0.3; run.events.push({t: 'glance', x: f.x, y: f.y}); } return; }
  if (!o.quiet && (!o.dot || run.roll() < 0.3)) run.events.push({t: 'hit', x: f.x, y: f.y, n: dmg, crit: crit > 0, dot: o.dot, big: f.big, lord: !!f.lord});
  if (o.push && !f.boss) { const k = o.push * (f.big ? 0.25 : 1), d = Math.hypot(o.dx, o.dy) || 1; f.kx += o.dx / d * k; f.ky += o.dy / d * k; }
  if (!o.dot && !o.dry) {
    const spark = often(run, has(run, 'flint') * 0.12 * stat.oft), lit = spark + (o.fire && run.roll() < 0.35 ? 0.6 : 0);
    if (lit) { f.fuel = spark > 0.6 || lit === spark ? 'flint' : src; f.sear = (f.burn > 0 ? f.sear : 0) + dmg * 0.5 * lit; f.burn = 2; }
    if (has(run, 'ice')) f.frost = 1.5;
    if (has(run, 'peach')) f.sore = 3;
  }
  if (f.hp <= 0 && !f.lord) { if (crit) { run.names++; run.tally.crits++; } fall(run, f); }
}
const DROPS = [['injeolmi', 50], ['magnet', 25], ['firework', 15], ['charm', 10]];
function fall(run, f) {
  f.dead = true;
  run.tally.kills++;
  if (f.look === 2 && f.kind === 'crowd') run.tally.brides++;
  run.pace += f.big ? 4 : 1;
  const {roll, hero} = run;
  run.events.push({t: 'fall', x: f.x, y: f.y, kind: f.kind, look: f.look, r: f.r, stone: f.stone > 0, burn: f.burn > 0});
  const xp = FOES[f.kind].xp * (f.chief ? 1 + run.level * 0.4 : 1);
  // Whatever falls in the mist rolls back out to where you can reach it.
  const x = Math.max(EDGE - 20, Math.min(SIZE - EDGE + 20, f.x)), y = Math.max(EDGE - 20, Math.min(SIZE - EDGE + 20, f.y));
  if (run.orbs.length < 420) run.orbs.push({x, y, n: xp, c: (roll() * 5) | 0, born: run.t});
  else run.orbs[(roll() * run.orbs.length) | 0].n += xp;
  if (f.chief) { bounty(run, f); if (f.grave) run.tally.graves++; if (f.quest) met(run, f); }
  else if (roll() < 0.07 && run.coins.length < 400) run.coins.push({x: x + 8, y: y + 4, n: TOWNS[run.town].worth, born: run.t});
  if (!f.chief && run.t > run.dropAt && roll() < 0.014) { run.dropAt = run.t + 9; run.treats.push({x, y, kind: roll.weighted(DROPS, d => d[1])[0]}); }
  for (let i = often(run, has(run, 'soul') * 0.1 * run.stat.oft); i > 0; i--) spirit(run, f);
  link(run, f);
  if (hero.kind === 'rabbit') {
    if (hero.air) { if ((hero.hops || 0) < 3) hero.jumps = 1; run.tally.air++; }
    if (roll() < (hero.air ? 0.36 : 0.18)) blast(run, f.x, f.y, 50 * run.stat.size, 9 * run.arms[0].burst + run.arms[0].dmg * 0.6, 'puff', 0.09, {src: 'ricecake', dry: true});
  }
}

export function wound(run, dmg, by) {
  const h = run.hero, g = wears(run, 'gaksi');
  if (h.safe > 0 || run.over) return;
  dmg *= (1 - brace(has(run, 'post')) * run.root / 10) * firm(run) * run.stat.tough * (g && !g.gold && !h.air ? 1.15 : 1);
  if (run.roll() < ward(has(run, 'lid'))) { h.safe = 0.6; run.events.push({t: 'block', id: 'lid', x: h.x, y: h.y}); near(run, h.x, h.y, 72, (f, d, dx, dy) => hurt(run, f, run.swat, {src: 'lid', push: 260, dx, dy, dry: true})); return; }
  h.hp -= dmg;
  h.safe = 0.6;
  run.tally.wounds++;
  // The bowl you carried goes down by itself when you need it, even out of a blow that would have ended the night.
  if (run.meal && h.hp < run.stat.hp * 0.3) { run.meal = false; h.hp = run.stat.hp; h.safe = 1.2; run.events.push({t: 'meal', id: 'gulp', x: h.x, y: h.y}); return; }
  run.events.push({t: 'wound', x: h.x, y: h.y, n: dmg, by});
  if (h.hp <= 0) { h.hp = 0; run.cause = by; finish(run); }
}
// Whoever was called up by touching something that was not yours. Once they are all down, their owner comes along.
function met(run, f) {
  if (run.foes.some(g => g.quest === f.quest && !g.dead)) return;
  f.spot.used = f.spot.gone = true;
  if (!run.met.includes(f.quest)) run.met.push(f.quest);
  run.events.push({t: 'met', id: f.quest, x: f.x, y: f.y});
}
// The drought ends: the rain goes out from where the last lord fell, and no ghost is left standing where it has been.
function wash(run) {
  const {x, y} = run.beaten, far = (RAIN - run.after) * 460, {pace} = run;
  for (const f of run.foes) if (!f.dead && !f.boss && !(f.ally > 0) && Math.hypot(f.x - x, f.y - y) < far) hurt(run, f, 0, {gone: f.hp, dry: true, quiet: true, far: true});
  run.pace = pace; // that was the rain's doing, and no record of yours
}
// What seeps in without a blow: no pause after it, and nothing to block.
export function sap(run, dmg, by) {
  const h = run.hero;
  if (h.safe > 0.7 || run.over) return;
  h.hp -= dmg;
  run.events.push({t: 'sap', n: dmg, by});
  if (h.hp <= 0) { if (run.meal) { run.meal = false; h.hp = run.stat.hp; h.safe = 1.2; run.events.push({t: 'meal', id: 'gulp', x: h.x, y: h.y}); return; } h.hp = 0; run.cause = by; finish(run); }
}
export function finish(run) {
  run.over = {won: !!run.won, t: run.clock, cause: run.cause};
  run.events.push({t: 'over', won: !!run.won});
}

// ---- the moment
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
// Standing puts down roots, one at once and then a second for a second up to ten, and walking off uses them up a third as fast: what you stood for you may spend on your feet.
export const STILL = 0.3, ROOTS = 10, CORD = 148;
function temper(run, dt) {
  const h = run.hero, by = (k, v) => 1 + has(run, k) * v, was = run.stood;
  run.still = h.v < 60 ? run.still + dt : 0;
  run.tally.stood = Math.max(run.tally.stood, run.still);
  const here = run.still > STILL;
  run.root = here ? Math.min(ROOTS, Math.max(1, run.root + dt)) : Math.max(0, run.root - dt / 3);
  const stood = run.root > 0;
  run.stood = Math.max(0, Math.min(1, was + (here ? dt / 0.5 : -dt / 0.25)));
  if (was < 1 && run.stood >= 1 && (has(run, 'rope') || has(run, 'brazier') || has(run, 'straw') || has(run, 'post') || has(run, 'quern'))) run.events.push({t: 'ground', x: h.x, y: h.y});
  // The rope goes round whoever stands, and small ghosts have to wade through it.
  run.cord = has(run, 'rope') ? CORD * run.stood : 0;
  let old = 0;
  for (const at of run.sown) old += Math.min(10, (run.clock - at) / 60) * 0.05;
  run.force = by('sandals', 0.05) * by('post', 0.02 * run.root) * (h.air && h.own ? by('plank', 0.35) : 1) * by('gourd', 0.12 * Math.min(1, run.coin / boxPrice(run))) * by('ledger', 0.01 * Math.floor(run.names / NAMES)) * (1 + old) * (run.fed > 0 ? 1.3 : 1) * (run.boon > 0 ? 2 : 1) * mood(run);
  run.brisk = (stood ? by('brazier', 0.15) : 1) * poise(run);
  run.wide = stood ? by('straw', 0.15) : 1;
  // The millstone goes round once a second while you hold still.
  if (here && has(run, 'quern') && (run.grind -= dt) <= 0) { run.grind = 1; near(run, h.x, h.y, 96 * run.stat.size * run.wide, f => hurt(run, f, run.power * 0.4 * has(run, 'quern'), {src: 'quern', dry: true})); run.events.push({t: 'grind', x: h.x, y: h.y, r: 96 * run.stat.size * run.wide}); }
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
    for (const f of [...run.foes]) if (seen(run, f)) hurt(run, f, run.swat, {gone: f.chief || f.boss ? 0 : f.hp, src: 'jamyeong', dry: true, quiet: true});
  }
}

// What a night is called: the treasure's word and the hero's kind.
export const called = run => { const id = namesake(run.relics, run.burst); return id ? `${RELICS[id].word} ${HEROES[run.hero.kind].kin}` : ''; };
export function step(run, input, dt = STEP) {
  if (run.over || run.menu) return;
  run.t += dt;
  run.clock += dt;
  run.frame++;
  const h = run.hero;
  h.safe -= dt;
  run.fed -= dt; run.hush -= dt; run.spree -= dt; run.sure -= dt;
  if (run.encore > 0 && (run.encore -= dt) <= 0) volley(run);
  h.hp = Math.min(run.stat.hp, h.hp + (mending(has(run, 'yakgwa')) + (run.root > 0 ? rest(has(run, 'straw')) : 0)) * run.stat.hp * dt);
  // Nobody came to the dolmen, so whoever is under it comes to you.
  if (run.t > NIGHT && !run.boss && !run.beaten && !run.risen) { run.risen = true; for (const p of run.land.places) if (p.kind === 'dolmen') p.used = p.gone = true; summon(run, clampIn(h.x + Math.cos(h.face) * 430), clampIn(h.y + Math.sin(h.face) * 430)); }
  if (late(run) > 0 && !run.over8) { run.over8 = true; run.events.push({t: 'midnight'}); }
  if (run.queue.some(m => m.kind === 'level')) run.waited += dt;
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
  stepLord(run, dt);
  stepFoes(run, dt);
  stepSigns(run, dt);
  gather(run, dt);
  visit(run, dt);
  spawner(run, dt);
  // A breath of rain before anybody asks what you want to do with a won night.
  if (run.after > 0) wash(run);
  if (run.after > 0 && (run.after -= dt) <= 0) run.queue.push({kind: 'win', options: [{id: 'home'}, {id: 'stay'}]});
  if (run.over) run.menu = null; else nextMenu(run);
}
