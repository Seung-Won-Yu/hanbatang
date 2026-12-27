// The village drawn on a scrap of paper: small in the corner while you run, large when you rest.
import {half} from '../art.js';
import {MUD, N, PATH, SIZE, WATER, CELL, EDGE} from '../rules/land.js';
import {boxPrice, askPrice, mealPrice, OPENS} from '../rules/run.js';

const WASH = {
  market: [226, 186, 128], ridge: [236, 200, 88], grove: [138, 180, 146],
  marsh: [150, 184, 170], temple: [206, 196, 172], bank: [222, 204, 140],
  ruin: [198, 178, 158], paddy: [212, 170, 112], silver: [226, 220, 206],
}, DOTS = 130, FINE = 390, papers = {[DOTS]: new WeakMap(), [FINE]: new WeakMap()};
// The corner makes do with a coarse one, which is ready at once. The large one is drawn the first time you rest, with the roads and the banks as smooth as the ground they were taken from.
function paper(land, dots) {
  if (papers[dots].has(land)) return papers[dots].get(land);
  const c = document.createElement('canvas'), k = SIZE / dots, s = land.spill;
  // How much of something there is between the four nearest places it was noted down.
  const much = (x, y, v) => { const fx = Math.max(0, Math.min(N - 1.001, x / CELL)), fy = Math.max(0, Math.min(N - 1.001, y / CELL)), a = fx | 0, b = fy | 0, u = fx - a, w = fy - b, q = (b * N + a) * 4 + v; return (s[q] * (1 - u) + s[q + 4] * u) * (1 - w) + (s[q + N * 4] * (1 - u) + s[q + N * 4 + 4] * u) * w; };
  const over = (ink, on, of) => { const t = Math.max(0, Math.min(1, (of - 110) / 34 + 0.5)); return t ? ink.map((v, q) => v + (on[q] - v) * t) : ink; };
  c.width = c.height = dots;
  const g = c.getContext('2d'), im = g.createImageData(dots, dots);
  for (let j = 0; j < dots; j++) for (let i = 0; i < dots; i++) {
    const x = (i + 0.5) * k, y = (j + 0.5) * k, [sx, sy] = land.slope(x, y), shade = 1 - Math.max(-0.12, Math.min(0.22, (sx + sy) * 0.55)), rim = Math.min(x, y, SIZE - x, SIZE - y);
    const ink = over(over(over(WASH[land.zone(x, y)], [150, 112, 84], much(x, y, MUD)), [96, 140, 160], much(x, y, WATER)), [168, 118, 78], much(x, y, PATH));
    const mist = Math.max(0, Math.min(1, (EDGE + 20 - rim) / 90));
    for (let q = 0; q < 3; q++) im.data[(j * dots + i) * 4 + q] = (ink[q] * shade) * (1 - mist) + [92, 88, 92][q] * mist;
    im.data[(j * dots + i) * 4 + 3] = 255;
  }
  // Bamboo as short pulls of a brush, ramparts as heavier ones
  g.putImageData(im, 0, 0);
  g.lineCap = 'round';
  for (const w of land.walls) { const stone = w.kind === 'rampart'; g.strokeStyle = stone ? '#5d5048' : '#3f7258'; g.lineWidth = (stone ? 2.4 : 1.5) * dots / DOTS; g.beginPath(); g.moveTo(w.x / k, w.y / k); g.lineTo(w.x2 / k, w.y2 / k); g.stroke(); }
  papers[dots].set(land, c);
  return c;
}
// Whether stopping there would get you something this minute.
export function ready(run, p) {
  if (p.used || p.gone) return false;
  if (p.kind === 'jar') return p.first || run.coin >= boxPrice(run);
  if (p.kind === 'peddler') return run.coin >= askPrice(run);
  if (p.kind === 'tavern') return run.coin >= mealPrice(run);
  return p.kind === 'dolmen' ? run.t >= OPENS : p.kind === 'toad' ? run.cakes > 0 : ['sotdae', 'grave', 'shrine', 'captive', 'foxbead', 'rollbook'].includes(p.kind);
}
export function chart(canvas, run, art) {
  const css = canvas.clientWidth, d = Math.min(3, devicePixelRatio || 1), size = Math.round(css * d);
  if (!css) return;
  if (canvas.width !== size) canvas.width = canvas.height = size;
  const g = canvas.getContext('2d'), k = size / SIZE, big = css > 200, dot = (x, y, r, fill, line, w = 1) => { g.beginPath(); g.arc(x, y, r * d, 0, 6.3); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = w * d; g.stroke(); } };
  const stone = (x, y) => { g.fillStyle = '#7d1712'; g.fillRect(x - 3.4 * d, y - 1.4 * d, 6.8 * d, 1.8 * d); g.fillRect(x - 2.4 * d, y, 1.5 * d, 3 * d); g.fillRect(x + 0.9 * d, y, 1.5 * d, 3 * d); };
  // The red gate that leads on: two posts and two rails, in gold paper so it is found first.
  const gate = (x, y, s) => { const u = s * d; dot(x, y, 7 * s, '#ffe9a8', '#b98a1f', 1); g.fillStyle = '#c22f1b'; g.fillRect(x - 3.6 * u, y - 3.4 * u, 7.2 * u, 1.2 * u); g.fillRect(x - 3 * u, y - 1.2 * u, 6 * u, 1 * u); g.fillRect(x - 2.6 * u, y - 3.4 * u, 1.3 * u, 7 * u); g.fillRect(x + 1.3 * u, y - 3.4 * u, 1.3 * u, 7 * u); };
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(paper(run.land, big ? FINE : DOTS), 0, 0, size, size);
  for (const p of run.land.places) {
    if (p.secret && !p.lit) continue;
    const x = p.x * k, y = p.y * k, done = p.used || p.gone;
    if (big) {
      const f = art.sheets.table.f[p.used && {jar: 'jar-open', grave: 'grave-open', dolmen: 'dolmen-open'}[p.kind] || p.kind], q = 25 * d / Math.max(f[2], f[3]) * (p.kind === 'dolmen' ? 1.4 : 1);
      if (p.lit) dot(x, y, 13, done ? 'rgba(255, 236, 190, .35)' : 'rgba(255, 224, 140, .8)');
      if (!done && ready(run, p)) dot(x, y, 14, null, '#c8321f', 2);
      g.globalAlpha = done ? 0.45 : 1;
      const {id, top} = half(art.sheets.table, f[1]);
      if (art[id]) g.drawImage(art[id], f[0], f[1] - top, f[2], f[3], x - f[2] * q / 2, y - f[3] * q / 2, f[2] * q, f[3] * q);
      g.globalAlpha = 1;
    } else if (p.kind === 'dolmen') { if (!p.gone && !run.beaten) { if (run.t >= OPENS) dot(x, y, 6.4, '#ffe9a8', '#c8321f', 1.6); stone(x, y); } }
    else if (done) dot(x, y, 1.3, 'rgba(60, 40, 24, .45)');
    else if (!p.lit) dot(x, y, 1.9, '#fff8e4', '#3a2415', 1.1);
    // Gold is something you can pay for now, and red is kept for what will hurt you.
    else if (ready(run, p) && ['jar', 'peddler'].includes(p.kind)) dot(x, y, 3.2, '#ffc21f', '#3a2415', 1.2);
    else dot(x, y, 2.4, ready(run, p) ? '#fff1c8' : '#8a5a34', ready(run, p) ? '#3a2415' : '#fff1c8', 0.9);
  }
  if (run.way2) gate(run.way2.x * k, run.way2.y * k, big ? 2.4 : 1.25);
  for (const s of run.treats) if (s.kind === 'mask') dot(s.x * k, s.y * k, big ? 9 : 5, '#ffc21f', '#7d1712', 1.8);
  if (run.boss && !run.boss.dead) dot(run.boss.x * k, run.boss.y * k, big ? 8 : 4, '#c8321f', '#fff1c8', 1.5);
  for (const f of run.foes) if (f.grave || f.elite || f.chief) dot(f.x * k, f.y * k, big ? 6 : f.chief ? 3.4 : 2.6, f.chief ? '#c8321f' : '#7a2bd0', '#fff1c8', 1);
  const h = run.hero, r = (big ? 9 : 5.4) * d;
  g.save(); g.translate(h.x * k, h.y * k); g.rotate(h.face); g.beginPath(); g.moveTo(r, 0); g.lineTo(-r * 0.75, r * 0.72); g.lineTo(-r * 0.35, 0); g.lineTo(-r * 0.75, -r * 0.72); g.closePath(); g.fillStyle = '#1f4fa8'; g.strokeStyle = '#ffffff'; g.lineWidth = 1.4 * d; g.stroke(); g.fill(); g.restore();
}
