# Scriptul pentru Claude Code: pașii în ordine

Fă-i de sus în jos, în ritmul tău. Un pas = o sesiune. Bifează-i aici când sunt gata.
Pentru prezentarea de joi contează pașii 1–9; dacă nu ajungi la toți, sari peste ce nu e gata și arată ce merge.

**Cum îl folosești:** deschizi Terminal în folderul `betleem`, scrii `claude`, apoi lipești promptul sesiunii, cu
textul dintre ghilimele. O sesiune = un pas. La final, Claude Code testează, publică actualizarea și îți scrie ce
s-a schimbat („Înainte / Acum”). Repornești Betleem pe Mac și verifici.

Dacă ceva nu merge, scrie-i simplu ce ai văzut sau trage poza în Terminal. Dacă o sesiune s-a lungit mult, închide
cu `/exit` și începe una nouă cu același prompt: el citește STARE.md și știe unde a rămas.

**Ritmul:** cu Pro îți ajung, de obicei, una-două sesiuni pe zi; cu Max, mai multe. Dacă îți atinge limita, se
reîncarcă după câteva ore. 

---

## La începutul fiecărei sesiuni (îl adaugă singur prin CLAUDE.md, dar e bine de știut)
> „Citește CLAUDE.md, docs/STARE.md, docs/PLAN.md și docs/SCHIMBARI.md. Respectă regula de aur.”

## Când pornești sau reiei o conversație Claude Code (copiază-l așa)
> „Fă `git pull --rebase` pe master. Citește CLAUDE.md, docs/CUM-ADAUGI-FUNCTII.md, docs/STARE.md și primele intrări din
> docs/SCHIMBARI.md (3–4 decembrie): altă conversație a adăugat multe funcții și nu vreau să le dublezi sau să le strici.
> De acum, orice funcție nouă o faci după docs/CUM-ADAUGI-FUNCTII.md: fiecare comandă în zona ei, logica în song.ts sau
> într-un modul mic cu test, capturi înainte / după la tot ce mută ceva pe ecran, și îmi scrii «Înainte / Acum».
> Spune-mi în 5 rânduri ce ai înțeles că s-a schimbat, apoi aștepți cererea mea.”

## La sfârșitul fiecărei sesiuni
> „Gata? Rulează testele, verifică ecranul cu o captură, publică actualizarea, fă commit și push, actualizează
> STARE.md, PLAN.md și SCHIMBARI.md. Spune-mi în română, pe scurt, ce s-a schimbat și unde găsesc.”

---

## ☐ 1 · Pregătire pentru Peștera (înainte de duminică, fără funcții noi)
> „Mâine folosesc aplicația pentru prima dată la o slujbă reală, la biserica din Peștera (biserică mică de sat).
> NU adăuga funcții noi. Fă doar asta:
> 1) rulează testele și spune-mi dacă e totul verde;
> 2) verifică ce versiune am în Documents/Betleem/update/hub și dacă e ultima publicată;
> 3) fă-mi o listă scurtă de verificare pentru duminică dimineață: proiector, ecran de scenă, program, Ecran gol,
>    timer, telefoane, ce fac dacă se blochează ceva (repornire, unde e programul salvat);
> 4) spune-mi cum pregătesc programul de la Peștera ca o biserică separată în aplicație.
> Nu schimba codul decât dacă găsești o eroare care ar strica duminica. Dacă găsești una, repar-o și publică.”

**După slujbă:** notează pe telefon tot ce s-a încurcat. Cu asta începi pasul 2.

---

## ☐ 2 · Ce n-a mers la Peștera
> „Am folosit aplicația la Peștera. Iată ce n-a mers: <lista ta>. Repară pe rând, începând cu ce ar strica o
> duminică. Respectă regula de aur.”

## ☑ 3 · Harta cântării și AI-ul pe ghidul vorbit (FĂCUT 22 nov; vezi docs/STARE.md)
> „Pasul 1a din docs/PLAN.md. Ce vreau, cap-coadă:
> - Fiecare cântare are o hartă salvată în bibliotecă (tempo, ton, măsură, secțiunile cu timpul lor). Versurile,
>   track-urile și comenzile vocale folosesc aceeași hartă. Unește cu ce există: cues, mark, beatOffset, bpm,
>   structura (arrangement). Nu face un al doilea sistem.
> - Repară descărcarea Whisper din aplicația desktop (la mine stătea la 0%). Arată progresul real și o eroare clară
>   dacă nu merge.
> - «Secțiunile din track-ul de cue» găsește singur track-ul vorbit (după nume ȘI ascultând care track are vorbire),
>   înțelege Verse, Chorus, Bridge, Pre-chorus, Tag, Outro, Intro, Instrumental, plus în română Strofa, Refren, Punte.
>   Pune marcajul la începutul secțiunii (anunțul vine de obicei cu o măsură înainte) și leagă fiecare secțiune de
>   slide-ul ei.
> - Marcajele se văd pe track cu nume și culoare. Le pot muta trăgând, redenumi și șterge cu clic dreapta.
> - Unește „Învață cue-urile” (manual) și varianta AI într-un singur buton «Secțiuni», cu două opțiuni: AI ascultă,
>   sau eu apăs.
> Testează pe track-ul de cue din «Domnul Miracolelor» din Documents/Betleem (caută-l). Spune-mi Înainte / Acum.”

## ☑ 4 · Cântări fără track: click, pad și ghid (FĂCUT 22 nov; vezi docs/STARE.md)
Înainte de acest pas: pune arhiva cu vocile de ghid în `Documents/Betleem/ghid-voci.zip`.
> „Pasul 1b din docs/PLAN.md. Arhiva cu vocile de ghid e în Documents/Betleem/ghid-voci.zip. Dezarhiveaz-o în
> Documents/Betleem/ghid (NU în repo: e licențiată și rămâne locală) și leagă fiecare fișier de numele secțiunii lui.
> - Pentru o cântare fără track-uri, MD&TRACK face singur «track-ul virtual»: click + pad în tonul cântării + ghidul
>   vorbit cu o măsură înainte de fiecare secțiune, după harta cântării. Nu salvează audio, doar harta.
> - Construiesc harta live: pornesc click-ul cu BPM-ul cântării, iar în timp ce cântăm apăs 1, 2, 3… și se pune
>   secțiunea la măsura curentă. Maparea tastelor se poate schimba în Setări, fără conflict cu Cmd+1/2/3 și cu restul
>   scurtăturilor (verifică harta de taste existentă).
> - Clic dreapta pe linia de timp → «Pune aici…» cu lista secțiunilor.
> - Ghidul are fader propriu în mixer și rutare proprie (de obicei doar în căștile trupei).
> Spune-mi Înainte / Acum.”

## ☑ 5 · Export PDF și QR pentru program (FĂCUT în 2026.11.21.11)
> „Din Pasul 4 din docs/PLAN.md, doar exportul PDF și QR-ul:
> - În Planificare, la fiecare serviciu, un buton «📄 PDF»: programul aranjat frumos (biserica, data, ora, fiecare
>   moment cu minutele și ora la care începe, cântările cu tonul, cine conduce, invitații), cu logo-ul și culorile
>   bisericii. Opțional: la final, cântările cu acorduri, pentru muzicieni. Fără numere de telefon.
> - Un QR de pus la birou, care deschide mereu programul următor al bisericii (pagină doar de citit, fără PIN, fără
>   date personale). Deocamdată merge pe Wi-Fi-ul bisericii; din afară, abia după Pasul 3. Scrie asta lângă QR.
> - Combină cu ce există: pagina de telefon (live.html) și QR-ul de la 📱. Nu face o a treia pagină dacă una din ele
>   poate fi extinsă.
> Spune-mi Înainte / Acum.”

## ☑ 6 · Întâlnirea de marți: agendă, sarcini, remindere (FĂCUT în 2026.11.22.1)
> „Pasul 5 din docs/PLAN.md, prima parte. În Planificare, o zonă nouă «Lideri», separată de duminică:
> - Întâlniri (ex. «Marți, echipa de lideri»): agendă pe puncte, văzută de toți din timp; notițe în timpul întâlnirii.
> - Sarcini: ce, cine, până când, stare (de făcut / făcut). Din agendă transformi un punct în sarcină dintr-un clic.
> - Remindere: în aplicație (insignă cu numărul) și «📅 Pune în calendar» (fișier .ics pentru Apple, Google, Outlook).
> - Asistentul: «pune pe agenda de marți …», «ce sarcini am săptămâna asta», «dă-i lui X sarcina …».
> - Drepturi: doar liderii văd zona. Folosește PIN-ul de lider până la conturile din Pasul 3 și scrie asta în STARE.md.
> Refolosește lista de oameni din Echipe; nu face o a doua listă de oameni. Spune-mi Înainte / Acum.”

## ☑ 7 · Departamente, roluri și voluntari (FĂCUT în 2026.11.22.1)
> „Pasul 4 din docs/PLAN.md, partea cu oamenii, pe rețeaua bisericii (din afară abia după Pasul 3):
> - Departamente (închinare, ospitalitate, media, copii… fiecare biserică își face lista ei) și roluri în fiecare.
> - Programarea pe duminici: în grila lunară existentă alegi omul pentru fiecare rol. Extinde grila, nu face alta.
> - Fiecare voluntar are un link personal (QR) care deschide pagina lui: când e programat și la ce rol, butoanele
>   Confirm / Nu pot, datele blocate, limita «maxim N duminici pe lună». Fără parolă; linkul se poate anula.
> - Cine a blocat data sau și-a atins limita nu poate fi programat (apare gri, cu motivul).
> - Mesaj gata de trimis pe WhatsApp pentru fiecare om programat (liderul apasă trimite); numerele nu apar nicăieri
>   altundeva.
> - Planificat pentru până la 100 de oameni.
> Spune-mi Înainte / Acum.”

## ☑ 8 · Modul Predicator (FĂCUT în 2026.11.21.11)
> „Din Pasul 6 din docs/PLAN.md, modul Predicator:
> - Un QR (în 📱 Telefoane) care deschide pe telefon sau tabletă: slide-ul de acum și următorul, butoane mari ◀ ▶,
>   notițele predicii, timpul rămas din timerul slujbei.
> - Poate mișca doar slide-urile momentului «Predică» din programul curent. Regia vede că predicatorul are controlul și
>   îl poate prelua dintr-un clic.
> - Pe rețeaua bisericii, fără instalare, cu PIN de predicator separat.
> - Combină cu pagina de telefon existentă (live.html) dacă se poate, ca mod nou al ei.
> Spune-mi Înainte / Acum.”

## ☑ 9 · Repetiția prezentării pentru echipă (FĂCUT 22 nov; vezi docs/PREZENTARE.md)
> „Prezint aplicația echipei. Fă-mi un scenariu de demonstrație de 15 minute care arată tot ce merge sigur:
> Planificare cu asistentul (vorbesc și face programul), PDF și QR, Lideri, voluntari, Proiectez, MD&TRACK cu
> secțiuni, telefoane și predicator. Pentru fiecare pas: ce apăs și ce spun. Treci prin el pe aplicația pornită local
> și repară orice se strică pe drum. Fără funcții noi.”

---

## După prezentare
### ☑ 10 · (FĂCUT 22 nov) **Lumini pentru colinde** (Pasul 2):
   > „Pasul 2 din docs/PLAN.md. Dimmer-ul e Eurolite <model>; în manual scrie că primește MIDI <...>.”
### ☑ 11 · (FĂCUT în 2026.11.22.2, partea de cod; rămân pașii tăi din docs/SECURITATE.md: Tailscale + NAS) **Securitate și server** (Pasul 3), obligatoriu înainte de orice acces din afară:
    > „Pasul 3 din docs/PLAN.md. Întâi planul de securitate pe hârtie, arată-mi-l, abia apoi codul.
    > NAS-ul e <model>, Mac mini-ul are <X> GB.”
### ☑ 11b · (FĂCUT 22 nov) **Aplicația pe telefon, de oriunde** (după 11, cerută de proprietar)
    > „Fă Betleem utilizabil complet de pe telefon, ca aplicație pusă pe ecranul principal (PWA, cu iconiță și
    > manifest), prin serverul bisericii din Pasul 11, ca să meargă și fără calculator lângă mine:
    > Planificare completă pe telefon (servicii, program, echipe, Lideri), Proiectez pe telefon (desfășurătorul de
    > duminică și schimbarea slide-urilor, cu PIN de operator) și MD&TRACK pe telefon (structura cântării și
    > secțiunile pe track-uri). Extinde paginile existente (planning.html, live.html), nu face o aplicație nouă.
    > Respectă regula de aur.”

### ☑ 12 · (FĂCUT 22 nov) **Pastorul își încarcă prezentarea singur** (Pasul 4):
    > „Pasul 4, pastorul își încarcă singur prezentarea din Planificare și o vede în biblioteca duminicii.”
### ☑ 13 · (FĂCUT 22 nov) **Asistentul programează voluntarii** (Pasul 4):
    > „Pasul 4, programarea automată de către asistent, cu blocări, limite și împărțire corectă.”
### ☑ 14 · (FĂCUT 22 nov) **Mesajele păstorului și mulțumirile** (Pasul 4):
    > „Pasul 4, mesajele păstorului: verset, încurajare, mulțumiri automate pentru cei care au slujit.”
### ☑ 15 · (FĂCUT 22 nov) **Pad-uri de calitate și folderul unic de track-uri** (Pasul 1c):
    > „Pasul 1c din docs/PLAN.md; pad-urile sunt în <folder>.”
### ☑ 16 · (FĂCUT 22 nov) **Îmbinări de secțiuni între cântări** (Pasul 1d):
    > „Pasul 1d din docs/PLAN.md.”
### ☑ 17 · (FĂCUT 22 nov) **Obiective și graficul „oameni versus programe”, apoi jurnalul** (Pasul 5):
    > „Pasul 5, obiectivele și graficul lunar oameni versus programe.” Apoi: „Pasul 5, jurnalul zilnic.”
### ☑ 18 · (FĂCUT 22 nov) **Proiecție peste ProPresenter** (Pasul 6):
    > „Pasul 6, studiul ProPresenter, fără cod.” Apoi câte un prompt pe fiecare funcție din listă.
### ☑ 19 · (FĂCUT 22 nov) **Poze pe NAS cu Immich** (Pasul 7):
    > „Pasul 7 din docs/PLAN.md.”
### ☑ 20 · (FĂCUT 22 nov) **River: miez și personalizare** (Pasul 8):
    > „Pasul 8 din docs/PLAN.md. Întâi arhitectura pe hârtie.”

---

# 🚀 Planificare Next Level: scriptul pe sesiuni (scris pe 16 decembrie 2026)

O sesiune = un prompt. Lipești textul dintre ghilimele în Claude Code, în folderul `betleem`. Fă-le în ordine; fiecare
se publică separat și vine oprită. Până pe 20 decembrie (concertul) nu porni nimic din ele pe Mac mini la biserică.

**Linia pe care o pui la începutul fiecărui prompt** (ca să nu o repeți de mână, e scrisă o dată aici):

> Citește CLAUDE.md, docs/STARE.md și secțiunea „🚀 Planificare Next Level” din docs/PLAN.md. Respectă regula liderului
> (asistentul recomandă, liderul alege) și principiul bisericii (uneltele sunt șabloane pe care fiecare biserică le
> schimbă). Nu atinge Proiecția, MD & Track și Luminile. Caută întâi ce există (grep) și extinde, nu dubla. Scrie teste,
> verifică ecranul cu o captură pe laptop și pe telefon (390 px), actualizează STARE, PLAN și SCHIMBARI, adaugă rândul în
> public/manual.js, apoi publică și spune-mi „Înainte / Acum”, ce ai verificat și ce nu.

**De unde ne inspirăm (16 dec.):** Reverb e sub MIT. Din proiecte MIT (ChurchApps B1Admin și Api, ChurchCRM) se poate prelua
cod și modele de date, cu numele autorilor păstrat în fișier și într-un rând în README. Din proiecte GPL (FreeShow, Jethro) se
iau doar idei și formate, niciodată cod. Arhitectura lor (server + bază de date clasică) nu se preia: Reverb merge fără
internet, pe calculatorul bisericii. De verificat separat: WorshipCommons (cântări libere, pentru biblioteca de pornire) și
json-bible (format de Biblie).

### ☑ N0 · Regula liderului în cod (FĂCUT 16 dec., 2026.12.16.1)
### ☑ N1 · Aceleași reguli pe telefon și pe calculator (FĂCUT 16 dec.; rămâne proba de mai jos)

### ☐ N1p · Proba etapei 1, pe telefon adevărat
„Etapa 1 din Planificare Next Level e publicată dar neprobată. Ajută-mă s-o probez: fă un program de probă cu un moment care
are lumină, act, o indicație pentru Copii și text propriu pe un slide. Spune-mi exact ce să schimb la el din Reverb online, de
pe telefon, apoi verifică pe calculator (prin adu sau citind library.json) că momentul și-a păstrat lumina, actul, indicația
și textul. Scrie rezultatul în STARE.”

### ◐ N2 · Operații verificate de server și roluri unificate (16 dec.: logica, testele, funcția `reverb-plan` PUSĂ pe Supabase; pornită doar pe telefonul cu `?planFn=1`)
Regula `mayDo` și `alignBase` sunt deja în `src/plan.js` (testate în `test/maydo.test.js`), dar nelegate.
„Etapa 2. Construiește funcția Supabase `reverb-plan`: primește { church_id, ops } de la un om logat, îi citește rolul din
`members` (coordinator / leader cu `leads` / member; `reverb_admins` = coordonator), aliniază documentul cu `alignBase`
(departamentele din tabelul `departments`, oamenii din `invites`), verifică fiecare operație cu `mayDo`, o aplică cu
`applyPlanOp`, salvează cu verificare de versiune (3 încercări) și scrie în `plan_ops`. Logica stă într-un fișier curat,
copiat în `supabase/functions/_shared/`, cu test că e aceeași copie și teste cu o bază de date falsă: lider care își schimbă
departamentul (merge), lider care schimbă alt departament (refuzat, cu motivul), voluntar (refuzat), două salvări simultane
(niciuna pierdută). În Reverb online, `change()` folosește funcția doar dacă `rv.planFn` e pornit; altfel drumul vechi
rămâne neschimbat. Pe calculatorul bisericii, PIN-ul de lider = coordonator. NU strânge încă regulile RLS de pe `plans`:
asta e o sesiune separată, după ce probez pe telefon. Arată-mi migrarea și funcția înainte să le pui pe Supabase.”

### ☐ N2b · Pornirea drumului nou
(17 dec.: ciorna migrării și proba ei sunt în `supabase/ciorne/`, NEAPLICATE; așteaptă proba pe telefon, reverb-plan pus din nou după concert și „da”-ul proprietarului.)
„Am probat `rv.planFn` pe telefon și merge. Fă-l implicit pentru toți, apoi scrie migrarea care lasă `plans` să fie scris
direct doar de coordonatori și de calculatorul bisericii (reverb-hub); liderii scriu doar prin `reverb-plan`. Testează cu
`supabase/tests` că un lider nu mai poate rescrie documentul întreg. Păstrează o cale de întoarcere scrisă în SCHIMBARI.”

### ◐ N3 · Jurnalul de acțiuni (FĂCUT local 16 dec.; rămân pașii din Reverb online și de pe linkul personal)
„Etapa 3. Fiecare operație pe plan lasă o urmă: când, cine (om, asistent, numele automatizării), ce și de ce. Online există
`plan_ops`; local adaugă o listă cu capăt în planul bisericii (ultimele 2.000). Arată „Istoric” pe fiecare serviciu și un
istoric general în Lideri, cu „Anulează” unde se poate. Locurile puse de „Completează echipa” sau acceptate dintr-o propunere
a asistentului spun asta în istoric. Fără date personale în plus față de nume.”

### ☑ N3b · Profilul bisericii și șabloanele (FĂCUT 16 dec.: „Cum lucrăm noi”, șabloane din notițele ProLider, export / import; B1 și ChurchCRM sunt MIT)
„Etapa 3b. Înainte de cod, uită-te pe GitHub cum modelează ChurchApps B1 (B1Admin, Api) și ChurchCRM grupurile, rolurile și setările bisericii, verifică-le licența (MIT) și spune-mi în trei rânduri ce preiei și ce nu. Pagina „Cum lucrăm noi” în Planificare: viziune, misiune, valori (pornește de la ce are planul anului), stilul de
conducere (pastor cu comitet / echipă de lideri / departamente autonome: de aici vine cine aprobă ce), numele rolurilor,
etapele uceniciei (câte și cum se numesc) și modulele pornite. Plus o bibliotecă de șabloane pe care biserica le copiază și
le schimbă: plan de lucrare (rubricile de pornire: viziune, misiune, strategie, valori, scop, metode, activități, evaluare),
agendă de întâlnire, fișă de evaluare, parcurs de integrare. Nimic din cod nu are voie să presupună o anumită structură:
etapele următoare citesc rubricile de aici. Șabloanele se pot exporta și importa între biserici. Dacă am pus fișierele
atelierelor ProLider în `docs/prolider/`, potrivește șabloanele de pornire după ele; altfel lasă-le generale și spune-mi.”

### ☑ N4 · Spațiul departamentului și sarcinile complete (4a FĂCUT 16 dec.; 4b FĂCUT 17 dec.: pagina departamentului și fișierele la sarcini; publicat în 2026.12.17.4)
„Etapa 4. Pornește de la ce ai văzut în B1 și ChurchCRM la grupuri, membri și prezență (doar din cod MIT, cu autorii menționați). Extinde `saveDepartment` (scop, lider, responsabili, subechipe, roluri scrise, proceduri) și `saveTask`
(departament, echipă, repetare, „am preluat”, comentarii, fișiere, istoric). Un singur sistem de sarcini: cel existent.
Fiecare lider intră direct în departamentul lui și vede ce are de făcut. Permisiunile prin `mayDo`: liderul doar
departamentul lui, responsabilul doar echipa lui, voluntarul doar sarcinile lui. Datele vechi rămân valabile fără migrare.”

### ◐ N5 · Întâlniri cu decizii și proces-verbal (5a FĂCUT 16 dec.; rămâne formularea prin asistent)
„Etapa 5. Extinde `saveMeeting`: departament, participanți, decizii, sarcini rezultate cu responsabil și termen, deciziile
rămase deschise reluate singure în agenda întâlnirii următoare. Procesul-verbal se așază din ce a scris liderul (agenda,
bifele, deciziile, sarcinile); e o așezare în pagină, nu text inventat. Asistentul îl poate formula mai curgător doar la
cerere, iar liderul îl citește înainte să-l trimită. PDF și mesaj gata pentru WhatsApp.”

### ◐ N6 · Obiective pe departament, planul de lucrare, SWOT și SMART (6a FĂCUT 16 dec., nepublicat: masa de lucru din Lideri)

**Ce există deja (nu reface, extinde):** în Planificare → Lideri, mijlocul are filele Viziune · Obiective SMART · SWOT · Flux de
lucru · Grafice și de făcut (`renderVision`, `deskGoals`, `deskSwot`, `deskFlow`, `deskCharts` în planning.html; regulile în
`public/analyze-core.js`; `saveSwot`, `owner` și `due` pe obiectiv în `src/plan.js`; test `test/analyze.test.js`).

### ☐ N6b · Masa de lucru a liderilor: ce a cerut proprietarul pe 16 dec.

```
Citește CLAUDE.md, docs/STARE.md, docs/PLAN.md (etapa 6) și caută în planning.html „deskTab”. Proprietarul vrea ca zona
Lideri din Planificare să fie o interfață de lucru (workflow), nu liste: obiective, grafice, de făcut, notițe la întâlnire,
obiective trecute prin SMART și SWOT, legătură cu calendarul Apple sau Google. Masa de lucru există (6a). Extinde-o, în ordine,
câte un pas, cu „Înainte / Acum” și fără să publici înainte de concertul din 20 dec.:

1. [FĂCUT 16 dec.] Notițele la întâlnire, ca filă în masa de lucru: întâlnirea aleasă din stânga se deschide ca filă „Întâlnire” lângă celelalte
   (agenda, notițe, decizii, sarcini născute din întâlnire), nu în locul lor. Folosește ce a făcut etapa 5a (saveMeeting cu
   decizii, procesul-verbal); nu face un al doilea editor.
2. [FĂCUT 16 dec.] Lista din dreapta („Sarcini”) și fila „Flux de lucru” arată aceleași sarcini în două feluri. Unește-le: un comutator
   Listă / Coloane în același loc, cu filtrele de azi; titlurile să nu mai fie tăiate; codul ACT mic, nu în titlu.
3. [FĂCUT 16 dec.] Obiective pe departament: un obiectiv poate ține de un departament (din etapa 4a); filtru pe departament în Obiective · SMART
   și în Grafice; liderul de departament vede și schimbă doar ale lui (mayDo).
4. [FĂCUT 16 dec.: `goal.work`, `workRubrics`, 📋 Plan de lucrare] Rubricile ProLider ale planului de lucrare pe obiectiv sau departament: scop, metode, activități, evaluare (viziunea, misiunea,
   valorile vin din planul anului). Șablon pe care biserica îl poate schimba (etapa 3b).
5. [HUB FĂCUT 16 dec.; `reverb-cal` scrisă și arătată proprietarului, care a hotărât: se pune pe Supabase DUPĂ concertul din 20 dec., odată cu publicarea hubului; atunci și linkul online în pagina personală, plus întâlnirile și sarcinile în planul online] Calendar Apple / Google: un abonament .ics (webcal) cu serviciile, întâlnirile și sarcinile cu termen, ca să se țină singur la
   zi. Pe hub merge doar în rețeaua bisericii; de acasă trebuie o funcție în Reverb online, cu un link secret pe om, care se poate
   anula. Linkul e o cheie: nu-l tipări, nu-l pune în loguri. Fără nume de oameni în titluri dacă proprietarul nu a spus da.
6. [FĂCUT 16 dec.] Propunerile asistentului pentru SWOT (regula liderului): asistentul propune rânduri din `planBrief`, fiecare intră doar cu ＋.
7. [FĂCUT 16 dec.: sarcini pe luni + `goal.hist`] Graficele: evoluția în timp (obiective cu țintă, sarcini închise pe luni), nu doar starea de azi. Fără scoruri pe oameni.
8. Pe telefon (Reverb online, pagina „Azi”): aceleași obiective și „de făcut”, cu `saveSwot` repus în funcția `reverb-plan`.

După fiecare pas: test, captură de ecran privită, docs/STARE.md, docs/PLAN.md, docs/SCHIMBARI.md, public/manual.js.
```

### ☑ N6 (restul) · Obiective pe departament, planul de lucrare (FĂCUT 17 dec.: pași ca sarcini, drumul uceniciei, echipa de conducere; stash-ul vechi nu mai trebuie, masa de lucru l-a înlocuit)
„Etapa 6. Obiectivele primesc departament, trimestru, responsabil, termen, resurse și pași care devin sarcini (fără să scriu
de două ori). Planul de lucrare al departamentului folosește șablonul din profilul bisericii. Adaugă „scop sau program?” la
activități, traseul uceniciei (ce etapă nu are nimic planificat) și echipa de conducere (cine poartă rolul, cine îl poate
înlocui, pe cine formează). Termină analiza SWOT și SMART începută: e în `git stash` („WIP analiza SWOT+SMART”); cifrele vin
doar din date, asistentul doar propune formulări pe care liderul le acceptă una câte una.”

### ☑ N8 · Sesiunea de lucru (retreat, evaluare, revedere, bilanț): ce a cerut proprietarul pe 16 dec.
„Zona de feedback de la retreat: pleci cu analizele și graficele, vezi exact ce se întâmplă, apoi încotro mergi, ce rezolvi, care
sunt problemele și ce e urgent. Simplu, dar flexibil: să scriem ca în Word, să adăugăm atașamente și să le integrăm în viziune.”
Cercetarea și propunerea: `docs/CERCETARE-PLANIFICARE.md`.
- [FĂCUT 16 dec., publicat în 2026.12.16.5] **1. Unde suntem:** sesiunile (fel, dată, ținută), notițele ca document, atașamentele, cifrele perioadei
  adunate singure, cele patru întrebări, termometrul fără nume.
- [FĂCUT 16 dec., publicat în 2026.12.16.5] **2. Ce înseamnă:** SWOT-ul sesiunii, păstrat cu data lui și comparat cu cel trecut; propunerile asistentului; calitatea cea mai
  slabă și rândurile slabe din SWOT drept candidate la priorități.
- [FĂCUT 16 dec., publicat în 2026.12.16.6] **3. Încotro:** orizonturile (viziunea, 3–4 accente pe 3 ani, un obiectiv principal al anului, cel mult 3 priorități pe 90 de zile),
  SMART pe loc, măsura de rezultat și măsura săptămânală, legătura cu etapa uceniciei.
- [FĂCUT 16 dec., publicat în 2026.12.16.6] **4. Ce rezolvăm acum:** lista de probleme și urgențe în ordinea importanței; fiecare se închide cu hotărâre, sarcină (cine,
  până când; `task.session`) sau „nu acum”. Ce e urgent în 30 de zile apare separat.
- [FĂCUT 17 dec., publicat în 2026.12.17.1] **5. După sesiune:** revederea la 90 de zile în calendar, punctul „Scorul priorităților” la întâlnirea liderilor, panoul
  asistentului „Ce văd”, rânduri trase din notițe în SWOT, în priorități sau în probleme.

### ☑ N7 · Telefonul: bară jos și pagina „Azi” (7a FĂCUT 16 dec.: zona Azi pentru lideri, Oameni mutat în ea, starea salvării; 7b FĂCUT 17 dec.: scrierea sigură, coada fără internet, intrarea directă pe departament. Alegerea proprietarului: bara rămâne Planificare · Proiecție · Muzică · Azi)
„Etapa 7. În Reverb online, interfață de telefon cu bară jos: Azi · Program · Echipă · Sarcini · Mai mult. „Azi” arată cel
mult șapte lucruri care cer atenție săptămâna aceasta, fiecare cu o singură acțiune; dacă nu e nimic, spune asta. Liderul de
departament intră direct în departamentul lui. Stări vizibile: salvat, se trimite, nesincronizat (cu „încearcă din nou”),
fără internet; ce nu s-a trimis rămâne pe telefon până pleacă. Fără tabele de calculator micșorate și fără derulare pe
orizontală. Sarcinile, întâlnirile și obiectivele urcă online doar dacă am răspuns „da” la întrebarea din PLAN.”

### ☑ N8 · Avertizările într-o singură listă (FĂCUTĂ 16 dec.: 8a lista, 8b ora de final și telefonul, 8c butoanele de rezolvare)
„Etapa 8. O funcție curată care adună constatările: `serviceWarnings`, `noBreak`, `urgency`, `timeLevel` (azi nefolosită),
plus trei noi: post gol trei săptămâni la rând, program mai lung decât ora, om care a refuzat de trei ori la rând. Aceeași
formă peste tot: ce s-a întâmplat, de ce contează, butonul care o rezolvă. Se văd pe serviciu și în „Azi”.”

### ☑ N9 · Resurse, apoi formare și integrare (9a FĂCUT 16 dec.: materialele pe departament, date și bifate; 9b FĂCUT 17 dec.: parcursul de integrare din șablon, 🌱 în Echipe; publicat în 2026.12.17.3)
„Etapa 9. Bibliotecă de resurse pe departament (documente, proceduri, tutoriale, video, liste de verificare), cu material dat
unui om și bifa „parcurs”. Apoi parcursul de integrare din șablonul bisericii: interes pentru un departament, etape, mentor,
materiale, listă de pregătire, confirmarea liderului. Liderul hotărăște când omul e integrat; Reverb doar ține evidența.”

### ◐ N10 · Evaluări și statistici (10a FĂCUT 16 dec.: statisticile din date în Lideri; fișa scrisă de lider așteaptă șablonul din 3b)
„Etapa 10. Fișa lunară și trimestrială a departamentului, din șablon: cifrele se completează din date (obiective atinse,
activități, oameni noi integrați, oameni în formare, posturi fără înlocuitor), restul îl scrie liderul. Statistici pe lună,
trimestru și an în Lideri. Niciun scor pe persoană, niciun clasament al oamenilor.”

### ☑ N11 · Lumini și MD pe telefon, în biserică (FĂCUT și publicat 17 dec. în 2026.12.17.9)
„Etapa 11. Pe telefon, doar pe Wi-Fi-ul bisericii: scenele de lumini ca butoane mari și controlul MD (piese, secțiuni, play,
click, pad, ghid, cât permite motorul). Nota de Blackout (126) rămâne blocată și aici. Nimic din afara bisericii.”

### ◐ N12 · Automatizări pornite de lider (FĂCUT 17 dec. pe hub: reminder, mulțumire, decizii → sarcini; vizitatorul nou făcut tot pe 17 dec.; rămâne doar reverb-notify)
„Etapa 12. Un ecran cu comutatoare, toate oprite din fabrică, fiecare cu o propoziție care spune ce face și când: reminder
pentru cei care n-au răspuns, mulțumire după eveniment, vizitator nou → sarcină la lideri, deciziile întâlnirii → sarcini.
Automatizările produc propuneri pe care liderul le aprobă; nimic nu pleacă singur către oameni. Rulează pe server prin
`reverb-notify` pentru ce e online și pe calculatorul bisericii pentru ce e local. O cheie unică împiedică trimiterea de
două ori. Totul apare în jurnalul de acțiuni.”

---

## 🏛 Zona bisericii: Planificarea refăcută pe domenii (17 dec. 2026)

Planul întreg e în [`docs/BISERICA.md`](BISERICA.md). Promptul de pornire:

```
Fă git pull. Citește CLAUDE.md, docs/STARE.md, docs/PLAN.md și apoi docs/BISERICA.md de la cap la coadă. Lucrează pașii B0,
B1, B2… în ordine, câte unul, cu regulile din CLAUDE.md. Începe cu B0 (inventarul, fără cod) și arată-mi tabelul înainte de B1.
Respectă cele patru reguli de așezare din document. Nu publica nimic din acest plan înainte de luni, 21 decembrie 2026:
construiește și testează, cu funcțiile noi oprite. La pașii care au o întrebare pentru mine, oprește-te și întreabă-mă.
```

## Aplicațiile de telefon: Android și iPhone (29 dec 2026)

```
Fă git pull. Citește CLAUDE.md, docs/STARE.md, docs/PLAN.md și apps/web/ (Reverb online, PWA). Răspunde în română.

SCOP: aplicația de telefon Reverb în Google Play și în App Store, din ACELAȘI cod ca Reverb online (apps/web).
Nu porni o a doua aplicație: un singur cod, cu Capacitor, într-un dosar nou apps/mobile care împachetează apps/web.
apps/web rămâne exact cum e pentru browser (app.reverbw.com); ce e doar pentru telefon se pornește numai când rulează
în aplicație (Capacitor.isNativePlatform()).

PAȘI (câte unul; după fiecare: teste verzi, captură, rândul „Înainte / Acum” în docs/SCHIMBARI.md, STARE și PLAN la zi):
M0. Inventar fără cod: ce face azi apps/web pe telefon (versuri, acorduri, telecomandă, planificare, invitați),
    ce vine de la server și ce merge fără internet. Arată-mi tabelul și oprește-te.
M1. apps/mobile cu Capacitor (iOS + Android), id „com.reverbw.app”, nume „Reverb”, iconul și ecranul de pornire din
    apps/web (icon-512.png, culorile din manifest). Fără framework-uri noi în apps/web.
M2. Funcții care țin de telefon (ca Apple să nu o respingă drept „doar un site”, regula 4.2):
    a) versurile și acordurile programului de duminică salvate pe telefon: merg și fără internet;
    b) scanarea codului QR din Reverb (camera) ca să intri în biserică / pe ecranul live;
    c) notificări push pentru voluntari (programare, schimbări de program), cu acord explicit;
    d) linkurile app.reverbw.com/… deschid aplicația (deep links / universal links).
M3. Confidențialitate (GDPR): pagina „Politica de confidențialitate” în română, ce date se folosesc, ștergerea contului
    din aplicație. Telefoanele voluntarilor nu se afișează nimănui. Fără date personale în loguri sau în teste.
M4. Pregătirea pentru magazine: capturi (telefon 6,7" și 5,5", tabletă), texte de prezentare în română și engleză,
    etichetele de date (Data safety / App Privacy), versiunea și numărul de build din package.json.
M5. Instrucțiuni pentru mine, pas cu pas: build Android (Android Studio, AAB semnat) și iOS (Xcode, Archive), urcarea în
    Play Console (probă închisă) și în App Store Connect (TestFlight).

REGULI:
- Cheile de semnare (keystore Android, certificatele Apple), parolele și tokenurile NU intră în git și nu le scrii în chat.
  Stau în ~/Documents/Betleem/chei-aplicatii/ (mode 0600). Comenzile care cer contul meu Apple sau Google le rulez eu:
  explică-mi-le, nu le rula tu.
- Nu publica în magazine și nu trimite nimic la Apple/Google: pregătești totul, eu apăs butoanele.
- Nu schimba serverul (apps/local-hub) decât dacă un pas chiar o cere; atunci spune-mi întâi.
- La pașii cu o întrebare pentru mine, oprește-te și întreabă.
```
