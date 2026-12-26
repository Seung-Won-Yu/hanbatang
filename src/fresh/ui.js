// Everything made of paper: the folding screen in front, the strip at the top, cards, the notice at the end.
import {brush, icon, portrait} from './art.js';
import {ARMS, GRADES, HUES, PAIRS, RELICS, SKILLS, SOAK} from './rules/goods.js';
import {HEROES} from './rules/heroes.js';
import {NIGHT, RUN, STAY, bill, boxPrice, need} from './rules/run.js';
import {PAINTED} from './screen.js';

const $ = (s, r = document) => r.querySelector(s);
const FIRST = {dokkaebi: ['club', '방망이'], haetae: ['scale', '돌비늘'], rabbit: ['ricecake', '찹쌀떡'], sangmo: ['streamer', '상모 띠']};
const PLACE = {jar: '보물 항아리', peddler: '봇짐장수', shrine: '서낭나무', mortar: '돌절구', well: '우물', dolmen: '고인돌'};
const ASK = {peddler: '보물을 골라 사요', shrine: '곁에서 5초 빌면 기운 하나', mortar: '같은 보물 둘을 빻아요', well: '더 위험하고 더 벌어요', dolmen: '열면 강철이가 나와요'};
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const won = n => Math.round(n).toLocaleString('ko-KR');
// The night is measured towards the hour of the ox, when ghosts are at their worst.
export const clock = t => { const s = Math.ceil(Math.abs(NIGHT - t)); return `${t > NIGHT ? '+' : ''}${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; };
const tone = k => k ? HUES[k].colour : '#b9ab8c';

const hue = k => k ? `<i class="hue" style="--c:${HUES[k].colour}">${HUES[k].name}</i>` : '';
const facts = rows => rows.length ? `<dl class="facts">${rows.map(([a, b, c]) => `<div><dt>${a}</dt><dd>${b === '' ? '' : `<s>${b}</s>`}<b>${c}</b></dd></div>`).join('')}</dl>` : '';

export function paper(art) {
  const menu = $('#menu'), hud = $('#hud'), sheet = $('#sheet'), shout = $('#shout');
  let picked = 0;
  // A picture cut from the table sheet, for places that have no icon of their own.
  const cut = (name, px) => { const s = art.sheets.table, f = s.f[name], k = px / Math.max(f[2], f[3]); return `<i class="cut" style="width:${f[2] * k}px;height:${f[3] * k}px;background:url(art/fresh/table.webp) ${-f[0] * k}px ${-f[1] * k}px/${s.w * k}px ${s.h * k}px"></i>`; };

  // ---- choosing a hero
  menu.innerHTML = `
    <header><h1 class="title">${brush('한바탕')}<i class="stamp">놀이패</i></h1><button class="sound" data-do="mute"></button></header>
    <div class="screen" role="radiogroup" aria-label="주인공 고르기">${Object.keys(HEROES).map(k => `<button class="fold ${k}" role="radio" data-hero="${k}" aria-label="${HEROES[k].kin} ${HEROES[k].name}">${PAINTED[k]}<span class="down" aria-hidden="true">${[...HEROES[k].name].map(brush).join('')}</span><img src="${portrait(k)}" alt=""></button>`).join('')}</div>
    <section class="label" aria-live="polite"></section>
    <button class="go" data-do="go">${brush('한바탕 놀기')}</button>`;
  let asked = {};
  menu.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.hero) asked.hero(b.dataset.hero); else asked[b.dataset.do]?.(); };
  function front(save, on) {
    const id = save.hero, h = HEROES[id], best = save.best[id];
    asked = on;
    menu.hidden = false;
    $('meta[name=theme-color]').content = '#16202c';
    $('.sound', menu).textContent = `소리 ${save.mute ? '꺼짐' : '켜짐'}`;
    $('.sound', menu).setAttribute('aria-pressed', !save.mute);
    for (const b of menu.querySelectorAll('.fold')) { b.setAttribute('aria-checked', b.dataset.hero === id); b.tabIndex = b.dataset.hero === id ? 0 : -1; }
    $('.label', menu).innerHTML = `
      <h2><small>${h.kin} ${h.name}</small>${h.habit}</h2>
      <p>${h.line}</p>
      <dl class="facts"><div><dt>기운</dt><dd><b>${h.hp}</b></dd></div><div><dt>빠르기</dt><dd><b>${Math.round(h.speed * 100)}%</b></dd></div><div><dt>첫 무기</dt><dd><img src="${icon(FIRST[id][0])}" alt=""><b>${FIRST[id][1]}</b></dd></div><div><dt>최고 기록</dt><dd><b>${best ? won(best) + '냥' : '없음'}</b></dd></div></dl>`;
  }

  // ---- while running
  hud.innerHTML = `
    <div class="strip"><span class="lv">1</span><span class="till"><small>축시까지</small><time>7:00</time></span><span class="coin"><i></i><b>0</b></span><div class="xp"><i></i></div></div>
    <div class="life"><i></i><b>100</b></div><div class="joy">${brush('흥')}<i><u></u></i></div><div class="hues"></div><div class="boss" hidden>${brush('강철이')}<i></i><i></i><i></i></div>
    <div class="tag" hidden><b></b><span></span><i></i></div><div class="point" hidden></div><div class="point" hidden></div>
    <div class="chant" aria-hidden="true"></div><p class="hint" hidden></p>
    <button class="pause" aria-label="잠깐 멈추기"><i></i><i></i></button><button class="jump" tabindex="-1"><b>${brush('뛰기')}</b></button><div class="stick" hidden><i></i></div>`;
  const E = {strip: $('.strip', hud), lv: $('.lv', hud), time: $('time', hud), till: $('.till small', hud), coin: $('.coin b', hud), xp: $('.xp i', hud), life: $('.life', hud), bar: $('.life i', hud), hp: $('.life b', hud), joy: $('.joy', hud), cheer: $('.joy u', hud), hues: $('.hues', hud), chant: $('.chant', hud), boss: $('.boss', hud), tag: $('.tag', hud), points: [...hud.querySelectorAll('.point')], hint: $('.hint', hud), jump: $('.jump', hud), stick: $('.stick', hud)};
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
    set('joy', Math.round(run.joy * 50), v => { E.cheer.style.clipPath = `inset(0 ${100 - v * 2}% 0 0)`; E.joy.classList.toggle('full', v >= 48); });
    set('hues', JSON.stringify(run.hues) + run.pairs, () => { E.hues.innerHTML = Object.keys(HUES).filter(k => run.hues[k]).map(k => `<i style="--c:${HUES[k].colour}" class="${run.hues[k] >= SOAK ? 'full' : ''}" aria-label="${HUES[k].name} ${run.hues[k]}"><u>${HUES[k].name}</u>${run.hues[k] >= SOAK ? '' : [0, 1, 2].map(i => `<b class="${run.hues[k] > i ? 'on' : ''}"></b>`).join('')}</i>`).join('') + run.pairs.map(p => `<em>${PAIRS[p].tag}</em>`).join(''); });
    const c = run.boss && !run.boss.dead ? run.boss : null;
    set('boss', !!c, v => { E.boss.hidden = !v; });
    if (c) set('coil', c.tier + ':' + Math.round(c.hp / c.max * 100), () => E.boss.querySelectorAll('i').forEach((el, i) => el.style.setProperty('--v', i + 1 < c.tier ? 1 : i + 1 === c.tier ? Math.max(0, c.hp / c.max) : 0)));
    set('beat', h.air || h.chain ? h.chain : 0, v => { E.jump.firstElementChild.innerHTML = v > 1 ? `×${v}` : brush('뛰기'); E.jump.dataset.beat = v; });
    // The nearest place says what it is and what it wants.
    const n = run.near && run.near.d < run.near.p.r + 150 ? run.near.p : null;
    set('tag', !!n, v => { E.tag.hidden = !v; });
    if (n) {
      const price = boxPrice(run), short = n.kind === 'jar' && !n.first && run.coin < price;
      set('tagText', n.kind + (n.kind === 'jar' ? n.first ? 'f' : price + short : ''), () => {
        E.tag.firstElementChild.textContent = PLACE[n.kind];
        E.tag.children[1].textContent = n.kind === 'jar' ? n.first ? '공짜' : `엽전 ${price}닢` : ASK[n.kind];
        E.tag.classList.toggle('short', short);
        was.tagWide = E.tag.offsetWidth / 2 + 10;
      });
      const [x, y] = stage.screen(n.x, n.y), top = {jar: 74, peddler: 122, shrine: 190, mortar: 92, well: 104, dolmen: 130}[n.kind] * stage.cam.zoom;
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
    if (run.boss && !run.boss.dead) want.push({x: run.boss.x, y: run.boss.y, kind: 'dolmen'});
    const first = near('jar', p => p.first);
    if (run.boss) { /* nothing else matters now */ }
    else if (first) want.push(first);
    else { const p = run.coin >= boxPrice(run) && near('jar'); if (p) want.push(p); if (run.coin >= 34 && want.length < 2) { const v = near('peddler'); if (v) want.push(v); } }
    if (!run.boss && run.t > 200 && want.length < 2) { const c = near('dolmen'); if (c) want.push(c); }
    if (!run.boss && want.length < 2 && Object.values(run.hues).includes(SOAK - 1)) { const p = near('shrine'); if (p) want.push(p); }
    E.points.forEach((el, i) => {
      const p = want[i], w = stage.cam.w, hh = stage.cam.h;
      let show = !!p;
      if (p) {
        const [x, y] = stage.screen(p.x, p.y), m = 40, wide = w > 700, top = (wide ? 104 : 196) + (run.boss ? 62 : 0), low = 40;
        if (x > 0 && x < w && y > 90 && y < hh) show = false;
        else {
          const cx = w / 2, cy = hh / 2, dx = x - cx, dy = y - cy, k = Math.min((cx - m) / Math.abs(dx || 1), (dy < 0 ? cy - top : cy - low) / Math.abs(dy || 1)), at = cx + dx * k;
          el.style.transform = `translate(${at.toFixed(1)}px,${(wide && at < 380 ? Math.max(154, cy + dy * k) : cy + dy * k).toFixed(1)}px) translate(-50%,-50%)`;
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
      <button class="card g${o.grade ? GRADES.indexOf(o.grade) : 0}${o.kind === 'grow' ? ' grown' : ''}" data-i="${i}" style="--c:${o.hue ? HUES[o.hue].colour : '#b9ab8c'};--d:${i * 55}ms">
        <span class="pic"><img src="${icon(o.id)}" alt=""></span>
        <span class="txt"><small>${o.tag}${hue(o.hue)}</small><strong>${brush(o.name)}</strong>${o.rows.length ? facts(o.rows) : `<p>${o.line}</p>`}</span>
        ${o.grade && o.grade.mul > 1 ? `<em class="stamp">${o.kind === 'grow' ? '진화' : o.grade.name}</em>` : ''}<kbd>${i + 1}</kbd></button>`).join('')}</div>`, pick);
    else if (m.kind === 'box') {
      const f = RELICS[m.id], n = run.relics[m.id], t = f.hue && run.hues[f.hue];
      open('box', `<span class="lotus" style="--c:${tone(f.hue)}"><img src="${icon(m.id)}" alt=""></span><article><small>${m.from ? '돌절구에서' : '보물 항아리에서'}${hue(f.hue)}</small><strong>${brush(f.name)}${n > 1 ? `<i>×${n}</i>` : ''}</strong><p>${f.line(n)}</p>${f.hue ? `<div class="soak" style="--c:${HUES[f.hue].colour}">${[1, 2, 3].map(i => `<b class="${t >= i ? 'on' : ''}"></b>`).join('')}<span>${t >= SOAK ? HUES[f.hue].soak : `${HUES[f.hue].name} ${SOAK - t}개 더`}</span></div>` : ''}${f.grade ? `<em class="stamp">${GRADES[f.grade + 1].name}</em>` : ''}</article><button class="go" data-i="x">${brush('챙기기')}</button>`, pick);
    } else if (m.kind === 'peddler') open('list', `<h2>${brush('봇짐장수')}<span>엽전 ${run.coin}닢</span></h2><div class="rows">${m.options.map((o, i) => row(run, o.id, i, o.sold ? '팔림' : `${o.price}닢`, o.sold || run.coin < o.price)).join('')}</div><button class="go" data-i="x">그만 볼래요</button>`, pick);
    else if (m.kind === 'shrine') open('list', `<h2>${brush('서낭나무')}<span>다섯 기운 가운데 하나를 빌어요</span></h2><div class="rows five">${m.options.map((o, i) => { const T = HUES[o.id], n = run.hues[o.id]; return `<button class="row" data-i="${i}" style="--c:${T.colour}"><span class="cloth"></span><span class="txt"><strong>${T.name}</strong><p>${T.soak}</p></span><span class="soak">${[1, 2, 3].map(k => `<b class="${n >= k ? 'on' : n + 1 === k ? 'next' : ''}"></b>`).join('')}</span></button>`; }).join('')}</div>`, pick);
    else if (m.kind === 'mortar') open('list', `<h2>${brush('돌절구')}<span>둘을 빻아 한 단계 귀한 보물로</span></h2><div class="rows">${m.options.map((o, i) => row(run, o.id, i, `${run.relics[o.id]}개 있음`)).join('')}</div><button class="go" data-i="x">그만둘래요</button>`, pick);
    else if (m.kind === 'well') open('list well', `<h2>${brush('우물')}<span>들여다볼까요?</span></h2>${cut('well', 170)}${facts([['귀신', '', '더 많고 단단해져요'], ['엽전', '', '+25%'], ['구슬 경험치', '', '+25%']])}<div class="two"><button class="go" data-i="0">들여다보기</button><button class="go plain" data-i="x">그냥 갈래요</button></div>`, pick);
  }
  const row = (run, id, i, price, off) => { const f = RELICS[id], n = run.relics[id] || 0; return `<button class="row" data-i="${i}" ${off ? 'disabled' : ''} style="--c:${tone(f.hue)}"><span class="pic"><img src="${icon(id)}" alt=""></span><span class="txt"><small>${hue(f.hue)}</small><strong>${f.name}</strong><p>${f.line(n + 1)}</p></span><b class="price">${price}</b></button>`; };

  function pause(run, save, on) {
    const own = Object.keys(run.relics).filter(k => run.relics[k]);
    open('list hold', `<h2>${brush('잠깐 쉬어요')}<span>${run.t > NIGHT ? '축시' : '축시까지'} ${clock(run.t)}</span></h2>
      <div class="two small"><button class="go plain" data-i="2">소리 ${save.mute ? '켜기' : '끄기'}</button><button class="go plain" data-i="3">흔들림 ${save.still ? '켜기' : '줄이기'}</button></div>
      <h3>무기</h3><ul class="kit">${run.arms.map(a => `<li><img src="${icon(a.id)}" alt=""><b>${a.name}</b><span>${a.big ? '다 컸어요' : `${a.lv}단계`}</span></li>`).join('')}</ul>
      ${run.skills.length ? `<h3>재주</h3><ul class="kit">${run.skills.map(r => `<li><img src="${icon(r.id)}" alt=""><b>${SKILLS[r.id].name}</b><span>+${SKILLS[r.id].unit === '%' ? Math.round(r.add * 100) + '%' : Math.round(r.add * 10) / 10}</span></li>`).join('')}</ul>` : ''}
      <h3>보물</h3>${own.length ? `<ul class="kit">${own.map(k => `<li><img src="${icon(k)}" alt=""><b>${RELICS[k].name}</b><span>×${run.relics[k]}</span></li>`).join('')}</ul>` : '<p class="none">보물 항아리를 열면 여기에 담겨요.</p>'}
      <h3>상생</h3><ul class="mix">${Object.entries(PAIRS).map(([k, b]) => `<li class="${run.pairs.includes(k) ? 'on' : ''}"><b>${b.name}</b><span>${b.of.map(t => `${HUES[t].name} ${Math.min(SOAK, run.hues[t])}/${SOAK}`).join(' · ')}</span><p>${b.line}</p></li>`).join('')}</ul>
      <div class="two last"><button class="go" data-i="0">계속하기</button><button class="go plain" data-i="1">그만하기</button></div>`, i => on[i ?? 0]());
    sheet.scrollTop = 0;
  }

  function receipt(run, save, best, on) {
    const t = run.tally, own = Object.keys(run.relics).filter(k => run.relics[k]), sum = bill(run), top = Object.entries(t.dmg).sort((a, b) => b[1] - a[1])[0];
    const NAME = {burst: '신명', lasso: '상모 조이기', ram: '들이받기', stomp: '밟기', burn: '불', spring: '금생수', clod: '화생토', sprout: '수생목', coins: '엽전', rocket: '신기전', tteok: '떡메', shard: '돌조각'};
    const line = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`;
    const mine = {dokkaebi: ['땅을 친 횟수', `${won(t.bursts)}번`], haetae: ['가장 세게 때린 것', NAME[top?.[0]] || run.arms.find(a => a.id === top?.[0])?.name || '없음'], rabbit: ['공중에서 잡은 귀신', `${won(t.air)}마리`], sangmo: ['조인 횟수', `${won(t.bursts)}번`]}[run.hero.kind];
    open('bill', `<article class="notice"><header>${brush('방')}<span>${HEROES[run.hero.kind].kin} ${HEROES[run.hero.kind].name}</span></header>
      <p class="why">${run.over.won ? '강철이를 잡아 온 마을에 비가 내려요' : `${esc(run.cause || '귀신')} 때문에 쓰러졌어요`}</p>
      <dl>${line('쫓아낸 귀신', `${won(t.kills)}마리`)}${line('버틴 시간', `${Math.floor(run.t / 60)}분 ${Math.floor(run.t % 60)}초`)}${t.joyed >= 1 ? line('한바탕 논 시간', `${Math.round(t.joyed)}초`) : ''}${line(...mine)}${line('가장 빨랐을 때', `걷기의 ${(t.top / RUN).toFixed(1)}배`)}</dl>
      <ul>${run.arms.map(a => `<li class="arm"><img src="${icon(a.id)}" alt="${a.name}"><b>${a.big ? '진화' : a.lv}</b></li>`).join('')}${own.map(k => `<li><img src="${icon(k)}" alt="${RELICS[k].name}">${run.relics[k] > 1 ? `<b>${run.relics[k]}</b>` : ''}</li>`).join('')}</ul>
      ${run.pairs.length ? `<p class="mixline">${run.pairs.map(p => brush(PAIRS[p].name)).join('')}</p>` : ''}
      <dl class="sum">${line('놀이 삯', `${won(sum)}냥`)}${line(sum > best ? '새 기록이에요' : '최고 기록', sum > best && !best ? '첫 판' : `${sum > best ? '지난 최고 ' : ''}${won(best)}냥`)}</dl>
      <em class="stamp big ${run.over.won ? 'ok' : ''}">${brush(run.over.won ? '장 원' : '낙 방')}</em></article>
      <div class="two"><button class="go" data-i="0">${brush('한 판 더')}</button><button class="go plain" data-i="1">주인공 바꾸기</button></div>`, i => on[i ?? 0]());
  }

  const quiet = ms => { clearTimeout(quiet.t); quiet.t = setTimeout(() => { shout.innerHTML = ''; hud.classList.remove('loud'); }, ms); };
  // Two colours meeting, or a weapon coming into its last form: a banner across the screen.
  function banner(a, b, left, right, name, line) {
    shout.innerHTML = `<div class="banner" style="--a:${a};--b:${b}"><img src="${icon(left)}" alt=""><img src="${icon(right)}" alt=""><strong>${brush(name)}</strong><p>${line}</p></div>`;
    hud.classList.add('loud'); quiet(1950);
  }
  function cheer(id) { const p = PAIRS[id], ic = {red: 'flint', gold: 'sandals', white: 'dagger', blue: 'peach', black: 'inkstone'}; banner(HUES[p.of[0]].colour, HUES[p.of[1]].colour, ic[p.of[0]], ic[p.of[1]], p.name, p.line); }
  function grow(arm) { const c = HUES[arm.hue].colour; banner(c, '#17110e', arm.id, arm.id, arm.name, arm.line); }
  function call(text, sub = '') { shout.innerHTML = `<div class="call"><strong>${brush(text)}</strong>${sub ? `<p>${sub}</p>` : ''}</div>`; quiet(2400); }
  // What the crowd shouts between beats.
  function chant(word, big) { const side = chant.side = -(chant.side || 1); E.chant.innerHTML = `<b class="${big ? 'big' : ''}" style="--x:${side * (big ? 0 : 26)}%;--r:${side * (big ? 3 : 9)}deg">${brush(word)}</b>`; }
  return {front, label, hint, show, close, pause, receipt, cheer, grow, call, chant, hud, menu, sheet, jump: E.jump, pauseButton: $('.pause', hud), forget: () => { for (const k in was) delete was[k]; E.chant.innerHTML = ''; }};
}
