// What is kept between visits. Its own key: nothing here touches the older games' records.
import {emptyBook, inherit} from './rules/ledger.js';

const KEY = 'hanbatang-v1';
// `most` is the most ghosts sent home in one night by each hero, `rate` the best second anyone had, `pass` how many ways over the mountains are behind you and `climb` which one you mean to take.
// `half` is a night put away half way, `news` what the yard has not been told yet.
const blank = () => ({hero: 'dokkaebi', mute: false, still: false, dim: false, big: false, learned: {}, most: {}, rate: 0, seen: {}, nights: 0, wins: 0, pass: 0, climb: 0, book: null, half: null, news: {ledger: 0, hoard: 0}});
export function load() {
  let v = null;
  try { v = JSON.parse(localStorage.getItem(KEY)); } catch { /* a private window, or a torn page */ }
  const kept = {...blank(), ...(v && typeof v === 'object' && !Array.isArray(v) ? v : {})};
  for (const k of ['learned', 'most', 'seen']) if (!kept[k] || typeof kept[k] !== 'object') kept[k] = {};
  // Before there was a ledger everything was open. Whoever played then keeps whom and what they had.
  if (!kept.book?.open) kept.book = kept.nights ? inherit(emptyBook(), kept.seen) : emptyBook();
  else kept.book = {...emptyBook(), ...kept.book};
  return kept;
}
export function save(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private window */ } }
