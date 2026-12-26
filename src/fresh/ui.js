// Everything around the hills: the yard in front, the strip at the top, cards, the notice at the end.
import {brush, face, icon, standing} from './art.js';
import {BURST, GRADES, MOST, RELICS, SKILLS, VOWS, WAYS, links} from './rules/goods.js';
import {HEROES} from './rules/heroes.js';
import {NIGHT, OPENS, RUN, STAY, askPrice, bill, boxPrice, called, mealPrice, need} from './rules/run.js';
import {chart} from './view/map.js';

const $ = (s, r = document) => r.querySelector(s);
const FIRST = {dokkaebi: ['club', '방망이'], haetae: ['scale', '돌비늘'], rabbit: ['ricecake', '찹쌀떡'], sangmo: ['streamer', '상모 띠']};
const PLACE = {jar: '보물 항아리', peddler: '봇짐장수', tavern: '주막', shrine: '서낭나무', grave: '옛 무덤', sotdae: '솟대', mortar: '돌절구', well: '우물', dolmen: '고인돌'};
const HIGH = {jar: 74, peddler: 122, tavern: 128, shrine: 190, grave: 92, sotdae: 150, mortar: 92, well: 104, dolmen: 130, crocks: 60};
const FROM = {mortar: '돌절구에서', sotdae: '솟대에서', grave: '무덤 임자에게서', big: '큰 귀신에게서'};
// What a place wants from you, in a line short enough to read at a run.
const asks = (run, p) => ({
  jar: () => p.first ? '공짜' : `엽전 ${boxPrice(run)}닢`, peddler: () => `하나에 엽전 ${askPrice(run)}닢`, tavern: () => `국밥 엽전 ${mealPrice(run)}닢`, shrine: () => '곁에서 5초 빌면 천 하나', grave: () => '깨워서 이기면 귀한 보물',
  sotdae: () => '언덕을 달려 내려와 뛰면 닿아요', mortar: () => '보물 하나를 빻아 바꿔요', well: () => '더 위험하고 더 벌어요', dolmen: () => run.t < OPENS ? `${Math.ceil((OPENS - run.t) / 10) * 10}초 뒤에 열려요` : '열면 강철이가 깨어나요',
})[p.kind]();
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const won = n => Math.round(n).toLocaleString('ko-KR');
// The night is measured towards the hour of the ox, when ghosts are at their worst.
export const clock = t => { const s = Math.ceil(Math.abs(NIGHT - t)); return `${t > NIGHT ? '+' : ''}${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; };
// 을 after a closed syllable, 를 after an open one.
const them = word => word + ((word.charCodeAt(word.length - 1) - 0xac00) % 28 ? '을' : '를');
const pct = v => `${Math.round(v * 100)}%`;
const mark = way => `<i class="way" style="--c:${WAYS[way].colour}">${WAYS[way].name}</i>`;
// A chain treasure says how it spreads; the rest say how much of what.
const does = (id, n) => { const f = RELICS[id]; return f.grade === 2 ? WAYS[f.way].line : f.say; };
const facts = rows => rows.length ? `<dl class="facts">${rows.map(([a, b, c]) => `<div><dt>${a}</dt><dd>${b === '' ? '' : `<s>${b}</s>`}<b>${c}</b></dd></div>`).join('')}</dl>` : '';

export function paper(art) {
  const menu = $('#menu'), hud = $('#hud'), sheet = $('#sheet'), shout = $('#shout');
  let picked = 0;
  // A picture cut from the table sheet, for places that have no icon of their own.
  const cut = (name, px) => { const s = art.sheets.table, f = s.f[name], k = px / Math.max(f[2], f[3]); return `<i class="cut" style="width:${f[2] * k}px;height:${f[3] * k}px;background:url(art/fresh/table.webp) ${-f[0] * k}px ${-f[1] * k}px/${s.w * k}px ${s.h * k}px"></i>`; };

  // ---- the yard where the troupe waits
  const TROUPE = Object.keys(HEROES), SPOT = ['lead', 'right', 'far', 'left'];
  menu.innerHTML = `
    <i class="moon"></i>
    <div class="set"><i class="hills"></i><i class="ground"></i><div class="rope"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 0Q50 100 100 0"/></svg>${[0.1, 0.3, 0.5, 0.7, 0.9].map((t, i) => `<i class="lamp" style="left:${t * 100}%;top:${200 * t * (1 - t)}%;--w:${-i * 1.3}s"><b></b></i>`).join('')}</div>${TROUPE.map(k => `<div class="star ${k}" data-star="${k}"><img src="${standing(k)}" alt=""><i></i></div>`).join('')}</div>
    <div class="fall">${[8, 27, 44, 63, 82, 94].map((x, i) => `<i style="left:${x}%;--w:${(-i * 2.9).toFixed(1)}s;--s:${10 + i % 3 * 2.5}s"></i>`).join('')}</div>
    <h1 class="title">${brush('한바탕')}</h1>
    <button class="knobs" data-do="knobs" aria-label="설정"><svg viewBox="0 0 24 24"><path d="M3 8h9m6 0h3M3 16h3m6 0h9"/><circle cx="15" cy="8" r="2.6"/><circle cx="9" cy="16" r="2.6"/></svg></button>
    <section class="desk">
      <div class="label" aria-live="polite"></div>
      <div class="faces" role="radiogroup" aria-label="주인공 고르기">${TROUPE.map(k => `<button role="radio" data-hero="${k}" aria-label="${HEROES[k].kin} ${HEROES[k].name}"><i><img src="${face(k)}" alt=""></i><span>${HEROES[k].name}</span></button>`).join('')}</div>
      <div class="row3"><button class="tile" data-do="book"><img src="${icon('book')}" alt="">기록</button><button class="go" data-do="go">${brush('판 벌이기')}</button><button class="tile" data-do="hoard">${cut('jar', 40)}보물</button></div>
    </section>`;
  let asked = {}, chosen = null;
  menu.onclick = e => {
    const lamp = e.target.closest('.lamp'), star = e.target.closest('.star'), b = e.target.closest('button');
    if (lamp) { lamp.classList.remove('hit'); void lamp.offsetWidth; lamp.classList.add('hit'); asked.ring?.(); }
    else if (star) star.dataset.star === chosen ? hop(chosen) : asked.hero(star.dataset.star);
    else if (b?.dataset.hero) b.dataset.hero !== chosen ? asked.hero(b.dataset.hero) : e.detail ? asked.about() : asked.go();
    else if (b) asked[b.dataset.do]?.();
  };
  const hop = id => { const el = $(`[data-star=${id}] img`, menu); el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop'); asked.poke?.(); };
  function front(save, on) {
    const id = save.hero, h = HEROES[id], best = save.best[id], at = TROUPE.indexOf(id), fresh = chosen !== id;
    asked = on; chosen = id;
    menu.hidden = false;
    menu.classList.remove('leave');
    $('meta[name=theme-color]').content = '#1b4552';
    TROUPE.forEach((k, i) => { $(`[data-star=${k}]`, menu).dataset.spot = SPOT[(i - at + 4) % 4]; });
    for (const b of menu.querySelectorAll('[data-hero]')) { b.setAttribute('aria-checked', b.dataset.hero === id); b.tabIndex = b.dataset.hero === id ? 0 : -1; }
    if (fresh) $('.label', menu).innerHTML = `<h2>${brush(h.name)}<small>${h.kin}</small></h2><p class="short">${h.short}</p><p class="long">${h.line}</p>${stats(id, best)}`;
  }
  const stats = (id, best) => `<dl class="facts"><div><dt>기운</dt><dd><b>${HEROES[id].hp}</b></dd></div><div><dt>빠르기</dt><dd><b>${Math.round(HEROES[id].speed * 100)}%</b></dd></div><div><dt>첫 무기</dt><dd><img src="${icon(FIRST[id][0])}" alt=""><b>${FIRST[id][1]}</b></dd></div><div><dt>최고 기록</dt><dd><b>${best ? won(best) + '냥' : '없음'}</b></dd></div></dl>`;
  const leave = () => menu.classList.add('leave');

  // The four papers that can be pulled out in the yard.
  const shut = '<button class="go" data-i="x">닫기</button>';
  function about(save, done) { const id = save.hero, h = HEROES[id]; open('list about', `<h2>${brush(h.name)}<span>${h.kin}</span></h2><article><strong>${h.habit}</strong><p>${h.line}</p>${stats(id, save.best[id])}</article>${shut}`, done); }
  function knobs(save, pick) {
    const line = (i, name, on, say) => `<button class="row knob" data-i="${i}" role="switch" aria-checked="${on}"><span class="txt"><strong>${name}</strong><p>${say}</p></span><i></i></button>`;
    open('list', `<h2>${brush('설정')}</h2><div class="rows">${line(0, '소리', !save.mute, '장단과 효과음')}${line(1, '흔들림', !save.still, '화면 흔들림과 진동')}</div>${shut}`, pick);
  }
  function book(save, done) {
    open('list', `<h2>${brush('기록')}<span>${save.nights ? `지금까지 ${won(save.nights)}판` : '아직 한 판도 안 놀았어요'}</span></h2>
      <div class="rows">${TROUPE.map(k => `<div class="row best"><span class="pic"><img src="${face(k)}" alt=""></span><span class="txt"><strong>${HEROES[k].name}</strong><p>${HEROES[k].kin}</p></span><b class="price">${save.best[k] ? won(save.best[k]) + '냥' : '아직'}</b></div>`).join('')}</div>
      <h3>이어 본 꼬리물기</h3><ul class="chains">${Object.entries(WAYS).map(([k, w]) => `<li class="${save.seen[w.chain] ? '' : 'none'}" style="--c:${w.colour}"><img src="${icon(w.chain)}" alt=""><b>${w.name}</b><p>${save.seen[w.chain] ? w.line : `${them(RELICS[w.chain].name)} 찾으면 볼 수 있어요`}</p></li>`).join('')}</ul>${shut}`, done);
    sheet.scrollTop = 0;
  }
  // Six ways down, six seats across: common, common, fine, fine, the chain, the crown.
  function hoard(save, done) {
    const all = Object.keys(RELICS), have = all.filter(k => save.seen[k]);
    open('list hoard', `<h2>${brush('보물')}<span>${have.length}/${all.length} 찾았어요</span></h2>
      <div class="shelf">${Object.entries(WAYS).map(([way, w]) => `<div style="--c:${w.colour}"><b>${w.name}</b>${all.filter(k => RELICS[k].way === way).map(k => `<button data-k="${k}" class="g${RELICS[k].grade}${save.seen[k] ? '' : ' none'}" aria-label="${save.seen[k] ? RELICS[k].name : '아직 못 찾은 보물'}"><img src="${icon(k)}" alt=""></button>`).join('')}</div>`).join('')}</div>
      <div class="told" aria-live="polite"></div>${shut}`, done);
    const tell = k => { const f = RELICS[k], n = save.seen[k]; for (const b of sheet.querySelectorAll('[data-k]')) b.classList.toggle('on', b.dataset.k === k); $('.told', sheet).innerHTML = n ? `<small>${mark(f.way)}${GRADES[f.grade].name}</small><strong>${f.name}</strong><p>${does(k)}. 하나면 ${f.now(1)}</p><small>한 판에 가장 많이 모은 것 ${n}개</small>` : `<small>${mark(f.way)}${GRADES[f.grade].name}</small><strong>아직 못 찾았어요</strong><p>${['항아리에서 자주 나와요', '가끔 나와요', '드물게 나와요. 무덤 임자가 갖고 있어요', '아주 드물게 나와요'][f.grade]}</p>`; };
    for (const b of sheet.querySelectorAll('[data-k]')) b.onclick = () => tell(b.dataset.k);
    tell(have[0] || all[0]);
  }

  // ---- while running
  hud.innerHTML = `
    <div class="strip"><span class="lv">1</span><span class="till"><small>축시까지</small><time>7:00</time></span><span class="coin"><i></i><b>0</b></span><div class="xp"><i></i></div></div>
    <div class="life"><i></i><b>100</b></div><div class="chain" hidden><span><i></i><u></u></span><b></b></div><div class="count" hidden><b>0</b><small></small></div><div class="boss" hidden>${brush('강철이')}<i></i><i></i><i></i></div>
    <div class="tag" hidden><b></b><span></span><i></i></div><div class="point" hidden></div><div class="point" hidden></div>
    <div class="chant" aria-hidden="true"></div><p class="hint" hidden></p>
    <div class="bag" hidden><img src="${icon('soup')}" alt="국밥"><b></b></div><p class="say" aria-live="polite"></p>
    <button class="pause" aria-label="지도 크게 보며 쉬기"><canvas></canvas><span><i></i><i></i></span></button><button class="jump" tabindex="-1"><b>${brush('뛰기')}</b></button><div class="stick" hidden><i></i></div>`;
  const E = {strip: $('.strip', hud), lv: $('.lv', hud), time: $('time', hud), till: $('.till small', hud), coin: $('.coin b', hud), xp: $('.xp i', hud), life: $('.life', hud), bar: $('.life i', hud), hp: $('.life b', hud), chain: $('.chain', hud), fill: $('.chain i', hud), odds: $('.chain b', hud), count: $('.count', hud), kills: $('.count b', hud), rate: $('.count small', hud), chant: $('.chant', hud), boss: $('.boss', hud), tag: $('.tag', hud), points: [...hud.querySelectorAll('.point')], hint: $('.hint', hud), jump: $('.jump', hud), stick: $('.stick', hud), bag: $('.bag', hud), say: $('.say', hud), map: $('.pause canvas', hud)};
  let beat = 0, tagAt = null;
  const was = {};
  const set = (k, v, f) => { if (was[k] !== v) { was[k] = v; f(v); } };
  function label(run, stage, stick) {
    const h = run.hero;
    set('lv', run.level, v => { E.lv.textContent = v; });
    set('time', clock(run.t), v => { E.time.textContent = v; });
    set('late', run.t > NIGHT, v => { E.strip.classList.toggle('late', v); E.till.textContent = v ? '축시' : '축시까지'; });
    set('coin', run.coin, v => { E.coin.textContent = v; });
    set('xp', Math.round(run.xp / need(run.level) * 100), v => { E.xp.style.clipPath = `inset(0 ${100 - v}% 0 0)`; });
    set('hp', Math.ceil(h.hp), v => { E.hp.textContent = v; });
    set('bar', Math.round(h.hp / run.stat.hp * 100), v => { E.bar.style.transform = `scaleX(${v / 100})`; E.life.classList.toggle('low', v < 35); });
    // How often one fallen ghost takes another, stacked in the colours of its ways. Past the notch the whole crowd goes.
    set('links', run.chain.all.toFixed(3), () => {
      const {by, all} = run.chain, sum = Object.values(by).reduce((a, b) => a + b, 0);
      let at = 0;
      E.chain.hidden = !all;
      E.fill.style.background = `linear-gradient(90deg, ${Object.entries(by).map(([w, v]) => { const from = at; at += v / sum * 100; return `${WAYS[w].colour} ${from.toFixed(1)}% ${at.toFixed(1)}%`; }).join(',')})`;
      E.fill.style.width = pct(all / MOST);
      E.odds.textContent = pct(all);
      E.chain.classList.toggle('full', all >= BURST);
      E.chain.classList.remove('up'); void E.chain.offsetWidth; E.chain.classList.add('up');
    });
    set('kills', run.tally.kills, v => { E.count.hidden = !v; E.kills.textContent = won(v); });
    const rate = Math.round(run.pace / 3), top = rate >= 20 && rate >= Math.round(run.tally.fastest) - 1;
    set('rate', rate < 10 ? '' : `1초에 ${rate}`, v => { E.rate.textContent = v; });
    set('ratetop', top, v => { E.rate.classList.toggle('top', v); });
    const c = run.boss && !run.boss.dead ? run.boss : null;
    set('boss', !!c, v => { E.boss.hidden = !v; });
    if (c) set('coil', c.tier + ':' + Math.round(c.hp / c.max * 100), () => E.boss.querySelectorAll('i').forEach((el, i) => el.style.setProperty('--v', i + 1 < c.tier ? 1 : i + 1 === c.tier ? Math.max(0, c.hp / c.max) : 0)));
    set('beat', h.air || h.chain ? h.chain : 0, v => { E.jump.firstElementChild.innerHTML = v > 1 ? `×${v}` : brush('뛰기'); E.jump.dataset.beat = v; });
    // The nearest place says what it is and what it wants.
    const n = run.near && run.near.d < run.near.p.r + 150 ? run.near.p : null;
    set('tag', !!n, v => { E.tag.hidden = !v; });
    tagAt = null;
    if (n) {
      const want = asks(run, n), short = n.kind === 'jar' && !n.first && run.coin < boxPrice(run) || n.kind === 'peddler' && run.coin < askPrice(run) || n.kind === 'tavern' && run.coin < mealPrice(run) || n.kind === 'dolmen' && run.t < OPENS;
      set('tagText', n.kind + want + short, () => {
        E.tag.firstElementChild.textContent = PLACE[n.kind];
        E.tag.children[1].textContent = want;
        E.tag.classList.toggle('short', short);
        was.tagWide = E.tag.offsetWidth / 2 + 10;
      });
      const [x, y] = stage.screen(n.x, n.y), top = HIGH[n.kind] * stage.cam.zoom;
      const under = run.hero.y < n.y - 4;
      // Clear of the bars at the top, which are deeper on a phone.
      const tx = Math.max(was.tagWide, Math.min(stage.cam.w - was.tagWide, x)), ty = under ? Math.min(stage.cam.h - 70, y + 20) : Math.max(stage.cam.w > 700 ? 128 : 212, y - top);
      tagAt = {x: tx, y: ty + (under ? 26 : -26), w: was.tagWide};
      E.tag.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) translate(-50%,${under ? 0 : -100}%)`;
      E.tag.lastElementChild.style.transform = `scaleX(${Math.min(1, (n.stay || 0) / (STAY[n.kind] || 1))})`;
    }
    set('bag', (run.meal ? 'm' : '') + (run.fed > 0 ? Math.ceil(run.fed) : ''), v => { E.bag.hidden = !v; E.bag.classList.toggle('full', run.meal); E.bag.lastElementChild.textContent = run.fed > 0 ? `세짐 ${Math.ceil(run.fed)}초` : '싸 둠'; });
    if (beat++ % 9 === 0) chart(E.map, run, art);
    points(run, stage);
    E.stick.hidden = stick.id === null;
    if (stick.id !== null) { E.stick.style.transform = `translate(${stick.x}px,${stick.y}px)`; E.stick.firstElementChild.style.transform = `translate(${stick.dx * 34}px,${stick.dy * 34}px)`; }
  }
  // Where to go next, kept to two arrows at the edge of the screen.
  function points(run, stage) {
    const h = run.hero, near = (kind, ok = () => true) => run.land.places.filter(p => p.kind === kind && !p.used && !p.gone && ok(p)).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0];
    const want = [];
    if (run.boss && !run.boss.dead) want.push({x: run.boss.x, y: run.boss.y, kind: 'dolmen'});
    const first = near('jar', p => p.first);
    if (run.boss) { /* nothing else matters now */ }
    else if (first) want.push(first);
    else { const p = run.coin >= boxPrice(run) && near('jar'); if (p) want.push(p); if (run.coin >= askPrice(run) && want.length < 2) { const v = near('peddler'); if (v) want.push(v); } }
    if (!run.boss && run.t > OPENS && want.length < 2) { const c = near('dolmen'); if (c) want.push(c); }
    // Nothing to spend on: the nearest lamp still dark.
    if (!run.boss && !want.length) { const p = run.land.places.filter(q => !q.lit && q.kind !== 'dolmen').sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0]; if (p) want.push(p); }
    let taken = null;
    E.points.forEach((el, i) => {
      const p = want[i], w = stage.cam.w, hh = stage.cam.h;
      let show = !!p;
      if (p) {
        const [x, y] = stage.screen(p.x, p.y), m = 40, wide = w > 700, top = (wide ? 104 : 206) + (run.boss ? 62 : 0), low = 40;
        if (x > 0 && x < w && y > 90 && y < hh) show = false;
        else {
          const cx = w / 2, cy = hh / 2, dx = x - cx, dy = y - cy, k = Math.min((cx - m) / Math.abs(dx || 1), (dy < 0 ? cy - top : cy - low) / Math.abs(dy || 1));
          let at = cx + dx * k, up = wide && at < 380 ? Math.max(154, cy + dy * k) : wide && at > w - 200 ? Math.max(262, cy + dy * k) : cy + dy * k;
          if (document.body.classList.contains('touch') && at > w - 160 && up > hh - 168) up = hh - 168;
          if (taken && Math.abs(at - taken.x) < 58 && Math.abs(up - taken.y) < 58) { if (Math.abs(dx) * hh > Math.abs(dy) * w) up = taken.y + (up < taken.y ? -58 : 58); else at = taken.x + (at < taken.x ? -58 : 58); }
          taken = {x: at, y: up};
          // The sign in front of you matters more than an arrow to somewhere else.
          if (tagAt && Math.abs(at - tagAt.x) < tagAt.w + 32 && Math.abs(up - tagAt.y) < 58) show = false;
          el.style.transform = `translate(${at.toFixed(1)}px,${up.toFixed(1)}px) translate(-50%,-50%)`;
          el.style.setProperty('--a', `${Math.atan2(dy, dx)}rad`);
          set('point' + i, p.kind, () => { el.innerHTML = `${cut(p.kind, 34)}<b></b>`; });
        }
      }
      set('shown' + i, show, v => { el.hidden = !v; });
    });
  }
  const hint = text => set('hint', text, v => { E.hint.hidden = !v; E.hint.textContent = v || ''; });

  // ---- sheets that stop the game
  let choices = [], onPick = null;
  function open(kind, html, pick) {
    sheet.className = kind;
    sheet.innerHTML = html;
    sheet.hidden = false;
    onPick = pick;
    choices = [...sheet.querySelectorAll('[data-i]')];
    picked = Math.max(0, choices.findIndex(c => !c.disabled));
    const opened = performance.now();
    // A thumb still on the button must not choose the card that slid under it.
    sheet.onclick = e => { const b = e.target.closest('[data-i]'); if (b && !b.disabled && performance.now() - opened > 260) onPick(b.dataset.i === 'x' ? null : +b.dataset.i, b); };
  }
  const close = () => { sheet.hidden = true; sheet.innerHTML = ''; choices = []; };
  addEventListener('keydown', e => {
    if (sheet.hidden || !choices.length) return;
    const n = +e.key;
    if (n >= 1 && choices[n - 1] && !choices[n - 1].disabled) { e.preventDefault(); choices[n - 1].click(); return; }
    const d = {ArrowRight: 1, ArrowDown: 1, KeyD: 1, KeyS: 1, ArrowLeft: -1, ArrowUp: -1, KeyA: -1, KeyW: -1}[e.code];
    if (d) { e.preventDefault(); for (let i = 0; i < choices.length; i++) { picked = (picked + d + choices.length) % choices.length; if (!choices[picked].disabled) break; } choices[picked].focus(); }
    else if (e.code === 'Space' && !sheet.contains(document.activeElement)) { e.preventDefault(); choices[picked]?.click(); }
  });
  function show(run, pick) {
    const m = run.menu;
    if (m.kind === 'level') open('deal', `<h2>${brush('하나 골라요')}<span>${run.level}단계</span></h2><div class="cards">${m.options.map((o, i) => `
      <button class="card g${o.grade ? GRADES.indexOf(o.grade) : 0}${o.kind === 'grow' ? ' grown' : ''}" data-i="${i}" style="--c:${o.c || '#b9ab8c'};--d:${i * 55}ms">
        <span class="pic"><img src="${icon(o.id)}" alt=""></span>
        <span class="txt"><small>${o.tag}${o.mate ? `<i class="mate">${o.kind === 'skill' ? `${o.mate} 진화에 필요해요` : `진화하려면 ${o.mate}`}</i>` : ''}</small><strong>${brush(o.name)}</strong>${o.rows.length ? facts(o.rows) : `<p>${o.line}</p>`}</span>
        ${o.grade && o.grade.mul > 1 ? `<em class="stamp">${o.kind === 'grow' ? '진화' : o.grade.name}</em>` : ''}<kbd>${i + 1}</kbd></button>`).join('')}</div>`, pick);
    else if (m.kind === 'first') open('list first', `<h2>${brush('하나 골라요')}<span>꼬리물기</span></h2><div class="rows">${m.options.map((o, i) => { const f = RELICS[o.id], w = WAYS[f.way]; return `<button class="row big" data-i="${i}" style="--c:${w.colour};--d:${i * 55}ms"><span class="pic"><img src="${icon(o.id)}" alt=""></span><span class="txt"><small>${mark(f.way)}${f.way === HEROES[run.hero.kind].way ? `${HEROES[run.hero.kind].name}에게 잘 맞아요` : ''}</small><strong>${brush(f.name)}</strong><p>${w.line}</p></span></button>`; }).join('')}</div><p class="foot">쓰러진 귀신이 옆 귀신을 데려가요. 고른 갈래의 보물이 이 판에서 훨씬 자주 나와요</p>`, pick);
    else if (m.kind === 'box') {
      const f = RELICS[m.id], n = run.relics[m.id], w = WAYS[f.way], all = run.chain.all, was = links({...run.relics, [m.id]: n - (m.twin ? 2 : 1)}).all;
      open('box', `<span class="lotus" style="--c:${w.colour}"><img src="${icon(m.id)}" alt=""></span><article><small>${FROM[m.from] || '보물 항아리에서'}${mark(f.way)}</small><strong>${brush(f.name)}${n > 1 ? `<i>×${n}</i>` : ''}</strong><p>${does(m.id)}</p><p class="now">${f.now(n)}</p>${m.twin ? '<p class="twin">화수분이 하나 더 내놓았어요</p>' : ''}${all > was + 0.004 ? `<div class="odds" style="--c:${w.colour}"><span><i style="width:${pct(all / MOST)}"></i><u style="width:${pct(was / MOST)}"></u></span><b>꼬리물기 <s>${pct(was)}</s>${pct(all)}</b></div>` : ''}${f.grade ? `<em class="stamp">${GRADES[f.grade].name}</em>` : ''}</article><button class="go" data-i="x">${brush('챙기기')}</button>`, pick);
    } else if (m.kind === 'peddler') open('list', `<h2>${brush('봇짐장수')}<span>엽전 ${run.coin}닢</span></h2><div class="rows">${m.options.map((o, i) => row(run, o.id, i, `${o.price}닢`, run.coin < o.price)).join('')}</div><button class="go" data-i="x">그만 볼래요</button>`, pick);
    else if (m.kind === 'tavern') open('list', `<h2>${brush('주막')}<span>엽전 ${run.coin}닢</span></h2><div class="rows">${[['먹고 가기', '기운이 가득 차고, 1분 동안 피해가 30% 늘어요'], ['싸 가기', '기운이 30% 아래로 떨어지면 저절로 먹고 가득 차요']].map(([a, b], i) => { const o = m.options[i], off = o.off || run.coin < o.price; return `<button class="row" data-i="${i}" ${off ? 'disabled' : ''} style="--c:#d9a03a"><span class="pic"><img src="${icon('soup')}" alt=""></span><span class="txt"><strong>${a}</strong><p>${b}</p></span><b class="price">${o.off ? '이미 있음' : `${o.price}닢`}</b></button>`; }).join('')}</div><button class="go" data-i="x">그냥 갈래요</button>`, pick);
    else if (m.kind === 'shrine') open('list', `<h2>${brush('서낭나무')}<span>천 하나를 걸어요</span></h2><div class="rows four">${m.options.map((o, i) => { const v = VOWS[o.id], n = run.vows[o.id] || 0; return `<button class="row" data-i="${i}" style="--c:${v.colour}"><span class="cloth"></span><span class="txt"><strong>${v.name}</strong><p>${v.line} ${v.show}${n ? `, 지금까지 ${n}번 걸었어요` : ''}</p></span></button>`; }).join('')}</div>`, pick);
    else if (m.kind === 'mortar') open('list', `<h2>${brush('돌절구')}<span>하나를 빻아 같은 등급으로 바꿔요</span></h2><div class="rows">${m.options.map((o, i) => { const a = RELICS[o.id], b = RELICS[o.to]; return `<button class="row swap" data-i="${i}" style="--c:${WAYS[b.way].colour}"><span class="pic" style="--c:${WAYS[a.way].colour}"><img src="${icon(o.id)}" alt=""></span><b class="to" aria-hidden="true"></b><span class="pic"><img src="${icon(o.to)}" alt=""></span><span class="txt"><small>${mark(b.way)}</small><strong>${b.name}</strong><p>${a.name} ${run.relics[o.id]}개 중 하나로</p></span></button>`; }).join('')}</div><button class="go" data-i="x">그만둘래요</button>`, pick);
    else if (m.kind === 'well') open('list well', `<h2>${brush('우물')}<span>들여다볼까요?</span></h2>${cut('well', 170)}${facts([['귀신', '', '더 많고 단단해져요'], ['엽전', '', '+25%'], ['구슬 경험치', '', '+25%']])}<div class="two"><button class="go" data-i="0">들여다보기</button><button class="go plain" data-i="x">그냥 갈래요</button></div>`, pick);
  }
  const row = (run, id, i, price, off) => { const f = RELICS[id], n = run.relics[id] || 0; return `<button class="row" data-i="${i}" ${off ? 'disabled' : ''} style="--c:${WAYS[f.way].colour}"><span class="pic"><img src="${icon(id)}" alt=""></span><span class="txt"><small>${mark(f.way)}${f.grade ? GRADES[f.grade].name : ''}${n ? `<i class="own">${n}개 있음</i>` : ''}</small><strong>${f.name}</strong><p>${does(id)}. ${f.now(n + 1)}</p></span><b class="price">${price}</b></button>`; };

  function pause(run, save, on) {
    const own = Object.keys(run.relics).filter(k => run.relics[k]);
    open('list hold', `<h2>${brush('잠깐 쉬어요')}<span>${run.t > NIGHT ? '축시' : '축시까지'} ${clock(run.t)}</span></h2>
      <canvas class="chart" role="img" aria-label="고을 지도. 켠 초롱 ${run.tally.lamps}개, 남은 곳 ${run.land.places.filter(p => !p.used && !p.gone).length}곳"></canvas>
      <p class="legend"><span>켠 초롱 <b>${run.tally.lamps}</b>/${run.land.places.length}</span><span><i></i>지금 들를 만한 곳</span></p>
      <div class="two small"><button class="go plain" data-i="2">소리 ${save.mute ? '켜기' : '끄기'}</button><button class="go plain" data-i="3">흔들림 ${save.still ? '켜기' : '줄이기'}</button></div>
      <h3>무기</h3><ul class="kit">${run.arms.map(a => `<li><img src="${icon(a.id)}" alt=""><b>${a.name}</b><span>${a.big ? '다 컸어요' : `${a.lv}단계`}</span></li>`).join('')}</ul>
      ${run.skills.length ? `<h3>재주</h3><ul class="kit">${run.skills.map(r => `<li><img src="${icon(r.id)}" alt=""><b>${SKILLS[r.id].name}</b><span>+${SKILLS[r.id].unit === '%' ? Math.round(r.add * 100) + '%' : Math.round(r.add * 10) / 10}</span></li>`).join('')}</ul>` : ''}
      <h3>보물${run.chain.all ? `<b>꼬리물기 ${pct(run.chain.all)}</b>` : ''}</h3>${own.length ? `<ul class="ways">${Object.entries(WAYS).filter(([way]) => own.some(k => RELICS[k].way === way)).map(([way, w]) => `<li style="--c:${w.colour}"><b>${w.name}</b><span>${run.chain.by[way] ? pct(Math.min(MOST, run.chain.by[way])) : ''}</span><div>${own.filter(k => RELICS[k].way === way).map(k => `<i class="g${RELICS[k].grade}"><img src="${icon(k)}" alt="${RELICS[k].name}">${run.relics[k] > 1 ? `<u>${run.relics[k]}</u>` : ''}</i>`).join('')}</div><p>${run.chain.by[way] ? w.line : `${them(RELICS[w.chain].name)} 얻으면 이어져요`}</p></li>`).join('')}</ul>` : '<p class="none">보물 항아리를 열면 여기에 담겨요.</p>'}
      <div class="two last"><button class="go" data-i="0">계속하기</button><button class="go plain" data-i="1">그만하기</button></div>`, i => on[i ?? 0]());
    sheet.scrollTop = 0;
    chart($('.chart', sheet), run, art);
  }

  function receipt(run, save, best, on) {
    const t = run.tally, own = Object.keys(run.relics).filter(k => run.relics[k]), sum = bill(run), name = called(run), top = Object.entries(t.dmg).sort((a, b) => b[1] - a[1])[0];
    const NAME = {burst: '신명', lasso: '상모 조이기', ram: '들이받기', stomp: '밟기', burn: '불', shard: '돌조각', firework: '폭죽'};
    const line = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`;
    const mine = {dokkaebi: ['땅을 친 횟수', `${won(t.bursts)}번`], haetae: ['가장 세게 때린 것', NAME[top?.[0]] || RELICS[top?.[0]]?.name || run.arms.find(a => a.id === top?.[0])?.name || '없음'], rabbit: ['공중에서 잡은 귀신', `${won(t.air)}마리`], sangmo: ['조인 횟수', `${won(t.bursts)}번`]}[run.hero.kind];
    open('bill', `<article class="notice"><header>${name ? `<strong>${brush(name)}</strong>` : brush('방')}<span>${HEROES[run.hero.kind].name}</span></header>
      <p class="why">${run.over.won ? '강철이를 잡아 온 마을에 비가 내려요' : `${esc(run.cause || '귀신')} 때문에 쓰러졌어요`}</p>
      <dl>${line('쫓아낸 귀신', `${won(t.kills)}마리`)}${line('버틴 시간', `${Math.floor(run.t / 60)}분 ${Math.floor(run.t % 60)}초`)}${line('가장 많이 잡은 1초', `${won(t.fastest)}마리`)}${t.linked ? line('꼬리물기로 잡은 귀신', `${won(t.linked)}마리`) : ''}${line('켠 초롱', `${t.lamps}/${run.land.places.length}`)}${line(...mine)}${line('가장 빨랐을 때', `걷기의 ${(t.top / RUN).toFixed(1)}배`)}</dl>
      <ul>${run.arms.map(a => `<li class="arm"><img src="${icon(a.id)}" alt="${a.name}"><b>${a.big ? '진화' : a.lv}</b></li>`).join('')}${own.map(k => `<li><img src="${icon(k)}" alt="${RELICS[k].name}">${run.relics[k] > 1 ? `<b>${run.relics[k]}</b>` : ''}</li>`).join('')}</ul>
      <dl class="sum">${line('놀이 삯', `${won(sum)}냥`)}${line(sum > best ? '새 기록이에요' : '최고 기록', sum > best && !best ? '첫 판' : `${sum > best ? '지난 최고 ' : ''}${won(best)}냥`)}</dl>
      <em class="stamp big ${run.over.won ? 'ok' : ''}">${brush(run.over.won ? '장 원' : '낙 방')}</em></article>
      <div class="two"><button class="go" data-i="0">${brush('한 판 더')}</button><button class="go plain" data-i="1">주인공 바꾸기</button></div>`, i => on[i ?? 0]());
  }

  const quiet = ms => { clearTimeout(quiet.t); quiet.t = setTimeout(() => { shout.innerHTML = ''; hud.classList.remove('loud'); }, ms); };
  // A weapon coming into its last form: a banner across the screen.
  function grow(arm) {
    shout.innerHTML = `<div class="banner" style="--a:${arm.c};--b:#17110e"><img src="${icon(arm.id)}" alt=""><img src="${icon(arm.id)}" alt=""><strong>${brush(arm.name)}</strong><p>${arm.line}</p></div>`;
    hud.classList.add('loud'); quiet(1950);
  }
  // Once a night: the chain has caught, and the night has its name.
  function burst(run, id) {
    shout.innerHTML = `<div class="burst" style="--c:${WAYS[RELICS[id].way].colour}"><strong>${brush(called(run))}</strong><p>꼬리물기가 터졌어요. 이제 서서 녹여요</p></div>`;
    hud.classList.add('loud'); quiet(1900);
  }
  function call(text, sub = '') { shout.innerHTML = `<div class="call"><strong>${brush(text)}</strong>${sub ? `<p>${sub}</p>` : ''}</div>`; quiet(2400); }
  // Coming into a quarter for the first time, and small news that need not stop you.
  function enter(name, line) { shout.innerHTML = `<div class="enter"><strong>${brush(name)}</strong><p>${line}</p></div>`; quiet(2700); hud.classList.add('coming'); clearTimeout(enter.t); enter.t = setTimeout(() => hud.classList.remove('coming'), 2500); }
  function say(text) { E.say.innerHTML = `<span>${text}</span>`; clearTimeout(say.t); say.t = setTimeout(() => { E.say.innerHTML = ''; }, 3000); }
  // What the crowd shouts between beats.
  function chant(word, big) { const side = chant.side = -(chant.side || 1); E.chant.innerHTML = `<b class="${big ? 'big' : ''}" style="--x:${side * (big ? 0 : 26)}%;--r:${side * (big ? 3 : 9)}deg">${brush(word)}</b>`; }
  return {front, leave, about, knobs, book, hoard, label, hint, show, close, pause, receipt, burst, grow, call, chant, enter, say, hud, menu, sheet, jump: E.jump, pauseButton: $('.pause', hud), forget: () => { for (const k in was) delete was[k]; E.chant.innerHTML = ''; }};
}
