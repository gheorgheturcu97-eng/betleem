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
