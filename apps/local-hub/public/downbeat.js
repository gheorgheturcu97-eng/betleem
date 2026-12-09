// ⏱ Click + Guide automat, A4 (docs/CLICK-GUIDE-AUTO.md 6.5): where beat 1 is, and the bars that are shorter or longer.
// On every beat of the map (A3), the evidence that it is a bar's 1: the low hit (kick + bass, < 200 Hz) right on it
// and the chord change across it (chroma of the beat before against the beat after), each z-scored where the band
// plays. The bar phase is the one whose beats carry the most evidence; over 8-bar windows the same gives the local
// phase, and a Viterbi over those phases with a high price for each change finds a bar of 2/4 or 7/8 that moves beat 1
// for the rest of the song. Own code; the ideas: Davies & Plumbley 2006 (downbeats from chord changes), Peeters 2007.
import { down, fft } from './beat-map.js';
import { makeGrid, unitOf } from './click-guide.js';

/** STFT reductions at ~22 kHz (Hann 2048, hop 256): the low energy (log, < 200 Hz) and the chroma (55–2000 Hz, each frame summing to 1) */
export function spectra(pcm, rate, { N = 2048, hop = 256 } = {}) {
  const { x, r } = down(pcm, rate), n = Math.max(0, Math.floor((x.length - N) / hop) + 1), H = N / 2;
  const win = new Float64Array(N); for (let j = 0; j < N; j++) win[j] = 0.5 - 0.5 * Math.cos(2 * Math.PI * j / N);
  const pc = new Int8Array(H).fill(-1), lowTop = Math.round(200 * N / r);
  for (let k = 1; k < H; k++) { const f = k * r / N; if (f > 55 && f < 2000) pc[k] = ((Math.round(12 * Math.log2(f / 440)) % 12) + 12) % 12; }
  const re = new Float64Array(N), im = new Float64Array(N), low = new Float32Array(n), chroma = new Float32Array(n * 12);
  for (let i = 0; i < n; i++) {
    const o = i * hop; for (let j = 0; j < N; j++) { re[j] = x[o + j] * win[j]; im[j] = 0; }
    fft(re, im);
    let lo = 0, tot = 0;
    for (let k = 1; k < H; k++) {
      const m = Math.hypot(re[k], im[k]); if (k < lowTop) lo += m;
      if (pc[k] >= 0) { chroma[i * 12 + pc[k]] += m; tot += m; }
    }
    low[i] = Math.log1p(lo); if (tot > 0) for (let c = 0; c < 12; c++) chroma[i * 12 + c] /= tot;
  }
  return { fps: r / hop, n, low, chroma, t0: N / 2 / r };   // frame i is centred at t0 + i / fps
}

/** the frame (fractional) centred at time t */
export const frameAt = (S, t) => (t - (S.t0 || 0)) * S.fps;
/** the mean chroma of frames [a, b) (12 numbers) */
export function chromaMean(S, a, b) {
  const out = new Float64Array(12), i0 = Math.max(0, Math.floor(a)), i1 = Math.min(S.n, Math.max(i0 + 1, Math.floor(b)));
  for (let i = i0; i < i1; i++) for (let c = 0; c < 12; c++) out[c] += S.chroma[i * 12 + c];
  const k = Math.max(1, i1 - i0); for (let c = 0; c < 12; c++) out[c] /= k;
  return out;
}
export const cosDist = (a, b) => { let d = 0, na = 0, nb = 0; for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; } return 1 - d / (Math.sqrt(na * nb) + 1e-9); };

/** the map's beats from 0:00 to `dur`: times bt[i] of the beat numbered k0 + i (beat 0 = the map's bar 1) */
export function beatGrid(map, dur) {
  const g = makeGrid(map), k0 = Math.ceil(g.beatAt(0) - 1e-6), bt = [];
  for (let k = k0; bt.length < 40000; k++) { const t = g.time(k); if (t > dur) break; bt.push(t); }
  return { bt, k0, g };
}

// measured on the 7 songs of 8.2 (2026-12-09): the low hit peaks in the frames centred 0–70 ms after the beat, and the
// chords are split 46 ms after it (a frame is 93 ms long); earlier windows made bar 1 flip with a 3 ms change of the grid
const HIT = [0, 0.07], SPLIT = 0.046;
/** per beat: how much it sounds like a bar's 1 (s), and whether the band plays there (live) */
export function beatEvidence(bt, low, harm = low) {
  const K = bt.length, hit = new Float64Array(K), chg = new Float64Array(K), en = new Float64Array(K), fps = low.fps;
  const flux = new Float32Array(low.n); for (let i = 1; i < low.n; i++) flux[i] = Math.max(0, low.low[i] - low.low[i - 1]);
  for (let k = 1; k < K - 1; k++) {
    const i = Math.round(frameAt(low, bt[k])), m1 = Math.round(frameAt(low, bt[k + 1]));
    let h = 0; for (let j = Math.max(0, Math.round(frameAt(low, bt[k] + HIT[0]))); j <= Math.min(low.n - 1, Math.round(frameAt(low, bt[k] + HIT[1]))); j++) h = Math.max(h, flux[j]); hit[k] = h;
    chg[k] = cosDist(chromaMean(harm, frameAt(harm, bt[k - 1] + SPLIT), frameAt(harm, bt[k] + SPLIT)), chromaMean(harm, frameAt(harm, bt[k] + SPLIT), frameAt(harm, bt[k + 1] + SPLIT)));
    let e = 0, c = 0; for (let j = Math.max(0, i); j < Math.min(low.n, m1); j++) { e += low.low[j]; c++; } en[k] = c ? e / c : 0;
  }
  const sorted = [...en].sort((a, b) => a - b), cut = sorted[Math.floor(0.3 * (K - 1))], live = Array.from(en, (e, k) => k > 0 && k < K - 1 && e > cut);
  const z = x => { let s = 0, q = 0, n = 0; x.forEach((v, k) => { if (live[k]) { s += v; q += v * v; n++; } }); const m = s / Math.max(1, n), sd = Math.sqrt(Math.max(1e-12, q / Math.max(1, n) - m * m)); return Array.from(x, v => (v - m) / sd); };
  const zh = z(hit), zc = z(chg);
  return { s: zh.map((v, k) => v + zc[k]), live, zh, zc };
}

/** the phase scores over beats [i0, i1) (bar lines at map beats ≡ p mod B); null with fewer than 2 bars of band */
function scores(ev, k0, B, i0, i1) {
  const sum = new Float64Array(B), cnt = new Float64Array(B);
  for (let i = Math.max(0, i0); i < Math.min(ev.s.length, i1); i++) if (ev.live[i]) { const p = (((k0 + i) % B) + B) % B; sum[p] += ev.s[i]; cnt[p]++; }
  if (cnt.reduce((a, b) => a + b, 0) < 2 * B) return null;
  return Array.from(sum, (v, p) => cnt[p] ? v / cnt[p] : -9);
}
/** the song's bar phase: { phase (map beats), margin (best − second), scores } */
export function barPhase(ev, k0, B) {
  const sc = scores(ev, k0, B, 0, ev.s.length); if (!sc) return { phase: 0, margin: 0, scores: [] };
  const o = sc.map((v, p) => [v, p]).sort((a, b) => b[0] - a[0]);
  return { phase: o[0][1], margin: Math.round((o[0][0] - (o[1]?.[0] ?? o[0][0])) * 100) / 100, scores: sc.map(v => Math.round(v * 100) / 100) };
}
/** the phase of the music from beat index i0 on, for `bars` bars; null when unclear */
export function localPhase(ev, k0, B, i0, bars = 8) {
  const sc = scores(ev, k0, B, i0, i0 + bars * B); if (!sc) return null;
  const o = sc.map((v, p) => [v, p]).sort((a, b) => b[0] - a[0]);
  return { phase: o[0][1], margin: o[0][0] - o[1][0] };
}

/**
 * Beat 1 moving inside the song (a 2/4 bar in a 4/4 song, a 7/8 bar in 6/8): a Viterbi over the 8-bar local phases,
 * one state per phase, a change costs `cost` (z units, summed per window). Changes are kept only where the new phase
 * holds for at least 8 bars; the phase at the start is free for half the price.
 * → { start (phase at the start), moves: [{ i (beat index where the new bar line falls), from, to, d (beats it moves) }] }
 */
export function phaseChanges(ev, k0, B, phase, { cost = 6, win = 8 } = {}) {
  const starts = []; for (let i = ((phase - k0) % B + B) % B; i < ev.s.length - B; i += B) starts.push(i);
  const W = starts.map(i => scores(ev, k0, B, i, i + win * B));
  let V = Array.from({ length: B }, (_, p) => p === phase ? 0 : -cost / 2); const back = [];   // the start is free, for half the price
  for (let j = 0; j < starts.length; j++) {
    const sc = W[j], row = new Array(B), br = new Array(B);
    for (let p = 0; p < B; p++) {
      let best = -1e18, q0 = p; for (let q = 0; q < B; q++) { const v = V[q] - (q === p ? 0 : cost); if (v > best) { best = v; q0 = q; } }
      row[p] = best + (sc ? sc[p] - Math.max(...sc) : 0); br[p] = q0;
    }
    V = row; back.push(br);
  }
  let p = V.indexOf(Math.max(...V)); const path = new Array(starts.length);
  for (let j = starts.length - 1; j >= 0; j--) { path[j] = p; p = back[j][p]; }
  const start = path.length ? path[0] : phase, out = []; let cur = start;
  for (let j = 1; j < path.length; j++) if (path[j] !== cur) {
    let run = 0; while (j + run < path.length && path[j + run] === path[j]) run++;
    if (run < 8) continue;                                  // a few bars only: not a real move
    const d = ((path[j] - cur) % B + B) % B, i = starts[j] + d;   // the first bar line of the new phase at or after the window
    out.push({ i, from: cur, to: path[j], d }); cur = path[j];
  }
  return { start, moves: out };
}

/** the map with bar 1 on `phase` (beats from its bar 1): offset and the tempo points moved by that many beats */
export function shiftBarOne(map, phase) {
  if (!phase) return map;
  const g = makeGrid(map), B = map.meter[0].beats, p0 = [phase - B, phase, phase + B].find(p => g.time(p) >= -1e-6);   // bar 1 = the first at or after 0:00
  const tempo = map.tempo.map(t => ({ ...t, beat: t.beat - p0 })).filter(t => t.beat > 0);
  tempo.unshift({ beat: 0, bpm: g.bpmAt(p0) });
  return { ...map, tempo, offset: Math.round(Math.max(0, g.time(p0)) * 1000) / 1000 };
}

/**
 * Irregular bars into the map's meter: each { beat (map beat where the new bar line falls), d (beats it moves) } → a bar
 * of d beats (2/4) ending there, or of B + 1 when it moves by a single beat (7/8 in 6/8). The bars around stay B.
 * → { meter, barOf(beat) → 1-based bar number }
 */
export function irregularMeter(B, moves, unit = unitOf(B)) {
  const meter = [{ bar: 1, beats: B, unit }], anchors = [{ beat: 0, bar: 1 }];
  const barAtBeat = k => { let a = anchors[0]; for (const x of anchors) if (x.beat <= k + 1e-6) a = x; return a.bar + Math.floor((k - a.beat) / B + 1e-6); };
  for (const m of [...moves].sort((a, b) => a.beat - b.beat)) {
    const d = ((Math.round(m.d) % B) + B) % B; if (!d) continue;
    const len = d >= 2 ? d : B + d, s = m.beat - len, a = anchors.at(-1);
    if (s < a.beat || Math.abs(((s - a.beat) / B) - Math.round((s - a.beat) / B)) > 1e-6) continue;   // not on the grid as it is now
    const n = a.bar + Math.round((s - a.beat) / B);
    meter.push({ bar: n, beats: len, unit }, { bar: n + 1, beats: B, unit }); anchors.push({ beat: m.beat, bar: n + 1 });
  }
  return { meter: meter.filter((x, i, arr) => !i || x.beats !== arr[i - 1].beats || x.bar === arr[i - 1].bar), barOf: barAtBeat };
}

/** all of A4 on a map: bar 1 from the music; { map, phase, margin, scores, ev, bt, k0 (of the new map), why } */
export function findBarOne(map, { low, harm = low, dur, beats, fixed = false }) {
  const B = beats || map.meter[0].beats, m0 = { ...map, meter: [{ bar: 1, beats: B, unit: map.meter[0].unit || unitOf(B) }] };
  const A = beatGrid(m0, dur), ph = fixed ? { phase: 0, margin: 1, scores: [] } : barPhase(beatEvidence(A.bt, low, harm), A.k0, B);
  const moved = shiftBarOne(m0, ph.phase), G = beatGrid(moved, dur), ev = beatEvidence(G.bt, low, harm);
  return { map: moved, phase: ph.phase, margin: ph.margin, scores: ph.scores, ev, bt: G.bt, k0: G.k0,
    why: fixed ? 'timpul 1 cum era' : `timpul 1 din lovitura de jos și schimbarea de acord (${ph.margin >= 0.3 ? 'clar' : 'nesigur'})` };
}
