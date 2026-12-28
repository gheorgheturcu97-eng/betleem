// ⏯ 28 Dec 2026: the clock of the film on the screens, in one place (the hub keeps it, every screen reads it).
//
// The state: { key, paused, base, since, dur, ended, muted, cmd, at }
//   key    – which film it is: the moment, the slide and the file. A new key = a new film = the clock starts from 0.
//   base   – seconds of film already played when the clock was last set
//   since  – when the clock was last set (ms); while playing, the place = base + (now - since)
//   dur    – how long the film is (the screen with the sound tells it); 0 = not known yet
//   ended  – the film reached its end: ▶ starts it again from the beginning
//   cmd/at – the last thing asked (start, play, pause, seek, restart) and when: the screen with the sound does it once
//
// Before, the clock was started only by a click on the slide. A film reached with the arrow key (next), by a remote, by
// „Singur la … s” or by a macro kept the old clock, so it jumped straight to its end and ▶ did nothing (concert, 27 Dec).

export const isFilm = x => /\.(mp4|webm|mov|m4v)$/i.test(String(x || ''));
/** the film of a slide: 'yt:<id>' for YouTube, the file for a video, '' for anything else */
export const filmOf = sl => !sl ? '' : sl.yt ? 'yt:' + sl.yt : isFilm(sl.image) ? String(sl.image) : '';
/** which film this is: the same film on another slide or in another moment is another showing, so it starts from 0 */
export const filmKey = (itemId, slide, src) => src ? `${itemId ?? ''}|${slide | 0}|${src}` : '';

const num = (x, d = 0) => Number.isFinite(+x) ? +x : d;
/** where the film is now, in seconds */
export function filmPos(v, now = Date.now()) {
  if (!v) return 0;
  const p = Math.max(0, num(v.base) + (v.paused || !v.since ? 0 : (now - num(v.since, now)) / 1000));
  return v.dur > 0 ? Math.min(p, v.dur) : p;
}
/** a new film on the screens: from the beginning, playing */
export const filmStart = (key, muted, now = Date.now()) => ({ key, paused: false, base: 0, since: now, dur: 0, ended: false, muted: !!muted, cmd: 'start', at: now });
/** no film on the screens (only „sound off” is remembered for the next one) */
export const filmNone = muted => ({ key: '', paused: true, base: 0, since: 0, dur: 0, ended: false, muted: !!muted, cmd: '', at: 0 });

/** a button of the player: play, pause, toggle, restart, seek (to `t`, or `by` seconds from here). Returns the new clock. */
export function filmCmd(v, m, now = Date.now()) {
  if (!v || !v.key) return v;                                       // no film on the screens: nothing to do
  const pos = filmPos(v, now), set = o => ({ ...v, ...o, since: now, at: now });
  const fromStart = () => set({ base: 0, paused: false, ended: false, cmd: 'restart' });
  let cmd = m?.cmd; if (cmd === 'toggle') cmd = v.paused || v.ended ? 'play' : 'pause';
  if (cmd === 'restart') return fromStart();
  if (cmd === 'play') return v.ended || (v.dur > 0 && pos >= v.dur - .15) ? fromStart() : v.paused ? set({ base: pos, paused: false, cmd: 'play' }) : v;   // ▶ on a finished film: once more, from the beginning
  if (cmd === 'pause') return v.paused ? v : set({ base: pos, paused: true, cmd: 'pause' });
  if (cmd === 'seek') {
    let t = Number.isFinite(+m.t) ? +m.t : pos + num(m.by);
    t = Math.max(0, Math.min(v.dur > 0 ? Math.max(0, v.dur - .2) : 36000, t));
    return set({ base: t, ended: false, cmd: 'seek' });               // paused stays paused, playing goes on from there
  }
  return v;
}
/** the screens were made black (or the film was taken off) while it played: it waits where it was */
export const filmHold = (v, now = Date.now()) => !v?.key || v.paused ? v : { ...v, base: filmPos(v, now), paused: true, since: now, at: now, cmd: 'pause' };

/**
 * The screen with the sound tells where its film really is: { key, t, dur, ended }.
 * The clock follows it (the other screens are silent pictures that follow the clock), so a film that needed a second to
 * load does not lose its first second, and a film that stalled does not leave the others ahead.
 * Returns the new clock, or the same object when nothing changed (then nothing is sent to the screens).
 */
export function filmReport(v, r, now = Date.now()) {
  if (!v?.key || !r || r.key !== v.key) return v;
  let out = v;
  const dur = num(r.dur); if (dur > 0 && dur <= 36000 && Math.abs(dur - num(v.dur)) > .05) out = { ...out, dur: Math.round(dur * 100) / 100 };
  const t = Math.max(0, Math.min(36000, num(r.t)));
  if (r.ended) return out.ended ? out : { ...out, ended: true, paused: true, base: out.dur || t, since: now };
  if (out.ended || out.paused) return out;                           // paused or finished: the buttons decide, not the screen
  if (Math.abs(t - filmPos(out, now)) > .25) out = { ...out, base: t, since: now };
  return out;
}
