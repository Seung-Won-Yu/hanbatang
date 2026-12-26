// Everything made of paper: package fronts, the label at the top, cards, the receipt.
import {icon, portrait} from './art.js';
import {ARMS, BLENDS, FOODS, GRADES, RECIPES, SOAK, TASTES} from './rules/pantry.js';
import {HEROES} from './rules/heroes.js';
import {NIGHT, RUN, STAY, bill, boxPrice, need} from './rules/run.js';

const $ = (s, r = document) => r.querySelector(s);
const PACK = {
  chik: {net: '탄산음료 250ml', first: '거품'}, kkong: {net: '식용얼음 1개입', first: '고드름'}, peong: {net: '버터맛 팝콘 1알', first: '옥수수알'}, jjuk: {net: '숙성치즈 1조각', first: '치즈 실'},
};
const PLACE = {snack: '과자 상자', vending: '자판기', pot: '끓는 냄비', blender: '믹서', milk: '상한 우유', cloche: '은뚜껑'};
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const won = n => Math.round(n).toLocaleString('ko-KR');
export const clock = t => { const s = 86400 - NIGHT + Math.floor(Math.min(t, NIGHT)); return s >= 86400 ? '24:00:00' : `${s / 3600 | 0}:${String((s / 60 | 0) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
const BARS = (() => { let x = 0, s = ''; const w = [2, 1, 3, 1, 1, 2, 4, 1, 2, 1, 1, 3, 2, 1]; for (let i = 0; x < 300; i++) { const b = w[i % 14] + (i % 5 === 0 ? 1 : 0); s += `<rect x="${x}" width="${b}" height="10"/>`; x += b + w[(i * 5 + 3) % 14] * 0.8 + 0.6; } return `url('data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 10" preserveAspectRatio="none">${s}</svg>`)}')`; })();
document.documentElement.style.setProperty('--bars', BARS);

const taste = k => k ? `<i class="taste" style="--c:${TASTES[k].colour}">${TASTES[k].name}</i>` : '';
const facts = rows => rows.length ? `<dl class="facts">${rows.map(([a, b, c]) => `<div><dt>${a}</dt><dd>${b === '' ? '' : `<s>${b}</s>`}<b>${c}</b></dd></div>`).join('')}</dl>` : '';

export function paper(art) {
  const menu = $('#menu'), hud = $('#hud'), sheet = $('#sheet'), shout = $('#shout');
  let picked = 0;
  // A picture cut from the table sheet, for places that have no icon of their own.
  const cut = (name, px) => { const s = art.sheets.table, f = s.f[name], k = px / Math.max(f[2], f[3]); return `<i class="cut" style="width:${f[2] * k}px;height:${f[3] * k}px;background:url(art/fresh/table.webp) ${-f[0] * k}px ${-f[1] * k}px/${s.w * k}px ${s.h * k}px"></i>`; };

  // ---- choosing a food
  function front(save, on) {
    const id = save.hero, h = HEROES[id], best = save.best[id];
    menu.hidden = false;
    menu.className = `front ${id}`;
    $('meta[name=theme-color]').content = getComputedStyle(menu).getPropertyValue('--ground').trim() || h.colour;
    menu.innerHTML = `
      <header><p class="brand"><strong>유통기한</strong><span>${stampDate()} 24:00까지</span></p><span class="toggles"><button data-do="mute" aria-pressed="${!save.mute}">소리 ${save.mute ? '꺼짐' : '켜짐'}</button></span></header>
      <div class="face">
        <div class="art"></div>
        <p class="name" aria-hidden="true">${h.name}</p>
        <img src="${portrait(id)}" alt="${h.food} ${h.name}" width="1000" height="1000">
      </div>
      <section class="label">
        <h1>${h.name}<small>${PACK[id].net}</small></h1>
        <h2>${h.habit}</h2>
        <p>${h.line}</p>
        <dl class="facts"><div><dt>신선도</dt><dd><b>${h.hp}</b></dd></div><div><dt>빠르기</dt><dd><b>${Math.round(h.speed * 100)}%</b></dd></div><div><dt>첫 공격</dt><dd><b>${PACK[id].first}</b></dd></div><div><dt>최고 기록</dt><dd><b>${best ? won(best) + '원' : '없음'}</b></dd></div></dl>
      </section>
      <nav aria-label="음식 고르기">${Object.keys(HEROES).map((k, i) => `<button data-hero="${k}" class="${k}" aria-pressed="${k === id}" aria-label="${HEROES[k].name}, ${HEROES[k].food}"><img src="${portrait(k)}" alt=""></button>`).join('')}</nav>
      <button class="go" data-do="go">식탁에 오르기</button>`;
    menu.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.hero) on.hero(b.dataset.hero); else on[b.dataset.do]?.(); };
  }
  const stampDate = () => { const d = new Date(); return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`; };

  // ---- while running
  hud.innerHTML = `
    <div class="strip"><span class="lv">1</span><time>23:53:00</time><span class="coin"><i></i><b>0</b></span><div class="code"><i></i></div></div>
    <div class="fresh"><i></i><b>100</b></div><div class="tastes"></div><div class="boss" hidden><span>웨딩케이크</span><i></i><i></i><i></i></div>
    <div class="tag" hidden><b></b><span></span><i></i></div><div class="point" hidden></div><div class="point" hidden></div>
    <p class="hint" hidden></p>
    <button class="pause" aria-label="잠깐 멈추기"><i></i><i></i></button><button class="jump" tabindex="-1"><b>뛰기</b></button><div class="stick" hidden><i></i></div>`;
  const E = {strip: $('.strip', hud), lv: $('.lv', hud), time: $('time', hud), coin: $('.coin b', hud), code: $('.code i', hud), fresh: $('.fresh', hud), bar: $('.fresh i', hud), hp: $('.fresh b', hud), tastes: $('.tastes', hud), boss: $('.boss', hud), tag: $('.tag', hud), points: [...hud.querySelectorAll('.point')], hint: $('.hint', hud), jump: $('.jump', hud), stick: $('.stick', hud)};
  const was = {};
  const set = (k, v, f) => { if (was[k] !== v) { was[k] = v; f(v); } };
  function label(run, stage, stick) {
    const h = run.hero;
    set('lv', run.level, v => { E.lv.textContent = v; });
    set('time', run.t > NIGHT ? `+${Math.floor(run.t - NIGHT)}초` : clock(run.t), v => { E.time.textContent = v; });
    set('late', run.t > NIGHT, v => E.strip.classList.toggle('late', v));
    set('coin', run.coin, v => { E.coin.textContent = v; });
    set('xp', Math.round(run.xp / need(run.level) * 100), v => { E.code.style.clipPath = `inset(0 ${100 - v}% 0 0)`; });
    set('hp', Math.ceil(h.hp), v => { E.hp.textContent = v; });
    set('bar', Math.round(h.hp / run.stat.hp * 100), v => { E.bar.style.transform = `scaleX(${v / 100})`; E.fresh.classList.toggle('low', v < 35); });
    set('tastes', JSON.stringify(run.taste) + run.blends, () => { E.tastes.innerHTML = Object.keys(TASTES).filter(k => run.taste[k]).map(k => `<i style="--c:${TASTES[k].colour}" class="${run.taste[k] >= SOAK ? 'full' : ''}" aria-label="${TASTES[k].name} ${run.taste[k]}"><u>${TASTES[k].name.replace('맛', '')}</u>${[0, 1, 2].map(i => `<b class="${run.taste[k] > i ? 'on' : ''}"></b>`).join('')}</i>`).join('') + run.blends.map(b => `<em>${BLENDS[b].name}</em>`).join(''); });
    const c = run.boss && !run.boss.dead ? run.boss : null;
    set('boss', !!c, v => { E.boss.hidden = !v; });
    if (c) set('cake', c.tier + ':' + Math.round(c.hp / c.max * 100), () => E.boss.querySelectorAll('i').forEach((el, i) => el.style.setProperty('--v', i + 1 < c.tier ? 1 : i + 1 === c.tier ? Math.max(0, c.hp / c.max) : 0)));
    set('beat', h.air || h.chain ? h.chain : 0, v => { E.jump.firstElementChild.textContent = v > 1 ? `×${v}` : '뛰기'; E.jump.dataset.beat = v; });
    // The nearest place says what it is and what it wants.
    const n = run.near && run.near.d < run.near.p.r + 150 ? run.near.p : null;
    set('tag', !!n, v => { E.tag.hidden = !v; });
    if (n) {
      const price = boxPrice(run), short = n.kind === 'snack' && !n.first && run.coin < price;
      set('tagText', n.kind + (n.kind === 'snack' ? n.first ? 'f' : price + short : ''), () => {
        E.tag.firstElementChild.textContent = PLACE[n.kind];
        E.tag.children[1].textContent = {snack: n.first ? '공짜' : `동전 ${price}`, vending: '재료를 골라 사요', pot: '곁에서 5초 버티면 맛 하나', blender: '같은 재료 둘을 갈아요', milk: '마시면 더 위험하고 더 벌어요', cloche: '열면 보스가 나와요'}[n.kind];
        E.tag.classList.toggle('short', short);
        was.tagWide = E.tag.offsetWidth / 2 + 10;
      });
      const [x, y] = stage.screen(n.x, n.y), top = {snack: 64, vending: 118, pot: 84, blender: 108, milk: 106, cloche: 128}[n.kind] * stage.cam.zoom;
      const under = run.hero.y < n.y - 4;
      E.tag.style.transform = `translate(${Math.max(was.tagWide, Math.min(stage.cam.w - was.tagWide, x)).toFixed(1)}px,${(under ? Math.min(stage.cam.h - 70, y + 20) : Math.max(128, y - top)).toFixed(1)}px) translate(-50%,${under ? 0 : -100}%)`;
      E.tag.lastElementChild.style.transform = `scaleX(${Math.min(1, (n.stay || 0) / STAY[n.kind])})`;
    }
    points(run, stage);
    E.stick.hidden = stick.id === null;
    if (stick.id !== null) { E.stick.style.transform = `translate(${stick.x}px,${stick.y}px)`; E.stick.firstElementChild.style.transform = `translate(${stick.dx * 34}px,${stick.dy * 34}px)`; }
  }
  // Where to go next, kept to two arrows at the edge of the screen.
  function points(run, stage) {
    const h = run.hero, near = (kind, ok = () => true) => run.land.places.filter(p => p.kind === kind && !p.used && !p.gone && ok(p)).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0];
    const want = [];
    if (run.boss && !run.boss.dead) want.push({x: run.boss.x, y: run.boss.y, kind: 'cloche'});
    const first = near('snack', p => p.first);
    if (run.boss) { /* nothing else matters now */ }
    else if (first) want.push(first);
    else { const p = run.coin >= boxPrice(run) && near('snack'); if (p) want.push(p); if (run.coin >= 34 && want.length < 2) { const v = near('vending'); if (v) want.push(v); } }
    if (!run.boss && run.t > 200 && want.length < 2) { const c = near('cloche'); if (c) want.push(c); }
    if (!run.boss && want.length < 2 && Object.values(run.taste).includes(SOAK - 1)) { const p = near('pot'); if (p) want.push(p); }
    E.points.forEach((el, i) => {
      const p = want[i], w = stage.cam.w, hh = stage.cam.h;
      let show = !!p;
      if (p) {
        const [x, y] = stage.screen(p.x, p.y), m = 40, wide = w > 700, top = wide ? 104 : 150, low = 40;
        if (x > 0 && x < w && y > 90 && y < hh) show = false;
        else {
          const cx = w / 2, cy = hh / 2, dx = x - cx, dy = y - cy, k = Math.min((cx - m) / Math.abs(dx || 1), (dy < 0 ? cy - top : cy - low) / Math.abs(dy || 1));
          el.style.transform = `translate(${(cx + dx * k).toFixed(1)}px,${(cy + dy * k).toFixed(1)}px) translate(-50%,-50%)`;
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
  const pic = o => o.kind === 'recipe' ? o.id : o.id;
  function show(run, pick) {
    const m = run.menu;
    if (m.kind === 'level') open('deal', `<h2><b>${run.level}단계</b><span>하나를 골라요</span></h2><div class="cards">${m.options.map((o, i) => `
      <button class="card g${o.grade ? GRADES.indexOf(o.grade) : 0}" data-i="${i}" style="--c:${o.taste ? TASTES[o.taste].colour : o.kind === 'recipe' ? '#d9cba9' : HEROES[run.hero.kind].colour};--d:${i * 55}ms">
        <span class="pic"><img src="${icon(pic(o))}" alt=""></span>
        <span class="txt"><small>${o.tag}${o.taste ? taste(o.taste) : ''}</small><strong>${o.name}</strong>${o.rows.length ? facts(o.rows) : `<p>${o.line}</p>`}</span>
        ${o.grade && o.grade.mul > 1 ? `<em class="seal">${o.grade.name}</em>` : ''}<kbd>${i + 1}</kbd></button>`).join('')}</div>`, pick);
    else if (m.kind === 'box') {
      const f = FOODS[m.id], n = run.foods[m.id], t = f.taste && run.taste[f.taste];
      open('box', `<div class="burst" style="--c:${f.taste ? TASTES[f.taste].colour : '#cfd6de'}"></div><img src="${icon(m.id)}" alt=""><article class="g${f.grade + (f.grade > 0 ? 1 : 0)}"><small>${m.from ? '믹서에서' : '과자 상자에서'}${taste(f.taste)}</small><strong>${f.name}${n > 1 ? `<i>×${n}</i>` : ''}</strong><p>${f.line(n)}</p>${f.taste ? `<div class="soak" style="--c:${TASTES[f.taste].colour}">${[1, 2, 3].map(i => `<b class="${t >= i ? 'on' : ''}"></b>`).join('')}<span>${t >= SOAK ? `${TASTES[f.taste].name}이 배었어요` : `${TASTES[f.taste].name} ${SOAK - t}개 더`}</span></div>` : ''}</article><button class="go" data-i="x">담기</button>`, pick);
    } else if (m.kind === 'vend') open('list', `<h2>자판기<span>동전 ${run.coin}</span></h2><div class="rows">${m.options.map((o, i) => row(run, o.id, i, o.sold ? '품절' : `동전 ${o.price}`, o.sold || run.coin < o.price)).join('')}</div><button class="go" data-i="x">그만 볼래요</button>`, pick);
    else if (m.kind === 'pot') open('list', `<h2>끓는 냄비<span>국물에 맛 하나를 더해요</span></h2><div class="rows tastes5">${m.options.map((o, i) => { const T = TASTES[o.id], n = run.taste[o.id]; return `<button class="row" data-i="${i}" style="--c:${T.colour}"><span class="dot"></span><span class="txt"><strong>${T.name}</strong><p>${T.soak}</p></span><span class="soak">${[1, 2, 3].map(k => `<b class="${n >= k ? 'on' : n + 1 === k ? 'next' : ''}"></b>`).join('')}</span></button>`; }).join('')}</div>`, pick);
    else if (m.kind === 'blender') open('list', `<h2>믹서<span>둘을 갈아 한 단계 귀한 재료로</span></h2><div class="rows">${m.options.map((o, i) => row(run, o.id, i, `${run.foods[o.id]}개 있음`)).join('')}</div><button class="go" data-i="x">그만둘래요</button>`, pick);
    else if (m.kind === 'milk') open('list milk', `<h2>상한 우유<span>마실까요?</span></h2>${cut('milk', 150)}${facts([['곰팡이', '', '더 많고 단단해져요'], ['동전', '', '+25%'], ['별사탕 경험치', '', '+25%']])}<div class="two"><button class="go" data-i="0">마실래요</button><button class="go plain" data-i="x">안 마실래요</button></div>`, pick);
  }
  const row = (run, id, i, price, off) => { const f = FOODS[id], n = run.foods[id] || 0; return `<button class="row" data-i="${i}" ${off ? 'disabled' : ''} style="--c:${f.taste ? TASTES[f.taste].colour : '#cfd6de'}"><span class="pic"><img src="${icon(id)}" alt=""></span><span class="txt"><small>${taste(f.taste)}</small><strong>${f.name}</strong><p>${f.line(n + 1)}</p></span><b class="price">${price}</b></button>`; };

  function pause(run, save, on) {
    const own = Object.keys(run.foods).filter(k => run.foods[k]);
    open('list hold', `<h2>잠깐 멈춤<span>${clock(run.t)}</span></h2>
      <h3>공격</h3><ul class="kit">${run.arms.map(a => `<li><img src="${icon(a.id)}" alt=""><b>${a.name}</b><span>${a.lv}단계</span></li>`).join('')}</ul>
      ${run.recipes.length ? `<h3>조리법</h3><ul class="kit">${run.recipes.map(r => `<li><img src="${icon(r.id)}" alt=""><b>${RECIPES[r.id].name}</b><span>+${RECIPES[r.id].unit === '%' ? Math.round(r.add * 100) + '%' : Math.round(r.add * 10) / 10}</span></li>`).join('')}</ul>` : ''}
      <h3>재료</h3>${own.length ? `<ul class="kit">${own.map(k => `<li><img src="${icon(k)}" alt=""><b>${FOODS[k].name}</b><span>×${run.foods[k]}</span></li>`).join('')}</ul>` : '<p class="none">과자 상자를 열면 여기에 담겨요.</p>'}
      <h3>맛 조합</h3><ul class="mix">${Object.entries(BLENDS).map(([k, b]) => `<li class="${run.blends.includes(k) ? 'on' : ''}"><b>${b.name}</b><span>${b.of.map(t => `${TASTES[t].name} ${Math.min(SOAK, run.taste[t])}/${SOAK}`).join(' · ')}</span><p>${b.line}</p></li>`).join('')}</ul>
      <div class="two small"><button class="go plain" data-i="2">소리 ${save.mute ? '켜기' : '끄기'}</button><button class="go plain" data-i="3">흔들림 ${save.still ? '켜기' : '줄이기'}</button></div>
      <div class="two last"><button class="go" data-i="0">계속하기</button><button class="go plain" data-i="1">그만하기</button></div>`, i => on[i ?? 0]());
    sheet.scrollTop = 0;
  }

  function receipt(run, save, best, on) {
    const t = run.tally, own = Object.keys(run.foods).filter(k => run.foods[k]), sum = bill(run), top = Object.entries(t.dmg).sort((a, b) => b[1] - a[1])[0];
    const NAME = {burst: '탄산 폭발', lasso: '치즈 조이기', ram: '들이받기', stomp: '밟기', burn: '불', eol: '얼큰 국물', maep: '맵단 폭발', sae: '별사탕', crystal: '소금 결정', capsa: '캡사이신', jelly: '젤리', shard: '얼음 조각'};
    const line = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`;
    open('bill', `<article class="receipt"><header><strong>유통기한</strong><span>${stampDate()} ${run.over.won || run.t <= NIGHT ? clock(run.t) : `자정 +${Math.floor(run.t - NIGHT)}초`}</span><span>${HEROES[run.hero.kind].name} · 식탁 ${run.seed % 10000}번</span></header>
      <dl>${line('잡은 적', `${won(t.kills)}마리`)}${line('버틴 시간', `${Math.floor(run.t / 60)}분 ${Math.floor(run.t % 60)}초`)}${line('가장 빨랐을 때', `걷기의 ${(t.top / RUN).toFixed(1)}배`)}${line('이어 뛴 박자', `${t.best}번`)}${line({chik: '터진 횟수', kkong: '가장 세게 때린 것', peong: '공중에서 잡은 적', jjuk: '조인 횟수'}[run.hero.kind], run.hero.kind === 'kkong' ? NAME[top?.[0]] || run.arms.find(a => a.id === top?.[0])?.name || '없음' : run.hero.kind === 'peong' ? `${t.air}마리` : `${t.bursts}번`)}</dl>
      ${own.length ? `<ul>${own.map(k => `<li><img src="${icon(k)}" alt="${FOODS[k].name}">${run.foods[k] > 1 ? `<b>${run.foods[k]}</b>` : ''}</li>`).join('')}</ul>` : ''}
      ${run.blends.length ? `<p class="mixline">${run.blends.map(b => BLENDS[b].name).join(' + ')}</p>` : ''}
      <dl class="sum">${line('합계', `${won(sum)}원`)}${line(sum > best ? '새 최고 기록' : '최고 기록', `${won(Math.max(best, sum))}원`)}</dl>
      <p class="why">${run.over.won ? '웨딩케이크를 다 먹어 치웠어요' : `${esc(run.cause || '곰팡이')} 때문에 상했어요`}</p>
      <div class="bars"></div><em class="${run.over.won ? 'ok' : ''}">${run.over.won ? '신선' : '폐기'}</em></article>
      <div class="two"><button class="go" data-i="0">한 판 더</button><button class="go plain" data-i="1">음식 바꾸기</button></div>`, i => on[i ?? 0]());
  }

  function cheer(id) {
    const b = BLENDS[id], ic = {hot: 'hot', sweet: 'cube', salt: 'sea', sour: 'lemon', umami: 'kelp'};
    shout.innerHTML = `<div class="blend" style="--a:${TASTES[b.of[0]].colour};--b:${TASTES[b.of[1]].colour}"><img src="${icon(ic[b.of[0]])}" alt=""><img src="${icon(ic[b.of[1]])}" alt=""><strong>${b.name}</strong><p>${b.line}</p></div>`;
    hud.classList.add('loud'); clearTimeout(cheer.t); cheer.t = setTimeout(() => { shout.innerHTML = ''; hud.classList.remove('loud'); }, 1950);
  }
  function call(text, sub = '') { shout.innerHTML = `<div class="call"><strong>${text}</strong>${sub ? `<p>${sub}</p>` : ''}</div>`; clearTimeout(cheer.t); cheer.t = setTimeout(() => { shout.innerHTML = ''; hud.classList.remove('loud'); }, 2400); }
  return {front, label, hint, show, close, pause, receipt, cheer, call, hud, menu, sheet, jump: E.jump, pauseButton: $('.pause', hud), forget: () => { for (const k in was) delete was[k]; }};
}
