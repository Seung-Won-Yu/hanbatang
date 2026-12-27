// Things on the ground and places to stop at: orbs, coins, what falls, and the thirty-one places of a village with their prices.
import {hurt, near, often, tune} from './run.js';
import {clampIn, hatch, someGhost} from './foes.js';
import {chief, mourners} from './chiefs.js';
import {summon} from './lords.js';
import {RUN} from './hero.js';
import {wears} from './masks.js';
import {need} from './cards.js';
import {HEROES} from './heroes.js';
import {RELICS, VOWS, bargain, knell, plenty} from './goods.js';
import {HUSH} from './signs.js';
import {OPENS, TOWNS, ZONES} from './towns.js';

const has = (run, k) => run.relics[k] || 0, RARE = [60, 28, 10, 2], ALL = Object.keys(RELICS);
// Every price in a village follows its next jar's, and starts over in the next one.
const DEARER = 1.3;
export const boxPrice = (run, on = 0) => Math.round(TOWNS[run.town].price * DEARER ** (run.opened + on) * bargain(has(run, 'mapae')));
export const askPrice = (run, on = 0) => Math.round(boxPrice(run, on) * 1.5), mealPrice = run => Math.round(boxPrice(run) * 0.5);
// How many the peddler would sell you for what you carry, each one dearer than the last.
export function affords(run) { let n = 0; for (let left = run.coin; (left -= askPrice(run, n)) >= 0;) n++; return n; }

export function take(run, id) {
  run.relics[id] = (run.relics[id] || 0) + 1;
  if (id === 'ginseng') run.sown.push(run.clock);
  if (id === 'jamyeong') run.knell = Math.min(run.knell || 99, knell(run.relics.jamyeong));
  run.tally.relics++;
  tune(run);
}
export const more = run => { const i = wears(run, 'imae'); return run.roll() < 1 - (1 - (plenty(has(run, 'horn')) || 0)) * (1 - (i ? i.gold ? 0.5 : 0.34 : 0)); };
function anyRelic(run, fine, own) {
  const {luck} = run.stat, {ways} = ZONES[run.land.zone(run.hero.x, run.hero.y)], g = fine ? run.roll() < 0.1 * luck ? 3 : 2 : run.roll.weighted([0, 1, 2, 3], v => RARE[v] * (v ? luck : 1));
  const known = k => !run.open || run.open.relics.includes(k), pick = (g, own) => ALL.filter(k => RELICS[k].grade === g && known(k) && (!own || RELICS[k].way === own));
  // Until the ledger has opened a crowning piece, the one that chains stands in for it.
  const list = [[g, own], [Math.min(g, 2), own], [g], [2]].map(a => pick(...a)).find(l => l.length);
  return run.roll.weighted(list, k => (ways.includes(RELICS[k].way) ? 2 : 1) * (RELICS[k].way === run.way ? 5 : 1));
}
// Three on the mat, one of them always of your way.
export function wares(run) {
  const ids = [anyRelic(run, false, run.way)];
  while (ids.length < 3) { const id = anyRelic(run); if (!ids.includes(id)) ids.push(id); }
  return ids.map(id => ({id, price: askPrice(run)}));
}
export function gift(run, from, fine) {
  const id = anyRelic(run, fine), twin = more(run);
  take(run, id);
  if (twin) take(run, id);
  run.queue.push({kind: 'box', id, from, twin});
  if (from !== 'jar' && from !== 'sotdae') run.events.push({t: 'lid'});
}

export function gather(run, dt) {
  // Whoever has held their ground for four seconds is brought what fell further and further off.
  const h = run.hero, pull = 90 + run.heat * 200 + (h.v < 60 ? Math.max(0, run.root - 4) * 40 : 0), lamp = run.swat * 0.06 * has(run, 'lamp');
  for (let i = run.orbs.length - 1; i >= 0; i--) {
    const s = run.orbs[i], dx = h.x - s.x, dy = h.y - s.y, d = Math.hypot(dx, dy) || 1;
    // Until the first card they come from as far as you can see: whoever keeps his distance would leave them all lying.
    if (d < (run.level < 2 ? 420 : pull) || s.v) { s.v = Math.min(900, (s.v || 60) + 1100 * dt); s.x += dx / d * s.v * dt; s.y += dy / d * s.v * dt; }
    if (lamp && s.v && !(s.hit > run.t)) { let one = null; near(run, s.x, s.y, 8, f => { one ??= f; }); if (one) { s.hit = run.t + 0.12; hurt(run, one, lamp, {src: 'lamp', dry: true}); } }
    if (d < 20 || s.v && d < s.v * dt + 14) {
      run.orbs.splice(i, 1);
      run.xp += s.n * run.stat.xp * (1 + run.curse * 0.25);
      run.events.push({t: 'orb', c: s.c});
      while (run.xp >= need(run.level)) { run.xp -= need(run.level); run.level++; tune(run); h.hp = Math.min(run.stat.hp, h.hp + run.stat.hp * 0.12); run.queue.push({kind: 'level'}); run.events.push({t: 'level'}); }
    }
  }
  for (let i = run.coins.length - 1; i >= 0; i--) {
    const s = run.coins[i];
    if (s.wait > 0) { s.wait -= dt; s.x += s.vx * dt; s.y += s.vy * dt; if (s.wait <= 0) s.v = 160; continue; }
    const dx = h.x - s.x, dy = h.y - s.y, d = Math.hypot(dx, dy) || 1;
    if (d < pull || s.v) { s.v = Math.min(900, (s.v || 60) + 1100 * dt); s.x += dx / d * s.v * dt; s.y += dy / d * s.v * dt; }
    if (d < 20 || s.v && d < s.v * dt + 14) { run.coins.splice(i, 1); run.coin += often(run, s.n * (1 + run.curse * 0.4)); run.events.push({t: 'coin'}); }
  }
  for (let i = run.treats.length - 1; i >= 0; i--) {
    const s = run.treats[i];
    if (Math.hypot(h.x - s.x, h.y - s.y) > 34) continue;
    run.treats.splice(i, 1);
    if (s.kind === 'injeolmi') { h.hp = Math.min(run.stat.hp, h.hp + run.stat.hp * 0.15); run.cakes++; run.tally.cakes++; run.events.push({t: 'heal', x: h.x, y: h.y}); }
    else if (s.kind === 'mask') run.queue.push({kind: 'mask'});
    else if (s.kind === 'magnet') { for (const o of run.orbs) o.v = 300; for (const c of run.coins) if (!(c.wait > 0)) c.v = 300; run.events.push({t: 'scoop'}); }
    else if (s.kind === 'firework') { run.events.push({t: 'firework', x: h.x, y: h.y}); near(run, h.x, h.y, 470, f => hurt(run, f, 0, {gone: f.boss ? run.boss?.max * 0.05 / run.boss?.parts.length : f.elite ? f.max * 0.05 : f.hp, src: 'firework', dry: true})); }
    else if (s.kind === 'charm') { run.hush = HUSH; run.events.push({t: 'hush', x: h.x, y: h.y}); }
    else gift(run, s.kind === 'fine' ? 'grave' : 'big', s.kind === 'fine');
  }
  for (const p of run.land.crocks) if (!p.used && Math.abs(p.x - h.x) < 40 && Math.abs(p.y - h.y) < 34) {
    p.used = true;
    run.events.push({t: 'crock', x: p.x, y: p.y});
    if (run.roll() < 0.08) run.treats.push({x: p.x, y: p.y, kind: 'injeolmi'});
    else for (let i = 0; i < 3; i++) run.orbs.push({x: p.x + run.roll.range(-26, 26), y: p.y + run.roll.range(-20, 20), n: Math.max(1, Math.round(need(run.level) * 0.04)), c: (run.roll() * 5) | 0, born: run.t});
  }
}
// Coins thrown out in a ring. They lie a moment before they come to you.
export function scatter(run, x, y, sum, most = 7) {
  const n = Math.min(most, Math.max(1, sum));
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + run.roll.range(-0.3, 0.3), v = run.roll.range(110, 230); run.coins.push({x, y, n: Math.floor(sum / n) + (i < sum % n ? 1 : 0), born: run.t, wait: run.roll.range(0.22, 0.4), vx: Math.cos(a) * v, vy: Math.sin(a) * v}); }
}
// The first time anyone comes by, the lamp beside a place takes light and coins spill out: more for those who come running.
function light(run, p, price) {
  const fast = run.hero.v > RUN * run.stat.speed * 1.4, sum = Math.max(3, Math.round(price * (fast ? 0.3 : 0.2))), {x, y} = p.lamp;
  p.lit = run.t || 0.01;
  run.tally.lamps++;
  if (wears(run, 'bune')) tune(run);
  scatter(run, x, y, sum);
  run.events.push({t: 'lamp', x, y, n: sum, fast});
}

// How long you have to stay by each before it opens. A dolmen takes longer, so that nobody calls a lord by mistake.
export const STAY = {jar: 0.45, peddler: 0.5, tavern: 0.5, mortar: 0.5, grave: 0.8, well: 0.6, dolmen: 2, shrine: 4, pass: 1, toad: 0.8, captive: 1.2, foxbead: 1, rollbook: 1};
// Most are touched from right beside them. A shrine is a round to hold, and the gate is wide enough for somebody still rolling.
const REACH = {shrine: 130, pass: 104, jar: 112};
export function visit(run, dt) {
  const h = run.hero, price = boxPrice(run), zone = run.land.zone(h.x, h.y);
  // Say where you are once you are properly there.
  if (zone !== run.zone) { run.zone = zone; run.inZone = 0; }
  if ((run.inZone += dt) > 0.8 && run.clock > 20 && !run.been[zone] && Math.hypot(h.x - run.land.start.x, h.y - run.land.start.y) > 480) { run.been[zone] = true; run.events.push({t: 'zone', id: zone}); }
  run.near = null;
  for (const p of run.spots) {
    const dx = p.x - h.x, dy = p.y - h.y;
    if (dx > 420 || dx < -420 || dy > 420 || dy < -420) { if (p.stay) p.stay = 0; p.shut = false; continue; }
    const d = Math.hypot(dx, dy), inside = d < (REACH[p.kind] || p.r + 46);
    if (p.lamp && !p.lit && p.kind !== 'pass' && d < p.r + 96) light(run, p, price);
    if (!inside) p.shut = false;
    // Nobody trades while the lord is up.
    if (p.used || p.gone || run.boss && p.kind !== 'jar') continue;
    if (!p.secret && d < p.r + 170 && (!run.near || d < run.near.d)) run.near = {p, d};
    if (p.kind === 'sotdae') { if (d < 54 && h.air && h.z - p.z > p.perch) { p.used = true; run.tally.places++; run.tally.sotdae++; gift(run, 'sotdae'); run.events.push({t: 'box', x: p.x, y: p.y, z: p.perch}); } continue; }
    // The gate forgets slowly: whoever hops about in it still gets through.
    if (!inside || p.shut) { p.stay = Math.max(0, (p.stay || 0) - dt * (p.kind === 'pass' ? 0.25 : 0.6)); if (!p.stay) p.hurt = 0; continue; }
    // Whoever keeps a stall does not stop somebody who cannot pay.
    if (p.kind === 'peddler' && run.coin < askPrice(run)) { if (!p.met) { p.met = true; run.tally.peddlers++; } continue; }
    if (p.kind === 'jar' && !p.first && run.coin < price || p.kind === 'tavern' && run.coin < mealPrice(run) || p.kind === 'mortar' && !poundable(run).length || p.kind === 'dolmen' && (run.t < OPENS || run.beaten) || p.kind === 'toad' && !run.cakes || p.quest === 'asked') continue;
    if (p.kind === 'shrine' && !p.stay) p.hurt = run.tally.wounds;
    p.stay = (p.stay || 0) + dt;
    if (p.stay < STAY[p.kind]) continue;
    p.stay = 0;
    if (p.kind === 'jar') { if (!p.first) { run.coin -= price; run.opened++; } p.used = true; run.jars++; run.tally.jars = Math.max(run.tally.jars, run.jars); run.tally.places++; run.events.push({t: 'box', x: p.x, y: p.y}); if (p.first) handsel(run); else gift(run, 'jar'); }
    else if (p.kind === 'dolmen') { p.used = p.gone = true; summon(run, p.x, p.y); }
    else if (p.kind === 'grave') {
      // Whoever lies here gets up angry, with thirty more behind.
      p.used = true; run.tally.places++;
      chief(run, run.roll.pick(run.town || run.t > 170 ? ['brute', 'gloom', 'bulga'] : ['brute', 'gloom']), p.x, p.y + 10, {grave: true});
      for (let i = 0, n = mourners(run); i < n; i++) { const a = i / n * 6.283, r = run.roll.range(170, 250); const {kind, ...g} = someGhost(run); hatch(run, kind, clampIn(p.x + Math.cos(a) * r), clampIn(p.y + Math.sin(a) * r), g); }
      run.events.push({t: 'grave', x: p.x, y: p.y});
    }
    else if (p.kind === 'pass') {
      // A mask still lying about comes along.
      const i = run.treats.findIndex(s => s.kind === 'mask');
      if (i >= 0) { run.treats.splice(i, 1); run.queue.push({kind: 'mask'}); }
      run.queue.push({kind: 'road', place: p});
    }
    else if (p.kind === 'toad') { p.used = true; run.cakes--; run.aid = {kind: 'toad', wait: 1}; run.tally.places++; run.events.push({t: 'friend', id: 'toad', x: p.x, y: p.y}); }
    else if (p.kind === 'captive') { p.used = p.gone = true; run.aid = {kind: 'captive', wait: 1}; run.tally.places++; run.events.push({t: 'friend', id: 'captive', x: p.x, y: p.y}); }
    else if (p.kind === 'foxbead' || p.kind === 'rollbook') challenge(run, p);
    else if (p.kind === 'peddler') { if (!p.met) { p.met = true; run.tally.peddlers++; } p.stock = p.stock ? p.stock.map(o => ({...o, price: askPrice(run)})) : wares(run); run.queue.push({kind: 'peddler', place: p, options: p.stock, veiled: !!wears(run, 'imae') && !wears(run, 'imae').gold}); }
    else if (p.kind === 'tavern') run.queue.push({kind: 'tavern', place: p, options: [{id: 'eat', price: mealPrice(run)}, {id: 'pack', price: mealPrice(run), off: run.meal}]});
    else if (p.kind === 'shrine') run.queue.push({kind: 'shrine', place: p, options: Object.keys(VOWS).map(id => ({id}))});
    else if (p.kind === 'mortar') run.queue.push({kind: 'mortar', place: p, options: poundable(run).map(id => ({id, to: ground(run, id)}))});
    else if (p.kind === 'well') run.queue.push({kind: 'well', place: p});
  }
}
// The mortar pounds one treasure into another as rare, of your way when there is one. What is not of your way comes first.
export const poundable = run => ALL.filter(k => run.relics[k] && RELICS[k].grade < 3).sort((a, b) => (RELICS[a].way === run.way) - (RELICS[b].way === run.way) || run.relics[b] - run.relics[a]).slice(0, 4);
export function ground(run, id) {
  const others = ALL.filter(k => k !== id && RELICS[k].grade === RELICS[id].grade && (!run.open || run.open.relics.includes(k))), own = others.filter(k => RELICS[k].way === run.way);
  return run.roll.pick(own.length ? own : others);
}
// The free jar at the start: something of the hero's own way, or whatever the ledger opened last.
function handsel(run) {
  // The night's first is the hero's own; in the villages after that it follows the way you have taken.
  const way = run.way || HEROES[run.hero.kind].way, id = run.town ? run.roll.pick(ALL.filter(k => RELICS[k].way === way && RELICS[k].grade < 2 && (!run.open || run.open.relics.includes(k)))) : run.fresh?.find(k => RELICS[k]) || HEROES[run.hero.kind].first;
  take(run, id);
  run.queue.push({kind: 'box', id, from: 'jar'});
}
// Two things lie about that nobody will tell you of. Touch one and its owner comes to see who did.
function challenge(run, p) {
  p.quest = 'asked';
  const fox = p.kind === 'foxbead', id = fox ? 'fox' : 'reaper';
  run.events.push({t: 'asked', id, x: p.x, y: p.y});
  for (let i = 0; i < (fox ? 40 : 24); i++) { const a = i / (fox ? 40 : 24) * 6.283, r = 210 + i % 2 * 60; hatch(run, fox ? 'wisp' : 'crowd', clampIn(p.x + Math.cos(a) * r), clampIn(p.y + Math.sin(a) * r), {look: 1}); }
  for (const kind of fox ? ['gloom'] : ['brute', 'brute']) { const a = run.roll() * 6.283; chief(run, kind, clampIn(p.x + Math.cos(a) * 240), clampIn(p.y + Math.sin(a) * 240), {quest: id, spot: p}); }
}
