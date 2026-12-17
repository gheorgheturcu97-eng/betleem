// 🖥 Zonele calculatoarelor: Planificare · Proiecție · MD&TRACK · Lumini (docs/PLAN.md, Pasul 2++).
// Fiecare calculator își alege zonele (una sau mai multe); alegerea stă pe el, în Documents/Betleem/zone.json
// (nu în settings.json: acela e rescris de aplicația Electron). Implicit: toate zonele = exact ca înainte.
// „Poate duce” = zonele pe care le preia ca rezervă când calculatorul cu zona lipsește.
// Z1: doar alegerea și starea (cine are ce, online sau nu). Nimic nu pornește sau nu se oprește încă după zone.
import fs from 'node:fs';
import path from 'node:path';
import nodeOs from 'node:os';

export const ZONES = [
  { id: 'plan', label: 'Planificare', icon: '🗓' },
  { id: 'proiectie', label: 'Proiecție', icon: '🖥' },
  { id: 'md', label: 'MD&TRACK', icon: '🎚' },
  { id: 'lumini', label: 'Lumini', icon: '💡' },
];
const IDS = ZONES.map(z => z.id);
export const ONLINE_MS = 12000;                       // as in peerList(): a beat every 3 s, 4 missed = offline
const KEEP_MS = 60 * 60000;                           // an offline computer stays in the list for an hour

/** only known zone ids, each once, in the fixed order */
export const cleanZones = v => Array.isArray(v) ? IDS.filter(id => v.includes(id)) : [];

/** what this computer has: RAM (GB), cores, load (0–1, per core; 0 on Windows), monitors (0 = unknown: not in the app) */
export function capacity(os = nodeOs, displays = () => 0) {
  const cpus = os.cpus()?.length || 1;
  let d = 0; try { d = Math.max(0, Number(displays()) || 0); } catch {}
  return { ram: Math.round(os.totalmem() / 2 ** 30), cpus, load: Math.round(Math.min(1, (os.loadavg()[0] || 0) / cpus) * 100) / 100, displays: d };
}

/** an Origin that may change the zones from a page: this computer or the church network (private addresses) */
export function lanOrigin(o) {
  try {
    const h = new URL(o).hostname;
    return /^(localhost|127\.0\.0\.1|\[::1\])$/.test(h) || /^10\./.test(h) || /^192\.168\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h) || /\.local$/.test(h);
  } catch { return false; }
}

export function createZones({ dataDir, os = nodeOs, now = Date.now, log = () => {}, displays = () => 0 }) {
  const file = path.join(dataDir, 'zone.json');
  let cfg = { zones: IDS.slice(), can: [], chosen: false };
  try {
    const j = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (Array.isArray(j.zones)) cfg = { zones: cleanZones(j.zones), can: cleanZones(j.can), chosen: true };
  } catch {}
  const save = () => { try { fs.writeFileSync(file, JSON.stringify({ zones: cfg.zones, can: cfg.can }, null, 2)); } catch (e) { log('zonele calculatorului', e); } };

  return {
    /** this computer: its zones, what it can carry, whether somebody chose (false = all, as before) */
    state: () => ({ zones: cfg.zones.slice(), can: cfg.can.slice(), chosen: cfg.chosen, cap: capacity(os, displays) }),
    has: id => cfg.zones.includes(id),
    /** a choice from 🖥: at least one zone; „poate duce” never repeats a zone it already has */
    set({ zones, can } = {}) {
      const z = zones === undefined ? cfg.zones : cleanZones(zones);
      if (!z.length) return { ok: false, error: 'Alege cel puțin o zonă pentru acest calculator' };
      cfg = { zones: z, can: cleanZones(can === undefined ? cfg.can : can).filter(id => !z.includes(id)), chosen: true };
      save(); return { ok: true, ...this.state() };
    },
    /** added to the UDP beat every 3 s (small: a few bytes) */
    beat: () => { const c = capacity(os, displays); return { zones: cfg.zones, can: cfg.can, cap: { ram: c.ram, cpus: c.cpus, displays: c.displays } }; },
    /** read from another computer's beat (anything odd is dropped; old versions send nothing = all zones) */
    fromBeat: m => ({
      zones: Array.isArray(m.zones) ? cleanZones(m.zones) : IDS.slice(), can: cleanZones(m.can), zonesKnown: Array.isArray(m.zones),
      cap: { ram: Math.max(0, Math.min(4096, Number(m.cap?.ram) || 0)), cpus: Math.max(0, Math.min(512, Number(m.cap?.cpus) || 0)), displays: Math.max(0, Math.min(16, Number(m.cap?.displays) || 0)) },
    }),
    /** every computer: this one first, then the ones seen in the last hour (online = seen in the last 12 s) */
    list(peers, self) {
      const t = now(), s = this.state();
      const me = { ...self, here: true, online: true, zones: s.zones, can: s.can, chosen: s.chosen, cap: s.cap };
      const others = [...peers.entries()].filter(([, p]) => t - p.seen < KEEP_MS)
        .map(([id, p]) => ({ id, name: p.name, church: p.church, url: `http://${p.address}:${p.port}`, online: t - p.seen < ONLINE_MS,
          zones: p.zones || IDS.slice(), can: p.can || [], zonesKnown: !!p.zonesKnown, cap: p.cap || null, version: p.version || '' }))
        .sort((a, b) => b.online - a.online || a.name.localeCompare(b.name));
      return [me, ...others];
    },
    /** for every zone: the online computers that have it, and the ones that can carry it */
    who(list) {
      return Object.fromEntries(ZONES.map(z => [z.id, {
        has: list.filter(c => c.online && c.zones.includes(z.id)).map(c => c.name),
        can: list.filter(c => c.online && c.can.includes(z.id)).map(c => c.name),
      }]));
    },
  };
}

// ---- Z3: who does a command that needs a zone (the pages tell the hub which computer they are on and its zones)
/** the „iam” a page sends: which computer it runs on and that computer's zones (cleaned) */
export function cleanIam(m) {
  const id = String(m?.computer || '').replace(/[^a-z0-9-]/gi, '').slice(0, 64), name = String(m?.name || '').slice(0, 60);
  if (!id && !name) return null;
  return { id, name, zones: Array.isArray(m.zones) ? cleanZones(m.zones) : IDS.slice(), can: cleanZones(m.can) };
}

/** pages: [{ ref, pc: {id,name,zones,can} | null, local: bool, ok: bool (may control) }]
 *  → { targets: [ref…], how: 'zone' | 'can' | 'local' | 'all', who: name of the computer(s), warn: text or '' }.
 *  Never empty when some page may control: Sunday never stops because a computer is missing. */
export function pickTargets(pages, zone) {
  const ok = pages.filter(p => p.ok), label = ZONES.find(z => z.id === zone)?.label || zone;
  const names = list => [...new Set(list.map(p => p.pc?.name).filter(Boolean))].join(', ');
  const has = ok.filter(p => p.pc?.zones.includes(zone));
  if (has.length) return { targets: has.map(p => p.ref), how: 'zone', who: names(has), warn: '' };
  if (!ok.some(p => p.pc)) return { targets: ok.map(p => p.ref), how: 'all', who: '', warn: '' };   // old pages only: as before
  const can = ok.filter(p => p.pc?.can.includes(zone));
  if (can.length) return { targets: can.map(p => p.ref), how: 'can', who: names(can), warn: `⚠ Niciun calculator cu ${label} nu e conectat: o preia ${names(can)} (poate duce).` };
  const local = ok.filter(p => p.local);
  const t = local.length ? local : ok;
  return { targets: t.map(p => p.ref), how: local.length ? 'local' : 'all', who: names(t),
    warn: `⚠ Niciun calculator cu ${label} nu e conectat: comanda se face aici${names(t) ? ' (' + names(t) + ')' : ''}. Alege zona în 🖥.` };
}

/** connected pages shown in 🖥 even when the network hides the UDP beat: merged into list() by computer id / name */
export function mergeConnected(list, pcs) {
  const out = list.slice();
  for (const pc of pcs) {
    const hit = out.find(c => (pc.id && c.id === pc.id) || (!c.id && c.name === pc.name));
    if (hit) { hit.online = true; hit.joined = true; if (!hit.here) { hit.zones = pc.zones; hit.can = pc.can; hit.zonesKnown = true; } }
    else out.push({ id: pc.id, name: pc.name, church: '', url: '', online: true, joined: true, zones: pc.zones, can: pc.can, zonesKnown: true, cap: null });
  }
  return out;
}

/** 💡 etapa 11: what lights the stage or moves the tracks NOW is pressed only from the church network, never through the 🌐
 *  internet door (editing scenes and fixtures from home stays allowed). req = the connection's { viaDoor, lan }; none = the
 *  hub's own sockets (macros, the assistant on this computer). Returns the refusal, or ''. */
export const LIVE_ONLY = new Set(['md', 'lightScene', 'dmxGo', 'dmxBlackout', 'dmxMaster', 'dmxChannel', 'dmxChannelsOff', 'dmxGroupLevel', 'dmxIdentify', 'dmxAuto', 'dmxFxStop', 'dmxRelease', 'dmxEnable']);
export function churchOnly(type, req) {
  if (!req || !LIVE_ONLY.has(type)) return '';
  return req.viaDoor || !req.lan ? 'Luminile și track-urile se comandă doar din rețeaua bisericii.' : '';
}
