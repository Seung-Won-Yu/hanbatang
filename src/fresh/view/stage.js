// Draws one run. Reads the rules' state and events; never changes them.
import {program, quads, rgba, hex, target, texture} from './gl.js';
import {paintDabs} from './dabs.js';
import {cell, FRAMES, MARK} from './strokes.js';
import {CELL, N, QUARTERS, SIZE} from '../rules/land.js';
import {FOES, NIGHT, RUN} from '../rules/run.js';
import {RELICS, WAYS} from '../rules/goods.js';

const FLAT = Math.sin(50 * Math.PI / 180), RISE = Math.cos(50 * Math.PI / 180);
const FIVE = ['#ff5a48', '#ffc93a', '#fffaf0', '#5aa8ff', '#9a86ff'];

const LAND_VERT = `
  layout(location=0) in vec4 a; uniform vec4 view; uniform float n,cell; out vec2 w; out vec3 s;
  void main(){ float i=mod(float(gl_VertexID),n), j=floor(float(gl_VertexID)/n); w=vec2(i,j)*cell; s=a.yzw;
    vec2 p=vec2(w.x,w.y*${FLAT.toFixed(5)}-a.x*${RISE.toFixed(5)}); gl_Position=vec4((p-view.xy)*view.zw,0.,1.); }`;
const LAND_FRAG = `
  in vec2 w; in vec3 s; out vec4 o; uniform sampler2D spill; uniform float size,cell,time,fine; uniform vec3 hub,order;
  float hash(vec2 p){ p=fract(p*vec2(.1031,.103)); p+=dot(p,p.yx+33.3); return fract((p.x+p.y)*p.y); }
  float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
  vec3 leaf(vec2 p, float many){ vec2 i=floor(p), f=fract(p)-.5; float h=hash(i), a=h*40.; f-=(vec2(hash(i+3.1),hash(i+7.7))-.5)*.5; f=mat2(cos(a),-sin(a),sin(a),cos(a))*f;
    float r=length(f), t=atan(f.x,f.y), on=step(hash(i+1.7),many)*smoothstep(.40,.36,r+.10*abs(t)*.55)*smoothstep(1.35,1.2,abs(t)); return vec3(on, .72+.5*hash(i+5.5)-.25*abs(t)*.4, h); }
  vec4 wet(vec2 p){ return texture(spill,(p/cell+.5)/(size/cell+1.)); }
  // Each quarter has its own grass: dry straw in the market, gold on the ridge, blue-green in the grove.
  vec3 turf(float k, float broad){ return k<.5?mix(vec3(.235,.265,.165),vec3(.365,.360,.200),broad):k<1.5?mix(vec3(.175,.300,.140),vec3(.355,.420,.165),broad):mix(vec3(.070,.225,.205),vec3(.140,.335,.265),broad); }
  void main(){
    float edge=min(min(w.x,w.y),min(size-w.x,size-w.y));
    vec2 out_=w-hub.xy; float far=length(out_), turn=mod((atan(out_.y,out_.x)+.24*sin(far*.0019+1.)+.1*sin(far*.0053)-hub.z)/6.2831853*3.+6.,3.);
    float here=floor(turn), off=fract(turn), rim=min(off,1.-off)*far*2.0944, there=mod(here+(off>.5?1.:2.),3.);
    float kh=here<.5?order.x:here<1.5?order.y:order.z, kt=there<.5?order.x:there<1.5?order.y:order.z;
    vec2 g=s.xy; vec4 q=wet(w); float e=7., rough=(noise(w*.06)-.5)*.30+(noise(w*.19)-.5)*.12;
    // Grass: broad drifts of tone, then blades that lean downhill, then a few flowers.
    float broad=noise(w*.0052)*.6+noise(w*.014+7.)*.4, mid=noise(w*.045);
    float tone=smoothstep(.25,.75,broad), seam=.5-.5*smoothstep(0.,130.,rim+(noise(w*.02+5.)-.5)*110.);
    vec3 col=mix(turf(kh,tone),turf(kt,tone),seam);
    col=mix(col,col*vec3(1.32,1.16,.86),smoothstep(.60,.82,noise(w*.0085+31.))*.5);
    float blades=noise(vec2(w.x*.42+noise(w*.05)*5.,w.y*.085))*.6+noise(vec2(w.x*.9,w.y*.16+3.))*.4;
    col*=.80+.20*mid+(blades-.5)*.46*fine;
    vec2 fc=floor(w/26.), ff=fract(w/26.)-.5; float fh=hash(fc); ff-=(vec2(hash(fc+2.),hash(fc+5.))-.5)*.7;
    float bloom=step(.955,fh)*smoothstep(.115,.07,length(ff)); col=mix(col,fh>.98?vec3(.95,.80,.42):vec3(.80,.86,.92),bloom*.85);
    // Trodden earth
    float path=smoothstep(.34,.60,q.w+rough*.9); vec3 earth=mix(vec3(.470,.345,.225),vec3(.590,.455,.310),noise(w*.03))*(.86+.13*noise(mat2(.8,.6,-.6,.8)*w*.21)+.11*noise(mat2(.5,-.87,.87,.5)*w*.47+9.));
    vec2 pc=floor(w/17.), pf=fract(w/17.)-.5; pf-=(vec2(hash(pc+4.),hash(pc+8.))-.5)*.6; float peb=step(.80,hash(pc+1.))*smoothstep(.20,.12,length(pf*vec2(1.,1.3)))*fine; earth=mix(earth,vec3(.62,.56,.47)*(.8+.4*hash(pc)),peb*.7); col=mix(col,earth,path*.92); col*=1.-.20*smoothstep(.20,.36,q.w+rough*.9)*(1.-path);
    vec4 lx=wet(w+vec2(e,0))-wet(w-vec2(e,0)), ly=wet(w+vec2(0,e))-wet(w-vec2(0,e));
    vec3 L=normalize(vec3(-.55,-.42,.72)), H=normalize(L+vec3(0.,.55,.83));
    float wa=smoothstep(.40,.47,q.z+rough*.8), mu=smoothstep(.40,.46,q.y+rough);
    float rimm=smoothstep(.72,.42,q.y+rough);
    vec2 g2=g; g2+=vec2(lx.y,ly.y)*-1.1*mu*rimm - vec2(lx.z,ly.z)*-.5*wa;
    g2+=(vec2(noise(w*.055+time*.5),noise(w*.055+9.-time*.4))-.5)*(wa*.22+mu*.12);
    float lip=smoothstep(.30,.42,q.z+rough*.8)*(1.-wa); col=mix(col,vec3(.42,.43,.38)*(.8+.4*noise(w*.2)),lip*.75);
    col=mix(col,mix(vec3(.215,.470,.560),vec3(.105,.290,.430),smoothstep(.45,.85,q.z)),wa);
    col=mix(col,mix(vec3(.225,.150,.105),vec3(.135,.085,.065),smoothstep(.5,.9,q.y)),mu*.96);
    vec3 n=normalize(vec3(-g2*1.7,1.)); float d=max(dot(n,L),0.)/L.z;
    float shade=mix(.38,1.,d); shade=mix(shade,shade*shade,.35);
    col*=shade*(1.+clamp(s.z,-1.,1.)*.55);
    // Ginkgo leaves lie on top, thick in the middle of the drift.
    if(q.x>.06){ float many=smoothstep(.16,.86,q.x+rough*.6+(noise(w*.017+3.)-.5)*.75*(1.-q.x*.4)); col*=1.-.30*many;
      for(int k=0;k<3;k++){ float z=float(k); vec3 l=leaf(w/(13.-z*1.6)+z*17.3,many*(.72+.2*z)); vec3 c=mix(vec3(.93,.60,.07),vec3(1.,.83,.24),l.z)*l.y; col=mix(col,c*(.62+.38*shade),l.x); } }
    vec3 ns=normalize(vec3(-g2*1.35,1.)); float hl=max(dot(ns,H),0.);
    col+=vec3(.80,.90,1.)*(pow(hl,90.)*wa*.55+pow(hl,18.)*wa*.07+pow(hl,60.)*mu*.40);
    // The hills end in mist.
    float mist=smoothstep(215.,60.,edge+90.*(noise(w*.007+time*.02)-.5))*.92;
    o=vec4(mix(col*vec3(1.20,1.17,1.12),vec3(.115,.165,.215),mist),1.);
  }`;

export function openStage(canvas, art) {
  const gl = canvas.getContext('webgl2', {alpha: false, antialias: false, powerPreference: 'high-performance'});
  if (!gl) throw new Error('webgl2');
  const land = program(gl, LAND_VERT, LAND_FRAG), q = quads(gl), dabs = paintDabs(), tDabs = texture(gl, dabs.canvas, {mip: true}), tTable = texture(gl, art.table, {mip: true}), tCuts = texture(gl, art.fx, {mip: true, ready: true});
  const lamp = program(gl, `layout(location=0) in vec2 a; out vec2 uv; void main(){ uv=a*.5+.5; gl_Position=vec4(a,0.,1.); }`,
    `in vec2 uv; out vec4 o; uniform sampler2D s; uniform vec3 hurt; void main(){ vec2 p=uv-.5; vec3 c=texture(s,uv).rgb; float m=max(c.r,max(c.g,c.b)); if(m>.52) c*=(.52+(m-.52)*.36)/m; float v=smoothstep(.95,.30,length(p*vec2(1.,.92))); c*=mix(.52,1.,v); float e=smoothstep(.36,.74,length(p)); c=mix(c,vec3(.72,.07,.09),e*hurt.x); o=vec4(c,1.); }`);
  const tri = gl.createVertexArray(), tb = gl.createBuffer();
  gl.bindVertexArray(tri); gl.bindBuffer(gl.ARRAY_BUFFER, tb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  let tHero = null, heroKind = null, ground = null, spillTex = null, run = null, glow = null;
  const cam = {x: 0, y: 0, zoom: 1, w: 1, h: 1, dpr: 1, shake: 0, sx: 0, sy: 0}, bits = [], marks = [], nums = [], blows = [];
  let still = false, clock = 0, hurt = 0, stretch = 0, thick = 0, slam = 0;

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
  const cut = (name, frame, x, y, rx, ry, c, turn = 0, flash = 0) => { const d = cell(name, frame); q.add(3, x, y, -rx, -ry, rx, ry, turn ? Math.cos(turn) : 1, turn ? Math.sin(turn) : 0, d[0], d[1], d[2], d[3], c, flash); };
  const fire = (x, y, w, h, seed, c = 0xffffffff) => cut('flame', (clock * 15 + seed * 3.7 | 0) % FRAMES, x, y - h * 1.02, w * 1.35, h * 1.2, c);
  const Y = (y, z) => y * FLAT - z * RISE;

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
    if (run) run.eye = {x: w / 2 / cam.base, y: h / 2 / cam.base / FLAT};
    if (run) run.reach = Math.max(500, Math.min(760, Math.max(w / 2 / cam.base, h / 2 / cam.base / FLAT) + 70));
  }

  // ---- effects
  const spray = (n, make) => { for (let i = 0; i < n && bits.length < 1300; i++) bits.push({x: 0, y: 0, z: 8, vx: 0, vy: 0, vz: 0, g: 620, life: 0.5, r: 6, r2: 0, c: '#ffffff', a: 1, dab: 'soft', light: 0, turn: 0, spin: 0, drag: 2.4, ...make(i), age: 0}); };
  const R = (a, b) => a + (b - a) * Math.random();
  // A cut-out effect: eight pictures over its life. `lie` lays it on the grass under everybody's feet.
  let burst = 0;  // three shapes of fire, taken in turn
  const ROOM = {petal: 5, petal2: 5, petal3: 5, star: 22, cloud: 44, knot: 8, swell: 8, coin: 8, briar: 14, zap: 12, bolt: 7, swipe: 4, enso: 12, dart: 10};
  const blow = (name, x, y, r, life, o = {}) => { let n = 0; for (const b of blows) if (b.name === name) n++; if (n < ROOM[name]) blows.push({name, x, y, r, life, z: o.z ?? run.land.height(x, y), c: hex(o.c ?? '#ffffff'), turn: o.turn ?? 0, lie: o.lie, from: o.from, age: -(o.wait ?? 0)}); };
  const lamp_ = (x, y, z, r, c, life = 0.22) => still || spray(1, () => ({x, y, z, life, g: 0, r, r2: r, c, a: 0, light: 1, lamp: 1}));
  const SOUL = {crowd: '#f6f1e4', brute: '#c39ae0', drowned: '#a6e4da', wisp: '#d2adff', gloom: '#a79fca', serpent: '#ffb36e'};
  // How a fallen ghost takes the next one with it. Each of the six ways has its own shape.
  const CHAIN = {
    rocket: e => { const wait = e.from ? 0.24 : 0; if (wait) blow('dart', e.x, e.y, 27, wait, {from: e.from}); blow(['petal', 'petal2', 'petal3'][burst++ % 3], e.x, e.y, e.r * R(1.02, 1.28), 0.42, {turn: R(-0.7, 0.7), wait}); if (!wait) lamp_(e.x, e.y, 10, e.r * 1.2, '#ff9a3a', 0.3); },
    bolt: e => { if (e.from) blow('bolt', e.x, e.y, 15, 0.22, {from: e.from}); blow('zap', e.x, e.y, e.r, 0.34, {lie: 1, wait: 0.03}); blow('star', e.x, e.y, e.r * 0.55, 0.2, {z: run.land.height(e.x, e.y) + 16, wait: 0.03}); lamp_(e.x, e.y, 20, e.r * 1.5, '#a9c4ff'); },
    rope: e => blow('knot', e.x, e.y, e.r * 1.1, 0.62, {lie: 1}),
    tteok: e => blow('swell', e.x, e.y, e.r * 1.08, 0.46, {lie: 1}),
    coins: e => { blow('coin', e.x, e.y, e.r * 0.9, 0.42, {z: run.land.height(e.x, e.y) + 12}); lamp_(e.x, e.y, 10, e.r, '#ffd45a'); },
    thorn: e => blow('briar', e.x, e.y, e.r, 0.5),
  };
  function react(events) {
    let stars = 0;
    for (const e of events) switch (e.t) {
      case 'chain': CHAIN[e.kind](e); break;
      case 'swing': blow('swipe', e.x, e.y, Math.min(112, 62 * e.size), 0.22, {z: run.land.height(e.x, e.y) + 18, c: e.c, turn: Math.atan2(Math.sin(e.a) * FLAT, Math.cos(e.a)) - 0.1}); break;
      case 'hit':
        if (!e.dot && stars < 5 && (e.crit || thick < 0.5 || Math.random() < 0.25)) { stars++; blow('star', e.x + R(-6, 6), e.y, e.crit ? 28 : 13, e.crit ? 0.24 : 0.15, {z: run.land.height(e.x, e.y) + R(12, 26), turn: R(0, 6), c: e.crit ? '#fff0b0' : '#ffffff'}); }
        if (e.big) { const m = nums.find(m => m.age < 0.22 && Math.abs(m.x - e.x) < 34 + thick * 40 && Math.abs(m.y - e.y) < 30 + thick * 34); if (m) { m.n += Math.round(e.n); m.crit ||= e.crit; if (e.crit) m.c = '#ffd23f'; break; } }
        if (nums.length < 12 && !e.dot && e.big) nums.push({x: e.x + R(-9, 9), y: e.y, z: 34 + run.land.height(e.x, e.y), n: Math.max(1, Math.round(e.n)), age: 0, crit: e.crit, c: e.crit ? '#ffd23f' : '#ffffff'});
        break;
      case 'fall': {
        const z = run.land.height(e.x, e.y) + e.r * 0.8, big = e.r > 24;
        if (e.stone) spray(big ? 16 : 7, () => ({x: e.x, y: e.y, z, vx: R(-190, 190), vy: R(-190, 190), vz: R(80, 280), life: R(0.35, 0.6), r: R(4, 9), sprite: 'b/shard', spin: R(-9, 9), turn: R(0, 6)}));
        else blow('cloud', e.x, e.y, e.r * 2.5, big ? 0.8 : 0.6, {z, c: SOUL[e.kind] ?? SOUL.crowd});
        if (big) { blow('star', e.x, e.y, e.r * 2, 0.26, {z}); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.6; blow('cloud', e.x + Math.cos(a) * e.r, e.y + Math.sin(a) * e.r, e.r * 0.8, 0.5, {z, c: SOUL[e.kind], wait: 0.05 + i * 0.03}); } }
        if (big) cam.shake = Math.min(1, cam.shake + 0.16);
        break;
      }
      case 'blast': boom(e); break;
      case 'splash': blow('swell', e.x, e.y, e.r * 1.5, 0.5, {lie: 1}); spray(12, () => ({x: e.x, y: e.y, z: run.land.height(e.x, e.y) + 6, vx: R(-150, 150), vy: R(-150, 150), vz: R(120, 300), life: R(0.3, 0.55), r: R(2.5, 5), c: '#bfeaff', dab: 'disc'})); break;
      case 'splat': spray(9, () => ({x: e.x, y: e.y, z: run.land.height(e.x, e.y) + 5, vx: R(-150, 150), vy: R(-150, 150), vz: R(60, 200), life: R(0.3, 0.5), r: R(4, 8), c: '#ffb01f', dab: 'disc'})); break;
      case 'jump': case 'land': { const down = e.t === 'land'; for (const q of down ? [-1, 1, 0.2] : [0]) blow('cloud', e.x + q * 20, e.y + 4, down ? 15 : 12, 0.34, {c: '#e6d6ae'}); if (down) { stretch = -Math.min(1, e.hard); if (e.hard > 0.7) slam = 0.13; } else stretch = 0.8; break; }
      case 'hop': stretch = 1; blow('enso', e.x, e.y, 58 + e.chain * 12, 0.34, {lie: 1, c: ['#ffffff', '#fff0b8', '#ffe07a', '#ffc53d', '#ff9a3d', '#ff6a4a'][e.chain]}); spray(4 + e.chain * 2, () => ({x: e.x, y: e.y, z: run.land.height(e.x, e.y) + 4, vx: R(-190, 190), vy: R(-190, 190), vz: R(60, 160), life: R(0.25, 0.45), r: R(3, 6), c: '#ffe07a', dab: 'spark'})); break;
      case 'full': stretch = 0.6; break;
      case 'orb': spray(2, () => ({x: run.hero.x + R(-10, 10), y: run.hero.y, z: run.hero.z + R(14, 44), vz: R(20, 80), g: 0, life: 0.3, r: R(4, 8), c: FIVE[e.c], dab: 'spark', light: 1, spin: 4})); break;
      case 'wound': hurt = 1; cam.shake = Math.min(1, cam.shake + 0.5); break;
      case 'block': blow('enso', e.x, e.y, 80, 0.3, {lie: 1, c: '#ffe0b0'}); blow('star', e.x, e.y, 46, 0.22, {z: run.hero.z + 24}); break;
      case 'heal': spray(12, () => ({x: e.x + R(-16, 16), y: e.y, z: run.hero.z + R(0, 30), vz: R(40, 110), g: 0, life: R(0.4, 0.8), r: R(4, 9), c: '#ff8f9e', dab: 'spark', light: 0.7})); break;
      case 'freeze': spray(14, () => ({x: e.x + R(-16, 16), y: e.y, z: run.hero.z + R(0, 40), vx: R(-60, 60), vy: R(-60, 60), vz: R(20, 120), g: 100, life: R(0.4, 0.7), r: R(4, 9), c: '#9ff0e0', dab: 'spark', light: 0.8})); break;
      case 'lasso': marks.push({loop: e.loop, x: e.x, y: e.y, life: 0.42, age: 0}); cam.shake = Math.min(1, cam.shake + Math.min(0.5, e.n * 0.03)); break;
      case 'slam': cam.shake = 1; blow('enso', e.x, e.y, 170, 0.45, {lie: 1, c: '#ffd9a0'}); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; blow('cloud', e.x + Math.cos(a) * 96, e.y + Math.sin(a) * 96, 34, 0.5, {c: '#e6d6ae', wait: R(0, 0.06)}); } break;
      case 'tier': cam.shake = 1; spray(60, () => { const a = R(0, 6.3); return {x: e.x, y: e.y, z: run.land.height(e.x, e.y) + R(10, 70), vx: Math.cos(a) * R(60, 420), vy: Math.sin(a) * R(60, 420), vz: R(90, 460), life: R(0.6, 1.1), r: R(8, 22), c: Math.random() < 0.5 ? '#ff8a2a' : '#3a2626', dab: 'disc'}; }); break;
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
  function boom(e) {
    const z = run.land.height(e.x, e.y);
    if (e.kind === 'thump') {
      const big = run.arms[0].big, n = big ? 13 : 8, o = R(0, 6), far = e.r * (big ? 1.05 : 0.75);
      cam.shake = Math.min(1, cam.shake + 0.6); slam = 0.16;
      blow('swipe', run.hero.x, run.hero.y, 104, 0.2, {z: run.hero.z + 30, c: '#ffe2a0', turn: -0.5});
      blow('star', e.x, e.y, e.r * 0.52, 0.24, {z: z + 6, turn: o}); blow('enso', e.x, e.y, e.r, 0.42, {lie: 1, c: '#ffe08a', wait: -0.10}); blow('enso', e.x, e.y, e.r * 1.25, 0.46, {lie: 1, c: '#fff6dc', wait: -0.06});
      for (let i = 0; i < 10; i++) { const a = o + i / 10 * 6.283, d = e.r * R(0.72, 0.95); blow('cloud', e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, R(17, 28), 0.5, {c: '#efe0b8', wait: R(0.02, 0.10)}); }
      lamp_(e.x, e.y, z, e.r * 1.4, '#ffd98a', 0.3);
      marks.push({cracks: Array.from({length: n}, (_, i) => { let a = o + i / n * 6.283 + R(-0.15, 0.15); return [0.05, 0.22, 0.42, 0.62, 0.8, R(0.86, 1)].map(q => { a += R(-0.2, 0.2); return {x: e.x + Math.cos(a) * far * q, y: e.y + Math.sin(a) * far * q}; }); }), x: e.x, y: e.y, life: big ? 1.1 : 0.7, age: 0});
      if (big) spray(30, () => { const a = R(0, 6.3), v = R(60, 330); return {x: e.x, y: e.y, z: z + 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: R(260, 620), life: R(0.7, 1.15), r: R(9, 13), sprite: 'b/coin', turn: R(0, 6), spin: R(-10, 10), drag: 1.2}; });
      spray(22, () => { const a = R(0, 6.3), v = R(80, 460); return {x: e.x, y: e.y, z: z + 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: R(80, 460), life: R(0.45, 0.95), r: R(6, 14), sprite: 'b/shard', turn: R(0, 6), spin: R(-8, 8), drag: 3}; });
    } else if (e.kind === 'puff') { blow('star', e.x, e.y, e.r * 0.72, 0.22, {z: z + 10, turn: R(0, 6)}); blow('cloud', e.x, e.y, e.r * 0.85, 0.42, {z: z + 6, c: '#ffdccf', wait: 0.05}); spray(6, () => { const a = R(0, 6.3); return {x: e.x, y: e.y, z: z + 8, vx: Math.cos(a) * R(60, 230), vy: Math.sin(a) * R(60, 230), vz: R(80, 300), life: R(0.35, 0.65), r: R(7, 12), sprite: 'b/cake', turn: R(0, 6), spin: R(-8, 8)}; }); }
    else if (e.kind === 'bell') { blow('enso', e.x, e.y, e.r, 0.36, {lie: 1, c: '#cdeaf8'}); blow('enso', e.x, e.y, e.r * 0.66, 0.3, {lie: 1, c: '#f4e2a6', wait: 0.04}); }
    else if (e.kind === 'drum') { blow('enso', e.x, e.y, e.r, 0.34, {lie: 1, c: '#ff8a66'}); blow('enso', e.x, e.y, e.r * 0.7, 0.3, {lie: 1, c: '#ffe6bc', wait: 0.05}); }
    else if (e.kind === 'shell') { CHAIN.rocket(e); cam.shake = Math.min(1, cam.shake + 0.08); }
    else blow('enso', e.x, e.y, e.r, 0.32, {lie: 1, c: '#fff3d8'});
  }
  const FLASHY = {star: 2, petal: 2, petal2: 2, petal3: 2, zap: 2, coin: 2, enso: 4};
  // Every warning is the same thing: a crimson patch that fills up inside a bright edge. When it is full, it lands.
  const mark = (which, x, y, rx, ry, c, turn = 0) => cut('ring', which, x, y, rx, ry, c, turn);
  function patch(x, y, r, k) { const pulse = still ? 1 : 0.86 + 0.14 * Math.sin(clock * 22); mark(MARK.disc, x, y, r * 1.06, r * 1.06 * FLAT, rgba(pulse, pulse, pulse)); mark(MARK.fill, x, y, r * 1.06 * k, r * 1.06 * k * FLAT, rgba(1, 1, 1, 0.5 + 0.5 * k)); }
  function lane(x, y, a, l, wide, k) {
    const c = Math.cos(a), v = Math.sin(a), w = wide / 0.88, end = Math.min(l * 0.4, w * 1.1), pulse = still ? 1 : 0.86 + 0.14 * Math.sin(clock * 22), strip = (which, from, to, o, u0 = 0.04, u1 = 0.96) => { const d = cell('ring', which), m = d[2] - d[0]; q.add(3, x, y, from, -w, to, w, c, v, d[0] + m * u0, d[1], d[0] + m * u1, d[3], o); };
    const base = rgba(pulse, pulse, pulse); strip(MARK.lane, 0, l - end, base); strip(MARK.end, l - end, l + w * 0.25, base, 0.02, 1);
    if (k > 0) { const o = 0.55 + 0.45 * k; strip(MARK.rush, 0, (l - end * 0.3) * k, rgba(o, o, o, o)); }
    for (let i = 0, n = Math.max(2, Math.round(l / 62)); i < n; i++) { const t = ((i + (still ? 0.5 : clock * 1.5 % 1)) / n), p = t * (l - end * 0.6), g = Math.min(1, t * 5, (1 - t) * 5); mark(MARK.chevron, x + c * p, y + v * p, wide * 0.75, wide * 0.75, rgba(g, g, g, g), a); }
  }
  function warnings() {
    const {land: L} = run;
    for (const f of run.foes) {
      if (f.state === 'aim' || f.mode === 'aim') { const y = Y(f.y, L.height(f.x, f.y)), ax = f.ax || 0, ay = f.ay || 0; lane(f.x, y, Math.atan2(ay * FLAT, ax), Math.hypot(ax, ay * FLAT) * (f.boss ? 430 : 290), f.boss ? 44 : 20, 1 - Math.max(0, f.wait) / (f.boss ? 0.75 : 0.7)); }
      else if (f.mode === 'leap') patch(f.tx, Y(f.ty, L.height(f.tx, f.ty)), 78, 1 - Math.max(0, f.wait) / 0.8);
    }
    for (const w of run.falls) patch(w.x, Y(w.y, L.height(w.x, w.y)), w.r, 1 - Math.max(0, w.left));
    if (run.rings) for (const r of run.rings) { const y = Y(r.y, L.height(r.x, r.y)); daub('ring', r.x, y, r.r + 18, (r.r + 18) * FLAT, rgba(1, 0.12, 0.30, 0.95), 0.6); daub('thin', r.x, y, r.r + 8, (r.r + 8) * FLAT, rgba(1, 0.86, 0.90, 1), 0.7); }
  }
  function strike(b) {
    if (b.age < 0) return;
    // With motion reduced the bright first frames are left out and the shape itself starts at once.
    const f = Math.max(still ? FLASHY[b.name] ?? 0 : 0, Math.min(FRAMES - 1, b.age / b.life * FRAMES | 0)), y = Y(b.y, b.z);
    // The fire arrow goes up out of one ghost and comes down on the next.
    if (b.name === 'dart') { const t = b.age / b.life, up = v => 96 * Math.sin(v * Math.PI), pos = v => [b.from.x + (b.x - b.from.x) * v, Y(b.from.y + (b.y - b.from.y) * v, run.land.height(b.from.x, b.from.y) + up(v))], [x0, y0] = pos(t), [x1, y1] = pos(t + 0.02); { const a = Math.atan2(y1 - y0, x1 - x0); cut('ember', clock * 24 % FRAMES, x0 - Math.cos(a) * b.r * 0.3, y0 - Math.sin(a) * b.r * 0.3, b.r * 1.5, b.r * 1.2, b.c, a); put('table', 0, 'b/arrow', x0, y0, 0.55, {turn: a}); } return; }
    if (b.from) { const y0 = Y(b.from.y, run.land.height(b.from.x, b.from.y) + 18), y1 = Y(b.y, b.z + 8), l = Math.hypot(b.x - b.from.x, y1 - y0); cut(b.name, f, (b.x + b.from.x) / 2, (y0 + y1) / 2, l / 2, b.r + l * 0.028, b.c, Math.atan2(y1 - y0, b.x - b.from.x)); }
    else if (b.name === 'briar') { const t = b.age / b.life, up = t < 0.16 ? 1.12 * Math.sin(t / 0.16 * 1.571) : t < 0.7 ? 1 + 0.12 * Math.max(0, 1 - (t - 0.16) * 6) : Math.max(0, 1 - (t - 0.7) / 0.3) ** 0.7; if (up > 0.02) put('table', 0, 'b/briar', b.x, y + b.r * 0.12, b.r / 46, {sx: 0.85 + 0.15 * up, sy: up, flash: Math.max(0, 0.55 - t * 3)}); }
    else cut(b.name, f, b.x, y, b.r, b.r * (b.lie ? FLAT : 1), b.c, b.lie ? 0 : b.turn);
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
    const hw = cam.w / 2 / cam.zoom, hh = cam.h / 2 / cam.zoom, room = 36;
    cam.x = hw * 2 > SIZE + room * 2 ? SIZE / 2 : Math.max(hw - room, Math.min(SIZE + room - hw, cam.x));
    cam.y = hh * 2 > SIZE * FLAT + room * 2 ? SIZE * FLAT / 2 : Math.max(hh - room, Math.min(SIZE * FLAT + room - hh, cam.y));
    cam.shake = Math.max(0, cam.shake - dt * 2.4);
    const sh = still ? 0 : cam.shake * cam.shake * 11;
    cam.sx = cam.x + Math.sin(clock * 71) * sh; cam.sy = cam.y + Math.sin(clock * 93) * sh;
    hurt = Math.max(0, hurt - dt * 1.8);
    stretch *= Math.exp(-8 * dt); slam -= dt;
    const view = [cam.sx, cam.sy, 1 / hw, -1 / hh], tex = [tTable, tHero, tDabs, tCuts], x0 = cam.sx - hw, x1 = cam.sx + hw, y0 = cam.sy - hh, y1 = cam.sy + hh;
    const seen = (x, y, r) => x > x0 - r && x < x1 + r && y > y0 - r && y < y1 + r * 1.6;
    q.count = 0;
    lights.length = 0;
    // How thick the crowd is. The thicker, the quieter each ghost is drawn, so you and the shots stand out.
    thick = Math.max(0, Math.min(1, (run.foes.length - 50) / 200));

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.115, 0.165, 0.215, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.disable(gl.BLEND);
    gl.useProgram(land.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, spillTex);
    gl.uniform1i(land.at.spill, 0); gl.uniform4fv(land.at.view, view); gl.uniform1f(land.at.n, N); gl.uniform1f(land.at.cell, CELL); gl.uniform1f(land.at.size, SIZE); gl.uniform1f(land.at.time, clock); gl.uniform3f(land.at.hub, L.start.x, L.start.y, L.turn); gl.uniform3f(land.at.order, ...L.order.map(z => QUARTERS.indexOf(z))); gl.uniform1f(land.at.fine, Math.min(1, cam.zoom * cam.dpr / 1.6));
    const r0 = Math.max(0, Math.floor(y0 / FLAT / CELL) - 1), r1 = Math.min(N - 1, Math.ceil((y1 + 170 * RISE) / FLAT / CELL) + 1);
    gl.bindVertexArray(ground.vao);
    if (r1 > r0) gl.drawElements(gl.TRIANGLES, (r1 - r0) * (N - 1) * 6, gl.UNSIGNED_INT, r0 * (N - 1) * 24);
    gl.bindVertexArray(null);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // On the grass
    for (const p of L.props) if (p.kind === 'mat') { const y = Y(p.y, p.z); if (seen(p.x, y, 220)) put('table', 0, p.kind, p.x, y); }
    const puddles = [];
    for (const z of run.zones) {
      const y = Y(z.y, L.height(z.x, z.y));
      if (!seen(z.x, y, 90)) continue;
      const a = Math.min(1, z.life * 2.2);
      if (z.kind === 'syrup') puddles.push([z.x, y, z.r * 1.32 * (z.x * 7 & 1 ? -1 : 1), z.r * 1.32 * FLAT * (z.y * 5 & 1 ? -1 : 1), a]);
      else if (z.kind === 'rot') { const wide = z.r * 1.3; mark(MARK.rot, z.x, y, wide * (z.x * 7 & 1 ? -1 : 1), wide * FLAT, rgba(a, a, a, a)); }
      else { daub('soft', z.x, y, z.r * 1.35, z.r * 1.35 * FLAT, z.wide ? rgba(0.9, 0.24, 0.03, 0.17 * a) : rgba(0.12, 0.02, 0.02, 0.6 * a), z.wide ? 0.7 : 0); lights.push(z.x, y, z.r * 3, (z.wide ? 0.16 : 0.42) * a, (z.wide ? 0.05 : 0.17) * a, 0.02 * a); }
    }
    // Every rim first, then every face: a trail of syrup is one long pool, not a stack of plates.
    for (const [x, y, w, t, a] of puddles) mark(MARK.syrup, x, y + 2.5, w * 1.045, t * 1.05, rgba(0.26 * a, 0.17 * a, 0.10 * a, 0.9 * a));
    for (const [x, y, w, t, a] of puddles) mark(MARK.syrup, x, y, w, t, rgba(a, a, a, a));
    for (const m of marks) ring(m);
    for (const b of blows) if (b.lie) strike(b);
    pitch(h);
    stance(h);
    trail(h);
    // Shadows
    for (const f of run.foes) { const y = Y(f.y, L.height(f.x, f.y)); if (!seen(f.x, y, 60)) continue; const r = f.r * (f.kind === 'wisp' ? 0.9 : 1.32); daub('soft', f.x + 3, y + 2, r, r * 0.66, rgba(0.01, 0.03, 0.05, f.boss ? 0.8 : 0.72)); }
    for (const s of run.orbs) { const y = Y(s.y, L.height(s.x, s.y)); if (seen(s.x, y, 12)) daub('soft', s.x, y + 1, 8, 5, rgba(0.01, 0.03, 0.05, 0.6)); }
    const gz = L.height(h.x, h.y), lift = h.z - gz, hs = h.kind === 'haetae' ? 0.58 + 0.42 * h.body : 1;
    { const w = (26 - Math.min(12, lift * 0.07)) * hs; daub('soft', h.x + lift * 0.25, Y(h.y, gz) + 2 + lift * 0.1, w, w * 0.66, rgba(0.01, 0.03, 0.05, 0.85 - Math.min(0.45, lift * 0.003))); }
    if (lift < 6) daub('disc', h.x, Y(h.y, gz) + 2, 25 * hs, 25 * hs * FLAT, rgba(1, 0.96, 0.86, 0.34), 0.1); daub('thin', h.x, Y(h.y, gz) + 2, 29, 29 * FLAT, rgba(1, 0.96, 0.86, h.kind === 'dokkaebi' ? 0 : 0.95), 0.4);
    if (h.kind === 'dokkaebi') gauge(h, gz, h.vigor, h.vigor >= 1 ? '#ffffff' : '#ffd23f');
    else if (h.kind === 'rabbit') for (let i = 0; i < h.jumps; i++) daub('spark', h.x - (h.jumps - 1) * 7 + i * 14, Y(h.y, gz) + 18, 8, 8, hex('#ffe9a0'), 0.8, clock * 2);

    // Standing things, far to near
    const list = [];
    for (const p of L.places) { const y = Y(p.lamp.y, p.lamp.z); if (seen(p.lamp.x, y, 100)) list.push([p.lamp.y, 8, p, y]); }
    for (const p of L.props) { if (p.kind === 'mat' || p.kind === 'crocks' && p.used) continue; const y = Y(p.y, p.z); if (seen(p.x, y, 240)) list.push([p.kind === 'dolmen' && p.used ? -1 : p.y, 0, p, y]); }
    for (const f of run.foes) { const y = Y(f.y, L.height(f.x, f.y)); if (seen(f.x, y, 90)) list.push([f.y, 1, f, y]); }
    for (const s of run.orbs) { const y = Y(s.y, L.height(s.x, s.y)); if (seen(s.x, y, 12)) list.push([s.y, 2, s, y]); }
    for (const s of run.coins) { const y = Y(s.y, L.height(s.x, s.y)); if (seen(s.x, y, 12)) list.push([s.y, 3, s, y]); }
    for (const s of run.treats) { const y = Y(s.y, L.height(s.x, s.y)); if (seen(s.x, y, 40)) list.push([s.y, 4, s, y]); }
    for (const s of run.shots) { const y = Y(s.y, L.height(s.x, s.y) + 16 + (s.lob ? Math.sin(Math.min(1, s.age / s.life) * Math.PI) * 130 : 0)); if (seen(s.x, y, 40)) list.push([s.y, 5, s, y]); }
    for (const z of run.zones) if (z.kind === 'fire') { const y = Y(z.y, L.height(z.x, z.y)); if (seen(z.x, y, 40)) list.push([z.y + 4, 6, z, y]); }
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
    const late = run.late ? Math.min(1, (run.t - NIGHT) / 6) : 0, dusk = Math.min(1.2, run.t / NIGHT);
    gl.clearColor(0.44 - 0.03 * dusk + 0.02 * late, 0.50 - 0.04 * dusk - 0.14 * late, 0.62 - 0.03 * dusk - 0.12 * late, 1);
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
      else if (p.kind === 'grave') lit(p.x, y + 20, p.used ? 230 : 190, 0.04, 0.14, 0.34);
      else if (p.used) continue;
      else if (p.kind === 'sotdae') lit(p.x, y - p.perch * RISE, 170, 0.24, 0.24, 0.22);
      else if (p.kind === 'peddler') lit(p.x, y - 30, 270, 0.40, 0.20, 0.14);
      else if (p.kind === 'shrine') lit(p.x, y - 40, 260, 0.14, 0.26, 0.24);
      else if (p.kind === 'well') lit(p.x, y - 20, 210, 0.42, 0.03, 0.08);
      else if (p.kind === 'jar' || p.kind === 'mortar') lit(p.x, y - 20, 150, 0.22, 0.17, 0.08);
      else if (p.kind === 'dolmen') lit(p.x, y - 20, 330, 0.42, 0.14, 0.04);
    }
    // Lamps already lit stay lit: the more you have been about, the brighter the village.
    for (const p of L.places) if (p.lit) { const y = Y(p.lamp.y, p.lamp.z); if (seen(p.lamp.x, y, 360)) { const up = Math.min(1, (run.t - p.lit) * 3); lit(p.lamp.x - 25, y - 50, (300 + 12 * Math.sin(clock * 9 + p.x)) * up, 0.46 * up, 0.27 * up, 0.10 * up); } }
    // The serpent burns from inside.
    if (run.boss && !run.boss.dead) { const b = run.boss, y = Y(b.y, L.height(b.x, b.y)) - (b.up || 0) * RISE, w = 14 * Math.sin(clock * 9); lit(b.x, y - 50, 420 + w, 0.36, 0.14, 0.04); lit(b.x, y - 90, 190 + w, 0.20, 0.10, 0.02); }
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
    for (const p of L.props) if (p.kind === 'lantern') { const y = Y(p.y, p.z); if (seen(p.x, y, 200)) { const f = Math.sin(clock * 13 + p.x) * 0.08 + Math.sin(clock * 29) * 0.05, at = y - 1.14 * 64 * RISE - 1; daub('core', p.x, at, 58, 52, rgba(1, 0.60, 0.20, 0.55 + f), 1); daub('soft', p.x, at, 13, 9, rgba(1, 0.93, 0.70, 0.95), 0.8); } }
    for (const p of L.places) {
      if (p.lit) { const y = Y(p.lamp.y, p.lamp.z); if (seen(p.lamp.x, y, 120)) { const f = Math.sin(clock * 13 + p.x) * 0.07; daub('core', p.lamp.x - 25, y - 66, 50, 46, rgba(1, 0.56, 0.18, 0.46 + f), 1); daub('soft', p.lamp.x - 25, y - 66, 10, 9, rgba(1, 0.92, 0.70, 0.8), 0.8); } }
      if (p.kind === 'sotdae' && !p.used) { const y = Y(p.y, p.z) - p.perch * RISE; if (seen(p.x, y, 120)) { daub('core', p.x, y, 44, 44, rgba(1, 0.95, 0.75, 0.40 + 0.12 * Math.sin(clock * 3)), 1); daub('spark', p.x + 12 * Math.cos(clock * 1.7), y + 9 * Math.sin(clock * 2.3), 8, 8, rgba(1, 1, 0.9, 0.9), 1, clock * 2); } }
      if (p.kind === 'grave') { const y = Y(p.y, p.z), n = p.used ? 1 : 3; if (seen(p.x, y, 160)) for (let i = 0; i < n; i++) { const a = clock * 0.7 + i * 2.1, x = p.x + Math.cos(a) * 74, yy = y - 20 + Math.sin(a) * 26 - 8 * Math.sin(clock * 2 + i); daub('soft', x, yy, 22, 22, rgba(0.25, 0.6, 1, 0.6), 1); daub('soft', x, yy, 6, 7, rgba(0.85, 0.97, 1, 0.95), 0.9); } }
    }
    for (const e of run.embers) swing(e, h);
    for (const z of run.zones) if (z.kind === 'fire') { const y = Y(z.y, L.height(z.x, z.y)); if (seen(z.x, y, 40)) flames(z, y); }
    for (const f of run.foes) if (f.burn > 0 && (thick < 0.45 || f.big || f.id % 3 === 0)) { const y = Y(f.y, L.height(f.x, f.y)); if (seen(f.x, y, 30)) fire(f.x, y + 3, f.r * 0.92, f.r * 1.3, f.id); }
    if (h.kind === 'dokkaebi' && h.vigor > 0.75) daub('core', h.x, Y(h.y, h.z) - 26, 46 + 5 * Math.sin(clock * 24), 46, rgba(1, 0.74, 0.26, (h.vigor - 0.75) * 0.9), 0.7);
    for (const b of bits) if (b.light && b.a) mote(b);
    for (const b of blows) if (!b.lie) strike(b);
    for (const m of marks) if (m.dab || m.hang) ring(m, 0.35);
    if (h.kind === 'sangmo') { trail(h, 0.5); whirl(h); }
    if (h.kind === 'rabbit') rain();
    if (h.kind === 'haetae' && settled > 0.05) { const r = 124 * run.arms[0].size, y = Y(h.y, gz) + 2; for (let i = 0; i < 2; i++) { const p = (clock * 0.7 + i * 0.5) % 1; daub('ring', h.x, y, r * p, r * p * FLAT, rgba(0.45, 1, 0.86, 0.7 * (1 - p) * settled), 0.6); } daub('thin', h.x, y, r * 1.03, r * 1.03 * FLAT, rgba(0.50, 1, 0.88, 0.6 * settled), 0.5); }
    for (const n of nums) number(n);
    // What is about to hurt you, you, then what is already in the air: always on top, whatever is going on underneath.
    warnings();
    ghost?.();
    life(h);
    for (const w of run.falls) gout(w);
    // Where a shot has to touch you, shown only while one is near.
    if (run.spit.some(s => Math.hypot(s.x - h.x, s.y - h.y) < 170)) { const y = Y(h.y, h.z + 15); daub('disc', h.x, y, 7, 7, rgba(0.10, 0.01, 0.08)); daub('disc', h.x, y, 4.6, 4.6, rgba(1, 1, 1), 0.4); }
    for (const s of run.spit) { const y = Y(s.y, L.height(s.x, s.y) + 15); if (!seen(s.x, y, 40)) continue; const a = Math.atan2(s.vy * FLAT, s.vx), g = 30; cut('curse', (clock * 18 + s.age * 3 | 0) % FRAMES, s.x - Math.cos(a) * g * 0.4, y - Math.sin(a) * g * 0.4, g, g, s.flame ? rgba(1, 0.78, 0.5) : 0xffffffff, a); }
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
      if (p.used) name = {jar: 'jar-open', dolmen: 'dolmen-open', grave: 'grave-open'}[p.kind] || p.kind;
      const tall = {house: 170, spring: 80, scarecrow: 110, peddler: 160, mortar: 110, dolmen: 150, lantern: 110, jar: 80, well: 120, shrine: 260, ginkgo: 270, jangseung: 130, tavern: 170, stall: 150, bamboo: 190, sotdae: 0}[p.kind], h = run.hero, hides = tall && h.y < p.y && h.y > p.y - tall && Math.abs(h.x - p.x) < (p.r || 40) + 30;
      p.fade = (p.fade ?? 1) + ((hides ? 0.4 : 1) - (p.fade ?? 1)) * 0.12;
      const spent = p.used && (p.kind === 'shrine' || p.kind === 'mortar' || p.kind === 'well') ? 0.62 : 1;
      put('table', 0, name, p.x, y, p.k || 1, {sx: wait, sy: 2 - wait, c: rgba(spent, spent, spent, p.fade), flip: p.flip, turn: p.kind === 'bamboo' ? Math.sin(clock * 0.9 + p.x * 0.01) * 0.018 : 0});
      if (p.kind === 'sotdae' && !p.used) { const a = Math.sin(clock * 1.6 + p.x) * 0.10, top = y - 132, at = y - p.perch * RISE, l = at - top; daub('white', p.x + Math.sin(a) * l * -0.5, (top + at) / 2 - 6, 0.9, Math.max(4, l / 2), rgba(0.80, 0.66, 0.42), 0, a); put('table', 0, 'b/fortune', p.x - Math.sin(a) * l, at + 4, 0.92, {turn: a, glow: 0.2}); }
    },
    (f, y) => {
      if (f.boss) { const s = f.mode === 'crouch' ? 0.82 : f.mode === 'dash' ? 0.94 + 0.05 * Math.sin(clock * 40) : 1 + 0.025 * Math.sin(clock * 5), up = f.up * RISE; put('table', 0, `serpent${f.tier}/0-0`, f.x, y - up, f.tier === 1 ? 1.2 : 1.12, {sx: 2 - s, sy: s, flash: f.flash * 0.22, turn: f.mode === 'dash' ? f.ax * 0.14 : Math.sin(clock * 3) * 0.02}); return; }
      const a = f.stone > 0 ? f.look_ ?? 1.57 : (f.look_ = Math.atan2(f.vy, f.vx || 0.001)), o = Math.round(((a / Math.PI * 180) + 360 - 90) / 45) % 8, d = o <= 4 ? o : 8 - o, flip = o > 0 && o < 4;
      const odd = f.big ? 0.5 : f.id * 0.618 % 1, step = f.stone > 0 ? 0 : f.age * (0.85 + odd * 0.3) + odd * 5, k = (f.kind === 'crowd' || f.kind === 'wisp' ? 0.82 : 0.94) * f.r / FOES[f.kind].r * (0.88 + odd * 0.24);
      let frame = 0, sx = 1, sy = 1, up = 0;
      if (f.kind === 'crowd' && f.look) { const b = Math.sin(step * 4); up = 5 + b * 3; frame = f.look * 2 + (step * 3 & 1); }
      else if (f.kind === 'crowd') { const b = Math.abs(Math.sin(step * 7)); up = b * 6; sx = 1.09 - b * 0.12; sy = 0.9 + b * 0.15; frame = f.look * 2 + (step * 4 & 1); }
      else if (f.kind === 'wisp') up = 26 + 5 * Math.sin(step * 6);
      else if (f.kind === 'brute') { frame = f.state === 'aim' ? 0 : (step * (f.state === 'rush' ? 16 : 7) | 0) % 4; if (f.state === 'aim') { sx = 1.08; sy = 0.9; } }
      else if (f.kind === 'gloom') { const b = Math.abs(Math.sin(step * 4)); frame = (step * 5 | 0) % 4; sy = 0.93 + b * 0.1; sx = 1.06 - b * 0.08; up = b * 5; }
      else if (f.kind === 'drowned') { sy = 1 - (f.puff || 0) * 0.22; sx = 1 + (f.puff || 0) * 0.2; }
      const t = f.big ? 1 : 1 - thick * 0.32, c = f.stone > 0 ? rgba(0.45, 0.55, 0.56) : f.frost > 0 ? rgba(0.58 * t, 0.86 * t, Math.min(1, 1.15 * t)) : f.slow > 0 ? rgba(0.92 * t, 0.85 * t, 0.68 * t) : rgba(t * 0.96, t * 0.98, Math.min(1, t * 1.06));
      if (f.elite) daub('thin', f.x, y, f.r * 1.5, f.r * 1.5 * FLAT, rgba(1, 0.80, 0.25, 0.95), 0.4);
      if (f.kind === 'wisp') { frame = clock * 9 + f.id & 1; daub('soft', f.x, y - up - 10, 34 * k, 34 * k, rgba(0.42, 0.30, 1, 0.42), 1); }  // a cold flame with a skull in it
      put('table', 0, `${f.kind}/${frame}-${d}`, f.x - 0.5, y - up - (f.elite ? 1.9 : 1.15), k, {sx, sy, flip, c: f.elite ? rgba(1, 0.80, 0.30, 0.9) : rgba(0.56, 0.78, 0.98, 0.46 + thick * 0.16), flash: 1});
      put('table', 0, `${f.kind}/${frame}-${d}`, f.x, y - up, k, {sx, sy, flip, c, flash: f.stone > 0 ? 0.24 : f.flash * (f.big ? 0.5 : 0.62 - thick * 0.42)});
      if (f.elite && f.hp < f.max) { const w = f.r * 1.1, yy = y - f.r * 2.5; daub('white', f.x, yy, w + 1.5, 3.5, rgba(0.1, 0.03, 0.06, 0.85)); daub('white', f.x - w + w * f.hp / f.max, yy, w * f.hp / f.max, 2, rgba(1, 0.80, 0.24)); }
    },
    (s, y) => { const pop = Math.min(1, (run.t - s.born) * 5), b = Math.sin(clock * 3 + s.x) * 1.5; daub('soft', s.x, y - 7 - b, 15, 15, hex(FIVE[s.c], 0.40 * pop), 1); put('table', 0, 'b/orb' + s.c, s.x, y - 7 - b, (s.n > 9 ? 0.48 : s.n > 2 ? 0.37 : 0.28) * pop, {turn: Math.sin(clock * 2 + s.y) * 0.3, glow: 0.30, flash: Math.sin(clock * 3 + s.x * 0.7) > 0.96 ? 0.7 : 0.1}); },
    (s, y) => { const w = Math.cos(clock * 4 + s.x); put('table', 0, 'b/coin', s.x, y - 9, s.n > 1 ? 0.5 : 0.38, {sx: 0.35 + 0.65 * Math.abs(w), flash: Math.abs(w) > 0.96 ? 0.6 : 0}); },
    (s, y) => { const b = Math.sin(clock * 3.4) * 4; daub('soft', s.x, y, 24, 15, rgba(1, 0.85, 0.4, 0.4), 1); put('table', 0, s.kind === 'box' || s.kind === 'fine' ? 'jar' : {firework: 'b/cracker'}[s.kind] || 'b/' + s.kind, s.x, y - 9 - b, s.kind === 'box' ? 0.72 : s.kind === 'fine' ? 0.86 : 0.8, s.kind === 'fine' ? {c: rgba(0.62, 0.86, 1)} : {}); if (s.kind === 'fine') daub('core', s.x, y - 24 - b, 58, 58, rgba(0.3, 0.7, 1, 0.5), 1); },
    (s, y) => {
      const a = Math.atan2(s.vy * FLAT, s.vx), k = s.r / 10, T = clock * 9 + s.spin, dim = 0xffffffff;
      if (s.kind === 'spark') { const g = Math.min(1, 0.5 + s.age * 5) * Math.min(1, (s.life - s.age) * 6); cut('star', 1, s.x, y, k * 14 * g, k * 14 * g, hex('#ffe9a8'), s.spin + s.age * 5); }
      else if (s.kind === 'chip') put('table', 0, 'b/chip', s.x, y, k * 0.50, {turn: a, c: dim, flash: 0.1});
      else if (s.kind === 'shard') put('table', 0, 'b/shard', s.x, y, k * 0.42, {turn: T});
      else if (s.kind === 'coin') put('table', 0, 'b/coin', s.x, y, k * 0.42, {turn: T, sx: 0.4 + 0.6 * Math.abs(Math.cos(T)), flash: 0.2});
      else if (s.kind === 'cake') put('table', 0, 'b/cake', s.x, y, k * 0.40, {turn: T, c: dim});
      else if (s.kind === 'ink') cut('ink', Math.abs(s.spin * 7 | 0) % FRAMES, s.x, y, k * 23, k * 23, dim, a);
      else if (s.kind === 'jegi') put('table', 0, 'b/flyer', s.x, y - Math.abs(Math.sin(s.age * 14)) * 9, k * 0.66, {turn: a, c: dim});
      else if (s.kind === 'kite') { const v = [{x: s.x, y: s.y}, {x: run.hero.x, y: run.hero.y}]; strand(v, 0.7, rgba(1, 1, 1, 0.30), 0.3, 18); put('table', 0, 'b/kitelet', s.x, y - 8, Math.min(0.62, k * 0.36), {turn: Math.sin(clock * 9 + s.spin) * 0.25 + (s.vx > 0 ? 0.3 : -0.3), sx: 0.93 + 0.07 * Math.sin(clock * 7 + s.spin), c: dim}); }
      else if (s.kind === 'orb') { daub('soft', s.x, y, 15, 13, hex(FIVE[s.c], 0.5), 1); put('table', 0, 'b/orb' + s.c, s.x, y, 0.42, {glow: 0.4}); }
      // A paper soul, hurrying off after the living.
      else if (s.kind === 'soul') { daub('soft', s.x, y - 6, 24, 24, rgba(0.35, 0.66, 1, 0.55), 1); put('table', 0, 'b/soul', s.x, y - 6 + Math.sin(s.age * 11 + s.spin) * 4, 0.52, {turn: Math.sin(s.age * 9) * 0.24 + (s.vx > 0 ? 0.16 : -0.16), flip: s.vx < 0, glow: 0.35}); }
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
      const thin = run.veil > 0 ? 0.34 + 0.06 * Math.sin(clock * 5) : 1;
      ghost = () => {
        daub('soft', x, y - 26 * s, 50 * s, 48 * s, rgba(0.02, 0.05, 0.09, (0.30 + thick * 0.34) * thin));
        for (let i = 0; i < 5; i++) put(heroKind, 1, name, x + Math.cos(3.3 + i * 0.68) * 1.15, y + 1 + Math.sin(3.3 + i * 0.68) * 1.25, s, {...pose, flash: 1, c: rgba(1, 0.90, 0.68, thin < 1 ? 0.5 : h.kind === 'haetae' && h.body < 0.6 ? 0.2 : 0.30)});
        put(heroKind, 1, name, x, y + 1, s, {...pose, flash: hurt > 0.8 ? 0.55 : blink, c: rgba(1, 1, 1, thin)});
      };
    },
    (p, y) => { const since = p.lit ? run.t - p.lit : 9, k = since < 0.4 ? 1 + Math.sin(since / 0.4 * Math.PI) * 0.16 : 1; put('table', 0, p.lit ? 'beacon-lit' : 'beacon', p.lamp.x, y, 1, {sx: 2 - k, sy: k, flash: since < 0.25 ? 0.5 : 0, turn: Math.sin(clock * 1.3 + p.x) * 0.012}); },
    (o, y) => { daub('soft', o.x, y + 2, 34 * o.k, 15 * o.k, rgba(0.02, 0.03, 0.05, 0.6)); put('table', 0, 'b/quern', o.x, y - 17, 0.84 * o.k, {turn: Math.sin(o.a * 3) * 0.07, flash: 0.04}); },
  ];
  // A can of embers leaves a long streak of fire, the way a slow camera sees it.
  function swing(e, h) {
    const z = run.land.height(h.x, h.y) + 20, dx = e.x - h.x, dy = e.y - h.y, back = Math.sign(dx * Math.sin(e.w) - dy * Math.cos(e.w)) || 1;
    for (let i = 5; i > 0; i--) { const a = -back * i * 0.15, c = Math.cos(a), t = Math.sin(a), g = 1 - i / 6.5; fire(h.x + dx * c - dy * t, Y(h.y + dx * t + dy * c, z) + e.r * 0.4, e.r * 0.8 * g, e.r * 1.1 * g, e.w + i); }
    const y = Y(e.y, z), f = Math.sin(clock * 21 + e.x) * 0.12;
    fire(e.x, y + e.r * 0.5, e.r * 0.95, e.r * (1.35 + f), e.w || 0);
  }
  // Four quarters make one ring, so it stays sharp however wide it opens.
  const FOUR = ['dokkaebi', 'haetae', 'rabbit', 'sangmo'];
  function band(x, y, r, which, a) { const d = cell('ring', which), c = rgba(1, 1, 1, a); for (const [i, j] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) q.add(3, x, y, 0, 0, i * r * 1.0159, j * r * 1.0159 * FLAT, 1, 0, d[0], d[1], d[2], d[3], c); }
  // The yard that opens round a hero who gains by holding still.
  const holds = () => run.arms[0].big || ['brazier', 'straw', 'post', 'quern', 'gamtu'].some(k => run.relics[k]);
  function pitch(h) {
    const o = holds() ? run.stood : 0, y = Y(h.y, run.land.height(h.x, h.y)) + 2;
    if (run.heat > 0.12) daub('soft', h.x, y, 60 + run.heat * 70, (60 + run.heat * 70) * FLAT, rgba(1, 0.66, 0.20, run.heat * 0.15), 0.9);
    if (o < 0.02) return;
    const r = 148 * (1 - (1 - o) ** 3);
    daub('disc', h.x, y, r * 0.93, r * 0.93 * FLAT, rgba(1, 0.76, 0.36, 0.09 * o), 0.5);
    band(h.x, y, r * 1.03, FOUR.indexOf(h.kind), o);
  }
  function flames(z, y) {
    if (z.wide) { const g = Math.min(1, z.life * 4); for (let i = 0; i < 9; i++) { const t = i * 2.4 + z.x, q = z.r * (0.35 + 0.62 * ((i * 7) % 9) / 9); fire(z.x + Math.cos(t) * q, y + Math.sin(t) * q * FLAT + 4, 12 * g, (17 + (i % 3) * 4) * g, i); } return; }
    small(z, y);
  }
  function small(z, y) { const g = Math.min(1, z.life * 3) * z.r / 24; fire(z.x - z.r * 0.36, y, 13 * g, 17 * g, z.x); fire(z.x + z.r * 0.30, y + 4, 16 * g, 23 * g, z.y); }
  function gauge(h, z, v, c) {
    const n = 22, y = Y(h.y, z) + 2, on = Math.round(n * v);
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i / n * 6.2832; daub('disc', h.x + Math.cos(a) * 31, y + Math.sin(a) * 31 * FLAT, i < on ? 2.7 : 1.7, i < on ? 2.3 : 1.4, i < on ? hex(c) : rgba(0.12, 0.04, 0.07, 0.55), i < on ? 0.4 : 0); }
  }
  const strand = (pts, w, c, light, lift = 5) => { const d = dab.white; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], ya = Y(a.y, run.land.height(a.x, a.y) + lift), yb = Y(b.y, run.land.height(b.x, b.y) + lift), l = Math.hypot(b.x - a.x, yb - ya), t = Math.atan2(yb - ya, b.x - a.x); q.add(2, a.x, ya, -1, -w, l + 1.5, w, Math.cos(t), Math.sin(t), d[0], d[1], d[2], d[3], c, 0, light); } };
  // The same line with soft edges: a slice through the middle of a soft dab.
  const vein = (pts, w, c, light = 0) => { const d = dab.soft, m = (d[0] + d[2]) / 2; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], ya = Y(a.y, run.land.height(a.x, a.y) + 1), yb = Y(b.y, run.land.height(b.x, b.y) + 1); q.add(2, a.x, ya, -0.6, -w, Math.hypot(b.x - a.x, yb - ya) + 0.6, w, ...((t) => [Math.cos(t), Math.sin(t)])(Math.atan2(yb - ya, b.x - a.x)), m, d[1], m, d[3], c, 0, light); } };
  // What your ground looks like once you are grown and hold it. Four heroes, four floors.
  let settled = 0;
  function stance(h) {
    const sig = run.arms[0], on = sig.big && h.v < 60 && !(h.air && h.kind !== 'dokkaebi');
    settled += ((on ? 1 : 0) - settled) * 0.09;
    if (settled < 0.03) return;
    const y = Y(h.y, run.land.height(h.x, h.y)) + 2, k = settled;
    if (h.kind === 'haetae') {
      const r = 124 * sig.size;
      // His weight goes into the ground: it darkens, splits, and what is under it shines through.
      daub('soft', h.x, y, r * 1.12, r * 1.12 * FLAT, rgba(0.03, 0.08, 0.09, 0.62 * k)); daub('soft', h.x, y, r * 0.8, r * 0.8 * FLAT, rgba(0.12, 0.62, 0.58, 0.30 * k), 1);
      for (let i = 0; i < 9; i++) {
        const a = i * 0.698 + 0.2, far = 0.78 + 0.20 * (i * 37 % 10) / 10, bend = v => a + 0.13 * Math.sin(v * 9 + i * 2.1) + 0.05 * Math.sin(v * 31 + i), spot = (v, w) => ({x: h.x + Math.cos(w) * r * v, y: h.y + Math.sin(w) * r * v}), run_ = (from, to, turn, w) => {
          for (let j = 0; j < 7; j++) { const u = j / 7, v = from + (to - from) * u, n = from + (to - from) * (u + 1 / 7), g = w * (1 - u) ** 0.8 + 0.8, part = [spot(v, bend(v) + turn * u), spot(n, bend(n) + turn * (u + 1 / 7))]; vein(part, g * 2.1, rgba(0.02, 0.05, 0.06, 0.95 * k)); vein(part, g * 1.1, rgba(0.40, 1, 0.88, 0.80 * k * (1 - u * 0.6)), 0.8); }
        };
        run_(0.20, far, 0, 5.2); if (i % 3) run_(0.46, 0.46 + 0.26 * far, i % 2 ? 0.34 : -0.34, 2.6);
      }
      const p = (clock * 0.8) % 1; daub('ring', h.x, y, r * p, r * p * FLAT, rgba(0.50, 1, 0.88, 0.45 * (1 - p) * k), 0.5);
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
    const at = v => [w.from.x + (w.x - w.from.x) * v, Y(w.from.y + (w.y - w.from.y) * v, run.land.height(w.from.x, w.from.y) + 30 * (1 - v) + 120 * Math.sin(v * Math.PI))], t = 1 - w.left;
    const [x, y] = at(t), [bx, by] = at(Math.max(0, t - 0.05)), a = t < 0.03 ? -Math.PI / 2 : Math.atan2(y - by, x - bx), g = 58 * Math.min(1, 0.45 + t * 3);
    daub('soft', x, y, 36, 32, rgba(0.20, 0.62, 1, 0.42), 1);
    cut('spout', (clock * 22 + w.x | 0) % FRAMES, x - Math.cos(a) * g * 0.55, y - Math.sin(a) * g * 0.55, g, g * 0.72, 0xffffffff, a);
  }
  // The long ribbon: silk that turns over as it goes, bright on its face and amber on its back.
  function silk(pts, w, a, lift = 5) {
    const d = dab.white, h = (p, z) => Y(p.y, run.land.height(p.x, p.y) + z);
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1], e = pts[i], ya = h(p, lift), yb = h(e, lift), l = Math.hypot(e.x - p.x, yb - ya), t = Math.atan2(yb - ya, e.x - p.x), turn = Math.cos(i * 0.36 + clock * 5), face = turn > 0, wide = w * (0.34 + 0.66 * Math.abs(turn)), s = 0.80 + 0.20 * Math.abs(turn);
      q.add(2, p.x, ya, -1, -wide, l + 1.5, wide, Math.cos(t), Math.sin(t), d[0], d[1], d[2], d[3], face ? rgba(s, 0.95 * s, 0.76 * s, a) : rgba(0.93 * s, 0.62 * s, 0.24 * s, a), 0, face ? 0.18 : 0.05);
      q.add(2, p.x, ya, -1, wide * (face ? 0.55 : -0.85), l + 1.5, wide * (face ? 0.9 : -0.55), Math.cos(t), Math.sin(t), d[0], d[1], d[2], d[3], face ? rgba(0.96, 0.72, 0.34, a * 0.85) : rgba(1, 0.86, 0.52, a * 0.8));
    }
  }
  function whirl(h) {
    if (settled < 0.05) return;
    const sig = run.arms[0], R = 118 * sig.size * run.stat.size * run.wide * settled, pull = Math.max(0, 1 - (sig.whirl ?? 1) * 2.2), pts = [], n = 54;
    for (let i = 0; i < n; i++) { const q = i / (n - 1), a = -clock * 7.5 + q * 10.4, r = R * (0.12 + 0.88 * q ** 0.8) * (1 + pull * 0.12); pts.push({x: h.x + Math.cos(a) * r, y: h.y + Math.sin(a) * r}); }
    const lift = 34;
    strand(pts, 6.6, rgba(0.02, 0.04, 0.08, 0.40 * settled), 0, 4);
    silk(pts, 8.5, settled, lift);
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
  function ring(m, light = 0) {
    const k = m.age / m.life, e = 1 - (1 - k) ** 3;
    if (m.cracks) { if (!light) for (const c of m.cracks) for (let j = 1; j < c.length; j++) { const w = [0, 7.5, 5, 2.4, 1.2, 0.7][j], part = [c[j - 1], c[j]]; strand(part, w, rgba(0.07, 0.03, 0.02, 0.92 * (1 - k * k)), 0, 1); if (k < 0.55) strand(part, w * 0.42, rgba(1, 0.62, 0.16, 1 - k / 0.55), 0.9, 1); } return; }
    if (m.hang) { if (light) put('table', 0, m.hang, m.x, Y(m.y, run.land.height(m.x, m.y)) - 104 - 16 * e, 1.5 * Math.min(1, m.age * 9), {turn: Math.sin(m.age * 26) * 0.16 * (1 - k), glow: 0.3, c: rgba(1, 1, 1, Math.min(1, (1 - k) * 3))}); return; }
    if (m.fold) { if (light) return; const a = m.fold; vein([a, m], 15 * (1 - k), rgba(0.62, 0.90, 1, 0.8 * (1 - k)), 0.8); for (let i = 0; i < 5; i++) { const t = i / 5, x = a.x + (m.x - a.x) * t, y = a.y + (m.y - a.y) * t; put(heroKind, 1, m.pose, x, Y(y, run.land.height(x, y) + 16), 1.17, {c: rgba(0.75, 0.92, 1, (0.16 + t * 0.42) * (1 - k))}); } return; }
    if (m.loop) {
      if (light) return;
      const pts = m.loop.map(p => ({x: p.x + (m.x - p.x) * e * 0.9, y: p.y + (m.y - p.y) * e * 0.9}));
      pts.push(pts[0]);
      strand(pts, 7 * (1 - k * 0.4), rgba(1, 0.98, 0.92, 1), 0.1); strand(pts, 2.4, rgba(0.92, 0.22, 0.18), 0.3, 8);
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
    for (let i = blows.length - 1; i >= 0; i--) if ((blows[i].age += dt) > blows[i].life) blows.splice(i, 1);
    for (let i = marks.length - 1; i >= 0; i--) if ((marks[i].age += dt) > marks[i].life) marks.splice(i, 1);
    for (let i = nums.length - 1; i >= 0; i--) if ((nums[i].age += dt) > 0.62) nums.splice(i, 1);
  }
  return {
    lay, size, draw, react, cam, gl, get drawn() { return q.count; }, still: v => { still = v; },
    // Where a point on the table is on the screen, in CSS pixels.
    screen: (x, y, z = run.land.height(x, y)) => [(x - cam.sx) * cam.zoom + cam.w / 2, (Y(y, z) - cam.sy) * cam.zoom + cam.h / 2],
  };
}
