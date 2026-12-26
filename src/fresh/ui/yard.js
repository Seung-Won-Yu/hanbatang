// The yard where the troupe waits, and the papers that can be pulled out there.
import {$, brush, does, icon, mark, pct, time, won} from './bits.js';
import {face, standing} from '../art.js';
import {ARMS, GRADES, RELICS, WAYS} from '../rules/goods.js';
import {HEROES} from '../rules/heroes.js';
import {TALS} from '../rules/masks.js';
import {TOWNS} from '../rules/towns.js';
import {LEDGER, MET, done, isOpen, keyOf, nearest} from '../rules/ledger.js';

const FIRST = {dokkaebi: ['club', '방망이'], haetae: ['scale', '돌비늘'], rabbit: ['ricecake', '찹쌀떡'], sangmo: ['streamer', '상모 띠'], fox: ['bead', '여우 구슬'], reaper: ['roll', '이름표']};
const TROUPE = Object.keys(HEROES), KIND = {hero: '주인공', arm: '무기', tal: '탈', relic: '보물'};
// What each further crossing adds to the leaders' habits.
export const PASSES = ['', '두억시니가 돌진을 두 번 이어서 해요', '어둑시니가 두 배 빨리 커져요', '불가사리가 쇳가루를 더 넓게 뿜어요', '야광귀가 엽전을 절반이나 훔쳐요', '4분의 대장이 둘이 돼요'];
export const NTH = ['', '첫째', '둘째', '셋째', '넷째', '다섯째'];
export const nameOf = l => l.kind === 'hero' ? HEROES[l.id].kin : l.kind === 'arm' ? ARMS[l.id].name : l.kind === 'tal' ? TALS[l.id].name : RELICS[l.id].name;
export const pictureOf = l => l.kind === 'hero' ? face(l.id) : l.kind === 'tal' ? icon('tal-' + l.id) : icon(l.id);
export const lineOf = l => l.kind === 'hero' ? HEROES[l.id].short : l.kind === 'arm' ? ARMS[l.id].line : l.kind === 'tal' ? TALS[l.id].good : does(l.id);
export const toLine = key => { const [kind, id] = key.split(':'); return {kind, id}; };

export function openYard(art, menu, sheet, cut, {open}) {
  menu.innerHTML = `
    <i class="moon"></i>
    <div class="set"><i class="hills"></i><i class="ground"></i><div class="rope"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 0Q50 100 100 0"/></svg>${[0.1, 0.3, 0.5, 0.7, 0.9].map((t, i) => `<i class="lamp" style="left:${t * 100}%;top:${200 * t * (1 - t)}%;--w:${-i * 1.3}s"><b></b></i>`).join('')}</div>${TROUPE.map(k => `<div class="star ${k}" data-star="${k}" hidden><img alt=""><i></i></div>`).join('')}</div>
    <div class="fall">${[8, 27, 44, 63, 82, 94].map((x, i) => `<i style="left:${x}%;--w:${(-i * 2.9).toFixed(1)}s;--s:${10 + i % 3 * 2.5}s"></i>`).join('')}</div>
    <h1 class="title">${brush('한바탕')}</h1>
    <button class="knobs" data-do="knobs" aria-label="설정"><svg viewBox="0 0 24 24"><path d="M3 8h9m6 0h3M3 16h3m6 0h9"/><circle cx="15" cy="8" r="2.6"/><circle cx="9" cy="16" r="2.6"/></svg></button>
    <section class="desk">
      <div class="label" aria-live="polite"></div>
      <div class="faces" role="radiogroup" aria-label="주인공 고르기">${TROUPE.map(k => `<button role="radio" data-hero="${k}"><i><img src="${face(k)}" alt=""></i><span></span></button>`).join('')}</div>
      <div class="passes" hidden><button data-do="easier" aria-label="더 쉬운 고개로"></button><p><b></b><span></span></p><button data-do="harder" aria-label="더 사나운 고개로"></button></div>
      <button class="again" data-do="other" hidden></button>
      <div class="row3"><button class="tile" data-do="ledger"><img src="${icon('book')}" alt="">장부<em hidden></em></button><button class="go" data-do="go"></button><button class="tile" data-do="hoard">${cut('jar', 40)}보물<em hidden></em></button></div>
    </section>`;
  let asked = {}, chosen = null, saved = null;
  menu.onclick = e => {
    const lamp = e.target.closest('.lamp'), star = e.target.closest('.star'), b = e.target.closest('button');
    if (lamp) { lamp.classList.remove('hit'); void lamp.offsetWidth; lamp.classList.add('hit'); asked.ring?.(); }
    else if (star) star.dataset.star === chosen ? hop(chosen) : asked.hero(star.dataset.star);
    else if (b?.dataset.hero) { const id = b.dataset.hero; if (!isOpen(saved.book, 'hero', id)) { locked(id); asked.no?.(); } else if (id !== chosen) asked.hero(id); else if (e.detail) asked.about(); else asked.go(); }
    else if (b) asked[b.dataset.do]?.();
  };
  const hop = id => { const el = $(`[data-star=${id}] img`, menu); el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop'); asked.poke?.(); };
  // Now and then somebody at the back does something of their own.
  setInterval(() => { if (menu.hidden || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return; const idle = [...menu.querySelectorAll('.star:not([hidden]):not([data-spot=lead]) img')], el = idle[Math.random() * idle.length | 0]; if (el) { el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop'); } }, 7300);
  // Someone still in the dark: who it might be is not told, only what brings them out.
  function locked(id) {
    const l = LEDGER.find(l => l.kind === 'hero' && l.id === id), box = $('.label', menu);
    box.innerHTML = `<h2>${brush(l ? HEROES[id].kin : '누구일까요')}</h2><p class="hush">${l ? `${l.say} <b>${done(saved.book, l)}/${l.need}</b>` : `${MET[id]}에 다가가 보세요`}</p>`;
    clearTimeout(locked.t); locked.t = setTimeout(() => { if (!menu.hidden && saved.hero === chosen) tell(); }, 3200);
  }
  const tell = () => { const h = HEROES[chosen]; $('.label', menu).innerHTML = `<h2>${brush(h.name)}<small>${h.kin}</small></h2><p class="short">${h.short}</p><p class="long">${h.line}</p>${stats(chosen, saved.most[chosen])}`; };
  // `kept` is a night put away half way: whose, where, how far in. save.pass is how many times the mountains have been crossed, each time by a harder way.
  function front(save, on, kept) {
    const id = save.hero, here = TROUPE.filter(k => isOpen(save.book, 'hero', k)), at = here.indexOf(id), fresh = chosen !== id || saved !== save;
    asked = on; chosen = id; saved = save;
    clearTimeout(locked.t);
    menu.hidden = false;
    menu.classList.remove('leave');
    $('meta[name=theme-color]').content = '#1b4552';
    $('.moon', menu).style.setProperty('--halo', save.pass);
    for (const k of TROUPE) { const el = $(`[data-star=${k}]`, menu), i = here.indexOf(k), n = (i - at + here.length) % here.length; el.hidden = i < 0; if (i < 0) continue; el.dataset.spot = n === 0 ? 'lead' : n === 1 ? 'right' : n === here.length - 1 ? 'left' : ['far', 'far2', 'far3'][n - 2]; const img = $('img', el); if (!img.src) img.src = standing(k); }
    for (const b of menu.querySelectorAll('[data-hero]')) { const k = b.dataset.hero, on = here.includes(k), h = HEROES[k], hid = !!MET[k] && !on; b.classList.toggle('dark', !on); b.setAttribute('aria-checked', k === id); b.tabIndex = k === id ? 0 : -1; b.setAttribute('aria-label', on ? `${h.kin} ${h.name}` : hid ? '아직 만나지 못한 주인공' : `${h.kin}, 아직 안 열렸어요`); $('span', b).textContent = on ? h.name : hid ? '?' : h.kin; }
    if (fresh || $('.label .hush', menu) || !$('.label', menu).innerHTML) tell();
    const mine = kept?.hero === id, where = kept && `${TOWNS[kept.town].name} ${time(kept.t)}`;
    $('.row3 .go', menu).innerHTML = mine ? `${brush('이어 하기')}<small>${where}</small>` : brush('판 벌이기');
    const other = $('.again', menu);
    other.hidden = !kept; other.textContent = mine ? '새로 벌이기' : kept ? `${HEROES[kept.hero].name} 이어 하기 · ${where}` : '';
    const row = $('.passes', menu);
    row.hidden = !save.pass || mine;
    if (!row.hidden) { const most = Math.min(PASSES.length - 1, save.pass), n = Math.min(save.climb, most); $('b', row).textContent = n ? `${NTH[n]} 고개` : '처음 고개'; $('span', row).textContent = n ? PASSES[n] : '처음 넘었던 그대로예요'; row.children[0].disabled = !n; row.children[2].disabled = n >= most; }
    for (const [what, n] of [['ledger', save.news.ledger], ['hoard', save.news.hoard]]) { const el = $(`[data-do=${what}] em`, menu); el.hidden = !n; el.textContent = n; }
  }
  const stats = (id, most) => `<dl class="facts"><div><dt>기운</dt><dd><b>${HEROES[id].hp}</b></dd></div><div><dt>빠르기</dt><dd><b>${Math.round(HEROES[id].speed * 100)}%</b></dd></div><div><dt>첫 무기</dt><dd><img src="${icon(FIRST[id][0])}" alt=""><b>${FIRST[id][1]}</b></dd></div><div><dt>잘 맞는 갈래</dt><dd>${mark(HEROES[id].way)}</dd></div><div><dt>가장 많이 잡은 판</dt><dd><b>${most ? won(most) + '마리' : '아직'}</b></dd></div></dl>`;
  const leave = () => menu.classList.add('leave');

  const shut = '<button class="go" data-i="x">닫기</button>';
  function about(save, close) { const id = save.hero, h = HEROES[id]; open('list about', `<h2>${brush(h.name)}<span>${h.kin}</span></h2><article><strong>${h.habit}</strong><p>${h.line}</p>${stats(id, save.most[id])}</article>${shut}`, close); }
  function knobs(save, pick) {
    const line = (i, name, on, say) => `<button class="row knob" data-i="${i}" role="switch" aria-checked="${on}"><span class="txt"><strong>${name}</strong><p>${say}</p></span><i></i></button>`;
    open('list', `<h2>${brush('설정')}</h2><div class="rows">${line(0, '소리', !save.mute, '장단과 효과음')}${line(1, '흔들림', !save.still, '화면 흔들림과 진동')}${line(2, '번쩍임', !save.dim, '벼락과 폭발의 밝은 빛')}${line(3, '큰 글자', !!save.big, '읽는 글자를 조금 키워요')}</div>${shut}`, pick);
  }
  // The three nearest are drawn large, because one of them is what tonight could be for.
  function ledger(save, close) {
    const {book} = save, near = nearest(book), top = near.slice(0, 3), open_ = LEDGER.filter(l => book.open[keyOf(l)]), rest = near.slice(3);
    const picture = l => `<span class="pic ${l.kind}"><img src="${pictureOf(l)}" alt=""></span>`;
    open('list ledger', `<h2>${brush('장부')}<span>${LEDGER.length}줄 가운데 ${open_.length}줄을 채웠어요</span></h2>
      ${top.length ? `<h3>가장 가까운 과제</h3><div class="rows">${top.map(l => `<div class="row task">${picture(l)}<span class="txt"><small>${KIND[l.kind]} ${nameOf(l)}</small><strong>${l.say}</strong><i class="fillup"><u style="width:${pct(done(book, l) / l.need)}"></u></i></span><b class="price">${won(done(book, l))}<small>/${won(l.need)}</small></b></div>`).join('')}</div>` : '<p class="foot">장부를 다 채웠어요. 이제 고개를 넘을 차례예요.</p>'}
      ${rest.length ? `<h3>남은 과제</h3><ul class="lines">${rest.map(l => `<li><b>${l.say}</b><span>${nameOf(l)}</span><em>${won(done(book, l))}/${won(l.need)}</em></li>`).join('')}</ul>` : ''}
      ${open_.length ? `<h3>채운 과제</h3><ul class="lines filled">${open_.map(l => `<li><img src="${pictureOf(l)}" alt=""><b>${nameOf(l)}</b><span>${l.say}</span></li>`).join('')}</ul>` : ''}
      <h3>길에서 만나는 이</h3><ul class="lines">${Object.entries(MET).map(([id, say]) => `<li>${isOpen(book, 'hero', id) ? `<b>${HEROES[id].kin} ${HEROES[id].name}</b><span>함께 놀고 있어요</span>` : `<b>?</b><span>${say}</span>`}</li>`).join('')}</ul>${shut}`, close);
    sheet.scrollTop = 0;
  }
  // Six ways down, six seats across: common, common, fine, fine, the chain, the crown.
  function hoard(save, close) {
    const all = Object.keys(RELICS), have = all.filter(k => save.seen[k]);
    const state = k => save.seen[k] ? '' : isOpen(save.book, 'relic', k) ? ' none' : ' none shut';
    open('list hoard', `<h2>${brush('보물')}<span>${have.length}/${all.length} 찾았어요</span></h2>
      <div class="shelf">${Object.entries(WAYS).map(([way, w]) => `<div style="--c:${w.colour}"><b>${w.name}</b>${all.filter(k => RELICS[k].way === way).map(k => `<button data-k="${k}" class="g${RELICS[k].grade}${state(k)}" aria-label="${save.seen[k] ? RELICS[k].name : '아직 못 찾은 보물'}"><img src="${icon(k)}" alt=""></button>`).join('')}</div>`).join('')}</div>
      <div class="told" aria-live="polite"></div>${shut}`, close);
    const tell = k => {
      const f = RELICS[k], n = save.seen[k], l = LEDGER.find(l => l.kind === 'relic' && l.id === k && !save.book.open[keyOf(l)]);
      for (const b of sheet.querySelectorAll('[data-k]')) b.classList.toggle('on', b.dataset.k === k);
      $('.told', sheet).innerHTML = n ? `<small>${mark(f.way)}${GRADES[f.grade].name}</small><strong>${f.name}</strong><p>${does(k)}. 하나면 ${f.now(1)}</p><small>한 판에 가장 많이 모은 것 ${n}개</small>`
        : l ? `<small>${mark(f.way)}${GRADES[f.grade].name}</small><strong>${l.say}</strong><p>장부에서 이 줄을 채우면 항아리에서 나와요. ${won(done(save.book, l))}/${won(l.need)}</p>`
        : `<small>${mark(f.way)}${GRADES[f.grade].name}</small><strong>아직 못 찾았어요</strong><p>${['항아리에서 자주 나와요', '가끔 나와요', '드물게 나와요. 무덤 임자가 갖고 있어요', '아주 드물게 나와요'][f.grade]}</p>`;
    };
    for (const b of sheet.querySelectorAll('[data-k]')) b.onclick = () => tell(b.dataset.k);
    tell(have[0] || all[0]);
  }
  return {front, leave, about, knobs, ledger, hoard};
}
