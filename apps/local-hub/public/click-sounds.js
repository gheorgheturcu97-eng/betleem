// ⏱ The click's sounds (2026-12-02). Every sound is synthesised here, sample by sample, from a few sines and a little
// noise: no recorded files, no sound from Ableton or any other product, so there is nothing to license and nothing to
// download. The same samples are used by all three places that make a click, so they sound the same everywhere:
//   • Metronome (music.js): AudioBufferSourceNode started at the exact audio-clock time of the beat (look-ahead);
//   • the stem engine (stem-worklet.js): the samples are mixed in on the beat's exact frame, on the stems' clock;
//   • the Click track that guide.js renders offline.
// The beat on 1 (the accent) is higher / brighter / louder than the other beats, as on a studio metronome.
// Plain module with no browser API, so it is tested in Node (test/click-sounds.test.js).

export const CLICK_SOUNDS = {
  clasic: { name: 'Clasic (bip)', hint: 'bipul de până acum' },
  profesional: { name: 'Profesional', hint: 'tic de 12 ms, sus și jos la o octavă: modelul din multitrack-urile făcute profesionist (Click + Guide automat)' },
  sec: { name: 'Sec (studio)', hint: 'tic de lemn foarte scurt și uscat, accent mai sus pe 1: felul de click din studio, făcut de noi' },
  metronom: { name: 'Metronom', hint: 'tic scurt, accent înalt pe 1, ca în studio' },
  lemn: { name: 'Lemn', hint: 'woodblock: cald, se aude bine în căști' },
  shaker: { name: 'Shaker', hint: 'moale, pentru închinare liniștită' },
  clopotei: { name: 'Clopoței de Crăciun', hint: 'zurgălăi, cu un clopoțel pe 1' },
  clopotel: { name: 'Clopoțel', hint: 'clopoțel limpede (glockenspiel)' },
  tamburina: { name: 'Tamburină', hint: 'zornăit scurt, accent pe 1' },
};
export const DEFAULT_CLICK = 'clasic';
export const clickSoundName = id => (CLICK_SOUNDS[id] ? id : DEFAULT_CLICK);

// a small seeded random, so the noise (and the tests) are the same every time
function rnd(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 * 2 - 1; }; }
// a biquad band-pass / high-pass run over a buffer (RBJ cookbook), for the noise sounds
function biquad(x, sr, type, f, q = 0.8) {
  const w = 2 * Math.PI * f / sr, al = Math.sin(w) / (2 * q), c = Math.cos(w);
  let b0, b1, b2; const a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
  if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; } else { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2; }   // 'hp'
  const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
  return y;
}
const env = (t, att, tau) => (t < att ? t / att : Math.exp(-(t - att) / tau));
function partials(out, sr, at, parts, att = 0.001) {   // parts: [freq, amp, decay seconds]
  const s0 = Math.round(at * sr);
  for (let i = s0; i < out.length; i++) {
    const t = (i - s0) / sr; let v = 0;
    for (const [f, a, tau] of parts) v += a * env(t, att, tau) * Math.sin(2 * Math.PI * f * t);
    out[i] += v;
  }
}
function noise(out, sr, at, amp, att, tau, seed) {
  const r = rnd(seed), s0 = Math.round(at * sr);
  for (let i = s0; i < out.length; i++) out[i] += amp * env((i - s0) / sr, att, tau) * r();
}
function normalise(x, peak) {
  let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); if (!m) return x;
  const k = peak / m; for (let i = 0; i < x.length; i++) x[i] *= k;
  const fade = Math.min(x.length, 64); for (let i = 0; i < fade; i++) x[x.length - 1 - i] *= i / fade;   // no step at the end
  return x;
}

/** One hit of `sound` (accent = the beat on 1), as mono samples at `sr`. Peaks: accent 0.5, other beats 0.32 (like before). */
export function clickSample(sound, accent, sr = 48000) {
  const id = clickSoundName(sound), peak = id === 'profesional' ? 10 ** (-5 / 20) : accent ? 0.5 : 0.32;
  const make = s => new Float32Array(Math.round(s * sr));
  let x;
  switch (id) {
    case 'metronom': {                                 // a short sine tick with a tiny noise transient
      x = make(0.09); const f = accent ? 1600 : 1000;
      partials(x, sr, 0, [[f, 1, 0.018], [f * 2.4, 0.25, 0.008]], 0.0005);
      noise(x, sr, 0, 0.25, 0.0002, 0.0015, accent ? 7 : 8);
      break;
    }
    case 'profesional': {                              // ⏱ CLICK-GUIDE-AUTO 3.1, measured: ~12 ms, UP 880 Hz / DOWN an octave lower,
      // a sine + a partial at 2.01×, attack at once, ~3.5 ms exponential decay, peak −5 dBFS (both the same level)
      x = make(0.012); const f = accent ? 880 : 440;
      for (let i = 0; i < x.length; i++) { const t = i / sr, e = Math.exp(-t / 0.0035); x[i] = e * (Math.sin(2 * Math.PI * f * t) + 0.35 * Math.sin(2 * Math.PI * f * 2.01 * t)); }
      break;
    }
    case 'sec': {                                      // 🧭 2026-12-05: the dry studio tick. A hard wooden strike: a short bright knock that dies
      // in a few ms (no ring at all, unlike Lemn), a little body under it and a click of noise on the attack. The 1 is a fifth higher
      x = make(0.045); const f = accent ? 2350 : 1570;
      partials(x, sr, 0, [[f, 1, 0.0065], [f * 1.51, 0.55, 0.004], [f * 2.63, 0.22, 0.0022], [f * 0.5, 0.3, 0.005]], 0.0002);
      const n = new Float32Array(x.length); noise(n, sr, 0, 0.9, 0.0001, 0.0009, accent ? 61 : 62);
      const nb = biquad(n, sr, 'bp', f * 2, 1.4); for (let i = 0; i < x.length; i++) x[i] += nb[i];
      break;
    }
    case 'lemn': {                                     // woodblock: two quickly damped resonances
      x = make(0.12); const f = accent ? 1250 : 880;
      partials(x, sr, 0, [[f, 1, 0.028], [f * 1.58, 0.45, 0.018], [f * 2.9, 0.12, 0.008]], 0.0004);
      noise(x, sr, 0, 0.2, 0.0002, 0.002, accent ? 11 : 12);
      break;
    }
    case 'shaker': {                                   // band-passed noise that swells and falls; the 1 is brighter
      x = make(0.16); noise(x, sr, 0, 1, 0.012, 0.035, accent ? 21 : 22);
      x = biquad(x, sr, 'bp', accent ? 7500 : 5500, 1.1); x = biquad(x, sr, 'hp', 2500, 0.7);
      break;
    }
    case 'clopotei': {                                 // sleigh bells: a few small jingles close together (+ a bell on 1)
      x = make(accent ? 0.7 : 0.22); const r = rnd(accent ? 31 : 32);
      const n = accent ? 6 : 4;
      for (let j = 0; j < n; j++) {
        const at = j === 0 ? 0 : Math.abs(r()) * 0.03, base = 4200 + Math.abs(r()) * 1400;
        partials(x, sr, at, [[base, 0.5, 0.05], [base * 1.43, 0.35, 0.04], [base * 1.87, 0.25, 0.03], [base * 2.31, 0.15, 0.02]], 0.0006);
        noise(x, sr, at, 0.15, 0.0003, 0.01, 40 + j);
      }
      x = biquad(x, sr, 'hp', 2000, 0.7);
      if (accent) partials(x, sr, 0, [[1568, 0.9, 0.35], [1568 * 2.76, 0.25, 0.12], [1568 * 5.4, 0.08, 0.05]], 0.0008);   // G6 bell
      break;
    }
    case 'clopotel': {                                 // glockenspiel bar partials (1, 2.76, 5.40, 8.93)
      x = make(0.6); const f = accent ? 1568 : 1175;     // G6 / D6
      partials(x, sr, 0, [[f, 1, 0.3], [f * 2.76, 0.3, 0.1], [f * 5.4, 0.12, 0.04], [f * 8.93, 0.05, 0.02]], 0.0008);
      break;
    }
    case 'tamburina': {                                // a short metallic rattle: noise + high inharmonic partials
      x = make(0.18); noise(x, sr, 0, 1, 0.002, accent ? 0.05 : 0.03, accent ? 51 : 52);
      partials(x, sr, 0, [[6100, 0.4, 0.04], [7350, 0.3, 0.03], [8900, 0.2, 0.02]], 0.0005);
      x = biquad(x, sr, 'hp', 4000, 0.7);
      break;
    }
    default: {                                         // clasic: the square beep the app always had (1760 / 1180 Hz)
      x = make(0.06); const f = accent ? 1760 : 1180, att = Math.round(sr * 0.002), tau = sr * 0.05 / 9.2;
      for (let i = 0; i < x.length; i++) x[i] = (i < att ? i / att : Math.exp(-(i - att) / tau)) * (Math.sin(2 * Math.PI * f * i / sr) >= 0 ? 1 : -1);
    }
  }
  return normalise(x, peak);
}
/** Both hits of a sound: { a: accent (beat 1), b: the other beats } */
export function clickSamples(sound, sr = 48000) { return { a: clickSample(sound, true, sr), b: clickSample(sound, false, sr) }; }
