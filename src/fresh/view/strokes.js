// Fire, light, smoke and ink: one sheet of flipbooks, worked out as moving fluid by scripts/cook/flow.py.
// Each row is one effect, twelve pictures long. Colour comes already multiplied by coverage, so bright parts add light.
export const FRAMES = 12;
const ROWS = ['star', 'petal', 'zap', 'bolt', 'knot', 'swell', 'coin', 'cloud', 'swipe', 'enso', 'flame', 'curse', 'ember', 'wisp', 'ink', 'ring', 'petal2', 'petal3', 'spout', 'ring2', 'foxpop'], CELL = 192, W = CELL * FRAMES, H = CELL * ROWS.length;
const row = Object.fromEntries(ROWS.map((name, i) => [name, i]));
// The 'ring' row is not a flipbook: a quarter of each hero's ground, then the marks for danger.
export const MARK = {disc: 4, fill: 5, lane: 6, chevron: 7, end: 8, syrup: 9, rot: 10, rush: 11};
export const cell = (name, f) => { const x = Math.max(0, Math.min(FRAMES - 1, f | 0)), y = row[name]; return [(x * CELL + 1) / W, (y * CELL + 1) / H, ((x + 1) * CELL - 1) / W, ((y + 1) * CELL - 1) / H]; };
