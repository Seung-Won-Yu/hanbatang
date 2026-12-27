// One stick, one button. Press to jump; keep holding and the landing turns into a slide.
export function listen(pad, button) {
  const keys = new Set(), stick = {id: null, x: 0, y: 0, dx: 0, dy: 0}, state = {tap: false, press: false, slide: false};
  let thumb = null;
  const DIR = {KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0]};
  addEventListener('keydown', e => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (DIR[e.code]) keys.add(e.code);
    else if (e.code === 'Space') { if (e.target.closest?.('button')) return; state.tap = state.press = true; }
    else if (e.key === 'Shift') state.slide = true;
    else return;
    if (api.on) e.preventDefault();
  });
  addEventListener('keyup', e => { if (e.key === 'Meta') keys.clear(); keys.delete(e.code); if (e.code === 'Space') state.press = false; if (e.key === 'Shift') state.slide = false; });
  const down = e => {
    if (e.pointerType === 'mouse' && e.button) return;
    e.preventDefault();
    if (stick.id !== null || e.clientX > innerWidth * 0.62 && e.pointerType !== 'mouse') { thumb = e.pointerId; state.tap = state.press = true; button.classList.add('down'); }
    else { stick.id = e.pointerId; stick.x = e.clientX; stick.y = e.clientY; stick.dx = stick.dy = 0; }
    pad.setPointerCapture(e.pointerId);
  };
  const move = e => {
    if (e.pointerId !== stick.id) return;
    let dx = e.clientX - stick.x, dy = e.clientY - stick.y;
    const d = Math.hypot(dx, dy), far = 52;
    // The base follows a long drag, so turning back is always quick.
    if (d > far) { stick.x += dx * (1 - far / d); stick.y += dy * (1 - far / d); dx *= far / d; dy *= far / d; }
    stick.dx = dx / far; stick.dy = dy / far;
  };
  const up = e => {
    if (e.pointerId === stick.id) { stick.id = null; stick.dx = stick.dy = 0; }
    if (e.pointerId === thumb) { thumb = null; state.press = false; button.classList.remove('down'); }
  };
  pad.addEventListener('pointerdown', down); pad.addEventListener('pointermove', move); pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
  // A paper opening lets go of everything but the keys that are really still down: whoever holds a direction runs on when it closes.
  const clear = () => { stick.id = thumb = null; stick.dx = stick.dy = 0; state.tap = state.press = state.slide = false; button.classList.remove('down'); };
  addEventListener('blur', () => { keys.clear(); clear(); });
  const out = {x: 0, y: 0, tap: false, hold: false, slide: false};
  const api = {
    on: false, stick, clear,
    read() {
      out.x = stick.dx; out.y = stick.dy;
      for (const k of keys) { out.x += DIR[k][0]; out.y += DIR[k][1]; }
      if (Math.hypot(out.x, out.y) < 0.16) out.x = out.y = 0;
      out.tap = state.tap; out.hold = state.press; out.slide = state.slide;
      state.tap = false;
      return out;
    },
  };
  return api;
}
