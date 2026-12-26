// Gangcheol, the serpent sealed under the dolmen. It never became a dragon, and drought follows it.
// Each coil fights its own way, and bursts when it is beaten.
import {blast, hatch, spit} from './run.js';
import {SIZE} from './land.js';

// tier 3: it breathes fire in spirals. tier 2: it rears and slams, and the ring must be jumped. tier 1: it charges.
// Shots leave from the edge of its coils, so its face stays clear and nothing appears on top of you.
const from = (run, f, a, v, dmg, more) => spit(run, f.x + Math.cos(a) * f.r, f.y + Math.sin(a) * f.r, a, v, dmg, more);
export function shed(run, f, down) {
  if (down) {
    run.events.push({t: 'tier', x: f.x, y: f.y, tier: f.tier});
    blast(run, f.x, f.y, 260, 60, 'shell', 0, {src: 'serpent', push: 500, dry: true});
  }
  f.tier -= 1;
  f.max = f.hp = f.whole ??= f.hp / 3;
  f.r = [0, 58, 78, 98][f.tier];
  f.mode = 'rest';
  f.wait = 1.6;
  f.up = 0;
  f.spin = 0;
  f.speed = [0, 62, 44, 34][f.tier];
  return f;
}

export function stepSerpent(run, f, dt) {
  const h = run.hero, d = Math.hypot(h.x - f.x, h.y - f.y) || 1;
  f.wait -= dt;
  f.speed = f.mode === 'walk' || f.mode === 'rest' ? [0, 62, 44, 34][f.tier] : 0;
  f.up = Math.max(0, f.up);
  if (f.tier === 3) {
    if (f.mode === 'rest' && f.wait < 0) { f.mode = 'spiral'; f.wait = 3.2; f.shot = 0; }
    else if (f.mode === 'spiral') {
      if ((f.shot -= dt) < 0) { f.shot = 0.13; f.spin += 0.31; for (let i = 0; i < 3; i++) from(run, f, f.spin + i * 2.094, 150, 12, {from: '강철이의 불길', flame: true, life: 4.5}); }
      if (f.wait < 0) { f.mode = 'rest'; f.wait = 1.9; for (let i = 0; i < 6; i++) hatch(run, 'wisp', f.x + run.roll.range(-60, 60), f.y + run.roll.range(-60, 60)); }
    }
  } else if (f.tier === 2) {
    if (f.mode === 'rest' && f.wait < 0) { f.mode = 'crouch'; f.wait = 0.55; }
    else if (f.mode === 'crouch' && f.wait < 0) { f.mode = 'leap'; f.wait = 0.8; f.sx = f.x; f.sy = f.y; const k = Math.min(1, 300 / d); f.tx = f.x + (h.x - f.x) * k; f.ty = f.y + (h.y - f.y) * k; }
    else if (f.mode === 'leap') {
      const k = Math.min(1, 1 - f.wait / 0.8);
      f.x = f.sx + (f.tx - f.sx) * k; f.y = f.sy + (f.ty - f.sy) * k; f.up = Math.sin(k * Math.PI) * 130;
      if (f.wait < 0) { f.up = 0; f.mode = 'rest'; f.wait = 1.5; (run.rings ??= []).push({x: f.x, y: f.y, r: 60, v: 270, hit: false}); run.events.push({t: 'slam', x: f.x, y: f.y}); }
    }
  } else {
    if (f.mode === 'rest' && f.wait < 0) { f.mode = 'aim'; f.wait = 0.75; }
    else if (f.mode === 'aim') { f.ax = (h.x - f.x) / d; f.ay = (h.y - f.y) / d; if (f.wait < 0) { f.mode = 'dash'; f.wait = 0.9; f.shot = 0; } }
    else if (f.mode === 'dash') {
      f.x += f.ax * 470 * dt; f.y += f.ay * 470 * dt;
      if ((f.shot -= dt) < 0) { f.shot = 0.16; run.zones.push({kind: 'rot', x: f.x, y: f.y, r: 44, life: 4, dps: 0, foul: 10, by: '강철이가 태운 자리'}); }
      if (f.wait < 0) { f.mode = 'rest'; f.wait = 1.1; for (let i = 0; i < 10; i++) from(run, f, i * 0.628, 165, 12, {from: '강철이의 비늘'}); }
    }
  }
  f.x = Math.max(200, Math.min(SIZE - 200, f.x)); f.y = Math.max(200, Math.min(SIZE - 200, f.y));
}
