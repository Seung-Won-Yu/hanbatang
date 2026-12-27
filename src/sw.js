// Keeps the game on the device, so that it opens without a connection and a second visit costs nothing.
// The build writes the edition and the list of files. Every file but the page itself carries its edition in its address, so one address never means two things.
const EDITION = '', FILES = [];
const OURS = 'hanbatang-', BOX = OURS + EDITION, SCOPE = new URL('./', self.location), PATIENCE = 4000;
const fresh = {ignoreVary: true};

// All of it or nothing: a box with a hole in it would open a broken game. What the last edition already had is moved over, not fetched again.
async function pack() {
  const box = await caches.open(BOX), page = await fetch('./', {cache: 'no-cache'});
  if (!page.ok || !(await page.clone().text()).includes(EDITION)) throw new Error('the page is from another edition');
  await Promise.all(FILES.map(async file => {
    const had = await caches.match(file, fresh);
    if (had) return box.put(file, had);
    const got = await fetch(file);
    if (!got.ok) throw new Error(`${file} ${got.status}`);
    return box.put(file, got);
  }));
  await box.put('./', page);
}
// Other games live at this address too, so only our own boxes are thrown away. A hero's sheet that is still the right one is taken out first.
async function tidy() {
  const box = await caches.open(BOX), marks = new Set(FILES.map(file => file.split('?v=')[1]));
  for (const name of (await caches.keys()).filter(k => k.startsWith(OURS) && k !== BOX)) {
    const old = await caches.open(name);
    for (const request of await old.keys()) if (marks.has(new URL(request.url).searchParams.get('v')) && !await box.match(request, fresh)) await box.put(request, await old.match(request, fresh));
    await caches.delete(name);
  }
}

// The page comes from the network, so a new edition is there on the next visit. With no connection, or a very slow one, the kept one opens.
async function page(request) {
  const kept = await (await caches.open(BOX)).match('./', fresh);
  if (!kept) return fetch(request);
  const late = new Promise((_, no) => setTimeout(no, PATIENCE));
  try { const got = await Promise.race([fetch(request), late]); return got.ok ? got : kept; } catch { return kept; }
}
// Everything else is looked for at home first. The heroes' large sheets are not in the list: each is kept the first time it is played.
async function thing(request, url) {
  const box = await caches.open(BOX), had = await box.match(request, fresh);
  if (had) return had;
  const got = await fetch(request);
  if (got.ok && got.status === 200 && url.searchParams.has('v')) box.put(request, got.clone()).catch(() => {});
  return got;
}

self.addEventListener('install', e => e.waitUntil(pack()));
self.addEventListener('activate', e => e.waitUntil(tidy()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url), at = url.href.startsWith(SCOPE.href) && url.pathname.slice(SCOPE.pathname.length);
  if (e.request.method !== 'GET' || at === false) return;
  if (e.request.mode !== 'navigate') e.respondWith(thing(e.request, url));
  else if (at === '' || at === 'index.html' || at === 'fresh.html') e.respondWith(page(e.request));
});
