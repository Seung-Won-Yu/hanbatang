import {loadArt, loadHero, icon} from './art.js';
import {openStage} from './view/stage.js';
import {paper} from './ui.js';
import {listen} from './input.js';
import {hear, mute, rest, scene, wake} from './sound.js';
import {load, save} from './save.js';
import {bill, choose, newRun, step, STEP, NIGHT} from './rules/run.js';
import {ZONES} from './rules/land.js';
import {HEROES} from './rules/heroes.js';
import {RELICS} from './rules/goods.js';

const kept = load(), art = await loadArt(kept.hero), stage = openStage(document.querySelector('#stage'), art), ui = paper(art), input = listen(document.querySelector('#pad'), ui.jump);
const touch = matchMedia('(pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let run = null, playing = false, held = false, acc = 0, last = 0, freeze = 0, slow = 0, slowTo = 1, wait = 0, seen = null;
document.body.classList.toggle('touch', touch);
mute(kept.mute);
stage.still(kept.still || calm);

function menu() {
  playing = false; input.on = false; input.clear();
  ui.close(); ui.hud.hidden = true;
  scene('menu');
  ui.front(kept, yardDo);
}
const pickHero = id => { wake(); hear('tick'); kept.hero = id; save(kept); ui.front(kept, yardDo); loadHero(id); };
const shutPaper = () => { ui.close(); document.querySelector(`[data-hero=${kept.hero}]`).focus({preventScroll: true}); };
const knob = i => {
  if (i === null) return shutPaper();
  if (i) { kept.still = !kept.still; stage.still(kept.still || calm); } else { kept.mute = !kept.mute; mute(kept.mute); wake(); }
  save(kept); ui.knobs(kept, knob);
  ui.sheet.querySelector(`[data-i="${i}"]`).focus({preventScroll: true});
};
const yardDo = {
  hero: pickHero,
  about: () => { hear('tick'); ui.about(kept, shutPaper); },
  knobs: () => { hear('tick'); ui.knobs(kept, knob); },
  book: () => { hear('tick'); ui.book(kept, shutPaper); },
  hoard: () => { hear('tick'); ui.hoard(kept, shutPaper); },
  ring: () => { wake(); hear('block'); },
  poke: () => { wake(); hear('hop', 1); },
  // Off they run, and the hills are there before the feet have left the screen.
  go: async () => { if (ui.menu.classList.contains('leave')) return; wake(); hear('jump'); ui.leave(); await Promise.all([loadHero(kept.hero), new Promise(ok => setTimeout(ok, calm ? 0 : 430))]); start(); },
};
addEventListener('keydown', e => {
  if (ui.menu.hidden || !ui.sheet.hidden || e.metaKey || e.ctrlKey || e.altKey) return;
  const d = {ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1}[e.code], all = Object.keys(HEROES);
  if (d) { e.preventDefault(); const id = all[(all.indexOf(kept.hero) + d + all.length) % all.length]; pickHero(id); document.querySelector(`[data-hero=${id}]`).focus({preventScroll: true}); }
  else if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat && !document.activeElement?.closest('button')) { e.preventDefault(); yardDo.go(); }
});

async function start() {
  wake();
  hear('pick');
  await loadHero(kept.hero);
  run = newRun({hero: kept.hero, seed: (Math.random() * 2 ** 31) | 0});
  seen = {moved: 0, hops: 0, slid: 0, heat: 0, chant: 0, chain: 0};
  stage.lay(run);
  ui.forget(); ui.close(); ui.menu.hidden = true; ui.hud.hidden = false;
  document.body.classList.remove('arrive'); void document.body.offsetWidth; document.body.classList.add('arrive');
  document.querySelector('meta[name=theme-color]').content = '#1d2a37';
  playing = true; held = false; freeze = slow = acc = wait = 0;
  input.clear(); input.on = true;
  document.activeElement?.blur();
}

function pause() {
  if (!playing || held || run.menu || run.over) return;
  held = true; input.on = false; input.clear();
  const back = () => { ui.close(); held = false; input.on = true; };
  const on = [back, () => { held = false; menu(); }, () => { kept.mute = !kept.mute; mute(kept.mute); save(kept); ui.pause(run, kept, on); }, () => { kept.still = !kept.still; stage.still(kept.still || calm); save(kept); ui.pause(run, kept, on); }];
  ui.pause(run, kept, on);
}
ui.pauseButton.addEventListener('click', pause);
addEventListener('keydown', e => { if (e.code !== 'Escape' && e.code !== 'KeyP') return; if (held) ui.sheet.querySelector('[data-i="0"]')?.click(); else if (!ui.menu.hidden && !ui.sheet.hidden) shutPaper(); else pause(); });
document.addEventListener('visibilitychange', () => { rest(document.hidden); if (document.hidden) pause(); });
addEventListener('resize', () => stage.size());
document.addEventListener('contextmenu', e => { if (playing) e.preventDefault(); });
document.addEventListener('gesturestart', e => e.preventDefault());

const buzz = ms => { if (!kept.still) navigator.vibrate?.(ms); };
function answer(events) {
  for (const e of events) switch (e.t) {
    case 'hit': hear(e.crit ? 'crit' : 'hit'); break;
    case 'fall': hear(e.stone ? 'crack' : 'fall'); break;
    case 'jump': hear('jump'); break;
    case 'hop': hear('hop', e.chain); seen.hops++; break;
    case 'land': hear('land'); break;
    case 'full': hear('full'); break;
    case 'orb': hear('orb'); break;
    case 'coin': hear('coin'); break;
    case 'level': hear('level'); break;
    case 'box': case 'open': hear('open'); break;
    case 'heal': case 'scoop': case 'freeze': hear('heal'); break;
    case 'lamp': hear('lamp'); if (e.fast) { buzz(12); if (!kept.learned.fast) { kept.learned.fast = 1; save(kept); } } break;
    case 'crock': hear('crock'); buzz(8); break;
    case 'meal': hear('heal'); hear('pick'); if (e.id === 'gulp') ui.say('국밥 한 그릇으로 기운을 되찾았어요'); break;
    case 'firework': hear('thump'); hear('blast'); buzz(45); freeze = Math.max(freeze, 0.05); break;
    case 'hush': hear('gong'); ui.say('부적을 붙였어요. 귀신이 5초 동안 멈춰요'); break;
    case 'grave': hear('slam'); hear('crack'); buzz(40); ui.say('무덤 임자가 깨어났어요. 잡으면 귀한 보물이 나와요'); break;
    case 'zone': hear('ground'); ui.enter(ZONES[e.id].name, ZONES[e.id].line); break;
    case 'wound': hear('wound'); buzz(35); freeze = Math.max(freeze, 0.05); break;
    case 'block': hear('block'); break;
    case 'lasso': hear('lasso'); if (e.n) { freeze = Math.max(freeze, Math.min(0.09, 0.03 + e.n * 0.006)); buzz(18); } break;
    case 'blast': if (e.kind === 'thump') { hear('thump'); freeze = Math.max(freeze, 0.07); buzz(45); } else hear({puff: 'puff', drum: 'drum', bell: 'bell'}[e.kind] || 'blast'); break;
    case 'slam': hear('slam'); buzz(40); break;
    case 'splash': hear('splash'); break;
    case 'tier': hear('slam'); hear('open'); freeze = Math.max(freeze, 0.13); slow = 0.7; slowTo = 0.35; break;
    case 'boss': hear('boss'); ui.call('강철이', '똬리가 셋이에요. 하나씩 풀어요'); slow = 0.8; slowTo = 0.4; break;
    case 'midnight': hear('midnight'); ui.call('축시', '귀신이 가장 센 때예요. 버틸수록 더 몰려와요'); break;
    case 'chain': hear(e.kind, Math.min(1, run.pace / 240)); seen.chain++; break;
    case 'burst': hear('burst'); buzz(60); ui.burst(run, e.id); slow = 0.3; slowTo = 0.25; break;
    case 'twin': hear('coin'); ui.say(`화수분이 ${RELICS[e.id].name} 하나를 더 내놓았어요`); break;
    case 'fold': hear('fold'); break;
    case 'veil': hear('fold'); break;
    case 'grind': hear('grind'); break;
    case 'knell': hear('knell'); buzz(50); freeze = Math.max(freeze, 0.06); break;
    case 'grow': hear('grow'); ui.grow(run.arms.find(a => a.id === e.id)); slow = 1; slowTo = 0.3; break;
    case 'joy': hear('gong'); ui.chant('한바탕', true); buzz(30); break;
    case 'ground': hear('ground'); break;
    case 'over': slow = 1.2; slowTo = 0.25; wait = 1.3; hear(e.won ? 'win' : 'lose'); break;
  }
}
// Three short lessons, each gone for good once done.
function teach() {
  const L = kept.learned, h = run.hero;
  if (h.v > 90) seen.moved += STEP;
  if (h.slide) seen.slid += STEP;
  if (!L.move && seen.moved > 1.4) { L.move = 1; save(kept); }
  if (!L.hop && seen.hops > 1) { L.hop = 1; save(kept); }
  if (!L.slide && seen.slid > 0.5) { L.slide = 1; save(kept); }
  if (!L.chain && seen.chain > 24) { L.chain = 1; save(kept); }
  // The crowd calls out as spirits rise, never while it is already roaring.
  const lift = run.heat > 0.72 ? 3 : run.heat > 0.48 ? 2 : run.heat > 0.24 ? 1 : 0;
  if (lift > seen.heat && run.t > seen.chant) { ui.chant(['얼씨구', '지화자', '좋다'][lift - 1]); hear('chant', lift); seen.chant = run.t + 5; }
  seen.heat = lift;
  ui.hint(!L.move ? touch ? '왼쪽 화면을 끌어서 달려요' : 'WASD나 방향키로 달려요' : !L.hop ? `${touch ? '뛰기' : '스페이스'}로 뛰고, 내려앉는 순간 또 뛰면 빨라지고 세져요` : !L.slide ? `${touch ? '뛰기를' : '스페이스를'} 누르고 있으면 미끄러져요` : run.t < 60 && run.land.places.some(p => p.first && !p.used) ? '화살표를 따라가면 공짜 항아리가 있어요' : !L.fast && run.tally.lamps > 1 && run.tally.lamps < 8 ? '빠르게 달려서 초롱을 켜면 엽전이 더 나와요' : !L.chain && run.chain.all && !run.boss ? '왼쪽 위 막대가 차오를수록 쓰러진 귀신이 옆 귀신을 더 자주 데려가요' : '');
}

let shown = null, slowFrames = 0, frames = 0;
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
    if (freeze > 0) { freeze -= real; dt = 0; }
    if (slow > 0) { slow -= real; dt *= slowTo; }
    acc += dt;
    while (acc >= STEP && !run.menu && !run.over) { acc -= STEP; step(run, input.read()); teach(); }
  }
  if (run.events.length) { stage.react(run.events); answer(run.events); run.events.length = 0; }
  if (run.menu && run.menu !== shown) {
    shown = run.menu; input.on = false; input.clear(); acc = 0;
    const pick = i => { if (!run.menu) return; hear('pick'); choose(run, i); if (run.menu === shown) { ui.show(run, pick); return; } if (!run.menu) { ui.close(); input.on = true; shown = null; } };
    ui.show(run, pick);
  }
  scene(run.boss && !run.boss.dead ? 'boss' : run.t > NIGHT ? 'late' : 'play', Math.min(1, run.heat * 0.75 + run.foes.length / 900));
  stage.draw(stopped ? 0 : run.over ? real * 0.35 : real * (slow > 0 ? slowTo : 1) * (freeze > 0 ? 0.15 : 1), !!run.menu);
  ui.label(run, stage, input.stick);
  if (run.over && playing && (wait -= real) <= 0) {
    playing = false; input.on = false;
    ui.hud.hidden = true; ui.hint('');
    const best = kept.best[run.hero.kind] || 0;
    ui.receipt(run, kept, best, [start, menu]);
    hear('print');
    kept.best[run.hero.kind] = Math.max(best, bill(run)); kept.nights++;
    for (const [id, n] of Object.entries(run.relics)) if (n) kept.seen[id] = Math.max(kept.seen[id] || 0, n);
    save(kept);
  }
}
requestAnimationFrame(frame);
menu();
document.body.classList.add('ready');
// The first cards should not pop in one picture at a time.
setTimeout(() => ['ember', 'drum', 'syrup', 'jegi', 'kite', 'brush', 'might', 'tempo', 'yard', 'twin', 'letters', 'fortune', 'tonic', 'shoes', 'club', 'scale', 'ricecake', 'streamer', 'rocket', 'bolt', 'rope', 'tteok', 'coins', 'thorn'].forEach(id => { new Image().src = icon(id); }), 800);
export const yard = {get run() { return run; }, stage, start};
