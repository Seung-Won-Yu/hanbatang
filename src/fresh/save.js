// What is kept between visits. Its own key: nothing here touches the older games' records.
const KEY = 'hanbatang-v1';
const blank = {hero: 'dokkaebi', mute: false, still: false, learned: {}, best: {}, pairs: {}, seen: {}, nights: 0};
export function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY));
    return v && typeof v === 'object' ? {...blank, ...v} : {...blank};
  } catch { return {...blank}; }
}
export function save(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private window */ } }
