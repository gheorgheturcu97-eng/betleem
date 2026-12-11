// 🔎 Căutarea adâncă (11 Dec 2026, „un singur cuvânt și softul să-și dea seama ce vreau”).
// One module for the search box (⌕, Ctrl/⌘+K) and for the assistant (Ollama / Claude): the same words find the same things.
// It knows Romanian with or without diacritics, a word's family (roșu ~ vișiniu ~ red), a typo (albastu → albastru), a
// beginning (fund → fundal), and the colours of the backgrounds (measured once from their pictures, see colorsOf).
// Pure: no page, no network. The server imports it as well (src/ai.js: find_anything).

/** lower case, no diacritics (ș ş → s, ț ţ → t, ă â → a, î → i), single spaces */
export const fold = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[şș]/g, 's').replace(/[ţț]/g, 't').replace(/[^a-z0-9#:.+\- ]+/g, ' ').replace(/\s+/g, ' ').trim();

// Words that mean the same thing here. A word of a group finds every other word of its group.
// Colours first (they also name the backgrounds' measured colours), then the app's own words.
export const COLORS = {
  rosu: ['rosu', 'rosie', 'rosii', 'red', 'visiniu', 'rubin', 'carmin', 'grena', 'bordo', 'burgund', 'sangeriu', 'stacojiu', 'purpuriu', 'catifea'],
  portocaliu: ['portocaliu', 'portocalie', 'orange', 'oranj', 'caramiziu', 'apus', 'arama', 'foc'],
  auriu: ['auriu', 'aurie', 'aurii', 'gold', 'golden', 'aur', 'galben', 'galbena', 'yellow', 'chihlimbar', 'miere', 'mustar'],
  verde: ['verde', 'verzi', 'green', 'smarald', 'frunze', 'natura', 'iarba', 'masliniu'],
  turcoaz: ['turcoaz', 'cyan', 'aqua', 'teal', 'petrol'],
  albastru: ['albastru', 'albastra', 'albastre', 'blue', 'bleu', 'azur', 'azuriu', 'cer', 'marin', 'bleumarin', 'indigo', 'safir', 'aurora', 'ocean', 'mare albastra'],
  violet: ['violet', 'mov', 'purple', 'lila', 'liliachiu', 'lavanda', 'ametist', 'vinetiu'],
  roz: ['roz', 'pink', 'magenta', 'fucsia', 'trandafiriu'],
  alb: ['alb', 'alba', 'albe', 'white', 'luminos', 'deschis', 'crem', 'ivoriu', 'perla'],
  negru: ['negru', 'neagra', 'black', 'intunecat', 'intuneric', 'inchis', 'noapte', 'dark'],
  gri: ['gri', 'gray', 'grey', 'argintiu', 'silver', 'cenusiu', 'neutru'],
  maro: ['maro', 'brown', 'cafeniu', 'lemn', 'pamant', 'bej', 'sepia'],
};
const GROUPS = [
  ...Object.values(COLORS),
  ['fundal', 'fundaluri', 'background', 'backgrounds', 'poza', 'poze', 'imagine', 'imagini', 'video', 'clip', 'film', 'motion', 'wallpaper'],
  ['lumini', 'lumina', 'scena', 'scene', 'dmx', 'midi', 'pupitru', 'proiectoare', 'reflectoare', 'bec', 'becuri', 'lights', 'led'],
  ['versuri', 'text', 'litere', 'font', 'fonturi', 'scris', 'cuvinte', 'lyrics'],
  ['cantare', 'cantari', 'melodie', 'piesa', 'piese', 'song', 'songs', 'imn', 'colind', 'colinde'],
  ['ecran', 'ecrane', 'proiector', 'sala', 'televizor', 'tv', 'display', 'screen', 'ecranul mare'],
  ['monitor', 'scena muzicienilor', 'stage', 'backstage', 'muzicieni', 'trupa'],
  ['culoare', 'culori', 'nuanta', 'colorat', 'color', 'colour'],
  ['marime', 'dimensiune', 'size', 'mare', 'mic', 'mai mare', 'mai mic'],
  ['animat', 'animatie', 'kinetic', 'miscare', 'efect', 'efecte', 'tranzitie', 'tranzitii', 'stil', 'stiluri', 'intrare'],
  ['numaratoare', 'countdown', 'cronometru', 'timer', 'ceas', 'minute', 'invers'],
  ['mesaj', 'mesaje', 'anunt', 'anunturi', 'notificare'],
  ['biblia', 'biblie', 'verset', 'versete', 'pasaj', 'scriptura', 'capitol'],
  ['program', 'serviciu', 'slujba', 'ordinea', 'setlist', 'plan', 'planificare', 'duminica'],
  ['sterge', 'stergere', 'elimina', 'scoate', 'delete', 'cos', 'gunoi'],
  ['telefon', 'telefoane', 'mobil', 'qr', 'iphone', 'android'],
  ['stream', 'obs', 'live', 'transmisie', 'youtube', 'vmix', 'facebook', 'banda jos', 'lower third'],
  ['track', 'trackuri', 'tracks', 'multitrack', 'click', 'guide', 'md', 'playback', 'stem'],
  ['ton', 'tonalitate', 'key', 'transpune', 'transpunere', 'gama'],
  ['acord', 'acorduri', 'chords', 'akkord'],
  ['craciun', 'nasterea', 'iarna', 'zapada', 'betleem', 'brad', 'stea'],
  ['paste', 'inviere', 'cruce', 'rastignire', 'mormant'],
  ['cina', 'cina domnului', 'impartasire', 'euharistie', 'paine', 'pahar'],
  ['predica', 'predicator', 'pastor', 'mesajul zilei'],
  ['inchinare', 'rugaciune', 'liniste', 'adorare', 'worship'],
  ['negru ecran', 'blackout', 'ecran gol', 'gol', 'stins', 'stinge', 'inchide tot', 'nimic pe ecran'],
  ['logo', 'sigla', 'emblema'],
  ['cald', 'calda', 'warm'], ['rece', 'cold', 'cool'],
  ['umbra', 'halo', 'contur', 'shadow', 'stralucire', 'glow'],
  ['vigneta', 'margini intunecate', 'vignette'],
  ['filtru', 'filtre', 'filter', 'lut', 'gradare', 'look'],
  ['look', 'looks', 'tema', 'teme', 'aspect', 'theme'],
  ['setari', 'setare', 'optiuni', 'preferinte', 'settings', 'configurare'],
  ['asistent', 'ai', 'ollama', 'claude', 'chat', 'inteligenta'],
  ['echipa', 'voluntari', 'oameni', 'persoane', 'membri', 'team'],
  ['sunet', 'audio', 'muzica', 'volum', 'mixer'],
  ['import', 'importa', 'propresenter', 'freeshow', 'powerpoint', 'pdf', 'canva'],
  ['contrast', 'citire', 'lizibil', 'se vede', 'citeste'],
  ['incetosat', 'blur', 'neclar', 'estompat'],
  ['zapada', 'ninge', 'fulgi', 'snow'], ['praf', 'particule', 'stelute', 'sclipici'], ['raze', 'raza', 'rays'],
  ['granulatie', 'grain', 'film vechi'],
];
const SYN = new Map();
for (const g of GROUPS) for (const w of g) { const k = fold(w); SYN.set(k, [...new Set([...(SYN.get(k) || []), ...g.map(fold)])]); }
/** every word that means the same as w (w itself first) */
export const synonyms = w => { const f = fold(w); return [f, ...(SYN.get(f) || []).filter(x => x !== f)]; };

// how far two short words are (letters to add, drop or change), stopping early above max
function near(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]; let low = i;
    for (let j = 1; j <= b.length; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); low = Math.min(low, cur[j]); }
    if (low > max) return false; prev = cur;
  }
  return prev[b.length] <= max;
}
const STOP = new Set(['nu', 'ul', 'de', 'la', 'cu', 'si', 'in', 'pe', 'un', 'o', 'a', 'al', 'ale', 'ai', 'cum', 'unde', 'vreau', 'sa', 'imi', 'mi', 'ma', 'ce', 'care', 'fac', 'pun', 'gasesc', 'caut', 'arata', 'deschide', 'te', 'rog', 'the', 'for', 'din', 'mai', 'este', 'e', 'am', 'as', 'vrea',
  'schimb', 'schimba', 'schimbi', 'modific', 'modifica', 'setez', 'reglez', 'regleaza', 'face', 'faci', 'poti', 'pot', 'trebuie', 'nevoie', 'meu', 'mea', 'mele', 'tot', 'toate', 'acolo', 'aici']);   // how people ask, not what they look for
/** the words of a question that carry meaning */
export const words = q => fold(q).replace(/-(ul|ului|urile|uri|le|lor|ii|a|i)\b/g, '').split(/[ -]/).filter(w => w && !STOP.has(w));
// a word without its Romanian ending (fontul → font, fundalurile → fundal, culorile → culor)
const stem = w => w.length >= 5 ? w.replace(/(urilor|urile|ului|ilor|elor|ile|ele|uri|ul|ii|le|lor|ea|a)$/, '') : w;

/** how well one word of the question fits a text: 0 = not at all, 10 = the word itself */
function fit(w, hay, hayWords) {
  if (!w) return 0;
  if (hayWords.includes(w)) return 10;
  if (w.length >= 2 && hayWords.some(x => x.startsWith(w))) return 8;
  const st = stem(w); if (st !== w && st.length >= 3 && hayWords.some(x => x === st || x.startsWith(st))) return 8;
  for (const s of synonyms(w).slice(1)) { if (s.includes(' ') ? hay.includes(s) : hayWords.includes(s) || (s.length >= 4 && hayWords.some(x => x.startsWith(s)))) return 4.5; }   // a word of the family: under the word itself, even in a title
  if (w.length >= 4) { const max = w.length >= 8 ? 2 : 1; if (hayWords.some(x => x.length >= 3 && near(w, x.slice(0, w.length + max), max))) return 4.5; }
  if (w.length >= 3 && hay.includes(w)) return 3.5;      // inside a longer word (ex. „scen” in „scenetă”)
  return 0;
}

/**
 * Rank things for a question.
 * items: [{ t: title, d?: more text, k?: extra words (tags, colours, where it lives), ... anything else is kept }]
 * Every meaningful word should fit (title counts double); when no item fits them all, the best partial fits come back.
 */
export function search(items, q, { limit = 40 } = {}) {
  const ws = words(q); if (!ws.length) return [];
  const all = [], some = [];
  for (const it of items) {
    const t = fold(it.t), rest = fold([it.d, ...(it.k || [])].filter(Boolean).join(' ')), tw = t.split(' '), rw = rest.split(' ');
    let score = 0, hit = 0;
    for (const w of ws) { const a = fit(w, t, tw) * 2, b = fit(w, rest, rw); const s = Math.max(a, b); if (s) { hit++; score += s; } }
    if (!hit) continue;
    if (t === fold(q)) score += 30; else if (t.startsWith(fold(q))) score += 12;
    (hit === ws.length ? all : some).push({ ...it, score: score + (it.boost || 0) });
  }
  const by = (a, b) => b.score - a.score || String(a.t).localeCompare(String(b.t), 'ro');
  return (all.length ? all.sort(by) : some.sort(by)).slice(0, limit);
}

// 🗂 11 Dec 2026: the themes of the backgrounds library, found from a background's name, folder and measured colours.
// A church can add its own words to a background (bgtags), so a theme is never more than a search.
export const THEMES = [
  { id: 'craciun', name: '🎄 Crăciun', words: ['craciun', 'nasterea', 'colind', 'iarna', 'zapada', 'brad', 'stea', 'steaua', 'betleem', 'ieslea', 'magi', 'fulg', 'christmas', 'snow', 'winter', 'sarbatoare', 'sarbatoarea'] },
  { id: 'paste', name: '✝️ Cruce și Paște', words: ['paste', 'inviere', 'cruce', 'crucea', 'mormant', 'rastignire', 'easter', 'cross', 'golgota', 'miel'] },
  { id: 'rugaciune', name: '🙏 Rugăciune și liniște', words: ['rugaciune', 'liniste', 'calm', 'pace', 'lumanare', 'lumanarea', 'prayer', 'peace', 'ceata', 'predica', 'monolog', 'poezie', 'fereastra', 'matase'] },
  { id: 'lauda', name: '🙌 Laudă și bucurie', words: ['lauda', 'bucurie', 'energie', 'foc', 'worship', 'concert', 'sarbatoare', 'sarbatoarea', 'particule', 'praise', 'stage', 'scena'] },
  { id: 'lumina', name: '✨ Lumină și raze', words: ['lumina', 'lumini', 'raze', 'bokeh', 'glow', 'sclipire', 'divina', 'cereasca', 'zori', 'light', 'rays', 'sus'] },
  { id: 'cer', name: '🌌 Cer și stele', words: ['cer', 'stele', 'stea', 'noapte', 'galaxie', 'nori', 'aurora', 'sky', 'stars', 'cosmos', 'luna'] },
  { id: 'natura', name: '🌿 Natură și apă', words: ['natura', 'padure', 'munte', 'apa', 'ocean', 'mare', 'flori', 'iarba', 'rau', 'lac', 'nature', 'forest', 'smarald', 'apus', 'valuri'] },
  { id: 'abstract', name: '🎨 Abstract', words: ['abstract', 'forme', 'gradient', 'valuri', 'linii', 'geometric', 'fum', 'textura', 'marmura', 'matase', 'elegant', 'pastel', 'regal'] },
  { id: 'cald', name: '🌅 Culori calde', colors: ['rosu', 'portocaliu', 'auriu', 'maro'], words: ['cald', 'calde', 'aurii', 'auriu', 'apus', 'caramiziu'] },
  { id: 'rece', name: '🌊 Culori reci', colors: ['albastru', 'turcoaz', 'violet', 'verde'], words: ['rece', 'reci', 'albastru', 'albastre', 'albastra', 'violet', 'smarald'] },
];
/** the themes of one background: from the words of its name and folder, its own words (tags) and its colours */
export function themesOf(name, folder = '', tags = []) {
  const ws = new Set(fold(String(name).replace(/\.[^.]+$/, '') + ' ' + folder).split(/[ \-_.]+/));
  const tg = new Set((tags || []).map(fold));
  return THEMES.filter(t => t.words.some(w => ws.has(w) || tg.has(w)) || tg.has(t.id) || (t.colors && t.colors.some(c => [...tg].slice(0, 2).includes(c)))).map(t => t.id);
}

/**
 * The colour names of a picture, from its pixels (RGBA, a small copy is plenty: 48×27).
 * Returns the names that cover a real part of it, the biggest first, plus „luminos” / „intunecat” for the whole.
 */
export function colorsOf(px) {
  const count = {}; let n = 0, light = 0;
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i] / 255, g = px[i + 1] / 255, b = px[i + 2] / 255, max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, c = max - min;
    n++; light += l;
    let name;
    if (l < .1) name = 'negru';
    else if (c < .1) name = l > .82 ? 'alb' : l < .22 ? 'negru' : 'gri';
    else {
      let h = max === r ? ((g - b) / c) % 6 : max === g ? (b - r) / c + 2 : (r - g) / c + 4; h *= 60; if (h < 0) h += 360;
      const s = c / (1 - Math.abs(2 * l - 1) || 1);
      if (s < .22) name = l > .78 ? 'alb' : l < .25 ? 'negru' : 'gri';
      else if (h < 14 || h >= 340) name = 'rosu';
      else if (h < 36) name = l < .38 ? 'maro' : 'portocaliu';
      else if (h < 66) name = l < .3 ? 'maro' : 'auriu';
      else if (h < 160) name = 'verde';
      else if (h < 195) name = 'turcoaz';
      else if (h < 255) name = 'albastru';
      else if (h < 295) name = 'violet';
      else name = 'roz';
    }
    count[name] = (count[name] || 0) + 1;
  }
  if (!n) return [];
  const out = Object.entries(count).filter(([k, v]) => v / n >= (k === 'negru' ? .35 : .05)).sort((a, b) => b[1] - a[1]).map(([k]) => k);
  const avg = light / n; if (avg > .6 && !out.includes('alb')) out.push('luminos'); if (avg < .2 && !out.includes('negru')) out.push('intunecat');
  return out.slice(0, 5);
}
