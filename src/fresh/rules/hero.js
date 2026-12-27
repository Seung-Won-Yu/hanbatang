// The one you play: how it runs, jumps and comes down, and the one thing each of the six does that nobody else can.
import {beat, blast, hurt, near} from './run.js';
import {shoot} from './arms.js';
import {walls} from './foes.js';
import {LEAVES, MUD, WATER} from './land.js';
import {sprung, wears} from './masks.js';

export const RUN = 172, G = 1050, LEAP = 345, HOP = 0.12;
const has = (run, k) => run.relics[k] || 0;

export function leap(run, power, own = true) {
  const h = run.hero;
  if (own) sprung(run);
  h.air = true;
  h.own = own; // a jump you asked for, or one the hero took alone
  h.vz = LEAP * power;
  h.airT = 0;
  h.sinceTap = 9;
}
export function moveHero(run, input, dt) {
  const h = run.hero, {land} = run, slick = h.kind === 'haetae', top = RUN * run.stat.speed * (slick ? 1 + (1 - h.body) * 0.55 : 1);
  const push = Math.min(1, Math.hypot(input.x, input.y)), ax = push ? input.x / Math.hypot(input.x, input.y) : 0, ay = push ? input.y / Math.hypot(input.x, input.y) : 0;
  let v = Math.hypot(h.vx, h.vy);
  const ground0 = land.height(h.x, h.y), ginkgo = !h.air && land.wet(h.x, h.y, LEAVES) > 0.35, mud = !h.air && land.wet(h.x, h.y, MUD) > 0.4, water = !h.air && land.wet(h.x, h.y, WATER) > 0.4;
  h.onLeaves = ginkgo; h.onWater = water; h.loose = push || input.hold || input.slide ? 0 : (h.loose || 0) + dt;
  h.sinceTap += dt;
  h.keep -= dt;
  if (input.tap) h.sinceTap = 0;
  h.slide = !h.air && (input.hold && v > top * 0.6 || input.slide && v > top * 0.35);
  const [gx, gy] = land.slope(h.x, h.y);
  if (!h.air) {
    h.sinceLand += dt;
    // Once a hero who lets go has slowed down, the feet hold: no hill or leaf carries off somebody who means to stand.
    const held = !push && !h.slide && v < (slick ? 110 : 60), pull = held ? 0 : h.slide || ginkgo ? 980 : slick ? 620 : 240;
    h.vx -= gx * pull * dt; h.vy -= gy * pull * dt;
    v = Math.hypot(h.vx, h.vy);
    const grip = h.slide ? 0.42 : ginkgo ? 0.55 : slick ? 0.5 : 1;
    if (push && !h.slide) {
      const want = Math.max(top * push, v * (v > top ? 1 : 0)), a = (grip < 1 ? 620 : 1700) * dt, dx = ax * want - h.vx, dy = ay * want - h.vy, d = Math.hypot(dx, dy) || 1;
      h.vx += dx / d * Math.min(d, a); h.vy += dy / d * Math.min(d, a);
    } else if (push) turn(h, ax, ay, 2.7 * dt);
    else if (!h.slide) { const k = Math.exp(-(!held && (slick || ginkgo) ? 1.1 : 9) * dt); h.vx *= k; h.vy *= k; }
    v = Math.hypot(h.vx, h.vy);
    const drag = mud ? 3.2 : water && run.town && h.kind !== 'haetae' && !(run.stat.wade > 0) ? 1.9 : h.slide || ginkgo ? (v > top ? 0.22 : 0.5) : v > top ? (slick ? 0.32 : 1.5) : 0;
    if (drag && (v > top || mud || water && run.town || h.slide)) { const k = Math.exp(-drag * dt); h.vx *= k; h.vy *= k; }
    if (h.sinceLand > 0.3 && !h.slide && !ginkgo && h.keep <= 0) h.chain = h.steps = 0;
  } else if (push) {
    turn(h, ax, ay, 2.2 * dt);
    if (v < top) { h.vx += ax * 560 * dt; h.vy += ay * 560 * dt; }
  }
  // Up. A tap in the air spends a stored jump, or waits for the ground.
  if (h.sinceTap < HOP) {
    if (!h.air) {
      if (h.sinceLand < HOP && h.airT > 0.2) hop(run, top);
      else leap(run, 1);
      run.tally.jumps++;
      run.events.push({t: 'jump', x: h.x, y: h.y, chain: h.chain});
    } else if (h.jumps > 0 && h.airT > 0.12) { h.jumps--; h.hops = (h.hops || 0) + 1; run.tally.jumps++; leap(run, Math.max(0.42, 0.92 - h.hops * 0.07)); run.events.push({t: 'jump', x: h.x, y: h.y, chain: 0, mid: true}); }
  }
  v = Math.hypot(h.vx, h.vy);
  const cap = RUN * 3.4;
  if (v > cap) { h.vx *= cap / v; h.vy *= cap / v; v = cap; }
  const climb = gx * h.vx + gy * h.vy;
  h.x += h.vx * dt; h.y += h.vy * dt;
  walls(run, h, h.kind === 'haetae' ? 15 * h.body : 15, h.z - ground0 > 30);
  const ground = land.height(h.x, h.y);
  if (h.air) {
    h.airT += dt;
    h.vz -= G * dt;
    h.z += h.vz * dt;
    if (h.z <= ground && h.vz < 0) land_(run, ground, top);
  } else {
    // Over a crest at speed the feet leave the grass.
    const free = h.z + climb * dt - 0.5 * G * dt * dt;
    if (free > ground + 1.4 && v > top * 1.5) { h.air = true; h.own = false; h.vz = Math.max(40, climb); h.airT = 0.1; h.z = free; }
    else h.z = ground;
  }
  if (v > 20) h.face = Math.atan2(h.vy, h.vx);
  h.v = v; h.top = top;
  run.tally.top = Math.max(run.tally.top, v);
  run.tally.dist += v * dt;
}
function turn(h, ax, ay, by) {
  const v = Math.hypot(h.vx, h.vy), a = Math.atan2(h.vy, h.vx), d = Math.atan2(ay, ax) - a, diff = Math.atan2(Math.sin(d), Math.cos(d)), t = Math.max(-by, Math.min(by, diff));
  const k = v * (1 - Math.abs(t) * 0.12);
  h.vx = Math.cos(a + t) * k; h.vy = Math.sin(a + t) * k;
}
function hop(run, top) {
  const h = run.hero, v = Math.hypot(h.vx, h.vy) || 1;
  h.chain = Math.min(5, h.chain + 1);
  const y = wears(run, 'yangban'), gain = Math.min(top * 2.5, Math.max(v, top * 0.9) + top * (y && !y.gold ? 0.065 : 0.13)) / v;
  if (gain > 1) { h.vx *= gain; h.vy *= gain; }
  run.tally.hops++;
  run.tally.best = Math.max(run.tally.best, h.chain);
  leap(run, 0.92);
  run.events.push({t: 'hop', x: h.x, y: h.y, chain: h.chain});
  h.steps = (h.steps || 0) + 1;
  run.tally.longest = Math.max(run.tally.longest, h.steps);
  if (has(run, 'scroll') && h.steps % 3 === 0) fold(run);
}
// The road folds: three keys gone in one step, and everybody on them struck.
function fold(run) {
  const h = run.hero, v = Math.hypot(h.vx, h.vy) || 1, from = {x: h.x, y: h.y}, up = h.z - run.land.height(h.x, h.y), hit = new Set();
  for (let i = 0; i < 6; i++) {
    near(run, h.x, h.y, 40, f => hit.add(f));
    h.x += h.vx / v * 24; h.y += h.vy / v * 24;
    walls(run, h, 15, true);
  }
  h.z = run.land.height(h.x, h.y) + up;
  h.safe = Math.max(h.safe, 0.25);
  for (const f of hit) hurt(run, f, run.power * 0.15 * has(run, 'scroll'), {src: 'scroll', push: 120, dx: h.vy, dy: -h.vx, dry: true});
  run.events.push({t: 'fold', x: h.x, y: h.y, from});
}
function land_(run, ground, top) {
  const h = run.hero, fallV = -h.vz, [gx, gy] = run.land.slope(h.x, h.y);
  h.z = ground; h.air = false; h.vz = 0; h.sinceLand = 0;
  h.vx -= gx * fallV * 0.55; h.vy -= gy * fallV * 0.55;
  run.events.push({t: 'land', x: h.x, y: h.y, hard: fallV / 400});
  near(run, h.x, h.y, 36, (f, d, dx, dy) => hurt(run, f, run.stat.fist * (0.5 + h.chain * 0.3), {push: 160, dx, dy, src: 'stomp', dry: true}));
  if (Math.hypot(h.x - run.fell.x, h.y - run.fell.y) > 30) run.swell = 0;
  run.fell = {x: h.x, y: h.y};
  if (h.kind === 'rabbit') h.jumps = h.hops = 0;
  if (h.kind === 'dokkaebi' && h.vigor >= 1) {
    const a = run.arms[0], v = Math.max(1, Math.hypot(h.vx, h.vy));
    h.vigor = 0;
    run.tally.bursts++;
    run.tally.first ??= run.t;
    // Grown up, he hits wider and harder for coming down running than for dropping where he stands.
    const stride = a.big && h.v > 90 ? 1.3 : 1, wide = 150 * a.size * run.stat.size * (1 + run.level * 0.02) * (1 + (stride - 1) * 0.5);
    // A good crowd under the club puts heart in him: it is the only way he has of getting his breath back. By his size, not by a set amount:
    // whatever touches him does it on his way down, so grown up he pays for nearly every blow, and by the last village six was as good as nothing.
    let n = 0; near(run, h.x, h.y, wide, () => n++);
    h.hp = Math.min(run.stat.hp, h.hp + run.stat.hp * Math.min(0.06, n * 0.005));
    blast(run, h.x, h.y, wide, (32 + a.dmg * 4) * a.burst * (1 + run.level * 0.01) * stride, 'thump', 0, {src: 'burst', push: 420});
    // Thrown on the way he was going. Grown up he fills by himself, so with the stick let go he goes straight up from where he came down, or he would never come to rest. A thumb between two directions has not let go.
    const rest = a.big && h.loose > 0.13, k = rest ? 0 : Math.max(top * 1.7, v) / v;
    h.vx *= k; h.vy *= k;
    leap(run, rest ? 1.05 : 1.45, h.own);
    // Long enough to come down among them and be off again, never long enough to be the reason he cannot be hurt.
    h.safe = Math.max(h.safe, rest ? 0.15 : 0.3);
  }
}

// The one thing each hero does.
export function habit(run, dt) {
  const h = run.hero, sig = run.arms[0], fast = h.v / (RUN * run.stat.speed);
  // At his full size he runs no faster than anybody, and that is when he should hit hardest: a run flat out is enough. Only faster than that does it also keep him safe.
  const ram = h.kind === 'haetae' ? fast > FLAT : (h.slide || h.onLeaves) && fast > 1.3;
  if (ram && h.z - run.land.height(h.x, h.y) < 26) near(run, h.x, h.y, (h.kind === 'haetae' ? 26 * (0.5 + h.body) : 20), (f, d, dx, dy) => {
    if (f.ram > run.t) return;
    f.ram = run.t + 0.3;
    if (h.kind === 'haetae') {
      run.tally.first ??= run.t;
      if (fast > 1.05) h.safe = Math.max(h.safe, 0.32);
      if (!f.boss) f.stone = 1.6;
      hurt(run, f, (20 + sig.dmg * 1.5) * fast * (0.55 + h.body * 0.6) * sig.burst, {push: 240, dx: dx + h.vx, dy: dy + h.vy, src: 'ram', dry: false});
      beat(run, 1, 1.6);
      if (f.dead) { h.body = Math.min(1, h.body + 0.02); h.hp = Math.min(run.stat.hp, h.hp + 1.6); for (let i = 0; i < 5; i++) shoot(run, {kind: 'shard', x: f.x, y: f.y, a: h.face + (i - 2) * 0.5, v: 420, life: 0.55, r: 10, dmg: sig.dmg * 0.75, src: 'shard', shard: true, pierce: 2}); }
    } else hurt(run, f, 7 * fast * fast, {push: 260, dx: dx + h.vx, dy: dy + h.vy, src: 'ram', dry: true});
  });
  if (h.kind === 'dokkaebi') {
    const was = h.vigor;
    // It fills while you drive him, and by a little once for each landing. Flung up by his own blow (his feet have not touched the ground since, so `sinceLand` is still nought) he is full again by the time he comes down, for as long as you steer: let go and that bounce is the last one. Only grown up does he fill by himself.
    // Both rates leave a few frames over: a bounce that comes down a hair short of full is a stumble.
    const driven = h.loose > 0.13 ? 0 : h.v / 700 + (h.air ? h.sinceLand === 0 ? 1 : 0.05 : 0);
    h.vigor = Math.min(1, h.vigor + dt * ((sig.big ? 1.6 : 0) + driven) + (!h.air && h.sinceLand === 0 ? 0.05 + h.chain * 0.03 : 0));
    if (was < 1 && h.vigor >= 1) run.events.push({t: 'full'});
    if (sig.big && h.vigor >= 1 && !h.air && h.v < 60) { h.vx = h.vy = 0; leap(run, 1.05, false); } // straight up, or he would creep off down the hill
  } else if (h.kind === 'haetae') {
    h.body = Math.max(0.45, Math.min(1, h.body + (h.onWater ? 0.6 : -0.005) * dt));
    if (h.onWater && !h.wasWet) run.events.push({t: 'freeze', x: h.x, y: h.y});
    h.wasWet = h.onWater;
    // Grown up, he turns them standing still, and he turns whoever he runs past: the ground he comes down on breaks the lot, harder than standing does. Without a leap they break to a beat somewhat slower than his standing one.
    const calm = sig.big && h.v < 60, charge = charging(run);
    near(run, h.x, h.y, calm || charge ? stoneyard(run) : 66 * sig.size, f => { f.slow = Math.max(f.slow, 0.3); if (!f.boss && f.stone < -STIR && (charge || calm && run.roll() < dt * 1.6)) { f.stone = 1.6; h.body = Math.min(1, h.body + 0.004); } });
    if (charge && h.sinceLand === 0) shatter(run, h, sig, 1.35);
    // Turning a corner costs speed: the beat waits for him then, it does not start over.
    if ((calm || charge) && (sig.hold = (sig.hold ?? 1.1) - dt * run.stat.rate * run.brisk * (calm ? 1 : 0.7)) <= 0) shatter(run, h, sig, 1, calm ? 1 : 1.7);
  } else if (h.kind === 'rabbit') { if (h.air && h.airT > 1) run.tally.first ??= run.t; }
  else if (h.kind === 'sangmo') lasso(run, h, sig, dt);
  else if (h.kind === 'fox') beguile(run, h, sig, dt);
  else if (h.kind === 'reaper') enrol(run, h, sig, dt);
}
// A run on the flat with the stick held right over, as a share of the hero's own pace.
const FLAT = 0.9;
// Whoever comes out of the stone alive is free for this long before it can take them again, or nobody would ever reach him.
const STIR = 0.6;
// How far from the standing Haetae they turn: it grows with him, as the goblin's blow does.
export const charging = run => run.arms[0].big && run.hero.v > RUN * run.stat.speed * FLAT;
export const stoneyard = run => 118 * run.arms[0].size * run.stat.size * run.wide * (1 + run.level * 0.012);
// Whoever has turned to stone round the standing Haetae goes to pieces all at once, the harder the more of them there are. A lord never turns, so he never breaks.
// On the run they are left behind by the time the beat comes round, so it reaches back for them.
function shatter(run, h, sig, k = 1, back = 1) {
  const r = stoneyard(run) * 1.2 * k, set = [];
  near(run, h.x, h.y, r * back, (f, d, dx, dy) => { if (f.stone > 0 && !f.boss && !f.dead) set.push([f, dx, dy]); });
  if (set.length < 3) { sig.hold = 0.3; return; }
  sig.hold = 1.8;
  run.tally.bursts++;
  run.events.push({t: 'shatter', x: h.x, y: h.y, r, all: set.slice(0, 16).map(([f]) => ({x: f.x, y: f.y}))});
  const dmg = (30 + sig.dmg * 4) * sig.burst * (1 + run.level * 0.01) * (1 + Math.min(1, set.length * 0.02)) * k;
  set.forEach(([f, dx, dy], i) => hurt(run, f, dmg, {push: 260, dx, dy, src: 'scale', dry: i > 9}));
}
function lasso(run, h, sig, dt) {
  // Grown up, the streamer turns by itself, twice as fast while you stand.
  if (sig.big) {
    if ((sig.whirl = (sig.whirl ?? 1) - dt * run.stat.rate * run.brisk * (h.v < 60 ? 1.3 : 0.65)) <= 0) {
      sig.whirl = 1.7;
      const R = 134 * sig.size * run.stat.size * run.wide, loop = Array.from({length: 26}, (_, i) => ({x: h.x + Math.cos(i / 26 * 6.283) * R, y: h.y + Math.sin(i / 26 * 6.283) * R})), inside = [];
      near(run, h.x, h.y, R, f => inside.push(f));
      run.events.push({t: 'lasso', loop, x: h.x, y: h.y, n: inside.length});
      if (inside.length) run.tally.bursts++;
      for (const f of inside) { f.held = Math.max(f.held || 0, 0.8); hurt(run, f, (30 + sig.dmg * 3.8) * sig.burst, {push: 170, dx: f.x - h.x, dy: f.y - h.y, src: 'lasso'}); }
    }
  }
  const t = h.trail, last = t[t.length - 1], most = Math.round(64 * sig.size * run.stat.size * Math.max(1, h.v / RUN));
  sig.tick = (sig.tick || 0) - dt;
  if (!last || Math.hypot(h.x - last.x, h.y - last.y) > 12) {
    t.push({x: h.x, y: h.y});
    while (t.length > most) t.shift();
    const n = t.length;
    if (n > 8) {
      const a = t[n - 2], b = t[n - 1];
      for (let i = n - 8; i > 0; i--) if (cross(a, b, t[i - 1], t[i]) || i < n - 16 && Math.hypot(b.x - t[i].x, b.y - t[i].y) < 26) {
        const loop = t.slice(i), box = {x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9};
        let area = 0, cx = 0, cy = 0;
        loop.forEach((p, j) => { const q = loop[(j + 1) % loop.length]; area += p.x * q.y - q.x * p.y; cx += p.x; cy += p.y; box.x0 = Math.min(box.x0, p.x); box.x1 = Math.max(box.x1, p.x); box.y0 = Math.min(box.y0, p.y); box.y1 = Math.max(box.y1, p.y); });
        if (Math.abs(area) / 2 < 3200) continue;
        cx /= loop.length; cy /= loop.length;
        const inside = run.foes.filter(f => !f.dead && !f.hid && f.x > box.x0 && f.x < box.x1 && f.y > box.y0 && f.y < box.y1 && within(loop, f.x, f.y));
        // Whatever is stuck to the thread goes in with whatever is ringed by it.
        const stuck = new Set(inside);
        for (let j = 0; j < loop.length; j += 2) near(run, loop[j].x, loop[j].y, 46, f => { if (!f.dead && !stuck.has(f)) { stuck.add(f); inside.push(f); } });
        run.events.push({t: 'lasso', loop, x: cx, y: cy, n: inside.length});
        if (inside.length) { run.tally.bursts++; run.tally.first ??= run.t; beat(run, inside.length > 3 ? 2 : 1, 5); }
        for (const f of inside) hurt(run, f, (52 + sig.dmg * 6.5) * sig.burst * (1 + Math.min(2, inside.length * 0.08)), {push: 300, dx: cx - f.x, dy: cy - f.y, src: 'lasso'});
        // It snaps shut to a beat of the hand drum, felt a good way outside the ring.
        const out = loop.reduce((m, p) => Math.max(m, Math.hypot(p.x - cx, p.y - cy)), 0);
        // Grown up, a ring closed on foot is the hardest thing he does: the drum is heard twice as far, and twice as hard.
        const loud = sig.big ? 2 : 1;
        if (inside.length) blast(run, cx, cy, Math.min(230, out + 64) * run.stat.size * (1 + (loud - 1) * 0.6), (22 + sig.dmg * 2.6) * sig.burst * loud, 'drum', 0.08, {src: 'lasso', push: 200});
        h.trail = [{x: h.x, y: h.y}];
        // The tug holds everyone close by for a moment, a gap to leave through.
        if (inside.length) near(run, h.x, h.y, 170, f => { if (!f.big) f.held = Math.max(f.held || 0, 1.3); });
        // Closing it snaps you out of the ring, faster for every one caught.
        // The breath it buys has to be earned again: whoever only spins on the spot gets one in every four seconds.
        if (inside.length && run.clock >= h.tied) { h.tied = run.clock + 4; h.safe = Math.max(h.safe, 1.8); }
        if (inside.length) { h.hp = Math.min(run.stat.hp, h.hp + Math.min(8, inside.length * 1.1)); const k = Math.min(2.5 * h.top, h.v * 1.25 + inside.length * 9) / Math.max(60, h.v); if (k > 1) { h.vx *= k; h.vy *= k; } }
        break;
      }
    }
  }
  if (sig.tick <= 0) {
    sig.tick = sig.every;
    const seen = new Set();
    for (let i = 0; i < h.trail.length; i += 2) near(run, h.trail[i].x, h.trail[i].y, 17, f => { if (!seen.has(f)) { seen.add(f); f.held = 0.7; hurt(run, f, sig.dmg * 0.9, {src: 'streamer', dry: true}); } });
  }
}
const side = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
const cross = (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
export function within(loop, x, y) {
  let hit = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) if (loop[i].y > y !== loop[j].y > y && x < (loop[j].x - loop[i].x) * (y - loop[i].y) / (loop[j].y - loop[i].y) + loop[i].x) hit = !hit;
  return hit;
}
// Haetae turns what is thrown at it away with its scales while it charges, or while it stands as stone. Each one wears it down.
export const shielded = run => run.hero.kind === 'haetae' && run.hero.body > 0.5 && (run.hero.v > RUN * run.stat.speed * FLAT || run.arms[0].big && run.hero.v < 60);
export function turnAway(run, a, dmg) {
  const h = run.hero, sig = run.arms[0];
  h.body = Math.max(0.45, h.body - 0.04);
  shoot(run, {kind: 'chip', x: h.x, y: h.y, a, v: 520, life: 0.8, r: 12, dmg: dmg + sig.dmg * 2, src: 'shard', pierce: 3, push: 80});
  run.events.push({t: 'block', x: h.x, y: h.y});
}

// ---- the fox: whoever she brushes past walks with her for a while and fights their own, then goes out like a candle
export const followers = run => Math.round((9 + run.level / 3) * run.arms[0].size);
function charm(run, f, sig) {
  if (f.big || f.ally > 0 || f.dead || f.stone > 0) return false;
  const mine = run.foes.filter(g => g.ally > 0 && !g.dead);
  // No room for one more: the one who has followed longest bursts to make some.
  if (mine.length >= followers(run)) burstOne(run, mine.reduce((a, b) => a.ally < b.ally ? a : b), sig);
  f.ally = 9 * sig.last; f.held = 0; f.skirt = 0; f.bit = 0;
  run.tally.first ??= run.t;
  run.events.push({t: 'charm', x: f.x, y: f.y});
  return true;
}
function burstOne(run, f, sig) {
  f.ally = 0;
  blast(run, f.x, f.y, 62 * run.stat.size, sig.dmg * 2.6 * sig.burst, 'foxfire', 0, {src: 'charm', push: 90});
  hurt(run, f, 0, {gone: f.hp, src: 'charm', dry: true, quiet: true, far: true});
}
function beguile(run, h, sig, dt) {
  if (h.v > 60) { let n = 0; near(run, h.x, h.y, 26 * sig.size, f => { if (n < 3 && charm(run, f, sig)) n++; }); if (n) beat(run, n > 1 ? 2 : 1, 1.8); }
  // Grown, she has only to stand and sway her tails.
  else if (sig.big && (sig.sway = (sig.sway ?? 1) - dt * run.stat.rate * run.brisk) <= 0) { sig.sway = 1.3; let n = 0; near(run, h.x, h.y, 130 * sig.size * run.stat.size * run.wide, f => { if (n < 7 && charm(run, f, sig)) n++; }); run.events.push({t: 'sway', x: h.x, y: h.y, n}); }
}
// One of hers: at the nearest of the others while there is one by, else at her heels.
export function bewitch(run, f, dt) {
  const h = run.hero, sig = run.arms[0];
  if ((f.ally -= dt) <= 0) return burstOne(run, f, sig);
  let one = null, at = 1e9;
  near(run, f.x, f.y, 120, (g, d) => { if (d < at) { at = d; one = g; } });
  const far = Math.hypot(h.x - f.x, h.y - f.y), w = f.id * 2.4 + run.t * 0.8, tx = one && far < 260 ? one.x : h.x + Math.cos(w) * 74, ty = one && far < 260 ? one.y : h.y + Math.sin(w) * 60;
  const d = Math.hypot(tx - f.x, ty - f.y) || 1, v = Math.min(d * 6, 260 + h.v * 0.6);
  f.vx = (tx - f.x) / d * v; f.vy = (ty - f.y) / d * v; f.x += f.vx * dt; f.y += f.vy * dt;
  if (one && at < f.r + one.r + 8 && (f.bit -= dt) <= 0) { f.bit = 0.45 / run.stat.rate; hurt(run, one, sig.dmg * 0.9, {src: 'charm', push: 60, dx: one.x - f.x, dy: one.y - f.y, dry: run.roll() < 0.5}); }
}

// ---- the messenger: he writes names down, and when the page is full he reads them out
export const PAGE = 12;
export function inscribe(run, f, n = 1) {
  if (f.dead || f.off || f.hid || !run.named) return;
  if (f.tags > 0) { if (!f.big) return; f.tags = Math.min(8, f.tags + n); } else { f.tags = n; run.named.push(f); }
  run.lines += n;
}
export function readOut(run, sig) {
  const h = run.hero, list = run.named.filter(f => !f.dead && !f.off), all = [];
  // As many as there are lines on the page: for each who fell before the reading, somebody standing near goes instead.
  const short = Math.min(40, run.lines - list.reduce((n, f) => n + f.tags, 0)), others = [];
  if (short > 0) near(run, h.x, h.y, 280 * run.stat.size, (f, d) => { if (!f.tags && !f.big) others.push([d, f]); });
  others.sort((a, b) => a[0] - b[0]).slice(0, Math.max(0, short)).forEach(([, f]) => { f.tags = 1; list.push(f); });
  // A name once written is called wherever its owner has got to since.
  // Whoever is out of sight just now is let off the page, or the next time they are written down it would not count.
  for (const f of run.named) if (f.off) f.tags = 0;
  run.named.length = 0; run.lines = 0;
  if (!list.length) return;
  run.tally.bursts++; run.tally.first ??= run.t;
  for (const f of list) { const n = f.tags; f.tags = 0; all.push({x: f.x, y: f.y, big: f.big}); hurt(run, f, sig.dmg * (f.big ? 2.4 * n : 5) * sig.burst, {src: 'roll', dry: list.length > 24, far: true}); }
  h.hp = Math.min(run.stat.hp, h.hp + Math.min(4, list.length * 0.4)); // whoever he sees off lets him rest a little
  run.events.push({t: 'readout', x: run.hero.x, y: run.hero.y, all});
  beat(run, 2, 3);
}
function enrol(run, h, sig, dt) {
  run.named ??= []; run.lines ??= 0;
  // Who falls before the page is full stays written on it.
  if (run.named.some(f => f.dead)) run.named = run.named.filter(f => !f.dead);
  // Passing close by is enough to be written down.
  if (h.v > 90) near(run, h.x, h.y, 52 * sig.size, f => { if (f.body) return; if (!f.tags) inscribe(run, f); else if (f.big && !(f.wrote > run.t)) { f.wrote = run.t + 0.4; inscribe(run, f); } });
  else if (sig.big && (sig.pen = (sig.pen ?? 0.6) - dt * run.stat.rate * run.brisk) <= 0) { sig.pen = 0.6; let n = 0; near(run, h.x, h.y, 230 * run.stat.size * run.wide, f => { if (n < 9 && !f.tags && !f.body) { inscribe(run, f); n++; } }); }
  if (run.lines >= Math.round(PAGE * sig.size)) readOut(run, sig);
}
