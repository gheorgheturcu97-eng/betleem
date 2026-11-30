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
| **Ecrane** (ProPresenterScreen: oricâte, tip sală / scenă, combinate, edge blend) | 🟡 sală + scenă, ecran pe orice monitor | ⏳4 oricâte ecrane: sală, scenă, hol, stream; fiecare cu Look-ul lui |
| **Looks** (ce strat apare pe ce ecran) | ✅ Looks salvate (aspect, fundal, props) | ⏳4 Look pe fiecare ecran, cu straturile bifate |
| **Straturi**: slide, media, audio, props, mesaje, anunțuri, video input | 🟡 text, fundal, straturi pe slide, props, mesaj | ⏳4 strat Anunțuri (buclă pe hol), ⏳4 cameră |
| **Grupuri de golire** (Clear Groups) + F-taste | 🟡 Text / Negru / Logo / Curăță tot | ⏳1 golire separată pe fiecare strat + grupuri proprii cu iconiță |
| **Macro-uri** (o listă de acțiuni, culoare, iconiță, la pornire) | ⏳ | ⏳1 „⚡ Comenzi”: un buton = mai multe acțiuni |
| **Acțiuni** (26 de tipuri: Look, media, timer, mesaj, prop, golire, scenă, comunicare, macro…) | 🟡 lumina la secțiune | ⏳1 aceleași acțiuni, în macro-uri ⏳2 și pe slide |
| **Acțiuni pe slide / cue** + avans automat | 🟡 lumina se schimbă la secțiune | ⏳2 comandă când intră un slide sau un moment; avans automat cu timp |
| **Comunicări** (MIDI, DMX/Art-Net, TCP, UDP, serial, RossTalk…) | 🟡 MIDI pentru lumini | ⏳3 trimite HTTP / UDP / TCP / OSC din comenzi (mixer, cameră, lumini, alt calculator) |
| **API de rețea** (Companion, Stream Deck, telefoane) | 🟡 telefonul nostru, modul Predicator | ⏳3 API compatibil ProPresenter: Companion / Stream Deck merg fără setări speciale |
| **Taste și MIDI** (KeyMapping: tastă / notă MIDI → macro, prop, timer, golire) | 🟡 scurtături fixe | ⏳3 tastă sau notă MIDI pe orice comandă („🎓 Învață”) |
| **Scena** (layout-uri cu elemente: slide acum / următor, note, ceas, timere, mesaj, acorduri, grup, număr slide, playlist) | 🟡 o scenă bună, reglabilă | ⏳5 mai multe layout-uri de scenă, cu elemente puse unde vrei, schimbate din comenzi |
| **Mesaje** (șabloane cu câmpuri: text, timer, ceas) | 🟡 un mesaj liber | ⏳6 mesaje salvate cu câmpuri („Părinții lui {nume}…”, „Începem în {timer}”) |
| **Timere** (numărătoare, până la o oră, cronometru, ceas) | 🟡 numărătoare + timerul slujbei | ⏳6 mai multe timere cu nume, folosite pe ecran, scenă și în mesaje |
| **Editorul de slide** (text, forme, media, umbră, contur, gradient, build-uri, ticker, elemente legate, ghiduri) | 🟡 text, imagine, video, formă | ⏳7 ghiduri și aliniere, ordine și grupare, umbră / contur / gradient, text care curge, ceas / timer / CCLI pe slide, intrări animate, teme de slide |
| **Teme / template-uri** | 🟡 aspectul ecranului, Looks | ⏳7 teme de slide aplicate pe toată cântarea |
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

Fiecare etapă: cod pe ce există (regula de aur), teste, captură de ecran, „Înainte / Acum”, publicare.
