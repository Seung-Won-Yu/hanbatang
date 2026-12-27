// Everything around the hills: the yard in front (ui/yard.js), the strip while you run (ui/hud.js), papers that stop the game (ui/sheets.js), and the one at the end (ui/end.js).
import {$, brush, cutter, icon} from './ui/bits.js';
import {openHud} from './ui/hud.js';
import {openSheets} from './ui/sheets.js';
import {openYard} from './ui/yard.js';
import {openEnd} from './ui/end.js';
import {turns} from './ui/turns.js';
import {RELICS, WAYS} from './rules/goods.js';
import {called} from './rules/run.js';

export function paper(art, onDeal) {
  const menu = $('#menu'), hud = $('#hud'), sheet = $('#sheet'), shout = $('#shout'), cut = cutter(art);
  const sheets = openSheets(art, sheet, cut, on => turn.cover(on)), yard = openYard(art, menu, sheet, cut, sheets), strip = openHud(art, hud, cut, onDeal), end = openEnd(sheet, sheets);
  const turn = turns({clear: () => { shout.innerHTML = ''; hud.classList.remove('loud', 'coming', 'named'); strip.beside(null); }, word: strip.word});
  const cry = (html, ms, how, lasts = how !== 'coming') => turn.cry(() => { shout.innerHTML = html; hud.classList.add(how); if (how === 'named') strip.beside(shout.firstElementChild); }, ms, {loud: how === 'loud', lasts});
  const strap = (name, line, picture = '', c = '#d8432c') => cry(`<div class="leader${picture && ' grown'}" style="--c:${c}">${picture}<strong>${brush(name)}</strong><p>${line}</p></div>`, 2700, 'named');
  return {
    ...sheets, ...yard, ...strip, ...end, menu, hud, sheet, say: turn.say, warn: turn.warn, hush: turn.hush,
    // Once a night: the chain has caught, and the night has its name.
    burst: (run, {id, fold}) => cry(`<div class="burst" style="--c:${WAYS[RELICS[id].way].colour}"><strong>${fold > 1 ? brush('한바탕') + ' ' + brush('×' + fold) : brush(called(run))}</strong><p>${fold > 1 ? `꼬리물기가 또 터졌어요. 한 번에 ${fold > 2 ? '세' : '두'} 배로 쓸려요` : '꼬리물기가 터졌어요. 이제 서서 녹여요'}</p></div>`, 1900, 'loud'),
    call: (text, sub = '') => cry(`<div class="call"><strong>${brush(text)}</strong>${sub ? `<p>${sub}</p>` : ''}</div>`, 2400, 'loud'),
    // Coming into a village or one of its quarters.
    enter: (name, line, big) => cry(`<div class="enter${big ? ' big' : ''}"><strong>${brush(name)}</strong><p>${line}</p></div>`, 2700, 'coming', !!big),
    // A leader, or a weapon coming into its last form: a name and what it does in one small strip, clear of the fight.
    foe: strap,
    grow: arm => strap(arm.name, arm.line, `<img src="${icon(arm.id)}" alt="">`, arm.c),
    // A plain word when something outside the game went wrong.
    tell: text => cry(`<div class="enter"><p>${text}</p></div>`, 4200, 'coming', true),
  };
}
