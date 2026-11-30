# Audit MD & Track · spre un DAW de worship (25–26 noiembrie 2026)

Copiat din documentul Claude „Reverb · MD & Track”, tabul „Audit și plan DAW” (documentele Claude nu se mută între
conturi). Scriptul cerut de proprietar: IMPORT → ANALIZĂ → ARANJARE → SONG MAP → REPETIȚIE → LIVE.

## 1. Arhitectura (la audit)

| Parte | Unde | Cum lucra |
| --- | --- | --- |
| Motor audio | `public/music.js` → `Multitrack` | un `<audio>` pe track, prin Web Audio (volum, pan, mute, solo, metru); citire de pe disc |
| Transport și ceas | `Multitrack.time` | ceasul = poziția primului track; UI-ul o citește la fiecare cadru |
| Tempo / ton | `setRate` / `pitch-worklet.js` | tempo = viteza fiecărui `<audio>` (stretch separat pe track); ton = AudioWorklet pe track |
| Metronom | `Metronome.playWith` | programat în avans pe ceasul AudioContext, aliniat la track-uri |
| BPM și măsura 1 | `detectBeat` | lovituri + potrivire liniară (0,01 BPM); accentul = măsura 1 |
| Secțiuni | `cues` pe fiecare cântare din program | marcaje în secunde, legate de slide-uri; fără bară/beat, încredere, sursă |
| Waveform | `peaksFor` în control.html | decodare completă pe firul principal, peaks în RAM |
| Ghid vorbit | `guide.js` | voci FS2S sau vocea calculatorului; Click + Guide offline |
| Analiză ghid / cue | `voice.js` + control.html | Whisper (transformers.js); cuvinte → secțiuni |
| Comenzi vocale | `voice.js` `parseMusicCommand` | listă fixă de comenzi, fără AI generativ |
| MIDI | `lights.js` | doar ieșire pentru lumini |
| Rutare | `Multitrack.link/routeTrack` | track pe principal, ieșire mono/pereche; click și pad pe bus-uri; talkback |
| Import | control.html + `src/ableton.js` | audio, .zip de multitrack, Ableton .als |
| Telefon | m.html + WebSocket | butoane de secțiuni și transport, pe Wi-Fi-ul bisericii |

## 2. Probleme găsite (măsurat pe 8 track-uri WAV de 90 s, Chromium fără placă de sunet)

1. Track-urile se depărtau: la tempo 1,15 până la 437–553 ms, cu 12 salturi în 20 s; la 0,92 fix ~50 ms.
2. Pornirea nu era simultană: 33–51 ms; la prima redare după încărcare un track pornea din altă parte.
3. Ceasul transportului era un track, nu ceasul audio.
4. Tempo-ul se întindea separat pe fiecare track (cauza derivei).
5. Waveform-ul și analiza decodau fișierul întreg pe firul principal, fără cache.
6. Secțiunile erau în secunde, fără bară/beat, încredere, sursă, „blocat”.
7. control.html are ~4.900 de rânduri: starea audio și UI amestecate.
8. MIDI doar spre lumini. 9. Comenzile vocale fără cuvânt-declanșator, aliasuri sau protecție la zgomot.

## 3. Păstrăm / refactorizăm
Păstrăm: detectBeat, metronomul programat, rutarea, importurile, comenzile vocale cu listă fixă, Whisper local, telefonul.
Refactorizăm: motorul (un ceas, AudioWorklet), Song Map (`songmap.js`), analiza într-un Worker cu cache, MD & Track scos
din control.html.

## 4. Etapele (bifate în docs/PLAN.md, „Pasul 1+”)
E1 audit ✔ · E2a pornire aliniată + ținere în pas prin viteză ✔ · E2b „Motor nou (probă)” ✔ · E3 click în motor ✔ ·
E4 Song Map · E5 Arrangement Workspace · E6 analiză în Worker + structură cu încredere · E7 versurile după Song Map ·
E8 biblioteca NAS · E9 comenzi vocale · E10 MIDI · E11 rutare cu bus-uri + validare pe aparatură.
Decizie RAM: deocamdată MacBook M1 Pro 16 GB (ajunge pentru cântarea curentă + următoarea).

## 5. Rezultatele (E2a, motorul vechi; diferența maximă dintre track-uri)

| Situația | Înainte | Acum |
| --- | --- | --- |
| La pornire | 33–51 ms; un track pornea din altă parte | 0 ms în 9 din 10 rulări, 8 ms într-una |
| Tempo 1,00 | 40–53 ms, cu salturi | 10–37 ms, fără salturi |
| Tempo 0,92 | 18–55 ms | 13–30 ms |
| Tempo 1,15 | 60–553 ms, 2–12 salturi / 20 s | 15–92 ms (de obicei sub 35), 0 salturi |

E2b/E3 (motorul nou, `public/stem-worklet.js` + `StemEngine` în music.js, comutator ⚙ Rutare → Motor audio):
copie exactă la tempo original; la 1,25 track-urile identice între ele și tonul păstrat; saltul la momentul planificat
fără click; click-ul pe eșantion, accent pe măsura 1, pe grila cântării și după salt. Teste: `test/stem-engine.test.js`,
`test/music-sync.test.js`. **Neverificat pe placa de sunet.**
