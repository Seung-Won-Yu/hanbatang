// Small things every paper is made of.
import {brush, half, icon, outline, sheet} from '../art.js';
import {GRADES, MOST, RELICS, WAYS} from '../rules/goods.js';

export const $ = (s, r = document) => r.querySelector(s);
export const won = n => Math.round(n).toLocaleString('ko-KR');
export const pct = v => `${Math.round(v * 100)}%`;
export const time = t => { const s = Math.max(0, Math.floor(t)); return `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; };
const shut = word => { const c = word.charCodeAt(word.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 > 0; };
// 을 after a closed syllable, 를 after an open one; and 이 or 가 the same way.
export const them = word => word + (shut(word) ? '을' : '를');
export const they = word => word + (shut(word) ? '이' : '가');
// A button that also answers a second finger while the first is still on the stick, which a click does not.
export const press = (el, act) => {
  let by = null;
  el.addEventListener('pointerdown', e => { if (!e.button) by = e.pointerId; });
  el.addEventListener('pointerup', e => { if (e.pointerId !== by) return; by = null; if (el.contains(document.elementFromPoint(e.clientX, e.clientY))) act(); });
  el.addEventListener('click', e => { if (!e.detail) act(); });
};
export const mark = way => `<i class="way" style="--c:${WAYS[way].colour}">${WAYS[way].name}</i>`;
// A chain treasure says how it spreads; the rest say how much of what.
export const does = id => { const f = RELICS[id]; return f.grade === 2 ? WAYS[f.way].line + (f.also ? `. ${f.also}` : '') : f.say; };
export const facts = rows => rows.length ? `<dl class="facts">${rows.map(([a, b, c]) => `<div><dt>${a}</dt><dd>${b === '' ? '' : `<s>${b}</s>`}<b>${c}</b></dd></div>`).join('')}</dl>` : '';
export const relicRow = (run, id, i, price, off, veiled) => {
  const f = RELICS[id], n = run.relics[id] || 0;
  if (veiled) return `<button class="row veiled" data-i="${i}" ${off ? 'disabled' : ''} style="--c:#6d5a48"><span class="pic"><i class="sack"></i></span><span class="txt"><strong>보자기에 싸인 보물</strong><p>사야 무엇인지 알 수 있어요</p></span><b class="price">${price}</b></button>`;
  return `<button class="row" data-i="${i}" ${off ? 'disabled' : ''} style="--c:${WAYS[f.way].colour}"><span class="pic"><img src="${icon(id)}" alt=""></span><span class="txt"><small>${mark(f.way)}${f.grade ? GRADES[f.grade].name : ''}${n ? `<i class="own">${n}개 있음</i>` : ''}</small><strong>${brush(f.name)}</strong><p>${does(id)}. ${f.now(n + 1)}</p></span>${price ? `<b class="price">${price}</b>` : ''}</button>`;
};
// A picture cut from the table sheet, for things that have no icon of their own.
export const cutter = art => (name, px) => { const s = art.sheets.table, f = s.f[name], k = px / Math.max(f[2], f[3]), {id, top, tall} = half(s, f[1]); return `<i class="cut" style="width:${f[2] * k}px;height:${f[3] * k}px;background:url(${sheet(id)}) ${-f[0] * k}px ${(top - f[1]) * k}px/${s.w * k}px ${tall * k}px"></i>`; };

const glyph = c => { const o = outline(c); return o ? `<svg viewBox="0 0 ${o[0]} 500" style="width:${(o[0] / 500).toFixed(3)}em"><path d="${o[1]}"/></svg>` : c; };
// Numbers in the same hand as the names. Only the figures that changed are drawn again.
export function figures(el, text) {
  if (el.told === text) return;
  while (el.children.length > text.length) el.lastChild.remove();
  while (el.children.length < text.length) el.append(document.createElement('i'));
  for (let i = 0; i < text.length; i++) { const box = el.children[i]; if (box.told !== text[i]) { box.told = text[i]; box.innerHTML = glyph(text[i]); } }
  el.told = text;
}
export const number = text => `<span class="fig" role="img" aria-label="${text}">${[...String(text)].map(c => `<i>${glyph(c)}</i>`).join('')}</span>`;
export {brush, icon};
// How full the chain is, in the same words on the field and on paper.
export const linked = ({fold, all}) => fold > 1 ? `×${fold}` : all >= MOST - 0.001 ? '가득' : pct(all);
