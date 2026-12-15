// 🧭 Harta Reverb (11 Dec 2026): every menu and every function, where it lives and what you press.
// One map for two readers: the search box (⌕ / Ctrl+K, public/control.html) and the assistant (src/ai.js: find_anything,
// and its prompt). When a function is added or moved, its line here changes too (docs/CUM-ADAUGI-FUNCTII.md).
// t = name · w = where (the path on screen) · h = what you press / what it does · k = other words people use
// p = a place the app can open by itself (rvOpen in control.html) · g = the control to light up (CSS selector)

export const MANUAL = [
  // ── the four modules
  { t: 'Planificare', w: 'Bara de sus → Planificare', h: 'Programul serviciilor pe zile, echipele, cântările alese, asistentul de planificare.', k: ['program', 'servicii', 'echipe', 'calendar'], p: 'planificare' },
  { t: 'Proiecție (Proiectez)', w: 'Bara de sus → Proiecție', h: 'Duminica: programul în stânga, slide-urile la mijloc, cântările / Biblia / editorul în dreapta, fundalurile jos.', k: ['live', 'proiectez', 'versuri pe ecran'], p: 'proiectie' },
  { t: 'MD & Track', w: 'Bara de sus → MD & Track', h: 'Track-urile cântării (click, guide, tobe, bas…), tonul, tempo-ul, secțiunile, mixerul.', k: ['multitrack', 'playback', 'trupa', 'director muzical'], p: 'md' },
  { t: 'Lumini', w: 'Bara de sus → Lumini', h: 'Scenele pupitrului (MIDI) sau DMX, lumina fiecărui moment din program, jocuri în tempo.', k: ['scene', 'pupitru', 'dmx', 'midi'], p: 'lumini' },
  // ── Duminica, bara de sus
  { t: 'Ecran gol', w: 'Bara de sus, mijloc → ⏻ Ecran gol (sau Esc)', h: 'Nimic pe ecrane. Apasă iar ca să revină.', k: ['negru', 'blackout', 'stinge ecranul'], g: '#bOff' },
  { t: 'Ecran negru', w: 'Proiecție → butoanele de sub previzualizare → Negru (tasta B)', h: 'Ecranul din sală devine negru.', k: ['blackout', 'negru'], g: '#bBlank' },
  { t: 'Fără text (doar fundalul)', w: 'Proiecție → Fără text (tasta T)', h: 'Versurile dispar, fundalul rămâne.', k: ['ascunde versurile'], g: '#bNoText' },
  { t: 'Logo pe ecran', w: 'Proiecție → Logo (tasta L)', h: 'Sigla bisericii pe ecran.', k: ['sigla'], g: '#bLogo' },
  { t: 'Curăță tot', w: 'Bara de sus → Curăță', h: 'Fără text ascuns, fără fundal, mesaj sau numărătoare.', k: ['reset', 'goleste ecranul'], g: '#bClear' },
  { t: 'Mesaj pe ecran', w: 'Bara de sus → câmpul „Mesaj…” (Enter)', h: 'Un mesaj scris peste versuri (ex. „Părinții lui Andrei…”). „Unde” alege ecranul.', k: ['anunt', 'mesaj scurt', 'notificare'], g: '#msgTo' },
  { t: 'Numărătoare inversă', w: 'Bara de sus → ⏱ Numărătoare', h: '„Începem în 5:00”: 2/5/10/15/30 min, „în __ min __ s” sau până la o oră, cu titlu și lumini în ultimele secunde. Se oprește singură când pui alt moment pe ecran (dublu-clic).', k: ['countdown', 'cronometru', 'timer', 'incepem in'], g: '#bCount' },
  { t: 'Mesaje salvate și timere', w: 'Bara de sus → Mesaje', h: 'Mesaje cu câmpuri și timere cu nume, pornite dintr-un clic.', k: ['timere', 'mesaje gata'], g: '#bMsgs' },
  { t: 'Comenzi (macro)', w: 'Bara de sus → ⚡ Comenzi', h: 'Un buton care face mai multe lucruri deodată: Look, fundal, lumină, mesaj.', k: ['macro', 'scurtatura', 'un buton'], p: 'comenzi' },
  { t: 'Lumini din bara de sus (3 comutatoare)', w: 'Bara de sus → Lumini program · Scena · Sala', h: 'Roșu = închis. „Lumini program” roșu: programul nu mai aprinde nimic singur (repetiție). „Scena” roșu: proiectoarele scenei se sting și programul nu le mai aprinde (culorile merg). „Sala” roșu: sala se stinge și rămâne stinsă. Dacă o lumină nu merge, uită-te întâi aici.', k: ['blackout lumini', 'inchide luminile', 'repetitie fara lumini', 'nu merg luminile', 'inchide scena', 'inchide sala'], g: '#lxBar' },
  { t: 'Blackout-ul pupitrului de lumini', w: 'Pe pupitru: butonul BLACKOUT', h: 'Reverb nu poate porni Blackout-ul pupitrului (nota MIDI 126 nu se trimite niciodată). Dacă nu merge nicio lumină, uită-te la ledul BLACKOUT de pe pupitru și apasă butonul o dată.', k: ['blackout', 'dimmer', 'nu merg luminile', 'intuneric', 'nota 126'] },
  { t: 'Anulează / Refă', w: 'Bara de sus → ↶ ↷ (Ctrl/⌘+Z)', h: 'Anulează ultima schimbare.', k: ['undo', 'redo', 'inapoi'], g: '#bUndo' },
  { t: 'Telefoane', w: 'Bara de sus → Telefoane', h: 'Codul QR: programul, cântările cu acorduri și telecomanda pe telefon.', k: ['qr', 'mobil', 'telecomanda'], p: 'telefoane' },
  { t: 'Primite (de pe telefon)', w: 'Bara de sus → Primite', h: 'Poze, video sau fișiere trimise de pe telefon (cod QR) sau prin AirDrop.', k: ['airdrop', 'trimise', 'inbox'], g: '#bInbox' },
  { t: 'Duminica e gata?', w: 'Bara de sus → ✓', h: 'Verifică tot ce ar putea merge rău pe ecran înainte de serviciu.', k: ['verificare', 'check', 'probleme'], p: 'verificare' },
  { t: 'Scurtături de tastatură', w: 'Bara de sus → ⌨', h: 'Lista tastelor.', k: ['taste', 'shortcuts'], g: '#bKeys' },
  { t: 'Căutare peste tot', w: 'Bara de meniu → ⌕ (Ctrl/⌘+K)', h: 'Un cuvânt: găsește comenzi, setări, cântări, versuri, fundaluri (și după culoare), Looks, scene, Biblia.', k: ['cauta', 'search', 'gaseste'], g: '#palBtn' },
  { t: 'Zi / Noapte', w: 'Bara de sus → ☀/☾ sau Setări → Zi / Noapte', h: 'Aplicația luminoasă sau întunecată.', k: ['tema aplicatiei', 'dark mode', 'mod luminos'], g: '#bTheme' },
  // ── Ecrane (aspectul)
  { t: 'Ecranele: aspectul sălii și al scenei', w: 'Proiecție → Ecrane (iconița monitor)', h: 'Font, mărime, culori, aliniere, umbră, margini, ce apare pe scenă, timer.', k: ['aspect', 'font', 'marime text', 'culoare text'], p: 'ecrane' },
  { t: 'Fontul versurilor', w: 'Ecrane → Sală → Font', h: 'Alegi fontul; grupul „Concert · elegante” are Cormorant, Cinzel, Bodoni…', k: ['litere', 'scris', 'tip de litera'], p: 'ecrane', g: '#lFont' },
  { t: 'Mărimea versurilor', w: 'Ecrane → Sală → Mărime', h: 'Procente din înălțimea ecranului: 6 normal, 9 mare.', k: ['mai mare', 'mai mic', 'size'], p: 'ecrane', g: '#lSize' },
  { t: 'Umbră în jurul versurilor', w: 'Ecrane → Sală → 🌑 Umbră în jurul versurilor', h: 'Versurile se citesc pe fundaluri luminoase fără să întuneci tot.', k: ['halo', 'contur', 'lizibil'], p: 'ecrane', g: '#lHalo' },
  { t: 'Pe catifea', w: 'Ecrane → Sală → Pe catifea (pânză roșie)', h: 'Litere groase și mari, pentru proiecție direct pe catifeaua roșie.', k: ['velvet', 'panza rosie'], p: 'ecrane', g: '#lVelvet' },
  { t: 'Margini (proiector care taie)', w: 'Ecrane → Sală → Margini', h: 'Versurile stau în interiorul marginilor date.', k: ['overscan', 'taie marginile', 'margine'], p: 'ecrane' },
  { t: 'Model de test pentru proiector', w: 'Ecrane → Model de test: Grilă / Culori', h: 'Pentru reglat proiectorul.', k: ['grila', 'test pattern', 'reglaj proiector'], p: 'ecrane' },
  { t: 'Culoarea proiectorului', w: 'Proiecție → Culoarea proiectorului', h: 'Dacă albul iese verzui sau roz, îl corectezi aici.', k: ['alb verzui', 'corectie culoare'], g: '#bFix' },
  { t: 'Deschide pe proiector / pe scenă', w: 'Proiecție → Deschide pe proiector · Deschide pe monitorul de scenă', h: 'Pune Sala sau Scena pe monitorul lor.', k: ['monitoare', 'al doilea ecran'], p: 'monitoare' },
  { t: 'Televizor (AirPlay / fără fir)', w: 'Ecrane → 📡 Ecran fără fir', h: 'Un televizor din rețea ca ecran.', k: ['airplay', 'wireless', 'tv'], p: 'televizor' },
  { t: 'Looks (aspectul dintr-un clic)', w: 'Ecrane → Looks', h: 'Serviciu, Închinare, Predică…: tot aspectul dintr-un clic; un moment din program poate trece singur la un Look.', k: ['teme', 'aspect salvat', 'presetari'], p: 'ecrane', g: '#lkList' },
  { t: 'Teme gata făcute', w: 'Ecrane → Looks → 🎨 Teme gata făcute', h: 'Adaugă Crăciun, Paște, Cina Domnului, Închinare liniștită, Tineret lângă Looks-urile tale.', k: ['craciun', 'paste', 'tineret', 'cina'], p: 'ecrane', g: '#lkThemes' },
  { t: 'Salvează aspectul de acum (Look nou)', w: 'Ecrane → Looks → ＋ Salvează aspectul de acum', h: 'Ține minte textul sălii și, la alegere, scena, fundalul, Props și lumina.', k: ['salveaza tema', 'look nou'], p: 'ecrane', g: '#lkSave' },
  { t: 'Ecrane în plus (hol, stream, altă sală)', w: 'Ecrane → Alte ecrane → ＋ Ecran nou', h: 'Hol cu anunțuri, stream pentru OBS (fundal transparent), laterale, altă sală. Bife: bandă jos, aspectul ecranului câștigă.', k: ['obs', 'stream', 'hol', 'laterale', 'banda jos', 'lower third'], p: 'ecrane', g: '#scrList' },
  { t: 'Ecran LED, bandă sau televizor pus vertical', w: 'Ecrane → Alte ecrane → ✏️ → Ce parte din imagine folosește · Rotit', h: 'Ecranul folosește doar o parte din imagine (bandă sus/jos/mijloc, jumătate, pătrat sau zona ta în %) și se poate roti 90°/180°; versurile se potrivesc zonei.', k: ['led', 'perete led', 'banda led', 'vertical', 'portret', 'rotit', 'rezolutie'], p: 'ecrane', g: '#scrList' },
  { t: 'Ecrane laterale cu alt fundal', w: 'Ecrane → Alte ecrane → ✏️ → Fundalul lui', h: 'Un ecran (ex. laterale, hol) cu fundalul lui, diferit de cel din sală.', k: ['laterale', 'alt continut', 'fundal diferit'], p: 'ecrane', g: '#scrList' },
  // ── fundal
  { t: 'Fundaluri (galeria)', w: 'Proiecție → jos → Fundaluri', h: 'Clic pe un fundal = pe ecran. Foldere, Poze / Video, 📌 fixează fundalul la cântare.', k: ['poze', 'video', 'background'], g: '#gallery' },
  { t: 'Fundaluri pe teme', w: 'Proiecție → Fundaluri → rândul de teme (Crăciun, Cruce și Paște, Rugăciune, Laudă, Lumină, Cer și stele, Natură, Abstract, Calde, Reci)', h: 'Temele se găsesc singure din nume, folder și culori; un clic arată fundalurile temei din toate folderele. Căsuța „Caută” găsește după culoare sau cuvânt. Filmele pornesc în buclă când ții mouse-ul pe ele.', k: ['teme', 'categorii', 'biblioteca fundaluri', 'craciun', 'paste', 'natura', 'cer', 'previzualizare'], g: '#bgThemes' },
  { t: 'Fundaluri automat pe tot programul', w: 'Proiecție → Fundaluri → Automat', h: 'Pune singur un fundal la fiecare cântare (refrenele au altul).', k: ['dress', 'automat'], g: '#bDress' },
  { t: 'Fundal nou cu AI', w: 'Proiecție → Fundaluri → ✨ Fundal cu AI', h: 'Scrii ce să se vadă; face o imagine nouă.', k: ['genereaza fundal', 'imagine ai'], g: '#bAiBg' },
  { t: 'Studio fundal viu', w: 'Proiecție → Fundaluri → Studio', h: 'Șase scene desenate pe loc (lumină, raze, ceață, particule), în culorile alese.', k: ['fundal viu', 'animat', 'shader'], g: '#bStudio' },
  { t: 'Ia fundaluri de pe alt calculator', w: 'Proiecție → Fundaluri → Ia de pe alt Reverb', h: 'Copiază fundalurile din rețeaua bisericii.', k: ['copiaza fundaluri'], g: '#bPull' },
  { t: 'Culorile fundalului', w: 'Ecrane → Sală → Culorile / Luminozitate / Contrast / Nuanța fundalului', h: 'Reglezi fundalul de pe ecran; ↺ Fundalul ca la început.', k: ['luminozitate', 'contrast', 'saturatie', 'nuanta'], p: 'fundal' },
  { t: 'Fundal încețoșat', w: 'Ecrane → Sală → Fundal încețoșat', h: 'Fundalul puțin neclar, versurile se citesc mai ușor.', k: ['blur'], p: 'fundal', g: '#lBgBlur' },
  { t: 'Filtru gata făcut pentru fundal', w: 'Ecrane → Sală → Filtru gata făcut', h: 'Cald, cinematic, rece, alb-negru, sepia, vis, două tonuri.', k: ['lut', 'gradare', 'cinematic', 'sepia', 'duotone'], p: 'fundal', g: '#lBgLook' },
  { t: 'Vignetă', w: 'Ecrane → Sală → Vignetă', h: 'Marginile fundalului mai închise; privirea merge spre versuri.', k: ['margini intunecate'], p: 'fundal', g: '#lBgVig' },
  { t: 'Efect peste fundal', w: 'Ecrane → Sală → Efect peste fundal', h: 'Praf de lumină, zăpadă, raze de sus, lumină care plutește, granulație de film.', k: ['zapada', 'particule', 'raze', 'grain'], p: 'fundal', g: '#lBgFx' },
  { t: 'Schimbarea lină a fundalului', w: 'Ecrane → Sală → Schimbarea fundalului', h: 'Cum trece un fundal în altul: imediat sau lin 0,5–3 s.', k: ['fade fundal', 'trecere'], p: 'fundal', g: '#lBgFade' },
  { t: 'Poze în mișcare lentă', w: 'Ecrane → Sală → 🎞 Poze în mișcare lentă', h: 'Pozele de fundal se apropie și se depărtează încet.', k: ['ken burns', 'zoom lent'], p: 'fundal', g: '#lBgMove' },
  { t: 'Verificarea contrastului', w: 'Ecrane → Sală (apare singur)', h: 'Când versurile se citesc greu pe fundal: avertisment și „Repară”.', k: ['nu se vede textul', 'lizibil', 'citire'], p: 'fundal' },
  // ── versuri, slide-uri, stiluri
  { t: 'Tranziția versurilor', w: 'Proiecție → Tranziție (sub slide-uri) sau editorul slide-ului → Tranziție', h: 'Fără, stingere, text animat, ✨ stiluri de concert; secundele = viteza.', k: ['fade', 'animatie text', 'stil'], p: 'tranzitie' },
  { t: 'Stiluri de concert ✨', w: 'Tranziție → ✨ Clasic, Puls, Cinema, Ecou, Lumină, Crep, Hârtie, Editorial, Colaj, Catedrală, Grație, Revistă, Caligrafie, Neon, Marker', h: 'Fiecare stil are fontul și mișcarea lui, în ritmul piesei.', k: ['kinetic', 'clasic', 'neon', 'marker', 'catedrala', 'gratie', 'revista', 'caligrafie', 'cinema'], p: 'tranzitie' },
  { t: 'Intrarea versurilor', w: 'Editorul slide-ului → Intrare', h: 'Ca stilul, tot odată, rând cu rând, din mijloc; la modă: din mască, întindere, elastic, cascadă, din fum.', k: ['mask', 'stretch', 'cascada', 'fum', 'elastic'] },
  { t: 'Player video (pauză, play, derulare)', w: 'Proiecție → sub slide-uri, când un video e pe ecran sau ales', h: '▶/⏸ pornește și oprește filmul pe sală ȘI pe scenă deodată. ↶10 / 10↷ = 10 secunde înapoi / înainte; trage bara ca să derulezi; ⏮ de la început. ▶ pe un video ales (care nu e pe ecran) îl pune pe ecrane.', k: ['video', 'pauza', 'play', 'derulez', 'inainte', 'inapoi', 'film', 'player'], g: '#vidCtl' },
  { t: 'Pune un slide de mână pe timp', w: 'MD & Track → rândul „Slide-uri” → dublu-clic sau clic dreapta pe un loc', h: 'Alegi: slide gol, slide-ul de dinainte încă o dată sau oricare slide al cântării; intră la timpul acela. Clic dreapta pe un slide = Scoate.', k: ['adaug slide', 'pun slide', 'slide pe timp', 'cue manual', 'timeline'] },
  { t: 'Rigle în editorul de slide', w: 'Dublu-clic pe slide (Editează) → 📏 Rigle', h: 'Arată mijlocul, treimile, marginile și gradații; caseta cu versuri se prinde de mijloc și de margini. Versurile stau unde pui caseta, cu sau fără efect.', k: ['rigle', 'aliniez', 'ghidaje', 'caseta', 'mut versurile', 'pozitie'], g: '#sedRul' },
  { t: 'Slide gol (fără versuri)', w: 'Dublu-clic pe slide → șterge tot textul → Gata', h: 'Slide-ul rămâne gol (doar fundalul), numai în acest program; cântarea din bibliotecă nu se schimbă. Bun după ⧉ Dublează, ca pauză între strofe.', k: ['slide gol', 'fara text', 'sterg versurile', 'gol'] },
  { t: 'Slide dublat: editezi doar unul', w: 'Dublu-clic pe slide-ul repetat → schimbi textul', h: 'Dacă o parte se cântă de două ori (refren, ⧉ Dublează), schimbarea rămâne doar pe slide-ul editat. În Editor, sus, vezi „În program se cântă”: ordinea cu părțile repetate.', k: ['dublat', 'refren', 'repetat', 'linkuite', 'doar unul'], g: '#edOrder' },
  { t: 'Link pe ecrane: YouTube sau o fereastră (Kahoot)', w: 'Proiecție → jos, butonul Link', h: '▶ Lipești un link YouTube și devine un moment (îl controlezi cu playerul: pauză, ±10 s, bară; sala și scena împreună; cere internet). 🪟 Sau alegi o fereastră deschisă (Kahoot, Mentimeter, un site în Chrome): sala o vede live, tu dai clic în Chrome. Pe Mac trebuie permisă o dată „Înregistrare ecran” pentru Betleem.', k: ['youtube', 'kahoot', 'link', 'site', 'fereastra', 'mentimeter', 'internet', 'quiz'], g: '#bLink' },
  { t: 'Telecomanda: linkul care nu se schimbă', w: 'app.reverbw.com/telecomanda (sau 📱 Telefoane)', h: 'Cu contul Reverb, linkul te duce singur la calculatorul bisericii, chiar dacă și-a schimbat adresa. Merge pe Wi-Fi-ul bisericii.', k: ['telecomanda', 'link telefon', 'adresa', 'nu merge linkul'], g: '#bPhones' },
  { t: 'Desfășurător live pe telefon (Regie)', w: '📱 Telefoane → codul „Desfășurător live (Regie)” sau app.reverbw.com/regie', h: 'Oamenii de la scenă văd pe telefon ce e acum, cât a rămas, ce urmează și indicațiile echipei lor (urcă copiii, coboară corul). Indicațiile se scriu în Planificare → 🎬 la fiecare moment. Merge pe Wi-Fi-ul bisericii, fără PIN.', k: ['desfasurator', 'regie', 'scena', 'tranzitii', 'ce urmeaza', 'run sheet', 'copiii urca'], g: '#bPhones' },
  { t: 'Evenimente și invitați', w: 'Planificare → Invitați', h: 'Alegi evenimentul sus, apoi mergi pe zone. Pregătire: alegi oamenii (echipele și invitații, pe categorii și grupuri) și scrii invitația. Urmărire: apeși săgeata la fiecare om, se deschide WhatsApp, tu apeși Trimite, apoi „Am trimis”; notezi cine a răspuns și cine vine. Ziua evenimentului: cauți numele și apeși „A venit”; „＋ Persoană nouă” pentru cine nu era pe listă. Analiză: cifrele și graficele evenimentului. După eveniment: cu cine ținem legătura. Scriem doar celor cu acord. Totul stă pe acest calculator și îl văd doar liderii.', k: ['invitati', 'contacte', 'invitatie', 'whatsapp', 'vizitatori', 'eveniment', 'prezenta', 'a venit', 'cati au venit', 'grafic', 'analiza', 'follow-up', 'acord', 'gdpr', 'city hope'] },
  { t: 'Editorul slide-ului', w: 'Dublu-clic pe un slide (sau Ctrl/⌘+E pe cel de pe ecran)', h: 'Scrii direct pe slide, muți caseta, straturi (text, imagine, video, formă), stilul literelor.', k: ['editeaza slide', 'caseta', 'straturi'] },
  { t: 'Cuvintele slide-ului (culoare, mărime, font pe cuvânt)', w: 'Editorul slide-ului → sub previzualizare → Cuvintele', h: 'Apeși un cuvânt: evidențiat, culoare, mărime, font, B, I, efect (strălucire, subliniere, contur).', k: ['cuvant', 'evidentiat', 'auriu', 'per cuvant'] },
  { t: 'Stilul literelor (fontul real al stilului)', w: 'Editorul slide-ului → sub previzualizare → 🎨 Stilul literelor', h: 'Ce font folosește stilul și tot ce se poate schimba: font, grosime, majuscule, spațiu, culoare, umbră, cuvintele mici, cuvântul din spate.', k: ['font stil', 'montserrat', 'raleway', 'playfair'] },
  { t: 'Unelte de aliniere în editor', w: 'Editorul slide-ului sau al unui Prop → stratul ales → Aliniere pe ecran · ▭ Zonă sigură', h: 'Butoane ⇤ ↔ ⇥ ⤒ ↕ ⤓, liniile roz te prind de margini, de mijloc și de celelalte straturi, zona sigură arată unde nu taie proiectorul; sub fiecare culoare: culoarea bisericii și culorile folosite.', k: ['aliniere', 'ghidaje', 'snap', 'zona sigura', 'paleta', 'culori bisericii', 'centreaza'] },
  { t: 'Slide-urile goale', w: 'Proiecție → Goale', h: 'Slide-urile fără versuri (intro, instrumental): arătate sau ascunse.', k: ['intro', 'instrumental'], p: 'goale' },
  { t: 'Rânduri pe slide', w: 'Proiecție → Rânduri − / +', h: 'Câte rânduri are un slide.', k: ['impartire', 'linii pe slide'] },
  { t: 'Props (siglă, banner peste tot)', w: 'Proiecție → jos → Props', h: 'Un logo, un banner sau un text care stă peste orice slide.', k: ['banner', 'overlay', 'sigla permanenta'] },
  { t: 'Bandă jos (nume vorbitor, verset, anunț)', w: 'Proiecție → jos → Props → ＋ Bandă jos', h: 'O bandă animată ca la televizor, în 5 stiluri (Elegant auriu, Modern alb, Bandă plină, Minimal, Sticlă); se poate ascunde singură după câteva secunde. Clic pe ea în Props = pe ecran.', k: ['lower third', 'nume', 'vorbitor', 'pastor', 'titlu', 'banda', 'generic'], g: '#prLower' },
  { t: 'Audio în sală', w: 'Proiecție → jos → Audio', h: 'Lista de melodii pentru înainte și după serviciu.', k: ['muzica de fundal', 'playlist'] },
  // ── cântări, Biblie
  { t: 'Cântări (biblioteca)', w: 'Proiecție → dreapta → Cântări', h: 'Caută după titlu sau vers; clic = vezi, ＋ = în program; categoriile (etichete).', k: ['biblioteca', 'cauta cantare'], g: '#tab-lib' },
  { t: 'Cântare nouă', w: 'Proiecție → dreapta → ＋ Cântare nouă', h: 'Scrii sau lipești textul; o linie goală = slide nou.', k: ['adauga cantare', 'scrie cantare'] },
  { t: 'Editorul cântării', w: 'Proiecție → dreapta → Editor', h: 'Textul, acordurile, engleza, ordinea secțiunilor.', k: ['acorduri', 'engleza', 'bilingv'], g: '#tab-edit' },
  { t: 'Unelte pentru biblioteca', w: 'Proiecție → Cântări → Unelte', h: 'Import (ProPresenter, FreeShow, PowerPoint, PDF), dubluri, curățare, acorduri pentru toată biblioteca, nume standard.', k: ['import', 'dubluri', 'propresenter', 'freeshow'], p: 'biblioteca' },
  { t: 'Biblia', w: 'Proiecție → dreapta → Biblia (F8)', h: 'Scrii „Ioan 3:16” sau cuvinte; Enter = pe ecran; a doua traducere sub verset.', k: ['verset', 'pasaj', 'scriptura'], g: '#bibQ' },
  { t: 'Traduceri Biblie', w: 'Setări → Traduceri Biblie', h: 'Adaugă EDCR, NTR, NIV…', k: ['edcr', 'ntr', 'niv', 'cornilescu'] },
  { t: 'Tonul cântării', w: 'Program → cântarea → Ton (sau MD & Track → Ton)', h: 'Transpui acordurile și track-urile.', k: ['transpune', 'key'] },
  // ── program
  { t: 'Adaugă în program', w: 'Proiecție → Program → ＋', h: 'Cântare, predică, rugăciune, anunțuri, Biblie, altceva.', k: ['moment nou', 'adauga'], g: '#bAddItem' },
  { t: 'Canva în program', w: 'Proiecție → Canva', h: 'Un design din Canva: fiecare pagină devine un slide.', k: ['design', 'prezentare'], g: '#bCanva' },
  // ── MD & Track
  { t: 'Secțiunile cântării (butoane)', w: 'MD & Track → Secțiuni', h: 'Sari la Strofă, Refren, Bridge în timpul cântării.', k: ['refren', 'bridge', 'strofa', 'sari la'], p: 'sectiuni' },
  { t: 'Mixerul track-urilor', w: 'MD & Track → mixer', h: 'Volum, mut, solo pentru click, guide, tobe, bas…', k: ['volum', 'mut', 'solo'], p: 'md' },
  // ── Setări
  { t: 'Setări', w: 'Bara de sus → ⚙ Setări', h: 'Pe grupe: Biserica și aspectul, Ecrane, Legături, Echipa, Siguranță.', k: ['optiuni', 'configurare'], p: 'setari' },
  { t: 'Asistentul (setări)', w: 'Asistent → ⚙', h: 'Ollama local (implicit) sau cheia Claude a bisericii.', k: ['ollama', 'claude', 'cheie ai'], p: 'asistent_setari' },
  { t: 'Reverb Online (telefoane din afara bisericii)', w: 'Setări → Reverb Online', h: 'Conturi și legătura sigură pentru telefoane.', k: ['online', 'cont', 'internet'], p: 'reverb_online' },
  { t: 'Ghidul aplicației', w: 'Ajutor → Ghid', h: 'Turul aplicației, pas cu pas.', k: ['ajutor', 'tutorial', 'invata'], p: 'ghid' },
];

/** the map as things to search (the place and the press count as words too) */
export const manualItems = () => MANUAL.map(m => ({ ...m, d: m.w + ' ' + m.h }));

/** the map as short lines (for the assistant's prompt) */
export const manualLines = () => MANUAL.map(m => `- ${m.t}: ${m.w}. ${m.h}`).join('\n');
