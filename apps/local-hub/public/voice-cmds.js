// 🎙 MD&TRACK etapa 10 (2026-12-02): the engine of ALLOWED voice commands. No generative AI decides what runs:
// a phrase becomes one command from a fixed list, or nothing. The church's own words (aliases) are added to the list:
// „Refren = Chorus”, „Punte = Bridge”, „Gloria” = a section of their own.
//   • from the always-on mic of the music director: a wake word first („Reverb, refrenul”), short phrases only (a sung or
//     spoken sentence is not a command), and only the safe commands (transport, sections, loop, click, mute / solo);
//   • from the 🎙 button (a person pressed it): no wake word, and the commands that change the song (tempo, key, order).
// Plain module, tested in Node (test/voice-cmds.test.js).

export const fold = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[.,!?;:„”"']/g, ' ').replace(/\s+/g, ' ').trim();
const NUM = { unu: 1, una: 1, intai: 1, prima: 1, primul: 1, one: 1, doi: 2, doua: 2, doilea: 2, two: 2, trei: 3, treia: 3, treilea: 3, three: 3, patru: 4, patra: 4, four: 4, cinci: 5, five: 5, sase: 6, sapte: 7, opt: 8, noua: 9, zece: 10 };
const num = w => (Number.isFinite(+w) && +w > 0 ? +w : NUM[w] ?? null);

// the section words every church gets; theirs are added on top
export const DEFAULT_ALIASES = {
  refren: ['refren', 'refrenul', 'chorus', 'corus'], strofa: ['strofa', 'strofe', 'vers', 'versul', 'verse'], bridge: ['bridge', 'punte', 'puntea', 'podul'],
  pre: ['pre refren', 'prerefren', 'pre chorus', 'prechorus'], intro: ['intro', 'introducere'], final: ['final', 'finalul', 'outro', 'ending', 'incheiere', 'sfarsit'],
  tag: ['tag'], instrumental: ['instrumental', 'interludiu', 'solo instrumental'],
};
/** „Refren = Chorus, Cor; Final = Tag; Gloria” → { refren: [chorus, cor], final: [tag], '=Gloria': [gloria] } (a word alone = a section of the song by that name) */
export function parseAliases(text) {
  const out = {};
  for (const part of String(text || '').split(/[;\n]+/)) {
    const [left, right = ''] = part.split('='), key = fold(left); if (!key) continue;
    const kind = Object.entries(DEFAULT_ALIASES).find(([, ws]) => ws.includes(key))?.[0];
    const words = right.split(',').map(fold).filter(Boolean);
    if (kind) (out[kind] ||= []).push(...words);
    else (out['=' + left.trim()] ||= []).push(key, ...words);     // a section name of their own („Gloria”, „Aleluia final”)
  }
  return out;
}
const SAFE = new Set(['play', 'pause', 'start', 'next', 'prev', 'section', 'loop', 'loopOff', 'again', 'againOff', 'metronome', 'track']);
const TRACKS = /\b(click|guide|ghid|tobe(le)?|drums|bas(ul)?|bass|clape(le)?|keys|pian(ul)?|chitar(a|e|ele)?|guitar|voci(le)?|vocal|pad(ul)?|synth)\b/;

/**
 * text → { cmd, say } or { ignored: why }. opts: { aliases (from parseAliases), wake ('reverb'), needWake, allowAll, labels }
 * labels: the song's own section labels, so „Gloria” or „Strofa 3” can be said as they are written.
 */
export function voiceCommand(text, { aliases = {}, wake = 'reverb', needWake = false, allowAll = true, labels = [] } = {}) {
  let t = fold(text); if (!t) return { ignored: 'gol' };
  const w = fold(wake);
  if (w) { const re = new RegExp('^(hei |hey )?' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b\\s*'); if (re.test(t)) t = t.replace(re, ''); else if (needWake) return { ignored: 'fără cuvântul „' + wake + '”' }; }
  if (!t) return { ignored: 'doar cuvântul de pornire' };
  const words = t.split(' ');
  if (needWake && words.length > 7) return { ignored: 'frază lungă (nu e o comandă)' };
  const out = cmd => {
    if (!allowAll && !SAFE.has(cmd.do)) return { ignored: 'din microfonul MD merg doar comenzile de transport, secțiuni și click; pentru asta apasă 🎙' };
    return { cmd, say: describe(cmd) };
  };
  if (/^(play|porneste|start|canta|da drumul|merge|hai)( track(urile)?| muzica)?$/.test(t)) return out({ do: 'play' });
  if (/^(pauza|stop|opreste|gata|stai)( tot| track(urile)?| muzica)?$/.test(t)) return out({ do: 'pause' });
  if (/de la (inceput|capat)/.test(t)) return out({ do: 'start' });
  if (/\b(bucla|loop)\b/.test(t) && /(opreste|stop|fara|gata|scoate)/.test(t)) return out({ do: 'loopOff' });
  // ↺ the section we are in, once more at its end (a named section: below, as before)
  if (/^(inca|mai) o data$|^(inca una|repeta|repetam|again)( sectiunea| asta)?$/.test(t)) return out({ do: 'again' });
  if (/^(fara|opreste|scoate|gata cu) repet\w*$/.test(t)) return out({ do: 'againOff' });
  if (/^(urmatoarea|urmatorul|inainte|next|mai departe)( sectiune)?$/.test(t)) return out({ do: 'next' });
  if (/^(anterioara|inapoi|previous|precedenta)( sectiune)?$/.test(t)) return out({ do: 'prev' });
  const tempo = t.match(/(tempo|bpm)\s*(la\s*)?(\d{2,3})/); if (tempo) return out({ do: 'bpm', value: +tempo[3] });
  const SOL = { do: 'C', re: 'D', mi: 'E', fa: 'F', sol: 'G', la: 'A', si: 'B' };
  const key = t.match(/\bton(ul|alitatea)?\s*(in\s*)?(do|re|mi|fa|sol|la|si|[a-h])\s*(diez|#|bemol|b)?\s*(minor|m)?\b/);
  if (key) return out({ do: 'key', value: (SOL[key[3]] || key[3].toUpperCase()).replace('H', 'B') + (key[4] ? (/diez|#/.test(key[4]) ? '#' : 'b') : '') + (key[5] ? 'm' : '') });
  if (/\b(metronom\w*|click ul|clickul)\b/.test(t) && !/\bmut\b|solo|mai (tare|incet)/.test(t)) return out({ do: 'metronome', on: !/opreste|stop|fara|scoate/.test(t) });
  const tr = t.match(TRACKS);
  if (tr && !/\b(bucla|loop|sari|repeta)\b/.test(t.replace(tr[0], ''))) {
    const name = tr[1].replace(/(ele|le|ul|a|e)$/, '').replace('ghid', 'guide').replace(/^tob$/, 'tob');
    if (/solo/.test(t)) return out({ do: 'track', name, solo: true });
    if (/\bmut|opreste|fara|scoate/.test(t)) return out({ do: 'track', name, muted: true });
    if (/mai tare|mai sus|creste/.test(t)) return out({ do: 'track', name, gain: 3 });
    if (/mai incet|mai jos|scade/.test(t)) return out({ do: 'track', name, gain: -3 });
    if (/porneste|pune|activ|da drumul|\bon\b/.test(t)) return out({ do: 'track', name, muted: false });
  }
  // a section: their own names first (as written in the song, or their alias), then the usual words
  const loop = /\b(bucla|loop|in bucla)\b/.test(t), rep = /repeta|inca o data|mai pune|adauga/.test(t) && !loop, drop = /scoate|sari peste|fara/.test(t);
  const n = words.map(num).find(Boolean) || null;
  const own = Object.entries(aliases).filter(([k]) => k.startsWith('=')).find(([, ws]) => ws.some(x => x && new RegExp('\\b' + x + '\\b').test(t)));
  const label = own ? own[0].slice(1) : labels.find(l => { const f = fold(l); return f && f.length > 2 && new RegExp('\\b' + f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(t); });
  if (label) return out(loop ? { do: 'loop', label } : rep ? { do: 'repeat', label } : drop ? { do: 'drop', label } : { do: 'section', label });
  for (const [kind, base] of Object.entries(DEFAULT_ALIASES)) {
    const all = [...base, ...(aliases[kind] || [])];
    if (all.some(x => new RegExp('\\b' + x + '\\b').test(t))) return out(loop ? { do: 'loop', kind, n } : rep ? { do: 'repeat', kind, n } : drop ? { do: 'drop', kind, n } : { do: 'section', kind, n });
  }
  if (/\b(bucla|loop)\b/.test(t)) return out({ do: 'loop' });                    // „buclă” alone: the section we are in
  return { ignored: 'nu e o comandă din listă' };
}
const KIND = { refren: 'Refren', strofa: 'Strofa', bridge: 'Bridge', pre: 'Pre-refren', intro: 'Intro', final: 'Final', tag: 'Tag', instrumental: 'Instrumental' };
const what = c => c.label || (KIND[c.kind] || '') + (c.n ? ' ' + c.n : '');
/** what the screen says it understood */
export function describe(c) {
  switch (c.do) {
    case 'play': return '▶ pornesc'; case 'pause': return '❚❚ pauză'; case 'start': return '⏮ de la început';
    case 'next': return '⏭ secțiunea următoare'; case 'prev': return '⏮ secțiunea anterioară';
    case 'section': return '→ ' + what(c) + ' (la măsura următoare)'; case 'loop': return '🔁 buclă' + (what(c) ? ' pe ' + what(c) : ''); case 'loopOff': return '🔁 opresc bucla';
    case 'again': return '↺ încă o dată secțiunea, la finalul ei'; case 'againOff': return '↺ fără repetare';
    case 'repeat': return '＋ încă un ' + what(c) + ' la final'; case 'drop': return '− scot ' + what(c);
    case 'bpm': return '♩ tempo ' + c.value; case 'key': return '🎵 tonul ' + c.value; case 'metronome': return '⏱ click ' + (c.on ? 'pornit' : 'oprit');
    case 'track': return '🎚 ' + c.name + (c.solo ? ' solo' : c.muted === true ? ' mut' : c.muted === false ? ' pornit' : c.gain > 0 ? ' mai tare' : ' mai încet');
    default: return '';
  }
}
