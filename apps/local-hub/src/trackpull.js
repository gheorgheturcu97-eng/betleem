// 🎚 Track-urile făcute pe alt Reverb din rețeaua bisericii (laptopul MD-ului) aduse pe acest calculator: fișierele audio,
// mixul, secțiunile de pe cronologie (cue), tempo-ul și tonul. Pur: ce se ia și cum se schimbă o cântare; hub-ul descarcă
// fișierele și salvează. Ce are cântarea aici în rest (versuri, fundaluri, lumini, texte) nu se atinge.
const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const base = f => String(f || '').split(/[\\/]/).pop();
const clamp = (v, a, b) => Math.min(b, Math.max(a, Number(v) || 0));
const KEYS = /^[A-G][#b]?m?$/;

/** theirs = the setlist of the other hub, as its pages receive it; songs = the library here.
 *  A song is the same by id (both linked to Reverb online), else by its title when the title is only once here.
 *  → { take: [{ their, song }], missing: [titles that have tracks there but are not here] } */
export function matchTracks(theirs, songs) {
  const byId = new Map((songs || []).map(s => [s.id, s])), byTitle = new Map();
  for (const s of songs || []) { const k = fold(s.title); if (k) byTitle.set(k, byTitle.has(k) ? null : s); }
  const take = [], missing = [], seen = new Set();
  for (const it of theirs || []) {
    if (it?.kind !== 'song' || !((it.stems || []).length || it.track)) continue;
    const song = byId.get(it.songId) || byTitle.get(fold(it.title)) || null;
    if (!song) { missing.push(String(it.title || '?')); continue; }
    if (seen.has(song.id)) continue;
    seen.add(song.id); take.push({ their: it, song });
  }
  return { take, missing };
}

/** the audio files a song of the other computer needs */
export const filesOf = it => [...new Set([...(it?.stems || []).map(x => base(x.file)), base(it?.track)].filter(f => f && !f.startsWith('.')))];

/** The song here takes the tracks of the other computer. have(file) = that file is on this computer now.
 *  → { stems, lost } (tracks taken / tracks whose file did not arrive). Nothing changes when no file arrived. */
export function takeTracks(song, their, have = () => true, now = new Date().toISOString()) {
  const all = (their.stems || []).slice(0, 24).map(x => ({ file: base(x.file), name: String(x.name || '').slice(0, 30),
    vol: clamp(x.vol ?? 1, 0, 1.5), muted: !!x.muted, pan: clamp(x.pan, -1, 1) })).filter(x => x.file);
  const stems = all.filter(x => have(x.file)), track = base(their.track), out = { stems: stems.length, lost: all.length - stems.length };
  if (!stems.length && !(track && have(track))) return out;
  if (stems.length) song.stems = stems;
  if (track && have(track)) song.track = track;
  if (Array.isArray(their.cues)) {
    song.cues = their.cues.slice(0, 300).map(c => ({ t: Math.max(0, Math.round(Number(c.t) * 100) / 100), slide: Math.max(0, Math.floor(Number(c.slide) || 0)),
      ...(c.mark ? { mark: true } : {}), ...(c.mark && Number.isFinite(Number(c.conf)) && c.conf !== null ? { conf: clamp(c.conf, 0, 1) } : {}),
      ...(c.mark && /^(ghid|muzica|pauze|ableton|mana|invatat)$/.test(c.src || '') ? { src: c.src } : {}), ...(c.mark && c.lock ? { lock: true } : {}), ...(!c.mark && c.fix ? { fix: true } : {}),
      ...(c.song ? { song: String(c.song).slice(0, 60), label: String(c.label || '').slice(0, 40) } : {}) })).filter(c => Number.isFinite(c.t)).sort((a, b) => a.t - b.t);
    song.cueOrder = Array.isArray(their.arrangement) ? [...their.arrangement] : song.cueOrder || null;
  }
  if (Array.isArray(their.guide) && their.guide.length) song.guide = their.guide.slice(0, 80).map(x => ({ bar: Math.round(clamp(x.bar, 0, 999)), p: Math.round(clamp(x.p, 0, 80)) }));
  const tb = Math.round(Number(their.trackBpm) * 100) / 100; if (tb >= 30 && tb <= 300) song.trackBpm = tb;
  const ob = Math.round(Number(their.origBpm)); if (ob >= 30 && ob <= 300) song.bpm = ob;
  if (KEYS.test(their.trackKey || '')) song.trackKey = their.trackKey;
  if (Number(their.beatOffset) > 0) song.beatOffset = Math.round(Number(their.beatOffset) * 1000) / 1000; else if ('beatOffset' in their) delete song.beatOffset;
  if ([2, 3, 4, 6].includes(Number(their.trackBeats))) song.trackBeats = Number(their.trackBeats);
  song.updatedAt = now;
  return out;
}

/** The moment of the program here follows the moment there in what the tracks depend on: the order of the sections, the
 *  lines per slide, the key and the tempo chosen for this program. Its background, lights and notes stay. */
export function takeItem(mine, their) {
  if (!mine || !their) return;
  if (Array.isArray(their.arrangement) && their.arrangement.length) mine.arrangement = [...their.arrangement]; else if ('arrangement' in mine && their.arrangement === undefined) delete mine.arrangement;
  if (Number(their.maxLines) > 0) mine.maxLines = Math.round(Number(their.maxLines)); else delete mine.maxLines;
  if (KEYS.test(their.key || '')) mine.key = their.key;
  const b = Math.round(Number(their.bpm)); if (b >= 30 && b <= 300) mine.bpm = b; else delete mine.bpm;
}

/** one line for the operator */
export function pullReport(r) {
  const parts = [`Am adus track-urile la ${r.songs} ${r.songs === 1 ? 'cântare' : 'cântări'} de la ${r.from}` + (r.copied ? ` (${r.copied} fișiere noi, ${Math.round(r.bytes / 1048576)} MB)` : ' (fișierele erau deja aici)')];
  if (r.lost) parts.push(`${r.lost} fișiere nu au venit`);
  if (r.missing?.length) parts.push('nu am găsit aici: ' + r.missing.slice(0, 6).join(', '));
  if (r.differ?.length) parts.push('⚠ slide-uri diferite față de acolo (secțiunile pot fi decalate): ' + r.differ.slice(0, 6).join(', '));
  return parts.join('; ') + '.';
}
