# Schimbări: ce funcționa înainte și cum funcționează acum

## 2027-01-02 · Telefon, tabul Echipa: departamente cu titlu mare, locuri grupate pe echipe · PAGINA DE TELEFON NEPUBLICATĂ (codul e în 2027.1.2.1)

- **Înainte:** numele departamentului era un rând mic cu un punct colorat, locurile veneau la rând. **Acum** (`serviceCard` în
  `apps/web/index.html`): titlu mare pe departament, cu „ocupate/total”; locurile vin în ordinea echipelor din departament (`bySub`), cu
  titlul mic al echipei (Band, Voci, Media); rânduri mai strânse. **Neverificat** în aplicația adevărată: aspectul e probat pe o pagină
  desenată cu aceleași stiluri și cu echipa din 3 ianuarie; grupele apar abia după ce rolurile primesc echipa lor (după actualizare).

## 2027-01-02 · Telefon: un program deschis stă singur, cu taburi de date · PAGINA DE TELEFON NEPUBLICATĂ (codul e în 2027.1.2.1)

- **Înainte:** programul se deschidea în listă și sub el veneau celelalte programe. **Acum** (`oneProgram` în `apps/web/index.html`):
  un singur program deschis, restul listei ascuns (`#gList.one`), sus taburi cu datele și „Toate”. Probat în Chrome, nu pe telefon.

## 2027-01-02 · Vocile unei cântări (Solist, Alto, Tenor, Susținere) · PUBLICAT pe calculatoare: 2027.1.2.1 (Supabase: nepus)

- **Înainte:** o cântare din program nu știa cine cântă ce. **Acum:** `item.voices = { solist, alto, tenor, sustinere }` (nume, cel mult 8
  pe parte; `cleanItems` + `ITEM_KEYS` + `VOICE_PARTS` în `plan.js`, cele trei copii). Pe telefon: un rând sub cântare și o fereastră cu
  nume de bifat (`chooseVoices`), oamenii din echipa programului, vocile întâi.
- **Atenție:** telefonul salvează prin funcția `reverb-plan` de pe Supabase. Până nu e pusă copia nouă a `plan.js` acolo (acordul
  proprietarului), vocile scrise de pe telefon sunt șterse la salvare. Pe calculator încă nu se afișează.

## 2027-01-02 · Programul pe telefon: părți mari, momente vorbite diferite, anunțuri scrise pe loc · PAGINA DE TELEFON NEPUBLICATĂ (codul e în 2027.1.2.1)

- **Înainte:** titlul unei părți era o bandă mică; îndemnul arăta ca o cântare; anunțurile se vedeau doar după o atingere și se schimbau
  doar din fereastra momentului. **Acum** (`apps/web/index.html`, `frontProgram`, `editPoint`): titlul părții e mare (Instrument Serif) și
  strânge partea la atingere (ca înainte); momentele care nu sunt cântări au clasa `qTalk` (margine colorată, titlu înclinat, felul deasupra);
  anunțurile (`item.news`, un rând = un punct) stau mereu sub moment și se scriu pe loc (Enter sau ieșirea din rând salvează, rând gol = scos,
  Escape = neschimbat), prin același `saveDirect`. Sub predică: numele prezentării și butonul care deschide fereastra cu încărcarea fișierului.
- **Neverificat** pe un telefon adevărat și pe datele bisericii: probat în Chrome, la lățime de telefon, cu codul paginii și date inventate.

## 2027-01-02 · Echipele din interiorul unui departament (Band, Voci, Media la Închinare) · PUBLICAT pe calculatoare: 2027.1.2.1 (Supabase: nepus)

- **Înainte:** un departament avea o singură listă de roluri; „Subechipe” era doar un text. **Acum:** fiecare rol poate purta echipa lui
  (`position.sub`, păstrat de `saveDepartment`; `bySub(d)` în `plan.js`, cele trei copii). Rolurile apar grupate pe program (`renderTeamFor`),
  în fișa omului, în „Membri și roluri” și pe pagina departamentului. Un departament fără echipe arată ca înainte.
- Structura bisericii Betleem (2 ian.): Închinare (Band, Voci, Media), Coordonare, Copii, Femei, Tineret, Asimilare și ospitalitate,
  Follow-up, Ucenicie, Decor. Până la publicare, versiunea veche șterge `sub` la salvare: echipele se pun pe roluri după actualizare.

## 2027-01-02 · Un om salvat din nou își păstrează linkul de calendar · PUBLICAT pe calculatoare: 2027.1.2.1 (funcția de pe Supabase: nepusă)

- **Înainte:** `saveVolunteer` refăcea omul fără `calKey`, `calHash` și `pcoPersonId`: o bifă nouă la roluri îi tăia calendarul abonat pe
  telefon și legătura cu Planning Center. **Acum:** cele trei rămân. `plan.js` e schimbat în toate cele trei copii; copia din
  `supabase/functions/_shared` ajunge pe server doar cu acordul proprietarului.

## 2027-01-02 · Membrii echipei și rolurile lor, într-un tabel · PUBLICAT pe calculatoare: 2027.1.2.1

- **Înainte:** rolurile unui om se bifau doar din fereastra lui, printre toate echipele. **Acum:** pe pagina echipei, „Membri și roluri”
  (`membersDialog` în `planning.html`, butonul în `comunitate.js`): un rând de om, o coloană de rol, adăugare și scoatere din echipă.
  Scrie aceeași listă `positions` a omului (`saveVolunteer`), deci nimic nu se ține de două ori.

## 2027-01-02 · Planul din Planning Center se unește cu programul făcut în Reverb · PUBLICAT pe calculatoare: 2027.1.2.1

- **Înainte:** un plan venit din Planning Center făcea un al doilea program în aceeași dimineață cu cel făcut în Reverb. **Acum:** dacă există
  un singur program nelegat la cel mult două ore de ora planului, acela primește legătura (`mergePcoPlans`): oamenii și numele lui rămân;
  momentele rămân cât timp planul din Planning Center e gol. Un plan fără titlu („January 3, 2027”) nu mai schimbă numele programului.
- De făcut: sensul Reverb → Planning Center (nu există încă); trebuie probat pe contul bisericii, cu acordul proprietarului.

## 2026-12-30 (noaptea) · Planificarea cu cod pe calculatorul din sală · PUBLICAT pe calculatoare: 2027.1.2.1

- **Înainte:** cine stătea la calculator deschidea Planificarea și documentele. **Acum:** ⚙ Setări → „Planificarea cu cod” (`src/planlock.js`,
  `incuiat.html`), oprit până îl alege cineva; la legarea unui calculator cu date, Reverb îl propune întâi. Verificarea e pe server: paginile,
  `/api/plan*`, `/api/contacts`, feedbackul, PIN-ul de lider din `/api/this`, codurile de legare și asistentul. Proiecția nu cere nimic.
- Se încuie după 15 minute fără lucru. Păzește aplicația, nu fișierele din Documente/Betleem. Cod uitat: se scoate `planLock` din `library.json`, cu aplicația închisă.

## 2026-12-30 (noaptea) · Calculatorul din sală își păstrează ecranele și luminile la legare · PUBLICAT pe calculatoare: 2027.1.2.1

- **Înainte:** la prima legare aspectul se amesteca, iar unde diferea câștiga cel de online. **Acum:** un calculator care are deja cântări
  sau programe primește `ownLook`: `syncSettings` nu rulează (nici nu vine, nici nu pleacă). Se schimbă din ⚙ Setări → Reverb online.
- Calculatoarele deja legate nu se schimbă. Programul, cântările, MD & Track și partea liderilor merg ca înainte.

## 2026-12-30 (noaptea) · Acasă, Documentele și „Anul pe o pagină” pe toate calculatoarele bisericii · PUBLICAT: 2026.12.30.4 (acordul proprietarului: „Da, publică”)

- **Înainte:** `pages`, `stageCards`, `yearGrid`, `yearRows` rămâneau pe calculatorul pe care erau scrise. **Acum:** merg cu partea
  liderilor (`LEAD_KEYS`, `reverb-lead`, fără schimbare pe server). Pe telefon nu ajung (`leadView`).
- Un calculator cu versiune veche nu le șterge: `unknownParts` + `mergeLead` (`rev`, numărătoarea schimbărilor pe calculator).
  Găsit la probă cu trei calculatoare: fără `rev`, un rând nou se putea pierde. 40 de jocuri la întâmplare în `pagini-sincron.test.js`.
- `mergeDoc`: un rând adăugat la mijloc rămâne la mijloc. Documentul mare se cere la 3 minute cât timp aici nu s-a schimbat nimic.
- Limită: doi oameni pe același rând în același timp → rămâne o singură variantă.

## 2026-12-30 (noaptea) · Un link pentru coordonatori, intrarea cu codul și ghidul cu poze · PUBLICAT: 2026.12.30.3 și pagina publică, cu acordul proprietarului („Da, publică și Windows”)

- **Înainte:** aplicația abia instalată întreba cum se numește biserica. **Acum:** `bun-venit.html` cere codul bisericii și numele,
  așteaptă „Permite” de la un coordonator și intră; „Nu am cod” pornește o biserică nouă. Regula acceptului a rămas.
- **Greșeală găsită la probă și reparată:** un calculator gol, la prima legare, trimitea departamentele și aspectul lui de început
  peste ale bisericii. Acum (`fresh` în `reverb-sync.js`) ce e de început se ia drept „deja potrivit” și câștigă biserica.
- **Înainte:** `descarca.html` era doar pentru Mac, cu fonturi de pe internet. **Acum:** e linkul de trimis: Mac, Windows (butonul apare
  doar când fișierul există în release), telefon, cei patru pași.
- **Ghid nou** `ghid-coordonator.html` + `ghid-poze/` (biserică inventată), aceleași fișiere pe calculator și pe pagina publică; în
  Planificare, „Ghid” jos în meniu. Ghidul complet a rămas.
- `scripts/windows-package.mjs`: scris, NERULAT (cere arhiva oficială Electron, 144 MB) și neîncercat pe Windows.
- Încercat pe un hub gol cu un server online fals: cod greșit, cod bun, așteptare, acceptat, redeschis. Neîncercat: serverul adevărat, un Mac curat.
- Anunțurile: scrise direct sub rândul „Anunțuri:” din program (`anunturi-core.js`).

## 2026-12-30 (seara) · Acasă ca un document Word și „Retrospectiva anilor” · PUBLICAT pentru calculatoare: 2026.12.30.2

Publicat cu acordul proprietarului („Da, publică”), 846 de teste, 0 picate; înainte era 2026.12.30.1. Pagina de telefon neschimbată.

- **Înainte:** Acasă era o pagină cu cartonașe. **Acum:** e un document pe care se scrie (`pagini.html#acasa`, pagina
  `acasa-document`), cu bara de scris pe primul rând (stil, font, mărime, B I U, culoare, pe rând întreg), viziunea dedesubt, iar
  sub text ordinea de zi, sarcinile și programele care vin (`homeLists`). Un rând selectat devine sarcină, obiectiv, idee, SWOT sau
  rând pe ordinea de zi. `PAGE_FONTS` / `PAGE_SIZES` în `plan.js` spun ce stil se păstrează. „Ordinea de zi” și „Azi” rămân.
- **Înainte:** anii trecuți stăteau împrăștiați (tabel, documente). **Acum:** Documente → Arhivă → „Retrospectiva anilor”
  (`retro-core.js`, vederea `retro`): doar citește ce există deja. Cerut de proprietar: fără programe create, doar pe laptop.
- Predicile din 2022–2024 sunt doar în documente, nu și ca zile: tabelul „Anul pe o pagină” începe cu 2025.

## 2026-12-30 (seara) · Acasă: viziunea sus, ordinea de zi, apoi ce e de lucrat · PUBLICAT în 2026.12.30.2

Cerut de proprietar: când intră pe Acasă să vadă sus viziunea bisericii (și misiunea), apoi ordinea de zi a întâlnirii care
vine, în ordinea urgenței, iar mai jos sarcinile și programarea, cu galben și roșu după urgență.
- `planning.html`: `visionH()` / `visionWire()` (tema anului, viziunea, misiunea, pașii drumului; un clic deschide scrierea lor,
  salvată cu `saveProfile`); `renderAzi(into)` dă aceleași cartonașe și paginii „Ordinea de zi” (`drawAgenda` primește `above`
  și `below`); cu „Ordinea de zi” pornită, intrarea „Azi” din meniu nu mai apare (pagina de acasă e una). Sarcini: `.azr.late`
  roșu, `.azr.soon` (termen până poimâine) galben.
- Încercat pe un hub de probă cu date inventate; 842 de teste, 0 picate. Neîncercat pe datele adevărate.
- Documentul Word al bisericii: adus în Reverb-ul adevărat (11 pagini, fișele celor patru pași, tema fiecărui an). Unealta de
  aducere a stat doar în scratch (ține date ale bisericii). Aducerea pierduse Tab-urile dintre coloane: puse la loc pe 282 de
  rânduri; restul textului verificat, neschimbat.

## 2026-12-30 (seara) · Codul bisericii PUBLICAT cu acordul proprietarului („publică”)

- Pagina de telefon: `gh-pages` `3d5ff50` → `7aec452` (întoarcere: se publică din nou arborele de la `3d5ff50`).
- Calculatoare: actualizarea **2026.12.30.1** (înainte 2026.12.29.4), 842 de teste, 0 picate.

## 2026-12-30 (seara) · Codul bisericii PUS pe Supabase cu acordul proprietarului („da pune-le”) · pagina de telefon și calculatorul NEPUBLICATE

- **Depozit:** `master` = `aabee3a`.
- **Migrarea** `20261230120000_reverb_join.sql` aplicată: tabelele `church_codes` și `join_requests`. Verificat: RLS pornit, nicio
  regulă, `anon` și `authenticated` fără niciun drept, `service_role` cu drepturi (încercat cu rolul lui, prin funcție).
- **`reverb-join` v1** (nouă, verify_jwt = false) și **`reverb-notify` v6** (acțiunea `join`), amândouă cu o linie care arată spre
  `aabee3afd151ac74964ed6fad7697ffe8385dd63`; fișierele de pe GitHub erau identice cu cele încercate (md5). Întoarcere: la
  `reverb-notify` aceeași linie cu `0b144e0555a0e5de99a7a13906febc298d7288f4` (v5); `reverb-join` nu e chemată de nimic publicat.
- **Ca un străin, înainte și după:** `reverb-notify` la fel (cheia publică aceeași amprentă, cron fără secret 401, scan fără cont
  401); `join` fără secret sau cu secret inventat 401. `reverb-join`: cod inventat 404, secret prost 400, listă / cod nou / accept /
  refuz fără cont sau cu cont inventat 401, GET 405, text stricat 400.
- **Drumul întreg pe serverul adevărat**, pe biserica de probă, cu un cod de probă pus și șters de mine și cu nume inventate: o
  cerere de om și una de calculator au rămas „în așteptare” (în tabel doar amprenta secretului; omul 7 zile, calculatorul o oră),
  drumul codului QR a răspuns „așteaptă” pentru calculator (nicio voie dată), „renunț” le-a șters. La sfârșit: 0 cereri, 0 coduri.
- **Neîncercat pe serverul adevărat:** acceptul și refuzul date de un coordonator (cer un cont adevărat) și notificarea către
  coordonatori; sunt încercate doar în teste și pe înlocuitorul de telefon.
- `npm run sync` în `apps/mobile`: proiectul de iPhone are acum pagina de azi (codul bisericii, linkul de calendar făcut pe telefon).

## 2026-12-30 (seara) · Calendarul: „pe Apple nu merge, doar pe Google” · cauza găsită, nimic de schimbat pe server

Din jurnalul Supabase (fără chei): aplicația instalată din Xcode pe iPhone are o copie veche a paginii și face linkul pe drumul
vechi (`newCalKey`), unde linkul merge abia după ce îl preia calculatorul bisericii (până la un minut). Calendarul iPhone-ului îl
cere în câteva secunde, primește 404 și renunță. Linkul care a mers la Google a fost făcut trei minute mai târziu din Safari, unde
pagina publicată îl face pe drumul nou (`setCalHash`, merge pe loc). Nu ține de Apple: fișierul de calendar trece regulile (CRLF,
UID, DTSTAMP, rânduri sub 75 de octeți), iar iPhone-ul cere cu GET, ca Google. Leac: aplicația reinstalată din Xcode (pagina de
azi e deja în proiect) sau linkul adăugat din Safari.

## 2026-12-30 (după-amiază) · Codul bisericii: un cod fix + acceptul unui coordonator · scris; pus pe Supabase seara, vezi mai sus

Cerut de proprietar („nu se poate lega mai simplu aplicația de calculator. un cod per biserică”; apoi: echipa de coordonatori să
accepte sau nu o persoană; „da e mai bine așa”). Un cod singur care ar deschide totul ar fi o cheie care nu expiră, așa că
codul doar pune o cerere pe o listă, iar un coordonator al bisericii răspunde.

- **Reguli** (`supabase/functions/_shared/join-server.js`, încercate cu teste): `ask` / `wait` / `cancel` fără cont; `list` /
  `newCode` / `accept` / `refuse` doar pentru coordonatorii acelei biserici. Codul are 6 semne (fără I, L, O, 0, 1). Secretul
  cererii se face pe dispozitiv; pe server ajunge doar amprenta lui. Codurile greșite se numără la un loc cu cele de
  calculator (30 în zece minute → ușa așteaptă). Cel mult 20 de cereri în așteptare pe biserică. O cerere de om ține 7 zile,
  una de calculator o oră. Hotărârea se scrie o singură dată (doi coordonatori nu răspund de două ori).
- **Om acceptat**: intră ca membru, ca un om nou la „Oameni” sau ca unul deja trecut acolo (ales de coordonator); primește
  intrarea pe aceiași pași ca la un link personal. Linkurile personale rămân.
- **Calculator acceptat**: primește voie exact pe drumul codului QR (`hub_codes` cu amprenta codului lui lung); cheia și-o ia
  singur prin `reverb-code`, care NU se schimbă.
- **Tabele noi** (`supabase/migrations/20261230120000_reverb_join.sql`, NEAPLICATĂ): `church_codes`, `join_requests`. RLS
  pornit, fără nicio regulă, drepturile pentru anon și authenticated scoase: doar funcția ajunge la ele.
- **Funcție nouă** `reverb-join` (NEPUSĂ; verify_jwt = false, își verifică singură coordonatorii) și o adăugire la
  `reverb-notify` (acțiunea `join`, doar pentru funcții): coordonatorii primesc „Cineva vrea să intre în biserică” / „Un
  calculator vrea să se lege”, FĂRĂ numele scris de cel care cere (ar ajunge pe ecranul blocat).
- **Telefon** (`apps/web/index.html`, `core/join.js`, `rv.css`): ecranul „Bine ai venit” începe cu codul bisericii și numele
  (linkul personal e dedesubt, la „Am primit un link personal”); `#b=COD` în adresă completează codul. Coordonatorul are la
  Oameni cardul „Codul bisericii” (copiază invitația, schimbă codul) și „Cereri de intrare”; pe prima pagină apare „N cereri
  de intrare”; la Dispozitive apar cererile calculatoarelor. Un membru nu vede nimic și nu face niciun apel.
- **Calculator** (`reverb-sync.js` `pairAsk`, `server.js` `{ church }`, `control.html`): în fereastra „Reverb online”, 6 semne
  = codul bisericii → cerere și așteptare (cel mult o oră); refuzul e spus pe loc; închiderea ferestrei retrage cererea.
- **Verificat**: `intrare-cu-cod.test.js` 10/10, suita 842/842. În browser, pe pagina de probă cu date inventate: cod greșit,
  fără nume, așteptare, acceptat → intră singur, refuzat → mesaj, renunțare, codul completat din adresă; coordonatorul: anunțul
  de pe prima pagină, acceptă un om, permite un calculator, schimbă codul; un membru nu vede cardul și nu face apeluri.
- **Neverificat**: funcția și tabelele pe Supabase (nu sunt puse), notificarea adevărată către coordonatori, fereastra de pe
  calculator într-o rulare adevărată (doar teste), un telefon adevărat.
- **De știut**: cât `reverb-join` nu e pusă, cardul coordonatorului nu apare, iar „Cere intrarea” dă o eroare. Pagina de
  telefon se publică doar DUPĂ funcție. Nu am rulat `npm run sync` în `apps/mobile`, ca aplicația instalată din Xcode să nu
  primească ecranul înaintea funcției. Limită cunoscută, veche: numărătoarea de coduri greșite e una pentru toți.
- Capturi (date inventate): `~/Documents/Betleem/Redesign Reverb/Etapa 6 - codul bisericii (capturi)/`.

## 2026-12-30 (prânz) · `reverb-notify` v5 PUSĂ cu acordul proprietarului („da pune-o”)

- Codul urcat pe master (0b144e0). Funcția e o linie care încarcă `index.ts` din depozitul public la versiunea
  `0b144e0555a0e5de99a7a13906febc298d7288f4` (verify_jwt = false, ca înainte). Întoarcere la v4: aceeași linie cu
  `f2743f203b043e033619d965bac13793055a7cd9`.
- Încercată ca un străin, înainte și după, cu aceleași răspunsuri: cheia publică (aceeași amprentă) 200, cron fără secret /
  cu secret inventat 401, scan fără cont 401, acțiune necunoscută 400.
- Prima rulare automată a v4 (30 dec., 05:00 UTC) s-a terminat cu 200, în 7,3 s.
- Secretele `APNS_KEY`, `APNS_KEY_ID`, `APNS_TEAM_ID` NU sunt puse (le pune proprietarul): până atunci telefoanele cu
  aplicația sunt sărite. Neverificat: o rulare automată a v5 (următoarea: 11:00 UTC) și o notificare adevărată prin Apple.
- Pagina de telefon și actualizarea de calculator NU au fost publicate cu această schimbare.

## 2026-12-30 · Aplicația de telefon: M2b (camera citește codul QR) și M2c (notificări pe iPhone) · nepublicat pe telefon; `reverb-notify` v5 pusă, vezi mai sus

Proprietarul și-a făcut contul Apple Developer și a spus „da” la descărcarea a două module oficiale Capacitor (din npm, în
`apps/mobile`): `@capacitor/barcode-scanner` 4.1.0 și `@capacitor/push-notifications` 9.0.3. Primul aduce cu el, la build,
biblioteca nativă OutSystems `OSBarcodeLib-iOS` (o ia Xcode de pe GitHub).
- **M2b.** Înainte: codul QR al calculatorului se scana cu aplicația Cameră a telefonului, care deschidea browserul.
  Acum, doar în aplicație: „Scanează codul QR” (Mai mult → Dispozitive) și „Scanează codul” pe cartonașul „Calculatorul
  bisericii nu e legat” (coordonator). `core/applink.js` · `scanLink` ia doar coduri Reverb care fac ceva (`leaga`, `t`);
  apoi pagina face ce făcea cu linkul (`openLink` → `hubPair`). `Info.plist` are explicația camerei.
- **M2c.** Înainte: în aplicația de iPhone cartonașul de notificări nu apărea deloc (acolo nu există Web Push).
  Acum: „Pornește” cere voie telefonului, iar semnul primit de la Apple se salvează în `push_subs`, ca adresa
  `https://api.push.apple.com/3/device/<semn>` cu `keys = { apns: 'com.reverbw.app' }` (fără migrare: încape în regula
  tabelului). `core/nativepush.js`; `AppDelegate.swift` (două funcții cerute de modul); `App.entitlements`
  (`aps-environment`, activ doar la Release: build-ul de Debug din Xcode rămâne fără drepturi speciale, ca să meargă și
  cu echipa personală, deci în el notificările NU pornesc).
- Server (PREGĂTIT, NEPUS): `_shared/apns.js` (permis ES256 din cheia .p8, trimitere, lumea de probă a Apple când cea
  adevărată nu cunoaște telefonul, rând uitat la 410) și `reverb-notify/index.ts`, care trimite prin Apple doar dacă
  funcția are secretele `APNS_KEY`, `APNS_KEY_ID`, `APNS_TEAM_ID` (le pune proprietarul). Fără ele, telefoanele cu aplicația
  sunt sărite și NU sunt bifate ca anunțate.
- Android: modulul de notificări cere Firebase (`google-services.json`); neatins, Android nu a fost construit niciodată.
- Teste: `test/telefon-camera-notificari.test.js` (5); toată suita 832. Neverificat: camera pe un telefon adevărat (simulatorul
  nu are cameră), o notificare adevărată de la Apple (lipsește cheia), build-ul de Release cu echipa nouă.

## 2026-12-29 (noaptea târziu) · PUBLICAT cu acordul proprietarului („Da, pune și publică”)

- Supabase: `reverb-feedback` **v2** (verify_jwt = false, ca înainte), pusă ca o linie care încarcă `index.ts` din depozitul
  public la versiunea `ad44dfde574d25474124f0c0a9338b0e5f2e0fa8`. Întoarcere: aceeași linie cu
  `75aae36` (versiunea întreagă a commitului „2026.12.29.3 publicat…”), unde fișierele sunt cele din v1.
  Încercat ca un străin, înainte și după: link greșit 404, lideri fără cont / cu cont inventat 401, calculator fără cheie /
  cheie scurtă / cheie inventată 403, GET 405.
- Pagina de telefon (gh-pages): 96a1546 → 3d5ff50. Actualizarea de calculator: 2026.12.29.3 → **2026.12.29.4** (827 de teste;
  verificarea automată a paginilor sărită, lipsește Playwright).
- Neverificat: un calculator adevărat cu cheia lui (ușa `hub`), un lider adevărat intrat pe telefon, runda adevărată a concertului.

## 2026-12-29 (noaptea) · Feedbackul concertului în ordinea de zi + deciziile pe telefon · publicat mai sus

Cerut de proprietar: „pune atunci pe ordinea de zi feedbackul concertului”. Runda „Concertul de colinde” e în Reverb
online (deschisă până pe 5 ian. 2027); până acum se vedea doar pe pagina liderilor de la /feedback/.
Înainte: ordinea de zi arăta doar feedbackul scurt (patru note). Acum:
- `feedback-core.js` (patru copii identice: hub, apps/web/feedback, apps/web/proba-feedback, supabase/_shared):
  `agendaCard(sum)` (media fiecărei perspective, cele mai slabe întrebări cu ce s-a scris lângă ele, alegerile „altfel
  decât ne doream”, apoi „Ce schimbăm? / Ce nu mai facem? / Ce păstrăm?”), `agendaPoint(card, cheie)` (punctul devine rând
  de ordine de zi, cu `from: { kind: 'feedback', service: <runda>, q }`), `onAgenda`, `roundsFor` (rundele deschise sau
  pornite în ultimele 35 de zile).
- Calculator: `ordinea.js` desenează cartonașul sub „Feedbackul după program”; `planning.html` cere `/api/agenda-feedback`
  (lideri, doar în rețeaua bisericii): rundele locale (dacă „feedback” e pornit) + cele din Reverb online, aduse de
  `reverb-sync.js` · `feedbackRounds()` doar când un lider deschide pagina, cel mult o dată la 5 minute, nescrise pe disc.
- Supabase (NEPUS, așteaptă acordul): `reverb-feedback` primește acțiunea `hub { key }` — calculatorul bisericii, cu cheia
  lui, primește DOAR răspunsurile adunate ale rundelor deschise sau recente, fără cheile rundelor (linkurile). Regula e în
  `_shared/feedback-server.js`; verificarea cheii în `index.ts` (`hubChurch`, ca la `reverb-pulse`). Până e pusă,
  calculatorul primește 401 și arată doar rundele locale.
- Telefon (`apps/web/index.html`): același cartonaș sub ordinea de zi, pentru lideri, prin acțiunea `board` care exista
  deja (nu cere nimic nou pe Supabase). Tot acolo, deciziile încă deschise (bifa închide; foaia schimbă textul, omul,
  termenul, face o sarcină, scoate) și „Am hotărât ceva la acest rând”.
- Teste: 3 noi (feedback.test.js ×2, pulseserver.test.js ×1); toată suita 827. Încercat în browser cu date inventate: pe
  hub de probă (rundă locală, 6 răspunsuri) și pe înlocuitorul de telefon (rundă inventată, decizie nouă, sarcină din
  decizie, închidere; un membru nu vede nimic și nu cere feedbackul). Neverificat: cu runda adevărată a concertului.

## 2026-12-29 (seara) · PUBLICAT cu acordul proprietarului („Da, pune și publică”): 2026.12.29.3 + pagina de telefon + Supabase

Ce a plecat: ordinea de zi, feedbackul scurt după program, deciziile care nu se pierd, puntea liderilor pentru telefon,
deschiderea și închiderea unei biserici (tot ce era salvat local de la 6f70780 încoace).
- Supabase: migrarea `reverb_pulse` aplicată (tabela `program_pulse`: RLS pornit, nicio regulă, fără drepturi pentru anon
  și authenticated; verificat). Fișierul din repo `20261230090000_reverb_pulse.sql` mai spune în antet „NEAPLICATĂ”: nu
  l-am atins (o migrare aplicată nu se editează); adevărul e aici. Funcții: `reverb-lead-view` v1 (nouă), `reverb-pulse`
  v1 (nouă), `reverb-notify` v4 (era v3). Toate cu verify_jwt = false (fiecare își verifică singură cine o cheamă).
- CUM au fost puse (nou): fișierul `index.ts` de pe Supabase e un singur rând care aduce codul din repo-ul public, de la
  un commit fix (`raw.githubusercontent.com/…/f2743f2…/supabase/functions/<nume>/index.ts`), cu tot cu `_shared`. Așa
  codul pus e literă cu literă cel din repo (plan.js are 165 KB; copiat de mână se putea strica). Se aduce o singură dată,
  la punere; funcția nu citește nimic de pe GitHub cât merge. Întoarcerea la `reverb-notify` dinainte: același rând cu
  commitul 6f70780c521527dff440e3d2873e90f2aeb61c41.
- Încercat ca un străin: fără cont și cu cont fals → 401 la `reverb-lead-view` și `reverb-pulse`; cheie de calculator
  inventată → 403; `reverb-notify` dă aceeași cheie publică de dinainte și refuză pornirea fără secret (401).
- Pagina de telefon: gh-pages 96a1546 (înainte a96f3a9). Calculator: 2026.12.29.3 (ramura actualizari 9f547af).
  Verificarea automată a paginilor NU a rulat (Playwright lipsește în copia de lucru); cele 824 de teste au trecut.
- Neverificat: o rulare adevărată a notificărilor (următoarea: 05:00 UTC), o notificare adevărată „Cum a fost programul?”,
  un om adevărat conectat pe telefon, aducerea răspunsurilor pe calculatorul bisericii.

## 2026-12-29 · Deciziile care nu se pierd (etapa 2 din „Ecosistemul de planificare”) · publicat în 2026.12.29.3

Proprietarul a aprobat direcția din analiza celor două documente ale bisericii („Da, aprob direcția”). Prima nevoie
găsită acolo: o decizie luată la un retreat era copiată de mână în următorul, fără să se vadă ce s-a ales de ea.
Înainte: o decizie era un text cu un nume, bifat în fișa întâlnirii; salvarea trimitea toată întâlnirea.
Acum:
- `plan.js` (și copiile): o decizie ține și termenul (`due`), sarcina făcută din ea (`task`), rândul de pe ordinea de
  zi de la care a plecat (`line`) și ziua în care a fost închisă (`closedAt`). Operație nouă `decision` (o decizie scrisă
  singură, la întâlnirea zilei sau la o întâlnire numită; schimbată; scoasă), ca doi lideri să nu-și strice unul altuia.
  `saveMeeting` de pe o pagină veche păstrează ce nu trimite. `closeDecision` ține ziua închiderii. `decisionsView`:
  deciziile deschise din toate întâlnirile de până azi (întâi cele cu termenul trecut, apoi după termen, apoi cele mai
  vechi), cu starea sarcinii, și câte s-au închis în ultimele 5 săptămâni. Se pot da înapoi din istoric.
- `ordinea.js` / `ordinea.css`: pe fiecare rând din ordinea de zi, „Decizie” (ce am hotărât, cine răspunde, până când;
  rândul se bifează). Sub rânduri, „Decizii încă deschise”: bifa închide, „Fă o sarcină” / „Vezi sarcina”, „Schimbă”,
  „Scoate”. Omul se alege din listă; două persoane cu același nume nu se ghicesc.
- Puntea liderilor (`leadserver.js`, ambele copii): primește și `decision` de la telefon. Telefonul NU arată încă
  deciziile (doar ordinea de zi).
- „Anul pe o pagină”: o celulă ține 2000 de semne (era 400; un anunț lung din tabelul bisericii intrase tăiat).
- Teste: `test/decizii.test.js` (7). Încercat în browser pe o copie cu date inventate (portul 4621): decizie de pe rând,
  sarcină din decizie, închidere, schimbare, scoatere. Neverificat: cu datele adevărate; de pe telefon.

## 2026-12-29 · Ordinea de zi a întâlnirii de echipă + Feedback scurt după program · publicat în 2026.12.29.3; migrarea și cele trei funcții sunt pe Supabase (vezi mai sus)

Cerut de proprietar: Planificarea să înceapă cu ordinea de zi, în care liderii pun de pe telefon sau laptop lucrurile
pentru întâlnirea de echipă (marți); după fiecare program, fiecare voluntar primește o notificare cu un feedback scurt,
pe care îl completează sau îl sare; răspunsurile se văd în ordinea de zi, de unde se pleacă în sarcini și obiective.
Înainte: ordinea de zi era doar o listă în fișa unei întâlniri (Lideri → Întâlniri), fără importanță și fără telefon;
feedbackul exista doar ca formular lung, cerut cu link.
Două comutatoare noi în „Funcții noi”, AMÂNDOUĂ oprite până le pornește biserica: `ordinea` și `puls`.

**Ordinea de zi**
- `apps/local-hub/src/plan.js` (și cele trei copii): operația `agendaItem` (un rând scris singur, ca doi lideri care
  scriu deodată să nu-și strice unul altuia: text, lămurire, importanță 1–3, „și eu”, bifat, mutat la altă zi, scos),
  `agendaView` / `agendaOrder` (întâi ce nu s-a discutat; apoi după importanță, după câți lideri au cerut, cel mai
  vechi primul), `nextMeetDay`, `teamMeetingOn`. Întâlnirea zilei se face singură la primul rând, cu numele fix
  `echipa-<zi>` (telefonul și calculatorul fac aceeași întâlnire, nu două). Ziua întâlnirii: `profile.meetDay` (marți).
  `dayOk` verifică acum că ziua chiar există (30 februarie era primit).
- `apps/local-hub/public/ordinea.js` + `ordinea.css` (noi) și `planning.html`: pagina „Ordinea de zi”, prima în Acasă
  (și primul tab în aspectul vechi). Planificarea se deschide pe ea o dată la fiecare deschidere a aplicației, nu și când
  vii din altă pagină cu un loc anume. Din rând: „Fă o sarcină”, „Fă un obiectiv” (omul se alege din lista de
  voluntari), „Schimbă”, „Amână” (o săptămână), „Scoate”; rândurile rămase nediscutate din ultimele 5 săptămâni apar
  dedesubt, cu „Adu la întâlnirea asta”. Oprită: pagina, tabul și intrarea din meniu dispar; rândurile scrise rămân.
- Telefon (`apps/web/index.html`, `rv.css`): cartonașul „Ordinea de zi” pe prima pagină din Planificare, doar pentru
  lideri: rând nou cu importanță, „+”, bifă, foaia rândului (schimbă, scoate), „Adu-le aici” pentru cele rămase.
- Puntea liderilor (`leadserver.js`, ambele copii): `agendaItem` intră în operațiile primite de la telefon; cine a scris
  rândul și cine a spus „și eu” e omul intrat, pus de server, niciodată ce trimite telefonul.

**Feedback scurt după program**
- `puls-core.js` (nou, trei copii identice): cele șase întrebări (patru note 1–5: starea omului, inima, calitatea
  programului, pregătirea; două texte: ce a mers bine, ce schimbăm), curățarea răspunsului, adunarea (medii; sub 3
  răspunsuri nu se arată nimic; textele în ordine alfabetică, nu a sosirii), fereastra (de la 2 ore la 6 zile după început).
- `supabase/functions/_shared/pulseserver.js` + `supabase/functions/reverb-pulse/index.ts` (noi, NEPUSE): `mine`,
  `answer`, `summary` (omul intrat, membru al bisericii, verificat pe server; adunatul doar pentru coordonatori și
  lideri), `hub` (calculatorul bisericii, cu cheia lui).
- Migrarea `20261230090000_reverb_pulse.sql` (NEAPLICATĂ): tabela `program_pulse`. Un rând de om și de program, FĂRĂ
  utilizator și FĂRĂ oră: ține doar o amprentă (ca omul să nu răspundă de două ori) și ziua. Fără reguli pentru oameni:
  se citește și se scrie doar prin funcție.
- `supabase/functions/reverb-notify` (schimbat, NEPUS): un anunț „Cum a fost programul?” la 2–26 de ore după începutul
  unui program, o singură dată de om și de program, doar dacă biserica a pornit comutatorul; anunțul deschide formularul.
- Calculator: `reverb-sync.js` aduce răspunsurile adunate (cel mult o dată la 5 minute, doar cu comutatorul pornit; o
  greșeală aici nu oprește sincronizarea), `server.js` le dă paginii la `GET /api/pulse` (doar liderilor). Pagina le
  arată sub ordinea de zi; „Pe ordinea de zi” face dintr-un răspuns scris un rând (marcat „din feedbackul unui program”).
- Telefon: cartonașul „Cum a fost programul?” cu „Răspunde” / „Sari peste”; formularul; liderii văd adunatul sub ordinea de zi.

Verificat: testele (`ordinea.test.js`, `pulseserver.test.js`, unul nou în `leadserver.test.js`) și, în browser, cu date
inventate: pagina de calculator pe un hub de probă (zi, noapte, aspectul vechi, fereastră îngustă) și pagina de telefon
la 375 px pe un înlocuitor al serviciului online care folosește aceleași reguli de server.
NEVERIFICAT: funcțiile de pe Supabase (nu au rulat niciodată acolo), notificarea pe un telefon adevărat, legătura
adevărată calculator ↔ Reverb online pentru răspunsuri, datele adevărate ale bisericii.
De știut: telefonul vede comutatoarele doar prin puntea liderilor (`reverb-lead-view`), care nu e încă pusă pe Supabase;
până atunci, pe telefon nu apare nici ordinea de zi, nici feedbackul.

## 2026-12-29 · Administratorul poate închide și redeschide o biserică · PE SUPABASE (migrările `reverb_church_close` + `reverb_church_guard_fix`, `reverb-open` v2); pagina de telefon nepublicată

Cerut de proprietar („pune și opțiunea să pot închide o biserică”), ca să poată opri o biserică deschisă în joacă.
Înainte: o biserică se putea opri doar din Supabase, cu mâna.
- `supabase/functions/_shared/openserver.js`: `closeChurch` (doar administratorul; numele bisericii scris din nou;
  oprește calculatoarele și linkurile ei, șterge codurile de legare în așteptare, scoate oamenii ei din lista de acces;
  tot ce a oprit scrie întâi în „cutia” `church_closed`) și `reopenChurch` (pune la loc exact ce a oprit închiderea;
  ce era oprit dinainte rămâne oprit). Nu se șterge nimic din datele bisericii. Pașii pot fi reluați.
- `supabase/functions/reverb-open/index.ts`: acțiunile `close` / `reopen`; cine e omul se află pe server, din intrarea
  lui (`auth.getUser`), niciodată din ce trimite pagina.
- Migrarea `20261229210000_reverb_church_close.sql` (NEaplicată): `churches.closed_at`, tabela `church_closed` (fără
  reguli pentru oameni) și paza `churches_marks_guard`: un coordonator nu-și poate schimba singur însemnările
  „deschisă singură” / „închisă” (politica `churches_coord_update` îi dă voie să schimbe rândul bisericii lui).
- `apps/web/index.html` (lista administratorului): „Închide” (cere numele bisericii) și „Redeschide”; bisericile închise
  la coadă, fără „Link de coordonator”. Butoanele apar doar dacă baza are `closed_at`.
- De știut: fișierele bisericii închise rămân în spațiul comun; ștergerea definitivă a unei biserici nu există în aplicație.
- Pus pe Supabase în aceeași seară, cu acordul proprietarului. GREȘEALĂ găsită la verificare și reparată pe loc: paza din
  prima migrare chema `private.is_reverb_admin()` pentru orice rol, iar rolul funcțiilor de server nu are voie s-o cheme,
  deci orice schimbare a unui rând din `churches` făcută de o funcție ar fi fost refuzată. A ținut 3 minute (19:25–19:28 UTC);
  jurnalul bazei arată o singură refuzare, a probei mele. Reparat cu `20261229213000_reverb_church_guard_fix.sql`
  (paza rulează cu drepturile stăpânului ei și întreabă „e administrator?” doar pentru un om intrat care chiar schimbă un semn).
- Verificat pe Supabase adevărat: ne-administratorul (fără intrare, intrare falsă, cheia publică) → 403 la `close` / `reopen`;
  coordonatorul bisericii de probă își poate schimba orașul, dar semnele rămân neschimbate; rolul funcțiilor poate pune semnul
  și poate schimba restul rândului (probă într-o tranzacție anulată: nimic n-a rămas schimbat).
  NEVERIFICAT: o închidere și o redeschidere adevărată (cer intrarea administratorului; butoanele nu sunt publicate).

## 2026-12-29 · Pus pe Supabase, cu acordul proprietarului: migrarea `reverb_self_open` și funcția `reverb-open` (v1)

Încercat pe adevăratelea printr-o copie de probă a aplicației de calculator: biserica „Probă Reverb (de șters)” s-a
deschis, telefonul a intrat cu primul cod, codul nou („telefon pierdut”) l-a oprit pe cel vechi și a păstrat același cont,
programul a urcat, deschiderea a fost numărată cu amprenta conexiunii. Biserica de probă a rămas în bază (o șterge sau o
închide proprietarul). Calculatorul și pagina de telefon NU sunt încă publicate cu butoanele noi.

## 2026-12-29 · O biserică se deschide singură în Reverb online, de pe calculatorul ei · nepublicat (funcția și migrarea nu sunt pe Supabase)

Cerut de proprietar („fiecare să poată să-și deschidă propria biserică în Reverb… fără intervenția mea… dar eu să văd ce
biserici s-au deschis”; a ales varianta „hibrid”: baza merge local, serviciul comun e pornit de biserică dintr-un buton).
Înainte: doar administratorul Reverb putea deschide o biserică (formularul din Reverb online) și trimitea el linkul
coordonatorului.
- `supabase/functions/_shared/openserver.js` (reguli curate, testate): `openChurch` verifică numele, numără deschiderile
  (3 pe zi de pe aceeași conexiune, 40 pe zi în total; se ține doar amprenta adresei, trei zile), face biserica însemnată
  `self_opened`, cheia calculatorului (principal) și primul link de coordonator (o oră); dacă ceva se rupe, biserica
  făcută pe jumătate se șterge. `adminLink`: calculatorul principal al unei biserici deschise singure cere un link nou
  pentru ACELAȘI coordonator (telefon nou; cu `lost` îi închide și sesiunile vechi). La bisericile deschise de
  administrator nu merge.
- `supabase/functions/reverb-open/index.ts` (NOUĂ, nepusă) + migrarea `20261229200000_reverb_self_open.sql` (NEaplicată):
  `churches.self_opened`, `invites.by_hub`, tabela `church_opens` (fără reguli pentru oameni).
- `apps/local-hub/src/reverb-sync.js`: `openChurch`, `adminLink`, `status().self`. Linkul de coordonator e dat doar ca să
  fie desenat ca QR; nu se scrie pe disc și nu ajunge în jurnal. `src/server.js` (`/api/reverb`): `open`, `adminLink`,
  doar pentru lider, la calculatorul bisericii, și doar când calculatorul nu e deja legat.
- `apps/local-hub/public/control.html`: în „Reverb online”, pe un calculator nelegat, butonul „Deschide biserica online”
  (numele bisericii, localitatea, numele tău) → cod QR pentru telefonul coordonatorului; pe calculatorul care a deschis
  biserica, bifa „Arată un cod QR pentru telefonul coordonatorului (telefon nou sau pierdut)”. Indicația veche pentru
  codul scurt („Planificare → ＋ Serviciu”) e corectată: „Mai mult → Dispozitive”.
- `apps/web/index.html` (lista administratorului): bisericile deschise singure sunt primele, cu data.
- Doar din aplicația de pe calculatorul însuși (cerut de proprietar: „nu aș vrea ca voluntarii să se joace cu deschisul
  bisericilor”): `open` și `adminLink` cer `localReq(req)`; de pe un telefon sau alt calculator din Wi-Fi răspunsul e 403,
  iar butonul nici nu apare (`atPc` în răspunsul `/api/reverb`). Pagina de telefon și aplicația de telefon nu au acest buton.
- Rămas: QR-ul unic de echipă; contorul de spațiu și locul copiei de siguranță; fișierele grele scoase din serviciul
  comun; ecranul „Pornește cu ce ai deja”; închiderea unei biserici de către proprietar (azi doar din Supabase).

## 2026-12-29 · Puntea telefon ↔ calculator pentru partea liderilor (viziune, obiective, sarcini, întâlniri, grupuri) · nepublicat (funcția nu e pe Supabase)

Cerut de proprietar („toate zonele trebuie să răspundă una cu alta”; „viziunea poate ajunge la toți, obiectivele doar la
coordonatori și lideri”). Înainte: partea liderilor mergea doar între calculatoare (`reverb-lead`, cu cheia unui
calculator); telefonul citea doar programul, echipa și departamentele, deci obiectivele, sarcinile, întâlnirile și
grupurile apăreau goale, iar o sarcină făcută pe telefon rămânea doar acolo.
- `apps/web/core/leadserver.js` (= `supabase/functions/_shared/leadserver.js`, un test verifică): `leadView(lead, actor)`
  dă fiecărui om partea lui (viziunea la toți; obiectivele și întâlnirile la coordonatori și lideri; voluntarul doar
  sarcinile lui și grupurile în care e; `contacts` / `contactsSealed` și foile liderilor nu pleacă la nimeni);
  `saveLeadOps` primește doar cele 11 operații ale părții liderilor, le verifică cu `mayDo` (aceleași reguli ca pe
  calculator), le aplică pe copia cea mai nouă și scrie înapoi doar `goals`, `tasks`, `meetings`, `groups` (restul
  documentului rămâne neatins), cu verificare de versiune.
- `supabase/functions/reverb-lead-view/index.ts` (NOUĂ, nepusă pe Supabase): intrarea omului (JWT verificat pe server),
  apartenența și rolul din `members` / `reverb_admins`; nimic din ce spune telefonul despre sine nu e crezut.
  `reverb-lead` (calculatoarele) și tabela `church_lead` rămân neschimbate: nicio migrare.
- `apps/web/index.html`: la deschidere cere partea omului (`leadLoad`) și o pune peste plan doar pe ecran (`withLead`);
  operațiile părții liderilor merg prin punte (`changeNow`), niciodată în planul pe care îl descarcă toată biserica.
  Cât timp funcția nu e pe server, telefonul merge exact ca înainte.
- Calculatorul nu se schimbă: la următoarea lui sincronizare a părții liderilor (`syncLead`) ia ce s-a schimbat de pe
  telefon, cu aceeași îmbinare în trei.
- Rămas: documentele (paginile de lucru) nu călătoresc nici între calculatoare (`pages` nu e în `LEAD_KEYS`); „Obiectiv
  nou” pe telefon nu are încă buton.

## 2026-12-29 · Dictarea programului înțelege momentele și omul; programele trecute spun că sunt doar de citit · telefon · publicat pe app.reverbw.com

Cerut de proprietar de pe telefon, cu o captură („Îndemn …” căutat ca o cântare, un titlu spus aproape la fel negăsit,
„… la anunțuri” tăiat în două, nimic de adăugat cât timp un titlu lipsea).
- `apps/web/dictate.js`: momente cunoscute după nume (îndemn, predică, mesaj, rugăciune, deschidere, încheiere, poezie,
  mărturie, colectă, binecuvântare, Cina Domnului, bun venit); omul spus după moment merge la „Cine conduce” (scris ca în
  echipă când numele e acolo), restul propoziției la nota momentului; un cuvânt după „la / de / despre…” nu mai începe un
  moment; titlul cu virgulă se reface; celălalt nume al cântării („A / B”, „A (B)”) e recunoscut; un titlu la una-două
  litere de un singur titlu din bibliotecă e luat și marcat „≈ ai spus …”; la negăsit apar până la trei propuneri de atins.
- Cu un titlu negăsit: „Adaugă tot” (intră ca moment simplu cu titlul spus și o notă) sau „Adaugă doar ce am găsit”.
  Nimic nu se adaugă singur.
- Planificare: un program trecut (din Arhivă) arată luna pe dată și rândul „Program încheiat (…): se poate doar citi”.
  Înainte lipsea pur și simplu butonul „+”, fără nicio explicație.
- Verificat: 773/773 teste (unul nou); propoziția lui pe biblioteca adevărată (toate cele șase momente recunoscute); în
  browser pe date de probă (dictare, „Adaugă doar ce am găsit”, programul trecut). Neverificat: cu microfonul iPhone-ului.

## 2026-12-29 · Linkul de calendar făcut pe telefon merge din prima clipă · publicat în 2026.12.29.2 și pe app.reverbw.com

Găsit de proprietar pe iPhone, la o oră după publicare: „Validare eșuată” în Calendar.
- Înainte: telefonul punea cheia întreagă în plan (`newCalKey`). `reverb-cal` caută însă amprenta ei (`calHash`), pe care o
  punea abia un calculator al bisericii, la sincronizarea următoare (până la un minut). Până atunci linkul răspundea „nu mai
  e valabil”, iar „Link nou” apăsat între timp pierdea cheia. În acel minut cheia stătea în planul pe care îl pot citi toți
  membrii bisericii.
- Acum: cheia se face și rămâne pe telefon (`localStorage`, `rv.cal.<biserică>.<om>`); în plan intră doar SHA-256 al ei
  (`setCalHash`, permis omului numai pentru el). Linkul merge imediat. Apple se deschide cu `webcals:` (fără întrebarea de
  „conexiune nesecurizată”), Google primește adresa https.
- Calculatorul (`reverb-sync.js`): `pub` păstrează amprenta venită de pe telefon (înainte o arunca la următoarea
  sincronizare); `mergePlan` își lasă cheia proprie când telefonul a făcut alta sau a oprit linkul. `dropCalKey` și „oprește”
  de pe pagina personală șterg și amprenta.
- ⚠️ Merge pe deplin doar după ce TOATE calculatoarele legate ale bisericii au pornit cu versiunea nouă: unul rămas pe cea
  veche aruncă amprenta la sincronizarea lui.
- Verificat: 772/772 teste (3 noi); în browser pe date de probă (membru: face, vede cele trei calendare, oprește; lider cu
  link vechi: îl poate înlocui sau opri; cheia nu apare pe ecran). Neverificat: cu funcția adevărată și cu Calendarul de pe
  iPhone. Copia `plan.js` de pe Supabase rămâne nepusă.

## 2026-12-29 · Redesign, etapa 4: telefonul (cele cinci meniuri, zi și noapte) · pagina de telefon publicată (gh-pages 2f3c89d); calculatorul: publicat 2026.12.29.1

Ramura `redesign-4-telefon` (pornită din `redesign-3-aspect`). Cerut de proprietar pe 29 dec. cu documentul „REVERB MOBILE —
PREMIUM UI/UX IMPLEMENTATION”. Pagina e tot `apps/web/index.html` (nicio aplicație separată). Fișiere noi: `apps/web/rv.css`
(culorile zi/noapte și piesele carcasei), `apps/web/core/shell.js` (funcții curate: meniuri pe roluri, săptămâna, cifrele
echipei, sarcinile, drumurile), `apps/web/fonts/` (Inter și Instrument Serif, locale, cu licențele). `plan.js`, serverul,
proiecția, luminile, MD&TRACK și Supabase nu sunt atinse. Singura schimbare în paginile calculatorului: `m.html` se deschide
pe Lumini când e chemată cu `?tab=tLumi`.

**Carcasa**
- Înainte: aspect doar întunecat, fonturi luate de pe internet la fiecare deschidere, bara de jos cu Planificare, Proiecție,
  Muzică și (pentru lideri) Azi și Oameni; „Ghid” și „Ieși” scrise sus.
- Acum: un antet (logoul original `wordmark.svg`, notificări, profil, biserica aleasă) și o bară jos cu cinci meniuri:
  Planificare, Proiecție, Lumini, MD & Track, Mai mult. Zi, Noapte sau Automat (Mai mult → Setări). Fonturile sunt în pagină.
  Culorile vechi (`--bg`, `--text`…) arată spre `rv.css`: o singură sursă. Fără sticlă pe suprafețe; emoji-urile din
  ecranele vechi au fost înlocuite cu iconițele aplicației.
- Acum: fiecare meniu își ține pagina; „înapoi” al telefonului merge pagină cu pagină; linkuri `?go=planning/calendar`.
  Linkurile vechi (`?tab=`, linkul personal) merg ca înainte. „Azi” e în Planificare („De rezolvat”), „Oameni” în Mai mult.

**Planificare**
- Înainte: numele bisericii, „Salut”, cardul „Ești programat”, zilele libere și lista serviciilor, una sub alta.
- Acum: logoul și viziunea bisericii (din profilul ei), ce ai de confirmat, următorul serviciu (locuri libere și câți au
  confirmat, din locurile lui reale; un loc liber nu se confundă cu o invitație fără răspuns), scurtături, „Sarcinile
  mele”, „Programul următor”. Pagini: Calendar (Lună, Săptămână, Agenda, Pe duminici), Echipa mea, Disponibilitate,
  Documente, Obiective, Servicii (lista de dinainte, neschimbată). Calendarul săptămânii NU e pe ecranul de acasă
  (proprietarul, 29 dec.: „încarcă prea mult”).
- Nou: „Sarcinile echipei” (Echipa mea): liderul dă o sarcină unui om, cu termen; omul o bifează la el; liderul vede ziua.
  Se folosește regula existentă `saveTask` (omul poate schimba doar „făcut” la sarcina lui).
- Nou: documentele liderilor se deschid și se scriu de pe telefon (`savePage`, `pageLine`, `pageItems`), cu o bară mică
  doar cât scrii.

**Proiecție, Lumini, MD & Track**
- Înainte: Proiecție și Muzică aveau butoane spre calculatorul bisericii; Lumini nu exista pe telefon.
- Acum: fiecare arată starea reală a legăturii cu calculatorul bisericii și ușile spre telecomanda din sală. Nu se
  desenează nicio previzualizare inventată: comenzile live rămân în telecomanda sălii (`m.html`), care urmează.

**Mai mult**
- Acum: Comunitate (Oameni, Departamente, Grupuri), Organizare (Întâlniri, Obiective), Sistem (Setări, Dispozitive,
  Calendarul telefonului, Profil, Ghid). Un rând apare numai dacă omul are ceva real în spatele lui. „Leagă calculatorul”
  s-a mutat la Dispozitive; notificările și „pune pe ecran” la Setări.

**Linkul de calendar** (cerut de proprietar pe 29 dec., după ce a văzut etapa)
- Înainte: linkul de calendar al unui om îl făcea doar liderul sau coordonatorul.
- Acum: fiecare om și-l face și și-l oprește singur (Mai mult → Calendarul telefonului) și alege calendarul: iPhone
  (Apple), Google Calendar sau alt calendar, prin copierea linkului. Regula e în `mayDo` (`plan.js`, cele trei copii
  identice): `newCalKey` / `dropCalKey` sunt permise omului numai pentru el însuși. Copia de pe Supabase (`reverb-plan`)
  NU e pusă: se pune doar cu acordul proprietarului; până atunci, pe telefoanele cu `rv.planFn=1` un membru e refuzat.

**Actualizarea de calculator 2026.12.29.1 (29 dec. seara, cu „da publică”):** etapele 2 și 3 ale redesignului, `m.html` și regula de
calendar din `plan.js`. Înaintea publicării, paginile au fost deschise de mână pe o copie de probă cu biblioteca adevărată
(Planificare, Documente, control, sală, scenă, telefoane, telecomandă): fără erori de pagină. Verificarea automată a paginilor
NU a rulat (Playwright lipsește în copia de lucru). Găsit și reparat atunci: telecomanda primea `?tab=tLumi`, dar lista de la
pornire arunca `tLumi` și deschidea Proiectez. Neverificat: pe Mac mini, cu proiectorul și luminile legate.

**Publicat pe 29 dec., cu acordul proprietarului („da publică pe telefon”):** doar pagina de telefon, pe gh-pages (2f3c89d =
`apps/web` de la d944161). Revenire: eticheta `mobil-inainte-de-carcasa` (= 90b4fce). Odată cu ea au ajuns pe site și părțile
de pagină ale ramurilor `aplicatie-telefon` și `redesign-2-siguranta` (`core/applink.js`, `core/offline.js`, `core/native.css`,
`core/church.js`, `keepLook` din `plan.js`), care până acum erau nepublicate. NEpublicate: actualizarea de calculator
(etapele 2–3 și `m.html` cu Lumini) și copia `plan.js` de pe Supabase.

Verificat: 769/769 teste (11 noi în `telefon-carcasa.test.js`); în browser la 390 px pe date de probă, ca membru, lider și
coordonator, zi și noapte, și la 1280 px. Neîncercat: pe iPhone, cu date reale, cu calculatorul bisericii legat.

## 2026-12-29 · Redesign, etapa 3: aspectul „premium Light Mode” (carcasa și documentele) · publicat 2026.12.29.1

Ramura `redesign-3-aspect` (pornită din `redesign-2-siguranta`). Cerut de proprietar pe 29 dec. cu o imagine de referință
și documentul „REVERB — Implementare design premium Light Mode”. Fișiere noi: `public/rv.css` (culorile, fonturile și
piesele carcasei, zi și noapte), `public/rv-shell.js` (antetul, cele opt locuri, biblioteca, meniul bisericii și al
profilului), `public/fonts/instrument-serif*` (font local, licență OFL alături). Niciun strat de stil în plus peste
Planificare: `atelier.css` își ia acum culorile din `rv.css`, iar așezarea nouă e secțiunea 20 din același fișier.
Serverul, proiecția, luminile, MD&TRACK și telefonul nu sunt atinse.

**Antetul și meniul Planificării** (aspectul Zi / Noapte, fereastră lată)
- Înainte: în stânga, o bară cu „reverb” scris cu alt font lângă un semn cu bare audio, cartonașul bisericii, căutarea și
  16 intrări pe cinci grupe. Sus, un rând cu Asistent, Ghid, Planning Center și aspectul. Biserica se schimba doar din Live.
- Acum: un antet pe toată lățimea cu logoul original REVERB (`wordmark.svg`, neschimbat), biserica în care lucrezi
  (se poate schimba de aici, cu aceeași întrebare când un program e pe ecran), modulele Planificare / Proiecție / Lumini /
  MD & Track, starea reală (LIVE, PREGĂTIRE sau FĂRĂ LEGĂTURĂ), Asistentul, căutarea, ce cere atenție și profilul. La
  profil s-au mutat Ghidul, Planning Center, „Viziunea echipei și logo-ul” și aspectul (cu „Ca înainte”).
- Acum: în stânga sunt opt locuri (Acasă, Documente, Calendar, Servicii, Comunitate, Evenimente, Cântări, Analiză).
  Fiecare adună intrările de dinainte; ele apar în coloana de lângă („biblioteca” locului). Un loc cu o singură intrare
  nu are coloană. Nicio intrare nu a dispărut și niciuna nu și-a schimbat adresa (`rv.dnav` ține aceleași chei).
- Jos în bară scrie adevărul despre Reverb online: „Sincronizat”, „Nesincronizat” sau „Doar pe acest calculator”.

**Documentele** (`pagini.html`, fostele „Pagini de lucru”)
- Înainte: o pagină separată, cu altă bară, doar pe zi, cu aceeași imagine cu munți deasupra fiecărei pagini și cu
  panoul din dreapta mereu deschis.
- Acum: aceeași carcasă ca Planificarea, zi și noapte (aspectul ales acolo). Biblioteca ține documentele pe dosare
  (eticheta paginii), apoi listele de dinainte (Privire de ansamblu, Calendar, Sarcini, Obiective, Idei, Feedback,
  Analiză). Titlurile sunt în Instrument Serif, textul în Inter. Imaginea de sus e a fiecărui document: se schimbă sau
  se scoate din butonul din colțul ei (alegerea se ține deocamdată pe acest calculator). Panoul din dreapta e ascuns
  până îl ceri.
- Nou: documentul „Viziunea”, făcut din datele bisericii (viziunea, misiunea, valorile din „Cum lucrăm noi”; pașii
  drumului cu obiectivele lor). Viziunea și misiunea se scriu pe loc; o direcție deschide obiectivele ei. Nu ține nimic
  în dublu și nu are niciun text de probă.

**Ce NU e făcut în această etapă** (spus și proprietarului)
- Editorul scrie tot pe rânduri: aldin și cursiv pe rând, fără font, mărime, culoare, evidențiere, aliniere, tabele,
  imagini în text, comentarii sau istoric. Bara de sus arată doar ce merge. Pentru rest trebuie un editor rich-text
  (de evaluat Tiptap / ProseMirror), cu schimbare în felul în care se păstrează un rând.
- Proiecția, Luminile, MD & Track și telefonul arată ca înainte. Panourile nu se trag încă de margine.
- În Planificare, rândul de file din „Planul” are încă emoji; cardurile din Comunitate sunt cele de dinainte.

## 2026-12-29 · Redesign, etapa 2: siguranța bisericii (o biserică nu se mai poate amesteca cu alta) · publicat 2026.12.29.1

Ramura `redesign-2-siguranta` (pornită din `aplicatie-telefon`). Cerut de proprietar în planul de redesign din 29 dec.:
„Verifică problema existentă în care headerul afișează Râul Vieții, iar formularul interior poate afișa Betleem.
Elimină posibilitatea modificării accidentale a datelor altei biserici.” Nicio schimbare de aspect.
Fișier nou: `apps/web/core/church.js`. Teste: `test/telefon-o-singura-biserica.test.js` (10),
`test/calculator-biserica-in-siguranta.test.js` (3, pe server pornit de probă).

**Telefon (Reverb online și aplicația)**
- Înainte: două selectoare de biserică, cel de sus și cel din „Oameni”, care nu se țineau unul după altul. Linkurile noi,
  rolurile, departamentele și scoaterea unui om se scriau la biserica din selectorul de jos. Cu o singură biserică
  coordonată, selectorul de jos nici nu se vedea.
- Acum: un singur selector, cel de sus. „Oameni” lucrează în biserica aleasă acolo și scrie numele ei. Dacă în biserica
  aleasă nu ești coordonator, „Oameni” spune asta și îți arată bisericile în care ești, cu o atingere.
- Înainte: la fiecare redeschidere (și la fiecare actualizare) reveneai la prima biserică din listă.
- Acum: biserica aleasă se ține minte pe telefon.
- Înainte: ce era în curs de salvare se lega de biserica de pe ecran în clipa salvării. Dacă schimbai biserica între timp,
  o schimbare putea ajunge în coada celeilalte biserici, prima schimbare din coada bisericii noi putea fi scoasă
  netrimisă, iar programul bisericii vechi putea apărea sub numele celei noi.
- Acum: fiecare salvare, coada de schimbări, răspunsurile „Când pot sluji”, codul de legare a calculatorului, lista
  calculatoarelor și fișierul predicatorului poartă biserica pentru care au pornit. Ce se întoarce târziu pentru altă
  biserică decât cea de pe ecran se păstrează pentru biserica lui și nu se desenează.
- Înainte: la ieșirea din cont rămâneau pe telefon programele păstrate și schimbările netrimise ale bisericilor.
- Acum: la ieșire se șterg (`rv.doc.*`, `rv.queue.*`, `rv.church`).
- Editorul de cântări spune în titlu biserica în care scrie, când ești în mai multe.

**Calculatorul bisericii**
- Înainte: după schimbarea bisericii, Planificarea deschisă rămânea cu planul bisericii vechi sub numele celei noi, iar ce
  modificai se scria în biserica nouă.
- Acum: fiecare răspuns al calculatorului spune al cui e planul (`x-church`); Planificarea și Paginile de lucru trimit
  biserica odată cu fiecare modificare, iar calculatorul refuză o modificare făcută pentru altă biserică decât cea activă
  (409, cu mesaj pe înțeles). La schimbarea bisericii, Planificarea deschisă se reîncarcă singură.
- Înainte: schimbarea bisericii golea ecranul fără nicio întrebare, chiar cu un program pe ecran.
- Acum: dacă ceva e pe ecran, schimbarea (sau deschiderea unei biserici noi) cere o a doua confirmare, bifată.
- Comanda „Atmosferă” (`itemAtmosphere`) își păstrează regula ei de biserică, neschimbată.
- Motoarele de proiecție, lumini, audio și sincronizare nu au fost atinse.

**Telecomanda de pe telefon (`m.html`, pe Wi-Fi-ul bisericii)**
- Înainte: fără legătură, butoanele rămâneau active; apăsai, telefonul dădea atingerea de „făcut”, iar comanda se pierdea
  fără niciun semn (doar punctul mic roșu din colț).
- Acum: când legătura cade apare sus „Fără legătură cu calculatorul bisericii. Comenzile nu pleacă.” O apăsare în acest
  timp spune „Comanda nu a plecat” și dă altă atingere (dublă), nu pe cea de „făcut”. `hub.send` întoarce acum `true` /
  `false` (a plecat sau nu).

**Baza de date (doar citit, nimic schimbat)**
- Toate cele 29 de tabele au regulile de acces pornite; tabelele cu date de biserică cer rol în acea biserică.
- Încercat pe baza reală, într-o tranzacție anulată: un cont străin nu vede nimic; un membru al unei singure biserici vede
  planul, oamenii și departamentele unei singure biserici.
- De știut: un membru vede rândul (nume, localitate, adresa calculatorului) al tuturor bisericilor din rețeaua lui.

**Rămas, nefăcut**
- Biserica de lucru din Planificare separată de biserica producției LIVE, pe calculator: azi calculatorul are o singură
  biserică activă pentru tot. Cere o schimbare mai adâncă în server (86 de locuri citesc planul bisericii active).
- Biblioteca de cântări de pe telefon rămâne comună bisericilor tale (o cântare din program se potrivește după titlu).
- Numele și logo-ul unei biserici scrise în cod la importul planului anual (`planning.html`, „Pune logo-ul…”): e o
  funcție cerută, nu o problemă de siguranță (importul întreabă în ce biserică intră planul). De generalizat cu acordul lui.
- **Încercat efectiv:** pagina de telefon în browser, cu un înlocuitor local al serviciului online și două biserici
  inventate (Oameni scrie doar în biserica de sus; biserica ținută minte; răspuns lent al altei biserici; salvare în
  curs la schimbare); aplicația de calculator pornită de probă cu date inventate (fereastra de confirmare cu și fără
  bifă; Planificarea trece singură la biserica nouă).
- **Neverificat:** pe un telefon adevărat și cu două biserici reale; telecomanda fără legătură doar prin test, nu pe telefon.

## 2026-12-29 · Aplicația de telefon se poartă ca o aplicație (nu ca o pagină web) · nepublicat

Ramura `aplicatie-telefon`. Proprietarul, după ce a văzut-o în simulator: „pare că e pagină web... un redizain putem face?”.
Aici e doar **cum se poartă**; aspectul nou vine din pachetul lui de design (ChatGPT), nu se ghicește. Totul e doar în
copia care intră în aplicație: `prepare-www.mjs` pune `class="native"` pe `<html>`, leagă `apps/web/core/native.css`
și oprește mărirea paginii. Pagina din browser nu primește nimic din astea. Teste: `test/telefon-ca-aplicatie.test.js`.

- Înainte: pagina se întindea peste capete când trăgeai de ea; o apăsare lungă selecta cuvinte și deschidea balonul
  „Copiază / Caută”; două degete sau două atingeri măreau pagina; la pornire apăreau antetul și „Se încarcă…”.
- Acum, în aplicație: pagina nu se mai întinde peste capete; apăsarea lungă nu mai selectează text (în căsuțele în care
  scrii se poate în continuare); pagina nu se mai mărește; la pornire rămâne semnul Reverb, în același loc ca pe ecranul
  de pornire al telefonului, până știe cine ești; la schimbarea zonei (Planificare, Muzică…) telefonul dă o atingere
  scurtă în mână (`@capacitor/haptics`).
- Neschimbat: culori, mărimi, așezare, texte. „Ghid” și „Ieși” sus, lista lungă de pe prima pagină și bara de jos cu
  efect de sticlă țin de aspect: rămân pentru redesign.
- Pentru proba pe telefonul proprietarului: cererea „Associated Domains” (linkul deschide aplicația) e doar în
  varianta de magazin (Release), ca varianta de probă (Debug) să se instaleze cu orice cont Apple.
- Încercat: în browser, pe copia din aplicație (regulile sunt aplicate; căsuțele rămân selectabile); în simulator:
  pornirea cu semnul, apoi programul; atingerea e cerută telefonului la schimbarea zonei (în jurnalul aplicației).
- **Neverificat:** pe un telefon adevărat (atingerea în mână, întinderea paginii, apăsarea lungă nu se pot simți în simulator).

## 2026-12-29 · Aplicația de telefon, pasul M2d: linkul apăsat deschide aplicația · nepublicat, încă nelegat de site

Ramura `aplicatie-telefon`. Cerut de proprietar ca „intrare mai simplă în aplicație”. Doar în aplicație (`NATIVE`).
Fișiere noi: `apps/web/core/applink.js`, `apps/mobile/scripts/make-links.mjs`, `ios/App/App/App.entitlements`;
teste: `test/telefon-link.test.js`. Pachet nou în `apps/mobile`: `@capacitor/app` (cel prin care telefonul dă adresa).

- Înainte: linkul personal din WhatsApp deschidea browserul. În aplicație intrai doar lipind linkul în căsuța de la ușă.
- Acum (după ce site-ul primește cele două fișiere de mai jos): apeși linkul din WhatsApp → se deschide aplicația și ești
  intrat, fără să copiezi nimic. La fel codul QR al unui calculator (`#leaga=`). Pagina face cu linkul exact ce face în browser.
- Se ia numai `https://app.reverbw.com/` (pagina principală). Telecomanda, regia, feedbackul și „Descarcă” rămân în browser.
- Fără „adresă proprie” a aplicației (de tipul `reverb://`): pe aceea ar putea-o cere și altă aplicație și ar lua linkul omului.
- **Ce lipsește ca să meargă pe telefoane** (nu se poate fără proprietar):
  1. numărul echipei din contul Apple de dezvoltator și, pentru Android, amprenta cheii de semnare (la M5);
  2. `node scripts/make-links.mjs --apple … --android …` scrie cele două fișiere în `apps/web/.well-known/`;
  3. publicarea paginii de telefon (gh-pages), cu acordul proprietarului. De verificat atunci că GitHub Pages le servește
     cum le vor Apple și Google.
- Încercat: testele; în simulator, o adresă de probă trimisă aplicației (cu o schemă pusă doar pentru probă și scoasă apoi)
  ca să văd că adresa ajunge în pagină fără biblioteca Capacitor din pagină.
- **Neverificat:** linkul adevărat apăsat în WhatsApp (nu se poate până la pașii 1–3); Android.

## 2026-12-29 · Aplicația de telefon, pasul M2a: programul, versurile și acordurile fără internet · nepublicat

Ramura `aplicatie-telefon`. Totul e pornit **doar în aplicație** (`NATIVE`, adică `Capacitor.isNativePlatform()`): pagina
din browser nu încarcă fișierul nou și nu se schimbă. Calculatorul central nu e atins. Fișier nou: `apps/web/core/offline.js`;
teste: `test/telefon-fara-internet.test.js` (și cu biblioteca Supabase adevărată, cu un internet de probă).

- Înainte: fără internet aplicația nu pornea deloc (biblioteca venea de pe internet). Dacă deschideai Reverb online fără
  semnal, programul nu apărea, deși o copie a lui era pe telefon, iar după o oră de la ultima folosire apărea ușa de
  intrare. Versurile și acordurile nu se păstrau pe telefon.
- Acum, în aplicație:
  - biblioteca e pusă înăuntrul aplicației, deci pornește și fără semnal;
  - tot ce citește pagina cât ești conectat (cine ești, bisericile tale, programul, oamenii, lista cântărilor) se păstrează
    și pe telefon; când internetul nu răspunde (sau nu răspunde în 7 secunde, cum e într-o sală cu semnal slab), pagina
    primește ultima copie și scrie „Fără internet · vezi ultima copie de pe telefon”;
  - versurile și acordurile cântărilor din serviciile care urmează (de ieri până peste 21 de zile, cel mult 80) sunt
    aduse dinainte și păstrate; orice altă cântare deschisă o dată rămâne și ea;
  - rămâi conectat fără internet: reînnoirea care nu ajunge la server primește răspuns de pe telefon, câte două minute,
    până revine internetul; atunci se face singură reînnoirea adevărată și programul se reîmprospătează;
  - „Ieși” golește tot ce s-a păstrat pe telefon;
  - îndemnul „Reverb ca aplicație pe telefon → Adaugă pe ecranul principal” nu mai apare în aplicație.
- Ce NU se păstrează: linkurile oamenilor, notificările, fișierele audio (mixerul le ține deja pe cele ascultate), nimic
  din ce scrie pe server. Ce schimbă liderul fără internet așteaptă în coada care exista deja.
- Găsit la probă și reparat: biblioteca pusă în aplicație, încărcată dintr-un modul, oprea pagina pe „Se încarcă…”
  (nu-și găsea adresa în aplicație). Acum e încărcată ca fișier simplu, înaintea codului paginii.
- Încercat: în teste, cu biblioteca adevărată (deschis fără internet cu o conectare veche: rămâi conectat, programul apare
  pe loc); în simulatorul de iPhone, cu internet: aplicația pornește cu biblioteca din ea și arată programul.
- **Neverificat:** fără internet în aplicația însăși (simulatorul nu poate fi scos de pe internet de aici) și pe un
  telefon adevărat; Android.

## 2026-12-29 · Aplicația de telefon, pasul M1: carcasa pentru iPhone și Android · nepublicat

Ramura `aplicatie-telefon`. Brief-ul proprietarului: `docs/SCRIPT.md`, „Aplicațiile de telefon: Android și iPhone”.
Proprietarul: „aplicația de telefon nu trebuie să fie identică cu cea de pe laptop... e doar o extensie”. Calculatorul
central (`apps/local-hub`) nu e atins; i s-a adăugat doar un test.

- Înainte: Reverb pe telefon era doar pagina app.reverbw.com, pusă pe ecran din browser. În proiect mai era `apps/ios`,
  o aplicație mică de iPhone din noiembrie („Betleem”, `ro.betleem.echipa`), care doar deschidea telecomanda de pe
  calculatorul bisericii și n-a ajuns niciodată în App Store.
- Acum: `apps/mobile`, o carcasă Capacitor 9 pentru iPhone și Android în jurul lui Reverb online. Identificator
  `com.reverbw.app`, nume „Reverb”, iconul și ecranul de pornire desenate din logoul și culorile din `apps/web`. Pagina
  nu e scrisă a doua oară: `npm run sync` o copiază din `apps/web`. `apps/ios` a fost scos, cu acordul proprietarului
  („Da, o înlocuiește”); rămâne în istoricul git.
- În `apps/web` s-a schimbat un singur lucru, doar pentru aplicație: linkurile pe care le trimiți altcuiva (linkul
  personal, „Când pot sluji”, reamintirea pe WhatsApp, ghidul) ies cu adresa publică app.reverbw.com, nu cu adresa
  internă a aplicației. În browser nu se schimbă nimic.
- Încercat: construit și pornit în simulatorul de iPhone (iPhone 18 Pro, iOS 27.2); se deschide ușa de intrare, iar
  iconul „Reverb” apare pe ecranul telefonului. Capturi: la proprietar, în dosarul „Aplicatia de telefon”.
- **Neverificat:** intrarea cu un link adevărat; Android (pe acest Mac lipsesc Android Studio și Java, proiectul e doar
  generat); un iPhone adevărat; deschiderea linkurilor spre calculatorul bisericii din aplicație.
- Rămase pentru pașii următori: fără internet aplicația nu pornește (biblioteca Supabase și fonturile vin de pe internet,
  iar copia programului nu apare la redeschidere): M2a. Linkul din pagina de feedback are aceeași problemă cu adresa
  (fișier comun cu calculatorul central, neatins acum). În App Store există deja „Reverb: Buy & Sell Music Gear”
  (Reverb.com): numele din magazin se hotărăște la M4.

## 2026-12-28 · Atmosferă: fundalul și lumina unui moment, împreună + schița scenei · publicat 2026.12.28.1

Ramura `evaluare-studio-2`, peste Studio 2. Pachetul „Reverb complet · Studio, Atmosferă, Scenă” (fișierul `dupa-studio-2.patch`),
aplicat cu acordul proprietarului: `public/atmosfera.js`, `public/atmosfera.css`, `public/lumini-manual.js` (noi) și trei locuri
în `public/control.html`. Pe lângă pachet, cerut tot de proprietar: salvarea fundalului și a luminii dintr-o singură comandă,
pe calculatorul central (`src/atmosfera.js` nou, o comandă nouă în `src/server.js`, `test/atmosfera.test.js`).

Atmosferă (fereastra):

- Înainte: fundalul unui moment se punea din Fundaluri (📌), iar lumina lui din pagina Lumini. Nu le vedeai împreună și erau
  două salvări separate.
- Acum: butonul „Atmosferă” (în Fundaluri și în pagina Lumini) deschide o fereastră cu momentul ales: scena desenată în stânga,
  fundalurile și scenele de lumini în dreapta. Cât alegi, nu pleacă nimic spre ecrane sau spre lumini („Previzualizare
  locală”). „Aplică momentului” salvează; „Renunță” lasă totul cum era. Luminile pe secțiuni și pe slide-uri nu se ating.

Salvarea împreună (calculatorul central):

- Înainte (în pachet): fereastra trimitea două comenzi una după alta (fundalul, apoi lumina). Dacă a doua nu ajungea,
  rămânea salvată doar jumătate.
- Acum: o singură comandă, `itemAtmosphere`. Calculatorul central verifică tot înainte să scrie ceva și apoi le pune pe
  amândouă, sau refuză și nu schimbă nimic. Refuză când: momentul e LIVE; momentul nu mai e în program; reglajele lui s-au
  schimbat de când s-a deschis fereastra (alt operator); biserica sau programul deschis e altul; fundalul nu mai e în
  bibliotecă; scena de lumini nu mai există; cel care cere nu are drept de control. Fereastra arată motivul.
- Momentul e căutat după numărul lui propriu, nu după locul din listă: dacă altcineva mută programul între timp, salvarea
  ajunge tot pe momentul bun.
- Un singur „Anulează” (Ctrl+Z) scoate și fundalul, și lumina („atmosfera momentului”).
- Comenzile vechi (`itemBackground`, `linkLight`) au rămas neschimbate: 📌 din Fundaluri și legarea luminilor merg ca înainte.
- Hubul nu are un număr de versiune al programului; în locul lui se verifică biserica, programul deschis, numărul momentului
  și valorile de la care a pornit fereastra.

Așază luminile (schița scenei):

- Înainte: nu exista.
- Acum: în Atmosferă, „Așază luminile” deschide o schiță pe care pui bare LED și spoturi unde stau în sală: clic pe scenă,
  tragi de mijloc ca să muți, de capăt pentru lungime și unghi, Duplică, Copie în oglindă, Elimină, Anulează. Schița se
  ține doar pe calculatorul acela (în browser, pe biserică) și e folosită doar la desenul din Atmosferă. Nu comandă luminile
  adevărate și nu trimite nimic spre DMX, MIDI sau pupitru.

Ce nu s-a schimbat: motoarele de proiecție, lumini, audio, MIDI, DMX, Art-Net; playerul de film; Studio; ce se proiectează.

Verificat: 717 din 717 teste (3 noi: regulile salvării; pe un hub adevărat cu doi operatori: amândouă deodată, refuz la LIVE,
la valori schimbate, la fișier sau scenă lipsă, fără drept de control, altă biserică, alt program, program mutat, moment
scos, un singur Ctrl+Z, scoaterea amândurora). În browser, pe copia de probă, noapte și zi, 1440 și 900 px: alegere, Renunță,
Aplică, Anulează/Refă, moment LIVE blocat, refuzul serverului arătat în fereastră, program mutat de alt operator, deschidere
din Fundaluri și din Lumini, schița cu mouse-ul (pus, mutat, lungit, oglindă, anulat, salvat, rămas după reîncărcare),
fereastră opacă fără blur, Play pe slide și Studio merg ca înainte, fără erori în consolă.

Neverificat: aplicația instalată (Mac și Windows), sala adevărată, tabletă și telefon, multe fundaluri video în listă,
schița cu tastatura. De știut: schița nu se mută pe alt calculator; bara de sus din pagina Lumini iese din margine la
1440 px când există scene (era așa și înainte de pachet).

## 2026-12-28 · Proiecție pe calculator și Studio 2 (propunerea de aspect) · publicat 2026.12.28.1

Ramura `evaluare-studio-2`, peste `player-video-refacut`. Pachetul „Reverb PC · Studio 2” (fișierul `complet.patch`, făcut pe
baza dd90ef2), aplicat cu acordul proprietarului: `public/projection.css` (nou), `public/control.html`, manualul. Doar fereastra
operatorului: nimic din ce se proiectează și niciun stil salvat nu se schimbă. Motoarele (proiecție, lumini, audio, MIDI, DMX)
nu sunt atinse.

Proiecție (modul Proiectez, aspectul nou):

- Înainte: barele de reglaje (ordinea versurilor și stilul textului) stăteau deschise și, pe un ecran de laptop, slide-urile
  aproape nu se mai vedeau. Acum: stau închise la început; le deschizi din „Ordine” și „Aspect”, două butoane cu nume, și rămân
  cum le-ai lăsat. Butoanele filmului rămân la vedere.
- Înainte: pe o fereastră îngustă unele comenzi din bara de sus ieșeau din fereastră. Acum: după ce „Mai mult” a strâns tot ce
  se poate strânge, comenzile trec pe rândul următor.
- Înainte: dacă verificarea dinaintea slujbei nu primea răspuns, nu spunea nimic. Acum: apare „?” pe buton și un rând care
  spune că verificarea nu e disponibilă; o poți încerca din nou.
- Suprafețele panourilor sunt pline, cu o muchie fină (mate).

Studio (editorul slide-ului):

- Înainte: creionul era ascuns în Proiectez (doar dublu-clic); reglajele erau o singură listă lungă; panoul cuvintelor apărea
  la mijloc și îngusta imaginea; fereastra era străvezie și pagina din spate se vedea prin ea.
  Acum: pe un slide de cântare, la trecerea cu mouse-ul, apare butonul „Studio”. Previzualizarea 16∶9 stă pe loc în stânga, un
  singur panou de reglaje în dreapta, cu cinci file: Text, Cuvinte, Mișcare, Straturi, Secțiuni. Sub imaginea animată alegi un
  cuvânt și se deschide fila Cuvinte, fără ca imaginea să-și schimbe lățimea.
- Nou: „Stil rapid” (Lectură, Titlu, Discret) și trei intrări la un clic (Cinematic, Editorial, Lumină). Folosesc aceleași
  reglaje ca până acum; nu trimit nicio comandă pe ecrane.
- Nume schimbate: „Gata” → „Salvează”, „Rupe aici” → „Separă aici”, „Caseta pe tot ecranul” → „Extinde caseta”, „Lipește pe toată
  cântarea” → „Aplică pe cântare”, „Vezi stilul” → „Redă”. La fel ca înainte: săgețile, Esc și clicul în afară salvează;
  „Renunță” nu păstrează nimic.
- Sub 980 px lățime, imaginea și reglajele curg una sub alta.

Adăugat de mână față de pachet:

- Împăcat cu playerul de film: slide-ul cu film își păstrează ▶/⏸, bara și timpul.
- Mat, la cererea proprietarului („suprafețe mate, fără sticlă sau luciu”): fereastra Studio e opacă, fără dunga albă de sus și
  fără marca din colț (ajungea sub „Renunță” și „Salvează”); fundalul din spatele ei e aproape plin.
- Jurnalul: pachetul venea cu trei note scrise pe o versiune mai veche a acestui fișier; sunt strânse aici.

Verificat pe o copie de probă (noapte, zi, 1440 și 900 px lățime): cele cinci file, stil rapid, intrare, culoare pe un cuvânt,
Salvează, Renunță, Esc (tasta adevărată: închide și salvează, ecranele rămân cum erau), săgeata spre slide-ul următor, ▶ pe
slide-ul cu film; nicio eroare în consolă; aspectul vechi (fără „Optical Glass”) încă deschide Studio. Testele aplicației: 714 din 714 trec (niciunul nou: schimbarea e de aspect). Neverificat: aplicația instalată (Mac, Windows), un monitor
adevărat de sală, titluri foarte lungi, straturi multe, „Toată cântarea” / „Toate cântările”, navigarea doar din tastatură.

## 2026-12-28 · Playerul de film, refăcut · publicat 2026.12.28.1

Ramura `player-video-refacut`. `public/film.js` (nou: regulile ceasului), `src/server.js`, `public/client.js`, `public/main.html`,
`public/control.html`, testele `film.test.js` + două în `hub.test.js`, manualul.

Ce s-a întâmplat la concertul din 27 dec. (reprodus pe o copie de probă înainte de reparat):

- Înainte: ceasul filmului pornea doar la un clic pe slide. Dacă ajungeai pe film cu săgeata, cu telecomanda, cu „Singur la … s”
  sau cu o comandă, filmul lua ceasul vechi (de la pornirea Reverb sau de la filmul dinainte), sărea direct la sfârșit și rămânea
  înghețat pe ultimul cadru. ▶ din rând doar îl punea pe pauză și înapoi, tot la sfârșit.
  Acum: filmul pornește de la 0 de fiecare dată când ajunge pe ecrane, oricum ajunge acolo.
- Înainte: după ce filmul se termina, ▶ și clicul pe slide nu mai făceau nimic; mergea doar „De la început”.
  Acum: ▶ (sau clic pe slide) pe un film terminat îl pornește încă o dată. Clic pe slide-ul unui film pus pe pauză îl pornește.
- Înainte: previzualizarea „Sală” din Proiectez reda filmul CU SUNET, în același timp cu fereastra din sală, la câteva zecimi de
  secundă distanță: ecou. La fel un al doilea ecran pe același calculator.
  Acum: un singur loc are sunetul (fereastra din sală). Previzualizarea, scena și un al doilea ecran de pe același calculator sunt
  copii mute care merg odată cu ea. Pe un laptop singur, fără fereastră de sală, sunetul rămâne în previzualizare, ca înainte.
- Înainte: toate ecranele săreau la un ceas pornit înainte ca filmul să se încarce, deci începutul filmului se pierdea (cu atât
  mai mult cu cât fișierul e mai mare).
  Acum: ecranul cu sunetul redă filmul de la începutul lui adevărat și îi spune calculatorului unde e; ceasul îl urmează pe el.
  Tot el spune cât durează filmul și când s-a terminat.
- Înainte: la ecran negru filmul dispărea, dar ceasul mergea; la întoarcere sărea în față sau la sfârșit.
  Acum: la ecran negru filmul așteaptă unde era; ▶ îl aduce înapoi pe ecrane și merge mai departe de acolo.
- Înainte: butoanele filmului erau doar în rândul mic de sub unelte.
  Acum: slide-ul cu film are ▶/⏸ în mijloc, bara (clic = sare acolo) și timpul. Rândul rămâne (±10 s, de la început, sunet).
- După o repornire a Reverb cu un film pe ecrane, filmul așteaptă la început; nu mai pornește singur, cu sunet.

Verificat: 7 teste noi și unul vechi rescris (714 în total, toate trec); pe copia de probă, cu o fereastră „sală” și fereastra de control: săgeată spre film, sfârșit, ▶ după
sfârșit, pauză, clic pe slide, ecran negru, salt pe bară. Neverificat: în aplicația instalată (Mac și Windows), cu proiector
adevărat și sunet în boxe, YouTube, un film 4K mare, două calculatoare legate.

## 2026-12-25 · Planificare nu mai șterge aspectul pus în Proiectez · publicat în 2026.12.25.3 (cu „da”)

Ramura `acorduri-asezate`. `plan.js` (cele trei copii identice) + testul `planificare-pastreaza-aspectul.test.js`.

- Înainte: orice schimbare a programului din Planificare (un moment scos, mutat, redenumit, un ton schimbat) ștergea de pe TOATE momentele programului ce se pune în Proiectez: stilul textului, fundalurile pe secțiuni, stilul unui singur slide, straturile, notele de slide. Dacă programul era și pe ecrane, se ștergeau și de acolo. Găsit pe 25 dec., la scoaterea unui moment dintr-un program de concert.
- Acum: momentele care rămân își păstrează aceste câmpuri, luate de pe momentul cu același id așa cum era pe calculator (niciodată din ce trimite pagina). „Anulează” din istoric aduce înapoi și aspectul momentului scos. Dacă pe un rând pui altă cântare, ce era pus slide cu slide pleacă (nu se mai potrivește), stilul cântării rămâne.
- Ce hotărăște Planificare rămâne al ei: o lumină sau un fundal scos de acolo nu se întoarce.
- Rămas: aceeași greșeală la o schimbare făcută de pe telefon, până când funcția online (`reverb-link`) e pusă din nou pe Supabase cu aceeași regulă (doar cu „da”). „Copiază programul din alt serviciu” și „Anulează” după ștergerea unui program întreg tot fără aspect, ca înainte.
- Verificat: 7 teste noi (707 în total) și o probă pe o copie cu date de probă: moment scos, moment mutat, programul și lista de pe ecrane cu aspectul întreg. Neverificat: pe ecrane, Windows, Mac mini.

## 2026-12-25 · Cântările cu acorduri, așezate ca o foaie de trupă (tipărit / PDF) · publicat în 2026.12.25.2 (cu „da”)

Ramura `acorduri-asezate`. Doar `apps/local-hub/public/print.html` (pagina „Tipărește” cu „Acorduri” bifat).

- Înainte: o singură coloană îngustă, fiecare secțiune scrisă de câte ori se cântă, acordurile lipite între ele și de rândul de sus; o cântare lua 2 pagini.
- Acum: titlu + ton și BPM în dreapta, harta cântării (C · V1 · C …) sub titlu, două coloane, fiecare secțiune cu eticheta ei colorată în stânga. O secțiune care se repetă e un singur rând cu primele cuvinte. Rândurile lungi se rup între cuvinte, un cuvânt cu acord în mijloc rămâne întreg (cu liniuță unde acordul l-a despărțit). Literele pornesc de la 16 px și coboară până la 11 px ca o cântare să încapă pe o foaie.
- Semnele `*…*` și `<b>` din text nu se mai tipăresc.
- Verificat: PDF cu 13 cântări dintr-un program adevărat, privit pagină cu pagină (14 pagini în loc de 23). Neverificat: tipărit pe hârtie, Safari, Windows.

## 2026-12-25 · O legătură cu Reverb online pentru fiecare biserică de pe calculator · publicat în 2026.12.25.1 (cu „da”)
- **Înainte:** un calculator ținea o singură biserică online. Cu laptopul legat la o biserică, la a doua biserică de pe el
  „Setări → Reverb online” arăta tot legătura primeia și nu aveai unde scrie codul de pe telefon. Singura cale era să dezlegi
  calculatorul, iar atunci cântările, fundalurile și luminile urcau la a doua biserică și se amestecau.
  **Acum:** „Setări → Reverb online” ține de biserica deschisă. Dacă ea nu e legată, apare codul QR și căsuța pentru cod, cu un
  rând care spune că legătura calculatorului rămâne cum e. Fiecare biserică are fișierul ei de legătură și se sincronizează pe rând.
- **Înainte:** la legare urca tot ce e pe calculator.
  **Acum:** prima biserică legată rămâne „a calculatorului” (program, cântări, fundaluri, lumini, track-uri, poze, ca până acum).
  De la o a doua biserică urcă doar programul: serviciile, oamenii programați, planificarea liderilor și cântările din programele
  ei. De online vin doar cântările pe care calculatorul le are deja sau pe care le cere un program al ei.
- **Înainte:** un cod al altei biserici se putea scrie din greșeală.
  **Acum:** dacă numele bisericii din cod nu e cel al bisericii deschise, sau biserica din cod e deja legată aici la altă
  biserică, aplicația întreabă întâi și nu leagă nimic până nu spui da.
- Nu s-a schimbat: nimic pe server (Supabase) și nimic în pagina de pe telefon; legătura primei biserici și fișierul ei.
- Ce NU merge prin legătura „doar programul”: fundalurile și luminile, track-urile, pozele, audio pentru repetiții, planificarea
  cu AI-ul local de pe telefon, adresa calculatorului pentru butoanele de proiecție de pe telefon.

## 2026-12-23 · „Pagini” are ușa în meniu și înainte de prima pagină · publicat în 2026.12.23.3 (cu „Da, publică”)
- **Înainte:** cu „Paginile de lucru” pornite și nicio pagină scrisă, în meniul din stânga nu apărea nimic: nu aveai cum să ajungi la ele
  (găsit pe laptopul proprietarului, imediat după ce au fost pornite).
  **Acum:** grupul „Pagini”, cu „+” și „Toate paginile de lucru”, apare de la început, doar pentru lider.

## 2026-12-23 · SWOT și SMART în paginile de lucru; orice cuvânt devine sarcină sau obiectiv, trimis la un departament · publicat în 2026.12.23.2 (cu „Da, publică”)
- **Înainte:** într-o pagină puteai transforma doar un rând întreg (cu „/”), iar sarcina sau obiectivul nu avea departament.
  **Acum:** selectezi un cuvânt sau o frază și deasupra apare „Fă din asta”: Sarcină, Obiectiv, Idee, SWOT. În fereastra sarcinii și a
  obiectivului e „Trimite la departamentul”. Rândul nou ține minte de unde a fost luat.
- **Înainte:** SWOT și SMART stăteau doar în Plan → „Unelte de analiză” și în „Planul”, departe de pagina în care scrii.
  **Acum:** în lista din stânga a paginilor e „Analiză SWOT și SMART”: fiecare obiectiv cu literele lui și cu ce îi lipsește, apoi
  SWOT-ul bisericii, în care scrii și din care orice rând devine obiectiv sau sarcină.
- **Înainte:** nicio automatizare nu privea obiectivele; SMART se vedea doar ca o propoziție.
  **Acum:** fiecare obiectiv trece singur prin SMART și SWOT, de fiecare dată când se schimbă ceva: pentru fiecare literă care lipsește,
  pentru un obiectiv care n-a trecut prin SWOT și pentru fiecare slăbiciune sau amenințare fără răspuns apare o propunere. „Fă sarcină”
  o leagă de obiectiv și de departamentul lui; „Nu acum” o lasă deoparte. Nimic nu se face singur (regula liderului).
- **Nou:** fiecare obiectiv are SWOT-ul lui (ce îl ajută, ce îl ține în loc, ce ocazie avem, ce îl poate opri), sub literele SMART.
  Rândurile din SWOT-ul bisericii care îl ating sunt propuse punctat. Se ține pe obiectiv (`goal.swot`), deci merge și pe celelalte calculatoare.
- **Rămâne la fel:** „Unelte de analiză”, „Planul”, sesiunile de lucru, cele patru automatizări vechi.
- **Neverificat:** cu datele bisericii, pe Windows; potrivirea rândurilor de SWOT cu un obiectiv e după cuvinte comune, nu după sens.
## 2026-12-23 · „Anul pe o pagină”: programarea anului, ca în tabelul bisericii · publicat în 2026.12.23.2 (cu „Da, publică”)
- **Înainte:** în Reverb, duminicile se vedeau una câte una (Servicii) sau pe o lună (Calendarul lunii). Anul întreg, cu seria, titlul
  predicii, cine conduce, cine predică, special, cine lipsește și anunțuri, se ținea într-un tabel Excel, separat.
  **Acum:** „Închinare → Anul pe o pagină” arată tot anul: câte o coloană pentru fiecare duminică, cu rândurile din tabel. Scrii direct în
  căsuță și se salvează când ieși din ea (Enter = căsuța de dedesubt, Tab = duminica următoare, Escape = renunți). Lunile, datele și
  numele rândurilor rămân la vedere când derulezi. Săgețile schimbă anul; lunile și „Azi” te duc la locul lor.
- **Înainte:** cine conduce și cine predică se punea program cu program, la echipă.
  **Acum:** din „Rânduri” legi un rând de un post (de exemplu „Predicator”). Alegi omul din listă și el apare și în programul zilei, la
  echipă. Dacă duminica nu are încă program, se face unul gol. Dacă omul și-a blocat ziua, Reverb spune și nu-l pune. Un invitat se
  scrie de mână („Scrie alt nume…”). Doi oameni cu același nume apar cu posturile lor, ca să-i deosebești.
- **Înainte:** titlul predicii se scria doar în program.
  **Acum:** titlul scris în an ajunge și în programul zilei, dacă programul are o singură predică, încă fără titlu. Un titlu scris de mână
  în program nu e înlocuit niciodată. Pe pagina programului, sub titlu, vezi ce ai scris în an pentru ziua lui; o apăsare te duce acolo.
- **Înainte:** cine lipsește într-o duminică se afla om cu om.
  **Acum:** rândul „Lipsă” arată singur oamenii care și-au blocat ziua; dedesubt scrii ce mai ai de notat.
- **Nou:** „Zi specială” (o coloană pentru o zi care nu e duminică), „Toate programele” (și zilele din săptămână cu program), „Tipărește”
  (câte o foaie pe trimestru). Rândurile sunt ale bisericii: se redenumesc, se mută, se scot, se adaugă.
- **Unde stă ce scrii:** doar pe calculatorul bisericii (`plan.yearGrid`, pe zi), nu în programe, deci nu pleacă online și nu ajunge pe
  telefoane. Oamenii puși pe posturi merg în program ca orice programare, deci ajung pe telefoane ca până acum.
- **Rămâne la fel:** Servicii, Calendarul lunii, „Ca înainte” și telefonul. Pagina există doar în aspectul nou, pe calculator.
- **Neverificat:** foaia tipărită (am văzut doar că foile se construiesc), Windows, Mac mini, datele adevărate ale bisericii.
## 2026-12-23 · Legarea unui calculator de biserică: cod QR sau cod scurt, fără cheie lungă · publicat în 2026.12.23.2 (cu „Da, publică”)
- **Înainte:** în Reverb online apăsai „Leagă calculatorul” sau „＋ Alt calculator”, apărea o cheie lungă de 40 de semne, pe care trebuia
  s-o duci de pe telefon pe calculator și s-o lipești la ⚙ Setări → Reverb online. Fiecare apăsare lăsa în listă un calculator „încă nelegat”.
  **Acum:** pe calculator, ⚙ Setări → Reverb online arată un cod QR. Îl scanezi cu camera telefonului, apeși pe link și pe numele
  bisericii. Calculatorul se leagă singur în câteva secunde. Nimeni nu scrie și nu vede nicio cheie.
- **Fără cameră:** în Reverb online e un singur buton, „Leagă calculatorul”. Arată un cod de 8 semne (15 minute, o singură dată), pe care
  îl scrii pe calculator. Când calculatorul intră, telefonul spune „✓ … e legat”. În listă apar doar calculatoarele chiar legate.
- **Care e calculatorul bisericii:** primul care se leagă. Următoarele sunt laptopuri. Sub cod e un rând care schimbă asta.
- **Nou, pază:** un calculator ține o singură biserică. Dacă pe el sunt datele altei biserici (sau e legat la alta), Reverb spune ce
  s-ar amesteca (programe, cântări, fundaluri, lumini) și leagă doar după „da”. Întrebarea nu consumă codul.
- **Rămâne la fel:** cheia lungă încă merge dacă cineva are una; codul făcut de pe un calculator deja legat; dezlegarea.
- **Pe serverul online (pus pe 23 dec., cu acord: migrarea `reverb_hub_code_main`, `reverb-code` v2, `reverb-link` v7; pagina de telefon pe gh-pages 90b4fce, revenire: eticheta `mobil-inainte-de-legare`):** o coloană nouă (`hub_codes.main`, migrarea `20261223120000`) și două funcții schimbate
  (`reverb-link` · `hubCode`, `reverb-code` · `use` cu `peek` și cod lung). Întâi migrarea și funcțiile, apoi aplicația.
- **Neverificat:** cu serverul adevărat și cu un telefon adevărat (am încercat cu un înlocuitor al serverului, pe calculatorul de probă).

## 2026-12-23 · Planificare pe calculator, după designul primit de la proprietar: Departamente, Ucenicie și Grupuri ca fișe și pagini; aspect „Automat”; noapte nouă · 2026.12.23.1
- **Înainte:** în meniul din stânga, „Departamente și echipe”, „Voluntari”, „Toți oamenii” și „Grupuri” deschideau același ecran, cu patru
  liste înghesuite; doar titlul de sus era altul.
  **Acum:** grupa se cheamă „Comunitate”. „Departamente” arată câte o fișă pentru fiecare echipă: liderul, câte sarcini sunt făcute, care
  e următoarea și când e următoarea întâlnire. Apeși pe o fișă și se deschide pagina echipei: scopul (îl scrii pe loc), întâlnirile,
  sarcinile cu bifă, programele la care lipsesc oameni, obiectivele, iar în dreapta liderul, echipa, pozițiile și cine e în formare.
  „Voluntari” și „Toți oamenii” arată fiecare doar lista lui.
- **Înainte:** parcursul unui om nou spre o echipă (pașii, mentorul) se vedea doar într-o fereastră, deschisă de la 🌱 din dreptul departamentului.
  **Acum:** „Comunitate → Ucenicie” arată toate parcursurile, câte o fișă de om: mentorul, câți pași a făcut, care urmează și dacă stă pe loc.
  Pagina parcursului are pașii cu bifă, mentorul, nota liderului (nu se tipărește) și „E integrat” / „Oprește”.
- **Înainte:** grupurile erau cartonașe mici în josul ecranului de echipe.
  **Acum:** au fișe ca departamentele, iar pagina unui grup arată când și unde se întâlnește, fiecare întâlnire cu câți au fost
  („prezența încă nenotată” nu e totuna cu „0 prezenți”) și oamenii lui. Apeși pe o întâlnire și îi schimbi prezența.
- **Înainte:** aspectul Planificării era „Zi”, „Noapte” sau „Ca înainte”, iar schimbarea reîncărca pagina.
  **Acum:** există și „Automat” (zi sau noapte, după calculator, și se schimbă singur). Între zi și noapte pagina rămâne unde erai.
  Noaptea are culorile din ghidul de design, iar peisajul din antet are cer de noapte, lună și stele.
- Nimic scos: „Ca înainte” și telefonul arată ecranul „Echipe” ca până acum; ferestrele (departament, parcurs, grup, prezență, sarcină,
  obiectiv) sunt aceleași. Ghidul de design e în `docs/REVERB-DESIGN-PC.md`, cu diferențele față de prototip.

## 2026-12-22 · Telefon: comenzile prin dictare se trimit singure; butoane de lumini în ✦ Asistent · 2026.12.22.4
- **Înainte:** în Reverb pe telefon (✦ Asistent), dictai cu 🎤 de pe tastatură și apoi trebuia să apeși ➤. Luminile le aprindeai
  doar din tabul Lumini, căutând scena.
  **Acum:** după ce te oprești din vorbit, comanda dictată pleacă singură, după aproape 2 secunde. Ce scrii literă cu literă nu
  pleacă singur. Bifa „trimit singur după dictare” oprește trimiterea automată. Deasupra căsuței sunt butoane: 💡 Aprinde sala,
  Stinge sala, 💡 Aprinde scena, Stinge scena, ⏻ Stinge tot. Merg cu PIN-ul echipei, ca restul Asistentului.

## 2026-12-22 · 💡 Lumina pe un singur slide, pe voce; „aprinde / stinge scena” = luminile scenei

- **Înainte:** asistentul putea lega o scenă de lumini doar de tot momentul sau de o secțiune a cântării, și doar o scenă DMX.
  **Acum:** „la slide-ul 3 de la Lumina lumii pune turcoaz” sau „pune auriu pe slide-ul cu «Tu ești lumina»”. Slide-ul se
  numără de la 1, cum îl vezi în Proiectez. Funcționează și cu scenele de pe pupitru. Dacă slide-ul nu există, asistentul îți spune câte slide-uri are cântarea.
  Scena goală scoate lumina de pe slide.
- **Înainte:** „stinge scena” oprea ecranul de scenă (backstage), iar „aprinde scena” și „lumina pe scenă” mergeau doar prin AI.
  **Acum:** „aprinde scena”, „stinge scena”, „lumina pe scenă” și „luminile din sală” comandă luminile, fără AI, cu PIN-ul
  obișnuit (nu trebuie lider și nu cer confirmare). Ecranul de scenă se oprește cu „oprește scena”, „închide scena” sau „oprește backstage-ul”.

## 2026-12-22 · 💡 Luminile pe voce, pe zone, și instalația Betleem pentru nodul DMX

Proprietarul: „trebuie integrat cu asistentul audio prin care să vorbim... aprinde toate luminile, stinge luminile... la nivelul
acela de implementare vreau să ajungem”.

- **Înainte:** pe voce mergeau doar „stinge luminile”, „aprinde luminile”, „luminile la 50%” și scenele după nume. Nu puteai
  spune o zonă: fundalul, fața, barele. „Stinge lumina în sală” stingea tot. Pentru un nod DMX trebuia să pui de mână fiecare aparat și fiecare scenă.
  **Acum:** asistentul înțelege zonele, și fără AI: „aprinde / stinge sala, scena (proiectoarele), fundalul, fața, barele”,
  „lumina din fundal la 40%”, „barele mai încet”, „aprinde toate luminile” (Scenă + Sală), „luminile după program”.
  „Stinge toate luminile” rămâne Blackout.
  - Cu pupitrul de acum, sala și scena se închid și se deschid la fel ca de la comutatoarele din bara de sus.
  - Procentele și zonele mai mici merg doar cu nodul DMX.
- **Înainte:** nu exista instalația bisericii în DMX. **Acum:** în ⚙ Instalația DMX, butonul **📥 Instalația Betleem** pune deodată:
  - aparatele pe canalele lor: Sala 1, Fundal 3–4, Față 5–8, Bare LED 17–19;
  - grupurile: Sala, Fundal, Față, Scenă, Bare LED, Toate;
  - cele 33 de scene de pe pupitru, cu aceleași valori și aceleași note.

  Cu Lumini DMX pornite, programele, butoanele și vocea pornesc scena DMX în locul notei pe cablu: nu refaci nimic când vine nodul.
  Verificat pe hub de probă cu ieșirea Simulat. Nodul real nu e încă cumpărat.

## 2026-12-22 · ↺ MD&TRACK: „Încă o dată”, o secțiune repetată live

- **Înainte:** ca trupa să mai cânte o dată un refren pe track-uri, aveai două variante. Puneai 🔁 Buclă, care repetă
  secțiunea până o oprești de mână. Sau tăiai track-ul în „✂ Bucăți”. Nu exista „încă o dată, apoi mergi mai departe”.
- **Acum:** butonul **↺ +1** apare în bara MD&TRACK, pe fiecare secțiune din fila Secțiuni și în clic dreapta pe
  secțiune. Ce face:
  - La finalul secțiunii, track-urile se întorc la începutul ei o dată, pe ceasul audio, cu același salt fără pocnet ca
    Shift+clic. Versurile se întorc odată cu track-urile.
  - Apăsat de mai multe ori, repetă de mai multe ori (×2, ×3). Clic dreapta scade o repetare.
  - Pe o secțiune care urmează, repetarea așteaptă până se ajunge acolo.
  - Dacă muți cursorul sau sari în altă secțiune, repetarea se anulează. La fel la schimbarea cântării sau când pornești
    o buclă.
  - Piesa și programul nu se schimbă.
  - Merge și din telefon (MD&TRACK: ↺ +1), de pe un buton MIDI (🎹 Învață: „↺ Încă o dată”) și cu vocea: „încă o dată”,
    „repetă”, „fără repetare”.
  - „Repetă refrenul” spus în timp ce cântă track-urile repetă refrenul live, dacă e cel de acum sau unul care urmează.
    Altfel adaugă refrenul la ordinea versurilor, ca înainte.
  - Fișiere: `public/md-again.js`, `test/md-again.test.js`. Verificat pe hubul de test (4617), cu track-uri generate.
    **Neverificat pe placă și la biserică.**

## 2026-12-22 · 💬 Feedbackul e pe internet: app.reverbw.com/feedback/ (cu acordul proprietarului: „Da, pune-l”)

- **Înainte:** linkul de feedback mergea doar de pe rețeaua bisericii; varianta de pe internet era doar pregătită.
- **Acum:** migrarea `reverb_feedback` e aplicată (două tabele, RLS pornit, fără reguli, fără drepturi pentru anon și
  authenticated), funcția `reverb-feedback` e pusă (v1, verify_jwt = false), pagina e pe gh-pages (6673883, doar folderele
  `feedback/` și `proba-feedback/`). Cine are linkul rundei răspunde fără cont; liderii și coordonatorii bisericii din Reverb
  online văd rezultatul la app.reverbw.com/feedback/ după ce intră în aplicație.
- **Runda pentru concert:** „Concertul de colinde”, deschisă 14 zile (până pe 5 ian. 2027), pusă direct în tabel (nu am cont
  de lider), cu titlu scris de mână: în planul online sunt mai multe programe de concert pe 20 dec. și nu am ghicit care e cel
  adevărat, deci rândul „Din Reverb” (momente, echipă) nu apare la ea. Linkul îl are proprietarul; nu se scrie în repo.
- **De știut:** antetul din `reverb-feedback/index.ts` mai zice „NEPUSĂ”: așa a fost pusă v1; codul e același. Pagina nu e
  legată de nicăieri din aplicația de pe telefon. Funcția nu șterge niciodată rânduri („Șterge” = `deleted_at`).
- **Verificat:** funcția pusă dă același formular ca regulile din repo (comparat câmp cu câmp) și curăță răspunsurile la fel
  (o rundă de probă cu trei răspunsuri inventate, ștearsă apoi); link greșit → 404; partea liderilor fără cont → 401; linkul
  adevărat deschis la 390 px, toate cele opt ecrane, fără să trimit nimic. NEÎNCERCAT: pagina liderilor cu un cont adevărat,
  un telefon adevărat.
## 2026-12-22 · 🖥 Zonele calculatoarelor, faza Z5: ghidul (docs/ZONE.md)
- **Înainte:** zonele erau descrise doar în plan și în notele tehnice. **Acum:** `docs/ZONE.md` spune pe scurt, pentru
  voluntari, ce zonă are fiecare calculator duminica, cum le alegi în 🖥, ce înseamnă fiecare mesaj ⚠ și cum faci proba pe
  Mac mini + MacBook. Nimic nu se schimbă în aplicație.

## 2026-12-22 · 💬 Feedback: „Nu e cazul”, formularul scurt din sală, varianta de pe internet (pregătită, nepusă)

Liderii au zis că formularul e bun. Proprietarul: „dă-mi un link să-l pot împărtăși oamenilor, să aibă o opțiune în caz că n-au
avut sarcini în acel departament să nu răspundă la acea întrebare; îl dau și la oameni care n-au slujit”.

- **Înainte:** la o întrebare puteai doar să răspunzi sau să sari peste; toată lumea primea toate cele 55 de întrebări; linkul
  mergea doar de pe rețeaua bisericii.
- **Acum:** la fiecare întrebare e „Nu e cazul” (liderii văd câți au apăsat). La început alegi „Am slujit la acest program” sau
  „Am fost în sală, n-am slujit”: cei din sală primesc doar 27 de întrebări (Tehnicul, Structura, Relevanța, Impactul
  evanghelistic, fără scenă, culise, organizare și buget). Alegerea e și butonul de pornire. Liderii văd câți au slujit și câți
  au fost în sală.
- **Pe internet (pregătit, NEPUS):** pagina `apps/web/feedback/` (aceleași fișiere, `<html data-online>`), funcția
  `supabase/functions/reverb-feedback` (regulile în `_shared/feedback-server.js`, încercate cu teste) și tabelele din
  `supabase/ciorne/feedback.sql`. Cine are linkul rundei răspunde fără cont; liderii deschid runda și văd rezultatul după ce
  intră în Reverb online. În tabel nu ajunge nume, utilizator sau oră, doar un semn amestecat al telefonului. La tabele ajunge
  doar funcția (RLS pornit, fără reguli). Online se poate cere feedback și pentru un program scris de mână („Concertul…”).
- **De știut:** `q.hall` marchează întrebările din sală (lista `HALL` în feedback-core.js); `themesFor(themes, role)`; răspunsul
  poartă `na: [id…]`; coloana `form` din tabel ('complet' | 'scurt') e pentru feedbackul scurt din aplicația de pe telefon, cerut
  tot pe 22 dec., încă nefăcut. Funcția se pune cu verify_jwt = false. Pagina liderilor online nu a putut fi încercată fără
  Supabase: doar regulile ei, prin teste.
- **Verificat:** `test/feedback.test.js` (11 teste); formularul de pe internet, cap-coadă, pe un server local care ține loc de
  funcție (date inventate, 390 px).

## 2026-12-22 · 🪜 Fișa fiecărui pas din drumul uceniciei — nepublicat

Din documentul de viziune al bisericii (citit întreg pe 22 dec.): fiecare pas are grup țintă, mediu, materiale, durată și
cineva care coordonează. Proprietarul a ales să încep cu asta („Fișa fiecărui pas”).

- **Înainte:** un pas avea doar nume, culoare și o descriere scurtă, venite din planul anului.
- **Acum:** în Pagini de lucru → Obiective, sub „Drumul viziunii”: apeși pe un pas și îi vezi fișa (Grup țintă, Mediul,
  Materiale, Durata, Cine coordonează) deasupra obiectivelor lui; „Completează fișa” / „Schimbă fișa” deschide fereastra cu
  cele cinci rânduri. Ce e gol apare „necompletat”. În Planificare → Viziune, cartonașul pasului arată pe scurt cine
  coordonează, durata și pentru cine e. Fișele le scrie un lider al întregii biserici.
- **De știut:** `plan.stageCards`, după id-ul pasului (operația `saveStageCard`, lista `STAGE_CARD` în plan.js). Rămân pe acest
  calculator (nu sunt în LEAD_KEYS, ca paginile de lucru). Reimportul planului anului nu le șterge. Fișa se vede odată cu
  paginile de lucru (funcția „pagini”, oprită implicit). Conținutul documentului bisericii nu e în cod sau în teste.
- **Verificat:** `test/pagini.test.js` (10 teste) și pe ecran, pe serverul de probă, cu date inventate (calculator și 390 px).

## 2026-12-22 · 💬 Feedback: întrebări corectate, notiță la fiecare, „Sugestii de întrebări”, formular de probă — nepublicat

Proprietarul, după ce a citit cele 49 de întrebări: „e clar că nu au primit programul, reformulează prima întrebare… am știut
rolul meu, ce am de făcut/repetat?”; „întrebarea 3: repetițiile au fost bine organizate”; „ce notă ți-ai da pentru timpul
petrecut acasă de a te pregăti”; „Cât ai avut de dus tu… nu sună bine în română”; „la fiecare, loc de adăugat notițe
personale”; „scoate… Cântările au putut fi cântate de sală”; „trimite-mi un link (de probă), să întreb liderii dacă e ok…
adaugă o rubrică de sugestii de întrebări”.

- **Înainte:** prima întrebare era despre programul final primit din timp; „Ce anume?” apărea doar sub un răspuns slab; nicio
  rubrică despre formularul însuși; formularul se putea vedea doar printr-o rundă deschisă, în rețeaua bisericii.
- **Acum:** Organizare începe cu „Ai știut care e rolul tău: ce ai de făcut și ce ai de repetat?” (a înlocuit și vechea „ce am
  de făcut”), a treia e „Repetițiile au fost bine organizate?”, plus „Ce notă ți-ai da pentru timpul petrecut acasă ca să te
  pregătești pentru acest program?”. „Cât ai avut de dus” a devenit „Cât de mult ai avut de lucru la acest program?”; grija
  pentru echipă întreabă „la repetiții și la program”; întrebarea despre cântările cântate de sală a fost scoasă. Tot 49.
  Sub fiecare întrebare e „+ Adaugă o notiță”. La final, rubrica „Sugestii de întrebări” (ce lipsește, ce ai scoate): liderii
  o văd imediat, fără nume, nu abia de la trei răspunsuri, fiindcă e despre formular, nu despre oameni.
  **Formular de probă:** `/feedback.html?proba` și folderul `apps/web/proba-feedback/` (aceeași pagină, copii identice):
  doar întrebările, nimic nu pleacă la server și nimic nu se păstrează; la final cititorul își trimite singur notițele și
  sugestiile, printr-un mesaj (foaia de partajare a telefonului sau copiere).
- **Un singur formular** (proprietarul: „include totul într-un singur formular, și partea de lideri”): nu mai alegi la început
  „echipă” sau „lider”; „Buget și decizii” e ultimul ecran, pentru toți, cu rândul „Mai ales pentru lideri. Dacă nu știi, sari
  peste.” 55 de întrebări, opt ecrane.
- **De știut:** pagina de probă e pe app.reverbw.com/proba-feedback/ din 22 dec. (doar acest folder, cu acordul proprietarului).
  „Acest program” în loc de „acest concert”, fiindcă formularul e pentru orice program. Am păstrat și „Repetițiile au fost
  destule?” și „…au început și s-au terminat la ora anunțată?”, pe lângă cea cerută.
- **Verificat:** `test/feedback.test.js` (8 teste) și pe ecran: pagina de probă servită ca fișiere simple (nicio cerere în
  afara celor trei fișiere), notița păstrată, mesajul de la final, rubrica de sugestii pe foaia liderului.

## 2026-12-22 · 💬 Feedback după program: șase perspective, întrebări precise — nepublicat

Proprietarul, după ce a completat formularul de probă: „e mult prea general sondajul”; „la sunet, lumini, proiecție vreau câte o
întrebare, să identificăm exact ce nu a fost ok”; la mesaj: „a mers cu tema, a fost evanghelistic, durata mesajului”; „trebuie să
aflăm din mai multe perspective: organizare, perspectiva oamenilor care au slujit, tehnicul, structura, relevanța, impactul
evanghelistic”; „cât mai multe întrebări, să aflăm un răspuns exact”.

- **Înainte:** opt teme, câte o întrebare generală la fiecare („Sunetul, proiecția și luminile au ajutat sau au încurcat?”).
- **Acum:** șase perspective, 49 de întrebări scurte (plus „Buget și decizii”, 6 întrebări, doar pentru lideri): Organizare (9),
  Cei care au slujit (8), Tehnicul (9: sunet în sală, vorbitor, sunet pe scenă, lumini, versuri, video, ecran…), Structura (8, cu
  durata cântărilor, a mesajului și a programului: prea scurt / potrivită / prea lung), Relevanța (7, cu tema și atmosfera),
  Impactul evanghelistic (8). O perspectivă = un ecran. Sub orice răspuns slab (nota 1–3 sau o alegere care nu e cea bună) apare
  „Ce anume?”. Liderii văd media fiecărei perspective, „De lucrat mai întâi” (cele mai slabe cinci întrebări și alegerile unde
  cei mai mulți n-au ales răspunsul bun), apoi fiecare întrebare cu ce s-a scris sub ea.
- **De știut:** 49 de întrebări înseamnă cam cinci minute; se poate sări peste oricare. Întrebările sunt propunerea mea după
  cuvintele proprietarului: le schimbă el.
- **Verificat:** `test/feedback.test.js` (7 teste) și pe ecran, pe serverul de probă, cu răspunsuri inventate.

## 2026-12-22 · 💬 Feedback după program, pe calculator — nepublicat (funcția „feedback” vine oprită)

Proprietarul a cerut (22 dec.) „o funcție de feedback, complet, după program”; a primit propunerea cu opt teme și trei întrebări și a
ales „Feedback după program” din lista rămasă. Aspectul final îl dă el, cu Chat; aici e partea care merge.

- **Înainte:** nu exista. („Feedback” era doar un fel de rând în paginile de lucru, iar `/api/feedback` e altceva: părerile despre aplicație.)
- **Acum:** pagina `/feedback.html` (din Planificare → Lideri → „Feedback după program”, când funcția e pornită din „Cum lucrăm noi”).
  - Liderul alege un program care a trecut și apasă „Cere feedback” (3, 7 sau 14 zile); primește un link pe care îl trimite echipei.
  - Cine are linkul răspunde fără PIN și fără nume: o temă pe ecran (Pregătire, Comunicare, Structură, Tehnic, Ospitalitate,
    Atmosferă, Evanghelie, Oamenii; liderii au în plus Buget și Decizii), o notă 1–5 și un rând liber, apoi „Ce păstrăm / Ce schimbăm /
    Ce nu mai facem”. Poate sări peste orice temă și își poate schimba răspunsul de pe același telefon până la închidere.
  - Liderii văd rezultatul abia de la 3 răspunsuri: media pe temă (o temă cu mai puțin de 3 note nu arată media), cele mai slabe
    două teme sub 4 marcate „de lucrat”, rândurile libere în ordine alfabetică, cifrele din program și „Fă o sarcină” pe fiecare rând
    de la „Ce schimbăm” (sarcina apare în Planificare, o singură dată). „Închide acum”, „Redeschide 7 zile”, „Tipărește”, „Șterge” (în coș).
- **Unde stau răspunsurile:** în `feedback.json`, pe calculatorul bisericii; nu în plan, nu online, nu în jurnal. Fișierul ține un semn
  al dispozitivului (amestecat cu cheia rundei), ca omul să-și poată schimba răspunsul; din el nu se poate afla cine e.
- **Limită, spusă deschis:** linkul merge doar de pe telefoanele legate la rețeaua bisericii. Ca echipa să răspundă de acasă, din
  Reverb online, e nevoie de un tabel nou pe Supabase, care se arată întâi proprietarului. Invitații (3 întrebări, cod QR) nu sunt făcuți.
  Ciorna e scrisă și arătată (22 dec., seara): `supabase/ciorne/feedback.sql`, `feedback-functie.ts`, `test-feedback.sql`. Nimic aplicat.
- **Verificat:** `test/feedback.test.js` (6 teste) și pe ecran, pe serverul de probă cu date inventate: cerut, răspuns la 390 px,
  răspuns schimbat după reîncărcare, rezultat ascuns la 2 răspunsuri și arătat la 3, sarcină făcută o singură dată, închis, redeschis,
  șters în coș, link greșit refuzat. **Neverificat:** un telefon real în rețeaua bisericii, tipărirea, calculatorul bisericii.

## 2026-12-22 · 🛤 Paginile de lucru: idee → obiectiv → viziune — nepublicat (funcția „pagini” rămâne oprită)

Proprietarul: „o să îți pun eu mai târziu, direct de la Chat, cum să facă aspectul... tu ocupă-te de ce mai avem de implementat”.
Din lista rămasă: legătura dintre idei, obiective și viziune (drumul uceniciei), cu SMART la îndemână.

- **Înainte:** dintr-o idee sau un feedback se putea face doar o sarcină, iar „Vezi sursa” se pierdea la reîncărcare (pagina ținea
  pentru sarcini și obiective doar trimiterea). În pagini, obiectivul nu spunea ce pas din drumul uceniciei slujește, iar SMART se
  vedea doar în Planificare → Planul.
- **Acum:** pe o idee sau un feedback, „Fă un obiectiv” (lângă „Creează o sarcină”); rândul ideii arată „Idee → obiectiv”. Obiectivul
  și sarcina țin minte de unde vin și după reîncărcare (`source` pe rândul din pagină, curățat de server). În fereastra obiectivului:
  pașii drumului uceniciei (aceiași `stages` ca în Planul, cel mult patru), cele cinci litere SMART cu ce lipsește, „Vine din” și
  „Sarcinile lui”. În lista „Obiective”: „Drumul viziunii”, câte un cartonaș pe pas cu obiectivele lui (un pas fără obiective se
  vede gol), „Fără pas ales” și câte idei n-au dat încă nimic; un clic pe un pas arată doar obiectivele lui.
- **Nimic scos:** „Creează o sarcină”, „Transformă”, „În pagină” rămân. Aspectul e cel de acum al paginilor; îl schimbă proprietarul cu Chat.
- **Verificat:** `test/pagini.test.js` (9 teste) și pe ecran, pe serverul de probă cu date inventate: idee → obiectiv cu doi pași →
  sarcină, reîncărcare, filtrul pe pas. **Neverificat:** pe datele reale ale bisericii, pe telefon, doi lideri deodată.

## 2026-12-22 · 📄 Programul se scrie ca o pagină de lucru (doar în aspectul nou) — nepublicat

Proprietarul, după ce a văzut ecranul de program așezat ca pagina din prototip: „nu e vorba de culoare doar, e vorba de interfață”,
apoi, la întrebarea dacă programul să se și SCRIE ca o pagină (rând, Enter, „/”, detalii la „···”): „Da, ca pagină”.

- **Înainte:** fiecare moment era un rând de câmpuri (ora, titlul, felul, butoane, cine, ton, minute, ✕), iar un moment nou se adăuga
  din bara de jos („Adaugă cântare” + listă de feluri + „＋”, cu o fereastră pentru titlu, minute, cine).
- **Acum (când `html.at`):** un moment e un rând de text. **Enter** deschide un rând nou dedesubt; scrii un titlu și e un moment, sau
  alegi o cântare din sugestiile de sub rând (↓ + Enter ori clic; „Caută … pe internet” rămâne ultima sugestie). **„/”** pe un rând gol
  alege felul. **Backspace** pe un rând golit îl scoate (doar dacă nu are nimic altceva pe el; o cântare nu se scoate așa).
  **Mânerul** din stânga mută rândul sau îi schimbă felul. **„···”** ține restul: indicații pentru echipe, parte nouă, prezentare,
  anunțuri, mutat, copiat, dublat, scos. „Cine”, tonul și minutele se scriu direct în rând, în dreapta. Părțile („Deschidere”, „Actul I”)
  sunt subtitluri care se scriu direct; golit = împărțirea dispare. Sub antet e linia cu felurile (Cântare, Predică … Parte nouă), care
  pune momentul după rândul atins ultima dată. Durata și numărul de momente stau sub titlu, în antet.
- **Un rând gol nu se salvează niciodată:** rândul care se scrie (`pg`) nu e în `s.items` până nu are text sau fel, deci pe telefoane
  nu ajunge niciun moment gol. Aceleași `items`, același `op: 'setItems'`; serverul nu s-a schimbat.
- **Cursorul rămâne pe rând** când vine înapoi o salvare sau o schimbare de pe alt calculator (`pgKeep`), găsit după **id-ul momentului**,
  nu după locul din listă. (Prima variantă îl căuta după loc și, la un rând scos, scria titlul vechi peste rândul vecin: prins la probă,
  reparat, test.)
- **„Ca înainte” și telefonul** (sub 900 px) păstrează rândul vechi și bara de jos, neschimbate.
- **Așezarea** „document la mijloc + coloană în dreapta” e acum de la 901 px (între 900 și 1100 px pagina veche în trei coloane se strângea
  de nu se mai putea citi).
- **Teste:** `test/atelier.test.js` are 4 teste noi (8 cu totul). **Verificat în browser pe hub de probă:** Enter, scris, sugestii, ↓ + Enter,
  „/”, felul din mâner, „···”, parte nouă + redenumit + golit, Backspace, mutat cu mouse-ul, linia de feluri, rândul de la sfârșit,
  noapte, „Ca înainte”, 1000 px, 375 px. **Neîncercat:** căutarea pe internet din rândul nou (hub-ul de probă nu caută), lipitul unei
  prezentări pe un rând, datele reale, două calculatoare care scriu deodată.

## 2026-12-22 · 🎨 Toată Planificarea în aspectul ales de proprietar („Atelier”: zi, noapte, ca înainte) — nepublicat

După paginile de lucru, proprietarul a pus alături prototipul lui (ChatGPT) și ecranul de program din aplicație: „interfața nu seamănă
cu ce am eu în planificare pe program”, apoi „tot nu ai luat modelul din chat”. Cerința: aceeași carcasă peste tot, nu doar aceleași culori.

- **Înainte:** Planificarea era închisă, cu panouri de sticlă și file sus (sau meniul pe domenii, dacă biserica îl pornise); doar
  `/pagini.html` avea aspectul din prototip, deci cele două arătau ca două programe diferite.
- **Acum:** `public/atelier.css` (încărcat ULTIMUL, doar în `planning.html`, totul sub `html.at`) + `public/atelier.js` (iconițele cu linie
  și ilustrația din antet, folosite și de `pagini.js`). Planificarea are carcasa din prototip: bară în stânga cu logo „reverb”, cartonașul
  bisericii (deschide „Viziune și logo”), căutare (⌘K: locuri, programe, voluntari, pagini de lucru), locurile pe domenii cu iconițe,
  lista paginilor de lucru (doar lider + funcția `pagini`), „Lider / Operator · Pe acest calculator”; sus firul „Planificare › locul”;
  fiecare loc are titlu mare în Georgia; programul are antetul cu ilustrație, ca o pagină de lucru; coloanele sunt despărțite de linii.
- **Ecranul de program, așezat ca o pagină de lucru** (după „nu e vorba de culoare doar, e vorba de interfață”): de la 1100 px în sus
  documentul stă la mijloc și curge tot (antet, bara de sub el, „Duminica e gata?”, părțile ca subtitluri, momentele ca rânduri, bara
  de adăugat lipită jos), iar „Echipa pentru acest serviciu” și lista „Servicii” stau una sub alta în coloana din dreapta. Doar CSS
  (secțiunea 8b): aceleași elemente și aceleași comenzi. Neîncercat: trasul momentelor cu mouse-ul în așezarea nouă.
- **Alegerea:** lista „Zi / Noapte / Ca înainte” din bara de sus, ținută pe calculator (`localStorage rv.plan.look`, implicit „zi”).
  „Noapte” = aceleași forme, culori închise. „Ca înainte” scoate clasa `at`: pagina e cea veche, neatinsă.
- **Ce NU se schimbă:** nicio comandă, niciun id, nicio scurtătură; Proiecția, Luminile și MD&TRACK nu încarcă fișierul; pe o fereastră
  sub 900 px (telefon) pagina rămâne în aspectul vechi (`narrow.matches ? 'vechi' : v`).
- **Meniul din stânga** apare acum și fără funcția `meniu` când aspectul e „zi” sau „noapte” (`menuOn()`): face parte din carcasă.
  Intrările „Toți oamenii” și „Grupuri” rămân legate de funcțiile lor.
- **Secțiunea 9 din atelier.css** e generată mecanic din culorile vechi (text pal → variabile, cutii negre străvezii → `--og-fill`);
  o regulă nouă se scrie direct cu variabile `--og-…`.
- **Teste:** `test/atelier.test.js` (4): nimic în afara `html.at`, aceleași variabile zi/noapte, doar Planificarea îl încarcă, paginile
  în bară doar pentru lider. `npm test`: 656 trec.
- **Neîncercat:** datele reale ale bisericii; ferestrele (dialogurile) le-am văzut doar pe câteva; tipărirea; lățimi între 900 și 1200 px.

## 2026-12-22 · 📄 Paginile de lucru ale liderilor, în aspectul ales de proprietar (nepublicat, funcție oprită)

Proprietarul a desenat cu ChatGPT un prototip („Reverb · Planificare”) și a spus că îi place mai mult decât zona Lideri de acum,
„strict la vizual”, apoi: „interfața, interacțiunea”. Pagina nouă ia aspectul și felul de lucru din prototip; datele sunt cele din Reverb.

- **Pagina:** `/pagini.html` (+ `pagini.css`, `pagini.js`, partea curată în `pagini-core.js`). Deschisă, ca un document: titlu mare,
  bară cu B / I / H₂ / Sarcină / Calendar / Obiectiv / Idee / Feedback, rânduri care se scriu direct. Enter face rând nou (taie rândul
  la cursor), Backspace pe un rând gol îl scoate, „/” pe un rând gol deschide felurile, mânerul din stânga mută rândul sau îl transformă.
  În dreapta: „Progresul paginii”, luna, „Urmează în biserică”. În stânga: Privire de ansamblu, Calendar, Sarcini, Obiective, Idei,
  Feedback, lista paginilor, căutare (⌘K). Tipărire / PDF din bară.
- **Un singur sistem de sarcini:** un rând „Sarcină / Obiectiv / Eveniment” e doar o trimitere (id) la `plan.tasks` / `plan.goals` /
  `plan.meetings`. Ce scrii în pagină apare în Planificare și invers. O schimbare din pagină trimite înapoi tot ce pagina nu arată
  (fișiere, comentarii, cod, perioadă, agendă, decizii). Responsabilul unei sarcini sau al unui obiectiv e un om din lista bisericii
  (ținut ca id, ca în Planificare); un nume care nu e în listă e refuzat cu un mesaj.
- **Calendarul bisericii:** programele (`services`) și sesiunile de lucru apar singure în calendar și în „Urmează în biserică”;
  de aici nu se schimbă (un clic duce în Planificare).
- **Date (`plan.js`, cele 3 copii):** `plan.pages` și operațiile `savePage`, `pageItems` (cu pază: lista veche nu calcă peste una mai
  nouă), `pageLine` (un rând scris), `deletePage`, `restorePage`. Întâlnirea a primit `place` și `who` (păstrate când o salvează o
  pagină mai veche). Ștergerea unei pagini și schimbarea rândurilor se pot anula și din istoric. Scrisul într-o pagină lasă o singură
  linie în istoric la zece minute, nu una la fiecare pauză.
- **Cine vede:** doar liderii. `/api/plan` nu mai trimite `pages` cui nu e lider, iar operațiile pe pagini cer PIN-ul de lider
  (verificat pe o copie: operatorul nu le primește și primește 403 la scriere).
- **Unde stau:** pe calculatorul pe care au fost scrise. NU sunt în `LEAD_KEYS` (nu merg în Reverb online): un calculator cu o
  versiune mai veche ar șterge cheia necunoscută la următoarea sincronizare. Întâi trebuie o pază pentru versiuni vechi.
- **Funcție nouă, oprită:** `pagini` în „Cum lucrăm noi → Funcții noi”. Pornită, apare „Pagini de lucru” în Lideri.
- **Ce nu e încă:** blocurile SWOT / SMART, fișiere și linkuri într-o pagină, legătura idee → obiectiv → viziune, asistentul,
  feedbackul strâns de pe telefon, paginile pe telefon, barele care se numără singure din „Oameni”.
- Teste: `test/pagini.test.js` (6).

## 2026-12-22 · 📱 Programul pe telefon (Reverb Mobil v3, partea care merge pe date reale)
- **Înainte:** pe telefon, programul unui serviciu se citea ca foaie, iar pentru orice schimbare apăsai „Editează”. O cântare
  se deschidea direct pe tot ecranul. Tonul se schimba doar din fișa momentului. Orice schimbare a programului (de pe telefon
  sau de pe calculator) ștergea legătura către prezentarea pusă de predicator, dacă calculatorul bisericii nu o adusese încă.
- **Acum:** o singură listă, cu ora fiecărui moment și durata fiecărui act. O atingere pe o cântare îi deschide versurile cu
  acorduri sub rând (în tonul din program); „Ecran complet” rămâne. Cine scrie programul: atinge tonul și îl alege (doar în
  acest program, biblioteca rămâne cum e), trage de mâner ca să mute, două atingeri ca să editeze, glisează ca să scoată sau
  să schimbe, „+” ca să adauge (cântare, moment, titlu de act, anunțuri, predică) sau să **dicteze programul**: titlurile se
  caută în biblioteca bisericii, vezi lista și abia apoi o adaugi. După fiecare schimbare apare „Anulează”. PDF are în plus
  „General · A4”. Prezentarea predicatorului rămâne la moment când programul se schimbă (plan.js, în toate cele trei copii).
- **De ce:** pachetul „Reverb Mobil v3” pregătit de proprietar; acord de publicare pe telefon dat pe 22 dec.
- **Rămâne la fel:** membrii doar citesc (fără mâner, fără „+”, tonul nu se apasă). Nimic de aici nu trimite comenzi către
  proiecție, lumini sau sunet. Editarea cu „Editează”, adăugarea în serie, asistentul și trimiterea prezentării merg ca înainte.
- **Nu e pornit încă (ascuns, nu simulat):** „Urmărește live” (are nevoie de un tabel nou pe server și de calculatorul
  bisericii: `supabase/ciorne/live-cursor.sql`, de arătat proprietarului), fișier pe orice moment, conținutul pe secțiuni al
  unui moment (versete, ce spun, note), pagina Live cu preluarea controlului și mixerul de repetiție din pachet: acestea din
  urmă erau simulări; Proiecție și Muzică rămân cele de până acum.

## 2026-12-22 · 🛤 Drumul omului nou (B8) și 📊 cifrele care se numără singure (B9)
- **Înainte:** un invitat care venea la un eveniment rămânea doar în evidența acelui eveniment. Etapele uceniciei erau
  legate doar de obiective, nu de oameni. Indicatorii din Plan („Ce măsurăm”) aveau doar ținta scrisă de mână; cursul de
  ucenicie, școala de lideri și botezul nu se puteau bifa pe un om.
- **Acum:** „🛤 Drumul” (Toți oamenii) arată sus pe cei care au venit și nu sunt încă pe drum, iar jos câte o coloană
  pentru fiecare etapă a bisericii, cu oamenii ei și cu cine îi însoțește. Etapa o alege liderul (propunerea e doar un
  buton); ziua în care omul a ajuns la fiecare etapă se păstrează. În fișa omului: etapa, „Îl însoțește” și trei bife de
  formare (cursul de ucenicie, școala de lideri, botezul), fiecare cu ziua ei. Rândul 📊 din Toți oamenii și „Acum: …” de
  sub indicatorii din Plan numără singure prezența medie, câți slujesc, grupurile care s-au întâlnit, oamenii de la
  fiecare etapă și bifele de formare. Ferestrele din Planificare sunt acum opace (pagina din spate nu se mai vede prin text).
- **De ce:** pașii B8 și B9 din docs/BISERICA.md.
- **Rămâne la fel:** totul stă în lista oamenilor de pe calculatorul bisericii (niciodată în plan, pe telefoane sau
  online necriptat); în afara listei apar doar numere. Nicio notă pe om. Ținta unui indicator o scrie tot biserica.
  Funcția „Toți oamenii” rămâne oprită până o pornește biserica.

## 2026-12-22 · 📥 Oamenii intră ușor (B7a): o listă din Word, Excel, CSV sau Planning Center, cu verificare înainte de salvare
- **Înainte:** în „Toți oamenii” un om se adăuga doar unul câte unul, cu „＋ Om”. O listă lipită mergea doar la Invitați
  și doar ca text simplu: un tabel Word cu numele într-o coloană și telefonul în alta pierdea telefoanele. Asistentul
  trecea oamenii din voce sau poză doar ca invitați. Lista nu se putea scoate într-un fișier.
- **Acum:** „⇩ Adu o listă” (Toți oamenii) citește text lipit, Word, Excel (.xlsx) și CSV, inclusiv fișierele scoase din
  Planning Center People, Breeze, ChurchSuite și ChurchTrac; dacă Planning Center e legat, „Din Planning Center” citește
  oamenii direct din cont (doar citire). Înainte de salvare apare lista citită: alegi ce e fiecare coloană, debifezi pe
  cine nu vrei, iar cine e deja în listă (același telefon) nu se adaugă a doua oară; la același nume decide omul.
  „⇧ Exportă” scoate toată lista în CSV. Asistentul trece oamenii și ca membri („trece-i ca membri”); când poza pleacă
  spre Claude, Planificarea spune că poza iese din calculator.
- **De ce:** cerut pe 17 dec. („să nu fie o muncă de ore întregi”), pasul B7a din docs/BISERICA.md.
- **Rămâne la fel:** lista stă doar pe calculatorul bisericii (contacte.json), doar pentru lideri, niciodată prin ușa
  publică; „Adu o listă” de la Invitați merge ca înainte. Funcția „Toți oamenii” rămâne oprită până o pornește biserica.

## 2026-12-22 · ⛪ Biserică nouă din Reverb online (doar administratorul Reverb) și textele care spuneau „Betleem”
- **Înainte:** o biserică nouă în Reverb online se deschidea de mână, cu SQL pe server. Aplicația de pe telefon se numea
  „Betleem” (titlul și numele de pe ecranul telefonului), iar câteva mesaje de pe calculator spuneau „Betleem” în loc de
  „Reverb”.
- **Acum:** în Reverb online, la Oameni, administratorul Reverb are „Biserici în Reverb”: scrie numele bisericii,
  localitatea și numele coordonatorului, apasă „Deschide biserica” și primește linkul de coordonator, gata de trimis pe
  WhatsApp. „Link de coordonator” pe rândul unei biserici face un link nou. Nimic nou pe server: regulile de acolo îi
  dădeau deja voie administratorului. Aplicația de pe telefon se numește „Reverb”; mesajele de pe calculator spun „Reverb”.
- **De ce:** o altă biserică a cerut softul (22 dec.); proprietarul trebuie să o poată deschide singur, într-un minut.
- **Rămâne la fel:** o biserică nu se poate înscrie singură (decizia: așa nu intră oricine); dosarul de date se numește
  tot Documente/Betleem; cine are deja aplicația pe telefon își păstrează numele vechi până o reinstalează.

## 2026-12-22 · 📋 Desfășurătorul curat: o singură listă, ca pe o foaie (PDF pe telefon, tipărit de pe calculator, programul de pe telefon)
- **Înainte:** PDF-ul de pe telefon desena fiecare moment din proiecție ca rând mare pe o linie a timpului: fiecare „Stingem
  luminile” era rând separat, părțile („Actul I”) și cine conduce nu apăreau, iar echipa lua încă o pagină. Programul
  concertului (46 de momente) ieșea pe 4 pagini. Programul de pe telefon arăta aceeași listă lungă. Pagina de tipărit de
  pe calculator era un tabel cu oră, fel, ton și durată la fiecare rând.
- **Acum:** o singură regulă (`public/runsheet.js`, copiată în `apps/web/core/`) face desfășurătorul pe care îl citesc
  oamenii: părțile sunt titluri, fiecare moment are un rând cu cine conduce, cântările sunt numărate („Piesa 1”), iar un
  moment doar de indicație (fără minute, fără om, fără nimic de arătat: „Stingem luminile”) apare mic sub momentul dinaintea
  lui, o singură dată. Programul concertului are 25 de rânduri și încape pe o pagină. Programul în sine nu se schimbă:
  proiecția și luminile văd în continuare toate momentele.
  - Calculator (Planificare → PDF): foaia curată; sus bifezi doar ce vrei în plus (Ore, Ton și structură, Indicații pe
    echipe, Echipa, Acordurile cântărilor). Alegerile se țin minte. Literele se micșorează puțin ca să încapă pe o foaie.
    „Echipa” nu mai e bifată din start.
  - Telefon, PDF: întreabă ce pui în el: Simplu, Pentru trupă (ton și structură) sau Complet (ore, indicații, echipa).
  - Telefon, programul unui serviciu: toți văd desfășurătorul curat; o cântare se deschide tot cu o atingere. Cine scrie
    programul apasă „Editează” ca să vadă, să mute și să scoată toate momentele, ca înainte (un program gol se deschide
    direct pe scris).

## 2026-12-22 · 📖 Ghidul complet: fiecare zonă, pe secțiuni (calculator, Planificare, telefon, pagină publică)
- **Înainte:** ghidul era un tur scurt pe ecran: 12 pași pe calculator și 8 pe telefon, cu câteva zone mari. Nu spunea la
  ce ajută fiecare secțiune și nu avea pașii pentru o biserică nouă. Pagina Planificare nu avea ghid deloc.
- **Acum:** „Ghidul complet” e o carte cu 9 capitole și 44 de secțiuni: Începe aici, Biserică nouă: de la zero (aplicația,
  cântările, ecranele, telefoanele, ce merge de acasă, ce conturi trebuie), Proiecție (cu schița ecranului: apeși o parte și
  o explică), Ecrane și aspect, MD & Track, Lumini, Planificare, Telefonul, Setări și legături. Fiecare lucru spune ce
  face, cum faci și unde e; cele 129 de funcții din `manual.js` apar la secțiunea lor (câmpul nou `z`). Are căutare și
  „Arată-mi în aplicație”, care deschide locul și îl luminează (o setare e doar arătată, niciodată apăsată).
  - Calculator: Ajutor → „📖 Ghidul complet” și „🧭 Tururi pe ecran”; tururi noi „Proiecție, parte cu parte” (16 pași) și
    „Lumini”. Planificare: buton nou „Ghid”.
  - Telefon: „Ghid” deschide ghidul complet și câte un tur pentru fiecare filă (Planificare, Proiecție, Muzică, Azi,
    Oameni); pașii pe care omul nu îi are sunt săriți.
  - Pagină nouă `ghid.html`, de citit fără cont, legată din pagina de descărcare (`ghid.html#nou` = biserică nouă).
  - Corectat în `manual.js`: Ecran negru, Fără text, Logo și Curăță tot arătau spre butoane care nu mai sunt în bara de
    sus; „Fundaluri pe teme” se numește acum „Fundaluri pe categorii”. Turul Biblioteca arăta un buton inexistent.
  (`public/guide-book.js`, `public/guide-book-data.js`, copii în `apps/web/`; test `guide-book.test.js`)

## 2026-12-19 · ✂ Rupe slide-ul: editorul rămâne deschis, pe a doua parte
- **Înainte:** după ✂ (rupe slide-ul la cursor) editorul se închidea; ca să mai rupi o dată trebuia să-l deschizi din nou.
- **Acum:** după ✂ editorul se redeschide singur pe partea a doua, ca să poți rupe mai departe. (`reopenEd` în control.html)

## 2026-12-19 · Slide gol cu fundal la începutul și la sfârșitul cântărilor (pentru track-uri); luminile rămân pe slide-urile lor
- **Înainte:** o cântare începea direct cu primul vers; un slide repetat sau „Slide gol” muta luminile puse pe slide-uri cu un loc.
- **Acum:** comanda `padSlides` (din chat, prin `adu/*.comanda`) pune la o cântare a programului un slide gol (doar fundalul)
  la început și unul la sfârșit, o singură dată; track-ul pornește și se termină pe fundal. Luminile de pe slide-uri se mută
  odată cu slide-urile lor. (server.js; test în hub.test.js)

## 2026-12-19 · 🎹 Ableton: Reverb trimite nota legată de locator, nu locul lui din set
- **Înainte:** Reverb trimitea locul locatorului în set drept notă MIDI (al 8-lea locator = nota 7). În setul concertului,
  locatorul „06b” a fost adăugat mai târziu și are nota 22; de la el încolo fiecare piesă sărea la locatorul următor. Mergea
  doar ce era înaintea lui („Lumina să o urmezi · strofa 1”).
- **Acum:** la „Citește setul Ableton (.als)” Reverb ia din set nota legată de fiecare locator (MIDI Map, canalul 16) și o
  trimite pe aceea. Recitirea setului păstrează legăturile moment → locator făcute de mână. Pe calculatorul cu Ableton
  trebuie apăsat o dată „Citește setul Ableton (.als)” după actualizare.

## 2026-12-18 · 🎹 Ableton: primul slide pornește, ultimul slide oprește
- **Înainte:** Reverb trimitea lui Ableton locatorul (și, cu „La schimbarea cântării pornește și Play”, ▶) doar când se
  schimba momentul din program, indiferent de slide. Nimic nu oprea Ableton la finalul piesei.
- **Acum:** opțiune nouă în panoul Ableton: „Primul slide: locator + ▶ Play · ultimul slide: ⏹ Stop”. Bifată, primul
  slide al fiecărui moment sare la locatorul lui și pornește Ableton (pe MIDI, de ex. pe rețea spre MacBook-ul cu
  Ableton), iar ultimul slide al momentului (când are cel puțin două) îl oprește. Slide-urile din mijloc nu trimit
  nimic. Nebifată: ca înainte. (control.html, `ablSlides`)

## 2026-12-18 · 🎹 Ableton: Stop după oprirea automată nu mai sare la începutul concertului
- **Înainte:** dacă Ableton se oprea singur la finalul unui moment (setul de concert are acum clipuri cu nota de Stop),
  ⏹ / ❚❚ din Reverb trimitea încă un Stop, iar Ableton, deja oprit, ducea capul de redare la 1.1.1 (începutul
  concertului). Următorul ▶ pornea de acolo.
- **Acum:** după fiecare Stop, Reverb retrimite locatorul momentului din program, deci ▶ pornește tot de la momentul
  curent. Când Ableton cânta, Stop îl oprește ca înainte. (control.html, `ablCmd`)

## 2026-12-18 · 🎧 MD&TRACK: in-ear pe o ieșire mono = doar click și ghid
- **Înainte:** ieșirea „🎧 In-ear” primea implicit click-ul, ghidul **și toată muzica** (grupurile Trupa și Voci: „Sală și
  in-ear”). Cu sala pe Mono 2 și in-ear pe Mono 1 (ca la Ableton: track-ul pe o ieșire, click + ghid pe cealaltă), pe
  ieșirea de click se auzea și melodia. Măsurat offline: ieșirea 1 = click + trupă.
- **Acum:** când in-ear-ul e **o singură ieșire mono**, Trupa și Voci merg implicit **doar în sală**; pe in-ear rămân click-ul
  și ghidul. Măsurat: ieșirea 1 = doar click, ieșirea 2 = doar trupă. In-ear pe o pereche stereo (3-4, căștile trupei):
  ca înainte, cu trupa. Ce ai ales de mână în Rutare (un grup sau un track) câștigă, ca înainte.
  (`groupDef` în audio-routes.js; selectul grupului în control.html; test în audio-routes.test.js)

## 2026-12-18 · ⚡ Concert: interfața nu mai estompează nimic (mai puțin lucru pentru placa video)
- **Înainte:** 32 de bucăți din pagina operatorului (bara de sus, etichetele de pe previzualizări și de pe slide-uri, meniurile)
  erau „sticlă” cu estompare: placa video o recalcula la fiecare schimbare de dedesubt.
- **Acum:** fără nicio estompare; aceleași culori, plăci pline sub meniuri și etichete. Ecranele din sală și de pe scenă nu
  se schimbă deloc (nu aveau estompare). Programul și datele concertului nu sunt atinse.

## 2026-12-18 · 🗂 Fundaluri pe categorii clare; Proiecția mai aerisită
- **Înainte:** la fundaluri erau trei rânduri (foldere, subfoldere, teme ghicite: Crăciun, Cruce și Paște, Laudă…), care se
  amestecau între ele și ieșeau din panou, pe sub coloana Cântări / Biblia / Editor; printre fundaluri apăreau și piste audio
  și logo-uri; numele erau tăiate. Deasupra programului stăteau două carduri LIVE / URMEAZĂ.
- **Acum:** un singur rând de categorii, găsite din numele fișierelor: Să fie lumină · Lumina a coborât în lume · Fundaluri
  vii · Video · Poze · Anunțuri · Prezentări și predici (+ folderele făcute de mână). La „Să fie lumină” alegi dintr-un meniu
  cântarea, în ordinea din concert (Veniți să ne-nchinăm Lui, Tu-mi ești Lumina, Why God…). Categoriile se așază pe rânduri
  în panou, fără să iasă din el; numele fundalurilor și ale momentelor din program se scriu întregi (pe două rânduri).
  Fără cardurile LIVE / URMEAZĂ. Căutarea găsește în continuare după temă și culoare.

## 2026-12-18 · 💡 Lumini: cântarea pe secțiuni, cu slide-urile sub ele; slide-ul are prioritate
- **Înainte:** în Lumini, secțiunile (Chorus, Tag…) erau o listă sus, iar slide-urile o listă separată dedesubt; nu vedeai
  ce lumină ia de fapt fiecare slide.
- **Acum:** cântarea apare în ordinea din program: „Chorus” cu lumina lui (generală), sub el slide-urile din Chorus; apoi
  „Tag” și slide-urile lui etc. Un slide fără lumină proprie arată, estompat, lumina pe care o ia de la secțiune. Pui o
  lumină pe un slide = doar pe acel slide, în locul celei generale; slide-ul următor revine la lumina secțiunii.
  (O secțiune fără lumină: rămâne lumina slide-ului dinainte.) La fel pe MIDI și pe DMX.

## 2026-12-18 · Lumini: în coloana programului luminile nu se mai suprapun
- **Înainte:** la slide-urile unei cântări, ＋ și eticheta luminii („Alb cald + scenă”) se împingeau în text și una în alta,
  fiecare rând la altă înălțime.
- **Acum:** fiecare rând are trei coloane fixe — textul · ＋ · lumina; luminile stau toate una sub alta, la aceeași lățime,
  textul lung se taie cu „…”.

## 2026-12-18 · Program: lumina, timpul și iconițele se deschid la dublu clic
- **Înainte:** un clic pe lumina unui moment te ducea imediat în Lumini (la fel timpul, track-urile, comanda); în grabă,
  voiai doar să alegi momentul și săreai în alt loc.
- **Acum:** un clic oriunde pe rând alege momentul, atât. Dublu clic pe lumină = Lumini la momentul acela; pe timp =
  „Minute”; pe track-uri = MD&TRACK; pe ⚡ = Comanda momentului.

## 2026-12-18 · 🖼 Fundal pe un singur slide (ca să se construiască slide cu slide)
- **Înainte:** un fundal tras pe un slide mergea pe toată secțiunea (toate slide-urile „Refren”); în panoul din dreapta
  (dublu clic pe slide → Fundal) se schimba fundalul întregii cântări, și se vedeau doar primele 90 de fundaluri.
- **Acum:** tras pe un slide = doar pe acel slide (cu ⌥ ținut = toată secțiunea; cu mai multe slide-uri alese = pe toate).
  În panoul din dreapta alegi unde: „Doar acest slide” (implicit) · secțiunea · „Toată cântarea”; se văd toate fundalurile,
  cu căutare. Fundalul unui slide are prioritate față de secțiune și cântare și își urmează slide-ul când ștergi, repeți
  sau muți slide-uri. ✕ de pe slide îl scoate.

## 2026-12-18 · Fundal viu: imaginea nu mai poate ieși albă pe alte plăci video
- **Înainte:** pe calculatorul bisericii, „9 · Nașterea” apărea toată albă în Studio fundal viu (pe alt calculator, normal).
  Desenul folosea tranziții scrise invers (smoothstep de la mare la mic), pe care WebGL le lasă „nedefinite”: unele plăci
  video dau numere greșite și imaginea se umple de alb; plus o împărțire la zero când steaua ajungea peste iesle; iar un
  număr greșit odată primit rămânea până redeschideai.
- **Acum:** toate cele 10 scene folosesc o tranziție definită în ambele sensuri (`ss`), aceeași imagine pe orice placă;
  împărțirea e păzită; un număr greșit (moment, pas al cântării, culoare LED) se corectează singur la cadrul următor.

## 2026-12-18 · ✥ Tragere fluidă și mai multe slide-uri deodată
- **Înainte:** la tragere, momentul sau slide-ul stătea pe loc și doar o linie arăta unde va cădea; se trăgea câte un
  singur slide. Cu mai multe slide-uri alese (⇧ / ⌘-clic), doar ⌘C și ⌘D lucrau pe toate; Delete și meniul (Dublează,
  Șterge, Taie) lucrau pe unul. ⌘D putea fi prins de două scurtături și dubla de două ori.
- **Acum:** ce ții în mână se mută prin listă cât tragi, celelalte se dau la o parte lin (fără sărituri), și rămâne exact
  unde îi dai drumul (în program și la slide-uri). Mai multe slide-uri alese se trag împreună și ajung în ordinea lor.
  ⌘C, ⌘X, ⌘D, Delete și meniul de clic dreapta lucrează pe toate slide-urile alese; copiile vin în bloc după ultimul
  ales. Fiecare acțiune are Anulează. Componenta: `public/live-sort.js`.

## 2026-12-18 · 🎼 Structură ca în ProPresenter: o etichetă pentru fiecare slide
- **Înainte:** un refren care umplea 3 slide-uri apărea sus ca o singură etichetă „Refren”; uneori aducea tot refrenul,
  alteori un singur slide (după cum fusese rupt înainte), și nu puteai trage un slide anume în structură.
- **Acum:** fiecare slide are eticheta lui: „Refren 1”, „Refren 2”, „Refren 3”, ținute împreună într-un grup colorat.
  Sus, la Secțiuni: „Refren ×3” aduce tot refrenul, „Refren 2” aduce doar slide-ul acela (clic = la sfârșit, trage = unde vrei).
  Jos, în ordinea programului, la fel: fiecare slide se trage sau se scoate (✕) singur; o linie arată unde cade.
- Prima schimbare face din fiecare slide un bloc al cântării (aceleași cuvinte, aceeași ordine, și în aranjamentele
  salvate și în celelalte programe). Ordinea se aplică pe hub, după rupere, deci cade corect și la refrenul repetat.

## 2026-12-18 · Slide-uri și momente: lipire, dublare și tragere exact unde vrei
- **Înainte:** ⌘V lipea după toată secțiunea când slide-ul ales era doar o parte din ea (de ex. prima jumătate a
  refrenului), deci nu unde dăduseși clic. Tragerea unui moment în program arăta linia deasupra, dar în jos îl punea
  dedesubt; marcajul clipea când treceai peste scris.
- **Acum:** ⌘V și Dublează pun slide-urile imediat după slide-ul ales (secțiunea se rupe acolo, doar în acest program).
  La tragere, o linie albastră clară arată unde cade (deasupra / dedesubt la momente, stânga / dreapta la slide-uri),
  și acolo cade; un mesaj spune noul loc, cu Anulează.

## 2026-12-18 · Fără Liquid Glass: aspect simplu, plat
- **Înainte:** momentele și scenele de lumini aveau margini de sticlă colorată, reflexii și luciu.
- **Acum:** totul e plat și simplu. În program, lumina e un punct plin în culoarea scenei și numele ei. În Lumini, fiecare
  scenă e o placă simplă cu o bandă în culoarea ei în stânga; scena activă are contur și „ACTIVĂ”. Etichetele scenelor
  din coloana programului au un punct colorat. Chenarul de sticlă al momentelor e oprit implicit
  (se mai poate porni din Setări → Aspect și funcții → „Chenarul momentelor”).

## 2026-12-18 · Program: listă simplă, iar clicul pe fiecare informație duce unde se setează
- **Înainte (2026.12.18.6):** fiecare moment era o placă de sticlă cu chenar colorat; prea mult pentru program.
- **Acum:** o listă simplă, o linie fină între momente; LIVE = dungă roșie în stânga, selectat = fundal ușor.
  Lumina stă la vedere: punctul în culoarea ei și numele întreg.
  - clic pe **lumină** → ecranul Lumini, cu momentul acela deschis (secțiunile și slide-urile lui);
  - clic pe **timp** → detaliile momentului, cu cursorul în „Minute”;
  - clic pe **track-uri** → MD&TRACK pe momentul acela; clic pe **automatizări** → „Comandă” a momentului;
  - clic pe **ecran** sau în rest → ca înainte (momentul se deschide în mijloc). Nimic nu trimite pe ecrane.
## 2026-12-18 · „Adaugă în program” se vede și în Proiecție
- **Înainte:** în modul Proiecție (cel simplu, pentru duminică) alegerea felului de moment și butonul ＋ de sub program erau ascunse,
  deci nu puteai adăuga o predică, o rugăciune sau un moment de mână.
- **Acum:** sub program, lângă Canva / Link / Media, sunt alegerea (Predică, Rugăciune, Anunțuri, Altceva) și ＋. (control.html)

## 2026-12-18 · ▶ MD&TRACK: primul slide pornește track-ul cântării
- **Înainte:** track-urile porneau doar cu ▶ (sau MIDI / vocea). Când ajungea pe ecran primul slide al cântării, nu se
  întâmpla nimic cu sunetul. Dacă se mai auzea cântarea de dinainte, trebuia oprită de mână. La finalul track-ului totul
  se oprea și aștepta (asta rămâne la fel).
- **Acum:** pe calculatorul cu MD&TRACK, când **primul slide** al unei cântări cu track-uri ajunge pe ecran (de pe orice
  calculator sau telefon), track-urile ei **pornesc de la început**, cu același ▶ ca butonul (numărătoare, click, pad).
  Dacă se aude încă altă cântare, ea se oprește întâi. Slide-urile mutate de track-uri și slide-ul gol nu pornesc
  nimic. La final se oprește și așteaptă, ca înainte. Se oprește din MD&TRACK → ⋯ (Secțiunile cântării) →
  **„Primul slide pornește track-ul”** (bifat implicit, ținut pe fiecare calculator). Cu **Ableton · Pornit** nu face nimic
  (2026.12.18.8): acolo cântă Ableton, pornit de locatorul momentului și de „auto” din panoul Ableton.
  (`slidePlayCheck`, `mtLoading` în control.html)

## 2026-12-18 · 💠 Optical Glass: aspectul nou (versiunea pentru concert)
- **Înainte:** culori și chenare diferite de la un modul la altul; în Program, rândurile momentelor aveau înălțimi
  diferite (până la 80 px), titlurile se tăiau devreme, numerele stăteau în căsuțe, Blackout era un rând întreg.
- **Acum:** un singur sistem de design (`public/og.css`, sub `html.og`): suprafețe grafit neutre, scrisul sistemului
  (SF Pro), stări LIVE / URMEAZĂ / selectat independente de culoarea scenei.
  - **Proiecție:** deasupra programului, LIVE (titlu, slide x din y, scena, bară) și URMEAZĂ, doar de privit (nu trimit nimic).
    Fiecare moment are 56 px: număr subțire fără căsuță (roșu = LIVE, albastru = urmează), titlul, dedesubt
    felul / scena (punct în culoarea ei) / ton / slide-uri, în dreapta timpul (mm:ss) și ce are momentul (ecran,
    track-uri, automatizări). Butoanele momentului apar la mouse sau când e selectat. „Stingem luminile” (Blackout)
    e o linie subțire, dar rămâne moment (clic, mutare, LIVE). O cântare fără slide-uri are „!”.
  - **Lumini:** scenele sunt plăci de sticlă cu marginea în culorile reale; scena activă scrie „ACTIVĂ”.
  - **Planificare:** aceleași culori și același scris.
- **Oprit:** Vizualizare → „Optical Glass (aspectul nou)”: revine aspectul de dinainte, neschimbat.
- Nu s-a schimbat nimic la proiecție, lumini, audio, MIDI, DMX, Art-Net sau automatizări.

## 2026-12-18 · 💠 Program: Chromatic Liquid Glass (chenarul momentelor ia culorile scenei de lumini)
- **Înainte:** momentele din Program aveau o dungă și o nuanță în culoarea felului lor (cântare, predică…); luminile se vedeau
  doar ca un bec mic sub titlu.
- **Acum:** fiecare moment e o placă de sticlă întunecată, iar marginea ei (~1px) ia culorile reale ale scenei de lumini:
  scena momentului sus-stânga, cealaltă culoare (a reflectoarelor din scenă, a scenei de pe un slide sau de la final)
  jos-dreapta. Auriu = margine caldă, albastru + violet = reflexii în două colțuri, Blackout = margine neutră, aproape
  invizibilă. O linie fină de lumină pe marginea de sus și o lumină foarte discretă înăuntru; fără neon, fără animații.
  Se schimbă singur când schimbi culoarea scenei. SELECTAT = inel alb, LIVE = inelul și semnul lui de până acum.
- **Setări** (Setări → Aspect și funcții, doar pe acest calculator): pornit/oprit, intensitatea chenarului, intensitatea
  reflexiei interioare, reflexiile speculare. Oprit = ca înainte.
- Componentă refolosibilă: `public/cue-glass.css` (clasa `.cue-glass`, variabilele `--light-primary` / `--light-secondary`) și
  `public/cue-glass.js` (`scenePalette`, `cgAttrs`, setările). Motorul luminilor nu e atins: doar citim scenele.
  (control.html: `slGlass`; test/cue-glass.test.js)

## 2026-12-18 · 2026.12.18.5 · Lista programului: felul momentului și luminile în culoarea lor
- **Înainte:** sub fiecare moment scria „altceva · 1 slide-uri” și o etichetă portocalie cu numele scenei (toate la fel, orice culoare).
- **Acum:** fiecare moment are o etichetă clară (CÂNTARE, PREDICĂ, CITIRE, MOMENT, LUMINI) și o dungă în culoarea felului lui.
  Lumina apare ca un bec mic în culoarea scenei (negru pentru Stins), cu numele lângă; scenele de pe slide-uri sunt puncte
  colorate, „⟶ •” e scena de la ultimul slide, „♪ pe ritm” arată secțiunile care pulsează. Momentele care doar sting
  luminile („Stingem luminile”) sunt mai mici și mai discrete. (`slLights`, `slKind` în control.html)

## 2026-12-18 · 🔒 B7: lista oamenilor pleacă online criptată (pornești tu, din Toți oamenii)
- **Înainte:** lista invitaților și a oamenilor mergea între calculatoarele coordonatorilor prin Reverb online necriptată
  (tabelul `church_lead`, citit doar de funcția `reverb-lead` cu cheia unui calculator, dar text simplu acolo).
- **Acum:** în „Toți oamenii”, sub numere, scrie dacă lista pleacă criptată. „🔒 Criptează lista” → „Fac cheia” pe primul
  calculator; cheia (64 de litere și cifre) o lipești o dată pe fiecare calculator al coordonatorilor. Online stă doar
  `contactsSealed` (AES-256-GCM): fără cheie nu se poate citi, nici de server. Îmbinarea schimbărilor se face pe calculator,
  pe lista deschisă, deci o schimbare făcută pe două calculatoare rămâne. Un calculator fără cheie își lasă lista lui în pace
  și nu o strică pe cea de online. Cheia stă în `cheie-oameni.json` (0600), nu ajunge în jurnal, în plan sau online.
- Fără cheie, totul merge ca înainte. Înainte de pornire: toate calculatoarele coordonatorilor cu versiunea nouă (una veche
  ar putea pune lista la loc necriptată dacă schimbă ceva în ea). (src/peoplekey.js, `lead.open` / `lead.seal` în
  reverb-sync.js, `/api/people-key`; test/peoplekey.test.js)
## 2026-12-18 · 2026.12.18.4 · Lumini pe ritm și la cântările cu track-uri, fără track-uri pornite
- **Înainte:** o secțiune care pulsează / alternează două culori pe ritm mergea la o cântare cu track-uri doar cu track-urile pornite.
- **Acum:** când nu rulează track-uri nicăieri, ritmul se ia din BPM-ul cântării (ca la cântările fără track-uri), de la
  începutul secțiunii. Cu track-uri pornite, rămâne ceasul lor. (`ltRun` în control.html)

## 2026-12-18 · 2026.12.18.1 · Comenzi live de la distanță (din chat), prin folderul adu
- **Înainte:** din chat (Claude) nu se putea porni nimic live pe Reverb: doar programe și planuri prin `adu`.
- **Acum:** un fișier `adu/*.comanda` (`{v:1, at, do:[…]}`) face pe loc câteva comenzi sigure: o scenă de lumini salvată,
  mers la un moment/slide, următorul/anteriorul, fundal, mesaj, curăță tot, ecran gol, fără text, scenă/sală închise.
  Rulează ca un operator la pupitru (aceleași verificări). Blackout-ul pupitrului nu se poate trimite (scenele nu-l țin).
  O comandă mai veche de 3 minute e refuzată, ca un fișier uitat să nu pornească nimic duminică la deschidere.
  (`runCommandFile`, `bringCommands` în server.js; test în hub.test.js; publicat dintr-o ramură, fără B1)

## 2026-12-18 · 👥 Telefon: „Oameni și roluri” la vedere (Reverb online)
- **Înainte:** din 16 dec., pentru un lider, fila „Oameni” dispărea din bara de jos; rămânea doar un buton mic la capătul
  listei din „Azi” („Oameni · linkurile echipei”), pe care proprietarul nu l-a găsit.
- **Acum:** coordonatorii au „Oameni” mereu în bara de jos, iar în „Azi” e primul card: **👥 Oameni și roluri** (cine ce face,
  departamente, lideri, linkuri). Ecranul se numește „Oameni și roluri”. Ce se poate face acolo nu s-a schimbat: rolul
  (membru / lider / coordonator), departamentele, ★ cine conduce un departament, linkul personal, „Doar vede”.
  (`drawAzi` în apps/web/index.html; test în web-people.test.js)

## 2026-12-18 · ✍️ Editorul de slide ca în Canva (pasul 1): scrii pe slide, stil pe orice litere, rotire, linii ajutătoare
- **Înainte:** textul unui strat se scria într-o casetă din dreapta și avea un singur font, o mărime și o culoare pe tot;
  straturile nu se puteau roti; riglele doar arătau gradații (caseta versurilor se prindea doar de mijloc și margini);
  previzualizarea nu micșora versurile lungi ca sala și nu ținea cont de marginile proiectorului.
- **Acum:** în editorul de slide, **dublu-clic pe un text** = scrii direct pe slide (chenar roz). Alegi litere (chiar una) și
  bara de deasupra slide-ului (font, mărime − / +, culoare, **B** *I* U, MAJ, spațiu între litere, rânduri, aliniere, rotire,
  ▲ față / ▼ spate) se aplică **doar pe ele**; fără litere alese, pe toată caseta. **Cercul de deasupra** casetei o rotește
  (se prinde la 0°, 45°, 90°…, ⇧ = liber). Cu **📏 Rigle** pornite, tragi **linii ajutătoare** din rigla de sus / din stânga
  (rămân pe calculator, pe toate slide-urile; trase afară din slide sau dublu-clic = șterse); casetele se prind de ele, de
  celelalte casete și de caseta versurilor, cu liniile roz. **Caseta versurilor** se prinde la fel. Previzualizarea e acum
  exact ca sala: aceleași margini ale proiectorului (umbrite) și aceleași litere micșorate când nu încap (scrie sub slide).
  Măsurat: poziția casetelor diferă de sală cu sub 0,4 % (acum 0, chenarul previzualizării nu mai ia loc).
  (`rich`/`rot`/`ls` pe straturi; `styleRange`, `paintRuns`, `readRuns`, `typeIn`, `snapMove`, `dragGuide` în layers.js;
  `cleanRuns` în server.js; `#pvTb`, `#pvRs`, `#pvMask`, `pvFit` în control.html; teste în layers.test.js și hub.test.js)

## 2026-12-17 · Lumini · „Lumina de bază” (sala aprinsă, scena ușor, puțin fundal)
- **Înainte:** la deschiderea Reverb se trimitea lumina momentului din program (des „Stins”), iar un moment fără lumini
  (de ex. o piesă nouă) lăsa aprins ce era înainte, adesea stins.
- **Acum:** în **Lumini**, lângă cablul MIDI, e alegerea **„Lumina de bază: …”**. Scena aleasă se aprinde (1) o dată, când se
  deschide Reverb pe calculatorul bifat „Lumini de pe acest calculator” (Mac mini-ul), și (2) la orice moment din program
  care **nu are luminile lui**. Un moment cu scena lui, inclusiv „Stins” pus intenționat, o schimbă ca înainte. Scena nouă
  **„Pornire (sală + fundal ușor)”** = nota 24 (Bank 4, scena 1): Sala 80 %, fundal 30 %, față 5 %, barele auriu ~30 %; se
  salvează o dată pe pupitru. La deschidere **nu** se aprinde dacă Reverb a trimis o lumină în ultimele 10 minute (o
  repornire în timpul slujbei nu strică scena operatorului), nici cu „Lumini program: oprite”. „Lumina de bază: nimic” = ca înainte.


## 2026-12-18 · 🪜 B7: treptele oamenilor și 🔑 accesul dat unui om (oprit implicit, nepublicat)
- **Înainte:** un om era doar membru sau vizitator, iar ce poate face depindea numai de rolul lui (coordonator, lider, voluntar).
- **Acum:** „Toți oamenii” îi arată pe patru trepte: **Aparținători → Membri → Voluntari → Lideri**, cu filtru și numărul pe fiecare.
  Aparținător sau membru alegi de mână; voluntar și lider le știe Reverb din Echipe și Grupuri.
- La un om din echipe: **🔑 Acces** → alegi zona (Cântările și programul · Cine slujește · Corectează acordurile · Lista oamenilor)
  și departamentul → „＋ Dă”; ✕ îl ia înapoi (și „Anulează” din istoric). Coordonatorii dau orice; liderul de departament doar
  în departamentul lui și niciodată lista oamenilor. Cine are „Cântările și programul” alege cântările și așază programul (nu-l
  șterge); cine are „Cine slujește” pune oameni doar pe posturile acelui departament. Verificat de server (mayDo), nu doar ascuns.
- Accesul stă pe om (`v.access`), deci merge cu echipa în Reverb online. Încă nu: ecranul de dat acces pe telefon, „Corectează
  acordurile” și „Lista oamenilor” se notează dar nu deschid încă nimic. (`ACCESS`, `stepOf`, ops `grantAccess`/`dropAccess`;
  test/access.test.js)

## 2026-12-18 · 👥 B7 (prima parte): toți oamenii bisericii, pe familii (oprit implicit, nepublicat)
- **Înainte:** Reverb îi știa doar pe cei din echipe și pe invitații de la evenimente.
- **Acum:** „Cum lucrăm noi” → Funcții noi → „Toți oamenii bisericii”; în meniul nou apare Oameni → „Toți oamenii”: cei din echipe
  (vin singuri din plan) și cei care nu slujesc, așezați pe familii, cu ce este fiecare (membru sau vizitator, cum a spus proprietarul), telefonul,
  grupul și „fără acord” unde lipsește acordul. „＋ Om”, „Scoate din listă” (coș) și „Șterge de tot” (omul a cerut să fie uitat).
- Datele stau în fișierul invitaților (`contacte.json`, doar pe calculatorul bisericii, niciodată în plan sau online); familia unui
  om din echipe se ține tot acolo. Fără scoruri pe oameni. (`family` în contacts.js; filtru Toți / Membri / Vizitatori;
  `renderPeople` în planning.html; test în contacts.test.js)

## 2026-12-18 · 🏘 B6: grupurile (de casă, de ucenicie) în Planificare → Oameni (oprit implicit, nepublicat)
- **Înainte:** Reverb știa doar de departamente și echipe; grupurile din timpul săptămânii se țineau pe hârtie.
- **Acum:** „Cum lucrăm noi” → Funcții noi → „Grupurile…” + cum se numește la voi un grup (aici: „Grup de ucenicie”). În meniul
  nou apare Oameni → „Grupuri de ucenicie”: fiecare grup are nume, lider, ajutor, cine îl supraveghează, zi, oră, loc, locuri
  (se văd locurile libere) și oamenii lui, aleși din aceeași listă ca echipele. „✅ Prezența”: o fișă pe zi, cu cine a venit,
  câți oaspeți și o notă; cartonașul arată câți vin de obicei și ultima dată.
- Cine poate: un grup îl face și îl schimbă un lider al întregii biserici sau cel care îl supraveghează; prezența o bifează
  liderul grupului, ajutorul lui sau supraveghetorul. Ștergerea se poate anula din Istoric. Omul scos din biserică iese și din grup.
  (`saveGroup`, `deleteGroup`, `restoreGroup`, `groupMeet`, `groupsOf`, `mayDo` în plan.js ×3; `renderGroups` în planning.html;
  `groups` în `LEAD_KEYS`; test în profile.test.js)

## 2026-12-18 · 👑 Coroana face parte din scenă (nu mai pare lipită) și e mai mare
- **Înainte:** coroana de la ultimul refren arăta ca o poză pusă peste fundal.
- **Acum:** e mai mare (30% din lățime, implicit) și primește lumina scenei: lumina de sus îi arde muchia de sus, are propria
  strălucire difuză în jur, iar razele și o pâclă de lumină trec prin fața ei. (`#crown .ci/.cb/.cw`, `#rays2`)

## 2026-12-18 · 👑 Coroana stă sus, deasupra versurilor; razele cad din ea; se leagănă ușor
- **Înainte:** coroana venea jos, lângă iesle, iar versurile ajungeau la buza ei; razele porneau din marginea de sus.
- **Acum:** la „👑 raze și o imagine care coboară” imaginea (un PNG decupat) coboară sus, la „Înălțime” (implicit 16%),
  razele pornesc din ea ca un fascicul în jos, iar ea se rotește ușor stânga-dreapta (±20°, 16 s). Lumina de la ultimul
  refren a rămas cea de la început (valul și razele largi, peste fundalul ales). Versurile stau între coroană și iesle.
  (`--cy` pe `#rays`, `glory()`)

## 2026-12-18 · 🖼 La ultimul refren fundalul trece în altă imagine (ieslea → ieslea cu coroana)
- **Înainte:** la ultimul refren se putea doar lipi o imagine mică peste fundal; nu arăta ca o randare adevărată.
- **Acum:** „La ultimul refren” → „🖼 fundalul trece în altă imagine”: după valul de lumină, tot fundalul se topește în 5 s
  în imaginea aleasă la „Imaginea” (aceeași scenă, acum cu coroana) și se apropie foarte încet. Cele două fundaluri 16:9
  făcute din afișul bisericii („Iesle - fara coroana”, „Iesle - cu coroana”) stau la proprietar, nu în repo.
  (`#crown.full`, `climaxFx: 'fundal'`)

## 2026-12-18 · 👑 La ultimul refren: raze și o imagine reală (coroana) care coboară peste iesle
- **Înainte:** la ultimul refren venea doar valul de lumină. (O primă coroană desenată din cod arăta rău și a fost scoasă.)
- **Acum:** Ecrane → aspectul sălii → „La ultimul refren”: doar lumina / ✨ raze / 👑 raze și o imagine care coboară.
  „Imaginea” = un fișier din Media, o randare pe fond închis (de ex. coroana din afiș); marginile i se topesc în fundal.
  „Lățime” și „Înălțime” o așază. Fără imagine aleasă rămân doar razele. Pus într-un Look, e doar pe cântarea aleasă.
  (`#rays`, `img#crown`, `glory()` în main.html; `climaxFx`, `climaxImg`, `crownW`, `crownY`)

## 2026-12-18 · 🌅 Fundalul crește cu cântarea (orice imagine sau film) și valul de lumină la ultimul refren
- **Înainte:** un fundal (imagine sau film) arăta la fel de la primul la ultimul slide.
- **Acum:** Ecrane → aspectul sălii → „🌅 Fundalul crește cu cântarea” (oprit implicit; pus într-un Look, e doar pe cântările
  alese). La primul slide fundalul e mai întunecat; o lumină caldă coboară de sus și crește slide cu slide. De la începutul
  **ultimului refren** (sau la o secțiune Final / Ending / Tag / Coda) vine un val de lumină care umple ecranul aproape alb
  (~1,5 s), apoi se așază într-o lumină caldă până la sfârșit; versurile primesc o umbră caldă ca să se citească.
  „fără valul de lumină” îl oprește, lumina crește la fel. O singură creștere lentă, fără clipiri. (`#gdark`, `#grow`, `#orb`,
  `growNow()` în main.html; `grow`, `orbOff` în setările ecranului)

## 2026-12-17 · Fundal viu nou: 👑 Mai mult decât o poveste (după afișul concertului)
- **Înainte:** nu era o scenă în culorile concertului (negru și auriu, ieslea și coroana).
- **Acum:** scena „Mai mult decât o poveste (coroana și ieslea)” (`miscare-10-mai-mult-decat-o-poveste.viu`, vine cu Reverb)
  crește pe cântare, ca Nașterea: 1 praf auriu în întuneric, 2 se deschide raza de lumină de sus, 3 paiele de pe jos prind
  lumina, 4 ieslea cu pânza, 5 coroana coboară în rază, 6 totul strălucește și urcă scântei. Desen propriu, în cod
  (`poveste` în viu.js; `GROWS` = scenele care cresc singure). Nimic nu se schimbă până nu alegi fundalul.

## 2026-12-17 · Fundal viu: 🌅 „Din întuneric spre lumină” (orice scenă crește cu cântarea)
- **Înainte:** doar „Nașterea” creștea pe cântare; celelalte scene erau întregi de la primul slide.
- **Acum:** în Studio fundal viu, bifa „🌅 Din întuneric spre lumină” (oprită implicit). Pornită, scena pornește cu puțină
  lumină, câteva particule și fără raze la primul slide, și ajunge la toată lumina la ultimul. Refrenul rămâne mai aprins
  decât strofa, ca înainte. Între cântări rămâne cum era; o cântare nouă o ia din întuneric. Gândită pentru concertul
  „Lumina”. (`build` în preset, `draw()` în viu.js, folosește același mers pe cântare ca Nașterea)

## 2026-12-17 · Fundal viu nou: 🌟 Nașterea, care se construiește pe cântare
- **Înainte:** scenele Fundalului viu erau întregi de la început; doar lumina creștea la refren.
- **Acum:** scena „Nașterea (se construiește pe cântare)” (fișierul `miscare-9-nasterea.viu`, vine cu Reverb) crește de la
  primul la ultimul slide al cântării: 1 cerul de noapte și stelele, 2 dealurile din ceață, 3 arcul peșterii desenat de
  lumină, 4 ieslea cu pânza albă, 5 steaua se aprinde și raza ei coboară pe iesle, 6 o lumină caldă umple peștera.
  Gândită pentru „O, cine este acest copil”, merge pe orice cântare. Între cântări rămâne cum era; o cântare nouă o ia
  de la capăt. În Studio fundal viu, „Moment” o arată la orice pas. Desenul e al nostru, în cod (`nastere` în viu.js,
  `uStage`, `stageOf().prog`). Nimic nu se schimbă până nu alegi fundalul.

## 2026-12-17 · Stil de concert nou: ✨ Vitraliu (majuscule luminoase + scris de mână)
- **Înainte:** stilurile de concert aveau un singur fel de literă pe tot slide-ul (Caligrafie scria de mână doar cuvântul cheie).
- **Acum:** Tranziție → ✨ Vitraliu: primul rând în majuscule romane albe, cu strălucire caldă (Cinzel); al doilea rând
  scris de mână (Great Vibes), puțin mai mare, lipit sub el. Pe slide-uri cu 4 rânduri, la fel rândurile 3–4. Rândurile
  se aprind din ceață, în ritmul piesei. Nimic nu se schimbă până nu alegi stilul. Fonturile sunt deja în Reverb, fără internet.
  (`kinetic.js` STYLES / STYLE_INFO / CSS `.kin.vitraliu`, `server.js` și `ai.js` îl acceptă, cele două liste din control.html)

## 2026-12-17 · B5 Sănătatea bisericii: cadrul, fără criterii (oprit, nepublicat)
- **Înainte:** în „Unelte de analiză” era doar SWOT. Nu aveai unde nota cum stă biserica pe criteriile voastre.
- **Acum:** o unealtă nouă, „Sănătatea bisericii”, oprită și fără criterii până le scrie biserica (Cum lucrăm noi →
  Unelte de analiză). Pornești o rundă (de ex. „Decembrie 2026”), fiecare lider dă fiecărui criteriu o notă 1–5, fără
  nume. Barele arată media, cu „înainte” față de runda trecută. Cel mai slab criteriu are 🎯 și devine obiectiv în Planul.
  Rundele le pornește un lider al întregii biserici. Se vede doar cu meniul nou. Criteriile proprietarului încă nu sunt
  scrise. (`TOOLS.sanatate`, `healthOf`, `healthRound` / `healthVote`, `plan.health`; `deskHealth` în planning.html)

## 2026-12-17 · 2026.12.17.18 · „Slide gol” intră după slide-ul pe care ești, fără editor
- **Înainte:** „Slide nou după acesta…” punea slide-ul după cel pe care dădeai clic dreapta (sau la sfârșit) și deschidea editorul.
- **Acum:** „Slide gol după slide-ul N” îl pune imediat după slide-ul pe care ești (cel de pe ecrane când cântarea e pe
  ecrane; altfel cel ales, altfel cel pe care ai dat clic). Nu se mai deschide editorul. (`curSlide`, `newSlideAfter`
  în control.html; publicat dintr-o ramură, fără B1)

## 2026-12-17 · Reverb conduce Ableton (MD&TRACK → note MIDI)
- **Înainte:** Reverb și Ableton nu vorbeau. Dacă schimbai cântarea în program sau apăsai ▶ / ⏹ (în MD&TRACK sau pe
  telefon), Ableton nu făcea nimic.
- **Acum:** în MD&TRACK, butonul „Ableton” (oprit implicit, ținut minte doar pe calculatorul cu Ableton). Pornit: cântarea
  pusă în program trimite nota locatorului ei, iar ▶ / ⏹ trimit Play (nota 120) și Stop (121). Totul pleacă pe canalul 16,
  pe ieșirea aleasă (IAC Driver sau Network MIDI). Locatorii se iau din setul .als și se leagă singuri de program după titlu;
  legătura se poate schimba din listă. ▶ apăsat de două ori nu repornește piesa. Track-urile din MD&TRACK tac pe acel
  calculator. Luminile rămân pe canalul 1 și pe cablul pupitrului: ieșirea luminilor nu poate fi aleasă pentru Ableton,
  iar notele de pe canalul 16 întoarse prin IAC nu pornesc comenzi sau scene. Bifa „La schimbarea cântării pornește și Play”
  e oprită implicit. `public/ableton-out.js`, `test/ableton-out.test.js`, `ablState` / `ablCmd` în control.html.
  **Neverificat cu Ableton adevărat** (încercat pe hub-ul de probă cu o ieșire MIDI simulată).
## 2026-12-17 · 2026.12.17.17 · Fundal tras pe timer; bara Fundalurilor nu mai iese din panou
- **Înainte:** un fundal tras pe pătratul unui moment fără slide-uri (timer, predică) se salva, dar ecranele nu îl luau
  și pătratul nu îl arăta. Bara de sus de la Fundaluri (căutare, Automat, Fixează, Adaugă…) ieșea pe sub lista de cântări.
- **Acum:** fundalul tras pe timer apare pe ecrane cât e timerul pe ecran și se vede în pătratul lui; după timer revine
  fundalul momentului următor. Bara de la Fundaluri trece pe al doilea rând când nu are loc. (`slideBackground` în
  server.js, `.bg-head` în control.html; test în hub.test.js; publicat dintr-o ramură, fără B1)


## 2026-12-17 · 2026.12.17.16 · Lista programului merge odată cu ecranele
- **Înainte:** când pe ecrane venea alt moment (cu săgețile sau cu clic pe slide-uri), lista „Program” din stânga rămânea
  unde o lăsaseși; la un program lung nu mai vedeai unde ești.
- **Acum:** când se schimbă momentul de pe ecrane, lista se rostogolește singură până la el (o dată; poți derula apoi oriunde).
  `slLiveSeen` în `render` (control.html). (publicat dintr-o ramură, fără B1)

## 2026-12-17 · MD&TRACK: versurile salvate nu mai scot track-urile unei cântări (R4)
- **Înainte:** după ce salvai versurile unei cântări cu track-uri, la următoarea sincronizare cântarea își putea pierde
  toate track-urile, marcajele și tempo-ul (s-a întâmplat la „Lumina să o urmezi”). Pe un calculator legat care nu avea
  încă WAV-urile, track-urile așteptau acolo, iar versurile noi anulau așteptarea. Calculatorul acela trimitea cântarea ca
  „fără track-uri”, iar celelalte calculatoare le scoteau și ele.
- **Acum:** ce așteaptă WAV-urile se anulează doar dacă pe acel calculator s-a schimbat chiar MD&TRACK (un track, un
  marcaj, tempo-ul), nu versurile. Versurile nu mai ating track-urile pe niciun calculator.

## 2026-12-17 · 2026.12.17.15 · Lumini: orice moment se deschide în listă, cu secțiunile și slide-urile lui
- **Înainte:** în vederea Lumini, lista „Programul” arăta secțiunile doar pentru momentul selectat în Proiecție; la celelalte
  vedeai numai scena momentului, iar lumina pe un slide se punea doar din Proiecție (clic dreapta pe slide).
- **Acum:** clic pe numele oricărui moment (cântare, monolog, citire) îl deschide pe loc: secțiunile cântării și fiecare slide,
  cu primele cuvinte, fiecare cu eticheta lui de lumină; la capăt, „La ultimul slide al momentului”. La cântări, ＋ de lângă
  un slide pune un slide gol după el (doar în acest program), ca să-i dai o lumină a lui. Momentul de pe ecrane rămâne deschis
  singur, ca înainte, iar slide-ul de pe ecrane e marcat. Ecranele nu se mută când deschizi un moment aici.
  `lvRender`, `lvSlidesOf` în control.html; serverul nu s-a schimbat (`linkLight` cu `slide` / `out`, `/api/slides`).
  Încercat în browser pe o cântare de probă. (publicat dintr-o ramură, fără B1)

## 2026-12-17 · 2026.12.17.14 · Editorul de slide: scrii direct pe stilul ✨ · „Slide nou” la cântări
- **Înainte:** pe un slide cu stil de concert (Tranziție = ✨ Clasic, Cinema…), când dădeai clic ca să scrii, versurile se
  schimbau în text simplu și stilul dispărea până ieșeai din casetă. La o cântare nu exista „adaugă un slide”: doar
  „Repetă slide-ul” sau scrisul în Editor.
- **Acum:** scrii direct pe cuvintele stilizate; stilul rămâne pe ecran cât scrii. Enter face rând nou, desenat pe loc în
  stil; „✂ Rupe aici” taie la rândul pe care e cursorul, tot de pe stil. Un cuvânt scris în interiorul altuia ia aspectul
  aceluia până ieși din slide, apoi tot slide-ul e îmbrăcat din nou. Dacă slide-ul are *cuvinte marcate* sau rânduri doar
  pentru scenă, rămâne caseta simplă de dinainte, ca să nu se piardă nimic ascuns. Slide-urile fără stil ✨ merg ca înainte.
  Clic dreapta pe un slide de cântare → „Slide nou după acesta…” (sau pe locul gol de lângă slide-uri → „Slide nou la
  sfârșit…”): apare un slide gol și se deschide editorul pe el; e doar în acest program, cântarea din bibliotecă rămâne
  neatinsă. `kinArm`, `kinCaret`, `kinRead` și `newSlideAfter` în control.html; `duplicateSlide` cu `empty` în `src/server.js`;
  test în `test/hub.test.js`. Scrisul pe stil: încercat în browser (scris, Enter, ieșire), nu pe Mac mini.
  (publicat dintr-o ramură peste 2026.12.17.13, fără B1)

## 2026-12-17 · Fundalul se poate trage pe slide-ul oricărui moment (timer, text, citire), nu doar la cântări
- **Înainte:** un fundal din Fundaluri tras peste un slide era primit doar la cântări; la un Timer sau alt moment nu se întâmpla nimic.
- **Acum:** îl tragi pe slide-ul oricărui moment și momentul acela îl ține (apare când intri pe slide, pleacă la ieșire). La
  cântări a rămas la fel (fundal pe secțiune + mutarea slide-urilor). `renderSlides` în control.html; serverul (`slideBg`) nu s-a schimbat.

## 2026-12-17 · Zona bisericii B4 · Uneltele de analiză la locul lor (în meniul nou, oprit; nepublicat)

**Înainte:** SMART stătea într-o filă separată („Obiective · SMART”), cu literele colorate; SWOT era altă filă. Un rând din SWOT nu putea deveni obiectiv, iar numele celor patru liste erau fixe.

**Acum (doar cu meniul nou pornit):**
- În Planul, sub fiecare obiectiv, o propoziție spune ce lipsește primul („Nu are nicio cifră…”), cu scorul din 5. Se schimbă cât scrii și nu oprește nimic. Sus, o bară: „3 din 12 obiective sunt complete”.
- SWOT stă în Plan · „🧰 Unelte de analiză”. 🎯 pe un rând îl face obiectiv în perioada de acum și deschide Planul pe el. Obiectivul ține minte rândul (🧰 și „Vine din SWOT · Puncte slabe: …”), iar rândul arată 🎯✓.
- În „Cum lucrăm noi”, coordonatorul pornește sau oprește fiecare unealtă și îi schimbă numele listelor și întrebările. Ce lasă gol rămâne cum era.

Cu meniul oprit, filele „Obiective · SMART” și „SWOT” rămân exact ca înainte.

## 2026-12-17 · Zona bisericii B3 · Planul ca document (în meniul nou, oprit; nepublicat)
- **Înainte:** obiectivele stăteau în „Obiective · SMART” și în lista din stânga Liderilor, sarcinile în lista „Sarcini” din
  dreapta, iar fluxul (Propunere → Realizat) era un mod al acelei liste. Erau trei locuri pentru același plan.
- **Acum:** în meniul nou, Plan · Planul e un singur document: perioada e titlu, obiectivul e subtitlu, iar activitățile sunt
  rânduri cu bifă sub el. La final e „Sarcini fără obiectiv” (din întâlniri, de la departamente).
  - Clic pe rând și scrii. Enter face rândul următor, @ alege omul, iar / pune data (azi, mâine, peste o săptămână sau
    alta), starea sau face un obiectiv nou.
  - Tragi de ⋮⋮ ca să muți un rând, și sub alt obiectiv.
  - Pe rând se văd doar omul și data. Restul e în panoul din dreapta când alegi rândul: cine, când, starea, obiectivul,
    departamentul, spre ce merge, notițele, plus „Mai mult…” (se repetă, cine a preluat-o, comentarii, fișiere) și
    „Șterge”. La obiectiv: cine răspunde, ținta, data, starea, perioada, departamentul, pașii uceniciei, planul de lucrare.
  - Cuprinsul e în stânga. Comutatorul Document · Tablă (fluxul de dinainte) · Calendar (luna, fiecare activitate pe ziua
    ei).
  - Filtru pe departament și „și cele făcute”.
  - Ce scrie altcineva între timp nu mută rândul la care scrii: apare după ce ieși din el.
  Cu meniul oprit, Liderii sunt exact ca înainte. Verificarea SMART rămâne în „Obiective · SMART” până la B4. Locul
  rândului (`order`) și notițele (`notes`) se păstrează în plan.js (testat). `deskDoc`, `pdSide`, `pdBindInput`, `pdCal`
  în planning.html. Verificat în browser pe hub-ul de probă (scris, @, /, Enter, mutat, panou, Tablă, Calendar, oprit).

## 2026-12-17 · Zona bisericii B2 · „Azi” pe calculator (în meniul nou, oprit; nepublicat)
- **Înainte:** în meniul nou, „Azi” deschidea doar Serviciile cu lista „Ce cere atenție”. Ce era de făcut, deciziile
  deschise și planul anului erau fiecare în fila lor.
- **Acum:** „Azi” e o pagină a ei, cu patru carduri:
  - **Serviciul care urmează:** câți au confirmat, cine n-a răspuns (cu „Amintește” pe WhatsApp), locurile libere (cu
    „Completează”) și „Deschide programul”.
  - **De făcut săptămâna asta:** sarcinile întârziate sau cu termen în 7 zile. ✓ le bifează, iar un clic deschide sarcina.
  - **Ce cere atenție:** aceleași rânduri ca „Azi” de pe telefon, fiecare cu domeniul din care vine (Închinare / Oameni).
  - **Unde suntem în plan:** perioada de acum („ziua 108 din 153”), câte obiective sunt atinse, cele încă deschise și
    deciziile încă deschise din întâlniri (un clic duce la Întâlniri).
  Fiecare rând duce la casa lui; nimic nu e copiat. Pagina există doar în meniul nou: oprit, totul e ca înainte. Dacă
  meniul se oprește cât ești pe Azi, se deschid Serviciile. `todayOf()` și `domain` pe `findings()` în plan.js (testate în
  profile.test.js); `renderAzi`, `drawFinds`, `openSvc` în planning.html. Verificat în browser pe hub-ul de probă
  (calculator și telefon, pornit și oprit).

## 2026-12-17 · Zona bisericii B1 · Meniul pe domenii și în Reverb online; comutatorul mutat în „Cum lucrăm noi” (oprit; nepublicat)
- **Înainte:** meniul pe domenii era doar în Planificarea de pe calculator, pornit din ⚙ Setări → Aspect și funcții (o setare
  ținută doar pe calculatorul bisericii, pe care telefoanele n-o vedeau). Reverb online avea doar bara Planificare · Proiecție ·
  Muzică · Azi (· Oameni).
- **Acum:** comutatorul e în Planificare → Lideri → Cum lucrăm noi → „Funcții noi” → „Meniul nou, pe domenii” (doar
  coordonatorul). Stă în profilul bisericii (`profile.on`, `FEATURES` în plan.js), deci pornește deodată pe calculator și pe
  toate telefoanele. Oprit implicit. În Reverb online, pornit: bara (jos pe telefon, în stânga pe laptop) devine Azi (doar
  liderii) · Închinare (Servicii, Calendarul lunii doar pentru lideri, Cântări) · Oameni (doar coordonatorul: voluntarii și
  linkurile) · Proiecție · Muzică (Repetiții, Studio). Evenimente și Plan nu apar încă acolo, fiindcă n-au nimic pe telefon.
  Biblioteca de cântări s-a mutat la Închinare · Cântări (nu mai e și sub Muzică), iar butonul „Oameni” din Azi se ascunde,
  fiindcă Oameni are locul lui. Un rând la prima deschidere spune unde s-au mutat. Oprit = bara veche, exact ca înainte.
  `dtabsDraw` / `dGo` în apps/web/index.html, peste aceleași `tabTo` / `seg`. Verificat în browser cu Supabase fals
  (telefon 375px și laptop, pornit și oprit) și în hub (bifa salvată pornește și oprește meniul).

## 2026-12-17 · Zona bisericii B1 · Meniul Planificării pe domenii (oprit; nepublicat până pe 21 dec.)
- **Înainte:** Planificarea avea doar filele de sus: Servicii, Grilă lunară, Echipe, Cântări, Invitați, Lideri.
- **Acum:** neschimbat pentru toți, până când biserica pornește ⚙ Setări → Aspect și funcții → „Meniul nou al Planificării”.
  Pornit: în stânga, Azi · Închinare (Servicii, Calendarul lunii, Cântări) · Oameni (Departamente și echipe, Voluntari) ·
  Evenimente (Evenimente, Invitați) · Plan (Viziune, Planul, Întâlniri, Unelte de analiză), peste aceleași ecrane; filele de sus
  se ascund. Pe telefon (pagina Planificare din hub, deci și în m.html) e o bară jos cu Azi + cele patru domenii și locurile
  domeniului deschis deasupra. Un rând la prima deschidere spune „Filele de sus s-au mutat aici”. Azi deschide deocamdată
  Serviciile cu „Ce cere atenție” (pagina Azi vine la B2). Oprit = filele vechi, exact ca înainte. `brand.on` (`/api/brand`,
  doar `meniu`), `html.on-meniu` (glass.js), `DNAV` / `dnavDraw` / `dnavGo` în planning.html. Reverb online încă nu.

## 2026-12-17 · Asistentul trece oameni noi în lista de invitați, din voce sau din poza unui cartonaș
- **Înainte:** un om nou intra în Invitați doar scris de mână în formular sau dintr-o listă adusă ca fișier.
- **Acum:** liderul îi spune asistentului din Planificare numele (cu voce tare sau scris) ori îi dă poza unui cartonaș completat;
  asistentul arată lista citită („Trec 3 oameni… Verifică numele și numerele”) și o salvează doar după „da”. Nu ghicește: ce nu
  se citește rămâne gol. Merge doar cu PIN-ul de lider, pe rețeaua bisericii; același om nu se dublează. Formularul și „Adu o
  listă” merg ca înainte. Unealta `add_guests` + `DANGER.add_guests` în `src/ai.js`, `addGuests` în `/api/ai/chat`
  (`src/server.js`), test în `test/ai.test.js`. **Neîncercat cu un cartonaș adevărat și cu modelul local.**

## 2026-12-17 · reverb-plan pusă din nou și reverb-cal pusă pe Supabase (cu „da”-ul proprietarului)
- **Înainte:** `reverb-plan` online era cea din 16 dec. (fără operațiile noi: automatizări, sesiuni, fișe, scrierea sigură fără
  internet); `reverb-cal` nu era online, deci linkul de calendar mergea doar acasă, din rețeaua bisericii.
- **Acum:** `reverb-plan` v3 are aceleași reguli ca calculatorul bisericii. O folosesc doar telefoanele cu `?planFn=1`; ceilalți
  lideri salvează ca înainte (regulile de pe `plans` NU s-au schimbat). `reverb-cal` v1 răspunde la linkul de calendar și doar
  citește. Probat: link greșit → „Linkul de calendar nu mai e valabil.” (404); `reverb-plan` fără cont → „Intră întâi în
  Reverb online.” (401). Linkurile de calendar merg online după ce calculatorul trimite amprentele (`calHash`).
- La prima punere (v2) a plecat din greșeală fără fișierul cu regulile; a fost înlocuită în câteva minute cu v3. Nu o folosea
  niciun telefon.

## 2026-12-17 · Un cod scurt leagă calculatorul unui coordonator (în loc de cheia lungă)
- **Înainte:** un calculator se lega de biserică doar cu cheia lungă, copiată din Reverb online și lipită în ⚙ Setări → Reverb
  online.
- **Acum:** pe un calculator deja legat, ⚙ Setări → Reverb online → bifa „Fă un cod pentru calculatorul altui coordonator”
  arată un cod de 8 semne (de ex. ABCD-2345), bun 30 de minute, o singură dată. Coordonatorul îl scrie pe calculatorul lui, în
  același loc, și primește o cheie a lui, pe care n-o vede nimeni. Cheia lungă merge ca înainte. Codul stă doar ca amprentă
  (`hub_codes`); codurile greșite sunt numărate (30 în zece minute → pauză). `makeCode` / `useCode` în `src/reverb-sync.js`,
  `/api/reverb` în `src/server.js`, `openReverb` în control.html, funcția `reverb-code` și migrarea
  `20261217090000_reverb_hub_codes.sql` (amândouă puse). **Neîncercat cu două calculatoare adevărate.**
- Verificat în baza de date (17 dec.): zona liderilor a urcat cu adevărat de pe Mac mini la Betleem (`church_lead`, versiunea 2).
  La Betleem e legat un singur calculator; la Râul Vieții, niciunul.

## 2026-12-17 · Planificare Next Level, etapa 12b · Vizitator nou → sarcină la lideri
- **Înainte:** după un program cu vizitatori noi, nimeni nu primea o sarcină să-i sune; trebuia să-ți amintești singur.
- **Acum:** a patra automatizare din ⚡ Automatizări (oprită din fabrică). Pagina numără, din Evenimente și invitați, câți
  vizitatori noi au venit la fiecare program din ultimele două săptămâni și propune o sarcină: „Sunați cei N vizitatori noi de la
  X”, cu termen peste 3 zile. **Fără nume în sarcină:** datele invitaților rămân doar pe calculatorul bisericii, cum au fost
  mereu; în plan (care ajunge și online) intră doar numărul. `newVisitorCounts` în `public/guests-core.js`, al treilea argument
  al `automationProposals`; testat în `test/automations.test.js`. Publicat în 2026.12.17.11.
## 2026-12-17 · 2026.12.17.7 · Lideri: „📽 Prezintă” pe proiector · Reverb online: „Vezi slide-urile”
- **Înainte:** zona Lideri se vedea doar ca ecran de lucru, cu toate listele și butoanele; nu aveai ce pune pe un proiector la
  un retreat. În Reverb online → Proiecție erau „Mută slide-urile” și „Acorduri live”.
- **Acum:** în Lideri, butonul „📽 Prezintă” (dreapta filelor) te lasă să bifezi zonele (Viziunea, Planul pe ani, Obiectivele
  perioadei, SWOT, Activitățile pe stări, Cifrele) și le arată pe tot ecranul, câte una, cu litere mari; săgeți sau clic, Esc
  ca să ieși. Numele celor care răspund apar doar dacă bifezi; invitații și telefoanele niciodată. Se desenează în aceeași
  fereastră, din ce vede deja liderul: nimic nou deschis în rețea. Urmează singur ce se scrie între timp. `presentPick`,
  `presentSlides`, `presentDraw` în planning.html. Văzut în browser la 1600×900.
  În Reverb online → Proiecție e și „Vezi slide-urile” (`goSee` → `/live.html`, doar privit), urcat pe app.reverbw.com.

## 2026-12-17 · Planificare Next Level, etapa 12 · Automatizări pornite de lider
- **Înainte:** remindere, mulțumiri și sarcinile din decizii se făceau doar de mână; nimic nu le propunea.
- **Acum:** în Lideri e fila **⚡ Automatizări**, cu trei comutatoare, toate oprite din fabrică, fiecare cu o propoziție
  despre ce face și când: reminder pentru cine n-a confirmat (cu 3 zile înainte), mulțumire după program (în cele două zile
  de după), deciziile întâlnirii devin sarcini. Ele doar **propun**; liderul aprobă sau spune „nu acum”. Nimic nu pleacă singur:
  reminderul deschide WhatsApp om cu om, iar tu apeși Trimite. Fiecare propunere are o cheie unică, deci nu vine înapoi și nu
  se aprobă de două ori. Ce aprobi apare în istoric cu numele automatizării. Le pornește doar un lider al întregii biserici.
  `AUTOMATIONS`, `automationProposals`, operațiile `setAutomation` și `autoDone` în `src/plan.js`; testat în
  `test/automations.test.js`. Rămâne: „vizitator nou → sarcină” (lista de invitați stă în contacte.json, nu în plan) și rularea
  pe server prin `reverb-notify` pentru Reverb online. Publicat în 2026.12.17.8.
## 2026-12-17 · Planificare Next Level, etapa 11 · Lumini pe telefon, doar în biserică (publicat în 2026.12.17.9, cu „da”-ul proprietarului)
- **Înainte:** pe telefon (m.html) erau Planificare, Proiectez, MD&TRACK și Asistentul, dar nu luminile. Comenzile de lumini și
  de track-uri treceau și prin ușa de internet, dacă cineva avea PIN-ul.
- **Acum:** fila **Lumini** pe telefon: scenele DMX și cele de pupitru ca butoane mari, cea aprinsă marcată, plus „↺ Automat”.
  Fără Blackout pe telefon (rămâne la pupitru și pe calculator; nota 126 tot nu intră în nicio scenă). Ce aprinde sau pornește
  ceva acum (scene, Blackout, Master, canale, MD) se primește doar din rețeaua bisericii, niciodată prin ușa de internet;
  editarea scenelor de acasă merge ca înainte. `churchOnly` în `src/zones.js`, testat în `test/churchonly.test.js`.
## 2026-12-17 · Planificare Next Level, etapa 6c · Pașii obiectivului, drumul uceniciei, echipa de conducere
- **Înainte:** pașii unui obiectiv se scriau separat, ca sarcini, și trebuiau legați de mână. Etapele uceniciei se puteau lega
  de un obiectiv doar dacă biserica importase planul anului și nu se vedea ce etapă nu are nimic planificat. La departament
  era scris doar numele liderului, fără cine îl poate înlocui sau pe cine formează.
- **Acum:** în Lideri → Obiective · SMART, sus stă **Drumul uceniciei**: fiecare etapă (din planul anului sau din Cum lucrăm
  noi) cu câte obiective deschise și pași o slujesc; cea fără nimic apare cu „nimic planificat”. Pe fiecare obiectiv alegi
  etapele cu un clic și scrii **pașii** direct sub el: fiecare pas e o sarcină (cu omul, departamentul și ținta obiectivului),
  bifată tot acolo. La departament (Echipe → ✎) e **Echipa de conducere**: rolul, cine îl poartă, cine îl poate înlocui, pe
  cine formează; se vede pe pagina departamentului. „👀 Ce văd” spune ce etapă nu are nimic planificat și ce rol nu are
  înlocuitor. `stagesOf`, `discipleRoute`, `leadGaps` în `public/analyze-core.js`; `department.team` în `src/plan.js`. Publicat în 2026.12.17.6.
## 2026-12-17 · Reverb online → Proiecție: buton „Acorduri live” (pe app.reverbw.com, fără actualizare de aplicație)
- **Înainte:** fila Proiecție din Reverb online avea un singur buton, „Mută slide-urile”. La acordurile live se ajungea doar prin
  codul QR din Telefoane.
- **Acum:** sub el e și „Acorduri live”, care deschide pe Wi-Fi-ul bisericii pagina de acorduri a calculatorului
  (`/live.html?v=chords`). „Mută slide-urile” a rămas la locul lui. `goChords` în `apps/web/index.html`.

## 2026-12-17 · Planificare Next Level, etapa 7b · Telefonul: scrierea sigură, fără internet, intrarea pe departament
- **Înainte:** când telefonul muta sau scotea un moment din program, trimitea toată lista de momente așa cum o avea el; ce se
  pusese între timp pe Mac (o lumină, textul unui slide, un moment nou) se pierdea. La fel, un loc din echipă ales pe telefon
  putea călca peste alegerea făcută între timp de alt lider. Fără internet, schimbarea nu se salva deloc („Fără internet:
  nesalvat”), iar dacă pagina se reîncărca fără semnal, programul apărea gol. Liderul unui departament vedea în „Azi” toate
  avertizările bisericii.
- **Acum:** telefonul trimite și ce a văzut, iar pe copia cea nouă intră doar schimbarea lui: momentele mutate, scoase sau
  adăugate de el și câmpurile atinse de el; ce a pus altcineva între timp rămâne. Dacă un loc din echipă a fost schimbat între
  timp de altcineva, schimbarea nu-l suprascrie: apare „Locul a fost schimbat între timp de altcineva”. Fără internet, schimbarea
  se vede pe loc, rămâne pe telefon („O schimbare așteaptă internetul · rămân pe telefon”, cu „Trimite acum”) și pleacă singură,
  în ordine, când revine internetul; ce nu mai poate intra se spune într-un rând. Fără semnal se vede ultima copie de pe telefon,
  nu un program gol, iar codul paginii se păstrează ca aplicația să pornească și fără semnal. Liderul unui departament are sus în
  „Azi” cardul departamentului lui (următoarele programe cu locuri libere sau neconfirmate, sarcini, posturi fără înlocuitor,
  „Completează echipa”) și doar avertizările despre el. `rebaseItems` + `setItems {base}` + `assign {was}` în `src/plan.js`;
  în `apps/web/index.html`: `withSeen`, coada `rv.queue.<biserică>`, `flush`, `rv.doc.<biserică>`; `sw.js` păstrează codul. Publicat pe app.reverbw.com și în hub 2026.12.17.5.
## 2026-12-17 · Planificare Next Level, etapa 4b · Pagina departamentului și fișierele la sarcini
- **Înainte:** ce avea de făcut liderul unui departament era împrăștiat: locurile goale în Servicii, sarcinile în lista tuturor
  (cu filtru), deciziile în întâlniri, obiectivele pe masa de lucru, materialele și oamenii noi în Echipe. La o sarcină nu se
  putea pune un fișier sau un link.
- **Acum:** în Lideri, fila **🏠 Departamentul** strânge totul pe o pagină: scopul și oamenii departamentului, următoarele
  programe pe 3 săptămâni (ce locuri lipsesc, câți n-au confirmat), posturile fără înlocuitor, sarcinile (întârziate primele,
  bifezi pe loc, adaugi una nouă), deciziile încă deschise (✓ făcută), obiectivele cu bara lor, oamenii în formare, materialele
  și fișa lunii trecute. Departamentul ales rămâne ținut minte pe calculatorul acela, așa că liderul intră direct în al lui. La
  fiecare sarcină (fereastra „…”) pui **📎 linkuri și fișiere**; fișierele rămân pe calculatorul bisericii (`data/sarcini/`),
  nu pleacă pe internet. Când o sarcină care se repetă se scrie din nou, fișierele rămân la cea veche. `deptPage`, op-ul
  `taskFile` în `src/plan.js`; `/api/plan/task-file` în server. Publicat în 2026.12.17.4.
## 2026-12-17 · Planificare Next Level, etapa 9b · Parcursul de integrare al unui om nou
- **Înainte:** liderul putea da materiale unui om nou și vedea dacă le-a parcurs, dar drumul lui spre echipă (ales, testat,
  întâlnirea cu liderul, repetiții, slujit alături de un mentor, echipat, confirmat) se ținea doar în cap sau pe hârtie.
- **Acum:** în Planificare → Echipe, fiecare departament are **🌱** (cu numărul oamenilor în formare). Acolo pornești un parcurs
  pentru un om: pașii vin din șablonul „Parcurs de integrare” din Cum lucrăm noi, alegi un mentor din echipă și, dacă vrei, îi
  dai dintr-odată materialele departamentului. Bifezi pașii pe măsură ce se fac (cu data), scrii o notă, iar când tu hotărăști,
  apeși **✓ E integrat** (sau **⏸ Oprește**; se poate relua). Statisticile și fișa lunară arată câți au fost integrați și câți
  sunt în formare. „👀 Ce văd” spune când un om în formare stă pe loc de peste o lună, numărat pe departament, fără nume. Un om
  scos din echipă își ia și parcursul. Doar liderul departamentului (sau coordonatorul) îl urmărește. Modulul se oprește din Cum
  lucrăm noi („Integrarea oamenilor noi”). `startPath` / `savePath` / `pathStep` / `pathEnd` / `deletePath`, `pathInfo` în `src/plan.js`. Publicat în 2026.12.17.3.
## 2026-12-17 · Planificare Next Level, etapa 10b · Fișa lunară și trimestrială a departamentului
- **Înainte:** Statistici arăta cifrele fiecărui departament, dar liderul nu avea unde să scrie ce înseamnă ele: ce a mers, ce
  nu, de ce are nevoie, ce face luna viitoare.
- **Acum:** în Lideri → Statistici (Luna asta sau Trimestrul), fiecare departament are **📝 Completează fișa**. Întrebările vin din
  șablonul „Fișă de evaluare” din Cum lucrăm noi (dacă biserica are mai multe, alegi), iar cifrele perioadei vin singure și se
  păstrează cum erau în ziua salvării, cu ce era data trecută alături. Deasupra stă ce a scris departamentul data trecută, iar la
  „Pașii pentru luna următoare” se vede ce și-a propus atunci. Se poate completa și pentru luna (trimestrul) trecută. O fișă pe
  departament și perioadă; după salvare, butonul arată **📝 Fișa ✓**. O completează liderul departamentului (sau coordonatorul);
  circulă între calculatoarele coordonatorilor ca restul zonei liderilor, iar un calculator cu versiune veche nu le șterge.
  `saveReview` / `deleteReview`, `reviewPeriod`, `reviewOf` în `src/plan.js`. Fără scoruri pe oameni. Publicat în 2026.12.17.2.
## 2026-12-17 · Planificare Next Level, etapa 5 · Procesul-verbal formulat de asistent, la cerere
- **Înainte:** procesul-verbal se așeza doar din ce scria liderul, cu notițele așa cum fuseseră luate în grabă.
- **Acum:** în fereastra Proces-verbal, **✨ Formulează cu asistentul** rescrie doar **notițele** limpede, ca listă scurtă. Agenda,
  deciziile și sarcinile rămân exact cum le-ai scris, deci asistentul nu poate pierde sau inventa o decizie. Numele oamenilor
  nu pleacă la asistent: le vede ca „Persoana 1, 2…” și se pun la loc în răspuns. **↩ Textul meu** aduce înapoi varianta ta.
  Nu se salvează nimic singur. `minutesParts`, `maskNames`, `MINUTES_SYSTEM` în `src/plan.js`; `POST /api/plan/minutes-ai`. Publicat în 2026.12.17.2.
## 2026-12-17 · Planificare Next Level, N8 pasul 5 · Sesiunea de lucru: „După sesiune”
- **Înainte:** după retreat, prioritățile pe 90 de zile nu mai apăreau nicăieri până la sesiunea următoare. Nimeni nu vedea dacă
  merg, nu exista o dată fixă pentru revedere, iar ce scriai în notițe trebuia rescris de mână în SWOT sau în probleme.
  O sarcină dată dintr-o problemă (pasul 4) putea fi dată și de liderul altui departament.
- **Acum:** pasul **5 · După sesiune**. **📅 Pune revederea la 90 de zile** face o sesiune nouă, „Revederea”, legată de cea de
  acum; data se poate muta. Toate sesiunile de lucru apar în calendarul liderilor (linkul de calendar), ca eveniment de o zi.
  La revedere, „Unde suntem” arată cum au mers prioritățile de atunci. **Scorul priorităților** stă și la întâlnirea liderilor,
  ca punct fix: 🟢 în grafic, 🟠 în urmă, 🔴 termen trecut, ⚪ încă nu e obiectiv; cifra de azi se scrie pe loc. Ce e în urmă trece
  cu „→ problemă” la „Ce rezolvăm acum”. **👀 Ce văd** (sus în lista de sesiuni și în pasul 5) arată punctele slabe din ce e scris:
  priorități în urmă, fără om sau fără acțiune săptămânală, probleme urgente fără răspuns, sarcini din sesiune întârziate,
  revederea care lipsește sau vine, calitatea cea mai slabă din termometru (mai ales de două ori la rând), punctele slabe care se
  repetă. Sunt reguli fixe, fără nume de oameni, roșu întâi. În notițe, textul selectat are butoane: **S W O T** (în SWOT),
  **Prioritate** sau **Problemă**. `issueTask` cere acum tot liderul departamentului sesiunii. Publicat în 2026.12.17.1.
## 2026-12-16 · 2026.12.16.6 · Zona liderilor și invitații circulă între calculatoarele coordonatorilor
- **Înainte:** între calculatoarele legate la Reverb online circula doar programul (servicii, departamente, oameni). Viziunea,
  planul anului, obiectivele, sarcinile, întâlnirile, SWOT și lista de invitați rămâneau pe calculatorul pe care au fost scrise.
  Lista de invitați nu urca online deloc (hotărâre din 15 dec.).
- **Acum (hotărârea proprietarului, 16 dec.: „coordonatorii văd tot; nimeni altcineva”):** toate acestea circulă între
  calculatoarele legate cu cheia bisericii, în cel mult un minut (câteva secunde după o schimbare). Stau într-un tabel separat,
  `church_lead`, fără nicio regulă de acces pentru oameni: îl citește doar funcția `reverb-lead`, cu cheia unui calculator
  făcută de un coordonator. Nu ajung în linkurile personale și nici în pagina Reverb online. La prima întâlnire a două
  calculatoare, același plan sau aceeași listă aduse pe amândouă nu se dublează (`firstMeet`: același cod, același telefon).
  `syncLead`, `firstMeet` în `src/reverb-sync.js`; `lead` + `LEAD_KEYS` în `src/server.js`; `exportChurch` / `importChurch`
  în `src/contacts.js`; migrarea `20261216210000_reverb_church_lead.sql` (aplicată) și funcția `reverb-lead` (pusă).
  **Neîncercat între două calculatoare adevărate.** Limite: un calculator se leagă la o singură biserică; logoul nu circulă încă.
## 2026-12-16 · Planificare Next Level, N8 pasul 4 · Sesiunea de lucru: „Ce rezolvăm acum”
- **Înainte:** problemele găsite la un retreat rămâneau în notițe. Nu se vedea care e cea mai importantă, ce e urgent și dacă
  fiecare a primit un răspuns.
- **Acum:** pasul **4 · Ce rezolvăm acum** are lista de probleme. **Ordinea e importanța** (↑ ↓), iar 🔥 marchează ce e urgent în
  următoarele 30 de zile; urgențele încă deschise stau sus, într-o casetă separată. Fiecare problemă se închide într-unul din trei
  feluri: **✍ Hotărâre** (scrisă), **👤 Sarcină** (cine și până când, apare în Sarcini, legată de sesiune) sau **Nu acum** (pusă
  deoparte); oricare se poate redeschide. Propunerile vin din punctele slabe și amenințările din SWOT, din „ce nu merge” și
  „ce e confuz”, din sarcinile întârziate și din deciziile încă deschise. Sarcinile date de aici apar la sesiunea următoare, în
  „Unde suntem”: câte s-au făcut din ce s-a hotărât. Toți cei patru pași ai sesiunii sunt acum gata. Nepublicat.

## 2026-12-16 · Planificare Next Level, N8 pasul 3 · Sesiunea de lucru: „Încotro”
- **Înainte:** după o analiză, direcția rămânea în notițe. Obiectivele se scriau separat, de mână, și nu se vedea din ce sesiune au
  plecat. SMART verifica doar obiectivele deja salvate.
- **Acum:** pasul **3 · Încotro** are orizonturile: **visul** (5–20 de ani, cu viziunea din plan alături), **cel mult 4 accente pe 3
  ani**, **un singur lucru, cel mai important, anul acesta** și **cel mult 3 priorități pe 90 de zile**. La fiecare prioritate scrii
  ținta, ce faceți săptămânal, cine răspunde, până când și etapa uceniciei. Literele **S M A R T se aprind pe loc** în timp ce scrii,
  iar fiecare literă roșie spune ce lipsește. Candidații ⭐ din SWOT apar dedesubt și devin priorități cu ＋. **🎯 Fă obiectiv în
  plan** pune prioritatea în Obiective cu tot ce ai scris (departamentul sesiunii, perioada de acum, starea „planificat”), legată de
  sesiune. Pagina nu se schimbă sub mâna celui care scrie în aceste câmpuri. Nepublicat.

## 2026-12-16 · 2026.12.16.5 publicată: tot ce era „nepublicat” în Planificare de la 2026.12.16.4 încoace (3b, N6b 1–7, N8 1–2, 9a, 10a); proiecția, MD & Track și luminile neatinse

## 2026-12-16 · Planificare Next Level, N8 pasul 2 · Sesiunea de lucru: „Ce înseamnă” (SWOT-ul sesiunii)
- **Înainte:** exista un singur SWOT pentru toată biserica, rescris peste cel vechi, deci nu puteai vedea ce s-a schimbat de la un
  retreat la altul. Asistentul vedea doar planul, nu și ce spuseseră liderii.
- **Acum:** în sesiune, pasul **2 · Ce înseamnă** are SWOT-ul ei, păstrat cu data sesiunii. Sub fiecare literă apar propuneri:
  **din sesiune** („ce merge” → puncte tari; „ce nu merge”, „ce lipsește”, „ce e confuz” → puncte slabe; cea mai slabă și cea mai
  bună notă din termometru), **din cifre** (ca la SWOT-ul bisericii, doar pentru ținuta sesiunii) și, la cerere, **de la asistent**.
  Asistentul citește acum și ce au scris liderii în sesiune și notele din termometru, tot fără nume. Intră doar ce iei cu ＋.
  **Steaua ⭐** marchează rândurile care vreți să devină priorități la pasul 3. **Față de sesiunea trecută** (aceeași ținută):
  ce a rămas la fel (=), ce e nou (＋) și ce a dispărut (−). Un punct slab care rămâne la fel e semnul că trebuie să devină prioritate.
  Pașii 1 și 2 se pot deschide oricând; notițele și atașamentele stau la vedere în amândoi. Tot în sesiune, titlurile din notițe nu
  mai apar cu majuscule mici. Nepublicat.

## 2026-12-16 · Planificare Next Level, N8 pasul 1 · Sesiunea de lucru: „Unde suntem”
- **Înainte:** la retreat sau la o evaluare de departament nu exista un loc al lui: notițele erau doar la întâlniri, ca text simplu,
  fără fișiere atașate. Exista un singur SWOT pentru toată biserica și nicio privire peste perioada care a trecut.
- **Acum:** în masa de lucru a liderilor, fila **📒 Sesiuni de lucru**. O sesiune are titlu, fel (Retreat, Evaluare de departament,
  Revedere la 90 de zile, Bilanț după eveniment), dată și ținută (toată biserica sau un departament). Înăuntru:
  **notițele ca într-un document** (titluri, liste, îngroșat, linkuri), care se salvează singure în timp ce scrii, iar pagina nu
  se schimbă sub mâna celui care scrie. **Atașamentele** sunt linkuri sau fișiere de cel mult 25 MB, păstrate pe calculatorul
  bisericii în `data/sesiuni/`. **Unde suntem** se adună singur, de la sesiunea trecută a aceleiași ținute (altfel ultimele
  90 de zile): sarcini încheiate, noi și întârziate, întâlniri, decizii încă deschise, obiectivele prin SMART și cât s-a făcut din
  ce s-a hotărât data trecută, fără nume de oameni. **Cele patru întrebări** (ce merge, ce nu merge, ce lipsește, ce e confuz) se
  completează rând cu rând, de mai mulți lideri deodată. **Termometrul** are 8 calități; fiecare dă o notă de la 1 la 5, fără
  nume, iar cea mai slabă e marcată. Pașii 2–4 (SWOT-ul sesiunii, Încotro, Ce rezolvăm acum) vin în continuare. Nepublicat.
  De unde vin ideile: `docs/CERCETARE-PLANIFICARE.md`.

## 2026-12-16 · Planificare Next Level, N6b pașii 6 și 7 · SWOT cu propuneri de la asistent, grafice în timp
- **Înainte:** în SWOT apăreau doar rândurile scoase din cifrele planului; graficele arătau doar starea de azi.
- **Acum:** în SWOT, **✨ Propuneri de la asistent** cere asistentului (Ollama sau Claude, ca în Asistent) câte cel mult trei rânduri
  pe fiecare literă. Asistentul vede doar `planBrief`: viziunea, obiectivele și cifrele, fără nume de oameni. Rândurile apar
  ca propuneri cu eticheta „asistent” și intră în listă doar dacă un lider apasă ＋ (regula liderului); nu se salvează nimic singur.
  În **Grafice**: „sarcinile pe luni” (încheiate și începute, ultimele 6 luni) și „obiectivele cu țintă” în timp. Obiectivul își
  ține acum istoricul (`hist`: un punct pe zi când se schimbă „Am ajuns la”, ultimele 60), deci graficul se umple de acum înainte.
  Fără scoruri pe oameni. Ambele respectă filtrul pe departament. Nepublicat.

## 2026-12-16 · Planificare Next Level, N6b pasul 5 · calendarul la care te abonezi o dată
- **Înainte:** în calendar intra doar câte un eveniment, descărcat de mână, și nu se mai schimba după aceea.
- **Acum:** pe pagina personală, **📅 În calendarul tău → Pune-le în calendarul meu** face un link doar al omului. Apple (webcal)
  îl ține la zi singur, la fiecare oră: slujirile lui (nu și cele refuzate), întâlnirile liderilor (dacă e lider) și sarcinile lui
  cu termen. Titlurile nu conțin numele altor oameni. **Oprește-l** anulează doar calendarul, nu și linkul personal. Cheia stă după
  `?` (`/api/cal.ics?k=`), deci nu intră în jurnalul de acces. Pe hub merge pe Wi-Fi-ul bisericii, iar de acasă doar prin ușa
  publică, dacă e pornită. Google apare doar când ușa e pornită.
- Online: cheia nu pleacă de pe calculatorul bisericii; sincronizarea trimite doar amprenta ei (`calHash`, SHA-256). Funcția
  `reverb-cal` e scrisă, dar **nu e pusă pe Supabase** până nu o vede proprietarul.

## 2026-12-16 · Planificare Next Level, N6b pașii 1 și 2 · întâlnirea ca filă, sarcinile într-un singur loc
- **Înainte:** o întâlnire aleasă din stânga lua locul mesei de lucru; sarcinile apăreau de două ori (lista din dreapta și fila
  „Flux de lucru”); titlurile lungi erau tăiate, iar codul ACT stătea în titlu.
- **Acum:** întâlnirea se deschide ca filă **📝 Întâlnire · 22 dec** lângă Viziune, Obiective, SWOT și Grafice; are agenda,
  deciziile, **sarcinile născute din ea** (bifabile) și notițele. Panoul Sarcini are comutatorul **☰ Listă / ▦ Coloane**, cu aceleași
  filtre; în Coloane ocupă și mijlocul. Titlurile se văd întregi, codul ACT e mic, deasupra. Fila „Flux de lucru” a dispărut. Nepublicat.

## 2026-12-16 · Planificare Next Level, N6b pașii 3 și 4 · obiective pe departament, planul de lucrare, masa legată de „Cum lucrăm noi”
- **Înainte:** obiectivele erau ale întregii biserici; „cine răspunde” era o listă cu toți oamenii; masa de lucru arăta mereu
  toate filele; rubricile ProLider ale planului de lucrare nu aveau unde să fie completate.
- **Acum:** un obiectiv poate ține de un departament (filtru pe departament în Obiective · SMART și în Grafice); liderul unui
  departament schimbă doar obiectivele lui, cele ale bisericii rămân ale tuturor liderilor. „Cine răspunde” arată întâi liderii,
  apoi oamenii departamentului, sub numele rolurilor din „Cum lucrăm noi”. Fiecare obiectiv are **📋 Plan de lucrare**, cu rubricile
  șablonului „Plan de lucrare” (scop, strategie, metode, activități, evaluare; viziunea vine din „Cum lucrăm noi”). Un modul oprit
  ascunde fila lui (Obiective → Obiective și SWOT, Sarcini → Flux, Statistici → Grafice). Nepublicat.

## 2026-12-16 · Planificare Next Level, etapa 3b · „Cum lucrăm noi” și șabloanele bisericii
- **Înainte:** Reverb presupunea singur cum arată o întâlnire (o agendă fixă) și nu știa nimic despre stilul de conducere,
  numele rolurilor sau etapele uceniciei bisericii.
- **Acum:** **Lideri → Cum lucrăm noi** (scris de coordonator): viziunea, misiunea și valorile (pornesc din planul anului),
  stilul de conducere (pastor cu comitet / echipă de lideri / departamente autonome), cum le spunem rolurilor, etapele uceniciei
  și ce module sunt pornite (Statistici și Materialele se ascund când sunt oprite). Dedesubt, **șabloanele**: plan de lucrare,
  agenda liderilor, agenda grupei de creștere, fișa lunară, formarea unui om în echipă. Pornesc din notițele ProLider și din
  „Formarea și consolidarea echipei de închinare” (doar rubricile; documentele rămân la biserică). Se schimbă, se copiază,
  se exportă și se importă de la altă biserică (fără nume de oameni). O întâlnire nouă își ia agenda din șablon.
- Am verificat ChurchApps B1 (B1Admin, Api) și ChurchCRM: toate sunt MIT. Am preluat ideea de roluri cu nume date de biserică
  și setări pe biserică; n-am preluat modelul lor de utilizatori și permisiuni (la noi e `mayDo`), prezența și donațiile.

## 2026-12-16 · Planificare Next Level, etapele 9a și 10a · Materialele departamentului și statistici din date
- **Înainte:** procedurile, tutorialele și listele echipei erau prin telefoane și grupuri; nu știai cine le-a parcurs.
  Cifrele unui departament (cât de plin e programul, oameni noi, posturi fără înlocuitor) nu erau nicăieri adunate.
- **Acum:**
  - **Echipe → 📚** la fiecare departament: materialele lui (document, procedură, tutorial, video, listă de verificare), cu link
    și notă. „Dă-l cuiva” îl dă unui om din departament; bifa arată că l-a parcurs. Un voluntar își poate bifa doar materialul lui;
    liderul unui departament schimbă doar materialele departamentului lui.
  - **Lideri → Statistici:** pe lună, trimestru sau an, pentru fiecare departament: programe, locuri ocupate, cât s-a confirmat,
    câți oameni au slujit, oameni noi, sarcini făcute, materiale parcurse și **posturile fără înlocuitor**. Doar din date;
    niciun scor și niciun clasament al oamenilor.
  - **Încă nu:** parcursul de integrare (etape, mentor) așteaptă șablonul bisericii din etapa 3b; fișa lunară scrisă de lider, la fel.

## 2026-12-16 · Planificare Next Level, etapa 7a · „Azi” pe telefon și semnul de salvare
- **Înainte:** pe telefon, liderul găsea ce are de rezolvat amestecat în pagina de Planificare. Când salva o schimbare, nu
  vedea dacă a plecat; fără internet, schimbarea se pierdea fără să știe.
- **Acum:** liderii au în bara de jos zona **Azi**: cel mult 7 lucruri din săptămâna asta, cele mai grabnice primele, fiecare
  cu un singur buton (Amintește, Completează, Scoate-l, Rămâne, Deschide). Dacă nu e nimic: „Nimic de rezolvat săptămâna asta”.
  **Oameni** s-a mutat în Azi (butonul „Oameni · linkurile echipei”), ca bara să rămână cu 4 zone. Sus apare starea salvării:
  „Se trimite…”, „Salvat ✓”, „Fără internet: nesalvat” sau „Nesalvat”, cu „Încearcă din nou”. Planificare, Proiecție și Muzică
  au rămas neschimbate. **Încă nu:** schimbările făcute fără internet nu se păstrează pe telefon până revine semnalul
  (le reîncerci cu butonul); liderul de departament nu intră încă direct pe departamentul lui.

## 2026-12-16 · Planificare Next Level, etapa 8c · Butoane care rezolvă direct din „Ce cere atenție”
- **Înainte:** lista „Ce cere atenție” spunea ce e greșit, dar trebuia să cauți singur programul și locul ca să repari.
- **Acum:** fiecare rând are butonul lui. **Scoate-l** (pus de două ori, lipsește, peste limită, cere să fie scos),
  **Rămâne** (cere să fie scos, dar rămâne confirmat), **Completează** (locuri libere: echipa se completează singură),
  **Amintește** (n-a răspuns: se deschide WhatsApp cu mesajul gata scris). Apăsarea pe rând deschide programul.
  Fiecare buton e o schimbare obișnuită: intră în Istoric și se poate anula. Nimic nu se face fără apăsarea liderului.

## 2026-12-16 · Planificare Next Level, etapa 5 · Întâlniri cu decizii și proces-verbal
- **Înainte:** o întâlnire avea titlu, dată, agendă și notițe. Ce s-a hotărât se pierdea în notițe, iar procesul-verbal se scria de mână.
- **Acum:** în **Lideri**, întâlnirea are departament, „Au participat” și **Decizii** (bifezi când s-au făcut). Deciziile
  neînchise **revin singure** în caseta galbenă de la întâlnirea următoare, cu „✓ Închide”. Butonul **📝 Proces-verbal** așază
  textul doar din ce ai scris (agenda bifată, decizii, sarcinile întâlnirii cu cine și până când, notițe), fără nimic inventat.
  Îl citești, apoi Copiază, WhatsApp sau PDF / Tipărește. Datele vechi rămân bune.
  **Încă nu:** varianta „formulează mai curgător” prin asistent, la cerere.

## 2026-12-16 · Planificare Next Level, etapa 4 · Spațiul departamentului și sarcini mai complete
- **Înainte:** un departament avea doar nume, culoare și posturi. O sarcină avea text, cine, termen și „gata”, fără departament,
  fără repetare, fără cine a preluat-o și fără comentarii.
- **Acum:** la **Echipe → Editează**, departamentul are **Spațiul departamentului**: scopul, liderul, responsabilii,
  subechipele, rolurile scrise și procedurile. În **Lideri → Sarcini**, butonul de la capătul rândului deschide sarcina:
  departamentul, „se repetă” (săptămânal / lunar: la bifare se scrie singură următoarea, cu data următoare), „am preluat” și
  comentariile. Filtrul de sus arată și sarcinile unui departament. Un singur sistem de sarcini: același. Datele vechi rămân bune,
  iar o pagină mai veche (sau telefonul) nu mai șterge câmpurile noi când salvează. Permisiuni: un lider de departament schimbă doar
  sarcinile departamentului lui; un voluntar își poate bifa, prelua și comenta doar sarcina lui.
  **Încă nu:** o pagină proprie pe care liderul o deschide direct pe departamentul lui; fișiere atașate la sarcini.

## 2026-12-16 · Planificare Next Level, etapa 2b · Serverul verifică schimbările din Reverb online (scris, oprit, nepus pe Supabase)
- **Înainte:** pe telefon, Reverb online citea tot planul, îl schimba în pagină și îl scria înapoi întreg. Orice lider putea
  rescrie și departamentul altuia; regula „cine are voie ce” (`mayDo`) era scrisă, dar nelegată.
- **Acum (doar în cod, oprit):** funcția Supabase `reverb-plan` primește doar operațiile („pune-l pe X la Sunet”), află cine
  e omul (rol, departamentele pe care le conduce), verifică fiecare operație cu `mayDo`, o aplică pe copia cea mai nouă și
  salvează doar dacă nu a salvat altcineva între timp (3 încercări). Un lider care încearcă alt departament primește motivul.
  Reverb online o folosește doar dacă e pornit `rv.planFn`; altfel drumul vechi rămâne neschimbat. **Pusă pe Supabase pe 16 dec.**
  după ce a văzut-o proprietarul; nicio regulă RLS nu s-a schimbat. Pornită doar pe telefonul deschis o dată cu `?planFn=1`.

## 2026-12-16 · Planificare Next Level, etapa 3 · Istoricul planificării, cu „Anulează”
- **Înainte:** nu se putea vedea cine a pus un om pe un post, cine a schimbat programul sau ce a făcut „Completează echipa” ori
  asistentul. Anularea ținea doar ultimii pași din Live, în memorie.
- **Acum:** fiecare schimbare din Planificare lasă o urmă: când, cine (liderul, asistentul, „Completează echipa”) și ce, în cuvinte.
  Butonul **„Istoric”** din capul programului arată pașii acelui program; în **Lideri**, „Istoricul planificării” îi arată pe toți.
  **„Anulează”** pune înapoi cum era, unde se poate: un loc din echipă, ce a pus „Completează echipa” (doar locurile puse de ea),
  titlul / data / ora de final, arhivarea, momentele programului și un program șters. Istoricul ține ultimii 2.000 de pași, stă
  doar pe calculatorul bisericii (nu urcă online) și îl văd doar liderii. Fără date personale în plus față de nume.
  **Încă nu:** pașii făcuți din Reverb online, de pe telefon, și răspunsurile voluntarilor de pe linkul personal nu intră în acest istoric.

## 2026-12-16 · Planificare Next Level, etapa 8b · ora de final a programului și „Ce cere atenție” pe telefon
- **Înainte:** programul arăta cât durează și la ce oră se termină, dar nu știa până la ce oră trebuie să se termine, deci nu putea
  spune că e prea lung. În Reverb online, cardul liderului nu arăta posturile goale de mai multe programe, omul care refuză des
  sau programul prea lung.
- **Acum:** lângă durata programului e câmpul **„până la”** (ora de final). Dacă programul trece de ea, durata se face roșie, iar la
  90 % portocalie (aceleași praguri ca ceasul din Live, `timeLevel`), și „Ce cere atenție” spune cu câte minute e peste. Pe
  telefon, cardul liderului are secțiunea **„Ce mai cere atenție”** cu aceleași rânduri ca pe calculator (`findings`).

## 2026-12-16 · Planificare Next Level, etapa 8a · „Ce cere atenție”: toate avertizările într-o listă (pe calculator)
- **Înainte:** avertizările stăteau împrăștiate: câte un triunghi pe fiecare serviciu, iar ca să afli cine n-a răspuns, cine cere
  să fie scos sau ce locuri sunt goale deschideai programele pe rând. Un post gol de săptămâni și omul care spune des „nu pot”
  nu apăreau nicăieri.
- **Acum:** în Planificare → Servicii, clopoțelul de lângă „＋ 8 duminici” deschide lista **„Ce cere atenție”**: cel mult 7
  rânduri, cel mai urgent primul (roșu, portocaliu, galben), fiecare cu motivul. Un clic pe rând deschide programul. Două
  constatări noi: posturile folosite de biserică și goale 3 programe la rând (un singur rând pentru toate) și omul care a spus
  „nu pot” de 3 ori în 8 săptămâni (doar informație, fără scor). Vine oprită; se pornește din clopoțel, pe fiecare calculator.
  Regula e `findings()` în `src/plan.js` (aceeași copie și în Reverb online), testată în `test/findings.test.js`.
  **Încă nu:** lista în Reverb online pe telefon, „programul e mai lung decât ora” (programul nu are încă o durată planificată)
  și butonul care rezolvă direct fiecare rând.
## 2026-12-16 · Ghidul rămâne curat la transpunere când pachetul are și track-uri separate (MD & Track)
- **Înainte:** o cântare care folosea doar mixul „Instrumental + Guide + Click” se transpunea cu tot cu ghidul și
  click-ul din mix: ghidul se decala și suna metalic („O, cine este-acest Copil”, la fel „S-a născut Mesia”, „WHY GOD?”,
  „Lumina lumii (Reprise)”). Pachetul avea și track-uri separate, dar trebuiau puse de mână.
- **Acum:**
  - **La import** (un folder de track-uri legat sau fișiere adăugate cu ＋ Track-uri): dacă pachetul are și track-uri
    separate cu instrumente, mixul cu ghid intră pe mut și se aud cele separate. Un mix pe care l-ai pornit tu rămâne
    cum l-ai lăsat.
  - **La transpunere:** dacă se aude doar un mix cu ghid sau click în el, iar pachetul a lăsat track-uri separate în
    media (`trk-<cântare>-…`), apare un mesaj cu butonul „Folosește track-urile separate (ghidul rămâne curat)”. Un clic
    pune track-urile separate și trece mixul pe mut. Vocea și piesa „Original”, dacă sunt, intră tot pe mut. Fără
    track-uri separate, mesajul avertizează că ghidul din mix se va transpune și el. Mesajul apare o dată pe cântare și
    ton, după cel de la Auto.
  Reguli comune în `public/stem-pick.js`; teste: `test/stem-pick.test.js` și `test/hub.test.js` (track-urile separate
  ale unei cântări, nu ale uneia cu titlu mai lung care începe la fel).

## 2026-12-16 · MD&TRACK între calculatoare: un track scos nu mai revine, cântarea nu se mai rescrie în fiecare minut (R4)
- **Înainte:**
  - un track scos dintr-o cântare (de ex. mixul înlocuit cu 6 track-uri separate) revenea la următoarea sincronizare;
  - cântarea era rescrisă în fiecare minut, chiar fără nicio schimbare.

  Cauza: copia online vine din baza de date cu cheile în altă ordine, iar sincronizarea o lua drept „schimbată pe
  celălalt calculator”. Același lucru făcea ca aspectul (R2) să fie trimis din nou la fiecare rundă.
- **Acum:**
  - Copiile se compară după conținut, nu după ordinea cheilor.
  - Un track scos pe un calculator rămâne scos, chiar dacă celălalt calculator încă îl are sau i-a schimbat volumul.
  - O cântare fără copie comună (prima sincronizare, un calculator nou) nu mai face reuniunea a două liste vechi: câștigă
    toată copia schimbată ultima.
  - Ce vine de pe celălalt calculator nu mai schimbă ora cântării; ce n-a schimbat nimic nu se mai aplică și nu se mai
    trimite.

## 2026-12-12 · Auto: mesajul pentru cântările fără track de voce (doar text)
- **Înainte:** după Auto pe o cântare fără track de voce, mesajul spunea „slide-urile pornesc cu secțiunea”, deși ele
  erau deja împărțite pe măsuri în fiecare secțiune. **Acum:** mesajul spune ce se întâmplă de fapt: „slide-urile sunt
  împărțite pe măsuri în fiecare secțiune găsită”. Regulile de secțiuni din Click + Guide (6.7) au fost încercate și
  în Auto pe toate 13 cântările: n-au adus nimic și îl făceau mai lent, deci nu au intrat (tabelul e în
  `docs/PLAN.md`, A6).

## 2026-12-16 · (nepublicat) · Lideri: masa de lucru (Viziune · Obiective SMART · SWOT · Flux de lucru · Grafice și de făcut)
- **Înainte:** obiectivele erau o listă îngustă în stânga, activitățile o listă lungă în dreapta, fără SMART, fără SWOT, fără flux.
- **Acum:** mijlocul din Lideri are cinci file. *Obiective · SMART*: fiecare obiectiv cu cele cinci litere (verde = trece), ce îi
  lipsește, cine răspunde și până când (`owner`, `due` pe obiectiv). *SWOT*: patru liste scrise de lideri (`saveSwot`); rândurile
  „din cifre” sunt doar propuse și intră numai cu ＋ (regula liderului). *Flux de lucru*: activitățile pe coloane Propunere →
  Planificat → În curs → De confirmat → Realizat, mutate cu săgeți sau trase. *Grafice și de făcut*: cifrele anului, activitățile
  pe perioade, SMART pe obiective, ce e de făcut în 30 de zile. Listele din stânga și din dreapta au rămas cum erau.
  `public/analyze-core.js` (reguli, fără AI), `deskGoals/deskSwot/deskFlow/deskCharts` în planning.html, test `test/analyze.test.js`.
  Funcția Supabase `reverb-plan` nu e repusă cu `saveSwot`. Văzut în browser cu planul Râul Vieții; nepublicat.

## 2026-12-16 · 2026.12.16.4 · Scenele de lumini vechi pot fi scoase printr-un fișier adus (publicat din ramura `rel-lumini`)
- **Înainte:** o scenă de lumini se ștergea doar una câte una, din Lumini (clic dreapta → Șterge scena), definitiv.
- **Acum:** un fișier adus (`lightScenesOff: [id]`) scoate mai multe deodată. Rămân la coș (`lights.bin`) și se aduc înapoi cu
  `lightScenesBack`. O scenă folosită de programul de pe ecrane sau de serviciul din fișier e refuzată, ca să nu dispară o
  lumină în direct. Ștergerea de mână merge ca înainte. `src/adu.js`, test în `test/adu.test.js`.
  Versiunea 2026.12.16.4 e construită din ramura `rel-lumini` (2026.12.16.3 + această schimbare), fără etapele Next Level
  de pe master, care rămân nepublicate până după concert.

## 2026-12-16 · (nepublicat) · Lideri: pagina „Viziunea și planul” în mijloc
- **Înainte:** în Lideri, viziunea era un rând în bara de sus, planul un card mic în stânga, iar mijlocul rămânea gol („Alege sau
  adaugă o întâlnire”) până deschideai o întâlnire. Apăsarea pe card deschidea planul într-o fereastră.
- **Acum:** când biserica are un plan, mijlocul arată viziunea mare, misiunea, valorile, drumul uceniciei, anii planului (apa care
  crește, „aici suntem”), perioada de acum și obiectivele ei. Apăsarea pe card aduce pagina aceasta; fereastra cu tot planul e la
  butonul de jos. O întâlnire din următoarele două zile se deschide singură, ca înainte; orice întâlnire apăsată se deschide ca
  înainte. `renderVision` și `leadView` în planning.html. Văzut în browser pe ecran mare și la lățime de telefon.

## 2026-12-16 · 2026.12.16.3 · Planul anului poate fi adus și ca fișier în folderul „adu”
- **Înainte:** planul anului intra doar din Planificare → Lideri → „Importă planul anului”, cu fișierul ales de mână.
- **Acum:** merge și un fișier `adu/*.plan-an` (`{ v, church, vision, logo, data }`): Reverb îl pune la biserica cu acel nume (o
  face acum dacă lipsește), fără să schimbe biserica deschisă pe ecrane, și îl mută în `adu/facut`. Butonul merge ca înainte.
  `bringYearPlans`, `putYearPlan`, `churchByName` în `src/server.js`. Încercat într-un hub de probă.

## 2026-12-16 · 2026.12.16.2 · Planul anului citește și planul pe mai mulți ani (2026–2030)
- **Înainte:** „Importă planul anului” (Planificare → Lideri) înțelegea doar documentul pe un singur an. Documentul nou al
  Bisericii Râul Vieții (biserica descrisă pe câmpuri, patru ani, 12 perioade) nu se putea importa.
- **Acum:** același buton citește ambele forme. Din planul pe mai mulți ani intră anii cu tema, apa și versetul lor, perioadele
  pe ani, obiectivele și activitățile (cu codurile lor: un import nou actualizează, nu dublează), ce măsurăm (indicatorii),
  instrumentele, momentele care se repetă anual și lista „De hotărât cu liderii”. Tema de pe card e a anului în care suntem
  („anul 1 din 4”). Lista de sarcini arată doar activitățile anului curent; cele din anii următori stau în plan (se văd cu
  filtrul „toate”). Documentul vechi merge ca înainte. `importYear` în `src/plan.js`, `showYear` în planning.html,
  test `test/plan-long.test.js`.

## 2026-12-16 · 2026.12.16.1 · Regula liderului: asistentul recomandă, liderul alege; aceleași reguli pe telefon și pe calculator
- **Înainte:** „pune trei cântări de laudă” făcea asistentul să aleagă singur cântările și să le pună în program (`pick_songs`).
  „Completează echipa” spus asistentului punea oamenii direct pe locuri.
- **Acum:** asistentul arată propunerile, fiecare cu motivul ei (de câte ori s-a cântat, când ultima dată), și nu pune nimic până
  nu alege liderul (`suggest_songs`; numele vechi doar recomandă și el). La echipă arată întâi cine ar veni pe ce loc și cere „da”
  (`proposeTeam` + `DANGER.fill_team`). Titlurile și oamenii numiți de lider se pun ca până acum. Butonul „Completează echipa” din
  pagină rămâne: îl apasă liderul.
- **Înainte:** Reverb online avea o copie veche a regulilor de planificare: când cineva edita momentele unui program de pe telefon,
  momentele pierdeau lumina, actul, indicațiile echipelor, textul pe slide și numărătoarea inversă.
- **Acum:** `apps/web/core/plan.js` e copia exactă a `src/plan.js`, păzită de un test. Neprobat încă pe Reverb online real.

## 2026-12-15 · 2026.12.15.3 · „Adu o listă” citește corect tabelele din Word
- **Înainte:** dintr-un tabel Word, două contacte de pe același rând deveneau unul, titlurile și capetele de tabel intrau ca
  oameni, iar vârsta scrisă după telefon („… (15 ani)”) era lipită la număr.
- **Acum:** fiecare celulă e un om; într-un tabel fără telefoane primul rând e „cine îl cunoaște”; titlurile și capetele de
  tabel sunt sărite; se caută întâi un număr românesc; parantezele trec la observații (`docxLines` în guests-core.js,
  `parseList` în contacts.js). Verificat pe fișierul real de la City Hope: 98 de oameni, 28 cu telefon.

## 2026-12-15 · 2026.12.15.2 · Invitați devine „Evenimente și invitați”: tot traseul unui om în jurul unui eveniment
- **Înainte (2026.12.15.1, nepublicată):** o listă de contacte, un mesaj și un grafic cu stări bifate de mână. Oamenii din
  echipe nu apăreau. Apăsarea pe 💬 marca omul „Invitat”. Invitațiile stăteau pe om (`inv`).
- **Acum:** șase zone pe evenimentul ales (un serviciu din Planificare): **Prezentare** (10 cifre, traseul, ultimele
  mișcări), **Pregătire** (alegerea oamenilor pe categorii / grupuri / istoric, șabloane cu {nume} {eveniment} {data} {ora}
  {loc} {link}), **Urmărire** (tabel cu filtre, sortare, selecție, acțiuni în masă, export, profil cu istoric),
  **Ziua evenimentului** (bifare rapidă, ora, însoțitori, persoană nouă), **Analiză** (rezultate, grafice, comparație între
  evenimente), **După eveniment** (lista de ținut legătura, făcută singură). Baza de date = oamenii din echipe (din plan,
  necopiați) + invitații. O evidență pe om și pe eveniment, cu istoric păstrat. 💬 înseamnă doar „Deschisă în WhatsApp”;
  „Trimisă” e doar după ce liderul confirmă. „Livrat” și „citit” nu se afișează: canalul nu le poate confirma.
  Datele vechi se mută singure. Fișiere: `src/contacts.js`, `public/guests-core.js`, `public/guests.js`, `public/guests.css`.

## 2026-12-15 · 2026.12.15.1 · Planificare → Invitați: contacte din afara echipelor, invitații pe WhatsApp și graficul lor
- **Înainte:** Reverb ținea doar oamenii din echipe. Contactele de la evenimente (City Hope) stăteau în fișiere Word.
- **Acum:** tab nou **Invitați** în Planificare (nimic altceva nu s-a mutat). „Adu o listă” (lipit sau fișier .docx/.txt/.csv),
  „＋ Om”, acordul fiecăruia (fără acord nu se poate trimite), mesaj cu {nume} pe evenimentul ales, 💬 deschide WhatsApp
  (liderul apasă Trimite), stări (Invitat / A deschis / Vine / Nu poate / A venit) și graficul: În listă → Cu acord →
  Invitați → Au deschis → Vin → Au venit. Ștergerea merge în Coș; „Șterge de tot” pentru cine cere (GDPR).
  Datele stau doar pe calculator, în `contacte.json` (0600), doar pentru lideri (`/api/contacts`, `src/contacts.js`);
  nu intră în plan, în stare sau online. „Au deschis” se bifează de mână până vine pagina de invitație cu numărare.

## 2026-12-14 · 2026.12.14.1 · Desfășurătorul live (Regie) pe telefon: indicațiile se văd, cod QR și link fix
- **Înainte:** vederea „Regie” de pe telefon arăta momentul de acum și ce urmează, dar indicațiile echipelor („urcă copiii”)
  NU apăreau în Live (starea trimitea în `cues` timpii slide-urilor cântării și le ascundea). Se ajungea la ea doar din
  tabul „Regie” al paginii de telefon.
- **Acum:** indicațiile ajung la telefoane (`teamCues` în stare, `live.html`). În 📱 Telefoane e un cod QR nou
  „Desfășurător live (Regie)”, fără PIN, și linkul fix **app.reverbw.com/regie**. Nimic altceva nu s-a mutat.

## 2026-12-13 · 2026.12.13.5 · Reverb nu mai poate porni BLACKOUT-ul pupitrului de lumini
- **Înainte:** dacă o scenă de lumini conținea nota MIDI 126, Reverb o trimitea, iar pupitrul (DMX Operator 192) intra în
  Blackout: nicio lumină nu mai mergea până apăsai BLACKOUT pe pupitru (s-a întâmplat la Crăciunul tinerilor).
- **Acum:** nota 126 nu mai pleacă niciodată din Reverb (`deskSafe` în `public/lights.js`), nici din scene, nici din
  „Încearcă”, nici din asistent. La salvare e scoasă din scenă și apare un mesaj. Butonul „Blackout” din Reverb rămâne
  scena „Stins” (o scenă obișnuită). Test: `test/desk-blackout.test.js`.

## 2026-12-13 · 2026.12.13.4 · Transpunere curată a track-urilor (MD & Track)
- **Înainte:** track-urile transpuse treceau printr-un pitch-shifter simplu și sunau artificial chiar la 1–2 semitonuri.
- **Acum:** fiecare track transpus trece prin Signalsmith Stretch (același motor curat ca în Reverb online; MIT). Se pornește
  doar când schimbi tonul; în tonul original nu rulează nimic în plus. Dacă nu poate porni, rămâne cel simplu.
  Click-ul și guide-ul rămân netranspuse, întârziate cu 0,12 s cât e transpunerea pornită, ca să stea pe timp cu trupa.
  Verificat: 220 Hz coborât cu 2 semitonuri iese 196 Hz, pe ambele motoare (`Multitrack`, `StemEngine`).

## 2026-12-13 · 2026.12.13.3 · Click-ul și guide-ul nu se mai transpun
- **Înainte:** când schimbai tonul în MD & Track, toate track-urile urcau / coborau, și click-ul, și guide-ul (vocea de
  ghidaj suna artificial).
- **Acum:** track-urile numite Click / Metronom / Guide / Ghid / Cues rămân mereu cum au fost înregistrate; restul se
  transpun ca înainte. Un mix întreg care conține și guide-ul („Instrumental + Guide", „Full mix") se transpune. Cât timp
  celelalte sunt transpuse, click-ul și guide-ul trec printr-o întârziere de 50 ms, ca să rămână pe timp cu trupa.
  Regula e în `public/music.js` (`noPitch`, `pitchRoute`) și are test (`test/nopitch.test.js`).

## 2026-12-13 · 2026.12.13.2 · Sus / Jos și la stilurile cu cuvinte animate
- **Înainte:** o cântare trecută de la un stil animat la unul simplu rămânea cu versurile animate pe ecran, peste cele
  simple (text dublat, unul la mijloc). **Acum:** versurile animate dispar când stilul nu mai e animat.
- **Caseta din editor:** versurile stau în caseta mutată de tine, cu sau fără efect; în casetă, Sus / Mijloc / Jos le
  așază sus, la mijloc sau jos (verificat pe 8 stiluri animate). Previzualizarea din editor arată la fel ca sala.
- **Nou în editorul de slide: 📏 Rigle** (lângă „▶ Vezi stilul”): mijlocul, treimile, marginile de 5 %, gradații din 10 în
  10 și cât e caseta de la fiecare margine. Cu riglele pornite, caseta se prinde singură de mijloc și de margini.
- **Verificare a zonei de afișare (13 dec):** **Înainte:** un rând foarte lung cu litere mari (sau stilul Neon) ieșea din
  ecran la stânga și la dreapta; versurile simple puse la mijloc / jos într-o casetă mică ieșeau deasupra casetei și erau
  tăiate; mesajul de jos acoperea versurile puse jos; o cântare lipsă din bibliotecă dădea eroare în Proiecție.
  **Acum:** literele se micșorează până încape tot (animat și simplu), versurile de jos urcă deasupra mesajului cât e
  afișat, iar o cântare lipsă nu mai dă eroare.
- **Asistentul (Înainte):** după o schimbare de aspect spunea „gata” chiar dacă pe ecran nu se vedea nimic (stil animat,
  cântarea cu setarea ei, ecran pe negru / siglă). **Acum:** verifică singur de ce nu s-ar vedea (negru, siglă, fără
  versuri, cântarea de pe ecran are setarea ei, schimbarea e pentru altă cântare decât cea de pe ecran), o spune omului și
  repară pasul care lipsește; „versurile sus la cântarea X” se pune doar la cântarea aceea.
- **Înainte:** cu un stil animat (editorial, clasic, cinema…) versurile stăteau mereu la mijloc, chiar dacă alegeai „Sus”
  sau „Jos” (ex. „Glorie” la colectă).
- **Acum:** „Sus” le pune sus, „Jos” jos, și la stilurile animate. „Mijloc” rămâne ca înainte.

## 2026-12-13 · 2026.12.13.1 · Cântările se leagă singure după nume · anunțurile într-un singur moment
- **Înainte:** un program făcut din altă bibliotecă (alt calculator, o listă scrisă de un asistent) aducea cântări cu „numere”
  pe care Mac-ul nu le avea: în program apărea „(cântare ștearsă)”; un fișier de program cu o astfel de cântare era refuzat.
- **Acum:** când programul intră în Live (sau vine printr-un fișier de program), o cântare necunoscută se leagă singură de
  cântarea din bibliotecă cu același nume (fără diacritice, fără ce e între paranteze, fără „Ministry:”), dacă e una singură.
- **Înainte (Reverb online, lista scrisă/spusă):** fiecare rând de sub „Anunțuri” devenea un moment separat.
  **Acum:** „Anunțuri – Ionuț” urmat de rânduri cu •, -, * sau 1. 2. 3. = UN moment „Anunțuri”, condus de Ionuț, cu lista
  înăuntru (rândurile mai la dreapta = detalii). Pe telefon și în PDF apar pe carduri.

## 2026-12-12 · 2026.12.12.6 · Transpunere și la cântările fără acorduri (MD & Track)
- **Înainte:** o cântare cu track-uri, dar fără acorduri în text (ex. „O, cine este-acest Copil?”), nu avea ton, iar
  − / + din MD & Track spunea „Cântarea nu are acorduri, deci nu are ton”.
- **Acum:** meniul Ton arată „Tonul?”: alegi o dată tonul în care sunt înregistrate track-urile (sau − / + te întreabă),
  iar de atunci cântarea are acel ton și se transpune normal; track-urile urcă / coboară cu diferența.

## 2026-12-12 · 2026.12.12.5 · Slide-uri puse de mână pe timp (MD & Track)
- **Înainte:** pe rândul „Slide-uri” de sub secțiuni puteai doar trage slide-urile puse de Auto; nu puteai adăuga unul nou
  într-un loc gol.
- **Acum:** dublu-clic sau clic dreapta pe un loc de pe rândul „Slide-uri”: ▢ slide gol aici, ⧉ slide-ul de dinainte încă o
  dată, sau oricare slide al cântării. Slide-ul intră în program după cel care cântă acolo; cele de după își păstrează
  timpii. Clic dreapta pe un slide: „Scoate slide-ul din program” (cu timpul lui). Undo din mesaj. Doar în acest program.

## 2026-12-12 · 2026.12.12.4 · Fundalurile video curg fără să o ia de la capăt
- **Înainte:** un fundal video care nu se termină cum începe (ex. clipurile „Diana” de 20 s) sărea la final înapoi la
  început: la fiecare 20 s imaginea „o lua de la capăt”, ca o tranziție.
- **Acum:** pe ecranul sălii, cu 1,6 s înainte de final pornește a doua copie de la început și se topește peste prima,
  deci imaginea curge continuu. Cele două copii merg împreună doar în acele 1,6 s. În previzualizări rămâne ca înainte.

## 2026-12-12 · 2026.12.12.3 · Versurile nu mai sar pe slide-ul vecin
- **Înainte:** când scurtai sau ștergeai rânduri pe un slide dintr-o parte mai lungă (de ex. un refren de 4 rânduri pe 2
  slide-uri), partea se tăia din nou în slide-uri și un vers de pe slide-ul următor urca pe slide-ul editat.
- **Acum:** slide-ul editat devine o parte a lui (aceeași etichetă), iar slide-urile de după rămân exact cum erau.

## 2026-12-12 · 2026.12.12.2 · Un slide golit rămâne slide gol
- **Înainte:** dacă ștergeai toate versurile de pe un slide (de ex. o copie făcută cu ⧉ Dublează) și apăsai Gata,
  apărea eroarea „Slide-ul nu poate fi gol”, iar slide-ul rămânea cu versurile vechi.
- **Acum:** slide-ul devine **gol** (doar fundalul), numai în acest program; cântarea din bibliotecă își păstrează
  versurile. Apare în listă chiar și cu „Goale” ascunse. Dacă scrii din nou ceva pe el, rămâne tot doar acolo.
  La fel pentru prezentările importate ca text.

## 2026-12-12 · 2026.12.12.1 · YouTube și ferestre (Kahoot) pe ecrane · linkul fix al telecomenzii
- **Nou (Proiecție → jos → Link):** ▶ lipești un link YouTube și devine un moment în program, cu poza clipului. Îl pornești,
  oprești și derulezi din playerul de sub slide-uri; sala îl arată cu sunet, scena fără sunet, pe același ceas. Cere internet;
  fără internet sala nu arată nimic stricat. 🪟 Sau alegi o fereastră deschisă pe Mac (Kahoot, Mentimeter, un site în Chrome):
  sala o vede live, iar operatorul dă clic în Chrome. Scena și previzualizarea arată doar numele ferestrei.
  Pe Mac, o singură dată: Setări → Confidențialitate și securitate → Înregistrare ecran → Betleem, apoi repornire.
- **Înainte:** codul „Telecomanda” din 📱 avea adresa Mac-ului din rețea; când routerul i-o schimba, iconițele vechi de pe
  telefoane nu mai mergeau. **Acum:** în plus, linkul **app.reverbw.com/telecomanda** (cu contul Reverb) duce mereu la adresa
  de acum. Apare și în fereastra 📱 Telefoane. Codul QR rămâne ca înainte.
- Online: pagina /telecomanda nu mai înlocuiește copia fără internet a aplicației (service worker-ul păstrează doar pagina ei).

## 2026-12-11 · 2026.12.11.14 · Player video adevărat + slide dublat editat singur
- **Înainte:** la un video pe ecran aveai doar ▶ / ⏸ / ⟲ și nu puteai derula. Pauza oprea doar sala; pe scenă filmul
  mergea mai departe (și se lua de la capăt singur).
- **Acum:** sub slide-uri e un player: ▶/⏸ (un singur buton), 10 s înapoi, 10 s înainte, ⏮ de la început, o bară pe care
  tragi ca să derulezi, timpul (0:12 / 3:40) și sunetul. Sala și scena merg pe același ceas: pornesc, se opresc și sar
  împreună. Dacă ai ales un video care nu e încă pe ecran, ▶ îl pune pe ecrane.
- **Înainte:** când editai textul unui slide care se cântă de mai multe ori (un refren, sau un slide ⧉ dublat), schimbarea
  apărea pe toate copiile, pentru că se scria în cântare.
- **Acum:** dacă partea aceea apare de mai multe ori în program, schimbarea rămâne doar pe slide-ul editat (cântarea din
  bibliotecă rămâne cum era). O parte care apare o singură dată se corectează în cântare, ca înainte.
- **Nou în Editor:** sus apare „În program se cântă: 1 Strofa 1 · 2 Refren · 3 Refren ×2…”, cu părțile dublate marcate și
  slide-urile editate doar la ele. Se actualizează singur când dublezi sau editezi.

## 2026-12-11 · 2026.12.11.13 · Fiecare slide al unei piese ține lumina piesei
- **Înainte:** scena unei piese pornea doar când intrai în piesă (sau la o secțiune cu scena ei). Dacă între timp cineva
  schimba lumina de mână, ea rămânea așa până la piesa următoare.
- **Acum:** la fiecare slide al unei piese, Reverb verifică ce lumină trebuie (scena slide-ului cel mai apropiat dinainte
  care are una, altfel scena piesei) și o trimite dacă nu e aceea. Dacă e deja cea bună, nu trimite nimic. La celelalte
  momente (Stingem, Intervenție…) rămâne ca înainte.
- „El va Domni” (Crăciunul tinerilor): fundalul mai luminos (întunecare 18 %, luminozitate 115 %).

## 2026-12-11 · 2026.12.11.12 · Editorul slide-ului pe tot ecranul, în 3 coloane, fără scroll
- **Înainte:** editorul slide-ului era o fereastră de 1180 px în care dădeai scroll în jos ca să ajungi la cuvinte, la
  „Stilul literelor” și la setările din dreapta.
- **Acum:** pe un ecran lat (de la 1280 px) editorul ocupă tot ecranul, în 3 coloane: previzualizarea · cuvintele și stilul
  literelor · setările. Rândurile sunt mai strânse. Pe Mac mini (1920×1080) totul se vede deodată; dacă o coloană tot nu
  încape (ecran mic), derulează doar ea, iar butoanele de jos rămân la locul lor. Pe un slide fără stil ✨ rămân 2 coloane.

## 2026-12-11 · 2026.12.11.11 · Luminile din bara de sus: 3 comutatoare · numărătoarea se oprește singură, „în X min Y s”
- **Înainte:** în bara de sus erau „Închide tot”, „Scenă”, „Sală”, „Scenă + Sală”, meniul „Program: toate / doar culori /
  oprite” și ▾ cu alte scene. Numărătoarea rămânea pe ecran când puneai alt moment (trebuia oprită din ⏱). În ⏱ erau
  doar 2/5/10/15/30 min sau ora.
- **Acum:** doar 3 comutatoare, roșu = închis: „Lumini program” (programul nu mai aprinde nimic singur), „Scena” (proiectoarele
  scenei se sting acum și programul nu le mai aprinde; culorile merg: „Auriu + scenă” devine „Auriu”), „Sala” (sala se stinge
  și rămâne stinsă). Fiecare scrie starea (pornite/OPRITE, deschisă/ÎNCHISĂ). Un dublu-clic pe alt moment oprește singur
  numărătoarea. În ⏱: „în __ min __ s” + Pornește (și cu Enter).
- Programul „Crăciunul tinerilor”: numărătoarea pornește cu sală + scenă + bare calde (Colinde), la 10 s rămâne doar scena.

## 2026-12-11 · 2026.12.11.10 · Biblioteca de fundaluri pe teme, cu previzualizare în buclă
- **Înainte:** fundalurile stăteau doar pe foldere (și, de azi, cu căutare după culoare și nume).
- **Acum:** în Fundaluri e un rând de teme găsite singure din nume, folder și culori: Crăciun, Cruce și Paște, Rugăciune și
  liniște, Laudă și bucurie, Lumină și raze, Cer și stele, Natură și apă, Abstract, Culori calde, Culori reci. Un clic arată
  fundalurile temei din toate folderele (se combină cu căutarea); încă un clic o scoate. Un film pornește în buclă cât ții
  mouse-ul pe el. Căutarea ⌕ și asistentul găsesc și după temă („fundal de Crăciun”). Folderele rămân cum erau.

## 2026-12-11 · 2026.12.11.9 · Ecrane LED / verticale / laterale cu fundalul lor · unelte de designer în editor · reparat: rândul lung se micșorează din nou
- **Înainte:** un ecran în plus folosea toată imaginea, drept, cu fundalul sălii. În editor, un strat se prindea doar de
  marginile și mijlocul ecranului. Din 2026.12.11.4 un rând prea lung într-un stil ✨ nu se mai micșora (ieșea din ecran).
- **Acum:** Ecrane → Alte ecrane → ✏️: „Fundalul lui”, „Ce parte din imagine folosește” (bandă sus/jos/mijloc, jumătate,
  pătrat sau zona ta în %) și „Rotit” (90°/180°); pe o bandă LED lată versurile cresc pe măsura ei. Toate oprite din
  oficiu. În editorul de straturi (slide și Props): „Aliniere pe ecran” (⇤ ↔ ⇥ ⤒ ↕ ⤓, pe toată lățimea/înălțimea),
  „▭ Zonă sigură” (5 % și 10 %), liniile roz te prind și de celelalte straturi și de marginea sigură, iar sub fiecare
  culoare e paleta: culoarea bisericii, culorile de pe slide, ultimele alese. Rândul lung se micșorează iar ca să încapă.

## 2026-12-11 · 2026.12.11.8 · Bandă jos animată (vorbitor, verset, anunț)
- **Înainte:** o bandă jos se făcea de mână, ca Prop, din straturi care apăreau toate odată și dispăreau cu o stingere.
- **Acum:** Props → „＋ Bandă jos”: alegi pentru ce (vorbitor, verset, anunț), scrii textele, alegi stilul (Elegant auriu,
  Modern alb, Bandă plină, Minimal, Sticlă) și după câte secunde se ascunde singură. Intră pe rând (bara, textul mare,
  textul mic) și iese cum a intrat. Straturile au trei mișcări noi (ștergere din stânga, bară care crește, urcă din linia
  lui) și „După (secunde)”. Props-urile tale de până acum arată și se mișcă la fel.

## 2026-12-11 · 2026.12.11.7 · Căutare adâncă peste tot + asistentul cunoaște toate meniurile
- **Înainte:** ⌕ (Ctrl/⌘+K) găsea comenzile din meniu după litere exacte, cântările, versurile și Biblia. Fundalurile nu se
  puteau căuta; asistentul cunoștea doar o listă scurtă de locuri.
- **Acum:** ⌕ înțelege un singur cuvânt, fără diacritice, cu sinonime (roșu = vișiniu = red), greșeli de scriere și
  terminații (fontul → font). Găsește în plus: harta aplicației (fiecare funcție, unde e, ce apeși; Enter o deschide și
  luminează butonul), fundalurile după nume, folder și CULOARE (culorile se măsoară singure, încet, din poze), Looks, scene
  de lumini. ⇧Enter face lucrul (fundalul pe ecran, Look-ul pus). În Fundaluri e o căsuță de căutare. Asistentul (Ollama sau
  Claude) are unealta find_anything, harta întreagă în instrucțiuni și reguli clare: caută înainte să spună „nu există”,
  apoi deschide locul și luminează butonul.

## 2026-12-11 · 2026.12.11.6 · Fundaluri: filtre, vignetă, efecte, verificarea contrastului · Teme gata făcute · caseta din editor
- **Înainte:** la fundal erau încețoșare, culori, luminozitate, contrast, nuanță, trecere lină. Looks țineau textul, scena,
  fundalul și Props. Din 10 dec. Sala nu mai ținea cont de caseta de text aleasă în editor (marginile o acopereau).
- **Acum:** Ecrane → Sală: „Filtru gata făcut” (cald, cinematic, rece, alb-negru, sepia, vis, două tonuri), „Vignetă”,
  „Efect peste fundal” (praf de lumină, zăpadă, raze, lumină care plutește, granulație). Toate oprite din oficiu; ↺ le
  oprește. Când versurile se citesc greu pe fundal, apare un avertisment cu „Repară” (întunecă fundalul cât trebuie).
  Looks: „🎨 Teme gata făcute” adaugă 5 teme (Crăciun, Paște, Cina Domnului, Închinare liniștită, Tineret) lângă ale tale,
  fără să le pună; la „Salvează aspectul de acum” se poate păstra și scena de lumini. Sala respectă din nou caseta din
  editor (rămâne în margini). Pe Mac mini caseta generală ocupă aproape tot ecranul: versurile pot sta puțin mai larg.

## 2026-12-11 · 2026.12.11.5 · Ecranele în plus: „bandă jos” și „aspectul ecranului câștigă” (oprite din oficiu)
- **Înainte:** un ecran de stream arăta versurile la fel ca Sala (mari, cu stilul ✨ al piesei), doar fără fundal.
- **Acum:** la fiecare ecran în plus (Ecrane → ✏️) sunt două bife noi, nebifate: „📺 Versurile jos, pe o bandă” (ca la
  televizor: text mai mic, jos, peste o umbră închisă, fără animația de concert) și „🎭 Aspectul acestui ecran e mai tare
  decât al cântărilor”. Sala, Scena, Looks și programul nu se schimbă.

## 2026-12-11 · 2026.12.11.4 · Mișcările la modă din Premiere, ca „Intrare” + stilurile Neon și Marker
- **Înainte:** Intrare avea 5 variante (ca stilul, tot odată, din mijloc, rând cu rând lin, rând cu rând).
- **Acum:** se adaugă grupul „🎬 La modă (ca în Premiere)”: Din mască, Întindere, Elastic, Cascadă, Din fum. Merg la orice
  stil ✨. Două stiluri noi: Neon (litere de tub care se aprind) și Marker (cuvântul cheie subliniat de mână, auriu).
  Reparat: un text care se întindea sau creștea în timpul intrării nu mai e micșorat din greșeală.
  Ce era ales rămâne la fel.

## 2026-12-11 · 2026.12.11.3 · Fonturi elegante și 4 stiluri ✨ noi pentru concert
- **Înainte:** 4 fonturi elegante (Playfair Display, Lora, Georgia, Times) și 9 stiluri ✨.
- **Acum:** grupul nou „Concert · elegante” în toate listele de fonturi: Cormorant Garamond, Cinzel, Bodoni Moda,
  EB Garamond, DM Serif Display, Fraunces, Tenor Sans, Josefin Sans, Allura. Toate merg fără internet (licență SIL OFL)
  și au ș ț ă î â verificate. Patru stiluri ✨ noi în Tranziție: Catedrală (Cinzel), Grație (Cormorant), Revistă (Bodoni
  + Tenor Sans), Caligrafie (Tenor Sans + Allura). Stilurile și slide-urile existente rămân neschimbate.

## 2026-12-11 · 2026.12.11.2 · Fontul adevărat al fiecărui stil ✨ și „🎨 Stilul literelor”
- **Înainte:** la un slide cu stil animat (✨ Clasic, Cinema…), câmpul „Font” arăta fontul de bază (ex. Montserrat), deși
  stilul scrie cu fontul lui (Clasic = Raleway 700 + cuvinte mici Playfair Display înclinat). Stilul nu se putea schimba
  decât la cuvintele evidențiate.
- **Acum:** sub „Font” scrie ce font folosește de fapt stilul. Sub previzualizare, în „🎨 Stilul literelor” (închis
  implicit), scrie exact cum e făcut stilul și se poate schimba tot: fontul textului, grosimea, majuscule, înclinat,
  culoarea, spațiul dintre litere, umbra; la cele evidențiate grosimea și înclinarea; la cuvintele mici fontul, înclinarea
  și culoarea; cuvântul mare din spate (Ecou, Colaj) oprit sau cu alt font; liniile fine la Editorial. „↺ Totul ca
  stilul” revine. Fără nimic schimbat, stilurile arată exact ca înainte.

## 2026-12-11 · 2026.12.11.1 · Lumina momentului pornește oriunde intri în el
- **Înainte:** scena unui moment pornea doar pe primul lui slide. La piesele care încep cu Intro (fără versuri), dacă
  intro-ul era ascuns („Goale”) sau sărit, scena nu mai pornea deloc (ex. S-a născut Mesia: scena rămânea stinsă).
- **Acum:** pornește pe primul slide pe care intri în moment, oricare ar fi el.

## 2026-12-10 · 2026.12.10.15 · Scena momentului se trimite mereu
- **Înainte:** dacă Reverb credea că o scenă e deja aprinsă (ex. „Scenă”), nu o mai trimitea; dacă între timp cineva
  apăsase alt buton pe pupitru, scena nu se mai aprindea.
- **Acum:** scena momentului (și cea apăsată în Reverb) se trimite de fiecare dată.

## 2026-12-10 · 2026.12.10.14 · Cuvântul mare din spate nu mai iese din ecran
- **Înainte:** la stilurile cu un cuvânt mare în spate (ex. Colaj), pe slide-uri cu mai multe rânduri cuvântul ieșea tăiat sus.
- **Acum:** se micșorează până încape și în înălțime.

## 2026-12-10 · 2026.12.10.13 · Cuvintele: font, gros, înclinat; scrii direct pe slide
- **Înainte (2026.12.10.11):** sub previzualizare era o casetă „Textul slide-ului” în care scriai.
- **Acum:** caseta a dispărut, scrii direct pe slide (când ieși din el, vezi iar efectul). Fiecare cuvânt are în plus
  **font** (sau „ca restul textului”), **gros** și **înclinat**; toate cuvintele evidențiate pot avea un font; bifa „Cuvintele
  mici (de, cu, în…) cu fontul textului” scoate fontul înclinat diferit pe care unele stiluri (ex. Clasic) îl pun pe ele.

## 2026-12-10 · 2026.12.10.12 · Butoanele de lumini din bara de sus și „Program: toate / doar culori / oprite”
- **Înainte:** în bara de sus era doar BLACKOUT cu ▾; luminile din program (tranzițiile) mergeau mereu, și la repetiție.
- **Acum:** „Închide tot”, „Scenă”, „Sală”, „Scenă + Sală” (Bank 3 / Scena 4) și „Program: …”:
  - **toate**: ca până acum;
  - **doar culori** (repetiție): programul schimbă doar culorile barelor; sala și proiectoarele rămân cum le pui tu;
  - **oprite**: programul nu mai trimite nicio lumină până îl pornești la loc.
  Butoanele apăsate de mână merg mereu. Setarea e a bisericii (aceeași pe toate calculatoarele).

## 2026-12-10 · 2026.12.10.11 · Editorul de slide arată efectul și schimbă fiecare cuvânt
- **Înainte:** pe o cântare cu ✨ text animat, în editor scriai text simplu și efectul îl vedeai abia în sală. Cuvântul
  evidențiat îl alegea Reverb singur, cu mărimea și culoarea stilului.
- **Acum (doar la stilurile ✨):** sub previzualizare e panoul „Cuvintele”: scrii textul în casetă și sus vezi deja
  efectul; apeși un cuvânt și îi alegi: Normal / Evidențiat, culoarea (galben, auriu, roșu, alb, albastru, violet sau
  oricare), mărimea (40–200 %), efectul (strălucire, subliniat, contur). Plus o culoare și o mărime pentru toate
  cuvintele evidențiate. Se păstrează pe fiecare slide; „▶ Vezi stilul” arată intrarea.

## 2026-12-10 · 2026.12.10.10 · Ecranul de scenă: litere groase, versuri mai mari
- **Înainte:** „Litere groase” pe versurile din aranjările de scenă era doar semi-gros; caseta versurilor avea 53 % din ecran.
- **Acum:** chiar gros (700); rândurile mai apropiate; în „Trupa: versuri mari” versurile au 61 % din ecran, slide-ul
  următor 22 %.

## 2026-12-10 · 2026.12.10.9 · „LED-uri după fundal” nu mai calcă luminile momentului
- **Înainte:** cu „LED-uri după fundal” bifat, la fiecare fundal nou Reverb trimitea și o scenă de culoare (Auriu,
  Albastru…), după scena momentului. Aceea câștiga, deci se aprindea ce avea salvat ea (ex. proiectoarele laterale).
- **Acum:** culoarea fundalului se trimite doar la momentele care n-au lumini puse de voi.

## 2026-12-10 · 2026.12.10.8 · Numărătoarea de început, BLACKOUT pentru lumini sus
- **⏱ Numărătoarea:**
  - **Înainte:** o singură scenă de lumini la final; cifrele rămâneau „0:09”, mici.
  - **Acum:** un salut deasupra (ex. „Bine ați venit · Crăciunul tinerilor”), două pași de lumini (ex. la 10 s „Stins”,
    la 5 s „Scenă”), ultimele 10 secunde ca o cifră mare care intră lin. Un moment din program poate porni singur
    numărătoarea când îl pui pe ecran (`countdown` pe moment). Sub numărătoare nu se mai văd versurile animate.
- **💡 BLACKOUT** (bara de sus, lângă „Ecran gol”, doar dacă biserica are scene de lumini):
  - **Înainte:** BLACKOUT-ul din tabul Lumini oprea doar luminile DMX (nu și scenele pupitrului).
  - **Acum:** butonul roșu pornește scena „Stins” a pupitrului; ▾ dă: doar scena, sala, proiectoarele scenetelor, predica.

## 2026-12-10 · 2026.12.10.7 · Editorul de slide: literele se văd când scrii pe un slide animat
- **Înainte:** pe o cântare cu stil ✨ (text animat), când dădeai clic în slide ca să scrii, versurile dispăreau de tot
  (literele rămâneau transparente).
- **Acum:** când scrii, apar versurile simple în culoarea aleasă; când ieși din casetă, se vede iar stilul animat.

## 2026-12-10 · 2026.12.10.6 · Cuvintele marcate în stilul Hârtie sunt aurii
- **Înainte:** în ✨ Hârtie, cuvintele marcate cu *steluțe* erau pe hârtie roșu-cărămiziu.
- **Acum:** sunt pe hârtie aurie (la Why God: cuvintele durerii ies în evidență, cald).

## 2026-12-10 · 2026.12.10.5 · Numărătoarea stinge luminile la final
- **Înainte:** ⏱ Numărătoarea arăta doar timpul; luminile le schimbai de mână. Butoane: 2, 5, 10, 15 min.
- **Acum:** în ⏱ alegi și o scenă de lumini („💡 la 10 s înainte de 0”, de ex. „Stins”): pornește singură cu atâtea secunde
  înainte de final, deci la 0:00 e întuneric. Buton nou: 30 min. Cât de lin se stinge ține de FADE-ul de pe pupitru.

## 2026-12-10 · 2026.12.10.4 · Versurile în ordinea citirii, umbră în jurul literelor
- **Intrarea „Din mijloc”** (✨ text animat):
  - **Înainte:** cuvintele apăreau de la mijlocul rândului spre margini, deci primul cuvânt venea ultimul (ex. „cineva”
    înaintea lui „Există”). Cântărețul nu putea citi fraza.
  - **Acum:** fiecare rând se deschide întreg din mijloc, rând după rând, repede. Toate cuvintele unui rând sunt acolo
    împreună și se citesc de la primul. „Din margini spre mijloc” devine „Rând cu rând, lin”.
- **🌑 Umbră în jurul versurilor** (✨ Aspect, oprită implicit): o umbră moale în jurul fiecărei litere. Versurile se
  citesc pe un fundal luminos și viu fără să întuneci tot fundalul. Nu se aplică pe catifea.

## 2026-12-10 · 2026.12.10.3 · Ecranul de scenă mare, lumini la ultimul slide, asistentul pe telefon, poze în mișcare
- **Ecranul de scenă (aranjările din Ecrane → Scenă):**
  - **Înainte:** cifrele din paranteză de lângă acorduri, „G (1)”, erau mai mici și șterse. Între un rând de versuri și
    acordurile rândului următor era puțin loc. „Cât încap în casetă” se oprea cu până la 8 % mai mic decât se putea.
  - **Acum:** cifrele au mărimea acordurilor. Între rânduri e mai mult aer. „Cât încap” umple exact caseta. Slide-ul
    următor nu e niciodată mai mare de 80 % din versurile de acum. Programul de jos poate arăta și momentul de dinainte
    (bifa „← și momentul de dinainte”). Aranjare nouă gata făcută: „Trupa: versuri mari”.
- **💡 Lumini la ultimul slide al momentului** (clic dreapta pe slide → „Lumini la ultimul slide al momentului…”):
  - **Înainte:** o scenă se putea pune doar pe un slide anume.
  - **Acum:** o scenă pe ultimul slide, oricâte slide-uri are momentul (de ex. „Stins”: luminile se sting lin pe ultimele
    cuvinte, apoi momentul următor își aprinde scena lui).
- **📥 Programele aduse** (`Documents/Betleem/adu`) pot aduce și aranjări de scenă și pot schimba scene de lumini.
- **✦ Asistent pe telefon** (aplicația de pe telefon, al patrulea tab): scrii sau dictezi cu 🎤 de pe tastatură.
- **🎞 Poze în mișcare lentă** (✨ Aspect, bifa de sub „Schimbarea fundalului”, oprită implicit): pozele de fundal se
  apropie și se depărtează foarte încet.

## 2026-12-10 · 2026.12.10.2 · 🟥 Pe catifea: versuri cât ecranul, cuvântul principal evidențiat
- **Înainte:** cu „🟥 Pe catifea” literele erau doar mai groase și calde, la mărimea aleasă din Aspect (în poza de pe
  cortină versurile ocupau cam o treime din lățime). Textul animat era cu 12 % mai mare.
- **Acum (doar cu 🟥 Pe catifea bifat):**
  - Versurile cresc singure cât încap pe ecran (până la 24vh), albe, groase, cu puțin spațiu între litere ca să treacă
    peste faldurile catifelei.
  - Un rând lung se rupe în două rânduri echilibrate când așa iese mai mare.
  - Un slide cu un singur vers: cuvântul principal (marcat cu *steluțe*, altfel Doamne / lumina / Isus…, altfel cel
    mai lung) e mai mare, mai gros, cu o linie sub el.
  - Textul animat pornește de la ×1,6 (era ×1,12) și se micșorează doar cât să încapă.
  - Fără catifea, totul arată ca înainte.

## 2026-12-10 · 2026.12.10.1 · Versurile rămân înăuntrul marginilor (proiectorul care taie)
- **Înainte:** ✨ Aspect → Margini negre doar vopsea negru peste margini. Un rând lung (sau cuvântul mare din textul animat,
  care putea ieși cu 10 % peste lățime) trecea pe sub margini și proiectorul tăia literele.
- **Acum:** marginile împing și versurile înăuntru (textul simplu și textul animat), iar fontul se micșorează să încapă.
  Cuvântul mare din textul animat nu mai iese peste lățimea ecranului. Fără margini, totul arată ca înainte.

## 2026-12-10 · Rutarea audio, aceeași pe calculatoarele cu aceeași placă de sunet (R4b)
- **Înainte:** rutarea din ⚙ Rutare (sala, in-ear, grupurile, fiecare track) era ținută doar în browserul calculatorului
  pe care o făceai. Pe celălalt calculator al bisericii o luai de la capăt.
- **Acum:**
  - Rutarea fiecărei plăci de sunet (după numele ei, de ex. „Scarlett 18i20”) e a bisericii: se sincronizează prin Reverb
    online odată cu aspectul.
  - Pe un calculator cu aceeași placă se aplică singură, dar doar când nu cântă nimic; dacă cântă, se aplică la ⏹.
  - Pe un calculator cu altă placă nu se aplică nimic. ⚙ Rutare doar spune „Biserica mai are rutare pentru placa X”.
  - Ieșirea implicită a calculatorului (fără placă aleasă) își ține rutarea doar pe acel calculator.

## 2026-12-10 · Auto verificat pe 13 cântări reale; tempo-ul din click și orele libere
- **Înainte:**
  - dacă alegeai altă cântare cât Auto asculta, Auto termina pe cântarea nouă, cu track-urile ei;
  - un click de 83 BPM putea ieși 41,5 BPM când în bibliotecă scria alt tempo, iar secțiunile din ghid cădeau o măsură
    mai târziu („Acum e timpul”);
  - când ghidul spunea „Verse” și vocea cânta versurile pe care biblioteca le numește „Pre-Chorus”, rămânea numele din
    ghid;
  - cântările din program cu track-uri dar fără slide-uri rămâneau așa până apăsai Auto.
  **Acum:**
  - Auto nu salvează nimic dacă ai schimbat cântarea cât asculta și o reia data viitoare.
  - Click-ul se înjumătățește doar când e clar (și niciodată sub 50 BPM fără ca biblioteca să spună asta); analizele
    vechi din cache se refac o dată.
  - Când vocea cântă clar alt fragment decât spune ghidul, slide-urile urmează vocea; unde track-ul Vocals tace (formația
    cântă melodia refrenului înainte), nu se pun versuri.
  - În orele libere (5 minute fără atingere, nimic live, nimic pe ecran) cântările din program cu track-uri și fără
    slide-uri primesc Auto, una câte una; cântarea aleasă de tine rămâne aleasă.
  Pe 13 cântări cu track-uri și cue-uri de pe hubul real (copie, hubul de test): 37 din 74 de secțiuni în același loc
  la ± 1 s (45 la ± 2 s); tabelul și ce mai greșește în `docs/PLAN.md` (A6). Orele libere: neverificate în browser.

## 2026-12-09 · 📘 Documentația luminilor DMX (doar text, fără versiune nouă)
- **Înainte:** motorul de lumini DMX (Art-Net, sACN, scene, automat, Asistent) era descris doar în PLAN și STARE, pe
  bucăți. **Acum:** `docs/LUMINI.md` le spune pe toate într-un loc: ce aparatură trebuie, cum îl pornești, ce poate
  fiecare rol, unde stau datele și ce nu merge încă. Aplicația nu se schimbă.

## 2026-12-09 · 🧠 Reverb învață comenzile noi · 🖥 monitoarele și fundalurile din vorbă · 2026.12.9.15
- **Înainte:** o frază pe care Reverb n-o știa mergea la AI de fiecare dată (și costa, cu Claude).
  **Acum:** când AI-ul a făcut-o cu unelte simple și sigure (ecrane, aspect, fundal, lumini, mesaje, navigare), Reverb
  ține minte fraza și data viitoare o face singur, instant, fără AI (`comenzi-invatate.json`). Programul și biblioteca
  nu se învață (acolo întreabă mereu AI-ul). „uită comanda …” o șterge. Toate frazele care au avut nevoie de AI se scriu
  în `comenzi-noi.json` și ajung (dacă e legat) în Reverb online, ca să le facem comenzi directe pentru toți.
- **Nou fără AI:** „deschide / prinde proiectorul”, „deschide backstage-ul”, „schimbă proiectorul cu backstage-ul”
  („pune backstage-ul pe proiector”), „oprește backstage-ul”; „schimbă fundalul în stele / catedrală / munți / zăpadă /
  violet…” (caută fundalul după cuvânt, și în engleză). „aprinde sala” rămâne scena de lumini „Sala”.

## 2026-12-09 · ⚡ Mai multe comenzi fără AI (gratuite, instant) · 2026.12.9.14
- **Înainte:** „fundalul mai contrastat”, „fără tranziție”, „unde schimb tranziția?”, „stinge lumina în sală” mergeau doar
  prin AI (Ollama sau Claude). **Acum:** Reverb le înțelege singur, fără AI și fără internet: fundalul (contrast, culori
  vii/șterse, alb-negru, cald/rece, încețoșat/clar, aprins/stins, „ca la început”, trecere lină/imediată), tranziția
  („fără tranziție”, „tranziție lină”, „tranziția de 1,5 secunde”, „mai lentă/rapidă”, „text animat colaj/cinema…”),
  „unde schimb/găsesc …?” (deschide locul) și lumina în sală (o scenă „Sală” dacă există, altfel Blackout / revin).

## 2026-12-09 · 🔗 Alt calculator legat dintr-un clic · ✦ Asistentul: fundaluri AI, „unde e…”, cereri · 2026.12.9.13
- **Înainte:** un laptop nou (ex. al Ileanei) se lega de biserică doar cu cheia din Reverb online, copiată și lipită în Setări.
  **Acum:** când laptopul vede în rețea calculatorul bisericii, sus apare „⇄ Ia tot de acolo”. Apeși, iar pe calculatorul
  bisericii apare „„Laptopul X” vrea să fie calculatorul bisericii · ✓ Permite”. Un clic acolo și laptopul primește
  programele, cântările, fundalurile și aspectul și rămân la fel. Cheia o face Reverb online, nu se vede nicăieri.
  Varianta cu cheia rămâne pentru calculatoarele de acasă.
- **Înainte:** asistentul avea doar cheia Claude; nu putea face fundaluri și nu știa să arate unde e o funcție.
  **Acum:** la ✦ Asistent → ⚙: și **cheia OpenAI** (pentru fundaluri făcute cu AI) și calitatea lor. În Fundaluri:
  „✨ Fundal cu AI” (scrii ce să se vadă). Asistentul: „fă-mi un fundal cu…”, „fundalul mai luminos / alt contrast / altă
  nuanță”, „fără tranziție” / „tranziția de 1,5 secunde”, „unde schimb tranziția?” (deschide locul și îl luminează),
  iar când ceva lipsește trimite o cerere (o vede cel care face aplicația). Cheile stau doar pe calculator (0600).

## 2026-12-09 · ⏱ Timpul tranziției · 🎨 Fundalurile reglate de mână · 2026.12.9.12
- **Înainte:** tranziția avea doar 0,25 / 0,5 / 1 / 2 s, iar „Tăiere” nu spunea că înseamnă fără tranziție; o valoare
  necunoscută lăsa căsuța goală (în editorul de slide).
  **Acum:** „Fără tranziție (imediat)” e prima; timpul: 0 s, 0,15 … 3 s și „Alt timp…” (scrii secundele, ex. 1,25).
  La fel în bara de sus din Proiecție și în editorul de slide (dublu-clic pe slide). Căsuța nu mai rămâne goală.
- **Înainte:** la fundal se puteau regla doar încețoșarea și culorile (saturația), iar un fundal intra peste altul brusc.
  **Acum:** în Ecrane (Sală · proiector) și: Luminozitate, Contrast, Nuanța fundalului, „Schimbarea fundalului”
  (Imediat sau lin 0,5–3 s) și „↺ Fundalul ca la început”. Implicit rămâne ca înainte (imediat, culorile lui).
- **Înainte:** slide-urile fără versuri (Interlude, Instrumental) apăreau mereu în listă ca „slide gol”.
  **Acum:** butonul „👁 Goale” (lângă Colectă) le ascunde din listă; pe ecran și pe track rămân la locul lor (sala vede
  fundalul). Se ține minte pe calculator; încă un clic și se văd iar.

## 2026-12-09 · 📺 Televizorul cu adresă scurtă · 2026.12.9.11
- **Înainte:** pentru un televizor cu browser trebuia scrisă cu telecomanda o adresă lungă (`http://…:4545/main.html`).
  **Acum:** pe televizor scrii doar `<ip>/tv` (pe Mac: fără `:4545`; dacă macOS nu dă portul, `<ip>:4545/tv`). Apare o
  pagină cu butoane mari (Sala, Scena, celelalte ecrane): alegi cu săgețile și OK; televizorul ține minte și data viitoare
  merge singur acolo după 4 secunde. În bara 🖥 Monitoare: „📺 Televizor” arată adresa mare și „🔎 Caută televizoare în
  rețea” (nume, model și ce pot primi: DLNA, DIAL, Chromecast; salvat în `televizoare.json`). Nu trimite nimic la televizoare.

## 2026-12-09 · Structura și slide-urile se pun singure când încarci track-urile
- **Înainte:** după ce încărcai track-urile unei cântări, Auto pornea singur, dar arăta o listă pe care trebuia s-o
  bifezi și s-o confirmi cu „Pune-le”.
  **Acum:** la orice import (pachet .zip, .als sau un fișier) pe o cântare care n-are încă slide-uri puse, Reverb pune
  singur secțiunile (din ghid, altfel din vocea cântată, altfel din muzică) și slide-urile exact pe voce. Apare doar un
  mesaj cu ce a pus, ce n-a fost sigur (rămâne nepus) și „Anulează”.
  - Nu pornește cât cântă ceva sau cât cântarea e pe ecran: așteaptă până apeși ■.
  - Secțiunile puse de mână (fixate) rămân unde sunt.
  - Butonul Auto arată în continuare lista de bifat; setarea „Structura și slide-urile singure la încărcare” îl oprește.
  - Întrebarea „Fac Click și Guide?” la încărcare a fost scoasă; Click + Guide rămâne pe buton.
  Încercat pe hubul de test cu pachetul real „Noel” (.zip, 8 track-uri): a pus singur 11 secțiuni și 26 de slide-uri
  (18 după voce) în cam 2 minute; cât mergea metronomul a așteptat, după ■ a pornit; „Anulează” a adus cântarea înapoi.
  Neverificat dacă secțiunile sunt cele bune (cu ochiul pe versuri) și nici pe hubul adevărat.

## 2026-12-09 · 🎚 MD&TRACK la fel pe toate calculatoarele bisericii (Pasul R4)
- **Înainte:** marcajele, slide-urile pe cronologie, tempo-ul și mixul fiecărei cântări rămâneau pe calculatorul unde
  au fost făcute; pe celălalt ajungeau doar cu „Adu track-urile” de la un calculator din aceeași rețea, pentru programul
  deschis acolo.
  **Acum:** pe orice cântare cu track-uri, ce faci pe laptop ajunge pe Mac mini și invers, prin Reverb online, la
  ritmul sincronizării de acum (un minut): marcajele și slide-urile (cu 🔒 și 📌), ordinea secțiunilor, tempo-ul și harta
  lui, primul timp, măsura, tonul track-urilor, ghidul și setările fiecărui track (volum, mute, pan, linia de volum,
  tăieturile). Două schimbări pe track-uri diferite ale aceleiași cântări rămân amândouă. Fișierele WAV **nu** urcă
  online: dacă lipsesc pe calculatorul care primește, cântarea rămâne cum era și apare nota „🎚 Track-uri lipsă…”;
  când celălalt calculator al bisericii e pornit în rețea, WAV-urile se aduc singure de la el, apoi schimbarea intră.
  Cât timp merg track-urile sau sala e folosită (slide schimbat în ultimele 3 minute), ce vine așteaptă și intră după.
  Copie de siguranță a bibliotecii înainte (cel mult o dată pe oră). Versurile nu se ating. Rutarea audio rămâne încă
  pe fiecare calculator (e pe placa de sunet a lui).
  (`src/tracksync.js`, `tracks` în reverb-sync.js și server.js, `db.tracksPending`, acțiunile `tracksPull/tracksPush` în
  reverb-hub, tabelul `church_tracks`; test `test/tracks-sync.test.js`; **partea online încă nepublicată**: vezi STARE)

## 2026-12-09 · 🧩 Secțiunile ca butoane mari · 🖥 Încă o Sală · 2026.12.9.10
- **Înainte:** în MD & Track, sub track-uri era doar mixerul; săritul în altă secțiune se făcea cu ⇧-clic pe rândul SECȚIUNI.
  **Acum:** deasupra mixerului: „🎚 Mixer | 🧩 Secțiuni”. La Secțiuni, fiecare secțiune a cântării e un buton mare;
  apeși Chorus/Bridge… și sare acolo **la următoarea măsură**, pe timp (click-ul nu se strică). „⟳ Repetă” ține secțiunea
  în buclă până apeși din nou. Mixerul rămâne implicit; alegerea se ține minte pe calculator.
- **Înainte:** în bara 🖥 Monitoare, un al doilea monitor putea fi doar Laterale (fundal, fără versuri).
  **Acum:** și „＋ Încă o Sală (aceleași versuri)”: televizorul de pe perete arată aceleași versuri ca sala.

## 2026-12-09 · 🎯 Slide-urile exact pe voce · 🔔 Alt Reverb în rețea · 2026.12.9.9
- **Înainte:** la ✦ Auto (slide-uri după voce), două versuri cântate fără pauză erau o singură frază; doar primul primea
  timp, slide-ul care începea cu al doilea ajungea „ghicit” (puțin înainte sau după). Fiecare slide venea cu o bătaie
  înainte și era rotunjit pe bătaie (la o cântare lentă, până la jumătate de bătaie înainte sau după cântăreț).
  **Acum:** o frază poate fi 2–3 versuri, fiecare cu timpul lui, pus unde vocea începe din nou (Reverb caută în track-ul
  de voce fiecare respirație și fiecare „vale” dintre versuri; verificat pe Vocals de la „Lumina lumii”, unde refrenul e
  o singură bucată lungă). Slide-ul vine cu o clipă (cel mult o treime de secundă) înainte de primul cuvânt, fără
  rotunjire. Un slide neînțeles merge unde vocea începe din nou, nu la mijloc. Pentru cântările puse deja: încă o dată ✦ Auto.
- **Înainte:** bara „Conectează” apărea doar dacă celălalt calculator avea mai multe ecrane sau singurul ecran de Proiecție.
  **Acum:** orice alt Reverb al bisericii pornit în aceeași rețea apare sus („… are Reverb pornit lângă tine · Conectează”),
  cu o notificare prima dată. Conectat: track-urile de pe acest calculator, versurile pe ecranele celuilalt.

## 2026-12-09 · Click + Guide: timpul 1 din muzică, toate regulile pentru cue-uri, o singură propunere (A4 + A5)
- **Înainte:** „Click + Guide pe o înregistrare” punea direct track-urile, fără să arate nimic. Timpul 1 era o
  ghicire (bun la 5 din 7 cântări), iar secțiunile se mutau doar după regulile simple (34 din 84 de cue-uri nimerite
  pe cântările concertului). O măsură de 2/4 în mijlocul cântării nu se vedea deloc.
  **Acum:**
  - **Timpul 1** se află din lovitura de jos și din schimbarea de acord (6 din 7 față de click-ul pachetului).
  - **Toate regulile din Ableton** (6.7): refrenul anunțat din nou doar când se repetă, Instrumental pe linia de 8
    măsuri, Outro după ultimul refren. O strofă sau un refren repetat se aliniază cu prima apariție timp cu timp; dacă
    asta înseamnă o jumătate de măsură, harta primește o măsură de 2/4 și click-ul o urmează.
  - Pe datele din Ableton: 65 din 84 de cue-uri (Ableton: 64), 59 când tempoul vine doar din muzică.
  - **O singură propunere** înainte să se pună ceva: tempo, măsura, timpul 1 (cu ◀ ▶ câte un timp), pre-roll,
    secțiunile cu motivul; „▶ Ascult cu click-ul nou”, „✓ Pune-le”, „Anulează”. Se face doar ce lipsește din pachet.
  - **Pre-roll:** dacă muzica începe imediat, la ▶ de la început click-ul și cue-ul primei secțiuni vin cu 1–2 măsuri
    înaintea track-urilor; track-urile nu se schimbă.
  Neverificat cu urechea și nici pe o cântare reală în aplicație.

## 2026-12-09 · ↔ „1 rând” merge și la stilurile de concert · 2026.12.9.8
- **Înainte:** butonul „1 rând” (un vers din cântare rămâne un singur rând pe ecran, cu litere mai mici) mergea doar
  la scrisul simplu. Stilurile ✨ (Clasic, Puls, Cinema, Ecou, Editorial) rupeau versurile lungi: la „Noel”, două versuri
  („Istoria se schimbă-n seara de Crăciun” și următorul) ieșeau pe patru rânduri, rupte la întâmplare.
  **Acum:** cu „1 rând” pornit (pe toată sala sau doar pe o cântare), și stilurile ✨ țin fiecare vers pe un singur rând.
  Literele se micșorează doar cât să încapă în lățime. Miniaturile și editorul de slide arată la fel.
  Pozele de pe hub-ul de test: `Documents/Betleem/test - Noel inainte (versul rupt in doua).jpg` și
  `test - Noel acum (1 rand pe vers).jpg`.

  (kinetic.js: `show(lines, { one })` pune clasa `one` pe `.ks` → `.kl` fără rupere; main.html și control.html trimit `one: d.oneLine`.)
## 2026-12-09 · 🎼 Secțiunile din Planning Center · 2026.12.9.7
- **Înainte:** „Instrumental:”, „Interlude:”, „Solo:”, „Post-Chorus:”, „Vamp:”, „Refrain:” nu erau recunoscute ca secțiuni
  (rămâneau rânduri în secțiunea de dinainte). **Acum:** sunt secțiuni, cu nume, în ordinea cântării și pe track.

## 2026-12-09 · 🪟 O singură fereastră deschisă odată · 2026.12.9.6
- **Înainte:** panoul „Detalii” din dreapta (dublu-clic pe un slide: Pe ecran, Repetă, Editor mare, secțiunea, aspectul)
  stătea **deasupra** oricărei ferestre. Dacă apăsai „Editor mare”, creionul unui slide sau ⌘E, editorul de slide se
  deschidea sub panou și le vedeai pe amândouă una peste alta. Panoul rămânea deschis și când treceai pe altă pagină
  (Lumini, MD&TRACK).
  **Acum:**
  - orice fereastră care se deschide (editorul de slide, Setări, Comenzi, Telefoane…) închide singură panoul „Detalii”;
  - dacă deschizi panoul „Detalii” sau altă fereastră cât editorul de slide e deschis, editorul **se salvează** (ca la
    „Gata”) și se închide;
  - trecerea pe altă pagină închide panoul;
  - doar fereastra mică de întrebare (de ex. „Numele secțiunii”) poate apărea peste ele, fiindcă pune o întrebare și pleacă.
  Pozele de pe hub-ul de test: `Documents/Betleem/test - ferestre inainte (panoul peste editor).jpg` și
  `test - ferestre acum (editorul singur).jpg`.

  (control.html: un `MutationObserver` pe `.modal` și pe `#insp`; `showView` închide panoul. În Stil → Sală, explicația
  de la „Pe catifea” spune acum că, pe catifea, cuvântul cheie e alb pur.)
## 2026-12-09 · ⤒ Piesa următoare se deschide de la primul slide · 2026.12.9.5
- **Înainte:** când treceai la altă piesă (o alegeai din program sau ecranul trecea singur la ea), lista de slide-uri
  rămânea derulată unde fusese în piesa veche. Vedeai piesa nouă de la mijloc sau de la sfârșit, nu de la slide-ul 1.
  Dacă lista încă derula lin spre un slide din piesa veche, derularea continua și peste piesa nouă.
  **Acum:** la fiecare piesă nouă, lista sare sus, la primul slide, și intră lin (un fade scurt, de jos în sus). Dacă
  pe ecran e deja un slide din mijlocul piesei noi, lista se oprește pe el, la centru. În aceeași piesă lista rămâne
  unde ai lăsat-o.

  (control.html: `slidesFor` ține minte piesa după id; la piesă nouă, `place()` de trei ori ca să oprească derularea veche.)
## 2026-12-09 · ✨ Sala arată versurile ca pe slide (stilurile de concert) · 2026.12.9.4
- **Înainte:** la stilurile ✨ (Clasic, Cinema, Puls, Ecou, Lumină, Editorial), sala micșora mereu versurile la cam
  o treime din mărimea aleasă. Aplicația măsura greșit lățimea textului și credea că nu încape. În plus, miniaturile
  slide-urilor din program arătau scrisul simplu (alt font, alte rânduri). Așa că pe slide vedeai versuri mari, pe două
  rânduri, iar pe ecran apăreau mici, pe un rând.
  **Acum:**
  - sala folosește mărimea pe care ai ales-o; micșorează doar când versurile chiar nu încap;
  - miniaturile pieselor cu stil ✨ arată exact ultimul cadru din sală: același font, aceeași mărime, aceleași
    rânduri, și aspectul „Pe catifea” când e bifat.
  **Atenție:** la piesele cu stil ✨ versurile vor ieși **mai mari** decât până acum, adică exact cât ai ales. Dacă o piesă
  pare prea mare, scade Mărimea la ea; miniatura îți arată pe loc cum iese.
  Pozele de pe hub-ul de test: `Documents/Betleem/test - sala inainte (scris micsorat).jpg` și `test - sala acum (ca pe slide).jpg`.

  **Neverificat:** pe proiector.
  (`kinetic.js`: `wide()` numără doar ce iese cu adevărat din bandă; `still()` și `finish()`; `kinThumbs` în control.html.)
## 2026-12-09 · ✨ Tu alegi cum intră versurile la stilurile de concert · 2026.12.9.3
- **Înainte:** fiecare stil ✨ (Cinema, Clasic, Puls…) își aducea singur cuvintele, unul după altul de la stânga la
  dreapta, iar la Cinema chiar literă cu literă. Rândurile se construiau pe rând și nu puteai schimba asta.
  **Acum:** în editorul de slide (dublu-clic pe slide), sub **Tranziție**, apare **„Intrare”** când ai ales un stil ✨:
  - **Ca stilul (cuvânt cu cuvânt)**: ca înainte;
  - **Tot odată (fade)**: toate rândurile apar împreună, cu un fade;
  - **Din mijloc spre margini**: cuvintele din mijlocul versurilor apar primele, iar fade-ul se întinde spre margini;
  - **Din margini spre mijloc**: invers;
  - **Rând cu rând**: fiecare rând apare întreg, unul după altul.
  Stilul își păstrează literele, culorile și decorul (liniile la Editorial, fâșia la Colaj, apropierea lentă la Cinema).
  Când alegi o intrare, slide-ul vechi pleacă tot odată, cu un fade. Viteza (Rapid / Ritmul piesei / Lent) se aplică și aici.
  Alegerea merge pe un slide, pe toată cântarea sau pe toate cântările, ca restul stilului.

  **Neverificat:** pe proiector.
  (`kinetic.js`: `ENTRY`, `enterAs`; `display.kinIn`; `sKinIn` în editorul de slide.)
## 2026-12-09 · 🟥 Scrisul pentru catifea roșie · 2026.12.9.2
- **Înainte:** scrisul animat era gândit pentru un ecran alb. Pe catifeaua burgund, literele subțiri (Clasic, Editorial)
  se pierdeau în fire și falduri. Auriul cuvântului cheie arăta la fel ca restul, pentru că pânza roșie înghite verdele
  și albastrul. Umbrele, granulația (Crep), hârtia (Hârtie) și cuvântul uriaș în contur (Ecou, Colaj) încărcau imaginea.
  **Acum:** în **Stil → Sală** e bifa **„🟥 Pe catifea (pânză roșie)”**. Cu ea:
  - literele sunt groase și alb cald, puțin mai mari;
  - cuvântul cheie e alb curat, mai mare și mai gros: accentul vine din lumină, nu din culoare;
  - dispar umbrele, granulația, conturul și foaia de hârtie din spate;
  - Colaj își păstrează fâșia de hârtie, iar Puls bara luminoasă, pentru că acolo scrisul închis pe lumină se vede bine;
  - scrisul simplu (fără animație) devine și el gros.
  Simularea pe poza cortinei voastre: `Documents/Betleem/Scris pe catifea - inainte si dupa (simulare).jpg`.

  **Neverificat:** pe proiector, pe catifea. Simularea e aproximativă.
  (`kinetic.js`: regulile `.catifea .kin …`; `display.main.velvet`; main.html pune clasa `catifea` pe pagină.)
## 2026-12-09 · ⛪ Reverb de sine stătător pentru alte biserici · 2026.12.9.1
- **Înainte:** altă biserică primea Reverb doar ca pachet (aplicația + toate cântările) printr-un link personal,
  descărcat de pe Mac-ul Betleem, cât Reverb era pornit acolo.
  **Acum:** în „Dă aplicația altor biserici” sunt doi pași: (1) adresa publică app.reverbw.com/descarca.html, de unde
  liderul descarcă aplicația **fără cântări** (GitHub Releases, nu depinde de Mac-ul Betleem); (2) „💾 Salvează
  cântările într-un fișier”, pe care îl trimiți și el îl adaugă cu „Adaugă cântările altui Reverb…”. Varianta veche
  (link personal) a rămas, strânsă dedesubt. Varianta pentru site se face singură pe Mac, în orele libere.
- **Înainte:** o instalare nouă pornea cu biserica numită „Betleem”.
  **Acum:** instalările Betleem (cu biblioteca inclusă) la fel; aplicația de pe site pornește ca „Biserica mea” și
  întreabă la prima deschidere numele bisericii și localitatea, apoi pornește ghidul.

## 2026-12-08 · 🧭 Ghidul pe zone și „Dă Reverb cuiva” · 2026.12.8.6
- **Înainte:** Ajutor → Ghidul aplicației pornea direct un singur tur general (ecranul Proiecție).
  **Acum:** Ajutor → Ghidul aplicației deschide o alegere: Turul general, Ecrane și fundaluri, MD & Track, Biblioteca
  și 🤝 Dă Reverb cuiva. Fiecare tur deschide singur zona lui și arată locul exact. „Dă Reverb cuiva” explică pe scurt:
  un om din biserică (linkul lui personal din Voluntari → telefon, app.reverbw.com), al doilea calculator al bisericii
  (cheia din Reverb online) și altă biserică (pachetul cu aplicația + cântările, buton direct). Turul de la prima
  pornire a unei biserici noi rămâne la fel.

## 2026-12-08 · 🖥 Monitoarele la vedere: ce arată fiecare · 2026.12.8.5
- **Înainte:** monitorul pentru Sală și Scenă se alegea dintr-o listă ascunsă sub previzualizări, iar ecranele laterale
  din Ecrane → ecrane în plus; cu previzualizările ascunse nu se vedea nimic.
  **Acum:** deasupra previzualizărilor stă mereu un rând „🖥 Monitoare”: fiecare monitor legat la calculator, cu numele
  lui și ce arată: Sala (versuri), Scena (monitor de scenă), Laterale (fundal, fără versuri), „＋ Încă un ecran lateral”
  sau nimic. Alegi și se mută pe loc. Apare doar în aplicație, când există monitoare în afară de cel de control.

## 2026-12-08 · 🎄 Fâșia albă din stilul Colaj, de Crăciun · 2026.12.8.4
- **Înainte:** stilul ✨ Colaj avea o fâșie albă simplă de hârtie ruptă.
  **Acum:** între 1 decembrie și 7 ianuarie fâșia e hârtie de Crăciun: crem cald cu fulgi de zăpadă fini, o panglică
  roșu-auriu de-a lungul ambelor margini rupte și o crenguță de vâsc (ilex) cu boabe roșii în stânga. După 7 ianuarie
  revine singură fâșia albă. (`xmasSeason`, `.kin.colaj.xmas` în kinetic.js)
- **Înainte:** pozele nu plecau spre Reverb online (lipsea un drept în baza de date).
  **Acum:** reparat; fundalurile noi stau în dosarul **Crăciun** (fostul Premium) pe toate calculatoarele.

## 2026-12-08 · Click + Guide: cue-urile pe timpul 1 unde se schimbă muzica (regulile din Ableton, 6.7) · 2026.12.8.4
- **Înainte:** „Click + Guide pe o înregistrare” punea fiecare secțiune pe măsura cea mai apropiată de locul unde
  intră vocea. Anacruzele („Lumina să | o urmezi”) trăgeau secțiunea cu o măsură mai devreme, iar un marcaj la mijlocul
  măsurii putea cădea pe oricare parte.
  **Acum:** `public/cue-rules.js` mută fiecare secțiune după regulile învățate în Ableton pe cântările profesionale
  (64 din 84 de cue-uri nimerite acolo, față de 20): anacruza ține de măsura următoare, marcajul la mijloc merge pe
  linia următoare, secțiunile cad pe perechi de 2 măsuri de la prima măsură cu muzică, câștigă locul unde formația se
  schimbă, două secțiuni la mai puțin de 2 măsuri se strâng într-una. Mesajul de la final spune ce a mutat. Regulile
  sunt în `docs/CLICK-GUIDE-AUTO.md` 6.7, iar asistentul le are în instrucțiuni (corectează marcajele și spune ce a
  mutat). Rămân pentru A4/A5: croma în noutate, Instrumental, refrenul anunțat din nou, repetările aliniate timp cu
  timp (măsurile de 2/4) și Outro. Neverificat pe cântările reale și cu urechea.

## 2026-12-08 · 👥 Planning Center: și oamenii, singur la 30 de minute · 2026.12.8.3
- **Înainte:** din Planning Center veneau cântările și programele, doar când apăsai „Importă”; cine slujește trebuia
  pus a doua oară în Reverb.
  **Acum:** la fiecare 30 de minute (nu cât e ceva pe ecranul din sală) vin singure programele următoare, cântările lor
  și **cine slujește**: echipele devin departamente, pozițiile devin locuri, oamenii apar cu numele și cu răspunsul lor
  din Planning Center (confirmat / încă nu / refuzat). Programarea o faci o singură dată, în Planning Center; de acolo
  ajunge în Reverb pe calculator și în Reverb online pe telefoane. Numerele de telefon rămân în Planning Center.
  Programele făcute direct în Reverb nu sunt atinse. La o nouă sincronizare momentele deja aduse își păstrează ce le-ai
  adăugat în Reverb (fundal, aranjament, notițe); se schimbă doar ordinea, tonul și durata.
  (`fetchPlanTeam` în pco.js, `src/pco-team.js`, `mergePcoPlans` și ceasul de 30 de minute în server.js)

## 2026-12-08 · 🖼 Pozele la fel pe toate calculatoarele + curățenia prezentărilor vechi · 2026.12.8.2
- **Înainte:** între MacBook și calculatorul bisericii se potriveau programul, cântările și aspectul, dar nu și fișierele:
  o poză de fundal pusă pe un calculator lipsea pe celălalt.
  **Acum:** pozele de fundal (.jpg .png .webp .gif și fundalurile vii .viu, până la 6 MB) se potrivesc singure prin
  Reverb online, la 15 minute, de oriunde (fără Tailscale): ce lipsește vine, ce e nou pleacă. Nimic nu se suprascrie
  (același nume cu altă poză: rămân amândouă, fiecare pe calculatorul ei) și nimic nu se șterge pe celălalt calculator;
  o poză ștearsă aici nu mai revine. Filmele și track-urile rămân pe calculator (prea mari pentru spațiul online).
  (`src/mediasync.js`, bucket privat „media”, acțiunile media* din reverb-hub v10)
- **Înainte:** prezentările importate pentru o singură duminică (PowerPoint, PDF) rămâneau pentru totdeauna în media.
  **Acum:** în lista 🪄 apar prezentările pe care nu le mai folosește niciun program, plan sau Look de o lună:
  „Aplică” le mută în Coș (se pot readuce). Și fișierele din Coș mai vechi de o lună: „Aplică” golește coșul.
  Fundalurile și track-urile nu sunt atinse niciodată.

## 2026-12-08 · 🩺 Ușa de acasă se păzește și se repară singură · 2026.12.8.1
- **Înainte:** dacă Tailscale Funnel se oprea, Tailscale se deloga, Mac-ul adormea sau se redenumea, ușa de acasă
  rămânea închisă până observa cineva.
  **Acum:** Reverb își verifică ușa la 10 minute, din afară (prin Reverb online), și repară singur ce se poate:
  repornește Funnel, pornește Tailscale, ia adresa nouă dacă s-a schimbat numele calculatorului. Ce nu poate repara
  (logarea în Tailscale, internetul bisericii) apare ca mesaj clar pe ecranul de control și în ⚙ Setări → 🔒.
  Cât ușa e deschisă, Mac-ul nu adoarme și Reverb pornește singur la logare. O fereastră de ecran care cade se
  reîncarcă singură. (`doorWatch`, `keepAlive`, `tsState` în server.js; acțiunea `doorCheck` în funcția reverb-hub v9;
  pașii de instalare în docs/SECURITATE.md)

## 2026-12-07 (noaptea) · ✨ Fundaluri premium · 2026.12.7.23
- **Înainte:** fundalurile din aplicație erau poze generate simplu (pete de culoare neclare), iar buclele „Lumina” erau
  făcute la 540p și mărite, deci se vedeau moi pe proiector.
  **Acum:** un set nou de 10 fundaluri premium, desenate la 1920×1080 (lumină peste fond întunecat, ca versurile albe să
  se citească mereu): Zori aurii, Cer de noapte, Lumina din sus, Violet regal, Smarald, Ceață albastră, Roșu cărămiziu,
  Liniște (predică), Crăciun stele, Sărbătoare. Stau în dosarul nou **Premium** din Fundaluri; nimic vechi nu se mută.
  Buclele în mișcare ale acestor fundaluri sunt făcute la 1080p nativ și se copiază separat (sunt prea mari pentru actualizare).
- **Înainte:** un fundal pus pe o cântare deja pe ecran, din aranjament, apărea abia la slide-ul următor.
  **Acum:** apare imediat.

## 2026-12-07 (noaptea) · 📄 Raportul CCLI numără și ce a fost pe ecran · 2026.12.7.23
- **Înainte:** raportul CCLI (Planificare) număra doar cântările din serviciile făcute în Planificare.
  **Acum:** numără și ce a fost cu adevărat pe ecranul din sală (o cântare arătată = o dată pe zi), deci e corect și când
  programul a fost făcut direct în Proiecție. Se ține doar cântarea și ziua. (`db.shown`, `liveSave`)

## 2026-12-07 (noaptea) · 🚦 Etapa 1 din audit: siguranța actualizărilor + verificarea dinaintea slujbei · 2026.12.7.22
- **Înainte:** o actualizare se semna după testele serverului; paginile (control, sală, scenă, telefon) nu erau pornite.
  **Acum:** înainte de semnare, toate cele 10 pagini pornesc într-un browser fără ecran, pe un program de probă, și
  orice eroare oprește publicarea (`tools/smoke/pages.mjs`, legat de `scripts/publish-update.mjs`).
- **Înainte:** dacă o versiune nouă strica ecranul de control, rămâneai cu ea până la următoarea actualizare.
  **Acum:** o versiune nouă e „în probă” până pornește ecranul de control. Dacă ecranul nu pornește în 90 de secunde,
  Reverb pune singur înapoi versiunea de dinainte, repornește și nu mai ia niciodată versiunea stricată
  (`update/rau.json`; cea stricată stă în `update/hub-stricat`). (`onTrial`, `rollback`, `markGood` în updater.js)
- **Înainte:** erorile din pagini (ecranul de control, sala, scena) nu lăsau urme pe calculator.
  **Acum:** ajung în `Documents/Betleem/erori.log` („pagina /control.html: …”), cel mult 10 de fiecare deschidere a
  paginii, doar textul erorii și locul din cod.
- **Înainte:** copiile de siguranță ale bibliotecii se adunau fără sfârșit (37 de copii, 57 MB pe MacBook).
  **Acum:** o dată pe zi, în orele libere, cele mai noi 10 rămân cum sunt, iar cele mai vechi se împachetează
  (.json.gz, cam o zecime din mărime). Nu se șterge nimic. (`src/tidy.js`)
- **Înainte:** „✓ Duminica e gata?” verifica doar ecranele și apărea doar ca număr pe buton.
  **Acum:** verifică și track-urile: lipsesc fișiere pe acest calculator, slide-urile nu sunt așezate pe track-uri,
  lipsește tempo-ul. Și vine singură: când slujba din program e în mai puțin de 36 de ore (sau sâmbăta și duminica
  dimineața, dacă programul n-are dată), la deschidere și încă o dată cu 2 ore înainte, cu mesajul „totul e pregătit”
  sau „N lucruri de rezolvat · Vezi”.
- **Acum (nou):** în lista 🪄 apar și momentele din program scrise doar ca titlu de cântare: „Aplică” le caută în
  bibliotecă și pe internet și le leagă.

## 2026-12-07 · Click + Guide automat: tempo-ul și bătăile din sunet (A3) · 2026.12.7.23
- **Înainte:** „Tempo exact din track-ul de click” găsea un singur tempo pentru toată cântarea. Dacă tempo-ul se
  schimba, rămânea doar primul. „Click + Guide pe o înregistrare” afla tempo-ul din muzică tot ca un singur număr, cu
  un singur loc pentru măsura 1.
  **Acum:** `public/beat-map.js` (cod propriu) face harta cântării din sunet:
  - **Din click-ul din pachet** (cea mai sigură sursă):
    - găsește fiecare tic exact pe eșantion;
    - recunoaște click-ul pe optimi cu „sus” pe pătrimi (cântările lente);
    - găsește saltul sau trecerea treptată de tempo (de exemplu 90 → 120 la măsura 17).
    Harta se pune pe cântare. Click-ul din pachet nu se înlocuiește și nu se generează altul.
  - **Din muzică** (o înregistrare sau stem-urile, fără Click și Cues):
    - caută atacurile, tempo-ul și bătăile;
    - o singură dreaptă prin bătăile auzite; bătăile pierdute în părțile liniștite nu mai inventează schimbări de tempo;
    - o schimbare se acceptă doar unde bătăile chiar țin alt tempo, apoi grila se potrivește la milisecundă;
    - analiza rulează în fundal și se ține minte pe calculator: același fișier nu se ascultă de două ori.

  Verificat pe cele 7 cântări ale concertului, analizate fără Click și Cues și comparate cu click-ul lor:

  | Cântarea | Tempo găsit | Bătăile la ±15 ms de click | Măsura 1 |
  |---|---|---|---|
  | Lumina lumii | 156 (6/8) | 100 % | bună |
  | Lumina o vom urma | 127 | 100 % | bună |
  | Noel | 90 | 100 % | bună |
  | Peste pământ | 125 | 100 % | bună |
  | Prințul păcii a venit | 104 | 100 % | cu un timp alături |
  | S-a născut Mesia | 83 | 100 % | bună |
  | Să răsune cântări | 160 (6/8) | 100 % | cu un timp alături |

  Din click, toate 7 au tempo-ul exact. **Măsura 1 din muzică e deocamdată doar o ghicire** (2 din 7 greșite): asta e
  etapa A4. Pe sunete făcute în test, salturile și rampele se găsesc pe bătaia lor. **Neverificat pe înregistrări live
  și cu urechea.**

## 2026-12-07 · 🕘 Îngrijirea grea a bibliotecii rulează în orele libere ale bisericii · 2026.12.7.21
- **Înainte:** îngrijitorul bibliotecii rula la 6 ore, oricând, cu căutare de acorduri scurtă (30 de cântări), iar
  corectura de diacritice se făcea doar din butonul din Editor.
  **Acum:** verifică în fiecare oră, dar munca grea o face doar când biserica nu folosește calculatorul: nu joi de la
  16:30, nu sâmbătă, nu duminică până la 13:00 (se poate schimba în library.json → careBusy). Atunci:
  · caută acorduri adânc: până la 150 de cântări pe tură, mai multe foi de acorduri, și pe alte site-uri după titlu și
    după primul vers;
  · ✍️ corectează cu AI diacriticele, greșelile și cratima (întâi cântările scrise fără diacritice, 40 pe tură) și le pune
    în lista „Vezi și aplică”. Fiecare cântare e verificată o dată.
  În orele bisericii face doar cântările scrise chiar atunci și ce ceri cu „Verifică acum”. Butonul din Editor rămâne.
  (`careFreeTime`, `CARE_BUSY`, `aiFixBody` în server.js; `deep` în chords.js)

## 2026-12-07 · 🕯 Monologul și poezia nu se mai aprind din greșeală · 2026.12.7.20
- **Înainte:** la un monolog sau o poezie, orice etichetă de pe slide schimba fundalul viu. Un nume („BUNICA”, „JOSH”)
  îl ducea la jumătate, iar „FINAL” îl aprindea la maximum. La monologul bunicii, de exemplu, fundalul exploda exact
  la „(lumina se stinge)”. Un slide fără etichetă după „Lumina” întorcea fundalul la presetul lui.
  **Acum:** la momentele care nu sunt cântări (monolog, poezie, citire) contează doar cuvintele de cotitură:
  „Liniște / Întuneric / Tăcere / Singurătate” și „Lumina / Speranță / Răspuns / Cotitură”. Celelalte etichete nu
  schimbă nimic. Ultima cotitură ține până la următoarea: după „Lumina”, slide-urile fără etichetă rămân luminate.
  La cântări, „Final” rămâne momentul mare, ca înainte.

  Pe programul concertului (pe acest MacBook) am pus și fundalurile vii pe momentele care nu aveau fundal. Cântările
  cu fundalurile SFL au rămas neatinse. Ioan 1 are acum „Liniște” pe primele două slide-uri și „Lumina” la „Lumina
  luminează în întuneric”. Copia de dinainte: `Documents/Betleem/copie-fundaluri-inainte-de-intrupare-2026-12-07.json`.

  **Neverificat:** pe Mac mini și pe proiector.
  (`viu.js`: `turnEnergy` nou; `stageOf` caută înapoi ultima cotitură la momentele care nu sunt cântări.)
## 2026-12-07 · 🕯 Fundaluri vii pentru monolog și poezie: Fereastra și Lumânarea · 2026.12.7.19
- **Înainte:** fundalurile vii urmau doar secțiunile cântărilor. Un monolog sau o poezie stătea pe un fundal care nu
  se schimba deloc.
  **Acum:** sunt două scene noi, făcute să servească actorul: aproape negre, foarte lente și fără text.
  - **7 · Fereastra (monolog):** o cameră întunecată, ninsoare după o fereastră cu o cruce în ramă și lumina rece a
    lunii pe podea. La cotitură intră în fereastră o lumină caldă, care umple camera prin ea, iar umbra crucii cade
    pe podea.
  - **8 · Lumânarea (poezie):** o singură flacără care tremură în întuneric. La cotitură lumina ei crește și umple tot.

  **Cotitura o dă operatorul din slide:** momentul din program are două slide-uri, „Liniște” și „Lumina” (pot fi
  goale). Când actorul ajunge la cotitură, operatorul apasă slide-ul următor și fundalul trece încet, în vreo două
  secunde, de la rece la cald. Barele LED colorează și aceste scene de jos, ca pe celelalte. Momentele fără etichete
  rămân pe „Moment”-ul din preset.

  **Neverificat:** pe Mac mini și pe proiector.
  (`viu.js`: scenele `fereastra` și `lumanare`, iar `sectionEnergy` cunoaște Liniște / Lumina. `stageOf` citește
  eticheta slide-ului și la momentele care nu sunt cântări. Presetele: miscare-7, miscare-8.)
## 2026-12-07 · Click + Guide automat: click-ul și ghidul noi (A1) și harta de tempo (A2) · 2026.12.7.18
- **Înainte:** Click + Guide (din harta cântării sau dintr-o înregistrare) bătea pătrimi la tempo fix, cu sunetul ales
  în mixer, și spunea numele secțiunii cu o măsură înainte. Click-ul de pe track-uri știa doar un tempo și o măsură
  pentru toată cântarea; o măsură de 2/4 strica accentul de după ea. Rigla număra măsuri egale.
  **Acum:**
  - **Click-ul și ghidul făcute de aplicație** (`public/click-guide.js`) urmează regulile din `docs/CLICK-GUIDE-AUTO.md`:
    - sunetul nou **„Profesional”** (−5 dBFS, sus pe 1);
    - până la 104 BPM bate optimi, peste 104 pătrimi; în 6/8 accentul cade pe 1 și pe 4;
    - ghidul spune numele pe 1 din măsura dinainte, apoi „2, 3, 4” (două măsuri când măsura e mai scurtă de 1,4 s);
    - un nume lung acoperă numerele de sub el; vocile sunt aduse la −14 dBFS;
    - fișierele se numesc „… - 00 Click (Reverb).wav” și „… - 00 Guide (Reverb).wav”, ca să nu se confunde cu cele
      din pachet; cele vechi făcute de aplicație („… - Click.wav”) sunt înlocuite.
  - **Harta de tempo a cântării** (`song.trackMap`):
    - schimbări de tempo (sărituri și treceri treptate) și măsuri diferite (2/4, 7/8 într-o cântare de 4/4);
    - vine singură din importul Ableton (.als), când setul are schimbări de tempo;
    - cu hartă, click-ul din motor pune accentul pe 1-ul fiecărei măsuri, iar rigla, ora „măsura.timp” și lipirea
      secțiunilor urmează harta;
    - pe rândul cântării: BPM-ul hărții, **„⚠ 127 (era 128)”** când diferă de bibliotecă, măsura dacă nu e 4/4,
      ↝ pentru schimbări de tempo, ⌇ pentru schimbări de măsură (cu „unde” la mouse).
  - Fără hartă, totul merge ca înainte.

  Verificat pe hub-ul de test cu o hartă de mână (90 → 120 la măsura 17, o măsură de 2/4 la 9): rigla, avertismentul,
  track-urile făcute în pagină; fără erori. **Neverificat cu urechea și pe placa bisericii.** Etapele A3–A6 (analiza
  automată a tempoului și a măsurii, propunerea la import) **nu sunt făcute**.

## 2026-12-07 · MD&TRACK: bucăți pe track-uri — muți, tai, scoți, repeți (punctul 9, pasul 4) · 2026.12.7.17
- **Înainte:** un track se putea doar tăia la începutul și la finalul cântării de pe cronologie, sau se putea pune pe mut.
  Ca să scoți un pasaj, să muți o intrare sau să repeți un refren trebuia să editezi fișierul în alt program.
  **Acum:** butonul **„✂ Bucăți”** din bara cronologiei arată fiecare track al cântării ca un rând de bucăți:
  - **Muți o bucată:** o tragi (pe bătaie; cu Alt, liber).
  - **Scurtezi o bucată:** tragi de margini.
  - **Tai o bucată în două:** dublu-clic.
  - **Scoți o bucată:** Delete; acolo rămâne liniște.
  - **Clic dreapta:** taie aici, repetă bucata imediat după ea, scoate bucata, readu track-ul întreg.

  Cum se păstrează:
  - **Originalul nu se atinge.** Aplicația face din bucăți un WAV nou, pe care motorul îl cântă ca pe orice track. Pe
    cântare se țin originalul (`src`) și bucățile (`clips`).
  - „Anulează” merge, iar „Readu track-ul întreg” pune originalul înapoi.
  - Fiecare WAV făcut rămâne în media, ca „Anulează” să aibă la ce să se întoarcă.
  - Track-urile netăiate rămân exact ca înainte, iar cu butonul oprit nu se schimbă nimic.

  **Neverificat cu urechea și pe placa de sunet a bisericii.**

## 2026-12-07 · MD&TRACK: ghidul înregistrat sau adăugat pe cronologie (punctul 9, pasul 3) · 2026.12.7.16
- **Înainte:** ghidul vorbit al unei cântări se putea face doar automat (Click + Guide, din hartă sau din înregistrare)
  sau încărcat ca fișier din mixer („＋ Track-uri”). Directorul muzical nu își putea înregistra propria voce peste cântare.
  **Acum:** pe cronologie, o cântare cu track-uri și fără ghid are pe bloc „🎙 Ghid”. Același meniu e și în clic dreapta
  pe cântare. Din el poți:
  - **🎙 Înregistrez ghidul cu microfonul:** cântarea pornește de la cursor, fără numărătoare. Spui cue-urile în
    microfonul MD (cel ales în Rutare; altfel microfonul obișnuit). Spațiu = gata, Esc = renunți. Spațiul nu schimbă
    slide-ul cât se înregistrează.
    - Vocea e pusă pe timpul cântării după ceasul audio, nu după când a ajuns în pagină.
    - Devine un track nou, „Guide (voce)”, ca un rând sub cântare. Celelalte ghiduri trec pe mut.
    - „Anulează” o scoate.
  - **🎙 Reînregistrez de la cursor:** înlocuiește doar bucata peste care vorbești, cu treceri de 10 ms. Restul ghidului
    rămâne.
  - **📄 Pun un fișier de ghid…**
  - **✦ Click + Guide**, cele automate care existau.

  Ce nu se schimbă:
  - Nimic nu pornește fără să alegi din meniu. Fișierul vechi rămâne în media.
  - Motorul de redare e același.
  - Viteza trebuie să fie 100 %. O săritură în cântare oprește înregistrarea acolo.
  - **Neverificat cu un microfon adevărat și pe placa de sunet a bisericii:** întârzierea microfonului e cea raportată
    de browser.

## 2026-12-07 · ✨ Fundaluri vii: șase scene care urmează cântarea și barele LED · 2026.12.7.15
- **Înainte:** Studio fundal viu avea o singură scenă (Lumină divină). Era la fel de aprinsă toată cântarea și nu
  știa nimic de luminile din sală.
  **Acum:** sunt **șase scene**, toate cu aceeași semnătură: negru adânc și lumină aurie.
  Toate spun povestea Întrupării: Lumina coboară în lume.
  1. **Lumina cerească:** Lumină divină de până acum. La momentul mare, raza ajunge până jos și luminează pământul.
     Cele două presete vechi au rămas neschimbate.
  2. **Lumea de mătase:** satin negru în valuri, cu o lumină care trece peste falduri.
  3. **Steaua Betleemului:** cer de noapte, nori și o stea care crește. Raza ei coboară pe un staul mic, la orizont,
     cu o lumină caldă în ușă.
  4. **Particule fără sfârșit:** panglici de praf auriu care, la momentul mare, se dau în lături ca o cortină în
     jurul unei lumini.
  5. **Crucea de lumină:** crucea se desenează din lumină, încet, deasupra norilor. Versurile stau jos.
  6. **Sărbătoarea:** explozii de scântei aurii cu dâre și o rază de lumină.

  **Nu toate efectele deodată:** fiecare scenă e liniștită în strofe și își are momentul mare în refren și la final.
  Scena citește asta singură din eticheta slide-ului de pe ecran. Înainte de cântare sau cu ecranul gol e aproape
  întuneric.

  **Barele LED:** când pornește o scenă de lumini cu culoare (Roșu, Albastru…), fundalul se luminează de jos, ca
  materialul, în aceeași culoare. Când barele pulsează pe o secțiune („puls pe timp”) sau schimbă două culori,
  fundalul face la fel, în același tempo. „Stins”, „Scenă” și „Sala” nu colorează nimic.

  **Studio:** alegi scena și reglezi:
  - Intensitate (cât de mare e momentul), Moment, Forța luminii, Viteza, Particule, Adâncime, Blur, Contrast,
    Luminozitate, Zona versurilor și Bare LED (cât colorează);
  - unde stau versurile: centru sau jos;
  - unde e sursa de lumină: o tragi cu mouse-ul pe imagine, iar dublu-clic o pune la loc.

  Previzualizarea buclei are pauză, derulare și **Reia**: vezi reluarea, iar crucea se desenează din nou. Butoanele
  **Probă** (Liniște / Strofă / Refren / Final) și **Bare LED** (o culoare, cu sau fără puls) arată cum va fi în
  concert, fără să atingă ecranele. Cele 6 scene vin gata făcute la Fundaluri (miscare-1… miscare-6).

  **Neverificat:** pe Mac mini, pe proiectorul Epson și cu barele LED reale. Pulsul fundalului numără de la începutul
  secțiunii, nu de pe track-uri, deci poate să nu cadă perfect pe bătaia barelor.
  (`public/viu.js`: `KINDS`, `shaderOf`, `sectionEnergy`, `stageOf`, `ledAt`, `mount().live/force/pause/seek/replay`;
  `main.html` și `client.js` dau starea fundalului; Studio în control.html.)
## 2026-12-07 · 🪄 Biblioteca se îngrijește singură (fără comenzi) · 2026.12.7.14
- **Înainte:** în Unelte erau 5 comenzi de apăsat de mână: Unește dublurile, Pregătește toată biblioteca, Curăță
  etichetele, Nume standard, Caută acorduri pentru toată biblioteca. Tonul unei cântări se lua după primul acord
  (o piesă în Sol care începe pe Mi minor, sau are un Sol minor trecător, ieșea „Em” / „Gm”).
  **Acum:** le face singură, în fundal (la 4 minute după pornire, apoi la 6 ore, și la jumătate de minut după ce
  scrii o cântare), niciodată cât e ceva pe ecranul din sală:
  · pregătirea (semnele de pe site-uri, literă mare, nume) se face singură, ca până acum;
  · o cântare scrisă acum (ultimele 2 zile) fără acorduri: le caută pe internet (Resurse Creștine și alte site-uri, după
    titlu și primul vers) și le pune pe toată piesa, cu mesaj și „Anulează”;
  · restul așteaptă într-o listă: mesajul „🪄 Am pregătit pentru bibliotecă: … · Vezi și aplică”. Bifezi și
    „Aplică ce e bifat” (o copie a bibliotecii se păstrează); ce debifezi nu mai e propus. În listă: acorduri găsite
    pentru cântări mai vechi, acordurile pe toate strofele, tonul greșit major/minor, dublurile;
  · tonul se citește din toate acordurile (I, IV, V, cu ce începe și cu ce se termină piesa); o cântare fără ton îl
    primește singură.
  În Unelte au rămas doar „🪄 Biblioteca se îngrijește singură · N de aplicat…” și „Verifică acum”. Oprit din
  Setări → „Îngrijește singur biblioteca”. Ce e în programul deschis nu se schimbă singur.
  (`careRun`, `careApply`, `careSoon` în server.js; `detectKey` în song.ts; `careNews`, `careShow` în control.html)
  Căutarea de acorduri pe internet nu a putut fi încercată aici (fără internet în mediul de test).

## 2026-12-07 · 🖼 Fundalurile umplu tot panoul · 2026.12.7.13
- **Înainte:** când panoul de fundaluri era mărit (pozele pe mai multe rânduri), pozele aveau lățime fixă și în
  dreapta rămânea un spațiu gol.
  **Acum:** pozele se întind pe toată lățimea panoului; zoom-ul alege cât de mici pot fi, nu lasă loc mort.

## 2026-12-07 · MD&TRACK: curba de volum pe fiecare track (punctul 9, pasul 2) · 2026.12.7.12
- **Înainte:** un track avea un singur volum, cel din mixer, pe toată cântarea. Ca să cobori doar pad-ul în strofa 2
  sau tobele la un pasaj liniștit, trebuia să muți faderul cu mâna, în timp real, de fiecare dată.
  **Acum:** butonul „〰 Volum” din bara cronologiei are trei stări: oprit → **pe program** (curba de la pasul 1) →
  **pe track-uri**. Pe track-uri, fiecare track al cântării are rândul lui (mai înalt, cu numele scris) și linia lui:
  clic = un punct, tras (pe bătaie, Alt = liber), dublu-clic = scos; clic dreapta pe cântare = „Fără curbele
  track-urilor”. Curba unui track ține de **cântare** (nu de programul de azi): merge cu ea în orice program și se aude
  **și cu cronologia oprită**, ca parte din aranjament. Fără puncte, nimic nu se schimbă. Nu urcă niciodată peste
  nivelul din mixer; se înmulțește cu curba programului și cu fade-urile. ⌘Z / „Anulează” o iau înapoi.
  **Neverificat cu urechea și pe placa de sunet.**

## 2026-12-07 · 🖼 Dosarele din Fundaluri nu mai sunt acoperite de poze · 2026.12.7.11
- **Înainte:** când panoul de fundaluri era scund, rândurile de dosare („Fundaluri 140”, „Lumina a coborât în lume 33”)
  se striveau până la câțiva pixeli și pozele treceau peste ele.
  **Acum:** rândurile de dosare au mereu înălțimea lor; doar pozele de dedesubt se micșorează și se derulează.

## 2026-12-07 · ✨ Fundal viu „Lumină divină” + Studio fundal viu (4K, desenat pe loc) · 2026.12.7.10
- **Înainte:** fundalurile erau doar poze sau filme. Un film 4K nu se putea regla (lumina, viteza, particulele erau
  cum le-a făcut cine l-a randat) și ocupa zeci de MB pe fiecare calculator.
  **Acum:** la Fundaluri e butonul **☀ Fundal viu** (Studio fundal viu). „Lumină divină” se desenează pe loc, pe
  placa video, la rezoluția ecranului (4K pe un ecran 4K): o lumină aurie foarte puternică, raze care se deschid
  încet, voaluri de mătase care dansează în jurul ei, fum, particule aurii care vin din lumină spre tine. Totul
  într-o buclă de 15 secunde fără cusătură. În studio reglezi lumina, viteza, densitatea particulelor,
  luminozitatea, cât de calmă rămâne zona versurilor, culoarea și calitatea. Pornești sau oprești razele, voalurile,
  fumul, particulele și „lumina respiră”, cu previzualizare care se mișcă și un text alb de probă. **Salvează
  preset** face un fișier mic `.viu` printre fundaluri (cu ✨). Se pune pe cântări și secțiuni ca orice fundal și se
  sincronizează între calculatoare. **Salvează și pune pe ecran** îl schimbă pe proiector pe loc. Vin două gata
  făcute: **Lumină divină** și **Lumină divină – centru liber** (lumina vine de sus, din afara ecranului, iar
  mijlocul rămâne liber pentru versuri). Stabilitate: cel mult 30 de cadre pe secundă. Pe „Automat” mărimea scade
  singură dacă acel calculator nu ține pasul (pe M1 Pro: 10 ms un cadru la 1080p, 38 ms la 4K). Nu se desenează
  cât fereastra e ascunsă. Un ecran fără WebGL rămâne negru sub versuri.
  (`public/viu.js`; `.viu` în server.js: TYPES, MEDIA_EXT, bgNames, installBundled, upload cu verificare JSON și
  `live.viuRev`; `paintBackground` în client.js; miniaturi în glass.js și control.html)
## 2026-12-07 · MD&TRACK: curba de volum pe cronologie (punctul 9, pasul 1) · 2026.12.7.9
- **Înainte:** pe cronologie puteai face fade-in și fade-out la capetele unei cântări, dar nu puteai coborî volumul la
  mijloc (de ex. mai încet sub o rugăciune peste muzică, apoi iar tare la refren) decât cu mâna pe fader, în timp real.
  **Acum:** butonul **„〰 Volum”** din bara cronologiei. Pornit: clic pe track-urile unei cântări pune un punct pe
  curba de volum (și chiar pe linie), îl tragi (sus = tare, jos = încet; se prinde pe bătaie, Alt = liber), dublu-clic
  îl scoate; clic dreapta pe cântare = „Fără curba de volum”. Sub cursor scrie nivelul („28 % · −11,1 dB la 0:42”).
  Curba ține de momentul din program (se sincronizează între calculatoare, ⌘Z o anulează), nu urcă niciodată peste
  nivelul din mixer și se înmulțește cu fade-urile. **Se aude doar cu cronologia pornită**; oprită, MD&TRACK merge
  exact ca înainte. Tot aici: textul de sub cursor din bara cronologiei nu mai rupe bara pe două rânduri (cronologia
  sărea câțiva pixeli în jos în timp ce trăgeai). **Neverificat cu urechea și pe placa de sunet.**

## 2026-12-07 · Teste: `npm test` nu se mai agață la final (publicarea nu mai rămâne blocată)
- **Înainte:** uneori (cam 1 din 30 de rulări, mai des când Mac-ul era ocupat) un fișier de teste, de obicei
  `beat.test.js`, trecea toate testele și apoi nu se mai închidea niciodată: 0% procesor, ore întregi. Publicarea
  aștepta după el la nesfârșit; oprit de mână, fișierul apărea ✖ și publicarea se oprea. Cauza e în Node 26 (V8),
  nu în codul nostru: la `--test-force-exit` firul principal se închide și așteaptă firele de fundal, iar un fir
  care compila cod în fundal (Sparkplug) aștepta ca firul principal să curețe memoria — se așteaptă unul pe altul.
  **Acum:** `npm test` pornește cu `--no-concurrent-sparkplug` (codul se compilează pe firul principal, deci nu mai
  are cine să aștepte). Încercat: fără ea 2 agățate din 72 de rulări, cu ea 0 din 120. Doar testele se schimbă;
  aplicația și Reverb pe calculatoare rulează exact ca înainte.

## 2026-12-06 · Teste: hub-urile de test nu se mai încurcă între ele când rulează două seturi de teste odată
- **Înainte:** șase fișiere de teste porneau un hub pe un port fix (4575, 4583, 4588, 4593, 4599, 4605). Când două
  sesiuni rulau testele în același timp (de ex. una publica și alta verifica), al doilea hub nu putea porni, iar
  testul vorbea cu hub-ul celeilalte rulări. Picau la întâmplare: „Verifică AI-ul local”, formele de undă din
  MD&TRACK, și o dată o rulare a rămas agățată.
  **Acum:** fiecare hub de test primește un port liber ales la întâmplare (par, cu cel de după liber pentru ușa de
  trimis), iar testele așteaptă pornirea hub-ului până la 15 s în loc de 6 s. Doar testele s-au schimbat; aplicația e
  la fel.

## 2026-12-07 · 🖥 „Deschide pe ecran” deschide mereu ceva · 2026.12.7.8
- **Înainte:** dacă Scena (sau Sala) nu avea un monitor al ei (de exemplu acasă, doar cu laptopul, sau doar cu
  proiectorul pentru sală), butonul „Deschide pe ecran” nu deschidea nimic; apărea doar un mesaj jos, ușor de ratat.
  **Acum:** când apeși butonul, ecranul se deschide oricum, ca fereastră mică lângă program (niciodată peste sală).
  Ecranele care se deschid singure (la pornire) urmează în continuare regula veche: nu acoperă sala.
  (`wantScreen`, `asked`, `_small` în server.js; control.html trimite `wantScreen` la buton)

## 2026-12-07 · 🧭 Linia roșie din „Tot programul” se oprește la pauză · 2026.12.7.8
- **Înainte:** linia roșie (unde e programul acum) mergea după ceas cât timp piesa era pe ecran, chiar dacă track-urile
  erau puse pe pauză.
  **Acum:** cât timp piesa de pe ecran are track-urile încărcate, linia roșie (și Trecut / Rămas) stă unde sunt
  track-urile: la ❚❚ și ■ se oprește, la ▶ merge mai departe. Fără track-uri încărcate merge după ceas ca înainte.

## 2026-12-07 · 🖥 Ecranele: colțuri drepte, iar Reverb rămâne în față · 2026.12.7.7
- **Înainte:** pe Mac, ferestrele ecranelor (sală, scenă, laterale) aveau colțurile rotunjite ca orice fereastră macOS,
  așa că în colțuri se vedea desktopul de dedesubt. Când deschideai un ecran pe alt monitor, Reverb trecea în spate și
  venea în față altă aplicație deschisă.
  **Acum:** pe Mac, ecranele sunt mereu fereastra Reverb fără margini, cu colțuri drepte, peste tot monitorul. Când
  se deschide un ecran, fereastra programului rămâne în față (doar dacă Reverb era deja în față; nu fură ecranul altor
  aplicații). NEVERIFICAT încă pe Mac (de confirmat de proprietar). (`coverFor`, `keepFront`, `openExtra` în server.js)

## 2026-12-07 · ✨ „Hârtie”: literele creponate, fără foaia albă · 2026.12.7.6
- **Înainte:** stilul ✨ Hârtie punea o foaie albă mototolită peste fundal (nici nu acoperea tot ecranul, se vedea
  fundalul pe margini), cu literele negre pe ea.
  **Acum:** nu mai e foaie albă. Literele însele sunt din hârtie mototolită (creponate: albe, cu cute și umbră),
  direct pe fundalul piesei. Cuvântul accentuat iese roșiatic. (`kinetic.js`, stilul `hartie`)

## 2026-12-07 · ⏭ Track-urile merg mai departe în cântarea următoare (ca în Ableton) · 2026.12.7.5
- **Înainte:** pe track-uri vedeai doar cântarea încărcată. La altă cântare treceai din lista din stânga sau din
  programul de sus, iar cu două degete spre dreapta te opreai la sfârșitul piesei.
  **Acum:** la sfârșitul cântării, dacă tragi mai departe cu două degete spre dreapta, apare „Urmează: <cântarea>”
  (se umple cât tragi), iar încă puțin o deschide; spre stânga, cântarea de dinainte. Eticheta se poate și apăsa.
  Dacă ciupești în afară (micșorezi) când se vede deja toată cântarea, se deschide sus **Tot programul**: toate
  piesele grupate, de la distanță; clic pe una o deschide jos. Cât timp merg track-urile nu sare (spune „Oprește întâi”).
  (`laneOver`, `goSong`, `edgeTab` în control.html)

## 2026-12-07 · ⏱ Pauza oprește și click-ul · 2026.12.7.4
- **Înainte:** la ❚❚ (sau ■) pe track-uri, click-ul (metronomul) mergea mai departe singur.
  **Acum:** ❚❚ și ■ opresc și click-ul. Butonul ♩ rămâne aprins („pregătit”), iar la următorul ▶ click-ul pornește
  din nou, prins pe track-uri. Ca să nu mai pornească, apeși ♩ (se stinge). (`metHold`, `metWait` în control.html)
## 2026-12-07 · 🖥 Ecranele laterale (al treilea ecran, și un televizor AirPlay)
- **Înainte:** în Ecrane → „Ecrane în plus” (Hol, Stream, Altă sală) puteai doar deschide un ecran în browser sau copia
  linkul; nu se punea singur pe tot ecranul pe un monitor al calculatorului, deci nici pe un televizor AirPlay.
  **Acum:** tipul nou **Laterale** arată fundalul sălii (poza / video-ul piesei) fără versuri. Butonul 🖥 de lângă orice
  ecran în plus îl pune pe tot ecranul, pe monitorul ales (și pe un televizor AirPlay legat ca „monitor separat”).
  Betleem ține minte monitorul după nume: când televizorul se reconectează sau aplicația repornește, ecranul revine
  singur. NEVERIFICAT încă pe un televizor AirPlay real (de confirmat de proprietar).

## 2026-12-07 · ✨ Stilul de concert se vede și în editorul de slide
- **Înainte:** în editorul de slide (dublu-clic pe slide), cu Tranziția pe un stil ✨ (Editorial, Crep…), previzualizarea
  arăta textul simplu (Montserrat); stilul se vedea doar pe ecranul din sală, deci fără proiector nu știai cum arată.
  **Acum:** previzualizarea din editor desenează stilul exact ca sala (fontul, accentul, liniile, hârtia, mișcarea în
  ritmul piesei); schimbi stilul din meniu și se vede pe loc. „▶ Vezi stilul” îl arată încă o dată. Când dai clic să
  scrii, revine textul simplu ca să-l poți edita.
  Și secundele de lângă Tranziție nu mai sunt blocate la un stil ✨: devin viteza lui — Rapid (×2), Ritmul piesei
  (0,5 s, ca înainte), Lent (½), Foarte lent (¼) — în editor și pe ecranul din sală.
  La **Puls**, textul nu mai „respiră” pe fiecare bătaie după ce a intrat (obosea ochii): cuvintele sar în ritm, apoi stau.

## 2026-12-07 · 🧭 Ghidul aplicației (calculator + telefon) · 2026.12.7.4
- **Înainte:** nu exista un ghid; o biserică nouă deschidea aplicația fără să știe unde e fiecare lucru.
  **Acum:** la prima deschidere (instalare nouă, fără program) apare „Bun venit în Reverb”: ideea aplicației în 4 zone,
  apoi **Arată-mi unde e totul** (pas cu pas, evidențiază fiecare buton) sau **Sar peste**. Pe calculator se redeschide
  din **Ajutor → 🧭 Ghidul aplicației**; pe telefon din butonul **Ghid** de sus (apare singur o dată, la prima intrare).
  Bisericile care au deja program nu îl văd singur. Esc / săgeți / Enter merg și ele.
  (`public/tour.js` = `apps/web/tour.js`, `rvGuide` în control.html și apps/web/index.html)

## 2026-12-07 · 🔁 Același Reverb pe mai multe calculatoare (Pasul R1 + R2) · 2026.12.7.4
- **Înainte:** o biserică avea un singur calculator legat de Reverb online; o cheie nouă (de ex. pentru laptop) o oprea
  pe cea a Mac mini-ului. Doar programul și cântările se sincronizau.
  **Acum:** în Reverb online (coordonator, Planificare → ＋ Serviciu → unelte) **＋ Alt calculator** face o cheie pentru
  laptop fără să o oprească pe a bisericii, plus lista „Calculatoare legate” (⛪ biserica, 💻 laptopuri, „scoate”).
  Doar calculatorul bisericii își dă adresa telefoanelor. Pe lângă program și cântări se sincronizează acum și
  **aspectul**: folderele de fundaluri, aspectul slide-urilor (sală + scenă), look-urile, aranjările de scenă, scenele de
  lumini, macro-urile, mesajele, props. Rămân pe fiecare calculator: monitorul ales, culoarea proiectorului, aranjarea
  aleasă pentru ecranul de scenă. Cât timp sala e folosită (slide schimbat în ultimele 3 min), aspectul ecranelor venit
  de la alt calculator așteaptă; copie de siguranță înainte (cel mult o dată pe oră).
  (`mergeDoc` + `syncSettings` în reverb-sync.js, `settings` în server.js, tabelul `church_settings`, `hub_devices.main`;
  test `test/settings-sync.test.js`)

## 2026-12-07 · ⏭ Continuitate între piese
- **Înainte:** la ultimul slide al unei piese, lista de slide-uri se oprea acolo; săgeata → ducea pe slide-ul gol al
  piesei următoare (încă o apăsare până la primul vers), iar lista rămânea pe piesa veche.
  **Acum:** sub ultimul slide apare „⏭ Urmează: <piesa următoare>” cu slide-urile ei (un clic = pe ecran, lista trece pe
  ea). Când ecranul trece la momentul următor, lista vine după el. De la o piesă direct la altă piesă, → duce drept pe
  primul vers (fără slide-ul gol); după predică / anunțuri, piesa începe tot pe slide-ul gol. ← găsește și acum golul.

## 2026-12-06 · ✨ Stiluri de concert: afișele mai mari, accentul înainte de virgulă · 2026.12.7.1
- **Înainte:** la Crep / Hârtie / Colaj un rând scurt creștea cel mult de 2,4 ori; dacă fontul se încărca după prima
  măsurare, rândurile rămâneau mici. `*De ce*,` (stea urmată de virgulă) nu închidea accentul: tot restul ieșea colorat.
  **Acum:** rândurile scurte se fac cât tot ecranul (cât încap pe înălțime), se măsoară din nou după fontul stilului, iar
  accentul se închide și înainte de , . ! ? și se deschide și după ghilimele.

## 2026-12-06 · Teste: testul Z3 de zone nu mai pică la întâmplare
- **Înainte:** testul Z3 (zone + MD&TRACK) aștepta pauze fixe (de ex. 200 ms după ce se închide pagina) pe portul fix
  4583. Când Mac-ul era ocupat, pica uneori și oprea publicarea unei actualizări (s-a întâmplat la 2026.12.5.6).
  **Acum:** testul așteaptă exact ce trebuie să vină (până la câteva secunde) și folosește un port ales la întâmplare.
  A trecut de 20 de ori din 20 cu alte două suite de teste pornite în paralel, și durează ~0,5 s în loc de ~8 s.
  Doar testul s-a schimbat; aplicația e la fel.

## 2026-12-06 · ✨ Stiluri de concert: Crep ca un afiș, Lumină mai rărită, + Hârtie, Editorial, Colaj · 2026.12.6.6
- **Înainte:** Crep era Montserrat gros și lățit; Lumină avea litere subțiri; erau 6 stiluri.
  **Acum:** **Crep** e ca un afiș: litere înalte și înguste (Bebas Neue), fiecare rând cât tot ecranul, tipar granulat
  fin și o umbră aurie puțin decalată. **Lumină**: majuscule groase, foarte rărite, un vers = un rând. Trei stiluri noi:
  **Hârtie** (tot ecranul pânză albă mototolită, text negru gros, ștampilat pe bătaie, accent roșu închis),
  **Editorial** (serif crem și auriu, între două linii fine, aerisit) și **Colaj** (fâșie de hârtie ruptă pe negru,
  litere tipărite, cuvântul-cheie uriaș în contur în spate). Literele se măsoară din nou după ce se încarcă fontul.

 (6 înfățișări, în ritmul piesei) · 2026.12.6.5
- **Înainte:** la Tranziție aveai Tăiere / Stingere / Trecere lină / Dizolvare și „🎬 Text animat” (cuvintele se mișcă,
  fontul rămâne cel al slide-ului). Un `*` în versuri apărea ca atare pe ecran.
  **Acum:** în același meniu (bara rapidă, slide-ul, inspectorul: pe slide, pe piesă sau peste tot) e și grupul
  **„✨ Stiluri de concert”**: **Clasic** (elegant, cuvânt cu cuvânt, accent în italic auriu), **Puls** (modern, rapid,
  majuscule care sar din mască, cuvântul-cheie subliniat cu auriu), **Cinema** (literă cu literă, apropiere lentă),
  **Ecou** (cuvântul-cheie uriaș, în contur, în spate), **Lumină** (o rază deschide fiecare rând), **Crep** (gros, lat,
  cu textură de hârtie; rândurile se „ștampilează” pe bătaie). Viteza vine din BPM-ul cântării; slide-ul vechi pleacă
  repede și cuvintele noi vin imediat, fără să apară dinainte. Literele românești sunt verificate (ș ț cu virgulă, Î Â).
  Cuvintele de accentuat se scriu în cântare între stele: `*Lumina*`; pe celelalte ecrane (sală cu alt stil, scenă,
  telefoane) stelele nu se văd. Fără stele, stilul alege singur un cuvânt-cheie pe slide. Implicit nu se schimbă nimic.

## 2026-12-06 · 🎬 Text animat pe ecranul din sală (K2) · 2026.12.6.4
- **Nou:** la Proiecție → Tranziție, grupul „🎬 Text animat”: **Automat (după secțiune)** (strofa calm, pre-refrenul se
  descoperă, refrenul cu lumină aurie, bridge dramatic) sau un singur stil pentru tot (Cinematic, Descoperire, Lumină
  aurie, Refren amplu, Literă cu literă, Dramatic, Respirație). Cuvintele vechi pleacă cu un mic blur, cele noi vin cuvânt
  cu cuvânt, ca într-un video de versuri. Implicit rămâne Tăiere (ca înainte); nimic nu se schimbă până nu alegi.
  (`kinetic()` în main.html, nivelul `LEVELS.video` în kinetic.js; `tr: 'kin' | 'kin:NUME'` în cleanDisplay)

## 2026-12-06 · 🧩 Scena „pro” + aranjările din ProPresenter · 🎚 Auto marchează toată cântarea · 2026.12.6.3
- **Nou (Scenă → Aranjează):** fiecare element are acum Font, Mărime „cât încap în casetă” (literele cresc și scad
  singure), MAJUSCULE, Chenar (grosime + culoare), Colțuri, Rotire (90°/180°/270°), Opacitate, poziție și mărime exacte în
  %. Elemente noi: **Secțiunea următoare**, **Dreptunghi (culoare)**; Secțiunea poate avea fundal în culoarea ei; Numărul
  slide-ului poate arăta câte au mai rămas sau totalul.
- **Nou:** butonul **„Din ProPresenter”** (lângă Aranjează) aduce aranjările de scenă din ProPresenter ca aranjări noi
  („… (ProPresenter)”); cele de aici rămân. Verificat pe cele 7 ale bisericii (Configuration/Stage).
- **Înainte:** Auto (secțiuni + slide-uri) punea doar ce înțelegea din ghidul vorbit; dacă Whisper prindea doar primele
  anunțuri (Why God: Intro, Verse 1), restul cântării rămânea gol. **Acum:** când vocea a găsit ceva și s-a oprit înainte
  de 70% din cântare, restul se completează din pauzele ghidului, cu numele în ordinea cântării (siguranță mică, le vezi
  în propunere înainte să salvezi). (`fillGaps` în cue-map.js, cu test)

## 2026-12-06 · 📁 Media: Anunțuri, Predici, Motion pe categorii · 2026.12.6.2
- **Înainte:** rândul de foldere apărea doar dacă exista vreun folder; un singur nivel; toate filmele stăteau în Fundaluri.
  **Acum:** rândul de foldere e mereu acolo, cu **Anunțuri** și **Predici** (poze doar pentru un slide, nu apar printre
  fundaluri). Foldere cu subfoldere („Motion › Cathedral”). Butonul **„Aranjează N filme”** pune filmele fără folder în
  Motion, pe categorii după pachet; nimic nu se mută singur, doar la apăsare. Fundaluri (fără folder) arată ca înainte.

## 2026-12-06 · 🎨 Culoarea proiectorului (Peștera: albul ieșea verde) · 2026.12.6.1
- **Nou:** butonul 🎨 lângă „SALĂ” deschide „Culoarea proiectorului”: Roșu / Verde / Albastru (30–130%) și Resetează.
  Corectează doar imaginea din sală (tot ecranul: text, fundaluri, filme), nu ecranul operatorului. Pornit doar dacă
  muți un cursor; implicit totul la 100% = ca înainte. (`colorFix` în server.js → `display.main.fix`; `colorFix()` în main.html)

## 2026-12-06 · Ecranul de scenă: cuvintele nu se mai rup, acordurile stau pe silabă · nepublicat încă
- **Înainte:** un cuvânt cu acord la mijloc („neînce·tat”) se rupea în două, cu spațiu în el, și literele cu acord săreau
  mai jos de rând. **Acum:** cuvântul rămâne întreg; dacă acordul e mai lat decât silaba, o liniuță subțire leagă cele
  două bucăți. Rândul se rupe doar între cuvinte. (`chordLineToHtml(…, words)` în song.ts, cu test; stage.html, stagelayout.js)
- **Înainte:** la predică, slide-ul cu poză stătea într-o casetă mică a aranjării, tăiat sus și peste titlu.
  **Acum:** un slide cu poză (prezentarea predicatorului) umple tot ecranul de scenă; ceasul, timpul și mesajul rămân
  deasupra. La cântări aranjarea rămâne cum e. (`renderStage` în stagelayout.js, `.sl-full`)
- **Nou:** aranjarea „Ecran mic: versuri cât încap” (titlu + timp sus, versurile și următorul pe tot ecranul).
  Telefoanele și foaia tipărită rămân ca înainte.

## 2026-12-05 (noaptea) · Reverb online: toată biblioteca în listă
- **„Cântări în program” și Muzică → Bibliotecă.** **Înainte:** lista arăta doar primele 80 de cântări (la Bibliotecă
  primele 200); restul, adică aproape tot ce trece de litera A, se găsea doar căutând. **Acum:** lista merge până la
  capăt: când ajungi jos se adaugă singure următoarele (80, respectiv 200), iar jos scrie câte mai sunt. După ce apeși
  ＋, lista rămâne unde erai (nu mai sare sus). Căutarea merge ca înainte.

## 2026-12-05 (seara) · Tema concertului: tablourile se mișcă, planul de lumini, textul animat (încă doar de văzut)
- **Fundaluri.** **Înainte:** cele 11 tablouri „Lumina a coborât în lume” erau doar poze într-o pagină. **Acum:** sunt
  bucle video de 10 secunde, fără cusătură, câte una pentru fiecare ecran: „Lumina 01 Noapte - centru / stanga /
  dreapta.mp4” … „Lumina 11 Val …” (33 de fișiere în Fundaluri, pe Mac mini). Nu sunt puse pe niciun moment: programul
  concertului rămâne fără fundaluri până se aprobă tema.
- **Lumini.** **Înainte:** planul în vigoare avea toate barele LED pe aceeași adresă (aceeași culoare peste tot), iar
  pagina propunerii vorbea de capete mobile și fum, pe care sala nu le are. **Acum:** docs/LUMINI-CONCERT.md are planul
  pentru concert, pe instalația reală (proiecție pe voal alb, catifea burgund, bare doar R/G/B, halogene, fără fum):
  trei adrese pentru barele de jos, 24 de scene de salvat în Bank 3–5 și trei mișcări lente (val stânga → dreapta, spre
  centru, respirație). Bank 1–2 (duminica) rămân neschimbate. Nimic nu e încă programat pe pupitru sau legat în Reverb.
- **Fundaluri în folder, din fișier (vine cu versiunea următoare).** **Înainte:** un program adus din fișier nu putea
  așeza fundalurile în foldere; cele 33 de bucle stau acum direct în Fundaluri. **Acum:** fișierul poate spune în ce
  folder intră fiecare fundal (`mediaFolders`); cel pentru „Lumina a coborât în lume” așteaptă deja în `adu`.
- **Text animat.** **Înainte:** cuvintele se schimbau doar cu cut / fade / crossfade / dissolve. **Acum:** există modulul
  `kinetic.js` cu opt feluri de a aduce cuvintele (același limbaj: aceeași curbă, aceeași direcție), dar **nu e legat de
  niciun ecran**: se vede doar în pagina temei. În sală, duminică, nimic nu e diferit.

## 2026-12-05 · 2026.12.5.11 · Concertul scris exact ca în document; fără fundaluri și fără lumini
- **Programul „Concert colinde actualizat” (pe Mac mini, adus prin `Documents/Betleem/adu`, cu copie înainte).**
  **Înainte:** cele 11 cântări aveau versuri și ordini din mai multe surse (ProPresenter, Planning Center, o variantă
  mai veche a documentului): Why God începea cu refrenul de două ori și nu ajungea la partea a doua, Noel avea altă
  împărțire a versurilor, la S-a născut Mesia lipsea pre-refrenul de după strofa 2, la Veniți să ne-nchinăm Lui strofa
  era în altă traducere; fiecare moment avea fundal, o scenă de lumini și lumini pe secțiuni „în tempo”.
  **Acum:** fiecare cântare e ca în lista de la sfârșitul documentului „CONCERT colinde BB 2026”: aceleași cuvinte,
  aceleași secțiuni, aceeași ordine și aceleași repetări (verificat cuvânt cu cuvânt, de program). Diacriticele sunt
  puse și unde documentul nu le are; răspunsurile corului sunt între paranteze, ca în document. Toate cele 22 de
  momente sunt fără fundal și fără lumini (fundalul momentului și al slide-urilor, scena momentului, luminile pe
  slide-uri); luminile legate de secțiunile cântărilor se scot la prima pornire cu 2026.12.5.11 (fișierul așteaptă în
  `adu`). Ce era înainte e în `library.backup-202612052055.json` și în `cache/concert-acum.json`.
  - Track-urile au rămas la toate. Secțiunile de pe track: la S-a născut Mesia sunt păstrate (cu cele mutate de mână),
    iar pre-refrenul nou e pus aproximativ și apare „de verificat”; la Lumina lumii (Revers) nu s-a schimbat nimic; la
    Why God și Noel erau făcute pe altă ordine, așa că au fost scoase și Reverb le caută din nou când deschizi cântarea
    în MD & Track.
  - Unde documentul nu e limpede, am ales așa: Veniți să ne-nchinăm Lui se termină cu refrenul o dată (mai sus în
    document scrie x2); la Prințul păcii refrenul e de două ori de fiecare dată („/: :/”), strofa 1 are 6 versuri (două
    sunt scrise de două ori în document) și slide-urile au 3 rânduri (versuri scurte); la Cum o piesă-n premieră nu mai
    apar repetarea ultimului vers din strofa 2 și „Slavă! Slavă! Slavă!” (nu sunt în document); Noel a rămas în
    tonalitatea din program (lista finală zice E; schimbarea ar muta și track-ul).
  - Ordinea momentelor din program nu am atins-o (în program, Why God e după Revers; în lista din document e piesa 3).
- **Fișierul de program (`adu`) poate goli luminile unei cântări.** **Înainte:** un fișier putea doar adăuga legături
  secțiune → scenă; ce era deja pus rămânea, deci nu se putea porni de la zero. **Acum:** `clear: ['lights', 'lightFx',
  'lightEnd']` pe o cântare le golește întâi (toate), apoi pune ce mai e în același fișier; `arrangement` = ordinea
  proprie a cântării. Raportul spune „luminile legate de secțiuni scoase”.
- **Rândurile „doar pentru scenă” nu mai primesc acorduri.** **Înainte:** la salvarea din Editor (sau la import) a unei
  cântări cu acorduri, un rând ca „Instrumental” putea primi un acord în mijlocul cuvântului, nu mai era recunoscut ca
  rând de scenă și apărea pe ecranul din sală. **Acum:** rândurile doar pentru scenă rămân neatinse (`fillChords`).
- **Pe calculator, refuzurile rămân ținute minte** (ce era de azi pe telefon): un „nu pot” rămâne la serviciu și după ce
  pui pe altcineva pe loc, iar „Completează automat” nu îl mai cheamă a doua oară pe cel care a refuzat ziua aceea.

## 2026-12-05 · Reverb online (telefon): momente spuse, microfonul explicat, ✕ pe matriță, „Zile în care nu pot” sus
- **Momente, nu doar cântări.** **Înainte:** în „Cântări în program”, ce spuneai sau scriai în câmpul de sus intra doar
  dacă era o cântare din bibliotecă; „predica” sau „îndemn Ghiță” erau aruncate („N-am recunoscut nicio cântare”).
  **Acum:** „Mii de laude în G, apoi îndemn Ghiță, apoi predica” pune toate trei, în ordinea spusă: cântările din
  bibliotecă, iar momentele cu numele spus (predica, rugăciune, anunțuri, citire, îndemn, mărturie, colectă, botez,
  cina, poezie, moment…). Un cuvânt scurt de program („rugăciune”) e moment, nu cântarea care începe la fel, decât
  dacă e exact titlul ei. Ce nu recunoaște rămâne la „N-am găsit”, ca să nu devină moment din greșeală.
- **Microfonul pe iPhone.** **Înainte:** din iconița de pe ecran, 🎤 deschidea tastatura și scria în câmp, tăiat,
  „Apasă de pe tastatură, vorbește…”: nu mai spunea CE să apeși (cuvântul dispăruse când am scos emoji din etichete).
  **Acum:** sub câmp apare, întreg: „Aici Reverb nu poate asculta singur. Apasă **microfonul de pe tastatură** (jos, în
  colț), spune, apoi apasă „Pune”.” Dispare când încep să vină cuvintele. La fel la „Spune ce să fac” și la structura
  cântării. (Reverb nu ascultă singur acolo fiindcă recunoașterea din Safari bloca pagina, vezi 3 dec.)
- **✕ pe matriță („Oameni pe duminici”).** **Înainte:** un refuz se vedea doar până puneai pe altcineva pe loc, apoi
  dispărea; ziua blocată era o liniuță ștearsă („–”). **Acum:** orice „nu pot” e un ✕ roșu: plin când omul a refuzat
  (și rămâne și după ce l-ai înlocuit: serviciul ține minte, `s.no`), contur când și-a blocat ziua sau a zis din timp
  că nu poate. În dreapta, lângă câte zile e pus, apare cu roșu de câte ori a zis că nu poate (ultimele 3 luni și ce
  urmează). Atingi un nume → sub tabel: „Chemat de 5 ori: 1 ✓ · 1 ? · 3 ✕”, fiecare zi și zilele blocate de el.
  „Completează automat” nu mai cheamă a doua oară pe cine a refuzat ziua aceea. Refuzurile de dinainte de azi, la care
  ai pus deja pe altcineva, nu s-au păstrat nicăieri: se adună de acum. (Pe calculator, partea asta vine cu următoarea
  actualizare a aplicației.)
- **„Zile în care nu pot”** era la sfârșitul paginii Planificare; **acum** e sus, înaintea listei de servicii.
- **Reminder la început de lună (lideri).** **Înainte:** nimic nu-ți amintea să ceri echipei disponibilitatea pe luna
  nouă. **Acum:** pe 1 ale lunii, dimineața (07:00, cu telefonul închis), liderii și coordonatorii care au notificările
  pornite primesc „Început de lună: amintește-le oamenilor să completeze „Când pot sluji” pentru <luna>”. În prima
  săptămână a lunii, sus în Planificare apare butonul **„Cere disponibilitatea · <luna>”**: o apăsare deschide
  partajarea telefonului cu mesajul gata scris (îl trimiți în grupul echipei), apoi butonul dispare până luna viitoare.
  Vine pornit pentru toți liderii (o notificare pe lună); nu are încă un comutator de oprire.

## 2026-12-05 · Fereastra de control nu se mai închide singură la fundaluri video 4K · 2026.12.5.10
- **Înainte:** în Proiecție, fiecare slide din listă își deschidea propriul video de fundal, la fel fiecare căsuță din
  Fundaluri și fiecare căsuță din „Fundal” la detalii (dublu-clic pe o cântare: până la 90 deodată). Cu fundaluri 4K
  (cele aduse din ProPresenter), o cântare cu 22 de slide-uri însemna 22 de filme 4K deschise în același timp: fereastra
  de control rămânea fără memorie, se închidea și revenea singură (de cinci ori pe 5 decembrie, la repetiție). Proiectorul
  nu s-a oprit, dar operatorul pierdea ecranul câteva secunde.
  **Acum:** un film de fundal apare în liste ca o **poză mică**, făcută o singură dată (un singur film deschis pe rând,
  apoi închis) și păstrată de hub în `Documents/Betleem/cache/posters`. Lista de slide-uri, Fundaluri, „Fundal” de la
  detalii și fundalul estompat din spatele aplicației (și în Planificare) folosesc poza. Culoarea LED „după fundal”
  citește aceeași poză. Căsuțele video din Fundaluri au un mic semn ▶. Pe ecranul din sală, pe scenă și în
  previzualizarea „SALĂ” filmul rulează ca înainte. Prima dată când vezi un fundal video nou, poza lui apare după o
  clipă; după aceea e pe loc, pe orice calculator conectat.

## 2026-12-05 · „Conectează” dintr-un clic, pe ecranul principal · 2026.12.5.9
- **Înainte:** ca să lucrezi de pe laptop pe programul calculatorului cu proiectorul treceai prin meniul bisericii →
  „Lucrează de pe mai multe calculatoare…” → rândul potrivit → „Conectează” → PIN-ul (căutat pe celălalt calculator,
  tot în meniu) → apoi alegeai MD & TRACK.
  **Acum:** pe calculatorul care NU ține proiecția apare singură, sus, o bară: **„<nume> ține programul și proiecția ·
  Conectează”** (și pe ecranul „Ce faci astăzi?”). Un clic. Prima dată cere PIN-ul de lider, iar în aceeași clipă
  calculatorul cu programul îl arată singur pe ecranul lui, un minut („X vrea să lucreze pe acest program · PIN”). Dacă
  laptopul are zona MD&TRACK, ajunge direct în MD & TRACK. A doua oară nu mai cere PIN, iar la pornire se conectează
  singur (bifa „conectează-l singur” exista deja). Bara apare când calculatorul apare în rețea (anunțat de hub, fără
  verificări repetate); ✕ o ascunde până la următoarea pornire. Meniul vechi rămâne neschimbat.
  Cine ține programul: calculatorul care are bifată zona Proiecție; dacă nimeni n-a ales zone, cel cu mai multe ecrane.
  **Verificat cu două hub-uri de test în browser, nu pe două calculatoare reale.** Dacă macOS nu lasă aplicația în
  rețeaua locală, bara scrie ce e de făcut.
- **Înainte:** un fișier adus care punea la loc track-urile unei cântări le punea oricum.
  **Acum:** poate spune ce track-uri vine să înlocuiască (`replaces`); dacă între timp cântarea are altele (ex. aduse de pe
  laptop), rămân acelea. Odată cu track-urile vine și ordinea secțiunilor de atunci.

## 2026-12-05 · Copiile de probă nu mai apar printre calculatoare; track-urile se pot pune la loc dintr-o copie · 2026.12.5.8
- **Înainte:** orice Reverb pornit în rețea apărea în „Lucrează de pe mai multe calculatoare…”, și copiile de probă
  pornite din cod pe un laptop (pe alt port), sub numele laptopului. Pe 5 decembrie erau trei astfel de copii lângă
  Reverb-ul adevărat al MacBook-ului, iar „Adu track-urile” a luat piste de probă de la una dintre ele.
  **Acum:** aplicația instalată arată doar aplicații instalate (portul 4545). O copie pornită din cod spune că e de
  probă când se anunță; cele vechi sunt recunoscute după port. Copiile de probă se văd în continuare între ele. De la o
  copie de probă se mai pot aduce track-uri doar scriind adresa ei de mână.
- **Înainte:** un fișier adus prin `Documents/Betleem/adu` putea schimba programul, textele și luminile, dar nu
  track-urile; o versiune mai veche a aplicației îl aplica pe jumătate.
  **Acum:** fișierul poate pune la loc track-urile unei cântări așa cum erau într-o copie a bibliotecii (doar cu fișiere
  care sunt deja în `media` pe acel calculator) și poate spune de ce versiune are nevoie (`needs`): un Reverb mai vechi
  îl lasă în folder până se actualizează. Fișierele de felul acesta au numele terminat în `.reverb`.

## 2026-12-05 · Lumini care se schimbă des, în tempo; legătura dintre calculatoare spune ce nu merge · 2026.12.5.7
- **Înainte:** pe o secțiune puteai pune o scenă și un puls (lumina clipea cu „Stins”). Luminile urmau track-urile doar
  dacă track-urile cântau pe calculatorul cu cablul MIDI; fără track-uri stăteau pe scena secțiunii.
  **Acum:** o secțiune poate avea **două culori care se schimbă între ele în tempo** (la 4 măsuri, la 2, la fiecare
  măsură, pe timp, pe optimi): clic pe eticheta secțiunii (rândul Lumini din MD & Track sau pagina Lumini) →
  „Alternează cu altă culoare…”. Eticheta arată „Auriu · ⇄ Albastru”. Calculatorul cu cablul urmează și track-urile
  care cântă **pe alt calculator** (laptopul MD-ului). La cântările fără track-uri, secțiunea de pe ecran se schimbă
  singură după tempo-ul cântării. Jocurile pornite de mână au prioritate și dau lumina înapoi când le oprești.
  **Verificat doar în simulator, cu MIDI fals; nu pe pupitrul Eurolite.**
- **Înainte:** în „Lucrează de pe mai multe calculatoare…”, dacă „Conectează” sau „Adu track-urile” nu reușea, mesajul
  apărea ca notă scurtă **sub fereastră** (nu se vedea) și părea că nu se întâmplă nimic. „Conectează” aștepta la nesfârșit
  un calculator la care nu se poate ajunge.
  **Acum:** ce s-a întâmplat rămâne **scris în fereastră**, sub lista calculatoarelor: „Caut…”, „⇩ 3 din 12 fișiere”,
  „✓ Am adus…” sau motivul, pe înțeles. La „nu pot ajunge la el prin rețea” scrie și ce să încerci: pe Mac, Configurări
  sistem → Intimitate și securitate → Rețea locală → Reverb; dacă e pornit, Wi-Fi-ul nu lasă calculatoarele să vorbească
  (cablu în același router sau hotspot); oricând merge din Safari, cu adresa celuilalt calculator. „Conectează” renunță
  după 6 secunde. Notele scurte apar de acum deasupra oricărei ferestre.
- **Înainte:** „Adu track-urile” lua de pe celălalt calculator și ordinea secțiunilor, mereu: ordinea aranjată aici (ex.
  structura din documentul concertului) se pierdea la cântările cu track-uri. Cântarea era căutată după id, apoi după un
  titlu care apare o singură dată în bibliotecă.
  **Acum:** ordinea secțiunilor aranjată aici **rămâne**; vine cea de acolo doar dacă aici nu e aranjat nimic, dacă e
  aceeași, sau dacă acolo secțiunile au fost marcate de mână (atunci vin și semnele de pe cronologie). Raportul spune la
  ce cântări a rămas ordinea de aici. Cântarea e căutată întâi printre cele din programul deschis aici, după titlul
  cântării sau al momentului (și după o parte din titlu, dacă se potrivește cu una singură).
  **Neverificat pe două calculatoare reale: prima încercare (Mac mini → MacBook) s-a oprit la rețea (EHOSTUNREACH).**

## 2026-12-05 · MD&TRACK: cronologia programului + click „Sec (studio)” · 2026.12.5.6
- **Înainte:** MD&TRACK arăta o singură cântare pe rând. Durata programului, pauzele dintre cântări și cât a rămas nu se
  vedeau nicăieri; ▶ cânta cântarea aleasă de la început la sfârșit, iar următoarea o porneai tu.
  **Acum:** butonul ▦ din bara MD&TRACK (oprit implicit; oprit = totul ca înainte) arată **tot programul pe o axă**:
  cântările cu track-urile și forma de undă, momentele fără track-uri cu minutele lor, pauzele. Sus: Tot programul,
  Muzică, Trecut, Rămas și totalul selecției (⇧/⌘ clic). Două rigle: măsuri (fiecare cântare de la 1) și timpul
  programului; cursorul spune „măsura 17.3 · 0:42 în cântare · 12:05 în program”. Zoom cu ciupitul pe trackpad,
  ⌘ + rotița, tras de riglă, dublu-clic pe bloc; Z = tot programul.
  Pe cronologie: tras de bloc = pauza dinainte (spre stânga, între două cântări cu track-uri = crossfade), de margini =
  tăiat începutul / finalul (fișierele rămân întregi), de colțuri = fade-in / fade-out; totul se prinde de bătaie, Alt =
  liber, Esc = renunți, „Anulează” după fiecare. Clic dreapta: ce se aude în pauză (liniște / pad / nimic), dacă la final
  se oprește și așteaptă sau trece singură la următoarea, ce secțiune e bucla de final.
  Cu cronologia pornită, ▶ merge prin program: tăieri și fade-uri, la final așteaptă sau trece singură (după pauză; padul
  doar dacă e pus în ea), clic pe riglă = de unde pornește. **„⟲ Bucla de final”**: intră la următoarea măsură în bucla de
  la final și se învârte până o lași, pentru când ieși de pe track sau vrei ceva spontan.
  La Metronom e un sunet nou, **„Sec (studio)”**: tic de lemn foarte scurt și uscat, accent mai sus pe 1, făcut de noi.
  **Neverificat cu urechea, pe Mac mini și pe placa bisericii. Crossfade-ul e fade-out urmat de fade-in, nu suprapunere.**

## 2026-12-05 · Track-urile făcute pe alt calculator vin în programul de aici („Adu track-urile”) · 2026.12.5.5
- **Înainte:** track-urile puse în Reverb pe laptopul MD-ului rămâneau acolo; pe calculatorul bisericii trebuiau puse din nou
  de mână. Reverb online duce doar programul și textele.
  **Acum:** în „Lucrează de pe mai multe calculatoare…”, lângă fiecare calculator din rețea, e butonul **„Adu track-urile”**
  (și lângă adresa scrisă de mână). Aduce din programul deschis acolo, pentru cântările care există și aici: fișierele audio,
  volumele / mut / pan, secțiunile de pe cronologie (cue), ghidul, tempo-ul, timpul 1, măsura și tonul track-urilor; momentul
  din programul de aici ia ordinea secțiunilor, rândurile pe slide, tonul și tempo-ul de acolo. **Fundalurile, luminile,
  textele și versurile de aici rămân.** Înainte se face o copie a bibliotecii. Cântarea se recunoaște după id (calculatoare
  legate la Reverb online), altfel după titlu. Celălalt calculator nu are nevoie de versiunea nouă.
  Dacă slide-urile diferă între cele două calculatoare, mesajul de la sfârșit spune la ce cântări (secțiunile pot fi decalate).
- Fereastra „Mai multe calculatoare” se derulează acum pe ecrane mici (înainte lista de calculatoare ieșea din ecran pe laptop).
  Verificat cu două hub-uri de test pe același calculator; neverificat între Mac mini și MacBook.

## 2026-12-05 · MD & Track: tempo, timpul 1 și măsura luate singure din click · 2026.12.5.4
- **Înainte:** din click-ul adus de tine se lua tempo-ul și măsura 1, dar măsura (2/4, 3/4, 4/4) era cea pusă global sus.
  Fără BPM la cântare, Auto / „Fă Click și Guide” / ghidul vorbit cereau BPM; dacă îl scriai, BPM-ul vechi din bibliotecă
  devenea tempo-ul track-urilor și cel nou le **întindea**. Click-uri lungi (5–6 minute) puteau ieși cu tempo greșit
  (ex. 127,64 în loc de 128).
  **Acum:** când încarci o cântare cu un track „Click” (sau tobe, dacă nu are click), aplicația ascultă click-ul și ia
  singură **BPM-ul exact, timpul 1** și **măsura** (accentul de pe timpul 1 dă 2/4, 3/4 sau 4/4; un click fără accent
  păstrează măsura cântării). Măsura se ține minte **pe cântare** (nu mai schimbă celelalte cântări); schimbarea măsurii de
  sus, pe o cântare cu track-uri, rămâne la cântarea aceea. Tempo-ul găsit devine BPM-ul cântării, deci track-urile nu se
  întind. BPM-ul scris la o cântare cu track-uri care nu avea tempo cunoscut = tempo-ul track-urilor (nu le mai întinde).
  O diferență sub 0,6 BPM (127,9 afișat ca 128) nu mai schimbă viteza. Auto, „Click și Guide” și ghidul vorbit ascultă
  întâi click-ul înainte să ceară BPM. Importul Ableton (.als) ține minte și măsura.
  Verificat pe cele 10 click-uri exportate din concert (toate: tempo și măsură corecte) și în teste; neverificat în
  aplicație pe un track real.

## 2026-12-05 · Fișierul adus poate redenumi un serviciu și poate păstra alături varianta veche · 2026.12.5.2
- **Acum:** în fișierul din `Documents/Betleem/adu`, `title` dă serviciului un nume nou, iar `addServices` adaugă (o singură
  dată) servicii întregi, de exemplu programul cum era înainte, păstrat lângă cel nou.

## 2026-12-05 · Programul adus din fișier poate fi un program nou, lângă cel vechi · 2026.12.5.1
- **Înainte:** fișierul din `Documents/Betleem/adu` schimba serviciul din Planificare pe care îl numea.
  **Acum:** cu `copyService` face **o copie** a serviciului, cu alt nume (ex. „Concert colinde actualizat”), și pune
  schimbările doar pe copie; programul vechi rămâne neatins. Pus de două ori, face o singură copie.

## 2026-12-04 · Programul adus din fișier poate aduce și lumini · 2026.12.4.35
- **Înainte:** fișierul din `Documents/Betleem/adu` aducea momente, texte și cântări.
  **Acum:** poate aduce și **scena de lumini a fiecărei secțiuni** dintr-o cântare (`lights`, `lightFx`), fără să schimbe ce
  ai legat tu de mână, și **scene de lumini noi** (`lightScenes`, adăugate o singură dată). Fișierele se pun în ordinea
  numelui.

## 2026-12-04 · Program adus dintr-un fișier (folderul „adu”) · 2026.12.4.34
- **Înainte:** un program pregătit în altă parte ajungea pe calculatorul bisericii doar prin Reverb online sau scris de mână.
  **Acum:** un fișier pus în **Documents/Betleem/adu/** (`*.json`, formatul din `src/adu.js`) se pune singur în Planificare,
  la pornire sau când apare: ordinea momentelor unui serviciu, momente noi, texte doar pentru scenă (rânduri cu `> `),
  cântări noi sau completate. Înainte se face o copie a bibliotecii (`library.backup-…`); fișierul pus trece în
  `adu/facut`, unul greșit în `adu/respins`, cu motivul lângă el, și nu schimbă nimic. Momentele pe care fișierul nu le
  numește rămân, la sfârșit. Dacă serviciul e deschis în Proiecție, programul de acolo se schimbă și el.
  Fișierul stă doar pe calculator: versurile nu intră în actualizări și nici în repository.

## 2026-12-04 · Lumini: pagina ei, jocuri în tempo fără click și track · 2026.12.4.33
- **Înainte:** modulul „Lumini” din bara de sus deschidea Proiecția cu fila „Lumini” de jos (butoane mici). Pulsul mergea
  doar cu track-urile din MD & Track.
  **Acum:** „Lumini” deschide **pagina ei**: în stânga programul (fiecare moment și fiecare secțiune a cântării de pe ecran,
  cu eticheta scenei: clic = alegi scena și dacă pulsează), în dreapta butoanele de scene, mari. Este același panou ca fila
  „Lumini” din Proiecție (se mută, nu e o copie); fila din Proiecție rămâne unde era.
- **Nou: „Jocuri”** (bara de deasupra scenelor, pe calculatorul cu „Lumini de pe acest calculator”): **Puls** (scena aprinsă
  clipește), **Două culori** (ultimele două apăsate alternează), **Curcubeu**, **La întâmplare**, **Blitz 2 s**, **Oprește**;
  pas „pe măsură / pe timp / pe optimi”, BPM scris sau **Tap**. BPM-ul ia singur tempo-ul cântării de pe ecran, dacă îl are.
- **Nou:** o secțiune pusă pe „pulsează” (aici sau pe rândul „Lumini” din MD & Track) **pulsează singură când ajunge pe
  ecran, și fără click sau track**, dacă există BPM la cântare; se oprește când treci la altă secțiune. Cu track-urile
  pornite, pulsul merge după ele, ca înainte.
  Verificat în simulator cu ieșire MIDI falsă; neverificat pe pupitru.

## 2026-12-04 · MD & Track: rândul „Lumini” (scenă pe secțiune, puls în tempo, stins la final) · 2026.12.4.32
- **Înainte:** în MD & Track nu se vedeau luminile; scena unei secțiuni se lega doar din Proiecție (fila Lumini) și stătea fixă.
  **Acum:** sub „Slide-uri”, pe cronologia cântării, e rândul nou **„Lumini”** (apare doar dacă biserica are scene de lumini
  și cântarea are track-uri și secțiuni). Clic pe o secțiune = alegi **scena** ei (aceleași legături ca în Proiecție) și
  dacă **pulsează în tempo**: pe măsură (rar), pe timp, sau repede (pe optimi). Pulsul = scena secțiunii alternată cu scena
  „Stins”, pe BPM-ul cântării, cât merg track-urile; la pauză / stop revine scena. Butonul **„se sting la final”** trimite
  „Stins” la sfârșitul cântării (o scenă făcută din fadere CC se stinge în 4 secunde; butoanele de pupitru, pe loc).
  Luminile pleacă de pe calculatorul cu „Lumini de pe acest calculator” bifat. Fără scenă „Stins” nu există puls.
  Verificat în simulator cu o ieșire MIDI falsă; neverificat pe pupitrul real.

## 2026-12-04 · „Automat”: luminile chiar pornesc după fundal · 2026.12.4.31
- **Înainte:** „Luminile (LED) iau culoarea fundalului: Da” din fereastra „Automat” nu făcea nimic dacă pe calculator nu era
  bifat „Lumini de pe acest calculator”; fără cablul MIDI nu apărea niciun mesaj.
  **Acum:** „Da” bifează singur și „Lumini de pe acest calculator”, iar culoarea fundalului de pe ecran se trimite imediat.
  Dacă ieșirea MIDI nu e găsită, apare o dată mesajul „Nu găsesc ieșirea MIDI. E conectat cablul USB–MIDI?”.

## 2026-12-04 · „Automat” la Fundaluri: temă de Crăciun · 2026.12.4.30
- **Înainte:** „Automat” lua fundaluri din toate seturile și lăsa neatinse cântările care aveau deja fundal.
  **Acum:** fereastra întreabă întâi **ce fel de fundaluri**: „De Crăciun” (seturile cu zăpadă, catedrală, arcade: SnowWoods,
  FrozenHeights, Cathedral, RadiantArches; ales din start) sau „Din toate seturile”. Din start **schimbă și cântările care
  au deja fundal** (poți alege „Rămân cum sunt”). ⌘Z scoate tot. Tema se recunoaște după numele fișierelor (`THEMES` în `src/dress.js`).

## 2026-12-04 · Fundaluri puse singure pe tot programul („Automat”) · 2026.12.4.29
- **Înainte:** fundalul fiecărei cântări și cel de pe refren se puneau de mână, cântare cu cântare.
  **Acum:** jos, la Fundaluri, butonul nou **„Automat”** pune un fundal (motion, dacă ai) la fiecare cântare din programul
  deschis și **altul, din același set, pe refrene și pe bridge**, ca imaginea să se schimbe când urcă piesa. Cântările
  vecine primesc seturi diferite. Ce ai ales tu de mână rămâne (sau alegi „Le schimb și pe ele”). În aceeași fereastră poți
  porni „Luminile (LED) iau culoarea fundalului” (comutatorul care exista la Lumini). Înapoi (⌘Z) scoate tot.
  Nu alege după culoare sau după versuri: ia seturile pe rând, după numele fișierelor. Neverificat pe aparate reale.

## 2026-12-04 · MD&TRACK: un singur „✦ Auto” și pornire singură la încărcarea track-urilor · 2026.12.4.28
- **Înainte:** în meniul MD&TRACK erau trei butoane: „Secțiuni automat (AI ascultă ghidul)”, „Slide-urile după voce
  (ghid + voce)” și „Structura din muzică (fără ghid)”. Trebuia să știi tu pe care să-l apeși. La încărcarea track-urilor se
  lua singur doar tempo-ul din click.
  **Acum:** un singur buton, **„✦ Auto: secțiuni + slide-uri”** (și „auto” de pe rândul Secțiuni, și comanda vocală
  „secțiuni automat”). Alege singur: ghid + track de voce → secțiunile din ghid, slide-urile după voce; doar ghid →
  secțiunile; fără ghid → structura din muzică. Când încarci track-urile unei cântări care **n-are încă slide-uri puse**,
  Reverb ia tempo-ul din click și pornește **singur** Auto, apoi îți arată lista la confirmat (nu salvează nimic fără
  „Pune-le”). Pornește doar cu MD&TRACK deschis și nimic cântând, o dată pe cântare. Se oprește din bifa „Auto singur la
  încărcarea track-urilor” din același meniu.

## 2026-12-04 · MD&TRACK: lista cântărilor revine; „auto” = ghid + voce · 2026.12.4.28
- **Înainte:** după „Ascunde lista”, butonul care aduce lista înapoi nu se mai vedea (bara cântării stă de la .26 în bara de
  sus, iar butonul rămăsese legat de vechiul loc). „auto” de pe rândul Secțiuni punea doar secțiunile din ghid.
  **Acum:** butonul ▯ (stânga titlului, în bara de sus) apare când lista e ascunsă și o aduce înapoi. „auto” face ce face
  „Slide-urile după voce (ghid + voce)”: ghidul pune secțiunile pe structură, apoi vocea (track-ul Vocals, ascultat cu
  Whisper) pune fiecare slide unde începe să se cânte. Fără track de voce, rămâne doar ghidul. Tu confirmi lista.

## 2026-12-04 · ✦ Slide-urile după voce: ghidul pune secțiunile, vocea le reglează și potrivește fiecare slide
- **Înainte:** ✦ Secțiuni automat asculta doar ghidul. Ce nu anunța ghidul sau ce nu se înțelegea lipsea ori rămânea nebifat.
  Slide-urile din interiorul unei secțiuni erau împărțite la distanțe egale, nu după cântare.
  **Acum:** în MD&TRACK → ⋯ (și clic dreapta pe secțiuni) e butonul **✦ Slide-urile după voce (ghid + voce)**:
  1. Ghidul pune secțiunile, ca înainte. Dacă nu există ghid sau nu se înțelege nimic din el, pornește de la secțiunile deja puse pe cântare.
  2. Track-ul VOCALS e împărțit în fraze după respirații. Fiecare frază e ascultată de Whisper separat, deci timpul vine din sunet. Totul rulează separat de pagină, ca MD&TRACK să nu se blocheze.
  3. Frazele se potrivesc cu versurile cântării. Cuvintele pot fi auzite pe jumătate, iar acordurile din versuri nu încurcă. Vocea:
     - **confirmă** secțiunile ghidului;
     - **dă numele** celor pe care ghidul nu le-a înțeles sau unde nu era sigur;
     - **adaugă** secțiunile neanunțate, pe măsura unde începe cântarea.
     Unde ghidul e sigur, rămâne numele lui.
  4. În fiecare secțiune, frazele urmează versurile la rând:
     - fiecare slide vine cu o bătaie înainte de primul lui vers cântat;
     - un slide neauzit vine între vecinii lui;
     - un vers din secțiunea de dinainte, cântat peste graniță, nu se ia drept slide al secțiunii următoare.
  5. Apare lista de confirmare, cu un rând pe secțiune: de unde vine (ghid / ghid + voce / voce), cât de sigur e și câte slide-uri s-au găsit după voce. Se pune doar ce bifezi, apoi poți trage orice slide pe rândul SLIDE-URI.

  Verificat pe hub de test, pe „Lumina lumii (Revers)”, cu o voce generată (Ioana, spusă, nu cântată) cu versurile reale. Slide-urile au ajuns la o bătaie înainte de vers, de exemplu 12,5 s pentru „Se naște un erou” cântat la 13 s; secțiunile au fost confirmate de voce. **Pe o voce cântată adevărată e neverificat.**

## 2026-12-04 · MD & Track: bara cântării sus, pad-ul pornește doar când vrei · 2026.12.4.26
- **Înainte:** în MD & Track, sus rămâneau comenzile de proiecție (Ecran gol, Ecrane, Comenzi, Numărătoare, Mesaj), iar bara
  cântării (titlu, Ton, ▶, timp, tempo) stătea pe un rând separat dedesubt (urca sus doar în modul vechi „Cânt”).
  **Acum:** cât ești în MD & Track, **bara cântării stă în bara de sus**, în locul comenzilor de proiecție; rândul de dedesubt
  a dispărut și track-urile au mai mult loc. Când te întorci la Proiecție, comenzile de proiecție revin exact unde erau.
  În MD & Track nu se mai văd nici Înapoi/Refă, „Pe telefon”, mesajele și tastele (rămân în Proiecție). Scurtăturile de
  tastatură pentru ecrane merg în continuare. Pe ecrane înguste (sub 1400 px) se ascund secțiunea curentă și 4/4 din bară.
- **Înainte:** ▶ din bară pornea și pad-ul odată cu track-urile (iar la o cântare fără track-uri pornea doar pad-ul).
  **Acum:** pad-ul **nu mai pornește singur**. Pornește doar din ▶-ul lui din mixer. Cine vrea ca înainte aprinde butonul
  mic **„cu ▶”** de lângă ▶-ul pad-ului (se ține minte pe calculator). ▶ din bară oprește în continuare tot ce sună.
  La fel la track-ul virtual: pad-ul intră doar cu „cu ▶” aprins.

## 2026-12-04 · ⇪ Ableton: track-ul „Versuri” pune slide-urile · 2026.12.4.27
- **Înainte:** ⇪ Ableton (în MD&TRACK) citea din .als doar markerii (Verse, Chorus…), tempo-ul și măsura, și considera că
  track-urile încep la începutul setului. Slide-urile din interiorul unei secțiuni erau împărțite egal.
  **Acum:** dacă setul are un track numit **„Versuri”** (sau „Lyrics”), fiecare clip de pe el e numit cu primul rând al unui
  slide și începe unde trebuie să apară slide-ul. Reverb pune fiecare slide la clipul lui (un refren cântat de 3 ori cade pe
  cele 3 slide-uri, în ordine). Slide-urile fără clip vin între vecini. Merge și cu un set cu tot concertul: Reverb alege
  singur markerul cântării (cel cu cele mai multe clipuri potrivite), iar track-urile încep la acel marker. Tempo-ul se ia
  din mijlocul cântării. Fără track „Versuri”, totul merge ca înainte. Se poate anula (⌘Z).

## 2026-12-04 · Planificarea cu AI: întâi Ollama (gpt-oss:20b), apoi Claude · 2026.12.4.25
- **Înainte:** pe „automat”, telefonul întreba întâi Claude și trecea pe Ollama doar fără cheie sau fără credit. Pe Mac mini,
  Ollama folosea modelul mic obișnuit al Asistentului.
  **Acum:** pe „automat”, comanda merge întâi la **Mac mini, la Ollama**, cu modelul **gpt-oss:20b** (mai bun cu uneltele).
  Dacă nu e instalat, folosește singur **qwen3:8b**. **Claude** intră doar dacă Mac mini nu preia cererea în 75 de secunde
  (e închis sau fără internet), dacă Ollama dă eroare sau lucrează peste 4 minute, ori dacă n-a înțeles comanda (n-a folosit
  nicio unealtă). Sub listă scrie cu ce s-a făcut: „cu Ollama (gpt-oss:20b), pe Mac mini” sau „cu Claude”. În casetă poți alege
  tot de mână: Claude sau Ollama. Modelul mare (~14 GB) iese din memorie după 5 minute fără cereri, ca hub-ul, Whisper și
  ecranele să aibă loc. Comenzile lungi sunt tăiate tot în bucăți. Alt model se poate pune în ai.json: `ollamaPlanModel`
  și `ollamaPlanFallback`.

## 2026-12-04 · Planificare cu AI prin voce, de pe telefon (Claude sau Ollama) · 2026.12.4.23
- **Înainte:** în Reverb online, 🎤 din Planific înțelegea doar o listă de titluri sau structura duminicii, fără AI. Nu
  puteai spune „programul de pe 6 decembrie: pune Întoarce-te și Schimbă inima, de 2 ori refrenul, pe Eddie la bas”, și nici
  găsi o cântare după un vers („pune bridge-ul de la colinda «Căci un rege, nu un prunc…»”).
  **Acum:** butonul **„Spune ce să fac”** (în Planific și la Planificare, pentru lideri) deschide o casetă cu 🎤. Spui totul
  odată: ziua, cântările, de câte ori refrenul, o parte dintr-o cântare găsită după vers, cine cântă la ce. Reverb arată
  lista schimbărilor și ce n-a găsit, iar programul se salvează doar după **✓ Salvează**.
  Merge cu **Claude** (funcția reverb-ai din Supabase, cheia stă acolo ca secret; merge și cu Mac mini închis) sau cu
  **Ollama pe Mac mini**: cererea așteaptă în Reverb online până o preia Mac mini, în cel mult un minut, apoi în câteva
  secunde. Ollama merge doar cu Mac mini pornit. Alegerea e în casetă: automat (Claude, iar fără cheie sau fără credit trece
  singur pe Ollama), Claude sau Ollama. Pentru Ollama, comanda lungă e tăiată în bucăți, ca modelul mic să nu se piardă.

## 2026-12-04 · Textul și fundalul prin voce; panoul Aa Editor; microfonul Asistentului · 2026.12.4.22
- **Înainte:** cu vocea puteai schimba piesa și pune un fundal după nume, dar mărimea, fontul, culoarea și alinierea
  textului mergeau doar prin AI (încet, uneori deloc). Nu vedeai nicăieri ce mărime are textul acum. Asistentul asculta
  mereu de la intrarea aleasă pentru tot Mac-ul.
  **Acum:** pe loc, fără AI: „mărimea 110” (în puncte, ca în ProPresenter), „textul mai mare / mai mic” (și „…pe scenă”),
  „fontul Montserrat”, „text galben”, „aliniază la stânga”, „textul jos”, „majuscule”, „fundalul mai întunecat”,
  „alt fundal”, „fundalul dinainte”, „schimbă piesa”. În ✦ Asistent, butonul **Aa** deschide un Editor: fontul, mărimea
  în puncte, culoarea, alinierea și fundalul de acum, cu − / +. Valorile se schimbă pe loc, oricine le-ar schimba.
  În ⚙ Asistent e o listă nouă, **„Microfonul pentru Asistent”**, de exemplu microfonul USB-C. Doar Asistentul ascultă
  de acolo, iar restul Mac-ului își păstrează intrarea. Dacă microfonul ales nu e conectat, ascultă pe cel obișnuit.

## 2026-12-04 · LED-urile după fundal și „ambianța verde” prin voce
- **Înainte:** la lumini, Asistentul înțelegea doar numele exact al scenei („aprinde galben”), iar culoarea LED-urilor nu
  avea legătură cu fundalul. **Acum:** spui „ambianța roșie”, „vreau ambianța să meargă albastră”, „ledurile pe galben”,
  „aprinde mov” și pornește scena de culoare, oricum ai zice culoarea. Bifa nouă **„LED-uri după fundal”** din tabul
  💡 Lumini (doar pe calculatorul cu cablul) face ca, la fiecare fundal nou, LED-urile să ia culoarea lui: Reverb se uită
  la imagine (sau la prima secundă din video) și pornește cea mai apropiată culoare dintre scene. Un fundal aproape negru
  nu schimbă nimic. Atenție: pe pupitrul Eurolite, scena de culoare are și proiectoarele ei.

## 2026-12-04 · MD & Track: lista de cântări nu mai sare la început · 2026.12.4.24
- **Înainte:** când alegeai o cântare din lista din stânga (MD & Track), lista era desenată din nou și sărea la prima
  cântare din program. **Acum:** lista rămâne unde ai derulat-o; se redesenează doar când se schimbă o cântare sau ordinea
  ei, și atunci își păstrează locul.

## 2026-12-04 · O singură bară sus: modulele lângă numele bisericii · 2026.12.4.21
- **Înainte:** modulele (Planificare, Proiecție, MD & Track, Lumini) stăteau într-o bară separată, în stânga, iar în bara de
  sus era butonul „Proiectez”. **Acum:** sunt în bara de sus, lângă numele bisericii, în locul acelui buton; modulul în
  care ești își arată numele. Bara din stânga a dispărut (programul are 78 px în plus). Cine o vrea înapoi: ⚙ Setări →
  Biserica și aspectul → „Unde stau modulele”.
  „Ecran gol”, Ecrane și Mesaj s-au mutat cu 35 px spre dreapta (la 1512 px lățime) și nu se mișcă la schimbarea modulului.
  Aprobat de proprietar pe captură.

## 2026-12-04 · Rândul „Acum pe ecrane” apare doar când e ceva de scos · 2026.12.4.20
- **Înainte:** sub previzualizări stătea mereu rândul „Acum pe ecrane”, cu „Text · …” și „Fundal · …”. **Acum:** textul și
  fundalul nu mai apar acolo (se văd în previzualizări); rândul apare doar pentru ce nu e evident: mesaj, numărătoare,
  timer, prop, audio, logo, ecran negru, text ascuns, modelul de test, fiecare cu ✕-ul lui. Textul se ascunde ca înainte
  cu tasta T, fundalul din „Fără fundal”.

## 2026-12-04 · O singură interfață pentru toți; bara din stânga pornită · 2026.12.4.19
- **Înainte:** un calculator putea rămâne pe „interfața veche” (aleasă cândva din meniu), iar în aplicația de pe Mac nu mai
  exista niciun loc vizibil din care să revii; acolo nu apăreau bara de sus nouă, „Unelte” și restul redesign-ului.
  **Acum:** interfața veche nu mai există; toate calculatoarele au aceeași interfață, cea care vine cu actualizarea
  (cerut de proprietar). Au dispărut „Interfața nouă” din meniul Vizualizare și „Interfața: …” din „Mai mult”.
- **Înainte:** bara de navigare din stânga (Planificare, Proiecție, MD & Track, Lumini, Asistent, Setări) era oprită până
  o porneai din meniul Vizualizare. **Acum:** e pornită la toți. Se oprește din ⚙ Setări → Biserica și aspectul →
  „Bara din stânga” (alegerea se ține minte pe calculator). Comenzile de live din bara de sus nu își schimbă locul.

## 2026-12-04 · Editorul: versurile au tot locul, etichetele pe un rând și cerute la salvare · 2026.12.4.18
- Reparat: după fila „Engleză” adăugată azi-noapte, în Editor rămânea un gol mare între file și versuri, iar căsuța de
  versuri era strivită jos (panoul ascuns al englezei tot ocupa loc).
- **Înainte:** toate etichetele (Laudă, Adorare, … 13 butoane) stăteau mereu deasupra versurilor, pe 4–5 rânduri.
  **Acum:** un singur rând: etichetele cântării + butonul „Etichete”, care deschide lista. Când salvezi o cântare fără nicio
  etichetă, te întreabă o dată ce etichetă îi pui (poți salva și fără).

## 2026-12-04 · Uneltele bibliotecii într-un singur meniu, cu nume · 2026.12.4.17
- **Înainte:** sub lista de cântări erau 7 iconițe mici, fără nume (acorduri, pregătire, două importuri, dubluri, curățare,
  nume standard). **Acum:** un singur buton „Unelte”, cu un meniu în care fiecare unealtă e scrisă pe nume și face exact ce
  făcea iconița ei. „Cântare nouă” a rămas pe loc. Aprobat de proprietar pe captură.

## 2026-12-04 · Bara de sus: logo-ul bisericii, REVERB gravat în sticlă, zone despărțite, iconiță cu două ecrane · 2026.12.4.16
- **Înainte:** în stânga scria numele bisericii și dedesubt „powered by REVERB”; butoanele din dreapta erau la rând, fără
  despărțire; „Ecrane” avea iconița unui singur monitor. **Acum:** în stânga e logo-ul bisericii (sau prima literă, dacă
  nu are logo) și numele; REVERB e gravat fin în sticla câmpului de mesaj, în capsula cu „Ecran gol”; între zone
  (Editare · Echipă · Aplicație) sunt linii subțiri; „Ecrane” are iconița cu două ecrane.
  Comenzile de live („Ecran gol”, Ecrane, Mesaj) sunt la același pixel ca înainte (măsurat la 1180, 1280, 1512 și 1728 px,
  cu și fără bara din stânga). Varianta C, aleasă de proprietar pe capturi.

## 2026-12-04 · Redesign, pasul 3: aceeași spațiere între toate panourile · 2026.12.4.15
- **Înainte:** între bara de sus și panouri erau 6 px, între slide-uri și fundaluri 8 px, sus 10 px, iar între coloane 12 px;
  butoane vecine de aceeași mărime aveau colțuri de 8 și de 10 px. **Acum:** 12 px peste tot și colțuri de 8 px (în
  Proiectez). Niciun buton nu s-a mutat. Aprobat de proprietar pe captura înainte / după.

## 2026-12-04 · Performanță: programul nu mai ține calculatorul ocupat când stă · 2026.12.4.14
Măsurat pe o bibliotecă de 1200 de cântări și un program de 32 de momente (Chromium, firul principal al paginii):
- **Înainte:** luciul din sigla REVERB din fundal se mișca la nesfârșit; calculatorul redesena sigla de 60 de ori pe secundă
  și refăcea blurul tuturor panourilor de sticlă de deasupra (≈177 ms de lucru pe secundă cu programul stând, 285 ms/s la
  proiectat). **Acum:** luciul trece o singură dată, la deschidere, apoi stă (≈26–37 ms/s stând, ≈89 ms/s la proiectat).
- **Înainte:** un motion pus ca fundal era redat de două ori pe același calculator: pe proiector și în previzualizarea mică
  din Proiectez. **Acum:** cât timp fereastra de sală e deschisă, previzualizarea arată motion-ul ca imagine fixă (textul
  rămâne viu); fără fereastră de sală (laptop singur) se mișcă în continuare.
- **Înainte:** la fiecare literă scrisă în căutare, hub-ul reîmpărțea în cuvinte toate cântările (≈55–68 ms în care nu
  făcea altceva; acum ≈5–12 ms) și pagina cerea de trei ori date (cântări, categorii, anunțuri). **Acum:** cuvintele fiecărei cântări se
  țin minte până se schimbă cântarea, iar categoriile se cer cel mult o dată la 10 secunde.
- **Înainte:** la alegerea unui moment, aceeași cântare era cerută de 3 ori. **Acum:** o dată.

## 2026-12-04 · Stick pentru alte biserici (cântări + fundalurile alese) și „Doar primește” · 2026.12.4.13
- **Înainte:** alte biserici primeau doar cântările, în pachetul de instalare; fundalurile și motion-urile nu aveau cum
  să ajungă la ele. **Acum:** Setări → Securitate → Biblioteca pe NAS → „Stick pentru alte biserici…”: scrie într-un
  folder (stick, hard extern) toate cântările (fără track-uri și fără legăturile cu Planning Center) și doar folderele de
  fundaluri bifate. Biserica cealaltă alege folderul de pe stick, bifează „Doar primește” și apasă „Sincronizează acum”:
  ia cântările noi și fundalurile cu folderele lor, nu scrie nimic înapoi și nu șterge nimic de la ea; ce a schimbat ea
  rămâne. Totul e oprit din start.

## 2026-12-04 · Biblioteca pe NAS: cântări, fundaluri și motion-uri, aceleași pe toate calculatoarele · 2026.12.4.12
- **Înainte:** fiecare calculator avea biblioteca lui; pe NAS ajungea doar copia de siguranță și track-urile. **Acum:**
  Setări → Securitate → „Biblioteca pe NAS”: alegi un folder de pe NAS și fiecare calculator își duce acolo cântările și
  fundalurile / motion-urile și le ia pe ale celorlalte (`biblioteca-reverb.json` + `media/`). Cântarea mai nouă câștigă;
  ce ștergi sau unești pe un calculator iese și de pe celelalte (în coș, după o copie), iar programele urmează cântarea
  păstrată. Singur: la 4 minute după pornire și la 6 ore; nu atinge programul deschis, nu rulează cât merg track-urile.
  Oprit până nu alegi folderul. Corectez ce am spus mai devreme: NAS-ul e al bisericii, deci biblioteca poate sta acolo;
  doar actualizările (publice) rămân fără versuri.

## 2026-12-04 · Ecranele: Sala nu mai sare peste Scenă, fereastra nu mai fură tastatura; Editorul nu mai sare la început · 2026.12.4.11
- **Înainte:** cu un singur ecran extern ales pentru Scenă și niciun monitor ales pentru Sală, fereastra Sălii se deschidea
  peste Scenă. **Acum:** nu se mai deschide peste el; apare un mesaj care spune să alegi un monitor la Ecrane → SALĂ.
- **Înainte:** o fereastră de ecran apărea întâi unde credea aplicația veche (uneori peste program, o secundă) și lua
  tastatura. **Acum:** e pusă pe monitorul ales înainte să fie arătată, iar programul primește tastatura înapoi.
  Neverificat pe un Mac cu AirPlay (nu se poate simula): de confirmat de proprietar.
- **Înainte:** „Doar pe scenă” din Editor (și reîncărcarea aceleiași cântări când programul merge mai departe) ducea textul
  înapoi la prima secțiune și putea șterge ce nu era salvat. **Acum:** textul rămâne unde erai, iar ce n-ai salvat nu se pierde.

## 2026-12-04 · Reparat: slide-uri care dispăreau (a doua jumătate a unei strofe / a refrenului) · 2026.12.4.10
- **Înainte:** dacă o strofă sau un refren era în mai multe blocuri cu același nume (tăiat cu o linie goală), la prima
  atingere a ordinii cântării în program (mutat, scos, adăugat o secțiune) rămânea pe ecran doar primul bloc; restul
  dispăreau, deși în Editor erau scrise. La fel, tăierea unui bloc în Editor nu ajungea în programele cu ordine proprie.
  **Acum:** un nume din ordine înseamnă toate blocurile lui (`arrangementIndexes`); la Salvează în Editor, ordinile pe
  numere din cântare și din toate programele urmează blocurile noi (`remapArrangement`). O singură dată, pe fiecare
  calculator, ordinile deja stricate își primesc înapoi blocurile lipsă (`healArrangement`; nu atinge ce e pe ecran).

## 2026-12-04 · Engleza lângă română în Editor, butonul Bilingv mereu la vedere, două coduri QR · 2026.12.4.9
- **Înainte:** engleza unei cântări se lipea într-o fereastră separată (globul din bibliotecă), fără să vezi româna lângă.
  **Acum:** Editor → fila „Engleză”: fiecare bloc al cântării (ce desparte un nume sau o linie goală) are româna în stânga
  și căsuța de engleză în dreapta. „Caută / lipește tot textul” deschide fereastra veche; textul se așază singur pe blocuri.
- **Înainte:** dacă „Verse 1” era tăiat în două slide-uri cu o linie goală, toată engleza de la Verse 1 apărea sub fiecare.
  **Acum:** fiecare bloc are engleza lui (prima cu prima); engleza scrisă o singură dată se împarte între blocuri după mărime.
- **Înainte:** butonul „Bilingv” de lângă ordinea cântării apărea doar la cântările care aveau deja engleza. **Acum:** e
  mereu acolo; la o cântare fără engleză deschide Editorul pe fila „Engleză”.
- **Înainte:** în „Pe telefon” era un singur cod, numit „Aplicația Reverb”, care ducea de fapt la telecomanda de pe Wi-Fi
  (m.html). **Acum:** sunt două coduri, fiecare cu numele lui: Aplicația Reverb (online) și Telecomanda de pe Wi-Fi.

## 2026-12-04 · Doar câteva cuvinte dintr-un rând pe scenă · 2026.12.4.8
- **Înainte:** „Doar pe scenă” ascundea de sală tot rândul. **Acum:** dacă selectezi doar câteva cuvinte (de ex. „(Fie-Ți milă!)”),
  clic dreapta → „Doar pe scenă” le pune între `<<` și `>>`: sala vede rândul fără ele, scena îl vede întreg. Încă o dată pe
  aceleași cuvinte scoate semnele. Tot rândul selectat (sau doar cursorul pe rând) = semnul „>” ca înainte.

## 2026-12-04 · Dublurile din bibliotecă se unesc (după versuri) · 2026.12.4.7
- **Înainte:** aceeași cântare stătea de 2–7 ori în bibliotecă sub titluri diferite (ProPresenter, FreeShow, Planning Center,
  scrisă de mână). **Acum:** verificarea din fundal le unește o singură dată pe fiecare calculator: cântări cu cel puțin 85%
  din versuri comune (față de cea mai lungă). Rămâne cea din Planning Center, apoi cea folosită în programe, cu track-uri,
  cu acorduri, cea mai completă; ia etichetele, tonul și (dacă nu are) acordurile celorlalte. Programele arată spre cea
  păstrată. Celelalte merg în `Documents/Betleem/cos/dubluri-unite-….json`, după o copie a bibliotecii. Nu atinge ce e în
  programul deschis, nici cântările cu track-uri proprii. De mână: butonul „Dubluri” de sub lista de cântări (întreabă întâi).
- Biblioteca nu se trimite prin actualizări (versurile au drepturi de autor, actualizările sunt publice): fiecare calculator
  își unește singur dublurile, cu aceeași regulă.

## 2026-12-04 · Biblioteca: clic = vezi cântarea, ＋ = în program, dublu-clic = schimbi numele · 2026.12.4.6
- **Înainte:** un clic pe o cântare din bibliotecă o punea direct în program. **Acum:** clicul îi deschide versurile sub
  rând (al doilea clic le închide), cu „＋ În program” și „Editează”. În program intră din ＋ (pe rând sau sub versuri),
  din clic dreapta → „Adaugă în program” sau cu Enter, ca înainte.
- **Înainte:** o cântare aflată deja în program era pusă încă o dată, cu un mesaj după. **Acum:** întreabă întâi
  „Sigur o vrei încă o dată?”.
- **Înainte:** dublu-clic pe o cântare din bibliotecă deschidea panoul cu detalii. **Acum:** dublu-clic îi schimbă numele
  pe loc (Enter salvează, Esc renunță). Detaliile au rămas la „Editează”.
- Reparat: clic exact pe desenul creionului sau al coșului punea cântarea în program în loc să o editeze / șteargă.

## 2026-12-04 · Momentele scrise ca „cântări” ies din bibliotecă · 2026.12.4.5
- **Înainte:** momente ca „ACT 2 dialog și predică”, scrise în Editor cu un cuvânt la întâmplare în loc de versuri, rămâneau
  în bibliotecă printre cântări. **Acum:** verificarea din fundal le mută în coș (`Documents/Betleem/cos/momente-scoase-din-biblioteca-….json`):
  doar „cântări” fără sursă, cu cel mult un cuvânt ca text (care nu e titlul) și nefolosite în niciun program. Momentele se
  adaugă din program, cu ＋ → predică / rugăciune / anunțuri / altceva.

## 2026-12-04 · Rânduri doar pentru trupă (sala nu le vede) și cântări pregătite singure · 2026.12.4.4
- **Înainte:** un rând ca „INSTRUMENTAL: |Bm---|F#m---|Em---|D-F#-|” apărea și în sală, ca orice vers. **Acum:** rândurile
  doar cu acorduri și bare (cu sau fără „Instrumental / Solo / Interludiu” în față) apar numai pe monitorul de scenă;
  sala rămâne fără text la acel slide, iar miniatura scrie „doar pe scenă”. Orice alt rând se poate ascunde de sală din
  Editor: selectezi, clic dreapta → „Doar pe scenă” (pune „> ” în fața rândului; încă o dată îl scoate).
- **Înainte:** litera mare la început de rând se făcea doar din butonul „Pregătește toată biblioteca”. **Acum:** o cântare
  importată sau scrisă în Editor e pregătită singură (etichete, acorduri la locul lor și pe toate strofele, fără /: :/,
  literă mare). Cântările vechi sunt verificate în fundal, la 2 minute după pornire și o dată pe zi: doar cele care nu sunt
  în programul deschis și doar dacă secțiunile rămân aceleași; înainte se face o copie a bibliotecii. Se oprește din
  meniul Editare → „Pregătește singur cântările”. Butoanele de sub listă au rămas (nume standard, acorduri de pe internet).

## 2026-12-04 · Categoriile din Cântări se strâng, „Scena obișnuită” se poate aranja (ca o copie) · 2026.12.4.3
- **Înainte:** în fila Cântări, butoanele de categorii (Colinde, Laudă, Vital…) ocupau tot timpul câteva rânduri deasupra
  listei. **Acum:** stau strânse; se deschid din butonul cu etichetă din căsuța de căutare (alegerea se ține minte pe
  calculator). Categoria aleasă rămâne la vedere și când sunt strânse.
- **Înainte:** la Ecrane → Scenă, „Aranjează” era stins cât timp era aleasă „Scena obișnuită”. **Acum:** se deschide o
  copie a ei (cu ce e bifat la „Ce apare pe scenă”); butonul e „Salvează ca scenă nouă”, iar la „Renunță” după ce ai
  mutat ceva te întreabă dacă o păstrezi ca scenă nouă. „Scena obișnuită” rămâne neschimbată.

## 2026-12-04 · Editorul: titlul se poate scrie, o linie goală = slide nou · 2026.12.4.3
- **Înainte:** în Editor, titlul stătea pe același rând cu Ton / BPM / − / ＋ și, pe panoul îngust, rămânea un pătrat în
  care nu se putea scrie. **Acum:** titlul are rândul lui, pe toată lățimea; Ton, BPM și − / ＋ dedesubt.
- **Înainte:** o linie goală în mijlocul unei strofe făcea o parte „fără nume” (putea ieși din aranjament). **Acum:** la
  Salvează, partea de după linia goală primește din nou eticheta strofei (`labelBlankSplits` în song.ts, cu test), deci e
  un slide nou al aceleiași secțiuni, cu culoarea ei și în toate aranjamentele.
- **Înainte:** Editorul se deschidea pe „Structură”. **Acum:** pe **Text** (cu indicația „O linie goală între versuri =
  slide nou”); a doua filă se numește „Slide-uri” (clic pe un rând / Unește), pentru cine o vrea.

## 2026-12-04 · Bara de navigare din stânga (aspect nou, oprită la început) · 2026.12.4.2
- **Înainte:** modulele se schimbau doar din taburile de sus (Live / MD&TRACK / Planificare / Ecrane).
  **Acum:** la fel, dacă nu schimbi nimic. Nou, opțional: Vizualizare → „Bara de navigare în stânga (aspect nou)” pune
  Planificare, Proiecție, MD & Track, Lumini (+ Asistent, Setări) într-o bară de sticlă în stânga, în Live și în
  Planificare; cât e pornită, taburile de sus se ascund. Se ține minte pe fiecare calculator (`reverb.rail`).
- Butoanele barei apasă butoanele existente (`public/rail.js`), fără logică proprie.
- De făcut: un loc la îndemână pentru „Ecrane” când bara e pornită; bara de sus după machetă.

## 2026-12-04 · Redesign, etapa 1 încheiată · 2026.12.4.1 (calculator) + Reverb online (telefon)
- **Iconițe.** **Înainte:** emoji în etichete, meniuri, indicații și mesaje. **Acum:** un singur set (Lucide, `icons.css`,
  și în `apps/web`); unde nu încape o iconiță (mesaje, meniuri, indicații) emoji-ul a fost scos. Rămân intenționat: ⚠ la
  avertismente, iconițele anunțurilor (vin din textul scris), cele din PDF.
- **Culori.** **Înainte:** zeci de nuanțe pentru aceeași stare. **Acum:** verde = activ / confirmat (#32d074), portocaliu
  = avertizare (#ffb340; galbenul a devenit portocaliu), roșu = eroare / ștergere (#ff453a), albastru = acțiunea principală.
- **Colțuri** pe o singură scară (6 / 8 / 12 / 16 / 20). Marginile și padding-ul NU au fost atinse (urmează pe module).
- **Modul zi.** **Înainte:** alb / gri simplu. **Acum:** fundal cu lumină colorată slabă (albastru, roz, mentă, violet),
  panouri albe translucide cu margine de lumină; ferestrele plutitoare mai pline. Butonul activ (Acorduri) se citește ziua.
- **MD & Track.** **Înainte:** track-urile și mixerul pe negru mat. **Acum:** sticlă neagră (luciu, margine de lumină,
  blur), zi și noapte; faderele ca plăcuțe de sticlă.
- **„REVERB” imprimat** în colțul fiecărui meniu, popover și ferestre (`::after` în ds.css).
- Telefon: bara de taburi opacă; „Oameni” ca titlu scurt.
- Nicio comandă nu și-a schimbat locul; date și API neschimbate.

## 2026-12-04 · Telefonul reorganizat (Reverb online), publicat
- **Înainte:** taburile sus: Planific / Proiectez / MD & Track / Oameni; fiecare tab o pagină lungă.
  **Acum:** taburile jos: Planificare / Proiecție / Muzică / Oameni (Oameni doar la lideri).
- **Muzică** = Repetiții | Bibliotecă | Studio (un spațiu pe ecran, ținut minte). „Repetă acasă” = Bibliotecă.
  Studio = „Deschide MD & Track” + „Pregătește trupa” (tonul și ordinea strofelor rămân aici).
- **Proiecție** = doar „Mută slide-urile”. **Înainte** „Pregătește de acasă” era aici; **acum** orice moment se
  pregătește din Planificare (atingi momentul în program). Alegerea fundalului nu mai e pe telefon (o face omul de
  la proiecție; fundalul pus la biserică rămâne).
- Salutul și rândul „Locuri libere / Când pot sluji / Propune” apar doar în Planificare.

## 2026-12-04 · Redesign, etapa 1 (început): un singur set de iconițe pe calculator, Setările pe 5 grupe · nepublicat încă
- **Înainte:** butoanele aveau emoji amestecate cu iconițe (💝 Colectă, 🎸 Acorduri, 🔢 1·4·5, ⚙, 📥, 🎛…).
  **Acum:** în Live și Planificare, etichetele fixe folosesc doar setul Lucide din `icons.css` (34 de iconițe adăugate).
  Rămân de trecut: etichetele scrise din cod (liste, meniuri, mesaje) și aplicația de pe telefon.
- **Înainte:** ⚙ Setări avea 18 căsuțe la rând. **Acum:** 5 grupe: Biserica și aspectul · Ecrane · Sunet · Conectări ·
  Calculatoare și acces. Aceleași căsuțe, aceleași ferestre în spate.
- **Înainte:** „Propuneri” era o căsuță în Setări. **Acum:** Ajutor → „Propuneri și păreri pentru aplicație”.
- Pe telefon (ramura `telefon-nou`, nepublicată): bara de taburi jos, Planificare / Proiecție / Muzică / Oameni; Muzică =
  Repetiții | Bibliotecă | Studio; Proiecția doar mută slide-urile; orice moment se pregătește din Planificare.

## 2026-12-03 · 🖼 Fundalurile din ProPresenter, pe foldere · 💝 Colectă la îndemână · 2026.12.3.5
- **Înainte:** Fundaluri era o singură listă; listele de media din ProPresenter (Motion, Anunțuri, Countdowns…) nu se
  puteau aduce. **Acum:** ⇪ Din ProPresenter are a treia bifă, „Fundalurile și fișierele media”: fiecare listă din
  ProPresenter devine un **folder** la Fundaluri, cu fișierele ei (clonate, fără loc în plus pe Mac; ce există deja nu se
  dublează; ce a rămas pe alt calculator e numărat ca lipsă).
- Nou la Fundaluri: rândul de foldere (apare doar dacă există foldere; „Fundaluri” = cele fără folder, exact lista de
  dinainte), 📁 pe o poză o mută în alt folder sau într-unul nou, ✎ redenumește folderul, „Adaugă” pune fișierele în
  folderul deschis. Video-urile se încarcă doar când se văd.
- **Înainte:** „💝 Versuri sus + QR” era doar în ⚙ Ecrane. **Acum:** și butonul **💝 Colectă** lângă „↔ 1 rând”, pe
  cântarea aleasă din program (același lucru; al doilea clic o face la loc).

## 2026-12-03 · ⇪ Importul din ProPresenter nu mai face programe din folderele de fundaluri · 2026.12.3.4
- **Înainte:** „⇪ Din ProPresenter” citea și fișierul Playlists/Media (CMG Backgrounds, Motion, Countdowns, Anunțuri…) și
  făcea din fiecare listă de fundaluri un „program” cu dată de azi; chiar și programele adevărate apăreau azi, cu
  „21 locuri libere”. **Acum:** se citește doar Playlists/Library; o listă fără nicio prezentare nu devine program;
  programele vechi importate intră direct în **Arhivă** (nu în calendar, nu la „Locuri libere”).
- La Betleem: cele 15 liste de fundaluri importate greșit au fost scoase (copie în `Documents/Betleem/cos/
  programe-propresenter-scoase-2026-12-03.json`), cele 17 programe adevărate din ProPresenter sunt în Arhivă.
- Reverb online, telefon: pagina nu se mai vede pe sub ceas, deasupra tab-urilor (fâșie plină până la mijlocul lor).
## 2026-12-03 · 🎤 Structura duminicii spusă și pe telefon (Reverb online → Planific) · 2026.12.3.3
- **Înainte:** în Planific pe telefon, 🎤 înțelegea doar titluri de cântări („Mii de laude în G, apoi…”). O structură
  spusă („rugăciune, trei cântări de laudă, predica”) nu intra deloc. Pe iPhone, cu Reverb pus pe ecranul principal,
  recunoașterea vocii din Safari putea să rămână agățată: 🎤 roșu și pagina nu mai răspundea.
  **Acum:** în „Cântări în program”, 🎤 înțelege și toată duminica, la fel ca Asistentul din aplicație (același fișier,
  `outline.js`), chiar și fără virgule, cum scrie dictarea telefonului. Dacă programul are deja momente, întreabă întâi.
  Pe iPhone, din iconița de pe ecran, 🎤 pornește dictarea tastaturii (🎤 de pe tastatură), care merge sigur și fără limită
  de timp. Peste tot, o ascultare blocată se oprește singură după 30 de secunde, iar o a doua apăsare pe 🎤 o oprește.

## 2026-12-03 · 🎙 Structura duminicii spusă cu vocea, în Planificare · 2026.12.3.2
- **Înainte:** „Fă structura duminicii: rugăciune, trei cântări de laudă, anunțuri, predica…” mergea la AI-ul local, care
  primea uneltele pentru structura unei *cântări* (strofe, refren) și pe cele de echipă, nu pe cele de program. Stătea
  minute întregi la „…” și apoi nu făcea nimic. Iar ascultarea cu Whisper (aplicația de pe Mac) se oprea după 12 secunde
  sau la o pauză de o secundă, deci o listă spusă cu voce era tăiată la jumătate.
  **Acum:** Reverb înțelege singur, fără AI, o structură spusă într-o frază și o pune imediat în serviciul deschis, în
  ordine. Cântările fără titlu intră ca loc („Cântare de laudă”, „Cântare de încheiere”), iar „predica de 40 de minute” își
  ține minutele. Dacă serviciul are deja momente, Reverb întreabă întâi „Le înlocuiesc? (da / nu)”. Pentru cererile despre
  structura serviciului, AI-ul primește întâi uneltele de program (unealta nouă `set_outline`). Ascultarea durează acum
  până la 45 de secunde și se oprește la o pauză de 2 secunde. Ținut apăsat, ascultă până la 90 de secunde.

## 2026-12-03 · 🔑 O cheie de actualizări și pe Mac mini
- **Înainte:** actualizările se puteau semna doar pe MacBook (cheia principală și cea de rezervă erau acolo).
  **Acum:** Mac mini are cheia lui (`cheie-mac-mini.pem`). Aplicațiile o acceptă după prima actualizare semnată de pe
  MacBook care o aduce; de atunci se poate publica și doar din Mac mini.

## 2026-12-03 · ▤ Editorul în Proiectez, cu structura cântării (Reflow, ca în ProPresenter) · 2026.12.3.2
- **Înainte:** în modul Proiectez, panoul din dreapta avea doar Cântări · Biblia; Editorul era ascuns (doar în modul complet).
  **Acum:** Cântări · Biblia · **Editor** și în Proiectez. Clic pe o cântare sau pe un slide → Editorul are cântarea.
- **Înainte:** Editorul era doar textul (linie goală = slide nou). **Acum:** Editorul se deschide pe **▤ Structură**:
  fiecare secțiune (Verse 1, Chorus…) cu slide-urile ei, numerotate, exact cum ies pe ecran (după „rânduri pe slide”).
  Clic pe un rând = **✂ slide nou de acolo**; **⤒ Unește** pune la loc două părți ale aceleiași secțiuni; „┄ se rupe
  singur” arată unde taie aplicația o secțiune prea lungă. Slide-ul ales în stânga se aprinde și în structură. ⌘Z anulează.
  Aranjamentele pe numere (#2…) se renumerotează singure, ca nimic să nu se piardă. **✎ Text** e textul de dinainte.

## 2026-12-03 · 🗓 Planific pe telefon, compact: „Programare”, o singură listă
- **Înainte:** pe telefon, sus erau cardurile mari („Ești programat”, „Locuri libere în curând”, „Propune o cântare”,
  „Când pot sluji”, compunătorul de servicii) și abia după 2–3 ecrane de scroll venea lista serviciilor.
  **Acum:** cardurile devin un rând de butoane mici (⚠ Locuri libere · 🗓 Când pot sluji · 🎵 Propune); unul atins se
  deschide sub ele (aceleași culori de urgență). Pe laptop rămân în stânga, ca înainte.
- **Înainte:** „Ești programat” arăta toate locurile, și cele confirmate. **Acum:** arată doar ce cere ceva (de răspuns,
  „Cer să ies” în așteptare, prezentarea predicatorului); locurile confirmate apar în listă: serviciul e albastru, cu
  „tu: chitară, lider închinare”, iar „Cer să ies” e lângă numele tău în Echipa serviciului.
- **Înainte:** în listă, „10/20” (ocupate din total). **Acum:** „10 libere” / „complet” și bara de confirmați.
- Nou: filtrele **Toate / Doar unde slujesc / Cu locuri libere** (ținute minte pe telefon); butonul **＋ Serviciu**
  deschide compunătorul (data, numele, 8 duminici, ✦ Programează echipa), care înainte stătea mereu deschis.
- Nou: pe telefon un serviciu deschis are **Program | Echipa** (cu numărul de locuri libere), nu una sub alta.
- Nou pentru lideri: **Oameni pe duminici**, un tabel om × serviciu pe departament (✓ confirmat, ? așteaptă, ✕ nu poate,
  • s-a oferit, – a zis că nu poate, Σ câte servicii). Atingi o zi → se deschide serviciul pe Echipa. Copiile goale ale
  aceleiași zile nu ocupă coloane.
- „Bine ai venit în biserica” și rândul cu rolurile nu mai apar pe telefon; bara de sus nu mai intră sub ceas
  (black-translucent pe iPhone, ca aplicație).

## 2026-12-03 · 🎼 Schimbarea tonului cu cel mai bun algoritm deschis (Signalsmith Stretch)
- **Înainte:** tonul se schimba cu un algoritm simplu (două capete de citire), care poate suna metalic la ±3 semitonuri.
  **Acum:** Signalsmith Stretch 1.3.2 (MIT, WASM): curat pe toată trupa și pe voci, același folosit în aplicații
  profesionale. Se încarcă doar când schimbi tempo-ul sau tonul (~110 KB). Dacă un telefon nu-l poate porni, rămâne
  cel simplu. Măsurat: −1 semiton → 414 Hz (aștept 415), +3 → 523 Hz.

## 2026-12-03 · 🎼 Tonul piesei pe telefon: − / + câte un semiton, acordurile la fel
- Nou în foaia 🎚 (Reverb online, pagina cântării): **Ton − A → Ab · −1 +** (până la ±6 semitonuri, **↺** înapoi). Sunetul
  se mută în tonul ales, tempo-ul rămâne; **„Acordurile în același ton cu sunetul”** (pornit): acordurile se schimbă și
  ele (A → Ab). Oprit: acordurile rămân în tonul ales sus (ca un capodastru) și se mută doar sunetul. Tonul ales sus
  mută și sunetul când sunt legate.
- **Înainte:** la alt tempo decât 1× faderele se opreau (se auzea doar mixul). **Acum:** tempo-ul și tonul merg cu
  faderele (Click / Guide / Trupa / Vocals) pe ecran; cu ecranul blocat se aude mixul, la tempo-ul ales, în tonul original.

## 2026-12-03 · ♩ Tempo în BPM pe telefon + tonul corect în listă
- **Înainte:** „Viteză 0,5× … 1,25×” într-o listă. **Acum:** **Tempo − 166 BPM +** (BPM-ul cântării sau cel din numele
  track-ului; fără BPM, în %), un pas la fiecare atingere, ținut apăsat merge singur, **↺** înapoi la tempo-ul piesei.
  Tonul rămâne același. La alt tempo decât cel original se aude mixul întreg (faderele revin la tempo-ul piesei).
- **Înainte:** la tonuri ca G#, D#, A# lista de tonuri arăta „C”. **Acum:** arată tonul cântării.

## 2026-12-03 · 🎧 Pagina cântării pe telefon (Reverb online), refăcută pentru repetiții
- **Înainte:** pe telefon cântarea apărea pe 2 coloane înghesuite (versuri rupte, acorduri pe rânduri separate), titlul,
  PDF și „Trimite echipei” ocupau o coloană, iar player-ul + mixerul jumătate din ecran, sus.
  **Acum:** o singură coloană, text mare (**Aa** schimbă mărimea, ținută pe telefon), titlul în bara de sus, iar
  ⤢ Toată piesa pe ecran / Structura / ✎ / PDF / Trimite echipei sunt în **⋯**. Jos: secțiunile și **o bară de player**
  (▶, timp, bara, 🎚). Mixerul (Click / Guide / Trupa / Vocals, M / S), viteza, Repetă și A–B se deschid deasupra barei
  cu 🎚 și se închid cu ✕. Pe tabletă / calculator, „toată piesa pe ecran” rămâne implicit.

## 2026-12-03 · 🎸 Ecranul de scenă: numere lângă acorduri, acorduri scoase dintr-un clic, fontul din sală · 🖼 fundal tras pe slide
- **Numere lângă acorduri.**
  - **Înainte:** pe scenă erau doar acordurile.
  - **Acum:** cu „🔢 1·4·5” apare și numărul fiecărui acord în tonul cântării, în paranteză: „G (1)”, „D/F# (5/7)”, „Em (6m)”, „F (b7)”. Tonul e cel ales în program. Un ton minor se numără de la relativa lui majoră, ca în cele mai multe partituri de worship.
- **Acordurile, scoase dintr-un clic.**
  - **Înainte:** acordurile se puteau scoate doar dintr-o aranjare a scenei, din ⚙.
  - **Acum:** în bara de deasupra slide-urilor (lângă Rânduri, Text, Font) e **Scenă: 🎸 Acorduri**. Un clic scoate acordurile de pe ecranul de scenă pentru toate cântările, încă un clic le pune înapoi. Merge și în aranjările scenei. Aceleași opțiuni sunt și în ⚙ → Scenă.
- **Fontul ca în sală.**
  - **Înainte:** scena avea fontul ei, Segoe UI, oricare era fontul din sală.
  - **Acum:** scena folosește fontul ecranului din sală, inclusiv cel pus pe o cântare sau pe un slide. Fontul ei separat se alege debifând „Aa Fontul ca în sală” în ⚙ → Scenă.
- **Fundal tras direct pe slide.**
  - **Înainte:** un fundal se putea fixa doar pe toată cântarea.
  - **Acum:** tragi un fundal din Fundaluri pe un slide, și secțiunea lui (de exemplu toate slide-urile Bridge) are acel fundal.
    - La ieșirea din secțiune revine fundalul cântării.
    - Slide-urile cu fundal propriu au 🖼; clic pe 🖼 sau „Fără fundal” tras pe slide îl scoate.
    - ⌘Z anulează.
    - Un fundal ales de mână în timpul secțiunii rămâne.

  Verificat pe hub de test (scena în browser, fundalul prin comenzi). Tragerea cu mouse-ul și ecranul de scenă real de pe Mac mini sunt **neverificate**.

## 2026-12-02 · 🏷 Slide-urile cântării pe timp, în MD&TRACK
- **Înainte:** slide-urile aveau deja un timp fiecare, dar în banda SECȚIUNI apăreau doar ca linii subțiri în blocul secțiunii, fără nume, greu de prins.
  **Acum:**
  - Sub SECȚIUNI e un rând nou, **SLIDE-URI**, cu câte o etichetă pentru fiecare slide: numărul și primul vers, în culoarea secțiunii.
  - Tragi o etichetă pe timp și slide-ul pleacă pe ecrane acolo. Se lipește de timpi; Alt = fără lipire.
  - Eticheta se mută doar între slide-ul de dinainte și cel de după, ca ordinea să rămână. Un slide mutat de mână rămâne unde l-ai pus.
  - Primul slide al unei secțiuni mută și începutul secțiunii.
  - Clic pe etichetă = cursorul sare acolo. Slide-ul de pe ecrane acum e luminat.
  - Totul se poate anula.

  Verificat pe hub de test, pe „Lumina lumii”. **Pe Mac mini e neverificat.**

## 2026-12-02 · ✦ Secțiuni automat: Pre-Chorus, tempo din CLICK, niciun anunț pierdut
- **Înainte:** la „S-a născut Mesia” a găsit doar Intro, din trei motive:
  - eticheta „Pre-Chorus” din versuri era citită ca refren, așa că un „Chorus” din ghid ajungea pe Pre-Chorus, iar un „Pre-chorus” rămânea nepotrivit;
  - „Pre-chorus”, scris cu cratimă, era despărțit în „pre” și „chorus”;
  - fără tempo pus, toate locurile erau aproximative, deși track-ul CLICK era acolo.

  Un anunț pe care nu-l înțelegea dispărea din listă.

  **Acum:**
  - Pre-Chorus e recunoscut ca pre-refren, cu sau fără cratimă.
  - Dacă lipsește tempo-ul, întâi îl ia din track-ul CLICK (ca ✦ Structura), apoi ascultă ghidul.
  - Fiecare anunț vorbit din ghid apare ca rând. Unul neînțeles apare nebifat, cu „am auzit „…”: nu știu ce secțiune anunță”. Numărătoarea nu apare.
  - Pe un ghid de probă la 156 BPM: 8 din 8, fiecare pe măsura de după anunț, toate la 90%.

  **Pe ghidurile reale de pe Mac mini e neverificat.**

## 2026-12-02 · ✦ Secțiuni automat: nu mai blochează MD&TRACK și găsește toate anunțurile ghidului
- **Înainte:** pe Mac mini, la „Lumina lumii”, ✦ Secțiuni automat a blocat MD&TRACK cât a ascultat ghidul. Pe GUIDE erau
  vreo 12 anunțuri, dar în listă au ieșit doar 6 rânduri, fără nicio strofă. Cauzele:
  - Whisper rula pe firul paginii și asculta tot track-ul de 4 minute, iar uneori de două ori;
  - din fiecare bucată de text se lua doar primul anunț („Verse one … Chorus” → doar Verse);
  - scrierile lui Whisper („Corus”, „Versul”, „Precorus”, „Bribge”) nu erau recunoscute sau primeau doar 65%;
  - rândurile nebifate spuneau doar „nu e în versurile cântării”.

  **Acum:**
  - Whisper rulează într-un Worker, separat de pagină. Butoanele și transportul merg cât ascultă: în probă, pagina s-a oprit cel mult 2 ms.
  - Dintr-un ghid liniștit se ascultă doar bucățile cu voce, câte una pentru fiecare anunț, la secunda lui exactă. Pe un ghid de probă de 2 minute cu 8 anunțuri, toate 8 au ieșit corect în 22 s.
  - Toate anunțurile dintr-o bucată de text contează.
  - Scrierile de mai sus sunt recunoscute; „Corus” și „Versul” contează ca sigure.
  - Rândurile nebifate spun ce e de făcut:
    - „Intro nu are versuri în cântare: rămâne nebifat”;
    - „versurile cântării nu au Pre-refren: adaugă-l în versuri dacă vrei să apară”.

  **Pe ghidul real de pe Mac mini e neverificat.**

## 2026-12-02 · 🩺 Verificarea calculatorului și a plăcii + motorul mai ușor (MD&TRACK etapa 13)
- **Înainte:** nu exista o cale de a afla dacă Mac mini-ul și placa bisericii duc 16 track-uri două ore fără sacadări.
  Pe fiecare track mergea un procesor de ton chiar și în tonul original. Când tempo-ul era schimbat, motorul aloca memorie
  nouă la fiecare pas. Cântarea următoare se pregătea din timp oricât de mare era.
  **Acum:**
  - **MD&TRACK → ⋯ → 🩺 Verificare (calculator și placă)** are doi pași:
    1. măsoară motorul cu 16 stem-uri pe acel calculator;
    2. urmărește redarea cât timp lași track-urile să meargă (2 ore pentru validare), cu sacadările, memoria, placa și întârzierea.
  - La final, raportul apare în cuvinte (✔ / ⚠ / ✖) și se salvează în `Documents/Betleem/rapoarte`.
  - Motorul e mai ușor:
    - 30–40% mai puțin timp pe bloc;
    - procesorul de ton e ocolit în tonul original;
    - nicio alocare la fiecare pas.
  - Cântarea următoare se pregătește din timp doar dacă încape în memorie lângă cea de acum. Dacă nu încape, se încarcă la alegere, ca înainte de etapa 2.
  - Testul nou de anduranță trece motorul prin 2 ore de slujbă: cântări, tempo, bucle, salturi, click. Rezultatul: nicio derivă și nimic care crește.

  **Validarea pe Mac mini și pe placa bisericii trebuie făcută de voi, cu butonul 🩺.**

## 2026-12-02 · 🎛 Rutarea pe bus-uri: Sală și In-ear (MD&TRACK etapa 12)
- **Înainte:** fiecare sursă (un track, click-ul, pad-ul, ghidul) mergea pe **o singură** ieșire a plăcii. Un track nu
  putea fi și în sală, și în căștile trupei. Rutarea era aceeași pentru orice placă. Mai exista un selector ascuns, „click
  pe alt dispozitiv” (`rtMet`), care ar fi mutat click-ul pe alt ceas, deci cu derivă.
  **Acum:** în 🎛 Rutare sunt două bus-uri:
  - **🔊 Sală**: faderul Master, pe 1-2;
  - **🎧 In-ear**: de exemplu pe 3-4, cu volumul lui și o bandă „In-ear” în mixer.

  Fiecare sursă merge pe Sală și In-ear, doar pe unul, nicăieri, sau direct pe o ieșire (ca înainte). Implicit își urmează
  **grupul**: *Click și ghid* doar în in-ear, *Voci* și *Trupa* pe amândouă. Grupul se ghicește după nume și se poate
  schimba pe track. Fiecare placă de sunet își ține **presetul ei**.
  - Pe o placă cu 2 ieșiri (laptopul), in-ear-ul se aude pe sală o singură dată, deci click-ul nu tace.
  - Când aceeași ieșire e folosită de două ori, apare un avertisment.
  - Rutarea de până acum devine presetul plăcii de acum și se aude la fel.

  Selectorul ascuns `rtMet` / `rtPad` a fost scos. Click-ul aplicației trece acum prin faderul Master când e pe sală.
  **Neverificat pe placa bisericii.**

## 2026-12-02 · 📱 Tempo-ul track-urilor de pe telefon
- **Înainte:** pe telefon, în MD&TRACK, tempo-ul se vedea, dar nu se putea schimba.
  **Acum:** sub secțiuni e un rând cu **−2 −1 · 72 BPM · +1 +2 · ↺**.
  - Instrumentalul se cântă mai repede sau mai rar, fără să schimbe tonul, iar click-ul urmează.
  - Apeși pe număr ca să scrii tempo-ul; ↺ îl pune înapoi pe tempo-ul original al track-urilor.
  - Când e schimbat, numărul e verde și arată și originalul.

## 2026-12-02 · 🎹 Asistentul aprinde culorile pupitrului după nume
- **Înainte:** asistentul pornea scenele pupitrului doar dacă le spuneai „luminile <nume>”, iar „stinge luminile” mergea
  doar pentru luminile DMX (pe care încă nu le aveți). **Acum:** „aprinde galben”, „aprindem roșu”, „pune albastru”,
  „aprinde sala”, „aprinde scena”, „culoarea alb cald” pornesc pe loc, fără AI, butonul cu acel nume. „Stinge luminile”
  pornește butonul **Stins**, iar „aprinde luminile” butonul **Scenă**, cât timp nu sunt aparate DMX.

## 2026-12-02 · 📥 Butoanele pentru pupitrul Eurolite, dintr-un clic
- **Înainte:** cele 16 scene MIDI ale pupitrului Eurolite DMX Operator trebuiau făcute de mână în Reverb (nume, culoare, notă).
  **Acum:** în tabul 💡 Lumini apeși **📥 Pupitru Eurolite**, alegi canalul MIDI al pupitrului și apar 16 butoane colorate:
  Scenă (proiectoare), Sala, Roșu, Portocaliu, Auriu, Galben, Verde, Turcoaz, Albastru deschis, Albastru, Violet, Magenta,
  Roz, Alb cald, Alb, Stins (Bank 1–2 din pupitru). Apăsat din nou, butonul le reface, nu le dublează.

## 2026-12-02 · 🎧 Repetițiile mele, pachetul 2, etapele B–D: mixer, secțiuni colorate, micul MD (Reverb online + hub)
- **Înainte:** pe telefon, la o cântare se auzea un singur fișier odată (Guide sau Full mix sau un track); versurile nu
  urmăreau muzica; butoanele de jos (V1 C V2…) doar derulau textul.
  **Acum (B, mixerul):** la cântările trimise cu grupe, sus e ▶, bara cântării și **🎚**: câte un fader pentru Click,
  Guide, Trupa și fiecare track lăsat separat, cu **M** (mut) și **S** (solo). Toate cântă exact împreună. Nivelurile se
  țin minte la fiecare cântare (și nivelul click-ului devine cel de pornire la cântările noi). Fișierele se descarcă o
  dată și rămân pe telefon (se șterg singure după 30 de zile nefolosite). La altă viteză decât 1× și cu ecranul blocat
  se aude **Mixul întreg** (fără click), cu tonul păstrat; faderele revin când te întorci la 1× / în aplicație.
  **Acum (C, secțiunile):** când cântarea are harta secțiunilor, versurile apar în ordinea din track-uri, iar secțiunea
  care se cântă e **colorată cu culoarea ei** (aceeași ca pe ecrane: refrenul galben, strofa albastră, bridge-ul mov) și
  ecranul o urmărește singur (nu când derulezi tu). Jos, butoanele devin **micul MD**, mari pentru deget: atingi
  „V1” → acolo; atingi iar → încă o dată de la început; **ții apăsat** → secțiunea se repetă în buclă (🔁 Repetă o
  oprește). **⏱ Imediat / La final**: saltul se face pe loc sau la sfârșitul secțiunii care cântă (butonul ales clipește).
  **Acum (D):** liderii văd în 🎧 Repetițiile mele și programele la care nu sunt puși, dacă au cântări cu audio
  („ca lider”). Pagina nu se mai reîncarcă singură (la o versiune nouă) cât timp e deschisă o cântare.
- Pe calculator (hub): harta trimisă ține ordinea pe numerele secțiunilor scrise, ca telefonul să nu le încurce când
  două secțiuni au același nume. Cântările trimise înainte (un fișier pe fel) merg ca înainte, câte unul.
- Verificat în Chrome pe calculator (pagină de probă cu fișiere de test). **Neverificat încă pe iPhone/Android reale**
  (mai ales ecranul blocat și memoria la cântări lungi).

## 2026-12-02 · 🎧 Repetițiile mele, pachetul 2, etapa A: Click / Guide / Trupa separate (hub + Reverb online)
- **Înainte:** din MD&TRACK, ☁ trimitea fiecare track ales ca fișier separat (Click și Cue nu plecau deloc), iar pe
  telefon se auzea doar unul odată: la Noel, click-ul era încet, pe fundal, fără control.
  **Acum:** fereastra **☁ Pentru repetiții** are la fiecare track o grupă, ghicită după nume și schimbabilă:
  **Click · Guide · Trupa · Fader separat · Mix întreg · nu se trimite**. Calculatorul bisericii amestecă track-urile
  Trupei într-un singur fișier (cu volumul și pan-ul din MD&TRACK, fără să clipească), face și un **Mix** fără click
  (pentru ecranul blocat) și trimite totul cu un singur buton „☁ Trimite cântarea”. Ce nu s-a schimbat nu se mai trimite;
  copiile vechi care nu mai sunt în plan se șterg; fișierele rămase fără rând (de la eroarea din 2 dec.) se curăță singure.
- **Nou:** se trimite și **harta secțiunilor** (unde începe fiecare secțiune, în secunde; fără versuri). Dacă versurile
  sau ordinea s-au schimbat după ce a fost făcută harta în MD&TRACK, fereastra spune asta și harta nu pleacă.
- Pe telefon, faderele și secțiunile colorate vin în etapele B și C. Verificat pe un hub de probă; netrimis încă de pe Mac mini.

## 2026-12-02 · 🎹 MD&TRACK: butoane MIDI cu „Învață” (etapa 11)
- **Înainte:** MIDI-ul putea porni doar ⚡ Comenzi și scene de lumini; transportul și secțiunile din MD&TRACK nu.
  **Acum:** MD&TRACK → ⋯ → **🎹 Butoane MIDI (Învață)**: apeși 🎓 la o acțiune, apoi butonul de pe pad, pedala sau nota din
  Ableton (IAC Driver). Acțiuni: ▶/❚❚, ⏹, secțiunea următoare / anterioară, 🔁 buclă, click, tap tempo și secțiunile
  1–8 ale cântării (sare la măsura următoare). Un buton deja folosit de o ⚡ Comandă sau de o scenă de lumini nu se ia:
  Reverb spune unde e. Se ține minte pe calculatorul la care e legat controller-ul. Neverificat cu un controller real.

## 2026-12-02 · 🎙 MD&TRACK: comenzi vocale doar din listă, cu cuvintele voastre (etapa 10)
- **Înainte:** microfonul MD (mereu deschis) lua orice frază: ce nu era comandă de muzică ajungea la Asistent.
  **Acum:** la microfonul MD spui întâi **„Reverb”** („Reverb, refrenul”, „Reverb, buclă”, „Reverb, stop”). Ce se
  vorbește sau se cântă fără el nu face nimic; frazele lungi sunt ignorate; de acolo merg doar pornit/oprit, secțiunile,
  bucla, click-ul și mut / solo / volumul track-urilor. Tempo, ton și ordinea strofelor: doar cu butonul 🎙.
  Cuvântul se schimbă sau se oprește în ⚙ Rutare → Cuvântul de pornire.
- **Nou:** în ⚙ Rutare → **Cuvintele voastre**: „Refren = Cor; Final = Coda; Gloria = Aleluia”. Se pot spune și numele
  secțiunilor așa cum sunt scrise în cântare („Gloria”). Comenzi noi: „buclă pe refren”, „oprește bucla”.
  Pe ecran apare ce a înțeles („🎙 «strofa doi» → Strofa 2 (la măsura următoare)”).
- Butonul 🎙 merge ca înainte: ce nu e comandă de muzică ajunge la Asistent. Neverificat cu microfonul MD real.

## 2026-12-02 · 🎧 Repetițiile mele: track-urile pe telefon (hub 2026.12.2.26 + Reverb online)
- Nou în **Reverb online** (pe telefon), tabul **MD & Track**: cardul **🎧 Repetițiile mele** cu cântările serviciilor la
  care ești pus (următoarele 45 de zile); cele cu audio au 🎧. Pe pagina cântării, deasupra acordurilor: **Guide /
  Full mix / Instrumental / fiecare track**, player cu ecranul blocat, viteză 0,5–1,25× fără schimbarea tonului,
  🔁 repetă piesa sau bucata A–B. Fiecare aude doar piesele serviciilor lui (baza de date verifică, nu pagina).
- Nou în Reverb pe calculator, ⚙ → 🔒 Securitate → **🎧 Repetițiile mele**: „Trimite singur, noaptea (02–05)” (oprit de
  la început) și „☁ Trimite acum”. Ia track-urile cântărilor din programele următoare (și pe cele venite de pe NAS),
  le comprimă o singură dată și le urcă privat; un WAV schimbat se trimite din nou. Click și Cue nu pleacă.
- Pe NAS: `music/Reverb/backup` și `music/Reverb/trackuri` pregătite pentru Betleem.

## 2026-12-02 · 💡 Tabul Lumini: scenele MIDI rămân la vedere (2026.12.2.25)
- **Înainte:** cu „Lumini DMX” pornite, dar fără aparate DMX, panoul DMX ocupa tabul Lumini și împingea scenele MIDI
  (pupitrul Eurolite) în afara ecranului. **Acum:** panoul DMX apare doar când există aparate DMX, iar tabul Lumini se
  poate derula dacă nu încape.

## 2026-12-02 · 📚 MD&TRACK: biblioteca de track-uri pe calculator și pe NAS (etapa 9)
- **Înainte:** butonul „🔗 Track-uri din folderul comun” lega doar folderele din Documente/Betleem/trackuri al căror nume
  era exact (sau aproape) titlul cântării; NAS-ul nu era folosit pentru track-uri.
  **Acum:** butonul se numește **🔗 Track-uri din bibliotecă (calculator + NAS)**:
  - caută și în folderul de pe NAS (îl alegi în 🔒 Securitate → 📚 Track-urile de pe NAS);
  - recunoaște nume ca „Domnul Miracolelor - 72 BPM - G” sau „Cântare/Stems/…” și potrivește după titlu, BPM și ton;
    ce nu e sigur apare „de verificat”, nu se leagă singur;
  - track-urile de pe NAS ale cântărilor din program se copiază pe acest calculator în fundal (aplicația merge mai
    departe); duminica nu mai depinde de NAS. **⬇ Copiază tot** le aduce pe toate;
  - a doua oară e rapid: fișierele neschimbate nu se mai deschid.
  Neverificat pe NAS-ul bisericii.

## 2026-12-02 · 💡 Lumina pe slide și operatorul vede luminile în program (2026.12.2.23)
- **Înainte:** o scenă de lumini se lega doar de un moment sau de o secțiune a cântării, iar operatorul nu vedea în
  program ce lumină vine. Dacă cineva edita concertul în Planificare, legăturile se pierdeau.
  **Acum:** clic dreapta pe un slide → **💡 Lumini pe acest slide…** (sau în Inspector → Lumini → „Acest slide”).
  Când slide-ul intră pe ecran, scena pornește singură. Pe slide apare **💡 numele scenei**, iar în program, sub fiecare
  moment, scena lui. Totul se vede doar la operator, nu pe proiector. Legăturile rămân și după editarea în Planificare.
  Merge pentru scenele MIDI (pupitrul Eurolite) și pentru cele DMX.

## 2026-12-02 · 🖥 Zonele calculatoarelor, faza Z4: ce poate duce fiecare calculator, și unde rulează AI-ul local (2026.12.2.23)
- **Înainte:** alegeai zonele fără niciun ajutor. **Acum:** în 🖥, sub bife, Reverb arată ce poate duce acest calculator:
  🗓 Planificare (oricare), 🖥 Proiecție (doar cu un monitor în plus), 🎚 MD&TRACK (cu cel puțin 8 GB RAM; spune și câte
  ieșiri audio are), 💡 Lumini (oricare), ✦ AI local (cu cel puțin 16 GB). Butonul „Bifează propunerea” le bifează; tu decizi.
- **Înainte:** adresa AI-ului local (Ollama) se scria de mână în ⚙ Asistent. **Acum:** tot în 🖥 alegi din listă pe ce
  calculator rulează (cu RAM-ul fiecăruia), iar „Verifică” spune dacă răspunde și ce modele are, sau ce trebuie făcut pe
  acel calculator. Asistentul rămâne pe calculatorul principal; doar „gândirea” AI-ului local se face pe cel ales.

## 2026-12-02 · 🗺 MD&TRACK: harta cântării (Song Map) și versurile pe măsuri (etapa 8)
- **Înainte:** în interiorul unei secțiuni, slide-urile versurilor se împărțeau egal în secunde, așa că un slide se putea
  schimba la mijlocul unei măsuri. Nu se vedea de unde vine o secțiune și cât de sigură e, iar o analiză automată nouă
  putea muta o secțiune pusă cu grijă.
  **Acum:**
  - slide-urile fiecărei secțiuni se schimbă pe început de măsură (când cântarea are tempo);
  - un slide anume îl poți muta trăgând de linia lui subțire din secțiune, iar rămâne acolo;
  - clic dreapta pe o secțiune → **🔒 Blochează**: nu se mai trage din greșeală și analiza automată n-o mai mută;
  - ținând mouse-ul pe o secțiune vezi măsura, câte măsuri ține, de unde vine (ghid, muzică, Ableton, pusă de mână) și
    cât de sigură e; cele sub 50 % sunt hașurate, „de verificat”.
  Secțiunile salvate înainte rămân cum erau până le muți sau le pui din nou. Neverificat pe placa bisericii.

## 2026-12-02 · 🖥 Zonele calculatoarelor, faza Z3: comenzile merg la calculatorul potrivit (2026.12.2.20)
- **Înainte:** ▶ / ⏸ / secțiunea de pe telefon (MD&TRACK) și „✦ Secțiuni automat” din Asistent plecau la toate
  calculatoarele; răspundea cel care avea track-urile încărcate. Din Z2, dacă niciun calculator cu MD&TRACK nu era deschis,
  comanda nu o mai făcea nimeni.
  **Acum:** fiecare calculator îi spune programului ce zone are. Comanda merge **doar la calculatorul cu MD&TRACK** (și o face
  chiar dacă operatorul lui e pe Live). Dacă el nu e conectat: o preia cel bifat „poate duce”; dacă nici el, **o face
  calculatorul principal**, care pornește singur track-urile, și toți operatorii văd „⚠ Niciun calculator cu MD&TRACK nu e
  conectat: comanda se face aici. Alege zona în 🖥.” Duminica nu se oprește.
- **Înainte:** în 🖥 apăreau doar calculatoarele găsite prin rețea (unele Wi-Fi-uri le ascund). **Acum:** apar și cele
  conectate la program, cu „lucrează pe acest program”.
- Muzica dinainte de serviciu și Lumini MIDI rămân pe bifele lor („… de pe acest calculator”): sunt legate de un cablu.

## 2026-12-02 · 2026.12.2.20 · 🎧 Repetițiile mele, etapa 2: track-urile pleacă în Reverb online (comprimate, private)
- **Înainte:** track-urile stăteau doar pe calculatorul bisericii (WAV, ~90 MB fiecare); Reverb online nu avea audio.
  **Acum:** în MD&TRACK, meniul de unelte → **☁ Pentru repetiții (Reverb online)**: fiecare track al cântării are tipul
  lui (GUIDE / INSTRUMENTAL / FULL MIX / TRACK, ghicit din nume, se poate schimba; Click și Cue nu se trimit), se trimite
  comprimat (AAC, cu afconvert din macOS: 97 MB → 2,9 MB în 3,5 s), se înlocuiește sau se șterge; același fișier de două
  ori = o singură copie; se vede spațiul folosit (limita noastră 850 MB din 1 GB gratuit). Cere bifa „Avem dreptul să
  dăm aceste track-uri echipei”. Merge doar pe Mac și doar cu calculatorul legat de Reverb online.
- Reverb online: migrarea `20261202150000_reverb_rehearsal_audio` (aplicată; backup în schema `backup_20261202`):
  `songs.meter`, tabelul `song_audio`, bucket-ul **privat** `repetitii`, regula `private.can_hear` (liderii, plus cei puși
  și neretrași pe un program de acum 2 zile până peste 45 de zile care are piesa). `reverb-hub` v5: audioList/Put/Done/Del.
  Verificat în bază: liderul are acces, un membru nepus pe program nu. **Neverificat:** o urcare reală de pe calculatorul
  bisericii (nu era legat) și ascultarea pe telefon (etapa 3).

## 2026-12-02 · ✦ MD&TRACK: structura cântării din muzică, fără ghid (etapa 7)
- **Înainte:** dacă pachetul de track-uri nu avea ghid vorbit, „✦ Secțiuni automat” spunea „Nu găsesc un track cu ghid
  vorbit” și secțiunile se puneau de mână.
  **Acum:** Reverb ascultă muzica (toate track-urile în afară de click și ghid), găsește pe măsuri unde se schimbă
  cântarea și ce părți se repetă (aceeași literă), le numește (strofă, refren, bridge, intro, final) și îți arată aceeași
  listă de confirmare, cu cât de sigur e. Pornește din ⋯ → **✦ Structura din muzică (fără ghid)**, din clic dreapta pe
  track-uri, sau singur când nu există ghid. Are nevoie de tempo (îl ia din track-ul de click dacă lipsește).
  Încercat pe o cântare de probă; pe cântări reale numele pot greși: de aceea vin cu procent și le confirmi tu.

## 2026-12-02 · 🤖 Asistentul stinge, aprinde și reglează luminile (după ideile din Asistent vocal) (2026.12.2.18)
- **Înainte:** asistentul doar făcea și pornea scene de lumini.
  **Acum:** poți spune sau scrie, fără AI și pe loc: **„blackout”** / „stinge luminile”, **„scoate blackout-ul”**,
  **„stop efecte”**, **„luminile la 50%”**, **„luminile mai încet / mai tare”**. Cu AI merg și „aprinde efectele”,
  „oprește automatul”. O scenă cu strobe sau cu un efect foarte rapid întreabă întâi „O pornesc? (da / nu)”, pentru că
  o comandă vorbită poate fi auzită greșit. „Fă o scenă albastră pe toate luminile” merge și în forma scurtă.

## 2026-12-02 · 🖥 Zonele calculatoarelor, faza Z2: pe fiecare calculator pornește doar ce ține de zonele lui (2026.12.2.17)
- **Înainte:** la deschiderea Reverb, pe **orice** calculator, chiar și cu ecranul „Ce faci astăzi?” încă deschis, se
  pornea motorul audio și se descărcau și decodau track-urile cântării curente. Măsurat pe „Domnul Miracolelor”
  (9 track-uri): **744 MB citiți și 1 motor audio**, și pe un calculator care doar planifică sau proiectează.
  **Acum:** asta se întâmplă doar pe calculatorul cu zona **MD&TRACK**. Pe unul cu Proiecție sau Lumini: **0 MB, niciun
  motor audio**. Dacă deschizi totuși MD&TRACK de mână acolo, motorul pornește, cu mesajul „Acest calculator nu are zona
  MD&TRACK: pornesc motorul audio aici”.
- **Înainte:** ușile „Ce faci astăzi?” erau mereu aceleași trei. **Acum:** arată doar zonele calculatorului, plus o ușă nouă
  **💡 Lumini** (deschide panoul de lumini). Un calculator cu o singură zonă intră direct în ea. „Toate funcțiile” rămâne.
- **Înainte:** ecranele de proiecție se deschideau singure pe orice calculator cu un monitor în plus. **Acum:** doar pe cel cu
  zona **Proiecție**. F2 / F3 și butonul de ecran merg oricum, pe orice calculator.
- Până nu alegi zone în 🖥, un calculator le are pe toate și totul merge exact ca înainte (verificat).

## 2026-12-02 · ✦ MD&TRACK: secțiunile din ghid, pe măsuri și cu confirmare (etapa 6)
- **Înainte:** „✦ Secțiuni automat” asculta ghidul și punea singur secțiunile, la „o măsură după anunț” calculată din
  BPM-ul programului (nu din grila track-urilor), fără să spună cât de sigur e. Ce greșea trebuia mutat de mână.
  **Acum:** fiecare secțiune cade exact pe prima măsură de după anunț, pe grila track-urilor. Înainte să se salveze ceva,
  apare o listă: secțiunea, măsura, ora și **cât de sigur** e (● verde / galben / roșu), cu motivul (de ex. „am auzit
  «chess»”, „nu e în versurile cântării”). Bifezi ce e bine, poți asculta de la prima, apoi **✓ Pune-le** (cu Anulează).
  Ce nu e în versuri vine nebifat. Când cere Asistentul, apare aceeași listă pe calculatorul cu track-urile.
  Neverificat cu Whisper pe un ghid real.

## 2026-12-02 · 🚑 Actualizarea stricată „2026.12.2.12” (de la 11:57) retrasă
- **Ce s-a întâmplat:** la 11:57 a plecat un pachet „2026.12.2.12” făcut dintr-o copie veche a codului (cu greșeala din
  2026.12.2.11 în control.html). Calculatoarele care l-au luat au rămas fără Live: programul și biblioteca nu mai apăreau
  (datele erau întregi: 1321 de cântări, 12 servicii pe Mac mini).
- **Reparat:** ramura `actualizari` pusă înapoi pe pachetul bun **2026.12.2.15** (semnat, verificat cu biblioteca reală);
  pe Mac mini instalat direct (vechiul pus deoparte în `update/hub-stricat-2.2.12`).
- **Ca să nu se mai repete:** `scripts/publish-update.mjs` refuză dacă pe GitHub e cod mai nou decât copia locală și dă
  mereu o versiune mai mare decât cea deja publicată.

## 2026-12-02 · ⚙ MD&TRACK: cântările se încarcă de două ori mai repede, fără să înghețe pagina (etapa 5)
- **Înainte:** la încărcarea unei cântări cu multe track-uri, pagina se oprea pe rând câte 0,2–0,5 secunde: butoanele,
  versurile și cursorul nu răspundeau. Pe proba cu 8 track-uri de câte 5 minute, încărcarea dura 3,2 s.
  **Acum:** track-urile WAV se citesc în fundal (un Worker), nu pe firul paginii. Pe aceeași probă încărcarea durează
  1,5 s, iar pagina se oprește cel mult 0,07 s. Aflarea tempo-ului din track-ul de click (🎯) merge tot în fundal.
  Fișierele mp3 sau cele la altă frecvență se încarcă la fel ca înainte. Neverificat pe Mac mini.

## 2026-12-02 · 🔁 MD&TRACK: buclă pe secțiune și waveform din cache (etapa 4)
- **Înainte:** la repetiție, ca să repeți refrenul, trebuia să dai clic înapoi pe el de fiecare dată.
  **Acum:** butonul **🔁** din bara MD&TRACK (lângă ⏭) pune în buclă secțiunea în care e cursorul. Mai poți da clic
  dreapta pe o secțiune → **🔁 Buclă pe „Refren”**. La capătul secțiunii, muzica se întoarce la începutul ei fără pauză,
  exact pe timp, iar versurile se întorc odată cu ea. Apasă din nou 🔁 ca să oprești bucla.
- **Înainte:** waveform-ul track-urilor se calcula din nou la fiecare deschidere a aplicației (câteva secunde pe
  cântări lungi). **Acum:** rămâne salvat în Documents/Betleem/cache și apare imediat. Dacă fișierul se schimbă, se calculează din nou.
- **Înainte:** după ce mutai sau ștergeai o secțiune, mesajul nu avea „Anulează” (merga doar ⌘Z).
  **Acum:** mesajul are butonul **Anulează**.
- Rămân pentru Song Map (etapa 8): împarte / unește / dublează secțiuni. Neverificat pe placa bisericii.

## 2026-12-02 · ⏱ MD&TRACK: setările click-ului (etapa 3)
- **Înainte:** click-ul bătea doar pătrimi, cu accent pe 1 mereu, tot timpul cât mergeau track-urile, și pornea odată cu muzica.
  **Acum:** în banda **Metronom** din mixer, **⋯ Setări**:
  - **Accent pe 1** pornit sau oprit;
  - **Subdiviziuni**: optimi, triolete sau șaisprezecimi (bătăile dintre ele mai încet);
  - **Cu track-urile, click-ul se aude**: tot timpul, doar la numărătoare, sau doar primele 4 / 8 măsuri (intro);
  - **Numărătoare înainte de ▶**: 1 sau 2 măsuri. La ▶, track-urile tac, click-ul numără pe grila cântării și muzica
    intră exact pe bătaie (și când pornești de la mijlocul cântării). Merge cu „Motor nou” și cere BPM-ul cântării.
  Implicit totul rămâne ca înainte (fără numărătoare, fără subdiviziuni). Neverificat pe placa bisericii.

## 2026-12-02 · 🩹 Reparat: pagina Proiectez / MD&TRACK din 2026.12.2.11 (2026.12.2.12)
- **Înainte (2026.12.2.11):** o linie din etapa 2 a ajuns, la commit, în altă funcție; pagina de control avea o eroare și
  nu pornea. **Acum:** linia e la locul ei, iar un test nou verifică la fiecare publicare că scripturile tuturor paginilor
  se pot citi, ca să nu mai plece o astfel de greșeală.

## 2026-12-02 · 🧠 AI-ul local (Ollama) ia mai puțină memorie (2026.12.2.12)
- **Înainte:** Ollama ținea deoparte 7,4 GB cu modelul qwen3:8b (memoria de lucru de 16k, 2,3 GB), încărcat 30 de minute
  după ultima întrebare; ventilatoarele porneau ușor.
  **Acum:** 6,2 GB (memorie de lucru de 8k, de ajuns: o cerere are 2–3k), iar modelul se eliberează după 15 minute.
  Viteza e aceeași (măsurat pe MacBook M1 Pro: comenzile 1–8 s). Conversațiile foarte lungi sunt scurtate de la cele mai
  vechi mesaje; regulile și ultima întrebare rămân mereu. În ai.json: `ollamaContext` (altă mărime), `ollamaKeepAlive`.

## 2026-12-02 · 🤖 Asistentul face scene de lumini (F8) (2026.12.2.12)
- **Înainte:** asistentul putea doar porni o scenă de lumini MIDI după nume.
  **Acum:** îi poți cere „fă o scenă Refren colind: Față pe albastru la 80% cu chase de 3 secunde, moving head-ul pe roșu”,
  „pune scena Plin la fiecare Chorus din cântarea 3”, „copiază scena Predică”, „verifică luminile”. Asistentul lucrează
  doar cu aparatele, grupurile, culorile și pozițiile din instalație: dacă ceri un aparat care nu există, îți spune ce
  aparate ai, nu inventează. Scenele făcute de el nu pornesc singure: le pornești tu (sau „pune luminile pe …”).
  Ștergerea unei scene cere confirmare. „Lumini pe X” găsește acum și scenele DMX.

## 2026-12-02 · 🖥 Zonele calculatoarelor, faza Z1: alegerea și starea
- **Înainte:** în 🖥 vedeai doar ce alte calculatoare cu Reverb sunt în rețea, ca să te conectezi la ele.
  **Acum:** tot în 🖥 bifezi ce face acest calculator: **Planificare, Proiecție, MD&TRACK, Lumini** (una sau mai multe) și
  ce **poate duce ca rezervă**. Alegerea se ține minte pe acel calculator. Dedesubt, un tabel cu toate calculatoarele:
  ● are zona, ◐ poate duce, online/offline, RAM și nuclee, plus un ⚠ când o zonă nu e pe niciun calculator online.
  Până nu bifezi nimic, fiecare calculator are toate zonele, deci nimic nu se schimbă duminica. Zonele încă nu opresc și
  nu pornesc nimic: asta vine în Z2 (doar ce trebuie pornește) și Z3 (comenzile merg la calculatorul potrivit).

## 2026-12-02 · 🎚 MD&TRACK: motorul nou devine implicit (etapa 2)
- **Înainte:** track-urile mergeau implicit pe motorul vechi (câte un player pe track, ținute în pas prin viteză; la tempo
  schimbat se puteau depărta zeci de ms). „Motor nou (probă)” trebuia bifat în ⚙ Rutare.
  **Acum:** **Motorul nou e implicit**: toate track-urile pe același ceas, fără derivă, saltul exact pe măsură. Dacă ceva
  nu merge, debifezi „Motor nou” în ⚙ Rutare → Motor audio și revii la cel vechi (după repornire).
- **Înainte:** la trecerea la cântarea următoare, track-urile se decodau atunci (o pauză de o secundă sau mai mult) și
  waveform-ul se decoda încă o dată. **Acum:** cântarea următoare din program cu track-uri se pregătește din timp, așa că
  trecerea e instantă; waveform-ul vine din aceeași decodare; track-urile ocupă jumătate din memorie.
- **Înainte:** cursorul și bulinele click-ului mergeau cu câteva zeci de ms înaintea sunetului. **Acum:** țin cont de
  întârzierea plăcii de sunet. Neverificat pe placa bisericii și pe Mac mini.

## 2026-12-02 · ⏱ Sunetul click-ului la alegere (MD&TRACK)
- **Înainte:** click-ul avea un singur sunet (bipul pătrat, mai înalt pe 1).
  **Acum:** în banda **Metronom** din mixer alegi sunetul: **Clasic** (bipul de până acum, rămâne implicit), **Metronom**
  (ca în studio, accent înalt pe 1), **Lemn**, **Shaker** (pentru închinare liniștită), **Clopoței de Crăciun**,
  **Clopoțel**, **Tamburină**. Când alegi, îl auzi o măsură. Toate sunt făcute de aplicație (fără fișiere, fără sunete
  din Ableton) și merg la fel cu track-urile (motorul vechi și „Motor nou”) și în track-ul Click făcut de 🎚 Click + Guide.
- **Înainte:** selectorul de ieșire al click-ului spunea doar „Unde iese”.
  **Acum:** explică: Principal 1-2 = pe sală, cu track-urile; o ieșire separată (Mono 3, Stereo 3-4) = doar în căști.
  Pe o placă cu 2 ieșiri spune că click-ul nu poate fi separat. Neverificat pe placa bisericii.

## 2026-12-02 · 📥 Lumini DMX: profilele aparatelor și poziții (F7) (2026.12.2.9)
- **Înainte:** aparatele DMX se alegeau doar din profilele generice (Dimmer, RGB, RGBW, moving head simplu).
  **Acum:** în ⚙ Instalația DMX → **Profile**:
  - **📥 Importă profil**: fișierul .qxf din QLC+ sau .json de pe open-fixture-library.org. Înainte să-l salvezi, Reverb îți
    arată ce n-a înțeles (acele canale rămân „altceva” și nu se mișcă);
  - **⧉ Copiază ca să-l schimbi** și **＋ Profil nou**: editorul de profil, cu moduri, canale, ce face fiecare, „fin”,
    valoarea de pornire și intervalele cu nume (de ex. „0-7 Închis; 8-249 Strobe; 250-255 Deschis”).
- Nou în editorul de scenă: la moving head, **🎯 Poziție** (pan / tilt), pe care o poți păstra cu un nume (Pupitru, Cor)
  și o poți încerca pe Live. Pentru roata de culori, gobo și shutter alegi după numele din profil, nu după cifre.

## 2026-12-02 · 〰 Lumini DMX: efecte (F6) (2026.12.2.8)
- **Înainte:** o scenă DMX era o lumină fixă (culoare și intensitate).
  **Acum:** în editorul de scenă, fiecare rând poate avea un efect: **Chase** (luminile vin pe rând), **Puls** (respiră)
  sau **🌈 Curcubeu**, cu durata unei ture în secunde, direcția (→ / ←) și „val” sau „toate împreună”. Pe panou apare
  **⏹ Stop efecte**: oprește mișcarea, iar luminile rămân aprinse. Scena apăsată din nou pornește iar efectele.

## 2026-12-02 · 🔗 Cântările scrise doar ca titlu își găsesc versurile (2026.12.2.7)
- **Înainte:** un program făcut dintr-un text de concert punea cântările care nu se potriveau exact cu biblioteca ca
  „altceva”, doar cu titlul, iar Asistentul spunea „Nu am găsit nimic în bibliotecă”.
  **Acum:** butonul **✓ Gata?** le arată („cântare scrisă doar ca titlu”); un clic pe rând le leagă de bibliotecă (și
  titluri aproape la fel: „să o” / „s-o”, solistul în paranteză) și le caută pe cele lipsă pe internet (Resurse Creștine
  întâi), le pune în bibliotecă cu eticheta **„de verificat”** și le leagă de program. Asistentul are aceeași unealtă
  (`find_program_songs`): „caută piesele din program în bibliotecă și pe net”. Monologurile, poeziile, predica rămân cum sunt.

## 2026-12-02 · ⚡ Lumini DMX în Comenzi și din Ableton (F5) (2026.12.2.6)
- **Înainte:** pasul „💡 Lumini” dintr-o ⚡ Comandă știa doar scenele MIDI. Pentru DMX aveai doar „💡 Art-Net” cu valori brute.
  **Acum:** „💡 Lumini” arată și scenele DMX („DMX · Închinare”) și „DMX · ⟲ înapoi la automat”. Mai sunt doi pași noi:
  **💡 Blackout DMX** (pornește / oprește / comută) și **🤖 Automat lumini** (pornește / oprește). Comenzile pornesc deja
  cu o tastă, cu o notă MIDI, la o oră, la un moment sau la un slide.
- Nou: în editorul de scenă DMX, butonul **🎹 notă MIDI** învață o notă sau un CC. Din Ableton: un track MIDI cu
  „MIDI To: IAC Driver” și o notă pe acel track, iar scena pornește când trece cursorul peste notă. (Pe Mac, IAC Driver se pornește o dată
  din Audio MIDI Setup → Fereastră → Arată studioul MIDI → IAC Driver → „Dispozitivul e online”.)

## 2026-12-02 · 🤖 Lumini DMX care urmează programul (F4) (2026.12.2.5)
- **Înainte:** scenele DMX porneau doar de mână. (Legăturile pe moment și pe secțiune existau doar pentru scenele MIDI.)
  **Acum:** clic dreapta pe o scenă DMX → „Pornește singură la «Poezie…»” (momentul ales) sau „la fiecare «Chorus»” (secțiunea
  de pe ecran). Când momentul sau secțiunea intră pe ecran, luminile trec singure, cu trecerea scenei. Un refren repetat
  folosește aceeași scenă, iar „Verse 2” o ia pe a lui „Verse 1” dacă nu are una a ei. Pe panou scrie „Acum: X (automat)”
  sau „(de mână)”. O scenă apăsată de mână ține până la următoarea schimbare din program. **🤖 Automat: OPRIT** oprește
  schimbările singure (luminile rămân doar de mână). După o repornire, luminile rămân unde erau.

## 2026-12-02 · 💡 Lumini DMX: scene, grupuri și panoul live (F3) (2026.12.2.4)
- **Înainte:** cu Lumini DMX puteai doar pune aparatele și le încerca unul câte unul (Identifică, test de canal).
  **Acum:** în ⚙ Instalația DMX faci **grupuri** (Față, Spate, Toate…). Sus în tabul 💡 Lumini apare panoul
  **Lumini DMX**, cu butoane mari de scenă (Închinare, Predică…), „Acum: …”, **⟲ Automat**, **Master** și **Blackout**.
  Blackout stă și lângă taburile Fundaluri | Lumini, ca să fie la vedere de oriunde. Fiecare grup are un fader de mână
  care trece peste scenă până apeși ✕. „＋ Scenă DMX” deschide editorul: pentru fiecare grup sau aparat alegi cât de tare
  și ce culoare, cât durează aprinderea și stingerea, și vezi cum arată înainte să trimiți. Clic dreapta pe o scenă = editează.
  Panoul apare doar după ce liderul pune aparate DMX. Scenele MIDI de dedesubt rămân cum erau.

## 2026-12-02 · Slide-urile din Proiectez arată ca pe proiector + „↔ 1 rând” (2026.12.2.3)
- **Înainte:** miniaturile slide-urilor nu țineau cont de mărimea, culoarea și poziția textului (o greșeală făcea să se
  piardă aspectul), așa că arătau altfel decât pe proiector. **Acum:** miniatura = exact ce vede sala.
- Nou în bara de aspect de deasupra slide-urilor: **„↔ 1 rând”** (oprit de la început). Pornit, fiecare rând din cântare
  rămâne un singur rând pe ecran (literele se micșorează) — cu „Rânduri 2” se văd exact 2 rânduri.

## 2026-12-02 · 💡 Lumini DMX: ⚙ Instalația de lumini (F2) (2026.12.2.2)
- **Înainte:** tabul 💡 Lumini avea doar scenele MIDI; nu puteai spune Reverb-ului ce lumini DMX ai și unde sunt.
  **Acum:** lângă „＋ Scenă” e butonul **⚙ Instalația DMX**. Acolo liderul pornește „Lumini DMX” (oprite până atunci),
  alege ieșirea (Art-Net cu IP-ul nodului, sACN sau **Simulat**, fără aparate), adaugă aparatele (Dimmer, RGB, RGBW,
  moving head…; adresa se pune singură), vede harta universurilor cu valorile de acum, apasă **Identifică** (lumina
  clipește), face un **test de canal** și are **Blackout** și **Master**. Două aparate pe aceleași canale apar cu roșu,
  iar luminile primesc ultima variantă corectă. Scenele MIDI de azi rămân exact cum erau.

## 2026-12-02 · 💡 Lumini DMX: miezul motorului (F1, fără schimbări pe ecran)
- **Înainte:** Reverb trimitea lumini doar prin MIDI (dimmer-ul Eurolite) sau valori Art-Net brute dintr-o ⚡ Comandă.
  **Acum:** la fel pentru voluntari; nimic nu se mută și nimic nou nu apare încă. În spate există motorul DMX
  (Art-Net, sACN, mod Simulat, profile generice, patch cu verificare, scene cu fade, Master și Blackout), testat,
  dar încă nelegat de aplicație. Îl leg în faza F2, cu fereastra „⚙ Instalația de lumini”.

## 2026-12-02 · ⚡ Asistentul: comenzi scurte pe loc, fără AI, și „ține apăsat ca să vorbești” (2026.12.2.1)
- **Înainte:** orice cerere către ✦ Asistent mergea la AI. „Negru” sau „pune Ioan 3:16” dura secunde (sau nu mergea deloc
  cu Ollama oprit), iar Asistentul nu știa să pună negru / logo, Biblia, un mesaj, numărătoarea, muzica din sală, ⚡ Comenzile,
  luminile, timerele sau Props.
  **Acum:** frazele scurte le înțelege Reverb singur, pe loc, și fără AI: „negru”, „scoate negrul”, „logo”, „următorul slide”,
  „următoarea cântare”, „refrenul”, „strofa 2”, „pune Ioan 3:16”, „mesaj: …”, „numărătoare 5 minute”, „stinge muzica”,
  „rulează <comanda>”, „luminile <scena>”. Sub răspuns scrie „⚡ fără AI”. Cererile lungi merg la AI ca înainte, care are
  acum și uneltele pentru toate acestea.
- **Înainte:** butonul 🎙 asculta până tăceai. **Acum:** un click face la fel; **ținut apăsat**, ascultă până dai drumul.
  Ține apăsat ✦ din bara de sus (Live sau Planificare) și vorbește, de oriunde. Când ai vorbit, răspunsul scurt e spus cu voce
  („Negru.”, „Ioan 3:16.”). Când scrii, tace.
- **Înainte:** „scoate cântarea 2” o scotea direct. **Acum:** „golește programul” și „scoate cântarea 2” întreabă
  „Sigur…? (da / nu)”; răspunzi cu Da / Nu, scris sau spus.
- Nou: „pune-l pe Andrei la sunet duminică” îl programează pe acel om la acel loc (înainte Asistentul putea doar umple tot).
- Nou: Asistentul poate aduce programele sau cântările din Planning Center (dacă e conectat).
- ⚙ din Asistent spune acum când e nevoie de cheia Claude: comenzile scurte nu au nevoie de AI; Ollama e bun pentru o cerere
  pe rând; pentru un program dintr-o poză sau un PDF, mulți pași într-o frază sau echipa pe o lună, „auto” cu cheie folosește Claude.
  Fără cheie, la o cerere lungă Asistentul o spune sub răspuns.

## 2026-12-01 · 📝 Asistentul face un program întreg dintr-un text (concert, eveniment) (2026.12.1.4)
- **Înainte:** dacă lipeai în Asistent programul unui concert (acte, cântări cu bpm și tonuri, monologuri, predică),
  AI-ul local nu-l putea face: textul era prea lung, iar uneltele lui lucrau doar moment cu moment.
  **Acum:** lipești textul (sau atașezi fișierul) și Reverb îl citește singur: actele, cântările (cine cântă, bpm, măsura,
  tonurile „D apoi E”, structura „Refren x1 în D”), monologul, poezia, pantomima, predica și citirea, plus indicațiile
  pentru echipe (🎬 Copii, Lumini, Sunet, Scenă, Cor) și „de făcut” în notițe. O a doua listă cu aceleași cântări nu le
  dublează, doar completează. Te întreabă data și ora („20 decembrie la 18”) și face un program nou în Planificare.
  Cântările din bibliotecă vin cu versuri; celelalte rămân cu titlu, ton și bpm. Scrie „aici” ca să-l pună în serviciul deschis.
- **Înainte:** AI-ul local (Ollama) uita uneori regulile și scria comenzile ca text, în loc să le facă.
  **Acum:** primește o memorie de lucru mai mare (16k), deci vede toate uneltele.

## 2026-12-01 · ⏰ Amintiri de pe server și 📚 biblioteca fiecărei biserici (Reverb online)
- **Înainte:** amintirea „Nu ai răspuns la programare” venea doar dacă omul avea pagina Reverb online deschisă.
  **Acum:** vine de pe server, și cu telefonul închis, dimineața, la prânz și seara, în ziua dinainte și în ziua
  serviciului, până răspunde. Cine e pus nou primește „Ai fost programat” și fără ca liderul să salveze din nou.
- **Înainte:** celelalte biserici din rețea vedeau biblioteca Betleem, dar nu o puteau corecta.
  **Acum:** în „Repetă acasă”, liderii și Închinarea unei biserici apasă **📚 Ia biblioteca** (copie a cântărilor din Betleem);
  ce corectează rămâne la ei, Betleem nu se schimbă. Cântările adăugate apoi în Betleem apar la **✨ Noi în Betleem**
  (Ia / Nu / Ia toate). Dacă corectează o cântare din Betleem înainte, aplicația le face întâi copia (întreabă).

## 2026-12-01 · 🎬 Desfășurător de concert: indicații pe echipe + Regie pe telefon (2026.12.1.3)
- Nou în Planificare: la fiecare moment, butonul **🎬** → indicații pentru echipe (Copii, Lumini, Sunet, Scenă, Video,
  Trupă, Cor, Toți), fiecare „cu N min înainte”, și „Aici începe un act”. Actele apar ca titluri în program, cu minutele lor.
- Nou pe telefon (pagina de telefon → **🎬 Regie**): momentul de acum cu timpul rămas (galben / portocaliu / roșu peste),
  cât suntem față de program (+4 min), la ce oră terminăm, ce urmează cu orele estimate și indicațiile echipei alese;
  telefonul vibrează când vine o indicație. Urmează singur Live; cine are PIN de operator are „Momentul următor”.
- Asistentul are unealta `set_cues` (poate pune indicațiile dintr-un text).
- Nimic nu se mută: duminica obișnuită arată la fel, câmpurile noi sunt goale până le folosești.

## 2026-12-01 · 📄 Asistentul pune cântările dintr-un PDF / listă (2026.12.1.2)
- **Înainte:** atașai la Asistent un songbook PDF și el doar întreba „Ce vrei să adaugi?” (AI-ul local nu încăpea tot PDF-ul).
  **Acum:** Reverb caută singur cântările din fișier (titlu + ton, în ordine; nu confundă un vers cu titlul altei
  cântări), le pune în program și spune care nu sunt în bibliotecă. AI-ul primește doar lista scurtă.

## 2026-11-30 · ✅ Duminica e gata?, 🛟 siguranță la căderi, 🔎 caută orice, 📖 Biblia pe mai multe capitole, 🎨 un aspect pe tot programul (2026.12.1.1)
- Nou în Proiectez: butonul **✅ Gata?** verifică programul înainte de serviciu (cântări goale, fonturi lipsă, fișiere
  care lipsesc, ecrane neconectate) și spune ce e de reparat.
- **Înainte:** dacă Reverb se închidea brusc în timpul serviciului, pornea cu ecranele goale.
  **Acum:** pornește înapoi exact pe slide-ul de dinainte (dacă a trecut mai puțin de 6 ore), cu fundalul și mesajul.
- **Înainte:** ⌘K / Ctrl+K găsea doar comenzi (negru, biblia, numărătoare…).
  **Acum:** găsește și momente din program, **cuvinte de pe orice slide** (Enter îl arată în listă, ⇧Enter îl pune pe
  ecran), cântări din bibliotecă (le adaugă în program) și trimiteri biblice („Ioan 3:16”).
- **Înainte:** în Biblie se putea un singur capitol odată. **Acum:** „Ioan 3:16-4:3” sau „Ioan 3-4” merg verset cu verset
  peste capitole, și „În program” adaugă tot pasajul.
- Nou în fereastra de detalii a unui moment (dublu-clic) → Aspect: **„Pe toate cântările”** (sau „Pe tot programul”):
  același aspect al textului, Look și fundal pe toate. ⌘Z anulează.
- **Înainte:** din Canva se putea lua doar un design din lista contului bisericii. **Acum:** în fereastra Canva poți lipi
  și **linkul primit de la predicator** (canva.com/design/… sau canva.link/…) + Enter. Merge dacă designul e partajat
  cu contul Canva al bisericii.
- 🔑 Aplicația poate accepta și o **cheie de rezervă** pentru actualizări (cheia însăși se face pe MacBook).

## 2026-11-30 · 🎵 Muzica dinainte și de după serviciu (2026.11.30.16)
- Nou: în bara de jos din Proiectez, lângă Fundaluri / Lumini / Props, fila **🎵 Audio**: piesele (mp3, m4a, wav) din folderul
  de media, una după alta, în buclă; ▶ / pauză / următoarea / **Stinge încet** (6 secunde, când începe serviciul) și volumul.
  Se aude doar de pe calculatorul unde bifezi „Muzica se aude de pe acest calculator” (cel legat la mixer), oricine o
  pornește din rețea. Apare în „Acum pe ecrane” (✕ = stinge încet). Pas nou în ⚡ Comenzi: „🎵 Audio” (pornește / stinge…),
  de pus de exemplu la ora 9:30 sau pe primul moment al serviciului. „＋ Adaugă” primește acum și fișiere audio.

## 2026-11-30 · 🌫 Efecte pe fundal și ⬛ margini negre (mască) (2026.11.30.15)
- Nou în Ecrane → Sală (sub „Întunecă fundalul”): **Fundal încețoșat** (versurile se citesc mai ușor pe o poză aglomerată)
  și **Culorile fundalului** (0 = alb-negru, 100 = cum e, 200 = mai vii). Se pot pune și doar pe o cântare (ca restul
  aspectului).
- Nou: **⬛ Margini negre** sus / dreapta / jos / stânga, în procente: când proiectorul iese din perete sau cade pe o
  grindă (ca Masks din ProPresenter). Nimic nu se schimbă până nu pui o valoare.

## 2026-11-30 · 💡 Art-Net (DMX), 🎯 model de test, 📄 raport CCLI (2026.11.30.14)
- Nou în ⚡ Comenzi: pasul **„💡 Art-Net (DMX)”**: adresa, universul și canalele („1=255, 2=128, 5-8=0”), cu „Testează”.
  Așa o comandă aprinde lumini, dimmere sau bare LED prin rețea (pe lângă MIDI-ul de până acum).
- Nou în Ecrane → Sală: **🎯 Model de test** (grilă cu cerc, sau benzi de culori) pe ecranul din sală, ca să reglezi
  proiectorul; apare și în „Acum pe ecrane”, cu ✕.
- Nou în Planificare → Cântări: **„Raport CCLI”**: un fișier CSV (Excel / Numbers) cu fiecare cântare cântată în perioada
  aleasă, autorul, numărul CCLI, de câte ori și în ce zile.

## 2026-11-30 · ⇪ Din ProPresenter: comenzi, mesaje, timere, playlist-uri (etapa 9, prima parte) (2026.11.30.13)
- Înainte: butonul ⇪ din Bibliotecă aducea doar cântările din ProPresenter. Acum întreabă ce aduci (ambele bifate):
  cântările (ca înainte) și, nou, **comenzile (macro-uri) cu pașii lor** (golire pe straturi, așteptare, timer, mesaj,
  Prop, Look, altă comandă), **mesajele cu câmpuri** ({Nume}; timerele din ele devin {timer:…}), **timerele** (numărătoare,
  până la ora, cronometru) și **playlist-urile** (ca ciorne „ProPresenter · …” în Planificare, cu cântările găsite în
  biblioteca noastră). Ce există deja cu același nume nu se dublează; pașii fără echivalent (media, DMX…) sunt numărați.
- Caută singur pe calculatorul cu ProPresenter (Mac și Windows) și într-o copie pusă în Documente/Betleem/import-propresenter.
  **Neverificat pe fișierele adevărate ale ProPresenter** (doar pe fișiere făcute după aceleași definiții): de încercat pe
  Mac mini. Încă nu: Props, Looks, aranjările scenei, tastele. (`src/ppconfig.js`, testat; `/api/import/propresenter-config`)

## 2026-11-30 · 📝 PowerPoint ca text editabil și notițele la predicator (etapa 8, prima parte) (2026.11.30.12)
- La importul unui PowerPoint (.pptx), în „Unde pun prezentarea?” e acum și **„Cum”**:
  - **Poze exacte** (ca până acum, implicit);
  - **Text editabil**: casetele de text în locul lor, peste fundalul nostru (cea mai mare = textul slide-ului, celelalte
    straturi); o greșeală se corectează din Reverb (dublu-clic → Text), fără PowerPoint;
  - **Doar textul**, în aspectul nostru (fontul, mărimea și fundalul bisericii).
- Nou, la toate cele trei: **notițele din PowerPoint** ajung pe telefonul predicatorului (la slide-ul de pe ecran) și în
  elementul „Notițele” de pe scena aranjată; în inspector se văd sub text.
- Rămâne de făcut: puntea PowerPoint / Keynote (prezentarea rulează în PowerPoint) și încercarea pe Mac mini.
  (`pptxText` în src/showcheck.js, testat; `/api/pptx-text`; `texts`, `slideNotes` pe momente; control.html, live.html)

## 2026-11-30 · 🧱 Editorul de slide și de Props mai bogat (etapa 7) (2026.11.30.11)
- Nou în editorul de straturi (slide-uri și Props), nimic schimbat la ce exista:
  - **Gradient** (a doua culoare + direcția) și **sticlă** (încețoșează ce e în spatele casetei) la orice casetă / formă;
  - **contur la litere** (culoare + grosime) și distanța dintre rânduri;
  - **text care curge** ca o bandă de știri, cu viteza aleasă;
  - **text viu**: {ceas}, {timer:Nume} și {titlu} (momentul de pe ecran) se schimbă singure pe ecran;
  - intrări noi: din dreapta, de sus, din ceață, „scris pe loc”;
  - **linii roz** când o casetă se lipește de mijlocul sau marginile ecranului (ca la aranjarea scenei).
  (`public/layers.js`: `refreshLive`, gradient / stroke / ticker; `cleanLayers` în server.js le păstrează)

## 2026-11-30 · 💬 Mesaje salvate cu câmpuri și ⏱ timere cu nume (etapa 6) (2026.11.30.10)
- Nou: butonul **💬** lângă caseta de mesaj din bara de sus. Caseta de mesaj liber merge ca înainte.
  - **Mesaje salvate**: „Părinții lui {nume} sunt așteptați la intrare”. La clic, Reverb întreabă doar câmpurile ({nume})
    și îl pune pe ecran (sală, scenă sau ambele, cum l-ai salvat). {ceas} = ora acum, {timer:Predica} = un timer, care
    merg singure pe ecran.
  - **Timere cu nume**: numărătoare (minute), până la o oră, cronometru; ▶ / pauză / ↺. Cele pornite apar și în
    „Acum pe ecrane” (✕ le oprește).
  - În ⚡ Comenzi sunt pași noi: „💬 Mesaj salvat” și „⏱ Timer” (pornește / oprește / de la început).
  Numărătoarea „Începem în” de până acum a rămas neschimbată. (ops `saveMessage`, `showMessage`, `saveTimer`, `timer`;
  `fillMessage` / `timerText` în client.js, folosite de sală, scenă și aranjările scenei; testate)

## 2026-11-30 · 🖥 Alte ecrane: hol cu anunțuri, stream pentru OBS, altă sală, cameră (etapa 4) (2026.11.30.9)
- Nou (Sala și Scena rămân exact cum erau): Ecrane → Sală → **„🖥 Alte ecrane”** → ＋ Ecran nou. Fiecare ecran are numele,
  felul și aspectul lui (un Look):
  - **Hol · anunțuri în buclă**: arată singur pozele momentelor „Anunțuri” din program, una după alta (la câte secunde
    alegi); fără anunțuri, „Bine ați venit” + numele bisericii pe fundalul de acum.
  - **Stream · OBS**: fundal transparent, doar versurile (și Props), pentru o sursă Browser în OBS (1920×1080).
  - **Altă sală**: ce vede Sala, cu alt Look.
  - **Cameră în spate** (opțional): imaginea unei camere sub versuri.
  Se deschid în browser (↗ pe acest calculator) sau cu linkul copiat (🔗) pe alt calculator, un televizor sau în OBS.
  Pagina: `/ecran.html?s=<id>` (aceeași pagină ca Sala, deci aceleași versuri, tranziții și Props). Camera e neverificată
  pe o cameră reală. (`cleanScreen`, ops `saveScreen` / `deleteScreen`, main.html, control.html)

## 2026-11-30 · 🎛 Companion / Stream Deck și ⌨ 🎹 taste și MIDI pe comenzi (etapa 3 din planul ProPresenter) (2026.11.30.8)
- Nou, **oprit până îl pornești**: ⚙ Setări → **„Control din rețea”**. Reverb răspunde ca un ProPresenter 7 (API-ul lui
  „v1”), așa că **Bitfocus Companion** (modulul ProPresenter), Stream Deck și alte aplicații pot: slide-ul următor / anterior,
  un slide anume, momentul următor din program, golirea unui strat (text, fundal, Props, mesaj) sau a tuturor, comenzile ⚡,
  Look-urile, Props, mesajul pe scenă, numărătoarea, și citesc textul slide-ului de acum și al celui următor.
  Doar de pe calculatoarele din rețeaua bisericii (de pe internet e refuzat); fiecare comandă trece prin aceleași reguli ca un
  buton din Live. Portul se alege (implicit 50001); dacă e ocupat (de exemplu de ProPresenter), Setările spun asta.
- Nou în ⚡ → ✎ Editează: **„Pornește și cu: o tastă / o notă MIDI”** cu „Învață”: apeși butonul, apoi tasta (F5, Shift+1…)
  sau clapa / butonul de pe controlerul MIDI. Tastele folosite deja în Live (Spațiu, săgeți, B, L, T, F2, F3, F8…) nu se pot
  lua. MIDI pornește doar dacă o comandă îl folosește. (`src/ppapi.js`, testat; `proApi` în server.js; control.html)

## 2026-11-30 · ⚡ Comenzi pe slide, pe moment și la o oră (etapa 2 din planul ProPresenter) (2026.11.30.7)
- Nou (nimic nu pornește singur până nu alegi tu): **dublu-clic pe un slide → „Comandă”**: o comandă ⚡ care pornește
  singură când slide-ul intră pe ecran (ca Slide Actions din ProPresenter). **Dublu-clic pe un moment → „Comandă”**: pornește
  când începe momentul (de ex. „Rugăciune” = lumină caldă + fundal + numărătoare). Merge și când slide-urile se schimbă
  singure, din telefon sau din MD&TRACK. Slide-ul și momentul cu comandă au o mică iconiță ⚡ galbenă.
- Nou în ⚡ → ✎ Editează: **„⏰ Singură, la ora 09:55”**, în zilele alese (L Ma Mi J V S D; niciuna = în fiecare zi), ca
  Calendarul din ProPresenter. Rulează o singură dată pe zi, cât e deschis Reverb.
- Siguranță: o comandă pornită de alt slide nu mai pornește la rândul ei comenzi de slide (nu se pot plimba la nesfârșit);
  dacă ștergi o comandă, dispare și de pe slide-urile și momentele unde era pusă; ⌘Z anulează punerea ei.
  (`liveTriggers`, `dueMacros` în src/macros.js, testate; ops `itemMacro`, `slideMacro`; `liveActions()` în server.js)

## 2026-11-30 · Planificare în sistemul de design nou + bara de sus pe ecrane mici (2026.11.30.6)
- Planificare (doar aspectul): viziunea echipei într-o bandă discretă (nu o cutie punctată); serviciile ca o bară laterală,
  data ca un mic calendar albastru la cel ales; departamentele echipei fără cutii în cutii; iconițe Lucide la PDF, QR,
  ștergere, WhatsApp, calendar. Pagina folosește același comutator Nou / Vechi ca Proiectez.
- Bara de sus din Proiectez / MD&TRACK pe laptopuri mici (1100–1300 px): înainte, Setările și ⋯ ieșeau din ecran;
  acum butoanele se strâng (Ecran gol rămâne cu iconița ⏻, numele din „Toate funcțiile” se scurtează) și totul încape.
- Reverb online (telefon) folosea deja aceleași culori și colțuri din redesignul din 25 nov; n-a fost nevoie de schimbări.

## 2026-11-30 · MD&TRACK în sistemul de design nou (2026.11.30.5)
- Înainte → Acum (doar aspectul, nimic mutat): lista cântărilor din stânga era din carduri cu chenar → acum o bară
  laterală ca în macOS (cântarea de pe ecran are un punct roșu); transportul e o capsulă cu butonul ▶ rotund și iconițe
  Lucide (secțiunea anterioară / stop / următoarea, microfonul, uneltele); ceasul rămâne verde pe negru, ca la un aparat.
  Mixerul: numele canalului era pe o bandă plină de culoare (galben la MASTER, mov la PAD) → acum o linie subțire sus și
  un punct colorat lângă nume; M / S rămân galben și verde. Ziua, aranjamentul, transportul și mixerul rămân întunecate,
  ca o placă de sunet adevărată.

## 2026-11-30 · Sistemul de design nou (Liquid Glass discret) + Proiectez refăcut (2026.11.30.4)
- Nou: un singur sistem de design pentru interfața nouă (`public/ds.css`): straturi de grafit noaptea, gri neutru ziua,
  sticlă doar pe ce plutește (bara de sus, meniuri, inspector), aceleași butoane, câmpuri, liste derulante, slidere, file,
  bare de derulare și focus peste tot; fontul sistemului pe Mac (SF Pro), Inter în rest. Iconițe Lucide incluse în aplicație
  (`public/icons.css`, merg fără internet) în locul emoji-urilor din bara fundalurilor, bibliotecă, program și slide-uri.
- Proiectez. Înainte → Acum:
  - Programul: chenar galben la predică / anunțuri și minutele în text → o iconiță pentru felul momentului, minutele
    într-o etichetă mică (5′), momentul de pe ecran cu o linie roșie, uneltele (ton, prezentare, ✕) apar la trecerea mouse-ului.
  - Slide-urile: bandă colorată plină jos și chenar gros → o linie subțire în culoarea secțiunii, punct colorat + nume;
    slide-ul ales = inel albastru, slide-ul de pe ecran = inel roșu subțire + eticheta **LIVE**; uneltele într-o capsulă.
  - Sală / Scenă: punctul devine roșu doar când ecranul e deschis; „Proiector ↗” apare la trecerea mouse-ului.
  - Fundaluri: filtru nou **Toate / Poze / Video** (doar ce vezi; nu schimbă nimic); pe ecrane mai mici butoanele rămân doar
    cu iconiță.
  - 🔍 Inspectorul are acum secțiunile **Text, Secțiunea, Aspect (cu tranziția), Fundal, Lumini, Props**; Props se pornesc
    și se opresc de acolo cu un comutator; secțiunile deschise / închise sunt ținute minte.
  Nicio funcție mutată sau scoasă; interfața veche rămâne la un clic (Vizualizare → „Interfața nouă”).

## 2026-11-30 · Proiectez: interfața nouă + 🔍 detaliile la dublu-clic (2026.11.30.3)
- **Interfața nouă** (pornită; Vizualizare → „Interfața nouă” sau ⋯ Mai mult → „Interfața” te întoarce la cea veche, ținut
  minte pe fiecare calculator). Înainte: sticlă peste sticlă, chenare peste tot, momentul de pe ecran marcat cu albastru.
  Acum: panouri liniștite, același aspect curat zi și noapte, momentul și slide-ul de pe ecran marcate cu **roșu**, rândul
  „Rânduri” o singură dată (era de două ori), butoanele de aranjare a panourilor și „Scurtături” mutate în meniuri
  (Vizualizare, Ajutor). Pe ecranele înalte bara cu structura cântării rămâne sus când derulezi slide-urile.
- **🔍 Detaliile (ca Inspectorul din ProPresenter).** Înainte: dublu-clicul nu făcea nimic (un clic pune slide-ul pe ecran).
  Acum: **dublu-clic sau ținut apăsat** (pe tabletă / ecran tactil) pe un **slide**, un **moment din program**, un **fundal**
  sau o **cântare** din bibliotecă deschide în dreapta un panou cu tot ce se poate schimba la el, aplicat imediat (⌘Z anulează):
  - slide: textul (acordurile rămân), secțiunea (Verse / Chorus / Bridge…), fontul, mărimea, greutatea, culorile (și ale
    acordurilor), alinierea, sus / mijloc / jos, distanța dintre rânduri, fundalul mai întunecat, MAJUSCULE, umbră, italic,
    tranziția și durata, lumina pentru secțiune; pentru **acest slide / toată cântarea / toate**; Repetă, Editor mare, Șterge;
  - moment: nume, minute, cine, tonul, rânduri pe slide, bilingv, colectă, ordinea secțiunilor, Look, lumini, fundalul
    (cu poze), avans automat și buclă, prezentare / Canva, MD&TRACK, PDF, dublează, scoate;
  - fundal: pune acum, pe momentul ales, mută în Coș; cântare: în program, editează, copiază versurile, șterge.
  Clicul simplu a rămas la fel (slide-ul pe ecran). (`public/inspector.js`, `public/live2.css`, legat în control.html)
- Reparat: momentele fără minute nu mai arată „undefined min”.

## 2026-11-30 · ↻ Actualizările ajung singure pe toate calculatoarele și telefoanele (2026.11.30.2)
- Înainte: un calculator descărca versiunea nouă, dar o folosea abia după ce cineva închidea și deschidea Reverb
  (unele stăteau zile întregi pe versiunea veche). Acum: Reverb repornește singur, în câteva secunde, doar când nu are
  nevoie nimeni de el: nimic pe ecrane, track-urile oprite și nimeni n-a apăsat nimic de 10 minute; sau noaptea (1–5)
  după 30 de minute de liniște. Niciodată în timpul unui serviciu. Pastila „↻ Versiune nouă” pornește acum repornirea
  la un clic (cu întrebare). Merge pe Mac, Windows și Linux; calculatoarele fără internet o iau de la cele din rețea.
  (`quietForUpdate`, `restartForUpdate`, `/api/update/restart` în server.js)
- Înainte: pe telefon, Reverb online lăsat deschis zile întregi rămânea la pagina veche. Acum: când revii în aplicație
  și pagina de pe internet s-a schimbat, se reîncarcă singură (niciodată cât scrii sau editezi ceva).

## 2026-11-30 · versiunea 2026.11.30.1 publicată (tot ce era „nepublicat” mai jos, de la 29 nov)

## 2026-11-30 · ⚡ Comenzi și „Acum pe ecrane” (ca Macros și Clear Groups din ProPresenter) (hub, publicat în 2026.11.30.1)
- Nou (nimic din ce exista nu s-a mutat): în bara de sus din Live, lângă numărătoare, butonul **⚡**. Deschide lista de comenzi;
  un clic = rulează comanda. O comandă face mai mulți pași unul după altul: Look, fundal, Prop pornit / oprit / comutat, mesaj,
  numărătoare (minute / până la oră / oprește), scenă de lumini, mergi la slide sau la un moment, golește ceva anume,
  ecran negru, logo, așteaptă N secunde, altă comandă, și semnale spre alte aparate: **HTTP, OSC, UDP, TCP** (mixer, lumini,
  Companion, alt calculator), fiecare cu „Testează”. Culoare pe fiecare buton; „la pornire” = rulează singură când pornește
  Reverb. Liderul le scrie (⚡ → ✎ Editează), operatorii le apasă. Butonul pulsează cât timp rulează o comandă.
- Nou: sub previzualizarea ecranelor, rândul **„Acum pe ecrane”**: tot ce e pornit acum (text, fundal, Props, mesaj,
  numărătoare, logo, negru), fiecare cu ✕ care scoate doar acel strat. Butoanele vechi (Text / Negru / Logo / Curăță tot,
  Esc Esc) merg la fel. Rândul nu apare când ecranele sunt goale.
  (`src/macros.js` legat în server.js: ops `saveMacro`, `deleteMacro`, `moveMacro`, `runMacro`, `testAction`; `db.macros`;
  control.html: `#bMacro`, `#macroPop`, `#macroModal`, `#nowBar`; teste în `test/macros.test.js` și `test/hub.test.js`)

## 2026-11-30 · 🧩 Scena aranjată cum vrei (ca Stage Layouts din ProPresenter) (hub, publicat în 2026.11.30.1)
- Nou (scena obișnuită rămâne neschimbată până alegi altceva): Ecrane → Scenă → **🧩 Aranjarea scenei**. „＋ Nouă” pornește
  de la un model (Trupa: versuri + următorul, Doar versuri mari, Muzicieni: acorduri, Predicator, Ceasuri mari) sau goală;
  „✎ Aranjează” deschide editorul: 15 elemente (versurile acum, următorul slide, toată cântarea cu acorduri, ceas, timpul
  momentului, timpul slujbei, numărătoare, mesaj, titlu și ton, secțiunea, numărul slide-ului, programul, notițe, text
  propriu, ecranul din sală), trase și mărite cu mouse-ul, aliniere cu linii roz, săgeți, ⌘Z, Delete, ⌘D. Litere, culoare,
  aliniere, fundal pe fiecare. Literele se micșorează singure ca să încapă. Mai multe aranjări, schimbate din listă.
  (`public/stagelayout.js`; ops `saveStageLayout` / `deleteStageLayout` / `stageLayout` cu ↶ în server.js; stage.html)

## 2026-11-30 · 🖥 Reparații după duminica de la Peștera (hub, publicat în 2026.11.30.1)
- **Scena nu mai acoperă sala.** Înainte: cu un singur proiector, ecranul de scenă se deschidea singur peste el.
  Acum: Scena se deschide singură doar dacă are monitorul ei. Cu un singur proiector, nu se deschide (apare un mesaj).
  În Ecrane → SCENĂ e și „✕ Nu folosesc ecranul de scenă”; o pornești la loc alegându-i monitorul.
- **Sala tăiată pe jumătate.** Înainte: fereastra sălii putea rămâne doar pe o parte din proiector și nu vedeai asta.
  Acum: fereastra spune cât ocupă din monitor; dacă e mai puțin, pe previzualizarea Sălii apare „⚠ Repară” (o pune pe tot
  monitorul). Pe Windows cu scalare diferită (laptop 150 %, proiector 100 %) se verifică singură de două ori și se corectează.
  Pe Mac, când Sala ajunge pe același monitor cu programul, devine o fereastră mică (ca să nu acopere programul):
  acum apare și mesajul care spune asta și ce faci (muți Reverb pe celălalt ecran sau alegi monitorul Sălii).
  (`stageRoom`, `stageNotWanted`, `screenHere` cu mărimea, în server.js; `outputEvents` în client.js; control.html)

## 2026-11-29 · 🎼 PDF pentru o cântare + 🎸 Trimite echipei (Reverb online publicat; hub nepublicat)
- Nou pe telefon: la o cântare (Proiectez / MD & Track → structura, sau cântarea deschisă) sunt **📄 PDF cu acorduri** (foaie A4
  frumoasă: titlu, ton, BPM, harta V1 C V2…, acordurile deasupra silabelor, în tonul și ordinea din program) și, pentru liderii
  de închinare / coordonatori, **🎸 Trimite echipei**: cântarea apare sus în **MD & Track** la toți, cu „Deschide cu acorduri”,
  și un punct portocaliu pe filă până o văd. (Fără notificare pe ecranul blocat până nu pornim notificările în Supabase.)
  Logica: op `teamSong` în src/plan.js (testat), `songPdf` în apps/web/index.html.
- Nou în hub: Proiectez → rândul structurii → **📄 PDF** deschide foaia cântării (print.html?song=…) de salvat ca PDF.

## 2026-11-29 · 📣 Folderul „Anunțuri” în bibliotecă (hub, publicat în 2026.11.30.1)
- Nou: în Proiectez → Cântări, lângă folderele bibliotecii (Bilingv…), e folderul **📣 Anunțuri**. Acolo găsești anunțurile
  fiecărui program (textul și prezentarea lor), cele mai noi sus, cu căutare. Un clic le pune în program după momentul ales.
  (`/api/news` în server.js; addItem acceptă la „Anunțuri” textul și slide-urile.)
- Import: la „Unde pun prezentarea?” poți alege La predică / La anunțuri / Moment nou (o listă în loc de bifă).
- Imaginea QR a colectei nu mai apare printre Fundaluri.

## 2026-11-29 · Prezentarea merge direct la predică (hub, publicat în 2026.11.30.1)
- Înainte: o prezentare importată (PowerPoint, Keynote, PDF) intra ca moment nou în program, între cântări.
  Acum: la import te întreabă „Unde pun prezentarea?”: bifat de la sine „La predică” (dacă programul are predică), plus
  „Doar poze, fără tranzițiile din PowerPoint”, pentru când tranzițiile nu ies bine. Fără predică în program, merge ca înainte.

## 2026-11-29 · 💝 Cântarea de la colectă cu QR (hub, publicat în 2026.11.30.1)
- Nou (nu schimbă nimic existent): Proiectez → Ecrane → secțiunea „💝 Cântarea de la colectă”. „📷 Schimbă QR-ul” alege
  imaginea codului QR (o dată; toate cântările de colectă o iau pe cea nouă). Pe cântarea selectată, „💝 Versuri sus + QR” pune
  versurile sus, cu majuscule, și codul QR mare dedesubt, ca în ProPresenter. Același buton îl scoate. Op `collect` / `collectQr`
  în server.js (cu ↶ Anulează).

## 2026-11-29 · 📖 Biblia pe ecran ca în fotografie (hub, publicat în 2026.11.30.1)
- Înainte: versetul principal mare, a doua traducere mai mică și mai slabă sub o linie, cu referința sub fiecare.
  Acum: numărul versetului mic, sus, în fața textului; ambele traduceri la fel de mari și groase, una sub alta, cu un spațiu
  între ele (fără linie); referința o singură dată, mică, jos („LUCA 2:38 · VDC / NTR”). Miniaturile din Proiectez arată la fel.
  (`public/main.html`, `public/control.html`)

## 2026-11-29 · 📣 Anunțurile pe carduri; raportul PDF arată mai bine (Reverb online + hub, nepublicat pe hub)
- **Anunțurile.** Înainte: momentul „Anunțuri” avea doar un titlu. Acum îi poți scrie lista (sau o lipești din WhatsApp):
  pe telefon, în Planific → atinge „Anunțuri” (sau „✎ scrie anunțurile”); în hub, Planificare → butonul 📣 de pe moment.
  Fiecare anunț devine un card cu iconiță (🙏 rugăciune, 🎄 Crăciun, 💧 botez, 🎁 prima dată…), titlu, detaliu (după „:” sau
  în paranteză), iar zilele și orele apar ca etichete portocalii. Rândurile cu „-” sub un anunț devin o listă (ex. evenimentele
  lunii). „(slide ppt)” se vede ca eticheta 🖼 slide. Logica: `parseNews` în `src/plan.js` (cu test).
- **📄 Raportul PDF** (telefon). Înainte: rânduri gri suprapuse, structura tăiată („In · In · In…”), echipa pe pagina 2 cu „(?)”.
  Acum: antet cu data / ora / durata, desfășurător ca o linie a timpului colorată pe tipuri, structura scurtă („In×12”),
  anunțurile pe carduri, echipa pe carduri în două coloane cu ✓ verde = confirmat, cerc gol = așteaptă. Dacă încape aproape,
  se strânge puțin pe o singură pagină.

## 2026-11-29 · Un clic = pe ecran; două butoane de ascuns; structura pe tot rândul (2026.11.29.1)
- **Clic pe slide.** Înainte (de la 2026.11.28.17): un clic = doar ecranul de scenă, dublu-clic = și sala. Acum, la cererea
  echipei: un clic îl pune direct pe ambele ecrane (ca înainte de .17); slide-ul „Gol” la fel. Dublu-clicul nu mai trebuie.
- **„Ascunde bara”** era un singur buton care ascundea tot (ordinea versurilor și stilul textului). Acum sunt două iconițe:
  ☰↕ ordinea (secțiuni, aranjament, ton, rânduri) și Aa stilul textului (font, mărime, fundal); ascuns = iconița estompată, tăiată.
- **Structura cântării** (Secțiuni + ordinea, ca taguri / grupuri) stă pe un rând al ei, pe toată lățimea; nimic nu mai e tăiat.

## 2026-11-29 · ✨ Pregătește toată biblioteca (2026.11.28.19, Proiectez → Bibliotecă)
- Nou: butonul ✨ lângă ♪ face, cu o copie a bibliotecii înainte: literă mare la începutul fiecărui rând (`capLines` în song.ts, cu
  test), 2 rânduri pe slide la toate cântările (`db.linesDefault`; programele își pierd alegerea veche), apoi pornește ♪ (acordurile
  pe toată piesa: strofele fără acorduri le iau de la prima strofă / primul refren; cântările fără acorduri sunt căutate pe internet).
- Înainte: o cântare fără alegerea ei avea 4 rânduri pe slide. Acum: standardul bisericii (2 după ✨), schimbat tot din „rânduri pe slide”.

## 2026-11-29 · 📄 Programul ca PDF, de trimis pe WhatsApp (Reverb online)
- Nou: la fiecare program din Planific, „📄 PDF” (oricine îl vede) face o foaie A4 cu biserica, data, ora, durata, desfășurătorul
  (ora fiecărui moment, durata, tonul și structura cântărilor: V1 · C · V2…) și echipa pe departamente ((?) = n-a confirmat încă);
  se deschide meniul de trimitere al telefonului (WhatsApp…), altfel se descarcă. Desenat pe telefon (`programPdf`, fără bibliotecă).

## 2026-11-29 · Ștergerea unui program cu „Anulează” (Reverb online)
- **↔ Trage programul (lideri).** Nou: în lista din Planific, tras spre dreapta = „🗑 Șterge”, spre stânga = „🗄 Arhivează” (din
  arhivă: „↩ Scoate din arhivă”); întreabă mereu și are „Anulează”. Arhivat = `s.archived` (op `archiveService`).
- Înainte: Editează → Șterge ștergea programul definitiv. Acum: după ștergere apare jos „Am șters … · Anulează” (10 secunde) și
  programul revine exact cum era (op `restoreService` în src/plan.js, cu test).

## 2026-11-29 · Rol diferit în fiecare biserică (Reverb online, Oameni)
- **Rolul pe rând.** Înainte: rolul se schimba din ✎. Acum: la fiecare om e un buton cu rolul (Membru / Lider / Coordonator) pentru
  biserica aleasă sus; în cealaltă biserică omul își păstrează rolul de acolo. Propriul rol nu se poate schimba (ca să nu-ți iei accesul).
- **Oamenii cu linkul la altă biserică.** Înainte: apăreau doar ca nume („Slujesc și în altă biserică”). Acum: coordonatorul le alege rolul
  și departamentele pentru biserica lui și îi poate scoate doar de aici (direct în `members`, voie dată de RLS `members_manage`).
- **＋ și în … (coordonatorii mai multor biserici).** Nou: un om conectat se adaugă și în cealaltă biserică, ca Membru; rolul și
  departamentele de acolo se aleg separat.

## 2026-11-29 · Departamentele date dintr-o atingere (Reverb online, Oameni)
- **Oameni.** Înainte: departamentele unui om se schimbau din ✎ (rol + bife + Salvează). Acum: la fiecare om sunt butoane cu toate
  departamentele: „＋ Media” îi dă acces, „✓ Media” i-l ia, „★” = conduce (conducerea rămâne în ✎). Doar coordonatorii văd zona Oameni
  și pot schimba departamentele.

## 2026-11-28 (noapte) · Programul se scrie în Planific; Proiectez = afișare (Reverb online)
- **Planific.** Înainte: în programul unui serviciu, ordinea și ✕ apăreau doar după „Editează”, iar cântările se adăugau scriind
  titlul. Acum: coordonatorii și liderii de închinare (`canProgram`) scriu programul direct acolo: țin apăsat și trag momentele,
  ✕, „＋ Cântări în program” (cu ton, 🎤 Spune, 📷 Din poză sau PDF), „Alt moment” (predică, anunțuri, „Ioan 3:16” devine verset);
  o cântare atinsă se deschide cu ton și „Structură”. Ceilalți lideri (ex. Media) văd programul, nu-l schimbă.
- **Proiectez.** Înainte: aici se adăugau și se mutau cântările. Acum: lista rămâne pentru ce apare pe ecran (fundaluri, versete),
  cu un rând care trimite la 🗓 Planific pentru program.

## 2026-11-28 (seara) · Când pot sluji, locuri libere, ieșirea doar cu acordul liderului (Reverb online + 2026.11.28.19)
- **🗓 Când pot sluji (Planific).** Nou: fiecare om alege pe fiecare duminică / program de azi până la sfârșitul lunii viitoare
  departamentul în care poate sluji (postul îl alege liderul de departament) sau „Nu pot” (`reverb_plan_offer`, `v.offer`, `offerFrom/To`). La început de lună cardul
  pulsează. Liderii îl văd primul în listă cu „✓ s-a oferit”; ✦ Completează echipa îi ia întâi pe ei și nu-i pune pe cei care au zis
  că nu pot (`offerFor` în src/plan.js, cu test).
- **Toate departamentele în „Când pot sluji”** (29.11). Înainte: doar departamentele în care omul era trecut. Acum: toate ale bisericii, ale lui primele.
- **Mai multe departamente și programe în aceeași duminică.** În „Când pot sluji” omul poate bifa mai multe departamente pe rând, iar
  fiecare program are rândul lui (10:00 și 18:00 separat; cheia `s:<id>`, ziua rămâne pentru duminicile fără program).
- **🔋 Fără nicio duminică liberă (lideri).** Nou: cine e pe program în toate duminicile unei luni (luna aceasta sau următoarea)
  apare sus cu o recomandare prietenoasă să-i dea o duminică doar de închinare (`noBreak` în src/plan.js, cu test).
- **⚠ Locuri libere în curând (lideri).** Nou: un card sus cu programele din următoarele 7 zile care au locuri goale, cu aceleași
  culori (3 zile galben, 2 portocaliu, ziua dinainte roșu care clipește); „Completează ›” deschide programul în editare.
- **După „Pot”.** Înainte: omul putea apăsa oricând „Nu pot” și se scotea singur. Acum: „Cer să ies” trimite o cerere (`leave`);
  liderul o vede sus („↩ Cer să fie scoși”) și apasă Aprob (locul rămâne liber) sau Refuz; omul poate apăsa „Rămân”. La fel pe
  linkul de la calculatorul bisericii (eu.html).
- **Arhiva** (corectat): un program dispare imediat ce trec minutele lui (fără minute: după o oră).

## 2026-11-28 (seara) · 🎤 Programul și structura spuse cu vocea (Reverb online)
- **„＋ Cântări în program” → 🎤 Spune.** Nou: „Mii de laude în G, apoi Psalmul 8 în re…” pune cântările în ordine, fiecare în tonul
  spus (litere sau do-re-mi, diez, bemol, minor); arată ce a pus și ce n-a găsit.
- **Structură → 🎤 Spune.** Nou: „strofa 1, refren, strofa 2, refren de două ori, bridge, final” așază blocurile; apoi Salvează.
- Înțelegerea e în `packages/core/src/song.ts` (`spokenKey`, `spokenParts`, `spokenSongs`, `spokenStructure`, cu test), fără AI și
  fără internet în plus; microfonul = recunoașterea vocală a telefonului (ro-RO), altfel dictarea de pe tastatură.
- **📷 Din poză sau PDF** (în „＋ Cântări în program”). Nou: poza / captura / PDF-ul cu lista de cântări e citit pe telefon (textul
  PDF-ului cu pdf.js, poza cu Tesseract în română, descărcat la prima folosire), cântările găsite în bibliotecă (`listedSongs`, cu
  numerele și tonul scris lângă titlu) sunt arătate pentru confirmare și puse în program în ordine.

## 2026-11-28 (seara) · Structura cântării pe program, ca în ProPresenter (Reverb online)
- **„Structură” în vederea cântării.** Înainte: o cântare deschisă din program arăta ordinea din bibliotecă și tonul original;
  ordinea se schimba doar din Proiectez → Pregătește de acasă, ca listă de nume. Acum: cântarea deschisă din program are tonul și
  ordinea programului; butonul **Structură** (lideri și Închinare) deschide ordinea ca blocuri colorate (V1, PC, C, B…):
  le tragi cu degetul, ✕ scoate, grupurile cântării se adaugă cu o atingere, „↺ Ca în cântare” revine la standard. Se salvează
  doar la acel program; biblioteca rămâne neschimbată.

## 2026-11-28 (seara) · Arhiva programelor și propunerile de cântări (Reverb online)
- **🗄 Arhivă.** Înainte: un program rămânea în listă până a doua zi. Acum: după ora de început + durata lui (cel puțin
  1 h 30) dispare din Planific, Proiectez, MD & Track și „Ești programat”; îl găsești jos, în „🗄 Arhivă”.
- **🎵 Propune o cântare.** Nou: cine a apăsat „Pot” vede în Planific „Propune o cântare” pentru acel program; alege cântarea și
  tonul; rubrica dispare imediat. Liderii văd „Propuneri de cântări” la program și le pun cu „＋ în program”. Cere funcția
  `reverb_plan_propose` din același fișier SQL (20261128210000), lipit o dată în Supabase.

## 2026-11-28 (seara) · 🔎 Importul prezentărilor verificat înainte și după (2026.11.28.19)
- **Ordinea pe Mac.** Înainte: un .pptx trecea întâi prin Keynote (care îl redesenează în felul lui), apoi prin PowerPoint.
  Acum: un PowerPoint e desenat de PowerPoint dacă e instalat, un Keynote de Keynote; LibreOffice doar după ele.
- **Analiza dinainte (`src/showcheck.js`, `prepareShow` în server.js).** Nou: citește prezentarea (slide-uri, ascunse,
  format, fonturi folosite și incluse, video, fișiere legate din afară), întreabă sistemul ce fonturi are (Mac: AppKit,
  Windows: System.Drawing), descarcă de pe Google Fonts ce lipsește și le **instalează pentru utilizator** (Mac:
  ~/Library/Fonts, Windows: %LOCALAPPDATA%\Microsoft\Windows\Fonts + registru HKCU), ca să le vadă Keynote / PowerPoint.
- **Verificarea de după + raport.** Nou: compară paginile ieșite cu slide-urile vizibile și arată „🔎 Verificarea importului”:
  cine a desenat, fonturi găsite / instalate / înlocuite, video și linkuri care lipsesc, și **tranzițiile**: păstrate la
  fel (cu durată și direcție), cele care nu există aici (ex. Morph → estompare) și slide-urile care trec singure.
- Calitatea paginilor: JPEG 0,94 (înainte 0,9).
- **🔤 Documente/Betleem/Fonturi.** Nou: fonturile pentru care biserica are licență (Calibri etc. din Office, fonturi cumpărate)
  puse acolo sunt instalate singure pentru utilizator (Keynote / PowerPoint / LibreOffice) și folosite în aplicație. Rămân
  doar pe acel calculator (nu intră în actualizări, pachete sau online).

## 2026-11-28 (seara) · Predicatorul își pune prezentarea din aplicație (Reverb online + 2026.11.28.19)
- **📎 / 🎨 la „Ești programat” (Reverb online).** Înainte: predicatorul putea trimite prezentarea doar din linkul către
  calculatorul bisericii. Acum: la locul lui de Predicator / Pastor / Vorbitor are „📎 Pune prezentarea” (PowerPoint,
  Keynote, PDF, poze, video, până la 200 MB) și „🎨 Link Canva”, le poate schimba sau scoate până în ultimul minut.
  Fișierul merge în Supabase (`prezentari`, cale cu parte aleatorie), apoi calculatorul îl aduce în 📥 Primite la
  următoarea sincronizare și Predica arată „📎 de la …”; linkul Canva apare în Live ca „🎨 Canva de la …”.
  Cere o dată migrarea `supabase/migrations/20261128210000_reverb_preacher_files.sql` (lipită în SQL Editor).

## 2026-11-28 (seara) · Cântarea ca la un stand de muzician (Reverb online)
- **Ecranul cu acordurile (`#vSong`, `drawSong`).** Înainte: secțiunile tăiate în slide-uri de 4 rânduri, numele secțiunii
  deasupra, font monospațiat, acorduri portocalii. Acum (după exemplul trimis de proprietar): titlul și autorul sus, tonul și
  BPM-ul în dreapta, numele secțiunii într-o coloană în stânga (pe telefon prescurtat și colorat: V1, C, B), acordurile
  albastre deasupra silabei, un refren cântat din nou apare scurt (↺ primul rând…), iar jos e harta cântării (V1 C V2 C B C):
  apeși și sari acolo, secțiunea la care ești se aprinde. Tonul, Acorduri da/nu, ⤢ toată piesa și ✎ au rămas.

## 2026-11-28 (seara) · Telefon: bara de sus, cântări ușor, cod pentru versuri, „Doar vede”; culorile timpului (2026.11.28.19 + Reverb online)
- **Bara cu zonele pe telefon (Reverb online).** Înainte: Planific / Proiectez / MD & Track stăteau în pagină și plecau la
  derulare. Acum: stau mereu sus, îngust; dispar doar când deschizi acordurile pe tot ecranul.
- **＋ Cântări în program (Proiectez, telefon).** Înainte: alegeai felul, scriai titlul exact și apăsai Adaugă. Acum: un buton
  mare deschide lista cu căutare (titlu, autor); ＋ adaugă imediat, „✓ în program” arată ce e deja; rămâne deschisă pentru
  următoarea. Rândul vechi (moment, verset) a rămas dedesubt.
  Acum (22:05): fiecare cântare din listă are și tonul (pornește din cel original); îl schimbi înainte de ＋.
- **Ordinea în program (Proiectez → Pregătește de acasă și Planific → Editează, telefon).** Înainte: săgeți ↑ ↓ la fiecare
  moment. Acum: ții degetul o clipă pe moment (vibrează) și îl tragi unde vrei; cu mouse-ul îl apuci direct. ✕ a rămas.
- **🔒 Codul pentru versuri (Oameni → Codul pentru versuri).** Nou, oprit implicit: când coordonatorul pune un cod, muzicienii îl
  scriu o dată (până închid aplicația) înainte să schimbe versuri, acorduri, ordinea strofelor sau tonul. Liderii nu au nevoie.
- **👁 Doar vede (Oameni → la fiecare om).** Nou: omul vede programul și răspunde la locul lui, dar nu mai are Proiectez,
  MD & Track și nu poate schimba nimic. Pornit pentru Cristi Vâșcea la cererea proprietarului (îl pornește coordonatorul).
- **⏱ Culorile timpului (Live, Planificare, telefonul predicatorului).** Înainte: doar ecranul de scenă colora timpul. Acum: și
  momentul de pe Live din program (control.html), și desfășurătorul din Planificare (numără invers, cele trecute estompate,
  „+4 min față de program”), și telefonul predicatorului: galben la 75 %, portocaliu la 90 %, roșu care clipește peste timp.

## 2026-11-28 · Posturi pe fiecare program + insistența până la răspuns (2026.11.28.18 + Reverb online)
- **Echipa unui program (Planificare și Reverb online, op `setNeed`, `s.need`).** Înainte: fiecare program primea toate
  posturile tuturor departamentelor și nu se putea scoate niciunul. Acum: ✕ pe un post sau „✕ tot” pe un departament îl
  scoate doar de la acel program; „＋ Adaugă un post” pune încă unul sau un post opțional (Chitară 2, Camera 2) ori un
  nume nou. Standardul bisericii rămâne neschimbat. „Copiază programul de la” copiază și posturile.
- **Posturi noi.** Media: Camera 1 (și Camera 2 opțional); Închinare: Chitară 2, Vocal 3, Vioară (opționale). Online se
  adaugă singure o dată; pe calculator le pui din Echipe → departament (bifa nouă „opțional”). Bisericile noi pornesc cu
  Media: Sunet, Live stream, Versuri, Camera 1/2 și Social media: Foto, Reels, Postări.
- **Programat și fără răspuns (Reverb online).** Înainte: cardul „Ești programat” era mereu albastru. Acum: cu 3 zile
  înainte galben care pulsează, cu 2 zile portocaliu, în ziua dinainte roșu care clipește, cu „Ultima zi: răspunde acum”,
  și o notificare de până la 3 ori pe zi (dimineață, prânz, seară) când e deschisă pagina. Liderii văd „N-a răspuns!”
  și butonul „📲 Amintește-i” (WhatsApp cu mesajul și linkul gata). Pe calculator, ⏳ se colorează la fel.
- **Desfășurătorul pe telefon.** Înainte: momentele erau numerotate 1, 2, 3. Acum: fiecare are ora la care începe.

## 2026-11-28 · Clic = scenă, dublu-clic = sală; slide „Gol”; miniaturi ca ecranul (2026.11.28.17)
- **Clic pe slide (control.html, op `cue`).** Înainte: un clic trimitea slide-ul pe ambele ecrane. Acum: un clic îl pune
  doar pe ecranul de scenă (portocaliu, „PE SCENĂ”; pe scenă scrie „Doar pe scenă”), dublu-clic îl trimite și în sală.
  Săgețile / Space merg ca înainte (pe ambele).
- **Slide „Gol” la începutul fiecărei cântări (`live.pre`).** Nou: sala nu vede nimic (fundalul rămâne), scena arată titlul
  și „Urmează” primul vers. Cu → de pe ultimul slide al unei cântări, următoarea cântare începe pe „Gol”.
- **Dublu-clic pe previzualizarea ecranului.** Înainte: pornea proiectorul / ecranul de scenă. Acum: ecranele pornesc singure
  (în aplicație, când e un al doilea monitor) când pui ceva pe ele; rămân și Ecrane → Proiector / Scenă.
- **Miniaturile slide-urilor.** Înainte: font, mărime și rânduri aproximative (rândurile goale apăreau). Acum: desenate exact
  ca ecranul din sală (același font, mărime la scară, aliniere, umbră, întunecare, micșorare la versuri lungi, engleza 🌐).

## 2026-11-28 · Engleza lângă cântare + căutare mai adâncă (2026.11.28.16)
- **🇬🇧 Varianta în engleză (control.html → Bibliotecă, `setEnglish`).** Nou: lângă fiecare cântare, butonul 🇬🇧 caută
  varianta în engleză (Worship Together, site-uri cu acorduri) sau primește textul lipit. Biblioteca rămâne în română;
  engleza stă în `song.en`. Cântările cu engleză primesc 🌐 și apar în folderul virtual „Bilingv”.
- **🌐 Bilingv (Proiectez, lângă aranjament, `itemBilingual`).** Nou, oprit implicit, per cântare din program: ecranul din
  sală arată engleza mai mică, cursiv, sub versurile în română (Verse 1 sub Verse 1, Chorus sub Chorus).
- **Căutarea pe internet (`src/websearch.js`, `src/extract.js`).** Înainte: căuta doar în română, primele câteva pagini.
  Acum: caută și în engleză (Worship Together, WorshipChords), mai multe pagini, și scoate acordurile din paginile
  „chord chart” (Intro / Verse / Chorus…).

## 2026-11-28 · PowerPoint: nu mai desenează în tăcere altfel (2026.11.28.15)
- **Import PowerPoint / Keynote (control.html, planning.html, `/api/convert`).** Înainte: dacă Keynote / PowerPoint nu
  puteau copia prezentarea exact (lipsă, fără voie, eroare), Betleem trecea în tăcere la desenul propriu (alte fonturi,
  texte suprapuse). Acum: importul se oprește și spune de ce (inclusiv dacă nu găsește Keynote sau PowerPoint în
  Aplicații și eroarea exactă), cu varianta sigură: în PowerPoint Fișier → Exportă → PDF și importă PDF-ul (identic).
  „Continuă oricum” păstrează desenul Betleem ca rezervă.

## 2026-11-28 · Bara de deasupra slide-urilor se poate ascunde (2026.11.28.14)
- **„⌃ Ascunde bara” (control.html).** Nou: un buton în capul listei de slide-uri ascunde bara cu Secțiunile, ordinea,
  Rândurile, Textul, fontul și tranziția; slide-urile primesc tot locul. „⌄ Arată bara” o aduce înapoi. Calculatorul ține
  minte alegerea.

## 2026-11-28 · ✂ Rupe aici taie doar slide-ul ales (2026.11.28.13)
- **Ruperea slide-ului (`breakSlide`).** Înainte: tăia secțiunea de la cursor până la capăt, iar restul se rearanja (de
  ex. „trei+patru | cinci+șase” devenea „trei | patru+cinci | șase”), părea că dispare un slide. Acum: doar slide-ul ales
  se rupe în două („trei | patru”), celelalte rămân exact cum erau. Test nou în hub.test.js.

## 2026-11-28 · Muți slide-uri trăgându-le; ⌘D repetă slide-ul ales; miniaturile arată MAJ (2026.11.28.12)
- **Mutare de slide-uri (`moveSlide`).** Nou: tragi un slide peste altul (linia portocalie arată unde intră) și se mută
  acolo, doar în acest program; ⌘Z anulează. Dacă slide-ul e o bucată dintr-o secțiune mai lungă, se mută doar bucata.
- **⌘D.** Înainte: repeta slide-ul de pe ecran, nu pe cel ales. Acum: repetă slide-ul (sau slide-urile ⇧/⌘-clic) alese
  în listă; dacă nu e ales nimic, tot pe cel de pe ecran.
- **Miniaturile.** Înainte: MAJ, fontul, culoarea sau alinierea puse pe un singur slide nu se vedeau în listă (doar pe
  ecran). Acum: miniatura arată la fel ca ecranul.

## 2026-11-28 · PowerPoint: exact ca în PowerPoint, sau spune de ce nu (2026.11.28.12)
- **Importul de prezentări pe Mac (`nativePdf` în server.js).** Înainte: încerca doar Keynote; dacă macOS nu-i dădea voie
  (Automatizare), trecea în tăcere la desenul propriu (alte fonturi, texte suprapuse). Acum: încearcă Keynote, apoi
  Microsoft PowerPoint; dacă macOS refuză, apare un mesaj cu pașii exacți (Setări sistem → Confidențialitate și
  securitate → Automatizare → Betleem → bifează Keynote și Microsoft PowerPoint), apoi slide-urile se desenează tot de
  Betleem ca rezervă.

## 2026-11-28 · Aranjamente ca în ProPresenter, nume standard Verse / Chorus, ✂ Rupe slide-ul (2026.11.28.12)
- **Aranjamente (control.html, `saveArrangement`/`deleteArrangement`).** Înainte: un singur rând „Ordine” și ＋ dintr-o
  listă. Acum: deasupra stă rândul „Secțiuni” (fiecare secțiune o dată, colorată, ca Groups în ProPresenter): clic o pune
  la sfârșit, tragi o pui unde vrei. În stânga ordinii e lista de aranjamente: „＋ Salvează ordinea ca…” o păstrează pe
  cântare cu un nume (Duminică, Scurt, Concert), o alegi oricând din listă, „🗑 Șterge” o scoate, „↺ Original” = ordinea
  din cântare.
- **Nume standard (🏷 în Cântări, `standardLabels`; `standardizeLabels` în song.ts).** Înainte: Strofa / Refren / Final
  amestecate cu VERSE / CHORUS din Planning Center. Acum, după un clic pe 🏷 (liderul, o singură dată, cu copie de
  siguranță): toate cântările au Verse 1, Chorus, Verse 2, Pre-Chorus, Bridge, Intro, Ending, Tag; secțiunile fără nume
  primesc nume; unde nu era ordine se pune Verse 1 · Chorus · Verse 2 · Chorus…; cântările noi și cele din PCO vin tot
  așa; butoanele de secțiune din editor arată aceleași nume.
- **✂ Rupe aici (editorul de slide).** Nou: pui cursorul la capătul unui rând și apeși ✂ (sau ⌘/Ctrl+Enter): de acolo
  începe un slide nou, ca Reflow în ProPresenter. Secțiunea e tăiată în două cu același nume, așa că ordinea din programe
  rămâne. ⌘Z anulează.

## 2026-11-28 · ↶ ↷ în Proiectez; aspectul copiat se pune pe toată cântarea (2026.11.28.12)
- **Anulează / Refă.** Înainte: în Proiectez butoanele ↶ ↷ erau ascunse (mergea doar ⌘Z). Acum: se văd sus, lângă
  telefon; ⌘Z / ⌘⇧Z merg ca înainte.
- **Editorul de slide: 📥 Lipește aspectul.** Înainte: punea aspectul copiat doar pe slide-ul deschis și trebuia ales apoi
  „toată cântarea” și Salvează. Acum: butonul se numește „📥 Lipește pe toată cântarea”: pune aspectul (font, mărime,
  culori, poziție, straturi) pe toate slide-urile cântării și închide editorul; ↶ sau ⌘Z îl anulează.

## 2026-11-28 · Siguranță: proiectorul nu se mai închide din greșeală (2026.11.28.11)
- **Fereastra proiectorului / scenei.** Înainte (2026.11.28.3–10): Esc apăsat când fereastra proiectorului avea focusul
  o închidea, iar dublu-clic pe previzualizare o închidea dacă era deschisă. Acum: Esc pe proiector nu face nimic;
  dublu-clic pe previzualizare doar pornește ecranul (sau îl readuce pe monitorul lui), nu îl mai închide.

## 2026-11-28 · Reparat: Esc care închidea o fereastră golea și ecranele (2026.11.28.10)
- **Esc (control.html).** Înainte: Esc care închidea editorul de slide (sau altă fereastră) pornea în același timp și
  „Ecran gol”, așa că Sala și Scena rămâneau fără versuri. Acum: Esc închide doar fereastra; în Live, Esc e tot
  „Ecran gol”, ca înainte.

## 2026-11-28 · Înapoi la așezarea de dinainte în Live (2026.11.28.9)
- **Coloana din dreapta cu Sala, Scena și fundalurile (2026.11.28.6–8) a fost scoasă, la cererea proprietarului.** Acum:
  ca înainte, ecranele sus, slide-urile la mijloc, fundalurile jos. Rămân numele scurte ale butoanelor (＋ Adaugă,
  ⇩ Din rețea, 📌 Fixează) și restul schimbărilor de azi.

## 2026-11-28 · Copiezi slide-uri cu ⌘C / ⌘V; scrii direct pe slide (2026.11.28.8)
- **Copiere de slide-uri (control.html + `pasteSlides` în server.js).** Înainte: ⌘C pe un slide copia doar textul, iar
  ⌘V îl repeta numai în aceeași cântare. Acum: alegi unul sau mai multe slide-uri (⇧-clic = de la până la, ⌘-clic = încă
  unul; nimic nu pleacă pe ecran), ⌘C, apoi clic pe slide-ul după care vrei și ⌘V — merge și în altă cântare. Slide-ul
  adus din altă cântare se adaugă la cântarea respectivă, dar ordinea ei din bibliotecă rămâne aceeași; în program apare
  unde l-ai lipit. ⌘Z anulează.
- **Editorul de slide (✎).** Înainte: textul se scria într-o căsuță sub slide și trebuia apăsat „Salvează”. Acum: scrii
  direct pe slide (căsuța a dispărut); ✥ mută caseta, colțul o mărește. La închidere (Esc, „Gata” sau clic în afară) se
  salvează singur, iar în listă rămâi pe slide-ul la care ai lucrat. „Renunță” închide fără să păstreze.

## 2026-11-28 · Panourile se ascund doar când vrei tu + mod zi clar (2026.11.28.7)
- **Modul zi (☀, glass.css).** Înainte: totul alb pe alb, text gri foarte deschis, butoane și tonuri (G, A) aproape
  invizibile. Acum: fundal gri deschis, panouri albe curate cu chenar și umbră, text gri mai închis, butoane și câmpuri
  cu chenar vizibil, tonurile ca etichete, programul ales evidențiat. Modul noapte: neschimbat.
- **Panourile din stânga și din dreapta.** Înainte (2026.11.28.3–6): cât era ceva pe ecran se retrăgeau singure și ieșeau
  la trecerea cu mouse-ul. Acum: stau pe loc. Le ascunzi tu cu mânerul ‹ / › de pe marginea lor (sau Ctrl/⌘+1 / 3);
  rămâne o bară subțire „Program ›” / „‹ Cântări · Biblia”, iar un clic pe ea le aduce înapoi. Retragerea automată
  există în continuare, oprită: Vizualizare → „Retrage Programul și Cântările cât ești pe ecran”.

## 2026-11-28 · Live fără spații goale (2026.11.28.6)
- **Așezarea din mijloc în Live (control.html, stilul `#pp-side`).** Înainte: sus o bandă cu cele două previzualizări mici
  în mijloc și gol în stânga și în dreapta; jos fundalurile pe un rând cu loc gol în capăt. Acum: slide-urile stau în
  stânga, pe toată înălțimea; în dreapta e o coloană cu Sala și Scena una sub alta, iar sub ele fundalurile, într-o grilă
  care umple tot locul (🔍 le face mai mari / mai mici). Butoanele fundalurilor au nume scurte: ＋ Adaugă, ⇩ Din rețea,
  📌 Fixează. Ctrl/⌘+2 (sau 🖥) ascunde previzualizările și fundalurile urcă în locul lor.

## 2026-11-28 · Ecranul de scenă ca în ProPresenter (2026.11.28.5)
- **Scena (`public/stage.html`).** Înainte: jos, „Urmează” era o coloană mică în stânga și „În program” o coloană în
  dreapta, iar slide-ul următor ieșea mic. Acum: slide-ul următor stă pe toată lățimea, chiar sub versurile de acum
  (cu acorduri, cel puțin ~70% din mărimea lor; versurile de acum rămân cele mai mari), iar „În program” e un singur rând
  lung jos (titlu · ton · minute › următorul…). Setările rămân aceleași: „Urmează · mărime / loc / culoare”.

## 2026-11-28 · Planning Center: cântările înlocuiesc cântările identice din bibliotecă (2026.11.28.4)
- **Importul din Planning Center (`mergePcoSongs`, `sameSongs` în src/server.js).** Înainte: o cântare din PCO se
  potrivea cu biblioteca doar după id sau după exact același titlu, așa că „1. Este-un vânt ce-adie” sau „10000 motive
  (Cântă suflete)” rămâneau în plus, ca dubluri; iar varianta din PCO fără acorduri nu înlocuia nimic. Acum: se
  recunoaște aceeași cântare și cu număr în față, cu paranteze, fără diacritice sau după primele versuri. Cu bifa
  „Cântările din Planning Center sunt cele corecte”: versurile, acordurile, tonul, ordinea și titlul vin din PCO (varianta
  veche rămâne salvată în cântare), iar dacă aceeași cântare era de mai multe ori în bibliotecă, copiile se unesc într-una
  (programele care foloseau o copie folosesc cântarea înlocuită; înainte se face o copie a bibliotecii). Cântările aduse
  din contul altei biserici rămân neatinse. La final scrie câte au fost înlocuite și câte dubluri s-au unit.

## 2026-11-28 · Mai mult loc în Live (2026.11.28.3)
- **Programul și Cântările cât ești pe ecran.** Înainte: stăteau mereu deschise, iar slide-urile aveau loc puțin.
  Acum: cât timp e ceva pe ecran (nu „Ecran gol”), se retrag în câte o bară subțire („Program ›”, „‹ Cântări · Biblia”);
  treci cu mouse-ul pe bară și se deschid peste slide-uri, fără să mute nimic. Se oprește din Vizualizare →
  „Retrage Programul și Cântările cât ești pe ecran”.
- **Butoanele din lista de cântări (✎ ＋ 🗑).** Înainte: țineau loc gol pe fiecare rând, iar titlurile erau tăiate.
  Acum: apar peste rând doar la trecerea cu mouse-ul.
- **Proiector ↗ / Scenă ↗.** Înainte: butoane peste previzualizare. Acum: dublu-clic pe previzualizarea Sălii sau a
  Scenei pornește ecranul; încă un dublu-clic îl închide (Esc apăsat pe fereastra proiectorului îl închide și el).
  Punctul de lângă SALĂ / SCENĂ e verde cât timp ecranul e pornit. Clic simplu: tot aspectul ecranului.
  Esc în Live rămâne „Ecran gol”, ca până acum.

## 2026-11-28 · Slide-urile din Proiectez arată ca în ProPresenter (2026.11.28.2)
- **Lista de slide-uri (control.html, `#slides`).** Înainte: carduri mici cu text înghesuit, eticheta secțiunii sus și
  o margine colorată. Acum: fiecare slide e un ecran mic 16:9, cu fundalul cântării și fontul de pe proiector, textul
  centrat ca pe ecran, iar dedesubt o bandă în culoarea secțiunii cu numărul și numele (Strofa 1, Refren…). Slide-ul de
  pe ecran are chenar și scrie „PE ECRAN”. Clic pe nume tot schimbă secțiunea; butoanele 📋 ⧉ ✎ 🗑 apar tot la trecerea
  cu mouse-ul. Mărimea se schimbă tot din 🔍.

## 2026-11-28 · Reparat: programele noi și cântările nu mai dispar după sincronizarea cu Reverb online
- **Sincronizarea cu Reverb online (`src/reverb-sync.js`).** Înainte: pe un calculator legat de Reverb online (ex. Mac
  mini), un program nou făcut aici sau cântările adăugate într-un program dispăreau după câteva secunde, pentru că copia
  „convenită” cu internetul era legată de programul real și sincronizarea punea înapoi varianta de pe internet. Acum:
  copia convenită e separată, așa că ce faci aici rămâne și urcă online.
- **Același serviciu schimbat în două locuri.** Înainte: dacă un serviciu era schimbat și aici (cântări), și pe telefon
  (echipa), câștiga varianta de pe internet întreagă. Acum: se îmbină pe bucăți (momentele una câte una, locurile din
  echipă unul câte unul), deci rămân ambele schimbări. Programul de pe ecrane are întâietate tot aici.
  Teste noi în `test/reverb-sync.test.js`.

## 2026-11-26 · Reverb pentru Linux + click-ul în motorul nou (E3)
- **Linux (nou).** Reverb-Linux.tar.gz (x86_64): Electron 42.3.0 + hub-ul semnat 2026.11.25.8; `instaleaza.sh` (o dată,
  fără parolă) pune Reverb în meniu și pe Desktop; `reverb.sh` pornește cu `--no-sandbox`. Datele în Documente/Betleem,
  actualizările vin singure. Verificat pe un Linux fără ecran (xvfb): instalarea, pornirea, hub-ul pe :4545.
  Nu am folosit AppImage (unealta lui ar fi trebuit descărcată și rulată).
- **Click-ul (motorul nou, E3).** Înainte: click-ul era programat separat și „ajustat” după track-uri. Acum, cu
  „Motor nou (probă)”: click-ul e făcut chiar în motor, pe același eșantion ca track-urile (accent pe măsura 1, mai
  repede când e tempo-ul mai mare, rămâne pe grila cântării și după un salt); acceptă și o hartă de tempo (grid).
  Test în `test/stem-engine.test.js`. Motorul vechi: neschimbat.

## 2026-11-26 · 2026.11.25.8 · MD & Track: „Motor nou (probă)”, toate track-urile pe același ceas
- **Nou, oprit implicit** (⚙ Rutare → Motor audio → „Motor nou (probă)”, se aplică după repornire). Înainte: fiecare
  track era un `<audio>` separat, cu ceasul lui și stretch-ul lui de tempo. Acum, cu motorul nou: track-urile sunt
  decodate o dată și citite de un singur AudioWorklet (`public/stem-worklet.js`, clasa `StemEngine` din music.js) pe
  ceasul audio: nu se pot depărta; tempo-ul e un singur stretch (WSOLA) ales pe mixul tuturor și aplicat la fel
  fiecăruia, tonul rămâne; la tempo original e copie exactă. Saltul la secțiune se face pe ceasul audio, exact pe
  următoarea măsură, cu 5 ms de crossfade (fără click). Mixerul, rutarea, tonul și talkback-ul sunt aceleași.
- **Saltul „la următoarea măsură”** (ambele motoare). Înainte: cu tempo-ul schimbat, măsura era calculată din tempo-ul
  nou, deci saltul cădea greșit. Acum: din tempo-ul în care sunt înregistrate track-urile (`trackTempo`).
- Testat: `test/stem-engine.test.js` (copie exactă la tempo original; la 1,25 track-urile rămân identice între ele și
  tonul rămâne 440 Hz; saltul la momentul planificat, fără click; sfârșitul cântării) și în Chromium cu 8 track-uri de
  90 s (încărcare 2,3 s, tempo 1,15 exact, saltul la 1,00 s, pauză fixă). Memorie: ~115 MB pe track stereo de 5 min.
  **Neverificat pe Mac și pe placa de sunet.**

## 2026-11-25 · 2026.11.25.7 · MD & Track: track-urile pornesc și rămân împreună
- **Pornirea.** Înainte: `play()` pornea stem-urile fără să aștepte să fie toate la aceeași poziție (33–51 ms
  diferență; la prima redare după încărcare un stem putea porni din altă parte). Acum: toate sunt duse la aceeași
  poziție și așteptate, apoi pornesc odată.
- **Ținerea în pas.** Înainte: la 0,5 s, un stem mai departe de 40 ms sărea (un mic click); la tempo schimbat
  (1,15) diferența ajungea la 0,5 s, cu ~12 sărituri în 20 s. Acum: la 0,1 s viteza fiecărui stem e ajustată fin
  (±2 %, tonul rămâne); sare doar peste 150 ms. Măsurat: 0 sărituri, de obicei sub 35 ms. Neverificat pe placă.
- Auditul complet și planul pe etape: documentul „Reverb · MD & Track”, tabul „Audit și plan DAW”; docs/PLAN.md Pasul 1+.

## 2026-11-25 · Reverb online · ✦ agentul care programează echipa
- **Planific din link (lideri).** Înainte: liderul punea fiecare om de mână, loc cu loc. Acum: **✦ Programează echipa**
  (sus, lângă „8 duminici”) completează locurile libere din următoarele 5 săptămâni, iar **✦ Completează echipa** pe
  fiecare serviciu doar pe acela. Aceleași reguli ca asistentul de pe calculatorul bisericii (`fill_team` /
  `autoAssign` din plan.js): doar oameni din departament, nu în zilele blocate, sub limita lunară, nu de două ori în
  același serviciu, întâi cine a slujit mai puțin în ultimele 8 săptămâni; cine e deja pus rămâne. Fiecare om pus
  primește notificarea și răspunde Pot / Nu pot. Arată la final câte locuri a pus și câte au rămas libere și de ce.

## 2026-11-25 · 2026.11.25.6 · actualizările pe Windows
- **Windows nu primea actualizări.** Înainte: Windows nu lasă redenumit folderul din care rulează aplicația
  (Documente/Betleem/update/hub), deci fiecare actualizare se oprea cu EPERM (în erori.log). Acum: dacă redenumirea nu
  merge, fișierele noi se copiază peste cele vechi (package.json la final) și versiunea nouă pornește la următoarea
  deschidere. Test nou în `test/updater.test.js`. Pe PC-ul care s-a blocat, o dată de mână: închizi Reverb, ștergi
  folderul update\hub, redeschizi (pornește versiunea din aplicație, care ia singură actualizarea).

## 2026-11-25 · Reverb online · 📲 Reverb ca aplicație pe telefon (fără App Store / Play)
- Înainte: doar o pagină în browser (pe iPhone, „Adaugă pe ecranul principal” era pomenit doar la notificări).
  Acum: sub notificări, „Reverb ca aplicație pe telefon”: pe Android/Chrome un buton **Instalează** (o atingere),
  pe iPhone pașii Partajează → Adaugă pe ecranul principal. Iconița deschide Reverb pe tot ecranul; fără internet
  se deschide ultima copie a paginii (sw.js). Se poate ascunde cu ✕.
- Iconița de pe iPhone își ține propria memorie, deci prima dată cere linkul: pe pagina de întâmpinare există acum
  „Lipește aici linkul primit” → Intră.

## 2026-11-25 · 2026.11.25.5 · 📦 Reverb pentru Mac ca DMG, fără Terminal
- **Pachetul pentru alte biserici** (⚙ → Dă aplicația altor biserici). Înainte: Betleem-Mac.zip + două comenzi în
  Terminal (xattr, codesign). Acum: **Reverb.dmg**, făcut și semnat (ad hoc) pe Mac-ul bisericii: dublu-clic, tragi
  Reverb în Aplicații, apoi o singură dată Setări sistem → Confidențialitate și securitate → Deschide oricum. Aplicația
  se numește Reverb pe Mac; înăuntru fiecare biserică își vede numele. Linkurile vechi (…/Betleem-Mac.zip) dau tot DMG-ul.
- Pasul următor (când există cont Apple Developer): semnare Developer ID + notarizare, ca să se deschidă fără întrebare.

## 2026-11-25 · Reverb online · 🛠 pregătește serviciul de acasă (Proiectez + MD & Track)
- **Proiectez din link.** Înainte: doar „Programul de azi”, de citit. Acum: „Pregătește de acasă”: alegi serviciul
  (următoarele 10), atingi un moment și îl pregătești: ordinea (↑ ↓ ✕), cântări noi, pasaje biblice („Ioan 3:16-18”
  → carte, capitol, versete), cine conduce, minute, notă pentru echipă și **fundalul** (cele 19 fundaluri Reverb).
  Ajunge singur pe calculatorul bisericii în cel mult un minut; duminică operatorul doar deschide programul.
- **MD & Track din link.** Înainte: doar „Repetă acasă”. Acum: „Pregătește pentru trupă”: pentru fiecare cântare din
  program, **tonul** și **ordinea părților** (strofe, refren, bridge), cu acordurile transpuse văzute în dreapta.
  Liderii pot tot; echipa de Închinare (fără să fie lideri) poate doar tonul și ordinea (funcția `reverb_plan_item`).
- Prezentările, pozele, video-urile și track-urile se pun încă la biserică (urmează încărcarea lor de acasă).

## 2026-11-25 · 2026.11.25.4 · aspect calm și profesionist (aplicație + Reverb online)
- **Aspectul aplicației** (Planificare, Proiectez, MD&TRACK, Setări, cele trei uși). Înainte: fundal cu pete colorate
  (mov, turcoaz, portocaliu, roz), auriu strălucitor pe butoane, margini și chenare peste tot, butoane-pastilă, emoji ca
  iconițe. Acum: fundal grafit liniștit, un singur albastru discret pentru ce e important, sticlă doar unde se suprapun
  straturile, umbre fine în loc de chenare, iconițe desenate (SVG), Setările ca listă, serviciile din Planificare ca o
  cronologie cu dată. Tot în `public/calm.css` (încărcat ultimul); nicio funcție mutată. Culoarea aleasă de biserică în
  ⚙ → Aspect și funcții are în continuare prioritate. Modul zi și Modul rapid păstrează același aspect.
- **Telefonul (m.html)**: bară de tab-uri translucidă, iconițe desenate, culori grafit. Acordurile rămân la fel.
- **Reverb online (site-ul din link)**: reproiectat la fel: întâmpinarea bisericii compactă, „Anunță-mă când sunt
  programat” ca indicație mică cu iconiță, zonele Planific / Proiectez / MD&Track ca file cu iconițe, serviciile grupate
  pe luni ca o listă cu dată, ecranul „Bine ai venit” fără card. Înainte: carduri mari cu chenare și emoji.

## 2026-11-25 · 2026.11.25.3 · 🔔 notificări, ✎ cântări scrise și corectate din link
- **„Ești programat”** stă acum sus, colorat și pulsând, pe toate zonele (pe telefon înaintea tab-urilor, pe laptop în
  stânga), cu „nou” la locurile neconfirmate. Înainte: un card obișnuit în Planific.
- **🔔 Notificare când ești programat.** Înainte: nimic. Acum: „Anunță-mă când sunt programat” → Pornește. Când un lider
  te pune pe un loc (din link sau din Planificarea de la biserică) primești pe telefon „Ai fost programat · Vocal ·
  duminică 29 noiembrie, 10:00”; apăsând, se deschide programul. Pe iPhone merge după „Adaugă pe ecranul principal”.
  (Web Push: `sw.js`, funcția `reverb-notify`, tabelele `push_subs` / `push_sent`.)
- **✎ Cântări din link.** Înainte: doar citire. Acum: liderii, coordonatorii și echipa de Închinare a bisericii scriu
  cântări noi (text și acorduri, cu previzualizare) și corectează acordurile direct din cântare (✎). Fiecare schimbare
  păstrează varianta de dinainte („Pune înapoi”). Ce se scrie sau se corectează online intră singur în biblioteca de pe
  calculatorul bisericii, iar cântările de pe calculator urcă online (cea mai nouă variantă câștigă; o copie a
  bibliotecii se face înainte, cel mult o dată pe oră).

## 2026-11-25 · 2026.11.25.2 · 🔗 Planificarea de la biserică ⇄ linkurile oamenilor; linkul cu cele 3 zone
- **Un singur program.** Înainte: ce se planifica pe link nu apărea în Planificarea de pe calculatorul bisericii (și invers).
  Acum: după ce legi calculatorul o dată (⚙ → 🔗 Reverb online, cu cheia din link → Planific → „🔗 Leagă calculatorul
  bisericii”), e un singur program: ce schimbi pe calculator apare pe telefoane în câteva secunde, ce se planifică pe
  telefon apare pe calculator în cel mult un minut. Dacă amândoi schimbă același serviciu: câștigă telefonul, în afară
  de programul de pe ecrane (acolo câștigă calculatorul). Oamenii cu link devin voluntarii bisericii (cu același nume
  își păstrează locurile). **Telefoanele, e-mailurile și linkurile voluntarilor nu pleacă de pe calculator.** Fără
  internet nu se schimbă nimic. Calculatorul își trimite singur adresa (pentru Proiectez / MD & Track din link).
  Cod: `src/reverb-sync.js` (+ teste), `/api/reverb`; online: funcția `reverb-hub`, tabelul `hub_devices`.
- **Linkul: cele 3 zone.** Înainte: tab-uri Program / Cântări / Oameni + „Ce faci azi?”. Acum: 🗓 Planific (programul și
  echipa), ▶ Proiectez (deschide Proiectez pe Wi-Fi-ul bisericii + programul de azi în ordine), 🎛 MD & Track (deschide
  MD&TRACK + toate cântările, ca să repeți acasă), 👥 Oameni (coordonatori). Pe telefon: tab-uri sus; pe laptop: coloană
  în stânga cu biserica și zonele, conținutul în dreapta.

## 2026-11-25 · Reverb online · Planific curat și profesionist
- Înainte: fiecare serviciu avea toate butoanele și listele de oameni deschise, cu iconițe peste tot.
  Acum: lista e calmă: data, numele, ora, câte cântări, câți oameni pe câte locuri (cu bară de confirmări). Deschis:
  Programul numerotat (titlu, ton, tipul momentului, minute) și Echipa pe departamente (punct colorat, „Confirmat /
  În așteptare / Nu poate”). Liderii apasă „✎ Editează” ca să mute/scoată momente, să pună oameni și să redenumească;
  „Gata” închide editarea. Pe calculator, Programul și Echipa stau una lângă alta.

## 2026-11-25 · 2026.11.25.1 · numele bisericii în față, Reverb discret; QR fără Predicator
- **Numele.** Înainte: aplicația se prezenta „Reverb”, cu numele bisericii mic. Acum: fiecare biserică e întâmpinată cu
  numele ei („Bine ai venit în biserica Betleem”, cu logoul ei dacă îl are); Reverb rămâne discret: „powered by Reverb”
  sub numele bisericii și logoul Reverb lucios, abia vizibil, în fundal (Proiectez, Planificare, aplicația de telefon, ușile).
  Titlul ferestrei = numele bisericii. (`public/reverb-mark.css`.)
- **QR „Ce faci azi?”** Înainte: Echipă / Muzician / Versuri / 🎤 Predicator. Acum: fără Predicator: predicatorul schimbă
  slide-urile din Proiectez (cine îl alesese ajunge direct acolo). Muzician și Versuri rămân până primesc toți linkul.
- **Din linkul personal în aplicația de la biserică.** `m.html?tab=tLive|tMd|tPlan` deschide direct acea parte.

## 2026-11-25 · Reverb online (pagina linkului, fără actualizare de aplicație)
- **🗓 Program.** Înainte: linkul arăta doar biserica și cântările. Acum: tab-ul Program: serviciile care vin, ce se cântă,
  cine slujește; „Unde slujesc eu” cu ✓ Pot / ✕ Nu pot; „Zile în care nu pot”. Liderii și coordonatorii planifică de
  acolo: ＋ 8 duminici / ＋ serviciu, momente și cântări (din bibliotecă), oameni pe poziții, redenumește / șterge.
  Același `plan.js` ca Planificarea din aplicație. **Încă nu se leagă cu Planificarea de pe calculatorul bisericii** (pasul următor).
- **Ce faci azi?** Planific (de oriunde) · Proiectez · MD & Track (deschid aplicația de la biserică, doar pe Wi-Fi-ul ei;
  coordonatorul scrie o dată adresa calculatorului).
- **Întâmpinarea:** numele și logoul bisericii (coordonatorul pune logoul), Reverb mic sus și „powered by Reverb” jos,
  logoul Reverb lucios în fundal.

## 2026-11-24 · Reverb online · cântările pe telefon (fără actualizare de aplicație)
- **🎵 Cântări în Reverb online.** Înainte: pe telefon vedeai doar cântările de pe programul de azi, și doar pe Wi-Fi-ul
  bisericii. Acum: oricine are link Reverb din Rețeaua Betleem deschide **orice cântare** din biblioteca Betleem (628),
  de oriunde, ca să repete: caută, schimbă tonul, acorduri da/nu, ⤢ toată pe ecran (sau derulat). Nu o pune pe program.
  Versurile stau în cloud doar pentru bisericile rețelei (regula e în baza de date); bisericile din afară nu le văd.
- **Departamente:** Betleem are și Tineret; Râul Vieții are Închinare și Tineret.

## 2026-11-24 · 2026.11.24.22 · toată piesa pe ecranul telefonului
- **Acorduri / versuri pe telefon, fără „Urmează ecranul”.** Înainte: debifat, vedeai piesa întreagă dar trebuia să
  derulezi. Acum: piesa întreagă încape pe ecran (literele cât de mari se poate, în 2 coloane pe telefon, secțiunile
  nu se rup între coloane), în live.html și în aplicația de telefon (m.html → Acorduri). Bifat: ca înainte, urmărește
  slide-ul de pe ecran. Pe telefon ținut culcat, dacă nu încape nici la litere mici, se derulează (nu taie nimic).

## 2026-11-24 · 2026.11.24.21 · logoul Reverb adevărat
- **Logoul.** Înainte: iconița cu unda + cuvântul „Reverb” scris cu un font obișnuit. Acum: semnul Reverb original
  (REVERB cu „V”-ul ca undă, de pe reverbw.com) pe ecranul de start, în Planificare și în Reverb online; iconița
  pătrată rămâne doar ca iconiță de aplicație.

## 2026-11-24 · 2026.11.24.20 · numele Reverb
- **Numele și iconița.** Înainte: „Echipa Betleem”, cu steaua aurie. Acum: **Reverb**, cu logoul Reverb (unda albă pe
  negru, de pe reverbw.com) în pagini, pe telefon (Adaugă pe ecranul principal), în fila browserului și în aplicație.
  Betleem rămâne numele bisericii (sus: „Reverb · Betleem”); un logo propriu al bisericii, dacă e pus, are întâietate.
  Folderul de date rămâne Documente/Betleem. Numele din Dock/meniul Mac se schimbă la următorul pachet de instalare.

## 2026-11-24 · 2026.11.24.19 · fundalurile de pe calculatorul principal, pe toate calculatoarele
- **Fundaluri → ⇩ De la alt calculator (nou).** Înainte: fiecare calculator își avea fundalurile lui; altele se puneau de
  mână. Acum: alegi un Betleem pornit în rețeaua bisericii (de ex. Mac mini-ul principal) și se copiază aici doar
  fundalurile care lipsesc (imagini și video), cu progres; cele șterse de tine nu revin.
- **Mac mini:** am adus în Betleem cele 87 de fundaluri video din ProPresenter (ProContent: Cathedral, Valley,
  Northern Lights…, fără countdown-uri).

## 2026-11-24 · 2026.11.24.18 · structura cântării în locul titlului, secțiunea schimbată din slide
- **Bara de deasupra slide-urilor.** Înainte: titlul cântării apărea a doua oară (era deja în program) și exista o listă
  🎭 Look. Acum: la o cântare, în locul titlului stă structura ei, mică (Strofa 1 · Refren · Strofa 2…): tragi ca s-o
  reordonezi, ✕ scoate, ＋ adaugă, ↺ revine (și în modul Proiectez). Lista 🎭 Look a plecat de acolo; Look-urile sunt în ⚙ Ecrane.
- **Secțiunea unui slide.** Înainte: doar din ✎ Editează. Acum: clic pe eticheta slide-ului (STROFA 1, REFREN…) și alegi
  alta (Strofa 1–4, Pre-refren, Refren, Bridge, Intro, Final, Tag sau alt nume). ⌘Z anulează.

## 2026-11-24 · 2026.11.24.17 · cântările pe Mac mini (ProPresenter + alt Betleem)
- **⇪ ProPresenter.** Înainte: citea tot din folderul ProPresenter, inclusiv anunțuri, teme, playlist-uri și
  countdown-uri, care ajungeau în bibliotecă drept „cântări”. Acum: citește doar bibliotecile de cântări (sare peste
  Anunțuri, Countdown, Predici, Themes, Playlists, Presets) și pune numele bibliotecii ca etichetă (Colinde,
  Înmormântare, FUSION…; „Songs” rămâne fără etichetă).
- **📥 lângă ⇪ în Bibliotecă (nou).** Adaugă cântările altui Betleem (library.json, o copie de siguranță sau fișierul
  de cântări din pachetul liderilor): doar cântările, fără oameni sau programe; cele care există deja nu se dublează.

## 2026-11-24 · 2026.11.24.16 · 📦 aplicația cu bibliotecă pentru bisericile din zonă
- **⚙ Setări → 📦 Dă aplicația altor biserici.** Înainte: aplicația se dădea ca fișier, fără cântări, și trebuia urcată
  de mână undeva. Acum: Mac-ul tău face singur pachetul (aplicația de Mac cu cea mai nouă versiune + toate cântările,
  fără track-uri, programe, oameni sau PIN-uri) și îl dă prin linkuri personale, câte unul pentru fiecare lider
  (expiră în 3/14/30 de zile, se anulează dintr-un clic, vezi câte descărcări). Liderul deschide linkul, apasă
  „Descarcă” și urmează pașii de pe pagină; la prima pornire are deja toate cântările.
  Linkurile merg pe Wi-Fi-ul bisericii și prin Tailscale; de oriunde doar cu 🔒 ușa deschisă. Nimic în GitHub.

## 2026-11-24 · 2026.11.24.15 · predicatorul intră din telefon
- **🎤 Predicator pe telefon.** Înainte: butonul „Intră” de lângă PIN ieșea din ecran pe unele telefoane, iar fără o predică
  în program pagina spunea doar „Nu există o predică”. Acum: PIN-ul și „Intră” încap pe orice telefon, cu „Fără PIN”
  pornit intră direct, iar pagina spune „Ai intrat ✔” și ce mai trebuie (o predică adăugată în program de regie).

## 2026-11-24 · 2026.11.24.14 · 🎭 Looks (idee din ProPresenter)
- **🎭 Looks.** Înainte: aspectul ecranului din sală se schimba setare cu setare (mărime, poziție, aliniere, tranziție…).
  Acum: un Look schimbă tot dintr-un clic. Sunt 3 gata făcute: ⛪ Serviciu (aspectul de până acum), 🙌 Închinare
  (mare, la mijloc, trecere lină) și 📖 Predică (jos, la stânga, mai mic). Le alegi din bara de deasupra slide-urilor
  (🎭) sau din ⚙ Ecrane. „＋ Salvează aspectul de acum” ține minte ce ai aranjat (la alegere și scena, fundalul, Props).
  Dublu-clic = redenumește, ✕ = șterge, ⌘Z anulează.
- **Un moment din program poate avea Look-ul lui** (⚙ Ecrane → „Momentul ales trece la”): când predica intră pe
  ecran, trece singur la 📖 Predică. Nimic nu se schimbă singur dacă nu alegi asta.
- **Asistentul** știe „pune Look-ul Predică” și „predica să treacă singură la Look-ul Predică”.

## 2026-11-24 · 2026.11.24.13 · 🔓 Fără PIN (comutator)
- **⚙ Setări → 🔓 Fără PIN.** Înainte: telefoanele cereau PIN-ul echipei (Proiectez, MD&TRACK) și PIN-ul de lider
  (Planificare). Acum: cu „Fără PIN” pornit, oricine e pe Wi-Fi-ul bisericii (sau Tailscale) intră direct ca lider, iar
  telefoanele deja conectate intră pe loc. De pe internet (🌐 ușa) tot nu se poate. Se oprește tot de acolo.
- **📱 Pe telefon.** PIN-ul de lider apare lângă cel al echipei; textul din Planificare arată unde îl găsești.

## 2026-11-24 · 2026.11.24.12 · PIN-ul echipei la vedere pe calculator
- **📱 Pe telefon.** Înainte: PIN-ul echipei nu apărea nicăieri în aplicație. Acum: apare lângă „Echipa media”, ca și al
  predicatorului (doar pe calculatorul bisericii, nu în rețea).

## 2026-11-24 · 2026.11.24.11 · un singur QR pentru telefon
- **📱 Pe telefon (Live).** Înainte: 4 coduri QR (Muzicieni, Aplicația, Echipă, Predicator). Acum: un singur cod, spre
  aplicația Betleem (/m.html). Prima dată telefonul întreabă „Ce faci azi?”: 🎛 Echipa media (Planificare, Proiectez,
  MD&TRACK), 🎸 Muzician (acorduri), 📖 Versuri, 🎤 Predicator (cere PIN-ul lui, afișat pe calculator lângă cod).
  Telefonul ține minte alegerea; ⇄ din colțul de sus schimbă rolul. Linkurile vechi (live.html…) merg mai departe.

## 2026-11-24 · 2026.11.24.10 · MD&TRACK citibil cu multe track-uri, asistentul local mai rapid
- **Rândurile track-urilor (MD&TRACK).** Înainte: cu 20+ track-uri, rândurile se striveau și numele se tăiau pe jumătate.
  Acum: peste 8 track-uri, fiecare are un rând curat (nume + M S); volumul e în mixerul de jos; restul se derulează.
- **Lista „Cântările” din MD&TRACK.** Înainte: titlurile lungi apăreau câte un cuvânt pe rând. Acum: titlul ocupă
  lățimea (max 3 rânduri), iar tonul/BPM coboară sub el.
- **Asistentul cu Ollama.** Înainte: qwen3 „gândea” minute întregi înainte de fiecare pas, iar orice întârziere apărea ca
  „Asistentul nu are încă un AI”. Acum: răspunde direct (fără gândirea lungă), modelul rămâne încărcat 30 min, iar mesajul
  spune clar ce e: „Ollama nu e pornit” sau „răspunde prea greu, mai încearcă”.

## 2026-11-24 · 2026.11.24.9 · mai ușor pentru placa grafică
- **Fundalul colorat din spatele sticlei (Live și Planificare).** Înainte: se mișca încet tot timpul, iar sticla îl
  re-încețoșa la fiecare cadru (~60% placă grafică pe M1 Pro). Acum: stă pe loc; arată la fel, iar placa grafică stă liberă.

## 2026-11-24 · 2026.11.24.8 · medley pe track-uri, pachete .zip
- **🎚 pe o înregistrare cu o altă cântare înăuntru** (ex. „Liber” cu bridge-ul din „Tu ești vrednic Domnul meu”). Acum:
  versurile care nu sunt din cântare sunt căutate în bibliotecă; partea găsită e pusă în program după cântare (în același
  ton) și, pe track-uri, versurile trec singure la ea și apoi înapoi („↪ Tu ești vrednic…” pe bandă).
- **＋ Track-uri.** Înainte: doar fișiere audio. Acum: și arhiva .zip a pachetului de multitrack (sau trasă pe MD&TRACK);
  fișierele audio dinăuntru devin track-uri, fără dezarhivare.

## 2026-11-24 · 2026.11.24.7 · Click + Guide în jurul unei înregistrări
- **MD&TRACK → ⋯ → 🎚 Click + Guide pe o înregistrare.** Acum: pui înregistrarea cântării ca track (YouTube, repetiție),
  iar aplicația îi află tempo-ul exact și măsura 1 (din bătăi), ascultă versurile ca să găsească unde începe fiecare
  secțiune și face lângă ea track-urile Click și Guide, cu secțiunile puse. Înregistrarea rămâne neatinsă. Și asistentul:
  „construiește ghidul pe înregistrare”.

## 2026-11-24 · 2026.11.24.6 · ghid vorbit cu vocile FS2S, track-uri Click + Guide dintr-un clic
- **Vocile ghidului.** Înainte: vocea calculatorului. Acum: înregistrările din Documente/Betleem/ghid (pe MacBook: cele
  45 de voci FS2S, „Verse”, „Chorus”, „1”–„12”…); „Verse 2” se spune „Verse” + „2” când nu există o înregistrare separată.
- **Cântare fără track-uri (MD&TRACK).** Acum: butonul **🎚 Fă track-uri Click + Guide** face două track-uri adevărate
  (click cu prima bătaie accentuată; ghid cu numărătoarea și fiecare secțiune anunțată cu o măsură înainte), din harta
  pusă de tine sau, fără hartă, din ordinea cântării (cam 2 măsuri pe rând). Cântarea primește apoi secțiunile pe
  track-uri, tempo-ul exact și măsura 1, deci merg săriturile, telefonul și versurile singure.

## 2026-11-24 · 2026.11.24.5 · pagina muzicienilor
- **Pagina de telefon a muzicienilor (codul „Muzicieni”).** Înainte: tabul „Versuri”, iar sub acorduri unele bucăți de
  rând coborau mai jos. Acum: în locul lui e „Planificare” (versurile sunt deja în Acorduri), iar rândurile stau drept,
  cu sau fără acord deasupra (la fel în aplicația 📱).

## 2026-11-24 · 2026.11.24.3 · aplicația de telefon (web), MD&TRACK din telefon
- **📱 Aplicația Betleem pe telefon** (`/m.html`, al patrulea cod în 📱 Telefoane): trei părți. 🗓 Planificare (aceeași
  pagină ca pe laptop). ▶ Proiectez: ▦ slide-urile (atingi = pe ecran) sau ♫ toată cântarea cu acorduri, care urmează
  ecranul (rândurile de pe ecran sunt luminate), ton propriu / numere / cifre romane, ciupit = mărime. 🎛 MD&TRACK:
  secțiunile cântării ca butoane mari; atingi „Refren” și track-urile de pe calculator merg acolo la măsura următoare
  (sau imediat), plus ▶ ❚❚ ⏹ ⏮ ⏭ și click. Proiectez și MD&TRACK cer PIN-ul echipei.
- **Asistentul.** Acum: „analizează ghidul / pune secțiunile” pornește ✦ Secțiuni automat în MD&TRACK.

## 2026-11-24 · 2026.11.24.2 · un singur buton pentru tempo și click
- **Bara de sus din MD&TRACK.** Înainte: BPM − / + , Tap, 4/4 cu punctele și „♩ Click” separat. Acum: un singur buton
  ♩ cu punctele de timp: o apăsare = click pornit/oprit; apăsat în ritm de 3–4 ori = tempo (click-ul rămâne pornit).
  Lângă el numărul BPM (scrii, rotița sau ↑ ↓) și 4/4. Track-urile urmează imediat tempo-ul click-ului (numărul
  devine verde când track-urile merg mai repede/încet decât înregistrarea) și click-ul rămâne pe timpii lor.

## 2026-11-24 · 2026.11.24.1 · track-urile nu se mai schimbă singure, click-ul ține pasul
- **Ton și tempo la track-uri.** Înainte: track-urile se transpuneau/întindeau după tonul și BPM-ul din bibliotecă (de
  ex. ton F# din Planning Center față de G în bibliotecă → track-urile coborau singure). Acum: fiecare cântare ține
  minte tonul și tempo-ul în care sunt înregistrate track-urile; ele se schimbă doar când pui tu alt ton/tempo.
  Clic dreapta pe riglă → „🎵 Tonul în care sunt înregistrate track-urile…”.
- **Click-ul (metronomul) cu track-urile.** Înainte: lua BPM-ul rotunjit și citea ceasul track-urilor cu sărituri, deci
  se depărta. Acum: la cântările cu track de click, aplicația află singură tempo-ul exact (ex. 74.63) și unde e măsura 1;
  click-ul și grila merg pe ele, cu un ceas netezit. Clic dreapta pe riglă → „🎯 Tempo exact…” (merge și pe tobe).

## 2026-11-24 · 2026.11.23.10 · MD&TRACK: zoom cu trackpad-ul, grila de la început
- **Grila.** Înainte: începea abia de la „măsura 1” (unde era pus primul timp), înainte era gol. Acum: merge de la
  începutul track-urilor; clic dreapta pe riglă → „Măsura 1 începe aici” (sau „la începutul track-urilor”).
- **Zoom.** Înainte: se vedea mereu toată cântarea. Acum: ciupești cu două degete pe trackpad (sau Ctrl + rotița) ca
  să mărești în jurul cursorului, două degete stânga-dreapta te mută; „⤢ toată” revine. Mărit, rigla arată și timpii
  (5.2, 5.3…), iar în timp ce cântă vederea merge după cursor. Desenul se face o dată pe cadru (ușor pentru calculator).

## 2026-11-24 · 2026.11.23.9 · MD&TRACK: ▶ pentru tot, clic = cursor, „ascultă ghidul”
- **▶ / ❚❚ din MD&TRACK.** Înainte: doar track-urile. Acum: track-urile și pad-ul pornesc și se opresc împreună (⏹ oprește
  tot). Pad-ul singur are încă ▶ în mixer; fără track-uri, ▶ pornește doar pad-ul.
- **Clic pe track-uri / secțiuni.** Înainte: clic pe o secțiune în timp ce cânta sărea abia la măsura următoare. Acum:
  cursorul sare imediat unde apeși (pe o secțiune, la începutul ei; lipit de timpi). Shift+clic = la măsura următoare.
- **✦ Secțiuni automat (AI ascultă ghidul).** Înainte: modelul ghicea limba și scria uneori „chess” în loc de „Chorus”.
  Acum: ascultă întâi în engleză, apoi în română dacă n-a găsit, și înțelege și cuvintele auzite greșit. Comanda vocală
  „ascultă ghidul” pornește asta.

## 2026-11-24 · 2026.11.23.8 · MD&TRACK ca în Ableton, cântări noi corecte
- **Cântare nouă.** Înainte: se salva cum era scrisă. Acum: la Salvează, AI-ul corectează textul (diacritice,
  greșeli, cratime; acordurile și rândurile rămân), iar secțiunile și acordurile pe toate strofele se pun singure.
  În Editor e și butonul **✍** pentru o cântare existentă (cu Anulează în mesaj).
- **MD&TRACK.** Înainte: rigla în minute, secțiunile puse exact unde dai clic. Acum: cu BPM, rigla numără măsurile
  (1, 5, 9…), o grilă discretă arată fiecare măsură, ora arată și „măsura.timpul”, secțiunile se lipesc de timpi
  (Alt = fără lipire), iar punctele de timp merg după track-uri chiar cu click-ul oprit.
- **⇪ Ableton** lângă ＋ Track-uri: dintr-un proiect .als ia markerele (Verse, Chorus…), tempo-ul și măsura și pune
  secțiunile pe track-uri.

## 2026-11-23 · 2026.11.23.7 · 🧹 Curăță biblioteca
- **🧹 și curățarea de la pornire.** Înainte: nu vedeau rândurile de acorduri pe jumătate convertite („A    [F]e”),
  ritmul cu bare („|G - - -|C - G -|”), „G-A”, „e5”, „b” și „B: …”, deci spunea „0 din 600”. Acum: le recunoaște;
  acordurile trec pe silabe, barele rămân pentru Scenă („[|G] [-] …”), „B:” devine Bridge, „b” = Si minor. Pe Sală
  rămân doar versurile. Pe biblioteca de pe MacBook: ~180 de cântări se curăță singure la pornire (cu copie înainte).

## 2026-11-23 · 2026.11.23.6 · import din ProPresenter, cântări care există deja
- **Bibliotecă.** Acum: butonul **⇪** importă toate cântările ProPresenter de pe calculator (.pro din ProPresenter 7 și
  .pro6), cu secțiunile lor (Verse → Strofa, Chorus → Refren) și ordinea aleasă. Ce există deja nu se dublează
  (același nume sau aceleași prime versuri). Dacă nu găsește singur folderul, te lasă să-l alegi.
- **Cântare nouă.** Înainte: se salva chiar dacă exista deja. Acum: dacă există una cu același nume sau aceleași prime
  versuri, te întreabă: o deschizi pe cea existentă sau o salvezi totuși.

## 2026-11-23 · 2026.11.23.5 · straturi, Props, acordurile care apăreau pe Sală
- **Acorduri scrise cu literă mică („f”, „Eb f Db Ab”) și „Intro: Ab Db”, „Pre: …”, „R: …”.** Înainte: apăreau ca
  versuri pe ecranul din sală. Acum: sunt recunoscute ca acorduri („f” = Fm) și puse pe silabe, iar „Pre:”/„R:” devin
  secțiuni (Pre-refren, Refren). Cântările deja salvate așa se curăță singure o dată, la pornire (copie de siguranță
  înainte: library.backup-….json). La ele, ordinea personalizată a secțiunilor revine la cea automată.
- **Editorul de slide (dublu-clic / Cmd+E).** Înainte: un singur text. Acum: are „🧱 Straturi”: texte, imagini, video,
  forme, fiecare mutat și mărit pe previzualizare, cu ochi (ascunde), lacăt, ordine, sub/peste versuri, apariție
  animată, clic dreapta = comenzi rapide, ↶ ↷ (Ctrl+Z / Ctrl+Shift+Z), Ctrl+D, săgeți. Și 📋 Copiază / 📥 Lipește
  aspectul între slide-uri. Un slide cu straturi are 🧱 în listă.
- **Fundaluri / 💡 Lumini.** Acum: și tabul **🏷 Props** (logo, bandă, text fix peste orice slide; clic = pornește/oprește).

## 2026-11-23 · 2026.11.23.4 · ecrane fără fir
- **Lista de monitoare (Sală / Scenă).** Înainte: doar monitoarele legate cu cablu. Acum: la final are „📡 Ecran fără fir
  (AirPlay / Miracast)…” (deschide setările de monitoare ale calculatorului, cu pașii) și „🌐 Televizor cu browser…”
  (adresa de deschis pe televizor). Când se conectează un ecran, lista se reîmprospătează singură, iar ecranul ales
  ține minte și numele, deci Sala/Scena revine singură pe televizor când acesta se reconectează.

## 2026-11-23 · tranziții, acorduri pe toate strofele, bara macOS pe proiector
- **Schimbarea versurilor pe ecran.** Înainte: imediat (tăiere). Acum: tot așa implicit, dar poți alege în bara de
  aspect (lângă slide-uri) **Tranziție**: Tăiere / Stingere / Trecere lină / Dizolvare, cu durata. Pe un slide sau pe
  o cântare anume: dublu-clic pe slide → Tranziție.
- **Acordurile doar pe strofa 1 / primul refren.** Înainte: celelalte strofe rămâneau fără acorduri. Acum: la orice
  import (PDF Planning Center, net, lipire) acordurile se pun pe aceleași silabe la toate strofele și refrenele.
  ♪ din editor face asta pe cântarea deschisă; ♪ din Bibliotecă face asta pe toată biblioteca și caută pe net
  acordurile cântărilor care n-au deloc (Resurse Creștine, apoi alte site-uri). Asistentul: „pune acorduri pe toate”.
- **Căutarea pe net.** Înainte: doar prin motorul de căutare, și uneori nu apărea varianta cu acorduri. Acum: întâi
  căutarea proprie a Resurse Creștine, iar varianta cu acorduri apare mereu în listă (eticheta „acorduri”).
- **Bara de meniu macOS pe proiector.** Înainte: fereastra de proiecție stătea sub bara de meniu. Acum: o acoperă.

## 2026-11-22 · 2026.11.22.3 – .7
- **„Învață cue-urile” și „Secțiunile din track-ul de cue”.** Înainte: două butoane separate, iar varianta AI cerea
  un track numit „Cue”. Acum: grupate sub „Secțiunile cântării”. „✦ Secțiuni automat” găsește singur ghidul, iar
  dacă vocea AI nu merge folosește pauzele.
- **Cântările fără track-uri în MD&TRACK.** Înainte: doar mesajul „Adaugă track-uri”. Acum: track virtual cu click,
  pad și ghid.
- **Fundaluri.** Acum: au alături tabul 💡 Lumini.
- **Echipa unui serviciu.** Acum: are „✦ Completează echipa”.
- **Lideri.** Acum: are 📣 Mesaj, 🎯 Obiective și 📊. Fiecare sarcină poate avea focus 👥/📋.
- **Fișa voluntarului.** Acum: are „📷 Fotograf”.
- **Ecranul de proiecție pe Mac.** Înainte: ecran complet macOS (lua toate monitoarele dacă „Spații separate” era
  oprit). Acum: fereastră fără margini peste monitorul ales. Cere reinstalarea aplicației.
- **⚙ Setări.** Acum: „🎨 Aspect și funcții” (culoare, module ascunse) și, la 🔒, folderul pentru poze plus accesul
  liderilor de acasă.
- **Siguranță.** Înainte: setările 🔒 se puteau schimba de pe calculatorul bisericii chiar și fără „încredere în
  acest calculator”. Acum: doar liderul.

## 2026-11-22 · 2026.11.22.2
- **Serverul care primește fișiere din internet.** Înainte: putea doar primi fișiere. Acum: dacă liderul deschide
  „ușa” (⚙ Setări → 🔒), răspunde și la paginile voluntarilor (linkul personal și programul următor), nimic altceva.
- **PIN greșit de mai multe ori.** Înainte: se putea încerca la nesfârșit. Acum: după 5 greșeli, aștepți 1 minut
  (apoi tot mai mult).
- **Copii de siguranță.** Înainte: nu existau automat. Acum: o copie pe zi în Documente/Betleem/backup și pe NAS.
- **Linkurile voluntarilor și QR-ul de la birou.** Acum: folosesc adresa publică (https://….ts.net) când e setată,
  deci merg și de acasă.

## 2026-11-22 · 2026.11.22.1
- **Programarea oamenilor.** Înainte: puteai pune pe cineva și într-o zi în care spusese că lipsește (apărea doar un
  avertisment). Acum: ziua blocată și limita lunară nu-l mai lasă (apare gri, cu motivul). Dacă își blochează ziua
  după ce a fost pus, rămâne avertismentul.
- **Confirmările.** Înainte: le puneai tu de mână (⏳ ✓ ✕). Acum: le pune omul singur, din linkul lui; tu le poți
  schimba ca înainte.
- **Planificare.** Acum: tabul **Lideri**, 💬 lângă fiecare om din echipă, „💬 Anunță echipa”, și în fișa
  voluntarului: limita pe lună, „face parte din echipa de lideri” și linkul personal.
- **Telefon.** Acum: tab-urile Planificării se derulează pe lățime, nu mai lățesc pagina.

## 2026-11-21 · 2026.11.21.11
- **Notițele din Planificare.** Înainte: se pierdeau când programul era pus pe Live. Acum: rămân în plan și le vede
  predicatorul.
- **Planificare.** Acum: butoanele **📄 PDF** și **▦ QR** lângă „Pune pe Live”. Nu s-a mutat nimic din ce era.
- **📱 Telefoane.** Înainte: două coduri (muzicieni, echipă). Acum: are și al treilea, **🎤 Predicator**, cu PIN
  propriu.

## 2026-11-21 · 2026.11.21.10
- **Bara de sus (Proiectez).** Înainte: ◀ Înainte ▶, Aa, Negru, 🖼, Curăță. Acum: **⏻ Ecran gol** (și Esc), **🖥**
  pentru previzualizarea ecranelor, ⏱ și mesaj cu ținta. Slide-urile se schimbă cu Spațiu, → și ←, iar Logo și
  „ascunde textul” sunt în ⋯ Mai mult.
- **Esc.** Înainte: Esc apăsat de două ori curăța tot. Acum: Esc golește ecranele, iar a doua apăsare le aduce înapoi.

## 2026-11-21 · 2026.11.21.9
- **Previzualizarea ecranelor.** Înainte: „Ascunde” le făcea să dispară fără urmă. Acum: le arăți și le ascunzi
  doar cu 🖥.
- **Actualizări.** Înainte: aplicația verifica la 6 ore. Acum: verifică la 30 de minute.

## 2026-11-21 · 2026.11.21.8
- **Asistentul.** Înainte: scria titluri în program sau cerea o listă. Acum: pune cântările reale din bibliotecă
  (add_songs, pick_songs), iar căutarea înțelege și cuvinte scrise aproximativ.
