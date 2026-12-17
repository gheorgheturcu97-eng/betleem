// 🎚 R4: MD&TRACK pe cântare, același pe toate calculatoarele bisericii (prin Reverb online, src/reverb-sync.js).
// Ce călătorește, pe fiecare cântare cu track-uri: marcajele și slide-urile pe cronologie (cu lock / fix), ordinea cu care
// au fost făcute, tempo-ul, harta de tempo, primul timp, măsura, tonul track-urilor, ghidul și setările fiecărui track
// (volum, mute, pan, linia de volum, tăieturile). Fișierele audio NU urcă online: dacă lipsesc aici, schimbarea așteaptă
// (cântarea rămâne cum era) până vin din rețea de la celălalt calculator.
// Sunday safety: ce vine cât timp merg track-urile sau sala e folosită așteaptă și se aplică după.
// Pur: hub-ul (server.js) dă biblioteca, ce fișiere sunt aici și dacă e ocupat; aici se decide.

const base = f => String(f || '').split(/[\\/]/).pop();
/** the same JSON whatever the order of the keys (Postgres jsonb gives them back in its own order) */
export const canon = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(y => [y, x[y]])) : x);
const core = e => { if (!e) return e ?? null; const { at, ...r } = e; return r; };   // `at` = when, not what
const eq = (a, b) => canon(core(a)) === canon(core(b));
const FIELDS = ['track', 'cues', 'cueOrder', 'guide', 'trackBpm', 'beatOffset', 'trackMap', 'trackBeats', 'trackKey'];
const num = (v, lo, hi, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
/** one track, as it travels; the same cleaning both ways, so what comes in and goes out again is exactly the same
 *  (before, a name longer than 30 or a volume out of range came back different every round) */
const stemOf = (x, id) => {
  const s = { id: base(id), name: String(x.name || '').slice(0, 30), vol: num(x.vol ?? 1, 0, 1.5, 1), muted: !!x.muted, pan: num(x.pan, -1, 1, 0) };
  if (x.env) s.env = x.env;
  if (x.src) { s.src = base(x.src); s.clips = x.clips || []; }
  return s;
};
/** a short fingerprint of what travels for a song (to see that it changed here, without keeping a copy) */
const hash = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + ':' + str.length; };
const atOf = song => Math.max(Number(song?.mdAt) || 0, Date.parse(song?.updatedAt || 0) || 0);

/** what of one song travels (null = the song has no tracks); the stems as a list with id = the file, so two computers
 *  that changed two different tracks of the same song both keep their change. `at` = when MD&TRACK last changed on it. */
export function tracksOf(song) {
  if (!song || !((song.stems || []).length || song.track)) return null;
  const out = {};
  out.stems = (song.stems || []).filter(x => x?.file).map(x => stemOf(x, x.file));
  for (const k of FIELDS) if (song[k] != null && song[k] !== '' && !(k === 'beatOffset' && !song[k])) out[k] = structuredClone(song[k]);
  const at = atOf(song); if (at) out.at = at;
  return out;
}

/** 🕐 when MD&TRACK changed here (a track taken out, a marker moved…): the song's `mdAt` is set the first time a sync
 *  round sees it different. seen = { songId: fingerprint }, kept by the hub. A song seen for the first time is not
 *  stamped (its updatedAt stands). → true when something was stamped. */
export function stampTracks(songs, seen, now = Date.now()) {
  let any = false;
  for (const s of songs || []) {
    const e = tracksOf(s), h = e ? hash(canon(core(e))) : null;
    if (h === (seen[s.id] ?? null)) continue;
    if (s.id in seen) { s.mdAt = now; any = true; }                         // also when its tracks were taken out here
    if (h) seen[s.id] = h; else delete seen[s.id];
  }
  return any;
}

/** the audio files one entry needs */
export const filesOf = e => [...new Set([...(e?.stems || []).flatMap(x => [x.id, x.src]), e?.track].map(base).filter(f => f && !f.startsWith('.')))];

/** the whole document of this computer: every song with tracks, plus what came from the others and still waits here
 *  (it counts as already taken, so the next round does not send the old copy back over it). What changed here after it
 *  came (the song is not as it was when it started to wait) counts instead. */
export function tracksDoc(songs, pending = {}) {
  const doc = {}, byId = new Map((songs || []).map(s => [s.id, s]));
  for (const s of songs || []) { const e = tracksOf(s); if (e) doc[s.id] = e; }
  for (const [id, p] of Object.entries(pending || {})) {
    const s = byId.get(id);
    // MD&TRACK changed here meanwhile: what is here counts. Only MD&TRACK: new lyrics (updatedAt, also when they come from
    // another computer) are not a change of the tracks; before 2026-12-17 they cancelled the wait, and a computer without
    // the WAVs sent the song as „tracks taken out”, which took them out on the others too.
    if (s && ('was' in p ? !eq(tracksOf(s), p.was) : (Number(s.mdAt) || 0) > (p.at || 0))) continue;
    if (p.data) doc[id] = structuredClone(p.data); else delete doc[id];
  }
  return doc;
}

/** 🔀 the three-way merge of the MD&TRACK document (reverb-sync's mergeDoc, plus two rules for tracks):
 *  • a track taken out on one computer stays out, even if the other one still has it (or changed its volume): a song's
 *    tracks are never the union of two old lists;
 *  • a song with no agreed copy yet (first round, a new computer) is not merged: the copy changed last (`at`) wins whole. */
export function mergeTracks(mergeDoc, l = {}, b = {}, c = {}) {
  const out = {};
  for (const id of new Set([...Object.keys(l), ...Object.keys(c), ...Object.keys(b)])) {
    const L = l[id], B = b[id], C = c[id];
    if (!L && !C) continue;
    if (!L) { if (B && eq(C, B)) continue; out[id] = structuredClone(C); continue; }   // taken out here, unchanged there
    if (!C) { if (B && eq(L, B)) continue; out[id] = structuredClone(L); continue; }
    if (eq(L, C)) { out[id] = structuredClone((C.at || 0) > (L.at || 0) ? C : L); continue; }
    if (!B) { out[id] = structuredClone((C.at || 0) > (L.at || 0) ? C : L); continue; }
    const m = mergeDoc(L, B, C), had = new Set((B.stems || []).map(x => x.id));
    const lIds = new Set((L.stems || []).map(x => x.id)), cIds = new Set((C.stems || []).map(x => x.id));
    if (Array.isArray(m.stems)) m.stems = m.stems.filter(x => !(had.has(x.id) && (!lIds.has(x.id) || !cIds.has(x.id))));
    const at = Math.max(L.at || 0, C.at || 0); if (at) m.at = at; else delete m.at;
    out[id] = m;
  }
  return out;
}

/** the song takes one entry (null = its tracks were taken out on the other computer: only the MD&TRACK fields go).
 *  The song's updatedAt (the lyrics) is not touched: `mdAt` keeps when MD&TRACK changed (the time of the other copy). */
export function applyEntry(song, e, now = new Date().toISOString(), seen = null) {
  const at = Number(e?.at) || Date.parse(now) || Date.now();
  if (!e) { for (const k of ['stems', ...FIELDS]) delete song[k]; song.mdAt = at; if (seen) delete seen[song.id]; return; }
  song.stems = (e.stems || []).map(x => { const s = stemOf(x, x.id), { id, ...r } = s; return { file: id, ...r }; });
  for (const k of FIELDS) { if (e[k] != null) song[k] = structuredClone(e[k]); else delete song[k]; }
  song.mdAt = at;
  if (seen) { const n = tracksOf(song); if (n) seen[song.id] = hash(canon(core(n))); }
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
    if (eq(now0, want)) { delete lib.pending[id]; continue; }                // already so here (whatever the order of the keys)
    const missing = want ? filesOf(want).filter(f => !have(f)) : [];
    const why = !song ? 'song' : missing.length ? 'files' : busy ? 'busy' : '';
    if (why) {
      if (!eq(lib.pending[id]?.data ?? null, want)) lib.pending[id] = { data: want, at: now, title: song?.title || lib.pending[id]?.title || '', ...(song ? { was: now0 } : {}) };
      waiting.push({ id, title: song?.title || lib.pending[id].title || '', missing, why });
      continue;
    }
    if (!saved) { backup(); saved = true; }
    applyEntry(song, want, new Date(now).toISOString(), lib.seen);
    delete lib.pending[id]; applied.push(song.title || id);
  }
  return { applied, waiting };
}

/** the pending songs whose files are missing here: → [file] (what to bring from the network) */
export const missingFiles = (pending, have) => [...new Set(Object.values(pending || {}).flatMap(p => filesOf(p.data)).filter(f => !have(f)))];
