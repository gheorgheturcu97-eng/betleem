// 📥 A program prepared somewhere else (at home, by the assistant) and brought as a file: Documents/Betleem/adu/*.json.
// The file stays on the church's computer (it is never part of an update): songs to add or complete and the moments
// of one planned service, in their order. Pure: it changes the `db` it is given and says what it did; the hub makes the
// backup before and moves the file to adu/facut after.
//
//   { v: 1, name, serviceId,
//     needs: '2026.12.5.8',                                    // optional: the oldest Reverb that understands this file; an older one
//                                                            // leaves it in the folder (file names ending in .reverb are for those)
//     title,                                                 // optional: a new name for the service
//     addServices: [{ id, title, date, items, … }],          // optional: whole services added if their id is not here yet
//                                                            // (ex. the program as it was before, kept next to the new one)
//     copyService: { id, title },                            // optional: work on a COPY of serviceId (made once, with this id and
//                                                            // title); the service itself stays as it is
//     songs: [{ id, title, body, key, bpm, tags, lights, lightFx, tracks, clear, arrangement }],   // by id: a new song, or only the given fields of an old one
//                                                              (tracks: { stems, cues, …, arrangement, replaces } = the tracks of that song as another library has them,
//                                                               ex. put back from a backup; only files that are in media on this computer)
//                                                               replaces: [files] = only if the song has exactly these tracks now;
//                                                               arrangement = the order of the sections of its moments, put back with them)
//                                                              (lights / lightFx: section → scene / pulse; what is set here already stays)
//                                                              (clear: ['lights', 'lightFx', 'lightEnd'] = those links of the song are emptied first, all of them:
//                                                               a look written anew; with lights / lightFx in the same file, only the new ones remain)
//                                                              (arrangement: the song's own order of sections, for moments without an order of their own)
//     lightScenes: [{ id, name, color, fade, msgs }],          // MIDI light scenes added if their id is not here yet
//     lightScenesSet: [{ id, name, color, fade }],             // …or changed, if they are (10 Dec 2026)
//     lightScenesOff: [id], lightScenesBack: [id],             // taken out (kept in lights.bin) / brought back (16 Dec 2026)
//     stageLayouts: [{ id, name, bg, els }], stageLayoutOn: id   // stage layouts by id (the old one kept as „(înainte)”)
//     mediaFolders: { '<file in media>': '<folder>' },         // Fundaluri: files that are here and have no folder yet go into that folder
//     items: [{ id, set: {…}, unset: ['act'] } | { new: { id, kind, title, … } }] }   // the order of the service
// Moments of the service that the file does not name stay, after the named ones, in the order they had.
import { takeTracks } from './trackpull.js';
const ITEM_KINDS = ['song', 'sermon', 'prayer', 'announcement', 'reading', 'bible', 'media', 'other', 'header'];
const str = (v, n) => String(v ?? '').slice(0, n);
const foldTitle = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/^\s*\w+:\s+/, '').replace(/\s*\([^)]*\)\s*/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();   // „El e vrednic (Tu rămâi sigur)” = „El e vrednic”

export function applyProgram(db, patch, now = new Date().toISOString(), onDisk = () => true) {
  if (!patch || patch.v !== 1) throw new Error('Fișierul nu e un program Reverb (v: 1).');
  let service = (db.plan?.services || []).find(s => s.id === patch.serviceId);
  if (!service) throw new Error('Nu găsesc serviciul din fișier în Planificare.');
  for (const a of Array.isArray(patch.addServices) ? patch.addServices.slice(0, 5) : []) {
    if (!a?.id || !Array.isArray(a.items) || db.plan.services.some(s => s.id === a.id)) continue;
    for (const it of a.items) { if (!it?.id || !ITEM_KINDS.includes(it.kind)) throw new Error('Serviciul adăugat are un moment greșit.');
      if (it.kind === 'song' && !db.songs.some(x => x.id === it.songId) && !(patch.songs || []).some(x => x.id === it.songId)) {
        const hit = db.songs.filter(x => foldTitle(x.title) === foldTitle(it.title)); if (hit.length === 1) it.songId = hit[0].id; else throw new Error('Serviciul adăugat cere o cântare care nu e în bibliotecă.'); } }
    db.plan.services.push(structuredClone(a));
  }
  let pre = '';
  if (patch.copyService?.id) {                       // a new program next to the old one: its moments get ids of their own
    const c = patch.copyService; pre = str(c.id, 60) + ':';
    let copy = db.plan.services.find(s => s.id === c.id);
    if (!copy) { copy = { ...structuredClone(service), id: str(c.id, 60), title: str(c.title || service.title, 120), items: (service.items || []).map(it => ({ ...structuredClone(it), id: pre + it.id })) };
      db.plan.services.push(copy); }
    service = copy;
  }
  const out = { name: str(patch.name || service.title, 120), songsAdded: 0, songsChanged: 0, added: 0, changed: 0, moved: false };
  for (const s of Array.isArray(patch.songs) ? patch.songs.slice(0, 200) : []) {
    if (!s?.id) throw new Error('O cântare din fișier nu are id.');
    let song = db.songs.find(x => x.id === s.id);
    if (!song) { if (!s.title || !s.body) throw new Error('Cântarea nouă „' + (s.title || s.id) + '” nu are titlu sau text.');
      song = { id: str(s.id, 60), title: '', body: '', key: '', tags: [], createdAt: now }; db.songs.push(song); out.songsAdded++; }
    else out.songsChanged++;
    if ('title' in s) song.title = str(s.title, 160);
    if ('body' in s) song.body = str(s.body, 40000);
    if ('key' in s) song.key = str(s.key, 8);
    if ('bpm' in s) { const b = Math.round(+s.bpm); if (b >= 30 && b <= 300) song.bpm = b; }
    if (Array.isArray(s.tags)) song.tags = [...new Set([...(song.tags || []), ...s.tags.map(t => str(t, 40))])];
    if (Array.isArray(s.clear)) for (const k of s.clear) if (['lights', 'lightFx', 'lightEnd'].includes(k) && k in song) { delete song[k]; out.cleared = (out.cleared || 0) + 1; }
    if (Array.isArray(s.arrangement)) { if (s.arrangement.length) song.arrangement = s.arrangement.map(x => str(x, 40)).slice(0, 200); else delete song.arrangement; }
    for (const k of ['lights', 'lightFx']) if (s[k] && typeof s[k] === 'object') {
      const add = Object.fromEntries(Object.entries(s[k]).slice(0, 60).map(([l, v]) => [str(l, 40), str(v, 60)]).filter(([l, v]) => l && v));
      if (Object.keys(add).length) song[k] = { ...add, ...(song[k] || {}) };            // a link made by hand on this computer wins
    }
    const have = (song.stems || []).map(x => x.file).sort().join('|');
    if (s.tracks && typeof s.tracks === 'object' && Array.isArray(s.tracks.replaces) && s.tracks.replaces.map(String).sort().join('|') !== have) {
      out.tracksKept = (out.tracksKept || 0) + 1;                                         // the song has other tracks by now than the ones the file came to replace: they stay
    } else if (s.tracks && typeof s.tracks === 'object') {                                // the tracks of the song, as in another library (a backup)
      const t = s.tracks, r = takeTracks(song, t, onDisk, now);
      if (!r.stems && !song.track) throw new Error('Track-urile cântării „' + song.title + '” nu sunt pe acest calculator (lipsesc fișierele din media).');
      if (Array.isArray(t.cueOrder) || t.cueOrder === null) { if (t.cueOrder) song.cueOrder = t.cueOrder.map(x => str(x, 40)).slice(0, 200); else delete song.cueOrder; }
      if (!Array.isArray(t.cues)) delete song.cues;
      for (const k of ['beatOffset', 'trackBeats', 'trackKey', 'trackBpm', 'guide']) if (!(k in t) || t[k] == null) delete song[k];
      if (!t.origBpm) { const b = Math.round(+t.bpm); if (b >= 30 && b <= 300) song.bpm = b; else delete song.bpm; }
      if (Array.isArray(t.arrangement)) for (const it of service.items || []) if (it.kind === 'song' && it.songId === song.id) { if (t.arrangement.length) it.arrangement = t.arrangement.map(x => str(x, 40)).slice(0, 200); else delete it.arrangement; }
      out.tracks = (out.tracks || 0) + 1;
    }
    song.updatedAt = now;
  }
  for (const z of Array.isArray(patch.lightScenes) ? patch.lightScenes.slice(0, 64) : []) {
    if (!z?.id || !z.name || !Array.isArray(z.msgs)) continue;
    db.lights ||= { scenes: [] }; db.lights.scenes ||= [];
    if (db.lights.scenes.some(x => x.id === z.id)) continue;
    db.lights.scenes.push({ id: str(z.id, 60), name: str(z.name, 40), color: /^#[0-9a-f]{6}$/i.test(z.color || '') ? z.color : '#888888', fade: Math.max(0, Math.min(30, +z.fade || 0)),
      msgs: z.msgs.slice(0, 16).map(m => ({ type: ['cc', 'note', 'pc'].includes(m.type) ? m.type : 'note', ch: Math.max(1, Math.min(16, Math.round(+m.ch) || 1)), n: Math.max(0, Math.min(127, Math.round(+m.n) || 0)), v: Math.max(0, Math.min(127, Math.round(+m.v) || 0)) })) });
    out.scenes = (out.scenes || 0) + 1;
  }
  // 🎤 10 Dec 2026: stage layouts (Ecrane → Scenă → Aranjări) by id: a new one is added, an old one with the same id is
  // replaced (the old one is kept as „… (înainte)” so nothing is lost); stageLayoutOn chooses the one the stage shows
  for (const l of Array.isArray(patch.stageLayouts) ? patch.stageLayouts.slice(0, 12) : []) {
    if (!l?.id || !Array.isArray(l.els)) continue;
    db.stageLayouts ||= [];
    const i = db.stageLayouts.findIndex(x => x.id === l.id), lay = { id: str(l.id, 60), name: str(l.name || 'Scena', 60), bg: /^#[0-9a-f]{6}$/i.test(l.bg || '') ? l.bg : '#0b0b0d', els: structuredClone(l.els.slice(0, 40)) };
    if (i >= 0) { const old = db.stageLayouts[i]; if (JSON.stringify(old.els) !== JSON.stringify(lay.els) && !db.stageLayouts.some(x => x.id === old.id + '-inainte'))
        db.stageLayouts.push({ ...structuredClone(old), id: old.id + '-inainte', name: str(old.name + ' (înainte)', 60) });
      db.stageLayouts[i] = lay; } else db.stageLayouts.push(lay);
    out.layouts = (out.layouts || 0) + 1;
  }
  if (patch.stageLayoutOn && (db.stageLayouts || []).some(x => x.id === patch.stageLayoutOn)) db.stageLayoutOn = patch.stageLayoutOn;
  // 🗑 16 Dec 2026: light scenes taken out, by id. They go to db.lights.bin (nothing is lost: lightScenesBack brings them back).
  // A scene the program on the screens or the service of this file still uses is refused, so a light never goes missing live.
  if (Array.isArray(patch.lightScenesOff) && patch.lightScenesOff.length) {
    const off = new Set(patch.lightScenesOff.slice(0, 200).map(String)), usedBy = it => [it.light, it.lightOut, ...Object.values(it.slideLights || {}).map(v => typeof v === 'string' ? v : v?.id)];
    const used = new Set([...(db.setlist || []), ...(service.items || [])].flatMap(usedBy).filter(Boolean)), clash = [...off].filter(x => used.has(x));
    if (clash.length) throw new Error('Scenele acestea sunt folosite în program și nu le scot: ' + clash.join(', '));
    db.lights ||= { scenes: [] }; db.lights.scenes ||= []; db.lights.bin ||= [];
    for (const z of db.lights.scenes.filter(x => off.has(x.id))) { db.lights.bin.push({ ...z, binnedAt: now }); out.scenesOff = (out.scenesOff || 0) + 1; }
    db.lights.scenes = db.lights.scenes.filter(x => !off.has(x.id)); db.lights.bin = db.lights.bin.slice(-300);
  }
  for (const idBack of Array.isArray(patch.lightScenesBack) ? patch.lightScenesBack.slice(0, 200) : []) {
    const i = (db.lights?.bin || []).findIndex(x => x.id === idBack); if (i < 0 || db.lights.scenes.some(x => x.id === idBack)) continue;
    const { binnedAt, ...z } = db.lights.bin.splice(i, 1)[0]; db.lights.scenes.push(z); out.scenesBack = (out.scenesBack || 0) + 1;
  }
  // 💡 MIDI light scenes that are already here, changed (name, color, fade): by id
  for (const z of Array.isArray(patch.lightScenesSet) ? patch.lightScenesSet.slice(0, 64) : []) {
    const sc = (db.lights?.scenes || []).find(x => x.id === z?.id); if (!sc) continue;
    if (z.name) sc.name = str(z.name, 40); if (/^#[0-9a-f]{6}$/i.test(z.color || '')) sc.color = z.color;
    if (Number.isFinite(+z.fade)) sc.fade = Math.max(0, Math.min(30, +z.fade));
    out.scenesSet = (out.scenesSet || 0) + 1;
  }
  if (patch.mediaFolders && typeof patch.mediaFolders === 'object') for (const [f, folder] of Object.entries(patch.mediaFolders).slice(0, 500)) {
    const name = String(f).split(/[\\/]/).pop(), to = String(folder || '').replace(/[\\/]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
    db.mediaFolders ||= {};
    if (!name || !to || db.mediaFolders[name] || !onDisk(name)) continue;                 // a folder chosen by hand on this computer stays
    db.mediaFolders[name] = to; out.filed = (out.filed || 0) + 1;
  }
  const have = new Map((service.items || []).map(it => [it.id, it])), before = (service.items || []).map(it => it.id), next = [], seen = new Set();
  for (const p of Array.isArray(patch.items) ? patch.items.slice(0, 300) : []) {
    let it;
    if (p?.new) { if (!p.new.id || have.has(p.new.id)) { it = have.get(p.new.id); if (!it) throw new Error('Un moment nou din fișier nu are id.'); }
      else { it = { minutes: 3, ...structuredClone(p.new) }; out.added++; } }
    else { it = have.get(p?.id) || have.get(pre + p?.id); if (!it) continue;                                   // deleted here meanwhile: it stays deleted
      if (p.set && Object.keys(p.set).length) { Object.assign(it, structuredClone(p.set)); out.changed++; }
      for (const k of p.unset || []) delete it[k]; }
    if (seen.has(it.id)) continue;
    if (!ITEM_KINDS.includes(it.kind)) throw new Error('Moment cu fel necunoscut: ' + it.kind);
    if (it.kind === 'song' && !db.songs.some(x => x.id === it.songId)) {   // 🔗 13 Dec 2026: an unknown id → the song with the same title here
      const want = foldTitle(it.title), hit = db.songs.filter(x => foldTitle(x.title) === want);
      if (hit.length === 1) it.songId = hit[0].id;
      else throw new Error('Momentul „' + (it.title || it.id) + '” cere o cântare care nu e în bibliotecă.');
    }
    seen.add(it.id); next.push(it);
  }
  for (const it of service.items || []) if (!seen.has(it.id)) next.push(it);
  out.moved = next.map(it => it.id).join() !== before.join();
  service.items = next; out.serviceId = service.id; if (patch.title && !pre) { service.title = str(patch.title, 120); out.name = service.title; out.renamed = true; } if (pre) out.name = service.title;
  return out;
}

/** one line for the operator */
export const programReport = r => `Am adus „${r.name}”: ${r.added} momente noi, ${r.changed} completate${r.moved ? ', ordinea schimbată' : ''}`
  + (r.songsAdded || r.songsChanged ? `; cântări: ${r.songsAdded} noi, ${r.songsChanged} completate` : '') + (r.cleared ? '; luminile legate de secțiuni scoase' : '') + (r.scenesOff ? `; ${r.scenesOff} scene de lumini scoase (păstrate la coș)` : '') + (r.scenesBack ? `; ${r.scenesBack} scene de lumini aduse înapoi` : '') + (r.scenes ? `; ${r.scenes} scene de lumini noi` : '') + (r.scenesSet ? `; ${r.scenesSet} scene de lumini schimbate` : '') + (r.layouts ? `; aranjarea ecranului de scenă pusă` : '') + (r.filed ? `; ${r.filed} fundaluri puse în folder` : '') + (r.tracks ? `; track-urile puse la ${r.tracks} ${r.tracks === 1 ? 'cântare' : 'cântări'}` : '') + (r.tracksKept ? `; ${r.tracksKept} ${r.tracksKept === 1 ? 'cântare are' : 'cântări au'} între timp alte track-uri și au rămas așa` : '') + '. Copia de dinainte e în Documents/Betleem (library.backup-…).';
