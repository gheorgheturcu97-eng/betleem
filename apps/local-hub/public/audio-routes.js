// 🎛 MD&TRACK etapa 12 (2026-12-02): audio routing with two buses, as on a church desk.
//   • 🔊 Sală: what the hall hears (the Master fader), on an output of the interface (usually 1-2);
//   • 🎧 In-ear: what the band hears in their in-ears, on another output (e.g. 3-4), with its own level.
// Every source (a track, the click, the pad, the spoken guide) goes to: both buses, only one, nowhere, or straight to one
// output (as before this stage: 'main', 's3', 'm5'). By default it follows its GROUP: Click & ghid → only in-ear,
// Voci and Trupa → both. A track can be set on its own (that wins over its group).
// When the interface has no separate in-ear output (a laptop, 2 outputs), the in-ear bus folds into the hall:
// everything that should be heard is heard on 1-2 once (never twice, so nothing gets 6 dB louder).
// One PRESET per interface (by its name): the church's 18-output interface and the laptop's speakers keep their own routing.
// Plain module, tested in Node (test/audio-routes.test.js).

export const GROUPS = {
  cue: { name: 'Click și ghid', hint: 'click, guide, numărătoare', def: 'inear' },
  voci: { name: 'Voci', hint: 'voci, BV, cor', def: 'sala+inear' },
  trupa: { name: 'Trupa', hint: 'tobe, bas, clape, chitare, pad…', def: 'sala+inear' },
};
export const SENDS = { 'sala+inear': '🔊+🎧 Sală și in-ear', sala: '🔊 Doar sală', inear: '🎧 Doar in-ear', none: '— Nicăieri' };
const DIRECT = /^(main|s\d+|m\d+)$/;

/** which group a source belongs to: '__click' / '__guide' / '__pad' or a track's name */
export function groupOf(key) {
  const k = String(key || '').toLowerCase();
  if (k === '__click' || k === '__guide') return 'cue';
  if (k === '__pad') return 'trupa';
  if (/click|guide|ghid|\bcue|count|metronom|numarat|tempo/.test(k)) return 'cue';
  if (/voc|vox|\bbv|bgv|choir|\bcor\b|voce|voci|lead|harm|soprano|alto|tenor/.test(k)) return 'voci';
  return 'trupa';
}

export const fold = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\(\w{4}:\w{4}\)/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
/** the preset's key for an interface: its name without the USB ids ("Scarlett 18i20 (1235:8215)" → "scarlett 18i20") */
export const presetKey = label => fold(label) || 'implicit';

/** a new interface: in-ear on 3-4 when it has 4 outputs or more, else folded into the hall */
export function defaultPreset(outCount = 2) {
  return { sala: 'main', inear: outCount >= 4 ? 's3' : null, inearVol: 1, groups: {}, tracks: {} };
}

/**
 * The routing kept before this stage (prefs.routes + prefs.masterOut, one output per source) → a preset that sounds
 * exactly the same: no in-ear bus (folded), and the sources that had their own output keep it as a direct output.
 */
export function fromLegacy(routes = {}, masterOut = 'main') {
  const p = { ...defaultPreset(2), sala: DIRECT.test(masterOut || '') ? masterOut : 'main' };
  for (const [k, v] of Object.entries(routes || {})) if (DIRECT.test(v || '') && v !== 'main') p.tracks[k] = v;
  // before, everything not on its own output went to 1-2 (click included): with the in-ear bus folded, that is still so
  for (const g of Object.keys(GROUPS)) p.groups[g] = 'sala+inear';
  return p;
}

/** clean a stored preset (old or hand-edited prefs never break the sound) */
export function cleanPreset(p, outCount = 2) {
  const d = defaultPreset(outCount); if (!p || typeof p !== 'object') return d;
  const ok = v => typeof v === 'string' && (v in SENDS || DIRECT.test(v));
  const out = { sala: DIRECT.test(p.sala || '') ? p.sala : 'main', inear: DIRECT.test(p.inear || '') ? p.inear : null,
    inearVol: Number.isFinite(+p.inearVol) ? Math.max(0, Math.min(1.5, +p.inearVol)) : 1, groups: {}, tracks: {} };
  for (const g of Object.keys(GROUPS)) if (p.groups?.[g] in SENDS) out.groups[g] = p.groups[g];
  for (const [k, v] of Object.entries(p.tracks || {})) if (ok(v)) out.tracks[String(k).toLowerCase()] = v;
  return out;
}

/** true when the in-ear bus has no output of its own (none chosen, or the same as the hall) */
export const folded = p => !p.inear || p.inear === p.sala;

/** 🎧 18 Dec 2026 (the owner): an in-ear on ONE mono output is the click & guide line to the desk (as with Ableton: the
 *  track on one output, click + guide on the other), so the band and the voices go only to the hall by default there.
 *  In-ear on a stereo pair (3-4 = the band's in-ears) keeps the band in it, as before. A group or track set by hand wins. */
export const groupDef = (p, g) => (g !== 'cue' && /^m\d+$/.test(p?.inear || '') && !folded(p) ? 'sala' : GROUPS[g].def);

/** what a source does: { direct: 'm5' } or { sala: bool, inear: bool }, after folding; `how` says why (for the screen) */
export function routeOf(p, key) {
  const k = String(key || '').toLowerCase(), g = groupOf(k);
  const own = p.tracks?.[k], v = own || p.groups?.[g] || groupDef(p, g);
  if (DIRECT.test(v) && v !== p.sala) return { direct: v, how: own ? 'track' : 'grup', group: g, value: v };
  const wantSala = v === 'sala+inear' || v === 'sala' || v === p.sala, wantInear = v === 'sala+inear' || v === 'inear';
  if (folded(p)) return { sala: wantSala || wantInear, inear: false, how: own ? 'track' : 'grup', group: g, value: v, foldedIn: wantInear && !wantSala };
  return { sala: wantSala, inear: wantInear, how: own ? 'track' : 'grup', group: g, value: v };
}

/** a short label for a source's route ("🔊+🎧", "🎧", "OUT 5") */
export function routeLabel(r, outName = o => o) {
  if (r.direct) return outName(r.direct);
  return r.sala && r.inear ? '🔊+🎧' : r.sala ? (r.foldedIn ? '🔊 (in-ear pe sală)' : '🔊') : r.inear ? '🎧' : '—';
}

/** outputs used by both a bus and something else (a warning on screen, e.g. in-ear on 3-4 and a track on Mono 3) */
export function clashes(p, keys) {
  const used = n => { const m = /^m(\d+)$/.exec(n), s = /^s(\d+)$/.exec(n); return n === 'main' ? [1, 2] : m ? [+m[1]] : s ? [+s[1], +s[1] + 1] : []; };
  const inear = folded(p) ? [] : used(p.inear), out = [];
  if (inear.some(x => used(p.sala).includes(x))) out.push({ a: '🔊 Sală', b: '🎧 In-ear' });
  for (const k of keys) { const r = routeOf(p, k); if (r.direct && inear.some(x => used(r.direct).includes(x))) out.push({ a: k, b: '🎧 In-ear' }); }
  return out;
}
