// ⏱ Click + Guide automat (docs/CLICK-GUIDE-AUTO.md), stages A1–A2: the professional model measured on the owner's
// multitracks, on a song map that may change tempo (jumps and linear ramps, as in Live) and meter (2/4, 3/4, 6/8, an odd
// 7/8 bar…). Plain maths and plain arrays (no browser API), so all of it is tested in Node (test/click-guide.test.js);
// the page only decodes the guide voices and makes the WAV files.
// App convention kept: 6/8 = bpm of the eighths, beats = 6 (unit 8). A „beat” below = one unit of the bar's meter.

import { clickSamples } from './click-sounds.js';

// ---------------------------------------------------------------- the map: tempo + meter → a grid
/** song.trackMap checked: tempo 30–300, beats 1–12, unit 4 or 8, at most 64 points each; null when not usable */
export function cleanMap(m) {
  if (!m || typeof m !== 'object') return null;
  const tempo = (Array.isArray(m.tempo) ? m.tempo : []).slice(0, 64).map(p => ({ beat: Number(p?.beat), bpm: Number(p?.bpm), ...(p?.ramp ? { ramp: true } : {}) }))
    .filter(p => Number.isFinite(p.beat) && p.beat >= 0 && p.beat <= 100000 && p.bpm >= 30 && p.bpm <= 300).sort((a, b) => a.beat - b.beat)
    .filter((p, k, a) => !k || p.beat > a[k - 1].beat);
  const meter = (Array.isArray(m.meter) ? m.meter : []).slice(0, 64).map(p => ({ bar: Math.round(Number(p?.bar)), beats: Math.round(Number(p?.beats)), unit: Number(p?.unit) === 8 ? 8 : 4 }))
    .filter(p => p.bar >= 1 && p.bar <= 10000 && p.beats >= 1 && p.beats <= 12).sort((a, b) => a.bar - b.bar)
    .filter((p, k, a) => !k || p.bar > a[k - 1].bar);
  if (!tempo.length) return null;
  if (tempo[0].beat > 0) tempo.unshift({ beat: 0, bpm: tempo[0].bpm });
  delete tempo[0].ramp;
  const offset = Math.max(0, Math.min(3600, Number(m.offset) || 0));
  const out = { tempo, meter: meter.length ? meter : [{ bar: 1, beats: 4, unit: 4 }], offset };
  if (out.meter[0].bar > 1) out.meter.unshift({ bar: 1, beats: out.meter[0].beats, unit: out.meter[0].unit });
  if (/^(click|analiza|ableton|mana)$/.test(m.src || '')) out.src = m.src;
  if (Number.isFinite(Number(m.conf))) out.conf = Math.max(0, Math.min(1, Math.round(Number(m.conf) * 100) / 100));
  if ([1, 2].includes(Number(m.preroll))) out.preroll = Number(m.preroll);
  if (m.lock) out.lock = true;
  if (Number(m.was) >= 30 && Number(m.was) <= 300) out.was = Math.round(Number(m.was) * 100) / 100;   // the library's tempo before this map (5.6)
  return out;
}
/** the unit of a meter in the app's convention (6/8, 9/8, 12/8 count eighths) */
export const unitOf = beats => [6, 9, 12].includes(beats) ? 8 : 4;

/**
 * A grid from a map, or from one tempo: { bpm, beats, offset } (the fields every song already has).
 * time(k) = seconds of beat k (k = 0 is bar 1, beat 1; fractions and negatives work), beatAt(t) its inverse,
 * barStart(n) = beat of bar n's 1, barAt(k) = { bar, pos, beats, unit }, bpmAt(k).
 */
export function makeGrid(src) {
  const m = src?.tempo ? cleanMap(src) : cleanMap({ tempo: [{ beat: 0, bpm: Number(src?.bpm) || 120 }], meter: [{ bar: 1, beats: src?.beats || 4, unit: src?.unit || unitOf(src?.beats || 4) }], offset: src?.offset });
  const P = m.tempo, M = m.meter, off = m.offset;
  // the time at each tempo point
  const T = [0];
  const seg = (i, k) => {                              // seconds from point i to beat k (inside its segment)
    const a = P[i], b = P[i + 1], d = k - a.beat;
    if (!b || !b.ramp) return d * 60 / a.bpm;
    const s = (b.bpm - a.bpm) / (b.beat - a.beat);
    return Math.abs(s) < 1e-12 ? d * 60 / a.bpm : 60 / s * Math.log((a.bpm + s * d) / a.bpm);
  };
  for (let i = 0; i + 1 < P.length; i++) T.push(T[i] + seg(i, P[i + 1].beat));
  const idx = k => { let i = 0; while (i + 1 < P.length && P[i + 1].beat <= k) i++; return i; };
  const time = k => off + (k < 0 ? k * 60 / P[0].bpm : T[idx(k)] + seg(idx(k), k));
  const bpmAt = k => { const i = idx(Math.max(0, k)), a = P[i], b = P[i + 1]; return b?.ramp ? a.bpm + (b.bpm - a.bpm) * (Math.max(0, k) - a.beat) / (b.beat - a.beat) : a.bpm; };
  const beatAt = t => {
    const s = t - off; if (s < 0) return s * P[0].bpm / 60;
    let i = 0; while (i + 1 < P.length && T[i + 1] <= s) i++;
    const a = P[i], b = P[i + 1], d = s - T[i];
    if (!b || !b.ramp) return a.beat + d * a.bpm / 60;
    const r = (b.bpm - a.bpm) / (b.beat - a.beat);
    return Math.abs(r) < 1e-12 ? a.beat + d * a.bpm / 60 : a.beat + a.bpm * (Math.exp(d * r / 60) - 1) / r;
  };
  // bars: where each meter change starts, in beats
  const MB = [0]; for (let j = 0; j + 1 < M.length; j++) MB.push(MB[j] + (M[j + 1].bar - M[j].bar) * M[j].beats);
  const barStart = n => {
    if (n <= 1) return (n - 1) * M[0].beats;
    let j = 0; while (j + 1 < M.length && M[j + 1].bar <= n) j++;
    return MB[j] + (n - M[j].bar) * M[j].beats;
  };
  const barAt = k => {
    if (k < 0) { const bt = M[0].beats, n = Math.floor(k / bt); return { bar: n + 1, pos: k - n * bt, beats: bt, unit: M[0].unit }; }
    let j = 0; while (j + 1 < M.length && MB[j + 1] <= k) j++;
    const bt = M[j].beats, n = Math.floor((k - MB[j]) / bt);
    return { bar: M[j].bar + n, pos: k - MB[j] - n * bt, beats: bt, unit: M[j].unit };
  };
  return { map: m, time, beatAt, bpmAt, barStart, barAt };
}

// ---------------------------------------------------------------- A1: the click (section 3.1)
/** the slow / fast border: a quarter at most this fast is clicked in eighths (measured: 104 → eighths, 125 → quarters) */
export const SLOW_MAX = 104;
/**
 * The ticks between seconds `from` and `to`: [{ t, up }].
 * /4 slow: eighths, UP on every quarter · /4 fast: quarters, UP on 1 · /8: eighths, UP on 1 and 4 (on each group of 3;
 * accent = false: all alike, as in „Să răsune cântări”). The accent follows each bar's own meter.
 */
export function clickPlan(grid, { from = 0, to, accent = true } = {}) {
  const out = [];
  let k = Math.ceil(grid.beatAt(from) - 1e-9);
  for (let guard = 0; guard < 200000; guard++, k++) {
    const t = grid.time(k); if (t > to + 1e-9) break;
    const b = grid.barAt(k), pos = Math.round(b.pos);
    if (b.unit === 8) { out.push({ t, up: !accent || (b.beats % 3 === 0 ? pos % 3 === 0 : pos === 0) }); continue; }
    if (grid.bpmAt(k) <= SLOW_MAX) {
      out.push({ t, up: true });
      const h = grid.time(k + 0.5); if (h <= to + 1e-9) out.push({ t: h, up: false });
    } else out.push({ t, up: pos === 0 || b.beats === 1 });
  }
  return out.filter(x => x.t >= from - 1e-9);
}

// ---------------------------------------------------------------- A1: the guide (sections 3.2–3.3)
const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
const NAMES = [
  [/^(pre ?(chorus|refren)|pre$)/, 'Pre-Chorus'], [/intro/, 'Intro'], [/strof|vers/, 'Verse'], [/refren|chorus|refrain/, 'Chorus'],
  [/interlud/, 'Interlude'], [/instrument|solo/, 'Instrumental'], [/bridge|punte/, 'Bridge'], [/breakdown/, 'Breakdown'],
  [/\btag\b/, 'Tag'], [/vamp/, 'Vamp'], [/outro/, 'Outro'], [/final|ending|sfarsit|\bend\b/, 'Ending'],
  [/modula|key change|schimbare de ton/, 'Key Change Up'], [/all in/, 'All In'], [/last time|ultima (data|oara)/, 'Last Time'],
];
/** a section's label → the simple word the guide says („Strofa 2” → Verse, „Refren” → Chorus); '' = not known */
export function voiceName(label) { const t = fold(label); for (const [re, n] of NAMES) if (re.test(t)) return n; return ''; }
/** a guide voice file → its key: „3.wav” → n3, „Pre-Chorus.wav” → pre chorus (the same key as voiceKeyOf(voiceName(…))) */
export const voiceFileKey = f => { const b = fold(String(f).replace(/\.[a-z0-9]+$/i, '')); return /^\d{1,2}$/.test(b) ? 'n' + +b : b; };
export const voiceKeyOf = name => fold(name);

/**
 * The spoken words: [{ t, key, until }] (key = a voice key; until = where the word must stop).
 * sections: [{ bar (1-based, on the grid), name }]. dur(key) = the length of that voice (s).
 * In the bar before each section: its name on 1, then „2, 3, 4” on the beats (that bar's own meter; a bar shorter
 * than 1.4 s → a phrase of two bars). A long name swallows the numbers it covers (50 ms grace); a phrase is cut where
 * the next one starts; a word stops where the next word starts. No room before (the very start) = no cue.
 */
export function guidePlan(grid, sections, { dur = () => 0, short = 1.4 } = {}) {
  const phrases = [];
  for (const s of [...sections].sort((a, b) => a.bar - b.bar)) {
    const k0 = grid.barStart(s.bar), prev = grid.barAt(k0 - 0.5), bt = prev.beats;
    const barSecs = grid.time(k0) - grid.time(k0 - bt), counts = bt * (barSecs < short ? 2 : 1), start = k0 - counts;
    const t0 = grid.time(start); if (t0 < -1e-6) continue;
    const name = voiceKeyOf(voiceName(s.name)) || 'n1';
    const words = [{ t: t0, key: name }], end = t0 + dur(name);
    for (let j = 1; j < counts; j++) { const t = grid.time(start + j); if (t >= end - 0.05) words.push({ t, key: 'n' + (j + 1) }); }
    phrases.push(words);
  }
  const out = [];
  phrases.forEach((w, p) => {
    const next = phrases[p + 1]?.[0].t ?? Infinity;
    const keep = w.filter(x => x.t < next - 1e-6);
    keep.forEach((x, j) => out.push({ ...x, until: Math.min(next, keep[j + 1]?.t ?? Infinity) }));
  });
  return out;
}

// ---------------------------------------------------------------- the audio
export const CLICK_PEAK = 10 ** (-5 / 20), VOICE_PEAK = 10 ** (-14 / 20);
/** a voice as the guide uses it: cut to the start of its sound, peak at −14 dBFS */
export function prepVoice(x) {
  let p = 0; for (const v of x) { const m = v < 0 ? -v : v; if (m > p) p = m; }
  if (!p) return new Float32Array(0);
  let a = 0; while (a < x.length && Math.abs(x[a]) < p * 0.05) a++;
  const out = x.slice(a), g = VOICE_PEAK / p; for (let i = 0; i < out.length; i++) out[i] *= g;
  return out;
}
/**
 * The two tracks as sample arrays at `rate`: { click, guide, words, ticks }.
 * voices: { key: Float32Array } (already prepVoice-d, at rate). The click runs from the first beat after 0:00 to the end.
 */
export function renderTracks({ grid, sections, voices = {}, duration, rate = 44100, sound = 'profesional', accent = true }) {
  const n = Math.max(1, Math.ceil(duration * rate)), click = new Float32Array(n), guide = new Float32Array(n);
  const smp = clickSamples(sound, rate), ticks = clickPlan(grid, { from: 0, to: duration - 0.02, accent });
  const put = (dst, x, t, until = Infinity, gain = 1) => {
    const s0 = Math.round(t * rate), lim = Math.min(x.length, Number.isFinite(until) ? Math.round((until - t) * rate) : x.length), fade = Math.round(rate * 0.005);
    for (let i = 0; i < lim && s0 + i < n; i++) { if (s0 + i < 0) continue; const w = lim < x.length ? Math.min(1, (lim - i) / fade) : 1; dst[s0 + i] += x[i] * w * gain; }
  };
  for (const k of ticks) put(click, k.up ? smp.a : smp.b, k.t);
  const words = guidePlan(grid, sections, { dur: key => (voices[key]?.length || 0) / rate });
  for (const w of words) if (voices[w.key]) put(guide, voices[w.key], w.t, w.until);
  return { click, guide, words, ticks };
}

// ---------------------------------------------------------------- A2: the setlist row (section 5.6)
/**
 * What the setlist row says about a song map: „⚠ 127 (era 128)” when the map's tempo differs from the library's by
 * ≥ 0.5, the meter when it is not 4/4, ↝ with tempo changes, ⌇ with meter changes. { text, tip } ('' without a map).
 */
export function mapBadge(map, libBpm) {
  const m = cleanMap(map); if (!m) return { text: '', tip: '' };
  libBpm = m.was || libBpm;
  const b = m.tempo[0].bpm, r = Math.round(b * 10) / 10, parts = [], tip = [];
  parts.push(libBpm && Math.abs(b - libBpm) >= 0.5 ? `⚠ ${r} (era ${Math.round(libBpm * 10) / 10})` : `${r} BPM`);
  const m0 = m.meter[0]; if (m0.beats !== 4 || m0.unit !== 4) parts.push(`${m0.beats}/${m0.unit}`);
  const chg = m.tempo.filter((x, k) => k && (x.ramp || Math.abs(x.bpm - m.tempo[k - 1].bpm) > 1e-6));   // a hold point is not a change
  if (chg.length) { parts.push('↝'); tip.push('Tempo: ' + chg.map(x => `${x.ramp ? 'ajunge treptat la' : 'trece la'} ${Math.round(x.bpm)} la măsura ${Math.floor(makeGrid(m).barAt(x.beat).bar)}`).join('; ')); }
  if (m.meter.length > 1) { parts.push('⌇'); tip.push('Măsura: ' + m.meter.slice(1).map(x => `${x.beats}/${x.unit} la măsura ${x.bar}`).join('; ')); }
  if (libBpm && Math.abs(b - libBpm) >= 0.5) tip.unshift(`Track-urile sunt la ${r} BPM, în bibliotecă scrie ${libBpm}.`);
  return { text: parts.join(' '), tip: tip.join(' ') };
}

/**
 * An Ableton set's tempo (parseAls: tempo [{ beat, bpm }] in quarter notes, a straight line between two points, a jump =
 * two points on one beat) → a song map, only when the tempo changes (null otherwise: the plain tempo is enough).
 * Bar 1 = the start of the set. In /8 the beats and the tempo count eighths.
 */
export function mapFromAls(r) {
  const ev = (r?.tempo || []).filter(e => isFinite(e.beat) && e.bpm > 0); if (ev.length < 2) return null;
  if (ev.every(e => Math.abs(e.bpm - ev[0].bpm) < 1e-6)) return null;
  const f = r.unit === 8 ? 2 : 1, out = [{ beat: ev[0].beat * f, bpm: ev[0].bpm * f }];
  for (let i = 1; i < ev.length; i++) {
    const a = ev[i - 1], e = ev[i], pt = { beat: e.beat * f, bpm: e.bpm * f };
    if (Math.abs(e.beat - a.beat) > 1e-6 && Math.abs(e.bpm - a.bpm) > 1e-6) pt.ramp = true;   // a straight line from a to e
    if (Math.abs(out.at(-1).beat - pt.beat) < 1e-6) out[out.length - 1] = pt; else out.push(pt);   // a jump: the new value wins
  }
  return cleanMap({ tempo: out, meter: [{ bar: 1, beats: r.beats || 4, unit: r.unit || unitOf(r.beats || 4) }], offset: 0, src: 'ableton' });
}
