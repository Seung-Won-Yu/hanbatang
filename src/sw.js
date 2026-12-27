// Keeps the game on the device, so that it opens without a connection and a second visit costs nothing.
// The build writes the edition and the list of files. Every file but the page itself carries its edition in its address, so one address never means two things.
const EDITION = '', FILES = [];
const OURS = 'hanbatang-', BOX = OURS + EDITION, SCOPE = new URL('./', self.location), PATIENCE = 4000;
const fresh = {ignoreVary: true};
// A box that will not open is no reason to keep anybody out: then everything simply comes from the network.
const had = async what => { try { return await (await caches.open(BOX)).match(what, fresh); } catch { return undefined; } };
const keep = async (what, answer) => { try { await (await caches.open(BOX)).put(what, answer); } catch { /* full, most likely */ } };

// All of it or nothing: a box with a hole in it would open a broken game. What the last edition already had is moved over, not fetched again.
async function front() {
  const page = await fetch('./', {cache: 'no-cache'});
  if (!page.ok || !(await page.clone().text()).includes(EDITION)) throw new Error('the page is from another edition');
  return page;
}
// An address of this edition that is only now asked for, days later perhaps: is the site still the one it was written for? Pictures keep their mark through editions that leave them alone.
const MARKS = new Set(FILES.map(file => file.split('?v=')[1]));
async function stale(mark) {
  if (!MARKS.has(mark)) return false;
  const page = await fetch('./', {cache: 'no-cache'});
  return page.ok && !(await page.text()).includes(mark);
}
async function pack() {
  await front();
  const box = await caches.open(BOX);
  await Promise.all(FILES.map(async file => {
    const old = await caches.match(file, fresh);
    if (old) return box.put(file, old);
    const got = await fetch(file);
    if (!got.ok) throw new Error(`${file} ${got.status}`);
    return box.put(file, got);
  }));
  // Pages answers to an old address with the newest file. So if an edition came out while this was going on, some of these are not what they say.
  try { await box.put('./', await front()); } catch (e) { await caches.delete(BOX); throw e; }
}
// Asked by the page once a night can begin: a box that was emptied is filled again, and whoever was played before there was a box is put in it.
async function mend({edition, played = []}) {
  if (edition !== EDITION) return;
  if (!await had('./')) await pack();
  for (const file of played) if (!await had(file)) { const got = await fetch(file); if (got.ok && !await stale(file.split('?v=')[1])) await keep(file, got); }
}
// Other games live at this address too, so only our own boxes are thrown away. A hero's sheet that is still the right one is taken out first.
async function tidy() {
  const box = await caches.open(BOX);
  for (const name of (await caches.keys()).filter(k => k.startsWith(OURS) && k !== BOX)) {
    const old = await caches.open(name);
    for (const request of await old.keys()) if (MARKS.has(new URL(request.url).searchParams.get('v')) && !await box.match(request, fresh)) await box.put(request, await old.match(request, fresh));
    await caches.delete(name);
  }
}

// The page comes from the network, so a new edition is there on the next visit. With no connection, or a very slow one, the kept one opens. So it does when it is asked for by name, because the new one would not.
async function page(request) {
  const kept = await had('./');
  if (!kept) return fetch(request);
  if (new URL(request.url).search === '?kept') return kept;
  const late = new Promise((_, no) => setTimeout(no, PATIENCE));
  try { const got = await Promise.race([fetch(request), late]); return got.ok ? got : kept; } catch { return kept; }
}
// Everything else is looked for at home first. The heroes' large sheets are not in the list: each is kept the first time it is played.
async function thing(request, url) {
  const mine = await had(request);
  if (mine) return mine;
  const got = await fetch(request), mark = url.searchParams.get('v');
  if (!got.ok || got.status !== 200 || !mark) return got;
  // Drawn from the wrong sheet a hero falls to pieces, so the page is told instead.
  try { if (await stale(mark)) return new Response('', {status: 409}); } catch { return got; }
  keep(request, got.clone());
  return got;
}

self.addEventListener('install', e => e.waitUntil(pack()));
self.addEventListener('activate', e => e.waitUntil(tidy().then(() => self.clients.claim())));
self.addEventListener('message', e => e.waitUntil(mend(e.data || {}).catch(() => {})));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url), at = url.href.startsWith(SCOPE.href) && url.pathname.slice(SCOPE.pathname.length);
  if (e.request.method !== 'GET' || at === false) return;
  if (e.request.mode !== 'navigate') e.respondWith(thing(e.request, url));
  else if (at === '' || at === 'index.html' || at === 'fresh.html') e.respondWith(page(e.request));
});
