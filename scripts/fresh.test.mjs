import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {Worker} from 'node:worker_threads';
import {bill, boxPrice, called, choose, FOES, hatch, hurt, NIGHT, newRun, offers, OPENS, RUN, step, tune, wound} from '../src/fresh/rules/run.js';
import {QUARTERS, raise, ZONES} from '../src/fresh/rules/land.js';
import {ARMS, BURST, FIRST, links, MOST, NAMES, NEXT, RELICS, RIPE, SKILLS, VOWS, WAYS} from '../src/fresh/rules/goods.js';
import {HEROES} from '../src/fresh/rules/heroes.js';
import {play} from './fresh-bots.mjs';

const still = {x: 0, y: 0}, clear = run => { run.menu = null; run.queue.length = 0; run.foes.length = 0; };
// Runs with nobody else on the hill, so one rule can be read at a time.
function alone(hero, seconds, drive, seed = 5) {
  const run = newRun({hero, seed}), seen = {};
  for (let i = 0; i < seconds * 60 && !run.over; i++) { clear(run); step(run, drive(i, run)); for (const e of run.events) (seen[e.t] ??= []).push(e); run.events.length = 0; }
  return {run, seen};
}

test('the same seed lays the same hill and plays the same night', () => {
  const a = play({hero: 'dokkaebi', seed: 11, style: 'run', limit: 40}), b = play({hero: 'dokkaebi', seed: 11, style: 'run', limit: 40});
  assert.deepEqual(a, b);
  assert.notEqual(newRun({hero: 'dokkaebi', seed: 1}).hero.x, newRun({hero: 'dokkaebi', seed: 2}).hero.x);
});

test('every hero starts with finite numbers, so the first picture can be drawn before the first step', () => {
  for (const hero of Object.keys(HEROES)) for (const [key, value] of Object.entries(newRun({hero, seed: 3}).hero)) assert.ok(value !== undefined && !Number.isNaN(value), `${hero}.${key}`);
});

test('jumping again just after landing keeps building speed', () => {
  const walk = alone('dokkaebi', 3, () => ({x: 1, y: 0})), hop = alone('dokkaebi', 3, (i, r) => ({x: 1, y: 0, tap: !r.hero.air}));
  assert.ok(hop.run.tally.hops >= 3);
  assert.ok(hop.run.tally.top > walk.run.tally.top * 1.2, `${hop.run.tally.top} against ${walk.run.tally.top}`);
});

test('the dokkaebi fills up by moving and bursts on a landing, and before it is grown never while standing still', () => {
  assert.equal(alone('dokkaebi', 8, () => still).run.tally.bursts, 0);
  assert.ok(alone('dokkaebi', 12, (i, r) => ({x: Math.cos(i / 40), y: Math.sin(i / 40), tap: !r.hero.air})).run.tally.bursts >= 1);
});

test('the sangmo dancer closes a ring by running round, and what is ringed or stuck is caught', () => {
  const run = newRun({hero: 'sangmo', seed: 7});
  let caught = 0, rings = 0;
  for (let i = 0; i < 600; i++) {
    run.menu = null; run.queue.length = 0; run.hero.hp = 100;
    if (i % 60 === 0) hatch(run, 'crowd', run.hero.x + 40, run.hero.y + 60);
    step(run, {x: Math.cos(i / 30), y: Math.sin(i / 30)});
    for (const e of run.events) if (e.t === 'lasso') { rings++; caught += e.n; }
    run.events.length = 0;
  }
  assert.ok(rings >= 2 && caught >= 1, `${rings} rings, ${caught} caught`);
});

test('a charging haetae turns shots away and wears down, and a slow one is hit', () => {
  const meet = v => {
    const run = newRun({hero: 'haetae', seed: 8}), h = run.hero;
    clear(run); h.vx = v; h.vy = 0; h.v = v; h.safe = 0;
    run.spit.push({x: h.x + 12, y: h.y, vx: -10, vy: 0, r: 10, dmg: 9, life: 2, age: 0});
    const hp = h.hp, body = h.body;
    step(run, v ? {x: 1, y: 0} : still);
    return {lost: hp - h.hp, worn: body - h.body, back: run.shots.some(s => s.src === 'shard'), left: run.spit.length};
  };
  const fast = meet(420), slow = meet(0);
  assert.ok(fast.lost <= 0 && fast.worn > 0.03 && fast.back && !fast.left, JSON.stringify(fast));
  assert.ok(slow.lost > 5 && !slow.back, JSON.stringify(slow));
});
test('water falls where the patch filled, and nowhere else', () => {
  const land = (dx, kind = 'dokkaebi') => {
    const run = newRun({hero: kind, seed: 8}), h = run.hero; clear(run); h.safe = 0;
    run.falls.push({x: h.x + dx, y: h.y, r: 50, left: 0.01, dmg: 8, from: {x: h.x + 200, y: h.y}});
    const hp = h.hp; step(run, still);
    return {lost: hp - h.hp, left: run.falls.length, wet: run.events.some(e => e.t === 'splash')};
  };
  const on = land(0), off = land(90);
  assert.ok(on.lost > 5 && !on.left && on.wet, JSON.stringify(on));
  assert.ok(off.lost <= 0 && !off.left && off.wet, JSON.stringify(off));
});
test('the rabbit cannot stay up for ever', () => {
  const run = newRun({hero: 'rabbit', seed: 5});
  let up = 0, most = 0;
  for (let i = 0; i < 1200; i++) { clear(run); run.hero.jumps = run.hero.air && (run.hero.hops || 0) < 3 ? 1 : run.hero.jumps; step(run, {x: 1, y: 0, tap: run.hero.vz < 0}); up = run.hero.air ? up + 1 : 0; most = Math.max(most, up); run.events.length = 0; }
  assert.ok(most < 60 * 6, `${most / 60}s in the air`);
});

const has = (relics, run = newRun({hero: 'dokkaebi', seed: 2})) => { run.relics = {...relics}; tune(run); return run; };
const about = (a, b, e = 0.0006) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);

test('six ways of six treasures: two common, two fine, one that chains and one that completes it', () => {
  assert.equal(Object.keys(RELICS).length, 36);
  for (const [way, {chain}] of Object.entries(WAYS)) {
    const own = Object.values(RELICS).filter(r => r.way === way);
    assert.deepEqual(own.map(r => r.grade).sort(), [0, 0, 1, 1, 2, 3], way);
    assert.equal(RELICS[chain].way, way); assert.equal(RELICS[chain].grade, 2);
  }
  assert.equal(new Set(Object.values(RELICS).map(r => r.word)).size, 36, 'every treasure gives a night its own name');
});

test('the chance to chain adds up as the plan says, its own way feeds it, and it never passes nine in ten', () => {
  assert.equal(links({dagger: 9, ledger: 1}).all, 0, 'nothing chains without the one that chains');
  about(links({bolt: 1}).all, FIRST); about(links({bolt: 3}).all, FIRST + 2 * NEXT);
  about(links({bolt: 4, dagger: 4, sword: 2}).all, 0.462);
  about(links({bolt: 4, dagger: 4, sword: 2, ledger: 1}).all, 0.693);
  about(links({bolt: 4, straw: 9}).all, links({bolt: 4}).all, 1e-9);
  about(links({bolt: 1, rope: 1}).all, 2 * FIRST);
  assert.equal(links({bolt: 30, rope: 30}).all, MOST);
});

test('a night bursts once at eight in ten, and is called after what carried it', () => {
  const run = has({bolt: 4, dagger: 4});
  assert.ok(run.chain.all < BURST && !run.burst);
  run.t = 200; run.relics.bolt = 9; run.relics.ledger = 1; tune(run); tune(run);
  assert.deepEqual(run.events.filter(e => e.t === 'burst').map(e => e.id), ['bolt']);
  assert.equal(run.burst, 200); assert.equal(called(run), '벼락 치는 도깨비');
  run.relics.straw = 40; tune(run);
  assert.equal(called(run), '벼락 치는 도깨비', 'once it has burst, the chain names it whatever else is carried');
  assert.equal(called(newRun({hero: 'rabbit', seed: 1})), '');
});

// A grid of ghosts too tough for the weapons, and one that is sent off by hand.
function chained(id, n, kind = 'crowd', more = {}) {
  const run = has({[id]: n}, newRun({hero: 'haetae', seed: 12})), h = run.hero;
  run.arms[0].dmg = 0; run.arms[0].cd = 1e9; tune(run); run.swat = 10;
  for (let i = 0; i < 90; i++) hatch(run, kind, h.x + (i % 10 - 4.5) * 34, h.y + ((i / 10 | 0) - 4) * 40, {...more});
  for (const f of run.foes) f.hp = f.max = 1e6;
  for (let i = 0; i < 6; i++) run.coins.push({x: h.x + i * 40 - 100, y: h.y + 60, n: 1, born: 0});
  const seen = [];
  hurt(run, run.foes[44], 1e9);
  for (let i = 0; i < 360; i++) { run.menu = null; run.queue.length = 0; run.spawn = 9; h.safe = 9; step(run, still); seen.push(...run.events.filter(e => e.t === 'chain').map(e => ({...e, off: Math.hypot(e.x - h.x, e.y - h.y)}))); run.events.length = 0; }
  return {seen, fell: run.tally.linked};
}

test('each of the six ways carries one fall on to many more, in its own shape', () => {
  for (const {chain} of Object.values(WAYS)) {
    const {seen, fell} = chained(chain, 30);
    assert.ok(fell >= 5, `${chain} took ${fell}`);
    assert.ok(seen.length && seen.every(e => e.kind === chain && Number.isFinite(e.x) && Number.isFinite(e.y) && e.r > 0), chain);
  }
  assert.ok(chained('bolt', 30).seen[0].off > 150, 'lightning starts at the far side');
  assert.ok(chained('thorn', 30).seen[0].off < 40, 'thorns start with the nearest');
});

test('leaders and the serpent are only struck by a chain, never carried off', () => {
  for (const {chain} of Object.values(WAYS)) {
    const run = has({[chain]: 30}, newRun({hero: 'haetae', seed: 12})), h = run.hero;
    run.arms[0].dmg = 0; run.arms[0].cd = 1e9; tune(run); run.swat = 10;
    hatch(run, 'brute', h.x + 60, h.y + 40, {elite: true});
    const lead = run.foes[0]; lead.hp = lead.max = 1e6;
    for (let i = 0; i < 40; i++) hatch(run, 'crowd', h.x + 60 + Math.cos(i) * 40, h.y + 40 + Math.sin(i) * 40);
    hurt(run, run.foes[5], 1e9);
    for (let i = 0; i < 240; i++) { run.menu = null; run.queue.length = 0; run.spawn = 9; h.safe = 9; step(run, still); run.events.length = 0; }
    assert.ok(!lead.dead && lead.hp > 9e5, `${chain} left the leader with ${lead.hp}`);
  }
});

test('the better a night chains, the more ghosts pour in to be melted', () => {
  const pour = relics => { const run = has(relics); run.t = 200; run.eye = {x: 0, y: 0}; for (let i = 0; i < 300; i++) { run.menu = null; run.queue.length = 0; run.pace = 96; run.hero.hp = 99; run.hero.safe = 9; step(run, still); run.events.length = 0; } return run.foes.length + run.tally.kills; };
  const few = pour({}), many = pour({rope: 30});
  assert.ok(many > few * 1.3, `${many} against ${few}`);
});

test('what guards or saves stops somewhere, however much of it is piled up', () => {
  const run = has({lid: 200, cheoyong: 200, yakgwa: 200, sandals: 200, mapae: 200});
  let hits = 0;
  for (let i = 0; i < 2000; i++) { run.hero.safe = 0; run.hero.hp = 1e6; wound(run, 1, 'crowd'); hits += run.events.some(e => e.t === 'wound') ? 1 : 0; run.events.length = 0; }
  assert.ok(hits > 600 && hits < 1000, `${hits} of 2000 came through`);
  assert.ok(run.stat.speed <= HEROES.dokkaebi.speed + 0.5 + 1e-9);
  assert.ok(boxPrice(run) >= boxPrice(newRun({hero: 'dokkaebi', seed: 2})) * 0.5 - 1);
});

test('the ledger writes a name for every critical fall and grows with each book filled', () => {
  const run = has({ledger: 1, dagger: 30});
  for (let i = 0; i < NAMES; i++) { hatch(run, 'crowd', run.hero.x + 300, run.hero.y); hurt(run, run.foes.at(-1), 1e6); }
  assert.ok(run.names >= NAMES);
  clear(run); step(run, still);
  about(run.force, 1.01, 0.002);
});

// Stands a hero in a crowd that keeps coming, with the first weapon grown or not.
function crowded(hero, grown, seconds = 12) {
  const run = newRun({hero, seed: 21});
  run.t = 200;
  if (grown) { run.arms[0].lv = RIPE; run.skills.push({id: run.arms[0].mate, add: 0, lv: 1}); tune(run); const at = offers(run).findIndex(o => o.kind === 'grow'); run.menu = {kind: 'level', options: offers(run)}; choose(run, at); }
  for (let i = 0; i < seconds * 60; i++) {
    run.menu = null; run.queue.length = 0; run.hero.hp = run.stat.hp; run.over = null;
    if (i % 6 === 0) { const a = i * 2.4; hatch(run, 'crowd', run.hero.x + Math.cos(a) * 150, run.hero.y + Math.sin(a) * 150); }
    step(run, still);
    run.events.length = 0;
  }
  return {run, hurt: Object.values(run.tally.dmg).reduce((a, b) => a + b, 0)};
}

test('a ripe weapon always offers its last form, and an unripe one never does', () => {
  const run = newRun({hero: 'rabbit', seed: 4});
  for (let i = 0; i < 40; i++) assert.ok(!offers(run).some(o => o.kind === 'grow'));
  run.arms[0].lv = RIPE;
  for (let i = 0; i < 40; i++) assert.ok(!offers(run).some(o => o.kind === 'grow'), 'not without its skill');
  run.skills.push({id: run.arms[0].mate, add: 0.1, lv: 1});
  tune(run);
  for (let i = 0; i < 40; i++) { const o = offers(run); assert.equal(o[0].kind, 'grow'); assert.equal(o.filter(p => p.id === run.arms[0].id).length, 1); }
});

test('grown up, every hero does more standing still than before growing up', () => {
  for (const hero of Object.keys(HEROES)) {
    const small = crowded(hero, false), big = crowded(hero, true);
    assert.equal(big.run.arms[0].big, true, hero);
    assert.ok(big.hurt > small.hurt * 1.3, `${hero}: ${Math.round(big.hurt)} grown against ${Math.round(small.hurt)}`);
  }
});

test('whoever lets go stays put, on a slope or on leaves', () => {
  for (const hero of Object.keys(HEROES)) for (let seed = 1; seed <= 6; seed++) {
    const run = newRun({hero, seed}), h = run.hero, hold = () => { clear(run); run.spawn = 9; h.safe = 9; };
    for (let i = 0; i < 120; i++) { hold(); step(run, {x: Math.cos(seed), y: Math.sin(seed)}); }
    for (let i = 0; i < 240 && !(run.still > 0.5); i++) { hold(); step(run, still); }
    const {x, y} = h;
    for (let i = 0; i < 600; i++) { hold(); step(run, still); }
    assert.ok(run.still > 10 && Math.hypot(h.x - x, h.y - y) < 12, `${hero} on ${seed} drifted ${Math.hypot(h.x - x, h.y - y)}`);
  }
});

test('treasures of standing work while a hero holds still, and let go once they walk', () => {
  const run = has({brazier: 2, straw: 2, post: 1}), hold = () => { clear(run); run.hero.hp = 99; run.spawn = 9; };
  for (let i = 0; i < 660; i++) { hold(); step(run, still); }
  about(run.brisk, 1.24, 1e-6); about(run.wide, 1.24, 1e-6); about(run.force, 1.12, 0.002); assert.equal(run.stood, 1);
  for (let i = 0; i < 60; i++) { hold(); step(run, {x: 1, y: 0}); }
  assert.deepEqual([run.brisk, run.wide, run.stood], [1, 1, 0]);
});

test('under the goblin hat the crowd loses sight of a hero who holds still', () => {
  const run = has({gamtu: 1}), seen = [];
  for (let i = 0; i < 400; i++) { clear(run); run.spawn = 9; step(run, still); if (run.veil > 0) seen.push(run.t); run.events.length = 0; }
  assert.ok(seen[0] > 2.9 && seen[0] < 3.6, `hidden from ${seen[0]}s`);
  clear(run); step(run, {x: 1, y: 0}); for (let i = 0; i < 30; i++) { clear(run); step(run, {x: 1, y: 0}); }
  assert.ok(run.veil <= 0);
});

// Puts the hero down beside a place with nobody else about.
const beside = (run, p, gap = 20) => { const h = run.hero; h.x = p.x; h.y = p.y + p.r + gap; h.z = run.land.height(h.x, h.y); h.vx = h.vy = h.v = 0; h.air = false; };
const wait = (run, seconds, until = () => false) => { const seen = []; for (let i = 0; i < seconds * 60 && !until(run); i++) { run.foes.length = 0; if (run.menu) break; step(run, still); seen.push(...run.events); run.events.length = 0; } return seen; };

test('every village has its three quarters and all thirty-one places, whichever way it is turned', () => {
  const want = {jar: 11, peddler: 3, tavern: 2, shrine: 5, grave: 3, sotdae: 3, well: 1, mortar: 2, dolmen: 1}, faced = new Set();
  for (let seed = 1; seed <= 8; seed++) {
    const land = raise(seed), got = {};
    for (const p of land.places) { got[p.kind] = (got[p.kind] || 0) + 1; assert.ok(p.lamp, `${p.kind} has a lamp`); }
    assert.deepEqual(got, want, `seed ${seed}`);
    assert.deepEqual([...new Set(land.places.map(p => land.zone(p.x, p.y)))].sort(), [...QUARTERS].sort());
    assert.ok(land.walls.length > 12, 'the grove has walls of bamboo');
    faced.add(land.order.join());
  }
  assert.ok(faced.size > 1, 'the quarters change places from night to night');
  for (const id of QUARTERS) assert.ok(ZONES[id].name && ZONES[id].line);
});

test('a lamp takes light once, and pays more to whoever comes running', () => {
  const pay = speed => {
    const run = newRun({hero: 'dokkaebi', seed: 6}), p = run.land.places.find(q => q.kind === 'mortar'), h = run.hero;
    beside(run, p, 110); h.v = speed; h.vx = 0; h.vy = -speed;
    const lamps = []; for (let i = 0; i < 40; i++) { run.foes.length = 0; h.v = speed; h.vy = -speed; step(run, {x: 0, y: -1}); lamps.push(...run.events.filter(e => e.t === 'lamp')); run.events.length = 0; }
    assert.equal(lamps.length, 1); assert.ok(p.lit);
    return lamps[0].n;
  };
  assert.ok(pay(RUN * 1.8) > pay(RUN * 0.6));
});

test('the tavern feeds you there, or packs one bowl that saves you once', () => {
  const run = newRun({hero: 'rabbit', seed: 4}), p = run.land.places.find(q => q.kind === 'tavern'), h = run.hero;
  run.coin = 500; beside(run, p);
  wait(run, 3, r => r.menu); assert.equal(run.menu?.kind, 'tavern');
  h.hp = 10; choose(run, 0);
  assert.equal(h.hp, run.stat.hp); assert.ok(run.fed > 50);
  wait(run, 3); assert.equal(run.menu, null, 'it does not ask again until you have left');
  beside(run, p, 300); wait(run, 0.3); beside(run, p); wait(run, 3, r => r.menu);
  choose(run, 1); assert.equal(run.meal, true);
  h.safe = 0; h.hp = run.stat.hp * 0.32; wound(run, 9999, 'crowd');
  assert.equal(run.over, null); assert.equal(h.hp, run.stat.hp); assert.equal(run.meal, false);
});

test('a peddler puts new wares out after each sale, dearer than the last', () => {
  const run = newRun({hero: 'haetae', seed: 3}), p = run.land.places.find(q => q.kind === 'peddler');
  run.coin = 5000; beside(run, p); wait(run, 3, r => r.menu);
  const before = run.menu.options[0].price, shown = run.menu;
  choose(run, 0);
  assert.equal(run.menu, shown); assert.equal(run.menu.options.length, 3); assert.ok(run.menu.options[0].price > before);
  assert.equal(Object.values(run.relics).reduce((a, b) => a + b, 0), 1);
  choose(run, null); assert.equal(run.menu, null);
});

test('the free jar offers three ways to chain, one of them the hero\'s own, and the one taken comes far more often', () => {
  for (const hero of Object.keys(HEROES)) for (const seed of [1, 2, 3]) {
    const run = newRun({hero, seed}), p = run.land.places.find(q => q.kind === 'jar' && q.first);
    beside(run, p); wait(run, 3, r => r.menu);
    assert.equal(run.menu?.kind, 'first');
    const ways = run.menu.options.map(o => RELICS[o.id].way);
    assert.equal(new Set(ways).size, 3); assert.ok(ways.includes(HEROES[hero].way), hero);
    assert.ok(run.menu.options.every(o => WAYS[RELICS[o.id].way].chain === o.id));
    choose(run, 1);
    assert.equal(run.way, ways[1]); about(run.chain.all, FIRST);
  }
  const run = newRun({hero: 'dokkaebi', seed: 3}), p = run.land.places.find(q => q.kind === 'peddler');
  run.way = 'guard'; run.coin = 1e9; beside(run, p); wait(run, 3, r => r.menu);
  for (let i = 0; i < 60; i++) { run.coin = 1e12; choose(run, 1); }
  const own = Object.entries(run.relics).filter(([id]) => RELICS[id].way === 'guard').reduce((a, [, n]) => a + n, 0), all = Object.values(run.relics).reduce((a, b) => a + b, 0);
  assert.ok(own / all > 0.3, `${own} of ${all}`);
});

test('a shrine ties one cloth, and the tree is done with', () => {
  const run = newRun({hero: 'dokkaebi', seed: 4}), p = run.land.places.find(q => q.kind === 'shrine'), was = run.stat.size;
  for (let i = 0; i < 900 && !run.menu; i++) { beside(run, p, 40); run.foes.length = 0; step(run, still); }
  assert.deepEqual(run.menu.options.map(o => o.id), Object.keys(VOWS));
  choose(run, 2);
  about(run.stat.size, was + VOWS.size.by, 1e-9); assert.equal(p.used, true);
});

test('the mortar pounds one treasure into another as rare', () => {
  const run = has({straw: 1, flint: 2}, newRun({hero: 'dokkaebi', seed: 5})), p = run.land.places.find(q => q.kind === 'mortar');
  run.way = 'crit'; beside(run, p); wait(run, 3, r => r.menu);
  assert.equal(run.menu?.kind, 'mortar');
  const o = run.menu.options.find(q => q.id === 'straw');
  assert.equal(RELICS[o.to].grade, 0); assert.equal(RELICS[o.to].way, 'crit');
  choose(run, run.menu.options.indexOf(o));
  assert.ok(!run.relics.straw && run.relics[o.to] === 1 && run.relics.flint === 2);
  assert.equal(run.menu?.kind, 'box', 'and shows what came out');
});

test('the grave wakes its owner, who leaves fine treasure behind', () => {
  const run = newRun({hero: 'dokkaebi', seed: 7}), p = run.land.places.find(q => q.kind === 'grave');
  beside(run, p);
  for (let i = 0; i < 240 && !p.used; i++) { run.hero.hp = 1e4; if (run.menu) choose(run, 0); step(run, still); }
  const owner = run.foes.find(f => f.grave);
  assert.ok(owner && run.foes.length > 30);
  hurt(run, owner, 1e7);
  assert.ok(run.treats.some(t => t.kind === 'fine'));
});

test('a sotdae is out of reach from a walk', () => {
  for (const seed of [1, 2, 3]) for (const p of raise(seed).places.filter(q => q.kind === 'sotdae')) assert.ok(p.perch > 345 ** 2 / 2 / 1050, `${p.perch}`);
});

test('the peddler lays out three different things', () => {
  for (const seed of [1, 2, 3, 4]) {
    const run = newRun({hero: 'haetae', seed}), p = run.land.places.find(q => q.kind === 'peddler');
    run.hero.x = p.x; run.hero.y = p.y + p.r + 15;
    for (let i = 0; i < 240 && run.menu?.kind !== 'peddler'; i++) { run.foes.length = 0; if (run.menu) choose(run, 0); step(run, still); }
    assert.equal(new Set(run.menu.options.map(o => o.id)).size, 3);
  }
});

test('the dolmen lets the serpent out, its three coils come undone in turn, and that wins the night', () => {
  const run = newRun({hero: 'dokkaebi', seed: 9}), lid = run.land.places.find(p => p.kind === 'dolmen');
  run.hero.x = lid.x; run.hero.y = lid.y + 110;
  for (let i = 0; i < 300; i++) { clear(run); step(run, still); }
  assert.ok(!run.boss, 'it stays shut for the first four minutes');
  run.t = OPENS;
  let tiers = 0;
  for (let i = 0; i < 6000 && !run.over; i++) { run.hero.hp = 1e4; if (run.menu) { choose(run, 0); continue; } step(run, still); tiers += run.events.filter(e => e.t === 'tier').length; run.events.length = 0; if (run.boss) for (const arm of run.arms) { arm.dmg = 400; arm.size = 2; } }
  assert.equal(tiers, 2);
  assert.equal(run.over?.won, true);
  assert.ok(bill(run) > 0);
});

test('every choice offered on a night has a picture, a name and a line', () => {
  for (const [id, item] of Object.entries({...RELICS, ...SKILLS, ...ARMS})) {
    assert.ok(item.name && (item.line || item.say && item.now(1) && item.now(40)), id);
    assert.ok(existsSync(new URL(`../public/art/fresh/i/${id}.webp`, import.meta.url)), `no picture for ${id}`);
  }
  for (const arm of [...Object.values(ARMS), ...Object.keys(HEROES).map(hero => newRun({hero, seed: 1}).arms[0])]) assert.ok(SKILLS[arm.mate], `${arm.name} has a skill to ripen with`);
});

test('every hero and foe frame the stage asks for is on its sheet', () => {
  const sheets = JSON.parse(readFileSync(new URL('../public/art/fresh/sheets.json', import.meta.url)));
  for (const hero of Object.keys(HEROES)) for (let frame = 0; frame < 8; frame++) for (let dir = 0; dir < 8; dir++) assert.ok(sheets[hero].f[`${frame}-${dir}`], `${hero} ${frame}-${dir}`);
  for (const kind of Object.keys(FOES)) if (kind !== 'serpent') for (let dir = 0; dir < 5; dir++) assert.ok(sheets.table.f[`${kind}/0-${dir}`], `${kind} 0-${dir}`);
});

test('every brushed word the screen asks for has its outline', () => {
  const words = JSON.parse(readFileSync(new URL('../public/art/fresh/words.json', import.meta.url))), ui = readFileSync(new URL('../src/fresh/ui.js', import.meta.url), 'utf8');
  const asked = [...ui.matchAll(/brush\('([^']+)'\)/g)].flatMap(m => m[1].split(' '));
  const named = [...Object.values(RELICS), ...Object.values(SKILLS), ...Object.values(ARMS)].map(o => o.name).concat(Object.values(RELICS).map(r => r.word), Object.values(HEROES).map(h => h.kin), Object.keys(HEROES).map(hero => newRun({hero, seed: 1}).arms[0]).flatMap(a => [a.name, a.grown.name]), Object.values(HEROES).map(h => h.name)).flatMap(n => n.split(' '));
  for (const word of new Set([...asked, ...named])) assert.ok(words[word], `no brushwork for ${word}`);
});

// Four long nights, one to a thread, so that the slowest of them is all there is to wait for.
const night = hero => new Promise((done, fail) => {
  const code = `import {parentPort} from 'node:worker_threads'; import {play} from ${JSON.stringify(new URL('./fresh-bots.mjs', import.meta.url).href)}; parentPort.postMessage(play({hero: '${hero}', seed: 303, style: 'run'}));`;
  new Worker(new URL(`data:text/javascript,${encodeURIComponent(code)}`)).once('message', done).once('error', fail);
});
test('whole nights end without a broken number for every hero', async () => {
  const heroes = Object.keys(HEROES), nights = await Promise.all(heroes.map(night));
  nights.forEach((n, i) => {
    assert.ok(n.t > 30 && n.t <= NIGHT + 61, `${heroes[i]} ${n.t}s`);
    assert.ok(n.kills > 20 && Number.isFinite(n.own), heroes[i]);
  });
});
