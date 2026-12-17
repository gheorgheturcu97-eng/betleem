# Motorul vizual „Lumina” — arhitectura și planul (propunere, 18 dec. 2026)

Concertul „Lumina a coborât în lume” (vezi lista în memoria proiectului). Cererea proprietarului: fundaluri care
**construiesc o poveste odată cu muzica**, cinematografice și realiste, cu punct culminant care crește lumina până aproape de
orbire. Nimic din acest document nu e implementat încă: așteaptă aprobarea.

## 1. Ce există azi (analiza din 18 dec.)
| Ce | Unde | Ce folosim |
|---|---|---|
| Fundal pe secțiune / pe slide | `src/server.js` `slideBackground()` (`it.slideBgs['l:'+label]`, `'#'+slide`) | schimbă fundalul la secțiune, dar **cu tăietură** (crossfade CSS) |
| Crossfade și buclă video fără cusătură | `public/client.js` `paintBackground`, `xfadeLoop` | rămân pentru MP4 |
| Fundal viu (shader) | `public/viu.js`: un singur pas, fără framebuffere, ~30 fps, scade singur rezoluția | **prea plat**: de aici „foarte slab” |
| Secțiunile cântării | etichetele slide-urilor (`parseSong` + `arrange`), ordinea o pune liderul | rămân sursa adevărului |
| MD&TRACK / Ableton | `mdState` {t, bpm, bar, sections} la 500 ms, **doar la operatori**; slide-ul urmează cue-urile (`followCues`) | ecranul din sală află secțiunea din slide; tempoul trebuie trimis și lui |
| Lumini pe secțiune | `lightsFollow()` → `song.lights[label]`, `lightFx` | cârligul pentru „orbirea” din sală |
| Imagini AI | `genBackgroundNow` (OpenAI `gpt-image-1`, 1536×1024, cheia bisericii) | plăci de pornire, apoi mărite |
| Proiectorul din sală | Epson 5030UBe = **1080p** | 4K nu se vede pe el; la 1080p avem buget pentru efecte mai bogate |

## 2. Arhitectura: un compozitor în straturi, pe placa video, în fereastra ecranului din sală
Totul rămâne în Reverb, în `main.html` (fereastra sălii e deja separată de interfața de control: interfața nu se blochează).

```
 Partitura vizuală (.scena, JSON)  ── momente pe secțiuni, aprobate de om
          │  secțiunea de pe ecran (slide) + tempoul (mdState trimis și sălii)
          ▼
 Dirijorul (JS)  ── interpolează lin TOȚI parametrii între momente (fără tăieturi), preîncarcă momentul următor
          ▼
 Compozitorul WebGL2 (mai multe treceri, HDR)
   1 Plăci: imagini/video realiste (cer, Betleem, iesle, cruce) în 2–3 straturi de adâncime → parallax, cameră lentă
   2 Atmosferă: ceață și nori în mișcare, peste și între straturi
   3 Lumină volumetrică: raze din sursa de lumină (radial, la jumătate de rezoluție), „god rays” prin nori
   4 Particule 3D pe GPU (50k–300k): praf auriu, zăpadă, stele; se pot strânge în forme: stea, iesle, coroană, cruce, CUVÂNT
   5 Strălucire (bloom pe 5 niveluri), expunere, ton cinematografic, vignetă, granulație fină
   6 „Orbirea”: expunerea urcă, bloom-ul se revarsă, un văl alb cald — o singură creștere lentă, NU clipiri
          ▼
 Versurile (kinetic.js / textul de azi) deasupra, zona lor ținută calmă
```

**Partitura vizuală** (câte una pe cântare, ca fișier `.scena` în media, se sincronizează ca orice fundal):
```json
{ "song": "O, cine este acest copil", "plates": ["cer-noapte.jpg", "dealuri.png", "pestera.png"],
  "moments": [
    { "at": "Intro",     "stage": 1, "exposure": 0.6, "particles": { "mode": "stele", "density": 0.3 }, "camera": "push-lent", "fade": 4 },
    { "at": "Verse 1",   "stage": 2, "fog": 0.5 },
    { "at": "Chorus",    "stage": 4, "light": { "pos": "stea", "rays": 0.8 }, "word": "auto" },
    { "at": "Chorus 3",  "stage": 6, "climax": true, "lights": "Orbire" } ] }
```
`at` = eticheta secțiunii pusă de lider (cu revenire „Verse 2 → Verse”, ca la lumini). `word: auto` = cuvântul cheie al
refrenului (`*cuvânt*` din cântare). `climax` = momentul de orbire; `lights` = scena de lumini care pornește odată cu el.

**Siguranță:** buton „Fundal de siguranță” (o imagine statică, instant), „Mai încet / Oprit” pentru efectul de orbire,
1080p ca mod sigur, scădere automată a calității dacă Mac mini-ul nu ține pasul, și un MP4 randat dinainte pentru fiecare
partitură (dacă placa video cedează, rulează filmul).

## 3. Interfața: Proiecție → „Fundaluri vii”
Fundalul live și momentul următor (previzualizare) · partitura cântării alese ca **timeline** cu marcajele secțiunilor și
cardurile momentelor (glisezi intensitatea, lumina, particulele, tranziția) · asociere cântare ↔ partitură · pornire/oprire ·
fundalul de siguranță. Asistentul: „vreau ca lumina să coboare treptat, iar la refren să se vadă ieslea” → **propune** o
partitură; operatorul o vede, o schimbă și o aprobă. Secțiunile nu le decide AI-ul.

## 4. Plan, pași mici (fiecare: teste, captură privită, „Înainte / Acum”, nimic stricat în ce există)
| Pas | Ce | Gata de văzut |
|---|---|---|
| V1 | Compozitorul: framebuffere HDR, bloom, expunere, orbire, plăci cu parallax, crossfade fără negru | 19–20 dec. |
| V2 | Particule 3D pe GPU + forme (stea, iesle, coroană, cruce, cuvânt) | 20–21 dec. |
| V3 | Partitura + dirijorul (interpolare pe secțiuni), tempoul trimis sălii | 21 dec. |
| V4 | „Fundaluri vii” în Proiecție: timeline, momente, siguranță | 22 dec. |
| V5 | Partiturile celor 12 momente ale concertului + asistentul care propune | 22–23 dec. |
| V6 | Repetiție pe Mac mini și proiector, reglaje, lumina de orbire în sală | 23–24 dec. |

Scenele de azi (`viu.js`) rămân cum sunt; „Nașterea” și „Mai mult decât o poveste” se refac ca partituri în motorul nou.
