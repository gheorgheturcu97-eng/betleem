// ⏱ Click + Guide automat, A3 (docs/CLICK-GUIDE-AUTO.md 5.2 and 6.1–6.4): the song map from the audio. Own code, no
// dependencies; the ideas: spectral flux on bands (Bello et al. 2005), tempo from the autocorrelation of the onset curve
// with a log-normal preference (Ellis 2007), beats by dynamic programming (Ellis 2007, „Beat tracking by dynamic
// programming”), and the tempo map as a straight line per segment of beats (like detectBeat in music.js), split only
// where it clearly lowers the error. Pure functions: they run in the analysis Worker (stem-prep.worker.js) and in tests.
//
//   clickMap(pcm, rate, hint)  the pack's own Click track (the surest source, src 'click'): the ticks, sample-exact
//   analyzeMix(pcm, rate, hint) a mix or the sum of the stems (no Click / Cues): onsets → tempo → beats → map
// hint = { bpm, beats, unit } from the library (BPM in counting units: 6/8 at 78 is 156 · 6), to choose double / half.
// Both return { map (cleanMap), beats: [s], conf, why } or null; the meter / bar 1 of a mix is only a guess here (A4).
import { cleanMap, unitOf, makeGrid } from './click-guide.js';

// ---------------------------------------------------------------- small helpers
export function mono(chans) {
  if (!chans?.length) return new Float32Array(0);
  if (chans.length === 1) return chans[0];
  const n = Math.min(...chans.map(c => c.length)), y = new Float32Array(n), g = 1 / chans.length;
  for (const c of chans) for (let i = 0; i < n; i++) y[i] += c[i] * g;
  return y;
}
const median = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
/** about 22 kHz by averaging whole groups of samples (enough for onsets) */
export function down(x, rate) {
  const f = Math.max(1, Math.round(rate / 22050)); if (f === 1) return { x, r: rate };
  const n = Math.floor(x.length / f), y = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < f; j++) s += x[i * f + j]; y[i] = s / f; }
  return { x: y, r: rate / f };
}
export function fft(re, im) {                              // in place, radix 2
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a), h = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let j = 0; j < h; j++) {
        const p = i + j, q = p + h, tr = re[q] * cr - im[q] * ci, ti = re[q] * ci + im[q] * cr;
        re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti;
        const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
      }
    }
  }
}

// ---------------------------------------------------------------- 6.1 the onset curve
/**
 * Spectral flux on 4 bands (< 150 Hz, 150–800, 800–4k, > 4k), log-compressed, the rise against the frame before; frames
 * of 10 ms, Hann windows of 2048 at ~22 kHz. { fps, all, low, t0 } (curve[i] belongs to the time t0 + i / fps).
 */
export function onsetCurve(pcm, rate, { N = 2048, step = 0.01 } = {}) {
  const { x, r } = down(pcm, rate), hop = Math.max(1, Math.round(r * step)), n = Math.max(0, Math.floor((x.length - N) / hop) + 1);
  const win = new Float64Array(N); for (let j = 0; j < N; j++) win[j] = 0.5 - 0.5 * Math.cos(2 * Math.PI * j / N);
  const edge = [150, 800, 4000].map(f => Math.max(2, Math.round(f * N / r))), H = N / 2, cnt = [edge[0] - 1, edge[1] - edge[0], edge[2] - edge[1], H - edge[2]];
  const re = new Float64Array(N), im = new Float64Array(N), prev = new Float64Array(H), all = new Float32Array(n), low = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const o = i * hop; for (let j = 0; j < N; j++) { re[j] = x[o + j] * win[j]; im[j] = 0; }
    fft(re, im);
    const band = [0, 0, 0, 0];
    for (let k = 1; k < H; k++) {
      const m = Math.log1p(10 * Math.hypot(re[k], im[k])), d = m - prev[k]; prev[k] = m;
      if (d > 0 && i) band[k < edge[0] ? 0 : k < edge[1] ? 1 : k < edge[2] ? 2 : 3] += d;
    }
    for (let b = 0; b < 4; b++) band[b] /= Math.max(1, cnt[b]);
    all[i] = band[0] + band[1] + band[2] + band[3]; low[i] = band[0];
  }
  return { fps: r / hop, all: norm(all), low: norm(low), t0: N / 2 / r };
}
/** minus the local mean (±0.25 s), only the rise, divided by its spread */
function norm(c) {
  const n = c.length, out = new Float32Array(n), w = 25; let s = 0, q = 0;
  const pre = new Float64Array(n + 1); for (let i = 0; i < n; i++) pre[i + 1] = pre[i] + c[i];
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - w), b = Math.min(n, i + w + 1); out[i] = Math.max(0, c[i] - (pre[b] - pre[a]) / (b - a)); s += out[i]; q += out[i] * out[i]; }
  const sd = Math.sqrt(Math.max(1e-12, q / Math.max(1, n) - (s / Math.max(1, n)) ** 2)); for (let i = 0; i < n; i++) out[i] /= sd;
  return out;
}

// ---------------------------------------------------------------- 6.2 the local tempo
/**
 * The beat period (frames) from the autocorrelation of the curve on windows of 8 s every 2 s, 60–200 BPM, with a
 * log-normal preference around 110 BPM (an octave wide). With hint.bpm, double / half / ×1.5 are chosen by it.
 * { period (frames, whole song), local: [{ f (frame of the window's middle), p }] }
 */
export function localTempo(o, fps, { prior = 110, hint } = {}) {
  const n = o.length, W = Math.min(n, Math.round(8 * fps)), S = Math.round(2 * fps);
  const lo = Math.floor(60 * fps / 200), hi = Math.min(Math.ceil(60 * fps / 60), W - 1);
  const pref = l => Math.exp(-0.5 * (Math.log2(60 * fps / l / prior)) ** 2);
  const sum = new Float64Array(hi + 2), local = [];
  for (let s = 0; s + W <= n; s += S) {
    const ac = new Float64Array(hi + 2);
    for (let l = lo; l <= hi + 1; l++) { let v = 0; for (let j = s; j + l < s + W; j++) v += o[j] * o[j + l]; ac[l] = v / (W - l); sum[l] += ac[l]; }
    local.push({ f: s + W / 2, p: peakLag(ac, lo, hi, pref) });
  }
  if (!local.length) return null;
  let period = peakLag(sum, lo, hi, pref);
  if (hint?.bpm > 0) {                                // the library (or tap tempo) decides between double and half
    const want = 60 * fps / hint.bpm, cand = [1, 2, 0.5, 1.5, 2 / 3, 3, 1 / 3].map(k => period * k);
    const best = cand.reduce((a, b) => Math.abs(Math.log(b / want)) < Math.abs(Math.log(a / want)) ? b : a);
    if (Math.abs(Math.log(best / want)) < 0.08) { const k = best / period; period = best; for (const w of local) w.p *= k; }
  }
  for (const w of local) {                            // a window that took another level of the same pulse: back to the song's
    for (const k of [2, 0.5, 1.5, 2 / 3]) if (Math.abs(Math.log(w.p * k / period)) < Math.abs(Math.log(w.p / period)) && Math.abs(Math.log(w.p * k / period)) < (k === 2 || k === 0.5 ? 0.25 : 0.06)) w.p *= k;   // an octave off: back even when the tempo moves (a ramp)
  }
  return { period, local };
}
function peakLag(ac, lo, hi, pref) {
  let best = lo, bv = -Infinity;
  for (let l = lo; l <= hi; l++) { const v = (ac[l] + 0.5 * (ac[2 * l] || 0)) * pref(l); if (v > bv) { bv = v; best = l; } }
  const a = ac[best - 1] ?? ac[best], b = ac[best], c = ac[best + 1] ?? ac[best], d = a - 2 * b + c;   // between two lags
  return best + (d < 0 ? Math.max(-0.5, Math.min(0.5, 0.5 * (a - c) / d)) : 0);
}

// ---------------------------------------------------------------- 6.3 the beats
/**
 * Dynamic programming (Ellis 2007): each beat's score is the curve there plus the best earlier beat, minus a penalty
 * for a gap far from the local period (log² of the ratio). Returns the frames of the beats.
 */
export function trackBeats(o, period, { alpha = 100 } = {}) {
  const n = o.length, P = typeof period === 'function' ? period : () => period, C = new Float64Array(n), B = new Int32Array(n).fill(-1);
  for (let t = 0; t < n; t++) {
    const p = P(t), a = Math.max(0, Math.round(t - 2 * p)), b = Math.round(t - p / 2);
    let best = -Infinity, bi = -1;
    for (let u = a; u <= b; u++) { const s = C[u] - alpha * Math.log((t - u) / p) ** 2; if (s > best) { best = s; bi = u; } }
    C[t] = o[t] + (bi >= 0 && best > 0 ? best : 0); B[t] = bi >= 0 && best > 0 ? bi : -1;
  }
  let t = n - 1, bv = -Infinity; for (let u = Math.max(0, Math.round(n - P(n - 1))); u < n; u++) if (C[u] > bv) { bv = C[u]; t = u; }
  const out = []; while (t >= 0) { out.push(t); t = B[t]; }
  return out.reverse();
}
/**
 * The onset frames are 10 ms long and a 2048 window smears an attack over ~90 ms, so single beats are only good to
 * ~10 ms. The whole grid is then moved as one, to the shift (±60 ms) where a short-window flux (512, every 2 ms) lines
 * up best with it: hundreds of beats together find the exact place, one beat alone could not.
 */
export function alignShift(times, pcm, rate) {
  const f = onsetCurve(pcm, rate, { N: 512, step: 0.002 }), at = t => { const i = (t - f.t0) * f.fps, a = Math.floor(i); return a >= 0 && a + 1 < f.all.length ? f.all[a] + (f.all[a + 1] - f.all[a]) * (i - a) : 0; };
  const sc = []; for (let d = -60; d <= 60; d += 2) { let v = 0; for (const t of times) v += at(t + d / 1000); sc.push(v); }
  const b = sc.indexOf(Math.max(...sc)), y0 = sc[b - 1] ?? sc[b], y1 = sc[b], y2 = sc[b + 1] ?? sc[b], den = y0 - 2 * y1 + y2;
  return (-60 + 2 * (b + (den < 0 ? 0.5 * (y0 - y2) / den : 0))) / 1000 + ALIGN_BIAS;
}
/** the short flux peaks this much before the attack itself (measured on a synthetic kick and on the 7 songs of 8.2) */
export const ALIGN_BIAS = 0.0025;

// ---------------------------------------------------------------- 6.4 the tempo map
/** beat numbers for times that may miss a beat here and there (each gap counted in local periods) */
export function numberBeats(times) {
  if (times.length < 2) return times.map((_, i) => i);
  const gaps = []; for (let i = 1; i < times.length; i++) gaps.push(times[i] - times[i - 1]);
  const ks = [0]; let p = median(gaps.slice(0, 16));
  for (let i = 1; i < times.length; i++) { const g = times[i] - times[i - 1], m = Math.max(1, Math.round(g / p)); ks.push(ks[i - 1] + m); if (m === 1) p = 0.8 * p + 0.2 * g; }
  return ks;
}
/** least squares of t against k (degree 1 or 2) on [a, b); { c: [c0, c1, c2], rms } */
function fitPoly(ks, ts, a, b, deg) {
  const m = b - a, k0 = ks[a]; if (m < deg + 1) return { c: [ts[a], 0, 0], rms: Infinity };
  const S = new Float64Array(5), T = new Float64Array(3);
  for (let i = a; i < b; i++) { const k = ks[i] - k0; let p = 1; for (let j = 0; j < 5; j++) { S[j] += p; if (j < 3) T[j] += p * ts[i]; p *= k; } }
  let c;
  if (deg === 1) { const d = S[0] * S[2] - S[1] * S[1]; if (!d) return { c: [ts[a], 0, 0], rms: Infinity }; c = [(T[0] * S[2] - S[1] * T[1]) / d, (S[0] * T[1] - S[1] * T[0]) / d, 0]; }
  else {
    const M = [[S[0], S[1], S[2]], [S[1], S[2], S[3]], [S[2], S[3], S[4]]], det = A => A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]);
    const D = det(M); if (!D) return fitPoly(ks, ts, a, b, 1);
    c = [0, 1, 2].map(j => det(M.map((row, i) => row.map((v, q) => q === j ? T[i] : v))) / D);
  }
  let e = 0; for (let i = a; i < b; i++) { const k = ks[i] - k0, r = ts[i] - (c[0] + c[1] * k + c[2] * k * k); e += r * r; }
  return { c, k0, rms: Math.sqrt(e / m), a, b, deg };
}
/** the best model of a segment: a straight line, or a ramp (the period changing evenly) when it fits clearly better */
function bestFit(ks, ts, a, b) {
  const l = fitPoly(ks, ts, a, b, 1); if (b - a < 4) return l;
  const q = fitPoly(ks, ts, a, b, 2); return l.rms - q.rms > 0.006 ? q : l;
}
/**
 * The segments of a beat list: split in two where it lowers the error by more than 15 ms (each side ≥ 8 beats), again
 * inside each half. Under 0.3 BPM of difference over the whole song = one tempo.
 */
export function tempoSegments(ts, ks = numberBeats(ts), { minBeats = 8, gain = 0.015 } = {}) {
  const segs = [], rec = (a, b, depth) => {
    const whole = bestFit(ks, ts, a, b); let best = null;
    if (depth < 12 && b - a >= 2 * minBeats) for (let s = a + minBeats; s <= b - minBeats; s++) {
      const L = bestFit(ks, ts, a, s), R = bestFit(ks, ts, s, b), rms = Math.sqrt((L.rms ** 2 * (s - a) + R.rms ** 2 * (b - s)) / (b - a));
      if (!best || rms < best.rms) best = { s, rms };
    }
    if (best && whole.rms - best.rms > gain) { rec(a, best.s, depth + 1); rec(best.s, b, depth + 1); } else segs.push(whole);
  };
  if (ts.length < 2) return [];
  rec(0, ts.length, 0);
  const bpms = segs.flatMap(s => [periodAt(s, s.k0 ?? ks[s.a]), periodAt(s, ks[s.b - 1])]).map(p => 60 / p);
  if (Math.max(...bpms) - Math.min(...bpms) < 0.3) return [fitPoly(ks, ts, 0, ts.length, 1)];
  return segs;
}
const periodAt = (s, k) => s.c[1] + 2 * s.c[2] * (k - s.k0);
const timeAt = (s, k) => { const d = k - s.k0; return s.c[0] + s.c[1] * d + s.c[2] * d * d; };
/** a BPM as the map keeps it: to 0.01, a whole number when within 0.05 of it */
export const roundBpm = b => { const r = Math.round(b * 100) / 100; return Math.abs(r - Math.round(r)) < 0.05 ? Math.round(r) : r; };

/**
 * Segments → song map. down = the beat number of a bar's 1 (any bar); beats / unit = the meter (counting units).
 * The map's bar 1 is the first bar that starts at or after 0:00 (as detectBeat: the count-in is a bar of the map too).
 */
export function segmentsToMap(segs, ks, { down = 0, beats = 4, unit = unitOf(beats), src = 'analiza', conf, at } = {}) {
  if (!segs.length) return null;
  const first = segs[0], tOf = k => { const s = segs.find(x => k < ks[x.b - 1] + 1) || segs.at(-1); return timeAt(s, k); };
  let d = down; while (tOf(d - beats) >= -0.02) d -= beats; while (tOf(d) < -0.02) d += beats;
  const tempo = [];
  let sh = 0;                                         // map beat = ks + sh (a change moved to another meeting point shifts the count after it)
  segs.forEach((s, n) => {
    // where two segments meet: on a beat of the first where the second also has a beat (both lines give the same time).
    // With `at` (the onset strength at a time) the meeting point is chosen by the music: the beats around it that are
    // really heard (the analysis can slide into the new tempo a few beats early); without it, the nearest one.
    let ka = s === first ? d : ks[s.a] + sh;
    if (n) {
      const p = segs[n - 1], k0 = ks[s.a], pa = periodAt(s, k0), cands = [];
      for (let j = k0 - 12; j <= k0 + 12; j++) {
        const T = timeAt(p, j - sh), m = k0 + Math.round((T - timeAt(s, k0)) / pa);
        if (Math.abs(timeAt(s, m) - T) < 0.03) cands.push({ j, m, T });
      }
      if (!cands.length) cands.push({ j: k0 + sh, m: k0, T: timeAt(s, k0) });
      const lo = timeAt(p, k0 - 12 - sh), hi = timeAt(s, k0 + 12), score = c => {
        if (!at) return -Math.abs(c.m + sh - c.j) * 1e-3 - Math.abs(c.m - k0);
        let v = 0, q = 0; for (let k = k0 - 40; k < c.j; k++) { const t = timeAt(p, k - sh); if (t >= lo && t < c.T) { v += at(t); q++; } }
        for (let k = c.m; ; k++) { const t = timeAt(s, k); if (t > hi) break; v += at(t); q++; }
        return q ? v / q : 0;
      };
      const best = cands.reduce((x, y) => score(y) > score(x) ? y : x);
      ka = best.j; sh = best.j - best.m;
    }
    const kb = ks[s.b - 1] + 1 + sh, prev = tempo.at(-1)?.bpm;
    let a = roundBpm(60 / periodAt(s, ka - sh));
    if (s.deg === 2 && prev && Math.abs(a / prev - 1) < 0.03) a = prev;   // a ramp grows out of the tempo before it, no jump
    tempo.push({ beat: Math.max(0, ka - d), bpm: a });
    if (s.deg === 2) tempo.push({ beat: Math.max(0, kb - 1 - d), bpm: roundBpm(60 / periodAt(s, kb - 1 - sh)), ramp: true });
  });
  return cleanMap({ tempo, meter: [{ bar: 1, beats, unit }], offset: Math.round(tOf(d) * 1000) / 1000, src, ...(conf != null ? { conf } : {}) });
}

/**
 * A ramp in the map grows evenly in BPM per beat (as in Ableton); the segment fit grows the period evenly. So each ramp
 * is set again on the beats heard: its first beat (±4) and its last tempo, where the map's beats come closest to them.
 */
export function polishRamps(map, ts) {
  if (!map?.tempo.some(p => p.ramp)) return map;
  const g0 = makeGrid(map), idx = ts.map(t => Math.round(g0.beatAt(t))), err = m => { const g = makeGrid(m); let e = 0; ts.forEach((t, i) => { const d = g.time(idx[i]) - t; e += d * d; }); return e; };
  let cur = map;
  cur.tempo.forEach((p, i) => {
    if (!p.ramp || i < 1) return;
    const hold = cur.tempo[i - 1], prevBpm = cur.tempo[i - 2]?.bpm ?? hold.bpm;
    let best = { e: err(cur), m: cur };
    for (let sb = Math.max((cur.tempo[i - 2]?.beat ?? -1) + 1, hold.beat - 4); sb <= Math.min(p.beat - 2, hold.beat + 4); sb++)
      for (let eb = p.bpm * 0.96; eb <= p.bpm * 1.04; eb += p.bpm * 0.002) {
        const tempo = cur.tempo.map((q, j) => j === i - 1 ? { beat: sb, bpm: i >= 2 && Math.abs(hold.bpm / prevBpm - 1) < 0.03 ? prevBpm : hold.bpm } : j === i ? { ...q, bpm: Math.round(eb * 100) / 100 } : q);
        const m = cleanMap({ ...cur, tempo }); if (!m || m.tempo.length !== cur.tempo.length) continue;
        const e = err(m); if (e < best.e) best = { e, m };
      }
    cur = best.m;
  });
  return cur;
}

// ---------------------------------------------------------------- 5.2 the pack's Click
/** the ticks of a click track, sample-exact: [{ t, amp, zc (zero crossings in its first 10 ms: its pitch) }] */
export function clickTicks(pcm, rate) {
  let pk = 0; for (let i = 0; i < pcm.length; i++) { const v = pcm[i] < 0 ? -pcm[i] : pcm[i]; if (v > pk) pk = v; }
  if (!pk) return [];
  const th = pk * 0.12, gap = Math.round(rate * 0.06), w = Math.round(rate * 0.01), out = [];
  for (let i = 0; i < pcm.length; i++) {
    if ((pcm[i] < 0 ? -pcm[i] : pcm[i]) < th) continue;
    let amp = 0, zc = 0; for (let j = i; j < Math.min(pcm.length, i + w); j++) { const v = Math.abs(pcm[j]); if (v > amp) amp = v; if (j > i && (pcm[j] < 0) !== (pcm[j - 1] < 0)) zc++; }
    out.push({ t: i / rate, amp, zc }); i += gap;
  }
  return out;
}
/** which ticks stand out (UP): a period of 2, 3 or 4 ticks where one place is clearly different; null = all alike */
export function accentOf(ticks) {
  if (ticks.length < 12) return null;
  const f = ticks.map(x => x.zc * 1000 + x.amp), best = [];
  for (const n of [4, 3, 2]) {
    const sum = new Array(n).fill(0), c = new Array(n).fill(0); f.forEach((v, i) => { sum[i % n] += v; c[i % n]++; });
    const avg = sum.map((s, i) => s / c[i]), top = Math.max(...avg), rest = avg.filter(v => v !== top), other = rest.length ? Math.max(...rest) : top;
    const spread = Math.max(...f) - Math.min(...f);
    if (spread > 0 && avg.filter(v => v === top).length === 1 && (top - other) / spread > 0.5) best.push({ n, phase: avg.indexOf(top) });
  }
  return best[0] || null;                         // 4 before 3 before 2: a bar accent wins over a beat accent
}
/**
 * The map from the pack's Click (5.2). Slow songs tick eighths with UP on the quarters (the beat = the UP ticks); 6/8
 * ticks eighths with UP on 1 and 4 (the app counts eighths: 156 · 6); fast songs tick quarters with UP on 1.
 * hint = { bpm, beats } from the library decides what the beat is when the click alone cannot tell.
 */
export function clickMap(pcm, rate, hint = {}) {
  const ticks = clickTicks(pcm, rate); if (ticks.length < 16) return null;
  const tks = numberBeats(ticks.map(x => x.t)), acc = accentOf(ticks);
  const gapBpm = 60 / median(ticks.slice(1).map((x, i) => (x.t - ticks[i].t) / (tks[i + 1] - tks[i])));
  // the beat: every tick, or every second one (eighths with UP on the quarters)
  let step = 1;
  // the library's BPM halves the ticks only when it is clearly nearer half, or the click itself says so (UP every second
  // tick). 9 Dec 2026: „Acum e timpul” ticks 83 with 58 in the library (a wrong number): 41.5 is hardly nearer, it was halved
  if (hint.bpm > 0) { const d1 = Math.abs(Math.log(gapBpm / hint.bpm)), d2 = Math.abs(Math.log(gapBpm / 2 / hint.bpm)); step = d2 < d1 && (acc?.n === 2 || d1 - d2 > Math.log(1.3)) ? 2 : 1; }
  else if (acc?.n === 2 && gapBpm > 140) step = 2;
  if (step === 2 && gapBpm / 2 < 50 && !(hint.bpm > 0 && hint.bpm < 55)) step = 1;   // UP on 1 and 3 at 83 is not 41.5 („Acum e timpul”)
  const beats = [2, 3, 4, 6, 7, 9, 12].includes(hint.beats) ? hint.beats : acc?.n === 3 ? 6 : 4, unit = hint.unit || unitOf(beats);
  const ph = step === 2 ? (acc?.n === 2 ? acc.phase : 0) : 0;
  const keep = ticks.map((x, i) => ({ t: x.t, k: tks[i] })).filter(x => step === 1 || ((x.k - ph) % 2 + 2) % 2 === 0);
  const ts = keep.map(x => x.t), ks = keep.map(x => (x.k - ph) / step);
  const segs = tempoSegments(ts, ks);
  // bar 1: the bar accent (UP every 4 ticks = on 1); otherwise the click starts on a bar (8.2: the first tick at 0:00)
  const down = acc?.n === 4 && step === 1 ? acc.phase : acc?.n === 3 && beats === 6 ? acc.phase : ks[0];
  const resid = ts.map((t, i) => { const s = segs.find(x => i < x.b) || segs.at(-1); return Math.abs(t - timeAt(s, ks[i])); });
  const ok = resid.filter(r => r < 0.015).length / resid.length;
  const map = polishRamps(segmentsToMap(segs, ks, { down, beats, unit, src: 'click', conf: Math.round(ok * 100) / 100 }), ts);
  return map && { map, beats: ts, conf: map.conf, accent: acc, step, why: `${ticks.length} ticuri${step === 2 ? ' (optimi)' : ''}${acc ? `, accent din ${acc.n} în ${acc.n}` : ', fără accent'}` };
}

/**
 * One tempo through beat times with mistakes among them: the line t = a + k·p fitted on the first 20 s, then 60 s, 180 s
 * and the whole song (like detectBeat), each time only on the beats within 30 ms of it. { a, p, inl: [bool] }
 */
export function robustLine(ts, p0) {
  let p = p0, a = ts[0], inl = ts.map(() => true);
  for (const span of [20, 60, 180, Infinity, Infinity, Infinity]) {
    const use = ts.map((t, i) => ({ t, i })).filter(x => x.t - ts[0] <= span);
    const tol = span === 20 ? p * 0.25 : 0.03;
    const pts = use.map(x => ({ ...x, k: Math.round((x.t - a) / p) })).filter(x => Math.abs(x.t - (a + x.k * p)) < tol);
    if (pts.length < 8) break;
    let sk = 0, st = 0, skk = 0, skt = 0; for (const x of pts) { sk += x.k; st += x.t; skk += x.k * x.k; skt += x.k * x.t; }
    const m = pts.length, den = m * skk - sk * sk; if (!den) break;
    p = (m * skt - sk * st) / den; a = (st - p * sk) / m;
  }
  inl = ts.map(t => Math.abs(t - (a + Math.round((t - a) / p) * p)) < 0.03);
  return { a, p, inl };
}

// ---------------------------------------------------------------- a mix (or the stems summed)
/**
 * The map from the music itself: onsets (6.1) → tempo (6.2) → beats (6.3, refined to ~1 ms) → segments (6.4).
 * Bar 1: the beat place with the strongest low-band hits (kick on 1) — only a guess until A4; conf says how regular.
 */
export function analyzeMix(pcm, rate, hint = {}) {
  const oc = onsetCurve(pcm, rate); if (oc.all.length < oc.fps * 10) return null;
  const lt = localTempo(oc.all, oc.fps, { hint }); if (!lt) return null;
  const loc = lt.local, P = f => { let i = 0; while (i + 1 < loc.length && loc[i + 1].f <= f) i++; const w = loc[i], v = loc[i + 1]; return v ? w.p + (v.p - w.p) * Math.max(0, Math.min(1, (f - w.f) / (v.f - w.f))) : w.p; };
  const frames = trackBeats(oc.all, f => P(f)); if (frames.length < 16) return null;
  // most studio songs keep one tempo: one straight line through most beats; the beats off it (a quiet bar where the
  // pulse was lost, a fill) are left out. Another tempo is kept only where ≥ 16 beats in a row leave that line AND make a
  // clean line of their own (a real jump or ramp), else the song is one tempo.
  const all = frames.map(f => ({ f, t: oc.t0 + f / oc.fps })), L = robustLine(all.map(x => x.t), lt.period / oc.fps);
  // a stretch of ≥ 16 beats where fewer than 60 % sit on that line (some beats of another tempo meet the line now and
  // then: 90 and 120 meet every 3 beats), and those beats make a clean line of their own
  const share = L.inl.map((_, i) => { let c = 0, n = 0; for (let j = Math.max(0, i - 8); j <= Math.min(all.length - 1, i + 8); j++) { n++; c += L.inl[j] ? 1 : 0; } return c / n; });
  const regions = []; let r0 = -1;
  share.forEach((v, i) => { if (v < 0.6 && r0 < 0) r0 = i; if ((v >= 0.6 || i === share.length - 1) && r0 >= 0) { const r1 = v >= 0.6 ? i : i + 1; if (r1 - r0 >= 12) regions.push([r0, r1]); r0 = -1; } });
  const real = [];
  for (const [a, b] of regions) {
    const part = all.slice(a, b), gaps = part.slice(1).map((x, i) => x.t - part[i].t), L2 = robustLine(part.map(x => x.t), median(gaps));
    if (L2.inl.filter(Boolean).length < 0.8 * part.length || Math.abs(60 / L2.p - 60 / L.p) <= 0.3) {
      // not one other tempo: maybe a ramp (the period moving evenly): a curve through them, clean enough
      const ts2 = part.map(x => x.t), q = fitPoly(numberBeats(ts2), ts2, 0, part.length, 2);
      if (q.rms < 0.02 && Math.abs(q.c[2]) > 1e-4) real.push(part.filter((_, i) => !L.inl[a + i] || i > part.length / 2));
      continue;
    }
    // the stretch starts and ends with beats only the new line explains (one on both lines belongs to the old tempo)
    const own = part.map((_, i) => L2.inl[i] && !L.inl[a + i]), i0 = own.indexOf(true), i1 = own.lastIndexOf(true);
    if (i1 - i0 >= 15) real.push(part.slice(i0, i1 + 1).filter((_, i) => L2.inl[i0 + i]));
  }
  let keep, ks, segs;
  if (!real.length) { keep = all.filter((_, i) => L.inl[i]); ks = keep.map(x => Math.round((x.t - L.a) / L.p)); segs = [fitPoly(ks, keep.map(x => x.t), 0, keep.length, 1)]; }
  else {
    const inReal = new Set(real.flat()), regionOf = x => real.some(r => x.t >= r[0].t - 1e-9 && x.t <= r.at(-1).t + 1e-9);
    keep = all.filter((x, i) => inReal.has(x) || (L.inl[i] && !regionOf(x)));
    ks = numberBeats(keep.map(x => x.t)); segs = tempoSegments(keep.map(x => x.t), ks, { minBeats: 16 });
  }
  const ts = keep.map(x => x.t), beats = [2, 3, 4, 6, 7, 9, 12].includes(hint.beats) ? hint.beats : 4, unit = hint.unit || unitOf(beats);
  const sum = new Array(beats).fill(0); keep.forEach((x, i) => { sum[((ks[i] % beats) + beats) % beats] += oc.low[x.f] || 0; });
  const down = sum.indexOf(Math.max(...sum)), sorted = [...sum].sort((a, b) => b - a);
  const conf = Math.round(keep.length / frames.length * 100) / 100;   // the share of the beats found that sit on the map
  const at = t => { const i = Math.round((t - oc.t0) * oc.fps); return i >= 0 && i < oc.all.length ? Math.max(oc.all[i], oc.all[i - 1] || 0, oc.all[i + 1] || 0) : 0; };
  let map = polishRamps(segmentsToMap(segs, ks, { down, beats, unit, src: 'analiza', conf, at }), keep.map(x => x.t)); if (!map) return null;
  const g0 = makeGrid(map), dur = pcm.length / rate, grid = []; for (let k = 0; k < 20000 && g0.time(k) < dur; k++) grid.push(g0.time(k));
  for (let k = -1; g0.time(k) >= 0; k--) grid.unshift(g0.time(k));
  const d = alignShift(grid, pcm, rate);
  let o = map.offset + d; if (o < 0) o += g0.time(beats) - g0.time(0);   // moved before 0:00: the next bar is bar 1
  map = cleanMap({ ...map, offset: Math.round(o * 1000) / 1000 });
  return { map, beats: grid.map(t => t + d).filter(t => t >= 0), conf, downConf: sorted[1] ? Math.round(sorted[0] / sorted[1] * 100) / 100 : 1, why: `${keep.length} din ${frames.length} bătăi pe grilă` };
}
