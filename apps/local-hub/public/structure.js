// ✦ MD&TRACK etapa 7 (2026-12-02): the structure of a song WITHOUT a spoken guide, from the music itself.
// Own code (ideas from music-structure research: chroma features, a self-similarity matrix between bars and a
// "checkerboard" novelty curve, Foote 2000; no code copied). Plain module: runs in the stem-prep Worker and in Node tests.
//   1. per bar (on the song's grid): which notes sound (12 pitch classes, "chroma") and how loud it is
//   2. how alike every bar is to every other bar → where the music changes (boundaries, at least 4 bars apart)
//   3. parts that sound alike get the same letter (A, B, A, B, C, B); then names: the loudest part that comes back is
//      the chorus, the one before it the verse, a short repeated part right before the chorus the pre-chorus,
//      a new part late in the song the bridge, quiet parts at the ends intro / final
//   4. each section gets a confidence; under 50 % it is offered unticked ("de verificat")

/** in-place radix-2 FFT (re, im: Float64Array of length 2^k) */
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ur = re[i + k], ui = im[i + k], xr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, xi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
        re[i + k] = ur + xr; im[i + k] = ui + xi; re[i + k + len / 2] = ur - xr; im[i + k + len / 2] = ui - xi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}

/** per bar: { chroma: Float64Array(12) (unit length), energy (RMS) }. grid: { bar, off } seconds. */
export function barFeatures(pcm, sr, grid) {
  const N = 4096, hop = 2048, win = new Float64Array(N);
  for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
  const pc = new Int8Array(N / 2).fill(-1);
  for (let k = 1; k < N / 2; k++) { const f = k * sr / N; if (f >= 55 && f <= 2000) pc[k] = ((Math.round(12 * Math.log2(f / 440) + 69) % 12) + 12) % 12; }
  const nBars = Math.max(0, Math.floor((pcm.length / sr - grid.off) / grid.bar));
  const bars = Array.from({ length: nBars }, () => ({ chroma: new Float64Array(12), energy: 0, n: 0 }));
  const re = new Float64Array(N), im = new Float64Array(N);
  for (let s = 0; s + N <= pcm.length; s += hop) {
    const b = Math.floor(((s + N / 2) / sr - grid.off) / grid.bar); if (b < 0 || b >= nBars) continue;
    for (let i = 0; i < N; i++) { re[i] = pcm[s + i] * win[i]; im[i] = 0; }
    fft(re, im);
    const c = bars[b].chroma;
    for (let k = 1; k < N / 2; k++) if (pc[k] >= 0) c[pc[k]] += Math.hypot(re[k], im[k]);
  }
  for (let b = 0; b < nBars; b++) {
    const a = Math.max(0, Math.round((grid.off + b * grid.bar) * sr)), e = Math.min(pcm.length, Math.round((grid.off + (b + 1) * grid.bar) * sr));
    let sum = 0; for (let i = a; i < e; i++) sum += pcm[i] * pcm[i];
    bars[b].energy = Math.sqrt(sum / Math.max(1, e - a));
    const c = bars[b].chroma; let n = 0; for (const v of c) n += v * v; n = Math.sqrt(n) || 1; for (let k = 0; k < 12; k++) c[k] /= n;
  }
  return bars.map(({ chroma, energy }) => ({ chroma, energy }));
}

const cos = (a, b) => { let s = 0; for (let k = 0; k < 12; k++) s += a[k] * b[k]; return s; };

/** bars → [{ startBar, endBar (exclusive), letter, kind, n, conf, why }] */
export function structure(bars, { minBars = 4, kernel = 4 } = {}) {
  const n = bars.length; if (n < minBars * 2) return [];
  const eMax = Math.max(1e-9, ...bars.map(b => b.energy));
  const S = Array.from({ length: n }, (_, i) => Float64Array.from({ length: n }, (_, j) => 0.8 * cos(bars[i].chroma, bars[j].chroma) + 0.2 * (1 - Math.abs(bars[i].energy - bars[j].energy) / eMax)));
  // novelty: a checkerboard kernel slid along the diagonal (high where the past and the future sound different)
  const nov = new Float64Array(n);
  for (let b = 1; b < n; b++) {
    let s = 0, c = 0;
    for (let i = -kernel; i < kernel; i++) for (let j = -kernel; j < kernel; j++) {
      const x = b + i, y = b + j; if (x < 0 || y < 0 || x >= n || y >= n) continue;
      s += ((i < 0) === (j < 0) ? 1 : -1) * S[x][y]; c++;
    }
    nov[b] = c ? s / c : 0;
  }
  const vals = [...nov].slice(1), mean = vals.reduce((a, b) => a + b, 0) / vals.length, sd = Math.sqrt(vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length) || 1e-9;
  const peaks = [];
  for (let b = 1; b < n; b++) if (nov[b] > mean + 0.5 * sd && nov[b] >= (nov[b - 1] ?? -Infinity) && nov[b] >= (nov[b + 1] ?? -Infinity)) peaks.push(b);
  // strongest first, at least minBars apart and from the ends
  const cuts = [];
  for (const b of peaks.sort((x, y) => nov[y] - nov[x])) if (b >= minBars && n - b >= minBars && cuts.every(c => Math.abs(c - b) >= minBars)) cuts.push(b);
  cuts.sort((a, b) => a - b);
  const top = Math.max(...cuts.map(b => nov[b]), 1e-9);
  const edges = [0, ...cuts, n];
  const segs = edges.slice(0, -1).map((a, k) => ({ startBar: a, endBar: edges[k + 1], cut: k ? Math.max(0, (nov[a] - mean) / (top - mean || 1)) : 1 }));
  for (const s of segs) { let e = 0; for (let b = s.startBar; b < s.endBar; b++) e += bars[b].energy; s.energy = e / (s.endBar - s.startBar) / eMax; }
  // which segments sound alike: the bars side by side (from the start of each), averaged
  const alike = (p, q) => { const L = Math.min(p.endBar - p.startBar, q.endBar - q.startBar); let s = 0; for (let k = 0; k < L; k++) s += S[p.startBar + k][q.startBar + k]; return s / L; };
  const letters = [];
  for (const s of segs) {
    let best = -1, bestSim = 0;
    letters.forEach((g, k) => { const sim = Math.max(...g.map(o => alike(s, o))); if (sim > bestSim) { bestSim = sim; best = k; } });
    if (best >= 0 && bestSim >= 0.9) { letters[best].push(s); s.letter = best; s.sim = bestSim; } else { s.letter = letters.length; s.sim = 0; letters.push([s]); }
  }
  for (const g of letters) if (g.length > 1) for (const s of g) s.sim = Math.max(s.sim, ...g.filter(o => o !== s).map(o => alike(s, o)));
  // names
  const repeated = letters.map((g, k) => ({ k, g, e: g.reduce((a, s) => a + s.energy, 0) / g.length })).filter(x => x.g.length > 1);
  const chorus = repeated.slice().sort((a, b) => b.e - a.e)[0]?.k ?? -1;
  const firstChorus = segs.findIndex(s => s.letter === chorus), lastChorus = segs.map(s => s.letter).lastIndexOf(chorus);
  const medE = segs.map(s => s.energy).sort((a, b) => a - b)[Math.floor(segs.length / 2)];
  const counts = {};
  segs.forEach((s, k) => {
    const rep = letters[s.letter].length > 1, why = [];
    const atEnds = letters[s.letter].every(o => { const i = segs.indexOf(o); return i === 0 || i === segs.length - 1; });
    if (s.letter === chorus) s.kind = 'refren';
    else if (atEnds && (k === 0 || k === segs.length - 1) && s.energy <= medE) s.kind = k === 0 ? 'intro' : 'final';   // intro and ending often sound alike
    else if (rep && segs[k + 1]?.letter === chorus && s.endBar - s.startBar <= 4 && letters[s.letter].every(o => segs[segs.indexOf(o) + 1]?.letter === chorus)) s.kind = 'pre';
    else if (rep) s.kind = 'strofa';
    else if (k === 0 && s.energy <= medE) s.kind = 'intro';
    else if (k === segs.length - 1 && (s.energy <= medE || k > lastChorus)) s.kind = 'final';
    else if (firstChorus >= 0 && k > firstChorus) s.kind = 'bridge';
    else s.kind = 'instrumental';
    counts[s.kind] = (counts[s.kind] || 0) + 1; s.n = s.kind === 'strofa' ? counts[s.kind] : null;
    let conf = 0.45 + 0.25 * Math.min(1, s.cut) + (rep ? 0.25 * Math.max(0, (s.sim - 0.9) / 0.1) : 0.1);
    if (!rep) why.push('apare o singură dată'); if (s.cut < 0.4) why.push('schimbarea e slabă aici');
    if (s.kind === 'bridge' || s.kind === 'instrumental') why.push('nume ghicit după loc');
    s.conf = Math.round(Math.max(0, Math.min(0.9, conf)) * 100) / 100; s.why = why;
  });
  return segs.map(({ startBar, endBar, letter, kind, n, conf, why }) => ({ startBar, endBar, letter: String.fromCharCode(65 + letter), kind, n, conf, why }));
}

/** sections → proposals for the confirmation list (same shape as cue-map.js) */
export function proposalsFromStructure(segs, grid, label = () => '') {
  return segs.map(s => {
    const lab = label(s), why = [...s.why, 'litera ' + s.letter];
    if (!lab) why.push('nu e în versurile cântării');
    const conf = lab ? s.conf : Math.min(s.conf, 0.2);
    return { t: Math.round((grid.off + s.startBar * grid.bar) * 1000) / 1000, bar: s.startBar + 1, kind: s.kind, n: s.n, label: lab, conf, why, use: !!lab && conf >= 0.5 };
  });
}
