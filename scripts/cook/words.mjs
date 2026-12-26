// Lists every word the game writes with a brush, one per line, for words.py.
import {ARMS, RELICS, SKILLS} from '../../src/fresh/rules/goods.js';
import {HEROES} from '../../src/fresh/rules/heroes.js';
import {newRun} from '../../src/fresh/rules/run.js';

const own = Object.keys(HEROES).map(hero => newRun({hero, seed: 1}).arms[0]);
const names = [...Object.values(ARMS), ...own].flatMap(a => [a.name, a.grown.name]);
for (const set of [RELICS, SKILLS, HEROES]) names.push(...Object.values(set).map(v => v.name));
// What a night is called: the treasure's word, then the hero's kind.
names.push(...Object.values(RELICS).map(r => r.word), ...Object.values(HEROES).map(h => h.kin));
// Hero names also run downwards on the folding screen, one letter at a time.
names.push(...Object.values(HEROES).flatMap(h => [...h.name]));
names.push('한바탕 놀기 판 벌이기 설정 기록 보물 주막 무덤 솟대 장터 은행나무 고개 대숲 한 판 더 하나 골라요 봇짐장수 서낭나무 돌절구 우물 고인돌 강철이 축시 잠깐 쉬어요 흥 방 장원 낙방 장 원 낙 얼씨구 지화자 얼쑤 좋다 챙기기 뛰기 0 1 2 3 4 5 6 7 8 9');
console.log(names.join('\n'));
