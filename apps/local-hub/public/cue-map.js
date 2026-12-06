// ✦ MD&TRACK etapa 6 (2026-12-02): from the cues heard in a guide track ("Verse two", "Chorus", "Refren") to a
// proposal of sections on the song's bars, each with a confidence and the reason, for a person to confirm.
// A guide announces a section during the bar before it: the section starts on the first bar line after the
// announcement begins (a quarter of a beat of tolerance, so a voice that starts a hair early still counts for the
// bar it belongs to). Without a tempo there is no grid: the start is a guess (1.5 s later) and the confidence lower.
// Plain module, tested in Node (test/cue-map.test.js).

// the real words; anything else that matched is a common mis-hearing ("chess", "worse", "breach") → less sure
const EXACT = /^(pre ?chorus|pre ?refren|chorus|choruses|chorous|corus|korus|refren|refrenul|verse|verses|vers|versul|strofa|strofă|bridge|bridges|punte|intro|outro|ending|final|tag|instrumental|interlude)$/;
// what each kind is called, for the reasons shown under a row
const NAME = { pre: 'Pre-refren', refren: 'Refren', strofa: 'Strofă', bridge: 'Bridge', intro: 'Intro', final: 'Final', tag: 'Tag', instrumental: 'Instrumental' };
const NO_WORDS = new Set(['intro', 'final', 'tag', 'instrumental']);   // parts usually without lyrics

/**
 * hits: [{ t, end?, kind, n, word? }] (voice.js cuesFromWords) · grid: { bar, beat, off } in seconds or null
 * duration: song length · label(hit) → the song's section label it means, or '' (not in the lyrics)
 * Returns [{ t, bar (1-based, or null), kind, n, label, conf (0–1), why: [...], use }]
 */
export function proposeSections(hits, { grid = null, duration = Infinity, label = () => '' } = {}) {
  const out = [];
  for (const h of hits) {
    const why = []; let conf = 0.9, t, bar = null;
    if (h.kind === '?') { conf = 0.2; why.push(`am auzit „${h.word}”: nu știu ce secțiune anunță`); }
    else if (h.word && !EXACT.test(String(h.word).toLowerCase())) { conf -= 0.25; why.push(`am auzit „${h.word}”` + (NAME[h.kind] ? ` (cred că e ${NAME[h.kind]})` : '')); }
    if (grid?.bar > 0) {
      const beat = grid.beat || grid.bar / 4, k = Math.ceil((h.t - grid.off + beat * 0.25) / grid.bar - 1e-9);
      t = grid.off + k * grid.bar; bar = k + 1;
      const lead = (t - h.t) / grid.bar;            // how far before the section the voice started, in bars
      if (lead > 1.2) { conf -= 0.15; why.push('anunțul vine devreme'); }
    } else { t = h.t + 1.5; conf -= 0.25; why.push('fără tempo: locul e aproximativ'); }
    const lab = label(h);
    if (!lab) {
      conf = Math.min(conf, 0.2);
      const what = NAME[h.kind] ? `${NAME[h.kind]}${h.n ? ' ' + h.n : ''}` : 'secțiunea';
      if (h.kind !== '?') why.push(NO_WORDS.has(h.kind) ? `${what} nu are versuri în cântare: rămâne nebifat` : `versurile cântării nu au ${what}: adaugă-l în versuri dacă vrei să apară`);
    }
    if (t >= duration - 1) continue;                 // announced at the very end: nothing follows
    const prev = out.at(-1);
    if (prev && prev.kind === h.kind && prev.n === (h.n ?? null) && Math.abs(t - prev.t) < (grid?.bar || 2) * 2.01) continue;   // the same cue twice
    out.push({ t: Math.round(t * 1000) / 1000, bar, kind: h.kind, n: h.n ?? null, label: lab, conf, why });
  }
  for (let k = 0; k < out.length; k++) {           // a section of less than two bars is suspicious
    const next = out[k + 1]?.t ?? duration, len = next - out[k].t;
    if (grid?.bar > 0 && len < grid.bar * 1.99) { out[k].conf -= 0.2; out[k].why.push('ține mai puțin de 2 măsuri'); }
  }
  for (const s of out) { s.conf = Math.max(0, Math.min(1, Math.round(s.conf * 100) / 100)); s.use = !!s.label && s.conf >= 0.5; }
  return out;
}

/** Without words (only the pauses of the guide): the places are sure-ish, the names come from the song's order. */
export function proposeFromPauses(times, names, { grid = null, duration = Infinity } = {}) {
  return proposeSections(times.slice(0, names.length).map((t, i) => ({ t, kind: 'x', n: i, word: '' })), { grid, duration, label: h => names[h.n] || '' })
    .map(s => ({ ...s, conf: Math.min(s.conf, 0.45), why: [...s.why, 'numele din ordinea cântării, nu din ghid'], use: !!s.label }));
}

/**
 * The guide was understood only at the start (Whisper missed the later announcements): the rest of the song is filled
 * from the guide's pauses, with the names that come next in the song's order. Nothing the voice found is moved.
 * props: from proposeSections · pauses: seconds where the guide speaks · names: the song's order (arrangement)
 */
export function fillGaps(props, pauses, names, { grid = null, duration = Infinity } = {}) {
  const got = props.filter(p => p.label), last = got.length ? Math.max(...got.map(p => p.t)) : 0;
  if (!names?.length || !Number.isFinite(duration) || last >= duration * 0.7) return props;
  let k = 0; for (const p of got) { const j = names.indexOf(p.label, k); if (j >= 0) k = j + 1; }   // where we are in the order
  const rest = names.slice(k), times = (pauses || []).filter(t => t > last + 6 && t < duration - 2);
  if (!rest.length || !times.length) return props;
  return [...props, ...proposeFromPauses(times, rest, { grid, duration })].sort((a, b) => a.t - b.t);
}
