import {EDITION} from './edition.js';
import {loadArt, loadField, loadHero, loadRest, icon, outlook, share, sheet, weighed} from './art.js';
import {openStage} from './view/stage.js';
import {paper} from './ui.js';
import {ripe} from './ui/turns.js';
import {listen} from './input.js';
import {hear, mute, rest, scene, wake} from './sound.js';
import {KEY, load, ours, save as write} from './save.js';
import {ease} from './ease.js';
import {banish, choose, deal, finish, late, newRun, redraw, step, sweep, OPENS, STEP} from './rules/run.js';
import {about, freeze, thaw} from './rules/keep.js';
import {isOpen, settle, terms} from './rules/ledger.js';
import {TOWNS, ZONES} from './rules/towns.js';
import {NAMED} from './rules/foes.js';
import {HEROES} from './rules/heroes.js';
import {RELICS} from './rules/goods.js';
import {TALS} from './rules/masks.js';

// When there is no game to show, say why and offer the one thing that may help.
function sorry(why, what, how = () => location.reload()) {
  document.querySelector('#menu').inert = false; document.querySelector('#menu').innerHTML = `<div class="sorry"><h1>${why}</h1><p>${what}</p><button class="go">다시 열기</button></div>`;
  document.querySelector('.sorry button').onclick = how;
  gone = true; waiting(''); document.body.classList.add('ready');
}
const BLIND = ['이 기기에서는 그림을 그릴 수 없어요', '브라우저를 최신으로 올리거나, 설정에서 하드웨어 가속을 켜 주세요.'];
let gone = false, ready = false, tick = 0, slack = 0;
// The curtain: what is being waited for, and how much of it is here.
function waiting(what) {
  const el = document.querySelector('#wait'), bar = el.querySelector('b'), much = el.querySelector('small');
  clearInterval(tick); clearTimeout(slack); el.classList.toggle('up', !what);
  if (ready) document.body.classList.remove('long');
  if (!what) return;
  if (ready) slack = setTimeout(() => document.body.classList.add('long'), 25000); // before that the page itself keeps the time
  el.classList.add('part');
  let most = 0;
  const show = () => { most = Math.max(most, share()); bar.style.transform = `scaleX(${most})`; much.textContent = weighed(); };
  el.querySelector('p').textContent = what; show(); tick = setInterval(show, 120);
}
const canvas = document.querySelector('#stage');
// A picture on the page that does not come leaves an empty place and not a torn one, and is asked for again twice.
addEventListener('error', ({target: i}) => {
  if (i?.tagName !== 'IMG') return;
  const n = i.dataset.again = Number(i.dataset.again || 0) + 1, {src} = i;
  i.style.visibility = 'hidden';
  if (n < 3) setTimeout(() => { if (i.src === src) i.src = src; }, 900 * n);
}, true);
addEventListener('load', ({target: i}) => { if (i.dataset?.again) { delete i.dataset.again; i.style.visibility = ''; } }, true);
if (!globalThis.WebGL2RenderingContext) { sorry(...BLIND); throw new Error('webgl2'); }
// Opened again by the button on the page itself, the edition kept on the device comes first. That is meant for once.
const second = location.search === '?kept';
if (second) history.replaceState(null, '', './');
const art = await loadArt().catch(e => { sorry('그림을 다 받지 못했어요', '인터넷이 이어져 있는지 보고 다시 열어 주세요.', () => location.replace(second ? './' : './?kept')); throw e; });
// Read only now: another window may have written while the pictures were on their way.
const kept = load();
// The hills are drawn with far more than the yard is, so all that comes while the yard is being looked at. Whoever is quicker waits behind the curtain.
let stage = null, coming = null;
const field = () => coming ??= loadField(art).then(() => {
  try { stage = openStage(canvas, art); } catch (e) { sorry(...BLIND); throw e; }
  suit();
}).catch(e => { coming = null; throw e; });
// Then everything a night needs, so that setting out is at once; the pictures on the first cards; and last a copy of it all for the next visit, unless the line is to be spared. What does not come is asked for again a little later, when a night begins, and when the line is back.
let stocked = null, retry = 0;
const stock = () => stocked ??= Promise.all([field(), loadHero(kept.hero)]).then(() => loadRest(art)).then(() => {
  if (!playing) stage.complete();
  for (const id of ['ember', 'drum', 'syrup', 'jegi', 'kite', 'brush', 'might', 'tempo', 'yard', 'twin', 'letters', 'fortune', 'tonic', 'shoes', 'club', 'scale', 'ricecake', 'streamer', 'bead', 'roll', 'rocket', 'bolt', 'rope', 'tteok', 'coins', 'thorn']) new Image().src = icon(id);
  if (EDITION && !navigator.connection?.saveData) return keep();
}).catch(e => { stocked = null; clearTimeout(retry); if (!e.newer && !gone) retry = setTimeout(stock, 20000); });
addEventListener('online', () => { if (ready) stock(); });
const ui = paper(art, () => callCard()), input = listen(document.querySelector('#pad'), ui.jump), smooth = ease(k => { art.quality = k; stage.size(); });
const touch = matchMedia('(pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let run = null, playing = false, held = false, acc = 0, last = 0, freezing = 0, slow = 0, slowTo = 1, wait = 0, filed = 0, seen = null, lost = false, warned = false;
document.body.classList.toggle('touch', touch);
// Told once when nothing can be written down: a full disk, or a window that keeps no records.
const save = v => { if (write(v) || warned) return; warned = true; ui.tell('이 창에서는 기록이 남지 않아요. 닫으면 처음부터예요'); };
// What the device asks for is where the switches start; after that they are yours.
kept.still ??= calm; kept.dim ??= calm;
const suit = () => { mute(kept.mute); stage?.still(kept.still, kept.dim); document.body.classList.toggle('big', kept.big); };
suit();

// ---- the yard
const front = () => ui.front(kept, yardDo, about(kept.half));
let from = null; // the button a paper in the yard was opened with
function menu() {
  playing = false; input.on = false; input.clear();
  if (filling) { filling = null; waiting(''); }
  ui.close(); ui.hush(); ui.hud.hidden = true;
  scene('menu');
  front();
}
const off = () => ui.menu.classList.contains('leave'); // the bout is picked and he is on his way: nothing on the first screen answers any more
let keeper = null;
const report = () => keeper?.postMessage({edition: EDITION, played: Object.keys(art.heroes).map(sheet)});
const bring = id => loadHero(id).then(report);
const pickHero = id => { if (off()) return; wake(); hear('tick'); kept.hero = id; save(kept); front(); bring(id).catch(() => {}); };
const shutPaper = () => { ui.close(); (from?.isConnected ? from : document.querySelector(`[data-hero=${kept.hero}]`)).focus({preventScroll: true}); };
const unfold = show => { from = document.activeElement?.closest('button'); show(); };
const FLIPS = ['mute', 'still', 'dim', 'big'];
const knob = i => {
  if (i === null) return shutPaper();
  kept[FLIPS[i]] = !kept[FLIPS[i]]; wake(); suit(); save(kept); ui.knobs(kept, knob);
  ui.sheet.querySelector(`[data-i="${i}"]`).focus({preventScroll: true});
};
const reads = what => () => { hear('tick'); kept.news[what] = 0; save(kept); front(); unfold(() => ui[what](kept, shutPaper)); };
const climb = d => () => { hear('tick'); kept.climb += d; save(kept); front(); };
// Off they run, and the hills are there before the feet have left the screen.
let going = 0; // which setting-out this is: one that was called off while the pictures were on their way never arrives
async function leave(half) {
  if (off() || !ready) return;
  const mine = ++going, hero = kept.hero;
  wake(); hear('jump'); ui.leave();
  const slowly = setTimeout(() => waiting('고을로 가는 길이에요'), 600);
  try { await Promise.all([field(), bring(hero), half && loadRest(art), new Promise(ok => setTimeout(ok, calm ? 0 : 430))]); }
  catch (e) { if (gone || mine !== going) return; if (e.newer) return renew(); front(); ui.tell('그림을 받지 못했어요. 인터넷을 보고 다시 눌러 주세요'); return; }
  finally { clearTimeout(slowly); if (!gone && mine === going) waiting(''); }
  if (!gone && mine === going) start(half, hero);
}
// A new night wipes the one put away, so that is asked first.
function anew() {
  const half = about(kept.half);
  if (!half) return leave(null);
  unfold(() => ui.sure(kept, half, i => { if (i === null) return shutPaper(); ui.close(); if (i) return leave(null); kept.hero = half.hero; save(kept); front(); leave(kept.half); }));
}
const yardDo = {
  hero: pickHero, ledger: reads('ledger'), hoard: reads('hoard'), easier: climb(-1), harder: climb(1),
  about: () => { hear('tick'); unfold(() => ui.about(kept, shutPaper)); },
  knobs: () => { hear('tick'); unfold(() => ui.knobs(kept, knob)); },
  ring: () => { wake(); hear('block'); },
  poke: () => { wake(); hear('hop', 1); },
  no: () => { wake(); hear('no'); },
  go: () => { if (kept.half?.hero.kind === kept.hero) leave(kept.half); else anew(); },
  other: () => { if (kept.half?.hero.kind === kept.hero) return anew(); kept.hero = kept.half.hero.kind; save(kept); front(); leave(kept.half); },
};
addEventListener('keydown', e => {
  if (gone || !ready || ui.menu.hidden || off() || !ui.sheet.hidden || e.metaKey || e.ctrlKey || e.altKey) return;
  const d = {ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1}[e.code], all = Object.keys(HEROES).filter(k => isOpen(kept.book, 'hero', k));
  if (d) { e.preventDefault(); const id = all[(all.indexOf(kept.hero) + d + all.length) % all.length]; pickHero(id); document.querySelector(`[data-hero=${id}]`).focus({preventScroll: true}); }
  else if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat && !ui.menu.classList.contains('peek') && !document.activeElement?.closest('button')) { e.preventDefault(); yardDo.go(); }
});

// ---- a night
async function start(half, hero = kept.hero) {
  wake();
  hear('pick');
  try { await loadHero(hero); kept.hero = hero; begin(half); } catch (e) { tangled(e); }
}
function begin(half) {
  const same = half && thaw(half);
  run = same || newRun({hero: kept.hero, seed: (Math.random() * 2 ** 31) | 0, pass: Math.min(kept.climb, kept.pass, 5), ...terms(kept.book)});
  // The best before tonight, kept with the run: it has to be known even if the night is put away and finished another day.
  run.was ??= kept.most[kept.hero] || 0; filed = run.clock;
  seen = {moved: 0, hops: 0, slid: 0, heat: 0, chant: 0, chain: 0, told: {}};
  stage.lay(run);
  ui.forget(); ui.close(); ui.hush(); ui.menu.hidden = true; ui.hud.hidden = false;
  document.body.classList.remove('arrive'); void document.body.offsetWidth; document.body.classList.add('arrive');
  document.querySelector('meta[name=theme-color]').content = '#0c1a20';
  playing = true; held = false; freezing = slow = acc = wait = 0; shown = null;
  input.clear(); input.on = true; smooth.fresh();
  document.activeElement?.blur();
  stock();
  if (same) return pause();
  ui.enter(TOWNS[0].name, '고을 셋을 넘어 강철이를 잡아요', true);
  if (half) ui.say('접어 둔 판을 열지 못해 새로 벌였어요');
  if (away || document.hidden) pause(); // looked elsewhere while the pictures were on their way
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
function pause(why = '') {
  if (!playing || held || run.over) return;
  if (run.menu) return file(false); // stopped already, by a paper
  held = true; input.on = false; input.clear();
  file(false);
  const again = i => { suit(); save(kept); ui.pause(run, kept, on, why); ui.sheet.querySelector(`[data-i="${i}"]`).focus({preventScroll: true}); };
  const on = [
    () => { if (lost) return location.reload(); ui.close(); held = false; input.clear(); input.on = true; },
    // Going home after winning ends the night; going home before that only puts it away.
    () => { held = false; if (run.won && run.stay) { ui.close(); finish(run); } else menu(); },
    () => { kept.mute = !kept.mute; again(2); }, () => { kept.still = !kept.still; again(3); },
  ];
  ui.pause(run, kept, on, why);
}
ui.onPause(() => pause());
// The first village is all a new night needs. The rest of the pictures is nearly always here long before its first leader; on a very slow line the night stands still for it.
let filling = null; // the night that stands still
const short = () => !art.later && (run.t > 72 || run.foes.some(f => f.chief));
async function fill() {
  const mine = filling = run; let lack = null;
  input.on = false; input.clear(); waiting('그림을 마저 받고 있어요');
  try { await loadRest(art); } catch (e) { lack = e; }
  if (gone || filling !== mine) return; // gone home in the meantime
  filling = null; waiting('');
  if (lack?.newer) renew(); else if (lack) pause('그림을 받지 못했어요. 인터넷을 보고 이어 해 주세요'); else if (!held) input.on = true;
}
function callCard() { if (playing && !held && !filling && !run.menu && !run.over) deal(run); }
addEventListener('keydown', e => {
  if (e.code === 'KeyE' && !e.repeat) return callCard();
  if (e.code !== 'Escape' && e.code !== 'KeyP' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  if (held) ui.sheet.querySelector('[data-i="0"]')?.click(); else if (!ui.menu.hidden && !ui.sheet.hidden) shutPaper(); else pause();
});
document.addEventListener('visibilitychange', () => { rest(document.hidden); if (document.hidden) pause(); else reread(); });
addEventListener('pagehide', () => { if (playing && !run.over) file(false); });
let away = false;
addEventListener('blur', () => { away = true; pause(); });
addEventListener('focus', () => { away = false; });
// A phone call or another tab can stop the sound for good; the next touch brings it back.
for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => { away = false; wake(); }, {capture: true, passive: true});
// The picture can be taken away while the rules go on. Wait, then draw everything again; the night itself is safe.
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!stage) return; lost = true; pause(); setTimeout(() => { if (!lost) return; if (playing && !run.over) file(false); location.reload(); }, 4000); });
canvas.addEventListener('webglcontextrestored', () => { if (!stage) return; stage = openStage(canvas, art); lost = false; suit(); if (run) stage.lay(run); });
addEventListener('resize', () => stage?.size());
// The same game in two windows: whoever wrote last is right. A night going on in this one was written down when it lost the focus, so it can be taken up again from the yard. Setting out is called off too.
function reread() {
  if (gone || ours()) return;
  const busy = playing && !run.over, way = off();
  Object.assign(kept, load()); kept.still ??= calm; kept.dim ??= calm; suit();
  if (way) { going++; waiting(''); }
  if (busy) { held = false; menu(); } else if (!ui.menu.hidden) { if (!ui.sheet.hidden) ui.close(); front(); }
  if (busy || way) ui.tell('다른 창에서 놀고 있어서 이 창은 쉬어요');
}
addEventListener('storage', e => { if (e.key === KEY || e.key === null) reread(); });
addEventListener('pageshow', e => { if (e.persisted) reread(); });
document.addEventListener('contextmenu', e => { if (playing) e.preventDefault(); });
document.addEventListener('gesturestart', e => { if (playing && ui.sheet.hidden) e.preventDefault(); });

// ---- what the night says back
// Nobody shouts across the field while a lord is up: what he is about to do has to be seen.
const facing = () => run.boss && !run.boss.dead;
const buzz = ms => { if (!kept.still) navigator.vibrate?.(ms); };
const stop = s => { freezing = Math.max(freezing, s); }, drag = (s, to) => { slow = s; slowTo = to; };
const SIGN = {mite: '붉은 줄이 차기 전에 비켜요', thief: '8초 안에 머리 셋을 베어야 다시 안 붙어요', drake: '똬리가 셋이에요. 하나씩 풀어요'};
const TURN = {drake: ['지나는 자리가 타올라요', '하늘로 날아올라요. 땅에 비친 그늘을 봐요']};
const HABIT = {brute: '줄이 차는 순간 비켜요. 돌에 박으면 어지러워해요', gloom: '올려다볼수록 커져요. 멀어졌다가 작을 때 때려요', bulga: '쇠를 먹고 자라요. 부채꼴 밖으로 나가요', yagwang: '엽전을 훔쳐 달아나요. 쫓아가면 다 돌려받아요'};
const MEET = {fox: '구미호가 구슬을 되찾으러 와요', reaper: '명부를 펼치자 저승사자가 와요'}, FRIEND = {toad: '두꺼비가 독을 막아 주기로 했어요', captive: '풀려난 이가 두목 앞에서 돕기로 했어요'};
function answer(events) {
  let fallen = 0;
  if (events.some(e => e.t === 'town')) ui.hush(); // nothing said of the last village is true of this one; a chain that caught in the gate still is
  for (const e of events) switch (e.t) {
    case 'hit': hear(e.crit ? 'crit' : 'hit'); break;
    case 'fall': if (e.stone) hear('crack'); else fallen++; break;
    case 'glance': hear('glance'); break;
    case 'hop': hear('hop', e.chain); seen.hops++; break;
    case 'box': case 'lid': hear('lid'); break;
    case 'open': hear('open'); break;
    case 'heal': case 'scoop': case 'freeze': hear('heal'); break;
    case 'lamp': hear('lamp'); if (e.fast) { buzz(12); if (!kept.learned.fast) { kept.learned.fast = 1; save(kept); } } break;
    case 'crock': hear('crock'); buzz(8); break;
    case 'meal': hear('heal'); hear('pick'); if (e.id === 'gulp') ui.say('국밥 한 그릇으로 기운을 되찾았어요'); break;
    case 'firework': hear('thump'); hear('blast'); buzz(45); stop(0.05); break;
    case 'hush': hear('gong'); ui.say('부적을 붙였어요. 귀신이 5초 동안 멈춰요'); break;
    case 'grave': hear('slam'); hear('crack'); buzz(40); ui.say('무덤 임자가 깨어났어요. 잡으면 귀한 보물이 나와요'); break;
    case 'zone': hear('ground'); ui.enter(ZONES[e.id].name, ZONES[e.id].line); break;
    case 'wound': hear('wound'); buzz(35); stop(0.05); break;
    case 'shatter': hear('shatter'); stop(0.045); buzz(22); break;
    case 'lasso': hear('lasso'); if (e.n) { stop(Math.min(0.09, 0.03 + e.n * 0.006)); buzz(18); } break;
    case 'blast': if (e.kind === 'thump') { hear('thump'); stop(0.07); buzz(45); } else hear({puff: 'puff', drum: 'drum', bell: 'bell', foxfire: 'foxfire', boulder: 'boulder'}[e.kind] || 'blast'); break;
    case 'slam': case 'crash': case 'squeeze': case 'blow': case 'bite': hear(e.t); buzz(40); break;
    // leaders and lords
    case 'aim': hear('warn'); break;
    case 'rush': hear('omen'); ui.warn(['귀신불 행렬이 두 번 지나가요. 붉은 길에서 비켜요', '큰물이 세 번 떨어져요. 붉은 자리에서 비켜요', '귀신불 행렬이 세 번 지나가요. 붉은 길에서 비켜요'][e.town]); break;
    case 'march': hear('march'); buzz(20); break;
    case 'omen': hear('omen'); ui.say('대장이 오고 있어요'); break;
    case 'left': { const [x, y] = stage.screen(e.x, e.y); ui.say(x > 20 && x < innerWidth - 20 && y > 60 && y < innerHeight - 20 ? '탈이 떨어졌어요. 다가가서 골라요' : '탈이 떨어졌어요. 금빛 화살표를 따라가요'); break; }
    case 'chief': hear('chief'); buzz(30); ui.foe(NAMED[e.id], HABIT[e.id]); break;
    case 'daze': hear('daze'); stop(0.06); break;
    case 'steal': hear('steal'); ui.say(`엽전 ${e.n.toLocaleString('ko-KR')}닢을 훔쳤어요. 달아나기 전에 잡아요`); break;
    case 'mask': hear('mask'); ui.call(TALS[e.id].name, '10초 동안 세 배로 세져요'); break;
    case 'gold': hear('gold'); ui.say(`${TALS[e.id].name}이 금탈이 됐어요`); break;
    case 'boss': hear('boss'); ui.call(NAMED[e.id], SIGN[e.id]); drag(0.8, 0.4); break;
    case 'tier': hear('slam'); hear('open'); stop(0.13); drag(0.7, 0.35); if (TURN[e.id]) ui.say(TURN[e.id][2 - e.tier]); break;
    case 'tie': ui.tied(run.level, e.id, e.show); break;
    case 'inhale': ui.warn('불을 뿜어요. 부채꼴 밖으로 나가요'); break;
    case 'headless': hear('headless'); stop(0.07); buzz(30); break;
    case 'bound': hear('bound'); stop(0.1); buzz(50); ui.say(`머리 ${e.n}개는 이제 다시 안 붙어요`); break;
    case 'lord': hear('gate'); hear('slam'); buzz(80); stop(0.16); drag(1.1, 0.25); if (!e.last) for (const src of outlook(run.town + 1, run.hero.kind)) new Image().src = src; if (!e.last) ui.call('두목을 잡았다', '고갯길이 열렸어요. 일찍 떠나면 별을 얻어요'); break;
    case 'win': hear('win'); hear('slam'); buzz(120); kept.wins++; kept.pass = Math.min(6, Math.max(kept.pass, run.pass + 1)); file(false); break;
    case 'town': stage.lay(run); hear('town'); ui.enter(TOWNS[e.id].name, ['', '갈대밭과 돌탑 사이로 물길이 흘러요', '무너진 성벽 안에 강철이가 잠들어 있어요'][e.id], true); file(false); break;
    case 'midnight': hear('midnight'); if (!run.boss || run.boss.dead) ui.call('축시', // with a lord just come, his name and how to beat him stay; the clock turning red says the rest
      run.town < 2 ? '귀신이 가장 센 때예요. 여기 더 머물기 어려워요' : '귀신이 가장 센 때예요'); break;
    case 'stay': hear('ground'); ui.say('이제부터는 버티는 만큼 기록이에요'); break;
    // those you meet
    case 'asked': hear('asked'); buzz(30); ui.call(NAMED[e.id] || HEROES[e.id].kin, MEET[e.id]); break;
    case 'met': hear('met'); ui.call(HEROES[e.id].name, `${HEROES[e.id].kin}가 놀이패에 들어왔어요`); drag(0.6, 0.3); break;
    case 'friend': hear('friend'); ui.say(FRIEND[e.id]); break;
    // the chain and the weapons
    case 'chain': hear(e.kind, Math.min(1, run.pace / 240)); seen.chain++; break;
    case 'burst': hear('burst'); buzz(60); ui.burst(run, e); drag(0.3, 0.25); break;
    case 'twin': hear('coin'); ui.say(`화수분이 ${RELICS[e.id].name} 하나를 더 내놓았어요`); break;
    case 'veil': hear('fold'); break;
    case 'knell': case 'readout': hear(e.t); buzz(50); stop(0.06); break;
    case 'grow': hear('grow'); ui.grow(run.arms.find(a => a.id === e.id)); drag(1, 0.3); break;
    case 'joy': hear('gong'); if (!facing()) ui.chant('한바탕', true); buzz(30); break;
    // Written down now, not when the paper comes up: closing the game does not undo a fall.
    case 'over': file(true); slow = 1.2; slowTo = 0.25; wait = e.won ? 0.5 : 1.3; hear(e.won ? 'met' : 'lose'); break;
    default: hear(e.t);
  }
  // Ten falls make one sound, and the more there are the higher it rings.
  if (fallen) hear('fall', Math.min(1, fallen / 10 + run.pace / 500));
}
const LESSONS = [
  ['move', L => !L.move, touch ? '왼쪽 화면을 끌어서 달려요' : 'WASD나 방향키로 달려요'],
  // The goblin is nothing without this one, so it comes the moment it can be done and stays until it is.
  ['now', L => !L.own?.dokkaebi && run.hero.kind === 'dokkaebi' && run.tally.first === null && run.hero.vigor >= 1 && !run.hero.air, touch ? '지금 뛰어요! 내려앉으며 땅을 쳐요' : '지금 스페이스! 내려앉으며 땅을 쳐요', 60],
  ['jar', () => run.t < 90 && run.land.places.some(p => p.first && !p.used), '노란 화살표 끝에 공짜 항아리가 있어요'],
  ['own', L => !L.own?.[run.hero.kind] && run.clock < 120, () => HEROES[run.hero.kind].teach],
  ['road', L => !L.road && run.beaten && run.way2, '홍살문을 지나면 다음 고을이에요'],
  ['stone', L => !L.stone && run.t > OPENS && !run.boss && !run.beaten && !run.foes.some(f => f.chief), '준비됐으면 고인돌 곁에 서서 두목을 불러내요'],
  ['hop', L => !L.hop, touch ? '뛰었다 내려앉는 순간 또 뛰면 빨라져요' : '스페이스로 뛰고, 내려앉는 순간 또 뛰면 빨라지고 세져요'],
  ['slide', L => !L.slide && run.clock > 14, `${touch ? '뛰기를' : '스페이스를'} 누르고 있으면 미끄러져요`],
  ['fast', L => !L.fast && run.tally.lamps > 1 && run.tally.lamps < 8, '빨리 달려서 초롱을 켜면 엽전이 더 나와요'],
  ['chain', L => !L.chain && run.chain.all && !run.boss, '꼬리물기가 차면 옆 귀신까지 같이 쓰러져요'],
];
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
  if (lift > seen.heat && run.clock > seen.chant && !facing()) { ui.chant(['얼씨구', '지화자', '좋다'][lift - 1]); hear('chant', lift); seen.chant = run.clock + 5; }
  seen.heat = lift;
  // One at a time, the one that matters most first, for seven seconds and never again tonight. They keep quiet while a place is telling you what it is.
  const now = ui.busy() ? null : LESSONS.find(([id, on, , most = 7]) => on(L) && (seen.told[id] ??= most) > 0);
  if (now && now[0] !== 'move') seen.told[now[0]] -= STEP;
  // The first time the hero's own trick comes off, the crowd says so.
  if (!L.own?.[h.kind] && run.tally.first !== null && (h.kind === 'dokkaebi' || seen.told.own < 4)) { if (!facing()) { ui.chant('좋다'); hear('chant', 2); } (L.own ??= {})[h.kind] = 1; save(kept); }
  ui.hint(now ? typeof now[2] === 'string' ? now[2] : now[2]() : '');
}

let shown = null;
// A plain treasure does not stop the night: it is yours, it says what it is at the side, and you run on. The first jar, and anything finer you have not met, still opens a paper.
const plain = m => m.kind === 'box' && run.jars > 1 && (!RELICS[m.id].grade || RELICS[m.id].grade === 1 && (kept.seen[m.id] || run.relics[m.id] > (m.twin ? 2 : 1)));
function skim() { while (run.menu && plain(run.menu)) { const m = run.menu; choose(run, null); ui.found(run, m); hear('prize', RELICS[m.id].grade); } }
// A paper that stops the game, and every way of answering it.
function ask() {
  const now = run.menu;
  input.on = false; input.clear(); acc = 0;
  const after = () => { if (run.menu === now && !run.over) return ui.show(run, pick, on); if (!run.menu) { ui.close(); input.clear(); input.on = !run.over; shown = null; } };
  const pick = i => { if (run.menu !== now) return; hear('pick'); choose(run, i); after(); };
  const on = {
    again: () => { hear('open'); redraw(run); after(); },
    pass: () => { hear('drop'); choose(run, null); after(); },
    ban: i => { hear('drop'); banish(run, i); after(); },
    rest: () => { hear('pick'); const n = sweep(run); after(); ui.say(`${n}장을 알아서 골랐어요`); },
  };
  ui.show(run, pick, on);
  shown = now; // only once it is there to be answered
  if (now.kind === 'box') hear('prize', RELICS[now.id].grade);
}
// When the game has tied itself in a knot the night is over for this window, and what was written down last is still there.
function shut(why, what) {
  playing = false; ui.close(); ui.hush(); ui.hud.hidden = true; ui.menu.hidden = false; ui.menu.classList.remove('leave'); scene('menu');
  sorry(why, what);
}
// A window left open for days, and the site has a new edition: its pictures do not fit the old one.
function renew() {
  if (playing && !run.over) file(false);
  shut('새 판이 나왔어요', kept.half ? '하던 판은 적어 두었어요. 다시 열면 이어서 할 수 있어요.' : '모아 둔 것은 그대로예요. 다시 열어 주세요.');
}
function tangled() {
  shut('놀이가 엉켜서 멈췄어요', kept.half ? '조금 전까지의 판은 적어 두었어요. 다시 열면 이어서 할 수 있어요.' : '모아 둔 것은 그대로예요. 다시 열고 새로 벌여 주세요.');
}
// One frame that goes wrong is let go; when they all do it is a knot.
let trips = 0;
function frame(now) {
  if (gone) return;
  requestAnimationFrame(frame);
  try { turn(now); trips = 0; } catch (e) {
    if (!trips) console.error(e);
    if (++trips >= 45) tangled();
  }
}
function turn(now) {
  const since = (now - last) / 1000 || 0, real = Math.min(0.05, since);
  last = now;
  if (!run || !playing || lost) return;
  if (!run.menu && !held && !document.hidden) smooth.frame(Math.min(0.25, since));
  if (!filling && !held && !run.menu && !run.over && short()) fill();
  const stopped = held || filling || run.menu;
  if (!stopped && !run.over) {
    let dt = real;
    if (freezing > 0) { freezing -= real; dt = 0; }
    if (slow > 0) { slow -= real; dt *= slowTo; }
    acc += dt;
    while (acc >= STEP && !run.menu && !run.over) { acc -= STEP; step(run, input.read()); teach(); if (run.menu) skim(); }
    if (run.clock > filed + 20) file(false);
  }
  const heard = ripe(run);
  if (heard.length) { answer(heard); stage.react(heard); }
  if (run.menu && run.menu !== shown) ask();
  // Answered before it is shown and settled before anything is drawn, so that nothing wrong with the picture could ever keep a night from ending.
  if (run.over && (wait -= real) <= 0) {
    input.on = false;
    ui.hud.hidden = true; ui.hint(''); ui.hush();
    scene('menu');
    bill();
    playing = false; // only once there is a way on from here
    if (run.unlocked.length) hear('gold');
    hear('print');
    return;
  }
  const lord = run.boss && !run.boss.dead ? run.boss : null;
  scene(run.won ? 'rain' : lord ? lord.sky ? 'sky' : lord.id : 'run', Math.min(1, run.heat * 0.75 + run.foes.length / 900 + (late(run) ? 0.2 : 0)), {caught: run.fold, chief: run.foes.some(f => f.chief), hold: !!stopped});
  stage.draw(stopped ? 0 : run.over ? real * 0.35 : real * (slow > 0 ? slowTo : 1) * (freezing > 0 ? 0.15 : 1), !!run.menu);
  ui.label(run, stage, input.stick, kept);
}
// The sheet at the end. Another window may have put a night away in the meantime, so going again asks before it wipes that.
function bill() {
  const {kind} = run.hero, again = () => {
    const half = about(kept.half);
    if (!half) return start(null, kind);
    ui.sure(kept, half, i => { if (i === null) return bill(); ui.close(); if (i) return start(null, kind); kept.hero = half.hero; save(kept); menu(); leave(kept.half); });
  };
  ui.receipt(run, kept, run.was, run.unlocked, [again, menu]);
}
requestAnimationFrame(frame);
menu();
// The yard is shown whole, not a piece at a time. But a picture that will not come keeps nobody waiting for long.
const ground = new Image();
ground.src = getComputedStyle(document.querySelector('.ground')).backgroundImage.slice(5, -2);
await Promise.race([Promise.allSettled([ground, document.querySelector('.star[data-spot=lead] img')].map(i => i.decode())), new Promise(ok => setTimeout(ok, 5000))]);
if (!gone) { ready = true; waiting(''); document.body.classList.add('ready'); document.body.classList.remove('stuck', 'long'); }
stock();
// The first visit began before there was anyone to keep things, so the keeper is told who is here already, and again whenever somebody new has come. It also sees then whether its box has been emptied.
async function keep() {
  if (!navigator.serviceWorker) return;
  await navigator.serviceWorker.register('./sw.js', {updateViaCache: 'none'});
  keeper = (await navigator.serviceWorker.ready).active;
  report();
}
export const yard = {get run() { return run; }, get stage() { return stage; }, start, kept};
