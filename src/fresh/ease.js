// Keeps the picture smooth on a slow device by drawing it smaller, never by touching the rules.
// `draw(k)` sets how fine it is drawn, 1 being all of it. Told of every frame, it looks at them a few seconds at a time.
const LOOK = 150, SLOW = 0.024, LEAST = 0.5, STEP = 0.8;
export function ease(draw) {
  let k = 1, n = 0, late = 0, sum = 0, tried = null, top = Infinity, calm = 0;
  const to = v => { k = v; draw(k); };
  return {
    get k() { return k; },
    // A new night asks again: what was slow then may have been something else on the device.
    fresh() { n = late = sum = calm = 0; tried = null; top = Infinity; },
    frame(dt) {
      sum += dt; if (dt > SLOW) late++;
      if (++n < LOOK) return;
      const mean = sum / n, share = late / n;
      n = late = sum = 0;
      // A screen shows whole beats only, so one step smaller may not show yet and gets a second. Still no quicker: it was never the size.
      if (tried && mean > tried.mean * 0.92) {
        if (tried.goes++ < 2 && k * STEP >= LEAST) return to(k * STEP);
        const {k: was} = tried;
        tried = null; top = LEAST;
        return to(was);
      }
      if (share > 0.47 && k * STEP >= LEAST && top !== LEAST) { tried = {mean, k, goes: 1}; calm = 0; top = k; return to(k * STEP); }
      tried = null;
      if (share > 0.04) calm = 0;
      else if (++calm > 5 && k < 1 && k / STEP < top) { calm = 0; to(Math.min(1, k / STEP)); }
    },
  };
}
