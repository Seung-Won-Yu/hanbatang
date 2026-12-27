import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile, readdir, access} from 'node:fs/promises';
import vm from 'node:vm';
import {createPreviewServer} from './preview-server.mjs';

let server, base;
before(async () => {
  await access('dist/index.html');
  server = createPreviewServer();
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  base = `http://127.0.0.1:${server.address().port}/hanbatang/`;
});
after(async () => { if (server) await new Promise(resolve => server.close(resolve)); });

test('the front page finds every file it needs under the project prefix', async () => {
  const pending = [new URL('./', base), new URL('fresh.html', base)], seen = new Set();
  while (pending.length) {
    const url = pending.shift(); if (seen.has(url.href)) continue; seen.add(url.href);
    assert.ok(url.href.startsWith(base), `dependency escaped project path: ${url}`);
    const response = await fetch(url); assert.equal(response.status, 200, url.href);
    const type = response.headers.get('content-type'), text = await response.text(), refs = [];
    if (type.startsWith('text/html')) for (const [, ref] of text.matchAll(/(?:src|href)=["']([^"']+)["']/g)) refs.push(ref);
    if (type.startsWith('text/javascript')) for (const [, ref] of text.matchAll(/\b(?:from\s*|import\s*)["']([^"']+)["']/g)) refs.push(ref);
    if (type.startsWith('text/css')) for (const m of text.matchAll(/url\((?:'([^']*)'|"([^"]*)"|([^'")]+))\)/g)) refs.push(m[1] ?? m[2] ?? m[3]);
    for (const ref of refs) if (!/^(?:data:|blob:|#|%23|https?:)/.test(ref)) pending.push(new URL(ref, url));
  }
  assert.ok(seen.size >= 30, `only ${seen.size} files were checked`);
});

test('the old address leads to the front page', async () => {
  const front = await (await fetch(new URL('./', base))).text(), old = await (await fetch(new URL('fresh.html', base))).text();
  assert.match(front, /<title>한바탕<\/title>/); assert.match(front, /\.\/src\/fresh\/main\.js\?v=/);
  assert.match(old, /location\.replace\('\.\/'\)/); assert.match(old, /http-equiv="refresh" content="0; url=\.\/"/);
});

test('sheets, icons and hero pictures are served as pictures', async () => {
  const sheets = await (await fetch(new URL('art/fresh/sheets.json', base))).json();
  const names = [...Object.keys(sheets), 'later', 'fx', ...['dokkaebi', 'haetae', 'rabbit', 'sangmo', 'fox', 'reaper'].flatMap(id => [`yard/${id}`, `yard/face-${id}`]), ...(await readdir('public/art/fresh/i')).filter(name => name.endsWith('.webp')).map(name => `i/${name.slice(0, -5)}`)];
  assert.ok(names.length >= 40);
  for (const name of names) { const response = await fetch(new URL(`art/fresh/${name}.webp`, base)), bytes = Buffer.from(await response.arrayBuffer()); assert.equal(response.status, 200, name); assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', name); }
});

test('only the game is published, and only under the project prefix', async () => {
  for (const path of ['README.md', 'docs/HANBATANG-DESIGN.md', 'scripts/build.mjs', 'package.json']) assert.equal((await fetch(new URL(path, base))).status, 404, path);
  assert.deepEqual((await readdir('dist')).sort(), ['.nojekyll', '404.html', 'art', 'fresh.html', 'index.html', 'manifest.webmanifest', 'src', 'sw.js']);
  assert.deepEqual(await readdir('dist/src'), ['fresh']); assert.deepEqual(await readdir('dist/art'), ['fresh']);
  assert.equal((await fetch(`${new URL(base).origin}/src/fresh/main.js`)).status, 404);
});

test('the page and every module under it share one version', async () => {
  const version = (await readFile('dist/index.html', 'utf8')).match(/src\/fresh\/main\.js\?v=([a-zA-Z0-9._-]+)/)?.[1]; assert.ok(version);
  let edges = 0;
  for (const name of await readdir('dist/src/fresh', {recursive: true})) if (name.endsWith('.js'))
    for (const [, ref] of (await readFile(`dist/src/fresh/${name}`, 'utf8')).matchAll(/\bfrom\s*['"](\.{1,2}\/[^'"]+)['"]/g)) { edges++; assert.ok(ref.endsWith(`.js?v=${version}`), `${name}: ${ref}`); }
  assert.ok(edges > 40, `only ${edges} imports were checked`);
});

const built = name => readFile(`dist/${name}`, 'utf8');
const marks = async () => { const [, edition, pictures] = (await built('src/fresh/edition.js')).match(/EDITION = '([^']+)', PICTURES = '([^']+)'/); return {edition, pictures}; };

test('pictures carry a mark of their own wherever they are asked for', async () => {
  const {edition, pictures} = await marks(), html = await built('index.html'), css = await built('src/fresh/fresh.css');
  assert.notEqual(edition, pictures);
  for (const [, ref] of html.matchAll(/href="(art\/fresh\/[^"]+)"/g)) assert.ok(ref.endsWith(`?v=${pictures}`), ref);
  const drawn = [...css.matchAll(/url\(([^)]*art\/fresh\/[^)]*)\)/g)]; assert.ok(drawn.length > 2);
  for (const [, ref] of drawn) assert.ok(ref.endsWith(`?v=${pictures}`), ref);
  const modules = (await readdir('dist/src/fresh', {recursive: true})).filter(name => name.endsWith('.js'));
  for (const name of modules) assert.ok(html.includes(`<link rel="modulepreload" href="./src/fresh/${name}?v=${edition}">`), `${name} is not announced`);
});

test('the game can be put on a home screen, and a link to it shows a picture', async () => {
  const app = JSON.parse(await built('manifest.webmanifest')), html = await built('index.html');
  assert.equal(new URL(app.start_url, base).href, base); assert.equal(new URL(app.scope, base).href, base);
  const size = async name => { const b = await readFile(`dist/${name.split('?')[0]}`); return b.toString('ascii', 1, 4) === 'PNG' ? `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}` : ''; };
  for (const i of app.icons) assert.equal(await size(i.src), i.sizes, i.src);
  assert.equal(await size(html.match(/rel="apple-touch-icon" href="([^"]+)"/)[1]), '180x180');
  const card = html.match(/property="og:image" content="https:\/\/seung-won-yu\.github\.io\/hanbatang\/([^"]+)"/)[1]; await access(`dist/${card}`);
});

test('an address that is not there says so and leads back to the game', async () => {
  const answer = await fetch(new URL('no/such/road', base)), page = await answer.text();
  assert.equal(answer.status, 404); assert.match(page, /href="\/hanbatang\/"/); assert.doesNotMatch(page, /(?:src|href)="\.{0,2}\/?(?:src|art)\//, 'it is shown at any depth, so it needs nothing beside itself');
});

test('every icon is there for something', async () => {
  const at = name => import(new URL(`../src/fresh/rules/${name}.js`, import.meta.url)), {ARMS, RELICS, SKILLS, VOWS} = await at('goods'), {SIGNATURE} = await at('arms'), {TALS} = await at('masks');
  const used = [ARMS, RELICS, SKILLS].flatMap(Object.keys).concat(Object.values(SIGNATURE).map(a => a.id), Object.keys(TALS).map(k => `tal-${k}`), Object.keys(VOWS).map(k => `vow-${k}`), ['book', 'soup', 'jar']);
  assert.deepEqual((await readdir('dist/art/fresh/i')).map(name => name.slice(0, -5)).sort(), [...new Set(used)].sort());
});

// Eight at a time, as a browser would.
let busy = 0; const queue = [];
async function get(url, how) {
  if (busy >= 8) await new Promise(ok => queue.push(ok));
  busy++;
  try { const r = await fetch(url, how); return new Response(await r.arrayBuffer(), {status: r.status}); } finally { busy--; queue.shift()?.(); }
}
// The worker that keeps the game on the device, run here with boxes and a line of our own.
async function keeper(source, boxes = new Map(), line = get) {
  const at = r => new URL(typeof r === 'string' ? r : r.url, base).href, heard = {};
  const open = async name => { if (!boxes.has(name)) boxes.set(name, new Map()); const box = boxes.get(name); return {match: async r => box.get(at(r))?.clone(), put: async (r, a) => { box.set(at(r), a); }, keys: async () => [...box.keys()].map(url => ({url}))}; };
  const caches = {open, keys: async () => [...boxes.keys()], delete: async name => boxes.delete(name), match: async r => { for (const box of boxes.values()) if (box.has(at(r))) return box.get(at(r)).clone(); }};
  vm.runInNewContext(source, {self: {location: new URL('sw.js', base), clients: {claim: async () => {}}, addEventListener: (name, f) => { heard[name] = f; }}, caches, URL, Set, Promise, Error, Response, setTimeout: f => setTimeout(f, 60), fetch: (r, how) => line(at(r), how)});
  const tell = async (name, e = {}) => { let left; heard[name]({...e, waitUntil: p => { left = p; }, respondWith: p => { left = p; }}); return left; };
  return {boxes, install: () => tell('install'), activate: () => tell('activate'), told: data => tell('message', {data}), ask: (url, mode = 'cors') => tell('fetch', {request: {url: at(url), method: 'GET', mode}})};
}

test('the game that was kept opens with no connection, whole or not at all', async () => {
  const {edition, pictures} = await marks(), source = await built('sw.js'), name = `hanbatang-${edition}`, files = JSON.parse(source.match(/FILES = (\[.*?\]);/)[1]);
  for (const file of files) await access(`dist/${file.split('?')[0]}`);
  assert.ok(!files.some(file => /fresh\/(haetae|rabbit|sangmo|fox|reaper)\.webp/.test(file)), 'a hero nobody has played yet is not fetched');
  let down = false, asked = 0;
  const line = async (url, how) => { asked++; if (down) throw new TypeError('no line'); return get(url, how); };
  const k = await keeper(source, new Map([['another-game', new Map()]]), line);
  await k.install(); assert.equal(k.boxes.get(name).size, files.length + 1);
  down = true; asked = 0;
  assert.match(await (await k.ask('./', 'navigate')).text(), /<title>한바탕<\/title>/); assert.equal(asked, 1, 'the page is asked for first');
  for (const file of files.slice(0, 5)) assert.equal((await k.ask(file)).status, 200); assert.equal(asked, 1, 'and nothing else is');
  await assert.rejects(k.ask(`art/fresh/fox.webp?v=${pictures}`));
  down = false; await k.ask(`art/fresh/fox.webp?v=${pictures}`); down = true; await new Promise(ok => setTimeout(ok, 20)); assert.equal((await k.ask(`art/fresh/fox.webp?v=${pictures}`)).status, 200, 'a hero is kept once played');
  // The next edition takes over what has not changed, throws the old box away, and leaves other games alone.
  down = false; asked = 0; const next = source.replaceAll(edition, 'next-one'), front = (await built('index.html')).replaceAll(edition, 'next-one');
  const n = await keeper(next, k.boxes, async (url, how) => { asked++; return url === base ? new Response(front) : get(url, how); });
  await n.install(); assert.equal(asked, files.filter(file => file.endsWith(edition)).length + 2, 'only the code is fetched again, and the page looked at before and after');
  await n.activate(); assert.deepEqual([...n.boxes.keys()].sort(), ['another-game', 'hanbatang-next-one']); assert.ok(n.boxes.get('hanbatang-next-one').has(new URL(`art/fresh/fox.webp?v=${pictures}`, base).href));
  // One file short, or a page from another edition: nothing is kept.
  const short = await keeper(source, new Map(), async (url, how) => url.includes('words.json') ? new Response('', {status: 503}) : get(url, how)); await assert.rejects(short.install()); assert.ok(!short.boxes.get(name).has(base));
  const mixed = await keeper(source, new Map(), async (url, how) => url === base ? new Response(front) : get(url, how)); await assert.rejects(mixed.install());
});

test('an edition that comes out half way leaves no mixture behind', async () => {
  const {edition} = await marks(), source = await built('sw.js'), later = (await built('index.html')).replaceAll(edition, 'next-one'); let looked = 0;
  const k = await keeper(source, new Map(), async (url, how) => url === base && looked++ ? new Response(later) : get(url, how));
  await assert.rejects(k.install()); assert.equal(k.boxes.size, 0);
});

test('a box that was emptied is filled again, and whoever was played before there was one is put in it', async () => {
  const {edition, pictures} = await marks(), source = await built('sw.js'), name = `hanbatang-${edition}`, fox = `art/fresh/fox.webp?v=${pictures}`; let down = false;
  const k = await keeper(source, new Map(), async (url, how) => { if (down) throw new TypeError('no line'); return get(url, how); });
  await k.install(); const whole = k.boxes.get(name).size; k.boxes.clear();
  await k.told({edition: 'another', played: [fox]}); assert.equal(k.boxes.size, 0, 'a page of another edition has no say');
  await k.told({edition, played: [fox]}); assert.equal(k.boxes.get(name).size, whole + 1);
  down = true; assert.equal((await k.ask(fox)).status, 200); assert.equal((await k.ask('./', 'navigate')).status, 200);
});

test('a window left open through a new edition is told so, and never handed a picture of the new one under the old name', async () => {
  const {edition, pictures} = await marks(), source = await built('sw.js'), name = `hanbatang-${edition}`, fox = `art/fresh/fox.webp?v=${pictures}`, page = await built('index.html'); let now = page;
  const k = await keeper(source, new Map(), async (url, how) => url === base ? new Response(now) : get(url, how)); await k.install(); const whole = k.boxes.get(name).size;
  now = page.replaceAll(edition, 'next-one').replaceAll(pictures, 'other-pics');
  assert.equal((await k.ask(fox)).status, 409); await k.told({edition, played: [fox]}); assert.equal(k.boxes.get(name).size, whole, 'nor is it kept');
  now = page.replaceAll(edition, 'next-one'); // new code, the same pictures
  assert.equal((await k.ask(fox)).status, 200); await new Promise(ok => setTimeout(ok, 20)); assert.equal(k.boxes.get(name).size, whole + 1);
});

test('the kept game can be asked for by name, and boxes that will not open keep nobody out', async () => {
  const source = await built('sw.js'); let asked = 0;
  const k = await keeper(source, new Map(), async (url, how) => { asked++; return get(url, how); }); await k.install(); asked = 0;
  assert.match(await (await k.ask('./?kept', 'navigate')).text(), /<title>한바탕<\/title>/); assert.equal(asked, 0);
  const shut = await keeper(source, {has: () => { throw new Error('no room'); }, keys: () => []});
  assert.equal((await shut.ask('./', 'navigate')).status, 200); assert.equal((await shut.ask('sw.js')).status, 200);
});

test('a line that hangs opens the kept game', async () => {
  const source = await built('sw.js'); let hang = false;
  const k = await keeper(source, new Map(), async (url, how) => hang ? new Promise(() => {}) : get(url, how)); await k.install(); hang = true;
  assert.match(await (await k.ask('./', 'navigate')).text(), /<title>한바탕<\/title>/);
});
