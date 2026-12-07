// ⏱ Click + Guide automat, 6.7: where a section's cue goes. The owner's marks usually say where the voice comes in;
// the section starts on the real 1 of the bar where the music changes. Rules measured on the 7 pro songs (64/84 cues
// within 1/3 bar of the pro ones, against 20 for the marks as they were). Own code, per bar, in "bar units" from bar 1
// (bar k starts at k; a mark at 3.5 is halfway through the 4th bar). Pure: the caller gives the per-bar features.

/** per-bar level (dB, the 90th percentile of 50 ms frames) from mono pcm, and the bar starts in seconds */
export function barLevels(pcm, rate, barTimes) {
  const hop = Math.round(rate * 0.05), fr = [];
  for (let i = 0; i + hop <= pcm.length; i += hop) { let s = 0; for (let j = i; j < i + hop; j++) s += pcm[j] * pcm[j]; fr.push(10 * Math.log10(s / hop + 1e-12)); }
  const out = [];
  for (let k = 0; k + 1 < barTimes.length; k++) {
    const a = Math.max(0, Math.floor(barTimes[k] / 0.05)), b = Math.min(fr.length, Math.ceil(barTimes[k + 1] / 0.05));
    const v = fr.slice(a, b).sort((x, y) => x - y); out.push(v.length ? v[Math.floor(0.9 * (v.length - 1))] : -120);
  }
  return { frames: fr, bars: out };
}

/** R7: the first bar with music: the first 50 ms frame within 30 dB of the song's loudest, in bars; a fraction over 0.5 → the next bar */
export function firstMusicBar(frames, barOf) {
  const top = Math.max(...frames), i = frames.findIndex(v => v > top - 30); if (i < 0) return 0;
  const x = barOf(i * 0.05), k = Math.floor(x); return Math.max(0, x - k > 0.5 ? k + 1 : k);
}

/** novelty at the bar line k: the 4 bars before against the 4 after (level and singing; chroma when the caller has it) */
export function novelty(k, { level = [], sung = [], chroma = null }) {
  const avg = (a, i, j) => { let s = 0, n = 0; for (let q = Math.max(0, i); q < Math.min(a.length, j); q++) { s += a[q]; n++; } return n ? s / n : 0; };
  let v = Math.abs(avg(level, k, k + 4) - avg(level, k - 4, k)) / 6 + Math.abs(avg(sung.map(Number), k, k + 4) - avg(sung.map(Number), k - 4, k));
  if (chroma) {
    const sum = (i, j) => { const c = new Array(12).fill(0); for (let q = Math.max(0, i); q < Math.min(chroma.length, j); q++) chroma[q].forEach((x, n) => c[n] += x); return c; };
    const a = sum(k - 4, k), b = sum(k, k + 4), dot = a.reduce((s, x, n) => s + x * b[n], 0), na = Math.hypot(...a), nb = Math.hypot(...b);
    if (na && nb) v += 8 * (1 - dot / (na * nb));
  }
  return v;
}

/** R1: a line whose first word starts after 45 % of its bar is a pickup (up to 3 beats): it belongs to the next bar */
export const downbeatOf = x => { const k = Math.floor(x); return x - k > 0.45 ? k + 1 : k; };

/** R5 + R6: the bar for a section marked at x. Candidates floor(x−0.5)…floor(x+1.6); the score is the novelty,
 *  +0.5 for a line starting there after a breath, −0.3·distance, +0.3 on even bars counted from the first music bar
 *  (sections come in pairs of 2 bars). A mark in the middle of a bar (15–85 %) means the next bar line: −1.5·|k − ceil(x)|. */
export function placeSection(x, { first = 0, nov = () => 0, breath = () => false } = {}) {
  const f = x - Math.floor(x), mid = f >= 0.15 && f <= 0.85;
  let best = null;
  for (let k = Math.max(0, Math.floor(x - 0.5)); k <= Math.floor(x + 1.6); k++) {
    let s = nov(k) + (breath(k) ? 0.5 : 0) - 0.3 * Math.abs(k - x) + ((k - first) % 2 === 0 ? 0.3 : 0);
    if (mid) s -= 1.5 * Math.abs(k - Math.ceil(x));
    if (!best || s > best.s) best = { k, s };
  }
  return best.k;
}

/** R4: an intro only with at least 2 bars of music before the first line; it starts at the first music bar */
export const introBar = (first, firstLine) => firstLine - first >= 2 ? first : null;

/** R8: the ending: the last bar before the band drops more than 6 dB, looked for from the last section + 2 */
export function endingBar(level, from) {
  for (let k = Math.max(1, from); k < level.length; k++) if (level[k - 1] - level[k] > 6) return k - 1;
  return null;
}

/** at the end: a section less than 2 bars after the one before goes */
export function dropClose(marks) {
  const out = []; for (const m of [...marks].sort((a, b) => a.bar - b.bar)) if (!out.length || m.bar - out.at(-1).bar >= 2) out.push(m);
  return out;
}

/** all of it for a list of marks [{x, p, line?}] (x in bars, `line` = where its first sung word starts, in bars) */
export function placeCues(marks, { level = [], sung = [], chroma = null, frames = null, barOf = null, breathBars = [] } = {}) {
  const first = frames && barOf ? firstMusicBar(frames, barOf) : 0, br = new Set(breathBars);
  const nov = k => novelty(k, { level, sung, chroma });
  const out = dropClose(marks.map(m => ({ ...m, bar: placeSection(m.line != null ? downbeatOf(m.line) : m.x, { first, nov, breath: k => br.has(k) }) })));
  return { marks: out, first, moved: out.filter(m => Math.abs(m.bar - m.x) >= 0.5).map(m => ({ p: m.p, from: m.x, to: m.bar })) };
}
