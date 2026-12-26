import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {bill, boxPrice, choose, FOES, hatch, hurt, NIGHT, newRun, offers, OPENS, RUN, step, tune, wound} from '../src/fresh/rules/run.js';
import {QUARTERS, raise, ZONES} from '../src/fresh/rules/land.js';
import {ARMS, HUES, PAIRS, RELICS, RIPE, SKILLS} from '../src/fresh/rules/goods.js';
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

test('three of a colour soaks in, and two soaked colours feed each other', () => {
  const run = newRun({hero: 'dokkaebi', seed: 2});
  run.relics.flint = 3;
  tune(run);
  assert.deepEqual(run.pairs, []);
  run.relics.sandals = 3;
  tune(run);
  assert.deepEqual(run.pairs, ['clod']);
});

// Stands a hero in a crowd that keeps coming, with the first weapon grown or not.
function crowded(hero, grown, seconds = 12) {
  const run = newRun({hero, seed: 21});
  run.t = 200;
  run.relics[{gold: 'sandals', blue: 'peach', white: 'dagger', black: 'inkstone'}[run.arms[0].hue]] = 3;
  tune(run);
  if (grown) { run.arms[0].lv = RIPE; const at = offers(run).findIndex(o => o.kind === 'grow'); run.menu = {kind: 'level', options: offers(run)}; choose(run, at); }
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
  run.relics.dagger = 3;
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

test('high spirits spread a ring round a hero who stops, and walking off folds it again', () => {
  const run = newRun({hero: 'dokkaebi', seed: 6}), hold = () => { clear(run); run.pace = 90; run.hero.hp = 99; };
  for (let i = 0; i < 120; i++) { hold(); step(run, still); }
  const open = run.ground;
  for (let i = 0; i < 60; i++) { hold(); step(run, {x: 1, y: 0}); }
  assert.ok(open > 0.9, `opened to ${open}`);
  assert.ok(run.ground < 0.1, `still ${run.ground} open while running`);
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
    assert.ok(item.name && item.line, id);
    assert.ok(existsSync(new URL(`../public/art/fresh/i/${id}.webp`, import.meta.url)), `no picture for ${id}`);
  }
  for (const pair of Object.values(PAIRS)) for (const hue of pair.of) assert.ok(HUES[hue]);
});

test('every hero and foe frame the stage asks for is on its sheet', () => {
  const sheets = JSON.parse(readFileSync(new URL('../public/art/fresh/sheets.json', import.meta.url)));
  for (const hero of Object.keys(HEROES)) for (let frame = 0; frame < 8; frame++) for (let dir = 0; dir < 8; dir++) assert.ok(sheets[hero].f[`${frame}-${dir}`], `${hero} ${frame}-${dir}`);
  for (const kind of Object.keys(FOES)) if (kind !== 'serpent') for (let dir = 0; dir < 5; dir++) assert.ok(sheets.table.f[`${kind}/0-${dir}`], `${kind} 0-${dir}`);
});

test('every brushed word the screen asks for has its outline', () => {
  const words = JSON.parse(readFileSync(new URL('../public/art/fresh/words.json', import.meta.url))), ui = readFileSync(new URL('../src/fresh/ui.js', import.meta.url), 'utf8');
  const asked = [...ui.matchAll(/brush\('([^']+)'\)/g)].flatMap(m => m[1].split(' '));
  const named = [...Object.values(RELICS), ...Object.values(SKILLS), ...Object.values(ARMS), ...Object.values(PAIRS)].map(o => o.name).concat(Object.keys(HEROES).map(hero => newRun({hero, seed: 1}).arms[0]).flatMap(a => [a.name, a.grown.name]), Object.values(HEROES).map(h => h.name)).flatMap(n => n.split(' '));
  for (const word of new Set([...asked, ...named])) assert.ok(words[word], `no brushwork for ${word}`);
});

test('whole nights end without a broken number for every hero', () => {
  for (const hero of Object.keys(HEROES)) {
    const night = play({hero, seed: 303, style: 'run'});
    assert.ok(night.t > 30 && night.t <= NIGHT + 61, `${hero} ${night.t}s`);
    assert.ok(night.kills > 20 && Number.isFinite(night.own), hero);
  }
});
