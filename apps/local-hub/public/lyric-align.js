// ✦ MD&TRACK (2026-12-04): the slides after the voice. The guide places the sections (etapa 6); the sung words (the
// VOCALS track, heard by Whisper) then confirm them, correct the ones the guide got wrong, add the ones it did not
// announce, and put every slide where its first line is sung. A person confirms before anything is saved.
//   1. each sung phrase → the lines of the song it is (fuzzy words: Whisper hears singing worse than speech);
//   2. phrases one after the other in the same section, lines going forward → a „run” (a repeated chorus = a new run);
//   3. runs ↔ guide sections: the same name near → confirmed; another name / not understood → the voice's name;
//      no guide section there → a section from the voice (on the bar where the singing starts);
//   4. in each section: its first slide at the section start, every other slide a beat before its first line is sung;
//      a slide whose line was not heard goes between its neighbours.
// Plain module, tested in Node (test/lyric-align.test.js).

const fold = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\[[^\]]*\]/g, '')
  .replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
export const wordsOf = t => squash(fold(t).split(' ').filter(w => w.length >= 2));
/** Whisper sometimes loops on silence („de la de la de la…”): a pattern of 1–3 words said 3 times or more is kept once */
function squash(w) {
  for (let n = 1; n <= 3; n++) for (let i = 0; i + n * 3 <= w.length; i++) {
    let r = 1; const pat = w.slice(i, i + n).join(' ');
    while (w.slice(i + r * n, i + (r + 1) * n).join(' ') === pat) r++;
    if (r >= 3) w = [...w.slice(0, i + n), ...w.slice(i + r * n)];
  }
  return w;
}

function near(a, b) {                                // one letter added, dropped or changed
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, d = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++d > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return d + (a.length - i) + (b.length - j) <= 1;
}
const same = (a, b) => a === b || (a.length >= 4 && b.length >= 4 && (a.slice(0, 4) === b.slice(0, 4) || near(a, b)));
const weight = w => w.length <= 2 ? 0.4 : 1;          // „si”, „de”, „in” say little

/** how much a heard phrase is these lines: 0–1 (both ways: the words of the lines heard, the words heard in the lines) */
export function score(heard, line) {
  if (!heard.length || !line.length) return 0;
  const used = new Set(); let m = 0, wl = 0, wh = 0;
  for (const w of line) { wl += weight(w); const k = heard.findIndex((h, i) => !used.has(i) && same(h, w)); if (k >= 0) { used.add(k); m += weight(w); } }
  for (const h of heard) wh += weight(h);
  return (2 * m) / (wl + wh);
}

/**
 * The best place of a phrase in the song: { label, line, last, score }. A phrase may be one line or up to three
 * (Whisper writes what it hears in pieces of its own). from: only lines from this one on (inside a run).
 */
export function bestMatch(text, sections, { only = null, from = 0 } = {}) {
  const heard = wordsOf(text); let best = null;
  for (const s of sections) {
    if (only && s.label !== only) continue;
    const L = s.lines.map(wordsOf);
    for (let i = from; i < L.length; i++) for (let k = 0; k < 3 && i + k < L.length; k++) {
      const sc = score(heard, L.slice(i, i + k + 1).flat());
      if (!best || sc > best.score + 1e-9) best = { label: s.label, line: i, last: i + k, score: sc };
    }
  }
  return best;
}

/** phrases [{ a, b, text }] in time order → runs [{ label, t, hits: [{ line, t }], first, last, score }] */
export function vocalRuns(phrases, sections, { min = 0.42 } = {}) {
  const runs = []; let cur = null;
  for (const ph of phrases) {
    const best = bestMatch(ph.text, sections);
    let pick = best;
    if (cur) {                                     // staying in the section being sung wins when it fits almost as well
      const cont = bestMatch(ph.text, sections, { only: cur.label, from: cur.last });
      if (cont && cont.score >= min && cont.score >= (best?.score || 0) * 0.8) pick = cont;
    }
    if (!pick || pick.score < min) continue;
    const lines = sections.find(s => s.label === pick.label).lines, n = pick.last - pick.line + 1;
    const counts = lines.slice(pick.line, pick.last + 1).map(l => Math.max(1, wordsOf(l).length)), total = counts.reduce((x, y) => x + y, 0);
    let acc = 0; const hits = [];
    for (let k = 0; k < n; k++) { hits.push({ line: pick.line + k, t: ph.a + (ph.b > ph.a ? (ph.b - ph.a) * acc / total : 0) }); acc += counts[k]; }
    if (cur && cur.label === pick.label && pick.line >= cur.last && ph.a - cur.end < 20) {
      for (const h of hits) if (!cur.hits.some(x => x.line === h.line)) cur.hits.push(h);
      cur.last = Math.max(cur.last, pick.last); cur.end = ph.b; cur.score = Math.max(cur.score, pick.score);
    } else {
      cur = { label: pick.label, t: ph.a, end: ph.b, first: pick.line, last: pick.last, hits, score: pick.score };
      runs.push(cur);
    }
  }
  return runs;
}

const barOf = (t, g) => g ? Math.floor((t - g.off) / g.bar + 1e-9) + 1 : null;

/**
 * guide: [{ t, label, conf, why }] (the guide's sections, label '' when not understood) · runs (vocalRuns)
 * grid: { bar, beat, off } or null · duration
 * → [{ t, bar, label, src: 'ghid' | 'ghid+voce' | 'voce', conf, why: [], run }] in time order
 */
export function mergeSections(guide, runs, { grid = null, duration = Infinity } = {}) {
  const bar = grid?.bar || 2, beat = grid?.beat || bar / 4;
  const out = guide.map(g => ({ t: g.t, label: g.label || '', src: 'ghid', conf: g.conf ?? 0.5, why: [...(g.why || [])], run: null }));
  // the bar where the singing starts (a pickup of up to half a beat before the bar line still belongs to that bar)
  const startOf = t => grid ? grid.off + Math.floor((t - grid.off + beat * 0.5) / bar) * bar : Math.max(0, t - 0.5);
  for (const r of runs) {
    if (r.hits.length < 2 && r.score < 0.6) continue;   // one weak phrase is not a section
    // the guide's section of the same name, if the singing starts in it (an instrumental bar or a few before the voice);
    // else the guide's section nearest to where the singing starts
    const same = out.filter(g => !g.run && g.label === r.label && r.t - g.t >= -bar * 2 - 0.05 && r.t - g.t <= bar * 8 + 0.05);
    const cands = out.filter(g => !g.run && r.t - g.t >= -bar - 0.05 && r.t - g.t <= bar * 4 + 0.05);
    const g = same.sort((x, y) => Math.abs(r.t - x.t) - Math.abs(r.t - y.t))[0] || cands.sort((x, y) => Math.abs(r.t - x.t) - Math.abs(r.t - y.t))[0];
    if (g && g.label === r.label) { g.run = r; g.src = 'ghid+voce'; g.conf = Math.max(g.conf, 0.95); g.why = g.why.filter(w => !/nu e în versuri|nu are|nu știu/.test(w)); g.why.push('confirmat de voce'); }
    // a sure guide keeps its name; a doubtful one takes the voice's. 9 Dec 2026 (A6, „Prințul Păcii”): the pack says
    // „Verse” where the song's lyrics call it „Pre-Chorus”: the slides are the lyrics, so a voice clearly singing
    // another section (two lines or more, well understood) wins over the guide's name
    else if (g && r.hits.length >= 2 && (!g.label || g.conf < 0.75 || r.score >= 0.6)) {
      g.why = [`ghidul: ${g.label || 'neînțeles'}, vocea cântă ${r.label}`]; g.label = r.label; g.run = r; g.src = 'ghid+voce'; g.conf = 0.8;
    } else {
      const t = startOf(r.t);
      if (out.some(x => x.label && Math.abs(x.t - t) < bar * 0.9)) continue;   // a section is there already (the guide wins)
      out.push({ t, label: r.label, src: 'voce', conf: r.first === 0 ? 0.75 : 0.55, run: r,
        why: ['din voce: ghidul nu a anunțat-o'].concat(r.first === 0 ? [] : ['începutul ei nu s-a auzit']) });
    }
  }
  return out.filter(s => s.label && s.t < duration - 1).sort((a, b) => a.t - b.t)
    .map(s => ({ ...s, t: Math.round(s.t * 1000) / 1000, bar: barOf(s.t, grid), conf: Math.round(Math.min(1, s.conf) * 100) / 100 }));
}

/**
 * The phrases sung in a section, in order, against its lines, in order (an alignment: a phrase goes to the lines after
 * the lines of the phrase before; phrases or lines may be skipped). A phrase understood only by half still gets its
 * line from its place in the order. 9 Dec 2026: one phrase may be two or three lines sung without a breath (Whisper
 * writes them as one piece): every line in it gets its own time, by where its words sit in the phrase and then on the
 * nearest place where the voice starts again (onsets). Before, only the first got a time and the next slide went to
 * a guessed place, a little before or after the voice. → [{ line, t, score, inside }]
 */
export function alignLines(P, lines, { bonus = 0.15, onsets = null } = {}) {
  const n = P.length, m = lines.length; if (!n || !m) return [];
  const L = lines.map(wordsOf), H = P.map(p => wordsOf(p.text)), K = 3;
  const S = (i, j, k) => score(H[i], L.slice(j, j + k).flat());
  const dp = Array.from({ length: n + 1 }, () => new Float64Array(m + 1)), how = Array.from({ length: n + 1 }, () => new Int8Array(m + 1));
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    if (!i && !j) continue;
    let best = -1, h = 0;
    if (i > 0 && dp[i - 1][j] > best) { best = dp[i - 1][j]; h = 1; }                 // a phrase not in the lyrics (an ad-lib)
    if (j > 0 && dp[i][j - 1] > best) { best = dp[i][j - 1]; h = 2; }                 // a line not heard
    for (let k = 1; k <= K && i > 0 && j - k >= 0; k++) {                              // the phrase is lines j-k … j-1
      const sc = S(i - 1, j - k, k), v = dp[i - 1][j - k] + (k === 1 ? sc : k * sc * sc) + bonus;   // more lines only when the phrase really is all of them
      if (v > best + 1e-9) { best = v; h = 2 + k; }
    }
    dp[i][j] = best; how[i][j] = h;
  }
  const out = []; let i = n, j = m;
  while (i > 0 || j > 0) {
    const h = how[i][j];
    if (h >= 3) {
      const k = h - 2, p = P[i - 1], sc = S(i - 1, j - k, k), cnt = L.slice(j - k, j).map(w => Math.max(1, w.length)), tot = cnt.reduce((x, y) => x + y, 0);
      const end = p.b > p.a ? p.b : p.a + 2.5 * k; let acc = tot;
      for (let q = k - 1; q >= 0; q--) {
        acc -= cnt[q];
        let t = p.a + (end - p.a) * acc / tot;
        if (q > 0) t = nearOnset(t, onsets, p.a + 0.3, end - 0.2, Math.max(0.6, (end - p.a) * 0.15));
        out.push({ line: j - k + q, t: Math.round(t * 1000) / 1000, score: sc, ...(q > 0 ? { inside: true } : {}) });
      }
      i--; j -= k;
    } else if (h === 1) i--; else j--;
  }
  return out.reverse();
}
/** the place where the voice starts again nearest to t, between lo and hi, at most `within` away; else t */
function nearOnset(t, onsets, lo, hi, within) {
  let best = null;
  for (const o of onsets || []) if (o >= lo && o <= hi && Math.abs(o - t) <= within && (best == null || Math.abs(o - t) < Math.abs(best - t))) best = o;
  return best ?? t;
}

/**
 * The slides of each section on time. slidesOf(label) → [{ lines }] (the slides of that section, as on the screens).
 * → per section: [{ t, line, found }] (the first at the section start)
 */
export function placeSlides(sections, slidesOf, { grid = null, duration = Infinity, lead = null, phrases = null, onsets = null } = {}) {
  // 9 Dec 2026, „slide-urile exact pe voce”: a slide heard in the voice comes a moment before its first word (a third of
  // a second, never more than half a beat), NOT rounded to the beat: at a slow song the rounding alone moved it up to
  // half a beat before or after the singer.
  const beat = grid?.beat || 0.5, before = lead ?? Math.min(0.35, beat * 0.5);
  const snap = t => Math.round(t * 100) / 100;
  return sections.map((s, k) => {
    const end = sections[k + 1]?.t ?? duration, sl = slidesOf(s.label) || [];
    let line = 0; const firsts = sl.map(x => { const f = line; line += x.lines?.length || 1; return f; });
    // the phrases sung in this section, aligned with its lines in order; without them, the run's own hits
    const inside = phrases ? phrases.filter(p => p.a >= s.t - beat && p.a < end - 0.1) : null;
    // a weak match counts only after a sure one in the section (the order then gives its place); before any, it may be
    // a line of the section before, sung over the border
    const al = inside?.length ? alignLines(inside, sl.flatMap(x => x.lines || []), { onsets }) : null;
    const hits = al ? al.filter((h, q) => h.score >= 0.3 || al.slice(0, q).some(x => x.score >= 0.45)) : (s.run?.hits || []);
    const at = firsts.map((f, j) => {
      if (j === 0) return { t: s.t, line: f, found: hits.some(h => h.line === f) };
      const h = hits.find(x => x.line === f && x.t > s.t && x.t < end);
      return h ? { t: Math.min(end - 0.1, snap(h.t - before)), line: f, found: true } : { t: null, line: f, found: false };
    });
    for (let j = 1; j < at.length; j++) if (at[j].t != null && at[j].t <= at[j - 1].t) at[j].t = at[j - 1].t + beat * 0.5;   // keep the order
    for (let j = 1; j < at.length; j++) {          // not heard: between the slide before and the next one known
      if (at[j].t != null) continue;
      let n = j; while (n < at.length && at[n].t == null) n++;
      const a = at[j - 1].t, b = n < at.length ? at[n].t : end, steps = n - j + 1;
      // on the places where the voice starts again between them (the singer breathes before a new line), in order;
      // only where there are none near, the even spread
      const free = (onsets || []).filter(o => o - before > a + 0.5 && o - before < b - 0.5);
      let last = a;
      for (let q = j; q < n; q++) {
        const want = a + (b - a) * (q - j + 1) / steps, room = (b - a) / steps * 0.45;
        const o = free.filter(x => x - before > last + 0.3).sort((x, y) => Math.abs(x - before - want) - Math.abs(y - before - want))[0];
        at[q].t = o != null && Math.abs(o - before - want) <= room ? snap(o - before) : snap(want);
        if (at[q].t <= last) at[q].t = snap(last + (b - last) / (n - q + 1));
        last = at[q].t;
      }
    }
    return at.map(x => ({ ...x, t: Math.round(x.t * 1000) / 1000 }));
  });
}

/** everything: the guide's sections + the sung phrases → sections with their slides on time */
export function alignSong({ guide = [], phrases = [], sections, slidesOf, grid = null, duration = Infinity, onsets = null }) {
  const runs = vocalRuns(phrases, sections);
  // 9 Dec 2026 (A6): a sung section of the guide where the Vocals track is silent is the band playing that melody (the
  // pack's „Intro · Pre-chorus · Chorus” before anyone sings): no lyrics there. Intros / instrumentals keep their place.
  const quiet = (t, end) => onsets?.length > 8 && !onsets.some(o => o >= t - 0.3 && o < end - 0.5);
  const all = mergeSections(guide, runs, { grid, duration });
  const secs = all.filter((s, k) => s.run || /intro|instr|interlud|solo|outro|end|final|tag/i.test(s.label) || !quiet(s.t, all[k + 1]?.t ?? duration));
  const slides = placeSlides(secs, slidesOf, { grid, duration, phrases, onsets });
  return secs.map((s, k) => {
    const found = slides[k].filter(x => x.found).length, why = [...s.why];
    if (slides[k].length > 1) why.push(`slide-uri după voce: ${found} din ${slides[k].length}`);
    return { t: s.t, bar: s.bar, label: s.label, src: s.src, conf: s.conf, why, slides: slides[k], use: s.conf >= 0.5 };
  });
}

/**
 * The sung phrases of a vocal track from its loudness (rms every `hop` s): loud stretches separated by a breath
 * (≥ 0.35 s quieter); a stretch longer than `max` s is cut where it is quietest. → [{ a, b }] for Whisper, one by one.
 */
export function phrasesOf(rms, hop = 0.05, { gap = 0.35, min = 0.4, max = 10 } = {}) {
  if (!rms?.length) return [];
  const sorted = [...rms].sort((a, b) => a - b), th = Math.max(sorted[Math.floor(sorted.length * 0.1)] * 3, sorted[Math.floor(sorted.length * 0.95)] * 0.12, 1e-4);
  const out = [], quietN = Math.max(1, Math.round(gap / hop));
  let start = -1, quiet = 0;
  const close = end => {
    const cut = (a, b) => {                        // [a, b) frames
      if ((b - a) * hop <= max) { if ((b - a) * hop >= min) out.push({ a: +(a * hop).toFixed(2), b: +(b * hop).toFixed(2) }); return; }
      const lo = a + Math.round(2 / hop), hi = b - Math.round(2 / hop); let k = Math.round((a + b) / 2);
      for (let i = lo; i < hi; i++) if (rms[i] < rms[k]) k = i;
      cut(a, k); cut(k, b);
    };
    cut(start, end);
  };
  for (let k = 0; k <= rms.length; k++) {
    if (k < rms.length && rms[k] > th) { if (start < 0) start = k; quiet = 0; }
    else if (start >= 0 && (++quiet >= quietN || k === rms.length)) { close(k - quiet + 1); start = -1; quiet = 0; }
  }
  return out;
}

/** where the voice really starts near t (Whisper's times are rough): the closest rise of the loudness, within ±0.8 s */
export function snapOnset(t, rms, hop = 0.05) {
  if (!rms?.length) return t;
  const sorted = [...rms].sort((a, b) => a - b), th = Math.max(sorted[Math.floor(sorted.length * 0.1)] * 3, sorted[Math.floor(sorted.length * 0.95)] * 0.15, 1e-4);
  const i0 = Math.max(4, Math.floor((t - 0.8) / hop)), i1 = Math.min(rms.length - 1, Math.ceil((t + 0.8) / hop));
  let best = null;
  for (let i = i0; i <= i1; i++) {
    if (rms[i] <= th) continue;
    let quiet = true; for (let q = i - 4; q < i; q++) if (rms[q] > th) { quiet = false; break; }
    if (quiet && (best == null || Math.abs(i * hop - t) < Math.abs(best - t))) best = i * hop;
  }
  return best ?? t;
}

/**
 * Every place where the voice starts again (9 Dec 2026): after a breath (quiet ≥ 0.12 s) or after a clear dip inside a
 * long phrase (the level falls under half of what is around it, then rises; checked on the Vocals of „Lumina lumii”: the chorus is one long loud stretch, the dips are where the lines change). Finer than the phrases: a singer who
 * goes from one line to the next without a real pause still leaves a dip. → [seconds]
 */
export function onsetsOf(rms, hop = 0.05, { gap = 0.12 } = {}) {
  if (!rms?.length) return [];
  const sorted = [...rms].sort((a, b) => a - b), th = Math.max(sorted[Math.floor(sorted.length * 0.1)] * 3, sorted[Math.floor(sorted.length * 0.95)] * 0.12, 1e-4);
  const out = [], quietN = Math.max(1, Math.round(gap / hop)), W = Math.round(0.6 / hop);
  let quiet = quietN;
  for (let k = 0; k < rms.length; k++) {
    if (rms[k] <= th) { quiet++; continue; }
    if (quiet >= quietN) out.push(k);                // after a breath
    else if (k >= 2 && rms[k - 1] < rms[k]) {        // a dip inside the singing: the lowest point of a valley, then up
      let lo = k - 1; while (lo > 0 && rms[lo - 1] <= rms[lo]) lo--;
      const around = Math.max(...rms.slice(Math.max(0, lo - W), lo), 0), after = Math.max(...rms.slice(k, k + W), 0);
      if (rms[lo] < around / 2 && rms[lo] < after / 2 && (!out.length || k - out.at(-1) > Math.round(0.8 / hop))) out.push(k);
    }
    quiet = 0;
  }
  return out.map(k => Math.round(k * hop * 1000) / 1000);
}
