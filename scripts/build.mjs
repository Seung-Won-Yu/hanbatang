import {mkdir, cp, rm, readdir, writeFile, readFile} from 'node:fs/promises';

await rm('dist', {recursive: true, force: true});
await mkdir('dist/art', {recursive: true});
for (const name of ['index.html', 'fresh.html', 'src/fresh']) await cp(name, `dist/${name}`, {recursive: true});
await cp('public/art/fresh', 'dist/art/fresh', {recursive: true});

// Version every module edge as well as the entrypoint: Pages can cache children
// independently, which otherwise mixes old rules with a new interface.
const release = JSON.parse(await readFile('package.json', 'utf8')).version;
const version = (process.env.GITHUB_SHA?.slice(0, 12) || release).replace(/[^a-zA-Z0-9._-]/g, '');
async function stamp(folder) {
  for (const entry of await readdir(folder, {withFileTypes: true})) {
    const path = `${folder}/${entry.name}`;
    if (entry.isDirectory()) { await stamp(path); continue; }
    if (!/\.(js|html)$/.test(entry.name)) continue;
    let source = await readFile(path, 'utf8');
    source = source.replace(/(\b(?:from\s*|import\s*)['"])(\.{1,2}\/[^'"]+\.js)(['"])/g, `$1$2?v=${version}$3`);
    if (entry.name.endsWith('.html')) source = source.replace(/((?:src|href)=["'])(\.{1,2}\/[^"']+\.(?:js|css))(["'])/g, `$1$2?v=${version}$3`);
    await writeFile(path, source);
  }
}
await stamp('dist');
await writeFile('dist/.nojekyll', '');
console.log('Static build ready in dist/');
