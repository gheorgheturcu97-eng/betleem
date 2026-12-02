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

/** what this computer has: RAM (GB), cores, load (0–1, per core; 0 on Windows) */
export function capacity(os = nodeOs) {
  const cpus = os.cpus()?.length || 1;
  return { ram: Math.round(os.totalmem() / 2 ** 30), cpus, load: Math.round(Math.min(1, (os.loadavg()[0] || 0) / cpus) * 100) / 100 };
}

/** an Origin that may change the zones from a page: this computer or the church network (private addresses) */
export function lanOrigin(o) {
  try {
    const h = new URL(o).hostname;
    return /^(localhost|127\.0\.0\.1|\[::1\])$/.test(h) || /^10\./.test(h) || /^192\.168\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h) || /\.local$/.test(h);
  } catch { return false; }
}

export function createZones({ dataDir, os = nodeOs, now = Date.now, log = () => {} }) {
  const file = path.join(dataDir, 'zone.json');
  let cfg = { zones: IDS.slice(), can: [], chosen: false };
  try {
    const j = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (Array.isArray(j.zones)) cfg = { zones: cleanZones(j.zones), can: cleanZones(j.can), chosen: true };
  } catch {}
  const save = () => { try { fs.writeFileSync(file, JSON.stringify({ zones: cfg.zones, can: cfg.can }, null, 2)); } catch (e) { log('zonele calculatorului', e); } };

  return {
    /** this computer: its zones, what it can carry, whether somebody chose (false = all, as before) */
    state: () => ({ zones: cfg.zones.slice(), can: cfg.can.slice(), chosen: cfg.chosen, cap: capacity(os) }),
    has: id => cfg.zones.includes(id),
    /** a choice from 🖥: at least one zone; „poate duce” never repeats a zone it already has */
    set({ zones, can } = {}) {
      const z = zones === undefined ? cfg.zones : cleanZones(zones);
      if (!z.length) return { ok: false, error: 'Alege cel puțin o zonă pentru acest calculator' };
      cfg = { zones: z, can: cleanZones(can === undefined ? cfg.can : can).filter(id => !z.includes(id)), chosen: true };
      save(); return { ok: true, ...this.state() };
    },
    /** added to the UDP beat every 3 s (small: a few bytes) */
    beat: () => { const c = capacity(os); return { zones: cfg.zones, can: cfg.can, cap: { ram: c.ram, cpus: c.cpus } }; },
    /** read from another computer's beat (anything odd is dropped; old versions send nothing = all zones) */
    fromBeat: m => ({
      zones: Array.isArray(m.zones) ? cleanZones(m.zones) : IDS.slice(), can: cleanZones(m.can), zonesKnown: Array.isArray(m.zones),
      cap: { ram: Math.max(0, Math.min(4096, Number(m.cap?.ram) || 0)), cpus: Math.max(0, Math.min(512, Number(m.cap?.cpus) || 0)) },
    }),
    /** every computer: this one first, then the ones seen in the last hour (online = seen in the last 12 s) */
    list(peers, self) {
      const t = now(), s = this.state();
      const me = { ...self, here: true, online: true, zones: s.zones, can: s.can, chosen: s.chosen, cap: s.cap };
      const others = [...peers.values()].filter(p => t - p.seen < KEEP_MS)
        .map(p => ({ name: p.name, church: p.church, url: `http://${p.address}:${p.port}`, online: t - p.seen < ONLINE_MS,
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
