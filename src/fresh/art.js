const at = 'art/fresh/';
const picture = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const json = name => fetch(at + name).then(r => { if (!r.ok) throw new Error(`${name} ${r.status}`); return r.json(); });
const heroes = {};
let letters = {};
export const icon = id => `${at}i/${id}.webp`;
export const face = id => `${at}yard/face-${id}.webp`;
export const standing = id => `${at}yard/${id}.webp`;
// The next village seen from the pass, and the one who stands there looking down at it.
export const outlook = (id, hero) => [`${at}yard/${['', 'ford', 'fort'][id]}.webp`, `${at}yard/back-${hero}.webp`];
export async function loadArt(first) {
  const [sheets, table, fx, lines] = await Promise.all([json('sheets.json'), picture(`${at}table.webp`), picture(`${at}fx.webp`), json('words.json')]);
  letters = lines;
  const art = {sheets, table, fx, heroes, quality: 1};
  await loadHero(first);
  return art;
}
export async function loadHero(id) { heroes[id] ??= await picture(`${at}${id}.webp`); }

// Brush lettering, a letter at a time. A word with a letter that was never written comes out as ordinary heavy type.
export const outline = letter => letters[letter];
const written = word => {
  let x = 0, d = '';
  for (const c of word) { const o = letters[c]; if (!o) return `<span>${word}</span>`; d += `<path d="${o[1]}"${x ? ` transform="translate(${x})"` : ''}/>`; x += o[0]; }
  return `<svg viewBox="0 0 ${x} 500" style="width:${(x / 500).toFixed(3)}em">${d}</svg>`;
};
export const brush = text => `<span class="brush" role="img" aria-label="${text}">${text.split(' ').map(written).join(' ')}</span>`;
