// 🎛→🎹 Reverb conduce Ableton (17 dec 2026): calculatorul pe care cântă Ableton (zona MD&TRACK) primește din program
// „cântarea s-a schimbat” și comenzile ▶ / ⏹ (de pe telefon sau din Reverb) și le trimite lui Ableton ca note MIDI,
// pe canalul 16, pe o ieșire aleasă (de obicei „IAC Driver”). În Ableton fiecare notă se leagă o singură dată (MIDI Map)
// de un locator, de Play și de Stop. Oprit = nimic nu pleacă spre Ableton (Reverb ca înainte).
// Cod propriu; nimic copiat din Ableton: doar note MIDI obișnuite, cum trimite orice controler.

export const CH = 16;                         // canalul ales să nu se bată cu pedala sau cu luminile (1)
export const PLAY = 120, STOP = 121;          // notele pentru Play și Stop; locatorii folosesc 0–99
export const MAX_LOCS = 100;

const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/(\w)-n(?=[a-z])/g, '$1 in')                       // „ne-nchinăm” = „ne închinăm”
  .replace(/\b\d+\s*bpm\b|\b\d+\/\d+\b|[−-]\s*\d+\b|\([^)]*\b(?:cm|bm|b♭m)\b[^)]*\)/g, ' ');
const STOP_WORDS = new Set(['si', 'sa', 'ne', 'lui', 'cu', 'de', 'la', 'in', 'pe', 'din', 'act', 'the', 'live', 'fara', 'negativ']);
export const words = s => new Set(norm(s).split(/[^a-z0-9]+/).filter(w => w.length >= 2 && !/^\d+$/.test(w) && !STOP_WORDS.has(w)));

/** cât de bine se potrivește un titlu din program cu numele unui locator: 0..1 (cuvintele comune / cuvintele titlului) */
export function score(title, loc) {
  const a = words(title), b = words(loc); if (!a.size || !b.size) return 0;
  const stem = w => w.slice(0, 5);                // „bunicii” ~ „bunica”, „înregistrat” ~ „înregistrare”
  const bs = new Set([...b].map(stem));
  let common = 0; for (const w of a) if (bs.has(stem(w))) common++;
  return common / a.size - Math.max(0, b.size - a.size) * 0.01;   // la egalitate câștigă locatorul cu mai puține cuvinte în plus
}

/** Leagă momentele programului de locatorii din setul Ableton, fiecare locator cel mult o dată, cele mai sigure întâi.
 *  setlist: [{ id, title }], locs: [numele locatorilor, în ordinea din set]. Întoarce { [id]: indexul locatorului }. */
export function matchLocators(setlist = [], locs = [], min = 0.5) {
  const pairs = [];
  setlist.forEach((it, i) => { if (!it?.id || !it.title) return; locs.slice(0, MAX_LOCS).forEach((l, j) => { const s = score(it.title, l); if (s >= min) pairs.push({ id: it.id, i, j, s }); }); });
  pairs.sort((x, y) => y.s - x.s || Math.abs(x.i - x.j) - Math.abs(y.i - y.j) || x.j - y.j);
  const map = {}, used = new Set();
  for (const p of pairs) if (!(p.id in map) && !used.has(p.j)) { map[p.id] = p.j; used.add(p.j); }
  return map;
}

/** ce trimite o comandă: [{ n }] (note scurte pe canalul 16) */
export function notesFor(cmd, locIndex) {
  if (cmd === 'loc') return Number.isInteger(locIndex) && locIndex >= 0 && locIndex < MAX_LOCS ? [locIndex] : [];
  if (cmd === 'play') return [PLAY];
  if (cmd === 'stop' || cmd === 'pause') return [STOP];
  return [];
}

/** numele notei, cum îl arată Ableton (60 = C3) */
export const noteName = n => ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][n % 12] + (Math.floor(n / 12) - 2);

/** trimite notele pe o ieșire Web MIDI: note on, apoi note off după 80 ms */
export function pulse(output, notes = []) {
  if (!output) return false;
  const ch = CH - 1;
  for (const n of notes) { output.send([0x90 | ch, n, 127]); setTimeout(() => { try { output.send([0x80 | ch, n, 0]); } catch {} }, 80); }
  return notes.length > 0;
}
