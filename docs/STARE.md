# Starea aplicației: ce e făcut (21 noiembrie 2026, versiunea 2026.11.22.7)

Totul de mai jos e în cod și publicat. Unde scrie **„neverificat”**, merge în teste, dar n-a fost încercat pe
aparatura reală. Asta e primul lucru de verificat (vezi PLAN.md, Pasul 0).


## 🗳 Deciziile care nu se pierd (2026-12-29) · PUBLICAT în 2026.12.29.3 (29 dec. seara, cu acord)

- Analiza celor două documente ale bisericii și arhitectura aprobată de proprietar: `~/Documents/Betleem/Redesign Reverb/
  Etapa 5 - Ecosistemul de planificare (29 dec 2026).html` (nu e în git: ține datele bisericii). Etapele de acolo:
  1 ordinea de zi + feedback scurt (scrise), 2 deciziile (aceasta), 3 Documente, 4 Calendarul unic, 5 Evenimente mari,
  6 Ucenicie și departamente, 7 Asistentul și aducerea pentru alte biserici.
- O decizie are om, termen, sarcină și urmă; stă sub ordinea de zi până e închisă. Face parte din pagina „Ordinea de zi”
  (comutatorul `ordinea`). Pe telefon: puntea o primește, ecranul încă nu o arată.
- 29 dec. noaptea (PUBLICAT: 2026.12.29.4, gh-pages 3d5ff50, `reverb-feedback` v2): deciziile sunt și pe telefon; feedbackul lung
  al unui program (runda concertului) apare adunat în ordinea de zi, pe calculator și pe telefon. Calculatorul îl primește
  prin acțiunea `hub` a funcției `reverb-feedback`, doar dacă e legat la Reverb online și „Ordinea de zi” e pornită.
- De făcut la etapa 2: începutul unui retreat (sesiune de lucru) cu „ce am hotărât data trecută”.

## 📋 Ordinea de zi + 💬 Feedback scurt după program (2026-12-29) · PUBLICAT în 2026.12.29.3; pe Supabase PUSE (29 dec. seara, cu acord)

- Pe Supabase: tabela `program_pulse` (migrarea `reverb_pulse`), `reverb-pulse` v1, `reverb-lead-view` v1, `reverb-notify` v4.
  Funcțiile sunt puse printr-un rând care aduce codul din repo-ul public de la commitul f2743f2 (vezi SCHIMBARI.md, 29 dec.
  seara): la următoarea punere, schimbă commitul din rând. Tot ce scrie mai jos „nepusă” / „nepublicat” la acest capitol e vechi.
- Amândouă comutatoarele rămân oprite până le pornește biserica. Neverificat pe viu: notificarea, un om conectat, aducerea pe calculator.
- Cerut de proprietar: Planificarea începe cu ordinea de zi a întâlnirii de echipă (marți), scrisă de lideri de pe telefon
  sau laptop, în ordinea importanței; după fiecare program, un feedback scurt pe telefon (răspunzi sau sari), cu
  răspunsurile adunate în ordinea de zi, de unde se fac sarcini și obiective.
- Două comutatoare în „Funcții noi”, oprite până le pornește biserica: „Ordinea de zi” (`ordinea`) și „Feedback scurt
  după program” (`puls`).
- Ordinea de zi merge pe calculator fără nimic altceva. Pe telefon are nevoie de puntea liderilor (`reverb-lead-view`, nepusă).
- Feedbackul are nevoie de acordul proprietarului pentru: migrarea `20261230090000_reverb_pulse.sql`, funcția nouă
  `reverb-pulse`, `reverb-notify` pusă din nou (anunțul) și puntea `reverb-lead-view`.
- Răspunsurile nu țin numele, utilizatorul sau ora; se arată de la 3 în sus. Detalii în `docs/SCHIMBARI.md`.

## 📱 Redesign, etapa 4: telefonul (2026-12-29) · ramura `redesign-4-telefon`; pagina de telefon publicată pe gh-pages 2f3c89d (revenire: eticheta `mobil-inainte-de-carcasa`); calculatorul: publicat 2026.12.29.1; Supabase (`reverb-plan`) NEpus
- ⚠️ **Gol găsit pe 29 dec. seara, pe telefonul proprietarului (date adevărate):** telefoanele primesc din plan doar
  `services`, `departments`, `volunteers`. Partea liderilor (`LEAD_KEYS` din `server.js`: viziunea, planul anului, obiectivele,
  sarcinile, întâlnirile, profilul) merge numai între calculatoare, prin `reverb-lead` („never to the links”, 16 dec.). De
  aceea, pe date adevărate, „Viziunea bisericii”, Obiective, Documente și sarcinile făcute pe calculator sunt GOALE pe
  telefon. Le verificasem doar pe date de probă, în care le pusesem eu în document. De hotărât cu proprietarul: ce ajunge pe
  telefon și la cine (pe roluri, verificat de server, nu pus în documentul pe care îl descarcă toți membrii).

Cele cinci meniuri, antetul cu logoul original și biserica, zi și noapte, fonturi locale, sarcini pe om, documente și
calendar pe telefon. Detalii în `docs/SCHIMBARI.md`. Rămâne: comenzile live și previzualizările reale pentru Proiecție,
Lumini și MD & Track (în telecomanda sălii, `m.html`); Ucenicie, Evenimente, Analiză pe telefon; „Anul pe o pagină”;
copia `plan.js` de pe Supabase (linkul de calendar făcut de membru e deja în pagină și în cele trei copii din repo); aplicația instalată din Xcode trebuie
reinstalată ca să primească aspectul nou.

## 🔒 Redesign Reverb (2026-12-29) · etapele 1–3 publicate în 2026.12.29.1 (29 dec.)

Planul proprietarului din 29 dec. (redesign integral, calculator și telefon), pe etape, fiecare pe ramură separată.
- **Etapa 1 (audit, inventar, harta nouă de navigare):** făcută, fără cod. Documentele sunt la proprietar
  (`Documents/Betleem/Redesign Reverb/`): auditul pe înțeles, anexa tehnică cu fișier:linie, taburile de comasat.
- **Etapa 2 (siguranța bisericii):** ramura `redesign-2-siguranta`. Făcut și testat: pe telefon o singură biserică
  aleasă, ținută minte, fiecare salvare cu biserica ei; pe calculator Planificarea nu mai poate scrie în altă biserică
  după schimbare și se reîncarcă singură; schimbarea bisericii sub un program de pe ecran cere a doua confirmare; telecomanda de pe telefon spune când o
  comandă nu a plecat.
  Regulile din baza de date: citite și încercate, nimic schimbat. Detalii în `docs/SCHIMBARI.md`.
  **Rămas:** biserica de lucru separată de biserica producției LIVE (schimbare mai adâncă în server, de hotărât cu
  proprietarul); **neverificat** pe telefon adevărat și cu două biserici reale.
- **Etapa 3 (aspectul „premium Light Mode”, după imaginea de referință a proprietarului):** ramura
  `redesign-3-aspect`. Făcut: culorile și fonturile într-un singur loc (`rv.css`; Inter + Instrument Serif, locale),
  antetul global cu logoul original, cele opt locuri și biblioteca locului în Planificare, documentele (`pagini.html`)
  în aceeași carcasă, zi și noapte, cu documentul „Viziunea” din datele bisericii. **Rămas:** editor rich-text
  (font, culoare, tabele, imagini, comentarii, istoric), Proiecție / Lumini / MD & Track, telefonul, panouri care se trag
  de margine. **Neverificat** pe datele reale ale bisericii (doar pe o copie de probă cu date inventate).

## 📱 Aplicația de telefon pentru magazine (2026-12-29) · M1, M2a și M2d (parțial) făcute, nepublicat

Pe ramura `aplicatie-telefon`. Pașii M0–M5 sunt în `docs/SCRIPT.md` și în `docs/PLAN.md`.

- **M0 (inventar):** făcut și arătat proprietarului.
- **M1 (carcasa):** `apps/mobile`, Capacitor 9, iPhone + Android, `com.reverbw.app`, „Reverb”. Împachetează `apps/web`
  (`npm run sync`), fără pagini proprii. Pornește în simulatorul de iPhone. **Neverificat** pe Android, pe un telefon
  adevărat și cu un link de intrare adevărat.
- **M2a (fără internet):** în aplicație, programul, oamenii, lista cântărilor și versurile cu acorduri ale serviciilor
  care urmează se păstrează pe telefon (`apps/web/core/offline.js`); rămâi conectat fără internet. Biblioteca Supabase
  e pusă în aplicație. **Neverificat** fără internet pe un telefon adevărat.
- **M2b (camera, 30 dec., nepublicat):** în aplicație, coordonatorul scanează codul QR al calculatorului
  (`@capacitor/barcode-scanner`, `scanLink` în `core/applink.js`). **Neverificat** pe un telefon adevărat.
- **M2c (notificări pe iPhone, 30 dec., nepublicat):** aplicația își salvează semnul Apple în `push_subs`
  (`core/nativepush.js`); serverul e PUS (`reverb-notify` v5, 30 dec.: `_shared/apns.js`), dar fără cheia Apple
  (secretele `APNS_KEY`, `APNS_KEY_ID`, `APNS_TEAM_ID`). Drepturile (`App.entitlements`) sunt active doar la Release.
- **Calculatorul din sală (30 dec.; NEPUBLICAT):** „Planificarea cu cod” (`src/planlock.js`, pe calculator, nu se sincronizează) și `ownLook` (își păstrează ecranele și luminile la legare).
- **Linkul pentru coordonatori (30 dec.; PUBLICAT: calculatoare 2026.12.30.3 și app.reverbw.com; `Reverb.dmg` nou încă nu):** `descarca.html` → `bun-venit.html` (codul bisericii) → `ghid-coordonator.html`. Ordinea la publicare: actualizarea și pagina → proprietarul repornește aplicația → ea face `Reverb.dmg` fără cântări → se urcă în release-ul GitHub.
  „Anul pe o pagină” și paginile Acasă/Documente se sincronizează între calculatoare (PUBLICAT 30 dec., 2026.12.30.4; vezi SCHIMBARI).
  Publicat 2 ian. 2027, 2027.1.2.1 (acordul proprietarului: „publică acum”): echipele din interiorul unui departament, „Membri și roluri”, Planificarea cu cod pe calculatorul din sală, ecranele și luminile păstrate la legare, planul PCO unit cu programul, linkul de calendar păstrat la salvarea omului. Pagina de telefon și funcțiile Supabase: nepublicate.
- **Acasă ca un document Word + „Retrospectiva anilor” (30 dec.; PUBLICATE pentru calculatoare, 2026.12.30.2):** `pagini.html#acasa`, `retro-core.js`; arhiva doar citește, nu face programe și nu ajunge pe telefon
- **Codul bisericii (30 dec.; PUS pe Supabase seara: tabelele, `reverb-join` v1, `reverb-notify` v6; pagina de telefon și actualizarea de calculator 2026.12.30.1 PUBLICATE tot atunci):** un cod fix pe biserică; cine îl scrie (om sau calculator)
  așteaptă acceptul unui coordonator. Migrarea `20261230120000_reverb_join.sql`, funcția `reverb-join` și acțiunea `join` din
  `reverb-notify` așteaptă acordul proprietarului; pagina de telefon se publică doar după ele. Vezi SCHIMBARI.md.
- **M2d (linkul deschide aplicația):** aplicația primește adresa (`core/applink.js`, `@capacitor/app`), iPhone și Android
  sunt anunțate de `app.reverbw.com`. **Nu merge încă pe telefoane:** lipsesc cele două fișiere de pe site
  (`scripts/make-links.mjs`, cer numărul echipei Apple și amprenta Android) și publicarea paginii.
- **Se poartă ca o aplicație:** `apps/web/core/native.css`, legat doar în copia din aplicație (fără întindere peste
  capete, fără selectare la apăsare lungă, fără mărire, semnul Reverb la pornire, atingere scurtă la schimbarea zonei).
  Aspectul nu e schimbat: redesignul vine din pachetul de design al proprietarului.
- `apps/ios` (aplicația veche „Betleem”) a fost scos.

## 🎚 Atmosferă + schița scenei (2026-12-28) · publicat 2026.12.28.1

Peste Studio 2. Publicat cu „da” de la proprietar (28 dec. 2026), după capturi. Neverificat încă în aplicația instalată și în sală; verificarea automată a paginilor nu a rulat la publicare (lipsește Playwright în copia de lucru).

- Fișiere: `public/atmosfera.js` + `atmosfera.css` (fereastra), `public/lumini-manual.js` (schița scenei, doar în
  `localStorage` sub `reverb.rig.1.<id biserică>`), `src/atmosfera.js` (regulile salvării), comanda `itemAtmosphere` în
  `src/server.js`, `test/atmosfera.test.js`.
- Regula: fundalul și lumina de început ale unui moment se salvează împreună sau deloc. Momentul merge după `id`, cu
  valorile de la care a pornit fereastra (`expect`). Refuz întreg la LIVE, moment lipsă, valori schimbate, altă biserică
  sau alt program, fișier sau scenă lipsă. Răspunsul `{type:'atmosphere', ok, req, code, error}` vine doar la cel care a cerut.
- Fereastra nu trimite nimic până la „Aplică momentului”. Schița scenei nu comandă lumini adevărate.
- De făcut dacă se cere: schița scenei ținută pe calculatorul central (ca s-o vadă toate calculatoarele); legarea
  barelor și spoturilor din schiță de canalele adevărate.

## 🎛 Proiecție pe calculator + Studio 2 (2026-12-28) · publicat 2026.12.28.1

- Peste `player-video-refacut`. Aspectul vine din pachetul „Reverb PC · Studio 2”; nu se ghicește.
- `public/projection.css`: doar fereastra operatorului. Partea de Proiecție e legată de `html.og body.mode-proiectez`; partea de Studio de `#sedModal`. Ultimul bloc („Mat”) e adăugat de mână.
- `control.html`: `studioPanel(key)` schimbă fila (`[data-studio]`, `#studioTabs`); `studioLooks` = stilurile rapide, puse cu `setSt` (istoricul editorului); `[data-motion]` pune `tr`. Cuvintele (`#kwChips`) stau sub previzualizare, în `.rvWordDock`; `#kwPanel` e în fila Cuvinte.
- Barele `toolsOrd` / `toolsLook`: fără preferință salvată, în Proiectez cu aspectul nou pornesc închise (evenimentul `rv-mode`, trimis din `setMode`).
- `runCheck` întoarce `false` când verificarea nu răspunde („?” pe buton).
- Reguli pentru editoare (din pachet, de ținut): un antet cu materialul, navigarea și domeniul; aceeași previzualizare 16∶9 în stânga, un singur inspector în dreapta; confirmarea jos în dreapta; iconițe de linie cu etichetă; ordinea font, mărime, culoare; starea activă prin culoare și subliniere; CSS-ul Studio nu se întinde singur peste paginile proiectate sau alte module.
- Teste: 714 din 714 trec; niciun test nou (aspect). Verificat de mână pe o copie de probă, noapte și zi.
- Neverificat: aplicația instalată, monitor de sală, Windows.

## ⏯ Playerul de film, refăcut (2026-12-28) · publicat 2026.12.28.1

- Ceasul filmului e în `public/film.js` (`filmStart`, `filmCmd`, `filmHold`, `filmReport`); hub-ul îl ține în `live.video` (`key`, `paused`, `base`, `since`, `dur`, `ended`, `cmd`, `at`).
- `filmFollow()` (în `broadcast()`): un film abia ajuns pe ecrane pornește de la 0, oricum a ajuns acolo (clic, săgeată, telecomandă, „Singur la … s”, comandă). Ecran negru = așteaptă.
- Un singur ecran are sunetul și conduce (`leadVideo` în `client.js`): trimite `videoAt` (unde e, cât durează, dacă s-a terminat) și ceasul îl urmează. Copiile (previzualizare, scenă, alt ecran pe același calculator) sunt mute (`syncVideo`). Cine are sunetul pe un calculator: `filmSound` (Web Locks).
- `videoAt` e primit doar de la un ecran de sală (a trimis `screenHere`) sau de la o pagină de pe acest calculator; niciodată de la un telefon.
- În Proiectez, slide-ul cu film are ▶/⏸, bară și timp (`.filmctl`, `filmPaint`).
- Neverificat: în aplicația instalată, cu proiector și boxe, YouTube, film 4K mare, două calculatoare legate.

## 🎨 Planificare păstrează aspectul din Proiectez (2026-12-25) · publicat în hub 2026.12.25.3

- O schimbare a programului din Planificare nu mai șterge stilul textului, fundalurile pe secțiuni, stilul pe slide și straturile de pe momentele programului (`keepLook` în `plan.js`, la `setItems` și la „Anulează” din istoric).
- **Nepus pe Supabase:** `supabase/functions/_shared/plan.js` are regula, dar funcția `reverb-link` de pe server e cea veche: o schimbare a programului de pe telefon șterge încă aspectul. De pus doar cu „da”.
- Rămas: „Copiază programul” și „Anulează” după ștergerea unui program întreg nu aduc aspectul.

## 🎼 Foaia cu acorduri la tipărit (2026-12-25) · publicat în hub 2026.12.25.2

Ramura `acorduri-asezate` (un commit peste master). Așezare nouă a cântărilor cu acorduri în `print.html`: două coloane, etichete de secțiuni, repetările pe un rând, o cântare pe o foaie. Capturi „înainte / după” la proprietar. Publicat cu „da” pe 25 dec.; verificarea automată a paginilor nu a rulat (lipsește Playwright). Lipsește: aceeași așezare în foaia de acorduri de pe telefon.

## 💡 Luminile pe voce, pe zone + „📥 Instalația Betleem” (2026-12-22) — verificat pe hub de probă cu ieșirea Simulat; nodul Art-Net încă necumpărat

- `lights_control` action `zone` / `release` (`src/lights/ai-tools.js` `zoneControl`): cu DMX = `dmxGroupLevel` pe grupul zonei (pasul pornește de la nivelul din scena aprinsă); cu pupitrul = `lightsLock` sală/scenă + scena „Sală” / „Scenă + Sală”.
- Comenzile rapide fără AI sunt în `src/quick.js` (ZW), iar regula pentru AI e în `src/ai.js`.
- `betleemDmx()` din `public/lights-presets.js`: 8 aparate, 6 grupuri, 33 de scene `dmx-r-*` cu `midi.n` = nota de pe pupitru.
- Puntea `setSceneBridge` (`public/lights.js`, pusă în `control.html`): cu Lumini DMX pornite, nota merge la scena DMX.

## 🏠 O legătură online pentru fiecare biserică de pe calculator (2026-12-25) — verificat cu teste (hub de probă cu două biserici și un „Reverb online” fals) și în browser pe hub de probă; publicat în hub 2026.12.25.1 (25 dec.); neîncercat cu serverul adevărat și cu un telefon

- Ce e: `reverb` rămâne legătura calculatorului (fișierul `reverb-online.json`, biserica legată prima). Pentru orice altă biserică
  de pe calculator: `reverbLite(id)` în `src/server.js`, cu fișierul `reverb-online-<id bisericii>.json`. `reverbFor(id)` alege
  legătura bisericii deschise; `/api/reverb` lucrează doar cu ea și întoarce `lite`, `home`, `here` pentru fereastra din Setări.
- Legătura „doar programul” nu primește `settings`, `tracks`, `aiRun`, `hubUrl`; cântările ei sunt `scoped` (`syncSongs` din
  `src/reverb-sync.js`: `songsSent`, `songsSkip`).
- `linkGuard` întreabă când codul e al altei biserici decât cea deschisă sau când biserica din cod e deja legată aici.
- Verificat: `test/legatura-pe-biserica.test.js` (2 teste). Neverificat: serverul adevărat, un telefon adevărat, legarea prin QR
  pentru a doua biserică (doar codul scris), Windows, Mac mini.
- Lipsește: legarea „cu un clic” din rețea (`/api/link/start`) merge tot doar pentru biserica calculatorului.

## 🎨 Planificarea în aspectul „Atelier” (2026-12-22) — verificat în browser pe hub de probă la 1440 px (toate locurile din meniu, zi și noapte, „Ca înainte”, căutarea, fereastră îngustă); NEPUBLICAT; neîncercat pe datele reale

- Ce e: `public/atelier.css` + `public/atelier.js`, clasa `html.at` pusă de `rvLook()` din capul `planning.html`; alegerea „Zi / Noapte /
  Ca înainte” e în bara de sus (`#lookSel`), ținută în `localStorage rv.plan.look`.
- Carcasa (bara din stânga, firul de sus, titlul, antetul programului, căutarea ⌘K) e desenată în `dnavDraw()` (ramura `AT()`) și `atFind()`.
- Verificat: contrastul textelor pe toate cele 14 locuri din meniu (script în pagină, niciun text sub 3,2:1); butoanele din antetul
  programului răspund la clic; „Ca înainte” dă înapoi pagina veche; sub 900 px rămâne aspectul vechi; paginile de lucru se deschid din bară.
- Programul se scrie ca o pagină (`pgRows`, `pgDraft`, `pgKinds`, `pgMore`, `pgTools`, `pgKeep` în `planning.html`): Enter = rând nou,
  „/” = felul, mâner, „···”; rândul gol nu se salvează. Verificat pe hub de probă, inclusiv mutatul cu mouse-ul, noaptea și 1000 px.
- 🪜 Fișa fiecărui pas din drumul uceniciei (22 dec., nepublicat): `plan.stageCards` + `saveStageCard`, sub „Drumul viziunii” în pagini.html și pe scurt în Planificare → Viziune; doar pe acest calculator. Verificat pe hub de probă cu date inventate. Din documentul de viziune mai lipsesc: planul de predicare pe an, calendarul anului bisericesc, cursuri și formare, locul fiecărui om în slujire.
- 🔎 Analiză în pagini (23 dec., publicat în 2026.12.23.2; funcția „pagini” vine tot oprită): în `pagini.js` bara `#selbar` (un text selectat devine sarcină / obiectiv / idee / rând de SWOT, cu `source` = rândul din care a fost luat), „Trimite la departamentul” în fereastra sarcinii și a obiectivului (`dept` merge prin `taskRow` / `goalRow` / `saveOp`), lista „Analiză SWOT și SMART” (`analysis()`), SWOT-ul obiectivului (`swotBox`, `goal.swot` curățat în `saveGoal`). Trecerea automată e pură, în `analyze-core.js`: `goalReview(plan)` (literele SMART lipsă, „n-a trecut prin SWOT”, slăbiciuni / amenințări fără răspuns; ce s-a hotărât stă în `plan.autoDone`, cheile `goal:…`) și `swotHints`. Nu e în lista `AUTOMATIONS` (plan.js nu poate importa din `public/`): e mereu pornită, dar doar propune. Paginile tot nu se sincronizează între calculatoare (vezi mai jos); obiectivele și SWOT-ul, da.
- 📅 Anul pe o pagină (23 dec., publicat în 2026.12.23.2): programarea anului ca în tabelul bisericii, doar în aspectul atelier pe calculator (`Închinare → Anul pe o pagină`). `public/anul.js` desenează grila (o coloană pe duminică, rândurile bisericii), `public/anul-core.js` hotărăște coloanele și ce arată o căsuță (testat: `test/anul.test.js`), `#v-an` + `renderAn` / `anGo` în `planning.html`. În `plan.js`: `yearRowsOf`, `YEAR_KINDS`, operațiile `yearCell` (o căsuță, pe zi, cu `was` pentru doi lideri în aceeași căsuță; `pin` pentru o zi specială) și `yearRows` (rândurile; doar un lider al întregii biserici). Datele stau în `plan.yearGrid[zi][rând]` și `plan.yearRows`: nu pe programe, deci **nu pleacă online** (`shared` din `reverb-sync.js` trimite doar programe, departamente, voluntari). Un rând legat de un post folosește `assign` obișnuit (face programul zilei dacă lipsește). Titlul predicii ajunge în program doar peste o predică fără titlu. `#anLine` pe pagina programului arată ce e scris pentru ziua lui. Tipărire: `#anPrint`, o foaie pe trimestru (neverificată pe hârtie). Copia `plan.js` din funcția online e identică în repo, dar **nepusă pe Supabase** (telefoanele nu au pagina).
- 🔗 Legare simplă (23 dec., publicat în 2026.12.23.2; pe Supabase: migrarea `reverb_hub_code_main`, `reverb-code` v2, `reverb-link` v7; pagina de telefon pe gh-pages 90b4fce, revenire: eticheta `mobil-inainte-de-legare`; încercat pe viu doar până la „aștept acordul”: legarea întreagă cu un telefon adevărat e NEÎNCERCATĂ): un calculator se leagă de biserică cu un QR de pe ecranul lui (`reverb-sync.js` · `pairStart` / `pairStep` / `pairYes`, cod lung de 24 de semne făcut de calculator, întrebat online la 2,5 s; `/api/reverb` cu `pair`, `pairYes`) sau cu un cod de 8 semne făcut de coordonator pe telefon (`reverb-link` · `hubCode`; `apps/web/index.html` · `hubCode`, `hubPair`, `#leaga=`). `codeLink` întreabă întâi a cui e codul (`peek`, nu consumă) și `linkGuard` din `server.js` oprește amestecul a două biserici. Migrarea `20261223120000_reverb_hub_code_main.sql` și funcțiile `reverb-link`, `reverb-code` sunt doar în repo. Ordinea la publicare: migrarea, funcțiile, pagina telefonului, apoi aplicația. Un calculator ține o singură biserică online (biblioteca de cântări și aspectul sunt comune bisericilor de pe același calculator).
- 🧑‍🤝‍🧑 Comunitate (23 dec., aspect aprobat de proprietar, publicat în 2026.12.23.1; verificarea automată a paginilor n-a rulat la publicare, lipsea Playwright: paginile au fost deschise de mână): „Departamente”, „Ucenicie” și grupurile ca fișe și pagini, doar în aspectul atelier pe calculator. `public/comunitate.js` desenează, `public/comunitate-core.js` numără (testat), `#v-com` + `renderCom` / `comGo` în `planning.html`; operațiile și ferestrele sunt cele vechi. Aspect „Automat” (`rvLook`), noapte după `docs/REVERB-DESIGN-PC.md`, peisaj de noapte în `atelier.js`. Verificat pe hub de probă cu date inventate (1440×900, 1280×800, zi și noapte); neverificat pe Windows și pe datele bisericii. Diferențele față de prototip: în ghid.
- 💬 Feedback după program (22 dec., nepublicat, „feedback” oprit): `public/feedback-core.js` (reguli), `feedback.html/js/css`, rutele
  - 22 dec. seara: „Nu e cazul” la fiecare întrebare + formular scurt pentru cei din sală (27 de întrebări). Varianta de pe internet e PUSĂ (22 dec., cu acord): migrarea `reverb_feedback` aplicată, funcția `reverb-feedback` v1 (verify_jwt = false), pagina la app.reverbw.com/feedback/ (gh-pages 6673883). Runda „Concertul de colinde” e deschisă până pe 5 ian. 2027. Neîncercat: pagina liderilor cu un cont adevărat. Cerut și un feedback scurt în aplicația de pe telefon după fiecare program (starea oamenilor, inima, impresii, calitate): propunere de întrebări trimisă, aspectul vine de la Chat.
  - 22 dec. seara: șase perspective, 49 de întrebări, notiță la fiecare, „Sugestii de întrebări” (se văd imediat), un singur formular (și „Buget și decizii”, 55 de întrebări), formular de probă `/feedback.html?proba` + `apps/web/proba-feedback/`, pus pe app.reverbw.com/proba-feedback/ (gh-pages 0addc7f, apoi 6673883 = 1ab4798 + doar acest folder; restul aplicației de telefon neschimbat). Verificat în browser la 390 px; neîncercat pe un telefon real.
  `/api/program-feedback` (lideri) și `/api/program-feedback/form|answer` (cu cheia rundei, fără PIN), fișierul `feedback.json` din
  DATA_DIR. Doar în rețeaua bisericii; partea online (Supabase) și invitații nu sunt făcute. Verificat pe hub de probă.
  Ciorne pentru partea online, NEAPLICATE (așteaptă acordul proprietarului): `supabase/ciorne/feedback.sql` (două tabele fără
  politici, doar service_role), `feedback-functie.ts` (ar fi `reverb-feedback`), `test-feedback.sql`. SQL-ul a fost încercat doar pe
  un PostgreSQL local gol; funcția nu a fost rulată deloc.
- 🛤 Paginile de lucru, idee → obiectiv → viziune (22 dec., nepublicat, „pagini” oprit): „Fă un obiectiv” pe o idee / un feedback,
  `source` păstrat pe rândul din pagină (`cleanRows`), pașii drumului și SMART în fereastra obiectivului, „Drumul viziunii” în lista
  „Obiective” (`bornOf`, `originOf`, `roadOf` în `pagini-core.js`). Verificat pe hub de probă; neverificat pe datele reale.
- Neverificat: datele reale; toate ferestrele (am văzut „Voluntar nou” și „Viziune și logo”); tipărirea; ecranul din sală; căutarea unei
  cântări pe internet din rândul nou; două calculatoare care scriu deodată în același program. La 1000 px lățime bara de sus e înghesuită.
- Ce urmează, dacă proprietarul vrea: aceeași bară (cu locurile Planificării) și în `/pagini.html`; documentul lui de viziune („Plan de
  implementare a uceniciei”, 25 de pagini) pus ca pagină de lucru și legat de „Drumul uceniciei”.

## 📄 Paginile de lucru ale liderilor (2026-12-22) — verificat în browser pe hub de probă (scris, Enter, „/”, mutat, transformat, șters + Anulează, listele, calendarul, căutarea; operatorul nu le vede); publicat în hub 2026.12.22.3 (22 dec.), funcția `pagini` rămâne oprită până o pornește biserica; neîncercat pe datele reale

- Aspectul și interacțiunea sunt cele din prototipul proprietarului („Reverb · Planificare”, făcut cu ChatGPT); el a ales aspectul
  deschis pentru zona de viziune (22 dec.). Nu se realiniază la tema închisă.
- Pagina: `apps/local-hub/public/pagini.html` + `pagini.css` + `pagini.js` + `pagini-core.js`; date: `plan.pages` (operațiile
  `savePage`, `pageItems`, `pageLine`, `deletePage`, `restorePage`). Rândurile „Sarcină / Obiectiv / Eveniment” sunt chiar
  `plan.tasks` / `plan.goals` / `plan.meetings`.
- Doar lideri (GET fără `pages` pentru operator; 403 la scriere). Paginile NU merg în Reverb online (nu sunt în `LEAD_KEYS`):
  de pus doar împreună cu o pază pentru calculatoarele cu versiune veche, altfel se pot șterge la sincronizare.
- Neîncercat: tragerea cu mouse-ul a mânerului (mutarea e verificată prin „Mai sus / Mai jos”), tipărirea pe hârtie, două
  calculatoare care scriu deodată în aceeași pagină, date reale ale bisericii.
- Urmează (la cererea proprietarului, în ordinea lui): documentul cu viziunea bisericii → paginile de viziune; SWOT / SMART ca
  blocuri; fișiere și linkuri; idee → obiectiv → viziune; feedbackul de după program, strâns de pe telefon.

## 📱 Programul pe telefon (Reverb Mobil v3, 2026-12-22) — verificat în browser cu date false la 320, 390 și 430 px, ca lider și ca membru; publicat pe gh-pages 1ab4798 (22 dec.); neîncercat pe un iPhone real și cu un cont real
- Sursa: pachetul proprietarului `Reverb-Mobil-v3-Publicare.zip` (`baza/01-interfata.patch` aplicat întreg; din
  `baza/02-logica.patch` doar partea din `plan.js`; `mobil/module/dictate.js` rescris ca `apps/web/dictate.js`).
- `apps/web/index.html`: `frontProgram` (lista), `expandLyrics`, `chooseKey`, `addDirect`, `momentForm`, `momentMenu`,
  `moveMoment`, `saveDirect` (cu „Anulează”), `revealAction` (glisare), `generalPreview` (în `runsheet.js`, ambele copii).
- `plan.js` (cele 3 copii, identice): `setItems` păstrează `incoming` după id și primește un link nou doar din locul de
  fișiere al bisericii. Telefoanele scriu planul cu copia lor (`apps/web/core/plan.js`), deci repararea merge de la
  publicarea pe telefon; calculatorul o primește la următoarea versiune de calculator; funcția `reverb-plan` de pe Supabase
  NU a fost repusă (se folosește doar cu `rv.planFn=1`).
- Ascunse, nu simulate: `LIVE_CURSOR=false` („Urmărește live”: `supabase/ciorne/live-cursor.sql` +
  `live-cursor-calculator-si-functie.patch`, neaplicate; atinge `broadcast()` din server.js, deci cere acord separat),
  `MOMENT_FILES=false` (fișier pe orice moment: linkul e public și calculatorul nu-l aduce încă pentru alte momente).
- Neintegrate din pachet (erau simulări): pagina Live cu „Preia controlul”, mixerul de repetiție (`rehearse.js`), bara de
  jos cu doar trei file, conținutul pe secțiuni al unui moment (`parts`: cere `cleanItems` nou și pe calculator).
- De știut: lista nu mai arată indicațiile tehnice sub momente (rămân în PDF „Complet” și la „Editează detaliile”).
- Revenire: eticheta git `mobil-inainte-de-v3` ține versiunea de telefon de dinainte (gh-pages 6d16600).
- Test: `mobil-program.test.js`.

## 🛤 B8 · Drumul omului nou și 📊 B9 · cifrele care se numără singure (2026-12-22) — verificat în browser pe hub de probă (drumul, fișa omului, rândul 📊); publicat în hub 2026.12.22.2 (funcția „Toți oamenii” rămâne oprită până o pornește biserica)
- `public/people-core.js` (pur: `MARKS`, `cleanMarks`, `moveStage`, `roadBoard`, `churchNumbers`, `indicatorNow`, `numbersLine`).
- `src/contacts.js`: câmpurile `stage`, `road`, `marks` pe om (și în `prefs` pentru cei din echipe); se schimbă doar prin
  operația `pref` (`stage`, `marks`), ca urma drumului să rămână. Etapele vin din `stagesOf(plan)` (`analyze-core.js`).
- `planning.html`: `roadPpl`, `pplNumbers`, `#bRoadPpl`, `#pplNums`, fișa omului (`#ppS`, `#ppO`, `data-mk`), „Acum” în
  „Ce măsurăm”. Test: `people-core.test.js`.
- Neverificat: „Acum” sub un indicator pe ecran (hubul de probă nu are un plan anual cu indicatori; regula e în test);
  câmpurile noi între două calculatoare ale coordonatorilor (merg prin aceeași îmbinare ca restul listei).

## 📥 B7a · Oamenii intră ușor (2026-12-22) — verificat în browser pe hub de probă (listă lipită cu coloane, dubluri, salvare); publicat în hub 2026.12.22.2
- `public/people-import.js` (pur: `readText`, `readRows`, `readDocx`, `xlsxRows`, `parseCsv`, `guessColumns`, `tableToPeople`,
  `markSame`, `pcoPeople`, `peopleCsv`; `parseList` și `cleanPhone` s-au mutat aici din `src/contacts.js`, care le dă mai departe).
- `src/contacts.js`: operația `addPeople` (lista verificată; aceeași regulă `markSame` ca pe ecran). `src/pco.js`:
  `fetchPeople`; `GET /api/contacts/pco` (lider, niciodată prin ușă; nu salvează nimic). Asistentul: `add_guests` cu `members`.
- `planning.html`: `importPpl`, `reviewPpl`, `exportPpl` (butoanele `#bImpPpl`, `#bCsvPpl`), `paiPhotoNote`. Test: `people-import.test.js`.
- Neverificat: un cont Planning Center real (People), fișiere reale scoase din Breeze / ChurchSuite / ChurchTrac (capetele
  de coloană sunt cele cunoscute; omul le poate schimba pe ecran), un .xlsx făcut de Excel (testat cu XML scris de mână),
  asistentul cu voce și poză.

## 🚪 Administratorul închide / redeschide o biserică (2026-12-29) — PE SUPABASE (migrările `reverb_church_close` + `reverb_church_guard_fix`, `reverb-open` v2); butoanele din pagina de telefon NEPUBLICATE
- `closeChurch` / `reopenChurch` în `supabase/functions/_shared/openserver.js`; butoanele în `apps/web/index.html` (`[data-adm-close]`, `[data-adm-reopen]`, `openFn`).
- Verificat: `test/openserver.test.js` (16 teste) și în browser pe 375 px, cu un fals care rulează regulile adevărate: nume greșit → refuz;
  închidere → doar biserica aleasă e oprită; redeschidere → totul la loc.
- Pe Supabase adevărat: refuzul pentru ne-administratori și paza `churches_marks_guard` (reparată cu `20261229213000_reverb_church_guard_fix.sql`: prima
  formă refuza orice schimbare de rând făcută de o funcție de server) sunt verificate. NEVERIFICAT: o închidere / redeschidere adevărată, cu intrarea administratorului.
- Lecție: o pază (trigger) pe un tabel scris și de funcțiile de server se încearcă și cu rolul `service_role`, nu doar cu un om intrat.

## 🏠 Biserica se deschide singură, de pe calculatorul ei (2026-12-29) — PE SUPABASE (migrarea `reverb_self_open` + `reverb-open` v1, 29 dec.); calculatorul și pagina de telefon NEPUBLICATE
- Reguli: `supabase/functions/_shared/openserver.js` (`openChurch`, `adminLink`, `OPEN_LIMITS`); funcția `supabase/functions/reverb-open/index.ts`;
  calculator: `reverb-sync.js` (`openChurch`, `adminLink`, `status().self`), `server.js` `/api/reverb` (`open`, `adminLink`),
  `control.html` (`openChurchOnline`, `showAdminQr`, `adminQrAgain`, butonul `#rvOpen`); lista administratorului în `apps/web/index.html` (`adminBox`).
- Verificat: `test/openserver.test.js` (11 teste; toată suita 793/793); în browser, pe un hub de probă cu date goale (port 4612) și
  un „Reverb online” fals în memorie care rulează regulile adevărate: deschidere din buton → cod QR → stare „legat”, programul urcat,
  cheia în fișierul 0600, linkul de coordonator în niciun fișier și în niciun jurnal; cod nou cu „telefon pierdut” → cel vechi oprit;
  lista administratorului pe 375 px cu biserici inventate. Coloanele și `reverb_kill_sessions(uid)` verificate pe baza reală (doar citire).
- Verificat pe Supabase adevărat (29 dec., hub de probă pe portul 4613): deschidere, `redeem` cu primul cod, cod nou cu „telefon pierdut”
  (cel vechi → 404, același cont), sincronizare, numărare cu amprenta conexiunii. A rămas în bază biserica „Probă Reverb (de șters)”.
- NEVERIFICAT: scanarea codului QR cu un telefon adevărat (camera); limita de 3 pe zi pe Supabase adevărat (doar în teste).
- Știut: proprietarul nu poate încă închide o biserică din aplicație; o biserică deschisă singură n-are rețea (`network_id` gol).

## ⛪ Biserică nouă din Reverb online (2026-12-22) — verificat în browser cu date false (`fakeweb`, fără server); publicat pe gh-pages 6d16600 (22 dec.), neîncercat cu contul real al administratorului
- `apps/web/index.html`: `#admBox` (doar dacă omul e în `reverb_admins`), `adminBox()`, `admLink()`. Folosește ce exista:
  politica `churches_admin` (insert) și `reverb-link` → `create` (canManage acceptă administratorul). Nicio migrare, nicio funcție nouă.
- Neverificat cu contul real al proprietarului (nu am sesiunea lui). `Reverb.dmg` (2026.12.16.2, fără cântări, verificat:
  fără bibliotecă, fără chei, semnătură ad hoc validă) e urcat ca release `mac-2026.12.16.2` (22 dec., cu acordul proprietarului).

## 📋 Desfășurătorul curat (2026-12-22) — verificat în browser: pagina de tipărit pe hub de probă, PDF-ul telefonului desenat cu un program de 46 de momente; publicat 22 dec. (hub 2026.12.22.1 + gh-pages)
- `public/runsheet.js` (`runSheet`, `runSheetHtml`, `RUNSHEET_CSS`), copie în `apps/web/core/runsheet.js`; test `runsheet.test.js`.
- Folosit de `print.html` (calculator), de `programPdf` și de `serviceCard` din `apps/web/index.html` (telefon).
- Neverificat: pe telefon cu un cont real (butonul „Editează”, alegerea PDF-ului și trimiterea pe WhatsApp); desenul PDF-ului
  și lista au fost verificate în afara aplicației logate. Neatinse: `regie.html` (desfășurătorul live al scenei) și `live.html`.

## 📖 Ghidul complet (2026-12-22) — verificat în browser pe hub de probă (calculator) și pe ecran de telefon; publicat 22 dec. (hub 2026.12.22.1 + gh-pages)
- Cartea: `public/guide-book-data.js` (9 capitole, 44 de secțiuni) + liniile din `manual.js` (câmpul `z`), desenată de
  `public/guide-book.js` (`RvBook.open` / `RvBook.mount`). Aceleași trei fișiere, copiate, în `apps/web/` și `apps/web/core/`.
- Calculator: Ajutor → Ghidul complet (`rvBook()`), tururi `proiectie` și `lumini` noi. Planificare: butonul „Ghid”.
  Telefon: „Ghid” = ghidul complet + tur pe fiecare filă. Public: `apps/web/ghid.html` (legat din `descarca.html`).
- Verificat: toate capitolele, căutarea, „Arată-mi în aplicație” (Biblia, Click, o setare), tururile Proiecție și Lumini,
  lățime de telefon fără ieșire din ecran. Tururile de pe telefon: verificate pe pagina fără cont (pașii fără date sunt
  săriți); neverificate cu un cont real de membru / lider.
- De știut (22 dec.): `Reverb.dmg` e urcat ca release pe GitHub (`mac-2026.12.16.2`); app.reverbw.com/descarca.html arată butonul
  „Descarcă pentru Mac” (verificat). Neverificat: instalarea pe un Mac curat. Când se schimbă mult aplicația, se urcă un dmg nou.

## 🎹 Ableton: primul / ultimul slide (2026-12-18) — simulat în node; neverificat cu Ableton pe rețea
- `ABL.slides` (bifa `#ablSlides`, ținută în `localStorage.ablOut`): `ablState` → `ablSlides`. Slide 0 (nu pre) → `loc` +
  `play`; ultimul slide din ≥2 → `ablCmd('stop')`, care retrimite și locatorul. Prima stare după pornire nu trimite nimic.

## 🎹 Ableton: Stop + locatorul momentului (2026-12-18) — neverificat cu Ableton cântând
- `ablCmd('stop'|'pause')` trimite Stop, apoi după 120 ms nota locatorului momentului curent (dacă e legat). Motiv: setul
  de backup se oprește singur la finalul fiecărui moment (track „⏹ Auto-stop” + dispozitivul Max „Reverb Auto-stop”),
  iar un al doilea Stop în Ableton duce la 1.1.1.

## 🎧 In-ear mono = linia de click (2026-12-18) — test + randare offline în browser (sala m2 / in-ear m1); neverificat pe placa de la biserică
- `groupDef(p, g)` în `public/audio-routes.js`: cu in-ear pe `m#` (o ieșire mono, nepliată), Trupa și Voci au implicit `sala`;
  altfel `GROUPS[g].def`. Folosit de `routeOf` și de selectul grupurilor din Rutare (control.html). Alegerile salvate câștigă.

## Structura: trei uși
La pornire alegi: **Planificare** (planning.html), **Proiectez** (control.html?mode=proiectez) sau
**MD&TRACK** (control.html?mode=cant). Mai există „Toate funcțiile” (mode=complet).
Asistentul ✦ e mereu în bara de sus, în toate zonele.

## ▶ Primul slide pornește track-ul (2026-12-18) — testat pe hub de probă în browser (2 cântări, slide de pe alt client); neverificat pe Mac mini
- În MD&TRACK → ⋯ (Secțiunile cântării): bifa „Primul slide pornește track-ul” (`#slidePlay`, `prefs.slidePlay`, implicit da).
- `slidePlayCheck()` în control.html, chemat din `render()`: la trecerea pe slide 0 (nu slide-ul gol) al unei cântări cu
  stem-uri, doar pe calculatorul cu zona MD (`mdOn()`), nu în modul program (`ptlRun`), nu cu Ableton pornit (`ABL.on`), nu la „Le pun eu” / înregistrare ghid.
  Oprește cântarea de dinainte (❚❚), încarcă cântarea (`ptlLoad` + așteaptă `mtLoading` din `syncTracks`), `seek(0)` și ▶.
  Slide-urile puse de track-uri (`followCues` → `spOwnGo`) nu pornesc nimic. Finalul: `mt.onEnd` oprește (neschimbat).

## 👥 Telefon: Oameni și roluri la vedere (2026-12-18, publicat pe gh-pages doar acest pas) — verificat pe ecran de telefon cu date false
- `drawAzi`: `pb.hidden = !G.coord` (fila rămâne în bara de jos și pentru lideri-coordonatori); `#aziPeople` primul în `#vAzi`.
  Pe gh-pages s-a pus doar această schimbare peste ce era (B1–B7 de pe master rămân nepublicate, cum au fost lăsate).

## ✍️ Editorul de slide ca în Canva, pasul 1 (2026-12-18) — testat pe hub de probă în browser; neverificat pe Mac mini
- Straturi text cu `rich: [{t, f, s, c, w, i, u, ls}]` (s = × mărimea casetei, ls în em), `rot` (grade) și `ls` pe strat.
  `text` ține mereu cuvintele simple. Fără `rich` = ca înainte. Serverul: `cleanRuns` (chei știute, intervale, max 2000 litere).
- Dublu-clic (sau două apăsări) pe un strat text = `typeIn` (contenteditable plaintext-only); selecția → `selRange` →
  `styleText` (pe litere) sau pe toată caseta. Bara `#pvTb` (`buildToolbar`, `toolbarSync`), își păstrează locul ascunsă.
  `paintRuns` nu reface elementele dacă literele sunt aceleași (altfel clicul se pierdea).
- Rigle: `#pvRs` (benzile de sus / stânga) → `LE.dragGuide`; linii în `localStorage.rvGuides`; `snapMove` (straturi + caseta
  versurilor + linii) folosit și de `#pvBox`. Previzualizare = sală: `pvFit` (ca `fit()` din main.html), margini `mask` în `#pvMask`
  și caseta strânsă între ele ca în `style()`.
- Rămas (pasul 2): stil pe litere și în **versuri** (nu doar în straturi), selecție multiplă și grupare, aliniere între casete
  (distribuie egal), umbră / contur / strălucire pe litere, imagini cu formă (mască), copiere stil (pensula).

## ▶🪟 Link pe ecrane: YouTube și ferestre (2026.12.12.1) — teste + Playwright pentru YouTube; captura de fereastră NEVERIFICATĂ pe Mac
- Slide-uri `yt:<id>` și `win:<window:…>|<nume>` într-un moment media (`mediaSlides`, `WEB_SLIDE`, `webSlide` în server.js;
  plan.js le păstrează). `slidesFor` dă `{ image: /api/yt/thumb/<id>, yt }` sau `{ image: svg, win: { id, name } }`.
- `/api/yt/info` (PIN: id + titlu prin oEmbed), `/api/yt/thumb/<id>` (poza, ținută în cache/yt; fără internet un SVG),
  `/api/windows` (PIN: ferestrele cu poze, din `desktopCapturer` al aplicației Electron; `perm` = permisiunea macOS),
  `/api/windows/resolve?w=` (id-ul de acum, după id sau nume).
- client.js: `ytFrame`/`ytSync` (iframe youtube-nocookie + postMessage pe ceasul `live.video`), `winVideo` (getUserMedia
  chromeMediaSource desktop), `stopStream`, `isPreviewFrame` (în previzualizări doar poza). main.html `showPic(…, slide)`;
  stage.html `.ytbox` și stagelayout `.sl-full` = YouTube fără sunet. control.html: butonul `#bLink` → `#webModal`;
  playerul `#vidCtl` știe și `yt:` (durata dintr-un iframe ascuns `#ytDur`).
- Linkul fix: `apps/web/telecomanda/index.html` (hub_url din `churches`, trimis de hub prin reverb-sync `hello`).

## ⏯ Playerul video și slide-ul dublat editat singur (2026.12.11.14) — verificat cu Playwright (sală + scenă) și teste
- `live.video` = { base, since, paused, muted, cmd, at }: un ceas pe hub. Comenzi `video`: play / pause / toggle / restart /
  seek { t | by }. `go` pe un alt film pornește ceasul de la 0. `videoPos` + `syncVideo` în client.js (sare dacă diferența
  e > 0,6 s); main.html, stage.html (#now, .sl-full) le folosesc; pe scenă filmul nu mai are `loop` și nu se reconstruiește.
- control.html `#vidCtl`: ↶10, ▶/⏸, 10↷, ⏮, bara `#vidSeek`, `#vidTime`, sunet; apare și pentru un video ales (`vidPicked`).
- Slide dublat: `editSlide` scrie în `it.slideText[n]` (în tonul original) când secțiunea apare de >1 ori în aranjament
  sau slide-ul are deja text propriu; `slidesFor` și `slidesOf` (control) îl aplică, transpus. Se mută cu slide-urile
  (shiftSlides / move), trece prin plan.js. Editorul arată `#edOrder` „În program se cântă” (`drawOrder`).

## 🪄 Îngrijitorul bibliotecii (`careRun` în server.js) — verificat local (ton, listă, aplicare); acordurile de pe net neverificate
- Rulează la 4 min după pornire, la 6 h și la 30 s după `saveSong` / POST /api/songs fără acorduri; nu cât e ceva în sală.
- Singur: `prepLibrary`, ton gol ← `detectKey`, acorduri pe cântările din ultimele 2 zile (`careUndo`). În `db.care.items`
  (Aplică / Lasă → `song.careNo`): `chords`, `spread`, `key` (major/minor greșit), `dup`. Mesaje WS: care, careList,
  careApply, careDismiss, careNow, careUndo. Unelte → „🪄 Biblioteca se îngrijește singură”.

## 🧭 Ghidul aplicației (`public/tour.js`, copiat în `apps/web/tour.js`) — verificat cu Playwright (calculator + telefon)
- `RvTour.start({welcome, steps, key})`: ecran de bun venit (ideea + 4 zone, „Arată-mi unde e totul” / „Sar peste”),
  apoi pași cu evidențiere; pașii al căror loc nu se vede sunt săriți. `RvTour.done/forget(key)`.
- Calculator: `rvGuide` la sfârșitul control.html; Ajutor → 🧭 Ghidul aplicației; singur doar dacă lista și planul sunt goale.
- Din 2026.12.8.6: Ajutor → Ghidul deschide `rvGuideMenu` (alegere de tururi); `rvTours` = general, ecrane, md, biblioteca, share (`rvShareGuide`, buton spre `rvOpenShare`). tour.js: `welcome.choices`, `before()` pe pas (deschide zona), pașii fără loc vizibil se sar la mers. Verificat cu Playwright.
- Telefon: `rvGuide` în apps/web/index.html, butonul „Ghid” sus; singur la prima intrare (`rv.tour.phone`).
  Pornește de pe Planificare. Test: `tools/reverb-online-fals/run.cjs` (capturi `9-ghid-*`).

## ↺ Încă o dată (`public/md-again.js`, 2026-12-22) — teste + hub de probă; neverificat pe placă
- MD&TRACK → **↺ +1** (bara de sus, fila Secțiuni, clic dreapta pe secțiune, telefon, MIDI, vocea „încă o dată”): la
  finalul secțiunii track-urile se întorc la începutul ei, de câte ori ai apăsat, apoi merg mai departe. Clic dreapta =
  una mai puțin. Se anulează la orice mutare în afara secțiunii, la altă cântare sau la 🔁 Buclă. Nu schimbă piesa.
- Motorul nou: `jumpAt(sfârșit, început)` în worklet. Motorul vechi: din `mt.onTime`, cu `seekSmooth`.

## 🎹 Reverb conduce Ableton (`public/ableton-out.js`, 2026-12-17) — teste + hub de probă; neverificat cu Ableton
- Calculatorul cu Ableton (zona MD&TRACK): MD&TRACK → „Ableton” → Pornit, ieșirea MIDI (IAC / Network), „Citește setul Ableton
  (.als)”. Momentul din program → nota locatorului (0–99), ▶ = 120, ⏹ = 121, canalul 16. În Ableton: MIDI Map o singură dată.
- Programul de concert: cele 22 de momente cu locator se leagă singure de setul „Concert colinde 2026 - Backup.als”.
- Pedala MIDI (rezervă): se leagă direct în Ableton (MIDI Map), fără Reverb.

## 🎚 R4: MD&TRACK pe cântare sincronizat între calculatoare (`src/tracksync.js`, 2026-12-09) — verificat local; online nepublicat
- Document al bisericii `{ songId: { stems:[{id:fișier, name, vol, muted, pan, env, src, clips}], track, cues, cueOrder,
  guide, trackBpm, beatOffset, trackMap, trackBeats, trackKey } }`, `mergeDoc` pe chei (track-urile pe id = fișier), în
  `syncTracks()` din reverb-sync.js (acțiunile `tracksPull/tracksPush`, tabelul `church_tracks`, la fel ca `church_settings`).
- Ce nu se poate aplica acum (track-urile merg — `mdPlaying()`, sala folosită în ultimele 3 min, WAV lipsă, cântarea nu
  e încă aici) stă în `db.tracksPending` și contează deja ca luat (`tracksDoc` îl suprapune), deci nu se trimite înapoi
  vechiul. `tracks.settle()` îl reîncearcă la fiecare rundă (și fără internet). O schimbare făcută aici după aceea câștigă.
- WAV-urile lipsă: `tracksFetch()` le ia de la `/media/<fișier>` al unui Reverb văzut acum în rețea (după runda de sync și
  când apare un calculator); `tracksAway` pe momentul din setlist = câte lipsesc. Fără buclă nouă.
- Verificat: 9 teste noi + `npm test` (450, verde); două huburi de test (4623 / 4624, DATA_DIR temporar, `DISCOVERY_PORT` separat
  ca să nu le vadă hubul real): B a adus singur cele 2 WAV-uri de la A și a pus track-urile, marcajele cu lock/fix, ordinea,
  tempo-ul; versurile neatinse; backup făcut.
- Online (verificat 2026-12-10, doar citit): tabelul `church_tracks` e aplicat (migrarea `reverb_church_tracks`) și
  `reverb-hub` v12 are `tracksPull/tracksPush`. **Neverificat:** proba cu laptopul + Mac mini prin Reverb online real.
- Reparat 2026-12-17 (hubul real, „Lumina să o urmezi” și-a pierdut track-urile după saveSong): `tracksDoc` nu mai
  sare peste ce așteaptă (`tracksPending`) când `updatedAt` e mai nou (versurile, și când vin prin sincronizarea de
  cântări); acum doar dacă MD&TRACK s-a schimbat aici (`was`; pentru așteptări vechi fără `was`, `mdAt`). Înainte, un
  calculator fără WAV-uri trimitea cântarea ca scoasă și `mergeTracks` („scoasă acolo, neschimbată aici”) o scotea
  peste tot. `stampTracks` pune `mdAt` și când track-urile sunt scoase aici. 2 teste noi (pe codul vechi cad).
- Reparat 2026-12-16 (găsit pe hubul real, 2026.12.14.1): `eqv` din reverb-sync.js și `eq` din tracksync.js compară acum
  fără ordinea cheilor (jsonb le reordonează; înainte cloud ≠ bază mereu ⇒ push la fiecare rundă, R2 inclus, și un stem
  șters părea „schimbat acolo” ⇒ revenea). `mergeTracks` (opțiunea `tracks.merge`): un stem scos pe o parte rămâne scos;
  fără bază pentru o cântare câștigă intrarea cu `at` mai mare (`at` = max(`mdAt`, `updatedAt`); `stampTracks` pune `mdAt`
  când vede o schimbare locală, după amprentele din `db.tracksSeen`). `applyEntry` nu mai atinge `updatedAt`, iar
  `stemOf` curăță la fel în ambele sensuri (nume ≤ 30, vol, pan). Pending-ul ține `was` și nu mai ascunde o schimbare făcută
  aici între timp (setStems nu schimbă `updatedAt`). 7 teste noi; fără reparație, cele 3 pentru ordinea cheilor cad.
  `hub.test.js` „ready themes” expiră și pe master (problemă veche, nu de la asta).
- R4b (2026-12-10) rutarea audio: `src/routesync.js` (`cleanRoutes`, `putRoute`; cheia = `AR.presetKey`, fără
  'implicit', cel mult 30 de plăci). Pagina trimite `saveRoutes` la fiecare schimbare (`pushRoutes`, după 600 ms); hubul
  ține `db.audioRoutes`, îl dă în snapshot și în `settings.get/apply` (R2, `church_settings`, deja publicat). Pagina ia
  presetul plăcii ei din `S.audioRoutes` (`routesFromHub`) doar când nu cântă nimic (altfel la ⏹, din `setPlay`); dacă
  biserica nu are încă presetul plăcii, îl urcă pe al ei. Ce se șterge de un hub vechi nu șterge localStorage-ul paginii,
  care îl urcă din nou.
  Verificat: 4 teste noi + `npm test` (460, verde); două huburi de test (4631 / 4633; hubul ocupă și PORT+1, deci nu
  4623/4624): pagina a urcat presetul plăcii, nu și pe cel implicit; pagina B a luat presetul venit pentru aceeași placă,
  a arătat „Biserica mai are rutare pentru: placa „focusrite 4i4””, iar o schimbare de grup a ajuns în hub.
  **Neverificat:** drumul prin Reverb online între două calculatoare reale (e același drum ca R2) și așteptarea până la ⏹
  cu track-uri care chiar cântă. Atenție: un hub fără R4b care sincronizează aspectul șterge `audioRoutes` din documentul
  online; paginile cu R4b îl urcă din nou la deschidere.

## 🖥 Zonele calculatoarelor (`src/zones.js`, `public/zones.js`, `test/zones.test.js`; ghidul: docs/ZONE.md; Pasul 2++ în PLAN)
- Z1–Z5 gata (2026-12-22); Z4 publicat în 2026.12.2.23. **Neîncercat pe Mac mini + MacBook împreună** (lista de probă în docs/ZONE.md).
- Z1 (2026-12-02): în 🖥 (Mai multe calculatoare) fiecare calculator își bifează zonele: Planificare, Proiecție,
  MD&TRACK, Lumini, plus „poate duce ca rezervă”. Se țin minte în `Documents/Betleem/zone.json` (nu în settings.json, pe
  care îl rescrie Electron). Implicit: toate zonele (ca înainte). `/api/zones` (citire de oriunde, scriere doar de pe acel
  calculator, din pagini din rețeaua bisericii); bătaia UDP duce zonele, RAM-ul și nucleele. Tabelul arată toate
  calculatoarele (online / offline o oră), zonele lor și ce zonă nu are nimeni.
- Z2 (2026-12-02): ușile „Ce faci astăzi?” arată doar zonele calculatorului (+ 💡 Lumini → panoul de lumini); cu o
  singură zonă intră direct. Track-urile cântării curente se încarcă doar pe calculatorul cu MD&TRACK (sau după ce deschizi
  MD&TRACK de mână, cu avertisment); ecranele se deschid singure doar cu Proiecție. Zonele se citesc de la hub-ul
  calculatorului din fața ta (și când pagina vine de la alt calculator), în cel mult 1,5 s; fără răspuns = toate.
  Verificat pe hub de test, și cu pagina deschisă ca de pe alt calculator (adresă diferită). Neverificat pe două calculatoare reale.
- Z3 (2026-12-02): paginile spun hub-ului pe ce calculator sunt și ce zone are (`iam`); comenzile MD&TRACK (telefonul,
  Asistentul) merg doar la calculatorul cu zona; fără el, la cel care „poate duce”, altfel aici, unde motorul pornește singur,
  cu avertisment „⚠ Niciun calculator cu MD&TRACK nu e conectat…”. `src/zones.js` (pickTargets, cleanIam, mergeConnected),
  `zoneSend()` în server.js. Verificat pe hub de test cu pagina în browser + un „MacBook” și un telefon simulați.
- Z4 (2026-12-02, publicat în 2026.12.2.23): în 🖥 „Ce poate duce acest calculator” (monitoare, RAM, ieșiri audio, AI
  local) cu „Bifează propunerea”; „AI-ul local al Asistentului rulează pe …” + „Verifică” (`/api/zones/ollama`).
  Monitoarele se văd doar în aplicația Reverb (în browser apare „?”). Verificat pe hub de test: Ollama de pe MacBook
  răspunde; cel de pe Mac mini nu (nu e deschis pentru rețea).
- Tema vizuală a concertului „Lumina a coborât în lume” (5 dec.; **direcția aprobată de proprietar; în aplicație încă
  nimic pe ecrane**): 11 tablouri pentru trei ecrane, acum și ca **bucle video** de 10 s fără cusătură („Lumina NN
  <Nume> - centru / stanga / dreapta.mp4”, 33 de fișiere, puse în `Documents/Betleem/media` pe Mac mini, 1080p urcat din
  720p); scena cu catifea burgund și voal alb; planul de lumini pe instalația reală (docs/LUMINI-CONCERT.md, Bank 3–5,
  neprogramat pe pupitru); textul animat (etapa K1 din docs/PLAN.md, Pasul 6+). Pagina: artefactul „Lumina a coborât în
  lume”. Uneltele: `tools/lumina-concert/` (vezi `CITESTE.md`).
- 🖥 Laterale (2026-12-07): `cleanScreen` are `kind: 'side'` (show.text=false). `openExtra(sid)` în server.js deschide `ecran.html?s=<id>&ecran` într-un BrowserWindow propriu (`_extra`), pe monitorul din `db.screenOn[sid]` (după nume, ca AirPlay să revină); POST `/api/displays {extra, id|'off'}`; butonul 🖥 în lista de ecrane (doar în aplicație). NEVERIFICAT pe AirPlay.
- ✨ Fundal viu (2026-12-07): `public/viu.js` (WebGL2, un shader „Lumină divină”, buclă 15 s; `mount`/`snapshot`/`cleanPreset`/`loadPreset`). Presetul = fișier `.viu` (JSON ≤16 KB) în media; upload-ul setează `live.viuRev`, iar main.html face `_viuReload`. Două presete vin în `backgrounds/` (miscare-lumina-divina*.viu). Studio: `#stuModal` în control.html (`openStudio`, butonul `bStudio`, ✎ pe dala .viu). 4K live costă 38 ms/cadru pe M1 Pro, de aceea „Automat” scade mărimea. Neîncercat pe Mac mini și pe proiectorul Epson.
- ✨ Fundaluri vii, 6 scene (2026-12-07, 2026.12.7.15): `viu.js` are câte un shader pe scenă (`HEAD` + `SCENES[kind]` + `POST`, `shaderOf(kind)`, un program pe fiecare scenă păstrat în `gl._viuProgs`). „Momentul” e `uEnergy`: vine din `sectionEnergy(eticheta slide-ului)` când `sections` e pornit, altfel din `moment`. Barele LED: `stageOf(S)` caută aceleași legături ca luminile (slideLights → song.lights[secțiune] → it.light → `live.light` apăsat de mână), iar `ledAt` dă culoarea și pulsul (lightlane.js). main.html cheamă `_viu.live(S)`. Presetele v1 păstrează `sections:false`. Un cadru 4K costă 4–10 ms pe M1 Pro (Sărbătoarea e cea mai grea). Pulsul fundalului nu e legat de timpul track-urilor (mdState ajunge doar la operatori).
- 🕯 Fereastra + Lumânarea (2026-12-07, 2026.12.7.19): `KINDS.fereastra` și `KINDS.lumanare`. Momentul vine din eticheta slide-ului și la momentele care nu sunt cântări (`texts[].label`: „Liniște” = 0.1, „Lumina” = 1). Fără etichetă, `energy` e `null`, deci rămâne `moment`-ul presetului. De la 2026.12.7.20, la momentele care nu sunt cântări contează doar cuvintele de cotitură (`turnEnergy`), iar `stageOf` caută înapoi ultima cotitură. Un nume sau „FINAL” pe slide nu mai schimbă nimic. Programul concertului de pe MacBook are fundaluri vii pe momentele fără SFL (copia: `Documents/Betleem/copie-fundaluri-inainte-de-intrupare-2026-12-07.json`).
- ✨ Editorul de slide (2026-12-07): `pvKin()` în `control.html` desenează stilul `kin:…` cu `K.styled($('pvKin'))` peste previzualizare (font = mărimea × 1,35 cqh, ca sala); `.pv.kinon` ascunde textul simplu până dai clic în el.
- ⏭ Continuitate (2026-12-07): în `control.html` `renderSlides` adaugă după ultimul slide „Urmează” cu slide-urile momentului următor (`.nextup`, clic = `go` pe el); `sel` urmează `live.item` când ecranul trece mai departe. În `server.js` `next`: piesă → piesă sare peste slide-ul gol (`live.pre`). Test în hub.test.js.
- ✨ Stiluri de concert (2026-12-06, K2b): la Tranziție, pe lângă „🎬 Text animat” (presetele K1/K2, care păstrează fontul
  slide-ului), grupul „✨ Stiluri de concert”: `kin:clasic|puls|cinema|ecou|lumina|crep|hartie|editorial|colaj` = `styled(root).show(lines,
  { style, bpm })` din `public/kinetic.js`, desenat în `#kin` (main.html) din `hallLine(l, true)`; bpm = item.bpm /
  trackBpm / origBpm / 100. `*cuvânt*` = accent (core `noMarks`, scos pe sală/scenă/telefoane când nu e stil de concert).
  `ro()` face ş ţ cu sedilă → ș ț cu virgulă. Pe versete și imagini rămâne trecerea obișnuită.
- ↔ „1 rând” la stilurile ✨ (2026-12-09, 2026.12.9.8): `d.oneLine` ajunge în `Kin.show(..., { one })` (main.html, `kinThumbs`, `pvKin`);
  kinetic.js `.kin .ks.one .kl{white-space:nowrap}`, iar `fitAll` micșorează până încape în 90% din lățime.
- 🪟 O fereastră odată (2026-12-09, 2026.12.9.6): în `control.html`, după `createInspector`, un `MutationObserver` pe fiecare `.modal`:
  când una primește `show` (în afară de `#modal`, întrebarea mică) închide `insp` și salvează editorul de slide (`sedOk`); al doilea
  observer pe `#insp`: panoul deschis salvează editorul. `showView` închide panoul. (`.insp` are z-index 35, peste `.modal` 30.)
- ⤒ Lista de slide-uri la piesă nouă (2026-12-09, 2026.12.9.5): la sfârșitul `renderSlides`, `slidesFor` (id-ul piesei) decide dacă e piesă
  nouă; atunci lista merge sus (sau la slide-ul live, la centru) imediat, în rAF și după 120 ms, cu o intrare de 240 ms.
- ✨ Miniaturile ca sala (2026-12-09, 2026.12.9.4): `kinThumbs` (control.html) desenează pe miniaturile pieselor cu `kin:<stil>`
  ultimul cadru, prin `still(root, lines, o)` din kinetic.js (`show` + `finish`). `wide()` număra `el.scrollWidth` (banda de
  90 %, rotunjită în sus) și micșora mereu la 0,36; acum numără doar o depășire reală.
- ✨ Intrarea versurilor (2026-12-09, 2026.12.9.3): `display.kinIn` ('' / tot / centru / margini / rand; cleanDisplay; în `STYLE_KEYS`).
  `show(lines, { entry })` sare peste animația proprie a stilului și cheamă `enterAs`: fade pe tot, pe rânduri sau pe
  cuvinte, cu întârzierea după distanța de la mijlocul cuvintelor (y cântărit ×0,35). `leave` scoate tot odată când
  intrarea e aleasă. main.html și previzualizarea din editor trimit `entry`.
- 🟥 Pe catifea (2026-12-09, 2026.12.9.2): `display.main.velvet` (cleanDisplay, boolean; se poate pune și pe o piesă). main.html pune
  clasa `catifea` pe `<html>` (în `style()`); regulile `.catifea .kin …` din kinetic.js fac literele groase, alb cald,
  cuvântul cheie alb, mai mare și mai gros, fără umbre, granulație, contur, `kbig` și `kpaper`. Textul simplu (`#text`)
  devine gros 800. Cuvintele animate sunt ×1,12. Comutatorul `lVelvet` stă în Stil → Sală. Încercat doar prin
  simulare pe poza cortinei, nu pe proiector.
- ✏️ Cuvintele în editor (2026-12-10, 2026.12.10.11): `kinetic.js dress()` aplică `o.words[i]` {em,c,s,fx}, `o.emColor`, `o.emSize`;
  `it.slideWords[slide]` (op `slideWords`, cleanDisplay `words`, plan.js), `emColor/emSize` în stilul slide-ului/cântării;
  control.html `#kwPanel` (kwText, kwChips, kwOne) sub previzualizare; preview-ul arată starea finală, ▶ = intrarea.
  🎬 Intrări „la modă” (2026.12.11.4, verificate cu video): ENTRY masca, intindere, elastic, cascada, fum (kinetic.js
  enterAs; server acceptă kinIn). Stiluri neon (Josefin Sans, sclipire în trepte) și marker (Montserrat 800, tușă SVG
  `.kscr` desenată cu clip-path). Lățimea pentru potrivire se măsoară cu offsetWidth (nu scrollWidth, care număra transformările).
  ✨ Stiluri noi (11 dec. 2026, 2026.12.11.3, verificate cu captură): catedrala (Cinzel 600 MAJ .12em + linie aurie),
  gratie (Cormorant Garamond 500, evidențiate înclinate aurii), revista (Bodoni Moda; evidențiate înclinate ×1.35; mici
  în Tenor Sans MAJ mărunte), caligrafie (Tenor Sans MAJ .22em; evidențiate în Allura ×2, „scrise” de la stânga).
  Fonturi noi în fonturi/display (doar latin + latin-ext): Cormorant Garamond, Cinzel, Bodoni Moda, EB Garamond, Fraunces,
  Josefin Sans (variabile), DM Serif Display, Tenor Sans, Allura. Italiana și Marcellus au fost respinse: n-au ș/ț.
  🎨 „Stilul literelor” (`#kwStyle`, 11 dec. 2026, verificat cu captură): `STYLE_INFO` în kinetic.js = fontul real al fiecărui
  stil (clasic Raleway 700 + mici Playfair Display înclinat; puls Montserrat 800 MAJ; cinema Inter 600; ecou Montserrat 800
  + cuvânt mare Montserrat 900; lumina Montserrat 800 MAJ .16em; crep Bebas Neue; hartie Montserrat 900 MAJ; editorial
  Playfair Display 700; colaj Bebas Neue). Opțiunile `LOOK_KEYS` (kFont, kWeight, kItalic, kCase, kSpacing, kColor, kShadow,
  emWeight, emItalic, smFont, smColor, smItalic, bigOff, bigFont, rulesOff) trec prin slideStyle → cleanDisplay → main.html
  `look` → kinetic.js `lookText`/`dress`. Sub „Font” din editor, `#sFontKin` spune fontul real al stilului.
- ⏱ `startCountdown(m)` (2026-12-10, 2026.12.10.8): `title`, `lights:[{at,id}]` (până la 4 pași; `countdownLight` îi trimite o
  dată fiecare), `it.countdown` pornește la intrarea momentului (`go` și săgețile), păstrat de `plan.js`. main.html `#countTitle`,
  `#count.final` (≤10 s). control.html `#cTitle`, `#cLight2`; 💡 `#lxBar` (BLACKOUT = scena „Stins”, ▾ `lxMore`).
- ⏱💡 Numărătoarea cu lumini (2026-12-10, 2026.12.10.5): `live.countdown.light/lightAt`, `countdownLight()` în server (o dată,
  pune `live.light` ca o scenă apăsată de mână), `#cLight`/`#cLightAt` în ⏱; și pasul ⚡ „countdown” din macros.js le duce.
- 📖 kinetic.js `enterAs` (2026-12-10, 2026.12.10.4): `centru` = fiecare `.kl` se deschide cu clip-path din mijloc, rând după
  rând; `margini` = rând cu rând, fade. 🌑 `display.halo` (cleanDisplay) → `#kin.halo` / `html.halo #text` (main.html), nu cu
  `velvet`; bifa `lHalo`. Test în kinetic.test.js.
- 🎤 Scena pentru trupă (2026-12-10, 2026.12.10.3): `stagelayout.js`: template „Trupa: versuri mari”, `fit:'fill'` cu căutare
  binară, `next` ≤ 80 % din `now`, `program.prev` (← momentul de dinainte; `cleanStageLayout` îl păstrează), `.nn` = 1em.
  `adu.js` primește `stageLayouts` (după id; cea veche rămâne „(înainte)”), `stageLayoutOn`, `lightScenesSet`.
- 💡 `it.lightOut` (2026-12-10): scena de pe ultimul slide (server `lightsFollow`, control `ltFollow`, `plan.js`,
  `lightOutAsk` din meniul slide-ului, op `linkLight {out}`). Test în lights-follow.test.js.
- ✦ Asistent pe telefon (2026-12-10): tabul `tAi` din `m.html` → `/api/ai/chat` cu PIN-ul echipei; 🎙 doar pe pagină sigură.
- 🎞 `display.main.bgMove` (2026-12-10): `#bg.misca img` animație CSS `bgDrift` 46 s; bifa `lBgMove`.
- 🟥 Catifea, mărime maximă (2026-12-10, 2026.12.10.2): main.html `fit()` cu `velvet` caută (binar) cea mai mare
  mărime ≤24vh care încape (92 % din înălțime), fiecare vers pe un rând; dacă iese sub 12vh încearcă și `text-wrap:balance`.
  `velvetLines()`: un singur vers → `.vk` pe cuvântul cheie (*marcat*, `K.isKey` din kinetic.js, altfel cel mai lung).
  Text animat ×1,6. Verificat cu Playwright pe 1280×720 (17vh un vers, 15vh două versuri lungi), nu încă pe proiector.
- 📐 Margini care țin versurile înăuntru (2026-12-10, 2026.12.10.1): `display.main.mask` {t,r,b,l} (în %) pe lângă negru
  mută și `#text` (inset 6 + marginea) și `#kin` (în `kin()`), iar `fit()` micșorează fontul. kinetic.js: cuvântul mare
  `big` intră în 94 % din lățime (era 110 %). Verificat cu Playwright (marginea 6 % → textul începe la 12 %), test în hub.test.js.
- Text animat, etapa K1 (2026-12-05, **nelegat de niciun ecran**): `public/kinetic.js` = `PRESETS` (8), `BY_SECTION`,
  `LEVELS`, `plan(lines, preset, { level, beat, total, max, keywords })` (pur: ce intră pe rând și când; limita de 2,6 s
  fără tempo, jumătăți de bătaie cu tempo, 60% din durata slide-ului), `wrap` / `unwrap` (rânduri `.kl` > cuvinte `.kw`
  > litere `.kc`), `enter(el, preset, opts)` și `leave(el)` (Web Animations: opacity, transform, filter; `sweep` = o
  copie mascată a textului; cuvintele-cheie se fac aurii la orice preset). Test: `test/kinetic.test.js` (doar `plan`).
  Partea cu DOM e verificată cu Playwright în pagina-artefact, nu încă în `main.html`.
- Reverb online, 5 dec. seara (publicat pe gh-pages; verificat cu `tools/reverb-online-fals/run.cjs` pe ecran de iPhone,
  cu date inventate; neverificat pe telefonul lui):
  · momente spuse în „Cântări în program”: `spokenMoment(part)` în `outline.js` (hub `public/outline.js` = copie identică
    în `apps/web/core/outline.js`, test în `test/quick.test.js`); `say()` din `songSheet` ia bucățile cu `spokenParts` și
    pune cântare sau moment, în ordine.
  · indiciul microfonului: `voice()` → `hint()` / `dictate(why)` (paragraf `.vhint` sub câmp).
  · ✕ pe matriță: `applyPlanOp` „assign” ține minte refuzul în `s.no` (în `src/plan.js` și copia `apps/web/core/plan.js`,
    test în `test/plan.test.js`; `autoAssign` îi sare; `adoptPeople` din `reverb-sync.js` îi mută id-ul); `drawGrid()`:
    `cell()`, `hist()`, `person()` (cardul `#gPerson`, `G.gp`), numărul roșu `.x` din coloana Σ.
  · `#gAwayBox` mutat sus în `#vProg` (`.awayrow`).
  · reminderul de început de lună: `monthStartSlot` / `monthName` în `supabase/functions/reverb-notify/nag.ts` (test în
    `test/notify-nag.test.js`), `monthStart()` în `index.ts` (funcția publicată, versiunea 3; verificat doar că pornește:
    acțiunea „key” răspunde 200; prima trimitere reală e pe 1 ianuarie); pe telefon `askMonth()` + butonul `month` din
    `drawTodo()` (zilele 1–7, `localStorage rv.month`).
  · `tools/reverb-online-fals/`: Reverb online în browser fără cont (`fake-supabase.mjs` în locul bibliotecii, oameni
    inventați); se rulează cu `node tools/reverb-online-fals/run.cjs <folder pentru poze>`.
- Poze mici pentru fundalurile video (2026.12.5.10, verificat cu Playwright: cel mult UN film deschis deodată în pagina
  de control; înainte câte unul pe slide și pe căsuță): `posterOf(name)` / `makePoster` / `paintPosters(root, lazy)` în
  `public/control.html` (un film pe rând → JPEG 320×180), ruta `/api/poster?f=` în `src/server.js` (GET 200/204, PUT cu
  PIN, doar JPEG ≤ 300 KB, cheie = nume + mărime + dată; fișiere în `cache/posters`), test `test/posters.test.js`.
  Le folosesc: lista de slide-uri (`data-poster` pe `.thumb` → `--bgimg`), Fundaluri (`img[data-poster]`, încărcate când
  se văd), grila „Fundal” din `public/inspector.js` (`ctx.posters`), `backdrop(name, posterOf)` din `public/glass.js`
  (în Planificare ia poza de la hub sau un singur cadru pe canvas) și `ltFromBg` (culoarea LED după fundal).
  Motivul: rapoartele de cădere de pe Mac mini (`Electron Helper (Renderer)`, memorie epuizată la decodarea H.264) din
  5 dec. 2026. Neverificat încă pe Mac mini cu fundalurile 4K reale.
- „Conectează” dintr-un clic (2026.12.5.9, verificat cu două hub-uri de test în browser): bara `#joinBar` (`joinBar()`
  în `control.html`, pe ecranul principal și peste „Ce faci astăzi?”) apare pe calculatorul fără zona Proiecție când
  `/api/peers` (acum cu `zones`, `zonesKnown`, `displays`) arată unul care o are; hub-ul anunță paginile cu mesajul
  `peers` când apare un calculator (fără polling). `joinPc(url, name, tell)` cere `/api/hello?join=<nume>`: hub-ul gazdă
  trimite `joinAsk` paginilor lui, care arată cartonașul `#joinAsk` cu PIN-ul de lider (din `/api/this`, doar local).
  PIN-ul și modul trec prin `#pin=…&mode=cant`; calculatoarele deja conectate stau în `localStorage` `betleem.joined`.
- Copiile de probă (2026.12.5.8, verificat cu două hub-uri de test): un hub pornit în afara aplicației instalate
  (`DEV_HUB`, adică fără Electron; `DEV_HUB=0/1` îl forțează la teste) trimite `test: true` când se anunță; `shownPeers()`
  din `server.js` le ascunde în aplicația instalată (și pe cele vechi, după port ≠ 4545), în `/api/peers` și în tabelul de zone.
- „Adu track-urile” (2026.12.5.5; din 2026.12.5.7 ordinea secțiunilor de aici rămâne și erorile se văd în fereastră;
  verificat cu două hub-uri de test, pe două calculatoare reale s-a oprit la rețea): `src/trackpull.js`
  (`matchTracks(theirs, songs, program)`, `filesOf`, `takeTracks`, `takeItem`, `byHand`, `followsOrder`, `netHelp`,
  `pullReport`; test `test/trackpull.test.js`); mesajele din fereastră: `#pcSay` / `pcSay()` în `control.html`; în `server.js`
  `peerState()` (citește programul deschis al celuilalt hub prin `/ws`, ca orice pagină), `pullTracks()` (descarcă din
  `/media` doar ce lipsește sau are altă mărime, `libraryBackup()`, apoi cântările și momentele), ruta `/api/tracks/pull`
  (cu PIN; calculator văzut în rețea sau adresă locală care răspunde la `/api/hello`); în `control.html` butoanele
  `[data-pull]` din `#pcList`, `#pcPull` și `pullTracksFrom()`.

## Planificare (`public/planning.html`, `src/plan.js`, `src/pco.js`)
- 🔑 **Accesul unui om** (2026-12-18, B7): `v.access = [{zone, dept, by, at}]`, zone în `ACCESS` (plan.js); doar `grantAccess`/`dropAccess` îl schimbă (`saveVolunteer` îl păstrează). mayDo lasă pe oricine cu `actor.person` să facă ce i s-a dat. De făcut: ecranul pe telefon; `acorduri` și `oameni` încă fără efect. 🔒 Invitații/oamenii merg online în `church_lead`: necriptat cât timp nu există cheia oamenilor, criptat (`contactsSealed`) după ce un coordonator o face (src/peoplekey.js). De făcut, după 21 dec.: funcția reverb-lead să refuze `contacts` necriptat când există `contactsSealed` (o versiune veche l-ar putea pune la loc).
- 👥 **Toți oamenii** (2026-12-18, BISERICA B7 prima parte; oprit, nepublicat): aceeași listă ca invitații (`/api/contacts`), câmp nou `family`; două feluri pe ecran: membru / vizitator (categoriile mai fine `tânăr`, `familie` rămân ale invitațiilor și nu se pierd la salvare). De făcut: membri de grup care nu slujesc (grupurile țin azi doar id-uri din `volunteers`), prezența duminica pe om, B7a (import).
- 🏘 **Grupurile** (2026-12-18, BISERICA B6; oprit, nepublicat): `plan.groups` [{name, leader, helper, over, day, time, place, seats, members[], meets[{date, present[], guests, note}]}], oameni = id-uri din `volunteers`; numele e `profile.groupWord`. Doar în planning.html (hub); Reverb online nu le arată încă. De făcut: fișa de prezență pe telefonul liderului de grup.
- 🧭 **Meniul pe domenii** (2026-12-17, BISERICA B1; oprit, nepublicat): comutatorul e `plan.profile.on` (`FEATURES` + `onList` în plan.js, păstrat de `saveProfile`, testat în profile.test.js), bifat din „Cum lucrăm noi” → Funcții noi; planning.html pune `html.on-meniu` în `load()` din `churchProfile(P).on` (vechiul `brand.on` din `/api/brand` a fost scos). planning.html: `#dnav`, `DNAV` (domenii → `{v, desk?, meet?, to?, azi?}`), `dnavGo` apasă aceeași filă din `#views` (deci același `render()`), setează `leadView` / `deskTab` pentru Plan; `localStorage rv.dnav` (ultimul loc), `rv.dnavSeen` (rândul de explicație). Sub 900px: bară jos. Modulele oprite (`data-mod=lideri`, `profile.modules.intalniri`) ascund intrările. Verificat în browser (calculator, telefon 375px, oprit = file vechi). B5 Sănătatea (cadru, fără criterii): `TOOLS.sanatate` are `free` (criteriile le scrie biserica, `[id,name,sub]`, max 12; `saveProfile` dă id nou `c…` celor fără id) și `off` (oprită implicit); `plan.health = [{id,name,date,votes:{critId:[1–5]}}]`, ops `healthRound` (doar lider al întregii biserici) / `healthVote` (fără nume, ca `sessionVote`); `healthOf(round, crit)` → `{rows[{id,name,n,avg}], weakest, votes}`; `health` e în `LEAD_KEYS` și nu se șterge la sincronizare de un calculator vechi. planning.html `deskHealth()` (`.hl`, `localStorage reverb.hv.<rundă>.<criteriu>` ca să nu votezi de două ori de pe același calculator). B4 Unelte (oprit odată cu meniul): plan.js `TOOLS` (`swot`, `sanatate`) + `toolsOf()`; `churchProfile().tools[k] = {on, parts:[[k,name,sub]]}`; `saveProfile` păstrează uneltele dacă pagina nu le trimite și scrie doar ce diferă (`profile.tools = {swot:{on:false, parts:[{name,sub}]}}`); `saveGoal` păstrează `from = {tool,k,text}`. planning.html: `MENUTAB` (doc/tools doar cu meniul, obj/swot doar fără) + mutarea filei la comutare (în `renderLeaders` și `deskBar`); `deskTools()`, `deskSwot(tl, tools)`, `rowToGoal()`, `pdSmart(g)` (`.pd-gs`, refăcut la `input`), bara `.pd-sm`; `load()` pune `on-meniu` înainte de `render()`. B3 Planul ca document (oprit odată cu meniul): fila de masă `doc` („📄 Planul”, doar cu `html.on-meniu`; DNAV planul → `{v:'leaders', desk:'doc'}`), `#v-leaders.docmode` ascunde coloana din stânga și „Sarcini”; `deskDoc()` (secțiuni = `deskPeriods()` + „Obiective fără perioadă” + „Sarcini fără obiectiv”), `pdRow`, `pdList`, `pdSide` (panoul), `pdBindInput` (Enter, Escape, `@` oameni, `/` `PDCMD`), `pdOrderAt` (mijlocul dintre vecini; `pdEff` = `order` sau ziua termenului), `pdCal`; Tabla = `flowBoard`. `pdOp` redesenează pe loc; o schimbare venită din altă parte așteaptă cât e un câmp de text în focus (`pdTyping`, `pdLater`, `focusout`). plan.js `saveTask` păstrează `order` și `notes`. B2 „Azi” (oprit odată cu meniul): `todayOf(plan, now)` în plan.js → `{ today, next{id,title,date,places,confirmed,waiting[],free[]}, tasks[], decisions[], plan{period{name,day,days},theme,goals[],reached,total} }`; `findings()` pune `domain` ('Închinare' dacă are serviceId, altfel 'Oameni'). planning.html: `section#v-azi`, buton ascuns `#views [data-v=azi]`, `renderAzi()` (4 carduri, `.azgrid`), `drawFinds(box, f, max, tag)` comun cu Servicii, `openSvc(id)`; DNAV azi → `{v:'azi'}`; `load()` trece pe Servicii dacă meniul e oprit și vederea e azi. Telefonul (Reverb online `drawAzi`) citește tot `findings`, deci aceeași sursă; eticheta de domeniu nu e încă arătată acolo. Reverb online (apps/web): `body.on-meniu` din `churchProfile(G.doc).on` în `program()`; `#dtabs` (clasa `tabs`, deci aceeași bară jos / coloană în stânga) + `#dsubs` + `#dnote` în `.zones`; `dtabsDraw()` chemat din `tabTo` și `seg`, `dGo(key)`; domeniile apar doar dacă au ceva (Azi = `#tabs [data-tab=vAzi]` vizibil, Oameni = `G.coord`); `body.dn-song` ascunde titlul Muzică și filele ei sub Închinare · Cântări; `core/plan.js?v=9`. Proiecție și Muzică rămân în bară după domenii (clasa `dgate`; `door` era deja ecranul de intrare). Ghidul (`#tabs [data-tab…]`) nu știe încă de meniul nou. Probă cu Supabase fals în browserul din aplicație (Playwright nu e instalat aici).
- 📜 **Istoricul planificării** (2026-12-16, etapa 3): `applyLogged(plan, op, who)` aplică și scrie în `plan.log` (`{ id, at, who:{kind,name},
  op, serviceId, text, undo?, undone? }`, ultimele `LOG_MAX` = 2.000); `undoFor` calculează drumul înapoi ÎNAINTE de op (assign, autoAssign
  doar locurile noi, updateService, archiveService, deleteService → restoreService, setItems sub 50 KB). `undoLogged` + `POST /api/plan
  { op:'undoLog', entry }` (doar lideri). Serverul scrie `who`: Lider / Operator / Asistent (`planOp`, `planHub`) / „Completează echipa”.
  `GET /api/plan` dă `log` doar liderilor (ultimele 300); `reverb-sync` `shared` nu-l trimite. Pagina: `#bLog` (pe program), `#bLogAll` (Lideri), `logDialog`.
- 🧭 **Ce cere atenție** (2026-12-16, etapa 8a): `findings(plan, now, days=14)` în `src/plan.js` (pur, testat în `test/findings.test.js`)
  întoarce `{ level 0–3, kind, text, why, serviceId?, volunteerId?, key? }`, cel mai urgent primul: pending, leave, away, double, limit,
  empty (≤7 zile), emptyRun (posturi folosite, goale 3 programe la rând, un singur rând), declines (≥3 „nu pot” în 8 săpt., nivel 0),
  tired (`noBreak`). `GET /api/plan` trimite `findings` doar liderilor; `planning.html` → `#finds` + butonul `#bFind` (clopoțel),
  oprit până îl pornește liderul (`localStorage rv.finds`). Etapa 8b: `kind: 'long'` din `s.end` („HH:MM”, op `updateService.end`, câmpul
  `#sEnd` lângă `#total`, care se colorează `.near`/`.over`); Reverb online: `drawLead` arată `long`, `emptyRun`, `declines` („Ce mai cere atenție”).
- 📝 **Fișa departamentului** (2026-12-17, etapa 10b): `plan.reviews [{id, dept, per:'luna'|'trim'|'an', from, to, template, answers{întrebare: text}, numbers (rândul `deptStats` înghețat la salvare), by, at}]` prin `saveReview` (una pe dept + perioadă) / `deleteReview`; `mayDo`: liderul departamentului. `reviewPeriod(per, d, back)`, `reviewOf(plan, dept, per, from) → {now, prev}`. `LEAD_KEYS` are `reviews`; la `apply`, lipsa cheii nu le șterge. Pagina: `reviewDialog` din `statsDialog` (`[data-rv]`). Test `test/review.test.js`.
- 🤖 **Proces-verbal cu asistentul** (2026-12-17, etapa 5b): `POST /api/plan/minutes-ai {meeting, text?}` → `{text}`; trimite asistentului doar notițele (`minutesParts`), cu numele înlocuite (`maskNames`: nume întregi, apoi prenume; cuvinte întregi; `back()` de la numărul cel mai mare), cu `MINUTES_SYSTEM`. Pagina: `#pvAI`, `#pvMine` în dialogul Proces-verbal. Test `test/minutes-ai.test.js`.
- 📒 **Sesiunea de lucru, pasul 5** (2026-12-17, N8 5): op `sessionFollow {id, date?}` face sesiunea `kind:'revedere'` (data +90 de zile, `from` = ziua sesiunii, același `dept`) și leagă `x.next` ↔ `follows`; `deleteSession` șterge legăturile. `calendarFeed`: liderii primesc și sesiunile (`ses-<id>`, eveniment de o zi, „📒 titlu”). `mayDo`: `issueTask` intră în regula sesiunilor (liderul departamentului). `analyze-core.js`: `prioritiesOf(plan, session)` (starea din `pace` a obiectivului legat sau `nogoal`), `priorityScore(plan, now, dept)` (ultima sesiune cu priorități a fiecărei ținute, până la 14 zile după revedere), `reviewsDue`, `whatISee(plan, SQUALITIES)` (reguli fixe, fără nume, `rosu` întâi). Pagina: pasul `dupa` (`dupaH`), `scoreRows` / `bindScore` / `seeRows`, `#ssSel` (textul ales din notițe → S/W/O/T, prioritate, problemă), `#mtScore` la întâlnire (încarcă `analyze-core.js` dacă lipsește).
- 📒 **Sesiunea de lucru, pasul 4** (2026-12-16, N8 4): `session.issues [{id,text,urgent,state:'deschis'|'hotarat'|'sarcina'|'nuacum',decision,src,task?}]` (ordinea = importanța) prin `sessionIssue` ({issue} / {remove} / {move, by}; „hotărât” cere text); `issueTask {id, issue, task:{text,who,due}}` face sarcina prin `saveTask` cu `dept` și `session`; `saveTask` păstrează acum `session` (de aici vine „ce s-a făcut din ce ați hotărât” în `periodReview`). `analyze-core.js`: `issueDraft(plan, session)`. Pagina: `acumH`, `issueRow`, `issueForm`.
- 📒 **Sesiunea de lucru, pasul 3** (2026-12-16, N8 3): `session.direction {dream, accents[≤4], main, priorities[≤3]{id,text,target,unit,measure,stage,owner,due,from,goal?}}` prin `sessionDirection` (4 priorități = refuzat; `goal` se păstrează); `sessionGoal {id, priority}` face obiectiv prin `saveGoal` (indicator „Săptămânal: …”, perioada de azi, dept-ul sesiunii) și pune `goal.session`; `saveGoal` păstrează `session`. `analyze-core.js`: `priorityCheck(q, year)` (A = responsabil + măsură săptămânală; R = etapă), `starred(session)`. Pagina: `incotroH`, `prioCard`, `readD`; `ssTyping()` amână redesenarea cât timp cineva scrie în `#ssEd` sau `.ss-keep`.
- 📒 **Sesiunea de lucru, pasul 2** (2026-12-16, N8 2): `session.swot {s,w,o,t:[{id,text,src:''|'date'|'ai'|'sesiune',prio?}], updatedAt}` prin op-ul `sessionSwot` (≤ 20 pe literă). `analyze-core.js`: `sessionSwotDraft(session, SQUALITIES)`, `swotCompare(plan, session)` (sesiunea trecută a aceleiași ținute care are SWOT; `kept/added/gone` pe literă, text comparat fără majuscule și spații în plus), `sessionBrief(plan, session, SQUALITIES)`. `POST /api/plan/swot-ai` primește opțional `{session}` și atunci îi dă asistentului `sessionBrief`. Pagina: `sesStep` ('unde' | 'ce'), `sesAI[sid]` nesalvat.
- 📒 **Sesiunea de lucru, pasul 1** (2026-12-16, N8 1): `plan.sessions [{id, title, date, kind, dept, from, to, notes, notesAt, lines{merge,nu,lipseste,confuz}, votes{i:[1..5]}, files[{id,name,url|stored,size,at}]}]`; op-uri `saveSession`, `sessionNotes` (HTML curățat cu `cleanHtml`: doar titluri, liste, b/i/u, citate și linkuri http(s)), `sessionLine`, `sessionVote`, `sessionFile`, `deleteSession`; `mayDo`: sesiunea unui departament o ține liderul lui. Constante `SKINDS`, `SQUESTIONS`, `SQUALITIES`. `analyze-core.js`: `periodReview(plan, session)`, `thermometer(session, qualities)`. Hub: `/api/plan/session-file?id=` (POST: octeții, max 25 MB, în `data/sesiuni/<id>/`; GET `&f=`: doar fișierele din listă; nu prin ușă). Pagina: fila `ses` → `deskSessions()`; `renderVision` așteaptă (`ssLater`) cât timp `#ssEd` are cursorul. Test `test/session.test.js`.
- 🤖📈 **SWOT de la asistent și grafice în timp** (2026-12-16, N6b 6–7): `POST /api/plan/swot-ai` (PIN) → `askAI(aiSettings, SWOT_SYSTEM, planBrief(db.plan))` → `parseSwotLines`; nimic salvat, propunerile stau în `swotAI` în pagină, ＋ le salvează cu `src: 'ai'`. `analyze-core.js`: `SWOT_SYSTEM`, `tasksByMonth`, `goalSeries`; `saveGoal` ține `goal.hist [{d, v}]`. Test `test/timecharts.test.js`.
- 📅 **Calendarul la care te abonezi** (2026-12-16, N6b 5): `calendarFeed(plan, personId, {now, church})` în plan.js (slujiri nerefuzate, întâlniri dacă e lider, sarcini cu termen ca evenimente pe toată ziua; rânduri împachetate la 75 de octeți). Hub: `GET /api/cal.ics?k=` (fără PIN, în `DOOR_API`, blocare la ghicit ca /api/eu), cheia `volunteer.calKey`, făcută / oprită din eu.html (`action: 'calendar'`) sau cu op-urile `newCalKey` / `dropCalKey`; ascunsă din /api/plan pentru cine nu e lider. reverb-sync: `calKey` e PRIVATE, online pleacă `calHash`. `supabase/functions/reverb-cal` (GET ?c=&k=, verify_jwt false) **pusă pe Supabase 17 dec., v1** (fișierele verificate identice cu repo-ul).
- 🎯 **Obiective pe departament** (2026-12-16, N6b 3–4): `goal.dept` (id de departament, păstrat dacă pagina nu-l trimite), `goal.work { rubrică: text }` pe rubricile `workRubrics(plan)` (șablonul „plan” fără viziune / misiune / valori). `mayDo`: saveGoal / deleteGoal pe departamentul altuia = refuzat. Masa: `deskDept` + `deptPick()` în Obiective și Grafice, `workDialog(g)`, `MODTAB` ascunde filele modulelor oprite, `peopleOpts(cur, dept)` cu grupe pe roluri.
- 🏛 **Cum lucrăm noi** (2026-12-16, etapa 3b): `plan.profile { vision, mission, values[], style: STYLES, roles{coordinator,leader,member}, stages[], modules{intalniri,sarcini,obiective,materiale,statistici} }`; `churchProfile(plan)` completează din `plan.year` (și `STARTER_STAGES` din ProLider). `plan.templates[{ id, kind: TKINDS, name, fields[] }]`, `templatesOf(plan)` = ale bisericii sau `STARTER_TEMPLATES` (rubrici din notițele ProLider de pe Desktop, documentele NU sunt în repo). Op-uri doar pentru coordonator (online). `bAddMeet` ia agenda din primul șablon `agenda`. Pagina: Lideri → `#bHow` → `howDialog()`.
- 📚 **Materialele departamentului** (2026-12-16, etapa 9a): `plan.resources[{ id, dept, title, kind: RKINDS, url (doar http/https), note, given[{ person, done?, doneAt? }] }]`; op-uri `saveResource`, `deleteResource`, `resourceDone {id, person, done}`; `mayDo`: liderul doar pe departamentul lui, voluntarul doar `resourceDone` pe el. Pagina: `resDialog(d)`, butonul 📚 din `#depts`.
- ⚡ **Automatizări** (2026-12-17, etapa 12): `AUTOMATIONS` (reminder, thanks, decisions, visitor; visitor primește `extra.visitors = { serviceId: n }` numărat în pagină cu `newVisitorCounts` din `/api/contacts`, fără nume în plan) și `automationProposals(plan, now)` în `src/plan.js`; `plan.automations[id] = { on, at }`, `plan.autoDone[{ key, how, at }]` (ultimele 400; cheia unică oprește a doua aprobare). Ops `setAutomation` (mayDo: lider fără departamente limitate) și `autoDone`; un op cu `auto: <id>` e scris în jurnal cu `who.kind = 'auto'` (server.js, ruta de op). `LEAD_KEYS` are `automations`, `autoDone` (păstrate de un calculator care nu le știe). Pagina: `deskAuto()` (fila ⚡ Automatizări), CSS `.au-*`. Testat în `test/automations.test.js`.
- 🛤 **Drumul uceniciei și echipa de conducere** (2026-12-17, etapa 6c): `stagesOf(plan)` (year.stages, altfel profile.stages cu id-uri `u1…`, altfel cele 4 de început), `discipleRoute(plan, dept)`, `leadGaps(plan)` în `public/analyze-core.js`; `planFacts` folosește `stagesOf`; `whatISee` are două reguli noi (etapă fără nimic planificat, doar când există obiective; rol fără înlocuitor). `department.team[{ role, who?, backup?, trains? }]` (id-uri de oameni) păstrat de `saveDepartment` ca restul spațiului; `deptPage().leaders`. Pagina: `.dk-route` și `.dk-stg` / `.dk-steps` în `deskGoals` (pasul = `saveTask {goal, who: owner, dept}`), `ltRow` în `editDept`, `.dp-lead` în `deskDep`; pasul 3 al sesiunii alege etapa din `stagesOf`. Testat în `test/route.test.js`.
- ✍️ **Telefonul: scrierea sigură și fără internet** (2026-12-17, etapa 7b; publicat pe gh-pages și în hub 2026.12.17.5): `rebaseItems(now, base, mine)` (îmbinare în trei: doar câmpurile și momentele schimbate de telefon; ce a pus altcineva rămâne la locul lui) și `setItems {base}`; `assign {was}` refuză dacă locul are între timp alt om („Locul a fost schimbat între timp de altcineva…”). Testat în `test/rebase.test.js`. În `apps/web/index.html`: `withSeen(op)` pune `base` / `was` din copia telefonului; `change` → coada `localStorage['rv.queue.<church>']` când nu e internet (aplicată pe loc pe `G.doc`, `withQueue` la reîncărcare), `flush()` la `online`, la revenirea în aplicație și la pornire, una câte una, în ordine; `changeNow(op, quiet)` aruncă la eroare de rețea (nu mai scrie peste o copie goală când citirea a eșuat); `program()` folosește `rv.doc.<church>` fără internet; `saveState`: busy / ok / queued / nonet / fail / lost. `sw.js`: `reverb-files-v1` păstrează codul paginii (network-first). Liderul de departament: cardul `.dhome` din `deptPage` în `#aziDep`, avertizările filtrate pe departamentele lui. Probă: pagina adevărată cu Supabase fals în browserul de probă (coada, conflictul, lumina păstrată); service workerul neverificat (browserul de probă nu-l pornește).
- 🏠 **Pagina departamentului** (2026-12-17, etapa 4b): `deptPage(plan, deptId, now)` → scop, lider, responsabili, subechipe, roluri, proceduri, `team`, `services` (următoarele 3 săptămâni: `empty` = numele posturilor goale, `wait` = neconfirmați), `tasks {late, open}` (id-uri), `decisions` deschise din întâlnirile departamentului, `goals` nerealizate, `paths` (cu `pathInfo`), `resources {count, given, done}`, `sheet {per, done}` (luna trecută), `noBackup`. Pagina: fila `dep` din `DESK` (`deskDep()`); `deskDept` ținut în `localStorage['reverb.myDept']`. Fișiere la sarcini: `task.files[{ id, name, url | stored+size, at }]`, op `taskFile {id, file | remove}` (doar el le schimbă; `saveTask` le păstrează, sarcina repetată nu le ia), `GET/POST /api/plan/task-file?id=&name|f=` cu PIN, octeții în `DATA_DIR/sarcini/<id>/`; `mayDo`: liderul departamentului sarcinii. Testat în `test/deptpage.test.js`.
- 🌱 **Parcursul de integrare** (2026-12-17, etapa 9b): `plan.paths[{ id, dept, person, template, name, steps[{ t, done?, at? }], mentor?, start, state: activ|integrat|oprit, end?, by?, note?, at }]`; op-uri `startPath {path:{dept, person, template?, mentor?, start?, give?}}` (pașii copiați din primul / alesul șablon `integrare`; un singur parcurs activ pe om și departament; `give` îi dă materialele departamentului), `savePath` (mentor, notă), `pathStep {id, i, done}`, `pathEnd {id, state, by?}`, `deletePath`; `deleteVolunteer` îi șterge parcursurile și îl scoate de mentor. `pathInfo(plan, q, now)` → pași, materiale, zile pe loc. `deptStats` are `training` și `integrated` (intră și în cifrele înghețate ale fișei). `whatISee`: parcurs activ fără pas bifat de 30 de zile, numărat pe departament, fără nume. `mayDo`: liderul departamentului. Modulul `integrare` în `MODULES`. Pagina: `pathDialog(d)`, butonul 🌱 din `#depts`. Sincronizare: `paths` e în `LEAD_KEYS` (server.js) și nu se șterge de un calculator vechi. Pagina personală a omului nu arată încă parcursul.
- 📊 **Statistici** (2026-12-16, etapa 10a): `deptStats(plan, from, to)` → pe departament: services, places, filled, confirmed, people, newPeople, noBackup[], tasksDone/Open, resGiven/Done. Fără nume și fără scoruri pe oameni. Pagina: Lideri → `#bStats` → `statsDialog('luna'|'trim'|'an')`.
- ⏱ **„Azi” pe telefon** (2026-12-16, etapa 7a): `apps/web/index.html` zona `vAzi` (doar `canPlan()`), `drawAzi()` = `findings(G.doc)` din săptămâna asta, primele 7, buton din `fixesFor`; butonul Oameni din bară se ascunde pentru lideri (intră din Azi). `change()` e acum un înveliș: `saveState` (busy / ok / off / fail + „Încearcă din nou”) în jurul `changeNow()`. Probă: `tools/reverb-online-fals` (fixturile din run.cjs).
- 🧭 **Butoanele de rezolvare** (2026-12-16, etapa 8c): `fixesFor(finding)` în `src/plan.js` → `[{ label, ops }]` sau `{ label, act: 'open'|'remind' }`; pagina le pune sub fiecare rând din `#finds` (`.fxs`), ops trec prin `op()` (deci în Istoric, cu Anulează).
- 🗳 **Întâlniri cu decizii** (2026-12-16, etapa 5a): întâlnire `{ …, dept, people[], decisions[{id,text,closed?,who?}] }` (păstrate la
  salvări vechi); op `closeDecision {meeting, decision, open?}`; `openDecisions(plan, meeting)` (de la întâlnirile de dinainte, același
  departament sau fără); `minutesText(plan, m)` = text WhatsApp doar din ce e scris. Hub-ul servește `src/plan.js` la `/core/plan.js`.
- 🏠 **Spațiul departamentului și sarcinile** (2026-12-16, etapa 4a): departament `{ …, purpose, lead, helpers[], subteams[], roles,
  procedures }`; sarcină `{ …, dept, repeat: 'week'|'month', taken, comments[{by,text,at}] }`. Ambele PĂSTREAZĂ câmpurile noi când
  op-ul nu le trimite (pagini vechi, telefonul). Sarcină repetată bifată → următoarea cu data următoare. `mayDo`: lider cu `leads` doar
  sarcinile departamentelor lui; `member` cu `actor.person` = `task.who` poate schimba doar done / taken / comments / status. Pagina:
  `editDept` (`<details class="dspace">`), `taskDialog`, filtrul `dep:<id>` în `#tkFilter`.
- 🔐 **Serverul verifică operațiile** (2026-12-16, etapa 2b; **pusă pe Supabase 16 dec., `reverb-plan` v1; din nou 17 dec., v3, cu operațiile noi (în v3, `_shared/plan.js` diferă de repo printr-un singur caracter, un spațiu în loc de U+00A0 în `parseNews`, pe care reverb-plan nu-l folosește; se corectează la următoarea punere)**, cu `verify_jwt`; la punere, `_shared/plan.js` a fost un `export *` din fișierul identic de pe GitHub la commit-ul 9fecbce, fixat; la o nouă punere, același lucru cu commit-ul nou): `apps/web/core/planserver.js`
  `savePlanOps({ actor, ops, load, store, deps, people })` = `mayDo` + `alignBase` + `applyPlanOp` + verificare de versiune (3 încercări);
  copii identice în `supabase/functions/_shared/` (`planserver.js`, `plan.js`), păzite de `test/planserver.test.js`. Funcția
  `supabase/functions/reverb-plan` (rol din `members`, `reverb_admins` = coordonator; scrie și în `plan_ops`). Reverb online:
  `change()` o cheamă doar cu `localStorage rv.planFn = '1'` (linkul `?planFn=1` îl pornește pe acel telefon, `?planFn=0` îl oprește). **De acum, la orice schimbare în `src/plan.js`: copiază-l în
  `apps/web/core/` ȘI în `supabase/functions/_shared/`.**
- 🔐 **Cine are voie ce** (2026-12-16, etapa 2a; scris și testat, NELEGAT încă de nicio rută): `mayDo(actor, op, plan)` în `src/plan.js`
  (coordonator tot; lider: programele, întâlnirile, sarcinile, obiectivele și echipa doar a departamentelor din `leads`; lider fără
  `leads` = toată echipa, ca înainte; voluntar nimic). `alignBase(doc, deps, people)` + `DEPT_PRESETS` / `DEPT_COLORS`: baza planului,
  mutată din `apps/web/index.html` (acolo `withBase` o cheamă). `apps/web/core/plan.js` = copia exactă, păzită de test.
- 💌 **Evenimente și invitați** (2026-12-15, 2026.12.15.2; tabul „Invitați”): `src/contacts.js` (fișierul `contacte.json`, 0600, pe
  biserică: `contacts`, `bin`, `ch[biserică] = { prefs, ev, meta, templates }`), `public/guests-core.js` (reguli comune hub + pagină:
  `STATUS`, `blocked`, `stats`, `followUps`, `fillTemplate`, `toCsv`), `public/guests.js` + `guests.css` (pagina, montată de
  `renderGuests` din planning.html), ruta `/api/contacts` (doar lideri, niciodată prin ușa publică). Oameni = voluntarii din plan
  (id `v:<id>`, necopiați; doar preferințele lor stau în `prefs`) + invitații. Evidența: `ev[serviciu][om] = { status, hist, sentAt,
  repliedAt, note, owner, att{at,party,fresh}, fu{status,owner,next,at,note,hist} }`. Stări păstrate: pending, app, sent, noreply,
  replied, yes, no, uninvited („Pregătită” = pending fără piedici). Teste: `test/contacts.test.js` + unul în hub.test.js.
  Verificat cu Playwright pe date de probă (toate cele 6 zone, ecran mare și telefon). **Neverificat:** un fișier .docx real de
  contacte, trimiterea reală pe WhatsApp, lucrul pe tabletă la ușă. Nu se sincronizează între calculatoare. Lipsesc: „livrat /
  citit” (cer pagină publică de invitație), remindere trimise singure (cer canal automat).
- Servicii cu momente: cântare, predică, anunțuri, rugăciune etc. Totul e editabil: titlu, tip, minute, ordine
  și mărime (zoom). Fiecare moment are sticlă colorată după tip.
- La predică poți atașa o prezentare: PowerPoint, PDF, imagini sau Canva.
- Echipe și roluri (grilă lunară), „Duminica e gata?” (ce lipsește), mai multe biserici, cu un program pentru fiecare.
- Import din **Planning Center**, câte un cont pe biserică (2 conturi). Versiunea din PCO poate înlocui cântarea din bibliotecă.
  Potrivirea (2026-11-28, `sameSongs`): id PCO, titlu, titlu cu număr/paranteze + aceleași versuri, sau aceleași prime versuri;
  cu „PCO e corect” dublurile se unesc (programele sunt mutate pe cântarea păstrată).
- Cântări: de câte ori s-a cântat fiecare în ultima perioadă, categorii cu etichete și etichetare în bloc.
- Asistent: scris sau vorbit, plus fișiere și poze. Face programul și pune **cântările reale din bibliotecă**
  (add_songs pentru titlurile spuse de lider și suggest_songs, care doar recomandă, de la 2026.12.16.1; cu căutare iertătoare, ex. „adorare” găsește „Închinare”). Are și modul „💡 Părere”,
  care strânge propuneri de dezvoltare în Documents/Betleem/propuneri.md.
- Clic dreapta și scurtături (copiază, taie, lipește, șterge, duplică). Lipești sau tragi orice fișier în program.
- **📣 Anunțuri** (2026-11-29): momentul „Anunțuri” are o listă (`it.news`, max 4000); `parseNews` (src/plan.js, testat) o face
  carduri cu iconiță, detaliu, zile / ore ca etichete și sub-liste. Se scrie pe telefon (editorul momentului) și în hub (📣 pe moment);
  se vede pe telefon (Planific, Proiectez) și în PDF-ul de pe telefon. Verificat cu Playwright.
- **📄 PDF pe telefon** (`programPdf` în apps/web/index.html): antet, linie a timpului, carduri pentru echipă, o pagină când încape.
- **📄 PDF** la fiecare serviciu (`public/print.html`): programul cu ore, moment, cine, ton și minute, opțional cu
  echipa (doar nume) și cu acordurile cântărilor. Se salvează ca PDF din fereastra de tipărire.
- **Voluntari** (`src/plan.js` cannotServe, `public/eu.html`, ruta `/api/eu`):
  - Fiecare om are un **link personal**, fără parolă. Îl văd doar liderii, iar „↻ Link nou” îl anulează pe cel vechi.
  - Pe link își vede programările, confirmă (✓ Vin / ✕ Nu pot), își blochează duminicile și își pune limita
    „maxim N pe lună”, plus sarcinile lui și agenda liderilor (dacă e bifat „lider”).
  - Pe server, nu poate fi pus în ziua blocată sau peste limită; în listă apare gri, cu motivul.
  - 💬 WhatsApp pe fiecare loc din echipă și „💬 Anunță echipa”: mesaj gata scris, liderul apasă Trimite (gratuit).
  - Merge pe Wi-Fi-ul bisericii până la Pasul 11.
- **🗓 Lideri** (tab nou în Planificare):
  - întâlniri, cu agenda văzută din timp pe linkul personal, bife pe puncte, notițe și „→ sarcină”;
  - sarcini: ce, cine, până când, gata; insignă roșie cu cele care expiră în 2 zile sau au trecut;
  - 📅 fișier de calendar (.ics) cu reminder.
  - Asistentul: `add_agenda`, `add_task` (după nume), `leaders_tasks`.
- **▦ QR pentru birou** (`print.html?qr=1`): un afiș cu cod QR care deschide mereu programul următor
  (`live.html?v=next`, ruta publică `/api/next`, fără PIN și fără date personale). Merge doar pe Wi-Fi-ul bisericii
  până la Pasul 3.

## Proiectez (`public/control.html`, `main.html`, `stage.html`)
- **Interfața nouă + 🔍 Inspector** (2026-11-30, 2026.11.30.3): `html.ui2` (localStorage `reverb.ui`, implicit nouă; „vechi” = cea de
  dinainte), stilurile în `public/live2.css`; `public/inspector.js` (`createInspector(ctx)`: slide / moment / fundal / cântare,
  dublu-clic sau ținut apăsat 0,5 s; trimite doar comenzile existente: slideStyle, editSlide, slideSection, updateItem, setKey,
  arrangement, itemLook, itemBackground, linkLight, autoAdvance, itemBilingual, collect…). Neverificat pe tabletă reală.
- **Sistemul de design** (2026-11-30, 2026.11.30.4–.6): `public/ds.css` (straturi, culori, spații, colțuri, umbre, materialul de sticlă,
  butoane, câmpuri, slidere, file, scrollbar), `public/icons.css` (Lucide, ISC, offline; `<i data-ic="nume">`), `public/live2.css`
  (Proiectez + MD&TRACK), `public/plan2.css` (Planificare). Toate sub `html.ui2`; fără `ui2` arată ca înainte.
- **⚡ Comenzi** (2026-11-30, neverificat duminică): `src/macros.js` (curățare, `toCommands`, trimitere HTTP / OSC / UDP / TCP,
  `runMacro`), legat în server.js (`startMacro` rulează fiecare pas prin `handleMessage` ca operator; `db.macros`, `macroRun` în
  stare; „la pornire” la `server.listen`). UI: ⚡ în bara de sus (`#bMacro`, `#macroPop`), editorul `#macroModal` (doar liderul).
  **„Acum pe ecrane”** (`#nowBar`, sub previzualizări): ce e pornit, cu ✕ pe fiecare strat.
- **Modulele în bara de sus (2026-12-04, 2026.12.4.21):** `railPlace()` / `setPlace()` în rail.js (`'top'` implicit, `'left'`, `'off'`; cheia `reverb.rail`), `html.railtop` în ds.css (același `#rail`, pus în `header.top` după `#dot`; `#modeChip` ascuns). Comutator: ⚙ Setări → „Unde stau modulele”. Verificat cu Playwright (Proiectez, Toate funcțiile, 1280 și 1512 px).
- **O singură interfață (2026-12-04, 2026.12.4.19):** `ui2` se pune mereu (control.html, planning.html); `setUi` și cheia `reverb.ui` nu mai există. Bara din stânga e pornită implicit (`railOn()` în rail.js: oprită doar cu `reverb.rail = '0'`), comutatorul e tile-ul `data-s="rail"` din ⚙ Setări (`lookStates`). CSS-ul vechi (fără `html.ui2`) a rămas în fișiere, nefolosit: se poate curăța. Verificat cu Playwright.
- **Etichetele în Editor (2026-12-04, 2026.12.4.18):** `renderEditorTags` (un rând), `pickEditorTags` (lista, cu `ask`), întrebarea de la `saveSong` pentru cântările fără etichetă (`tagAsked`), în control.html. Verificat cu Playwright.
- **Meniul „Unelte” al bibliotecii (2026-12-04, 2026.12.4.17):** `#bLibTools` în `.libbar` (control.html) deschide `ctxOpen` cu cele 7 unelte; butoanele vechi rămân în pagină, ascunse în `ui2`, și sunt apăsate de meniu. Verificat cu Playwright.
- **Bara de sus, varianta C (2026-12-04, 2026.12.4.16):** blocul „Bara de sus” de la sfârșitul `live2.css` (`.bmono`, `.msgbox::after` = REVERB gravat, liniile dintre zone ca `::before` pe `#bUndo` / `#bPhones` / `#aiTop`), `#churchMono` și iconița `#bScrT` în control.html. Verificat cu Playwright zi / noapte și pozițiile comenzilor la 4 lățimi.
- **Redesign, pasul 3 (spațiere), publicat 2026.12.4.15:** un bloc la sfârșitul `live2.css` (12 px între toate panourile, colțuri de 8 px). Rămase din pasul 3: bara de sus „ca în machetă” și uneltele rare la „Aspect”.
- **Performanță (2026-12-04):** `reverb-mark.css` (luciul o singură dată), `restVideo` în client.js + `PREVIEW` în main.html, `songWords` (WeakMap) în song.ts, `loadTagFilter.c` și `songWait` în control.html. Măsurat cu Playwright/CDP (scripturile din sesiune); pe MacBook-ul real neverificat.
- **💾 Stick pentru alte biserici + „Doar primește” (2026-12-04):** `receiveLibrary` în naslib.js (test), `exportForChurches` și `db.security.libraryReadOnly` în server.js (`/api/security` cu `{ exportTo, folders, libraryReadOnly }`), `#secLibRo` / `#secLibStick` în control.html. Probat cu două hub-uri de test (export cu folder ales, primire fără scriere înapoi). Neverificat pe un stick real / Windows.
- **📚 Biblioteca pe NAS (2026-12-04):** `src/naslib.js` (`mergeLibrary`, `mediaPlan`, `readNas` / `writeNas`; teste în `test/naslib.test.js`); în server.js `syncNasLibrary`, `db.security.libraryDir`, `db.songsGone` (`markGone`), `/api/security` cu `{ libraryDir, libraryNow }`; în control.html `#secLib`, `libState`. Probat cu două hub-uri de test pe același folder (cântări în ambele sensuri, cea mai nouă câștigă, ștergere propagată, fundaluri). **Neverificat pe NAS-ul real.**
- **Ferestrele de ecran (2026-12-04):** `hallRoom` / `hallNotWanted`, `controlWin`, plasare la `ready-to-show` și focus înapoi pe program, în server.js (secțiunea 🖥). NEVERIFICAT pe hardware (AirPlay). Editorul: `fillEditor` păstrează derularea și textul nesalvat (verificat cu Playwright).
- **Ordinea pe numere ține pasul cu Editorul (2026-12-04):** `arrangementIndexes` (un nume = toate blocurile lui), `remapArrangement`, `healArrangement` în song.ts (test); `eachOrder` / `healOrders` (`db.arrFixV`) și `saveSong` în server.js. Teste în song.test.ts și hub.test.js; repararea pe datele reale neverificată încă.
- **Engleza pe blocuri (2026-12-04):** `alignEnglish` în song.ts (test); `withEnglish` din server.js îl folosește; Editor → fila „Engleză” (`#songBi`, `drawBi`, `edEn`) în control.html; `#arrBi` mereu vizibil. „Pe telefon”: `#phQrApp` (aplicația online) + `#phQr4` (m.html). Verificat cu Playwright.
- **Cuvinte doar pentru trupă (2026-12-04):** `<<…>>` în rând (`BAND_PART` în song.ts: `hallLine` le scoate, `stripChords` / `chordLineToHtml` le păstrează fără semne; `toggleBandLines` le pune). Verificat cu Playwright (sală / scenă).
- **Rânduri doar pentru trupă (2026-12-04):** `isBandLine` / `hallLine` / `toggleBandLines` în song.ts (semnul „> ” sau rând doar cu acorduri și bare); main.html și miniaturile din control.html folosesc `hallLine`; Editor → clic dreapta „Doar pe scenă”. Teste în song.test.ts; verificat cu Playwright (sală, scenă, miniaturi).
- **Dubluri (2026-12-04):** `lyricLines` / `similarSongs` în song.ts (test); `mergeDuplicates` în server.js (op cu același nume, `db.dupMergeV`, rulat o dată din `prepLibrary`), butonul `#bDup`. Test în hub.test.js; probă uscată pe biblioteca reală de pe Mac mini (161 de dubluri în 135 de cântări), unirea reală neverificată încă acolo.
- **Biblioteca, clicuri (2026-12-04):** în `search()` din control.html: clic = `.libpv` (versuri sub rând), ＋ = `addSongToProgram` (întreabă la dublură), dublu-clic = redenumire pe loc (`input.ren`, `saveSong`). Verificat cu Playwright.
- **Momente scoase din bibliotecă (2026-12-04):** `notASong` / `binNotSongs` în server.js, rulat din `prepLibrary`; copia merge în `cos/`. Probat de mână pe hub-ul de test; readucerea din coș se face deocamdată din fișier.
- **Cântări pregătite singure (2026-12-04):** `prepBody` (import, `saveSong`) și `prepLibrary` (fundal, `song.prepV`, `db.autoPrep`, op `setAutoPrep`) în server.js; meniul Editare. Test în hub.test.js; verificarea din fundal probată de mână pe hub-ul de test.
- **Categoriile din Cântări strânse (2026-12-04):** `#tagToggle` în căsuța de căutare, `#tagFilter.folded`, cheia `reverb.tagsOpen` (control.html). Verificat cu Playwright.
- **„Scena obișnuită” → Aranjează (2026-12-04):** `slEdit` deschide o copie din `templates()[0]` filtrată după `display.stage`; `slCopy`/`slDirty`, salvare ca aranjare nouă. Verificat cu Playwright.
- **🧩 Aranjarea scenei** (2026-11-30): `public/stagelayout.js` (TYPES, templates, renderStage, StageEditor), db.stageLayouts /
  db.stageLayoutOn, editorul #slModal din Ecrane → Scenă. Verificat cu Playwright (editor, tragere, scena).
- **Bara din stânga (2026-12-04, 2026.12.4.2; verificată cu Playwright, oprită implicit):** `public/rail.js` (`railOn`, `setRail`,
  `go`, `mark`), stilul `#rail` / `html.rail` în ds.css, comutatorul în meniul Vizualizare (control.html); inclusă și în
  planning.html. `#lumini` / `#setari` în adresa Live deschid acel loc.
- **Redesign etapa 1, încheiată (2026-12-04, 2026.12.4.1 + web; verificat cu Playwright zi / noapte și telefon ca membru /
  coordonator, NU pe aparate reale):** paleta de stări și scara de colțuri în toate `<style>`; ziua ca sticlă
  (`html.ui2.light` în ds.css); sticla neagră a MD & Track la sfârșitul live2.css; „REVERB” gravat pe ce plutește (ds.css).
- Fundalurile concertului „El, Lumina lumii” (2026-12-04): 18 bucle video (1080p, 12 s, fără cusătură) făcute de noi cu
  `tools/fundaluri-concert/` (`shader.html` = lumină, raze, ceață, particule; `scenes.cjs` = câte o scenă pe moment;
  `node render.cjs still|video`). Fișierele `Concert-NN-….mp4` stau doar în `Documents/Betleem/media` de pe Mac mini, nu în
  repository. Așezarea, fundalurile și luminile pe momente au fost aduse prin `Documents/Betleem/adu` (vezi mai jos).
- Program adus din fișier (2026.12.4.34, verificat în simulator; din 2026.12.5.8 și `tracks` pe o cântare = track-urile
  puse la loc dintr-o copie, și `needs` = versiunea minimă, fișierul așteaptă în folder): `src/adu.js` (`applyProgram`,
  `programReport`; test `test/adu.test.js`); în `server.js` `bringPrograms()` citește `Documents/Betleem/adu/*.json`,
  `*.program` și `*.reverb` (extensii pe care versiunile mai vechi nu le ating) la pornire (după 8 s) și la
  `fs.watch`, pe o copie întâi, cu `libraryBackup()`, apoi `planToLive()` dacă serviciul e deschis. Textele doar pentru
  scenă ale unui moment: `it.texts` cu rânduri `> ` (sala nu le arată, scena da). Din 2026.12.5.11, pe o cântare:
  `clear: ['lights', 'lightFx', 'lightEnd']` (golește întâi legăturile de lumini, apoi pune ce e în fișier) și
  `arrangement` (ordinea proprie a cântării). Din versiunea de după 2026.12.5.11 (nepublicată încă), la nivelul
  fișierului: `mediaFolders: { fișier: folder }` (fundalurile care sunt în media și nu au încă folder intră în el).
  Un fișier nu poate schimba ordinile cu numere (`#3`) ale altor programe:
  când rescrii blocurile unei cântări, dă ordinea fiecărui moment în același fișier.
- Concertul din 20 decembrie, cum e scris acum (2026-12-05, verificat pe biblioteca de pe Mac mini): cele 11 cântări
  sunt exact ca în lista de la sfârșitul documentului „CONCERT colinde BB 2026” (cuvinte, secțiuni, ordine), toate
  momentele fără fundal și fără lumini (se scriu din nou, vezi planul de lumini și tema concertului). Uneltele stau pe
  Mac mini, în `Documents/Betleem/cache/concert/` (nu în repository, fiindcă lucrează cu versurile): `concert.txt`
  (textul documentului), `gen.mjs` (ia fiecare vers după numărul rândului din document sau din cântarea de acum, când
  cuvintele sunt aceleași, ca să rămână acordurile; verifică singur „cuvintele = documentul”; scrie fișierele pentru
  `adu` și `asteptat.json`), `verifica.mjs` (slide-urile din bibliotecă = cele așteptate; cu `--patch`, pe o copie).
  Starea de dinainte: `cache/concert-acum.json`, `cache/concert-acum2.json`, `library.backup-202612052055.json`.
- Pagina „Lumini” și jocurile (2026.12.4.33, simulator, MIDI fals): `#lightsView` în `control.html`; `showView('lights')`
  mută `#lightPanel` în `#lvHost` și înapoi (butonul ascuns `#toLights`, apăsat de `rail.js`); `lvRender` (programul cu
  etichete), `ltSectionMenu` (folosit și de rândul din MD & Track); jocurile: `#ltGames`, `GAME`, `gameStart/Stop/Tick`
  (un singur `setTimeout` până la următoarea schimbare); secțiunea cu puls / alternare pornește singură din `ltRun`; logica pură în
  `public/lightlane.js` (`gameStep`, `nextIn`, `colourScenes`).
- Rândul „Lumini” din MD & Track (2026.12.4.32, simulator, MIDI fals): `public/lightlane.js` (`forSection`, `pulse`,
  `darkScene`, `endStart`; test `test/lightlane.test.js`); în `control.html`: `#ltRow`, `renderLightTags`, `ltLane(t)` (chemat
  din `mt.onTime`, fără buclă nouă). Datele stau pe cântare: `song.lights` (existent), `song.lightFx`
  (secțiune → `bar4|bar2|bar|beat|half`, sau `ritm>idScenă` = două culori pe rând), `song.lightEnd`; operația `linkLight`
  din `server.js` primește `fx` și `end`.
- Luminile în tempo, un singur motor (2026.12.5.7, simulator, MIDI fals, o pagină și două pagini): `ltTrack(i, t, …)`
  hotărăște scena secțiunii, pulsul sau alternarea (`LL.parseFx`, `LL.alt`, `LL.pulseRate`); îl cheamă `ltLane` (track-urile
  din această pagină) și `ltRun` (un singur `setTimeout`): ceasul track-urilor care cântă pe alt calculator (`MDR`, din
  `mdState`, care duce acum și `item`) sau, la cântările fără track-uri, un ceas liber din tempo-ul cântării (`gridOf`).
  `ltAltAsk` = „Alternează cu altă culoare…” din `ltSectionMenu`; `fxShort` scrie eticheta („⇄ Albastru”).
- „Automat” la Fundaluri (2026.12.4.29, verificat în simulator): `src/dress.js` (`dressProgram`, `bgSets`, test
  `test/dress.test.js`) alege fundalul cântării și pe cel de pe refren / bridge; operația `dressProgram` din `server.js`
  (în UNDOABLE) le scrie în `it.background` și `it.slideBgs`; butonul `#bDress` din `control.html`.
- MD & Track în bara de sus (2026.12.4.26, verificat în simulator la 1180–1920 px, nu pe aparate): `showView()` din
  `control.html` mută `.mbar` în `header.top` înaintea `.transport` și pune `body.md-top` (ascunde comenzile de proiecție);
  aspectul strâns e în blocul „MD & Track în bara de sus” de la sfârșitul lui `live2.css`. Pad-ul pornește cu ▶ doar dacă
  `prefs.padWithPlay === true` (butonul `#padWith` „cu ▶” din banda Pad a mixerului); implicit e oprit.
  Urmează: spațierea pe module, bara de navigare din stânga (macheta aprobată ca direcție), apoi Pasul 3 securitate.
- (istoric) Redesign etapa 1, prima parte: `icons.css` = singurul set (Lucide, 143);
  etichetele statice din control.html / planning.html trecute pe `<i data-ic>`; Setări pe grupe (`.set-groups`, 5 secțiuni);
  Propuneri în meniul Ajutor. Planul și deciziile: sidebar cu 4 module + Asistent + Setări (macheta aprobată ca direcție),
  apoi telefonul (ramura `telefon-nou`). Pasul 3 securitate: decis = nume `<biserica>.reverbw.com` (DNS la Hostinger,
  API `PUT/DELETE /api/dns/v1/zones/{domain}`) + certificat propriu pe hub, telefonul vorbește direct pe Wi-Fi; încă nescris.
- **🧩 Scena pro + import ProPresenter (2026-12-06, 2026.12.6.3; verificat cu Playwright pe Stage-ul real al bisericii):**
  elementele din `stagelayout.js` au `font, fit:'fill', upper, border, borderColor, radius, rot, opacity, secBg, remain, total`
  (salvate de `cleanStageLayout`); tipuri noi `nextgroup`, `box`. `readStageLayouts` în `src/ppconfig.js` citește
  Configuration/Stage (legături: 10 text slide {1 următorul, 2 notițe}, 15/16 secțiunea, 4 ceas, 3 timer, 11 mesaj,
  18 playlist, 22 număr slide-uri, 6 ecran de ieșire → mirror); `POST /api/import/propresenter-config {only:'stage'}` și
  butonul „Din ProPresenter”. Test: `test/ppstage.test.js`.
- **🎚 Auto completează restul cântării (2026-12-06):** `fillGaps` în `public/cue-map.js`, folosit în `aiCues` (control.html).
- **📁 Subfoldere, Anunțuri / Predici, motion pe categorii (2026-12-06, 2026.12.6.2; verificat cu Playwright):** un folder
  poate avea un nivel de subfoldere („Motion/Cathedral”, `cleanFolder` în `src/mediasort.js`). Sub rândul de foldere apare
  rândul subfolderelor (Toate + fiecare). **Anunțuri** și **Predici** sunt mereu în rând (pozele pentru un slide, nu
  fundaluri). Butonul „Aranjează N filme” (doar când sunt ≥4 filme fără folder) → `POST /api/media/sort-motion` pune filmele
  fără folder în `Motion/<pachet>` după nume (`motionPack`); ce era deja într-un folder rămâne. Redenumirea unui folder
  mută și subfolderele (`renameFolder`). Teste: `test/mediasort.test.js`.
- **📁 Foldere la Fundaluri + ⇪ media din ProPresenter (2026-12-03, 2026.12.3.5; verificat cu Playwright pe un ProPresenter
  de probă, nu încă pe cel real de 27 GB):** `db.mediaFolders` (fișier → folder, foldere virtuale: fișierele rămân în
  media/), `/api/media/folders`, `/api/media/folder`, `/api/import/propresenter-media` + `importProMedia` (server.js),
  `readMediaPlaylists` / `findMediaFile` / `readMediaConfig` (ppconfig.js, test); control.html `#bgFolders`, `moveToFolder`,
  `lazyVideos`, a treia bifă în `bPro`; `#qCollect` = scurtătură la `lCollect`.
- **💝 Colectă** (2026-11-29): Ecrane → „Versuri sus + QR” pe cântarea aleasă (it.collect, stratul `colecta-qr`, db.collectQr);
  „📷 Schimbă QR-ul” o dată pentru toate. **📖 Biblia**: numărul versetului sus, ambele traduceri egale, referința jos. Verificat cu Playwright.
- Slide-urile în listă arată ca în ProPresenter (2026-11-28): ecrane mici 16:9 cu fundalul și fontul de pe proiector,
  bandă colorată dedesubt cu numărul și secțiunea, „PE ECRAN” pe cel live (stilul `#pp-slides`).
- Programul și Cântările se ascund cu mânerul ‹ / › (bară subțire, clic = înapoi); retragerea automată pe ecran e opțională ( `.main.auto`, stilul `#pp-rails`,
  oprire din Vizualizare). Dublu-clic pe previzualizare pornește/oprește proiectorul sau scena (`screenHere`/`closeScreen`,
  `S.screensOpen`, `outputEvents` în client.js); punct verde = ecran pornit. Neverificat pe Mac mini.
- Versuri, Biblie, PowerPoint și PDF (pe Mac prin Keynote, pe Windows prin PowerPoint, altfel prin randarea proprie),
  ProPresenter și FreeShow (import), Canva (neverificat cu cont real).
- Fundaluri: 15 imagini și 4 video incluse, ale tale și ștergere în coș cu anulare.
- Bara de sus: **⏻ Ecran gol** (merge și cu Esc), **🖥** (arată sau ascunde previzualizarea ecranelor), **⏱**
  (numărătoare cu fundal) și **mesaj** pe sală, pe scenă sau peste tot.
  Slide-urile se schimbă cu Spațiu / → / ← și cu clic.
- Ecran de scenă ca în ProPresenter (2026-11-28): slide-ul următor pe toată lățimea sub versuri, „În program” pe un rând lung jos.
- ⌘C / ⌘V pe slide-uri (mai multe cu ⇧/⌘-clic), și între cântări (`pasteSlides`). Editorul ✎: scrii direct pe slide, se salvează la închidere.
- Aranjamente ca în ProPresenter: rândul „Secțiuni” + aranjamente cu nume pe cântare (`song.arrangements`, `it.arrangementName`).
  Nume standard Verse/Chorus/Bridge (🏷, `db.labelStd = 'en'`). ✂ Rupe slide-ul în editor (`breakSlide`). Neverificat pe Mac mini.
- Ecran de scenă cu **timerul slujbei**: suma minutelor din plan, pornește la prima cântare, galben la 5 min,
  portocaliu la 3 min, roșu care pulsează când trece de timp.
- Selector de program cu **+** pentru import rapid din PCO. Lista de servicii se strânge când începe slujba.
- 📱 **Telefoane**: cod QR care deschide pe telefon programul și cântările cu acorduri, live.
- 🎤 **Modul Predicator** (`live.html?v=pred`, al treilea QR din 📱, cu PIN propriu și „↻ PIN nou”): slide-ul de
  acum și următorul, notițele din Planificare, timpul rămas, butoane mari ◀ ▶. Merge și cu un clicker sau cu
  tastatura. Poate mișca doar slide-urile predicii și nu trece în alt moment. În regie apare
  „🎤 Predicatorul · Preia” în bara de sus. Rolul `preacher` e pe server (`sermonIndex`, `case 'preacher'`).
  Neverificat pe telefoane reale.
- 📥 **Primite**: fișiere trimise de pe telefon (QR) sau prin AirDrop.
- Mod zi și noapte (☀), mod rapid pentru calculatoare slabe, Setări în carduri.

- **Tranziții text** (23 nov): `tr` (cut/fade/crossfade/dissolve) și `trDur` în setările ecranului (`cleanDisplay`), pe cântare
  și pe slide (editorul de slide). `swapText` în main.html (stratul vechi `.txt.ghost`). Imaginile fără tranziție proprie
  folosesc stingere. Verificat în browser.
- **Acorduri pe toate secțiunile** (23 nov): `fillChords` / `chordsOnSameSyllables` / `syllableStarts` în song.ts (test),
  apelat din `normalizeImported` (toate importurile), din ♪ (editor, local) și din jobul ♪ al bibliotecii (`src/chords.js`,
  care acum încearcă și alte site-uri prin `searchLyrics`). Unealta asistentului `fill_chords`.
- **Fereastra de proiecție pe Mac**: dacă macOS o ține sub bara de meniu (aplicație instalată înainte de 22.10), hub-ul
  deschide propria fereastră cu `enableLargerThanScreen` și o parchează pe cea veche (`coverFor` în server.js). Neverificat pe Mac.

- **🧱 Straturi și 🏷 Props** (23 nov): `public/layers.js` (renderLayers + LayerEditor, aceleași pe proiector și în editoare);
  `cleanLayers`, `slideLayers`, `saveProp/deleteProp/toggleProp/propsOff` în server.js (cu ↶); `it.layers` (toată cântarea),
  `it.slideLayers[n]` (un slide), `db.props`. main.html: #lyUnder, #lyOver, #props. Verificat în browser.
- **Acorduri cu literă mică și secțiuni pe același rând** (23 nov): `chordName`, `splitInlineLabels`, `needsChordCleanup`
  în song.ts (test); curățare o dată la pornire (`db.migrated.chordLines`).

- **⇪ Import ProPresenter** (23 nov): `src/propresenter.js` (cititor protobuf mic + RTF, câmpurile din
  greyshirtguy/ProPresenter7-Proto, MIT; .pro6 XML), `/api/import/propresenter`, `/api/songs/same` (avertisment la cântare
  nouă), butonul ⇪ în Bibliotecă. Test cu fișiere generate; neverificat pe fișiere .pro reale.

- **MD&TRACK grilă + Ableton** (24 nov): `grid()`, `snapT`, `timeHtml` în control.html; `src/ableton.js` (markere, tempo
  cu rampe, măsura; fapte din dawtool, BSD-3, cod propriu), `/api/import/ableton`, butonul ⇪ Ableton. Test cu seturi generate.
  Track-ul **„Versuri”** din .als (4 dec): `lyricClips` în `src/ableton.js` (clipuri: nume + poziție), `lyricCues` în
  `packages/core/src/song.ts` (rând → slide, în ordine), `alsLyrics` în control.html (alege markerul cântării într-un set
  cu tot concertul). Teste: `test/ableton.test.js`, `packages/core/test/song.test.ts`. Verificat cu setul Concert 2026
  (Noel: 25/25 slide-uri, ±0,05 s, într-o copie de test a hub-ului); nepublicat.
- **✍ Corectare text** (24 nov): `/api/songs/fix` (AI local/Claude; păstrează acordurile, respinge rândurile schimbate prea
  mult), automat la cântare nouă, butonul ✍ în Editor. Verificat cu un AI de probă.

- **📱 Aplicația de telefon** (24 nov): `public/m.html` (Planificare în iframe, Proiectez slide-uri/acorduri, MD&TRACK prin
  mesajele `md` / `mdState` / `mdAsk`, doar transmise de hub, fără salvare). Aplicația iPhone veche (`apps/ios`, ușa spre `/m.html`)
  a fost scoasă pe 29 dec. 2026: o înlocuiește `apps/mobile` (vezi sus, „Aplicația de telefon”).

- **Un singur QR pentru telefoane** (2026.11.24.11): Live → 📱 arată un cod spre /m.html; m.html are ecranul „Ce faci azi?”
  (#who: app / musician → live.html?v=chords / lyrics → live.html / preacher → live.html?v=pred cu PIN), ținut minte în
  localStorage `m.who`; ⇄ în m.html și live.html (m.html?alege=1) schimbă rolul. Verificat în Playwright (iPhone 13).
- **Toată piesa pe ecran** (2026.11.24.22): `public/fit.js` (fitWhole/unfit: coloane + cea mai mare literă care încape);
  live.html (#lyrics) și m.html (#sChart) îl folosesc când „Urmează ecranul” e debifat. Verificat în Playwright (iPhone 13).

- **🎭 Looks** (2026.11.24.14): db.looks [{id,name,main,stage?,background?,props?}] + db.lookOn; mesaje saveLook (take:{stage,background,props}),
  applyLook, deleteLook, itemLook (it.look → aplicat la `go`); 3 Looks de start; undo. UI: #qLookSel în bara rapidă, #looksBox în ⚙ Ecrane.
  Asistent: apply_look. Test: hub.test.js „🎭 Looks”. Verificat cu Playwright.

- **📦 Pachet pentru alte biserici** (2026.11.24.16): server.js `buildPackage` (ditto din aplicația care rulează + hub-ul curent
  + hub/starter/library.json doar cu cântări) în Documents/Betleem/descarca; linkuri `db.shares` (token, expiră), `/api/shares`
  (lider, nu prin ușă), `/api/descarca[?t]` + `/descarca.html#t=` (și prin ușă; ghicirea = blocare). UI: ⚙ → 📦.
  Construirea pachetului e **neverificată pe Mac** (în teste: doar linkurile).

- **Reverb online, pasul 1** (2026-11-24): baza de date Supabase cu biserici, rețele, roluri (coordonator/lider/membru),
  cântări (biblioteca rețelei citită de bisericile ei), programul ca document, telefoane separat, linkuri (doar amprenta).
  Reguli RLS testate (`supabase/tests/cine-vede-ce.sql`). Încă nelegată de aplicație. Detalii: docs/PLANIFICARE-ONLINE.md.

- **Engleza lângă cântare (2026.11.28.16, verificat în browser):** 🇬🇧 în Bibliotecă (caută pe web / lipești) → `song.en`
  (`setEnglish` în server.js); folder virtual „Bilingv” (`/api/tags`, `tagMatch`); 🌐 Bilingv lângă aranjament
  (`itemBilingual`, `withEnglish()` în server.js pune `slide.second` pe secțiunea cu același nume; main.html `.v2.en`).
  Căutare web RO+EN (`websearch.js`), acorduri din chord charts (`extract.js`, netestat pe pagina reală: proxy-ul blochează).

- **Clic / dublu-clic + „Gol” (2026.11.28.17, verificat în browser, test în hub.test.js):** op `cue` (`live.cue`, `cueSlides`)
  = doar scena (stage.html îl arată cu „Doar pe scenă”); `go` = sala; `live.pre` = slide-ul Gol (main.html fără text,
  stage arată „Urmează” primul slide); `screensUp()` în control.html deschide ecranele singure. Miniaturile (`own()`,
  `.txt.scr`) copiază stilul din main.html; `/api/slides/:i` dă slide-urile ca pe ecran (cu engleza).

- **Posturi pe fiecare program + insistență (2026.11.28.18, verificat în browser; test în plan.test.js):** `src/plan.js`
  `needFor`, `placesOf`, op `setNeed` (`s.need`, posturi `optional`), `urgency` (0–3), `timeLevel` (pentru culorile
  timpului, încă nefolosit pe ecrane). planning.html: ✕ / ✕ tot / ＋ în `renderTeamFor`, grila lunară cu „—”, bifa
  „opțional”. Reverb online (`apps/web/index.html`, gh-pages): același lucru + `.mineCard.u1/u2/u3`, `nag()`, „📲 Amintește-i”,
  migrarea `doc.posV = 2` (Camera 1/2, Chitară 2…). Verificat cu o copie falsă a Supabase (fără date reale).

- **Seara 28.11 (Reverb online publicat; hub 2026.11.28.19 nepublicat până se reconectează MacBook-ul):** `apps/web/index.html`
  `.tabs` fix sus sub 980px; `songSheet()` (#songPick); `lyricsOk()` + `#pinSet` (op `setLyricsPin`, `doc.lyricsPin` = sare +
  SHA-256; e o încuietoare, nu securitate: drepturile reale rămân rolurile); `setViewOnly` / `doc.viewOnly` (user_id) +
  `viewOnly()`. Hub: `.tmr` pe momentul de pe Live (control.html), `#drift` și `time.t0–t3` în planning.html, `#pTime.t1/t2`
  în live.html. Verificat cu Playwright (Supabase fals pentru Reverb online).

- **▤ Structura cântării în Editor (Reflow, 2026-12-03, 2026.12.3.2, verificat cu Playwright + test hub):** control.html
  `drawStruct()` / `#songStruct` / `#edMode` (Structură | Text, `reverb.edMode`), Editorul vizibil și în Proiectez; hub op
  `reflow` (server.js, folosește `splitAtSlide`; unirea cu `core.joinSections` + `core.collapseArrangement`), în UNDOABLE;
  song.ts: `sectionSpans`, `joinSections`, `collapseArrangement` (test în packages/core/test/song.test.ts).
- **Programare (Reverb online, 2026-12-03, verificat cu Playwright pe iPhone 13 și laptop, Supabase fals cu datele reale):**
  `apps/web/index.html`: `drawTodo()` (cardurile ca butoane pe telefon, `.side[data-todo]`), filtrele `#gFilt` (`G.filt`,
  `rv.gfilt`), `#gNew` (compunătorul `#gTools.open`), `G.mineBy` + „tu: …” în `serviceCard`, `.pseg` Program | Echipa
  (`G.seg`), `drawGrid()` Oameni pe duminici (`#gView`, `#gGrid`, `G.gdep`), `answer()` comun pentru `#gMine` și Echipa.
- **Prezentarea predicatorului din Reverb online:** `preachBox()` / `attach()` în apps/web/index.html, RPC `reverb_plan_attach`
  + bucket `prezentari` (migrarea 20261128210000, testată pe un Postgres local cu tabele de probă; **neaplicată încă în
  Supabase**). Hub: `cloudFiles()` în server.js (după sincronizare, în 📥 Primite; **neverificat cap-coadă**), badge 🎨 în control.html.

- **🔎 Import verificat (2026.11.28.19):** `src/showcheck.js` (analyzePptx, pdfPageCount; test showcheck.test.js cu
  test/fixtures/proba.pptx), server.js `systemFonts`, `installUserFonts`, `prepareShow`, antetul `x-betleem-report`;
  importer.js `importReport` + nota de tranziții (EXACT / TNAME). Verificat cap-coadă cu LibreOffice aici (Linux).
  **Neverificat pe Mac / Windows** (instalarea fonturilor în sistem, PowerPoint înaintea Keynote).

## 2026-12-01 (Supabase: aplicat; codul și pagina: așteaptă push pe GitHub)
- **Supabase, aplicat azi:** `reverb_preacher_files` (rămăsese neaplicată din 28.11: bucket `prezentari`, `reverb_plan_attach`,
  `reverb_plan_propose`, `reverb_plan_offer`, `reverb_plan_answer` nou), `reverb_notify_cron`, `reverb_network_library`,
  pg_net mutat în `extensions` + index `song_skips` (`20261201110000_reverb_advisors.sql`). Funcția `reverb-notify` v2.
  Testele RLS (`cine-vede-ce`, `biblioteca-retea`) rulate pe baza reală: corecte. Advisors: doar avertismente așteptate
  (funcții SECURITY DEFINER care verifică singure apartenența; tabele doar pentru funcții; protecția parolelor scurse e
  irelevantă, intrarea e prin link).
- **📥 Fișierele predicatorului:** încă neverificat cap-coadă. Cheia „Calculatorul bisericii” (Betleem, făcută 1.12) n-a fost
  folosită de niciun calculator (`hub_devices.last_seen` gol). `cloudFiles` reîncearcă un fișier eșuat abia la următoarea
  schimbare a programului.
- ⏰ **Amintiri de pe server de 3 ori pe zi** (`supabase/functions/reverb-notify/nag.ts` + acțiunea `cron` în `index.ts`;
  migrarea `20261201090000_reverb_notify_cron.sql`: `push_nag`, `cron_secret` în `app_secrets`, job pg_cron „reverb-notify”).
  Ziua dinainte și ziua serviciului, locurile „pending”, o dată dimineața / la prânz / seara; plus „Ai fost programat” pentru
  toate bisericile. Test: `apps/local-hub/test/notify-nag.test.js`. **Neaplicat în Supabase, neverificat pe telefon.**
- 📚 **Biblioteca rețelei** (migrarea `20261201100000_reverb_network_library.sql`; apps/web: `ownLibrary`, `libNew`, `libTake`,
  `forkTo`, `#sNewLib`). Test RLS: `supabase/tests/biblioteca-retea.sql`. Verificat local cu PostgREST + pagina (captură).
  **Neaplicat în Supabase.** Hub-ul altei biserici primește copiile prin `songsPull` (aceeași biserică), fără schimbări în hub.
- Testele SQL se pot rula local: Postgres 17 + PostgREST din Homebrew, peste o imitație mică a Supabase (auth, storage, cron).

## MD&TRACK (`public/control.html`, `public/music.js`, `public/pitch-worklet.js`, `public/voice.js`)
- ⏭ Pe track-uri: tras cu două degete dincolo de capăt = „Urmează: …” → cântarea următoare / de dinainte; ciupit în afară pe toată cântarea = Tot programul sus (`laneOver`, `goSong`, `edgeTab`). Verificat cu Playwright. ⏱ ❚❚/■ opresc și click-ul (`metHold`).
- Bara de sus: ton, titlu, play/pauză, secțiunea anterioară și următoare, măsura, BPM, click.
- Mixer digital: fadere cu numele dedesubt, mute, solo, pan, **rutare pe ieșirile plăcii de sunet**, track nou,
  click și pad pe ieșiri separate (neverificat pe placă reală).
- Tempo schimbă viteza tuturor track-urilor, iar tonul schimbă tonul tuturor (pitch-shift; calitate neverificată).
  Click-ul e sincronizat cu track-ul.
- Secțiuni: marcaje vizibile pe track. Clic pe o secțiune sare acolo la măsura următoare. Structura cântării se
  poate copia sau rearanja din etichete.
- „Învață cue-urile” e **manual**: apeși pe slide-uri în timp ce asculți.
  „Secțiunile din track-ul de cue” e **AI**: ascultă ghidul vorbit și pune marcaje. **Nu merge încă la proprietar**:
  descărcarea Whisper rămânea la 0%, iar track-ul trebuie să aibă „Cue” sau „Guide” în nume.
- Comenzi vocale (sări la refren, oprește tobele) și microfonul MD de pe o intrare a plăcii, pentru talkback
  (neverificat).
- 🎧 **☁ Pentru repetiții** (meniul de unelte MD&TRACK; `src/rehearsal.js`, `public/rehearsal.js`, `test/rehearsal.test.js`):
  trimite track-urile cântării comprimate în Reverb online (bucket privat `repetitii`, tabelul `song_audio`, prin
  `reverb-hub` audio*). Doar Mac (afconvert). Urcarea reală de pe calculatorul bisericii: **neverificată**.
- 🧭 **Cronologia programului** (2026-12-04/05, versiunea 2026.12.5.6; `public/program-timeline.js`,
  `test/program-timeline.test.js`): butonul ▦ din bara MD&TRACK, oprit implicit. Tot programul pe o axă (cântările cu
  track-uri, momentele cu minutele planificate, pauzele), riglă de măsuri + riglă de timp, Tot programul / Muzică / Trecut /
  Rămas, selecția; zoom ca în Ableton; tras de bloc = pauza, de margini = tăieri, de colțuri = fade-uri, spre stânga =
  crossfade; clic dreapta = ce se aude în pauză, trece singură / așteaptă, bucla de final. Setările stau pe moment în
  `it.tl` (UNDOABLE). ▶ merge prin program doar cu cronologia pornită; „⟲ Bucla de final” se învârte la final până o lași.
  **Crossfade-ul e fade-out urmat de fade-in (o singură cântare în motor), nu suprapunere. Neverificat cu urechea, pe Mac
  mini și pe placa de sunet.**
- 〰 **Curba de volum pe program** (2026-12-07, punctul 9 pasul 1, versiunea 2026.12.7.9): butonul „〰 Volum” din bara
  cronologiei. Clic pe track-urile unei cântări = un punct; tras (sus = tare, jos = încet; pe bătaie, Alt = liber);
  dublu-clic = scos; clic dreapta = „Fără curba de volum”. Puncte `[t, g]` în `it.tl.vol` (secunde de la începutul
  blocului, 0–1 din nivelul mixerului, cel mult 32; `cleanVol`, `envAt`, `addVolPoint`, `moveVolPoint`); motorul:
  `Multitrack.setEnv` (încă un nivel lângă cel al fade-urilor; așteaptă cât rulează rampa unui fade). Se aude doar cu
  cronologia pornită; oprită = nimic schimbat. **Neverificat cu urechea și pe placa de sunet.**
- 〰 **Curba de volum pe fiecare track** (2026-12-07, punctul 9 pasul 2, versiunea 2026.12.7.12): „〰 Volum” are trei stări
  (oprit → program → track-uri). Pe track-uri, rândurile cresc (~24 px fiecare, cu numele), fiecare track are linia
  lui. Stă pe cântare în `stem.env` (secunde de track, 0–1 din nivelul din mixer), merge cu cântarea în orice program
  și **se aude și cu cronologia oprită** (e aranjamentul cântării); fără puncte nu se schimbă nimic. `setStems` o
  păstrează (curățată cu `cleanVol`); mixerul nu o pierde când salvează. **Neverificat cu urechea și pe placa de sunet.**
- ✂ **Bucăți pe track-uri** (2026-12-07, punctul 9 pasul 4, versiunea 2026.12.7.17): „✂ Bucăți” în bara cronologiei (oprit implicit, ținut minte
  pe calculator; nu e pornit odată cu „〰 Volum”). Fiecare track al unei cântări e un rând de bucăți (`public/clips.js`):
  - **Ce faci cu mouse-ul:** tras = mutat (pe bătaie, Alt = liber); marginile = scurtat; dublu-clic = tăiat (recunoscut
    după timp și loc); Delete = scoasă.
  - **Clic dreapta:** taie aici, repetă imediat după, scoate, readu track-ul întreg.
  - **Cum se ține:** `stem.src` = originalul, nu se atinge; `stem.clips` = `[{ at, a, b }]` (de la `at` în cântare cântă
    `a..b` din fișier; fără suprapuneri; cel mult 64).
  - **Ce se cântă:** `stem.file` = un WAV făcut în pagină din original, la rata lui, cu treceri de 5 ms la marginile
    bucăților. Numele vine din bucăți, deci aceleași bucăți refolosesc fișierul. Forma de undă e trimisă hub-ului imediat.
    Motorul de redare nu s-a schimbat.
  - **Ce păstrează bucățile:** serverul (`setStems`, și calea AI) le ține doar dacă originalul e în media. Mixerul,
    curbele, ghidul și adăugarea de track-uri le păstrează. Track-urile aduse de pe alt Reverb (`trackpull`) aduc și
    originalul.
  - **WAV-urile făcute rămân în media** (pentru „Anulează”).

  Verificat pe hub-ul de test cu Playwright:
  - tăiat la 0:24 → mutat la 0:33 → WAV de 69 s, liniște în gol;
  - scoasă → Anulează → readus întreg;
  - 1280 / 1512 / 1920, zi și noapte, fără erori.

  **Neverificat cu urechea și pe placa de sunet.**
- 🎙 **Ghidul înregistrat sau adăugat pe cronologie** (2026-12-07, punctul 9 pasul 3, versiunea 2026.12.7.16): pe blocul unei cântări
  cu track-uri și fără ghid apare „🎙 Ghid”; același meniu e în clic dreapta. Ce face:
  - **Înregistrarea:** microfonul MD (`prefs.mdIn` / `mdCh`) în același `AudioContext` cu motorul (`rec-worklet.js`).
    Locul pe cântare = cadrul ceasului audio + decalajul ceas→cântare (mediana perechilor luate la 200 ms) − întârzierea
    microfonului (`getSettings().latency`).
  - **Track-ul nou:** `placeTake` îl face cât cântarea, WAV mono 16 biți, `stem-<id>-ghid-voce-<t>.wav`, cu numele
    „Guide (voce)”; celelalte ghiduri trec pe mut.
  - **Reînregistrarea:** peste un ghid înregistrat aici înlocuiește doar bucata nouă (treceri de 10 ms).
  - **Taste:** Spațiu = gata (nu schimbă slide-ul), Esc = renunță.
  - **Când se oprește singură:** la o săritură în cântare.
  - **Când nu pornește:** la viteză diferită de 100 %.
  - **Fără microfonul MD:** microfonul obișnuit.
  - **Celelalte opțiuni din meniu:** fișier de ghid (`addStems`), Click + Guide automat (`buildAroundRecording` /
    `makeGuideTracks`).

  Verificat pe hub-ul de test cu microfonul simulat al Chrome: bipurile au căzut la 0,49–4,0 s din 60 s; reînregistrarea
  0:00–0:02; Esc nu schimbă nimic; 1280 / 1920, zi și noapte, fără erori. **Neverificat cu un microfon adevărat și pe
  placa de sunet.**
- ⏱ **Click + Guide automat, A1 și A2** (2026-12-07, 2026.12.7.18; `docs/CLICK-GUIDE-AUTO.md`):
  - **Modelul:** `public/click-guide.js`:
    - harta: `cleanMap`, `makeGrid`;
    - click-ul: `clickPlan`, cu pragul de 104 BPM;
    - ghidul: `guidePlan`, `voiceName`, `prepVoice`, `renderTracks`;
    - setlist-ul: `mapBadge` (5.6); importul Ableton: `mapFromAls`.
  - **Sunetul:** „Profesional” în `click-sounds.js`.
  - **Track-urile făcute:** `renderGuide` (guide.js) folosește modelul în `makeGuideTracks` și `buildAroundRecording`.
    Fișierele au „(Reverb)” în nume.
  - **Harta:** `song.trackMap` vine prin `trackBase` cu `map` (server; `was` = tempo-ul din bibliotecă) și ajunge în
    starea setlist-ului și în `trackpull`.
  - **Motorul:** `clickCfg` primește `grid` și `pos` (locul fiecărui timp în măsură), iar `StemCore.renderClick`
    accentuează după `pos`.
  - **Pagina:** rigla, `timeHtml`, `snapT` și punctele de timp urmează harta.
  - **Teste:** `test/click-guide.test.js` și testul cu 2/4 din `click-stage3`.
  - **A3 (2026-12-07, 2026.12.7.23): harta din sunet.** `public/beat-map.js`:
    - din click-ul pachetului: `clickTicks`, `accentOf`, `clickMap`;
    - din muzică: `onsetCurve`, `localTempo`, `trackBeats`, `robustLine`, `alignShift` (`ALIGN_BIAS` 2,5 ms), `analyzeMix`;
    - harta: `tempoSegments`, `segmentsToMap` (locul schimbării ales după muzică), `polishRamps`.
    - Rulează în `stem-prep.worker.js` (op `clickmap` / `mixmap`), prin `beatMapOff` din music.js (cache în
      localStorage, după numele și lungimea fișierului).
    - Folosită de `detectTrackBeat` (când track-ul e Click) și `buildAroundRecording` (calea veche rămâne de rezervă).
    - Teste: `test/click-guide-auto.test.js`. Cele 7 cântări ale concertului: tempo corect; bătăile din muzică 100 % la
      ±15 ms de click; măsura 1 bună la 5 din 7.
  - **Cue-urile după muzică (2026-12-08, 6.7, 2026.12.8.4):** partea 1 (R1, R4–R8); pe cele 7 cântări: 34 din 84 de cue-uri.
  - **A4 + A5 (2026-12-09):** `public/downbeat.js` (timpul 1 din lovitura de jos + schimbarea de acord: 6 din 7 față de
    accentul click-ului), `public/cue-rules.js` cu toate regulile 6.7 (R1–R10: croma, Instrumental, refrenul din nou,
    repetările aliniate timp cu timp → măsurile de 2/4 intră în hartă, Outro, Ending), într-un Worker.
    Pe datele din Ableton: **65 / 84** cu grila exactă (Ableton: 64), **59 / 84** doar din muzică (detalii în
    `docs/CLICK-GUIDE-AUTO.md` 6.7). „Click + Guide” arată o singură propunere (`#cuePop`: tempo, măsura, timpul 1 cu
    ± un timp, pre-roll, secțiunile cu motivul), „▶ Ascult cu click-ul nou”, „✓ Pune-le”; face doar ce lipsește din
    pachet (doar pe buton și la asistent).
  - **Structura și slide-urile singure (2026-12-09, decizia proprietarului):** la importul track-urilor pe o cântare
    fără slide-uri puse, Auto pune singur secțiunile (ghid → vocea cântată → muzica) și slide-urile pe voce, fără
    confirmare; mesaj cu rezumatul, ce lipsește și „Anulează”. Așteaptă ■ dacă ceva cântă sau cântarea e pe ecran;
    semnele puse de mână rămân.
  - **Mix cu ghid vs track-uri separate (2026-12-16):** la import, mixul „Instrumental + Guide + Click” intră pe mut când
    pachetul are și track-uri separate cu instrumente (`public/stem-pick.js`, `stemsFor`, `addStems`). La transpunere,
    dacă se aude doar mixul cu ghid, un mesaj oferă track-urile separate din media (`/api/stems-alt`) sau avertizează.
    Verificat pe hubul de test 4613 cu „O, cine” și „WHY GOD?” (rezultatul e cel pus de mână pe hubul real); importul
    din folder e verificat doar prin teste, nu cu un pachet real.
  - **A6 fără proprietar (2026-12-10):** pe 13 cântări cu track-uri, Auto față de cue-urile de pe hubul real: 37/74
    secțiuni la ± 1 s, 45/74 la ± 2 s (tabel în PLAN). Reparat: Auto pe cântarea greșită, click-ul înjumătățit,
    numele din voce, fără versuri unde vocea tace. Cântările din program fără slide-uri primesc Auto în orele libere
    (neverificat în browser).
    **2026-12-12:** regulile 6.7 (`planSections`) încercate și în Auto, pe toate 13: fără câștig (24/62 față de 25/62 pe
    referința nouă) și cu ~35% mai lent, deci nu sunt pe master (tabel în PLAN). Fără Vocals, slide-urile erau deja
    împărțite pe măsuri; lipsesc secțiunile pe care ghidul nu le anunță.
    Pre-roll: `trackMap.preroll`, vocea primei secțiuni peste numărătoare (testat în motor, nu cu urechea).
  - **Neverificat cu urechea și nici pe o cântare reală în aplicație** (verificat pe hubul de test cu un track sintetic:
    timpul 1 găsit la 0,49 s față de 0,5 s, ± un timp, „Pune-le”, harta cu pre-roll, ▶). A6 nefăcut.
- ⏱ Sunetul de click **„Sec (studio)”** (2026-12-05, 2026.12.5.6): tic de lemn foarte scurt și uscat, accent mai sus
  pe 1, sintetizat (fără mostre). Neverificat pe placă și în căști.

## Adăugate pe 22 noiembrie (pașii 3–20)
- **Secțiuni automat** (MD&TRACK, butonul „✦ auto” din rândul Secțiuni sau din ⋯):
  - găsește singur track-ul cu ghidul vorbit (după nume sau ascultând care track e aproape mereu liniștit);
  - îl ascultă cu Whisper: descărcarea arată progresul real și se oprește cu un mesaj clar dacă internetul cade;
  - dacă vocea nu se poate folosi, ia pauzele din ghid ca locuri și numele din ordinea cântării;
  - marginea stângă a unei secțiuni se poate trage; harta rămâne pe cântare.
  - `public/voice.js` (speechBursts), `aiCues` în control.html.
- **Track virtual** pentru cântările fără track-uri (`public/guide.js`):
  - click + pad în ton + ghid vorbit, cu o măsură înainte de fiecare secțiune, plus numărătoare la început;
  - harta e în măsuri (`song.guide`) și se construiește live cu tastele 1–9 sau cu clic dreapta → „Pune aici”;
  - vocile vin din Documents/Betleem/ghid (sau din ghid-voci.zip, dezarhivat singur); fără ele vorbește vocea calculatorului;
  - ghidul are rutare proprie („Ghid vorbit”).
- **💡 Lumini** (tabul de lângă Fundaluri, `public/lights.js`):
  - scene MIDI (CC cu trecere lină, notă, program), cu „🎓 Învață” din pupitru;
  - 🛑 nota 126 (BLACKOUT-ul pupitrului DMX Operator 192) nu se trimite și nu se salvează niciodată (`deskSafe`; verificat cu test);
  - pornesc de mână sau singure la un moment din program ori la o secțiune a cântării;
  - trimite doar calculatorul bifat „Lumini de pe acest calculator”.
  - Neverificat cu dimmer-ul Eurolite.
  - **Motorul DMX (F1, 2026-12-02, încă nelegat de hub, nu se vede în aplicație)** în `src/lights/`:
    `transport.js` (Art-Net ArtDMX, sACN E1.31 unicast/multicast, Simulat; revine singur după o cădere de rețea),
    `fixtures.js` (profile generice: Dimmer, RGB, RGBW, RGBA, RGBWW, CMY, Moving head; validare),
    `patch.js` (univers/adresă, suprapuneri, harta universurilor, prima adresă liberă),
    `engine.js` (straturi automat < scenă < manual, Master, Blackout care păstrează pozițiile, fade in/out/delay,
    16 bit, dimmer virtual pentru RGB, 40 cadre/s doar în fade, altfel 1/s). Teste: `test/lights-core.test.js`.
    Neverificat pe aparatură reală.
  - **⚙ Instalația DMX (F2, 2026-12-02)**, butonul din tabul 💡 Lumini (`public/lights-dmx.js`, legătura din hub:
    `src/lights/index.js`, setările în `Documents/Betleem/lights.json`): „Lumini DMX pornite” (oprit implicit, doar liderul),
    ieșiri Art-Net / sACN / Simulat cu starea lor, aparate din profilele generice (adresa se pune singură, limită %),
    greșelile de patch cu roșu, harta universurilor cu valorile de acum (5/s, doar cât e fereastra deschisă),
    Identifică (clipește), test de canal, Master, Blackout. Verificat în Simulat; neverificat cu un nod real.
  - **Documentația luminilor DMX (F10, 2026-12-09):** [`docs/LUMINI.md`](LUMINI.md), totul pe scurt: hardware, pornire, profile,
    scene, automat, ⚡ Comenzi, Asistent, date, roluri, limite. Rămâne F9 (USB-DMX) și proba pe un nod real.
  - **Scene DMX, grupuri, panoul live (F3, 2026-12-02)**: grupuri în ⚙ Instalația DMX (un aparat în mai multe grupuri);
    panoul „💡 Lumini DMX” sus în tabul Lumini (`public/lights-live.js`; apare doar după ce liderul are aparate DMX):
    butoane mari de scenă cu bulinele culorilor, „Acum: …”, ⟲ Automat, Master, Blackout (și lângă taburi), fader de mână
    pe fiecare grup peste scenă și automat (✕ / „Eliberează manual”). Editorul de scenă: rânduri grup/aparat cu dimmer și
    culoare (12 presete + oricare), aprindere / stingere / întârziere, previzualizare, Duplică, Șterge (cu Anulează).
    Culoarea se face pe canalele aparatului (`src/lights/scenes.js`: RGB, RGBW, RGBWW, RGBA, CMY). Scena activă revine
    după repornire; faderele de mână nu. Teste: `test/lights-scenes.test.js`. Verificat în Simulat.
  - **🤖 Automat DMX (F4, 2026-12-02)**: aceleași legături ca la MIDI (`it.light` pe moment, `song.lights[secțiune]`),
    puse cu clic dreapta pe o scenă DMX → „Pornește singură la …”; 🔗 n pe buton arată câte legături are în programul de azi.
    Hub-ul le urmează singur (`lightsFollow` în `server.js` → `src/lights/follow.js`), cu trecerea scenei. Secțiunile
    repetate refolosesc scena („Verse 2” o ia pe a lui „Verse 1”). Următoarea schimbare automată preia de la o scenă
    apăsată de mână; „🤖 Automat: OPRIT” le oprește pe toate. După repornire luminile rămân unde erau.
    Teste: `test/lights-follow.test.js`. Verificat în Simulat.
  - **⚡ Comenzi și Ableton (F5, 2026-12-02)**: pasul „💡 Lumini” alege și scene DMX (și „DMX · ⟲ înapoi la automat”);
    pași noi „💡 Blackout DMX” (pornește / oprește / comută) și „🤖 Automat lumini” (`src/macros.js`; `lightScene` din
    `server.js` trimite scenele DMX la motor). Fiecare scenă DMX poate avea o notă MIDI / CC („🎹” în editor, învățată prin
    intrarea MIDI din control.html): Ableton → track MIDI → IAC Driver → Reverb → scena. Teste: `test/lights-macros.test.js`.
    Comanda verificată în Simulat; nota din Ableton neverificată.
  - **〰 Efecte (F6, 2026-12-02)**: pe un rând de scenă, Chase (pe rând), Puls (respiră), Curcubeu; o tură în secunde,
    direcția, „val” sau „toate împreună” (`engine.setEffects`, `sceneEffects` în `scenes.js`). Merg peste scena văzută
    (de mână sau automată); „⏹ Stop efecte” le oprește, iar luminile rămân aprinse. Bucla trimite 40 de cadre pe secundă doar
    cât merg efectele. Teste: `test/lights-fx.test.js`. Verificat în Simulat.
  - **📥 Profile și poziții (F7, 2026-12-02)**: în ⚙ Instalația DMX → „Profile”: import din QLC+ (.qxf) și Open Fixture
    Library (.json) (`src/lights/import.js`; ce nu înțelege devine „altceva” și e spus înainte de salvare), „⧉ Copiază ca să-l
    schimbi”, editor de profil (`public/lights-profiles.js`: moduri, canale, funcție, fin, pornire, intervale cu nume). Hub-ul
    verifică orice profil înainte să-l folosească; profilele generice nu se schimbă, iar unul folosit nu se șterge. În editorul
    de scenă: 🎯 poziție pan/tilt pentru moving head (cu poziții păstrate: Pupitru, Cor…) și valorile cu nume pentru
    roata de culori, gobo, shutter, prismă (când toate aparatele rândului au același profil). Teste: `test/lights-profiles.test.js`.
    Neverificat cu fișiere .qxf / .json reale ale aparatelor bisericii.
  - **🤖 Asistentul pe lumini (F8, 2026-12-02)**: unelte `lights_list`, `lights_save_scene` (face / schimbă după nume, nu
    pornește), `lights_duplicate_scene`, `lights_delete_scene` (cu confirmare), `lights_link` (moment + secțiuni),
    `lights_preview`, `lights_validate`, `lights_save_position` (`src/lights/ai-tools.js`; grupul „lights” în `quick.js`).
    Numele necunoscute (aparat, grup, culoare, poziție, efect) sunt refuzate cu lista celor existente. `run_command` și
    comenzile scurte „lumini pe X” găsesc și scenele DMX. Teste: `test/lights-ai.test.js`. Încercat cu Ollama qwen3:8b.
    `lights_control` (Blackout, Master, mai tare / mai încet, efecte, automat) și comenzi scurte fără AI în `quickRoute`
    („blackout”, „scoate blackout-ul”, „stop efecte”, „luminile la 50%”, „luminile mai încet / mai tare”); o scenă cu
    strobe sau efect sub o secundă cere „da / nu” înainte de `run_command`; forma simplă a scenei (o culoare + o intensitate);
    cererile de scenă merg la Claude pe „auto” (`isComplex`); uneltele de lumini primele în `toolsFor`.
  - **💡 Lumini pe slide (2026-12-02)**: `it.slideLights[slide]` (Inspector → Lumini → „Acest slide”, sau clic dreapta pe
    slide → „💡 Lumini pe acest slide…”); pornește când slide-ul intră pe ecran, înaintea secțiunii și a momentului, pentru
    MIDI (`ltFollow`) și DMX (`followCue`). Operatorul vede 💡 pe slide și scena momentului în program (nu pe proiector).
    `light` și `slideLights` se păstrează la editarea în Planificare (`plan.js` cleanItems). Inspectorul arată și scenele DMX.
  - **🎨 LED-uri după fundal + „ambianța verde” (2026-12-04)**: bifa `#ltBg` (lângă „Lumini de pe acest calculator”,
    localStorage `betleem.lightsBg`): la schimbarea fundalului (`live.background`), `ltFromBg` citește imaginea (video: prima
    secundă) pe 48×27, `dominantColor` + `sceneForColor` (`public/lights-presets.js`) aleg scena de culoare cea mai apropiată
    (fără Scenă / Sala / Stins; gri închis = nimic). Vocea: `COLOR_WORDS` / `colorScene` (roșie, albastră, mov, bleu…),
    regula „ambianța / ledurile / barele … <culoare>” din `quickRoute`. Teste: `lights-presets`, `lights-ai`.
- **Pe telefon ca aplicație**: manifest și iconiță (Planificare, Live, linkul personal). Liderii intră de acasă prin
  Tailscale (instrucțiunile sunt în ⚙ → 🔒).
- **Predicatorul își trimite prezentarea** de pe linkul lui. Fișierul ajunge în 📥 Primite, iar momentul Predică
  arată „📎 de la …”.
- **✦ Completează echipa** (și asistentul: `fill_team`): pune oamenii corect, după poziție, zile blocate, limita
  lunară și cine a slujit mai puțin.
- **📣 Mesaje de la păstor** (Lideri): către toată echipa, cei dintr-un serviciu sau un departament. Apar pe pagina
  fiecăruia și se trimit pe WhatsApp, om cu om.
- **🎹 Pad-uri înregistrate** (Documents/Betleem/pad, câte un fișier pe ton) și **🔗 folderul comun de track-uri**
  (Documents/Betleem/trackuri/<cântare>/).
- **Îmbinări**: asistentul (`add_part_of_song`) pune o parte din altă cântare după o poziție, în același ton.
- **🔗 Zona liderilor între calculatoarele coordonatorilor** (`syncLead` în `src/reverb-sync.js`, `lead` în `src/server.js`, funcția
  `reverb-lead`, tabelul `church_lead` fără acces pentru oameni): planul anului, viziunea, obiective, sarcini, întâlniri, SWOT,
  resurse, profil, sesiuni și invitații cu invitațiile lor. Teste în `reverb-sync.test.js` și `contacts.test.js`.
  **Neverificat între două calculatoare adevărate.** Un calculator = o singură biserică legată.
- **🧰 Masa de lucru a liderilor** (Lideri → mijloc; `renderVision` + `deskGoals/deskSwot/deskCharts` în planning.html; `deskBar()` pune și fila „📝 Întâlnire” (leadView 'meet') lângă celelalte; fluxul e acum `flowBoard(T, root)` în panoul Sarcini, comutator `tkMode` ☰/▦, `#v-leaders.cols` ascunde mijlocul;
  reguli în `public/analyze-core.js`): Viziune · Obiective SMART · SWOT · Grafice și de făcut · 📝 Întâlnire. Apare când
  biserica are un plan al anului. Văzut în browser; **nepublicat, neîncercat de un lider.**
- **📅 Planul anului și planul pe mai mulți ani** (Lideri → „Importă planul anului”; `importYear` în `src/plan.js`, `showYear` în
  planning.html): citește documentul pastorului în ambele forme (un an; sau 2026–2030 cu `plan_multianual`, `indicatori`,
  `resurse`, `momente_anuale`, `decizii_deschise`). `plan.year` are în plus `long`, `years`, `indicators`, `resources`,
  `moments`, `decisions`. Sarcinile din anii următori nu apar în lista „de făcut”. Verificat cu documentul Râul Vieții
  într-un hub de probă (20 obiective, 37 activități), pe ecran mare și la lățime de telefon. **Neverificat pe Reverb online.**
  Se poate aduce și ca fișier `adu/*.plan-an` (`bringYearPlans` în `src/server.js`): intră la biserica numită în fișier.
- **🎯 Obiective, 📊 „oameni sau programe”** (pe luni, după focusul fiecărei sarcini) și **📓 jurnal personal** pe
  linkul liderului. Rezumatul săptămânii îl face doar AI-ul local; jurnalul nu pleacă în cloud.
- **📷 Fotografi**: încarcă originalele de pe linkul lor, într-un folder pe eveniment (pe NAS, dacă e setat).
  Reiau încărcarea de unde au rămas. Căutarea cu AI se face prin Immich (de instalat).
- **ProPresenter**: comparația și ordinea în docs/PROPRESENTER.md.
- **🎨 Aspect și funcții** (River): culoarea bisericii și modulele ascunse, în Documents/Betleem/personalizare.json.
  Actualizările nu le ating.
- **Ecranul de proiecție pe Mac** nu mai folosește ecranul complet al macOS, deci nu mai ia celelalte monitoare.
  E în aplicația desktop (main.cjs), deci cere reinstalarea aplicației.

## Asistentul (`src/ai.js`)
- Claude (cu cheia bisericii, pusă în Setări) sau Ollama local (qwen2.5; pentru poze, qwen2.5vl).
- Instrumente: caută și pune cântări, alege cântări, structura și aranjamentul cântării, track-uri, fundaluri,
  statistici, editează momentele, citește poze.
- Modelul local de 7B e slab la cereri complicate. Instrumentele simple (add_songs, suggest_songs) îl ajută.
- **⚡ Comenzi scurte fără AI** (`src/quick.js` `quickRoute`, 2026-12-02): „negru”, „logo”, „scoate negrul”, „fără text”,
  „următorul slide”, „înapoi”, „următoarea cântare”, „refrenul”, „strofa 2”, „cântarea 3”, „pune <titlu din program>”,
  „pune Ioan 3:16” (și „Ioan capitolul 3 versetul 16 până la 18”), „mesaj: …”, „numărătoare 5 minute / până la 10:30”,
  „pornește / stinge / oprește muzica”, „muzica mai încet”, „pauză video”, „fundalul …”, „look …”, „rulează <comandă>”,
  „luminile <scenă>”, „pornește timerul …”, „arată / ascunde <prop>”. Merg instant, cu Ollama oprit și fără internet.
  Răspunsul are `quick: true` și `say` (textul scurt spus cu vocea). Test: quick.test.js, assistant-commands.test.js. Verificat pe hub de test.
- Unelte noi: screen, navigate, show_bible, show_message, countdown, play_media, run_command, timer, toggle_prop,
  clear_program, schedule_person, pco_sync. Cele pentru ecrane merg pe Live și din Planificare (`hub.liveRun`).
- **🗑 Întreabă înainte** (`DANGER` în ai.js): clear_program și remove_from_program răspund „Sigur…? (da / nu)” cu `confirm`;
  pagina arată Da / Nu și trimite `confirm` cu următorul mesaj („da” / „nu”, scris sau spus).
- Ollama primește doar uneltele potrivite cererii (`toolsFor`, grupuri pe cuvinte), nu toate ~40.
- **🎙 Vocea** (`public/voice.js` `holdToTalk`, `say`): click pe 🎙 = ascultă până taci; ține apăsat = până dai drumul;
  ține apăsat ✦ din bara de sus (Live și Planificare) = deschide Asistentul și ascultă. Răspunsul scurt e citit cu vocea
  română a sistemului (Mac: Ioana). Recunoașterea: în browser cea a browserului, în aplicația de desktop Whisper base local.
  Neverificat cu un microfon real (doar în pagină, fără vorbire).

## Instalare și actualizări (`apps/desktop/main.cjs`, `src/updater.js`, `scripts/`)
- Aplicație Electron pentru Mac și Windows, cu fundaluri și biblioteca de pornire incluse (installer 2026.11.20.5).
- Actualizări **semnate** (Ed25519), puse pe ramura `actualizari` din GitHub. Fiecare Betleem verifică la 30 de
  secunde după pornire și apoi la 30 de minute. Actualizarea se aplică la repornire.
  Betleem ▾ → Caută actualizări o forțează.
- Publicare: `node scripts/publish-update.mjs <cheia privată>`.

## 🚦 Siguranța actualizărilor (noaptea de 7 dec., etapa 1 din audit) — verificat local
- Poarta: `tools/smoke/pages.mjs` pornește un hub de probă + cele 10 pagini în Chromium fără ecran (plus ușile MD,
  Lumini, Asistent); orice eroare = cod 1. Legată de `scripts/publish-update.mjs` (fără Playwright: avertisment, cod 2).
- Proba versiunii: `updater.onTrial/markGood/rollback` (`update/bun.json`, `update/rau.json`, `update/hub-stricat`);
  server: `trialPageOpened` la GET /control.html, `pageOk` din control.html (orice rol) → bună; 90 s fără → înapoi + repornire.
- Erorile paginilor: `public/client.js` → mesajul `clientError` → `erori.log` (10 pe conexiune).
- Copiile vechi: `src/tidy.js` (10 rămân, restul .json.gz), o dată pe zi din `careRun`, în orele libere.
- „✓ Duminica e gata?” (`projectionCheck`) verifică și track-urile; vine singur (`checkNews`) când slujba e în < 36 h.
- Raport CCLI: + `db.shown` (ce a fost în sală, o dată pe zi). Fundaluri premium: `backgrounds/fundal-premium-*.jpg`,
  dosarul „Premium”; buclele 1080p: `tools/fundaluri-concert/premium.cjs video` (nu intră în actualizări, se copiază).

## Securitate (vezi docs/SECURITATE.md)
- Pe rețeaua bisericii, cu PIN-uri pe roluri (vizualizare, operator, lider, predicator). Ce intră pe calculatorul
  însuși e de încredere; cererile din internet nu sunt niciodată tratate așa (`localReq`, `req.viaDoor`).
- **Ușa pentru voluntari** (⚙ Setări → 🔒): același server mic de pe 127.0.0.1 care primește fișiere de pe telefon
  (`sendServer`, port PORT+1 = 4546) răspunde, când liderul o deschide, DOAR la /eu.html, /api/eu, /api/next,
  /live.html?v=next și fișierele lor. Restul: 404. Tunel: Tailscale Funnel (adresă https fixă). Linkurile
  voluntarilor și QR-ul de la birou folosesc adresa publică atunci când e setată.
- Încercările de PIN sunt limitate (5 greșeli → blocare 1 min, apoi tot mai mult). La fel linkurile ghicite din
  internet (429). Antete de siguranță pe toate răspunsurile (no-referrer, nosniff, sameorigin).
- Copie zilnică în Documents/Betleem/backup (30 de zile) și pe NAS, dacă e setat.
- Jurnal de intrări din internet în `acces-internet.log` (doar o amprentă a adresei).
- Cheile (PCO, Canva, Claude, semnătura) stau doar pe calculator. Numerele de telefon nu se transmit.
- **Neverificat:** Tailscale Funnel și NAS-ul real.

## Încă deschise din urmă
- Iconița aplicației din logo (trebuie un PNG de minim 512 px).
- Installer refăcut cu biblioteca după importul din PCO.
- Pe Mac, aplicația trebuie reinstalată din Betleem-mac-nou.zip (pentru permisiunea Keynote).
- PowerPoint-ul VITAL nu a fost primit pentru test.
- Clic dreapta în Echipe și în Grila lunară. Meniurile native ale sistemului (acum meniurile sunt în aplicație).

## 2026-11-25 (2026.11.25.1 + Reverb online)
- **Numele bisericii în față, Reverb discret:** `public/reverb-mark.css` (`.rv-mark` fundal lucios, `.rv` „powered by”) în
  control.html, planning.html, m.html; ușile: „Bine ai venit în biserica X”; titlul = numele bisericii. Verificat (Playwright).
- **QR fără Predicator** (m.html); `m.html?tab=tLive|tMd|tPlan` intră direct (folosit din linkul personal).
- **Reverb online `apps/web/index.html`:** tab-uri 🗓 Program / 🎵 Cântări / 👥 Oameni; „Ce faci azi?” (Planific; Proiectez și
  MD & Track spre `churches.hub_url`, doar pe Wi-Fi-ul bisericii); logoul bisericii (`churches.logo_url`); Program cu
  `core/plan.js` (copie din `src/plan.js`). Detalii: docs/PLANIFICARE-ONLINE.md. Verificat cu biserici de probă (șterse).
- **🔗 Reverb online ⇄ Planificarea** (2026.11.25.2): `src/reverb-sync.js` (merge3, adoptPeople, alignDepartments, runner),
  `/api/reverb`, ⚙ → 🔗 Reverb online în control.html; online: `supabase/functions/reverb-hub`, `hub_devices`. Teste:
  `test/reverb-sync.test.js` (70 trec). Pagina linkului: zonele 🗓 Planific / ▶ Proiectez / 🎛 MD & Track / 👥 Oameni,
  pe laptop în două coloane. 2026-11-28: copia convenită e o copie separată (structuredClone), iar un serviciu schimbat
  în ambele locuri se îmbină pe momente și locuri (`mergeService`); reparat bug-ul cu programe și cântări care dispăreau
  (neverificat încă pe Mac mini).
- **🔔 + ✎ (2026.11.25.3):** Web Push (`apps/web/sw.js`, `reverb-notify`, `push_subs`, `push_sent`, cheile în `app_secrets`);
  editor de cântări în link (`#vEdit`, RLS `private.can_edit_songs`, `song_versions` cu trigger); sincronizarea cântărilor
  în `src/reverb-sync.js` (`songsPull` / `songsPush` în `reverb-hub`). Teste: 71 trec.

## Aspect (2026-11-25, 2026.11.25.4)
- `apps/local-hub/public/calm.css`: stratul de aspect calm (grafit, accent albastru #4d7cff, fără aurora, iconițe SVG `svg.ic`), încărcat după `glass.css` în control.html și planning.html. Verificat cu capturi (ușile, Proiectez, Setări, Planificare, zi, telefon).
- `apps/web/index.html`: același limbaj (tokens în `:root`), verificat telefon / tabletă / desktop.
- **Pregătește de acasă** (`apps/web/index.html`, `drawToday`/`openItem`): editorul unui moment din program, același pentru
  Proiectez și MD & Track; miniaturi în `apps/web/bg/`, cărțile Bibliei în `apps/web/core/bibleref.js` (copie din hub).
  Liderii salvează cu `setItems`; Închinarea cu `reverb_plan_item` (migrarea 20261125140000, doar ton + ordine la cântări).
  Verificat cu Playwright (lider + muzician, telefon și desktop). **Neverificat:** pe Mac mini, cu programul sincronizat.
- **Slide-uri după voce (9 dec.)**: `lyric-align.js` `alignLines` (o frază = 1–3 versuri), `onsetsOf` (respirații + văi în Vocals),
  `placeSlides` (clipă ≤0,35 s înainte, fără rotunjire pe bătaie; neauziții pe onset-uri). control.html `aiSlides` le dă `onsets`. Teste în lyric-align.test.js.
  Fără Whisper aici: verificat doar onset-urile pe Vocals reale (Mac mini, Lumina lumii); potrivirea întreagă se verifică pe MacBook.
- **Secțiuni ca butoane (9 dec.)**: control.html `#mixTabs` / `#secPads`, `renderPads`/`padsNow`/`onBar` lângă `renderMixer`; apăsarea = `jumpTo` (pe măsură), ⟳ = `setLoopSec`. Verificat cu Playwright.
- **Comenzi învățate (9 dec.)**: `src/learn.js` (`createLearner`: route/note/forget, LEARNABLE), server `/api/ai/chat`: quick → învățate → AI → `learner.note`; ai.js întoarce `done`. Unealta `screens` (open_main/open_stage/swap/stage_off, `aiHub.screensDo`). quick.js: monitoare, fundal după cuvânt (SYN). Teste: learn.test.js, quick.test.js.
- **Legare dintr-un clic (9 dec.)**: server `/api/link/ask|answer|take|start` (+ `linkAsks`, `linkStart`), reverb-hub `mintExtra` (v12); control.html `linkGo` în bara de alături, `linkAskShow` („✓ Permite”), `linkSay`. Testat cu două hub-uri și un Reverb online fals (Playwright).
- **Asistent (9 dec.)**: ai.js `generate_background`, `open_place`, `report_missing`, `set_display` cu bg*/tr/trDur; server `aiHub.genBackground/uiOpen/request`, `/api/ai/background`, `openaiKey` în ai.json (0600, `aiSave`); cereri → `cereri.json` + Supabase `reverb_requests` (acțiunea `request`). control.html `rvOpen`, `bAiBg`. OpenAI neverificat cu o cheie reală.
- **Tranziții și fundal (9 dec.)**: control.html `durSel`/`durAsk`/`trSel` (sTrDur, qTrDur: 0–3 s + „Alt timp…”); aspect: `lBgBr`, `lBgCon`, `lBgHue`, `lBgFade`, `lBgReset`; server `cleanDisplay` bgBr/bgCon/bgHue/bgFade; main.html filtrul #bg; client.js `paintBackground(el, name, { fade })`. Verificat cu Playwright.
- **Televizor (9 dec.)**: server.js `/tv` (`tvPage`), portul 80 doar redirecționează spre PORT (`tv80`, oprit cu TV80=0), `GET /api/tv` (`?find=1` = `findTvs`, SSDP). control.html `tvBrowser` (fereastra `#tvPop`), buton `#monTv`. Verificat cu Playwright (fără televizor real).
- **Încă o Sală (9 dec.)**: bara Monitoare, opțiunea `new-hall` creează un ecran `kind: 'hall'` și îl pune pe monitor.
- **Bara „Conectează” (9 dec.)**: `joinBar` oferă orice alt Reverb al bisericii văzut în rețea (+ toast prima dată).
- **Aplicația publică, fără cântări** (9 dec.): `buildPackage(true)` → `Documents/Betleem/descarca/site/Reverb.dmg` (șterge orice
  `starter/` și `library*.json` din pachet), făcută singură în orele libere (o dată; după o versiune nouă cel mult săptămânal);
  `/api/shares` întoarce `site`. Se urcă manual pe GitHub Releases (`releases/latest/download/Reverb.dmg`); pagina publică:
  `apps/web/descarca.html` (app.reverbw.com/descarca.html). `GET /api/export/songs` (lider) = fișierul cu cântări
  (`kind: reverb-cantari`), test în hub.test.js. Instalare nouă fără bibliotecă = „Biserica mea” + întrebare de nume (control.html, la final).
  Verificat local cu Playwright; dmg-ul real neverificat încă (se face pe Mac).
- **Reverb.dmg** (`buildPackage` în `src/server.js`, `public/descarca.html`): ditto → plutil (nume Reverb) → codesign ad hoc --deep → hdiutil UDZO, cu scurtătură „Aplicații”. Se face doar pe Mac. **Neverificat pe Mac** (scris aici, pe Linux).
- **Sincronizarea stem-urilor** (`public/music.js` `alignAt`, `keepInStep`): pornire aliniată, corecție prin viteză (±2 %), salt doar peste 150 ms. Test: `test/music-sync.test.js`; măsurat în Chromium fără placă. **Neverificat pe Mac mini.**
- **Motor nou** (implicit din 2026-12-02, etapa 2; `public/stem-worklet.js` StemCore/StemProcessor, `public/music.js` StemEngine + `stemData`; ⚙ Rutare → Motor audio, debifat = `betleem.music.engine = "vechi"`): un ceas, WSOLA comun, salturi pe ceas (`mt.jumpAt`), stem-uri Int16 (mono când L = R), cântarea următoare decodată din timp (`mt.preload` din `syncTracks`), peaks din motor (`mt.peaksOf`, folosit de `peaksFor`), `latency` = `outputLatency` pentru cursor și bătăi. Teste: `test/stem-engine.test.js`, `test/engine-stage2.test.js`. Verificat în browserul aplicației (Chromium) cu track-uri generate. **Neverificat pe Mac mini / placă.**
- **⏱ Sunetul click-ului** (2026-12-02, `public/click-sounds.js`; folosit de `Metronome`, `StemCore.renderClick`, `guide.js` `renderGuide`): Clasic, Metronom, Lemn, Shaker, Clopoței de Crăciun, Clopoțel, Tamburină, generate în cod (fără fișiere), accent pe 1. Alegerea în banda Metronom din mixer (`prefs.metSound`); ieșirea click-ului din aceeași bandă (sală sau doar căști, pe aceeași placă). Test: `test/click-sounds.test.js`. **Neverificat pe placă/căști.**
- **⏱ Setările click-ului** (etapa 3, 2026-12-02; banda Metronom → ⋯ Setări, `#metPop` în control.html; `Metronome.setOpts/opts/ticksOf` în music.js; `StemCore.tickAt/clickSync/countIn`, `pre` în stem-worklet.js; `StemEngine.clickCfg/postClick/play(count)`): accent pe 1, subdiviziuni 1–4, click doar la intro (`until` măsuri; 0 = doar numărătoarea), numărătoare 0–2 măsuri înainte de ▶ (doar Motor nou; preferințele `metAccent`, `metSub`, `metUntil`, `countBars`). Teste: `test/click-stage3.test.js`. Verificat în browserul aplicației (Chromium, track generat). **Neverificat pe placă.**
- **Testul de sintaxă a paginilor** (`test/pages-syntax.test.js`): fiecare `<script>` din `public/*.html` trece prin `node --check`.
- **🔁 Buclă pe secțiune** (etapa 4, 2026-12-02; butonul `#tlLoop` din transportul MD&TRACK + clic dreapta pe secțiune; `setLoopSec`/`blockAt` în control.html, `setLoop` în music.js (Multitrack: cu timer; StemEngine: mesaj `loop` → `StemCore.loop`, evenimentul `looped`)). Bucla urmează secțiunea când o muți și se oprește la altă cântare.
- **〰 Waveform cu cache pe disc** (etapa 4; `/api/peaks?f=` GET/PUT în server.js, `Documents/Betleem/cache/peaks/<sha1>.bin`; `peaksFor` în control.html: cache → motor → decodare). Teste: `test/md-arrange.test.js` (hub pe 4575).
- **⚙ Worker pentru track-uri** (etapa 5, 2026-12-02; `public/stem-prep.worker.js`, `public/stem-data.js` `parseWav`/`stemData`; în music.js `prep`, `stemDataOff`, `detectBeatOff`; `StemEngine.decodeFile` citește WAV-ul în Worker când are frecvența motorului). Verificat în browserul aplicației: 8×5 min, încărcare 1,5 s, pagina blocată cel mult 12–75 ms. Teste: `test/stem-prep.test.js`. **Neverificat pe Mac mini.**
- **✦ Secțiuni automat cu confirmare** (etapa 6, 2026-12-02; `public/cue-map.js`, `aiCues` + `showCueProposal` + `#cuePop` în control.html; `cuesFromWords` din voice.js păstrează `word` și `end`). Secțiunile vin pe măsuri, cu încredere, și se pun doar după „✓ Pune-le”. Teste: `test/cue-map.test.js`. Din 2026-12-02: Whisper rulează în `public/whisper.worker.js` (dacă Worker-ul nu pornește, pe firul paginii, ca înainte). Pe un ghid liniștit se transcriu doar frazele din `burstsOf` (`transcribeTimed(..., { spans })`). `cuesFromWords` ia toate anunțurile dintr-un segment și acceptă scrierile lui Whisper. Verificat în browserul aplicației pe un ghid generat cu `say`: 8 din 8, oprire maximă 2 ms. **Whisper pe ghid real neverificat.** **✦ Slide-urile după voce** (2026-12-04; `public/lyric-align.js`: `phrasesOf`, `alignLines`, `vocalRuns`, `mergeSections`, `placeSlides`, `alignSong`; `aiSlides` + `showSlideProposal` în control.html; `envelopeOf` în voice.js): ghidul, apoi track-ul VOCALS pe fraze, potrivit cu versurile. Teste: `test/lyric-align.test.js`. Pe voce cântată reală neverificat.
- **✦ Structura din muzică, fără ghid** (etapa 7, 2026-12-02; `public/structure.js` `barFeatures`/`structure`/`proposalsFromStructure`, op `structure` în `stem-prep.worker.js`, `structureOff` în music.js, `aiStructure` + butonul `#aiStruct` în control.html). Cere grila de tempo (o ia din 🎯 dacă lipsește). Teste: `test/structure.test.js`. **Neverificat pe cântări reale.**
- **🗺 Song Map** (etapa 8, 2026-12-02; `public/songmap.js`; în control.html `saveMarks` → `SM.buildCues`, `mapNow`, `dragTick`, clase `.blk.unsure` / `.blk.locked`; server.js `setCues` păstrează `conf`/`src`/`lock`/`fix`). Teste: `test/songmap.test.js`.
- **📚 Biblioteca de track-uri** (etapa 9, 2026-12-02; `src/tracklib.js`, `src/tracklib-scan.js`; în server.js `libScan`, `libCopy`, `linkTrackFolder`, `/api/tracks/link` cu `{ all }`, setarea `db.security.tracksDir`; în control.html `trkLibrary`, câmpul `#secTrk`). **Neverificat pe NAS-ul real.**
- **🎙 Comenzi vocale permise** (etapa 10, 2026-12-02; `public/voice-cmds.js`; `runVoiceText(text, from)` în control.html, `from = 'md'` din `listenOn`; preferințele `wake`, `wakeOn`, `voiceAliases`; câmpurile `#rtWake`, `#rtWakeOn`, `#rtAlias` în ⚙ Rutare). Teste: `test/voice-cmds.test.js`. **Neverificat cu microfonul MD real.**
- **🎹 Butoane MIDI pentru MD&TRACK** (etapa 11, 2026-12-02; `public/md-midi.js`; în control.html `mdMidiRender`, `mdMidiLearned`, `mdMidiRun`, `#mdMidiPop`, butonul `#mdMidiBtn`; legătura în `onMidi`). **Neverificat cu un controller real.**
- **🎛 Rutarea pe bus-uri Sală / In-ear** (etapa 12, 2026-12-02; `public/audio-routes.js`; în music.js `setPreset`, `send`, `routeBus`, `inearBus`; în control.html `presetNow`, `savePreset`, `renderRouteGrid`, banda `inear` din mixer). Presetul e pe placă, în `prefs.audioPresets`. **Neverificat pe placa bisericii.**
- **📱 Tempo-ul de pe telefon** (m.html `#mTempo`, comanda MD `bpm` cu `value` / `reset`, filtrată în server.js). Verificat pe hub de test, dus-întors.
- **🩺 Verificarea calculatorului și a plăcii** (etapa 13, 2026-12-02; `public/md-check.js`; în control.html `#mdCheckBtn`, `#mdCheckPop`, `mdCheckRender`, `ckReport`; Worker op `bench`; `GET/POST /api/md-report` → `rapoarte/md-verificare-*.json`). Plus optimizările motorului (`pitchRoute`, `hop` fără alocări, paza de memorie din `preload`). Verificat pe hub de test pe MacBook: 16 stem-uri = 1,1% din timp; 1 min de redare fără sacadări. **Neverificat pe Mac mini / placa bisericii.**

## 2026-11-30 seara (2026.12.1.1)
- ✅ `projectionCheck()` + `/api/check` (server.js), `#bCheck` / `#chkPop` / `runCheck()` în control.html. Verificat cu Playwright.
- 🛟 `liveSave()` / `liveRestore()` → `Documents/Betleem/live-now.json` (max 6 h), `uncaughtException` → `logError`. Test `restore.test.js`.
- 🔎 Paleta ⌘K: `palIndex()` / `findMore()` / `palJump()` în control.html (slide-uri din `previewSlides`, `/api/songs?q=`, `BR.parseRef`). Verificat cu Playwright.
- 📖 `refParts()` + `toChapter` în `public/bibleref.js`; `bibleSlides` (server) și `bibleSlidesFor` (client) pe mai multe capitole (max 10). Teste `bibleref.test.js` + hub.
- 🎨 op `copyLook` (undo) + butoanele „Pe toate cântările / Pe tot programul” în inspector.js. Test hub.
- Urmează: teme din template-urile ProPresenter ale bisericii (aștept fișierele .pro în Documents/Betleem/import-propresenter).
- 🔑 **Cheia Mac mini (2026-12-03):** a doua cheie de rezervă, făcută pe Mac mini în `Documents/Betleem/cheie-actualizari/cheie-mac-mini.pem` (0600; backup-ul copiază doar library.json). Partea publică e în `RESERVE_KEYS`. Calculatoarele o acceptă abia după o actualizare semnată cu cheia de pe MacBook (sau cu rezerva de acolo); Mac mini o acceptă deja (copia lui instalată de mână).
- 🔑 Cheia de rezervă: partea publică în `RESERVE_KEYS` (src/updater.js), publicată în 2026.12.1.1. Partea secretă: `cheie-rezerva.pem` făcută pe MacBook în Documents/Betleem/cheie-actualizari; de mutat pe stick + Mac mini.
- 📄 `songsInDoc()` (server.js) + ramura pentru fișiere în `/api/ai/chat`: songbook PDF / listă → cântările în program fără AI. Test hub. Neverificat pe PDF-ul real din PCO.
- 🎬 Regie (2026.12.1.3): `public/regie.js` (acts, schedule, dueCues), item `act` + `cues` (plan.js cleanItems; updateItem Live/plan), dialog 🎬 în planning.html (`cueDialog`, titluri `.acth`), vederea `live.html?v=regie`, în Live indicațiile vin în `teamCues` (2026.12.14.1), cod QR în 📱 Telefoane (`#phQrRg`) și linkul fix `app.reverbw.com/regie` (`apps/web/regie/`), unealta AI `set_cues`. Teste `regie.test.js`. Verificat cu Playwright (telefon + Planificare).

- **📝 Program din text (Asistent):** `src/program-text.js` (`readProgram`, `looksLikeProgram`, `parseRoDate`, `sameTitle`),
  server.js `makeProgram` + `programReply` (în `/api/ai/chat`, înaintea AI-ului), unealta `make_program` în ai.js,
  Ollama cu `num_ctx` 16384 (`ollamaContext` în ai.json îl schimbă). Test: `test/program-text.test.js` (nume inventate).
  Verificat pe o copie a datelor: textul concertului de colinde → 20 de momente, 96 min, 3 acte, 4 cântări din bibliotecă;
  în Planificare (captură) programul nou se deschide singur. Ollama qwen3:8b: întrebări și comenzi simple merg (3–40 s).

- Miniaturi = proiector (font în ghilimele simple în `own()`), aspect nou `oneLine` (cleanDisplay; main.html `fit()` și miniaturile micșorează și pe lățime), butonul `#qOneLine`. Verificat cu Playwright.
- 🔗 `songLike` / `matchSong` / `linkProgramSongsLocal` / `linkProgramSongs` (server.js), `POST /api/program/link-songs?web=1` (lider), rând în `projectionCheck` (fix: 'songs'), unealta AI `find_program_songs`, mesaj ws `toast`. Test hub. Căutarea pe internet neverificată de aici (rețeaua containerului nu ajunge la site-uri).

- **🧠 Ollama mai ușor (2026-12-02):** `fitOllama` în src/ai.js: num_ctx fix 8192 (6,19 GB în loc de 7,43 GB, măsurat cu
  /api/ps), keep_alive 15m, conversația scurtată ca să încapă. O mărime care se schimbă face Ollama să reîncarce modelul
  și, cu RAM plin, s-a blocat la probă (4 min fără răspuns): de aceea o singură mărime. Test: test/ollama-fit.test.js.
  Viteză măsurată direct cu Ollama (2 110–2 780 tokeni de intrare): 1–14 s, ca la 16k.
- 🎧 Repetițiile mele (2 dec): web `drawMyRep`, `playerFor`/`pick` (apps/web/index.html: `#myRep`, `#sPlay`), hub `rehearsal.sync` + `rehearsalSync` / `upcomingSongIds` / `/api/rehearsal/sync` + setarea `security.repAuto` (noaptea 02–05), `repetitii-trimise.json`. Migrarea `reverb_rehearsal_audio` și `reverb-hub` (audio*) erau deja aplicate. Neverificat cap-coadă (urcare reală de pe Mac mini + ascultare pe iPhone).
- 🎼 Reverb online: tempo (BPM) + ton (±6 semitonuri) pe pagina cântării; `shiftReady` încarcă `apps/web/core/signalsmith-stretch.mjs` (npm signalsmith-stretch 1.3.2, MIT, © Geraint Luff), altfel `core/pitch-worklet.js`. Sursele merg cu `playbackRate` = tempo, shifter-ul compensează. Neîncercat pe iPhone cu track-uri reale.

- 📺 Ecrane în plus, 11 dec. 2026 (2026.12.11.5, verificat cu captură): `cleanScreen` are `band` și `own` (false din oficiu).
  main.html: `own` = doar aspectul ecranului (Look-ul lui), fără stilul cântării/slide-ului; `band` = `#band` (umbră jos) +
  text în 4vw/72vh/92vw/24vh, mărime ≤ 4.2, stil ✨ → fade. control.html `screenEdit` are cele două bife.
- ✅ Caseta din editor pe Sală (reparat 2026.12.11.6, cu acordul proprietarului): `style()` pune marginile doar fără `d.box`;
  cu casetă, caseta e strânsă în margini.
- 🎨 Fundal (2026.12.11.6, verificat cu captură): cleanDisplay `bgLook` ('' cald cinematic rece albnegru sepia vis duo),
  `bgDuo`, `bgVig` 0–100, `bgFx` ('' praf zapada grain lumina raze). main.html `bgLook()`: filtru CSS pe `#bg`, `#tone`
  (spălare de culoare cu blend), `#vig` (gradient radial), `canvas#fx` (praf/zăpadă la 30 fps, doar cât e pornit; restul CSS).
  control.html: lBgLook/lBgDuo/lBgVig/lBgFx + `contrastCheck()` (poza sau posterul /api/poster, luminanța din mijloc vs
  culoarea textului, < 4,5:1 → `#lContrastRow` cu „Repară” = dim).
- 🎭 Teme (2026.12.11.6): server `THEMES` (5) + op `addThemes` (doar adaugă, ținând mărimea/caseta sălii, fără fundal);
  Look are `light` (take.light la saveLook; applyLook o aprinde) și `note` (tooltip). Buton `#lkThemes`.
- 🔎 Căutare adâncă (2026.12.11.7, verificat cu captură + teste): `public/deepsearch.js` (fold, sinonime GROUPS/COLORS, greșeli,
  terminații, `search(items, q)`, `colorsOf(px)`), `public/manual.js` (`MANUAL` = harta: t/w/h/k/p/g; `manualItems`,
  `manualLines`). control.html: `deepMore()` în ⌕ (hartă → `rvShow`, fundaluri → `bgReveal` / ⇧↵ pe ecran, Looks, scene),
  `#bgQ` în Fundaluri, `bgTagSome()` măsoară 6 fundaluri odată când calculatorul e liber → POST `/api/bgtags`
  (cache/bgtags.json, cu PIN). server: `findAnything()`, GET `/api/cauta?q=`, `hub.find`, `uiOpen(place, show)`.
  ai.js: unealta `find_anything`, `open_place.show`, SYSTEM are „CUM GĂSEȘTI ORICE” + harta (`manualLines()`); quick.js dă
  mereu find_anything + open_place (max 26 unelte). O funcție nouă = o linie nouă în manual.js.
- 📺 Bandă jos (2026.12.11.8, verificat cu capturi): control.html `LOWER` (5 stiluri) + `#prLower` → `prEdit` cu un Prop
  nou (`lower`, `hideAfter`). layers.js: ANIM `wipe`/`grow`/`mask` (ies inversat), `delay` pe strat (fill backwards).
  server: cleanLayers păstrează anim nou + `delay` (≤4000), saveProp păstrează `hideAfter` (≤600 s) / `lower`, `propTimer()`
  stinge Prop-ul singur. În manual.js.
- 🧱 Ecrane LED (2026.12.11.9, verificat cu capturi): cleanScreen `area` {x,y,w,h %} (lipsă = toată imaginea), `rotate`
  90/180/270, `bg`. main.html `ledFrame()`: pagina de afară e neagră cu un iframe `…&inner` în zonă (rotit); înăuntru vh/vw
  sunt ale zonei; `INNER` + bandă lată (>2,2:1) → mărime × min(2,4, raport/1,78). `bgNow` folosește `SCR.bg`.
  control.html `screenEdit`: AREAS/AREA_OF, `areaOf()`.
- 📐 Editor (2026.12.11.9): layers.js `safeLines()` (`.ly-safe` 5 %/10 %, `localStorage.rvSafe`), `align()`, paleta `.lye-sw`
  (accent din /api/brand, culorile straturilor, `localStorage.rvRecentColors`), ghidaje către celelalte straturi și 5 %.
- 🔧 kinetic.js fit: măsurat cu `.kmeasure` (fără transform/filter/clip în timpul măsurării), din nou cu `el.scrollWidth`
  (offsetWidth din 2026.12.11.4 nu prindea rândurile prea lungi).
- 🗂 Teme de fundaluri (2026.12.11.10, verificat cu captură): deepsearch.js `THEMES` (10) + `themesOf(name, folder, tags)`
  (cuvinte din nume/folder, cuvintele bisericii din bgtags, primele 2 culori); control.html `#bgThemes` + `bgTheme`
  (peste toate folderele, se combină cu `#bgQ`), previzualizare `video.bg-pv` doar la pointerover; server findAnything pune
  temele printre cuvintele fundalului (import `THEMES as BG_THEMES`: `THEMES` din server sunt temele de Looks).
- 💡 Bara de sus (2026.12.11.11, verificat cu captură): `#lxProg` (autoMode all/off; „colors” scris „doar culori”), `#lxStage`,
  `#lxHall` (op `lightsLock` → `db.lights.lockStage/lockHall`). control.html `lxParts()`/`lxApply()` scot partea închisă din
  scena trimisă (r-* : culoare+scenă → culoare; Colinde → Sală când scena e închisă …); în `ltFollow` o schimbare de comutator
  retrimite pe loc scena dorită (`LT.want`). Vechile lxOff / data-lx / lxAuto / lxMore au fost scoase.
- 🌅 Lumina de bază (2026.12.17, verificat pe hub de test + captură): `#ltBase` în `#lightPanel` (op `lightsBase` →
  `db.lights.baseScene`, sincronizat R2 cu scenele). `ltFollow`: o dată pe pagină (`LT.startSeen`), dacă scena există, `lxAllowed`
  și `localStorage betleem.lightsSentAt` (scris de lights.js `sendScene`) e mai vechi de 10 min → o trimite și ține programul
  pe loc (`LT.hold`) până la alt slide / o scenă apăsată. Un moment fără nicio scenă existentă (light, lightOut, slideLights,
  lights pe secțiuni) primește `baseScene`. `lxParts('r-pornire')` = sală + scenă + auriu (ca Colinde).
- ⏱ Numărătoare: `go` / săgețile pe alt moment (fără `countdown`) → `live.countdown = null`; `startCountdown` primește și
  `seconds`; ⏱ are `#cMin`/`#cSec`/`#cMinGo`.
- 🧩 Editorul slide-ului (2026.12.11.12, verificat cu capturi 1920×1080 și 1512×945): `#sedMid` între `.sed-left` și
  `.sed-right`; `#kwPanel` se mută acolo pe ecran ≥ 1280 px (matchMedia), altfel rămâne sub previzualizare; `.sed-body.nomid`
  când slide-ul nu are stil ✨. CSS în `@media (min-width:1280px)`: 98vw × 95vh, fiecare coloană cu scroll propriu.
- 💡 ltFollow (2026.12.11.13, verificat cu o simulare MIDI): `want` = slideLights cel mai apropiat ≤ slide, altfel `it.light`;
  se trimite la intrare, la secțiune nouă, sau (doar la piese) la orice slide unde `LT.want` diferă; altfel nimic.

