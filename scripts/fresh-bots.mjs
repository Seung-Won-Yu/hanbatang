// Plays the night without a screen, to compare ways of moving and choosing on the same hills.
//   node scripts/fresh-bots.mjs [seeds] [hero,hero] [walk,run,hold,stand]      one JSON line per run
// hold runs until STILL seconds and then never moves again; stand never moves at all.
// CALL is the second of each night it goes to the dolmen; It goes home once it has won; with STAY=1 it stays till it drops.
// BOOK=new plays with only what an empty ledger has open; WELLS=2 stakes the wells of the first two villages.
// LAG=0.2 gives it a person's hands: where it steers and stops is that many seconds late, since its own answer to everything is instant. Hops stay on the beat, which people do keep.
// WAY=stand has the first mask be one of that way, to weigh the ways against each other.
import {fileURLToPath} from 'node:url';
import {affords, askPrice, boxPrice, choose, mealPrice, newRun, step} from '../src/fresh/rules/run.js';
import {SIZE} from '../src/fresh/rules/land.js';
import {advise} from '../src/fresh/rules/cards.js';
import {RELICS, RIPE} from '../src/fresh/rules/goods.js';
import {emptyBook, terms} from '../src/fresh/rules/ledger.js';
import {TALS} from '../src/fresh/rules/masks.js';
import {within} from '../src/fresh/rules/signs.js';
import {fit, follow, lens, settle} from '../src/fresh/view/lens.js';

const STILL = +(process.env.STILL || 240), CALL = +(process.env.CALL || 420), HOME = !process.env.STAY, WELLS = +(process.env.WELLS || 0), WAY = process.env.WAY, LAG = Math.round((process.env.LAG || 0) * 60), BOOK = process.env.BOOK === 'new' ? {open: terms(emptyBook()).open} : {};
// Chooses as someone who has understood the cards: raise one weapon, take its skill, keep to one way of treasure.
export function pickFor(run, home = HOME) {
  const m = run.menu, best = score => { let at = null, top = 0; m.options.forEach((o, i) => { const v = score(o, i); if (v > top) { top = v; at = i; } }); return at; }, worth = id => (RELICS[id].way === run.way ? 2 : 0) + RELICS[id].grade + 0.1;
  if (m.kind === 'level') return advise(run, m.options);
  if (m.kind === 'mask') return best(o => (WAY && !run.tals.length && TALS[o.id].way === WAY ? 9 : TALS[o.id].way === run.way ? 2 : 1) + (o.id === 'jji' ? 0.5 : o.id === 'yangban' ? 0.2 : 0));
  if (m.kind === 'road') return m.options ? best(o => worth(o.id)) : null;
  if (m.kind === 'win') return home ? 0 : 1;
  if (m.kind === 'well') return run.town < WELLS ? 0 : null;
  if (m.kind === 'peddler') return best(o => run.coin >= o.price ? worth(o.id) : 0);
  if (m.kind === 'shrine') return run.seed % 3;
  if (m.kind === 'mortar') return RELICS[m.options[0].id].way !== run.way && RELICS[m.options[0].to].way === run.way ? 0 : null;
  if (m.kind === 'tavern') return run.hero.hp < run.stat.hp * 0.45 && run.coin >= m.options[0].price ? 0 : !m.options[1].off && run.coin >= m.options[1].price ? 1 : null;
  return null;
}
export function play({hero, seed, style, limit = 3000, call = CALL, home = HOME, from = null, watch = null}) {
  const run = from || newRun({hero, seed, ...BOOK}), runner = style === 'run' || style === 'hold', out = {x: 0, y: 0, tap: false, hold: false, slide: false}, nights = [], hands = [], folds = [], cam = lens();
  // It looks through a phone held upright.
  settle(cam, run); fit(cam, run, 390, 844);
  const MID = SIZE / 2;
  let a = run.land.down, menus = 0, crowd = 0, k90 = 0, k150 = 0, d150 = 0, pace = 0, beats = 0, n = 0, still = -1, k0 = 0, k30 = 0, most = 0, boss = null, went = 0, risen = null, curl = null, spun = 0, loops = 0, camp = 0, rested = 0;
  while (!run.over && run.clock < limit) {
    if (WAY && run.menu?.kind === 'mask' && !run.tals.length) run.menu.options[0] = {id: Object.keys(TALS).find(k => TALS[k].way === WAY)};
    if (run.menu) { const {town} = run; menus++; choose(run, pickFor(run, home)); if (run.fold > folds.length) folds.push(Math.round(run.clock)); if (run.town !== town) { settle(cam, run); fit(cam, run, 390, 844); } continue; }
    if (run.frame % 4 === 0 || !run.frame) {
      const h = run.hero;
      let gx = 0, gy = 0, aim = null, at = 1e9;
      const g = Math.hypot(MID - h.x, MID - h.y) || 1, inward = Math.max(0, g / (MID - 300) - 0.6);
      gx = (MID - h.x) / g * inward; gy = (MID - h.y) / g * inward;
      for (const s of run.orbs) { const d = Math.hypot(s.x - h.x, s.y - h.y); if (d < at && d < 420) { at = d; aim = s; } }
      // What is worth walking to now: anything it can open, else the nearest lamp still dark. The way on, once there is one.
      const wants = p => !p.used && !p.gone && !p.shut && (p.kind === 'pass' || p.kind === 'jar' && (p.first || run.coin >= boxPrice(run)) || p.kind === 'peddler' && run.coin >= askPrice(run) || p.kind === 'tavern' && run.coin >= mealPrice(run) * 2 && (!run.meal || h.hp < run.stat.hp * 0.45) || p.kind === 'shrine' && run.t > 60 && run.foes.length < 200 || p.kind === 'grave' && run.level > 7 && run.t < 330 && h.hp > run.stat.hp * 0.6 || p.kind === 'well' && run.town < WELLS && run.t > 90 || p.kind === 'dolmen' && run.t > call && !run.beaten);
      const cost = p => Math.hypot(p.x - h.x, p.y - h.y) * (p.kind === 'dolmen' || p.kind === 'pass' ? 0.12 : p.kind === 'peddler' && rich ? 0.3 : wants(p) ? 1 : 1.5);
      // With a purse for three it goes to spend it, as the picture beside the purse says to.
      const rich = affords(run) > 2;
      let want = null, low = 1e9;
      for (const p of run.land.places) if (wants(p) || p.lamp && !p.lit && p.kind !== 'pass' && crowd < 9) { const c = cost(p); if (c < low) { low = c; want = p; } }
      // Orbs close by bend the way there; they do not decide it.
      const pick = aim && at < 190 ? aim : null;
      if (want && !run.boss) { aim = want; if (pick && !(want.stay > 0)) { gx += (pick.x - h.x) / at * 0.8; gy += (pick.y - h.y) / at * 0.8; } }
      // A mask or a treasure on the ground is worth going out of the way for.
      const prize = run.treats.find(s => ['mask', 'box', 'fine'].includes(s.kind) && Math.hypot(s.x - h.x, s.y - h.y) < 700);
      if (prize && !run.boss) aim = prize;
      const L = run.boss, shut = run.signs.find(s => s.shape === 'noose' && within(s, h.x, h.y));
      if (L) { const d = Math.hypot(L.x - h.x, L.y - h.y); aim = d > (L.id === 'thief' ? 150 : 200) ? L : null; }
      if (shut) aim = {x: shut.x + Math.cos(shut.a) * 260, y: shut.y + Math.sin(shut.a) * 260};
      if (aim) { const d = Math.hypot(aim.x - h.x, aim.y - h.y) || 1, k = shut ? 4 : 1; gx += (aim.x - h.x) / d * k; gy += (aim.y - h.y) / d * k; if (aim.stay > 0 && d < 60) { gx *= 0.1; gy *= 0.1; } }
      // Hale and on the way to the dolmen, it goes through the crowd instead of round it.
      // Look a little way along sixteen headings and take the best; a habit only changes what counts as good.
      const v = Math.max(120, h.v), fast = h.v / 172, close = run.foes.filter(f => !f.off && !(f.ally > 0) && Math.hypot(f.x - h.x, f.y - h.y) < v * 0.8 + 70 + (f.big ? f.r : 0));
      const dive = runner && hero === 'dokkaebi' && h.vigor > 0.9 && h.hp > run.stat.hp * 0.35, skate = runner && (hero === 'haetae' && fast > 1.15 || hero === 'fox' || hero === 'reaper' && run.named.length > 7), bold = (aim?.kind === 'dolmen' || aim?.kind === 'pass') && h.hp > run.stat.hp * 0.5, ring = !bold && runner && hero === 'sangmo' && close.length > 3 && run.clock > spun;
      // The dancer runs in rings: round to one side, wide enough to take in whoever is following.
      if (ring) curl = curl === null ? Math.atan2(h.vy, h.vx) : curl + 0.0667 * v / 78 * (run.seed & 1 ? 1 : -1); else curl = null;
      let top = -1e9;
      for (let i = 0; i < 16; i++) {
        const w = i / 16 * 6.2832, cx = Math.cos(w), cy = Math.sin(w);
        let score = (gx * cx + gy * cy) * 1.2 + (h.vx * cx + h.vy * cy) / v * (runner ? 0.9 : 0.3);
        for (const t of [0.14, 0.34, 0.62]) {
          const x = h.x + cx * v * t, y = h.y + cy * v * t;
          for (const f of close) {
            if (f.held > 0 || f.mild) continue;
            const q = Math.hypot(f.x + (h.x - f.x) * (f.boss ? 0 : 0.3 * t) - x, f.y + (h.y - f.y) * (f.boss ? 0 : 0.3 * t) - y), r = f.r + 34;
            if (q < r) score += (1 - q / r) * (f.open ? 0 : dive ? 0.5 : skate && !f.big ? 0.25 : (f.big ? -5 : -3) * (bold ? 0.12 : 1)) * (1.2 - t);
          }
          for (const p of run.land.near(x, y)) { if (p.gone || p === aim) continue; const t0 = p.ll ? Math.max(0, Math.min(1, ((x - p.x) * p.dx + (y - p.y) * p.dy) / p.ll)) : 0, q = Math.hypot(x - p.x - (p.dx || 0) * t0, y - p.y - (p.dy || 0) * t0); if (q < p.r + 22) score -= 1.1 * (1.1 - t); }
          // Red ground is there to be seen: walk round what is burning, and out of what is about to land.
          for (const z of run.zones) if (z.foul && (z.fan ? within({...z, shape: 'fan'}, x, y, 14) : Math.hypot(z.x - x, z.y - y) < z.r + 14)) score -= 2.6;
          for (const s of run.signs) if (!s.soft && s !== shut && within(s, x, y, 14)) score -= s.left < 0.75 ? 3.4 : 1.4;
        }
        if (ring) score += Math.cos(w - curl) * 2.2;
        if (score > top) { top = score; a = w; }
      }
      crowd = close.length;
      // One ring closed is enough: off to the next place, unless there is nowhere to be.
      if (run.tally.bursts > loops) { loops = run.tally.bursts; if (aim && !run.boss) spun = run.clock + 4; }
      // Whoever gathers what works standing still does stand still: plants himself in a crowd for a few seconds, and goes when it hurts or the ground reddens.
      const calm = runner && !process.env.NOCAMP && run.way === 'stand' && run.clock > 60 && (run.close < (camp ? 18 : 12) || run.heat > 0.9) && !(run.boss && aim) && !shut && !prize && h.hp > run.stat.hp * (camp ? 0.35 : 0.5) && !close.some(f => f.big && !f.mild && Math.hypot(f.x - h.x, f.y - h.y) < f.r + 74)
        && !run.signs.some(s => !s.soft && s.left < 1 && within(s, h.x, h.y, 16)) && !run.zones.some(z => z.foul && Math.hypot(z.x - h.x, z.y - h.y) < z.r + 16) && !(aim?.kind === 'dolmen' || aim?.kind === 'pass');
      // Counted within the same reach whether running or not, or slowing down would look like being alone.
      const about = calm ? run.foes.filter(f => !f.off && !(f.ally > 0) && Math.hypot(f.x - h.x, f.y - h.y) < 280).length : 0;
      if (camp && (!calm || run.clock - camp > 8 || about < 3 && !run.boss && run.heat < 0.9)) { rested = run.clock - (run.clock - camp > 8 ? 0 : 1); camp = 0; } else if (!camp && calm && (about > 7 || run.boss || run.heat > 0.9) && run.clock - rested > 1.5) camp = run.clock;
    }
    out.x = Math.cos(a); out.y = Math.sin(a);
    const h = run.hero, gate = run.way2;
    // Anybody would stop dead in the gate once they had got to it.
    if (gate && Math.hypot(gate.x - h.x, gate.y - h.y) < 84) out.x = out.y = 0;
    if (style === 'stand' || style === 'hold' && run.clock > STILL) { if (still < 0) { still = run.clock; k0 = run.tally.kills; } out.x = out.y = 0; out.tap = false; if (run.clock - still < 30) k30 = run.tally.kills - k0; }
    else out.tap = runner && !(crowd > 3 && (hero === 'haetae' || hero === 'sangmo')) && (!h.air ? h.sinceLand > 0.02 && h.sinceLand < 0.1 || h.sinceLand > 0.5 : h.jumps > 0 && h.vz < -120);
    if (camp) out.x = out.y = 0;
    hands.push([out.x, out.y]); if (hands.length > LAG + 1) hands.shift();
    [out.x, out.y] = hands[0];
    if (!out.x && !out.y) out.tap = false;
    out.hold = false;
    const town = run.town;
    if (run.boss && run.boss !== boss) { boss = run.boss; went = run.t; }
    step(run, out);
    follow(cam, run, 1 / 60);
    watch?.(run);
    if (run.beaten && risen !== run.beaten) { risen = run.beaten; nights.push({town, call: Math.round(went), fight: Math.round(run.t - went), level: run.level, relics: Object.values(run.relics).reduce((p, q) => p + q, 0), kills: run.tally.kills, chain: +run.chain.all.toFixed(2), tals: run.tals.length, hp: Math.round(run.hero.hp / run.stat.hp * 100)}); }
    most = Math.max(most, run.foes.length);
    if (run.clock <= 90) k90 = run.tally.kills;
    if (run.clock <= 150) { k150 = run.tally.kills; n++; pace += run.hero.v / 172; beats += run.hero.chain; d150 = Object.values(run.tally.dmg).reduce((p, q) => p + q, 0); }
    run.events.length = 0;
  }
  const d = run.tally.dmg, sum = Object.values(d).reduce((p, q) => p + q, 0) || 1, own = (d[hero] || 0) + {dokkaebi: ['club', 'burst'], haetae: ['scale', 'ram', 'shard'], rabbit: ['ricecake'], sangmo: ['streamer', 'lasso'], fox: ['bead', 'charm'], reaper: ['roll']}[hero].reduce((s, k) => s + (d[k] || 0), 0);
  return {hero, style, seed, t: Math.round(run.clock), town: run.town, tt: Math.round(run.t), won: !!run.won, stars: run.stars, stood: still < 0 ? 0 : Math.round(run.clock - still), melt: +(k30 / Math.min(30, Math.max(1, run.clock - still))).toFixed(1), grown: run.tally.grown, grownAt: Math.round(run.tally.grownAt || 0), joyed: Math.round(run.tally.joyed || 0), most, cause: run.cause, kills: run.tally.kills, k90, k150, d150: Math.round(d150), pace: +(pace / n).toFixed(2), beats: +(beats / n).toFixed(2), bursts: run.tally.bursts, level: run.level, relics: Object.values(run.relics).reduce((p, q) => p + q, 0), chain: +run.chain.all.toFixed(2), burst: Math.round(run.burst), folds, linked: run.tally.linked, fastest: Math.round(run.tally.fastest), way: run.way, own: +(own / sum).toFixed(2), first: run.tally.first && Math.round(run.tally.first), menus, coin: Math.round(run.coin), lamps: run.tally.lamps, places: run.tally.places, chiefs: run.tally.chiefs, tals: run.tals.map(t => t.id + (t.gold ? '*' : '')).join(), nights, top: Object.entries(d).sort((p, q) => q[1] - p[1]).slice(0, 3).map(([k, v]) => `${k}${Math.round(v / sum * 100)}`).join(' ')};
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , n = '4', heroes = 'dokkaebi,haetae,rabbit,sangmo,fox,reaper', styles = 'walk,run'] = process.argv;
  for (const hero of heroes.split(',')) for (const style of styles.split(',')) for (let s = 1; s <= +n; s++) console.log(JSON.stringify(play({hero, style, seed: s * 101})));
}
