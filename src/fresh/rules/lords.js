// The lord of each village: what lies under the dolmen. A lord is one name and one store of strength over many bodies,
// and every body is a ghost in the crowd as far as weapons are concerned. All of them speak in the shapes of signs.js.
import {dull, near} from './run.js';
import {hatch, blow} from './foes.js';
import {HELD, foretell} from './signs.js';
import {SIZE} from './land.js';
import {TOWNS, along} from './towns.js';
import {boxPrice, scatter} from './village.js';
import {fellLord} from './road.js';

// What brushing against a lord costs, next to a blow it gave warning of. A body that long is always somewhere, so it may not be what ends a night.
const GRAZE = 0.45;
const KEEP = 240, clampTo = v => Math.max(KEEP, Math.min(SIZE - KEEP, v));
const lordHp = run => along(TOWNS[run.town].might, Math.max(240, run.t)) * 60 * (1 + run.curse * 0.25) * (1 + run.pass * 0.15);
const part = (run, L, x, y, more) => { const f = hatch(run, L.id, x, y, {hp: 1e9, boss: true, lord: L, dmg: L.dmg, ...more}); L.parts.push(f); return f; };

// `x, y` is where it breaks out of the ground. One that was put away with its run comes back as strong as it `was`, not as strong as the hour is now.
export function summon(run, x, y, was) {
  const id = TOWNS[run.town].lord, hp = was?.max ?? lordHp(run), L = {id, x, y, hp, max: hp, dmg: was?.dmg ?? blow(run), parts: [], mode: 'rise', wait: 1.6, t: 0, stage: 3, vx: 0, vy: 0, soak: {}, at: -1};
  run.boss = L;
  run.tally.bossAt = run.t;
  BODY[id].rise(run, L);
  run.events.push({t: 'boss', id, x, y});
  if (run.aid) run.aid.wait = 1.5;
  return L;
}
// Called up a second time, out of a run that was put away: with this much of it left.
export function again(L, part, heads) {
  L.hp = L.max * part; L.stage = Math.max(1, Math.ceil(part * 3 - 1e-6)); L.wait = 2.6;
  if (heads) heads.forEach((p, i) => Object.assign(L.parts[i + 1], p));
  else if (L.each) L.parts.slice(1, 1 + Math.round((1 - part) * 9)).forEach(p => { p.off = p.gone = true; });
}
// What is left of it to look at: of the many-headed one, every head as it stands. A head struck off is missing at once, and is seen to come back.
export const left = L => L.each ? L.parts.reduce((n, p) => n + (p.body || p.off || p.gone ? 0 : p.hp), 0) / L.max : L.hp / L.max;
export function stepLord(run, dt) {
  const L = run.boss;
  if (!L || run.hush > HELD) return;
  L.t += dt; L.wait -= dt;
  BODY[L.id].step(run, L, dt);
  for (const p of L.parts) p.dmg = L.dmg * (L.mode === 'dash' ? 1 : GRAZE);
  L.x = clampTo(L.x); L.y = clampTo(L.y);
  aid(run, L, dt);
}
// Whoever you were kind to on the way comes back for you now.
function aid(run, L, dt) {
  const a = run.aid;
  if (!a || (a.wait -= dt) > 0) return;
  if (a.kind === 'toad') { a.wait = 4; const f = L.parts.find(p => !p.off && !p.body) || L, n = L.max * 0.015; if (!BODY[L.id].hit) L.hp -= n; else if (f !== L) BODY[L.id].hit(run, L, f, n); run.events.push({t: 'toadfire', x: f.x, y: f.y}); drained(run, L); }
  else { a.wait = 34; run.boon = Math.max(run.boon, 10); run.events.push({t: 'cheer', x: run.hero.x, y: run.hero.y}); }
}
// A blow that goes over many bodies at once still falls on one lord: the first counts in full, the others for a quarter.
export function struck(run, f, dmg, src, whole) {
  const L = f.lord;
  if (f.body) return 0;
  if (L.at !== run.frame) { L.at = run.frame; L.soak = {}; }
  const k = L.soak[src] ? 0.25 : 1;
  L.soak[src] = true;
  if (L.mode === 'rise') return 0;
  dmg *= k;
  if (!whole) dmg = dull(run, L, dmg, 75);
  if (BODY[L.id].hit) dmg = BODY[L.id].hit(run, L, f, dmg); else L.hp -= dmg;
  drained(run, L);
  return dmg;
}
function drained(run, L) {
  if (L.dead) return;
  const stage = L.hp <= 0 ? 0 : Math.ceil(L.hp / L.max * 3 - 1e-6);
  if (stage < L.stage && stage > 0) { L.stage = stage; run.events.push({t: 'tier', id: L.id, x: L.x, y: L.y, tier: stage}); scatter(run, L.x, L.y, Math.round(boxPrice(run) * 0.5), 8); BODY[L.id].turn?.(run, L); }
  if (L.hp <= 0) beaten(run, L);
}
function beaten(run, L) {
  L.dead = true; L.hp = 0; L.stage = 0;
  for (const f of L.parts) { f.dead = true; if (!f.off) run.events.push({t: 'fall', x: f.x, y: f.y, kind: L.id, look: 0, r: f.r, lord: true}); }
  run.signs = run.signs.filter(s => !s.lord); run.zones = run.zones.filter(z => !z.lord);
  run.tally.kills++;
  run.boss = null;
  fellLord(run, L);
}
// Along the way it came, so the body follows the head round every bend.
function drag(L, gap) {
  const h = L.parts[0], {trail} = L;
  trail.unshift(h.x, h.y);
  let i = 1, gone = 0, want = gap;
  for (let k = 2; k < trail.length && i < L.parts.length; k += 2) {
    const l = Math.hypot(trail[k] - trail[k - 2], trail[k + 1] - trail[k - 1]);
    while (i < L.parts.length && gone + l >= want) {
      const t = l ? (want - gone) / l : 0, p = L.parts[i++], x = trail[k - 2] + (trail[k] - trail[k - 2]) * t, y = trail[k - 1] + (trail[k + 1] - trail[k - 1]) * t;
      p.vx = trail[k - 2] - trail[k]; p.vy = trail[k - 1] - trail[k + 1]; p.x = x; p.y = y; want += gap;
    }
    gone += l;
    if (i >= L.parts.length) { trail.length = k + 2; break; }
  }
}
const head = (L, a, v, dt) => { const h = L.parts[0]; h.x = L.x = L.x + Math.cos(a) * v * dt; h.y = L.y = L.y + Math.sin(a) * v * dt; h.vx = Math.cos(a) * v; h.vy = Math.sin(a) * v; L.a = a; };
const veer = (from, to, by) => { const d = Math.atan2(Math.sin(to - from), Math.cos(to - from)); return from + Math.max(-by, Math.min(by, d)); };
function snake(run, L, n, gap, r, big) {
  L.a = Math.atan2(run.hero.y - L.y, run.hero.x - L.x); L.trail = [];
  for (let i = 0; i <= n; i++) part(run, L, L.x, L.y, {r: i ? r : big, seg: i, look: !i ? 0 : i === n ? 3 : 1 + i % 2, soft: i ? 1 : 2});
  for (let i = 0; i < n * gap + 40; i += 8) L.trail.push(L.x - Math.cos(L.a) * i, L.y - Math.sin(L.a) * i);
}

const BODY = {
  // The centipede people used to feed. It runs right across the village and its body is a wall; cut short, it runs faster.
  mite: {
    rise(run, L) { snake(run, L, 12, 46, 26, 34); L.lost = 0; L.breaths = 0; },
    turn(run, L) { L.breaths++; },
    step(run, L, dt) {
      const h = run.hero, quick = 1 + L.lost * 0.05, to = Math.atan2(h.y - L.y, h.x - L.x), d = Math.hypot(h.x - L.x, h.y - L.y);
      if (L.mode === 'rise' || L.mode === 'roam') {
        // Round you at a distance, looking for a line.
        const swing = d > 330 ? 0 : d < 190 ? 2.2 : 1.35;
        head(L, veer(L.a, to + swing * (L.turn ||= run.roll() < 0.5 ? 1 : -1), 2.6 * dt), 215 * quick, dt);
        if (L.wait < 0) {
          if (L.breaths > 0) { const s = foretell(run, {shape: 'fan', x: L.x, y: L.y, a: to, half: 0.52, r: 240, time: 1, of: L, lord: true}); if (s) { L.breaths--; L.mode = 'inhale'; L.wait = 1; L.aim = to; run.events.push({t: 'inhale', id: L.id}); } }
          else { const l = Math.min(1150, d + 420), s = foretell(run, {shape: 'road', x: L.x, y: L.y, a: to, l, w: 72, time: 1, of: L, lord: true}); if (s) { L.mode = 'aim'; L.wait = 1; L.aim = to; L.far = l; } }
        }
      } else if (L.mode === 'inhale' || L.mode === 'aim') {
        head(L, L.aim, 0.01, dt);
        if (L.wait < 0) {
          if (L.mode === 'aim') { L.mode = 'dash'; L.wait = L.far / (600 * quick); run.events.push({t: 'dash', id: 'mite', x: L.x, y: L.y}); }
          else { L.mode = 'breathe'; L.wait = 3; L.fire = {kind: 'breath', fan: true, x: L.x, y: L.y, a: L.aim, half: 0.52, r: 240, life: 3, max: 3, dps: 0, foul: L.dmg * 0.6, by: '지네의 붉은 불', lord: true}; run.zones.push(L.fire); run.events.push({t: 'breathe', x: L.x, y: L.y}); }
        }
      } else if (L.mode === 'dash') { head(L, L.aim, 600 * quick, dt); if (L.wait < 0) rest(L, run.roll.range(1.8, 2.6)); }
      else if (L.mode === 'breathe') { L.aim = veer(L.aim, to, 0.4 * dt); head(L, L.aim, 0.01, dt); L.fire.a = L.aim; if (L.wait < 0) rest(L, 1.4); }
      L.x = clampTo(L.x); L.y = clampTo(L.y);
      drag(L, 46);
      // Every twelfth of its strength is one joint off the end.
      const lost = Math.min(12, Math.floor((1 - L.hp / L.max) * 13));
      while (L.lost < lost && L.parts.length > 1) { L.lost++; const p = L.parts.pop(); p.dead = true; run.events.push({t: 'fall', x: p.x, y: p.y, kind: 'mite', look: 0, r: p.r, lord: true}); const last = L.parts[L.parts.length - 1]; if (last.seg) last.look = 3; }
    },
  },

  // The thief from the country under the ground. Nine heads: three bite, three throw, three blow. They hang all round you, so brushing one costs nothing: only what it foretells does. One struck off grows back, unless three go within eight seconds.
  thief: {
    rise(run, L) {
      L.each = L.max / 9;
      part(run, L, L.x, L.y, {r: 58, look: 0, body: true, soft: 1});
      for (let i = 0; i < 9; i++) part(run, L, L.x, L.y, {r: 27, look: i % 3, seg: i, mild: true, hp: L.each, max: L.each, sway: run.roll() * 6});
    },
    // Struck off within eight seconds of one another, three stay off.
    hit(run, L, f, dmg) {
      if (f.off) return 0;
      f.hp -= dmg;
      if (f.hp > 0) return dmg;
      f.off = true; f.back = 8; f.fell = run.t;
      run.events.push({t: 'headless', x: f.x, y: f.y, look: f.look});
      const heads = L.parts.filter(p => !p.body && !p.gone), down = heads.filter(p => p.off);
      if (down.length >= Math.min(3, heads.length)) {
        for (const p of down) p.gone = true;
        L.hp = Math.max(0, L.max * (heads.length - down.length) / 9);
        run.events.push({t: 'bound', x: L.x, y: L.y, n: down.length});
      }
      return dmg;
    },
    step(run, L, dt) {
      const h = run.hero, [body, ...heads] = L.parts, d = Math.hypot(h.x - L.x, h.y - L.y) || 1;
      if (L.mode === 'rise') { if (L.wait < 0) L.mode = 'fight'; } else if (d > 170) { L.x += (h.x - L.x) / d * 52 * dt; L.y += (h.y - L.y) / d * 52 * dt; }
      body.x = L.x; body.y = L.y; body.vx = h.x - L.x; body.vy = h.y - L.y;
      const live = heads.filter(p => !p.gone);
      live.forEach((p, i) => {
        // The heads hang out in front of him in two staggered rows, and one that bites goes all the way.
        const w = Math.PI * (0.02 + 0.96 * (live.length > 1 ? i / (live.length - 1) : 0.5)), s = Math.sin(run.t * 1.3 + p.sway), far = i % 2 ? 1 : 0.76;
        let tx = L.x + Math.cos(w) * (182 * far + s * 14), ty = L.y + 30 + Math.sin(w) * (112 * far + s * 10);
        if (p.lunge > 0) { p.lunge -= dt; tx = p.lx; ty = p.ly; }
        const k = 1 - Math.exp(-(p.lunge > 0 ? 18 : 5) * dt), ox = p.x, oy = p.y;
        p.x += (tx - p.x) * k; p.y += (ty - p.y) * k; p.vx = h.x - p.x; p.vy = h.y - p.y; p.move = Math.hypot(p.x - ox, p.y - oy);
        p.act = Math.max(0, (p.act || 0) - dt);
        if (p.off && (p.back -= dt) < 0) { p.off = false; p.hp = p.max = p.max * 0.6; run.events.push({t: 'regrow', x: p.x, y: p.y}); }
      });
      if (L.mode === 'fight' && L.wait < 0) {
        const p = run.roll.pick(live.filter(p => !p.off && !(p.act > 0)).concat([null]));
        L.wait = 0.25;
        if (!p) return;
        if (p.look === 0) { const x = h.x + h.vx * 0.35, y = h.y + h.vy * 0.35; if (!foretell(run, {shape: 'disc', x, y, r: 58, time: 1, dmg: L.dmg, by: '도둑의 큰 입', mark: 'bite', of: L, lord: true, land: () => { p.lunge = 0.4; p.lx = x; p.ly = y; }})) return; }
        else if (p.look === 1) { let any = false; for (let i = 0; i < 3; i++) { const a = run.roll() * 6.283, r = i ? run.roll.range(60, 150) : 0; any = !!foretell(run, {shape: 'disc', x: h.x + h.vx * 0.5 + Math.cos(a) * r, y: h.y + h.vy * 0.5 + Math.sin(a) * r, r: 38, time: 1 + i * 0.2, dmg: L.dmg * 0.7, by: '도둑이 던진 바위', mark: 'boulder', rock: true, thrown: {x: p.x, y: p.y}, of: L, lord: true}) || any; } if (!any) return; }
        else { const a = Math.atan2(h.y - p.y, h.x - p.x); foretell(run, {shape: 'road', x: p.x, y: p.y, a, l: 460, w: 96, time: 1, push: 620, soft: true, high: 200, mark: 'blow', of: L, lord: true}); }
        p.act = 1.3; L.wait = 1.45 - (9 - live.length) * 0.07;
      }
    },
  },

  // Gangcheol, who never became a dragon. It coils round you and draws shut; then burns the ground it passes over; then comes down out of the sky.
  drake: {
    rise(run, L) { snake(run, L, 17, 58, 30, 38); },
    turn(run, L) {
      run.signs = run.signs.filter(s => !s.lord);
      for (const p of L.parts) { p.off = false; p.open = false; p.look = !p.seg ? 0 : p === L.parts[L.parts.length - 1] ? 3 : 1; p.soft = p.seg ? 1 : 2; }
      L.trail = []; for (let i = 0; i < 17 * 58 + 40; i += 8) L.trail.push(L.x - Math.cos(L.a) * i, L.y - Math.sin(L.a) * i);
      if (L.stage === 1) { L.mode = 'up'; L.wait = 1.4; } else rest(L, 1.6);
    },
    step(run, L, dt) {
      const h = run.hero, to = Math.atan2(h.y - L.y, h.x - L.x), d = Math.hypot(h.x - L.x, h.y - L.y), P = L.parts, R = 165;
      if (L.mode === 'rise' || L.mode === 'roam') {
        head(L, veer(L.a, to + (d < 210 ? 1.5 : d > 380 ? 0 : 1.2) * (L.turn ||= run.roll() < 0.5 ? 1 : -1), 2.4 * dt), 230, dt);
        if (L.wait < 0) {
          if (L.stage === 3) { L.mode = 'coil'; L.cx = clampTo(h.x + h.vx * 0.2); L.cy = clampTo(h.y + h.vy * 0.2); L.w = Math.atan2(L.y - L.cy, L.x - L.cx); L.round = 0; L.wait = 4; run.events.push({t: 'coil', x: L.cx, y: L.cy}); }
          else if (L.stage === 2) { L.mode = 'sweep'; L.wait = 4.4; L.spent = 0; run.events.push({t: 'dash', id: 'drake', x: L.x, y: L.y}); }
          else { L.mode = 'up'; L.wait = 1.4; }
        }
        drag(L, 58);
      } else if (L.mode === 'coil') {
        // In along a spiral, then round until it bites its own tail.
        const far = Math.hypot(L.x - L.cx, L.y - L.cy), r = Math.max(R, far - 900 * dt), spin = 980 / r * dt * L.turn, x = L.cx + Math.cos(L.w += spin) * r, y = L.cy + Math.sin(L.w) * r;
        P[0].vx = x - L.x; P[0].vy = y - L.y; L.a = Math.atan2(y - L.y, x - L.x); P[0].x = L.x = x; P[0].y = L.y = y;
        if (r <= R + 2) L.round += Math.abs(spin);
        drag(L, 58);
        if (L.round > 6.4 || L.wait < 0) {
          const gap = P[6 + (run.roll() * 7 | 0)], next = P[P.indexOf(gap) + 1], a = Math.atan2((gap.y + next.y) / 2 - L.cy, (gap.x + next.x) / 2 - L.cx);
          const s = foretell(run, {shape: 'noose', x: L.cx, y: L.cy, r: R, a, half: 0.36, time: 1.25, dmg: L.dmg, by: '강철이의 조이기', mark: 'squeeze', of: L, lord: true, high: 90});
          if (s) { gap.open = next.open = true; gap.look = next.look = 2; gap.soft = next.soft = 2; L.mode = 'shut'; L.wait = 1.25; L.exit = a; } else rest(L, 1);
        }
      } else if (L.mode === 'shut') {
        // Nobody stands about in the way out.
        const c = Math.cos(L.exit), q = Math.sin(L.exit);
        near(run, L.cx + c * R, L.cy + q * R, 170, f => { if (f.boss || f.chief) return; const x = f.x - L.cx, y = f.y - L.cy, side = x * -q + y * c, off = 74 - Math.abs(side), by = Math.sign(side || 1) * Math.min(off, 420 * dt); if (off > 0 && x * c + y * q > 30) { f.x -= q * by; f.y += c * by; f.held = Math.max(f.held || 0, 0.3); } }, true);
        if (L.wait < 0) { L.mode = 'spent'; L.wait = 2; for (const p of P) { p.open = false; if (p.look === 2) p.look = 1; p.soft = 2; } }
      } else if (L.mode === 'spent') {
        // Drawn into a knot with its head on top: the time to hit it.
        P.forEach((p, i) => { const w = i * 1.1, r = 16 + i * 5; p.x += (L.cx + Math.cos(w) * r - p.x) * dt * 7; p.y += (L.cy + Math.sin(w) * r - p.y) * dt * 7; p.vx = -Math.sin(w); p.vy = Math.cos(w); });
        L.x = P[0].x; L.y = P[0].y;
        if (L.wait < 0) { for (const p of P) p.soft = p.seg ? 1 : 2; L.trail = P.flatMap(p => [p.x, p.y]); rest(L, 1.6); }
      } else if (L.mode === 'sweep') {
        // Everything it passes over burns, but never beside a lamp you lit.
        head(L, veer(L.a, to + Math.sin(L.t * 1.6) * 0.75, 1.9 * dt), 330, dt);
        if ((L.spent += 330 * dt) > 62) {
          L.spent = 0;
          const lamp = run.land.places.some(p => p.lit && p.lamp && Math.hypot(p.lamp.x - L.x, p.lamp.y - L.y) < 170);
          if (!lamp) run.zones.push({kind: 'scorch', x: L.x, y: L.y, r: 46, warn: 0.8, life: 6.4, max: 6.4, dps: 0, foul: L.dmg * 0.5, by: '강철이가 태운 자리', lord: true});
        }
        drag(L, 58);
        if (L.wait < 0) { for (const p of P) p.soft = 2; rest(L, 2); L.lull = true; }
      } else if (L.mode === 'up') {
        for (const p of P) p.off = true;
        if (L.wait < 1.2 && !L.sky) { L.sky = true; run.events.push({t: 'sky', x: L.x, y: L.y}); }
        if (L.wait < 0) { const s = foretell(run, {shape: 'disc', x: h.x, y: h.y, r: 106, time: 1.5, follow: 0.75, dmg: L.dmg, by: '하늘에서 내리꽂힌 강철이', mark: 'crash', of: L, lord: true, high: 60, land: s => { L.x = clampTo(s.x); L.y = clampTo(s.y); L.mode = 'stuck'; L.wait = 4; L.sky = false; P[0].off = false; P[0].x = L.x; P[0].y = L.y; P[0].look = 4; P[0].soft = 2; P[0].r = 58; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + L.t; run.zones.push({kind: 'scorch', x: L.x + Math.cos(a) * 165, y: L.y + Math.sin(a) * 165, r: 40, warn: 0.8, life: 4, max: 4, dps: 0, foul: L.dmg * 0.5, by: '강철이가 태운 자리', lord: true}); } }}); if (s) { L.mode = 'fall'; L.wait = 9; } else L.wait = 0.3; }
      } else if (L.mode === 'stuck') { P[0].x = L.x; P[0].y = L.y; if (L.wait < 0) { P[0].r = 38; P[0].look = 0; L.mode = 'up'; L.wait = 1.4; } }
      if (L.mode === 'roam' && L.lull && L.wait < 0.6) { L.lull = false; for (const p of P) p.soft = p.seg ? 1 : 2; }
    },
  },
};
function rest(L, time) { L.mode = 'roam'; L.wait = time; L.turn = -L.turn || 1; }
