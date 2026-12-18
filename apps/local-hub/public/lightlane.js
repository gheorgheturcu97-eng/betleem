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

/** 💡 The scene a slide wants (18 Dec 2026, the owner: „pun lumina pe secțiune și nu mai pornește cea de la slide-uri pe rând”).
 *  The LAST thing set wins, as you go down the song: a scene on this very slide; else the nearest slide before it that has
 *  one, unless the section on screen began after that slide (then the section's scene); else the section's; else the moment's.
 *  Before, the section's scene always beat a scene set on an earlier slide, so a build-up (slide 5 → Alb, slide 6 keeps it)
 *  fell back to the section's colour on the very next slide.
 *  slides = [{ label }], slideLights = { index: sceneId }, lights = the song's { section: sceneId }, light = the moment's. */
export function slideScene({ slides = [], slide = 0, slideLights = {}, lights = null, light = '' } = {}) {
  const own = slideLights?.[slide]; if (own) return own;
  const label = slides[slide]?.label || '';
  let b = -1, prev = ''; for (const [k, v] of Object.entries(slideLights || {})) if (v && +k < slide && +k > b) { b = +k; prev = v; }
  const sec = label ? forSection(lights, label) : '';
  let start = slide; while (start > 0 && (slides[start - 1]?.label || '') === label) start--;   // where this section began
  if (sec && (!prev || b < start)) return sec;
  return prev || sec || light || '';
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

/** seconds until the pulse changes next (lit → dark or dark → lit) */
export function nextIn(t, g, fx) {
  if (!g?.bar || !fx) return Infinity;
  const beat = g.bar / (g.beats || 4), unit = fx === 'bar' ? g.bar : fx === 'beat' ? beat : beat / 2, half = fx === 'bar' ? beat : unit / 2;
  const pos = Math.max(0, t - (g.off || 0)) % unit;
  return pos < half ? half - pos : unit - pos;
}

// 🎆 light games, in tempo, with the colour scenes the church already has
export const GAMES = { pulse: 'Puls', two: 'Două culori', rainbow: 'Curcubeu', random: 'La întâmplare' };
/** only the colour scenes: not the dark one, not „Scenă” / „Sala” (no colour of their own) */
export const colourScenes = scenes => (scenes || []).filter(z => /^#[0-9a-f]{6}$/i.test(z.color || '') && !/^#(000000|ffffff)$/i.test(z.color) && z.id !== darkScene(scenes)?.id && !/^(scen[ăa]|sala|alb)(?![a-zăâîșț])/i.test(String(z.name || '').trim()));
/**
 * The scene to send at step n of the pulse (n even = a beat starts, n odd = its dark half), or '' = nothing now.
 *   ctx: { base (the scene lit now), two: [a, b], colours: [ids], dark }
 */
export function gameStep(mode, n, { base = '', two = [], colours = [], dark = '', prev = '' } = {}) {
  const k = Math.floor(n / 2), even = n % 2 === 0;
  if (mode === 'pulse') return even ? base : dark;
  if (!even) return '';
  if (mode === 'two') { const [a, b] = two.length >= 2 ? two : [base, colours.find(c => c !== base) || '']; return (k % 2 ? b : a) || ''; }
  if (mode === 'rainbow') return colours.length ? colours[k % colours.length] : '';
  if (mode === 'random') { if (!colours.length) return ''; const r = x => (Math.imul(x + 1, 2654435761) >>> 0) % colours.length; let i = r(k); if (colours.length > 1 && colours[i] === prev) i = (i + 1) % colours.length; return colours[i]; }
  return '';
}

// ⇄ two colours taking turns in tempo (the room is never dark): the effect of a section is 'bar' (pulse, as above) or
// 'bar2>sceneId' = every two bars the section's colour and that scene change places.
export const RATES = { bar4: 'la 4 măsuri', bar2: 'la 2 măsuri', bar: 'la fiecare măsură', beat: 'pe fiecare timp', half: 'pe optimi' };
/** 'bar' → { rate: 'bar', partner: '' } · 'bar2>op192-5' → { rate: 'bar2', partner: 'op192-5' } · anything else → null */
export function parseFx(v) { const m = /^(bar4|bar2|bar|beat|half)(?:>([\w-]{1,60}))?$/.exec(String(v || '')); return m ? { rate: m[1], partner: m[2] || '' } : null; }
/** the rate of a pulse with the dark scene: only 'bar', 'beat', 'half' exist there */
export const pulseRate = rate => rate === 'bar4' || rate === 'bar2' ? 'bar' : rate;
/** Which of the two colours now (k even = the section's own, odd = the other) and in how many seconds they change.
 *  null = no tempo, or too fast to send. */
export function alt(t, g, rate) {
  if (!g?.bar || !RATES[rate]) return null;
  const beat = g.bar / (g.beats || 4), u = rate === 'bar4' ? g.bar * 4 : rate === 'bar2' ? g.bar * 2 : rate === 'bar' ? g.bar : rate === 'beat' ? beat : beat / 2;
  if (u < 0.14) return null;
  const pos = Math.max(0, t - (g.off || 0)) + 1e-6, k = Math.floor(pos / u);
  return { k, next: (k + 1) * u - pos + 1e-6 };
}
