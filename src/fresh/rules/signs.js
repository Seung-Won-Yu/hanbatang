// What is about to hurt, laid on the ground before it does. Every leader and lord speaks in the same four shapes:
//   road   something will come down here        disc   something will land here
//   fan    something will be breathed here     noose  all of this will draw shut; leave by the gap
// A shape fills while you watch and lands the moment it is full. No more than ROOM are up at once; whoever finds no room holds the blow back.
import {wound} from './run.js';
import {shielded, turnAway} from './hero.js';

export const ROOM = 6, HUSH = 5, HELD = HUSH - 1;
const crowded = run => run.signs.filter(s => !s.soft).length >= ROOM;
// `soft` only pushes, so it neither counts against the six nor shows in red. `of` is whose blow it is: it comes to nothing if they fall first.
export function foretell(run, s) {
  if (!s.soft && crowded(run)) return null;
  const sign = {a: 0, r: 0, l: 0, w: 0, half: 0, high: 44, ...s, left: s.time};
  run.signs.push(sign);
  return sign;
}
const turned = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
export function within(s, x, y, pad = 0) {
  const dx = x - s.x, dy = y - s.y;
  if (s.shape === 'road') { const c = Math.cos(s.a), q = Math.sin(s.a), along = dx * c + dy * q; return along > -pad && along < s.l + pad && Math.abs(dy * c - dx * q) < s.w / 2 + pad; }
  const d = Math.hypot(dx, dy);
  return d < s.r + pad && (s.shape !== 'fan' || d < 24 || turned(Math.atan2(dy, dx), s.a) < s.half + pad / Math.max(40, d));
}
export function stepSigns(run, dt) {
  const h = run.hero, up = h.z - run.land.height(h.x, h.y);
  for (let i = run.signs.length - 1; i >= 0; i--) {
    const s = run.signs[i];
    if (!s) continue; // a lord may fall in the middle of this, and take the rest with it
    if (s.of?.dead) { run.signs.splice(i, 1); continue; }
    // What a hushed ghost was about to do waits with it. A lord is only held for a breath.
    if (run.hush > (s.lord ? HELD : 0)) continue;
    s.left -= dt;
    if (s.follow > 0) { s.follow -= dt; s.x = h.x; s.y = h.y; }
    if (s.left > 0) continue;
    run.signs.splice(i, 1);
    if (s.mark) run.events.push({t: s.mark, x: s.x, y: s.y, r: s.r, a: s.a, l: s.l});
    s.land?.(s);
    if (!s.dmg && !s.push || up > s.high || !within(s, h.x, h.y, 4)) continue;
    if (s.push) { h.vx += Math.cos(s.a) * s.push; h.vy += Math.sin(s.a) * s.push; run.events.push({t: 'gust', x: h.x, y: h.y}); }
    else if (s.thrown && shielded(run)) turnAway(run, Math.atan2(s.thrown.y - h.y, s.thrown.x - h.x), s.dmg);
    else wound(run, s.dmg, s.by);
  }
}
