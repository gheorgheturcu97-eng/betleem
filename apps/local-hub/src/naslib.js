// 📚 The library on the NAS: one folder of the church (its own storage, in its own network) that every Reverb computer
// brings its songs and backgrounds / motions to and takes them from. Nothing here goes on the internet.
//
//   <folder>/biblioteca-reverb.json   { v, savedAt, songs, gone, mediaFolders }
//   <folder>/media/…                  the backgrounds and motions, by file name
//
// One song = one id. The newer one (updatedAt) wins. A song deleted or merged somewhere is remembered in `gone`
// (id → when), so it does not come back from another computer; a song edited AFTER it was deleted elsewhere stays.
import fs from 'node:fs';
import path from 'node:path';

export const NAS_FILE = 'biblioteca-reverb.json';
const when = s => Date.parse(s?.updatedAt || s?.createdAt || 0) || 0;

const goneAt = g => Date.parse(typeof g === 'string' ? g : g?.at) || 0;
/**
 * Both sides → what this computer should hold and what goes back on the NAS.
 *   local / remote: { songs, gone }   gone: id → { at, into? } (`into` = the song it was merged into)
 *   used: ids of songs in the programs of this computer; hold: ids not to touch right now (the open program)
 * Returns { songs, gone, added, updated, sent, removed: [{ song, into }] } (`into` = where its programs must point now).
 */
export function mergeLibrary(local, remote, { used = new Set(), hold = new Set() } = {}) {
  if (arguments[2]?.receiveOnly) return receiveLibrary(local, remote, hold);
  const gone = {}; for (const [id, g] of Object.entries(remote.gone || {})) gone[id] = typeof g === 'string' ? { at: g } : g;
  const mine = new Map((local.songs || []).map(s => [s.id, s]));
  const theirs = new Map((remote.songs || []).filter(s => s && s.id && s.body).map(s => [s.id, s]));
  for (const [id, g0] of Object.entries(local.gone || {})) { const g = typeof g0 === 'string' ? { at: g0 } : g0;
    if (!mine.has(id) && goneAt(g) >= goneAt(gone[id])) gone[id] = g; }                 // a song that is here again is not "gone"
  const dead = (id, s) => goneAt(gone[id]) && goneAt(gone[id]) >= when(s);
  const alive = id => (mine.has(id) && !dead(id, mine.get(id))) || (theirs.has(id) && !dead(id, theirs.get(id)));
  const target = id => { let t = gone[id]?.into, n = 0; while (t && !alive(t) && gone[t]?.into && n++ < 6) t = gone[t].into; return t && alive(t) ? t : null; };
  const out = new Map(), removed = []; let added = 0, updated = 0, sent = 0;
  for (const [id, s] of mine) {
    if (dead(id, s) && !hold.has(id)) {
      const into = target(id);
      if (into || !used.has(id)) { removed.push({ song: s, into }); continue; }        // deleted / merged on another computer
    }
    if (goneAt(gone[id])) delete gone[id];                                             // edited after that, or still needed here: it lives
    const t = theirs.get(id);
    if (t && when(t) > when(s) && !hold.has(id)) { out.set(id, { ...s, ...t }); updated++; }
    else { out.set(id, s); if (!t || when(s) > when(t)) sent++; }
  }
  for (const [id, t] of theirs) {
    if (mine.has(id) || dead(id, t)) continue;
    delete gone[id]; out.set(id, t); added++;
  }
  return { songs: [...out.values()], gone, added, updated, removed, sent };
}

/**
 * Another church, from a stick: it only RECEIVES. New songs come, a song changed at the source comes too unless it was
 * changed here after that; nothing is ever deleted here and nothing is written back. `song.fromSrc` remembers the
 * version received, so an edit made here is told apart from an old copy.
 */
export function receiveLibrary(local, remote, hold = new Set()) {
  const out = (local.songs || []).map(s => ({ ...s })), mine = new Map(out.map(s => [s.id, s])), dead = remote.gone || {};
  let added = 0, updated = 0;
  for (const t of (remote.songs || []).filter(s => s && s.id && s.body)) {
    const s = mine.get(t.id);
    if (!s) { if (dead[t.id] || (local.gone || {})[t.id]) continue; out.push({ ...t, fromSrc: t.updatedAt || '' }); added++; continue; }   // deleted here on purpose: it does not come back
    const touched = s.fromSrc ? s.updatedAt !== s.fromSrc : when(s) > when(t);
    if (!touched && when(t) > when(s) && !hold.has(t.id)) { Object.assign(s, t, { fromSrc: t.updatedAt || '' }); updated++; }
  }
  return { songs: out, gone: local.gone || {}, added, updated, removed: [], sent: 0 };
}

/** The folder is there (the NAS is mounted)? Never creates the root of a share that is not connected. */
export function nasReady(dir) {
  if (!dir) return 'Nu e ales folderul de pe NAS.';
  try { if (fs.statSync(dir).isDirectory()) return ''; } catch {}
  try { if (fs.statSync(path.dirname(dir)).isDirectory()) { fs.mkdirSync(dir); return ''; } } catch {}
  return 'Nu găsesc folderul de pe NAS. E NAS-ul conectat pe acest calculator?';
}

export function readNas(dir) {
  try { const j = JSON.parse(fs.readFileSync(path.join(dir, NAS_FILE), 'utf8')); return { songs: Array.isArray(j.songs) ? j.songs : [], gone: j.gone || {}, mediaFolders: j.mediaFolders || {} }; }
  catch (e) { if (e.code === 'ENOENT') return { songs: [], gone: {}, mediaFolders: {} }; throw new Error('Fișierul bibliotecii de pe NAS nu se poate citi: ' + e.message); }
}

/** Written next to the old one first, then renamed: a computer that reads at the same moment never sees half a file. */
export function writeNas(dir, data) {
  const f = path.join(dir, NAS_FILE), tmp = f + '.' + process.pid + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify({ v: 1, savedAt: new Date().toISOString(), ...data }));
  try { if (fs.existsSync(f)) fs.copyFileSync(f, path.join(dir, 'biblioteca-reverb.inainte.json')); } catch {}
  fs.renameSync(tmp, f);
}

/** Which files to copy each way: missing on the other side, or with another size (the bigger, newer one wins). */
export function mediaPlan(localDir, nasMedia, names) {
  const stat = f => { try { const s = fs.statSync(f); return s.isFile() ? s : null; } catch { return null; } };
  let there = []; try { there = fs.readdirSync(nasMedia).filter(f => !f.startsWith('.')); } catch {}
  const up = [], down = [];
  for (const n of names) { const a = stat(path.join(localDir, n)), b = stat(path.join(nasMedia, n)); if (a && (!b || (b.size !== a.size && a.mtimeMs > b.mtimeMs))) up.push({ name: n, size: a.size }); }
  for (const n of there) { const a = stat(path.join(localDir, n)), b = stat(path.join(nasMedia, n)); if (b && (!a || (a.size !== b.size && b.mtimeMs > a.mtimeMs))) down.push({ name: n, size: b.size }); }
  return { up, down };
}
