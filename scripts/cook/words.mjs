// Lists every word the game writes with a brush, one per line, for words.py.
import {readFileSync, readdirSync} from 'node:fs';
import {ARMS, RELICS, SKILLS, VOWS} from '../../src/fresh/rules/goods.js';
import {SIGNATURE} from '../../src/fresh/rules/arms.js';
import {HEROES} from '../../src/fresh/rules/heroes.js';
import {TALS} from '../../src/fresh/rules/masks.js';
import {NAMED} from '../../src/fresh/rules/foes.js';
import {TOWNS, ZONES} from '../../src/fresh/rules/towns.js';

const root = new URL('../../src/fresh/', import.meta.url), names = [];
for (const a of [...Object.values(ARMS), ...Object.values(SIGNATURE)]) names.push(a.name, a.grown.name);
for (const set of [RELICS, SKILLS, VOWS, HEROES, TALS, ZONES, TOWNS]) names.push(...Object.values(set).map(v => v.name));
names.push(...Object.values(NAMED), ...Object.values(HEROES).map(h => h.kin));
// What a night is called runs downwards, one letter at a time: the treasure's word, then the hero's kind.
const titles = [...Object.values(RELICS).map(r => r.word), ...Object.values(HEROES).map(h => h.kin)];
names.push(...titles, ...titles.flatMap(w => [...w]));
// Whatever the screens write themselves.
for (const file of ['main.js', 'ui.js', ...readdirSync(new URL('ui/', root)).map(f => 'ui/' + f)]) {
  const text = readFileSync(new URL(file, root), 'utf8');
  for (const [, word] of text.matchAll(/(?:ui\.call|ui\.chant)\('([^']+)'/g)) names.push(word);
  // Every word in the brackets, for some are only written when something is so.
  for (const [, inside] of text.matchAll(/brush\(([^()]*)\)/g)) for (const [, word] of inside.matchAll(/'([^']+)'/g)) if (/[가-힣]/.test(word)) names.push(word);
}
names.push('먹고 가기 싸 가기 빼기 뺄 것을 골라요 하나 얼씨구 지화자 좋다 얼쑤 어디쯤 ×', ...'0123456789,:'.split(''));
console.log(names.join('\n'));
