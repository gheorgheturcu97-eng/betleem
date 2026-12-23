# Zona bisericii: Planificarea refăcută pe domenii (plan pentru Claude Code, 17 dec. 2026)

Proprietarul a cerut pe 17 decembrie ca Planificarea să fie „locul bisericii”: toată viața bisericii, pe domenii clare, cu
subdomenii, inspirată din cele mai bune aplicații, simplă la prima vedere și puternică dedesubt. Documentul acesta e planul.
Se lucrează în ordine, câte un pas, cu regulile din `CLAUDE.md` (regula de aur, „Înainte / Acum”, testele, harta la zi).

**Nu publica nimic din acest plan înainte de luni, 21 decembrie 2026** (duminică, 20 dec., e concertul). Până atunci se poate
construi și testa, cu funcțiile noi oprite sau într-un loc neutru.

## De ce (cuvintele proprietarului, pe scurt)
- „Totul e super îngrămădit, sunt multe funcții, pare intimidant prima oară.” „Trebuie să apăs pe fiecare chestie.”
- „Complex, dar intuitiv, simplu de folosit, totul la îndemână și cu funcții avansate.”
- Filele de sus (Servicii, Grilă lunară, Echipe, Cântări, Invitați, Lideri) „nu sunt legate, nu e super structurat totul”.
- Obiectivele să arate „ca un document în care eu scriu, ca un Word”.
- SWOT, SMART și analiza din cartea despre sănătatea bisericii „sunt doar unelte care ajută la scrierea viziunii și a
  planului”: unele lucruri se întâmplă singure în spate, dar există și ca unelte separate.
- „Dezvoltăm softul pentru mai multe biserici”: fiecare își potrivește domeniile, numele și uneltele.
- Codurile `ACT-…` / `OBJ-…` nu se arată pe ecran (rămân în date, pentru importul care actualizează).

## Cele patru reguli de așezare (nu se încalcă)
1. **Fiecare lucru are o singură casă.** O activitate stă în Plan; în „Azi” sau la departament apare aceeași activitate, nu o
   copie. Nicio funcție nu se regăsește în două locuri ca două lucruri diferite.
2. **Domeniile sunt lucruri, nu feluri de a privi.** Calendar, tablă, document, listă = vederi ale aceluiași lucru, cu un
   comutator în pagină; nu intră în meniu.
3. **Uneltele nu sunt domenii.** SMART, SWOT, Sănătatea bisericii stau într-un singur loc, „Unelte de analiză”, în Plan.
4. **Fiecare biserică își alege ce folosește** (profilul bisericii, etapa 3b): domenii pornite, denumiri (departament /
   lucrare / slujire; grup de casă / celulă), unelte, etapele uceniciei. Ce nu e pornit nu apare.

## Harta (meniul din stânga pe calculator; meniul de jos pe telefon)
```
Azi                      ce urmează, ce am de făcut, ce cere atenție (fiecare rând spune din ce domeniu vine)
ÎNCHINARE                Servicii · Calendarul lunii (vedere a serviciilor) · Cântări
OAMENI                   Departamente și echipe · Voluntari · Grupuri de casă (nou) · mai târziu: toți oamenii bisericii
EVENIMENTE               Evenimente · Invitați
PLAN                     Viziune · Planul (ani → perioade → obiective → activități, ca document) · Întâlniri · Unelte de analiză
```
Legături vizibile: un obiectiv își arată evenimentul și oamenii care răspund; un eveniment își arată echipa și programul; un
departament își arată oamenii, sarcinile și obiectivele lui.

## Ce există deja (extinde, nu reface)
- Filele de azi din `public/planning.html` (`data-v=` services, grid, teams, songs, guests, leaders) și tot ce e sub ele.
- „Azi” pe telefon și „Ce cere atenție” (etapele 7a, 8), spațiul departamentului (4a), întâlnirile cu decizii (5a), profilul
  „Cum lucrăm noi” (3b), `mayDo` (cine are voie ce).
- Masa de lucru din Lideri: `renderVision`, `deskGoals`, `deskSwot`, `deskFlow`, `deskCharts`; regulile SMART / SWOT în
  `public/analyze-core.js`; „📽 Prezintă” (`presentPick`).
- Planul anului și pe mai mulți ani (`importYear`, `plan.year`), Evenimente și invitați (`src/contacts.js`, `guests.js`).
- Sincronizarea zonei liderilor între calculatoarele coordonatorilor (`syncLead`, `reverb-lead`) și codul scurt (`reverb-code`).

## B0 · Inventarul (17 dec. 2026, fără cod)
Fiecare funcție din Planificare de azi (`public/planning.html`, `guests.js`) și casa ei din hartă. „Se vede și în” = aceeași
funcție arătată în alt loc (regula 1: nu o copie). Nimic nu se șterge.

| Funcția de azi (unde e acum) | Casa nouă | Se vede și în | De ce (unde avea două case) |
|---|---|---|---|
| Asistentul `#aiOpen`, panoul `#pai` (sus) | bara de sus, peste tot | — | lucrează în toate domeniile, nu e domeniu |
| Live / MD&TRACK `#toLive`, `#toMusicP` (sus) | bara de sus | — | sunt alte uși ale aplicației, nu Planificare |
| Logo `#tLogo` (sus) | bara de sus | — | aspectul bisericii |
| „Viziunea echipei” `#tEdit` (sus) | Plan · Viziune | — | două case: sus și în Lideri. Viziunea e una singură (`plan.profile`), se scrie în Plan |
| Planning Center `#bPco`, `openPco` (sus) | Închinare · Servicii (meniul ⋯ „Adu din Planning Center”) | Închinare · Cântări | aduce programe și cântări; casa e la Servicii |
| Ce cere atenție `#bFind`, `#finds`, butoanele `fixesFor` (Servicii) | Azi | departamentul (rândurile lui) | era doar la Servicii, dar vine din toate domeniile |
| „Duminica e gata?” `renderReady` (Servicii) | Închinare · Servicii (pe program) | Azi (serviciul care urmează) | aceeași listă, o singură sursă |
| Lista de servicii, ＋ 8 duminici, ＋ Alt serviciu | Închinare · Servicii | — | — |
| Programul: momente, zoom, ora de final `#sEnd`, copiere `copyFrom`, cântări `songQ`, Anunțuri, Cue-uri `cueDialog` | Închinare · Servicii | — | — |
| Echipa pe program (locuri, 💬 WhatsApp, Completează) | Închinare · Servicii | Oameni · Departamente (locurile goale ale departamentului) | omul se pune pe program; departamentul doar arată |
| PDF `#bPdf`, QR birou `#bQrOffice`, ▶ Pune pe Live `#bLive`, Șterge `#bDelSvc` | Închinare · Servicii | — | — |
| Istoricul programului `#bLog` | Închinare · Servicii (pe program) | — | e Istoricul general, filtrat pe program |
| Grilă lunară (oameni × zile) `renderGrid` | Închinare · Calendarul lunii | — | vedere a serviciilor, nu lucru separat (regula 2) |
| Cântări: căutare, perioadă, CCLI, categorii | Închinare · Cântări | — | — |
| Echipe: departamente și poziții `editDept`, `#bAddDept` | Oameni · Departamente și echipe | — | două case: fila Echipe și „🏠 Departamentul” din masa liderilor. Rămâne una: pagina departamentului |
| 🏠 Departamentul (masa liderilor, `deskDep`, `deptPage`) | Oameni · Departamente și echipe | Azi (ce are de făcut liderul lui) | aceeași pagină ca mai sus |
| Echipa de conducere (rol, înlocuitor, în formare) | Oameni · Departamente (pagina departamentului) | — | — |
| 📚 Materiale `resDialog` | Oameni · Departamente (pagina departamentului) | pagina omului (ce are de parcurs) | — |
| 🌱 Parcurs de integrare `pathDialog` | Oameni · Departamente (pagina departamentului) | Azi (parcursuri oprite de mult) | — |
| 📝 Fișa departamentului `reviewDialog` | Oameni · Departamente (pagina departamentului) | Plan · Unelte (cifrele) | e a departamentului; uneltele doar citesc cifrele |
| Voluntari: listă, `editVol`, link personal, 📅 link de calendar | Oameni · Voluntari | — | — |
| 📣 Cuvânt de la păstor `#bMsg` | Oameni · Voluntari („Mesaj către echipă”) | pagina fiecărui om | era în Lideri; e un mesaj către oameni |
| Evenimente și invitați: „Evenimente și invitați”, „Rezultatele evenimentului”, „Comparație între evenimente” | Evenimente · Evenimente | — | — |
| „Pe cine invităm”, „Invitația”, „Traseul invitației”, „Urmărirea invitațiilor”, „Răspunsurile în timp” | Evenimente · Invitați | — | — |
| „Cu cine ținem legătura”, „După eveniment”, „De câte ori au venit oamenii” | Evenimente · Invitați | (B8: Oameni · drumul omului nou) | rămâne la Invitați până la B8, ca să nu mute nimic acum |
| Planul anului `#yearCard`, `renderYear`, importul `importYear` | Plan · Planul | Azi („unde suntem în plan”) | — |
| Viziunea `renderVision` (masa: Viziune) | Plan · Viziune | — | — |
| Obiective `#goals`, `editGoal`, planul de lucru `workDialog`, „Obiective · SMART” din masă | Plan · Planul | — | două case (lista din Lideri și fila din masă): rămâne una, documentul (B3) |
| Verificarea SMART (în „Obiective · SMART”) | Plan · Unelte de analiză | Plan · Planul (o propoziție lângă obiectiv, B4) | unealtă, nu domeniu (regula 3) |
| Sarcini `#tasks`, `taskDialog`, filtrul `#tkFilter`, formularul `#tkForm` | Plan · Planul (activitățile) | Azi (ale mele, săptămâna asta), departamentul (ale lui) | regula 1: o sarcină stă în Plan, restul o arată |
| Sarcini ca listă / coloane `#tkMode` | Plan · Planul (comutator Document · Tablă) | — | vederi, nu meniu (regula 2) |
| „Grafice și de făcut” `deskCharts`, graficul pe luni `#fchart` | Plan · Planul (vederea Grafice) | Azi („de făcut”) | două lucruri într-o filă: graficele = vedere a planului; „de făcut” = Azi |
| SWOT `deskSwot`, SWOT de la asistent | Plan · Unelte de analiză | — | unealtă (regula 3) |
| 📊 Statistici `#bStats`, `statsDialog` | Plan · Unelte de analiză | pagina departamentului (cifrele lui) | sunt cifre de analiză, din date |
| Întâlniri `#meetList`, `#meetEd`, decizii, proces-verbal (și cu asistentul) | Plan · Întâlniri | Azi (deciziile deschise) | — |
| 📒 Sesiuni de lucru `deskSessions` (retreat, evaluare, revedere la 90 de zile) | Plan · Întâlniri | Plan · Unelte (SWOT-ul și termometrul sesiunii) | două case posibile (Întâlniri sau Unelte): o sesiune e o întâlnire mai lungă; uneltele ei rămân unelte |
| 📽 Prezintă `presentPick` | Plan (buton în capul Planului) | — | prezintă Viziunea și Planul |
| ⚡ Automatizări `deskAuto`: comutatoarele | Setări · Automatizări | — | se pornesc o dată, nu se lucrează zilnic |
| ⚡ Automatizări: propunerile | Azi | — | sunt rânduri de „ce am de făcut”, aceeași listă |
| 🏛 Cum lucrăm noi `#bHow`, `howDialog` (stil, nume de roluri, etape, module, șabloane) | Setări · Profilul bisericii | Plan · Viziune (viziunea, misiunea, valorile) | două case pentru viziune: rămâne în Plan · Viziune; restul profilului în Setări |
| 📜 Istoricul general `#bLogAll`, `logDialog` | bara de sus (meniul ⋯) | Închinare · Servicii (filtrat pe program) | e despre toate domeniile |
| Mai multe biserici (alegerea bisericii) | bara de sus | — | — |

Ce lipsește azi și vine în pașii următori: Azi pe calculator (B2), Grupuri de casă (B6), toți oamenii și prezența (B7),
Sănătatea bisericii (B5, criteriile de la proprietar).

## Pașii
Fiecare pas: caută întâi suprapunerea, fă-l mic, test, captură de ecran privită, „Înainte / Acum” în `docs/SCHIMBARI.md`,
`docs/STARE.md`, `docs/PLAN.md`, `public/manual.js`. Funcțiile noi vin oprite sau în loc neutru.

- **B0 · Inventarul.** ✅ 17 dec. (tabelul de mai sus). Un tabel în acest fișier: fiecare funcție din Planificare (buton, listă, fereastră) → casa ei din hartă.
  Unde o funcție ar avea două case, alege una și scrie de ce. Nimic nu se șterge. Fără cod.
- **B1 · Meniul pe domenii.** 🟡 17 dec.: planning.html (calculator + telefon prin hub) și Reverb online gata, oprite implicit; comutatorul în „Cum lucrăm noi” → Funcții noi (profilul bisericii, ajunge și pe telefoane). ✅ Răspuns: îl pornim **luni, 21 decembrie 2026**, odată cu publicarea (hub + gh-pages), cu rândul de explicație de la prima deschidere; tot atunci ghidul din Reverb online („Ghid”) se potrivește pe meniul nou. Meniu în stânga cu domeniile și subdomeniile din hartă, peste aceleași `section.view`. Filele
  vechi rămân ca rezervă, cu un comutator în Setări („Meniu nou”), oprit implicit până îl pornește proprietarul. Aceleași
  scurtături de taste. Pe telefon (m.html, Reverb online): meniul de jos cu Azi + cele patru domenii. Un rând de explicație
  la prima deschidere („unde s-au mutat”).
- **B2 · „Azi” pe calculator.** ✅ 17 dec. (oprit odată cu meniul; nepublicat). Pagina de pornire a Planificării: serviciul care urmează (cine nu a răspuns), ce e de făcut
  săptămâna asta, „Ce cere atenție” din toate domeniile, unde suntem în plan. Aceleași date ca „Azi” de pe telefon și ca
  `attention`: o singură sursă.
- **B3 · Planul ca document.** ✅ 17 dec. (în meniul nou, oprit; nepublicat). SMART-ul din „Obiective · SMART” rămâne acolo până la B4. Perioada = titlu, obiectivul = subtitlu, activitățile = rânduri cu bifă sub el. Clic și scrii;
  Enter = rând nou; `@` alege omul; `/` = dată, stare, obiectiv nou; tragi ca să reordonezi. Pe rând doar omul și data, ca
  etichete; restul într-un panou în dreapta când alegi rândul (cine, când, stare, notițe). Cuprins în stânga. Comutator
  Document · Tablă · Calendar peste aceleași `goals` / `tasks` (Tabla = `deskFlow` de azi). Lista „Sarcini” din dreapta și
  filele Obiective / Flux se topesc aici, fără să se piardă vreo funcție. Fără editor de text bogat adus din afară: câmpuri
  simple, fără framework.
- **B4 · Uneltele de analiză la locul lor.** ✅ 17 dec. (în meniul nou, oprit; nepublicat). În meniul nou, „Obiective · SMART” și „SWOT” nu mai sunt file: SMART stă în Planul, SWOT în „🧰 Unelte de analiză”. Un rând de SWOT devenit obiectiv poartă 🧰 și „Vine din SWOT · Puncte slabe: …” în panou. Doar SWOT-ul general are 🎯 (cel din sesiunile de lucru are deja drumul lui spre priorități). SMART rulează singur când scrii un obiectiv: o propoziție lângă el („lipsește
  ținta în cifre”) și un grafic mic sus („câte obiective sunt complete”); nu oprește și nu schimbă nimic. SWOT se mută din
  file în „Unelte de analiză”. Din orice unealtă, un rând poate deveni obiectiv cu o apăsare, iar obiectivul ține minte din
  ce analiză a venit. Uneltele sunt șabloane (`plan.profile`): biserica le pornește și își schimbă întrebările.
- **B5 · Sănătatea bisericii (unealtă nouă).** 🟡 17 dec.: cadrul gata (runde, note 1–5 fără nume, grafic, 🎯 din cel mai slab), oprit, fără criterii; așteaptă criteriile proprietarului. Chestionar cu criterii notate de lideri și un grafic; criteriile le dă
  proprietarul. Scrie-le cu vorbele lui, ca șablon pe care alte biserici îl pot schimba; nu copia textul cărții.
  **Așteaptă criteriile de la proprietar; până atunci construiește doar cadrul, cu criterii goale.**
- **B6 · Grupurile de casă** 🟡 18 dec.: gata pe calculator (Oameni → Grupuri…: grup, lider, ajutor, supraveghetor, zi, loc, locuri
  libere, prezența pe zile, cu oaspeți), oprit implicit (`FEATURES.grupuri`), nepublicat; pe telefon (Reverb online) încă nu.
  (domeniul Oameni): grup, lider, ajutor, supraveghetor peste mai multe grupuri, zi și loc, locuri
  libere, prezența bifată de lider. Refolosește departamentele și oamenii; nu un al doilea fel de „echipă”.
- **B7 · Toți oamenii bisericii și prezența.** 🟡 18 dec.: prima parte gata (Oameni → Toți oamenii: cei din echipe + cei care nu
  slujesc, pe familii, patru trepte: aparținători, membri, voluntari, lideri; 🔑 acces dat unui om pe o zonă; acord, coș și
  „Șterge de tot”), oprit (`FEATURES.oameni`), nepublicat. 18 dec. (3): ✅ prezența duminica pe om
  („✅ Prezența”, aceleași bife ca Invitați → Ziua) și ✅ oamenii care nu slujesc în grupuri (`c:<id>`, numele rămâne în listă;
  „Șterge de tot” îi scoate și din grupuri). ✅ 18 dec. (4): lista criptată între calculatoarele
  coordonatorilor (src/peoplekey.js). Lipsesc: accesul dat de pe telefon, vederea liderului de grup doar pe grupul lui,
  lista pe telefonul celor cu acces „Lista oamenilor” (cheia o dată pe telefon).
  Oamenii care nu slujesc (membri, familii, cei care vin), cu acord; prezența
  duminica și la grupuri. Date personale: doar coordonatorii, ștergere la cerere, nimic în loguri sau teste, fără scoruri pe
  oameni. **Întreabă proprietarul înainte**: ce date ține biserica despre membri și cine le vede.
- **B7a · Oamenii intră ușor (cerut 17 dec.: „să nu fie o muncă de ore întregi”).** ✅ 22 dec. (oprit odată cu „Toți oamenii”, nepublicat): „⇩ Adu o listă” (text, Word, Excel, CSV din PCO People / Breeze / ChurchSuite / ChurchTrac, direct din contul PCO), ecran de verificare, fără dubluri (telefon, apoi nume), „⇧ Exportă” CSV, asistentul și pentru membri. Neverificat cu un cont PCO real. Patru căi către aceeași listă, fiecare cu un
  ecran de verificare înainte de salvare: (1) cu vocea sau dintr-o poză de cartonaș, prin asistent (**făcut pentru invitați:**
  unealta `add_guests` în `src/ai.js`, doar pentru lider; extinde-o la membri când există B7); (2) un document cu membrii
  (Word, Excel, CSV, text lipit: refolosește `parseList` / `docxLines` din `contacts.js` / `guests-core.js`); (3) exportul din
  Planning Center People (CSV) sau direct din contul PCO deja legat (`src/pco.js`), și din alte programe (Breeze, ChurchSuite,
  ChurchTrac: CSV cu potrivirea coloanelor arătată omului); (4) export înapoi în CSV, oricând. Același om adus de două ori
  nu se dublează (telefon, apoi nume). Pozele și vocea merg implicit pe AI-ul local; spre Claude pleacă doar dacă biserica
  și-a pus cheia, și atunci spune-i liderului că poza iese din calculator.
- **B8 · Drumul omului nou.** ✅ 22 dec. (Toți oamenii → 🛤 Drumul; oprit odată cu „Toți oamenii”, nepublicat; asistentul nu mută pe nimeni, propunerea e un buton). Invitatul care a venit nu dispare după eveniment: pași pe drumul uceniciei al bisericii
  (etapele din `plan.year.stages`), cu cine îl însoțește. Liderul alege; asistentul doar propune (regula liderului).
- **B9 · Indicatorii se completează singuri.** ✅ 22 dec. (rândul 📊 din Toți oamenii și „Acum” în Plan → Ce măsurăm; bifele de formare pe om; nepublicat). `plan.year.indicators` (prezența medie, membri în echipe, grupuri care se
  întâlnesc, lideri formați, botezați) citesc din B6–B8 în loc să fie scriși de mână. Formarea (curs de ucenicie, școala de
  lideri, botez) ca bife pe om.
- **B10 · Mai târziu, doar la cerere:** calendarul bisericii cu săli, înscrieri la tabără / retreat, anunțuri către un grup,
  primirea copiilor, grija pastorală (doar pe calculatorul pastorului, niciodată online). Dărnicia și contabilitatea rămân
  în afara Reverb.

## De unde ne inspirăm (idei, nu cod; vezi și „De unde ne inspirăm” din `docs/SCRIPT.md`)
- **Comparația pe larg, funcție cu funcție (23 dec. 2026): `docs/CERCETARE-SOFT-BISERICI.md`** (ce au Planning Center,
  ChurchSuite, Elvanto, ChurchTools și ce îi lipsește lui Reverb, cu ordinea propusă).
- Planning Center: domenii grupate (oameni, evenimente, închinare și echipe), un „Home” cu sarcinile din toate, starea omului
  direct pe program.
- ChurchSuite: zona omului separată de administrare, responsabilul de lucrare își conduce singur echipa, grupuri cu
  supraveghetori și locuri libere.
- Notion, Craft, Linear: scris liber cu `@` și `/`, detaliile ascunse până alegi rândul.
- Schițele proprietarului (planșa „Reverb · Planul ca document”, două cadre: „Structura pe domenii” și „Planul ca document”)
  sunt la el; cere-i o captură dacă ai nevoie de ele.

## Întrebări pentru proprietar (pune-le când ajungi la pas, în cuvinte simple)
- B1: ✅ luni, 21 dec. 2026, cu rândul de explicație de la prima deschidere.
- B5: criteriile din carte și cum se notează.
- B7: ✅ 18 dec.: le vede doar administratorul; titlul de coordonator îl au cei din Comitet și din Echipa de viziune (liderii de
  departamente sunt „lider”). Cele trei zone sunt doar context: nu se construiește nimic pe ele. Oamenii sunt de două feluri:
  membri și vizitatori. Date: nume, telefon, ce este, familia, acordul.
  18 dec. (2): patru trepte: Aparținători → Membri → Voluntari → Lideri (primele două alese de mână, celelalte din Echipe și
  Grupuri). Accesul: coordonatorii dau orice (și lista oamenilor), liderul de departament doar în departamentul lui. „Cântările
  și programul” sunt un singur acces. Lista poate fi online dacă o pot deschide doar cei din biserică cu acces (de hotărât cum).
- B6: ✅ 18 dec.: „grup de ucenicie”; un singur om le supraveghează pe toate, iar sub el e o echipă de lideri, câte unul pe grup.
  (Numele e o setare, `profile.groupWord`; supraveghetorul se alege pe grup, ca alte biserici să poată avea mai mulți.)
