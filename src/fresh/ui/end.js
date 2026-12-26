// The one sheet at the end: what this night is called, how many, what brought you down, what opened, and what is nearest next.
import {brush, icon, number, pct, won} from './bits.js';
import {standing} from '../art.js';
import {RELICS} from '../rules/goods.js';
import {HEROES} from '../rules/heroes.js';
import {TOWNS} from '../rules/towns.js';
import {called} from '../rules/run.js';
import {done, nearest} from '../rules/ledger.js';
import {NTH, lineOf, nameOf, pictureOf, toLine} from './yard.js';

export function openEnd(sheet, {open}) {
  // `was` is the best before tonight; `opened` what the ledger gave.
  function receipt(run, save, was, opened, on) {
    const {kills} = run.tally, win = !!run.won, name = called(run) || HEROES[run.hero.kind].kin, best = kills > was, next = nearest(save.book)[0];
    const held = Object.entries(run.relics).filter(([, n]) => n).sort((a, b) => b[1] - a[1] || RELICS[b[0]].grade - RELICS[a[0]].grade).slice(0, 3);
    const more = [['켠 초롱', `${run.tally.lamps}곳`], ['1초 최고', `${won(run.tally.fastest)}마리`], ['꼬리물기로', `${won(run.tally.linked)}마리`], ['잡은 대장', `${run.tally.chiefs}마리`]];
    open(`bill${win ? ' won' : ''}`, `
      <section class="night"><i class="disc"></i>${win ? '<div class="rain" aria-hidden="true"></div>' : ''}<p>${win && run.pass ? `${NTH[run.pass]} 고개, ` : ''}${TOWNS[run.town].name}<br>${Math.floor(run.clock / 60)}분 ${Math.floor(run.clock % 60)}초</p>
        <h2 aria-label="${name}">${name.split(' ').map(w => `<span>${[...w].map(c => brush(c)).join('')}</span>`).join('')}</h2><img src="${standing(run.hero.kind)}" alt="">${win ? `<em class="stamp big">${brush('장 원')}</em>` : ''}</section>
      <section class="torn"><div class="count"><small>잡은 귀신${best ? `<em>${brush('새 기록')}</em>` : ''}</small><strong>${number(won(kills))}</strong><p>${was ? `${best ? '지난 최고' : '최고'} ${won(was)}` : '첫 기록이에요'}</p></div>
        ${held.length ? `<div class="held"><small>많이 겹친 보물</small><ul>${held.map(([id, n]) => `<li><img src="${icon(id)}" alt="${RELICS[id].name}">${n > 1 ? `<b>×${n}</b>` : ''}</li>`).join('')}</ul></div>` : ''}
        <p class="why">${win ? '강철이를 잡고 고을 셋을 모두 지켰어요' : `${run.cause || '귀신'} 때문에 쓰러졌어요`}</p>
        <dl>${more.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></section>
      ${opened.length ? `<section class="gift">${opened.map(k => { const l = toLine(k); return `<div><p><small>새로 열렸어요</small><strong>${brush(nameOf(l))}</strong>${lineOf(l)}</p><img class="${l.kind}" src="${l.kind === 'hero' ? standing(l.id) : pictureOf(l)}" alt=""></div>`; }).join('')}</section>` : ''}
      <section class="onward">${next ? `<p><span>다음은 <b>${nameOf(next)}</b></span><span>${done(save.book, next) < next.need ? `${next.say} ${won(done(save.book, next))}/${won(next.need)}` : '다음 판에 열려요'}</span></p><i class="fillup"><u style="width:${pct(done(save.book, next) / next.need)}"></u></i>` : ''}
        <button class="home" data-i="1">주인공<br>바꾸기</button><button class="go" data-i="0">${brush('한 번 더')}</button></section>`, i => on[i ?? 1]());
    sheet.scrollTop = 0;
  }
  return {receipt};
}
