// 🧭 MD&TRACK: the program's timeline (2026-12-04). The whole service on one time axis, like an arrangement: each moment of
// the program is a block (a song lasts as long as its tracks, a moment without tracks as long as its planned minutes),
// with gaps between them. This module is only the time maths; control.html draws it. Plain module, tested in Node
// (test/program-timeline.test.js). The bars of a song come from its own grid (songmap.js barBeat / control.html grid()),
// so there is no second tempo map.
//
// A block keeps two things apart (the way an arrangement clip does): where it sits in the program (start, len) and which
// part of its audio it plays (trimA … secs − trimB). Trimming never touches the files. it.tl holds the per-moment
// timeline settings (gap before, trims, fades): saved on the program item, so they sync and undo like the rest.

const num = x => (Number.isFinite(+x) && +x > 0 ? +x : 0);

/** 45 → "0:45", 90 → "1:30", 725 → "12:05", 3750 → "1:02:30" (rounded to the second; never negative) */
export function fmtDur(s) {
  s = Math.max(0, Math.round(+s || 0));
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}
/** a gap: under a minute in seconds ("8 s"), longer as a duration ("1:15") */
export const fmtGap = s => (Math.round(s) < 60 ? Math.max(0, Math.round(s)) + ' s' : fmtDur(s));

/** the bar grid of a song in the time of its tracks ({ bpm, beats, bar, off }), null without a tempo */
export function songGrid(it, beats = 4) {
  const bpm = num(it?.trackBpm) || num(it?.bpm) || num(it?.origBpm);
  if (!bpm) return null;
  return { bpm, beats, bar: 60 / bpm * beats, off: +it?.beatOffset || 0 };
}

/** how fast the tracks play: the program's tempo against the tempo they were recorded in (1 = as recorded) */
export function rateOf(it) {
  const now = num(it?.bpm) || num(it?.origBpm), orig = num(it?.trackBpm) || now;
  return now && orig ? now / orig : 1;
}

/**
 * How long one moment lasts in the program.
 * A song with tracks: the length of its tracks (it.trackSecs), minus the trims, at the program's tempo.
 * Anything else: its planned minutes. { len, secs, planned, trimA, trimB, rate }
 */
export function itemLength(it) {
  const tl = it?.tl || {}, secs = num(it?.trackSecs);
  if (it?.kind === 'song' && secs) {
    const rate = rateOf(it), trimA = Math.min(num(tl.trimA), secs), trimB = Math.min(num(tl.trimB), secs - trimA);
    return { len: (secs - trimA - trimB) / rate, secs, planned: false, trimA, trimB, rate };
  }
  return { len: num(it?.minutes) * 60, secs: 0, planned: true, trimA: 0, trimB: 0, rate: 1 };
}

/**
 * The program on one axis: [{ i, kind, title, start, len, end, gap, planned, music, grid, rate, trimA, trimB, secs }]
 * items: S.setlist (each may carry tl: { gap }). The first block starts at 0 (its gap counts only between moments).
 */
export function layout(items, { beats = 4 } = {}) {
  let t = 0;
  return (items || []).map((it, i) => {
    const L = itemLength(it), gap = i ? num(it?.tl?.gap) : 0, start = t + gap;
    t = start + L.len;
    return { i, kind: it?.kind || 'other', title: it?.title || '', start, len: L.len, end: t, gap, planned: L.planned,
      music: it?.kind === 'song', grid: it?.kind === 'song' ? songGrid(it, beats) : null, rate: L.rate, trimA: L.trimA, trimB: L.trimB, secs: L.secs };
  });
}

/** the block under a program time (in a gap: none) and the time inside it */
export function locate(t, blocks) {
  const k = blocks.findIndex(b => t >= b.start && t < b.end);
  if (k < 0) return { k: -1, block: null, local: 0, gapAfter: blocks.filter(b => b.end <= t).pop() || null };
  const b = blocks[k];
  return { k, block: b, local: t - b.start };
}

/** where a time of the tracks falls in bars, counted down (17.3 = bar 17, beat 3); before bar 1 (a count-in) it goes 0, −1… */
export function barAt(trackT, grid) {
  if (!grid?.bar) return null;
  const beatLen = grid.bar / grid.beats, k = Math.floor((trackT - grid.off) / beatLen + 1e-6);
  return { bar: Math.floor(k / grid.beats) + 1, beat: ((k % grid.beats) + grid.beats) % grid.beats + 1 };
}
/** the time on the tracks where bar.beat starts (1-based) */
export const barToSec = (bar, beat, grid) => grid.off + ((bar - 1) * grid.beats + (beat - 1)) * grid.bar / grid.beats;

/** time inside a block (program seconds) → time on its tracks, and back (trims and tempo) */
export const toTrack = (local, b) => b.trimA + local * (b.rate || 1);
export const fromTrack = (trackT, b) => (trackT - b.trimA) / (b.rate || 1);

/** what the cursor says: „măsura 17.3 · 0:42 în cântare · 12:05 în program” */
export function cursorText(t, blocks) {
  const at = locate(t, blocks), prog = fmtDur(t) + ' în program';
  if (!at.block) return at.gapAfter ? `pauză după „${at.gapAfter.title}” · ${prog}` : prog;
  const b = at.block, inSong = fmtDur(at.local) + (b.music ? ' în cântare' : ' în moment');
  const bb = b.music ? barAt(toTrack(at.local, b), b.grid) : null;          // a song without tracks: on its tempo from 0
  return [bb ? `măsura ${bb.bar}.${bb.beat}` : '', inSong, prog].filter(Boolean).join(' · ');
}

/**
 * The numbers always on top. live: { item, since, now, trackTime? } (since = when that moment went on the screens;
 * trackTime = where its tracks are, when they play). Elapsed = the start of the moment on now + how long it has run.
 */
export function totals(blocks, live = null) {
  const last = blocks[blocks.length - 1], total = last ? last.end : 0;
  const music = blocks.filter(b => b.music).reduce((a, b) => a + b.len, 0);
  let elapsed = 0;
  const b = live && blocks.find(x => x.i === live.item);
  if (b) {
    const ran = Number.isFinite(live.trackTime) && !b.planned ? fromTrack(live.trackTime, b) : live.since ? ((live.now ?? Date.now()) - live.since) / 1000 : 0;
    elapsed = b.start + Math.max(0, Math.min(b.len, ran));
  }
  return { total, music, elapsed, remaining: Math.max(0, total - elapsed) };
}

const plural = (n, one, many) => n === 1 ? '1 ' + one : n + ' ' + many;
/** a selection's total: „3 cântări · 14:05”, „2 cântări, 1 moment · 21:40” (the gaps between them count too) */
export function selectionText(blocks, sel) {
  const picked = blocks.filter(b => sel.includes(b.i));
  if (!picked.length) return '';
  const songs = picked.filter(b => b.music).length, other = picked.length - songs;
  const span = Math.max(...picked.map(b => b.end)) - Math.min(...picked.map(b => b.start));
  const len = picked.reduce((a, b) => a + b.len, 0);
  const what = [songs ? plural(songs, 'cântare', 'cântări') : '', other ? plural(other, 'moment', 'momente') : ''].filter(Boolean).join(', ');
  // side by side: the span (with the gaps between); apart: only their own lengths
  const contiguous = picked.every((b, k) => !k || picked[k - 1].i + 1 === b.i);
  return `${what} · ${fmtDur(contiguous ? span : len)}`;
}

/** the time ruler's step (seconds) so labels stay at least minPx apart: 1 s … 30 min */
export function timeStep(pxPerSec, minPx = 64) {
  return [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600].find(s => s * pxPerSec >= minPx) || 3600;
}
/** the bar ruler's step (bars), like the one-song lane: 1, 2, 4 … 64 */
export function barStep(pxPerBar, minPx = 34) {
  return [1, 2, 4, 8, 16, 32, 64].find(x => x * pxPerBar >= minPx) || 0;
}

// ---- step 2: zoom and scroll. The view is { a, b } in program seconds; null = the whole program.
export const MIN_VIEW = 1.5;                         // a few beats at most tempos
/** a view kept inside the program and no shorter than MIN_VIEW; the whole program (or more) → null */
export function clampView(a, b, total, minLen = MIN_VIEW) {
  if (!(total > 0)) return null;
  const len = Math.min(total, Math.max(minLen, b - a));
  if (len >= total - 1e-6) return null;
  a = Math.max(0, Math.min(total - len, a));
  return { a, b: a + len };
}
const span = (v, total) => v || { a: 0, b: total };
/** zoom by k (< 1 = closer) keeping the point at fraction f of the width (the mouse) where it is */
export function zoomAround(v, total, k, f) {
  const { a, b } = span(v, total), at = a + f * (b - a), len = (b - a) * k;
  return clampView(at - f * len, at - f * len + len, total);
}
/** move along by dt seconds (nothing to move when the whole program shows) */
export function panBy(v, total, dt) { return v ? clampView(v.a + dt, v.b + dt, total) : null; }
/** one block (or a selection) filling the width, with a little room on both sides */
export function fitTo(start, end, total, margin = 0.04) {
  const len = Math.max(MIN_VIEW, end - start), m = len * margin;
  return clampView(start - m, end + m, total);
}
/** bring start…end into the view, keeping the zoom; when it does not fit, zoom out to it */
export function reveal(v, start, end, total) {
  if (!v) return null;
  const len = v.b - v.a;
  if (start >= v.a && end <= v.b) return v;
  if (end - start > len * 0.92) return fitTo(start, end, total);
  const a = start < v.a ? start - len * 0.06 : end - len * 0.94;
  return clampView(a, a + len, total);
}
