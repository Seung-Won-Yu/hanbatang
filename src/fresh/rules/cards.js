// Cards: what is dealt when a level is reached, and what taking one does. A weapon and the skill it goes with ripen together at five.
import {ARMS, GRADES, RIPE, SKILLS, VOWS} from './goods.js';
import {HEROES} from './heroes.js';
import {wears} from './masks.js';
import {CHIEFS} from './towns.js';

// A place for a weapon opens at these levels, and one for a skill at these.
export const ARM_AT = [1, 3, 9, 16], SKILL_AT = [2, 5, 11, 18];
const places = (at, level) => at.filter(l => level >= l).length;
export const armRoom = run => Math.min(run.armCap, places(ARM_AT, run.level)), skillRoom = run => places(SKILL_AT, run.level);
const UP_NAME = {dmg: '피해', n: '개수', size: '크기', rate: '빠르기', last: '지속', bounce: '튕김'};
// How many go out at once is worked out one throw at a time, so 1.7 is one, and two every seven times in ten.
// A card says so as the average, and its row is headed so.
const round = v => Math.round(v * 10) / 10, many = v => `${round(v)}개`, broken = (...list) => list.some(v => round(v) % 1);
const whole = v => String(Math.round(v));
// Quick at first, then steeper: past ten, a crowd that melts is worth less and less to learn from.
// The first card is owed early, even to somebody who only runs away.
export const need = level => level < 2 ? 8 : Math.round(5 + level * 5 + level * level * 1.5 + Math.max(0, level - 10) ** 3 * 0.5);
// When there is nothing left to raise, there is always this.
const MORE = {dmg: [0.04, '+4%'], rate: [0.04, '+4%'], size: [0.04, '+4%'], hp: [10, '+10']}; // a strip of the same four cloths a shrine gives

function grade(run) {
  const luck = run.stat.luck;
  return run.roll.weighted(GRADES, g => g.weight * (g.mul > 1 ? luck ** (g.mul) : 1));
}
export function offers(run) {
  const {roll} = run, list = [], open = [];
  // A weapon that is ripe is not a choice but a moment: its last form comes alone, when it is ready and not when luck says so.
  const due = run.arms.find(a => ripe(run, a));
  if (due) return [{kind: 'grow', id: due.id, name: due.grown.name, c: due.c, line: due.grown.line, grade: GRADES[3], tag: `${due.name} 진화`, rows: []}];
  const owns = id => run.skills.some(r => r.id === id), room = skillRoom(run) - run.skills.length, may = id => !run.banned.includes(id);
  const skill = id => () => {
    const own = run.skills.find(r => r.id === id), g = grade(run), r = SKILLS[id], add = r.by * g.mul, now = own?.add || 0, show = v => r.unit === '%' ? `+${Math.round(v * 100)}%` : r.stat === 'n' ? many(v) : `+${whole(v)}`, of = run.arms.find(a => a.mate === id && !a.big);
    return {kind: 'skill', id, name: r.name, line: r.line, grade: g, tag: own ? `${own.lv} → ${own.lv + 1}` : '새 재주', add, mate: own ? null : of?.name, rows: [[r.stat === 'n' && broken(now, now + add) ? '평균 추가 개수' : r.line, show(now), show(now + add)]]};
  };
  // One card is always the weapon raised furthest, or the skill it ripens with. The last place of all is kept for that skill.
  // A weapon whose skill was struck out can never ripen, so it stands behind the ones that can and nothing is kept for it.
  const free = !!wears(run, 'seonbi'), ends = a => free || owns(a.mate) || may(a.mate);
  // One that has all it needs and only waits for the first leader leaves its place to the next.
  const main = run.arms.filter(a => !a.big && !complete(run, a) && may(a.id)).sort((a, b) => ends(b) - ends(a) || b.lv - a.lv)[0], lacks = main && ends(main) && !free && !owns(main.mate);
  if (main && !list.some(o => o.id === main.id)) { if (lacks && room && (main.lv >= RIPE || main.lv > 1 && roll() < 0.4)) list.push(skill(main.mate)()); else if (main.lv < RIPE) list.push(armUp(run, main)); }
  for (const a of run.arms) if (!list.some(o => o.id === a.id) && a.lv < RIPE && may(a.id)) open.push({w: a.sig ? 2.2 : 2, make: () => armUp(run, a)});
  const fresh = id => () => ({kind: 'arm', id, name: ARMS[id].name, c: ARMS[id].c, line: ARMS[id].line, tag: '새 무기', mate: SKILLS[ARMS[id].mate].name, rows: []});
  // An empty place is worth filling: one card always offers to, and a weapon you have only just opened comes first.
  if (run.arms.length < armRoom(run)) {
    const ids = Object.keys(ARMS).filter(id => !run.arms.some(a => a.id === id) && may(id) && (!run.open || run.open.arms.includes(id))), one = ids.find(id => run.fresh?.includes(id)) || (ids.length && roll.pick(ids));
    if (one) list.push(fresh(one)());
    for (const id of ids) if (id !== one) open.push({w: 0.9, make: fresh(id)});
  }
  for (const id of Object.keys(SKILLS)) if (!list.some(o => o.id === id) && may(id) && (owns(id) ? run.skills.find(r => r.id === id).lv < RIPE : room > (lacks && id !== main.mate && run.skills.length === SKILL_AT.length - 1 ? 1 : 0))) open.push({w: owns(id) ? 1.1 : 0.7, make: skill(id)});
  while (list.length < 3 && open.length) {
    const pick = roll.weighted(open, o => o.w);
    open.splice(open.indexOf(pick), 1);
    list.push(pick.make());
  }
  for (const id of Object.keys(MORE).sort(() => roll() - 0.5)) if (list.length < 3 && may(id)) list.push({kind: 'more', id, name: VOWS[id].name, c: VOWS[id].colour, grade: GRADES[0], tag: '덤', rows: [[VOWS[id].line, '', MORE[id][1]]]});
  return list;
}
function armUp(run, a) {
  const g = grade(run), keys = Object.keys(a.up), rows = [], add = {};
  while (rows.length < 2 && keys.length) {
    const k = keys.splice(Math.floor(run.roll() * keys.length), 1)[0], by = a.up[k] * g.mul;
    add[k] = by;
    rows.push(k === 'n' ? [broken(a.n, a.n + by) ? '평균 개수' : UP_NAME.n, many(a.n), many(a.n + by)] : k === 'dmg' || k === 'bounce' ? [UP_NAME[k], whole(a[k]), whole(Math.max(a[k] + by, Math.round(a[k]) + 1))] : [UP_NAME[k] || `${HEROES[run.hero.kind].blow} 피해`, `${Math.round(a[k] * 100)}%`, `${Math.round((a[k] + by) * 100)}%`]);
  }
  return {kind: 'up', id: a.id, name: a.name, c: a.c, line: a.line, grade: g, tag: `${a.lv} → ${a.lv + 1}`, add, mate: a.big || run.skills.some(r => r.id === a.mate) ? null : SKILLS[a.mate].name, rows};
}
// The first of them waits for the first leader to fall, or to have been around long enough: until then the night is for running.
const complete = (run, a) => !a.big && a.lv >= RIPE && (wears(run, 'seonbi') || run.skills.some(r => r.id === a.mate));
export const ripe = (run, a) => complete(run, a) && (run.town > 0 || run.tals.length > 0 || run.t > CHIEFS[0] + 50);
// The one that has all it needs and is only waiting for that.
export const waiting = run => run.arms.find(a => complete(run, a) && !ripe(run, a));
// Nothing left that is worth stopping for: every place is filled and everything in it is ripe. From here on a level is a strip of cloth, and it ties itself on.
export function sated(run) {
  const may = id => !run.banned.includes(id);
  return !run.arms.some(a => a.lv < RIPE && may(a.id) || ripe(run, a)) && !run.skills.some(s => s.lv < RIPE && may(s.id))
    && !(run.arms.length < armRoom(run) && Object.keys(ARMS).some(id => may(id) && !run.arms.some(a => a.id === id) && (!run.open || run.open.arms.includes(id))))
    && !(run.skills.length < skillRoom(run) && Object.keys(SKILLS).some(id => may(id) && !run.skills.some(s => s.id === id)));
}
export function tie(run) {
  const id = Object.keys(MORE).filter(k => !run.banned.includes(k)).sort((a, b) => (run.extra[a] || 0) / MORE[a][0] - (run.extra[b] || 0) / MORE[b][0])[0];
  if (!id) return;
  accept(run, {kind: 'more', id});
  run.events.push({t: 'tie', id, show: MORE[id][1]});
}
// What the card says is what happens.
export function accept(run, o) {
  if (o.kind === 'arm') run.arms.push({...ARMS[o.id], id: o.id, lv: 1, cd: 0.2, rate: 1, last: 1, burst: 1, bounce: ARMS[o.id].bounce || 0});
  else if (o.kind === 'grow') grow(run, run.arms.find(v => v.id === o.id));
  else if (o.kind === 'up') { const a = run.arms.find(v => v.id === o.id); a.lv++; for (const k in o.add) a[k] += o.add[k]; }
  else if (o.kind === 'more') run.extra[o.id] = (run.extra[o.id] || 0) + MORE[o.id][0];
  else { const r = run.skills.find(v => v.id === o.id); if (r) { r.add += o.add; r.lv++; } else run.skills.push({id: o.id, add: o.add, lv: 1}); }
}
function grow(run, a) {
  a.big = true;
  a.name = a.grown.name;
  a.line = a.grown.line;
  a.dmg *= 1.35;
  if (a.id === 'jegi') { a.n = a.n * 3; a.bounce += 5; }
  if (a.id === 'brush') { a.n = a.n * 2.4; a.size *= 1.25; }
  if (a.id === 'kite') { a.n = Math.max(8, a.n * 2); a.size *= 1.15; }
  if (a.id === 'ember') { a.n = Math.max(4, a.n * 1.6); a.size *= 1.15; }
  if (a.id === 'drum') { a.size *= 1.2; a.rate *= 1.25; }
  if (a.id === 'syrup') { a.n += 1; a.last *= 1.4; }
  run.tally.grown = run.tally.grown + 1;
  run.tally.grownAt ??= run.t;
  run.events.push({t: 'grow', id: a.id, name: a.name});
}
// Which of these somebody in a hurry would take: what brings the first weapon to its last form, then whatever hits harder.
export function advise(run, options) {
  const main = run.arms.filter(a => !a.big).sort((a, b) => b.lv - a.lv)[0], score = o => {
    const own = run.arms.find(a => a.id === o.id), mate = run.arms.some(a => a.mate === o.id && !a.big), mul = o.grade?.mul || 1;
    return o.kind === 'grow' ? 99 : o.kind === 'arm' ? 3 : o.kind === 'more' ? {dmg: 0.6, rate: 0.62, size: 0.5, hp: 0.3}[o.id] : o.kind === 'up' ? mul * (own === main ? 1.7 : 1.1) : mul * (mate && !run.skills.some(r => r.id === o.id) ? 2 : ['might', 'tempo', 'twin', 'yard', 'tonic'].includes(o.id) ? 1.3 : 0.7);
  };
  return options.reduce((at, o, i) => score(o) > score(options[at]) ? i : at, 0);
}
// Each village gives you one of each: deal again, take nothing, never show me this again.
export function redraw(run) { if (run.menu?.kind !== 'level' || !run.picks.again) return; run.picks.again--; run.menu.options = offers(run); }
export function banish(run, i) { const o = run.menu?.options?.[i]; if (run.menu?.kind !== 'level' || !run.picks.ban || !o || o.kind === 'grow') return; run.picks.ban--; run.banned.push(o.id); run.menu.options = offers(run); }
