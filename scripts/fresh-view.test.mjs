// The picture, drawn for real in a browser that is only pretending: every shape a fight can take goes through the drawing code, so nothing in it can be missing or not a number.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const file = name => readFileSync(fileURLToPath(new URL(`../public/art/fresh/${name}`, import.meta.url)));
// Answers to any call, and keeps the corners of whatever is sent to be drawn.
let corners = 0, broken = 0;
const pretend = known => new Proxy(known, {get: (o, k) => k in o ? o[k] : typeof k === 'string' && k === k.toUpperCase() ? 1 : () => pretend({})});
const gl = pretend({
  getShaderParameter: () => true, getProgramParameter: (p, what) => what === 'uniforms' ? 0 : true, ACTIVE_UNIFORMS: 'uniforms', getExtension: () => null,
  bufferSubData(type, at, bytes) { const f = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength >> 2); for (let i = 0; i < f.length; i += 6) { corners++; if (!Number.isFinite(f[i] + f[i + 1] + f[i + 2] + f[i + 3])) broken++; } },
});
const flat = pretend({createImageData: (w, h) => ({data: new Uint8ClampedArray(w * h * 4)}), measureText: () => ({width: 10})});
const canvas = () => ({width: 0, height: 0, clientWidth: 390, clientHeight: 844, style: {}, getContext: kind => kind === '2d' ? flat : gl});
Object.assign(globalThis, {document: {createElement: canvas, documentElement: {style: {setProperty() {}}}}, ImageData: class {}, Path2D: class {}, innerWidth: 390, innerHeight: 844, devicePixelRatio: 2,
  Image: class { set src(v) { queueMicrotask(() => this.onload()); } }, fetch: async at => new Response(file(at.slice('art/fresh/'.length)))});

const {loadArt, loadField, loadHero} = await import('../src/fresh/art.js'), {openStage} = await import('../src/fresh/view/stage.js'), {chart} = await import('../src/fresh/view/map.js');
const {hurt, newRun, tune} = await import('../src/fresh/rules/run.js'), {summon} = await import('../src/fresh/rules/lords.js'), {chief} = await import('../src/fresh/rules/chiefs.js');
const {accept} = await import('../src/fresh/rules/cards.js'), {TALS, wear} = await import('../src/fresh/rules/masks.js'), {ARMS, RELICS} = await import('../src/fresh/rules/goods.js'), {HEROES} = await import('../src/fresh/rules/heroes.js'), {play} = await import('./fresh-bots.mjs');

const pictures = await loadArt(); await loadField(pictures);
const stage = openStage(canvas(), pictures);
await Promise.all(Object.keys(HEROES).map(loadHero));
// Plays on for a while with a frame drawn every few steps, the way the page does it. `each` sees every step first.
function show(run, seconds, each = () => {}, {style = 'run', every = 4} = {}) {
  stage.lay(run); corners = broken = 0;
  play({hero: run.hero.kind, seed: run.seed, style, from: run, limit: run.clock + seconds, watch: r => {
    r.hero.hp = r.stat.hp; each(r);
    if (r.events.length) stage.react(r.events.slice());
    if (r.frame % every === 0) stage.draw(every / 60, r.frame % 240 < 8);
  }});
  assert.ok(corners > 1000, 'something was drawn'); assert.equal(broken, 0, 'every corner is a number');
  return run;
}
const heroes = Object.keys(HEROES);

test('every lord can be drawn, whole, wounded and nearly done, right through what he does', () => {
  [0, 1, 2].forEach(town => [1, 0.6, 0.3].forEach((left, i) => {
    const run = newRun({hero: heroes[(town * 3 + i) % 6], seed: 7 + i, town}); run.t = 300; run.called = 3; tune(run);
    const L = summon(run, run.hero.x + 300, run.hero.y), modes = new Set(), floor = L.max * left; L.hp = floor;
    show(run, 34, () => { L.hp = Math.max(L.hp, floor * 0.95); modes.add(L.mode); });
    if (town === 2 && left < 1) assert.ok(modes.has(left > 0.5 ? 'sweep' : 'coil'), `the drake burned the ground at ${left}: ${[...modes]}`);
    // And then he falls.
    show(run, 14, r => { if (!L.dead) for (const p of L.parts) hurt(r, p, L.max / 40); }); assert.ok(L.dead, `${L.id} fell`);
  }));
});
test('every leader, mask, weapon and treasure can be drawn', () => {
  const tals = Object.keys(TALS), arms = Object.keys(ARMS), ids = Object.keys(RELICS);
  heroes.forEach((hero, i) => {
    const run = newRun({hero, seed: 21 + i, town: i % 3}); run.t = 200;
    for (const id of [tals[i], tals[(i + 3) % tals.length]]) wear(run, id);
    if (i % 2) run.tals[0].gold = true;
    arms.forEach((id, k) => { if (k % 3 !== i % 3) return; accept(run, {kind: 'arm', id}); if (i > 2) accept(run, {kind: 'grow', id}); });
    ids.forEach((id, k) => { if (k % 3 === i % 3) run.relics[id] = 4; });
    tune(run);
    ['brute', 'gloom', 'bulga', 'yagwang'].forEach((kind, k) => chief(run, kind, run.hero.x + 240 * Math.cos(k * 1.6), run.hero.y + 240 * Math.sin(k * 1.6)));
    chart(canvas(), run, pictures); show(run, 24); accept(run, {kind: 'grow', id: run.arms[0].id}); tune(run); show(run, 8, r => { r.menu = null; r.queue.length = 0; }, {style: 'stand'}); chart(canvas(), run, pictures);
  });
});

test('a paper says when it covers the game and when it is gone', async () => {
  const {openSheets} = await import('../src/fresh/ui/sheets.js'), said = [], under = [{}, {}], keep = {...globalThis};
  const el = pretend({hidden: true, classList: {toggle() {}}, setAttribute() {}, focus() {}, querySelector: () => null, querySelectorAll: () => [], replaceChildren() {}});
  document.querySelectorAll = () => under; globalThis.matchMedia = () => ({matches: false}); globalThis.addEventListener = () => {};
  const sheets = openSheets(pictures, el, () => '', on => said.push(on));
  sheets.open('rest', '', () => {}); assert.deepEqual(said, [true]); assert.ok(!el.hidden && under.every(e => e.inert));
  sheets.close(); assert.deepEqual(said, [true, false]); assert.ok(el.hidden && under.every(e => !e.inert));
  delete document.querySelectorAll; for (const k of ['matchMedia', 'addEventListener']) if (k in keep) globalThis[k] = keep[k]; else delete globalThis[k];
});
test('what is said waits behind a paper on the real page too, and the page asks for it in that order', async () => {
  const keep = {...globalThis}, made = [];
  // Every element is the same obliging one; only the middle of the screen writes down what it was told.
  const node = (own = {}) => { const o = {hidden: true, inert: false, innerHTML: '', textContent: '', dataset: {}, style: pretend({}), classList: pretend({contains: () => false, toggle: () => false}), children: [], isConnected: true, clientWidth: 390, clientHeight: 844, getContext: () => flat, getBoundingClientRect: () => ({left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0}), querySelectorAll: () => []}; Object.defineProperties(o, Object.getOwnPropertyDescriptors(own));
    return new Proxy(o, {get: (t, k) => k in t ? t[k] : k === 'querySelector' || k === 'closest' || k === 'firstElementChild' || k === 'firstChild' ? k === 'querySelector' || k === 'closest' ? () => node() : node() : typeof k === 'symbol' ? undefined : () => node(), set: (t, k, v) => { t[k] = v; return true; }}); };
  const shout = node({set innerHTML(v) { made.push(v); }}), sheet = node();
  Object.assign(document, {querySelector: at => at === '#shout' ? shout : at === '#sheet' ? sheet : node(), querySelectorAll: () => [], createElement: () => node(), body: node(), documentElement: node()});
  globalThis.matchMedia = () => ({matches: false, addEventListener() {}}); globalThis.addEventListener = () => {}; const beat = globalThis.setInterval; globalThis.setInterval = () => 0;
  try {
    const {paper} = await import('../src/fresh/ui.js'), ui = paper(pictures, () => {});
    ui.open('rest', '', () => {}); made.length = 0;
    ui.call('두목을 잡았다', '고갯길이 열렸어요'); assert.deepEqual(made.filter(Boolean), [], 'not while the paper lies on top');
    ui.close(); assert.match(made.at(-1), /고갯길이 열렸어요/); ui.hush(); assert.equal(made.at(-1), '');
  } finally { globalThis.setInterval = beat; document.createElement = canvas; for (const k of ['querySelector', 'querySelectorAll', 'body', 'documentElement']) delete document[k]; for (const k of ['matchMedia', 'addEventListener']) if (k in keep) globalThis[k] = keep[k]; else delete globalThis[k]; }
  // The page itself cannot be opened here, so its two promises are read off it: a chain caught behind a paper is held back, and a new village clears what was said of the last before anything is answered.
  const main = readFileSync(fileURLToPath(new URL('../src/fresh/main.js', import.meta.url)), 'utf8'), body = main.slice(main.indexOf('function answer(events)'));
  assert.match(main, /const heard = ripe\(run\);\s*if \(heard\.length\) \{ answer\(heard\)/); assert.ok(body.indexOf("e.t === 'town')) ui.hush()") > 0 && body.indexOf("e.t === 'town')) ui.hush()") < body.indexOf('for (const e of events)'));
});

test('a first night can begin on half of the pictures, and none of what it shows is in the other half', async () => {
  const {table} = pictures.sheets, size = name => { const b = file(name), at = b.indexOf('VP8X') + 12; return [1 + b.readUIntLE(at, 3), 1 + b.readUIntLE(at + 3, 3)]; };
  assert.deepEqual(size('table.webp'), [table.w, table.cut]); assert.deepEqual(size('later.webp'), [table.w, table.h - table.cut]);
  const late = Object.keys(table.f).filter(k => table.f[k][1] >= table.cut), first = new Set(['beacon', 'beacon-lit']);
  for (const k of Object.keys(table.f)) assert.ok(late.includes(k) || table.f[k][1] + table.f[k][3] <= table.cut, `${k} lies across the seam`);
  for (let seed = 1; seed <= 20; seed++) { const {land} = newRun({seed}); for (const p of [...land.props, ...land.places, ...land.hidden, ...land.walls]) if (p.kind) for (const more of ['', '-open']) if (table.f[p.kind + more]) first.add(p.kind + more); }
  assert.deepEqual(late.filter(k => first.has(k) || /^(crowd|wisp|drowned|b)\//.test(k)), [], 'shown before the other half has come');
  for (const kind of ['brute', 'gloom', 'bulga', 'mite', 'thief', 'drake', 'm']) assert.ok(late.some(k => k.startsWith(kind + '/')), `${kind} can wait`);
});

test('fire that only a treasure sets off comes later, and lies where the drawing looks for it', async () => {
  const {FRAMES, LATE, SPARKS, cell} = await import('../src/fresh/view/strokes.js'), {loadRest} = await import('../src/fresh/art.js'), size = name => { const b = file(name), at = b.indexOf('VP8X') + 12; return [1 + b.readUIntLE(at, 3), 1 + b.readUIntLE(at + 3, 3)]; };
  const tall = SPARKS.w / FRAMES, start = SPARKS.h - LATE.length * tall; assert.deepEqual(size('fx.webp'), [SPARKS.w, start]);
  LATE.forEach((name, i) => { assert.equal(SPARKS.top(name), start + i * tall); assert.deepEqual(size(`fx/${name}.webp`), [SPARKS.w, tall], name); assert.ok(cell(name, 0)[1] * SPARKS.h > SPARKS.top(name)); });
  assert.deepEqual(readdirSync(fileURLToPath(new URL('../public/art/fresh/fx/', import.meta.url))).filter(n => n.endsWith('.webp')).sort(), LATE.map(n => `${n}.webp`).sort());
  const baked = readFileSync(fileURLToPath(new URL('./cook/flow.py', import.meta.url)), 'utf8').split(/^ROWS = /m)[1].split(/^}/m)[0]; assert.deepEqual([...baked.matchAll(/'(\w+)':/g)].map(m => m[1]), LATE, 'flow.py bakes them in the same order');
  // During a night a piece at a time, every one of them once, and nothing twice.
  const laid = [], was = gl.texSubImage2D; gl.texSubImage2D = (kind, level, x, y) => laid.push(y); globalThis.createImageBitmap = async () => ({}); const page = globalThis.document; globalThis.document = {createElement: canvas, documentElement: {style: {setProperty() {}}}};
  try {
    const late = {...pictures, sparks: {}}, night = openStage(canvas(), late); laid.length = 0; night.lay(newRun({hero: 'dokkaebi', seed: 3})); assert.deepEqual(laid, [], 'a night begins without them');
    await loadRest(late); for (let i = 0; i < 8 * 14; i++) { const before = laid.length; night.draw(1 / 60); assert.ok(laid.length - before < 2, 'one at a time'); }
    assert.deepEqual(laid.slice().sort((a, b) => a - b), [late.sheets.table.cut, ...LATE.map(SPARKS.top)].sort((a, b) => a - b));
  } finally { if (was) gl.texSubImage2D = was; else delete gl.texSubImage2D; delete globalThis.createImageBitmap; globalThis.document = page; }
});

test('nothing brought in from another file is hidden behind a name of its own', () => {
  const root = fileURLToPath(new URL('../src/fresh/', import.meta.url));
  for (const name of readdirSync(root, {recursive: true}).filter(n => n.endsWith('.js'))) {
    const code = readFileSync(root + name, 'utf8'), body = code.replace(/^import .*$/gm, '');
    for (const [, list] of code.matchAll(/^import \{([^}]*)\}/gm)) for (const one of list.split(',')) { const word = one.split(' as ').pop().trim(); assert.ok(!new RegExp(`\\bfunction\\s+${word.replace('$', '\\$')}\\s*\\(`).test(body), `${name} hides ${word}`); }
  }
});

test('what is lost on the way is asked for again twice, and only then given up', async t => {
  const {loadArt, loadHero, share} = await import('../src/fresh/art.js'), was = globalThis.fetch, clock = globalThis.setTimeout, asked = {}, bad = {};
  t.after(() => { globalThis.fetch = was; globalThis.setTimeout = clock; });
  globalThis.setTimeout = (f, ms) => ms > 5000 ? clock(f, 60) : setImmediate(f); // a line is quiet after a moment here, not fifteen seconds
  globalThis.fetch = async (url, {signal}) => {
    const name = url.split('/').pop(); asked[name] = (asked[name] || 0) + 1;
    if (bad[name] === 'hang' && asked[name] === 1) return new Promise((_, no) => signal.addEventListener('abort', () => no(new Error('gone quiet'))));
    if (bad[name] === 'half' && asked[name] === 1) return new Response(new ReadableStream({start(c) { c.enqueue(new Uint8Array(50)); c.error(new Error('cut')); }}), {headers: {'content-length': '100'}});
    if (asked[name] <= (bad[name] | 0)) return new Response('', {status: 503});
    return new Response('{"a":[1,"M0 0"]}', {headers: {'content-length': '16'}});
  };
  Object.assign(bad, {'sheets.json': 2, 'words.json': 'half'});
  const art = await loadArt(); assert.deepEqual(art.sheets, {a: [1, 'M0 0']}); assert.deepEqual(asked, {'sheets.json': 3, 'words.json': 2}); assert.equal(share(), 1, 'what was thrown away does not count');
  Object.assign(bad, {'sheets.json': 'hang', 'words.json': 0}); asked['sheets.json'] = 0; await loadArt(); assert.equal(asked['sheets.json'], 2, 'a line that has gone quiet counts as lost');
  bad['sheets.json'] = 9; asked['sheets.json'] = 0; await assert.rejects(loadArt(), /sheets\.json 503/); assert.equal(asked['sheets.json'], 3);
  bad['nobody.webp'] = 9; await assert.rejects(loadHero('nobody')); assert.equal(asked['nobody.webp'], 3); await assert.rejects(loadHero('nobody')); assert.equal(asked['nobody.webp'], 6, 'and asked for afresh when wanted again');
});
