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
    else if (g && (!g.label || g.conf < 0.75) && r.hits.length >= 2) {   // a sure guide keeps its name; a doubtful one takes the voice's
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
 * The phrases sung in a section, in order, against its lines, in order (an alignment: a phrase goes to a line after
 * the line of the phrase before; phrases or lines may be skipped). A phrase understood only by half still gets its
 * line from its place in the order. → [{ line, t, score }]
 */
export function alignLines(P, lines, { bonus = 0.15 } = {}) {
  const n = P.length, m = lines.length; if (!n || !m) return [];
  const L = lines.map(wordsOf), S = P.map(p => { const h = wordsOf(p.text); return L.map(l => score(h, l)); });
  const dp = Array.from({ length: n + 1 }, () => new Float64Array(m + 1)), how = Array.from({ length: n + 1 }, () => new Int8Array(m + 1));
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    if (!i && !j) continue;
    let best = -1, h = 0;
    if (i > 0 && dp[i - 1][j] > best) { best = dp[i - 1][j]; h = 1; }                 // a phrase not in the lyrics (an ad-lib)
    if (j > 0 && dp[i][j - 1] > best) { best = dp[i][j - 1]; h = 2; }                 // a line not heard
    if (i > 0 && j > 0) { const v = dp[i - 1][j - 1] + S[i - 1][j - 1] + bonus; if (v > best) { best = v; h = 3; } }
    dp[i][j] = best; how[i][j] = h;
  }
  const out = []; let i = n, j = m;
  while (i > 0 || j > 0) { const h = how[i][j]; if (h === 3) { out.push({ line: j - 1, t: P[i - 1].a, score: S[i - 1][j - 1] }); i--; j--; } else if (h === 1) i--; else j--; }
  return out.reverse();
}

/**
 * The slides of each section on time. slidesOf(label) → [{ lines }] (the slides of that section, as on the screens).
 * → per section: [{ t, line, found }] (the first at the section start)
 */
export function placeSlides(sections, slidesOf, { grid = null, duration = Infinity, lead = null, phrases = null } = {}) {
  const beat = grid?.beat || 0.5, before = lead ?? (grid ? beat : 0.5);
  const snap = t => grid ? grid.off + Math.round((t - grid.off) / beat) * beat : Math.round(t * 100) / 100;
  return sections.map((s, k) => {
    const end = sections[k + 1]?.t ?? duration, sl = slidesOf(s.label) || [];
    let line = 0; const firsts = sl.map(x => { const f = line; line += x.lines?.length || 1; return f; });
    // the phrases sung in this section, aligned with its lines in order; without them, the run's own hits
    const inside = phrases ? phrases.filter(p => p.a >= s.t - beat && p.a < end - 0.1) : null;
    // a weak match counts only after a sure one in the section (the order then gives its place); before any, it may be
    // a line of the section before, sung over the border
    const al = inside?.length ? alignLines(inside, sl.flatMap(x => x.lines || [])) : null;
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
      for (let q = j; q < n; q++) at[q].t = grid ? snap(a + (b - a) * (q - j + 1) / steps) : Math.round((a + (b - a) * (q - j + 1) / steps) * 100) / 100;
      for (let q = j; q < n; q++) if (at[q].t <= at[q - 1].t || at[q].t >= b) at[q].t = Math.round((a + (b - a) * (q - j + 1) / steps) * 100) / 100;
    }
    return at.map(x => ({ ...x, t: Math.round(x.t * 1000) / 1000 }));
  });
}

/** everything: the guide's sections + the sung phrases → sections with their slides on time */
export function alignSong({ guide = [], phrases = [], sections, slidesOf, grid = null, duration = Infinity }) {
  const runs = vocalRuns(phrases, sections);
  const secs = mergeSections(guide, runs, { grid, duration });
  const slides = placeSlides(secs, slidesOf, { grid, duration, phrases });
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
