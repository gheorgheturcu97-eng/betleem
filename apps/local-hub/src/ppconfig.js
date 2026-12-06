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
import { fields, rtfToText } from './propresenter.js';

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
// 🧩 Stage (Configuration/Stage): StageLayoutDocument: layouts 2 → Layout: name 2, slide 3 → Slide: elements 1, background
//   color 5, size 6 {w 1, h 2}. Element: graphics 1 (name 2, bounds 3 {origin 1 {x 1, y 2}, size 2 {w 1, h 2}}, rotation 4,
//   opacity 5, fill 9 {color 1, enable 4}, stroke 10 {width 2, color 3, enable 4}, text 13 {attributes 3 {font 1 {name 1,
//   size 2}, color 3, paragraph 6 {alignment 1}}, rtf 5, vertical 6, scale 7}), what it shows 6 (by its field number:
//   10 slide text {1 = next}, 15/16 slide group {1 = next}, 4 clock, 3 timer, 11 stage message, 18 playlist item {1 = next},
//   22 slide count {1 remaining, 2 total}, 6 an output screen {name 2}; slide text {2 = notes}). Colour: r 1, g 2, b 3, a 4 (floats 0..1).
const hex = c => c ? '#' + [1, 2, 3].map(k => Math.round(Math.max(0, Math.min(1, flt(c, k))) * 255).toString(16).padStart(2, '0')).join('') : '';
export function readStageLayouts(buf, rtfToText = r => r) {
  const out = [];
  for (const lay of all(buf, 2)) {
    const name = str(lay, 2), slide = one(lay, 3); if (!name || !slide) continue;
    const size = one(slide, 6), W = dbl(size, 1) || 1920, H = dbl(size, 2) || 1080;
    const els = [];
    for (const el of all(slide, 1)) {
      const g = one(el, 1); if (!g) continue;
      const b = one(g, 3), o = one(b, 1), z = one(b, 2), t = one(g, 13), at = t && one(t, 3), font = at && one(at, 1);
      const fill = one(g, 9), stroke = one(g, 10);
      const links = all(el, 6).map(l => { const f = fields(l)[0]; return f ? { k: f.n, next: f.wt === 2 ? int(f.v, 1) : 0, notes: f.wt === 2 ? int(f.v, 2) : 0 } : null; }).filter(Boolean);
      const lk = links[0]?.k, nx = links[0]?.next;
      const type = lk === 10 ? (links[0].notes ? 'notes' : nx ? 'next' : 'now') : lk === 6 ? 'mirror' : lk === 15 || lk === 16 ? (nx ? 'nextgroup' : 'group') : lk === 4 ? 'clock' : lk === 3 ? 'timer'
        : lk === 11 ? 'message' : lk === 18 ? (nx ? 'program' : 'title') : lk === 22 ? 'slideno' : '';
      const text = t ? rtfToText(str(t, 5)).trim() : '';
      const kind = type || (text ? 'text' : int(fill, 4) ? 'box' : '');
      if (!kind || int(g, 16)) continue;                                      // nothing to show, or hidden
      const pct = (v, of) => Math.round(v / of * 1000) / 10, x = dbl(o, 1), y = dbl(o, 2), w = dbl(z, 1), h = dbl(z, 2);
      const e = { type: kind, x: pct(x, W), y: pct(y, H), w: pct(w, W), h: pct(h, H), size: Math.round((dbl(font, 2) || 60) / H * 1000) / 10,
        color: hex(at && one(at, 3)) || '#ffffff', align: ['left', 'right', 'center', 'center'][int(one(at, 6), 1)] || 'center',
        valign: ['top', 'middle', 'bottom'][int(t, 6)] || 'middle', font: str(font, 1).replace(/MT$/, '').replace(/[-_](Bold|Regular)$/i, ''), bold: /Bold|Black|Heavy/i.test(str(font, 1)) };
      if (int(fill, 4)) { e.bg = hex(one(fill, 1)); e.bgAlpha = Math.round(flt(one(fill, 1), 4) * 100) / 100 || 1; }
      if (int(stroke, 4)) { e.border = Math.round(dbl(stroke, 2) / H * 1000) / 10 || 0.3; e.borderColor = hex(one(stroke, 3)); }
      const rot = Math.round(dbl(g, 4)); if (rot) e.rot = ((rot % 360) + 360) % 360;
      const op = dbl(g, 5); if (op && op < 1) e.opacity = Math.round(op * 100) / 100;
      if (int(t, 7) === 3) e.fit = 'fill';                                     // "scale font up and down": letters as big as the box
      if (kind === 'text') e.text = text.slice(0, 200);
      if (kind === 'program') { e.count = 1; e.labels = false; }
      if (kind === 'slideno') { const v = int(all(el, 6)[0] && one(all(el, 6)[0], 22), 1); if (v === 1) e.remain = true; else if (v === 2) e.total = true; }
      els.push(e);
    }
    out.push({ name: name.slice(0, 60), bg: hex(one(slide, 5)) || '#000000', els: els.reverse() });   // ProPresenter: the first is on top; here the last is
  }
  return out;
}

export function configFolders(dataDir) {
  const h = os.homedir();
  return [path.join(dataDir, 'import-propresenter'), path.join(h, 'Library/Application Support/RenewedVision/ProPresenter'),
    path.join(process.env.APPDATA || path.join(h, 'AppData/Roaming'), 'RenewedVision/ProPresenter'), path.join(h, 'Documents/ProPresenter')].filter(d => fs.existsSync(d));
}

/** Every file that may be one of the documents above (by its name), found in the folders (not too deep, not the media). */
export function findConfig(dirs) {
  const found = { macros: [], messages: [], timers: [], playlists: [], stage: [] };
  const look = (d, depth) => {
    let list = []; try { list = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of list) {
      const f = path.join(d, e.name);
      if (e.isDirectory()) { if (depth < 5 && !/^(Media|Libraries|Themes|Templates|Backups?|Cache.*|Logs?|.*\.app)$/i.test(e.name)) look(f, depth + 1); continue; }
      if (!e.isFile() || /\.(pro|pro6|json|plist|log|jpg|png|mp4|mov|txt|db|sqlite)$/i.test(e.name)) continue;
      let size = 0; try { size = fs.statSync(f).size; } catch {}
      if (!size || size > 30e6) continue;
      if (/^Macros/i.test(e.name)) found.macros.push(f);
      else if (/^Stage$/i.test(e.name)) found.stage.push(f);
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
  const f = findConfig(dirs), out = { macros: [], messages: [], timers: [], playlists: [], stage: [], files: 0, bad: 0 };
  const read = (list, fn, into) => { for (const file of list) { out.files++; try { const r = fn(fs.readFileSync(file)); if (r.length) out[into].push(...r); else out.bad++; } catch { out.bad++; } } };
  read(f.macros, readMacros, 'macros'); read(f.messages, readMessages, 'messages'); read(f.timers, readTimers, 'timers'); read(f.playlists, readPlaylists, 'playlists'); read(f.stage, b => readStageLayouts(b, rtfToText), 'stage');
  return out;
}
