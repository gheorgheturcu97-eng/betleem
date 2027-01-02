// Bethlehem Network Churches — Local Hub
// Runs on the church Mac Mini. Serves the operator control, the main screen,
// the stage screen and the phone "live" view, and keeps them all in sync
// over the church Wi-Fi with WebSockets. Works fully offline on Sunday.
//
//   PIN=1234 PORT=4545 npm start

import { createPlanLock, isPlanPage, isPlanPart } from './planlock.js';
import { cleanFolder, sortMotion, renameFolder } from './mediasort.js';
import { planWithOllama } from './planai-hub.js';
import { analyzePptx, pdfPageCount, fontFamilyName, pptxText } from './showcheck.js';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execFileSync, execFile } from 'node:child_process';
import * as nodeModule from 'node:module';
import { WebSocketServer, WebSocket as WsClient } from 'ws';
import { extractLyrics } from './extract.js';
import { searchLyrics } from './websearch.js';
import { addChordsToSongs, findChords } from './chords.js';
import { tidyCopies } from './tidy.js';
import { syncMedia } from './mediasync.js';
import { mergeTeams } from './pco-team.js';
import * as propres from './propresenter.js';
import { cleanMacro, cleanAction, runMacro, sendOut, dueMacros, liveTriggers } from './macros.js';
import { createProApi } from './ppapi.js';
import { readConfig, configFolders, messageText, readMediaConfig, findMediaFile } from './ppconfig.js';
import { parseAls } from './ableton.js';
import { matchSong as libMatch, fold as libFold, wavSeconds } from './tracklib.js';                 // 📚 MD&TRACK etapa 9: the tracks library (computer + NAS)
import { Worker } from 'node:worker_threads';
import { createZones, lanOrigin, cleanIam, pickTargets, mergeConnected, churchOnly } from './zones.js';                 // 🖥 zonele calculatorului: Planificare · Proiecție · MD&TRACK · Lumini
import { createLights } from './lights/index.js';             // 💡 Lumini DMX (Art-Net / sACN), off until a leader switches it on
import { feedbackProposal, runAssistant, askAI, runTool } from './ai.js';
import { open as openContacts } from './contacts.js';
import { openDoc, sealDoc, keyStore, keyCode } from './peoplekey.js';   // 🔒 the people list, encrypted between the coordinators' computers
let peopleKeyDb = null; const peopleKeyBad = {};
const peopleKeys = () => (peopleKeyDb ||= keyStore(path.join(DATA_DIR, 'cheie-oameni.json'), fs));      // 💌 Invitați: guests and their invitations, leaders only, in their own file
import { quickRoute, isYes, isNo } from './quick.js';
import { search as deepSearch, fold as deepFold, themesOf, THEMES as BG_THEMES } from '../public/deepsearch.js';   // 🔎 11 Dec 2026: one search for the ⌕ box and the assistant
import { MANUAL } from '../public/manual.js';
import { createLearner } from './learn.js';
import { defaultPlan, applyPlanOp, churchProfile as planProfile, AUTOMATIONS, cleanItems as cleanPlanItems, serviceWarnings, newToken, focusByMonth, autoAssign, findings, applyLogged, undoLogged, calendarFeed } from './plan.js';
import { createReverbSync } from './reverb-sync.js';
import * as FB from '../public/feedback-core.js';   // 💬 feedback după program: the rules, shared with the page and the tests
import { tracksDoc, takeTracksDoc, missingFiles, mergeTracks, stampTracks } from './tracksync.js';
import { cleanTl, cleanVol } from '../public/program-timeline.js';
import { keepClips } from '../public/clips.js';
import { instrStem, guideMix } from '../public/stem-pick.js';                  // 🎚 16 Dec 2026: separate stems before a mix with the guide in it
import { cleanMap } from '../public/click-guide.js';                           // ⏱ Click + Guide automat A2: the song's tempo + meter map                                // ✂ a track cut in clips: its original (src) and the clips            // 🧭 the program's timeline: gaps, trims, fades of a moment
import { cleanRoutes, putRoute } from './routesync.js';  // 🎛 R4b: the routing per sound card, a church document
import { createRehearsal, sectionMap } from './rehearsal.js';
import { readProgram, looksLikeProgram, parseRoDate } from './program-text.js';
import * as pco from './pco.js';
import { createCanva } from './canva.js';
import { createUpdater, newer } from './updater.js';
import { mergeLibrary, nasReady, readNas, writeNas, mediaPlan } from './naslib.js';
import { dressProgram } from './dress.js';
import { applyProgram, programReport } from './adu.js';
import { matchTracks, filesOf, takeTracks, takeItem, followsOrder, pullReport, netHelp } from './trackpull.js';
import { bookName, formatRef, parseRef, refParts, BOOKS } from '../public/bibleref.js';
import { filmOf, filmKey, filmStart, filmNone, filmCmd, filmHold, filmReport } from '../public/film.js';   // ⏯ 28 Dec 2026: the film's clock
import { atmosphereCheck, atmosphereApply } from './atmosfera.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const PUBLIC = path.join(ROOT, 'public');
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, 'data');
const MEDIA_DIR = path.join(DATA_DIR, 'media');
const INBOX_DIR = path.join(DATA_DIR, 'primite');                                     // files sent from phones / AirDrop, waiting
const BIBLE_DIRS = [path.join(ROOT, 'bibles'), path.join(DATA_DIR, 'bibles')];        // built in (public domain), then imported by the church
const DB_FILE = path.join(DATA_DIR, 'library.json');
const PORT = Number(process.env.PORT || 4545);
const PIN = String(process.env.PIN || '');          // operator PIN; empty = no PIN (only for testing)
const LEADER_PIN = String(process.env.LEADER_PIN || PIN);
// Desktop app: windows on this same computer are trusted as leader (phones still need a PIN)
const TRUST_LOCALHOST = process.env.TRUST_LOCALHOST === '1';
const isLocal = addr => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(String(addr));
/** This computer itself (trusted as leader with TRUST_LOCALHOST). Never true for the 🌐 public door: the tunnel also
 *  connects from 127.0.0.1, so without this check anyone on the internet would count as "this computer". */
const localReq = req => !req.viaDoor && isLocal(req.socket.remoteAddress);
/** 🔓 "Fără PIN" (⚙): every phone/computer on the church network counts as leader. Only private network addresses
 *  (Wi-Fi 192.168/10/172.16-31, Tailscale 100.64/10, IPv6 fe80/fd), and never the 🌐 internet door. */
const isLan = addr => { const a = String(addr || '').replace(/^::ffff:/, '');
  return isLocal(addr) || /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.)/.test(a) || /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(a) || /^f[cde][0-9a-f]{2}:/i.test(a); };
const openLan = req => !!db?.noPin && !req.viaDoor && isLan(req.socket?.remoteAddress);

fs.mkdirSync(MEDIA_DIR, { recursive: true });

// --- Shared song engine: the same TypeScript file the desktop app uses -------
// Packaged app ships a pre-built core-dist/song.js; in the repo we strip types from song.ts on start.
const CORE_DIST = path.join(ROOT, 'core-dist', 'song.js');
const CORE_JS = fs.existsSync(CORE_DIST)
  ? fs.readFileSync(CORE_DIST, 'utf8')
  : nodeModule.stripTypeScriptTypes(fs.readFileSync(path.resolve(ROOT, '../../packages/core/src/song.ts'), 'utf8'));
const PLAN_JS = fs.readFileSync(new URL('./plan.js', import.meta.url), 'utf8');
const core = await import('data:text/javascript;base64,' + Buffer.from(CORE_JS).toString('base64'));

// --- Storage (simple JSON file, written atomically) -------------------------
const EMPTY = { songs: [], setlist: [], service: { title: 'Serviciu duminică', startsAt: null } };
function load() {
  try { return { ...EMPTY, ...JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) }; }
  catch { return structuredClone(EMPTY); }
}
let db = load();

// --- Churches --------------------------------------------------------------------
// Each church has its own program (setlist + service); the song library is shared.
// db.setlist / db.service always hold the ACTIVE church; the others wait in db.churchData.
if (!Array.isArray(db.churches) || !db.churches.length) {
  const id = crypto.randomUUID();
  // the installers of Betleem carry its song library; the public app (reverbw.com) has none: there the church names itself
  const ownInstaller = [path.join(ROOT, 'starter', 'library.json'), process.env.BUILTIN_HUB && path.join(process.env.BUILTIN_HUB, 'starter', 'library.json')].some(f => f && fs.existsSync(f));
  db.churches = [{ id, name: ownInstaller || db.songs?.length ? 'Betleem' : 'Biserica mea', city: '', code: null }];
  db.activeChurch = id;
}
db.churchData ||= {};
db.plan ||= defaultPlan();          // planning of the ACTIVE church (others wait in churchData)
/** 🎤 The preacher's PIN: moves only the sermon's slides, from a phone or tablet. Separate from the team PINs. */
function newPreacherPin() { let p; do { p = String(crypto.randomInt(1000, 10000)); } while (p === PIN || p === LEADER_PIN); return p; }
db.preacherPin ||= newPreacherPin();
let contactsDb = null;
const activeChurch = () => db.churches.find(c => c.id === db.activeChurch) || db.churches[0];
const canva = createCanva({ dataDir: DATA_DIR, port: PORT, mediaDir: MEDIA_DIR, log: (w, e) => logError(w, e) });
const lights = createLights({ dataDir: DATA_DIR, log: (w, e) => logError(w, e) });
const zones = createZones({ dataDir: DATA_DIR, log: (w, e) => logError(w, e), displays: () => EL?.screen?.getAllDisplays().length || 0 });
function broadcastCanva() { const msg = JSON.stringify({ type: 'canva', ...canva.status() }); for (const ws of wss?.clients || []) if (ws.readyState === 1) ws.send(msg); }

// --- What comes with the app --------------------------------------------------------
// Backgrounds made for Echipa Betleem (free, original): put in the media folder once; one you delete stays deleted.
function installBundled() {
  db.bundledBg ||= [];
  for (const f of db.removedBg || []) {                // the app copies its backgrounds at every start: the ones you deleted go back to the bin
    const src = path.join(MEDIA_DIR, f), bin = path.join(DATA_DIR, 'cos');
    try { if (fs.existsSync(src)) { fs.mkdirSync(bin, { recursive: true }); if (fs.existsSync(path.join(bin, f))) fs.rmSync(src); else fs.renameSync(src, path.join(bin, f)); } } catch {}
  }
  for (const dir of [path.join(ROOT, 'backgrounds'), process.env.BUILTIN_HUB && path.join(process.env.BUILTIN_HUB, 'backgrounds')].filter(Boolean)) {
    let files = []; try { files = fs.readdirSync(dir); } catch { continue; }
    for (const f of files) {
      if (!/\.(jpg|png|mp4|viu)$/i.test(f) || db.bundledBg.includes(f)) continue;
      try { if (!fs.existsSync(path.join(MEDIA_DIR, f))) fs.copyFileSync(path.join(dir, f), path.join(MEDIA_DIR, f)); db.bundledBg.push(f); } catch (e) { logError('fundaluri', e); }
    }
  }
  // ✨ the premium set (7 Dec 2026): its pictures and loops sit together in the „Premium” folder of Fundaluri
  try { db.mediaFolders ||= {}; for (const f of fs.readdirSync(MEDIA_DIR)) if (/^(fundal-premium-.+\.jpg|Premium \d+ .+\.mp4)$/i.test(f) && !db.mediaFolders[f]) db.mediaFolders[f] = 'Premium'; } catch {}
  // the church's song library, only inside the installer (never in the public updates): used when this computer has no songs yet
  if (!db.songs?.length && !db.starterDone) {
    for (const f of [path.join(ROOT, 'starter', 'library.json'), process.env.BUILTIN_HUB && path.join(process.env.BUILTIN_HUB, 'starter', 'library.json')].filter(Boolean)) {
      try {
        const songs = JSON.parse(fs.readFileSync(f, 'utf8')).songs;
        if (Array.isArray(songs) && songs.length) { db.songs = songs.filter(x => x?.id && x.title && typeof x.body === 'string'); db.starterDone = true; console.log(`Biblioteca de început: ${db.songs.length} cântări`); break; }
      } catch {}
    }
  }
}
installBundled();

function hashCode(code, salt = crypto.randomBytes(16).toString('hex')) {
  return { salt, hash: crypto.scryptSync(String(code), salt, 32).toString('hex') };
}
function codeOk(church, code) {
  if (!church.code) return true;
  const h = Buffer.from(hashCode(code ?? '', church.code.salt).hash, 'hex');
  return crypto.timingSafeEqual(h, Buffer.from(church.code.hash, 'hex'));
}
// slow down guessing: 5 wrong codes per church -> locked for 1 minute
const failures = new Map();
function guard(church, code) {
  const f = failures.get(church.id) || { n: 0, until: 0 };
  if (Date.now() < f.until) return `Prea multe încercări. Mai încearcă peste ${Math.ceil((f.until - Date.now()) / 1000)} secunde.`;
  if (codeOk(church, code)) { failures.delete(church.id); return null; }
  f.n++; if (f.n >= 5) { f.n = 0; f.until = Date.now() + 60_000; }
  failures.set(church.id, f);
  return 'Cod greșit';
}
function switchChurch(id) {
  const cur = activeChurch();
  db.churchData[cur.id] = { setlist: db.setlist, service: db.service, plan: db.plan };
  const next = db.churchData[id] || { setlist: [], service: { title: 'Serviciu duminică', startsAt: null } };
  delete db.churchData[id];
  db.setlist = next.setlist; db.service = next.service; db.plan = next.plan || defaultPlan(); db.activeChurch = id;
  Object.assign(live, { item: -1, slide: 0, blank: false, logo: false, background: '', message: '' });
}
export function logError(where, err) {
  try { fs.appendFileSync(path.join(DATA_DIR, 'erori.log'), `[${new Date().toISOString()}] ${where}: ${err && err.stack || err}\n`); } catch {}
  console.error(where, err);
}
let saveTimer = null;
let reverbQuiet = false, reverbBackupAt = 0;            // a save made by the Reverb online sync itself does not start another sync
function save() {
  if (!reverbQuiet) reverbChanged();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const tmp = DB_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
    fs.renameSync(tmp, DB_FILE);
  }, 200);
}

// --- How text looks on the screens (operators can change it) --------------------
const DISPLAY_DEFAULTS = {
  main:  { font: 'Segoe UI', size: 6.2, color: '#ffffff', align: 'center', valign: 'middle', weight: 700, upper: false, shadow: true, dim: 35 },
  stage: { font: 'Segoe UI', size: 5.4, color: '#f2f2f2', chordColor: '#f5b301', align: 'left', next: true,
           nextSize: 3.4, nextColor: '#8a8f95', nextShare: 30, labels: true,
           title: true, clock: true, timer: true, service: true, upNext: 2, headSize: 3.2,
           chords: true, numbers: false, sameFont: true },   // 🎸 chords on the stage · 🔢 their numbers in the key · Aa the font of the hall screen
};
db.display = { main: { ...DISPLAY_DEFAULTS.main, ...(db.display?.main || {}) }, stage: { ...DISPLAY_DEFAULTS.stage, ...(db.display?.stage || {}) } };
// 🎭 Looks: the whole look of the screens in one click (idea from ProPresenter, our own code). A Look keeps the hall
// screen's text look, and optionally the stage's, the background and which Props are on. Undefined = leave as it is.
if (!Array.isArray(db.looks)) {
  const m = db.display.main;
  db.looks = [
    { id: 'serviciu', name: '⛪ Serviciu', main: { ...m } },
    { id: 'inchinare', name: '🙌 Închinare', main: { ...m, align: 'center', valign: 'middle', size: Math.max(m.size || 6.2, 6.6), tr: 'crossfade', trDur: 700 } },
    { id: 'predica', name: '📖 Predică', main: { ...m, align: 'left', valign: 'bottom', size: 4.4, upper: false, dim: 55, tr: 'fade', trDur: 400 } },
  ];
}
function cleanScreen(x = {}) {
  const kind = ['hall', 'lobby', 'stream', 'side'].includes(x.kind) ? x.kind : 'hall', b = (v, d) => (typeof v === 'boolean' ? v : d), sh = x.show || {};
  return { id: String(x.id || crypto.randomUUID()).replace(/[^\w-]/g, '').slice(0, 40), name: String(x.name || 'Ecran').trim().slice(0, 40) || 'Ecran', kind,
    look: String(x.look || '').slice(0, 40),
    show: { text: b(sh.text, kind !== 'side'), background: b(sh.background, kind !== 'stream'), props: b(sh.props, true), message: b(sh.message, kind !== 'lobby'), countdown: b(sh.countdown, true), logo: b(sh.logo, true) },
    transparent: b(x.transparent, kind === 'stream'),
    band: b(x.band, false), own: b(x.own, false),
    // 🧱 11 Dec 2026: a LED wall or a strip: only a part of the picture is used (area, in % of the output), turned (rotate),
    // with a background of its own (bg; '' = the hall's). None of them is set unless chosen.
    ...(x.area && ['x', 'y', 'w', 'h'].every(k => Number.isFinite(+x.area[k])) && !(+x.area.x === 0 && +x.area.y === 0 && +x.area.w === 100 && +x.area.h === 100)
      ? { area: { x: Math.min(95, Math.max(0, +x.area.x)), y: Math.min(95, Math.max(0, +x.area.y)), w: Math.min(100, Math.max(5, +x.area.w)), h: Math.min(100, Math.max(5, +x.area.h)) } } : {}),
    ...([90, 180, 270].includes(+x.rotate) ? { rotate: +x.rotate } : {}), ...(x.bg ? { bg: String(x.bg).slice(0, 300) } : {}),   // 📺 11 Dec 2026, both off by default: the lyrics as a band at the bottom (TV); this screen's look wins over the songs' own
    camera: String(x.camera || '').slice(0, 200), lobbySec: Math.min(60, Math.max(3, Math.round(Number(x.lobbySec) || 8))) };
}
function cleanLook(x, old = {}) {
  const l = { id: String(x.id || old.id || crypto.randomUUID()).replace(/[^\w-]/g, '').slice(0, 40), name: String(x.name ?? old.name ?? 'Look').trim().slice(0, 40) || 'Look' };
  const main = 'main' in x ? x.main : old.main, stage = 'stage' in x ? x.stage : old.stage;
  if (main) l.main = cleanDisplay('main', main);
  if (stage) l.stage = cleanDisplay('stage', stage);
  const bg = 'background' in x ? x.background : old.background; if (bg != null) l.background = String(bg).slice(0, 500);
  const pr = 'props' in x ? x.props : old.props; if (Array.isArray(pr)) l.props = pr.map(String).slice(0, 50);
  const li = 'light' in x ? x.light : old.light; if (li && /^[\w@:.-]{1,80}$/.test(li)) l.light = li;
  const nt = 'note' in x ? x.note : old.note; if (nt) l.note = String(nt).slice(0, 200);
  return l;
}
// 🧩 Scena aranjată cum vrei (stage layouts): elemente puse oriunde; null = scena obișnuită (neschimbată)
const STAGE_TYPES = ['now', 'next', 'chart', 'clock', 'timer', 'service', 'countdown', 'message', 'title', 'group', 'nextgroup', 'slideno', 'program', 'notes', 'text', 'mirror', 'box'];
function cleanStageLayout(l) {
  const n = (v, lo, hi, d) => { const x = Number(v); return Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d; };
  const col = (v, d) => /^#[0-9a-f]{6}$/i.test(v || '') ? v : d;
  return {
    id: String(l?.id || crypto.randomUUID()).slice(0, 40), name: String(l?.name || 'Aranjare').slice(0, 40), bg: col(l?.bg, '#0b0b0d'),
    els: (Array.isArray(l?.els) ? l.els : []).filter(e => STAGE_TYPES.includes(e?.type)).slice(0, 30).map(e => ({
      id: String(e.id || crypto.randomUUID()).slice(0, 20), type: e.type,
      x: n(e.x, -50, 100, 0), y: n(e.y, -50, 100, 0), w: n(e.w, 2, 100, 30), h: n(e.h, 2, 100, 10), size: n(e.size, 0, 40, 4),
      color: col(e.color, '#ffffff'), bg: col(e.bg, ''), bgAlpha: n(e.bgAlpha, 0, 1, 1),
      align: ['left', 'center', 'right'].includes(e.align) ? e.align : 'left', valign: ['top', 'middle', 'bottom'].includes(e.valign) ? e.valign : 'middle',
      chords: e.chords !== false, labels: e.labels !== false, bold: e.bold !== false, seconds: !!e.seconds,
      ...(e.type === 'text' ? { text: String(e.text || '').slice(0, 500) } : {}), ...(e.type === 'program' ? { count: Math.round(n(e.count, 1, 8, 3)), ...(e.prev ? { prev: true } : {}) } : {}),
      // 🧩 pro: font, letters as big as the box, capitals, border, corners, rotation, transparency, section colour, slides left
      ...(typeof e.font === 'string' && e.font ? { font: e.font.slice(0, 60).replace(/[^\w\s-]/g, '') } : {}), ...(e.fit === 'fill' ? { fit: 'fill' } : {}),
      ...(e.upper ? { upper: true } : {}), ...(n(e.border, 0, 5, 0) ? { border: n(e.border, 0, 5, 0), borderColor: col(e.borderColor, '#ffffff') } : {}),
      ...(e.radius != null && e.radius !== '' ? { radius: n(e.radius, 0, 20, 1) } : {}), ...([90, 180, 270].includes(Number(e.rot)) ? { rot: Number(e.rot) } : {}),
      ...(n(e.opacity, 0.1, 1, 1) < 1 ? { opacity: n(e.opacity, 0.1, 1, 1) } : {}), ...(e.secBg ? { secBg: true } : {}), ...(e.remain ? { remain: true } : {}), ...(e.total ? { total: true } : {}),
    })),
  };
}
// 🎨 11 Dec 2026: ready themes (Looks with a concert style, a filter, an effect). Added only when asked, next to the church's
// own Looks; they keep the hall's own font size, margins and box; they never set a background (the church picks it).
const THEMES = [
  { id: 'tema-craciun', name: '🎄 Crăciun', note: 'Grație (Cormorant), crem cald, filtru cald, zăpadă, vignetă', main: { tr: 'kin:gratie', color: '#fff6e8', bgLook: 'cald', bgFx: 'zapada', bgVig: 45, dim: 30, halo: true } },
  { id: 'tema-paste', name: '✝️ Paște', note: 'Catedrală (Cinzel), auriu, lumină de vis, raze de sus', main: { tr: 'kin:catedrala', color: '#ffffff', bgLook: 'vis', bgFx: 'raze', bgVig: 35, dim: 30, halo: true } },
  { id: 'tema-cina', name: '🍷 Cina Domnului', note: 'Editorial (Playfair), liniștit, cald, margini întunecate', main: { tr: 'kin:editorial', color: '#fff1da', bgLook: 'cald', bgFx: '', bgVig: 60, dim: 45, halo: false } },
  { id: 'tema-liniste', name: '🙏 Închinare liniștită', note: 'Clasic, cuvintele se adună din fum, rece, praf de lumină', main: { tr: 'kin:clasic', kinIn: 'fum', color: '#ffffff', bgLook: 'rece', bgFx: 'praf', bgVig: 40, dim: 35, halo: true } },
  { id: 'tema-tineret', name: '⚡ Tineret', note: 'Puls (Montserrat), cinematic, granulație de film', main: { tr: 'kin:puls', color: '#ffffff', bgLook: 'cinematic', bgFx: 'grain', bgVig: 30, dim: 30, halo: false } },
];
// 📺 a Prop with „hideAfter” (the band with the speaker's name) switches itself off after those seconds
const propTimers = new Map();
function propTimer(pr) {
  clearTimeout(propTimers.get(pr.id)); propTimers.delete(pr.id);
  if (pr.on && pr.hideAfter > 0) propTimers.set(pr.id, setTimeout(() => { const p = (db.props || []).find(z => z.id === pr.id); if (p?.on) { p.on = false; save(); broadcast(); } propTimers.delete(pr.id); }, pr.hideAfter * 1000));
}
function applyLook(id) {
  const l = (db.looks || []).find(x => x.id === id); if (!l) return false;
  if (l.main) db.display.main = { ...DISPLAY_DEFAULTS.main, ...l.main };
  if (l.stage) db.display.stage = { ...DISPLAY_DEFAULTS.stage, ...l.stage };
  if (l.background != null) live.background = l.background;
  if (l.props) for (const pr of db.props || []) pr.on = l.props.includes(pr.id);
  if (l.light) {                                     // 💡 11 Dec 2026: a Look (theme) can bring its light scene too, if it was saved with one
    try { if (lights.isScene(l.light)) lights.handle({ type: 'dmxGo', id: l.light }, 'leader'); } catch {}
    live.light = { id: l.light, at: Date.now() };
  }
  db.lookOn = l.id; return true;
}
function cleanDisplay(screen, patch) {
  const d = {}, p = patch || {};
  if (typeof p.font === 'string') d.font = p.font.slice(0, 60).replace(/[^\w\s-]/g, '');
  if (Number.isFinite(+p.size)) d.size = Math.min(16, Math.max(2, +p.size));
  if (/^#[0-9a-f]{6}$/i.test(p.color || '')) d.color = p.color;
  if (/^#[0-9a-f]{6}$/i.test(p.chordColor || '')) d.chordColor = p.chordColor;
  if (['left', 'center', 'right'].includes(p.align)) d.align = p.align;
  if (['top', 'middle', 'bottom'].includes(p.valign)) d.valign = p.valign;
  if (['', 'raze', 'coroana', 'fundal'].includes(p.climaxFx)) d.climaxFx = p.climaxFx;   // 👑 18 Dec 2026: what comes at the last chorus (rays, rays + crown)
  if (typeof p.climaxImg === 'string') d.climaxImg = p.climaxImg.replace(/[\/\\]/g, '').slice(0, 200);   // the picture that comes down (from the media)
  if (Number.isFinite(+p.crownW)) d.crownW = Math.min(80, Math.max(8, Math.round(+p.crownW)));
  if (Number.isFinite(+p.crownY)) d.crownY = Math.min(90, Math.max(20, Math.round(+p.crownY)));
  if ([400, 500, 600, 700, 800].includes(+p.weight)) d.weight = +p.weight;
  for (const k of ['upper', 'shadow', 'next', 'italic', 'labels', 'title', 'clock', 'timer', 'service', 'mirror', 'oneLine', 'chords', 'numbers', 'sameFont', 'velvet', 'bgMove', 'halo', 'smPlain', 'bigOff', 'rulesOff', 'grow', 'orbOff']) if (typeof p[k] === 'boolean') d[k] = p[k];   // mirror: the stage shows the hall screen · velvet: 🟥 the words for a red velvet curtain (kinetic.js)
  if (Number.isFinite(+p.upNext)) d.upNext = Math.min(5, Math.max(0, Math.round(+p.upNext)));        // how many program items the stage shows ahead
  if (Number.isFinite(+p.headSize)) d.headSize = Math.min(8, Math.max(2, +p.headSize));
  if (['cut', 'fade', 'crossfade', 'dissolve'].includes(p.tr) || /^kin(:([A-Z_]{3,30}|clasic|puls|cinema|ecou|lumina|crep|hartie|editorial|colaj|catedrala|gratie|revista|caligrafie|neon|marker|vitraliu))?$/.test(p.tr || '')) d.tr = p.tr;   // kin = 🎬 text animat (kin:PRESET = one style for all) · kin:clasic… = ✨ stilurile de concert (kinetic.js)
  if (['', 'tot', 'centru', 'margini', 'rand', 'masca', 'intindere', 'elastic', 'cascada', 'fum'].includes(p.kinIn)) d.kinIn = p.kinIn;   // ✨ how a concert style's words come in ('' = the style's own way)
  if (p.trDur != null && Number.isFinite(+p.trDur)) d.trDur = Math.round(Math.min(3000, Math.max(0, +p.trDur)));     // …in milliseconds
  if (Number.isFinite(+p.dim)) d.dim = Math.min(90, Math.max(0, +p.dim));
  if (Number.isFinite(+p.bgBlur)) d.bgBlur = Math.min(30, Math.max(0, +p.bgBlur));            // 🌫 the background a bit out of focus
  if (Number.isFinite(+p.bgSat)) d.bgSat = Math.min(200, Math.max(0, +p.bgSat));              // …and its colours (100 = as it is)
  if (Number.isFinite(+p.bgBr)) d.bgBr = Math.min(180, Math.max(20, +p.bgBr));                // 🎨 its light, contrast and hue (9 Dec 2026)
  if (Number.isFinite(+p.bgCon)) d.bgCon = Math.min(200, Math.max(20, +p.bgCon));
  if (Number.isFinite(+p.bgHue)) d.bgHue = Math.min(180, Math.max(-180, Math.round(+p.bgHue)));
  // ✏️ 10 Dec 2026: the stressed words (all) and each word of a slide: { "<index>": { em: 1|0, c: '#hex', s: 0.4–2.5, fx } }
  if (/^#[0-9a-f]{6}$/i.test(p.emColor || '')) d.emColor = p.emColor; else if (p.emColor === null) d.emColor = null;
  if (Number.isFinite(+p.emSize) && +p.emSize > 0) d.emSize = Math.min(2.5, Math.max(.4, +p.emSize));
  if (typeof p.emFont === 'string' && /^[\w \-]{1,60}$/.test(p.emFont)) d.emFont = p.emFont; else if (p.emFont === null) d.emFont = null;
  // 🎨 11 Dec 2026: the operator's look over an animated style (slide editor → Stilul literelor)
  const font = v => typeof v === 'string' && /^[\w \-]{1,60}$/.test(v);
  for (const k of ['kFont', 'smFont', 'bigFont']) if (font(p[k])) d[k] = p[k]; else if (p[k] === null) d[k] = null;
  for (const k of ['kColor', 'smColor']) if (/^#[0-9a-f]{6}$/i.test(p[k] || '')) d[k] = p[k]; else if (p[k] === null) d[k] = null;
  for (const k of ['kWeight', 'emWeight']) if ([100, 200, 300, 400, 500, 600, 700, 800, 900].includes(+p[k])) d[k] = +p[k]; else if (p[k] === null) d[k] = null;
  if (['upper', 'normal'].includes(p.kCase)) d.kCase = p.kCase; else if (p.kCase === null) d.kCase = null;
  if (['none', 'soft', 'strong', 'glow'].includes(p.kShadow)) d.kShadow = p.kShadow; else if (p.kShadow === null) d.kShadow = null;
  if (Number.isFinite(+p.kSpacing) && p.kSpacing !== null && p.kSpacing !== '') d.kSpacing = Math.min(.5, Math.max(-.1, +p.kSpacing)); else if (p.kSpacing === null) d.kSpacing = null;
  for (const k of ['kItalic', 'emItalic', 'smItalic']) if (typeof p[k] === 'boolean') d[k] = p[k]; else if (p[k] === null) d[k] = null;
  if (p.words && typeof p.words === 'object') { const w = {};
    for (const [k, v] of Object.entries(p.words).slice(0, 120)) { if (!/^\d{1,3}$/.test(k) || !v || typeof v !== 'object') continue; const o = {};
      if (v.em === 1 || v.em === 0) o.em = v.em; if (/^#[0-9a-f]{6}$/i.test(v.c || '')) o.c = v.c; if (Number.isFinite(+v.s) && +v.s > 0) o.s = Math.min(2.5, Math.max(.4, +v.s));
      if (['glow', 'line', 'stroke'].includes(v.fx)) o.fx = v.fx;
      if (typeof v.f === 'string' && /^[\w \-]{1,60}$/.test(v.f)) o.f = v.f; if (v.b === 1) o.b = 1; if (v.i === 1) o.i = 1;   // font, bold, italic of the word
      if (Object.keys(o).length) w[k] = o; }
    if (Object.keys(w).length) d.words = w; }
  // 🎨 11 Dec 2026: a ready filter, a vignette, an effect over the background (all off unless chosen)
  if (['', 'cald', 'cinematic', 'rece', 'albnegru', 'sepia', 'duo', 'vis'].includes(p.bgLook)) d.bgLook = p.bgLook;
  if (/^#[0-9a-f]{6}$/i.test(p.bgDuo || '')) d.bgDuo = p.bgDuo;
  if (Number.isFinite(+p.bgVig)) d.bgVig = Math.min(100, Math.max(0, Math.round(+p.bgVig)));
  if (['', 'praf', 'zapada', 'grain', 'lumina', 'raze'].includes(p.bgFx)) d.bgFx = p.bgFx;
  if (Number.isFinite(+p.bgFade)) d.bgFade = Math.min(3000, Math.max(0, Math.round(+p.bgFade)));   // one background into the next: 0 = a cut
  if (p.mask === null) d.mask = null;                                                          // ⬛ black edges (a projector wider than the wall)
  else if (p.mask && ['t', 'r', 'b', 'l'].every(k => Number.isFinite(+p.mask[k]))) d.mask = Object.fromEntries(['t', 'r', 'b', 'l'].map(k => [k, Math.min(45, Math.max(0, +p.mask[k]))]));
  if (Number.isFinite(+p.lineHeight)) d.lineHeight = Math.min(2.2, Math.max(0.8, +p.lineHeight));
  if (Number.isFinite(+p.nextSize)) d.nextSize = Math.min(10, Math.max(1.5, +p.nextSize));
  if (/^#[0-9a-f]{6}$/i.test(p.nextColor || '')) d.nextColor = p.nextColor;
  if (Number.isFinite(+p.nextShare)) d.nextShare = Math.min(55, Math.max(10, +p.nextShare));
  // text area on the screen, in % of width/height (null = whole screen with margins)
  if (p.box === null) d.box = null;
  else if (p.box && ['x', 'y', 'w', 'h'].every(k => Number.isFinite(+p.box[k]))) {
    const c = v => Math.round(Math.min(100, Math.max(0, +v)) * 10) / 10;
    const x = c(p.box.x), y = c(p.box.y);
    d.box = { x, y, w: Math.max(5, Math.min(100 - x, c(p.box.w))), h: Math.max(5, Math.min(100 - y, c(p.box.h))) };
  }
  return d;
}

/** ✍️ 18 Dec 2026: the letters of a text layer with their own look (public/layers.js RUN_KEYS): only known keys, in range.
 *  null = no runs (the layer keeps its plain text). */
function cleanRuns(list) {
  if (!Array.isArray(list) || !list.length) return null;
  const hex = v => /^#[0-9a-f]{6}$/i.test(v || '') ? v : '', num = (v, a, b) => Math.min(b, Math.max(a, Math.round(+v * 100) / 100));
  let left = 2000; const out = [];
  for (const r of list.slice(0, 400)) {
    const t = String(r?.t ?? '').slice(0, left); if (!t) continue; left -= t.length;
    const o = { t };
    if (r.f) { const f = String(r.f).slice(0, 60).replace(/[^\w\s-]/g, ''); if (f) o.f = f; }
    if (Number.isFinite(+r.s) && +r.s > 0 && +r.s !== 1) o.s = num(r.s, 0.2, 5);
    if (hex(r.c)) o.c = hex(r.c);
    if ([100, 200, 300, 400, 500, 600, 700, 800, 900].includes(+r.w)) o.w = +r.w;
    if (r.i) o.i = 1; if (r.u) o.u = 1;
    if (Number.isFinite(+r.ls) && r.ls !== '' && r.ls !== null) o.ls = num(r.ls, -0.3, 2);
    out.push(o);
  }
  return out.some(r => Object.keys(r).length > 1) ? out : null;
}
/** 🧱 Layers of a slide or a Prop (public/layers.js draws them): only known keys, numbers in range, media by file name. */
function cleanLayers(list) {
  const hex = v => /^#[0-9a-f]{6}$/i.test(v || '') ? v : '', num = (v, a, b, d) => Number.isFinite(+v) ? Math.min(b, Math.max(a, Math.round(+v * 100) / 100)) : d;
  return (Array.isArray(list) ? list : []).slice(0, 40).filter(l => ['text', 'image', 'video', 'shape'].includes(l?.type)).map(l => {
    const o = { id: String(l.id || crypto.randomUUID()).replace(/[^\w-]/g, '').slice(0, 40) || crypto.randomUUID().slice(0, 8), type: l.type, name: String(l.name || '').slice(0, 40),
      x: num(l.x, -100, 100, 0), y: num(l.y, -100, 100, 0), w: num(l.w, 1, 200, 30), h: num(l.h, 1, 200, 20), opacity: num(l.opacity, 0, 1, 1),
      hidden: !!l.hidden, locked: !!l.locked, under: !!l.under, anim: ['none', 'fade', 'rise', 'zoom', 'left', 'right', 'down', 'blur', 'type', 'wipe', 'grow', 'mask'].includes(l.anim) ? l.anim : 'none', ...(+l.delay > 0 ? { delay: num(l.delay, 0, 4000, 0) } : {}),
      bg: hex(l.bg), bgAlpha: num(l.bgAlpha, 0, 1, 1), radius: num(l.radius, 0, 50, 0), border: hex(l.border), borderW: num(l.borderW, 0, 5, 0),
      ...(hex(l.grad) ? { grad: hex(l.grad), gradAngle: num(l.gradAngle, 0, 360, 180) } : {}), ...(l.blur ? { blur: num(l.blur, 0, 10, 0) } : {}),
      ...(+l.rot ? { rot: num(l.rot, -180, 180, 0) } : {}) };   // ⟲ 18 Dec 2026: rotated like in Canva
    if (l.type === 'text') Object.assign(o, { text: String(l.text || '').slice(0, 2000), font: String(l.font || 'Inter').slice(0, 60).replace(/[^\w\s-]/g, ''),
      size: num(l.size, 0.5, 40, 6), color: hex(l.color) || '#ffffff', weight: [400, 500, 600, 700, 800].includes(+l.weight) ? +l.weight : 700,
      align: ['left', 'center', 'right'].includes(l.align) ? l.align : 'center', valign: ['top', 'middle', 'bottom'].includes(l.valign) ? l.valign : 'middle',
      italic: !!l.italic, upper: !!l.upper, shadow: !!l.shadow, lineHeight: num(l.lineHeight, 0.7, 3, 1.25),
      ...(hex(l.stroke) && +l.strokeW > 0 ? { stroke: hex(l.stroke), strokeW: num(l.strokeW, 0, 2, 0.2) } : {}), ...(l.ticker ? { ticker: true, tickSpeed: num(l.tickSpeed, 2, 60, 12) } : {}),
      ...(+l.ls ? { ls: num(l.ls, -0.3, 2, 0) } : {}), ...(cleanRuns(l.rich) ? { rich: cleanRuns(l.rich) } : {}) });
    if (o.rich) o.text = o.rich.map(r => r.t).join('');
    if (l.type === 'image' || l.type === 'video') Object.assign(o, { src: path.basename(String(l.src || '')).slice(0, 200), fit: l.fit === 'cover' ? 'cover' : 'contain' });
    if (l.type === 'shape') o.shape = l.shape === 'ellipse' ? 'ellipse' : 'rect';
    return o;
  });
}
/** slide numbers after one slide is removed (d = -1) or copied (d = +1): per-slide looks and layers follow their slide */
// the backgrounds put on one slide ('s:N') follow the slide when slides are removed, repeated, pasted or moved
function bgSlides(it, fn) {
  if (!it?.slideBgs) return; const one = {}, rest = {};
  for (const [k, v] of Object.entries(it.slideBgs)) { const m = /^s:(\d+)$/.exec(k); if (m) one[m[1]] = v; else rest[k] = v; }
  if (!Object.keys(one).length) return;
  const out = fn(one) || {}; for (const [i, v] of Object.entries(out)) rest['s:' + i] = v;
  it.slideBgs = rest; if (!Object.keys(rest).length) delete it.slideBgs;
}
function shiftSlides(obj, slide, d) {
  if (!obj) return obj; const out = {};
  for (const [i, v] of Object.entries(obj)) { if (d < 0 && +i === slide) continue; out[+i > slide ? +i + d : i] = v; }
  if (d > 0 && obj[slide] !== undefined) out[slide + 1] = structuredClone(obj[slide]);
  return out;
}

// --- Live state (what is on the screens right now) ---------------------------
const live = { item: -1, slide: 0, blank: false, pre: false, cue: null,   // pre: the empty slide before a song · cue: only on the stage
  logo: false, background: '', message: '', since: 0, bible: null,
  noText: false,             // "Fără text": the words go away, the background stays
  messageTo: 'both',         // the message bar: on the audience screen, the stage, or both
  audio: { cmd: '', at: 0, list: [], i: 0, vol: 0.8, loop: true },   // 🎵 music before / after the service (one computer plays it)
  test: '',                  // 🎯 a test pattern on the screens (to set up a projector): '' / 'grid' / 'colors'
  timers: {},                // ⏱ the named timers that run now: { id: { start, end, stop } }
  countdown: null,           // { to: ms, label, screens, bg } — "Începem în 4:59" on the screens, on its own background
  serviceStart: 0,           // the service timer: starts when the first item of the program goes live
  video: filmNone(false) };   // ⏯ the clock of the film on the screens (public/film.js); no film yet: play / pause / from the start / sound
let liveId = null;                                   // the timer on stage restarts when another program item goes live
function trackSince() {
  const id = live.item === -2 ? 'bible' : db.setlist[live.item]?.id || null;
  if (id !== liveId) { liveId = id; live.since = id ? Date.now() : 0; if (id && !live.serviceStart && live.item >= 0) live.serviceStart = Date.now(); }
}

// --- Bible: versions on disk, loaded when first used ----------------------------
const bibleCache = new Map();
function bibleList() {
  const out = [];
  for (const dir of BIBLE_DIRS) {
    let files = []; try { files = fs.readdirSync(dir).filter(f => f.endsWith('.json')); } catch {}
    for (const f of files) {
      const id = f.slice(0, -5); if (out.some(b => b.id === id)) continue;
      const b = bible(id); if (b) out.push({ id, name: b.name, short: b.short, lang: b.lang, imported: dir !== BIBLE_DIRS[0] });
    }
  }
  return out.sort((a, b) => (a.lang === 'ro' ? 0 : 1) - (b.lang === 'ro' ? 0 : 1) || a.short.localeCompare(b.short));
}
function bible(id) {
  id = String(id || '').toLowerCase().replace(/[^a-z0-9_-]/g, ''); if (!id) return null;
  if (!bibleCache.has(id)) {
    let b = null;
    for (const dir of BIBLE_DIRS) { try { b = JSON.parse(fs.readFileSync(path.join(dir, id + '.json'), 'utf8')); break; } catch {} }
    if (b && !(Array.isArray(b.books) && b.books.length === 66)) b = null;
    bibleCache.set(id, b);
  }
  return bibleCache.get(id);
}
/** Slides for a passage: one verse per slide, a second version under it when chosen. ref = { book, chapter, from, to }, versions = [id, id?] */
function bibleSlides(ref, versions) {
  if (!ref) return [];
  const [a, b] = (versions || []).map(bible);
  const main = a || bible('vdc'); if (!main) return [];
  const out = [];
  for (const part of refParts(ref, c => main.books[ref.book]?.[c - 1]?.length || 0)) {    // one chapter, or several (Ioan 3:16-4:3)
    const verses = main.books[ref.book][part.chapter - 1];
    for (let v = part.from; v <= part.to; v++) {
      const r = { book: ref.book, chapter: part.chapter, from: v, to: v };
      out.push({ label: formatRef(r, main.lang), lines: [verses[v - 1] || ''], bible: main.short, verse: v, chapter: part.chapter,
        ...(b ? { second: { lines: [b.books[ref.book]?.[part.chapter - 1]?.[v - 1] || ''], label: formatRef(r, b.lang), bible: b.short } } : {}) });
    }
  }
  return out;
}
function cleanRef(r) {
  if (!r) return null;
  const book = Math.round(+r.book), chapter = Math.round(+r.chapter);
  if (!(book >= 0 && book < 66 && chapter >= 1 && chapter <= 150)) return null;
  const from = Math.max(0, Math.round(+r.from || 0)), toChapter = Math.round(+r.toChapter || 0);
  if (toChapter > chapter && toChapter <= 150) return { book, chapter, from, toChapter: Math.min(toChapter, chapter + 9), to: Math.max(0, Math.round(+r.to || 0)) };
  return { book, chapter, from, to: Math.max(from, Math.round(+r.to || from)) };
}
const cleanVersions = v => (Array.isArray(v) ? v : []).slice(0, 2).map(x => String(x).toLowerCase().replace(/[^a-z0-9_-]/g, '')).filter(x => x && bible(x));

function slidesFor(index) {
  if (index === -2) return live.bible ? bibleSlides(live.bible.ref, live.bible.versions) : [];   // a passage shown straight from the Bible tab
  const it = db.setlist[index];
  if (it?.kind === 'bible') return bibleSlides(it.ref, it.versions);
  if (it && it.kind !== 'song' && it.slides?.length) return it.slides.map((src, i) => ({ label: '', lines: [], ...webSlide(String(src)),
    ...(it.transitions?.[i] ? { transition: it.transitions[i] } : {}), ...(it.advance?.[i] ? { advance: it.advance[i] } : {}),
    ...(it.slideNotes?.[i] ? { notes: it.slideNotes[i] } : {}) }));   // PDF / PowerPoint pages, pictures, videos (📝 with the speaker notes)
  if (it && it.kind !== 'song' && it.texts?.length) return it.texts.map((t, i) => ({ label: t.label || '', lines: t.lines,     // 📝 a presentation as words (editable)
    ...(it.slideNotes?.[i] ? { notes: it.slideNotes[i] } : {}) }));
  if (!it || it.kind !== 'song') return [];
  const song = db.songs.find(s => s.id === it.songId);
  if (!song) return [];
  const orig = core.originalKey(song.key, song.body);       // songs without a saved key still change key
  const steps = it.key && orig ? core.keyDistance(orig, it.key) : 0;
  const body = core.transpose(song.body, steps, core.prefersFlats(it.key || orig || 'C'));
  const parsed = core.parseSong(body), sections = core.arrange(parsed, it.arrangement || song.arrangement), max = it.maxLines || db.linesDefault || 4;
  const slides = core.toSlides(sections, max);
  for (const [k, t] of Object.entries(it.slideText || {})) {   // ✏️ 11 Dec 2026: a slide edited on its own (a chorus shown twice: only this one)
    const i = +k; if (slides[i] && typeof t === 'string') slides[i] = { ...slides[i], lines: t ? core.transpose(t, steps, core.prefersFlats(it.key || orig || 'C')).split('\n') : [] };   // '' = an empty slide
  }
  return it.bilingual && song.en ? withEnglish(slides, sections, max, song.en, parsed) : slides;
}

/** 🌐 Bilingual: under each slide, the English lines of the same section (Verse 1 under Verse 1, Chorus under Chorus);
 *  when a section is cut in several slides, the same share of the English goes on each. */
function withEnglish(slides, sections, max, enBody, parsed = sections) {
  const al = core.alignEnglish(parsed, enBody);              // the English of every block as written (core: by name, by turn)
  const out = []; let n = 0;
  for (const sec of sections) {
    const parts = Math.max(1, Math.ceil(sec.lines.length / max)), e = al[parsed.indexOf(sec)] || [];
    for (let p = 0; p < parts; p++, n++) {
      const sl = slides[n]; if (!sl) break;
      const L = e.length, lines = e.slice(Math.round(p * L / parts), Math.round((p + 1) * L / parts));
      out.push(lines.length ? { ...sl, second: { lines, label: '', bible: '' } } : sl);
    }
  }
  return out.concat(slides.slice(n));
}

/** Which section of the song (and which lines of it) a slide comes from — same split as toSlides. */
function slideSource(it, song, slide) {
  const parsed = core.parseSong(song.body);
  const sections = core.arrange(parsed, it.arrangement || song.arrangement);
  const max = it.maxLines || db.linesDefault || 4;
  let n = 0;
  for (const [pos, sec] of sections.entries()) {
    const parts = Math.max(1, Math.ceil(sec.lines.length / max)), size = Math.ceil(sec.lines.length / parts);
    for (let i = 0; i < sec.lines.length; i += size) {
      if (n === Number(slide)) return { sec, from: i, to: Math.min(i + size, sec.lines.length), parsed, k: parsed.indexOf(sec), pos };
      n++;
    }
  }
  return null;
}

/**
 * Split the section a slide belongs to so the slide is a section of its own (for its own tag, or to repeat just it).
 * Every arrangement that uses the song is renumbered so nothing goes missing. Returns the new section number of the slide.
 */
function splitAtSlide(song, hit, label) {
  const n = 1 + (hit.from > 0 ? 1 : 0) + (hit.to < hit.sec.lines.length ? 1 : 0);
  const body = core.setSlideLabel(song.body, hit.sec.lines, hit.from, hit.to, label, hit.sec.label, core.occurrenceOf(hit.parsed, hit.k));
  if (body === song.body) return null;
  if (n > 1) {
    const fix = x => { if (x && x.arrangement?.length) x.arrangement = core.expandArrangement(core.arrangementIndexes(hit.parsed, x.arrangement), hit.k, n); };
    fix(song);
    for (const [name, value] of Object.entries(song.arrangements || {})) { const x = { arrangement: value }; fix(x); song.arrangements[name] = x.arrangement; }   // the saved orders too (18 Dec 2026)
    for (const it of db.setlist) if (it.songId === song.id) fix(it);
    for (const svc of db.plan?.services || []) for (const it of svc.items) if (it.songId === song.id) fix(it);
  }
  song.body = body; song.updatedAt = new Date().toISOString();
  return hit.k + (hit.from > 0 ? 1 : 0);
}

function applyItemBackground(index) {
  const it = db.setlist[index];
  if (it && it.background) live.background = it.background;
}

/** Add songs from an importer (FreeShow etc.). Skips titles already in the library. */
export function addSongs(list) {
  const have = new Set(db.songs.map(s => s.title.toLowerCase()));
  let added = 0;
  for (const s of list) {
    if (!s || !s.title || !s.body || have.has(s.title.toLowerCase())) continue;
    const body = core.normalizeImported(s.body), order = s.arrangement ? null : core.autoArrangement(body);
    db.songs.push({ id: crypto.randomUUID(), ...s, body, ...(order ? { arrangement: order } : {}), createdAt: new Date().toISOString() });
    have.add(s.title.toLowerCase()); added++;
  }
  if (added) { save(); broadcast(); }
  return added;
}

export { core, extractLyrics };

/** With the standard names on (Verse / Chorus / Bridge, like ProPresenter), every song that comes in is written with them. */
const stdBody = b => (db.labelStd === 'en' ? core.standardizeLabels(b) : b);
// 📚 The library on the NAS (src/naslib.js): songs + backgrounds / motions, the same on every computer of the church.
// `db.songsGone` remembers what was deleted or merged here (id → when, and into which song), so it does not come back.
db.songsGone ||= {};
const markGone = (ids, into) => { const at = new Date().toISOString(); for (const id of ids) db.songsGone[id] = into ? { at, into } : { at }; };
const nasLib = { running: false, step: '', done: 0, total: 0, error: '', last: null };
const bgNames = () => { try { return fs.readdirSync(MEDIA_DIR).filter(f => TYPES[path.extname(f).toLowerCase()] && /\.(jpe?g|png|webp|gif|mp4|webm|mov|viu)$/i.test(f) && !f.startsWith('.') && !f.startsWith('pres-') && !f.startsWith('logo-echipa-') && !f.startsWith('colecta-qr')); } catch { return []; } };
async function syncNasLibrary({ auto = false } = {}) {
  const dir = db.security?.libraryDir;
  if (!dir || nasLib.running) return nasLib;
  Object.assign(nasLib, { running: true, step: 'Cântările', done: 0, total: 0, error: '' });
  try {
    const err = nasReady(dir); if (err) throw new Error(err);
    const remote = readNas(dir);
    const lists = [db.setlist, ...(db.plan?.services || []).map(v => v.items)];
    for (const c of Object.values(db.churchData || {})) { lists.push(c.setlist); for (const v of c.plan?.services || []) lists.push(v.items); }
    const used = new Set(); for (const l of lists) for (const it of l || []) if (it.songId) used.add(it.songId);
    const hold = new Set(auto ? (db.setlist || []).map(it => it.songId).filter(Boolean) : []);   // by itself, never what is in the open program
    const ro = !!db.security.libraryReadOnly;       // another church with a stick: it takes, never writes back, never deletes
    const r = mergeLibrary({ songs: db.songs, gone: db.songsGone }, remote, { used, hold, receiveOnly: ro });
    if (r.removed.length || r.updated) { try { libraryBackup(); } catch {} }
    if (r.removed.length) {
      const bin = path.join(DATA_DIR, 'cos'); fs.mkdirSync(bin, { recursive: true });
      fs.writeFileSync(path.join(bin, `scoase-dupa-nas-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`), JSON.stringify(r.removed.map(x => ({ ...x.song, mergedInto: x.into || undefined })), null, 2));
      const into = new Map(r.removed.filter(x => x.into).map(x => [x.song.id, x.into])), byId = new Map(r.songs.map(x => [x.id, x]));
      for (const l of lists) for (const it of l || []) { const to = into.get(it.songId); if (!to) continue; it.songId = to;
        if (it.arrangement?.length) { const secs = core.parseSong(byId.get(to)?.body || ''), names = new Set(secs.map(c => c.label.toLowerCase()));
          if (!it.arrangement.every(a => (/^#\d+$/.test(a) ? +a.slice(1) < secs.length : names.has(String(a).toLowerCase())))) delete it.arrangement; } }
    }
    db.songs = r.songs; db.songsGone = r.gone;
    // the same song can come from another computer under another id (each imported ProPresenter on its own): one is kept
    if (r.added && autoPrepOn() && !ro) { try { mergeDuplicates({ auto }); } catch (e) { logError('dubluri după NAS', e); } }
    db.mediaFolders = { ...(remote.mediaFolders || {}), ...(db.mediaFolders || {}) };
    save(); if (r.added || r.updated || r.removed.length) broadcast();
    if (!ro) writeNas(dir, { songs: db.songs.map(({ before, ...x }) => x), gone: db.songsGone, mediaFolders: db.mediaFolders });
    // the backgrounds and motions: what is missing on either side, one file at a time (the program stays quick)
    const nm = path.join(dir, 'media'); if (!ro) fs.mkdirSync(nm, { recursive: true });
    const plan = mediaPlan(MEDIA_DIR, nm, bgNames()); if (ro) plan.up = [];
    const need = plan.down.reduce((n, f) => n + f.size, 0), free = await fs.promises.statfs(MEDIA_DIR).then(x => x.bavail * x.bsize).catch(() => Infinity);
    const down = need + 2e9 < free ? plan.down : [];
    Object.assign(nasLib, { step: 'Fundalurile și motion-urile', total: plan.up.length + down.length, done: 0 });
    let up = 0, got = 0; const bad = [];
    for (const [list, from, to, dn] of [[plan.up, MEDIA_DIR, nm, false], [down, nm, MEDIA_DIR, true]]) for (const f of list) {
      try { const tmp = path.join(to, '.' + f.name + '.part'); await fs.promises.copyFile(path.join(from, f.name), tmp); await fs.promises.rename(tmp, path.join(to, f.name)); dn ? got++ : up++; }
      catch (e) { bad.push(f.name); }
      nasLib.done++;
    }
    nasLib.last = { at: new Date().toISOString(), added: r.added, updated: r.updated, removed: r.removed.length, sent: r.sent, songs: db.songs.length, mediaUp: up, mediaDown: got,
      note: [down.length < plan.down.length ? 'Nu e destul loc pe acest calculator pentru toate fundalurile de pe NAS.' : '', bad.length ? `${bad.length} fișiere nu s-au putut copia.` : ''].filter(Boolean).join(' ') };
    if (got) broadcast();
    console.log(`📚 NAS: +${r.added} cântări, ${r.updated} mai noi, ${r.removed.length} scoase, ${r.sent} trimise; fundaluri ↑${up} ↓${got}`);
  } catch (e) { nasLib.error = e.message || String(e); logError('biblioteca de pe NAS', e); }
  nasLib.running = false; nasLib.step = '';
  return nasLib;
}
// 💾 A stick for another church: the songs (without tracks and Planning Center ids, as in the install package) and
// only the background folders chosen here. That church points „Biblioteca pe NAS” at the stick with „doar primește”.
async function exportForChurches(dir, folders) {
  if (nasLib.running) return;
  Object.assign(nasLib, { running: true, step: 'Stick pentru alte biserici', done: 0, total: 0, error: '' });
  try {
    const err = nasReady(dir); if (err) throw new Error(err.replace('de pe NAS', 'ales').replace('E NAS-ul conectat pe acest calculator?', 'E stick-ul băgat?'));
    const want = new Set(folders), mf = db.mediaFolders || {};
    const names = bgNames().filter(n => want.has(mf[n] || ''));                // '' = the backgrounds outside any folder
    const songs = db.songs.map(x => Object.fromEntries(SHARE_SONG_KEYS.filter(k => x[k] != null).map(k => [k, x[k]])));
    writeNas(dir, { songs, gone: {}, mediaFolders: Object.fromEntries(names.filter(n => mf[n]).map(n => [n, mf[n]])) });
    const to = path.join(dir, 'media'); fs.mkdirSync(to, { recursive: true });
    const plan = mediaPlan(MEDIA_DIR, to, names); nasLib.total = plan.up.length; let n = 0; const bad = [];
    for (const f of plan.up) { try { const tmp = path.join(to, '.' + f.name + '.part'); await fs.promises.copyFile(path.join(MEDIA_DIR, f.name), tmp); await fs.promises.rename(tmp, path.join(to, f.name)); n++; } catch { bad.push(f.name); } nasLib.done++; }
    nasLib.last = { at: new Date().toISOString(), export: dir, songs: songs.length, mediaUp: n, media: names.length, note: bad.length ? `${bad.length} fișiere nu s-au putut copia (e destul loc pe stick?).` : '' };
  } catch (e) { nasLib.error = e.message || String(e); logError('stick pentru alte biserici', e); }
  nasLib.running = false; nasLib.step = '';
}
// 🪄 every song is prepared the same way when it enters the library (import, written in the Editor) and, for the songs
// that were there before, once in the background: labels from the marks of lyric sites, chords in their place and on
// every verse, no "/: :/", capital letter on every line. Menu Editare → „Pregătește singur cântările” turns it off.
const PREP_V = 1, autoPrepOn = () => db.autoPrep !== false;
const prepBody = b => { const n = stdBody(core.normalizeImported(String(b || ''))); return autoPrepOn() ? core.capLines(n) : n; };
// Program moments written as "songs" (a title like „ACT 2 dialog și predică” and one made-up word as lyrics, only so they
// could be put in the program) do not belong in the library: they go to the bin (Documents/Betleem/cos), never those
// used in a program, never anything imported, never a song whose one word is its title („Aleluia”).
function notASong(song) {
  if (song.source || song.stems?.length || song.en) return false;
  const words = core.parseSong(String(song.body || '')).flatMap(c => c.lines).map(l => core.stripChords(l)).join(' ').trim().split(/\s+/).filter(Boolean);
  return words.length <= 1 && !(words[0] && String(song.title || '').toLowerCase().includes(words[0].toLowerCase()));
}
function binNotSongs() {
  const used = new Set(), mark = items => { for (const it of items || []) if (it.songId) used.add(it.songId); };
  mark(db.setlist); for (const sv of db.plan?.services || []) mark(sv.items);
  for (const c of Object.values(db.churchData || {})) { mark(c.setlist); for (const sv of c.plan?.services || []) mark(sv.items); }
  const out = (db.songs || []).filter(x => !used.has(x.id) && notASong(x));
  if (!out.length) return 0;
  try {
    const dir = path.join(DATA_DIR, 'cos'); fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `momente-scoase-din-biblioteca-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`), JSON.stringify(out, null, 2));
  } catch { return 0; }                                // no copy in the bin = nothing is taken out
  const ids = new Set(out.map(x => x.id)); db.songs = db.songs.filter(x => !ids.has(x.id)); markGone(ids); save();
  console.log(`🪄 biblioteca: ${out.length} momente care nu erau cântări, mutate în coș`);
  return out.length;
}
// 👯 The same song saved several times under other titles (ProPresenter + FreeShow + Planning Center + written by hand):
// found by the words (core.similarSongs, 85% of the longer one), one is kept and the programs point at it. Kept, in
// order: the one from Planning Center, the one used in programs, with tracks, with chords, the fullest. The others go to
// the bin (Documents/Betleem/cos) after a copy of the whole library. `auto`: the pass in the background, once per
// computer, which leaves alone anything in the open program.
function mergeDuplicates({ auto = false } = {}) {
  const songs = db.songs || [], pairs = core.similarSongs(songs.map(x => x.body), 0.85);
  if (!pairs.length) return { groups: 0, removed: 0 };
  const lists = [db.setlist, ...(db.plan?.services || []).map(v => v.items)];
  for (const c of Object.values(db.churchData || {})) { lists.push(c.setlist); for (const v of c.plan?.services || []) lists.push(v.items); }
  const used = new Map(); for (const l of lists) for (const it of l || []) if (it.songId) used.set(it.songId, (used.get(it.songId) || 0) + 1);
  const open = new Set((db.setlist || []).map(it => it.songId).filter(Boolean));
  const par = songs.map((_, i) => i), find = i => (par[i] === i ? i : (par[i] = find(par[i]))), sim = new Map();
  for (const [i, j, r] of pairs) { par[find(i)] = find(j); sim.set(i + ':' + j, r); }
  const groups = new Map(); songs.forEach((_, i) => { const r = find(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); });
  const hasCh = x => /\[[A-H]/.test(x.body || '');
  const score = x => (x.pcoId || x.source === 'planningcenter' ? 1000 : 0) + (used.has(x.id) ? 100 : 0) + (x.stems?.length ? 60 : 0) + (hasCh(x) ? 10 : 0) + (x.en ? 5 : 0) + Math.min(60, core.lyricLines(x.body).size) / 100;
  const out = [], into = new Map(); let n = 0;
  for (const g of groups.values()) {
    if (g.length < 2 || (auto && g.some(i => open.has(songs[i].id)))) continue;
    const k = [...g].sort((a, b) => score(songs[b]) - score(songs[a]))[0], keep = songs[k]; let did = false;
    for (const i of g) {
      if (i === k) continue; const x = songs[i];
      if (!((sim.get(Math.min(i, k) + ':' + Math.max(i, k)) || 0) >= 0.85)) continue;   // alike to another of the group, not to the kept one
      if ((x.stems?.length || x.cues?.length) && !keep.stems?.length) continue;        // its tracks are tied to its own slides: it stays
      if (x.pcoId && keep.pcoId && x.pcoId !== keep.pcoId) continue;                    // two different songs in Planning Center
      if (!hasCh(keep) && hasCh(x)) { try { const r = core.applyChords(keep.body, x.body); if (r.chords > 0 && r.match >= 0.8) keep.body = r.body; } catch {} }
      keep.tags = [...new Set([...(keep.tags || []), ...(x.tags || [])])].slice(0, 12); if (!keep.tags.length) delete keep.tags;
      for (const f of ['key', 'bpm', 'ccli', 'author', 'en', 'enTitle', 'enSource']) if (!keep[f] && x[f]) keep[f] = x[f];
      into.set(x.id, keep.id); out.push({ ...x, mergedInto: keep.id, mergedIntoTitle: keep.title }); did = true;
    }
    if (did) { keep.updatedAt = new Date().toISOString(); n++; }
  }
  if (!out.length) return { groups: 0, removed: 0 };
  try {
    libraryBackup();
    const dir = path.join(DATA_DIR, 'cos'); fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `dubluri-unite-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`), JSON.stringify(out, null, 2));
  } catch { return { groups: 0, removed: 0, error: 'Nu am putut face copia, deci nu am unit nimic.' }; }
  const byId = new Map(songs.map(x => [x.id, x]));
  for (const l of lists) for (const it of l || []) {
    const to = into.get(it.songId); if (!to) continue;
    it.songId = to;
    if (it.arrangement?.length) {                    // an order written for the other copy stays only if the kept one has the same sections
      const secs = core.parseSong(byId.get(to).body), names = new Set(secs.map(c => c.label.toLowerCase()));
      if (!it.arrangement.every(a => (/^#\d+$/.test(a) ? +a.slice(1) < secs.length : names.has(String(a).toLowerCase())))) delete it.arrangement;
    }
  }
  db.songs = songs.filter(x => !into.has(x.id)); for (const [id, to] of into) markGone([id], to); save();
  console.log(`👯 biblioteca: ${out.length} dubluri unite în ${n} cântări`);
  return { groups: n, removed: out.length };
}
// Every order of a song: its own, its named ones and the ones of the programs it is in (all churches). `fn` gives the new order.
function eachOrder(song, fn, skip = null) {
  const num = o => Array.isArray(o) && o.some(t => /^#\d+$/.test(t));
  if (num(song.arrangement)) song.arrangement = fn(song.arrangement);
  for (const k of Object.keys(song.arrangements || {})) if (num(song.arrangements[k])) song.arrangements[k] = fn(song.arrangements[k]);
  const lists = [db.setlist, ...(db.plan?.services || []).map(v => v.items)];
  for (const c of Object.values(db.churchData || {})) { lists.push(c.setlist); for (const v of c.plan?.services || []) lists.push(v.items); }
  for (const l of lists) for (const it of l || []) if (it !== skip && it.songId === song.id && num(it.arrangement)) it.arrangement = fn(it.arrangement);
}
// 🧩 once: orders that lost the second half of a verse or chorus (cut in two by a blank line after the order was made)
function healOrders() {
  const onScreen = db.setlist?.[live.item]; let n = 0;
  for (const song of db.songs || []) { let secs; try { secs = core.parseSong(song.body); } catch { continue; }
    eachOrder(song, o => { const h = core.healArrangement(o, secs); if (h.length !== o.length) n++; return h; }, onScreen); }
  if (n) console.log(`🧩 ${n} ordini de cântări și-au primit înapoi slide-urile lipsă`);
  return n;
}
function prepLibrary() {
  if (!autoPrepOn()) return 0;
  const busy = new Set((db.setlist || []).filter(i => i.kind === 'song').map(i => i.songId));   // what is in today's program is never touched
  binNotSongs();
  if (db.arrFixV !== 1) { try { healOrders(); db.arrFixV = 1; save(); broadcast(); } catch (e) { console.log('🧩 ordini: ' + (e.message || e)); } }
  if (db.dupMergeV !== 1) { try { mergeDuplicates({ auto: true }); db.dupMergeV = 1; save(); broadcast(); } catch (e) { console.log('👯 dubluri: ' + (e.message || e)); } }
  const todo = (db.songs || []).filter(x => x.prepV !== PREP_V && !busy.has(x.id));
  const names = x => x.map(c => c.label).join('\n'), sizes = x => x.map(c => c.lines.length).join(',');
  let changed = 0;
  for (const song of todo) {
    try {
      const body = prepBody(song.body), a = core.parseSong(song.body), b = core.parseSong(body);
      // only when the sections stay the same (programs and orders point at them); with slide cues, the lines too
      const ok = names(a) === names(b) && (!(song.cues?.length || song.guide?.length) || sizes(a) === sizes(b));
      if (ok && body !== song.body) { if (!changed) { try { libraryBackup(); } catch {} } song.body = body; song.updatedAt = new Date().toISOString(); changed++; }
    } catch {}
    song.prepV = PREP_V;
  }
  if (todo.length) save();
  if (changed) console.log(`🪄 biblioteca: ${changed} cântări pregătite singur`);
  return changed;
}
const stdOrder = a => (db.labelStd === 'en' && Array.isArray(a) ? a.map(x => (/^#\d+$/.test(x) ? x : core.standardLabel(x))) : a);

function snapshot() {
  const open = k => [...sessions.values()].some(s => s.screen === k);
  return {
    screensOpen: { main: open('main'), stage: open('stage') },
    stageOff: !!db.stageOff,
    stageLayouts: db.stageLayouts || [], stageLayoutOn: db.stageLayoutOn || null,
    audioRoutes: db.audioRoutes || {},                              // 🎛 R4b: the church's routing, one preset per sound card
    screens: db.screens || [], screenOnIds: Object.keys(db.screenOn || {}), messages: db.messages || [], timers: db.timers || [],   // 💬 saved messages, ⏱ named timers                                     // 🖥 more screens: hol, stream (OBS), another room
    macros: db.macros || [], macroRun: macroState,
    proApi: { on: !!db.proApi?.on, port: db.proApi?.port || 50001, ok: proApi.ok, error: proApi.error, addrs: db.proApi?.on ? Object.values(os.networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal).map(i => i.address) : [] },   // 🎛 Companion / Stream Deck                  // ⚡ Comenzi: the buttons, and the one running now   // 🧩 the stage arranged as the church wants                                        // 🖥 „Nu folosesc ecranul de scenă”
    stageRoom: stageRoom(),                                         // false = no monitor of its own for the stage: it is not opened by itself
    screenSize: Object.fromEntries([...sessions.values()].filter(s => s.screen && s.size).map(s => [s.screen, s.size])),   // what the screen window really shows
    linesDefault: db.linesDefault || 4,                             // lines per slide for songs without their own choice
    autoPrep: db.autoPrep !== false,                                // 🪄 songs are prepared by themselves (import, Editor, background check)
    care: careSummary(),
    door: db.security?.door && db.security.publicUrl ? { ok: doorPing.ok, msg: doorPing.msg } : null,   // 🩺 the home-access door (doorWatch)                                            // 🪄 the library caretaker: what waits for „Aplică”
    labelStd: db.labelStd || '',                                   // 'en' = Verse / Chorus / Bridge     // 🖥 is the projector / stage window open right now
    service: db.service,
    display: db.display,
    lights: db.lights || { scenes: [] },
    dmx: lights.snapshot(),                          // 💡 Lumini DMX: outputs, lights (patch), errors, Blackout, Master
    noPin: !!db.noPin,                               // 🔓 everyone on the church Wi-Fi is let in without a PIN
    looks: db.looks || [], lookOn: db.lookOn || null,  // 🎭 Looks (whole look in one click) and the one on now
    collectQr: db.collectQr || '',                   // 💝 the QR code under the words of the collection song
    props: db.props || [],                           // 🏷 things on screen independent of the slide (logo, banner, text)
    church: (({ id, name, city, logo, vision }) => ({ id, name, city, logo: logo || '', vision: vision || '' }))(activeChurch()),
    churches: db.churches.map(c => ({ id: c.id, name: c.name, city: c.city, locked: !!c.code })),
    setlist: db.setlist.map((it, i) => ({
      ...it,
      title: it.kind === 'song' ? (db.songs.find(s => s.id === it.songId)?.title ?? '(cântare ștearsă)') : it.title,
      rev: it.kind === 'song' ? db.songs.find(s => s.id === it.songId)?.updatedAt || '' : undefined,   // lets screens notice a changed song
      track: it.kind === 'song' ? db.songs.find(s => s.id === it.songId)?.track || '' : undefined,
      stems: it.kind === 'song' ? db.songs.find(s => s.id === it.songId)?.stems || [] : undefined,
      cues: it.kind === 'song' ? db.songs.find(s => s.id === it.songId)?.cues || [] : undefined,
      teamCues: it.cues?.length ? it.cues : undefined,   // 🎬 Regie: the moment's own indications for the teams (`cues` above is the song's slide timing, it hid them)
      guide: it.kind === 'song' ? db.songs.find(s => s.id === it.songId)?.guide || [] : undefined,
      lights: it.kind === 'song' ? db.songs.find(s => s.id === it.songId)?.lights || undefined : undefined,
      lightFx: it.kind === 'song' ? db.songs.find(s => s.id === it.songId)?.lightFx || undefined : undefined,     // 💡 MD & Track: which sections pulse in tempo
      lightEnd: it.kind === 'song' ? !!db.songs.find(s => s.id === it.songId)?.lightEnd || undefined : undefined,   // 💡 the lights go out when the song ends     // 🎧 the map in bars, for songs without tracks
      origBpm: it.kind === 'song' ? db.songs.find(s => s.id === it.songId)?.bpm || 0 : undefined,
      // the key and tempo the tracks were recorded in: the tracks change only when the program is set differently from these
      trackKey: it.kind === 'song' ? db.songs.find(s => s.id === it.songId)?.trackKey || '' : undefined,
      trackBpm: it.kind === 'song' ? db.songs.find(s => s.id === it.songId)?.trackBpm || 0 : undefined,
      beatOffset: it.kind === 'song' ? db.songs.find(s => s.id === it.songId)?.beatOffset || 0 : undefined,
      trackBeats: it.kind === 'song' ? db.songs.find(s => s.id === it.songId)?.trackBeats || 0 : undefined,
      trackMap: it.kind === 'song' ? db.songs.find(s => s.id === it.songId)?.trackMap || undefined : undefined,   // ⏱ A2: tempo / meter changes (none = one tempo, as before)
      tracksAway: it.kind === 'song' && db.tracksPending?.[it.songId] ? missingFiles({ x: db.tracksPending[it.songId] }, haveMedia).length || undefined : undefined,   // 🎚 R4: WAVs not here yet for what came from another computer
      trackSecs: it.kind === 'song' ? stemSecs(db.songs.find(s => s.id === it.songId)) || undefined : undefined,   // 🧭 how long its tracks are (the program's timeline)
      origKey: it.kind === 'song' ? (s => s ? core.originalKey(s.key, s.body) : '')(db.songs.find(s => s.id === it.songId)) : undefined,
      slideCount: slidesFor(i).length,
    })),
    live: { ...live, slides: slidesFor(live.item), cue: live.cue && db.setlist[live.cue.item] ? live.cue : null, cueSlides: live.cue && db.setlist[live.cue.item] ? slidesFor(live.cue.item) : null, title: live.item === -2 ? live.bible?.title || '' : undefined, preachers: preacherCount(), sermon: sermonIndex() },
    now: Date.now(),                                 // screens on other devices correct their clock with this
    // the planned programs of this church (titles and dates only — teams and phone numbers stay out)
    inbox: inboxList().length,                       // files waiting in 📥 Primite
    programs: (db.plan?.services || []).slice().sort((a, b) => a.date.localeCompare(b.date))
      .map(s => ({ id: s.id, title: s.title, date: s.date, count: s.items.length })),
  };
}

// --- WebSocket sync -----------------------------------------------------------
const server = http.createServer(handle);
const wss = new WebSocketServer({ server, path: '/ws' });
const sessions = new Map(); // ws -> { role }
let lastTouch = Date.now();  // ↻ the last time someone pressed something (an update restarts only when nobody works)
const proApi = { server: null, ok: false, error: '' };   // 🎛 the ProPresenter-compatible door (off until the leader starts it)
let macroState = null;      // ⚡ { id, name, at } while a command runs (its button glows in Live)

// Slides that change by themselves (announcements before the service): seconds per slide, again from the start if "în buclă".
let autoTimer = null, autoKey = '';
function scheduleAuto() {
  const it = db.setlist[live.item], own = it?.slides?.length ? it.advance?.[live.slide] : 0;   // PowerPoint's own timing wins
  const secs = own ? own / 1000 : Number(it?.autoAdvance) || 0;
  const key = secs && !live.blank ? `${it.id}:${live.slide}:${secs}:${it.loop ? 1 : 0}` : '';
  if (key === autoKey) return;
  autoKey = key; clearTimeout(autoTimer);
  if (!key) return;
  autoTimer = setTimeout(() => {
    if (db.setlist[live.item] !== it) return;
    const n = slidesFor(live.item).length;
    if (live.slide + 1 < n) live.slide++;
    else if (it.loop && n > 1) live.slide = 0;
    else return;
    broadcast();
  }, secs * 1000);
  autoTimer.unref?.();
}
// ⚡ commands on a moment / on a slide: they run when that moment or slide goes on the screens (by hand, by itself, from a
// phone). Not while another command runs, so two slides that move each other cannot loop.
let lastLive = null;
function liveActions() {
  const it = db.setlist[live.item], now = { id: it?.id || '', slide: live.slide, pre: !!live.pre };
  const before = lastLive; lastLive = now;
  if (!before || macroState || live.blank) return;
  for (const id of liveTriggers(before, now, it)) { const mac = (db.macros || []).find(m => m.id === id); if (mac) startMacro(mac, null); }
}
// 🛟 what is on the screens is written to disk (a second after it changes), so after a crash, a power cut or a restart
// Reverb comes back on the same moment and slide, with the same background, message and timers (within 6 hours)
const LIVE_FILE = path.join(DATA_DIR, 'live-now.json');
// one bad request must never stop the screens on Sunday: it is written in the log and the hub goes on
process.on('uncaughtException', e => { try { logError('neprins', e); } catch {} });
process.on('unhandledRejection', e => { try { logError('neprins (promisiune)', e); } catch {} });
let liveSaveT = null, liveSaved = '';
let liveChangedAt = 0;
function liveSave() {
  clearTimeout(liveSaveT);
  liveSaveT = setTimeout(() => {
    const it = db.setlist[live.item];
    const x = JSON.stringify({ at: Date.now(), itemId: it?.id || '', slide: live.slide, pre: !!live.pre, background: live.background || '', blank: !!live.blank,
      logo: !!live.logo, noText: !!live.noText, message: live.message || '', messageTo: live.messageTo, timers: live.timers || {}, countdown: live.countdown || null });
    if (x.replace(/"at":\d+,/, '') === liveSaved) return; liveSaved = x.replace(/"at":\d+,/, '');
    liveChangedAt = Date.now();                       // 🔁 the look from other computers waits while the hall is in use
    // 📄 what really was on the hall screen (7 Dec): a song shown counts once a day, for the CCLI report and the stats,
    // also when the program was not made in Planificare. Only the song id and the day.
    if (it?.kind === 'song' && it.songId && !live.blank && !live.pre) {
      const day = new Date().toISOString().slice(0, 10), log = (db.shown ||= {}), d = (log[it.songId] ||= []);
      if (d[d.length - 1] !== day) { d.push(day); if (d.length > 200) d.splice(0, d.length - 200); save(); }
    }
    try { fs.writeFileSync(LIVE_FILE + '.tmp', x); fs.renameSync(LIVE_FILE + '.tmp', LIVE_FILE); } catch {}
  }, 1000);
  liveSaveT.unref?.();
}
function liveRestore() {
  try {
    const x = JSON.parse(fs.readFileSync(LIVE_FILE, 'utf8'));
    if (!x || Date.now() - x.at > 6 * 3600e3) return false;
    const i = db.setlist.findIndex(it => it.id === x.itemId);
    if (i >= 0) { live.item = i; live.slide = Math.max(0, Number(x.slide) || 0); live.pre = !!x.pre; }
    Object.assign(live, { background: x.background || live.background, blank: !!x.blank, logo: !!x.logo, noText: !!x.noText,
      message: x.message || '', messageTo: x.messageTo || 'both', timers: x.timers || {}, countdown: x.countdown || null });
    console.log('  🛟 Revin unde eram: ' + (i >= 0 ? `${db.setlist[i].title || db.setlist[i].kind}, slide ${live.slide + 1}` : 'fundalul și mesajul'));
    try { filmFollow(); live.video = filmHold(live.video); } catch {}   // ⏯ a film that was on the screens waits at its beginning: it does not start by itself (with sound) when Reverb comes back
    return true;
  } catch { return false; }
}
// 🤖 Lumini DMX: the scene linked to the moment / the section on screen (src/lights/follow.js); only when the screens move
let lightsAt = '';
/** ⏱ Starts the countdown on the screens. m = { minutes } | { at: "19:00" }, label, title, screens, bg, and the lights:
 *  lights: [{ at: seconds before 0, id: scene }] (or the older light + lightAt). Returns an error text, or ''. */
function startCountdown(m) {
  let to = 0;
  if (Number(m.minutes) > 0 || Number(m.seconds) > 0) to = Date.now() + Math.min(36000, (Number(m.minutes) || 0) * 60 + (Number(m.seconds) || 0)) * 1000;   // „în 7 minute”, „în 90 de secunde”
  else if (/^\d{1,2}:\d{2}$/.test(m.at || '')) {
    const [h, mm] = m.at.split(':').map(Number), d = new Date(); d.setHours(h, mm, 0, 0);
    if (d < Date.now() - 60000) d.setDate(d.getDate() + 1);
    to = d.getTime();
  }
  if (!to) return 'Scrie minutele sau ora';
  const bg = typeof m.bg === 'string' && (!m.bg || fs.existsSync(path.join(MEDIA_DIR, path.basename(m.bg)))) ? path.basename(m.bg) : '';
  const lights = (Array.isArray(m.lights) ? m.lights : m.light ? [{ at: m.lightAt, id: m.light }] : []).filter(x => x?.id).slice(0, 4)
    .map(x => ({ at: Math.min(120, Math.max(1, Math.round(+x.at) || 10)), id: String(x.id).slice(0, 60) }));
  live.countdown = { to, label: String(m.label ?? 'Începem în').slice(0, 60), ...(m.title ? { title: String(m.title).slice(0, 80) } : {}),
    screens: ['both', 'main', 'stage'].includes(m.screens) ? m.screens : 'both', bg, ...(lights.length ? { lights } : {}) };
  return '';
}
// 💡 10 Dec 2026: the countdown's light: its scene goes out (once) `lightAt` seconds before 0, like a scene pressed by hand
// (the computer with the MIDI cable sends it). Ex. „Stins” at 10 s: the hall goes dark softly, at 0:00 everything is dark.
function countdownLight() {
  const c = live.countdown; if (!c?.lights?.length) return;
  const left = c.to - Date.now();
  for (const [k, x] of c.lights.entries()) {             // several steps: ex. 10 s „Stins”, 5 s „Scenă” (the stage opens for 5, 4, 3, 2, 1)
    if ((c.fired || []).includes(k) || left > x.at * 1000) continue;
    (c.fired ||= []).push(k); if (left < -5000) continue;  // started again long after the end: nothing
    if (c.lights.some((y, j) => j !== k && !(c.fired || []).includes(j) && y.at < x.at && left <= y.at * 1000)) continue;   // a later step is already due: only that one
    live.light = { id: x.id, at: Date.now(), auto: true }; broadcast();   // auto: the program sent it (it obeys „Lumini automate”)
  }
}
if (!process.env.NODE_TEST_CONTEXT) setInterval(countdownLight, 500);
function lightsFollow() {
  const it = db.setlist[live.item], at = (it?.id || '') + ':' + live.slide + ':' + (live.pre ? 1 : 0);
  if (at === lightsAt) return; lightsAt = at;
  const song = it?.kind === 'song' ? db.songs.find(s => s.id === it.songId) : null;
  try { lights.follow({ id: it?.id || '', slide: live.slide, label: it && !live.pre ? slidesFor(live.item)[live.slide]?.label || '' : '', light: it?.light || '', lights: song?.lights || null,
    slideLight: it && !live.pre ? it.slideLights?.[live.slide] || (it.lightOut && slidesFor(live.item).length > 1 && live.slide === slidesFor(live.item).length - 1 ? it.lightOut : '') : '' }); }   // 💡 lightOut: the last slide
  catch (e) { logError('lumini: automat', e); }
}
// 🖼 a section with its own background (dropped on a slide, slideBg): it comes on with the slide and goes when the
// section ends (back to the song's background, or the one before). Checked whenever the screens change.
let slideBgSeen = '', slideBgOn = false, slideBgBase = '';
function slideBackground() {
  const it = db.setlist[live.item], seen = `${live.item}:${live.slide}:${live.pre ? 1 : 0}`;
  if (seen === slideBgSeen) return; slideBgSeen = seen;
  const sl = it?.slideBgs && !live.pre ? slidesFor(live.item)[live.slide] : null;
  // 17 Dec 2026: a moment with no slides of its own (a timer, a sermon) keeps the background dropped on its one tile ('#0')
  // 18 Dec 2026: a background on ONE slide ('s:N') comes first, then the section's ('l:Chorus'), then the old '#N'
  const want = it?.slideBgs && !live.pre ? (it.slideBgs['s:' + live.slide] ?? (sl?.label ? it.slideBgs['l:' + sl.label] : undefined) ?? it.slideBgs['#' + live.slide]) : undefined;
  if (want != null) { if (!slideBgOn) slideBgBase = live.background || ''; live.background = want; slideBgOn = true; }
  else if (slideBgOn) { live.background = it?.background || slideBgBase; slideBgOn = false; }
}
// ⏯ 28 Dec 2026: the film's clock follows what is on the screens, whoever put it there (a click, the arrow key, a remote,
// „Singur la … s”, a macro, the preacher's phone). A film that just came on the screens starts from 0; the same film
// still there goes on; black screens make it wait where it was. Before, only a click on the slide started the clock.
let filmBlack = false, filmSound = null;               // filmSound: the screen that tells where the film really is
function filmNow() {
  const sl = live.pre ? null : slidesFor(live.item)?.[live.slide], src = filmOf(sl);
  return filmKey(live.item === -2 ? 'biblie' : db.setlist[live.item]?.id, live.slide, src);
}
function filmFollow() {
  const key = filmNow(), v = live.video || filmNone(false);
  if (key !== (v.key || '')) { live.video = key ? filmStart(key, v.muted) : filmNone(v.muted); filmSound = null; filmBlack = !!live.blank; if (key && live.blank) live.video = filmHold(live.video); return; }
  if (key && live.blank && !filmBlack) live.video = filmHold(v);
  filmBlack = !!live.blank;
}
function broadcast() {
  filmFollow(); slideBackground(); trackSince(); scheduleAuto(); liveActions(); liveSave(); lightsFollow();
  const msg = JSON.stringify({ type: 'state', state: snapshot() });
  for (const ws of wss.clients) if (ws.readyState === 1) ws.send(msg);
}

const ROLE_RANK = { viewer: 0, preacher: 0, operator: 1, leader: 2 };
const preacherCount = () => [...sessions.values()].filter(x => x.role === 'preacher').length;
/** The sermon the preacher controls: the one on screen now, else the next one in the program, else the first. */
function sermonIndex() {
  const isS = i => ['sermon'].includes(db.setlist[i]?.kind);
  if (isS(live.item)) return live.item;
  const after = db.setlist.findIndex((it, i) => i > live.item && isS(i));
  return after >= 0 ? after : db.setlist.findIndex((it, i) => isS(i));
}
const need = (ws, role) => ROLE_RANK[sessions.get(ws)?.role ?? 'viewer'] >= ROLE_RANK[role];

wss.on('connection', (ws, req) => {
  sessions.set(ws, { role: !PIN || (TRUST_LOCALHOST && localReq(req)) || openLan(req) ? 'leader' : 'viewer', addr: String(req.socket.remoteAddress) });
  ws._req = { socket: { remoteAddress: req.socket.remoteAddress }, viaDoor: req.viaDoor };   // 🖥 Z3: „local” = a page on this computer
  ws.send(JSON.stringify({ type: 'hello', role: sessions.get(ws).role, state: snapshot() }));
  ws.on('close', () => { const was = sessions.get(ws); sessions.delete(ws); lights.forget(ws); if (was?.role === 'preacher' || was?.screen) broadcast(); });
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    try { handleMessage(ws, m); }
    catch (e) {                                       // one bad command must not stop the screens
      logError('comanda ' + m.type, e);
      try { ws.send(JSON.stringify({ type: 'error', error: 'Ceva n-a mers (' + m.type + '). Am notat eroarea în erori.log.' })); } catch {}
    }
  });
});

/** One command from a screen, a phone or the AI assistant. `ws` only needs send(); its role is in `sessions`. */
// --- Undo / redo (Ctrl+Z / ⌘Z): a copy of what can change, before each change ----------------
let lastMd = null;                                     // the last MD&TRACK state, for a phone that just opened
const UNDOABLE = new Set(['slideCopyText', 'dressProgram', 'slideWords', 'copyLook', 'itemMacro', 'slideMacro', 'setStems', 'setCues', 'setTrack', 'setBpm', 'setKey', 'addItem', 'removeItem', 'moveItem', 'updateItem', 'deleteSong', 'service', 'saveSong', 'editSlide', 'slideSection',
  'tagSlides', 'autoLabel', 'cleanLibrary', 'mergeDuplicates', 'duplicateSlide', 'pasteSlides', 'breakSlide', 'reflow', 'moveSlide', 'libraryTidy', 'setEnglish', 'itemBilingual', 'standardLabels', 'saveArrangement', 'deleteArrangement', 'removeSlide', 'slideStyle', 'slideLayers', 'trackBase', 'saveProp', 'deleteProp', 'saveLook', 'deleteLook', 'applyLook', 'itemLook', 'itemDisplay', 'collect', 'collectQr', 'saveStageLayout', 'deleteStageLayout', 'stageLayout', 'itemBackground', 'itemAtmosphere', 'slideBg', 'arrangement', 'display', 'openProgram', 'newProgram']);
const history = { undo: [], redo: [], church: null, last: { key: '', at: 0 } };
function takeSnapshot() {
  return {
    setlist: structuredClone(db.setlist), service: structuredClone(db.service), display: structuredClone(db.display), props: structuredClone(db.props || []), looks: structuredClone(db.looks || []), lookOn: db.lookOn || null, stageLayouts: structuredClone(db.stageLayouts || []), stageLayoutOn: db.stageLayoutOn || null,
    plan: structuredClone(db.plan?.services || []),
    songs: db.songs.map(x => ({ ...x, ...(x.arrangement ? { arrangement: [...x.arrangement] } : {}), ...(x.tags ? { tags: [...x.tags] } : {}) })),
    liveItemId: db.setlist[live.item]?.id || null, slide: live.slide,
  };
}
function restoreSnapshot(sn) {
  db.setlist = sn.setlist; db.service = sn.service; db.display = sn.display; db.songs = sn.songs; if (sn.props) db.props = sn.props; if (sn.looks) { db.looks = sn.looks; db.lookOn = sn.lookOn; } if (sn.stageLayouts) { db.stageLayouts = sn.stageLayouts; db.stageLayoutOn = sn.stageLayoutOn; }
  if (db.plan) db.plan.services = sn.plan;
  live.item = sn.liveItemId ? db.setlist.findIndex(x => x.id === sn.liveItemId) : -1;
  live.slide = live.item >= 0 ? clamp(sn.slide, 0, Math.max(0, slidesFor(live.item).length - 1)) : 0;
}
const UNDO_NAMES = { itemMacro: 'comanda momentului', slideMacro: 'comanda slide-ului', setStems: 'track-urile', setCues: 'cue-urile', setTrack: 'track-ul', setBpm: 'tempo-ul', setKey: 'schimbarea tonului', addItem: 'adăugarea în program', removeItem: 'scoaterea din program', moveItem: 'mutarea în program', updateItem: 'modificarea din program',
  deleteSong: 'ștergerea cântării', service: 'schimbarea serviciului', saveSong: 'salvarea cântării', editSlide: 'textul slide-ului', slideSection: 'eticheta',
  tagSlides: 'eticheta', autoLabel: 'etichetele automate', cleanLibrary: 'curățarea bibliotecii', duplicateSlide: 'repetarea slide-ului', pasteSlides: 'lipirea slide-urilor', breakSlide: 'ruperea slide-ului', reflow: 'împărțirea pe slide-uri', moveSlide: 'mutarea slide-ului', libraryTidy: 'pregătirea bibliotecii', setEnglish: 'varianta în engleză', itemBilingual: 'afișarea bilingvă', standardLabels: 'etichetele standard', saveArrangement: 'salvarea aranjamentului', deleteArrangement: 'ștergerea aranjamentului', removeSlide: 'ștergerea slide-ului', slideStyle: 'aspectul slide-ului', slideLayers: 'straturile slide-ului', trackBase: 'tonul și tempo-ul track-urilor', saveProp: 'prop-ul', saveLook: 'Look-ul salvat', deleteLook: 'ștergerea Look-ului', applyLook: 'schimbarea Look-ului', itemLook: 'Look-ul momentului', deleteProp: 'ștergerea prop-ului', itemDisplay: 'aspectul cântării', collect: 'cântarea de colectă', saveStageLayout: 'aranjarea scenei', deleteStageLayout: 'ștergerea aranjării', stageLayout: 'schimbarea aranjării scenei', collectQr: 'codul QR', slideBg: 'fundalul secțiunii',
  itemBackground: 'fundalul cântării', itemAtmosphere: 'atmosfera momentului', arrangement: 'ordinea', display: 'aspectul', openProgram: 'schimbarea programului', newProgram: 'programul nou' };

// 🔒 Redesign, stage 2 (data safety). The computer has ONE active church for every window and phone linked to it. A page
// that says which church its data is from („x-church" on a request, „church" on a message) never writes into another one:
// when the church was switched meanwhile, the write is refused and the page loads the plan of the church of now.
const MOVED = 'Biserica s-a schimbat între timp. Am reîncărcat planul bisericii de acum; mai fă o dată schimbarea.';
const liveOn = () => live.item !== -1;                // something is on the screen right now (a moment of the program, or a quick slide: -2)
function handleMessage(ws, m) {
    const reply = o => ws.send(JSON.stringify(o));
    if (m.church && typeof m.church === 'string' && m.church !== db.activeChurch && !['switchChurch', 'addChurch', 'editChurch', 'itemAtmosphere'].includes(m.type)) return reply({ type: 'error', moved: true, church: db.activeChurch, error: MOVED });
    // 🖥 the projector / stage windows say they are open; a double-click on a preview in Live closes them
    if (m.type === 'screenHere') { const s = sessions.get(ws); if (s) { s.screen = m.kind === 'stage' ? 'stage' : m.kind === 'main' ? 'main' : 'extra';
      const n = v => Math.round(Math.max(0, Math.min(20000, Number(v) || 0)));
      if (m.w) s.size = { w: n(m.w), h: n(m.h), sw: n(m.sw), sh: n(m.sh) };      // 🖥 the window vs its monitor: a half-covered projector shows here
      broadcast(); } return; }
    if (m.type === 'videoAt') {                         // ⏯ the screen with the sound tells where its film is; the clock follows it
      const s = sessions.get(ws); if (!s || s.screen === 'stage' || !(s.screen || localReq(ws._req || { socket: {} }))) return;   // only a hall screen (it said „screenHere”) or a page on this computer; never a phone
      const now = Date.now(); if (now - (s.filmAt || 0) < 250) return; s.filmAt = now;            // at most 4 a second from one screen
      if (filmSound && filmSound !== ws && filmSound.readyState === 1 && !(s.screen === 'main' && sessions.get(filmSound)?.screen !== 'main')) return;   // one screen leads; the hall wins over another screen
      filmSound = ws;
      const was = live.video, next = filmReport(was, m, now);
      if (next !== was) { live.video = next; broadcast(); }
      return;
    }
    if (m.type === 'pageOk') { trialOk(); return; }
    if (m.type === 'clientError') {                     // 🧾 a page's own error, into erori.log (at most 10 per connection)
      const sess = sessions.get(ws); if (sess) { sess.errs = (sess.errs || 0) + 1; if (sess.errs > 10) return; }
      const err = new Error(String(m.msg || '').slice(0, 300) + (m.at ? ' @ ' + String(m.at).slice(0, 200) : '')); err.stack = err.message;   // the page's place, not the hub's
      logError('pagina ' + String(m.page || '').slice(0, 40), err);
      return;
    }           // ↩ a control page started on this version (any role: it works)
    if (m.type === 'closeScreen') {
      if (!need(ws, 'operator')) return;
      for (const [c, s] of sessions) if (s.screen === m.kind && c.readyState === 1) c.send(JSON.stringify({ type: 'closeScreen', kind: m.kind }));
      return;
    }
    if (m.type === 'iam') {                         // 🖥 Z3: this page runs on computer X, which has zones Y (only kept; nothing else changes)
      const s = sessions.get(ws); if (s) { s.pc = cleanIam(m); s.local = localReq(ws._req || {}); } return;
    }
    { const no = churchOnly(m.type, ws._req && { viaDoor: !!ws._req.viaDoor, lan: isLan(ws._req.socket?.remoteAddress) }); if (no) return reply({ type: 'error', error: no }); }   // 💡 etapa 11
    if (typeof m.type === 'string' && m.type.startsWith('dmx')) {     // 💡 Lumini DMX: checked and kept in src/lights/
      const r = lights.handle(m, sessions.get(ws)?.role || 'viewer', ws); if (r) reply(r); if (r?.changed) broadcast(); return;
    }
    if (history.church !== db.activeChurch) { history.undo = []; history.redo = []; history.church = db.activeChurch; }
    if ((m.type === 'undo' || m.type === 'redo') && need(ws, 'operator')) {
      const from = history[m.type], to = history[m.type === 'undo' ? 'redo' : 'undo'];
      const step = from.pop();
      if (!step) return reply({ type: 'undone', ok: false, what: m.type });
      to.push({ snap: takeSnapshot(), name: step.name });
      restoreSnapshot(step.snap); history.last = { key: '', at: 0 };
      save(); syncLiveToPlan(); broadcast();
      return reply({ type: 'undone', ok: true, what: m.type, name: step.name });
    }
    // one step per change; a slider moved continuously (same setting, within 1.5 s) is one step
    let before = null;
    if (UNDOABLE.has(m.type)) {
      const key = m.type + ':' + (m.screen || '') + ':' + Object.keys(m.patch || {}).join(',') + ':' + (m.item ?? '') + ':' + (m.slide ?? '');
      const merge = ['display', 'itemDisplay', 'slideStyle'].includes(m.type) && history.last.key === key && Date.now() - history.last.at < 1500;
      history.last = { key, at: Date.now() };
      if (!merge) before = takeSnapshot();
    }

    if (m.type === 'login') {
      const addr = sessions.get(ws)?.addr || '?';
      if (locked(addr)) return reply({ type: 'login', ok: false, role: sessions.get(ws).role, error: 'Prea multe încercări greșite. Așteaptă puțin.' });
      const role = safeEq(m.pin, LEADER_PIN) && LEADER_PIN ? 'leader' : safeEq(m.pin, PIN) && PIN ? 'operator'
        : safeEq(m.pin, db.preacherPin) ? 'preacher' : null;
      if (!role) wrongPin(addr); else guesses.delete(addr);
      if (role) sessions.get(ws).role = role;
      reply({ type: 'login', ok: !!role, role: sessions.get(ws).role });
      if (role === 'preacher') broadcast();            // the operator sees that the preacher is connected
      return;
    }
    if (sessions.get(ws)?.role === 'preacher') {     // 🎤 only the sermon's slides, and only while the operator allows it
      if (!['next', 'prev', 'start', 'go'].includes(m.type)) return reply({ type: 'error', error: 'Predicatorul poate schimba doar slide-urile predicii.' });
      if (live.preacherOff) return reply({ type: 'error', error: 'Regia a preluat controlul slide-urilor.' });
      const si = sermonIndex();
      if (si < 0) return reply({ type: 'error', error: 'Nu există o predică în programul de azi.' });
      const n = Math.max(1, slidesFor(si).length);
      if (live.item !== si) {                         // not on the sermon yet: any button starts it, from its first slide
        applyItemBackground(si); live.item = si; live.slide = 0;
      } else if (m.type === 'go') live.slide = clamp(Number(m.slide) || 0, 0, n - 1);
      else if (m.type !== 'start') live.slide = clamp(live.slide + (m.type === 'next' ? 1 : -1), 0, n - 1);
      live.blank = false; live.logo = false; live.preacherAt = Date.now();
      broadcast(); return;
    }
    if (!need(ws, 'operator')) return reply({ type: 'error', error: 'Nu ai drept de control. Introdu PIN-ul.' });
    if (ws !== macroWs) lastTouch = Date.now();          // ↻ an update waits while someone works at the controls
    // 🎛 MD&TRACK from the phone: the phone sends a command, the computer with the tracks does it and tells where it is.
    // Only passed along (nothing saved, no full state sent), so it stays light even every second.
    if (m.type === 'md' || m.type === 'mdState') {
      const out = m.type === 'md'
        ? JSON.stringify({ type: 'md', cmd: String(m.cmd || '').slice(0, 20), k: Number.isInteger(m.k) ? m.k : undefined, now: !!m.now,
            value: Number.isFinite(+m.value) && +m.value >= 30 && +m.value <= 300 ? Math.round(+m.value * 100) / 100 : undefined, reset: m.reset ? true : undefined })
        : JSON.stringify({ type: 'mdState', md: m.md && typeof m.md === 'object' && JSON.stringify(m.md).length < 8000 ? m.md : null });
      if (m.type === 'md') { zoneSend('md', JSON.parse(out), ws); return; }   // 🖥 Z3: only to the computer with MD&TRACK (or here, with a warning)
      for (const c of wss.clients) if (c !== ws && c.readyState === 1 && ROLE_RANK[sessions.get(c)?.role] >= 1) c.send(out);
      if (m.type === 'mdState') lastMd = out;
      return;
    }
    if (m.type === 'mdAsk') { if (lastMd) ws.send(lastMd); return; }

    switch (m.type) {
      case 'go': {                                   // go to item + slide
        const item = clamp(m.item ?? live.item, -1, db.setlist.length - 1);
        const filmBefore = filmNow();
        if (item !== live.item) { applyItemBackground(item); if (db.setlist[item]?.countdown) startCountdown(db.setlist[item].countdown); else live.countdown = null;   // ⏱ a moment that starts the countdown; any other moment put on the screens ends it (11 Dec 2026)
          const lk = db.setlist[item]?.look; if (lk && lk !== db.lookOn) { applyLook(lk); if (db.setlist[item].background) live.background = db.setlist[item].background; } }
        live.item = item;
        live.slide = clamp(m.slide ?? 0, 0, Math.max(0, slidesFor(item).length - 1));
        if (filmBefore && filmNow() === filmBefore && live.video?.key === filmBefore) live.video = filmCmd(live.video, { cmd: 'play' });   // ⏯ a click on the film already on the screens: it plays (from the beginning when it had ended); a new film is started by filmFollow()
        live.pre = !!m.pre && db.setlist[item]?.kind === 'song'; live.cue = null;
        live.blank = false; live.logo = false;
        break;
      }
      case 'cue': {                                  // 👆 one click: the slide only on the stage screen; the hall stays as it is
        const item = Number(m.item);
        live.cue = db.setlist[item] ? { item, slide: clamp(Number(m.slide) || 0, 0, Math.max(0, slidesFor(item).length - 1)), pre: !!m.pre } : null;
        break;
      }
      case 'next': case 'prev': {
        const dir = m.type === 'next' ? 1 : -1;
        const n = slidesFor(live.item).length;
        const s = live.slide + dir, isSong = i => db.setlist[i]?.kind === 'song';
        live.cue = null;
        if (live.pre && dir > 0) live.pre = false;                                   // from the empty slide to the first verse
        else if (!live.pre && s < 0 && isSong(live.item)) live.pre = true;            // back to the empty slide of the song
        else if (!live.pre && s >= 0 && s < n) live.slide = s;
        else if (live.item !== -2) {                 // jump to neighbouring item (a passage from the Bible tab stays alone)
          const item = clamp(live.item + dir, 0, db.setlist.length - 1);
          if (item !== live.item) { applyItemBackground(item); if (db.setlist[item]?.countdown) startCountdown(db.setlist[item].countdown); else live.countdown = null; live.item = item; live.slide = dir > 0 ? 0 : Math.max(0, slidesFor(item).length - 1);
            live.pre = dir > 0 && isSong(item) && !(isSong(item - 1) && !live.pre); }   // a new song starts on its empty slide; ⏭ right after another song it goes straight to its first verse
        }
        live.blank = false; live.logo = false;
        break;
      }
      case 'bible': {                                // show a passage now, without putting it in the program
        const ref = cleanRef(m.ref), versions = cleanVersions(m.versions);
        if (!ref || !versions.length) return reply({ type: 'error', error: 'Alege o traducere și un pasaj' });
        live.cue = null; live.pre = false;
        live.bible = { ref, versions, title: formatRef(ref, bible(versions[0]).lang) + ' · ' + versions.map(v => bible(v).short).join(' / ') };
        live.item = -2; live.slide = clamp(Number(m.slide) || 0, 0, Math.max(0, slidesFor(-2).length - 1));
        live.blank = false; live.logo = false;
        break;
      }
      case 'blank': live.blank = !live.blank; break;
      case 'preacher': live.preacherOff = !!m.off; break;     // the operator takes the slides back (or gives them again)
      case 'resetTimer': live.since = live.item >= 0 ? Date.now() : 0; break;
      case 'logo': live.logo = !live.logo; break;
      case 'background': live.background = String(m.value || ''); slideBgOn = false; break;   // chosen by hand: it stays after the section
      // 💡 light scenes (MIDI): the list, a scene now, and which scene goes with a program moment / a song section
      case 'saveLightScene': {
        db.lights ||= { scenes: [] }; const x = m.scene || {};
        const clean = { id: String(x.id || crypto.randomUUID()).slice(0, 40), name: String(x.name || 'Scenă').slice(0, 40), color: /^#[0-9a-f]{6}$/i.test(x.color) ? x.color : '#f5b301',
          fade: Math.max(0, Math.min(20, Number(x.fade) || 0)),
          msgs: (Array.isArray(x.msgs) ? x.msgs : []).filter(q => !(q?.type === 'note' && Math.round(+q.n) === 126)).slice(0, 64).map(q => ({   // 126 = the desk's own BLACKOUT: never kept
             type: ['cc', 'note', 'pc'].includes(q.type) ? q.type : 'cc', ch: clamp(Math.round(+q.ch), 1, 16), n: clamp(Math.round(+q.n), 0, 127), v: clamp(Math.round(+q.v), 0, 127) })) };
        const i = db.lights.scenes.findIndex(z => z.id === clean.id); if (i >= 0) db.lights.scenes[i] = clean; else db.lights.scenes.push(clean);
        break;
      }
      case 'deleteLightScene': db.lights ||= { scenes: [] }; db.lights.scenes = db.lights.scenes.filter(z => z.id !== m.id); break;
      case 'lightsAuto':                             // 💡 10 Dec 2026: the program's lights: all · only the colours (rehearsal) · none
        db.lights ||= { scenes: [] }; db.lights.autoMode = ['all', 'colors', 'off'].includes(m.mode) ? m.mode : 'all'; save(); break;
      case 'lightsLock':                             // 🔒 11 Dec 2026: the stage / the hall closed (kept off) from the top bar
        db.lights ||= { scenes: [] }; if (typeof m.stage === 'boolean') db.lights.lockStage = m.stage; if (typeof m.hall === 'boolean') db.lights.lockHall = m.hall; save(); break;
      case 'lightsBase':                             // 🌅 17 Dec 2026: the base light: when Reverb opens (computer with the cable) and for moments with no lights
        db.lights ||= { scenes: [] }; db.lights.baseScene = String(m.id || '').slice(0, 40); save(); break;
      case 'lightPort': db.lights ||= { scenes: [] }; db.lights.port = String(m.port || '').slice(0, 120); break;
      case 'lightScene':                             // 💡 a DMX scene goes through the hub's light engine; a MIDI one is sent by the computer with the cable
        if (m.id === '@dmx-auto' || lights.isScene(m.id)) { const r = lights.handle({ type: 'dmxGo', id: m.id === '@dmx-auto' ? '' : m.id }, sessions.get(ws)?.role || 'viewer'); if (r && !r.ok) return reply({ type: 'error', error: r.error }); break; }
        live.light = { id: String(m.id || ''), at: Date.now() }; break;      // pressed by hand: the computer with the cable sends it
      case 'linkLight': {                            // a scene for a moment of the program, or for a section of a song (kept on the song)
        const it = db.setlist[m.item]; if (!it) break;
        if ('end' in m) { const song = it.kind === 'song' && db.songs.find(x => x.id === it.songId); if (!song) break; if (m.end) song.lightEnd = true; else delete song.lightEnd; }
        else if (m.section && 'fx' in m) {             // 💡 MD & Track: this section pulses in tempo ('bar' | 'beat' | 'half'; '' = it stays lit)
          const song = it.kind === 'song' && db.songs.find(x => x.id === it.songId); if (!song) break; song.lightFx ||= {};
          if (/^(bar4|bar2|bar|beat|half)(>[\w-]{1,60})?$/.test(String(m.fx || ''))) song.lightFx[String(m.section).slice(0, 40)] = String(m.fx); else delete song.lightFx[String(m.section)];   // 'bar' = a pulse · 'bar2>sceneId' = two colours taking turns
          if (!Object.keys(song.lightFx).length) delete song.lightFx; }
        else if (m.section) { const song = it.kind === 'song' && db.songs.find(x => x.id === it.songId); if (!song) break; song.lights ||= {};
          if (m.id) song.lights[String(m.section).slice(0, 40)] = String(m.id); else delete song.lights[String(m.section)]; }
        else if ('out' in m) { if (m.out) it.lightOut = String(m.out).slice(0, 60); else delete it.lightOut; }   // 💡 at the last slide of the moment (10 Dec 2026)
        else if (Number.isInteger(m.slide) && m.slide >= 0) {             // 💡 a scene on one slide of this moment (the operator sees 💡 on it)
          it.slideLights ||= {}; if (m.id) it.slideLights[m.slide] = String(m.id).slice(0, 60); else delete it.slideLights[m.slide];
          if (!Object.keys(it.slideLights).length) delete it.slideLights;
        }
        else if (m.id) it.light = String(m.id); else delete it.light;
        break;
      }
      case 'message':
        live.message = String(m.value || '').slice(0, 200);
        if (['both', 'main', 'stage'].includes(m.to)) live.messageTo = m.to;
        break;
      case 'noText': live.noText = typeof m.value === 'boolean' ? m.value : !live.noText; break;
      case 'clearAll': Object.assign(live, { noText: false, blank: false, logo: false, background: '', message: '', countdown: null }); break;
      case 'countdown': {                            // { minutes } or { at: "10:00" } or { off: true }
        if (m.off) { live.countdown = null; break; }
        { const err = startCountdown(m); if (err) return reply({ type: 'error', error: err }); }
        break;
      }
      case 'serviceTimer': {                         // the whole service: planned minutes, counting down from the first song
        if (m.cmd === 'reset') live.serviceStart = 0;
        else if (m.cmd === 'start') live.serviceStart = Date.now();
        if ('minutes' in m) {
          const n = Number(m.minutes);
          if (m.minutes === null || m.minutes === '' || !(n > 0)) delete db.service.timerMinutes;   // back to the sum of the program
          else db.service = { ...db.service, timerMinutes: Math.min(600, Math.round(n)) };
          save();
        }
        break;
      }
      case 'video': {                                // ⏯ the buttons of the film on the screens (the rules: public/film.js)
        filmFollow();
        if (['play', 'pause', 'toggle', 'restart', 'seek'].includes(m.cmd)) {
          if (live.blank && live.video?.key && m.cmd !== 'pause') live.blank = false, filmBlack = false;   // ▶ on a film hidden by the black screen: it comes back
          live.video = filmCmd(live.video, m);
        }
        if (typeof m.muted === 'boolean') live.video = { ...live.video, muted: m.muted };
        break;
      }
      case 'autoAdvance': {                          // a presentation that changes by itself
        const it = db.setlist[m.item]; if (!it) break;
        const secs = Math.round(Number(m.seconds) || 0);
        if (secs > 0) { it.autoAdvance = Math.min(600, Math.max(2, secs)); it.loop = !!m.loop; } else { delete it.autoAdvance; delete it.loop; }
        save(); break;
      }
      case 'arrangement': {                          // operators may change slide layout only
        const it = db.setlist[m.item]; if (!it) break;
        it.arrangement = Array.isArray(m.value) ? m.value.map(v => String(v).slice(0, 40)).slice(0, 200) : undefined;   // one tag per slide: a long song has many
        if ('name' in m || !it.arrangement) it.arrangementName = it.arrangement && m.name ? String(m.name).slice(0, 40) : undefined;   // 🎼 which saved arrangement is used
        if (m.maxLines) it.maxLines = clamp(Number(m.maxLines), 1, 8);
        if ('background' in m) { it.background = String(m.background || ''); if (m.item === live.item && !slideBgOn) live.background = it.background; slideBgSeen = ''; }   // on screen now: at once
        save(); break;
      }
      case 'saveLook': {                             // 🎭 save the screens as they are now (new or over an existing Look)
        db.looks ||= []; const x = m.look || {}; const i = db.looks.findIndex(z => z.id === x.id);
        const take = x.take;                         // { stage, background, props }: what else to keep besides the hall text
        const src = take ? { ...x, main: db.display.main, ...(take.stage ? { stage: db.display.stage } : {}),
          ...(take.background ? { background: live.background || '' } : {}), ...(take.light && live.light?.id ? { light: live.light.id } : {}), ...(take.props ? { props: (db.props || []).filter(p => p.on).map(p => p.id) } : {}) } : x;
        const l = cleanLook(src, i >= 0 ? db.looks[i] : {});
        if (take && i >= 0) { if (!take.stage) delete l.stage; if (!take.background) delete l.background; if (!take.props) delete l.props; if (!take.light) delete l.light; }
        if (i >= 0) db.looks[i] = l; else if (db.looks.length < 30) db.looks.push(l);
        if (take) db.lookOn = l.id;
        save(); break;
      }
      case 'deleteLook': db.looks = (db.looks || []).filter(z => z.id !== m.id); if (db.lookOn === m.id) db.lookOn = null;
        for (const it of db.setlist) if (it.look === m.id) delete it.look; save(); break;
      case 'saveRoutes': {                           // 🎛 R4b: this card's routing, from the page that changed it (the default output stays local)
        db.audioRoutes = cleanRoutes(db.audioRoutes);
        if (putRoute(db.audioRoutes, m.key, m.preset)) save();
        break;
      }
      case 'saveStageLayout': {                      // 🧩 a stage layout, new or changed
        const l = cleanStageLayout(m.layout); db.stageLayouts ||= [];
        const i = db.stageLayouts.findIndex(x => x.id === l.id); if (i >= 0) db.stageLayouts[i] = l; else db.stageLayouts.push(l);
        if (m.use) db.stageLayoutOn = l.id;
        save(); break;
      }
      case 'deleteStageLayout': db.stageLayouts = (db.stageLayouts || []).filter(x => x.id !== m.id); if (db.stageLayoutOn === m.id) db.stageLayoutOn = null; save(); break;
      case 'stageLayout': db.stageLayoutOn = (db.stageLayouts || []).some(x => x.id === m.id) ? m.id : null; save(); break;     // null = the usual stage
      // ⚡ Comenzi: one button that does several things (the idea of ProPresenter's macros). The leader writes them,
      // anyone at the controls presses them. They run one action after the other, with the same rules as a button.
      case 'saveMacro': {
        if (!need(ws, 'leader')) return reply({ type: 'error', error: 'Doar liderul poate scrie comenzi.' });
        const x = cleanMacro(m.macro); db.macros ||= [];
        const i = db.macros.findIndex(z => z.id === x.id); if (i >= 0) db.macros[i] = x; else if (db.macros.length < 60) db.macros.push(x);
        save(); break;
      }
      case 'deleteMacro': {
        if (!need(ws, 'leader')) return reply({ type: 'error', error: 'Doar liderul poate șterge comenzi.' });
        db.macros = (db.macros || []).filter(z => z.id !== m.id);
        for (const z of db.macros) z.actions = z.actions.filter(a => !(a.do === 'macro' && a.id === m.id));
        for (const it of db.setlist) { if (it.macro === m.id) delete it.macro;
          if (it.slideMacros) { for (const k of Object.keys(it.slideMacros)) if (it.slideMacros[k] === m.id) delete it.slideMacros[k]; if (!Object.keys(it.slideMacros).length) delete it.slideMacros; } }
        save(); break;
      }
      case 'moveMacro': {
        if (!need(ws, 'leader')) return;
        const l = db.macros || [], i = l.findIndex(z => z.id === m.id), j = clamp(i + (Number(m.by) || 0), 0, l.length - 1);
        if (i < 0 || i === j) return; l.splice(j, 0, l.splice(i, 1)[0]); save(); break;
      }
      case 'proApi': {                               // 🎛 Settings → „Control din rețea”
        if (!need(ws, 'leader')) return reply({ type: 'error', error: 'Doar liderul poate porni controlul din rețea.' });
        const port = Math.round(Number(m.port) || 50001);
        if (port < 1024 || port > 65535 || port === PORT) return reply({ type: 'error', error: 'Alege un port între 1024 și 65535, altul decât ' + PORT });
        db.proApi = { on: !!m.on, port }; save(); proApiApply(); break;
      }
      // 💬 saved messages with fields ("Părinții lui {nume}…") and ⏱ timers with names, like in ProPresenter
      case 'saveMessage': {
        if (!need(ws, 'leader')) return reply({ type: 'error', error: 'Doar liderul poate salva mesaje.' });
        const x = m.message || {}, c = { id: String(x.id || crypto.randomUUID()).replace(/[^\w-]/g, '').slice(0, 40), name: String(x.name || x.text || 'Mesaj').trim().slice(0, 40),
          text: String(x.text || '').slice(0, 200), to: ['both', 'main', 'stage'].includes(x.to) ? x.to : 'both' };
        if (!c.text.trim()) return reply({ type: 'error', error: 'Scrie textul mesajului' });
        db.messages ||= []; const i = db.messages.findIndex(z => z.id === c.id); if (i >= 0) db.messages[i] = c; else if (db.messages.length < 40) db.messages.push(c);
        save(); break;
      }
      case 'deleteMessage': if (!need(ws, 'leader')) return; db.messages = (db.messages || []).filter(z => z.id !== m.id); save(); break;
      case 'showMessage': {                          // the saved text, with the fields filled in now ({ceas} and {timer:…} stay live)
        const msg = (db.messages || []).find(z => z.id === m.id); if (!msg) return reply({ type: 'error', error: 'Nu găsesc mesajul' });
        const v = m.values && typeof m.values === 'object' ? m.values : {};
        live.message = msg.text.replace(/\{([^}:]+)\}/g, (all, k) => (/^ceas$/i.test(k) ? all : String(v[k] ?? '').slice(0, 60))).slice(0, 240);
        live.messageTo = msg.to; break;
      }
      case 'saveTimer': {
        if (!need(ws, 'leader')) return reply({ type: 'error', error: 'Doar liderul poate face timere.' });
        const x = m.timer || {}, c = { id: String(x.id || crypto.randomUUID()).replace(/[^\w-]/g, '').slice(0, 40), name: String(x.name || 'Timer').trim().slice(0, 30) || 'Timer',
          kind: ['down', 'until', 'up'].includes(x.kind) ? x.kind : 'down', minutes: Math.min(600, Math.max(0.1, Number(x.minutes) || 5)), at: /^\d{1,2}:\d{2}$/.test(x.at || '') ? x.at : '10:00' };
        db.timers ||= []; const i = db.timers.findIndex(z => z.id === c.id); if (i >= 0) db.timers[i] = c; else if (db.timers.length < 20) db.timers.push(c);
        delete live.timers[c.id]; save(); break;
      }
      case 'deleteTimer': if (!need(ws, 'leader')) return; db.timers = (db.timers || []).filter(z => z.id !== m.id); delete live.timers[m.id]; save(); break;
      case 'timer': {                                // ▶ start · ■ stop · ↺ reset a named timer
        const t = (db.timers || []).find(z => z.id === m.id); if (!t) return reply({ type: 'error', error: 'Nu găsesc timerul' });
        const now = Date.now(), r = live.timers[t.id];
        if (m.cmd === 'reset') delete live.timers[t.id];
        else if (m.cmd === 'stop') { if (r && !r.stop) r.stop = now; }
        else if (r?.stop) { const pause = now - r.stop; live.timers[t.id] = { start: r.start + pause, ...(r.end ? { end: r.end + pause } : {}) }; }   // ▶ again: goes on from where it stopped
        else if (!r) {
          let end;
          if (t.kind === 'down') end = now + t.minutes * 60000;
          if (t.kind === 'until') { const [h, mm] = t.at.split(':').map(Number), d = new Date(); d.setHours(h, mm, 0, 0); if (d < now - 60000) d.setDate(d.getDate() + 1); end = +d; }
          live.timers[t.id] = { start: now, ...(end ? { end } : {}) };
        }
        break;
      }
      case 'audio': {                                // 🎵 play / pause / next / stop / fade / vol: the computer marked „redă aici” does it
        const A = live.audio, cmd = ['play', 'pause', 'next', 'stop', 'fade', 'vol'].includes(m.cmd) ? m.cmd : '';
        if (!cmd) break;
        if (Array.isArray(m.list)) A.list = m.list.map(x => path.basename(String(x))).filter(x => /\.(mp3|m4a|aac|wav|ogg|flac|aiff?)$/i.test(x)).slice(0, 200);
        if (Number.isInteger(m.i)) A.i = clamp(m.i, 0, Math.max(0, A.list.length - 1));
        if (Number.isFinite(+m.vol)) A.vol = Math.min(1, Math.max(0, +m.vol));
        if (typeof m.loop === 'boolean') A.loop = m.loop;
        if (cmd === 'next') A.i = A.list.length ? (A.i + 1) % A.list.length : 0;
        if (cmd === 'play' && !A.list.length) { A.list = fs.readdirSync(MEDIA_DIR).filter(x => /\.(mp3|m4a|aac|wav|ogg|flac|aiff?)$/i.test(x)).sort().slice(0, 200); A.i = 0; }
        if (cmd !== 'vol') { A.cmd = cmd === 'next' ? 'play' : cmd; A.at = Date.now(); A.playing = A.cmd === 'play'; }
        else A.volAt = Date.now();
        break;
      }
      case 'testPattern': live.test = ['grid', 'colors'].includes(m.value) && live.test !== m.value ? m.value : ''; break;   // 🎯 on / off
      case 'saveScreen': {                           // 🖥 a screen of its own: hall 2, lobby with announcements, stream for OBS
        if (!need(ws, 'leader')) return reply({ type: 'error', error: 'Doar liderul poate adăuga ecrane.' });
        const x = cleanScreen(m.screen); db.screens ||= [];
        const i = db.screens.findIndex(z => z.id === x.id); if (i >= 0) db.screens[i] = x; else if (db.screens.length < 12) db.screens.push(x);
        save(); break;
      }
      case 'deleteScreen': if (!need(ws, 'leader')) return; db.screens = (db.screens || []).filter(z => z.id !== m.id); if (db.screenOn) delete db.screenOn[m.id]; if (EL) try { openExtra(m.id); } catch {} save(); break;
      case 'itemMacro': {                            // ⚡ a command when this moment starts (null = none)
        const it = db.setlist[m.item]; if (!it) break;
        if (m.id && (db.macros || []).some(z => z.id === m.id)) it.macro = String(m.id); else delete it.macro;
        save(); break;
      }
      case 'slideMacro': {                           // ⚡ a command when this slide comes on the screens
        const it = db.setlist[m.item]; const n = Number(m.slide); if (!it || !Number.isInteger(n) || n < 0 || n > 500) break;
        it.slideMacros ||= {};
        if (m.id && (db.macros || []).some(z => z.id === m.id)) it.slideMacros[n] = String(m.id); else delete it.slideMacros[n];
        if (!Object.keys(it.slideMacros).length) delete it.slideMacros;
        save(); break;
      }
      case 'runMacro': { const mac = (db.macros || []).find(z => z.id === m.id); if (!mac) return reply({ type: 'error', error: 'Nu găsesc această comandă' });
        startMacro(mac, ws); return; }
      case 'testAction': {                           // „Testează” for one message to another machine (mixer, lights, Companion)
        if (!need(ws, 'leader')) return;
        const a = cleanAction(m.action); if (!a || !['http', 'udp', 'osc', 'tcp', 'artnet'].includes(a.do)) return reply({ type: 'actionTested', ok: false, result: 'Completează adresa și portul' });
        sendOut(a).then(r => { try { reply({ type: 'actionTested', ok: r === 'ok', result: r === 'ok' ? 'Trimis' : r }); } catch {} });
        return;
      }
      case 'addThemes': {                            // 🎨 the ready themes, next to the church's own Looks (none is replaced)
        if (!need(ws, 'operator')) return; db.looks ||= []; let n = 0;
        for (const t of THEMES) if (!db.looks.some(l => l.id === t.id) && db.looks.length < 30) { db.looks.push(cleanLook({ ...t, main: { ...db.display.main, ...t.main } })); n++; }
        reply({ type: 'toast', text: n ? `Am adăugat ${n} teme gata făcute lângă Looks-urile tale` : 'Temele gata făcute sunt deja în listă' });
        save(); break;
      }
      case 'applyLook': if (!applyLook(m.id)) return reply({ type: 'error', error: 'Nu găsesc acest Look' }); save(); break;
      case 'itemLook': {                             // a moment of the program switches to its Look when it goes live (sermon → 📖 Predică)
        const it = db.setlist[m.item]; if (!it) break;
        if (m.id && (db.looks || []).some(z => z.id === m.id)) it.look = m.id; else delete it.look;
        save(); break;
      }
      case 'wantScreen': wantScreenAt[m.kind === 'stage' ? 'stage' : 'main'] = Date.now(); break;   // „Deschide pe ecran” pressed: open it even with no monitor of its own
      case 'colorFix': {                             // 🎨 colour correction of the hall picture, for a projector whose colours drifted (one per computer)
        const f = {}; for (const k of ['r', 'g', 'b']) { const v = Number(m[k]); f[k] = Number.isFinite(v) ? Math.min(130, Math.max(30, Math.round(v))) : 100; }
        if (f.r === 100 && f.g === 100 && f.b === 100) delete db.display.main.fix; else db.display.main.fix = f;
        save(); break;
      }
      case 'display': {                              // look of the main / stage screen
        const screen = m.screen === 'stage' ? 'stage' : 'main';
        Object.assign(db.display[screen], cleanDisplay(screen, m.patch));
        db.lookOn = null;
        save(); break;
      }
      case 'itemDisplay': {                          // a song's own look on the main screen (null = use the general one)
        const it = db.setlist[m.item]; if (!it) break;
        it.display = m.patch ? cleanDisplay('main', m.patch) : undefined;
        save(); break;
      }
      case 'slideBg': {                              // 🖼 a background dropped on a slide: that section (all its slides, e.g. every Bridge) gets it
        const it = db.setlist[m.item]; if (!it) break;
        const key = String(m.key || '').slice(0, 80); if (!key) break;
        it.slideBgs ||= {};
        if (m.value) it.slideBgs[key] = String(m.value).slice(0, 500); else delete it.slideBgs[key];
        if (!Object.keys(it.slideBgs).length) delete it.slideBgs;
        slideBgSeen = '';                            // the slide on screen now gets it at once
        save(); break;
      }
      case 'dressProgram': {                         // 🎨 a background for every song + another one on its choruses (src/dress.js)
        let media = []; try { media = fs.readdirSync(MEDIA_DIR); } catch {}
        const items = db.setlist.map(it => { const song = it.kind === 'song' && db.songs.find(x => x.id === it.songId);
          return { kind: song ? 'song' : it.kind, title: song?.title || it.title || '', labels: song ? core.parseSong(song.body || '').map(c => c.label).filter(Boolean) : [], background: it.background, slideBgs: it.slideBgs }; });
        const todo = dressProgram(items, media, { overwrite: !!m.overwrite, theme: String(m.theme || '') });
        for (const c of todo) { const it = db.setlist[c.i]; if ('background' in c) it.background = c.background;
          if (c.slideBgs) { if (Object.keys(c.slideBgs).length) it.slideBgs = c.slideBgs; else delete it.slideBgs; } }
        const now = db.setlist[live.item]; if (todo.some(c => c.i === live.item) && now?.background && !slideBgOn) live.background = now.background;
        slideBgSeen = ''; save();
        reply({ type: 'toast', text: todo.length ? `Am pus fundaluri la ${todo.length} cântări (refrenele au altul, din același set). Înapoi (⌘Z) le scoate.` : 'Nu am avut ce schimba: cântările au deja fundaluri (sau nu sunt fundaluri).' });
        break;
      }
      case 'itemAtmosphere': {                       // 🎚 Atmosferă: the background AND the starting light of one moment, both or none (the rules: src/atmosfera.js)
        const req = String(m.req ?? '').slice(0, 40);
        const mediaOk = n => n === path.basename(n) && !n.startsWith('.') && !!TYPES[path.extname(n).toLowerCase()] && fs.existsSync(path.join(MEDIA_DIR, n));
        const sceneOk = id => [...(db.lights?.scenes || []), ...lights.snapshot().scenes].some(z => z.id === id);
        const r = atmosphereCheck(m, { setlist: db.setlist, liveItem: live.item, church: activeChurch()?.id || '', program: db.service?.planId || '', mediaOk, sceneOk });
        if (!r.ok) return reply({ type: 'atmosphere', ok: false, req, code: r.code, error: r.error });   // refused whole: nothing was touched, no undo step
        atmosphereApply(db.setlist[r.index], r.patch);
        save(); reply({ type: 'atmosphere', ok: true, req, id: m.id, item: r.index });
        break;
      }
      case 'itemBackground': {                       // pin a background to one song in the plan
        const it = db.setlist[m.item]; if (!it) break;
        it.background = String(m.value || '');
        if (m.item === live.item) live.background = it.background;
        save(); break;
      }
      case 'collect': {                              // 💝 the song after the collection: words at the top, the QR code under them
        const it = db.setlist[m.item]; if (!it) break;
        if (m.on) {
          if (!db.collectQr) return reply({ type: 'error', error: 'Încarcă întâi codul QR (📷 Schimbă QR-ul)' });
          it.display = cleanDisplay('main', { ...(it.display || {}), valign: 'top', upper: true, size: Math.min(it.display?.size || 5, 5) });
          it.layers = [...(it.layers || []).filter(l => l.id !== 'colecta-qr'), ...cleanLayers([{ id: 'colecta-qr', type: 'image', name: 'QR colectă', src: db.collectQr, fit: 'contain', x: 34, y: 34, w: 32, h: 60, anim: 'fade' }])];
          it.collect = true;
        } else {
          it.layers = (it.layers || []).filter(l => l.id !== 'colecta-qr'); if (!it.layers.length) delete it.layers;
          if (it.display) { const { valign, upper, size, ...rest } = it.display; it.display = Object.keys(rest).length ? rest : undefined; }
          delete it.collect;
        }
        save(); break;
      }
      case 'collectQr': {                            // 💝 a new QR code: every collection song (now and later) shows it
        const name = path.basename(String(m.name || '')); if (!name || !fs.existsSync(path.join(MEDIA_DIR, name))) return reply({ type: 'error', error: 'Nu găsesc imaginea' });
        db.collectQr = name;
        for (const it of db.setlist) for (const l of it.layers || []) if (l.id === 'colecta-qr') l.src = name;
        save(); break;
      }
      case 'slideLayers': {                          // 🧱 layers of one slide, the whole song, or every item of the program
        const it = db.setlist[m.item]; if (!it) break;
        const L = m.layers == null ? null : cleanLayers(m.layers);
        if (m.scope === 'all') for (const x of db.setlist) { if (L?.length) x.layers = structuredClone(L); else delete x.layers; delete x.slideLayers; }
        else if (m.scope === 'song') { if (L?.length) it.layers = L; else delete it.layers; delete it.slideLayers; }
        else {
          const n = Number(m.slide); if (!Number.isInteger(n) || n < 0 || n > 500) break;
          it.slideLayers ||= {};
          if (L) it.slideLayers[n] = L; else delete it.slideLayers[n];          // [] = nothing on this slide, even if the song has layers
          if (!Object.keys(it.slideLayers).length) delete it.slideLayers;
        }
        save(); break;
      }
      case 'saveProp': {                             // 🏷 a Prop: layers shown over everything, switched on and off by hand
        db.props ||= []; const x = m.prop || {};
        const clean = { id: String(x.id || crypto.randomUUID()).replace(/[^\w-]/g, '').slice(0, 40), name: String(x.name || 'Prop').slice(0, 40), on: !!x.on, layers: cleanLayers(x.layers),
          ...(+x.hideAfter > 0 ? { hideAfter: Math.min(600, Math.round(+x.hideAfter)) } : {}), ...(x.lower ? { lower: String(x.lower).slice(0, 20) } : {}) };   // 📺 a band at the bottom can hide by itself
        const i = db.props.findIndex(z => z.id === clean.id); if (i >= 0) db.props[i] = clean; else db.props.push(clean);
        propTimer(clean); save(); break;
      }
      case 'deleteProp': db.props = (db.props || []).filter(z => z.id !== m.id); save(); break;
      case 'toggleProp': { const pr = (db.props || []).find(z => z.id === m.id); if (pr) { pr.on = typeof m.on === 'boolean' ? m.on : !pr.on; propTimer(pr); } save(); break; }
      case 'propsOff': for (const pr of db.props || []) pr.on = false; save(); break;
      case 'slideStyle': {                           // look of one slide, the whole song, or every song
        const it = db.setlist[m.item]; if (!it) break;
        if (m.scope === 'all') { Object.assign(db.display.main, cleanDisplay('main', m.patch)); for (const x of db.setlist) { delete x.display; delete x.slideStyles; } }
        else if (m.scope === 'song') { it.display = m.patch ? cleanDisplay('main', m.patch) : undefined; delete it.slideStyles; }
        else {
          const n = Number(m.slide); if (!Number.isInteger(n) || n < 0 || n > 500) break;
          it.slideStyles ||= {};
          if (m.patch) it.slideStyles[n] = cleanDisplay('main', m.patch); else delete it.slideStyles[n];
        }
        save(); break;
      }
      case 'slideWords': {                           // ✏️ the words of one slide as chosen in the editor (colour, size, effect, stressed)
        const it = db.setlist[m.item], n = Number(m.slide); if (!it || !Number.isInteger(n) || n < 0 || n > 500) break;
        const w = cleanDisplay('main', { words: m.words }).words;
        it.slideWords ||= {}; if (w) it.slideWords[n] = w; else delete it.slideWords[n];
        if (!Object.keys(it.slideWords).length) delete it.slideWords;
        save(); break;
      }
      case 'copyLook': {                             // 🎨 the look of this moment (text, Look, background) on every song of the program, or on every moment
        const it = db.setlist[m.item]; if (!it) break;
        for (const x of db.setlist) {
          if (x === it || (m.to !== 'all' && x.kind !== 'song') || (m.to === 'all' && x.slides?.length && !x.texts?.length)) continue;   // a picture presentation keeps its pictures
          if (it.display) x.display = { ...it.display }; else delete x.display;
          delete x.slideStyles;
          if (it.look) x.look = it.look; else delete x.look;
          if (m.background !== false) x.background = it.background || '';
        }
        save(); break;
      }
      case 'slideSection': {                         // Strofa / Refren / Bridge… for the section this slide belongs to
        const it = db.setlist[m.item]; if (!it || it.kind !== 'song') break;
        const song = db.songs.find(x => x.id === it.songId); if (!song) break;
        const hit = slideSource(it, song, m.slide); if (!hit) break;
        const label = String(m.label || '').trim().slice(0, 30);
        if (!label) return reply({ type: 'error', error: 'Alege un nume pentru secțiune' });
        if (hit.sec.label === label) break;
        if (splitAtSlide(song, hit, label) === null) return reply({ type: 'error', error: 'Nu am găsit secțiunea în cântare. Schimb-o din Editor.' });
        save(); break;
      }
      case 'tagSlides': {                            // drop a tag on a slide; with cascade it also goes on the slides after it
        const it = db.setlist[m.item]; if (!it || it.kind !== 'song') break;
        const song = db.songs.find(x => x.id === it.songId); if (!song) break;
        const label = String(m.label || '').trim().slice(0, 30); if (!label) break;
        const hit = slideSource(it, song, m.slide); if (!hit) break;
        const old = hit.sec.label;
        // the slides after it that still have the same tag (or none) get the new tag too, until a different tag starts
        const next = [];
        if (m.cascade) {
          for (let j = Number(m.slide) + 1; ; j++) {
            const h = slideSource(it, song, j); if (!h) break;
            if (h.sec === hit.sec) continue;                       // rest of the same section
            if (h.sec.label !== old && h.sec.label !== '') break;
            if (old !== '' && h.sec.label === '') break;
            if (!next.includes(h.sec)) next.push(h.sec);
          }
        }
        const parsedBefore = hit.parsed;
        const nextLines = next.map(sec => ({ lines: sec.lines, occ: core.occurrenceOf(parsedBefore, parsedBefore.indexOf(sec)) }));
        if (old !== label || hit.from > 0) {
          const k = splitAtSlide(song, m.cascade ? { ...hit, to: hit.sec.lines.length } : hit, label);
          if (k === null) return reply({ type: 'error', error: 'Nu am găsit slide-ul în cântare.' });
        }
        for (const { lines, occ } of nextLines) song.body = core.setSectionLabel(song.body, lines, label, occ);
        song.updatedAt = new Date().toISOString();
        save(); break;
      }
      case 'autoLabel': {                            // name the sections by itself: chorus = what comes back, the rest verses
        const it = db.setlist[m.item]; if (!it || it.kind !== 'song') break;
        const song = db.songs.find(x => x.id === it.songId); if (!song) break;
        const before = core.parseSong(song.body).filter(sec => !sec.label).length;
        const body = stdBody(core.stripRepeatMarks(core.autoLabel(core.labelStanzas(song.body))));   // site marks ("1.", "R:", "/: :/") become tags
        if (body !== song.body) { song.body = body; song.updatedAt = new Date().toISOString(); }
        if (!song.arrangement?.length) { const order = core.autoArrangement(song.body); if (order) song.arrangement = order; }
        save();
        reply({ type: 'autoLabeled', named: before, title: song.title });
        break;
      }
      case 'setEnglish': {                           // 🇬🇧 the English version of a Romanian song (the library stays Romanian)
        const song = db.songs.find(x => x.id === m.songId); if (!song) break;
        const text = String(m.body || '').slice(0, 20000);
        if (text.trim()) { song.en = stdBody(core.normalizeImported(text)); song.enTitle = String(m.title || '').slice(0, 120); song.enSource = String(m.source || '').slice(0, 300); }
        else { delete song.en; delete song.enTitle; delete song.enSource; }
        song.updatedAt = new Date().toISOString(); save(); reply({ type: 'englishSet', songId: song.id, on: !!song.en }); break;
      }
      case 'itemBilingual': {                        // 🌐 this song in the program: Romanian with English under it
        const it = db.setlist[m.item]; if (!it || it.kind !== 'song') break;
        if (m.on) it.bilingual = true; else delete it.bilingual;
        save(); break;
      }
      case 'libraryTidy': {                          // ✨ the whole library: capital letter on every line, 2 lines per slide, then ♪ chords
        if (!need(ws, 'leader')) return reply({ type: 'error', error: 'Doar liderul poate schimba toată biblioteca.' });
        libraryBackup();
        let caps = 0;
        for (const song of db.songs) { const b = core.capLines(song.body); if (b !== song.body) { song.body = b; song.updatedAt = new Date().toISOString(); caps++; } }
        const lines = Math.min(8, Math.max(1, Number(m.lines) || 2));
        db.linesDefault = lines;                     // every song without its own choice: 2 lines per slide
        for (const it of db.setlist) delete it.maxLines;
        for (const sv of db.plan?.services || []) for (const it of sv.items || []) delete it.maxLines;
        save();
        const started = m.chords !== false && !chordsJob.running ? (runChordsJob(db.songs), true) : false;
        reply({ type: 'libraryTidied', caps, lines, songs: db.songs.length, chords: started });
        break;
      }
      case 'standardLabels': {                       // 🏷 every song: Verse 1 / Chorus / Verse 2 / Bridge…, order V1 C V2 C… where none
        if (!need(ws, 'leader')) return reply({ type: 'error', error: 'Doar liderul poate schimba toată biblioteca.' });
        try { fs.writeFileSync(path.join(DATA_DIR, `library.backup-${Date.now()}.json`), JSON.stringify(db)); } catch {}
        db.labelStd = 'en';
        let changed = 0, ordered = 0;
        for (const song of db.songs) {
          // names for unnamed blocks too, but only when the blocks stay the same (programs point at blocks by number)
          const n0 = core.parseSong(song.body).length, same = b => core.parseSong(b).length === n0;
          const full = stdBody(core.stripRepeatMarks(core.autoLabel(core.labelStanzas(core.normalizeImported(song.body)))));
          const named = stdBody(core.autoLabel(song.body));
          const body = same(full) ? full : same(named) ? named : stdBody(song.body);
          if (body !== song.body) { song.body = body; song.updatedAt = new Date().toISOString(); changed++; }
          if (song.arrangement?.length) song.arrangement = stdOrder(song.arrangement);
          else { const order = core.autoArrangement(song.body); if (order) { song.arrangement = order; ordered++; } }
          if (song.arrangements) for (const k of Object.keys(song.arrangements)) song.arrangements[k] = stdOrder(song.arrangements[k]);
        }
        const fixItems = items => { for (const it of items || []) if (it.arrangement?.length) it.arrangement = stdOrder(it.arrangement); };
        fixItems(db.setlist); for (const sv of db.plan?.services || []) fixItems(sv.items);
        for (const c of Object.values(db.churchData || {})) { fixItems(c.setlist); for (const sv of c.plan?.services || []) fixItems(sv.items); }
        save(); reply({ type: 'standardized', changed, ordered, total: db.songs.length });
        break;
      }
      case 'saveArrangement': case 'deleteArrangement': {   // 🎼 named arrangements of a song, like ProPresenter
        const song = db.songs.find(x => x.id === m.songId); if (!song) break;
        const name = String(m.name || '').trim().slice(0, 40); if (!name) break;
        song.arrangements ||= {};
        if (m.type === 'deleteArrangement') delete song.arrangements[name];
        else song.arrangements[name] = (Array.isArray(m.value) ? m.value : []).map(v => String(v).slice(0, 40)).slice(0, 200);
        if (!Object.keys(song.arrangements).length) delete song.arrangements;
        song.updatedAt = new Date().toISOString(); save(); break;
      }
      case 'setAutoPrep': { if (!need(ws, 'leader')) return reply({ type: 'error', error: 'Doar liderul poate schimba asta.' }); db.autoPrep = !!m.on; save(); if (m.on) setTimeout(prepLibrary, 5000).unref?.(); break; }
      case 'careList': reply({ type: 'careList', items: (db.care?.items || []).map((x, i) => ({ i, kind: x.kind, title: x.title || '', from: x.from, to: x.to, key: x.key, n: x.n, url: x.url, mb: x.mb, names: x.names })), ...careSummary() }); break;
      case 'careApply': case 'careDismiss': {
        if (!need(ws, 'leader')) return reply({ type: 'error', error: 'Doar liderul poate schimba biblioteca.' });
        const sel = Array.isArray(m.sel) ? m.sel.map(Number).filter(Number.isInteger) : null;
        if (m.type === 'careDismiss') { careDismiss(sel); return reply({ type: 'careDone', dismissed: true, ...careSummary() }); }
        return reply({ type: 'careDone', ...careApply(sel), ...careSummary() });
      }
      case 'careNow': { if (!need(ws, 'leader')) return; careRun({ force: true }); reply({ type: 'care', ...careSummary(), running: true }); break; }
      case 'careUndo': {
        const x = db.songs.find(y => y.id === m.id), u = careUndo.get(m.id); if (!x || !u) break;
        x.body = u.body; x.key = u.key; x.careNo = [...new Set([...(x.careNo || []), 'chords'])]; x.updatedAt = new Date().toISOString(); careUndo.delete(m.id); save(); break;
      }
      case 'mergeDuplicates': {                      // 👯 by hand, from the button under the song list (also what the open program uses)
        if (!need(ws, 'leader')) return reply({ type: 'error', error: 'Doar liderul poate schimba toată biblioteca.' });
        const r = m.count ? { count: true, removed: (() => { const p = core.similarSongs(db.songs.map(x => x.body), 0.85); return new Set(p.map(x => x[1])).size; })() } : mergeDuplicates();
        reply({ type: 'duplicates', ...r }); if (m.count) return;
        break;
      }
      case 'cleanLibrary': {                         // every song: site marks -> tags, no "/: :/", names for blocks, chorus after each verse
        if (!need(ws, 'leader')) return reply({ type: 'error', error: 'Doar liderul poate curăța toată biblioteca.' });
        try { fs.writeFileSync(path.join(DATA_DIR, `library.backup-${Date.now()}.json`), JSON.stringify(db)); } catch {}
        let changed = 0, ordered = 0;
        for (const song of db.songs) {
          const body = stdBody(core.normalizeImported(song.body));
          if (body !== song.body) { song.body = body; song.updatedAt = new Date().toISOString(); changed++; }
          if (!song.arrangement?.length) { const order = core.autoArrangement(song.body); if (order) { song.arrangement = order; ordered++; } }
        }
        save(); reply({ type: 'cleaned', changed, ordered, total: db.songs.length });
        break;
      }
      case 'setGuide': {                             // 🎧 track virtual: where each section starts, in bars (no audio is kept)
        const it = db.setlist[m.item]; const song = it?.kind === 'song' && db.songs.find(x => x.id === it.songId); if (!song) break;
        song.guide = (Array.isArray(m.marks) ? m.marks : []).slice(0, 80).map(x => ({ bar: Math.max(0, Math.min(999, Math.round(Number(x.bar) || 0))), p: Math.max(0, Math.min(80, Math.round(Number(x.p) || 0))) }))
          .filter((x, i, a) => a.findIndex(y => y.p === x.p) === i).sort((a, b) => a.bar - b.bar);
        song.updatedAt = new Date().toISOString(); break;
      }
      case 'setStems': case 'setCues': {             // multitrack: the stems of a song and the moments where each slide starts
        const it = db.setlist[m.item]; if (!it || it.kind !== 'song') break;
        const song = db.songs.find(x => x.id === it.songId); if (!song) break;
        if (m.type === 'setStems') {
          song.stems = (Array.isArray(m.stems) ? m.stems : []).slice(0, 24).map(x => ({
            file: path.basename(String(x.file || '')), name: String(x.name || '').slice(0, 30),
            vol: Math.min(1.5, Math.max(0, Number(x.vol ?? 1))), muted: !!x.muted, pan: Math.min(1, Math.max(-1, Number(x.pan) || 0)),
            ...(cleanVol(x.env) ? { env: cleanVol(x.env) } : {}),   // 〰 the track's own volume line (track seconds), part of the song's arrangement
            ...stemClips(x),                                  // ✂ point 9 step 4: cut in clips (the original stays in src)
          })).filter(x => x.file && fs.existsSync(path.join(MEDIA_DIR, x.file)));
        } else {
          song.cues = (Array.isArray(m.cues) ? m.cues : []).slice(0, 300)
            .map(c => ({ t: Math.max(0, Math.round(Number(c.t) * 100) / 100), slide: Math.max(0, Math.floor(Number(c.slide) || 0)), ...(c.mark ? { mark: true } : {}),
              // 🗺 etapa 8 (Song Map): how sure, where from, locked by a person; a slide moved by hand
              ...(c.mark && Number.isFinite(Number(c.conf)) && c.conf !== null ? { conf: Math.max(0, Math.min(1, Math.round(Number(c.conf) * 100) / 100)) } : {}),
              ...(c.mark && /^(ghid|muzica|pauze|ableton|mana|invatat)$/.test(c.src || '') ? { src: c.src } : {}), ...(c.mark && c.lock ? { lock: true } : {}), ...(!c.mark && c.fix ? { fix: true } : {}),
              ...(c.song ? { song: String(c.song).slice(0, 60), label: String(c.label || '').slice(0, 40) } : {}) }))   // a part of another song sung on these tracks
            .filter(c => Number.isFinite(c.t)).sort((a, b) => a.t - b.t);
          song.cueOrder = it.arrangement || song.arrangement || null;   // the order the cues were made with
        }
        song.updatedAt = new Date().toISOString();
        save(); break;
      }
      case 'setTrack': {                             // a backing track (audio file in the media folder) for the song
        const it = db.setlist[m.item]; if (!it || it.kind !== 'song') break;
        const song = db.songs.find(x => x.id === it.songId); if (!song) break;
        const name = path.basename(String(m.track || ''));
        if (name && !fs.existsSync(path.join(MEDIA_DIR, name))) return reply({ type: 'error', error: 'Fișierul nu există' });
        song.track = name || undefined; song.updatedAt = new Date().toISOString();
        save(); break;
      }
      case 'setBpm': {                               // tempo for this program (the library keeps its own)
        const it = db.setlist[m.item]; if (!it) break;
        const song = it.kind === 'song' && db.songs.find(x => x.id === it.songId);
        if ('offset' in m && song) song.beatOffset = Math.max(0, Math.round(Number(m.offset) * 1000) / 1000) || 0;   // where the first beat falls in the tracks
        // a song with tracks and no known track tempo: the BPM typed is the tracks' own (before, the library's old BPM became
        // the tracks' tempo and the new one stretched them)
        if ('bpm' in m && song?.stems?.length && !song.trackBpm) { const b = Math.round(Number(m.bpm) * 100) / 100; if (b >= 30 && b <= 300) { song.trackBpm = b; song.bpm = Math.round(b); it.bpm = undefined; save(); break; } }
        if ('bpm' in m) {
          const b = Math.round(Number(m.bpm));
          if (song && !song.bpm && b >= 30 && b <= 300) { song.bpm = b; it.bpm = undefined; }   // the first tempo given is the song's own
          else it.bpm = b >= 30 && b <= 300 && b !== song?.bpm ? b : undefined;
        }
        save(); break;
      }
      case 'trackBase': {                            // 🎯 the key / exact tempo / bar 1 of the recorded tracks (detected or told)
        const it = db.setlist[m.item]; const song = it?.kind === 'song' && db.songs.find(x => x.id === it.songId); if (!song) break;
        const was = song.trackMap?.was || song.bpm;   // ⏱ the library's tempo, for „⚠ 127 (era 128)”
        if ('key' in m) { const k = String(m.key || '').trim(); if (k && !core.KEYS.includes(k)) return reply({ type: 'error', error: 'Ton necunoscut: ' + k }); song.trackKey = k || undefined;
          if (k && !core.originalKey(song.key, song.body)) song.key = k; }   // 🎚 12 Dec 2026: a song with tracks but no chords: the tracks' key is its key, so it can be transposed
        if ('bpm' in m) {                            // the tracks' tempo is the song's tempo: nothing gets stretched by itself
          const b = Math.round(Number(m.bpm) * 100) / 100; song.trackBpm = b >= 30 && b <= 300 ? b : undefined;
          if (song.trackBpm) { song.bpm = Math.round(song.trackBpm); if (it.bpm && Math.abs(it.bpm - song.trackBpm) < 0.6) it.bpm = undefined; }
        }
        if ('beats' in m) { const n = Number(m.beats); song.trackBeats = [2, 3, 4, 6].includes(n) ? n : undefined; }   // the time signature (2/4, 3/4…)
        if ('offset' in m) song.beatOffset = Math.max(0, Math.round(Number(m.offset) * 1000) / 1000) || 0;
        if ('map' in m) {                            // ⏱ A2: tempo changes (jumps, ramps) and meter changes; its first segment IS trackBpm / trackBeats / beatOffset
          const mp = cleanMap(m.map); if (mp && was && Math.abs(was - mp.tempo[0].bpm) >= 0.5) mp.was = was; else if (mp) delete mp.was; song.trackMap = mp || undefined;
          if (mp) { song.trackBpm = mp.tempo[0].bpm; song.bpm = Math.round(mp.tempo[0].bpm); if ([2, 3, 4, 6].includes(mp.meter[0].beats)) song.trackBeats = mp.meter[0].beats; song.beatOffset = mp.offset; }
        }
        song.updatedAt = new Date().toISOString(); save(); break;
      }
      case 'setKey': {                               // key for this program; chords on the stage follow it
        const it = db.setlist[m.item]; if (!it || it.kind !== 'song') break;
        const k = String(m.key || '').trim();
        if (k && !core.KEYS.includes(k)) return reply({ type: 'error', error: 'Ton necunoscut: ' + k });
        const sg = db.songs.find(x => x.id === it.songId);       // first change on a song with tracks: the key until now is the tracks' key
        if (sg?.stems?.length && !sg.trackKey) sg.trackKey = it.key || core.originalKey(sg.key, sg.body) || '';
        it.key = k;
        save(); break;
      }
      case 'removeSlide': {                          // take one slide out of this program (the song in the library stays whole)
        const it = db.setlist[m.item]; if (!it || it.kind !== 'song') break;
        const song = db.songs.find(x => x.id === it.songId); if (!song) break;
        let hit = slideSource(it, song, m.slide); if (!hit) break;
        if (!(hit.from === 0 && hit.to === hit.sec.lines.length)) {      // part of a longer section: make it its own section first
          if (splitAtSlide(song, hit, hit.sec.label) === null) return reply({ type: 'error', error: 'Nu am putut scoate slide-ul.' });
          hit = slideSource(it, song, m.slide);
        }
        const order = core.arrangementIndexes(core.parseSong(song.body), it.arrangement || song.arrangement);
        order.splice(hit.pos, 1);
        it.arrangement = order;
        if (it.slideStyles) it.slideStyles = shiftSlides(it.slideStyles, m.slide, -1);
        if (it.slideText) it.slideText = shiftSlides(it.slideText, m.slide, -1);
        if (it.slideLayers) it.slideLayers = shiftSlides(it.slideLayers, m.slide, -1);
        bgSlides(it, o => shiftSlides(o, Number(m.slide), -1));
        if (live.item === m.item && live.slide >= slidesFor(m.item).length) live.slide = Math.max(0, slidesFor(m.item).length - 1);
        save(); break;
      }
      case 'moveSlide': {                            // drag a slide somewhere else in the song (only in this program)
        const it = db.setlist[m.item]; if (!it || it.kind !== 'song') break;
        const song = db.songs.find(x => x.id === it.songId); if (!song) break;
        const from = Number(m.from), to = Number(m.to); if (!Number.isInteger(from) || !Number.isInteger(to) || from === to) break;
        // the slide and the one it goes next to become sections of their own, so exactly that slide moves
        for (const n of [from, to]) { const h = slideSource(it, song, n); if (h && !(h.from === 0 && h.to === h.sec.lines.length)) splitAtSlide(song, h, h.sec.label); }
        const a = slideSource(it, song, from), b = slideSource(it, song, to); if (!a || !b) break;
        const order = core.arrangementIndexes(core.parseSong(song.body), it.arrangement || song.arrangement);
        const [tok] = order.splice(a.pos, 1);
        const at = b.pos > a.pos ? b.pos : b.pos;    // after removing, the target moved up by one when it was below
        order.splice(to > from ? at : b.pos, 0, tok);
        it.arrangement = order;
        const move = map => { if (!map) return map; const arr = []; const n = Math.max(from, to) + 1;
          for (let i = 0; i < n; i++) arr.push(map[i]); const [x] = arr.splice(from, 1); arr.splice(to, 0, x);
          const out = { ...map }; for (let i = 0; i < n; i++) { if (arr[i] === undefined) delete out[i]; else out[i] = arr[i]; } return out; };
        it.slideStyles = move(it.slideStyles); it.slideLayers = move(it.slideLayers); if (it.slideText) it.slideText = move(it.slideText);
        bgSlides(it, move);
        save(); break;
      }
      case 'slidesAsSections': {                     // 🎼 18 Dec 2026, like ProPresenter: every slide of the song is its own block
        // (a 6-line chorus at 2 lines a slide = 3 „Refren” blocks), so in Structură each slide has its own tag and can
        // be dragged alone. The words and what plays do not change; every order (this one, the saved ones, other programs) follows.
        // m.order (optional): the new order of this program, as [block, slide] pairs counted BEFORE the split; it is mapped
        // here, after the split, so it lands right even when a block could not be split.
        const it = db.setlist[m.item]; if (!it || it.kind !== 'song') break;
        const song = db.songs.find(x => x.id === it.songId); if (!song) break;
        const max = Math.max(1, Math.min(12, Math.round(Number(m.max) || it.maxLines || db.linesDefault || 4)));
        let parsed = core.parseSong(song.body);
        const map = [], total = parsed.length;       // map[old block][slide] = the new block that holds that slide
        for (let k = 0, cur = 0; k < total; k++) {   // top to bottom: what is above is already in small blocks, so a
          const sec = parsed[cur], n = sec.lines.length;     // repeated chorus further down is never cut in the wrong place
          const parts = sec.label ? Math.max(1, Math.ceil(n / max)) : 1, size = Math.ceil(n / parts);
          const got = [cur];
          for (let i = 1; i < parts; i++) {
            const now = core.parseSong(song.body), s2 = now[cur];
            if (splitAtSlide(song, { sec: s2, from: 0, to: size, parsed: now, k: cur }, s2.label) === null) break;
            cur++; got.push(cur);
          }
          map.push(Array.from({ length: parts }, (_, i) => got[Math.min(i, got.length - 1)]));
          cur++; parsed = core.parseSong(song.body);
        }
        if (Array.isArray(m.order)) {
          const toks = []; let prev = null;
          for (const x of m.order.slice(0, 200)) { const v = map[x?.[0]]?.[x?.[1]]; if (!Number.isInteger(v)) continue;
            if (prev && prev.v === v && prev.k === x[0] && prev.p !== x[1]) continue;   // two slides of a block that stayed whole: it plays once
            toks.push('#' + v); prev = { v, k: x[0], p: x[1] }; }
          it.arrangement = toks.slice(0, 200); it.arrangementName = undefined;
          const nm = String(m.saveAs || '').trim().slice(0, 40);   // ＋ Salvează ordinea ca…: saved on the song with that name
          if (nm) { song.arrangements ||= {}; song.arrangements[nm] = [...it.arrangement]; it.arrangementName = nm; }
        }
        save(); break;
      }
      case 'duplicateSlide': {                       // play this slide once more, right after itself (only in this program)
        const it = db.setlist[m.item]; if (!it || it.kind !== 'song') break;
        const song = db.songs.find(x => x.id === it.songId); if (!song) break;
        let hit = slideSource(it, song, m.slide); if (!hit) break;
        let k = hit.k;
        const whole = hit.from === 0 && hit.to === hit.sec.lines.length;
        if (!whole) {                                // part of a longer section: make it a section of its own first
          k = splitAtSlide(song, hit, hit.sec.label);
          if (k === null) return reply({ type: 'error', error: 'Nu am putut copia slide-ul. Încearcă din Editor.' });
          hit = slideSource(it, song, m.slide);
        }
        const order = core.arrangementIndexes(core.parseSong(song.body), it.arrangement || song.arrangement);
        order.splice(hit.pos + 1, 0, '#' + k);
        it.arrangement = order;
        // looks and layers set on later slides move one place down; the copy gets the same ones
        if (it.slideStyles) it.slideStyles = shiftSlides(it.slideStyles, m.slide, 1);
        if (it.slideText) it.slideText = shiftSlides(it.slideText, m.slide, 1);
        if (it.slideLayers) it.slideLayers = shiftSlides(it.slideLayers, m.slide, 1);
        if (it.slideLights) it.slideLights = shiftSlides(it.slideLights, Number(m.slide), 1);   // 19 Dec 2026: lights keep their slides too
        bgSlides(it, o => shiftSlides(o, Number(m.slide), 1));
        // ➕ 17 Dec 2026 („Slide nou”): the copy comes in empty, for the operator to write on it (only in this program)
        if (m.empty) it.slideText = { ...(it.slideText || {}), [Math.floor(Number(m.slide)) + 1]: '' };
        save(); break;
      }
      case 'padSlides': {                            // 🎬 19 Dec 2026: an empty slide (only the background) before and after the words,
        const it = db.setlist[m.item]; if (!it || it.kind !== 'song' || it.padded) break;   // so a track starts and ends on the background (once)
        const n = slidesFor(m.item).length; if (!n) break;
        handleMessage(ws, { type: 'duplicateSlide', item: m.item, slide: n - 1, empty: true });
        handleMessage(ws, { type: 'duplicateSlide', item: m.item, slide: 0 });
        if (slidesFor(m.item).length !== n + 2) break;
        it.slideText = { ...(it.slideText || {}), 0: '' }; it.padded = true; save(); break;
      }
      case 'slideCopyText': {                        // ➕ 12 Dec 2026: this slide shows the words of another slide (only in this program)
        const it = db.setlist[m.item]; if (!it || it.kind !== 'song') break;
        const song = db.songs.find(x => x.id === it.songId); if (!song) break;
        const from = Math.floor(Number(m.from)), to = Math.floor(Number(m.slide)); if (!(from >= 0) || !(to >= 0)) break;
        let text = it.slideText?.[from];
        if (typeof text !== 'string') { const h = slideSource(it, song, from); if (!h) break; text = h.sec.lines.slice(h.from, h.to).join('\n'); }
        if (!slideSource(it, song, to)) break;
        it.slideText = { ...(it.slideText || {}), [to]: text }; save(); break;
      }
      case 'breakSlide': {                           // ✂ like Reflow in ProPresenter: a new slide starts at this line
        const it = db.setlist[m.item]; if (!it || it.kind !== 'song') break;
        const song = db.songs.find(x => x.id === it.songId); if (!song) break;
        let hit = slideSource(it, song, m.slide); if (!hit) break;
        const line = Math.round(Number(m.line) || 0);
        if (line <= 0 || line >= hit.to - hit.from) return reply({ type: 'error', error: 'Pune cursorul între două rânduri ca să rupi slide-ul acolo.' });
        // only this slide is cut: first it becomes a section of its own (the slides around it stay exactly as they were),
        // then it is cut at the cursor; the parts keep the same name, so arrangements by name keep them, numbered ones are renumbered
        if (!(hit.from === 0 && hit.to === hit.sec.lines.length)) {
          if (splitAtSlide(song, hit, hit.sec.label || 'Verse') === null) return reply({ type: 'error', error: 'Nu am putut rupe slide-ul.' });
          hit = slideSource(it, song, m.slide); if (!hit) break;
        }
        if (splitAtSlide(song, { ...hit, from: line, to: hit.sec.lines.length }, hit.sec.label || 'Verse') === null) return reply({ type: 'error', error: 'Nu am putut rupe slide-ul.' });
        save(); reply({ type: 'broken', slide: Number(m.slide) }); break;
      }
      case 'reflow': {                               // ✂ / ⤒ in the Editor's structure (Reflow in ProPresenter): cut a section at a line, or join it with the next
        const song = db.songs.find(x => x.id === m.songId); if (!song) break;
        const parsed = core.parseSong(song.body), k = Math.round(Number(m.section)), sec = parsed[k];
        if (!sec) return reply({ type: 'error', error: 'Cântarea s-a schimbat între timp. Deschide-o din nou în Editor.' });
        if (m.join) {
          const next = parsed[k + 1];
          if (!next || (next.label && next.label.toLowerCase() !== sec.label.toLowerCase())) return reply({ type: 'error', error: 'Se unesc doar două părți ale aceleiași secțiuni.' });
          const body = core.joinSections(song.body, k); if (body === song.body) return reply({ type: 'error', error: 'Nu am putut uni slide-urile.' });
          const fix = x => { if (x?.arrangement?.some(t => /^#\d+$/.test(t))) x.arrangement = core.collapseArrangement(x.arrangement, k); };
          fix(song); for (const it of db.setlist) if (it.songId === song.id) fix(it);
          for (const svc of db.plan?.services || []) for (const it of svc.items || []) if (it.songId === song.id) fix(it);
          song.body = body; song.updatedAt = new Date().toISOString();
        } else {
          const line = Math.round(Number(m.line) || 0);
          if (line <= 0 || line >= sec.lines.length) return reply({ type: 'error', error: 'Alege un loc între două rânduri.' });
          if (splitAtSlide(song, { sec, from: line, to: sec.lines.length, parsed, k }, sec.label) === null) return reply({ type: 'error', error: 'Nu am putut rupe slide-ul.' });
        }
        save(); reply({ type: 'reflowed', songId: song.id }); break;
      }
      case 'pasteSlides': {                          // ⌘V: copied slides (from this song or another one) go after a slide
        const it = db.setlist[m.item]; if (!it || it.kind !== 'song') return reply({ type: 'error', error: 'Slide-urile se lipesc într-o cântare din program.' });
        const song = db.songs.find(x => x.id === it.songId); if (!song) break;
        const list = (Array.isArray(m.slides) ? m.slides : []).slice(0, 40)
          .map(x => ({ label: String(x?.label || '').replace(/[:\n]/g, ' ').trim().slice(0, 40), lines: (Array.isArray(x?.lines) ? x.lines : []).map(l => String(l).replace(/\r|\n/g, ' ').slice(0, 300)).filter(l => l.trim()).slice(0, 20) }))
          .filter(x => x.lines.length);
        if (!list.length) break;
        // 18 Dec 2026: the slide chosen may be only part of a longer section (half a chorus): it becomes a section of its own
        // first (as Dublează does), so the paste lands right after THAT slide, not after the whole section
        if (Number.isInteger(m.after) && m.after >= 0) { const h = slideSource(it, song, m.after);
          if (h && !(h.from === 0 && h.to === h.sec.lines.length)) splitAtSlide(song, h, h.sec.label); }
        let parsed = core.parseSong(song.body);
        const order = core.arrangementIndexes(parsed, it.arrangement || song.arrangement);
        if (!song.arrangement?.length) { const names = parsed.map(c => c.label.toLowerCase());   // the library order stays as it was (by number when a name comes twice or is missing: a name plays all its blocks)
          song.arrangement = names.every((n, i) => n && names.indexOf(n) === i) ? parsed.map(c => c.label) : core.arrangementIndexes(parsed, null); }
        const tokens = [];
        for (const x of list) {
          const same = parsed.findIndex(sec => sec.lines.join('\n') === x.lines.join('\n'));                      // already in this song: play it again
          if (same >= 0) { tokens.push('#' + same); continue; }
          song.body = song.body.replace(/\s+$/, '') + '\n\n' + (x.label ? x.label + ':\n' : '') + x.lines.join('\n') + '\n';   // from another song: added to this one
          parsed = core.parseSong(song.body); tokens.push('#' + (parsed.length - 1));
        }
        song.updatedAt = new Date().toISOString();
        const after = Number.isInteger(m.after) && m.after >= 0 ? slideSource(it, song, m.after) : null;
        const at = after ? after.pos + 1 : order.length;
        order.splice(at, 0, ...tokens);
        it.arrangement = order;
        const n0 = after ? m.after : slidesFor(m.item).length;
        for (let j = 0; j < tokens.length; j++) bgSlides(it, o => { const x = shiftSlides(o, n0 + j, 1); if (o[n0 + j] !== undefined) delete x[n0 + j + 1]; return x; });   // a pasted slide brings no one-slide background
        for (let j = 0; j < tokens.length; j++) { if (it.slideStyles) it.slideStyles = shiftSlides(it.slideStyles, n0 + j, 1); if (it.slideLayers) it.slideLayers = shiftSlides(it.slideLayers, n0 + j, 1); if (it.slideText) it.slideText = shiftSlides(it.slideText, n0 + j, 1); }
        save(); reply({ type: 'pasted', count: tokens.length }); break;
      }
      case 'editSlide': {                            // fix the words of one slide; chords stay on their words
        const it0 = db.setlist[m.item];
        if (it0 && it0.kind !== 'song' && it0.texts?.[m.slide]) {   // 📝 a presentation imported as words: its own text
          const lines = String(m.text || '').replace(/\r/g, '').split('\n').map(l => l.trimEnd()).filter(l => l.trim()).slice(0, 30);
          it0.texts[m.slide].lines = lines; save(); break;   // ▢ 12 Dec 2026: all words deleted = an empty slide (the background only)
        }
        const it = it0; if (!it || it.kind !== 'song') break;
        const song = db.songs.find(x => x.id === it.songId); if (!song) break;
        const hit = slideSource(it, song, m.slide);
        if (!hit) break;
        const oldLines = hit.sec.lines.slice(hit.from, hit.to);
        const newText = String(m.text || '').replace(/\r/g, '').split('\n').map(l => l.trimEnd()).filter(l => l.trim()).join('\n');
        // ▢ 12 Dec 2026: all words deleted = an empty slide, only in this program (the song in the library keeps its words)
        if (!newText) { it.slideText = { ...(it.slideText || {}), [m.slide]: '' }; save(); break; }
        const own = it.slideText?.[m.slide], hasOwn = typeof own === 'string';   // (an emptied slide counts as its own too)
        const withChords = /\[[A-G]/.test(newText) ? newText : core.applyChords(newText, own ? own : oldLines.join('\n')).body;
        // ✏️ 11 Dec 2026: the same part shown more than once (a chorus, a doubled slide): the change stays ONLY on this slide
        const shown = core.arrange(hit.parsed, it.arrangement || song.arrangement).filter(x => x === hit.sec).length;
        if (hasOwn || shown > 1) {
          it.slideText = { ...(it.slideText || {}), [m.slide]: withChords };
          save(); break;
        }
        // ✂ 12 Dec 2026: fewer or more lines on one slide of a longer part: that slide becomes a part of its own first, so the
        // next slide keeps its lines (before, the part was cut again and a line from the next slide moved onto this one)
        let h = hit;
        if (withChords.split('\n').length !== hit.to - hit.from && !(hit.from === 0 && hit.to === hit.sec.lines.length)
          && splitAtSlide(song, hit, hit.sec.label) !== null) h = slideSource(it, song, m.slide) || hit;
        const oldBlock = h.sec.lines.join('\n');
        const newBlock = [...h.sec.lines.slice(0, h.from), ...withChords.split('\n'), ...h.sec.lines.slice(h.to)].join('\n');
        if (!song.body.includes(oldBlock)) return reply({ type: 'error', error: 'Nu am găsit slide-ul în cântare. Editează-l din Editor.' });
        song.body = song.body.replace(oldBlock, newBlock);
        song.updatedAt = new Date().toISOString();
        save(); break;
      }
      case 'saveSong': {                             // operators fix lyrics
        const s = m.song || {};
        if (!s.title || !s.body) return reply({ type: 'error', error: 'Titlu și versuri obligatorii' });
        const body = prepBody(s.body);
        const meta = core.readMeta(body);
        const existing = s.id && db.songs.find(x => x.id === s.id);
        const tags = Array.isArray(s.tags) ? [...new Set(s.tags.map(t => String(t).trim()).filter(Boolean))].slice(0, 12) : undefined;
        const bpm = Math.round(Number(s.bpm ?? meta.tempo)); 
        const data = { title: String(s.title).trim(), author: s.author || '', key: s.key || meta.key || '', body, source: s.source || '',
          ...(bpm >= 30 && bpm <= 300 ? { bpm } : 'bpm' in s ? { bpm: undefined } : {}),
          ...(tags ? { tags } : {}), prepV: PREP_V, updatedAt: new Date().toISOString() };
        if (existing) {
          if (existing.body !== data.body) {         // blocks cut, joined or added in the Editor: the orders by number follow them, so no slide is lost
            const a = core.parseSong(existing.body), b = core.parseSong(data.body);
            eachOrder(existing, o => core.remapArrangement(o, a, b));
          }
          Object.assign(existing, data);
          if (!careHasChords(existing.body)) careSoon(existing.id);   // 🪄 no chords: look for them by itself
        }
        else {
          const order = core.autoArrangement(data.body);                 // chorus written once: sing it after every verse
          const created = { id: crypto.randomUUID(), ...data, ...(order ? { arrangement: order } : {}), createdAt: new Date().toISOString() };
          db.songs.push(created); if (!careHasChords(created.body)) careSoon(created.id);
          if (m.addToProgram && need(ws, 'leader')) db.setlist.push({ id: crypto.randomUUID(), kind: 'song', songId: created.id, title: '', key: created.key || '', minutes: 5, notes: [] });
        }
        save(); break;
      }
      case 'noPin': {                                // 🔓 no PINs on the church network (⚙); the phones already connected get in at once
        if (!need(ws, 'leader')) return reply({ type: 'error', error: 'Doar liderul poate scoate PIN-urile.' });
        db.noPin = !!m.on;
        if (db.noPin) for (const [c, x] of sessions) if (c !== aiSocket && isLan(x.addr) && x.role !== 'leader') {
          x.role = 'leader'; try { c.send(JSON.stringify({ type: 'login', ok: true, role: 'leader' })); } catch {} }
        save(); break;
      }
      // --- leader only: the service order ---
      case 'churchProfile': {                        // the team's logo and vision, shown in Planificare and on the screens
        if (!need(ws, 'leader')) return reply({ type: 'error', error: 'Doar liderul poate schimba viziunea și logo-ul.' });
        const c = activeChurch();
        if (typeof m.vision === 'string') c.vision = m.vision.trim().slice(0, 2000);
        if (typeof m.logo === 'string') {
          const f = path.basename(m.logo);
          if (f && !(/^logo-echipa-/.test(f) && fs.existsSync(path.join(MEDIA_DIR, f)))) return reply({ type: 'error', error: 'Logo-ul nu s-a încărcat' });
          c.logo = f;
        }
        save(); break;
      }
      case 'switchChurch': case 'addChurch': case 'editChurch': {
        if (!need(ws, 'leader')) return reply({ type: 'error', error: 'Doar liderul poate schimba biserica.' });
        const clean = v => String(v || '').trim().slice(0, 60);
        if (m.type === 'switchChurch') {
          const c = db.churches.find(x => x.id === m.id);
          if (!c) return reply({ type: 'error', error: 'Biserica nu există' });
          if (c.id === db.activeChurch) return reply({ type: 'church', ok: true });
          const err = guard(c, m.code); if (err) return reply({ type: 'church', ok: false, error: err });
          // 🔒 a program is on the screen: switching the church empties the screen, so it is done only when asked twice
          if (liveOn() && !m.sure) return reply({ type: 'church', ok: false, live: true, id: c.id, error: 'Un program e pe ecran acum. Schimbarea bisericii golește ecranul.' });
          switchChurch(c.id);
        }
        if (m.type === 'addChurch') {
          if (!clean(m.name)) return reply({ type: 'church', ok: false, error: 'Scrie numele bisericii' });
          if (String(m.code || '').length < 4) return reply({ type: 'church', ok: false, error: 'Codul trebuie să aibă cel puțin 4 caractere' });
          if (liveOn() && !m.sure) return reply({ type: 'church', ok: false, live: true, add: true, error: 'Un program e pe ecran acum. O biserică nouă se deschide imediat și golește ecranul.' });
          const c = { id: crypto.randomUUID(), name: clean(m.name), city: clean(m.city), code: hashCode(m.code) };
          db.churches.push(c); switchChurch(c.id);
        }
        if (m.type === 'editChurch') {
          const c = db.churches.find(x => x.id === m.id); if (!c) break;
          const err = guard(c, m.code); if (err) return reply({ type: 'church', ok: false, error: err });
          if (clean(m.name)) c.name = clean(m.name);
          if ('city' in m) c.city = clean(m.city);
          if (m.newCode) {
            if (String(m.newCode).length < 4) return reply({ type: 'church', ok: false, error: 'Codul nou trebuie să aibă cel puțin 4 caractere' });
            c.code = hashCode(m.newCode);
          }
        }
        save(); reply({ type: 'church', ok: true });
        if (m.type !== 'editChurch') { const msg = JSON.stringify({ type: 'planChanged' }); for (const c of wss.clients) if (c.readyState === 1) c.send(msg); }   // 🔒 the open Planning pages load the plan of the church of now
        break;
      }
      case 'openProgram': case 'newProgram': {        // pick which program is on the Live screen
        if (!need(ws, 'leader')) return reply({ type: 'error', error: 'Doar liderul poate schimba programul.' });
        // a program made only in Live (not planned) is kept, so nothing is lost when switching
        if (!db.service.planId && (db.setlist.length || db.service.title)) {
          db.plan.services.push({ id: crypto.randomUUID(), date: db.service.startsAt || new Date().toISOString(),
            title: db.service.title || 'Program fără nume', status: 'draft', items: db.setlist.map(({ notes, ...it }) => structuredClone(it)), assignments: {} });
        }
        let target;
        if (m.type === 'newProgram') {
          const before = new Set(db.plan.services.map(x => x.id));
          const err = applyPlanOp(db.plan, { op: 'addService', title: m.title, date: m.date || new Date().toISOString() });
          if (err) return reply({ type: 'error', error: err });
          target = db.plan.services.find(x => !before.has(x.id));
        } else target = db.plan.services.find(x => x.id === m.id);
        if (!target) return reply({ type: 'error', error: 'Programul nu există' });
        db.setlist = target.items.map(it => ({ ...structuredClone(it), notes: [] }));
        db.service = { title: target.title, startsAt: target.date, planId: target.id };
        Object.assign(live, { item: -1, slide: 0, blank: false, logo: false, serviceStart: 0 });
        save(); break;
      }
      case 'addItem': case 'removeItem': case 'moveItem': case 'updateItem': case 'deleteSong': case 'service': {
        if (!need(ws, 'leader')) return reply({ type: 'error', error: 'Doar liderul poate schimba programul.' });
        if (m.type === 'addItem') {
          const kind = ['song', 'sermon', 'prayer', 'announcement', 'other', 'media', 'bible'].includes(m.kind) ? m.kind : 'other';
          const item = m.item && typeof m.item === 'object'                                 // undo of a removal
            ? { notes: [], ...pick(m.item, ['id', 'kind', 'songId', 'title', 'key', 'minutes', 'leader', 'arrangement', 'maxLines', 'background', 'slideBgs', 'display', 'slideStyles', 'slideText', 'layers', 'slideLayers', 'notes', 'slides', 'ref', 'versions', 'autoAdvance', 'loop', 'bilingual', 'collect', 'texts', 'slideNotes', 'macro', 'slideMacros', 'look', 'light', 'lightOut', 'countdown', 'slideWords', 'tl']), id: m.item.id || crypto.randomUUID() }
            : { id: crypto.randomUUID(), kind, songId: m.songId, title: m.title || '', key: m.key || '', minutes: Number(m.minutes) || 5, notes: [],
                ...(kind === 'media' || (kind === 'announcement' && Array.isArray(m.slides)) ? { slides: mediaSlides(m.slides), ...cleanFx(m) } : {}),
                ...(kind === 'announcement' && m.news ? { news: String(m.news).slice(0, 4000) } : {}),
                ...(kind !== 'song' && kind !== 'bible' ? importExtras(m) : {}),
                ...(kind === 'bible' ? { ref: cleanRef(m.ref), versions: cleanVersions(m.versions) } : {}) };
          if (kind === 'bible' && (!item.ref || !item.versions.length)) return reply({ type: 'error', error: 'Pasaj sau traducere greșită' });
          if (kind === 'bible' && !item.title) item.title = formatRef(item.ref, bible(item.versions[0]).lang);
          const at = Number.isInteger(m.at) ? Math.min(Math.max(0, m.at), db.setlist.length) : db.setlist.length;
          db.setlist.splice(at, 0, item);
          if (live.item >= at && live.item >= 0 && Number.isInteger(m.at)) live.item++;
        }
        if (m.type === 'removeItem') {
          db.setlist.splice(m.item, 1);
          if (m.item < live.item) live.item--; else if (m.item === live.item) { live.item = -1; live.slide = 0; }
          if (live.item >= db.setlist.length) live.item = db.setlist.length - 1;
        }
        if (m.type === 'moveItem') {
          const to = clamp('to' in m ? Number(m.to) : m.item + m.dir, 0, db.setlist.length - 1);
          const liveItem = db.setlist[live.item];
          const [it] = db.setlist.splice(m.item, 1); db.setlist.splice(to, 0, it);
          if (liveItem) live.item = db.setlist.indexOf(liveItem);
        }
        if (m.type === 'updateItem' && db.setlist[m.item]) {
          const allowed = ['title', 'key', 'minutes', 'leader'];
          for (const k of allowed) if (k in (m.patch || {})) db.setlist[m.item][k] = m.patch[k];
          if ('cues' in (m.patch || {}) || 'act' in (m.patch || {})) {          // 🎬 the cues of the teams, the act that starts here (cleaned like in Planificare)
            const [c] = cleanPlanItems([{ ...db.setlist[m.item], ...pick(m.patch, ['cues', 'act']) }]);
            for (const k of ['cues', 'act']) if (c[k]) db.setlist[m.item][k] = c[k]; else delete db.setlist[m.item][k];
          }
          if ('tl' in (m.patch || {})) {                                          // 🧭 the timeline settings of this moment (gap before, trims, fades, fill)
            const tl = cleanTl(m.patch.tl);
            if (tl) db.setlist[m.item].tl = tl; else delete db.setlist[m.item].tl;
          }
          const it = db.setlist[m.item];
          if ((Array.isArray(m.patch?.slides) || Array.isArray(m.patch?.texts)) && it.kind !== 'song' && it.kind !== 'bible') {   // a presentation attached to this moment
            for (const k of ['transitions', 'advance', 'texts', 'slideNotes', 'slideStyles', 'slideLayers']) delete it[k];
            Object.assign(it, { slides: mediaSlides(m.patch.slides || []), ...cleanFx(m.patch), ...importExtras(m.patch) });
          }
        }
        if (m.type === 'deleteSong') { db.songs = db.songs.filter(s => s.id !== m.id); markGone([m.id]); }
        if (m.type === 'service') db.service = { ...db.service, ...pick(m.value, ['title', 'startsAt']) };
        save(); break;
      }
      default: return;
    }
    if (before) { history.undo.push({ snap: before, name: UNDO_NAMES[m.type] || '' }); if (history.undo.length > 60) history.undo.shift(); history.redo = []; }
    syncLiveToPlan();
    broadcast();
}

// ⚡ a macro runs as an operator at the controls would: each step goes through handleMessage, so the same checks apply
const macroWs = { readyState: 1, send(s) { try { const o = JSON.parse(s); if (o.type === 'error') macroWs.err = o.error; } catch {} } };
sessions.set(macroWs, { role: 'operator', addr: 'comenzi' });
function startMacro(mac, from) {
  macroState = { id: mac.id, name: mac.name, at: Date.now() }; broadcast();
  runMacro(mac, {
    run: c => { macroWs.err = ''; handleMessage(macroWs, c); return macroWs.err; },
    macros: db.macros || [],
    context: () => ({ setlist: db.setlist, props: db.props || [], live }),
    log: t => console.log(t),
  }).then(out => {
    if (macroState?.id === mac.id) macroState = null; broadcast();
    const bad = out.filter(x => /nu răspunde|eroare|răspuns \d/.test(x));
    if (from && from.readyState === 1) from.send(JSON.stringify({ type: 'macroDone', name: mac.name, ok: !bad.length, problems: bad.slice(0, 3) }));
  }).catch(e => { macroState = null; broadcast(); console.log('⚡', mac.name, e.message); });
}

// 🎛 Companion / Stream Deck: a second small door that speaks ProPresenter's API, only to the church network
const apiWs = { readyState: 1, send(x) { try { const o = JSON.parse(x); if (o.type === 'error') apiWs.err = o.error; } catch {} } };
sessions.set(apiWs, { role: 'operator', addr: 'companion' });
const proApiHandle = createProApi({
  run: c => { apiWs.err = ''; handleMessage(apiWs, c); return apiWs.err; },
  state: () => ({ live, setlist: db.setlist, macros: db.macros || [], looks: db.looks || [], props: db.props || [], church: activeChurch()?.name }),
  slides: i => (i >= 0 ? slidesFor(i) : []),
});
function proApiApply() {
  const want = db.proApi?.on ? db.proApi.port || 50001 : 0;
  const cur = proApi.server; proApi.server = null; proApi.ok = false; proApi.error = '';
  const start = () => {
    if (!want) return broadcast();
    const srv = http.createServer((req, res) => {
      if (!isLan(req.socket.remoteAddress)) { res.writeHead(403); return res.end(); }        // never from the internet
      proApiHandle(req, res).catch(e => { try { res.writeHead(500); res.end(); } catch {} logError('control din rețea', e); });
    });
    srv.on('error', e => { proApi.ok = false; proApi.error = e.code === 'EADDRINUSE' ? `Portul ${want} e folosit de alt program (poate chiar ProPresenter). Alege altul.` : e.message; broadcast(); });
    srv.listen(want, '0.0.0.0', () => { proApi.ok = true; broadcast(); });
    proApi.server = srv;
  };
  if (cur) cur.close(() => start()); else start();
}
setTimeout(() => { if (db.proApi?.on) proApiApply(); }, 500).unref?.();

/** A change made in Planning to the program that is on Live shows up in Live too. */
/** Every song with: times sung in the last `days` days, the last time, the next planned time. */
export function songUsage(days = 90, allChurches = false) {
  const now = Date.now(), from = now - days * 86400_000;
  const plans = [{ church: activeChurch().id, services: db.plan?.services || [] }];
  if (allChurches) for (const [id, d] of Object.entries(db.churchData || {})) if (d?.plan?.services) plans.push({ church: id, services: d.plan.services });
  const use = new Map();
  for (const { church, services } of plans) for (const svc of services) {
    const t = Date.parse(svc.date); if (!Number.isFinite(t)) continue;
    for (const songId of new Set((svc.items || []).filter(i => i.kind === 'song' && i.songId).map(i => i.songId))) {
      const u = use.get(songId) || { count: 0, total: 0, last: 0, next: 0, churches: new Set() };
      if (t <= now) { u.total++; if (t >= from) { u.count++; u.churches.add(church); } if (t > u.last) u.last = t; }
      else if (!u.next || t < u.next) u.next = t;
      use.set(songId, u);
    }
  }
  return db.songs.map(x => { const u = use.get(x.id) || {};
    return { id: x.id, title: x.title, key: x.key || '', tags: x.tags || [], count: u.count || 0, total: u.total || 0, last: u.last || 0, next: u.next || 0, churches: u.churches?.size || 0 }; });
}

/** 🔗 The moments of the program that are songs written only as a title („altceva”, with bpm / key in the notes, from a
 *  concert text): each is linked to its song from the library (same title, or almost: „să o” / „s-o”, a soloist in
 *  brackets); with `web`, the ones still missing are looked up on the internet (Resurse Creștine first), saved in the
 *  library with the tag „de verificat” and linked. Returns what was linked, found online and still missing. */
const lev = (a, b) => { const m = a.length, n = b.length, d = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= n; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return d[n]; };
const bare = t => nrm(String(t || '').replace(/\(.*?\)|\[.*?\]/g, ' ').split(/\s[-–\/]\s|\s\/\s/)[0]).replace(/\b(sa|s) (o|l|i|mi|ti|ne|va)\b/g, 's$2').replace(/\s+/g, '');
export function songLike(t) { return t && (t.kind === 'other' || t.kind === 'announcement') && !t.slides?.length && !t.texts?.length && !!t.title
  && (/\b\d{2,3}\s*bpm\b|\bton|\btonuri\b/i.test(t.notes || t.planNotes || '') || /^[A-G][#b]?m?(-[A-G][#b]?m?)*$/.test(t.key || '')); }
export function matchSong(title) {
  const q = bare(title); if (q.length < 4) return null;
  let best = null, score = 0;
  for (const sg of db.songs) { const b = bare(sg.title); if (!b) continue;
    const r = b === q ? 1 : 1 - lev(q, b) / Math.max(q.length, b.length);
    if (r > score) { score = r; best = sg; } }
  return score >= 0.84 ? best : null;
}
const linkTo = (it, sg) => Object.assign(it, { kind: 'song', songId: sg.id, key: /^[A-G][#b]?m?/.exec(it.key || '')?.[0] || sg.key || '' });
/** The library part (instant): links what it can, returns the titles still missing. */
export const programItems = () => db.setlist;         // for the tests
export function linkProgramSongsLocal() {
  const linked = [], missing = [];
  for (const it of db.setlist) {
    if (!songLike(it)) continue;
    const sg = matchSong(it.title);
    if (sg) { linkTo(it, sg); linked.push(it.title + ' → ' + sg.title); } else missing.push(it.title);
  }
  if (linked.length) { syncLiveToPlan(); save(); broadcast(); }
  return { linked, missing };
}
export async function linkProgramSongs({ web = false } = {}) {
  const { linked, missing: left } = linkProgramSongsLocal(), online = [], missing = [];
  for (const it of db.setlist.filter(x => songLike(x) && left.includes(x.title))) {
    if (!web) { missing.push(it.title); continue; }
    let found = null;
    try {
      const q = String(it.title).replace(/\(.*?\)/g, ' ').trim(), list = await searchLyrics(q, { chords: true, normalize: core.normalizeImported, limit: 4 });
      found = list.find(r => r.body && 1 - lev(bare(q), bare(r.title)) / Math.max(bare(q).length, bare(r.title).length) >= 0.75) || null;
    } catch {}
    if (!found) { missing.push(it.title); continue; }
    const body = prepBody(found.body), order = core.autoArrangement(body);
    const sg = { id: crypto.randomUUID(), title: String(found.title).slice(0, 120), author: '', key: core.readMeta(body).key || '', body, source: found.url || '',
      tags: ['de verificat'], ...(order ? { arrangement: order } : {}), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    db.songs.push(sg); linkTo(it, sg); online.push(it.title + ' (' + (found.site || 'internet') + ')');
  }
  if (online.length) { syncLiveToPlan(); save(); broadcast(); }
  return { linked, online, missing };
}
const songsReport = r => [r.linked.length ? `Am legat de bibliotecă ${r.linked.length}: ${r.linked.join('; ')}.` : '',
  r.online?.length ? `De pe internet (în bibliotecă cu eticheta „de verificat”): ${r.online.join('; ')}.` : '',
  r.missing.length ? `N-am găsit: ${r.missing.join('; ')}.` : ''].filter(Boolean).join(' ') || 'Nu e nicio cântare scrisă doar ca titlu în program.';

function linkPlanSongs(s) {
  // 🔗 13 Dec 2026: a song whose id is not in this computer's library (the program was made from another library: „cântare
  // ștearsă”) is linked to the song here with the same title, when there is exactly one
  const fold = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/^\s*\w+:\s+/, '').replace(/\s*\([^)]*\)\s*/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
  for (const it of s.items || []) if (it.kind === 'song' && it.songId && it.title && !db.songs.some(x => x.id === it.songId)) {
    const want = fold(it.title), hit = db.songs.filter(x => fold(x.title) === want);
    if (hit.length === 1) it.songId = hit[0].id;
  }
}
function planToLive() {
  if (!db.service.planId) return;
  const s = db.plan.services.find(x => x.id === db.service.planId);
  if (!s) { db.service = { ...db.service, planId: undefined }; return; }
  db.service = { ...db.service, title: s.title, startsAt: s.date };
  linkPlanSongs(s);
  const strip = list => JSON.stringify(list.map(({ notes, planNotes, ...it }) => it));
  if (strip(s.items) !== strip(db.setlist)) {
    const liveId = db.setlist[live.item]?.id;
    db.setlist = s.items.map(it => ({ ...structuredClone(it), notes: db.setlist.find(x => x.id === it.id)?.notes || [], ...(it.notes ? { planNotes: it.notes } : {}) }));
    live.item = liveId ? db.setlist.findIndex(x => x.id === liveId) : -1;
    if (live.item < 0) live.slide = 0;
  }
}

/** When the Live program came from a planned service, keep that service up to date. */
function syncLiveToPlan() {
  const s = db.service.planId && db.plan?.services.find(x => x.id === db.service.planId);
  if (!s) return;
  s.items = db.setlist.map(({ notes, planNotes, ...it }) => ({ ...structuredClone(it), ...(planNotes ? { notes: planNotes } : {}) }));
  s.title = db.service.title || s.title;
  if (db.service.startsAt) s.date = db.service.startsAt;
}

// Musician notes can be posted by anyone logged in as operator+ (musicians use operator PIN or
// the future Supabase login). Kept separate so it is easy to open up later.
const nrm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const allTags = () => [...new Set(db.songs.flatMap(s => s.tags || []))].sort((a, b) => a.localeCompare(b, 'ro'));
/** Tag names written loosely ("lauda", "închinare", "adorare" → Închinare) match the real ones. */
function tagMatch(tag) {
  const t = nrm(tag); if (!t) return null;
  const syn = { adorare: 'inchinare', worship: 'inchinare', praise: 'lauda', rapide: 'lauda', lente: 'inchinare' };
  const want = [t, syn[t]].filter(Boolean);
  if (t === 'bilingv' || t === 'bilingual') return s => !!s.en;          // 🌐 the songs that have an English version too
  return s => (s.tags || []).some(x => { const n = nrm(x); return want.some(w => n === w || n.startsWith(w) || w.startsWith(n)); });
}
function searchSongs(query, tag, loose = false) {
  const tm = tagMatch(tag);
  const list = db.songs.filter(s => !tm || tm(s));
  let ranked = query && String(query).trim()
    ? core.rankSongs(list, query)
    : list.sort((a, b) => a.title.localeCompare(b.title, 'ro'));
  if (loose && !ranked.length && query) {                 // assistant: drop filler words, then accept any word in the title
    const words = nrm(query).split(' ').filter(w => w.length > 2 && !['cantari', 'cantare', 'piese', 'piesa', 'pentru', 'din', 'sau', 'care'].includes(w));
    const tagWord = words.find(w => tagMatch(w) && db.songs.some(tagMatch(w)));
    if (tagWord && !tm) return searchSongs(words.filter(w => w !== tagWord).join(' '), tagWord, true);
    ranked = list.map(s => ({ s, n: words.filter(w => nrm(s.title).includes(w)).length })).filter(x => x.n).sort((a, b) => b.n - a.n).map(x => x.s);
  }
  return ranked.map(({ id, title, key, author, tags, body, en }) => ({ id, title, key, author, tags: tags || [], chords: /\[[A-G]/.test(body), ...(en ? { en: true } : {}) })).slice(0, 300);
}
// 🎨 the colours of each background, measured once by a control page (deepsearch.js colorsOf) and kept here, so „roșu”
// finds the red ones for the search box and for the assistant (11 Dec 2026)
const BGTAGS = () => path.join(DATA_DIR, 'cache', 'bgtags.json');
let bgTagsMem = null;
const bgTags = () => bgTagsMem ||= (() => { try { return JSON.parse(fs.readFileSync(BGTAGS(), 'utf8')); } catch { return {}; } })();
function bgTagsPut(add) {
  const t = bgTags(); let n = 0;
  for (const [k, v] of Object.entries(add || {})) if (typeof k === 'string' && k.length < 300 && Array.isArray(v)) { t[path.basename(k)] = v.map(String).filter(x => /^[a-z]{2,12}$/.test(x)).slice(0, 6); n++; }
  if (n) { try { fs.mkdirSync(path.dirname(BGTAGS()), { recursive: true }); fs.writeFileSync(BGTAGS(), JSON.stringify(t)); } catch (e) { logError('culorile fundalurilor', e); } }
  return n;
}
/** 🔎 everything the church has, as things to find: the app's map, songs, backgrounds (with colours), Looks, scenes, commands */
function findAnything(q, limit = 12) {
  const tags = bgTags(), folders = db.mediaFolders || {};
  const items = [
    ...MANUAL.map(m => ({ kind: 'meniu', t: m.t, d: m.w + ' ' + m.h, k: m.k, where: m.w, how: m.h, place: m.p || '', show: m.g || '' })),
    ...mediaList().map(f => { const th = themesOf(f, folders[f] || '', tags[f]); return { kind: 'fundal', t: f.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '), k: [...(tags[f] || []), folders[f] || '', /\.(mp4|webm|mov|m4v)$/i.test(f) ? 'video' : 'poza', ...th, ...th.map(id => BG_THEMES.find(t => t.id === id).name)], name: f, colors: tags[f] || [], themes: th }; }),
    ...db.songs.map(s => ({ kind: 'cântare', t: s.title, d: String(s.body || '').slice(0, 400), k: s.tags || [], id: s.id, boost: -2 })),
    ...(db.looks || []).map(l => ({ kind: 'look', t: l.name, d: l.note || '', k: ['look', 'tema'], id: l.id })),
    ...((db.lights || {}).scenes || []).map(z => ({ kind: 'scenă de lumini', t: z.name, k: ['lumini', 'scena'], id: z.id })),
    ...(db.macros || []).map(x => ({ kind: 'comandă', t: x.name, k: ['comanda', 'macro'], id: x.id })),
  ];
  return deepSearch(items, q, { limit }).map(({ d, k, boost, score, ...x }) => x);
}
const mediaList = () => fs.readdirSync(MEDIA_DIR).filter(f => /^(image|video)\//.test(TYPES[path.extname(f).toLowerCase()] || '') && !f.startsWith('.') && f !== 'logo.png');

// --- AI assistant -------------------------------------------------------------------
const AI_FILE = path.join(DATA_DIR, 'ai.json');
let aiSettings = { provider: 'auto', claudeModel: 'claude-sonnet-5-5', ollamaUrl: 'http://localhost:11434', ollamaModel: 'qwen2.5:7b', ollamaVisionModel: 'qwen2.5vl:7b' };
try { aiSettings = { ...aiSettings, ...JSON.parse(fs.readFileSync(AI_FILE, 'utf8')) }; } catch {}
const aiPublic = () => ({ ...aiSettings, claudeKey: undefined, openaiKey: undefined, hasKey: !!aiSettings.claudeKey, keyHint: aiSettings.claudeKey ? '…' + aiSettings.claudeKey.slice(-4) : '',
  hasOpenai: !!aiSettings.openaiKey, openaiHint: aiSettings.openaiKey ? '…' + aiSettings.openaiKey.slice(-4) : '' });
// 🔐 the assistant's keys stay on this computer, readable only by it (0600), never in the updates or the cloud
const aiSave = () => { fs.writeFileSync(AI_FILE, JSON.stringify(aiSettings, null, 2), { mode: 0o600 }); try { fs.chmodSync(AI_FILE, 0o600); } catch {} };
// 🎨 9 Dec 2026: a new background made with AI (OpenAI images, the church's own key), saved in Fundaluri → „Generate cu AI”
async function genBackgroundNow(desc, put) {
  const prompt = `${desc}. A calm, high-quality wide background for worship song lyrics in a church: 16:9, soft light, gentle depth, ` +
    'no text, no letters, no logos, no faces, room in the middle for white words.';
  const r = await fetch('https://api.openai.com/v1/images/generations', { method: 'POST', signal: AbortSignal.timeout(120000),
    headers: { authorization: 'Bearer ' + aiSettings.openaiKey, 'content-type': 'application/json' },
    body: JSON.stringify({ model: aiSettings.openaiImageModel || 'gpt-image-1', prompt, size: '1536x1024', n: 1, quality: aiSettings.openaiQuality || 'medium' }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error?.message || 'OpenAI a răspuns ' + r.status);
  const b64 = j.data?.[0]?.b64_json; if (!b64) throw new Error('OpenAI nu a trimis imaginea');
  const slug = String(desc).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'fundal';
  const name = `ai-${slug}-${Date.now().toString(36)}.png`;
  fs.writeFileSync(path.join(MEDIA_DIR, name), Buffer.from(b64, 'base64'));
  db.mediaFolders ||= {}; db.mediaFolders[name] = 'Generate cu AI'; save();
  if (put) { live.background = name; }
  broadcast(); tellOperators({ type: 'aiImage', name });
  return name;
}
const aiSocket = { send(t) { try { const o = JSON.parse(t); if (o.type === 'error' || (o.type === 'church' && !o.ok)) this.last = o.error; } catch {} } };
sessions.set(aiSocket, { role: 'leader' });
const catalogNames = () => ({ commands: (db.macros || []).map(x => x.name), light_scenes: [...(db.lights?.scenes || []), ...lights.snapshot().scenes].map(x => x.name), props: (db.props || []).map(x => x.name),
  timers: (db.timers || []).map(x => x.name), saved_messages: (db.messages || []).map(x => x.name) });
// 🧠 the commands Reverb learns from the AI (src/learn.js): kept on this computer, the new phrases also go to Reverb online
const learner = createLearner(DATA_DIR, { send: x => { if (reverb.status().linked) reverb.call('request', x).catch(() => {}); } });
const aiHub = {
  /** 🖥 the monitors by voice: open the hall / stage, swap them („schimbă proiectorul cu backstage-ul”), stage off */
  screensDo(action) {
    if (!EL) return { error: 'Monitoarele se aleg doar în aplicația de pe calculator.' };
    const ds = displaysInfo(), mainD = ds.find(d => d.main), stageD = ds.find(d => d.stage);
    if (action === 'open_main' || action === 'open_stage') { wantScreenAt[action === 'open_main' ? 'main' : 'stage'] = Date.now(); if (action === 'open_stage') db.stageOff = false; save(); broadcast(); return { ok: action === 'open_main' ? 'deschid sala' : 'deschid scena' }; }
    if (action === 'swap') {
      if (!mainD || !stageD) return { error: 'Am nevoie de sală și de scenă deschise pe două monitoare ca să le schimb.' };
      pickDisplay('main', stageD.id).then(() => pickDisplay('stage', mainD.id)).then(broadcast).catch(e => logError('schimbă monitoarele', e));
      return { ok: `sala pe ${stageD.name}, scena pe ${mainD.name}` };
    }
    if (action === 'stage_off') { db.stageOff = true; db.screenPick.stage = null; const w = outWins.stage; if (w && !w.isDestroyed()) w.destroy(); save(); broadcast(); return { ok: 'am oprit ecranul de scenă' }; }
    return { error: 'Nu știu ce să fac cu monitoarele' };
  },
  /** 🎨 a new background with AI (OpenAI): started now, it shows up in Fundaluri when ready */
  genBackground(desc, put) {
    if (!aiSettings.openaiKey) return { error: 'Pentru fundaluri generate pune cheia OpenAI la ✦ Asistent → ⚙ (Setările asistentului).' };
    if (!desc.trim()) return { error: 'Spune-mi ce să se vadă pe fundal.' };
    genBackgroundNow(desc, put).catch(e => { logError('fundal AI', e); tellOperators({ type: 'aiImage', error: e.message }); });
    return { ok: 'fac fundalul; apare în Fundaluri → „Generate cu AI” în cam 30 de secunde' + (put ? ' și îl pun pe ecran' : '') };
  },
  /** 🧭 „unde schimb…?”: the page that asked opens the place and shows it */
  uiOpen(place, show) { tellOperators({ type: 'aiOpen', place, show: String(show || '').slice(0, 80) }); return { ok: 'am deschis locul: ' + (place || show) }; },
  /** 🔎 the deep search, for the assistant: the app's map, songs, backgrounds by colour, Looks, scenes, commands */
  find: q => findAnything(String(q || '').slice(0, 120), 12),
  /** 📝 what a volunteer could not do: kept here (cereri.json) and sent to Reverb online for the one who makes the app */
  request(what, where, kind) {
    const F = path.join(DATA_DIR, 'cereri.json'), all = (() => { try { return JSON.parse(fs.readFileSync(F, 'utf8')); } catch { return []; } })();
    const x = { at: new Date().toISOString(), what: what.slice(0, 2000), where: where.slice(0, 120), kind: ['lipsa', 'problema', 'idee'].includes(kind) ? kind : 'lipsa' };
    all.push(x); try { fs.writeFileSync(F, JSON.stringify(all.slice(-500), null, 1)); } catch {}
    if (reverb.status().linked) reverb.call('request', { text: x.what, place: x.where, kind: x.kind }).catch(() => {});
    return { ok: 'am trimis cererea celui care face aplicația' };
  },
  lights,                                            // 💡 Lumini DMX (the assistant's lights_ tools: src/lights/ai-tools.js)
  makeProgram(text, startsAt, title) { const d = startsAt ? new Date(startsAt) : null; return makeProgram(text, { date: d && !isNaN(d) ? d : null, title: String(title || '') }); },
  /** 🗓 leaders' meetings and tasks, for the assistant ("pune pe agenda de marți…", "dă-i lui Andrei sarcina…") */
  plan: () => { db.plan.meetings ||= []; db.plan.tasks ||= []; return db.plan; },
  /** 🎛 ✦ Secțiuni automat: the computer with the tracks listens to the guide (Whisper runs there, in the page) */
  autoSections(cmd = 'aiCues') {
    const n = zoneSend('md', { type: 'md', cmd }).length;   // 🖥 Z3: the computer with the MD&TRACK zone
    return n ? { ok: true, note: cmd === 'aiCues' ? 'Calculatorul cu track-urile ascultă acum ghidul (durează cam un minut). Pe ecranul lui apare lista secțiunilor găsite, cu cât de sigur e fiecare; omul le confirmă cu „Pune-le”.' : 'Calculatorul cu track-urile ascultă acum înregistrarea (durează cam un minut). Click-ul și ghidul apar ca track-uri noi.' }
      : { error: 'Deschide MD&TRACK cu o cântare care are track-uri, apoi cere din nou.' };
  },
  /** ♪ chords on every section: one song (by title) or the whole library; runs in the background */
  chords(title = '') {
    if (chordsJob.running) return { error: 'Căutarea acordurilor rulează deja' };
    const list = title ? core.rankSongs(db.songs, title).slice(0, 1) : db.songs;
    if (!list.length) return { error: 'N-am găsit cântarea în bibliotecă' };
    if (list.length > 1) libraryBackup();
    runChordsJob(list);
    return { ok: true, started: title ? list[0].title : `toată biblioteca (${list.length} cântări)`, note: 'Rulează în fundal; progresul se vede la Bibliotecă (♪).' };
  },
  /** 🤝 who WOULD be placed on the empty team places (nothing saved): the assistant shows it and the leader decides */
  proposeTeam(serviceId, department = '') {
    const sv = db.plan.services.find(x => x.id === (serviceId || db.service.planId)) || db.plan.services.find(x => new Date(x.date) >= Date.now() - 6 * 3600_000);
    if (!sv) return [];
    const copy = structuredClone(db.plan), s2 = copy.services.find(x => x.id === sv.id), before = new Set(Object.keys(s2.assignments));
    const d = department ? copy.departments.find(x => x.id === department || x.name.toLowerCase().includes(String(department).toLowerCase())) : null;
    autoAssign(copy, s2, d?.id || '');
    const posName = k => { for (const dep of copy.departments) { const p = dep.positions.find(p => p.id === k.split('#')[0]); if (p) return p.name; } return k.split('#')[0]; };
    return Object.entries(s2.assignments).filter(([k]) => !before.has(k)).map(([k, a]) => ({ place: posName(k), who: copy.volunteers.find(v => v.id === a.volunteer)?.name || '' }));
  },
  /** ✦ fill the empty team places of a service fairly (the live program's, unless another one is named) */
  fillTeam(serviceId, department = '') {
    const sv = db.plan.services.find(x => x.id === (serviceId || db.service.planId)) || db.plan.services.find(x => new Date(x.date) >= Date.now() - 6 * 3600_000);
    if (!sv) return { error: 'Nu am un serviciu planificat' };
    const op = { op: 'autoAssign', id: sv.id, department }; const err = this.planOp(op); if (err) return { error: err };
    const name = id => db.plan.volunteers.find(v => v.id === id)?.name;
    return { service: sv.title, date: sv.date, filled: op.filled, team: Object.entries(sv.assignments).map(([k, a]) => ({ place: k.split('#')[0], who: name(a.volunteer), status: a.status })),
      warnings: serviceWarnings(db.plan, sv) };
  },
  planOp(op) {
    const err = applyLogged(db.plan, op, { kind: 'asistent', name: 'Asistent' }); if (err) return err;   // 📜 the log says the assistant did it
    save(); broadcast(); const msg = JSON.stringify({ type: 'planChanged' }); for (const ws of wss.clients) if (ws.readyState === 1) ws.send(msg);
    return null;
  },
  /** 💡 the words of each slide of a moment of the program (0-based), for a light on one slide („slide-ul cu «Tu ești lumina»”) */
  slidesOf: i => slidesFor(i).map(x => [x.label || '', ...(x.lines || [])].join(' ').trim()),
  state: () => ({
    church: activeChurch().name, service: db.service,
    program: db.setlist.map((it, i) => ({ position: i + 1, kind: it.kind,
      title: it.kind === 'song' ? db.songs.find(s => s.id === it.songId)?.title : it.title, key: it.key || '', minutes: it.minutes, display: it.display, background: it.background, look: it.look })),
    live: { position: live.item + 1, slide: live.slide + 1, blank: live.blank, background: live.background },
    display: db.display, looks: (db.looks || []).map(l => ({ id: l.id, name: l.name })), look_on: db.lookOn || null,
    screens: { blank: !!live.blank, logo: !!live.logo, no_text: !!live.noText, message: live.message || '', countdown: !!live.countdown, music_playing: !!live.audio?.playing },
    ...catalogNames(),
  }),
  run(m) { aiSocket.last = null; handleMessage(aiSocket, m); return aiSocket.last; },
  /** 🖥 the screens are always the Live ones, also when the assistant works on a planned service */
  liveRun(m) { aiSocket.last = null; handleMessage(aiSocket, m); return aiSocket.last; },
  live: () => ({ item: live.item, slide: live.slide, blank: !!live.blank, logo: !!live.logo, noText: !!live.noText, audioVol: live.audio?.vol ?? 1 }),
  liveProgram: () => db.setlist.map(it => ({ kind: it.kind, title: it.kind === 'song' ? db.songs.find(s => s.id === it.songId)?.title : it.title })),
  liveSlides: () => live.item === -1 ? [] : slidesFor(live.item).map(x => ({ label: x.label || '' })),
  catalog: () => ({ macros: (db.macros || []).map(x => ({ id: x.id, name: x.name })), scenes: [...(db.lights?.scenes || []), ...lights.snapshot().scenes].map(x => ({ id: x.id, name: x.name })),
    props: (db.props || []).map(x => ({ id: x.id, name: x.name })), timers: (db.timers || []).map(x => ({ id: x.id, name: x.name })),
    messages: (db.messages || []).map(x => ({ id: x.id, name: x.name })), looks: (db.looks || []).map(x => ({ id: x.id, name: x.name })),
    backgrounds: mediaList() }),   // 🖼 „schimbă fundalul în stele”: the direct commands find the picture by its name
  bibleVersions: () => { const v = live.bible?.versions?.length ? live.bible.versions : db.setlist.find(x => x.kind === 'bible')?.versions; return v?.length ? v : bible('vdc') ? ['vdc'] : bibleList().slice(0, 1).map(b => b.id); },
  /** 👥 one person at one place of the team („pune-l pe Andrei la sunet duminică”) */
  schedulePerson({ person, place, date, remove } = {}, serviceId = '') {
    const P = db.plan, f = x => nrm(String(x || ''));
    const day = /^\d{4}-\d{2}-\d{2}$/.test(date || '') ? date : '';
    const svcs = P.services.filter(x => !x.archived).sort((a, b) => new Date(a.date) - new Date(b.date));
    const sv = day ? svcs.find(x => new Date(x.date).toLocaleDateString('sv-SE', { timeZone: 'Europe/Bucharest' }) === day)
      : svcs.find(x => x.id === serviceId) || svcs.find(x => new Date(x.date) >= Date.now() - 6 * 3600_000);
    if (!sv) return { error: day ? 'Nu am un serviciu pe ' + day : 'Nu am un serviciu planificat' };
    const v = P.volunteers.find(x => f(x.name) === f(person)) || P.volunteers.find(x => f(x.name).split(' ').includes(f(person))) || P.volunteers.find(x => f(x.name).includes(f(person)));
    if (!v) return { error: `Nu găsesc pe „${person}” printre oameni. Câțiva: ${P.volunteers.slice(0, 15).map(x => x.name).join(', ')}` };
    const all = P.departments.flatMap(d => d.positions.map(p => ({ d, p })));
    const q = f(place); let cand = all.filter(x => f(x.p.name) === q || f(x.p.name).includes(q) || (q.length >= 4 && q.includes(f(x.p.name))));
    if (!cand.length) cand = all.filter(x => f(x.d.name).includes(q) || q.includes(f(x.d.name)));
    if (!cand.length) return { error: `Nu am locul „${place}”. Locuri: ${all.map(x => x.p.name).join(', ')}` };
    const mine = cand.find(x => (v.positions || []).includes(x.p.id)) || cand[0];
    const needed = Math.max(1, mine.p.needed || 1), keys = Array.from({ length: needed }, (_, i) => i);
    if (remove) {
      const slot = keys.find(i => sv.assignments[`${mine.p.id}#${i}`]?.volunteer === v.id); if (slot === undefined) return { error: `${v.name} nu e la ${mine.p.name} în ${sv.title}` };
      const err = this.planOp({ op: 'assign', id: sv.id, position: mine.p.id, slot, volunteer: '' }); return err ? { error: err } : { ok: `l-am scos pe ${v.name} de la ${mine.p.name} (${sv.title})` };
    }
    if (keys.some(i => sv.assignments[`${mine.p.id}#${i}`]?.volunteer === v.id)) return { ok: `${v.name} e deja la ${mine.p.name}` };
    const slot = keys.find(i => !sv.assignments[`${mine.p.id}#${i}`]); 
    const taken = slot === undefined ? P.volunteers.find(x => x.id === sv.assignments[`${mine.p.id}#0`]?.volunteer)?.name : '';
    const err = this.planOp({ op: 'assign', id: sv.id, position: mine.p.id, slot: slot ?? 0, volunteer: v.id });
    if (err) return { error: err };
    return { ok: `${v.name} la ${mine.p.name} · ${sv.title}, ${new Date(sv.date).toLocaleDateString('ro-RO', { timeZone: 'Europe/Bucharest', weekday: 'long', day: 'numeric', month: 'long' })}${taken ? ` (în locul lui ${taken})` : ''}. Primește cererea de confirmare.` };
  },
  /** ⬇ Planning Center: plans or songs, in the background (only when connected) */
  linkSongs(web = false) {                         // 🔗 the songs written only as titles: library now, the internet in the background
    const r = linkProgramSongsLocal();
    if (web && r.missing.length) {
      linkProgramSongs({ web: true }).then(x => { const msg = JSON.stringify({ type: 'toast', text: '🔗 ' + songsReport(x) }); for (const c of wss.clients) if (c.readyState === 1) c.send(msg); }).catch(() => {});
      return { ok: true, ...r, note: `Caut pe internet ${r.missing.length} cântări în fundal (Resurse Creștine întâi); le pun în bibliotecă cu eticheta „de verificat” și le leg de program.` };
    }
    return { ok: true, ...r, report: songsReport(r) };
  },
  pcoSync(what = 'plans') {
    if (!(pcoS().appId && pcoS().secret)) return { error: 'Planning Center nu e conectat. Se conectează la ⚙ Setări → Planning Center.' };
    if (pcoJob.running) return { error: 'Importul din Planning Center rulează deja' };
    runPcoImport({ songs: what === 'songs', plans: what !== 'songs' });
    return { ok: true, started: what === 'songs' ? 'cântările' : 'programele', note: 'Rulează în fundal; apar în Planificare / Bibliotecă.' };
  },
  searchSongs, media: mediaList, tags: allTags,
  song: id => db.songs.find(s => s.id === id),
  /** The library song best matching a written title (or null). strict = only a clear title match. */
  findSong(title, strict = false) {
    const q = nrm(String(title).replace(/\(.*?\)|\b(in|în)\s+[A-G][#b]?m?\b|-\s*[A-G][#b]?m?$/g, ' '));
    if (!q) return null;
    const exact = db.songs.find(s => nrm(s.title) === q) || db.songs.find(s => nrm(s.title).startsWith(q) && q.length >= 6)
      || db.songs.find(s => q.startsWith(nrm(s.title)) && nrm(s.title).length >= 6);
    if (exact || strict) return exact || null;
    const r = core.rankSongs(db.songs, q); if (r.length) return r[0];
    const words = q.split(' ').filter(w => w.length > 2);      // most title words in common
    const best = db.songs.map(s => { const t = nrm(s.title); return { s, n: words.filter(w => t.includes(w)).length }; }).sort((a, b) => b.n - a.n)[0];
    return best && best.n >= Math.max(2, Math.ceil(words.length * 0.6)) ? best.s : null;
  },
  /** n songs from a category: rar = not sung for longest, des = most sung, oricare = shuffled. Skips songs already in the program. */
  pickSongs(n, tag, how) {
    const tm = tagMatch(tag), inProg = new Set((this.programSongIds?.() || db.setlist.map(i => i.songId)).filter(Boolean));
    let list = songUsage(60).filter(u => !inProg.has(u.id) && (!tm || tm(u)));
    if (how === 'rar') list.sort((a, b) => a.count - b.count || a.last - b.last);
    else if (how === 'des') list.sort((a, b) => b.count - a.count || b.last - a.last);
    else list = list.map(u => ({ u, r: Math.random() })).sort((a, b) => a.r - b.r).map(x => x.u);
    return list.slice(0, n);
  },
  usage: (days, tag) => songUsage(days || 60).filter(u => !tag || u.tags.some(t => t.toLowerCase() === String(tag).toLowerCase())),
  structure(i) { return songStructure(db.setlist[i]); },
};
function songStructure(it) {                         // sections, order and tracks of a song in a program
    if (!it || it.kind !== 'song') return { error: 'La poziția aceasta nu e o cântare' };
    const song = db.songs.find(s => s.id === it.songId); if (!song) return { error: 'Cântarea nu mai e în bibliotecă' };
    const parsed = core.parseSong(song.body);
    const sections = parsed.filter(x => x.label).map(x => ({ label: x.label, first_line: core.stripChords(x.lines[0] || '').slice(0, 60) }));
    const order = core.arrangementIndexes(parsed, it.arrangement || song.arrangement).map(t => parsed[+t.slice(1)]?.label || '');
    return { title: song.title, key: it.key || song.key || '', sections, order, stems: (song.stems || []).map(x => ({ ...x })) };
}
/** The assistant working on a planned service (Planificare) instead of the program on the screens. */
/** 📄 The songs of a document (a songbook PDF, a Word list, a text), in order: the ones in the library, with the key written next
 *  to them, and the titles that look like songs but are not in the library. A line counts as a title when the document is a
 *  short list, or when Key/CCLI/© follows it, or when the lines after it are that song's words (so a lyric line is not taken for
 *  another song's title). Done by the hub itself, so it works the same with a small local AI. */
export function songsInDoc(text) {
  const lines = String(text || '').split(/\r?\n/).map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const KEY = /\b(?:key|ton(?:ul|alitatea)?|tonalitate)\s*[:\-]?\s*([A-G](?:#|b)?m?)\b/i, MARK = /\b(key|tempo|bpm|ccli|time\s*sig|words and music|autor|ton(ul|alitatea)?)\b|©|\(c\)/i;
  const clean = l => l.replace(/^\s*\d{1,2}\s*[.)\-]\s*/, '').replace(/\s*[\-–|]?\s*\(?\b(?:key|ton(?:ul)?)\s*[:\-]?\s*[A-G][#b]?m?\)?.*$/i, '').replace(/\s*\([A-G][#b]?m?\)\s*$/, '').trim();
  const short = lines.length <= 60;
  const byTitle = new Map(); for (const sg of db.songs) { const t = nrm(sg.title); if (t.length >= 3 && !byTitle.has(t)) byTitle.set(t, sg); }
  const words = t => new Set(nrm(t).split(' ').filter(w => w.length > 2));
  const found = [], missing = [], seen = new Set();
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i]; if (raw.length > 90) continue;
    const c = clean(raw), q = nrm(c); if (q.length < 3 || /^(key|ccli|tempo|bpm|verse|chorus|bridge|strofa|refren|intro|outro|pagina|page)\b/.test(q)) continue;
    const marked = MARK.test(raw.replace(c, '')) || MARK.test(lines[i + 1] || '')       // Key / CCLI right under the title, or under one authors line
      || (MARK.test(lines[i + 2] || '') && /[\/&|]|\b(by|de)\b/i.test(lines[i + 1] || ''));
    const sg = byTitle.get(q) || (marked || short ? aiHub.findSong(c, true) : null);
    const key = (raw.match(KEY) || (marked ? lines.slice(i + 1, i + 3).join(' ').match(KEY) : null) || raw.match(/\(([A-G][#b]?m?)\)\s*$/) || [])[1] || '';
    if (sg) {
      if (seen.has(sg.id)) continue;
      let ok = short || marked;
      if (!ok) { const after = words(lines.slice(i + 1, i + 7).join(' ')), body = words(String(sg.body || '').replace(/\[[^\]]*\]/g, ' '));
        ok = after.size >= 4 && [...after].filter(w => body.has(w)).length / after.size >= 0.5; }
      if (ok) { seen.add(sg.id); found.push({ id: sg.id, title: sg.title, key: key || sg.key || '' }); }
    } else if (marked && !KEY.test(raw) && c.length <= 60 && /[a-zăâîșțA-Z]/.test(c) && !MARK.test(c) && !missing.includes(c)) missing.push(c);
  }
  return { found, missing: missing.slice(0, 20) };
}
/** 📝 A program written as notes (concert, event) → a service in Planificare, done by Reverb itself (program-text.js).
 *  `into`: an empty service already chosen in Planificare is filled instead of making a new one. Returns the reply text. */
export function makeProgram(text, { date = null, title = '', into = '' } = {}) {
  const loose = t => {                             // the library song: the same title, or most of its words (not one word by chance)
    const s = aiHub.findSong(t, true); if (s) return s;
    const q = nrm(t).split(' ').filter(w => w.length > 2); if (q.length < 2) return null;
    const best = aiHub.findSong(t); if (!best) return null;
    const bt = nrm(String(best.title).split(/\s[(\/]/)[0]).split(' ');            // the main title only, not the subtitle in ( ) or after /
    return q.filter(w => bt.includes(w)).length >= Math.ceil(q.length * 2 / 3) ? best : null;
  };
  const r = readProgram(text, { findSong: loose });
  if (!r.items.length) return { error: 'Nu am găsit momente în text (cântări cu bpm, acte, monolog, predică…).' };
  const items = cleanPlanItems(r.items.map(({ inLibrary, ...x }) => x));
  const notes = [r.notes, r.todo.length ? 'De făcut: ' + r.todo.join('; ') : ''].filter(Boolean).join('\n').slice(0, 1000);
  let s = into && db.plan.services.find(x => x.id === into && !x.items.length);
  if (s) { s.items = items; if (title || r.title) s.title = (title || r.title).slice(0, 120); if (date) s.date = date.toISOString(); s.notes = notes; }
  else {
    if (!date) return { error: 'Pe ce dată și la ce oră?' };
    s = { id: crypto.randomUUID(), date: date.toISOString(), title: (title || r.title || 'Eveniment').slice(0, 120), status: 'draft', notes, items, assignments: {} };
    db.plan.services.push(s); db.plan.services.sort((a, b) => a.date.localeCompare(b.date));
  }
  planToLive(); save(); broadcast();
  const msg = JSON.stringify({ type: 'planChanged' }); for (const ws of wss.clients) if (ws.readyState === 1) ws.send(msg);
  const when = new Date(s.date).toLocaleString('ro-RO', { timeZone: 'Europe/Bucharest', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const songs = r.items.filter(x => x.inLibrary !== undefined), inLib = songs.filter(x => x.inLibrary), out = songs.filter(x => !x.inLibrary);
  const acts = r.items.filter(x => x.act).map(x => x.act), cues = r.items.reduce((a, x) => a + (x.cues?.length || 0), 0);
  const mins = r.items.reduce((a, x) => a + x.minutes, 0);
  return { id: s.id, reply: `Am pus în Planificare „${s.title}”, ${when}: ${r.items.length} momente, cam ${mins} min.`
    + (acts.length ? `\nActe: ${acts.join(' · ')}.` : '')
    + (inLib.length ? `\nCu versuri din bibliotecă: ${inLib.map(x => x.title).join(', ')}.` : '')
    + (out.length ? `\nNu sunt în bibliotecă (doar titlu, ton, bpm, cine cântă): ${out.map(x => x.title).join(', ')}.` : '')
    + (cues ? `\n🎬 ${cues} indicații pentru echipe.` : '')
    + (r.todo.length ? `\nDe făcut (în notițele programului): ${r.todo.join('; ')}.` : '')
    + '\nVerifică în Planificare; ce nu e bine se schimbă acolo sau îmi spui mie.' };
}
/** the Assistant: a long program in the conversation and a request to make it (or the date it asked for) → made by makeProgram */
function programReply(clean, serviceId) {
  const INTENT = /program|concert|planific|eveniment|desf[aă][sș]ur|\bf[aă]\b|\bpune|adaug|serviciu|creeaz/i;
  const split = c => {                             // what was asked, and the program text (a file or the pasted notes)
    const k = c.indexOf('\n\n[Fișier: ');
    if (k >= 0) return { ask: c.slice(0, k).trim(), text: c.slice(k).replace(/\n\n\[Fișier: [^\]\n]+\]\n/g, '\n') };
    if (!looksLikeProgram(c)) return { ask: c.trim(), text: '' };
    const first = (c.split('\n').find(l => l.trim()) || '').trim();
    return INTENT.test(first) && first.length < 160 && !/bpm|bmp/i.test(first) ? { ask: first, text: c } : { ask: '', text: c };
  };
  const users = clean.map((m, i) => ({ ...split(m.content), i })).filter((x, k) => clean[x.i].role === 'user');
  const last = users.at(-1), src = users.slice(-3).reverse().find(x => looksLikeProgram(x.text));
  if (!src) return null;
  const prevBot = clean.slice(0, last.i).reverse().find(m => m.role === 'assistant')?.content || '';
  const wants = (src === last && (!src.ask || INTENT.test(src.ask))) || (src !== last && /Pe ce dată/.test(prevBot));
  if (!wants) return null;
  const said = users.filter(x => x.i >= src.i).map(x => x.ask).join(' ');
  const d = parseRoDate(said);
  const open = serviceId && db.plan.services.find(x => x.id === serviceId && !x.items.length);
  const into = open && /\b(aici|[iî]n (acesta|[aă]sta|serviciul (acesta|[aă]sta|ales|deschis)))\b/i.test(said) ? serviceId : '';   // only when asked: never over a Sunday by chance
  if (!d && !into) {
    const r = readProgram(src.text, { findSong: t => aiHub.findSong(t, true) });
    if (!r.items.length) return null;
    const acts = r.items.filter(x => x.act).map(x => x.act);
    return { reply: `Am citit programul${r.title ? ` „${r.title}”` : ''}: ${r.items.length} momente${acts.length ? ' (' + acts.join(' · ') + ')' : ''}. Pe ce dată și la ce oră îl pun în Planificare? (de ex. „20 decembrie la 18”)`
      + (open ? ` Sau scrie „aici” și îl pun în serviciul deschis (${open.title}, ${new Date(open.date).toLocaleDateString('ro-RO', { timeZone: 'Europe/Bucharest', day: 'numeric', month: 'long' })}).` : '') };
  }
  const title = said.match(/[„"]([^"”]{3,80})[”"]/)?.[1] || '';
  const res = makeProgram(src.text, { date: d?.date || null, title, into });
  if (res.error) return { reply: res.error };
  const hour = d && !d.time ? ` (N-ai spus ora; am pus ${d.date.toLocaleTimeString('ro-RO', { timeZone: 'Europe/Bucharest', hour: '2-digit', minute: '2-digit' })}.)` : '';
  return { reply: res.reply + hour, actions: ['make_program'], serviceId: res.id };
}
export function planHub(serviceId) {
  const svc = () => db.plan.services.find(x => x.id === serviceId);
  const commit = items => { const s = svc(); applyLogged(db.plan, { op: 'setItems', id: s.id, items }, { kind: 'asistent', name: 'Asistent' }); planToLive(); save(); broadcast();
    const msg = JSON.stringify({ type: 'planChanged' }); for (const ws of wss.clients) if (ws.readyState === 1) ws.send(msg); };
  return {
    ...aiHub,
    state() {
      const s = svc(); if (!s) return { error: 'Serviciul nu mai există' };
      return { where: 'Planificare (serviciul ales, nu ecranele)', church: activeChurch().name, service: { title: s.title, date: s.date, status: s.status },
        program: s.items.map((it, i) => ({ position: i + 1, kind: it.kind, title: it.kind === 'song' ? db.songs.find(x => x.id === it.songId)?.title : it.title,
          key: it.key || '', minutes: it.minutes, leader: it.leader || '', arrangement: it.arrangement, slides: it.slides?.length || 0 })),
        team: serviceWarnings(db.plan, s), ...catalogNames() };
    },
    run(m) {
      const s = svc(); if (!s) return 'Serviciul nu mai există';
      const items = s.items.map(x => ({ ...x })), at = n => Number.isInteger(n) && items[n] ? items[n] : null;
      switch (m.type) {
        case 'addItem': {
          const it = m.kind === 'song' ? { kind: 'song', songId: m.songId, ...(m.songId ? {} : { title: m.title || '' }), key: m.key || '', minutes: m.minutes || 5 } : { kind: m.kind, title: m.title || '', minutes: m.minutes || 5 };   // a song only as a place („Cântare de laudă”) keeps its title
          items.splice(Number.isInteger(m.at) ? m.at : items.length, 0, it); break;
        }
        case 'removeItem': if (!at(m.item)) return 'Nu există poziția'; items.splice(m.item, 1); break;
        case 'moveItem': { if (!at(m.item)) return 'Nu există poziția'; const to = Math.max(0, Math.min(items.length - 1, m.to)); const [x] = items.splice(m.item, 1); items.splice(to, 0, x); break; }
        case 'updateItem': if (!at(m.item)) return 'Nu există poziția'; for (const k of ['title', 'key', 'minutes', 'leader', 'cues', 'act']) if (k in (m.patch || {})) items[m.item][k] = m.patch[k]; break;
        case 'setKey': if (!at(m.item)) return 'Nu există poziția'; items[m.item].key = m.key; break;
        case 'arrangement': if (!at(m.item)) return 'Nu există poziția'; if (Array.isArray(m.value)) items[m.item].arrangement = m.value; else delete items[m.item].arrangement; break;
        case 'setStems': { const it = at(m.item); const song = it && db.songs.find(x => x.id === it.songId); if (!song) return 'Nu e o cântare';
          song.stems = m.stems.map(x => ({ file: x.file, name: x.name, vol: Math.min(1.5, Math.max(0, +x.vol)), muted: !!x.muted, pan: +x.pan || 0, ...(cleanVol(x.env) ? { env: cleanVol(x.env) } : {}), ...stemClips(x) })); save(); return null; }
        case 'service': { const v = m.value || {}; if (v.title) s.title = String(v.title).slice(0, 120); if (v.startsAt) s.date = v.startsAt; save(); broadcast(); return null; }
        case 'saveSong': return aiHub.run(m);
        default: return 'Asta se face în Live, nu în Planificare';
      }
      commit(items); return null;
    },
    structure: i => songStructure(svc()?.items[i]),
    fillTeam: (sid, dept) => aiHub.fillTeam(sid || serviceId, dept),
    proposeTeam: dept => aiHub.proposeTeam(serviceId, dept),
    schedulePerson: a => aiHub.schedulePerson(a, serviceId),
    chords: t => aiHub.chords(t),
    lights,
    programSongIds: () => (svc()?.items || []).map(i => i.songId),
  };
}

// --- Add chords from resursecrestine.ro (runs in the background) ---------------------
// --- Planning Center (read only): songs with chords and upcoming plans ------------------------
const PCO_FILE = path.join(DATA_DIR, 'planningcenter.json');      // the token stays on this computer
// one Planning Center account per church (a leader can serve in two churches with two accounts)
let pcoAll = { byChurch: {} };
try {
  const f = JSON.parse(fs.readFileSync(PCO_FILE, 'utf8'));
  pcoAll = f.byChurch ? f : { byChurch: { [db.activeChurch]: f } };          // the old single account belongs to the church that was open
} catch {}
const pcoS = () => (pcoAll.byChurch[db.activeChurch] ||= { appId: '', secret: '', typeIds: [] });
const savePco = () => fs.writeFileSync(PCO_FILE, JSON.stringify(pcoAll, null, 2), { mode: 0o600 });
// songs remember which account they came from, so a second account never overwrites the first one's versions
const pcoAccount = () => pcoS().appId ? crypto.createHash('sha256').update(pcoS().appId).digest('hex').slice(0, 10) : '';
const pcoPublic = () => ({ church: activeChurch().name, connected: !!(pcoS().appId && pcoS().secret), appIdHint: pcoS().appId ? pcoS().appId.slice(0, 6) + '…' : '',
  typeIds: pcoS().typeIds, lastImport: pcoS().lastImport || null });
const pcoJob = { running: false };
function pcoEvent(o) {
  const msg = JSON.stringify({ type: 'pco', ...o });
  for (const ws of wss.clients) if (ws.readyState === 1) ws.send(msg);
}
const foldTitle = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// a looser title: without a number in front ("1. Este-un vânt"), without what is in brackets ("(Cântă suflete)") and "live"…
const looseTitle = t => foldTitle(String(t || '').replace(/[([{].*?[)\]}]/g, ' ')).replace(/^\d+\s+/, '').replace(/\b(live|acoustic|official|version|varianta|v\d)\b/g, ' ').replace(/\s+/g, ' ').trim();
// the first words that are sung (no chords, no section names), to recognise the same song under another title
const firstWords = body => foldTitle(core.parseSong(String(body || '')).flatMap(sec => sec.lines).map(l => core.stripChords(l)).filter(l => l.trim()).slice(0, 2).join(' ')).slice(0, 40);
/** The songs of the library that are this Planning Center song: its own id, the same title, the same title written
 *  a little differently with the same first words, or the same first words. The best match comes first. */
export function sameSongs(x, body) {
  const ft = foldTitle(x.title), lt = looseTitle(x.title), fw = firstWords(body);
  const score = s => s.pcoId && s.pcoId === x.pcoId ? 4 : foldTitle(s.title) === ft ? 3
    : lt && looseTitle(s.title) === lt && (fw.length < 12 || firstWords(s.body) === fw || !firstWords(s.body)) ? 2
    : fw.length >= 20 && firstWords(s.body) === fw ? 1 : 0;
  return db.songs.map(s => [s, score(s)]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]).map(([s]) => s);
}
/** Every program (all churches, Live and planned) that used `from` now uses `to`. */
function repointSong(from, to) {
  const fix = items => { for (const it of items || []) if (it.songId === from) it.songId = to; };
  fix(db.setlist); for (const s of db.plan?.services || []) fix(s.items);
  for (const c of Object.values(db.churchData || {})) { fix(c.setlist); for (const s of c.plan?.services || []) fix(s.items); }
}

/** Put Planning Center songs into the library: new ones are added, existing ones only get chords if they had none.
 *  With `prefer` ("Planning Center has the right version") the same song in the library is replaced, and copies of it
 *  (the same song twice) become one: the programs that used a copy use the replaced song. */
export function mergePcoSongs(list, { prefer = false, account = '' } = {}) {
  let added = 0, chords = 0, skipped = 0, replaced = 0, merged = 0, backedUp = false;
  for (const x of list) {
    const body = prepBody(x.body);
    if (!x.title || !body.trim()) { skipped++; continue; }
    const hits = sameSongs(x, body), have = hits[0];
    if (have) {
      if (prefer) {                                  // the same song more than once in the library: keep one
        for (const dup of hits.slice(1)) {
          if (dup.pcoAccount && account && dup.pcoAccount !== account) continue;          // another church's version stays
          if (dup.pcoId && x.pcoId && dup.pcoId !== x.pcoId && dup.pcoId !== have.pcoId) continue;   // another Planning Center song
          if (!backedUp) { try { libraryBackup(); } catch {} backedUp = true; }
          repointSong(dup.id, have.id); db.songs = db.songs.filter(s => s !== dup); merged++;
        }
      }
      const other = have.pcoAccount && account && have.pcoAccount !== account;     // the same song, already brought from another account
      if (!other) { have.pcoId = x.pcoId; if (account) have.pcoAccount = account; }
      // "Planning Center has the right version": its words, chords, key and order replace ours (ours stays in song.before)
      if (prefer && !other && (core.hasChords(body) || !core.hasChords(have.body)) && body.trim() !== have.body.trim()) {
        have.before = { body: have.body, key: have.key || '', arrangement: have.arrangement, savedAt: new Date().toISOString() };
        have.body = body; have.key = x.key || core.readMeta(body).key || have.key || '';
        if (x.bpm >= 30 && x.bpm <= 300) have.bpm = Math.round(x.bpm);
        const labels = core.parseSong(body).map(sec => sec.label.toLowerCase());
        const order = (x.sequence || []).map(l => String(l)).filter(l => labels.includes(l.toLowerCase()));
        const arr = order.length >= 2 ? order : core.autoArrangement(body);
        if (arr) have.arrangement = arr; else delete have.arrangement;
        have.title = x.title.slice(0, 120);                       // the Planning Center title too (no „1.” in front, diacritics)
        have.source = 'planningcenter'; have.updatedAt = new Date().toISOString(); replaced++;
        continue;
      }
      if (!core.hasChords(have.body) && core.hasChords(body)) {
        const r = core.applyChords(have.body, body);
        if (r.match >= 0.6) { have.body = r.body; have.key ||= x.key || core.guessKey(r.body) || ''; have.updatedAt = new Date().toISOString(); chords++; }
      }
      continue;
    }
    const labels = core.parseSong(body).map(sec => sec.label.toLowerCase());
    const order = (x.sequence || []).map(l => String(l)).filter(l => labels.includes(l.toLowerCase()));
    db.songs.push({ id: crypto.randomUUID(), title: x.title.slice(0, 120), author: x.author || '', key: x.key || core.readMeta(body).key || '', body, ...(account ? { pcoAccount: account } : {}),
      ...(x.bpm >= 30 && x.bpm <= 300 ? { bpm: Math.round(x.bpm) } : {}),
      source: 'planningcenter', pcoId: x.pcoId, ccli: x.ccli || '', ...(order.length >= 2 ? { arrangement: order } : core.autoArrangement(body) ? { arrangement: core.autoArrangement(body) } : {}),
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    added++;
  }
  return { added, chords, skipped, replaced, ...(merged ? { merged } : {}) };
}

/** Planning Center plans become programs of the selected church (the teams stay as they are in Betleem). */
export function mergePcoPlans(plans) {
  let added = 0, updated = 0;
  for (const p of plans) {
    if (!p.date) continue;
    let svc = db.plan.services.find(s => s.pcoId === p.pcoId), joined = false;
    // 🔗 2 Jan 2027: the program of that day already made in Reverb (same start, give or take two hours, and only one such) IS this
    //   plan: it takes the link instead of a second program appearing beside it. Its people, its title and, when Planning Center
    //   has no moments yet, its moments stay.
    if (!svc) { const at = Date.parse(p.date), near = db.plan.services.filter(s => !s.pcoId && !s.archived && Math.abs(Date.parse(s.date) - at) <= 2 * 3600e3);
      if (near.length === 1) { svc = near[0]; svc.pcoId = p.pcoId; joined = true; updated++; } }
    else updated++;
    if (!svc) { svc = { id: crypto.randomUUID(), status: 'draft', items: [], assignments: {}, pcoId: p.pcoId }; db.plan.services.push(svc); added++; }
    const bare = /^[A-Z][a-z]+ \d{1,2}, \d{4}$/.test(String(p.title).trim());                 // Planning Center's own name for a plan with no title
    if (!(bare && svc.title)) svc.title = String(p.title).slice(0, 80);
    svc.date = new Date(p.date).toISOString();
    if (joined && !p.items.length) continue;
    // the moments already here keep their id and what Reverb added to them (background, arrangement, notes…);
    // only what Planning Center says changes: order, key, length (8 Dec: the sync now runs by itself, often)
    const was = [...(svc.items || [])], take = pred => { const i = was.findIndex(pred); return i < 0 ? null : was.splice(i, 1)[0]; };
    svc.items = p.items.map(it => {
      const song = it.type === 'song' && db.songs.find(s => s.pcoId === it.songId);
      const minutes = it.seconds ? Math.max(1, Math.round(it.seconds / 60)) : 5;
      const fresh = song ? { kind: 'song', songId: song.id, key: it.key || '', minutes, title: '' }
        : { kind: it.type === 'song' ? 'other' : pco.itemKind(it.title), title: it.title.slice(0, 80), minutes };
      const old = take(x => song ? x.kind === 'song' && x.songId === song.id : x.kind !== 'song' && x.title === fresh.title);
      return old ? Object.assign(old, { key: fresh.key || old.key, minutes: fresh.minutes }) : { id: crypto.randomUUID(), ...fresh };
    });
  }
  // 👥 who serves where, from Planning Center (src/pco-team.js)
  const teams = mergeTeams(db.plan, plans.filter(p => p.date).map(p => ({ svc: db.plan.services.find(s => s.pcoId === p.pcoId), team: p.team })));
  if (teams.places) Object.assign(mergePcoPlans, { lastTeams: teams });
  db.plan.services.sort((a, b) => a.date.localeCompare(b.date));
  return { added, updated, people: teams.people, places: teams.places };
}

async function runPcoImport({ songs, plans, only = null, openId = null, prefer = false }) {
  Object.assign(pcoJob, { running: true });
  const res = {};
  try {
    if (songs) {
      const list = await pco.fetchSongs(pcoS(), { onProgress: e => pcoEvent({ running: true, step: 'cântări', ...e }) });
      Object.assign(res, mergePcoSongs(list, { prefer, account: pcoAccount() })); save();
    }
    if (plans) {
      pcoEvent({ running: true, step: 'programe', done: 0, total: 0 });
      let types = pcoS().typeIds || [];
      if (!types.length && !only) types = (await pco.serviceTypes(pcoS())).map(t => t.id).slice(0, 6);   // none chosen yet: all of them (8 Dec)
      const list = await pco.fetchPlans(pcoS(), types, { only });
      // songs used in these plans but not imported yet come along too
      const missing = [...new Set(list.flatMap(p => p.items.filter(i => i.type === 'song' && i.songId && !db.songs.some(s => s.pcoId === i.songId)).map(i => i.songId)))];
      if (missing.length) {
        const extra = [];
        for (const id of missing) extra.push(...(await pco.fetchSongs(pcoS(), { onlyIds: [id] }).catch(() => [])));
        mergePcoSongs(extra, { prefer, account: pcoAccount() });
      }
      Object.assign(res, { plans: mergePcoPlans(list) });
      const open = openId && db.plan.services.find(x => x.pcoId === openId);
      if (open) {                                    // straight into Live
        db.setlist = open.items.map(it => ({ ...structuredClone(it), notes: [] }));
        db.service = { title: open.title, startsAt: open.date, planId: open.id };
        Object.assign(live, { item: -1, slide: 0, blank: false, logo: false });
        res.opened = open.title;
      }
      save();
    }
    pcoS().lastImport = new Date().toISOString(); savePco();
    pcoEvent({ finished: true, ...res }); broadcast();
    const msg = JSON.stringify({ type: 'planChanged' });
    for (const ws of wss.clients) if (ws.readyState === 1) ws.send(msg);
  } catch (e) { pcoEvent({ finished: true, error: e.message }); }
  finally { pcoJob.running = false; }
}

// 🔁 Planning Center by itself (8 Dec): every 30 minutes the upcoming plans, their songs and who serves come over,
// so the scheduling is done once, there. Not while something is on the hall screen; off with pco.auto = false.
setInterval(() => {
  try {
    const c = pcoS(); if (!c.appId || !c.secret || c.auto === false || pcoJob.running) return;
    if (!live.blank && live.item >= 0 && Date.now() - liveChangedAt < 600e3) return;
    runPcoImport({ songs: false, plans: true });
  } catch (e) { logError('Planning Center automat', e); }
}, 30 * 60e3).unref?.();
setTimeout(() => { try { const c = pcoS(); if (c.appId && c.secret && c.auto !== false && !pcoJob.running) runPcoImport({ songs: false, plans: true }); } catch {} }, 5 * 60e3).unref?.();

const chordsJob = { running: false, stop: false };
function chordsEvent(o) {
  const msg = JSON.stringify({ type: 'chords', ...o });
  for (const ws of wss.clients) if (ws.readyState === 1) ws.send(msg);
}
// safety copy of the library before changing many songs
function libraryBackup() {
  const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
  fs.writeFileSync(path.join(DATA_DIR, `library.backup-${stamp}.json`), JSON.stringify(db, null, 2));
}
async function runChordsJob(list) {
  Object.assign(chordsJob, { running: true, stop: false });
  try {
    const result = await addChordsToSongs(list, core, {
      shouldStop: () => chordsJob.stop,
      extraSheets: q => searchLyrics(q, { chords: true, normalize: core.normalizeImported, limit: 4 }).then(r => r.filter(x => x.hasChords)),
      onProgress: p => chordsEvent({ ...p, running: true }),
      onSong: (song, r) => {
        song.body = r.body;
        if (!song.key) song.key = r.key;
        song.chordsSource = r.url;
        song.updatedAt = new Date().toISOString();
        save();
      },
    });
    chordsEvent({ running: false, finished: true, added: result.added.length, missed: result.missed, spread: result.spread.length });
    broadcast();
  } catch (e) {
    chordsEvent({ running: false, finished: true, error: e.message });
  } finally { chordsJob.running = false; }
}

async function aiFixBody(text) {                           // diacritics, spelling, hyphens: line by line, chords back on their words
  const lines = String(text).split('\n'), idx = [];
  lines.forEach((l, i) => { const t = core.stripChords(l).trim(); if (t && !core.isChordLine(t) && !/^\{/.test(t) && !/:\s*$/.test(t)) idx.push(i); });
  if (!idx.length) return { body: text, changed: 0 };
  const ask = idx.map((i, k) => `${k + 1}| ${core.stripChords(lines[i]).trim()}`).join('\n');
  let answer;
  {
    answer = await askAI(aiSettings, 'Corectezi versuri de cântări creștine în limba română. Pui diacriticele corecte (ă, â, î, ș, ț), corectezi greșelile de scriere și cratima (s-a, într-o, m-ai), majuscula la începutul rândului și la numele lui Dumnezeu (Isus, Domnul, Tu/Ție când e despre El). NU schimbi cuvintele, ordinea lor, rima sau sensul; nu adaugi și nu scoți rânduri. Primești rânduri numerotate „N| text”. Răspunzi DOAR cu aceleași rânduri, în același format „N| text”, fără alte explicații.', ask);
  }
  const fixed = new Map();
  for (const m of String(answer).matchAll(/^\s*(\d+)\s*\|\s?(.*)$/gm)) fixed.set(+m[1], m[2].trim());
  const norm = w => core.normWord(w), words = t => t.split(/\s+/).map(norm).filter(Boolean);
  let changed = 0; const out = lines.slice();
  idx.forEach((i, k) => {
    const old = core.stripChords(lines[i]).trim(), neu = fixed.get(k + 1);
    if (!neu || neu === old) return;
    const a = words(old), b = words(neu);                       // the same words (diacritics apart), give or take one
    const same = a.filter(w => b.includes(w)).length;
    if (Math.abs(a.length - b.length) > 1 || same < Math.max(1, a.length - 1)) return;
    const lead = lines[i].match(/^\s*/)[0];
    out[i] = /\[[A-H]/.test(lines[i]) ? core.applyChords(lead + neu, lines[i]).body : lead + neu;   // chords back on their words
    changed++;
  });
  return { body: out.join('\n'), changed };
}
// 🪄 THE LIBRARY CARETAKER (7 Dec 2026, asked by the owner: „n-am nevoie de comenzi, el trebuie să le facă singur”).
// In the background, never while the hall is busy, a few minutes after start, every 6 hours and soon after a song is written:
//  · what is safe happens by itself: the songs are prepared (prepLibrary: site marks, capital letters, names),
//    a song without a key gets the one its chords say, and a song written in the last 2 days gets its chords
//    from the internet at once, on the whole song (↶ in the message undoes it);
//  · the rest waits in one list, „Aplică” / „Lasă”: chords found for older songs, chords spread to every verse,
//    a key whose major/minor disagrees with the chords (G minor written, G major played), songs saved twice.
// Nothing in today's program is changed by itself. A copy of the library is kept before applying.
// 🕘 When the church uses this computer (the owner, 7 Dec): Thursday from 16:30, all Saturday (rehearsals), Sunday
// until 13:00. Outside those hours the heavy work runs (the deep chord search, the AI spelling check). Changeable in
// library.json → careBusy: [{ day: 0-6 (0 = Sunday), from: 'HH:MM', to: 'HH:MM' }].
const CARE_BUSY = [{ day: 4, from: '16:30', to: '24:00' }, { day: 6, from: '00:00', to: '24:00' }, { day: 0, from: '00:00', to: '13:00' }];
function careFreeTime(d = new Date()) {
  const min = t => { const [h, m] = String(t).split(':').map(Number); return h * 60 + (m || 0); }, now = d.getHours() * 60 + d.getMinutes();
  return !(Array.isArray(db.careBusy) ? db.careBusy : CARE_BUSY).some(b => b.day === d.getDay() && now >= min(b.from) && now < min(b.to));
}
const careHash = t => crypto.createHash('sha1').update(String(t || '')).digest('hex').slice(0, 12);
const careHasChords = b => /\[[A-H][^\]]*\]/.test(b || '');
const careUndo = new Map();                                  // songId → body before an automatic change (this run of the app)
let careBusy = false, careSoonT = null; const careSoonIds = new Set();
function careSummary() {
  const it = db.care?.items || [], c = k => it.filter(x => x.kind === k).length;
  return { n: it.length, at: db.care?.at || 0, running: careBusy, chords: c('chords'), spread: c('spread'), key: c('key'), fix: c('fix'), program: it.find(x => x.kind === 'program')?.n || 0, oldpres: it.find(x => x.kind === 'oldpres')?.n || 0, bin: it.find(x => x.kind === 'bin')?.n || 0, dup: it.find(x => x.kind === 'dup')?.n || 0, free: careFreeTime() };
}
function careSend(o) { const msg = JSON.stringify({ type: 'care', ...careSummary(), ...o }); for (const ws of wss.clients) if (ws.readyState === 1) ws.send(msg); }
async function careOnline() { try { const r = await fetch('https://www.resursecrestine.ro/', { method: 'HEAD', signal: AbortSignal.timeout(6000) }); return r.status < 500; } catch { return false; } }
async function careRun({ only = null, force = false } = {}) {
  if (careBusy || chordsJob.running || !autoPrepOn()) return;
  const deep = careFreeTime();
  if (!only && !deep && !force) return;                      // church hours: only the songs just written (careSoon) or „Verifică acum”
  const hallBusy = () => !live.blank && live.item >= 0 && Date.now() - liveChangedAt < 120e3;
  if (hallBusy()) { setTimeout(() => careRun({ only }), 5 * 60e3).unref?.(); return; }   // something is on the hall screen right now: later
  careBusy = true;
  try {
    const open = new Set((db.setlist || []).filter(i => i.kind === 'song').map(i => i.songId));
    const songs = (db.songs || []).filter(x => (only ? only.has(x.id) : true));
    const no = (x, k) => (x.careNo || []).includes(k);
    const keep = (db.care?.items || []).filter(i => ['program', 'oldpres', 'bin'].includes(i.kind) && only || (i.kind !== 'dup' && db.songs.some(x => x.id === i.id && careHash(x.body) === i.base)));
    const has = (id, k) => keep.some(i => i.id === id && i.kind === k);
    const fresh = []; let keys = 0, auto = [];
    if (!only) try { prepLibrary(); } catch (e) { logError('îngrijire: pregătire', e); }
    if (!only && deep && Date.now() - (db.tidyAt || 0) > 20 * 3600e3) {   // 🧹 once a day: old library copies packed (src/tidy.js)
      try { const t = tidyCopies(DATA_DIR); db.tidyAt = Date.now(); if (t.packed) console.log(`🧹 ${t.packed} copii vechi ale bibliotecii împachetate (${Math.round(t.freed / 1048576)} MB eliberați)`); } catch (e) { logError('îngrijire: copiile vechi', e); }
    }
    for (const x of songs) {
      if (!careHasChords(x.body)) continue;
      const d = core.detectKey(x.body);
      if (!x.key && d.key) { x.key = d.key; keys++; continue; }   // only metadata: no key yet → the one the chords say
      const root = k => String(k || '').replace(/m$/, '');
      if (x.key && d.key && d.sure >= 0.2 && root(x.key) === root(d.key) && x.key !== d.key && !no(x, 'key') && !has(x.id, 'key'))
        fresh.push({ kind: 'key', id: x.id, title: x.title, from: x.key, to: d.key, base: careHash(x.body) });
      if (core.fillChords && !no(x, 'spread') && !has(x.id, 'spread')) {
        try { const r = core.fillChords(x.body); if (r.filled) fresh.push({ kind: 'spread', id: x.id, title: x.title, body: r.body, base: careHash(x.body) }); } catch {}
      }
    }
    if (keys) save();
    const prevDup = db.care?.items?.find(i => i.kind === 'dup')?.n || 0;
    let dup = only ? prevDup : 0;
    if (!only) try { dup = new Set(core.similarSongs(db.songs.map(x => x.body), 0.85).map(p => p[1])).size; } catch {}
    // chords from the internet: the newest songs first, at most 30 a run, a song that found nothing is tried again after a month
    const month = 30 * 864e5, recent = x => Date.now() - Date.parse(x.createdAt || x.updatedAt || 0) < 2 * 864e5;
    const todo = songs.filter(x => !careHasChords(x.body) && !no(x, 'chords') && !has(x.id, 'chords') && !(x.chordsTried && Date.now() - Date.parse(x.chordsTried) < month))
      .sort((a, b) => Date.parse(b.updatedAt || b.createdAt || 0) - Date.parse(a.updatedAt || a.createdAt || 0)).slice(0, only ? 10 : deep ? 150 : 30);
    if (todo.length && await careOnline()) {
      const extraSheets = q => searchLyrics(q, { chords: true, normalize: core.normalizeImported, limit: 4 }).then(r => r.filter(x => x.hasChords));
      for (const x of todo) {
        if (hallBusy()) break;                                       // the hall started: stop, the rest next time
        if (!only && !force && !careFreeTime()) break;            // church hours began: the rest next time
        let r = null; try { r = await findChords(x, core, { extraSheets, deep }); } catch {}
        if (!r) { x.chordsTried = new Date().toISOString(); continue; }
        const key = core.detectKey(r.body).key || r.key;
        if (recent(x) && !open.has(x.id)) {                          // just written: on the whole song now, with ↶
          careUndo.set(x.id, { body: x.body, key: x.key });
          x.body = r.body; if (!x.key) x.key = key; x.chordsSource = r.url; x.updatedAt = new Date().toISOString(); auto.push(x);
        } else fresh.push({ kind: 'chords', id: x.id, title: x.title, body: r.body, key, url: r.url, base: careHash(x.body) });
      }
      save();
    }
    // ✍️ the spelling (diacritics, typos, hyphens) with the AI, only in the quiet hours: Romanian songs written without
    // diacritics first, then the rest once; at most 40 a run (Ollama on this Mac is slow, and nothing else needs it then)
    if (deep && !only) {
      const ro = b => /\b(și|si|în|in|Doamne|Domnul|Isus|eu|tu|ne|cu|că|ca|de|pe)\b/i.test(b), letters = b => core.stripChords(b).replace(/[^a-zăâîșşțţ]/gi, '').length;
      const diac = b => /[ăâîșşțţ]/i.test(b), need = x => ro(x.body) && letters(x.body) > 60 && !x.aiChecked && !no(x, 'fix') && !has(x.id, 'fix') && !open.has(x.id);
      const list = db.songs.filter(need).sort((a, b) => diac(a.body) - diac(b.body)).slice(0, 40);
      for (const x of list) {
        if (!careFreeTime() || hallBusy()) break;
        const base = careHash(x.body); let r;
        try { r = await aiFixBody(x.body); } catch (e) { console.log('🪄 corectura cu AI nu merge acum:', e.message); break; }   // no AI here: try another day
        x.aiChecked = new Date().toISOString();
        if (r.changed && careHash(x.body) === base) fresh.push({ kind: 'fix', id: x.id, title: x.title, body: r.body, n: r.changed, base });
      }
      save();
    }
    const extra = [];
    // 🧹 presentations imported for one Sunday (pres-…jpg) that no program, plan or Look uses any more, untouched for
    // 30 days: proposed to the bin (Coș), the whole presentation together; and the bin emptied of what sits there over
    // 30 days. Both only with „Aplică” (8 Dec, „sunt unele ppt doar pentru duminică”). Tracks and backgrounds: never.
    if (deep && !only) try {
      const used = JSON.stringify([db.setlist, db.plan, db.churchData, db.looks, db.display, db.props, db.macros, db.stageLayouts, db.timers]);
      const groups = new Map(), old = Date.now() - 30 * 864e5;
      for (const f of fs.readdirSync(MEDIA_DIR)) {
        const m = f.match(/^(pres-.+)-\d+\.(jpe?g|png|webp)$/i); if (!m) continue;
        let st; try { st = fs.statSync(path.join(MEDIA_DIR, f)); } catch { continue; }
        const g = groups.get(m[1]) || { files: [], bytes: 0, newest: 0, used: false };
        g.files.push(f); g.bytes += st.size; g.newest = Math.max(g.newest, st.mtimeMs); g.used ||= used.includes(m[1]); groups.set(m[1], g);
      }
      const unused = [...groups.entries()].filter(([, g]) => !g.used && g.newest < old);
      if (unused.length) extra.push({ kind: 'oldpres', n: unused.length, files: unused.flatMap(([, g]) => g.files), mb: Math.round(unused.reduce((t, [, g]) => t + g.bytes, 0) / 1048576 * 10) / 10,
        names: unused.slice(0, 6).map(([k]) => k.replace(/^pres-/, '').replace(/-[a-z0-9]{6,9}$/, '').replace(/[-_]+/g, ' ')) });
      const BIN = path.join(DATA_DIR, 'cos'), binOld = [];
      try { for (const f of fs.readdirSync(BIN)) { try { const st = fs.statSync(path.join(BIN, f)); if (st.isFile() && st.mtimeMs < old && Date.now() - st.ctimeMs > 30 * 864e5) binOld.push([f, st.size]); } catch {} } } catch {}
      if (binOld.length) extra.push({ kind: 'bin', n: binOld.length, files: binOld.map(x => x[0]), mb: Math.round(binOld.reduce((t, x) => t + x[1], 0) / 1048576 * 10) / 10 });
    } catch (e) { logError('îngrijire: prezentări vechi', e); }
    // 📋 the open program: moments written only as a song title (from Planning Center, a document…) get their song
    const titled = (db.setlist || []).filter(songLike).length;
    const items = [...keep.filter(i => !['program', 'oldpres', 'bin'].includes(i.kind)), ...fresh];
    for (const x of extra) { items.push(x); const was = (db.care?.items || []).find(k => k.kind === x.kind); if (!was || was.n !== x.n) fresh.push({ kind: x.kind }); }
    if (titled) { items.push({ kind: 'program', n: titled }); if (!keep.some(i => i.kind === 'program' && i.n === titled)) fresh.push({ kind: 'program' }); }
    if (dup) items.push({ kind: 'dup', n: dup });
    db.care = { at: Date.now(), items: items.slice(0, 400) }; save(); broadcast();
    const newOnes = fresh.length + (dup && dup !== prevDup ? 1 : 0);
    careSend({ fresh: newOnes, auto: auto.map(x => ({ id: x.id, title: x.title })), keys });
    if (fresh.length || auto.length || keys) console.log(`🪄 îngrijire: ${auto.length} cu acorduri puse singur, ${keys} tonuri, ${fresh.length} de aplicat, ${dup} dubluri`);
  } catch (e) { logError('îngrijirea bibliotecii', e); }
  finally { careBusy = false; }
}
function careSoon(id) {                                      // a song was written or saved without chords: look for them in half a minute
  if (!id || !autoPrepOn()) return; careSoonIds.add(id); clearTimeout(careSoonT);
  careSoonT = setTimeout(() => { const ids = new Set(careSoonIds); careSoonIds.clear(); careRun({ only: ids }); }, 30e3); careSoonT.unref?.();
}
function careApply(sel) {                                    // sel: list of item indexes, or null = everything
  const items = db.care?.items || [], pick = sel ? items.filter((_, i) => sel.includes(i)) : items;
  if (!pick.length) return { applied: 0 };
  try { libraryBackup(); } catch { return { applied: 0, error: 'Nu am putut face copia bibliotecii, deci nu am schimbat nimic.' }; }
  let applied = 0, merged = 0; const now = new Date().toISOString();
  for (const it of pick) {
    if (it.kind === 'dup') { try { merged = mergeDuplicates().removed || 0; applied++; } catch {} continue; }
    if (it.kind === 'oldpres' || it.kind === 'bin') {         // 🧹 to the bin (undo: Coș), or the bin emptied (the user said so)
      const BIN = path.join(DATA_DIR, 'cos'); fs.mkdirSync(BIN, { recursive: true });
      for (const f of it.files || []) { const n = path.basename(String(f)); try {
        if (it.kind === 'oldpres') { if (fs.existsSync(path.join(MEDIA_DIR, n))) fs.renameSync(path.join(MEDIA_DIR, n), path.join(BIN, n)); }
        else if (fs.existsSync(path.join(BIN, n))) fs.rmSync(path.join(BIN, n)); } catch {} }
      applied++; continue;
    }
    if (it.kind === 'program') { applied++; linkProgramSongs({ web: true }).then(r => careSend({ note: '📋 ' + songsReport(r) })).catch(e => logError('îngrijire: programul', e)); continue; }
    const x = db.songs.find(y => y.id === it.id); if (!x || careHash(x.body) !== it.base) continue;   // changed since: left alone
    if (it.kind === 'key') x.key = it.to;
    else { x.body = it.body; if (it.kind === 'chords') { if (!x.key) x.key = it.key; x.chordsSource = it.url; } }
    x.updatedAt = now; applied++;
  }
  db.care.items = items.filter(i => !pick.includes(i)); save(); broadcast();
  return { applied, merged };
}
function careDismiss(sel) {                                  // „Lasă”: not proposed again for that song
  const items = db.care?.items || [], pick = sel ? items.filter((_, i) => sel.includes(i)) : items;
  for (const it of pick) { const x = it.id && db.songs.find(y => y.id === it.id); if (x) x.careNo = [...new Set([...(x.careNo || []), it.kind])]; }
  db.care.items = items.filter(i => !pick.includes(i)); save(); broadcast();
}
setTimeout(() => careRun(), 4 * 60e3).unref?.(); setInterval(() => careRun(), 3600e3).unref?.();   // every hour, but only in the quiet hours

// Once (2026.11.23.5, again in .7 for half-converted lines and bars): songs saved with chord letters as lines of words ("f", "Eb f Db Ab", "Intro: Ab Db") or with
// "Pre: …" / "R: …" in front of the words are cleaned like a new import, so the hall shows only the words.
// A copy of the library is kept first; a song whose sections changed loses its custom order (it gets the automatic one).
if (!db.migrated?.chordLines2) {
  try {
    const bad = db.songs.filter(x => core.needsChordCleanup?.(x.body || ''));
    if (bad.length) {
      libraryBackup();
      for (const song of bad) {
        const before = core.parseSong(song.body).length;
        song.body = core.normalizeImported(song.body); song.updatedAt = new Date().toISOString();
        if (core.parseSong(song.body).length !== before) {
          if (song.arrangement) song.arrangement = core.autoArrangement(song.body) || undefined;
          const lists = [db.setlist, db.plan?.services?.flatMap(s => s.items) || [], ...Object.values(db.churchData || {}).flatMap(c => [c.setlist || [], c.plan?.services?.flatMap(s => s.items) || []])];
          for (const it of lists.flat()) if (it?.songId === song.id) { delete it.arrangement; delete it.slideStyles; delete it.slideLayers; delete it.slideText; }
        }
      }
      console.log(`Cântări curățate (acorduri pe rânduri de versuri): ${bad.length}`);
    }
    db.migrated = { ...(db.migrated || {}), chordLines: true, chordLines2: true }; save();
  } catch (e) { logError('curățarea acordurilor', e); }
}

// --- HTTP ----------------------------------------------------------------------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.pdf': 'application/pdf', '.css': 'text/css',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf', '.txt': 'text/plain; charset=utf-8', '.webm': 'video/webm', '.mov': 'video/quicktime', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.aac': 'audio/aac', '.viu': 'application/json; charset=utf-8' };   // .viu = ✨ a live background preset (public/viu.js)
const MEDIA_EXT = ['.png', '.jpg', '.jpeg', '.webp', '.mp4', '.webm', '.mov', '.mp3', '.wav', '.m4a', '.ogg', '.aac', '.viu'];   // what may be uploaded
const SHOW_EXT = ['.pptx', '.ppt', '.key', '.odp', '.pps', '.ppsx'];                  // presentations turned into PDF by LibreOffice
/** PowerPoint's transition and timing for each page: { type, dir, dur } and milliseconds. */
const FX = ['fade', 'push', 'wipe', 'cover', 'uncover', 'split', 'zoom', 'cut'];
function cleanFx(m) {
  const n = Array.isArray(m.slides) ? m.slides.length : 0, out = {};
  if (Array.isArray(m.transitions) && m.transitions.length === n) out.transitions = m.transitions.map(t => t && FX.includes(t.type)
    ? { type: t.type, dir: /^(l|r|u|d|in|out)$/.test(t.dir) ? t.dir : '', dur: Math.min(5000, Math.max(0, Math.round(+t.dur || 700))) } : null);
  if (Array.isArray(m.advance) && m.advance.length === n) out.advance = m.advance.map(a => Number(a) > 0 ? Math.min(600000, Math.max(500, Math.round(+a))) : null);
  return out;
}
/** Only pictures and videos from our own media folder can be slides. */
/** 📝 What an imported presentation brings besides its pictures: its words (as editable slides), speaker notes per slide,
 *  and for „Text editabil” the place of each text box (slide looks and layers). */
function importExtras(m) {
  const o = {};
  if (Array.isArray(m.texts)) o.texts = m.texts.slice(0, 400).map(t => ({ lines: (Array.isArray(t?.lines) ? t.lines : []).map(l => String(l).slice(0, 300)).slice(0, 30), ...(t?.label ? { label: String(t.label).slice(0, 40) } : {}) }));
  if (Array.isArray(m.slideNotes) && m.slideNotes.some(Boolean)) o.slideNotes = Object.fromEntries(m.slideNotes.slice(0, 400).map((n, i) => [i, String(n || '').slice(0, 3000)]).filter(([, n]) => n));
  if (m.slideStyles && typeof m.slideStyles === 'object') o.slideStyles = Object.fromEntries(Object.entries(m.slideStyles).slice(0, 400).map(([k, v]) => [+k, cleanDisplay('main', v)]));
  if (m.slideLayers && typeof m.slideLayers === 'object') o.slideLayers = Object.fromEntries(Object.entries(m.slideLayers).slice(0, 400).map(([k, v]) => [+k, cleanLayers(v)]));
  return o;
}
/** ✓ „Duminica e gata?” for the screens: what would go wrong on Sunday, found before Sunday. Each line: { ok, text, i? (the moment) }. */
function projectionCheck() {
  const out = [], have = n => !n || fs.existsSync(path.join(MEDIA_DIR, path.basename(String(n))));
  const open = k => [...sessions.values()].some(s => s.screen === k);
  out.push({ ok: open('main'), text: open('main') ? 'Sala e deschisă' : 'Sala nu e deschisă pe proiector (Ecrane → Sală → Deschide)', fix: 'main' });
  if (!db.stageOff) out.push({ ok: open('stage'), text: open('stage') ? 'Scena e deschisă' : 'Scena nu e deschisă (sau bifează „Nu folosesc ecranul de scenă”)', fix: 'stage' });
  if (!db.setlist.length) out.push({ ok: false, text: 'Programul e gol' });
  const bgMain = db.display?.main?.background ?? '';
  if (live.background && !have(live.background)) out.push({ ok: false, text: `Fundalul de acum (${live.background}) lipsește din folderul de media` });
  db.setlist.forEach((it, i) => {
    const name = `${i + 1}. ${it.title || it.kind}`;
    if (it.kind === 'song') {
      const song = db.songs.find(x => x.id === it.songId);
      if (!song) return out.push({ ok: false, text: `${name}: cântarea nu mai e în bibliotecă`, i });
      let sl = []; try { sl = slidesFor(i) || []; } catch {}
      if (!sl.length) out.push({ ok: false, text: `${name}: nu are versuri`, i });
      else if (sl.some(x => !x.lines?.some(l => String(l).trim()) && !x.image)) out.push({ ok: false, text: `${name}: are slide-uri goale`, i });
      // 🎚 MD & Track (7 Dec): the tracks are on this computer, and the slides know where they start in them
      const stems = song.stems || [];
      const lost = stems.filter(x => x.file && !fs.existsSync(path.join(MEDIA_DIR, path.basename(x.file))));
      if (lost.length) out.push({ ok: false, text: `${name}: lipsesc ${lost.length} din ${stems.length} track-uri pe acest calculator (${lost.slice(0, 3).map(x => x.name || x.file).join(', ')})`, i });
      else if (stems.length && !(song.cues || []).length) out.push({ ok: null, text: `${name}: are track-uri, dar slide-urile nu sunt așezate pe ele (MD & Track → Auto)`, i });
      if (stems.length && !song.bpm) out.push({ ok: null, text: `${name}: track-uri fără tempo (click-ul nu știe bătaia)`, i });
    }
    if (songLike(it)) out.push({ ok: false, text: `${name}: e o cântare scrisă doar ca titlu (fără versuri) · apasă ca s-o caut în bibliotecă și pe internet`, i, fix: 'songs' });
    if (['sermon', 'media'].includes(it.kind) && !it.slides?.length && !it.texts?.length) out.push({ ok: null, text: `${name}: fără prezentare (doar titlul pe ecran)`, i });
    if (it.kind === 'announcement' && !it.slides?.length && !it.news && !it.texts?.length) out.push({ ok: null, text: `${name}: anunțurile nu sunt scrise încă`, i });
    if (it.background && !have(it.background)) out.push({ ok: false, text: `${name}: fundalul „${it.background}” lipsește`, i });
    if (it.slides?.length && it.slides.some(src => !have(String(src).replace(/^\/media\//, '')))) out.push({ ok: false, text: `${name}: unele poze ale prezentării lipsesc`, i });
    if (it.look && !(db.looks || []).some(l => l.id === it.look)) out.push({ ok: false, text: `${name}: Look-ul ales a fost șters`, i });
  });
  if (bgMain && !have(bgMain)) out.push({ ok: false, text: 'Fundalul general lipsește din folderul de media' });
  for (const t of (db.macros || []).filter(m => m.at)) out.push({ ok: true, text: `⏰ ${t.name} pornește singură la ${t.at}` });
  const songs = db.setlist.filter(x => x.kind === 'song').length, withTracks = db.setlist.filter(x => x.kind === 'song' && db.songs.find(y => y.id === x.songId)?.stems?.length).length;
  if (songs) out.push({ ok: true, text: `${songs} cântări în program, ${withTracks} cu track-uri` });
  return out;
}

/** ⇪ What ProPresenter had (src/ppconfig.js), put where it belongs here; what already exists by name is not doubled. */
function importProConfig(c) {
  const same = (list, n) => (list || []).find(x => (x.name || x.title || '').trim().toLowerCase() === String(n || '').trim().toLowerCase());
  const rep = { timers: 0, messages: 0, macros: 0, playlists: 0, stage: 0, skipped: 0, files: c.files, bad: c.bad };
  db.stageLayouts ||= [];                              // 🧩 the stage layouts, as new arrangements (the ones already here stay)
  for (const l of c.stage || []) { const name = l.name.slice(0, 24).trim() + ' (ProPresenter)';
    if (!l.els.length || db.stageLayouts.some(x => x.name === name.slice(0, 40)) || db.stageLayouts.length >= 30) continue;
    db.stageLayouts.push(cleanStageLayout({ ...l, id: crypto.randomUUID(), name: name.slice(0, 40) })); rep.stage++; }
  db.timers ||= []; db.messages ||= []; db.macros ||= [];
  for (const t of c.timers) if (!same(db.timers, t.name) && db.timers.length < 20) { db.timers.push({ id: crypto.randomUUID(), name: t.name.slice(0, 30), kind: t.kind, minutes: t.minutes || 5, at: t.at || '10:00' }); rep.timers++; }
  for (const m of c.messages) if (!same(db.messages, m.title) && db.messages.length < 40) { db.messages.push({ id: crypto.randomUUID(), name: m.title.slice(0, 40), text: messageText(m).slice(0, 200), to: 'both' }); rep.messages++; }
  const made = [];
  for (const m of c.macros) { if (same(db.macros, m.name) || db.macros.length >= 60) continue; const x = { id: crypto.randomUUID(), name: m.name, color: m.color, startup: false, src: m }; db.macros.push(x); made.push(x); rep.macros++; }
  for (const x of made) {                              // the steps, now that every command, timer and message has its id here
    const acts = [];
    for (const a of x.src.actions) {
      const pickId = list => same(list, a.ref?.name)?.id;
      if (a.do === 'clear' || a.do === 'wait') acts.push(a);
      else if (a.do === 'timer') { const id = pickId(db.timers); id ? acts.push({ do: 'timer', id, cmd: a.cmd }) : rep.skipped++; }
      else if (a.do === 'smsg') { const id = pickId(db.messages); id ? acts.push({ do: 'smsg', id }) : rep.skipped++; }
      else if (a.do === 'prop') { const id = pickId(db.props); id ? acts.push({ do: 'prop', id, on: true }) : rep.skipped++; }
      else if (a.do === 'look') { const id = pickId(db.looks); id ? acts.push({ do: 'look', id }) : rep.skipped++; }
      else if (a.do === 'macro') { const id = pickId(db.macros); id ? acts.push({ do: 'macro', id }) : rep.skipped++; }
    }
    rep.skipped += x.src.skipped;
    Object.assign(x, cleanMacro({ id: x.id, name: x.name, color: x.color, actions: acts })); delete x.src;
  }
  for (const pl of c.playlists.slice(0, 40)) {
    // a program has presentations (songs, sermons); a list of only media is a folder of backgrounds, not a program
    if (!pl.items.some(it => it.kind === 'presentation') || db.plan.services.some(s => s.title === 'ProPresenter · ' + pl.name)) continue;
    const items = pl.items.slice(0, 80).map(it => { const song = it.kind === 'presentation' && db.songs.find(x => x.title.trim().toLowerCase() === it.name.trim().toLowerCase());
      return song ? { id: crypto.randomUUID(), kind: 'song', songId: song.id, title: song.title, key: song.key || '', minutes: 5, notes: [] }
        : { id: crypto.randomUUID(), kind: it.kind === 'header' ? 'other' : 'media', title: it.name.slice(0, 120), minutes: it.kind === 'header' ? 0 : 3, notes: [], slides: [] }; });
    db.plan.services.push({ id: crypto.randomUUID(), date: new Date().toISOString(), title: 'ProPresenter · ' + pl.name.slice(0, 80), status: 'draft', archived: true, items, assignments: {} });   // 🗄 old programs: kept in the archive, out of the schedule and of „locuri libere”
    rep.playlists++;
  }
  save(); broadcast();
  return rep;
}
// 🖼 ⇪ ProPresenter's media bins → our Fundaluri, each list as a folder (db.mediaFolders: file → folder). The files are
// cloned (no extra space on a Mac's APFS; a plain copy elsewhere), one at a time, without blocking the live screens.
let ppMedia = { running: false, done: 0, total: 0, copied: 0, had: 0, missing: 0, folders: 0, error: '' };
// cleanFolder (one level of subfolders: "Motion/Cathedral") comes from mediasort.js
async function importProMedia(lists) {
  if (ppMedia.running) return;
  const jobs = [];
  for (const pl of lists) for (const cands of pl.files) jobs.push({ folder: cleanFolder(pl.name), root: pl.root, cands });
  ppMedia = { running: true, done: 0, total: jobs.length, copied: 0, had: 0, missing: 0, folders: new Set(jobs.map(j => j.folder)).size, error: '' };
  db.mediaFolders ||= {};
  const OK = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.mp4', '.webm', '.mov'].filter(e => TYPES[e]);
  try {
    for (const j of jobs) {
      ppMedia.done++;
      const src = findMediaFile(j.root, j.cands);
      if (!src || !OK.includes(path.extname(src).toLowerCase())) { ppMedia.missing++; continue; }
      const size = fs.statSync(src).size;
      let name = path.basename(src).normalize('NFC').replace(/[\/\\:*?"<>|]/g, '_').replace(/^(pres-|logo-echipa-|colecta-qr|\.)/, '_$1');
      const sameAt = n => { try { return fs.statSync(path.join(MEDIA_DIR, n)).size === size; } catch { return null; } };
      let same = sameAt(name);
      if (same === false) { name = `${j.folder} - ${name}`; same = sameAt(name); }      // another file with that name: keep both
      if (same === false) { ppMedia.missing++; continue; }
      if (same === null) {
        const free = await fs.promises.statfs(MEDIA_DIR).then(x => x.bavail * x.bsize).catch(() => Infinity);
        if (free < size + 5e9) { ppMedia.error = 'Nu mai e loc pe disc: m-am oprit aici.'; break; }
        await fs.promises.copyFile(src, path.join(MEDIA_DIR, name), fs.constants.COPYFILE_FICLONE);
        ppMedia.copied++;
      } else ppMedia.had++;
      if (!db.mediaFolders[name]) db.mediaFolders[name] = j.folder;
    }
  } catch (e) { ppMedia.error = e.message; logError('fundalurile din ProPresenter', e); }
  ppMedia.running = false; save();
}
function mediaSlides(list) {
  return (Array.isArray(list) ? list : []).slice(0, 400).map(x => String(x))
    .filter(x => WEB_SLIDE.test(x) || /^\/media\/[^/]+$/.test(x) && ['.png', '.jpg', '.jpeg', '.webp', '.mp4', '.webm', '.mov'].includes(path.extname(x).toLowerCase()));
}
// ▶ 12 Dec 2026: a YouTube film („yt:<id>”) or a window of this computer („win:<id>|<name>”, ex. Kahoot in Chrome) as a slide
const WEB_SLIDE = /^(yt:[A-Za-z0-9_-]{11}|win:(window|screen):[\d:]{1,40}\|[^|<>]{0,120})$/;
export const ytId = u => { const m = String(u || '').trim().match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/))([A-Za-z0-9_-]{11})/) || String(u || '').trim().match(/^([A-Za-z0-9_-]{11})$/); return m ? m[1] : ''; };
const winSvg = name => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><rect width="320" height="180" fill="#1d2430"/><rect x="40" y="34" width="240" height="112" rx="10" fill="none" stroke="#8fb4ff" stroke-width="5"/><path d="M40 58h240" stroke="#8fb4ff" stroke-width="5"/><text x="160" y="112" fill="#dfe8ff" font-family="system-ui,sans-serif" font-size="17" text-anchor="middle">${String(name || 'Fereastră').replace(/[<>&"]/g, '').slice(0, 30)}</text></svg>`);
function webSlide(src) {
  if (src.startsWith('yt:')) return { image: '/api/yt/thumb/' + src.slice(3), yt: src.slice(3) };
  if (src.startsWith('win:')) { const [id, name] = src.slice(4).split('|'); return { image: winSvg(name), win: { id, name: name || '' } }; }
  return { image: src };
}
let electronMod;                                   // the desktop app's own tools (window list); null in a plain browser / tests
async function electron() { if (electronMod !== undefined) return electronMod; try { electronMod = process.versions.electron ? await import('electron') : null; electronMod = electronMod?.default || electronMod; } catch { electronMod = null; } return electronMod; }
async function windowList(thumbs) {
  const e = await electron(); if (!e?.desktopCapturer) return { error: 'Ferestrele se pot arăta doar din aplicația Reverb de pe calculator.' };
  const perm = process.platform === 'darwin' ? e.systemPreferences?.getMediaAccessStatus?.('screen') : 'granted';
  const list = await e.desktopCapturer.getSources({ types: ['window', 'screen'], thumbnailSize: thumbs ? { width: 320, height: 180 } : { width: 0, height: 0 }, fetchWindowIcons: false });
  return { perm, windows: list.filter(x => x.name && !/^(Ecran principal|Ecran scenă)$/.test(x.name)).slice(0, 60)
    .map(x => ({ id: x.id, name: x.name.slice(0, 120).replace(/[|<>]/g, ''), screen: x.id.startsWith('screen:'), ...(thumbs ? { thumb: x.thumbnail.toDataURL() } : {}) })) };
}
/** LibreOffice, if this computer has it: it opens PowerPoint, Keynote and Impress files exactly. */
function findOffice() {
  const c = ['/Applications/LibreOffice.app/Contents/MacOS/soffice', 'C:\\Program Files\\LibreOffice\\program\\soffice.exe',
    'C:\\Program Files (x86)\\LibreOffice\\program\\soffice.exe', '/usr/bin/soffice', '/usr/local/bin/soffice', '/opt/homebrew/bin/soffice'];
  return c.find(p => { try { return fs.statSync(p).isFile(); } catch { return false; } }) || null;
}
// --- Fonts a presentation needs and this computer lacks: downloaded once from Google Fonts (free), kept in Documente/Betleem/fonts.
// Microsoft fonts are not free; their look-alikes with the same letter widths are used instead (Calibri → Carlito …).
const FONTS_DIR = path.join(DATA_DIR, 'fonts');
const LO_PROFILE = path.join(DATA_DIR, 'libreoffice');
const COMMON_FONTS = ['arial', 'helvetica', 'helvetica neue', 'times new roman', 'times', 'georgia', 'verdana', 'courier new', 'tahoma', 'trebuchet ms', 'impact', 'segoe ui', 'symbol', 'wingdings', 'webdings'];
const LOOKALIKE = { calibri: 'Carlito', 'calibri light': 'Carlito', cambria: 'Caladea', 'century gothic': 'Didact Gothic', 'gill sans': 'Lato', 'gill sans mt': 'Lato', 'franklin gothic': 'Libre Franklin',
  'franklin gothic medium': 'Libre Franklin', garamond: 'EB Garamond', 'book antiqua': 'Crimson Text', 'segoe print': 'Patrick Hand', 'comic sans ms': 'Comic Neue', 'avenir': 'Nunito Sans', 'avenir next': 'Nunito Sans', 'futura': 'Jost', 'myriad pro': 'PT Sans', 'proxima nova': 'Montserrat', 'sf pro': 'Inter', 'sf pro display': 'Inter' };
const fontSlug = f => f.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function fontIndex() { try { return JSON.parse(fs.readFileSync(path.join(FONTS_DIR, 'fonts.json'), 'utf8')); } catch { return {}; } }
function writeFontCss(idx) {
  const css = Object.entries(idx).flatMap(([family, f]) => (f.files || []).map(x =>
    `@font-face{font-family:"${family.replace(/"/g, '')}";src:url(/userfonts/${x.file}) format("truetype");font-weight:${x.weight};font-style:${x.style};font-display:swap}`)).join('\n');
  fs.writeFileSync(path.join(FONTS_DIR, 'fonts.css'), css);
  fs.writeFileSync(path.join(FONTS_DIR, 'fonts.json'), JSON.stringify(idx, null, 1));
  // LibreOffice reads the fonts in its profile: copy them there, so converted presentations look right too
  const lo = path.join(LO_PROFILE, 'user', 'fonts'); fs.mkdirSync(lo, { recursive: true });
  for (const f of Object.values(idx)) for (const x of f.files || []) { const d = path.join(lo, x.file); if (!fs.existsSync(d)) fs.copyFileSync(path.join(FONTS_DIR, x.file), d); }
}
async function ensureFonts(families) {
  fs.mkdirSync(FONTS_DIR, { recursive: true });
  const idx = fontIndex(), got = [], missing = [];
  for (const family of [...new Set(families.map(f => String(f).trim()).filter(Boolean))].slice(0, 20)) {
    const key = family.toLowerCase();
    if (COMMON_FONTS.includes(key)) continue;
    if (idx[family]?.files?.length) { got.push(family); continue; }
    if (idx[family]?.missing && Date.now() - idx[family].missing < 7 * 864e5) { missing.push(family); continue; }
    const source = LOOKALIKE[key] || family;
    try {
      // without a browser name Google gives plain .ttf files, which both the browser and LibreOffice read
      const css = await fetch(`https://fonts.googleapis.com/css2?family=${encodeURIComponent(source).replace(/%20/g, '+')}:ital,wght@0,400;0,700;1,400;1,700`).then(r => r.ok ? r.text() : '');
      const faces = [...css.matchAll(/@font-face\s*{([^}]*)}/g)].map(m => ({
        style: /font-style:\s*italic/.test(m[1]) ? 'italic' : 'normal', weight: (m[1].match(/font-weight:\s*(\d+)/) || [])[1] || '400',
        url: (m[1].match(/url\((https:[^)]+)\)/) || [])[1] })).filter(x => x.url);
      if (!faces.length) { idx[family] = { missing: Date.now() }; missing.push(family); continue; }
      const files = [];
      for (const x of faces) {
        const file = `${fontSlug(family)}-${x.weight}${x.style === 'italic' ? 'i' : ''}.ttf`;
        const buf = Buffer.from(await fetch(x.url).then(r => r.arrayBuffer()));
        if (buf.length < 1000) continue;
        fs.writeFileSync(path.join(FONTS_DIR, file), buf); files.push({ file, weight: x.weight, style: x.style });
      }
      idx[family] = { source, files }; got.push(family);
    } catch { missing.push(family); }                      // offline: next time
  }
  writeFontCss(idx);
  return { css: '/userfonts/fonts.css?v=' + Date.now(), got, missing };
}

// Keynote (on every Mac) or PowerPoint draw the slides exactly as they look there; LibreOffice is next; our own drawing is the last resort.
const KEYNOTE_SCRIPT = `on run argv
  set inF to POSIX file (item 1 of argv)
  set outF to POSIX file (item 2 of argv)
  tell application "Keynote"
    set wasOpen to running
    set d to open inF
    try
      export d to outF as PDF with properties {PDF image quality:Best, skipped slides:false}
    on error
      export d to outF as PDF
    end try
    close d saving no
  end tell
end run`;
// Microsoft PowerPoint on a Mac (when Keynote cannot): it saves the slides as PDF exactly as they look in PowerPoint
const MAC_PPT_SCRIPT = `on run argv
  set inF to POSIX file (item 1 of argv)
  set outP to item 2 of argv
  tell application "Microsoft PowerPoint"
    open inF
    set p to active presentation
    save p in (POSIX file outP) as save as PDF
    close p saving no
  end tell
end run`;
let lastNativeError = '', lastEngine = '';
const PPT_SCRIPT = `param($in, $out)
$app = New-Object -ComObject PowerPoint.Application
$p = $app.Presentations.Open($in, $true, $false, $false)
$p.SaveAs($out, 32)
$p.Close()
if ($app.Presentations.Count -eq 0) { $app.Quit() }`;
async function nativePdf(file) {
  const { execFile } = await import('node:child_process');
  const work = path.join(DATA_DIR, 'conversie'); fs.mkdirSync(work, { recursive: true });
  const out = path.join(work, 'p-' + Date.now().toString(36) + '.pdf');
  const run = (cmd, args) => new Promise((ok, no) => execFile(cmd, args, { timeout: 240000, windowsHide: true }, e => e ? no(e) : ok()));
  try {
    lastNativeError = '';
    if (process.platform === 'darwin') {
      // Keynote and PowerPoint are sandboxed: give them a copy inside Documente/Betleem; Keynote first, then PowerPoint
      const src = path.join(work, 'p-' + Date.now().toString(36) + path.extname(file));
      fs.copyFileSync(file, src);
      try {
        // a PowerPoint file is drawn by PowerPoint first (Keynote re-draws it its own way); a Keynote file by Keynote first
        const engines = [['/Applications/Microsoft PowerPoint.app', MAC_PPT_SCRIPT, 'PowerPoint'], ['/Applications/Keynote.app', KEYNOTE_SCRIPT, 'Keynote']];
        if (/\.key$/i.test(file)) engines.reverse();
        for (const [app, script, nameOf] of engines) {
          if (!fs.existsSync(app)) continue;
          try { await run('osascript', ['-e', script, src, out]); if (fs.existsSync(out) && fs.statSync(out).size > 0) { lastEngine = nameOf; break; } }
          catch (e) { lastNativeError = String(e.message || e); logError('convert ' + path.basename(app), e); }
        }
      } finally { fs.rmSync(src, { force: true }); }
      if (!(fs.existsSync(out) && fs.statSync(out).size > 0)) return null;
    } else if (process.platform === 'win32') {
      const ps1 = path.join(work, 'ppt-pdf.ps1'); fs.writeFileSync(ps1, PPT_SCRIPT);
      await run('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ps1, path.resolve(file), out]);
      lastEngine = 'PowerPoint';
    } else return null;
    return fs.existsSync(out) && fs.statSync(out).size > 0 ? out : null;
  } catch (e) { logError('convert', e); fs.rmSync(out, { force: true }); return null; }
}
async function toPdf(file) {
  if (/\.(pptx?|ppsx?|key|odp)$/i.test(file) && process.env.NATIVE_OFFICE !== '0') { const pdf = await nativePdf(file); if (pdf) return pdf; }
  const office = findOffice(); if (!office) return null;
  const { execFile } = await import('node:child_process');
  const { pathToFileURL } = await import('node:url');
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'betleem-pdf-'));
  fs.mkdirSync(LO_PROFILE, { recursive: true });
  await new Promise((ok, no) => execFile(office, [`-env:UserInstallation=${pathToFileURL(LO_PROFILE).href}`, '--headless', '--convert-to', 'pdf', '--outdir', out, file], { timeout: 240000 }, e => e ? no(e) : ok()));
  const pdf = fs.readdirSync(out).find(f => f.endsWith('.pdf'));
  if (pdf) lastEngine = 'LibreOffice';
  return pdf ? path.join(out, pdf) : null;
}

// 🔤 The fonts this computer has (what Keynote / PowerPoint can use), asked from the system itself; kept 10 minutes
let sysFontCache = { at: 0, set: null };
async function systemFonts() {
  if (sysFontCache.set && Date.now() - sysFontCache.at < 600000) return sysFontCache.set;
  const { execFile } = await import('node:child_process');
  const run = (cmd, args) => new Promise(ok => execFile(cmd, args, { timeout: 30000, windowsHide: true, maxBuffer: 8 << 20 }, (e, out) => ok(e ? '' : String(out))));
  let list = '';
  if (process.platform === 'darwin') list = await run('osascript', ['-l', 'JavaScript', '-e', "ObjC.import('AppKit'); ObjC.deepUnwrap($.NSFontManager.sharedFontManager.availableFontFamilies).join('\\n')"]);
  else if (process.platform === 'win32') list = await run('powershell.exe', ['-NoProfile', '-Command', 'Add-Type -AssemblyName System.Drawing; (New-Object System.Drawing.Text.InstalledFontCollection).Families | ForEach-Object { $_.Name }']);
  else list = await run('fc-list', [':', 'family']);
  const set = new Set(list.split(/\r?\n|,/).map(x => x.trim().toLowerCase()).filter(Boolean));
  sysFontCache = { at: Date.now(), set: set.size ? set : null };
  return sysFontCache.set;
}
/** Puts downloaded fonts where the system (and so Keynote / PowerPoint) finds them: only for this user, nothing needs a password. */
async function installUserFonts(families, mine = false) {
  const idx = fontIndex(), done = [];
  for (const fam of families) {
    const f = idx[fam]; if (!f?.files?.length || (!mine && f.source && f.source !== 'Fonturi' && f.source.toLowerCase() !== fam.toLowerCase())) continue;   // a look-alike has another name: no use to PowerPoint
    for (const x of f.files) {
      const src = path.join(FONTS_DIR, x.file);
      try {
        if (process.platform === 'darwin') { const d = path.join(os.homedir(), 'Library', 'Fonts', 'Betleem-' + x.file); if (!fs.existsSync(d)) fs.copyFileSync(src, d); }
        else if (process.platform === 'win32') {
          const dir = path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'Microsoft', 'Windows', 'Fonts'); fs.mkdirSync(dir, { recursive: true });
          const d = path.join(dir, 'Betleem-' + x.file); if (!fs.existsSync(d)) fs.copyFileSync(src, d);
          const { execFileSync } = await import('node:child_process');
          execFileSync('reg', ['add', 'HKCU\\Software\\Microsoft\\Windows NT\\CurrentVersion\\Fonts', '/v', `${fam} ${x.weight === '700' ? 'Bold ' : ''}${x.style === 'italic' ? 'Italic ' : ''}(TrueType)`.replace('  ', ' '), '/t', 'REG_SZ', '/d', d, '/f'], { windowsHide: true, timeout: 15000 });
        } else continue;
      } catch (e) { logError('font install ' + fam, e); }
    }
    done.push(fam);
  }
  if (done.length) sysFontCache.at = 0;
  return done;
}
// 🔤 Documente/Betleem/Fonturi: fonts the church has a licence for (e.g. Calibri from Microsoft Office) or bought.
// Whatever is put there is installed for this user (Keynote, PowerPoint and LibreOffice see it) and drawn in the browser.
// They stay on this computer: never in updates, packages or the online copy.
const MY_FONTS = path.join(DATA_DIR, 'Fonturi');
let myFontsSeen = '';
async function myFonts() {
  try { fs.mkdirSync(MY_FONTS, { recursive: true }); } catch { return []; }
  const files = fs.readdirSync(MY_FONTS).filter(f => /\.(ttf|otf|ttc)$/i.test(f)).sort();
  const sig = files.map(f => f + ':' + fs.statSync(path.join(MY_FONTS, f)).size).join('|');
  if (sig === myFontsSeen) return files;
  const idx = fontIndex(), added = [];
  fs.mkdirSync(FONTS_DIR, { recursive: true });
  for (const f of files) {
    const buf = fs.readFileSync(path.join(MY_FONTS, f)), fam = fontFamilyName(buf) || f.replace(/\.[^.]+$/, '').replace(/[-_ ](regular|bold|italic|light|medium|semibold|black).*$/i, '');
    const style = /italic|oblique/i.test(f) ? 'italic' : 'normal', weight = /bold|black|heavy/i.test(f) ? '700' : /light|thin/i.test(f) ? '300' : /semi|demi|medium/i.test(f) ? '600' : '400';
    const file = 'mine-' + fontSlug(f.replace(/\.[^.]+$/, '')) + path.extname(f).toLowerCase();
    fs.copyFileSync(path.join(MY_FONTS, f), path.join(FONTS_DIR, file));
    const e = idx[fam] && idx[fam].source === 'Fonturi' ? idx[fam] : (idx[fam] = { source: 'Fonturi', files: [] });
    if (!e.files.some(x => x.file === file)) e.files.push({ file, weight, style });
    added.push(fam);
  }
  writeFontCss(idx);
  for (const fam of [...new Set(added)]) await installUserFonts([fam], true);
  myFontsSeen = sig;
  return files;
}
setTimeout(() => myFonts().catch(e => logError('Fonturi', e)), 4000);

/** 🔎 Before the import: what the presentation needs; the fonts it lacks are downloaded and installed. Returns the report. */
async function prepareShow(file) {
  const rep = { engine: '', fonts: { ok: [], installed: [], embedded: [], lookalike: [], missing: [] }, warnings: [] };
  await myFonts().catch(() => {});
  if (!/\.(pptx|ppsx)$/i.test(file)) return rep;
  let a; try { a = analyzePptx(fs.readFileSync(file)); } catch (e) { rep.warnings.push(e.message); return rep; }
  Object.assign(rep, { slides: a.slides, visible: a.visible, hiddenAt: a.hiddenAt, ratio: a.size.ratio, videos: a.videos, external: a.external });
  const have = await systemFonts(), office = process.platform === 'win32' || fs.existsSync('/Applications/Microsoft PowerPoint.app');
  const need = [];
  for (const f of a.fonts) {
    const k = f.toLowerCase();
    if (a.embedded.some(x => x.toLowerCase() === k)) { rep.fonts.embedded.push(f); continue; }          // inside the file: PowerPoint uses it
    if (have?.has(k) || (office && /^(calibri|calibri light|cambria|candara|consolas|constantia|corbel|segoe ui|aptos.*)$/i.test(f))) { rep.fonts.ok.push(f); continue; }
    need.push(f);
  }
  if (need.length) {
    const r = await ensureFonts(need).catch(() => ({ got: [], missing: need }));
    const installed = await installUserFonts(r.got || []);
    for (const f of need) {
      if (installed.includes(f)) rep.fonts.installed.push(f);
      else if (LOOKALIKE[f.toLowerCase()] && (r.got || []).includes(f)) rep.fonts.lookalike.push(`${f} → ${LOOKALIKE[f.toLowerCase()]}`);
      else rep.fonts.missing.push(f);
    }
  }
  if (a.videos.length) rep.warnings.push(`Prezentarea are ${a.videos.length === 1 ? 'un video' : a.videos.length + ' video'} (${a.videos.slice(0, 3).join(', ')}): pe ecran apare doar prima imagine. Pune video-ul separat în program.`);
  if (a.external.length) rep.warnings.push(`${a.external.length} ${a.external.length === 1 ? 'fișier e legat' : 'fișiere sunt legate'} din calculatorul autorului (nu sunt în prezentare): ${a.external.slice(0, 2).map(x => path.basename(decodeURIComponent(x))).join(', ')}. Cere-i prezentarea cu ele incluse sau PDF.`);
  if (rep.fonts.lookalike.length) rep.warnings.push(`Fonturi Microsoft care nu sunt pe acest calculator, înlocuite cu unele la fel de late: ${rep.fonts.lookalike.join(', ')}. Cu PowerPoint instalat arată exact, sau pune fonturile tale (licența Office) în Documente/Betleem/Fonturi.`);
  if (rep.fonts.missing.length) rep.warnings.push(`Fonturi pe care nu le am și nu le-am putut descărca: ${rep.fonts.missing.join(', ')}. Verifică internetul și importă din nou; dacă tot lipsesc, pune fontul în Documente/Betleem/Fonturi sau cere-i predicatorului PDF-ul.`);
  return rep;
}

// 🔐 Planificarea with a code, on this computer only (src/planlock.js)
const planLock = createPlanLock({ get: () => db.planLock || null, set: v => { if (v) db.planLock = v; else delete db.planLock; save(); } });
/** may this request see the leaders' part? The code typed here, or the leader's PIN sent by another computer. */
const planOpen = req => !planLock.on() || planLock.isOpen(req) || (!req.viaDoor && !!LEADER_PIN && !!req.headers['x-pin'] && pinCheck(req, x => safeEq(x, LEADER_PIN)));
async function handle(req, res) {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  try {
    if (p.startsWith('/api/')) {                        // 🔒 every answer says whose data it is; a write for another church than the active one is refused
      res.setHeader('x-church', db.activeChurch || '');
      const from = req.headers['x-church'];
      if (from && from !== db.activeChurch && req.method !== 'GET') return json(res, 409, { error: MOVED, moved: true, church: db.activeChurch });
    }
    if (p === '/api/plan-lock') {
      if (req.viaDoor) return json(res, 403, { error: 'Doar în biserică.' });
      const mine = TRUST_LOCALHOST && localReq(req), view = (extra = {}) => ({ on: planLock.on(), open: planLock.isOpen(req, url.searchParams.has('activ')), ...extra });
      if (req.method !== 'POST') return json(res, 200, view());
      const m = JSON.parse(await body(req, 2000) || '{}'), o = req.headers.origin;
      if (o && new URL(o).host !== req.headers.host) return json(res, 403, { error: 'Doar din Reverb.' });
      if (typeof m.open === 'string') { const r = planLock.enter(m.open); if (r.error) return json(res, 401, { error: r.error, on: true, open: false });
        res.setHeader('set-cookie', `rvplan=${r.token}; HttpOnly; SameSite=Strict; Path=/`); return json(res, 200, { on: planLock.on(), open: true }); }
      if (m.close) { planLock.close(req); return json(res, 200, { on: planLock.on(), open: false }); }
      if (!mine) return json(res, 403, { error: 'Codul se alege doar pe calculatorul respectiv.' });
      const e = typeof m.set === 'string' ? planLock.set(m.set, m.was) : typeof m.off === 'string' ? planLock.off(m.off) : 'Cerere greșită';
      return e ? json(res, 400, { error: e }) : json(res, 200, view());
    }
    if (planLock.on() && !req.viaDoor && (isPlanPage(p) || isPlanPart(p)) && !planOpen(req)) {
      if (isPlanPage(p)) { res.writeHead(302, { location: '/incuiat.html?la=' + p, 'cache-control': 'no-store' }); return res.end(); }
      return json(res, 401, { error: 'Planificarea e încuiată pe acest calculator.', locked: true });
    }
    if (p === '/core/song.js') return send(res, 200, CORE_JS, TYPES['.js']);
    if (p === '/core/plan.js') return send(res, 200, PLAN_JS, TYPES['.js']);   // 🗳 the same rules in the page (minutes, open decisions)
    if (p === '/api/songs' && req.method === 'GET') {
      const list = searchSongs(url.searchParams.get('q'), url.searchParams.get('tag'));
      return json(res, 200, list);
    }
    // 💡 feedback from the people who use the app → a development proposal, kept in Documente/Betleem/propuneri
    if (p === '/api/feedback') {
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      const FB = path.join(DATA_DIR, 'propuneri.json');
      const all = (() => { try { return JSON.parse(fs.readFileSync(FB, 'utf8')); } catch { return []; } })();
      const write = () => {
        fs.writeFileSync(FB, JSON.stringify(all, null, 1));
        const md = ['# Propuneri pentru Reverb', '', ...all.map(f => `## ${f.status === 'facut' ? '✓' : f.status === 'de-facut' ? '→' : '•'} ${f.date.slice(0, 16).replace('T', ' ')} · ${f.where}\n**Părerea:** ${f.text}\n\n${f.proposal || ''}\n`)].join('\n');
        fs.writeFileSync(path.join(DATA_DIR, 'propuneri.md'), md);                  // easy to read, or to send to whoever develops the app
      };
      if (req.method === 'GET') return json(res, 200, all.slice().reverse());
      const v = JSON.parse(await body(req, 50_000));
      if (v.id && v.status) { const f = all.find(x => x.id === v.id); if (f && ['noua', 'de-facut', 'facut', 'nu'].includes(v.status)) { f.status = v.status; write(); } return json(res, 200, { ok: true }); }
      const text = String(v.text || '').trim().slice(0, 4000); if (!text) return json(res, 400, { error: 'Scrie părerea' });
      const where = String(v.where || '').slice(0, 120);
      let proposal = '', error = '';
      try { proposal = await feedbackProposal(aiSettings, text, where); } catch (e) { error = e.message; }
      const f = { id: crypto.randomUUID(), date: new Date().toISOString(), where, text, proposal, status: 'noua', version: VERSION, church: activeChurch().name };
      all.push(f); write();
      return json(res, 200, { ...f, error });
    }
    if (p === '/api/songs/usage' && req.method === 'GET') {   // how often each song was sung lately (from the planned services)
      const days = Math.min(3650, Math.max(7, Number(url.searchParams.get('days')) || 90));
      const all = url.searchParams.get('scope') === 'all';
      return json(res, 200, songUsage(days, all));
    }
    if (p === '/api/news' && req.method === 'GET') {        // 📣 the folder „Anunțuri”: every program's announcements (text and slides), newest first
      const out = [], seen = new Set();
      const add = (svc, it) => { if (it.kind !== 'announcement' || (!it.news && !it.slides?.length) || seen.has(it.id)) return; seen.add(it.id);
        out.push({ id: it.id, date: svc.date || '', service: svc.title || '', title: it.title || 'Anunțuri', news: it.news || '', slides: it.slides || [], transitions: it.transitions, advance: it.advance,
          n: (String(it.news || '').match(/^\s*[•●▪*]|^[^\s-–]/gm) || []).length }); };
      for (const it of db.setlist) add({ date: db.service?.startsAt, title: db.service?.title }, it);
      for (const svc of db.plan?.services || []) for (const it of svc.items || []) add(svc, it);
      out.sort((a, b) => String(b.date).localeCompare(String(a.date)));
      return json(res, 200, out.slice(0, 80));
    }
    if (p === '/api/tags' && req.method === 'GET') {
      const count = {};
      for (const s of db.songs) for (const t of [...(s.tags || []), ...(s.en ? ['Bilingv'] : [])]) count[t] = (count[t] || 0) + 1;
      return json(res, 200, Object.entries(count).sort((a, b) => b[1] - a[1]).map(([name, n]) => ({ name, n })));
    }
    if (p.startsWith('/api/slides/') && req.method === 'GET') {   // the slides of a program item, exactly as the screens get them
      const i = Number(p.split('/')[3]);
      return Number.isInteger(i) && db.setlist[i] ? json(res, 200, slidesFor(i)) : json(res, 404, { error: 'not found' });
    }
    if (p.startsWith('/api/songs/') && req.method === 'GET') {
      const s = db.songs.find(x => x.id === p.split('/')[3]);
      return s ? json(res, 200, s) : json(res, 404, { error: 'not found' });
    }
    if (p === '/api/import-url' && req.method === 'POST') {
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      const { url: target } = JSON.parse(await body(req, 10_000));
      const u = new URL(target);
      if (!/^https?:$/.test(u.protocol)) throw new Error('Doar linkuri http/https');
      const r = await fetch(u, { headers: { 'user-agent': 'BethlehemNetwork/0.1 (+church presenter)' }, signal: AbortSignal.timeout(10_000) });
      if (!r.ok) throw new Error('Site-ul a răspuns cu ' + r.status);
      const html = await r.text();
      const found = extractLyrics(html, u.hostname);
      return json(res, 200, { ...found, body: core.normalizeImported(found.body), source: u.href });
    }
    if (p === '/api/songs' && req.method === 'POST') {         // save a song found on the internet (phone planning)
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      const s = JSON.parse((await body(req, 300_000)) || '{}');
      if (!s.title || !s.body) return json(res, 400, { error: 'Titlu și versuri obligatorii' });
      const bodyText = prepBody(s.body);
      const same = db.songs.find(x => x.title.trim().toLowerCase() === String(s.title).trim().toLowerCase() && x.source && x.source === s.source);
      const song = same || { id: crypto.randomUUID(), title: String(s.title).trim().slice(0, 120), author: '', key: core.readMeta(bodyText).key || '',
        body: bodyText, source: String(s.source || ''), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      if (!same) { db.songs.push(song); save(); broadcast(); if (!careHasChords(song.body)) careSoon(song.id); }
      return json(res, 200, { id: song.id, title: song.title, key: song.key });
    }
    if (p === '/api/search-lyrics' && req.method === 'GET') {
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      const results = await searchLyrics(url.searchParams.get('q'), {
        chords: url.searchParams.get('chords') === '1', normalize: core.normalizeImported,
      });
      return json(res, 200, results);
    }
    if (p === '/api/add-chords' && req.method === 'POST') {
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      if (chordsJob.running) return json(res, 409, { error: 'Căutarea acordurilor rulează deja' });
      const { ids } = JSON.parse((await body(req, 100_000)) || '{}');
      const list = Array.isArray(ids) && ids.length ? db.songs.filter(s => ids.includes(s.id)) : db.songs;
      // safety copy of the library before changing many songs
      if (list.length > 1) libraryBackup();
      runChordsJob(list);
      return json(res, 200, { ok: true });
    }
    // ⇪ every song from ProPresenter on this computer (its own folders, or one the operator picks); the same song twice is skipped
    if (p === '/api/import/propresenter' && req.method === 'POST') {
      if (req.viaDoor || !checkPin(req)) return json(res, 403, { error: 'Doar pe calculatorul bisericii, cu PIN' });
      const m = JSON.parse((await body(req, 5000)) || '{}');
      let dirs = propres.defaultFolders();
      if (m.pick && EL) {                                // the operator shows the folder (ProPresenter → Settings → Library location)
        const r = await EL.dialog.showOpenDialog({ title: 'Alege folderul ProPresenter (cu fișierele .pro)', properties: ['openDirectory'] });
        if (r.canceled || !r.filePaths[0]) return json(res, 200, { canceled: true });
        dirs = [r.filePaths[0]];
      }
      if (!dirs.length) return json(res, 200, { files: 0, added: [], same: [], failed: [], dirs: [] });
      libraryBackup();
      const r = propres.importFolders(dirs, db.songs, core, s => {
        const order = s.arrangement || core.autoArrangement(s.body);
        const song = { id: crypto.randomUUID(), title: s.title, author: s.author, key: s.key, body: s.body, source: s.source, ...(s.tags ? { tags: s.tags } : {}),
          ...(order ? { arrangement: order } : {}), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
        db.songs.push(song); return song;
      });
      if (r.added.length) { save(); broadcast(); }
      return json(res, 200, { ...r, dirs });
    }
    // 📥 the songs of another Betleem (its library.json, a backup or the leaders' package): only the songs are taken,
    // the ones already here are skipped (same name or same first lines), never overwritten
    // 💾 all the songs in one file, for another church that has its own Reverb (9 Dec 2026): only song fields
    // (title, lyrics, chords, key, tempo…), never tracks, programs, people or PINs. They add it with „Adaugă cântările altui Reverb”.
    if (p === '/api/export/songs' && req.method === 'GET') {
      if (req.viaDoor || !checkLeader(req)) return json(res, 403, { error: 'Doar liderul, pe calculatorul bisericii.' });
      const songs = db.songs.filter(x => x && x.title && x.body).map(x => Object.fromEntries(SHARE_SONG_KEYS.filter(k => x[k] != null).map(k => [k, x[k]])));
      const name = `Cantari ${String(activeChurch().name || 'Reverb').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 _-]/g, '').trim() || 'Reverb'} ${new Date().toISOString().slice(0, 10)}.json`;
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'content-disposition': `attachment; filename="${name}"`, 'x-file-name': encodeURIComponent(name), 'cache-control': 'no-store' });
      return res.end(JSON.stringify({ kind: 'reverb-cantari', from: activeChurch().name || '', at: new Date().toISOString(), count: songs.length, songs }));
    }
    if (p === '/api/import/betleem' && req.method === 'POST') {
      if (req.viaDoor || !checkPin(req)) return json(res, 403, { error: 'Doar pe calculatorul bisericii, cu PIN' });
      let src; try { src = JSON.parse(await body(req, 80_000_000)); } catch { return json(res, 400, { error: 'Nu e un fișier de bibliotecă Reverb' }); }
      const list = Array.isArray(src) ? src : Array.isArray(src?.songs) ? src.songs : null;
      if (!list) return json(res, 400, { error: 'În fișier nu sunt cântări Reverb' });
      const KEEP = ['title', 'author', 'key', 'body', 'source', 'ccli', 'chordsSource', 'arrangement', 'bpm', 'tags', 'createdAt'];
      const added = [], same = [];
      const ids = new Set(db.songs.map(x => x.id));
      for (const x of list) {
        if (!x || typeof x.title !== 'string' || typeof x.body !== 'string' || !x.body.trim()) continue;
        const hit = propres.findSame(db.songs, x.title, x.body);
        if (hit) { same.push({ title: x.title, existing: hit.title }); continue; }
        if (!added.length) libraryBackup();
        const song = Object.fromEntries(KEEP.filter(k => x[k] != null).map(k => [k, x[k]]));
        song.id = x.id && !ids.has(x.id) ? String(x.id) : crypto.randomUUID(); ids.add(song.id);
        song.title = song.title.trim().slice(0, 120); song.updatedAt = new Date().toISOString(); song.createdAt ||= song.updatedAt;
        db.songs.push(song); added.push(song.title);
      }
      if (added.length) { save(); broadcast(); }
      return json(res, 200, { files: list.length, added, same, failed: [] });
    }
    // 🎛 an Ableton Live set (.als): markers, tempo and time signature for MD&TRACK (the file is only read, not kept)
    if (p === '/api/import/ableton' && req.method === 'POST') {
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      try { return json(res, 200, parseAls(await body(req, 60_000_000, true))); }
      catch (e) { return json(res, 400, { error: e.message.startsWith('Nu e') ? e.message : 'Nu am putut citi setul Ableton' }); }
    }
    // 〰 MD&TRACK etapa 4: the waveform peaks of a media file, kept on disk (Documents/Betleem/cache/peaks), so the lanes
    // draw at once next time, without decoding the file again. The key is the file's name, size and date: a changed file
    // gets new peaks. Only Float32 numbers, at most 40 000 (160 KB).
    // 🩺 MD&TRACK etapa 13: the reports of the computer / sound card check, kept in Documents/Betleem/rapoarte
    if (p === '/api/md-report' && (req.method === 'GET' || req.method === 'POST')) {
      const dir = path.join(DATA_DIR, 'rapoarte');
      if (req.method === 'GET') {
        let list = []; try { list = fs.readdirSync(dir).filter(f => /^md-verificare-.*\.json$/.test(f)).sort().reverse().slice(0, 10); } catch {}
        return json(res, 200, { reports: list.map(f => { try { return JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch { return null; } }).filter(Boolean) });
      }
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      let r; try { r = JSON.parse(await body(req, 200_000)); } catch { return json(res, 400, { error: 'Raport nevalid' }); }
      if (!r || typeof r !== 'object' || Array.isArray(r)) return json(res, 400, { error: 'Raport nevalid' });
      const at = new Date(), name = 'md-verificare-' + at.toISOString().replace(/[:.]/g, '-') + '.json';
      fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, name), JSON.stringify({ ...r, savedAt: at.toISOString(), file: name }, null, 2));
      return json(res, 200, { ok: true, file: 'rapoarte/' + name });
    }
    // 🖼 The small picture of a video background: made once by the first page that needs it, kept here. Every slide in the
    // list and every tile in Fundaluri shows this picture, not its own copy of the film. (22 slides with a 4K background
    // were 22 films open at once: the control window ran out of memory and closed, five times on 5 Dec 2026.)
    if (p === '/api/poster' && (req.method === 'GET' || req.method === 'PUT')) {
      const f = path.basename(String(url.searchParams.get('f') || '')); let st;
      try { st = fs.statSync(path.join(MEDIA_DIR, f)); } catch { return json(res, 404, { error: 'Fișierul nu există' }); }
      const dir = path.join(DATA_DIR, 'cache', 'posters'), cp = path.join(dir, crypto.createHash('sha1').update(f + '|' + st.size + '|' + Math.round(st.mtimeMs)).digest('hex') + '.jpg');
      if (req.method === 'GET') {
        try { const b = fs.readFileSync(cp); res.writeHead(200, { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=600' }); return res.end(b); }
        catch { res.writeHead(204); return res.end(); }                             // not made yet: the page makes it (204, so the console stays clean)
      }
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      const b = await body(req, 400_000, true);
      if (b.length < 200 || b.length > 300_000 || b[0] !== 0xFF || b[1] !== 0xD8 || b[2] !== 0xFF) return json(res, 400, { error: 'Imagine nevalidă' });   // a small JPEG, nothing else
      fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(cp, b);
      return json(res, 200, { ok: true });
    }
    if (p === '/api/peaks' && (req.method === 'GET' || req.method === 'PUT')) {
      const f = path.basename(String(url.searchParams.get('f') || '')); let st;
      try { st = fs.statSync(path.join(MEDIA_DIR, f)); } catch { return json(res, 404, { error: 'Fișierul nu există' }); }
      const dir = path.join(DATA_DIR, 'cache', 'peaks'), cp = path.join(dir, crypto.createHash('sha1').update(f + '|' + st.size + '|' + Math.round(st.mtimeMs)).digest('hex') + '.bin');
      if (req.method === 'GET') {
        try { const b = fs.readFileSync(cp); res.writeHead(200, { 'content-type': 'application/octet-stream', 'cache-control': 'no-store' }); return res.end(b); }
        catch { return json(res, 404, { error: 'Fără cache' }); }
      }
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      const b = await body(req, 200_000, true);
      if (!b.length || b.length % 4 || b.length > 160_000) return json(res, 400, { error: 'Peaks nevalide' });
      fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(cp, b);
      return json(res, 200, { ok: true });
    }
    // ✍ the words of a song, corrected: diacritics, spelling, hyphens. Only the words change; chords stay on them,
    // sections and lines stay as they are. A line the AI changed too much keeps its old form.
    if (p === '/api/songs/fix' && req.method === 'POST') {
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      const { body: text = '' } = JSON.parse((await body(req, 200_000)) || '{}');
      try { return json(res, 200, await aiFixBody(text)); } catch (e) { return json(res, 503, { error: e.message }); }
    }
    // 🎤 sung words that are not from this song: which song (and which sections) of the library are they?
    if (p === '/api/songs/match' && req.method === 'POST') {
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      const m = JSON.parse((await body(req, 100_000)) || '{}');
      const W = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\[[^\]]*\]/g, ' ').replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(w => w.length > 2);
      const said = W(m.text); if (said.length < 4) return json(res, 200, []);
      const out = [];
      for (const song of db.songs) {
        if (song.id === m.except) continue;
        const secs = core.parseSong(song.body).filter(x => x.label);
        const hits = secs.map(sec => { const w = new Set(W(sec.lines.join(' '))); return { label: sec.label, score: said.filter(x => w.has(x)).length / said.length }; });
        const all = new Set(W(song.body)), score = said.filter(x => all.has(x)).length / said.length;
        if (score < 0.55) continue;
        const best = Math.max(...hits.map(h => h.score));
        out.push({ songId: song.id, title: song.title, score: Math.round(score * 100) / 100, sections: [...new Set(hits.filter(h => h.score >= Math.max(0.3, best * 0.6)).map(h => h.label))] });
      }
      return json(res, 200, out.sort((a, b) => b.score - a.score).slice(0, 3));
    }
    // 🔎 a new song that may already be in the library (same name, or the same first lines)
    if (p === '/api/songs/same' && req.method === 'POST') {
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      const m = JSON.parse((await body(req, 200_000)) || '{}');
      const hit = propres.findSame(db.songs.filter(x => x.id !== m.id), String(m.title || ''), String(m.body || ''));
      return json(res, 200, hit ? { id: hit.id, title: hit.title } : {});
    }
    if (p === '/api/add-chords/stop' && req.method === 'POST') { chordsJob.stop = true; return json(res, 200, { ok: true }); }
    if (p === '/api/people-key') {                       // 🔒 the key of the people list: leaders on the church computer only; never logged
      if (req.viaDoor || !checkLeader(req)) return json(res, 403, { error: 'Cheia o folosesc doar coordonatorii, pe calculatorul bisericii' });
      const church = activeChurch()?.id || '', K = peopleKeys();
      if (req.method === 'POST') {
        let o; try { o = JSON.parse((await body(req, 4000)) || '{}'); } catch { return json(res, 400, { error: 'Cerere greșită' }); }
        if (o.action === 'make') { K.make(church); reverbChanged(); return json(res, 200, { on: true, code: keyCode(K.get(church)) }); }
        if (o.action === 'show') return K.get(church) ? json(res, 200, { on: true, code: keyCode(K.get(church)) }) : json(res, 404, { error: 'Nu există încă o cheie aici' });
        if (o.action === 'set') { if (!K.set(church, o.code)) return json(res, 400, { error: 'Cheia are 64 de litere și cifre (0–9, a–f). Verifică ce ai lipit.' }); peopleKeyBad[church] = false; reverbChanged(); return json(res, 200, { on: true }); }
        return json(res, 400, { error: 'Cerere greșită' });
      }
      return json(res, 200, { on: !!K.get(church), bad: !!peopleKeyBad[church], linked: !!reverbOf(church) });
    }
    if (p === '/api/contacts/pco' && req.method === 'GET') {   // 📥 B7a: the people of the linked Planning Center account, to be checked on the screen (nothing is saved here)
      if (req.viaDoor || !checkLeader(req)) return json(res, 403, { error: 'Doar liderii văd lista de oameni' });
      try { return json(res, 200, { people: await pco.fetchPeople(pcoS()) }); } catch (e) { return json(res, 400, { error: e.message }); }
    }
    // 💬 Feedback după program (22 dec. 2026). The answers have no name and never enter the plan: they stay in their own file on
    // this computer. Leaders open a round and read the result; whoever has the round's link answers, without a PIN.
    if (p === '/api/program-feedback') {                // (not /api/feedback: that one is the ideas about the app itself)
      if (!checkLeader(req) || req.viaDoor) return json(res, 403, { error: 'Feedbackul îl deschid și îl citesc doar liderii, de pe calculatorul bisericii.' });
      const on = (db.plan.profile?.on || []).includes('feedback'), all = fbLoad();
      if (req.method === 'POST') {
        const o = JSON.parse(await body(req, 5000)), r = all.find(x => x.id === o.id);
        if (o.op === 'open') {
          if (!on) return json(res, 400, { error: 'Funcția e oprită. O pornești din „Cum lucrăm noi” → Funcții noi.' });
          const made = FB.openRound(all, db.plan.services.find(x => x.id === o.service), { days: o.days, id: crypto.randomUUID(), key: crypto.randomBytes(18).toString('base64url') });
          if (typeof made === 'string') return json(res, 400, { error: made });
          all.unshift(made);
        } else if (!r) return json(res, 404, { error: 'Runda nu există' });
        else if (o.op === 'close') r.closed = new Date().toISOString();
        else if (o.op === 'task') {                          // a „ce schimbăm” line becomes a task of the church, once
          const text = String(o.text || '').trim().slice(0, 300); if (!text) return json(res, 400, { error: 'Rând gol' });
          if (!(r.tasks ||= []).includes(text)) {
            const err = applyLogged(db.plan, { op: 'saveTask', task: { text } }, { kind: 'om', name: 'Lider' }); if (err) return json(res, 400, { error: err });
            r.tasks.push(text); save(); broadcast();
            const msg = JSON.stringify({ type: 'planChanged' }); for (const ws of wss.clients) if (ws.readyState === 1 && sessions.get(ws)?.role === 'leader') ws.send(msg);
          }
        }
        else if (o.op === 'reopen') { delete r.closed; const t = new Date(Date.now() + 7 * 86400000).toISOString(); if (r.until < t) r.until = t; }
        else if (o.op === 'remove') {                        // deletes go to the bin, never straight out
          const bin = path.join(DATA_DIR, 'cos'); fs.mkdirSync(bin, { recursive: true });
          fs.writeFileSync(path.join(bin, `feedback-${r.id}.json`), JSON.stringify(r, null, 2)); all.splice(all.indexOf(r), 1);
        } else return json(res, 400, { error: 'Nu știu ce să fac' });
        fbSave();
      }
      const ip = lanIPs()[0]?.address, now = new Date();
      return json(res, 200, { on, base: ip ? `http://${ip}:${PORT}` : '', min: FB.MIN,
        rounds: all.map(r => ({ ...FB.summaryOf(r, now), key: r.key, numbers: FB.numbersOf(db.plan.services.find(x => x.id === r.service)) })),
        services: FB.pastOf(db.plan.services, now).filter(s => !all.some(r => r.service === s.id && FB.isOpen(r, now))) });
    }
    if (p === '/api/program-feedback/form' || p === '/api/program-feedback/answer') {
      const o = req.method === 'POST' ? JSON.parse(await body(req, 30_000)) : Object.fromEntries(url.searchParams);
      const r = fbLoad().find(x => x.id === o.r);
      if (!r || !safeEq(o.k, r.key)) return json(res, 404, { error: 'Linkul de feedback nu mai e bun. Cere-l din nou liderului.' });
      // the device's own mark, hashed with the round's key: enough to let it change its answer, useless for telling who it is
      const d = /^[\w-]{16,80}$/.test(o.d || '') ? crypto.createHash('sha256').update(r.key + ':' + o.d).digest('base64url').slice(0, 32) : '';
      if (p.endsWith('/answer')) {
        if (req.method !== 'POST') return json(res, 405, { error: 'Doar trimitere' });
        const err = FB.putAnswer(r, d, o.answer); if (err) return json(res, 400, { error: err });
        fbSave();
        const msg = JSON.stringify({ type: 'feedbackChanged' });
        for (const ws of wss.clients) if (ws.readyState === 1 && sessions.get(ws)?.role === 'leader') ws.send(msg);
        return json(res, 200, { ok: true });
      }
      return json(res, 200, { ...FB.formOf(r), mine: d ? FB.mineOf(r, d) : null });
    }
    if (p === '/api/contacts') {                         // 💌 Invitați: personal data. Leaders only, never through the public door, never in the plan or online.
      if (req.viaDoor || !checkLeader(req)) return json(res, 403, { error: 'Doar liderii văd lista de invitați' });
      contactsDb ||= openContacts(path.join(DATA_DIR, 'contacte.json'));
      const church = activeChurch()?.id || '';
      if (req.method === 'POST') {
        let o; try { o = JSON.parse((await body(req, 400_000)) || '{}'); } catch { return json(res, 400, { error: 'Cerere greșită' }); }
        const err = contactsDb.apply(church, o, db.plan.volunteers); if (err) return json(res, 400, { error: err });
        if (o.op === 'erase') for (const x of (Array.isArray(o.ids) ? o.ids : o.id ? [o.id] : [])) applyPlanOp(db.plan, { op: 'forgetPerson', id: 'c:' + String(x).slice(0, 64) });   // 🗑 out of the groups too
        if (o.op === 'erase') save();
        reverbChanged();                                   // the guests travel to the other coordinators' computers
      }
      return json(res, 200, contactsDb.list(church, db.plan.volunteers));   // team members come from the plan, never copied into the file
    }
    if (p === '/api/plan') {
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      if (req.method === 'POST') {
        const op = JSON.parse(await body(req, 500_000));
        if (op.op === 'songTags') {                     // categories: one song, or one tag added / removed on many
          const clean = t => String(t || '').trim().replace(/^#/, '').slice(0, 30);
          const ids = Array.isArray(op.songIds) ? op.songIds : [op.songId];
          for (const id of ids.slice(0, 1000)) {
            const song = db.songs.find(x => x.id === id); if (!song) continue;
            let tags = Array.isArray(op.tags) ? op.tags.map(clean) : [...(song.tags || [])];
            if (op.add) tags.push(clean(op.add));
            if (op.remove) tags = tags.filter(t => t.toLowerCase() !== clean(op.remove).toLowerCase());
            tags = [...new Map(tags.filter(Boolean).map(t => [t.toLowerCase(), t])).values()].slice(0, 12);
            if (tags.length) song.tags = tags; else delete song.tags;
            song.updatedAt = new Date().toISOString();
          }
          save(); broadcast();
        } else if (op.op === 'renameSong') {                   // the name of a song, fixed from the program
          const song = db.songs.find(x => x.id === op.songId), t = String(op.title || '').trim().slice(0, 120);
          if (!song || !t) return json(res, 400, { error: 'Cântarea nu există' });
          song.title = t; song.updatedAt = new Date().toISOString(); save(); broadcast();
        } else if (op.op === 'goLive') {                       // make this service the program on the screens
          const s = db.plan.services.find(x => x.id === op.id); if (!s) return json(res, 404, { error: 'Serviciul nu există' });
          linkPlanSongs(s);
          db.setlist = s.items.map(it => ({ ...structuredClone(it), notes: [], ...(it.notes ? { planNotes: it.notes } : {}) }));
          db.service = { title: s.title, startsAt: s.date, planId: s.id };
          Object.assign(live, { item: -1, slide: 0, blank: false, logo: false, serviceStart: 0 });
          save(); broadcast();
        } else if (op.op === 'undoLog') {                       // 📜 ↩ „Anulează” from the history (leaders only)
          if (!checkLeader(req)) return json(res, 403, { error: 'Doar liderii pot anula din istoric' });
          const err = undoLogged(db.plan, String(op.entry || ''), { kind: 'om', name: 'Lider' });
          if (err) return json(res, 400, { error: err });
          planToLive(); save(); broadcast();
        } else {
          // 📄 the leaders' work pages: written and read by leaders only
          if (['savePage', 'pageItems', 'pageLine', 'deletePage', 'restorePage'].includes(op.op) && !checkLeader(req)) return json(res, 403, { error: 'Paginile de lucru sunt doar pentru lideri' });
          const au = op.auto && AUTOMATIONS.find(a => a.id === op.auto);   // ⚡ etapa 12: what a leader approved from an automation says so in the log
          const err = applyLogged(db.plan, op, op.op === 'autoAssign' ? { kind: 'echipa', name: 'Completează echipa' } : au ? { kind: 'auto', name: au.name + ' (aprobat de ' + (checkLeader(req) ? 'Lider' : 'Operator') + ')' } : { kind: 'om', name: checkLeader(req) ? 'Lider' : 'Operator' });
          if (err) return json(res, 400, { error: err });
          planToLive();
          save(); broadcast();
        }
        const msg = JSON.stringify({ type: 'planChanged' });
        for (const ws of wss.clients) if (ws.readyState === 1 && sessions.get(ws)?.role === 'leader') ws.send(msg);
      }
      const plan = db.plan, lead = checkLeader(req);
      plan.meetings ||= []; plan.tasks ||= [];
      if (plan.volunteers.some(v => !v.token)) { for (const v of plan.volunteers) v.token ||= newToken(); save(); }
      const { journal, log, ...shared } = plan;               // the personal journals are never shown to others, not even leaders
      if (lead) shared.log = (log || []).slice(-300);         // 📜 the action log: leaders only, the newest 300 (the file keeps 2.000)
      if (!lead) delete shared.pages;                         // 📄 the leaders' work pages: leaders only
      return json(res, 200, { ...shared, focus: focusByMonth(plan), currentPlanId: db.service.planId || null,
        findings: lead ? findings(plan) : [],               // 🧭 etapa 8: everything a leader should look at, one list (src/plan.js)
        volunteers: lead ? plan.volunteers : plan.volunteers.map(({ token, calKey, ...v }) => v),       // personal links: leaders only
        services: plan.services.map(s => ({ ...s, warnings: serviceWarnings(plan, s),
          items: s.items.map(it => it.kind === 'song' ? { ...it, title: db.songs.find(x => x.id === it.songId)?.title || it.title || '(cântare ștearsă)' } : it) })) });
    }
    if (p.startsWith('/api/canva/')) {                   // Canva: the leader connects once, then operators bring designs in
      if (p === '/api/canva/callback') {                 // Canva sends the browser back here after "Allow"
        if (!localReq(req)) return send(res, 403, 'Doar pe acest calculator');
        let msg = 'Canva e conectat. Poți închide această pagină și te întorci în Reverb.';
        try { if (url.searchParams.get('error')) throw new Error('Ai refuzat accesul în Canva.'); await canva.callback(url.searchParams.get('state'), url.searchParams.get('code')); }
        catch (e) { msg = e.message; }
        broadcastCanva();
        return send(res, 200, `<!doctype html><meta charset="utf-8"><title>Canva</title><body style="font:18px system-ui;background:#111;color:#eee;display:grid;place-items:center;height:100vh;margin:0"><p>${msg.replace(/</g, '&lt;')}</p>`, 'text/html; charset=utf-8');
      }
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      if (p === '/api/canva/status') return json(res, 200, canva.status());
      if (p === '/api/canva/designs') return json(res, 200, await canva.designs(url.searchParams.get('q') || '', url.searchParams.get('c') || ''));
      if (p === '/api/canva/import' && req.method === 'POST') {
        const v = JSON.parse(await body(req, 10_000));
        if (v.link) return json(res, 200, await canva.importLink(String(v.link).slice(0, 500)));   // a link the preacher sent
        return json(res, 200, await canva.importDesign(String(v.id || ''), String(v.title || 'Canva').slice(0, 80)));
      }
      if (!checkLeader(req)) return json(res, 401, { error: 'Doar liderul poate conecta Canva (PIN de lider).' });
      if (p === '/api/canva/settings' && req.method === 'POST') return json(res, 200, canva.setCredentials(JSON.parse(await body(req, 10_000))));
      if (p === '/api/canva/login') return json(res, 200, { url: canva.loginUrl() });
      if (p === '/api/canva/disconnect' && req.method === 'POST') return json(res, 200, canva.disconnect());
      return json(res, 404, { error: 'not found' });
    }
    if (p.startsWith('/api/pco/')) {                     // Planning Center: leaders only
      if (!checkLeader(req)) return json(res, 401, { error: 'Doar liderul poate conecta Planning Center (PIN de lider).' });
      if (p === '/api/pco/settings') {
        if (req.method === 'POST') {
          const v = JSON.parse(await body(req, 10_000));
          if (typeof v.appId === 'string' && v.appId.trim()) pcoS().appId = v.appId.trim().slice(0, 200);
          if (typeof v.secret === 'string' && v.secret.trim()) pcoS().secret = v.secret.trim().slice(0, 200);
          if (Array.isArray(v.typeIds)) pcoS().typeIds = v.typeIds.map(String).slice(0, 20);
          if (v.disconnect) pcoAll.byChurch[db.activeChurch] = { appId: '', secret: '', typeIds: [] };
          savePco();
        }
        return json(res, 200, pcoPublic());
      }
      if (p === '/api/pco/types') {
        try { return json(res, 200, await pco.serviceTypes(pcoS())); } catch (e) { return json(res, 400, { error: e.message }); }
      }
      if (p === '/api/pco/plans') {                       // plans to choose from, per service type
        try {
          const types = await pco.serviceTypes(pcoS());
          const want = types.filter(t => !pcoS().typeIds?.length || pcoS().typeIds.includes(t.id));
          const out = [];
          for (const t of want) for (const pl of await pco.listPlans(pcoS(), t.id))
            out.push({ ...pl, typeName: t.name, imported: db.plan.services.some(x => x.pcoId === pl.id) });
          return json(res, 200, { types, plans: out });
        } catch (e) { return json(res, 400, { error: e.message }); }
      }
      if (p === '/api/pco/import' && req.method === 'POST') {
        if (pcoJob.running) return json(res, 409, { error: 'Importul rulează deja' });
        const v = JSON.parse((await body(req, 10_000)) || '{}');
        const only = Array.isArray(v.only) ? v.only.slice(0, 40).map(r => ({ typeId: String(r.typeId), id: String(r.id) })).filter(r => /^\d+$/.test(r.typeId) && /^\d+$/.test(r.id)) : null;
        runPcoImport({ songs: !!v.songs, plans: !!v.plans || !!only?.length, only: only?.length ? only : null, openId: v.open ? String(v.open) : null, prefer: !!v.prefer });
        return json(res, 200, { started: true });
      }
      return json(res, 404, { error: 'Nu există' });
    }
    if (p === '/api/ai/settings') {
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      if (req.method === 'POST') {
        const v = JSON.parse(await body(req, 10_000));
        for (const k of ['provider', 'claudeModel', 'ollamaUrl', 'ollamaModel', 'ollamaVisionModel']) if (typeof v[k] === 'string' && v[k].length < 200) aiSettings[k] = v[k].trim();
        if (typeof v.claudeKey === 'string' && v.claudeKey.trim()) aiSettings.claudeKey = v.claudeKey.trim();
        if (v.clearKey) delete aiSettings.claudeKey;
        if (typeof v.openaiKey === 'string' && v.openaiKey.trim()) aiSettings.openaiKey = v.openaiKey.trim();
        if (v.clearOpenai) delete aiSettings.openaiKey;
        for (const k of ['openaiImageModel', 'openaiQuality']) if (typeof v[k] === 'string' && v[k].length < 60) aiSettings[k] = v[k].trim();
        aiSave();
      }
      return json(res, 200, aiPublic());
    }
    if (p === '/api/ai/background' && req.method === 'POST') {   // 🎨 „✨ Fundal cu AI” in Fundaluri
      if (req.viaDoor || !checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      const v = JSON.parse(await body(req, 5000) || '{}'), r = aiHub.genBackground(String(v.description || '').slice(0, 600), !!v.put);
      return json(res, r.error ? 400 : 200, r);
    }
    if (p === '/api/plan/session-file') {                     // 📎 a session's attachments: the bytes stay on the church computer (data/sesiuni/<session>/)
      if (req.viaDoor || !checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      const sid = String(url.searchParams.get('id') || ''), S = (db.plan.sessions || []).find(x => x.id === sid);
      if (!S || !/^[\w-]+$/.test(sid)) return json(res, 404, { error: 'Sesiunea nu există' });
      const dir = path.join(DATA_DIR, 'sesiuni', sid);
      if (req.method === 'POST') {
        const raw = String(url.searchParams.get('name') || 'fisier').normalize('NFC'), ext = (path.extname(raw).toLowerCase().match(/^\.[a-z0-9]{1,6}$/) || ['.bin'])[0];
        const base = path.basename(raw, path.extname(raw)).replace(/[^\w ăâîșțĂÂÎȘȚ().,-]+/g, ' ').trim().slice(0, 80) || 'fisier';
        let buf; try { buf = await body(req, 25_000_000, true); } catch { return json(res, 413, { error: 'Fișierul e prea mare (cel mult 25 MB).' }); }
        if (!buf.length) return json(res, 400, { error: 'Fișier gol' });
        fs.mkdirSync(dir, { recursive: true }); let stored = base + ext;
        for (let i = 2; fs.existsSync(path.join(dir, stored)); i++) stored = `${base} (${i})${ext}`;
        fs.writeFileSync(path.join(dir, stored), buf);
        const err = applyLogged(db.plan, { op: 'sessionFile', id: sid, file: { stored, name: base + ext, size: buf.length } }, { kind: 'om', name: checkLeader(req) ? 'Lider' : 'Operator' });
        if (err) { fs.rmSync(path.join(dir, stored), { force: true }); return json(res, 400, { error: err }); }
        save(); broadcast(); return json(res, 200, { ok: true });
      }
      const f = String(url.searchParams.get('f') || '');
      if (!(S.files || []).some(x => x.stored === f)) return json(res, 404, { error: 'Fișierul nu există' });
      return file(res, dir, f, req);
    }
    if (p === '/api/plan/task-file') {                        // 📎 etapa 4: a task's files: the bytes stay on the church computer (data/sarcini/<task>/)
      if (req.viaDoor || !checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      const tid = String(url.searchParams.get('id') || ''), T = (db.plan.tasks || []).find(x => x.id === tid);
      if (!T || !/^[\w-]+$/.test(tid)) return json(res, 404, { error: 'Sarcina nu există' });
      const dir = path.join(DATA_DIR, 'sarcini', tid);
      if (req.method === 'POST') {
        const raw = String(url.searchParams.get('name') || 'fisier').normalize('NFC'), ext = (path.extname(raw).toLowerCase().match(/^\.[a-z0-9]{1,6}$/) || ['.bin'])[0];
        const base = path.basename(raw, path.extname(raw)).replace(/[^\w ăâîșțĂÂÎȘȚ().,-]+/g, ' ').trim().slice(0, 80) || 'fisier';
        let buf; try { buf = await body(req, 25_000_000, true); } catch { return json(res, 413, { error: 'Fișierul e prea mare (cel mult 25 MB).' }); }
        if (!buf.length) return json(res, 400, { error: 'Fișier gol' });
        fs.mkdirSync(dir, { recursive: true }); let stored = base + ext;
        for (let i = 2; fs.existsSync(path.join(dir, stored)); i++) stored = `${base} (${i})${ext}`;
        fs.writeFileSync(path.join(dir, stored), buf);
        const err = applyLogged(db.plan, { op: 'taskFile', id: tid, file: { stored, name: base + ext, size: buf.length } }, { kind: 'om', name: checkLeader(req) ? 'Lider' : 'Operator' });
        if (err) { fs.rmSync(path.join(dir, stored), { force: true }); return json(res, 400, { error: err }); }
        save(); broadcast(); return json(res, 200, { ok: true });
      }
      const f = String(url.searchParams.get('f') || '');
      if (!(T.files || []).some(x => x.stored === f)) return json(res, 404, { error: 'Fișierul nu există' });
      return file(res, dir, f, req);
    }
    if (p === '/api/plan/swot-ai' && req.method === 'POST') {  // 🤖 N6b: the assistant's SWOT proposals; it sees only planBrief (no names), nothing is saved here
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      const A = await import('../public/analyze-core.js');
      const v = JSON.parse(await body(req, 2000).catch(() => '') || '{}'), S = v.session && (db.plan.sessions || []).find(x => x.id === v.session);   // 📒 in a session it also reads what the leaders wrote there
      const { SQUALITIES } = await import('./plan.js'), brief = S ? A.sessionBrief(db.plan, S, SQUALITIES) : A.planBrief(db.plan);
      try { const text = await askAI(aiSettings, A.SWOT_SYSTEM, brief); return json(res, 200, A.parseSwotLines(text)); }
      catch (e) { return json(res, 200, { error: 'Asistentul nu răspunde acum (' + e.message + ').' }); }
    }
    if (p === '/api/plan/minutes-ai' && req.method === 'POST') {   // 🤖 etapa 5: the minutes phrased by the assistant, on request; it reads them without names, nothing is saved
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      const v = JSON.parse(await body(req, 60000).catch(() => '') || '{}'), m = (db.plan.meetings || []).find(x => x.id === v.meeting);
      if (!m) return json(res, 404, { error: 'Întâlnirea nu există' });
      const { minutesText, maskNames, minutesParts, MINUTES_SYSTEM } = await import('./plan.js'), part = minutesParts(String(v.text || minutesText(db.plan, m)).slice(0, 20000));
      if (!part.notes) return json(res, 200, { error: 'Nu sunt notițe de formulat: agenda, deciziile și sarcinile rămân cum le-ai scris.' });
      const mk = maskNames(part.notes, [...(db.plan.volunteers || []).map(x => x.name), ...(m.people || [])]);
      try { const said = mk.back(await askAI(aiSettings, MINUTES_SYSTEM, mk.text)).trim(); if (!said) throw new Error('n-a scris nimic');
        return json(res, 200, { text: part.head + '\n*Notițe*\n' + said }); }
      catch (e) { return json(res, 200, { error: 'Asistentul nu răspunde acum (' + e.message + ').' }); }
    }
    if (p === '/api/ai/chat' && req.method === 'POST') {
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      const { history, images, serviceId, confirm } = JSON.parse(await body(req, 25_000_000));
      const shut = !planOpen(req), hub0 = shut ? { ...aiHub, plan() { throw new Error('Planificarea e încuiată pe acest calculator.'); } } : serviceId && db.plan.services.some(x => x.id === serviceId) ? planHub(serviceId) : aiHub;
      // 📇 the guests list is the leaders' (names and phones): the assistant can add to it only for a leader, on the church network
      const hubFor = !shut && !req.viaDoor && checkLeader(req) ? { ...hub0, addGuests(people, source, consent, members) {
        contactsDb ||= openContacts(path.join(DATA_DIR, 'contacte.json'));
        const n0 = contactsDb.list(activeChurch().id, db.plan.volunteers).people.length;
        const err = contactsDb.apply(activeChurch().id, { op: 'addPeople', people, source: source || 'Asistent', consent: !!consent, category: members ? 'membru' : 'vizitator' }, db.plan.volunteers);
        if (err) return { error: err }; reverbChanged();
        const added = contactsDb.list(activeChurch().id, db.plan.volunteers).people.length - n0;   // the ones already in the list are not written twice
        return { ok: true, added, already: people.length - added, where: members ? 'Planificare → Oameni → Toți oamenii' : 'Planificare → Invitați' }; } } : hub0;
      const pics = (Array.isArray(images) ? images : []).slice(0, 4).filter(im => /^image\/(png|jpeg|webp|gif)$/.test(im?.type) && typeof im.data === 'string' && im.data.length < 7_000_000);
      const clean = (Array.isArray(history) ? history : []).slice(-16)
        .filter(m => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
        .map((m, k, all) => ({ role: m.role, content: m.content.slice(0, k === all.length - 1 || looksLikeProgram(m.content) ? 30000 : 4000) }));   // the last message (or a program) may carry a whole file
      if (!clean.length || clean.at(-1).role !== 'user') return json(res, 400, { error: 'Scrie un mesaj' });
      const said = clean.at(-1).content;
      if (confirm && typeof confirm.tool === 'string' && (isYes(said) || isNo(said))) {   // ✅ the answer to „Sigur…? (da / nu)”
        if (isNo(said)) return json(res, 200, { reply: 'Bine, n-am schimbat nimic.', say: 'Bine, n-am schimbat nimic.' });
        const out = runTool(hubFor, confirm.tool, confirm.args && typeof confirm.args === 'object' ? confirm.args : {}, { confirmed: true });
        return json(res, 200, out.error ? { reply: out.error, say: out.error } : { reply: 'Gata, ' + (typeof out.ok === 'string' ? out.ok : 'am făcut') + '.', actions: [confirm.tool], say: 'Gata.' });
      }
      const fold1 = nrm(said).replace(/[.,!?;„”"«»]/g, ' ').replace(/\s+/g, ' ').trim();
      const forget = fold1.match(/^(?:uita|sterge|nu mai folosi) comanda (.+)$/);   // 🧠 „uită comanda X”: a learned phrase that did the wrong thing
      if (forget) { const ok = learner.forget(forget[1]); const t = ok ? `Am uitat „${forget[1]}”. Data viitoare o întreb din nou.` : `Nu aveam învățată comanda „${forget[1]}”.`; return json(res, 200, { reply: t, say: t, quick: true }); }
      if (!pics.length && !said.includes('\n\n[Fișier: ')) {          // ⚡ short commands: Reverb understands them itself, no AI
        // in Planificare „pune X” adds to the plan (AI), it does not show X; 🧠 then the phrases learned from the AI before
        const q = quickRoute(said, { program: hubFor === aiHub ? aiHub.state().program : [], names: aiHub.catalog() }) || (hubFor === aiHub ? learner.route(said) : null);
        if (q) {
          const actions = [], says = [];
          for (const c of q.calls) {
            const where = ['clear_program', 'remove_from_program', 'set_outline'].includes(c.tool) || (c.tool === 'show_bible' && c.args.add) ? hubFor : aiHub;
            const out = runTool(where, c.tool, c.args);
            if (out.needs_confirm) return json(res, 200, { reply: out.needs_confirm + ' (da / nu)', say: out.needs_confirm, confirm: { tool: c.tool, args: c.args }, quick: true });
            if (out.error) return json(res, 200, { reply: out.error, say: out.error, quick: true });
            actions.push(c.tool); says.push(q.say || (typeof out.ok === 'string' ? out.ok : 'Gata.'));
          }
          return json(res, 200, { reply: says.join(' '), say: says.join(' '), actions, quick: true });
        }
      }
      const prog = programReply(clean, serviceId);       // 📝 a concert / event written as notes → Planificare
      if (prog) return json(res, 200, prog);
      const last = clean.at(-1), docs = [...last.content.matchAll(/\n\n\[Fișier: ([^\]\n]+)\]\n([\s\S]*?)(?=\n\n\[Fișier: |$)/g)];
      if (docs.length) {                                 // 📄 an attached document: the hub finds the songs itself, the AI gets only the short list
        const asked = last.content.slice(0, last.content.indexOf('\n\n[Fișier: ')).trim();
        const r = { found: [], missing: [] }; for (const d of docs) { const x = songsInDoc(d[2]); for (const f of x.found) if (!r.found.some(y => y.id === f.id)) r.found.push(f); r.missing.push(...x.missing); }
        const wantsSongs = !asked || /pun|adaug|program|piese|cant[aă]ri|c[âa]nt[aă]ri|acestea|astea|lista|f[ăa] |din (pdf|fi[sș]ier|document)/i.test(nrm(asked) + ' ' + asked);
        if (r.found.length && wantsSongs) {
          const added = [], bad = [];
          for (const f of r.found) { const err = hubFor.run({ type: 'addItem', kind: 'song', songId: f.id, key: f.key, minutes: 5 }); err ? bad.push(f.title) : added.push(f.title + (f.key ? ' (' + f.key + ')' : '')); }
          const miss = [...r.missing, ...bad];
          return json(res, 200, { reply: `Am pus în program ${added.length} ${added.length === 1 ? 'cântare' : 'cântări'} din ${docs.map(d => d[1]).join(', ')}, în ordine:\n` + added.map((t, k) => `${k + 1}. ${t}`).join('\n')
            + (miss.length ? `\n\nNu le-am găsit în bibliotecă: ${miss.join(', ')}. Le poți adăuga din Bibliotecă → ＋, apoi le pun și pe ele.` : ''), actions: ['add_songs'] });
        }
        last.content = (asked || 'Fă programul după ce am atașat.') + docs.map(d => `\n\n[Fișier: ${d[1]}] Cântările găsite în el, în ordine: ${r.found.map(f => f.title + (f.key ? ' (' + f.key + ')' : '')).join('; ') || 'niciuna din bibliotecă'}.`).join('')
          + (r.missing.length ? ` Titluri care par cântări, dar nu sunt în bibliotecă: ${r.missing.join('; ')}.` : '') + '\n' + docs.map(d => d[2].slice(0, 3000)).join('\n');
      }
      try { const r = await runAssistant(aiSettings, clean, hubFor, { images: pics }); if (!pics.length && hubFor === aiHub) learner.note(said, r, { engine: aiSettings.provider || 'auto' }); return json(res, 200, r); }
      catch (e) { return json(res, 200, { error: e.message }); }
    }
    if (p === '/api/stems-alt' && req.method === 'GET') {    // 🎚 the song's separate stems from its pack, not in use
      const song = db.songs.find(x => x.id === url.searchParams.get('song'));
      return json(res, 200, song ? altStems(song) : []);
    }
    if (p === '/api/media' && req.method === 'GET') {
      const files = fs.readdirSync(MEDIA_DIR).filter(f => TYPES[path.extname(f).toLowerCase()] && !f.startsWith('.') && !f.startsWith('pres-') && !f.startsWith('logo-echipa-') && !f.startsWith('colecta-qr'));
      return json(res, 200, files);
    }
    if (p === '/api/bgtags' && req.method === 'GET') return json(res, 200, bgTags());
    if (p === '/api/bgtags' && req.method === 'POST') {      // 🎨 colours measured by a control page: { "<file>": ["rosu", …] }
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      let body = ''; for await (const c of req) { body += c; if (body.length > 400000) return json(res, 413, { error: 'Prea mult' }); }
      try { return json(res, 200, { ok: true, n: bgTagsPut(JSON.parse(body)) }); } catch { return json(res, 400, { error: 'JSON greșit' }); }
    }
    // ▶ 12 Dec 2026: YouTube and windows on the screens
    if (p.startsWith('/api/yt/thumb/')) {                 // the film's picture, kept on this computer (it shows offline too)
      const id = p.slice(14); if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return json(res, 404, {});
      const f = path.join(DATA_DIR, 'cache', 'yt', id + '.jpg');
      try { return send(res, 200, fs.readFileSync(f), 'image/jpeg'); } catch {}
      try { const r = await fetch(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`, { signal: AbortSignal.timeout(6000) }); if (!r.ok) throw 0;
        const buf = Buffer.from(await r.arrayBuffer()); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, buf); return send(res, 200, buf, 'image/jpeg');
      } catch { return send(res, 200, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><rect width="320" height="180" fill="#2a1416"/><path d="M135 62l56 28-56 28z" fill="#ff4e45"/><text x="160" y="150" fill="#f3d7d5" font-family="system-ui" font-size="15" text-anchor="middle">YouTube (fără internet acum)</text></svg>`, 'image/svg+xml'); }
    }
    if (p === '/api/yt/info' && req.method === 'POST') {
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      const m = JSON.parse(await body(req, 2000) || '{}'), id = ytId(m.url);
      if (!id) return json(res, 400, { error: 'Nu e un link YouTube. Copiază adresa clipului (youtube.com/watch?v=… sau youtu.be/…).' });
      let title = '';
      try { const r = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id), { signal: AbortSignal.timeout(6000) }); if (r.ok) title = String((await r.json()).title || '').slice(0, 120); } catch {}
      return json(res, 200, { id, title });
    }
    if (p === '/api/windows' && req.method === 'GET') {
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      try { return json(res, 200, await windowList(true)); } catch (e) { return json(res, 500, { error: String(e.message || e) }); }
    }
    if (p === '/api/windows/resolve' && req.method === 'GET') {   // the screens ask: where is that window now? (only its id)
      const [id, name] = String(url.searchParams.get('w') || '').split('|');
      try { const l = await windowList(false); if (l.error) return json(res, 200, { error: l.error });
        const w = l.windows.find(x => x.id === id) || (name && l.windows.find(x => x.name === name)) || (name && l.windows.find(x => x.name.split(' - ')[0] === name.split(' - ')[0]));
        return json(res, 200, w ? { id: w.id } : { error: 'Fereastra „' + (name || '') + '” nu mai e deschisă.', perm: l.perm });
      } catch (e) { return json(res, 200, { error: String(e.message || e) }); }
    }
    if (p === '/api/cauta' && req.method === 'GET') return json(res, 200, findAnything(String(url.searchParams.get('q') || '').slice(0, 120), 30));
    if (p === '/api/media/folders' && req.method === 'GET') return json(res, 200, { folders: db.mediaFolders || {}, import: ppMedia });
    if (p === '/api/media/sort-motion' && req.method === 'POST') {        // 📁 films with no folder → Motion/<pack> (what is already in a folder stays)
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      db.mediaFolders ||= {}; const moved = sortMotion(fs.readdirSync(MEDIA_DIR), db.mediaFolders);
      Object.assign(db.mediaFolders, moved); save(); return json(res, 200, { folders: db.mediaFolders, moved: Object.keys(moved).length });
    }
    if (p === '/api/media/folder' && req.method === 'POST') {             // 📁 put backgrounds in a folder ('' = out of it), or rename a folder
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      const m = JSON.parse(await body(req, 200_000) || '{}'); db.mediaFolders ||= {};
      if (m.rename) renameFolder(db.mediaFolders, m.rename, m.to);              // its subfolders follow
      else { const f = cleanFolder(m.folder);
        for (const n of (Array.isArray(m.names) ? m.names : []).slice(0, 2000).map(x => path.basename(String(x)))) { if (f) db.mediaFolders[n] = f; else delete db.mediaFolders[n]; } }
      save(); return json(res, 200, { folders: db.mediaFolders });
    }
    if (p === '/api/import/propresenter-media' && req.method === 'POST') { // ⇪ ProPresenter: the media bins → Fundaluri, on folders
      if (!checkLeader(req)) return json(res, 401, { error: 'Doar liderul poate importa din ProPresenter' });
      const dirs = configFolders(DATA_DIR);
      if (!dirs.length) return json(res, 404, { error: 'Nu găsesc ProPresenter pe acest calculator. Pune o copie a folderului lui în Documente/Betleem/import-propresenter.' });
      const lists = readMediaConfig(dirs);
      if (!lists.length) return json(res, 404, { error: 'ProPresenter de aici nu are liste de media (Playlists/Media).' });
      importProMedia(lists);
      return json(res, 200, { ...ppMedia });
    }
    if ((p === '/api/media/trash' || p === '/api/media/restore') && req.method === 'POST') {   // a background to the bin (Coș), and back
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      const name = path.basename(String(JSON.parse(await body(req, 10_000)).name || ''));
      const BIN = path.join(DATA_DIR, 'cos'); fs.mkdirSync(BIN, { recursive: true });
      const [from, to] = p.endsWith('trash') ? [MEDIA_DIR, BIN] : [BIN, MEDIA_DIR];
      if (!name || !fs.existsSync(path.join(from, name))) return json(res, 404, { error: 'Fișierul nu există' });
      fs.renameSync(path.join(from, name), path.join(to, name));
      db.removedBg = (db.removedBg || []).filter(x => x !== name);                     // a deleted built-in one must not come back with the next start
      if (p.endsWith('trash')) db.removedBg.push(name);
      save();
      if (p.endsWith('trash') && live.background === name) { live.background = ''; broadcast(); }
      return json(res, 200, { ok: true, name });
    }
    if (p === '/api/rehearsal/sync') {                                       // 🎧 the next services' tracks, now (leader)
      if (!checkLeader(req)) return json(res, 403, { error: 'Doar liderul' });
      if (req.method === 'GET') return json(res, 200, { auto: !!db.security?.repAuto, busy: repBusy, last: repLast, songs: upcomingSongIds().filter(id => db.songs.find(s => s.id === id)?.stems?.length).length });
      rehearsalSync('acum').catch(e => logError('repetitii', e));
      return json(res, 200, { started: true, songs: upcomingSongIds().filter(id => db.songs.find(s => s.id === id)?.stems?.length).length });
    }
    // 🎧 Repetițiile mele: the song's tracks, compressed, to Reverb online (src/rehearsal.js)
    if (p === '/api/rehearsal' || p.startsWith('/api/rehearsal/')) {
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      const done = await rehearsal.handle(req, res, p, { json, readJson: async r => JSON.parse(await body(r, 20_000) || '{}') });
      if (done !== false) return;
    }
    if (p === '/api/media' && req.method === 'POST') {      // upload background (raw body, ?name=)
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      const name = path.basename(url.searchParams.get('name') || '').replace(/[^\w.\- ]/g, '_');
      if (!name || !MEDIA_EXT.includes(path.extname(name).toLowerCase())) return json(res, 400, { error: 'Tip de fișier nepermis (doar imagini, video sau audio)' });
      const buf = await body(req, 500 * 1024 * 1024, true);
      if (/\.viu$/i.test(name)) {                       // ✨ a live background preset: small JSON only; the screens showing it redraw at once
        let o = null; try { o = buf.length <= 16384 ? JSON.parse(buf.toString('utf8')) : null; } catch {}
        if (!o || typeof o !== 'object' || Array.isArray(o)) return json(res, 400, { error: 'Preset nevalid' });
        fs.writeFileSync(path.join(MEDIA_DIR, name), JSON.stringify(o)); live.viuRev = Date.now(); broadcast();
        return json(res, 200, { ok: true, name });
      }
      fs.writeFileSync(path.join(MEDIA_DIR, name), buf);
      return json(res, 200, { ok: true, name });
    }
    if (p === '/api/bibles' && req.method === 'GET') return json(res, 200, bibleList());
    if (p === '/api/peers' && req.method === 'GET') return json(res, 200, peerList());
    if (p === '/api/tv' && req.method === 'GET') {            // 📺 the short TV address, and (?find=1) the TVs on the network
      if (req.viaDoor || !checkPin(req)) return json(res, 403, { error: 'Doar pe rețeaua bisericii, cu PIN' });
      const find = new URL(req.url, 'http://x').searchParams.get('find') === '1';
      return json(res, 200, { short: tvShort(), port80: tv80, ...(find ? { tvs: await findTvs().catch(() => []) } : {}) });
    }
    // ⇩ the backgrounds of another Betleem on the church network (the main computer): only the missing ones are copied here
    if (p === '/api/media/pull') {
      if (req.method === 'GET') return json(res, 200, { ...mediaPull });
      if (req.viaDoor || !checkPin(req)) return json(res, 403, { error: 'Doar pe calculatorul bisericii, cu PIN' });
      const m = JSON.parse(await body(req, 2000) || '{}');
      const peer = peerList().find(x => x.url === m.url);   // only a Betleem seen on the network
      if (!peer) return json(res, 400, { error: 'Nu mai văd acel calculator în rețea' });
      if (!mediaPull.running) pullMedia(peer);
      return json(res, 200, { ...mediaPull });
    }
    // 🎚 the tracks of the program open on another Reverb of the network → the songs here (files, mix, sections, tempo, key)
    if (p === '/api/tracks/pull') {
      if (req.method === 'GET') return json(res, 200, { ...trackPull });
      if (req.viaDoor || !checkPin(req)) return json(res, 403, { error: 'Doar pe calculatorul bisericii, cu PIN' });
      const m = JSON.parse(await body(req, 2000) || '{}'), u = String(m.url || '');
      let peer = peerList().find(x => x.url === u);
      if (!peer && /^http:\/\/(10\.|127\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.)[\d.]+:\d{2,5}$/.test(u)) {   // typed by hand: an address of the local network that answers as Reverb
        const h = await fetch(u + '/api/hello', { signal: AbortSignal.timeout(4000) }).then(r => r.json()).catch(() => null);
        if (h?.app === 'betleem') peer = { name: String(h.name || u.replace('http://', '')).slice(0, 60), url: u };
      }
      if (!peer) return json(res, 400, { error: 'Nu văd acel calculator în rețea. E Reverb deschis pe el?' });
      if (!trackPull.running) pullTracks(peer);
      return json(res, 200, { ...trackPull });
    }
    if (p === '/api/update' && req.method === 'GET') return json(res, 200, { ...updater.state, repo: UPDATE_REPO, auto: UPDATES });
    if (p === '/api/update' && req.method === 'POST') {       // "Caută acum"
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      await updater.fromGithub(); return json(res, 200, updater.state);
    }
    if (p === '/api/update/restart' && req.method === 'POST') {   // „↻ Repornește acum” on the pill
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      if (!UPDATES || !updater.state.ready) return json(res, 409, { error: 'Nu e nicio versiune nouă de pornit' });
      if (mdPlaying()) return json(res, 409, { error: 'Oprește întâi track-urile' });
      return json(res, 200, { ok: await restartForUpdate() });
    }
    if (p === '/api/update/manifest' && req.method === 'GET') { const pk = updater.packageForPeers(); return pk ? json(res, 200, pk.manifest) : json(res, 404, { error: 'nu am' }); }
    if (p === '/api/update/package' && req.method === 'GET') {  // signed: the other computer checks it before using it
      const pk = updater.packageForPeers(); if (!pk || !fs.existsSync(pk.file)) return json(res, 404, { error: 'nu am' });
      res.writeHead(200, { 'content-type': 'application/gzip' }); return fs.createReadStream(pk.file).pipe(res);
    }
    if (p === '/api/send' && req.method === 'POST') return handleSend(req, res, url);
    if (p === '/api/tunnel' && req.method === 'GET') return json(res, 200, tunnelState());
    if (p === '/api/tunnel' && req.method === 'POST') {
      if (!checkLeader(req)) return json(res, 401, { error: 'Doar liderul' });
      const m = JSON.parse(await body(req, 1000) || '{}');
      if (m.install) installCloudflared(); else if (m.on) startTunnel(); else stopTunnel();
      return json(res, 200, tunnelState());
    }
    if (p === '/api/inbox' && req.method === 'GET') {
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      const t = url.searchParams.get('new') === '1' ? (sendToken = crypto.randomBytes(9).toString('base64url')) : sendToken;
      return json(res, 200, { token: t, urls: lanIPs().map(i => `http://${i.address}:${PORT}`), files: inboxList() });
    }
    if (p === '/api/inbox/file' && req.method === 'GET') {    // ?pin= too, so pictures can show in an <img>
      const qp = url.searchParams.get('pin');
      if (!checkPin(req) && !(qp && (safeEq(qp, PIN) || safeEq(qp, LEADER_PIN)))) return json(res, 401, { error: 'PIN greșit' });
      return file(res, INBOX_DIR, inboxName(url.searchParams.get('name')), req);
    }
    if (p === '/api/inbox/take' && req.method === 'POST') {  // to the backgrounds / media folder, or thrown away
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      const m = JSON.parse(await body(req, 10000)), name = inboxName(m.name), src = path.join(INBOX_DIR, name);
      if (!fs.existsSync(src)) return json(res, 404, { error: 'Fișierul nu mai e în Primite' });
      if (m.action === 'delete') { fs.rmSync(src); inboxEvent({}); return json(res, 200, { ok: true }); }
      if (!MEDIA_EXT.includes(path.extname(name).toLowerCase())) return json(res, 400, { error: 'Acest fișier se deschide ca prezentare' });
      const dst = freeName(MEDIA_DIR, name.replace(/ /g, '-'));
      fs.renameSync(src, path.join(MEDIA_DIR, dst)); inboxEvent({});
      return json(res, 200, { ok: true, media: dst });
    }
    if (p === '/api/zones/ollama' && req.method === 'GET') {  // 🖥 Z4: does the local AI (Ollama) of the Assistant answer at its address?
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      const base = String(aiSettings.ollamaUrl || 'http://localhost:11434').replace(/\/+$/, '');
      try {
        const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 2500);
        const r = await fetch(base + '/api/tags', { signal: ctl.signal }); clearTimeout(t);
        const j = await r.json(); return json(res, 200, { ok: true, url: base, models: (j.models || []).map(x => String(x.name)).slice(0, 30) });
      } catch { return json(res, 200, { ok: false, url: base }); }
    }
    if (p === '/api/zones') {                               // 🖥 zonele: citite de oriunde (ca /api/hello), schimbate doar pe acest calculator
      const o = req.headers.origin, cors = { 'access-control-allow-origin': o && lanOrigin(o) ? o : '*', 'access-control-allow-private-network': 'true', vary: 'origin' };
      if (req.method === 'OPTIONS') { res.writeHead(204, { ...cors, 'access-control-allow-methods': 'GET, POST', 'access-control-allow-headers': 'content-type' }); return res.end(); }
      const me = { id: instanceId, name: os.hostname().replace(/\.local$/, '') };
      const all = mergeConnected(zones.list(shownPeers(), { ...me, church: activeChurch()?.name || '', url: `http://${lanIPs()[0]?.address || 'localhost'}:${PORT}`, version: VERSION }), connectedPcs());
      if (req.method === 'GET') { res.writeHead(200, { 'content-type': 'application/json', ...cors }); return res.end(JSON.stringify({ this: { ...zones.state(), ...me }, computers: all, who: zones.who(all) })); }
      if (req.method === 'POST') {
        if (!(TRUST_LOCALHOST && localReq(req)) || (o && !lanOrigin(o))) { res.writeHead(403, { 'content-type': 'application/json', ...cors }); return res.end(JSON.stringify({ error: 'Zonele se aleg pe calculatorul respectiv' })); }
        const r = zones.set(JSON.parse(await body(req, 2000) || '{}'));
        res.writeHead(r.ok ? 200 : 400, { 'content-type': 'application/json', ...cors }); return res.end(JSON.stringify(r));
      }
    }
    if (p === '/api/hello' && req.method === 'GET') {        // "is there a Betleem at this address?" (asked from another computer's page)
      const who = String(url.searchParams.get('join') || '').replace(/[^\p{L}\p{N} ._()-]/gu, '').slice(0, 60);
      // 🔗 „X wants to work on this program”: said once on this computer's own pages, which show the leader PIN to type there
      if (who && !req.viaDoor && Date.now() - joinAsked > 15000) { joinAsked = Date.now(); tellOperators({ type: 'joinAsk', name: who }); }
      res.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': '*' });
      return res.end(JSON.stringify({ app: 'betleem', name: os.hostname().replace(/\.local$/, ''), church: activeChurch()?.name || '' }));
    }
    if (p === '/api/this' && req.method === 'GET') {         // only on this computer: its addresses and PINs, to join from another one
      if (!(TRUST_LOCALHOST && localReq(req))) return json(res, 403, { error: 'Doar pe acest calculator' });
      return json(res, 200, { name: os.hostname().replace(/\.local$/, ''), urls: lanIPs().map(i => `http://${i.address}:${PORT}`), pin: PIN, leaderPin: planOpen(req) ? LEADER_PIN : '', preacherPin: db.preacherPin, publicUrl: db.security?.door && db.security.publicUrl || '' });
    }
    if (p === '/api/preacher/pin' && req.method === 'POST') {   // ↻ a new preacher PIN: the old QR stops working
      if (!checkLeader(req)) return json(res, 401, { error: 'Doar liderul (PIN de lider).' });
      db.preacherPin = newPreacherPin(); save();
      for (const [w, x] of sessions) if (x.role === 'preacher') x.role = 'viewer';
      broadcast(); return json(res, 200, { preacherPin: db.preacherPin });
    }
    if (p === '/api/cal.ics' && req.method === 'GET') {       // 📅 a person's calendar (Apple / Google subscribe): the key is in the query, never in the logged path
      const k = String(url.searchParams.get('k') || ''); let me = null, plan = null, church = null;
      if (k.length >= 20) for (const [cid, pl] of [[activeChurch()?.id, db.plan], ...Object.entries(db.churchData || {}).map(([c, d]) => [c, d?.plan])]) {
        const v = pl?.volunteers?.find(x => x.calKey && safeEq(x.calKey, k)); if (v) { me = v; plan = pl; church = (db.churches || []).find(c => c.id === cid) || activeChurch(); break; }
      }
      if (!me) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8', ...SAFE }); return res.end('Linkul de calendar nu mai e valabil.'); }
      res.writeHead(200, { 'content-type': 'text/calendar; charset=utf-8', 'cache-control': 'no-store', ...SAFE });
      return res.end(calendarFeed(plan, me.id, { church: church?.name || 'Reverb' }));
    }
    if (p === '/api/eu') {                                    // 🙋 a volunteer's own page, by his personal link (no password)
      const t = String(url.searchParams.get('t') || ''); let me = null, plan = null, church = null;
      if (t.length >= 20) for (const [cid, pl] of [[activeChurch()?.id, db.plan], ...Object.entries(db.churchData || {}).map(([k, d]) => [k, d?.plan])]) {
        const v = pl?.volunteers?.find(x => x.token && safeEq(x.token, t)); if (v) { me = v; plan = pl; church = (db.churches || []).find(c => c.id === cid) || activeChurch(); break; }
      }
      if (!me) return json(res, 404, { error: 'Linkul nu mai e valabil. Cere-i liderului unul nou.' });
      plan.meetings ||= []; plan.tasks ||= [];
      const posName = pid => { for (const d of plan.departments) { const p2 = d.positions.find(x => x.id === pid); if (p2) return { pos: p2.name, dept: d.name, color: d.color }; } return { pos: '', dept: '' }; };
      // 📷 photographers: originals (no compression) into the church's photo folder (the NAS), one folder per event
      const photoRoot = db.security?.photoDir || path.join(DATA_DIR, 'poze');
      const eventDir = ev => path.join(photoRoot, String(ev || new Date().toISOString().slice(0, 10)).replace(/[^\w ăâîșțĂÂÎȘȚ.-]/g, '_').trim().slice(0, 80) || 'poze', me.name.replace(/[^\w ăâîșțĂÂÎȘȚ.-]/g, '_'));
      if (req.method === 'POST' && url.searchParams.get('photo')) {
        if (!me.photographer) return json(res, 403, { error: 'Cere-i liderului să te treacă la fotografi.' });
        const dir = eventDir(url.searchParams.get('event')), name = path.basename(String(url.searchParams.get('photo'))).replace(/[^\w ăâîșțĂÂÎȘȚ().-]/g, '_').slice(-120);
        if (!/\.(jpe?g|png|heic|heif|dng|cr2|cr3|nef|arw|raf|tiff?|webp|mp4|mov)$/i.test(name)) return json(res, 400, { error: 'Doar poze și video' });
        fs.mkdirSync(dir, { recursive: true });
        const to = path.join(dir, name), tmp = to + '.part'; let size = 0;
        try {
          await new Promise((ok, bad) => { const out = fs.createWriteStream(tmp);
            req.on('data', c => { size += c.length; if (size > 2 * 1024 ** 3) { req.destroy(); bad(new Error('Prea mare')); } });
            req.pipe(out); out.on('finish', ok); out.on('error', bad); req.on('error', bad); });
        } catch (e) { try { fs.rmSync(tmp, { force: true }); } catch {} return json(res, 400, { error: e.message }); }
        fs.renameSync(tmp, to);
        return json(res, 200, { ok: true });
      }
      const preaches = (sv, key) => /predic|pastor|vorbitor|mesaj/i.test(posName(key.split('#')[0]).pos) && sv.assignments[key]?.volunteer === me.id;
      if (req.method === 'POST' && url.searchParams.get('upload')) {   // 📎 the preacher puts his own presentation for the sermon (until the last minute)
        const sv = plan.services.find(x => x.id === url.searchParams.get('service'));
        if (!sv || !Object.keys(sv.assignments).some(k => preaches(sv, k))) return json(res, 403, { error: 'Poți pune prezentarea doar pentru predica ta.' });
        const name = inboxName(url.searchParams.get('upload'));
        if (!name || !INBOX_EXT.includes(path.extname(name).toLowerCase())) return json(res, 400, { error: 'Pot primi PowerPoint, Keynote, PDF, poze și video.' });
        const final = freeName(INBOX_DIR, name), tmp = path.join(INBOX_DIR, '.' + final + '.part'); let size = 0;
        try {
          await new Promise((ok, bad) => { const out = fs.createWriteStream(tmp);
            req.on('data', c => { size += c.length; if (size > 800 * 1024 * 1024) { req.destroy(); bad(new Error('Fișierul e prea mare')); } });
            req.pipe(out); out.on('finish', ok); out.on('error', bad); req.on('error', bad); });
        } catch (e) { try { fs.rmSync(tmp, { force: true }); } catch {} return json(res, 400, { error: e.message }); }
        fs.renameSync(tmp, path.join(INBOX_DIR, final));
        const it = sv.items.find(x => x.kind === 'sermon');
        if (it) { it.incoming = { file: final, from: me.name, at: new Date().toISOString() }; if (db.service.planId === sv.id) planToLive(); }
        save(); broadcast(); inboxEvent({ added: final, via: 'predicator · ' + me.name });
        return json(res, 200, { ok: true, name: final });
      }
      if (req.method === 'POST') {
        const m = JSON.parse(await body(req, 20_000) || '{}');
        if (m.action === 'answer') {                          // ✓ I'll be there / ✕ I can't
          const sv = plan.services.find(x => x.id === m.service), a = sv?.assignments[m.key];
          if (!a || a.volunteer !== me.id) return json(res, 400, { error: 'Nu mai ești pus aici.' });
          // after „Pot” a „Nu pot” is a request the leader approves (the same rule as Reverb online)
          a.status = m.status === 'declined' ? (['confirmed', 'leave'].includes(a.status) ? 'leave' : 'declined') : 'confirmed'; a.answeredAt = new Date().toISOString();
        } else if (m.action === 'away') {                     // the days I can't serve, and how often I can
          me.away = [...new Set((m.away || []).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x)))].sort().slice(0, 120);
          if (m.maxPerMonth !== undefined) me.maxPerMonth = Math.min(8, Math.max(0, Math.round(Number(m.maxPerMonth) || 0)));
        } else if (m.action === 'photoHave') {                // which photos are already there (an interrupted upload goes on from where it stopped)
          if (!me.photographer) return json(res, 403, { error: 'Nu ești la fotografi' });
          const dir = eventDir(m.event), have = [];
          for (const f of (m.files || []).slice(0, 3000)) { try { if (fs.statSync(path.join(dir, path.basename(String(f.name)))).size === Number(f.size)) have.push(f.name); } catch {} }
          return json(res, 200, { have });
        } else if (m.action === 'journal') {                 // 📓 my day, only for me
          plan.journal ||= {}; const day = /^\d{4}-\d{2}-\d{2}$/.test(m.day) ? m.day : new Date().toISOString().slice(0, 10);
          const list = plan.journal[me.id] ||= []; const e = list.find(x => x.day === day);
          const text = String(m.text || '').slice(0, 4000); if (e) e.text = text; else list.unshift({ day, text });
          plan.journal[me.id] = list.filter(x => x.text.trim()).sort((a, b) => b.day.localeCompare(a.day)).slice(0, 400);
        } else if (m.action === 'journalSummary') {          // ✦ a short look back: the week against the year's goals (asked only by him)
          const week = (plan.journal?.[me.id] || []).filter(x => Date.now() - new Date(x.day) < 8 * 864e5);
          const goals = (plan.goals || []).map(g => `${g.text}: ${g.done}/${g.target} ${g.unit}`).join('\n') || 'fără obiective scrise';
          if (!week.length) return json(res, 200, { summary: 'Scrie întâi câteva zile în jurnal.' });
          try {
            const summary = await askAI({ ...aiSettings, provider: 'ollama' }, 'Ești un mentor creștin cald și scurt. Răspunzi în română, în maxim 8 rânduri: ce a mers bine săptămâna asta, cât s-a apropiat de obiective (estimează un procent), unde s-a abătut, și un pas concret pentru săptămâna viitoare. Fără predici lungi.',
              `Obiectivele anului:\n${goals}\n\nJurnalul ultimei săptămâni:\n${week.map(x => x.day + ': ' + x.text).join('\n')}`);
            return json(res, 200, { summary });
          } catch (e) { return json(res, 200, { summary: 'Asistentul nu e pornit acum (' + e.message + ').' }); }
        } else if (m.action === 'task') {                     // ☐ / ☑ one of my tasks
          const tk = plan.tasks.find(x => x.id === m.task && x.who === me.id); if (!tk) return json(res, 400, { error: 'Sarcina nu e a ta.' });
          tk.done = !!m.done; tk.doneAt = tk.done ? new Date().toISOString() : '';
        } else if (m.action === 'calendar') {                 // 📅 my calendar link: made or stopped by me (a key of its own)
          if (m.on) { if (!me.calKey) { me.calKey = newToken(); delete me.calHash; } } else { delete me.calKey; delete me.calHash; }   // 📱 29 dec.: the fingerprint of a link made on a phone goes too
        } else return json(res, 400, { error: 'Nu înțeleg' });
        save(); broadcast();
        const msg = JSON.stringify({ type: 'planChanged' }); for (const ws of wss.clients) if (ws.readyState === 1 && sessions.get(ws)?.role === 'leader') ws.send(msg);
      }
      const now = Date.now() - 6 * 3600_000, name = id => plan.volunteers.find(v => v.id === id)?.name || '';
      const serve = plan.services.filter(x => new Date(x.date).getTime() >= now).flatMap(sv => Object.entries(sv.assignments).filter(([, a]) => a.volunteer === me.id)
        .map(([key, a]) => ({ service: sv.id, key, date: sv.date, title: sv.title, status: a.status, ...posName(key.split('#')[0]) }))).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 20);
      const myDepts = new Set(plan.departments.filter(d => d.positions.some(p2 => me.positions.includes(p2.id))).map(d => d.id));
      const myServices = new Set(plan.services.filter(sv => Object.values(sv.assignments).some(a => a.volunteer === me.id)).map(sv => sv.id));
      const messages = (plan.messages || []).filter(m => Date.now() - new Date(m.at) < 30 * 864e5 && (m.to === 'all' || (m.to === 'dept' && myDepts.has(m.ref)) || (m.to === 'service' && myServices.has(m.ref)))).slice(0, 5)
        .map(({ text, from, at }) => ({ text, from, at }));
      for (const x of serve) { const sv = plan.services.find(y => y.id === x.service); x.preach = preaches(sv, x.key); if (x.preach) x.incoming = sv.items.find(i => i.kind === 'sermon')?.incoming?.file || ''; }
      return json(res, 200, { calKey: me.calKey || '', calBase: db.security?.door && db.security.publicUrl ? db.security.publicUrl : '', name: me.name, church: church?.name || '', away: me.away || [], maxPerMonth: me.maxPerMonth || 0, leader: !!me.leader, photographer: !!me.photographer, serve, messages,
        journal: me.leader ? (plan.journal?.[me.id] || []).slice(0, 14) : [], goals: me.leader ? (plan.goals || []).map(({ text, target, done, unit }) => ({ text, target, done, unit })) : [],
        tasks: plan.tasks.filter(tk => tk.who === me.id).sort((a, b) => (a.done - b.done) || (a.due || '9').localeCompare(b.due || '9')).slice(0, 40),
        meetings: me.leader ? plan.meetings.filter(mt => new Date(mt.date).getTime() >= now).slice(0, 3).map(mt => ({ ...mt,
          tasks: plan.tasks.filter(tk => tk.meeting === mt.id).map(tk => ({ text: tk.text, who: name(tk.who), due: tk.due, done: tk.done })) })) : [] });
    }
    // 📦 give Betleem (with the song library) to the churches around: personal links made by the leader on this Mac
    // 🔗 9 Dec 2026 („un singur clic și gata”): a computer next to a linked one joins the church without keys or sites.
    //   the new one (B): POST /api/link/start {url}  → asks the linked one, then waits for its answer and links itself
    //   the linked one (A): POST /api/link/ask {name, nonce} ← B · a person presses „Permite” (POST /api/link/answer)
    //                        GET /api/link/take?nonce=  ← B takes the key once (made by Reverb online for B only)
    // The key never shows on a screen. Only on the church network (never through the door), at most 3 asks at a time.
    if (p === '/api/link/ask' && req.method === 'POST') {
      if (req.viaDoor) return json(res, 403, { error: 'Doar pe rețeaua bisericii.' });
      if (!reverb.status().linked) return json(res, 409, { error: 'Acest calculator nu e legat de Reverb online.' });
      const m = JSON.parse(await body(req, 2000) || '{}'), nonce = String(m.nonce || '');
      if (!/^[a-f0-9]{48}$/.test(nonce)) return json(res, 400, { error: 'Cerere greșită' });
      for (const [k, x] of linkAsks) if (Date.now() - x.at > 5 * 60e3) linkAsks.delete(k);
      if (linkAsks.size >= 3) return json(res, 429, { error: 'Sunt deja cereri care așteaptă.' });
      const id = crypto.randomUUID(), name = String(m.name || 'Alt calculator').replace(/[^\p{L}\p{N} ._'-]/gu, '').slice(0, 60) || 'Alt calculator';
      linkAsks.set(nonce, { id, name, at: Date.now() });
      tellOperators({ type: 'linkAsk', id, name, church: activeChurch()?.name || '' });
      return json(res, 200, { ok: true, church: activeChurch()?.name || '' });
    }
    if (p === '/api/link/answer' && req.method === 'POST') {
      if (req.viaDoor || !checkLeader(req)) return json(res, 403, { error: 'Doar liderul, pe calculatorul bisericii.' });
      const m = JSON.parse(await body(req, 2000) || '{}'), hit = [...linkAsks.entries()].find(([, x]) => x.id === m.id);
      if (!hit) return json(res, 404, { error: 'Cererea a expirat. Apasă din nou „Leagă” pe celălalt calculator.' });
      const [, x] = hit;
      if (!m.ok) { x.refused = true; return json(res, 200, { ok: true }); }
      try { const r = await reverb.call('mintExtra', { name: x.name }); x.key = r.key; x.at = Date.now(); }
      catch (e) { return json(res, 502, { error: e.message }); }
      return json(res, 200, { ok: true });
    }
    if (p === '/api/link/take' && req.method === 'GET') {
      if (req.viaDoor) return json(res, 403, { error: 'Doar pe rețeaua bisericii.' });
      const nonce = new URL(req.url, 'http://x').searchParams.get('nonce') || '', x = linkAsks.get(nonce);
      if (!x) return json(res, 404, { gone: true });
      if (x.refused) { linkAsks.delete(nonce); return json(res, 200, { refused: true }); }
      if (!x.key) return json(res, 200, { waiting: true });
      linkAsks.delete(nonce); return json(res, 200, { key: x.key, church: activeChurch()?.name || '' });
    }
    if (p === '/api/link/start') {
      if (req.viaDoor || !checkLeader(req)) return json(res, 403, { error: 'Doar liderul, pe acest calculator.' });
      if (req.method === 'GET') return json(res, 200, linkStart);
      const m = JSON.parse(await body(req, 2000) || '{}'), peer = peerList().find(x => x.url === m.url);
      if (!peer) return json(res, 404, { error: 'Nu mai văd acel calculator în rețea.' });
      if (reverb.status().linked) return json(res, 409, { error: 'Acest calculator e deja legat de biserică.' });
      const nonce = crypto.randomBytes(24).toString('hex');
      try {
        const r = await fetch(peer.url + '/api/link/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(8000),
          body: JSON.stringify({ name: os.hostname().replace(/\.local$/, ''), nonce }) });
        const j = await r.json().catch(() => ({})); if (!r.ok) return json(res, r.status, { error: j.error || 'N-a mers' });
        Object.assign(linkStart, { state: 'waiting', from: peer.name, church: j.church || '', error: '', at: Date.now() });
      } catch { return json(res, 502, { error: 'Nu pot vorbi cu ' + peer.name + '. E pe același Wi-Fi?' }); }
      (async () => {                                         // wait for „Permite” (at most 5 minutes), then link with the key
        for (let k = 0; k < 150 && linkStart.state === 'waiting'; k++) {
          await new Promise(ok => setTimeout(ok, 2000));
          try {
            const j = await fetch(peer.url + '/api/link/take?nonce=' + nonce, { signal: AbortSignal.timeout(5000) }).then(r => r.json());
            if (j.refused || j.gone) { linkStart.state = 'refused'; break; }
            if (j.key) {
              await reverb.link(j.key, activeChurch().id); setTimeout(mediaSyncNow, 20e3).unref?.();
              Object.assign(linkStart, { state: 'done', church: j.church || linkStart.church }); break;
            }
          } catch {}
        }
        if (linkStart.state === 'waiting') linkStart.state = 'timeout';
        tellOperators({ type: 'linkState', link: { ...linkStart } });   // (not „state”: that word is the whole snapshot for the pages)
      })();
      return json(res, 200, linkStart);
    }
    if (p === '/api/pulse' && req.method === 'GET') {       // 💬 the short feedback after a program, gathered (no names), for „Ordinea de zi”: leaders only
      if (!checkLeader(req)) return json(res, 403, { error: 'Doar liderii văd răspunsurile adunate.' });
      const on = planProfile(db.plan).on.includes('puls'), R = on ? reverbOf(activeChurch().id) : null, got = R ? R.pulse() : null;
      return json(res, 200, { on, linked: !!R, list: got?.list || [], error: got?.error || '' });
    }
    if (p === '/api/agenda-feedback' && req.method === 'GET') {   // 📋 the rounds of „Feedback după program”, gathered (no names), for „Ordinea de zi”: leaders, on the church network
      if (!checkLeader(req) || req.viaDoor) return json(res, 403, { error: 'Feedbackul adunat îl văd doar liderii, în rețeaua bisericii.' });
      const prof = planProfile(db.plan).on; if (!prof.includes('ordinea')) return json(res, 200, { on: false, linked: false, error: '', rounds: [] });
      const now = new Date(), local = prof.includes('feedback') ? fbLoad().map(r => FB.summaryOf(r, now)) : [], seen = new Set(local.map(r => r.id));
      const R = reverbOf(activeChurch().id), got = R ? await R.feedbackRounds() : null;
      return json(res, 200, { on: true, linked: !!R, error: got?.error || '', rounds: [...local, ...(got?.list || []).filter(r => r && !seen.has(r.id))] });
    }
    if (p === '/api/reverb') {                              // 🔗 Reverb online: link this computer (leader, on the church network)
      if (req.viaDoor || !checkLeader(req)) return json(res, 403, { error: 'Doar liderul, pe calculatorul bisericii.' });
      if (req.method === 'POST') {
        const m = JSON.parse(await body(req, 2000) || '{}');
        const here = activeChurch().id, R = reverbFor(here), lite = R !== reverb, pics = () => { if (!lite) setTimeout(mediaSyncNow, 20e3).unref?.(); };   // 🖼 the pictures soon after linking (the computer's own church only)
        if ((m.makeCode || m.adminLink || m.off || typeof m.ownLook === 'boolean') && !planOpen(req)) return json(res, 401, { error: 'Planificarea e încuiată pe acest calculator: deschide-o întâi cu codul.', locked: true });
        if (m.off) { R.unlink(); if (lite) { reverbMore.delete(here); try { fs.rmSync(reverbMoreFile(here)); } catch {} } return json(res, 200, reverbView()); }
        // 🔑 a short code instead of the long key: made here for another coordinator's computer, or typed here to link this one
        if (m.makeCode) { try { return json(res, 200, await R.makeCode()); } catch (e) { return json(res, 400, { error: e.message }); } }
        // 📷 23 Dec 2026: a QR on this screen (the coordinator scans it with the phone and agrees there), and a warning before
        //   this computer is tied to a church other than the one whose data it holds. sure: the person read it and said yes.
        const host = os.hostname().replace(/\.local$/, '');
        // 🏠 29 Dec 2026: the church is not in Reverb online yet → this computer opens it itself and shows the coordinator's QR.
        //   The link is given to this page only (to be drawn as a QR); it is not kept, not logged, not sent to the operators.
        //   Only from the Reverb app on this very computer (not from a phone or another computer on the Wi-Fi that opened this page):
        //   the owner does not want volunteers to open churches (29 Dec 2026).
        if ((m.open || m.adminLink) && !localReq(req)) return json(res, 403, { error: 'Asta se face doar din aplicația Reverb, la calculatorul bisericii.' });
        if (m.open) { if (R.status().linked) return json(res, 400, { error: 'Calculatorul acesta e deja legat la Reverb online.' });
          try { const o = m.open === true ? {} : m.open, c = activeChurch();
            const opened = await R.openChurch({ name: String(o.name || c.name || '').slice(0, 80), city: String(o.city ?? c.city ?? '').slice(0, 80), admin: String(o.admin || '').slice(0, 80), device: host, local: here });
            pics(); return json(res, 200, { ...reverbView(), opened }); }
          catch (e) { return json(res, 400, { error: e.message }); } }
        if (m.adminLink) { try { return json(res, 200, { ...reverbView(), opened: await R.adminLink(m.adminLink === 'lost') }); } catch (e) { return json(res, 400, { error: e.message }); } }
        if (typeof m.ownLook === 'boolean') { R.ownLook(m.ownLook); R.syncNow(true).catch(() => {}); return json(res, 200, reverbView()); }   // 🖥
        if (m.pair === true) { const who = String(m.name || '').replace(/\s+/g, ' ').trim().slice(0, 40);   // the person who asks: „Ana · MacBook”, so the coordinator knows whose computer it is
          return json(res, 200, R.pairStart({ local: here, name: who ? `${who} · ${host}`.slice(0, 60) : host, guard: linkGuard })); }
        if (m.pair === false) { R.pairStop(); return json(res, 200, reverbView()); }
        // 🚪 the church's fixed code (6 characters): a request to its coordinators; the computer is linked when one of them agrees
        if (m.church) { try { return json(res, 200, { asked: await R.pairAsk(m.church) }); } catch (e) { return json(res, 400, { error: e.message }); } }
        if (m.pairYes) { await R.pairYes(); if (R.status().pair?.state === 'done') pics(); return json(res, 200, reverbView()); }
        if (m.code) { try { const r = await R.codeLink(m.code, here, host, { guard: linkGuard, sure: m.sure === true });
            if (r.ask) return json(res, 200, { ask: r.ask });
            if (!r.linked) return json(res, 400, { error: 'Codul nu e bun sau a expirat. Cere unul nou.' });
            pics(); return json(res, 200, reverbView()); }
          catch (e) { return json(res, 400, { error: e.message }); } }
        if (m.key) { const k = String(m.key).trim(); if (!/^[A-Za-z0-9_-]{24,80}$/.test(k)) return json(res, 400, { error: 'Cheia nu arată bine. Copiaz-o din nou din Reverb online.' });
          await R.link(k, here); pics(); }
        else await R.syncNow(true);
      }
      return json(res, 200, { ...reverbView(), ...(localReq(req) ? { atPc: true } : {}) });   // atPc: this page is the app on the computer itself
    }
    if (p === '/api/shares') {                              // the leader, on this computer: the links and the package
      if (req.viaDoor || !checkLeader(req)) return json(res, 403, { error: 'Doar liderul, pe calculatorul bisericii.' });
      if (req.method === 'POST') {
        const m = JSON.parse(await body(req, 5000) || '{}');
        if (m.new) {
          const days = Math.min(90, Math.max(1, Number(m.days) || 14));
          db.shares.push({ id: crypto.randomUUID().slice(0, 8), name: String(m.name || 'Lider').trim().slice(0, 60) || 'Lider',
            token: crypto.randomBytes(18).toString('base64url'), created: new Date().toISOString(), expires: new Date(Date.now() + days * 864e5).toISOString(), downloads: 0 });
          if (!pkg.building && pkgStale()) buildPackage();
        }
        if (m.off) db.shares = db.shares.filter(x => x.id !== m.off);
        if (m.build) buildPackage();
        if (m.buildSite) buildPackage(true);
        save();
      }
      const bases = [...lanIPs().map(i => `http://${i.address}:${PORT}`), ...(db.security.door && db.security.publicUrl ? [db.security.publicUrl] : [])];
      return json(res, 200, { package: pkgInfo(), site: siteInfo(), door: !!(db.security.door && db.security.publicUrl), bases,
        shares: db.shares.filter(x => Date.parse(x.expires) > Date.now()).map(x => ({ ...x })) });
    }
    if (p === '/api/descarca' || p === '/api/descarca/Reverb.dmg' || p === '/api/descarca/Betleem-Mac.zip') {   // the leader who got a link (church Wi-Fi, Tailscale or the 🔒 door)
      const ip = who(req);
      if (locked(ip)) return json(res, 429, { error: 'Prea multe încercări. Mai încearcă peste câteva minute.' });
      const sh = shareOf(url.searchParams.get('t'));
      if (!sh) { wrongPin(ip); return json(res, 404, { error: 'Linkul nu mai e valabil. Cere unul nou celui care ți l-a trimis.' }); }
      if (p === '/api/descarca') return json(res, 200, { name: sh.name, expires: sh.expires, church: activeChurch()?.name || 'Reverb', ...pkgInfo() });
      if (!pkg.ready || !fs.existsSync(PKG_FILE)) { if (!pkg.building) buildPackage(); return json(res, 503, { error: 'Pachetul se pregătește. Încearcă din nou peste un minut.' }); }
      sh.downloads = (sh.downloads || 0) + 1; save();
      const st = fs.statSync(PKG_FILE);
      res.writeHead(200, { 'content-type': 'application/x-apple-diskimage', 'content-length': st.size, 'content-disposition': 'attachment; filename="Reverb.dmg"', 'cache-control': 'no-store' });
      return fs.createReadStream(PKG_FILE).pipe(res);
    }
    if (p === '/api/security') {                            // 🔒 the leader, on this computer only
      if (req.viaDoor || !checkLeader(req)) return json(res, 403, { error: 'Doar liderul, pe calculatorul bisericii.' });
      if (req.method === 'POST') {
        const m = JSON.parse(await body(req, 5000) || '{}');
        if ('door' in m) db.security.door = !!m.door;
        if (typeof m.publicUrl === 'string') { const u = m.publicUrl.trim().replace(/\/+$/, ''); if (u && !/^https:\/\/[\w.-]+$/.test(u)) return json(res, 400, { error: 'Adresa trebuie să fie de forma https://nume.ts.net' }); db.security.publicUrl = u; }
        if (typeof m.backupDir === 'string') db.security.backupDir = m.backupDir.trim().slice(0, 300);
        if (typeof m.photoDir === 'string') db.security.photoDir = m.photoDir.trim().slice(0, 300);
        if (typeof m.tracksDir === 'string') db.security.tracksDir = m.tracksDir.trim().slice(0, 300);   // 📚 the tracks folder on the NAS
        if (typeof m.libraryDir === 'string') db.security.libraryDir = m.libraryDir.trim().slice(0, 300); // 📚 the song library + backgrounds, shared on the NAS
        if (typeof m.libraryReadOnly === 'boolean') db.security.libraryReadOnly = m.libraryReadOnly;
        if (m.libraryNow) syncNasLibrary();
        if (typeof m.exportTo === 'string' && m.exportTo.trim()) exportForChurches(m.exportTo.trim().slice(0, 300), Array.isArray(m.folders) ? m.folders.map(String) : []);
        if (typeof m.repAuto === 'boolean') db.security.repAuto = m.repAuto;    // 🎧 send the next services' tracks for rehearsal, at night
        if (m.backupNow) backup();
        if ('door' in m || 'publicUrl' in m) { keepAlive(); doorPing.fails = 0; setTimeout(doorWatch, 5000).unref?.(); }   // 🩺 checked at once
        save();
      }
      let log = [];
      try { log = fs.readFileSync(ACCESS_LOG, 'utf8').trim().split('\n').slice(-12).reverse(); } catch {}
      return json(res, 200, { ...db.security, nasLib: { ...nasLib }, doorPort: DOOR_PORT, doorOpen: !!db.security.door && sendServer.listening, doorCheck: { ok: doorPing.ok, at: doorPing.at, error: doorPing.error, fails: doorPing.fails, msg: doorPing.msg, tailscale: TAILSCALE.some(f => fs.existsSync(f)), awake: awakeId != null }, log });
    }
    if (p === '/api/next' && req.method === 'GET') {          // the QR at the office: the next program, read only, no PIN, no personal data
      const now = Date.now() - 3 * 3600_000, list = (db.plan?.services || []).filter(x => new Date(x.date).getTime() >= now).sort((a, b) => a.date.localeCompare(b.date));
      const s = list.find(x => x.status === 'published') || list[0];
      const church = activeChurch();
      if (!s) return json(res, 200, { church: church?.name || '', service: null });
      return json(res, 200, { church: church?.name || '', logo: church?.logo || '', service: { title: s.title, date: s.date, draft: s.status !== 'published',
        items: s.items.map(it => ({ kind: it.kind, minutes: it.minutes || 0, key: it.kind === 'song' ? it.key || '' : '', leader: it.leader || '',
          title: it.kind === 'song' ? db.songs.find(x => x.id === it.songId)?.title || it.title || '' : it.title || '' })) } });
    }
    if (p === '/api/bible' && req.method === 'GET') {        // one chapter: ?v=vdc&b=42&c=3
      const b = bible(url.searchParams.get('v')); if (!b) return json(res, 404, { error: 'Traducerea nu există' });
      const bk = Number(url.searchParams.get('b')), ch = Number(url.searchParams.get('c')) || 1, book = b.books[bk];
      if (!book) return json(res, 404, { error: 'Cartea nu există' });
      return json(res, 200, { book: bk, name: bookName(bk, b.lang), chapters: book.length, chapter: Math.min(ch, book.length), verses: book[Math.min(ch, book.length) - 1] || [] });
    }
    if (p === '/api/bible/search' && req.method === 'GET') {  // words: ?v=vdc&q=pastorul meu
      const b = bible(url.searchParams.get('v')), q = String(url.searchParams.get('q') || '');
      if (!b || q.trim().length < 3) return json(res, 200, []);
      const f = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const words = f(q).split(/\s+/).filter(Boolean), hits = [];
      for (const [bi, book] of b.books.entries()) for (const [ci, ch] of book.entries()) for (const [vi, v] of ch.entries()) {
        const t = f(v); if (words.every(w => t.includes(w))) { hits.push({ book: bi, chapter: ci + 1, verse: vi + 1, text: v, ref: formatRef({ book: bi, chapter: ci + 1, from: vi + 1 }, b.lang) }); if (hits.length >= 60) return json(res, 200, hits); }
      }
      return json(res, 200, hits);
    }
    if (p === '/api/bibles' && req.method === 'POST') {       // a version the church has the right to use, converted in the browser
      if (!checkLeader(req)) return json(res, 401, { error: 'Doar liderul poate adăuga traduceri' });
      const b = JSON.parse(await body(req, 30 * 1024 * 1024));
      const id = String(b.short || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12);
      const ok = id && Array.isArray(b.books) && b.books.length === 66 && b.books.every(bk => Array.isArray(bk) && bk.every(ch => Array.isArray(ch) && ch.every(v => typeof v === 'string')));
      if (!ok) return json(res, 400, { error: 'Fișierul nu are toate cele 66 de cărți ale Bibliei' });
      if (fs.existsSync(path.join(BIBLE_DIRS[0], id + '.json'))) return json(res, 400, { error: 'Prescurtarea ' + b.short + ' e deja folosită' });
      fs.mkdirSync(BIBLE_DIRS[1], { recursive: true });
      fs.writeFileSync(path.join(BIBLE_DIRS[1], id + '.json'), JSON.stringify({ id, name: String(b.name || b.short).slice(0, 80), short: String(b.short).slice(0, 12), lang: b.lang === 'en' ? 'en' : b.lang === 'ro' ? 'ro' : String(b.lang || 'ro').slice(0, 5), books: b.books }));
      bibleCache.delete(id);
      return json(res, 200, { ok: true, id });
    }
    if (p === '/api/convert' && req.method === 'POST') {    // PowerPoint / Keynote → PDF (the pages are drawn in the browser)
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      const name = path.basename(url.searchParams.get('name') || '').replace(/[^\w.\- ]/g, '_');
      if (!SHOW_EXT.includes(path.extname(name).toLowerCase())) return json(res, 400, { error: 'Tip de fișier nepermis' });
      const native = (process.platform === 'darwin' && (fs.existsSync('/Applications/Keynote.app') || fs.existsSync('/Applications/Microsoft PowerPoint.app'))) || process.platform === 'win32';
      const apps = { keynote: fs.existsSync('/Applications/Keynote.app'), powerpoint: fs.existsSync('/Applications/Microsoft PowerPoint.app') };
      if (!findOffice() && !native) return json(res, 200, { office: false, apps, error: 'Pe acest calculator nu am găsit Keynote sau Microsoft PowerPoint (în Aplicații), deci nu pot copia prezentarea exact.' });
      const buf = await body(req, 300 * 1024 * 1024, true);
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'betleem-show-')), src = path.join(dir, name);
      fs.writeFileSync(src, buf);
      try {
        const report = await prepareShow(src).catch(e => ({ warnings: [e.message], fonts: {} }));
        lastEngine = '';
        const pdf = await toPdf(src);
        if (pdf) {
          report.engine = lastEngine; report.pages = pdfPageCount(fs.readFileSync(pdf));
          if (report.visible && report.pages !== report.visible) report.warnings.push(`Am primit ${report.pages} pagini, dar prezentarea are ${report.visible} slide-uri vizibile. Verifică-le înainte de duminică.`);
          if (report.engine === 'LibreOffice') report.warnings.push('Desenată de LibreOffice (nu e Keynote / PowerPoint pe acest calculator): umbrele și efectele pot diferi puțin.');
          res.setHeader('x-betleem-report', Buffer.from(JSON.stringify(report)).toString('base64url'));
        }
        if (!pdf) {
          // macOS refused: Betleem may not control Keynote / PowerPoint yet (Privacy & Security → Automation)
          const denied = /-1743|not authori[sz]ed|nu este autorizat|not allowed/i.test(lastNativeError);
          return json(res, 200, { office: false, denied, apps, detail: String(lastNativeError || '').slice(-240), error: denied
            ? 'macOS nu-i dă voie lui Reverb să deschidă Keynote / PowerPoint. Deschide Setări sistem → Confidențialitate și securitate → Automatizare → Reverb (pe unele calculatoare apare ca Betleem) și bifează Keynote și Microsoft PowerPoint, apoi importă din nou. Până atunci, slide-urile sunt desenate de Reverb și pot arăta altfel decât în PowerPoint.'
            : 'Nu am putut deschide prezentarea cu Keynote / PowerPoint, așa că slide-urile sunt desenate de Reverb și pot arăta altfel decât în PowerPoint.' });
        }
        res.writeHead(200, { 'content-type': 'application/pdf' }); const data = fs.readFileSync(pdf);
        if (pdf.includes(path.sep + 'conversie' + path.sep)) fs.rmSync(pdf, { force: true });
        return res.end(data);
      } catch (e) { logError('convert', e); return json(res, 200, { office: true, error: 'Conversia a eșuat: ' + e.message }); }
      finally { fs.rmSync(dir, { recursive: true, force: true }); }
    }
    if (p.startsWith('/media/')) return file(res, MEDIA_DIR, decodeURIComponent(p.slice(7)), req);
    if (p === '/api/plan/year/churches' && req.method === 'GET') {   // which church the plan belongs to: the one whose name matches, else a new one
      if (!checkLeader(req)) return json(res, 401, { error: 'Doar liderul (PIN de lider).' });
      const match = churchByName(url.searchParams.get('name'));
      return json(res, 200, { churches: db.churches.map(c => ({ id: c.id, name: c.name, active: c.id === db.activeChurch })), suggested: match?.id || '' });
    }
    if (p === '/api/plan/year' && req.method === 'POST') {    // 📅 the pastor's year plan document → that church's plan (and, if wanted, its vision and logo)
      if (!checkLeader(req)) return json(res, 401, { error: 'Doar liderul (PIN de lider).' });
      const m = JSON.parse(await body(req, 400_000) || '{}');
      const r = putYearPlan(m); if (r.error) return json(res, 400, r);
      return json(res, 200, r);
    }
    if (p === '/api/displays') {                                 // 🖥 the monitors by name, and which one shows the projector / the stage
      if (req.viaDoor || !checkPin(req)) return json(res, 403, { error: 'Doar pe calculatorul bisericii' });
      if (req.method === 'POST') {
        const m = JSON.parse(await body(req, 2000) || '{}');
        if (m.wireless && EL) {                                // 📡 AirPlay / Miracast: the computer's own "add a display" settings
          const u = process.platform === 'darwin' ? 'x-apple.systempreferences:com.apple.Displays-Settings.extension' : process.platform === 'win32' ? 'ms-settings:display' : '';
          if (u) EL.shell.openExternal(u).catch(() => {});
        }
        if (m.extra && EL) {                                    // 🖥 an extra screen on a monitor (or ✕ off)
          const sid = String(m.extra), d = EL.screen.getAllDisplays().find(z => z.id === Number(m.id));
          db.screenOn ||= {};
          if (d) db.screenOn[sid] = { id: d.id, name: d.label || '' }; else delete db.screenOn[sid];
          save(); openExtra(sid); broadcast();
          return json(res, 200, { inApp: true, displays: displaysInfo() });
        }
        if (m.kind === 'stage' && m.id === 'off') {                // ✕ „Nu folosesc ecranul de scenă”
          db.stageOff = true; db.screenPick.stage = null; save();
          const w = outWins.stage; if (w && !w.isDestroyed()) { if (w._old && !w._old.isDestroyed()) w._old.destroy(); w.destroy(); }
          broadcast();
        } else if (['main', 'stage'].includes(m.kind) && m.fix) { if (outWins[m.kind] && !outWins[m.kind].isDestroyed()) placeOut(m.kind); }   // 🔧 put it back over its whole monitor
        else if (['main', 'stage'].includes(m.kind)) { if (m.kind === 'stage') db.stageOff = false; await pickDisplay(m.kind, m.id); broadcast(); }
      }
      return json(res, 200, { inApp: !!EL, displays: displaysInfo() });
    }
    if (p === '/api/brand') {                                    // 🎨 the church's own layer: Documents/Betleem/personalizare.json
      const F = path.join(DATA_DIR, 'personalizare.json'); let b = {}; try { b = JSON.parse(fs.readFileSync(F, 'utf8')); } catch {}
      if (req.method === 'POST') {
        if (req.viaDoor || !checkLeader(req)) return json(res, 403, { error: 'Doar liderul.' });
        const m = JSON.parse(await body(req, 5000) || '{}');
        b = { accent: /^#[0-9a-f]{6}$/i.test(m.accent || '') ? m.accent : '', off: (Array.isArray(m.off) ? m.off : []).filter(x => ['md', 'lumini', 'lideri', 'asistent', 'voluntari'].includes(x)) };
        fs.writeFileSync(F, JSON.stringify(b, null, 1)); broadcast();
      }
      return json(res, 200, b);
    }
    if (p === '/api/ghid' && req.method === 'GET') return json(res, 200, guideVoices());          // 🎧 the voices for the guide
    if (p === '/api/pads' && req.method === 'GET') return json(res, 200, audioIn(PAD_DIR));            // 🎹 the church's recorded pads
    if (p.startsWith('/pads/')) return file(res, PAD_DIR, path.basename(decodeURIComponent(p.slice(6))), req);
    if (p === '/api/tracks/link' && req.method === 'POST') {                                       // 🔗 the one tracks folder → the songs
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      try { const q = JSON.parse((await body(req, 2000)) || '{}'); const r = await linkTrackFolder({ all: !!q.all }); save(); broadcast(); return json(res, 200, r); }
      catch (e) { return json(res, 500, { error: 'Nu am putut citi folderele de track-uri: ' + e.message }); }
    }
    if (p.startsWith('/ghid/')) return file(res, GHID_DIR, path.basename(decodeURIComponent(p.slice(6))), req);
    if (p.startsWith('/userfonts/')) return file(res, FONTS_DIR, path.basename(decodeURIComponent(p.slice(11))), req);
    if (p === '/api/fonts' && req.method === 'POST') {
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      const m = JSON.parse(await body(req, 10000));
      return json(res, 200, await ensureFonts(Array.isArray(m.families) ? m.families : []));
    }
    if (p === '/' ) return redirect(res, '/live.html');
    if (p === '/api/import/propresenter-config' && req.method === 'POST') {   // ⇪ ProPresenter: comenzi, mesaje, timere, playlist-uri
      if (!checkLeader(req)) return json(res, 401, { error: 'Doar liderul poate importa din ProPresenter' });
      const dirs = configFolders(DATA_DIR);
      if (!dirs.length) return json(res, 404, { error: 'Nu găsesc ProPresenter pe acest calculator. Pune o copie a folderului lui în Documente/Betleem/import-propresenter.' });
      const want = JSON.parse(await body(req, 1000) || '{}'), c = readConfig(dirs);
      if (want.only === 'stage') { c.macros = []; c.messages = []; c.timers = []; c.playlists = []; }   // 🧩 only the stage layouts
      return json(res, 200, importProConfig(c));
    }
    if (p === '/api/program/link-songs' && req.method === 'POST') {          // 🔗 the songs written only as titles → the library / the internet
      if (!checkLeader(req)) return json(res, 403, { error: 'Doar liderul poate schimba programul' });
      const r = await linkProgramSongs({ web: url.searchParams.get('web') === '1' });
      return json(res, 200, { ...r, report: songsReport(r) });
    }
    if (p === '/api/check' && req.method === 'GET') { if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' }); return json(res, 200, projectionCheck()); }
    if (p === '/api/ccli-report' && req.method === 'GET') {  // 📄 CCLI: every song sung in a period, how many times and when (CSV for the licence report)
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      const days = Math.min(730, Math.max(7, Number(url.searchParams.get('days')) || 182)), from = Date.now() - days * 86400e3, now = Date.now();
      const use = new Map();
      for (const svc of db.plan?.services || []) { const t = Date.parse(svc.date); if (!(t >= from && t <= now)) continue;
        for (const it of svc.items || []) if (it.kind === 'song' && it.songId) { const u = use.get(it.songId) || []; u.push(svc.date.slice(0, 10)); use.set(it.songId, u); } }
      const fromDay = new Date(from).toISOString().slice(0, 10);   // + what was shown on the hall screen (db.shown), the same day counted once
      for (const [id, days] of Object.entries(db.shown || {})) for (const dy of days) if (dy >= fromDay) { const u = use.get(id) || []; if (!u.includes(dy)) u.push(dy); use.set(id, u); }
      const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
      const rows = [...use].map(([id, dates]) => { const sg = db.songs.find(x => x.id === id) || {}; return [sg.title || '?', sg.author || '', sg.ccli || '', new Set(dates).size, [...new Set(dates)].sort().join(' ')]; })
        .sort((a, b) => b[3] - a[3] || a[0].localeCompare(b[0], 'ro'));
      const csv = '\ufeff' + [['Titlu', 'Autor', 'Nr. CCLI', 'De câte ori', 'Când'], ...rows].map(r => r.map(q).join(',')).join('\r\n');
      res.writeHead(200, { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="raport-ccli-${new Date().toISOString().slice(0, 10)}.csv"` });
      return res.end(csv);
    }
    if (p === '/api/pptx-text' && req.method === 'POST') {    // 📝 the words and notes of a PowerPoint (for „Text editabil” / „Doar textul”)
      if (!checkPin(req)) return json(res, 401, { error: 'PIN greșit' });
      const chunks = []; let n = 0; for await (const c of req) { n += c.length; if (n > 300e6) return json(res, 413, { error: 'Fișier prea mare' }); chunks.push(c); }
      try { return json(res, 200, pptxText(Buffer.concat(chunks))); } catch (e) { return json(res, 400, { error: e.message }); }
    }
    if (p === '/ecran.html') return file(res, PUBLIC, 'main.html', req);
    // 📺 9 Dec 2026 („mi-e greu să scriu cu telecomanda tot linkul”): the TV's browser needs only <ip>/tv. A page with big
    // buttons (the remote's arrows + OK): Sala, then every other screen; the choice is kept on the TV, so the next time
    // it goes there by itself after 4 seconds.
    if (p.toLowerCase() === '/tv' || p.toLowerCase() === '/tv/') {
      const list = [{ name: 'Sala (versuri)', url: '/main.html' }, { name: 'Scena (muzicieni)', url: '/stage.html' },
        ...(db.screens || []).filter(x => x.kind !== 'stream').map(x => ({ name: x.name, url: '/ecran.html?s=' + encodeURIComponent(x.id) }))];
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      return res.end(tvPage(list, activeChurch()?.name || 'Reverb'));
    }      // 🖥 another screen (hol, stream): the hall page with ?s=<id>
    if (p === '/control.html') trialPageOpened();             // ↩ a version on trial: the control page must start
    return file(res, PUBLIC, p.slice(1), req);
  } catch (e) {
    if (!(e instanceof SyntaxError)) logError('cerere ' + p, e);
    try { return json(res, 400, { error: e.message }); } catch {}
  }
}

// 🎧 the church's guide voices ("Chorus", "Verse 2", "1"…): Documents/Betleem/ghid. A ghid-voci.zip put in
// Documents/Betleem is unpacked there once. They stay on this computer (they may be licensed): never in updates.
const GHID_DIR = path.join(DATA_DIR, 'ghid');
function guideVoices() {
  const zip = path.join(DATA_DIR, 'ghid-voci.zip');
  if (fs.existsSync(zip) && !fs.existsSync(GHID_DIR)) {
    try {
      fs.mkdirSync(GHID_DIR, { recursive: true });
      execFileSync(process.platform === 'win32' ? 'tar' : 'unzip', process.platform === 'win32' ? ['-xf', zip, '-C', GHID_DIR] : ['-q', '-j', '-o', zip, '-d', GHID_DIR], { timeout: 60000 });
      for (const f of fs.readdirSync(GHID_DIR, { recursive: true })) {      // folders inside the zip: bring the sounds up
        const full = path.join(GHID_DIR, String(f));
        if (fs.statSync(full).isFile() && path.dirname(full) !== GHID_DIR) fs.renameSync(full, path.join(GHID_DIR, path.basename(full)));
      }
    } catch (e) { logError('vocile de ghid', e); }
  }
  try { return fs.readdirSync(GHID_DIR).filter(f => /\.(wav|mp3|m4a|aif|aiff|ogg|flac)$/i.test(f) && !f.startsWith('.')).sort(); } catch { return []; }
}
// 🎹 recorded pads (one file per key) and 🔗 the one place for all tracks: Documents/Betleem/trackuri/<song title>/<stem>.wav
const PAD_DIR = path.join(DATA_DIR, 'pad'), TRACKS_DIR = path.join(DATA_DIR, 'trackuri');
fs.mkdirSync(PAD_DIR, { recursive: true }); fs.mkdirSync(TRACKS_DIR, { recursive: true });
const audioIn = dir => { try { return fs.readdirSync(dir).filter(f => /\.(wav|mp3|m4a|aif|aiff|ogg|flac)$/i.test(f) && !f.startsWith('.')).sort(); } catch { return []; } };
/**
 * 📚 MD&TRACK etapa 9: the tracks library. Folders in Documents/Betleem/trackuri and, if set (🔒 Securitate), in the
 * tracks folder on the NAS are indexed in trackuri.json (incremental: unchanged files are not opened again), matched to
 * the songs (title, then BPM / key), and become the song's stems. Local folders are linked at once; NAS folders are
 * copied to this computer (in the background, never blocking) for the songs of the program, so Sunday does not depend on
 * the NAS. Folders that match only half-surely are listed, not linked.
 */
const LIB_FILE = path.join(DATA_DIR, 'trackuri.json');
const libJob = { running: false, done: 0, total: 0, errors: [] };
const libSay = text => { const msg = JSON.stringify({ type: 'toast', text }); for (const c of wss.clients) if (c.readyState === 1) c.send(msg); };
function libScan() {
  let prev = {}; try { prev = JSON.parse(fs.readFileSync(LIB_FILE, 'utf8')); } catch {}
  const roots = [{ id: 'local', dir: TRACKS_DIR }, ...(db.security?.tracksDir ? [{ id: 'nas', dir: db.security.tracksDir }] : [])];
  return new Promise((ok, bad) => {
    const w = new Worker(new URL('./tracklib-scan.js', import.meta.url), { workerData: { roots, prev } });
    const to = setTimeout(() => { w.terminate(); bad(new Error('NAS-ul nu răspunde (60 s)')); }, 60_000);
    w.once('message', r => { clearTimeout(to); ok(r); w.terminate(); }); w.once('error', e => { clearTimeout(to); bad(e); });
  });
}
const libRootDir = id => id === 'nas' ? db.security?.tracksDir : TRACKS_DIR;
const stemName = (song, f) => ('trk-' + libFold(song.title).replace(/ /g, '-').slice(0, 30) + '-' + f).replace(/[^\w.\-]/g, '_');
function stemsFor(song, folder) {
  const list = folder.files.slice(0, 24).map(f => { const name = stemName(song, f.name), old = song.stems?.find(x => x.file === name);
    return old || { file: name, name: f.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 30), vol: 1, muted: false, pan: 0, isNew: true }; });
  // a pack with separate stems and a mix „Instrumental + Guide + Click”: the mix comes in muted (a key change would
  // transpose the guide inside it); a mix the owner already had keeps what he chose
  const sep = list.some(instrStem);
  return list.map(({ isNew, ...x }) => isNew && sep && guideMix(x) ? { ...x, muted: true } : x);
}
/** the separate stems of a song lying in the media folder (from its pack) and not used by it: trk-<song>-…, stem-<id>-…
 *  A longer song title with the same start (lumina-lumii / lumina-lumii-revers) keeps its own files. */
function altStems(song) {
  const fold = t => 'trk-' + libFold(t).replace(/ /g, '-').slice(0, 30).replace(/[^\w.\-]/g, '_') + '-';
  const mine = fold(song.title), byId = 'stem-' + String(song.id).slice(0, 8) + '-';
  const longer = db.songs.filter(x => x.id !== song.id).map(x => fold(x.title)).filter(q => q.length > mine.length && q.startsWith(mine));
  const used = new Set((song.stems || []).map(x => x.file));
  let files = []; try { files = fs.readdirSync(MEDIA_DIR); } catch {}
  return files.filter(f => /\.(wav|mp3|m4a|aac|ogg|flac|aif+)$/i.test(f) && !used.has(f) && ((f.startsWith(mine) && !longer.some(q => f.startsWith(q))) || f.startsWith(byId)))
    .map(f => ({ file: f, name: f.slice(f.startsWith(byId) ? byId.length : mine.length).replace(/\.[a-z0-9]+$/i, '').replace(/_+/g, ' ').trim().slice(0, 30) }))
    .filter(x => !guideMix(x)).slice(0, 24);
}
/** copy the NAS files of these songs to this computer (missing or changed only), one by one, in the background */
async function libCopy(list) {
  if (libJob.running) return; libJob.running = true; libJob.done = 0; libJob.errors = [];
  const work = [];
  for (const { song, folder } of list) for (const f of folder.files.slice(0, 24)) {
    const from = path.join(libRootDir(folder.root), folder.rel, f.name), to = path.join(MEDIA_DIR, stemName(song, f.name));
    let st = null; try { st = fs.statSync(to); } catch {}
    if (!st || st.size !== f.size) work.push({ from, to });
  }
  libJob.total = work.length;
  try {
    for (const w of work) {
      try { await fs.promises.copyFile(w.from, w.to + '.part'); await fs.promises.rename(w.to + '.part', w.to); }
      catch (e) { libJob.errors.push(path.basename(w.from) + ': ' + e.message); try { fs.unlinkSync(w.to + '.part'); } catch {} }
      libJob.done++;
      if (libJob.done % 8 === 0 && libJob.done < libJob.total) libSay(`📚 Copiez track-urile de pe NAS: ${libJob.done} din ${libJob.total}`);
    }
    let n = 0;
    for (const { song, folder } of list) { const stems = stemsFor(song, folder).filter(x => fs.existsSync(path.join(MEDIA_DIR, x.file))); if (stems.length) { song.stems = stems; n++; } }
    if (n) { save(); broadcast(); }
    libSay(libJob.errors.length ? `📚 Track-uri copiate, dar ${libJob.errors.length} n-au mers (${libJob.errors[0]})` : `📚 Gata: track-urile pentru ${n} ${n === 1 ? 'cântare sunt' : 'cântări sunt'} pe acest calculator`);
  } finally { libJob.running = false; }
}
/** scan + match + link local folders; NAS folders: copy those of the program (all = every matched one) */
async function linkTrackFolder({ all = false } = {}) {
  const idx = await libScan(), linked = [], unsure = [], unknown = [], fromNas = [];
  const inProgram = new Set(db.setlist.filter(x => x.kind === 'song').map(x => x.songId));
  for (const folder of idx.folders) {
    const m = libMatch(folder, db.songs);
    folder.match = m ? { id: m.song.id, title: m.song.title, score: m.score, why: m.why } : null;
    if (!m) { unknown.push(folder.name); continue; }
    if (m.score < 0.7) { unsure.push(`${folder.name} → ${m.song.title}? (${Math.round(m.score * 100)}%)`); continue; }
    if (folder.root === 'local') {
      for (const f of folder.files.slice(0, 24)) {
        const to = path.join(MEDIA_DIR, stemName(m.song, f.name)), from = path.join(TRACKS_DIR, folder.rel, f.name);
        if (!fs.existsSync(to)) { try { fs.linkSync(from, to); } catch { try { fs.copyFileSync(from, to); } catch {} } }
      }
      m.song.stems = stemsFor(m.song, folder); linked.push(m.song.title);
    } else if (all || inProgram.has(m.song.id)) {
      const here = folder.files.slice(0, 24).every(f => { try { return fs.statSync(path.join(MEDIA_DIR, stemName(m.song, f.name))).size === f.size; } catch { return false; } });
      if (here) { m.song.stems = stemsFor(m.song, folder); linked.push(m.song.title); } else fromNas.push({ song: m.song, folder });   // already copied: nothing to wait for
    }
  }
  try { fs.writeFileSync(LIB_FILE, JSON.stringify(idx)); } catch {}
  if (fromNas.length) libCopy(fromNas);                     // in the background; a toast says when it is done
  const nas = idx.folders.filter(f => f.root === 'nas').length;
  return { linked, unsure, unknown, copying: fromNas.map(x => x.song.title), stats: idx.stats, nas, nasMissing: idx.stats.missing.includes('nas') };
}
const guesses = new Map();                     // address → { n, until }: slows down anyone trying PINs one after another
const who = req => String((req.viaDoor && req.headers['x-forwarded-for']?.split(',')[0].trim()) || req.socket?.remoteAddress || '?');
function locked(addr) { const g = guesses.get(addr); return !!g && g.until > Date.now(); }
function wrongPin(addr) {
  const g = guesses.get(addr) || { n: 0, until: 0 }; g.n++;
  if (g.n >= 5) g.until = Date.now() + Math.min(3600_000, 60_000 * 2 ** (g.n - 5));   // 1 min, 2, 4… max 1 h
  guesses.set(addr, g); if (guesses.size > 5000) guesses.clear();
}
function pinCheck(req, ok) {
  const addr = who(req), given = req.headers['x-pin'];
  if (given && locked(addr)) return false;
  if (ok(given)) { guesses.delete(addr); return true; }
  if (given) wrongPin(addr);
  return false;
}
// 💬 the rounds of „Feedback după program”: their own file, never in the plan and never sent anywhere
const FB_FILE = path.join(DATA_DIR, 'feedback.json');
let fbDb = null;
function fbLoad() { if (!fbDb) { try { fbDb = JSON.parse(fs.readFileSync(FB_FILE, 'utf8')); } catch { fbDb = []; } if (!Array.isArray(fbDb)) fbDb = []; } return fbDb; }
function fbSave() { const tmp = FB_FILE + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(fbDb, null, 2)); fs.renameSync(tmp, FB_FILE); }
function checkLeader(req) { return !LEADER_PIN || (TRUST_LOCALHOST && localReq(req)) || openLan(req) || (!req.viaDoor && pinCheck(req, x => safeEq(x, LEADER_PIN))); }
function checkPin(req) { return !PIN || (TRUST_LOCALHOST && localReq(req)) || openLan(req) || (!req.viaDoor && pinCheck(req, x => safeEq(x, PIN) || safeEq(x, LEADER_PIN))); }
function safeEq(a, b) {
  const x = Buffer.from(String(a ?? '')), y = Buffer.from(String(b ?? ''));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
function clamp(n, lo, hi) { return Math.min(hi, Math.max(lo, Number.isFinite(n) ? n : lo)); }
function pick(o, keys) { const r = {}; for (const k of keys) if (o && k in o) r[k] = o[k]; return r; }
const SAFE = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-frame-options': 'SAMEORIGIN' };   // links carry personal tokens: never leak them
function send(res, code, data, type) { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-cache', ...SAFE }); res.end(data); }
function json(res, code, o) { send(res, code, JSON.stringify(o), 'application/json; charset=utf-8'); }
function redirect(res, to) { res.writeHead(302, { location: to }); res.end(); }
function body(req, limit, raw = false) {
  return new Promise((ok, bad) => {
    const chunks = []; let size = 0;
    req.on('data', c => { size += c.length; if (size > limit) { bad(new Error('Prea mare')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => ok(raw ? Buffer.concat(chunks) : Buffer.concat(chunks).toString('utf8')));
    req.on('error', bad);
  });
}
function file(res, dir, rel, req) {
  const full = path.resolve(dir, rel);
  if (!full.startsWith(dir + path.sep) || !fs.existsSync(full) || !fs.statSync(full).isFile()) return send(res, 404, 'Not found', 'text/plain');
  const type = TYPES[path.extname(full).toLowerCase()] || 'application/octet-stream';
  const { size } = fs.statSync(full);
  const range = req.headers.range?.match(/bytes=(\d*)-(\d*)/);   // video backgrounds need range requests
  if (range) {
    const start = Number(range[1] || 0), end = range[2] ? Number(range[2]) : size - 1;
    res.writeHead(206, { ...SAFE, 'content-type': type, 'content-range': `bytes ${start}-${end}/${size}`, 'accept-ranges': 'bytes', 'content-length': end - start + 1 });
    return fs.createReadStream(full, { start, end }).pipe(res);
  }
  res.writeHead(200, { ...SAFE, 'content-type': type, 'content-length': size, 'accept-ranges': 'bytes', ...(/\.(html|js|css)$/.test(full) ? { 'cache-control': 'no-cache' } : {}) });
  fs.createReadStream(full).pipe(res);
}

// Resolves when listening, rejects (e.g. EADDRINUSE) instead of crashing the desktop app.
export const ready = new Promise((ok, bad) => { server.once('listening', ok); server.once('error', bad); });
ready.catch(() => {});
// ---- 🔒 Security: the public door, daily backups, access log -------------------------------------------------
// The app itself stays on the church network. From the internet there is only the tiny server on 127.0.0.1 that
// already receives files from phones (sendServer, below). When the leader opens "the door", that same server also
// answers the volunteers' pages listed here, and NOTHING else (control, planning, PINs, screens, media, WebSocket).
// A tunnel (Tailscale Funnel: a fixed https address) brings internet requests to it. No router ports are opened.
db.security ||= { door: false, publicUrl: '', backupDir: '' };
const DOOR_PORT = PORT + 1;                          // = SEND_PORT
const DOOR_PAGES = new Set(['/descarca.html', '/eu.html', '/live.html', '/client.js', '/core/song.js', '/fit.js', '/glass.js', '/glass.css', '/manifest.webmanifest', '/icon.svg']);
const DOOR_API = new Set(['/api/eu', '/api/cal.ics', '/api/next', '/api/descarca', '/api/descarca/Betleem-Mac.zip', '/api/descarca/Reverb.dmg']);
const ACCESS_LOG = path.join(DATA_DIR, 'acces-internet.log');
// 📦 The package for other churches: a copy of THIS Mac's Betleem app (newest code) with the song library inside
// (hub/starter/library.json: only songs, without track paths or Planning Center ids). Never in the public updates:
// it leaves this Mac only through a personal link, which expires and can be cancelled.
// Since 2026-11-25 it is a disk image (Reverb.dmg: drag Reverb into Applications), signed on this Mac (ad hoc), so the
// new church opens it once with System Settings → Privacy & Security → Open Anyway, without any Terminal commands.
// (Later, with an Apple Developer ID, the same step signs + notarizes it and macOS opens it with no question at all.)
db.shares ||= [];
const SHARE_DIR = path.join(DATA_DIR, 'descarca'), PKG_FILE = path.join(SHARE_DIR, 'Reverb.dmg');
try { fs.rmSync(path.join(SHARE_DIR, 'Betleem-Mac.zip'), { force: true }); } catch {}   // the old zip package (before the disk image)
const pkg = { building: false, ready: false, error: '', version: '', songs: 0, size: 0, at: '' };
try { Object.assign(pkg, JSON.parse(fs.readFileSync(path.join(SHARE_DIR, 'pachet.json'), 'utf8')), { building: false }); pkg.ready = pkg.ready && fs.existsSync(PKG_FILE); } catch {}
const shareOf = t => typeof t === 'string' && t.length >= 20 ? db.shares.find(x => safeEq(x.token, t) && Date.parse(x.expires) > Date.now()) : null;
const SHARE_SONG_KEYS = ['id', 'title', 'author', 'key', 'body', 'source', 'createdAt', 'updatedAt', 'ccli', 'chordsSource', 'arrangement', 'bpm', 'tags'];
const pkgStale = () => !pkg.ready || pkg.version !== VERSION || pkg.songs !== db.songs.length;
const pkgInfo = () => ({ ready: pkg.ready, building: pkg.building, error: pkg.error, version: pkg.version, songs: pkg.songs, size: pkg.size, at: pkg.at, stale: pkgStale() });
// 🌐 The app for the site (9 Dec 2026, „aplicația trebuie să fie de sine stătătoare”): the same disk image, but WITHOUT
// any song (no starter library anywhere in it), so it can be public on reverbw.com (GitHub Releases). Another church
// downloads it from there, not from this Mac; the songs go separately, as a file („💾 Cântările într-un fișier”).
const SITE_FILE = path.join(SHARE_DIR, 'site', 'Reverb.dmg');
const site = { building: false, ready: false, error: '', version: '', size: 0, at: '' };
try { Object.assign(site, JSON.parse(fs.readFileSync(path.join(SHARE_DIR, 'site', 'site.json'), 'utf8')), { building: false }); site.ready = site.ready && fs.existsSync(SITE_FILE); } catch {}
const siteInfo = () => ({ ready: site.ready, building: site.building, error: site.error, version: site.version, size: site.size, at: site.at });
// once (and again after a new version, at most weekly), in the quiet hours, on the Mac app: the public app gets made by itself
setInterval(() => { try {
  if (process.platform !== 'darwin' || !process.versions.electron || pkg.building || site.building || !careFreeTime()) return;
  if (!site.ready || (site.version !== VERSION && Date.now() - Date.parse(site.at || 0) > 7 * 864e5)) buildPackage(true);
} catch {} }, 3600e3).unref?.();
function buildPackage(gol = false) {
  const st8 = gol ? site : pkg, OUT = gol ? SITE_FILE : PKG_FILE;
  if (pkg.building || site.building) return;
  const run = (cmd, args) => new Promise((ok, bad) => execFile(cmd, args, { maxBuffer: 1 << 20 }, e => e ? bad(e) : ok()));
  st8.building = true; st8.error = ''; broadcast();
  (async () => {
    // the app bundle this hub runs in: …/Betleem.app/Contents/MacOS/<exe>
    const bundle = path.resolve(process.execPath, '../../..');
    if (process.platform !== 'darwin' || !process.versions.electron || !bundle.endsWith('.app')) throw new Error('Pachetul se face doar din aplicația Reverb de pe Mac.');
    const work = path.join(SHARE_DIR, gol ? 'lucru-site' : 'lucru'), stage = path.join(work, 'Reverb'), app = path.join(stage, 'Reverb.app');
    fs.mkdirSync(stage, { recursive: true });
    fs.rmSync(work, { recursive: true, force: true }); fs.mkdirSync(stage, { recursive: true });
    await run('ditto', [bundle, app]);
    const hubDst = path.join(app, 'Contents/Resources/app/hub');
    fs.rmSync(hubDst, { recursive: true, force: true });             // the newest code (this running hub), not the one from the installer
    fs.cpSync(ROOT, hubDst, { recursive: true, filter: f => !['starter', '.git', 'test'].includes(path.relative(ROOT, f).split(path.sep)[0]) });
    const songs = gol ? [] : db.songs.map(x => Object.fromEntries(SHARE_SONG_KEYS.filter(k => x[k] != null).map(k => [k, x[k]])));
    if (!gol) { fs.mkdirSync(path.join(hubDst, 'starter'), { recursive: true }); fs.writeFileSync(path.join(hubDst, 'starter/library.json'), JSON.stringify({ songs })); }
    else {   // nothing with lyrics may stay in the public app: any song library anywhere in the bundle goes
      const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name);
        if (e.isDirectory() && !e.isSymbolicLink()) { if (e.name === 'starter') fs.rmSync(f, { recursive: true, force: true }); else walk(f); }
        else if (/^library.*\.json$/i.test(e.name)) fs.rmSync(f, { force: true }); } };
      walk(app);
    }
    // the name on the Mac: Reverb (each church still sees its own name inside)
    const plist = path.join(app, 'Contents/Info.plist');
    for (const k of ['CFBundleName', 'CFBundleDisplayName']) await run('plutil', ['-replace', k, '-string', 'Reverb', plist]).catch(() => {});
    await run('xattr', ['-cr', app]).catch(() => {});
    await run('codesign', ['--force', '--deep', '--sign', '-', app]);           // one valid signature for the whole app (ad hoc)
    await run('codesign', ['--verify', '--deep', '--strict', app]);
    fs.symlinkSync('/Applications', path.join(stage, 'Aplicații'));            // drag Reverb here
    const tmp = OUT.replace(/\.dmg$/, '.tmp.dmg'); fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.rmSync(tmp, { force: true });
    await run('hdiutil', ['create', '-volname', 'Reverb', '-srcfolder', stage, '-ov', '-fs', 'HFS+', '-format', 'UDZO', tmp]);
    fs.renameSync(tmp, OUT); fs.rmSync(work, { recursive: true, force: true });
    Object.assign(st8, { ready: true, version: VERSION, size: fs.statSync(OUT).size, at: new Date().toISOString() }, gol ? {} : { songs: songs.length });
  })().catch(e => { st8.error = e.message; logError(gol ? 'aplicația pentru site' : 'pachetul pentru alte biserici', e); })
    .finally(() => { st8.building = false; try { fs.writeFileSync(path.join(SHARE_DIR, gol ? 'site/site.json' : 'pachet.json'), JSON.stringify({ ...st8, building: false })); } catch {} broadcast(); });
}

/** Called by the internet server for anything that isn't the file sending. Returns false if not one of the door's pages. */
// 🩺 The door's watchdog (8 Dec 2026, „nu vreau probleme de conectare”): every 10 minutes, while the door is open, the
// hub calls its own internet address (through Tailscale Funnel, like a phone from home would). Twice wrong in a row →
// it turns the funnel back on by itself (`tailscale funnel --bg <door port>`), and if that does not help, the leader
// sees it in ⚙ Setări → 🔒 and in one message on the control page. The check uses a secret of this run, nothing else.
const doorPing = { token: crypto.randomBytes(16).toString('hex'), fails: 0, ok: null, at: 0, error: '', fixedAt: 0, msg: '' };
const TAILSCALE = ['/Applications/Tailscale.app/Contents/MacOS/Tailscale', '/usr/local/bin/tailscale', '/opt/homebrew/bin/tailscale', '/usr/bin/tailscale'];
// What can break, and what the hub does by itself (8 Dec, „gândește dinainte toate scenariile”):
//  · the funnel was switched off / forgotten after an update of Tailscale  → `tailscale funnel --bg <port>`
//  · Tailscale is stopped (someone pressed Disconnect)                     → `tailscale up`
//  · Tailscale is logged out / its key expired                             → it cannot log in for you: one clear message
//  · the computer was renamed, so the internet address changed             → the new address is taken by itself
//  · the Mac went to sleep                                                  → while the door is open it is kept awake
//  · the Mac restarted (power cut, update)                                  → Reverb opens by itself at login (door open)
//  · a screen window crashed                                                → it reloads by itself (the control one: the app)
//  · the church's internet is down                                          → nothing to repair here; the phones in the
//    church keep working on Wi-Fi, and the door comes back by itself when the internet does (checked every 10 minutes)
const tsCli = () => TAILSCALE.find(f => fs.existsSync(f));
const tsRun = (args, t = 30000) => new Promise(ok => { const c = tsCli(); if (!c) return ok({ err: 'no-cli' }); execFile(c, args, { timeout: t, maxBuffer: 4 << 20 }, (e, out, er) => ok({ err: e ? (er || e.message).trim() : '', out })); });
async function tsState() {
  const r = await tsRun(['status', '--json'], 15000); if (r.err) return { cli: r.err !== 'no-cli', state: r.err === 'no-cli' ? 'none' : 'error', error: r.err.slice(0, 200) };
  try { const j = JSON.parse(r.out); return { cli: true, state: j.BackendState || '', dns: String(j.Self?.DNSName || '').replace(/\.$/, ''), online: !!j.Self?.Online }; } catch { return { cli: true, state: 'error' }; }
}
async function doorWatch() {
  if (!db.security?.door || !db.security.publicUrl) { doorPing.ok = null; doorPing.msg = ''; return; }
  let ok = false, err = '';
  // seen from OUTSIDE when this computer is linked to Reverb online (from inside, Tailscale answers locally and a
  // broken funnel would still look fine); otherwise from here
  let outside = false;
  if (reverb?.status().linked && /\.ts\.net$/i.test(db.security.publicUrl)) {
    try { const r = await reverb.call('doorCheck', { url: db.security.publicUrl, t: doorPing.token }); ok = r.ok === true; outside = true; if (!ok) err = r.error || 'răspunde ' + (r.status || '?'); }
    catch (e) { if (e.offline) err = 'fără internet'; }
  }
  if (!outside && err !== 'fără internet') {
    try { const r = await fetch(db.security.publicUrl + '/api/door-ping?t=' + doorPing.token, { signal: AbortSignal.timeout(15000) }); ok = r.ok && (await r.json()).ok === true; if (!ok) err = 'răspunde ' + r.status; }
    catch (e) { err = e.cause?.code || e.name || e.message; }
  }
  if (err === 'fără internet') { doorPing.msg = 'Biserica nu are internet acum. Telefoanele din biserică merg pe Wi-Fi; ușa revine singură când revine internetul.'; doorPing.ok = false; doorPing.at = Date.now(); return; }
  const was = doorPing.ok; Object.assign(doorPing, { ok, at: Date.now(), error: ok ? '' : err, fails: ok ? 0 : doorPing.fails + 1, msg: ok ? '' : doorPing.msg });
  if (!ok && doorPing.fails === 1) setTimeout(doorWatch, 120e3).unref?.();   // once wrong: look again in 2 minutes, not 10
  if (!ok && doorPing.fails >= 2 && Date.now() - doorPing.fixedAt > 20 * 60e3) {   // repair: at most every 20 minutes
    doorPing.fixedAt = Date.now();
    const ts = await tsState(); let did = '';
    if (ts.state === 'none') doorPing.msg = 'Tailscale nu e instalat pe acest calculator (vezi ⚙ Setări → 🔒).';
    else if (ts.state === 'NeedsLogin' || ts.state === 'NeedsMachineAuth') doorPing.msg = 'Tailscale cere logarea din nou: deschide Tailscale pe acest calculator și apasă Log in. Ca să nu se mai întâmple: în panoul Tailscale, la acest calculator, ⋯ → Disable key expiry.';
    else {
      if (ts.state === 'Stopped') { const u = await tsRun(['up']); did += u.err ? '' : 'tailscale pornit; '; }
      if (ts.dns && !db.security.publicUrl.includes(ts.dns)) { db.security.publicUrl = 'https://' + ts.dns; save(); did += 'adresa nouă ' + db.security.publicUrl + '; '; }   // the computer was renamed
      const f = await tsRun(['funnel', '--bg', String(DOOR_PORT)]); did += f.err ? '' : 'funnel repornit';
      doorPing.msg = f.err ? 'Ușa de acasă nu răspunde și n-am putut-o reporni singur (' + f.err.slice(0, 120) + '). Verifică internetul bisericii și Tailscale.' : '';
      if (did) console.log('🩺 ușa: ' + did);
    }
    setTimeout(doorWatch, 30000).unref?.();              // check again soon after the repair
  }
  if (was !== ok && (ok || doorPing.fails >= 3)) { if (!ok) logError('ușa de acasă', new Error(`${db.security.publicUrl} nu răspunde (${err})`)); broadcast(); }
}
// keep the Mac awake and Reverb starting by itself, only while the door is open (a laptop at home is left alone)
let awakeId = null;
function keepAlive() {
  if (!EL?.powerSaveBlocker) return;
  const on = !!(db.security?.door && db.security.publicUrl);
  try {
    if (on && awakeId == null) awakeId = EL.powerSaveBlocker.start('prevent-app-suspension');
    if (!on && awakeId != null) { EL.powerSaveBlocker.stop(awakeId); awakeId = null; }
    if (on && process.platform === 'darwin' && !EL.app.getLoginItemSettings().openAtLogin) EL.app.setLoginItemSettings({ openAtLogin: true });
  } catch (e) { logError('ține calculatorul treaz', e); }
}
setTimeout(doorWatch, 60e3).unref?.(); setInterval(() => { doorWatch(); keepAlive(); }, 10 * 60e3).unref?.();

function doorHandle(req, res) {
  req.viaDoor = true;
  const u = new URL(req.url, 'http://x'), p = u.pathname, ip = who(req);
  if (p === '/api/door-ping' && doorPing.token && safeEq(u.searchParams.get('t') || '', doorPing.token)) return json(res, 200, { ok: true }), true;   // 🩺 the watchdog's own check
  const okPath = db.security.door && ((req.method === 'GET' && DOOR_PAGES.has(p)) || DOOR_API.has(p))
    && !(p === '/live.html' && u.searchParams.get('v') !== 'next');          // from outside: only the program, not the live screens
  try { fs.appendFileSync(ACCESS_LOG, `${new Date().toISOString()} ${crypto.createHash('sha256').update(ip).digest('hex').slice(0, 8)} ${req.method} ${p}${okPath ? '' : ' BLOCAT'}\n`); } catch {}
  if (!okPath) return false;
  if ((p === '/api/eu' || p === '/api/cal.ics') && locked(ip)) return json(res, 429, { error: 'Prea multe încercări. Mai încearcă peste câteva minute.' });
  res.on('finish', () => { if ((p === '/api/eu' || p === '/api/cal.ics') && res.statusCode === 404) wrongPin(ip); });     // someone guessing personal links
  handle(req, res); return true;
}
/** Every day: a copy of everything (songs, plans, people) in Documents/Betleem/backup (30 days) and, if set, on the NAS. */
function backup() {
  const day = new Date().toISOString().slice(0, 10), src = path.join(DATA_DIR, 'library.json');
  db.security.backupError = '';
  for (const dir of [path.join(DATA_DIR, 'backup'), db.security.backupDir].filter(Boolean)) {
    try {
      fs.mkdirSync(dir, { recursive: true });
      const to = path.join(dir, `betleem-${day}.json`);
      if (fs.existsSync(src)) fs.copyFileSync(src, to);
      const old = fs.readdirSync(dir).filter(f => /^betleem-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().slice(0, -30);
      for (const f of old) fs.rmSync(path.join(dir, f));
      db.security.lastBackup = new Date().toISOString();
    } catch (e) { db.security.backupError = (dir === db.security.backupDir ? 'NAS: ' : '') + e.message; }
  }
}
setTimeout(backup, 20_000).unref?.(); setInterval(backup, 6 * 3600_000).unref?.();
// 📚 the library on the NAS: after the songs were prepared (4 min after start), then every 6 hours; never while tracks play
const nasAuto = () => { try { if (db.security?.libraryDir && !mdPlaying()) syncNasLibrary({ auto: true }); } catch {} };
setTimeout(nasAuto, 240_000).unref?.(); setInterval(nasAuto, 6 * 3600_000).unref?.();

function tvPage(list, church) {
  const h = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  return `<!doctype html><html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Reverb · televizor</title>
<style>body{margin:0;background:#0b0b0c;color:#f5f5f7;font:28px/1.3 -apple-system,Segoe UI,Roboto,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh}
h1{font-size:40px;margin:0 0 8px}p{opacity:.7;margin:0 0 28px;font-size:24px}a{display:block;width:min(720px,86vw);margin:10px 0;padding:22px 28px;border-radius:18px;background:#1c1c20;color:#fff;text-decoration:none;font-weight:600;border:4px solid transparent;outline:none}
a:focus{border-color:#4d7cff;background:#24304f}#go{color:#8fb0ff;min-height:1.4em}</style></head><body>
<h1>${h(church)} · Reverb</h1><p>Alege cu săgețile și apasă OK. Televizorul ține minte alegerea.</p>
${list.map(x => `<a href="${h(x.url)}">${h(x.name)}</a>`).join('')}<p id="go"></p>
<script>
var A=[].slice.call(document.querySelectorAll('a')),k=0,saved=null,t=null;try{saved=localStorage.getItem('rv.tv')}catch(e){}
A.forEach(function(a,i){a.onclick=function(){try{localStorage.setItem('rv.tv',a.getAttribute('href'))}catch(e){}};if(a.getAttribute('href')===saved)k=i});
A[k].focus();
document.onkeydown=function(e){clearInterval(t);document.getElementById('go').textContent='';var c=e.keyCode;
if(c===40||c===39){k=Math.min(A.length-1,k+1);A[k].focus();e.preventDefault()}if(c===38||c===37){k=Math.max(0,k-1);A[k].focus();e.preventDefault()}};
if(saved&&A.some(function(a){return a.getAttribute('href')===saved})){var n=4,g=document.getElementById('go');g.textContent='Merg pe „'+A[k].textContent+'” în '+n+'… (apasă o săgeată ca să alegi altul)';
t=setInterval(function(){n--;if(n<=0){clearInterval(t);location.href=saved}else g.textContent='Merg pe „'+A[k].textContent+'” în '+n+'… (apasă o săgeată ca să alegi altul)'},1000)}
</script></body></html>`;
}
// 📺 the short address: on the Mac app the port 80 is also opened, only to send the TV on to this port (<ip>/tv instead of
// <ip>:4545/tv). macOS lets an app open it; if it is taken or refused, nothing happens (the long address still works).
let tv80 = false;
if (process.versions.electron && process.env.TV80 !== '0' || process.env.TV80 === '1') {
  try {
    const r80 = http.createServer((req, res) => {
      const host = String(req.headers.host || '').replace(/:\d+$/, '') || (lanIPs()[0]?.address ?? 'localhost');
      res.writeHead(302, { location: `http://${host}:${PORT}${req.url === '/' ? '/tv' : req.url}` }); res.end();
    });
    r80.on('error', () => { tv80 = false; });
    r80.listen(80, '0.0.0.0', () => { tv80 = true; });
  } catch {}
}
const tvShort = () => { const ip = lanIPs()[0]?.address; return ip ? (tv80 ? `${ip}/tv` : `${ip}:${PORT}/tv`) : ''; };
// 📺 the TVs on the network (SSDP, the way TVs and Chromecasts say they are there): name, maker, model and what they can
// take (DLNA = photos/films, DIAL = apps like YouTube, Chromecast). Kept in televizoare.json, to see which one can be
// sent the screen by itself. Nothing is sent to them here.
async function findTvs(ms = 3500) {
  const dgram = await import('node:dgram'), sock = dgram.createSocket({ type: 'udp4', reuseAddr: true }), seen = new Map();
  await new Promise(ok => sock.bind(0, ok));
  sock.on('message', (buf, r) => {
    const t = String(buf), loc = (t.match(/^location:\s*(.+)$/im) || [])[1]?.trim(), st = (t.match(/^st:\s*(.+)$/im) || [])[1]?.trim() || '', srv = (t.match(/^server:\s*(.+)$/im) || [])[1]?.trim() || '';
    const x = seen.get(r.address) || { ip: r.address, locs: new Set(), st: new Set(), server: srv };
    if (loc) x.locs.add(loc); if (st) x.st.add(st); seen.set(r.address, x);
  });
  const msg = st => Buffer.from(`M-SEARCH * HTTP/1.1\r\nHOST: 239.255.255.250:1900\r\nMAN: "ssdp:discover"\r\nMX: 2\r\nST: ${st}\r\n\r\n`);
  for (const st of ['ssdp:all', 'urn:dial-multiscreen-org:service:dial:1', 'urn:schemas-upnp-org:device:MediaRenderer:1'])
    for (let k = 0; k < 2; k++) sock.send(msg(st), 1900, '239.255.255.250', () => {});
  await new Promise(ok => setTimeout(ok, ms)); try { sock.close(); } catch {}
  const out = [];
  for (const x of seen.values()) {
    const d = { ip: x.ip, name: '', maker: '', model: '', kinds: [] };
    for (const loc of [...x.locs].slice(0, 3)) {
      try {
        const xml = await fetch(loc, { signal: AbortSignal.timeout(2000) }).then(r => r.text());
        const tag = n => (xml.match(new RegExp(`<${n}>([^<]{0,120})</${n}>`, 'i')) || [])[1] || '';
        d.name ||= tag('friendlyName'); d.maker ||= tag('manufacturer'); d.model ||= tag('modelName');
        if (/MediaRenderer/i.test(xml)) d.kinds.push('DLNA');
      } catch {}
    }
    const all = [...x.st].join(' ') + ' ' + x.server;
    if (/dial/i.test(all)) d.kinds.push('DIAL'); if (/MediaRenderer/i.test(all)) d.kinds.push('DLNA'); if (/cast|chromecast/i.test(all + d.model)) d.kinds.push('Chromecast');
    d.kinds = [...new Set(d.kinds)];
    if (/router|gateway|internetgatewaydevice|nas|printer/i.test(all + d.model) && !d.kinds.length) continue;
    out.push(d);
  }
  try { fs.writeFileSync(path.join(DATA_DIR, 'televizoare.json'), JSON.stringify({ at: new Date().toISOString(), tvs: out }, null, 1)); } catch {}
  return out;
}
server.listen(PORT, '0.0.0.0', () => {
  setTimeout(() => { try { prepLibrary(); } catch {} }, 120_000).unref?.();                       // 🪄 two minutes after start, then once a day
  setInterval(() => { try { prepLibrary(); } catch {} }, 24 * 3600_000).unref?.();
  const ips = Object.values(os.networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal).map(i => i.address);
  console.log('\n  Bethlehem Network Churches — Local Hub\n');
  for (const ip of ['localhost', ...ips]) {
    console.log(`  http://${ip}:${PORT}/control.html   (operator)`);
  }
  console.log(`\n  Ecran principal:  /main.html     Ecran scenă: /stage.html     Telefoane: /live.html`);
  if (liveRestore()) { lastLive = null; broadcast(); }                                    // 🛟 back where we were before a crash
  for (const mac of (db.macros || []).filter(x => x.startup)) startMacro(mac, null);      // ⚡ the commands marked „la pornire”
  // ⏰ the commands with a time of day: checked once a minute, on the minute (a timer, not a busy loop)
  const ranToday = {};
  const tick = () => { for (const mac of dueMacros(db.macros, new Date(), ranToday)) startMacro(mac, null); setTimeout(tick, 60000 - Date.now() % 60000 + 200).unref?.(); };
  setTimeout(tick, 60000 - Date.now() % 60000 + 200).unref?.();
  if (!PIN) console.log('\n  ATENȚIE: nu ai setat PIN. Oricine din rețea poate controla. Pornește cu PIN=1234 npm start\n');
});

// --- Other computers with Betleem on the same network (Wi-Fi, hotspot, cable) ---------------------
// Every Betleem says "I am here" a few times a minute; the others list it, so a second computer
// (tracks in front, lyrics in the back) can join the same program with one click.
const mediaPull = { running: false, from: '', total: 0, done: 0, copied: 0, error: '' };
async function pullMedia(peer) {
  Object.assign(mediaPull, { running: true, from: peer.name, total: 0, done: 0, copied: 0, error: '' });
  const { pipeline } = await import('node:stream/promises'), { Readable } = await import('node:stream');
  const base = peer.url;
  try {
    const list = await fetch(base + '/api/media', { signal: AbortSignal.timeout(10000) }).then(r => r.json());
    const want = (Array.isArray(list) ? list : []).map(f => path.basename(String(f))).filter(f => f && TYPES[path.extname(f).toLowerCase()] && !(db.removedBg || []).includes(f));
    const missing = want.filter(f => !fs.existsSync(path.join(MEDIA_DIR, f)));
    mediaPull.total = missing.length;
    for (const f of missing) {
      const tmp = path.join(MEDIA_DIR, '.' + f + '.part');
      try {
        const r = await fetch(base + '/media/' + encodeURIComponent(f));
        if (!r.ok || !r.body) throw new Error('HTTP ' + r.status);
        await pipeline(Readable.fromWeb(r.body), fs.createWriteStream(tmp));
        fs.renameSync(tmp, path.join(MEDIA_DIR, f)); mediaPull.copied++;
      } catch (e) { fs.rmSync(tmp, { force: true }); mediaPull.error = f + ': ' + e.message; }
      mediaPull.done++;
    }
  } catch (e) { mediaPull.error = 'Nu răspunde ' + peer.name + ' (' + e.message + ')'; }
  mediaPull.running = false; broadcast();
}
// 🎚 the tracks made on another Reverb of the church network (the MD's laptop) → the songs here (src/trackpull.js).
// Read from what that Reverb shows to any page (its open program) and from its /media: it needs no new version there.
const trackPull = { running: false, from: '', total: 0, done: 0, copied: 0, bytes: 0, songs: 0, error: '', report: '' };
function peerState(base) {
  return new Promise((resolve, reject) => {
    let done = false, ws;
    const end = (e, v) => { if (done) return; done = true; clearTimeout(t); try { ws?.close(); } catch {} e ? reject(e) : resolve(v); };
    const t = setTimeout(() => end(new Error('nu răspunde')), 12000);
    try { ws = new WsClient(base.replace(/^http/, 'ws') + '/ws', { maxPayload: 256 * 1024 * 1024 }); } catch (e) { return end(e); }
    ws.on('message', raw => { try { const m = JSON.parse(raw); if (m.type === 'hello' && m.state) end(null, m.state); } catch {} });
    ws.on('error', e => end(e));
  });
}
async function pullTracks(peer) {
  Object.assign(trackPull, { running: true, from: peer.name, total: 0, done: 0, copied: 0, bytes: 0, songs: 0, error: '', report: '' });
  const { pipeline } = await import('node:stream/promises'), { Readable } = await import('node:stream');
  try {
    const st = await peerState(peer.url);
    const { take, missing } = matchTracks(st.setlist, db.songs, db.setlist);
    if (!take.length) throw new Error('în programul deschis acolo nu sunt cântări cu track-uri' + (missing.length ? ' pe care să le am și aici (' + missing.slice(0, 5).join(', ') + ')' : '') + '. Deschide acolo programul cu track-urile.');
    const files = [...new Set(take.flatMap(t => filesOf(t.their)))].filter(f => MEDIA_EXT.includes(path.extname(f).toLowerCase()));
    trackPull.total = files.length;
    for (const f of files) {
      const dst = path.join(MEDIA_DIR, f), tmp = path.join(MEDIA_DIR, '.' + f + '.part');
      try {
        const r = await fetch(peer.url + '/media/' + encodeURIComponent(f));
        if (!r.ok || !r.body) throw new Error('HTTP ' + r.status);
        const size = Number(r.headers.get('content-length')) || 0, old = fs.existsSync(dst) ? fs.statSync(dst).size : -1;
        if (size && size === old) await r.body.cancel();                                  // the same file is already here
        else { await pipeline(Readable.fromWeb(r.body), fs.createWriteStream(tmp)); fs.renameSync(tmp, dst); trackPull.copied++; trackPull.bytes += fs.statSync(dst).size; }
      } catch (e) { fs.rmSync(tmp, { force: true }); trackPull.error = f + ': ' + e.message; }
      trackPull.done++;
    }
    libraryBackup();
    const have = f => fs.existsSync(path.join(MEDIA_DIR, f)), differ = [], kept = []; let lost = 0;
    for (const { their, song } of take) {
      // what was arranged here (ex. the order of the sections from a document) stays, unless the sections there were marked by hand
      const order = followsOrder(db.setlist.filter(it => it.kind === 'song' && it.songId === song.id), their);
      const r = takeTracks(song, their, have, undefined, order); lost += r.lost;
      if (!r.stems && !(song.track && have(song.track))) continue;
      trackPull.songs++; if (!order) kept.push(song.title);
      db.setlist.forEach((it, i) => { if (it.kind !== 'song' || it.songId !== song.id) return;
        takeItem(it, their, order); if (order && their.slideCount && slidesFor(i).length !== their.slideCount) differ.push(song.title); });
    }
    save(); syncLiveToPlan();
    trackPull.report = pullReport({ from: peer.name, songs: trackPull.songs, copied: trackPull.copied, bytes: trackPull.bytes, lost, missing, differ: [...new Set(differ)], kept: [...new Set(kept)] });
    console.log('  🎚 ' + trackPull.report); libSay(trackPull.report);
  } catch (e) { trackPull.error = 'Nu am putut aduce track-urile de la ' + peer.name + ': ' + netHelp(e); logError('track-uri de la ' + peer.name, e); }
  trackPull.running = false; broadcast();
}
const DISCOVERY_PORT = Number(process.env.DISCOVERY_PORT) || 45454, instanceId = crypto.randomUUID();
const linkAsks = new Map(), linkStart = { state: 'off', from: '', church: '', error: '', at: 0 };   // 🔗 the one-click join (/api/link/…)
const peers = new Map();                              // id → { name, church, address, port, seen, test }
// 🧪 A Reverb started outside the installed app (a copy for tests or development: plain node, usually another port) says
// so when it announces itself. The installed app does not list such copies: on 5 Dec 2026 three test copies left open on
// the MD's laptop stood in the list under the laptop's name, and the tracks were brought from one of them.
const DEV_HUB = process.env.DEV_HUB ? process.env.DEV_HUB === '1' : !process.versions.electron;
const shownPeers = () => DEV_HUB ? peers : new Map([...peers].filter(([, p]) => !p.test));
const lanIPs = () => Object.values(os.networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal);

// 🔗 Reverb online ⇄ Planificarea (src/reverb-sync.js): linked once with a key from the web page; only the program travels
// 📎 a presentation the preacher put from Reverb online: brought into 📥 Primite once, next to the sermon ("📎 de la …")
const CLOUD_FILE = /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/prezentari\//;
const cloudBusy = new Set();
async function cloudFiles(churchId) {
  const plan = (activeChurch().id === churchId ? db.plan : db.churchData?.[churchId]?.plan); if (!plan) return;
  for (const sv of plan.services || []) for (const it of sv.items || []) {
    const inc = it.incoming; if (!inc?.url || !CLOUD_FILE.test(inc.url) || inc.got === inc.url || cloudBusy.has(inc.url)) continue;
    cloudBusy.add(inc.url);
    try {
      const r = await fetch(inc.url); if (!r.ok) throw new Error('HTTP ' + r.status);
      const buf = Buffer.from(await r.arrayBuffer()); if (buf.length > 200 * 1024 * 1024) throw new Error('prea mare');
      const name = inboxName(inc.name || decodeURIComponent(inc.url.split('/').pop()).replace(/^[0-9a-f-]{36}-/, '')) || 'prezentare';
      if (!INBOX_EXT.includes(path.extname(name).toLowerCase())) throw new Error('tip nepermis');
      const final = freeName(INBOX_DIR, name); fs.writeFileSync(path.join(INBOX_DIR, final), buf);
      inc.file = final; inc.got = inc.url;
      if (activeChurch().id === churchId && db.service.planId === sv.id) planToLive();
      save(); broadcast(); inboxEvent({ added: final, via: 'predicator · ' + (inc.from || 'Reverb online') });
    } catch (e) { console.log('📎 prezentarea din Reverb online nu a venit:', e.message); }
    finally { cloudBusy.delete(inc.url); }
  }
}
var rehearsal = createRehearsal({
  mediaDir: MEDIA_DIR, tmpDir: path.join(DATA_DIR, 'tmp-repetitii'), fs,
  call: (action, extra) => reverb.call(action, extra),
  songOf: id => db.songs.find(s => s.id === String(id)) || null,
  mapOf: song => rehearsalMap(song),
  sentFile: path.join(DATA_DIR, 'repetitii-trimise.json'),
  save: () => save(),
});
// 🧭 the length of a song's tracks (the longest WAV), read from the file headers once per file and kept in memory
// (not a WAV, or missing: 0 — the timeline then uses the planned minutes)
/** ✂ a stem's clips, kept only when its original file is here (src = a file name in media, never a path) */
function stemClips(x) {
  const k = keepClips(x); if (!k.src) return {};
  const src = path.basename(String(k.src)); return src && fs.existsSync(path.join(MEDIA_DIR, src)) ? { src, clips: k.clips } : {};
}
function stemSecs(song) {
  const known = stemSecs.known ||= new Map(); let dur = 0;
  for (const st of song?.stems || []) {
    if (!known.has(st.file)) known.set(st.file, wavSeconds(path.join(MEDIA_DIR, st.file)) || 0);
    dur = Math.max(dur, known.get(st.file));
  }
  return dur;
}
/** 🗺 the song's sections for the phone (src/rehearsal.js sectionMap), with this computer's lines per slide and WAV lengths */
function rehearsalMap(song) {
  let dur = 0; for (const st of song?.stems || []) dur = Math.max(dur, wavSeconds(path.join(MEDIA_DIR, st.file)) || 0);
  return sectionMap(song, { arrange: core.arrange, parseSong: core.parseSong, lines: db.linesDefault || 4, dur });
}
// 🎧 Repetițiile mele, automatically: the songs of the services from today to 45 days ahead (all churches of this computer),
// sent as Click / Guide / Trupa / Mix (src/rehearsal.js). At night (02–05) when it is switched on, or now from 🔒 Securitate.
// Never while something is on the screens. What was sent is kept in Documents/Betleem/repetitii-trimise.json.
let repBusy = false, repLast = null;
function upcomingSongIds() {
  const from = Date.now() - 864e5, to = Date.now() + 45 * 864e5, ids = [];
  const plans = [db.plan, ...Object.values(db.churchData || {}).map(c => c?.plan)].filter(Boolean);
  for (const pl of plans) for (const sv of pl.services || []) {
    const t = Date.parse(sv.date); if (!(t >= from && t <= to)) continue;
    for (const it of sv.items || []) if (it.kind === 'song' && it.songId && !ids.includes(it.songId)) ids.push(it.songId);
  }
  return ids;
}
export async function rehearsalSync(why = 'acum') {
  if (repBusy) return { busy: true };
  repBusy = true;
  try {
    const r = await rehearsal.sync(upcomingSongIds(), { stop: () => why === 'noaptea' && (db.live?.item >= 0) });
    repLast = { at: new Date().toISOString(), why, sent: r.sent.length, skipped: r.skipped, removed: r.removed, errors: r.errors.slice(0, 5) };
    return { ...r, at: repLast.at };
  } finally { repBusy = false; }
}
setInterval(() => {                                     // once a night, quietly
  const h = new Date().getHours(), today = new Date().toDateString();
  if (!db.security?.repAuto || h < 2 || h > 4 || repBusy || db.live?.item >= 0 || repLast?.night === today) return;
  rehearsalSync('noaptea').then(() => { repLast = { ...repLast, night: today }; }).catch(e => logError('repetitii', e));
}, 20 * 60000).unref?.();

// the leaders' side of a church's plan: it travels only between computers that hold the church's key (never to the links)
const LEAD_KEYS = ['year', 'goals', 'tasks', 'meetings', 'swot', 'messages', 'resources', 'templates', 'profile', 'sessions', 'reviews', 'paths', 'automations', 'autoDone', 'health', 'groups', 'pages', 'stageCards', 'yearGrid', 'yearRows'];
// a computer that does not have one of these yet does not wipe it for the others (30 Dec 2026: with the pages and the year's table)
const LEAD_KEEP = ['reviews', 'paths', 'automations', 'autoDone', 'health', 'groups', 'pages', 'stageCards', 'yearGrid', 'yearRows'];
function reverbChanged() { reverb?.changed(); if (reverbMore) for (const r of reverbMore.values()) r.changed(); }
// 🛡 One computer holds one church online: at the first sync its programs, songs, backgrounds and light scenes go up. So before
// a code links it, say plainly when this computer already belongs to another church. null = nothing to ask.
function linkGuard(church) {
  const fold = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^biserica\s+/, '').trim();
  const s = reverb.status(), here = activeChurch();
  // 🏠 the same online church twice on one computer would mix two programs
  const twin = [[reverb, s.local], ...[...reverbMore].map(([k, r]) => [r, k])].find(([r, k]) => k && k !== here.id && r.status().linked && r.status().church?.id && r.status().church.id === church?.id);
  if (twin) return { kind: 'text', there: church.name, text: `Biserica „${church.name}” din Reverb online e deja legată pe acest calculator, la „${db.churches.find(c => c.id === twin[1])?.name || 'altă biserică'}”.\n\nDacă o legi și la „${here.name}”, programele celor două se amestecă.` };
  if (s.linked && s.local && s.local !== here.id) {      // this church gets a link of its own, next to the computer's
    return fold(here.name) !== fold(church?.name)
      ? { kind: 'text', there: church.name, text: `Codul este al bisericii „${church.name}”, iar aici e deschisă „${here.name}”.\n\nDacă legi, programele și oamenii din „${here.name}” urcă la „${church.name}” și se amestecă cu ale ei.` } : null;
  }
  if (s.linked && s.state !== 'bad-key' && s.church?.id && s.church.id !== church?.id) return { kind: 'linked', here: s.church.name, there: church.name };
  const songs = db.songs?.length || 0, services = (db.plan?.services || []).length;
  if (!s.linked && (songs || services) && fold(here.name) !== fold(church?.name) && fold(here.name) !== 'mea') return { kind: 'data', here: here.name, there: church.name, songs, services };
  return null;
}
const reverbParts = {
  fs,
  getPlan: id => (activeChurch().id === id ? db.plan : db.churchData?.[id]?.plan) || null,
  liveId: id => (activeChurch().id === id ? db.service?.planId : db.churchData?.[id]?.service?.planId) || null,
  applied: (changed, id) => {
    if (!changed) return;
    cloudFiles(id).catch(() => {});
    if (activeChurch().id === id) planToLive();
    reverbQuiet = true; save(); reverbQuiet = false; broadcast();
    const msg = JSON.stringify({ type: 'planChanged' }); for (const ws of wss.clients) if (ws.readyState === 1) ws.send(msg);
  },
  // an app just installed: nobody and no program in it, and the departments every new Reverb starts with
  fresh: id => { const plan = reverbParts.getPlan(id), names = p => JSON.stringify((p.departments || []).map(d => [d.name, (d.positions || []).map(x => x.name)]));
    const empty = !!plan && !plan.services.length && !plan.volunteers.length && names(plan) === names(defaultPlan()); return { plan: empty, look: empty && !db.songs.length, own: activeChurch().id === id && (db.songs.length > 0 || !!plan?.services.length) }; },
  newToken, hubUrl: () => { const ip = lanIPs()[0]?.address; return ip ? `http://${ip}:${PORT}` : ''; },
  // ✦ a phone plans with the local AI: Ollama here, on the program as it is online, with this computer's song library
  aiRun: (job, doc) => planWithOllama(job, doc, { settings: aiSettings, songs: db.songs.map(s => ({ id: s.id, title: s.title || '', key: s.key || '', body: s.body || '' })) }),
  songs: {                                            // the song library: written / corrected from a link ⇄ here
    list: () => db.songs,
    apply: c => {
      const t = String(c.title || '').slice(0, 120), body = String(c.body || '');
      let song = db.songs.find(x => x.id === c.local_id);
      if (!song) { db.songs.push({ id: String(c.local_id).slice(0, 80), title: t, author: c.author || '', key: c.key || '', body,
        ...(Array.isArray(c.arrangement) ? { arrangement: c.arrangement } : {}), ...(c.tags?.length ? { tags: c.tags } : {}), createdAt: c.updated_at, updatedAt: c.updated_at }); return true; }
      if (Date.parse(c.updated_at) <= Date.parse(song.updatedAt || 0)) return false;          // changed here later: ours stays (and goes up)
      if (song.body === body && song.title === t && (song.key || '') === (c.key || '')) return false;
      if (Date.now() - (reverbBackupAt || 0) > 3600e3) { reverbBackupAt = Date.now(); libraryBackup(); }   // a copy before songs change from outside (at most hourly)
      Object.assign(song, { title: t, body, key: c.key || song.key || '', updatedAt: c.updated_at }); return true;
    },
    saved: () => { reverbQuiet = true; save(); reverbQuiet = false; broadcast(); },
  },
  // 🔁 R2: the church's look, the same on every linked computer (the Mac mini and the laptop at home). What belongs to
  // this computer stays here: which monitor, the projector colour, the stage layout chosen for this stage screen.
  // 🧭 what the coordinators plan with, shared between their computers (the church's key = a coordinator gave it)
  lead: {
    keys: { all: ['vision', 'contacts', ...LEAD_KEYS], keep: LEAD_KEEP, travel: ['pages', 'stageCards', 'yearGrid', 'yearRows'] },
    // 🔒 B7: with the church's people key on this computer, the list goes online sealed (src/peoplekey.js)
    open(id, doc) { const r = openDoc(doc, peopleKeys().get(id)); peopleKeyBad[id] = r.bad; return r; },
    seal(id, doc) { return sealDoc(doc, peopleKeys().get(id)); },
    get(id) { const plan = (activeChurch().id === id ? db.plan : db.churchData?.[id]?.plan), c = db.churches.find(x => x.id === id); if (!plan || !c) return null;
      contactsDb ||= openContacts(path.join(DATA_DIR, 'contacte.json'));
      const d = { contacts: contactsDb.exportChurch(id) }; if (c.vision) d.vision = c.vision;
      for (const k of LEAD_KEYS) if (plan[k] != null) d[k] = plan[k];
      return structuredClone(d); },
    apply(id, d) { const plan = (activeChurch().id === id ? db.plan : db.churchData?.[id]?.plan), c = db.churches.find(x => x.id === id); if (!plan || !c) return;
      for (const k of LEAD_KEYS) { if (d[k] != null) plan[k] = structuredClone(d[k]); else if (!LEAD_KEEP.includes(k)) delete plan[k]; }
      if (d.vision != null) c.vision = String(d.vision).slice(0, 600);
      contactsDb ||= openContacts(path.join(DATA_DIR, 'contacte.json')); if (d.contacts) contactsDb.importChurch(id, d.contacts);
      reverbQuiet = true; save(); reverbQuiet = false; broadcast();
      const msg = JSON.stringify({ type: 'planChanged' }); for (const ws of wss.clients) if (ws.readyState === 1) ws.send(msg); },
  },
  settings: {
    ready(id) { return activeChurch().id === id; },
    get() { const main = { ...db.display.main }; delete main.fix;
      return structuredClone({ display: { main, stage: db.display.stage }, looks: db.looks || [], stageLayouts: db.stageLayouts || [], mediaFolders: db.mediaFolders || {},
        lights: { scenes: db.lights?.scenes || [], baseScene: db.lights?.baseScene || '' }, macros: db.macros || [], messages: db.messages || [], props: db.props || [], labelStd: db.labelStd ?? null, linesDefault: db.linesDefault ?? null,
        audioRoutes: cleanRoutes(db.audioRoutes) }); },
    apply(d) {
      // the hall is in use (a slide changed in the last 3 minutes): the look of the screens waits, the rest comes now
      const busy = !live.blank && live.item >= 0 && Date.now() - liveChangedAt < 180e3, now = this.get();
      if (busy && (JSON.stringify(d.display) !== JSON.stringify(now?.display) || JSON.stringify(d.looks) !== JSON.stringify(now?.looks))) return false;
      if (Date.now() - (reverbBackupAt || 0) > 3600e3) { reverbBackupAt = Date.now(); libraryBackup(); }
      const fix = db.display.main.fix;
      if (d.display) db.display = { main: { ...DISPLAY_DEFAULTS.main, ...(d.display.main || {}), ...(fix ? { fix } : {}) }, stage: { ...DISPLAY_DEFAULTS.stage, ...(d.display.stage || {}) } };
      for (const k of ['looks', 'stageLayouts', 'mediaFolders', 'macros', 'messages', 'props']) if (d[k] !== undefined) db[k] = d[k];
      if (d.lights) db.lights = { ...(db.lights || {}), scenes: d.lights.scenes || [], ...(typeof d.lights.baseScene === 'string' ? { baseScene: d.lights.baseScene } : {}) };
      if (d.audioRoutes !== undefined) db.audioRoutes = cleanRoutes(d.audioRoutes);   // 🎛 R4b: each page applies its own card's routing when nothing plays
      for (const k of ['labelStd', 'linesDefault']) if (d[k] != null) db[k] = d[k];
      if (db.stageLayoutOn && !db.stageLayouts?.some(l => l.id === db.stageLayoutOn)) db.stageLayoutOn = null;
      reverbQuiet = true; save(); reverbQuiet = false; broadcast(); return true;
    },
  },
  // 🎚 R4: MD&TRACK on every song, the same on every linked computer (src/tracksync.js). The WAVs never go online: what
  // needs files not here waits (db.tracksPending) and they are brought from the other computer when it is on the network.
  tracks: {
    get: () => { if (stampTracks(db.songs, db.tracksSeen ||= {})) { reverbQuiet = true; save(); reverbQuiet = false; } return tracksDoc(db.songs, db.tracksPending); },   // 🕐 when MD&TRACK changed here
    merge: mergeTracks,                                // a track taken out stays out; a song with no agreed copy: the newest wins
    apply(d) { tracksTake(d); },
    settle() { if (Object.keys(db.tracksPending || {}).length) tracksTake(); },   // what waited (playing, live, WAVs) comes in now if it can
  },
  // 💬 the short feedback is asked for only where the church switched it on („Funcții noi”)
  pulse: { on: id => { const plan = (activeChurch().id === id || !id ? db.plan : db.churchData?.[id]?.plan); return !!plan && planProfile(plan).on.includes('puls'); } },
  log: m => console.log(m),
};
var reverb = createReverbSync({ ...reverbParts, file: path.join(DATA_DIR, 'reverb-online.json') });
// 🏠 25 Dec 2026: a link of its own for each church on this computer. The first church linked is the computer's own (`reverb`):
// its look (backgrounds, lights, stage, macros), MD&TRACK, the pictures and the door travel with it. Any other church kept
// here gets a link for its PROGRAM only (services, the people scheduled, what the leaders plan with, the songs of its own
// programs): one file each (reverb-online-<church id>.json). Nothing of one church reaches the other's Reverb online.
var reverbMore = new Map();                             // local church id → that church's own link
const reverbMoreFile = id => path.join(DATA_DIR, `reverb-online-${String(id).replace(/[^\w-]/g, '')}.json`);
function reverbLite(id) {
  if (reverbMore.has(id)) return reverbMore.get(id);
  const asked = () => new Set((reverbParts.getPlan(id)?.services || []).flatMap(sv => (sv.items || []).map(it => it.songId)).filter(Boolean));
  const r = createReverbSync({ ...reverbParts, file: reverbMoreFile(id), hubUrl: () => '', aiRun: null, settings: null, tracks: null,
    songs: { scoped: true,
      list: () => { const ids = asked(); return db.songs.filter(x => ids.has(x.id)); },
      missing: () => [...asked()].filter(sid => !db.songs.some(x => x.id === sid)),
      apply: c => (db.songs.some(x => x.id === c.local_id) || asked().has(c.local_id) ? reverbParts.songs.apply(c) : 'skip'),
      saved: reverbParts.songs.saved } });
  reverbMore.set(id, r); return r;
}
/** the link of a church kept on this computer, if it has one (the computer's own, or one of its own) */
function reverbOf(id) {
  const m = reverb.status(); if (m.linked && (!m.local || m.local === id)) return reverb;
  const r = reverbMore.get(id); return r?.status().linked ? r : null;
}
/** the link a church has, or the one it would be linked through: the computer's own while that is free */
function reverbFor(id) { return reverbOf(id) || (!reverb.status().linked ? reverb : reverbLite(id)); }
/** what Setări → Reverb online shows for the church open now. lite: a link for the program only; home: the computer's church */
function reverbView() {
  const here = activeChurch(), r = reverbFor(here.id), lite = r !== reverb, there = r.status();
  // an app just installed (still „Biserica mea”), now linked: it takes the name of the church it belongs to
  if (there.linked && there.church?.name && here.name === 'Biserica mea') { here.name = String(there.church.name).slice(0, 80); save(); broadcast(); }
  return { ...r.status(), ownLook: r.ownLook(), keepsLook: !lite && !r.status().linked && !!reverbParts.fresh(here.id).own, here: here.name || '', ...(lite ? { lite: true, home: reverb.status().church?.name || '' } : {}) };
}
if (process.env.REVERB_SYNC !== '0') {
  reverb.start();
  for (const c of db.churches || []) if (fs.existsSync(reverbMoreFile(c.id))) reverbLite(c.id).start();
}
// the hall or the tracks are in use: what comes for MD&TRACK from another computer waits (Sunday safety)
const tracksBusy = () => mdPlaying() || (!live.blank && live.item >= 0 && Date.now() - liveChangedAt < 180e3);
function haveMedia(f) { return fs.existsSync(path.join(MEDIA_DIR, path.basename(String(f)))); }
let tracksSaid = '';
/** the agreed MD&TRACK document (or the songs waiting, when d is omitted) into the library; then the missing WAVs */
function tracksTake(d) {
  const lib = { songs: db.songs, pending: db.tracksPending || {}, seen: db.tracksSeen ||= {} };
  const doc = d || tracksDoc(db.songs, lib.pending);
  const r = takeTracksDoc(lib, doc, { have: haveMedia, busy: tracksBusy(),
    backup: () => { if (Date.now() - (reverbBackupAt || 0) > 3600e3) { reverbBackupAt = Date.now(); libraryBackup(); } } });
  const before = JSON.stringify(db.tracksPending || {});
  db.tracksPending = lib.pending;
  if (r.applied.length || before !== JSON.stringify(lib.pending)) {
    reverbQuiet = true; save(); reverbQuiet = false; broadcast();
    if (r.applied.length) { const msg = `🎚 MD&TRACK de pe celălalt calculator: ${r.applied.slice(0, 6).join(', ')}${r.applied.length > 6 ? ` și încă ${r.applied.length - 6}` : ''}.`; console.log('  ' + msg); careSend({ note: msg }); }
  }
  const away = r.waiting.filter(w => w.why === 'files'), say = away.map(w => w.id).sort().join(',');
  if (away.length && say !== tracksSaid) careSend({ note: `🎚 Track-uri lipsă pe acest calculator la: ${away.slice(0, 6).map(w => w.title || '?').join(', ')}. Le aduc din rețea când celălalt calculator al bisericii e pornit; până atunci cântările rămân cum erau.` });
  tracksSaid = say;
  if (away.length) tracksFetch().catch(e => logError('track-uri lipsă', e));
  return r;
}
// ⬇ the WAVs of the songs waiting, from another Reverb of the church network (the one that has them: /media/<file>),
// one by one, only when one is seen right now; nothing to do = nothing asked. No timer of its own: it runs after a sync
// round and when a computer shows up on the network.
const tracksGet = { running: false, from: '', copied: 0, error: '' };
async function tracksFetch() {
  if (tracksGet.running) return;
  const want = missingFiles(db.tracksPending, haveMedia); if (!want.length) return;
  const near = [...shownPeers().values()].filter(p => Date.now() - p.seen < 15000).sort((a, b) => (b.church === activeChurch()?.name) - (a.church === activeChurch()?.name));
  if (!near.length) return;
  Object.assign(tracksGet, { running: true, copied: 0, error: '' });
  const { pipeline } = await import('node:stream/promises'), { Readable } = await import('node:stream');
  try {
    for (const f of want) {
      for (const peer of near) {
        const url = `http://${peer.address}:${peer.port}`, dst = path.join(MEDIA_DIR, f), tmp = path.join(MEDIA_DIR, '.' + f + '.part');
        try {
          const r = await fetch(url + '/media/' + encodeURIComponent(f), { signal: AbortSignal.timeout(15 * 60e3) });
          if (!r.ok || !r.body) { await r.body?.cancel(); continue; }
          await pipeline(Readable.fromWeb(r.body), fs.createWriteStream(tmp)); fs.renameSync(tmp, dst);
          stemSecs.known?.delete(f); tracksGet.copied++; tracksGet.from = peer.name; break;
        } catch (e) { fs.rmSync(tmp, { force: true }); tracksGet.error = f + ': ' + netHelp(e); }
      }
    }
  } finally { tracksGet.running = false; }
  if (tracksGet.copied) { console.log(`  🎚 ${tracksGet.copied} track-uri aduse de la ${tracksGet.from}`); tracksTake(); }
}
// 🖼 R3: the background pictures, the same on every computer of the church (src/mediasync.js), every 15 minutes
const mediaSync = { running: false, at: 0, up: 0, down: 0, conflicts: [], error: '' };
async function mediaSyncNow() {
  if (mediaSync.running || process.env.REVERB_SYNC === '0' || !reverb.status().linked) return;
  mediaSync.running = true;
  try {
    const skip = new Set([...(db.bundledBg || []), ...(db.removedBg || [])]);
    fs.mkdirSync(path.join(DATA_DIR, 'cache'), { recursive: true });
    const r = await syncMedia({ mediaDir: MEDIA_DIR, cacheFile: path.join(DATA_DIR, 'cache', 'poze-sincronizate.json'), call: (a, x) => reverb.call(a, x), skip, log: m => logError('poze', new Error(m)) });
    Object.assign(mediaSync, r, { at: Date.now() });
    if (r.up || r.down) console.log(`🖼 poze: ${r.up} trimise, ${r.down} primite${r.conflicts.length ? `, ${r.conflicts.length} cu același nume dar altă poză` : ''}`);
    if (r.down) { broadcast(); careSend({ note: `🖼 Au venit ${r.down} ${r.down === 1 ? 'poză' : 'poze'} de pe celălalt calculator al bisericii (Fundaluri).` }); }
  } catch (e) { mediaSync.error = e.offline ? '' : e.message; if (!e.offline) logError('poze: sincronizarea', e); }
  finally { mediaSync.running = false; }
}
setTimeout(mediaSyncNow, 90e3).unref?.(); setInterval(mediaSyncNow, 15 * 60e3).unref?.();
if (process.env.DISCOVERY !== '0') (async () => {
  try {
    const dgram = await import('node:dgram');
    const sock = dgram.createSocket({ type: 'udp4', reuseAddr: true });
    sock.on('error', e => { logError('găsirea altor calculatoare', e); try { sock.close(); } catch {} });
    sock.on('message', (buf, rinfo) => {
      try {
        const m = JSON.parse(buf);
        if (m.app !== 'betleem' || m.id === instanceId) return;
        const fresh = !(Date.now() - (peers.get(m.id)?.seen || 0) < 12000);
        peers.set(m.id, { name: String(m.name).slice(0, 60), church: String(m.church || '').slice(0, 60), address: rinfo.address, port: Number(m.port) || 4545, seen: Date.now(), version: String(m.version || ''),
          test: !!m.test || (Number(m.port) || 4545) !== 4545, ...zones.fromBeat(m) });      // the installed app is always on 4545 (older test copies do not say „test”)
        if (fresh && shownPeers().has(m.id)) tellOperators({ type: 'peers' });
        if (fresh && shownPeers().has(m.id) && Object.keys(db.tracksPending || {}).length) tracksFetch().catch(e => logError('track-uri lipsă', e));           // 🔗 the pages offer „Conectează la …” as soon as it shows up
        if (UPDATES && newer(m.version, updater.state.ready || VERSION)) updater.fromPeer(`http://${rinfo.address}:${Number(m.port) || 4545}`, String(m.version));
      } catch {}
    });
    sock.bind(DISCOVERY_PORT, () => {
      try { sock.setBroadcast(true); } catch {}
      const beat = () => {
        const msg = Buffer.from(JSON.stringify({ app: 'betleem', id: instanceId, name: os.hostname().replace(/\.local$/, ''), church: activeChurch()?.name || '', port: PORT, version: updater.state.ready || VERSION, ...(DEV_HUB ? { test: true } : {}), ...zones.beat() }));
        // the broadcast address of every network this computer is on (hotspots do not always pass 255.255.255.255)
        const targets = new Set(['255.255.255.255']);
        for (const i of lanIPs()) {
          const ip = i.address.split('.').map(Number), mask = i.netmask.split('.').map(Number);
          targets.add(ip.map((b, k) => (b | (~mask[k] & 255))).join('.'));
        }
        for (const t of targets) sock.send(msg, DISCOVERY_PORT, t, () => {});
      };
      beat(); setInterval(beat, 3000).unref();
    });
    sock.unref();
  } catch (e) { logError('găsirea altor calculatoare', e); }
})();
// --- Updates: from GitHub, or from another Betleem in the network that already has them (signed, see updater.js)
const VERSION = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version; } catch { return '0'; } })();
const UPDATE_REPO = (() => { try { return JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'update-sursa.json'), 'utf8')).repo; } catch { return process.env.UPDATE_REPO || 'gheorgheturcu97-eng/betleem'; } })();
const updater = createUpdater({ root: ROOT, dataDir: DATA_DIR, version: VERSION, repo: UPDATE_REPO, log: logError,
  onState: st => { const msg = JSON.stringify({ type: 'update', ...st }); for (const ws of wss.clients) if (ws.readyState === 1 && sessions.get(ws)?.role !== 'viewer') ws.send(msg); } });
const UPDATES = !!process.versions.electron && process.env.UPDATES !== '0';
// ↻ A downloaded update is used from the next start. So that every computer really gets it (not only after someone
// closes the app), Reverb restarts by itself, but only when nobody needs it: nothing on the screens, no tracks playing,
// nobody pressed anything for 10 minutes; or at night (1–5) after 30 quiet minutes. Never during a service.
export function quietForUpdate({ now = Date.now(), touch = lastTouch, onScreen = live.item >= 0 && !live.blank, playing = mdPlaying() } = {}) {
  if (playing) return false;
  const idle = now - touch, h = new Date(now).getHours();
  return (!onScreen && idle > 10 * 60000) || (h >= 1 && h < 5 && idle > 30 * 60000);
}
function mdPlaying() { try { const md = lastMd && JSON.parse(lastMd).md; return !!(md && (md.playing || md.click)); } catch { return false; } }
async function restartForUpdate() {
  clearTimeout(saveTimer);
  try { const tmp = DB_FILE + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(db, null, 2)); fs.renameSync(tmp, DB_FILE); } catch (e) { logError('salvare înainte de repornire', e); return false; }
  const msg = JSON.stringify({ type: 'restarting', version: updater.state.ready });
  for (const c of wss.clients) if (c.readyState === 1) c.send(msg);
  setTimeout(async () => { try { const { app } = await import('electron'); app.relaunch(); app.exit(0); } catch (e) { logError('repornire', e); } }, 800);
  return true;
}
if (UPDATES) setInterval(() => { if (updater.state.ready && quietForUpdate()) restartForUpdate(); }, 60000).unref();
// ↩ A new version is on trial until the control page starts on it (pageOk). If the control page is opened and has
// not started 90 seconds later (a broken page), the version before comes back and the app restarts by itself.
const trial = { on: UPDATES && updater.onTrial(), timer: null };
if (trial.on) console.log(`↩ versiunea ${VERSION} e în probă: devine „bună” când pornește ecranul de control`);
function trialPageOpened() {
  if (!trial.on || trial.timer) return;
  trial.timer = setTimeout(async () => {
    if (!trial.on) return;
    if (updater.rollback('ecranul de control nu a pornit în 90 de secunde')) {
      clearTimeout(saveTimer);
      try { const tmp = DB_FILE + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(db, null, 2)); fs.renameSync(tmp, DB_FILE); } catch {}
      try { const { app } = await import('electron'); app.relaunch(); app.exit(0); } catch (e) { logError('repornire după întoarcere', e); }
    } else trial.on = false;
  }, 90e3); trial.timer.unref?.();
}
function trialOk() { if (!trial.on) return; trial.on = false; clearTimeout(trial.timer); updater.markGood(); console.log(`↩ versiunea ${VERSION} a pornit bine`); }
if (UPDATES && !trial.on) updater.markGood();
if (UPDATES) { setTimeout(() => updater.fromGithub(), 30000).unref(); setInterval(() => updater.fromGithub(), 30 * 60 * 1000).unref(); }

// 🖥 Z3: a command that needs a zone goes to the pages of the computer(s) with that zone; else „poate duce”; else the pages
// on this computer (or everyone), with a warning to the operators at most once a minute. Returns the pages it went to.
const zoneWarned = {};
function zonePages(except) {
  return [...wss.clients].filter(c => c !== except && c.readyState === 1).map(c => { const s = sessions.get(c) || {};
    return { ref: c, pc: s.pc || null, local: !!s.local, ok: ROLE_RANK[s.role] >= 1 }; });
}
function zoneSend(zone, msg, except = null) {
  const r = pickTargets(zonePages(except), zone);
  const out = JSON.stringify({ ...msg, ...(r.how === 'zone' ? { to: 'zone' } : r.how === 'all' ? {} : { wake: true }) });
  for (const c of r.targets) c.send(out);
  if (r.warn && Date.now() - (zoneWarned[zone] || 0) > 60000) {
    zoneWarned[zone] = Date.now(); logError('zone', r.warn);
    const t = JSON.stringify({ type: 'toast', text: r.warn });
    for (const c of wss.clients) if (c.readyState === 1 && ROLE_RANK[sessions.get(c)?.role] >= 1) c.send(t);
  }
  return r.targets;
}
const connectedPcs = () => [...wss.clients].map(c => sessions.get(c)?.pc).filter(Boolean);
/** a short message for the pages of the people who work the program (not the viewers: phones, screens) */
function tellOperators(o) { const msg = JSON.stringify(o); for (const ws of wss.clients) if (ws.readyState === 1 && sessions.get(ws)?.role !== 'viewer') ws.send(msg); }
let joinAsked = 0;
function peerList() {
  const now = Date.now();
  return [...shownPeers().values()].filter(p => now - p.seen < 12000).sort((a, b) => a.name.localeCompare(b.name))
    .map(p => ({ name: p.name, church: p.church, url: `http://${p.address}:${p.port}`, zones: p.zones || [], zonesKnown: !!p.zonesKnown, displays: p.cap?.displays || 0 }));
}


// phone → Betleem: the page behind the QR code sends files here (only with the code from the QR)
async function handleSend(req, res, url) {
  if (!safeEq(url.searchParams.get('t'), sendToken)) return json(res, 403, { error: 'Codul QR a expirat. Scanează-l din nou de pe ecranul Reverb.' });
  const name = inboxName(url.searchParams.get('name'));
  if (!name || !INBOX_EXT.includes(path.extname(name).toLowerCase())) return json(res, 400, { error: 'Pot primi poze, video, audio, PowerPoint, Keynote și PDF.' });
  const final = freeName(INBOX_DIR, name), tmp = path.join(INBOX_DIR, '.' + final + '.part');
  let size = 0; const MAX = 4 * 1024 * 1024 * 1024;
  try {
    await new Promise((ok, bad) => {
      const out = fs.createWriteStream(tmp);
      req.on('data', c => { size += c.length; if (size > MAX) { req.destroy(); bad(new Error('Fișierul e prea mare')); } });
      req.pipe(out); out.on('finish', ok); out.on('error', bad); req.on('error', bad);
    });
  } catch (e) { try { fs.rmSync(tmp, { force: true }); } catch {} return json(res, 400, { error: e.message }); }
  fs.renameSync(tmp, path.join(INBOX_DIR, final));
  inboxEvent({ added: final, via: req.socket.localPort === SEND_PORT ? 'internet' : 'telefon' });
  return json(res, 200, { ok: true, name: final });
}

// --- From anywhere (mobile data, another city): a Cloudflare link to a tiny server that can ONLY receive files.
// The program, the screens and the PINs are never reachable from the internet: that server has two things —
// the send page and the upload, which still needs the code from the QR.
const SEND_PORT = PORT + 1;
const sendServer = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x'), p = url.pathname;
  try {
    if (p === '/api/send' && req.method === 'POST') return await handleSend(req, res, url);
    if (p === '/' || p === '/send.html') return file(res, PUBLIC, 'send.html', req);
    if (p.startsWith('/fonts/') && req.method === 'GET') return file(res, PUBLIC, p.slice(1), req);
    if (doorHandle(req, res)) return;                 // 🔒 the volunteers' pages, only when the leader opened the door
    return send(res, 404, 'Not found', 'text/plain');
  } catch (e) { try { json(res, 400, { error: e.message }); } catch {} }
});
if (process.env.SEND_SERVER !== '0') { sendServer.on('error', e => logError('serverul de trimis', e)); sendServer.listen(SEND_PORT, '127.0.0.1'); sendServer.unref(); }

const TOOLS_DIR = path.join(DATA_DIR, 'tools');
const tunnel = { proc: null, url: '', error: '', installing: false };
function findCloudflared() {
  const exe = process.platform === 'win32' ? 'cloudflared.exe' : 'cloudflared';
  const c = [path.join(TOOLS_DIR, exe), '/opt/homebrew/bin/cloudflared', '/usr/local/bin/cloudflared', '/usr/bin/cloudflared',
    'C:\\Program Files (x86)\\cloudflared\\cloudflared.exe', 'C:\\Program Files\\cloudflared\\cloudflared.exe'];
  return c.find(p => { try { return fs.statSync(p).isFile(); } catch { return false; } }) || null;
}
const tunnelState = () => ({ available: !!findCloudflared(), running: !!tunnel.proc, url: tunnel.url, error: tunnel.error, installing: tunnel.installing,
  link: tunnel.url ? `${tunnel.url}/send.html?t=${sendToken}` : '' });
const tunnelEvent = () => { const msg = JSON.stringify({ type: 'tunnel', ...tunnelState() }); for (const ws of wss.clients) if (ws.readyState === 1 && sessions.get(ws)?.role !== 'viewer') ws.send(msg); };
async function startTunnel() {
  const bin = findCloudflared(); if (!bin || tunnel.proc) return;
  const { spawn } = await import('node:child_process');
  tunnel.error = ''; tunnel.url = '';
  const proc = tunnel.proc = spawn(bin, ['tunnel', '--no-autoupdate', '--url', `http://127.0.0.1:${SEND_PORT}`], { windowsHide: true });
  const look = d => { const m = String(d).match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/); if (m && !tunnel.url) { tunnel.url = m[0]; tunnelEvent(); } };
  proc.stdout.on('data', look); proc.stderr.on('data', look);
  proc.on('exit', code => { if (tunnel.proc === proc) { tunnel.proc = null; tunnel.url = ''; if (code) tunnel.error = 'Legătura prin internet s-a oprit'; tunnelEvent(); } });
  proc.on('error', e => { tunnel.error = e.message; tunnel.proc = null; tunnelEvent(); });
  setTimeout(() => { if (tunnel.proc === proc && !tunnel.url) { tunnel.error = 'Nu am primit link de la Cloudflare. Ai internet?'; tunnelEvent(); } }, 25000).unref();
  tunnelEvent();
}
function stopTunnel() { try { tunnel.proc?.kill(); } catch {} tunnel.proc = null; tunnel.url = ''; tunnelEvent(); }
process.on('exit', () => { try { tunnel.proc?.kill(); } catch {} });
// cloudflared is Cloudflare's free, official program for these links (github.com/cloudflare/cloudflared)
async function installCloudflared() {
  if (tunnel.installing || findCloudflared()) return;
  tunnel.installing = true; tunnel.error = ''; tunnelEvent();
  try {
    const arch = process.arch === 'arm64' ? 'arm64' : 'amd64';
    const asset = process.platform === 'win32' ? `cloudflared-windows-${arch === 'arm64' ? 'amd64' : arch}.exe`
      : process.platform === 'darwin' ? `cloudflared-darwin-${arch}.tgz` : `cloudflared-linux-${arch}`;
    const r = await fetch('https://github.com/cloudflare/cloudflared/releases/latest/download/' + asset);
    if (!r.ok) throw new Error('Descărcarea a eșuat (' + r.status + ')');
    fs.mkdirSync(TOOLS_DIR, { recursive: true });
    const buf = Buffer.from(await r.arrayBuffer());
    const exe = path.join(TOOLS_DIR, process.platform === 'win32' ? 'cloudflared.exe' : 'cloudflared');
    if (asset.endsWith('.tgz')) {
      const tgz = path.join(TOOLS_DIR, asset); fs.writeFileSync(tgz, buf);
      const { execFileSync } = await import('node:child_process');
      execFileSync('tar', ['-xzf', tgz, '-C', TOOLS_DIR]); fs.rmSync(tgz, { force: true });
    } else fs.writeFileSync(exe, buf);
    fs.chmodSync(exe, 0o755);
  } catch (e) { tunnel.error = 'Nu am putut instala: ' + e.message; logError('cloudflared', e); }
  tunnel.installing = false; tunnelEvent();
}

// --- Primite: files sent from a phone (QR code) or by AirDrop, waiting to be used ------------------
const INBOX_EXT = ['.png', '.jpg', '.jpeg', '.webp', '.heic', '.mp4', '.mov', '.m4v', '.webm', '.mp3', '.wav', '.m4a', '.aac', '.pdf', '.pptx', '.ppt', '.key', '.odp', '.ppsx', '.pps'];
let sendToken = crypto.randomBytes(9).toString('base64url');   // in the QR code; a new one each time Betleem starts
fs.mkdirSync(INBOX_DIR, { recursive: true });
const inboxName = n => path.basename(String(n || '')).replace(/[^\w.\- ăâîșțĂÂÎȘȚ()]/g, '_').slice(-120);
function inboxList() {
  return fs.readdirSync(INBOX_DIR).filter(f => !f.startsWith('.') && INBOX_EXT.includes(path.extname(f).toLowerCase()))
    .map(f => { const st = fs.statSync(path.join(INBOX_DIR, f)); return { name: f, size: st.size, at: st.mtimeMs }; })
    .sort((a, b) => b.at - a.at);
}
function inboxEvent(o) {
  const msg = JSON.stringify({ type: 'inbox', files: inboxList(), ...o });
  for (const ws of wss.clients) if (ws.readyState === 1 && sessions.get(ws)?.role !== 'viewer') ws.send(msg);
}
function freeName(dir, name) {
  let n = name, i = 2; const ext = path.extname(name), base = name.slice(0, -ext.length || undefined);
  while (fs.existsSync(path.join(dir, n))) n = `${base} (${i++})${ext}`;
  return n;
}
// 📅 the pastor's year plan → one church's plan (the route /api/plan/year and the files adu/*.plan-an use the same door)
function churchByName(name) {
  const fold = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const want = fold(name).replace(/^biserica\s+/, '').replace(/\s+(din\s+)?pestera$/, '');
  return (want && db.churches.find(c => (fold(c.name).length > 3 && fold(c.name).includes(want)) || (/pestera/.test(fold(c.name) + fold(c.city)) && /raul vietii/.test(want)))) || null;
}
function putYearPlan(m) {
  let c = db.churches.find(x => x.id === m.churchId);
  if (!c && m.newChurch) {                               // a new church for it (no code yet: it can be set from the churches menu)
    c = { id: crypto.randomUUID(), name: String(m.newChurch).trim().slice(0, 60) || 'Biserică nouă', city: '', code: null }; db.churches.push(c);
  }
  c ||= activeChurch();
  const isActive = c.id === db.activeChurch;
  const box = isActive ? null : (db.churchData[c.id] ||= { setlist: [], service: { title: 'Serviciu duminică', startsAt: null }, plan: defaultPlan() });
  if (box) box.plan ||= defaultPlan();
  const plan = isActive ? db.plan : box.plan;
  const op = { op: 'importYear', data: m.data, tz: m.tz }; const err = applyPlanOp(plan, op); if (err) return { error: err };
  if (m.vision && plan.year?.vision && !c.vision) c.vision = plan.year.vision;
  const ext = m.logo && /^[a-z0-9-]+$/.test(m.logo) && ['.png', '.svg'].find(e => fs.existsSync(path.join(PUBLIC, 'logos', m.logo + e)));
  if (ext) { const f = 'logo-echipa-' + m.logo + ext; fs.copyFileSync(path.join(PUBLIC, 'logos', m.logo + ext), path.join(MEDIA_DIR, f)); c.logo = f; }   // the church's own logo
  save(); broadcast(); const msg = JSON.stringify({ type: 'planChanged' }); for (const ws of wss.clients) if (ws.readyState === 1) ws.send(msg);
  return { ok: true, created: op.created, goals: plan.goals.filter(g => g.code).length, tasks: plan.tasks.filter(t => t.code).length, church: c.name, other: !isActive };
}
// 📅 adu/*.plan-an = { v:1, church:'Râul Vieții', vision:true, logo:'raul-vietii', data:{…the plan's JSON…} }: the year plan put in from
// outside. It goes to the church with that name (made now if it is not here yet); the church open on the screens stays open.
function bringYearPlans() {
  let files = []; try { files = fs.readdirSync(ADU_DIR).filter(f => /\.plan-an$/.test(f) && !f.startsWith('.')).sort(); } catch { return; }
  for (const f of files) {
    const src = path.join(ADU_DIR, f), to = d => { fs.mkdirSync(path.join(ADU_DIR, d), { recursive: true }); fs.renameSync(src, path.join(ADU_DIR, d, new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') + ' ' + f)); };
    try {
      const m = JSON.parse(fs.readFileSync(src, 'utf8')); if (!m.church || !m.data) throw new Error('Lipsește biserica sau planul.');
      const c = churchByName(m.church); libraryBackup();
      const r = putYearPlan({ data: m.data, churchId: c?.id || '', newChurch: c ? '' : String(m.church).replace(/^Biserica\s+/i, ''), vision: m.vision !== false, logo: m.logo || '', tz: m.tz || 'Europe/Bucharest' });
      if (r.error) throw new Error(r.error);
      to('facut'); const say = `Planul anului e la ${r.church}: ${r.goals} obiective, ${r.tasks} activități.` + (r.other ? ` Îl vezi după ce deschizi biserica ${r.church} (Reverb ▾).` : ''); libSay(say); console.log('  📅 ' + say);
    } catch (e) { logError('plan adus: ' + f, e); try { fs.writeFileSync(src + '.eroare.txt', String(e.message || e)); to('respins'); } catch {} libSay('Planul adus „' + f + '” nu s-a putut pune: ' + (e.message || e)); }
  }
}
// 📥 Documents/Betleem/adu/*.json: a program prepared somewhere else (src/adu.js). Read at start and when a file
// arrives; a backup of the library first; the file goes to adu/facut (or adu/respins, with the reason next to it).
const ADU_DIR = path.join(DATA_DIR, 'adu');
function bringPrograms() {   // „.program” / „.reverb” = files that older versions leave alone (they read fewer kinds of files)
  let files = []; try { files = fs.readdirSync(ADU_DIR).filter(f => /\.(json|program|reverb)$/.test(f) && !f.startsWith('.')).sort(); } catch { return; }   // by name: „1-…” before „2-…”
  for (const f of files) {
    const src = path.join(ADU_DIR, f), to = d => { fs.mkdirSync(path.join(ADU_DIR, d), { recursive: true }); fs.renameSync(src, path.join(ADU_DIR, d, new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') + ' ' + f)); };
    try {
      const patch = JSON.parse(fs.readFileSync(src, 'utf8')), copy = structuredClone({ setlist: db.setlist, songs: db.songs, plan: db.plan, lights: db.lights, mediaFolders: db.mediaFolders, stageLayouts: db.stageLayouts, stageLayoutOn: db.stageLayoutOn });
      if (patch.needs && newer(String(patch.needs), VERSION)) continue;                   // made for a newer Reverb: it waits here until this computer is updated
      const r = applyProgram(copy, patch, undefined, x => fs.existsSync(path.join(MEDIA_DIR, x)));   // on a copy first: a refused file changes nothing
      libraryBackup(); db.songs = copy.songs; db.plan = copy.plan; if (copy.lights) db.lights = copy.lights; if (copy.mediaFolders) db.mediaFolders = copy.mediaFolders; if (copy.stageLayouts) { db.stageLayouts = copy.stageLayouts.map(cleanStageLayout); db.stageLayoutOn = copy.stageLayoutOn || null; }   // 🎤 stage layouts (10 Dec 2026)
      if (db.service?.planId === r.serviceId) { planToLive(); if (r.renamed) db.service.title = r.name; }
      save(); to('facut'); broadcast(); libSay(programReport(r)); console.log('  📥 ' + programReport(r));
    } catch (e) { logError('program adus: ' + f, e); try { fs.writeFileSync(src + '.eroare.txt', String(e.message || e)); to('respins'); } catch {} libSay('Programul adus „' + f + '” nu s-a putut pune: ' + (e.message || e)); }
  }
}
// 🎮 18 Dec 2026: adu/*.comanda = { v:1, at:'<ISO time>', do:[{type:'lightScene', id:'r-colinde'}, {type:'go', item:3}, …] }:
// a live command put here from outside (e.g. the owner asks Claude from his phone). Only a few safe live commands, run as an
// operator at the controls would (same checks); a light scene must be one of the saved ones (they never hold the desk's
// Blackout). A command older than 3 minutes is refused, so an old file never fires when Reverb starts on Sunday.
const COMANDA_OK = new Set(['padSlides', 'lightScene', 'go', 'next', 'prev', 'background', 'message', 'clearAll', 'blank', 'noText', 'lightsLock']);
const comandaWs = { readyState: 1, send(x) { try { const o = JSON.parse(x); if (o.type === 'error') comandaWs.err = o.error; } catch {} } };
sessions.set(comandaWs, { role: 'leader', addr: 'comanda' });   // only the commands in COMANDA_OK can come this way
export function runCommandFile(m, now = Date.now()) {
  const at = Date.parse(m?.at || ''); if (!(now - at < 3 * 60e3 && at - now < 60e3)) throw new Error('Comanda e prea veche (peste 3 minute) sau fără oră: n-am făcut-o.');
  const steps = Array.isArray(m.do) ? m.do.slice(0, 60) : []; if (!steps.length) throw new Error('Comanda nu are nimic de făcut.');
  const done = [];
  for (const c of steps) {
    if (!c || !COMANDA_OK.has(c.type)) throw new Error('Comanda „' + String(c?.type || '').slice(0, 30) + '” nu e voie de aici.');
    if (c.type === 'lightScene') { const sc = (db.lights?.scenes || []).find(x => x.id === c.id); if (!sc) throw new Error('Nu am scena de lumini „' + String(c.id).slice(0, 40) + '”.'); done.push('lumini: ' + sc.name); }
    else done.push(c.type);
    comandaWs.err = ''; handleMessage(comandaWs, { ...c }); if (comandaWs.err) throw new Error(comandaWs.err);
  }
  broadcast(); return done;
}
function bringCommands() {
  let files = []; try { files = fs.readdirSync(ADU_DIR).filter(f => /\.comanda$/.test(f) && !f.startsWith('.')).sort(); } catch { return; }
  for (const f of files) {
    const src = path.join(ADU_DIR, f), to = d => { fs.mkdirSync(path.join(ADU_DIR, d), { recursive: true }); fs.renameSync(src, path.join(ADU_DIR, d, new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') + ' ' + f)); };
    try { const done = runCommandFile(JSON.parse(fs.readFileSync(src, 'utf8'))); to('facut'); libSay('Comandă de la distanță: ' + done.join(', ')); console.log('  🎮 ' + done.join(', ')); }
    catch (e) { try { fs.writeFileSync(src + '.eroare.txt', String(e.message || e)); to('respins'); } catch {} libSay('Comanda „' + f + '” nu s-a făcut: ' + (e.message || e)); }
  }
}
if (!process.env.NODE_TEST_CONTEXT) {
  try { fs.mkdirSync(ADU_DIR, { recursive: true }); setTimeout(() => { bringPrograms(); bringYearPlans(); bringCommands(); }, 8000);
    let t = 0; fs.watch(ADU_DIR, () => { clearTimeout(t); t = setTimeout(() => { bringPrograms(); bringYearPlans(); bringCommands(); }, 1000); }); } catch (e) { logError('folderul adu', e); }
}
// AirDrop (Mac) and Nearby Share (Windows) drop files into Downloads: new pictures, videos and presentations that arrive
// while Betleem is open come to Primite (copied, the original stays). Nothing else from Downloads is read.
if (['darwin', 'win32'].includes(process.platform) && process.env.WATCH_AIRDROP !== '0' && !process.env.NODE_TEST_CONTEXT) {
  const dl = path.join(os.homedir(), 'Downloads'), started = Date.now(), seen = new Set();
  try {
    fs.watch(dl, (_e, f) => {
      if (!f || seen.has(f) || f.startsWith('.') || !INBOX_EXT.includes(path.extname(f).toLowerCase())) return;
      let last = -1, tries = 0;
      const check = () => {                                  // wait until the file stops growing (big videos take a while)
        try {
          const src = path.join(dl, f), st = fs.statSync(src);
          if (!st.isFile() || Math.max(st.birthtimeMs, st.ctimeMs) < started || seen.has(f)) return;
          if (st.size !== last || !st.size) { last = st.size; if (++tries < 300) setTimeout(check, 1500); return; }
          seen.add(f);
          const n = freeName(INBOX_DIR, inboxName(f)); fs.copyFileSync(src, path.join(INBOX_DIR, n));
          inboxEvent({ added: n, via: process.platform === 'darwin' ? 'AirDrop' : 'Descărcări' });
        } catch {}
      };
      setTimeout(check, 1500);
    }).unref?.();
  } catch (e) { logError('AirDrop (Downloads)', e); }
}

export { server, aiHub };

// --- 🖥 The projector and stage windows: on the monitor chosen BY NAME, never the macOS full screen -------------
// The desktop shell (main.cjs) only changes when the app is reinstalled, but this hub code runs inside it, so it can
// place those two windows itself. macOS full screen opens a new Space and, when "Displays have separate Spaces" is
// off, takes every monitor (the operator loses the program): here a window that goes full screen comes out of it
// and becomes a borderless window over its own monitor, above the menu bar.
let EL = null;
const outWins = {};                                    // kind → BrowserWindow
db.screenPick ||= {};                                  // kind → display id, chosen by name in Proiectez
const kindOf = w => { const t = w?.getTitle?.() || ''; return /^Ecran principal|– Sală$/.test(t) ? 'main' : /^Ecran scenă|– Scenă$/.test(t) ? 'stage' : null; };
const controlDisplayId = () => {
  const { BrowserWindow, screen } = EL;
  const c = BrowserWindow.getAllWindows().find(w => !w.isDestroyed() && w.isVisible() && !kindOf(w) && !w._extra && w.getBounds().width > 600);
  return c ? screen.getDisplayMatching(c.getBounds()).id : null;
};
// An installed shell from before 2026.11.23 makes these windows without "enableLargerThanScreen", so macOS keeps them
// under its menu bar (the bar showed on the projector at Peștera). Until the app is reinstalled, the hub opens its own
// copy of the screen with that option, over the whole monitor, and parks the old window (blank, hidden, closed with it).
let shellBig = null;
const shellHasBig = () => {
  if (shellBig !== null) return shellBig;
  try { shellBig = fs.readFileSync(require_main(), 'utf8').includes('enableLargerThanScreen'); } catch { shellBig = true; }
  return shellBig;
};
function require_main() {
  const c = [process.argv.find(a => /main\.cjs$/.test(a)), path.join(process.resourcesPath || '', 'app', 'main.cjs'), path.join(process.resourcesPath || '', 'app.asar', 'main.cjs')];
  return c.find(f => f && fs.existsSync(f)) || c[1];
}
function coverFor(kind, old) {
  const { BrowserWindow } = EL;
  if (old._cover && !old._cover.isDestroyed()) return old._cover;
  const url = old.webContents.getURL();
  if (!/^https?:/.test(url)) return null;
  const c = new BrowserWindow({ ...old.getBounds(), frame: false, backgroundColor: '#000000', show: false, hasShadow: false, roundedCorners: false,
    enableLargerThanScreen: true, fullscreenable: false, title: old.getTitle(),
    webPreferences: { contextIsolation: true, sandbox: true, backgroundThrottling: false } });
  c._betleem = true; c._isCover = true; c._old = old; old._cover = c; outWins[kind] = c;
  c.loadURL(url); c.once('ready-to-show', () => { c.showInactive(); placeOut(kind); });
  const park = () => { if (old.isDestroyed()) return; const u = old.webContents.getURL();
    if (/^https?:/.test(u)) { if (u !== c.webContents.getURL() && !c.isDestroyed()) c.loadURL(u); old.loadURL('about:blank'); }
    const wasFront = !!EL.BrowserWindow.getFocusedWindow() || old.isFocused();
    old.hide();
    if (wasFront) setTimeout(keepFront, 30); };
  old.webContents.on('did-navigate', park); old.on('show', () => setTimeout(park, 0));
  old.on('move', () => setTimeout(() => !c.isDestroyed() && placeOut(kind), 50));
  old.on('closed', () => { if (!c.isDestroyed()) c.destroy(); if (outWins[kind] === c) delete outWins[kind]; });
  c.on('closed', () => { if (!old.isDestroyed()) old.close(); });
  park();
  return c;
}
const wantScreenAt = { main: 0, stage: 0 };          // when the operator last asked for a screen with the button
const asked = kind => Date.now() - (wantScreenAt[kind] || 0) < 6000;
// 🖥 The stage screen opens by itself only on a monitor of its own: with one projector it would cover the hall (Peștera, 29 nov).
function stageRoom() {
  if (db.stageOff) return false;
  if (!EL) return true;
  const { screen } = EL, all = screen.getAllDisplays();
  if (db.screenPick.stage && all.some(d => d.id === db.screenPick.stage)) return true;
  const ctl = controlDisplayId(), mw = outWins.main && !outWins.main.isDestroyed() ? screen.getDisplayMatching(outWins.main.getBounds()).id : null;
  const hall = all.find(d => d.id === db.screenPick.main)?.id ?? mw ?? all.find(d => d.id !== ctl)?.id;
  return all.filter(d => d.id !== ctl && d.id !== hall).length > 0;
}
// 🖥 The same for the hall: with ONE extra monitor that was chosen for the Stage, the hall window must not open over it
// (it looked like „the hall keeps moving onto the stage screen”). It opens when SALĂ gets a monitor of its own.
function hallRoom() {
  if (!EL) return true;
  const { screen } = EL, all = screen.getAllDisplays(), ctl = controlDisplayId();
  if (db.screenPick.main && all.some(d => d.id === db.screenPick.main)) return true;
  const st = all.find(d => d.id === db.screenPick.stage)?.id;
  if (!st) return true;                                // no stage chosen: as before
  return all.filter(d => d.id !== ctl && d.id !== st).length > 0;
}
function hallNotWanted(w) {
  if (!w || w.isDestroyed()) return;
  setTimeout(() => { try { if (w._cover && !w._cover.isDestroyed()) w._cover.destroy(); if (!w.isDestroyed()) w.destroy(); } catch {} }, 0);
  const msg = JSON.stringify({ type: 'displays', note: 'Singurul ecran extern e ales pentru Scenă, de aceea n-am deschis Sala peste el. Alege un monitor la Ecrane → SALĂ (sau mută Scena).' });
  for (const ws of wss.clients) if (ws.readyState === 1) ws.send(msg);
}
// 🖥 a screen that opens (or the shell's window that hides) must never send Reverb behind another app (7 Dec, at church)
function keepFront() { try { const k = controlWin(); if (!k || k.isMinimized()) return; EL.app.focus?.({ steal: true }); k.focus(); } catch {} }
const controlWin = () => { try { return EL.BrowserWindow.getAllWindows().find(w => !w.isDestroyed() && w.isVisible() && !kindOf(w) && !w._betleem && w.getBounds().width > 600) || null; } catch { return null; } };
function stageNotWanted(w) {
  if (!w || w.isDestroyed()) return;
  const why = db.stageOff ? 'Ecranul de scenă e oprit (Ecrane → SCENĂ → alege un monitor ca să-l pornești).'
    : 'Ai un singur ecran pentru sală: n-am deschis Scena peste el. Dacă vrei Scena, alege-i monitorul în Ecrane → SCENĂ.';
  setTimeout(() => { try { if (w._cover && !w._cover.isDestroyed()) w._cover.destroy(); if (!w.isDestroyed()) w.destroy(); } catch {} }, 0);
  const msg = JSON.stringify({ type: 'displays', note: why }); for (const ws of wss.clients) if (ws.readyState === 1) ws.send(msg);
}
function placeOut(kind) {
  if (!EL) return;
  let w = outWins[kind]; if (!w || w.isDestroyed()) return;
  const { screen } = EL, all = screen.getAllDisplays();
  const named = db.screenPickName?.[kind] && all.find(x => x.label === db.screenPickName[kind]);   // a wireless TV comes back with a new id
  const d = ((w._small || w._old?._small) && all.find(x => x.id === controlDisplayId())) || all.find(x => x.id === db.screenPick[kind]) || named || screen.getDisplayMatching((w._old && !w._old.isDestroyed() ? w._old : w).getBounds());
  if (w.isFullScreen()) { w.once('leave-full-screen', () => setTimeout(() => placeOut(kind), 60)); w.setFullScreen(false); return; }
  if (d.id === controlDisplayId()) {                   // the same monitor as the program: a small window, never covering it
    w.setAlwaysOnTop(false); w.setBounds({ x: d.workArea.x + 40, y: d.workArea.y + 40, width: Math.round(d.workArea.width / 2), height: Math.round(d.workArea.width / 2 * 9 / 16) });
    // say why it is small (this looked like „the hall cut in half” on a Mac at Peștera)
    const msg = JSON.stringify({ type: 'displays', note: `${kind === 'main' ? 'Sala' : 'Scena'} e pe același monitor cu programul („${d.label || 'monitorul'}”), de aceea e o fereastră mică. Mută fereastra Reverb pe celălalt ecran sau alege monitorul în Ecrane → ${kind === 'main' ? 'SALĂ' : 'SCENĂ'}.` });
    for (const ws of wss.clients) if (ws.readyState === 1) ws.send(msg);
    return;
  }
  if (process.platform === 'darwin' && !w._isCover) {            // on a Mac always our own window: square corners (the shell's has round ones), over the menu bar
    const c = coverFor(kind, w); if (c) { if (!c.isVisible()) return; w = c; }
  }
  w.setBounds(d.bounds);
  if (process.platform === 'darwin') { w.setAlwaysOnTop(true, 'screen-saver'); w.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true }); }
  else w.setFullScreen(true);
  // Windows with two different scales (laptop 150 %, projector 100 %) can leave the window half over the projector: check twice
  if (process.platform !== 'darwin') for (const t of [500, 1500]) setTimeout(() => {
    if (w.isDestroyed()) return; const b = w.getBounds();
    if (Math.abs(b.x - d.bounds.x) > 2 || Math.abs(b.y - d.bounds.y) > 2 || Math.abs(b.width - d.bounds.width) > 2 || Math.abs(b.height - d.bounds.height) > 2) {
      w.setFullScreen(false); setTimeout(() => { if (w.isDestroyed()) return; w.setBounds(d.bounds); w.setBounds(d.bounds); w.setFullScreen(true); }, 80);
    }
  }, t);
  setTimeout(() => {
    if (w.isDestroyed() || w.isFullScreen()) return;
    w.setBounds(d.bounds);
    const b = w.getBounds();                         // macOS kept it under the menu bar: cover the monitor with our own window
    if (process.platform === 'darwin' && !w._isCover && (b.y > d.bounds.y || b.height < d.bounds.height)) { shellBig = false; placeOut(kind); }
  }, 400);
}
if (process.versions.electron) {
  import('electron').then(m => {
    EL = m.default?.screen ? m.default : m;
    const { app, BrowserWindow } = EL;
    keepAlive();
    // a screen window (hall, stage, side screens) that crashed reloads by itself; the control window is the shell's job
    app.on('render-process-gone', (_e, wc, d) => { try { if (d?.reason === 'clean-exit' || /control\.html/.test(wc.getURL())) return; logError('fereastra ' + wc.getURL().replace(/^.*\//, ''), new Error(d?.reason + ' ' + (d?.exitCode ?? ''))); setTimeout(() => { try { if (!wc.isDestroyed()) wc.reload(); } catch {} }, 800); } catch {} });
    const watch = w => {
      const kind = kindOf(w); if (!kind || w._betleem) return;
      // asked for with the button but no monitor of its own: a small window next to the program, never over the hall (7 Dec)
      if (kind === 'stage' && !stageRoom()) { if (!asked('stage')) { w._betleem = true; return stageNotWanted(w); } w._small = true; }
      if (kind === 'main' && !hallRoom()) { if (!asked('main')) { w._betleem = true; return hallNotWanted(w); } w._small = true; }
      w._betleem = true; outWins[kind] = w;
      // on its chosen monitor BEFORE it is shown (the shell first puts it where it thinks, sometimes over the program,
      // for a second), and the program keeps the keyboard: a screen that opens must not take the arrows away
      w.once('ready-to-show', () => { try { if (w._small || db.screenPick[kind] || db.screenPickName?.[kind]) placeOut(kind); } catch {} });
      w.on('show', () => setTimeout(() => { try { const c = controlWin(); if (c && !c.isMinimized() && !c.isFocused()) c.focus(); } catch {} }, 60));
      if (process.platform === 'darwin') w.on('enter-full-screen', () => setTimeout(() => placeOut(kind), 30));
      const settle = () => { if (w._small || db.screenPick[kind] || w.isFullScreen()) placeOut(kind); };
      w.once('ready-to-show', () => { setTimeout(settle, 300); setTimeout(settle, 1200); });
      setTimeout(settle, 900);
    };
    app.on('browser-window-created', (_e, w) => { watch(w); setTimeout(() => watch(w), 0); });
    // a monitor came or went (an AirPlay / Miracast TV connects): tell the control pages; the chosen one gets its screen back
    const changed = (d, added) => setTimeout(() => {
      const msg = JSON.stringify({ type: 'displays', added: added ? (d.label || 'Monitor nou') : '', removed: added ? '' : (d.label || '') });
      for (const ws of wss.clients) if (ws.readyState === 1) ws.send(msg);
      if (added) for (const k of ['main', 'stage']) if (db.screenPick[k] === d.id || (db.screenPickName?.[k] && db.screenPickName[k] === d.label)) {
        db.screenPick[k] = d.id; save();
        if (outWins[k] && !outWins[k].isDestroyed()) placeOut(k); else EL.ipcMain.emit('bnc:open-screen', {}, k, '');
      }
    }, 800);
    EL.screen.on('display-added', (_e, d) => { changed(d, true); setTimeout(extraScreensBack, 1200); });
    EL.screen.on('display-removed', () => setTimeout(extraScreensBack, 800));
    app.whenReady().then(() => setTimeout(extraScreensBack, 2500));
    EL.screen.on('display-removed', (_e, d) => changed(d, false));
    BrowserWindow.getAllWindows().forEach(watch);
  }).catch(e => logError('ferestrele de ecran', e));
}
/** the monitors with their own names (as in the Mac's / Windows' display settings) */
function displaysInfo() {
  if (!EL) return [];
  const { screen } = EL, cd = controlDisplayId(), on = k => outWins[k] && !outWins[k].isDestroyed() ? screen.getDisplayMatching(outWins[k].getBounds()).id : null;
  return screen.getAllDisplays().map((d, i) => ({ id: d.id, name: d.label || `Monitor ${i + 1}`, size: `${d.size.width}×${d.size.height}`,
    primary: d.id === screen.getPrimaryDisplay().id, control: d.id === cd, main: on('main') === d.id, stage: on('stage') === d.id,
    pick: Object.entries(db.screenPick).filter(([, v]) => v === d.id).map(([k]) => k),
    extra: Object.entries(extraWins).filter(([, w]) => w && !w.isDestroyed() && screen.getDisplayMatching(w.getBounds()).id === d.id).map(([k]) => k) }));
}
// 🖥 an extra screen (Laterale, Hol…) full screen on a monitor of this computer, an AirPlay / Miracast TV too.
// Remembered by the monitor's name, so a wireless TV that connects again gets its screen back.
const extraWins = {};                                  // screen id → BrowserWindow
function openExtra(sid) {
  const want = db.screenOn?.[sid], x = (db.screens || []).find(z => z.id === sid);
  const all = EL?.screen.getAllDisplays() || [], d = want && (all.find(z => z.label === want.name) || all.find(z => z.id === want.id));
  let w = extraWins[sid];
  if (!x || !d) { if (w && !w.isDestroyed()) w.destroy(); delete extraWins[sid]; return false; }
  if (!w || w.isDestroyed()) {
    w = extraWins[sid] = new EL.BrowserWindow({ ...d.bounds, frame: false, backgroundColor: '#000000', show: false, hasShadow: false, enableLargerThanScreen: true, roundedCorners: false,
      title: 'Ecran – ' + x.name, webPreferences: { contextIsolation: true, sandbox: true, backgroundThrottling: false } });
    w._extra = sid; w._betleem = true;
    w.loadURL(`http://127.0.0.1:${PORT}/ecran.html?s=${encodeURIComponent(sid)}&ecran`);
    w.once('ready-to-show', () => { w.showInactive(); });
    w.on('closed', () => { if (extraWins[sid] === w) delete extraWins[sid]; });
  }
  w.setBounds(d.bounds);
  if (process.platform === 'darwin') { w.setAlwaysOnTop(true, 'screen-saver'); w.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true }); }
  else w.setFullScreen(true);
  return true;
}
function extraScreensBack() { for (const sid of Object.keys(db.screenOn || {})) try { openExtra(sid); } catch (e) { logError('ecran în plus', e); } }
async function pickDisplay(kind, id) {
  db.screenPick[kind] = Number(id) || null;
  db.screenPickName ||= {}; db.screenPickName[kind] = EL?.screen.getAllDisplays().find(x => x.id === db.screenPick[kind])?.label || '';
  save();
  try { const F = path.join(DATA_DIR, 'settings.json'), st = JSON.parse(fs.readFileSync(F, 'utf8')); st[kind + 'Display'] = db.screenPick[kind]; fs.writeFileSync(F, JSON.stringify(st, null, 2)); } catch {}   // for the next start too
  if (!EL || !id) return;
  if (!outWins[kind] || outWins[kind].isDestroyed()) { EL.ipcMain.emit('bnc:open-screen', {}, kind, ''); await new Promise(r => setTimeout(r, 900)); }
  placeOut(kind);
}
