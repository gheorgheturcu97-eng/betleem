// ⇪ ProPresenter 7 → Reverb, totul în afară de cântări (care au propriul import): comenzile (macro-uri), mesajele cu câmpuri,
// timerele și playlist-urile. Doar citește fișierele; nu schimbă nimic în ProPresenter. Câmpurile vin din definițiile
// deschise (MIT) de la github.com/greyshirtguy/ProPresenter7-Proto; codul e al nostru.
//   MessageDocument: messages 2 → Message: title 2, message_text 10, tokens 11 (Token: text 2 {name 1}, timer 3 {name 1}, clock 4)
//   TimersDocument: timers 3 → Timer: name 2, configuration 10 (countdown 1 {duration 1}, countdown_to_time 2 {time_of_day 1, period 2}, elapsed_time 3)
//   MacrosDocument: macros 2 → Macro: uuid 1, name 2, color 3 (r 1, g 2, b 3 floats), actions 4, trigger_on_startup 5
//     Action: type 9, timer 25 {action_type 2, timer_identification 4}, clear 26 {target_layer 2}, prop 28 {identification 3},
//             message 30 {message_identificaton 1}, audience_look 37 {identification 1}, macro 40 {identification 1}, delay_time 4
//     CollectionElementType: parameter_uuid 1 (UUID: string 1), parameter_name 2
//   PlaylistDocument: root_node 3 → Playlist: name 2, type 3, playlists 12 {playlists 1}, items 13 {items 1}
//     PlaylistItem: name 2, header 3, presentation 4 {document_path 1 (URL: absolute_string 1)}, cue 5
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fields } from './propresenter.js';

const all = (b, n, wt = 2) => { try { return fields(b).filter(f => f.n === n && f.wt === wt).map(f => f.v); } catch { return []; } };
const one = (b, n) => (b ? all(b, n)[0] : undefined);
const str = (b, n) => { const v = b && one(b, n); return v ? v.toString('utf8') : ''; };
const int = (b, n) => { try { const f = fields(b).find(x => x.n === n && x.wt === 0); return f ? f.v : 0; } catch { return 0; } };
const dbl = (b, n) => { try { const f = fields(b).find(x => x.n === n && x.wt === 1); return f ? f.v.readDoubleLE(0) : 0; } catch { return 0; } };
const flt = (b, n) => { try { const f = fields(b).find(x => x.n === n && x.wt === 5); return f ? f.v.readFloatLE(0) : 0; } catch { return 0; } };
const ident = b => ({ uuid: str(one(b, 1), 1), name: str(b, 2) });
const printable = s => s && !/[\u0000-\u0008\u000e-\u001f]/.test(s);

export function readMessages(buf) {
  return all(buf, 2).map(m => {
    const title = str(m, 2), text = str(m, 10);
    if (!printable(title + text) || !(title || text)) return null;
    const tokens = all(m, 11).map(t => { const tx = one(t, 2), tm = one(t, 3); return tx ? { kind: 'text', name: str(tx, 1) } : tm ? { kind: 'timer', name: str(tm, 1) } : one(t, 4) !== undefined ? { kind: 'clock', name: '' } : null; }).filter(Boolean);
    return { title: title || text.slice(0, 30), text, tokens };
  }).filter(Boolean);
}
/** ProPresenter writes the fields of a message as {Nume}; ours too. A timer becomes {timer:Nume}, the clock {ceas}. */
export function messageText(m) {
  let t = m.text;
  for (const k of m.tokens) {
    const re = new RegExp('\\{\\s*' + k.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\}', 'g');
    if (k.kind === 'timer') t = k.name ? t.replace(re, `{timer:${k.name}}`) : t;
    if (k.kind === 'clock') t = k.name ? t.replace(re, '{ceas}') : t;
  }
  return t;
}

export function readTimers(buf) {
  return all(buf, 3).map(t => {
    const name = str(t, 2), c = one(t, 10); if (!name || !printable(name)) return null;
    const cd = c && one(c, 1), tt = c && one(c, 2);
    if (cd !== undefined) return { name, kind: 'down', minutes: Math.round((dbl(cd, 1) || 300) / 6) / 10 };
    if (tt !== undefined) { let s = dbl(tt, 1), pm = int(tt, 2) === 1; let h = Math.floor(s / 3600) % 24, mm = Math.floor(s % 3600 / 60); if (pm && h < 12) h += 12;
      return { name, kind: 'until', at: String(h).padStart(2, '0') + ':' + String(mm).padStart(2, '0') }; }
    return { name, kind: 'up' };
  }).filter(Boolean);
}

const CLEAR = { 0: 'all', 2: 'background', 4: 'props', 5: 'text', 6: 'logo', 7: 'message' };
const TIMER_CMD = { 0: 'start', 1: 'stop', 2: 'reset', 3: 'start', 4: 'reset' };
export function readMacros(buf) {
  return all(buf, 2).map(m => {
    const name = str(m, 2); if (!name || !printable(name)) return null;
    const c = one(m, 3), hex = v => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0');
    const color = c ? '#' + hex(flt(c, 1)) + hex(flt(c, 2)) + hex(flt(c, 3)) : '#5e5ce6';
    const actions = [], skipped = [];
    for (const a of all(m, 4)) {
      const delay = dbl(a, 4); if (delay > 0) actions.push({ do: 'wait', sec: Math.min(120, delay) });
      let x;
      if ((x = one(a, 26)) !== undefined) actions.push({ do: 'clear', what: CLEAR[int(x, 2)] || 'all' });
      else if ((x = one(a, 25)) !== undefined) actions.push({ do: 'timer', ref: ident(one(x, 4) || Buffer.alloc(0)), cmd: TIMER_CMD[int(x, 2)] || 'start' });
      else if ((x = one(a, 30)) !== undefined) actions.push({ do: 'smsg', ref: ident(one(x, 1) || Buffer.alloc(0)) });
      else if ((x = one(a, 28)) !== undefined) actions.push({ do: 'prop', ref: ident(one(x, 3) || Buffer.alloc(0)), on: true });
      else if ((x = one(a, 37)) !== undefined) actions.push({ do: 'look', ref: ident(one(x, 1) || Buffer.alloc(0)) });
      else if ((x = one(a, 40)) !== undefined) actions.push({ do: 'macro', ref: ident(one(x, 1) || Buffer.alloc(0)) });
      else skipped.push(int(a, 9));
    }
    return { uuid: str(one(m, 1), 1), name, color, startup: int(m, 5) === 1, actions, skipped: skipped.length };
  }).filter(Boolean);
}

export function readPlaylists(buf) {
  const out = [];
  const walk = (p, depth) => {
    if (!p || depth > 8) return;
    const name = str(p, 2), items = one(p, 13), kids = one(p, 12);
    if (items !== undefined) {
      const list = all(items, 1).map(it => {
        const nm = str(it, 2), pr = one(it, 4);
        const file = pr ? decodeURIComponent(str(one(pr, 1) || Buffer.alloc(0), 1).split('/').pop() || '') : '';
        return { name: nm || file.replace(/\.pro$/i, ''), kind: one(it, 3) !== undefined ? 'header' : pr ? 'presentation' : 'other' };
      }).filter(x => x.name && printable(x.name));
      if (name && printable(name)) out.push({ name, items: list });
    }
    if (kids !== undefined) for (const k of all(kids, 1)) walk(k, depth + 1);
  };
  walk(one(buf, 3), 0);
  return out;
}

// 🖼 The media bins (Playlists/Media): each list (Motion, Anunțuri, Countdowns…) with the files it shows. A file is
// written several ways inside an item (an absolute path of the computer it was added on, even a Windows one, and
// "Media/Assets/x.mp4" relative to ProPresenter's folder): every one is kept, the importer tries them in turn.
const MEDIA_RE = /\.(png|jpe?g|webp|gif|mp4|webm|mov|m4v)$/i;
const pathsIn = (b, depth = 0, out = []) => {
  if (depth > 12) return out;
  let fs_; try { fs_ = fields(b); } catch { return out; }
  for (const f of fs_) {
    if (f.wt !== 2) continue;
    const s = f.v.toString('utf8');
    if (s.length < 700 && MEDIA_RE.test(s) && /^(file:\/\/|[A-Za-z]:\\|\/|Media\/)/.test(s) && printable(s)) out.push(s); else if (f.v.length > 4) pathsIn(f.v, depth + 1, out);
  }
  return out;
};
export function readMediaPlaylists(buf) {
  const out = [];
  const walk = (p, depth) => {
    if (!p || depth > 8) return;
    const name = str(p, 2), items = one(p, 13), kids = one(p, 12);
    if (items !== undefined && name && printable(name)) {
      const files = all(items, 1).map(it => [...new Set(pathsIn(it))]).filter(x => x.length);
      if (files.length) out.push({ name, files });
    }
    if (kids !== undefined) for (const k of all(kids, 1)) walk(k, depth + 1);
  };
  walk(one(buf, 3), 0);
  return out;
}
/** The file of one item on this computer, under ProPresenter's folder `root` (or null: it stayed on the old computer). */
export function findMediaFile(root, candidates) {
  const tries = [];
  for (let c of candidates) {
    if (/^file:\/\//i.test(c)) { try { c = decodeURIComponent(c.replace(/^file:\/\/(localhost)?/i, '')); } catch {} }
    c = c.replace(/\\/g, '/');
    const rel = /^Media\//.test(c) ? c : (c.match(/\/ProPresenter\/(Media\/.+)$/i) || [])[1];
    if (rel) tries.push(path.join(root, rel));
    tries.push(path.join(root, 'Media', 'Assets', c.split('/').pop()));
  }
  for (const t of tries) for (const f of [t, t.normalize('NFC'), t.normalize('NFD')]) { try { if (fs.statSync(f).isFile()) return f; } catch {} }
  return null;
}
/** Every media list found in the folders, with the ProPresenter folder its files are in. */
export function readMediaConfig(dirs) {
  const out = [];
  const look = (d, depth) => {
    let list = []; try { list = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of list) {
      if (e.isDirectory()) { if (depth < 5 && !/^(Media|Libraries|Themes|Templates|Backups?|Cache.*|Logs?|.*\.app)$/i.test(e.name)) look(path.join(d, e.name), depth + 1); continue; }
      if (e.isFile() && /^Media$/i.test(e.name) && /Playlists$/i.test(d)) {
        try { for (const pl of readMediaPlaylists(fs.readFileSync(path.join(d, e.name)))) out.push({ ...pl, root: path.dirname(d) }); } catch {}
      }
    }
  };
  for (const d of dirs) look(d, 0);
  return out;
}

/** Where ProPresenter keeps its settings on this computer, plus a copy the leader made in Documents/Betleem/import-propresenter. */
export function configFolders(dataDir) {
  const h = os.homedir();
  return [path.join(dataDir, 'import-propresenter'), path.join(h, 'Library/Application Support/RenewedVision/ProPresenter'),
    path.join(process.env.APPDATA || path.join(h, 'AppData/Roaming'), 'RenewedVision/ProPresenter'), path.join(h, 'Documents/ProPresenter')].filter(d => fs.existsSync(d));
}

/** Every file that may be one of the documents above (by its name), found in the folders (not too deep, not the media). */
export function findConfig(dirs) {
  const found = { macros: [], messages: [], timers: [], playlists: [] };
  const look = (d, depth) => {
    let list = []; try { list = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of list) {
      const f = path.join(d, e.name);
      if (e.isDirectory()) { if (depth < 5 && !/^(Media|Libraries|Themes|Templates|Backups?|Cache.*|Logs?|.*\.app)$/i.test(e.name)) look(f, depth + 1); continue; }
      if (!e.isFile() || /\.(pro|pro6|json|plist|log|jpg|png|mp4|mov|txt|db|sqlite)$/i.test(e.name)) continue;
      let size = 0; try { size = fs.statSync(f).size; } catch {}
      if (!size || size > 30e6) continue;
      if (/^Macros/i.test(e.name)) found.macros.push(f);
      else if (/^Messages/i.test(e.name)) found.messages.push(f);
      else if (/^Timers/i.test(e.name)) found.timers.push(f);
      // Playlists/Library = the programs. Playlists/Media and Playlists/Audio are the bins of backgrounds, videos and music
      // (CMG Backgrounds, Motion, Countdowns…): never programs.
      else if (/Playlists$/i.test(d) ? !/^(Media|Audio|PlaylistTemplates)$/i.test(e.name) : /Playlist|^Library$/i.test(e.name)) found.playlists.push(f);
    }
  };
  for (const d of dirs) look(d, 0);
  return found;
}

/** Everything found, read; what could not be read is counted, never thrown. */
export function readConfig(dirs) {
  const f = findConfig(dirs), out = { macros: [], messages: [], timers: [], playlists: [], files: 0, bad: 0 };
  const read = (list, fn, into) => { for (const file of list) { out.files++; try { const r = fn(fs.readFileSync(file)); if (r.length) out[into].push(...r); else out.bad++; } catch { out.bad++; } } };
  read(f.macros, readMacros, 'macros'); read(f.messages, readMessages, 'messages'); read(f.timers, readTimers, 'timers'); read(f.playlists, readPlaylists, 'playlists');
  return out;
}
