// 🎹 MD&TRACK etapa 11 (2026-12-02): MIDI for the music director: a pad, a foot switch or Ableton (IAC Driver) runs the
// transport, the sections, the click and the loop. „🎓 Învață”: press the action, then the button on the controller.
// The map is kept on this computer (the controller is plugged in here). A note / CC already used by a ⚡ command, a DMX
// scene or another action is shown before it is taken, so one button never does two things.
// Plain module, tested in Node (test/md-midi.test.js).

export const MD_ACTIONS = [
  { id: 'play', label: '▶ / ❚❚ Pornește / pauză' }, { id: 'stop', label: '⏹ Stop, la început' },
  { id: 'next', label: '⏭ Secțiunea următoare (la măsură)' }, { id: 'prev', label: '⏮ Secțiunea anterioară' },
  { id: 'loop', label: '🔁 Buclă pe secțiunea de acum' }, { id: 'again', label: '↺ Încă o dată secțiunea de acum (la finalul ei)' }, { id: 'click', label: '♩ Click pornit / oprit' }, { id: 'tap', label: '👆 Tap tempo' },
  ...Array.from({ length: 8 }, (_, k) => ({ id: 'sec' + (k + 1), label: `→ Secțiunea ${k + 1} a cântării (la măsură)` })),
];
const same = (a, b) => !!a && !!b && a.type === b.type && a.ch === b.ch && a.n === b.n;
/** a raw MIDI message → { type: 'note' | 'cc', ch (1–16), n } for a press (note on / CC > 0), else null */
export function midiPress(data) {
  const [st, n, v] = data || []; const kind = st & 0xf0;
  const type = kind === 0x90 && v > 0 ? 'note' : kind === 0xb0 && v > 0 ? 'cc' : ''; if (!type) return null;
  return { type, ch: (st & 0x0f) + 1, n };
}
export const midiLabel = m => m ? `${m.type === 'note' ? 'Nota' : 'CC'} ${m.n} · canalul ${m.ch}` : '—';
/** which MD&TRACK action this press runs (map: { actionId: { type, ch, n } }) */
export function actionFor(map, press) { return Object.entries(map || {}).find(([, m]) => same(m, press))?.[0] || null; }
/** who else already uses this press: [„⚡ Comanda X”, „💡 Scena Y”, „→ Secțiunea 2”] (except the action being learned) */
export function usedBy(press, { map = {}, macros = [], scenes = [], except = '' } = {}) {
  const out = [];
  for (const [id, m] of Object.entries(map)) if (id !== except && same(m, press)) out.push(MD_ACTIONS.find(a => a.id === id)?.label || id);
  for (const x of macros) if (same(x.midi, press)) out.push('⚡ ' + x.name);
  for (const x of scenes) if (same(x.midi, press)) out.push('💡 ' + x.name);
  return out;
}
/** clean a saved map (only known actions, valid numbers) */
export function cleanMap(map) {
  const out = {};
  for (const a of MD_ACTIONS) { const m = map?.[a.id]; if (m && (m.type === 'note' || m.type === 'cc') && m.ch >= 1 && m.ch <= 16 && m.n >= 0 && m.n <= 127) out[a.id] = { type: m.type, ch: m.ch | 0, n: m.n | 0 }; }
  return out;
}
