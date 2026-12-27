// The four leaders. Each comes with one habit, shows it on the ground first, and has a moment when it can be hit for double.
import {sap} from './run.js';
import {hatch, edge, bite, blow, clampIn} from './foes.js';
import {foretell} from './signs.js';
import {CHIEFS, LAST, TOWNS, along} from './towns.js';
import {boxPrice, scatter} from './village.js';
import {wears} from './masks.js';

const KINDS = ['brute', 'gloom', 'bulga', 'yagwang'];
export const AURA = 144;
// Whoever stands on the ground in a gloom's ring loses breath without a blow. What is drawn and what is felt ask the same question.
export const chills = (run, f) => { const h = run.hero; return f.kind === 'gloom' && !f.dead && !(run.hush > 0) && Math.hypot(f.x - h.x, f.y - h.y) < AURA + f.r * 0.4 && h.z - run.land.height(h.x, h.y) < 60; };
// Who comes when. The first of a night brings the mask, so it is never the one that runs away; and in the first village it is one of the two that are easiest to read.
export function plan(run) {
  const {roll} = run, first = roll.pick(run.town ? ['brute', 'gloom', 'bulga'] : ['brute', 'gloom']), rest = KINDS.filter(k => k !== first).sort(() => roll() - 0.5);
  const list = [[first], [rest[0]], [rest[1]]];
  if (run.town) list[2].push(rest[2]);
  if (run.pass > 4) list[1].push(first);
  return list;
}
// What a leader can take is what a fair hand deals to one ghost in so many seconds by now. Past the sixth minute it goes on rising.
// Dug up before the first one is due, it has not come into its strength yet: anybody may touch a grave, and most who do so early have never met a leader.
const roused = run => run.town || run.called || run.pass ? 1 : Math.min(1, 0.45 + 0.55 * run.t / CHIEFS[0]);
// The very first of all comes with its hand half held back: whoever meets it has never been struck by anything but the crowd.
const GENTLE = 0.6;
export const mourners = run => Math.round(30 * (roused(run) * 1.4 - 0.4));
export const chiefHp = run => { const t = Math.max(CHIEFS[0], run.t), past = Math.max(0, (t - CHIEFS[2]) / 60); return along(TOWNS[run.town].might, Math.min(t, CHIEFS[2])) * 14 * (run.won ? 1.5 : 1.2) ** past * (1 + run.curse * 0.25) * (1 + run.pass * 0.12) * roused(run); };
export function chief(run, kind, x, y, more = {}) {
  return hatch(run, kind, x, y, {hp: chiefHp(run) * (kind === 'yagwang' ? 0.45 : 1), chief: true, elite: true, dmg: blow(run) * 0.6, ate: 0, girth: 0, lean: chiefHp(run), mild: kind === 'yagwang', wait: 3, ...more});
}
export function callChiefs(run) {
  const due = CHIEFS[run.called] ?? Infinity;
  if (!run.warned && run.t > due - 10 && !run.boss) { run.warned = true; run.events.push({t: 'omen'}); }
  // Not in the first breath after a lord has fallen: that one is for looking at the gate.
  if (run.t >= due && !run.boss && !(run.beaten && run.t < run.beaten.t + 4)) {
    for (const kind of run.chiefs[run.called]) for (let n = wears(run, 'malttugi') && !run.called ? 2 : 1; n > 0; n--) { const f = chief(run, kind, ...edge(run), run.town || run.pass || run.called ? {} : {meek: GENTLE}); run.events.push({t: 'chief', id: kind, x: f.x, y: f.y}); }
    run.called++; run.warned = false;
  }
  // Once the last lord is down there is nothing left to wait for: one every minute.
  if (run.won && run.t > run.nextChief) { run.nextChief = run.t + 60; const f = chief(run, run.roll.pick(KINDS), ...edge(run)); run.events.push({t: 'chief', id: f.kind, x: f.x, y: f.y}); }
}

const FULL = 60;
const DO = {
  // Head down, eight keys straight ahead. If it goes past you it stands there with its head ringing.
  brute(run, f, dt, d, go) {
    f.wait -= dt;
    // It is the charge that hurts. Being shouldered aside by it is half as bad.
    f.dmg = blow(run) * (f.state === 'rush' ? 0.6 : 0.3) * (f.meek || 1);
    if (f.state === 'walk' && f.wait < 0 && d < 400) {
      const a = Math.atan2(go.y, go.x);
      if (foretell(run, {shape: 'road', x: f.x, y: f.y, a, l: 384, w: 58, time: 0.8, of: f})) { f.state = 'aim'; f.wait = 0.8; f.ax = go.x; f.ay = go.y; run.events.push({t: 'aim', id: f.id}); }
    }
    if (f.state === 'aim') { go.v = 0; go.x = f.ax; go.y = f.ay; if (f.wait < 0) { f.state = 'rush'; f.wait = 0.72; f.met = false; } }
    else if (f.state === 'rush') {
      go.v = 530; go.x = f.ax; go.y = f.ay;
      f.met ||= run.hero.safe > 0.5 && d < f.r + 24;
      if (f.wait < 0) {
        if (!f.met) run.tally.dodged++;
        // On the second pass over the mountains it has learnt to turn round.
        if (run.pass > 0 && !f.again) { f.again = true; f.state = 'walk'; f.wait = -1; } else { f.again = false; f.state = 'daze'; f.wait = 1.5; f.soft = 2; run.events.push({t: 'daze', x: f.x, y: f.y}); }
      }
    } else if (f.state === 'daze') { go.v = 0; if (f.wait < 0) { f.state = 'walk'; f.wait = 5; f.soft = 1; } }
  },
  // It swells while anybody is inside its ring, and the ring itself is cold to stand in. Shrunk down, it can be hurt.
  gloom(run, f, dt, d, go) {
    const inside = d < AURA + f.r * 0.4, cold = chills(run, f);
    f.girth = Math.max(0, Math.min(1, f.girth + dt * (inside ? 0.1 * (run.pass > 1 ? 2 : 1) : -0.09)));
    f.r = 29 + 43 * f.girth; f.dmg = blow(run) * (0.45 + 0.45 * f.girth) * (f.meek || 1); f.soft = f.girth < 0.25 ? 2 : 1;
    if (cold) sap(run, bite(run) * 0.55 * (1 + f.girth) * (f.meek || 1) * dt, '어둑시니의 그늘');
    go.v *= 1.15 - f.girth * 0.35;
  },
  // It would rather have your money. While it eats it stands still, and every coin makes it bigger, harder and worth more.
  bulga(run, f, dt, d, go) {
    f.wait -= dt;
    f.r = 34 + 28 * Math.min(1, f.ate / 50);
    if (f.state === 'eat') { go.v = 0; if ((f.chew -= dt) < 0) { f.state = 'walk'; f.soft = 1; } return; }
    if (f.state === 'aim') { go.v = 0; if (f.wait < 0) { f.state = 'walk'; f.wait = 4.2; } return; }
    let one = null, at = 320 ** 2;
    // Sixty mouthfuls and it is full, whatever a coin is worth in this village.
    if (f.ate < FULL) for (const c of run.coins) { if (c.v || c.wait > 0) continue; const q = (c.x - f.x) ** 2 + (c.y - f.y) ** 2; if (q < at) { at = q; one = c; } }
    if (one) {
      const q = Math.sqrt(at) || 1;
      go.x = (one.x - f.x) / q; go.y = (one.y - f.y) / q; go.v *= 1.5;
      if (q < f.r + 16) { const n = Math.min(FULL - f.ate, one.n / TOWNS[run.town].worth), was = f.max; run.coins.splice(run.coins.indexOf(one), 1); f.ate += n; f.gulp = (f.gulp || 0) + one.n; f.max += f.lean * 0.01 * n; f.hp *= f.max / was; f.state = 'eat'; f.chew = 0.5; f.soft = 1.5; run.events.push({t: 'eat', x: one.x, y: one.y}); return; }
    }
    if (f.wait < 0 && d < 250) {
      const a = Math.atan2(run.hero.y - f.y, run.hero.x - f.x), half = run.pass > 2 ? 1.05 : 0.785;
      if (foretell(run, {shape: 'fan', x: f.x, y: f.y, a, half, r: 192, time: 0.8, dmg: f.dmg, by: '불가사리의 쇳가루', mark: 'filings', of: f})) { f.state = 'aim'; f.wait = 0.9; f.ax = Math.cos(a); f.ay = Math.sin(a); }
    }
  },
  // Never lays a hand on you. It takes a third of what you carry, or your shoes, and is gone in twenty seconds, unless there is something with holes in it to count.
  yagwang(run, f, dt, d, go) {
    const h = run.hero;
    if (f.state === 'walk') {
      go.v = 235;
      if (d < f.r + 22) {
        f.loot = Math.floor(run.coin * (run.pass > 3 ? 0.5 : 1 / 3)); run.coin -= f.loot; f.state = 'flee'; f.wait = 20;
        run.events.push({t: 'steal', x: h.x, y: h.y, n: f.loot});
      }
      return;
    }
    if (f.state === 'count') { go.v = 0; f.soft = 1.5; if ((f.wait -= dt) < 0) { f.state = 'flee'; f.wait = f.rest; f.soft = 1; } return; }
    f.wait -= dt;
    if (f.wait < 0) { f.dead = true; f.gone = true; run.events.push({t: 'vanish', x: f.x, y: f.y}); return; }
    for (const p of run.land.places) if (p.kind === 'sotdae' && !(f.seen ??= []).includes(p) && Math.hypot(p.x - f.x, p.y - f.y) < 130) { f.seen.push(p); f.state = 'count'; f.rest = f.wait; f.wait = 4; run.events.push({t: 'count', x: p.x, y: p.y}); return; }
    // Away from you, but bending back in from the edge of the world and toward any sotdae it can smell.
    let ax = -go.x, ay = -go.y;
    const mid = 2600, out = Math.hypot(f.x - mid, f.y - mid), pull = Math.max(0, out - 1700) / 500;
    ax += (mid - f.x) / (out || 1) * pull * 1.6; ay += (mid - f.y) / (out || 1) * pull * 1.6;
    const q = Math.hypot(ax, ay) || 1;
    go.x = ax / q; go.y = ay / q; go.v = d < 420 ? 205 : 120;
  },
};
export function stepChief(run, f, dt, d, go) { DO[f.kind](run, f, dt, d, go); }

// A leader leaves a treasure and the price of the next jar. What it swallowed or stole comes back doubled.
export function bounty(run, f) {
  const {roll} = run, twice = wears(run, 'malttugi') ? 2 : 1;
  run.tally.chiefs++;
  if (f.kind === 'bulga') { run.tally.fed = Math.max(run.tally.fed, f.ate); }
  if (f.kind === 'gloom') run.zones.push({kind: 'rot', x: f.x, y: f.y, r: 62, life: 7, dps: 0, foul: bite(run) * 1.5 * (f.meek || 1)});
  scatter(run, f.x, f.y, Math.round(boxPrice(run) * twice + (f.gulp || 0) * 2 + (f.loot || 0) * 2), 12);
  if (f.quest) return;
  const x = clampIn(f.x), y = clampIn(f.y);
  if (!f.grave && !run.masked && run.tals.length < LAST + 1) { run.masked = true; run.treats.push({x, y, kind: 'mask'}); run.events.push({t: 'left', x, y}); }
  else for (let n = wears(run, 'malttugi') ? run.tals.find(t => t.id === 'malttugi').gold ? 3 : 2 : 1; n > 0; n--) run.treats.push({x: x + roll.range(-26, 26), y: y + roll.range(-20, 20), kind: f.grave ? 'fine' : 'box'});
}
