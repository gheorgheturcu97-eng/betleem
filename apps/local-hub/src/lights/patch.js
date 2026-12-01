// 💡 Patch: which light sits where. A fixture is
//   { id, name, profile (id), mode (name), universe (1…), address (1–512), limit?: { intensity: 0–100 } }
// Nothing goes out while the patch has errors: two lights on the same channels, an address past 512, a profile that
// does not exist or does not pass its own check.
import crypto from 'node:crypto';
import { findProfile, findMode, validateProfile } from './fixtures.js';

export const MAX_UNIVERSE = 63999;
const int = (v, lo, hi, d) => { const x = Math.round(Number(v)); return Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d; };

/** One fixture, cleaned (the values are kept as typed so validatePatch can say what is wrong). */
export function cleanFixture(f = {}) {
  const out = {
    id: String(f.id || crypto.randomUUID()).slice(0, 40), name: String(f.name || '').trim().slice(0, 40) || 'Lumină',
    profile: String(f.profile || '').slice(0, 80), mode: String(f.mode || '').slice(0, 60),
    universe: Math.round(Number(f.universe)), address: Math.round(Number(f.address)),
  };
  if (f.limit?.intensity != null) out.limit = { intensity: int(f.limit.intensity, 0, 100, 100) };
  return out;
}

/** How many channels a fixture takes (0 when its profile or mode is unknown). */
export function footprint(f, profiles) {
  const m = findMode(findProfile(profiles, f.profile), f.mode);
  return m ? m.channels.length : 0;
}

/** { ok, errors: [{ id, msg }] } — in Romanian, one line per problem. */
export function validatePatch(fixtures, profiles) {
  const errors = [], used = new Map(), badProfiles = new Map();
  const ids = new Set();
  for (const f of fixtures) {
    const say = msg => errors.push({ id: f.id, msg: `${f.name}: ${msg}` });
    if (ids.has(f.id)) say('apare de două ori'); ids.add(f.id);
    const p = findProfile(profiles, f.profile);
    if (!p) { say(`profilul „${f.profile}” nu există`); continue; }
    if (!badProfiles.has(p.id)) badProfiles.set(p.id, validateProfile(p));
    if (badProfiles.get(p.id).length) { say(`profilul „${p.model}” are greșeli (${badProfiles.get(p.id)[0]})`); continue; }
    const m = p.modes.find(x => x.name === f.mode);
    if (!m) { say(`modul „${f.mode}” nu există la ${p.model}`); continue; }
    if (!Number.isInteger(f.universe) || f.universe < 1 || f.universe > MAX_UNIVERSE) { say(`universul trebuie să fie între 1 și ${MAX_UNIVERSE}`); continue; }
    if (!Number.isInteger(f.address) || f.address < 1 || f.address > 512) { say('adresa trebuie să fie între 1 și 512'); continue; }
    const last = f.address + m.channels.length - 1;
    if (last > 512) { say(`ocupă ${f.address}–${last}, trece de 512`); continue; }
    for (let c = f.address; c <= last; c++) {
      const k = f.universe + ':' + c, other = used.get(k);
      if (other) { say(`se suprapune cu „${other.name}” la universul ${f.universe}, canalul ${c}`); break; }
    }
    for (let c = f.address; c <= last; c++) used.set(f.universe + ':' + c, f);
  }
  return { ok: !errors.length, errors };
}

/** For the map on screen: { universe: [fixture id or null] × 512 }. */
export function universeMap(fixtures, profiles) {
  const out = {};
  for (const f of fixtures) {
    const n = footprint(f, profiles); if (!n || !(f.universe >= 1)) continue;
    const row = (out[f.universe] ||= Array(512).fill(null));
    for (let c = f.address; c < f.address + n && c <= 512; c++) if (c >= 1) row[c - 1] ??= f.id;
  }
  return out;
}

/** The first address where `count` channels fit in a universe (0 = no room). */
export function freeAddress(fixtures, profiles, universe, count, skipId) {
  const row = universeMap(fixtures.filter(f => f.id !== skipId), profiles)[universe] || Array(512).fill(null);
  for (let a = 1; a + count - 1 <= 512; a++) {
    let free = true; for (let c = a; c < a + count; c++) if (row[c - 1]) { free = false; a = c; break; }
    if (free) return a;
  }
  return 0;
}
