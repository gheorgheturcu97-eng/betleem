// ⚡ Short commands, without any AI: „negru”, „următorul slide”, „pune Ioan 3:16”, „stinge muzica”…
// Reverb understands the phrase itself and turns it into the same assistant tools (src/ai.js), so it is instant and
// works with Ollama stopped and no internet. What it does not understand (null) goes on to the AI.
import { parseRef, formatRef } from '../public/bibleref.js';
import { spokenOutline } from '../public/outline.js';
import { colorScene } from '../public/lights-presets.js';
export { spokenOutline };

// lower case, no diacritics, same length as the original (so a match can cut the original text with its diacritics)
const low = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').normalize('NFC');
const fold = s => low(s).replace(/[.,!?;„”"«»]/g, ' ').replace(/\s+/g, ' ').trim();
const FONTS = ['Montserrat', 'Figtree', 'Poppins', 'Inter', 'Raleway', 'Arial', 'Segoe UI', 'Bahnschrift', 'Calibri', 'Verdana', 'Oswald', 'Bebas Neue', 'Impact', 'Playfair Display', 'Lora', 'Georgia', 'Times New Roman', 'Cormorant Garamond', 'Cinzel', 'Bodoni Moda', 'EB Garamond', 'DM Serif Display', 'Fraunces', 'Tenor Sans', 'Josefin Sans', 'Allura', 'Caveat', 'Kalam', 'Patrick Hand', 'Dancing Script', 'Great Vibes', 'Pacifico', 'Amatic SC'];
const TEXT_COLORS = { alb: '#ffffff', alba: '#ffffff', galben: '#ffd60a', galbena: '#ffd60a', auriu: '#f5b301', aurie: '#f5b301', negru: '#000000', neagra: '#000000', rosu: '#ff453a', rosie: '#ff453a',
  albastru: '#4da3ff', albastra: '#4da3ff', verde: '#32d74b', portocaliu: '#ff9f0a', portocalie: '#ff9f0a', gri: '#a1a1a6', crem: '#f5efe0' };
const RO = { stanga: 'la stânga', dreapta: 'la dreapta', centru: 'pe centru', mijloc: 'pe mijloc', rosu: 'roșu', rosie: 'roșie', neagra: 'neagră', galbena: 'galbenă', alba: 'albă', albastra: 'albastră' };
const NUM = { unu: 1, una: 1, intai: 1, intaia: 1, prima: 1, primul: 1, doi: 2, doua: 2, doilea: 2, trei: 3, treia: 3, treilea: 3, patru: 4, patra: 4, patrulea: 4,
  cinci: 5, cincea: 5, cincilea: 5, sase: 6, sasea: 6, saselea: 6, sapte: 7, saptea: 7, saptelea: 7, opt: 8, opta: 8, optulea: 8, noua: 9, noualea: 9, zece: 10, zecea: 10, zecelea: 10,
  unsprezece: 11, doisprezece: 12, douasprezece: 12, treisprezece: 13, paisprezece: 14, cincisprezece: 15, saisprezece: 16, saptesprezece: 17, optsprezece: 18, nouasprezece: 19 };
const TENS = { douazeci: 20, treizeci: 30, patruzeci: 40, cincizeci: 50, saizeci: 60, saptezeci: 70, optzeci: 80, nouazeci: 90 };
const TENS_RE = new RegExp(`\\b(${Object.keys(TENS).join('|')})(?: si (\\w+))?\\b`, 'g');
const N = '(\\d+|' + Object.keys(NUM).join('|') + ')';
const num = w => Number.isFinite(+w) ? +w : NUM[w] ?? null;
/** a name said out loud vs. the names that exist (a Look, a command, a light scene…): exact, then starts with, then contains */
export function pickName(said, list, key = 'name') {
  const q = fold(said).replace(/[^a-z0-9 ]/g, ''); if (!q || !list?.length) return null;
  const n = x => fold(typeof x === 'string' ? x : x[key]).replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
  return list.find(x => n(x) === q) || list.find(x => n(x).startsWith(q) && q.length >= 3) || list.find(x => q.length >= 4 && n(x).includes(q))
    || list.find(x => n(x).length >= 4 && n(x).length >= q.length * 0.6 && q.includes(n(x))) || null;
}
/** „Ioan capitolul 3 versetul 16 până la 18” → „Ioan 3:16-18”; „întâi Corinteni 13” → „1 Corinteni 13” */
export function spokenRef(t) {
  return fold(t).replace(TENS_RE, (all, a, b) => NUM[b] < 10 ? String(TENS[a] + NUM[b]) : TENS[a] + (b ? ' si ' + b : ''))
    .replace(/^(?:intai|prima|1)\s+(?:epistola\s+)?(?:catre\s+)?/, '1 ').replace(/^(?:a\s+)?doua\s+(?:epistola\s+)?(?:catre\s+)?/, '2 ')
    .replace(/^(?:a\s+)?treia\s+/, '3 ')
    .replace(/\b(\w+)\b/g, w => NUM[w] && !/^(intai|prima|primul)$/.test(w) ? String(NUM[w]) : w)
    .replace(/\bcapitolul\s+/g, '').replace(/\b(?:versetele|versetul|versul|versetu)\s+/g, ':')
    .replace(/(\d)\s+:/g, '$1:').replace(/(\d)\s+(?:pana la|la|si)\s+(\d)/g, '$1-$2').trim();
}
/** A Bible passage in what was said, or null. Strict on purpose: a book name or short form + a chapter. */
export function bibleIn(text) {
  const t = fold(text).replace(/^(?:pune|arata|citeste|deschide|afiseaza|proiecteaza|da|du-te la|mergi la)\s+/, '').replace(/^(?:in biblie|din biblie|biblia|pasajul|versetul|textul)\s+/, '')
    .replace(/\s+(?:in|pe) program$|\s+(?:pe ecran|acum)$/, '');
  const s = spokenRef(t);
  if (!/\d/.test(s) || /^\d+$/.test(s) || s.split(' ').length > 6) return null;
  const head = s.replace(/^\d\s*/, '').split(/\s|\d/)[0];
  if (head.length < 2 || /^(cantarea|cantare|cantari|momentul|pozitia|strofa|refren|tempo|bpm|slide|numaratoare|countdown|timer|minute|mesaj|fundal|look|volum|muzica|lumini|scena|comanda)/.test(head)) return null;
  const ref = parseRef(s); if (!ref || !ref.chapter) return null;
  return ref;
}

/**
 * The phrase → tool calls, or null when it is not a short known command.
 * ctx (optional): { program: [{ position, title, kind }], names: { looks, macros, scenes, props, timers, messages, backgrounds } }
 * Returns { calls: [{ tool, args }], say } — say = the short answer (also read out loud after a spoken command).
 */
export function quickRoute(text, ctx = {}) {
  const raw = String(text || '').trim();
  if (!raw || raw.includes('\n')) return null;
  const outline = spokenOutline(raw);                 // 📝 a whole Sunday said in one breath (long, so before the length check)
  if (outline) return { calls: [{ tool: 'set_outline', args: { items: outline } }], say: `Am pus ${outline.length} momente.` };
  if (raw.length > 90) return null;
  const t = fold(raw), L = low(raw), names = ctx.names || {};
  const one = (tool, args, say) => ({ calls: [{ tool, args }], say });
  const rest = re => { const m = L.match(re); return m ? raw.slice(m.index + m[0].length).trim().replace(/^[:\-–„"]+|[”"]+$/g, '').trim() : ''; };

  // 🖥 the screens
  if (/^(?:(?:pune|fa|da)\s+)?(?:(?:ecran(?:ul|ele)?)\s+)?negrue?$|^ecran(?:ul|ele)? negre?u?$|^blank$|^stinge ecran(?:ul|ele)?$|^(?:pune )?pe negru$/.test(t)) return one('screen', { mode: 'black' }, 'Negru.');
  if (/^(?:scoate|ia|opreste|gata cu) (?:negrul|ecranul negru|logo-?ul)$|^aprinde ecran(?:ul|ele)?$|^arata (?:iar|din nou)$|^inapoi pe ecran$/.test(t)) return one('screen', { mode: 'normal' }, 'Ecranele arată din nou.');
  if (/^(?:pune |arata )?(?:sigla|logo-?ul|logo)$/.test(t)) return one('screen', { mode: 'logo' }, 'Logo.');
  if (/^(?:fara text|ascunde (?:textul|versurile)|scoate (?:textul|versurile))$/.test(t)) return one('screen', { mode: 'text_off' }, 'Fără text.');
  if (/^(?:arata|pune) (?:textul|versurile)(?: inapoi)?$/.test(t)) return one('screen', { mode: 'text_on' }, 'Textul e înapoi.');
  if (/^(?:curata|goleste|sterge) (?:tot de pe ecran|ecranele|ecranul|tot)$/.test(t)) return one('screen', { mode: 'clear' }, 'Ecranele sunt curate.');

  // ▶ moving through the program
  if (/^(?:urmatorul(?: slide)?|slide-?ul urmator|urmatorul vers|inainte|next|mai departe|urmatoarea strofa|da mai departe)$/.test(t)) return one('navigate', { to: 'next_slide' }, 'Următorul.');
  if (/^(?:inapoi|slide-?ul (?:anterior|dinainte)|precedentul|previous|un slide inapoi|slide inapoi)$/.test(t)) return one('navigate', { to: 'prev_slide' }, 'Înapoi.');
  if (/^(?:(?:treci la |pune )?urmatoarea (?:cantare|piesa)|cantarea urmatoare)$/.test(t)) return one('navigate', { to: 'next_song' }, 'Următoarea cântare.');
  if (/^(?:(?:treci la |pune )?(?:urmatorul (?:moment|punct|element))|momentul urmator)$/.test(t)) return one('navigate', { to: 'next_item' }, 'Următorul moment.');
  if (/^(?:cantarea (?:anterioara|dinainte)|(?:treci la |pune )?(?:momentul|punctul) (?:anterior|dinainte))$/.test(t)) return one('navigate', { to: 'prev_item' }, 'Înapoi un moment.');
  let m = t.match(new RegExp(`^(?:pune |treci la |du-te la |mergi la |arata )?(?:cantarea|momentul|pozitia|punctul|elementul|piesa) (?:nr |numarul |de pe pozitia )?${N}$`));
  if (m && num(m[1])) return one('show_slide', { position: num(m[1]) }, `Momentul ${num(m[1])}.`);
  m = t.match(new RegExp(`^(?:pune |treci la |du-te la |mergi la |la )?(refren(?:ul)?|chorus|bridge-?ul|bridge|puntea|pre-?refren(?:ul)?|intro(?:ul)?|final(?:ul)?|tag-?ul|strofa(?: a)?(?: ${N})?|versul ${N}|verse(?: ${N})?)$`));
  if (m) {
    const n = num(m[2] || m[3] || m[4] || '') || null, w = m[1];
    const label = /refren|chorus/.test(w) && !/pre/.test(w) ? 'Refren' : /pre/.test(w) ? 'Pre-refren' : /bridge|punte/.test(w) ? 'Bridge' : /intro/.test(w) ? 'Intro' : /final/.test(w) ? 'Final' : /tag/.test(w) ? 'Tag' : 'Strofa';
    return one('navigate', { section: label + (n ? ' ' + n : '') }, label + (n ? ' ' + n : '') + '.');
  }

  // 💬 message, ⏳ countdown
  if (/^(?:scoate|sterge|ascunde|ia) mesajul$|^fara mesaj$/.test(t)) return one('show_message', { text: '' }, 'Am scos mesajul.');
  let v = rest(/^(?:mesaj(?:ul)?|scrie pe ecran|afiseaza mesajul|pune mesajul|arata mesajul)\s*:?\s*/);
  if (v) { const saved = pickName(v, names.messages);
    return saved && fold(saved.name || saved) === fold(v) ? one('show_message', { saved: saved.name || saved }, 'Mesajul e pe ecran.') : one('show_message', { text: v }, 'Mesajul e pe ecran.'); }
  if (/^(?:opreste|scoate|anuleaza|ascunde|ia) (?:numaratoarea|countdown-?ul|numaratoarea inversa)$/.test(t)) return one('countdown', { off: true }, 'Am oprit numărătoarea.');
  if (/numarato|countdown|numara invers/.test(t)) {
    const at = t.match(/(?:pana la|la ora|la) (\d{1,2})(?:[:. ](\d{2}))?\b/), mins = t.match(new RegExp(`${N} (?:de )?minut`));
    if (mins && num(mins[1])) return one('countdown', { minutes: num(mins[1]) }, `Numărătoare ${num(mins[1])} minute.`);
    if (at) { const until = `${at[1].padStart(2, '0')}:${at[2] || '00'}`; return one('countdown', { until }, 'Numărătoare până la ' + until + '.'); }
  }

  // 🎵 music in the hall, 🎬 video
  const music = /\b(?:muzica|muzicuta|playlist-?ul|lista de (?:muzica|melodii)|melodia|melodiile|fundalul muzical)\b/.test(t);
  if (music && /\b(?:stinge|coboara incet|fade)\b/.test(t)) return one('play_media', { what: 'music', cmd: 'fade' }, 'Sting muzica.');
  if (music && /\b(?:opreste|stop|gata)\b/.test(t)) return one('play_media', { what: 'music', cmd: 'stop' }, 'Muzica e oprită.');
  if (music && /\bpauza\b/.test(t)) return one('play_media', { what: 'music', cmd: 'pause' }, 'Pauză la muzică.');
  if (music && /mai (?:incet|jos|putin)|da-?o mai incet|scade/.test(t)) return one('play_media', { what: 'music', cmd: 'quieter' }, 'Mai încet.');
  if (music && /mai (?:tare|sus)|creste/.test(t)) return one('play_media', { what: 'music', cmd: 'louder' }, 'Mai tare.');
  if (/^(?:urmatoarea melodie|alta melodie|melodia urmatoare|urmatoarea piesa (?:de|din) (?:fundal|playlist))$/.test(t)) return one('play_media', { what: 'music', cmd: 'next' }, 'Următoarea melodie.');
  if (music && /\b(?:porneste|da drumul|pune|canta|play)\b/.test(t)) return one('play_media', { what: 'music', cmd: 'play' }, 'Pornesc muzica.');
  if (/\bvideo(?:ul|clipul)?\b|\bclipul\b/.test(t)) {
    if (/pauza|opreste|stop/.test(t)) return one('play_media', { what: 'video', cmd: 'pause' }, 'Pauză la video.');
    if (/de la (?:inceput|capat)|reia/.test(t)) return one('play_media', { what: 'video', cmd: 'restart' }, 'Video de la început.');
    if (/porneste|da drumul|play|continua/.test(t)) return one('play_media', { what: 'video', cmd: 'play' }, 'Pornesc video.');
  }

  // 🔤 the text on the hall screen, by voice: „mărimea 110”, „textul mai mare”, „fontul Montserrat”, „text galben”, „aliniază la stânga”
  const disp = (args, say) => one('set_display', { screen: /\b(?:scena|scenei|pe scena|monitor(?:ul)?)\b/.test(t) ? 'stage' : 'main', ...args }, say);
  m = t.match(/^(?:pune |fa |seteaza )?(?:marimea|marime|marimea (?:textului|literelor|fontului)|textul la|literele la|font(?:ul)? la|font size)(?: textului)?(?: la| pe)? (\d{1,3}(?:[.,]\d)?|[a-z]+)(?: (?:pe scena|la scena|pe monitor))?$/);
  if (m) { const n = Number(m[1].replace(',', '.')) || num(m[1]); if (n && n >= 2 && n <= 300) return disp({ size: n }, 'Mărimea ' + m[1] + '.'); }
  if (/^(?:(?:fa |da )?(?:textul|literele|scrisul|versurile)(?: (?:pe scena|de pe scena))? mai mar[ei](?: pe scena)?|mareste (?:textul|literele|scrisul)(?: pe scena)?|mai mare textul)$/.test(t)) return disp({ grow: 0.6 }, 'Textul mai mare.');
  if (/^(?:(?:fa |da )?(?:textul|literele|scrisul|versurile)(?: (?:pe scena|de pe scena))? mai mic[i]?(?: pe scena)?|micsoreaza (?:textul|literele|scrisul)(?: pe scena)?|mai mic textul)$/.test(t)) return disp({ grow: -0.6 }, 'Textul mai mic.');
  v = rest(/^(?:pune |schimba |fa )?(?:font(?:ul)?|scrisul)\s+(?:in\s+|pe\s+|la\s+)?/);
  if (v) { const f = pickName(v, FONTS); if (f) return disp({ font: f }, 'Fontul ' + f + '.'); }
  m = t.match(/^(?:(?:pune |fa )?(?:culoarea (?:textului|literelor|versurilor)|textul|literele|scrisul|versurile)(?: pe scena)?(?: in| pe)? |text )(alb|alba|galben|galbena|auriu|aurie|negru|neagra|rosu|rosie|albastru|albastra|verde|portocaliu|portocalie|gri|crem)$/);
  if (m) { const c = TEXT_COLORS[m[1]]; if (c) return disp({ color: c }, 'Textul ' + (RO[m[1]] || m[1]) + '.'); }
  m = t.match(/^(?:aliniaza|aliniere|pune|muta)?(?: ?(?:textul|versurile|scrisul))?(?: (?:la|in|pe))? ?(stanga|dreapta|centru|mijloc|sus|jos)$/);
  if (m && /aliniaza|aliniere|textul|versurile|scrisul/.test(t)) {
    const w = m[1]; if (w === 'sus' || w === 'jos') return disp({ valign: w === 'sus' ? 'top' : 'bottom' }, 'Textul ' + w + '.');
    if (w === 'mijloc' && !/aliniaza|aliniere/.test(t)) return disp({ valign: 'middle', align: 'center' }, 'Textul la mijloc.');
    return disp({ align: { stanga: 'left', dreapta: 'right' }[w] || 'center' }, 'Aliniat ' + (RO[w] || w) + '.');
  }
  if (/^(?:(?:pune |cu |fa )?majuscule|(?:textul |versurile )?(?:cu |in )?majuscule|litere mari de tipar)$/.test(t)) return disp({ upper: true }, 'Majuscule.');
  if (/^(?:fara majuscule|scoate majusculele|litere mici|textul normal)$/.test(t)) return disp({ upper: false }, 'Fără majuscule.');
  if (/^(?:(?:fa |da )?fundalul mai (?:intunecat|inchis|intunecos)|intuneca fundalul)$/.test(t)) return one('set_display', { screen: 'main', dim_step: 10 }, 'Fundalul mai întunecat.');
  if (/^(?:(?:fa |da )?fundalul mai (?:luminos|deschis|clar)|lumineaza fundalul)$/.test(t)) return one('set_display', { screen: 'main', dim_step: -10 }, 'Fundalul mai luminos.');
  // 🎵 „schimbă piesa”, „altă cântare”; 🖼 „alt fundal”, „fundalul următor”
  if (/^(?:schimba (?:piesa|cantarea)|alta (?:piesa|cantare)|piesa urmatoare|treci la urmatoarea)$/.test(t)) return one('navigate', { to: 'next_song' }, 'Următoarea cântare.');
  if (/^(?:alt fundal|schimba fundalul|(?:urmatorul|fundalul) (?:fundal|urmator)|pune alt fundal|fundal(?:ul)? nou)$/.test(t)) return one('set_background', { step: 1 }, 'Alt fundal.');
  if (/^(?:fundalul (?:anterior|dinainte)|fundalul de dinainte|inapoi la fundalul de dinainte)$/.test(t)) return one('set_background', { step: -1 }, 'Fundalul de dinainte.');

  // 🖥 the monitors by voice: „deschide proiectorul”, „prinde proiectorul din sală”, „pune sala pe backstage”
  if (/^(?:deschide|porneste|prinde|aprinde|pune) (?:proiectorul|ecranul (?:din |de pe |de la )?salii?)(?: (?:din|de pe|in) sala)?$|^deschide sala$/.test(t))   /* „aprinde sala” stays a light scene */ return one('screens', { action: 'open_main' }, 'Deschid sala.');
  if (/^(?:deschide|porneste|prinde|aprinde|pune) (?:backstage-?ul|monitorul de scena|ecranul de scena|monitorul muzicienilor)$|^deschide scena$/.test(t)) return one('screens', { action: 'open_stage' }, 'Deschid scena.');
  if (/^(?:schimba|inverseaza|interschimba|comuta)(?: intre ele)? (?:(?:imaginea de pe )?proiectorul(?: (?:din |de pe )?sala)?|sala|ecranele|monitoarele)(?: (?:cu|pe|si) (?:backstage-?ul|scena|monitorul de scena))?(?: intre ele)?$|^(?:pune )?(?:backstage-?ul|scena) pe proiector$|^schimba (?:imaginea|ce e|ce arata)(?: de)? (?:pe )?(?:proiectorul|sala)(?: (?:din |de pe )?sala)? (?:pe|cu) (?:backstage|scena)$|^(?:pune )?sala pe (?:backstage|scena)$/.test(t)) return one('screens', { action: 'swap' }, 'Am schimbat sala cu scena.');
  if (/^(?:opreste|inchide|stinge) (?:backstage-?ul|monitorul de scena|ecranul de scena)$/.test(t) || /^(?:opreste|inchide) scena$/.test(t))   // „stinge scena” = the stage lights (22 Dec 2026)
    return one('screens', { action: 'stage_off' }, 'Am oprit scena.');
  // 🖼 „schimbă fundalul în stele / catedrală”, „pune un fundal cu munți”: the background whose name has that word (also in English)
  m = t.match(/^(?:schimba |pune |fa )?(?:un |alt )?fundal(?:ul)? (?:in|pe|cu|la|de|ca) (?:un |o |niste )?(.+)$/);
  if (m) {
    const SYN = { stele: ['stele', 'star', 'stars'], catedrala: ['catedral', 'cathedral'], cer: ['cer', 'sky', 'heaven'], nori: ['nori', 'cloud'], munti: ['munt', 'mountain', 'peak', 'heights'],
      apa: ['apa', 'water', 'ocean', 'sea', 'val'], foc: ['foc', 'fire', 'flame'], lumina: ['lumin', 'light', 'radiant', 'glow'], cruce: ['cruce', 'cross'], craciun: ['craciun', 'christmas', 'xmas', 'premium'],
      zapada: ['zapad', 'snow', 'frozen', 'iarna', 'winter'], padure: ['padur', 'forest'], apus: ['apus', 'sunset'], rasarit: ['rasarit', 'sunrise', 'zori', 'dawn'], noapte: ['noapte', 'night'],
      aur: ['aur', 'gold'], auriu: ['aur', 'gold'], albastru: ['albastr', 'blue'], violet: ['violet', 'purple', 'mov'], verde: ['verde', 'green'], rosu: ['ros', 'red'], particule: ['particul', 'particle'],
      biserica: ['biseric', 'church', 'cathedral'], arcade: ['arc', 'arch'] };
    const words = m[1].replace(/[^a-z0-9 ]/g, '').split(' ').filter(w => w.length >= 3 && !['din', 'sau', 'mai', 'care', 'acel'].includes(w));
    const list = (names.backgrounds || []).map(x => typeof x === 'string' ? x : x.name).filter(Boolean), nb = x => fold(x).replace(/[^a-z0-9]+/g, ' ');
    const keys = words.flatMap(w => SYN[w] || SYN[Object.keys(SYN).find(k => w.startsWith(k.slice(0, 4))) || ''] || [w]);
    const hit = keys.length && list.find(f => keys.every(k => nb(f).includes(k)) ) || list.find(f => keys.some(k => k.length >= 3 && nb(f).includes(k)));
    if (hit) return one('set_background', { name: hit }, 'Fundal: ' + hit.replace(/\.[^.]+$/, '') + '.');
  }
  // 🎨 9 Dec 2026 („comenzile fără AI”): the background's light, contrast, colours, hue, blur and how it changes
  const bg = (args, say) => one('set_display', { screen: 'main', ...args }, say);
  if (/^(?:fundal(?:ul)? (?:ca la inceput|normal|original)|reseteaza fundalul|fundalul cum era)$/.test(t)) return bg({ bg_reset: true }, 'Fundalul e ca la început.');
  if (/^(?:(?:fa |da )?(?:fundalul|fundal) (?:mai )?contrastat|(?:mai mult|creste) contrast(?:ul)?(?: la fundal| fundalului)?|fundalul cu mai mult contrast)$/.test(t)) return bg({ bg_contrast_step: 20 }, 'Mai mult contrast.');
  if (/^(?:(?:mai putin|scade) contrast(?:ul)?(?: la fundal| fundalului)?|fundalul (?:mai )?(?:sters|moale|cu mai putin contrast))$/.test(t)) return bg({ bg_contrast_step: -20 }, 'Mai puțin contrast.');
  if (/^(?:culori(?:le)? (?:mai )?vii|fundalul (?:mai )?(?:viu|colorat)|(?:mai multa|creste) culoare(?: la fundal)?)$/.test(t)) return bg({ bg_saturation_step: 25 }, 'Culori mai vii.');
  if (/^(?:culori(?:le)? (?:mai )?(?:sterse|palide|stinse)|fundalul (?:mai )?(?:palid|sters)|(?:mai putina|scade) culoare(?:a)?(?: la fundal)?)$/.test(t)) return bg({ bg_saturation_step: -25 }, 'Culori mai șterse.');
  if (/^(?:fundal(?:ul)? (?:alb[- ]negru|in alb[- ]negru|fara culoare))$/.test(t)) return bg({ bg_saturation: 0 }, 'Fundal alb-negru.');
  if (/^(?:fundal(?:ul)? (?:mai )?(?:cald|calduros)|nuanta (?:mai )?calda|(?:mai )?cald fundalul)$/.test(t)) return bg({ bg_hue_step: -15 }, 'Nuanță mai caldă.');
  if (/^(?:fundal(?:ul)? (?:mai )?rece|nuanta (?:mai )?rece|(?:mai )?rece fundalul)$/.test(t)) return bg({ bg_hue_step: 15 }, 'Nuanță mai rece.');
  if (/^(?:fundal(?:ul)? (?:mai )?(?:incetosat|estompat|blurat|neclar)|estompeaza fundalul|blur(?:eaza)? fundalul)$/.test(t)) return bg({ bg_blur_step: 4 }, 'Fundalul mai încețoșat.');
  if (/^(?:fundal(?:ul)? (?:mai )?(?:clar|neted|fara blur|fara ceata)|scoate (?:blur-?ul|ceata|incetosarea))$/.test(t)) return bg({ bg_blur: 0 }, 'Fundalul clar.');
  if (/^(?:fundal(?:ul)? (?:mai )?(?:aprins|stralucitor)|(?:mai multa|creste) lumina(?: la| pe)? fundal(?:ul)?)$/.test(t)) return bg({ bg_brightness_step: 15 }, 'Fundalul mai aprins.');
  if (/^(?:fundal(?:ul)? (?:mai )?(?:stins|fad)|(?:mai putina|scade) lumina(?: la| pe)? fundal(?:ul)?)$/.test(t)) return bg({ bg_brightness_step: -15 }, 'Fundalul mai stins.');
  if (/^(?:fundalurile? (?:sa (?:treaca|se schimbe) )?(?:lin|usor|incet)|trecere lina (?:la|intre) fundaluri)$/.test(t)) return bg({ bg_fade: 1 }, 'Fundalurile trec lin.');
  if (/^(?:fundalurile? (?:sa (?:treaca|se schimbe) )?(?:imediat|brusc|direct)|fundal(?:ul)? fara trecere)$/.test(t)) return bg({ bg_fade: 0 }, 'Fundalurile se schimbă imediat.');
  // ⏱ the transition of the words
  if (/^(?:fara tranzitie|tranzitie(?:a)? (?:off|oprita|zero|deloc)|scoate tranzitia|taiere|taie direct|schimba direct)$/.test(t)) return bg({ transition: 'cut' }, 'Fără tranziție.');
  if (/^(?:tranzitie(?:a)? (?:lina|usoara|cu stingere|fade|dizolvare)|cu tranzitie|pune tranzitie|(?:pune )?(?:stingere|fade|dizolvare))$/.test(t)) return bg({ transition: 'fade' }, 'Tranziție lină.');
  m = t.match(/^(?:pune |fa )?tranzitia?(?: (?:de|la|pe))? (\d+(?: \d)?|[a-z]+)(?: (?:si (?:o )?jumatate))? ?(?:secunde|secunda|sec|s)$/);   // „1,5” arrives as „1 5”
  if (m) { let sec = Number(m[1].replace(' ', '.')); if (!Number.isFinite(sec)) sec = num(m[1]) ?? NaN; if (/jumatate/.test(t)) sec += 0.5;
    if (Number.isFinite(sec) && sec >= 0 && sec <= 3) return bg({ transition_seconds: sec }, `Tranziția: ${String(sec).replace('.', ',')} secunde.`); }
  if (/^(?:tranzitie(?:a)? (?:mai )?(?:lenta|lunga|incet)|tranzitia mai (?:lenta|lunga))$/.test(t)) return bg({ transition_step: 0.25 }, 'Tranziția mai lentă.');
  if (/^(?:tranzitie(?:a)? (?:mai )?(?:rapida|scurta|repede)|tranzitia mai (?:rapida|scurta))$/.test(t)) return bg({ transition_step: -0.25 }, 'Tranziția mai rapidă.');
  m = t.match(/^(?:(?:pune |fa )?(?:text(?:ul)? animat|stil(?:ul)?|tranzitia?)(?: (?:in stil|stil|pe|ca la))?|stilul) (clasic|puls|cinema|ecou|lumina|crep|creponat|hartie|editorial|colaj)$/);
  if (m) { const st = m[1] === 'creponat' ? 'crep' : m[1]; return bg({ transition: 'kin:' + st }, 'Text animat: ' + st + '.'); }
  // 🧭 „unde schimb tranziția?”, „deschide setările”: the place itself, opened and lit (no AI)
  const PLACES = [['fundal', /fundal/], ['tranzitie', /tranziti/], ['monitoare', /monitoar/], ['televizor', /televizor|\btv\b/], ['sectiuni', /sectiun|butoanele de sectiun/],
    ['md', /\bmd\b|track/], ['lumini', /lumini/], ['planificare', /planific|program(?:ul|ele)? (?:de|pe) (?:luna|viitor)/], ['reverb_online', /reverb online|alt calculator|leaga/],
    ['asistent_setari', /cheia|asistent/], ['setari', /setari/], ['verificare', /duminica e gata|verific/], ['ghid', /ghid|tur(?:ul)?\b/], ['goale', /slide-?uri(?:le)? goale/],
    ['ecrane', /ecran|aspect|font|text/], ['biblioteca', /bibliotec|acorduri|dubluri/], ['comenzi', /comenzi|macro/], ['telefoane', /telefoane|qr/]];
  if (/^(?:unde (?:schimb|gasesc|e|este|sunt|pot|fac|se)|cum (?:schimb|fac|gasesc|ajung la)|deschide|arata-?mi|du-?ma la)\b/.test(t)) {
    const hit = PLACES.find(([, re]) => re.test(t.replace(/^(?:unde \w+|cum \w+(?: \w+)?|deschide|arata-?mi|du-?ma la)\s*/, '')));
    if (hit) return one('open_place', { place: hit[0] }, 'Uite aici.');
  }
  // 💡 the hall's light, said simply: „stinge lumina în sală”, „aprinde lumina pe sală”
  // 🗣 22 Dec 2026: every zone of the hall by voice (lights_control action zone: the desk opens / closes the hall and the
  // stage, the DMX node sets the zone's group in %): „aprinde scena”, „fundalul la 40”, „barele mai încet”, „luminile după program”
  const ZW = [['sala', /^(?:(?:lumina|luminile) (?:din |in |pe |de pe )?sala|sala)$/], ['scena', /^(?:(?:lumina|luminile) (?:de pe |pe |de |din )scena|proiectoarele|lumina de scena|scena)$/],
    ['fundal', /^(?:(?:lumina|luminile) (?:din |de |pe )(?:fundal|spate))$/], ['fata', /^(?:(?:lumina|luminile) (?:din |de )fata(?: scenei)?|fata scenei)$/],
    ['bare', /^(?:barele(?: led)?|ledurile|led-urile)$/], ['toate', /^(?:toate luminile|tot|lumina peste tot)$/]];
  const zoneOf = w => ZW.find(([, re]) => re.test(w))?.[0] || '';
  const ZSAY = { sala: 'Sala', scena: 'Scena', fundal: 'Fundalul', fata: 'Fața scenei', bare: 'Barele LED', toate: 'Toate luminile' };
  if (/^(?:luminile (?:dupa|ca in|pe) program|elibereaza luminile|lasa luminile (?:pe|dupa) program)$/.test(t)) return one('lights_control', { action: 'release' }, 'Luminile urmează programul.');
  // a zone said alone, without a verb („lumina pe scenă”, „luminile din sală”) = light it
  if (/^(?:lumina|luminile) /.test(t) && zoneOf(t) && zoneOf(t) !== 'toate') return one('lights_control', { action: 'zone', zone: zoneOf(t), on: true }, `${ZSAY[zoneOf(t)]}: aprins.`);
  m = t.match(/^(aprinde|deschide|porneste|stinge|inchide|opreste) (.+)$/);
  if (m && zoneOf(m[2]) && !(zoneOf(m[2]) === 'toate' && /^(?:stinge|inchide|opreste)/.test(m[1]))) {   // „stinge toate luminile” = Blackout, below
    const z = zoneOf(m[2]), on = /^(?:aprinde|deschide|porneste)/.test(m[1]);
    return one('lights_control', { action: 'zone', zone: z, on }, `${ZSAY[z]}: ${on ? 'aprins' : 'stins'}.`);
  }
  m = t.match(/^(?:pune |da |fa )?(.+?) (?:la|pe) (\d{1,3}) ?(?:%|la suta|procente)?$/);
  if (m && zoneOf(m[1]) && zoneOf(m[1]) !== 'toate' && +m[2] <= 100) return one('lights_control', { action: 'zone', zone: zoneOf(m[1]), level: +m[2] }, `${ZSAY[zoneOf(m[1])]} la ${m[2]}%.`);
  m = t.match(/^(?:da |fa )?(.+?) mai (tare|puternic|luminos|aprins|incet|slab|putin|stins)$/);
  if (m && zoneOf(m[1]) && zoneOf(m[1]) !== 'toate') { const up = /^(?:tare|puternic|luminos|aprins)$/.test(m[2]);
    return one('lights_control', { action: 'zone', zone: zoneOf(m[1]), step: up ? 1 : -1 }, `${ZSAY[zoneOf(m[1])]} mai ${up ? 'tare' : 'încet'}.`); }

  // 🖼 background, 🎭 Look, ⏱ timer, ⚡ command / 💡 lights, 🏷 prop
  if (/^(?:fara fundal|scoate fundalul|sterge fundalul)$/.test(t)) return one('set_background', { name: '' }, 'Fără fundal.');
  v = rest(/^(?:pune )?fundal(?:ul)?\s+/); if (v) return one('set_background', { name: v }, 'Fundal: ' + v + '.');
  v = rest(/^(?:pune |aplica |treci pe )?(?:look-?ul|look|aspectul)\s+/); if (v) return one('apply_look', { look: v }, 'Look: ' + v + '.');
  m = t.match(/^(porneste|start|opreste|stop|reseteaza|reset|reia) (?:timer-?ul|cronometrul|timer) (.+)$/);
  if (m) return one('timer', { name: m[2], cmd: /opreste|stop/.test(m[1]) ? 'stop' : /reset/.test(m[1]) ? 'reset' : 'start' }, 'Timer ' + m[2] + '.');
  // 💡 Lumini DMX without AI: Blackout, effects, how bright (before „luminile X”, so „luminile la 50%” is not a scene name)
  if (/^(?:blackout|pune blackout|stinge (?:toate )?luminile|lumini(?:le)? (?:stinse|off))$/.test(t)) return one('lights_control', { action: 'blackout' }, 'Luminile sunt stinse.');
  if (/^(?:scoate|opreste|ia|gata cu) blackout-?ul$|^aprinde (?:la loc )?luminile$|^lumini(?:le)? (?:aprinse|on)$/.test(t)) return one('lights_control', { action: 'blackout_off' }, 'Luminile revin.');
  if (/^(?:stop|opreste|fara) efect(?:e|ele)?(?: de lumini| la lumini)?$/.test(t)) return one('lights_control', { action: 'stop_effects' }, 'Efectele sunt oprite.');
  m = t.match(/^(?:pune )?lumini(?:le)? (?:la|pe) (\d{1,3}) ?(?:%|la suta|procente)?$/);
  if (m && +m[1] <= 100) return one('lights_control', { action: 'level', level: +m[1] }, 'Luminile la ' + m[1] + '%.');
  if (/^(?:lumini(?:le)? mai (?:incet|slab|jos|putin)|scade luminile|da luminile mai incet)$/.test(t)) return one('lights_control', { action: 'dimmer_down' }, 'Luminile mai încet.');
  if (/^(?:lumini(?:le)? mai (?:tare|puternic|sus)|creste luminile|da luminile mai tare)$/.test(t)) return one('lights_control', { action: 'dimmer_up' }, 'Luminile mai tare.');
  v = rest(/^(?:lumini(?:le)?|scena(?: de lumini)?|pune luminile(?: pe)?|lumina)\s+(?:pe\s+)?/);
  if (v && pickName(v, names.scenes)) return one('run_command', { name: v, kind: 'light' }, 'Lumini: ' + (pickName(v, names.scenes).name) + '.');
  // 💡 „ambianța verde”, „vreau ambianța să meargă roșie”, „ledurile pe albastru”, „culoarea mov”: the colour scene (any form of the word)
  m = t.match(/^(?:vreau |fa |pune |da |schimba )?(?:ca )?(?:ambianta|ambienta|atmosfera|ledurile|led-urile|leduri|barele|culoarea|lumina|luminile)((?: (?:sa|se|mearga|fie|faca|devina|treaca|pe|in|la))*) (.+)$/);
  if (m) { const sc = colorScene(m[2], names.scenes || []); if (sc) return one('run_command', { name: sc.name, kind: 'light' }, 'Lumini: ' + sc.name + '.'); }
  // 💡 „aprinde galben”, „fă albastru”, „aprinde sala”, „culoarea roșu”: the light scene with exactly that name (or its first word)
  m = t.match(/^(?:aprinde|aprindem|porneste|da|fa|pune)(?: (?:lumina|luminile|culoarea))?(?: (?:pe|in))? (.+)$|^culoarea (.+)$/);
  if (m) {
    const want = (m[1] || m[2]).replace(/[^a-z0-9 ]/g, '').trim(), nm = x => fold(x.name).replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
    const sc = (names.scenes || []).find(x => nm(x) === want) || colorScene(want, names.scenes || []) || (names.scenes || []).find(x => nm(x).split(' ')[0] === want);
    if (sc) return one('run_command', { name: sc.name, kind: 'light' }, 'Lumini: ' + sc.name + '.');
  }
  v = rest(/^(?:ruleaza|executa|apasa|porneste comanda|comanda|fa comanda)\s+(?:comanda\s+)?/);
  if (v && (pickName(v, names.macros) || pickName(v, names.scenes))) return one('run_command', { name: v }, 'Comanda ' + (pickName(v, names.macros) || pickName(v, names.scenes)).name + '.');
  m = t.match(/^(arata|pune|ascunde|scoate|ia) (.+)$/);
  if (m && pickName(m[2], names.props) && fold(pickName(m[2], names.props).name) === m[2]) return one('toggle_prop', { name: m[2], on: /arata|pune/.test(m[1]) }, (/arata|pune/.test(m[1]) ? 'Arăt ' : 'Ascund ') + m[2] + '.');

  // 🗑 big changes: Reverb asks first (the tool itself asks; see DANGER in ai.js)
  if (/^(?:goleste|sterge|curata) (?:tot )?programul$|^sterge tot din program$/.test(t)) return one('clear_program', {}, '');
  m = t.match(new RegExp(`^(?:scoate|sterge) (?:cantarea|momentul|pozitia|punctul) ${N}(?: din program)?$`));
  if (m && num(m[1])) return one('remove_from_program', { position: num(m[1]) }, '');

  // 📖 a Bible passage („pune Ioan 3:16”, „Psalmul 23”, „adaugă în program Romani 8:28”)
  const addBible = /^(?:adauga|pune) (?:in program|in lista)\s+/.test(t) || /\s(?:in|pe) program$/.test(t);
  const ref = bibleIn(t.replace(/^(?:adauga|pune) (?:in program|in lista)\s+/, ''));
  if (ref) return one('show_bible', { ref: formatRef(ref), ...(addBible ? { add: true } : {}) }, formatRef(ref) + (addBible ? ', în program.' : '.'));

  // a name that exists: a moment of the program, a Look, a command
  v = t.replace(/^(?:pune|arata|treci la|du-te la|mergi la|deschide)\s+/, '');
  const verb = v !== t;
  if (verb && v.length >= 3 && ctx.program?.length) {
    const hit = pickName(v, ctx.program.filter(x => x.title), 'title');
    if (hit) return one('show_slide', { position: hit.position }, hit.title + '.');
  }
  if (verb && pickName(v, names.looks) && fold(pickName(v, names.looks).name) === v) return one('apply_look', { look: v }, 'Look: ' + pickName(v, names.looks).name + '.');
  return null;
}

/** „da” / „nu” after a question from Reverb (spoken or written) */
export const isYes = s => /^(?:da|sigur|confirm|confirma|ok|okay|bine|fa-?l|fa asta|da,? fa(?:-?o|-?l)?|da,? sigur|exact|corect)$/.test(fold(s));
export const isNo = s => /^(?:nu|lasa|anuleaza|stai|nu,? lasa|renunta)$/.test(fold(s));

// ------------------------------------------------------------------ fewer tools for the small local model
// qwen3:8b gets lost among 40 tools: it gets only the groups the request talks about.
const GROUPS = {
  program: { re: /cantar|piese|program|adaug|pune|scoate|muta|lista|laud|inchin|ton|moment|predic|rugaciun|anunt|categori|etichet|cantat/, tools: ['search_songs', 'add_songs', 'suggest_songs', 'add_song_to_program', 'add_item_to_program', 'remove_from_program', 'move_in_program', 'set_key', 'set_item', 'song_usage', 'clear_program'] },
  structure: { re: /strof|refren|bridge|structur|ordine|aranj|track|click|guide|ghid|tobe|bas|parte din|sectiun|acord/, tools: ['get_song_structure', 'set_arrangement', 'set_track', 'add_part_of_song', 'fill_chords', 'auto_sections', 'guide_from_recording'] },
  look: { re: /text|mare|mic|font|culoare|aspect|look|fundal|scena|proiector|ecran|alinia|umbra|majuscul|monitor/, tools: ['set_display', 'apply_look', 'set_background', 'list_backgrounds', 'screen'] },
  live: { re: /ecran|negru|logo|slide|urmator|inapoi|biblia|verset|capitol|mesaj|numarat|countdown|muzic|melodi|video|timer|cronometr|lumin|comand|scena|arata|ascunde/, tools: ['screen', 'navigate', 'show_slide', 'show_bible', 'show_message', 'countdown', 'play_media', 'run_command', 'timer', 'toggle_prop'] },
  lights: { re: /lumin|dmx|reflector|moving|chase|strob|blackout|ambian|leduri|led-uri/, tools: ['lights_list', 'lights_control', 'lights_save_scene', 'lights_link', 'run_command', 'lights_preview', 'lights_validate', 'lights_duplicate_scene', 'lights_delete_scene', 'lights_save_position'] },
  team: { re: /echip|volunt|programeaz|slujeasc|sunet|la lumini|video|sarcin|agenda|intalnir|lider|cine|duminic|planning center|pco/, tools: ['fill_team', 'schedule_person', 'leaders_tasks', 'add_task', 'add_agenda', 'pco_sync'] },
  plan: { re: /concert|eveniment|serviciu|data|ora|titlu|act|indicat|desfasur|structur|slujb|schema/, tools: ['set_outline', 'make_program', 'set_service', 'set_cues', 'set_item'] },
};
/** The tool names worth sending for this request (always get_state; at most ~22). */
export function toolsFor(text) {
  const t = fold(text), out = new Set(['get_state', 'find_anything', 'open_place']);   // 🔎 every question can search the whole app and open the place
  // „programează-l pe Andrei la lumini” is about the team, not the lights
  // „structura duminicii” is the order of the service, not the parts of a song: the program tools first, not the song's
  const service = /duminic|serviciu|slujb|program|eveniment/.test(t) && /structur|ordine|schema|\bprogram(?:ul|ului)?\b|momente/.test(t);   // not „programează-l pe Andrei”
  let hit = Object.values(GROUPS).filter(g => g.re.test(t) && !(g === GROUPS.lights && /programeaz|slujeasc|volunt|echip|\bla lumini\b/.test(t))
    && !(g === GROUPS.structure && service && !/strof|refren|bridge|track|acord|sectiun/.test(t)));
  if (service) hit = [GROUPS.plan, GROUPS.program, ...hit.filter(g => g !== GROUPS.plan && g !== GROUPS.program)];
  // 💡 about lights: their 6 main tools come first (a word like „albastră” also wakes other groups), the rest keep their order
  if (hit.includes(GROUPS.lights)) for (const n of GROUPS.lights.tools.slice(0, hit.length > 1 ? 6 : 99)) out.add(n);
  for (const g of hit.length ? hit : [GROUPS.program, GROUPS.live]) if (g !== GROUPS.lights) for (const n of g.tools) out.add(n);
  return [...out].slice(0, 26);   // 24 + the two that every question gets (find_anything, open_place)
}
/** Long, several steps, a whole program: better with Claude (when there is a key). */
export const isComplex = text => { const t = fold(text); return t.length > 220 || /\bscen\w*\b.*\blumin|\blumin\w*\b.*\bscen|\b(?:fa|creeaza|construieste|schimba)\b.*\blumin/.test(t) ||   // 💡 a light scene has many parts: better with Claude (auto)
    (t.match(/\b(?:si apoi|apoi|dupa aceea|dupa care|iar|plus)\b/g) || []).length >= 2 || /\n.*\n/.test(String(text)); };
