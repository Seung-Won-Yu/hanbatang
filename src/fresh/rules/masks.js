// Eight masks. The first leader of each village leaves one: three to choose from, each of another way. They pile up, the good and the bad of them,
// and once the lord of the village falls, the mask from there turns to gold.
import {volley} from './arms.js';
import {WAYS} from './goods.js';
import {take} from './village.js';
import {tune} from './run.js';
import {LAST} from './towns.js';

export const TALS = {
  choraengi: {name: '초랭이탈', way: 'run', word: '방정맞은', good: '뛰면 모든 무기가 한 번 더 나가요. 1초에 한 번', gold: '한 번 뛸 때 모든 무기가 두 번 더 나가요', whole: '뛰면 모든 무기가 두 번 더 나가요. 1초에 한 번', first: true},
  yangban: {name: '양반탈', way: 'stand', word: '점잖은', good: '2초를 서면 공격이 1.5배 빠르고 3분의 1 덜 아파요', bad: '이어 뛰어도 속도가 절반만 붙어요', gold: '1초만 서도 세지고, 이어 뛰면 속도도 다 붙어요', whole: '1초를 서면 공격이 1.5배 빠르고 3분의 1 덜 아파요. 이어 뛰어도 속도가 다 붙어요', first: true},
  imae: {name: '이매탈', way: 'coin', word: '헤벌쭉한', good: '보물 셋에 하나꼴로 하나가 더 나와요', bad: '장수가 물건을 보자기로 가려요', gold: '보물 둘에 하나꼴로 하나가 더 나오고, 장수의 보자기가 걷혀요', whole: '보물 둘에 하나꼴로 하나가 더 나와요. 장수의 물건도 다 보여요', first: true},
  jji: {name: '주지탈', way: 'guard', word: '사나운', good: '가까운 귀신 10마리마다 공격력 +5%, 60마리까지', gold: '가까운 귀신 10마리마다 공격력 +8%가 돼요', whole: '가까운 귀신 10마리마다 공격력 +8%, 60마리까지', first: true},
  bune: {name: '부네탈', way: 'run', word: '사뿐한', good: '초롱을 켤 때마다 공격력과 달리는 속도 +0.5%', gold: '초롱마다 공격력과 달리는 속도 +1%. 이미 켠 것도 세요', whole: '초롱을 켤 때마다 공격력과 달리는 속도 +1%'},
  gaksi: {name: '각시탈', way: 'crit', word: '날아오른', good: '뛰면 0.4초 동안 안 맞고 때리는 족족 급소예요. 3초에 한 번', bad: '땅에서는 15% 더 아파요', gold: '2초에 한 번씩 급소를 노리고, 땅에서도 더 안 아파요', whole: '뛰면 0.4초 동안 안 맞고 때리는 족족 급소예요. 2초에 한 번'},
  malttugi: {name: '말뚝이탈', way: 'crit', word: '겁 없는', good: '대장을 잡으면 보물과 엽전이 둘씩 나와요', bad: '고을마다 첫 대장이 둘씩 와요', gold: '대장을 잡으면 보물이 셋씩 나와요', whole: '대장을 잡으면 보물이 셋씩, 엽전이 둘씩 나와요. 고을마다 첫 대장도 둘씩 와요'},
  seonbi: {name: '선비탈', way: 'hit', word: '깐깐한', good: '짝 재주가 없어도 무기가 진화해요', bad: '무기 칸이 더 안 늘어요', gold: '무기 칸도 다시 늘어요', whole: '짝 재주가 없어도 무기가 진화하고, 무기 칸도 다시 늘어요', only: true},
};
export const wears = (run, id) => run.tals.find(t => t.id === id);
export function offerTals(run) {
  const {roll} = run, open = Object.keys(TALS).filter(id => !wears(run, id) && (!run.open || run.open.tals.includes(id)) && (!TALS[id].only || !run.tals.length)), list = [];
  // Whatever the ledger opened last is always among the three.
  for (const id of [...open.filter(k => run.fresh?.includes(k)), ...open.sort(() => roll() - 0.5)]) if (list.length < 3 && !list.some(k => TALS[k].way === TALS[id].way)) list.push(id);
  return list.map(id => ({id}));
}
export function wear(run, id) {
  const {way} = TALS[id], first = !run.tals.length;
  run.tals.push({id, town: run.town, gold: false, lamps: run.tally.lamps});
  if (id === 'seonbi') run.armCap = Math.max(2, run.arms.length);
  if (first) { run.way = way; take(run, WAYS[way].chain); }
  run.spree = 10; // ten seconds of dancing
  run.events.push({t: 'mask', id, chain: first ? WAYS[way].chain : null});
  // The lord of this village may already be down.
  if (run.beaten && run.town < LAST && gild(run)) run.events.push({t: 'gold', id});
  tune(run);
}
export function gild(run) {
  const t = run.tals.find(t => t.town === run.town);
  if (!t || t.gold) return null;
  t.gold = true;
  if (t.id === 'seonbi') run.armCap = 9;
  tune(run);
  return t.id;
}
export function shape(run, s) {
  const b = wears(run, 'bune');
  if (b) { const v = b.gold ? run.tally.lamps * 0.01 : (run.tally.lamps - b.lamps) * 0.005; s.dmg += v; s.speed += Math.min(0.5, v); }
}
// What the masks make of this very moment.
export function mood(run) {
  const j = wears(run, 'jji');
  return (run.spree > 0 ? 3 : 1) * (j ? 1 + Math.min(6, Math.floor(run.close / 10)) * (j.gold ? 0.08 : 0.05) : 1);
}
// Stood long enough, and for as long after as anything else that standing gives.
const planted = run => { const y = wears(run, 'yangban'); return !!y && run.root >= (y.gold ? 1.7 : 2.7); }; // the first root comes at once, so that is one second and two
export const poise = run => planted(run) ? 1.5 : 1, firm = run => planted(run) ? 2 / 3 : 1;
// A jump you asked for, not one the hero took alone.
export function sprung(run) {
  const c = wears(run, 'choraengi'), g = wears(run, 'gaksi');
  if (c && run.clock > (c.next || 0)) { c.next = run.clock + 1; volley(run); if (c.gold) run.encore = 0.14; }
  if (g && run.clock > (g.next || 0)) { g.next = run.clock + (g.gold ? 2 : 3); run.hero.safe = Math.max(run.hero.safe, 0.4); run.sure = 0.4; run.events.push({t: 'flit', x: run.hero.x, y: run.hero.y}); }
}
