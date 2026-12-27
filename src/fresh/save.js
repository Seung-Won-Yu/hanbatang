// What is kept between visits. Its own key: nothing here touches the older games' records.
import {HEROES} from './rules/heroes.js';
import {emptyBook, inherit, isOpen} from './rules/ledger.js';
import {TOWNS} from './rules/towns.js';

export const KEY = 'hanbatang-v1';
let last = null;
// `most` is the most ghosts sent home in one night by each hero, `rate` the best second anyone had, `pass` how many ways over the mountains are behind you and `climb` which one you mean to take.
// `half` is a night put away half way, `news` what the yard has not been told yet.
const blank = () => ({hero: 'dokkaebi', mute: false, still: null, dim: null, big: false, learned: {}, most: {}, rate: 0, seen: {}, nights: 0, wins: 0, pass: 0, climb: 0, book: null, half: null, news: {ledger: 0, hoard: 0}});
export function load() {
  let v = null;
  try { v = JSON.parse(last = localStorage.getItem(KEY)); } catch { /* a private window, or a torn page */ }
  const kept = {...blank(), ...(v && typeof v === 'object' && !Array.isArray(v) ? v : {})};
  for (const k of ['learned', 'most', 'seen']) if (!kept[k] || typeof kept[k] !== 'object') kept[k] = {};
  // Before there was a ledger everything was open. Whoever played then keeps whom and what they had.
  if (!kept.book?.open) kept.book = kept.nights ? inherit(emptyBook(), kept.seen) : emptyBook();
  else kept.book = {...emptyBook(), ...kept.book};
  // Nobody who is not there, or not out yet, and no night that cannot be opened.
  if (!HEROES[kept.hero] || !isOpen(kept.book, 'hero', kept.hero)) kept.hero = 'dokkaebi';
  if (!HEROES[kept.half?.hero?.kind] || !TOWNS[kept.half.town] || !Number.isFinite(kept.half.t)) kept.half = null;
  kept.news = {...blank().news, ...kept.news};
  return kept;
}
// Whether it could be written down.
export function save(v) { try { const s = JSON.stringify(v); localStorage.setItem(KEY, s); last = s; return true; } catch { return false; } }
// Whether what is written there is still what this window read or wrote last.
export function ours() { try { return localStorage.getItem(KEY) === last; } catch { return true; } }
