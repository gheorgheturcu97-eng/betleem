# Reverb PC · Planificare și Comunitate

## Cum construim o funcție nouă
Pornește de la acțiunea principală a liderului. Dacă se poate face într-un rând din pagina existentă, adaugă acel tip de rând. Creează o secțiune doar pentru o colecție distinctă. Folosește aceeași navigare și același editor. Liderul decide persoanele, pașii și cântările. Automatizările pregătesc propuneri pe care liderul le poate verifica.

În demonstrație, index.html ține structura, style.css geometria, theme.css culorile și stările, app.js editorul, iar community.js adaugă tipurile de pagini și selectorul de teme. Extrage în produs componente comune pentru antet, listă, editor, inspector, dialog și selector de persoane. Mapează la variabilele din og.css, cu stiluri limitate la desktop. Folosește aceeași componentă în fiecare temă.

## Compoziție
- Navigare de 235 px la stânga, bară de 66 px sus, conținut flexibil, inspector contextual de 285–350 px în dreapta. La spațiu redus, ascunde inspectorul într-un panou accesibil de la tastatură.
- Antet cu peisaj discret și titlu serif de circa 40 px. Corp cu fontul sistemului la 14 px și interlinie 1,5. Păstrează diacriticele. Iconițe liniare, butoane rotunjite la 8 px, distanțe în multipli de 4 px.
- O acțiune principală vizibilă. Fiecare fișă arată responsabilul, starea exprimată în cuvinte și următoarea întâlnire. Deschide pagina la clic. Editare directă, detalii la cerere, Escape pentru închidere și revenire la elementul activ. Oferă alternativă la tragere și anulare pentru modificări distructive.
- Exemplu de extensie pentru Retreat. Scrii un obiectiv, atribui o sarcină și pui întâlnirea în calendar din aceeași pagină. Calendarul și lista de sarcini afișează referințe la aceleași înregistrări.

## Paletă
| Rol | Zi | Noapte |
|---|---|---|
| Suprafață | #ffffff | #151b29 |
| Text | #20283c | #e7ebf7 |
| Text secundar | #667188 | #a6b2cd |
| Accent | #4855ba | #aab8ff |
| Separator | #e6e9f1 | #303b50 |
| Confirmare | #127962 | #73d9ba |

Automat urmează sistemul inclusiv la schimbări în timp real. Memorează alegerea pe dispozitiv. În tema Noapte schimbă cerul și lumina ilustrației. Păstrează pozițiile, selecția, textul nesalvat și scrollul. Exportul PDF folosește hârtie albă. Testează contrastul textului, focusul și stările de eroare.

## Integrare în aplicația reală
Verifică numele curente din planning.html și src/plan.js înainte de a lega acțiunile.
- Departamente. Folosește deskDep, saveDepartment și deptPage pentru lider, membri, roluri, obiective, sarcini și întâlniri. O sarcină încheiată actualizează progresul și lista comună.
- Ucenicie. Verifică startPath, savePath, pathStep, pathEnd și pathInfo. Leagă mentorul de persoană prin ID. Urmărește pași conveniți și data întâlnirii. Exclude notițele confidențiale din căutarea comună, calendarul public, notificări și PDF. Verifică permisiunile pe server, inclusiv pentru acces prin link direct.
- Grupe de casă. Verifică renderGroups, saveGroup și groupMeet. Păstrează lista de membri aferentă fiecărei întâlniri și distinge prezența neînregistrată de zero prezenți. Editarea aceleiași întâlniri actualizează înregistrarea. Limitează adresele și prezențele individuale la rolurile autorizate.
- Datele din demo sunt exemple locale. În produs folosește identificatori stabili, API-ul existent, autorizarea pe biserică și rol și mecanismul de sincronizare. Nu copia datele de probă și nu deduce identitatea după nume.

## Verificări pentru fiecare funcție viitoare
Compară la 1280×800 și 1440×900 în ambele teme. Verifică stare goală, nume lungi, listă mare, eroare la salvare, acces restricționat, navigare cu tastatura și redeschidere după salvare. Testează două persoane cu același nume, două întâlniri în aceeași zi și actualizări simultane. Verifică separat regresiile în calendar, programul slujbei, invitații și tipărire. Păstrează telefonul, proiecția și controalele live neschimbate.

## Cum e pus în Reverb (23 dec. 2026, aspect aprobat de proprietar; publicat în 2026.12.23.1)
Ghidul de mai sus e cel primit de la proprietar (pachetul „Reverb-PC-Design”). Aici e ce s-a construit după el și unde.

| Din ghid | În Reverb | Fișiere |
|---|---|---|
| Tema comună, zi și noapte | aspectul „atelier” (`html.at`); paleta de noapte e cea din tabelul de mai sus | `public/atelier.css` (blocul `html.at:not(.light)`) |
| „Automat urmează sistemul”, alegerea ținută pe dispozitiv | „Automat / Zi / Noapte / Ca înainte” în bara de sus; zi ↔ noapte nu mai reîncarcă pagina (rămân locul, textul și scrollul) | `rvLook()` din capul `planning.html`, `#lookSel`, `html.at.at-swap` |
| Cerul și lumina ilustrației se schimbă noaptea | același peisaj, cu cer de noapte, lună și stele | `landscape()` din `public/atelier.js` (`.sky-a`, `.sky-b`, `.fog`, `.sun`, `.hills`, `.stars`) |
| Departamente | meniul „Comunitate → Departamente”: fișe, apoi pagina departamentului | `public/comunitate.js` (`depHub`, `depPage`), `deptCards` / `deptTasks` din `public/comunitate-core.js`, `deptPage` din `plan.js` |
| Ucenicie | „Comunitate → Ucenicie”: parcursurile (omul nou, mentorul, pașii) | `uceHub`, `ucePage`, `pathCards`; operațiile `startPath`, `savePath`, `pathStep`, `pathEnd` |
| Grupe de casă | „Comunitate → <cuvântul bisericii pentru grupuri>”: fișe, apoi pagina grupului cu prezențele | `grpHub`, `grpPage`, `groupCards`; `saveGroup`, `groupMeet` |
| Inspector în dreapta, 285–350 px | coloana din dreapta a fiecărei pagini (progres, lider, oameni, luna, ce urmează) | `.co-inspect` |
| (cerut de proprietar după ghid, 23 dec.) Programarea anului, ca în tabelul bisericii | „Închinare → Anul pe o pagină”: antet cu peisaj, unelte pe un rând, grilă cu o coloană pe duminică; nepublicat până la „da” | `public/anul.js`, `public/anul-core.js`, secțiunea 10 din `public/atelier.css`; `yearCell`, `yearRows` în `plan.js` |

Reguli ținute la construcție:
- Paginile doar desenează. Fiecare apăsare trimite o operație care exista deja și deschide fereastra care exista deja (`editDept`, `pathDialog`, `editGroup`, `meetGroup`, `taskDialog`, `editGoal`). Nimic nu se ține de două ori.
- Niciun nume și nicio dată de probă în cod: numele vin din plan, după ID.
- Există doar în aspectul ales de proprietar, pe calculator. „Ca înainte” și telefonul păstrează ecranul „Echipe” neschimbat.
- Cât scrie cineva într-un câmp al paginii, pagina nu se redesenează sub el (ca `pdTyping`).
- Nota liderului dintr-un parcurs apare doar pe pagina parcursului și nu se tipărește.

Diferențe față de prototip, spuse deschis:
- Pagina unui departament nu e un document liber cu rânduri de orice fel (B, I, H₂, Idee, Feedback): rândurile ei sunt înregistrările adevărate ale departamentului (scop, întâlniri, sarcini, programe, obiective, decizii). Rânduri libere ar cere date noi în plan.
- Un parcurs de ucenicie nu are încă „următoarea întâlnire” cu dată: în Reverb parcursul ține pașii, mentorul și nota. Fișa arată de când a început sau de câte zile stă pe loc.
- O prezență ține cine a venit, nu și câți erau în grup în ziua aceea: de aceea scrie „5 prezenți”, nu „5 din 6”.
- Paginile de lucru (`pagini.html`) nu au încă temă de noapte.
- Verificat pe hub de probă cu date inventate, la 1440×900 și 1280×800, zi și noapte. Neverificat pe Windows și pe datele bisericii.

