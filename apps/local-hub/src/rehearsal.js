// 🎧 Repetițiile mele (etapa 2): the song's tracks go to Reverb online so the team can rehearse at home, on the phone.
// The WAV in Documents/Betleem/media stays here; a small AAC copy (.m4a) is made with afconvert (part of macOS) and put
// in the PRIVATE bucket "repetitii" through the reverb-hub function (this computer's own key, no person signs in).
// Same file twice = one copy (sha256). Click and Cue tracks are not sent: nobody rehearses with them.
// Sunday safety: nothing here runs unless someone presses "☁ Pentru repetiții"; without internet it just says so.
import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import path from 'node:path';

export const KINDS = ['guide', 'instrumental', 'full', 'track'];
export const KIND_LABEL = { guide: 'GUIDE', instrumental: 'INSTRUMENTAL', full: 'FULL MIX', track: 'TRACK' };
const BITRATE = { guide: 128000, instrumental: 128000, full: 128000, track: 96000 };
export const QUOTA = 850 * 1024 * 1024;          // our limit, under the 1 GB of the free Supabase plan

/** What a track is, from its name. null = not for rehearsal (click, cue, count-in). */
export function kindOf(name) {
  const n = String(name || '').toLowerCase();
  // a mix of several ("Instrumental + Guide + Click"): one stereo file with everything in it, sent as the full mix
  if (/\+/.test(n) && /instrumental|guide|vocal|vox|mix|playback/.test(n)) return 'full';
  if (/click|metronom|\bcues?\b|count|numărătoare|numaratoare/.test(n)) return null;
  if (/instrumental|playback|karaoke|minus|\bnovox\b|no vox/.test(n)) return 'instrumental';
  if (/full ?mix|\bfull\b|\bmix\b|master|original|referin/.test(n)) return 'full';
  if (/guide|ghid|vocal|\bvox\b|voce|lead/.test(n)) return 'guide';
  return 'track';
}

const run = (cmd, args) => new Promise((ok, bad) => execFile(cmd, args, { timeout: 180000, maxBuffer: 1 << 20 },
  (e, out) => (e ? bad(e) : ok(String(out)))));

export function createRehearsal({ mediaDir, tmpDir, fs, call, songOf, exec = run, fetchImpl = fetch, platform = process.platform }) {
  const busy = new Set();

  async function encode(src, kind) {
    if (platform !== 'darwin') throw new Error('Comprimarea pentru repetiții merge deocamdată doar pe Mac (afconvert).');
    fs.mkdirSync(tmpDir, { recursive: true });
    const dst = path.join(tmpDir, `rep-${crypto.randomBytes(6).toString('hex')}.m4a`);
    await exec('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', String(BITRATE[kind] || 128000), src, dst]);
    let seconds = null;
    try { const m = (await exec('afinfo', [dst])).match(/estimated duration:\s*([0-9.]+)/); if (m) seconds = Math.round(Number(m[1]) * 10) / 10; } catch {}
    return { dst, seconds };
  }

  /** The rehearsal copies of a song that are online, plus how much of the space is used. */
  async function list(songId) {
    return call('audioList', { song: String(songId) });
  }

  /** Compress one track of the song and put it online (replaces the copy with the same kind + name). */
  async function upload({ songId, file, kind, name }) {
    const song = songOf(songId);
    if (!song) throw new Error('Cântarea nu mai e în bibliotecă.');
    const stem = (song.stems || []).find(s => s.file === path.basename(String(file || '')));
    if (!stem) throw new Error('Track-ul nu e al acestei cântări.');
    if (!KINDS.includes(kind)) throw new Error('Alege ce fel de track e (Guide, Instrumental, Full mix sau Track).');
    const src = path.join(mediaDir, stem.file);
    if (!fs.existsSync(src)) throw new Error('Fișierul track-ului lipsește din media.');
    const label = String(name || stem.name || stem.file).replace(/\.[a-z0-9]+$/i, '').slice(0, 120) || 'Track';
    const id = `${song.id}|${kind}|${label}`;
    if (busy.has(id)) throw new Error('Se trimite deja.');
    busy.add(id);
    let tmp = null;
    try {
      const { dst, seconds } = await encode(src, kind); tmp = dst;
      const buf = fs.readFileSync(dst);
      if (buf.length > 50 * 1024 * 1024) throw new Error('Copia comprimată trece de 50 MB (limita Supabase). Taie piesa sau alege Track.');
      const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
      const meta = { song: song.id, kind, name: label, sha256, bytes: buf.length, seconds };
      const put = await call('audioPut', meta);
      if (!put.exists) {
        if (!put.url) throw new Error(put.error || 'Reverb online n-a dat locul pentru fișier.');
        const r = await fetchImpl(put.url, { method: 'PUT', body: buf, headers: { 'content-type': 'audio/mp4', 'x-upsert': 'true' }, signal: AbortSignal.timeout(300000) });
        if (!r.ok) throw new Error(`Încărcarea n-a mers (${r.status}).`);
      }
      return await call('audioDone', meta);
    } finally {
      busy.delete(id);
      if (tmp) try { fs.unlinkSync(tmp); } catch {}
    }
  }

  async function remove(id) { return call('audioDel', { id: String(id) }); }

  /**
   * 🎧 Automatically: the songs of the next services (ids from the hub), each of their tracks that is for rehearsal
   * (not Click / Cue), sent once. `sent` = { "<song>|<file>|<bytes>|<mtime>": true }: a track already sent is not
   * compressed again (afconvert takes a while); a changed WAV (other size or date) is sent again and replaces the old copy.
   * Returns { sent: [...], skipped, errors: [...] }. Stops at the first offline error.
   */
  async function sync(songIds, sent = {}, { stop = () => false } = {}) {
    const out = { sent: [], skipped: 0, errors: [] };
    for (const id of songIds) {
      const song = songOf(id); if (!song?.stems?.length) continue;
      for (const st of song.stems) {
        if (stop()) return out;
        const kind = kindOf(st.name || st.file); if (!kind) continue;
        let stat; try { stat = fs.statSync(path.join(mediaDir, st.file)); } catch { continue; }
        const key = `${song.id}|${st.file}|${stat.size}|${Math.round(stat.mtimeMs)}`;
        if (sent[key]) { out.skipped++; continue; }
        try { await upload({ songId: song.id, file: st.file, kind, name: st.name || st.file }); sent[key] = true; out.sent.push(`${song.title} · ${st.name || st.file}`); }
        catch (e) { out.errors.push(`${song.title} · ${st.name || st.file}: ${e.message}`); if (e.offline || /internet|offline|ENOTFOUND|fetch failed/i.test(e.message)) return out; }
      }
    }
    return out;
  }

  /** HTTP: GET /api/rehearsal?song=  ·  POST /api/rehearsal/upload {song,file,kind,name}  ·  POST /api/rehearsal/delete {id} */
  async function handle(req, res, p, { json, readJson }) {
    try {
      if (p === '/api/rehearsal' && req.method === 'GET') {
        const song = new URL(req.url, 'http://x').searchParams.get('song') || '';
        const s = songOf(song);
        let online;
        try { online = await list(song); } catch (e) { online = { audio: [], error: e.message }; }
        return json(res, 200, { ...online, stems: (s?.stems || []).map(x => ({ file: x.file, name: x.name, kind: kindOf(x.name || x.file) })) });
      }
      if (p === '/api/rehearsal/upload' && req.method === 'POST') {
        const m = await readJson(req);
        return json(res, 200, await upload({ songId: m.song, file: m.file, kind: m.kind, name: m.name }));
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

  return { kindOf, encode, list, upload, remove, sync, handle };
}
