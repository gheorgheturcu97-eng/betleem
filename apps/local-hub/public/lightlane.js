// 💡 The lights row of MD & Track: every section of the song has its scene (the same links as in Proiecție:
// song.lights), and can pulse in the song's tempo; at the end of the song the lights can go out.
// Pure: what to show now. The page with the MIDI cable sends it.
export const FX = { '': 'Stă aprinsă (fără puls)', bar: 'Pulsează pe măsură (rar)', beat: 'Pulsează pe timp', half: 'Pulsează repede (pe optimi)' };
const base = l => String(l || '').trim().toLowerCase().replace(/\s*\d+$/, '');

/** the value linked to a section: its exact label first, then the same name without the number („Verse 2” → „Verse 1”) */
export function forSection(map, label) {
  if (!map || !label) return '';
  if (map[label]) return map[label];
  const b = base(label);
  for (const [k, v] of Object.entries(map)) if (v && base(k) === b) return v;
  return '';
}

/** The pulse at second t: { n, on }. g = { bar, beats, off } (seconds per bar, beats per bar, where bar 1 starts).
 *  One pulse = lit for the first half of its unit, dark for the second. null = no pulse (no tempo, or too fast to send). */
export function pulse(t, g, fx) {
  if (!g?.bar || !fx || !FX[fx] || t < (g.off || 0)) return null;
  const beat = g.bar / (g.beats || 4), unit = fx === 'bar' ? g.bar : fx === 'beat' ? beat : beat / 2, half = fx === 'bar' ? beat : unit / 2;
  if (half < 0.07) return null;
  const pos = t - (g.off || 0) + 1e-6, k = Math.floor(pos / unit), on = pos - k * unit < half;
  return { n: k * 2 + (on ? 0 : 1), on };
}

/** the scene that means „dark”: named Stins / Blackout / Off / Negru */
export const darkScene = scenes => (scenes || []).find(z => /^(stins|blackout|black|off|negru|întuneric|intuneric)\b/i.test(String(z.name || '').trim())) || null;

/** When the going out starts: a scene made of faders (CC) fades for `secs` before the end; buttons (notes) go at the end. */
export function endStart(dur, scene, secs = 4) {
  if (!dur || !scene) return Infinity;
  const fades = (scene.msgs || []).some(m => m.type === 'cc');
  return Math.max(0, dur - (fades ? secs : 0.2));
}
