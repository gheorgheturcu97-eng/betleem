// 🗺 MD&TRACK etapa 8 (2026-12-02): the Song Map. One map per song on its tracks: where each section starts (seconds and
// bar.beat on the tracks' grid), how sure it is, where it came from, and whether a person locked it. It is stored
// in the cues the app always had (song.cues: { t, slide, mark, … }), so the lyrics, the phones, the voice commands and the
// lights keep reading the same thing; this module only adds the bars and the extra fields, and places the slides of a
// section on bar lines (before: spread evenly in seconds, so a slide could change in the middle of a bar).
// Plain module, tested in Node (test/songmap.test.js).

export const SOURCES = { ghid: 'ghidul vorbit', muzica: 'muzica (fără ghid)', pauze: 'pauzele ghidului', ableton: 'Ableton', mana: 'pus de mână', invatat: 'învățat la ⏺', voce: 'vocea cântată', 'ghid+voce': 'ghid, confirmat de voce' };

/** bar.beat (1-based) of a time on the grid { bar, beats, off } */
export function barBeat(t, grid) {
  if (!grid?.bar) return null;
  const beat = grid.bar / (grid.beats || 4), k = Math.round((t - grid.off) / beat);
  return { bar: Math.floor(k / (grid.beats || 4)) + 1, beat: ((k % (grid.beats || 4)) + (grid.beats || 4)) % (grid.beats || 4) + 1 };
}

/**
 * Where the n slides of one section start, from `start` to `end`. With a grid: on bar lines, the bars shared out as
 * evenly as they go (8 bars, 3 slides → 0, 3, 5); a section shorter than one bar per slide falls back to seconds.
 */
export function slideStarts(start, end, n, grid) {
  if (n <= 1) return [start];
  const span = Math.max(0.5, end - start);
  if (grid?.bar > 0) {
    const bars = Math.round(span / grid.bar);
    if (bars >= n && Math.abs(bars * grid.bar - span) < grid.bar * 0.26) return Array.from({ length: n }, (_, j) => start + Math.round(j * bars / n) * grid.bar);
  }
  return Array.from({ length: n }, (_, j) => start + span * j / n);
}

const r2 = x => Math.round(x * 100) / 100;
/**
 * marks [{ t, p, conf?, src?, lock? }] (p = which section of the order) → the cues of the song.
 * starts: the first slide of each section; total: how many slides; other: cues of another song on these tracks (kept);
 * fixed: slide cues a person moved by hand ({ slide, t, fix: true }), kept when they still fall inside their section.
 */
export function buildCues(marks, { starts, total, duration, grid = null, other = [], fixed = [] }) {
  const cues = other.slice();
  marks = marks.filter(m => m.p >= 0 && m.p < starts.length).sort((a, b) => a.t - b.t);
  marks.forEach((m, k) => {
    const from = starts[m.p], to = starts[m.p + 1] ?? total, n = Math.max(1, to - from);
    const nextOther = other.filter(c => c.t > m.t + 0.05).map(c => c.t)[0] ?? Infinity;
    const end = Math.min(marks[k + 1]?.t ?? duration, nextOther);
    const at = slideStarts(m.t, end, n, grid);
    for (let j = 0; j < n; j++) {
      const f = j > 0 && fixed.find(c => c.slide === from + j && c.t > m.t + 0.05 && c.t < end - 0.05);
      const meta = j === 0 ? { mark: true, ...(m.conf != null ? { conf: m.conf } : {}), ...(m.src ? { src: m.src } : {}), ...(m.lock ? { lock: true } : {}) } : f ? { fix: true } : {};
      cues.push({ t: r2(f ? f.t : at[j]), slide: from + j, ...meta });
    }
  });
  return cues.sort((a, b) => a.t - b.t);
}

/**
 * The map of the song now: [{ p, label, t, end, bar, beat, bars, conf, src, lock, slides: [{ slide, t, fix }] }]
 * cues: song.cues · names: [{ p, label }] in the order · starts: first slide of each section.
 */
export function songMap(cues, { names, starts, duration, grid = null }) {
  const own = cues.filter(c => !c.song).sort((a, b) => a.t - b.t);
  const marked = own.filter(c => c.mark);
  const heads = (marked.length ? marked : own.filter(c => starts.includes(c.slide))).filter(c => starts.includes(c.slide));
  const map = heads.map(c => {
    const p = starts.indexOf(c.slide), bb = barBeat(c.t, grid);
    return { p, label: names[p]?.label || '', t: c.t, bar: bb?.bar ?? null, beat: bb?.beat ?? null, conf: c.conf ?? null, src: c.src || '', lock: !!c.lock };
  }).sort((a, b) => a.t - b.t);
  map.forEach((s, k) => {
    s.end = map[k + 1]?.t ?? duration;
    s.bars = grid?.bar ? Math.round((s.end - s.t) / grid.bar) : null;
    const to = starts[s.p + 1] ?? Infinity;
    s.slides = own.filter(c => c.slide >= starts[s.p] && c.slide < to && c.t >= s.t - 0.01 && c.t < s.end - 0.01).map(c => ({ slide: c.slide, t: c.t, fix: !!c.fix }));
  });
  return map;
}

/** a section that needs a look: found by the app with less than 50 % confidence, and not locked */
export const unsure = s => !s.lock && s.conf != null && s.conf < 0.5;
