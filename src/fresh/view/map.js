// The village drawn on a scrap of paper: small in the corner while you run, large when you rest.
import {MUD, N, PATH, SIZE, WATER, CELL, EDGE} from '../rules/land.js';
import {boxPrice, askPrice, mealPrice, OPENS} from '../rules/run.js';

const WASH = {market: [226, 186, 128], ridge: [236, 200, 88], grove: [138, 180, 146]}, DOTS = 130, papers = new WeakMap();
function paper(land) {
  if (papers.has(land)) return papers.get(land);
  const c = document.createElement('canvas'), k = SIZE / DOTS;
  c.width = c.height = DOTS;
  const g = c.getContext('2d'), im = g.createImageData(DOTS, DOTS);
  for (let j = 0; j < DOTS; j++) for (let i = 0; i < DOTS; i++) {
    const x = (i + 0.5) * k, y = (j + 0.5) * k, [sx, sy] = land.slope(x, y), at = (Math.round(y / CELL) * N + Math.round(x / CELL)) * 4, s = land.spill, shade = 1 - Math.max(-0.12, Math.min(0.22, (sx + sy) * 0.55)), rim = Math.min(x, y, SIZE - x, SIZE - y);
    let ink = WASH[land.zone(x, y)];
    if (s[at + PATH] > 110) ink = [168, 118, 78]; else if (s[at + WATER] > 110) ink = [96, 140, 160]; else if (s[at + MUD] > 110) ink = [150, 112, 84];
    const mist = Math.max(0, Math.min(1, (EDGE + 20 - rim) / 90));
    for (let q = 0; q < 3; q++) im.data[(j * DOTS + i) * 4 + q] = (ink[q] * shade) * (1 - mist) + [92, 88, 92][q] * mist;
    im.data[(j * DOTS + i) * 4 + 3] = 255;
  }
  // Bamboo as short pulls of a brush
  g.putImageData(im, 0, 0);
  g.strokeStyle = '#3f7258'; g.lineWidth = 1.5; g.lineCap = 'round';
  for (const w of land.walls) { g.beginPath(); g.moveTo(w.x / k, w.y / k); g.lineTo(w.x2 / k, w.y2 / k); g.stroke(); }
  papers.set(land, c);
  return c;
}
// Whether stopping there would get you something this minute.
export function ready(run, p) {
  if (p.used || p.gone) return false;
  if (p.kind === 'jar') return p.first || run.coin >= boxPrice(run);
  if (p.kind === 'peddler') return run.coin >= askPrice(run);
  if (p.kind === 'tavern') return run.coin >= mealPrice(run);
  return p.kind === 'dolmen' ? run.t >= OPENS : p.kind === 'sotdae' || p.kind === 'grave' || p.kind === 'shrine';
}
export function chart(canvas, run, art) {
  const css = canvas.clientWidth, d = Math.min(3, devicePixelRatio || 1), size = Math.round(css * d);
  if (!css) return;
  if (canvas.width !== size) canvas.width = canvas.height = size;
  const g = canvas.getContext('2d'), k = size / SIZE, big = css > 200, dot = (x, y, r, fill, line, w = 1) => { g.beginPath(); g.arc(x, y, r * d, 0, 6.3); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = w * d; g.stroke(); } };
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(paper(run.land), 0, 0, size, size);
  for (const p of run.land.places) {
    const x = p.x * k, y = p.y * k, done = p.used || p.gone;
    if (big) {
      const f = art.sheets.table.f[p.used && {jar: 'jar-open', grave: 'grave-open', dolmen: 'dolmen-open'}[p.kind] || p.kind], q = 25 * d / Math.max(f[2], f[3]) * (p.kind === 'dolmen' ? 1.4 : 1);
      if (p.lit) dot(x, y, 13, done ? 'rgba(255, 236, 190, .35)' : 'rgba(255, 224, 140, .8)');
      if (!done && ready(run, p)) dot(x, y, 14, null, '#c8321f', 2);
      g.globalAlpha = done ? 0.45 : 1;
      g.drawImage(art.table, f[0], f[1], f[2], f[3], x - f[2] * q / 2, y - f[3] * q / 2, f[2] * q, f[3] * q);
      g.globalAlpha = 1;
    } else if (p.kind === 'dolmen') { if (!p.gone) { g.fillStyle = '#7d1712'; g.fillRect(x - 3.4 * d, y - 1.4 * d, 6.8 * d, 1.8 * d); g.fillRect(x - 2.4 * d, y, 1.5 * d, 3 * d); g.fillRect(x + 0.9 * d, y, 1.5 * d, 3 * d); } }
    else if (done) dot(x, y, 1.3, 'rgba(60, 40, 24, .45)');
    else if (!p.lit) dot(x, y, 1.9, '#fff8e4', '#3a2415', 1.1);
    else dot(x, y, 2.4, ready(run, p) ? '#d8301c' : '#8a5a34', '#fff1c8', 0.8);
  }
  if (run.boss && !run.boss.dead) dot(run.boss.x * k, run.boss.y * k, big ? 8 : 4, '#c8321f', '#fff1c8', 1.5);
  for (const f of run.foes) if (f.grave || f.elite) dot(f.x * k, f.y * k, big ? 5 : 2.6, '#7a2bd0', '#fff1c8', 1);
  const h = run.hero, r = (big ? 9 : 5.4) * d;
  g.save(); g.translate(h.x * k, h.y * k); g.rotate(h.face); g.beginPath(); g.moveTo(r, 0); g.lineTo(-r * 0.75, r * 0.72); g.lineTo(-r * 0.35, 0); g.lineTo(-r * 0.75, -r * 0.72); g.closePath(); g.fillStyle = '#1f4fa8'; g.strokeStyle = '#ffffff'; g.lineWidth = 1.4 * d; g.stroke(); g.fill(); g.restore();
}
