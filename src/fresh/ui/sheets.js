// Papers that stop the game: they come up from below, three to a sheet, and what you did not take falls away.
import {$, brush, does, facts, icon, linked, mark, number, pct, relicRow, them, time, won} from './bits.js';
import {FOLDS, GRADES, MOST, RELICS, SKILLS, VOWS, WAYS, links, onward} from '../rules/goods.js';
import {outlook, standing} from '../art.js';
import {TALS} from '../rules/masks.js';
import {LAST, NIGHT, TOWNS} from '../rules/towns.js';
import {HEROES} from '../rules/heroes.js';
import {called} from '../rules/run.js';
import {BOUGHT} from '../rules/foes.js';
import {waiting} from '../rules/cards.js';
import {chart} from '../view/map.js';

const FROM = {mortar: '돌절구에서', sotdae: '솟대에서', grave: '무덤 임자에게서', big: '대장에게서', jar: '보물 항아리에서'};

export function openSheets(art, sheet, cut, cover) {
  let choices = [], onPick = null, picked = -1, going = false, opened = 0;
  sheet.tabIndex = -1; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true');
  // While a paper lies on top, nothing under it can be reached with the tab key or read out.
  const under = v => { for (const el of document.querySelectorAll('#hud, #menu')) el.inert = v; cover(v); };
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const size = () => sheet.classList.toggle('long', sheet.scrollHeight > sheet.clientHeight + 4);
  addEventListener('resize', size);
  function open(kind, html, pick) {
    sheet.className = kind;
    sheet.innerHTML = html;
    sheet.hidden = false; under(true);
    const head = $('h2, strong', sheet), named = head?.matches('[aria-label]') ? head : head?.querySelector('[aria-label]'); // brush lettering has no text of its own
    sheet.setAttribute('aria-label', named?.getAttribute('aria-label') || head?.textContent.trim() || '');
    sheet.scrollTop = 0; size();
    onPick = pick; going = false;
    choices = [...sheet.querySelectorAll('[data-i]')];
    // One plain way on is taken by the space bar. Between several, at the well, or when it is won, nothing is until you have pointed at it.
    const on = [...sheet.querySelectorAll('.go:not(.plain)')];
    picked = kind === 'won' || kind.includes('well') || sheet.querySelector('.falls') || on.length !== 1 ? -1 : choices.indexOf(on[0]);
    opened = performance.now();
    sheet.focus({preventScroll: true});
    // A thumb still on the button must not choose the card that slid under it.
    sheet.onclick = e => {
      const b = e.target.closest('[data-i]');
      if (!b || b.disabled || going || performance.now() - opened < 260) return;
      const i = b.dataset.i === 'x' ? null : +b.dataset.i, all = [...sheet.querySelectorAll('.falls [data-i]')];
      if (i === null || !all.includes(b) || still.matches) return onPick(i, b);
      // The two you leave drop first, then yours goes to you.
      going = true;
      for (const c of all) c.classList.add(c === b ? 'mine' : 'left');
      setTimeout(() => { going = false; onPick(i, b); }, 270);
    };
  }
  const close = () => { sheet.hidden = true; under(false); sheet.innerHTML = ''; choices = []; going = false; };
  // What is answered here goes no further, or the yard behind would hear the same key.
  addEventListener('keydown', e => {
    if (sheet.hidden || !choices.length || e.metaKey || e.ctrlKey || e.altKey) return;
    const n = +e.key, mine = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (n >= 1 && choices[n - 1] && !choices[n - 1].disabled) { mine(); if (!e.repeat) choices[n - 1].click(); return; }
    if (e.code === 'Escape') { const out = choices.find(c => c.dataset.i === '-1') || choices.find(c => c.dataset.i === 'x'); if (out && !e.repeat) { mine(); out.click(); } return; }
    if (e.code === 'Space' || e.code === 'Enter') {
      if (document.activeElement?.closest('button')) { if (e.repeat || performance.now() - opened < 260) mine(); else e.stopImmediatePropagation(); return; }
      mine();
      // The same key makes you jump, so it has to be a new press, and one made after there was something to read.
      if (!e.repeat && performance.now() - opened > (sheet.classList.contains('bill') ? 1200 : 600)) choices[picked]?.click();
      return;
    }
    if (choices.length < 2) return; // nothing to go between: the arrows roll the paper
    const d = {ArrowRight: 1, ArrowDown: 1, KeyD: 1, KeyS: 1, ArrowLeft: -1, ArrowUp: -1, KeyA: -1, KeyW: -1}[e.code];
    if (d) { e.preventDefault(); if (!sheet.contains(document.activeElement?.closest('[data-i]'))) picked = d > 0 ? -1 : choices.length; for (let i = 0; i < choices.length; i++) { picked = (picked + d + choices.length) % choices.length; if (!choices[picked].disabled) break; } choices[picked].focus(); }
  });

  // `on` is what the three small words under the cards do.
  const SHOW = {
    level(run, m, pick, on) {
      if (m.options[0].kind === 'grow') return evolve(run, m.options[0], pick);
      const {again, pass, ban} = run.picks, more = run.queue.filter(q => q.kind === 'level').length, set = waiting(run);
      open('deal', `<h2>${brush('하나 골라요')}<span${set ? ' class="set-by"' : ''}>${set ? `${set.name}: 첫 대장을 잡으면 진화해요` : more ? `${more}장 더 남았어요` : `${run.level}단계`}</span></h2><div class="cards falls">${m.options.map((o, i) => `
        <button class="card g${o.grade ? GRADES.indexOf(o.grade) : 0}" data-i="${i}" style="--c:${o.c || '#b9ab8c'};--d:${i * 55}ms">
          <span class="pic"><img src="${icon(o.kind === 'more' ? 'vow-' + o.id : o.id)}" alt=""></span>
          <span class="txt"><small>${o.tag}${o.mate ? `<i class="mate">${o.kind === 'skill' ? `${o.mate} 진화 짝` : `진화 짝은 ${o.mate}`}</i>` : ''}</small><strong>${brush(o.name)}</strong>${o.rows.length ? facts(o.rows) : `<p>${o.line}</p>`}</span>
          ${o.grade && o.grade.mul > 1 ? `<em class="stamp">${o.grade.name}</em>` : ''}<kbd>${i + 1}</kbd></button>`).join('')}</div>
        <div class="trio"><button data-do="again" ${again ? '' : 'disabled'}>다시 뽑기 <b>${again}</b></button><button data-do="pass" ${pass ? '' : 'disabled'}>건너뛰기 <b>${pass}</b></button><button data-do="ban" ${ban ? '' : 'disabled'} aria-pressed="false">빼기 <b>${ban}</b></button>${more > 1 ? `<button class="rest" data-do="rest">${more + 1}장 알아서 고르기</button>` : ''}</div>`,
      i => sheet.classList.contains('ban') ? on.ban(i) : pick(i));
      $('.trio', sheet).onclick = e => {
        if (going) return;
        const what = e.target.closest('button:not(:disabled)')?.dataset.do;
        if (what === 'ban') { const v = sheet.classList.toggle('ban'); e.target.closest('button').setAttribute('aria-pressed', v); $('h2', sheet).innerHTML = v ? `${brush('뺄 것을 골라요')}<span>이 판에서 다시 안 나와요</span>` : `${brush('하나 골라요')}<span>${run.level}단계</span>`; }
        else if (what) on[what]();
      };
    },
    mask(run, m, pick) {
      const first = !run.tals.length;
      open('list masks', `<h2>${brush('탈을 골라요')}<span>${first ? '고른 갈래가 이 판을 이끌어요' : '앞의 탈도 그대로 남아요'}</span></h2><div class="rows falls">${m.options.map((o, i) => { const t = TALS[o.id], w = WAYS[t.way]; return `
        <button class="row tal" data-i="${i}" style="--c:${w.colour};--d:${i * 70}ms"><span class="pic"><img src="${icon('tal-' + o.id)}" alt=""></span>
          <span class="txt"><small>${mark(t.way)}</small><strong>${brush(t.name)}</strong><p>${t.good}</p>${t.bad ? `<p class="bad">${t.bad}</p>` : ''}</span></button>`; }).join('')}</div>
        <p class="foot">${first ? '쓰는 순간 10초 동안 세 배로 세지고, 그 갈래의 보물이 다섯 배 잘 나와요' : '쓰는 순간 10초 동안 세 배로 세져요. 좋은 점과 나쁜 점은 모두 겹쳐요'}</p>`, pick);
    },
    box(run, m, pick) {
      const f = RELICS[m.id], n = run.relics[m.id], w = WAYS[f.way], all = run.chain.all, {sum: had, all: was, fold: before} = m.was || links({...run.relics, [m.id]: n - (m.twin ? 2 : 1)}), {sum, fold} = run.chain, grew = fold > 1 && fold > before;
      open('box', `<span class="lotus" style="--c:${w.colour}"><img src="${icon(m.id)}" alt=""></span><article><small>${FROM[m.from] || FROM.jar}${mark(f.way)}</small><strong>${brush(f.name)}${n > 1 ? `<i>×${n}</i>` : ''}</strong><p>${does(m.id)}</p><p class="now">${f.now(n)}</p>${m.twin ? '<p class="twin">덤으로 하나 더 나왔어요</p>' : ''}${all > was + 0.004 ? `<div class="odds" style="--c:${w.colour}"><span><i style="width:${pct(all / MOST)}"></i><u style="width:${pct(was / MOST)}"></u></span><b>꼬리물기 <s>${pct(was)}</s>${pct(all)}</b></div>` : sum > had + 0.004 && had < FOLDS[1] ? `<div class="odds" style="--c:#c8871c"><span><i style="width:${pct(grew ? 1 : onward(sum))}"></i><u style="width:${pct(onward(had))}"></u></span><b>${grew ? `꼬리물기 ×${fold}` : `꼬리물기 ×${Math.max(2, fold + 1)}까지 <s>${pct(onward(had))}</s>${pct(onward(sum))}`}</b></div>` : ''}${f.grade ? `<em class="stamp">${GRADES[f.grade].name}</em>` : ''}</article><button class="go" data-i="x">${brush('챙기기')}</button>`, pick);
    },
    peddler(run, m, pick) { open('list', `<h2>${brush('봇짐장수')}<span>엽전 ${won(run.coin)}닢</span></h2><div class="rows">${m.options.map((o, i) => relicRow(run, o.id, i, `${won(o.price)}닢`, run.coin < o.price, m.veiled)).join('')}</div><button class="go" data-i="x">그냥 갈래요</button>`, pick); },
    tavern(run, m, pick) { open('list', `<h2>${brush('주막')}<span>엽전 ${won(run.coin)}닢</span></h2><div class="rows">${[['먹고 가기', '기운이 가득 차고, 1분 동안 피해가 30% 늘어요'], ['싸 가기', '기운이 30% 아래로 떨어지면 저절로 먹고 가득 차요']].map(([a, b], i) => { const o = m.options[i], off = o.off || run.coin < o.price; return `<button class="row" data-i="${i}" ${off ? 'disabled' : ''} style="--c:#d9a03a"><span class="pic"><img src="${icon('soup')}" alt=""></span><span class="txt"><strong>${brush(a)}</strong><p>${b}</p></span><b class="price">${o.off ? '이미 있음' : `${won(o.price)}닢`}</b></button>`; }).join('')}</div><button class="go" data-i="x">그냥 갈래요</button>`, pick); },
    shrine(run, m, pick) { open('list', `<h2>${brush('서낭나무')}<span>천 하나를 걸어요</span></h2><div class="rows four falls">${m.options.map((o, i) => { const v = VOWS[o.id], n = run.vows[o.id] || 0; return `<button class="row" data-i="${i}" style="--c:${v.colour}"><span class="pic"><img src="${icon('vow-' + o.id)}" alt=""></span><span class="txt"><strong>${brush(v.name)}</strong><p>${v.line} ${v.show}${n ? `, 지금까지 ${n}번 걸었어요` : ''}</p></span></button>`; }).join('')}</div>`, pick); },
    mortar(run, m, pick) { open('list', `<h2>${brush('돌절구')}<span>하나를 찧어 같은 등급으로 바꿔요</span></h2><div class="rows">${m.options.map((o, i) => { const a = RELICS[o.id], b = RELICS[o.to], less = links({...run.relics, [o.id]: run.relics[o.id] - 1, [o.to]: (run.relics[o.to] || 0) + 1}).sum < run.chain.sum - 0.004; return `<button class="row swap" data-i="${i}" style="--c:${WAYS[b.way].colour}"><span class="pic" style="--c:${WAYS[a.way].colour}"><img src="${icon(o.id)}" alt=""></span><b class="to" aria-hidden="true"></b><span class="pic"><img src="${icon(o.to)}" alt=""></span><span class="txt"><small>${mark(b.way)}</small><strong>${brush(b.name)}</strong><p>${a.name} ${run.relics[o.id]}개 중 하나로${less ? '. 꼬리물기는 줄어요' : ''}</p></span></button>`; }).join('')}</div><button class="go" data-i="x">그만둘래요</button>`, pick); },
    well(run, m, pick) { open('list well', `<h2>${brush('우물')}<span>들여다볼까요?</span></h2>${cut('well', 170)}${facts([['귀신', '', '25%씩 많고 단단해져요'], ['맞으면', '', '50% 더 아파요'], ['엽전', '', '+40%'], ['구슬 경험치', '', '+25%']])}<p class="foot">이 판이 끝날 때까지 이어져요</p><div class="two"><button class="go" data-i="0">들여다보기</button><button class="go plain" data-i="x">그냥 갈래요</button></div>`, pick); },
    road(run, m, pick) {
      const to = TOWNS[m.to], from = TOWNS[run.town], [land, back] = outlook(m.to, run.hero.kind), linger = '<button class="go plain" data-i="-1">조금 더 있을래요</button>', row = (pic, name, line) => `<li><span>${pic}</span><p><b>${name}</b>${line}</p></li>`;
      open(`road ${['', 'ford', 'fort'][m.to]}${m.options ? ' prize' : ''}`, `<div class="vista" aria-hidden="true"><i></i><div><img src="${land}" alt=""></div><div><img class="me" src="${back}" alt=""></div></div>${m.options ? `
        <h2>${brush('고갯길')}<span>별마다 보물 하나${m.stars > 1 ? `, ${m.stars - m.left + 1}/${m.stars}` : ''}</span></h2><div class="rows falls">${m.options.map((o, i) => relicRow(run, o.id, i)).join('')}</div>${m.back ? linger : ''}` : `
        <header><small>${m.to === LAST ? '마지막 고을' : '다음 고을'}</small><h2>${brush(to.name)}</h2><p>${['', '물이 많아 발이 느려지고, 돌탑이 떼를 갈라 줘요', '문루 너머에서 강철이가 기다려요'][m.to]}</p></header>
        <p class="behind">${from.name}에서 ${time(m.t)} 동안 귀신 <b>${won(m.kills)}</b>마리를 잡았어요</p>
        <ul class="haul">${row(`<img src="${icon(run.arms[0].id)}" alt="">`, run.arms[0].name, '피해가 35% 늘어요')}${m.gold ? row(`<img src="${icon('tal-' + m.gold)}" alt="">`, `${TALS[m.gold].name}이 금탈이 됐어요`, TALS[m.gold].gold) : ''}${run.stars ? row('<i class="earned">★</i>', `별 ${run.stars}개`, `마지막 고을 귀신이 ${Math.floor(run.stars * BOUGHT / 60)}분${run.stars % 2 ? ' 30초' : ''} 늦게 세져요`) : ''}</ul>
        <button class="go on" data-i="x">${brush('다음 고을로')}</button>${m.back ? linger : ''}`}`, pick);
      sheet.scrollTop = 0;
    },
    win(run, m, pick) {
      open('won', `<div class="rain" aria-hidden="true"></div><div class="scene" aria-hidden="true"><i class="disc"></i>${cut('drake/4-0', 300)}<img src="${standing(run.hero.kind)}" alt=""></div>
        <header><small>강철이가 쓰러지고, 온 마을에 비가 내려요</small><h2>${brush('한바탕')}</h2><p class="named">${brush(called(run) || HEROES[run.hero.kind].kin)}</p></header>
        <ul class="kept">${[...run.tals.map(t => ['tal-' + t.id, `${t.gold ? '금 ' : ''}${TALS[t.id].name}`, t.gold ? 'gold' : '']), ...run.arms.filter(a => a.big).map(a => [a.id, a.name, ''])].map(([pic, name, how]) => `<li class="${how}"><img src="${icon(pic)}" alt=""><span>${name}</span></li>`).join('')}</ul>
        <dl class="passed"><div><dt>이긴 시간</dt><dd>${number(time(run.won.t))}</dd></div><div><dt>잡은 귀신</dt><dd>${number(won(run.tally.kills))}</dd></div></dl>
        <div class="stay"><p>이긴 판은 적어 두었어요. 더 남으면 귀신이 점점 단단하고 빨라지고, 맞으면 더 아파요</p><button class="go" data-i="1">${brush('더 남기')}</button><button class="go plain" data-i="0">돌아가기</button></div>`, pick);
    },
  };
  function evolve(run, o, pick) {
    open('evolve', `<span class="lotus" style="--c:${o.c}"><img src="${icon(o.id)}" alt=""></span><article><small>${o.tag}</small><strong>${brush(o.name)}</strong><p>${o.line}</p></article><button class="go" data-i="0">${brush('진화하기')}</button>`, pick);
  }
  const show = (run, pick, on) => SHOW[run.menu.kind](run, run.menu, pick, on);

  function pause(run, save, on, why) {
    const own = Object.keys(run.relics).filter(k => run.relics[k]), places = run.land.places;
    open('list hold', `<h2>${brush('잠깐 쉬어요')}<span>${why || `${TOWNS[run.town].name}\u00a0${time(run.t)}${run.beaten || run.boss || run.t > NIGHT ? '' : `, ${time(NIGHT)}에\u00a0두목`}`}</span></h2>
      <div class="half"><canvas class="chart" role="img" aria-label="고을 지도. 켠 초롱 ${places.filter(p => p.lit).length}개, 남은 곳 ${places.filter(p => !p.used && !p.gone).length}곳"></canvas>
      <p class="legend"><span>켠 초롱 <b>${places.filter(p => p.lit).length}</b>/${places.length}</span><span><i></i>지금 들를 만한 곳</span></p>
      <p class="brief" aria-hidden="true">${[...run.tals.map(t => 'tal-' + t.id), ...run.arms.map(a => a.id), ...run.skills.map(r => r.id)].map(id => `<img src="${icon(id)}" alt="">`).join('')}</p>
      <div class="two small"><button class="go plain" data-i="2">소리 ${save.mute ? '켜기' : '끄기'}</button><button class="go plain" data-i="3">흔들림 ${save.still ? '켜기' : '줄이기'}</button></div>
      <div class="two last"><button class="go" data-i="0">이어 하기</button><button class="go plain" data-i="1">${run.won && run.stay ? '그만 돌아가기' : '나가기'}</button></div></div><div class="half">
      ${run.tals.length ? `<h3>탈</h3><ul class="worn">${run.tals.map(t => { const f = TALS[t.id]; return `<li class="${t.gold ? 'gold' : ''}"><img src="${icon('tal-' + t.id)}" alt=""><div><b>${t.gold ? '금 ' : ''}${f.name}</b><p>${t.gold ? f.whole : `${f.good}${f.bad ? `. ${f.bad}` : ''}`}</p></div></li>`; }).join('')}</ul>` : ''}
      <h3>무기</h3><ul class="kit">${run.arms.map(a => `<li><img src="${icon(a.id)}" alt=""><b>${a.name}</b><span>${a.big ? '다 컸어요' : `${a.lv}단계`}</span></li>`).join('')}</ul>
      ${run.skills.length ? `<h3>재주</h3><ul class="kit">${run.skills.map(r => `<li><img src="${icon(r.id)}" alt=""><b>${SKILLS[r.id].name}</b><span>+${SKILLS[r.id].unit === '%' ? Math.round(r.add * 100) + '%' : Math.round(r.add * 10) / 10}</span></li>`).join('')}</ul>` : ''}
      <h3>보물${run.chain.all ? `<b>꼬리물기 ${linked(run.chain)}</b>` : ''}</h3>${own.length ? `<ul class="ways">${Object.entries(WAYS).filter(([way]) => own.some(k => RELICS[k].way === way)).map(([way, w]) => `<li style="--c:${w.colour}"><b>${w.name}</b><span>${run.chain.by[way] ? pct(Math.min(MOST, run.chain.by[way])) : ''}</span><div>${own.filter(k => RELICS[k].way === way).map(k => `<i class="g${RELICS[k].grade}"><img src="${icon(k)}" alt="${RELICS[k].name}">${run.relics[k] > 1 ? `<u>${run.relics[k]}</u>` : ''}</i>`).join('')}</div><p>${run.chain.by[way] ? w.line : `${them(RELICS[w.chain].name)} 얻으면 이어져요`}</p></li>`).join('')}</ul>` : '<p class="none">보물 항아리를 열면 여기에 담겨요</p>'}</div>`, i => on[i ?? 0]());
    sheet.scrollTop = 0;
    chart($('.chart', sheet), run, art);
  }
  return {open, close, show, pause};
}
