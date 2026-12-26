// Draws one run. Reads the rules' state and events; never changes them.
import {program, quads, rgba, hex, target, texture} from './gl.js';
import {paintDabs} from './dabs.js';
import {CELL, N, SIZE} from '../rules/land.js';
import {FOES, RUN} from '../rules/run.js';
import {TASTES} from '../rules/pantry.js';

const FLAT = Math.sin(50 * Math.PI / 180), RISE = Math.cos(50 * Math.PI / 180);
const STAR = ['#ff9cc2', '#ffe58a', '#a9ecd0', '#fff6ea', '#a9d0ff'];
const HEAT = [255, 138, 48];

const LAND_VERT = `
  layout(location=0) in vec4 a; uniform vec4 view; uniform float n,cell; out vec2 w; out vec3 s;
  void main(){ float i=mod(float(gl_VertexID),n), j=floor(float(gl_VertexID)/n); w=vec2(i,j)*cell; s=a.yzw;
    vec2 p=vec2(w.x,w.y*${FLAT.toFixed(5)}-a.x*${RISE.toFixed(5)}); gl_Position=vec4((p-view.xy)*view.zw,0.,1.); }`;
const LAND_FRAG = `
  in vec2 w; in vec3 s; out vec4 o; uniform sampler2D spill; uniform float size,cell,time,fine;
  float hash(vec2 p){ p=fract(p*vec2(.1031,.103)); p+=dot(p,p.yx+33.3); return fract((p.x+p.y)*p.y); }
  float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
  float band(float x){ float f=fwidth(x)*.7+.004, t=abs(fract(x)-.5); return smoothstep(.25-f,.25+f,t); }
  vec4 wet(vec2 p){ return texture(spill,(p/cell+.5)/(size/cell+1.)); }
  void main(){
    float edge=min(min(w.x,w.y),min(size-w.x,size-w.y));
    float along=(w.x<30.||w.x>size-30.)?w.y:w.x;
    if(edge<9.+7.*abs(sin(along*.105))) discard;
    vec2 c=w/104.; float a=band(c.x), b=band(c.y);
    vec3 light=vec3(.365,.205,.225), mid=vec3(.305,.135,.170), deep=vec3(.245,.088,.135);
    vec3 col=mix(mix(light,mid,a),mix(mid,deep,a),b);
    float yarn=(sin(w.x*2.6)*sin(w.y*2.6))*.055+(noise(w*.55)-.5)*.10;
    col*=1.+yarn*fine; col*=.93+.14*noise(w*.011)+.05*noise(w*.05);
    if(edge<44.){ float hem=smoothstep(40.,38.,edge); col=mix(col,vec3(.90,.82,.70)*(.86+.14*sin(along*.42)),hem); }
    vec2 g=s.xy; vec4 q=wet(w); float e=7.;
    float rough=(noise(w*.06)-.5)*.30+(noise(w*.19)-.5)*.12;
    vec4 lx=wet(w+vec2(e,0))-wet(w-vec2(e,0)), ly=wet(w+vec2(0,e))-wet(w-vec2(0,e));
    float spec=0.; vec3 L=normalize(vec3(-.55,-.42,.72)), H=normalize(L+vec3(0.,.55,.83));
    float wa=smoothstep(.40,.47,q.z+rough*.8); col=mix(col,col*vec3(.50,.50,.60),wa);
    float bu=smoothstep(.40,.45,q.x+rough), sy=smoothstep(.40,.45,q.y+rough), st=smoothstep(.36,.62,q.w+rough);
    float rimb=smoothstep(.72,.42,q.x+rough), rims=smoothstep(.72,.42,q.y+rough);
    vec2 g2=g; g2+=vec2(lx.x,ly.x)*-.62*bu*rimb + vec2(lx.y,ly.y)*-1.3*sy*rims + vec2(lx.z,ly.z)*-.6*wa;
    g2+=(vec2(noise(w*.035+time*.05),noise(w*.035+9.))-.5)*max(bu*.07,max(sy,wa)*.20);
    col=mix(col,mix(vec3(.86,.52,.10),vec3(.90,.66,.20),smoothstep(.42,.80,q.x+rough*.5)),bu*.95);
    col=mix(col,mix(vec3(.40,.02,.07),vec3(.60,.03,.10),smoothstep(.5,.9,q.y)),sy*.95);
    col=mix(col,vec3(.62,.70,.38),st*.72);
    vec3 n=normalize(vec3(-g2*1.7,1.)); float d=max(dot(n,L),0.)/L.z;
    float shade=mix(.40,1.,d); shade=mix(shade,shade*shade,.35); shade=mix(shade,.55+.45*shade,bu);
    col*=shade*(1.+clamp(s.z,-1.,1.)*.42);
    vec3 ns=normalize(vec3(-g2*1.35,1.)); float hl=max(dot(ns,H),0.);
    spec=pow(hl,90.)*(bu*1.3+sy*1.1+wa*.8)+pow(hl,18.)*(bu*.22+sy*.10+wa*.14);
    float cut=smoothstep(.0,.14,max(max(q.x*bu,q.y*sy),0.));
    o=vec4(col+vec3(1.,.93,.82)*spec*cut+vec3(.75,.85,1.)*pow(hl,60.)*wa*.4,1.);
  }`;

export function openStage(canvas, art) {
  const gl = canvas.getContext('webgl2', {alpha: false, antialias: false, powerPreference: 'high-performance'});
  if (!gl) throw new Error('webgl2');
  const land = program(gl, LAND_VERT, LAND_FRAG), q = quads(gl), dabs = paintDabs(), tDabs = texture(gl, dabs.canvas, {mip: true}), tTable = texture(gl, art.table, {mip: true});
  const lamp = program(gl, `layout(location=0) in vec2 a; out vec2 uv; void main(){ uv=a*.5+.5; gl_Position=vec4(a,0.,1.); }`,
    `in vec2 uv; out vec4 o; uniform sampler2D s; uniform vec3 hurt; void main(){ vec2 p=uv-.5; vec3 c=texture(s,uv).rgb; float v=smoothstep(.95,.30,length(p*vec2(1.,.92))); c*=mix(.52,1.,v); float e=smoothstep(.36,.74,length(p)); c=mix(c,vec3(.72,.07,.09),e*hurt.x); o=vec4(c,1.); }`);
  const tri = gl.createVertexArray(), tb = gl.createBuffer();
  gl.bindVertexArray(tri); gl.bindBuffer(gl.ARRAY_BUFFER, tb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  let tHero = null, heroKind = null, ground = null, spillTex = null, run = null, glow = null;
  const cam = {x: 0, y: 0, zoom: 1, w: 1, h: 1, dpr: 1, shake: 0, sx: 0, sy: 0}, bits = [], marks = [], nums = [];
  let still = false, clock = 0, hurt = 0, stretch = 0;

  const S = art.sheets, dab = dabs.at;
  const put = (sheet, tex, name, x, y, k = 1, o = {}) => {
    const f = S[sheet].f[name];
    if (!f) return;
    const s = f[6] * k, sx = o.sx ?? 1, sy = o.sy ?? 1, W = S[sheet].w, H = S[sheet].h, m = o.flip ? -1 : 1, u0 = f[0] / W, u1 = (f[0] + f[2]) / W;
    const l = -f[4] * s * sx, r = (f[2] - f[4]) * s * sx;
    q.add(tex, x, y, m > 0 ? l : -r, -f[5] * s * sy, m > 0 ? r : -l, (f[3] - f[5]) * s * sy, o.turn ? Math.cos(o.turn) : 1, o.turn ? Math.sin(o.turn) : 0, m > 0 ? u0 : u1, f[1] / H, m > 0 ? u1 : u0, (f[1] + f[3]) / H, o.c ?? 0xffffffff, o.flash, o.glow);
  };
  // rx, ry are half sizes in world pixels.
  const daub = (name, x, y, rx, ry, c, light = 0, turn = 0) => { const d = dab[name]; q.add(2, x, y, -rx, -ry, rx, ry, turn ? Math.cos(turn) : 1, turn ? Math.sin(turn) : 0, d[0], d[1], d[2], d[3], c, 0, light); };
  const Y = (y, z) => y * FLAT - z * RISE;

  function lay(next) {
    run = next;
    bits.length = marks.length = nums.length = 0;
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
    cam.x = run.hero.x; cam.y = Y(run.hero.y, run.hero.z); cam.shake = 0; hurt = 0;
    size();
  }

  function size() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, dpr = Math.min(devicePixelRatio || 1, 2) * art.quality;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      if (glow) { gl.deleteTexture(glow.t); gl.deleteFramebuffer(glow.f); }
      glow = target(gl, Math.max(64, w >> 2), Math.max(64, h >> 2));
    }
    cam.w = w; cam.h = h; cam.dpr = dpr;
    cam.base = Math.max(0.98, Math.min(1.45, Math.sqrt(w * h) / 700));
    if (run) run.reach = Math.max(500, Math.min(760, Math.max(w / 2 / cam.base, h / 2 / cam.base / FLAT) + 70));
  }

  // ---- effects
  const spray = (n, make) => { for (let i = 0; i < n && bits.length < 1300; i++) bits.push({x: 0, y: 0, z: 8, vx: 0, vy: 0, vz: 0, g: 620, life: 0.5, r: 6, r2: 0, c: '#ffffff', a: 1, dab: 'soft', light: 0, turn: 0, spin: 0, drag: 2.4, ...make(i), age: 0}); };
  const R = (a, b) => a + (b - a) * Math.random();
  const COLOUR = {mold: ['#93a596', '#b9c4b4'], bread: ['#a86a3a', '#93a596'], spore: ['#8d76a8', '#c8ff3d'], fly: ['#3a3340', '#c8ff3d'], tomato: ['#8c2a22', '#5e1a18'], cake: ['#e8dcc6', '#d9a7b2']};
  function react(events) {
    for (const e of events) switch (e.t) {
      case 'hit':
        { const m = nums.find(m => m.age < 0.22 && Math.abs(m.x - e.x) < 34 && Math.abs(m.y - e.y) < 30); if (m) { m.n += Math.round(e.n); m.crit ||= e.crit; if (e.crit) m.c = '#ffd23f'; break; } }
        if (nums.length < 26 && !e.dot && (e.crit || e.n >= 9)) nums.push({x: e.x + R(-9, 9), y: e.y, z: 34 + run.land.height(e.x, e.y), n: Math.max(1, Math.round(e.n)), age: 0, crit: e.crit, c: e.crit ? '#ffd23f' : e.dot ? '#ff9a4a' : e.taste ? TASTES[e.taste].colour : '#ffffff'});
        break;
      case 'fall': {
        const c = COLOUR[e.kind] || COLOUR.mold, z = run.land.height(e.x, e.y) + e.r * 0.8, big = e.r > 24;
        if (e.frozen) spray(big ? 16 : 7, () => ({x: e.x, y: e.y, z, vx: R(-190, 190), vy: R(-190, 190), vz: R(80, 280), life: R(0.35, 0.6), r: R(4, 9), sprite: 'b/shard', spin: R(-9, 9), turn: R(0, 6)}));
        else spray(big ? 18 : 6, i => ({x: e.x + R(-5, 5), y: e.y, z, vx: R(-120, 120), vy: R(-120, 120), vz: R(30, 190), g: 380, life: R(0.3, 0.55), r: R(5, big ? 15 : 9), c: c[i % 2], a: 0.85, dab: 'smoke', turn: R(0, 6)}));
        spray(1, () => ({x: e.x, y: e.y, z: z + 4, life: 0.16, g: 0, r: e.r * 1.1, r2: e.r * 2.2, c: '#fff3d8', a: 0.6, dab: 'spark', light: 1, turn: R(0, 6)}));
        if (big) cam.shake = Math.min(1, cam.shake + 0.16);
        break;
      }
      case 'blast': boom(e); break;
      case 'splat': spray(9, () => ({x: e.x, y: e.y, z: run.land.height(e.x, e.y) + 5, vx: R(-150, 150), vy: R(-150, 150), vz: R(60, 200), life: R(0.3, 0.5), r: R(4, 8), c: '#ffb01f', dab: 'disc'})); break;
      case 'jump': case 'land': { const z = run.land.height(e.x, e.y) + 2; spray(e.t === 'land' ? 7 : 4, () => ({x: e.x + R(-8, 8), y: e.y, z, vx: R(-110, 110), vy: R(-70, 70), vz: R(8, 50), g: 60, life: R(0.25, 0.45), r: R(7, 13), r2: 20, c: '#e8c9b4', a: 0.34, dab: 'smoke', turn: R(0, 6)})); if (e.t === 'land') { stretch = -Math.min(1, e.hard); } else stretch = 0.8; break; }
      case 'hop': stretch = 1; marks.push({x: e.x, y: e.y, r: 18, r2: 66 + e.chain * 12, life: 0.34, age: 0, c: ['#ffffff', '#fff0b8', '#ffe07a', '#ffc53d', '#ff9a3d', '#ff6a4a'][e.chain], dab: 'ring'}); spray(4 + e.chain * 2, () => ({x: e.x, y: e.y, z: run.land.height(e.x, e.y) + 4, vx: R(-190, 190), vy: R(-190, 190), vz: R(60, 160), life: R(0.25, 0.45), r: R(3, 6), c: '#ffe07a', dab: 'spark', light: 1})); break;
      case 'full': stretch = 0.6; break;
      case 'star': spray(2, () => ({x: run.hero.x + R(-10, 10), y: run.hero.y, z: run.hero.z + R(14, 44), vz: R(20, 80), g: 0, life: 0.3, r: R(4, 8), c: STAR[e.c], dab: 'spark', light: 1, spin: 4})); break;
      case 'wound': hurt = 1; cam.shake = Math.min(1, cam.shake + 0.5); break;
      case 'block': marks.push({x: e.x, y: e.y, r: 20, r2: 90, life: 0.35, age: 0, c: '#dfe9f5', dab: 'thin'}); break;
      case 'heal': spray(12, () => ({x: e.x + R(-16, 16), y: e.y, z: run.hero.z + R(0, 30), vz: R(40, 110), g: 0, life: R(0.4, 0.8), r: R(4, 9), c: '#ff8f9e', dab: 'spark', light: 0.7})); break;
      case 'freeze': spray(14, () => ({x: e.x + R(-16, 16), y: e.y, z: run.hero.z + R(0, 40), vx: R(-60, 60), vy: R(-60, 60), vz: R(20, 120), g: 100, life: R(0.4, 0.7), r: R(4, 9), c: '#d8f2ff', dab: 'spark', light: 0.8})); break;
      case 'lasso': marks.push({loop: e.loop, x: e.x, y: e.y, life: 0.42, age: 0}); cam.shake = Math.min(1, cam.shake + Math.min(0.5, e.n * 0.03)); break;
      case 'slam': cam.shake = 1; spray(26, () => { const a = R(0, 6.3); return {x: e.x, y: e.y, z: run.land.height(e.x, e.y) + 4, vx: Math.cos(a) * R(120, 330), vy: Math.sin(a) * R(120, 330), vz: R(10, 90), g: 80, life: R(0.4, 0.7), r: R(14, 26), r2: 40, c: '#ecd9cb', a: 0.42, dab: 'smoke'}; }); break;
      case 'tier': cam.shake = 1; spray(60, () => { const a = R(0, 6.3); return {x: e.x, y: e.y, z: run.land.height(e.x, e.y) + R(10, 70), vx: Math.cos(a) * R(60, 420), vy: Math.sin(a) * R(60, 420), vz: R(90, 460), life: R(0.6, 1.1), r: R(8, 22), c: Math.random() < 0.5 ? '#efe4cf' : '#dba9b5', dab: 'disc'}; }); break;
      case 'boss': cam.shake = 1; spray(50, () => ({x: e.x + R(-90, 90), y: e.y + R(-60, 60), z: run.land.height(e.x, e.y) + R(0, 80), vx: R(-160, 160), vy: R(-160, 160), vz: R(20, 160), g: -30, life: R(0.7, 1.4), r: R(26, 50), r2: 80, c: '#f4eee2', a: 0.4, dab: 'smoke', drag: 1.6})); break;
      case 'box': spray(26, () => ({x: e.x + R(-10, 10), y: e.y, z: run.land.height(e.x, e.y) + 40, vx: R(-160, 160), vy: R(-160, 160), vz: R(140, 380), life: R(0.5, 1), r: R(4, 8), c: STAR[Math.random() * 5 | 0], dab: 'spark', light: 0.6, spin: 8})); break;
    }
  }
  function boom(e) {
    const z = run.land.height(e.x, e.y), m = c => marks.push({x: e.x, y: e.y, r: e.r * 0.3, r2: e.r * 1.02, life: 0.3, age: 0, c, dab: 'ring'});
    const light = (c, k = 1) => spray(1, () => ({x: e.x, y: e.y, z: z + 10, life: 0.18, g: 0, r: e.r * 0.8 * k, r2: e.r * 1.25 * k, c, a: 0.85, dab: 'core', light: 1, lamp: 1}));
    if (e.kind === 'fizz') {
      cam.shake = Math.min(1, cam.shake + 0.6); m('#eafff8'); light('#b8ffe9', 1.2);
      spray(40, () => { const a = R(0, 6.3), v = R(80, 460); return {x: e.x, y: e.y, z: z + 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: R(40, 420), life: R(0.45, 0.95), r: R(5, 15), sprite: 'b/foam', turn: R(0, 6), drag: 3}; });
      spray(16, () => { const a = R(0, 6.3); return {x: e.x, y: e.y, z: z + 6, vx: Math.cos(a) * R(140, 380), vy: Math.sin(a) * R(140, 380), vz: R(0, 60), g: 0, life: R(0.3, 0.5), r: R(18, 30), r2: 46, c: '#e6fff8', a: 0.4, dab: 'smoke', drag: 4}; });
    } else if (e.kind === 'pop') { light('#ffedb0', 0.8); spray(7, () => { const a = R(0, 6.3); return {x: e.x, y: e.y, z: z + 8, vx: Math.cos(a) * R(60, 230), vy: Math.sin(a) * R(60, 230), vz: R(80, 300), life: R(0.35, 0.65), r: R(7, 12), sprite: 'b/puff', turn: R(0, 6), spin: R(-8, 8)}; }); }
    else if (e.kind === 'geyser') { m('#ffb04a'); light('#ff8a30'); spray(16, () => ({x: e.x + R(-12, 12), y: e.y + R(-8, 8), z: z + 4, vx: R(-50, 50), vy: R(-50, 50), vz: R(260, 560), life: R(0.4, 0.7), r: R(6, 13), c: Math.random() < 0.6 ? '#ff7a2a' : '#ffd08a', dab: 'disc', light: 0.3})); }
    else if (e.kind === 'wasabi') { m('#b9f06a'); marks.push({x: e.x, y: e.y, r: e.r * 0.2, r2: e.r * 0.8, life: 0.26, age: 0, c: '#e8ffb0', dab: 'ring'}); spray(18, i => { const a = i / 18 * 6.283; return {x: e.x + Math.cos(a) * 20, y: e.y + Math.sin(a) * 20, z: z + 14, vx: Math.cos(a) * e.r * 4.4, vy: Math.sin(a) * e.r * 4.4, g: 0, life: 0.26, r: 26, r2: 8, c: '#c6f57a', a: 0.8, dab: 'streak', light: 0.7, turn: Math.atan2(Math.sin(a) * FLAT, Math.cos(a)), flat: 0.24, drag: 5}; }); }
    else if (e.kind === 'fire' || e.kind === 'glaze') { m(e.kind === 'glaze' ? '#ff9cc2' : '#ffb04a'); light('#ff8a30', 1.1); spray(14, () => ({x: e.x + R(-10, 10), y: e.y, z: z + 10, vx: R(-190, 190), vy: R(-190, 190), vz: R(60, 260), g: 120, life: R(0.3, 0.6), r: R(9, 18), r2: 3, c: Math.random() < 0.5 ? '#ff7a2a' : e.kind === 'glaze' ? '#ff9cc2' : '#ffcf5a', dab: 'soft', light: 0.8})); cam.shake = Math.min(1, cam.shake + 0.08); }
    else m(e.kind === 'ring' ? '#ff9cc2' : '#fff3d8');
  }

  // ---- one frame
  const lights = [];
  function draw(dt, calm) {
    clock += dt;
    const h = run.hero, {land: L} = run, fast = Math.max(0, h.v / RUN - 1);
    const look = calm ? 0 : 0.34, tx = h.x + h.vx * look, ty = Y(h.y + h.vy * look, L.height(h.x, h.y) + (h.z - L.height(h.x, h.y)) * 0.35), k = 1 - Math.exp(-5.5 * dt);
    cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
    cam.zoom += (cam.base * (1 - Math.min(0.14, fast * 0.09)) - cam.zoom) * (1 - Math.exp(-2.2 * dt));
    if (Math.abs(cam.zoom - cam.base) > 0.6) cam.zoom = cam.base;
    const hw = cam.w / 2 / cam.zoom, hh = cam.h / 2 / cam.zoom, room = 110;
    cam.x = hw * 2 > SIZE + room * 2 ? SIZE / 2 : Math.max(hw - room, Math.min(SIZE + room - hw, cam.x));
    cam.y = hh * 2 > SIZE * FLAT + room * 2 ? SIZE * FLAT / 2 : Math.max(hh - room, Math.min(SIZE * FLAT + room - hh, cam.y));
    cam.shake = Math.max(0, cam.shake - dt * 2.4);
    const sh = still ? 0 : cam.shake * cam.shake * 11;
    cam.sx = cam.x + Math.sin(clock * 71) * sh; cam.sy = cam.y + Math.sin(clock * 93) * sh;
    hurt = Math.max(0, hurt - dt * 1.8);
    stretch *= Math.exp(-8 * dt);
    const view = [cam.sx, cam.sy, 1 / hw, -1 / hh], tex = [tTable, tHero, tDabs], x0 = cam.sx - hw, x1 = cam.sx + hw, y0 = cam.sy - hh, y1 = cam.sy + hh;
    const seen = (x, y, r) => x > x0 - r && x < x1 + r && y > y0 - r && y < y1 + r * 1.6;
    q.count = 0;
    lights.length = 0;

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.035, 0.024, 0.04, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.disable(gl.BLEND);
    gl.useProgram(land.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, spillTex);
    gl.uniform1i(land.at.spill, 0); gl.uniform4fv(land.at.view, view); gl.uniform1f(land.at.n, N); gl.uniform1f(land.at.cell, CELL); gl.uniform1f(land.at.size, SIZE); gl.uniform1f(land.at.time, clock); gl.uniform1f(land.at.fine, Math.min(1, cam.zoom * cam.dpr / 1.6));
    const r0 = Math.max(0, Math.floor(y0 / FLAT / CELL) - 1), r1 = Math.min(N - 1, Math.ceil((y1 + 170 * RISE) / FLAT / CELL) + 1);
    gl.bindVertexArray(ground.vao);
    if (r1 > r0) gl.drawElements(gl.TRIANGLES, (r1 - r0) * (N - 1) * 6, gl.UNSIGNED_INT, r0 * (N - 1) * 24);
    gl.bindVertexArray(null);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // On the cloth
    for (const p of L.props) if (p.kind === 'plate' || p.kind === 'fork' || p.kind === 'cookie') { const y = Y(p.y, p.z); if (seen(p.x, y, 220)) put('table', 0, p.kind, p.x, y); }
    for (const z of run.zones) {
      const y = Y(z.y, L.height(z.x, z.y));
      if (!seen(z.x, y, 90)) continue;
      const a = Math.min(1, z.life * 2.2);
      if (z.kind === 'honey') { daub('splat', z.x, y, z.r * 1.22, z.r * 1.22 * FLAT, rgba(0.5, 0.24, 0.02, 0.6 * a), 0, z.x); daub('splat', z.x, y - 2.5, z.r * 1.18, z.r * 1.18 * FLAT, rgba(1, 0.68, 0.12, 0.9 * a), 0, z.x); daub('soft', z.x - z.r * 0.3, y - z.r * 0.26, z.r * 0.4, z.r * 0.18, rgba(1, 0.95, 0.75, 0.65 * a), 0.6); }
      else if (z.kind === 'rot') { daub('splat', z.x, y, z.r * 1.2, z.r * 1.2 * FLAT, rgba(0.16, 0.05, 0.08, 0.8 * a), 0, z.x); daub('splat', z.x, y - 1, z.r * 0.95, z.r * 0.95 * FLAT, rgba(0.62, 0.86, 0.16, 0.7 * a), 0.25, z.y); }
      else { daub('soft', z.x, y, z.r * 1.35, z.r * 1.35 * FLAT, rgba(0.12, 0.02, 0.02, 0.6 * a)); lights.push(z.x, y, z.r * 3, 0.42 * a, 0.17 * a, 0.03 * a); }
    }
    for (const m of marks) ring(m);
    if (run.rings) for (const r of run.rings) { const y = Y(r.y, L.height(r.x, r.y)); daub('ring', r.x, y, r.r + 16, (r.r + 16) * FLAT, rgba(0.95, 1, 0.5, 0.95), 0.5); daub('thin', r.x, y, r.r + 6, (r.r + 6) * FLAT, rgba(1, 1, 0.85, 1), 0.5); }
    // Warnings
    for (const f of run.foes) if (f.state === 'aim' || f.mode === 'aim' || f.mode === 'dash') {
      const y = Y(f.y, L.height(f.x, f.y)), ax = f.ax || 0, ay = f.ay || 0, len = f.boss ? 430 : 290, a = Math.atan2(ay * FLAT, ax), l = Math.hypot(ax, ay * FLAT) * len, d = dab.wedge, wide = f.boss ? 62 : 24;
      if (f.mode !== 'dash') q.add(2, f.x, y, 0, -wide * 0.8, l, wide * 0.8, Math.cos(a), Math.sin(a), d[0], d[1], d[2], d[3], rgba(0.80, 1, 0.22, 0.34 + 0.2 * Math.sin(clock * 26)), 0, 0.3);
    } else if (f.mode === 'leap') { const y = Y(f.ty, L.height(f.tx, f.ty)); daub('disc', f.tx, y, 74, 74 * FLAT, rgba(0.80, 1, 0.22, 0.3), 0.2); daub('thin', f.tx, y, 78, 78 * FLAT, rgba(0.86, 1, 0.3, 0.9), 0.3); }
    trail(h);
    // Shadows
    for (const f of run.foes) { const y = Y(f.y, L.height(f.x, f.y)); if (!seen(f.x, y, 60)) continue; const r = f.r * (f.kind === 'fly' ? 0.9 : 1.32); daub('soft', f.x + 3, y + 2, r, r * 0.66, rgba(0.08, 0.01, 0.05, f.boss ? 0.8 : 0.72)); }
    for (const s of run.stars) { const y = Y(s.y, L.height(s.x, s.y)); if (seen(s.x, y, 12)) daub('soft', s.x, y + 1, 8, 5, rgba(0.08, 0.01, 0.05, 0.6)); }
    const gz = L.height(h.x, h.y), lift = h.z - gz, hs = h.kind === 'kkong' ? 0.58 + 0.42 * h.body : 1;
    { const w = (26 - Math.min(12, lift * 0.07)) * hs; daub('soft', h.x + lift * 0.25, Y(h.y, gz) + 2 + lift * 0.1, w, w * 0.66, rgba(0.08, 0.01, 0.05, 0.85 - Math.min(0.45, lift * 0.003))); }
    daub('disc', h.x, Y(h.y, gz) + 2, 25 * hs, 25 * hs * FLAT, rgba(1, 0.96, 0.86, 0.34), 0.1); daub('thin', h.x, Y(h.y, gz) + 2, 29, 29 * FLAT, rgba(1, 0.96, 0.86, h.kind === 'chik' ? 0 : 0.95), 0.4);
    if (h.kind === 'chik') gauge(h, gz, h.pressure, h.pressure >= 1 ? '#ffffff' : '#5fe8cf');
    else if (h.kind === 'peong') for (let i = 0; i < h.jumps; i++) daub('spark', h.x - (h.jumps - 1) * 7 + i * 14, Y(h.y, gz) + 18, 8, 8, hex('#ffe9a0'), 0.8, clock * 2);

    // Standing things, far to near
    const list = [];
    for (const p of L.props) { if (p.kind === 'plate' || p.kind === 'fork' || p.kind === 'cookie') continue; const y = Y(p.y, p.z); if (seen(p.x, y, 240)) list.push([p.kind === 'cloche' && p.used ? -1 : p.y, 0, p, y]); }
    for (const f of run.foes) { const y = Y(f.y, L.height(f.x, f.y)); if (seen(f.x, y, 90)) list.push([f.y, 1, f, y]); }
    for (const s of run.stars) { const y = Y(s.y, L.height(s.x, s.y)); if (seen(s.x, y, 12)) list.push([s.y, 2, s, y]); }
    for (const s of run.coins) { const y = Y(s.y, L.height(s.x, s.y)); if (seen(s.x, y, 12)) list.push([s.y, 3, s, y]); }
    for (const s of run.treats) { const y = Y(s.y, L.height(s.x, s.y)); if (seen(s.x, y, 40)) list.push([s.y, 4, s, y]); }
    for (const s of run.shots) { const y = Y(s.y, L.height(s.x, s.y) + 16 + (s.lob ? Math.sin(Math.min(1, s.age / s.life) * Math.PI) * 130 : 0)); if (seen(s.x, y, 40)) list.push([s.y, 5, s, y]); }
    for (const z of run.zones) if (z.kind === 'fire') { const y = Y(z.y, L.height(z.x, z.y)); if (seen(z.x, y, 40)) list.push([z.y + 4, 6, z, y]); }
    list.push([h.y, 7, h, Y(h.y, h.z)]);
    list.sort((a, b) => a[0] - b[0]);
    for (const [, kind, o, y] of list) KINDS[kind](o, y);
    ghost?.();
    for (const b of bits) if (!b.light) mote(b);
    q.flush(view, tex);

    // Night: everything so far is multiplied by the lamp picture.
    gl.bindFramebuffer(gl.FRAMEBUFFER, glow.f);
    gl.viewport(0, 0, glow.w, glow.h);
    const late = run.late ? Math.min(1, (run.t - 420) / 6) : 0, dusk = run.t / 420;
    gl.clearColor(0.33 - 0.04 * dusk - 0.08 * late, 0.30 - 0.04 * dusk + 0.02 * late, 0.44 - 0.03 * dusk - 0.13 * late, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.blendFunc(gl.ONE, gl.ONE);
    const lit = (x, y, r, R_, G, B) => daub('soft', x, y, r, r * 0.84, rgba(Math.min(1, R_), Math.min(1, G), Math.min(1, B), 1), 1);
    lit(h.x, Y(h.y, h.z) - 10, 430, 0.36, 0.31, 0.21);
    if (h.kind === 'chik') lit(h.x, Y(h.y, h.z) - 20, 120, 0.16, 0.15, 0.12);
    for (const p of L.props) {
      const y = Y(p.y, p.z);
      if (!seen(p.x, y, 420)) continue;
      if (p.kind === 'candle') lit(p.x, y - 90, 380 + 16 * Math.sin(clock * 9 + p.x) + 10 * Math.sin(clock * 23), 0.52, 0.32, 0.12);
      else if (p.used) continue;
      else if (p.kind === 'vending') lit(p.x, y - 20, 250, 0.22, 0.32, 0.30);
      else if (p.kind === 'pot') lit(p.x, y - 40, 240, 0.34, 0.17, 0.05);
      else if (p.kind === 'milk') lit(p.x, y - 20, 190, 0.08, 0.22, 0.02);
      else if (p.kind === 'snack' || p.kind === 'blender') lit(p.x, y - 20, 150, 0.22, 0.17, 0.08);
      else if (p.kind === 'cloche') lit(p.x, y - 60, 300, 0.18, 0.18, 0.24);
    }
    // The cake carries its own candles.
    if (run.boss && !run.boss.dead) { const b = run.boss, y = Y(b.y, L.height(b.x, b.y)) - (b.up || 0) * RISE, w = 14 * Math.sin(clock * 9); lit(b.x, y - 70, 400 + w, 0.18, 0.13, 0.09); lit(b.x, y - 170, 170 + w, 0.13, 0.08, 0.02); }
    for (let i = 0; i < lights.length; i += 6) lit(lights[i], lights[i + 1], lights[i + 2], lights[i + 3], lights[i + 4], lights[i + 5]);
    for (const b of bits) if (b.lamp) { const c = parseInt(b.c.slice(1), 16), a = 1 - b.age / b.life; lit(b.x, Y(b.y, b.z), b.r2 * 2.4, (c >> 16) / 255 * a * 0.42, (c >> 8 & 255) / 255 * a * 0.42, (c & 255) / 255 * a * 0.42); }
    q.flush(view, tex);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.blendFunc(gl.DST_COLOR, gl.SRC_COLOR);
    gl.useProgram(lamp.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, glow.t); gl.uniform1i(lamp.at.s, 0);
    const low = Math.max(0, 0.35 - h.hp / run.stat.hp) * 1.6 * (0.7 + 0.3 * Math.sin(clock * 6)), red = Math.min(0.95, hurt * 0.8 + low);
    gl.uniform3f(lamp.at.hurt, red * 0.62, 0, 0);
    gl.bindVertexArray(tri); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // Things that make their own light, then the numbers
    for (const p of L.props) if (p.kind === 'candle') { const y = Y(p.y, p.z); if (seen(p.x, y, 200)) { const f = Math.sin(clock * 13 + p.x) * 0.08 + Math.sin(clock * 29) * 0.05, ty_ = y - 1.98 * 64 * RISE; daub('core', p.x + 1, ty_ - 10, 74, 74, rgba(1, 0.62, 0.22, 0.5 + f), 1); daub('flame', p.x + 1.5, ty_ - 9, 7.5, 14 * (1 + f), rgba(1, 0.80, 0.36, 1), 0.7); daub('flame', p.x + 1.5, ty_ - 4, 3.6, 7.5, rgba(1, 1, 0.9, 1), 0.7); } }
    for (const z of run.zones) if (z.kind === 'fire') { const y = Y(z.y, L.height(z.x, z.y)); if (seen(z.x, y, 40)) flames(z, y); }
    for (const f of run.foes) if (f.burn > 0) { const y = Y(f.y, L.height(f.x, f.y)); if (seen(f.x, y, 30)) for (let i = 0; i < (f.r > 24 ? 3 : 1); i++) { const s = Math.sin(clock * 15 + f.id + i * 2); daub('flame', f.x + s * f.r * 0.35 + (i - 0.5) * f.r * 0.5, y - f.r * 1.1 - i * 5, f.r * 0.44, f.r * (0.72 + 0.14 * s), rgba(1, 0.56, 0.16, 0.85), 0.8); } }
    for (const s of run.spit) { const y = Y(s.y, L.height(s.x, s.y) + 15); if (!seen(s.x, y, 20)) continue; { const b = 1 + 0.07 * Math.sin(clock * 20 + s.x); daub('disc', s.x, y, 14.5 * b, 14.5 * b, rgba(0.07, 0.02, 0.09)); daub('disc', s.x, y, 10.8 * b, 10.8 * b, rgba(0.72, 1, 0.12)); daub('disc', s.x - 1, y - 2, 4.6, 4.6, rgba(1, 1, 0.9)); } daub('soft', s.x, y, 5, 5, rgba(1, 1, 0.85, 1), 0.8); }
    if (h.kind === 'chik' && h.pressure > 0.75) daub('core', h.x, Y(h.y, h.z) - 26, 46 + 5 * Math.sin(clock * 24), 46, rgba(0.6, 1, 0.9, (h.pressure - 0.75) * 1.7), 1);
    for (const b of bits) if (b.light) mote(b);
    for (const m of marks) if (m.dab) ring(m, 0.35);
    life(h);
    for (const n of nums) number(n);
    q.flush(view, tex);
    age(dt);
  }

  let ghost = null;
  // Freshness rides under your feet, where your eyes already are.
  function life(h) {
    const v = Math.max(0, h.hp / run.stat.hp), y = Y(h.y, run.land.height(h.x, h.y)) + 27;
    if (v > 0.995) return;
    daub('white', h.x, y, 25, 4.6, rgba(0.05, 0.01, 0.04, 0.95));
    daub('white', h.x - 23 + 23 * v, y, 23 * v, 2.7, v < 0.35 ? rgba(1, 0.42, 0.20) : rgba(0.56, 0.86, 0.32), 0.45);
  }
  const KINDS = [
    (p, y) => {
      const wait = p.stay ? 1 + Math.sin(clock * 34) * 0.02 : 1;
      let name = p.kind;
      if (p.used) name = p.kind === 'snack' ? 'snack-open' : p.kind === 'cloche' ? 'cloche-open' : p.kind;
      const tall = {bottle: 330, cup: 110, jam: 110, vending: 160, blender: 150, cloche: 150, candle: 130, snack: 90, milk: 130, pot: 100}[p.kind], h = run.hero, hides = tall && h.y < p.y && h.y > p.y - tall && Math.abs(h.x - p.x) < (p.r || 40) + 30;
      p.fade = (p.fade ?? 1) + ((hides ? 0.4 : 1) - (p.fade ?? 1)) * 0.12;
      const spent = p.used && (p.kind === 'pot' || p.kind === 'blender' || p.kind === 'milk') ? 0.62 : 1;
      put('table', 0, name, p.x, y, 1, {sx: wait, sy: 2 - wait, c: rgba(spent, spent, spent, p.fade)});
    },
    (f, y) => {
      if (f.boss) { const s = f.mode === 'crouch' ? 0.82 : f.mode === 'dash' ? 0.94 + 0.05 * Math.sin(clock * 40) : 1 + 0.025 * Math.sin(clock * 5), up = f.up * RISE; put('table', 0, `cake${f.tier}/0-0`, f.x, y - up, f.tier === 1 ? 1.12 : 1, {sx: 2 - s, sy: s, flash: f.flash * 0.22, turn: f.mode === 'dash' ? f.ax * 0.14 : Math.sin(clock * 3) * 0.02}); return; }
      const a = f.frozen > 0 ? f.look_ ?? 1.57 : (f.look_ = Math.atan2(f.vy, f.vx || 0.001)), o = Math.round(((a / Math.PI * 180) + 360 - 90) / 45) % 8, d = o <= 4 ? o : 8 - o, flip = o > 0 && o < 4;
      const step = f.frozen > 0 ? 0 : f.age, k = f.r / FOES[f.kind].r;
      let frame = 0, sx = 1, sy = 1, up = 0;
      if (f.kind === 'mold') { const b = Math.abs(Math.sin(step * 7)); up = b * 6; sx = 1.09 - b * 0.12; sy = 0.9 + b * 0.15; frame = f.look * 2 + (step * 4 & 1); }
      else if (f.kind === 'fly') { frame = step * 22 & 1; up = 26 + 5 * Math.sin(step * 6); }
      else if (f.kind === 'bread') { frame = f.state === 'aim' ? 0 : (step * (f.state === 'rush' ? 16 : 7) | 0) % 4; if (f.state === 'aim') { sx = 1.08; sy = 0.9; } }
      else if (f.kind === 'tomato') { const b = Math.abs(Math.sin(step * 4)); frame = (step * 5 | 0) % 4; sy = 0.93 + b * 0.1; sx = 1.06 - b * 0.08; up = b * 5; }
      else if (f.kind === 'spore') { sy = 1 - (f.puff || 0) * 0.22; sx = 1 + (f.puff || 0) * 0.2; }
      const c = f.frozen > 0 ? rgba(0.62, 0.90, 1) : f.glaze > 0 ? rgba(1, 0.78, 0.84) : f.slow > 0 ? rgba(0.92, 0.85, 0.68) : 0xffffffff;
      if (f.elite) daub('thin', f.x, y, f.r * 1.5, f.r * 1.5 * FLAT, rgba(1, 0.80, 0.25, 0.95), 0.4);
      if (f.kind !== 'fly') put('table', 0, `${f.kind}/${frame}-${d}`, f.x, y - up - 2.1, k, {sx, sy, flip, c: rgba(0.62, 0.95, 0.86, 0.75), flash: 1});
      put('table', 0, `${f.kind}/${frame}-${d}`, f.x, y - up, k, {sx, sy, flip, c, flash: Math.max(f.flash * 0.75, f.frozen > 0 ? 0.22 : 0)});
      if (f.kind === 'fly') return;
      if (f.elite && f.hp < f.max) { const w = f.r * 1.1, yy = y - f.r * 2.5; daub('white', f.x, yy, w + 1.5, 3.5, rgba(0.1, 0.03, 0.06, 0.85)); daub('white', f.x - w + w * f.hp / f.max, yy, w * f.hp / f.max, 2, rgba(0.80, 1, 0.24)); }
    },
    (s, y) => { const pop = Math.min(1, (run.t - s.born) * 5), b = Math.sin(clock * 3 + s.x) * 1.5; daub('soft', s.x, y - 7 - b, 15, 15, rgba(1, 0.80, 0.30, 0.42 * pop), 1); put('table', 0, 'b/star1', s.x, y - 7 - b, (s.n > 9 ? 0.48 : s.n > 2 ? 0.37 : 0.28) * pop, {turn: Math.sin(clock * 2 + s.y) * 0.4, c: rgba(1, 0.92, 0.62), glow: 0.35, flash: Math.sin(clock * 3 + s.x * 0.7) > 0.96 ? 0.7 : 0.1}); },
    (s, y) => { const w = Math.cos(clock * 4 + s.x); put('table', 0, 'b/coin', s.x, y - 9, s.n > 1 ? 0.5 : 0.38, {sx: 0.35 + 0.65 * Math.abs(w), flash: Math.abs(w) > 0.96 ? 0.6 : 0}); },
    (s, y) => { const b = Math.sin(clock * 3.4) * 4; daub('soft', s.x, y, 24, 15, rgba(1, 0.85, 0.4, 0.4), 1); put('table', 0, s.kind === 'box' ? 'snack' : s.kind === 'berry' ? 'b/treat' : 'b/spoon', s.x, y - 9 - b, s.kind === 'box' ? 0.72 : 0.8); },
    (s, y) => {
      const a = Math.atan2(s.vy * FLAT, s.vx), k = s.r / 10, T = clock * 9 + s.spin, dim = s.echo ? rgba(1, 0.86, 0.9, 0.8) : 0xffffffff;
      if (s.kind === 'foam') { const g = 0.45 + Math.min(1, s.age * 5) * 0.55, fade = Math.min(1, (s.life - s.age) * 6); put('table', 0, 'b/foam', s.x, y, k * 0.52 * g, {turn: s.spin, c: rgba(1, 1, 1, fade * 0.72)}); }
      else if (s.kind === 'icicle') put('table', 0, 'b/ice', s.x, y, k * 0.62, {turn: a, c: dim, flash: 0.1});
      else if (s.kind === 'shard' || s.kind === 'crystal') put('table', 0, s.kind === 'shard' ? 'b/shard' : 'b/ice', s.x, y, k * 0.42, {turn: s.kind === 'shard' ? T : a, flash: 0.15});
      else if (s.kind === 'kernel') put('table', 0, 'b/puff', s.x, y, k * 0.42, {turn: T, c: s.echo ? dim : rgba(1, 1, 1, 0.8)});
      else if (s.kind === 'grain') put('table', 0, 'b/grain', s.x, y, k * 0.46, {turn: T, c: dim, flash: 0.15});
      else if (s.kind === 'pea') put('table', 0, 'b/pea', s.x, y - Math.abs(Math.sin(s.age * 14)) * 9, k * 0.40, {c: rgba(0.50, 0.66, 0.44)});
      else if (s.kind === 'lemon') { daub('soft', s.x, y, s.r * 1.7, s.r * 1.4, rgba(1, 0.9, 0.3, 0.3), 1); put('table', 0, 'b/slice', s.x, y, k * 0.36, {turn: clock * 17, c: dim}); }
      else if (s.kind === 'candy') put('table', 0, 'b/star' + s.c, s.x, y, 0.5, {turn: T, flash: 0.2});
      else if (s.kind === 'honey') put('table', 0, 'b/blob', s.x, y, 0.75, {turn: T, c: dim});
    },
    () => {},
    (o, y) => {
      const h = run.hero, d = ((Math.round(h.face / (Math.PI / 4)) % 8) + 8) % 8, stride = run.tally.dist / 78;
      const frame = h.air ? 6 : h.slide || h.onButter && h.v > RUN * 1.4 ? 7 : h.v > 26 ? Math.floor((stride % 1) * 6) : 0;
      const s = 1.34 * (h.kind === 'kkong' ? 0.62 + 0.38 * h.body : 1), sq = stretch * 0.16, blink = h.safe > 0 && h.safe < 0.6 && (clock * 16 & 1) ? 0.55 : 1, shakes = h.kind === 'chik' && h.pressure > 0.7 ? Math.sin(clock * 70) * (h.pressure - 0.6) * 3.4 : 0;
      if (h.v > RUN * 1.35 && !still) for (let i = 1; i < 4; i++) put(heroKind, 1, `${frame}-${d}`, h.x - h.vx * 0.022 * i, y - (-h.vy * 0.022 * i) * -FLAT, s, {c: rgba(1, 1, 1, 0.20 - i * 0.045), sx: 1 - sq, sy: 1 + sq});
      // A white edge, like a cut-out sticker, so the one that is you is never lost among the crockery.
      const lean = h.air && h.kind !== 'chik' ? h.vx * 0.0004 : 0;
      for (let i = 0; i < 8; i++) put(heroKind, 1, `${frame}-${d}`, h.x + shakes + Math.cos(i * 0.7854) * 2.3, y + 1 + Math.sin(i * 0.7854) * 2.3, s, {sx: 1 - sq, sy: 1 + sq, turn: lean, flash: 1, glow: 0.35, c: rgba(1, 1, 1, h.kind === 'kkong' ? 0.3 : 1)});
      put(heroKind, 1, `${frame}-${d}`, h.x + shakes, y + 1, s, {sx: 1 - sq, sy: 1 + sq, turn: lean, c: rgba(1, 1, 1, blink), flash: hurt > 0.75 ? 0.8 : 0});
      // Drawn again after everything else: invisible in the open, a ghost of you when something stands in front.
      ghost = () => put(heroKind, 1, `${frame}-${d}`, h.x + shakes, y + 1, s, {sx: 1 - sq, sy: 1 + sq, turn: lean, c: rgba(1, 1, 1, 0.55 * blink)});
    },
  ];
  function flames(z, y) { const a = Math.min(1, z.life * 2.2), k = z.r / 24; for (let i = 0; i < 2; i++) { const s = Math.sin(clock * 12 + z.x + i * 2.3), H = (15 + 5 * s) * k; daub('flame', z.x + (i - 0.5) * z.r * 0.8 + s * 2, y - H * 0.6, 9 * k, H, rgba(1, 0.45 + 0.1 * s, 0.10, 0.85 * a), 0.85); } daub('flame', z.x, y - 7 * k, 5 * k, 9 * k, rgba(1, 0.88, 0.45, 0.9 * a), 0.85); }
  function gauge(h, z, v, c) {
    const n = 22, y = Y(h.y, z) + 2, on = Math.round(n * v);
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i / n * 6.2832; daub('disc', h.x + Math.cos(a) * 31, y + Math.sin(a) * 31 * FLAT, i < on ? 2.7 : 1.7, i < on ? 2.3 : 1.4, i < on ? hex(c) : rgba(0.12, 0.04, 0.07, 0.55), i < on ? 0.4 : 0); }
  }
  const strand = (pts, w, c, light, lift = 5) => { const d = dab.white; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], ya = Y(a.y, run.land.height(a.x, a.y) + lift), yb = Y(b.y, run.land.height(b.x, b.y) + lift), l = Math.hypot(b.x - a.x, yb - ya), t = Math.atan2(yb - ya, b.x - a.x); q.add(2, a.x, ya, -1, -w, l + 1.5, w, Math.cos(t), Math.sin(t), d[0], d[1], d[2], d[3], c, 0, light); } };
  function trail(h) {
    if (h.kind !== 'jjuk' || h.trail.length < 2) return;
    const pts = [...h.trail, {x: h.x, y: h.y}];
    strand(pts, 5.4, rgba(0.35, 0.13, 0.02, 0.55), 0, 0);
    strand(pts, 4.6, rgba(0.96, 0.62, 0.10), 0);
    strand(pts, 1.5, rgba(1, 0.93, 0.62, 0.95), 0.2, 7.5);
    // Where the ring began, so the way to close it is plain.
    const s = pts[0], y = Y(s.y, run.land.height(s.x, s.y) + 6);
    if (pts.length > 10) { daub('disc', s.x, y, 8, 7, rgba(1, 0.80, 0.25)); daub('thin', s.x, y, 16 + 3 * Math.sin(clock * 6), 13, rgba(1, 0.93, 0.6, 0.8), 0.5); }
  }
  function ring(m, light = 0) {
    const k = m.age / m.life, e = 1 - (1 - k) ** 3;
    if (m.loop) {
      if (light) return;
      const pts = m.loop.map(p => ({x: p.x + (m.x - p.x) * e * 0.9, y: p.y + (m.y - p.y) * e * 0.9}));
      pts.push(pts[0]);
      strand(pts, 7 * (1 - k * 0.4), rgba(1, 0.72, 0.16, 1), 0); strand(pts, 2.4, rgba(1, 0.97, 0.8), 0.4, 8);
      return;
    }
    const r = m.r + (m.r2 - m.r) * e, y = Y(m.y, run.land.height(m.x, m.y));
    daub(m.dab, m.x, y, r, r * FLAT, hex(m.c, (1 - k) * (light ? 0.5 : 0.8)), light ? 1 : 0.2);
  }
  function mote(b) {
    const k = b.age / b.life, r = b.r2 ? b.r + (b.r2 - b.r) * k : b.r * (1 - k * k), y = Y(b.y, b.z);
    if (b.sprite) put('table', 0, b.sprite, b.x, y, b.r / 20 * (1 - k * 0.6), {turn: b.turn + b.spin * b.age, c: rgba(1, 1, 1, Math.min(1, (1 - k) * 3))});
    else daub(b.dab, b.x, y, r, r * (b.flat || 1), hex(b.c, b.a * (b.r2 ? 1 - k : Math.min(1, (1 - k) * 2))), b.light, b.turn + b.spin * b.age);
  }
  function number(n) {
    const k = n.age / 0.62, s = (n.crit ? 11.5 : 7.6) * (n.age < 0.09 ? 0.6 + n.age * 8 : 1.3 - Math.min(0.3, (n.age - 0.09) * 3)), t = String(n.n), w = s * 0.92, y = Y(n.y, n.z) - 26 * (1 - (1 - k) ** 2);
    for (let i = 0; i < t.length; i++) daub('n' + t[i], n.x + (i - (t.length - 1) / 2) * w, y, s * 0.62, s, hex(n.c, Math.min(1, (1 - k) * 2.5)));
  }
  function age(dt) {
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; if ((b.age += dt) > b.life) { bits[i] = bits[bits.length - 1]; bits.pop(); continue; } const k = Math.exp(-b.drag * dt); b.vx *= k; b.vy *= k; b.vz -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.g > 100) { const f = run.land.height(b.x, b.y) + 2; if (b.z < f) { b.z = f; b.vz *= -0.35; } } }
    for (let i = marks.length - 1; i >= 0; i--) if ((marks[i].age += dt) > marks[i].life) marks.splice(i, 1);
    for (let i = nums.length - 1; i >= 0; i--) if ((nums[i].age += dt) > 0.62) nums.splice(i, 1);
  }
  return {
    lay, size, draw, react, cam, gl, get drawn() { return q.count; }, still: v => { still = v; },
    // Where a point on the table is on the screen, in CSS pixels.
    screen: (x, y, z = run.land.height(x, y)) => [(x - cam.sx) * cam.zoom + cam.w / 2, (Y(y, z) - cam.sy) * cam.zoom + cam.h / 2],
  };
}
