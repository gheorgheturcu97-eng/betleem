// 🧠 Commands Reverb learns (9 Dec 2026, „programul va crește și va primi comenzi noi de îndată ce va fi folosit”).
// A short phrase that no direct command knew went to the AI (Ollama or Claude). When the AI did it with simple, safe
// tools (the screens, the look, the background, the lights, moving through the program), the phrase and those exact
// tool calls are kept: the next time the same phrase (any case, any diacritics) runs at once, without AI, for free.
// Every phrase that needed the AI is also written down (comenzi-noi.json, and sent to Reverb online when linked), so the
// one who makes the app can turn the frequent ones into real direct commands (src/quick.js) for every church.
import fs from 'node:fs';
import path from 'node:path';

const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[.,!?;„”"«»]/g, ' ').replace(/\s+/g, ' ').trim();
/** Tools whose effect is the same each time the phrase is said: safe to repeat without asking the AI again. */
export const LEARNABLE = new Set(['screen', 'navigate', 'show_message', 'countdown', 'play_media', 'run_command', 'timer',
  'toggle_prop', 'set_display', 'set_background', 'apply_look', 'open_place', 'lights_control', 'screens']);

export function createLearner(dataDir, { send = null, max = 400 } = {}) {
  const F = path.join(dataDir, 'comenzi-invatate.json'), LOG = path.join(dataDir, 'comenzi-noi.json');
  const read = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
  let learned = read(F, {});
  const keep = () => { try { fs.writeFileSync(F, JSON.stringify(learned, null, 1)); } catch {} };
  return {
    /** a phrase said before and done by the AI → the same calls, or null */
    route(said) {
      const k = fold(said), x = k && learned[k];
      if (!x || !Array.isArray(x.calls) || !x.calls.length) return null;
      x.used = (x.used || 0) + 1; x.last = new Date().toISOString(); keep();
      return { calls: x.calls, say: x.say || 'Gata.', learned: true };
    },
    /** after the AI answered: remember it (when it is short and safe) and write it down for the developer */
    note(said, result, { engine = '' } = {}) {
      const k = fold(said); if (!k || k.length > 90 || /\n/.test(said)) return false;
      const calls = (result?.done || []).filter(c => c && c.tool);
      const ok = !result?.error && !result?.confirm && calls.length > 0 && calls.length <= 4 && calls.every(c => LEARNABLE.has(c.tool));
      const log = read(LOG, []); log.push({ at: new Date().toISOString(), said: String(said).slice(0, 200), engine, calls, learned: ok });
      try { fs.writeFileSync(LOG, JSON.stringify(log.slice(-1000), null, 1)); } catch {}
      send?.({ text: `Comandă prin AI (${engine || 'AI'}): „${String(said).slice(0, 200)}” → ${calls.length ? calls.map(c => c.tool + ' ' + JSON.stringify(c.args)).join(' · ') : 'nimic făcut'}`.slice(0, 2000),
        place: ok ? 'învățată' : 'neînvățată', kind: 'idee' });
      if (!ok) return false;
      const say = String(result.reply || '').split(/(?<=[.!?])\s/)[0].slice(0, 120) || 'Gata.';
      learned[k] = { calls, say, at: new Date().toISOString(), used: 0 };
      const keys = Object.keys(learned);                       // only the most recent ones, so the file stays small
      if (keys.length > max) for (const old of keys.sort((a, b) => (learned[a].last || learned[a].at).localeCompare(learned[b].last || learned[b].at)).slice(0, keys.length - max)) delete learned[old];
      keep(); return true;
    },
    /** „uită comanda …”: a learned phrase that did the wrong thing goes away */
    forget(said) { const k = fold(said); if (!learned[k]) return false; delete learned[k]; keep(); return true; },
    list: () => learned,
  };
}
