// 🎚 R4: MD&TRACK pe cântare, același pe toate calculatoarele bisericii (prin Reverb online, src/reverb-sync.js).
// Ce călătorește, pe fiecare cântare cu track-uri: marcajele și slide-urile pe cronologie (cu lock / fix), ordinea cu care
// au fost făcute, tempo-ul, harta de tempo, primul timp, măsura, tonul track-urilor, ghidul și setările fiecărui track
// (volum, mute, pan, linia de volum, tăieturile). Fișierele audio NU urcă online: dacă lipsesc aici, schimbarea așteaptă
// (cântarea rămâne cum era) până vin din rețea de la celălalt calculator.
// Sunday safety: ce vine cât timp merg track-urile sau sala e folosită așteaptă și se aplică după.
// Pur: hub-ul (server.js) dă biblioteca, ce fișiere sunt aici și dacă e ocupat; aici se decide.

const base = f => String(f || '').split(/[\\/]/).pop();
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const FIELDS = ['track', 'cues', 'cueOrder', 'guide', 'trackBpm', 'beatOffset', 'trackMap', 'trackBeats', 'trackKey'];

/** what of one song travels (null = the song has no tracks); the stems as a list with id = the file, so two computers
 *  that changed two different tracks of the same song both keep their change (mergeDoc merges lists of {id} one by one) */
export function tracksOf(song) {
  if (!song || !((song.stems || []).length || song.track)) return null;
  const out = {};
  out.stems = (song.stems || []).filter(x => x?.file).map(x => {
    const s = { id: base(x.file), name: String(x.name || ''), vol: x.vol ?? 1, muted: !!x.muted, pan: Number(x.pan) || 0 };
    if (x.env) s.env = x.env;
    if (x.src) { s.src = base(x.src); s.clips = x.clips || []; }
    return s;
  });
  for (const k of FIELDS) if (song[k] != null && song[k] !== '' && !(k === 'beatOffset' && !song[k])) out[k] = structuredClone(song[k]);
  return out;
}

/** the audio files one entry needs */
export const filesOf = e => [...new Set([...(e?.stems || []).flatMap(x => [x.id, x.src]), e?.track].map(base).filter(f => f && !f.startsWith('.')))];

/** the whole document of this computer: every song with tracks, plus what came from the others and still waits here
 *  (it counts as already taken, so the next round does not send the old copy back over it) */
export function tracksDoc(songs, pending = {}) {
  const doc = {}, byId = new Map((songs || []).map(s => [s.id, s]));
  for (const s of songs || []) { const e = tracksOf(s); if (e) doc[s.id] = e; }
  for (const [id, p] of Object.entries(pending || {})) {
    const s = byId.get(id);
    if (s && Date.parse(s.updatedAt || 0) > (p.at || 0)) continue;           // changed here after it came: what is here counts
    if (p.data) doc[id] = structuredClone(p.data); else delete doc[id];
  }
  return doc;
}

/** the song takes one entry (null = its tracks were taken out on the other computer: only the MD&TRACK fields go) */
export function applyEntry(song, e, now = new Date().toISOString()) {
  if (!e) { for (const k of ['stems', ...FIELDS]) delete song[k]; song.updatedAt = now; return; }
  song.stems = (e.stems || []).map(x => ({ file: base(x.id), name: String(x.name || '').slice(0, 30), vol: Math.min(1.5, Math.max(0, Number(x.vol ?? 1))),
    muted: !!x.muted, pan: Math.min(1, Math.max(-1, Number(x.pan) || 0)), ...(x.env ? { env: x.env } : {}), ...(x.src ? { src: base(x.src), clips: x.clips || [] } : {}) }));
  for (const k of FIELDS) { if (e[k] != null) song[k] = structuredClone(e[k]); else delete song[k]; }
  song.updatedAt = now;
}

/** The agreed document (after the three-way merge) comes into the library.
 *  lib = { songs, pending } (pending is kept by the hub between rounds); have(file) = the file is here; busy = the tracks
 *  play or the hall is in use. → { applied: [titles], waiting: [{ id, title, missing, why }] }. A backup is asked for
 *  (backup()) once, before the first song that really changes. */
export function takeTracksDoc(lib, agreed, { have = () => true, busy = false, backup = () => {}, now = Date.now() } = {}) {
  lib.pending ||= {};
  const mine = tracksDoc(lib.songs, lib.pending), byId = new Map((lib.songs || []).map(s => [s.id, s]));
  const applied = [], waiting = []; let saved = false;
  for (const id of new Set([...Object.keys(mine), ...Object.keys(agreed || {}), ...Object.keys(lib.pending)])) {
    const want = agreed?.[id] || null, song = byId.get(id), now0 = tracksOf(song);
    if (eq(now0, want)) { delete lib.pending[id]; continue; }                // already so here
    const missing = want ? filesOf(want).filter(f => !have(f)) : [];
    const why = !song ? 'song' : missing.length ? 'files' : busy ? 'busy' : '';
    if (why) {
      if (!eq(lib.pending[id]?.data ?? null, want)) lib.pending[id] = { data: want, at: now, title: song?.title || lib.pending[id]?.title || '' };
      waiting.push({ id, title: song?.title || lib.pending[id].title || '', missing, why });
      continue;
    }
    if (!saved) { backup(); saved = true; }
    applyEntry(song, want, new Date(now).toISOString());
    delete lib.pending[id]; applied.push(song.title || id);
  }
  return { applied, waiting };
}

/** the pending songs whose files are missing here: → [file] (what to bring from the network) */
export const missingFiles = (pending, have) => [...new Set(Object.values(pending || {}).flatMap(p => filesOf(p.data)).filter(f => !have(f)))];
