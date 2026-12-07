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
  beats = Math.round(num(it?.trackBeats)) || beats;          // the bar of its tracks, when the click told it (3/4, 6/8…)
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

// ---- step 3: what it.tl may hold. Everything else is dropped, so a broken or hostile value never reaches the program.
export const MAX_XFADE = 30;                         // the longest crossfade between two songs (seconds)
export const FILLS = ['liniste', 'pad', 'nimic'];    // what plays in the gap before a moment: silence (default), the pad, nothing set
const KEY_RE = /^[A-G][#b]?m?$/;
const clampN = (x, lo, hi) => (Number.isFinite(+x) ? Math.min(hi, Math.max(lo, Math.round(+x * 100) / 100)) : 0);
/**
 * it.tl, cleaned: { gap, trimA, trimB, fadeIn, fadeOut, fill, padKey, after }. gap < 0 = the moment starts before the
 * previous one ends (a crossfade; layout allows it only between two songs with tracks). Zeros and defaults are left out;
 * nothing left → undefined (the item carries no tl at all).
 */
export function cleanTl(tl) {
  if (!tl || typeof tl !== 'object') return undefined;
  const out = {};
  const put = (k, v) => { if (v) out[k] = v; };
  put('gap', clampN(tl.gap, -MAX_XFADE, 3600));
  put('trimA', clampN(tl.trimA, 0, 3600)); put('trimB', clampN(tl.trimB, 0, 3600));
  put('fadeIn', clampN(tl.fadeIn, 0, 60)); put('fadeOut', clampN(tl.fadeOut, 0, 60));
  if (FILLS.includes(tl.fill) && tl.fill !== 'liniste') out.fill = tl.fill;
  if (typeof tl.padKey === 'string' && KEY_RE.test(tl.padKey)) out.padKey = tl.padKey;
  if (tl.after === 'asteapta' || tl.after === 'continua') out.after = tl.after;
  // the end loop (vamp): a part of the tracks (track seconds) the song can circle in until it is let go
  const va = clampN(tl.vamp?.a, 0, 3600), vb = clampN(tl.vamp?.b, 0, 3600);
  if (tl.vamp && vb > va + 0.2) out.vamp = { a: va, b: vb };
  const vol = cleanVol(tl.vol); if (vol) out.vol = vol;
  return Object.keys(out).length ? out : undefined;
}
/** tl with some fields changed (0 / '' / null clears one), cleaned — what a drag or the menu sends to the hub */
export const patchTl = (tl, change) => cleanTl({ ...(tl || {}), ...change });

/**
 * The program on one axis: [{ i, kind, title, start, len, end, gap, xfade, fadeIn, fadeOut, fill, padKey, planned, music,
 * grid, rate, trimA, trimB, secs }]. items: S.setlist (each may carry tl). The first block starts at 0 (its gap counts
 * only between moments). A negative gap overlaps the previous block (a crossfade) only when both are songs with tracks,
 * and never by more than MAX_XFADE or either one's length; otherwise it counts as 0.
 */
export function layout(items, { beats = 4 } = {}) {
  let t = 0, prev = null;
  return (items || []).map((it, i) => {
    const L = itemLength(it), tl = it?.tl || {}, raw = Number.isFinite(+tl.gap) ? +tl.gap : 0;
    const music = it?.kind === 'song', tracks = music && !L.planned;
    const canX = i && tracks && prev?.music && !prev.planned;
    const gap = !i ? 0 : raw >= 0 ? raw : canX ? -Math.min(-raw, MAX_XFADE, prev.len, L.len) : 0;
    const start = t + gap;
    t = start + L.len;
    // fades fit inside the block (together no longer than it); a crossfade is at least as long as the overlap
    const fadeIn = Math.min(num(tl.fadeIn), L.len), fadeOut = Math.min(num(tl.fadeOut), L.len - fadeIn);
    const b = { i, kind: it?.kind || 'other', title: it?.title || '', start, len: L.len, end: t, gap, xfade: Math.max(0, -gap),
      fadeIn, fadeOut, fill: FILLS.includes(tl.fill) ? tl.fill : 'liniste', padKey: typeof tl.padKey === 'string' ? tl.padKey : '',
      after: tl.after === 'continua' ? 'continua' : 'asteapta', vamp: tl.vamp || null, vol: cleanVol(tl.vol) || null, planned: L.planned,
      music, grid: music ? songGrid(it, beats) : null, rate: L.rate, trimA: L.trimA, trimB: L.trimB, secs: L.secs, key: it?.key || '' };
    prev = b;
    return b;
  });
}

/** what the gap before a block says: „8 s”, „8 s · pad D”, „crossfade 4 s”; nothing when there is no gap */
export function gapText(b, next = null) {
  if (b.xfade > 0) return 'crossfade ' + fmtGap(b.xfade);
  if (!(b.gap > 0)) return '';
  const key = b.padKey || b.key || next?.key || '';
  return fmtGap(b.gap) + (b.fill === 'pad' ? ' · pad' + (key ? ' ' + key : '') : b.fill === 'nimic' ? ' · nimic' : '');
}

// ---- dragging. Each helper takes the value when the drag started and how far the mouse went (program seconds), and
// returns the new value, snapped: trims and fades to the song's beat, gaps to the second, minutes to the minute.
// alt = free (Alt held): trims 0.01 s, fades and gaps 0.1 s, minutes 15 s.
const snap = (x, step) => Math.round(x / step) * step;
const r2 = x => Math.round(x * 100) / 100;
/** the gap before a block: never under 0, except a crossfade between two songs with tracks */
export function dragGap(gap0, dt, { alt = false, maxOverlap = 0 } = {}) {
  return r2(Math.min(3600, Math.max(-Math.min(maxOverlap, MAX_XFADE), snap(gap0 + dt, alt ? 0.1 : 1)))) + 0;   // never −0
}
/** a trim: side 'A' moves the start of the audio, 'B' its end; in track seconds, onto a beat; at least one beat stays */
export function dragTrim(b, side, dt, { alt = false } = {}) {
  const g = b.grid, beat = g ? g.bar / g.beats : 0.5, keep = Math.max(beat, 0.5), dTrack = dt * (b.rate || 1);
  const onBeat = t => (alt || !g ? r2(t) : r2(g.off + snap(t - g.off, beat)));
  if (side === 'A') {
    const t = onBeat(b.trimA + dTrack);
    return Math.max(0, Math.min(b.secs - b.trimB - keep, t));
  }
  const end = onBeat(b.secs - b.trimB + dTrack);
  return r2(Math.max(0, Math.min(b.secs - b.trimA - keep, b.secs - end)));
}
/** a fade: in program seconds, onto a beat of the song (or 0.1 s); both fades together no longer than the block */
export function dragFade(b, side, dt, { alt = false } = {}) {
  const g = b.grid, step = alt || !g ? 0.1 : g.bar / g.beats / (b.rate || 1);
  const f0 = side === 'in' ? b.fadeIn : b.fadeOut, other = side === 'in' ? b.fadeOut : b.fadeIn;
  return r2(Math.max(0, Math.min(60, b.len - other, snap(f0 + dt, step))));
}
/** a moment without tracks: its right edge changes its planned minutes (at least 15 s) */
export function dragMinutes(min0, dt, { alt = false } = {}) {
  return Math.max(0.25, snap(min0 * 60 + dt, alt ? 15 : 60) / 60);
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

// ---- step 4: playing through the program. One song sounds at a time (the engine holds the song playing and the next one,
// nothing more), so everything here is about one song: where it starts and stops on its tracks, when it fades, and what
// comes after it.

/** where a song plays on its tracks (track seconds): from trimA to secs − trimB; when its fade-out starts (a crossfade
 * into the next one counts as a fade-out at least as long) */
export function playWindow(b, next = null) {
  const start = b.trimA, end = Math.max(start, b.secs - b.trimB), rate = b.rate || 1;
  const fadeOut = Math.max(b.fadeOut, next?.xfade || 0), fadeIn = b.fadeIn;
  return { start, end, fadeIn, fadeOut, fadeOutAt: Math.max(start, end - fadeOut * rate) };
}

/**
 * What happens when block k (an index in blocks) ends: { mode, next, wait, fill, padKey, xfade }
 *  - 'asteapta': it stops and waits (the default, and always before a moment without tracks)
 *  - 'continua': after `wait` seconds (its gap; the fill says what plays in it) the next song starts by itself
 *  - 'final': nothing comes after it
 */
export function afterEnd(blocks, k) {
  const b = blocks[k], n = blocks[k + 1];
  if (!n) return { mode: 'final', next: -1, wait: 0 };
  const stop = { mode: 'asteapta', next: n.i, wait: 0 };
  if (b?.after !== 'continua') return stop;
  if (!(n.music && !n.planned)) return { ...stop, why: 'moment' };     // a prayer, a sermon…: they have no tracks to start
  return { mode: 'continua', next: n.i, wait: Math.max(0, n.gap), fill: n.gap > 0 ? n.fill : 'liniste', padKey: n.padKey || n.key || '', xfade: n.xfade };
}

/** the program time under the cursor → which song to play and from where on its tracks (in a gap or a moment: the next song, from its start) */
export function cursorToSong(t, blocks) {
  const at = locate(t, blocks), b = at.block;
  if (b?.music && !b.planned) return { i: b.i, trackT: toTrack(at.local, b) };
  const n = blocks.find(x => x.music && !x.planned && x.start >= t - 1e-6);
  return n ? { i: n.i, trackT: n.trimA } : null;
}

/** the end loop of a song (track seconds): the one set on it, else its last section, else its last 4 bars, else its last 8 s */
export function vampOf(b, sections = []) {
  const { start, end } = playWindow(b), tl = b.vamp;
  if (tl && tl.b > tl.a && tl.a >= start - 0.01 && tl.b <= end + 0.01) return { ...tl, how: 'pusă' };
  const last = sections.filter(x => x.end > x.start + 0.5 && x.start >= start - 0.01 && x.start < end).pop();
  if (last) return { a: last.start, b: Math.min(end, last.end), how: 'secțiunea', label: last.label || '' };
  const g = b.grid;
  if (g?.bar && end - start > g.bar * 4) {
    const lastBar = g.off + Math.floor((end - g.off) / g.bar + 1e-6) * g.bar;   // the last whole bar line before the end
    if (lastBar - g.bar * 4 >= start) return { a: lastBar - g.bar * 4, b: lastBar, how: '4 măsuri' };
  }
  return { a: Math.max(start, end - 8), b: end, how: '8 s' };
}

// ---- point 9, step 1: the program's volume line under a song (an automation line, as in an arrangement). Points
// [t, g]: t = seconds from the start of the block (program time, so they stay where they are on the timeline when the
// start is trimmed), g = 0..1 of the mixer's level (never louder than the mixer). Between two points the level goes in a
// straight line; before the first and after the last it stays flat; two points at the same t = a jump. No points = 100 %.
export const MAX_VOL_POINTS = 32;
/** tl.vol, cleaned: at most 32 points, sorted by time, numbers rounded; a line that is 100 % everywhere is no line */
export function cleanVol(vol) {
  if (!Array.isArray(vol)) return undefined;
  const pts = vol.filter(p => Array.isArray(p) && Number.isFinite(+p[0]) && Number.isFinite(+p[1]))
    .map(p => [Math.min(3600, Math.max(0, Math.round(+p[0] * 100) / 100)), Math.min(1, Math.max(0, Math.round(+p[1] * 1000) / 1000))])
    .map((p, k) => [...p, k]).sort((x, y) => x[0] - y[0] || x[2] - y[2]).map(p => [p[0], p[1]]).slice(0, MAX_VOL_POINTS);
  return pts.length && pts.some(p => p[1] < 1) ? pts : undefined;
}
/** the level at t (block seconds): 1 without points */
export function envAt(vol, t) {
  if (!vol?.length) return 1;
  if (t < vol[0][0]) return vol[0][1];
  for (let k = vol.length - 1; k >= 0; k--) {
    if (vol[k][0] <= t) {                              // the last point at or before t (after a jump: the new level)
      const n = vol[k + 1]; if (!n || n[0] <= vol[k][0]) return vol[k][1];
      return vol[k][1] + (vol[k + 1][1] - vol[k][1]) * (t - vol[k][0]) / (n[0] - vol[k][0]);
    }
  }
  return vol[vol.length - 1][1];
}
/** a new point at t (it lands on the line where it is clicked unless g is given); returns { vol, k } (k = its index) */
export function addVolPoint(vol, t, g = null) {
  const pts = (vol || []).map(p => [...p]), lvl = g ?? envAt(pts, t);
  let k = pts.findIndex(p => p[0] > t); if (k < 0) k = pts.length;
  if (pts.length >= MAX_VOL_POINTS) return { vol: pts, k: -1 };
  pts.splice(k, 0, [Math.max(0, Math.round(t * 100) / 100), Math.min(1, Math.max(0, Math.round(lvl * 1000) / 1000))]);
  return { vol: pts, k };
}
/** point k moved to (t, g): it stays between its neighbours (it may sit on them: a jump) and inside the block */
export function moveVolPoint(vol, k, t, g, len = Infinity) {
  const pts = (vol || []).map(p => [...p]); if (!pts[k]) return pts;
  const lo = pts[k - 1]?.[0] ?? 0, hi = Math.min(pts[k + 1]?.[0] ?? Infinity, len);
  pts[k] = [Math.round(Math.min(hi, Math.max(lo, t)) * 100) / 100, Math.round(Math.min(1, Math.max(0, g)) * 1000) / 1000];
  return pts;
}
export const removeVolPoint = (vol, k) => (vol || []).filter((_, j) => j !== k).map(p => [...p]);
/** t (block seconds) on the nearest beat of the song (its tracks' grid), or as it is without a grid or with Alt */
export function snapVolTime(t, b, { alt = false } = {}) {
  const g = b?.grid; if (alt || !g?.bar || !g.beats) return Math.max(0, Math.min(b?.len ?? t, t));
  const beat = g.bar / g.beats, tr = toTrack(t, b), k = Math.round((tr - g.off) / beat);
  return Math.max(0, Math.min(b.len, fromTrack(g.off + k * beat, b)));
}
/** the level in words: „70 % · −3,1 dB”, „0 % · liniște” */
export function volText(g) {
  if (!(g > 0.0005)) return '0 % · liniște';
  const db = 20 * Math.log10(g);
  return `${Math.round(g * 100)} % · ${Math.abs(db) < 0.05 ? '0 dB' : (db < 0 ? '−' : '+') + Math.abs(db).toFixed(1).replace('.', ',') + ' dB'}`;
}
