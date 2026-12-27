import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile, readdir, access} from 'node:fs/promises';
import {createPreviewServer} from './preview-server.mjs';

let server, base;
before(async () => {
  await access('dist/index.html');
  server = createPreviewServer();
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  base = `http://127.0.0.1:${server.address().port}/woodland-survivors/`;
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
  const names = [...Object.keys(sheets), 'fx', ...['dokkaebi', 'haetae', 'rabbit', 'sangmo', 'fox', 'reaper'].flatMap(id => [`yard/${id}`, `yard/face-${id}`]), ...(await readdir('public/art/fresh/i')).filter(name => name.endsWith('.webp')).map(name => `i/${name.slice(0, -5)}`)];
  assert.ok(names.length >= 40);
  for (const name of names) { const response = await fetch(new URL(`art/fresh/${name}.webp`, base)), bytes = Buffer.from(await response.arrayBuffer()); assert.equal(response.status, 200, name); assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', name); }
});

test('only the game is published, and only under the project prefix', async () => {
  for (const path of ['README.md', 'docs/HANBATANG-DESIGN.md', 'scripts/build.mjs', 'package.json']) assert.equal((await fetch(new URL(path, base))).status, 404, path);
  assert.deepEqual((await readdir('dist')).sort(), ['.nojekyll', 'art', 'fresh.html', 'index.html', 'src']);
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
