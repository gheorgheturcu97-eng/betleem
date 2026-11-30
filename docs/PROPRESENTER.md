# Reverb față de ProPresenter: planul complet (v2, 2026-11-30)

Sursa: fișierele de date ale ProPresenter 7 (greyshirtguy/ProPresenter7-Proto, licență MIT; versiunea „autogen”, cea mai
nouă). Din ele se vede **tot** ce știe ProPresenter: ecrane, scenă, acțiuni, macro-uri, grupuri de golire, mesaje,
timere, comunicări, tastatură / MIDI, API-ul de rețea, elementele unui slide. Folosim doar *ideile* și formatul pentru
import; codul și numele sunt ale noastre.

**Regula:** interfața rămâne a noastră. Totul intră în locurile care există deja (Live: bara de sus, panoul Ecrane,
⋯ Mai mult, Setări, editorul de slide). Ce e nou vine **oprit** sau într-un loc neutru și nu mută ce folosesc voluntarii
duminică.

✅ avem · 🟡 parțial · ⏳ în plan (numărul = etapa)

## Harta funcțiilor

| ProPresenter (din fișierele lui) | Reverb azi | Ce facem |
|---|---|---|
| **Ecrane** (ProPresenterScreen: oricâte, tip sală / scenă, combinate, edge blend) | ✅ sală + scenă + până la 12 ecrane în plus (hol, stream, altă sală), fiecare cu Look-ul lui | ⏳ edge blend |
| **Looks** (ce strat apare pe ce ecran) | ✅ Looks salvate (aspect, fundal, props) | ⏳4 Look pe fiecare ecran, cu straturile bifate |
| **Straturi**: slide, media, audio, props, mesaje, anunțuri, video input | ✅ text, fundal, straturi pe slide, props, mesaj, anunțuri în buclă (hol), cameră | gata |
| **Grupuri de golire** (Clear Groups) + F-taste | 🟡 Text / Negru / Logo / Curăță tot | ⏳1 golire separată pe fiecare strat + grupuri proprii cu iconiță |
| **Macro-uri** (o listă de acțiuni, culoare, iconiță, la pornire) | ✅ ⚡ Comenzi (bara de sus din Live) | ⏳2 pe slide / moment |
| **Acțiuni** (26 de tipuri: Look, media, timer, mesaj, prop, golire, scenă, comunicare, macro…) | 🟡 lumina la secțiune | ⏳1 aceleași acțiuni, în macro-uri ⏳2 și pe slide |
| **Acțiuni pe slide / cue** + avans automat | ✅ comandă ⚡ pe slide și pe moment; avans automat cu buclă | gata |
| **Comunicări** (MIDI, DMX/Art-Net, TCP, UDP, serial, RossTalk…) | ✅ HTTP / UDP / TCP / OSC / Art-Net (DMX) din comenzi; MIDI pentru lumini | gata |
| **API de rețea** (Companion, Stream Deck, telefoane) | ✅ API compatibil ProPresenter (Setări → Control din rețea) | gata |
| **Taste și MIDI** (KeyMapping: tastă / notă MIDI → macro, prop, timer, golire) | ✅ tastă sau notă MIDI pe orice comandă, cu „Învață” | gata |
| **Scena** (layout-uri cu elemente: slide acum / următor, note, ceas, timere, mesaj, acorduri, grup, număr slide, playlist) | 🟡 o scenă bună, reglabilă | ⏳5 mai multe layout-uri de scenă, cu elemente puse unde vrei, schimbate din comenzi |
| **Mesaje** (șabloane cu câmpuri: text, timer, ceas) | ✅ mesaje salvate cu câmpuri, {ceas}, {timer:…} | gata |
| **Timere** (numărătoare, până la o oră, cronometru, ceas) | ✅ timere cu nume, în mesaje, comenzi și „Acum pe ecrane” | gata |
| **Editorul de slide** (text, forme, media, umbră, contur, gradient, build-uri, ticker, elemente legate, ghiduri) | ✅ text, imagine, video, formă, gradient, sticlă, contur, ticker, {ceas}/{timer}/{titlu}, 8 intrări, linii de aliniere | ⏳7 ghiduri și aliniere, ordine și grupare, umbră / contur / gradient, text care curge, ceas / timer / CCLI pe slide, intrări animate, teme de slide |
| **Teme / template-uri** | ✅ aspect pe cântare, „Pe toate cântările” / „Pe tot programul”, Looks | ⏳ tema de plecare din template-urile .pro ale bisericii |
| **Măști** | ⏳ (rar) | ⏳4 o mască simplă pe ecran |
| **Biblie, aranjamente, playlist, Planning Center** | ✅ | — |
| **Import ProPresenter** (prezentări) | ✅ cântări | ⏳8 tot restul: playlist-uri, props, Looks, mesaje, timere, macro-uri, scene, taste |

## Etapele, în ordine

**Schimbare 2026-11-30 (cerută):** Scena aranjată cum vrei tu (etapa 5) trece **prima**.


1. **⚡ Comenzi și golire pe straturi.** Macro-uri cu acțiuni (Look, fundal, prop, mesaj, timer, lumină, du-te la slide,
   golește, așteaptă, altă comandă), butoane colorate în Live, una la pornire. Golire separată: text, fundal, props, mesaj,
   timer, plus grupuri proprii. *Unde:* bara de sus din Live (un buton ⚡ cu lista) și Ecrane → „⚡ Comenzi”.
2. **Acțiuni pe slide și pe moment.** La un slide sau la începutul unui moment pui o comandă (ex. „Rugăciune” = lumină
   caldă + fundal + timer). Avans automat după N secunde, cu buclă (pentru anunțuri). *Unde:* clic dreapta pe slide.
3. **Comunicări.** (a) Trimite către alte aparate: HTTP, UDP, TCP, OSC (mixer, ATEM prin Companion, lumini, alt Reverb).
   (b) Primește: API compatibil ProPresenter, doar în rețeaua bisericii, oprit până îl pornești, cu cheie; Companion și
   Stream Deck văd Reverb ca pe un ProPresenter. (c) Tastă sau notă MIDI pe orice comandă, cu „🎓 Învață”.
   *Unde:* Setări → „Control din rețea”.
4. **Ecrane.** Oricâte ecrane (sală, scenă, hol, stream), fiecare cu Look-ul lui și straturile bifate; strat Anunțuri
   în buclă pentru hol; camera ca fundal sau peste; ieșire pentru OBS (fundal transparent); mască simplă.
5. **Scena.** Mai multe layout-uri de scenă cu elemente puse unde vrei (slide acum / următor, note, ceas, timere,
   mesaj, acorduri, grupul și culoarea, număr slide, următorul moment); schimbate din comenzi.
6. **Mesaje și timere.** Mesaje salvate cu câmpuri, mai multe timere cu nume (numărătoare, până la ora X,
   cronometru), folosite peste tot.
7. **Editorul de slide.** Ghiduri și aliniere, ordine și grupare, umbră / contur / gradient, text care curge, elemente
   legate (ceas, timer, CCLI), intrări animate pe element, teme de slide pentru toată cântarea.
8. **Import complet din ProPresenter.** Dintr-o singură mișcare: prezentări, playlist-uri, props, Looks, mesaje,
   timere, macro-uri, scene, taste. O biserică trece de pe ProPresenter fără să refacă nimic.

## Tot restul din ProPresenter (catalogul complet, 2026-11-30) și cum îl facem mai simplu

| ProPresenter | Varianta noastră, mai simplă | Etapa |
|---|---|---|
| Stage Layouts + editor | ✅ 🧩 Aranjarea scenei (15 elemente, modele, aliniere) | gata |
| Show Controls (bară laterală: Props, Mesaje, Scenă, Audio, Timere) | ✅ bara „Acum pe ecrane” în Live, cu ce e pornit și un ✕ pe fiecare | gata |
| Clear Groups (F1…F6) | ✅ ✕ pe fiecare strat + comenzi „Golește …” (grupuri proprii) | gata |
| Macros + Slide Actions + Cues | ⚡ Comenzi, puse pe un buton, pe un slide sau pe un moment | 1–2 |
| Auto-advance, bucle, Timeline (slide-uri pe timp, sincron cu audio) | avans automat + „🎵 sincron cu track-ul” din MD&TRACK (avem deja secțiunile) | 2 |
| Calendar (acțiuni programate la o oră) | ✅ „⏰ Singură, la ora 9:55” pe orice comandă, pe zile | gata |
| Communications (MIDI, DMX/Art-Net, TCP, UDP, serial, RossTalk) | HTTP / UDP / TCP / OSC / MIDI din comenzi, cu „Testează” | 3 |
| API + Remote + Stage App | API compatibil ProPresenter (Companion, Stream Deck), telefonul nostru | 3 |
| KeyMapping (tastă / notă MIDI pe orice) | „🎓 Învață”: apeși comanda, apeși tasta sau nota | 3 |
| Multiscreen, Audience Looks, Alt-Theme (alt aspect pentru stream) | Ecrane cu Look propriu; „aspect pentru stream” pe aceeași cântare | 4 |
| Announcements layer (a doua prezentare pe hol / stream) | ecranul de hol cu anunțurile (avem deja folderul 📣) în buclă | 4 |
| Video inputs, NDI / SDI, Alpha key, Record output | cameră ca fundal; pagina pentru OBS cu fundal transparent; înregistrare din OBS | 4 |
| Masks, Edge blend, Test patterns | ✅ model de test, ✅ margini negre (mască); ⏳ edge blend | 4 |
| Messages cu câmpuri, Timers (countdown / la oră / elapsed), Clock | mesaje salvate cu câmpuri, timere cu nume, folosite în scenă și comenzi | 6 |
| Editor: snapping, guides, pen tool, shapes, gradients, fill with media / text, text scaling, ALL CAPS, liste, linie în spatele textului, builds | ghiduri și aliniere (gata la scenă), forme, gradient, umbră, intrări animate, „încape singur” (avem) | 7 |
| Themes / templates, Reflow editor | teme de slide pe toată cântarea; editorul de text al cântării (avem) | 7 |
| Media Inspector (efecte, crop, audio mapping), Media bin, Audio bin, Playlists audio | ✅ fundal încețoșat, culori, întunecare; ✅ listă audio pentru pre-slujbă (🎵 Audio); ⏳ crop | 4 / 7 |
| Bible (traduceri multiple, pasaje lungi) | ✅ două traduceri; ✅ pasaje peste capitole (Ioan 3:16-4:3); ✅ căutare după cuvânt | 7 |
| Planning Center Live, CCLI | ✅ PCO; ✅ raport CCLI (CSV) din istoric | gata |
| ProContent (bibliotecă de media) | fundaluri incluse (avem); căutare în Pexels / Unsplash gratuite | 8 |
| Network Link (mai multe calculatoare sincron) | ✅ „Mai multe calculatoare” | gata |

## Cum convertește ProPresenter PowerPoint-ul și ce luăm de acolo

Din fișierele lui (`pptparams.proto`, `analyticsPowerPoint.proto`, acțiunea „External Presentation”):
- **4 moduri de import:** *poze* (fiecare slide o imagine), *doar textul*, *text + poze*, și *Open XML* (citește
  PowerPoint-ul direct și face elemente editabile: casete de text cu poziția lor, forme, imagini).
- **„Ignoră fundalurile”**: aduce doar textul, peste fundalul bisericii.
- **Rezoluția țintă** (lățime × înălțime) aleasă la import.
- **External Presentation**: ProPresenter pornește prezentarea direct în PowerPoint / Keynote, cu animațiile lor.

Ce facem noi, mai bine:
1. **Alegerea modului făcută singură**, cu un rând de explicație: poze exacte (implicit, ca acum), *„Text editabil”*
   (citim PPTX-ul cu `showcheck.js` și facem straturi de text editabile în poziția lor; corectezi o greșeală fără
   PowerPoint) și *„Doar textul, peste fundalul nostru”* (ignoră fundalurile).
2. **Rezoluția după proiector**, nu fixă: convertim la mărimea ecranului din sală (1080p / 4K).
3. **Notițele din PowerPoint** ajung la Predicator (telefon) și în elementul „Notițele” de pe scenă.
4. **Raportul de import** (avem 🔎) spune ce s-a pierdut: fonturi, animații, video, tranziții, cu „Repară”.
5. **Puntea PowerPoint / Keynote** (cerută pe 29 nov): prezentarea rulează în PowerPoint, Reverb o preia pe ecrane,
   cu ⟵ ⟶ din Proiectez. Opțiune separată, oprită de la sine.
6. **Canva**: export direct ca poze sau video prin contul conectat (avem `canva.js`).

Fiecare etapă: cod pe ce există (regula de aur), teste, captură de ecran, „Înainte / Acum”, publicare.
