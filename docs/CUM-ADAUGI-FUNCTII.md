# Cum se adaugă o funcție nouă în Reverb (și ce s-a schimbat pe 3–4 decembrie 2026)

Fișierul acesta e pentru orice sesiune Claude Code care lucrează pe proiect. Citește-l după `CLAUDE.md` și `docs/STARE.md`.
Două sesiuni lucrează pe același repository: înainte de orice, `git pull --rebase` și uită-te la ultima versiune publicată.

## 1. Fiecare funcție are locul ei

Proprietarul vrea „să găsesc fiecare comandă în zona ei”. O funcție nouă nu primește un buton unde e loc, ci în zona de care ține.

| Zona | Ce stă acolo | Unde în cod |
|---|---|---|
| Bara de sus, mijloc (Live) | doar ce se apasă în timpul slujbei: Ecran gol, Ecrane, Comenzi, Numărătoare, Mesaj. **Nu se mută și nu se adaugă nimic aici fără să întrebi.** | `header.top .transport` în `control.html` |
| Bara de sus, mijloc (MD & Track) | bara cântării: titlu, Ton, ▶, timp, tempo; ia locul comenzilor de proiecție cât ești în MD & Track | `.mbar`, mutată de `showView()`; `body.md-top` |
| Cronologia din MD & Track | rânduri pe timp: Secțiuni, Slide-uri, Lumini, apoi track-urile; un rând nou = un `.arow` în `#lane` | `renderLane()`; luminile: `public/lightlane.js` |
| Pagina Lumini | programul cu scena fiecărui moment / secțiuni, scenele mari, „Jocuri” în tempo; e același `#lightPanel` ca fila Lumini din Proiecție; un efect nou pe secțiune = o valoare nouă în `song.lightFx` citită de `ltTrack` | `#lightsView`, `lvRender`, `#ltGames`, `ltTrack`, `ltRun`, `public/lightlane.js` |
| Mai multe calculatoare | bara „<nume> ține programul · Conectează” de pe ecranul principal (`#joinBar`, un clic); în meniu: cine ține programul, zonele fiecărui calculator, „Conectează” și „Adu track-urile” de la alt calculator; ce s-a întâmplat se scrie în fereastră (`pcSay`), nu ca notă scurtă | `#pcModal`, `renderPcs`, `#pcSay`, `src/trackpull.js`, `src/zones.js` |
| Bara de sus, stânga | logo + numele bisericii, apoi cele 4 module (Planificare, Proiecție, MD & Track, Lumini); la alegere pot sta într-o bară în stânga | `public/rail.js` (`railPlace`) |
| Program (stânga) | momentele serviciului; ＋ adaugă cântare / predică / rugăciune / anunțuri / altceva | `#pLeft` |
| Slide-uri (mijloc) | ordinea cântării, aspectul textului, slide-urile | `.slides-panel` |
| Dreapta: Cântări / Biblia / Editor | biblioteca, căutarea, scrisul cântării | `#pRight`, `#tab-lib`, `#tab-edit` |
| Unelte pentru toată biblioteca | import, dubluri, pregătire, acorduri: într-un singur meniu, cu nume | meniul `#bLibTools` („Unelte”) din `.libbar`: o unealtă nouă = un rând nou în acest meniu |
| Jos: Fundaluri / Lumini / Audio / Props | ce se pune sub text; „Automat” pune fundaluri pe tot programul | `.bgtabs`, `#bDress`, `src/dress.js` |
| Setări, în 5 grupe | tot ce se reglează o dată: Biserica, Ecrane și aspect, Legături, Echipa, Siguranță | `.set-groups` |
| Meniul Editare / Vizualizare / Ajutor | comutatoare rare și scurtături | `MENUS` în `control.html` |
| Telefon | 4 file: Planificare, Proiecție, Muzică, Oameni | `apps/web/index.html` |
| Telefon: încercat fără cont | pagina cu date inventate, pe ecran de iPhone (pune `?v=` nou la un import din `core/` când îi adaugi un export: telefonul ține fișierul vechi 10 minute) | `tools/reverb-online-fals/run.cjs` |

Există o singură interfață (`html.ui2`, mereu pornită): nu se mai scrie nimic pentru „interfața veche”.

Reguli scurte:
- **Orice funcție nouă primește o linie în `public/manual.js`** (nume, unde e, ce apeși, alte cuvinte, locul/butonul): din ea o găsesc ⌕ și asistentul.
- **Linia din `manual.js` are și `z: 'capitol.secțiune'`** (lista în `public/guide-book-data.js`): așa apare funcția în 📖 Ghidul complet, la secțiunea ei. O zonă nouă a ecranului primește o secțiune nouă în `guide-book-data.js` (ce e, la ce ajută, cum faci). După orice schimbare: `cp apps/local-hub/public/{guide-book.js,manual.js,guide-book-data.js}` în `apps/web/` (primul) și `apps/web/core/` (celelalte două); testul `guide-book.test.js` verifică.
- Comandă de duminică → în zona ei, mare, cu nume. Reglaj făcut o dată → în Setări. Unealtă rară → în meniul zonei, cu nume întreg, nu o iconiță în plus.
- O iconiță fără text are voie doar dacă e în setul din `icons.css` (`<i data-ic="…">`) și are `title` în română. Fără emoji în interfață.
- Culorile, colțurile și distanțele vin din `ds.css` (`--acc`, `--fill`, `--r3`, 12 px între panouri). Regulile care trebuie să bată `live2.css` se scriu la sfârșitul lui `live2.css`.
- Ce plutește (meniuri, ferestre) are sticlă și „REVERB” gravat: nu se face altă fereastră cu alt aspect.

## 2. Ordinea de lucru la orice cerere

1. **Caută ce există** (regula de aur din `CLAUDE.md`): `docs/STARE.md`, apoi `grep` după buton, date, scurtătură, rută `/api`, unealtă a asistentului.
2. **Extinde** ce există. Abia dacă nu se poate, **combină**. Dacă cererea strică ceva cerut înainte, **oprește-te și spune**.
3. **Logica în locul ei:**
   - tot ce ține de textul cântării (împărțire, acorduri, ordine, căutare, engleză) → `packages/core/src/song.ts`, funcție pură, **cu test** în `packages/core/test/song.test.ts`;
   - ce atinge fișiere, rețea sau NAS → un modul mic în `apps/local-hub/src/` (ca `naslib.js`, `ppconfig.js`), cu test în `apps/local-hub/test/`;
   - `server.js` doar leagă: o operație (`case '…'`) sau o rută `/api/…`, cu verificarea rolului (`need(ws, 'leader')`);
   - pagina (`control.html`) doar desenează și trimite operații; nu ține reguli de date.
4. **Ce șterge sau schimbă multe cântări**: întâi `libraryBackup()`, apoi o copie în `Documents/Betleem/cos/…json`, apoi schimbarea. Dacă e operație de mână, pune-o în `UNDOABLE`. Ce e în programul deschis nu se atinge singur.
5. **Funcțiile noi vin oprite** sau într-un loc neutru. Ce rulează singur (în fundal) are un comutator și un steguleț „făcut o dată” în `db` (ca `db.dupMergeV`, `db.arrFixV`).
6. **Fără bucle care consumă**: nicio animație CSS `infinite` sub panourile de sticlă, niciun `setInterval` sub 250 ms, nicio cerere la fiecare literă tastată (vezi `loadTagFilter.c`, `songWait`). Un video de fundal nu se redă de două ori pe același calculator (`restVideo`). **Un film nu se pune niciodată într-o listă**: o căsuță, un slide mic sau o grilă arată poza lui mică (`data-poster="nume.mp4"` + `paintPosters(root)`, vezi `posterOf` în `control.html`); un `<video>` pe fiecare căsuță a închis fereastra de control pe 5 dec. 2026 (22 de filme 4K deschise deodată).
7. **Testează și uită-te**: `npm test` în `apps/local-hub` și în `packages/core`; pornește un hub de test și fă o captură cu Playwright înainte să spui că merge. Spune deschis ce nu ai putut verifica (aparate reale, AirPlay, NAS).
8. **Redesign și tot ce mută ceva pe ecran**: întâi capturi „înainte / după”, pe o ramură separată; se publică doar după „da”.
9. **Publică și scrie**: `docs/SCHIMBARI.md` („Înainte: … / Acum: …”, cel mai nou sus, cu versiunea), `docs/STARE.md` (ce există, în ce fișier, verificat sau nu), apoi actualizarea semnată și `git push`. Răspunsul către proprietar: română, scurt, ce s-a schimbat și unde găsește.

## 3. Ce s-a adăugat pe 3–4 decembrie (2026.12.4.3 → 2026.12.4.15)

| Funcție | Unde e pe ecran | Unde e în cod |
|---|---|---|
| Titlul cântării pe rândul lui; o linie goală = slide nou; fila „Text” e prima | Editor | `control.html` (`saveSong`), `labelBlankSplits` în `song.ts` |
| Categoriile din Cântări strânse | butonul cu etichetă din căsuța de căutare | `#tagToggle`, `#tagFilter.folded` |
| Clic = vezi cântarea, ＋ = în program (întreabă la dublură), dublu-clic = redenumești | lista din Cântări | `search()` în `control.html` (`.libpv`, `input.ren`) |
| „Scena obișnuită” se poate aranja ca o copie | Ecrane → Scenă → Aranjează | `slEdit`, `slCopy` / `slDirty` |
| Rânduri sau cuvinte doar pentru trupă (`> rând`, `<<cuvinte>>`); rândurile instrumentale se ascund singure de sală | Editor → clic dreapta → „Doar pe scenă” | `isBandLine`, `hallLine`, `toggleBandLines` în `song.ts`; `main.html` |
| Cum intră cuvintele pe ecran (text animat, tema programului) | încă nicăieri pe ecran (etapa K1); va fi în inspector lângă „Tranziție” și în ⚙ Ecrane | `public/kinetic.js` (`plan` e pur și testat; `enter` / `leave`); se leagă în `swapText` din `main.html`; planul: docs/PLAN.md, Pasul 6+ |
| Cântări pregătite singure (la import, la scriere, verificare zilnică) | meniul Editare → „Pregătește singur cântările” | `prepBody`, `prepLibrary`, `db.autoPrep` în `server.js` |
| Momentele scrise ca „cântări” ies din bibliotecă | în fundal | `notASong`, `binNotSongs` |
| Dubluri după versuri (rămâne cea din Planning Center) | butonul „Dubluri” de sub listă + o dată în fundal | `similarSongs` în `song.ts`; `mergeDuplicates` în `server.js` |
| Engleza lângă română, bloc cu bloc; „Bilingv” mereu la vedere | Editor → fila „Engleză” | `alignEnglish` în `song.ts`; `drawBi`, `withEnglish` |
| Slide-urile nu mai dispar când o strofă e în mai multe blocuri | automat | `arrangementIndexes`, `remapArrangement`, `healArrangement` în `song.ts`; `eachOrder`, `healOrders` |
| Două coduri QR: aplicația și telecomanda de pe Wi-Fi | „Pe telefon” | `#phQrApp`, `#phQr4` |
| Sala nu se mai deschide peste Scenă; fereastra de ecran nu mai ia tastatura | automat (neverificat pe AirPlay) | `hallRoom`, `controlWin` în `server.js` |
| Editorul nu mai sare la început și nu pierde ce nu e salvat | Editor | `fillEditor` |
| Biblioteca pe NAS (cântări + fundaluri, cu ștergeri și uniri) | Setări → Securitate | `src/naslib.js`; `syncNasLibrary`, `db.songsGone` |
| Stick pentru alte biserici + „Doar primește” | Setări → Securitate → Biblioteca pe NAS | `exportForChurches`, `receiveLibrary` |
| Performanță: luciul siglei o singură dată, motion-ul din previzualizare stă, căutare rapidă | automat | `reverb-mark.css`, `restVideo`, `songWords`, `songWait` |
| Aceeași distanță (12 px) între panouri | Proiectez | sfârșitul lui `live2.css` |

Bara de sus (2026.12.4.16): logo + nume în stânga, REVERB gravat în câmpul de mesaj, linii între zone; se schimbă doar din blocul „Bara de sus” de la sfârșitul lui `live2.css`, fără să adaugi lățime (comenzile de live nu au voie să se miște).

## 4. Înainte de a publica: numărul de versiune

Două conversații publică în același loc. Înainte de fiecare publicare: `git pull --rebase`, apoi uită-te la versiunea din `apps/local-hub/package.json` și la `betleem-hub.json` de pe ramura `actualizari`. Numărul nou trebuie să fie mai mare decât amândouă; un număr mai mic sau egal nu ajunge la calculatoarele care au deja versiunea mai nouă.

## 5. Cum se publică fără MacBook

Cheia de pe Mac mini (`Documents/Betleem/cheie-actualizari/cheie-mac-mini.pem`) semnează actualizările; cheia nu pleacă de pe calculator, pleacă doar semnătura. Instalările sub 2026.12.3.2 nu acceptă această cheie. Cheile nu se cer, nu se tipăresc și nu se pun în repository.
