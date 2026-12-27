// The troupe's ledger: twenty-six lines, each a thing to do and what it opens. Nothing here makes anyone stronger; it only gives them more to play with.
// Counting goes on from night to night, except where a line says "in one night".
import {ARMS, RELICS} from './goods.js';
import {HEROES} from './heroes.js';
import {TALS} from './masks.js';

// `of` is what a run has tallied, `once` counts only the best single night. `say` is the task, `per` about how much of it an ordinary early night brings.
const line = (say, of, need, per, kind, id, once) => ({say, of, need, per, kind, id, once: !!once});
export const LEDGER = [
  line('초롱 5개 켜기', 'lamps', 5, 10, 'tal', 'bune'),
  line('대장 2마리 잡기', 'chiefs', 2, 2, 'relic', 'sword'),
  line('보물 20개 얻기', 'relics', 20, 12, 'arm', 'kite'),
  line('대장 5마리 잡기', 'chiefs', 5, 2, 'hero', 'rabbit'),
  line('150번 뛰기', 'jumps', 150, 60, 'tal', 'gaksi'),
  line('초롱 40개 켜기', 'lamps', 40, 10, 'relic', 'sandals'),
  line('장수에게 6번 들르기', 'peddlers', 6, 2, 'relic', 'feather'),
  line('진화 8번 하기', 'grown', 8, 1.5, 'hero', 'sangmo'),
  line('귀신 8만 마리 잡기', 'kills', 80000, 16000, 'relic', 'soul'),
  line('서낭나무 12곳에서 빌기', 'shrines', 12, 3, 'relic', 'lid'),
  line('옛 무덤 3곳 이기기', 'graves', 3, 0.8, 'relic', 'claw'),
  line('안 맞고 서낭나무에서 빌기', 'clean', 1, 0.5, 'relic', 'straw'),
  line('돌절구 3번 쓰기', 'mortar', 3, 0.6, 'relic', 'quern'),
  line('솟대의 보물 5개 얻기', 'sotdae', 5, 1, 'relic', 'plank'),
  line('두억시니의 돌진 10번 피하기', 'dodged', 10, 3, 'relic', 'cheoyong'),
  line('별 3개 모으기', 'stars', 3, 0.6, 'relic', 'mapae'),
  line('인절미 50개 먹기', 'cakes', 50, 10, 'arm', 'syrup'),
  line('엽전 50닢 먹은 불가사리 잡기', 'fed', 50, 15, 'tal', 'malttugi', true),
  line('한 판에 진화 네 번 하기', 'grown', 4, 1.5, 'tal', 'seonbi', true),
  line('한 판에 꼬리물기 터뜨리기', 'burst', 1, 0.3, 'relic', 'pearl', true),
  line('한 판에 급소로 1만 마리 잡기', 'crits', 10000, 2000, 'relic', 'ledger', true),
  line('한자리에서 30초 버티기', 'stood', 30, 10, 'relic', 'gamtu', true),
  line('한 번에 이어 뛰기 10번', 'longest', 10, 4, 'relic', 'scroll', true),
  line('한 고을의 항아리 모두 열기', 'jars', 10, 4, 'relic', 'horn', true),
  line('우물에 걸고 고을 넘기', 'wells', 1, 0.2, 'relic', 'jamyeong'),
  line('처녀귀신 3천 마리 잡기', 'brides', 3000, 500, 'relic', 'peach'),
];
// Two of the troupe are not in the ledger. They have to be met.
export const MET = {fox: '갈대나루의 풀숲에 놓인 구슬', reaper: '가문 산성의 바위에 놓인 명부'};
const MOST = 3, EARLY = 10, all = kind => LEDGER.filter(l => l.kind === kind).map(l => l.id);
const LATER = {hero: [...all('hero'), ...Object.keys(MET)], arm: all('arm'), tal: all('tal'), relic: all('relic')};
const POOL = {hero: Object.keys(HEROES), arm: Object.keys(ARMS), tal: Object.keys(TALS), relic: Object.keys(RELICS)};
export const keyOf = l => `${l.kind}:${l.id}`;

// `book` is what the ledger needs kept: {count, best, open: {key: night opened}, fresh: [keys]}.
export const emptyBook = () => ({count: {}, best: {}, open: {}, fresh: []});
export const isOpen = (book, kind, id) => !LATER[kind].includes(id) || !!book.open[`${kind}:${id}`];
export const known = (book, kind) => POOL[kind].filter(id => isOpen(book, kind, id));
// What a new run is told.
export const terms = book => ({
  open: {arms: known(book, 'arm'), tals: known(book, 'tal'), relics: known(book, 'relic')},
  fresh: book.fresh.map(k => k.split(':')[1]),
  secrets: ['toad', 'captive', ...(isOpen(book, 'hero', 'fox') ? [] : ['foxbead']), ...(isOpen(book, 'hero', 'reaper') ? [] : ['rollbook'])],
});
export const done = (book, l) => Math.min(l.need, Math.floor((l.once ? book.best : book.count)[l.of] || 0));
// Lines still open, the fewest ordinary nights away first. One already filled and only waiting for its turn is no nights away at all.
const nights = (book, l) => (l.need - done(book, l)) / l.per;
export const nearest = book => LEDGER.filter(l => !book.open[keyOf(l)]).sort((a, b) => nights(book, a) - nights(book, b));

// Write a run into the book. It can be called at any time and as often as you like: only what is new since last time is counted.
// Three lines at most open in one night, the rest wait for the next. `last` closes the night, and in the first ten nobody goes home with nothing.
export function settle(book, run, {last = false, night = 99} = {}) {
  const paid = run.paid ||= {}, opened = run.unlocked ||= [];
  for (const {of, once} of LEDGER) {
    const now = run.tally[of] || 0;
    if (once) book.best[of] = Math.max(book.best[of] || 0, now);
  }
  for (const of of new Set(LEDGER.filter(l => !l.once).map(l => l.of))) { const now = run.tally[of] || 0; book.count[of] = (book.count[of] || 0) + now - (paid[of] || 0); paid[of] = now; }
  const news = [], open = key => { book.open[key] = night; opened.push(key); news.push(key); };
  for (const id of run.met) if (MET[id] && !book.open[`hero:${id}`]) open(`hero:${id}`);
  const tasks = () => opened.filter(k => !(k.startsWith('hero:') && MET[k.slice(5)])).length;
  for (const l of LEDGER) if (tasks() < MOST && !book.open[keyOf(l)] && done(book, l) >= l.need) open(keyOf(l));
  if (last && !opened.length && night <= EARLY) { const l = LEDGER.find(l => !book.open[keyOf(l)]); if (l) { open(keyOf(l)); run.given = true; } }
  // What was opened tonight has to turn up in the next night, and only in the next.
  if (last) book.fresh = [...opened];
  return news;
}
// Those who were here before there was a ledger keep what they had: everyone they could play, and everything they had already found.
export function inherit(book, seen) {
  for (const id of ['rabbit', 'sangmo']) book.open[`hero:${id}`] = 1;
  for (const id of Object.keys(seen)) if (LATER.relic.includes(id)) book.open[`relic:${id}`] = 1;
  return book;
}
