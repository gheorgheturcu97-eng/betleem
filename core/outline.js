// 📝 The order of a service, said out loud (or typed in one line), without any AI.
// The same file runs in the hub (src/quick.js, the Assistant) and in Reverb online (copied to apps/web/core/outline.js,
// 🎤 in Planific on the phone), so a Sunday said the same way gives the same program in both.
const low = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
const fold = s => low(s).replace(/[.,!?;„”"«»]/g, ' ').replace(/\s+/g, ' ').trim();
const NUM = { unu: 1, una: 1, doi: 2, doua: 2, trei: 3, patru: 4, cinci: 5, sase: 6, sapte: 7, opt: 8, noua: 9, zece: 10 };
const N = '(\\d+|' + Object.keys(NUM).join('|') + ')';
const num = w => Number.isFinite(+w) ? +w : NUM[w] ?? null;

// „Fă structura duminicii: întâi rugăciune, apoi trei cântări de laudă, anunțuri, predica și o cântare la final”
// → the moments in that order (songs only as places, „Cântare de laudă”, until someone picks them). Without any AI:
// a spoken list is one long line, which the small local model got lost in (2026-12-03).
const OUTLINE_HEAD = /^(?:te rog\s+)?(?:(?:fa|faceti|pune|construieste|creeaza|scrie|vreau|da|pregateste)(?:-?mi|-?ne| mi| ne)?\s+)?(?:o |un )?(?:structura|programul|ordinea|schema|planul)(?: programului| serviciului| slujbei)?\s+(?:(?:pentru|unei|de|la|a|al|al unei|pe)\s+)*(?:duminic\w*|servici\w*|slujb\w*|program\w*|seara|dimineata)(?:\s+(?:viitoare|asta|aceasta|urmatoare|de dimineata|de seara|dimineata|seara))*\s*(?::|-|–|cu|asa|astfel|este|e|sa fie|sa aiba)?\s*/;
const MOMENTS = [
  [/predic|cuvant(?:ul)? (?:din|de)|mesajul/, 'sermon', 30, 'Predica'],
  [/rugaciun/, 'prayer', 3, 'Rugăciune'],
  [/anunt/, 'announcement', 5, 'Anunțuri'],
  [/citir|biblie|textul|verset|lectur/, 'reading', 3, 'Citire din Biblie'],
  [/cantar|cantec|cant(?:a|am)|lauda|laude|inchinar|imn|psalm|corul|grupul|solo|duet/, 'song', 5, null],
  [/video|clip|film/, 'media', 3, null],
];
// the phone's dictation often writes no commas: „rugăciune trei cântări de laudă anunțuri predica” → one piece per moment.
// A new moment starts at a moment word (not after „de / din / la”), and takes the number or „o / un” said just before it.
const START = /^(?:rugaciun|cantar|cantec|anunt|predic|citir|lectur|video|clip|imn|psalm|corul|grupul)/;
const LEAD = new RegExp('^(?:o|un|una|niste|' + Object.keys(NUM).join('|') + '|\\d+)$');
function byMoments(piece) {
  const w = piece.split(/\s+/), out = []; let cur = [], has = false;
  for (let i = 0; i < w.length; i++) {
    const f = fold(w[i]), prev = fold(w[i - 1] || '');
    if (START.test(f) && has && !/^(?:de|din|la|cu|pentru)$/.test(prev)) {
      const carry = LEAD.test(prev) ? [cur.pop()] : [];
      if (cur.length) out.push(cur.join(' ')); cur = carry; has = false;
    }
    cur.push(w[i]); if (START.test(f) || /^(?:lauda|laude|inchinare)$/.test(f)) has = true;
  }
  if (cur.length) out.push(cur.join(' '));
  return out;
}
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
// 🎤 One piece of a spoken list that is a moment, not a song: „predica”, „îndemn Ghiță”, „rugăciune”, „anunțuri”, „colecta”.
// It goes into the program named the way it was said. Only a piece that STARTS with a word of a service counts: anything
// else may be a song title heard wrong, and must be reported as "not found", not turned into a moment by mistake.
const MOMENT_WORDS = [
  [/^predic/, 'sermon', 30],
  [/^rugaciun/, 'prayer', 3],
  [/^anunt/, 'announcement', 5],
  [/^(?:citir|lectur|textul biblic|text biblic|verset)/, 'reading', 3],
  [/^(?:video|clip|filmulet|film)/, 'media', 3],
  [/^(?:indemn|marturi|colect|darnici|binecuvantare|benedicti|salut|bun venit|intampinare|poezi|botez|cina|sfanta cina|moment|pauza|interventi|monolog|scenet|pantomim|meditati|devotional|invitati|prezentare|dedicare|ora copiilor|studiu|incheiere|deschidere|felicitar|multumiri|apel|chemare la)/, 'other', 5],
];
export function spokenMoment(part) {
  const p = String(part || '').replace(/^(?:(?:și|si|apoi|pune(?:-mi)?|adaugă|adauga|un|o|și un|si un|și o|si o)\s+)+/i, '').trim(), f = fold(p);
  const k = MOMENT_WORDS.find(([re]) => re.test(f)); if (!k) return null;
  const mins = +(f.match(/(\d+) (?:de )?min/)?.[1]) || 0;
  const title = cap(p.replace(/\s+(?:de )?\d+ (?:de )?min\w*.*$/i, '').replace(/[.,;!?]+$/, '').trim()).slice(0, 80);
  return title ? { kind: k[1], title, minutes: mins || k[2] } : null;
}
export function spokenOutline(text) {
  const raw = String(text || '').trim(), L = low(raw), m = L.match(OUTLINE_HEAD);
  if (!m || m[0].length >= raw.length) return null;
  const pieces = raw.slice(m[0].length).split(/[,;.]|\s(?:și apoi|si apoi|apoi|după aceea|dupa aceea|după care|dupa care|iar|urmat de|urmată de|urmeaza|urmează|și|si)\s/i)
    .map(x => x.trim()).filter(Boolean).flatMap(byMoments);
  const out = [];
  for (let p of pieces) {
    p = p.replace(/^(?:(?:mai |la |în |in )?(?:întâi|intai|început|inceput|final|sfârșit|sfarsit|urmă|urma|încheiere|incheiere)|apoi|după|dupa|pe urmă|pe urma)\s+/i, '').trim();
    const f = fold(p); if (!f) continue;
    const c = f.match(new RegExp('^' + N + '\\b')), n = c ? Math.min(10, num(c[1]) || 1) : 1;
    const body = c ? p.slice(c[0].length).trim() : p.replace(/^(?:o|un|una|niște|niste)\s+/i, '');
    const fb = fold(body), mins = +(fb.match(/(\d+) (?:de )?min/)?.[1]) || 0;
    const k = MOMENTS.find(([re]) => re.test(fb));
    const kind = k ? k[1] : 'other';
    let title = k?.[3] || '';
    if (kind === 'song') title = /lauda|laude/.test(fb) ? 'Cântare de laudă' : /inchinar/.test(fb) ? 'Cântare de închinare' : /final|incheier|sfarsit/.test(fb) ? 'Cântare de încheiere'
      : /corul/.test(fb) ? 'Corul' : /grupul/.test(fb) ? 'Grupul' : 'Cântare';
    if (!title) title = cap(body.replace(/\s+(?:de )?\d+ (?:de )?min\w*.*$/i, '').trim()).slice(0, 80);
    if (!title) continue;
    for (let i = 0; i < n; i++) out.push({ kind, title, minutes: mins || (k ? k[2] : 5) });
  }
  return out.length >= 2 ? out.slice(0, 40) : null;
}
