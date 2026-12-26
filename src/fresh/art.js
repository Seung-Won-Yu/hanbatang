const at = 'art/fresh/';
const picture = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const heroes = {};
export const icon = id => `${at}i/${id}.webp`;
export const portrait = id => `${at}big-${id}.webp`;
export async function loadArt(first) {
  const [sheets, table] = await Promise.all([fetch(`${at}sheets.json`).then(r => r.json()), picture(`${at}table.webp`)]);
  const art = {sheets, table, heroes, quality: 1};
  await loadHero(first);
  return art;
}
export async function loadHero(id) { heroes[id] ??= await picture(`${at}${id}.webp`); }
