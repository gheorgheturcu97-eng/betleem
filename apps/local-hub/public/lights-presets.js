// 💡 Ready-made MIDI light scenes for a lighting desk that changes scene on a MIDI note.
// Eurolite DMX Operator 192 (and its clones): note = (bank − 1) × 8 + (scene − 1), on the desk's MIDI channel.
// The order is the one programmed at Betleem (docs/LUMINI-CONCERT.md): 1 the stage projectors, 2 the hall, then colours.
// The ids are fixed, so pressing the button again rewrites the same 16 buttons instead of adding new ones.

export const OPERATOR_192 = [
  ['Scenă (proiectoare)', '#fff3c4'], ['Sala', '#9fb6cc'], ['Roșu', '#ff0000'], ['Portocaliu', '#ff6a00'],
  ['Auriu', '#ffb300'], ['Galben', '#ffe600'], ['Verde', '#00d000'], ['Turcoaz', '#00e5e5'],
  ['Albastru deschis', '#4da6ff'], ['Albastru', '#0040ff'], ['Violet', '#8a2be2'], ['Magenta', '#ff00ff'],
  ['Roz', '#ff6fa8'], ['Alb cald', '#ffd8a8'], ['Alb', '#ffffff'], ['Stins', '#333333'],
];

/** the 16 scenes, as saveLightScene wants them; `ch` = the desk's MIDI channel (1–16) */
export function operator192Scenes(ch = 1) {
  const c = Math.max(1, Math.min(16, Math.round(Number(ch)) || 1));
  return OPERATOR_192.map(([name, color], n) => ({
    id: 'op192-' + n, name, color, fade: 0,
    msgs: [{ type: 'note', ch: c, n, v: 127 }],
    bank: Math.floor(n / 8) + 1, scene: (n % 8) + 1,
  }));
}

// 🗣 how a colour is said: „ambianța roșie”, „ledurile pe albastră”, „mov” → the name of the colour scene (folded, no diacritics)
export const COLOR_WORDS = {
  'rosu': ['rosu', 'rosie', 'rosii', 'red'], 'portocaliu': ['portocaliu', 'portocalie', 'portocalii', 'oranj', 'orange'],
  'auriu': ['auriu', 'aurie', 'aurii', 'aur', 'gold'], 'galben': ['galben', 'galbena', 'galbene', 'yellow'],
  'verde': ['verde', 'verzi', 'green'], 'turcoaz': ['turcoaz', 'turcoaza', 'cyan'],
  'albastru deschis': ['albastru deschis', 'albastra deschis', 'albastru deschisa', 'bleu', 'bleo', 'azuriu', 'azurie'],
  'albastru': ['albastru', 'albastra', 'albastre', 'blue'], 'violet': ['violet', 'violeta', 'mov', 'purple'],
  'magenta': ['magenta', 'fucsia', 'ciclam'], 'roz': ['roz', 'pink'],
  'alb cald': ['alb cald', 'alba calda', 'alb calda', 'calda', 'cald'], 'alb': ['alb', 'alba', 'albe', 'white'],
};
const foldName = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
/** „roșie” → 'rosu'; a word that is no colour → '' */
export function colorKey(words) {
  const w = foldName(words);
  for (const [k, list] of Object.entries(COLOR_WORDS)) if (list.includes(w)) return k;
  return '';
}
/** the light scene for a spoken colour: exactly its name, or a name that starts with it („Roșu cald”) */
export function colorScene(words, scenes = []) {
  const k = colorKey(words); if (!k) return null;
  return scenes.find(z => foldName(z.name) === k) || scenes.find(z => foldName(z.name).startsWith(k + ' ') && !colorKey(foldName(z.name)) ) || null;
}

// 🎨 the LEDs follow the background: the colour scene closest to the background's colour
const hsv = hex => {
  const n = parseInt(String(hex).slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0; if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s: mx ? d / mx : 0, v: mx };
};
const toHex = ({ r, g, b }) => '#' + [r, g, b].map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
/** pixels (RGBA, as from a canvas) → the colour the eye takes from the picture: the bright, coloured parts weigh more
 *  than the dark or grey ones (a dark background with an orange glow is „orange”). */
export function dominantColor(data) {
  let r = 0, g = 0, b = 0, w = 0, lum = 0, n = 0;
  for (let i = 0; i + 3 < data.length; i += 4) {
    const R = data[i], G = data[i + 1], B = data[i + 2], mx = Math.max(R, G, B), mn = Math.min(R, G, B);
    const s = mx ? (mx - mn) / mx : 0, k = 0.05 + s * s * (mx / 255) * 4;
    r += R * k; g += G * k; b += B * k; w += k; lum += mx; n++;
  }
  if (!w) return null;
  return { hex: toHex({ r: r / w, g: g / w, b: b / w }), bright: n ? lum / n / 255 : 0 };
}
/** a background colour → the scene to run: a coloured background → the colour scene of the nearest hue; a white or cream
 *  background → „Alb” / „Alb cald”; a dark grey one (nothing to take from it) → null, the lights stay as they are.
 *  Only the colour scenes count (not „Scenă”, „Sala”, „Stins”). */
export function sceneForColor(hex, scenes = [], bright = 1) {
  if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return null;
  const c = hsv(hex), colour = scenes.filter(z => colorKey(foldName(z.name)) && /^#[0-9a-f]{6}$/i.test(z.color || ''));
  const named = k => colour.find(z => colorKey(foldName(z.name)) === k);
  if (c.s < 0.22) {
    if (Math.max(c.v, bright) < 0.35) return null;
    return (c.h < 60 && c.s > 0.08 ? named('alb cald') : named('alb')) || named('alb') || null;
  }
  let best = null, bd = 1e9;
  for (const z of colour) {
    const k = colorKey(foldName(z.name)); if (k === 'alb' || k === 'alb cald') continue;
    const q = hsv(z.color); let d = Math.abs(q.h - c.h); d = Math.min(d, 360 - d);
    d += Math.abs(q.s - c.s) * 25;                           // the pale ones (roz, albastru deschis) for pale backgrounds
    if (d < bd) { bd = d; best = z; }
  }
  return best;
}
