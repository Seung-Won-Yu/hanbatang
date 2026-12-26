import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {Worker} from 'node:worker_threads';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {boxPrice, called, choose, FOES, hatch, hurt, NIGHT, newRun, offers, OPENS, RUN, step, tune, wound} from '../src/fresh/rules/run.js';
import {raise} from '../src/fresh/rules/land.js';
import {CHIEFS, STAR, TOWNS, ZONES} from '../src/fresh/rules/towns.js';
import {foretell, ROOM} from '../src/fresh/rules/signs.js';
import {summon} from '../src/fresh/rules/lords.js';
import {chief} from '../src/fresh/rules/chiefs.js';
import {TALS, wear} from '../src/fresh/rules/masks.js';
import {about as told, freeze, thaw} from '../src/fresh/rules/keep.js';
import {done, emptyBook, inherit, isOpen, keyOf, LEDGER, known, MET, nearest, settle, terms} from '../src/fresh/rules/ledger.js';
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
    foretell(run, {shape: 'disc', x: h.x, y: h.y, r: 50, time: 0.001, dmg: 9, thrown: {x: h.x + 90, y: h.y}});
    const hp = h.hp, body = h.body;
    step(run, v ? {x: 1, y: 0} : still);
    return {lost: hp - h.hp, worn: body - h.body, back: run.shots.some(s => s.src === 'shard'), left: run.signs.length};
  };
  const fast = meet(420), slow = meet(0);
  assert.ok(fast.lost <= 0 && fast.worn > 0.03 && fast.back && !fast.left, JSON.stringify(fast));
  assert.ok(slow.lost > 5 && !slow.back, JSON.stringify(slow));
});
test('water falls where the patch filled, and nowhere else', () => {
  const land = (dx, kind = 'dokkaebi') => {
    const run = newRun({hero: kind, seed: 8}), h = run.hero; clear(run); h.safe = 0;
    foretell(run, {shape: 'disc', x: h.x + dx, y: h.y, r: 50, time: 0.01, dmg: 8, mark: 'splash', thrown: {x: h.x + 200, y: h.y}});
    const hp = h.hp; step(run, still);
    return {lost: hp - h.hp, left: run.signs.length, wet: run.events.some(e => e.t === 'splash')};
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
  run.clock = 200; run.relics.bolt = 9; run.relics.ledger = 1; tune(run); tune(run);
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
  for (const i of [43, 44, 45]) hurt(run, run.foes[i], 1e9);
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
  assert.ok(chained('thorn', 30).seen[0].off < 60, 'thorns start with the nearest');
});

test('leaders are only struck by a chain, never carried off', () => {
  for (const {chain} of Object.values(WAYS)) {
    const run = has({[chain]: 30}, newRun({hero: 'haetae', seed: 12})), h = run.hero;
    run.arms[0].dmg = 0; run.arms[0].cd = 1e9; tune(run); run.swat = 10;
    const lead = chief(run, 'brute', h.x + 60, h.y + 40); lead.hp = lead.max = lead.lean = 1e6;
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

test('every village has its three quarters, all its places and both its secrets, whichever way it is turned', () => {
  TOWNS.forEach(({quarters}, town) => {
    const want = {dolmen: 1}, faced = new Set();
    for (const q of Object.values(quarters)) for (const kind of q.places) want[kind] = (want[kind] || 0) + 1;
    want.jar = Object.values(quarters).reduce((n, q) => n + q.places.filter(k => k === 'jar').length, 1);
    for (let seed = 1; seed <= 6; seed++) {
      const land = raise(seed, town, ['toad', 'captive', 'foxbead', 'rollbook']), got = {};
      for (const p of land.places) { got[p.kind] = (got[p.kind] || 0) + 1; assert.ok(p.lamp, `${p.kind} has a lamp`); assert.ok(Number.isFinite(p.z)); }
      assert.deepEqual(got, want, `${quarters && TOWNS[town].name} seed ${seed}`);
      assert.deepEqual([...new Set(land.places.map(p => land.zone(p.x, p.y)))].sort(), Object.keys(quarters).sort());
      assert.deepEqual(land.hidden.map(p => p.kind).sort(), [['toad'], ['captive', 'foxbead'], ['rollbook']][town]);
      faced.add(land.order.join());
    }
    assert.ok(faced.size > 1, 'the quarters change places from night to night');
    for (const id of Object.keys(quarters)) assert.ok(ZONES[id].name && ZONES[id].line);
  });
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

test('the free jar holds something of the hero\'s own way, or what the ledger opened last', () => {
  const first = (hero, seed, more) => { const run = newRun({hero, seed, ...more}), p = run.land.places.find(q => q.kind === 'jar' && q.first); beside(run, p); wait(run, 3, r => r.menu); assert.equal(run.menu?.kind, 'box'); assert.equal(run.opened, 0, 'costs nothing'); return Object.keys(run.relics); };
  for (const hero of Object.keys(HEROES)) for (const seed of [1, 2, 3]) { const got = first(hero, seed); assert.equal(got.length, 1); assert.equal(RELICS[got[0]].way, HEROES[hero].way); assert.ok(RELICS[got[0]].grade < 2); }
  assert.deepEqual(first('rabbit', 1, {fresh: ['kite', 'pearl']}), ['pearl']);
});

test('the first mask chooses the way, and treasures of that way come far more often', () => {
  const run = newRun({hero: 'dokkaebi', seed: 3}), p = run.land.places.find(q => q.kind === 'peddler');
  wear(run, 'jji');
  assert.equal(run.way, 'guard'); assert.ok(run.relics[WAYS.guard.chain]); about(run.chain.all, FIRST);
  run.coin = 1e9; beside(run, p); wait(run, 3, r => r.menu);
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

// Beats down whatever lord is up, answering every paper, until `until` or a minute and a half has gone by.
function fell(run, until) {
  const seen = [];
  for (let i = 0; i < 5400 && !until(run) && !run.over; i++) {
    run.hero.hp = run.stat.hp; run.hero.safe = 9;
    if (run.menu) { if (run.menu.kind === 'win' || run.menu.kind === 'road') break; choose(run, 0); continue; }
    const L = run.boss;
    if (L && !L.dead && L.mode !== 'rise') for (const f of [...L.parts]) if (!f.off && !f.gone && !L.dead) hurt(run, f, L.max * 0.02, {src: 'test', whole: true});
    step(run, still); seen.push(...run.events); run.events.length = 0;
  }
  return seen;
}

test('the dolmen stays shut for four minutes, and then lets the lord of the village out', () => {
  TOWNS.forEach(({lord}, town) => {
    const run = newRun({hero: 'dokkaebi', seed: 9, town}), lid = run.land.places.find(p => p.kind === 'dolmen'), stand = () => { clear(run); run.hero.x = lid.x; run.hero.y = lid.y + lid.r + 30; run.hero.hp = 999; run.hero.safe = 9; run.spawn = 9; step(run, still); };
    for (let i = 0; i < 240; i++) stand();
    assert.ok(!run.boss, 'shut'); run.t = OPENS; run.called = 3;
    for (let i = 0; i < 150 && !run.boss; i++) stand();
    assert.equal(run.boss?.id, lord);
  });
});

test('a lord nobody calls comes by itself at eight minutes', () => {
  const run = newRun({hero: 'rabbit', seed: 2}); run.t = NIGHT - 0.01; run.called = 3; clear(run); step(run, still); step(run, still);
  assert.equal(run.boss?.id, 'mite');
});

test('each lord falls in three parts, opens the way on, and turns the mask of its village to gold', () => {
  for (const town of [0, 1]) {
    const run = newRun({hero: 'haetae', seed: 14, town});
    run.t = 300; run.called = 3; wear(run, 'choraengi'); summon(run, run.hero.x + 300, run.hero.y);
    const seen = fell(run, r => r.beaten);
    assert.equal(seen.filter(e => e.t === 'tier').length, 2, TOWNS[town].lord);
    assert.ok(run.beaten && run.way2 && !run.over); assert.equal(run.tals[0].gold, true); assert.ok(!run.foes.some(f => f.boss && !f.dead));
  }
});

test('three heads struck off within eight seconds stay off, and one alone grows back', () => {
  const run = newRun({hero: 'dokkaebi', seed: 3, town: 1}); run.t = 300; run.called = 3; summon(run, run.hero.x + 300, run.hero.y);
  const L = run.boss, heads = () => L.parts.filter(p => !p.body), on = seconds => { for (let i = 0; i < seconds * 60; i++) { clear(run); run.foes.push(...L.parts); run.hero.hp = 1e4; run.hero.safe = 9; step(run, still); } }, cut = n => { for (const f of heads().filter(p => !p.off).slice(0, n)) for (let i = 0; i < 40 && !f.off; i++) { run.frame++; hurt(run, f, f.max, {whole: true}); } };
  on(2.5); run.arms[0].dmg = 0; run.arms[0].cd = 1e9; cut(1);
  assert.equal(heads().filter(p => p.off).length, 1); on(9); assert.equal(heads().filter(p => p.off).length, 0, 'grown back');
  assert.ok(L.hp > L.max * 0.99); cut(3);
  assert.equal(heads().filter(p => p.gone).length, 3); about(L.hp / L.max, 6 / 9, 0.01); on(9); assert.equal(heads().filter(p => p.gone).length, 3);
});

test('leaving a minute early earns a star each, each star a treasure, and the next village is another place', () => {
  const run = newRun({hero: 'sangmo', seed: 6}); run.t = STAR - 125; run.called = 3; summon(run, run.hero.x + 300, run.hero.y);
  fell(run, r => r.beaten); run.t = STAR - 125; run.menu = null; run.queue.length = 0;
  for (let i = 0; i < 120 && !run.menu; i++) { clear(run); run.hero.x = run.way2.x; run.hero.y = run.way2.y + 60; run.hero.safe = 9; step(run, still); }
  assert.equal(run.menu?.kind, 'road'); assert.equal(run.menu.stars, 2); assert.equal(run.stars, 2);
  const had = run.tally.relics; choose(run, 0); choose(run, null); assert.equal(run.menu?.kind, 'road', 'a treasure still owed'); choose(run, 1); assert.equal(run.tally.relics, had + 2);
  choose(run, null);
  assert.equal(run.town, 1); assert.equal(run.t, 0); assert.ok(!run.boss && !run.way2 && run.hero.hp === run.stat.hp); assert.equal(run.stars, 2);
});

test('the last lord wins the night there and then, and you may go home or stay', () => {
  for (const go of [0, 1]) {
    const run = newRun({hero: 'fox', seed: 4, town: 2}); run.t = 300; run.called = 3; summon(run, run.hero.x + 300, run.hero.y);
    fell(run, r => r.menu?.kind === 'win');
    assert.ok(run.won && !run.over); choose(run, go);
    if (go) { assert.ok(run.stay && !run.over); run.hero.safe = 0; run.hero.hp = 1; run.meal = false; wound(run, 9999, '달걀귀신'); }
    assert.equal(run.over.won, true, 'falling later does not take it back');
  }
});

test('never more than six shapes on the ground at once, and one comes to nothing when its owner falls', () => {
  const run = newRun({hero: 'dokkaebi', seed: 1}), of = {dead: false}, one = more => foretell(run, {shape: 'disc', x: run.hero.x, y: run.hero.y, r: 80, time: 0.5, dmg: 10, of, ...more});
  for (let i = 0; i < 9; i++) one();
  assert.equal(run.signs.length, ROOM); assert.ok(one({soft: true}), 'wind takes no room');
  of.dead = true; const hp = run.hero.hp; run.hero.safe = 0;
  for (let i = 0; i < 60; i++) { clear(run); run.spawn = 9; step(run, still); }
  assert.ok(run.hero.hp >= hp && !run.signs.length);
});

test('every leader comes when it should, falls and pays, and the first one leaves a mask', () => {
  const run = newRun({hero: 'dokkaebi', seed: 5}); run.t = CHIEFS[0] - 0.01; clear(run); run.foes.length = 0; step(run, still); step(run, still);
  const lead = run.foes.find(f => f.chief); assert.ok(lead); hurt(run, lead, 1e9); for (let i = 0; i < 200 && !lead.dead; i++) { run.frame++; hurt(run, lead, 1e9); }
  assert.ok(lead.dead && run.treats.some(t => t.kind === 'mask'));
  for (const kind of ['brute', 'gloom', 'bulga', 'yagwang']) for (let town = 0; town < 3; town++) {
    const r = newRun({hero: 'haetae', seed: 8, town}), f = chief(r, kind, r.hero.x + 200, r.hero.y); r.coin = 500;
    for (let i = 0; i < 900 && !f.dead; i++) { r.menu = null; r.queue.length = 0; r.hero.hp = 1e4; r.arms[0].dmg = 0; step(r, {x: Math.cos(i / 90), y: Math.sin(i / 90)}); assert.ok(Number.isFinite(f.x + f.y + r.hero.x + r.hero.hp), `${kind} in ${TOWNS[town].name}`); r.events.length = 0; }
  }
});

// ---- the ledger
const nightOf = tally => ({tally: {...newRun({hero: 'dokkaebi', seed: 1}).tally, ...tally}, met: []});
test('the ledger has twenty-six lines, each opening something real, and everything else is there from the start', () => {
  assert.equal(LEDGER.length, 26); assert.equal(new Set(LEDGER.map(keyOf)).size, 26);
  const pool = {hero: HEROES, arm: ARMS, tal: TALS, relic: RELICS}, run = newRun({hero: 'dokkaebi', seed: 1}), book = emptyBook();
  for (const l of LEDGER) { assert.ok(pool[l.kind][l.id], keyOf(l)); assert.equal(typeof run.tally[l.of], 'number', `${l.say} is counted`); assert.ok(!isOpen(book, l.kind, l.id)); }
  const {open, secrets} = terms(book);
  assert.ok(open.relics.length >= 18 && open.arms.length >= 4 && open.tals.length >= 4); assert.deepEqual(secrets, ['toad', 'captive', 'foxbead', 'rollbook']);
  assert.deepEqual(known(book, 'hero'), ['dokkaebi', 'haetae']);
  for (const way of Object.keys(WAYS)) assert.ok(open.relics.includes(WAYS[way].chain), `${way} can chain from the first night`);
});
test('counting twice counts once, three lines open in a night at most, and the rest wait', () => {
  const book = emptyBook(), run = nightOf({lamps: 50, chiefs: 6, relics: 30, jumps: 200});
  settle(book, run, {night: 1}); settle(book, run, {night: 1}); const news = settle(book, run, {night: 1, last: true});
  assert.equal(book.count.lamps, 50); assert.equal(run.unlocked.length, 3); assert.deepEqual(news, []); assert.deepEqual(book.fresh, run.unlocked);
  assert.equal(done(book, LEDGER[0]), 5);
  const next = nightOf({}); settle(book, next, {night: 2, last: true}); assert.equal(next.unlocked.length, 3, 'what waited opens the next night');
  assert.ok(nearest(book).every(l => !book.open[keyOf(l)]));
});
test('nobody goes home empty-handed in the first ten nights, and those you meet do not count against the three', () => {
  const book = emptyBook(); for (let night = 1; night <= 10; night++) { const run = nightOf({}); settle(book, run, {night, last: true}); assert.equal(run.unlocked.length, 1); }
  const late = nightOf({}); settle(book, late, {night: 11, last: true}); assert.equal(late.unlocked.length, 0);
  const met = nightOf({shrines: 90, graves: 90, mortar: 90, sotdae: 90}); met.met = Object.keys(MET); settle(book, met, {night: 12, last: true}); assert.equal(met.unlocked.length, 5);
  assert.ok(isOpen(book, 'hero', 'fox') && isOpen(book, 'hero', 'reaper')); assert.deepEqual(terms(book).secrets, ['toad', 'captive']);
});
test('those who played before the ledger keep everyone and everything they had', () => {
  const book = inherit(emptyBook(), {sword: 2, horn: 1, bolt: 3});
  assert.ok(isOpen(book, 'hero', 'rabbit') && isOpen(book, 'hero', 'sangmo') && isOpen(book, 'relic', 'sword') && isOpen(book, 'relic', 'horn')); assert.ok(!isOpen(book, 'relic', 'soul'));
});
test('nothing the ledger still keeps shut turns up in a run', () => {
  const book = emptyBook(), shut = new Set(LEDGER.map(l => l.id));
  for (const hero of ['dokkaebi', 'haetae']) { const {open} = terms(book), run = newRun({hero, seed: 77, open}); play({hero, seed: 77, style: 'run', limit: 200, from: run}); for (const id of [...Object.keys(run.relics), ...run.arms.map(a => a.id), ...run.tals.map(t => t.id)]) assert.ok(!shut.has(id), id); }
});

// ---- putting a run away
test('a run folded small opens again where it was, whatever was going on', () => {
  const look = run => JSON.parse(JSON.stringify({town: run.town, t: run.t, clock: run.clock, level: run.level, coin: run.coin, relics: run.relics, skills: run.skills, tals: run.tals, arms: run.arms.map(a => [a.id, a.lv, !!a.big]), stat: run.stat, all: run.chain.all, stars: run.stars, won: run.won, kills: run.tally.kills, used: run.land.places.filter(p => p !== run.way2).map(p => !!p.used), gate: !!run.way2, boss: run.boss && !run.boss.dead ? run.boss.id : null}));
  const back = run => { const again = thaw(JSON.parse(JSON.stringify(freeze(run)))); assert.ok(again, 'opens'); assert.deepEqual(look(again), look(run)); for (let i = 0; i < 300; i++) { if (again.menu) choose(again, again.menu.kind === 'win' ? 1 : 0); if (again.menu?.kind === 'road' || again.menu?.kind === 'peddler') choose(again, null); again.hero.hp = again.stat.hp; step(again, still); } assert.ok(Number.isFinite(again.hero.x)); return again; };
  for (const hero of Object.keys(HEROES)) { const run = newRun({hero, seed: 31}); play({hero, seed: 31, style: 'run', limit: 150, from: run}); if (!run.over) back(run); }
  const lord = newRun({hero: 'rabbit', seed: 6}); lord.t = 300; lord.called = 3; wear(lord, 'jji'); summon(lord, lord.hero.x + 300, lord.hero.y); back(lord);
  fell(lord, r => r.beaten); clear(lord); assert.ok(lord.way2); back(lord);
  // In the gate with one of two stars spent: the other is still owed and neither is counted twice.
  lord.t = STAR - 125; for (let i = 0; i < 120 && lord.menu?.kind !== 'road'; i++) { clear(lord); lord.hero.x = lord.way2.x; lord.hero.y = lord.way2.y + 60; lord.hero.safe = 9; step(lord, still); }
  choose(lord, 0); const again = thaw(JSON.parse(JSON.stringify(freeze(lord)))); step(again, still);
  assert.equal(again.menu?.kind, 'road'); assert.equal(again.menu.left, 1); assert.equal(again.stars, 2); assert.deepEqual(told(freeze(lord)), {hero: 'rabbit', town: 0, t: lord.t, won: false});
});
test('a torn or foreign paper opens nothing instead of breaking', () => {
  const run = newRun({hero: 'dokkaebi', seed: 2}), kept = JSON.parse(JSON.stringify(freeze(run)));
  for (const bad of [null, {}, {v: 99}, {...kept, v: 0}, {...kept, hero: {kind: 'nobody'}}, {...kept, spots: [1]}, {...kept, arms: null}]) assert.equal(thaw(bad), null);
  run.over = {won: false}; assert.equal(freeze(run), null);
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
  for (const kind of Object.keys(FOES)) if (kind !== 'thief') for (let dir = 0; dir < 5; dir++) assert.ok(sheets.table.f[`${kind}/0-${dir}`], `${kind} 0-${dir}`);
  for (const name of ['thief/0-0', 'thiefbite/0-0', 'thiefbite/1-0', 'thiefrock/0-0', 'thiefrock/1-0', 'thiefwind/0-0', 'thiefwind/1-0', 'drake/4-0']) assert.ok(sheets.table.f[name], name);
  for (const id of Object.keys(TALS)) assert.ok(existsSync(new URL(`../public/art/fresh/i/tal-${id}.webp`, import.meta.url)), `no mask ${id}`);
});

test('every letter the screen writes with a brush has its outline', () => {
  const words = JSON.parse(readFileSync(new URL('../public/art/fresh/words.json', import.meta.url))), list = execFileSync(process.execPath, [fileURLToPath(new URL('./cook/words.mjs', import.meta.url))], {encoding: 'utf8'});
  for (const c of new Set(list.replace(/\s/g, ''))) assert.ok(words[c]?.[1], `no brushwork for ${c}`);
});

// Long nights, one to a thread, so that the slowest of them is all there is to wait for.
const night = hero => new Promise((done, fail) => {
  const code = `import {parentPort} from 'node:worker_threads'; import {play} from ${JSON.stringify(new URL('./fresh-bots.mjs', import.meta.url).href)}; parentPort.postMessage(play({hero: '${hero}', seed: 303, style: 'run', limit: 900}));`;
  new Worker(new URL(`data:text/javascript,${encodeURIComponent(code)}`)).once('message', done).once('error', fail);
});
test('whole nights end without a broken number for every hero', async () => {
  const heroes = Object.keys(HEROES), nights = await Promise.all(heroes.map(night));
  nights.forEach((n, i) => {
    assert.ok(n.t > 30 && n.t <= 901, `${heroes[i]} ${n.t}s`);
    assert.ok(n.kills > 20 && Number.isFinite(n.own), heroes[i]);
  });
});
