// A run folded small enough to put away, and opened again another day. The ground is not kept: the same seed raises the same hills.
// The crowd is not kept either; it comes back by itself within a few seconds. Leaders and a lord that were up get up again, as hurt as they were.
// What still lay on the ground, coins and orbs, is counted as picked up.
import {dice} from './dice.js';
import {ARMS, GRADES} from './goods.js';
import {HEROES} from './heroes.js';
import {SIGNATURE} from './arms.js';
import {newRun, tune} from './run.js';
import {edge, greeted} from './foes.js';
import {chief} from './chiefs.js';
import {again, summon} from './lords.js';

// Two: the first jar stands further off than it did, so a run put away on the old ground would open on another one.
const VERSION = 2;
// Everything about a run that is plain data and cannot be worked out again.
const PLAIN = ['clock', 't', 'level', 'xp', 'coin', 'curse', 'cursed', 'meal', 'fed', 'stars', 'way', 'burst', 'fold', 'names', 'after', 'stay', 'won', 'nextChief', 'armCap', 'called', 'warned', 'masked', 'risen', 'over8', 'dropAt', 'opened', 'jars', 'cakes', 'waves', 'greet', 'taught', 'rush', 'before', 'was', 'beaten', 'knell', 'grind', 'spree', 'boon', 'hush', 'root'];
const DEEP = ['skills', 'relics', 'sown', 'vows', 'tals', 'extra', 'banned', 'picks', 'been', 'met', 'done', 'chiefs', 'tally', 'paid', 'unlocked', 'treats', 'aid'];
const copy = v => JSON.parse(JSON.stringify(v ?? null));

// The places the ground came with. The gate that opens where a lord fell is told apart.
const standing = run => [...run.land.places, ...run.land.hidden].filter(p => p !== run.way2);

export function freeze(run) {
  if (run.over) return null;
  const h = run.hero, spots = standing(run), menu = run.menu ? [run.menu] : [];
  const kept = {
    v: VERSION, seed: run.seed, town: run.town, pass: run.pass, open: run.open, fresh: run.fresh, secrets: run.secrets,
    hero: {kind: h.kind, x: Math.round(h.x), y: Math.round(h.y), hp: h.hp, vigor: h.vigor, body: h.body},
    // Cards and a mask that were waiting go on waiting. What was only being looked at can be walked up to again.
    // Somebody in the gate may have taken a treasure for a star already, so that paper is kept as it is.
    owed: [...menu, ...run.queue].filter(m => ['level', 'mask', 'win', 'road'].includes(m.kind)).map(({place, ...m}) => copy(m)),
    spots: spots.map(p => (p.used ? 1 : 0) | (p.gone ? 2 : 0) | (p.met ? 4 : 0) | (p.lit ? 8 : 0)), crocks: run.land.crocks.map((p, i) => p.used ? i : -1).filter(i => i >= 0),
    gate: run.way2 && {x: run.way2.x, y: run.way2.y, offer: copy(run.way2.offer)}, lord: run.boss && {part: run.boss.hp / run.boss.max, max: run.boss.max, dmg: run.boss.dmg, heads: run.boss.each && run.boss.parts.slice(1).map(({hp, max, off, back, gone}) => ({hp, max, off, back, gone}))},
    alive: run.foes.filter(f => f.chief && !f.dead && !f.quest).map(f => ({kind: f.kind, grave: f.grave || undefined, hp: f.hp, max: f.max, lean: f.lean, dmg: f.dmg, meek: f.meek, ate: f.ate, gulp: f.gulp, loot: f.loot, left: f.kind === 'yagwang' && f.state !== 'walk' ? Math.max(8, f.rest || f.wait) : 0})),
    stock: spots.map((p, i) => p.stock && [i, p.stock]).filter(Boolean), arms: run.arms.map(({grown, up, ...a}) => copy(a)),
  };
  for (const k of PLAIN) kept[k] = run[k] ?? null;
  for (const k of DEEP) kept[k] = copy(run[k]);
  kept.coin += Math.round(run.coins.reduce((n, c) => n + c.n, 0) * (1 + run.curse * 0.4));
  kept.xp += run.orbs.reduce((n, o) => n + o.n, 0) * run.stat.xp * (1 + run.curse * 0.25);
  return kept;
}
// Nothing at all when the paper is torn or from another edition: a new night is better than a broken one.
export function thaw(kept) {
  try {
    if (kept?.v !== VERSION || !HEROES[kept.hero.kind]) return null;
    const run = newRun({hero: kept.hero.kind, seed: kept.seed, open: kept.open, fresh: kept.fresh, pass: kept.pass, secrets: kept.secrets, town: kept.town}), h = run.hero;
    for (const k of [...PLAIN, ...DEEP]) if (kept[k] !== null && kept[k] !== undefined) run[k] = copy(kept[k]);
    run.arms = kept.arms.map((a, i) => ({...(i ? ARMS[a.id] : SIGNATURE[h.kind]), ...a}));
    if (run.burst) run.fold ||= 1; // nights kept before the chain could burst twice
    if (kept.greet == null) run.greet = greeted(run.t); // and before anybody came to meet you
    tune(run);
    run.events.length = 0;
    const spots = standing(run);
    if (spots.length !== kept.spots.length) return null;
    spots.forEach((p, i) => { const b = kept.spots[i]; p.used = !!(b & 1); p.gone = !!(b & 2); p.met = !!(b & 4); if (b & 8) p.lit = 0.01; });
    for (const i of kept.crocks) if (run.land.crocks[i]) run.land.crocks[i].used = true;
    if (kept.gate) { const p = run.land.open(kept.gate.x, kept.gate.y, true); run.spots.push(p); run.way2 = p; if (kept.gate.offer) p.offer = copy(kept.gate.offer); }
    Object.assign(h, {x: kept.hero.x, y: kept.hero.y, z: run.land.height(kept.hero.x, kept.hero.y), hp: Math.min(run.stat.hp, kept.hero.hp), vigor: kept.hero.vigor, body: kept.hero.body ?? 1, vx: 0, vy: 0, v: 0, safe: 2.5, top: h.top});
    run.fell = {x: h.x, y: h.y};
    run.queue = copy(kept.owed);
    for (const m of run.queue) for (const o of m.options || []) if (o.grade) o.grade = GRADES.find(g => g.name === o.grade.name);
    run.roll = dice((kept.seed ^ Math.round(kept.clock * 977)) >>> 0);
    for (const [i, stock] of kept.stock || []) spots[i].stock = copy(stock);
    for (const {kind, left, hp, ...was} of kept.alive) {
      const f = chief(run, kind, ...edge(run), was);
      f.hp = hp;
      if (left) Object.assign(f, {state: 'flee', wait: left});
    }
    if (kept.lord) again(summon(run, Math.min(4900, h.x + 300), h.y, kept.lord), kept.lord.part, kept.lord.heads);
    return run;
  } catch { return null; }
}
// How it is told on the button: whose, where and how far in.
export const about = kept => kept && {hero: kept.hero.kind, town: kept.town, t: kept.t, won: !!kept.won};
