// The camera with nothing drawn: where it stands, how close it is, and what of the hill that leaves on the screen. The page looks through it, and so do the bots and the tests.
import {SIZE} from '../rules/land.js';
import {RUN} from '../rules/run.js';

// Seen from fifty degrees up: ground is drawn this much shorter, and height lifts by this much.
export const FLAT = Math.sin(50 * Math.PI / 180), RISE = Math.cos(50 * Math.PI / 180);
export const Y = (y, z) => y * FLAT - z * RISE;
export const lens = () => ({x: 0, y: 0, zoom: 1, base: 1, w: 1, h: 1, dpr: 1, shake: 0, sx: 0, sy: 0});

// Tells the rules what is on the screen, for the crowd can only be hit there.
function tell(cam, run) {
  const h = run.hero;
  run.eye = {x: cam.w / 2 / cam.zoom, y: cam.h / 2 / cam.zoom / FLAT, dx: cam.x - h.x, dy: (cam.y - Y(h.y, run.land.height(h.x, h.y))) / FLAT};
}
// A new hill: straight onto the hero.
export function settle(cam, run) { cam.x = run.hero.x; cam.y = Y(run.hero.y, run.hero.z); cam.shake = 0; }
// The screen is this large now.
export function fit(cam, run, w, h) {
  cam.w = w; cam.h = h;
  // A telephone lying down is a slot: from further off, or what comes from above and below is on you before you have seen it.
  cam.slot = w > h && h < 500;
  cam.base = Math.max(cam.slot ? 0.82 : 0.98, Math.min(1.45, Math.sqrt(w * h) / 700));
  if (!run) return;
  run.reach = Math.max(500, Math.min(760, Math.max(w / 2 / cam.base, h / 2 / cam.base / FLAT) + 70));
  tell(cam, run);
}
// Runs a little ahead of the hero, draws back the faster he goes, and never looks far past the end of the hill. While a lord is up it leans his way, less when that would push you up under the words at the top.
export function follow(cam, run, dt, calm = false) {
  const h = run.hero, L = run.land, fast = Math.max(0, h.v / RUN - 1), z = L.height(h.x, h.y), look = calm ? 0 : 0.34, B = !calm && run.boss && !run.boss.dead ? run.boss : null;
  const lx = cam.w / cam.zoom * 0.17, ly = cam.h / cam.zoom * 0.13, pull = (v, m, up = m) => Math.max(-m, Math.min(up, v * 0.4)), k = 1 - Math.exp(-5.5 * dt);
  // Lying down, the words along the top take a sixth of the picture, so you stand a little below the middle of it.
  const under = cam.slot ? cam.h / cam.zoom * 0.05 : 0;
  const tx = h.x + h.vx * look * (B ? 0.4 : 1) + (B ? pull(B.x - h.x, lx) : 0), ty = -under + Y(h.y + h.vy * look * (B ? 0.4 : 1), z + (h.z - z) * 0.35) + (B ? pull((B.y - h.y) * FLAT, ly, ly * 0.45) : 0);
  cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
  cam.zoom += (cam.base * (1 - Math.min(0.14, fast * 0.09) - (B ? cam.slot ? 0.12 : 0.08 : 0)) - cam.zoom) * (1 - Math.exp(-2.2 * dt));
  if (Math.abs(cam.zoom - cam.base) > 0.6) cam.zoom = cam.base;
  const hw = cam.w / 2 / cam.zoom, hh = cam.h / 2 / cam.zoom, room = 36;
  cam.x = hw * 2 > SIZE + room * 2 ? SIZE / 2 : Math.max(hw - room, Math.min(SIZE + room - hw, cam.x));
  cam.y = hh * 2 > SIZE * FLAT + room * 2 ? SIZE * FLAT / 2 : Math.max(hh - room, Math.min(SIZE * FLAT + room - hh, cam.y));
  tell(cam, run);
}
