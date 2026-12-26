import {outline} from '../art.js';
// Soft shapes painted once at load: shadows, glows, rings, smoke, splats and the numbers that pop.
export function paintDabs() {
  const c = document.createElement('canvas'), W = 1024, H = 640, at = {};
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const cell = (name, x, y, w, h, draw) => { at[name] = [x / W, y / H, (x + w) / W, (y + h) / H, w / h]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(w, h); g.restore(); };
  const radial = (stops, r = 1) => (w, h) => { const f = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2 * r); for (const [p, a] of stops) f.addColorStop(p, `rgba(255,255,255,${a})`); g.fillStyle = f; g.fillRect(0, 0, w, h); };
  cell('soft', 2, 2, 124, 124, radial([[0, 1], [0.35, 0.62], [0.7, 0.16], [1, 0]]));
  cell('disc', 130, 2, 124, 124, radial([[0, 1], [0.86, 1], [0.95, 0]]));
  cell('core', 258, 2, 124, 124, radial([[0, 1], [0.12, 0.9], [0.3, 0.32], [0.6, 0.08], [1, 0]]));
  cell('ring', 386, 2, 252, 252, radial([[0, 0], [0.70, 0], [0.86, 0.35], [0.94, 1], [0.985, 0.5], [1, 0]]));
  cell('thin', 642, 2, 252, 252, radial([[0, 0], [0.93, 0], [0.965, 1], [0.99, 0]]));
  cell('smoke', 2, 130, 124, 124, w => { for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 6 + i * 1.4, s = 26 - i * 0.55, x = w / 2 + Math.cos(a) * r, y = w / 2 + Math.sin(a) * r, f = g.createRadialGradient(x, y, 0, x, y, s); f.addColorStop(0, 'rgba(255,255,255,.34)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(0, 0, w, w); } });
  cell('splat', 130, 130, 124, 124, w => { g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * 6.2832, r = 37 + 9 * Math.sin(a * 5 + 1) + 7 * Math.sin(a * 8) + 4 * Math.sin(a * 13 + 2); g.lineTo(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r); } g.fill(); for (let i = 0; i < 6; i++) { const a = i * 1.1 + 0.4; g.beginPath(); g.arc(w / 2 + Math.cos(a) * 54, w / 2 + Math.sin(a) * 54, 3 + i % 3, 0, 7); g.fill(); } });
  cell('streak', 2, 262, 124, 28, (w, h) => { const f = g.createLinearGradient(0, 0, w, 0); f.addColorStop(0, 'rgba(255,255,255,0)'); f.addColorStop(0.8, 'rgba(255,255,255,1)'); f.addColorStop(1, 'rgba(255,255,255,.2)'); g.fillStyle = f; g.beginPath(); g.ellipse(w / 2, h / 2, w / 2, h / 2 - 3, 0, 0, 7); g.fill(); });
  cell('flame', 130, 258, 60, 90, (w, h) => { const f = g.createRadialGradient(w / 2, h * 0.7, 2, w / 2, h * 0.62, h * 0.55); f.addColorStop(0, '#fff'); f.addColorStop(0.35, 'rgba(255,255,255,.85)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.beginPath(); g.moveTo(w / 2, 2); g.bezierCurveTo(w * 0.62, h * 0.32, w * 0.98, h * 0.46, w * 0.93, h * 0.74); g.bezierCurveTo(w * 0.86, h, w * 0.14, h, w * 0.07, h * 0.74); g.bezierCurveTo(w * 0.02, h * 0.5, w * 0.4, h * 0.36, w / 2, 2); g.fill(); });
  cell('spark', 194, 258, 60, 60, w => { g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832 - 1.5708, r = i % 2 ? 5 : 29; g.lineTo(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r); } g.fill(); });
  cell('white', 200, 322, 20, 20, (w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); });
  // Solid across the middle and soft at both edges, so a band laid with it has no stairs down its sides.
  cell('band', 900, 2, 28, 28, (w, h) => { const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0.06, '#fff0'); f.addColorStop(0.2, '#fff'); f.addColorStop(0.8, '#fff'); f.addColorStop(0.94, '#fff0'); g.fillStyle = f; g.fillRect(0, 0, w, h); });
  cell('wedge', 386, 262, 252, 252, w => { const f = g.createLinearGradient(0, 0, w, 0); f.addColorStop(0, 'rgba(255,255,255,.75)'); f.addColorStop(1, 'rgba(255,255,255,.12)'); g.fillStyle = f; g.fillRect(0, 0, w, w); });
  // Numbers in the same brush as the signs, dark-edged so they read over anything.
  g.lineJoin = 'round';
  [...'0123456789'].forEach((d, i) => cell('n' + d, 2 + i * 48, 524, 46, 76, (w, h) => { const [wide, path] = outline(d), k = 0.142, shape = new Path2D(path); g.translate(w / 2 - wide * k / 2, 2); g.scale(k, k); g.strokeStyle = 'rgba(20,10,8,.94)'; g.lineWidth = 70; g.stroke(shape); g.fillStyle = '#fff'; g.fill(shape); g.lineWidth = 12; g.strokeStyle = '#fff'; g.stroke(shape); }));
  return {canvas: c, at};
}
