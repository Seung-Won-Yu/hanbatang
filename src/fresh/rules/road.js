// From one village to the next: arriving, what is owed for leaving early, and what comes after the last lord.
import {raise} from './land.js';
import {owing} from './chain.js';
import {plan} from './chiefs.js';
import {gild} from './masks.js';
import {LAST, STAR, STARS} from './towns.js';
import {scatter, boxPrice} from './village.js';
import {tune} from './run.js';
import {RELICS} from './goods.js';

// Everything that belongs to one village and not to the one who walks through it.
export function arrive(run, town) {
  const land = run.land = raise((run.seed ^ town * 0x9e3779b1) >>> 0, town, run.secrets), s = land.start, h = run.hero;
  Object.assign(h, {x: s.x, y: s.y, z: land.height(s.x, s.y), vx: Math.cos(land.down) * 60, vy: Math.sin(land.down) * 60, vz: 0, v: 60, air: false, face: land.down, safe: 1.2, tied: 0, chain: 0, steps: 0, keep: 0, sinceLand: 9, sinceTap: 9, airT: 0, jumps: 0, slide: false, trail: []});
  Object.assign(run, {
    town, t: 0, risen: false, over8: false, spots: [...land.places, ...land.hidden], foes: [], shots: [], signs: [], zones: [], blasts: [], orbs: [], coins: [], treats: [], links: [], fuses: [], due: owing(), named: [], lines: 0,
    fell: {x: s.x, y: s.y}, swell: 0, row: null, boss: null, beaten: null, rush: null, way2: null, opened: 0, jars: 0, spawn: 0, waves: 0, greet: 0, called: 0, warned: false, masked: false, dropAt: 0, zone: null, inZone: 0, been: {}, hush: 0, aid: null, cakes: 0, near: null,
    picks: {again: 1, pass: 1, ban: 1}, before: run.tally.kills,
    eye: {...run.eye, dx: 0, dy: 0}, // the camera is set down on him anew, but not until the first step is over
  });
  run.chiefs = plan(run);
}
// Stars are counted by when you go, not by when you called: one for every minute short of nine.
export const starsNow = run => run.town < LAST ? Math.max(0, Math.min(STARS, Math.floor((STAR - run.t) / 60))) : 0;
export const RAIN = 3.6; // seconds of nothing but rain, after the last of them
export function fellLord(run, L) {
  run.beaten = {id: L.id, t: run.t, x: L.x, y: L.y};
  run.tally.lords++;
  run.hero.safe = Math.max(run.hero.safe, 1);
  scatter(run, L.x, L.y, Math.round(boxPrice(run) * 2.5), 16);
  run.events.push({t: 'lord', id: L.id, x: L.x, y: L.y, last: run.town === LAST});
  const gold = run.town < LAST && gild(run);
  if (gold) run.events.push({t: 'gold', id: gold});
  if (run.town < LAST) { const p = run.land.open(L.x, L.y); run.spots.push(p); run.way2 = p; run.events.push({t: 'pass', x: p.x, y: p.y}); }
  // It is won here and now, whatever happens after.
  else { run.won = {t: run.clock, kills: run.tally.kills}; run.nextChief = run.t + 60; run.after = RAIN; run.events.push({t: 'win'}); }
}
// Standing in the gate. What you made of this village, then a treasure for every star. Until the first of them is taken you may still turn `back`.
export function setOut(run, menu) {
  const stars = starsNow(run);
  Object.assign(menu, {back: true, left: stars, stars, kills: run.tally.kills - run.before, t: run.t, gold: run.tals.find(t => t.town === run.town && t.gold)?.id, to: run.town + 1});
  // The gate lays out the same three however often you look in.
  if (stars) menu.options = run.way2.offer ??= prizes(run);
}
// From here there is no turning back, and the stars are yours.
export function leave(run, menu) {
  if (!menu.back) return;
  menu.back = false;
  run.stars += menu.stars;
  run.tally.stars += menu.stars;
  if (run.curse > (run.cursed || 0)) run.tally.wells++;
  run.cursed = run.curse;
}
export function prizes(run) {
  const known = Object.keys(RELICS).filter(k => RELICS[k].grade > 1 && (!run.open || run.open.relics.includes(k))), list = [];
  while (list.length < 3) { const id = run.roll.weighted(known.filter(k => !list.includes(k)), k => (RELICS[k].way === run.way ? 3 : 1) * (RELICS[k].grade > 2 ? 0.45 : 1)); list.push(id); }
  return list.map(id => ({id}));
}
export function cross(run) {
  run.hero.hp = run.stat.hp;
  // What you began with grows with every village you leave behind you.
  run.arms[0].dmg *= 1.35;
  arrive(run, run.town + 1);
  tune(run);
  run.events.push({t: 'town', id: run.town});
}
