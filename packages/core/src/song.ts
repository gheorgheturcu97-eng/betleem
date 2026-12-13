// Bethlehem Network Churches — song engine
// One song is stored ONCE as ChordPro-style text: "[G]Mare e [D]Domnul".
// Every part of the app (presenter, stage screen, music stand, phones) derives
// what it needs from that single source.

export type Section = { label: string; lines: string[] };
export type Slide = { label: string; lines: string[] };

const SECTION_LABEL =
  /^\s*(\{(?:c|comment|soc|sov|sob)?:?\s*)?(verse|vers|strofa|strofă|chorus|refren|bridge|punte|pre-?chorus|pre-?refren|post-?chorus|intro|outro|final|tag|ending|instrumental|interlude|solo|vamp|refrain)\b[^\n]*$/i;

const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const NOTES_FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const FLAT_TO_SHARP: Record<string, string> = { Db: 'C#', Eb: 'D#', Gb: 'F#', Ab: 'G#', Bb: 'A#', Cb: 'B', Fb: 'E' };
const SHARP_EXTRA: Record<string, string> = { 'E#': 'F', 'B#': 'C' };

function normalizeNote(n: string): string {
  return FLAT_TO_SHARP[n] ?? SHARP_EXTRA[n] ?? n;
}

/** Clean a section label: "{c: Refren:}" -> "Refren" */
/** A line that is only a section name ("Refren", "Strofa 2:", "{c: Bridge}") — not a lyric that starts with such a word. */
function isLabelLine(t: string): boolean {
  if (!SECTION_LABEL.test(t) || t.length >= 40) return false;
  return /:\s*$/.test(t) || /^\{/.test(t) || /^(verse|vers|strofa|strofă|chorus|refren|bridge|punte|pre-?chorus|pre-?refren|post-?chorus|intro|outro|final|tag|ending|instrumental|interlude|solo|vamp|refrain)\s*\d*\s*$/i.test(t);
}

function cleanLabel(raw: string): string {
  return raw.replace(/^\s*\{(?:c|comment|soc|sov|sob)?:?\s*/i, '').replace(/[}:]+\s*$/, '').trim();
}

/** Split a song body into labelled sections. Empty lines or labels start a new section. */
export function parseSong(body: string): Section[] {
  const sections: Section[] = [];
  let cur: Section = { label: '', lines: [] };
  const push = () => { if (cur.lines.length) sections.push(cur); };
  for (const raw of String(body ?? '').replace(/\r\n?/g, '\n').split('\n')) {   // (a song that is no longer in the library: no words, no error)
    const line = raw.trimEnd();
    const t = line.trim();
    if (/^\{(eoc|eov|eob|end_of_\w+)\}$/i.test(t)) continue; // ChordPro end markers
    if (/^\{(title|t|artist|key|tempo|time|capo)\s*:/i.test(t)) continue; // metadata lines
    if (isLabelLine(t)) {
      push();
      cur = { label: cleanLabel(t), lines: [] };
    } else if (t === '') {
      push();
      cur = { label: '', lines: [] };
    } else {
      cur.lines.push(line);
    }
  }
  push();
  // carry labels forward for unlabeled continuation blocks? No: keep explicit.
  return sections;
}

/** Read {key: G} style metadata from the body. */
export function readMeta(body: string): Record<string, string> {
  const meta: Record<string, string> = {};
  for (const m of String(body ?? '').matchAll(/^\s*\{(\w+)\s*:\s*([^}]*)\}\s*$/gm)) meta[m[1].toLowerCase()] = m[2].trim();
  return meta;
}

/** Lyrics only, without the chords (and without the "> " mark of a band-only line). */
export function stripChords(line: string): string {
  return line.replace(BAND_MARK, '').replace(BAND_PART, '$1').replace(/\[[^\]]*\]/g, '').replace(/\s{2,}/g, ' ').trim();
}

// A line only for the band: the stage screen shows it, the hall does not.
//   "> orice text"                              marked by hand (Editor: clic dreapta → Doar pe scenă)
//   "INSTRUMENTAL: |Bm---|F#m---|Em---|D-F#-|"  found alone: a band word and/or bars with nothing but chords
//   "Instrumental", "Solo:", "Interludiu x2"    a band word alone
const BAND_MARK = /^\s*>\s?/;
//   "Doamne, ne vei călăuzi, <<(Fie-Ți milă!)>>"   only some words of a line: the hall sees the line without them
const BAND_PART = /<<(.*?)>>/g;
const BAND_WORD = /^(instrumental|interludiu|interlude|solo|intro|outro|turnaround)\b\s*(?:x\s*\d+|\d+\s*x)?\s*[:.\-–]?\s*/i;
export function isBandLine(line: string): boolean {
  if (BAND_MARK.test(line)) return true;
  const t = line.replace(/\[[^\]]*\]/g, ' ').replace(/\s{2,}/g, ' ').trim();
  if (!t) return false;                                   // only bracket chords: the hall shows nothing anyway
  const w = t.match(BAND_WORD), rest = w ? t.slice(w[0].length).trim() : t;
  if (w && !rest) return /^(instrumental|interlud|solo)/i.test(w[1]);
  if (!w && !rest.includes('|')) return false;            // plain words (or chords typed above words) are not ours to hide
  const chords = rest.replace(/\b(?:x\s*\d+|\d+\s*x)\b/gi, ' ').replace(/[|\-–.:,/()]+/g, ' ').trim();
  return !!chords && chords.split(/\s+/).every(c => CHORD_TOKEN.test(c) || LOWER_CHORD.test(c) || /^\d+$/.test(c));
}
/** What the hall sees of a line: the words without chords; nothing for a band-only line. */
// ✨ "*cuvânt*" / "*mai multe cuvinte*": the words the kinetic text lifts up; every other screen shows them plain
const MARKS = /\*([^*\n]+?)\*/g;
export function noMarks(line: string): string { return line.replace(MARKS, '$1'); }
export function hallLine(line: string, keepMarks = false): string {
  if (isBandLine(line)) return '';
  const t = stripChords(line.replace(BAND_PART, ' ')).replace(/\s+([,.;:!?])/g, '$1');
  return keepMarks ? t : noMarks(t);
}
/** Editor: mark / unmark as band-only the lines touched by the selection [from, to). Labels and empty lines stay. */
export function toggleBandLines(text: string, from: number, to: number): string {
  // some words inside one line: "<<…>>" around them (again, on the same words, takes it off)
  const sel = text.slice(from, to), ls = text.lastIndexOf('\n', from - 1) + 1, le = text.indexOf('\n', to) < 0 ? text.length : text.indexOf('\n', to);
  if (sel.trim() && !sel.includes('\n') && sel.trim() !== text.slice(ls, le).replace(BAND_MARK, '').trim()) {
    if (/^<<.*>>$/.test(sel.trim())) return text.slice(0, from) + sel.replace('<<', '').replace(/>>(?!.*>>)/, '') + text.slice(to);
    if (text.slice(from - 2, from) === '<<' && text.slice(to, to + 2) === '>>') return text.slice(0, from - 2) + sel + text.slice(to + 2);
    const a = from + (sel.length - sel.trimStart().length), b = to - (sel.length - sel.trimEnd().length);
    return text.slice(0, a) + '<<' + text.slice(a, b) + '>>' + text.slice(b);
  }
  const lines = text.split('\n'); let pos = 0; const hit: number[] = [];
  lines.forEach((l, i) => { const a = pos, b = pos + l.length; pos = b + 1; if (b >= from && a <= Math.max(from, to - (to > from ? 1 : 0)) && l.trim() && !isLabelLine(l.trim())) hit.push(i); });
  const allOn = hit.length > 0 && hit.every(i => BAND_MARK.test(lines[i]));
  for (const i of hit) lines[i] = allOn ? lines[i].replace(BAND_MARK, '') : BAND_MARK.test(lines[i]) ? lines[i] : '> ' + lines[i];
  return lines.join('\n');
}

/** Does this text contain inline chords? */
export function hasChords(body: string): boolean {
  return /\[[A-G][^\]]*\]/.test(body);
}

function transposeNote(note: string, steps: number, preferFlats: boolean): string {
  const idx = NOTES.indexOf(normalizeNote(note));
  if (idx < 0) return note;
  const n = (idx + (steps % 12) + 12) % 12;
  return preferFlats ? NOTES_FLAT[n] : NOTES[n];
}

/** Transpose one chord symbol, e.g. "F#m7/C#". Unknown symbols are returned unchanged. */
export function transposeChord(chord: string, steps: number, preferFlats = false): string {
  const m = chord.match(/^([A-G][b#]?)([^/]*)(?:\/([A-G][b#]?))?$/);
  if (!m) return chord;
  const [, root, rest, bass] = m;
  return transposeNote(root, steps, preferFlats) + rest + (bass ? '/' + transposeNote(bass, steps, preferFlats) : '');
}

/** Transpose every [chord] in a line or a whole body. */
export function transpose(text: string, steps: number, preferFlats = false): string {
  if (!steps) return text;
  return text.replace(/\[([^\]]+)\]/g, (_, c: string) => `[${transposeChord(c.trim(), steps, preferFlats)}]`);
}

/** Semitones from one key to another ("G" -> "A" = 2). Minor suffix ignored. */
export function keyDistance(from: string, to: string): number {
  const a = NOTES.indexOf(normalizeNote(from.replace(/m(in)?$/i, '')));
  const b = NOTES.indexOf(normalizeNote(to.replace(/m(in)?$/i, '')));
  if (a < 0 || b < 0) return 0;
  return (b - a + 12) % 12;
}

/** Keys that usually read better with flats. */
export function prefersFlats(key: string): boolean {
  return /^(F|Bb|Eb|Ab|Db|Gb|Dm|Gm|Cm|Fm|Bbm|Ebm)$/.test(key.trim());
}

/**
 * Turn sections into slides. Long sections are split evenly
 * (a 6-line verse with max 4 becomes 3+3, not 4+2).
 */
export function toSlides(sections: Section[], maxLines = 4): Slide[] {
  const out: Slide[] = [];
  for (const s of sections) {
    const parts = Math.max(1, Math.ceil(s.lines.length / maxLines));
    const size = Math.ceil(s.lines.length / parts);
    for (let i = 0; i < s.lines.length; i += size) out.push({ label: s.label, lines: s.lines.slice(i, i + size) });
  }
  return out;
}

/**
 * Apply an arrangement: ["Strofa 1","Refren","Strofa 2","Refren"].
 * Labels are matched case-insensitively; unknown labels are skipped.
 * With no arrangement, sections are returned as written.
 */
export function arrange(sections: Section[], order?: string[]): Section[] {
  if (!order || !order.length) return sections;
  const byLabel = new Map<string, Section>();
  for (const s of sections) if (s.label && !byLabel.has(s.label.toLowerCase())) byLabel.set(s.label.toLowerCase(), s);
  // "#3" means the 4th section as written — works for sections with no name or with the same name twice
  // "#3" means the 4th section as written — works for sections with no name or with the same name twice.
  // A name brings that section plus the ones right after it with the same name (a verse tagged over several slides).
  return order.flatMap(l => {
    if (/^#\d+$/.test(l)) return sections[+l.slice(1)] ? [sections[+l.slice(1)]] : [];
    const first = byLabel.get(l.toLowerCase()); if (!first) return [];
    const out = [first];
    for (let i = sections.indexOf(first) + 1; i < sections.length && sections[i].label.toLowerCase() === l.toLowerCase(); i++) out.push(sections[i]);
    return out;
  });
}

/** An arrangement written with section numbers ("#0", "#2"…), so every chip points at exactly one section. */
export function arrangementIndexes(sections: Section[], order?: string[] | null): string[] {
  if (!order || !order.length) return sections.map((_, i) => '#' + i);
  // a name stands for that section AND the ones right after it with the same name (a verse cut in two slides by a blank
  // line), exactly as `arrange` plays it; giving back only the first one made the rest vanish from the screen
  return order.flatMap(l => {
    if (/^#\d+$/.test(l)) return +l.slice(1) < sections.length ? [l] : [];
    const i = sections.findIndex(s => s.label && s.label.toLowerCase() === l.toLowerCase());
    if (i < 0) return [];
    const out = ['#' + i];
    for (let j = i + 1; j < sections.length && sections[j].label.toLowerCase() === l.toLowerCase(); j++) out.push('#' + j);
    return out;
  });
}

/** After section k was split into n parts, renumber an index arrangement (the split section plays all its parts). */
export function expandArrangement(order: string[], k: number, n: number): string[] {
  return order.flatMap(t => {
    const i = +t.slice(1);
    if (i < k) return [t];
    if (i === k) return Array.from({ length: n }, (_, j) => '#' + (k + j));
    return ['#' + (i + n - 1)];
  });
}

// ---------------------------------------------------------------------------
// Import helpers
// ---------------------------------------------------------------------------

const CHORD_TOKEN = /^[A-G][b#]?(?:m|maj|min|dim|aug|sus|add|M)?\d*(?:[b#]\d+)*(?:sus\d*)?(?:add\d+)?(?:\/[A-G][b#]?)?$/;

/** Is this line made only of chord symbols (the "chords above lyrics" format)? */
// Romanian / German sheets write minor chords in lower case: "f" = Fm, "c#7" = C#m7, "h" = Bm
const LOWER_CHORD = /^[a-h][b#]?(?:maj|dim|aug|sus|add)?\d*(?:sus\d*)?(?:add\d+)?(?:\/[A-Ha-h][b#]?)?$/;
export function isChordLine(line: string): boolean {
  const tokens = line.trim().split(/\s+/).filter(Boolean);
  if (!tokens.length) return false;
  if (!tokens.some(t => /[A-Ha-h]/.test(t))) return false;
  return tokens.every(t => /^[|/\-x\d.]+$/.test(t) || isChordWord(t));
}
/** "Am", "f#", "A4-", "G-A" (two chords joined), "(D)" */
function isChordWord(t: string): boolean {
  const parts = t.replace(/[()|,]/g, '').split('-').filter(Boolean);
  return parts.length > 0 && parts.every(c => CHORD_TOKEN.test(c) || LOWER_CHORD.test(c));
}
/** The chords of a chord line (plain or half in brackets), each with its column in the words below. */
function chordsOfLine(line: string): { col: number; chord: string }[] {
  const { text, chords } = splitChords(line), out = chords.map(c => ({ col: c.col, chord: chordName(c.chord) }));
  for (const m of text.matchAll(/\S+/g)) {
    if (/^[|/\-x\d.]+$/.test(m[0]) || !isChordWord(m[0])) continue;
    m[0].replace(/[()|,]/g, '').split('-').filter(Boolean).forEach(c => out.push({ col: m.index ?? 0, chord: chordName(c) }));
  }
  return out.sort((a, b) => a.col - b.col);
}
/** A chord line half converted before ("A        [F]e"): with the brackets taken off, only chords are left. */
function isMixedChordLine(line: string): boolean {
  if (!line.includes('[')) return false;
  const plain = line.replace(/\[[^\]]*\]/g, ' ');                 // what is outside the brackets must hold a chord too
  return /[A-Ha-h]/.test(plain) && isChordLine(line.replace(/\[([^\]]*)\]/g, ' $1 '));
}
/** "f" -> "Fm", "c#7" -> "C#m7", "h" -> "Bm", "b" -> "Bbm"; anything else unchanged. */
export function chordName(t: string): string {
  if (!LOWER_CHORD.test(t)) return t;
  const m = t.match(/^([a-h])([b#]?)(.*)$/)!;
  const root = m[1] === 'h' ? 'B' : m[1].toUpperCase() + m[2];   // Romanian sheets: "b" = Bm (English letters, small = minor)
  const rest = m[3].replace(/\/([a-h])/, (_, x) => '/' + (x === 'h' ? 'B' : x.toUpperCase()));
  return root + (/^(maj|dim|aug)/.test(rest) ? '' : 'm') + rest;
}

// "Pre: Isus…", "R: Cel născut…", "Intro: Ab Db": the name of the section written on the same line as the words
// (or the chords). The name goes on its own line; a chord line above the words moves with them.
const INLINE_LABEL = /^(\s*)(B(?=\s*\d*\s*:)|r|ref|refren|refrain|cor|chorus|pre|pr|pre-?\s?refren|pre-?\s?chorus|bridge|punte|pod|intro|final|outro|coda|tag|str(?:ofa|ofă)?\.?\s*\d{1,2}|v\s*\d{1,2}|vers(?:ul)?\s*\d{1,2})\s*(\d*)\s*:\s*(\S.*)$/i;
function inlineLabelName(w: string, n: string): string {
  const t = w.toLowerCase().replace(/\s+/g, '');
  const num = (t.match(/\d+/) || [n])[0] || '';
  if (/^(pre|pr)/.test(t)) return 'Pre-refren' + (num ? ' ' + num : '');
  if (/^(r|ref|refren|refrain|cor|chorus)$/.test(t.replace(/\d+/, ''))) return 'Refren' + (num ? ' ' + num : '');
  if (/^(bridge|punte|pod|b$|b\d)/.test(t)) return 'Bridge' + (num ? ' ' + num : '');
  if (/^intro/.test(t)) return 'Intro';
  if (/^(final|outro|coda)/.test(t)) return 'Final';
  if (/^tag/.test(t)) return 'Tag';
  return 'Strofa ' + (num || '1');
}
/** A song saved before lower-case chords and "Pre: words" were understood: chord letters still sit on lines of words. */
export function needsChordCleanup(body: string): boolean {
  return body.split('\n').some(l => { const t = l.trim(); return !!t && !t.startsWith('{') && ((!t.includes('[') && isChordLine(t)) || isMixedChordLine(t) || (INLINE_LABEL.test(t) && !isLabelLine(t))); });
}
export function splitInlineLabels(text: string): string {
  const out: string[] = [];
  for (const line of text.split('\n')) {
    const m = line.match(INLINE_LABEL);
    if (!m || /^\s*\{/.test(line)) { out.push(line); continue; }
    const cut = line.length - m[4].length;                         // where the words (or chords) start
    const label = inlineLabelName(m[2], m[3]) + ':';
    const prev = out.at(-1);
    if (prev !== undefined && prev.trim() && isChordLine(prev) && !isChordLine(m[4])) {   // the chords above move left with the words
      out.pop();
      const head = prev.slice(0, cut).trim(), rest = prev.slice(cut), lead = rest.length - rest.trimStart().length;   // chords over the name go first
      const shifted = !rest.trim() ? head : head ? head + ' '.repeat(Math.max(1, lead - head.length)) + rest.trimStart() : rest;
      out.push(label, shifted.trimEnd(), m[4]);
    } else out.push(label, m[4]);
  }
  return out.join('\n');
}

/**
 * Convert "chords above lyrics" text (as found on most chord websites and PDFs)
 * into inline ChordPro: the chord is inserted at its column in the lyric line.
 *
 *   G        D
 *   Mare e Domnul    ->   [G]Mare e [D]Domnul
 */
export function chordsOverToChordPro(text: string): string {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (isChordLine(line) || isMixedChordLine(line)) {
      const next = lines[i + 1];
      const chords = chordsOfLine(line);                            // a half-converted line: its bracket chords count as written
      if (next !== undefined && next.trim() !== '' && next.includes('[') && !isChordLine(next) && !isMixedChordLine(next) && !SECTION_LABEL.test(next.trim())) {
        // the words already have some chords: put these in too, by column in the words, keeping theirs
        const { text, chords: have } = splitChords(next);
        const all = [...have, ...chords.filter(c => !have.some(h => Math.abs(h.col - Math.min(c.col, text.length)) <= 1 && h.chord === c.chord)).map(c => ({ col: Math.min(c.col, text.length), chord: c.chord }))];
        let merged = text;
        for (const { col, chord } of all.sort((a, b) => b.col - a.col)) merged = merged.slice(0, col) + `[${chord}]` + merged.slice(col);
        out.push(merged.trimEnd()); i++; continue;
      }
      if (next !== undefined && next.trim() !== '' && !isChordLine(next) && !isMixedChordLine(next) && !SECTION_LABEL.test(next.trim())) {
        let merged = next.padEnd(Math.max(next.length, (chords.at(-1)?.col ?? 0)), ' ');
        for (const { col, chord } of [...chords].reverse()) {
          merged = merged.slice(0, col) + `[${chord}]` + merged.slice(col);
        }
        out.push(merged.trimEnd());
        i++;
      } else {
        // instrumental line; with bars ("|G - - -|C - G -|") the bars stay, for the stage: "[|G] [-] [-] [-|C] …"
        out.push(line.includes('|') ? line.replace(/\[([^\]]*)\]/g, '$1 ').trim().split(/\s+/).map(t => `[${t.replace(/(?<=^|[|\-])[a-h][#b]?(?:\d|maj|dim|sus)*(?=$|[-|/])/g, x => LOWER_CHORD.test(x) ? chordName(x) : x)}]`).join(' ')
          : chords.map(c => `[${c.chord}]`).join(' '));
      }
    } else {
      out.push(line);
    }
  }
  return out.join('\n');
}

/**
 * Turn the labels used on lyric sites into our section labels (only at the start of a stanza;
 * chords in front of the mark are kept, the mark itself is not shown on screen):
 *   "1." "1)" "Str1" "Str. 1" "Strofa 1" "V1:" -> "Strofa 1:"
 *   "R:" "R1:" "Ref:" "Refren 2" "Cor:" "Chorus" -> "Refren:" / "Refren 2:"
 *   "Bridge:" "Punte" "Pod:" -> "Bridge:"; "Pre-refren:" -> "Pre-refren:"; "Intro", "Final"/"Outro"/"Coda", "Tag"
 */
export function labelStanzas(text: string): string {
  const CH = '((?:\\[[^\\]]+\\]\\s*)*)';                        // chords before the mark
  const RULES: [RegExp, (n: string) => string][] = [
    [new RegExp('^' + CH + '(\\d{1,2})[.)]\\s+(.*)$'), n => 'Strofa ' + n],
    [new RegExp('^' + CH + '(?:str(?:ofa|ofă)?|vers(?:e|ul)?|v)\\.?\\s*(\\d{1,2})\\s*[:.)]?\\s*(.*)$', 'i'), n => 'Strofa ' + n],
    [new RegExp('^' + CH + '(?:pre-?\\s?refren|pre-?\\s?chorus)\\s*(\\d*)\\s*(?:[:.]\\s*(.*))?$', 'i'), n => 'Pre-refren' + (n ? ' ' + n : '')],
    [new RegExp('^' + CH + '(?:r|ref|refren|refrain|cor|chorus)\\s*(\\d*)\\s*[:.]\\s*(.*)$', 'i'), n => 'Refren' + (n ? ' ' + n : '')],
    [new RegExp('^' + CH + '(?:refren|chorus)\\s*(\\d*)()$', 'i'), n => 'Refren' + (n ? ' ' + n : '')],
    [new RegExp('^' + CH + '(?:bridge|punte|pod)\\s*(\\d*)\\s*(?:[:.]\\s*(.*))?$', 'i'), n => 'Bridge' + (n ? ' ' + n : '')],
    [new RegExp('^' + CH + 'B\\s*(\\d*)\\s*[:.]\\s*(.*)$'), n => 'Bridge' + (n ? ' ' + n : '')],
    [new RegExp('^' + CH + '(?:PR|Pre)\\s*(\\d*)\\s*[:.]\\s*(.*)$', 'i'), n => 'Pre-refren' + (n ? ' ' + n : '')],
    [new RegExp('^' + CH + '(?:intro)\\s*(\\d*)\\s*(?:[:.]\\s*(.*))?$', 'i'), () => 'Intro'],
    [new RegExp('^' + CH + '(?:final|outro|coda|încheiere|incheiere)\\s*(\\d*)\\s*(?:[:.]\\s*(.*))?$', 'i'), () => 'Final'],
    [new RegExp('^' + CH + '(?:tag)\\s*(\\d*)\\s*[:.]\\s*(.*)$', 'i'), () => 'Tag'],
  ];
  const out: string[] = [];
  let atStart = true;
  for (const line of text.split('\n')) {
    const t = line.trim();
    if (!t) { out.push(line); atStart = true; continue; }
    if (atStart && !isLabelLine(t)) {
      const hit = RULES.map(([re, name]) => { const m = t.match(re); return m && { m, name }; }).find(Boolean);
      if (hit) {
        const [, chords, n, rest = ''] = hit.m;
        out.push(hit.name(n || '') + ':');
        if ((chords + rest).trim()) out.push((chords + rest).trimEnd());
        atStart = false; continue;
      }
    }
    out.push(line); atStart = false;
  }
  return out.join('\n');
}

const REPEAT_MARK = /\/{1,2}:|:\/{1,2}|\((?:x\s*\d|bis|\d\s*x)\)|\s(?:x\s?\d|bis)\s*$/gi;

/** "/: … :/" means "sing twice". The marks are not shown on screen. */
export function stripRepeatMarks(body: string): string {
  return body.split('\n').map(l => {
    if (!REPEAT_MARK.test(l)) return l;
    REPEAT_MARK.lastIndex = 0;
    return l.replace(REPEAT_MARK, ' ').replace(/(\])\s+(?=\S)/g, '$1').replace(/[ \t]{2,}/g, ' ').trim();
  }).join('\n');
}

/**
 * When the chorus is written only once (as on most lyric sites), sing it after every verse and bridge:
 * Strofa 1, Refren, Strofa 2, Refren… Returns section numbers ("#0", "#1"…), or null when nothing changes.
 */
export function autoArrangement(body: string): string[] | null {
  const secs = parseSong(body);
  const kinds = secs.map(s => sectionKind(s.label));
  const c = kinds.indexOf('chorus');
  if (c < 0) return null;
  const chorusLabel = secs[c].label.toLowerCase();
  const group: number[] = [];                                   // the chorus may span several sections with the same name
  for (let i = c; i < secs.length && secs[i].label.toLowerCase() === chorusLabel; i++) group.push(i);
  if (secs.some((s, i) => !group.includes(i) && s.label.toLowerCase() === chorusLabel)) return null;   // already written out
  if (kinds.filter(k => k === 'verse').length < 2) return null;
  const order: string[] = [];
  for (let i = 0; i < secs.length; i++) {
    if (group.includes(i) && i !== group[0]) continue;
    if (i === group[0]) { group.forEach(g => order.push('#' + g)); i = group[group.length - 1]; continue; }
    order.push('#' + i);
    const nextKind = kinds[i + 1];
    if ((kinds[i] === 'verse' || kinds[i] === 'bridge') && i > group[0] && nextKind !== 'chorus' && nextKind !== 'prechorus') group.forEach(g => order.push('#' + g));
    if (kinds[i] === 'prechorus' && i > group[0] && nextKind !== 'chorus') group.forEach(g => order.push('#' + g));
  }
  const same = order.length === secs.length && order.every((t, i) => t === '#' + i);
  return same ? null : order;
}

/** Normalise any pasted/imported text into a clean song body. */
export function normalizeImported(text: string): string {
  let t = text
    .replace(/\r\n?/g, '\n')
    .replace(/ /g, ' ')
    .replace(/[ \t]+$/gm, '')
    // Romanian diacritics: cedilla forms -> correct comma-below forms
    .replace(/ş/g, 'ș').replace(/Ş/g, 'Ș').replace(/ţ/g, 'ț').replace(/Ţ/g, 'Ț')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  t = splitInlineLabels(t);                                     // "Pre: words", "Intro: Ab Db" -> the name on its own line
  if (t.split("\n").some(l => isChordLine(l) || isMixedChordLine(l))) t = chordsOverToChordPro(t); // also fixes mixed pastes
  t = labelStanzas(t);
  // blocks without a name get one (the "/: :/" marks help find the chorus), then the marks are dropped
  if (parseSong(t).some(sec => !sec.label)) t = autoLabel(t);
  return fillChords(stripRepeatMarks(t)).body;   // chords written only on the first verse / chorus go on all of them
}

/**
 * 🔢 A chord as a number of the key (Nashville numbers), for the band: in G, "G" → "1", "Em" → "6m", "D/F#" → "5/7",
 * "C#" → "#4". A minor key counts from its relative major (in Em, "Em" → "6m", "G" → "1"), like most worship charts.
 * Unknown symbols or keys → "".
 */
export function chordNumber(chord: string, key: string): string {
  const k = String(key || '').trim().match(/^([A-G][b#]?)(m(?!aj))?/);
  const c = String(chord || '').trim().match(/^([A-G][b#]?)([^/]*)(?:\/([A-G][b#]?))?$/);
  if (!k || !c) return '';
  let tonic = NOTES.indexOf(normalizeNote(k[1])); if (tonic < 0) return '';
  if (k[2]) tonic = (tonic + 3) % 12;                // the relative major
  const DEG: Record<number, string> = { 0: '1', 1: 'b2', 2: '2', 3: 'b3', 4: '3', 5: '4', 6: '#4', 7: '5', 8: 'b6', 9: '6', 10: 'b7', 11: '7' };
  const deg = (n: string) => { const i = NOTES.indexOf(normalizeNote(n)); return i < 0 ? '' : DEG[(i - tonic + 12) % 12]; };
  const root = deg(c[1]); if (!root) return '';
  const rest = c[2], minor = /^m(?!aj)/.test(rest);
  const q = (minor ? 'm' : '') + (/dim|°/.test(rest) ? '°' : '') + ((rest.match(/\d+/) || [''])[0] === '7' || /maj7/.test(rest) ? (/maj7/.test(rest) ? 'maj7' : '7') : '') + (/sus/.test(rest) ? 'sus' : '');
  const bass = c[3] ? deg(c[3]) : '';
  return root + q + (bass ? '/' + bass : '');
}

/**
 * Render one line as HTML with chords placed above the syllables (stage / music stand).
 * key: also the number of each chord in that key, in brackets ("G (1)"); "" or none = only the chords.
 * words: (the stage) the line breaks only between words, never inside one: the pieces of a word that has a chord in its
 *   middle stay together in a <span class="w">, and a piece the word goes on after has the class "j" (the page draws a
 *   thin dash there when the chord is wider than the syllable, instead of an empty gap inside the word).
 */
export function chordLineToHtml(line: string, escape: (s: string) => string, key = '', words = false): string {
  line = line.replace(BAND_MARK, '').replace(BAND_PART, '$1');
  if (!/\[/.test(line)) return `<span class="ly">${escape(line)}</span>`;
  const parts = line.split(/(\[[^\]]*\])/);
  const ch = (c: string) => { const n = key ? chordNumber(c, key) : ''; return escape(c) + (n ? ` <small class="nn">(${escape(n)})</small>` : ''); };
  const segs: { c: string; t: string; bare?: boolean }[] = [];   // bare = a chord with no words under it
  let pending = '';
  for (const p of parts) {
    if (/^\[.*\]$/.test(p)) { if (pending) segs.push({ c: pending, t: '', bare: true }); pending = p.slice(1, -1); continue; }
    if (!p && !pending) continue;
    segs.push({ c: pending, t: p });
    pending = '';
  }
  if (pending) segs.push({ c: pending, t: '', bare: true });
  if (!words) return segs.map(s => `<span class="seg"><b>${ch(s.c)}</b><i>${s.bare ? '' : escape(s.t) || '&nbsp;'}</i></span>`).join('');
  // one piece = a word (or a part of it) with the spaces after it; the chord sits on the first piece of its text
  const pieces: { c: string; t: string }[] = [];
  for (const s of segs) {
    const m = s.t.match(/\S+\s*|\s+/g) || [''];
    m.forEach((t, i) => pieces.push({ c: i ? '' : s.c, t }));
  }
  let html = '';
  for (let i = 0; i < pieces.length;) {
    let j = i;                                             // the word goes on while no piece ends or starts with a space
    while (j + 1 < pieces.length && pieces[j].t && !/\s$/.test(pieces[j].t) && pieces[j + 1].t && !/^\s/.test(pieces[j + 1].t)) j++;
    const one = (k: number) => `<span class="seg${k < j ? ' j' : ''}"><b>${ch(pieces[k].c)}</b><i>${escape(pieces[k].t)}</i></span>`;
    let g = ''; for (let k = i; k <= j; k++) g += one(k);
    html += j > i ? `<span class="w">${g}</span>` : g;
    i = j + 1;
  }
  return html;
}

// ---------------------------------------------------------------------------
// Put chords from a chord sheet onto OUR lyrics (keeps our sections, order,
// diacritics and line breaks). Used to add chords to songs imported without them.
// ---------------------------------------------------------------------------

export type ChordToken = { norm: string; chords: string[] };

/** Word key used for matching: lower case, no diacritics, letters/digits only. */
export function normWord(w: string): string {
  return w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
}

/** A chord sheet (ChordPro) as a stream of words, each with the chords that start on it. */
export function chordStream(body: string): ChordToken[] {
  const out: ChordToken[] = [];
  for (const raw of body.split('\n')) {
    const line = raw.trim();
    if (!line || (SECTION_LABEL.test(line) && line.length < 40)) continue;
    if (!line.replace(/\[[^\]]*\]/g, '').trim()) continue;          // chords only (intro): skip
    let pending: string[] = [];
    let word = '', wordChords: string[] = [];
    const flush = () => {
      const n = normWord(word);
      if (n) { out.push({ norm: n, chords: wordChords }); wordChords = []; }
      else pending = pending.concat(wordChords), wordChords = [];  // e.g. "/:" repeat marks
      word = '';
    };
    for (const part of line.split(/(\[[^\]]*\])/)) {
      if (/^\[.*\]$/.test(part)) {
        const c = part.slice(1, -1).trim();
        if (!c) continue;
        if (word) wordChords.push(c); else pending.push(c);
        continue;
      }
      for (const ch of part) {
        if (/\s/.test(ch)) { flush(); continue; }
        if (!word && pending.length) { wordChords = pending.concat(wordChords); pending = []; }
        word += ch;
      }
    }
    flush();
  }
  return out;
}

/** Longest common subsequence of two word-key arrays -> pairs [i, j]. */
function lcsPairs(a: string[], b: string[]): [number, number][] {
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
    dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const pairs: [number, number][] = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { pairs.push([i, j]); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++;
  }
  return pairs;
}

/** Guess the key from the first chord: "Am7" -> "Am", "F#" -> "F#". */
/** The key a song is written in: the one saved with it, else {key: …}, else its first chord. */
export function originalKey(key: string | undefined, body: string): string {
  return (key || '').trim() || readMeta(body).key || guessKey(body);
}

/** All keys to choose from, major then minor. */
export const KEYS = ['C', 'C#', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B',
  'Cm', 'C#m', 'Dm', 'D#m', 'Ebm', 'Em', 'Fm', 'F#m', 'Gm', 'G#m', 'Am', 'Bbm', 'Bm'];

export function guessKey(body: string): string {
  return detectKey(body).key;
}

/**
 * The key of a song from all its chords, not from the first one (a song in G often starts on Em, and a song in G
 * written with Gm somewhere was read as G minor). Every key gets points for the chords that belong to it (I, IV and V
 * the most), the first and the last chord count extra for their tonic, and a chord out of the key costs. Between a
 * major key and its relative minor (G / Em), the tonic that is played more and ends the song wins.
 * `sure` (0..1) says how clearly the best key beats the next one.
 */
export function detectKey(body: string): { key: string; sure: number } {
  const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const chords: { r: number; m: boolean; d: boolean }[] = [];
  for (const x of String(body || '').matchAll(/\[([A-H])([b#]?)([^\]\/]*)(?:\/[^\]]*)?\]/g)) {
    let r = PC[x[1] === 'H' ? 'B' : x[1]]; if (r === undefined) continue;
    if (x[2] === '#') r = (r + 1) % 12; else if (x[2] === 'b') r = (r + 11) % 12;
    const q = x[3] || '';
    const dim = /^(dim|o|m7b5|ø)/.test(q), minor = !dim && /^m(?!aj)/.test(q);
    chords.push({ r, m: minor, d: dim });
  }
  if (!chords.length) return { key: '', sure: 0 };
  // degree → [minor?, weight] for a major key; the minor key uses the same chords seen from its own tonic
  const MAJ: [number, boolean, number][] = [[0, false, 3], [5, false, 2], [7, false, 2.2], [9, true, 1.2], [2, true, 1], [4, true, 0.8], [10, false, 0.4], [4, false, 0.4], [2, false, 0.4]];
  const MIN: [number, boolean, number][] = [[0, true, 3], [5, true, 2], [7, true, 1.4], [7, false, 1.6], [3, false, 1.2], [8, false, 1], [10, false, 1], [5, false, 0.3]];
  const first = chords[0], last = chords[chords.length - 1];
  const scores: { key: string; s: number }[] = [];
  for (let t = 0; t < 12; t++) for (const minor of [false, true]) {
    const table = minor ? MIN : MAJ; let s = 0;
    for (const c of chords) {
      if (c.d) { if (((c.r - t + 12) % 12) === (minor ? 2 : 11)) s += 0.5; continue; }
      const hit = table.find(([deg, m]) => (t + deg) % 12 === c.r && m === c.m);
      s += hit ? hit[2] : -1.2;
    }
    const n = chords.length, tonic = (c: { r: number; m: boolean }) => c.r === t && c.m === minor;
    if (tonic(last)) s += 1.5 + n * 0.08;
    if (tonic(first)) s += 1 + n * 0.05;
    scores.push({ key: NAMES[t] + (minor ? 'm' : ''), s: s / n });
  }
  scores.sort((a, b) => b.s - a.s);
  const [a, b] = scores, sure = Math.max(0, Math.min(1, (a.s - b.s) / Math.max(0.3, Math.abs(a.s))));
  return { key: a.key, sure: Math.round(sure * 100) / 100 };
}

/**
 * Copy chords from `sheet` onto `lyrics`. Each section of our song is matched on its own
 * against the whole sheet, so a different section order on the website does not matter.
 * Returns the new body, how many of our words were found (0..1) and how many chords were placed.
 */
export function applyChords(lyrics: string, sheet: string): { body: string; match: number; chords: number } {
  const src = chordStream(sheet);
  const srcKeys = src.map(t => t.norm);
  const lines = lyrics.split('\n');
  type W = { line: number; col: number; norm: string };
  const sections: W[][] = [];
  let cur: W[] = [];
  lines.forEach((line, li) => {
    const t = line.trim();
    if (!t || (SECTION_LABEL.test(t) && t.length < 40)) { if (cur.length) sections.push(cur); cur = []; return; }
    if (/\[[A-G][^\]]*\]/.test(line)) return;                     // already has chords: leave it
    for (const m of line.matchAll(/\S+/g)) {
      const n = normWord(m[0]);
      if (n) cur.push({ line: li, col: m.index ?? 0, norm: n });
    }
  });
  if (cur.length) sections.push(cur);

  const inserts = new Map<number, { col: number; chords: string[] }[]>();
  let total = 0, found = 0, placed = 0;
  for (const sec of sections) {
    total += sec.length;
    const pairs = lcsPairs(sec.map(w => w.norm), srcKeys);
    found += pairs.length;
    for (const [i, j] of pairs) {
      const chords = src[j].chords;
      if (!chords.length) continue;
      const w = sec[i];
      if (!inserts.has(w.line)) inserts.set(w.line, []);
      inserts.get(w.line)!.push({ col: w.col, chords });
      placed += chords.length;
    }
  }
  const out = lines.map((line, li) => {
    const ins = (inserts.get(li) || []).sort((a, b) => b.col - a.col);
    for (const { col, chords } of ins) line = line.slice(0, col) + chords.map(c => `[${c}]`).join('') + line.slice(col);
    return line;
  });
  return { body: out.join('\n'), match: total ? found / total : 0, chords: placed };
}

// ---------------------------------------------------------------------------
// Chords on every section: most sheets (websites, Planning Center PDFs) write the chords only on the first verse and
// the first chorus. The other verses sing the same melody, so the same chords fall on the same syllables.
// ---------------------------------------------------------------------------

const VOWEL = /[aeiouyăâîáéíóúàèìòùäëïöüœæ]/i;
const LETTER = /\p{L}/u;

/** Where each syllable of a line starts (column), for placing a chord on it. Romanian-friendly, good enough for songs. */
export function syllableStarts(text: string): number[] {
  const out: number[] = [];
  for (const m of text.matchAll(/\S+/g)) {
    const w = m[0], base = m.index ?? 0;
    let first = -1, prevEnd = -1;
    for (let i = 0; i < w.length; i++) {
      if (!VOWEL.test(w[i])) continue;
      if (i > 0 && VOWEL.test(w[i - 1])) continue;                   // same vowel group ("ia", "oa", "eu")
      if (first >= 0 && /^i\P{L}*$/iu.test(w.slice(i))) continue;  // Romanian final "i" after a consonant is not a syllable: "ești", "pomi"
      if (first < 0) {                                              // first syllable: from the first letter of the word
        let s = 0; while (s < w.length && !LETTER.test(w[s])) s++;
        first = s; out.push(base + s);
      } else {                                                      // next ones: one consonant before the vowel goes with it
        const c = i - 1 > prevEnd && LETTER.test(w[i - 1]) && !VOWEL.test(w[i - 1]) ? i - 1 : i;
        out.push(base + c);
      }
      let e = i; while (e + 1 < w.length && VOWEL.test(w[e + 1])) e++;
      prevEnd = e;
    }
    if (first < 0) { let s = 0; while (s < w.length && !LETTER.test(w[s])) s++; if (s < w.length) out.push(base + s); }   // "Și", "în" have vowels; "/:" has none
  }
  return out;
}

type ChordAt = { col: number; chord: string };
/** A ChordPro line split into the words and the chords with their column in those words. */
function splitChords(line: string): { text: string; chords: ChordAt[] } {
  let text = ''; const chords: ChordAt[] = [];
  for (const part of line.split(/(\[[^\]]*\])/)) {
    if (/^\[.*\]$/.test(part)) { const c = part.slice(1, -1).trim(); if (c) chords.push({ col: text.length, chord: c }); }
    else text += part;
  }
  return { text, chords };
}

/** Put the chords of `tmpl` (a ChordPro line) on the same syllables of `lyric` (a plain line). */
export function chordsOnSameSyllables(tmpl: string, lyric: string): string {
  const { text, chords } = splitChords(tmpl);
  if (!chords.length) return lyric;
  const S = syllableStarts(text), T = syllableStarts(lyric);
  const at = new Map<number, string[]>();
  const put = (col: number, c: string) => { if (!at.has(col)) at.set(col, []); at.get(col)!.push(c); };
  for (const { col, chord } of chords) {
    const atSpace = col >= text.trimEnd().length;
    let k = -1;
    if (!atSpace) { k = 0; for (let i = 0; i < S.length; i++) if (S[i] <= col) k = i; if (/\s/.test(text[col] || '')) k = S.findIndex(x => x >= col); }
    if (atSpace || k < 0 || !T.length) put(lyric.trimEnd().length, chord);   // a chord after the last word stays at the end
    else put(T[Math.min(k, T.length - 1)], chord);
  }
  let out = lyric;
  for (const col of [...at.keys()].sort((a, b) => b - a)) out = out.slice(0, col) + at.get(col)!.map(c => `[${c}]`).join('') + out.slice(col);
  return out;
}

/**
 * Give chords to the sections that have none, from the first section of the same kind that has them
 * (Strofa 2, 3 from Strofa 1; every Refren from the first Refren). Lines and words never change.
 * Returns the new body and how many sections got chords.
 */
export function fillChords(body: string): { body: string; filled: number } {
  const lines = body.split('\n');
  const hasCh = (l: string) => /\[[A-H][^\]]*\]/.test(l);
  // a band-only line ("Instrumental", "> Ooo") is not sung by the hall: it neither gets chords nor gives them
  // (with a chord inside the word, "Instru[A]mental" stopped being a band line and showed up on the hall screen)
  const lyric = (l: string) => !!stripChords(l).trim() && !isBandLine(l);
  type Block = { kind: SectionKind; label: string; rows: number[] };
  const blocks: Block[] = [];
  let cur: Block | null = null, label = '';
  lines.forEach((raw, i) => {
    const t = raw.trim();
    if (!t) { cur = null; return; }
    if (isLabelLine(t) || /^\{(c|comment|soc|sov|sob)\b/i.test(t)) { label = cleanLabel(t); cur = null; return; }
    if (/^\{/.test(t)) return;
    if (!cur) { cur = { kind: sectionKind(label), label, rows: [] }; blocks.push(cur); label = ''; }
    if (lyric(raw)) cur.rows.push(i);
  });
  const tmpl = new Map<string, Block>();
  for (const b of blocks) {
    const n = b.rows.filter(r => hasCh(lines[r])).length;
    if (n && n * 2 >= b.rows.length && !tmpl.has(b.kind)) tmpl.set(b.kind, b);
  }
  if (!tmpl.size) return { body, filled: 0 };
  let filled = 0;
  for (const b of blocks) {
    if (!b.rows.length || b.rows.every(r => hasCh(lines[r]))) continue;
    const some = b.rows.some(r => hasCh(lines[r]));
    let src = tmpl.get(b.kind);
    if (!src && !b.kind && !some) src = [...tmpl.values()].find(x => x.rows.length === b.rows.length) || tmpl.get('verse');   // no name: same shape
    if (!src || src === b) continue;
    // a block with chords on some lines only (the sheet wrote a chord just where it changes): the missing lines
    // take the chords of the same line in the model; a block without any chords takes them all
    const from = src.rows.filter(r => hasCh(lines[r])).length === src.rows.length || some ? src.rows : src.rows.filter(r => hasCh(lines[r]));
    let did = false;
    b.rows.forEach((r, j) => { if (hasCh(lines[r])) return; const t = lines[from[j % from.length]]; if (!hasCh(t)) return; lines[r] = chordsOnSameSyllables(t, lines[r]); did = true; });
    if (did) filled++;
  }
  return { body: lines.join('\n'), filled };
}

// ---------------------------------------------------------------------------
// Search that forgives: no diacritics needed, words in any order, small typos.
// ---------------------------------------------------------------------------

function editDistanceAtMost1(a: string, b: string): boolean {
  if (a === b) return true;
  const la = a.length, lb = b.length;
  if (Math.abs(la - lb) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < la && j < lb) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (la > lb) i++; else if (lb > la) j++; else { i++; j++; }
  }
  return edits + (la - i) + (lb - j) <= 1;
}

/** Does query word q match text word w? prefix ("biru" -> "biruitor"), or one typo for longer words. */
function wordMatches(q: string, w: string): boolean {
  if (w.startsWith(q)) return true;
  if (q.length >= 4 && editDistanceAtMost1(q, w.slice(0, Math.max(q.length, Math.min(w.length, q.length + 1))))) return true;
  return q.length >= 5 && editDistanceAtMost1(q, w);
}

/** Songs where every query word is found (title counts more). Best matches first. */
// the words of a song are folded once and kept until the song changes: searching a big library at every letter typed
// must not keep busy the same computer that sends the slides
const WORDS = new WeakMap<object, { t: string; b: string; tw: string[]; bw: string[] }>();
function songWords(s: { title: string; body: string }) {
  const c = WORDS.get(s);
  if (c && c.t === s.title && c.b === s.body) return c;
  const v = { t: s.title, b: s.body, tw: s.title.split(/\s+/).map(normWord).filter(Boolean),
    bw: [...new Set(s.body.replace(/\[[^\]]*\]/g, '').split(/\s+/).map(normWord).filter(Boolean))] };
  WORDS.set(s, v); return v;
}
export function rankSongs<T extends { title: string; body: string }>(songs: T[], query: string): T[] {
  const qs = String(query).split(/\s+/).map(normWord).filter(Boolean);
  if (!qs.length) return songs;
  const scored: { s: T; score: number }[] = [];
  for (const s of songs) {
    const { tw, bw } = songWords(s);
    let score = 0, ok = true;
    for (const q of qs) {
      if (tw.some(w => w === q)) score += 6;
      else if (tw.some(w => wordMatches(q, w))) score += 4;
      else if (bw.some(w => w === q)) score += 2;
      else if (bw.some(w => wordMatches(q, w))) score += 1;
      else { ok = false; break; }
    }
    if (ok) {
      const tn = tw.join(' '), qn = qs.join(' ');
      if (tn.startsWith(qn)) score += 5;
      else if (tn.includes(qn)) score += 3;
      scored.push({ s, score });
    }
  }
  return scored.sort((a, b) => b.score - a.score || a.s.title.localeCompare(b.s.title, 'ro')).map(x => x.s);
}

// ---------------------------------------------------------------------------
// Section kinds and colors (Strofa, Refren, Bridge…) and renaming a section.
// ---------------------------------------------------------------------------

export type SectionKind = 'verse' | 'chorus' | 'prechorus' | 'bridge' | 'intro' | 'outro' | 'tag' | '';

export function sectionKind(label: string): SectionKind {
  const t = String(label || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (/pre-?(chorus|refren)/.test(t)) return 'prechorus';
  if (/^(chorus|refren)/.test(t)) return 'chorus';
  if (/^(bridge|punte)/.test(t)) return 'bridge';
  if (/^intro/.test(t)) return 'intro';
  if (/^(outro|final|ending)/.test(t)) return 'outro';
  if (/^tag/.test(t)) return 'tag';
  if (/^(verse|vers|strofa)/.test(t)) return 'verse';
  return '';
}

/**
 * The standard names, like ProPresenter: "Strofa 2" -> "Verse 2", "Refren" -> "Chorus", "Pre-refren" -> "Pre-Chorus",
 * "Punte" -> "Bridge", "Final" -> "Ending". Intro, Tag and names it does not know stay as they are.
 */
export function standardLabel(label: string): string {
  const raw = String(label || '').trim(), num = (raw.match(/(\d+)\s*$/) || [])[1];
  const n = num ? ' ' + num : '';
  switch (sectionKind(raw)) {
    case 'verse': return 'Verse' + (n || ' 1');
    case 'chorus': return 'Chorus' + n;
    case 'prechorus': return 'Pre-Chorus' + n;
    case 'bridge': return 'Bridge' + n;
    case 'intro': return 'Intro' + n;
    case 'outro': return 'Ending' + n;
    case 'tag': return 'Tag' + n;
    default: return raw;
  }
}
/** Every section label line of a song written with the standard names (the words and chords do not change). */
export function standardizeLabels(body: string): string {
  return String(body || '').replace(/\r\n?/g, '\n').split('\n').map(line => {
    const t = line.trim();
    if (!isLabelLine(t)) return line;
    const was = cleanLabel(t), now = standardLabel(was);
    return now === was ? line : now + ':';
  }).join('\n');
}

/** One color per kind of section, same everywhere in the app. */
export const SECTION_COLORS: Record<string, string> = {
  verse: '#5aa9ff', chorus: '#ffb13b', prechorus: '#ff7eb6', bridge: '#b38cff', intro: '#4fd1a5', outro: '#8f96a3', tag: '#47d7e6', '': '#8f96a3',
};
export const sectionColor = (label: string): string => SECTION_COLORS[sectionKind(label)];

/**
 * Give the block made of `lines` a new section label. The label line right above it is replaced;
 * if there is none, the label is written above the block. Returns the body unchanged if the block is not found.
 */
export function setSectionLabel(body: string, lines: string[], label: string, occurrence = 0): string {
  const all = body.replace(/\r\n?/g, '\n').split('\n');
  const want = lines.map(l => l.trimEnd());
  const name = String(label).trim().replace(/:+$/, '');
  if (!want.length || !name) return body;
  let skip = occurrence;                             // the same words can be in the song twice (a chorus): pick the right one
  for (let i = 0; i + want.length <= all.length; i++) {
    if (!want.every((l, k) => all[i + k].trimEnd() === l)) continue;
    if (skip-- > 0) { i += want.length - 1; continue; }
    let j = i - 1;
    while (j >= 0 && all[j].trim() === '') j--;
    const above = j >= 0 ? all[j].trim() : '';
    const isLabel = SECTION_LABEL.test(above) && above.length < 40;
    if (isLabel && j === i - 1) all[j] = name + ':';
    else all.splice(i, 0, ...(i > 0 && all[i - 1].trim() !== '' ? ['', name + ':'] : [name + ':']));
    return all.join('\n');
  }
  return body;
}

/**
 * Give ONE slide its own section label. When the slide is only part of a longer section
 * (a section split over several slides), the section is split in the song so that every
 * slide can have its own tag; the lines before and after keep the old label.
 */
export function setSlideLabel(body: string, sectionLines: string[], from: number, to: number, label: string, oldLabel = '', occurrence = 0): string {
  if (from <= 0 && to >= sectionLines.length) return setSectionLabel(body, sectionLines, label, occurrence);
  const all = body.replace(/\r\n?/g, '\n').split('\n');
  const want = sectionLines.map(l => l.trimEnd());
  const name = String(label).trim().replace(/:+$/, '');
  if (!want.length) return body;                     // an empty name is allowed: it only splits the section
  let skip = occurrence;
  for (let i = 0; i + want.length <= all.length; i++) {
    if (!want.every((l, k) => all[i + k].trimEnd() === l)) continue;
    if (skip-- > 0) { i += want.length - 1; continue; }
    let start = i;
    const above = i > 0 ? all[i - 1].trim() : '';
    if (above && SECTION_LABEL.test(above) && above.length < 40) start = i - 1;   // replace the old label line too
    const part = (lab: string, lines: string[]) => [...(lab ? [lab + ':'] : []), ...lines];
    const blocks = [
      from > 0 ? part(oldLabel, want.slice(0, from)) : null,
      part(name, want.slice(from, to)),
      to < want.length ? part(oldLabel, want.slice(to)) : null,
    ].filter(Boolean) as string[][];
    const block = blocks.flatMap((b, k) => (k ? ['', ...b] : b));
    const before = start > 0 && all[start - 1].trim() !== '' ? [''] : [];
    all.splice(start, i + want.length - start, ...before, ...block);
    return all.join('\n');
  }
  return body;
}


/**
 * Name the sections of a song that has no names yet: a block that comes back (the same words twice or more,
 * or that starts with "R:") is the chorus — "Refren", a second different one "Refren 2"; the others are "Strofa 1", "Strofa 2"…
 * Sections that already have a name keep it.
 */
export function autoLabel(body: string): string {
  const text = body.replace(/\r\n?/g, '\n');
  const meta = text.split('\n').filter(l => /^\s*\{(title|t|artist|key|tempo|time|capo)\s*:/i.test(l));
  const secs = parseSong(text);
  if (!secs.length) return body;
  const words = (s: Section) => s.lines.map(l => stripChords(l)).join(' ').replace(/^\s*R\s*\d*\s*[:.]\s*/i, '').split(/\s+/).map(normWord).filter(Boolean);
  const sim = (a: string[], b: string[]) => { const A = new Set(a), B = new Set(b); let n = 0; for (const w of A) if (B.has(w)) n++; return n / Math.max(1, Math.max(A.size, B.size)); };
  const w = secs.map(words);
  const group: number[] = secs.map(() => -1);                // sections with (almost) the same words share a group
  let g = 0;
  for (let i = 0; i < secs.length; i++) {
    if (group[i] >= 0) continue;
    group[i] = g;
    for (let j = i + 1; j < secs.length; j++) if (group[j] < 0 && w[i].length > 2 && sim(w[i], w[j]) >= 0.8) group[j] = g;
    g++;
  }
  // two blocks in a row that start with the same two words ("Hey, hey, tu…" / "Hey, hey și…") are one chorus
  for (let i = 1; i < secs.length; i++) {
    if (!secs[i].label && w[i].length > 1 && w[i - 1].length > 1 && w[i][0] === w[i - 1][0] && w[i][1] === w[i - 1][1]) {
      const from = group[i]; for (let j = 0; j < secs.length; j++) if (group[j] === from) group[j] = group[i - 1];
    }
  }
  const repeatMark = (s: Section) => /\/:/.test(s.lines.map(l => stripChords(l)).join(' '));   // "/: … :/" = sung twice, a chorus
  const count = (k: number) => group.filter(x => x === k).length;
  const used = new Set(secs.map(s => s.label.toLowerCase()).filter(Boolean));
  const known = new Map<number, string>();           // a group with a named member: the others get the same name
  secs.forEach((s, i) => { if (s.label && !known.has(group[i])) known.set(group[i], s.label); });
  const fresh = (base: string, first: boolean) => {   // "Strofa 3" if 1 and 2 are taken; "Refren" then "Refren 2"…
    for (let n = 1; ; n++) { const name = n === 1 && first ? base : base + ' ' + n; if (!used.has(name.toLowerCase())) { used.add(name.toLowerCase()); return name; } }
  };
  const rMark = (s: Section) => /^\s*(\[[^\]]*\])?\s*R\s*\d*\s*[:.]/i.test(s.lines[0] || '');
  const chorusLike = (k: number) => count(k) > 1 || secs.some((s, i) => group[i] === k && !s.label && (repeatMark(s) || rMark(s)))
    || /^(refren|chorus)/i.test(known.get(k) || '');
  // a block that comes back and every time is followed right away by the chorus is the pre-chorus
  const isPre = (k: number) => {
    if (count(k) < 2 || known.has(k)) return false;
    const at = group.map((x, i) => x === k ? i : -1).filter(i => i >= 0);
    return at.every(i => i + 1 < secs.length && group[i + 1] !== k && chorusLike(group[i + 1]) && count(group[i + 1]) >= count(k));
  };
  const firstChorus = group.findIndex((k, i) => chorusLike(k) && !isPre(k) && !secs[i].label?.match(/^pre/i));
  const chorusRuns = firstChorus < 0 ? 0 : group.filter((k, i) => k === group[firstChorus] && (i === 0 || group[i - 1] !== k)).length;
  const uniqueIdx = secs.map((s, i) => i).filter(i => !secs[i].label && !chorusLike(group[i]) && !known.has(group[i]));
  const lineCount = (i: number) => secs[i].lines.length;
  const usual = (() => { const c = new Map<number, number>(); uniqueIdx.forEach(i => c.set(lineCount(i), (c.get(lineCount(i)) || 0) + 1));
    return [...c.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0; })();
  // the bridge comes late: after the chorus was sung twice, or the last odd block once the verses are done
  const bridgeOrFinal = (i: number): string => {
    if (firstChorus < 0 || i < firstChorus) return '';
    const runsBefore = group.filter((k, j) => j < i && k === group[firstChorus] && (j === 0 || group[j - 1] !== k)).length;
    const last = i === uniqueIdx[uniqueIdx.length - 1];
    if (last && i === secs.length - 1 && lineCount(i) <= 2 && uniqueIdx.length >= 3) return 'Final';
    if (chorusRuns >= 2 && runsBefore >= 2) return 'Bridge';
    if (chorusRuns < 2 && last && uniqueIdx.length >= 4 && lineCount(i) !== usual) return 'Bridge';
    return '';
  };
  const chorusName = new Map<number, string>();
  const names = secs.map((s, i) => {
    if (s.label) return s.label;
    const k = group[i];
    if (known.has(k)) return known.get(k)!;
    if (isPre(k)) { if (!chorusName.has(k)) chorusName.set(k, fresh('Pre-refren', true)); return chorusName.get(k)!; }
    if (chorusLike(k)) { if (!chorusName.has(k)) chorusName.set(k, fresh('Refren', true)); return chorusName.get(k)!; }
    const late = bridgeOrFinal(i);
    if (late) return fresh(late, true);
    return fresh('Strofa', false);
  });
  const out = secs.map((s, i) => [names[i] + ':', ...s.lines.map(l => /^\s*(\[[^\]]*\])?\s*R\s*\d*\s*[:.]\s*/i.test(l) && s.lines[0] === l ? l.replace(/^(\s*(?:\[[^\]]*\])?)\s*R\s*\d*\s*[:.]\s*/i, '$1') : l)].join('\n'));
  return [...meta, ...(meta.length ? [''] : []), out.join('\n\n')].join('\n');
}

/** How many sections before section k have exactly the same lines (to find the right copy of a repeated chorus). */
export function occurrenceOf(sections: Section[], k: number): number {
  const key = sections[k]?.lines.join('\n');
  return sections.slice(0, k).filter(s => s.lines.join('\n') === key).length;
}

// ---------------------------------------------------------------- ✂ Reflow (like ProPresenter): how the song is cut in slides
export type SectionSpan = { label: string; lines: string[]; start: number; end: number; labelAt: number };

/** Where each section of `parseSong` sits in the body (line numbers of its first and last lyric, and of its label). */
export function sectionSpans(body: string): SectionSpan[] {
  const out: SectionSpan[] = [];
  let cur: SectionSpan = { label: '', lines: [], start: -1, end: -1, labelAt: -1 };
  const push = () => { if (cur.lines.length) out.push(cur); };
  body.replace(/\r\n?/g, '\n').split('\n').forEach((raw, i) => {
    const line = raw.trimEnd(), t = line.trim();
    if (/^\{(eoc|eov|eob|end_of_\w+)\}$/i.test(t) || /^\{(title|t|artist|key|tempo|time|capo)\s*:/i.test(t)) return;
    if (isLabelLine(t)) { push(); cur = { label: cleanLabel(t), lines: [], start: -1, end: -1, labelAt: i }; }
    else if (t === '') { push(); cur = { label: '', lines: [], start: -1, end: -1, labelAt: -1 }; }
    else { if (cur.start < 0) cur.start = i; cur.lines.push(line); cur.end = i; }
  });
  push();
  return out;
}

/** A blank line inside a named section = a new slide of the SAME section (as in ProPresenter's Reflow): the part after
 *  the blank line gets the section's label written again, so it stays in every arrangement and keeps its colour.
 *  Parts before the first label, and songs written without labels, are left as they are. */
export function labelBlankSplits(body: string): string {
  const all = body.replace(/\r\n?/g, '\n').split('\n');
  const sp = sectionSpans(body), add: [number, string][] = [];
  let last = '';
  for (const x of sp) { if (x.label) last = x.label; else if (last) add.push([x.start, last]); }
  for (const [at, label] of add.reverse()) all.splice(at, 0, label + ':');
  return all.join('\n');
}

/** Section k and the one after it become one section (one slide when it fits): the blank line and the label between go. */
export function joinSections(body: string, k: number): string {
  const sp = sectionSpans(body), a = sp[k], b = sp[k + 1];
  if (!a || !b) return body;
  const all = body.replace(/\r\n?/g, '\n').split('\n');
  const mid = all.slice(a.end + 1, b.start).filter(l => l.trim() !== '' && !isLabelLine(l.trim()));   // a {comment} between stays
  all.splice(a.end + 1, b.start - a.end - 1, ...mid);
  return all.join('\n');
}

/** After sections k and k+1 were joined, renumber an arrangement by numbers ("#k #k+1" was both halves: now one). Names stay. */
export function collapseArrangement(order: string[], k: number): string[] {
  const out: string[] = [];
  for (const t of order) {
    if (!/^#\d+$/.test(t)) { out.push(t); continue; }
    const i = +t.slice(1);
    if (i === k + 1 && out[out.length - 1] === '#' + k) continue;
    out.push('#' + (i <= k ? i : i - 1));
  }
  return out;
}

// ---------------------------------------------------------------- 🎤 what someone says (or dictates) → the program
const foldRo = (t: string) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const SOLFEGE: Record<string, string> = { do: 'C', re: 'D', mi: 'E', fa: 'F', sol: 'G', la: 'A', si: 'B' };
const NUMBERS: Record<string, number> = { unu: 1, una: 1, intai: 1, prima: 1, primul: 1, doi: 2, doua: 2, trei: 3, treia: 3, patru: 4, patra: 4, cinci: 5, cincea: 5, sase: 6, sasea: 6, sapte: 7, saptea: 7, opt: 8, opta: 8, noua: 9, zece: 10 };

/** "în G", "în re", "tonul la minor", "în fa diez" → the key ("G", "D", "Am", "F#"), and the words without it. */
export function spokenKey(text: string): { key: string; rest: string } {
  const t = foldRo(text);
  const m = t.match(/\b(?:in|ton(?:ul|alitatea)?|pe)\s+(do|re|mi|fa|sol|la|si|[a-g])(?:\s*(#|diez|b\b|bemol))?(?:\s*(minor|m\b|major))?(?=\s|$|[,.;])/);
  if (!m) return { key: '', rest: text };
  const root = SOLFEGE[m[1]] || m[1].toUpperCase();
  const acc = m[2] ? (/#|diez/.test(m[2]) ? '#' : 'b') : '', minor = m[3] && /^m/.test(m[3]) && m[3] !== 'major';
  return { key: root + acc + (minor ? 'm' : ''), rest: (text.slice(0, m.index) + ' ' + text.slice((m.index || 0) + m[0].length)).trim() };
}

/** The parts of a spoken list: "A, apoi B și după C" → ["A", "B", "C"]. */
export function spokenParts(text: string): string[] {
  return String(text || '').split(/\s*(?:[,;.\n]|\bapoi\b|\bdupa aceea\b|\bdupă aceea\b|\bdupa\b|\bdupă\b|\bsi apoi\b|\bși apoi\b|\bthen\b)\s*/i)
    .map(x => x.replace(/^(?:si|și|pune(?:-mi)?|adauga|adaugă|vreau|cantarea|cântarea|piesa)\s+/i, '').trim()).filter(Boolean);
}

/** 🎤 "Mii de laude în G, apoi Psalmul 8 în re" → which titles (by index) and their keys. Titles are matched on their words,
 *  without diacritics, so "mii de laude" finds "Mii de laude (Lauda Celui ce a biruit)". Parts it cannot match come back in `missed`. */
export function spokenSongs(text: string, titles: string[], parts: string[] | null = null): { picks: { index: number; key: string; said: string }[]; missed: string[] } {
  const words = (t: string) => foldRo(t).replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(w => w.length > 1);
  const tw = titles.map(t => words(t));
  const picks: { index: number; key: string; said: string }[] = [], missed: string[] = [];
  for (const part of parts || spokenParts(text)) {
    const { key, rest } = spokenKey(part), q = words(rest).filter(w => !['de', 'si', 'in', 'la', 'cu', 'pe'].includes(w) || words(rest).length < 3);
    if (!q.length) continue;
    let best = -1, score = 0;
    tw.forEach((w, i) => {
      const hit = q.filter(x => w.some(y => y === x || (x.length > 3 && y.startsWith(x)) || (y.length > 3 && x.startsWith(y)))).length / q.length;
      const s = hit - Math.max(0, w.length - q.length) * 0.01 + (foldRo(titles[i]).startsWith(foldRo(rest)) ? 0.05 : 0);
      if (s > score) { score = s; best = i; }
    });
    if (best >= 0 && score >= 0.6) picks.push({ index: best, key, said: part }); else missed.push(part);
  }
  return { picks, missed };
}

/** 🎤 "strofa 1, refren, strofa 2, refren de două ori, bridge, final" → the order as section indexes of the song ("#k").
 *  A number picks the second verse; no number: the first of that kind, then the next ones in turn for verses. */
export function spokenStructure(text: string, sections: Section[]): { order: string[]; missed: string[] } {
  const kinds = sections.map(s => ({ kind: sectionKind(s.label), num: +(String(s.label).match(/(\d+)\s*$/) || [])[1] || 0 }));
  const order: string[] = [], missed: string[] = [];
  let nextVerse = 1;
  for (const part of spokenParts(text)) {
    const t = foldRo(part);
    const kind = /pre[- ]?(refren|chorus|cor)/.test(t) ? 'prechorus' : /(refren|chorus|\bcor\b)/.test(t) ? 'chorus' : /(bridge|punte|\bpod\b)/.test(t) ? 'bridge'
      : /intro/.test(t) ? 'intro' : /(final|ending|outro|sfarsit)/.test(t) ? 'outro' : /\btag\b/.test(t) ? 'tag' : /(strof|vers|verse|\bv\s*\d)/.test(t) ? 'verse' : '';
    if (!kind) { missed.push(part); continue; }
    const times = (() => { const m = t.match(/(?:de\s+)?(\d+|doua|trei|patru)\s+ori|x\s*(\d+)/); return m ? (+(m[1] || m[2]) || NUMBERS[m[1]] || 1) : 1; })();
    const nm = t.replace(/(?:de\s+)?(\d+|doua|trei|patru)\s+ori|x\s*\d+/, '').match(/(\d+)|\b(unu|una|intai|prima|primul|doi|doua|trei|treia|patru|patra|cinci|cincea|sase|sasea|sapte|saptea|opt|opta|noua|zece)\b/);
    let num = nm ? (+nm[1] || NUMBERS[nm[2]] || 0) : 0;
    if (kind === 'verse' && !num) num = nextVerse;
    let i = kinds.findIndex(k => k.kind === kind && (num ? (k.num || 1) === num : true));
    if (i < 0 && kind !== 'verse') i = kinds.findIndex(k => k.kind === kind);
    if (i < 0) { missed.push(part); continue; }
    if (kind === 'verse') nextVerse = (kinds[i].num || 1) + 1;
    for (let r = 0; r < Math.min(times, 6); r++) order.push('#' + i);
  }
  return { order, missed };
}

/** 📷 A song list read from a photo or a PDF: one song per line, with or without numbers, the key written next to it
 *  ("Psalmul 8 (D)", "Aleluia - Em", "3. Mii de laude G"); headings, dates and empty lines are skipped. */
export function listedSongs(text: string, titles: string[]) {
  const parts: string[] = [];
  for (let line of String(text || '').split(/\r?\n/)) {
    line = line.replace(/^\s*(?:\d{1,2}\s*[.,)\-:]|[•·\-–*]|\(\d{1,2}\))\s*/, '').replace(/\s+/g, ' ').trim();
    if (line.length < 3 || /^(program(ul)?|lista|cantari|cântări|data|duminica|duminică|serviciu)\b/i.test(line) || /^\d{1,2}[./]\d{1,2}([./]\d{2,4})?$/.test(line)) continue;
    const k = line.match(/\s*(?:\(([A-G][#b]?m?)\)|[-–—|:]\s*([A-G][#b]?m?)|\s([A-G][#b]?m))\s*$/);   // the key at the end of the line
    if (k) line = line.slice(0, k.index) + ' în ' + (k[1] || k[2] || k[3]);
    parts.push(line);
  }
  return spokenSongs('', titles, parts);
}

// ---------------------------------------------------------------- 🧹 tidy a library: capitals, chords on the whole song
const CAP_LETTER = /\p{L}/u;
/** Every lyric line starts with a capital letter (chords, quotes and numbers before it stay as they are). */
export function capLines(body: string): string {
  return String(body || '').split('\n').map(line => {
    if (/^\s*$/.test(line) || /:\s*$/.test(line.trim()) && line.trim().length < 30 && !/\[/.test(line)) return line;   // empty, section labels
    let inChord = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '[') inChord = true; else if (c === ']') inChord = false;
      else if (!inChord && /\d/.test(c)) return line;   // "2 îngeri…": a number first, leave it
      else if (!inChord && CAP_LETTER.test(c)) return c === c.toLowerCase() && c !== c.toUpperCase() ? line.slice(0, i) + c.toUpperCase() + line.slice(i + 1) : line;
    }
    return line;
  }).join('\n');
}

// ---------------------------------------------------------------------------
// The same song saved more than once, under other titles: found by its words, not by its name.
// ---------------------------------------------------------------------------
const foldLine = (l: string) => stripChords(l).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
/** The distinct lyric lines of a song, folded (no chords, diacritics, punctuation); labels, band lines and very short lines do not count. */
export function lyricLines(body: string): Set<string> {
  const out = new Set<string>();
  for (const sec of parseSong(String(body || ''))) for (const l of sec.lines) { if (isBandLine(l) || /^\{/.test(l.trim())) continue; const f = foldLine(l); if (f.length >= 8) out.add(f); }
  return out;
}
/**
 * Pairs of songs with (almost) the same words: [i, j, how alike], i < j. "How alike" = shared lines / the lines of the
 * LONGER one, so a song inside a medley, or a short chorus inside a long song, is not a pair. Songs under 3 lines are left out.
 */
export function similarSongs(bodies: string[], min = 0.8): [number, number, number][] {
  const sets = bodies.map(lyricLines), idx = new Map<string, number[]>();
  sets.forEach((st, i) => { if (st.size >= 3) for (const l of st) { const a = idx.get(l); if (a) a.push(i); else idx.set(l, [i]); } });
  const shared = new Map<number, number>(), N = bodies.length;
  for (const a of idx.values()) { if (a.length < 2 || a.length > 30) continue; for (let x = 0; x < a.length; x++) for (let y = x + 1; y < a.length; y++) { const k = a[x] * N + a[y]; shared.set(k, (shared.get(k) || 0) + 1); } }
  const out: [number, number, number][] = [];
  for (const [k, c] of shared) { const i = Math.floor(k / N), j = k % N, r = c / Math.max(sets[i].size, sets[j].size); if (r >= min) out.push([i, j, Math.round(r * 100) / 100]); }
  return out.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

// ---------------------------------------------------------------------------
// 🌐 Bilingual: which English lines go with which block of the Romanian song.
// ---------------------------------------------------------------------------
/**
 * For every section of the song (as written), its English lines. Sections are matched by name (Verse 1 with Verse 1,
 * Strofa 1 with Verse 1) and, when a name comes several times (a verse cut in two slides by a blank line), by turn:
 * the first with the first. English written once for a name that comes several times is shared between them by size.
 * A line "-" is an empty place kept on purpose (the Editor writes it).
 */
export function alignEnglish(sections: Section[], enBody: string): string[][] {
  const key = (l: string) => standardLabel(l || '').toLowerCase();
  const en = new Map<string, string[][]>(), groups = new Map<string, number[]>();
  for (const c of parseSong(String(enBody || ''))) { if (!c.label) continue; const k = key(c.label); if (!en.has(k)) en.set(k, []); en.get(k)!.push(c.lines.map(l => stripChords(l)).filter(l => l && l !== '-')); }
  sections.forEach((c, i) => { if (!c.label) return; const k = key(c.label); if (!groups.has(k)) groups.set(k, []); groups.get(k)!.push(i); });
  const out: string[][] = sections.map(() => []);
  for (const [k, idx] of groups) {
    const e = en.get(k); if (!e) continue;
    if (e.length > 1 || idx.length === 1) { idx.forEach((i, o) => { if (e[o]) out[i] = e[o]; }); continue; }
    const lines = e[0], total = idx.reduce((n, i) => n + sections[i].lines.length, 0) || 1; let done = 0, at = 0;
    idx.forEach((i, o) => { done += sections[i].lines.length; const to = o === idx.length - 1 ? lines.length : Math.round(done / total * lines.length); out[i] = lines.slice(at, to); at = to; });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Orders written by number ("#3" = the 4th block) when the song is edited, so no slide gets lost.
// ---------------------------------------------------------------------------
/**
 * The song was edited (blocks cut in two by a blank line, joined, added, removed): the same order, pointing at the new
 * blocks. Each old block becomes the new blocks that hold its lines; names stay names.
 */
export function remapArrangement(order: string[], before: Section[], after: Section[]): string[] {
  const flat = (secs: Section[]) => secs.flatMap((c, i) => c.lines.map(l => ({ i, t: stripChords(l).toLowerCase() })));
  const a = flat(before), b = flat(after), to = before.map(() => [] as number[]);
  for (const [x, y] of lcsPairs(a.map(v => v.t), b.map(v => v.t))) if (!to[a[x].i].includes(b[y].i)) to[a[x].i].push(b[y].i);
  to.forEach((list, i) => {
    if (!list.length) { if (before.length === after.length) list.push(i); return; }   // every line rewritten: the block in the same place
    for (let j = list[0] + 1; j < list[list.length - 1]; j++) if (!list.includes(j)) list.push(j);   // a rewritten part in the middle
    list.sort((p, q) => p - q);
  });
  const out: string[] = []; let last = -1;
  for (const t of order) {
    if (!/^#\d+$/.test(t)) { out.push(t); last = -1; continue; }
    const i = +t.slice(1);
    for (const j of to[i] || []) { if (out[out.length - 1] === '#' + j && last !== i && last !== -1) continue; out.push('#' + j); }   // two blocks joined: once
    last = i;
  }
  return out;
}
/**
 * An order by number that lost the second half of a section (it was cut in two after the order was made): the blocks
 * right after "#n" with the same name, that the order does not hold anywhere, come back after it.
 */
export function healArrangement(order: string[], sections: Section[]): string[] {
  const have = new Set(order);
  return order.flatMap(t => {
    if (!/^#\d+$/.test(t)) return [t];
    const i = +t.slice(1), out = [t], name = sections[i]?.label.toLowerCase();
    if (name) for (let j = i + 1; j < sections.length && sections[j].label.toLowerCase() === name && !have.has('#' + j); j++) out.push('#' + j);
    return out;
  });
}

/**
 * ⇪ The "Versuri" track of an Ableton set: clips named with the first line of a slide, placed where that slide should
 * come. Each line goes to the next slide (in the program's order) whose start reads the same, so a chorus sung three
 * times lands on its three slides in turn. A line that matches nothing is skipped. A clip named with a section
 * (e.g. "Intro", "(Intro)") matches a slide with no words. Result: [{ t, slide, conf }] in time order.
 */
export function lyricCues(slides: Slide[], lines: { t: number; text: string }[], ahead = 8): { t: number; slide: number; conf: number }[] {
  const words = (s: string) => s.split(/\s+/).map(normWord).filter(Boolean);
  const textOf = (sl: Slide) => sl.lines.map(l => hallLine(l)).filter(l => l.trim() && !isChordLine(l)).join(' ');
  const score = (line: string[], sl: Slide): number => {
    const body = words(textOf(sl));
    if (!body.length) { const lab = words(sl.label).join(''); return line.join('') && lab.startsWith(line.join('')) ? 1 : 0; }
    const head = body.slice(0, line.length + 2);
    let i = 0, hit = 0;                                 // the line's words, in order, in the start of the slide
    for (const w of line) { const j = head.indexOf(w, i); if (j >= 0) { hit++; i = j + 1; } }
    return hit / Math.max(line.length, 1);
  };
  const out: { t: number; slide: number; conf: number }[] = [];
  let last = -1;
  for (const l of [...lines].sort((a, b) => a.t - b.t)) {
    const w = words(l.text.replace(/^\(|\)$/g, ''));
    if (!w.length) continue;
    let best = -1, bestS = 0;
    for (let k = last + 1; k < Math.min(slides.length, last + 1 + ahead); k++) {
      const s = score(w, slides[k]);
      if (s > bestS + 0.05) { best = k; bestS = s; }     // the nearest one wins a tie
    }
    if (best < 0 || bestS < 0.6) continue;
    out.push({ t: Math.round(l.t * 100) / 100, slide: best, conf: Math.round(bestS * 100) / 100 });
    last = best;
  }
  return out;
}
