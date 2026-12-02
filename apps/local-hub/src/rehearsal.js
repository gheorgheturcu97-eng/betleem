// 🎧 Repetițiile mele: the song's tracks go to Reverb online so the team can rehearse at home, on the phone.
// Pachetul 2 (2026-12-02): the tracks of a song are put in groups, and each group becomes ONE file online, a fader on
// the phone:
//   click → „Click”   ·   guide → „Guide”   ·   band → „Trupa” (the tracks chosen for it, summed here: src/wavmix.js)
//   track → a fader of its own (a bass, the keys, a vocal…)   ·   full → the whole song in one file (an
//   „Instrumental + Guide” bounce, or made here from guide + band + tracks); it plays with the phone's screen locked.
// The group is guessed from the track's name and can be changed in „☁ Pentru repetiții” (kept in song.repGroups).
// The WAVs in Documents/Betleem/media stay here; AAC copies (.m4a, afconvert, part of macOS) go to the PRIVATE bucket
// "repetitii" through the reverb-hub function (this computer's own key, no person signs in). A file already sent with the
// same tracks (same size and date) is not made again; what is online and no longer wanted is removed.
// The song's sections (MD&TRACK Song Map, seconds) go up too, for the phone to follow the song and jump.
// Sunday safety: nothing here runs unless someone presses ☁ or the night sending is on; without internet it just says so.
import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import path from 'node:path';
import { mixWavs } from './wavmix.js';

export const GROUPS = ['click', 'guide', 'band', 'track', 'full'];
export const GROUP_LABEL = { click: 'Click', guide: 'Guide', band: 'Trupa', track: 'Fader separat', full: 'Mix întreg', '': '— nu se trimite —' };
const BITRATE = { click: 64000, guide: 96000, band: 128000, track: 96000, full: 128000 };
export const QUOTA = 850 * 1024 * 1024;          // our limit, under the 1 GB of the free Supabase plan

/** The group of a track, from its name. '' = not for rehearsal (a pad, an empty name). */
export function groupOf(name) {
  const n = String(name || '').toLowerCase().replace(/\.[a-z0-9]+$/, '').replace(/_+/g, ' ');
  if (!n.trim()) return '';
  // a bounce of several ("Instrumental + Guide", "Instrumental + Guide + Click"): one file with all of it = the whole mix
  if (/\+/.test(n) && /instrument|guide|vocal|vox|mix|playback|click/.test(n)) return 'full';
  if (/click|metronom|\bclk\b/.test(n)) return 'click';
  if (/guide|ghid|\bcues?\b|count ?in|numărătoare|numaratoare/.test(n)) return 'guide';
  if (/full ?mix|\bfull\b|master|original|referin/.test(n)) return 'full';
  if (/^\s*pads?\b|\bpads?\s*$/.test(n)) return '';
  if (/(^|\s)(lead\s*)?(vocals?|vox|voce|voci|bv|bgv|back(ing)?\s*vocals?)(\s|$)/.test(n)) return 'track';
  return 'band';                                       // instrumental, playback, minus, "In", bass, drums, keys, guitars…
}

const run = (cmd, args) => new Promise((ok, bad) => execFile(cmd, args, { timeout: 300000, maxBuffer: 1 << 20 },
  (e, out) => (e ? bad(e) : ok(String(out)))));
const clean = s => String(s || '').replace(/\.[a-z0-9]+$/i, '').slice(0, 120);
const groupIn = (song, st) => (Object.hasOwn(song.repGroups || {}, st.file) ? song.repGroups[st.file] : groupOf(st.name || st.file));

/**
 * What a song becomes online: [{ kind, name, files: [{ file, vol, pan }] }] (in the order of the phone's faders).
 * groups: song.repGroups ({ file: group }) over the guess from the name.
 */
export function plan(song) {
  const by = { click: [], guide: [], band: [], track: [], full: [] };
  for (const st of song?.stems || []) {
    const g = groupIn(song, st);
    if (by[g]) by[g].push({ file: st.file, name: clean(st.name || st.file), vol: st.vol ?? 1, pan: st.pan ?? 0 });
  }
  const strip = list => list.map(({ file, vol, pan }) => ({ file, vol, pan }));
  const out = [];
  if (by.click.length) out.push({ kind: 'click', name: 'Click', files: strip(by.click) });
  if (by.guide.length) out.push({ kind: 'guide', name: 'Guide', files: strip(by.guide) });
  if (by.band.length) out.push({ kind: 'band', name: 'Trupa', files: strip(by.band) });
  const seen = new Set();
  for (const t of by.track) { let n = t.name, k = 2; while (seen.has(n)) n = `${t.name} ${k++}`; seen.add(n); out.push({ kind: 'track', name: n, files: strip([t]) }); }
  if (by.full.length) out.push({ kind: 'full', name: 'Mix', files: [{ file: by.full[0].file, vol: 1, pan: 0 }] });
  else if (out.filter(o => o.kind !== 'click').length > 1)   // the whole song for the locked screen: everything but the click
    out.push({ kind: 'full', name: 'Mix', files: strip([...by.guide, ...by.band, ...by.track]) });
  return out;
}

/**
 * 🗺 The song's sections for the phone: from the MD&TRACK Song Map (song.cues: the moment each slide starts; `mark` on
 * the first slide of a section) to seconds per section of the arranged song: { v, dur, order: [label], sec: [{ i, n, t, e, c?, l? }] }.
 * i = which section of `order` (the order the cues were made with, as written-section numbers "#k"; n = its name). The slides depend on the lines per slide, so the
 * number that puts the most marks on the first slide of a section is used; every cue then counts (the section its slide
 * falls in), so a section whose start was not marked is still found (c 0.4: "guessed").
 * When the lyrics or the order changed after the map was made (a section of the order is gone, or the cues point past
 * the last slide), the map no longer fits: { v, stale: why, sec: [] } (nothing is highlighted on the phone). null: no map.
 * core: { arrange, parseSong } from core/song.js · lines: this computer's lines per slide · dur: the tracks' length.
 */
export function sectionMap(song, { arrange, parseSong, lines = 4, dur = 0 }) {
  const cues = (song?.cues || []).filter(c => !c.song).sort((a, b) => a.t - b.t);
  if (!cues.length || !song.body) return null;
  const written = parseSong(song.body), order = song.cueOrder || song.arrangement || null;
  const stale = why => ({ v: 1, dur: dur || null, order: [], sec: [], stale: why });
  const known = l => /^#\d+$/.test(l) ? +l.slice(1) < written.length : written.some(x => x.label && x.label.toLowerCase() === String(l).toLowerCase());
  const lost = (order || []).filter(l => !known(l));
  if (lost.length) return stale(`secțiunile ${lost.slice(0, 3).join(', ')} nu mai sunt în versuri`);
  const sections = arrange(written, order);
  if (!sections.length) return null;
  const startsFor = max => { const st = []; let n = 0; for (const sec of sections) { st.push(n); const len = sec.lines.length;
    n += len ? Math.ceil(len / Math.ceil(len / Math.max(1, Math.ceil(len / max)))) : 0; } return { st, n }; };
  const marks = cues.filter(c => c.mark);
  let best = null;
  for (const max of [lines, 4, 2, 3, 1, 5, 6, 7, 8]) {
    const f = startsFor(max), hit = marks.filter(c => f.st.includes(c.slide)).length, fits = cues.every(c => c.slide < f.n);
    if (!best || (fits && !best.fits) || (fits === best.fits && hit > best.hit)) best = { ...f, hit, fits };
  }
  if (!best.fits) return stale('cue-urile arată spre mai multe slide-uri decât au versurile acum');
  const { st } = best, inSec = slide => { let k = -1; st.forEach((v, j) => { if (v <= slide && sections[j].lines.length) k = j; }); return k; };
  const sec = [];
  for (const c of cues) {
    const i = inSec(c.slide); if (i < 0) continue;
    const startHere = st[i] === c.slide && c.mark, last = sec[sec.length - 1];
    if (last && last.i === i) {                                               // still in the same section…
      if (!(startHere && last.from === 'guess')) continue;
      sec.pop();                                                                // …unless this is its real start, marked
    }
    sec.push({ i, t: c.t, from: startHere ? 'mark' : 'guess', ...(startHere && c.conf != null ? { c: c.conf } : !startHere ? { c: 0.4 } : {}), ...(startHere && c.lock ? { l: true } : {}) });
  }
  if (!sec.length) return null;
  sec.forEach((x, k) => { x.e = sec[k + 1]?.t ?? (dur > x.t ? dur : x.t + 30); x.n = sections[x.i].label || ''; delete x.from; });
  // order: the sections as written (#k), so the phone shows exactly these, even when two have the same name
  return { v: 1, dur: dur || null, order: sections.map(x => '#' + written.indexOf(x)), sec: sec.filter(x => x.e > x.t) };
}

export function createRehearsal({ mediaDir, tmpDir, fs, call, songOf, mapOf = () => null, sentFile = null, save = () => {},
  exec = run, fetchImpl = fetch, platform = process.platform, mix = mixWavs }) {
  const busy = new Set();
  let sent = {}; try { if (sentFile) sent = JSON.parse(fs.readFileSync(sentFile, 'utf8')) || {}; } catch {}
  const keep = () => { if (sentFile) try { fs.writeFileSync(sentFile, JSON.stringify(sent)); } catch {} };

  /** a fingerprint of what goes into one file: same tracks, same size and date, same levels = the same file */
  function sig(o) {
    const parts = o.files.map(f => { let st = null; try { st = fs.statSync(path.join(mediaDir, f.file)); } catch {}
      return [f.file, st?.size ?? 0, Math.round(st?.mtimeMs ?? 0), Math.round((f.vol ?? 1) * 100), Math.round((f.pan ?? 0) * 100)]; });
    return crypto.createHash('sha1').update(JSON.stringify([o.kind, o.name, parts])).digest('hex').slice(0, 16);
  }

  /** the AAC copy of one output: one WAV → afconvert; several (or levels changed) → summed first */
  async function encode(o) {
    if (platform !== 'darwin') throw new Error('Comprimarea pentru repetiții merge deocamdată doar pe Mac (afconvert).');
    for (const f of o.files) if (!fs.existsSync(path.join(mediaDir, f.file))) throw new Error(`Fișierul track-ului lipsește din media (${f.file}).`);
    fs.mkdirSync(tmpDir, { recursive: true });
    const id = crypto.randomBytes(6).toString('hex'), dst = path.join(tmpDir, `rep-${id}.m4a`);
    let src = path.join(mediaDir, o.files[0].file), wav = null;
    const plain = o.files.length === 1 && Math.abs((o.files[0].vol ?? 1) - 1) < 0.01 && Math.abs(o.files[0].pan ?? 0) < 0.01;
    try {
      if (!plain) { wav = path.join(tmpDir, `rep-${id}.wav`); await mix(fs, o.files.map(f => ({ ...f, file: path.join(mediaDir, f.file) })), wav); src = wav; }
      await exec('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', String(BITRATE[o.kind] || 128000), src, dst]);
    } finally { if (wav) try { fs.unlinkSync(wav); } catch {} }
    let seconds = null;
    try { const m = (await exec('afinfo', [dst])).match(/estimated duration:\s*([0-9.]+)/); if (m) seconds = Math.round(Number(m[1]) * 10) / 10; } catch {}
    return { dst, seconds };
  }

  /** compress one output and put it online (it replaces the copy with the same kind + name) */
  async function upload(song, o) {
    let tmp = null;
    try {
      const { dst, seconds } = await encode(o); tmp = dst;
      const buf = fs.readFileSync(dst);
      if (buf.length > 50 * 1024 * 1024) throw new Error(`${o.name}: copia comprimată trece de 50 MB (limita Supabase).`);
      const meta = { song: song.id, kind: o.kind, name: o.name, sha256: crypto.createHash('sha256').update(buf).digest('hex'), bytes: buf.length, seconds };
      const put = await call('audioPut', meta);
      if (!put.exists) {
        if (!put.url) throw new Error(put.error || 'Reverb online n-a dat locul pentru fișier.');
        const r = await fetchImpl(put.url, { method: 'PUT', body: buf, headers: { 'content-type': 'audio/mp4', 'x-upsert': 'true' }, signal: AbortSignal.timeout(300000) });
        if (!r.ok) throw new Error(`Încărcarea n-a mers (${r.status}).`);
      }
      return await call('audioDone', meta);
    } finally { if (tmp) try { fs.unlinkSync(tmp); } catch {} }
  }

  /** the song's sections (seconds) for the phone; null clears an old map */
  async function sendMap(song) {
    const map = mapOf(song) || null, key = `map|${song.id}`, s = crypto.createHash('sha1').update(JSON.stringify(map)).digest('hex').slice(0, 16);
    if (sent[key] === s) return false;
    await call('songMaps', { maps: [{ local_id: song.id, map }] });
    sent[key] = s; keep(); return true;
  }

  /**
   * One song, all of it: each planned file made and sent when it changed, the copies no longer wanted removed, the map.
   * Returns { sent: [names], skipped, removed, errors: [text] }. Offline or not linked: thrown.
   */
  async function sendSong(songId, { stop = () => false } = {}) {
    const song = songOf(songId);
    if (!song) throw new Error('Cântarea nu mai e în bibliotecă.');
    if (busy.has(song.id)) throw new Error('Se trimite deja.');
    busy.add(song.id);
    const res = { sent: [], skipped: 0, removed: 0, errors: [] };
    try {
      const want = plan(song), online = (await call('audioList', { song: song.id })).audio || [];
      for (const o of want) {
        if (stop()) return res;
        const key = `${song.id}|${o.kind}|${o.name}`, s = sig(o);
        if (sent[key] === s && online.some(a => a.kind === o.kind && a.name === o.name)) { res.skipped++; continue; }
        try { await upload(song, o); sent[key] = s; keep(); res.sent.push(`${song.title} · ${o.name}`); }
        catch (e) { if (e.offline || e.status === 403) throw e; res.errors.push(`${song.title} · ${o.name}: ${e.message}`); }
      }
      // online but no longer planned (renamed, regrouped, the old one-file-per-track copies): removed
      for (const a of online) if (!want.some(o => o.kind === a.kind && o.name === a.name)) {
        try { await call('audioDel', { id: a.id }); res.removed++; } catch (e) { res.errors.push(`${song.title} · ${a.name}: ${e.message}`); }
      }
      try { await sendMap(song); } catch (e) { res.errors.push(`${song.title} · harta secțiunilor: ${e.message}`); }
      return res;
    } finally { busy.delete(song.id); }
  }

  /** 🎧 automatically: the songs of the next services. Returns { sent: [...], skipped, removed, errors: [...] }. */
  async function sync(songIds, { stop = () => false } = {}) {
    const out = { sent: [], skipped: 0, removed: 0, errors: [] };
    for (const id of songIds) {
      if (stop()) break;
      const song = songOf(id); if (!song?.stems?.length) continue;
      try { const r = await sendSong(id, { stop }); out.sent.push(...r.sent); out.skipped += r.skipped; out.removed += r.removed; out.errors.push(...r.errors); }
      catch (e) { out.errors.push(`${song.title}: ${e.message}`); if (e.offline || e.status === 403 || /internet|offline|ENOTFOUND|fetch failed/i.test(e.message)) return out; }
    }
    try { await call('audioGc', {}); } catch {}
    return out;
  }

  async function remove(id) { return call('audioDel', { id: String(id) }); }
  const planOut = s => plan(s).map(o => ({ kind: o.kind, name: o.name, tracks: o.files.length }));

  /** HTTP: GET /api/rehearsal?song=  ·  POST /api/rehearsal/groups {song, groups}  ·  POST /api/rehearsal/send {song}  ·  POST /api/rehearsal/delete {id} */
  async function handle(req, res, p, { json, readJson }) {
    try {
      if (p === '/api/rehearsal' && req.method === 'GET') {
        const id = new URL(req.url, 'http://x').searchParams.get('song') || '';
        const s = songOf(id);
        let online;
        try { online = await call('audioList', { song: String(id) }); } catch (e) { online = { audio: [], error: e.message }; }
        let map = null; try { map = s ? mapOf(s) : null; } catch {}
        return json(res, 200, { ...online,
          stems: (s?.stems || []).map(x => ({ file: x.file, name: x.name, guess: groupOf(x.name || x.file), group: groupIn(s, x) })),
          plan: s ? planOut(s) : [],
          map: map ? { sections: map.sec.length, sure: map.sec.filter(x => x.l || x.c == null || x.c >= 0.5).length, ...(map.stale ? { stale: map.stale } : {}) } : null });
      }
      if (p === '/api/rehearsal/groups' && req.method === 'POST') {
        const m = await readJson(req), s = songOf(m.song);
        if (!s) return json(res, 404, { error: 'Cântarea nu mai e în bibliotecă.' });
        const files = new Set((s.stems || []).map(x => x.file)), g = { ...(s.repGroups || {}) };
        for (const [f, v] of Object.entries(m.groups || {})) if (files.has(f) && (v === '' || GROUPS.includes(v))) g[f] = v;
        // only what differs from the guess is kept (and only for tracks the song still has)
        for (const f of Object.keys(g)) { const st = (s.stems || []).find(x => x.file === f); if (!st || g[f] === groupOf(st.name || st.file)) delete g[f]; }
        if (Object.keys(g).length) s.repGroups = g; else delete s.repGroups;
        save();
        return json(res, 200, { ok: true, plan: planOut(s) });
      }
      if (p === '/api/rehearsal/send' && req.method === 'POST') {
        const m = await readJson(req);
        return json(res, 200, await sendSong(m.song));
      }
      if (p === '/api/rehearsal/delete' && req.method === 'POST') {
        const m = await readJson(req);
        return json(res, 200, await remove(m.id));
      }
    } catch (e) {
      return json(res, e.offline ? 503 : e.status === 403 ? 403 : 400, { error: e.message });
    }
    return false;
  }

  return { groupOf, plan, encode, upload, sendSong, sendMap, sync, remove, handle };
}
