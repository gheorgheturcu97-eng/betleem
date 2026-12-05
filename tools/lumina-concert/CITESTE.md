# „Lumina a coborât în lume”: tablourile concertului (propunere, 5 dec. 2026, încă neaprobată)

Uneltele cu care s-a făcut propunerea vizuală pentru concertul de Crăciun (ecran central + două laterale ca ambianță).
Nimic de aici nu e folosit de aplicație. Dacă propunerea e aprobată, din `plates.html` se fac buclele video.

- `plates.html`: cele 11 tablouri, desenate cu un shader (o singură lumină pe axa centrală, auriu pe întuneric,
  albastru de noapte). O imagine lată 48:9 = ecran stâng | central | drept. `draw(tablou, lățime, înălțime, t, nivel)`.
- `render.cjs`: `node render.cjs draft` (mici, de privit) sau `node render.cjs final [nume…]` (3840×720, în `plate/`).
- `text.cjs`: ecranul central cu vorbe pe el, în fonturile din Reverb (Montserrat, Playfair Display, Lora). Vorbele sunt
  de probă (colinde vechi și două versete), nu versurile concertului.
- `hall.py`: pune ecranele și luminile pe poza sălii (`hall-red.png`, poza proprietarului, NU e în depozit): face din
  poză o hartă a luminii, o luminează din nou în culorile stării și desenează ecranele. `python3 hall.py [stare…]`.

Stările (aceleași la toate cântările): noapte, raza, cortina, aur, cer, slava, pace. Tablouri de poveste: betleem,
ieslea, pamant, val. Fără verde (covorul), fără stroboscop.
