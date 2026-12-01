// 📝 A program written as notes (a concert, an event, a special service) → a program for Planificare:
// acts, songs (who sings, bpm, meter, keys "D apoi E"), moments (monologue, poem, pantomime, sermon, Bible reading,
// intervention), what each team does (🎬 cues: Copii, Lumini, Sunet, Scenă, Cor) and the to-dos.
// Reverb reads it itself, without AI, so it works the same with a small local model (the AI only gives the date).
// A second list of the same songs (after a line „Piese:” / „Lista:”) does not double them: it fills in what is missing.
// Pure: the library lookup comes in as `findSong`. Tests: test/program-text.test.js.

const fold = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const nrm = t => fold(t).replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const KEY = /^[A-G](?:#|b)?m?$/;
const BPM = /(\d{2,3}|\?)\s*(?:bpm|bmp)\b/i;
const METER = /(?:^|\s)([2-7]\/[48]|[¾¼])(?=\s|$|[,.;)])/;
const ACT = /^act\s+([IVX]+|\d+)\b\s*[:.\-–]?\s*(.*)$/i;
const MOMENT = [                                  // keyword → kind, default minutes, label
  [/\bmonolog/i, 'other', 5], [/\bpoezi/i, 'other', 3], [/\bpantomim/i, 'other', 4], [/\bscenet/i, 'other', 5],
  [/\bdram[aă]\b/i, 'other', 5], [/\binterven[tț]/i, 'other', 2], [/\bpredic/i, 'sermon', 30], [/\bm[aă]rturi/i, 'other', 4],
  [/\brug[aă]ciune/i, 'prayer', 3], [/\banun[tț]/i, 'announcement', 3], [/\bvideo\b/i, 'media', 3],
];
const BOOKS = 'geneza|exod|psalm(?:ul|ii)?|proverbe|isaia|ieremia|matei|marcu|luca|ioan|fapte|romani|corinteni|galateni|efeseni|filipeni|coloseni|evrei|iacov|petru|apocalipsa';
const READING = new RegExp(`^(?:\\d\\s*)?(?:${BOOKS})\\s+\\d+(?::\\d+(?:\\s*-\\s*\\d+)?)?`, 'i');
const TODO = /\b(tb|trebuie|de luat|de stabilit|de f[aă]cut|deadline|nu uita[tț]i?)\b|\?\?/i;
const LIST = /^(piese|lista|setlist|c[aâ]nt[aă]ri|c[aâ]ntece|repertoriu)\b.*:/i;
const ARR = /^(refren|strofa|strofele|bridge|pre-?cor(us)?|intro|outro|vers|cor)\b/i;
const NOTE_WORDS = /flashmob|solo|negativ|\bla\b|strofa|refren|vers:|energic|celebrare|soft|dup[aă]|playback/i;

const lev = (a, b) => {                           // edit distance (short strings only)
  if (Math.abs(a.length - b.length) > 3) return 9;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
};
/** the same song or moment, written a little differently („Lumina să o umezi” / „Lumina sa o urmezi”) */
export function sameTitle(a, b) {
  const x = nrm(a), y = nrm(b);
  if (!x || !y) return false;
  if (x === y) return true;
  if (x.length >= 8 && y.length >= 8 && (x.startsWith(y) || y.startsWith(x))) return true;
  return Math.min(x.length, y.length) >= 8 && lev(x, y) <= 2;
}
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const tidy = s => String(s || '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')                    // markdown links: [Tu](http://…) → Tu
  .replace(/\b([A-ZĂÂÎȘȚ]{5,})\b/g, w => w[0] + w.slice(1).toLowerCase())                     // CONCERT → Concert (BB stays)
  .replace(/\s+/g, ' ').replace(/^[\s\-–:,.;]+|[\s\-–:,;]+$/g, '').trim();

/** what each team has to do, read from a piece of text (a note, a line under a moment) */
function cuesIn(text) {
  const t = fold(text), out = [];
  if (/\bcop(ii|iii)\b.*\b(coboar|urc|intr|vin|ies|canta|c[aâ]nt)|\bcu cop(ii|iii)\b|flashmob/.test(t)) out.push({ team: 'Copii', text: cap(tidy(text)).slice(0, 120), before: 2 });
  if (/\blumin\w*\s+(inchis|stins|aprin|scazut)|\bstinge\w* lumin|\blumini\b/.test(t)) out.push({ team: 'Lumini', text: cap(tidy(text)).slice(0, 120), before: 0 });
  if (/inregistr/.test(t)) out.push({ team: 'Sunet', text: 'Pornește înregistrarea', before: 0 });
  else if (/\bnegativ/.test(t)) out.push({ team: 'Sunet', text: 'Negativul pregătit', before: 2 });
  else if (/microfon/.test(t)) out.push({ team: 'Sunet', text: cap(tidy(text)).slice(0, 120), before: 2 });
  if (/\b(iesle\w*|recuzit\w*|decor\w*|biblie|telefon\w*|radio\w*|masa)\b/.test(t)) out.push({ team: 'Scenă', text: cap(tidy(text)).slice(0, 120), before: 3 });
  if (/\bcor(ul)?\b/.test(t)) out.push({ team: 'Cor', text: cap(tidy(text)).slice(0, 120), before: 1 });
  return out;
}
/** (…) groups: who sings / leads, or a note */
function parens(s) {
  const who = [], notes = [];
  const rest = s.replace(/\(([^()]*)\)/g, (_, inner) => {
    const v = inner.replace(/[?…]+/g, '').replace(/\s+/g, ' ').trim();
    if (!v || KEY.test(v)) return ' ';
    if (v.length <= 30 && !NOTE_WORDS.test(v) && (/\p{Lu}/u.test(v) || /^(to[tț]i|toate|cu cop|copiii|corul)/i.test(v))) who.push(v);
    else notes.push(v);
    return ' ';
  });
  return { rest, who, notes };
}

/** one line that is a song: „3. Why God? (Alex + Estera) 175 bpm ¾ C apoi F (la strofa 2)” */
function songLine(line) {
  const m = line.match(BPM) || line.match(/\s(\d{2,3})(?=\s+(?:[2-7]\/[48]|[¾¼]|[A-G](?:#|b)?m?)(?:\s|$))/);   // „158 ¾ A”: bpm without the word
  let head = m ? line.slice(0, m.index) : line, tail = m ? line.slice(m.index + m[0].length) : '';
  if (!m && /\)[^()]+$/.test(head)) { const k = head.lastIndexOf(')') + 1; tail = head.slice(k); head = head.slice(0, k); }   // „(toate fetele) cu negativ”
  const bpm = m && m[1] !== '?' ? Number(m[1]) : 0;
  const meter = (line.match(METER) || [])[1]?.replace('¾', '3/4').replace('¼', '1/4') || '';
  const keys = [];
  if (m) {                                         // keys come right after the bpm / meter: „D apoi E apoi F#”, „(Dm) Em”, „F#(Ethan)”
    const words = tail.replace(/\(/g, ' (').replace(/\)/g, ') ').split(/\s+/).filter(Boolean);
    let k = 0;
    for (; k < words.length; k++) {
      const w = words[k].replace(/^\(|\)$|[,.;]$/g, '');
      if (KEY.test(w)) keys.push(w);
      else if (!/^(apoi|->|→|-|și|si|[2-7]\/[48]|[¾¼]|)$/i.test(w)) break;
    }
    tail = words.slice(k).join(' ');
  }
  const a = parens(head), b = parens(tail);
  let title = tidy(a.rest), extra = '';
  const dash = title.match(/^(.{3,}?)\s*[-–]\s+(.+)$/);       // a dash with a space after it (not „ne-nchinăm”, „piesă-n”)
  if (dash) {                                      // „Lumina lumii- Revers” keeps the version, „… - flashmob cu copiii” is a note
    const [left, right] = [dash[1], dash[2]];
    if (/^\p{Lu}[\p{L}]*$/u.test(right.trim()) && !/^[A-ZĂÂÎȘȚ]{2,}$/.test(right.trim())) title = `${left.trim()} (${right.trim()})`;
    else { title = left.trim(); extra = right.trim(); }
  }
  const notes = [extra, ...a.notes, tidy(b.rest), ...b.notes].map(x => tidy(x)).filter(Boolean);
  return { kind: 'song', title: tidy(title).replace(/[.?!]+$/, '') + (/\?$/.test(tidy(title)) && /why|de ce/i.test(title) ? '?' : ''),
    leader: [...a.who, ...b.who].join(', '), bpm, meter, keys, notes };
}

/**
 * Reads a program written as notes. `findSong(title)` → the library song or null (strict match).
 * Returns { title, notes, todo, items } where items are ready for Planificare (cleanItems shape).
 */
export function readProgram(text, { findSong = () => null } = {}) {
  const lines = String(text || '').split(/\r?\n/).map(l => l.replace(/\s+/g, ' ').trim());
  const items = [], todo = [], head = [];
  let act = null, actMinutes = 0, merge = false, lastMerged = -1, title = '';
  const last = () => items[items.length - 1];
  const addCues = (it, text) => { if (!it) return; it.cues ||= [];
    for (const c of cuesIn(text)) if (!it.cues.some(x => x.team === c.team) && it.cues.length < 6) it.cues.push(c); };
  const push = it => {
    if (merge) {                                   // the second list: fill in the item already there (same order), or slip it in after
      const from = items.findIndex((x, i) => i > lastMerged && sameTitle(x.title, it.title));
      const at = from >= 0 ? from : items.findIndex(x => sameTitle(x.title, it.title));
      if (at >= 0) {
        const x = items[at];
        if (nrm(it.title).length < nrm(x.title).length && nrm(x.title).startsWith(nrm(it.title))) { x.notes.unshift(tidy(x.title.slice(it.title.length))); x.title = it.title; }
        for (const k of ['leader', 'bpm', 'meter']) if (it[k]) x[k] = it[k];
        if (it.keys?.length) x.keys = it.keys;
        for (const n of it.notes || []) if (n && !x.notes.some(y => nrm(y) === nrm(n))) x.notes.push(n);
        lastMerged = at; return x;
      }
      items.splice(lastMerged + 1, 0, it); lastMerged++; return it;
    }
    if (act) { it.act = act; it.actMinutes = actMinutes; act = null; }
    items.push(it); return it;
  };

  for (let raw of lines) {
    if (!raw || raw.length > 170 || /^\/\/|^\/:|^\(/.test(raw)) continue;      // empty, long prose, // comments, /: lyrics :/, stage directions
    const bullet = /^[*\-•·]\s+/.test(raw);
    let line = raw.replace(/^[*\-•·]+\s*/, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').trim();   // [Tu](http://…)-mi → Tu-mi
    if (!line) continue;
    const numbered = /^\d{1,2}\s*[.)]\s+/.test(line);
    line = line.replace(/^\d{1,2}\s*[.)]\s+/, '');
    if (LIST.test(line)) { merge = true; lastMerged = -1; continue; }
    const a = line.match(ACT);
    if (a) {
      const name = tidy(a[2].replace(/\(.*?\)/g, '').replace(/[-–]?\s*\d+\s*min\w*/i, ''));
      act = `Act ${a[1].toUpperCase()}${name ? ' · ' + cap(name.toLowerCase()).replace(/&/g, 'și') : ''}`;
      actMinutes = Number((a[2].match(/(\d+)\s*min/i) || [])[1]) || 0;
      continue;
    }
    if (!items.length && !act && !BPM.test(line) && !numbered && !MOMENT.some(([r]) => r.test(line)) && !READING.test(line)) {   // the top: title and theme
      if (/^\d{1,2}\s*[./]\s*\d{1,2}\s*[./]\s*\d{2,4}$/.test(line)) continue;
      if (!title && /concert|eveniment|serviciu|seara|festival|program/i.test(line)) title = tidy(line);
      else if (line.length <= 160) head.push(tidy(line));
      continue;
    }
    // a song: bpm written, or a numbered line that is not a moment
    if (BPM.test(line) || (numbered && !MOMENT.some(([r]) => r.test(line)) && !READING.test(line))) {
      const s = songLine(line);
      if (!s.title) continue;
      const it = push({ ...s, minutes: 4 });
      for (const n of s.notes) if (!/^vers\b/i.test(n)) addCues(it, n);
      continue;
    }
    if (/\bpersonaj/i.test(line) && !BPM.test(line) && !/^\S*\s*predic/i.test(line) && last()) {   // who plays what
      last().notes.push(tidy(line)); addCues(last(), line); if (TODO.test(line)) todo.push(tidy(line)); continue;
    }
    if (TODO.test(line) && !numbered) { todo.push(tidy(line).replace(/\?+$/, '?')); continue; }
    if (READING.test(line)) { const it = push({ kind: 'reading', title: cap(tidy(line)), notes: [], minutes: 2 }); addCues(it, line); continue; }
    const mo = MOMENT.find(([r]) => r.test(line));
    if (mo && line.length <= 140 && !/^personaj/i.test(line)) {
      const p = parens(line.split('//')[0]);
      const after = line.includes('//') ? tidy(line.split('//').slice(1).join(' ')) : '';
      const prev = last();
      if (!merge && prev && prev.kind === mo[1] && mo[0].test(prev.title)) {     // „Monolog de Crăciun” under „monolog bătrânica”: the same moment
        prev.notes.push(tidy(line)); continue;
      }
      const t = cap(tidy(p.rest.replace(/\s+[-–]\s*|\s*[-–]\s+/g, ' - ').replace(/-(\s*-)+/g, '-')));
      const it = push({ kind: mo[1], title: t, leader: p.who.join(', '), notes: [...p.notes, after].filter(Boolean), minutes: /\bscurt/i.test(line) ? 2 : mo[2] });
      addCues(it, line);
      continue;
    }
    const prev = last();
    if (!prev) continue;
    if (ARR.test(line) && line.length <= 40 && prev.kind === 'song') { prev.arr = [...(prev.arr || []), line]; continue; }   // „Refren x1 în D”
    const dash = line.match(/^(.{6,}?)\s*[-–]\s+(.+)$/);
    const seen = dash && !merge && items.find(x => x.kind === 'song' && sameTitle(x.title, dash[1]));
    if (seen) {                                    // „Lumina sa o urmezi - tot refrenul cu copiii”: the song again
      const it = push({ kind: 'song', title: seen.title, leader: '', bpm: seen.bpm, meter: seen.meter, keys: seen.keys, notes: [tidy(dash[2])], minutes: /refren/i.test(dash[2]) ? 2 : 4 });
      addCues(it, dash[2]); continue;
    }
    if (bullet && /^[\p{L} ]{2,20}:\s*\S/u.test(line) && line.length <= 60) {   // „Isus: Emi” under the pantomime
      prev.notes.push(tidy(line)); addCues(prev, line); continue;
    }
    if (line.length <= 90 && cuesIn(line).length && !/[!?]$/.test(line)) addCues(prev, line);                  // „Lumina închisă (comandă din Ableton)”
  }

  // an act with its minutes written („ACT II … 35 minute”): a sermon takes them all, else the moments share them
  for (let i = 0; i < items.length; i++) {
    if (!items[i].actMinutes) continue;
    let j = i + 1; while (j < items.length && !items[j].act) j++;
    const part = items.slice(i, j), want = items[i].actMinutes, sermon = part.find(x => x.kind === 'sermon');
    if (sermon && part.length === 1) sermon.minutes = want;
    else if (sermon) { const rest = part.filter(x => x !== sermon).reduce((a, x) => a + x.minutes, 0); sermon.minutes = Math.max(5, want - rest); }
    else { const sum = part.reduce((a, x) => a + x.minutes, 0); for (const x of part) x.minutes = Math.max(1, Math.round(x.minutes * want / sum)); }
  }

  // the library: a song found there gets its words; a song found twice goes to the one whose title says more
  const used = new Map();
  for (const it of items) {
    if (it.kind !== 'song') continue;
    const s = findSong(it.title.replace(/\b[A-Z]{3,}\b/g, ' ').replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim());
    if (!s) continue;
    const score = nrm(it.title).split(' ').filter(w => nrm(s.title).includes(w)).length;
    const had = used.get(s.id);
    if (had && had.score >= score) continue;
    if (had) delete had.it.song;
    it.song = s; used.set(s.id, { it, score });
  }

  const out = items.map(it => {
    const multi = (it.keys || []).length > 1;
    const notes = [
      [it.bpm ? it.bpm + ' bpm' : '', it.meter].filter(Boolean).join(', '),
      multi ? 'Tonuri: ' + it.keys.join(', apoi ') : '',
      it.arr?.length ? it.arr.join(', ') : '',
      ...(it.notes || []),
    ].filter(Boolean).join('. ').replace(/\.\./g, '.').slice(0, 300);
    const key = it.song ? (it.keys?.[0] || '') : (it.keys || []).join('-').slice(0, 8);
    return {
      kind: it.song ? 'song' : it.kind === 'song' ? 'other' : it.kind,
      ...(it.song ? { songId: it.song.id } : {}),
      title: it.title.slice(0, 120), key, leader: (it.leader || '').slice(0, 60), notes, minutes: it.minutes || 4,
      ...(it.act ? { act: it.act } : {}),
      ...(it.cues?.length ? { cues: it.cues } : {}),
      inLibrary: it.kind === 'song' ? !!it.song : undefined,
    };
  });
  return { title, notes: head.join('. ').replace(/\.\./g, '.').slice(0, 600), todo: [...new Set(todo)].slice(0, 12), items: out };
}

/** a program written as notes, not a short request: several songs with bpm / numbers, or acts */
export function looksLikeProgram(text) {
  const lines = String(text || '').split(/\r?\n/);
  const n = lines.filter(l => BPM.test(l) || ACT.test(l.replace(/^[*\-•·]+\s*/, '')) || /^\s*[*\-•·]?\s*\d{1,2}\s*[.)]\s+\S/.test(l)).length;
  return String(text || '').length > 250 && n >= 4;
}

const MONTHS = ['ian', 'feb', 'mar', 'apr', 'mai', 'iun', 'iul', 'aug', 'sep', 'oct', 'noi', 'dec'];
/** wall-clock time in Romania → the real moment */
function roTime(y, mo, d, h, mi) {
  const guess = Date.UTC(y, mo, d, h, mi);
  const part = t => Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Bucharest', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
    .formatToParts(new Date(t)).map(p => [p.type, +p.value]));
  const p = part(guess), seen = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
  return new Date(guess - (seen - guess));
}
/** „20 decembrie la 18”, „pe 20.12 ora 18:30”, „20 dec 2026, 17:00” → Date (Romanian time), or null. No time → 18:00 for an
 *  evening word, else 10:00; `time` says whether the hour was written. */
export function parseRoDate(text, now = new Date()) {
  let t = fold(text);
  let h = null, mi = 0;
  const tm = t.match(/\b(?:la|ora|de la|incepe la)\s*(?:ora\s*)?(\d{1,2})(?:[:.](\d{2}))?\b/) || t.match(/\b(\d{1,2}):(\d{2})\b/);
  if (tm && +tm[1] <= 23) { h = +tm[1]; mi = +(tm[2] || 0); t = t.replace(tm[0], ' '); }
  let d, mo, y;
  const w = t.match(/\b(\d{1,2})\s*(ianuarie|februarie|martie|aprilie|mai|iunie|iulie|august|septembrie|octombrie|noiembrie|decembrie|ian|feb|mar|apr|iun|iul|aug|sep|sept|oct|noi|nov|dec)\b\.?(?:\s*(\d{4}))?/);
  const n = t.match(/\b(\d{1,2})[./](\d{1,2})(?:[./](\d{2,4}))?\b/);
  if (w) { d = +w[1]; mo = MONTHS.indexOf(w[2].replace('nov', 'noi').slice(0, 3)); y = w[3] ? +w[3] : null; }
  else if (n && +n[2] >= 1 && +n[2] <= 12) { d = +n[1]; mo = +n[2] - 1; y = n[3] ? (+n[3] < 100 ? 2000 + +n[3] : +n[3]) : null; }
  else return null;
  if (!(d >= 1 && d <= 31) || mo < 0) return null;
  const evening = /\bseara|seara\b|\bconcert/.test(t);
  const hour = h ?? (evening ? 18 : 10);
  if (!y) { y = now.getFullYear(); if (roTime(y, mo, d, 23, 59) < now) y++; }
  const date = roTime(y, mo, d, hour, mi);
  return { date, time: h !== null };
}
