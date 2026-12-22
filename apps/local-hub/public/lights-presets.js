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

// 🔌 22 Dec 2026: the church's lights through a DMX node (Art-Net) instead of the desk: the same lights, the same 33 scenes
// with the same MIDI notes as on the Eurolite desk (docs/LUMINI-CONCERT.md, „cum programezi cele 24 de scene”), so every
// moment of a program that starts a desk scene starts the same light through the node, with nothing to redo.
// Scanner 1 = DMX 1–8 (EDX-4RT dimmers, halogen), the LED bars on 017 (3 channels R G B).
const BT_FIX = [['bt-sala', 'Sala', 1], ['bt-fs', 'Fundal stânga', 3], ['bt-fd', 'Fundal dreapta', 4], ['bt-f5', 'Față stânga', 5],
  ['bt-f6', 'Față stânga-mijloc', 6], ['bt-f7', 'Față mijloc', 7], ['bt-f8', 'Față dreapta', 8]];
const BT_GROUPS = [['btg-sala', 'Sala', ['bt-sala']], ['btg-fundal', 'Fundal', ['bt-fs', 'bt-fd']], ['btg-fata', 'Față', ['bt-f5', 'bt-f6', 'bt-f7', 'bt-f8']],
  ['btg-scena', 'Scenă', ['bt-fs', 'bt-fd', 'bt-f5', 'bt-f6', 'bt-f7', 'bt-f8']], ['btg-bare', 'Bare LED', ['bt-bare']],
  ['btg-toate', 'Toate', ['bt-sala', 'bt-fs', 'bt-fd', 'bt-f5', 'bt-f6', 'bt-f7', 'bt-f8', 'bt-bare']]];
const C = { auriu: [100, 45, 0], albcald: [100, 55, 15], albastru: [0, 0, 100], albdes: [0, 50, 100], rosu: [100, 0, 0], violet: [50, 0, 100], magenta: [100, 0, 100], turcoaz: [0, 100, 100] };
const CN = { auriu: 'Auriu', albcald: 'Alb cald', albastru: 'Albastru', albdes: 'Albastru deschis', rosu: 'Roșu', violet: 'Violet', magenta: 'Magenta', turcoaz: 'Turcoaz' };
// [id of the desk scene, name, note, sala, [fundal st, dr], [față 5 6 7 8], [R G B] %]
const BT_SCENES = [
  ['r-stins', 'Stins', 0, 0, [0, 0], [0, 0, 0, 0], [0, 0, 0]],
  ['r-scena', 'Scenă', 1, 0, [100, 100], [100, 100, 100, 100], [0, 0, 0]],
  ['r-sala', 'Sală', 2, 100, [5, 5], [5, 5, 5, 5], [0, 0, 0]],
  ['r-ambele', 'Scenă + Sală', 3, 100, [100, 100], [100, 100, 100, 100], [0, 0, 0]],
  ['r-lat-dr', 'Scenetă dreapta', 4, 0, [5, 40], [5, 5, 5, 100], [0, 0, 0]],
  ['r-lat-st', 'Scenetă stânga', 5, 0, [40, 5], [100, 5, 5, 5], [0, 0, 0]],
  ['r-predica', 'Predică (scenă + sala puțin)', 6, 30, [40, 40], [100, 100, 100, 100], [0, 0, 0]],
  ['r-colinde', 'Colinde (sală + scenă + bare calde)', 7, 100, [100, 100], [100, 100, 100, 100], C.auriu],
  ...['auriu', 'albcald', 'albastru', 'albdes', 'rosu', 'violet', 'magenta', 'turcoaz'].map((k, i) => [`r-${k}-scena`, CN[k] + ' + scenă', 8 + i, 0, [5, 5], [70, 70, 70, 70], C[k]]),
  ...['auriu', 'albcald', 'albastru', 'albdes', 'rosu', 'violet', 'magenta', 'turcoaz'].map((k, i) => [`r-${k}`, CN[k] + ' (doar culoare)', 16 + i, 0, [5, 5], [5, 5, 5, 5], C[k]]),
  ['r-pornire', 'Pornire (sală + fundal ușor)', 24, 80, [30, 30], [5, 5, 5, 5], [30, 17, 4]],
  ...['albastru', 'albdes', 'rosu', 'violet', 'magenta', 'turcoaz', 'albcald'].map((k, i) => [`r-tot-${k}`, 'Sală + scenă + ' + CN[k], 25 + i, 100, [100, 100], [100, 100, 100, 100], C[k]]),
  ['r-orbire', 'Orbire (tot la maxim)', 32, 100, [100, 100], [100, 100, 100, 100], [100, 100, 100]],
];
const hex2 = v => Math.round(v * 255).toString(16).padStart(2, '0');
/** fixtures, groups and scenes of the church's lights, ready to send to the hub (dmxFixture / dmxGroup / dmxScene) */
export function betleemDmx() {
  const fixtures = [...BT_FIX.map(([id, name, address]) => ({ id, name, profile: 'generic-dimmer', mode: '1 canal', universe: 1, address })),
    { id: 'bt-bare', name: 'Bare LED', profile: 'generic-rgb', mode: '3 canale', universe: 1, address: 17 }];
  const groups = BT_GROUPS.map(([id, name, fx]) => ({ id, name, fixtures: fx }));
  const scenes = BT_SCENES.map(([src, name, n, sala, fd, fa, rgb]) => {
    const peak = Math.max(...rgb), lit = [['bt-sala', sala], ['bt-fs', fd[0]], ['bt-fd', fd[1]], ['bt-f5', fa[0]], ['bt-f6', fa[1]], ['bt-f7', fa[2]], ['bt-f8', fa[3]]];
    const items = lit.map(([fixture, v]) => ({ fixture, intensity: v / 100 }));
    items.push(peak ? { fixture: 'bt-bare', intensity: peak / 100, color: '#' + rgb.map(v => hex2(v / peak)).join('') } : { fixture: 'bt-bare', intensity: 0 });
    return { id: 'dmx-' + src, name, color: peak ? '#' + rgb.map(v => hex2(v / peak)).join('') : sala || fa[0] ? '#f2e2b8' : '#333333',
      midi: { type: 'note', ch: 1, n }, fadeIn: 3, fadeOut: 3, items };
  });
  return { fixtures, groups, scenes };
}
