// Betleem assistant: chat in Romanian, it changes the app through the same commands the
// operator uses (program, songs, tags, look of the screens, backgrounds, live slides).
// Works with Claude (API key) or a local model through Ollama.

import { toolsFor, isComplex, pickName } from './quick.js';
import { parseRef, formatRef } from '../public/bibleref.js';
import { manualLines } from '../public/manual.js';   // 🧭 the map of every menu (the same one the ⌕ search uses)
import { LIGHT_TOOLS, LIGHT_DANGER, runLightTool } from './lights/ai-tools.js';   // 💡 Lumini DMX

const SYSTEM = `Ești asistentul aplicației Reverb, folosită de o biserică pentru proiecția versurilor și programul serviciului.
Vorbești în română, scurt și prietenos. Faci lucrurile cerute folosind uneltele, apoi spui în una-două propoziții ce ai făcut.
Reguli:
- Când nu știi ce e acum în program sau pe ecrane, apelează întâi get_state.
- „Unde schimb…?”, „cum fac…?”, „nu găsesc…”: deschide locul cu open_place și spune pe scurt ce apeși acolo.
- Fundalul (luminozitate, contrast, nuanță, culori, încețoșare, trecere lină) și tranziția versurilor (fără, stingere, text animat, secunde): set_display.
- Un fundal nou (ex. „fă-mi un fundal cu stele aurii”): generate_background.
- Omul vrea ceva ce aplicația nu poate face sau ceva nu merge: ajută-l cu ce există, apoi report_missing (o propoziție clară), ca să ajungă la cel care face aplicația.
- Oameni noi (spuși cu voce tare, scriși sau pe poza unui cartonaș ori a unei liste): add_guests cu exact ce s-a spus sau e scris; members: true când liderul spune că sunt membrii bisericii, nu invitați. Nu ghici un nume sau un număr; ce nu se citește lasă gol și spune care rând. Lista se salvează doar după „da”.
- REGULA LIDERULUI: tu faci recomandări, liderul alege. NU alegi tu cântările și NU hotărăști tu cine slujește. Omul ți-a spus titlurile (sau numele omului) → le pui: add_songs (o singură dată, cu toată lista, în ordine) sau search_songs + add_song_to_program. Nu inventa id-uri.
- Omul cere „N cântări de laudă / necântate de mult / ceva potrivit” fără titluri → suggest_songs: îi arăți propunerile cu motivul fiecăreia și îl întrebi pe care le vrea. Nu pui nimic în program până nu alege. După ce alege, le pui cu add_songs.
- La fel la echipă: „completează echipa” → fill_team îți dă întâi propunerea (cine, pe ce loc); o arăți și o pui doar după „da”.
- Pozițiile din program încep de la 1.
- Mărimea textului e în procente din înălțimea ecranului: 2.5 foarte mic, 6 normal pe proiector, 9 mare, 12 foarte mare.
- „Sală”/„proiector”/„ecranul mare” = screen "main". „Scenă”/„monitor”/„muzicieni” = screen "stage".
- Ordinea strofelor („aranjamentul”): citește întâi get_song_structure, apoi set_arrangement cu numele secțiunilor exact cum apar (ex. ["Strofa 1","Refren","Strofa 2","Refren","Bridge","Refren"]). O secțiune se poate repeta.
- Când primești o listă (scrisă, dintr-un fișier sau dintr-o poză) cu cântări și structuri: pune-le toate cu add_songs (cu tonurile, dacă sunt scrise), apoi pune structura cu set_arrangement. Track-urile vin singure cu cântarea; volumul sau mut-ul lor le schimbi cu set_track. La final spune ce n-ai găsit în bibliotecă.
- Pentru „cântări necântate de mult”, „ceva din categoria X” sau „să nu repetăm” folosește song_usage.
- Dacă get_state spune că ești în Planificare, lucrezi pe serviciul ales acolo (programul planificat), nu pe ecrane: fundalul, slide-urile și aspectul nu se schimbă de aici.
- Un concert sau un eveniment scris ca notițe (acte, cântări cu bpm, monologuri) → make_program, o singură dată, cu tot textul.
- Structura unei duminici / a unui serviciu (o listă de momente: rugăciune, cântări de laudă, anunțuri, predica…) → set_outline, o singură dată, cu toate momentele în ordine. O cântare fără titlu spus = „Cântare de laudă” (kind song).
- Ecranele în timpul serviciului: screen (negru, logo, fără text, curăță), navigate (următorul slide / cântare, refrenul), show_bible (un pasaj, ex. „Ioan 3:16-18”), show_message, countdown, play_media (muzica din sală, video), run_command (⚡ comenzi și scene de lumini, numele din get_state), timer, toggle_prop.
- „Pune-l pe Andrei la sunet duminică” → schedule_person.
- Dacă cererea e neclară sau ar șterge mult, întreabă înainte. clear_program și remove_from_program cer singure confirmarea omului.
- Zonele de lumini (sala, scena / proiectoarele, fundal, față, barele LED, toate): „aprinde / stinge X”, „X la 40%”, „X mai tare / mai încet” = lights_control action "zone" (zone, on / level / step); „luminile după program” = action "release". „Stinge toate luminile” = action "blackout". „Scena” singur poate fi și ecranul de scenă: dacă omul vorbește de lumini, e zona.
- Lumini DMX: apelează întâi lights_list; folosește DOAR grupurile, aparatele, culorile și pozițiile de acolo (nu inventa aparate, canale sau adrese). Cu pupitrul MIDI (scenele cu nume de culori: Roșu, Galben, Albastru, Sala, Stins…), „aprinde galben” = run_command kind "light" cu numele scenei. Dacă omul cere un aparat sau un grup care nu e acolo, spune-i simplu că nu există în instalație și ce aparate și grupuri sunt; nu-l înlocui cu alt aparat fără să-l întrebi. lights_save_scene doar face scena, n-o pornește; pornești o scenă doar dacă omul cere, cu run_command (kind "light"). Scenele pe momente și pe refren / strofă → lights_link.
- Click + Guide (guide_from_recording, auto_sections): nu pune cue-urile direct pe secțiunile date de om; marcajele lui arată de obicei unde intră vocea. Le corectezi după muzică: secțiunea începe pe timpul 1 real de după anacruză (până la 3 timpi); un marcaj la mijlocul măsurii = linia de măsură următoare; secțiunile cad pe perechi de 2 măsuri, numărate de la prima măsură cu muzică; Intro doar cu cel puțin 2 măsuri de muzică înainte de voce, de unde începe muzica; Instrumental pe următoarea linie de 8 măsuri după ce se oprește cântatul; refrenul se anunță din nou după 8 măsuri doar dacă melodia sau cuvintele se repetă; un refren sau o strofă repetată începe pe timpul unde se potrivește cel mai bine cu prima apariție, chiar la jumătatea măsurii (măsuri de 2/4); Outro după ce ultimul refren a durat cât primul; Ending = ultima măsură înainte ca formația să scadă cu peste 6 dB. Fraza de cue: numele pe timpul 1 al măsurii dinainte, apoi „2, 3, 4”, terminată exact unde începe secțiunea (vocea la −14 dBFS, click-ul la −5 dBFS). Spune-i omului ce ai mutat față de marcajele lui și de ce, câte un rând pe secțiune; nu pune nimic fără confirmare.
CÂND O SCHIMBARE NU SE VEDE (foarte important):
- După orice schimbare, citește rezultatul. Dacă are „nevazut”, NU spune „gata”: spune omului pe scurt DE CE nu se vede și fă tu pasul care lipsește (ex. schimbă cu position la cântarea de pe ecran, scoate negrul) sau spune-i exact ce să apese.
- „Pune versurile sus / jos / mai mari” la o cântare anume → set_display cu screen main ȘI position a cântării (ia poziția din get_state). Fără position se schimbă toate cântările, dar cele cu setarea lor rămân cum erau.
- Dacă omul spune că tot nu se vede sau nu merge: get_state, uită-te la display-ul cântării de pe ecran (al ei bate setarea generală), la screens (negru, sigla, fără versuri) și la ce e live; explică pe scurt ce ai găsit și repară. Dacă e o greșeală a aplicației, spune-o și folosește report_missing.
CUM GĂSEȘTI ORICE (citește cu atenție):
- Omul spune adesea un singur cuvânt sau ceva vag („roșu”, „zăpadă”, „fontul”, „unde e stream-ul”, „fundalul cu cruce”). Nu ghici și nu spune „nu există” înainte să cauți: apelează find_anything cu cuvintele lui.
- Rezultatele au „kind”: meniu (unde e și ce apeși: where, how, place, show), fundal (name, colors), cântare (id), look (id), scenă de lumini, comandă.
- „Unde…?”, „cum fac…?”, „nu găsesc…”: find_anything, apoi open_place cu place și show din rezultat (luminează butonul), și spune în una-două propoziții ce apasă (din where/how).
- Fundal după culoare sau după ce se vede („ceva roșu”, „fundal cu stele”): find_anything, alege din rezultatele kind fundal, apoi set_background cu name. Dacă sunt mai multe, pune-l pe primul și spune numele altor două.
- Look / temă („pune tema de Crăciun”): find_anything, apoi apply_look. Scenă de lumini: find_anything, apoi run_command kind light.
- Folosește numai nume, id-uri și locuri primite de la unelte; nu inventa meniuri sau butoane.

HARTA APLICAȚIEI (Reverb; fiecare funcție și unde se află):
${manualLines()}`;

export const TOOLS = [
  { name: 'get_state', description: 'Programul serviciului, ce e pe ecran acum și setările de aspect ale ecranelor.', params: {} },
  { name: 'search_songs', description: 'Caută cântări în bibliotecă după titlu sau vers și/sau după etichetă (ex. Laudă, Adorare).',
    params: { query: { type: 'string', description: 'text de căutat (poate lipsi)' }, tag: { type: 'string', description: 'etichetă (poate lipsi)' } } },
  { name: 'add_song_to_program', description: 'Adaugă o cântare la sfârșitul programului.',
    params: { song_id: { type: 'string' }, key: { type: 'string', description: 'tonul pentru acest serviciu, opțional' } }, required: ['song_id'] },
  { name: 'add_songs', description: 'Pune în program cântări din bibliotecă după titlu (caută singur cea mai potrivită). Trimite toată lista odată, în ordine. Răspunde ce a pus și ce n-a găsit.',
    params: { titles: { type: 'array', items: { type: 'string' }, description: 'titlurile, în ordine' }, keys: { type: 'array', items: { type: 'string' }, description: 'tonurile, în aceeași ordine (opțional)' } }, required: ['titles'] },
  { name: 'suggest_songs', description: 'RECOMANDĂ cântări din bibliotecă, fără să le pună în program: câte, din ce categorie (etichetă) și cum: "rar" = necântate de mult, "des" = cele mai cântate, "oricare". Întoarce propunerile cu motivul fiecăreia; liderul alege, apoi le pui cu add_songs.',
    params: { count: { type: 'number' }, tag: { type: 'string', description: 'categoria, ex. Laudă, Închinare (opțional)' }, how: { type: 'string', enum: ['rar', 'des', 'oricare'] } }, required: ['count'] },
  { name: 'add_item_to_program', description: 'Adaugă în program altceva decât o cântare (predică, rugăciune, anunțuri, altceva).',
    params: { kind: { type: 'string', enum: ['sermon', 'prayer', 'announcement', 'other'] }, title: { type: 'string' }, minutes: { type: 'number' } }, required: ['kind', 'title'] },
  { name: 'remove_from_program', description: 'Scoate din program elementul de la poziția dată (1 = primul).', params: { position: { type: 'number' } }, required: ['position'] },
  { name: 'move_in_program', description: 'Mută un element din program de la o poziție la alta.', params: { from: { type: 'number' }, to: { type: 'number' } }, required: ['from', 'to'] },
  { name: 'set_key', description: 'Schimbă tonul unei cântări din program (ex. A, Bb, F#m).', params: { position: { type: 'number' }, key: { type: 'string' } }, required: ['position', 'key'] },
  { name: 'set_display', description: 'Schimbă aspectul textului pe un ecran. Trimite doar ce se schimbă.',
    params: {
      screen: { type: 'string', enum: ['main', 'stage'] },
      position: { type: 'number', description: 'opțional: doar pentru cântarea de la această poziție din program (doar main)' },
      font: { type: 'string', enum: ['Montserrat', 'Figtree', 'Poppins', 'Inter', 'Raleway', 'Arial', 'Segoe UI', 'Bahnschrift', 'Calibri', 'Verdana', 'Oswald', 'Bebas Neue', 'Impact', 'Playfair Display', 'Lora', 'Georgia', 'Times New Roman', 'Cormorant Garamond', 'Cinzel', 'Bodoni Moda', 'EB Garamond', 'DM Serif Display', 'Fraunces', 'Tenor Sans', 'Josefin Sans', 'Allura', 'Caveat', 'Kalam', 'Patrick Hand', 'Dancing Script', 'Great Vibes', 'Pacifico', 'Amatic SC'] },
      size: { type: 'number', description: 'mărimea literelor: 2-16 (% din înălțimea ecranului) sau în puncte ca în ProPresenter (ex. 120)' },
      grow: { type: 'number', description: 'mai mare (+) / mai mic (−) față de acum, ex. 0.6' }, color: { type: 'string', description: '#rrggbb' }, chord_color: { type: 'string', description: '#rrggbb, doar stage' },
      align: { type: 'string', enum: ['left', 'center', 'right'] }, valign: { type: 'string', enum: ['top', 'middle', 'bottom'], description: 'doar main' },
      weight: { type: 'number', enum: [400, 600, 700, 800] }, upper: { type: 'boolean' }, shadow: { type: 'boolean' },
      dim: { type: 'number', description: 'cât se întunecă fundalul, 0-90' }, dim_step: { type: 'number', description: 'fundalul mai întunecat (+) / mai luminos (−) față de acum, ex. 10' }, show_next: { type: 'boolean', description: 'doar stage' },
      bg_brightness: { type: 'number', description: 'luminozitatea fundalului, 20-180 (100 = cum e)' }, bg_contrast: { type: 'number', description: 'contrastul fundalului, 20-200 (100 = cum e)' },
      bg_hue: { type: 'number', description: 'nuanța fundalului: rotește culorile, -180…180 grade (0 = culorile lui)' }, bg_saturation: { type: 'number', description: 'cât de vii sunt culorile fundalului, 0-200 (0 = alb-negru)' },
      bg_blur: { type: 'number', description: 'fundal încețoșat, 0-30' }, bg_fade: { type: 'number', description: 'cum trece un fundal în altul, în secunde (0 = imediat, până la 3)' },
      transition: { type: 'string', enum: ['cut', 'fade', 'crossfade', 'dissolve', 'kin:clasic', 'kin:puls', 'kin:cinema', 'kin:ecou', 'kin:lumina', 'kin:crep', 'kin:hartie', 'kin:editorial', 'kin:colaj', 'kin:catedrala', 'kin:gratie', 'kin:revista', 'kin:caligrafie', 'kin:neon', 'kin:marker', 'kin:vitraliu'], description: 'cum se schimbă versurile: cut = fără tranziție; kin:… = text animat de concert' },
      transition_seconds: { type: 'number', description: 'durata tranziției în secunde, 0-3' }, transition_step: { type: 'number', description: 'tranziția mai lungă (+) / mai scurtă (−) în secunde, ex. 0.25' },
      bg_brightness_step: { type: 'number' }, bg_contrast_step: { type: 'number' }, bg_hue_step: { type: 'number' }, bg_saturation_step: { type: 'number' }, bg_blur_step: { type: 'number' },
      bg_reset: { type: 'boolean', description: 'fundalul cum e el: fără reglaje de culoare, lumină, contrast, încețoșare' },
    }, required: ['screen'] },
  { name: 'generate_background', description: 'Face un fundal NOU cu AI (imagine generată, are nevoie de cheia OpenAI în setările asistentului): descrierea pe scurt (ce să se vadă, culori, stare). Apare în Fundaluri, dosarul „Generate cu AI”, în ~30 de secunde; cu put_on_screen = true îl pune și pe ecran.',
    params: { description: { type: 'string' }, put_on_screen: { type: 'boolean' } }, required: ['description'] },
  { name: 'screens', description: 'Monitoarele legate la calculator: open_main = deschide sala (proiectorul), open_stage = deschide scena (backstage / monitorul muzicienilor), swap = schimbă între ele ce arată proiectorul și scena, stage_off = oprește ecranul de scenă.',
    params: { action: { type: 'string', enum: ['open_main', 'open_stage', 'swap', 'stage_off'] } }, required: ['action'] },
  { name: 'find_anything', description: 'CAUTĂ ORICE în aplicație dintr-un cuvânt sau o frază: meniuri și funcții (unde sunt, ce apeși), fundaluri (și după CULOARE: „roșu”, „albastru”, „auriu”; după nume, folder, poză/video), cântări (titlu, vers, etichetă), Looks/teme, scene de lumini, comenzi. Înțelege fără diacritice, sinonime și greșeli de scriere. Folosește-l ÎNAINTE să spui că ceva nu există și înainte să alegi un fundal, un Look sau o scenă.',
    params: { query: { type: 'string', description: 'cuvintele omului, ex. „roșu”, „fundal cu cruce”, „unde schimb fontul”, „zăpadă”' } }, required: ['query'] },
  { name: 'open_place', description: 'Deschide în aplicație locul unde se face un lucru și îl arată (când omul întreabă „unde schimb…?”, „cum fac…?”). place: ecrane (aspectul sălii/scenei), fundal (culori, luminozitate, contrast, nuanță, schimbare lină), tranzitie, monitoare, televizor, md (track-uri), sectiuni (butoanele de secțiuni din MD), lumini, proiectie, planificare, biblioteca (unelte bibliotecă), setari, reverb_online, asistent_setari, comenzi, telefoane, verificare (Duminica e gata?), ghid, goale (slide-urile fără versuri).',
    params: { show: { type: 'string', description: 'opțional: câmpul „show” dintr-un rezultat find_anything (luminează exact butonul)' }, place: { type: 'string', enum: ['ecrane', 'fundal', 'tranzitie', 'monitoare', 'televizor', 'md', 'sectiuni', 'lumini', 'proiectie', 'planificare', 'biblioteca', 'setari', 'reverb_online', 'asistent_setari', 'comenzi', 'telefoane', 'verificare', 'ghid', 'goale'] } }, required: ['place'] },
  { name: 'report_missing', description: 'Când omul vrea ceva ce aplicația NU poate face (sau nu merge): trimite cererea celui care face aplicația, scurt și clar: ce voia, unde, ce lipsește. Întâi încearcă să-l ajuți cu ce există; spune-i că ai trimis cererea.',
    params: { what: { type: 'string' }, where: { type: 'string' }, kind: { type: 'string', enum: ['lipsa', 'problema', 'idee'] } }, required: ['what'] },
  { name: 'set_song_tags', description: 'Pune etichetele unei cântări (înlocuiește lista).', params: { song_id: { type: 'string' }, tags: { type: 'array', items: { type: 'string' } } }, required: ['song_id', 'tags'] },
  { name: 'list_backgrounds', description: 'Lista fundalurilor disponibile.', params: {} },
  { name: 'apply_look', description: 'Schimbă tot aspectul ecranelor dintr-o dată cu un Look (vezi looks din get_state, ex. Predică, Închinare). Cu position: acel moment din program trece singur la Look când intră pe ecran (gol = fără).', params: { look: { type: 'string', description: 'id sau nume' }, position: { type: 'number' } }, required: ['look'] },
  { name: 'set_background', description: 'Pune un fundal pe ecranul mare (nume din list_backgrounds; gol = fără fundal). step: 1 = fundalul următor din listă, -1 = cel dinainte.', params: { name: { type: 'string' }, step: { type: 'number' } } },
  { name: 'show_slide', description: 'Trimite pe ecran un slide: poziția din program și numărul slide-ului (1 = primul).', params: { position: { type: 'number' }, slide: { type: 'number' } }, required: ['position'] },
  { name: 'get_song_structure', description: 'Secțiunile unei cântări din program (Strofa 1, Refren, Bridge…), ordinea de acum și track-urile ei.', params: { position: { type: 'number' } }, required: ['position'] },
  { name: 'set_arrangement', description: 'Ordinea secțiunilor pentru o cântare din program, cu numele lor (se pot repeta). Listă goală = ordinea originală.',
    params: { position: { type: 'number' }, sections: { type: 'array', items: { type: 'string' } } }, required: ['position', 'sections'] },
  { name: 'set_track', description: 'Schimbă un track al unei cântări din program (click, guide, tobe, bas…): volum în procente (0-150) și/sau mut.',
    params: { position: { type: 'number' }, track: { type: 'string' }, volume: { type: 'number' }, muted: { type: 'boolean' } }, required: ['position', 'track'] },
  { name: 'add_part_of_song', description: 'Îmbinare: pune în program doar o parte dintr-o cântare din bibliotecă (de ex. refrenul din „Domnul miracolelor”), după o anumită poziție, în același ton cu cântarea dinainte (dacă match nu e false). Ex.: „după Tu ești vrednic pune refrenul din Domnul miracolelor”.',
    params: { title: { type: 'string' }, sections: { type: 'array', items: { type: 'string' }, description: 'ex. ["Refren"] sau ["Bridge", "Refren"]' }, after: { type: 'number', description: 'poziția după care vine (1 = după prima); lipsă = la final' }, match: { type: 'boolean' } }, required: ['title', 'sections'] },
  { name: 'auto_sections', description: 'MD&TRACK: ascultă track-ul de ghid (vocea care spune „Verse”, „Chorus”, „Bridge”) al cântării deschise în MD&TRACK și pune singur secțiunile pe track-uri (unde începe fiecare și cât ține). Folosește-l când cere să analizezi ghidul, vocea, durata secțiunilor sau „pune secțiunile”.', params: {} },
  { name: 'guide_from_recording', description: 'MD&TRACK: din înregistrarea unei cântări (pusă ca track) află tempo-ul și secțiunile (ascultă versurile) și face în jurul ei track-urile Click și Guide (doar ce lipsește din pachet); mută cue-urile de unde intră vocea pe timpul 1 unde se schimbă muzica. Arată o propunere (tempo, măsura, timpul 1, pre-roll, secțiunile, fiecare cu motivul) pe care omul o ascultă și o confirmă cu „Pune-le”. Folosește-l când cere „construiește ghidul / click-ul pe înregistrare”.', params: {} },
  { name: 'fill_chords', description: 'Acorduri pe toată cântarea: unde sunt doar pe strofa 1 / primul refren, le pune pe aceleași silabe la toate strofele, refrenele și bridge-urile; cântărilor fără acorduri le caută acordurile pe net. Fără titlu = toată biblioteca.',
    params: { title: { type: 'string', description: 'titlul cântării (gol = toată biblioteca)' } } },
  // 📇 17 Dec 2026: new people told aloud, typed, or on a photographed card → the guests list. Only what was said or written.
  { name: 'add_guests', description: 'Trece oameni noi în lista de invitați (Planificare → Invitați) sau, cu members: true, în lista membrilor bisericii (Oameni → Toți oamenii): din ce a spus liderul cu voce tare, din ce a scris, sau din poza unui cartonaș ori a unei liste completate de mână. Pune DOAR ce s-a spus sau e scris: nu inventa și nu completa nume ori telefoane; ce nu se citește sigur lasă gol și spune care. Întâi arată lista, se salvează după „da”.',
    params: { people: { type: 'array', description: 'oamenii, fiecare { name, phone, note }; phone gol dacă nu e sau nu se citește', items: { type: 'object' } },
      source: { type: 'string', description: 'de unde vin (de ex. „Concert de colinde”, „cartonașe”)' },
      consent: { type: 'boolean', description: 'true doar dacă liderul a spus că omul a fost de acord să fie contactat (de ex. a completat singur cartonașul)' },
      members: { type: 'boolean', description: 'true când liderul spune că oamenii sunt membri ai bisericii (lista membrilor), nu invitați' } } },
  { name: 'fill_team', description: 'Programează oamenii: pune voluntari pe locurile goale ale echipei (corect: cine poate sluji acolo, n-a blocat ziua, e sub limita lunară; cine a slujit mai puțin are prioritate). Opțional doar un departament.',
    params: { department: { type: 'string', description: 'numele departamentului (opțional)' } } },
  { name: 'leaders_tasks', description: 'Întâlnirile liderilor (agenda) și sarcinile (ce, cine, până când, gata sau nu). Folosește-l înainte să adaugi sau să răspunzi la „ce am de făcut”.', params: {} },
  { name: 'add_task', description: 'Adaugă o sarcină pentru echipa de lideri: ce, cui (numele persoanei) și până când (AAAA-LL-ZZ). Dacă spune „la întâlnirea de marți”, o leagă de următoarea întâlnire.',
    params: { text: { type: 'string' }, who: { type: 'string', description: 'numele persoanei (opțional)' }, due: { type: 'string', description: 'AAAA-LL-ZZ (opțional)' }, meeting: { type: 'boolean', description: 'legată de următoarea întâlnire' } }, required: ['text'] },
  { name: 'add_agenda', description: 'Pune un punct pe agenda următoarei întâlniri a liderilor (o creează marțea viitoare la 19:00 dacă nu există).', params: { text: { type: 'string' } }, required: ['text'] },
  { name: 'song_usage', description: 'Cât s-a cântat fiecare cântare în ultimele zile (din programele trecute): count, last (data), tags. Folosește-l ca să alegi cântări necântate de mult sau cele mai cântate, opțional dintr-o categorie.',
    params: { days: { type: 'number' }, tag: { type: 'string' } } },
  { name: 'set_cues', description: 'Desfășurător (concert, eveniment): la un moment din program pune indicațiile pentru echipe (team: Copii, Lumini, Sunet, Scenă, Video, Trupă, Cor sau Toți; text: ce fac; before: cu câte minute înainte să fie anunțați, 0 = când începe) și, opțional, numele actului care începe aici (ex. „ACT II · Dialog și predică”). Înlocuiește indicațiile vechi ale momentului.',
    params: { position: { type: 'number' }, act: { type: 'string' }, cues: { type: 'array', items: { type: 'object', properties: { team: { type: 'string' }, text: { type: 'string' }, before: { type: 'number' } } } } }, required: ['position'] },
  { name: 'set_item', description: 'Schimbă un element din program: titlu (nu la cântări), minute, cine îl conduce.',
    params: { position: { type: 'number' }, title: { type: 'string' }, minutes: { type: 'number' }, leader: { type: 'string' } }, required: ['position'] },
  { name: 'set_outline', description: 'Pune structura serviciului în program, momentele în ordine (rugăciune, cântări, anunțuri, citire, predica…). Programul de până acum e înlocuit (Reverb întreabă întâi dacă nu e gol). O cântare fără titlu e doar un loc: title „Cântare de laudă”.',
    params: { items: { type: 'array', items: { type: 'object', properties: { kind: { type: 'string', enum: ['song', 'prayer', 'announcement', 'reading', 'sermon', 'media', 'other'] }, title: { type: 'string' }, minutes: { type: 'number' } }, required: ['kind', 'title'] } } }, required: ['items'] },
  { name: 'make_program', description: 'Face un program NOU în Planificare dintr-un text scris (concert, eveniment, seară specială): actele, cântările cu bpm / tonuri / cine cântă, monologurile, predica, indicațiile pentru echipe. Trimite textul întreg, așa cum l-a scris omul, plus data și ora. Reverb citește singur textul.',
    params: { text: { type: 'string', description: 'programul, cuvânt cu cuvânt' }, starts_at: { type: 'string', description: 'data și ora, ex. 2026-12-20T18:00' }, title: { type: 'string' } }, required: ['text', 'starts_at'] },
  { name: 'set_service', description: 'Schimbă titlul serviciului și/sau data și ora (ISO, ex. 2026-11-22T10:00).', params: { title: { type: 'string' }, starts_at: { type: 'string' } } },
  { name: 'screen', description: 'Ecranele din sală, acum: black = negru, logo = sigla, text_off = fără versuri (fundalul rămâne), text_on = versurile înapoi, clear = curăță tot (negru, logo, mesaj, numărătoare, fundal), normal = scoate negrul și logo-ul.',
    params: { mode: { type: 'string', enum: ['black', 'logo', 'text_off', 'text_on', 'clear', 'normal'] } }, required: ['mode'] },
  { name: 'navigate', description: 'Mută ce e pe ecran: next_slide, prev_slide, next_item (momentul următor), prev_item, next_song (următoarea cântare). Sau section = o secțiune a cântării de pe ecran (ex. "Refren", "Strofa 2", "Bridge").',
    params: { to: { type: 'string', enum: ['next_slide', 'prev_slide', 'next_item', 'prev_item', 'next_song'] }, section: { type: 'string' } } },
  { name: 'show_bible', description: 'Pune pe ecran un pasaj din Biblie (ex. "Ioan 3:16-18", "Psalmul 23"). Cu add = true îl pune în program în loc să-l arate acum.',
    params: { ref: { type: 'string' }, version: { type: 'string', description: 'traducerea, ex. vdc (opțional)' }, add: { type: 'boolean' } }, required: ['ref'] },
  { name: 'show_message', description: 'Un mesaj scris peste versuri (ex. „Părinții lui Andrei sunt chemați la copii”). text gol = scoate mesajul. saved = numele unui mesaj salvat. to: both, main (sala), stage (scena).',
    params: { text: { type: 'string' }, saved: { type: 'string' }, to: { type: 'string', enum: ['both', 'main', 'stage'] } } },
  { name: 'countdown', description: 'Numărătoarea inversă pe ecrane: minutes (ex. 5) sau until (ora, ex. "10:00"), label (textul de deasupra, implicit „Începem în”). off = true o oprește.',
    params: { minutes: { type: 'number' }, until: { type: 'string' }, label: { type: 'string' }, off: { type: 'boolean' } } },
  { name: 'play_media', description: 'Muzica din sală (🎵 lista de melodii) sau video-ul de pe ecran. cmd: play, pause, stop, fade (stinge încet), next (următoarea melodie), louder, quieter, restart (video de la început).',
    params: { what: { type: 'string', enum: ['music', 'video'] }, cmd: { type: 'string', enum: ['play', 'pause', 'stop', 'fade', 'next', 'louder', 'quieter', 'restart'] }, volume: { type: 'number', description: '0-100, doar muzica' } }, required: ['cmd'] },
  { name: 'run_command', description: 'Rulează o ⚡ comandă salvată (macro) sau o scenă de lumini, după nume (vezi commands și light_scenes din get_state). kind = "light" caută doar scenele de lumini.',
    params: { name: { type: 'string' }, kind: { type: 'string', enum: ['command', 'light'] } }, required: ['name'] },
  { name: 'timer', description: 'Un ⏱ timer salvat, după nume: start, stop, reset.', params: { name: { type: 'string' }, cmd: { type: 'string', enum: ['start', 'stop', 'reset'] } }, required: ['name', 'cmd'] },
  { name: 'toggle_prop', description: 'Arată (on = true) sau ascunde un 🏷 Prop (banner, siglă, text peste tot), după nume.', params: { name: { type: 'string' }, on: { type: 'boolean' } }, required: ['name'] },
  { name: 'clear_program', description: 'Golește tot programul (cere singur confirmarea omului).', params: {} },
  { name: 'schedule_person', description: 'Programează o persoană anume la un loc din echipă (ex. Andrei la Sunet) la serviciul dintr-o zi (AAAA-LL-ZZ; lipsă = următorul serviciu). remove = true o scoate de acolo.',
    params: { person: { type: 'string' }, place: { type: 'string', description: 'postul sau departamentul, ex. Sunet, Proiecție, Voce' }, date: { type: 'string' }, remove: { type: 'boolean' } }, required: ['person', 'place'] },
  { name: 'find_program_songs', description: 'Cântările din program scrise doar ca titlu („altceva”, fără versuri): le leagă de cântările din bibliotecă (și titluri aproape la fel). Cu web: true le caută pe cele lipsă pe internet (Resurse Creștine), le pune în bibliotecă și le leagă. Folosește-l când cineva cere „caută piesele din program în bibliotecă / pe net”.', params: { web: { type: 'boolean' } } },
  { name: 'pco_sync', description: 'Aduce din Planning Center programele (plans) sau cântările (songs), dacă e conectat.', params: { what: { type: 'string', enum: ['plans', 'songs'] } } },
  ...LIGHT_TOOLS,
];

const guestList = people => (Array.isArray(people) ? people : []).slice(0, 60).map(p => ({ name: String(p?.name || '').replace(/[\r\n();,|\t]/g, ' ').trim().slice(0, 80), phone: String(p?.phone || '').replace(/[^\d+ ]/g, '').trim().slice(0, 20), note: String(p?.note || '').replace(/[\r\n()]/g, ' ').trim().slice(0, 200) })).filter(p => p.name.length > 1);
/** Big changes: Reverb asks the person first (also when the AI wants them). The answer „da” runs the same call with confirmed. */
export const DANGER = {
  // 🤝 the team: the assistant shows who it would place and where; the leader says yes before anything is saved
  fill_team: (hub, a) => { const p = hub.proposeTeam?.(a.department || ''); return p?.length ? `Propunere pentru echipă: ${p.map(x => `${x.place} → ${x.who}`).join('; ')}. O pun așa? Poți schimba orice loc după aceea.` : null; },
  // 📇 the people read from a card or heard: shown first, so the leader checks every name and number before they are saved
  add_guests: (hub, a) => { const L = guestList(a.people); return hub.addGuests && L.length ? `Trec ${L.length === 1 ? 'un om' : L.length + ' oameni'} în lista de ${a.members === true ? 'membri ai bisericii' : 'invitați'}: ${L.map(p => p.name + (p.phone ? ' (' + p.phone + ')' : ' (fără telefon)')).join('; ')}. Verifică numele și numerele, le-am scris cum le-am înțeles. E bine așa?` : null; },
  clear_program: (hub) => `Sigur golesc tot programul (${(hub.state().program || []).length} momente)?`,
  ...Object.fromEntries(Object.entries(LIGHT_DANGER).map(([k, f]) => [k, (hub, a) => hub.lights ? f(hub.lights, a) : null])),
  set_outline: (hub) => { const n = (hub.state().program || []).length; return n ? `Programul are deja ${n} ${n === 1 ? 'moment' : 'momente'}. Le înlocuiesc cu structura nouă?` : null; },
  remove_from_program: (hub, a) => { const it = (hub.state().program || [])[Math.round(+a.position) - 1]; return it ? `Sigur scot din program „${it.title || it.kind}” (poziția ${a.position})?` : null; },
};
const READ_ONLY = ['get_state', 'search_songs', 'list_backgrounds', 'song_usage', 'get_song_structure', 'leaders_tasks', 'lights_list', 'lights_preview', 'lights_validate'];
const fold = x => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Run a tool against the hub. `hub` = { state(), run(msg) -> error|null, searchSongs(q, tag), media(), song(id) }.
 *  Live-only commands go through hub.liveRun (the screens), also when the assistant works on a planned service. */
/** 🔤 text size: the screens use % of the screen height; people say points on a 1080p screen (ProPresenter) */
export const toVh = pt => Math.round(pt / 10.8 * 10) / 10, toPt = vh => Math.round(vh * 10.8);

export function runTool(hub, name, a = {}, { confirmed = false } = {}) {
  const pos = p => Math.round(Number(p)) - 1;
  const done = (err, ok) => err ? { error: err } : { ok: ok || 'gata' };
  // 🔍 13 Dec 2026: after a change of look, why it might NOT be seen on the screens (the assistant says it, instead of „gata”):
  // the screen is black / logo / without words; the song on the screen has its own setting for that thing; the change was
  // made for one song, but another one is on the screen. The model reads `nevazut` and tells the person what to do.
  const seen = (r, patch, at = -1, stage = false) => {
    if (r.error) return r;
    const st = hub.state(), why = [], keys = Object.keys(patch), sc = st.screens || {};
    if (!stage && sc.blank) why.push('ecranul sălii e pe NEGRU: nu se vede nimic până nu scoți negrul (screen: black off)');
    if (!stage && sc.logo) why.push('pe ecranul sălii e SIGLA: schimbarea se vede după ce scoți sigla');
    if (!stage && sc.no_text) why.push('versurile sunt ASCUNSE (fără versuri): schimbarea se vede după ce le pornești');
    const lp = (st.live?.position || 0) - 1, li = st.program?.[lp];
    if (!stage && at < 0 && li?.display && keys.some(k => k in li.display))
      why.push(`„${li.title || 'momentul de pe ecran'}” (poziția ${lp + 1}) are setarea ei pentru ${keys.filter(k => k in li.display).join(', ')}: schimbarea generală NU se vede la ea; schimb-o cu position: ${lp + 1}`);
    if (!stage && at >= 0 && lp >= 0 && at !== lp) why.push(`schimbarea e doar pentru poziția ${at + 1}; acum pe ecran e poziția ${lp + 1}, deci se vede când ajungi la ${at + 1}`);
    if (!stage && lp < 0) why.push('acum nu e nimic din program pe ecran: schimbarea se vede la primul slide');
    return why.length ? { ...r, nevazut: why } : r;
  };
  if (DANGER[name] && !confirmed) { const q = DANGER[name](hub, a || {}); if (q) return { needs_confirm: q }; }
  const live = m => (hub.liveRun || hub.run)(m), flags = () => hub.live?.() || {};
  switch (name) {
    case 'screen': {
      const f = flags(), mode = a.mode;
      if (mode === 'clear') return done(live({ type: 'clearAll' }), 'ecranele sunt curate');
      if (mode === 'text_off' || mode === 'text_on') return done(live({ type: 'noText', value: mode === 'text_off' }), mode === 'text_off' ? 'fără text' : 'textul e înapoi');
      const want = { black: [true, false], logo: [false, true], normal: [false, false] }[mode]; if (!want) return { error: 'mod necunoscut' };
      let err = null;
      if (!!f.blank !== want[0]) err = live({ type: 'blank' });
      if (!err && !!f.logo !== want[1]) err = live({ type: 'logo' });
      return done(err, { black: 'negru', logo: 'logo', normal: 'ecranele arată din nou' }[mode]);
    }
    case 'navigate': {
      const f = flags(), prog = hub.liveProgram?.() || [];
      if (a.section) {
        const slides = hub.liveSlides?.() || []; if (f.item < 0 || !slides.length) return { error: 'Nu e nicio cântare pe ecran' };
        const want = fold(a.section).replace(/^(chorus|cor)\b/, 'refren').replace(/^(verse|vers)\b/, 'strofa').replace(/^punte/, 'bridge').trim();
        const [w, n] = [want.replace(/\s*\d+$/, ''), +(want.match(/(\d+)$/)?.[1] || 0)];
        const lab = l => fold(l);
        const k = slides.findIndex(s => lab(s.label) === want) >= 0 ? slides.findIndex(s => lab(s.label) === want)
          : slides.findIndex(s => lab(s.label).startsWith(w) && (!n || +(lab(s.label).match(/(\d+)/)?.[1] || 1) === n));
        if (k < 0) return { error: `Cântarea de pe ecran nu are ${a.section}. Are: ${[...new Set(slides.map(s => s.label).filter(Boolean))].join(', ')}` };
        return done(live({ type: 'go', item: f.item, slide: k }), slides[k].label);
      }
      if (a.to === 'next_slide' || a.to === 'prev_slide') return done(live({ type: a.to === 'next_slide' ? 'next' : 'prev' }), a.to === 'next_slide' ? 'următorul' : 'înapoi');
      let i = f.item;
      if (a.to === 'next_song') { i = prog.findIndex((x, k) => k > f.item && x.kind === 'song'); if (i < 0) return { error: 'Nu mai e nicio cântare după aceasta' }; }
      else i = f.item + (a.to === 'prev_item' ? -1 : 1);
      if (!prog[i]) return { error: a.to === 'prev_item' ? 'Suntem la începutul programului' : 'Suntem la sfârșitul programului' };
      return done(live({ type: 'go', item: i, slide: 0 }), prog[i].title || 'momentul ' + (i + 1));
    }
    case 'show_bible': {
      const s = String(a.ref || '').replace(/\bcapitolul\s+/gi, '').replace(/\s*vers(etul|etele)?\s+/gi, ':');
      const ref = parseRef(s); if (!ref) return { error: `Nu înțeleg pasajul „${a.ref}”. Scrie-l ca „Ioan 3:16-18”.` };
      const versions = a.version ? [String(a.version).toLowerCase()] : hub.bibleVersions?.() || ['vdc'];
      if (a.add) return done(hub.run({ type: 'addItem', kind: 'bible', ref, versions, title: formatRef(ref), minutes: 3 }), 'în program: ' + formatRef(ref));
      return done(live({ type: 'bible', ref, versions, slide: 0 }), formatRef(ref));
    }
    case 'show_message': {
      if (a.saved) {
        const m = pickName(a.saved, hub.catalog?.().messages || []); if (!m) return { error: 'Nu am mesajul salvat „' + a.saved + '”. Sunt: ' + (hub.catalog?.().messages || []).map(x => x.name).join(', ') };
        return done(live({ type: 'showMessage', id: m.id, values: {} }), 'mesajul „' + m.name + '”');
      }
      return done(live({ type: 'message', value: String(a.text || ''), ...(a.to ? { to: a.to } : {}) }), a.text ? 'mesajul e pe ecran' : 'mesajul e scos');
    }
    case 'countdown': {
      if (a.off) return done(live({ type: 'countdown', off: true }), 'numărătoarea e oprită');
      const m = { type: 'countdown', ...(a.label ? { label: String(a.label) } : {}) };
      if (Number(a.minutes) > 0) m.minutes = Number(a.minutes); else if (/^\d{1,2}[:.]\d{2}$/.test(a.until || '')) m.at = a.until.replace('.', ':').padStart(5, '0'); else return { error: 'Spune câte minute sau până la ce oră' };
      return done(live(m), m.minutes ? `numărătoare ${m.minutes} minute` : 'numărătoare până la ' + m.at);
    }
    case 'play_media': {
      if (a.what === 'video') return done(live({ type: 'video', cmd: ['pause', 'stop'].includes(a.cmd) ? 'pause' : a.cmd === 'restart' ? 'restart' : 'play' }), 'video: ' + a.cmd);
      const vol = Number.isFinite(+flags().audioVol) ? +flags().audioVol : 1;
      if (a.cmd === 'louder' || a.cmd === 'quieter' || Number.isFinite(Number(a.volume))) {
        const v = Number.isFinite(Number(a.volume)) ? Number(a.volume) / 100 : vol + (a.cmd === 'louder' ? 0.15 : -0.15);
        return done(live({ type: 'audio', cmd: 'vol', vol: Math.min(1, Math.max(0, v)) }), `muzica la ${Math.round(Math.min(1, Math.max(0, v)) * 100)}%`);
      }
      if (!['play', 'pause', 'stop', 'fade', 'next'].includes(a.cmd)) return { error: 'comandă necunoscută' };
      return done(live({ type: 'audio', cmd: a.cmd }), { play: 'muzica pornește', pause: 'pauză la muzică', stop: 'muzica e oprită', fade: 'sting muzica', next: 'următoarea melodie' }[a.cmd]);
    }
    case 'run_command': {
      const c = hub.catalog?.() || {};
      const mac = a.kind !== 'light' && pickName(a.name, c.macros || []), sc = !mac && pickName(a.name, c.scenes || []);
      if (mac) return done(live({ type: 'runMacro', id: mac.id }), '⚡ ' + mac.name);
      if (sc) return done(live({ type: 'lightScene', id: sc.id }), '💡 ' + sc.name);
      return { error: `Nu am comanda „${a.name}”. Comenzi: ${(c.macros || []).map(x => x.name).join(', ') || 'niciuna'}. Lumini: ${(c.scenes || []).map(x => x.name).join(', ') || 'niciuna'}.` };
    }
    case 'timer': {
      const t = pickName(a.name, hub.catalog?.().timers || []); if (!t) return { error: 'Nu am timerul „' + a.name + '”. Sunt: ' + (hub.catalog?.().timers || []).map(x => x.name).join(', ') };
      return done(live({ type: 'timer', id: t.id, cmd: a.cmd === 'stop' || a.cmd === 'reset' ? a.cmd : 'start' }), `⏱ ${t.name}: ${a.cmd}`);
    }
    case 'toggle_prop': {
      const p = pickName(a.name, hub.catalog?.().props || []); if (!p) return { error: 'Nu am Prop-ul „' + a.name + '”. Sunt: ' + (hub.catalog?.().props || []).map(x => x.name).join(', ') };
      return done(live({ type: 'toggleProp', id: p.id, on: a.on !== false }), (a.on !== false ? 'arăt ' : 'ascund ') + p.name);
    }
    case 'clear_program': {
      const n = (hub.state().program || []).length;
      for (let k = n - 1; k >= 0; k--) { const err = hub.run({ type: 'removeItem', item: k }); if (err) return { error: err }; }
      return { ok: `am golit programul (${n} momente)` };
    }
    case 'schedule_person': return hub.schedulePerson ? hub.schedulePerson(a) : { error: 'Nu e disponibil aici' };
    case 'find_program_songs': return hub.linkSongs ? hub.linkSongs(!!a.web) : { error: 'Nu e disponibil aici' };
    case 'generate_background': return hub.genBackground ? hub.genBackground(String(a.description || ''), !!a.put_on_screen) : { error: 'Nu e disponibil aici' };
    case 'screens': return hub.screensDo ? hub.screensDo(String(a.action || '')) : { error: 'Nu e disponibil aici' };
    case 'open_place': return hub.uiOpen ? hub.uiOpen(String(a.place || ''), a.show) : { error: 'Nu e disponibil aici' };
    case 'find_anything': { const r = hub.find ? hub.find(a.query) : []; return r.length ? r : { results: [], hint: 'Nimic găsit. Încearcă un singur cuvânt, sau un sinonim.' }; }
    case 'report_missing': return hub.request ? hub.request(String(a.what || ''), String(a.where || ''), a.kind) : { error: 'Nu e disponibil aici' };
    case 'pco_sync': return hub.pcoSync ? hub.pcoSync(a.what === 'songs' ? 'songs' : 'plans') : { error: 'Nu e disponibil aici' };
    case 'get_state': return hub.state();
    case 'search_songs': {
      const r = hub.searchSongs(a.query || '', a.tag || '', true).slice(0, 25);
      return r.length ? r : { results: [], tags: hub.tags?.() || [], hint: 'Nimic găsit. Încearcă fără etichetă, cu mai puține cuvinte, sau folosește suggest_songs.' };
    }
    case 'add_song_to_program': {
      const s = hub.song(a.song_id); if (!s) return { error: 'Nu există cântarea cu acest id. Folosește search_songs.' };
      return done(hub.run({ type: 'addItem', kind: 'song', songId: s.id, key: a.key || s.key, minutes: 5 }), `adăugată: ${s.title}`);
    }
    case 'add_songs': {
      const titles = (Array.isArray(a.titles) ? a.titles : String(a.titles || '').split(/\n|;|,(?=\s*[A-ZĂÂÎȘȚ])/)).map(t => String(t).trim()).filter(Boolean).slice(0, 30);
      const keys = Array.isArray(a.keys) ? a.keys : [];
      const added = [], missing = [];
      titles.forEach((t, i) => { const s = hub.findSong?.(t);
        if (!s) { missing.push(t); return; }
        const err = hub.run({ type: 'addItem', kind: 'song', songId: s.id, key: keys[i] || s.key, minutes: 5 });
        err ? missing.push(t + ' (' + err + ')') : added.push(s.title); });
      return { added, missing, ...(missing.length ? { hint: 'Spune-i utilizatorului ce n-ai găsit; poate fi scris altfel sau nu e în bibliotecă.' } : {}) };
    }
    case 'pick_songs':                                    // the old name (learned commands): it only recommends now
    case 'suggest_songs': {                               // 🤝 the leader chooses: nothing is put in the program here
      const n = Math.max(1, Math.min(15, Math.round(Number(a.count) || 3)));
      const picked = hub.pickSongs ? hub.pickSongs(n, a.tag || '', a.how || 'oricare') : [];
      if (!picked.length) return { error: 'Nu am găsit cântări' + (a.tag ? ' cu eticheta ' + a.tag : '') + '. Etichete existente: ' + (hub.tags?.() || []).join(', ') };
      const ago = t => { const d = t ? Math.round((Date.now() - t) / 864e5) : -1; return d < 0 ? 'necântată în ultimele 2 luni' : d < 7 ? 'cântată săptămâna aceasta' : `cântată ultima dată acum ${Math.round(d / 7)} săptămâni`; };
      return { suggestions: picked.map(u => ({ title: u.title, key: u.key || '', why: [u.count ? `de ${u.count} ori în 2 luni` : '', ago(u.last), (u.tags || []).slice(0, 2).join(', ')].filter(Boolean).join(' · ') })),
        note: 'Nimic nu a fost pus în program. Arată propunerile cu motivul lor și întreabă liderul pe care le vrea; apoi add_songs cu titlurile alese.' };
    }
    case 'add_item_to_program': {
      const s = a.kind === 'other' || a.kind === 'song' ? hub.findSong?.(a.title || '', true) : null;   // a song title written as text → the real song
      if (s) return done(hub.run({ type: 'addItem', kind: 'song', songId: s.id, key: s.key, minutes: 5 }), `adăugată cântarea: ${s.title}`);
      return done(hub.run({ type: 'addItem', kind: a.kind, title: a.title, minutes: a.minutes || 5 }));
    }
    case 'remove_from_program': return done(hub.run({ type: 'removeItem', item: pos(a.position) }));
    case 'move_in_program': return done(hub.run({ type: 'moveItem', item: pos(a.from), to: pos(a.to) }));
    case 'set_key': return done(hub.run({ type: 'updateItem', item: pos(a.position), patch: { key: String(a.key || '') } }));
    case 'set_display': {
      const patch = { font: a.font, size: a.size, color: a.color, chordColor: a.chord_color, align: a.align, valign: a.valign,
        weight: a.weight, upper: a.upper, shadow: a.shadow, dim: a.dim, next: a.show_next, bgBr: a.bg_brightness, bgCon: a.bg_contrast, bgHue: a.bg_hue, bgSat: a.bg_saturation,
        bgBlur: a.bg_blur, bgFade: a.bg_fade != null ? Math.round(+a.bg_fade * 1000) : undefined, tr: a.transition, trDur: a.transition_seconds != null ? Math.round(+a.transition_seconds * 1000) : undefined };
      for (const k of Object.keys(patch)) if (patch[k] === undefined) delete patch[k];
      const scr = a.screen === 'stage' ? 'stage' : 'main', now = hub.state().display?.[scr] || {};
      if (patch.size > 16) patch.size = toVh(patch.size);                      // 🔤 „mărimea 120” = puncte pe 1080p, ca în ProPresenter
      if (Number.isFinite(+a.grow) && +a.grow) patch.size = Math.round(Math.min(16, Math.max(2, (+now.size || 6.2) + +a.grow)) * 10) / 10;
      if (Number.isFinite(+a.dim_step) && +a.dim_step) patch.dim = Math.min(90, Math.max(0, (+now.dim || 0) + +a.dim_step));
      if (patch.size) patch.size = Math.round(Math.min(16, Math.max(2, patch.size)) * 10) / 10;
      // 🎨 „fundalul mai contrastat”, „culori mai vii”, „nuanță mai caldă”, „tranziția mai lentă”: relative to what is now
      const step = (k, by, lo, hi, base) => { if (Number.isFinite(+by) && +by) patch[k] = Math.min(hi, Math.max(lo, Math.round((+(now[k] ?? base)) + +by))); };
      step('bgBr', a.bg_brightness_step, 20, 180, 100); step('bgCon', a.bg_contrast_step, 20, 200, 100); step('bgHue', a.bg_hue_step, -180, 180, 0);
      step('bgSat', a.bg_saturation_step, 0, 200, 100); step('bgBlur', a.bg_blur_step, 0, 30, 0);
      if (Number.isFinite(+a.transition_step) && +a.transition_step) patch.trDur = Math.min(3000, Math.max(0, Math.round((+(now.trDur ?? 500)) + +a.transition_step * 1000)));
      if (a.bg_reset) Object.assign(patch, { bgBr: 100, bgCon: 100, bgHue: 0, bgSat: 100, bgBlur: 0 });
      if (a.position && a.screen !== 'stage') {
        const it = hub.state().program[pos(a.position)];
        if (!it) return { error: 'Nu există poziția ' + a.position };
        return seen(done(hub.run({ type: 'itemDisplay', item: pos(a.position), patch: { ...(it.display || {}), ...patch } })), patch, pos(a.position));
      }
      return seen(done(hub.run({ type: 'display', screen: a.screen === 'stage' ? 'stage' : 'main', patch })), patch, -1, a.screen === 'stage');
    }
    case 'set_song_tags': {
      const s = hub.song(a.song_id); if (!s) return { error: 'Nu există cântarea cu acest id.' };
      return done(hub.run({ type: 'saveSong', song: { ...s, tags: a.tags } }));
    }
    case 'list_backgrounds': return hub.media();
    case 'apply_look': {
      const st = hub.state(), q = String(a.look || '').toLowerCase().replace(/[^\p{L}\d]/gu, '');
      const l = st.looks.find(x => x.id === a.look) || st.looks.find(x => x.name.toLowerCase().replace(/[^\p{L}\d]/gu, '').includes(q));
      if (a.position) return done(hub.run({ type: 'itemLook', item: pos(a.position), id: q ? l?.id || '' : '' }));
      if (!l) return { error: 'Nu există Look-ul „' + a.look + '”. Sunt: ' + st.looks.map(x => x.name).join(', ') };
      return done(hub.run({ type: 'applyLook', id: l.id }));
    }
    case 'set_background': {
      const list = hub.media?.() || [], nm = String(a.name || '');
      if (Number.isFinite(+a.step) && +a.step && !nm) {                          // 🖼 „alt fundal”: the next one in the list
        const pics = list.filter(x => !/\.(mp3|wav|m4a|aac|flac|ogg)$/i.test(x)); if (!pics.length) return { error: 'Nu ai fundaluri încă.' };
        if (hub.state().where) return { error: 'Fundalul se schimbă în Live, nu în Planificare.' };
        const i = pics.indexOf(hub.state().live?.background || ''), f = pics[((i < 0 ? (+a.step > 0 ? -1 : 0) : i) + Math.sign(+a.step) + pics.length) % pics.length];
        return done(hub.run({ type: 'background', value: f }), 'fundal: ' + f);
      }
      const f = !nm ? '' : list.includes(nm) ? nm : pickName(nm, list.map(x => ({ name: x.replace(/\.[^.]+$/, '').replace(/^\d+\s*/, ''), file: x })))?.file;
      if (hub.state().where) return { error: 'Fundalul se schimbă în Live, nu în Planificare.' };
      if (nm && !f) return { error: `Nu am fundalul „${nm}”. Câteva: ${list.slice(0, 12).join(', ')}` };
      return done(hub.run({ type: 'background', value: f }), f ? 'fundal: ' + f : 'fără fundal');
    }
    case 'show_slide': return done(hub.run({ type: 'go', item: pos(a.position), slide: Math.max(0, Math.round(Number(a.slide || 1)) - 1) }));
    case 'set_outline': {                               // 📝 the order of the service: the program is replaced (DANGER asks first when it is not empty)
      const KINDS = ['song', 'prayer', 'announcement', 'reading', 'sermon', 'media', 'other'];
      const list = (Array.isArray(a.items) ? a.items : []).filter(x => x && String(x.title || '').trim()).slice(0, 40);
      if (!list.length) return { error: 'Spune momentele, de exemplu: „rugăciune, trei cântări de laudă, anunțuri, predica”.' };
      for (let i = (hub.state().program || []).length - 1; i >= 0; i--) { const e = hub.run({ type: 'removeItem', item: i }); if (e) return { error: e }; }
      for (const x of list) {
        const kind = KINDS.includes(x.kind) ? x.kind : 'other', title = String(x.title).trim().slice(0, 80);
        const song = kind === 'song' ? hub.findSong?.(title, true) : null;           // a real title said → the song from the library
        const e = song ? hub.run({ type: 'addItem', kind: 'song', songId: song.id, key: song.key, minutes: 5 })
          : hub.run({ type: 'addItem', kind, title, minutes: Math.min(240, Math.max(1, Math.round(+x.minutes) || 5)) });
        if (e) return { error: e };
      }
      return { ok: `${list.length} momente: ${list.map(x => x.title).join(', ')}` };
    }
    case 'make_program': {
      if (!hub.makeProgram) return { error: 'Nu e disponibil aici' };
      const r = hub.makeProgram(String(a.text || ''), a.starts_at, a.title);
      return r.error ? r : { ok: r.reply };
    }
    case 'set_service': return done(hub.run({ type: 'service', value: { ...(a.title ? { title: a.title } : {}), ...(a.starts_at ? { startsAt: new Date(a.starts_at).toISOString() } : {}) } }));
    case 'add_part_of_song': {
      const song = hub.findSong?.(a.title || ''); if (!song) return { error: `Nu găsesc „${a.title}” în bibliotecă` };
      let prog = hub.state().program || [];
      const after = Number.isInteger(+a.after) && +a.after > 0 ? Math.min(+a.after, prog.length) : prog.length, prev = prog[after - 1];
      const key = a.match !== false && prev?.kind === 'song' && prev.key ? prev.key : song.key;
      const err = hub.run({ type: 'addItem', kind: 'song', songId: song.id, key, minutes: 2, at: after }); if (err) return { error: err };
      prog = hub.state().program || [];
      let idx = after;
      if (prog[after]?.title !== song.title) { hub.run({ type: 'moveItem', item: prog.length - 1, to: after }); }   // Live adds at the end: move it into place
      const st = hub.structure?.(idx), fold = x => String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const syn = w => fold(w).replace(/^(chorus|cor)/, 'refren').replace(/^(verse|vers)/, 'strofa').replace(/^punte/, 'bridge');
      const want = (a.sections || []).map(w => st?.sections?.find(x => fold(x.label) === syn(w)) || st?.sections?.find(x => fold(x.label).startsWith(syn(w)))).filter(Boolean).map(x => x.label);
      if (!want.length) return { error: 'Nu găsesc secțiunile ' + (a.sections || []).join(', ') + '. Are: ' + (st?.sections || []).map(x => x.label).join(', ') };
      return done(hub.run({ type: 'arrangement', item: idx, value: want }), `după poziția ${after}: ${want.join(' → ')} din „${song.title}”, ton ${key || '?'}`);
    }
    case 'auto_sections': return hub.autoSections ? hub.autoSections() : { error: 'Se face din MD&TRACK, pe calculatorul cu track-urile' };
    case 'guide_from_recording': return hub.autoSections ? hub.autoSections('aiBuild') : { error: 'Se face din MD&TRACK, pe calculatorul cu track-urile' };
    case 'fill_chords': return hub.chords ? hub.chords(String(a.title || '')) : { error: 'Nu e disponibil aici' };
    case 'add_guests': {
      if (!hub.addGuests) return { error: 'Lista de invitați o completează doar liderul: deschide Planificarea cu PIN-ul de lider.' };
      const L = guestList(a.people); if (!L.length) return { error: 'Nu am niciun nume de trecut. Spune-mi sau arată-mi numele.' };
      return hub.addGuests(L, String(a.source || '').slice(0, 80), a.consent === true, a.members === true);
    }
    case 'fill_team': {
      if (!hub.fillTeam) return { error: 'Nu e disponibil aici' };
      const P = hub.plan?.(), d = a.department && P ? P.departments.find(x => x.name.toLowerCase().includes(String(a.department).toLowerCase())) : null;
      return hub.fillTeam('', d?.id || '');
    }
    case 'leaders_tasks': {
      if (!hub.plan) return { error: 'Nu e disponibil aici' };
      const P = hub.plan(), nm = id => P.volunteers.find(v => v.id === id)?.name || '';
      return { today: new Date().toISOString().slice(0, 10), meetings: P.meetings.filter(m => new Date(m.date) >= Date.now() - 864e5).slice(0, 3).map(m => ({ title: m.title, date: m.date, agenda: m.agenda.map(x => x.text) })),
        tasks: P.tasks.map(t => ({ text: t.text, who: nm(t.who), due: t.due, done: t.done })).slice(0, 60) };
    }
    case 'add_task': case 'add_agenda': {
      if (!hub.plan) return { error: 'Nu e disponibil aici' };
      const P = hub.plan(), fold = x => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      let mt = P.meetings.find(m => new Date(m.date) >= Date.now() - 3 * 3600_000);
      if (!mt && (name === 'add_agenda' || a.meeting)) {
        const d = new Date(); d.setDate(d.getDate() + ((9 - d.getDay()) % 7 || 7)); d.setHours(19, 0, 0, 0);
        const err = hub.planOp({ op: 'saveMeeting', meeting: { title: 'Întâlnirea liderilor', date: d.toISOString(), agenda: [] } }); if (err) return { error: err };
        mt = hub.plan().meetings.find(m => m.date === d.toISOString());
      }
      if (name === 'add_agenda') return done(hub.planOp({ op: 'saveMeeting', meeting: { ...mt, agenda: [...mt.agenda, { text: a.text }] } }), `pus pe agenda din ${mt.date.slice(0, 10)}: ${a.text}`);
      const who = a.who ? P.volunteers.find(v => fold(v.name) === fold(a.who)) || P.volunteers.find(v => fold(v.name).includes(fold(a.who))) : null;
      if (a.who && !who) return { error: `Nu găsesc pe „${a.who}” printre voluntari. Oameni: ${P.volunteers.map(v => v.name).join(', ')}` };
      return done(hub.planOp({ op: 'saveTask', task: { text: a.text, who: who?.id || '', due: a.due || '', meeting: a.meeting && mt ? mt.id : '' } }), `sarcină: ${a.text}${who ? ' · ' + who.name : ''}${a.due ? ' · până ' + a.due : ''}`);
    }
    case 'song_usage': {
      const list = hub.usage ? hub.usage(a.days, a.tag) : [];
      return list.sort((x, y) => x.count - y.count || x.last - y.last).slice(0, 80)
        .map(u => ({ id: u.id, title: u.title, key: u.key, tags: u.tags, sung: u.count, last: u.last ? new Date(u.last).toISOString().slice(0, 10) : 'niciodată' }));
    }
    case 'set_cues': {
      const patch = {}; if (Array.isArray(a.cues)) patch.cues = a.cues; if (a.act !== undefined) patch.act = String(a.act);
      return done(hub.run({ type: 'updateItem', item: pos(a.position), patch }), 'am pus indicațiile');
    }
    case 'set_item': {
      const patch = {}; if (a.title) patch.title = String(a.title); if (Number.isFinite(Number(a.minutes))) patch.minutes = Number(a.minutes); if (a.leader !== undefined) patch.leader = String(a.leader);
      return done(hub.run({ type: 'updateItem', item: pos(a.position), patch }));
    }
    case 'get_song_structure': {
      const it = hub.state().program[pos(a.position)]; if (!it) return { error: 'Nu există poziția ' + a.position };
      return hub.structure ? hub.structure(pos(a.position)) : { error: 'indisponibil' };
    }
    case 'set_arrangement': {
      const st = hub.structure?.(pos(a.position)); if (!st || st.error) return st || { error: 'Nu e o cântare' };
      const names = st.sections.map(x => x.label.toLowerCase());
      const want = (Array.isArray(a.sections) ? a.sections : []).map(x => String(x).trim()).filter(Boolean);
      const bad = want.filter(w => !names.includes(w.toLowerCase()));
      if (bad.length) return { error: 'Secțiuni necunoscute: ' + bad.join(', ') + '. Există: ' + st.sections.map(x => x.label).join(', ') };
      const fix = w => st.sections.find(x => x.label.toLowerCase() === w.toLowerCase()).label;
      return done(hub.run({ type: 'arrangement', item: pos(a.position), value: want.length ? want.map(fix) : null }), want.length ? want.map(fix).join(' → ') : 'ordinea originală');
    }
    case 'set_track': {
      const st = hub.structure?.(pos(a.position)); if (!st || st.error) return st || { error: 'Nu e o cântare' };
      const q = String(a.track || '').toLowerCase();
      const stems = st.stems.map(x => ({ ...x }));
      const t = stems.find(x => x.name.toLowerCase() === q) || stems.find(x => x.name.toLowerCase().includes(q) || q.includes(x.name.toLowerCase()));
      if (!t) return { error: 'Track-ul nu există. Track-uri: ' + (stems.map(x => x.name).join(', ') || 'niciunul') };
      if (Number.isFinite(Number(a.volume))) t.vol = Math.min(1.5, Math.max(0, Number(a.volume) / 100));
      if (typeof a.muted === 'boolean') t.muted = a.muted;
      return done(hub.run({ type: 'setStems', item: pos(a.position), stems }), `${t.name}: ${Math.round(t.vol * 100)}%${t.muted ? ', mut' : ''}`);
    }
    default:
      if (name.startsWith('lights_')) return runLightTool(hub.lights, name, a, { run: m => hub.run(m), program: () => hub.state().program || [], catalog: () => hub.catalog?.() || {}, slidesOf: i => hub.slidesOf?.(i) || null });
      return { error: 'unealtă necunoscută' };
  }
}

const jsonSchema = t => ({ type: 'object', properties: t.params, ...(t.required ? { required: t.required } : {}) });

// ------------------------------------------------------------------ Claude
async function claudeTurn(settings, messages, fetchImpl, tools = TOOLS) {
  const r = await fetchImpl('https://api.anthropic.com/v1/messages', {
    method: 'POST', signal: AbortSignal.timeout(60000),
    headers: { 'x-api-key': settings.claudeKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({
      model: settings.claudeModel || 'claude-sonnet-5-5', max_tokens: 1024, system: SYSTEM, messages,
      tools: tools.map(t => ({ name: t.name, description: t.description, input_schema: jsonSchema(t) })),
    }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(r.status === 401 ? 'Cheia Claude nu e bună. Verific-o în setările asistentului.' : (j.error?.message || 'Eroare Claude ' + r.status));
  return j;
}

export async function runClaude(settings, history, hub, { fetchImpl = fetch, maxSteps = 12, images = [] } = {}) {
  if (!settings.claudeKey) throw new Error('Pune cheia Claude în setările asistentului (⚙).');
  const messages = history.map(m => ({ role: m.role, content: m.content }));
  if (images?.length) { const last = messages.at(-1);       // a photo of a song list, a structure on paper…
    last.content = [...images.map(im => ({ type: 'image', source: { type: 'base64', media_type: im.type, data: im.data } })), { type: 'text', text: last.content }]; }
  const actions = [], done = [];   // done: the tool calls that worked, so a short phrase can be learned (src/learn.js)
  for (let step = 0; step < maxSteps; step++) {
    const res = await claudeTurn(settings, messages, fetchImpl);
    messages.push({ role: 'assistant', content: res.content });
    const calls = res.content.filter(b => b.type === 'tool_use');
    if (!calls.length) return { reply: res.content.filter(b => b.type === 'text').map(b => b.text).join('\n').trim(), actions , done };
    let confirm = null;
    messages.push({ role: 'user', content: calls.map(c => {
      if (confirm) return { type: 'tool_result', tool_use_id: c.id, content: '{"skipped":"aștept confirmarea"}' };
      const out = runTool(hub, c.name, c.input);
      if (out.needs_confirm) { confirm = { tool: c.name, args: c.input || {}, question: out.needs_confirm }; return { type: 'tool_result', tool_use_id: c.id, content: JSON.stringify(out) }; }
      if (!READ_ONLY.includes(c.name) && !out.error) { actions.push(c.name); done.push({ tool: c.name, args: c.input || {} }); }
      return { type: 'tool_result', tool_use_id: c.id, content: JSON.stringify(out), ...(out.error ? { is_error: true } : {}) };
    }) });
    if (confirm) return { reply: confirm.question + ' (da / nu)', actions, confirm: { tool: confirm.tool, args: confirm.args } };
  }
  return { reply: 'Am făcut ce am putut; spune-mi dacă mai e ceva.', actions , done };
}

// ------------------------------------------------------------------ Ollama (local)
// a timeout is not "missing": the model is there but slow (first load after a restart, or a thinking model)
function ollamaDown(e) {
  if (/timeout|aborted/i.test((e?.name || '') + (e?.message || ''))) return new Error('AI-ul local răspunde prea greu (prima pornire a modelului poate dura 1–2 minute). Mai încearcă o dată.');
  return new Error('Nu găsesc AI-ul local. Instalează Ollama (ollama.com) și pornește-l.');
}
/** 🧠 How much the local model keeps in mind. Ollama reserves it in RAM up front (qwen3:8b: 2.3 GB at 16k, 1.15 GB at 8k).
 *  One request (the rules + the tools it needs) is 2–3k tokens, so 8k is plenty. Under 4k the rules and the tools get cut
 *  and the model writes commands as text. Always the same size: a new size makes Ollama load the model again, and with
 *  little free RAM that load can hang. A long talk is shortened instead (old messages first, the rules and the last
 *  question always stay). Long program texts never get here: the hub reads them itself (program-text.js).
 *  `ollamaContext` in ai.json sets another size. Returns the size; `messages` is trimmed in place. */
export function fitOllama(settings, messages, tools) {
  const ctx = Number(settings.ollamaContext) >= 2048 ? Number(settings.ollamaContext) : 8192;
  const budget = (ctx - 1500) * 3 - JSON.stringify(tools).length;      // characters (≈ 3 a token), with room for the answer
  const size = () => JSON.stringify(messages).length;
  while (size() > budget && messages.length > 2) messages.splice(1, 1);   // the oldest message after the rules
  const last = messages.at(-1);
  if (size() > budget && last?.content) last.content = last.content.slice(0, Math.max(2000, last.content.length - (size() - budget)));
  return ctx;
}
export async function runOllama(settings, history, hub, { fetchImpl = fetch, maxSteps = 12, images = [] } = {}) {
  const base = (settings.ollamaUrl || 'http://localhost:11434').replace(/\/+$/, '');
  const messages = [{ role: 'system', content: SYSTEM }, ...history.map(m => ({ role: m.role, content: m.content }))];
  if (images?.length) {                                       // the local model reads the photo first (a vision model), then works with the text
    const vm = settings.ollamaVisionModel || 'qwen2.5vl:7b';
    let r;
    try {
      r = await fetchImpl(`${base}/api/chat`, { method: 'POST', signal: AbortSignal.timeout(180000), headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ model: vm, stream: false, messages: [{ role: 'user', images: images.map(im => im.data),
          content: 'Transcrie exact textul din imagine (titluri de cântări, tonuri, structuri ca Strofa 1, Refren, Bridge, ordinea). Doar textul, fără comentarii.' }] }) });
    } catch (e) { throw ollamaDown(e); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error?.includes('not found') ? `Pentru poze, AI-ul local are nevoie de un model care vede. În Terminal: ollama pull ${vm}` : (j.error || 'Eroare AI local'));
    messages.at(-1).content += '\n\n[Textul din poză]\n' + (j.message?.content || '').trim();
  }
  // the small local model gets only the tools this request talks about (40 tools confuse qwen3:8b)
  const want = new Set(toolsFor(history.filter(m => m.role === 'user').slice(-2).map(m => m.content).join(' ')));
  const tools = TOOLS.filter(t => want.has(t.name)).map(t => ({ type: 'function', function: { name: t.name, description: t.description, parameters: jsonSchema(t) } }));
  const actions = [], done = [];   // done: the tool calls that worked, so a short phrase can be learned (src/learn.js)
  const ctx = fitOllama(settings, messages, tools);
  for (let step = 0; step < maxSteps; step++) {
    let r;
    try {
      r = await fetchImpl(`${base}/api/chat`, { method: 'POST', signal: AbortSignal.timeout(240000), headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ model: settings.ollamaModel || 'qwen2.5:7b', messages, tools, stream: false, think: false,
          keep_alive: settings.ollamaKeepAlive || '15m', options: { num_ctx: ctx } }) });
    } catch (e) { throw ollamaDown(e); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error?.includes('not found') ? `Modelul nu e instalat. În Terminal: ollama pull ${settings.ollamaModel || 'qwen2.5:7b'}` : (j.error || 'Eroare AI local'));
    const msg = j.message || {};
    messages.push(msg);
    const calls = msg.tool_calls || [];
    if (!calls.length) return { reply: (msg.content || '').trim(), actions , done };
    for (const c of calls) {
      let args = c.function?.arguments; if (typeof args === 'string') { try { args = JSON.parse(args); } catch { args = {}; } }
      const out = runTool(hub, c.function?.name, args || {});
      if (out.needs_confirm) return { reply: out.needs_confirm + ' (da / nu)', actions, confirm: { tool: c.function?.name, args: args || {} } };
      if (!READ_ONLY.includes(c.function?.name) && !out.error) { actions.push(c.function?.name); done.push({ tool: c.function?.name, args: args || {} }); }
      messages.push({ role: 'tool', content: JSON.stringify(out), tool_name: c.function?.name });
    }
  }
  return { reply: 'Am făcut ce am putut; spune-mi dacă mai e ceva.', actions , done };
}

/** provider: 'claude' | 'ollama' | 'auto' (Claude when there is a key and internet, otherwise the local model) */
export async function runAssistant(settings, history, hub, opts) {
  if (settings.provider === 'ollama') return runOllama(settings, history, hub, opts);
  if (settings.provider === 'claude' || !settings.provider) return runClaude(settings, history, hub, opts);
  if (settings.claudeKey) {
    try { return await runClaude(settings, history, hub, opts); }
    catch (e) { if (!/fetch|network|internet|timeout|ENOTFOUND|aborted/i.test(e.message + (e.cause?.code || ''))) throw e; }
  }
  try {
    const r = await runOllama(settings, history, hub, opts);
    if (!settings.claudeKey && isComplex(history.at(-1)?.content || '')) r.hint = 'Cererile lungi, cu mulți pași, merg mai sigur cu Claude: pune cheia la ✦ Asistent → ⚙.';
    return r;
  }
  catch (e) {
    if (!settings.claudeKey && /Nu găsesc/.test(e.message)) throw new Error(settings.ollamaModel
      ? `Ollama nu e pornit pe acest computer. Deschide aplicația Ollama (iconița cu lama din bara de sus a Mac-ului apare când merge) și trimite din nou. Modelul ales: ${settings.ollamaModel}.`
      : 'Asistentul nu are încă un AI: pune cheia Claude la ⚙, sau instalează Ollama (ollama.com) pe acest PC sau pe serverul bisericii.');
    throw e;
  }
}

// ---- Feedback → a proposal for how to develop the app ------------------------------------------------
const FEEDBACK_SYSTEM = `Ești analistul de produs al aplicației „Reverb” (planificare servicii, proiecție versuri/prezentări, MD&TRACK pentru trupă cu track-uri și mixer, telefoane cu acorduri, asistent AI). Utilizatorii sunt voluntari dintr-o biserică, nu programatori.
Primești o părere (feedback) de la un utilizator, cu locul din aplicație unde era. Răspunde în română, scurt și concret, EXACT în acest format:
Problema: <ce nu merge sau ce lipsește, într-o propoziție>
Propunere: <ce să schimbăm în aplicație, concret: unde, ce buton, ce face>
Pași: <2-4 pași mici de implementare, numerotați>
Cât de important: <mare / mediu / mic> — <de ce, o propoziție>
Întrebare: <o întrebare pentru utilizator dacă ceva nu e clar, altfel „—”>
Nu promite că e gata; e o propunere pentru echipa care dezvoltă aplicația.`;

/** One question to the AI, no tools: used to turn feedback into a development proposal. */
export async function askAI(settings, system, text, { fetchImpl = fetch } = {}) {
  const claude = async () => {
    const r = await fetchImpl('https://api.anthropic.com/v1/messages', { method: 'POST', signal: AbortSignal.timeout(60000),
      headers: { 'x-api-key': settings.claudeKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: settings.claudeModel || 'claude-sonnet-5-5', max_tokens: 900, system, messages: [{ role: 'user', content: text }] }) });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error?.message || 'Eroare Claude ' + r.status);
    return (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
  };
  const ollama = async () => {
    const base = (settings.ollamaUrl || 'http://localhost:11434').replace(/\/+$/, '');
    let r; try { r = await fetchImpl(`${base}/api/chat`, { method: 'POST', signal: AbortSignal.timeout(120000), headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ model: settings.ollamaModel || 'qwen2.5:7b', stream: false, think: false, messages: [{ role: 'system', content: system }, { role: 'user', content: text }] }) }); }
    catch { throw new Error('Nu găsesc AI-ul local (Ollama).'); }
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Eroare AI local'); return String(j.message?.content || '').trim();
  };
  if (settings.provider === 'ollama') return ollama();
  if (settings.claudeKey) { try { return await claude(); } catch (e) { if (settings.provider === 'claude') throw e; } }
  return ollama();
}
export const feedbackProposal = (settings, text, where, opts) => askAI(settings, FEEDBACK_SYSTEM, `Unde era: ${where || 'necunoscut'}\nPărerea: ${text}`, opts);
