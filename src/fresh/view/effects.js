// What happened, turned into fire, light, smoke, numbers and a shaken camera. The rules say what (`run.events`); how it looks and how long it stays is all here.
import {hex} from './gl.js';
import {FLAT} from './lens.js';
import {RELICS, WAYS} from '../rules/goods.js';

export const FIVE = ['#ff5a48', '#ffc93a', '#fffaf0', '#5aa8ff', '#9a86ff'];
export const STONE = [0.56, 0.72, 0.70];
const R = (a, b) => a + (b - a) * Math.random();

// Adds to the lists the stage draws from: `bits` fly, `blows` are flipbooks, `marks` lie on the ground, `nums` are numbers. `now` is the stage as it stands; a blow to the hero is left on it as `hurt`, `stretch` and `slam`.
export function reactions({bits, blows, marks, nums, cam, now}) {
  let run, clock, thick, din, still, dim, flank = 1;
  const spray = (n, make) => { for (let i = 0; i < n && bits.length < 1300; i++) bits.push({x: 0, y: 0, z: 8, vx: 0, vy: 0, vz: 0, g: 620, life: 0.5, r: 6, r2: 0, c: '#ffffff', a: 1, dab: 'soft', light: 0, turn: 0, spin: 0, drag: 2.4, ...make(i), age: 0}); };
  // A cut-out effect: eight pictures over its life. `lie` lays it on the grass under everybody's feet.
  let burst = 0;  // three shapes of fire, taken in turn
  const ROOM = {foxpop: 9, petal: 5, petal2: 5, petal3: 5, star: 22, cloud: 44, knot: 8, swell: 8, coin: 8, briar: 14, zap: 12, bolt: 7, swipe: 4, enso: 12, dart: 10, pillar: 6, leap: 10, wisp: 26, spout: 16};
  const blow = (name, x, y, r, life, o = {}) => { let n = 0; for (const b of blows) if (b.name === name) n++; if (n < ROOM[name]) blows.push({name, x, y, r, life, z: o.z ?? run.land.height(x, y), c: hex(o.c ?? '#ffffff'), turn: o.turn ?? 0, lie: o.lie, from: o.from, age: -(o.wait ?? 0)}); };
  const lamp_ = (x, y, z, r, c, life = 0.22) => dim || spray(1, () => ({x, y, z, life, g: 0, r, r2: r, c, a: 0, light: 1, lamp: 1}));
  const SOUL = {crowd: '#f6f1e4', brute: '#ff9a6a', drowned: '#a6e4da', wisp: '#d2adff', gloom: '#6a7088', bulga: '#ffbe7a', yagwang: '#ffe28a', mite: '#ff9a78', thief: '#e8a46a', drake: '#ffb36e'};
  // How a fallen ghost takes the next one with it. Each of the six ways has its own shape.
  const CHAIN = {
    rocket: e => { const wait = e.from ? 0.24 : 0; if (wait) blow('dart', e.x, e.y, 27, wait, {from: e.from}); blow(['petal', 'petal2', 'petal3'][burst++ % 3], e.x, e.y, e.r * R(1.02, 1.28), 0.42, {turn: R(-0.7, 0.7), wait}); if (!wait) lamp_(e.x, e.y, 10, e.r * 1.2, '#ff9a3a', 0.3); },
    bolt: e => { if (e.from) blow('bolt', e.x, e.y, 15, 0.22, {from: e.from}); blow('zap', e.x, e.y, e.r, 0.34, {lie: 1, wait: 0.03}); blow('star', e.x, e.y, e.r * 0.55, 0.2, {z: run.land.height(e.x, e.y) + 16, wait: 0.03}); lamp_(e.x, e.y, 20, e.r * 1.5, '#a9c4ff'); },
    rope: e => blow('knot', e.x, e.y, e.r * 1.1, 0.62, {lie: 1}),
    tteok: e => blow('swell', e.x, e.y, e.r * 1.08, 0.46, {lie: 1}),
    coins: e => { blow('coin', e.x, e.y, e.r * 0.9, 0.42, {z: run.land.height(e.x, e.y) + 12}); lamp_(e.x, e.y, 10, e.r, '#ffd45a'); },
    thorn: e => blow('briar', e.x, e.y, e.r, 0.5),
    // And each of the six heroes their own: a pillar of gold, stone that breaks, cakes off the moon, a ribbon drawn tight, fox fire, names called.
    dokkaebi: e => { blow('pillar', e.x, e.y, 34, 0.3, {from: {x: e.x + 26, y: e.y - 330}, c: '#ffd35a', wait: 0.06}); blow('star', e.x, e.y, e.r * 0.72, 0.24, {z: run.land.height(e.x, e.y) + 8, c: '#ffd46a', wait: e.wait, turn: R(0, 6)}); blow('enso', e.x, e.y, e.r * 1.05, 0.36, {lie: 1, c: '#ffc53d', wait: e.wait}); lamp_(e.x, e.y, 20, e.r * 1.7, '#ffcf5a', 0.34); },
    haetae: e => { blow('enso', e.x, e.y, e.r, 0.3, {lie: 1, c: '#7ff0d6'}); blow('star', e.x, e.y, e.r * 0.5, 0.2, {z: run.land.height(e.x, e.y) + 14, c: '#c8fff0'}); lamp_(e.x, e.y, 12, e.r * 1.2, '#6ff0d0', 0.24); },
    rabbit: e => { const z = run.land.height(e.x, e.y); spray(1, () => ({x: e.x + 40, y: e.y, z: z + 340, vx: -40 / e.wait, vz: -340 / e.wait, g: 0, drag: 0, life: e.wait, r: 34, sprite: 'b/cake', keep: 1, spin: 5})); blow('cloud', e.x, e.y, e.r * 0.9, 0.42, {z: z + 6, c: '#ffe9dc', wait: e.wait}); blow('star', e.x, e.y, e.r * 0.62, 0.22, {z: z + 10, c: '#ffd9e6', wait: e.wait, turn: R(0, 6)}); blow('swell', e.x, e.y, e.r, 0.4, {lie: 1, c: '#ffe3ee', wait: e.wait}); },
    sangmo: e => { if (marks.filter(m => m.loop).length < 7) marks.push({slim: 1, loop: Array.from({length: 30}, (_, i) => { const a = i / 30 * 6.283, r = e.r * (1.12 + 0.08 * Math.sin(a * 3 + clock)); return {x: e.x + Math.cos(a) * r, y: e.y + Math.sin(a) * r}; }), x: e.x, y: e.y, life: 0.4, age: 0}); blow('star', e.x, e.y, e.r * 0.5, 0.2, {z: run.land.height(e.x, e.y) + 14, c: '#ffe0d0', wait: 0.22}); },
    fox: e => { if (e.from) blow('leap', e.x, e.y, 13, 0.24, {from: e.from, c: '#7fdcff'}); blow('foxpop', e.x, e.y, e.r * 1.1, 0.42, {turn: R(-0.7, 0.7), wait: 0.06}); lamp_(e.x, e.y, 14, e.r * 1.4, '#7fd6ff', 0.26); },
    reaper: e => { const h = run.hero; (e.all || [e]).slice(0, 9).forEach((p, i) => { const z = run.land.height(p.x, p.y); if (i < 3) marks.push({x: h.x, y: h.y, to: p, life: 0.2, age: 0, ink: true}); blow('zap', p.x, p.y, 38, 0.32, {lie: 1, c: '#e6ebff', wait: i * 0.012}); spray(1, () => ({x: p.x, y: p.y, z: z + 46, vx: R(-40, 40), vy: 0, vz: R(130, 260), g: 240, life: R(0.5, 0.8), r: 19, sprite: 'b/tag', turn: R(-1, 1), spin: R(-6, 6)})); }); },
  };
  function react(events) {
    ({run, clock, thick, din, still, dim} = now);
    let stars = 0;
    for (const e of events) switch (e.t) {
      // With a lord up, what you do makes room for what he does.
      case 'chain': CHAIN[e.kind](run.boss && !run.boss.dead ? {...e, r: e.r * 0.72} : e); break;
      case 'swing': blow('swipe', e.x, e.y, Math.min(112, 62 * e.size), 0.22, {z: run.land.height(e.x, e.y) + 18, c: e.c, turn: Math.atan2(Math.sin(e.a) * FLAT, Math.cos(e.a)) - 0.1}); break;
      case 'hit':
        if (!e.dot && stars < 5 && (e.crit || thick < 0.5 || Math.random() < 0.25)) { stars++; blow('star', e.x + R(-6, 6), e.y, e.crit ? 28 : 13, e.crit ? 0.24 : 0.15, {z: run.land.height(e.x, e.y) + R(12, 26), turn: R(0, 6), c: e.crit ? '#fff0b0' : '#ffffff'}); }
        // A lord is many bodies and many blows at once: his is one running total, counted up in one place.
        if (e.lord) {
          const m = nums.find(m => m.lord && clock - m.born < 0.5);
          if (m) { m.n += Math.round(e.n); m.crit ||= e.crit; m.age = Math.min(m.age, 0.12); }
          else if (!e.dot) nums.push({x: e.x, y: e.y, z: 62 + run.land.height(e.x, e.y), n: Math.max(1, Math.round(e.n)), age: 0, crit: true, lord: true, born: clock, c: '#ffd23f'});
          break;
        }
        if (e.big) { const m = nums.find(m => m.age < 0.22 && Math.abs(m.at - e.x) < 34 + thick * 40 && Math.abs(m.y - e.y) < 30 + thick * 34); if (m) { m.n += Math.round(e.n); m.crit ||= e.crit; if (e.crit) m.c = '#ffd23f'; break; } }
        if (!e.dot && e.big && nums.length < (run.signs.some(s => s.shape === 'noose') ? 3 : 12)) nums.push({at: e.x, x: e.x + (flank = -flank) * 30, y: e.y, z: 34 + run.land.height(e.x, e.y), n: Math.max(1, Math.round(e.n)), age: 0, crit: e.crit, c: e.crit ? '#ffd23f' : '#ffffff'});
        break;
      case 'glance': blow('star', e.x + R(-10, 10), e.y, 16, 0.18, {z: run.land.height(e.x, e.y) + R(14, 30), turn: R(0, 6), c: '#b8c4cc'}); spray(still ? 0 : 3, () => ({x: e.x, y: e.y, z: run.land.height(e.x, e.y) + 22, vx: R(-150, 150), vy: R(-60, 60), vz: R(60, 190), life: R(0.16, 0.30), r: R(3, 6), c: '#dfe8ee', dab: 'spark'})); break;
      case 'fall': {
        const z = run.land.height(e.x, e.y) + e.r * 0.8, big = e.r > 24;
        // Broken stone is grey and jade, and the more of them break at once the fewer pieces each: a heap of white hid half the field.
        if (e.stone) spray((big ? 16 : 7) * (1 - 0.6 * din), () => ({x: e.x, y: e.y, z, vx: R(-190, 190), vy: R(-190, 190), vz: R(80, 280), life: R(0.35, 0.6), r: R(4, 9), sprite: 'b/shard', dye: STONE, spin: R(-9, 9), turn: R(0, 6)}));
        else blow('cloud', e.x, e.y, e.r * 2.5, big ? 0.8 : 0.6, {z, c: SOUL[e.kind] ?? SOUL.crowd});
        if (big) { blow('star', e.x, e.y, e.r * 2, 0.26, {z}); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.6; blow('cloud', e.x + Math.cos(a) * e.r, e.y + Math.sin(a) * e.r, e.r * 0.8, 0.5, {z, c: SOUL[e.kind], wait: 0.05 + i * 0.03}); } }
        if (big) cam.shake = Math.min(1, cam.shake + 0.16);
        break;
      }
      case 'blast': boom(e); break;
      // The file of lights goes by: one cold flame after another, from end to end of the road it was given.
      case 'march': for (let i = 0; i < 13; i++) { const d = e.l * (i + 0.5) / 13, x = e.x + Math.cos(e.a) * d, y = e.y + Math.sin(e.a) * d; blow('wisp', x, y, R(44, 56), 0.5, {z: run.land.height(x, y) + 26, wait: i * 0.018, turn: Math.cos(e.a) * 0.5}); if (i % 3 === 1) lamp_(x, y, 20, 120, '#7aa8ff', 0.4); } cam.shake = Math.min(1, cam.shake + 0.25); break;
      case 'splash': blow('swell', e.x, e.y, e.r * 1.5, 0.5, {lie: 1}); if (e.r > 90) { blow('swell', e.x, e.y, e.r * 0.8, 0.6, {lie: 1, wait: 0.08}); for (let i = 0; i < 7; i++) { const a = i * 0.9, q = i ? e.r * 0.62 : 0, x = e.x + Math.cos(a) * q, y = e.y + Math.sin(a) * q; blow('spout', x, y, i ? 46 : 84, 0.55, {z: run.land.height(x, y) + (i ? 30 : 60), wait: i * 0.02, turn: (i ? Math.cos(a) * 0.35 : 0) - Math.PI / 2}); } lamp_(e.x, e.y, 30, 200, '#8fe0ff', 0.4); cam.shake = Math.min(1, cam.shake + 0.35); } spray(12, () => ({x: e.x, y: e.y, z: run.land.height(e.x, e.y) + 6, vx: R(-150, 150), vy: R(-150, 150), vz: R(120, 300), life: R(0.3, 0.55), r: R(3, 6), c: '#d6f3ff', dab: 'soft', light: 0.5})); break;
      case 'splat': spray(9, () => ({x: e.x, y: e.y, z: run.land.height(e.x, e.y) + 5, vx: R(-150, 150), vy: R(-150, 150), vz: R(60, 200), life: R(0.3, 0.5), r: R(5, 9), sprite: 'b/drip', turn: R(0, 6), spin: R(-7, 7)})); break;
      case 'jump': case 'land': { const down = e.t === 'land'; for (const q of down ? [-1, 1, 0.2] : [0]) blow('cloud', e.x + q * 20, e.y + 4, down ? 15 : 12, 0.34, {c: '#e6d6ae'}); if (down) { now.stretch = -Math.min(1, e.hard); if (e.hard > 0.7) now.slam = 0.13; } else now.stretch = 0.8; break; }
      case 'hop': now.stretch = 1; blow('enso', e.x, e.y, 58 + e.chain * 12, 0.34, {lie: 1, c: ['#ffffff', '#fff0b8', '#ffe07a', '#ffc53d', '#ff9a3d', '#ff6a4a'][e.chain]}); spray(4 + e.chain * 2, () => ({x: e.x, y: e.y, z: run.land.height(e.x, e.y) + 4, vx: R(-190, 190), vy: R(-190, 190), vz: R(60, 160), life: R(0.25, 0.45), r: R(3, 6), c: '#ffe07a', dab: 'spark'})); break;
      case 'full': now.stretch = 0.6; break;
      case 'orb': spray(2, () => ({x: run.hero.x + R(-10, 10), y: run.hero.y, z: run.hero.z + R(14, 44), vz: R(20, 80), g: 0, life: 0.3, r: R(4, 8), c: FIVE[3], dab: 'spark', light: 1, spin: 4})); break;
      case 'sap': now.hurt = Math.max(now.hurt, 0.42); break;
      case 'wound': now.hurt = 1; cam.shake = Math.min(1, cam.shake + 0.5); break;
      case 'block': blow('enso', e.x, e.y, 80, 0.3, {lie: 1, c: '#ffe0b0'}); blow('star', e.x, e.y, 46, 0.22, {z: run.hero.z + 24}); break;
      case 'heal': spray(12, () => ({x: e.x + R(-16, 16), y: e.y, z: run.hero.z + R(0, 30), vz: R(40, 110), g: 0, life: R(0.4, 0.8), r: R(4, 9), c: '#ff8f9e', dab: 'spark', light: 0.7})); break;
      case 'freeze': spray(14, () => ({x: e.x + R(-16, 16), y: e.y, z: run.hero.z + R(0, 40), vx: R(-60, 60), vy: R(-60, 60), vz: R(20, 120), g: 100, life: R(0.4, 0.7), r: R(4, 9), c: '#9ff0e0', dab: 'spark', light: 0.8})); break;
      case 'shatter': cam.shake = Math.min(1, cam.shake + 0.45); now.slam = 0.12; blow('enso', e.x, e.y, e.r, 0.4, {lie: 1, c: '#8ff5dc'}); blow('enso', e.x, e.y, e.r * 0.62, 0.32, {lie: 1, c: '#e8fff8', wait: 0.03}); lamp_(e.x, e.y, 14, e.r * 1.5, '#6ff0d0', 0.3);
        e.all.forEach((p, i) => { const z = run.land.height(p.x, p.y), a = Math.atan2(p.y - e.y, p.x - e.x); if (i % 2) blow('cloud', p.x, p.y, 24, 0.42, {z: z + 8, c: '#b9d6cf'}); spray(4, () => { const w = a + R(-0.8, 0.8), v = R(120, 380); return {x: p.x, y: p.y, z: z + R(6, 26), vx: Math.cos(w) * v, vy: Math.sin(w) * v, vz: R(120, 380), life: R(0.4, 0.8), r: R(6, 13), sprite: 'b/shard', dye: STONE, turn: R(0, 6), spin: R(-9, 9), drag: 1.8}; }); }); break;
      case 'lasso': marks.push({loop: e.loop, x: e.x, y: e.y, life: 0.42, age: 0}); cam.shake = Math.min(1, cam.shake + Math.min(0.5, e.n * 0.03)); break;
      case 'slam': cam.shake = 1; blow('enso', e.x, e.y, 170, 0.45, {lie: 1, c: '#ffd9a0'}); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; blow('cloud', e.x + Math.cos(a) * 96, e.y + Math.sin(a) * 96, 34, 0.5, {c: '#e6d6ae', wait: R(0, 0.06)}); } break;
      // A lord cracks: fire bursts out of it, sparks fly, and smoke is left hanging.
      case 'tier': {
        const z = run.land.height(e.x, e.y); cam.shake = 1; lamp_(e.x, e.y, z + 40, 420, '#ff9a4a', 0.6); blow('star', e.x, e.y, 120, 0.34, {z: z + 34, c: '#ffd9a0'}); marks.push({x: e.x, y: e.y, r: 30, r2: 300, life: 0.5, age: 0, c: '#ffcf8a', dab: 'ring'});
        for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3, d = i ? R(34, 78) : 0; blow(['petal', 'petal2', 'petal3'][i % 3], e.x + Math.cos(a) * d, e.y + Math.sin(a) * d * 0.8, R(54, 82), 0.55, {z: z + 26, wait: i * 0.03, turn: R(-0.4, 0.4)}); }
        spray(46, () => { const a = R(0, 6.3), v = R(140, 520); return {x: e.x, y: e.y, z: z + R(20, 60), vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: R(120, 520), life: R(0.5, 1), r: R(5, 11), c: Math.random() < 0.6 ? '#ffb04a' : '#fff0c0', dab: 'spark', light: 1, spin: R(-6, 6)}; });
        spray(14, () => ({x: e.x + R(-50, 50), y: e.y + R(-30, 30), z: z + R(10, 40), vx: R(-40, 40), vz: R(50, 130), g: -20, life: R(0.8, 1.4), r: R(14, 24), r2: 52, c: '#4a3a3a', a: 0.5, dab: 'smoke'}));
        break;
      }
      case 'lord': {
        const z = run.land.height(e.x, e.y); cam.shake = 1;
        for (let i = 0; i < 14; i++) { const a = i * 2.4, d = 18 + i * 13; blow(['petal', 'petal2', 'petal3'][i % 3], e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, R(80, 130), 0.62, {wait: i * 0.05, turn: R(-0.7, 0.7)}); }
        [0, 1, 2, 3].forEach(i => marks.push({x: e.x, y: e.y, r: 30, r2: 320 + i * 170, life: 0.8 + i * 0.2, age: 0, c: i % 2 ? '#fff6dc' : '#ffc24a', dab: 'ring'})); lamp_(e.x, e.y, 60, 620, '#ffcf86', 1.4);
        spray(110, i => { const a = R(0, 6.3), v = R(120, 700); return {x: e.x, y: e.y, z: z + 40, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: R(200, 760), life: R(0.9, 1.8), r: R(6, 14), sprite: i % 3 ? null : 'b/coin', c: i % 2 ? '#ffd45a' : '#fff1c4', dab: i % 2 ? 'spark' : 'streak', light: 0.8, turn: a, spin: R(-8, 8), drag: 1.2}; }); break;
      }
      case 'pass': spray(50, i => ({x: e.x + R(-60, 60), y: e.y + R(-10, 10), z: run.land.height(e.x, e.y), vz: R(120, 460), g: -30, life: R(0.8, 1.6), r: R(5, 11), c: i % 3 ? '#ffe7a6' : '#ffffff', dab: 'spark', light: 0.9, spin: 4})); lamp_(e.x, e.y, 60, 420, '#ffe0a0', 1.2); marks.push({x: e.x, y: e.y, r: 20, r2: 260, life: 0.9, age: 0, c: '#ffe7a6', dab: 'ring'}); break;
      case 'win': cam.shake = 1; lamp_(run.hero.x, run.hero.y, 60, 900, '#ffe8b8', 2); break;
      case 'mask': case 'gold': spray(40, i => { const a = i / 40 * 6.283; return {x: run.hero.x + Math.cos(a) * 34, y: run.hero.y + Math.sin(a) * 34, z: run.hero.z + 30, vx: Math.cos(a) * R(40, 200), vy: Math.sin(a) * R(40, 200), vz: R(60, 260), g: 120, life: R(0.6, 1.1), r: R(5, 10), c: e.t === 'gold' ? '#ffd23f' : FIVE[i % 5], dab: 'spark', light: 0.9, spin: 5}; }); marks.push({x: run.hero.x, y: run.hero.y, r: 20, r2: 240, life: 0.6, age: 0, c: '#fff0c4', dab: 'ring'}); break;
      case 'flit': case 'volley': [0, 1].forEach(i => marks.push({x: e.x, y: e.y, r: 24, r2: (e.t === 'flit' ? 90 : 190) + i * 40, life: 0.32 + i * 0.1, age: 0, c: i ? '#ffffff' : '#ffd9e6', dab: 'thin'})); break;
      case 'charm': blow('swell', e.x, e.y, 34, 0.4, {lie: 1, c: '#9fe0ff'}); spray(4, () => ({x: e.x + R(-8, 8), y: e.y, z: run.land.height(e.x, e.y) + R(14, 34), vz: R(40, 120), g: -20, life: R(0.3, 0.6), r: R(5, 9), c: '#9fe8ff', dab: 'spark', light: 1})); break;
      case 'sway': blow('enso', e.x, e.y, 130, 0.4, {lie: 1, c: '#a6e8ff'}); break;
      case 'tag': blow('star', e.to.x, e.to.y, 16, 0.16, {z: run.land.height(e.to.x, e.to.y) + 30, c: '#ffffff'}); marks.push({x: e.x, y: e.y, to: e.to, life: 0.16, age: 0, ink: true}); break;
      case 'readout': cam.shake = Math.min(1, cam.shake + 0.45); marks.push({x: e.x, y: e.y, r: 20, r2: 330, life: 0.5, age: 0, c: '#dfe6ff', dab: 'ring'}); lamp_(e.x, e.y, 40, 380, '#cfd8ff', 0.4);
        e.all.slice(0, 26).forEach((p, i) => { const z = run.land.height(p.x, p.y); if (i < 12) blow('zap', p.x, p.y, 46, 0.34, {lie: 1, c: '#e6ebff'}); spray(1, () => ({x: p.x, y: p.y, z: z + 50, vx: R(-60, 60), vy: R(-40, 40), vz: R(160, 340), g: 260, life: R(0.6, 1), r: 15, sprite: 'b/tag', turn: R(-1, 1), spin: R(-7, 7)})); }); break;
      case 'eat': spray(3, () => ({x: e.x, y: e.y, z: run.land.height(e.x, e.y) + 10, vx: R(-80, 80), vy: R(-80, 80), vz: R(80, 200), life: 0.35, r: 6, sprite: 'b/coin', spin: 9})); break;
      case 'steal': spray(Math.min(18, 5 + e.n), () => { const a = R(0, 6.3); return {x: e.x, y: e.y, z: run.hero.z + 20, vx: Math.cos(a) * R(60, 260), vy: Math.sin(a) * R(60, 260), vz: R(140, 360), life: R(0.4, 0.8), r: 9, sprite: 'b/coin', turn: R(0, 6), spin: R(-9, 9)}; }); break;
      case 'vanish': for (let i = 0; i < 4; i++) blow('cloud', e.x + R(-20, 20), e.y + R(-14, 14), 38, 0.6, {c: '#ffe28a', wait: i * 0.04}); break;
      case 'asked': cam.shake = Math.min(1, cam.shake + 0.5); [0, 1, 2].forEach(i => marks.push({x: e.x, y: e.y, r: 20, r2: 200 + i * 80, life: 0.7 + i * 0.12, age: 0, c: e.id === 'fox' ? '#8fdcff' : '#cfd6ea', dab: 'ring'})); break;
      case 'met': case 'friend': case 'cheer': spray(46, i => { const a = R(0, 6.3); return {x: e.x, y: e.y, z: run.land.height(e.x, e.y) + 20, vx: Math.cos(a) * R(40, 260), vy: Math.sin(a) * R(40, 260), vz: R(120, 420), g: 300, life: R(0.7, 1.3), r: R(5, 10), c: i % 3 ? '#ffe7a6' : '#9fe8ff', dab: 'spark', light: 0.9, spin: 5}; }); break;
      case 'toadfire': for (let i = 0; i < 3; i++) blow(['petal', 'petal2', 'petal3'][i], e.x + R(-30, 30), e.y + R(-20, 20), 60, 0.5, {wait: i * 0.06}); break;
      case 'dash': case 'sky': cam.shake = Math.min(1, cam.shake + 0.5); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; blow('cloud', e.x + Math.cos(a) * 56, e.y + Math.sin(a) * 46, 36, 0.6, {c: '#e0caa0', wait: R(0, 0.08)}); } break;
      case 'crash': case 'squeeze': cam.shake = 1; { const z = run.land.height(e.x, e.y); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, d = e.t === 'crash' ? e.r * 0.9 : 40; blow('cloud', e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, 40, 0.7, {c: '#d8b890', wait: R(0, 0.08)}); }
        marks.push({x: e.x, y: e.y, r: 40, r2: e.r * 2, life: 0.5, age: 0, c: '#ffcf8a', dab: 'ring'}, split(e.x, e.y, 9, e.r * 1.4, 1.2));
        spray(40, () => { const a = R(0, 6.3); return {x: e.x, y: e.y, z: z + 8, vx: Math.cos(a) * R(80, 460), vy: Math.sin(a) * R(80, 460), vz: R(160, 620), life: R(0.6, 1.2), r: R(9, 20), sprite: 'b/shard', turn: R(0, 6), spin: R(-9, 9), drag: 1.8}; }); } break;
      case 'headless': cam.shake = Math.min(1, cam.shake + 0.35); blow('star', e.x, e.y, 80, 0.3, {z: run.land.height(e.x, e.y) + 20}); blow('petal2', e.x, e.y, 56, 0.5); spray(12, () => ({x: e.x, y: e.y, z: run.land.height(e.x, e.y) + 20, vx: R(-240, 240), vy: R(-240, 240), vz: R(120, 420), life: R(0.5, 0.9), r: R(6, 12), c: '#ffcf6a', dab: 'spark', light: 0.8, spin: 7})); break;
      case 'regrow': spray(10, () => ({x: e.x + R(-16, 16), y: e.y, z: run.land.height(e.x, e.y) + 10, vz: R(60, 200), g: 0, life: R(0.4, 0.7), r: R(5, 9), c: '#ff9a6a', dab: 'spark', light: 0.6})); break;
      case 'bound': cam.shake = 1; [0, 1, 2].forEach(i => marks.push({x: e.x, y: e.y, r: 40, r2: 240 + i * 90, life: 0.6 + i * 0.12, age: 0, c: i % 2 ? '#ffffff' : '#ffd23f', dab: 'ring'})); lamp_(e.x, e.y, 60, 420, '#ffd98a', 0.7); break;
      case 'bite': case 'boulder': cam.shake = Math.min(1, cam.shake + 0.3); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; blow('cloud', e.x + Math.cos(a) * e.r * 0.7, e.y + Math.sin(a) * e.r * 0.7, 22, 0.45, {c: '#dcc49a', wait: R(0, 0.05)}); } spray(e.t === 'bite' ? 6 : 12, () => { const a = R(0, 6.3); return {x: e.x, y: e.y, z: run.land.height(e.x, e.y) + 8, vx: Math.cos(a) * R(60, 260), vy: Math.sin(a) * R(60, 260), vz: R(80, 300), life: R(0.35, 0.7), r: R(7, 13), sprite: 'b/shard', turn: R(0, 6), spin: R(-9, 9)}; }); break;
      case 'filings': spray(34, () => { const a = e.a + R(-0.75, 0.75), v = R(180, 620); return {x: e.x, y: e.y, z: run.land.height(e.x, e.y) + 24, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: R(20, 150), life: R(0.3, 0.55), r: R(4, 9), c: Math.random() < 0.5 ? '#c9d2dc' : '#ffb25a', dab: 'streak', light: 0.5, turn: Math.atan2(Math.sin(a) * FLAT, Math.cos(a)), drag: 2.2}; }); break;
      case 'blow': spray(26, i => ({x: e.x - Math.sin(e.a) * R(-44, 44), y: e.y + Math.cos(e.a) * R(-44, 44), z: run.land.height(e.x, e.y) + R(8, 40), vx: Math.cos(e.a) * R(420, 900), vy: Math.sin(e.a) * R(420, 900), vz: R(0, 40), g: 0, life: R(0.35, 0.6), r: R(9, 18), flat: 0.16, c: '#dff2ff', dab: 'streak', light: 0.4, turn: Math.atan2(Math.sin(e.a) * FLAT, Math.cos(e.a)), drag: 1.4})); break;
      case 'gust': now.stretch = 0.7; break;
      case 'boss': cam.shake = 1; spray(50, () => ({x: e.x + R(-90, 90), y: e.y + R(-60, 60), z: run.land.height(e.x, e.y) + R(0, 80), vx: R(-160, 160), vy: R(-160, 160), vz: R(20, 160), g: -30, life: R(0.7, 1.4), r: R(26, 50), r2: 80, c: '#ff8a3a', a: 0.4, dab: 'smoke', drag: 1.6})); break;
      case 'joy': spray(70, i => { const a = R(0, 6.3), v = R(90, 420); return {x: e.x ?? run.hero.x, y: e.y ?? run.hero.y, z: run.hero.z + 14, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: R(120, 520), g: 420, life: R(0.7, 1.3), r: R(4, 9), c: FIVE[i % 5], dab: i % 3 ? 'streak' : 'spark', light: 0.5, turn: a, spin: R(-6, 6), drag: 1.6}; }); FIVE.forEach((c, i) => marks.push({x: run.hero.x, y: run.hero.y, r: 20, r2: 170 + i * 46, life: 0.5 + i * 0.08, age: 0, c, dab: 'thin'})); break;
      case 'ground': [0, 1].forEach(i => marks.push({x: e.x, y: e.y, r: 30, r2: 140 + i * 18, life: 0.4 + i * 0.08, age: 0, c: i ? '#fff0c4' : WAYS.stand.colour, dab: 'thin'})); break;
      case 'grind': spray(5, () => { const a = R(0, 6.3); return {x: e.x + Math.cos(a) * e.r * 0.8, y: e.y + Math.sin(a) * e.r * 0.8, z: run.hero.z + 5, vx: -Math.sin(a) * 160, vy: Math.cos(a) * 160, vz: R(60, 170), life: R(0.3, 0.5), r: R(5, 9), sprite: 'b/shard', turn: a, spin: R(-8, 8)}; }); break;
      case 'veil': for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; blow('cloud', e.x + Math.cos(a) * 26, e.y + Math.sin(a) * 20, 26, 0.5, {c: '#b9c4d6', wait: i * 0.02}); } break;
      case 'fold': marks.push({fold: e.from, x: e.x, y: e.y, life: 0.42, age: 0, pose: `6-${((Math.round(run.hero.face / (Math.PI / 4)) % 8) + 8) % 8}`}); for (const at of [e.from, e]) blow('cloud', at.x, at.y, 24, 0.4, {c: '#cfe8f5'}); break;
      case 'knell': cam.shake = Math.min(1, cam.shake + 0.7); [0, 1, 2].forEach(i => marks.push({x: e.x, y: e.y, r: 24, r2: 380 + i * 110, life: 0.6 + i * 0.16, age: 0, c: i % 2 ? '#fff2cf' : WAYS.guard.colour, dab: 'ring'})); marks.push({hang: 'b/jamyeong', x: e.x, y: e.y, life: 1.1, age: 0}); lamp_(e.x, e.y, 40, 420, '#ffd08a', 0.6); break;
      // The night the chain catches: the colour of its way runs out over the whole village.
      case 'burst': { const c = WAYS[RELICS[e.id].way].colour; cam.shake = 1; now.stretch = 1; [0, 1, 2, 3].forEach(i => marks.push({x: run.hero.x, y: run.hero.y, r: 20, r2: 260 + i * 130, life: 0.7 + i * 0.16, age: 0, c: i % 2 ? '#fff6dc' : c, dab: 'ring'})); lamp_(run.hero.x, run.hero.y, 40, 520, c, 0.9);
        spray(60, i => { const a = i / 60 * 6.283, v = R(220, 640); return {x: run.hero.x, y: run.hero.y, z: run.hero.z + 24, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: R(120, 460), life: R(0.6, 1.2), r: R(5, 10), c: i % 3 ? c : '#fff6dc', dab: i % 2 ? 'streak' : 'spark', light: 0.7, turn: a, spin: R(-5, 5), drag: 1.6}; }); break; }
      case 'grow': spray(44, i => { const a = i / 44 * 6.283; return {x: run.hero.x + Math.cos(a) * 26, y: run.hero.y + Math.sin(a) * 26, z: run.hero.z + 4, vx: Math.cos(a) * R(30, 90), vy: Math.sin(a) * R(30, 90), vz: R(180, 420), g: -40, life: R(0.6, 1), r: R(6, 12), c: i % 3 ? '#ffd45a' : '#fff6d8', dab: 'spark', light: 0.9, spin: 5}; }); marks.push({x: run.hero.x, y: run.hero.y, r: 20, r2: 260, life: 0.6, age: 0, c: '#ffe08a', dab: 'ring'}); break;
      case 'lamp': {
        const z = run.land.height(e.x, e.y);
        blow('star', e.x - 25, e.y, 44, 0.3, {z: z + 100, c: '#ffd98a'}); blow('enso', e.x, e.y, 84, 0.42, {lie: 1, c: '#ffd98a'}); lamp_(e.x, e.y, z + 40, 190, '#ffb45a', 0.7);
        spray(e.fast ? 22 : 12, () => ({x: e.x - 25 + R(-8, 8), y: e.y, z: z + 100, vx: R(-120, 120), vy: R(-90, 90), vz: R(60, 330), life: R(0.5, 1), r: R(3, 7), c: Math.random() < 0.6 ? '#ffc45a' : '#fff1c4', dab: 'spark', light: 0.9, spin: 6}));
        nums.push({x: e.x, y: e.y, z: z + 96, n: e.n, age: 0, crit: true, c: '#ffd23f', plus: true});
        break;
      }
      case 'crock': spray(13, i => ({x: e.x + R(-14, 14), y: e.y, z: run.land.height(e.x, e.y) + R(8, 34), vx: R(-210, 210), vy: R(-150, 150), vz: R(120, 380), life: R(0.45, 0.85), r: R(8, 15), c: '#8a5a3c', sprite: i % 4 ? 'b/shard' : null, dab: 'disc', turn: R(0, 6), spin: R(-9, 9), drag: 2.6})); blow('cloud', e.x, e.y, 30, 0.42, {c: '#e6d6ae'}); break;
      case 'grave': cam.shake = Math.min(1, cam.shake + 0.7); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; blow('cloud', e.x + Math.cos(a) * 92, e.y + Math.sin(a) * 78, 32, 0.6, {c: '#c9bfa0', wait: R(0, 0.1)}); }
        spray(34, () => ({x: e.x + R(-40, 40), y: e.y + 20, z: run.land.height(e.x, e.y) + 8, vx: R(-60, 60), vy: R(-50, 50), vz: R(120, 420), g: 60, life: R(0.7, 1.3), r: R(8, 18), c: Math.random() < 0.6 ? '#4ab0ff' : '#b9e6ff', dab: 'soft', light: 0.8})); lamp_(e.x, e.y, 30, 260, '#4a9cff', 0.8); break;
      case 'meal': spray(16, () => ({x: e.x + R(-18, 18), y: e.y, z: run.hero.z + R(0, 26), vz: R(40, 120), g: -20, life: R(0.6, 1.1), r: R(9, 17), r2: 24, c: '#fff1d6', a: 0.55, dab: 'smoke'})); blow('enso', e.x, e.y, 90, 0.4, {lie: 1, c: '#ffd9a0'}); break;
      case 'firework': cam.shake = Math.min(1, cam.shake + 0.8); for (let i = 0; i < 12; i++) { const a = i * 2.4, d = 60 + i * 30; blow(['petal', 'petal2', 'petal3'][i % 3], e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, R(70, 105), 0.5, {wait: i * 0.022, turn: R(-0.7, 0.7)}); }
        marks.push({x: e.x, y: e.y, r: 30, r2: 480, life: 0.5, age: 0, c: '#ffcf6a', dab: 'ring'}); lamp_(e.x, e.y, 40, 460, '#ffb050', 0.5);
        spray(70, i => { const a = R(0, 6.3), v = R(160, 620); return {x: e.x, y: e.y, z: run.hero.z + 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: R(120, 520), life: R(0.6, 1.2), r: R(4, 9), c: FIVE[i % 5], dab: i % 3 ? 'streak' : 'spark', light: 0.7, turn: a, spin: R(-6, 6), drag: 1.5}; }); break;
      case 'hush': for (let i = 0; i < 3; i++) marks.push({x: e.x, y: e.y, r: 20, r2: 300 + i * 120, life: 0.6 + i * 0.12, age: 0, c: i % 2 ? '#fff2b0' : '#bdf0ff', dab: 'ring'}); break;
      case 'box': spray(26, () => ({x: e.x + R(-10, 10), y: e.y, z: run.land.height(e.x, e.y) + (e.z || 40), vx: R(-160, 160), vy: R(-160, 160), vz: R(140, 380), life: R(0.5, 1), r: R(4, 8), c: FIVE[Math.random() * 5 | 0], dab: 'spark', light: 0.6, spin: 8})); break;
    }
  }
  // The ground splits outward in crooked lines, thinnest where they stop, and every other one forks. Where it had split before, the old lines close up.
  function split(x, y, n, far, life) {
    for (const m of marks) if (m.cracks && Math.hypot(m.x - x, m.y - y) < far) m.age = Math.max(m.age, m.life * 0.7);
    const cracks = [], o = R(0, 6.283), vent = (a, from, to, steps) => { const c = []; for (let j = 0; j <= steps; j++) { const d = far * (from + (to - from) * j / steps); c.push({x: x + Math.cos(a) * d, y: y + Math.sin(a) * d}); a += R(0.05, 0.3) * (Math.random() < 0.5 ? 1 : -1) * Math.min(1, 0.3 / (d / far + 0.05)); } return c; };
    for (let i = 0; i < n; i++) {
      const c = vent(o + i / n * 6.283 + R(-0.2, 0.2), 0.12, R(0.62, 1), 12);
      cracks.push(c);
      if (i % 2 === 0) continue;
      const s = c[5], b = Math.atan2(s.y - y, s.x - x) + R(0.3, 0.6) * (i % 4 > 1 ? 1 : -1), fork = [s];
      for (let j = 1; j < 6; j++) { const w = b + R(-0.25, 0.25), d = far * 0.07 * j; fork.push({x: s.x + Math.cos(w) * d, y: s.y + Math.sin(w) * d}); }
      fork.fork = true;
      cracks.push(fork);
    }
    return {cracks, x, y, life, age: 0};
  }
  function boom(e) {
    const z = run.land.height(e.x, e.y);
    if (e.kind === 'thump') {
      const big = run.arms[0].big, n = big ? 13 : 8, o = R(0, 6), far = e.r * (big ? 1.05 : 0.75);
      cam.shake = Math.min(1, cam.shake + 0.6); now.slam = 0.16;
      blow('swipe', run.hero.x, run.hero.y, 104, 0.2, {z: run.hero.z + 30, c: '#ffe2a0', turn: -0.5});
      blow('star', e.x, e.y, e.r * 0.52, 0.24, {z: z + 6, turn: o}); blow('enso', e.x, e.y, e.r, 0.42, {lie: 1, c: '#ffe08a', wait: -0.10}); blow('enso', e.x, e.y, e.r * 1.25, 0.46, {lie: 1, c: '#fff6dc', wait: -0.06});
      for (let i = 0; i < 10; i++) { const a = o + i / 10 * 6.283, d = e.r * R(0.72, 0.95); blow('cloud', e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, R(17, 28), 0.5, {c: '#efe0b8', wait: R(0.02, 0.10)}); }
      lamp_(e.x, e.y, z, e.r * 1.4, '#ffd98a', 0.3);
      marks.push(split(e.x, e.y, n, far, big ? 1.1 : 0.7));
      if (big) spray(30, () => { const a = R(0, 6.3), v = R(60, 330); return {x: e.x, y: e.y, z: z + 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: R(260, 620), life: R(0.7, 1.15), r: R(9, 13), sprite: 'b/coin', turn: R(0, 6), spin: R(-10, 10), drag: 1.2}; });
      spray(22, () => { const a = R(0, 6.3), v = R(80, 460); return {x: e.x, y: e.y, z: z + 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: R(80, 460), life: R(0.45, 0.95), r: R(6, 14), sprite: 'b/shard', turn: R(0, 6), spin: R(-8, 8), drag: 3}; });
    } else if (e.kind === 'puff') { blow('star', e.x, e.y, e.r * 0.72, 0.22, {z: z + 10, turn: R(0, 6)}); blow('cloud', e.x, e.y, e.r * 0.85, 0.42, {z: z + 6, c: '#ffdccf', wait: 0.05}); spray(6, () => { const a = R(0, 6.3); return {x: e.x, y: e.y, z: z + 8, vx: Math.cos(a) * R(60, 230), vy: Math.sin(a) * R(60, 230), vz: R(80, 300), life: R(0.35, 0.65), r: R(7, 12), sprite: 'b/cake', turn: R(0, 6), spin: R(-8, 8)}; }); }
    else if (e.kind === 'bell') { blow('enso', e.x, e.y, e.r, 0.36, {lie: 1, c: '#cdeaf8'}); blow('enso', e.x, e.y, e.r * 0.66, 0.3, {lie: 1, c: '#f4e2a6', wait: 0.04}); }
    else if (e.kind === 'drum') { blow('enso', e.x, e.y, e.r, 0.34, {lie: 1, c: '#ff8a66'}); blow('enso', e.x, e.y, e.r * 0.7, 0.3, {lie: 1, c: '#ffe6bc', wait: 0.05}); }
    else if (e.kind === 'foxfire') { blow('foxpop', e.x, e.y, e.r * 1.15, 0.42, {turn: R(-0.7, 0.7)}); blow('star', e.x, e.y, e.r * 0.45, 0.2, {z: z + 14, c: '#d8f4ff'}); lamp_(e.x, e.y, 14, e.r * 1.6, '#7fd6ff', 0.3); }
    else if (e.kind === 'shell') { CHAIN.rocket(e); cam.shake = Math.min(1, cam.shake + 0.08); }
    else blow('enso', e.x, e.y, e.r, 0.32, {lie: 1, c: '#fff3d8'});
  }
  return react;
}
