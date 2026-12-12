# Reverb · Click + Guide automat (specificație pentru dezvoltare)

Scrisă pe 2026-12-07, după ce proprietarul a primit multitrack-uri făcute profesionist pentru 7 cântări
(Click, Cues, Drums, Bass, Guitar, Piano, Other, Vocals). Regulile de mai jos sunt **măsurate pe fișierele lui**, nu
ghicite. Aceleași reguli au fost deja folosite în Ableton
(`~/Desktop/My file/Ableton/Ollama Ableton Agent/tools/make_click_guide.py`), ca să le poți compara.

---

## 0. Promptul de dat chatului

> Citește `CLAUDE.md`, apoi `docs/CLICK-GUIDE-AUTO.md` de la cap la coadă. Construiește etapa **A1** din secțiunea 9
> (apoi, la cererea mea, A2, A3…). Respectă regula de aur: extinzi „Click + Guide pe o înregistrare”
> (`buildAroundRecording`), `detectBeat`, `guide.js`, `cue-map.js`, `structure.js`, nu faci alt motor. La final:
> teste verzi, verificat pe fișierele de probă din secțiunea 8, STARE + PLAN + SCHIMBARI la zi, publicat.

---

## 1. Ce vrea proprietarul

Când încarc o cântare (un mix, stem-uri sau un .zip), Reverb să-mi facă singur:
1. **Click-ul**, exact pe măsurile cântării, pe modelul profesional (secțiunea 3).
2. **Guide-ul vorbit**: numărătoarea și numele fiecărei secțiuni, înaintea ei.
3. **Secțiunile** (marcajele) pe track, cu numele lor, legate de slide-urile versurilor.
4. **Schimbările de tempo**: dacă tempoul se schimbă în cântare (dintr-odată sau încetinind treptat), click-ul le urmează.
5. **Schimbările de măsură**: o cântare în 4/4 care are o măsură de 2/4 sau trece în 3/4, sau un 6/8 cu o măsură
   neregulată. Click-ul și numărătoarea le urmează.
6. **Atenționare în setlist**: când tempoul sau măsura găsite diferă de ce era în bibliotecă, setlist-ul arată asta
   (ex.: „⚠ 127 (era 128)”, „6/8”, „tempo se schimbă la m. 49”).

Nimic nu se salvează fără „✓ Pune-le” (ca la ✦ Secțiuni automat). Nimic nu întinde (time-stretch) track-urile.

---

## 2. Ce există deja (pe asta construiești)

| Ce | Unde | Ce lipsește pentru cerința de sus |
|---|---|---|
| Tempo exact + timpul 1 + măsura (2/3/4) dintr-un click sau tobe | `public/music.js` `detectBeat` / `detectBeatOff` (Worker) | **un singur tempo** pe toată cântarea; nu știe 6/8, schimbări de tempo sau de măsură |
| Click + Guide pe o înregistrare | `control.html` `buildAroundRecording`, butonul `#aiBuild`, unealta AI `guide_from_recording` | tempo constant; secțiunile doar după primele cuvinte ale versurilor; ghidul pe vechiul model (o măsură, „1 2 3 4” doar la început) |
| Randarea Click/Guide ca WAV | `public/guide.js` `renderGuide`, vocile din `Documents/Betleem/ghid` (1–12, Intro, Verse, Pre-Chorus, Chorus, Bridge, Instrumental, Interlude, Outro, Ending, Key Change Up…) | numele secțiunii nu e urmat de „2, 3, 4”; nicio regulă pentru măsuri rapide, nume lungi, nivel; tempo constant |
| Sunetele click-ului | `public/click-sounds.js` (`clasic`, `sec`…) | lipsește sunetul „profesional” (secțiunea 3.1) |
| Click în motor pe grila Ableton | `music.js` `clickCfg({ grid })`, `stem-worklet.js` | grila are tempo map, dar **nu are hartă de măsuri** |
| Tempo map cu rampe | `src/ableton.js` `parseAls` (`tempo: [{ beat, bpm }]`, rampe liniare), `grid()` în control.html | există doar din .als |
| Secțiuni din ghidul vorbit | `public/cue-map.js` `proposeSections`, `fillGaps`, `proposeFromPauses`; Whisper în `voice.js` | — (se folosesc așa cum sunt) |
| Secțiuni fără ghid | `public/structure.js` (croma, auto-asemănare, Foote) pe măsurile grilei | are nevoie de grila nouă (cu schimbări) |
| Slide-urile după voce | `public/lyric-align.js` `alignSong` | — |
| Harta pe cântare | `songmap.js`; câmpurile cântării `trackBpm`, `trackBeats` (2/3/4/6), `beatOffset`, `trackKey`; cue-uri pe item cu `conf` / `src` / `lock` | lipsesc tempo map-ul și harta de măsuri salvate pe cântare |
| Lista de confirmare | `#cuePop`, `showCueProposal` | lipsesc rândurile pentru tempo / măsură |
| Ordinea comenzilor pe server | `setCues`, `trackBase`, `setBpm` (în `UNDOABLE`) | `trackBase` nu primește harta |

Convenția aplicației pentru 6/8, păstrată: **bpm = viteza optimilor, `beats` = 6**. Exemplu: „78 bpm 6/8” se scrie 156 · 6.

---

## 3. Modelul (măsurat pe track-urile profesionale)

### 3.1 Click-ul
- Merge **continuu de la 0:00 până la final**, fără goluri, pe aceeași grilă cu muzica.
- Sunetul: un tic scurt (~11–12 ms) cu două înălțimi la **o octavă** distanță: **SUS** ≈ 430–880 Hz, **JOS** = jumătate.
  Sinus + o parțială la 2,01×, atac imediat, stingere exponențială de ~3,5 ms. Vârf **−5 dBFS**.
  Adaugă-l în `click-sounds.js` ca sunet nou („Profesional”) și fă-l implicit **doar** pentru Click-ul generat de acest motor.
- Ce se aude, după viteză (bara = durata unei măsuri):

| Cântarea | Ticuri | SUS pe | JOS pe |
|---|---|---|---|
| Lentă (pătrimea ≤ ~104 BPM) | optimi | fiecare pătrime | „și” |
| Rapidă (pătrimea > ~104 BPM) | pătrimi | timpul 1 al măsurii | ceilalți timpi |
| 6/8 | optimi | 1 și 4 (timpii mari; așa la „Lumina lumii”) | celelalte optimi |
| 6/8, varianta „fără accent” | optimi | toate la fel (așa la „Să răsune cântări”) | — |
| Pulsul scris pe jumătate (ex. „83” care se simte 166) | cum e scris (83 → optimi) | fiecare pătrime | „și” |

- La o **schimbare de măsură**, accentul pe 1 urmează măsura nouă din prima ei bătaie.
- La o **schimbare de tempo**, ticurile urmează harta de tempo (inclusiv rampele) și nu se reîncepe nimic.

### 3.2 Guide-ul (vocea)
- **Numărătoarea de început:** măsura 1 = doar click, măsura 2 = fraza de cue, muzica intră la măsura 3.
  Dacă înregistrarea nu are loc înainte de muzică, vezi 5.5 (pre-roll).
- **Fraza de cue** stă în măsura de **dinaintea** fiecărei secțiuni și se termină exact unde începe secțiunea:
  **numele secțiunii pe timpul 1**, apoi „2, 3, 4” pe timpii următori (în 3/4: „2, 3”; în 6/8: „2 … 6”, pe optimi).
- **Fraza ține 2 măsuri când măsura e mai scurtă de 1,4 s** (2/4 și 3/4 rapide): numele, apoi „2 … 6” sau „2 … 8”.
- **Un nume lung „înghite” numerele peste care trece:** se păstrează doar numerele care încep după ce s-a terminat
  numele (cu 50 ms toleranță). Ex.: „Instrumental … 3, 4”.
- **Fraza se taie** unde începe fraza următoare (două secțiuni scurte una după alta). Un număr se oprește unde începe
  următorul cuvânt, ca să nu se suprapună.
- **Numele:** simple, din lista de voci: Intro, Verse, Pre-Chorus, Chorus, Interlude, Instrumental, Bridge, Breakdown,
  Tag, Vamp, Outro, Ending, Key Change Up (pentru „Modulație”), All In, Last Time. „Strofa 2” → Verse, „Refren” → Chorus
  (aliasurile din `voice-cmds.js`). Cuvântul pornește **exact pe timp** (vocea tăiată la începutul sunetului ei).
- **Niveluri:** vocea normalizată la vârf **−14 dBFS**, deci sub click.
- **Prima secțiune care începe chiar la începutul muzicii** (fără loc înainte) nu are cue; numărătoarea ține loc de el.
- Pentru schimbări (opțional, după A4): „Key Change Up/Down” când se schimbă tonul; nicio voce pentru tempo.

### 3.3 Pseudocodul (aceeași logică ca `build()` din `make_click_guide.py`)
```
unit   = 1 timp (pătrime; în 6/8, optime)
counts = timpii măsurii; dacă bara < 1,4 s: counts × 2
pentru fiecare secțiune s (în ordine):
  start = s.început − counts·unit           // pe grila de timpi, cu harta de tempo
  cuvinte = [(start, nume)] + [(start + k·unit, "k+1") pentru k = 1..counts−1]
  păstrează numerele care încep după sfârșitul numelui − 50 ms
  taie tot ce începe după începutul frazei următoare
click: de la max(0, primul cuvânt − counts·unit), rotunjit pe timp, până la sfârșitul ultimei secțiuni,
       rotunjit în sus la linia de măsură; ticurile după tabelul 3.1, pe harta de tempo și de măsuri
```
În 6/8 și la o măsură neregulată, `counts` = timpii **acelei** măsuri (cea dinaintea secțiunii), nu ai cântării.

---

## 4. Harta cântării (date)

Pe cântare (biblioteca), lângă câmpurile care există, un câmp nou opțional:
```js
song.trackMap = {
  tempo: [ { beat: 0, bpm: 127 }, { beat: 192, bpm: 120, ramp: true } ],  // beat = timpi de la timpul 1 al m. 1
  meter: [ { bar: 1, beats: 4 }, { bar: 13, beats: 7, unit: 8 }, { bar: 14, beats: 6, unit: 8 } ],
  offset: 0,                     // secunda în fișiere unde e timpul 1 al m. 1 (= beatOffset)
  src: 'click' | 'analiza' | 'ableton' | 'mana', conf: 0.93, lock: false
}
```
- **Compatibilitate:** `trackBpm`, `trackBeats`, `beatOffset` rămân și sunt **primul segment** al hărții, deci versurile,
  telefoanele, luminile și cronologia merg ca azi. O cântare fără `trackMap` se comportă exact ca acum.
- `trackBase` primește `map` (validat: tempo 30–300, beats 1–12, unit 4 sau 8, cel mult 64 de puncte) și e în `UNDOABLE`.
- Grila (`grid()` în control.html) și worklet-ul click-ului (`clickCfg`) citesc `trackMap` înaintea grilei din .als.
  Worklet-ul trebuie să primească și `meter`, nu doar `grid`.
- Rigla MD&TRACK arată măsurile cu harta (o măsură de 7/8 e mai scurtă); `barBeat` din `songmap.js` la fel.

---

## 5. Fluxul la încărcare

### 5.1 Ce primește
Stem-uri (ideal), un singur mix (YouTube, repetiție), un .zip, sau un .als (care deja aduce tempo + markere).

### 5.2 Scurtăturile (când pachetul are deja ce trebuie)
- **Pachetul are un Click** (după nume sau ascultând: track-ul cu ticuri scurte și regulate): harta se ia din el, cu
  `detectBeat` extins pe segmente (6.4). Este cea mai sigură sursă (`src: 'click'`). **Nu se generează alt click.**
- **Pachetul are Cues/Guide:** secțiunile se iau cu `cue-map.js` (calea care există). **Nu se generează alt guide.**
- **.als:** tempo map + markere ca acum (`src: 'ableton'`).
- Doar ce lipsește se generează. Fișierele venite în pachet **nu se suprascriu și nu se șterg niciodată**.

### 5.3 Analiza (când nu există click)
1. Pulsul și bătăile (6.1–6.3), pe stem-ul de tobe dacă există, altfel pe mix.
2. Harta de tempo (6.4).
3. Timpul 1 și măsura, cu schimbările (6.5).
4. Secțiunile: ghid vorbit → slide-uri după voce (`lyric-align`) → structura din muzică (`structure.js`), toate pe grila nouă (6.6).

Totul în Worker (`stem-prep.worker.js` sau unul nou, `analysis.worker.js`), cu progres pe ecran și rezultatul ținut
în cache pe disc (aceeași cheie ca peaks: nume + mărime + dată), ca a doua deschidere să fie instantanee.

### 5.4 Propunerea (un singur ecran, cel care există)
`#cuePop` capătă un antet cu: **Tempo** („127 · constant” sau „90 → 84 rallentando de la m. 61”), **Măsura**
(„6/8”; „4/4, cu o măsură de 2/4 la m. 33”), **Unde e timpul 1**, fiecare cu ● verde/galben/roșu și motivul.
Sub ele, secțiunile ca acum. Butoane: „▶ Ascult cu click-ul nou” (randare rapidă doar în memorie), „✓ Pune-le”, „Anulează”.
Omul poate corecta tempoul (♩ tap), măsura (2/3/4/6/7…) și poate muta timpul 1 cu ± un timp înainte să confirme.

### 5.5 Randarea
- `renderGuide` devine `renderClickGuide({ map, sections, voices, sound, ... })`, cu regulile din secțiunea 3.
- Fișierele: `Documents/Betleem/trackuri/<cântare>/00 Click (Reverb).wav` și `00 Guide (Reverb).wav`, 44,1 kHz,
  cât cel mai lung stem. Grupul „Click” / „Ghid” în rutare (in-ear), ca azi.
- **Pre-roll:** modelul vrea 2 măsuri (click, apoi cue) înaintea muzicii. Dacă înregistrarea începe direct, track-urile
  **nu se modifică**: se salvează `song.trackMap.preroll` (măsuri, 1 sau 2), iar la ▶ de la început motorul pornește
  click-ul și guide-ul cu atâtea măsuri înaintea stem-urilor. Este numărătoarea care există (`countIn`), cu vocea pusă peste.

### 5.6 Setlist-ul (atenționarea cerută)
- Pe rândul cântării din setlist: BPM-ul hărții; dacă diferă de `song.bpm` din bibliotecă cu ≥ 0,5:
  **„⚠ 127 (era 128)”**. Măsura dacă nu e 4/4. Iconița ↝ dacă harta are schimbări de tempo, ⌇ dacă are schimbări de măsură
  (tooltip: unde). Aceleași informații în Planificare și pe telefon (pupitrul muzicienilor), doar citire.
- O notă automată pentru echipa **Sunet** pe item (`updateItem` cu `cues: [{ team: 'Sunet', text, before }]`), doar dacă
  omul bifează „Anunță echipa” în propunere.

---

## 6. Algoritmii (cod propriu, fără dependențe; ideile citate)

Toate pe mono 22,05 kHz, cadre de 10 ms (hop 220), ferestre Hann de 2048.

### 6.1 Curba de atacuri
Flux spectral pe 4 benzi (< 150 Hz, 150–800, 800–4k, > 4k), log-comprimat, diferența pozitivă față de cadrul anterior,
sumă ponderată; banda joasă separat (lovitura de tobă mare) pentru 6.5. Pe stem-uri: tobe = curba principală;
bas și pian = schimbările de acord (croma pe 12 note, diferența dintre cadre).

### 6.2 Tempo local
Autocorelația curbei pe ferestre de 8 s cu pas de 2 s, 60–200 BPM, ponderată cu o preferință log-normală în jurul a
110 BPM. Dublu / jumătate: se alege după BPM-ul din bibliotecă sau tap tempo, dacă există (ca acum în
`buildAroundRecording`), apoi după subdiviziuni (6.5).

### 6.3 Bătăile
Programare dinamică (Ellis 2007, „Beat tracking by dynamic programming”): scorul = curba de atacuri la bătaie, minus o
penalizare pentru abaterea de la perioada locală (log² al raportului). Rezultatul: lista timpilor fiecărei bătăi.

### 6.4 Harta de tempo
Pe bătăile din 6.3 (sau pe ticurile click-ului din pachet): regresie liniară pe segmente, timpul bătăii față de
numărul ei, la fel ca dreapta din `detectBeat`, dar cu puncte de schimbare. Programare dinamică pe segmente: costul =
erorile pătratice + o penalizare pe fiecare segment nou, deci un segment nou apare doar dacă scade clar eroarea.
- Un segment nou e acceptat doar dacă ține ≥ 8 bătăi și eroarea scade cu > 15 ms medie.
- **Rampă vs salt:** dacă perioada crește sau scade monoton pe ≥ 4 bătăi între două segmente, este o rampă
  (`ramp: true`, liniară, ca în Ableton), altfel un salt.
- Sub 0,3 BPM diferență pe toată cântarea = **tempo constant** (cântările de studio, ca ale lui). BPM-ul se rotunjește
  la 0,01; dacă e la < 0,05 de un întreg, devine întregul.
- **Înregistrări live** (formația nu ține tempo): opțiunea „Click-ul urmează formația” = o intrare la fiecare bătaie.
  În Ableton, așa a fost făcut pentru „O cine este” (`click_maps/05.json`).

### 6.5 Timpul 1 și măsura, cu schimbările
Pe fiecare bătaie, trăsături: atacul jos (toba mare), schimbarea de acord (croma), începutul frazelor de voce (stem-ul
Vocals sau `vocalRuns`), accentul click-ului (dacă există). Un HMM pe stări (tipul de măsură, poziția în măsură),
cu tipurile 2/4, 3/4, 4/4, 6/8 (2 pulsuri × 3 optimi), plus 5/8 și 7/8 doar ca **măsuri izolate**. Viterbi, cu:
- probabilitatea de timp 1 = combinația trăsăturilor;
- o penalizare mare pentru schimbarea tipului de măsură (o schimbare apare doar când datele o cer clar);
- **măsură neregulată:** o singură măsură mai scurtă sau mai lungă, după care accentul se mută cu un timp și rămâne
  mutat (ca în „Să răsune cântări”, unde după măsura 12 totul se mută cu o optime). Se salvează ca o intrare `meter`
  de o măsură, urmată de revenire.
- **6/8 vs 3/4:** 6/8 când optimile se grupează câte 3 (energia la 1/3 din pulsul lent > energia la 1/2) și pulsul
  lent e 40–70 BPM; altfel 3/4.
Încrederea = cât de des timpul 1 găsit coincide cu atacul jos și cu schimbarea de acord.

**Făcut în A4 (`public/downbeat.js`, 2026-12-09):** pe fiecare bătaie a hărții, lovitura de jos (< 200 Hz, în cadrele
centrate 0–70 ms după bătaie) + schimbarea de acord (croma, despărțită la +46 ms), fiecare în scor z unde cântă
formația; faza măsurii = cea cu cele mai multe dovezi. Ferestrele de mai devreme făceau ca timpul 1 să sară la o
schimbare de 3 ms a grilei. Pe cele 7 cântări (stem-uri), comparat cu accentul din `Click.wav`: 6 din 7 (A3: 5);
Să răsune iese pe faza majorității cântării (după m. 12, unde click-ul lui rămâne în urmă cu o optime). Măsurile
neregulate **nu** se pun din Viterbi-ul pe faze (`phaseChanges`, doar informativ: la Noel e prea slab), ci din R9
(6.7), unde s-au dovedit: o secțiune repetată aliniată cu câțiva timpi alături → o măsură de 2/4 (sau 7/8 în 6/8)
în `trackMap.meter`. Măsura (2/3/4/6) vine din bibliotecă; omul o vede în propunere. Click-ul pachetului cu accent
își păstrează timpul 1.

### 6.6 Secțiunile
Ordinea care există (ghid vorbit → voce + versuri → structura din muzică), dar pe grila din 6.4–6.5. Granițele se
pun pe **linii de măsură**. Numele vin din ordinea cântării (`song.ts`), traduse în vocile din `ghid/`. Secțiunile
blocate (`lock`) nu se mută.

### 6.7 Unde pune cue-urile (regulile învățate)
Învățate în Ableton (2026-12-08) pe track-urile profesionale ale celor 7 cântări din 8.2: **64 din 84** de cue-uri
cad la mai puțin de o treime de măsură de ale profesionistului; marcajele proprietarului, așa cum erau, nimereau 20.
Marcajul primit (ordinea cântării, ghidul vorbit, versurile din Whisper) arată de obicei **unde intră vocea**, nu unde
începe secțiunea. Se corectează după muzică. Pozițiile sunt în măsuri de la măsura 1 (măsura k începe la k).

**Intrările:** harta formației (secțiunile în ordine, cu marcajul aproximativ), stem-urile (Vocals, Drums, Bass,
restul; altfel mixul), cuvintele Whisper cu timpi, grila (6.3–6.5). Pe fiecare măsură: croma medie (bas + armonie),
nivelul formației L (percentila 90 a dB pe ferestre de 50 ms; liniștea de dinainte tăiată la mediana − 24 dB) și
„se cântă” (0/1). **Noutatea** la linia k = 4 măsuri înainte față de 4 după:
`8·(1 − cos croma) + |Δ nivel| / 6 + |Δ cântat|`.

Regulile, în ordinea în care se aplică:
- **R1. Timpul 1 real, nu anacruza.** Un vers al cărui prim cuvânt începe după 45 % din măsură e anacruză (până la
  3 timpi, ex. „Lumina să | o urmezi”) și ține de măsura următoare.
- **R5. Măsura pentru marcajul x.** Candidații `floor(x − 0.5)` … `floor(x + 1.6)`; scorul: noutatea, + 0,5 dacă un
  vers începe acolo după o respirație de cel puțin 0,8 timpi, − 0,3·|k − x|, + 0,3 dacă `k − prima măsură de muzică`
  e par. Secțiunile cad pe **perechi de 2 măsuri** de la prima măsură cu muzică: regula cea mai puternică găsită.
- **R6. Marcaj la mijlocul măsurii** (15–85 %): secțiunea e pe linia următoare, scorul mai primește
  − 1,5·|k − ceil(x)|. Pe linia de măsură nu se aplică.
- **R7. Prima măsură de muzică:** primul cadru de 50 ms peste maximul − 30 dB; `floor`, + 1 dacă fracțiunea > 0,5.
- **R4. Intro** doar cu cel puțin 2 măsuri de muzică înainte de primul vers (altfel numărătoarea e intro-ul); începe
  la prima măsură de muzică.
- **R2. Instrumental / Interlude:** pe următoarea linie de 8 măsuri de la începutul secțiunii dinainte, după ce se
  oprește cântatul.
- **R3. Secțiuni lungi** (≥ 16 măsuri până la următoarea), din 8 în 8: refrenul se anunță din nou doar dacă se repetă
  (≥ 50 % din cuvintele primelor 4 măsuri revin, sau croma vocii pe timpi, 4 măsuri, are cosinusul mediu ≥ 0,95);
  aceeași secțiune din nou dacă are ≥ 24 de măsuri și formația sare cu ≥ 5 dB pe linia de 8; Instrumental dacă după
  4 măsuri cântate urmează 4 fără voce.
- **R9. Repetările se aliniază timp cu timp.** Vector de 24 pe timp (croma vocii + croma armoniei, fiecare
  normalizată, totul / √2). Verse 2 față de Verse 1; Chorus, All In, Last Time față de primul Chorus. Șablonul =
  primele 4 măsuri ale primei apariții, căutat pe timpi între − 1 și + 1,5 măsuri; se mută dacă similaritatea medie
  e ≥ 0,90 (sau ≥ 0,85 doar pe voce) și cu ≥ 0,02 peste poziția de acum. Așa se găsesc **măsurile de 2/4**: în
  Noel, după refrenul 1 muzica se mută cu o jumătate de măsură, iar click-ul rămâne pe 4/4 (cue-urile cad pe 3).
- **R10. Outro nemarcat** (după ultimul refren nu e Outro sau Tag): lungimea refrenului = de la primul refren la
  secțiunea de după el; dacă de la sfârșitul ultimului refren până la Ending rămân ≥ 3 măsuri, Outro e pe măsura
  (± 1) cu cea mai mare noutate pe 2 măsuri.
- **R8. Ending:** ultima măsură înainte ca nivelul formației să scadă cu peste 6 dB, căutat de la ultima secțiune + 2;
  pe grila principală.
- **La final:** o secțiune la mai puțin de 2 măsuri după cea dinainte se scoate.

**Ce NU a mers** (fiecare sub 75 %, nu se mai încearcă): schimbarea notei la bas, acordul de tonică, lovitura de tobă
pe 1 (și pentru 2/4), Viterbi pe perechile de 2 măsuri, o pondere mai mare pentru perechi.

**Verificarea (local, 8.2):** `Cues.wav` e doar cheie, nu se copiază: fiecare frază ține o măsură și secțiunea începe
unde se termină fraza; toleranța 0,3 măsuri. Ținta: cel puțin rezultatul din Ableton, **64 / 84** (Lumina o vom
urma 7/14, Lumina lumii 8/9, Să răsune 7/9, Mesia 9/12, Noel 11/12, Peste pământ 8/12, Prințul păcii 14/16). 84/84
nu e realist: cheia are dubluri (aceeași frază numărată de două ori) și câteva alegeri de gust (Mesia: Verse 1 cu 4
măsuri înaintea vocii).

**În cod** (`public/cue-rules.js`: `planSections` = toate regulile R1–R10, `finishPlan`, `planSong`; teste în
`test/cue-rules.test.js` și `test/click-guide-a4.test.js`). Măsurat local (2026-12-09) pe aceleași date ca în Ableton
(multitrack-ul concertului, secțiunile proprietarului, cuvintele Whisper, cheia din `Cues.wav` cu `score.py` al lui):

| Cântarea | Ableton | Reverb, grila exactă (ca din Click-ul pachetului) | Reverb, doar din muzică |
|---|---|---|---|
| Lumina o vom urma | 7 / 14 | 7 / 14 | 4 / 14 |
| Lumina lumii | 8 / 9 | 8 / 9 | 8 / 9 |
| Să răsune cântări | 7 / 9 | 7 / 9 | 6 / 9 |
| S-a născut Mesia | 9 / 12 | 10 / 12 | 10 / 12 |
| Noel | 11 / 12 | 11 / 12 | 9 / 12 |
| Peste pământ | 8 / 12 | 8 / 12 | 8 / 12 |
| Prințul păcii a venit | 14 / 16 | 14 / 16 | 14 / 16 |
| **Total** | **64 / 84** | **65 / 84** | **59 / 84** |

Doar partea 1 (R1, R4–R8, ce era în 2026.12.8, fără cuvinte): 34 / 84. „Doar din muzică” pierde la Lumina o vom urma
(un singur mix, timpul 1 nesigur) și la Noel (A3 vede un salt de tempo fals în ultimele 25 s).

---

## 7. Ce NU se face
- Nu se întinde și nu se mută niciun track (fără time-stretch). Harta se potrivește pe muzică, nu invers.
- Nu se suprascriu fișierele venite în pachet (Click, Cues, stem-uri). Click-ul și guide-ul generate au „(Reverb)” în nume.
- ~~Nu se pune nimic fără confirmare.~~ **Schimbat 2026-12-09 (decizia proprietarului):** la încărcarea track-urilor,
  structura și slide-urile se pun singure, fără comandă și fără confirmare (vezi A5b); un mesaj cu „Anulează”. Ce e
  pus de mână (lock) nu se mută; nu pornește cât cântă ceva sau cât cântarea e pe ecran. Click-ul și guide-ul
  generate rămân pe butonul „Click + Guide”, cu propunerea. Nu se blochează pagina (Worker) și nimic nu are nevoie de internet, în afară de
  prima descărcare Whisper (deja existentă).
- Nu se copiază cod din alte proiecte; idei citate în comentarii (Ellis 2007, Foote 2000), cod propriu.
- Track-urile profesionale de probă **nu intră în repo și nici în actualizări** (sunt ale proprietarului).

---

## 8. Cum verifici (adevărul de comparat)

### 8.1 Teste sintetice (în repo, `test/click-guide-auto.test.js`)
Generate în test (fără fișiere): tobe sintetice cu (a) tempo constant 127; (b) salt 90 → 120 la m. 17;
(c) rampă 100 → 80 pe ultimele 4 măsuri; (d) 4/4 cu o măsură de 2/4; (e) 6/8 la 78 (156 optimi) cu o măsură de 7/8;
(f) 3/4 rapid (bara < 1,4 s → frază de 2 măsuri). Pentru fiecare: bătăile la ±10 ms, harta corectă, timpul 1 corect.
Pentru ghid: momentul fiecărui cuvânt (numele pe 1, „2, 3, 4” pe timpi, numele lung înghite, tăierea la fraza
următoare), vârful click-ului la −5 ± 0,5 dBFS, al vocii la −14 ± 0,5.

### 8.2 Cântările reale (local, testul se sare dacă folderul lipsește)
`~/Desktop/My file/Ableton/Concert 2026 Project/Samples/Imported/Profesional/<cântare>/`: Click.wav, Cues.wav și
stem-urile. Se analizează **fără** Click și Cues (doar Drums, Bass, Guitar, Piano, Other, Vocals), apoi se compară:
- bătăile găsite cu ticurile din `Click.wav` (`detectBeat` pe el): ≥ 95 % la ±15 ms;
- timpul 1 și măsura: cum sunt în tabel;
- secțiunile cu cuvintele din `Cues.wav` (Whisper pe el): ≥ 90 % la cel mult o măsură.

| Cântarea (folderul) | Tempo | Măsura în aplicație | De urmărit |
|---|---|---|---|
| Lumina o vom urma | 127 | 4/4 | în bibliotecă era 128 → „⚠ 127 (era 128)” |
| Lumina lumii | 78 6/8 → **156 · 6** | 6/8 | click pe optimi, sus pe 1 și 4 |
| Noel | 90 | 4/4 | lentă: click pe optimi |
| Peste pământ | 125 | 4/4 | rapidă: click pe pătrimi; intro fără cue |
| Prințul păcii a venit | 104 | 4/4 | la limita lent/rapid (aici: optimi) |
| S-a născut Mesia | 83 | 4/4 | aceeași viteză ca 166: dublu/jumătate |
| Să răsune cântări | 80 6/8 → **160 · 6** | 6/8 | click fără accent; **probabil o măsură neregulată după m. 12** (de acolo cue-urile vin cu o optime mai târziu) |

În toate, primul tic al click-ului e la 0:00 și muzica începe după numărătoare (click, apoi cue).
Măsurat pe `Click.wav` (2026-12-07): rapide = sus la fiecare 4 timpi; lente și Mesia = optimi, sus pe pătrimi.

### 8.3 Cu urechea (proprietarul)
Pe o cântare din fiecare fel (lentă, rapidă, 6/8, cu schimbare): „▶ Ascult cu click-ul nou” peste track-uri, în căști.
Până nu spune el „sună bine”, în STARE rămâne **neverificat cu urechea**.

---

## 9. Etapele (fiecare: cod + teste + verificat + STARE/PLAN/SCHIMBARI + publicat)

- **A1. Modelul de click și ghid** pe tempo constant: sunetul „Profesional”, `renderClickGuide` cu regulile din
  secțiunea 3, nivelurile, numele lungi, frazele de 2 măsuri, 6/8. „Click + Guide pe o înregistrare” îl folosește.
  Prompt: „Etapa A1 din docs/CLICK-GUIDE-AUTO.md.”
- **A2. Harta de tempo și de măsuri** (`trackMap`, secțiunea 4): server, grilă, riglă, worklet-ul click-ului, setlist
  (5.6). Încă fără detectare automată: se poate scrie de mână și vine din .als. Prompt: „Etapa A2 …”
- **A3. Analiza** 6.1–6.4 (bătăi + tempo cu schimbări) în Worker, cu cache; click-ul din pachet ca scurtătură (5.2).
  Prompt: „Etapa A3 … verifică pe cântările din 8.2.”
- **A4. Timpul 1 și măsura** (6.5), cu măsura neregulată din „Să răsune cântări” ca test real. Tot aici R9 din 6.7.
  **Făcut 2026-12-09** (vezi 6.5 și 6.7).
  (repetările aliniate timp cu timp: măsurile de 2/4, ca în Noel). Prompt: „Etapa A4 …”
- **A5. Totul la încărcare:** după import, un mesaj discret „Fac Click și Guide? (1–3 min)” → analiza → propunerea
  (5.4) → randarea (5.5) + pre-roll. O setare „Fă-le singur la încărcare” (oprită implicit). Unealta AI
  `guide_from_recording` folosește același drum, iar cue-urile se pun după 6.7 (toate regulile; ținta 64/84 din 8.2). Prompt: „Etapa A5 …”
  **Făcut 2026-12-09:** „Click + Guide” (butonul, asistentul și întrebarea la încărcare) → propunerea în `#cuePop`
  (tempo, măsura, timpul 1 cu ± un timp, pre-roll, secțiunile cu motivul) → „▶ Ascult cu click-ul nou” / „✓ Pune-le”.
  Întrebarea la încărcare și setarea „Click + Guide singur” au fost scoase în aceeași zi (A5b). Pre-roll: `trackMap.preroll` + vocea primei secțiuni
  peste numărătoare. Nefăcut: corectarea tempoului și a măsurii din propunere, „Anunță echipa” (5.6).
- **A5b. Structura și slide-urile singure (2026-12-09, cerința proprietarului):** „Automat când am integrat un track
  nou … by default, rapid, fără comandă.” La orice import pe o cântare fără slide-uri puse (pachet .zip, .als, un fișier)
  pornește Auto cu „pune”: secțiunile din Guide/Cues (doar anunțurile ascultate), altfel din vocea cântată, altfel din
  muzică; apoi slide-urile pe voce (`lyric-align.js`). Se salvează direct; un mesaj spune câte secțiuni și slide-uri,
  ce n-a fost destul de sigur (nepus) și are „Anulează”. Nu pornește cât cântă ceva sau cât cântarea e pe ecran
  (așteaptă ■); o dată pe cântare și set de track-uri; semnele puse de mână rămân. Setarea „Structura și slide-urile
  singure la încărcare” (pornită) îl poate opri; butonul Auto arată în continuare lista de bifat.
- **A6. Validarea:** 8.2 pe toate 7, apoi 8.3 cu proprietarul; reglaje la praguri.
  **2026-12-10:** partea fără proprietar făcută pe 13 cântări (vezi `docs/PLAN.md`, A6): 37/74 secțiuni la ± 1 s.
  **2026-12-12:** 6.7 (`planSections`) încercat și în Auto: fără câștig, cu ~35% mai lent, deci lăsat deoparte. În
  Auto semnul e deja începutul secțiunii, așa că mutarea spre „unde începe cântatul” o întârzie.

Sunday safety: până la A5, nimic nu se schimbă pentru o cântare care are deja track-uri și nu apasă nimeni butonul.
