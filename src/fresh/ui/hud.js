// What is on the screen while you run. Everything here reads the run and never changes it.
import {$, brush, does, figures, icon, pct, press, time, won} from './bits.js';
import {MOST, RELICS, VOWS, WAYS, onward} from '../rules/goods.js';
import {BOUGHT, OPENS, STAY, affords, askPrice, boxPrice, late, limit, mealPrice, need, starsNow} from '../rules/run.js';
import {LAST, TOWNS} from '../rules/towns.js';
import {NAMED} from '../rules/foes.js';
import {chills} from '../rules/chiefs.js';
import {left} from '../rules/lords.js';
import {chart} from '../view/map.js';
import {edge} from './edge.js';
import {face} from '../art.js';

export const PLACE = {jar: '보물 항아리', peddler: '봇짐장수', tavern: '주막', shrine: '서낭나무', grave: '옛 무덤', sotdae: '솟대', mortar: '돌절구', well: '우물', dolmen: '고인돌', pass: '고갯길', toad: '두꺼비', captive: '갇힌 사람', foxbead: '풀숲의 구슬', rollbook: '펼쳐진 명부'};
const HIGH = {jar: 74, peddler: 122, tavern: 128, shrine: 190, grave: 92, sotdae: 150, mortar: 92, well: 104, dolmen: 130, crocks: 60, pass: 150, toad: 84, captive: 118};
const LORD = {mite: '땅에서 지네가 나와요', thief: '땅속 나라 도둑이 나와요', drake: '강철이가 깨어나요'};
// What a place wants from you, in a line short enough to read at a run.
const asks = (run, p) => ({
  jar: () => p.first ? '공짜예요. 바로 앞에 서면 열려요' : `엽전 ${won(boxPrice(run))}닢`, peddler: () => `하나에 엽전 ${won(askPrice(run))}닢`, tavern: () => `국밥 엽전 ${won(mealPrice(run))}닢`, shrine: () => '곁에서 4초 빌면 소원 하나', grave: () => '깨워서 이기면 귀한 보물',
  sotdae: () => '언덕을 달려 내려와 뛰면 닿아요', mortar: () => '보물 하나를 찧어 바꿔요', well: () => '더 위험하고 더 벌어요', dolmen: () => run.t < OPENS ? `${Math.ceil((OPENS - run.t) / 10) * 10}초 뒤에 열려요` : LORD[TOWNS[run.town].lord],
  pass: () => `${TOWNS[run.town + 1].name}로 가는 길`, toad: () => run.cakes ? '인절미 하나를 줄까요?' : '인절미를 먹고 싶어 해요', captive: () => '곁에 서면 풀려나요',
})[p.kind]?.() ?? '';
const MOON = ['M0-9A9 9 0 1 1 0 9A7 9 0 1 0 0-9Z', 'M0-9A9 9 0 1 1 0 9Z', 'M0-9A9 9 0 1 1 0 9A9 9 0 1 1 0-9Z'], STAR = '<svg viewBox="-10 -10 20 20"><path d="M0-10Q1.6-1.6 10 0Q1.6 1.6 0 10Q-1.6 1.6-10 0Q-1.6-1.6 0-10Z"/></svg>';

export function openHud(art, hud, cut, onDeal) {
  hud.innerHTML = `
    <i class="learn"><b></b></i><i class="rim"></i>
    <div class="moonrise"><svg viewBox="0 0 88 54"><path class="path" d="M8 48A36 36 0 0 1 80 48" pathLength="100"/><path class="went" d="M8 48A36 36 0 0 1 80 48" pathLength="100"/><path class="stone" d="M38.4 8.4h11.2M40.6 9.4v5M47.4 9.4v5"/><circle class="lair" cx="80" cy="48" r="3.6"/><g><path/></g></svg><time class="fig"></time><small></small><span class="stars"></span></div>
    <div class="purse"><span class="tals"></span><span class="coin"><i></i><b>0</b></span><span class="spend" role="img" hidden>${cut('peddler', 24)}<b></b></span><span class="bag" hidden><img src="${icon('soup')}" alt="국밥"><b></b></span></div>
    <div class="chain" hidden><small>꼬리물기</small><b></b><span><i></i><em></em><u></u></span></div>
    <div class="tally" hidden><b class="fig"></b><small></small></div>
    <div class="boss" hidden><strong></strong><span class="bar"><i></i></span><span class="heads" hidden></span><em class="race" hidden></em></div><div class="found" aria-live="polite"></div>
    <svg class="pulse" viewBox="0 0 88 26"><path d="M6 6Q44 32 82 6"/><path class="lag" d="M6 6Q44 32 82 6" pathLength="100"/><path class="hp" d="M6 6Q44 32 82 6" pathLength="100"/></svg>
    <div class="tag" hidden><b></b><span></span><i></i></div>${'<div class="point" hidden></div>'.repeat(3)}
    <div class="chant" aria-hidden="true"></div><p class="hint" hidden></p><p class="say" aria-live="polite"></p>
    <button class="pause" aria-label="지도 크게 보며 쉬기"><canvas></canvas><span><i></i><i></i></span></button>
    <button class="waiting" hidden aria-label="기다리는 카드 고르기"><i></i><i></i><b></b><kbd>E</kbd><small>고르기</small></button>
    <button class="jump" tabindex="-1"><b>${brush('뛰기')}</b></button><div class="stick" hidden><i></i></div>`;
  const E = {lag: $('.pulse .lag', hud), race: $('.race', hud), found: $('.found', hud), learn: $('.learn b', hud), line: $('.learn', hud), rim: $('.rim', hud), moon: $('.moonrise', hud), went: $('.went', hud), lead: $('.moonrise g', hud), phase: $('.moonrise g path', hud), time: $('time', hud), name: $('.moonrise small', hud), stars: $('.stars', hud), tals: $('.tals', hud), purse: $('.coin', hud), coin: $('.coin b', hud), spend: $('.spend', hud), bag: $('.bag', hud), chain: $('.chain', hud), fill: $('.chain i', hud), over: $('.chain em', hud), odds: $('.chain b', hud), tally: $('.tally', hud), kills: $('.tally b', hud), rate: $('.tally small', hud), boss: $('.boss', hud), lord: $('.boss strong', hud), hurt: $('.bar i', hud), heads: $('.heads', hud), foot: $('.pulse', hud), hp: $('.hp', hud), tag: $('.tag', hud), points: [...hud.querySelectorAll('.point')], chant: $('.chant', hud), hint: $('.hint', hud), say: $('.say', hud), map: $('.pause canvas', hud), wait: $('.waiting', hud), left: $('.waiting b', hud), jump: $('.jump', hud), stick: $('.stick', hud)};
  press(E.wait, onDeal);
  let beat = 0, tagAt = null;
  const was = {};
  const set = (k, v, f) => { if (was[k] !== v) { was[k] = v; f(v); } };

  function label(run, stage, stick, bests) {
    const h = run.hero, last = run.town === LAST, z = stage.cam.zoom;
    set('level', run.level, () => { E.line.classList.remove('up'); void E.line.offsetWidth; E.line.classList.add('up'); });
    set('xp', Math.round(run.xp / need(run.level) * 200), v => { E.learn.style.transform = `scaleX(${v / 200})`; });
    // The moon climbs over eight minutes. After that the crowd only gets worse, and the time says so.
    set('town', run.town, v => { E.phase.setAttribute('d', MOON[v]); });
    figures(E.time, time(run.t));
    set('went', Math.min(100, Math.round(run.t / 4.8)), v => { const a = Math.PI * (1 - v / 100); E.went.style.strokeDashoffset = 100 - v; E.lead.setAttribute('transform', `translate(${(44 + Math.cos(a) * 36).toFixed(1)} ${(48 - Math.sin(a) * 36).toFixed(1)}) scale(.9)`); });
    set('dolmen', run.beaten || run.boss ? 'gone' : run.t >= OPENS ? 'open' : '', v => { E.moon.dataset.stone = v; });
    set('late', late(run) > 0, v => E.moon.classList.toggle('late', v));
    set('warn', !run.boss && (run.warned || run.won && run.nextChief - run.t < 10), v => E.moon.classList.toggle('warn', v));
    const owed = run.beaten && !last ? starsNow(run) : -1;
    // Three villages stand between you and the end, so the name of this one always comes with its place among them.
    set('name', run.town * 10 + owed, () => { E.name.innerHTML = owed < 0 ? `${TOWNS[run.town].name}<i class="way3" role="img" aria-label="고을 셋 가운데 ${run.town + 1}째">${TOWNS.map((_, i) => `<u class="${i < run.town ? 'been' : i === run.town ? 'here' : ''}"></u>`).join('')}</i>` : owed ? `지금 떠나면 별 ${owed}개` : '별은 없어요'; E.name.classList.toggle('owed', owed >= 0); });
    // Stars gathered on the way buy minutes in the last village, and go out one by one as those minutes are spent.
    const lit = last ? Math.max(0, Math.min(run.stars, Math.ceil((limit(run) - run.t) / BOUGHT))) : run.stars;
    set('stars', run.stars * 100 + lit, () => { E.stars.innerHTML = Array.from({length: run.stars}, (_, i) => `<i class="${i < lit ? '' : 'out'}">${STAR}</i>`).join(''); });
    set('tals', run.tals.map(t => t.id + t.gold).join(), () => { E.tals.innerHTML = run.tals.map((t, i) => `<i class="${t.gold ? 'gold' : ''}" style="--i:${run.tals.length - 1 - i}"><img src="${icon('tal-' + t.id)}" alt=""></i>`).join(''); });
    set('coin', run.coin, v => { E.coin.textContent = won(v); });
    // Three or more to be had from the peddler: his picture and how many, the same picture the arrow carries.
    set('spend', run.boss || !run.land.places.some(p => p.kind === 'peddler' && !p.gone) ? 0 : affords(run), n => { E.spend.hidden = n < 3; $('b', E.spend).textContent = `×${n}`; E.spend.setAttribute('aria-label', `봇짐장수에게서 보물 ${n}개를 살 수 있어요`); });
    set('rich', run.coin >= boxPrice(run) && run.land.places.some(p => p.kind === 'jar' && !p.used && !p.first), v => E.purse.classList.toggle('rich', v));
    set('bag', (run.meal ? 'm' : '') + (run.fed > 0 ? Math.ceil(run.fed) : ''), v => { E.bag.hidden = !v; E.bag.classList.toggle('full', run.meal); E.bag.lastElementChild.textContent = run.fed > 0 ? Math.ceil(run.fed) : ''; });
    const life = Math.max(0, h.hp / run.stat.hp);
    set('hp', Math.round(life * 100), v => { E.hp.style.strokeDasharray = E.lag.style.strokeDasharray = `${v} 200`; E.foot.classList.toggle('low', v < 30); E.rim.classList.toggle('low', v < 30); });
    // What seeps out of you without a blow has nothing else to show for it.
    if (beat % 5 === 0) set('drain', run.foes.some(f => chills(run, f)), v => E.foot.classList.toggle('drain', v));
    const [fx, fy] = stage.screen(h.x, h.y);
    E.foot.style.transform = `translate(${(fx - 44).toFixed(1)}px,${(fy + 30 * z).toFixed(1)}px)`;
    // How often one fallen ghost takes another, stacked in the colours of its ways. Past the notch the whole crowd goes.
    set('links', run.chain.all.toFixed(3) + Object.keys(run.chain.by).map(w => w + run.chain.by[w].toFixed(2)), () => {
      const {by, sum, all, fold} = run.chain;
      let at = 0;
      E.chain.hidden = !all;
      E.fill.style.background = `linear-gradient(90deg, ${Object.entries(by).map(([w, v]) => { const from = at; at += v / sum * 100; return `${WAYS[w].colour} ${from.toFixed(1)}% ${at.toFixed(1)}%`; }).join(',')})`;
      // Once full it starts again from the left, brighter, towards the next time it bursts.
      E.fill.style.width = pct(all / MOST);
      E.over.style.width = pct(onward(sum));
      E.odds.textContent = fold > 1 ? `×${fold}` : all >= MOST - 0.001 ? '가득' : pct(all);
      E.chain.classList.toggle('full', !!fold);
      E.chain.classList.remove('up'); void E.chain.offsetWidth; E.chain.classList.add('up');
    });
    if (run.tally.kills) { set('any', true, () => { E.tally.hidden = false; }); if (beat % 2 === 0) figures(E.kills, won(run.tally.kills)); } else set('any', false, () => { E.tally.hidden = true; });
    // The speed only shows while the crowd is losing, and turns gold past your best.
    const rate = Math.round(run.pace / 3), show = rate >= 12 && run.heat > 0.3;
    if (beat % 6 === 0 || !show) set('rate', show ? `1초에 ${rate}` : '', v => { E.rate.textContent = v; });
    set('ratetop', show && rate > (bests.rate || 0), v => { E.rate.classList.toggle('top', v); });
    lordBar(run);
    set('beat', h.air || h.chain ? h.chain : 0, v => { E.jump.firstElementChild.innerHTML = v > 1 ? `<small>연속</small>${v}` : brush('뛰기'); E.jump.dataset.beat = v; });
    set('ready', h.kind === 'dokkaebi' && h.vigor >= 1, v => { E.jump.classList.toggle('ready', v); });
    set('cards', run.queue.filter(m => m.kind === 'level').length, v => { E.wait.hidden = !v; E.left.textContent = v; E.wait.classList.toggle('many', v > 1); });
    place(run, stage);
    if (beat++ % 9 === 0) chart(E.map, run, art);
    points(run, stage);
    E.stick.hidden = stick.id === null;
    if (stick.id !== null) { E.stick.style.transform = `translate(${stick.x}px,${stick.y}px)`; E.stick.firstElementChild.style.transform = `translate(${stick.dx * 34}px,${stick.dy * 34}px)`; }
  }
  function lordBar(run) {
    const L = run.boss && !run.boss.dead ? run.boss : null;
    set('boss', L ? L.id : '', v => { hud.classList.toggle('lordly', !!v); E.boss.hidden = !v; if (v) { E.lord.innerHTML = brush(NAMED[v]); E.heads.hidden = v !== 'thief'; E.heads.innerHTML = v === 'thief' ? `<small>머리</small>${'<i></i>'.repeat(9)}` : ''; } });
    if (!L) return;
    // Three heads off within eight seconds stay off: how many so far, and how long is left for the rest.
    const off = L.id === 'thief' ? L.parts.filter(p => p.off && !p.gone) : [];
    set('race', off.length ? `${off.length}/3 ${Math.ceil(Math.min(...off.map(p => p.back)))}` : '', v => { E.race.hidden = !v; const [n, s] = v.split(' '); E.race.innerHTML = v ? `<b>${n}</b>${s}초 안에` : ''; });
    set('lord', Math.round(left(L) * 300), v => { E.hurt.style.transform = `scaleX(${v / 300})`; });
    // Nine heads, nine beads: what is left of each, what is growing back, and what is gone for good.
    if (L.id === 'thief') L.parts.forEach((p, i) => { if (!i) return; const v = p.gone ? 'gone' : p.off ? `off${Math.round((1 - p.back / 8) * 20)}` : `on${Math.round(p.hp / p.max * 20)}`; set('head' + i, v, () => { const el = E.heads.children[i]; if (!el) return; el.className = p.gone ? 'gone' : p.off ? 'off' : ''; el.style.setProperty('--v', p.off ? 1 - p.back / 8 : p.hp / p.max); }); });
  }
  // The nearest place says what it is and what it wants.
  function place(run, stage) {
    const n = run.near && run.near.d < run.near.p.r + 150 ? run.near.p : null;
    set('tag', !!n, v => { E.tag.hidden = !v; });
    tagAt = null;
    if (!n) return;
    const want = asks(run, n), short = n.kind === 'jar' && !n.first && run.coin < boxPrice(run) || n.kind === 'peddler' && run.coin < askPrice(run) || n.kind === 'tavern' && run.coin < mealPrice(run) || n.kind === 'dolmen' && run.t < OPENS || n.kind === 'toad' && !run.cakes;
    set('tagText', n.kind + want + short, () => {
      E.tag.firstElementChild.textContent = PLACE[n.kind];
      E.tag.children[1].textContent = want;
      E.tag.classList.toggle('short', short); E.tag.classList.toggle('able', !short && ['jar', 'peddler', 'tavern'].includes(n.kind));
      was.tagWide = E.tag.offsetWidth / 2 + 10; was.tagSide = 0;
    });
    const [x, y] = stage.screen(n.x, n.y), top = (HIGH[n.kind] || 90) * stage.cam.zoom, under = run.hero.y < n.y - 4;
    let foot = under;
    // Clear of what is at the top, which is deeper on a phone held up, and deeper still while something is being said there.
    const words = E.say.firstChild ? spoken : was.words, flat = stage.cam.h < 560, sky = flat ? 152 : stage.cam.w <= 700 ? 250 : 206, roof = words && !flat && words.y < stage.cam.h / 2 ? Math.max(sky, words.y + words.h + 64) : sky;
    let tx = Math.max(was.tagWide, Math.min(stage.cam.w - was.tagWide, x)), ty = under ? Math.min(stage.cam.h - 70, y + 20) : Math.max(roof, y - top);
    // Off the face of whoever is reading it, hop and all.
    const [hx, hy] = stage.screen(run.hero.x, run.hero.y), z = stage.cam.zoom, low = under ? ty + 52 : ty, wide = was.tagWide + 34 * z;
    if (Math.abs(tx - hx) < wide && low > hy - 128 * z && low - 52 < hy + 12) {
      // It keeps to the side it took. With no room on either, it goes below the feet.
      const go = s => hx + s * wide, fits = s => go(s) > was.tagWide && go(s) < stage.cam.w - was.tagWide, side = [was.tagSide, x >= hx ? 1 : -1, x >= hx ? -1 : 1].find(s => s && fits(s));
      if (side) { tx = go(side); was.tagSide = side; } else { ty = Math.min(stage.cam.h - 70, hy + 56 * z); foot = true; }
    }
    tagAt = {x: tx, y: ty + (foot ? 26 : -26), w: was.tagWide};
    // What the crowd shouts is gone in a second; until then the two are not written over each other.
    E.tag.style.opacity = E.chant.firstChild && tagAt.y > chant.top - 30 && tagAt.y < chant.top + 130 ? 0 : '';
    E.tag.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) translate(-50%,${foot ? 0 : -100}%)`;
    E.tag.lastElementChild.style.transform = `scaleX(${Math.min(1, (n.stay || 0) / (STAY[n.kind] || 1))})`;
  }
  // Where to go next: three arrows at the edge, white for somewhere new, gold for something you can buy, red for whoever is coming.
  function points(run, stage) {
    const h = run.hero, far = p => Math.hypot(p.x - h.x, p.y - h.y), first = list => list.reduce((a, b) => !a || far(b) < far(a) ? b : a, null);
    const open = run.land.places.filter(p => !p.used && !p.gone), want = [], add = (p, hue, pic) => { if (p && want.length < most && !want.some(w => w.p === p)) want.push({p, hue, pic: pic || p.kind}); };
    let most = 3;
    // A mask left lying is the best thing in the village, and it fell wherever the fight happened to end.
    add(run.treats.find(s => s.kind === 'mask'), 'mask', 'm/choraengi-0');
    if (run.boss && !run.boss.dead) add(run.boss, 'foe', `${run.boss.id}/0-0`);
    else {
      const chiefs = run.foes.filter(f => f.chief && !f.dead), lead = first(chiefs);
      // In a fight: whoever it is with, and one way out. While it takes aim its own mark on the ground points at it.
      if (lead) { most = want.length + (lead.state === 'aim' || lead.state === 'rush' ? 1 : 2); if (most > want.length + 1) for (const f of [lead, first(chiefs.filter(f => f !== lead))]) if (f) add(f, 'foe', f.quest || `${f.kind}/0-0`); }
      if (run.way2) add(run.way2, 'gate');
      const free = open.find(p => p.first);
      if (free) add(free, 'buy');
      else { if (run.coin >= boxPrice(run)) add(first(open.filter(p => p.kind === 'jar')), 'buy'); if (run.coin >= askPrice(run)) add(first(open.filter(p => p.kind === 'peddler')), 'buy'); }
      if (run.t > OPENS && !run.beaten) add(open.find(p => p.kind === 'dolmen'), 'foe');
      add(first(run.land.places.filter(p => !p.lit && !p.secret && p.kind !== 'dolmen')), 'new');
    }
    const taken = [], f = E.found, slip = f.firstChild && {y: f.offsetTop, h: f.offsetHeight, w: f.offsetLeft + f.offsetWidth};
    E.points.forEach((el, i) => {
      const it = want[i], w = stage.cam.w, hh = stage.cam.h;
      let show = !!it;
      if (it) {
        const [x, y] = stage.screen(it.p.x, it.p.y), top = w > 700 ? hh < 500 ? 110 : 112 : hud.classList.contains('coming') && hh > 700 ? 288 : 206;
        const inside = (x, y) => x > 0 && x < w && y > 60 && y < hh;
        // A lord is long: any of him in sight is enough.
        if (inside(x, y) || it.p.parts?.some(p => !p.gone && !p.off && inside(...stage.screen(p.x, p.y)))) show = false;
        else {
          const cx = w / 2, dx = x - cx, dy = y - hh / 2, {x: at, y: up} = edge(dx, dy, w, hh, {top, touch: document.body.classList.contains('touch'), card: !E.wait.hidden, words: [E.say.firstChild ? spoken : was.words, named], slip, taken});
          if (E.chant.firstChild && Math.abs(at - cx) < 150 && Math.abs(up - chant.top - 24) < 60) show = false;
          taken.push({x: at, y: up});
          // The sign in front of you matters more than an arrow to somewhere else.
          if (tagAt && Math.abs(at - tagAt.x) < tagAt.w + 28 && Math.abs(up - tagAt.y) < 52) show = false;
          el.style.transform = `translate(${at.toFixed(1)}px,${up.toFixed(1)}px) translate(-50%,-50%)`;
          el.style.setProperty('--a', `${Math.atan2(dy, dx)}rad`);
          set('point' + i, it.pic + it.hue, () => { el.className = `point ${it.hue}`; el.innerHTML = `${art.sheets.table.f[it.pic] ? cut(it.pic, 28) : `<img src="${face(it.pic)}" alt="">`}<b></b>`; });
        }
      }
      set('shown' + i, show, v => { el.hidden = !v; });
    });
  }
  const hint = text => set('hint', text, v => { E.hint.hidden = !v; E.hint.textContent = v || ''; was.words = v ? around(E.hint) : null; });
  // Where words stand for the time being, so that no arrow is put behind them. Turning the phone moves them.
  const around = el => { const b = el.getBoundingClientRect(); return {y: b.top + b.height / 2, w: b.width / 2, h: b.height / 2}; };
  let named = null, sign = null, spoken = null;
  const beside = el => { sign = el; named = el && {y: el.offsetTop + el.offsetHeight / 2, w: el.offsetWidth / 2, h: el.offsetHeight / 2}; };
  addEventListener('resize', () => { beside(sign); delete was.hint; if (E.say.firstChild) spoken = around(E.say.firstChild); });
  // What a plain word says. When it may is settled in turns.js.
  const word = text => { E.say.innerHTML = text && `<span>${text}</span>`; if (text) spoken = around(E.say.firstChild); };
  // What came out of a jar while you ran on: it slides in at the side and is gone again by itself.
  const found = (run, m) => note(m.id, WAYS[RELICS[m.id].way].colour, `${RELICS[m.id].name}${run.relics[m.id] > 1 ? ` ×${run.relics[m.id]}` : ''}`, does(m.id));
  const tied = (level, id, show) => note('vow-' + id, VOWS[id].colour, `${level}단계`, `${VOWS[id].line} ${show}`);
  function note(pic, colour, name, line) {
    const el = document.createElement('p');
    el.style.setProperty('--c', colour);
    el.innerHTML = `<img src="${icon(pic)}" alt=""><span><b>${name}</b>${line}</span>`;
    while (E.found.children.length > (innerWidth > 700 ? 2 : 1)) E.found.firstChild.remove();
    // It waits its turn while the name of a place or a lord is up, so its time is counted by its own slide.
    el.onanimationend = () => el.remove();
    E.found.append(el);
  }
  // What the crowd shouts between beats.
  function chant(word, big) { if (hud.matches('.loud, .coming')) return; chant.top = E.chant.offsetTop; const side = chant.side = -(chant.side || 1); E.chant.innerHTML = `<b class="${big ? 'big' : ''}" style="--x:${side * (big ? 0 : 26)}%;--r:${side * (big ? 3 : 9)}deg">${brush(word)}</b>`; clearTimeout(chant.t); chant.t = setTimeout(() => { E.chant.innerHTML = ''; }, 1200); }
  return {label, hint, beside, busy: () => !!tagAt || hud.matches('.loud, .coming, .named'), word, chant, found, tied, jump: E.jump, onPause: act => press($('.pause', hud), act), forget: () => { for (const k in was) delete was[k]; E.chant.innerHTML = E.found.innerHTML = ''; }};
}
