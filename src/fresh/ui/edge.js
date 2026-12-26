// Where an arrow stands for something out of sight: on the rim of what is free, clear of the words in the corner, the jump button and the arrows already there.
const APART = 48, RIM = 40;
export function edge(dx, dy, w, h, {top, touch, card, words, taken = []}) {
  const wide = w > 700, cx = w / 2, cy = h / 2, roof = Math.min(top, cy - 60), side = Math.abs(dx) * h > Math.abs(dy) * w;
  const k = Math.min((cx - RIM) / Math.abs(dx || 1), (dy < 0 ? cy - roof : cy - RIM) / Math.abs(dy || 1)), x0 = cx + dx * k, y0 = cy + dy * k;
  const hold = (x, y) => {
    if (wide ? x < 300 : x < 190) y = Math.max(y, Math.min(wide ? 196 : 250, h - 130));
    if (wide && x > w - 200) y = Math.max(y, Math.min(200, h - 130));
    if (touch && x > w - 160) y = Math.min(y, h - 190);
    if (card && x < 124) y = Math.min(y, h - 176); // the cards waiting in the corner
    // Beside the words on the screen, never behind them: on the side it took before while it could as well be the other, or clear over them where the screen is too narrow.
    if (words && Math.abs(y - words.y) < words.h + 28 && Math.abs(x - cx) < words.w + 28) {
      if (words.w + 28 > cx - RIM) y = words.y + (words.y > cy ? -1 : 1) * (words.h + 28);
      else { if (!words.side || Math.abs(x - cx) > 60) words.side = x < cx ? -1 : 1; x = cx + words.side * (words.w + 28); }
    }
    return {x, y};
  };
  const free = p => p.x >= RIM - 1 && p.x <= w - RIM + 1 && p.y >= roof - 1 && p.y <= h - RIM + 1 && Math.hypot(p.x - cx, p.y - cy) > 56 && !taken.some(t => Math.abs(p.x - t.x) < APART - 1 && Math.abs(p.y - t.y) < APART - 1);
  // Taken: the next place along the same rim, and round the corner when that rim is full.
  const along = n => hold(x0, y0 + n * APART), across = n => hold(x0 + n * APART, y0);
  for (const slide of side ? [along, across] : [across, along]) for (const n of [0, 1, -1, 2, -2, 3, -3]) { const p = slide(n); if (free(p)) return p; }
  return hold(x0, y0);
}
