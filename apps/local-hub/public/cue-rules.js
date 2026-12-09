// ⏱ Click + Guide automat, 6.7: where a section's cue goes. The owner's marks usually say where the voice comes in;
// the section starts on the real 1 of the bar where the music changes. Rules measured on the 7 pro songs (64/84 cues
// within 1/3 bar of the pro ones, against 20 for the marks as they were). Own code, per bar, in "bar units" from bar 1
// (bar k starts at k; a mark at 3.5 is halfway through the 4th bar). Pure: the caller gives the per-bar features.
// planSections (below) is the whole of 6.7 on a song: the map's beats (A4), the stems' spectra, Whisper's words.
import { chromaMean, cosDist, localPhase, frameAt, spectra, findBarOne, irregularMeter } from './downbeat.js';
import { makeGrid, unitOf } from './click-guide.js';
const median = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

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

// ---------------------------------------------------------------- all the rules on a song (A4 R9, A5 R2 R3 R10)
const KINDS = [[/pre.?(chorus|refren)/i, 'Pre-Chorus'], [/chorus|refren/i, 'Chorus'], [/verse|strof/i, 'Verse'], [/intro/i, 'Intro'],
  [/bridge|punte|pod/i, 'Bridge'], [/instrument/i, 'Instrumental'], [/interlud/i, 'Interlude'], [/outro/i, 'Outro'], [/\btag\b/i, 'Tag'],
  [/all.?in|toți|toti/i, 'All In'], [/last.?time|ultima/i, 'Last Time'], [/ending|final|sf[aâ]r[sș]it/i, 'Ending'], [/break|pauz/i, 'Break'], [/solo/i, 'Solo']];
/** the kind of a section from its name (English or Romanian): 'Verse', 'Chorus', … or null */
export const kindOf = name => KINDS.find(([re]) => re.test(String(name || '')))?.[1] || null;
const CHORUSES = ['Chorus', 'All In', 'Last Time'];
const toks = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(w => w.length > 1);
/** sung lines from timed words [{ s, e, w }]: a gap under 0.9 beat joins (up to 9 words) */
export function sungLines(words, beat) {
  const out = [];
  for (const x of words) { const t = toks(x.w); if (!t.length) continue;
    const l = out.at(-1); if (l && x.s - l.end < 0.9 * beat && l.w.length < 9) { l.w.push(...t); l.end = x.e; } else out.push({ t: x.s, end: x.e, w: t }); }
  return out;
}
/** words from Whisper chunks [{ start, end?, text }], their times spread evenly over each chunk */
export function chunkWords(chunks) {
  const out = [];
  chunks.forEach((c, i) => { const w = String(c.text || '').split(/\s+/).filter(Boolean), end = c.end ?? chunks[i + 1]?.start ?? c.start + 0.5 * w.length, d = Math.max(0.05, end - c.start) / Math.max(1, w.length);
    w.forEach((x, k) => out.push({ s: c.start + k * d, e: c.start + (k + 1) * d, w: x })); });
  return out;
}
/** beat-synchronous chroma, each beat normalised (length 1): Float64Array(K * 12) */
function beatChroma(S, bt) {
  const K = bt.length, X = new Float64Array(K * 12);
  for (let i = 0; i + 1 < K; i++) { const c = chromaMean(S, frameAt(S, bt[i]), frameAt(S, bt[i + 1])), n = Math.hypot(...c) + 1e-9; for (let q = 0; q < 12; q++) X[i * 12 + q] = c[q] / n; }
  return X;
}

/**
 * The owner's sections (marks: [{ t: seconds where it is marked — usually where the voice comes in —, name, p? }]) put
 * where a professional puts the cue (docs/CLICK-GUIDE-AUTO.md 6.7, R1–R10), on the map's beats.
 * In: bt / k0 / B (the map's beats from findBarOne: bt[i] = time of map beat k0 + i, bar lines at beats ≡ 0 mod B),
 * frames (50 ms band level, dB), harm / voc (spectra: band harmony, vocals), ev (beat evidence, for the local phase),
 * words ([{ s, e, w }]).
 * Out: { sections: [{ beat (map beat), bar (0-based bar line of the main grid), dl (beats off it), kind, name, p, why }],
 *        moves: [{ beat, d }] (irregular bars for irregularMeter), first, last }
 */
export function planSections({ marks, bt, k0, B, frames, harm, voc = harm, ev = null, words = [] }, o = {}) {
  const P = { PICK: 0.45, WP: 0.3, WX: 1.5, WD: 0.3, WL: 0.5, NW: 4, RV: 0.95, REP: 0.5, ALN: 0.9, ALNV: 0.85, LOCAL: 0.6, r9: true, r3: true, r10: true, r2: true, ...o };
  const K = bt.length, beatLen = median(bt.slice(1).map((t, i) => t - bt[i])), bar = beatLen * B;
  const tOf = k => { const i = k - k0, a = Math.max(0, Math.min(K - 2, Math.floor(i))); return bt[a] + (i - a) * (bt[a + 1] - bt[a]); };
  const kOf = t => { let a = 0, b = K - 1; if (t <= bt[0]) return k0 + (t - bt[0]) / beatLen; if (t >= bt[b]) return k0 + b + (t - bt[b]) / beatLen;
    while (b - a > 1) { const m = (a + b) >> 1; if (bt[m] <= t) a = m; else b = m; } return k0 + a + (t - bt[a]) / (bt[b] - bt[a]); };
  const xOf = t => kOf(t) / B, nb = Math.max(1, Math.floor((k0 + K - 1) / B));
  const top = Math.max(...frames), lev = Array.from(frames, v => v - top);
  const L = []; for (let j = 0; j < nb; j++) { const a = Math.max(0, Math.floor(tOf(j * B) / 0.05)), b = Math.max(a + 1, Math.floor(tOf((j + 1) * B) / 0.05)), v = lev.slice(a, b).sort((x, y) => x - y); L.push(v.length ? v[Math.floor(0.9 * (v.length - 1))] : -120); }
  const med = median(L.filter(v => v > -40)), first = Math.max(0, L.findIndex(v => v > med - 12)), last = L.reduce((m, v, j) => v > -30 ? j : m, nb - 1);
  const Lc = L.map(v => Math.max(v, med - 24)), avg = (a, i, j) => { let s = 0, n = 0; for (let q = Math.max(0, i); q < Math.min(a.length, j); q++) { s += a[q]; n++; } return n ? s / n : 0; };
  const xo = xOf(Math.max(0, lev.findIndex(v => v > -30)) * 0.05), fm = Math.floor(xo) + (xo - Math.floor(xo) > 0.5 ? 1 : 0);
  const barOf = t => { const x = xOf(t), k = Math.floor(x); return x - k > P.PICK ? k + 1 : k; };
  const lines = sungLines(words, beatLen).filter(l => l.w.length >= 2); lines.forEach(l => { l.bar = barOf(l.t); });
  const startsLine = new Map(); lines.forEach((l, i) => { if (!i || l.t - lines[i - 1].end >= 0.8 * beatLen) if (!startsLine.has(l.bar)) startsLine.set(l.bar, l); });
  const sung = new Array(nb + 8).fill(false); for (const l of lines) for (let k = l.bar; k <= barOf(l.end); k++) if (k >= 0 && k < sung.length) sung[k] = true;
  const CB = Array.from({ length: nb }, (_, j) => chromaMean(harm, frameAt(harm, tOf(j * B)), frameAt(harm, tOf((j + 1) * B))));
  const meanC = (i, j) => { const c = new Float64Array(12); let n = 0; for (let q = Math.max(0, i); q < Math.min(nb, j); q++) { CB[q].forEach((x, z) => c[z] += x); n++; } return n ? c : null; };
  const nov = (k, w = P.NW) => { if (k < 1 || k >= nb - 1) return 0; const a = meanC(k - w, k), b = meanC(k, k + w);
    return (a && b ? 8 * cosDist(a, b) : 0) + Math.abs(avg(Lc, k, k + w) - avg(Lc, k - w, k)) / 6 + Math.abs(avg(sung.map(Number), k, k + w) - avg(sung.map(Number), k - w, k)); };
  const jump = k => k >= 2 && k <= nb - 2 ? avg(L, k, k + 2) - avg(L, k - 2, k) : 0;
  const base = (k, x) => nov(k) + (startsLine.has(k) ? P.WL : 0) - P.WD * Math.abs(k - x) - (x % 1 > 0.15 && x % 1 < 0.85 ? P.WX * Math.abs(k - Math.ceil(x)) : 0);
  // the marks → candidates, with the local beat 1 (a 2/4 or 7/8 bar earlier moved it)
  const items = [];
  for (const m of [...marks].sort((a, b) => a.t - b.t)) {
    const kind = kindOf(m.name); if (!kind) continue;
    let dl = 0;
    if (ev) { const lp = localPhase(ev, k0, B, Math.max(0, Math.round(kOf(m.t - bar)) - k0), 8); if (lp && lp.margin >= P.LOCAL && lp.phase) dl = ((lp.phase + B / 2) % B) - B / 2; }
    const x = (kOf(m.t) - dl) / B, cands = []; for (let k = Math.floor(x - 0.5); k <= Math.floor(x + 1.6); k++) if (k >= 0 && k < nb) cands.push(k);
    if (cands.length) items.push({ ...m, kind, x, dl, cands });
  }
  let secs = [];
  for (const it of items) {
    let k = it.cands.reduce((b, c) => { const v = (((c - fm) % 2 + 2) % 2 === 0 ? P.WP : 0) + base(c, it.x); return v > b.v ? { k: c, v } : b; }, { k: it.cands[0], v: -1e9 }).k, why = 'după muzică';
    if (P.r2 && /Instrumental|Interlude/.test(it.kind) && secs.length) { const s0 = secs.at(-1).k; if ((k - s0) % 8) { k = s0 + Math.ceil((k - s0) / 8 - 1e-9) * 8; why = 'linia de 8 măsuri'; } }
    if (it.kind === 'Intro' && !secs.length) {
      const fl = startsLine.size ? Math.min(...startsLine.keys()) : k;
      if (fl - Math.max(k, fm) < 2) continue;                          // R4: no room: the count-in is the intro
      if (fm - k <= 2) { k = Math.max(k, fm); why = 'unde începe muzica'; }
    }
    const dl = /Instrumental|Interlude/.test(it.kind) && secs.length ? secs.at(-1).dl : it.dl;
    secs.push({ k, kind: it.kind, name: it.name, p: it.p, dl, why, from: it.t });
  }
  // R3: long sections: the chorus again when it repeats, the same section on a big band change, an instrumental with no voice
  const wwin = (a, b) => lines.filter(l => l.bar >= a && l.bar < b).flatMap(l => l.w);
  const overlap = (a, b) => { const s = new Set(b); return a.filter(x => s.has(x)).length / Math.max(1, a.length); };
  const VB = voc ? beatChroma(voc, bt) : null, HB = harm ? beatChroma(harm, bt) : null;
  const vsim = (a, b) => { if (!VB) return 0; let s = 0, n = 0; for (let i = 0; i < 4 * B; i++) { const x = a * B + i - k0, y = b * B + i - k0; if (x < 0 || y < 0 || x >= K - 1 || y >= K - 1) break; let d = 0; for (let q = 0; q < 12; q++) d += VB[x * 12 + q] * VB[y * 12 + q]; s += d; n++; } return n ? s / n : 0; };
  let out = [];
  secs.forEach((s, i) => {
    const nx = i + 1 < secs.length ? secs[i + 1].k : last; out.push(s);
    if (P.r3 && ['Verse', 'Chorus', 'Pre-Chorus', 'Bridge', 'All In'].includes(s.kind) && nx - s.k >= 16)
      for (let j = s.k + 8; j <= nx - 6; j += 8) {
        const wj = wwin(j, j + 4), wk = wwin(s.k, s.k + 4);
        if (s.kind === 'Chorus' && ((wj.length >= 4 && overlap(wj, wk) >= P.REP) || vsim(s.k, j) >= P.RV)) out.push({ k: j, kind: 'Chorus', name: s.name, dl: s.dl, why: 'refrenul din nou' });
        else if (nx - s.k >= 24 && Math.abs(jump(j)) >= 5 && !out.some(o => Math.abs(j - o.k) < 4)) out.push({ k: j, kind: s.kind, name: s.name, dl: s.dl, why: 'formația se schimbă' });
        else if (!sung.slice(j, j + 4).some(Boolean) && sung.slice(j - 4, j).some(Boolean) && s.kind !== 'Instrumental') out.push({ k: j, kind: 'Instrumental', name: 'Instrumental', dl: s.dl, why: 'fără voce' });
      }
  });
  out.sort((a, b) => a.k - b.k);
  // R9: a section that repeats an earlier one starts on the beat where melody + harmony line up best (finds 2/4 bars)
  if (P.r9 && VB && HB) {
    const LW = 4 * B, sim = (a, b, voiceOnly) => { let s = 0; const ia = a - k0, ib = b - k0; if (ia < 0 || ib < 0 || ia + LW >= K || ib + LW >= K) return 0;
      for (let i = 0; i < LW; i++) { let d = 0; for (let q = 0; q < 12; q++) d += VB[(ia + i) * 12 + q] * VB[(ib + i) * 12 + q]; if (!voiceOnly) { for (let q = 0; q < 12; q++) d += HB[(ia + i) * 12 + q] * HB[(ib + i) * 12 + q]; d /= 2; } s += d; } return s / LW; };
    for (let i = 1; i < out.length; i++) {
      const o2 = out[i], cur = o2.k * B + o2.dl, same = out.slice(0, i).filter(o => o.kind === o2.kind || (CHORUSES.includes(o2.kind) && CHORUSES.includes(o.kind)));
      if (!same.length) continue;
      const a0 = same[0].k * B + same[0].dl; let j = cur, jv = cur;
      for (let c = cur - B; c <= cur + Math.floor(1.5 * B); c++) { if (sim(a0, c) > sim(a0, j)) j = c; if (sim(a0, c, true) > sim(a0, jv, true)) jv = c; }
      if (!(sim(a0, j) >= P.ALN) && sim(a0, jv, true) >= P.ALNV) j = jv;
      if ((sim(a0, j) >= P.ALN || sim(a0, j, true) >= P.ALNV) && Math.max(sim(a0, j), sim(a0, j, true)) > Math.max(sim(a0, cur), sim(a0, cur, true)) + 0.02) {
        const kk = Math.floor(j / B + 1e-6); out[i] = { ...o2, k: kk, dl: j - kk * B, why: o2.why + ', aliniat pe prima apariție' };
      }
    }
    out.sort((a, b) => a.k * B + a.dl - (b.k * B + b.dl));
  }
  // R8: the ending on the final hit; R10: an outro after the last chorus has run as long as the first one
  if (out.length) {
    let fin = first; const mx = Math.max(...L.slice(first, last + 1)); for (let j = first; j <= last; j++) if (L[j] > mx - 24) fin = j;
    for (let j = out.at(-1).k + 2; j < Math.min(nb - 1, last + 2); j++) if (L[j + 1] < L[j] - 6) { fin = j; break; }
    if (fin - out.at(-1).k >= 2 && !out.some(o => o.kind === 'Ending')) out.push({ k: fin, kind: 'Ending', name: 'Ending', dl: 0, why: 'înainte să scadă formația' });
  }
  const ci = out.map((o, i) => CHORUSES.includes(o.kind) ? i : -1).filter(i => i >= 0);
  if (P.r10 && ci.length > 1 && out.at(-1).kind === 'Ending' && !out.slice(ci.at(-1)).some(o => /Outro|Tag/.test(o.kind))) {
    const c0 = ci[0], nx = out.slice(c0 + 1).find(o => !CHORUSES.includes(o.kind) || o.why !== 'refrenul din nou'), T = o => o.k * B + o.dl;
    if (nx && nx.kind !== 'Ending') {
      const clen = (T(nx) - T(out[c0])) / B, lc = out[ci.at(-1)], kEnd = (T(lc) + clen * B) / B, end = out.at(-1).k;
      if (end - kEnd >= 3) { const c = []; for (let k = Math.floor(kEnd) - 1; k <= Math.ceil(kEnd); k++) if (k >= lc.k + 4 && k < end - 2) c.push(k);
        if (c.length) { const k = c.reduce((b, x) => nov(x, 2) > nov(b, 2) ? x : b); out.splice(out.length - 1, 0, { k, kind: 'Outro', name: 'Outro', dl: 0, why: 'după ultimul refren' }); } }
    }
  }
  const clean = []; for (const s of out) if (!clean.length || s.k - clean.at(-1).k >= 2) clean.push(s);
  const sections = clean.map(s => ({ beat: s.k * B + s.dl, bar: s.k, dl: s.dl, kind: s.kind, name: s.name, ...(s.p != null ? { p: s.p } : {}), why: s.why, ...(s.from != null ? { from: s.from } : {}), t: tOf(s.k * B + s.dl) }));
  const moves = []; let cur = 0; for (const s of sections) if (((s.dl - cur) % B + B) % B) { moves.push({ beat: s.beat, d: s.dl - cur }); cur = s.dl; }
  return { sections, moves, first, last, fm, bar };
}

/**
 * The plan put on the map: the irregular bars (R9 / local beat 1) go into its meter, every section gets its bar number
 * (1-based) on that map, and a pre-roll (5.5) when the music starts in the first 2 bars (the model wants 2 bars of click,
 * then the cue, before the music). → { map, sections: [{ bar, name, kind, p?, why, t, from? }], preroll }
 */
export function finishPlan(map, plan) {
  const B = map.meter[0].beats, unit = map.meter[0].unit || unitOf(B), im = irregularMeter(B, plan.moves, unit);
  const m2 = { ...map, meter: im.meter }, g = makeGrid(m2);
  const sections = plan.sections.map(s => ({ ...s, bar: im.barOf(s.beat), t: Math.round(g.time(s.beat) * 1000) / 1000 })).filter((s, i, a) => s.bar >= 1 && (!i || s.bar > a[i - 1].bar));
  const preroll = plan.fm >= 2 ? 0 : 2 - Math.max(0, plan.fm);
  if (preroll) m2.preroll = preroll; else delete m2.preroll;
  return { map: m2, sections, preroll };
}

/**
 * All of it for one song (in the Worker): spectra of the parts, bar 1 (A4), the sections (6.7), the map with its odd bars.
 * pcm: { mix, low?, harm?, voc?, band? } (Float32Array, same rate; missing parts are the mix). marks / words: as planSections.
 */
export function planSong({ map, pcm, rate, marks = [], words = [], beats, opts = {} }) {
  const mix = pcm.mix, dur = mix.length / rate;
  const cache = new Map(), spec = x => { if (!cache.has(x)) cache.set(x, spectra(x, rate)); return cache.get(x); };
  const low = spec(pcm.low || mix), harm = spec(pcm.harm || mix), voc = spec(pcm.voc || mix);
  const B = beats || map.meter[0].beats, a4 = findBarOne(map, { low, harm, dur, beats: B, fixed: !!opts.keepBarOne });   // a click with an accent: its bar 1 stays
  const frames = barLevels(pcm.band || mix, rate, [0, 1]).frames;
  const plan = planSections({ marks, bt: a4.bt, k0: a4.k0, B, frames, harm, voc, ev: a4.ev, words }, opts);
  const fin = finishPlan(a4.map, plan);
  return { ...fin, phase: a4.phase, margin: a4.margin, why: a4.why, moves: plan.moves, first: plan.fm };
}
