# Planul: ce construim mai departe

Fiecare pas de mai jos are un **prompt gata de lipit în Claude Code**. Fă un singur pas o dată. Fiecare pas se termină cu:
teste verzi, captură de ecran verificată, actualizare publicată (`node scripts/publish-update.mjs`), commit și push,
apoi un rezumat scurt în română.

Deciziile de mai jos au fost luate împreună cu proprietarul. Nu le schimba fără să întrebi.

---

## Pasul 0. Duminica de probă (înainte de funcții noi)
Verifică pe aparatura reală tot ce scrie „neverificat” în STARE.md. Eu notez unde se încurcă voluntarii.

> Prompt: „Citește docs/STARE.md. Fă-mi o listă de verificare pentru o duminică de probă, cu pașii pe care îi apăs eu,
> pentru tot ce e marcat neverificat. Apoi, pe rând, după ce îți spun ce n-a mers, repară.”

## Pasul 1. Track-urile (pentru concertul de colinde)
Decizii:
- Fiecare cântare are o **hartă** salvată o dată pentru totdeauna: tempo, ton, măsură și unde începe fiecare secțiune.
  Versurile, track-urile și comenzile vocale folosesc aceeași hartă.
- **AI-ul pe ghidul vorbit** găsește singur track-ul vorbit (nu doar după numele „Cue” sau „Guide”) și ascultă
  „Verse”, „Chorus”, „Bridge”, inclusiv în română. Pune marcajul cu o măsură după anunț, la începutul secțiunii,
  arată secțiunile pe track și voluntarul le confirmă sau le mută dintr-un clic.
  Trebuie reparată descărcarea Whisper, care rămânea la 0%.
- **Cântările fără track**: aplicația își face singură „track-ul” din click, pad și ghid vorbit. Nu se salvează
  audio, doar harta.
  - Ghidul folosește vocea standard („One, two, three, four”, „Chorus”…) din arhiva pe care o dă proprietarul.
    Verifică licența înainte să o incluzi; dacă nu poate fi publică, rămâne doar local, în Documents/Betleem.
  - În timp ce merge click-ul, tastele **1, 2, 3…** pun secțiunile. Maparea se poate schimba, fără conflict cu
    Cmd+1/2/3, care sunt deja folosite. Clic dreapta pe track: „pune Refren aici”.
- **Pad-uri de calitate**, câte unul pe fiecare ton (din fișierele proprietarului), cu trecere lină la cântarea următoare.
- **Un singur folder pentru toate track-urile**, legat de bibliotecă, pe NAS când va exista.
- **Îmbinări**: de exemplu refrenul din „Domnul Miracolelor” urmat de „Tu ești vrednic”. AI-ul le leagă în versuri și
  în track-uri, cu potrivire de ton și tempo.
- Sărituri fluide între secțiuni, cu track-urile pregătite din timp.

> Prompt 1a: „Pasul 1 din docs/PLAN.md, partea cu harta cântării și AI-ul pe ghidul vorbit. Repară întâi descărcarea
> Whisper. Testează pe track-ul de cue din «Domnul Miracolelor» pe care ți-l dau.”
> Prompt 1b: „Pasul 1, cântările fără track: click + pad + ghid din vocile din arhiva <cale>, tastele 1-2-3 și clic dreapta.”
> Prompt 1c: „Pasul 1, pad-uri de calitate din folderul <cale> și folderul unic de track-uri.”
> Prompt 1d: „Pasul 1, îmbinări de secțiuni între cântări, făcute de asistent.”

### Pasul 1+. MD & Track ca DAW de worship (scriptul din 2026-11-25; auditul e în documentul „Reverb · MD & Track”, tabul „Audit și plan DAW”)
Fluxul: IMPORT → ANALIZĂ → ARANJARE → SONG MAP → REPETIȚIE → LIVE. O etapă începe doar când cea dinainte e stabilă pe
Mac mini. Ce schimbă sunetul vine oprit („Motor nou (probă)”) până trece o duminică de probă.
- [x] E1 Audit și diagnoză (test de sincronizare: 8 track-uri, Chromium).
- [x] E2a Pornire simultană + ținere în pas prin viteză (music.js `alignAt`/`keepInStep`, test/music-sync.test.js). Neverificat pe placă.
- [x] E2b Motor cu un singur ceas (`StemEngine` + `stem-worklet.js`), oprit implicit („Motor nou (probă)”). MacBook M1 Pro 16 GB. Neverificat pe placă.
- [x] E2c Încărcarea următoarei cântări în avans; waveform din motor (fără a doua decodare). (etapa 2, 2026-12-02)
- [x] E3 Click în motorul nou (pe eșantion, grid pentru harta de tempo). Harta din Ableton se leagă în E4.
- [x] E4 Song Map (`songmap.js`): bară/beat, încredere, sursă, blocat; cue-urile vechi convertite. ✅ acoperit de auditul din 2026-12-02 (punctele 4, 8–12).
- [x] E5 Arrangement Workspace: snap bară/beat, loop pe secțiune, undo/redo, split/merge secțiuni, grupuri de track-uri. ✅ acoperit de auditul din 2026-12-02 (punctele 4, 8–12).
- [x] E6 Analiza într-un Worker, cu cache pe disc (peaks, BPM, structură); ghid + cue → propunere cu încredere, confirmată de om. ✅ acoperit de auditul din 2026-12-02 (punctele 4, 8–12).
- [x] E7 Versurile urmează Song Map-ul. ✅ acoperit de auditul din 2026-12-02 (punctele 4, 8–12).
- [x] E8 Biblioteca de pe NAS: index, scanare incrementală, potrivire titlu/BPM/ton/durată. ✅ acoperit de auditul din 2026-12-02 (punctele 4, 8–12).
- [x] E9 Comenzi vocale: cuvânt-declanșator, aliasuri, microfonul MD de pe placă. ✅ acoperit de auditul din 2026-12-02 (punctele 4, 8–12).
- [x] E10 MIDI: intrări, MIDI Learn pentru transport/secțiuni/click/loop. ✅ acoperit de auditul din 2026-12-02 (punctele 4, 8–12).
- [x] E11 Rutare cu bus-uri și grupuri ✅ (auditul din 2026-12-02). Rămâne: validare pe aparatura reală, la biserică.

#### Auditul din 2026-12-02: MD&TRACK spre un spațiu de arrangement de worship (nu o clonă de Ableton)
Construiește peste auditul din noiembrie (`docs/MD-AUDIT-DAW.md`), care rămâne valabil. Aici: ce s-a schimbat de atunci,
ce e încă critic și ordinea nouă. **Așteaptă aprobarea proprietarului înainte de etapele 2 și 4** (schimbă structura).

**1. Arhitectura de azi**
| Strat | Unde | Starea |
|---|---|---|
| Transport + ceas | `music.js` `Multitrack` (implicit): un `<audio>` pe track, ceasul = primul track, `keepInStep` prin viteză ±2 %; `StemEngine` + `stem-worklet.js` („Motor nou (probă)”, oprit): un AudioWorklet, un ceas, WSOLA comun, salturi `jumpAt` pe eșantion | două motoare în paralel; cel bun e oprit |
| Click | `Metronome` (look-ahead 120 ms pe ceasul AudioContext, timer 20 ms) sau, cu motorul nou, generat în worklet pe același cadru ca stem-urile; `guide.js` îl randează offline pentru track-ul Click | ✔ sunete la alegere din 2026-12-02 |
| Rutare | `Multitrack.link/routeTrack`: track-uri, Click, Pad, Ghid pe Principal 1-2 / stereo / mono, pe aceeași placă (un singur AudioContext) | neverificat pe placă |
| Secțiuni / hartă | `cues` în secunde pe cântarea din program + `song.guide` în măsuri (track virtual); `beatOffset`, BPM, tempo map din Ableton (`grid`) | două hărți, fără încredere/sursă/blocat |
| Import | `stemFiles` (audio, .zip), `src/ableton.js` `parseAls` (markere, tempo cu rampe, măsura), `trackuri/<cântare>/` | merge; .als real neverificat |
| Analiză | `detectBeat` (music.js), Whisper în `voice.js`, `aiCues` / `aiBuild` în control.html; unelte AI `auto_sections`, `guide_from_recording`, `set_track`, `set_arrangement` (`src/ai.js`) | decodare completă pe firul principal |
| Waveform | `peaksFor` în control.html: `decodeAudioData` pe tot fișierul, peaks în RAM | fără cache, a doua decodare |
| Versuri | `packages/core/src/song.ts` (secțiuni, aranjament, slide-uri); versurile urmează `cues` | nu știu de măsuri |
| Voce | `voice.js` `parseMusicCommand` (listă fixă), microfonul MD din ⚙ Rutare | fără aliasuri configurabile |
| MIDI | `control.html` `onMidi` (intrare, pentru ⚡ Comenzi și DMX „Învață”), `src/macros.js` (notă/CC pe comandă) | fără MIDI Learn pentru transport/secțiuni |
| Telefon | `m.html` prin WebSocket (secțiuni, ▶ ❚❚ ⏹, click cu PIN) | neverificat la biserică |
| Bibliotecă / NAS | `trackuri/` local, backup pe NAS (`server.js`) | fără index, fără scanare incrementală |

**2. Probleme critice (în ordinea riscului pentru duminică)**
1. **Drift și pornire** pe motorul implicit: `<audio>` pe track, fiecare cu stretch-ul lui; corectat prin viteză (15–92 ms la tempo 1,15). Motorul nou rezolvă din construcție, dar e oprit și neverificat pe placă.
2. **Memorie**: motorul nou ține cântarea decodată (~115 MB pe stem stereo de 5 min la 48 kHz; 10 stem-uri ≈ 1,1 GB). Cu cântarea următoare încărcată în avans (E2c) se dublează. Pe Mac mini cu RAM puțin trebuie stream din disc (bucăți) sau Float32 → Int16 (jumătate).
3. **Decodare pe firul principal**: `peaksFor`, `detectBeat`, Whisper decodează tot fișierul în pagină; UI-ul se blochează secunde întregi la import. Trebuie Worker + cache pe disc (peaks pe 256 eșantioane, BPM, analiză), cheie = hash(fișier, mărime, mtime).
4. **Două hărți ale cântării** (`cues` în secunde și `song.guide` în măsuri) + tempo map separat: sursă de desincronizare între versuri, click și track-uri. Song Map unic (E4).
5. **Main thread / CPU**: `control.html` are 6.000 de rânduri; UI-ul face `requestAnimationFrame` cât timp merge track-ul (bine), dar meterele citesc 1 analyser pe track la fiecare cadru; la 16+ track-uri merită un singur worklet de metru.
6. **Latență**: `latencyHint: 'interactive'`; fără compensare a `outputLatency` la desenarea cursorului și la `onBeat` (doar `baseLatency`). La saltul pe măsură, motorul vechi folosește `setTimeout` (până la ±20 ms); motorul nou e exact.
7. **Click pe alt dispozitiv**: imposibil fără derivă (alt ceas). Click-ul separat merge doar pe altă ieșire **a aceleiași plăci** (Mono 3, Stereo 3-4). `rtMet`/`metDev` (ascuns) ar muta tot contextul: de scos în etapa 12.

**3. Ce păstrăm / ce refactorizăm**
- **Păstrăm**: `StemCore` (testat, un ceas), `detectBeat`, `parseAls`, rutarea pe ieșiri, Whisper local, comenzile vocale cu listă fixă, telefonul, ⚡ Comenzi + `onMidi`, `guide.js`, pad-urile.
- **Refactorizăm**: motorul nou devine implicit după duminica de probă; motorul `<audio>` rămâne ca rezervă un timp. MD&TRACK iese din `control.html` în module (`public/md/transport.js`, `songmap.js`, `arrange.js`, `analysis-worker.js`), fără framework. Song Map unic cu migrare automată a `cues`.
- **Nu facem**: clip launching, editare MIDI, efecte/plugin-uri, automatizări: nu sunt cerute pentru worship.

**4. Etapele (fiecare: `npm test` verde, captură pe hub de test, SCHIMBARI, STARE, publicare, commit)**
- [x] (1) Audit (acesta) + **primul patch: sunetele click-ului** (2026-12-02, mai jos).
- [x] (2) **Audio Engine + transport cu ceas central** (aprobat și făcut 2026-12-02): motorul nou implicit (debifat în ⚙ Rutare = motorul vechi, rezervă); stem-urile pe 16 biți în worklet (jumătate din RAM; stereo cu laturi egale ținut o dată); cântarea următoare cu track-uri decodată din timp (schimbarea: ~430 ms → 0 ms pe 3 track-uri de 60 s); waveform din aceeași decodare; cursorul și bătăile compensate cu `outputLatency`. Teste: `test/engine-stage2.test.js`. **Neverificat pe placă / Mac mini.** Rămâne pentru (5): stream din disc pentru cântări foarte lungi.
- [x] (3) **Metronom și sincronizare** (2026-12-02): în banda Metronom → **⋯ Setări**: accent pe 1 (pornit/oprit), subdiviziuni (optimi, triolete, șaisprezecimi, mai încet), click cu track-urile tot timpul / doar la numărătoare / primele 4 sau 8 măsuri, numărătoare de 1–2 măsuri înainte de ▶ (track-urile tac, click-ul numără pe grila cântării, muzica intră pe bătaie; doar cu Motorul nou). Totul în worklet, pe același cadru cu stem-urile (`StemCore.tickAt`, `countIn`); metronomul liber și motorul vechi au aceleași subdiviziuni/accent/intro. Teste: `test/click-stage3.test.js`. Click-ul urmează deja grila Ableton (`grid`); legătura cu Song Map vine în (8). **Neverificat pe placă.**
- [x] (4) **Arrangement Workspace** (aprobat și făcut 2026-12-02). Existau deja: timeline cu rigla în măsuri, grilă bar/beat, secțiuni trase cu snap pe timpi (Alt = liber), zoom, undo/redo pe server (⌘Z, `UNDOABLE` include `setCues`). Nou: **🔁 buclă pe secțiune** (butonul din transport sau clic dreapta pe secțiune; în worklet, pe ceasul audio, cu crossfade; motorul vechi: aproximativ), **waveform cu cache pe disc** (`/api/peaks`, `Documents/Betleem/cache/peaks`, cheia = nume + mărime + dată), **„Anulează”** în mesajul de după mutarea/ștergerea secțiunilor. Teste: `test/md-arrange.test.js`. **Amânat la (8) Song Map:** împarte / unește / dublează secțiuni: azi o secțiune de pe track e legată de slide-urile versurilor (ordinea cântării), așa că trebuie făcute o dată cu harta unică, ca să nu se strice versurile. **Neverificat pe placă.**
- [x] (5) **Performanță** (2026-12-02). Măsurat în browserul aplicației (Chromium, MacBook, 8 track-uri WAV stereo de 5 min, 44,1 kHz), înainte → acum: încărcarea 3,2 s → 1,5 s; cel mai lung blocaj al paginii 211–481 ms → 12–75 ms; blocaje peste 50 ms 6–9 → 0–1. Cauza era `decodeAudioData` (~160 ms pe firul paginii pentru fiecare track), nu conversia. Acum: WAV-urile la frecvența motorului se citesc în `public/stem-prep.worker.js` (`parseWav` + `stemData` din `public/stem-data.js`); celelalte (mp3, altă frecvență) merg pe calea veche. Analiza BPM (`detectBeatOff`) tot în Worker. Meterele: 0,09 ms pe cadru, deci nu le-am schimbat (nu era nevoie de un worklet de metru). Cache-ul pe disc e în etapa 4. Teste: `test/stem-prep.test.js`. **Rămâne de măsurat pe Mac mini** (CPU, RAM, xrun-uri în 2 ore) — în (13)–(15).
- [x] (6) **Analiza Guide și a cue-urilor** (2026-12-02): `public/cue-map.js` `proposeSections` / `proposeFromPauses`: fiecare anunț → secțiunea pe prima linie de măsură după începutul lui (toleranță ¼ de timp), încredere 0–1 cu motive (cuvânt auzit greșit, fără tempo, nu e în versuri, mai scurtă de 2 măsuri, anunț devreme); fără cuvinte → din pauzele ghidului, ≤ 45 %. **Nimic nu se salvează fără om**: lista `#cuePop` cu bife, ● verde/galben/roșu, „▶ Ascult de la prima”, „✓ Pune-le” (cu Anulează). Asistentul (`auto_sections`) deschide aceeași listă. Teste: `test/cue-map.test.js`. Verificat în browserul aplicației pe un ghid generat (calea cu pauze). **Whisper pe un ghid real: neverificat** (descărcarea modelului, problema veche).
- [x] (7) **Structura fără Guide** (2026-12-02): `public/structure.js` (cod propriu; idei: croma, matrice de auto-asemănare, curba de noutate „checkerboard”, Foote 2000): pe măsurile grilei, granițe la cel puțin 4 măsuri, litere pentru părțile care se repetă, nume după reguli (refrenul = partea repetată cea mai tare, strofa, pre-refren, bridge, intro/final), încredere cu motive; rulează în Worker (`structureOff`). Pornește din ⋯ → „✦ Structura din muzică (fără ghid)”, din clic dreapta, sau singur când „✦ Secțiuni automat” nu găsește ghid vorbit. Aceeași listă de confirmare (etapa 6). Teste: `test/structure.test.js` (cântare sintetică). Verificat în browserul aplicației pe cântarea sintetică. **Neverificat pe cântări reale** (acolo regulile vor avea nevoie de reglaj). `.als` rămâne importul existent (⇪ Ableton).
- [x] (8) **Song Map + versurile** (2026-12-02): `public/songmap.js` (`buildCues`, `songMap`, `slideStarts`, `barBeat`). Harta stă în aceleași cue-uri ale cântării (fără migrare; versurile, telefonul, vocea și luminile citesc ce citeau), cu câmpuri noi pe începutul secțiunii: `conf`, `src` (ghid / muzica / pauze / ableton / mana / invatat), `lock`; pe slide: `fix`. Slide-urile unei secțiuni se pun pe linii de măsură; un slide tras de mână (linia subțire) rămâne unde l-ai pus. 🔒 Blochează / Deblochează din clic dreapta: blocată nu se trage și analiza automată n-o mută. Secțiunile sub 50 % apar hașurate („de verificat”); tooltip: măsura, lungimea, sursa, încrederea. Teste: `test/songmap.test.js`. **Neîmplinit, cu motiv:** împarte / unește / dublează secțiuni: track-urile sunt audio fix, deci o secțiune repetată înseamnă salt înapoi în timp real („vamp”), nu o editare a hărții; propun asta ca funcție separată după concert. **Neverificat pe placă.**
- [x] (9) **Biblioteca NAS** (2026-12-02): `src/tracklib.js` (`scanLibrary`, `parseName`, `matchSong`, `wavSeconds`), scanarea într-un worker thread (`src/tracklib-scan.js`, oprită după 60 s dacă NAS-ul nu răspunde). Index în `Documents/Betleem/trackuri.json`; un fișier cu aceeași mărime și dată nu se mai deschide. Folder = cântare (și un nivel mai jos, „Cântare/Stems/”); titlul, BPM-ul și tonul din nume; durata din antetul WAV. Potrivire: titlu, apoi BPM și ton (scor + motive); peste 70 % se leagă, 50–70 % „de verificat”. Folderele locale se leagă imediat; cele de pe NAS se copiază pe calculator, în fundal (`fs.promises`, fișier `.part`, apoi redenumit), doar pentru cântările din program (sau toate, cu „⬇ Copiază tot”). Setarea: 🔒 Securitate → 📚 Track-urile de pe NAS. Teste: `test/tracklib.test.js`. Verificat pe hub de test cu un „NAS” local. **Neverificat pe NAS-ul real** (montare SMB, viteza).
- [x] (10) **Comenzi vocale** (2026-12-02): `public/voice-cmds.js` (`voiceCommand`, `parseAliases`, `describe`): o frază → o comandă dintr-o listă fixă sau nimic; aliasurile de bază (Refren = Chorus, Strofa = Verse, Punte = Bridge, Final = Outro…) + „Cuvintele voastre” (⚙ Rutare) + numele secțiunilor cântării așa cum sunt scrise; comenzi noi: buclă pe secțiune / oprește bucla. Microfonul MD (mereu deschis): cuvântul de pornire („Reverb”, se poate schimba sau opri), cel mult 7 cuvinte, doar transport / secțiuni / buclă / click / mut-solo-volum; ce nu e comandă e ignorat (nu mai ajunge la Asistent). Butonul 🎙: fără cuvânt de pornire, toate comenzile; ce nu e comandă merge la Asistent ca înainte. Pe ecran: „🎙 «…» → ce am înțeles”. Teste: `test/voice-cmds.test.js`. **Neverificat cu microfonul MD real.**
- [x] (11) **MIDI cu MIDI Learn** (2026-12-02): `public/md-midi.js` (`MD_ACTIONS`, `midiPress`, `actionFor`, `usedBy`, `cleanMap`); MD&TRACK → ⋯ → **🎹 Butoane MIDI (Învață)**: ▶/❚❚, ⏹, secțiunea următoare / anterioară, buclă, click, tap tempo, secțiunile 1–8 (la măsură). Harta stă pe calculator (`prefs.mdMidi`). În `onMidi`: învățarea ⚡ / DMX, apoi învățarea MD, apoi acțiunea MD, apoi ⚡ Comenzi și scenele DMX; un buton deja folosit de o ⚡ Comandă, o scenă DMX sau altă acțiune nu se ia (spune unde e). Teste: `test/md-midi.test.js`. **Neverificat cu un controller real** (fereastra și învățarea verificate în browserul aplicației, fără dispozitiv MIDI).
- [x] (12) **Routing audio** (2026-12-02): `public/audio-routes.js` (`GROUPS`, `groupOf`, `routeOf`, `defaultPreset`, `fromLegacy`, `cleanPreset`, `clashes`). Două bus-uri în `Multitrack`: 🔊 Sală (`master`, faderul Master) și 🎧 In-ear (`inearBus`, cu volum și bandă în mixer). Fiecare sursă: sală + in-ear / doar una / nicăieri / direct pe o ieșire. Implicit după grup (Click și ghid → in-ear; Voci, Trupa → amândouă). Placa cu 2 ieșiri: in-ear-ul se pliază în sală, o singură dată. Un preset pe placă (`prefs.audioPresets`, cheia = numele plăcii fără id-ul USB). Rutarea veche (`prefs.routes` / `masterOut`) devine presetul plăcii de acum și se aude la fel. Avertisment pentru o ieșire folosită de două ori. `rtMet` / `rtPad` (click pe alt dispozitiv, alt ceas) scoase. Teste: `test/audio-routes.test.js`, inclusiv legăturile motorului pe un AudioContext simulat. **Neverificat pe placa bisericii.** Tot acum: tempo-ul track-urilor de pe telefon (±1 / ±2 BPM, ↺ original).
- [x] (13) **Optimizare + teste** (2026-12-02). Măsurat în Node (MacBook), 16 stem-uri stereo la 48 kHz, după pornire: blocul mediu 30 → 18 µs (tempo 1) și 41 → 29 µs (tempo 1,15); cel mai lung 0,2–0,5 ms din 2,67 ms; zero blocuri peste 1 ms. Primul bloc al unei cântări poate avea ~3 ms, o singură dată (încălzirea JIT nu l-a scos, deci n-am adăugat-o). Schimbări: `StemCore.hop` cu bufferele căutării făcute o dată și citirea directă a stem-urilor; `render` fără iteratori. `Multitrack.pitchRoute`: pitch-worklet-ul ocolit în tonul original (16 noduri mai puțin). `StemEngine.preload` cu paza de memorie (`memBudget`: o cincime din RAM, maximum 1,5 GB; `fitsAhead`). **🩺 Verificare** în MD&TRACK ⋯ (`public/md-check.js`: `benchEngine` în Worker, `glitchTracker` = ceasul audio față de ceasul peretelui, `verdict`); raportul e salvat prin `POST /api/md-report` în `rapoarte/`. Teste: `test/endurance.test.js` (2 ore de slujbă prin `StemCore`, 8 kHz), `test/md-check.test.js`, `md-arrange` (raportul).
- [x] (18) **↺ Încă o dată: o secțiune repetată live** (2026-12-22, ales de proprietar din „ce mai e de făcut”): partea de „vamp” lăsată la (8). La finalul secțiunii, salt înapoi la începutul ei, de N ori, apoi merge mai departe (`public/md-again.js`, `test/md-again.test.js`). Bara, fila Secțiuni, clic dreapta, telefon, MIDI și voce. Verificat pe hubul de test. **Neverificat pe placă.** Rămân din (8): împarte / unește secțiuni pe hartă.
- [x] (17) **Reverb conduce Ableton** (2026-12-17, cerut pentru concertul din 20 dec): cântarea din program → locatorul din Ableton, ▶ / ⏹ → Play / Stop, note MIDI pe canalul 16 (`public/ableton-out.js`). Rămâne: MIDI Map în Ableton și proba pe cele două Mac-uri (Network MIDI), plus pedala legată direct în Ableton.
- [ ] (16) **Cronologia programului** (pașii 1–5 făcuți, publicată în 2026.12.5.6; rămâne: ascultat pe Mac mini, la biserică) — cerută pe 2026-12-04, publicată în 2026.12.5.6: tot programul pe o axă în MD&TRACK, ca un arrangement (doar logica și fluxul; nimic copiat din Ableton). Oprită implicit (butonul ▦ din bara MD&TRACK, ținut minte pe calculator); oprită = MD&TRACK ca azi. Pași: 1 cronologie + rigle + durate (doar citire) · 2 zoom și derulare · 3 pauze, fade-uri, tăieri · 4 redare prin program + bucla de final (vamp) · 5 click nou.
  - [x] Pasul 1 (2026-12-04): `public/program-timeline.js` (`layout`, `itemLength`, `totals`, `cursorText`, `selectionText`, `barAt`/`barToSec`, `toTrack`/`fromTrack`, `fmtDur`/`fmtGap`, `timeStep`/`barStep`), teste `test/program-timeline.test.js`. Hub-ul trimite `trackSecs` (cel mai lung WAV al cântării, din antet, ținut minte). Panoul `#ptl`: Tot programul / Muzică / Trecut / Rămas, selecția (⇧/⌘ clic: „3 cântări · 5:52”), cursorul („măsura 23.2 · 0:45 în cântare · 1:11:45 în program”), rigla de măsuri pe cântare (fiecare de la 1) și rigla de timp a programului, blocurile (cântări colorate cu ton și BPM; momentele fără track-uri hașurate, cu minutele planificate), pauzele, secțiunile pe fiecare cântare, stem-urile cu forma de undă doar din cache-ul de pe hub (niciodată decodare aici); linia roșie = unde e programul acum (pe jumătatea de secundă care exista deja). Clic pe o cântare = o alege (ca în listă). Verificat pe hub-ul de test (Playwright: 1280 / 1512 / 1920, zi și noapte; un moment pus în Live). **Neverificat pe Mac mini și cu un program cu toate cântările cu track-uri.**
  - [x] Pasul 2 (2026-12-04): zoom și derulare. `clampView`, `zoomAround`, `panBy`, `fitTo`, `reveal` (vederea `{ a, b }` în secunde de program; `null` = tot programul; cel mai aproape 1,5 s = câțiva timpi). Ciupit pe trackpad sau ⌘/Ctrl + rotița = zoom în jurul mouse-ului; rotița sau două degete = de-a lungul programului (doar când e zoom: altfel pagina se derulează ca înainte); tras pe rigle: în jos = mai aproape, lateral = derulare; dublu-clic pe un bloc = zoom pe el (recunoscut în clic, pentru că primul clic redesenează); **Z** sau „⤢ Tot programul” = tot programul. Rigla de măsuri ajunge la timpi (16.2, 16.3…), rigla de timp la secunde; o cântare aleasă în listă vine în vedere cu zoom-ul păstrat; un bloc început în stânga vederii își ține numele lizibil. Se desenează doar ce se vede (blocuri, pauze, rigle, forme de undă; cererile de peaks doar pentru ce se vede), câte un cadru pe mișcare, nimic când stă. Panoul e `overflow:clip` (cu `hidden`, dublu-clicul îl derula singur). Verificat cu Playwright la 1280 / 1512 / 1920, zi și noapte, fără erori.
  - [x] Pasul 3 (2026-12-04): pauze, crossfade, fade-uri, tăieri, fără nimic din fișiere atins. Setările stau pe moment în `it.tl` = `{ gap, trimA, trimB, fadeIn, fadeOut, fill: 'pad'|'nimic' (implicit liniște), padKey, after }`, curățate de `cleanTl` (hub: `updateItem` cu `tl`, UNDOABLE; `plan.js cleanItems` le păstrează când programul e editat în Planificare). Tras de corpul blocului = pauza dinaintea lui (pe secundă; spre stânga, între două cântări cu track-uri = crossfade, cel mult 30 s); marginile = tăieri pe bătaia cântării (marginea stângă urmează mouse-ul: ce tai devine pauză, ca la un clip); colțurile de sus = fade-in / fade-out pe bătaie, desenate ca triunghi; la un moment fără track-uri marginea dreaptă = minutele planificate (pe minut). Alt = fără lipire; Esc în timpul tragerii = nu se schimbă nimic (și NU mai stinge ecranele, cum face Esc în rest); nimic nu pleacă la hub cât tragi: o singură modificare la final, cu „Anulează”. Clic dreapta pe bloc sau pe pauză: pauza în secunde, ce se aude în ea (liniște / pad în tonul cântării / pad în alt ton / nimic automat), crossfade 4 s, anulează tăierile, fără fade-uri. Pauza scrie „1:03 · pad A”, crossfade-ul „✕ 21 s”. Pe blocuri înguste (< 30 px) nu sunt mânere: tot blocul se trage (zoom ca să tai). Verificat cu Playwright la 1280 / 1512 / 1920, zi și noapte, fără erori; teste noi pentru `cleanTl`/`patchTl`/`gapText`/`dragGap`/`dragTrim`/`dragFade`/`dragMinutes`. **Padul, fade-urile și crossfade-ul se aud abia de la pasul 4 (redarea prin program); acum doar se salvează și se văd.**
  - [x] Pasul 4 (2026-12-04): redarea prin program, doar cu cronologia pornită pe acel calculator (oprită = ▶ exact ca înainte; `fadeLevel` nesetat = motorul ca azi). Funcții noi în `program-timeline.js`: `playWindow` (de unde până unde cântă pe track-uri, când începe fade-out-ul), `afterEnd` (la final: așteaptă / trece singură / gata; niciodată singură spre un moment fără track-uri), `cursorToSong`, `vampOf` (bucla de final: cea pusă, altfel ultima secțiune, altfel ultimele 4 măsuri, altfel ultimele 8 s); `it.tl` primește `vamp: { a, b }` (secunde pe track-uri). `music.js`: `fadeTracks(level, secs)` = fade doar pe track-uri (click-ul, padul și ghidul sună mai departe). În pagină: clic pe riglă = cursorul (▶ pornește de acolo; o cântare care cântă: sare în ea la măsură); ▶ ține cont de tăieri și fade-in; la tăietura de final se oprește; clic dreapta pe cântare: „La final se oprește și așteaptă” (implicit) / „trece singură” (↦ pe bloc) și ce secțiune e bucla de final; cu „trece singură”, următoarea (deja decodată) se încarcă, pauza se așteaptă (padul sună doar dacă e pus în pauză și se stinge când intră cântarea; ▶ în pauză = acum, ⏹ = oprește), apoi pornește cu fade-in. Linia albastră = unde sunt track-urile pe axa programului. Butonul „⟲ Bucla de final”: intră la următoarea măsură în bucla de la final (bucla pe secțiune care exista) și se învârte până apeși iar; banda punctată de jos a blocului arată unde e. Verificat pe hub-ul de test cu Playwright (Chrome fără ecran): cursor → ▶ → finalul „Lumina lumii” → „Pauză 3 s cu pad C# → Noel” → Noel pornește singură; bucla 0:50–0:58 se învârte și se oprește; 1280 / 1512 / 1920, zi și noapte, fără erori. **Neverificat cu urechea (Chrome fără ecran n-are boxe): fade-urile, padul din pauză, trecerea. Crossfade-ul NU e suprapunere: motorul ține o singură cântare, deci e fade-out urmat imediat de fade-in (pe cronologie se desenează suprapus, în realitate durează cu suprapunerea mai mult).** Alte porniri decât ▶ din MD&TRACK (comenzi vocale, scurtături) merg ca înainte, fără regulile programului. Din `ableton-ai-stemcell-skill` (MIT) luăm doar modelul: marginile blocului separate de porțiunea din fișier pe care o cântă; o buclă se extinde, nu se copiază; automatizarea pe bucăți (punct la început, punctele din interior mutate, punct la sfârșit).
  - [x] Pasul 5 (2026-12-05): sunetul de click **„Sec (studio)”** în `public/click-sounds.js` (id `sec`, al doilea în listă): o lovitură de lemn tare care se stinge în câteva ms (fără rezonanță, spre deosebire de „Lemn”), un pic de corp dedesubt și zgomot scurt pe atac; pe 1 o cvintă mai sus. Sintetizat, nicio mostră. Apare singur în lista Metronom din mixer; același sunet în metronom, în motorul de track-uri și în track-ul Click din ghid. Test: uscat (> 97% din energie în primele 20 ms), cel mai scurt, accentul mai sus, mai sec decât Lemn. **Neverificat pe placă și în căști.**
  - Punctul 9 (început 2026-12-07): rânduri sub fiecare bloc, pe aceeași axă.
    - [x] Pasul 1 (2026-12-07): **curba de volum a programului** (`it.tl.vol`, pe moment; „〰 Volum”; `Multitrack.setEnv`). Publicată în 2026.12.7.9.
    - [x] Pasul 2 (2026-12-07): **curba de volum pe fiecare track** (`stem.env` pe cântare, secunde de track; „〰 Volum: track-uri”; `Multitrack.stemEnvAt`, la fiecare cadru cât cântă). Publicată în 2026.12.7.12.
    - [x] Pasul 3 (2026-12-07): **ghidul înregistrat sau adăugat ca rând sub cântare**:
      - „🎙 Ghid” pe bloc și în clic dreapta: înregistrare cu microfonul MD, cu reînregistrare de la cursor (doar bucata nouă), fișier de ghid, sau Click + Guide automat (cel din `CLICK-GUIDE-AUTO.md`, nu un motor nou);
      - fișierele: `public/guide-rec.js`, `public/rec-worklet.js`, testul `test/guide-rec.test.js`;
      - publicat în 2026.12.7.16. **Neverificat cu un microfon adevărat** (doar cu microfonul simulat al Chrome).
    - [x] Pasul 4 (2026-12-07, aprobat de proprietar): **bucăți pe track-uri** („✂ Bucăți”):
      - ce faci: muți, scurtezi, tai, scoți, repeți bucăți; readuci track-ul întreg;
      - cum se ține: `stem.src` = originalul neatins, `stem.clips` = `[{ at, a, b }]`, `stem.file` = WAV-ul făcut din bucăți (motorul neschimbat);
      - fișierele: `public/clips.js`, testele `test/clips.test.js` și în `hub.test.js`;
      - publicat în 2026.12.7.17; **neverificat cu urechea.**
- [ ] (17) **Click + Guide automat** (`docs/CLICK-GUIDE-AUTO.md`, început 2026-12-07):
  - [x] A1 (2026-12-07, publicat în 2026.12.7.18): modelul de click și ghid (`public/click-guide.js`, sunetul „Profesional”), folosit de ambele
    butoane Click + Guide; fișierele „00 Click (Reverb).wav” / „00 Guide (Reverb).wav”.
  - [x] A2 (2026-12-07, publicat în 2026.12.7.18): harta de tempo și de măsuri (`song.trackMap`): server, motor (accent pe măsura din hartă),
    riglă, setlist (5.6), importul .als.
  - [x] A3 (2026-12-07, 2026.12.7.23): analiza bătăilor și a tempoului cu schimbări (`public/beat-map.js`), în Worker, cu cache; click-ul
    din pachet ca scurtătură. Pe cele 7 cântări: tempo corect, bătăile 100 % la ±15 ms; măsura 1 bună la 5 din 7 (A4).
  - [x] 6.7 (2026-12-08, 2026.12.8.4): cue-urile pe timpul 1 unde se schimbă muzica, partea 1 (`public/cue-rules.js`: R1, R4–R8);
    regulile în asistent.
  - [x] A4 (2026-12-09): timpul 1 din muzică (`public/downbeat.js`, 6 din 7 față de click), plus R9 din 6.7 (repetările
    timp cu timp: măsurile de 2/4 intră în hartă).
  - [x] A5 (2026-12-09): propunerea (`#cuePop`), pre-roll; tot 6.7. Pe datele din Ableton: 65/84
    cu grila exactă (ținta 64), 59/84 doar din muzică. Rămân: corectarea tempoului / măsurii din propunere, „Anunță echipa”.
  - [x] A5b (2026-12-09, cerința proprietarului): la import, structura și slide-urile se pun singure (fără confirmare,
    cu „Anulează”); înlocuiește întrebarea la încărcare.
  - [~] A6 (2026-12-10, partea fără proprietar făcută): importul automat rulat pe toate cele 13 cântări cu track-uri și
    cue-uri de pe hubul real (cele 7 ale concertului + 6), pe hubul de test 4613 cu o copie a bibliotecii, comparat cu
    cue-urile de pe hubul real (doar citire). Același loc, ± 1 s / ± 2 s:

    | Cântarea | secțiuni (1 s) | secțiuni (2 s) | slide-uri (1 s) | slide-uri (2 s) |
    |---|---|---|---|---|
    | Acum e timpul | 6/7 | 6/7 | 7/8 | 7/8 |
    | Prințul păcii a venit | 11/12 | 11/12 | 23/34 | 26/34 |
    | Lumina lumii | 2/4 | 4/4 | 7/16 | 9/16 |
    | S-a născut Mesia | 3/10 | 6/10 | 11/24 | 16/24 |
    | WHY GOD? | 5/7 | 5/7 | 14/22 | 19/22 |
    | Peste Pământ | 2/6 | 3/6 | 8/21 | 12/21 |
    | Slava pentru împărat | 3/6 | 3/6 | 3/18 | 3/18 |
    | Noel | 2/3 | 2/3 | 2/6 | 2/6 |
    | Apocalipsa | 1/2 | 1/2 | 1/4 | 2/4 |
    | Nimeni nu este ca El | 1/3 | 1/3 | 3/6 | 4/6 |
    | Domnul Miracolelor | 0/1 | 0/1 | 0/2 | 0/2 |
    | O, cine este-acest Copil | 0/7 | 2/7 | 0/12 | 2/12 |
    | Tu mi-ești Lumina | 1/6 | 1/6 | 1/8 | 2/8 |
    | **Total** | **37/74** | **45/74** | **80/181** | **104/181** |

    Reparat pe parcurs: Auto care continua pe altă cântare (dacă alegi alta cât ascultă, nu mai salvează nimic și
    reîncearcă); click-ul înjumătățit la 41,5 BPM de un tempo greșit din bibliotecă („Acum e timpul”: 0/7 → 6/7) și
    cache-ul vechi al hărților (`bm2`); numele din voce câștigă în fața numelui din ghid când vocea cântă clar alt
    fragment; fără versuri unde track-ul Vocals tace. Unde mai greșește:
    - **Referința nu e mereu adevărul:** la „Prințul păcii” vocea cântă de la 15,6 s (Pre-chorus, Chorus), dar hubul
      real n-are slide-uri înainte de 75,7 s; „Domnul Miracolelor” și „Nimeni nu este ca El” au doar 1–3 secțiuni
      marcate pe hubul real (restul „+” de la Auto nu sunt neapărat greșeli).
    - **Secțiunile pe grila 4/4 din click** cad cu 1–3 s după locul ales în Ableton unde muzica se schimbă (Mesia: ordinea
      și numele toate corecte, timpii nu).
    - **Fără Vocals** (Slava, O cine, Tu mi-ești: doar Click + Guide): ghidul lor anunță mai puține secțiuni decât are
      cântarea.

    **2026-12-12, regulile 6.7 în Auto, încercate și lăsate deoparte.** Am pus `planSections` (cu măsurile neregulate
    din A4) și în Auto: fiecare secțiune găsită de ghid sau de voce se mută pe timpul 1 unde se schimbă muzica. Am
    rulat din nou toate cele 13 cântări, pe hubul de test 4613, cu o copie proaspătă a bibliotecii. Referința de pe
    hubul real s-a schimbat între zile (proprietarul a refăcut cue-urile la WHY GOD?, Lumina lumii și S-a născut
    Mesia, iar la „O, cine este-acest Copil” nu mai are semne). De aceea „înainte” e codul de pe master rulat din nou,
    comparat cu aceeași referință din 12 decembrie (62 de secțiuni, 179 de slide-uri pe 12 cântări):

    | | secțiuni (1 s) | secțiuni (2 s) | slide-uri (1 s) | slide-uri (2 s) | timp pe 13 cântări |
    |---|---|---|---|---|---|
    | Înainte (master) | 25/62 | 31/62 | 55/179 | 83/179 | ~35 min |
    | 6.7 în Auto, mutat oricât (± 2 măsuri) | 22/62 | 27/62 | 52/179 | 79/179 | ~48 min |
    | 6.7 în Auto, doar înapoi (≤ 1 măsură) | 24/62 | 31/62 | 54/179 | 83/179 | ~48 min |

    - Mutat în ambele sensuri strică: planificatorul caută locul până la 1,6 măsuri *după* semn (în Click + Guide
      semnul e locul unde începe cântatul). În Auto semnul e deja începutul secțiunii, așa că „WHY GOD?” cădea cu o
      măsură de 6/8 mai târziu peste tot.
    - Doar înapoi nu câștigă nimic (± o secțiune de la o rulare la alta) și face Auto cu ~35% mai lent (încă o
      decodare a muzicii și planul pe fiecare cântare). Proprietarul a cerut Auto „rapid”, deci **nu e pe master**.
      Codul e păstrat în notele sesiunii (`a6-snap-auto.patch`), dacă vrem să-l reluăm.
    - Măsura din click în loc de cea din metronom (6/8 la „Slava”): Slava n-a câștigat nimic, iar WHY GOD? a ieșit cu
      +1 s la fiecare secțiune. Lăsată deoparte.
    - **Fără Vocals:** slide-urile *nu* pornesc toate cu secțiunea: `buildCues` le împarte deja pe măsuri în fiecare
      secțiune (Slava: 27 → 35,8 s, 48 → 53,4 s). Ce greșește e că ghidul găsește doar 3 din 6 secțiuni la Slava și
      1 din 6 la „Tu mi-ești”, așa că ultima secțiune găsită ia toate slide-urile până la final. Împărțirea pe măsuri
      nu poate repara asta. Ce ar ajuta: secțiunile lipsă din pauzele ghidului sau din schimbările muzicii, cu
      numărul de slide-uri din bibliotecă. Neîncercat. Mesajul de după Auto spunea greșit „slide-urile pornesc cu
      secțiunea” și acum e corectat.
    - Mesia rămâne cu 1–3 s întârziere față de referință. Planificatorul nu găsește acolo o schimbare de muzică mai
      devreme, deci asta nu se rezolvă pe măsuri.
    Rămâne cu proprietarul: o privire pe cântările de mai sus și dacă referința de pe hubul real e cea dorită.
- [ ] (14)–(15) **Validare pe hardware**: pe Mac mini, cu placa bisericii, 🩺 pașii 1 și 2 timp de 2 ore cu programul întreg; apoi lista „neverificat” golită (placa, MIDI, microfonul MD, NAS, Whisper pe un ghid real, cântări reale pentru structură). **Trebuie făcută la biserică.**

**Primul patch (2026-12-02): sunetul click-ului la alegere.** `public/click-sounds.js` generează sunetele (fără fișiere,
fără nimic din Ableton): Clasic (bipul de până acum, implicit), Metronom, Lemn, Shaker, Clopoței de Crăciun, Clopoțel,
Tamburină; accent pe 1. Aceleași eșantioane în `Metronome.click` (pornit pe ceasul audio), în `StemCore.renderClick`
(pe cadrul exact al bătăii) și în track-ul Click din `guide.js`. Alegerea: banda **Metronom** din mixer (se aude o
măsură). Unde se aude: selectorul de ieșire din aceeași bandă (Principal 1-2 = sală; Mono/Stereo 3+ = doar căști).
Test: `test/click-sounds.test.js`. **Neverificat pe placa de sunet.**

**Surse (doar inspirație; nimic copiat)**: dawtool (BSD-3, deja citat în `ableton.js`), cwilso/metronome și articolul
„A Tale of Two Clocks” (MIT; look-ahead pe ceasul audio, deja folosit), GoogleChromeLabs/web-audio-samples (Apache-2.0;
AudioWorklet), AbletonOSC (MIT; modelul transport/clip), Cycling '74 Live Object Model (documentație), BBC peaks.js /
waveform-data.js (LGPL-3: doar idei pentru cache-ul de waveform), Rubber Band (GPL), aubio (GPL), essentia.js (AGPL): doar
idei. `ableton-ai-stemcell-skill` (MIT): idei pentru pipeline pe etape cu marcaj „gata”, câmpuri de încredere, planul de
aranjament în JSON; prea greu pentru hub (PyTorch, ~700 MB modele). Detalii: nota de cercetare a sesiunii.

## Pasul 2. Lumini (concertul de colinde)
Decizii:
- Fără o a patra zonă. Un tab **„Fundaluri | Lumini”** cu scene (Închinare, Predică, Aprins), cu trecere lină între
  ele, legate de slide-uri sau de secțiuni.
- Prin **MIDI pe cablul USB**, către dimmer-ul Eurolite (modelul exact se află la biserică). DMX vine mai târziu,
  printr-o interfață USB-DMX ieftină.
- Fără aplicații de lumini cumpărate.

> Prompt: „Pasul 2 din docs/PLAN.md. Dimmer-ul e Eurolite <model>, primește MIDI <ce scrie în manual>.”

### Pasul 2+. Lumini DMX native (aprobat de proprietar pe 2026-12-01)
Ținta: tabul 💡 Lumini crește într-un motor de lumini DMX al lui Reverb (Art-Net și sACN, mai târziu USB-DMX), care
merge local, fără internet și fără AI la rulare. Nu e o aplicație nouă și nici a patra zonă: același tab, aceleași
legături pe momente și secțiuni, aceleași ⚡ Comenzi.

#### Auditul: ce există azi
| Ce | Unde | Ce înseamnă pentru motor |
|---|---|---|
| Scene MIDI (CC cu fade, notă, program), „🎓 Învață” | `public/lights.js`, `control.html` ~3755–3865, `server.js` `saveLightScene`/`lightScene`/`linkLight` | Le păstrăm neatinse și merg mai departe. Devin o ieșire „MIDI” lângă DMX. |
| Trimite doar calculatorul bifat „Lumini de pe acest calculator” | `control.html` `ltFollow` (Web MIDI în pagină) | DMX-ul se trimite din **hub** (Node), nu din pagină. Merge cu pagina închisă și nu mai depinde de bifă. |
| Scena pe moment (`it.light`) și pe secțiune (`song.lights[eticheta]`) | `server.js` `linkLight`, `snapshot().setlist[].lights` | Le refolosim pentru scenele DMX: aceeași cheie, deci nu e nevoie de migrare. |
| Art-Net într-o comandă ⚡ („1=255, 10-12=0”, „Testează”) | `src/macros.js` `artDmx`, `dmxValues`, `sendOut` | Rămâne, pentru valori brute. Adăugăm acțiunea „💡 Scenă DMX” / „Blackout”. Pachetul ArtDMX trece în modulul nou și e testat. |
| ⚡ Comenzi cu notă MIDI / tastă / oră; comandă pe moment și pe slide | `macros.js` `cleanMacro`, `liveTriggers`; `control.html` `midiOn` | **Ableton → lumini**: Ableton trimite note MIDI (bus IAC) → ⚡ Comandă → scenă. Nu e nevoie de cod MIDI nou în Node. |
| Indicații 🎬 pe echipe (inclusiv Lumini) și acte | `src/plan.js` `cleanItems` (`cues`, `act`), `public/regie.js` | O indicație „Lumini” poate avea și o scenă: „la 2 min: Scena Act II”. Opțional. |
| Secțiunile cântării, numele standard (Verse, Pre-Chorus, Chorus…) | `packages/core/src/song.ts` `parseSong`, `arrange`, `standardLabel` | O scenă pe „Chorus” prinde orice refren repetat (regula se pune o dată). |
| Asistentul (TOOLS + `runTool`, Claude / Ollama) | `src/ai.js` | Unelte noi pentru lumini, care trec prin aceeași validare ca butoanele. |
| Hub-ul rulează în procesul Electron | `apps/desktop/main.cjs` (import `server.js`) | Bucla DMX (UDP) rulează în hub. Nu are nevoie de permisiuni Electron. USB-DMX vine mai târziu. |
| Starea live se salvează (`live-now.json`) | `server.js` `liveSave`/`liveRestore` | Scena activă și blackout-ul se salvează la fel, deci după o repornire luminile revin unde erau. |

Decizii vechi care rămân: fără aplicații de lumini cumpărate, fără o zonă nouă, MIDI-ul Eurolite continuă să meargă.
Se schimbă decizia „DMX mai târziu, prin USB-DMX”: **DMX acum, prin rețea** (Art-Net/sACN); USB-DMX vine după.

#### Arhitectura (fișiere noi, separate de cele pe care lucrează alte sesiuni)
```
apps/local-hub/src/lights/
  transport.js   interfață comună: open/send(universe, 512 octeți)/close/status; Art-Net (ArtDMX + ArtPoll),
                 sACN E1.31 (unicast + multicast 239.255.x.y), „Simulat” (nimic pe rețea, doar starea), USB-DMX (faza 9)
  fixtures.js    profile: producător, model, moduri, canale (tip, octet fin, intervale cu funcții); profile generice
                 (Dimmer, RGB, RGBW, RGBA, RGBWW, CMY, Moving head simplu); import QLC+ .qxf și OFL .json; validare
  patch.js       fixture + mod + univers + adresă; suprapuneri, depășire 512, limite pe canal (ex. dimmer max 80%)
  groups.js      grupuri (un fixture poate fi în mai multe), ordine pentru efecte
  scenes.js      scenă = valori pe fixture/grup (dimmer, culoare, poziție, gobo…), fade in/out, delay; presete;
                 efecte (chase, puls, curcubeu) cu viteză, direcție, fază; serializare
  engine.js      mixerul: straturi automat < scenă < override manual < blackout (stratul de sus câștigă pe fiecare
                 canal: o scenă apăsată arată exact ce are ea; ce nu atinge rămâne din automat);
                 fade-uri; o buclă 40 Hz doar cât e mișcare, altfel retrimite 1/s (keep-alive); stare sigură
  index.js       legătura cu hub-ul: comenzi WS (validate), stare în snapshot(), salvare în lights.json
apps/local-hub/test/lights-*.test.js
```
- **Unde stau datele:** `Documents/Betleem/lights.json` (fixture-uri, patch, grupuri, scene, presete, setări de ieșire).
  Nu intră în library.json, ca să nu crească fișierul cântărilor și să nu urce în sincronizarea online. Legăturile
  rămân pe moment (`it.light`) și pe cântare (`song.lights`), ca acum.
- **Modurile, clar separate:** ✎ Editare (nimic pe ieșire), 👁 Previzualizare (doar pe harta din ecran și în
  Simulat), 🔴 Live (ieșirea reală), 🤖 Automat (urmează programul și secțiunile; un buton îl oprește).
- **Prioritate:** Blackout > Override manual > scena apăsată > automat. Un fader manual rămâne până la „Eliberează”.
- **Siguranță:** Blackout mereu vizibil (și tastă / notă MIDI); „Stop efecte”, „Stop automat”; nicio valoare nu iese
  dacă patch-ul nu trece validarea; o eroare de rețea nu oprește hub-ul (se scrie în erori.log, iar starea arată
  „ieșire căzută”); după o repornire reia ultima scenă (sau rămâne stins, cum alege liderul).
- **AI:** unelte structurate (listează fixture/grupuri/scene, creează/editează/duplică/șterge scene, presete, efecte,
  atribuie pe secțiuni/momente, previzualizează, validează). Lucrează doar cu fixture-urile și canalele din patch
  (dacă nu există, refuză), creează în Editare / Previzualizare, iar pe Live trimite doar omul sau o legătură aprobată.
- **Interfața:** în tabul 💡 Lumini, stilul Reverb (glass, butoane mari): rândul de scene, Blackout roșu fix, faderul
  „Master”, starea ieșirii (● Art-Net 2.0.0.10 · 40 pachete/s), scena activă, „Manual peste automat”. Patch-ul,
  biblioteca și harta universurilor sunt într-o fereastră „⚙ Instalația de lumini” (pentru lider).

#### Dependențe
- Fără pachete npm noi. Art-Net și sACN sunt UDP simplu (`node:dgram`); importul .qxf e XML mic, citit ca în ableton.js.
- USB-DMX (faza 9): Enttec DMX USB Pro și clonele (Eurolite USB-DMX512 PRO) se scriu ca port serial
  `/dev/cu.usbserial-*`; Open DMX (fără „Pro”) cere temporizare de break și nu promitem că merge. Alternativa e Web Serial din
  Electron, cu permisiune în `main.cjs`.
- Ce trebuie de la tine: lista aparatelor (model, câte, ce mod DMX), ce primește DMX la biserică (un nod Art-Net /
  sACN, o consolă, un dimmer Eurolite cu DMX?) și cum vin comenzile din Ableton (note MIDI pe un track? pe ce canal?).

#### Riscuri
1. **Timpul:** concertul e pe 20 decembrie (19 zile). Tot ce e în specificație nu încape sigur până atunci. Propun ca
   fazele 1–6 să fie gata pentru concert, iar restul după.
2. **Hardware-ul necunoscut:** fără un nod sau o interfață pe rețea, DMX-ul nu ajunge nicăieri. Mod Simulat de la
   început; prima probă reală cât mai devreme (faza 2).
3. **Rețeaua:** Art-Net pe broadcast poate încărca Wi-Fi-ul. Folosim unicast spre nod, iar broadcastul doar dacă îl
   alegi tu. sACN multicast cere switch cu IGMP; dacă nu merge, trecem pe unicast.
4. **Resursele Mac-ului (sunet + stream):** bucla rulează doar cât e mișcare. Măsor CPU-ul la 4 universuri.
5. **Duminica:** totul vine oprit („Lumini DMX: oprit”). Scenele MIDI de azi nu se ating.
6. **Lucrul în paralel:** `server.js`, `control.html` și `ai.js` sunt atinse și de sesiunea „Asistent vocal”. Codul meu
   stă în `src/lights/` și `public/lights-dmx.js`; în fișierele comune pun doar câteva legături mici, după ce mă
   coordonez cu ea.
7. **Importul de profile:** QLC+ și OFL au multe variante. Importăm ce înțelegem și arătăm clar ce nu am înțeles. Nu ghicim.

#### Fazele (mici, fiecare cu `npm test` verde, captură pe hub de test, SCHIMBARI, publicare, commit)
- [x] **F1 Miezul, fără interfață** (2026-12-02, `src/lights/`, `test/lights-core.test.js`, 13 teste; nelegat încă de hub). `transport.js` (Art-Net, sACN, Simulat), `fixtures.js` cu profile generice,
  `patch.js` cu validare, `engine.js` (straturi, blackout, fade). Teste: pachet ArtDMX și sACN octet cu octet,
  mapare canale (16-bit, RGBW), suprapuneri / adrese, HTP/LTP, fade, blackout, transport căzut și revenit.
- [x] **F2 Ieșirea și patch-ul în aplicație** (2026-12-02, verificat în Simulat; neverificat pe aparatura reală). `lights.json`, comenzi WS (doar operator/lider), „⚙ Instalația de lumini”:
  ieșiri (Art-Net IP / sACN / Simulat), adaugă fixture din bibliotecă, univers + adresă, harta universurilor,
  „Identifică” (flash), test de canal, limite. **Prima probă pe aparatura reală.**
- [x] **F3 Scene, grupuri, panoul live** (2026-12-02, verificat în Simulat; neverificat pe aparatura reală). Editor de scenă (grup/fixture → dimmer, culoare, fade in/out, delay),
  presete de culoare, panou live (scene mari, Blackout, Master, override, starea ieșirii). Scenele MIDI apar alături.
- [x] **F4 Automat pe program și pe secțiuni** (2026-12-02, verificat în Simulat; trecerea e cea a scenei, nu una per legătură). Aceleași legături ca azi (moment, secțiune; secțiunile repetate
  refolosesc scena), tranziția per legătură, „Stop automat”, „Manual peste automat”; restaurare după repornire.
- [x] **F5 ⚡ Comenzi și Ableton** (2026-12-02; verificat în Simulat; nota MIDI din Ableton neverificată; indicația 🎬 Lumini cu scenă amânată, legătura pe moment face același lucru). Acțiunile „💡 Scenă DMX”, „Blackout”, „Stop efecte”; Ableton → notă MIDI →
  comandă → scenă (cu „Învață”); indicația 🎬 Lumini cu scenă. Probă cu set-ul de concert.
- [x] **F6 Efecte de bază** (2026-12-02, verificat în Simulat). Chase, puls, curcubeu pe grup: viteză, direcție, fază; „Stop efecte”. **Ținta pentru 20 dec: F1–F6.**
- [x] **F7 Biblioteca de profile** (2026-12-02; importul testat cu exemple mici în formatele QLC+ și OFL, nu cu fișierele reale ale aparatelor). Import QLC+ .qxf și OFL .json, editor de profil (canale, intervale, roată de
  culori, gobo, shutter/strobe), validare înainte de Live; pan/tilt cu presete de poziție.
- [x] **F8 Unelte AI** (2026-12-02; încercat cu Ollama qwen3:8b pe hub-ul de test). Uneltele de mai sus în `ai.js`, cu teste că AI-ul nu poate folosi canale/fixture-uri
  inexistente și nu poate trimite pe Live nevalidat.
- [x] **F11 Instalația Betleem și zonele pe voce** (2026-12-22; verificat în Simulat, neverificat pe nodul real, care încă nu e cumpărat). Butonul „📥 Instalația Betleem” din ⚙ Instalația DMX pune cele 8 aparate (Sala 1, Fundal 3–4, Față 5–8, Bare LED 17), 6 grupuri și cele 33 de scene de pe pupitru, cu aceleași note; cu Lumini DMX pornite, nota unei scene merge la scena DMX, nu pe cablu. Pe voce: „aprinde / stinge sala | scena | fundalul | fața | barele”, „X la 40%”, „X mai tare / mai încet”, „aprinde toate luminile”, „luminile după program”. Nodul recomandat: Eurolite DXT PoE Art-Net Node I.
- [ ] **F9 USB-DMX.** Enttec USB Pro și compatibile, prin aceeași interfață de transport; listă clară cu ce e verificat.
- [x] **F10 Documentație** (2026-12-09). [`docs/LUMINI.md`](LUMINI.md): hardware, Art-Net, sACN, patch, profile, scene, automat, ⚡ Comenzi, fluxul AI, date, roluri, limitări; STARE la zi.

#### Întrebări pentru tine (înainte de F2)
1. Ce aparate de lumini sunt (model, câte, câte canale / ce mod) și ce primește DMX (nod Art-Net/sACN, consolă, USB)?
2. Din Ableton: luminile vin ca note MIDI (ce track, ce canal), sau Ableton trimite el însuși DMX și Reverb doar urmează?
3. Ești de acord cu ordinea: F1–F6 până pe 20 decembrie, F7–F10 după concert?

> Prompt: „Pasul 2+ din docs/PLAN.md, faza F<n>. Aparatele sunt <listă>, nodul DMX e <model/IP>.”

## Pasul 2++. Zone pe calculatoare: Planificare · Proiecție · MD&TRACK · Lumini (cerut pe 2026-12-02, AȘTEAPTĂ APROBAREA)
Cerința: „Reverb are patru zone. Când alegi una pe un calculator, resursele lui se concentrează doar pe ea; comenzile nu
rulează pe un PC care nu le poate duce (dacă poate, e ok).”

#### Auditul: cum pornesc lucrurile azi (2026.12.2.9)
| Ce | Unde rulează | Când pornește | Ce consumă degeaba azi |
|---|---|---|---|
| **Hub-ul** (`src/server.js`) | pe fiecare calculator cu Reverb (Electron îl pornește mereu, port 4545) | la pornire | puțin: biblioteca în memorie, UDP la 3 s, actualizări |
| **Programul** (ce e pe ecran, setlist) | pe hub-ul pe care lucrezi. Un al doilea calculator se „conectează” la primul (🖥 → Conectează, `joinPc`, `betleem.join`): pagina de control vine atunci de la primul, deci un singur program | — | — |
| **Ecranele** (`main.html`, `stage.html`) | ferestre Electron (`openOutput` în `apps/desktop/main.cjs`), pe calculatorul care le deschide | singure, când apare ceva pe ecran și e un monitor în plus (`screensUp` în control.html), sau F2/F3 | două ferestre pe tot ecranul cu fundaluri video, pe orice calculator cu monitor în plus |
| **Audio MD&TRACK** (`public/music.js`) | în pagina de control (Web Audio), pe calculatorul pe care e deschisă | **imediat la deschiderea paginii**: `new Pad()`, `new Metronome()`, `new Multitrack()` (control.html ~3646), cu 2 `AudioContext`, worklet-uri, pad-urile decodate după 2 s, `mdTell` la 500 ms | firul audio pornit și pad-urile în RAM și pe un calculator de planificare |
| **Telefonul → MD&TRACK** | hub-ul trimite comanda `md` la toate paginile; răspunde doar pagina cu track-uri încărcate (`mdHere`) | — | deja e o „rutare” simplă: o refolosim |
| **Lumini DMX** (`src/lights/*`) | pe hub (Node), Art-Net/sACN prin rețea | doar dacă liderul a pornit ieșirea (`cfg.on`); cadre dese doar în tranziții/efecte, altfel un cadru de menținere | foarte puțin; e ușor |
| **Lumini MIDI** (vechi, `public/lights.js`) | în pagina de control (Web MIDI) | la prima scenă | — |
| **⚡ Comenzile** (`src/macros.js`, `runMacro`) | pe hub: ecrane, mesaje http/udp/osc/tcp/Art-Net, scene DMX; acțiunea `audio` merge la pagina cu muzica | la apăsare / la oră / la slide | — |
| **Asistentul** (`src/ai.js`, `src/quick.js`) | pe hub; comenzile scurte fără AI (quickRoute), restul la Claude (internet) sau **Ollama** (`ollamaUrl`, implicit `localhost:11434`) | la mesaj | Ollama ține modelul (câțiva GB RAM) 30 min după ultima întrebare (`keep_alive: '30m'`) |
| **Voce** (`public/voice.js`) | în pagină; în Electron, Whisper (transformers.js) | doar la primul „ține apăsat” | — (deja leneș) |
| **Găsirea în rețea** | UDP 45454, la 3 s: `{id, name, church, port, version}` → `peers` / `/api/peers` | mereu | — |
| **Ușile „Ce faci astăzi?”** (Planificare / Proiectez / MD&TRACK / Toate) | pagina de control, ținute minte în `localStorage` (`betleem.mode`) | la pornire | schimbă doar ce se vede, nu ce rulează |
| **🎨 „Ce folosiți”** (`brand.off`: md, lumini, lideri, voluntari, asistent) | pentru toată biserica: ascunde peste tot | — | ascunde, dar nu oprește motoarele |

Concluzii:
1. Cel mai greu sunt: **motorul audio** (pornit pe orice calculator cu pagina Live deschisă), **ecranele** (video pe tot
   ecranul) și **AI-ul local** (Ollama). Luminile DMX sunt ușoare.
2. Avem deja „un singur program, mai multe calculatoare” (conectarea 🖥), găsirea prin UDP și o rutare pentru MD&TRACK.
   Zonele cresc din acestea (regula de aur: extindem, nu facem un al doilea sistem).
3. `apps/desktop/main.cjs` și `preload-control.cjs` **nu** vin prin actualizări (doar hub-ul vine). Deci totul se face în
   hub și în pagini; Electron rămâne cum e (folosim `bnc.openScreen`, care există).

#### Cum va fi (propunerea)
- **Un creier, mai multe mâini.** Programul stă pe calculatorul principal (cel cu ecranele, de obicei Mac mini). Celelalte se
  conectează la el ca azi. Fiecare calculator își alege **zonele** (una sau mai multe); alegerea stă în
  `Documents/Betleem/settings.json` → `zones`, pe acel calculator (nu pe biserică; 🎨 „Ce folosiți” rămâne pentru biserică).
- **Implicit: toate zonele** = exact ca azi. Nimic nu se schimbă până nu alegi tu. Duminica nu se strică.
- **Doar ce trebuie pornește** (în pagina de pe acel calculator):
  - *Planificare*: deschide Planificarea; fără ecrane, fără motor audio, fără DMX.
  - *Proiecție*: ecranele pornesc doar aici (`screensUp`/F2/F3).
  - *MD&TRACK*: motorul audio (`Pad`, `Metronome`, `Multitrack`/`StemEngine`) se creează doar aici, abia când e nevoie
    (leneș), iar `mdTell` merge doar cu track-uri încărcate. Restul calculatoarelor nu au `AudioContext` deloc.
  - *Lumini*: ⚙ Instalația DMX, panoul live, Lumini MIDI. Ieșirea DMX rulează pe hub-ul principal (e ușoară și programul e
    acolo); se mută pe calculatorul de lumini doar când vine USB-DMX (F9). Vezi întrebarea 3.
- **Comenzile merg la calculatorul potrivit.** Fiecare pagină își spune hub-ului la conectare: „sunt calculatorul X, am zonele
  Y”. Hub-ul are o singură funcție `cineFace(zonă)` (fișier nou `src/zones.js`): ⚡ acțiunea `audio`, telefonul → MD&TRACK,
  indicațiile 🎬 și uneltele Asistentului care cer o zonă merg la pagina care are zona. **Dacă nimeni nu o are** (sau e
  offline): se face local, cu avertisment vizibil („⚠ Niciun calculator nu are MD&TRACK: am pornit aici”). Duminica nu se
  oprește. Un calculator marcat „poate duce” pentru o zonă o preia ca rezervă.
- **Asistentul (Ollama)** rulează pe calculatorul ales ca „poate duce AI”; celelalte trimit întrebarea la el
  (`ollamaUrl` = adresa lui din rețea, aleasă dintr-o listă, nu scrisă de mână).
- **Capacitate** (o verificare, nu ghicit): RAM, nuclee, încărcare (Node `os`), monitoare (`/api/displays`), ieșiri audio
  (`enumerateDevices` în pagină). Propune, de ex.: Proiecție doar cu monitor în plus; MD&TRACK cu ≥ 8 GB și ieșire audio
  (interfață); AI local cu ≥ 16 GB. Tu decizi; propunerea doar se bifează.
- **Starea într-un singur loc:** fereastra 🖥 existentă devine „🖥 Calculatoarele”: un rând pe calculator, cu zonele lui,
  online/offline, capacitatea și „poate duce”. Bucla UDP adaugă `zones` și un rezumat de capacitate la ce trimite deja.

#### Fazele (fiecare: `npm test` verde, două hub-uri de test, captură, SCHIMBARI, publicare, commit)
- [x] **Z1 Zonele și starea.** (2026-12-02) `src/zones.js`, `public/zones.js`, `test/zones.test.js`; zonele în
  `Documents/Betleem/zone.json` (nu în settings.json: Electron îl rescrie); `/api/zones` (citire cu CORS, scriere doar pe
  acel calculator); UDP cu zone + RAM/nuclee; în 🖥 bifele și tabelul. Fără schimbări de comportament.
- [x] **Z2 Doar ce trebuie pornește.** (2026-12-02) Ușile „Ce faci astăzi?” arată doar zonele calculatorului (+ ușa
  💡 Lumini, care deschide panoul de lumini); cu o singură zonă intră direct; o ușă ținută minte care nu mai e zona
  calculatorului nu se mai deschide singură. Track-urile se încarcă singure doar cu zona MD&TRACK (`mdOn()` în
  `syncMusic`); deschis de mână pe alt calculator, motorul pornește cu avertisment. Ecranele se deschid singure doar cu
  Proiecție (`screensUp`; F2/F3 merg oricum). Măsurat: vezi SCHIMBARI. Rămas pentru Z3/Z4: Lumini MIDI („Lumini de pe
  acest calculator”) și „Muzica se aude de pe acest calculator” sunt încă bife separate, pe calculator; le leg de zone acolo.
- [x] **Z3 Rutarea comenzilor.** (2026-12-02) Fiecare pagină de control trimite hub-ului `iam` (calculatorul și zonele lui);
  `pickTargets(pagini, zonă)` + `zoneSend()` în server.js: comanda MD&TRACK (telefon, Asistentul „✦ Secțiuni automat”) merge
  doar la paginile calculatorului cu zona; altfel la cel care „poate duce”; altfel aici (paginile de pe acest calculator),
  care pornesc singure motorul (`wake`), cu avertisment la operatori (cel mult o dată pe minut, scris și în erori.log).
  Doar pagini vechi (fără `iam`) = ca înainte, la toate. În 🖥 apar și calculatoarele conectate la program (merge și fără UDP).
  **Ce nu am rutat și de ce:** ⚡ `audio` (muzica dinainte de serviciu) rămâne pe bifa „Muzica se aude de pe acest
  calculator”, Lumini MIDI pe „Lumini de pe acest calculator” (sunt legate de un cablu, nu de o zonă); ecranele, luminile
  DMX, ⚡ și uneltele Asistentului lucrează pe programul din hub, deci se văd peste tot fără rutare; 🎬 indicațiile
  sunt date în program (se văd la toți); vocea rulează pe calculatorul la care vorbești. AI-ul local (Ollama) → Z4.
- [x] **Z4 Capacitatea.** (2026-12-02) În 🖥, sub bife: „Ce poate duce acest calculator” (`suggestZones` în
  public/zones.js: monitoare din aplicație, RAM, ieșiri audio din pagină, încărcare) cu ✓ / ✕ / ? și motivul, plus
  „Bifează propunerea” (tu decizi). „AI-ul local al Asistentului rulează pe …”: o listă cu calculatoarele (și RAM-ul lor)
  care scrie `ollamaUrl`, și „Verifică” (`/api/zones/ollama`), care spune ce modele are sau ce trebuie făcut acolo.
- [x] **Z5 Documentație.** (2026-12-22) `docs/ZONE.md`: ghidul pentru voluntari (ce zonă are fiecare calculator duminica,
  cum alegi, ce înseamnă mesajele), proba pe calculatoarele reale și partea tehnică. **Rămâne:** proba la o repetiție.

#### Fișiere și coordonare
- Noi: `src/zones.js`, `public/zones.js`, `test/zones.test.js`.
- Legături mici în fișiere comune, anunțate înainte în notele comune: `src/server.js` (UDP, `/api/zones`, sesiuni),
  `public/control.html` (🖥, `screensUp`, locul unde se creează motorul audio, ~3646), `src/macros.js` (acțiunea `audio`),
  `src/ai.js` (zona fiecărei unelte; după ce sesiunea Lumini termină F8). `public/music.js` nu îl ating: crearea leneșă e
  în control.html, cu acordul sesiunii MD&TRACK.

#### Riscuri
- Calculatorul cu zona cade în timpul slujbei → comanda se face local cu avertisment (nu se pierde nimic).
- Rețeaua blochează UDP (unele Wi-Fi-uri) → zonele se văd tot prin conectarea 🖥 (pagina spune hub-ului zonele ei).
- Electron vechi pe un calculator: totul e în hub și pagini, deci merge și fără aplicație nouă.

#### Întrebări pentru tine (înainte de Z1)
1. Duminica: care calculator ce zonă are? Propunerea mea: **Mac mini = Proiecție + Lumini** (și programul),
   **MacBook = MD&TRACK** (+ Planificare). E bine?
2. Ești de acord ca implicit să fie „toate zonele” (ca azi), până alegi tu pe fiecare calculator?
3. Ieșirea DMX: rămâne pe calculatorul principal (ușoară, programul e acolo) sau o vrei chiar pe calculatorul cu zona
   Lumini? A doua e mai multă muncă și contează doar cu USB-DMX.
4. Asistentul (Ollama): pe ce calculator să ruleze AI-ul local?

> Prompt: „Pasul 2++ din docs/PLAN.md, faza Z<n>. Răspunsurile mele: …”

## Ghidul aplicației (cerut 2026-12-07)
- [x] Bun venit + pas cu pas, pe calculator (Ajutor → 🧭) și telefon (butonul Ghid). Se poate sări. `public/tour.js`.
- [ ] Mai târziu: pași pentru MD&TRACK și Planificare pe calculator (deschid ușa lor înainte de pas).

## Maturizarea (auditul din 7 dec.: docs în artifact „Reverb – auditul codului și planul de maturizare”)
- [x] Etapa 1 (noaptea de 7 dec.): poarta de publicare, întoarcerea automată, erorile în erori.log, copiile vechi.
- [x] Din etapa 2: verificarea dinaintea slujbei (cu track-uri, singură), cântările-titlu din program, CCLI după ecran,
      fundaluri premium.
- [x] Etapa 2 rest (2026-12-10): piesele noi primesc marcajele și slide-urile la import (Auto singur); cântările din
      program cu track-uri dar fără slide-uri (venite de pe alt calculator, puse înainte) le primesc în orele libere:
      după 5 minute fără atingere, nimic live, nimic pe ecran, una câte una, fără buclă de verificare. Piesele vechi din
      bibliotecă care nu sunt în niciun program nu sunt analizate (n-au nevoie de slide-uri până intră într-un program).
- [ ] Mutarea slide-urilor de pe telefon fără link: trece prin internet → întâi pasul de securitate (conturi + roluri
      pe zone, comenzi semnate prin funcția reverb-hub), apoi telefonul trimite, hub-ul ascultă.
- [ ] Etapa 4: `control.html` împărțit pe zone (după Crăciun). Etapa 5–6 ca în raport.

## Pasul R. Echipa la distanță: același Reverb pe mai multe calculatoare (cerut 2026-12-07)
Ce vrea: orice schimbă el acasă (laptop) apare pe Mac mini și invers; coordonatorii pe zona lor; un ucenic primește
rapid „MD” și vede track-urile și marcările lui. Totul prin Reverb online (calculatorul iese spre internet, nu se
deschide nimic în router). Ce există: Planificarea și cântările se sincronizează deja în ambele sensuri (`reverb-sync.js`,
`reverb-hub`, `merge3`), cheie pe calculator (`hub_devices`, mai multe pe biserică); în aceeași rețea: aduce media și
track-uri de la alt Reverb (`pullMedia`, `pullTracks`, „Conectează la …”).
- [x] R1 (2026-12-07) Mai multe calculatoare pe aceeași biserică: listă „Calculatoare legate” (nume, ultima dată văzut); doar
  calculatorul principal (Mac mini) își trimite adresa pentru telefoane (`hello` scrie azi `hub_url` de la oricine).
- [x] R2 (2026-12-07; neverificat cap-coadă cu două calculatoare reale) Stratul de aspect sincronizat: `display`, `looks`, `stageLayouts`, `mediaFolders`, scenele de lumini, macro-urile,
  ca un document al bisericii (tabel `church_settings`, `settingsPull/Push`, `merge3` pe chei). Schimbările care vin în
  timpul unui moment live se aplică după el (Sunday safety). Fiecare schimbare cu backup, ca la „adu”.
- [x] R3a (2026-12-08) Pozele prin Reverb online (`src/mediasync.js`). [ ] R3b filmele: pe Wi-Fi-ul bisericii sau spațiul reverbw.com.
- [ ] R3 Media (rest): lista + folderele se sincronizează; pozele mici (≤ 5 MB) urcă în Reverb online; filmele mari (motion 4K,
  15–25 MB fiecare, sute) nu încap gratuit online (1 GB): se aduc automat din rețea când calculatoarele se văd, apoi de pe
  NAS (etapa 6).
- [x] R4 (2026-12-09; reparat 2026-12-16 track-ul șters care revenea și 2026-12-17 versurile care scoteau track-urile;
  tabelul `church_tracks` și reverb-hub v12 sunt publicate; neverificat cu două calculatoare
  reale) MD&TRACK pe cântare se sincronizează: marcaje, slide-uri (lock/fix), `cueOrder`, tempo/hartă, `beatOffset`,
  ton, ghid, setările track-urilor; WAV-urile se aduc din rețea când celălalt calculator e văzut; Sunday safety + backup.
  [x] R4b (2026-12-10) rutarea audio: presetul fiecărei plăci (după nume) e document al bisericii (`db.audioRoutes`, în
  documentul de aspect R2, deci merge fără nimic nou online); o altă placă nu primește nimic, ⚙ Rutare doar spune că
  biserica are rutare pentru placa X; ieșirea implicită rămâne pe calculator. [ ] R4c WAV-urile de pe NAS (etapa 6), când rețeaua nu le are.
- [ ] R5 Roluri pe zone: „dă-i MD / Proiecție / Lumini / Planificare” unei persoane din 👥 Oameni; calculatorul ei vede și
  schimbă doar zona dată; retragere cu un clic.

## Pasul 3. Temelia: securitate și server (OBLIGATORIU înainte de orice acces din afară)
Decizii:
- **Nimic deschis în router.** Calculatoarele și NAS-urile bisericilor (Betleem, Peștera…) se leagă printr-o rețea
  privată (Tailscale, gratuit). Telefoanele intră printr-un tunel securizat gratuit.
- **Conturi cu roluri**: voluntar, lider de echipă, coordonator. Fiecare vede doar ce îi trebuie, iar datele
  personale le văd doar coordonatorii. Până la 100 de oameni.
- **Logare fără email și fără parolă**: liderul adaugă omul cu numele și telefonul, iar aplicația face un link
  personal, trimis pe WhatsApp. Telefonul îl ține minte. Linkul se anulează dintr-un clic. Google sau Apple vin mai
  târziu, opțional.
- Conexiuni criptate, copii de siguranță zilnice, jurnal de acces.
- **NAS-ul** (modelul se află la biserică) e „casa” datelor: bibliotecă, track-uri, programe, backup.
  **Mac mini M4 Pro** e „creierul”: aplicația principală plus AI-ul local. Memoria se află la biserică; ideal 48 sau
  64 GB, iar la Mac mini nu se poate adăuga ulterior. Sarcinile grele se programează în afara slujbelor.

> Prompt: „Pasul 3 din docs/PLAN.md. Fă întâi un plan de securitate (cine ce vede, cum intră, ce se întâmplă dacă se
> pierde un telefon) și arată-mi-l înainte de cod. NAS-ul e <model>, Mac mini-ul are <X> GB.”

## Pasul 4. Planificare la nivel de Planning Center
Decizii:
- **Programe definite de fiecare biserică**: ce servicii are, ce îi trebuie la fiecare, invitați, minute.
  Liderul de închinare sau staff managerul scrie programul din timp, iar toți îl văd.
- **Departamente și roluri** (închinare, ospitalitate, media…). Fiecare om își vede programarea și rolul.
- **Voluntari**: își blochează datele, își pun o limită („maxim 2 duminici pe lună”), confirmă sau refuză din linkul
  lor, fără instalare (aplicație web pusă pe ecranul principal).
- **Asistentul programează** ținând cont de blocări și limite și împarte corect.
- **Notificări gratuite**: aplicația pregătește mesajele, iar liderul apasă trimite în WhatsApp; sau email.
  Notificări push mai târziu.
- **Mesaje de la păstor**: verset, încurajare, mulțumiri automate pentru toți cei care au slujit duminica.
- **Export PDF** frumos al programului (opțional cu acordurile) și un **QR permanent** la birou care arată mereu
  programul următor.
- Pastorul își **încarcă singur prezentarea** din Planificare, până în ultimul minut, și apare în biblioteca
  duminicii.

> Prompturi, câte unul pe rând: „Pasul 4, export PDF și QR”, „Pasul 4, departamente și roluri”, „Pasul 4, voluntari:
> blocări, limite, confirmări”, „Pasul 4, programarea făcută de asistent”, „Pasul 4, notificări și mesajele păstorului”,
> „Pasul 4, pastorul își încarcă prezentarea”.

### Pasul 4+. Planificarea cerută pe 2026-11-28 (ordinea agreată)
- ✅ **Posturi pe fiecare program** (✕ / ＋, posturi opționale: Chitară 2, Camera 2…; Media: Sunet, Live, Versuri,
  Camera 1/2; Social media: Foto, Reels, Postări). 2026.11.28.18 + Reverb online.
- ✅ **Insistența până la răspuns** în pagină: galben (3 zile), portocaliu (2), roșu care clipește (ziua dinainte),
  notificare de 3 ori pe zi când pagina e deschisă; liderul are „📲 Amintește-i” pe WhatsApp (gratuit, el apasă Trimite).
- ✅ **Notificarea de 3 ori pe zi de pe server** (și cu telefonul închis), live din 2026-12-01: `reverb-notify` v2
  (acțiunea `cron` + `nag.ts`), migrarea `20261201090000_reverb_notify_cron.sql`, job pg_cron „reverb-notify” 05/11/17 UTC.
  Verificat: secret greșit → 401, rularea jobului → 200. **Rămas:** o probă pe un telefon la un serviciu adevărat.
- ⏳ **WhatsApp automat** (fără apăsare): doar prin WhatsApp Business Cloud API (Meta, cont business verificat,
  șabloane aprobate, ~gratuit pentru puține mesaje). Decizie: întâi „📲 Amintește-i” manual, apoi API-ul dacă e nevoie.
- ⏳ **Culorile timpului peste tot** (`timeLevel` în src/plan.js: galben 75 %, portocaliu 90 %, roșu peste, cu „+mm:ss”):
  desfășurătorul din Planificare, Live (control.html), stage.html și pagina de pe telefon/tabletă.
- ⏳ **Cântări de pe telefon** mai ușor: căutare mare, „＋ în program” dintr-o atingere, ton și ordinea strofelor.
- ✅ **Vocea fără AI în Reverb online** (2026-11-28): 🎤 Spune la cântări și la structură (`spokenSongs`, `spokenStructure`).
- ⏳ **Asistentul vocal** („de 2 ori refrenul, tranziție în D…”): microfonul telefonului → text → același asistent
  (`src/ai.js`, unelte pe program). Motor: Ollama pe Mac mini (gratuit) întâi, Claude dacă Ollama nu răspunde
  sau nu știe, și invers când nu e internet. Ollama accesibil online doar prin tunelul din Pasul 3 (nu porturi pe router).
- ⏳ **Biblioteca rețelei**: Betleem = biblioteca-mamă (doar Betleem o scrie). Fiecare biserică are biblioteca ei,
  pornită dintr-o copie a celei mame; schimbările ei rămân la ea (copie la prima editare, cu „sursa” păstrată), iar
  cântările noi din biblioteca-mamă apar ca „noi în Betleem” și le ia cu un clic.
  🟡 Scris și testat local (2026-12-01, Postgres + PostgREST + pagina): migrarea `20261201100000_reverb_network_library.sql`
  (`songs.source_id`, `song_skips`, `reverb_song_take`, `reverb_library_new`), apps/web (📚 Ia biblioteca, ✨ Noi în Betleem,
  corectura unei cântări-mamă = copie a bisericii). Migrarea e aplicată în Supabase și testată acolo (2026-12-01).
  **Rămas:** pagina pe gh-pages (push).
- ⏳ **Stage display** reproiectat (discuția următoare): casete pe care le tragi, mari/mici, colțuri, fiecare cu rolul
  ei (timer, slide următor, ce urmează în program), vizibile de pe scenă.

### Pasul 4++. Asistentul: comenzi scurte și vocea, oriunde în aplicație (2026-12-02)
Ținta: tot ce face omul cu mouse-ul să se poată cere Asistentului, scris sau cu vocea; frazele scurte și dese merg pe loc,
fără AI (și cu Ollama oprit), iar sarcinile mari merg la Claude când există cheie.

#### Inventarul: ce poate omul și ce putea Asistentul (înainte de 2026.12.2)
| Ce face omul (unde) | Asistentul înainte | Acum |
|---|---|---|
| Negru / logo / fără text / curăță tot (Live, tastele B, L, T, Esc) | nu | ✅ `screen` + ⚡ „negru”, „logo”, „fără text”, „curăță ecranele”, „scoate negrul” |
| Următorul / anteriorul slide, momentul următor, o secțiune (Live, săgeți) | doar `show_slide` (poziție + număr) | ✅ `navigate` + ⚡ „următorul slide”, „înapoi”, „următoarea cântare”, „refrenul”, „strofa 2”, „cântarea 3”, „pune Maranata” |
| 📖 Biblia pe ecran sau în program (tabul Biblia) | nu | ✅ `show_bible` + ⚡ „pune Ioan 3:16”, „Ioan capitolul 3 versetul 16 până la 18”, „adaugă în program Romani 8:28” |
| 💬 Mesaj peste versuri, mesaje salvate cu câmpuri (Live → Mesaje) | nu | ✅ `show_message` + ⚡ „mesaj: …”, „scoate mesajul” (câmpurile `{nume}` se completează încă de mână) |
| ⏳ Numărătoare inversă (minute sau până la o oră) | nu | ✅ `countdown` + ⚡ „numărătoare 5 minute”, „numărătoare până la 10:30”, „oprește numărătoarea” |
| ⏱ Timere cu nume | nu | ✅ `timer` + ⚡ „pornește timerul Predică” |
| 🎵 Audio în sală (play, pauză, stinge, următoarea, volum) | nu | ✅ `play_media` + ⚡ „pornește / stinge / oprește muzica”, „muzica mai încet”, „următoarea melodie” |
| 🎬 Video pe ecran (play, pauză, de la început) | nu | ✅ `play_media` (what = video) + ⚡ „pauză video” |
| ⚡ Comenzi (macro) și 💡 scene de lumini MIDI | nu | ✅ `run_command` + ⚡ „rulează <nume>”, „luminile <scenă>” |
| 🏷 Props (banner, siglă peste tot) | nu | ✅ `toggle_prop` + ⚡ „arată / ascunde <nume>” |
| 🎭 Look-uri, fundaluri | `apply_look`, `set_background` (numele exact al fișierului) | ✅ fundalul se găsește și după nume spus („fundalul noapte violet”); ⚡ „look predică”, „fără fundal” |
| 👥 O persoană anume la un loc (Planificare → Echipa) | doar `fill_team` (umple tot) | ✅ `schedule_person`: „pune-l pe Andrei la sunet duminică” (și „scoate-l”) |
| ⬇ Planning Center: programele și cântările (⚙ → Planning Center) | nu | ✅ `pco_sync` (doar dacă e conectat; rulează în fundal) |
| 🗑 Golește programul / scoate un moment | `remove_from_program` fără întrebare | ✅ `clear_program` + amândouă întreabă „Sigur…? (da / nu)”, cu butoane Da / Nu și cu vocea |
| Program, cântări, tonuri, structură, track-uri, aspect, Look pe moment, sarcini, agenda, program din text | da | la fel |

#### Goluri rămase (în ordine)
1. Mesajele salvate cu câmpuri („Părinții lui {nume}”): Asistentul să completeze câmpul din frază.
2. Ecranele din 🖥 Ecrane (sala 2, hol, stream) și layout-urile scenei (🧩): pornire / alegere cu vocea.
3. Slide-uri: editare text, repetare, ștergere de slide (`editSlide`, `duplicateSlide`, `removeSlide`) din Asistent.
4. MD&TRACK: comenzile vocale ale trupei (`parseMusicCommand` din voice.js) să treacă prin același router, ca să meargă și
   din ✦ Asistent (azi merg doar din 🎙 MD).
5. Lumini DMX: uneltele vin cu „Pasul 2+” (sesiunea Lumini DMX), prin `run_command` până atunci.
6. Recunoașterea vocii în aplicația de desktop: Whisper „base” (~80 MB) înțelege româna mediocru; de încercat „small”
   (~250 MB, mai bun la română) ca alegere în ⚙, după o probă reală cu microfonul bisericii.

#### Cum e făcut
- `src/quick.js`: routerul fără AI. Fraza scurtă (≤ 90 de caractere, un rând) → unelte din `src/ai.js`; ce nu înțelege merge la AI.
  Tot acolo: `toolsFor` (lui Ollama i se trimit doar grupurile de unelte potrivite cererii, nu toate ~40) și `isComplex`.
- `src/ai.js`: uneltele noi; `DANGER` = uneltele care întreabă întâi; răspunsul vine cu `confirm`, iar „da” o face.
- `src/server.js` `/api/ai/chat`: întâi răspunsul la „Sigur…?”, apoi routerul, apoi programul din text, apoi AI-ul.
  Comenzile pentru ecrane merg mereu pe Live (și din Planificare); „pune X” în Planificare rămâne la AI (adaugă în plan).
- Vocea (`public/voice.js`): în browser (Chrome, Safari) recunoașterea browserului (Chrome o trimite la Google, deci cere
  internet; Safari folosește dictarea Mac-ului); în aplicația de desktop Whisper local. Click pe 🎙 = ascultă până taci;
  **ține apăsat** = ascultă până dai drumul (și pe ✦ de sus, din orice loc). Răspunsul scurt e spus cu vocea română a
  Mac-ului (Ioana); fără voce română, tace.
- Cheia Claude (✦ → ⚙): comenzile scurte nu au nevoie de ea; Ollama e bun pentru o cerere pe rând; pentru un program dintr-o
  poză sau un PDF, mulți pași într-o frază sau echipa pe o lună, `auto` cu cheie le trimite la Claude.

### Pasul 4+++. REPETIȚIILE MELE: fiecare membru repetă acasă, de pe telefon (APROBAT pe 2026-12-02, varianta prin cloud)
> **Pentru celelalte sesiuni (schimbat pe 2026-12-02 seara):** proprietarul a dat această parte sesiunii desktop
> „Repetițiile mele” (MacBook), care face acum **pachetul 2**: Click / Guide / Trupa pe fadere separate pe telefon,
> harta secțiunilor trimisă în cloud (secțiunea curentă colorată în versuri) și „micul MD” (butoane de secțiuni: sari,
> repetă, buclă). Conversația de pe Mac mini nu mai lucrează aici. Nu atinge `src/rehearsal.js`, `src/wavmix.js`,
> `public/rehearsal.js`, `apps/web` (player / `#myRep` / `#sPlay`), `/api/rehearsal*` și acțiunile `audio*` din
> `reverb-hub`. Făcut: etapele 2 (hub) și 3 (player cu o singură sursă); trimiterea automată (noaptea / „☁ Trimite acum”).
> NAS-ul Betleem: `/Volumes/music/Reverb/trackuri` (câte un folder pe cântare) și `/Volumes/music/Reverb/backup`.
Ținta: până la Crăciun. Membrul echipei deschide Reverb online pe telefon, vede programele la care e pus, alege piesa
și în 2–3 atingeri ascultă GUIDE / INSTRUMENTAL / FULL MIX / un track, cu versurile și acordurile sub player.
Etapa 1 (acest audit) s-a făcut fără nicio modificare de cod sau de bază de date.

#### Ce există deja (auditul din 2026-12-02)
| Ce | Unde | Se refolosește? |
|---|---|---|
| Login cu link personal (`#t=`), roluri coordonator > lider > membru, departamente | apps/web/index.html + funcția `reverb-link`, tabelele `members`, `invites` | **Da**, neschimbat |
| „Repetă acasă” (tabul MD & Track online): toate cântările, ton, BPM, secțiuni cu acorduri, PDF, „Trimite echipei”. **Fără audio.** | index.html: `songs()`, `openSong`, `drawSong` | **Da**: devine ecranul piesei din „Repetițiile mele” |
| Acord deasupra cuvântului, transpunere, potrivire automată pe ecran | `core/song.js` (`chordLineToHtml`, `transpose`), `core/fit.js` | **Da**. Lipsește A−/A＋ (există în live.html, se copiază ideea) |
| Programul online: `plans.doc` (servicii, itemi `{songId, key, arrangement}`, posturi pe departamente, `assignments` cu stare confirmat/refuzat) | Supabase `plans`, `reverb_plan_item`, `reverb_plan_answer` | **Da**: „versiunea pentru program” = ton + ordinea strofelor din item, deja există |
| Cântările online (628, cu versuri; doar biserica și rețeaua le citesc) | `songs` (`local_id` = id-ul din hub) | **Da**: legătura piesă ↔ hub e `local_id`, nu se fac copii |
| Track-urile în hub: `song.stems = [{file,name,vol,muted,pan}]`, fișiere WAV în `Documents/Betleem/media` (`stem-…`, `trk-…`) | src/server.js, control.html (MD&TRACK) | **Da** ca sursă. Azi: 4 cântări cu track-uri, 89 fișiere audio, ~3,2 GB, ~90 MB/track |
| `/media/*` cu HTTP Range (206) | src/server.js `file()` | Doar în biserică (LAN). Nu e acces de acasă |
| Motorul MD&TRACK (`StemEngine`, worklet, ceas comun) | public/music.js | **Nu pe telefon**: decodează tot în RAM (~115 MB / track de 5 min), iar Web Audio se oprește cu ecranul blocat pe iPhone |
| Linkul personal din hub (`eu.html?t=`) și „ușa” Tailscale Funnel | src/plan.js, server.js | Nu: ușa e oprită, nu dă `/media` și depinde de calculatorul bisericii pornit |
| Storage Supabase: un singur bucket, `prezentari` (public, 200 MB/fișier, gol) | migrarea `…210000_reverb_preacher_files` | Nu pentru audio (e public). Facem un bucket nou, privat |

**Ce lipsește:** audio în Reverb online, tipul fiecărui track (azi doar din nume: „Click”, „Guide”), mixurile
Instrumental / Full mix (nicio cântare nu le are), măsura (nu e salvată nicăieri), „cine ce face la piesă” (azi
oamenii sunt puși pe serviciu, nu pe piesă), starea pregătirii (nu există), A−/A＋ online.

#### Unde stau fișierele și cum ajung la telefonul de acasă
- Azi: doar pe Mac-ul bisericii (`Documents/Betleem/media`), WAV. NAS-ul nu e încă legat (`trackuri/` e gol).
- **Calea A (recomandată): copii comprimate în Supabase Storage.** Hub-ul face din WAV un AAC `.m4a`
  (Mac: `afconvert`, inclus în macOS; Windows: codorul din Chrome/Electron, WebCodecs, de verificat în etapa 2) și îl
  urcă într-un bucket **privat** `repetitii`. Telefonul primește un link semnat (expiră în 2 ore) doar dacă are dreptul.
  Supabase servește Range, deci seek-ul merge. Merge și când calculatorul bisericii e oprit.
- Calea B: hub-ul servește direct, prin ușa Tailscale. Nu are limită de spațiu, dar merge numai cât e pornit
  calculatorul bisericii și cere Pasul 3 (securitatea) terminat.

#### Varianta hibridă cu NAS (propusă pe 2026-12-02, de verificat; hotărârea e a proprietarului)
Teama: 1 GB în Supabase nu ajunge pentru audio. Ideea e să împărțim:
- **În Supabase (merge oricând):** doar Guide, Instrumental și Full mix, în AAC de 128 kbps. Asta înseamnă ~13 MB pe
  piesă, deci ~65 de piese în 850 MB. Se rotesc: rămân în cloud doar piesele din programele următoare.
- **Pe NAS, servite de hub (Mac mini):** multitrack-ul și WAV-urile originale, plus copiile mici pentru telefon (AAC
  de 96 kbps), făcute de hub. Hub-ul ia fișierul de pe NAS și îl dă cu HTTP Range (`file()` are deja Range; trebuie
  doar să verifice valorile). Înainte de **fiecare** fișier, hub-ul verifică dreptul: tokenul personal din
  `plan.volunteers` sau sesiunea Supabase a omului (hub-ul o verifică la Supabase și ține minte răspunsul câteva minute).
- **Unealta de comprimare:** pe Mac există `afconvert` (inclus în macOS). `ffmpeg` nu e instalat. Pe Windows ar trebui
  ffmpeg sau codorul din browser, deci comprimarea o face Mac mini-ul.
- **Drumul de acasă până la hub (fără porturi deschise în router):**
  - *Cloudflare Tunnel:* e gratuit, iar telefonul nu are nevoie de nimic instalat. Hub-ul știe deja să pornească un
    „quick tunnel” (`trycloudflare.com`, în server.js), dar acela își schimbă adresa la fiecare pornire, iar
    `cloudflared` nu e instalat pe acest Mac. Pentru o adresă fixă trebuie un tunel cu nume, pe un domeniu pus în
    Cloudflare (dacă biserica are deja unul, nu costă nimic în plus). Pe planul gratuit, Cloudflare nu recomandă
    traficul mare de fișiere media prin tunel; pentru câțiva oameni care repetă ar trebui să fie în regulă, dar
    trebuie citite condițiile înainte.
  - *Tailscale Funnel* (ușa care există deja): **nu** cere aplicație pe telefon, pentru că dă o adresă publică
    `https://…ts.net`. Aplicația pe fiecare telefon trebuie doar pentru rețeaua privată Tailscale, care nu e potrivită
    pentru toată echipa. Funnel are o limită de trafic pe care Tailscale nu o publică, deci trebuie probat.
  - Port forwarding în router: **nu** (regula 4 din CLAUDE.md).
- **Telefonul încearcă întâi Supabase.** Dacă piesa nu e acolo, încearcă hub-ul. Dacă nici hub-ul nu răspunde, afișează
  „Track-urile sunt doar la biserică acum”. Guide-ul și versurile merg mai departe, iar Sunday rămâne neatins.
- **De verificat înainte de hotărâre** (de proprietar, la biserică; nu se poate de pe acest MacBook):
  1. Viteza de upload a internetului bisericii (speedtest pe Mac mini). Un track AAC de 96 kbps cere ~0,1 Mbps de
     ascultător; 10 oameni deodată ≈ 1 Mbps, cu încărcare inițială mai rapidă. WAV-urile **nu** se dau pe telefon.
  2. Mac mini-ul să stea treaz: Setări → Energie: „Nu adormi”, „Pornește după o pană de curent” și pornire automată a
     Reverb la login (cu `pmset` le face proprietarul, eu doar le explic).
  3. Modelul NAS-ului și cum e montat (SMB) pe Mac mini, plus ce se întâmplă când NAS-ul doarme sau pică: hub-ul
     răspunde „indisponibil” și nu blochează nimic din Live.
  4. Ce se întâmplă când pică internetul sau curentul la biserică: din Supabase merg Guide/Instrumental/Full mix și
     versurile; multitrack-ul nu.
  5. Cifrele Supabase: le-am verificat pe 2026-12-02 în documentația lor (1 GB stocare fără depășire plătită pe planul
     gratuit, 5 GB trafic + 5 GB din cache pe lună, 50 MB pe fișier). Proprietarul să le reconfirme în Dashboard →
     Usage, unde vede și consumul real.
- **Ce schimbă în etape:** etapa 2 rămâne doar cu partea Supabase (Guide/Instrumental/Full mix), ca să fie gata de
  Crăciun. Partea cu NAS + tunel devine **etapa 6, după Crăciun**, după Pasul 3 (securitatea) și după ce NAS-ul e
  legat, pentru că deschide hub-ul spre internet.

#### Încape în planul gratuit Supabase? (verificat pe 2026-12-02)
- Limitele: **1 GB stocare** (fără depășire plătită), **5 GB trafic/lună** (+5 GB din cache), **50 MB/fișier**.
  Azi: bucket-ul gol, baza ~20 MB.
- O piesă de 4,5 min: mix AAC 128 kbps ≈ 4,3 MB; track mono 96 kbps ≈ 3 MB. Guide + Instrumental + Full mix ≈ 13 MB;
  cu 6 track-uri ≈ 31 MB. **Concertul de colinde (~15 piese) ≈ 200–470 MB → încape.** WAV-urile (90 MB) nu încap
  și nici nu trec de 50 MB/fișier, de aceea comprimăm.
- Trafic: 20 de oameni × 15 piese × 2 versiuni ≈ 2,6 GB la prima ascultare. Telefonul păstrează fișierul după prima
  ascultare (cache), deci reascultările nu mai costă. Încape, dar strâns.
- Protecții: hub-ul refuză încărcarea peste 850 MB și arată „x MB din 1 GB”; audio-ul pieselor care n-au mai fost în
  program de 60 de zile se șterge din cloud (rămâne în hub, se reîncarcă dintr-un clic). Multitrack-ul se urcă doar
  pentru piesele alese.
- Risc: dacă Reverb online trece de limită, Supabase poate restricționa **tot proiectul** (și programul online).
  De aceea limita noastră e sub a lor.

#### Ce construim
1. **Hub (MD&TRACK):** la fiecare track, tipul lui (GUIDE / INSTRUMENTAL / FULL MIX / TRACK; Click și Cue nu se
   urcă), ghicit din nume și schimbabil; butonul „☁ Pentru repetiții” care comprimă și urcă; înlocuire și ștergere;
   fără duplicate (amprentă SHA-256 a fișierului). Opțional: „Fă Instrumentalul / Full mix-ul din track-uri”
   (randare offline din stem-uri, fără Guide/Click/Cue). Cod nou în `src/rehearsal.js` + `public/rehearsal.js`;
   în control.html și server.js doar legături mici, anunțate înainte sesiunilor MD&TRACK și Zone.
2. **Supabase:** bucket privat, tabelul audio, părțile și starea pregătirii, politicile (vezi mai jos). Urcarea
   trece prin `reverb-hub` (hub-ul e deja autentificat ca dispozitiv), cu link semnat de încărcare.
3. **Reverb online, tabul „🎧 Repetițiile mele”** (primul ecran pentru membri): programele mele următoare → piesele →
   ecranul piesei. Player-ul: un singur `<audio>` (merge cu ecranul blocat, cu butoanele pe ecranul de blocare prin
   Media Session), play/pauză, bară cu timp și seek, volum (pe iPhone volumul îl dau doar butoanele telefonului;
   slider-ul se ascunde acolo), viteză 0,5–1,25 fără schimbarea tonului, repetare (piesa sau o bucată A–B),
   alegerea sursei doar dintre ce există. Track-urile: fiecare se ascultă **separat** (solo), fără mixer, deci fără
   problemă de sincronizare. Sub player: versurile cu acordurile (`drawSong` existent), transpunere, A−/A＋, tonul și
   ordinea din program. Aspect: sticlă discretă, mobile first. Pornește doar la atingere.
4. **Cine ce face + pregătirea:** liderul pune la fiecare piesă „Timo – voce, Andrei – chitară” (din oamenii deja puși
   pe serviciu); fiecare își marchează partea Nepregătit / În lucru / Pregătit.

#### Schimbările de bază de date (o migrare nouă; cele aplicate nu se ating)
- **Înainte de migrare, backup:** copie a tabelelor `songs`, `plans`, `members` într-o schemă `backup_<data>` din
  aceeași bază + export JSON în `Documents/Betleem/backup` (în afara repo-ului, are versuri). Verific întâi
  `list_migrations`: în Supabase sunt aplicate și `reverb_links_helpers`, `reverb_service_role_grants`,
  `reverb_pg_net_schema`, `reverb_song_skips_index`, care nu au fișier cu același nume în repo (și invers,
  `…_reverb_advisors`). Nu repar asta acum; doar nu mă bazez pe numele fișierelor.
- `songs.meter text` (măsura, ex. „4/4”, opțională) + câmpul `meter` în biblioteca hub-ului și în `songsPush`.
- Tabel nou `song_audio`: `id, church_id, song_id → songs.id, kind (guide|instrumental|full|track), name, path,
  bytes, seconds, sha256, updated_at`, unic pe (piesă, tip, nume) și pe (biserică, sha256) → fără duplicate.
  Citire: doar cine are dreptul (mai jos). Scriere: doar hub-ul, prin funcție.
- Bucket `repetitii`: privat, max 50 MB, doar `audio/mp4`, `audio/mpeg`, `audio/aac`. Politica de citire pe
  `storage.objects` cheamă `private.can_hear(church, song)`; fără citire publică, fără `getPublicUrl`.
- `private.can_hear`: coordonator sau lider al bisericii → da; altfel doar dacă omul e pus (și n-a refuzat) pe un
  serviciu din ultimele 2 / următoarele 45 de zile care conține piesa.
- Tabel nou `rehearsal_parts`: `church_id, service_id, song_local_id, person_id, part, status
  (nepregatit|lucru|pregatit), updated_at`. Se scrie doar prin RPC: liderul pune părțile, omul își schimbă doar starea
  lui. Se citește prin RPC `reverb_my_rehearsals()`: fiecare vede părțile echipei la piesele lui, dar starea doar
  pe a lui; liderii și coordonatorii văd tot.

#### Riscuri
- **Drepturi de autor:** a da track-uri cumpărate (ex. MultiTracks) pe telefoanele echipei poate să nu fie permis de
  licență. La încărcare, bifa „Avem dreptul să o dăm echipei”; proprietarul confirmă sursele. Nimic audio în repo.
- **Limitele gratuite** (mai sus) și restricția întregului proiect la depășire.
- **iPhone:** redarea cu ecranul blocat merge cu `<audio>` în Safari, dar în aplicația pusă pe ecranul principal (PWA)
  e mai capricioasă. Se scrie „testat pe iPhone” doar după o probă pe un iPhone real (o face proprietarul).
- **Codarea pe Windows** nu e verificată; dacă nu merge, urcarea se face de pe Mac.
- **Fișiere comune** cu alte sesiuni: control.html, music.js (MD&TRACK), server.js (Zone, Lumini). Lucrez în fișiere
  noi și anunț fiecare legătură.
- Găsite în audit, **în afara acestui pas** (le propun separat): `/media/*`, `GET /api/songs*` și `GET /api/media`
  n-au PIN în rețeaua bisericii; `file()` nu verifică valorile Range; bucket-ul `prezentari` e public; Reverb online
  n-are CSP, iar supabase-js vine fără SRI.

#### Etapele (după aprobare; fiecare: `npm test` verde, captură pe un hub de test cu DATA_DIR pe o copie și alt PORT, Înainte/Acum în SCHIMBARI.md, publicare, commit + push)
- [x] **Etapa 1. Auditul** (2026-12-02): acest plan.
- [x] **Etapa 2. Conectarea** (2026-12-02; rămâne de probat o urcare reală după legarea calculatorului bisericii): backup, migrarea, bucket-ul, `reverb-hub` audioPut/audioDel, tipul
  track-ului și „☁ Pentru repetiții” în hub, cu comprimare și fără duplicate. Test: urc piesele cu track-uri, verific
  că un membru care nu e pe program primește refuz.
- [ ] **Etapa 3. Player-ul** (până pe 11 dec.): ecranul piesei în Reverb online, toate controalele, Media Session,
  cache pe telefon, A−/A＋. Test în Safari și Chrome pe desktop (și simulatorul de iPhone, dacă e disponibil).
- [ ] **Etapa 4. Repetițiile mele** (până pe 15 dec.): tabul, programele mele, părțile și pregătirea, vizibilitatea pe roluri.
- [ ] **Etapa 5. Testare** (până pe 18 dec.): lista de verificare pentru proprietar pe un iPhone și un Android reale,
  repararea a ce nu merge, apoi anunțul către echipă.
- [ ] **Etapa 6. NAS + tunel** (după Crăciun, după Pasul 3): multitrack și WAV de pe NAS, servite de hub cu Range și
  verificarea dreptului, prin Cloudflare Tunnel sau Tailscale Funnel; în telefon, întâi Supabase, apoi hub-ul.

#### Întrebări pentru proprietar (înainte de etapa 2)
1. Calea A (copii comprimate în Supabase, merge oricând) pentru Crăciun și varianta hibridă cu NAS (multitrack din hub,
   prin tunel) după Crăciun: e bine așa? Sau vrei doar calea B (direct din hub)?
2. Cine are acces la audio-ul unei piese: doar cei puși pe programul cu piesa + liderii (recomandat), sau tot
   departamentul Închinare?
3. Starea pregătirii: o văd omul, liderul de închinare și coordonatorii. E bine așa?
4. Sursele track-urilor (MultiTracks, Loop Community, înregistrări proprii…) permit să le dăm echipei?

## Pasul 5. Zona Lideri (separată de duminică)
Decizii:
- **Întâlnirea de marți**: agendă văzută de toți din timp, sarcini cu responsabil și termen, remindere,
  „pune în calendar”.
- **Viziunea și documentele** liderilor.
- **Obiective** cu procent atins. AI-ul citește planificarea și arată lunar un grafic „oameni versus programe”
  (cât timp merge spre oameni și cât spre programe).
- **Jurnal zilnic** (opțional, personal), cu un rezumat AI la final de zi față de obiectivele anului.
- Se construiește pe pași: întâi sarcinile și reminderele, apoi obiectivele, apoi jurnalul.

> Prompt: „Pasul 5 din docs/PLAN.md, prima parte: întâlnirea de marți cu agendă, sarcini și remindere.”

## Pasul 6. Proiecție peste ProPresenter
Planul complet, din fișierele de date ale ProPresenter 7: **docs/PROPRESENTER.md** (harta + 8 etape). Interfața rămâne a noastră.
- [x] Modul Predicator.
- [x] **Întâi (cerut 30 nov): 6.5 Scena aranjată cum vrei** — editor de layout-uri cu elemente (2026-11-30). Urmează: mai multe ecrane de scenă, aranjarea schimbată din comenzi.
- [x] 6.1 ⚡ Comenzi (macro-uri) și golire pe straturi (bara „Acum pe ecrane”). 2026-11-30, nepublicat; neverificat duminică.
- [x] 6.2 Acțiuni pe slide și pe moment; avans automat.
- [x] 6.3 Comunicări: HTTP / UDP / TCP / OSC; API compatibil ProPresenter (Companion, Stream Deck); taste și MIDI.
- [x] 6.4 Ecrane: oricâte, fiecare cu Look-ul lui; anunțuri pe hol; cameră; ieșire OBS; mască.
- [x] 6.5 Scena: mai multe layout-uri cu elemente.
- [x] 6.6 Mesaje cu câmpuri și timere cu nume.
- [x] 6.7 Editorul de slide: ghiduri, grupare, efecte, text care curge, elemente legate, intrări animate, teme.
- [x] 6.11 Editorul la nivel Canva, pasul 1 (18 dec.): scris pe slide, stil pe orice litere, rotire, linii ajutătoare din rigle, previzualizare = sală.
- [ ] 6.12 Editorul la nivel Canva, pasul 2: stil pe litere în versuri, selecție multiplă + grupare, distribuie egal, umbră/contur pe litere, imagini cu mască, pensula de stil.
- [x] 6.9 Îmbunătățiri proiecție (30 nov): ✅ Gata?, 🛟 căderi, 🔎 ⌘K caută orice, 📖 pasaje peste capitole, 🎨 un aspect pe tot programul.
- [ ] 6.10 Tema de plecare din template-urile ProPresenter ale bisericii (aștept fișierele .pro).
- [ ] 6.8 Import complet din ProPresenter (playlist-uri, props, Looks, mesaje, timere, macro-uri, scene, taste).

### Pasul 6+. Tema concertului: text animat, trei ecrane, mișcare, lumini (cerut pe 2026-12-05)
Cerut de proprietar („REVERB – Cinematic Kinetic Typography Engine” + „direcție grafică unitară”), pentru concertul din
20 decembrie, dar făcut ca funcție a aplicației. **Nimic din acestea nu ajunge pe ecranul din sală fără comutatorul din
⚙ (pornește oprit).** Pagina de văzut: artefactul „Lumina a coborât în lume”.

Hotărâri (din cerere și din ce există deja în aplicație):
- **Un singur limbaj vizual pe tot programul**, nu stil pe fiecare piesă: același font, aceleași culori (alb cald,
  auriu champagne, bleumarin), aceeași curbă și direcție la animații. O piesă poate alege doar: cât de mult
  (discret / normal / amplu), tabloul ei de poveste, cuvintele ei accentuate.
- **Se extinde ce există, nu se face altceva**: animația textului intră în `swapText` din `main.html` (lângă cut / fade /
  crossfade / dissolve); tema e un **Look** (db.looks) care primește și `kinetic`, și tablourile pe feluri de secțiune,
  și luminile; „un aspect pe tot programul” (azi `copyLook`, care copiază) devine **Tema programului** (moștenită:
  `baza → tema programului → momentul → slide-ul`). Ecranele laterale sunt `ecran.html?s=…` (există): primesc partea lor
  din tablou și nu arată text.
- **Sincronizare cinstită**: fără date de timp, animația pornește la schimbarea slide-ului și ține cel mult 2,6 s; cu
  tempo, cuvintele cad pe jumătăți de bătaie; cu secțiunile de pe track (cue), textul e gata în 60% din durata
  slide-ului; pe cuvânt / silabă doar dacă track-ul (Ghid, Ableton) aduce timpii cuvintelor. Nu se inventează timpi.
- Scena (`stage.html`) și telefoanele (`live.html`) rămân fără animație: trupa are nevoie de text imediat.
- Proiecția e pe voal alb, cu catifea burgund în jur: text mare și gros; tablourile din centru pot avea variante mai
  luminoase după proba pe voal.
- [x] **↔ Versurile pe un rând, cu stil** (2026-12-09, 2026.12.9.8): „1 rând” merge și la stilurile ✨. Pe concert, fiecare piesă
  are din nou stilul ei, câte 1 sau 2 versuri pe slide și intrarea aleasă (fără cuvânt cu cuvânt de la stânga).
- [x] **🪟 O fereastră odată** (2026-12-09, 2026.12.9.6): panoul „Detalii” nu mai rămâne peste editorul de slide sau peste
  alte ferestre; ce se deschide închide (și salvează) ce era deschis. Tot pentru „flow”: piesa nouă de la slide-ul 1 (2026.12.9.5).
- [x] **✨ Intrarea versurilor** (2026-12-09, 2026.12.9.3): proprietarul alege cum intră versurile la stilurile de concert (tot odată,
  din mijloc, din margini, rând cu rând), nu doar cuvânt cu cuvânt de la stânga.
- [x] **🟥 Pe catifea** (2026-12-09, 2026.12.9.2): proprietarul vrea să proiecteze direct pe catifeaua burgund, poate fără fundal.
  Comutatorul din Stil → Sală face scrisul gros și cald, cu accentul din strălucire, nu din culoare. Urmează: proba pe
  cortină cu proiectorul (de unde vine lumina, despărțitura din mijloc, barele LED stinse pe zona cu text).

Etape:
- [x] **K1. Modulul** (2026-12-05, nepus pe ecran): `public/kinetic.js` (8 preseturi, `plan()` pur + `enter()` /
  `leave()` cu Web Animations, cuvinte-cheie ale temei în auriu la orice preset), test `test/kinetic.test.js`.
  Demonstrația e în artefact (același cod, pus inline).
- [ ] **K2 ✅ (2026-12-06, Tranziție → Text animat). Pe ecranul din sală**: `dd.kin` (numele presetului) și `dd.kinLevel` în `swapText` (textul vechi pleacă cu
  `leave`, cel nou intră cu `enter`, apoi `fit()`); la fel în `ecran.html`. Comutator în ⚙ Ecrane „Text animat”
  (oprit la început), alegerea presetului în inspector, lângă „Tranziție”. Test cu Playwright pe `main.html`.
- [x] **🖥 Ecranele laterale** (2026-12-07): tipul Laterale (fundalul fără versuri) + 🖥 pe orice monitor / TV AirPlay. Urmează: gândurile care rămân pe laterale; două TV-uri deodată cer splitter HDMI sau Ditto/AirParrot (macOS dă AirPlay la un singur ecran).
- [x] **✨ Fundal viu „Lumină divină”** (2026-12-07): desenat pe loc la rezoluția ecranului + Studio fundal viu (lumină, viteză, particule, luminozitate, zona versurilor, efecte on/off, preset). Urmează: de încercat pe Mac mini cu proiectorul; alte scene vii (de ex. stele, zăpadă) în același studio; filme 4K de 15 s din aceeași lumină pentru alte programe.
- [x] **✨ Fundaluri vii, 6 scene** (2026-12-07): Lumina cerească, Mătase, Steaua, Particule, Crucea, Sărbătoarea. Fiecare e liniștită în strofe și are momentul mare în refren și final. Fundalul ia culoarea și pulsul barelor LED. Studio are 11 reglaje, sursa de lumină mutată cu mouse-ul, versuri centru sau jos și previzualizarea buclei. Urmează: de încercat pe Mac mini cu proiectorul și cu barele LED reale; pulsul legat de timpul track-urilor; filme 4K din cele 6 scene (exportul Metal).
- [x] **🕯 Fundaluri pentru monolog și poezie** (2026-12-07): Fereastra (lumina vine în camera bunicii) și Lumânarea. Cotitura se dă din slide („Liniște” → „Lumina”). Pe programul concertului (2026.12.7.20): Fereastra pe monologul bunicii și pe „Monolog 2”, Lumânarea pe poezie și pe Alex, Lumina cerească pe Ioan 1 (se aprinde la „Lumina luminează în întuneric”), pe predică și pe Intervenție, Particule și Steaua pe „Lumina să o urmezi”, Crucea pe pantomimă. Monologul și poezia nu au cotitură în text, așa că rămân liniștite, iar răspunsul vine din momentul următor. Urmează: încercat pe Mac mini, pe proiector și cu barele LED.
- [x] **⏭ Continuitate între piese** (2026-12-07): „Urmează” sub ultimul slide, lista urmează ecranul, piesă → piesă fără slide gol.
- [x] **K2b. ✨ Stiluri de concert** (2026-12-06): 6 înfățișări întregi (font + accent + mișcare), în ritmul piesei:
  Clasic, Puls, Cinema, Ecou, Lumină, Crep, Hârtie, Editorial, Colaj (`styled()` + `STYLES` în `kinetic.js`, stratul `#kin` din `main.html`,
  `tr: 'kin:clasic'…`). Cuvinte accentuate cu `*cuvânt*` în cântare (celelalte ecrane le arată simplu: `noMarks`).
  De făcut: propunerea pe fiecare piesă a concertului, gândurile pe ecranele laterale, o poză reală de pânză mototolită
  pentru Hârtie (textura de acum e generată).
- [ ] **K3. Tema programului**: Look cu `kinetic: { verse, prechorus, chorus, bridge, outro, … }`, `keywords`,
  `plates: { <fel de secțiune>: <tablou> }`; `service.look` moștenit de toate momentele; ajustări locale doar în
  limitele temei. Fișierele „Lumina NN <Nume> - centru / stanga / dreapta.mp4”: ecranul lateral alege singur partea lui
  (după numele fișierului din centru). Tema „Lumina a coborât în lume” pusă pe programul concertului (prin `adu`).
- [ ] **K4. Cu muzica**: tempo și MD & Track (bătaia din același ceas ca `lightFx`), durata slide-ului din cue.
- [ ] **K5. Editorul**: în inspector, pe fiecare secțiune: presetul, cât de mult, cuvintele atinse = accentuate;
  „copiază pe altă cântare” (se extinde `copyLook`).
- [ ] **K6. Previzualizarea**: toate cele trei ecrane + text + fundal + culoarea luminilor, piesă după piesă, pentru
  tot programul (paginile de previzualizare `PREVIEW` există deja în `main.html`).
- [ ] **K7. Luminile urmează tema**: scena din pupitru pe fel de secțiune (docs/LUMINI-CONCERT.md, Bank 3–5) și jocul în
  3–4 pași în tempo (azi `lightFx` știe doar două scene care alternează).
- [x] **Lumina de bază** (2026-12-17): Lumini → „Lumina de bază” (la deschidere + momentele fără lumini), nota 24 (Bank 4/1) = sala 80 · fundal 30 · bare calde.
  **Rămas:** proprietarul salvează scena pe pupitru; probă pe Mac mini. (Nota 24 e ocupată de acum: K7 să ia alt bank.)

## Pasul 7. Poze
Decizii:
- Fotografii încarcă de pe telefon sau tabletă cu linkul lor, la **calitate originală**, direct în folderul
  bisericii de pe NAS. Folderele se fac automat după dată și eveniment, cu numele fotografului. Încărcarea continuă
  de unde a rămas.
- Căutare cu AI: se instalează **Immich** pe server și se leagă de aplicație, nu se construiește de la zero.
  Recunoașterea fețelor doar cu acord și oprită pentru copii.
- Opțional: o poză încărcată poate deveni fundal sau slide.

## Pasul 8. River (platforma pentru toate bisericile)
Decizii:
- **Miez comun**: proiecție, track-uri, planificare. Se actualizează doar semnat, de echipa Betleem.
- **Strat de personalizare** pe biserică (culori, logo, ce butoane se văd și unde, ce module, limba), păstrat într-un
  fișier pe care actualizările nu îl ating.
- Funcțiile noi vin **oprite**, cu mesajul „funcție nouă, vrei s-o activezi?”.
- **Agentul AI** schimbă doar stratul de personalizare, niciodată miezul.
- Aceleași reguli între miez și personalizare de la o versiune la alta. Mai târziu, alte limbi.

## Mereu
- Asistentul și „💡 Părere” peste tot. Feedback-ul oamenilor ajunge în propuneri.md, iar AI-ul propune îmbunătățiri,
  inclusiv despre comunicarea între departamente.
- Iconița din logo, installer refăcut cu biblioteca după importul din PCO.

## Grafică „top” (11 dec. 2026, în ordinea cerută de proprietar)
- [x] 1. Ecrane cu aspectul lor + bandă jos pentru stream (2026.12.11.5; oprite din oficiu).
- [x] 2. Teme: Looks + lumina + 5 teme gata făcute (2026.12.11.6, cerut de proprietar).
- [x] 3. Fundaluri: filtre, vignetă, efecte, verificarea contrastului (2026.12.11.6).
- [x] 4. Bandă jos animată (2026.12.11.8).
- [x] 5. Ecrane LED (zonă, rotire), laterale cu fundalul lor (2026.12.11.9).
- [x] 6. Unelte de designer în editor (2026.12.11.9).
- [x] 7. Biblioteca de fundaluri pe teme, cu căutare și previzualizare (2026.12.11.10).
- [x] Caseta din editor pe Sală (2026.12.11.6).
- [x] Căutare adâncă peste tot + asistentul cunoaște harta (2026.12.11.7). Regulă: orice funcție nouă primește o linie în public/manual.js.


## 💌 Invitați (cerut pe 2026-12-15)
- [x] Pasul 1: lista de contacte, acord, invitații pregătite pentru WhatsApp, stări și grafic (2026.12.15.1).
- [x] Pasul 1b: modulul întreg „Evenimente și invitați” (Prezentare, Pregătire, Urmărire, Ziua evenimentului, Analiză, După
  eveniment), cu oamenii din echipe incluși și istoric pe eveniment (2026.12.15.2).
- [ ] Pasul 2: „au deschis” numărat automat: pagină publică de invitație (app.reverbw.com) cu un cod fără nume sau telefon;
  hub-ul citește doar deschiderile. Cere pasul de securitate pentru orice e deschis spre internet.
- [ ] Pasul 3 (după sărbători, de hotărât): trimitere complet automată (WhatsApp Business / SMS / email, cu cost).

## 🏛 Zona bisericii: Planificarea pe domenii (cerută 17 dec. 2026; planul în [`docs/BISERICA.md`](BISERICA.md))
Meniu pe domenii (Azi · Închinare · Oameni · Evenimente · Plan), planul ca document, uneltele de analiză la un loc, apoi
grupurile de casă, toți oamenii bisericii și prezența. **Nimic publicat înainte de 21 dec.**
- [x] B0 Inventarul · [~] B1 Meniul pe domenii (calculator, telefon prin hub și Reverb online gata, oprit; pornim luni, 21 dec., la publicare) · [x] B2 „Azi” pe calculator (în meniul nou, oprit) · [x] B3 Planul ca document (în meniul nou, oprit) · [x] B4 Uneltele de analiză la locul lor (în meniul nou, oprit)
- [ ] B5 Sănătatea bisericii (cadrul gata, oprit; așteaptă criteriile) · [ ] B6 Grupurile (gata pe calculator, oprit; lipsește telefonul)
- [ ] B7 Toți oamenii și prezența (🟡 trepte, acces, prezența, grupuri, criptarea gata; lipsește telefonul) · [ ] B8 Drumul omului nou · [ ] B9 Indicatorii singuri · [ ] B10 la cerere

## 🚀 Planificare Next Level (hotărât pe 2026-12-16; auditul complet e în documentul „Reverb · Planificare Next Level: audit și strategie”)
**Regula liderului:** liderii conduc, Reverb ajută. Asistentul RECOMANDĂ, liderul alege: nu alege cântările, nu hotărăște cine
slujește, nu stabilește obiective, nu dă note oamenilor. Orice propunere are motivul ei și se salvează doar după ce liderul acceptă.
Fiecare etapă se publică separat, vine oprită și nu mută nimic din ce se folosește duminica. Proiecția, MD & Track și Luminile nu se ating.
**Principiul bisericii (2026-12-16):** Reverb e pentru toate bisericile, deci uneltele de planificare sunt ȘABLOANE, nu formulare
fixe. Fiecare biserică își potrivește Planificarea după viziunea, stilul de conducere și departamentele ei: alege ce module
folosește, cum se numesc rolurile și etapele, ce rubrici are planul de lucrare, cum arată o întâlnire și o evaluare. Reverb vine cu
șabloane bune de pornire (de ex. rubricile ProLider), toate de schimbat. Nimic din cod nu presupune o anumită structură de biserică.
Se sprijină pe ce există: comutatoarele de module, planul pe biserică (`churchData`), departamentele și etapele planului anului, deja editabile.
- [x] **0. Regula liderului în cod** (2026.12.16.1): `suggest_songs` doar recomandă (cu motiv), `fill_team` arată întâi propunerea
  și cere „da”; instrucțiunile asistentului de pe hub și din Reverb online; CLAUDE.md, regula 7.
- [x] **1. Un singur fișier de reguli** (2026.12.16.1): `apps/web/core/plan.js` = copia exactă a `src/plan.js`, păzită de un test.
  Copia veche ștergea din momente lumina, actul, indicațiile echipelor, textul pe slide și numărătoarea la editarea de pe telefon.
  **Rămas:** probă cu Reverb online real (program editat pe telefon → luminile rămân pe Mac mini).
- [ ] **2. Operații verificate de server și roluri unificate** (mare; **2b pus pe Supabase pe 16 dec. (`reverb-plan` v1, pornit doar cu `?planFn=1`):** `apps/web/core/planserver.js` (`savePlanOps`, testat în `test/planserver.test.js`, copiat în `supabase/functions/_shared/` cu `plan.js`), funcția `supabase/functions/reverb-plan`, `change()` din Reverb online o folosește doar cu `rv.planFn`; **rămas:** proba pe telefon, apoi N2b (RLS); **2a făcut pe 16 dec.:** `mayDo` (cine are voie ce) și
  `alignBase` în `src/plan.js`, testate în `test/maydo.test.js`, încă nelegate; presetările de departamente mutate din pagină în reguli): telefonul trimite operația, serverul verifică rolul
  (pastor / lider de departament / responsabil / voluntar) și o aplică; vechiul drum rămâne alături până e probat.
- [x] **3. Jurnalul de acțiuni** (medie; **local făcut pe 16 dec.:** `applyLogged` / `undoLogged` în `src/plan.js`, `plan.log` cu capăt 2.000, „Istoric” pe program și în Lideri, „Anulează”; **rămas:** pașii din Reverb online (`plan_ops`) și răspunsurile de pe linkul personal în același istoric): cine (om, asistent, automatizare), ce, când, de ce; `plan_ops` online + listă cu capăt local.
- [x] **3b. Profilul bisericii și șabloanele** (**făcut pe 16 dec.:** `churchProfile`, `templatesOf`, `saveProfile` / `saveTemplate` / `deleteTemplate` / `importTemplates`, `exportTemplates`, Lideri → Cum lucrăm noi; medie): o pagină „Cum lucrăm noi” (viziune, misiune, valori, stil de conducere:
  pastor + comitet / echipă de lideri / departamente autonome), numele rolurilor și ale etapelor de ucenicie, modulele pornite,
  și biblioteca de șabloane (plan de lucrare, agendă de întâlnire, fișă de evaluare, parcurs de integrare) pe care biserica le
  copiază și le schimbă. Etapele 4–10 citesc de aici rubricile, nu le au scrise în cod. Șabloanele se pot da între bisericile rețelei.
- [x] **4. Spațiul departamentului și sarcinile complete** (medie; **4b făcut pe 17 dec.:** pagina departamentului (Lideri → 🏠 Departamentul, `deptPage`) și fișierele la sarcini (`taskFile`, `/api/plan/task-file`); **4a făcut pe 16 dec.:** `saveDepartment` + purpose/lead/helpers/subteams/roles/procedures, `saveTask` + dept/repeat/taken/comments (păstrate la salvări vechi), `mayDo` pe departament și pentru voluntar pe sarcina lui, fereastra sarcinii și filtrul pe departament): scop, lider, responsabili, subechipe; sarcini cu departament,
  repetare, „am preluat”, comentarii, fișiere, istoric. Se extind `saveDepartment` și `saveTask`, nu se face un al doilea sistem.
- [x] **5. Întâlniri cu decizii și proces-verbal** (**5b făcut pe 17 dec.:** notițele procesului-verbal formulate de asistent la cerere (fără nume; agenda, deciziile și sarcinile rămân neatinse); **5a făcut pe 16 dec.:** `saveMeeting` + dept/people/decisions, `closeDecision`, `openDecisions`, `minutesText`, butonul Proces-verbal (Copiază / WhatsApp / PDF); medie): participanți, decizii, proces-verbal așezat din ce a scris liderul,
  deciziile reluate la întâlnirea următoare.
- [x] **6b. Sesiunea de lucru (retreat, evaluare, revedere, bilanț)** (mare; **pașii 1 „Unde suntem” și 2 „Ce înseamnă” făcuți și publicați în 2026.12.16.5; pașii 3 „Încotro” (orizonturi, cel mult 3 priorități cu SMART pe loc, „Fă obiectiv în plan”) și 4 „Ce rezolvăm acum” (lista de probleme în ordinea importanței, urgențe, hotărâre / sarcină / nu acum) făcuți pe 16 dec. și publicați în 2026.12.16.6; pasul 5 „După sesiune” (revederea la 90 de zile în calendar, scorul priorităților și la întâlnirea liderilor, „Ce văd”, textul ales din notițe → SWOT / prioritate / problemă) făcut pe 17 dec. și publicat în 2026.12.17.1**: notițe ca document, atașamente, cifrele perioadei, cele patru întrebări, termometrul, SWOT-ul sesiunii comparat cu cel trecut, cu ⭐ candidați la priorități. Toți cei 5 pași sunt gata; vezi SCRIPT N8 și `docs/CERCETARE-PLANIFICARE.md`)
- [x] **6. Obiective pe departament, planul de lucrare, SWOT și SMART** (medie; **6c făcut pe 17 dec.:** pașii obiectivului ca sarcini, drumul uceniciei cu etapele fără nimic planificat, echipa de conducere cu înlocuitori (`stagesOf`, `discipleRoute`, `leadGaps`, `department.team`); **rămas pentru telefon (N6b pasul 8):** obiectivele online, după răspunsul la întrebarea din PLAN; **obiective pe departament, planul de lucrare din șablon, întâlnirea ca filă, sarcinile Listă / Coloane și calendarul cu abonament pe hub făcute pe 16 dec. (N6b 1–5; `reverb-cal` nedeployată), plus SWOT cu propuneri de la asistent și grafice în timp (N6b 6–7), nepublicate;** **6a făcut pe 16 dec., nepublicat, în conversația cu planul Râul Vieții:** masa de lucru din Lideri cu SMART pe obiective (`owner`, `due`), SWOT (`saveSwot`), flux de lucru și grafice, din `public/analyze-core.js`; **nu o reface.** **Rămas:** obiective pe departament, rubricile ProLider ale planului de lucrare, propunerile asistentului pentru SWOT, legătura cu calendarul (abonament .ics pentru Apple / Google)): rubricile ProLider (viziune, misiune, strategie,
  valori, scop, metode, activități, evaluare), „scop sau program?”, traseul uceniciei, echipa de conducere cu înlocuitori.
  Lucrul început la SWOT/SMART e în `git stash` („WIP analiza SWOT+SMART”, 16 dec.).
- [x] **7. Interfața de telefon cu bară jos și pagina „Azi”** (**7b făcut și publicat pe 17 dec. (app.reverbw.com, hub 2026.12.17.5):** scrierea sigură a programului (`rebaseItems`, `setItems {base}`, `assign {was}`), coada fără internet pe telefon, ultima copie la pornire fără semnal, intrarea liderului direct pe departamentul lui în „Azi”; **7a făcut pe 16 dec.:** zona „Azi” (findings + fixesFor, cel mult 7, o acțiune), Oameni mutat în Azi, starea salvării cu „Încearcă din nou”; mare): Azi · Program · Echipă · Sarcini · Mai mult, în Reverb online.
- [x] **8. Constatările și avertizările** (mică; **8c făcut pe 16 dec.:** butoanele de rezolvare pe fiecare rând (`fixesFor`); **8a+8b făcute pe 16 dec.:** `findings()` în `src/plan.js`; lista „Ce cere atenție” pe calculator (oprită până o pornește liderul) și în cardul liderului din Reverb online; ora de final a programului (`end`) + `timeLevel`; **rămas:** butonul de rezolvare direct pe fiecare rând): `serviceWarnings`, `noBreak`, `timeLevel` (azi nefolosită) adunate într-o listă.
- [x] **9. Resurse, apoi formare și integrare** (**9b făcut pe 17 dec.:** parcursul de integrare din șablon pe departament (🌱 în Echipe): pași bifați cu dată, mentor, materialele date dintr-odată, „E integrat” hotărât de lider, cifrele în Statistici și în fișa lunară, „Ce văd” pentru parcursurile oprite (`startPath` … `deletePath`, `pathInfo`); **9a făcut pe 16 dec.:** `saveResource` / `deleteResource` / `resourceDone`, dialogul 📚 din Echipe; mare).
- [x] **10. Evaluări lunare și trimestriale, statistici** (**10b făcut pe 17 dec.:** fișa lunară / trimestrială a departamentului pe șablonul „evaluare”, cu cifrele înghețate și ce s-a scris data trecută (`saveReview`, `reviewPeriod`, `reviewOf`); **10a făcut pe 16 dec.:** `deptStats(plan, from, to)`, Lideri → Statistici; medie): cifre despre departament, niciun scor pe persoană.
- [x] **11. Lumini și MD pe telefon, în biserică** (medie; **făcut 17 dec. publicat în 2026.12.17.9:** fila Lumini în m.html, `churchOnly`; MD era deja pe telefon): doar pe Wi-Fi-ul bisericii; nota de Blackout rămâne blocată.
- [x] **12. Automatizări pornite de lider** (mare; **făcut 17 dec. pe hub:** trei automatizări cu propuneri de aprobat, cheie unică, jurnal; **vizitatorul nou făcut tot pe 17 dec.**; **rămas:** rularea online prin reverb-notify): listă cu comutatoare, propuneri de aprobat, toate oprite din fabrică.
Prompturile pe sesiuni sunt în docs/SCRIPT.md („🚀 Planificare Next Level”, N1p–N12).
**De hotărât de proprietar înainte de etapa 2:** sarcinile, întâlnirile și obiectivele urcă online cu numele oamenilor?
Rubricile exacte ale planului de lucrare și etapele uceniciei (din fișierele atelierelor ProLider). Cine e lider în fiecare departament.

## 📱 Aplicația de telefon în Google Play și App Store (cerută pe 2026-12-29; brief-ul în docs/SCRIPT.md)

Un singur cod: `apps/mobile` (Capacitor) împachetează `apps/web`. E o extensie a programului de pe calculator, nu o copie a lui.
Nimic nu se trimite la Apple sau Google de aici: proprietarul apasă butoanele. Cheile de semnare nu intră în git.

- [x] **M0. Inventar** (29 dec.): ce face azi Reverb online pe telefon, ce vine de la server, ce merge fără internet. Arătat proprietarului.
- [x] **M1. Carcasa** (29 dec., nepublicat): `apps/mobile`, iPhone + Android, `com.reverbw.app`, „Reverb”, icon și ecran de pornire.
  Pornește în simulatorul de iPhone. `apps/ios` scos. **Rămas:** Android neconstruit (lipsesc Android Studio și Java pe acest Mac),
  un telefon adevărat, intrarea cu un link adevărat.
- [ ] **M2. Funcțiile de telefon:** a) **făcut 29 dec. (nepublicat):** programul, versurile și acordurile fără internet, doar în
  aplicație (`core/offline.js`); rămas de încercat fără internet pe un telefon adevărat; b) scanarea codului QR (și pentru
  intrarea mai simplă în aplicație, cerută de proprietar pe 29 dec.); c) notificări (cere schimbări pe Supabase: acordul
  proprietarului); d) **pregătit 29 dec. (nepublicat):** linkul apăsat deschide aplicația (`core/applink.js`); ca să meargă pe telefoane mai trebuie
  cele două fișiere pe site (`apps/mobile/scripts/make-links.mjs`: numărul echipei Apple, amprenta Android) și publicarea paginii.
- [ ] **M3. Confidențialitate:** pagina în română, ștergerea contului din aplicație (cere funcție nouă pe Supabase: acordul proprietarului).
- [ ] **M4. Pregătirea pentru magazine:** capturi, texte, etichetele de date, versiunea. **De hotărât:** numele din magazin
  („Reverb” singur e folosit de aplicația Reverb.com, „Reverb: Buy & Sell Music Gear”).
- [ ] **M5. Instrucțiuni pas cu pas** pentru build și urcare (Android Studio, Xcode, Play Console, TestFlight).
