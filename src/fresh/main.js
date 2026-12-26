import {loadArt, loadHero, icon} from './art.js';
import {openStage} from './view/stage.js';
import {paper} from './ui.js';
import {listen} from './input.js';
import {hear, mute, rest, scene, wake} from './sound.js';
import {load, save} from './save.js';
import {bill, choose, newRun, step, STEP, NIGHT} from './rules/run.js';

const kept = load(), art = await loadArt(kept.hero), stage = openStage(document.querySelector('#stage'), art), ui = paper(art), input = listen(document.querySelector('#pad'), ui.jump);
const touch = matchMedia('(pointer: coarse)').matches;
let run = null, playing = false, held = false, acc = 0, last = 0, freeze = 0, slow = 0, slowTo = 1, wait = 0, seen = null;
document.body.classList.toggle('touch', touch);
mute(kept.mute);
stage.still(kept.still || matchMedia('(prefers-reduced-motion: reduce)').matches);

function menu() {
  playing = false; input.on = false; input.clear();
  ui.close(); ui.hud.hidden = true;
  scene('menu');
  ui.front(kept, {
    hero: async id => { wake(); hear('tick'); kept.hero = id; save(kept); ui.front(kept, menu.on); document.querySelector(`[data-hero=${id}]`).focus({preventScroll: true}); await loadHero(id); },
    mute: () => { kept.mute = !kept.mute; mute(kept.mute); wake(); save(kept); ui.front(kept, menu.on); },
    go: start,
  });
}
const front = ui.front;
ui.front = (k, on) => { menu.on = on; front(k, on); };

async function start() {
  wake();
  hear('pick');
  await loadHero(kept.hero);
  run = newRun({hero: kept.hero, seed: (Math.random() * 2 ** 31) | 0});
  seen = {moved: 0, hops: 0, slid: 0, joy: 0, chant: 0};
  stage.lay(run);
  ui.forget(); ui.close(); ui.menu.hidden = true; ui.hud.hidden = false;
  document.querySelector('meta[name=theme-color]').content = '#1d2a37';
  playing = true; held = false; freeze = slow = acc = wait = 0;
  input.clear(); input.on = true;
  document.activeElement?.blur();
}

function pause() {
  if (!playing || held || run.menu || run.over) return;
  held = true; input.on = false; input.clear();
  const back = () => { ui.close(); held = false; input.on = true; };
  const on = [back, () => { held = false; menu(); }, () => { kept.mute = !kept.mute; mute(kept.mute); save(kept); ui.pause(run, kept, on); }, () => { kept.still = !kept.still; stage.still(kept.still); save(kept); ui.pause(run, kept, on); }];
  ui.pause(run, kept, on);
}
ui.pauseButton.addEventListener('click', pause);
addEventListener('keydown', e => { if (e.code !== 'Escape' && e.code !== 'KeyP') return; if (held) ui.sheet.querySelector('[data-i="0"]')?.click(); else pause(); });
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
    case 'wound': hear('wound'); buzz(35); freeze = Math.max(freeze, 0.05); break;
    case 'block': hear('block'); break;
    case 'lasso': hear('lasso'); if (e.n) { freeze = Math.max(freeze, Math.min(0.09, 0.03 + e.n * 0.006)); buzz(18); } break;
    case 'blast': if (e.kind === 'thump') { hear('thump'); freeze = Math.max(freeze, 0.07); buzz(45); } else hear({puff: 'puff', drum: 'drum', spring: 'splash'}[e.kind] || 'blast'); break;
    case 'slam': hear('slam'); buzz(40); break;
    case 'splash': hear('splash'); break;
    case 'tier': hear('slam'); hear('open'); freeze = Math.max(freeze, 0.13); slow = 0.7; slowTo = 0.35; break;
    case 'boss': hear('boss'); ui.call('강철이', '똬리가 셋이에요. 하나씩 풀어요'); slow = 0.8; slowTo = 0.4; break;
    case 'midnight': hear('midnight'); ui.call('축시', '귀신이 가장 센 때예요. 버틸수록 더 몰려와요'); break;
    case 'pair': hear('pair'); ui.cheer(e.id); kept.pairs[e.id] = 1; save(kept); slow = 1; slowTo = 0.3; break;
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
  if (!L.stand && run.ground >= 1) { L.stand = 1; save(kept); }
  // The crowd calls out as spirits rise, never while it is already roaring.
  const lift = run.joy > 0.72 ? 3 : run.joy > 0.48 ? 2 : run.joy > 0.24 ? 1 : 0;
  if (lift > seen.joy && run.t > seen.chant) { ui.chant(['얼씨구', '지화자', '좋다'][lift - 1]); hear('chant', lift); seen.chant = run.t + 5; }
  seen.joy = lift;
  ui.hint(!L.move ? touch ? '왼쪽 화면을 끌어서 달려요' : 'WASD나 방향키로 달려요' : !L.hop ? `${touch ? '뛰기' : '스페이스'}로 뛰고, 내려앉는 순간 또 뛰면 빨라지고 세져요` : !L.slide ? `${touch ? '뛰기를' : '스페이스를'} 누르고 있으면 미끄러져요` : run.t < 60 && run.land.places.some(p => p.first && !p.used) ? '화살표를 따라가면 공짜 항아리가 있어요' : !L.stand && run.joy > 0.34 && !run.boss ? '흥이 올랐어요. 멈춰 서면 판이 커져요' : '');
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
    const pick = i => { hear('pick'); const again = shown.kind === 'peddler' && i !== null; choose(run, i); if (again && !run.menu) { shown.place.rest = 0; run.menu = shown; ui.show(run, pick); return; } if (!run.menu) { ui.close(); input.on = true; shown = null; } };
    ui.show(run, pick);
  }
  scene(run.boss && !run.boss.dead ? 'boss' : run.t > NIGHT ? 'late' : 'play', Math.min(1, run.joy * 0.75 + run.foes.length / 900));
  stage.draw(stopped ? 0 : run.over ? real * 0.35 : real * (slow > 0 ? slowTo : 1) * (freeze > 0 ? 0.15 : 1), !!run.menu);
  ui.label(run, stage, input.stick);
  if (run.over && playing && (wait -= real) <= 0) {
    playing = false; input.on = false;
    ui.hud.hidden = true; ui.hint('');
    const best = kept.best[run.hero.kind] || 0;
    ui.receipt(run, kept, best, [start, menu]);
    hear('print');
    kept.best[run.hero.kind] = Math.max(best, bill(run)); kept.nights++;
    save(kept);
  }
}
requestAnimationFrame(frame);
menu();
document.body.classList.add('ready');
// The first cards should not pop in one picture at a time.
setTimeout(() => ['ember', 'drum', 'syrup', 'jegi', 'kite', 'brush', 'might', 'tempo', 'yard', 'twin', 'letters', 'fortune', 'tonic', 'shoes', 'club', 'scale', 'ricecake', 'streamer'].forEach(id => { new Image().src = icon(id); }), 800);
export const yard = {get run() { return run; }, stage, start};
