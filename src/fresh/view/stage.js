// Draws one run. Reads the rules' state and events; never changes them.
import {program, quads, refill, rgba, hex, target, texture} from './gl.js';
import {paintDabs} from './dabs.js';
import {cell, FRAMES, MARK} from './strokes.js';
import {dangerous} from './danger.js';
import {lordly} from './lords.js';
import {fit, FLAT, follow, lens, RISE, settle, Y} from './lens.js';
import {AIR, LAND_FRAG, LAND_VERT, turf} from './soil.js';
import {CELL, N, SIZE} from '../rules/land.js';
import {AURA, chills} from '../rules/chiefs.js';
import {FOES, NIGHT, RUN, late} from '../rules/run.js';
import {PAGE, charging, followers, stoneyard} from '../rules/hero.js';
import {ZONES} from '../rules/towns.js';
import {RELICS, WAYS} from '../rules/goods.js';

const FIVE = ['#ff5a48', '#ffc93a', '#fffaf0', '#5aa8ff', '#9a86ff'];
// What there is to pick up is one blue, like the bar it fills, and red where a great many have run together: five colours at once were confetti.
const bead = s => s.n > 9 ? 0 : 3;
const WHITE = [1, 1, 1], STONE = [0.56, 0.72, 0.70];

export function openStage(canvas, art) {
  const gl = canvas.getContext('webgl2', {alpha: false, antialias: false, powerPreference: 'high-performance'});
  if (!gl) throw new Error('webgl2');
  const land = program(gl, LAND_VERT, LAND_FRAG), q = quads(gl), dabs = paintDabs(), tDabs = texture(gl, dabs.canvas, {mip: true}), tableau = art.sheets.table, tTable = texture(gl, art.table, {mip: true, w: tableau.w, h: tableau.h}), tCuts = texture(gl, art.fx, {mip: true, ready: true});
  const lamp = program(gl, `layout(location=0) in vec2 a; out vec2 uv; void main(){ uv=a*.5+.5; gl_Position=vec4(a,0.,1.); }`,
    `in vec2 uv; out vec4 o; uniform sampler2D s; uniform vec3 hurt; void main(){ vec2 p=uv-.5; vec3 c=texture(s,uv).rgb; float m=max(c.r,max(c.g,c.b)); if(m>.52) c*=(.52+(m-.52)*.36)/m; c*=1.-hurt.r*.7*smoothstep(.25,.6,m); float v=smoothstep(.95,.30,length(p*vec2(1.,.92))); c*=mix(.52,1.,v); float e=smoothstep(.36,.74,length(p)); c=mix(c,vec3(.72,.07,.09),e*hurt.x); o=vec4(c,1.); }`);
  const tri = gl.createVertexArray(), tb = gl.createBuffer();
  gl.bindVertexArray(tri); gl.bindBuffer(gl.ARRAY_BUFFER, tb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  let whole = false, tHero = null, heroKind = null, ground = null, spillTex = null, run = null, glow = null;
  const cam = lens(), bits = [], marks = [], nums = [], blows = [], hearths = new Set();
  let still = false, dim = false, wetness = 0, clock = 0, hurt = 0, stretch = 0, thick = 0, slam = 0, flank = 1;

  const danger = dangerous(gl), S = art.sheets, dab = dabs.at;
  const put = (sheet, tex, name, x, y, k = 1, o = {}) => {
    const f = S[sheet].f[name];
    if (!f) return;
    const s = f[6] * k, sx = o.sx ?? 1, sy = o.sy ?? 1, W = S[sheet].w, H = S[sheet].h, m = o.flip ? -1 : 1, u0 = f[0] / W, u1 = (f[0] + f[2]) / W;
    const l = -f[4] * s * sx, r = (f[2] - f[4]) * s * sx;
    q.add(tex, x, y, m > 0 ? l : -r, -f[5] * s * sy, m > 0 ? r : -l, (f[3] - f[5]) * s * sy, o.turn ? Math.cos(o.turn) : 1, o.turn ? Math.sin(o.turn) : 0, m > 0 ? u0 : u1, f[1] / H, m > 0 ? u1 : u0, (f[1] + f[3]) / H, o.c ?? 0xffffffff, o.flash, o.glow);
  };
  // rx, ry are half sizes in world pixels.
  const daub = (name, x, y, rx, ry, c, light = 0, turn = 0) => { const d = dab[name]; q.add(2, x, y, -rx, -ry, rx, ry, turn ? Math.cos(turn) : 1, turn ? Math.sin(turn) : 0, d[0], d[1], d[2], d[3], c, 0, light); };
  const cut = (name, frame, x, y, rx, ry, c, turn = 0, flash = 0) => { const d = cell(name, frame); q.add(3, x, y, -rx, -ry, rx, ry, turn ? Math.cos(turn) : 1, turn ? Math.sin(turn) : 0, d[0], d[1], d[2], d[3], c, flash); };
  // No two fires alike: each has its own side, lean, build and pace, all read off its seed, and stands on its own foot whichever way it leans. The seed has to stay put, or it would jump about.
  const pick = (seed, i) => { const v = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); };
  const fire = (x, y, w, h, seed, c = 0xffffffff) => {
    fires++;
    const side = pick(seed, 1) < 0.5 ? -1 : 1, turn = (pick(seed, 2) - 0.5) * 0.44, wide = 0.82 + 0.40 * pick(seed, 3), tall = 0.74 + 0.58 * pick(seed, 4), up = h * tall * 1.02;
    cut('flame', (clock * (12 + 6 * pick(seed, 5)) + pick(seed, 6) * FRAMES | 0) % FRAMES, x + Math.sin(turn) * up, y - Math.cos(turn) * up, w * 1.35 * wide * side, h * 1.2 * tall, c, turn);
  };

  // A line of soft-edged cloth or flesh through points already on the screen.
  const line = (pts, w, c) => { const d = dab.white; for (let i = 1; i < pts.length; i++) { const [x, y] = pts[i - 1], [u, v] = pts[i], l = Math.hypot(u - x, v - y), t = Math.atan2(v - y, u - x); q.add(2, x, y, -1.2, -w, l + 1.4, w, Math.cos(t), Math.sin(t), d[0], d[1], d[2], d[3], c); } };
  const lords = lordly({put, daub, fire, Y, line});

  function lay(next) {
    run = next;
    bits.length = marks.length = nums.length = blows.length = 0;
    const {h} = run.land, v = new Float32Array(N * N * 4);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i, l = h[j * N + Math.max(0, i - 1)], r = h[j * N + Math.min(N - 1, i + 1)], u = h[Math.max(0, j - 1) * N + i], d = h[Math.min(N - 1, j + 1) * N + i];
      const far = 7, avg = (h[j * N + Math.max(0, i - far)] + h[j * N + Math.min(N - 1, i + far)] + h[Math.max(0, j - far) * N + i] + h[Math.min(N - 1, j + far) * N + i]) / 4;
      v[k * 4] = h[k]; v[k * 4 + 1] = (r - l) / (2 * CELL); v[k * 4 + 2] = (d - u) / (2 * CELL); v[k * 4 + 3] = (h[k] - avg) / 26;
    }
    if (!ground) {
      ground = {vao: gl.createVertexArray(), vbo: gl.createBuffer(), ibo: gl.createBuffer()};
      const row = (N - 1) * 6, idx = new Uint32Array(row * (N - 1));
      for (let j = 0, k = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const a = j * N + i; idx[k++] = a; idx[k++] = a + 1; idx[k++] = a + N + 1; idx[k++] = a; idx[k++] = a + N + 1; idx[k++] = a + N; }
      gl.bindVertexArray(ground.vao);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ground.ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, ground.vbo); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, ground.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    spillTex ??= texture(gl, new ImageData(4, 4));
    gl.bindTexture(gl.TEXTURE_2D, spillTex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, run.land.spill);
    if (heroKind !== run.hero.kind) { if (tHero) gl.deleteTexture(tHero); heroKind = run.hero.kind; tHero = texture(gl, art.heroes[heroKind], {mip: true}); }
    settle(cam, run); hurt = 0; wetness = run.won ? 1 : 0;
    size();
  }

  function size() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, dpr = Math.min(devicePixelRatio || 1, 2) * art.quality;
    if (!glow || canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      if (glow) { gl.deleteTexture(glow.t); gl.deleteFramebuffer(glow.f); }
      glow = target(gl, Math.max(64, w >> 2), Math.max(64, h >> 2));
    }
    cam.dpr = dpr;
    fit(cam, run, w, h);
  }

  // ---- effects
  const spray = (n, make) => { for (let i = 0; i < n && bits.length < 1300; i++) bits.push({x: 0, y: 0, z: 8, vx: 0, vy: 0, vz: 0, g: 620, life: 0.5, r: 6, r2: 0, c: '#ffffff', a: 1, dab: 'soft', light: 0, turn: 0, spin: 0, drag: 2.4, ...make(i), age: 0}); };
  const R = (a, b) => a + (b - a) * Math.random();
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
      case 'jump': case 'land': { const down = e.t === 'land'; for (const q of down ? [-1, 1, 0.2] : [0]) blow('cloud', e.x + q * 20, e.y + 4, down ? 15 : 12, 0.34, {c: '#e6d6ae'}); if (down) { stretch = -Math.min(1, e.hard); if (e.hard > 0.7) slam = 0.13; } else stretch = 0.8; break; }
      case 'hop': stretch = 1; blow('enso', e.x, e.y, 58 + e.chain * 12, 0.34, {lie: 1, c: ['#ffffff', '#fff0b8', '#ffe07a', '#ffc53d', '#ff9a3d', '#ff6a4a'][e.chain]}); spray(4 + e.chain * 2, () => ({x: e.x, y: e.y, z: run.land.height(e.x, e.y) + 4, vx: R(-190, 190), vy: R(-190, 190), vz: R(60, 160), life: R(0.25, 0.45), r: R(3, 6), c: '#ffe07a', dab: 'spark'})); break;
      case 'full': stretch = 0.6; break;
      case 'orb': spray(2, () => ({x: run.hero.x + R(-10, 10), y: run.hero.y, z: run.hero.z + R(14, 44), vz: R(20, 80), g: 0, life: 0.3, r: R(4, 8), c: FIVE[3], dab: 'spark', light: 1, spin: 4})); break;
      case 'sap': hurt = Math.max(hurt, 0.42); break;
      case 'wound': hurt = 1; cam.shake = Math.min(1, cam.shake + 0.5); break;
      case 'block': blow('enso', e.x, e.y, 80, 0.3, {lie: 1, c: '#ffe0b0'}); blow('star', e.x, e.y, 46, 0.22, {z: run.hero.z + 24}); break;
      case 'heal': spray(12, () => ({x: e.x + R(-16, 16), y: e.y, z: run.hero.z + R(0, 30), vz: R(40, 110), g: 0, life: R(0.4, 0.8), r: R(4, 9), c: '#ff8f9e', dab: 'spark', light: 0.7})); break;
      case 'freeze': spray(14, () => ({x: e.x + R(-16, 16), y: e.y, z: run.hero.z + R(0, 40), vx: R(-60, 60), vy: R(-60, 60), vz: R(20, 120), g: 100, life: R(0.4, 0.7), r: R(4, 9), c: '#9ff0e0', dab: 'spark', light: 0.8})); break;
      case 'shatter': cam.shake = Math.min(1, cam.shake + 0.45); slam = 0.12; blow('enso', e.x, e.y, e.r, 0.4, {lie: 1, c: '#8ff5dc'}); blow('enso', e.x, e.y, e.r * 0.62, 0.32, {lie: 1, c: '#e8fff8', wait: 0.03}); lamp_(e.x, e.y, 14, e.r * 1.5, '#6ff0d0', 0.3);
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
      case 'gust': stretch = 0.7; break;
      case 'boss': cam.shake = 1; spray(50, () => ({x: e.x + R(-90, 90), y: e.y + R(-60, 60), z: run.land.height(e.x, e.y) + R(0, 80), vx: R(-160, 160), vy: R(-160, 160), vz: R(20, 160), g: -30, life: R(0.7, 1.4), r: R(26, 50), r2: 80, c: '#ff8a3a', a: 0.4, dab: 'smoke', drag: 1.6})); break;
      case 'joy': spray(70, i => { const a = R(0, 6.3), v = R(90, 420); return {x: e.x ?? run.hero.x, y: e.y ?? run.hero.y, z: run.hero.z + 14, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: R(120, 520), g: 420, life: R(0.7, 1.3), r: R(4, 9), c: FIVE[i % 5], dab: i % 3 ? 'streak' : 'spark', light: 0.5, turn: a, spin: R(-6, 6), drag: 1.6}; }); FIVE.forEach((c, i) => marks.push({x: run.hero.x, y: run.hero.y, r: 20, r2: 170 + i * 46, life: 0.5 + i * 0.08, age: 0, c, dab: 'thin'})); break;
      case 'ground': [0, 1].forEach(i => marks.push({x: e.x, y: e.y, r: 30, r2: 140 + i * 18, life: 0.4 + i * 0.08, age: 0, c: i ? '#fff0c4' : WAYS.stand.colour, dab: 'thin'})); break;
      case 'grind': spray(5, () => { const a = R(0, 6.3); return {x: e.x + Math.cos(a) * e.r * 0.8, y: e.y + Math.sin(a) * e.r * 0.8, z: run.hero.z + 5, vx: -Math.sin(a) * 160, vy: Math.cos(a) * 160, vz: R(60, 170), life: R(0.3, 0.5), r: R(5, 9), sprite: 'b/shard', turn: a, spin: R(-8, 8)}; }); break;
      case 'veil': for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; blow('cloud', e.x + Math.cos(a) * 26, e.y + Math.sin(a) * 20, 26, 0.5, {c: '#b9c4d6', wait: i * 0.02}); } break;
      case 'fold': marks.push({fold: e.from, x: e.x, y: e.y, life: 0.42, age: 0, pose: `6-${((Math.round(run.hero.face / (Math.PI / 4)) % 8) + 8) % 8}`}); for (const at of [e.from, e]) blow('cloud', at.x, at.y, 24, 0.4, {c: '#cfe8f5'}); break;
      case 'knell': cam.shake = Math.min(1, cam.shake + 0.7); [0, 1, 2].forEach(i => marks.push({x: e.x, y: e.y, r: 24, r2: 380 + i * 110, life: 0.6 + i * 0.16, age: 0, c: i % 2 ? '#fff2cf' : WAYS.guard.colour, dab: 'ring'})); marks.push({hang: 'b/jamyeong', x: e.x, y: e.y, life: 1.1, age: 0}); lamp_(e.x, e.y, 40, 420, '#ffd08a', 0.6); break;
      // The night the chain catches: the colour of its way runs out over the whole village.
      case 'burst': { const c = WAYS[RELICS[e.id].way].colour; cam.shake = 1; stretch = 1; [0, 1, 2, 3].forEach(i => marks.push({x: run.hero.x, y: run.hero.y, r: 20, r2: 260 + i * 130, life: 0.7 + i * 0.16, age: 0, c: i % 2 ? '#fff6dc' : c, dab: 'ring'})); lamp_(run.hero.x, run.hero.y, 40, 520, c, 0.9);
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
      cam.shake = Math.min(1, cam.shake + 0.6); slam = 0.16;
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
  const GLOW = {mite: [0.30, 0.10, 0.08], thief: [0.24, 0.17, 0.09], drake: [0.20, 0.13, 0.09]};
  const FLASHY = {foxpop: 2, star: 2, petal: 2, petal2: 2, petal3: 2, zap: 2, coin: 2, enso: 4};
  // Every warning is the same thing: a crimson patch that fills up inside a bright edge. When it is full, it lands.
  const mark = (which, x, y, rx, ry, c, turn = 0) => cut('ring', which, x, y, rx, ry, c, turn);
  // Whatever is burning underneath is put out first, so the red is red on any ground.
  const murk = (a = 0.5 + 0.26 * din) => rgba(0.05, 0, 0.02, a), bed = (x, y, rx, ry, a) => daub('soft', x, y, rx * 1.45, ry * 1.45, murk(a));
  function patch(x, y, r, k) {
    bed(x, y, r, r * FLAT); daub('disc', x, y, r, r * FLAT, rgba(0.34, 0.01, 0.05, 0.62)); const pulse = still ? 1 : 0.86 + 0.14 * Math.sin(clock * 22); mark(MARK.disc, x, y, r * 1.06, r * 1.06 * FLAT, rgba(pulse, pulse, pulse)); mark(MARK.fill, x, y, r * 1.06 * k, r * 1.06 * k * FLAT, rgba(1, 1, 1, 0.5 + 0.5 * k));
    // A pale edge, or a small one is lost among everything else that is red and brown.
    daub('thin', x, y, r * 1.05, r * 1.05 * FLAT, rgba(1, 0.90, 0.80, 0.6 + 0.4 * k), 0.35);
  }
  function lane(x, y, a, l, wide, k) {
    daub('soft', x + Math.cos(a) * l / 2, y + Math.sin(a) * l / 2, l * 0.62, wide * 1.7, murk(), 0, a);
    const c = Math.cos(a), v = Math.sin(a), w = wide / 0.88, end = Math.min(l * 0.4, w * 1.1), pulse = still ? 1 : 0.86 + 0.14 * Math.sin(clock * 22), strip = (which, from, to, o, u0 = 0.04, u1 = 0.96) => { const d = cell('ring', which), m = d[2] - d[0]; q.add(3, x, y, from, -w, to, w, c, v, d[0] + m * u0, d[1], d[0] + m * u1, d[3], o); };
    const base = rgba(pulse, pulse, pulse); strip(MARK.lane, 0, l - end, base); strip(MARK.end, l - end, l + w * 0.25, base, 0.02, 1);
    if (k > 0) { const o = 0.55 + 0.45 * k; strip(MARK.rush, 0, (l - end * 0.3) * k, rgba(o, o, o, o)); }
    for (let i = 0, n = Math.max(2, Math.round(l / 62)); i < n; i++) { const t = ((i + (still ? 0.5 : clock * 1.5 % 1)) / n), p = t * (l - end * 0.6), g = Math.min(1, t * 5, (1 - t) * 5); mark(MARK.chevron, x + c * p, y + v * p, wide * 0.75, wide * 0.75, rgba(g, g, g, g), a); }
  }
  // The gap in the ring, and which way to run through it: gold, because nothing gold ever hurts.
  function leave(s, y, k) {
    const c = Math.cos(s.a), v = Math.sin(s.a) * FLAT, a = Math.atan2(v, c), l = Math.hypot(c, v), from = s.r * 0.42, to = s.r * 1.62;
    daub('soft', s.x + c * s.r * 1.02, y + v * s.r * 1.02, s.r * 0.86 * l, 70, rgba(1, 0.70, 0.20, 0.75), 0.3, a);
    for (let i = 0; i < 4; i++) { const t = (i + (still ? 0.5 : clock * 1.9 % 1)) / 4, q = from + (to - from) * t, g = Math.min(1, t * 6, (1 - t) * 5), one = (d, w, tone) => mark(MARK.chevron, s.x + c * (q + d), y + v * (q + d), w, w, tone, a), dark = rgba(0.30 * g, 0.12 * g, 0, 0.85 * g), gold = rgba(g, 0.95 * g, 0.62 * g, g); one(-5, 74, dark); one(5, 74, dark); one(-3, 66, gold); one(0, 66, gold); one(3, 66, gold); }
  }
  const heat = [];
  // The road of fire a lord leaves behind it. Where its own body still lies across the road the fire is under the body; everywhere else it is over all there is.
  function road(view, tex, seen, under) {
    const all = run.zones.filter(z => z.kind === 'scorch'), near_ = (a, b) => b && Math.hypot(a.x - b.x, a.y - b.y) < a.r * 2.4 ? b : null;
    let open = false;
    all.forEach((z, i) => {
      const y = Y(z.y, run.land.height(z.x, z.y));
      if (!seen(z.x, y, 90) || under !== run.foes.some(f => f.lord && !f.off && !f.dead && Math.hypot(f.x - z.x, f.y - z.y) < f.r + z.r * 0.5)) return;
      if (!open) { q.flush(view, tex); open = true; }
      danger.burn(view, z, y, still ? 0 : clock, near_(z, all[i - 1]), near_(z, all[i + 1]));
    });
    if (!under) for (const z of all) if (!(z.warn > 0)) { const y = Y(z.y, run.land.height(z.x, z.y)); if (seen(z.x, y, 60)) flames(z, y); }
  }
  // Over the head of every leader, above the crowd and whatever is going off in it: how much of it is left, and a point of gold that shows where it stands.
  function crests(seen) {
    for (const f of leads) {
      const g = Y(f.y, run.land.height(f.x, f.y));
      if (f.dead || !seen(f.x, g, 90)) continue;
      const loom = 1 + (LOOM[f.kind] ?? 0) * FOES[f.kind].r / f.r, y = g - Math.min(f.r, 46) * 2.9 * loom, w = 34, k = Math.max(0, f.hp / f.max), dip = still ? 0 : 2.5 * Math.sin(clock * 5);
      daub('white', f.x, y, w + 2.5, 5, rgba(0.09, 0.03, 0.05, 0.92)); daub('white', f.x - w + w * k, y, w * k, 2.8, rgba(1, 0.80, 0.24));
      for (const [r, c] of [[8.5, rgba(0.09, 0.03, 0.05, 0.95)], [6, rgba(1, 0.80, 0.24)]]) daub('white', f.x, y - 17 + dip, r, r, c, 0, 0.785);
    }
  }
  // The dark a gloom stands in. It hurts for as long as you are in it, so it is black to its edge and the edge is red: laid on the grass, and the edge again over the crowd.
  const reach = f => AURA + f.r * 0.4;
  function hollow(f) {
    const y = Y(f.y, run.land.height(f.x, f.y)), r = reach(f);
    daub('disc', f.x, y, r, r * FLAT, rgba(0.03, 0.01, 0.07, 0.62)); daub('soft', f.x, y, r * 0.8, r * 0.8 * FLAT, rgba(0.02, 0, 0.05, 0.55));
    for (let i = 0; i < 2; i++) { const p = still ? 0.35 + i * 0.35 : (clock * 0.45 + i * 0.5) % 1, q = r * (1 - p); daub('thin', f.x, y, q, q * FLAT, rgba(0.86, 0.10, 0.20, 0.75 * Math.sin(p * 3.14)), 0.2); }
  }
  function warnings(seen) {
    const {land: L} = run;
    heat.length = 0;
    for (const f of leads) if (f.kind === 'gloom' && !f.dead) {
      const y = Y(f.y, L.height(f.x, f.y)), r = reach(f), inside = chills(run, f), beat = still || !inside ? 1 : 0.7 + 0.3 * Math.sin(clock * 14);
      daub('thin', f.x, y, r * 1.01, r * 1.01 * FLAT, rgba(0.10, 0, 0.03, 0.8)); daub('thin', f.x, y, r, r * FLAT, rgba(1, 0.20 + 0.2 * +inside, 0.20, (inside ? 1 : 0.8) * beat), 0.35);
    }
    for (const s of run.signs) {
      const y = Y(s.y, L.height(s.x, s.y)), k = 1 - Math.max(0, s.left) / s.time;
      if (s.shape === 'disc') patch(s.x, y, s.r, k);
      else if (s.shape !== 'road') heat.push([s, y, k]);
      else {
        const c = Math.cos(s.a), v = Math.sin(s.a) * FLAT, a = Math.atan2(v, c), l = s.l * Math.hypot(c, v);
        if (!s.soft) { lane(s.x, y, a, l, s.w / 2, k); continue; }
        // Wind does not hurt, so it is not red.
        for (let i = 0; i < 9; i++) { const t = (i * 0.37 + clock * 1.7) % 1, side = ((i * 5) % 9 / 9 - 0.44) * s.w * 0.9, fade = Math.min(1, t * 4, (1 - t) * 3) * (0.3 + 0.6 * k); daub('streak', s.x + Math.cos(a) * l * t - Math.sin(a) * side, y + Math.sin(a) * l * t + Math.cos(a) * side, 34 + 26 * k, 3.4, rgba(0.78 * fade, 0.92 * fade, fade, fade), 0.3, a); }
      }
    }
    for (const z of run.zones) if (z.foul && z.kind !== 'rot') { const y = Y(z.y, L.height(z.x, z.y)); if (z.fan) heat.push([z, y, 1]); else if (z.kind !== 'scorch') { if (z.warn > 0) patch(z.x, y, z.r, 1 - z.warn / 0.8); else if (seen(z.x, y, 60)) singe(z, y); } }
  }
  // Your own light may never fill the screen: a flash stops growing at a hand's breadth, and while a lord is up all of it is drawn half through.
  const soften = (c, a) => ((c >>> 24) * a << 24 | c & 0xffffff) >>> 0;
  // Whatever of yours lies across ground that is about to be struck is drawn thinner still.
  const aflame = z => { for (let i = 0; i < hot.length; i += 3) if (Math.hypot(z.x - hot[i], z.y - hot[i + 1]) < hot[i + 2]) return true; return false; };
  const across = b => { for (let i = 0; i < hot.length; i += 3) if (Math.hypot(b.x - hot[i], b.y - hot[i + 1]) < hot[i + 2] + b.r * 0.6) return true; return false; };
  function strike(b) {
    if (b.age < 0) return;
    const quiet = Math.min(hold, hot.length && across(b) ? 0.42 : 1);
    // With motion reduced the bright first frames are left out and the shape itself starts at once.
    const f = Math.max(dim ? FLASHY[b.name] ?? 0 : 0, Math.min(FRAMES - 1, b.age / b.life * FRAMES | 0)), y = Y(b.y, b.z);
    // The fire arrow goes up out of one ghost and comes down on the next.
    if (b.name === 'dart') { const t = b.age / b.life, up = v => 96 * Math.sin(v * Math.PI), pos = v => [b.from.x + (b.x - b.from.x) * v, Y(b.from.y + (b.y - b.from.y) * v, run.land.height(b.from.x, b.from.y) + up(v))], [x0, y0] = pos(t), [x1, y1] = pos(t + 0.02); { const a = Math.atan2(y1 - y0, x1 - x0); cut('ember', clock * 24 % FRAMES, x0 - Math.cos(a) * b.r * 0.3, y0 - Math.sin(a) * b.r * 0.3, b.r * 1.5, b.r * 1.2, b.c, a); put('table', 0, 'b/arrow', x0, y0, 0.55, {turn: a}); } return; }
    if (b.from) { const name = {pillar: 'bolt', leap: 'ember'}[b.name] || b.name, y0 = Y(b.from.y, run.land.height(b.from.x, b.from.y) + 18), y1 = Y(b.y, b.z + 8), l = Math.hypot(b.x - b.from.x, y1 - y0); cut(name, f, (b.x + b.from.x) / 2, (y0 + y1) / 2, l / 2, b.r + Math.min(9, l * 0.028) * (1 - 0.4 * din), quiet < 1 ? soften(b.c, quiet) : b.c, Math.atan2(y1 - y0, b.x - b.from.x)); }
    else if (b.name === 'briar') { const t = b.age / b.life, up = t < 0.16 ? 1.12 * Math.sin(t / 0.16 * 1.571) : t < 0.7 ? 1 + 0.12 * Math.max(0, 1 - (t - 0.16) * 6) : Math.max(0, 1 - (t - 0.7) / 0.3) ** 0.7; if (up > 0.02) put('table', 0, 'b/briar', b.x, y + b.r * 0.12, b.r / 46 * (1 - 0.45 * tame), {c: rgba(1, 1, 1, 1 - 0.45 * tame - 0.2 * din), sx: 0.85 + 0.15 * up, sy: up, flash: Math.max(0, 0.55 - t * 3)}); }
    else { const r = b.name === 'star' ? Math.min(b.r, loud(78, 46)) * (1 - 0.25 * glut) : b.r; cut(b.name, f, b.x, y, r, r * (b.lie ? FLAT : 1), quiet < 1 ? soften(b.c, quiet) : b.c, b.lie ? 0 : b.turn); }
  }

  // ---- one frame
  const lights = [];
  let beads = 0;
  function draw(dt, calm) {
    if (art.later && !whole) { refill(gl, tTable, art.later, tableau.cut); whole = true; }
    clock += dt;
    wetness += ((run.won ? 1 : 0) - wetness) * (1 - Math.exp(-0.7 * dt));
    const h = run.hero, {land: L} = run;
    follow(cam, run, dt, calm);
    const hw = cam.w / 2 / cam.zoom, hh = cam.h / 2 / cam.zoom;
    cam.shake = Math.max(0, cam.shake - dt * 2.4);
    const sh = still ? 0 : cam.shake * cam.shake * 11;
    cam.sx = cam.x + Math.sin(clock * 71) * sh; cam.sy = cam.y + Math.sin(clock * 93) * sh;
    hurt = Math.max(0, hurt - dt * 1.8);
    stretch *= Math.exp(-8 * dt); slam -= dt;
    const view = [cam.sx, cam.sy, 1 / hw, -1 / hh], tex = [tTable, tHero, tDabs, tCuts], x0 = cam.sx - hw, x1 = cam.sx + hw, y0 = cam.sy - hh, y1 = cam.sy + hh;
    const seen = (x, y, r) => x > x0 - r && x < x1 + r && y > y0 - r && y < y1 + r * 1.6;
    q.count = beads = 0;
    lights.length = 0;
    // How thick the crowd is. The thicker, the quieter each ghost is drawn, so you and the shots stand out.
    thick = Math.max(0, Math.min(1, (run.foes.length - 50) / 200));
    // Many fires at once go amber and thin, or they heap up into one white blaze with you and the ghosts lost in it.
    // Your own fires burn low while a lord is up, so that his are the ones you see.
    // The same, for as long as it lasts, while a leader takes aim, and a little of it for anything else red.
    const hush = run.boss && !run.boss.dead ? 1 : run.signs.reduce((n, s) => s.soft ? n : Math.max(n, s.of?.chief ? 0.85 : 0.4), 0);
    tame += (hush - tame) * Math.min(1, dt * (hush > tame ? 12 : 3));
    if (!hush && tame < 0.02) tame = 0;
    glut += (Math.min(1, Math.max(0, fires - 14) / 50) - glut) * Math.min(1, dt * 5); fires = 0;
    meek = (1 - 0.5 * tame) * (1 - 0.18 * glut); mine = rgba(1, 0.97 - 0.15 * glut, 0.90 - 0.45 * glut, (1 - 0.45 * tame) * (1 - 0.14 * glut)); din = Math.min(1, Math.max(thick * 0.6, blows.length / 50)); hold = Math.min(1 - 0.5 * tame, 1 - 0.4 * Math.max(glut * 0.8, Math.min(1, Math.max(0, blows.length - 30) / 50)));

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(...AIR[run.town].haze, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.disable(gl.BLEND);
    gl.useProgram(land.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, spillTex);
    gl.uniform1i(land.at.spill, 0); gl.uniform4fv(land.at.view, view); gl.uniform1f(land.at.n, N); gl.uniform1f(land.at.cell, CELL); gl.uniform1f(land.at.size, SIZE); gl.uniform1f(land.at.time, clock); gl.uniform3f(land.at.hub, L.start.x, L.start.y, L.turn); gl.uniform3f(land.at.order, ...L.order.map(z => ZONES[z].n)); gl.uniform3fv(land.at['turf_[0]'], turf); gl.uniform3fv(land.at.haze, AIR[run.town].haze); gl.uniform1f(land.at.dry, run.town === 2 ? 1 : 0); gl.uniform1f(land.at.fine, Math.min(1, cam.zoom * cam.dpr / 1.6));
    const r0 = Math.max(0, Math.floor(y0 / FLAT / CELL) - 1), r1 = Math.min(N - 1, Math.ceil((y1 + 170 * RISE) / FLAT / CELL) + 1);
    gl.bindVertexArray(ground.vao);
    if (r1 > r0) gl.drawElements(gl.TRIANGLES, (r1 - r0) * (N - 1) * 6, gl.UNSIGNED_INT, r0 * (N - 1) * 24);
    gl.bindVertexArray(null);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // On the grass
    expose();
    for (const p of L.props) if (p.kind === 'mat') { const y = Y(p.y, p.z); if (seen(p.x, y, 220)) put('table', 0, p.kind, p.x, y); }
    const puddles = [];
    for (const z of run.zones) {
      const y = Y(z.y, L.height(z.x, z.y));
      if (!seen(z.x, y, 90)) continue;
      const a = Math.min(1, z.life * 2.2) * (z.kind === 'syrup' ? Math.min(loud(1, 0.45), Math.max(0.42, Math.min(1, 66 / z.r))) : 1); // the wider it spreads the thinner it is, or it would be all there is to see
      if (z.kind === 'syrup') puddles.push([z.x, y, z.r * 1.32 * (z.x * 7 & 1 ? -1 : 1), z.r * 1.32 * FLAT * (z.y * 5 & 1 ? -1 : 1), a]);
      else if (z.kind === 'rot') { const wide = z.r * 1.3; mark(MARK.rot, z.x, y, wide * (z.x * 7 & 1 ? -1 : 1), wide * FLAT, rgba(a, a, a, a)); }
      else if (z.kind === 'breath') lights.push(z.x + Math.cos(z.a) * z.r * 0.5, y + Math.sin(z.a) * z.r * 0.4, z.r * 1.7, 0.55 * a, 0.16 * a, 0.03 * a);
      else if (!(z.warn > 0)) { daub('soft', z.x, y, z.r * 1.35, z.r * 1.35 * FLAT, z.wide ? rgba(0.9, 0.24, 0.03, 0.17 * a) : rgba(0.12, 0.02, 0.02, 0.6 * a), z.wide ? 0.7 : 0); lights.push(z.x, y, z.r * 3, (z.wide ? 0.16 : 0.42) * a, (z.wide ? 0.05 : 0.17) * a, 0.02 * a); }
    }
    // However much of it there is, it never takes the ground away: past a fifth of the screen it thins out.
    const spreads = puddles.reduce((n, p) => n + Math.abs(p[2] * p[3]) * 2.6, 0) / (hw * hh * 4), thin_ = spreads > 0.2 ? Math.max(0.45, Math.sqrt(0.2 / spreads)) : 1;
    for (const p of puddles) p[4] *= thin_;
    // Every rim first, then every face: a trail of syrup is one long pool, not a stack of plates.
    for (const [x, y, w, t, a] of puddles) mark(MARK.syrup, x, y + 2.5, w * 1.045, t * 1.05, rgba(0.36 * a, 0.24 * a, 0.14 * a, 0.8 * a));
    for (const [x, y, w, t, a] of puddles) mark(MARK.syrup, x, y, w, t, rgba(a, a, a, a));
    for (const [x, y, w, t, a] of puddles) { const u = Math.abs(w), v = Math.abs(t); daub('soft', x, y, u * 0.86, v * 0.82, rgba(1, 0.60, 0.12, 0.30 * a), 0.9); daub('soft', x - u * 0.26, y - v * 0.34, u * 0.34, v * 0.17, rgba(1, 0.90, 0.62, 0.55 * a), 0.9); }
    road(view, tex, seen, true);
    for (const f of leads) if (f.kind === 'gloom' && !f.dead) hollow(f);
    for (const m of marks) ring(m);
    for (const b of blows) if (b.lie) strike(b);
    pitch(h);
    stance(h);
    trail(h);
    // Shadows
    lords.watch(run.boss);
    if (run.boss && !run.boss.dead) lords.fall(run, run.boss, clock);
    for (const f of run.foes) { const y = Y(f.y, L.height(f.x, f.y)); if (!seen(f.x, y, 60)) continue; if (f.lord) { lords.shade(run, f, y); continue; } const r = f.r * (f.kind === 'wisp' ? 0.9 : 1.32); daub('soft', f.x + 3, y + 2, r, r * 0.66, rgba(0.01, 0.03, 0.05, f.boss ? 0.8 : 0.72)); }
    for (const s of run.orbs) { const y = Y(s.y, L.height(s.x, s.y)); if (seen(s.x, y, 12)) daub('soft', s.x, y + 1, 8, 5, rgba(0.01, 0.03, 0.05, 0.6)); }
    const gz = L.height(h.x, h.y), lift = h.z - gz, hs = h.kind === 'haetae' ? 0.58 + 0.42 * h.body : 1;
    { const w = (26 - Math.min(12, lift * 0.07)) * hs; daub('soft', h.x + lift * 0.25, Y(h.y, gz) + 2 + lift * 0.1, w, w * 0.66, rgba(0.01, 0.03, 0.05, 0.85 - Math.min(0.45, lift * 0.003))); }
    if (lift < 6) daub('disc', h.x, Y(h.y, gz) + 2, 25 * hs, 25 * hs * FLAT, rgba(1, 0.96, 0.86, 0.34), 0.1); daub('thin', h.x, Y(h.y, gz) + 2, 29, 29 * FLAT, rgba(1, 0.96, 0.86, h.kind === 'dokkaebi' ? 0 : 0.95), 0.4);
    if (h.kind === 'dokkaebi') gauge(h, gz, h.vigor, h.vigor >= 1 ? '#ffffff' : '#ffd23f');
    else if (h.kind === 'reaper') gauge(h, gz, Math.min(1, (run.lines || 0) / Math.round(PAGE * run.arms[0].size)), '#dfe6ff');
    else if (h.kind === 'fox') gauge(h, gz, Math.min(1, run.foes.reduce((n, f) => n + (f.ally > 0), 0) / followers(run)), '#8fdcff');
    else if (h.kind === 'rabbit') for (let i = 0; i < h.jumps; i++) daub('spark', h.x - (h.jumps - 1) * 7 + i * 14, Y(h.y, gz) + 18, 8, 8, hex('#ffe9a0'), 0.8, clock * 2);

    // Standing things, far to near
    const list = [];
    for (const p of L.places) { if (p.kind === 'pass') continue; const y = Y(p.lamp.y, p.lamp.z); if (seen(p.lamp.x, y, 100)) list.push([p.lamp.y, 8, p, y]); }
    for (const p of L.props) { if (p.kind === 'mat' || p.kind === 'crocks' && p.used) continue; const y = Y(p.y, p.z); if (seen(p.x, y, 240)) list.push([p.kind === 'dolmen' && p.used ? -1 : p.y, 0, p, y]); }
    for (const f of run.foes) { const y = Y(f.y, L.height(f.x, f.y)); if (seen(f.x, y, f.lord ? 340 : 90)) list.push([f.y + (f.lord ? lords.above(f) : f.chief ? over(f) : 0), f.lord ? 10 : 1, f, y]); }
    for (const s of run.orbs) { const y = Y(s.y, L.height(s.x, s.y)); if (seen(s.x, y, 12)) list.push([s.y, 2, s, y]); }
    for (const s of run.coins) { const y = Y(s.y, L.height(s.x, s.y)); if (seen(s.x, y, 12)) list.push([s.y, 3, s, y]); }
    for (const s of run.treats) { const y = Y(s.y, L.height(s.x, s.y)); if (seen(s.x, y, 40)) list.push([s.y, 4, s, y]); }
    for (const s of run.shots) { const y = Y(s.y, L.height(s.x, s.y) + 16 + (s.lob ? Math.sin(Math.min(1, s.age / s.life) * Math.PI) * 130 : 0)); if (seen(s.x, y, 40)) list.push([s.y, 5, s, y]); }
    list.push([h.y, 7, h, Y(h.y, h.z)]);
    // The millstone rolls round whoever stands still with it.
    if (run.relics.quern && run.stood > 0.05) { const a = clock * 4.2, r = 78 * run.stat.size * run.wide * run.stood, x = h.x + Math.cos(a) * r, yy = h.y + Math.sin(a) * r; list.push([yy, 9, {x, a, k: run.stood}, Y(yy, L.height(x, yy))]); }
    list.sort((a, b) => a[0] - b[0]);
    for (const [, kind, o, y] of list) KINDS[kind](o, y);
    for (const b of bits) if (!b.light) mote(b);
    q.flush(view, tex);

    // Night: everything so far is multiplied by the lamp picture.
    gl.bindFramebuffer(gl.FRAMEBUFFER, glow.f);
    gl.viewport(0, 0, glow.w, glow.h);
    const old = run.won ? 0 : Math.min(1, late(run) * 10), dusk = Math.min(1.2, run.t / NIGHT), [sr, sg, sb] = AIR[run.town].sky, wet = wetness;
    gl.clearColor(sr - 0.03 * dusk + 0.02 * old - 0.10 * wet, sg - 0.04 * dusk - 0.14 * old - 0.02 * wet, sb - 0.03 * dusk - 0.12 * old + 0.06 * wet, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.blendFunc(gl.ONE, gl.ONE);
    const lit = (x, y, r, R_, G, B) => daub('soft', x, y, r, r * 0.84, rgba(Math.min(1, R_), Math.min(1, G), Math.min(1, B), 1), 1);
    { const o = holds() ? run.stood : 0; lit(h.x, Y(h.y, h.z) - 10, 400 + o * 130, 0.27 + o * 0.12, 0.22 + o * 0.08, 0.13); }
    if (h.kind === 'dokkaebi') lit(h.x, Y(h.y, h.z) - 20, 120, 0.16, 0.15, 0.12);
    for (const p of L.props) {
      const y = Y(p.y, p.z);
      if (!seen(p.x, y, 420)) continue;
      if (p.kind === 'house') lit(p.x - 10, y + 6, 260, 0.44, 0.27, 0.10);
      else if (p.kind === 'ginkgo') lit(p.x, y - 60, 260, 0.13, 0.09, 0.0);
      else if (p.kind === 'lantern') lit(p.x, y - 90, 380 + 16 * Math.sin(clock * 9 + p.x) + 10 * Math.sin(clock * 23), 0.52, 0.32, 0.12);
      else if (p.kind === 'tavern') lit(p.x - 8, y + 16, 290, 0.46, 0.28, 0.10);
      else if (p.kind === 'stonelamp') lit(p.x, y - 40, 250 + 10 * Math.sin(clock * 8 + p.x), 0.40, 0.26, 0.11);
      else if (p.kind === 'beaconfire') lit(p.x, y - 50, 330 + 22 * Math.sin(clock * 10 + p.x), 0.50, 0.22, 0.06);
      else if (p.kind === 'pagoda') lit(p.x, y - 30, 190, 0.22, 0.17, 0.08);
      else if (p.kind === 'boat') lit(p.x - 60, y - 26, 190, 0.30, 0.20, 0.08);
      else if (p.kind === 'deadtree') lit(p.x, y - 40, 150, 0.14, 0.07, 0.04);
      else if (p.kind === 'pass') lit(p.x, y - 40, 420, 0.52, 0.40, 0.20);
      else if (p.kind === 'foxbead') lit(p.x, y - 20, 230, 0.06, 0.30, 0.44);
      else if (p.kind === 'rollbook') lit(p.x, y - 20, 210, 0.26, 0.27, 0.34);
      else if (p.kind === 'grave') lit(p.x, y + 20, p.used ? 230 : 190, 0.04, 0.14, 0.34);
      else if (p.used) continue;
      else if (p.kind === 'sotdae') lit(p.x, y - p.perch * RISE, 170, 0.24, 0.24, 0.22);
      else if (p.kind === 'peddler') lit(p.x, y - 30, 270, 0.40, 0.20, 0.14);
      else if (p.kind === 'shrine') lit(p.x, y - 40, 260, 0.14, 0.26, 0.24);
      else if (p.kind === 'well') lit(p.x, y - 20, 210, 0.42, 0.03, 0.08);
      else if (p.kind === 'jar' || p.kind === 'mortar' || p.kind === 'toad' || p.kind === 'captive') lit(p.x, y - 20, 150, 0.22, 0.17, 0.08);
      else if (p.kind === 'dolmen') lit(p.x, y - 20, 330, 0.42, 0.14, 0.04);
    }
    // Lamps already lit stay lit: the more you have been about, the brighter the village.
    for (const p of L.places) if (p.lit && p.kind !== 'pass') { const y = Y(p.lamp.y, p.lamp.z); if (seen(p.lamp.x, y, 360)) { const up = Math.min(1, (run.t - p.lit) * 3); lit(p.lamp.x - 25, y - 50, (300 + 12 * Math.sin(clock * 9 + p.x)) * up, 0.46 * up, 0.27 * up, 0.10 * up); } }
    // Whoever rules the place is never lost in the dark.
    if (run.boss && !run.boss.dead) { const b = run.boss, w = 14 * Math.sin(clock * 9), [r, g, u] = GLOW[b.id]; b.parts.forEach((p, i) => { if (p.off || p.gone || i % 3 && !p.body) return; const y = Y(p.y, L.height(p.x, p.y)); if (seen(p.x, y, 300)) lit(p.x, y - 20, (p.body ? 460 : i ? 230 : 340) + w, r, g, u); }); }
    for (let i = 0; i < lights.length; i += 6) lit(lights[i], lights[i + 1], lights[i + 2], lights[i + 3], lights[i + 4], lights[i + 5]);
    for (const b of bits) if (b.lamp) { const c = parseInt(b.c.slice(1), 16), a = (1 - b.age / b.life) * loud(1, 0.4); lit(b.x, Y(b.y, b.z), b.r2 * 2.4, (c >> 16) / 255 * a * 0.42, (c >> 8 & 255) / 255 * a * 0.42, (c & 255) / 255 * a * 0.42); }
    q.flush(view, tex);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.blendFunc(gl.DST_COLOR, gl.SRC_COLOR);
    gl.useProgram(lamp.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, glow.t); gl.uniform1i(lamp.at.s, 0);
    // A blow reddens the picture for a moment, and less while a lord is up. Being nearly down is told at the very edge of the screen (.rim) and nowhere else:
    // that is when you most need to read what is red on the ground.
    gl.uniform3f(lamp.at.hurt, Math.min(0.95, hurt * (run.boss && !run.boss.dead ? 0.45 : 0.8)) * 0.62, 0, 0);
    gl.bindVertexArray(tri); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // Things that make their own light, then the numbers.
    for (const p of L.props) if (p.kind === 'beaconfire') { const y = Y(p.y, p.z); if (seen(p.x, y, 200)) { daub('core', p.x, y - 58, 80, 74, rgba(1, 0.52, 0.16, 0.5 + 0.07 * Math.sin(clock * 13 + p.x)), 1); fire(p.x, y - 42, 19, 27, p.x); fire(p.x - 9, y - 40, 11, 16, p.y); fire(p.x + 10, y - 40, 12, 18, p.x + 5); } }
      else if (p.kind === 'stonelamp') { const y = Y(p.y, p.z); if (seen(p.x, y, 120)) daub('core', p.x, y - 46, 42, 40, rgba(1, 0.66, 0.28, 0.5 + 0.06 * Math.sin(clock * 9 + p.x)), 1); }
      else if (p.kind === 'foxbead' && !p.used || p.kind === 'rollbook' && !p.used) { const y = Y(p.y, p.z), fox = p.kind === 'foxbead'; if (seen(p.x, y, 120)) { daub('core', p.x, y - 18, 58, 52, fox ? rgba(0.3, 0.8, 1, 0.6 + 0.2 * Math.sin(clock * 3)) : rgba(0.8, 0.85, 1, 0.4 + 0.15 * Math.sin(clock * 2)), 1); for (let i = 0; i < 3; i++) { const t = (clock * 0.5 + i / 3) % 1; daub('spark', p.x + Math.sin(clock * 2 + i * 2) * 20, y - 12 - 50 * t, 6, 6, fox ? rgba(0.6, 0.95, 1, Math.sin(t * 3.14)) : rgba(0.95, 0.96, 1, Math.sin(t * 3.14)), 0.9, clock * 3); } } }
      else if (p.kind === 'lantern') { const y = Y(p.y, p.z); if (seen(p.x, y, 200)) { const f = Math.sin(clock * 13 + p.x) * 0.08 + Math.sin(clock * 29) * 0.05, at = y - 1.14 * 64 * RISE - 1; daub('core', p.x, at, 58, 52, rgba(1, 0.60, 0.20, 0.55 + f), 1); daub('soft', p.x, at, 13, 9, rgba(1, 0.93, 0.70, 0.95), 0.8); } }
    for (const p of L.places) {
      if (p.lit && p.kind !== 'pass') { const y = Y(p.lamp.y, p.lamp.z); if (seen(p.lamp.x, y, 120)) { const f = Math.sin(clock * 13 + p.x) * 0.07; daub('core', p.lamp.x - 25, y - 66, 50, 46, rgba(1, 0.56, 0.18, 0.46 + f), 1); daub('soft', p.lamp.x - 25, y - 66, 10, 9, rgba(1, 0.92, 0.70, 0.8), 0.8); } }
      if (p.kind === 'sotdae' && !p.used) { const y = Y(p.y, p.z) - p.perch * RISE; if (seen(p.x, y, 120)) { daub('core', p.x, y, 44, 44, rgba(1, 0.95, 0.75, 0.40 + 0.12 * Math.sin(clock * 3)), 1); daub('spark', p.x + 12 * Math.cos(clock * 1.7), y + 9 * Math.sin(clock * 2.3), 8, 8, rgba(1, 1, 0.9, 0.9), 1, clock * 2); } }
      if (p.kind === 'grave') { const y = Y(p.y, p.z), n = p.used ? 1 : 3; if (seen(p.x, y, 160)) for (let i = 0; i < n; i++) { const a = clock * 0.7 + i * 2.1, x = p.x + Math.cos(a) * 74, yy = y - 20 + Math.sin(a) * 26 - 8 * Math.sin(clock * 2 + i); daub('soft', x, yy, 22, 22, rgba(0.25, 0.6, 1, 0.6), 1); daub('soft', x, yy, 6, 7, rgba(0.85, 0.97, 1, 0.95), 0.9); } }
    }
    for (const e of run.embers) swing(e, h);
    // Fires that touch are one fire: the first of them in each patch of ground burns tall, and the others only feed it.
    hearths.clear();
    for (const z of run.zones) if (z.kind === 'fire') { const y = Y(z.y, L.height(z.x, z.y)); if (!seen(z.x, y, 60)) continue; const at = z.wide ? -1 : Math.round(z.x / 30) * 1000 + Math.round(z.y / 30); if (z.wide || !hearths.has(at)) { hearths.add(at); if (!aflame(z)) flames(z, y); } }
    // Nor does anything of yours burn on a lord: whatever flames there are his.
    for (const f of run.foes) if (f.burn > 0 && !f.lord && (thick < 0.45 || f.big || f.id % 3 === 0)) { const y = Y(f.y, L.height(f.x, f.y)); if (seen(f.x, y, 30)) fire(f.x, y + 3, f.r * 0.92 * meek, f.r * 1.3 * meek, f.id, mine); }
    if (run.spree > 0 || run.boon > 0) { daub('core', h.x, Y(h.y, h.z) - 26, 78 + 6 * Math.sin(clock * 9), 74, rgba(1, 0.82, 0.32, 0.5), 0.9); for (let i = 0; i < 6; i++) { const t = (clock * 1.3 + i / 6) % 1; daub('spark', h.x + Math.cos(i * 1.05 + clock) * 26, Y(h.y, h.z) - 60 * t, 6, 6, rgba(1, 0.92, 0.5, Math.sin(t * 3.14)), 0.9, clock * 4); } }
    if (h.kind === 'dokkaebi' && h.vigor > 0.75) daub('core', h.x, Y(h.y, h.z) - 26, 46 + 5 * Math.sin(clock * 24), 46, rgba(1, 0.74, 0.26, (h.vigor - 0.75) * 0.9), 0.7);
    for (const b of bits) if (b.light && b.a) mote(b);
    air();
    for (const b of blows) if (!b.lie) strike(b);
    for (const m of marks) if (m.dab || m.hang) ring(m, 0.35);
    if (h.kind === 'sangmo') { trail(h, 0.5); whirl(h); }
    if (h.kind === 'rabbit') rain();
    if (h.kind === 'haetae' && settled > 0.05) { const r = stoneyard(run) * 1.03, y = Y(h.y, gz) + 2; for (let i = 0; i < 2; i++) { const p = (clock * 0.7 + i * 0.5) % 1; daub('ring', h.x, y, r * p, r * p * FLAT, rgba(0.45, 1, 0.86, 0.7 * (1 - p) * settled), 0.6); } daub('thin', h.x, y, r * 1.03, r * 1.03 * FLAT, rgba(0.50, 1, 0.88, 0.6 * settled), 0.5); }
    // On the run only the rim of it goes with him: how far they turn as he passes.
    if (h.kind === 'haetae' && stride > 0.05) { const r = stoneyard(run) * 1.03, y = Y(h.y, gz) + 2; daub('thin', h.x, y, r, r * FLAT, rgba(0.50, 1, 0.88, 0.34 * stride), 0.5); }
    for (const n of nums) number(n);
    // What is about to hurt you, you, then what is already in the air: always on top, whatever is going on underneath.
    road(view, tex, seen, false);
    crests(seen);
    warnings(seen);
    for (const [s, y] of heat) if (s.shape !== 'noose') bed(s.x + Math.cos(s.a) * s.r * 0.5, y + Math.sin(s.a) * s.r * 0.5 * FLAT, s.r * 0.55, s.r * 0.5, 0.5);
    if (heat.length) { q.flush(view, tex); for (const [s, y, k] of heat) if (s.kind === 'breath') { danger.burn(view, s, y, still ? 0 : clock); lords.breath(run, s, y, clock); } else danger.draw(view, s, y, k, still ? 0 : clock); }
    for (const [s, y, k] of heat) if (s.shape === 'noose') leave(s, y, k);
    ghost?.();
    for (const s of run.signs) if (s.thrown) (s.rock ? lob : gout)(s);
    if (wetness > 0.02) shower();
    q.flush(view, tex);
    age(dt);
  }

  let ghost = null;
  // How far each standing thing reaches up, and how wide it is up there, so that you are never lost behind one.
  const TALL = {house: [170], spring: [80], scarecrow: [110], peddler: [160], mortar: [110], dolmen: [150], lantern: [110], jar: [80], well: [120], shrine: [260], ginkgo: [270], jangseung: [130], tavern: [170], stall: [150], bamboo: [190], pagoda: [177], stonelamp: [96], boat: [70, 100], willow: [220, 110], totem: [100], rampart: [84, 52], banner: [130, 50], deadtree: [200, 80], beaconfire: [120], gatehouse: [220, 130], captive: [120], pass: [120, 100], reedbed: [110, 70], silvergrass: [90, 60]};
  // Nor is a leader, nor the ground it is about to strike. Every shape is taken as a few rounds: x, y and how far.
  const bare = [], hot = [], leads = [];
  const cone = (to, s) => to.push(s.x + Math.cos(s.a) * s.r * 0.6, s.y + Math.sin(s.a) * s.r * 0.6, s.r * 0.5);
  const spread = (to, s, from, step, k) => { if (s.shape === 'road') for (let d = from; d < s.l; d += step) to.push(s.x + Math.cos(s.a) * d, s.y + Math.sin(s.a) * d, s.w / 2); else if (s.shape === 'fan') cone(to, s); else to.push(s.x, s.y, s.r * k); };
  function expose() {
    bare.length = hot.length = leads.length = 0;
    for (const s of run.signs) if (!s.soft) { spread(hot, s, s.w / 2, s.w, 1); spread(bare, s, 40, 90, 0.8); }
    for (const f of run.foes) if (f.chief || f.lord && !f.off) bare.push(f.x, f.y, f.r);
    for (const f of run.foes) if (f.chief) leads.push(f);
    for (const z of run.zones) if (z.foul && z.fan) cone(bare, z); else if (z.kind === 'scorch') hot.push(z.x, z.y, z.r);
    bare.push(run.hero.x, run.hero.y, 0);
  }
  const hidden = (p, tall, wide) => { for (let i = 0; i < bare.length; i += 3) if (bare[i + 1] - bare[i + 2] < p.y && bare[i + 1] + bare[i + 2] > p.y - tall / FLAT && Math.abs(bare[i] - p.x) < wide + bare[i + 2] * 0.6) return true; return false; };
  // A leader stands in front of the small ones that press up to its feet, but never in front of you.
  const over = f => { const h = run.hero, d = h.y - f.y; return d > 0 && d < 46 && Math.abs(h.x - f.x) < f.r + 40 ? d - 0.1 : 46; };
  const covers = f => { const h = run.hero, d = f.y - h.y; return d > -8 && d * FLAT < f.r * 3 && Math.abs(h.x - f.x) < f.r + 20; };
  // And whoever crowds round it is sunk in its shadow, so that its outline is always whole.
  const shaded = f => { let k = 1; for (const c of leads) k = Math.min(k, Math.hypot(f.x - c.x, (f.y - c.y) * 1.2) / (c.r * 3.2)); return k >= 1 ? 1 : 0.42 + 0.58 * Math.max(0, k * 2 - 1); };
  // The leaders are drawn larger than the round they are hit in: they have to stand out of a crowd, and a near miss should be a miss.
  const LOOM = {brute: 0.26, gloom: 0.26, bulga: 0.22, yagwang: 0.12};
  const SWAY = {bamboo: 0.018, willow: 0.012, reedbed: 0.03, silvergrass: 0.034, banner: 0.02};
  const KINDS = [
    (p, y) => {
      const wait = p.stay ? 1 + Math.sin(clock * 34) * 0.02 : 1;
      let name = p.kind;
      if (p.used) name = {jar: 'jar-open', dolmen: 'dolmen-open', grave: 'grave-open'}[p.kind] || p.kind;
      const [tall, wide = (p.r || 40) + 30] = TALL[p.kind] || [0];
      p.fade = (p.fade ?? 1) + ((p.kind === 'dolmen' && p.used ? 1 : tall && hidden(p, tall, wide) ? 0.4 : 1) - (p.fade ?? 1)) * 0.12;
      const spent = p.used && (p.kind === 'shrine' || p.kind === 'mortar' || p.kind === 'well') ? 0.62 : 1, pit = p.kind === 'dolmen' && p.used; // the embers down there have gone out: red on the ground means one thing only
      put('table', 0, name, p.x, y, p.k || 1, {sx: wait, sy: 2 - wait, c: pit ? rgba(0.32, 0.38, 0.42, p.fade) : rgba(spent, spent, spent, p.fade), flip: p.flip && p.kind !== 'rampart' && p.kind !== 'pass', turn: SWAY[p.kind] ? Math.sin(clock * 0.9 + p.x * 0.01) * SWAY[p.kind] : 0});
      if (p.kind === 'pass') gate(p, y);
      if (p.kind === 'sotdae' && run.foes.some(f => f.kind === 'yagwang')) put('table', 0, 'b/strainer', p.x + 24, y - 74, 0.8, {turn: Math.sin(clock * 1.9 + p.x) * 0.1});
      if (p.kind === 'sotdae' && !p.used) { const a = Math.sin(clock * 1.6 + p.x) * 0.10, top = y - 132, at = y - p.perch * RISE, l = at - top; daub('white', p.x + Math.sin(a) * l * -0.5, (top + at) / 2 - 6, 0.9, Math.max(4, l / 2), rgba(0.80, 0.66, 0.42), 0, a); put('table', 0, 'b/fortune', p.x - Math.sin(a) * l, at + 4, 0.92, {turn: a, glow: 0.2}); }
    },
    (f, y) => {
      const a = f.stone > 0 ? f.look_ ?? 1.57 : (f.look_ = Math.atan2(f.vy, f.vx || 0.001)), o = Math.round(((a / Math.PI * 180) + 360 - 90) / 45) % 8, d = o <= 4 ? o : 8 - o, flip = o > 0 && o < 4;
      const odd = f.big ? 0.5 : f.id * 0.618 % 1, step = f.stone > 0 ? 0 : f.age * (0.85 + odd * 0.3) + odd * 5, loom = 1 + (LOOM[f.kind] ?? 0) * FOES[f.kind].r / f.r, k = (f.kind === 'crowd' || f.kind === 'wisp' ? 0.82 : 0.94 * loom) * f.r / FOES[f.kind].r * (0.88 + odd * 0.24);
      let frame = 0, sx = 1, sy = 1, up = 0;
      if (f.kind === 'crowd' && f.look) { const b = Math.sin(step * 4); up = 5 + b * 3; frame = f.look * 2 + (step * 3 & 1); }
      else if (f.kind === 'crowd') { const b = Math.abs(Math.sin(step * 7)); up = b * 6; sx = 1.09 - b * 0.12; sy = 0.9 + b * 0.15; frame = f.look * 2 + (step * 4 & 1); }
      else if (f.kind === 'wisp') up = 26 + 5 * Math.sin(step * 6);
      else if (f.kind === 'brute') { frame = f.state === 'aim' ? 0 : (step * (f.state === 'rush' ? 16 : 7) | 0) % 4; if (f.state === 'aim') { sx = 1.08; sy = 0.9; } }
      else if (f.kind === 'gloom') { const b = Math.abs(Math.sin(step * 4)); frame = (step * 5 | 0) % 4; sy = 0.93 + b * 0.1; sx = 1.06 - b * 0.08; up = b * 5; }
      else if (f.kind === 'bulga') { frame = f.state === 'eat' || f.state === 'aim' ? 0 : (step * 6 | 0) % 4; if (f.state === 'eat') { const b = Math.abs(Math.sin(clock * 11)); sy = 0.94 + b * 0.08; sx = 1.05 - b * 0.06; } if (f.state === 'aim') { sx = 1.10; sy = 0.92; } }
      else if (f.kind === 'yagwang') { frame = f.state === 'count' ? 0 : (step * 13 | 0) % 4; up = f.state === 'count' ? 0 : Math.abs(Math.sin(step * 13)) * 7; }
      else if (f.kind === 'drowned') { frame = (step * 2.3 | 0) & 1; sy = 1 - (f.puff || 0) * 0.22; sx = 1 + (f.puff || 0) * 0.2; }
      // Whoever is close stands in the light you carry: full in colour, with a warm edge. The rest are a cold mass behind them, and you can see where one ends and the other begins.
      const by = f.big ? 1 : Math.max(0, Math.min(1, (270 - Math.hypot(f.x - run.hero.x, f.y - run.hero.y)) / 170)), yours = f.ally > 0, t = (1 - thick * 0.52 * (1 - by)) * (f.big ? 1 : shaded(f) * (run.boss ? 1 - 0.26 * tame : 1)), veil = f.chief ? f.veil = (f.veil ?? 1) + ((covers(f) ? 0.42 : 1) - (f.veil ?? 1)) * 0.2 : 1, c = yours ? rgba(1, 0.80, 0.90) : f.stone > 0 ? rgba(0.45, 0.55, 0.56, veil) : f.frost > 0 ? rgba(0.58 * t, 0.86 * t, Math.min(1, 1.15 * t), veil) : f.slow > 0 ? rgba(0.92 * t, 0.85 * t, 0.68 * t, veil) : rgba(t * 0.96, t * 0.98, Math.min(1, t * 1.06), veil);
      if (yours) { daub('soft', f.x, y, f.r * 1.7, f.r * 1.7 * FLAT, rgba(1, 0.40, 0.66, 0.40), 0.5); daub('thin', f.x, y, f.r * 1.3, f.r * 1.3 * FLAT, rgba(1, 0.74, 0.88), 0.4); }
      if (f.elite) daub('thin', f.x, y, f.r * 1.5 * loom, f.r * 1.5 * loom * FLAT, rgba(1, 0.80, 0.25, 0.95), 0.4);
      if (f.elite && f.soft > 1) { const p = (clock * 1.8) % 1; daub('disc', f.x, y, f.r * 1.46, f.r * 1.46 * FLAT, rgba(1, 0.86, 0.36, 0.22 + 0.10 * Math.sin(clock * 12)), 0.6); daub('thin', f.x, y, f.r * (1.5 + p * 0.7), f.r * (1.5 + p * 0.7) * FLAT, rgba(1, 0.92, 0.55, 1 - p), 0.7); }
      if (f.kind === 'wisp') { frame = clock * 9 + f.id & 1; daub('soft', f.x, y - up - 10, 34 * k, 34 * k, rgba(0.42, 0.30, 1, 0.42), 1); }  // a cold flame with a skull in it
      put('table', 0, `${f.kind}/${frame}-${d}`, f.x - 0.5, y - up - (f.elite || yours ? 1.9 : 1.15), k, {sx, sy, flip, c: yours ? rgba(1, 0.56, 0.76) : f.elite ? rgba(1, 0.80, 0.30, 0.9 * veil) : rgba(0.56 + 0.44 * by, 0.78 + 0.08 * by, 0.98 - 0.36 * by, 0.46 - thick * 0.18 * (1 - by) + by * (0.30 + thick * 0.16)), flash: 1});
      put('table', 0, `${f.kind}/${frame}-${d}`, f.x, y - up, k, {sx, sy, flip, c, flash: f.stone > 0 ? 0.24 : (f.big ? 0 : by * 0.07) + f.flash * (f.big ? 0.18 : 0.62 - thick * 0.42)}); // a leader is struck without a pause, and would have no face left
      // Beguiled: a rosy light over its head says whose side it is on now, and burns down with the time it has left. The crowd is blue and violet, and what hurts is crimson; nothing else is this colour.
      if (yours) { put('table', 0, `${f.kind}/${frame}-${d}`, f.x, y - up, k, {sx, sy, flip, c: rgba(1, 0.36, 0.66, 0.46), flash: 1}); const g = 11 + 7 * Math.min(1, f.ally / 5), top = y - up - f.r * 2.5 - 14; daub('core', f.x, top, g * 1.7, g * 1.7, rgba(1, 0.42, 0.68, 0.85), 1); for (let i = 0; i < 3; i++) daub('soft', f.x + Math.sin(clock * 9 + f.id + i) * i, top + g * (0.25 - 0.45 * i), g * (0.52 - 0.13 * i), g * (0.60 - 0.12 * i), i ? rgba(1, 0.80, 0.90) : rgba(1, 0.60, 0.80), 0.7); }
      if (f.tags > 0) for (let i = 0; i < Math.min(f.tags, 5); i++) put('table', 0, 'b/tag', f.x + (i - (Math.min(f.tags, 5) - 1) / 2) * (f.big ? 13 : 9), y - up - f.r * (f.big ? 2.7 : 2.3) - 8, f.big ? 0.95 : 0.72, {turn: Math.sin(clock * 5 + f.id + i) * 0.14});
      if (f.state === 'daze') for (let i = 0; i < 3; i++) { const a = clock * 5 + i * 2.1; daub('spark', f.x + Math.cos(a) * 26, y - f.r * 2.3 + Math.sin(a) * 9, 8, 8, rgba(1, 0.93, 0.5), 0.8, a); }
      if (f.elite && !f.chief && f.hp < f.max) { const w = f.r * 1.1, yy = y - Math.min(f.r, 46) * 2.6 * loom; daub('white', f.x, yy, w + 1.5, 3.5, rgba(0.1, 0.03, 0.06, 0.85)); daub('white', f.x - w + w * f.hp / f.max, yy, w * f.hp / f.max, 2, rgba(1, 0.80, 0.24)); }
    },
    (s, y) => { const pop = Math.min(1, (run.t - s.born) * 5), b = Math.sin(clock * 3 + s.x) * 1.5; daub('soft', s.x, y - 7 - b, 15, 15, hex(FIVE[bead(s)], 0.40 * pop), 1); put('table', 0, 'b/orb' + bead(s), s.x, y - 7 - b, (s.n > 9 ? 0.48 : s.n > 2 ? 0.37 : 0.28) * pop, {turn: Math.sin(clock * 2 + s.y) * 0.3, glow: 0.30, flash: Math.sin(clock * 3 + s.x * 0.7) > 0.96 ? 0.7 : 0.1}); },
    (s, y) => { const w = Math.cos(clock * 4 + s.x); put('table', 0, 'b/coin', s.x, y - 9, s.n > 1 ? 0.5 : 0.38, {sx: 0.35 + 0.65 * Math.abs(w), flash: Math.abs(w) > 0.96 ? 0.6 : 0}); },
    (s, y) => { const b = Math.sin(clock * 3.4) * 4; daub('soft', s.x, y, 24, 15, rgba(1, 0.85, 0.4, 0.4), 1);
      if (s.kind === 'mask') { daub('core', s.x, y - 30 - b, 78, 78, rgba(1, 0.86, 0.45, 0.6), 1); for (let i = 0; i < 4; i++) daub('spark', s.x + Math.cos(clock * 1.6 + i * 1.57) * 34, y - 30 - b + Math.sin(clock * 1.6 + i * 1.57) * 22, 8, 8, rgba(1, 0.96, 0.75), 0.9, clock * 3); put('table', 0, 'm/choraengi-0', s.x, y - 26 - b, 1.55, {turn: Math.sin(clock * 2) * 0.12, glow: 0.12}); return; } put('table', 0, s.kind === 'box' || s.kind === 'fine' ? 'jar' : {firework: 'b/cracker'}[s.kind] || 'b/' + s.kind, s.x, y - 9 - b, s.kind === 'box' ? 0.72 : s.kind === 'fine' ? 0.86 : 0.8, s.kind === 'fine' ? {c: rgba(0.62, 0.86, 1)} : {}); if (s.kind === 'fine') daub('core', s.x, y - 24 - b, 58, 58, rgba(0.3, 0.7, 1, 0.5), 1); },
    (s, y) => {
      const a = Math.atan2(s.vy * FLAT, s.vx), k = s.r / 10, T = clock * 9 + s.spin, dim = 0xffffffff;
      if (s.kind === 'spark') { const g = Math.min(1, 0.5 + s.age * 5) * Math.min(1, (s.life - s.age) * 6); cut('star', 1, s.x, y, k * 14 * g, k * 14 * g, hex('#ffe9a8'), s.spin + s.age * 5); }
      else if (s.kind === 'chip') put('table', 0, 'b/chip', s.x, y, k * 0.50, {turn: a, c: dim, flash: 0.1});
      else if (s.kind === 'shard') put('table', 0, 'b/shard', s.x, y, k * 0.42, {turn: T, c: rgba(...STONE)});
      else if (s.kind === 'coin') put('table', 0, 'b/coin', s.x, y, k * 0.42, {turn: T, sx: 0.4 + 0.6 * Math.abs(Math.cos(T)), flash: 0.2});
      else if (s.kind === 'cake') put('table', 0, 'b/cake', s.x, y, k * 0.40, {turn: T, c: dim});
      // A brush mark: long and thin, drying as it goes, and under your own weapon rather than over it.
      else if (s.kind === 'ink') cut('ink', Math.abs(s.spin * 7 | 0) % FRAMES, s.x, y, k * 25, k * 13, soften(dim, (1 - (s.age / s.life) ** 3) * (0.95 - 0.35 * din) * meek), a);
      else if (s.kind === 'jegi') put('table', 0, 'b/flyer', s.x, y - Math.abs(Math.sin(s.age * 14)) * 9, k * 0.66, {turn: a, c: dim});
      else if (s.kind === 'kite') { const v = [{x: s.x, y: s.y}, {x: run.hero.x, y: run.hero.y}]; strand(v, 0.7, rgba(1, 1, 1, 0.30), 0.3, 18); put('table', 0, 'b/kitelet', s.x, y - 8, Math.min(0.62 - 0.16 * din, k * 0.36), {turn: Math.sin(clock * 9 + s.spin) * 0.25 + (s.vx > 0 ? 0.3 : -0.3), sx: 0.93 + 0.07 * Math.sin(clock * 7 + s.spin), c: soften(dim, 1 - 0.2 * din)}); }
      else if (s.kind === 'orb') { daub('soft', s.x, y, 15, 13, hex(FIVE[1], 0.5), 1); put('table', 0, 'b/orb1', s.x, y, 0.42, {glow: 0.4}); }
      // A paper soul, hurrying off after the living.
      else if (s.kind === 'soul') { daub('soft', s.x, y - 6, 24, 24, rgba(0.35, 0.66, 1, 0.55), 1); put('table', 0, 'b/soul', s.x, y - 6 + Math.sin(s.age * 11 + s.spin) * 4, 0.52, {turn: Math.sin(s.age * 9) * 0.24 + (s.vx > 0 ? 0.16 : -0.16), flip: s.vx < 0, glow: 0.35}); }
      // A small bead with a long blue fire behind it. The reach is told by the fire; the glass itself never piles up into a white heap.
      else if (s.kind === 'bead') { const g = Math.min(26, k * 15), v = loud(1, 0.45) * (1 - 0.3 * din), few = beads++ < 7 ? 1 : 0.6; daub('soft', s.x, y - 6, g * 2, g * 1.7, rgba(0.10 * v, 0.36 * v, 0.70 * v, 0.45 * v * few), 1); cut('wisp', (clock * 18 + s.spin * 9 | 0) % FRAMES, s.x - Math.cos(a) * g * 1.25, y - 6 - Math.sin(a) * g * 1.25, g * 1.15, g * 2.1 * few, soften(dim, 0.95 * few), a - Math.PI / 2); put('table', 0, 'b/bead', s.x, y - 6, Math.min(0.9, k * 0.7) * (few < 1 ? 0.7 : 1), {turn: clock * 5, glow: 0.12}); }
      else if (s.kind === 'syrup') put('table', 0, 'b/drip', s.x, y, 0.75, {turn: T, c: dim});
    },
    () => {},
    (o, y) => {
      const h = run.hero, d = ((Math.round(h.face / (Math.PI / 4)) % 8) + 8) % 8, stride = run.tally.dist / 78;
      const frame = slam > 0 ? 8 : h.air ? 6 : h.slide || h.onLeaves && h.v > RUN * 1.4 ? 7 : h.v > 26 ? Math.floor((stride % 1) * 6) : 0;
      const s = 1.17 * (run.arms[0].big ? 1.2 : 1) * (h.kind === 'haetae' ? 0.62 + 0.38 * h.body : 1), sq = stretch * 0.16, blink = h.safe > 0 && h.safe < 0.6 && (clock * 14 & 1) ? 0.2 : 0, shakes = h.kind === 'dokkaebi' && h.vigor > 0.7 ? Math.sin(clock * 70) * (h.vigor - 0.6) * 3.4 : 0;
      if (h.v > RUN * 1.35 && !still) for (let i = 1; i < 4; i++) put(heroKind, 1, `${frame}-${d}`, h.x - h.vx * 0.022 * i, y - (-h.vy * 0.022 * i) * -FLAT, s, {c: rgba(1, 1, 1, 0.20 - i * 0.045), sx: 1 - sq, sy: 1 + sq});
      const lean = h.air && h.kind !== 'dokkaebi' ? h.vx * 0.0004 : 0, name = `${frame}-${d}`, x = h.x + shakes, pose = {sx: 1 - sq, sy: 1 + sq, turn: lean};
      // A dark halo, and lantern light along the upper edge only: all the way round it reads as a sticker.
      const thin = run.veil > 0 ? 0.86 : 1; // hidden from them, not from you: a cold edge says so
      ghost = () => {
        daub('soft', x, y - 26 * s, 58 * s, 56 * s, rgba(0.02, 0.05, 0.09, Math.max(0.72 * tame, 0.30 + thick * 0.40) * thin));
        for (let i = 0; i < 5; i++) put(heroKind, 1, name, x + Math.cos(3.3 + i * 0.68) * 1.15, y + 1 + Math.sin(3.3 + i * 0.68) * 1.25, s, {...pose, flash: 1, c: thin < 1 ? rgba(0.45, 0.85, 1, 0.55 + 0.2 * Math.sin(clock * 5)) : rgba(1, 0.90, 0.68, (h.kind === 'haetae' && h.body < 0.6 ? 0.2 : 0.30) + 0.42 * tame)});   // and brighter with a lord near, whose colours are all fire
        put(heroKind, 1, name, x, y + 1, s, {...pose, flash: hurt > 0.7 ? 0 : blink, c: hurt > 0.7 ? rgba(1, 0.40, 0.34, thin) : rgba(1, 1, 1, thin)});
        if (h.kind === 'dokkaebi') kindle(h, name, x, y + 1, s);
        if (run.tals.length) masks(h, name, d, x, y + 1, s, lean, thin);
      };
    },
    (p, y) => { const since = p.lit ? run.t - p.lit : 9, k = since < 0.4 ? 1 + Math.sin(since / 0.4 * Math.PI) * 0.16 : 1; put('table', 0, p.lit ? 'beacon-lit' : 'beacon', p.lamp.x, y, 1, {sx: 2 - k, sy: k, flash: since < 0.25 ? 0.5 : 0, turn: Math.sin(clock * 1.3 + p.x) * 0.012}); },
    (o, y) => { daub('soft', o.x, y + 2, 34 * o.k, 15 * o.k, rgba(0.02, 0.03, 0.05, 0.6)); put('table', 0, 'b/quern', o.x, y - 17, 0.84 * o.k, {turn: Math.sin(o.a * 3) * 0.07, flash: 0.04}); },
    (f, y) => lords.body(run, f, y, clock),
  ];
  // The last mask is pushed up to the side of the head, the way a dancer wears it between dances, so that the face is still the hero's own. The ones before it hang small from the belt.
  // The club catches as his spirits rise, and once they are full it burns until it comes down.
  function kindle(h, name, x, y, s) {
    const at = S.dokkaebi.k?.[name], g = Math.max(0, (h.vigor - 0.45) / 0.55), full = h.vigor >= 1;
    if (!at || g <= 0) return;
    const cx = x + at[0] * s, cy = y + at[1] * s, w = full ? 1.25 : 0.35 + 0.4 * g;
    daub('core', cx, cy, 44 * w, 44 * w, rgba(1, 0.70, 0.20, 0.35 + 0.45 * g), 1);
    for (const [dx, dy, k, n] of full ? [[-9, 9, 0.8, 1], [9, 8, 0.9, 2], [0, 12, 1.25, 3]] : [[0, 10, 1, 3]]) fire(cx + dx, cy + dy, 13 * w * k, 22 * w * k, n * 3.7);
    if (full && !still) for (let i = 0; i < 5; i++) { const t = (clock * 1.5 + i * 0.2) % 1; daub('spark', cx + Math.sin(i * 2.6 + clock * 3) * 15, cy - 14 - 44 * t, 6, 6, rgba(1, 0.90, 0.46, Math.sin(t * 3.14)), 0.95, clock * 5 + i); }
  }
  const FACE = [[2], [1], [0], [1, true], [2, true]], WIDE = {haetae: 1.15, rabbit: 0.92, sangmo: 0.80};
  function masks(h, name, d, x, y, s, lean, thin) {
    const {m = {}} = S[heroKind], at = m[name], n = run.tals.length, tone = tal => tal.gold ? rgba(1, 0.86, 0.42, thin) : rgba(1, 1, 1, thin), sway = Math.sin(clock * 8) * Math.min(1, h.v / RUN);
    for (let i = 0; i < n - 1; i++) put('table', 0, `m/${run.tals[i].id}-0`, x + (i ? 1 : -1) * (d > 4 ? 8 : 13) * s, y - 14 * s, 0.32 * s, {turn: (i ? 0.25 : -0.25) + sway * 0.12, c: tone(run.tals[i])});
    if (d > 4 || !at) return;
    const tal = run.tals[n - 1], [v, flip] = FACE[d], side = d < 2 ? -1 : 1, w = WIDE[heroKind] || 1, c = Math.cos(lean), q = Math.sin(lean), [ax, ay] = [(at[0] + side * 13 * w) * s, (at[1] - 13 * w) * s];
    put('table', 0, `m/${tal.id}-${v}`, x + ax * c - ay * q, y + ax * q + ay * c, s * 0.74 * w, {flip, turn: lean + side * 0.42 + sway * 0.05, c: hurt > 0.7 ? rgba(1, 0.45, 0.38, thin) : tone(tal)});
    if (tal.gold && !still) daub('spark', x + ax + 9 * Math.cos(clock * 2.3), y + ay + 7 * Math.sin(clock * 3.1), 5, 5, rgba(1, 0.96, 0.7, 0.9), 0.9, clock * 4);
  }
  // The way on: a gate full of light, standing where nothing stood before.
  function gate(p, y) {
    const up = Math.min(1, (run.t - (run.beaten?.t ?? 0)) * 1.2), k = up * (0.8 + 0.2 * Math.sin(clock * 3));
    for (let i = 0; i < 5; i++) daub('soft', p.x, y - 44, 74 - i * 9, 66 - i * 6, rgba(1, 0.86 + i * 0.025, 0.55 + i * 0.08, 0.20 * k), 0.9);
    for (let i = 0; i < 12; i++) { const t = (clock * 0.55 + i * 0.618) % 1, x = p.x - 56 + (i * 0.377 % 1) * 112; daub('streak', x, y - 88 * t, 15, 1.7, rgba(1, 0.96, 0.78, 0.85 * Math.sin(t * Math.PI) * up), 0.9, -Math.PI / 2); }
    daub('soft', p.x, y + 3, 78, 24, rgba(1, 0.88, 0.55, 0.45 * k), 0.9);
  }
  // A can of embers leaves a long streak of fire, the way a slow camera sees it.
  function swing(e, h) {
    const z = run.land.height(h.x, h.y) + 20, dx = e.x - h.x, dy = e.y - h.y, back = Math.sign(dx * Math.sin(e.w) - dy * Math.cos(e.w)) || 1;
    for (let i = tame > 0.5 ? 2 : glut > 0.5 ? 3 : 5; i > 0; i--) { const a = -back * i * 0.15, c = Math.cos(a), t = Math.sin(a), g = (1 - i / 6.5) * meek; fire(h.x + dx * c - dy * t, Y(h.y + dx * t + dy * c, z) + e.r * 0.4, e.r * 0.8 * g, e.r * 1.1 * g, i, mine); }
    const y = Y(e.y, z), f = Math.sin(clock * 21 + e.x) * 0.12;
    fire(e.x, y + e.r * 0.5, e.r * 0.95 * meek, e.r * (1.35 + f) * meek, 9, mine);
  }
  // Four quarters make one ring, so it stays sharp however wide it opens.
  const FOUR = ['dokkaebi', 'haetae', 'rabbit', 'sangmo'], TWO = ['fox', 'reaper', 'rope'];
  function band(x, y, r, kind, a) { const d = FOUR.includes(kind) ? cell('ring', FOUR.indexOf(kind)) : cell('ring2', TWO.indexOf(kind)), c = rgba(1, 1, 1, a); for (const [i, j] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) q.add(3, x, y, 0, 0, i * r * 1.0159, j * r * 1.0159 * FLAT, 1, 0, d[0], d[1], d[2], d[3], c); }
  // The yard that opens round a hero who gains by holding still.
  const holds = () => run.arms[0].big || ['brazier', 'straw', 'post', 'quern', 'gamtu', 'rope'].some(k => run.relics[k]);
  function pitch(h) {
    const o = holds() ? run.stood : 0, y = Y(h.y, run.land.height(h.x, h.y)) + 2;
    if (run.heat > 0.12) daub('soft', h.x, y, 60 + run.heat * 70, (60 + run.heat * 70) * FLAT, rgba(1, 0.66, 0.20, run.heat * 0.15), 0.9);
    // What standing gave goes with you for a while, as a warmth underfoot that runs out.
    if (o < 0.9 && run.root > 0 && ['brazier', 'straw', 'post'].some(k => run.relics[k])) { const k = Math.min(1, 0.3 + run.root / 8), w = 30 + 36 * k; daub('soft', h.x, y, w, w * FLAT, rgba(1, 0.72, 0.30, 0.5 * k * (1 - o)), 0.8); }
    if (o < 0.02) return;
    const r = 148 * (1 - (1 - o) ** 3);
    daub('disc', h.x, y, r * 0.93, r * 0.93 * FLAT, rgba(1, 0.76, 0.36, 0.09 * o), 0.5);
    band(h.x, y, r * 1.03, run.cord > 0 ? 'rope' : h.kind, o);
  }
  // What burns you burns red. Your own is gold, and while a lord is up it is kept small.
  function flames(z, y) {
    if (z.kind === 'scorch') { const g = Math.min(1, z.life * 2); for (let i = 0; i < 3; i++) { const t = i * 2.5 + z.x, q = z.r * (i ? 0.55 : 0); fire(z.x + Math.cos(t) * q, y + Math.sin(t) * q * FLAT + 4, 15 * g, (20 + i % 2 * 7) * g, i + z.y, HIS); } return; }
    if (z.wide) { const g = Math.min(1, z.life * 4); for (let i = 0; i < 9; i++) { const t = i * 2.4 + z.x, q = z.r * (0.35 + 0.62 * ((i * 7) % 9) / 9); fire(z.x + Math.cos(t) * q, y + Math.sin(t) * q * FLAT + 4, 12 * g * meek, (17 + (i % 3) * 4) * g * meek, i, mine); } return; }
    small(z, y);
  }
  // Ground that still burns you: the same crimson as a warning, for as long as it does.
  function singe(z, y) { const g = Math.min(1, z.life * 2), pulse = still ? 0.9 : 0.8 + 0.2 * Math.sin(clock * 9 + z.x); mark(MARK.fill, z.x, y, z.r * 1.06, z.r * 1.06 * FLAT, rgba(0.8 * g, 0.8 * g, 0.8 * g, 0.8 * g)); mark(MARK.disc, z.x, y, z.r * 1.06, z.r * 1.06 * FLAT, rgba(pulse * g, pulse * g, pulse * g, g)); }
  let tame = 0, fires = 0, glut = 0, meek = 1, hold = 1, din = 0, mine = 0xffffffff;
  const HIS = rgba(1, 0.40, 0.26);
  const loud = (free, held) => free + (held - free) * tame;
  function small(z, y) { const g = Math.min(1, z.life * 3) * Math.min(z.r / 24, loud(9, 1.1)) * meek; if (meek > 0.7) fire(z.x - z.r * 0.36, y, 13 * g, 17 * g, z.x, mine); fire(z.x + z.r * 0.30, y + 4, 16 * g, 23 * g, z.y, mine); }
  function gauge(h, z, v, c) {
    const n = 22, y = Y(h.y, z) + 2, on = Math.round(n * v);
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i / n * 6.2832; daub('disc', h.x + Math.cos(a) * 31, y + Math.sin(a) * 31 * FLAT, i < on ? 2.7 : 1.7, i < on ? 2.3 : 1.4, i < on ? hex(c) : rgba(0.12, 0.04, 0.07, 0.55), i < on ? 0.4 : 0); }
  }
  // One unbroken band through points on the table: neighbours share their corners, so it bends without a seam. `wide` and `c` may change from point to point,
  // and `from` and `to` say which part of the width it takes.
  const at4 = new Float32Array(8), ys = [], each = v => typeof v === 'function' ? v : () => v;
  function strand(pts, wide, c, light = 0, lift = 5, from = -1, to = 1, flash = 0) {
    const n = pts.length, d = dab.band, u0 = d[0] + (d[2] - d[0]) * 0.3, u1 = d[0] + (d[2] - d[0]) * 0.7, w = each(wide), ink = each(c);
    if (n < 2) return;
    for (let i = 0; i < n; i++) ys[i] = Y(pts[i].y, run.land.height(pts[i].x, pts[i].y) + lift);
    for (let i = 0, was = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = pts[b].x - pts[a].x, dy = ys[b] - ys[a], l = Math.hypot(dx, dy) || 1, r = w(i), nx = -dy / l * r, ny = dx / l * r, now = ink(i);
      const {x} = pts[i], y = ys[i], px = x + nx * from, py = y + ny * from, qx = x + nx * to, qy = y + ny * to;
      if (i) { at4[2] = px; at4[3] = py; at4[4] = qx; at4[5] = qy; q.span(2, at4, u0, d[1], u1, d[3], was, now, flash, light); }
      at4[0] = px; at4[1] = py; at4[6] = qx; at4[7] = qy; was = now;
    }
  }
  // The same line with soft edges: a slice through the middle of a soft dab.
  const vein = (pts, w, c, light = 0) => { const d = dab.soft, m = (d[0] + d[2]) / 2; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], ya = Y(a.y, run.land.height(a.x, a.y) + 1), yb = Y(b.y, run.land.height(b.x, b.y) + 1); q.add(2, a.x, ya, -0.6, -w, Math.hypot(b.x - a.x, yb - ya) + 0.6, w, ...((t) => [Math.cos(t), Math.sin(t)])(Math.atan2(yb - ya, b.x - a.x)), m, d[1], m, d[3], c, 0, light); } };
  // What your ground looks like once you are grown and hold it. Four heroes, four floors.
  let settled = 0, stride = 0;
  function stance(h) {
    const sig = run.arms[0], on = sig.big && h.v < 60 && !(h.air && h.kind !== 'dokkaebi');
    settled += ((on ? 1 : 0) - settled) * 0.09; stride += ((h.kind === 'haetae' && charging(run) ? 1 : 0) - stride) * 0.09;
    if (settled < 0.03) return;
    const y = Y(h.y, run.land.height(h.x, h.y)) + 2, k = settled;
    if (h.kind === 'haetae') {
      const r = stoneyard(run) * 1.03;
      // His weight goes into the ground: it darkens, splits, and what is under it shines through.
      daub('soft', h.x, y, r * 1.12, r * 1.12 * FLAT, rgba(0.03, 0.08, 0.09, 0.62 * k)); daub('soft', h.x, y, r * 0.8, r * 0.8 * FLAT, rgba(0.12, 0.62, 0.58, 0.30 * k), 1);
      for (let i = 0; i < 9; i++) {
        const a = i * 0.698 + 0.2, far = 0.78 + 0.20 * (i * 37 % 10) / 10, bend = v => a + 0.13 * Math.sin(v * 9 + i * 2.1) + 0.05 * Math.sin(v * 31 + i), spot = (v, w) => ({x: h.x + Math.cos(w) * r * v, y: h.y + Math.sin(w) * r * v}), run_ = (from, to, turn, w) => {
          for (let j = 0; j < 7; j++) { const u = j / 7, v = from + (to - from) * u, n = from + (to - from) * (u + 1 / 7), g = w * (1 - u) ** 0.8 + 0.8, part = [spot(v, bend(v) + turn * u), spot(n, bend(n) + turn * (u + 1 / 7))]; vein(part, g * 2.1, rgba(0.02, 0.05, 0.06, 0.95 * k)); vein(part, g * 1.1, rgba(0.40, 1, 0.88, 0.80 * k * (1 - u * 0.6)), 0.8); }
        };
        run_(0.20, far, 0, 5.2); if (i % 3) run_(0.46, 0.46 + 0.26 * far, i % 2 ? 0.34 : -0.34, 2.6);
      }
      const p = (clock * 0.8) % 1; daub('ring', h.x, y, r * p, r * p * FLAT, rgba(0.50, 1, 0.88, 0.45 * (1 - p) * k), 0.5);
    } else if (h.kind === 'fox') {
      // Nine tails of cold fire, turning.
      const r = 130 * sig.size * run.stat.size * run.wide;
      daub('soft', h.x, y, r * 1.1, r * 1.1 * FLAT, rgba(0.08, 0.40, 0.62, 0.30 * k), 0.9);
      for (let i = 0; i < 9; i++) { const pts = []; for (let j = 0; j < 9; j++) { const v = j / 8, a = i * 0.698 + clock * 0.7 + v * 1.15 + 0.14 * Math.sin(clock * 3 + i + v * 4); pts.push({x: h.x + Math.cos(a) * r * (0.16 + 0.82 * v), y: h.y + Math.sin(a) * r * (0.16 + 0.82 * v)}); } for (let j = 1; j < 9; j++) { const w = 11 * Math.sin((j + 1) / 10 * Math.PI) + 1.5; vein([pts[j - 1], pts[j]], w, rgba(0.30, 0.78, 1, 0.42 * k), 0.8); vein([pts[j - 1], pts[j]], w * 0.42, rgba(0.90, 0.99, 1, 0.70 * k), 0.7); } }
    } else if (h.kind === 'reaper') {
      // Names write themselves round him, and the ground goes the colour of wet ink.
      const r = 190 * sig.size * run.stat.size * run.wide;
      daub('soft', h.x, y, r * 1.1, r * 1.1 * FLAT, rgba(0.03, 0.03, 0.07, 0.62 * k)); daub('thin', h.x, y, r, r * FLAT, rgba(0.84, 0.88, 1, 0.75 * k), 0.5); daub('thin', h.x, y, r * 0.72, r * 0.72 * FLAT, rgba(0.84, 0.88, 1, 0.4 * k), 0.5);
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 - clock * 0.25; for (let j = 0; j < 4; j++) { const o = (j - 1.5) * 0.045, l = 0.03 + (i * 7 + j * 3) % 5 * 0.006; vein([{x: h.x + Math.cos(a + o) * r * (0.86 - l), y: h.y + Math.sin(a + o) * r * (0.86 - l)}, {x: h.x + Math.cos(a + o + (j % 2 ? 0.05 : 0)) * r * (0.86 + l), y: h.y + Math.sin(a + o + (j % 2 ? 0.05 : 0)) * r * (0.86 + l)}], 2.6, rgba(0.90, 0.93, 1, 0.75 * k), 0.4); } }
    } else if (h.kind === 'rabbit') {
      // The moon itself, laid on the grass.
      const r = 250;
      daub('disc', h.x, y, r, r * FLAT, rgba(1, 0.93, 0.66, 0.30 * k), 0.35); daub('thin', h.x, y, r * 1.03, r * 1.03 * FLAT, rgba(1, 0.95, 0.74, 0.9 * k), 0.5);
      for (const [a, q, w] of [[0.5, 0.62, 0.15], [2.1, 0.5, 0.2], [3.7, 0.7, 0.13], [4.9, 0.44, 0.11], [5.7, 0.78, 0.1]]) daub('disc', h.x + Math.cos(a) * r * q, y + Math.sin(a) * r * q * FLAT, r * w, r * w * FLAT, rgba(0.80, 0.70, 0.42, 0.28 * k), 0.1);
    }
  }
  // Rice cakes on their way down from the moon, each with its shadow waiting.
  function rain() {
    for (const b of run.blasts) if (b.kind === 'puff') {
      const y = Y(b.y, run.land.height(b.x, b.y)), up = b.delay * 620, k = Math.max(0.2, 1 - b.delay * 1.4), s = b.r / 46;
      daub('soft', b.x, y, 30 * k * s, 30 * k * s * FLAT, rgba(0.02, 0.02, 0.05, 0.65)); daub('streak', b.x, y - up - 46, 62, 11 * s, rgba(1, 0.96, 0.80, 0.55), 0.6, Math.PI / 2);
      put('table', 0, 'b/cake', b.x, y - up, 0.95 * s, {turn: b.x + clock * 6});
    }
  }
  // Twelve fathoms of streamer, turning over the crowd.
  // A gout of water on its way over: a head and the drops strung out behind it.
  function gout(w) {
    const from = w.thrown, at = v => [from.x + (w.x - from.x) * v, Y(from.y + (w.y - from.y) * v, run.land.height(from.x, from.y) + 30 * (1 - v) + 120 * Math.sin(v * Math.PI))], t = 1 - w.left / w.time;
    const [x, y] = at(t), [bx, by] = at(Math.max(0, t - 0.05)), a = t < 0.03 ? -Math.PI / 2 : Math.atan2(y - by, x - bx), g = 58 * Math.min(1, 0.45 + t * 3);
    daub('soft', x, y, 36, 32, rgba(0.20, 0.62, 1, 0.42), 1);
    cut('spout', (clock * 22 + w.x | 0) % FRAMES, x - Math.cos(a) * g * 0.55, y - Math.sin(a) * g * 0.55, g, g * 0.72, 0xffffffff, a);
  }
  function lob(w) {
    const from = w.thrown, t = Math.min(1, 1 - w.left / w.time), x = from.x + (w.x - from.x) * t, y = Y(from.y + (w.y - from.y) * t, run.land.height(from.x, from.y) + 60 * (1 - t) + 190 * Math.sin(t * Math.PI));
    put('table', 0, 'b/boulder', x, y, 1.05, {turn: t * 7 + w.x});
  }
  // The rain that comes when the drought is over, and the rings it leaves on the ground.
  function shower() {
    const hw = cam.w / 2 / cam.zoom, hh = cam.h / 2 / cam.zoom, wrap = (v, m) => ((v % m) + m) % m;
    for (let i = 0; i < 150 * wetness; i++) { const u = i * 0.618 % 1, x = cam.sx - hw + wrap(u * hw * 2 - cam.x + clock * -120, hw * 2 + 60) - 30, y = cam.sy - hh + wrap(i * 0.377 % 1 * hh * 2 - cam.y + clock * (900 + 300 * u), hh * 2 + 80) - 40; daub('streak', x, y, 21, 1.1, rgba(0.62, 0.78, 0.92, 0.42 * wetness), 0.2, 1.7); }
    for (let i = 0; i < 34 * wetness; i++) { const t = (clock * 1.6 + i * 0.291) % 1, n = Math.floor(clock * 1.6 + i * 0.291), x = cam.sx + (((i * 0.618 + n * 0.37) % 1) * 2 - 1) * hw, y = cam.sy + (((i * 0.377 + n * 0.71) % 1) * 2 - 1) * hh; daub('thin', x, y, 3 + 13 * t, (3 + 13 * t) * FLAT, rgba(0.75, 0.88, 1, 0.45 * (1 - t) * wetness), 0.2); }
  }
  // What hangs in the air: leaves in the first village, fireflies over the reeds, ash in the fort.
  function air() {
    const hw = cam.w / 2 / cam.zoom + 40, hh = cam.h / 2 / cam.zoom + 40, wrap = (v, m) => ((v % m) + m) % m, n = [16, 30, 34][run.town] * (1 - wetness);
    if (still) return;
    for (let i = 0; i < n; i++) {
      const u = i * 0.618 % 1, w = i * 0.377 % 1, drift = [[-26, 30], [9, 3], [22, -34]][run.town], x = cam.sx - hw + wrap(u * hw * 2 - cam.x + clock * drift[0] * (0.6 + w) + 14 * Math.sin(clock * 0.9 + i), hw * 2), y = cam.sy - hh + wrap(w * hh * 2 - cam.y + clock * drift[1] * (0.6 + u) + 10 * Math.sin(clock * 0.7 + i * 2), hh * 2);
      if (run.town === 0) daub('streak', x, y, 5, 2.6, rgba(0.95, 0.72, 0.20, 0.75), 0, Math.sin(clock * 2 + i) * 1.4 + i);
      else if (run.town === 1) { const p = Math.max(0, Math.sin(clock * 1.7 + i * 2.3)); daub('soft', x, y, 9, 9, rgba(0.62, 0.95, 0.42, 0.5 * p), 1); daub('soft', x, y, 2.2, 2.2, rgba(0.96, 1, 0.72, p), 0.9); }
      else { const p = 0.5 + 0.5 * Math.sin(clock * 5 + i * 1.7); daub('soft', x, y, 6, 6, rgba(1, 0.42, 0.12, 0.35 * p), 1); daub('soft', x, y, 1.9, 1.9, rgba(1, 0.80, 0.45, 0.9 * p), 0.9); }
    }
  }
  // The long ribbon: silk that turns over as it goes, bright on its face and amber on its back.
  function silk(pts, w, a, lift = 5, twist = 0.36) {
    const turn = i => Math.cos(i * twist + clock * 5), face = i => Math.max(0, Math.min(1, turn(i) * 2.5 + 0.5)), wide = i => w * (0.34 + 0.66 * Math.abs(turn(i)));
    const dye = (x, y, dim) => i => { const k = face(i), s = dim + (1 - dim) * Math.abs(turn(i)), c = v => (y[v] + (x[v] - y[v]) * k) * s; return rgba(c(0), c(1), c(2), a * x[3]); };
    strand(pts, wide, dye([1, 0.95, 0.76, 1], [0.93, 0.62, 0.24, 1], 0.8), 0, lift, -1, 1, 0.1);
    strand(pts, wide, dye([0.96, 0.72, 0.34, 0.85], [1, 0.86, 0.52, 0.85], 1), 0, lift, 0.55, 0.9);
  }
  function whirl(h) {
    if (settled < 0.05) return;
    const sig = run.arms[0], R = 134 * sig.size * run.stat.size * run.wide * settled, pull = Math.max(0, 1 - (sig.whirl ?? 1) * 2.2), pts = [], n = 150;
    for (let i = 0; i < n; i++) { const q = i / (n - 1), a = -clock * 7.5 + q * 10.4, r = R * (0.12 + 0.88 * q ** 0.8) * (1 + pull * 0.12); pts.push({x: h.x + Math.cos(a) * r, y: h.y + Math.sin(a) * r}); }
    const lift = 34;
    strand(pts, 6.6, rgba(0.02, 0.04, 0.08, 0.40 * settled), 0, 4);
    silk(pts, 8.5, settled, lift, 0.13);
    const e = pts[n - 1], ey = Y(e.y, run.land.height(e.x, e.y) + lift); daub('spark', e.x, ey, 13, 13, rgba(1, 0.95, 0.7, settled), 0.8, clock * 6);
  }
  function trail(h, over = 0) {
    if (h.kind !== 'sangmo' || h.trail.length < 2) return;
    const pts = [...h.trail, {x: h.x, y: h.y}];
    if (over) { silk(pts, 7, over); return; }
    strand(pts, 7, rgba(0.01, 0.03, 0.06, 0.55), 0, 0);
    silk(pts, 7.5, 1);
    // Where the ring began, so the way to close it is plain.
    const s = pts[0], y = Y(s.y, run.land.height(s.x, s.y) + 6);
    if (pts.length > 10) { daub('disc', s.x, y, 8, 7, rgba(1, 0.30, 0.22)); daub('thin', s.x, y, 16 + 3 * Math.sin(clock * 6), 13, rgba(1, 0.93, 0.6, 0.8), 0.5); }
  }
  // A closed ring told in few points, with the bends between them put back.
  const bow = p => { const n = p.length - 1, out = []; for (let i = 0; i < n; i++) { const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n]; for (let j = 0; j < 4; j++) { const t = j / 4, f = v => 0.5 * (2 * b[v] + (c[v] - a[v]) * t + (2 * a[v] - 5 * b[v] + 4 * c[v] - d[v]) * t * t + (3 * b[v] - a[v] - 3 * c[v] + d[v]) * t ** 3); out.push({x: f('x'), y: f('y')}); } } out.push(out[0]); return out; };
  function ring(m, light = 0) {
    const k = m.age / m.life, e = 1 - (1 - k) ** 3;
    if (m.cracks) { if (!light) for (const c of m.cracks) { const n = c.length - 1, w = j => (c.fork ? 3.2 : 5.4) * Math.min(1, 0.3 + j / 3) * (1 - j / n) + 0.9, fade = j => Math.min(1, (n - j) / 3); strand(c, w, j => rgba(0.07, 0.03, 0.02, 0.9 * (1 - k * k) * fade(j)), 0, 1); if (k < 0.4) strand(c, j => w(j) * 0.45, j => rgba(1, 0.62, 0.16, (1 - k / 0.4) * fade(j)), 0.9, 1); } return; }
    if (m.ink) { if (light) return; const a = 1 - k, dx = m.to.x - m.x, dy = m.to.y - m.y; for (let i = 0; i < 7; i++) { const t = i / 7, u = (i + 1) / 7, bend = v => Math.sin(v * Math.PI) * 26; vein([{x: m.x + dx * t, y: m.y + dy * t - bend(t)}, {x: m.x + dx * u, y: m.y + dy * u - bend(u)}], 1.5 + 4 * Math.sin(u * Math.PI), rgba(0.06, 0.05, 0.10, 0.85 * a)); } return; }
    if (m.hang) { if (light) put('table', 0, m.hang, m.x, Y(m.y, run.land.height(m.x, m.y)) - 104 - 16 * e, 1.5 * Math.min(1, m.age * 9), {turn: Math.sin(m.age * 26) * 0.16 * (1 - k), glow: 0.3, c: rgba(1, 1, 1, Math.min(1, (1 - k) * 3))}); return; }
    if (m.fold) { if (light) return; const a = m.fold; vein([a, m], 15 * (1 - k), rgba(0.62, 0.90, 1, 0.8 * (1 - k)), 0.8); for (let i = 0; i < 5; i++) { const t = i / 5, x = a.x + (m.x - a.x) * t, y = a.y + (m.y - a.y) * t; put(heroKind, 1, m.pose, x, Y(y, run.land.height(x, y) + 16), 1.17, {c: rgba(0.75, 0.92, 1, (0.16 + t * 0.42) * (1 - k))}); } return; }
    if (m.loop) {
      if (light) return;
      const pts = m.loop.map(p => ({x: p.x + (m.x - p.x) * e * 0.9, y: p.y + (m.y - p.y) * e * 0.9}));
      pts.push(pts[0]); if (pts.length < 40) pts.splice(0, pts.length, ...bow(pts));
      if (m.slim) { const o = Math.min(1, (1 - k) * 2.4); strand(pts, 6.5 * (1 - k * 0.5), rgba(1 * o, 0.55 * o, 0.25 * o, 0.35 * o), 0.9); strand(pts, 3.2 * (1 - k * 0.5), rgba(o, 0.96 * o, 0.86 * o, o), 0.25); return; }
      strand(pts, 7 * (1 - k * 0.4), rgba(1, 0.98, 0.92, 1), 0.1); strand(pts, 2.4, rgba(0.92, 0.22, 0.18), 0.3, 8);
      return;
    }
    const r = m.r + (m.r2 - m.r) * e, y = Y(m.y, run.land.height(m.x, m.y));
    daub(m.dab, m.x, y, r, r * FLAT, hex(m.c, (1 - k) * (light ? 0.5 : 0.8)), light ? 1 : 0.2);
  }
  function mote(b) {
    const k = b.age / b.life, r = b.r2 ? b.r + (b.r2 - b.r) * k : b.r * (1 - k * k), y = Y(b.y, b.z);
    if (b.sprite) put('table', 0, b.sprite, b.x, y, b.r / 20 * (b.keep ? 1 : 1 - k * 0.6), {turn: b.turn + b.spin * b.age, c: rgba(...(b.dye || WHITE), b.keep ? 1 : Math.min(1, (1 - k) * 3))});
    else daub(b.dab, b.x, y, r, r * (b.flat || 1), hex(b.c, b.a * (b.r2 ? 1 - k : Math.min(1, (1 - k) * 2))), b.light, b.turn + b.spin * b.age);
  }
  function number(n) {
    const k = n.age / 0.62, s = (n.crit ? 11.5 : 7.6) * (n.age < 0.09 ? 0.6 + n.age * 8 : 1.3 - Math.min(0.3, (n.age - 0.09) * 3)), t = String(n.n), w = s * 0.92, y = Y(n.y, n.z) - 26 * (1 - (1 - k) ** 2);
    for (let i = 0; i < t.length; i++) daub('n' + t[i], n.x + (i - (t.length - 1) / 2) * w, y, s * 0.62, s, hex(n.c, Math.min(1, (1 - k) * 2.5)));
  }
  function age(dt) {
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; if ((b.age += dt) > b.life) { bits[i] = bits[bits.length - 1]; bits.pop(); continue; } const k = Math.exp(-b.drag * dt); b.vx *= k; b.vy *= k; b.vz -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.g > 100) { const f = run.land.height(b.x, b.y) + 2; if (b.z < f) { b.z = f; b.vz *= -0.35; } } }
    for (let i = blows.length - 1; i >= 0; i--) if ((blows[i].age += dt) > blows[i].life) blows.splice(i, 1);
    for (let i = marks.length - 1; i >= 0; i--) if ((marks[i].age += dt) > marks[i].life) marks.splice(i, 1);
    for (let i = nums.length - 1; i >= 0; i--) if ((nums[i].age += dt) > 0.62) nums.splice(i, 1);
  }
  return {
    lay, size, draw, react, cam, gl, get drawn() { return q.count; }, still: (v, low = v) => { still = v; dim = low; },
    // Where a point on the table is on the screen, in CSS pixels.
    screen: (x, y, z = run.land.height(x, y)) => [(x - cam.sx) * cam.zoom + cam.w / 2, (Y(y, z) - cam.sy) * cam.zoom + cam.h / 2],
  };
}
