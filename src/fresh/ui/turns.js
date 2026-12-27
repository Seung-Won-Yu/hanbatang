// Whose turn it is to speak. A name takes the middle to itself and a plain word waits for it to go; of several plain words that came meanwhile only the last is still worth saying.
// A `loud` name gives way to nothing but another. It and one that `lasts` stay true for a while, so pushed aside before there was time to read them they come back; the name of a place you ran through does not.
// What has to be seen this instant pushes everything aside, and nothing but a `loud` name may take its place before there was time to read it.
// While a paper lies on top nobody is heard: what was hardly begun, and what comes meanwhile, is said from its start once the paper has gone.
const READ = 1800, WORD = 3000, HARDLY = 0.6;
export function turns({clear, word, now = () => performance.now(), later = (f, ms) => setTimeout(f, ms), drop = t => clearTimeout(t)}) {
  let up = null, said = null, hot = 0, held = '', alarm = '', covered = false, end, wait, gone;
  const next = {loud: null, plain: null}, seat = name => name.loud ? 'loud' : 'plain', empty = () => { next.loud = next.plain = null; };
  const quiet = () => { drop(gone); said = null; word(''); };
  const lower = () => { drop(end); up = null; clear(); };
  const hardly = (it, ms) => it && now() - it.at < ms * HARDLY;
  // Pushed aside, it takes a seat and comes back. Whoever sat there came before it and has had longer to be out of date.
  const aside = always => { if (hardly(up, up?.ms) && (always || up.lasts)) next[seat(up)] = up; };
  function put(name) {
    aside(); drop(wait); hot = 0; alarm = '';
    lower(); quiet(); name.paint(); up = {...name, at: now()};
    end = later(() => { lower(); pass(); }, name.ms);
  }
  function pass() {
    hot = 0; alarm = '';
    for (const at of ['loud', 'plain']) if (next[at]) { const name = next[at]; next[at] = null; return put(name); }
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
    aside(); lower(); hot = 0; say(text);
    alarm = text; hot = now() + READ; drop(wait); wait = later(pass, READ);
  }
  return {
    say, warn,
    cry(paint, ms, {loud = false, lasts = loud} = {}) {
      const name = {paint, ms, loud, lasts}, at = seat(name);
      if (!covered && (loud || hot <= now() && !up?.loud)) put(name);
      else if (lasts || !next[at]?.lasts) next[at] = name;
    },
    cover(on) {
      if (on === covered) return;
      covered = on;
      if (!on) { if (alarm) { const text = held; warn(alarm); held = text; } else pass(); return; } // whatever waits came after the warning, so it is not out of date
      aside(true);
      if (!alarm && !held && hardly(said, WORD)) held = said.text;
      drop(wait); lower(); quiet();
    },
    hush() { drop(wait); hot = 0; empty(); held = alarm = ''; lower(); quiet(); },
  };
}
// Takes what has happened off the run, as far as it can be told now. The chain mostly catches on a treasure that has just stopped the game to be looked at:
// that moment keeps, sound and slow motion and all, until the paper is gone.
export function ripe(run) {
  const all = run.events.splice(0), keeps = e => run.menu && e.t === 'burst';
  run.events.push(...all.filter(keeps));
  return all.filter(e => !keeps(e));
}
