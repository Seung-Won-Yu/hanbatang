// The one sheet at the end: what this night is called, how many, what brought you down, what opened, and what is nearest next.
import {brush, icon, number, pct, won} from './bits.js';
import {standing} from '../art.js';
import {credit} from '../rules/goods.js';
import {HEROES} from '../rules/heroes.js';
import {TOWNS} from '../rules/towns.js';
import {called} from '../rules/run.js';
import {done, nearest} from '../rules/ledger.js';
import {NTH, lineOf, nameOf, pictureOf, toLine} from './yard.js';

export function openEnd(sheet, {open}) {
  // `was` is the best before tonight; `opened` what the ledger gave.
  function receipt(run, save, was, opened, on) {
    const {kills} = run.tally, win = !!run.won, {kin} = HEROES[run.hero.kind], name = called(run) || kin, best = was > 0 && kills > was, next = nearest(save.book)[0];
    const did = credit(run), more = [['켠 초롱', `${run.tally.lamps}곳`], ['1초 최고', `${won(run.tally.fastest)}마리`], ['꼬리물기로', `${won(run.tally.linked)}마리`], ['잡은 대장', `${run.tally.chiefs}마리`]];
    open(`bill${win ? ' won' : ''}`, `
      <section class="night"><i class="disc"></i>${win ? '<div class="rain" aria-hidden="true"></div>' : ''}<p>${win && run.pass ? `${NTH[run.pass]} 고개, ` : ''}${TOWNS[run.town].name}<br> ${Math.floor(run.clock / 60)}분 ${Math.floor(run.clock % 60)}초</p>
        <h2 aria-label="${name}">${[name.slice(0, -kin.length).trim(), kin].filter(Boolean).map(w => `<span>${[...w].map(c => c === ' ' ? '<i></i>' : brush(c)).join('')}</span>`).join('')}</h2><img data-who="${run.hero.kind}" src="${standing(run.hero.kind)}" alt="">${win ? `<em class="stamp big">${brush('장 원')}</em>` : ''}</section>
      <section class="torn"><div class="count"><small>잡은 귀신${best ? `<em>${brush('새 기록')}</em>` : ''}</small><strong>${number(won(kills))}</strong><p>${was ? `${best ? '지난 최고' : '최고'} ${won(was)}` : '첫 기록이에요'}</p></div>
        ${did.length ? `<div class="held"><small>가장 많이 때린 것</small><ul>${did.map(d => `<li><img src="${icon(d.id)}" alt=""><span>${d.name}</span><b>${pct(d.part)}</b></li>`).join('')}</ul></div>` : ''}
        <p class="why">${win ? '강철이를 잡고 고을 셋을 모두 지켰어요' : `${run.cause || '귀신'} 때문에 쓰러졌어요`}${win ? '' : `<span>${NTH[run.town + 1]} 고을${run.boss && !run.boss.dead ? ' 두목까지 갔어요' : run.beaten ? ' 두목을 잡고 나서예요' : '에서 멈췄어요'}</span>`}</p></section>
      ${opened.length ? `<section class="gift${opened.length > 1 ? ' many' : ''}"><h3>새로 열렸어요${run.given ? '<small>처음 열 판은 하나씩 그냥 열려요</small>' : ''}</h3><ul>${opened.map(k => { const l = toLine(k); return `<li><img class="${l.kind}" src="${l.kind === 'hero' ? standing(l.id) : pictureOf(l)}" alt=""><p><strong>${brush(nameOf(l))}</strong><span>${lineOf(l)}</span></p></li>`; }).join('')}</ul></section>` : ''}
      <section class="rest"><dl>${more.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></section>
      <section class="onward">${next ? `<p><span>다음은 <b>${nameOf(next)}</b></span><span>${done(save.book, next) < next.need ? `${next.say} ${won(done(save.book, next))}/${won(next.need)}` : '다음 판에 열려요'}</span></p><i class="fillup"><u style="width:${pct(done(save.book, next) / next.need)}"></u></i>` : ''}
        <button class="home" data-i="1">주인공<br>바꾸기</button><button class="go" data-i="0">${brush('한 번 더')}</button></section>`, i => on[i ?? 1]());
    sheet.scrollTop = 0;
  }
  return {receipt};
}
