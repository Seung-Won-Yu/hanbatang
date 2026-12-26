import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {bill, choose, FOES, hatch, NIGHT, newRun, step, tune} from '../src/fresh/rules/run.js';
import {ARMS, BLENDS, FOODS, RECIPES, TASTES} from '../src/fresh/rules/pantry.js';
import {HEROES} from '../src/fresh/rules/heroes.js';
import {play} from './fresh-bots.mjs';

const still = {x: 0, y: 0}, clear = run => { run.menu = null; run.queue.length = 0; run.foes.length = 0; };
// Runs with nobody else on the table, so one rule can be read at a time.
function alone(hero, seconds, drive, seed = 5) {
  const run = newRun({hero, seed}), seen = {};
  for (let i = 0; i < seconds * 60 && !run.over; i++) { clear(run); step(run, drive(i, run)); for (const e of run.events) (seen[e.t] ??= []).push(e); run.events.length = 0; }
  return {run, seen};
}

test('the same seed lays the same table and plays the same night', () => {
  const a = play({hero: 'chik', seed: 11, style: 'run', limit: 40}), b = play({hero: 'chik', seed: 11, style: 'run', limit: 40});
  assert.deepEqual(a, b);
  assert.notEqual(newRun({hero: 'chik', seed: 1}).hero.x, newRun({hero: 'chik', seed: 2}).hero.x);
});

test('every hero starts with finite numbers, so the first picture can be drawn before the first step', () => {
  for (const hero of Object.keys(HEROES)) for (const [key, value] of Object.entries(newRun({hero, seed: 3}).hero)) assert.ok(value !== undefined && !Number.isNaN(value), `${hero}.${key}`);
});

test('jumping again just after landing keeps building speed', () => {
  const walk = alone('chik', 3, () => ({x: 1, y: 0})), hop = alone('chik', 3, (i, r) => ({x: 1, y: 0, tap: !r.hero.air}));
  assert.ok(hop.run.tally.hops >= 3);
  assert.ok(hop.run.tally.top > walk.run.tally.top * 1.2, `${hop.run.tally.top} against ${walk.run.tally.top}`);
});

test('chik fills up by moving and bursts on a landing, never while standing still', () => {
  assert.equal(alone('chik', 8, () => still).run.tally.bursts, 0);
  assert.ok(alone('chik', 12, (i, r) => ({x: Math.cos(i / 40), y: Math.sin(i / 40), tap: !r.hero.air})).run.tally.bursts >= 1);
});

test('jjuk closes a ring by running round, and what is ringed or stuck is caught', () => {
  const run = newRun({hero: 'jjuk', seed: 7});
  let caught = 0, rings = 0;
  for (let i = 0; i < 600; i++) {
    run.menu = null; run.queue.length = 0; run.hero.hp = 100;
    if (i % 60 === 0) hatch(run, 'mold', run.hero.x + 40, run.hero.y + 60);
    step(run, {x: Math.cos(i / 30), y: Math.sin(i / 30)});
    for (const e of run.events) if (e.t === 'lasso') { rings++; caught += e.n; }
    run.events.length = 0;
  }
  assert.ok(rings >= 2 && caught >= 1, `${rings} rings, ${caught} caught`);
});

test('peong cannot stay up for ever', () => {
  const run = newRun({hero: 'peong', seed: 5});
  let up = 0, most = 0;
  for (let i = 0; i < 1200; i++) { clear(run); run.hero.jumps = run.hero.air && (run.hero.hops || 0) < 3 ? 1 : run.hero.jumps; step(run, {x: 1, y: 0, tap: run.hero.vz < 0}); up = run.hero.air ? up + 1 : 0; most = Math.max(most, up); run.events.length = 0; }
  assert.ok(most < 60 * 6, `${most / 60}s in the air`);
});

test('three of a taste soaks in, and two soaked tastes blend', () => {
  const run = newRun({hero: 'chik', seed: 2});
  run.foods.gochu = 3;
  tune(run);
  assert.deepEqual(run.blends, []);
  run.foods.sea = 3;
  tune(run);
  assert.deepEqual(run.blends, ['eol']);
});

test('the cloche opens the cake, three tiers fall in turn, and that wins the night', () => {
  const run = newRun({hero: 'chik', seed: 9}), lid = run.land.places.find(p => p.kind === 'cloche');
  run.hero.x = lid.x; run.hero.y = lid.y + 110;
  let tiers = 0;
  for (let i = 0; i < 6000 && !run.over; i++) { run.hero.hp = 1e4; if (run.menu) { choose(run, 0); continue; } step(run, still); tiers += run.events.filter(e => e.t === 'tier').length; run.events.length = 0; if (run.boss) for (const arm of run.arms) { arm.dmg = 200; arm.size = 2; } }
  assert.equal(tiers, 2);
  assert.equal(run.over?.won, true);
  assert.ok(bill(run) > 0);
});

test('every choice offered on a night has a picture, a name and a line', () => {
  for (const [id, item] of Object.entries({...FOODS, ...RECIPES, ...ARMS})) {
    assert.ok(item.name && item.line, id);
    assert.ok(existsSync(new URL(`../public/art/fresh/i/${id}.webp`, import.meta.url)), `no picture for ${id}`);
  }
  for (const blend of Object.values(BLENDS)) for (const taste of blend.of) assert.ok(TASTES[taste]);
});

test('every hero and foe frame the stage asks for is on its sheet', () => {
  const sheets = JSON.parse(readFileSync(new URL('../public/art/fresh/sheets.json', import.meta.url)));
  for (const hero of Object.keys(HEROES)) for (let frame = 0; frame < 8; frame++) for (let dir = 0; dir < 8; dir++) assert.ok(sheets[hero].f[`${frame}-${dir}`], `${hero} ${frame}-${dir}`);
  for (const kind of Object.keys(FOES)) if (kind !== 'cake') for (let dir = 0; dir < 5; dir++) assert.ok(sheets.table.f[`${kind}/0-${dir}`], `${kind} 0-${dir}`);
});

test('whole nights end without a broken number for every hero', () => {
  for (const hero of Object.keys(HEROES)) {
    const night = play({hero, seed: 303, style: 'run'});
    assert.ok(night.t > 30 && night.t <= NIGHT + 61, `${hero} ${night.t}s`);
    assert.ok(night.kills > 20 && Number.isFinite(night.own), hero);
  }
});
