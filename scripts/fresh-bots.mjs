// Plays the night without a screen, to compare ways of moving and choosing on the same hills.
//   node scripts/fresh-bots.mjs [seeds] [hero,hero] [walk,run,hold,stand]      one JSON line per night
// hold runs until STILL seconds and then never moves again; stand never moves at all.
import {fileURLToPath} from 'node:url';
import {boxPrice, choose, newRun, NIGHT, step} from '../src/fresh/rules/run.js';
import {HUES, PAIRS, RELICS, RIPE, SOAK} from '../src/fresh/rules/goods.js';

const GOALS = Object.values(PAIRS).map(p => p.of), STILL = +(process.env.STILL || 240);
export function pickFor(run, goal) {
  const m = run.menu, like = t => t && goal.includes(t) ? 3 : t ? 1 : 0.6;
  if (m.kind === 'level') {
    let best = 0, top = -1;
    m.options.forEach((o, i) => {
      const own = run.arms.find(a => a.id === o.id);
      const v = o.kind === 'grow' ? 99 : o.kind === 'arm' ? 1.5 + like(o.hue) : o.kind === 'up' ? o.grade.mul * (own.lv < RIPE ? 1.6 : own.big ? 1.4 : 1.1) : o.grade.mul * (['might', 'tempo', 'twin', 'yard', 'tonic'].includes(o.id) ? 1.3 : 0.7);
      if (v > top) { top = v; best = i; }
    });
    return best;
  }
  if (m.kind === 'peddler') { let best = null, top = 0; m.options.forEach((o, i) => { if (!o.sold && run.coin >= o.price) { const v = like(RELICS[o.id].hue) + RELICS[o.id].grade; if (v > top) { top = v; best = i; } } }); return best; }
  if (m.kind === 'shrine') return Object.keys(HUES).indexOf([...goal, run.arms[0].hue].filter(k => run.hues[k] < SOAK).sort((a, b) => run.hues[b] - run.hues[a])[0] || goal[0]);
  if (m.kind === 'mortar') return 0;
  return null;
}
export function play({hero, seed, style, limit = NIGHT + 60}) {
  const run = newRun({hero, seed}), goal = GOALS[seed % 5], runner = style === 'run' || style === 'hold', out = {x: 0, y: 0, tap: false, hold: false, slide: false};
  let a = run.land.down, menus = 0, crowd = 0, k90 = 0, k150 = 0, d150 = 0, pace = 0, beats = 0, n = 0, still = -1, k0 = 0, k30 = 0, most = 0;
  while (!run.over && run.t < limit) {
    if (run.menu) { menus++; const i = pickFor(run, goal); choose(run, i); continue; }
    if (run.frame % 4 === 0 || !run.frame) {
      const h = run.hero;
      let gx = 0, gy = 0, aim = null, at = 1e9;
      const g = Math.hypot(1500 - h.x, 1500 - h.y) || 1, home = Math.max(0, g / 1200 - 0.55);
      gx = (1500 - h.x) / g * home; gy = (1500 - h.y) / g * home;
      for (const s of run.orbs) { const d = Math.hypot(s.x - h.x, s.y - h.y); if (d < at && d < 420) { at = d; aim = s; } }
      const want = run.land.places.filter(p => !p.used && !p.gone && (p.kind === 'jar' && (p.first || run.coin >= boxPrice(run)) || p.kind === 'peddler' && run.coin > 60 && (p.rest || 0) <= 0 && !p.stock?.every(o => o.sold) || p.kind === 'shrine' && run.t > 60 && run.foes.length < 200 || p.kind === 'dolmen' && run.t > 330)).sort((p, q) => Math.hypot(p.x - h.x, p.y - h.y) - Math.hypot(q.x - h.x, q.y - h.y))[0];
      if (want && !run.boss) aim = want;
      if (run.boss && !run.boss.dead) aim = Math.hypot(run.boss.x - h.x, run.boss.y - h.y) > 260 ? run.boss : null;
      if (aim) { const d = Math.hypot(aim.x - h.x, aim.y - h.y) || 1; gx += (aim.x - h.x) / d; gy += (aim.y - h.y) / d; if (aim.stay > 0 && d < 60) { gx *= 0.1; gy *= 0.1; } }
      // Look a little way along sixteen headings and take the best; a habit only changes what counts as good.
      const v = Math.max(120, h.v), fast = h.v / 172, close = run.foes.filter(f => Math.hypot(f.x - h.x, f.y - h.y) < v * 0.8 + 70);
      const dive = runner && hero === 'dokkaebi' && h.vigor > 0.9 && h.hp > 25, skate = runner && hero === 'haetae' && fast > 1.15, ring = runner && hero === 'sangmo' && h.trail.length > 26 && close.length > 4;
      let best = -1e9;
      for (let i = 0; i < 16; i++) {
        const w = i / 16 * 6.2832, cx = Math.cos(w), cy = Math.sin(w);
        let score = (gx * cx + gy * cy) * 1.2 + (h.vx * cx + h.vy * cy) / v * (runner ? 0.9 : 0.3);
        for (const t of [0.14, 0.34, 0.62]) {
          const x = h.x + cx * v * t, y = h.y + cy * v * t;
          for (const f of close) {
            if (f.held > 0) continue;
            const q = Math.hypot(f.x + (h.x - f.x) * 0.3 * t - x, f.y + (h.y - f.y) * 0.3 * t - y), r = f.r + 34;
            if (q < r) score += (1 - q / r) * (dive ? 0.5 : skate && !f.big ? 0.25 : f.big ? -5 : -3) * (1.2 - t);
          }
          for (const s of run.spit) if (Math.hypot(s.x + s.vx * t - x, s.y + s.vy * t - y) < 34) score -= 3;
        }
        if (ring) { let near = 1e9; for (let j = 0; j < h.trail.length - 18; j += 3) near = Math.min(near, Math.hypot(h.trail[j].x - h.x - cx * 60, h.trail[j].y - h.y - cy * 60)); score += Math.max(0, 1 - near / 190) * 3.4; }
        if (score > best) { best = score; a = w; }
      }
      crowd = close.length;
    }
    out.x = Math.cos(a); out.y = Math.sin(a);
    const h = run.hero;
    if (style === 'stand' || style === 'hold' && run.t > STILL) { if (still < 0) { still = run.t; k0 = run.tally.kills; } out.x = out.y = 0; out.tap = false; if (run.t - still < 30) k30 = run.tally.kills - k0; }
    else out.tap = runner && !(crowd > 3 && (hero === 'haetae' || hero === 'sangmo')) && (!h.air ? h.sinceLand > 0.02 && h.sinceLand < 0.1 || h.sinceLand > 0.5 : h.jumps > 0 && h.vz < -120);
    out.hold = false;
    step(run, out);
    most = Math.max(most, run.foes.length);
    if (run.t <= 90) k90 = run.tally.kills;
    if (run.t <= 150) { k150 = run.tally.kills; n++; pace += run.hero.v / 172; beats += run.hero.chain; d150 = Object.values(run.tally.dmg).reduce((p, q) => p + q, 0); }
    run.events.length = 0;
  }
  const d = run.tally.dmg, sum = Object.values(d).reduce((p, q) => p + q, 0) || 1, own = {dokkaebi: ['club', 'burst'], haetae: ['scale', 'ram', 'shard'], rabbit: ['ricecake'], sangmo: ['streamer', 'lasso']}[hero].reduce((s, k) => s + (d[k] || 0), 0);
  return {hero, style, seed, t: Math.round(run.t), stood: still < 0 ? 0 : Math.round(run.t - still), melt: +(k30 / Math.min(30, Math.max(1, run.t - still))).toFixed(1), grown: run.tally.grown || 0, grownAt: Math.round(run.tally.grownAt || 0), joyed: Math.round(run.tally.joyed || 0), most, fight: run.boss ? Math.round(run.t - run.tally.bossAt) : 0, won: !!run.over?.won, cause: run.cause, kills: run.tally.kills, k90, k150, d150: Math.round(d150), pace: +(pace / n).toFixed(2), beats: +(beats / n).toFixed(2), bursts: run.tally.bursts, level: run.level, relics: Object.values(run.relics).reduce((p, q) => p + q, 0), pairs: run.pairs.length, blend1: Math.round(Math.min(...Object.values(run.tally.pairAt), 999)), own: +(own / sum).toFixed(2), first: run.tally.first && Math.round(run.tally.first), menus, coin: run.coin, top: Object.entries(d).sort((p, q) => q[1] - p[1]).slice(0, 3).map(([k, v]) => `${k}${Math.round(v / sum * 100)}`).join(' ')};
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , n = '4', heroes = 'dokkaebi,haetae,rabbit,sangmo', styles = 'walk,run'] = process.argv;
  for (const hero of heroes.split(',')) for (const style of styles.split(',')) for (let s = 1; s <= +n; s++) console.log(JSON.stringify(play({hero, style, seed: s * 101})));
}
