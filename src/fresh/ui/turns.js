// Whose turn it is to speak. A name takes the middle to itself and a plain word waits for it to go; of several that came meanwhile only the last is still worth saying.
// A `loud` name gives way to nothing but another.
// What has to be seen this instant pushes both aside, and nothing but a `loud` name may take its place before there was time to read it.
// While a paper lies on top nobody is heard: what was hardly begun, and what comes meanwhile, is said from its start once the paper has gone.
const READ = 1800, WORD = 3000, HARDLY = 0.6;
export function turns({clear, word, now = () => performance.now(), later = (f, ms) => setTimeout(f, ms), drop = t => clearTimeout(t)}) {
  let up = null, said = null, hot = 0, held = '', next = null, alarm = '', covered = false, end, wait, gone;
  const quiet = () => { drop(gone); said = null; word(''); };
  const lower = () => { drop(end); up = null; clear(); };
  const hardly = (it, ms) => it && now() - it.at < ms * HARDLY;
  function put(name) {
    drop(wait); hot = 0; next = null; alarm = '';
    lower(); quiet(); name.paint(); up = {...name, at: now()};
    end = later(() => { lower(); pass(); }, name.ms);
  }
  function pass() {
    hot = 0; alarm = '';
    if (next) return put(next);
    const text = held; held = '';
    if (text) say(text);
  }
  function say(text) {
    if (covered || up || hot > now()) { held = text; return; }
    word(text); said = {text, at: now()}; drop(gone); gone = later(quiet, WORD);
  }
  function warn(text) {
    held = '';
    if (covered) { alarm = text; return; }
    lower(); hot = 0; say(text);
    alarm = text; hot = now() + READ; drop(wait); wait = later(pass, READ);
  }
  return {
    say, warn,
    cry(paint, ms, loud) {
      const name = {paint, ms, loud};
      if (covered) { if (loud || !next?.loud) next = name; } else if (loud || hot <= now() && !up?.loud) put(name); else next = name;
    },
    cover(on) {
      if (on === covered) return;
      covered = on;
      if (!on) { if (alarm) { const text = held; warn(alarm); held = text; } else pass(); return; } // whatever waits came after the warning, so it is not out of date
      if (!next && hardly(up, up?.ms)) next = up;
      if (!alarm && !held && hardly(said, WORD)) held = said.text;
      drop(wait); hot = 0; lower(); quiet();
    },
    hush() { drop(wait); hot = 0; next = null; held = alarm = ''; lower(); quiet(); },
  };
}
// Takes what has happened off the run, as far as it can be told now. The chain mostly catches on a treasure that has just stopped the game to be looked at:
// that moment keeps, sound and slow motion and all, until the paper is gone.
export function ripe(run) {
  const all = run.events.splice(0), keeps = e => run.menu && e.t === 'burst';
  run.events.push(...all.filter(keeps));
  return all.filter(e => !keeps(e));
}
