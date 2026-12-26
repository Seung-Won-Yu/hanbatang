import {loadArt, loadHero, icon} from './art.js';
import {openStage} from './view/stage.js';
import {paper} from './ui.js';
import {listen} from './input.js';
import {hear, mute, rest, scene, wake} from './sound.js';
import {load, save} from './save.js';
import {banish, choose, deal, finish, late, newRun, redraw, step, OPENS, STEP} from './rules/run.js';
import {about, freeze, thaw} from './rules/keep.js';
import {isOpen, settle, terms} from './rules/ledger.js';
import {CHIEFS, TOWNS, ZONES} from './rules/towns.js';
import {NAMED} from './rules/foes.js';
import {HEROES} from './rules/heroes.js';
import {RELICS} from './rules/goods.js';
import {TALS} from './rules/masks.js';

const kept = load(), art = await loadArt(kept.hero), stage = openStage(document.querySelector('#stage'), art), ui = paper(art, () => callCard()), input = listen(document.querySelector('#pad'), ui.jump);
const touch = matchMedia('(pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let run = null, playing = false, held = false, acc = 0, last = 0, freezing = 0, slow = 0, slowTo = 1, wait = 0, filed = 0, before = 0, seen = null;
document.body.classList.toggle('touch', touch);
const suit = () => { mute(kept.mute); stage.still(kept.still || calm, kept.dim || calm); document.body.classList.toggle('big', kept.big); };
suit();

// ---- the yard
const front = () => ui.front(kept, yardDo, about(kept.half));
function menu() {
  playing = false; input.on = false; input.clear();
  ui.close(); ui.hud.hidden = true;
  scene('menu');
  front();
}
const pickHero = id => { wake(); hear('tick'); kept.hero = id; save(kept); front(); loadHero(id); };
const shutPaper = () => { ui.close(); document.querySelector(`[data-hero=${kept.hero}]`).focus({preventScroll: true}); };
const FLIPS = ['mute', 'still', 'dim', 'big'];
const knob = i => {
  if (i === null) return shutPaper();
  kept[FLIPS[i]] = !kept[FLIPS[i]]; wake(); suit(); save(kept); ui.knobs(kept, knob);
  ui.sheet.querySelector(`[data-i="${i}"]`).focus({preventScroll: true});
};
const reads = what => () => { hear('tick'); kept.news[what] = 0; save(kept); front(); ui[what](kept, shutPaper); };
const climb = d => () => { hear('tick'); kept.climb += d; save(kept); front(); };
// Off they run, and the hills are there before the feet have left the screen.
async function leave(half) {
  if (ui.menu.classList.contains('leave')) return;
  wake(); hear('jump'); ui.leave();
  await Promise.all([loadHero(kept.hero), new Promise(ok => setTimeout(ok, calm ? 0 : 430))]);
  start(half);
}
const yardDo = {
  hero: pickHero, ledger: reads('ledger'), hoard: reads('hoard'), easier: climb(-1), harder: climb(1),
  about: () => { hear('tick'); ui.about(kept, shutPaper); },
  knobs: () => { hear('tick'); ui.knobs(kept, knob); },
  ring: () => { wake(); hear('block'); },
  poke: () => { wake(); hear('hop', 1); },
  no: () => { wake(); hear('no'); },
  go: () => leave(kept.half?.hero.kind === kept.hero ? kept.half : null),
  other: () => { if (kept.half?.hero.kind === kept.hero) return leave(null); kept.hero = kept.half.hero.kind; save(kept); front(); leave(kept.half); },
};
addEventListener('keydown', e => {
  if (ui.menu.hidden || !ui.sheet.hidden || e.metaKey || e.ctrlKey || e.altKey) return;
  const d = {ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1}[e.code], all = Object.keys(HEROES).filter(k => isOpen(kept.book, 'hero', k));
  if (d) { e.preventDefault(); const id = all[(all.indexOf(kept.hero) + d + all.length) % all.length]; pickHero(id); document.querySelector(`[data-hero=${id}]`).focus({preventScroll: true}); }
  else if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat && !document.activeElement?.closest('button')) { e.preventDefault(); yardDo.go(); }
});

// ---- a night
async function start(half) {
  wake();
  hear('pick');
  await loadHero(kept.hero);
  run = half && thaw(half) || newRun({hero: kept.hero, seed: (Math.random() * 2 ** 31) | 0, pass: Math.min(kept.climb, kept.pass, 5), ...terms(kept.book)});
  before = kept.most[kept.hero] || 0; filed = run.clock;
  seen = {moved: 0, hops: 0, slid: 0, heat: 0, chant: 0, chain: 0};
  stage.lay(run);
  ui.forget(); ui.close(); ui.hush(); ui.menu.hidden = true; ui.hud.hidden = false;
  document.body.classList.remove('arrive'); void document.body.offsetWidth; document.body.classList.add('arrive');
  document.querySelector('meta[name=theme-color]').content = '#0c1a20';
  playing = true; held = false; freezing = slow = acc = wait = 0; shown = null;
  input.clear(); input.on = true;
  document.activeElement?.blur();
  if (half) pause();
}
// Everything worth keeping goes into the book as the night goes, so a phone that dies loses a few seconds and nothing else.
function file(done) {
  const n = run.tally.kills;
  kept.news.ledger += settle(kept.book, run, {last: done, night: kept.nights + 1}).length;
  for (const [id, n] of Object.entries(run.relics)) if (n) { if (!kept.seen[id]) kept.news.hoard++; kept.seen[id] = Math.max(kept.seen[id] || 0, n); }
  kept.most[run.hero.kind] = Math.max(kept.most[run.hero.kind] || 0, n);
  kept.rate = Math.max(kept.rate, run.tally.fastest);
  kept.half = done ? null : freeze(run);
  if (done) kept.nights++;
  filed = run.clock;
  save(kept);
}
function pause() {
  if (!playing || held || run.menu || run.over) return;
  held = true; input.on = false; input.clear();
  file(false);
  const again = () => { suit(); save(kept); ui.pause(run, kept, on); };
  const on = [
    () => { ui.close(); held = false; input.on = true; },
    // Going home after winning ends the night; going home before that only puts it away.
    () => { held = false; if (run.won && run.stay) { ui.close(); finish(run); } else menu(); },
    () => { kept.mute = !kept.mute; again(); }, () => { kept.still = !kept.still; again(); },
  ];
  ui.pause(run, kept, on);
}
ui.pauseButton.addEventListener('click', pause);
function callCard() { if (playing && !held && !run.menu && !run.over) deal(run); }
addEventListener('keydown', e => {
  if (e.code === 'KeyE' && !e.repeat) return callCard();
  if (e.code !== 'Escape' && e.code !== 'KeyP') return;
  if (held) ui.sheet.querySelector('[data-i="0"]')?.click(); else if (!ui.menu.hidden && !ui.sheet.hidden) shutPaper(); else pause();
});
document.addEventListener('visibilitychange', () => { rest(document.hidden); if (document.hidden) { if (playing && run.menu && !run.over) file(false); pause(); } });
addEventListener('pagehide', () => { if (playing && !run.over) file(false); });
addEventListener('resize', () => stage.size());
document.addEventListener('contextmenu', e => { if (playing) e.preventDefault(); });
document.addEventListener('gesturestart', e => e.preventDefault());

// ---- what the night says back
const buzz = ms => { if (!kept.still) navigator.vibrate?.(ms); };
const stop = s => { freezing = Math.max(freezing, s); }, drag = (s, to) => { slow = s; slowTo = to; };
const SIGN = {mite: '붉은 줄이 차기 전에 비켜요', thief: '8초 안에 머리 셋을 베어야 다시 안 붙어요', drake: '똬리가 셋이에요. 하나씩 풀어요'};
const TURN = {mite: ['붉은 불을 뿜어요. 부채꼴 밖으로 나가요', '붉은 불을 뿜어요. 부채꼴 밖으로 나가요'], drake: ['지나는 자리가 타올라요', '하늘로 날아올라요. 땅에 비친 그늘을 봐요']};
const HABIT = {brute: '줄이 차는 순간 비켜요. 돌에 박으면 어지러워해요', gloom: '빛이 닿으면 작아져요. 초롱 곁에서 싸워요', bulga: '쇠를 먹고 자라요. 부채꼴 밖으로 나가요', yagwang: '엽전을 훔쳐 달아나요. 쫓아가면 다 돌려받아요'};
const MEET = {fox: '구미호가 구슬을 되찾으러 와요', reaper: '명부를 펼치자 저승사자가 와요'}, FRIEND = {toad: '두꺼비가 독을 막아 주기로 했어요', captive: '풀려난 이가 두목 앞에서 돕기로 했어요'};
function answer(events) {
  let fallen = 0;
  for (const e of events) switch (e.t) {
    case 'hit': hear(e.crit ? 'crit' : 'hit'); break;
    case 'fall': if (e.stone) hear('crack'); else fallen++; break;
    case 'hop': hear('hop', e.chain); seen.hops++; break;
    case 'box': case 'open': hear('open'); break;
    case 'heal': case 'scoop': case 'freeze': hear('heal'); break;
    case 'lamp': hear('lamp'); if (e.fast) { buzz(12); if (!kept.learned.fast) { kept.learned.fast = 1; save(kept); } } break;
    case 'crock': hear('crock'); buzz(8); break;
    case 'meal': hear('heal'); hear('pick'); if (e.id === 'gulp') ui.say('국밥 한 그릇으로 기운을 되찾았어요'); break;
    case 'firework': hear('thump'); hear('blast'); buzz(45); stop(0.05); break;
    case 'hush': hear('gong'); ui.say('부적을 붙였어요. 귀신이 5초 동안 멈춰요'); break;
    case 'grave': hear('slam'); hear('crack'); buzz(40); ui.say('무덤 임자가 깨어났어요. 잡으면 귀한 보물이 나와요'); break;
    case 'zone': hear('ground'); ui.enter(ZONES[e.id].name, ZONES[e.id].line); break;
    case 'wound': hear('wound'); buzz(35); stop(0.05); break;
    case 'lasso': hear('lasso'); if (e.n) { stop(Math.min(0.09, 0.03 + e.n * 0.006)); buzz(18); } break;
    case 'blast': if (e.kind === 'thump') { hear('thump'); stop(0.07); buzz(45); } else hear({puff: 'puff', drum: 'drum', bell: 'bell', foxfire: 'foxfire', boulder: 'boulder'}[e.kind] || 'blast'); break;
    case 'slam': case 'crash': case 'squeeze': case 'blow': case 'bite': hear(e.t); buzz(40); break;
    // leaders and lords
    case 'aim': hear('warn'); break;
    case 'omen': hear('omen'); ui.say('대장이 오고 있어요'); break;
    case 'chief': hear('chief'); buzz(30); ui.enter(NAMED[e.id], HABIT[e.id]); break;
    case 'daze': hear('daze'); stop(0.06); break;
    case 'steal': hear('steal'); ui.say(`엽전 ${e.n}닢을 훔쳤어요. 달아나기 전에 잡아요`); break;
    case 'mask': hear('mask'); ui.call(TALS[e.id].name, '10초 동안 세 배로 세져요'); break;
    case 'gold': hear('gold'); ui.say(`${TALS[e.id].name}이 금탈이 됐어요`); break;
    case 'boss': hear('boss'); ui.call(NAMED[e.id], SIGN[e.id]); drag(0.8, 0.4); break;
    case 'tier': hear('slam'); hear('open'); stop(0.13); drag(0.7, 0.35); if (TURN[e.id]) ui.say(TURN[e.id][2 - e.tier]); break;
    case 'headless': hear('headless'); stop(0.07); buzz(30); break;
    case 'bound': hear('bound'); stop(0.1); buzz(50); ui.say(`머리 ${e.n}개는 이제 다시 안 붙어요`); break;
    case 'lord': hear('gate'); hear('slam'); buzz(80); stop(0.16); drag(1.1, 0.25); if (!e.last) ui.call('두목을 잡았다', '고갯길이 열렸어요. 일찍 떠나면 별을 얻어요'); break;
    case 'win': hear('win'); hear('slam'); buzz(120); kept.wins++; kept.pass = Math.min(6, Math.max(kept.pass, run.pass + 1)); file(false); break;
    case 'town': stage.lay(run); hear('town'); ui.enter(TOWNS[e.id].name, ['', '갈대밭과 돌탑 사이로 물길이 흘러요', '무너진 성벽 안에 강철이가 잠들어 있어요'][e.id], true); file(false); break;
    case 'midnight': hear('midnight'); ui.call('축시', run.town < 2 ? '귀신이 가장 센 때예요. 여기 더 머물기 어려워요' : '귀신이 가장 센 때예요'); break;
    case 'stay': hear('ground'); ui.say('이제부터는 버티는 만큼 기록이에요'); break;
    // those you meet
    case 'asked': hear('asked'); buzz(30); ui.call(NAMED[e.id] || HEROES[e.id].kin, MEET[e.id]); break;
    case 'met': hear('met'); ui.call(HEROES[e.id].name, `${HEROES[e.id].kin}가 놀이패에 들어왔어요`); drag(0.6, 0.3); break;
    case 'friend': hear('friend'); ui.say(FRIEND[e.id]); break;
    // the chain and the weapons
    case 'chain': hear(e.kind, Math.min(1, run.pace / 240)); seen.chain++; break;
    case 'burst': hear('burst'); buzz(60); ui.burst(run, e.id); drag(0.3, 0.25); break;
    case 'twin': hear('coin'); ui.say(`화수분이 ${RELICS[e.id].name} 하나를 더 내놓았어요`); break;
    case 'veil': hear('fold'); break;
    case 'knell': case 'readout': hear(e.t); buzz(50); stop(0.06); break;
    case 'grow': hear('grow'); ui.grow(run.arms.find(a => a.id === e.id)); drag(1, 0.3); break;
    case 'joy': hear('gong'); ui.chant('한바탕', true); buzz(30); break;
    case 'over': slow = 1.2; slowTo = 0.25; wait = e.won ? 0.5 : 1.3; hear(e.won ? 'met' : 'lose'); break;
    default: hear(e.t);
  }
  // Ten falls make one sound, and the more there are the higher it rings.
  if (fallen) hear('fall', Math.min(1, fallen / 10 + run.pace / 500));
}
// Short lessons, each gone for good once done.
function teach() {
  const L = kept.learned, h = run.hero;
  if (h.v > 90) seen.moved += STEP;
  if (h.slide) seen.slid += STEP;
  if (!L.move && seen.moved > 1.4) { L.move = 1; save(kept); }
  if (!L.hop && seen.hops > 1) { L.hop = 1; save(kept); }
  if (!L.slide && seen.slid > 0.5) { L.slide = 1; save(kept); }
  if (!L.chain && seen.chain > 24) { L.chain = 1; save(kept); }
  if (!L.stone && run.boss) { L.stone = 1; save(kept); }
  if (!L.road && run.town) { L.road = 1; save(kept); }
  // The crowd calls out as spirits rise, never while it is already roaring.
  const lift = run.heat > 0.72 ? 3 : run.heat > 0.48 ? 2 : run.heat > 0.24 ? 1 : 0;
  if (lift > seen.heat && run.clock > seen.chant) { ui.chant(['얼씨구', '지화자', '좋다'][lift - 1]); hear('chant', lift); seen.chant = run.clock + 5; }
  seen.heat = lift;
  ui.hint(!L.move ? touch ? '왼쪽 화면을 끌어서 달려요' : 'WASD나 방향키로 달려요'
    : !L.hop ? `${touch ? '뛰기' : '스페이스'}로 뛰고, 내려앉는 순간 또 뛰면 빨라지고 세져요`
    : !L.slide ? `${touch ? '뛰기를' : '스페이스를'} 누르고 있으면 미끄러져요`
    : run.t < 60 && run.land.places.some(p => p.first && !p.used) ? '화살표를 따라가면 공짜 항아리가 있어요'
    : !L.fast && run.tally.lamps > 1 && run.tally.lamps < 8 ? '빠르게 달려서 초롱을 켜면 엽전이 더 나와요'
    : !L.chain && run.chain.all && !run.boss ? '왼쪽 위 막대가 차오를수록 쓰러진 귀신이 옆 귀신을 더 자주 데려가요'
    : !L.stone && run.t > OPENS && run.t < OPENS + 60 && !run.foes.some(f => f.chief) ? '고인돌이 열렸어요. 준비됐으면 두목을 불러내요'
    : !L.road && run.beaten && run.way2 && run.t < CHIEFS[2] + 300 ? '홍살문을 지나면 다음 고을이에요' : '');
}

let shown = null, slowFrames = 0, frames = 0;
// A paper that stops the game, and every way of answering it.
function ask() {
  const now = run.menu;
  shown = now; input.on = false; input.clear(); acc = 0;
  const after = () => { if (run.menu === now && !run.over) return ui.show(run, pick, on); if (!run.menu) { ui.close(); input.clear(); input.on = !run.over; shown = null; } };
  const pick = i => { if (run.menu !== now) return; hear('pick'); choose(run, i); after(); };
  const on = {
    again: () => { hear('open'); redraw(run); after(); },
    pass: () => { hear('drop'); choose(run, null); after(); },
    ban: i => { hear('drop'); banish(run, i); after(); },
  };
  ui.show(run, pick, on);
}
function frame(now) {
  requestAnimationFrame(frame);
  const real = Math.min(0.05, (now - last) / 1000 || 0);
  last = now;
  if (!run || !playing) return;
  // Step down the picture, never the rules, when a device cannot keep up.
  if (!run.menu && !held && !document.hidden) { frames++; if (real > 0.024) slowFrames++; if (frames >= 150) { if (slowFrames > 70 && art.quality > 0.55) { art.quality *= 0.8; stage.size(); } frames = slowFrames = 0; } }
  const stopped = held || run.menu;
  if (!stopped && !run.over) {
    let dt = real;
    if (freezing > 0) { freezing -= real; dt = 0; }
    if (slow > 0) { slow -= real; dt *= slowTo; }
    acc += dt;
    while (acc >= STEP && !run.menu && !run.over) { acc -= STEP; step(run, input.read()); teach(); }
    if (run.clock > filed + 20) file(false);
  }
  if (run.events.length) { const heard = run.events.splice(0); stage.react(heard); answer(heard); }
  if (run.menu && run.menu !== shown) ask();
  const lord = run.boss && !run.boss.dead ? run.boss : null;
  scene(run.won ? 'rain' : lord ? lord.sky ? 'sky' : lord.id : 'run', Math.min(1, run.heat * 0.75 + run.foes.length / 900 + (late(run) ? 0.2 : 0)), {caught: !!run.burst, chief: run.foes.some(f => f.chief), hold: !!stopped});
  stage.draw(stopped ? 0 : run.over ? real * 0.35 : real * (slow > 0 ? slowTo : 1) * (freezing > 0 ? 0.15 : 1), !!run.menu);
  ui.label(run, stage, input.stick, kept);
  if (run.over && (wait -= real) <= 0) {
    playing = false; input.on = false;
    ui.hud.hidden = true; ui.hint(''); ui.hush();
    file(true);
    ui.receipt(run, kept, before, run.unlocked, [() => start(), menu]);
    if (run.unlocked.length) hear('gold');
    hear('print');
  }
}
requestAnimationFrame(frame);
menu();
document.body.classList.add('ready');
// The first cards should not pop in one picture at a time.
setTimeout(() => ['ember', 'drum', 'syrup', 'jegi', 'kite', 'brush', 'might', 'tempo', 'yard', 'twin', 'letters', 'fortune', 'tonic', 'shoes', 'club', 'scale', 'ricecake', 'streamer', 'bead', 'roll', 'rocket', 'bolt', 'rope', 'tteok', 'coins', 'thorn'].forEach(id => { new Image().src = icon(id); }), 800);
export const yard = {get run() { return run; }, stage, start, kept};
