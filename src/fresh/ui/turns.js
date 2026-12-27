// Whose turn it is to speak. A name takes the middle to itself and a plain word waits for it to go; of several that came meanwhile only the last is still worth saying.
// What has to be seen this instant pushes both aside, and nothing but a `loud` name may take its place before there was time to read it.
const READ = 1800, WORD = 3000;
export function turns({clear, word, now = () => performance.now(), later = (f, ms) => setTimeout(f, ms), drop = t => clearTimeout(t)}) {
  let up = false, hot = 0, held = '', next = null, end, wait, gone;
  const quiet = () => { drop(gone); word(''); };
  const lower = () => { drop(end); up = false; clear(); };
  function put(paint, ms) {
    drop(wait); hot = 0; next = null;
    lower(); quiet(); paint(); up = true;
    end = later(() => { lower(); pass(); }, ms);
  }
  function pass() {
    hot = 0;
    if (next) return put(...next);
    const text = held; held = '';
    if (text) say(text);
  }
  function say(text) {
    if (up || hot > now()) { held = text; return; }
    word(text); drop(gone); gone = later(quiet, WORD);
  }
  return {
    say,
    cry(paint, ms, loud) { if (loud || hot <= now()) put(paint, ms); else next = [paint, ms]; },
    warn(text) {
      lower(); held = ''; hot = 0; say(text);
      hot = now() + READ; drop(wait); wait = later(pass, READ);
    },
    hush() { drop(wait); hot = 0; next = null; held = ''; lower(); quiet(); },
  };
}
