# 💡 Lumini DMX în Reverb

Reverb are un motor de lumini propriu: trimite **DMX prin rețea** (Art-Net sau sACN) direct din hub, fără aplicații
cumpărate, fără internet și fără AI la rulare. Totul stă în tabul **💡 Lumini** și în fereastra **⚙ Instalația DMX**.

> **Stare (2026-12-09):** totul (F1–F8) e făcut și testat automat, dar **încercat doar în modul „Simulat”**.
> Pe aparatura reală n-a mers încă, pentru că biserica n-are deocamdată nimic prin care calculatorul să dea DMX
> (vezi „Hardware”). Pentru concertul din 20 decembrie luminile merg pe drumul vechi, **MIDI → pupitrul Operator 192**:
> totul despre asta e în [LUMINI-CONCERT.md](LUMINI-CONCERT.md). Cele două drumuri merg unul lângă altul.

## Pe scurt: cum circulă o lumină
```
program / secțiune / ⚡ Comandă / notă MIDI / buton / Asistent
        → scenă (lights.json) → motor (straturi, Master, Blackout, efecte)
        → 512 octeți pe univers → ieșire: Art-Net · sACN · Simulat → nod DMX → aparate
```
Codul: `apps/local-hub/src/lights/` (hub, Node) și `public/lights-dmx.js`, `lights-live.js`, `lights-profiles.js`,
`lights-presets.js` (pagini). Testele: `apps/local-hub/test/lights-*.test.js`.

## Hardware
| Ce | Merge? | Note |
|---|---|---|
| **Nod Art-Net** (ex. Eurolite USB/LAN-DMX, Enttec ODE, DMXking eDMX) | Da (scris și testat octet cu octet, neîncercat pe un nod real) | Calea recomandată. Nodul stă lângă lumini, calculatorul îi trimite pe rețea. |
| **Nod / consolă sACN (E1.31)** | Da (la fel) | Multe console și noduri moderne primesc sACN. |
| **Adaptor USB-DMX** (Enttec DMX USB Pro, Eurolite USB-DMX512 PRO) | **Nu încă** | Faza F9, după concert. Open DMX (fără „Pro”) nu e promis. |
| **Pupitrul Operator 192 + EDX-4RT de la biserică** | Doar prin **MIDI** | Pupitrul nu primește DMX de la calculator; îl comandă notele MIDI ([LUMINI-CONCERT.md](LUMINI-CONCERT.md)). |

Ca motorul DMX să aprindă lumini la biserică trebuie cumpărat **un nod Art-Net** (sau, după F9, un adaptor USB-DMX)
și legat în linia DMX a aparatelor. Atenție: un aparat ascultă de **un singur** stăpân DMX. Dacă nodul și pupitrul
sunt pe aceeași linie, trebuie un splitter/merger sau linii separate.

## Pornirea, pas cu pas (liderul)
1. Tabul 💡 Lumini → **⚙ Instalația DMX**.
2. **Ieșiri** (cel mult 8). Pentru fiecare: tipul și adresa.
   - **Art-Net:** IP-ul nodului (unicast, recomandat) sau broadcast (implicit `2.255.255.255`; pe Wi-Fi poate încărca
     rețeaua). Portul e 6454. Art-Net numără universurile de la 0; „Universul 1” din Reverb iese ca 0 + *baza*.
   - **sACN:** fără IP = multicast `239.255.x.y` (cere un switch cu IGMP), cu IP = unicast. Portul e 5568. Prioritatea e
     0–200, implicit 100. sACN numără de la 1; universul iese ca u + *baza*.
   - **Simulat:** nimic nu pleacă din calculator; valorile se văd doar pe harta universurilor. Bun pentru probe.
   - O ieșire poate primi doar anumite universuri (lista „universuri”).
3. **Aparatele** (patch): alegi profilul (generic sau importat), modul DMX, universul și adresa. Reverb propune prima
   adresă liberă și **nu trimite nimic** cât timp patch-ul are greșeli (adrese suprapuse, peste 512, profil lipsă).
   Opțional: limita de intensitate pe aparat (ex. 80%).
4. **Identifică** (aparatul clipește de 4 ori) și **Test de canal** (un canal la o valoare, peste tot în afară de
   Blackout; „Eliberează toate” îl scoate).
5. Comutatorul **„Lumini DMX”**: vine **oprit**. Până nu-l pornește liderul nu pleacă nimic, nici spre „Simulat”.

## Profilele aparatelor
- **Generice** (nu se schimbă, doar se copiază): Dimmer, Dimmer 16 bit, RGB, Dimmer + RGB, RGBW, Dimmer + RGBW, RGBA,
  RGBWW, CMY, Moving head simplu.
- **Import** din **QLC+** (`.qxf`) și **Open Fixture Library** (`.json`). Ce nu înțelegem devine „altceva” și apare
  într-o listă de avertismente. Nu ghicim. Profilul trece prin aceeași verificare înainte să poată fi folosit.
- **Editorul de profil:** canale, octet fin (16 bit), valori implicite, intervale cu nume (roată de culori, gobo,
  shutter/strobe).
- Canalele știute: intensitate, culori (R G B W, chihlimbar, UV, alb cald/rece, lime, CMY), pan/tilt, zoom, focus, iris,
  CTO (se estompează lin) și roată de culori, gobo, prismă, shutter, strobe, frost, viteză, macro, control (sar direct).
- Un aparat fără canal de dimmer (doar RGB) e estompat prin culori („dimmer virtual”).

## Scene, grupuri, panoul live (operatorul)
- **Grupuri:** un aparat poate fi în mai multe; ordinea din grup contează la efecte.
- **Scena:** rânduri „grup sau aparat → intensitate, culoare, efect, poziție”. Rândurile de jos câștigă. Are fade in,
  fade out și întârziere (secunde). Culori gata făcute (presete) sau `#rrggbb`. Cel mult 200 de scene.
- **Efecte pe grup:** chase, puls, curcubeu, cu viteză (o tură în secunde), direcție și fază („toate deodată” sau pe
  rând). „⏹ Stop efecte” le oprește pe toate.
- **Poziții** pentru moving head (pan/tilt cu nume, ex. „Pupitru”, „Cor”), cel mult 50.
- **Panoul live:** scenele mari, **BLACKOUT** roșu, faderul **Master**, faderele pe grup („peste automat”, rămân până la
  „Eliberează”), starea ieșirii (pachete/s, eroare), scena activă. Scenele MIDI vechi apar alături.

### Cine câștigă pe un canal
`Blackout` > `fader manual` > `scena apăsată` > `automat` (programul).
- **Blackout** pune intensitatea la 0 imediat; pozițiile și culorile rămân, ca moving head-urile să nu se rotească.
- **Master** scalează doar intensitatea.
- Motorul trimite 40 de cadre/s doar cât se mișcă ceva (fade, efect), altfel retrimite același cadru o dată pe secundă,
  ca nodurile să nu se stingă.

## Automat: luminile urmează programul
Aceleași legături ca la scenele MIDI, deci nu e nevoie de nimic nou:
- **pe moment** (`it.light`): scena vine când ajunge momentul pe ecran;
- **pe secțiune** (`song.lights["Chorus"]`): orice refren o folosește. „Verse 2” fără legătură proprie ia scena lui „Verse 1”;
- **pe slide:** scena pusă pe un anumit slide vine prima, când apare slide-ul.

O scenă apăsată de mână rămâne până la următoarea mutare din program. Butonul **„🤖 Automat”** oprește și pornește urmărirea.
După o repornire luminile rămân cum erau: prima privire doar ține minte unde e programul.

## ⚡ Comenzi și Ableton
- Acțiuni în ⚡ Comenzi: **💡 Scenă** (MIDI sau DMX; „@dmx-auto” = înapoi la automat), **Blackout** (pornit / oprit /
  comută), **Automat** (pornit / oprit) și **Art-Net brut** („1=255, 10-12=0”, pentru valori fără patch).
- **Ableton → lumini:** pe scenă, butonul **🎹 notă MIDI** învață o notă sau un CC (ex. de pe bus-ul IAC Driver).
  Când Ableton trimite nota, scena pornește. *Neîncercat încă cu set-ul real de concert.*
- O ⚡ Comandă poate fi pusă și pe un moment sau pe un slide.

## Asistentul (AI)
Asistentul (Claude sau Ollama) are unelte structurate, care trec prin aceeași validare ca butoanele:
`lights_list`, `lights_control` (blackout, efecte, nivel, automat), `lights_save_scene`, `lights_duplicate_scene`,
`lights_delete_scene` (cu confirmare), `lights_link` (scenă pe moment și pe secțiuni), `lights_preview` (fără să
trimită nimic), `lights_validate`, `lights_save_position`.
- Lucrează doar cu aparatele, grupurile și culorile din instalație. Ce nu există e refuzat.
- Face și schimbă scene, dar **nu le pornește** singur. Pe lumini trimite omul, o legătură din program sau o comandă
  cerută explicit („pornește scena X”).
- Încercat cu Ollama `qwen3:8b` pe un hub de test.

## Unde stau datele
- `Documents/Betleem/lights.json`: ieșiri, aparate, profile proprii, grupuri, scene, poziții, starea (pornit, Master,
  Blackout, scena activă). Scrierea e atomică (`.tmp` apoi redenumire). **Nu** urcă în sincronizarea online și nu e în
  `library.json`.
- Legăturile rămân în bibliotecă: `it.light` pe moment și `song.lights` pe cântare.
- Faderele manuale pe grup **nu** se păstrează după repornire.

## Cine ce poate
| Rol | Poate |
|---|---|
| Lider | tot: pornește/oprește DMX, ieșiri, aparate, grupuri, profile, import |
| Operator | scene, efecte, poziții, Blackout, Master, faderele, automat, Identifică, test de canal |
| Ceilalți | doar văd |

## Limite (de știut înainte de o slujbă)
1. **Neîncercat pe aparatură reală.** Pachetele Art-Net și sACN sunt verificate octet cu octet în teste, dar nu pe un nod.
   Prima probă reală: un singur aparat, „Identifică”, apoi „Test de canal”.
2. **USB-DMX lipsește** (F9, după concert).
3. **sACN multicast** cere un switch cu IGMP. Dacă nu ajunge, pune IP-ul nodului (unicast).
4. **Art-Net pe broadcast** pe Wi-Fi poate încărca rețeaua. Folosește IP-ul nodului.
5. **La închiderea Reverb:** nodurile Art-Net țin de obicei ultima imagine. La sACN, receptorilor li se spune „stop”, iar
   ce fac atunci depinde de ei.
6. **Importul de profile** e testat pe exemple mici, nu pe fișierele aparatelor de la biserică.
7. **Mișcările stânga–dreapta pe barele LED** cer ca fiecare bară să aibă adrese separate, plus nodul. Sunt planificate
   după Crăciun.
8. **Plafoane:** 8 ieșiri, 512 aparate, 200 de profile proprii, 100 de grupuri, 200 de scene, 50 de poziții.

## Erori
- Ieșirea căzută (cablu, IP greșit) **nu oprește hub-ul**: starea ieșirii arată eroarea, iar Reverb reîncearcă singur
  după o secundă.
- Patch-ul cu greșeli: nu pleacă nimic, iar fereastra arată ce e greșit.
- Comenzile fără drept răspund „Doar operatorul” / „Instalația de lumini o schimbă doar liderul”.
