# Luminile pentru „Concert de colinde: El, Lumina lumii” (20 decembrie 2026)

> **PLANUL ÎN VIGOARE (2026-12-02, seara): „o culoare pe scenă”, 24 de scene în Bank 1–3.** Planul A–O de mai jos
> (secțiunile vechi) e înlocuit de acesta. Scenele vechi `concert-a`…`concert-o` de pe MacBook nu se mai folosesc.

## Planul nou: o culoare pe scenă
FADE TIME 3 s pentru toate. Barele din centru (Scanner 2) și cea de la tobe (Scanner 3) au aceeași culoare; bara de sus
(Scanner 4) se aprinde doar la „Lumina a venit”. Halogenele „stinse” stau la 5% (preîncălzire); doar „Stins” are 0.
În Reverb: scene MIDI, Notă, canal 1, nota din tabel, valoare 127, trecere 0.

### Bank 1–2: culori fără lumină pe oameni (halogene la 5%)
| Bank / Sc. | Nota | Nume | Bare centru + tobe R/G/B | Bara sus | Halogene |
|---|---|---|---|---|---|
| 1/1 | 0 | Proiectoarele (albe) | 0 | 0 | toate 100 |
| 1/2 | 1 | Roșu | 100/0/0 | 0 | 5 |
| 1/3 | 2 | Portocaliu | 100/25/0 | 0 | 5 |
| 1/4 | 3 | Auriu | 100/45/0 | 0 | 5 |
| 1/5 | 4 | Galben | 100/80/0 | 0 | 5 |
| 1/6 | 5 | Verde | 0/100/0 | 0 | 5 |
| 1/7 | 6 | Turcoaz | 0/100/100 | 0 | 5 |
| 1/8 | 7 | Albastru deschis | 0/50/100 | 0 | 5 |
| 2/1 | 8 | Albastru | 0/0/100 | 0 | 5 |
| 2/2 | 9 | Violet | 50/0/100 | 0 | 5 |
| 2/3 | 10 | Magenta | 100/0/100 | 0 | 5 |
| 2/4 | 11 | Roz | 100/10/40 | 0 | 5 |
| 2/5 | 12 | Alb cald | 100/55/15 | 0 | 5 |
| 2/6 | 13 | Alb | 100/100/100 | 0 | 5 |
| 2/7 | 14 | Lumina a venit | 100/100/100 | 100/100/100 | toate 100 |
| 2/8 | 15 | Stins | 0 | 0 | 0 |

### Bank 3: culori cu lumină pe oameni (Sala 30, Fundal 5, Față 5–8 la 80)
| Bank / Sc. | Nota | Nume | Bare centru + tobe R/G/B |
|---|---|---|---|
| 3/1 | 16 | Roșu + oameni | 100/0/0 |
| 3/2 | 17 | Auriu + oameni | 100/45/0 |
| 3/3 | 18 | Magenta + oameni | 100/0/100 |
| 3/4 | 19 | Albastru + oameni | 0/0/100 |
| 3/5 | 20 | Violet + oameni | 50/0/100 |
| 3/6 | 21 | Roz + oameni | 100/10/40 |
| 3/7 | 22 | Alb cald + oameni | 100/55/15 |
| 3/8 | 23 | Turcoaz + oameni | 0/100/100 |

### Pe momentele concertului
| # | Moment | Scenă (nota) |
|---|---|---|
| — | Intrarea publicului | Proiectoarele (0) |
| 1 | Veniți să ne-nchinăm Lui (flashmob) | Auriu + oameni (17) |
| 2 | Ioan 1:1-9 (înregistrat) | Albastru (8) |
| 3 | Poezie: copilul bolnav | Violet + oameni (20) |
| 4 | Lumina să o urmezi | Alb cald + oameni (22) |
| 5 | Monolog: Singurătatea bunicii | Albastru + oameni (19), la final Stins (15) |
| 6 | Tu-mi ești Lumina | Alb cald + oameni (22) |
| 7 | Monolog scurt: Alex | Alb cald + oameni (22) |
| 8 | Why God? | Violet + oameni (20) |
| 9 | Lumina să o urmezi (copiii) | Auriu + oameni (17) |
| 10 | Pantomimă: Everything | Roșu + oameni (16) |
| 11 | Lumina lumii (Emi) | Alb cald + oameni (22) |
| 12 | Predică-dialog | Proiectoarele (0) |
| 13 | Lumina lumii (Revers) | Auriu + oameni (17) |
| 14 | O, cine este acest copil | Albastru + oameni (19) |
| 15 | Intervenție | Proiectoarele (0) |
| 16 | Cum o piesă-n premieră | Roz + oameni (21) |
| 17 | S-a născut Mesia Împărat | Auriu + oameni (17) |
| 18 | Noel (BBSO) | Albastru + oameni (19); Bridge → Lumina a venit (14) |
| 19 | Peste pământ (BBSO) | Turcoaz + oameni (23) |
| 20 | Prințul Păcii a venit | Auriu + oameni (17); aplauze → Proiectoarele (0) |

---

# (Vechi) Planul A–O, înlocuit

Planul de lumini făcut cu proprietarul pe 2026-12-02. Pe MacBook e deja pus în Reverb. Pe calculatorul de la biserică
(Mac mini) trebuie pus la fel: scenele de lumini nu se sincronizează între calculatoare, programele da.

## Instalația (cum e legată)
- Pupitru **Eurolite DMX Operator 192**. Mac → cablu USB–MIDI → **MIDI IN** al pupitrului. Pupitrul pe **canalul MIDI 1**
  (MIDI/ADD, apoi BANK ▲▼, apoi MIDI/ADD).
- Pupitrul dă câte 16 canale DMX fiecărui buton Scanner: Scanner 1 = canalele 1–16, Scanner 2 = 17–32 și tot așa.
- **Scanner 1** (dimmerele Eurolite EDX-4RT de pe grindă, cu halogene): fader 1 = Sala, 2 = liber, 3 = fundal stânga,
  4 = fundal dreapta, 5 = față stânga, 6 = față stânga-mijloc, 7 = față mijloc, 8 = față dreapta.
- **Scanner 2**: toate barele LED pe adresa **017**, în modul cu 3 canale. Fader 1 = roșu, 2 = verde, 3 = albastru,
  iar toate barele fac aceeași culoare.
- Ordinea pe cablul DMX: pupitru → barele LED de jos → cablul care urcă → dimmerele de sus.
- Pupitrul ascultă note MIDI: **nota = (bank − 1) × 8 + (scena − 1)** pentru Bank 1–15. Notele 120–127 sunt Chase 1–8.
  Nu există notă pentru Blackout.

## Cele 15 scene
În pupitru se salvează ca **Bank 1, scenele 1–8 = A–H** și **Bank 2, scenele 1–7 = I–O**. FADE TIME pe 3–5 s.
În Reverb fiecare e o scenă MIDI cu un singur mesaj: Notă, canal 1, numărul din tabel, valoarea 127. Fără fade în Reverb,
fade-ul îl face pupitrul.

| id Reverb | Nume | Bank / Scena | Nota | Sala (1) | Fundal (3–4) | Față (5–8) | Bare R / G / B (%) |
|---|---|---|---|---|---|---|---|
| concert-a | A · Intrare | 1 / 1 | 0 | 80 | 0 | 0 | 60 / 33 / 9 |
| concert-b | B · Flashmob | 1 / 2 | 1 | 100 | 80 | 100 | 100 / 35 / 0 |
| concert-c | C · Întuneric (Ioan 1) | 1 / 3 | 2 | 0 | 0 | 0 | 0 / 10 / 60 |
| concert-d | D · Poezie / monolog | 1 / 4 | 3 | 10 | 0 | 6–7 la 70 | 20 / 0 / 40 |
| concert-e | E · Singurătatea bunicii | 1 / 5 | 4 | 0 | 0 | 6–7 la 60 | 0 / 20 / 50 |
| concert-f | F · Cântare caldă | 1 / 6 | 5 | 20 | 60 | 80 | 100 / 55 / 15 |
| concert-g | G · Why God? | 1 / 7 | 6 | 0 | 40 | 6–7 la 70 | 50 / 0 / 100 |
| concert-h | H · Stins lin | 1 / 8 | 7 | 0 | 0 | 0 | 0 / 0 / 0 |
| concert-i | I · Pantomimă (roșu) | 2 / 1 | 8 | 0 | 0 | 5 și 8 la 60 | 100 / 0 / 0 |
| concert-j | J · Predică | 2 / 2 | 9 | 40 | 30 | 100 | 40 / 22 / 6 |
| concert-k | K · Colinde aurii | 2 / 3 | 10 | 30 | 80 | 90 | 100 / 35 / 0 |
| concert-l | L · Noapte de Crăciun | 2 / 4 | 11 | 15 | 40 | 6–7 la 80 | 0 / 10 / 60 |
| concert-m | M · Lumina a venit | 2 / 5 | 12 | 50 | 100 | 100 | 100 / 100 / 100 |
| concert-n | N · Final, toți | 2 / 6 | 13 | 100 | 100 | 100 | 100 / 60 / 0 |
| concert-o | O · Aplauze / ieșire | 2 / 7 | 14 | 100 | 40 | 40 | 100 / 55 / 15 |

Culorile butoanelor în Reverb (opțional): A #f5d08a, B #f5a300, C #1b2a6b, D #6a3d8f, E #2f5d8a, F #ffb35c, G #7b2cbf,
H #444444, I #d62828, J #f2c98a, K #f5a300, L #1d3f8f, M #ffffff, N #ffc300, O #ffb35c.

## Halogenele: aprindere lină și preîncălzire (cerut de proprietar, 2026-12-02)
- **FADE TIME pe minimum 3 s** toată seara (halogenele nu se aprind brusc de la rece). Excepție: L → M, unde
  halogenele din față sunt deja calde, poate fi 1–2 s.
- **Preîncălzire:** în scenele întunecate halogenele stau la **5%**, nu la 0 (filamentul rămâne cald). Doar H · Stins
  și finalul ajung la 0. Dacă 5% se vede deranjant, se pune 3%. Dacă dimmerele EDX-4RT au în meniu „Preheat”, se poate
  pune acolo 5%, iar în scene rămân valorile de mai jos.

| Scenă | Sala (1) | Fundal (3–4) | Față (5–8) |
|---|---|---|---|
| A · Intrare | 80 | 5 | 5 |
| B · Flashmob | 100 | 80 | 100 |
| C · Întuneric | 5 | 5 | 5 |
| D · Poezie | 10 | 5 | 6–7: 70, 5 și 8: 5 |
| E · Bunica | 5 | 5 | 6–7: 60, 5 și 8: 5 |
| F · Cântare caldă | 20 | 60 | 80 |
| G · Why God? | 5 | 40 | 6–7: 70, 5 și 8: 5 |
| H · Stins | 0 | 0 | 0 |
| I · Pantomimă | 5 | 5 | 5 și 8: 60, 6–7: 5 |
| J · Predică | 40 | 30 | 100 |
| K · Colinde aurii | 30 | 80 | 90 |
| L · Noapte de Crăciun | 15 | 40 | 6–7: 80, 5 și 8: 5 |
| M · Lumina a venit | 50 | 100 | 100 |
| N · Final | 100 | 100 | 100 |
| O · Aplauze | 100 | 40 | 40 |

## Barele LED pe grupuri (după poza scenei, 2026-12-02)
- 3 bare în centru, pe podea, la baza celor doi stâlpi de lemn și sub panoul din mijloc, luminând în sus →
  **017 / Scanner 2**.
- 1 bară în camera de tobe, pe jos, în spatele tobelor → **033 / Scanner 3**.
- 1 bară sus, la proiector, spre oameni (peste capete), pentru „Lumina a venit” → **049 / Scanner 4**.
- Toate în modul cu 3 canale (fader 1 roșu, 2 verde, 3 albastru). Fără verde (peretele e verde).

| Scenă | Centru (Scanner 2) R/G/B | Tobe (Scanner 3) | Sus (Scanner 4) |
|---|---|---|---|
| A | 60/21/0 | 40/14/0 | 0 |
| B | 100/35/0 | 100/35/0 | 0 |
| C | 0/10/60 | 0/0/20 | 0 |
| D | 20/0/40 | 0 | 0 |
| E | 0/20/50 | 0 | 0 |
| F | 100/55/15 | 60/30/8 | 0 |
| G | 50/0/100 | 30/0/60 | 0 |
| H | 0 | 0 | 0 |
| I | 100/0/0 | 60/0/0 | 0 |
| J | 40/22/6 | 0 | 0 |
| K | 100/35/0 | 100/35/0 | 0 |
| L | 0/10/60 | 0/5/30 | 0 |
| M | 100/100/100 | 100/100/100 | 100/100/100 |
| N | 100/60/0 | 100/60/0 | 50/50/50 |
| O | 100/55/15 | 60/30/8 | 0 |

Aceste două tabele înlocuiesc coloanele de halogene și de bare din tabelul de mai sus.

## Legăturile din program (`light` pe moment)
Pozițiile din serviciul „Concert de colinde: El, Lumina lumii” (2026-12-20 18:00):

| # | Moment | Scenă |
|---|---|---|
| 1 | Veniți să ne-nchinăm Lui (flashmob cu copiii) | concert-b |
| 2 | Ioan 1:1-9 (înregistrat) | concert-c |
| 3 | Poezie: copilul bolnav (Josh) | concert-d |
| 4 | Lumina să o urmezi | concert-f |
| 5 | Monolog: Singurătatea bunicii | concert-e (la final se apasă H de mână) |
| 6 | Tu-mi ești Lumina | concert-f |
| 7 | Monolog scurt: Alex introduce piesa | concert-d |
| 8 | Why God? | concert-g |
| 9 | Lumina să o urmezi (refrenul cu copiii) | concert-f |
| 10 | Pantomimă: Everything (dependențe) | concert-i |
| 11 | Lumina lumii (Emi) | concert-f |
| 12 | Cuvântul s-a făcut trup: predică-dialog | concert-j |
| 13 | Lumina lumii (Revers) | concert-k |
| 14 | O, cine este acest copil | concert-l |
| 15 | Intervenție | concert-j |
| 16 | Cum o piesă-n premieră | concert-k |
| 17 | S-a născut Mesia Împărat | concert-k |
| 18 | Noel (BBSO) | concert-l, iar secțiunea „Bridge” din cântarea Noel (`song.lights.Bridge`) → concert-m |
| 19 | Peste pământ (BBSO) | concert-k |
| 20 | Prințul Păcii a venit | concert-n |

A (înainte de început), H (stins) și O (aplauze) se pornesc de mână, din tabul 💡 Lumini.

## Cum se pune pe un calculator
1. **Reverb închis** (altfel își rescrie biblioteca). Fă o copie: `Documents/Betleem/library.json` →
   `library.backup-<timp>.json`.
2. În `library.json`: `lights.scenes` primește cele 15 scene, de forma
   `{ "id": "concert-a", "name": "A · Intrare", "color": "#f5d08a", "fade": 0, "msgs": [{ "type": "note", "ch": 1, "n": 0, "v": 127 }] }`.
   Scenele care există deja și nu încep cu `concert-` rămân.
3. În `plan.services` (serviciul concertului), și în `setlist` dacă e programul deschis în Live, fiecare moment
   primește `"light": "<id>"` după tabelul de mai sus. Cântarea Noel din `songs` primește `"lights": { "Bridge": "concert-m" }`.
4. Pornești Reverb → Proiectez → tabul 💡 Lumini: bifezi „Lumini de pe acest calculator” și alegi cablul USB–MIDI.
   Sub fiecare moment din program trebuie să apară „💡 <scena>”.
5. Proba: apeși o scenă în tabul Lumini, iar pupitrul trebuie să sară pe scena din bancă.
