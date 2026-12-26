// How one fallen ghost takes the next with it. Every fall may leave one more owing, and each of the six ways
// collects in its own shape: rocket into the thick of them, bolt to the farthest, rope round a knot of neighbours,
// tteok outward from where you last came down, coins wherever money lies, thorn from the nearest backwards.
// A share of it is always collected the hero's own way, so that no two of them melt a crowd alike.
import {hurt, near, often} from './run.js';

const BEAT = {rocket: 0.14, bolt: 0.07, rope: 0.15, tteok: 0.15, coins: 0.12, thorn: 0.09, dokkaebi: 0.19, haetae: 0.12, rabbit: 0.16, sangmo: 0.2, fox: 0.1, reaper: 0.22}; // seconds between goes
const TAKE = {rocket: 5, bolt: 1, rope: 7, tteok: 6, coins: 4, thorn: 1, dokkaebi: 9, haetae: 6, rabbit: 6, sangmo: 8, fox: 3, reaper: 9};                  // how many one go takes
const GOES = {rocket: 4, bolt: 5, rope: 4, tteok: 5, coins: 4, thorn: 6, dokkaebi: 3, haetae: 4, rabbit: 4, sangmo: 3, fox: 6, reaper: 2};                  // goes at one beat
const WIDE = {rocket: 64, bolt: 52, rope: 64, tteok: 66, coins: 58, thorn: 46, dokkaebi: 78, haetae: 63, rabbit: 62, sangmo: 72, fox: 50, reaper: 40};
// What the hero's own share weighs against all the treasures together, before the first weapon is grown and after.
export const OWN = [0.5, 1];
export const FLY = 0.24, PULL = 0.32; // an arrow's way down, and how long a rope draws tight

export const owing = () => Object.fromEntries(Object.keys(BEAT).map(id => [id, {wait: 0, from: []}]));
export function link(run, f) {
  const {all, kinds} = run.chain;
  if (!all || f.spent || run.roll() >= all) return;
  const {from} = run.due[kinds.length > 1 ? run.roll.weighted(kinds, k => k.v).id : kinds[0].id];
  if (from.length < 260) from.push(f);
}

const big = f => f.elite || f.boss;
const seen = (run, f) => Math.abs(f.x - run.hero.x) < run.eye.x && Math.abs(f.y - run.hero.y) < run.eye.y;
const free = f => !f.dead && !f.tied && !(f.ally > 0) && !big(f);
// The leaders are not carried off. They take one more blow where they stand.
function strike(run, id, f) {
  if (big(f)) hurt(run, f, run.swat, {src: id, dry: true});
  else { run.tally.linked++; if (id === 'haetae') f.stone = 1; hurt(run, f, 0, {gone: f.hp, src: id, dry: true, quiet: true}); }
}
// What the chance holds past its limit reaches further and takes more along for nothing, and leaves nothing owing.
const wide = (run, id) => WIDE[id] * (1 + 0.3 * run.chain.extra);
const spare = (run, n) => run.chain.extra ? often(run, n * run.chain.extra) : 0;
function sweep(run, id, x, y, r, most, owed = most) {
  const got = [], all = most + spare(run, owed);
  near(run, x, y, r, (f, d) => { if (big(f)) strike(run, id, f); else if (!f.tied || id === 'rope') got.push([d, f]); });
  got.sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < got.length && i < all; i++) { if (i >= most) got[i][1].spent = true; strike(run, id, got[i][1]); }
}
const best = (run, score) => { let top = null, at = -Infinity; for (const f of run.foes) if (free(f) && seen(run, f)) { const v = score(f); if (v > at) { at = v; top = f; } } return top; };
const away = (f, o) => (f.x - o.x) ** 2 + (f.y - o.y) ** 2;

// Look at a dozen and go for whoever has the most company.
function thick(run, o) {
  let top = null, at = -1;
  for (let i = 0; i < 14; i++) {
    const f = run.foes[(run.roll() * run.foes.length) | 0];
    if (!f || !free(f) || !seen(run, f)) continue;
    let n = 0;
    near(run, f.x, f.y, 50, () => { n++; });
    if (n > at) { at = n; top = f; }
  }
  return top ?? best(run, f => -away(f, o));
}
// Something that comes down on the thick of them a moment later.
const drop = (id, t) => (run, o, m) => {
  const f = thick(run, o);
  if (!f) return false;
  run.fuses.push({id, t, x: f.x, y: f.y, r: wide(run, id), m});
  return {x: f.x, y: f.y, wait: t};
};

const SHAPE = {
  // The club comes down in a pillar of gold. Whoever is in front turns to stone and breaks. Cakes fall from the moon.
  dokkaebi: drop('dokkaebi', 0.16),
  haetae(run, o, m) {
    const h = run.hero, p = {x: h.x + Math.cos(h.face) * 80, y: h.y + Math.sin(h.face) * 80}, f = best(run, f => -away(f, p));
    if (!f) return false;
    const at = {x: f.x, y: f.y};
    sweep(run, 'haetae', at.x, at.y, wide(run, 'haetae'), m);
    return at;
  },
  rabbit: drop('rabbit', 0.3),
  // The ribbon ties a knot of them. Fox fire leaps from one to the next. Names are called all over the hill at once.
  sangmo(run, o, m) {
    const f = best(run, f => -away(f, o));
    if (!f) return false;
    const at = {x: f.x, y: f.y};
    sweep(run, 'sangmo', at.x, at.y, wide(run, 'sangmo'), m);
    return at;
  },
  fox(run, o, m) {
    const f = best(run, f => -away(f, o));
    if (!f) return false;
    const at = {x: f.x, y: f.y, from: {x: o.x, y: o.y}};
    sweep(run, 'fox', at.x, at.y, wide(run, 'fox'), m);
    return at;
  },
  reaper(run, o, m) {
    const all = [], n = m + spare(run, m);
    for (let i = 0; i < n * 5 && all.length < n; i++) { const f = run.foes[(run.roll() * run.foes.length) | 0]; if (f && free(f) && seen(run, f)) { if (all.length >= m) f.spent = true; all.push({x: f.x, y: f.y}); strike(run, 'reaper', f); } }
    if (!all.length) { const f = best(run, f => -away(f, o)); if (!f) return false; all.push({x: f.x, y: f.y}); strike(run, 'reaper', f); }
    for (const f of run.foes) if (big(f) && !f.dead && !f.off && !f.body && seen(run, f)) { strike(run, 'reaper', f); break; }
    return {x: all[0].x, y: all[0].y, all};
  },
  rocket(run, o, m) {
    const top = thick(run, o);
    if (!top) return false;
    run.fuses.push({id: 'rocket', t: FLY, x: top.x, y: top.y, r: wide(run, 'rocket'), m});
    return {x: top.x, y: top.y, from: o};
  },
  bolt(run, o, m) {
    const f = best(run, f => away(f, run.hero));
    if (!f) return false;
    const at = {x: f.x, y: f.y, from: o};
    strike(run, 'bolt', f);
    sweep(run, 'bolt', at.x, at.y, wide(run, 'bolt'), m - 1, m);
    return at;
  },
  rope(run, o, m) {
    const f = best(run, f => -away(f, o));
    if (!f) return false;
    const tied = [], all = m + spare(run, m);
    near(run, f.x, f.y, wide(run, 'rope'), g => { if (free(g) && tied.length < all) { if (tied.length >= m) g.spent = true; g.tied = true; g.held = Math.max(g.held || 0, PULL + 0.1); tied.push(g); } });
    run.fuses.push({id: 'rope', t: PULL, x: f.x, y: f.y, tied});
    return {x: f.x, y: f.y};
  },
  tteok(run, o, m) {
    // A swell that starts where you came down and rolls on outwards, then starts again.
    const c = Math.hypot(run.hero.x - run.fell.x, run.hero.y - run.fell.y) < 420 ? run.fell : run.hero, past = run.swell ** 2;
    const f = best(run, f => { const d = away(f, c); return d >= past ? -d : -1e7 - d; });
    if (!f) return false;
    run.swell = away(f, c) >= past ? Math.sqrt(away(f, c)) + 16 : 0;
    const at = {x: f.x, y: f.y};
    sweep(run, 'tteok', at.x, at.y, wide(run, 'tteok'), m);
    return at;
  },
  coins(run, o, m) {
    // From coin to coin. With none lying about it settles for whoever is next to the one that fell.
    let at = null, far = 1e9;
    for (let i = 0, n = Math.min(40, run.coins.length), s = (run.roll() * run.coins.length) | 0; i < n; i++) {
      const c = run.coins[(s + i) % run.coins.length], d = away(c, o);
      if (c.v || d >= far || !seen(run, c)) continue;
      let any = false;
      near(run, c.x, c.y, WIDE.coins * 0.8, f => { any ||= free(f); });
      if (any) { far = d; at = {x: c.x, y: c.y}; }
    }
    if (!at) { const f = best(run, f => -away(f, o)); if (!f) return false; at = {x: f.x, y: f.y}; }
    sweep(run, 'coins', at.x, at.y, wide(run, 'coins'), m);
    return at;
  },
  thorn(run, o, m) {
    const h = run.hero, last = run.row, f = best(run, last ? g => (away(g, h) > away(last, h) ? 0 : -1e7) - away(g, last) : g => -away(g, h));
    if (!f) return false;
    const at = {x: f.x, y: f.y};
    run.row = Math.sqrt(away(at, h)) < 260 ? at : null; // on to the one behind, or back to the front
    strike(run, 'thorn', f);
    sweep(run, 'thorn', at.x, at.y, wide(run, 'thorn'), m - 1, m);
    return at;
  },
};

export function stepLinks(run, dt) {
  for (let i = run.fuses.length - 1; i >= 0; i--) {
    const u = run.fuses[i];
    if ((u.t -= dt) > 0) continue;
    run.fuses.splice(i, 1);
    if (u.id === 'rope') { for (const f of u.tied) if (!f.dead) { f.tied = false; strike(run, 'rope', f); } near(run, u.x, u.y, wide(run, 'rope'), f => { if (big(f)) strike(run, 'rope', f); }); }
    else sweep(run, u.id, u.x, u.y, u.r, u.m);
  }
  for (const {id} of run.chain.kinds) {
    const q = run.due[id];
    if ((q.wait -= dt) > 0 || !q.from.length) continue;
    q.wait = BEAT[id];
    // When far more is owed than one beat can show, each go takes a bigger bite.
    const bite = Math.max(TAKE[id], Math.ceil(q.from.length / GOES[id] / 1.5));
    for (let n = 0; n < GOES[id] && q.from.length; n++) {
      const m = Math.min(bite, q.from.length), at = SHAPE[id](run, q.from[0], m);
      if (!at) { q.from.length = 0; break; }
      q.from.splice(0, m);
      run.events.push({t: 'chain', kind: id, r: wide(run, id), ...at});
    }
  }
}
