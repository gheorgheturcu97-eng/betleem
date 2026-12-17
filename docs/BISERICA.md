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

## Pașii
Fiecare pas: caută întâi suprapunerea, fă-l mic, test, captură de ecran privită, „Înainte / Acum” în `docs/SCHIMBARI.md`,
`docs/STARE.md`, `docs/PLAN.md`, `public/manual.js`. Funcțiile noi vin oprite sau în loc neutru.

- **B0 · Inventarul.** Un tabel în acest fișier: fiecare funcție din Planificare (buton, listă, fereastră) → casa ei din hartă.
  Unde o funcție ar avea două case, alege una și scrie de ce. Nimic nu se șterge. Fără cod.
- **B1 · Meniul pe domenii.** Meniu în stânga cu domeniile și subdomeniile din hartă, peste aceleași `section.view`. Filele
  vechi rămân ca rezervă, cu un comutator în Setări („Meniu nou”), oprit implicit până îl pornește proprietarul. Aceleași
  scurtături de taste. Pe telefon (m.html, Reverb online): meniul de jos cu Azi + cele patru domenii. Un rând de explicație
  la prima deschidere („unde s-au mutat”).
- **B2 · „Azi” pe calculator.** Pagina de pornire a Planificării: serviciul care urmează (cine nu a răspuns), ce e de făcut
  săptămâna asta, „Ce cere atenție” din toate domeniile, unde suntem în plan. Aceleași date ca „Azi” de pe telefon și ca
  `attention`: o singură sursă.
- **B3 · Planul ca document.** Perioada = titlu, obiectivul = subtitlu, activitățile = rânduri cu bifă sub el. Clic și scrii;
  Enter = rând nou; `@` alege omul; `/` = dată, stare, obiectiv nou; tragi ca să reordonezi. Pe rând doar omul și data, ca
  etichete; restul într-un panou în dreapta când alegi rândul (cine, când, stare, notițe). Cuprins în stânga. Comutator
  Document · Tablă · Calendar peste aceleași `goals` / `tasks` (Tabla = `deskFlow` de azi). Lista „Sarcini” din dreapta și
  filele Obiective / Flux se topesc aici, fără să se piardă vreo funcție. Fără editor de text bogat adus din afară: câmpuri
  simple, fără framework.
- **B4 · Uneltele de analiză la locul lor.** SMART rulează singur când scrii un obiectiv: o propoziție lângă el („lipsește
  ținta în cifre”) și un grafic mic sus („câte obiective sunt complete”); nu oprește și nu schimbă nimic. SWOT se mută din
  file în „Unelte de analiză”. Din orice unealtă, un rând poate deveni obiectiv cu o apăsare, iar obiectivul ține minte din
  ce analiză a venit. Uneltele sunt șabloane (`plan.profile`): biserica le pornește și își schimbă întrebările.
- **B5 · Sănătatea bisericii (unealtă nouă).** Chestionar cu criterii notate de lideri și un grafic; criteriile le dă
  proprietarul. Scrie-le cu vorbele lui, ca șablon pe care alte biserici îl pot schimba; nu copia textul cărții.
  **Așteaptă criteriile de la proprietar; până atunci construiește doar cadrul, cu criterii goale.**
- **B6 · Grupurile de casă** (domeniul Oameni): grup, lider, ajutor, supraveghetor peste mai multe grupuri, zi și loc, locuri
  libere, prezența bifată de lider. Refolosește departamentele și oamenii; nu un al doilea fel de „echipă”.
- **B7 · Toți oamenii bisericii și prezența.** Oamenii care nu slujesc (membri, familii, cei care vin), cu acord; prezența
  duminica și la grupuri. Date personale: doar coordonatorii, ștergere la cerere, nimic în loguri sau teste, fără scoruri pe
  oameni. **Întreabă proprietarul înainte**: ce date ține biserica despre membri și cine le vede.
- **B7a · Oamenii intră ușor (cerut 17 dec.: „să nu fie o muncă de ore întregi”).** Patru căi către aceeași listă, fiecare cu un
  ecran de verificare înainte de salvare: (1) cu vocea sau dintr-o poză de cartonaș, prin asistent (**făcut pentru invitați:**
  unealta `add_guests` în `src/ai.js`, doar pentru lider; extinde-o la membri când există B7); (2) un document cu membrii
  (Word, Excel, CSV, text lipit: refolosește `parseList` / `docxLines` din `contacts.js` / `guests-core.js`); (3) exportul din
  Planning Center People (CSV) sau direct din contul PCO deja legat (`src/pco.js`), și din alte programe (Breeze, ChurchSuite,
  ChurchTrac: CSV cu potrivirea coloanelor arătată omului); (4) export înapoi în CSV, oricând. Același om adus de două ori
  nu se dublează (telefon, apoi nume). Pozele și vocea merg implicit pe AI-ul local; spre Claude pleacă doar dacă biserica
  și-a pus cheia, și atunci spune-i liderului că poza iese din calculator.
- **B8 · Drumul omului nou.** Invitatul care a venit nu dispare după eveniment: pași pe drumul uceniciei al bisericii
  (etapele din `plan.year.stages`), cu cine îl însoțește. Liderul alege; asistentul doar propune (regula liderului).
- **B9 · Indicatorii se completează singuri.** `plan.year.indicators` (prezența medie, membri în echipe, grupuri care se
  întâlnesc, lideri formați, botezați) citesc din B6–B8 în loc să fie scriși de mână. Formarea (curs de ucenicie, școala de
  lideri, botez) ca bife pe om.
- **B10 · Mai târziu, doar la cerere:** calendarul bisericii cu săli, înscrieri la tabără / retreat, anunțuri către un grup,
  primirea copiilor, grija pastorală (doar pe calculatorul pastorului, niciodată online). Dărnicia și contabilitatea rămân
  în afara Reverb.

## De unde ne inspirăm (idei, nu cod; vezi și „De unde ne inspirăm” din `docs/SCRIPT.md`)
- Planning Center: domenii grupate (oameni, evenimente, închinare și echipe), un „Home” cu sarcinile din toate, starea omului
  direct pe program.
- ChurchSuite: zona omului separată de administrare, responsabilul de lucrare își conduce singur echipa, grupuri cu
  supraveghetori și locuri libere.
- Notion, Craft, Linear: scris liber cu `@` și `/`, detaliile ascunse până alegi rândul.
- Schițele proprietarului (planșa „Reverb · Planul ca document”, două cadre: „Structura pe domenii” și „Planul ca document”)
  sunt la el; cere-i o captură dacă ai nevoie de ele.

## Întrebări pentru proprietar (pune-le când ajungi la pas, în cuvinte simple)
- B1: când pornim meniul nou pentru voluntari (după concert, cu ce explicație).
- B5: criteriile din carte și cum se notează.
- B7: ce date despre membri ține biserica și cine le vede.
- B6: cum se numesc la voi grupurile (grup de casă, celulă) și cine le supraveghează.
