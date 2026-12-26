// A seeded random source, so the same table can be laid again.
export function dice(seed) {
  let a = seed >>> 0 || 1;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (lo, hi) => lo + (hi - lo) * next();
  next.pick = list => list[Math.floor(next() * list.length)];
  next.weighted = (list, weight) => {
    let sum = 0;
    for (const v of list) sum += weight(v);
    let at = next() * sum;
    for (const v of list) if ((at -= weight(v)) <= 0) return v;
    return list[list.length - 1];
  };
  return next;
}
