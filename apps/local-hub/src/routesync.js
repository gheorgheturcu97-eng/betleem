// 🎛 R4b (2026-12-10): the audio routing (one preset per sound card, public/audio-routes.js) is a document of the church,
// kept by the hub (db.audioRoutes) and synced with the church's look (R2, reverb-sync.js `settings`), so the laptop and
// the Mac mini keep the same routing for the same interface. The key is the card's name without USB ids
// (AR.presetKey): a computer with another card applies nothing, it only shows that the church has a routing for card X.
// 'implicit' (the computer's default output) is never shared: it is different hardware on every computer.
import { cleanPreset } from '../public/audio-routes.js';

const MAX_CARDS = 30;
export const shareable = key => typeof key === 'string' && !!key.trim() && key !== 'implicit' && key.length <= 80;

/** the stored routes, cleaned (old or hand-edited data never breaks the sound) */
export function cleanRoutes(r) {
  const out = {};
  if (!r || typeof r !== 'object' || Array.isArray(r)) return out;
  for (const [k, p] of Object.entries(r)) { if (!shareable(k) || Object.keys(out).length >= MAX_CARDS) continue; out[k] = cleanPreset(p, 64); }
  return out;
}

/** one card's preset into the church's routes; false = not kept (the default output, bad key, too many cards) */
export function putRoute(routes, key, preset) {
  if (!shareable(key) || !preset || typeof preset !== 'object') return false;
  if (!(key in routes) && Object.keys(routes).length >= MAX_CARDS) return false;
  const p = cleanPreset(preset, 64);
  if (JSON.stringify(routes[key]) === JSON.stringify(p)) return false;
  routes[key] = p; return true;
}
