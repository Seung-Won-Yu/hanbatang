// The three lords on screen. A lord is many bodies: two of them are lines of carved joints, the third is nine necks out of one trunk.
import {rgba} from './gl.js';
import {FLAT, RISE} from './lens.js';
const HEAD = ['thiefbite', 'thiefrock', 'thiefwind'];
// Where each neck leaves the trunk: x, y from its feet, the way the collar points, and whether it comes from behind.
const COLLAR = [[-64, -106, -.82, -.33], [-53, -133, -.67, -.56, 1], [-38, -114, -.47, -.53], [-20, -140, -.25, -.70, 1], [0, -120, 0, -.61], [20, -140, .25, -.70, 1], [38, -114, .47, -.53], [53, -133, .67, -.56, 1], [64, -106, .82, -.33]];
// Which of the five baked headings, and whether to mirror it.
export function heading(a) { const o = Math.round((a / Math.PI * 180 + 270) / 45) % 8; return [o <= 4 ? o : 8 - o, o > 0 && o < 4]; }

export function lordly({put, daub, fire, Y, line}) {
  let stuck = false;
  const tint = (p, L, clock) => p.soft > 1 && p.seg ? 0.10 + 0.08 * Math.sin(clock * 9) : 0;
  // One joint of a long body.
  function joint(run, p, y, clock) {
    const L = p.lord, [d, flip] = heading(Math.atan2(p.vy, p.vx || 0.001)), id = L.id, out = Math.min(1, (L.mode === 'rise' ? 1.6 - L.wait : 9) * 4 - p.seg * 0.25);
    if (out <= 0) return;
    let look = p.look, up = 0, turn = 0, alpha = out;
    if (id === 'drake') {
      if (look === 4) { put('table', 0, 'drake/4-0', p.x, y, 1, {turn: Math.sin(clock * 6) * 0.02, flash: p.flash * 0.25 + 0.05 + 0.05 * Math.sin(clock * 8)}); return; }
      if (L.mode === 'up' || L.mode === 'fall') {
        const gone = L.mode === 'fall' ? 9 : 1.4 - L.wait;
        // Out of the pit it goes up in one column; from the ground every joint lifts where it lies.
        up = stuck ? gone * 900 - p.seg * 52 : Math.max(0, gone - p.seg * 0.025) ** 2 * 900;
        if (up < 0 || up > 900) return;
        alpha *= 1 - up / 900;
        if (stuck) { put('table', 0, `drake/${look || 0}-4`, L.x + Math.sin(p.seg * 0.7 + clock * 6) * 16, Y(L.y, run.land.height(L.x, L.y)) - up, 1, {c: rgba(1, 1, 1, alpha)}); return; }
      }
      // Its scales stand open whenever it can be hurt for double.
      if (look === 1 && p.soft > 1) look = 2;
      turn = Math.sin(clock * 5 - p.seg * 0.7) * 0.05; up += 3 * Math.sin(clock * 6 - p.seg * 0.8);
    } else {
      if (look === 1 || look === 2) look = 1 + (p.seg + (clock * (L.mode === 'dash' ? 16 : 8) | 0) & 1);
      up = L.mode === 'dash' ? 2 : 1.5 * Math.sin(clock * 12 - p.seg);
    }
    // Of all that length only the head bites, so the rest of him hangs back in the dark, but for the scales that stand open to be hit.
    const head = id === 'drake' && !p.seg, k = head ? 1.14 : 1, dark = id === 'drake' && !head && !(p.soft > 1) ? 0.62 : 1, shape = {flip, turn, c: rgba(dark, dark, dark, alpha), flash: id === 'drake' ? Math.min(0.2, p.flash * 0.10 + tint(p, L, clock)) : Math.min(0.5, p.flash * 0.3 + tint(p, L, clock))};   // he is struck without a pause: a full blink each time would leave him white
    put('table', 0, `${id}/${look}-${d}`, p.x - 0.6, y - up * RISE - (id === 'drake' ? 3.2 : 1.4), k, {...shape, flash: 1, c: rgba(1, 0.76, 0.46, (id === 'drake' ? 0.62 * dark : 0.45) * alpha)}); // lit from above, and he, the last of them, the most
    put('table', 0, `${id}/${look}-${d}`, p.x, y - up * RISE, k, shape);
    // Its breath: fire that comes and goes between the teeth, so that you find the head first however long the body is.
    if (head && d < 4 && up < 40) {
      const a = Math.atan2(p.vy, p.vx || 0.001), c = Math.cos(a), s = Math.sin(a) * FLAT, mx = p.x + c * 46, my = y - up * RISE - 22 + s * 34, b = 0.55 + 0.45 * Math.sin(clock * 2.6);
      daub('core', mx, my, 58 + 26 * b, 46 + 20 * b, rgba(1, 0.46, 0.10, (0.35 + 0.35 * b) * alpha), 1);
      for (let i = 0; i < 4; i++) { const t = (clock * 1.5 + i / 4) % 1, g = Math.sin(t * 3.14) * (0.5 + 0.7 * b); fire(mx + c * t * 30 + (i % 2 ? 6 : -6), my + s * t * 24 + 10, 10 * g, 15 * g, i + 3, rgba(1, 1, 1, alpha)); }
    }
  }
  const knot = (L, p) => { const [dx, dy, ax, ay, back] = COLLAR[8 - p.seg]; return {x: L.x + dx, dy, ax, ay, back}; };
  // Where the rules say a head is, it is over that spot: carried high until it strikes, and then it comes down to the ground.
  const lift = new WeakMap(), lit = new WeakMap();
  function jaw(run, p) {
    const low = p.lunge > 0 || p.act > 0 && p.act < 0.34, to = low ? 8 : 78 + (p.seg % 2) * 26, was = lift.get(p) ?? to, now = was + (to - was) * (low ? 0.4 : 0.12);
    lift.set(p, now);
    return [p.x, Y(p.y, run.land.height(p.x, p.y)) - 8 - now * RISE];
  }
  // A neck is thick where it leaves the shoulders and thin behind the jaw, and it is never quite still.
  function neck(run, L, p, by, [hx, hy], clock) {
    if (p.gone || L.mode === 'rise') return;
    const c = knot(L, p), x0 = c.x, y0 = by + c.dy, sprout = p.off ? Math.max(0, 1 - p.back / 2.4) : 1;
    if (sprout <= 0) return;
    const x3 = hx, y3 = hy - 22, l = Math.hypot(x3 - x0, y3 - y0), side = Math.sign(x3 - x0 || 1) * Math.max(0, 1 - Math.abs(x3 - x0) / 120), sway = Math.sin(clock * 1.7 + p.sway) * 10;
    const x1 = x0 + c.ax * l * 0.6 + side * 64 + sway, y1 = y0 + c.ay * l * 0.5 - 26, x2 = x3 + (x0 - x3) * 0.05 + side * 46 - sway, y2 = y3 - l * 0.34 - 20, N = 20, pts = [];
    for (let i = 0; i <= N; i++) { const t = i / N * sprout, u = 1 - t; pts.push([u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3]); }
    const w = i => 14.5 - 6.5 * (i / N) ** 0.7;
    for (let i = 1; i <= N; i++) line([pts[i - 1], pts[i]], w(i) + 2.4, rgba(0.10, 0.03, 0.05));
    // Light comes from the upper left all the way along, so the bright flank slides round the neck as it turns.
    for (let i = 1; i <= N; i++) {
      const [x, y] = pts[i], [u, v] = pts[i - 1], g = i / N, r = w(i), a = Math.atan2(y - v, x - u), nx = Math.sin(a), ny = -Math.cos(a), d = -0.5 * nx - 0.86 * ny, brass = i === 2 || i === 3;
      const side = (at, wide, c) => { const o = r * at * d; line([[u + nx * o, v + ny * o], [x + nx * o, y + ny * o]], wide, c); };
      side(0, r + (brass ? 1.6 : 0), brass ? rgba(0.42, 0.24, 0.07) : rgba(0.34 + 0.14 * g, 0.11 + 0.08 * g, 0.08 + 0.02 * g));
      side(0.30, r * 0.66, brass ? rgba(0.80, 0.55, 0.18) : rgba(0.66 + 0.16 * g, 0.29 + 0.13 * g, 0.15 + 0.07 * g));
      side(0.52, r * 0.30, brass ? rgba(1, 0.84, 0.44) : rgba(0.90, 0.52 + 0.08 * g, 0.28 + 0.06 * g));
      // Folds of skin across the shaded side.
      if (!brass && i % 2 && i < N) line([[x - nx * r * d, y - ny * r * d], [x + nx * r * 0.5 * d, y + ny * r * 0.5 * d]], 1.1, rgba(0.15, 0.05, 0.05, 0.6));
    }
  }
  function trunk(run, p, y, clock) {
    const L = p.lord, heads = L.parts.filter(h => !h.body), out = Math.min(1, (L.mode === 'rise' ? 1.6 - L.wait : 9) * 1.4), by = y + (1 - out) * 120, hit = heads.some(h => h.act > 0.9);
    for (const h of heads) if (knot(L, h).back && out === 1) neck(run, L, h, by, jaw(run, h), clock);
    put('table', 0, 'thief/0-0', p.x, by, 1, {sx: 1 + 0.012 * Math.sin(clock * 2), sy: (1 - 0.012 * Math.sin(clock * 2)) * (hit ? 0.98 : 1), c: rgba(1, 1, 1, out)});
    // One that has just been struck off has no face to draw it with.
    for (const h of heads) if (h.off && !knot(L, h).back && out === 1) neck(run, L, h, by, jaw(run, h), clock);
  }
  function face(run, p, clock) {
    const L = p.lord;
    if (p.gone || p.off || L.mode === 'rise') return;
    const at = jaw(run, p), [x, y] = at;
    if (!knot(L, p).back) neck(run, L, p, Y(L.y, run.land.height(L.x, L.y)), at, clock);
    const open = p.act > 0.3 || p.lunge > 0, s = p.act > 0 && p.act < 1.3 ? 1 + 0.10 * Math.sin(Math.min(1, (1.3 - p.act) * 2.4) * Math.PI) : 1, name = `${HEAD[p.look]}/${open ? 1 : 0}-0`, sway = Math.sin(clock * 1.8 + p.sway) * 0.09, ko = p.max ? p.hp / p.max : 1, busy = p.act > 0 || p.lunge > 0;
    // The ones about to do something are lit, the rest hang back in the dark. Only the three nearest to coming off say how near.
    const q = lit.get(p) ?? 1, tone = q + ((busy ? 1 : 0.62) - q) * 0.14; lit.set(p, tone);
    put('table', 0, name, x - 0.7, y - 1.3, s, {turn: sway, flash: 1, c: busy ? rgba(1, 0.42, 0.30, 0.95) : rgba(1, 0.76, 0.5, 0.45)});
    put('table', 0, name, x, y, s, {turn: sway, c: rgba(tone, tone, tone), flash: p.flash * 0.35 * tone});
    if (ko < 0.999 && L.parts.filter(h => !h.body && !h.off && !h.gone && h.max && h.hp / h.max < ko).length < 3) { daub('white', x, y + 21, 21.5, 3.6, rgba(0.08, 0.02, 0.05, 0.9)); daub('white', x - 20 + 20 * ko, y + 21, 20 * ko, 2, rgba(1, 0.80, 0.24)); }
    if (p.look === 2 && open) for (let i = 0; i < 5; i++) { const t = (clock * 2 + i * 0.2) % 1; daub('streak', x + p.vx / (Math.hypot(p.vx, p.vy) || 1) * t * 70, y + 4 + p.vy / (Math.hypot(p.vx, p.vy) || 1) * t * 48, 16, 2, rgba(0.85, 0.95, 1, 0.6 * (1 - t)), 0.3, Math.atan2(p.vy, p.vx)); }
  }
  return {
    watch(L) { if (!L || L.mode === 'stuck') stuck = !!L; else if (L.mode !== 'up' && L.mode !== 'fall') stuck = false; },
    // A head carried high goes in front of whatever stands a little nearer.
    above: p => p.kind === 'thief' && !p.body ? p.lunge > 0 ? 16 : 64 : 0,
    // Drawn in its turn among everything else that stands on the ground.
    body(run, p, y, clock) { if (p.kind !== 'thief') joint(run, p, y, clock); else if (p.body) trunk(run, p, y, clock); else face(run, p, clock); },
    shade(run, p, y) {
      if (p.gone || p.off || p.look === 4) return;
      const r = p.body ? 104 : p.kind === 'thief' ? 24 : p.r * 1.35;
      daub('soft', p.x + 3, y + (p.body ? 10 : 6), r, r * 0.62, rgba(0.01, 0.03, 0.05, 0.75));
    },
    // The shadow of something very large, coming down.
    fall(run, L, clock) {
      const s = run.signs.find(s => s.mark === 'crash');
      if (L.mode !== 'fall' || !s) return;
      const x = s.x, y = Y(s.y, run.land.height(s.x, s.y)), t = 1 - s.left / s.time;
      daub('soft', x, y, 40 + 90 * t, (40 + 90 * t) * FLAT, rgba(0.01, 0.01, 0.03, 0.75 * t));
      if (s.left < 0.42) for (let i = 8; i >= 0; i--) { const up = s.left / 0.42 * 760 + i * 46; put('table', 0, `drake/${i ? 1 : 0}-0`, x + Math.sin(i * 0.9 + clock * 8) * 10, y - up, 1, {c: rgba(1, 1, 1, Math.max(0, 1 - up / 900))}); }
    },
    breath(run, z, y, clock) {
      const n = 26, on = Math.min(1, z.life * 2.4);
      for (let i = 0; i < n; i++) { const t = (clock * 1.9 + i * 0.618) % 1, a = z.a + (((i * 0.377 + 0.13) % 1) - 0.5) * z.half * 1.9, r = 30 + (z.r - 26) * t, g = (0.5 + t * 1.15) * on * Math.min(1, (1 - t) * 4); if (g > 0.05) fire(z.x + Math.cos(a) * r, y + Math.sin(a) * r * FLAT + 9, 21 * g, 25 * g, i, rgba(1, 1, 1, 0.95)); }
    },
  };
}
