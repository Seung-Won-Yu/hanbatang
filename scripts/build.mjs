import {createHash} from 'node:crypto';
import {cp, mkdir, readFile, readdir, rm, writeFile} from 'node:fs/promises';

await rm('dist', {recursive: true, force: true});
await mkdir('dist/art', {recursive: true});
for (const name of ['index.html', 'fresh.html', '404.html', 'manifest.webmanifest', 'src/fresh']) await cp(name, `dist/${name}`, {recursive: true});
await cp('public/art/fresh', 'dist/art/fresh', {recursive: true});

const all = async folder => (await readdir(folder, {recursive: true, withFileTypes: true})).filter(e => e.isFile()).map(e => `${e.parentPath ?? e.path}/${e.name}`).sort();
const text = path => readFile(path, 'utf8');
const swap = (source, from, to, path) => { if (source.split(from).length !== 2) throw new Error(`${path}: ${from} should be there once`); return source.replace(from, () => to); };

// Every address carries its edition, because Pages lets a browser keep each file for ten minutes on its own: without it old rules meet a new screen, or an old sheet a new list of where things are on it.
// The code changes with every release. The pictures have a mark of their own, so a release that touches none of them costs nobody a second download.
const pictures = await all('dist/art/fresh'), hash = createHash('sha256');
for (const path of pictures) hash.update(path).update(await readFile(path));
const PICTURES = hash.digest('hex').slice(0, 10);
const EDITION = (process.env.GITHUB_SHA?.slice(0, 12) || `${JSON.parse(await text('package.json')).version}-${Date.now().toString(36)}`).replace(/[^a-zA-Z0-9._-]/g, '');

// What is written for whoever reads the code stays here: whole lines of remarks, and how far a line stands in, are a sixth of what a first visit has to wait for. Nothing else about a line changes.
const bare = source => source.replace(/^[ \t]*\/\/.*\n/gm, '').replace(/^[ \t]+/gm, '');
const modules = (await all('dist/src/fresh')).filter(path => path.endsWith('.js'));
for (const path of modules) {
  const source = path.endsWith('/edition.js') ? swap(await text(path), "EDITION = '', PICTURES = ''", `EDITION = '${EDITION}', PICTURES = '${PICTURES}'`, path) : await text(path);
  await writeFile(path, bare(source).replace(/(\bfrom\s*['"]\.{1,2}\/[^'"]+\.js)(['"])/g, `$1?v=${EDITION}$2`));
}
const css = 'dist/src/fresh/fresh.css';
await writeFile(css, (await text(css)).replace(/\/\*[^]*?\*\/\n?/g, '').replace(/(url\(\.\.\/\.\.\/art\/fresh\/[^)?]+)\)/g, `$1?v=${PICTURES})`));

// The browser is told of every module at once, not one import at a time.
const at = path => './' + path.slice('dist/'.length), page = 'dist/index.html';
let html = swap(await text(page), '<!-- modules -->', modules.map(path => `<link rel="modulepreload" href="${at(path)}">`).join('\n'), page);
html = html.replace(/((?:src|href)="\.\/[^"]+\.(?:js|css))"/g, `$1?v=${EDITION}"`).replace(/(href="art\/fresh\/[^"]+)"/g, `$1?v=${PICTURES}"`);
await writeFile(page, html);

// What is kept on the device for playing without a connection. The heroes' large sheets are left out: each is kept the first time it is played.
const large = /\/(?:haetae|rabbit|sangmo|fox|reaper)\.webp$/;
const kept = [...modules, css].map(path => `${at(path)}?v=${EDITION}`).concat(pictures.filter(path => !path.includes('/fresh/app/') && !(large.test(path) && !path.includes('/yard/'))).map(path => `${at(path)}?v=${PICTURES}`));
await writeFile('dist/sw.js', swap(await text('src/sw.js'), "EDITION = '', FILES = []", `EDITION = '${EDITION}', FILES = ${JSON.stringify(kept)}`, 'src/sw.js'));
await writeFile('dist/.nojekyll', '');
console.log(`Static build ready in dist/ · edition ${EDITION}, pictures ${PICTURES}, ${kept.length} files kept for playing offline`);
