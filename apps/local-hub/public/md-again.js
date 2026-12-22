// ↺ MD&TRACK (2026-12-22): „Încă o dată”: the band repeats a section live. The tracks are fixed audio, so a repeat is a
// jump back in real time: at the section's end the tracks go back to its start, on the audio clock (the same jump as
// Shift+clic), the lyrics go back with them. Pressed again = one more time (×2, ×3…). Unlike 🔁 Buclă (until pressed
// again) it stops by itself and the song goes on. Nothing in the song or the program is changed.
// Plain module, tested in Node (test/md-again.test.js).

export const MAX_AGAIN = 9;
const near = (x, y) => Math.abs(x - y) < 0.05;

/** one more time on this section (blk = { start, end, label }); another section starts its own count */
export function addAgain(state, blk) {
  if (!blk || !(blk.end > blk.start + 0.2)) return state || null;
  if (state && near(state.a, blk.start)) return { ...state, b: blk.end, left: Math.min(MAX_AGAIN, state.left + 1) };
  return { a: blk.start, b: blk.end, label: blk.label || '', left: 1 };
}
/** one less time (the press under ×1 takes it off) */
export function lessAgain(state) { return state && state.left > 1 ? { ...state, left: state.left - 1 } : null; }
/** the jump back happened: what is left */
export const landedAgain = state => lessAgain(state);
/** can the jump still wait for the section's end, with the tracks at t? (in it, or before it: a section further on) */
export const againHolds = (state, t) => !!state && t < state.b - 0.01;
/** a move (a seek, a jump) to t keeps the repeat only inside its section, its start included; anywhere else drops it */
export const keepsAgain = (state, t) => !!state && (near(t, state.a) || (t >= state.a - 0.3 && t < state.b - 0.01));
/** the badge on the section: „↺ ×2” */
export const againBadge = state => state ? '↺ ×' + state.left : '';
/** what the screen says */
export const againSay = state => state ? `↺ „${state.label || 'secțiunea'}” încă ${state.left === 1 ? 'o dată' : state.left + ' ori'}, la final` : '↺ fără repetare';
