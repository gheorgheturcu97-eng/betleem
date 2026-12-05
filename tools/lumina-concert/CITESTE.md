# „Lumina a coborât în lume”: tema vizuală a concertului (5 dec. 2026; direcția e aprobată)

Uneltele cu care s-a făcut propunerea vizuală pentru concertul de Crăciun (ecran central + două laterale ca ambianță).
Nimic de aici nu rulează în aplicație: de aici ies buclele video din Fundaluri și pagina-artefact a temei.

- `plates.html`: cele 11 tablouri, desenate cu un shader (o singură lumină pe axa centrală, auriu pe întuneric,
  albastru de noapte). O imagine lată 48:9 = ecran stâng | central | drept. `draw(tablou, lățime, înălțime, t, nivel)`.
- `render.cjs`: `node render.cjs draft` (mici, de privit) sau `node render.cjs final [nume…]` (3840×720, în `plate/`).
- `text.cjs`: ecranul central cu vorbe pe el, în fonturile din Reverb (Montserrat, Playfair Display, Lora). Vorbele sunt
  de probă (colinde vechi și două versete), nu versurile concertului.
- `hall.py`: pune ecranele și luminile pe poza sălii (`hall-red.png`, poza proprietarului, NU e în depozit): face din
  poză o hartă a luminii, o luminează din nou în culorile stării și desenează ecranele. `python3 hall.py [stare…]`.

Stările (aceleași la toate cântările): noapte, raza, cortina, aur, cer, slava, pace. Tablouri de poveste: betleem,
ieslea, pamant, val. Fără verde (covorul), fără stroboscop.

## Adăugate pe 5 decembrie, seara (după „da, mergem în direcția bună” și „vreau motion”)
- `plates.html` desenează și **bucle fără cusătură**: `drawLoop(tablou, lățime, înălțime, cadru, câte, ture, nivel)`.
  Ce se mișcă periodic (`sin(T)`) se închide singur; ce merge în linie dreaptă (praf, ceață) e desenat de două ori, la
  o buclă distanță, și trecut dintr-unul în altul. Primul cadru = cadrul de după ultimul (verificat pe pixeli).
- `loop.cjs`: `node loop.cjs <nume> [secunde=10] [fps=30] [înălțime=720]` → `out/loop/Lumina NN <Nume> - centru /
  stanga / dreapta.mp4` (1920×1080 fiecare, tăiate de ffmpeg din imaginea lată). În acest sandbox (fără placă video)
  un tablou durează 1,5–5 minute la 720p; pentru 1080p nativ se rulează pe un calculator cu placă video.
- `preview.sh`: copii mici ale buclelor pentru pagină (`page/v/<nume>-c|l|r.mp4` + o poză).
- `hall2.py`: sala cu **catifea burgund și voal alb** (schița proprietarului) și cele trei bare LED de jos (stânga pe
  catifea, centru pe voal, dreapta pe catifea): `python3 hall2.py [noapte raza zori aur slava val1 val2 val3 centru]`
  → `hall/v-<nume>.jpg`. Catifeaua înghite albastrul și aprinde auriul; voalul ia orice culoare.
- `page/build_page.py`: face pagina-artefact din `page/lumina.orig.html` (prima variantă): scena, demonstrația de text
  animat (pune inline `apps/local-hub/public/kinetic.js`, deci arată chiar modulul din Reverb), tablourile în mișcare,
  identitatea comună a celor 11 piese și planul de lumini. Pozele și filmele paginii (`page/img`, `page/v`) nu sunt în
  depozit; sunt în artefact. Vorbele de probă sunt versete (Ioan 1, Luca 2, Cornilescu) și colinde vechi, nu versurile
  concertului.
- Planul de lumini în vigoare pentru concert: `docs/LUMINI-CONCERT.md` (sus). Etapele din aplicație: `docs/PLAN.md`,
  Pasul 6+.
