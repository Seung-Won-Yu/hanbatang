// Everything around the hills: the yard in front (ui/yard.js), the strip while you run (ui/hud.js), papers that stop the game (ui/sheets.js), and the one at the end (ui/end.js).
import {$, brush, cutter, icon} from './ui/bits.js';
import {openHud} from './ui/hud.js';
import {openSheets} from './ui/sheets.js';
import {openYard} from './ui/yard.js';
import {openEnd} from './ui/end.js';
import {RELICS, WAYS} from './rules/goods.js';
import {called} from './rules/run.js';

export function paper(art, onDeal) {
  const menu = $('#menu'), hud = $('#hud'), sheet = $('#sheet'), shout = $('#shout'), cut = cutter(art);
  const sheets = openSheets(art, sheet, cut), yard = openYard(art, menu, sheet, cut, sheets), strip = openHud(art, hud, cut, onDeal), end = openEnd(sheet, sheets);
  const hush = () => { shout.innerHTML = ''; hud.classList.remove('loud', 'coming', 'named'); strip.beside(null); };
  const cry = (html, ms, how) => { hush(); shout.innerHTML = html; hud.classList.add(how); clearTimeout(cry.t); cry.t = setTimeout(hush, ms); };
  return {
    ...sheets, ...yard, ...strip, ...end, menu, hud, sheet,
    // A weapon coming into its last form: a banner across the screen.
    grow: arm => cry(`<div class="banner" style="--a:${arm.c};--b:#17110e"><img src="${icon(arm.id)}" alt=""><img src="${icon(arm.id)}" alt=""><strong>${brush(arm.name)}</strong><p>${arm.line}</p></div>`, 1950, 'loud'),
    // Once a night: the chain has caught, and the night has its name.
    burst: (run, id) => cry(`<div class="burst" style="--c:${WAYS[RELICS[id].way].colour}"><strong>${brush(called(run))}</strong><p>꼬리물기가 터졌어요. 이제 서서 녹여요</p></div>`, 1900, 'loud'),
    call: (text, sub = '') => cry(`<div class="call"><strong>${brush(text)}</strong>${sub ? `<p>${sub}</p>` : ''}</div>`, 2400, 'loud'),
    // Coming into a village or one of its quarters.
    enter: (name, line, big) => cry(`<div class="enter${big ? ' big' : ''}"><strong>${brush(name)}</strong><p>${line}</p></div>`, 2700, 'coming'),
    // A leader: its name and its habit in one small strip, clear of the fight.
    foe: (name, line) => { $('.say', hud).textContent = ''; cry(`<div class="leader"><strong>${brush(name)}</strong><p>${line}</p></div>`, 2700, 'named'); strip.beside(shout.firstElementChild); },
    // A plain word when something outside the game went wrong.
    tell: text => cry(`<div class="enter"><p>${text}</p></div>`, 4200, 'coming'),
    hush,
  };
}
