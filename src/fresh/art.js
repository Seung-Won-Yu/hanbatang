const at = 'art/fresh/';
const picture = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const json = name => fetch(at + name).then(r => r.json());
const heroes = {};
let words = {};
export const icon = id => `${at}i/${id}.webp`;
export const face = id => `${at}yard/face-${id}.webp`;
export const standing = id => `${at}yard/${id}.webp`;
export async function loadArt(first) {
  const [sheets, table, fx, lines] = await Promise.all([json('sheets.json'), picture(`${at}table.webp`), picture(`${at}fx.webp`), json('words.json')]);
  words = lines;
  const art = {sheets, table, fx, heroes, quality: 1};
  await loadHero(first);
  return art;
}
export async function loadHero(id) { heroes[id] ??= await picture(`${at}${id}.webp`); }

// Brush lettering. Words that were never written come out as ordinary heavy type.
export const outline = word => words[word];
export const brush = text => `<span class="brush" role="img" aria-label="${text}">${text.split(' ').map(w => words[w] ? `<svg viewBox="0 0 ${words[w][0]} 500" style="width:${(words[w][0] / 500).toFixed(3)}em"><path d="${words[w][1]}"/></svg>` : `<span>${w}</span>`).join(' ')}</span>`;
