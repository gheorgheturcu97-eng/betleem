# Luminile pentru „Concert de colinde: El, Lumina lumii” (20 decembrie 2026)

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
