import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {Worker} from 'node:worker_threads';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {affords, askPrice, boxPrice, called, choose, closest, deal, FOES, hatch, hurt, near, seen, NIGHT, newRun, offers, OPENS, RUN, step, sweep, tune, wound, waiting} from '../src/fresh/rules/run.js';
import {raise} from '../src/fresh/rules/land.js';
import {CHIEFS, STAR, TOWNS, ZONES} from '../src/fresh/rules/towns.js';
import {foretell, ROOM, within} from '../src/fresh/rules/signs.js';
import {again as rouse, left, summon} from '../src/fresh/rules/lords.js';
import {inscribe, leap, readOut, shielded, stoneyard} from '../src/fresh/rules/hero.js';
import {accept} from '../src/fresh/rules/cards.js';
import {chief, chiefHp, chills, mourners} from '../src/fresh/rules/chiefs.js';
import {bite, blow, edge as brink, limit, spawner, stepFoes, toughness} from '../src/fresh/rules/foes.js';
import {arrive} from '../src/fresh/rules/road.js';
import {stepLinks} from '../src/fresh/rules/chain.js';
import {TALS, wear} from '../src/fresh/rules/masks.js';
import {about as told, freeze, thaw} from '../src/fresh/rules/keep.js';
import {done, emptyBook, inherit, isOpen, keyOf, LEDGER, known, MET, nearest, settle, terms} from '../src/fresh/rules/ledger.js';
import {ARMS, awe, brace, BURST, credit, FIRST, FOLDS, links, mending, MOST, NAMES, NEXT, onward, RELICS, rest, RIPE, SKILLS, ward, VOWS, WAYS} from '../src/fresh/rules/goods.js';
import {HEROES} from '../src/fresh/rules/heroes.js';
import {ease} from '../src/fresh/ease.js';
import {edge} from '../src/fresh/ui/edge.js';
import {ripe, turns} from '../src/fresh/ui/turns.js';
import {load, save} from '../src/fresh/save.js';
import {fit, follow, lens, settle as centre, Y} from '../src/fresh/view/lens.js';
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

test('grown up and let go of, every hero comes to rest and keeps the spot', () => {
  for (const hero of Object.keys(HEROES)) for (const seed of [3, 7, 11]) {
    const run = newRun({hero, seed}), h = run.hero; Object.assign(run.arms[0], {lv: 5, big: true}); run.level = 20; tune(run);
    const go = (n, to) => { for (let i = 0; i < n; i++) { clear(run); run.spawn = 9; h.hp = 99; step(run, typeof to === 'function' ? to() : to); run.events.length = 0; } };
    go(480, () => ({x: 1, y: 0.2, tap: !h.air})); go(150, still);
    const {x, y} = h; let far = 0;
    for (let i = 0; i < 600; i++) { go(1, still); far = Math.max(far, Math.hypot(h.x - x, h.y - y)); }
    assert.ok(far < 24, `${hero} ${seed} wandered ${far | 0}`); assert.ok(run.still > 5, `${hero} ${seed} never counted as standing`);
  }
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
  const flat = meet(RUN * 0.98); assert.ok(flat.lost <= 0 && flat.back, 'a run flat out is enough');
  const fast = meet(420), slow = meet(0);
  assert.ok(fast.lost <= 0 && fast.worn > 0.03 && fast.back && !fast.left, JSON.stringify(fast));
  assert.ok(slow.lost > 5 && !slow.back, JSON.stringify(slow));
});
test('only a haetae is shielded: young when he runs flat out, grown up when he stands as well', () => {
  const by = (hero, v, big, body = 1) => { const run = newRun({hero, seed: 8}); run.hero.v = v; run.hero.body = body; run.arms[0].big = big; return shielded(run); };
  for (const hero of Object.keys(HEROES)) for (const big of [false, true]) for (const v of [0, 100, RUN, 420]) assert.equal(by(hero, v, big), hero === 'haetae' && (v >= RUN || big && v < 60), `${hero} ${big} ${v}`);
  assert.equal(by('haetae', 420, true, 0.46), false, 'worn down');
});
test('running, the grown haetae breaks what he has left behind him, and nobody is turned again at once', () => {
  const at = (d, v) => { const run = grown('haetae', 0), h = run.hero, sig = run.arms[0], far = stoneyard(run) * d; h.body = 1; const all = [-8, 0, 8].map(y => hatch(run, 'crowd', h.x - far, h.y + y, {hp: 1e6})); for (const f of all) f.stone = 1; h.vx = v; h.v = v; h.safe = 9; h.sinceLand = 9; sig.hold = 0.001; const hp = all[1].hp; step(run, v ? {x: 1, y: 0} : still); return hp - all[1].hp; };
  assert.ok(at(1.4, RUN) > 0); assert.ok(at(1.4, 0) <= 0); assert.ok(at(0.8, 0) > 0); assert.ok(at(2.2, RUN) <= 0);
  const turned = stone => { const run = grown('haetae', 0), h = run.hero; const f = hatch(run, 'crowd', h.x + 60, h.y, {hp: 1e6}); f.stone = stone; h.vx = h.v = RUN; h.safe = 9; h.sinceLand = 9; run.arms[0].hold = 9; step(run, {x: 1, y: 0}); return f.stone > 1; };
  assert.equal(turned(-0.3), false); assert.equal(turned(-0.7), true);
});
test('a haetae of full size still turns whoever he runs into on the flat, and grown up he breaks them without standing still', () => {
  const run1 = (big, speed = 1) => {
    const run = newRun({hero: 'haetae', seed: 8}), h = run.hero, sig = run.arms[0]; clear(run); run.spawn = 99; run.waves = 99; run.greet = 9; sig.cd = 1e9; sig.big = big; h.x = h.y = 2600; let rams = 0, breaks = 0, turned = 0, safe = 0;
    for (let i = 0; i < 240; i++) {
      run.menu = null; run.queue.length = 0; run.spawn = 99; h.body = 1; h.hp = 99; h.safe = 0; h.x = 2600; h.y = 2600; h.air = false; h.z = run.land.height(h.x, h.y); h.vx = RUN * run.stat.speed * speed; h.vy = 0; h.sinceLand = 9; sig.cd = 1e9;
      if (i % 20 === 0) { run.foes.length = 0; for (let k = 0; k < 6; k++) hatch(run, 'crowd', h.x + 24 + k * 9, h.y + (k - 3) * 12, {hid: false, hp: 1e6}); }
      step(run, {x: Math.min(1, speed), y: 0}); safe = Math.max(safe, h.safe); rams += run.foes.filter(f => f.ram > run.t).length; turned = Math.max(turned, run.foes.filter(f => f.stone > 0).length); breaks += run.events.filter(e => e.t === 'shatter').length; run.events.length = 0;
    }
    return {rams, turned, breaks, safe};
  };
  const young = run1(false), old = run1(true), slow = run1(true, 0.6), quick = run1(false, 1.4);
  assert.ok(young.rams > 0 && young.turned > 0 && !young.breaks, JSON.stringify(young)); assert.ok(old.turned > 2 && old.breaks > 0, JSON.stringify(old)); assert.ok(!slow.breaks && !slow.rams, JSON.stringify(slow));
  assert.ok(young.safe <= 0 && quick.safe > 0.2, 'only faster than that does it keep him safe');
});
test('what lies in the gate, and red ground that is still to come, are kept with the run', () => {
  const run = newRun({hero: 'fox', seed: 12}); run.t = 330; run.way2 = run.land.open(2600, 2600); run.spots.push(run.way2); run.hero.x = 2600; run.hero.y = 2660;
  const look = r => { r.queue.length = 0; r.menu = null; r.queue.push({kind: 'road', place: r.way2}); step(r, still); assert.equal(r.menu?.kind, 'road'); return r.menu.options.map(o => o.id); }, again = r => thaw(JSON.parse(JSON.stringify(freeze(r))));
  const three = look(run); choose(run, -1); let back = again(run); back.clock += 3; assert.deepEqual(look(back), three);
  // Put away with the paper still open, and turned round from only afterwards: the same again.
  back = again(back); assert.deepEqual(back.queue[0].options.map(o => o.id), three); step(back, still); choose(back, -1); back = again(back); assert.deepEqual(look(back), three);
  const red = newRun({hero: 'fox', seed: 12}); red.greet = 7; red.waves = 2; red.t = 61.99; clear(red); step(red, still); step(red, still); assert.equal(red.rush?.left, 2);
  // What was put away stays as it was, however far the night has gone on since.
  const away = freeze(red); red.rush.left = 0; assert.equal(away.rush.left, 2); const torn = thaw({...away, rush: {...away.rush, left: 0}}); for (let i = 0; i < 300; i++) { clear(torn); torn.hero.hp = 99; step(torn, still); } assert.equal(torn.rush, null); red.rush.left = 2;
  const open = again(red); let roads = 0; for (let i = 0; i < 300; i++) { clear(open); open.hero.hp = 99; const n = open.signs.length; step(open, still); if (open.signs.length > n) roads++; } assert.equal(roads, 2);
});
test('a name waits for a warning, a warning for nobody, and a word that is out of date is never said', () => {
  let t = 0, due = [], shown = '', name = ''; const go = ms => { const end = t + ms; for (;;) { due.sort((a, b) => a.at - b.at); if (!due.length || due[0].at > end) break; const d = due.shift(); t = d.at; d.f(); } t = end; };
  const {cry, warn, say, hush, cover} = turns({clear: () => { name = ''; }, word: v => { shown = v; }, now: () => t, later: (f, ms) => { const d = {f, at: t + ms}; due.push(d); return d; }, drop: d => { due = due.filter(x => x !== d); }});
  const up = (n, loud, lasts) => cry(() => { name = n; }, 2700, {loud, lasts});
  say('a'); assert.equal(shown, 'a'); up('place'); assert.deepEqual([name, shown], ['place', '']); say('b'); say('c'); assert.equal(shown, ''); go(2700); assert.deepEqual([name, shown], ['', 'c']); go(3000); assert.equal(shown, '');
  up('place'); say('old'); warn('fire'); assert.deepEqual([name, shown], ['', 'fire']); up('leader'); say('later'); assert.deepEqual([name, shown], ['', 'fire']); go(1800); assert.deepEqual([name, shown], ['leader', '']); go(2700); assert.deepEqual([name, shown], ['', 'later']); go(9000); up('x'); go(2700); assert.equal(shown, '');
  warn('fire'); up('won', true); assert.deepEqual([name, shown], ['won', '']); warn('fire'); up('place'); say('z'); hush(); assert.deepEqual([name, shown, due.length], ['', '', 0], 'nothing is left to come');
  // Hushed with something of each kind still waiting: what comes next brings none of it back.
  for (const wait of [() => { up('n'); say('old'); }, () => { warn('fire'); up('old'); }, () => { warn('fire'); say('old'); }, () => { cover(true); warn('old'); up('old'); say('old'); }]) {
    wait(); hush(); cover(false); assert.deepEqual([name, shown, due.length], ['', '', 0]); up('new'); go(2700); assert.deepEqual([name, shown], ['', '']); hush();
  }
  up('place'); say('old'); warn('fire'); go(3100); assert.deepEqual([name, shown], ['', ''], 'what a warning pushed aside is out of date'); hush();
  say('a'); go(2000); say('b'); go(2000); assert.equal(shown, 'b', 'each word has its own three seconds'); hush();
  warn('one'); go(1000); warn('two'); go(1000); up('place'); assert.deepEqual([name, shown], ['', 'two']); go(800); assert.equal(name, 'place'); hush();
  // A lord falls and in the same breath the water comes: the warning first, and then that he fell. A place run through meanwhile is not worth going back to.
  up('won', true); warn('water'); assert.deepEqual([name, shown], ['', 'water']); go(1800); assert.deepEqual([name, shown], ['won', '']); go(2700); assert.equal(name, ''); up('won', true); go(2000); warn('water'); go(1800); assert.equal(name, '', 'he had been read'); hush();
  up('place'); warn('fire'); go(1800); assert.equal(name, ''); up('leader', false, true); warn('fire'); go(1800); assert.equal(name, 'leader'); hush();
  // Two leaders at once, and a chain that catches over the name of a village: both are heard, the louder one first.
  up('one', false, true); up('two', false, true); assert.equal(name, 'two'); go(2700); assert.equal(name, 'one'); go(2700); assert.equal(name, ''); up('village', false, true); up('burst', true); assert.equal(name, 'burst'); go(2700); assert.equal(name, 'village'); hush();
  up('burst', true); up('leader', false, true); up('place'); up('lord', true); assert.equal(name, 'lord'); go(2700); assert.equal(name, 'burst'); go(2700); assert.equal(name, 'leader', 'a place does not take his seat'); hush();
  for (const n of ['a', 'b', 'c']) up(n, true); assert.equal(name, 'c'); go(2700); assert.equal(name, 'b'); go(2700); assert.equal(name, '', 'of those pushed aside only the last comes back'); hush();
});
test('the water waits until a fallen lord has had his moment', () => {
  const run = newRun({hero: 'fox', seed: 7, town: 1}); run.t = 300; run.waves = 6; run.beaten = {t: 299.9, x: run.hero.x, y: run.hero.y}; run.after = 0;
  const seen = []; for (let i = 0; i < 60 * 6; i++) { run.hero.hp = run.stat.hp; run.menu = null; run.queue.length = 0; step(run, still); for (const e of run.events) if (e.t === 'rush') seen.push(run.t); run.events.length = 0; }
  assert.equal(seen.length, 1); assert.ok(seen[0] > 303.8, `came at ${seen[0]}`);
});
test('a chain that catches behind a paper is told when the paper has gone, once, and before the village it led to', () => {
  const run = {menu: {}, events: [{t: 'coin'}, {t: 'burst', fold: 1}, {t: 'gold'}]}, kinds = () => ripe(run).map(e => e.t);
  assert.deepEqual(kinds(), ['coin', 'gold']); assert.deepEqual(kinds(), []); run.events.push({t: 'town'}); run.menu = null; assert.deepEqual(kinds(), ['burst', 'town']); assert.deepEqual(kinds(), []); assert.equal(run.events.length, 0);
});
test('what a paper covered is said from its start once the paper has gone', () => {
  let t = 0, due = [], shown = '', name = ''; const go = ms => { const end = t + ms; for (;;) { due.sort((a, b) => a.at - b.at); if (!due.length || due[0].at > end) break; const d = due.shift(); t = d.at; d.f(); } t = end; };
  const {cry, warn, say, hush, cover} = turns({clear: () => { name = ''; }, word: v => { shown = v; }, now: () => t, later: (f, ms) => { const d = {f, at: t + ms}; due.push(d); return d; }, drop: d => { due = due.filter(x => x !== d); }});
  const up = (n, loud, lasts) => cry(() => { name = n; }, 1900, {loud, lasts}), paper = (ms, f = () => {}) => { cover(true); assert.deepEqual([name, shown, due.length], ['', '', 0]); f(); go(ms); assert.deepEqual([name, shown], ['', '']); cover(false); };
  up('burst', true); paper(60000); assert.equal(name, 'burst'); go(1800); assert.equal(name, 'burst'); go(100); assert.equal(name, '');
  up('burst', true); go(1500); paper(500); assert.equal(name, '', 'what had been read is not said twice');
  warn('fire'); paper(5000); assert.equal(shown, 'fire'); up('place'); assert.equal(name, ''); go(1800); assert.equal(name, 'place'); hush();
  // What came after a warning outlives it, whether the paper fell on it waiting or it came under the paper.
  warn('fire'); say('mask'); go(500); paper(5000); assert.equal(shown, 'fire'); go(1800); assert.equal(shown, 'mask'); hush();
  paper(10, () => { say('old'); warn('fire'); say('mask'); }); assert.equal(shown, 'fire'); go(1800); assert.equal(shown, 'mask'); hush();
  // A chain that caught in the gate is named first, and then the village.
  hush(); up('burst', true); up('place'); assert.equal(name, 'burst'); go(1900); assert.equal(name, 'place'); up('leader'); assert.equal(name, 'leader'); up('lord', true); up('won', true); assert.equal(name, 'won'); hush();
  up('burst', true); up('village', false, true); go(300); paper(900); assert.equal(name, 'burst'); go(1900); assert.equal(name, 'village', 'one does not push the other out'); hush();
  // A warning that has had its time is not raised again by the next paper, and neither is one a name took over from.
  warn('fire'); go(1800); paper(100); assert.deepEqual([name, shown, due.length], ['', '', 0]); warn('fire'); up('won', true); go(1900); paper(100); assert.deepEqual([name, shown], ['', '']);
  warn('fire'); up('won', true); go(100); paper(100); assert.deepEqual([name, shown], ['won', '']); hush();
  warn('fire'); go(900); cover(true); cover(false); up('place'); assert.equal(name, ''); hush(); warn('fire'); go(100); cover(true); hush(); cover(false); up('place'); assert.equal(name, 'place', 'nothing keeps a name waiting once a warning is gone'); hush();
  say('a'); paper(5000); assert.equal(shown, 'a'); hush(); say('a'); go(2500); paper(10); assert.equal(shown, ''); hush();
  paper(10, () => { up('burst', true); up('leader'); say('x'); }); assert.equal(name, 'burst'); go(1900); assert.equal(name, 'leader'); go(1900); assert.deepEqual([name, shown], ['', 'x']); hush();
  paper(10, () => { up('burst', true); warn('fire'); }); assert.deepEqual([name, shown], ['', 'fire']); go(1800); assert.equal(name, 'burst'); hush();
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
    assert.ok(seen.some(e => e.kind === chain) && seen.every(e => [chain, 'haetae'].includes(e.kind) && Number.isFinite(e.x) && Number.isFinite(e.y) && e.r > 0), chain);
  }
  assert.ok(chained('bolt', 30).seen.find(e => e.kind === 'bolt').off > 150, 'lightning starts at the far side');
  assert.ok(chained('thorn', 30).seen.find(e => e.kind === 'thorn').off < 60, 'thorns start with the nearest');
});

test('a share of every chain goes the hero\'s own way, half of it once the first weapon is grown', () => {
  for (const kind of Object.keys(HEROES)) {
    const run = has({bolt: 9, rope: 9}, newRun({hero: kind, seed: 5})), part = () => run.chain.kinds.find(k => k.id === kind).v / run.chain.kinds.reduce((a, k) => a + k.v, 0);
    assert.ok(Math.abs(part() - 1 / 3) < 1e-9, kind);
    run.arms[0].big = true; tune(run);
    assert.ok(Math.abs(part() - 1 / 2) < 1e-9, kind);
    const h = run.hero;
    run.arms[0].dmg = 0; run.arms[0].cd = 1e9; run.swat = 10;
    for (let i = 0; i < 90; i++) hatch(run, 'crowd', h.x + (i % 10 - 4.5) * 34, h.y + ((i / 10 | 0) - 4) * 40);
    for (const f of run.foes) f.hp = f.max = 1e6;
    for (let i = 0; i < 20; i++) hurt(run, run.foes[i + 30], 1e9);
    const seen = new Set();
    for (let i = 0; i < 120; i++) { run.menu = null; run.queue.length = 0; run.spawn = 9; h.safe = 9; step(run, still); for (const e of run.events) if (e.t === 'chain') seen.add(e.kind); run.events.length = 0; }
    assert.ok(seen.has(kind) && seen.has('bolt'), `${kind} saw ${[...seen]}`);
  }
  assert.equal(newRun({hero: 'fox', seed: 1}).chain.kinds.length, 0, 'nothing chains before the first treasure that does');
});

test('a chain that is full goes on to double and then to treble, and says so once each', () => {
  const folds = [[{bolt: 2}, 0], [{bolt: 12}, 1], [{bolt: 12, rope: 12}, 1], [{bolt: 14, rope: 14, thorn: 14}, 2], [{bolt: 24, rope: 24, thorn: 24}, 3], [{bolt: 60, rope: 60, thorn: 60}, 3]];
  for (const [relics, fold] of folds) { const run = has(relics); assert.equal(run.chain.fold, fold, JSON.stringify(relics)); assert.ok(run.chain.all <= MOST); }
  const run = newRun({hero: 'dokkaebi', seed: 3}), said = () => { tune(run); const n = run.events.filter(e => e.t === 'burst').map(e => e.fold); run.events.length = 0; return n; };
  run.clock = 200; run.relics = {bolt: 12}; assert.deepEqual(said(), [1]); assert.deepEqual(said(), []);
  run.relics = {bolt: 14, rope: 14, thorn: 14}; assert.deepEqual(said(), [2]);
  run.relics = {bolt: 24, rope: 24, thorn: 24}; assert.deepEqual(said(), [3]); assert.deepEqual(said(), []); assert.equal(run.burst, 200);
  assert.equal(onward(MOST - 0.1), 0); about(onward((MOST + FOLDS[0]) / 2), 0.5); about(onward(FOLDS[0]), 0); assert.equal(onward(FOLDS[1]), 1);
});

test('each time the chain doubles it takes that many more along, and they owe nothing', () => {
  // One link falls due beside forty of them, `gap` apart. Who goes with it, and how many of those start a link of their own?
  const took = (id, fold, gap = 4) => {
    const run = has({rope: 1}, newRun({hero: 'haetae', seed: 12})), h = run.hero;
    run.foes.length = 0; run.arms[0].cd = 99; run.spawn = 99; run.chain.fold = fold;
    for (let i = 0; i < 40; i++) hatch(run, 'crowd', h.x + 90 + i % 8 * gap, h.y + (i >> 3) * gap, {hid: false});
    step(run, still);
    const was = run.tally.kills;
    run.due[id].from.push({x: h.x + 90, y: h.y}); run.due[id].wait = 0; run.chain.kinds = [{id, v: 1}]; run.chain.all = 1;
    stepLinks(run, 1 / 60); run.due[id].wait = 99;
    for (let i = 0; i < 40; i++) stepLinks(run, 1 / 60);
    assert.ok(!run.foes.some(f => !f.dead && (f.tied || f.spent)), `${id} leaves nobody marked`);
    return [run.tally.kills - was, run.due[id].from.length];
  };
  for (const id of ['haetae', 'reaper', 'rope']) {
    const [one, two, three] = [1, 2, 3].map(fold => took(id, fold));
    assert.ok(one[0] >= 1, id); assert.deepEqual([two[0], three[0]], [one[0] * 2, one[0] * 3], `${id} took ${one[0]}, ${two[0]}, ${three[0]}`);
    assert.deepEqual([two[1], three[1]], [one[1], one[1]], `${id}: the ones on top start nothing`);
  }
});
test('each time the chain doubles it reaches further, and they come from two more sides', () => {
  const reach = fold => {
    const run = has({rope: 1}, newRun({hero: 'dokkaebi', seed: 12})), h = run.hero;
    run.foes.length = 0; run.spawn = 99; hatch(run, 'crowd', h.x + 90, h.y, {hid: false}); step(run, still);
    run.fuses.length = 0; run.chain.fold = fold; run.chain.kinds = [{id: 'dokkaebi', v: 1}]; run.due.dokkaebi.from.push({x: h.x, y: h.y}); run.due.dokkaebi.wait = 0;
    stepLinks(run, 1 / 60); return run.fuses[0].r;
  };
  const near = reach(1); about(reach(2) / near, 1.25); about(reach(3) / near, 1.5);
  const sides = fold => { const run = newRun({hero: 'dokkaebi', seed: 7}); run.hero.x = run.hero.y = 2600; run.foes.length = 0; run.waves = 99; run.surge = 1; run.chain.fold = fold; run.spawn = 0; spawner(run, 1 / 60); return new Set(run.foes.map(f => f.pack)).size; };
  assert.deepEqual([0, 1, 2, 3].map(sides), [3, 3, 5, 7]);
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
  const pour = relics => { const run = has(relics); run.t = 200; run.eye = {x: 0, y: 0, dx: 0, dy: 0}; for (let i = 0; i < 300; i++) { run.menu = null; run.queue.length = 0; run.pace = 96; run.hero.hp = 99; run.hero.safe = 9; step(run, still); run.events.length = 0; } return run.foes.length + run.tally.kills; };
  const few = pour({}), many = pour({rope: 30});
  assert.ok(many > few * 1.3, `${many} against ${few}`);
});

test('what guards or saves stops somewhere, however much of it is piled up', () => {
  const run = has({lid: 200, cheoyong: 200, yakgwa: 200, sandals: 200, mapae: 200});
  let hits = 0;
  for (let i = 0; i < 2000; i++) { run.hero.safe = 0; run.hero.hp = 1e6; wound(run, 1, 'crowd'); hits += run.events.some(e => e.t === 'wound') ? 1 : 0; run.events.length = 0; }
  assert.deepEqual([ward, awe, brace, mending, rest].map(f => f(200)), [0.36, 0.32, 0.5, 0.02, 0.03]);
  assert.ok(hits > 1150 && hits < 1410, `${hits} of 2000 came through`);
  assert.ok(run.stat.speed <= HEROES.dokkaebi.speed + 0.5 + 1e-9);
  assert.ok(boxPrice(run) >= boxPrice(newRun({hero: 'dokkaebi', seed: 2})) * 0.5 - 1);
});

test('the ledger writes a name for every critical fall and grows with each book filled', () => {
  const run = has({ledger: 1, dagger: 30});
  for (let i = 0; i < NAMES; i++) { hatch(run, 'crowd', run.hero.x + 150, run.hero.y); hurt(run, run.foes.at(-1), 1e6); }
  assert.ok(run.names >= NAMES);
  clear(run); step(run, still);
  about(run.force, 1.01, 0.002);
});

// Stands a hero in a crowd that keeps coming, with the first weapon grown or not.
function crowded(hero, grown, seconds = 12) {
  const run = newRun({hero, seed: 21});
  run.t = 200; run.dropAt = 1e9;
  if (grown) { run.arms[0].lv = RIPE; run.skills.push({id: run.arms[0].mate, add: 0, lv: 1}); tune(run); const at = offers(run).findIndex(o => o.kind === 'grow'); run.menu = {kind: 'level', options: offers(run)}; choose(run, at); }
  for (let i = 0; i < seconds * 60; i++) {
    run.menu = null; run.queue.length = 0; run.hero.hp = run.stat.hp; run.over = null;
    if (i % 6 === 0) { const a = i * 2.4; hatch(run, 'crowd', run.hero.x + Math.cos(a) * 150, run.hero.y + Math.sin(a) * 150); }
    step(run, still);
    run.events.length = 0;
  }
  return {run, hurt: Object.values(run.tally.dmg).reduce((a, b) => a + b, 0)};
}

test('the crowd falls on the screen and nowhere else, and a leader can be fought from anywhere', () => {
  const run = newRun({hero: 'dokkaebi', seed: 3}), h = run.hero, {eye} = run, at = (kind, dx, dy, more) => { const f = hatch(run, kind, h.x + dx, h.y + dy, {hp: 5, max: 5, ...more}); hurt(run, f, 1e6); return !!f.dead; };
  assert.deepEqual([at('crowd', eye.x + 30, 0), at('crowd', 0, -eye.y - 200), at('crowd', eye.x - 30, 0), at('crowd', 0, eye.y - 200)], [false, false, true, true]);
  assert.ok(at('brute', eye.x + 200, 0, {elite: true, chief: true}));
  // The camera runs ahead of you, and so does what can be hit.
  eye.dx = 80; assert.deepEqual([at('crowd', eye.x + 50, 0), at('crowd', -eye.x + 50, 0)], [true, false]); eye.dx = 0;
  // What stands on higher ground is drawn higher up, so it leaves by the top sooner.
  const {land} = run, up = {x: h.x, y: h.y - eye.y + 60, r: 0}; run.land = {...land, height: (x, y) => (y < h.y - 100 ? 0 : 100)}; assert.ok(seen(run, {...up, y: h.y - eye.y - 60})); run.land = {...land, height: (x, y) => (y < h.y - 100 ? 100 : 0)}; assert.ok(!seen(run, up)); run.land = land;
});

test('nothing you have finds, ties, aims at or writes down a ghost that is still off the screen', () => {
  const run = newRun({hero: 'reaper', seed: 3}), h = run.hero, out = hatch(run, 'crowd', h.x + 260, h.y), found = all => { const got = []; near(run, h.x, h.y, 300, f => got.push(f), all); return got; };
  run.named = []; run.lines = 0; run.foes.length = 0; run.foes.push(out);
  step(run, still); // files everyone into the grid the search reads
  assert.ok(!found().includes(out) && found(true).includes(out)); assert.notEqual(closest(run, h.x, h.y, 420), out);
  inscribe(run, out); assert.equal(run.named.length, 0);
  // A name written on the screen is called wherever its owner has got to.
  out.hid = false; out.hp = 1; inscribe(run, out); out.hid = true; readOut(run, run.arms[0]); assert.ok(out.dead);
});

test('what the rules call on the screen is what the camera shows: running, at the ends of the hill, before a lord, at every size', () => {
  let near = 0;
  for (const [w, tall] of [[360, 640], [390, 844], [844, 390], [1920, 1080]]) for (const [x, y, lord] of [[2600, 2600], [2600, 2600, true], [70, 70], [5130, 2600], [2600, 5130]]) {
    const run = newRun({hero: 'fox', seed: 4, town: 2}), h = run.hero, cam = lens(); h.x = x; h.y = y; h.z = run.land.height(x, y); h.vx = 300; h.vy = 90; h.v = 313;
    if (lord) { run.t = 300; run.called = 3; summon(run, x + 300, y - 260); }
    centre(cam, run); fit(cam, run, w, tall); for (let i = 0; i < 120; i++) follow(cam, run, 1 / 60);
    for (let i = 0; i < 400; i++) {
      const o = {x: x + (run.roll() - 0.5) * w * 2.4, y: y + (run.roll() - 0.5) * tall * 3, r: 0}, px = (o.x - cam.x) * cam.zoom + w / 2, py = (Y(o.y, run.land.height(o.x, o.y)) - cam.y) * cam.zoom + tall / 2, off = Math.min(px, w - px, py, tall - py);
      if (Math.abs(off) < 1) continue; if (off > 0) near++;
      assert.equal(seen(run, o), off > 0, `${w}x${tall} at ${x},${y}: ${px | 0},${py | 0}`);
    }
  }
  assert.ok(near > 500);
  // Lined up on a run it looks ahead, but not as far as it aims, since it is always catching up.
  const run = newRun({hero: 'fox', seed: 4}), h = run.hero, cam = lens(); h.x = 1500; h.y = 2600; centre(cam, run); fit(cam, run, 390, 844); h.vx = h.v = 300; for (let i = 0; i < 180; i++) { h.x += 5; follow(cam, run, 1 / 60); } assert.ok(run.eye.dx > 35 && run.eye.dx < 65, `${run.eye.dx | 0} ahead`);
});

test('a new village starts with nobody in sight, even straight from the far end of the last one', () => {
  for (let seed = 1; seed < 13; seed++) {
    const run = newRun({hero: 'fox', seed}), h = run.hero; h.x = 5000; h.y = 2600; run.surge = 1; run.pace = 96; run.eye = {x: 663, y: 486, dx: -460, dy: 0}; arrive(run, 1);
    assert.deepEqual([run.eye.dx, run.eye.x], [0, 663]); step(run, still); assert.ok(run.foes.every(f => f.elite || f.hid), `seed ${seed}`);
  }
});

test('what is thrown at anyone at all lands on somebody you can see, however few of them there are', () => {
  const run = newRun({hero: 'rabbit', seed: 5}), h = run.hero, a = {...ARMS.syrup, id: 'syrup', lv: 5, dmg: 1, n: 4, size: 1, last: 1, rate: 1, burst: 1, cd: 0}; clear(run); run.spawn = 99; run.arms = [a];
  for (let i = 0; i < 193; i++) hatch(run, 'crowd', h.x + 330, h.y - 40 + i % 9, {hp: 1e9}); const one = hatch(run, 'crowd', h.x - 120, h.y + 90, {hp: 1e9}); run.foes.unshift(run.foes.pop());
  step(run, still); const cans = run.shots.filter(s => s.lob); assert.ok(cans.length >= 4 && cans.every(s => Math.hypot(s.tx - one.x, s.ty - one.y) < 30), cans.map(s => `${s.tx - h.x | 0},${s.ty - h.y | 0}`).join(' '));
});

test('the ribbon, the knot and the way out of the coil keep to the same rule', () => {
  // His ring takes in nobody who is not on the screen.
  const run = newRun({hero: 'sangmo', seed: 7}); let ringed = 0; run.eye = {x: 8, y: 8, dx: 0, dy: 0};
  for (let i = 0; i < 600; i++) { run.menu = null; run.queue.length = 0; run.hero.hp = 100; if (i % 60 === 0) hatch(run, 'crowd', run.hero.x + 40, run.hero.y + 60, {hp: 1e9}); step(run, {x: Math.cos(i / 30), y: Math.sin(i / 30)}); for (const e of run.events) if (e.t === 'lasso') ringed += e.n; run.events.length = 0; }
  assert.equal(ringed, 0);
  // Tied on the screen and dragged off it, a ghost gets away, and is not counted.
  const tie = newRun({hero: 'dokkaebi', seed: 3}), h = tie.hero; tie.relics.rope = 6; tune(tie); clear(tie); tie.spawn = 99; const g = hatch(tie, 'crowd', h.x + 90, h.y, {hp: 1e4, max: 1e4, held: 9}); step(tie, still);
  g.tied = true; tie.fuses.push({id: 'rope', t: 0.03, x: g.x, y: g.y, tied: [g]}); g.x = h.x + 400; const before = tie.tally.linked; for (let i = 0; i < 3; i++) step(tie, still); assert.ok(!g.dead && !tie.fuses.length && tie.tally.linked === before);
  // The crowd stands aside from the only way out of the coil whether you see it or not.
  const shut = newRun({hero: 'fox', seed: 4, town: 2}); shut.t = 300; shut.called = 3; const L = summon(shut, shut.hero.x + 300, shut.hero.y); clear(shut); Object.assign(L, {mode: 'shut', wait: 9, exit: 0, cx: shut.hero.x, cy: shut.hero.y}); shut.eye = {x: 60, y: 60, dx: 0, dy: 0};
  const gate = hatch(shut, 'crowd', L.cx + 165, L.cy + 6, {held: 9, hp: 1e9}); for (let i = 0; i < 20; i++) { shut.menu = null; shut.queue.length = 0; step(shut, still); } assert.ok(gate.hid && Math.abs(gate.y - L.cy) > 40, `${gate.y - L.cy | 0} aside`);
});

test('coins melt whoever stands about the money, before anybody nearer', () => {
  const run = newRun({hero: 'dokkaebi', seed: 3}), h = run.hero; run.relics.coins = 9; tune(run); run.foes.length = 0;
  const rich = [0, 1, 2].map(i => hatch(run, 'crowd', h.x + 130, h.y + i * 14, {hp: 1e4, max: 1e4})), poor = hatch(run, 'crowd', h.x - 90, h.y, {hp: 1e4, max: 1e4});
  run.coins.length = 0; run.coins.push({x: h.x + 130, y: h.y + 8, n: 1, born: 0});
  run.spawn = 99; step(run, still); for (const q of Object.values(run.due)) q.from.length = 0;
  run.due.coins.from.push({x: h.x - 100, y: h.y}); run.due.coins.wait = 0; run.events.length = 0;
  step(run, still);
  const first = run.events.find(e => e.t === 'chain'); assert.ok(Math.abs(first.x - run.coins[0].x) < 1 && rich.some(f => f.dead), `went for ${first.x - h.x | 0}, nearest was ${poor.x - h.x | 0}`);
});

test('they start just past the edge of what you see when you mow them down, and none of them waits out there for good', () => {
  const run = newRun({hero: 'dokkaebi', seed: 7}), h = run.hero; h.x = h.y = 2600; run.surge = 1;
  for (const [w, tall, dx] of [[199, 562, 0], [199, 562, 90], [199, 562, -90], [434, 262, 60]]) { run.eye = {x: w, y: tall, dx, dy: 0}; run.reach = Math.max(500, Math.max(w, tall) + 70); for (let i = 0; i < 200; i++) { const [x, y] = brink(run); assert.ok(!seen(run, {x, y, r: -100}) && seen(run, {x, y, r: -200}), `${x - h.x - dx | 0}, ${y - h.y | 0}`); } }
  run.eye.dx = 0; run.surge = 0;
  // The ring that closes in is out of sight too when it starts, on a phone lying down as well.
  run.foes.length = 0; run.town = 1; run.t = 70; run.waves = 1; spawner(run, 1 / 60); const ring = run.foes.filter(f => f.pack === run.foes.at(-1).pack); assert.ok(ring.length >= 20 && ring.every(f => f.hid));
  // At the end of the hill the camera stays behind, and there is far more of it to see on one side.
  for (const [x, y, w, tall] of [[80, 2600, 662, 486], [80, 80, 662, 486], [80, 80, 883, 648], [2600, 5120, 199, 562], [2600, 2600, 1186, 648]]) {
    h.x = x; h.y = y; h.face = Math.PI; run.surge = 1; run.eye = {x: w, y: tall, dx: Math.max(0, w - 36 - x), dy: y < 600 ? Math.max(0, tall - 47 - y) : Math.min(0, 5247 - tall - y)}; run.reach = Math.max(500, Math.min(760, Math.max(w, tall) + 70));
    for (let i = 0; i < 300; i++) { const [ex, ey] = brink(run, true); assert.ok(!seen(run, {x: ex, y: ey, r: 0}), `in sight ${ex - x | 0},${ey - y | 0} from ${x},${y}`); }
    run.foes.length = 0; run.t = 70; run.waves = 1; spawner(run, 1 / 60); assert.ok(run.foes.filter(f => f.pack === run.foes.at(-1).pack).every(f => f.hid));
    const [ex, ey] = brink(run), far = hatch(run, 'crowd', ex, ey); stepFoes(run, 1 / 60); assert.ok(Math.hypot(far.x - ex, far.y - ey) < 20, 'moved again as soon as it was put there');
  }
  h.x = h.y = 2600; run.surge = 0; run.eye = {x: 199, y: 562, dx: 0, dy: 0}; run.reach = 632;
  const pace = surge => { run.foes.length = 0; run.surge = surge; const f = hatch(run, 'crowd', h.x + 400, h.y); stepFoes(run, 1 / 60); return Math.hypot(f.vx, f.vy); };
  assert.ok(pace(1) > pace(0) * 3);
  // One in five of the drowned stands off to throw: on the screen, not beside it.
  run.foes.length = 0; run.surge = 0; const thrower = hatch(run, 'drowned', h.x + 420, h.y, {id: 5, hp: 1e9});
  for (let i = 0; i < 20 * 60; i++) stepFoes(run, 1 / 60);
  assert.ok(!thrower.hid, `still ${Math.abs(thrower.x - h.x) | 0} off`);
});

test('grown well, he stands in the middle of them on a phone held upright, not in an empty field', () => {
  for (const [x, y] of [[199, 562], [298, 260]]) {
    const run = newRun({hero: 'dokkaebi', seed: 21}), seen = [], h = run.hero;
    run.arms[0].lv = RIPE; run.skills.push({id: run.arms[0].mate, add: 0, lv: 1}); tune(run); { const at = offers(run).findIndex(o => o.kind === 'grow'); run.menu = {kind: 'level', options: offers(run)}; choose(run, at); }
    Object.assign(run.arms[0], {dmg: 9, size: 1.3, burst: 1.5}); run.arms.push({...ARMS.syrup, id: 'syrup', dmg: 19, n: 4, size: 1.3, lv: 5, last: 2, rate: 1, burst: 1, cd: 0, big: true}); run.skills.push({id: 'yard', add: 0.7, lv: 5}); Object.assign(run.relics, {rocket: 6, bolt: 6, coins: 9, thorn: 6}); run.level = 45; run.pace = 90; tune(run); run.t = 230; run.eye = {x, y, dx: 0, dy: 0}; run.reach = 632;
    for (let i = 0; i < 24 * 60; i++) {
      run.menu = null; run.queue.length = 0; h.hp = run.stat.hp; run.over = null; run.t = Math.min(run.t, 235);
      step(run, still); run.events.length = 0;
      if (i > 12 * 60 && i % 20 === 0) seen.push(run.foes.filter(f => !f.dead && Math.abs(f.x - h.x) < x && Math.abs(f.y - h.y) < y).length);
    }
    seen.sort((a, b) => a - b);
    assert.ok(seen[seen.length >> 1] >= 60, `${seen[seen.length >> 1]} in sight on ${x}x${y}`);
    assert.ok(run.pace / 3 > 60, `only ${run.pace / 3 | 0} a second`);
  }
});

test('a ripe weapon always offers its last form, and an unripe one never does', () => {
  const run = newRun({hero: 'rabbit', seed: 4});
  for (let i = 0; i < 40; i++) assert.ok(!offers(run).some(o => o.kind === 'grow'));
  run.arms[0].lv = RIPE;
  for (let i = 0; i < 40; i++) assert.ok(!offers(run).some(o => o.kind === 'grow'), 'not without its skill');
  run.skills.push({id: run.arms[0].mate, add: 0.1, lv: 1});
  tune(run);
  for (let i = 0; i < 40; i++) assert.ok(!offers(run).some(o => o.kind === 'grow'), 'not before the first leader has come and gone');
  run.arms.push({...ARMS.kite, id: 'kite', lv: 2});
  assert.equal(waiting(run), run.arms[0]);
  for (let i = 0; i < 40; i++) assert.ok(offers(run).some(o => o.id === 'kite' || o.id === ARMS.kite.mate), 'meanwhile the next weapon has its place kept');
  run.arms.pop();
  const later = newRun({hero: 'rabbit', seed: 4});
  Object.assign(later.arms[0], {lv: RIPE}); later.skills.push({id: later.arms[0].mate, add: 0.1, lv: 1}); later.t = 140;
  assert.equal(offers(later)[0].kind, 'grow', 'nor held back from whoever could not beat him');
  run.tals.push({id: 'jji'});
  for (let i = 0; i < 40; i++) { const o = offers(run); assert.equal(o[0].kind, 'grow'); assert.equal(o.filter(p => p.id === run.arms[0].id).length, 1); }
});

test('grown up, every hero does more standing still than before growing up', () => {
  for (const hero of Object.keys(HEROES)) {
    const small = crowded(hero, false), big = crowded(hero, true);
    assert.equal(big.run.arms[0].big, true, hero);
    assert.ok(big.hurt > small.hurt * 1.3, `${hero}: ${Math.round(big.hurt)} grown against ${Math.round(small.hurt)}`);
  }
});

test('until they have grown, nobody lasts by standing still', () => {
  for (const hero of Object.keys(HEROES)) {
    const ends = [1, 2, 3, 4, 5].map(seed => {
      const run = newRun({hero, seed});
      while (!run.over && run.t < 180) { if (run.menu) choose(run, 0); else step(run, {x: 0, y: 0}); run.events.length = 0; }
      return Math.round(run.t);
    }).sort((a, b) => a - b);
    assert.ok(ends[2] < 130, `${hero} stood until ${ends.join(', ')}`);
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

test('treasures of standing work while a hero holds still, and last three times as long as they stood', () => {
  const run = has({brazier: 2, straw: 2, post: 1}), hold = () => { clear(run); run.hero.hp = 99; run.spawn = 9; }, round = i => ({x: Math.cos(i / 50), y: Math.sin(i / 50)});
  for (let i = 0; i < 660; i++) { hold(); step(run, still); }
  about(run.brisk, 1.3, 1e-6); about(run.wide, 1.3, 1e-6); about(run.force, 1.2, 0.004); assert.equal(run.stood, 1);
  const taken = () => { run.hero.hp = 90; run.hero.safe = 0; wound(run, 10, 'x'); return 90 - run.hero.hp; }, tough = run.stat.tough;
  about(taken(), 10 * tough * 0.92, 0.01);
  for (let i = 0; i < 60; i++) { hold(); step(run, {x: 1, y: 0}); }
  about(run.brisk, 1.3, 1e-6); assert.equal(run.stood, 0, 'the mat itself stays behind');
  for (let i = 0; i < 540; i++) { hold(); step(run, round(i)); }
  about(run.brisk, 1.3, 1e-6); about(run.root, 6.67, 0.3);
  for (let i = 0; i < 1260; i++) { hold(); step(run, round(i)); }
  assert.deepEqual([run.brisk, run.wide, run.force, run.root], [1, 1, 1, 0]); about(taken(), 10 * tough, 0.01);
  // The mat rests you while you are on it, and the gentleman's mask holds you up once you have stood your two seconds.
  const rest = to => { clear(run); run.spawn = 9; run.hero.hp = 50; for (let i = 0; i < 60; i++) { clear(run); run.spawn = 9; step(run, to); } return run.hero.hp - 50; };
  assert.ok(rest({x: 1, y: 0}) < 0.01); assert.ok(rest(still) > run.stat.hp * 0.003);
  wear(run, 'yangban'); run.spree = 0; for (let i = 0; i < 240; i++) { hold(); step(run, still); }
  about(run.brisk, 1.3 * 1.5, 1e-6); assert.ok(taken() < 10 * tough * 0.7);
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

test('the rope goes round whoever stands, and small ghosts wade while leaders do not', () => {
  const run = has({rope: 1}), h = run.hero, pace = (kind, still_) => {
    clear(run); if (kind === 'crowd') hatch(run, 'crowd', h.x + 110, h.y); else chief(run, 'brute', h.x + 110, h.y);
    const f = run.foes.at(-1); f.hp = f.max = 1e9; f.slow = f.held = 0; run.cord = still_ ? 148 : 0; const x = f.x; run.stood = still_ ? 1 : 0; run.still = still_ ? 9 : 0; stepFoes(run, 1 / 60); return Math.abs(f.x - x);
  };
  for (let i = 0; i < 90; i++) { clear(run); run.spawn = 9; step(run, still); }
  assert.ok(run.cord > 140); assert.ok(pace('crowd', true) < pace('crowd', false) * 0.6);
  assert.ok(pace('brute', false) > 0); about(pace('brute', true), pace('brute', false), 1e-6);
  for (let i = 0; i < 90; i++) { clear(run); run.spawn = 9; step(run, {x: 1, y: 0}); }
  assert.equal(run.cord, 0, 'it is not there for whoever runs');
  // Water is thrown at whoever is out in the open, and not over the rope.
  const thrown = cord => { clear(run); run.signs.length = 0; run.thrown = 0; for (let i = 0; i < 6; i++) { hatch(run, 'drowned', h.x + 300, h.y + i * 9); run.foes.at(-1).wait = 0; } run.cord = cord; stepFoes(run, 1 / 60); return run.signs.length; };
  assert.ok(thrown(0) > 0); assert.equal(thrown(148), 0);
});

test('a grown dokkaebi comes to rest where he lands once you let go, however fast he fills', () => {
  for (let seed = 1; seed <= 6; seed++) {
    const run = newRun({hero: 'dokkaebi', seed}), h = run.hero, go = (i, n) => { for (let k = 0; k < n; k++) { clear(run); run.spawn = 9; run.queue.length = 0; run.menu = null; h.safe = 9; h.vigor = 1; step(run, i); } };
    run.arms[0].big = true; go({x: Math.cos(seed), y: Math.sin(seed)}, 200 + seed * 7); go(still, 66);
    const {x, y} = h; go(still, 120);
    assert.ok(Math.hypot(h.x - x, h.y - y) < 12, `went ${Math.hypot(h.x - x, h.y - y)}`);
    assert.ok(run.still > 1.5);
    // Only once let go: a thumb between two directions keeps the pace, and so does whoever still pushes.
    for (const gap of [0, 5]) {
      const on = {x: 1, y: 0}; go(on, 60); leap(run, 1); go(on, 8);
      let off = 0; run.events.length = 0;
      for (let k = 0; k < 90 && !run.events.some(e => e.t === 'land'); k++) { const soon = h.vz < 0 && h.z - run.land.height(h.x, h.y) + h.vz * gap / 60 < 0; run.events.length = 0; go(gap && soon ? still : on, 1); if (gap && soon) off++; }
      assert.ok(Math.hypot(h.vx, h.vy) > 200, `${off} frames without a hand left ${Math.hypot(h.vx, h.vy)}`);
    }
  }
  // And until he is grown, letting go in the air still throws him on.
  const run = newRun({hero: 'dokkaebi', seed: 2}), h = run.hero, go = (i, n) => { for (let k = 0; k < n; k++) { clear(run); run.spawn = 9; h.safe = 9; h.vigor = 1; step(run, i); } };
  go({x: 1, y: 0}, 60); leap(run, 1); run.events.length = 0;
  for (let k = 0; k < 90 && !run.events.some(e => e.t === 'land'); k++) go(still, 1);
  assert.ok(Math.hypot(h.vx, h.vy) > 200, `not yet grown, and stopped at ${Math.hypot(h.vx, h.vy)}`);
});

test('the drowned take turns to throw, and stop while a lord is about', () => {
  const throws = lord => {
    const run = newRun({hero: 'dokkaebi', seed: 4}), h = run.hero, at = []; run.t = 200;
    if (lord) run.boss = {dead: false};
    for (let i = 0; i < 40; i++) hatch(run, 'drowned', h.x + Math.cos(i) * 260, h.y + Math.sin(i) * 260);
    for (let i = 0; i < 900; i++) { run.clock += 1 / 60; const n = run.signs.length; stepFoes(run, 1 / 60); if (run.signs.length > n) at.push(run.clock); for (const f of run.foes) assert.ok(!(f.puff > 1)); }
    assert.ok(run.foes.every(f => !lord || !f.puff)); return at;
  };
  const at = throws(false); assert.ok(at.length >= 4, `${at.length} throws`);
  for (let i = 1; i < at.length; i++) assert.ok(at[i] - at[i - 1] > 2.7, `${at[i] - at[i - 1]} apart`);
  assert.equal(throws(true).length, 0);
});

test('the free jar holds what suits the hero and can be seen working, or what the ledger opened last', () => {
  const first = (hero, seed, more) => { const run = newRun({hero, seed, ...more}), p = run.land.places.find(q => q.kind === 'jar' && q.first); beside(run, p); wait(run, 3, r => r.menu); assert.equal(run.menu?.kind, 'box'); assert.equal(run.opened, 0, 'costs nothing'); return Object.keys(run.relics); };
  for (const hero of Object.keys(HEROES)) for (const seed of [1, 2, 3]) { const got = first(hero, seed); assert.equal(got.length, 1); assert.equal(got[0], HEROES[hero].first); assert.ok(RELICS[got[0]].grade < 2); assert.ok(isOpen(emptyBook(), 'relic', got[0]), 'and nobody has to open it first'); }
  assert.deepEqual(first('rabbit', 1, {fresh: ['kite', 'pearl']}), ['pearl']);
  // In the villages after the first it follows the way you have taken, and is not the same thing three times over.
  const later = new Set();
  for (let seed = 1; seed <= 12; seed++) {
    const run = newRun({hero: 'fox', seed}), p = run.land.places.find(q => q.kind === 'jar' && q.first), heard = [];
    wear(run, 'jji'); run.town = 1; const had = {...run.relics}; beside(run, p); wait(run, 3, r => { heard.push(...r.events.map(e => e.t)); return r.menu; });
    const [id] = Object.keys(run.relics).filter(k => run.relics[k] !== had[k]); assert.equal(RELICS[id].way, 'guard'); later.add(id);
    assert.ok(!heard.includes('open'), 'one lid, one sound');
  }
  assert.ok(later.size > 1);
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
  // The paper compares with the chain as it stood while the one that went in still counted.
  const full = has({rope: 13, thorn: 13, bolt: 13}, newRun({hero: 'dokkaebi', seed: 5})), {sum, all, fold} = full.chain;
  full.menu = {kind: 'mortar', place: {}, options: [{id: 'rope', to: 'straw'}]}; choose(full, 0);
  assert.deepEqual(full.menu.was, {sum, all, fold}); assert.ok(full.chain.sum < sum);
});

test('the grave wakes its owner, who leaves fine treasure behind', () => {
  const run = newRun({hero: 'dokkaebi', seed: 7}); run.t = 100; run.called = 1; const p = run.land.places.find(q => q.kind === 'grave');
  beside(run, p);
  for (let i = 0; i < 240 && !p.used; i++) { run.hero.hp = 1e4; if (run.menu) choose(run, 0); step(run, still); }
  const owner = run.foes.find(f => f.grave);
  assert.ok(owner && run.foes.length > 30);
  hurt(run, owner, 1e7);
  assert.ok(run.treats.some(t => t.kind === 'fine'));
});
test('a grave touched in the first breath of the first night does not wake what the second minute brings', () => {
  const open = t => {
    const run = newRun({hero: 'dokkaebi', seed: 7}); run.t = t; run.greet = 9;
    beside(run, run.land.places.find(q => q.kind === 'grave'));
    for (let i = 0; i < 240 && !run.foes.some(f => f.grave); i++) { run.hero.hp = 1e4; if (run.menu) choose(run, 0); step(run, still); }
    return run.foes.find(f => f.grave).max;
  };
  assert.ok(open(5) < open(79) * 0.6);
  // In a later village, or once the first leader has been, it is itself whenever it is woken.
  const run = newRun({hero: 'dokkaebi', seed: 7}); run.t = 5;
  const young = [mourners(run), chiefHp(run)]; run.called = 1; const grown = [mourners(run), chiefHp(run)];
  assert.ok(young[0] >= 5 && young[0] < 12 && grown[0] === 30 && young[1] < grown[1] * 0.55);
  // Whoever has crossed the mountains has met one, and a well makes the young one harder as it makes the rest.
  const again = newRun({hero: 'dokkaebi', seed: 7}); again.t = 5; again.pass = 1; assert.equal(mourners(again), 30);
  again.pass = 0; const plain = chiefHp(again); again.curse = 1; assert.ok(Math.abs(chiefHp(again) / plain - 1.25) < 1e-9);
});
test('the first village shows red ground twice, for little, before its first leader shows it in earnest', () => {
  const run = newRun({hero: 'dokkaebi', seed: 7}); run.t = 61.9; run.greet = 7; run.waves = 2;
  const reds = new Set(), told = [];
  for (let i = 0; i < 60 * 8; i++) { run.foes.length = 0; run.hero.hp = 1e4; if (run.menu) choose(run, 0); step(run, still); for (const s of run.signs) reds.add(s); told.push(...run.events.filter(e => e.t === 'rush')); run.events.length = 0; }
  assert.equal(reds.size, 2); assert.equal(told.length, 1);
  for (const s of reds) { assert.equal(s.shape, 'road'); assert.ok(s.dmg < run.stat.hp * 0.16, `${s.dmg} of ${run.stat.hp}`); }
  // Not again when the run is put away and opened, not later in the night, and not for whoever has crossed the mountains.
  const quiet = r => { r.greet = 7; r.waves = 2; for (let i = 0; i < 200; i++) { r.foes.length = 0; if (r.menu) choose(r, 0); step(r, still); assert.ok(!r.events.some(e => e.t === 'rush')); r.events.length = 0; } };
  quiet(thaw(JSON.parse(JSON.stringify(freeze(run))))); const over = newRun({hero: 'dokkaebi', seed: 7}); over.pass = 1; over.t = 62; quiet(over);
});
test('the very first leader holds its hand half back, and no other does', () => {
  const met = (town, called, pass = 0) => { const run = newRun({hero: 'rabbit', seed: 7, town, pass}); run.chiefs = [['brute'], ['brute'], ['brute']]; run.called = called; run.taught = true; run.t = [80, 200, 340][called]; run.greet = 9; run.waves = 99; step(run, still); step(run, still); return [run, run.foes.find(f => f.chief)]; };
  const [run, first] = met(0, 0), hit = ([r, f]) => f.dmg / blow(r);
  about(hit([run, first]), 0.18, 1e-6); for (const [town, called, pass] of [[0, 1, 0], [1, 0, 0], [0, 0, 1]]) about(hit(met(town, called, pass)), 0.3, 1e-6);
  assert.equal(thaw(JSON.parse(JSON.stringify(freeze(run)))).foes.find(f => f.chief).meek, first.meek);
  // So with what the dark one leaves lying where it falls.
  const left = pass => { const run = newRun({hero: 'rabbit', seed: 7, pass}); run.chiefs = [['gloom'], ['brute'], ['brute']]; run.taught = true; run.t = 80; run.greet = 9; run.waves = 99; step(run, still); step(run, still); const f = run.foes.find(f => f.chief); hurt(run, f, 1e9); return run.zones.find(z => z.kind === 'rot').foul / bite(run); };
  about(left(0) / left(1), 0.6, 1e-6);
});
test('the shade of a gloom is only told where it is felt', () => {
  const run = newRun({hero: 'dokkaebi', seed: 7}), h = run.hero, f = chief(run, 'gloom', h.x + 60, h.y); h.z = run.land.height(h.x, h.y); h.safe = 0;
  assert.ok(chills(run, f)); run.hush = 1; assert.ok(!chills(run, f)); run.hush = 0; h.z += 90; assert.ok(!chills(run, f)); h.z -= 90; f.x += 600; assert.ok(!chills(run, f));
});
test('a mask that has fallen is told, and only a charge is a blow in full', () => {
  const run = newRun({hero: 'dokkaebi', seed: 7}), h = run.hero; run.t = 90;
  const f = chief(run, 'brute', h.x + 300, h.y); run.events.length = 0;
  step(run, still); const walking = f.dmg;
  f.state = 'rush'; f.wait = 0.5; f.ax = 1; f.ay = 0; step(run, still); assert.ok(f.dmg > walking * 1.9);
  run.events.length = 0; hurt(run, f, 1e9); assert.ok(run.events.some(e => e.t === 'left') && run.treats.some(s => s.kind === 'mask'));
});

test('a sotdae is out of reach from a walk', () => {
  for (const seed of [1, 2, 3]) for (const p of raise(seed).places.filter(q => q.kind === 'sotdae')) assert.ok(p.perch > 345 ** 2 / 2 / 1050, `${p.perch}`);
});

test('the peddler lays out three different things', () => {
  for (const seed of [1, 2, 3, 4]) {
    const run = newRun({hero: 'haetae', seed}), p = run.land.places.find(q => q.kind === 'peddler');
    run.hero.x = p.x; run.hero.y = p.y + p.r + 15;
    // Nobody is stopped by a stall they cannot afford, but having been there counts.
    for (let i = 0; i < 60; i++) { run.foes.length = 0; if (run.menu) { assert.notEqual(run.menu.kind, 'peddler'); choose(run, 0); } run.coin = 0; step(run, still); }
    assert.equal(run.tally.peddlers, 1); run.coin = 9999;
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
  assert.equal(run.menu?.kind, 'road'); assert.equal(run.menu.stars, 2);
  // Until the first treasure is taken you may turn round, nothing is paid, and the same three lie there when you come back.
  const three = run.menu.options.map(o => o.id); choose(run, -1); assert.equal(run.menu, null); assert.equal(run.stars, 0); assert.equal(run.tally.stars, 0); assert.equal(run.town, 0);
  for (let i = 0; i < 120; i++) { clear(run); step(run, still); } assert.equal(run.menu, null, 'not while he is still standing in it');
  const again = () => { run.hero.x = run.way2.x + 260; step(run, still); for (let i = 0; i < 120 && !run.menu; i++) { clear(run); run.hero.x = run.way2.x; run.hero.y = run.way2.y + 60; run.hero.safe = 9; step(run, still); } }; again();
  assert.deepEqual(run.menu.options.map(o => o.id), three);
  const had = run.tally.relics; choose(run, 0); assert.equal(run.stars, 2); assert.equal(run.tally.stars, 2); choose(run, -1); assert.equal(run.menu?.kind, 'road', 'no turning back now'); choose(run, null); assert.equal(run.menu?.kind, 'road', 'a treasure still owed'); choose(run, 1); assert.equal(run.tally.relics, had + 2);
  choose(run, null);
  assert.equal(run.town, 1); assert.equal(run.t, 0); assert.ok(!run.boss && !run.way2 && run.hero.hp === run.stat.hp); assert.equal(run.stars, 2);
});

test('a village left with a stake in its well counts, with stars or without', () => {
  for (const t of [200, 600]) {
    const run = newRun({hero: 'sangmo', seed: 6}); run.t = t; run.curse = 1; run.way2 = run.land.open(2600, 2600); run.spots.push(run.way2); run.hero.x = 2600; run.hero.y = 2660;
    run.queue.push({kind: 'road', place: run.way2}); step(run, still); assert.equal(run.menu.left > 0, t < 300); assert.equal(run.tally.wells, 0);
    for (let i = 0; i < 9 && run.menu; i++) choose(run, run.menu.options ? 0 : null);
    assert.equal(run.town, 1); assert.equal(run.tally.wells, 1); assert.equal(run.stars, t < 300 ? 3 : 0);
  }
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

// ---- what the screen says of the rules
test('all the harm done tonight is somebody\'s, and the weapon you came with answers for the hero', () => {
  const run = newRun({hero: 'haetae', seed: 5});
  Object.assign(run.tally.dmg, {scale: 20, haetae: 30, ram: 10, jegi: 25, bolt: 15, firework: 900});
  run.arms.push({id: 'jegi', name: ARMS.jegi.name, lv: 1});
  const top = credit(run);
  assert.deepEqual(top.map(t => t.id), [run.arms[0].id, 'jegi', 'bolt']);
  about(top[0].part, 0.6); about(top.reduce((s, t) => s + t.part, 0), 1);
  // A flame belongs to whatever lit it.
  const lit = (src, more, fire) => { const r = newRun({hero: 'haetae', seed: 5}); Object.assign(r.relics, more); tune(r); for (let i = 0; i < 12; i++) hatch(r, 'crowd', r.hero.x + 150, r.hero.y, {hp: 1e6}); for (const f of [...r.foes]) hurt(r, f, 100, {src, fire}); r.tally.dmg = {}; for (let i = 0; i < 60; i++) stepFoes(r, 1 / 60); return Object.keys(r.tally.dmg); };
  assert.deepEqual(lit('ember', {}, true), ['ember']); assert.deepEqual(lit('jegi', {flint: 20}, false), ['flint']);
  run.tally.dmg = {}; assert.deepEqual(credit(run), []);
});

test('an arrow stays on the rim it points at, off the corner words, the jump button and the other arrows', () => {
  for (const [w, h] of [[390, 844], [360, 640], [375, 553], [667, 375], [1440, 900]]) for (const top of w > 700 ? [112] : h > 700 ? [206, 288] : [206]) for (let i = 0; i < 400; i++) {
    const taken = [], go = k => { const a = i * 0.0157 + k * 0.02, d = 900 + 700 * k, dx = Math.cos(a) * d * 1.4, dy = Math.sin(a) * d * 1.4, p = edge(dx, dy, w, h, {top, touch: w < 700, taken}); taken.push(p); return {dx, dy, p}; };
    for (const {dx, dy, p} of [go(0), go(1), go(2)]) {
      assert.ok(p.x >= 39 && p.x <= w - 39 && p.y >= 39 && p.y <= h - 39, `${w}x${h} off the glass at ${p.x | 0},${p.y | 0}`);
      assert.ok(Math.hypot(p.x - w / 2, p.y - h / 2) > 50, `${w}x${h} on top of the hero`);
      if (h > 600) assert.ok(Math.abs(p.x - w / 2) >= 72 || p.y <= h / 2 - 170 || p.y >= h / 2 + 56, `${w}x${h} over a hero in the air at ${p.x | 0},${p.y | 0}`);
      if (Math.abs(dx) * h > Math.abs(dy) * w * 1.6) assert.ok((p.x - w / 2) * dx > 0, `${w}x${h} points the wrong way`);
    }
    // Words on the screen push it aside, or clear over them where there is no room, and a step to the left or right does not throw it across.
    for (const words of [{y: h - 80, w: 130, h: 22}, {y: h - 220, w: w / 2 - 25, h: 36}]) {
      const at = (x, y) => edge(x, y, w, h, {top, touch: w < 700, words}), p = at(Math.cos(i * 0.0157) * 900, Math.sin(i * 0.0157) * 900);
      assert.ok(Math.abs(p.y - words.y) >= words.h + 14 || Math.abs(p.x - w / 2) >= Math.min(words.w, w / 2 - 60), `${w}x${h} behind the words at ${p.x | 0},${p.y | 0}`);
      assert.ok(Math.abs(at(-3, 900).x - at(3, 900).x) < 60);
    }
    const [a, b, c] = taken, off = (p, q) => Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y));
    if (h > 600) assert.ok(off(a, b) >= 46 && off(b, c) >= 46 && off(a, c) >= 46, `${w}x${h} two arrows in one place`);
  }
});

test('from the second village on a wave goes through where you stand, says so first, and leaves you be for a step aside', () => {
  const night = (town, move) => {
    const run = newRun({hero: 'fox', seed: 12, town}), h = run.hero, seen_ = []; Object.assign(run, {t: 112, waves: 2, called: 9, coin: 0});
    let hits = 0;
    for (let i = 0; i < 60 * 8; i++) {
      run.menu = null; run.queue.length = 0; run.foes.length = 0; h.hp = run.stat.hp; h.safe = 0;
      const mine = run.signs.find(s => /큰물|행렬/.test(s.by)), a = mine ? mine.shape === 'road' ? mine.a + Math.PI / 2 : 0.4 : 0;
      step(run, move && mine ? {x: Math.cos(a), y: Math.sin(a)} : {x: 0, y: 0});
      for (const s of run.signs) if (/큰물|행렬/.test(s.by) && !seen_.includes(s)) { seen_.push(s); assert.ok(s.left > 1 && within(s, h.x, h.y, 20), 'a second early, and where you are'); }
      hits += run.events.filter(e => e.t === 'wound').length; run.events.length = 0;
    }
    return [seen_.length, hits];
  };
  assert.deepEqual(night(0, false), [0, 0]);
  for (const town of [1, 2]) { assert.deepEqual(night(town, true), [3, 0]); const [n, hits] = night(town, false); assert.equal(n, 3); assert.ok(hits > 1); }
  const run = newRun({hero: 'fox', seed: 12, town: 2}); run.rush = {left: 3, wait: 0, a: 0}; summon(run, run.hero.x + 500, run.hero.y); step(run, {x: 0, y: 0}); assert.equal(run.rush, null);
  // It ends with the village, waits while a charm holds everything still, and tells the picture how long the road is.
  run.boss = null; run.signs.length = 0; run.rush = {left: 3, wait: 0.5, a: 0}; run.hush = 1; for (let i = 0; i < 40; i++) step(run, {x: 0, y: 0});
  assert.equal(run.rush.left, 3); run.hush = 0; run.events.length = 0;
  for (let i = 0; i < 60 * 2 && !run.events.some(e => e.t === 'march'); i++) step(run, {x: 0, y: 0});
  assert.ok(run.events.find(e => e.t === 'march').l > 800); arrive(run, 1); assert.equal(run.rush, null);
});

test('closing the streamer is a breath of safety, and spinning on the spot is not one that never ends', () => {
  for (const tight of [15, 20, 30]) {
    const run = newRun({hero: 'sangmo', seed: 5, town: 1}), h = run.hero; run.t = 300; run.called = 9; tune(run);
    let own = 0, best = 0, shut = 0, still = 0;
    for (let i = 0; i < 60 * 25; i++) {
      run.menu = null; run.queue.length = 0; run.boss = null; h.hp = run.stat.hp; run.meal = false;
      step(run, {x: Math.cos(i / tight), y: Math.sin(i / tight)});
      if (run.events.some(e => e.t === 'lasso' && e.n)) { shut++; best = Math.max(best, h.safe); }
      if (run.events.some(e => e.t === 'wound')) still = 0.6; else if ((still -= 1 / 60) <= 0) own += h.safe > 0;
      run.events.length = 0;
    }
    assert.ok(shut > 5 && best > 1.7, `closed ${shut} times, ${best} at best`);
    assert.ok(own < 60 * 25 * 0.5, `safe for ${Math.round(own / 15)}% at ${tight}`);
  }
});

test('the number beside the purse is how many the peddler then sells you', () => {
  for (const coin of [0, 29, 31, 400, 528, 9000, 238834, ...Array.from({length: 40}, (_, i) => 90 + i * 37)]) for (const town of [0, 2]) {
    const run = newRun({hero: 'fox', seed: 9}), place = run.land.places.find(p => p.kind === 'peddler'); Object.assign(run, {town, coin});
    const said = affords(run); let got = 0;
    run.menu = {kind: 'peddler', place, options: [{id: 'yakgwa', price: askPrice(run)}]};
    while (run.menu?.options[0].price <= run.coin && got < 99) { const held = run.relics.mapae || 0; run.menu.options[0].id = 'yakgwa'; choose(run, 0); run.relics.mapae = held; got++; }
    assert.equal(said, got, `${coin} coins`);
  }
});

// ---- the ledger
test('nobody, grown up and standing in a crowd, is out of its reach', () => {
  for (const hero of Object.keys(HEROES)) for (const move of [0, 1]) {
    const run = newRun({hero, seed: 5}), h = run.hero; Object.assign(run, {town: 1, level: 30, t: 200, called: 9}); Object.assign(run.arms[0], {lv: 5, big: true}); tune(run);
    let hits = 0, own = 0, still_ = 0, free = 0;
    for (let i = 0; i < 1500; i++) {
      run.menu = null; run.queue.length = 0; h.hp = run.stat.hp; run.meal = false;
      step(run, move ? {x: Math.cos(i / 90), y: Math.sin(i / 90), tap: !h.air && i % 40 < 20} : {x: 0, y: 0});
      const hit = run.events.some(e => e.t === 'wound'); run.events.length = 0; hits += hit;
      // The breath after a blow is everybody's. What is counted is the safety a hero makes for itself.
      if (hit) still_ = 0.6; else if ((still_ -= 1 / 60) <= 0) { free++; own += h.safe > 0; }
    }
    if (!move) assert.ok(hits >= 10, `${hero} was struck ${hits} times in twenty-five seconds`);
    assert.ok(own < free * (move ? 0.45 : 0.34), `${hero} keeps itself safe for ${Math.round(own / free * 100)}% of the time, ${move ? 'running' : 'standing'}`);
  }
});
test('the first file of hats walks in one line from wherever there is room, on the smallest screen and at the edge of the map', () => {
  for (const [x, y] of [[2600, 2600], [300, 300], [4900, 2600]]) for (const seed of [1, 2, 3]) {
    const run = newRun({hero: 'fox', seed}), h = run.hero; run.reach = 500; h.x = x; h.y = y; run.t = 22.99; run.waves = 0; run.greet = 4;
    let line = [];
    for (let i = 0; i < 90; i++) { h.x = x; h.y = y; h.hp = run.stat.hp; run.menu = null; step(run, {x: 0, y: 0}); if (!line.length) line = run.foes.filter(f => f.line); }
    assert.equal(line.length, 14); const {x: c, y: s} = line[0].line;
    for (const f of line) if (!f.dead) assert.ok(Math.abs((f.x - x) * -s + (f.y - y) * c) < 220, `strays ${Math.round((f.x - x) * -s + (f.y - y) * c)} at ${x},${y}`);
    const at = line.filter(f => !f.dead).map(f => f.x * c + f.y * s); assert.ok(Math.max(...at) - Math.min(...at) > 200, 'in a heap');
  }
});
test('the rain clears the field, and counts for no record', () => {
  const run = newRun({hero: 'reaper', seed: 2, town: 2}), h = run.hero; run.t = 300; const L = summon(run, h.x + 300, h.y); L.mode = 'roam';
  fell(run, r => r.won); assert.ok(L.dead && run.won);
  for (let i = 0; i < 200; i++) hatch(run, 'crowd', h.x + 500 + i % 20 * 9, h.y + 300 + (i / 20 | 0) * 9);
  run.pace = 0; run.tally.fastest = 0; let won = false;
  for (let i = 0; i < 260 && !won; i++) { h.hp = run.stat.hp; step(run, {x: 0, y: 0}); won = run.menu?.kind === 'win'; if (!won) run.menu = null; }
  assert.ok(won); assert.equal(run.foes.filter(f => !f.dead && f.kind === 'crowd').length, 0); assert.ok(run.tally.fastest < 30, `${run.tally.fastest}`);
});
test('a pile of cards can be taken at one go, but a last form is always shown', () => {
  const run = newRun({hero: 'haetae', seed: 4}); run.level = 20; tune(run);
  for (let i = 0; i < 12; i++) run.queue.push({kind: 'level'});
  deal(run);
  let took = 0, grown = 0;
  while (run.menu) { took += sweep(run); if (run.menu) { assert.equal(run.menu.options[0].kind, 'grow'); choose(run, 0); grown++; } }
  assert.equal(took + grown, 12); assert.ok(took > 6); assert.equal(run.queue.length, 0);
  assert.ok(run.arms.length > 1 && run.skills.length > 1);
});
test('every blow on the many-headed lord is seen on its bar, and a head that grows back is too', () => {
  const run = newRun({hero: 'dokkaebi', seed: 3}); run.town = 1; run.t = 480; const L = summon(run, run.hero.x + 400, run.hero.y), [, a, b, c] = L.parts;
  L.mode = 'fight'; assert.ok(Math.abs(left(L) - 1) < 1e-9);
  hurt(run, a, a.hp * 0.5, {src: 'x', dry: true}); run.frame++;
  const was = left(L); assert.ok(was < 1 && was > 0.9);
  a.off = true; assert.ok(left(L) < was); a.off = false;
  for (const p of [a, b, c]) { p.off = p.gone = true; } assert.ok(Math.abs(left(L) - 6 / 9) < 1e-9);
});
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
  // After one short night the next thing is something one night can do, never the longest road in the book.
  const first = emptyBook(); settle(first, nightOf({kills: 398, chiefs: 0, lamps: 1}), {night: 1, last: true}); const near = nearest(first).slice(0, 3); assert.ok(near.every(l => (l.need - done(first, l)) / l.per <= 2.5 && l.of !== 'kills'), near.map(l => l.say).join());
  // What is already filled and only waiting for its turn stands before everything else.
  settle(first, nightOf({mortar: 3, graves: 3, brides: 3000, peddlers: 6, chiefs: 5}), {night: 2, last: true}); const due = nearest(first), full = due.filter(l => done(first, l) >= l.need).length; assert.ok(full > 0 && due.slice(0, full).every(l => done(first, l) >= l.need));
});
test('nobody goes home empty-handed in the first ten nights, and those you meet do not count against the three', () => {
  const book = emptyBook(); for (let night = 1; night <= 10; night++) { const run = nightOf({}); settle(book, run, {night, last: true}); assert.equal(run.unlocked.length, 1); assert.ok(run.given, 'and is told so'); }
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

// ---- the device it is played on
test('a slow picture is drawn smaller only while that helps, and larger again when there is room', () => {
  // `cost` is how long a frame takes at a given fineness.
  const watch = (cost, seconds, e = null) => { let k = e?.k ?? 1; e ??= ease(v => { k = v; }); for (let t = 0; t < seconds;) { const dt = cost(e.k); e.frame(dt); t += dt; } return e; };
  assert.equal(watch(() => 1 / 30, 60).k, 1, 'a screen that shows thirty a second stays as fine as it was');
  assert.equal(watch(() => 1 / 60, 60).k, 1);
  const heavy = watch(k => Math.max(1 / 60, 0.034 * k * k), 60); assert.ok(heavy.k < 0.9 && heavy.k > 0.5, `${heavy.k}`);
  const beats = watch(k => Math.ceil(0.030 * k * k * 60 - 1e-9) / 60, 60); assert.ok(beats.k < 0.7, `one step may not show on a screen of whole beats: ${beats.k}`);
  const slowest = watch(k => 0.11 * k * k, 90); assert.ok(slowest.k < 0.65, `${slowest.k}`);
  heavy.fresh(); assert.equal(watch(() => 1 / 60, 60, heavy).k, 1, 'and the next night, with the load gone, it is whole again');
});
test('whatever was written down before, the yard opens with somebody who may play', () => {
  const store = {}; globalThis.localStorage = {getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }};
  const good = freeze(newRun({hero: 'dokkaebi', seed: 1}));
  try {
    for (const v of ['', '{', '[]', '7', '{"hero":"nobody"}', '{"hero":"fox"}', '{"half":{}}', '{"half":{"v":2,"t":3,"town":9,"hero":{"kind":"dokkaebi"}}}', '{"news":null,"learned":4,"seen":[]}']) {
      store['hanbatang-v1'] = v; const kept = load(); assert.equal(kept.hero, 'dokkaebi', v); assert.equal(kept.half, null, v); assert.equal(kept.news.ledger, 0); assert.ok(kept.book.open);
    }
    const kept = load(); kept.half = good; assert.ok(save(kept)); assert.equal(load().half.seed, 1);
    globalThis.localStorage.setItem = () => { throw new Error('full'); }; assert.equal(save(kept), false);
  } finally { delete globalThis.localStorage; }
});

// ---- putting a run away
test('a run folded small opens again where it was, whatever was going on', () => {
  const look = run => JSON.parse(JSON.stringify({town: run.town, t: run.t, clock: run.clock, level: run.level, coin: run.coin + run.coins.reduce((n, c) => n + c.n, 0), relics: run.relics, skills: run.skills, tals: run.tals, arms: run.arms.map(a => [a.id, a.lv, !!a.big]), stat: run.stat, all: run.chain.all, stars: run.stars, won: run.won, kills: run.tally.kills, used: run.land.places.filter(p => p !== run.way2).map(p => !!p.used), gate: !!run.way2, boss: run.boss && !run.boss.dead ? run.boss.id : null}));
  const back = run => { const again = thaw(JSON.parse(JSON.stringify(freeze(run)))); assert.ok(again, 'opens'); assert.deepEqual(look(again), look(run)); for (let i = 0; i < 300; i++) { if (again.menu) choose(again, again.menu.kind === 'win' ? 1 : 0); if (again.menu?.kind === 'road' || again.menu?.kind === 'peddler') choose(again, null); again.hero.hp = again.stat.hp; step(again, still); } assert.ok(Number.isFinite(again.hero.x)); return again; };
  for (const hero of Object.keys(HEROES)) { const run = newRun({hero, seed: 31}); play({hero, seed: 31, style: 'run', limit: 150, from: run}); if (!run.over) back(run); }
  const lord = newRun({hero: 'rabbit', seed: 6}); lord.t = 300; lord.called = 3; wear(lord, 'jji'); summon(lord, lord.hero.x + 300, lord.hero.y); back(lord);
  fell(lord, r => r.beaten); clear(lord); assert.ok(lord.way2); back(lord);
  // In the gate with one of two stars spent: the other is still owed and neither is counted twice.
  lord.t = STAR - 125; for (let i = 0; i < 120 && lord.menu?.kind !== 'road'; i++) { clear(lord); lord.hero.x = lord.way2.x; lord.hero.y = lord.way2.y + 60; lord.hero.safe = 9; step(lord, still); }
  choose(lord, 0); const again = thaw(JSON.parse(JSON.stringify(freeze(lord)))); step(again, still);
  assert.equal(again.menu?.kind, 'road'); assert.equal(again.menu.left, 1); assert.equal(again.stars, 2); assert.deepEqual(told(freeze(lord)), {hero: 'rabbit', town: 0, t: lord.t, won: false});
});
test('what was hurt, fed, robbed or half chosen is still so when a run is opened again', () => {
  const fold = run => thaw(JSON.parse(JSON.stringify(freeze(run))));
  const run = newRun({hero: 'haetae', seed: 9}); run.t = 200; run.hero.body = 0.5; run.spree = 6; run.coin = 300; run.root = 7; run.boon = 4; run.hush = 3;
  const thief = chief(run, 'yagwang', run.hero.x + 500, run.hero.y); Object.assign(thief, {state: 'flee', wait: 15, loot: 120});
  const eater = chief(run, 'bulga', run.hero.x - 500, run.hero.y); eater.ate = 20; eater.gulp = 20; eater.max += eater.lean * 0.2; eater.hp = eater.max / 2;
  run.queue.push({kind: 'level'}); run.menu = {kind: 'level', options: offers(run)}; run.queue.length = 0;
  const next = fold(run), by = k => next.foes.find(f => f.kind === k);
  assert.equal(next.hero.body, 0.5); assert.deepEqual([next.spree, next.root, next.boon, next.hush], [6, 7, 4, 3]); assert.equal(by('yagwang').loot, 120); assert.equal(by('yagwang').state, 'flee');
  assert.equal(by('bulga').ate, 20); assert.ok(Math.abs(by('bulga').hp / by('bulga').max - 0.5) < 1e-6); assert.ok(Math.abs(by('bulga').max / eater.max - 1) < 1e-6);
  assert.deepEqual(next.queue[0].options.map(o => o.id), run.menu.options.map(o => o.id), 'the same cards');
  // A mask still to be chosen, and the paper that says it is won, come up again too.
  for (const m of [{kind: 'mask', options: [{id: 'jji'}, {id: 'yang'}]}, {kind: 'win'}]) for (const open of [true, false]) {
    const r = newRun({hero: 'fox', seed: 4}); if (open) r.menu = {...m}; else r.queue.push({...m}); const b = fold(r); assert.equal(b.queue[0]?.kind, m.kind); if (m.options) assert.deepEqual(b.queue[0].options.map(o => o.id), m.options.map(o => o.id)); step(b, still); assert.equal(b.menu?.kind, m.kind);
  }
  const lord = newRun({hero: 'rabbit', seed: 6}); lord.town = 1; lord.t = 300; rouse(summon(lord, lord.hero.x + 300, lord.hero.y), 0.4);
  const [, one, two] = lord.boss.parts.filter(p => !p.gone); one.hp *= 0.3; two.off = true; two.back = 5; const had = left(lord.boss);
  const met = fold(lord); assert.ok(Math.abs(left(met.boss) - had) < 1e-9, 'its heads are as hurt as they were'); assert.equal(met.boss.parts.filter(p => p.off && !p.gone).length, 1); assert.ok(Math.abs(met.boss.hp / met.boss.max - 0.4) < 0.01); assert.equal(met.boss.parts.filter(p => p.gone).length, 5);
  // However late it is put away, whoever was up is exactly as strong as they were.
  for (const town of [0, 1, 2]) {
    const late = newRun({hero: 'rabbit', seed: 6, town}); late.t = 90; const c = chief(late, 'brute', 2000, 2000); c.hp *= 0.5; late.t = 240; const L = summon(late, 2600, 2600); rouse(L, 0.5); late.t = 440;
    const then = fold(late), d = then.foes.find(f => f.kind === 'brute');
    assert.deepEqual([d.hp, d.max, d.dmg], [c.hp, c.max, c.dmg]); assert.ok(Math.abs(then.boss.hp / L.hp - 1) < 1e-9); assert.equal(then.boss.max, L.max); assert.equal(then.boss.dmg, L.dmg); assert.equal(then.boss.each, L.each);
  }
});
test('a night kept before the chain could burst twice opens as far along as it is, and says nothing twice', () => {
  const old = relics => { const run = has(relics); run.burst = 300; const kept = JSON.parse(JSON.stringify(freeze(run))); delete kept.fold; return thaw(kept); };
  const full = old({bolt: 14, rope: 14, thorn: 14}); assert.equal(full.fold, 2); assert.equal(full.events.length, 0); tune(full); assert.equal(full.events.length, 0);
  // Its chain had burst and a mortar had taken some of it back since.
  const less = old({bolt: 2}); assert.equal(less.fold, 1); less.relics.bolt = 12; tune(less); assert.ok(!less.events.some(e => e.t === 'burst')); assert.equal(less.burst, 300);
  const run = has({bolt: 14, rope: 14, thorn: 14}); run.events.length = 0; const back = thaw(JSON.parse(JSON.stringify(freeze(run)))); assert.equal(back.fold, 2);
  back.relics = {bolt: 2}; tune(back); const again = thaw(JSON.parse(JSON.stringify(freeze(back)))); assert.equal(again.fold, 2, 'and is kept from then on');
});
test('the gate stands where it stood however often a run is put away', () => {
  let run = newRun({hero: 'rabbit', seed: 6}); const p = run.land.open(2600, 2600); run.spots.push(p); run.way2 = p;
  for (let i = 0; i < 4; i++) run = thaw(JSON.parse(JSON.stringify(freeze(run))));
  assert.deepEqual([run.way2.x, run.way2.y], [p.x, p.y]);
});
test('a charm stops the crowd and its leaders with all they were about to do, and a lord for a breath', () => {
  const run = newRun({hero: 'haetae', seed: 3}); run.t = 130; run.nextChief = 1e9; run.called = 9; run.coins.length = 0;
  const f = chief(run, 'brute', run.hero.x + 220, run.hero.y); f.wait = 0; foretell(run, {shape: 'disc', x: run.hero.x, y: run.hero.y, r: 60, time: 1, dmg: 5}); run.hush = 5;
  const hp = run.hero.hp; run.arms[0].dmg = 0; for (let i = 0; i < 240; i++) { run.menu = null; run.queue.length = 0; run.foes = [f]; f.hp = f.max; step(run, still); }
  assert.equal(f.state, 'walk'); assert.equal(run.signs.length, 1); assert.equal(run.hero.hp, hp);
  const L = summon(run, run.hero.x + 400, run.hero.y); run.hush = 5; const at = L.t; for (let i = 0; i < 58; i++) step(run, still); assert.equal(L.t, at); for (let i = 0; i < 30; i++) step(run, still); assert.ok(L.t > at);
});
test('a card taken out stays out, whether you had it or not', () => {
  const run = newRun({hero: 'dokkaebi', seed: 4}); run.level = 12; run.arms.push({...ARMS.kite, id: 'kite', lv: 2, cd: 1, rate: 1, last: 1, burst: 1, bounce: 0}); accept(run, {kind: 'skill', id: 'might', add: 0.1});
  run.banned.push('kite', 'might');
  for (let i = 0; i < 60; i++) for (const o of offers(run)) assert.ok(!['kite', 'might'].includes(o.id), o.id);
  // With the skill of the first weapon struck out, the last place goes to whatever still leads somewhere.
  const next = newRun({hero: 'dokkaebi', seed: 4}); next.level = 30; next.arms[0].lv = 5; next.arms.push({...ARMS.kite, id: 'kite', lv: 5, cd: 1, rate: 1, last: 1, burst: 1, bounce: 0});
  for (const id of Object.keys(SKILLS).filter(id => !['might', next.arms[0].mate, ARMS.kite.mate].includes(id)).slice(0, 3)) accept(next, {kind: 'skill', id, add: 0.1});
  next.banned.push(next.arms[0].mate);
  assert.ok(offers(next).some(o => o.id === ARMS.kite.mate), 'the kite can still ripen');
});
test('a mask put on after the lord of its village has fallen turns to gold there and then', () => {
  const run = newRun({hero: 'dokkaebi', seed: 4}); run.beaten = {id: 'mite', t: 300}; wear(run, 'jji'); assert.ok(run.tals[0].gold);
});
test('a name is written again after its owner has been out of sight, and the charmed are left alone', () => {
  const run = newRun({hero: 'reaper', seed: 4}); run.named = []; run.lines = 0;
  const a = hatch(run, 'crowd', run.hero.x + 30, run.hero.y, {hp: 1e6}); inscribe(run, a); a.off = true; readOut(run, run.arms[0]); a.off = false; inscribe(run, a); assert.ok(run.named.includes(a));
  const fox = newRun({hero: 'fox', seed: 4}); fox.hero.vx = 0; const f = hatch(fox, 'crowd', fox.hero.x + 60, fox.hero.y, {hp: 1e6}); f.ally = 5; fox.spawn = 1e9; step(fox, still); assert.equal(fox.close, 0);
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

test('a look into the well costs safety more than strength, and outstaying the last village hurts more than anywhere', () => {
  const run = newRun({hero: 'haetae', seed: 9}), at = (town, t, curse) => { Object.assign(run, {town, t, curse}); return {tough: toughness(run), bite: bite(run), blow: blow(run)}; };
  for (const town of [0, 1, 2]) {
    const plain = at(town, 300, 0), sworn = at(town, 300, 2);
    assert.ok(Math.abs(sworn.tough / plain.tough - 1.5) < 1e-9);
    for (const k of ['bite', 'blow']) assert.ok(Math.abs(sworn[k] / plain[k] - 2) < 1e-9);
    Object.assign(run, {town, curse: 0});
    const end = limit(run), over = at(town, end + 60, 0), was = at(town, end, 0);
    assert.ok(Math.abs(over.bite / was.bite - (town < 2 ? 1.25 : 1.6)) < 1e-9, `village ${town}: ${over.bite / was.bite}`);
  }
});

test('an arrow stands clear of the slip that says what you just got', () => {
  const slip = {y: 240, h: 60, w: 250};
  for (let i = 0; i < 400; i++) { const p = edge(Math.cos(i * 0.0157) * 900, Math.sin(i * 0.0157) * 900, 390, 844, {top: 206, touch: true, slip}); assert.ok(p.x > slip.w || p.y < slip.y - 20 || p.y > slip.y + slip.h + 20, JSON.stringify(p)); }
});

test('a careful beginner has a first card within twenty seconds, whoever they pick and however they keep away', () => {
  const away = r => { const h = r.hero, f = closest(r, h.x, h.y, 150); if (!f) return still; const d = Math.hypot(h.x - f.x, h.y - f.y) || 1; return {x: (h.x - f.x) / d, y: (h.y - f.y) / d}; };
  const circling = (r, t) => ({x: Math.cos(t * 1.1), y: Math.sin(t * 1.1)}), taps = (r, t) => (t % 3 < 1 ? {x: Math.cos(Math.floor(t / 3) * 2), y: Math.sin(Math.floor(t / 3) * 2)} : still);
  for (const hero of Object.keys(HEROES)) for (const way of [() => still, away, circling, taps]) for (const seed of [3, 11]) {
    const run = newRun({hero, seed}); let t = 0;
    for (; t < 20 && run.level < 2 && !run.over; t += 1 / 60) { step(run, way(run, t)); run.events.length = 0; }
    assert.ok(run.level > 1, `${hero}, seed ${seed}: no card after ${t.toFixed(0)} seconds`);
  }
});
test('whoever sets out is met on the road, and his own great blow lands within the first quarter of a minute', () => {
  for (const hero of Object.keys(HEROES)) {
    const run = newRun({hero, seed: 11});
    for (let i = 0; i < 60 * 14; i++) { if (run.menu) choose(run, 0); step(run, {x: 1, y: 0}); run.hero.hp = run.stat.hp; }
    assert.equal(run.greet, 3, hero);
    assert.ok(run.tally.kills >= 12, `${hero}: ${run.tally.kills}`);
  }
  // A night put away in the first village under the old rules opens without the whole welcome standing in the way at once.
  const run = newRun({hero: 'fox', seed: 11}); run.t = 100; run.waves = 9;
  step(run, {x: 1, y: 0});
  assert.equal(run.greet, 0);
  for (const [t, met] of [[3, 1], [7, 2], [12, 3], [19, 4], [90, 7]]) {
    const old = freeze(newRun({hero: 'fox', seed: 11})); delete old.greet; old.t = t;
    assert.equal(thaw(old).greet, met, t);
  }
});

test('once everything is ripe a level ties itself on and never stops the night', () => {
  const run = newRun({hero: 'rabbit', seed: 5});
  run.level = 40; run.town = 0; run.tals = [{id: 'jji', town: 0}];
  for (const id of Object.keys(ARMS).slice(0, 3)) run.arms.push({...ARMS[id], id, lv: 5, cd: 1, rate: 1, last: 1, burst: 1, bounce: 0});
  for (const a of run.arms) { a.lv = 5; a.big = true; }
  const all = Object.keys(SKILLS);
  run.skills = all.slice(0, 4).map(id => ({id, add: 0.1, lv: 5}));
  for (let i = 0; i < 4; i++) run.queue.push({kind: 'level'});
  step(run, {x: 0, y: 0});
  assert.equal(run.menu, null);
  assert.equal(run.queue.length, 0);
  assert.deepEqual(Object.keys(run.extra).sort(), ['dmg', 'hp', 'rate', 'size']);
  assert.equal(run.events.filter(e => e.t === 'tie').length, 4);
  // One skill short of ripe and it is a choice again.
  run.skills[0].lv = 4; run.queue.push({kind: 'level'}); run.still = 9;
  step(run, {x: 0, y: 0});
  assert.equal(run.menu?.kind, 'level');
  assert.ok(run.menu.options.some(o => o.kind === 'skill'));
});

test('the goblin gets his breath back from a crowd under the club, and never more than six in a hundred at a blow, however big he is', () => {
  const blow = (n, big = 0) => {
    const run = newRun({hero: 'dokkaebi', seed: 3});
    run.greet = 9; run.spawn = 99; run.waves = 99; run.hero.vigor = 1; run.hero.hp = 40;
    for (let i = 0; i < n; i++) hatch(run, 'crowd', run.hero.x + Math.cos(i) * 80, run.hero.y + Math.sin(i) * 80, {hp: 1e6});
    if (big) run.stat.hp = big;
    leap(run, 0.6);
    for (let i = 0; i < 90 && run.hero.vigor >= 1; i++) { run.hero.safe = 9; step(run, {x: 0, y: 0}); }
    return run.hero.hp - 40;
  };
  assert.ok(blow(0) < 0.5); assert.ok(blow(6) > 2.5 && blow(6) < 3.6, blow(6)); assert.ok(blow(40) > 5.9 && blow(40) < 6.6, blow(40)); assert.ok(blow(40, 300) > 17.5 && blow(40, 300) < 20, blow(40, 300));
});

// What each of them is paid for moving once he is grown up, on a bare hill with a ring of people who will not die of it.
const grown = (hero, n = 24, d = 80) => {
  const run = newRun({hero, seed: 3}), h = run.hero;
  run.greet = 9; run.spawn = 99; run.waves = 99; run.arms[0].big = true; run.arms[0].lv = 5; h.x = 2600; h.y = 2600;
  for (let i = 0; i < n; i++) hatch(run, 'crowd', h.x + Math.cos(i * 6.283 / n) * d, h.y + Math.sin(i * 6.283 / n) * d, {hp: 1e6});
  return run;
};
test('the goblin let go of after a blow bounces once and stops, and grown up he hits harder for coming down running', () => {
  const run = grown('dokkaebi', 24), h = run.hero; run.arms[0].big = false; h.vigor = 1; leap(run, 0.6);
  for (let i = 0; i < 60 * 12; i++) { h.safe = 9; step(run, still); }
  assert.equal(run.tally.bursts, 1);
  const harm = vx => {
    const run = grown('dokkaebi', 30, 60), h = run.hero, one = run.foes.slice(); h.vigor = 1; leap(run, 0.6);
    for (let i = 0; i < 90 && !run.tally.bursts; i++) { h.safe = 9; h.vx = vx; h.vy = 0; const x = h.x; step(run, vx ? {x: 1, y: 0} : still); for (const f of one) f.x += h.x - x; }
    return Math.max(...one.map(f => 1e6 - f.hp));
  };
  assert.ok(harm(200) > harm(0) * 1.15, `${harm(200)} ${harm(0)}`);
});
test('the goblin never stumbles: grown up and standing every landing is a blow, and driven on he comes down full again', () => {
  const run = grown('dokkaebi', 24), h = run.hero; let landings = 0, was = 0;
  for (let i = 0; i < 60 * 14; i++) { h.safe = 9; run.menu = null; run.queue.length = 0; run.events.length = 0; step(run, still); if (i === 60 * 4) was = run.tally.bursts; if (i > 60 * 4) landings += run.events.filter(e => e.t === 'land').length; }
  assert.ok(landings > 10 && run.tally.bursts - was === landings, `${run.tally.bursts - was} blows in ${landings} landings`);
  let flung = 0, again = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const run = newRun({hero: 'dokkaebi', seed}), h = run.hero; let w = seed;
    for (let i = 0; i < 60 * 30; i++) {
      clear(run); run.spawn = 9; h.hp = run.stat.hp; w += 0.012; const up = h.air && h.sinceLand === 0, b = run.tally.bursts;
      step(run, {x: Math.cos(w), y: Math.sin(w), tap: h.sinceLand > 0.5 && !h.air});
      if (up && run.events.some(e => e.t === 'land')) { flung++; again += run.tally.bursts - b; } run.events.length = 0;
    }
  }
  assert.ok(flung > 60 && again / flung > 0.9, `${again} of ${flung}`);
});
test('the grown Haetae turns whoever he charges past, and breaks them where he lands', () => {
  const run = grown('haetae', 30, 70), h = run.hero, seen = [];
  h.vx = 420; h.v = 420; h.x -= 120; leap(run, 0.6);
  for (let i = 0; i < 80 && !seen.length; i++) { h.safe = 9; h.vx = Math.max(h.vx, 420); step(run, {x: 1, y: 0}); seen.push(...run.events.filter(e => e.t === 'shatter')); run.events.length = 0; }
  assert.equal(seen.length, 1);
  const walk = grown('haetae', 30, 70); walk.arms[0].big = false; walk.hero.x -= 120;
  for (let i = 0; i < 80; i++) { walk.hero.safe = 9; step(walk, {x: 1, y: 0}); assert.ok(!walk.events.some(e => e.t === 'shatter')); walk.events.length = 0; }
});
test('small ones keep clear of a leader, so that he can be told from them', () => {
  const run = newRun({hero: 'fox', seed: 3}), h = run.hero; run.greet = 9; run.spawn = 99; run.waves = 99;
  const f = chief(run, 'brute', h.x + 500, h.y), g = Array.from({length: 14}, (_, i) => hatch(run, 'crowd', f.x + Math.cos(i) * 6, f.y + Math.sin(i) * 6, {hp: 1e6}));
  for (let i = 0; i < 90; i++) { h.safe = 9; h.hp = run.stat.hp; step(run, still); }
  const under = g.filter(x => x && Math.hypot(x.x - f.x, x.y - f.y) < f.r).length;
  assert.ok(under <= 2, `${under}`);
});
test('a telephone lying down looks from further off than one held up', () => {
  const at = (w, tall) => { const run = newRun({hero: 'fox', seed: 4}), cam = lens(); centre(cam, run); fit(cam, run, w, tall); return cam.base; };
  assert.ok(at(844, 390) < at(390, 844) - 0.1); assert.ok(at(1280, 760) > at(390, 844));
});
test('a mask turned to gold is told in one sentence that contradicts nothing', () => {
  for (const [id, t] of Object.entries(TALS)) { assert.ok(t.whole, id); if (t.bad && id !== 'malttugi') assert.ok(!t.whole.includes(t.bad), id); }
});
