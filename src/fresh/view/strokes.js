// Fire, light, smoke and ink: one sheet of flipbooks, worked out as moving fluid by scripts/cook/flow.py.
// Each row is one effect, twelve pictures long. Colour comes already multiplied by coverage, so bright parts add light.
export const FRAMES = 12;
const FIRST = ['star', 'cloud', 'swipe', 'enso', 'flame', 'curse', 'ember', 'wisp', 'ink', 'ring', 'ring2'];
// What only a treasure sets off is not needed to begin with. Each of these is a file of its own, laid under the others later.
export const LATE = ['petal', 'petal2', 'petal3', 'swell', 'zap', 'foxpop', 'bolt', 'knot', 'coin', 'spout'];
const CELL = 192, row = Object.fromEntries([...FIRST, ...LATE].map((name, i) => [name, i]));
const W = CELL * FRAMES, H = CELL * (FIRST.length + LATE.length);
export const SPARKS = {w: W, h: H, top: name => row[name] * CELL};
// The 'ring' row is not a flipbook: a quarter of each hero's ground, then the marks for danger.
export const MARK = {disc: 4, fill: 5, lane: 6, chevron: 7, end: 8, syrup: 9, rot: 10, rush: 11};
export const cell = (name, f) => { const x = Math.max(0, Math.min(FRAMES - 1, f | 0)), y = row[name]; return [(x * CELL + 1) / W, (y * CELL + 1) / H, ((x + 1) * CELL - 1) / W, ((y + 1) * CELL - 1) / H]; };
