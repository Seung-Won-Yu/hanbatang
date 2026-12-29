// Everything that is fetched. A picture's address carries the mark of the pictures it belongs with, so an old sheet can never be read with a new list of where things are on it.
import {PICTURES} from './edition.js';
import {LATE} from './view/strokes.js';

const to = name => `art/fresh/${name}${PICTURES && `?v=${PICTURES}`}`;
const heroes = {}, coming = {}, QUIET = 15000;
let letters = {}, got = 0, all = 0, blind = 0;
// How much of what was asked for is here, by weight. Nothing is said while something asked for has not yet told its weight.
export const share = () => all && !blind ? got / all : 0;
export const weighed = () => all && !blind ? `${(got / 1e6).toFixed(1)} / ${(all / 1e6).toFixed(1)}MB` : '';
// A line that has gone quiet counts as lost, and what was lost is asked for again twice, a little later each time.
async function get(name) {
  let told = false;
  const weigh = is => { if (told !== is) { told = is; blind += is ? -1 : 1; } };
  blind++;
  for (let again = 0; ; again++) {
    const cut = new AbortController(), parts = [];
    let patience = setTimeout(() => cut.abort(), QUIET), size = 0, mine = 0;
    try {
      const answer = await fetch(to(name), {signal: cut.signal});
      if (!answer.ok) throw Object.assign(new Error(`${name} ${answer.status}`), {newer: answer.status === 409}); // sw.js: the site has moved on to another edition
      all += size = answer.headers.get('content-encoding') ? 0 : Number(answer.headers.get('content-length')) || 0; weigh(true); // squeezed on the way, its length says nothing of what comes out
      for (const reader = answer.body.getReader(); ;) {
        const {done, value} = await reader.read();
        if (done) break;
        clearTimeout(patience); patience = setTimeout(() => cut.abort(), QUIET);
        parts.push(value); if (size) { mine += value.length; got += value.length; }
      }
      return new Blob(parts, {type: answer.headers.get('content-type') || ''});
    } catch (e) {
      got -= mine; all -= size;
      if (e.newer || again > 1) { weigh(true); throw e; }
      weigh(false);
      await new Promise(ok => setTimeout(ok, 900 * (again + 1)));
    } finally { clearTimeout(patience); }
  }
}
async function picture(name) {
  const i = new Image(), src = URL.createObjectURL(await get(name));
  try { await new Promise((ok, no) => { i.onload = ok; i.onerror = () => no(new Error(name)); i.src = src; }); } catch (e) { URL.revokeObjectURL(src); throw e; }
  if (name === 'table.webp') cloth('table', src); else URL.revokeObjectURL(src);
  return i;
}
// Small pictures on the page are cut from the table sheet as well, and out of what is here already: a line that breaks leaves no empty ring.
// What was put on the page before the sheet came turns to it by itself.
const cloth = (id, src) => document.documentElement.style.setProperty(`--${id}`, `url(${src})`);
export const swatch = id => `var(--${id}, url(${sheet(id)}))`;
const json = async name => JSON.parse(await (await get(name)).text());

export const icon = id => to(`i/${id}.webp`);
export const face = id => to(`yard/face-${id}.webp`);
export const standing = id => to(`yard/${id}.webp`);
export const sheet = id => to(`${id}.webp`);
// The table sheet comes in two files, one laid under the other: what the first village shows, and the leaders, the lords and the other villages. Which of the two holds this line of it, and where that file begins.
export const half = ({cut, h}, y) => y < cut ? {id: 'table', top: 0, tall: cut} : {id: 'later', top: cut, tall: h - cut};
// The next village seen from the pass, and the one who stands there looking down at it.
export const outlook = (id, hero) => [to(`yard/${['', 'ford', 'fort'][id]}.webp`), to(`yard/back-${hero}.webp`)];
// What the first screen needs: the lettering, and where things are on the sheets.
export async function loadArt() {
  const [sheets, lines] = await Promise.all([json('sheets.json'), json('words.json')]);
  letters = lines;
  return {sheets, table: null, later: null, fx: null, sparks: {}, heroes, quality: 1};
}
// What the hills are drawn with. Five times as heavy, so it comes while the first screen is being looked at.
export async function loadField(art) { [art.table, art.fx] = await Promise.all([art.table || picture('table.webp'), art.fx || picture('fx.webp')]); }
// The rest of the table. A first night can begin without it, and it comes in the middle of one: unpacked off to the side, or the hills would stand still for a tenth of a second.
// Before it the rows of fire that a treasure sets off, which is twenty seconds in at the soonest.
let more = null;
const loadSparks = art => Promise.all(LATE.filter(name => !art.sparks[name]).map(async name => { art.sparks[name] = await picture(`fx/${name}.webp`); }));
export const loadRest = art => more ??= loadSparks(art).then(() => get('later.webp')).then(b => { cloth('later', URL.createObjectURL(b)); return createImageBitmap(b, {premultiplyAlpha: 'premultiply'}); }).then(i => { art.later = i; }, e => { more = null; throw e; });
export const loadHero = id => coming[id] ??= picture(`${id}.webp`).then(i => { heroes[id] = i; }, e => { delete coming[id]; throw e; });

// Brush lettering, a letter at a time. A word with a letter that was never written comes out as ordinary heavy type.
export const outline = letter => letters[letter];
const written = word => {
  let x = 0, d = '';
  for (const c of word) { const o = letters[c]; if (!o) return `<span>${word}</span>`; d += `<path d="${o[1]}"${x ? ` transform="translate(${x})"` : ''}/>`; x += o[0]; }
  return `<svg viewBox="0 0 ${x} 500" style="width:${(x / 500).toFixed(3)}em">${d}</svg>`;
};
export const brush = text => `<span class="brush" role="img" aria-label="${text}">${text.split(' ').map(written).join(' ')}</span>`;
