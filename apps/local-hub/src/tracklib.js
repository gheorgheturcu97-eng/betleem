// 📚 MD&TRACK etapa 9 (2026-12-02): the tracks library: the local folder Documents/Betleem/trackuri and, if set, a folder
// on the NAS, indexed in Documents/Betleem/trackuri.json.
//   • incremental scan: a file whose size and date did not change is not opened again (on a NAS with hundreds of packs
//     the scan is then only a directory listing);
//   • one song = one folder with audio files in it (also one level deeper: "Song/Stems/*.wav"); title, BPM and key are
//     read from the folder and file names ("Domnul Miracolelor - 72 BPM - G", "(Bb)", "120bpm"); the length from the
//     WAV header (other formats: unknown, never decoded here);
//   • matching to the library's songs: title first, then BPM and key when both sides know them, with a score and reasons;
//   • the copy to this computer is done separately (async, in the hub), so Sunday never waits for the NAS.
import fs from 'node:fs';
import path from 'node:path';

export const AUDIO = /\.(wav|mp3|m4a|aif|aiff|ogg|flac)$/i;
export const fold = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9#]+/g, ' ').trim();

/** length of a WAV in seconds from its header only (null when it is not a plain WAV) */
export function wavSeconds(file) {
  let fd; try {
    fd = fs.openSync(file, 'r'); const h = Buffer.alloc(4096); const n = fs.readSync(fd, h, 0, 4096, 0);
    if (n < 44 || h.toString('ascii', 0, 4) !== 'RIFF' || h.toString('ascii', 8, 12) !== 'WAVE') return null;
    let o = 12, rate = 0;
    while (o + 8 <= n) {
      const id = h.toString('ascii', o, o + 4), size = h.readUInt32LE(o + 4);
      if (id === 'fmt ') rate = h.readUInt32LE(o + 16);                       // byte rate
      if (id === 'data') { const total = fs.fstatSync(fd).size - (o + 8); return rate ? Math.round(Math.min(size || total, total) / rate * 100) / 100 : null; }
      o += 8 + size + (size & 1);
    }
    return null;
  } catch { return null; } finally { if (fd !== undefined) try { fs.closeSync(fd); } catch {} }
}

const KEY = /(?:^|[\s(\[_-])(?:[Kk]ey(?: [Oo]f)?\s*|in\s+|[Tt]on(?:ul)?\s*)?([A-G](?:#|b)?m?)(?=$|[\s)\]_-])/;
/** title, BPM and key from a folder name like "Domnul Miracolelor - 72 BPM - G" or "Way Maker (Bb) 68bpm" */
export function parseName(name) {
  let s = String(name || '').replace(/\.[a-z0-9]+$/i, '').replace(/_/g, ' ')                 // "Mii de laude_130 BPM_C maj"
    .replace(/\b([A-G][#b]?)\s*(maj(or)?|dur)\b/i, '$1').replace(/\b([A-G][#b]?)\s*(min(or)?|moll)\b/i, '$1m');
  const bpmM = s.match(/(\d{2,3}(?:[.,]\d+)?)\s*bpm\b/i); const bpm = bpmM ? Math.round(parseFloat(bpmM[1].replace(',', '.')) * 100) / 100 : null;
  if (bpmM) s = s.replace(bpmM[0], ' ');
  const keyM = s.match(KEY); const key = keyM ? keyM[1] : null;
  if (keyM) s = s.slice(0, keyM.index) + ' ' + s.slice(keyM.index + keyM[0].length);
  const title = s.replace(/[\[\](){}]/g, ' ').replace(/\s*[-–_]\s*(?=[-–_\s]*$)/g, ' ').replace(/\s+[-–]\s*$/, '').replace(/\s{2,}/g, ' ').replace(/^[\s\-–_]+|[\s\-–_]+$/g, '').trim();
  return { title, bpm, key };
}

/**
 * Scan the roots ([{ id: 'local' | 'nas', dir }]) against the previous index. Returns { folders, files, stats }.
 * files: { 'root:rel/path': { size, mtime, dur } } (the part kept between scans).
 */
export function scanLibrary(roots, prev = {}) {
  const old = prev.files || {}, files = {}, folders = [], stats = { folders: 0, files: 0, reused: 0, read: 0, missing: [] };
  const audioIn = dir => { try { return fs.readdirSync(dir, { withFileTypes: true }).filter(e => e.isFile() && AUDIO.test(e.name) && !e.name.startsWith('.')).map(e => e.name).sort(); } catch { return []; } };
  const dirsIn = dir => { try { return fs.readdirSync(dir, { withFileTypes: true }).filter(e => e.isDirectory() && !e.name.startsWith('.')).map(e => e.name).sort(); } catch { return []; } };
  for (const r of roots) {
    if (!r.dir || !fs.existsSync(r.dir)) { if (r.dir) stats.missing.push(r.id); continue; }
    // a song folder, or "Song/Stems/", or a folder that only groups songs ("Piese/Song A/", "Piese/Song B/")
    const songs = [];
    for (const name of dirsIn(r.dir)) {
      const list = audioIn(path.join(r.dir, name));
      if (list.length) { songs.push({ rel: name, name, list }); continue; }
      const subs = dirsIn(path.join(r.dir, name)).map(sub => ({ sub, l: audioIn(path.join(r.dir, name, sub)) })).filter(x => x.l.length);
      if (subs.length === 1) songs.push({ rel: name + '/' + subs[0].sub, name, list: subs[0].l });
      else for (const x of subs) songs.push({ rel: name + '/' + x.sub, name: x.sub, list: x.l });
    }
    for (const { rel, name, list } of songs) {
      const meta = parseName(name), entry = { root: r.id, rel, name, ...meta, files: [], dur: null };
      for (const f of list.slice(0, 40)) {
        const full = path.join(r.dir, rel, f), key = r.id + ':' + rel + '/' + f; let st;
        try { st = fs.statSync(full); } catch { continue; }
        const was = old[key], same = was && was.size === st.size && was.mtime === Math.round(st.mtimeMs);
        const rec = same ? was : { size: st.size, mtime: Math.round(st.mtimeMs), dur: /\.wav$/i.test(f) ? wavSeconds(full) : null };
        same ? stats.reused++ : stats.read++; stats.files++;
        files[key] = rec; entry.files.push({ name: f, ...rec });
        if (rec.dur && (!entry.dur || rec.dur > entry.dur)) entry.dur = rec.dur;
      }
      if (!entry.bpm || !entry.key) for (const f of list) { const m = parseName(f); entry.bpm ??= m.bpm; if (!entry.key && /bpm|key|\(/i.test(f)) entry.key = m.key; }
      folders.push(entry); stats.folders++;
    }
  }
  return { folders, files, stats, scannedAt: new Date().toISOString() };
}

const words = t => new Set(fold(t).split(' ').filter(w => w.length > 1));
const sameKey = (a, b) => { const n = k => String(k || '').replace(/m$/, '').replace('Db', 'C#').replace('Eb', 'D#').replace('Gb', 'F#').replace('Ab', 'G#').replace('Bb', 'A#'); return !!a && !!b && n(a) === n(b) && /m$/.test(a) === /m$/.test(b); };
/**
 * The best song of the library for a folder: { song, score (0–1), why: [...] } or null.
 * songs: [{ id, title, bpm?, key?, origKey? }]
 */
export function matchSong(folder, songs) {
  const ft = fold(folder.title), fw = words(folder.title); let best = null;
  for (const s of songs) {
    const st = fold(s.title); if (!st) continue;
    let score, why = [];
    if (st === ft) { score = 0.9; why.push('același titlu'); }
    else if (ft.startsWith(st + ' ') || st.startsWith(ft + ' ')) { score = Math.min(st.length, ft.length) > 5 ? 0.75 : 0.4; why.push('titlul începe la fel'); }
    else { const sw = words(s.title); let common = 0; for (const w of sw) if (fw.has(w)) common++; const j = common / Math.max(1, new Set([...sw, ...fw]).size); if (j < 0.5) continue; score = 0.5 * j + 0.2; why.push(Math.round(j * 100) + '% din cuvinte la fel'); }
    const sb = s.bpm || s.origBpm;
    if (folder.bpm && sb) { if (Math.abs(folder.bpm - sb) <= 1) { score += 0.08; why.push('același BPM'); } else if (Math.abs(folder.bpm - sb) > 6) { score -= 0.15; why.push(`alt BPM (${folder.bpm} față de ${sb})`); } }
    const sk = s.origKey || s.key;
    if (folder.key && sk) { if (sameKey(folder.key, sk)) { score += 0.05; why.push('același ton'); } else why.push(`alt ton (${folder.key}; track-urile se transpun)`); }
    score = Math.max(0, Math.min(1, Math.round(score * 100) / 100));
    if (!best || score > best.score) best = { song: s, score, why };
  }
  return best && best.score >= 0.5 ? best : null;
}
