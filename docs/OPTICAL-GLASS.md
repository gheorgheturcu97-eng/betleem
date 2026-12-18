# Reverb · Optical Glass (direcția vizuală nouă, decembrie 2026)

Sursa: „Reverb_Optical_Glass_Design.pdf” și „Reverb_Claude_Code.md” (proprietarul, 18 dec. 2026).
Ramura de lucru: `design/optical-glass`. **Nu se publică fără aprobarea proprietarului.**

## Cum e construit
- `apps/local-hub/public/og.css` — **un singur sistem**, încărcat ultimul pe fiecare pagină, totul sub `html.og`:
  1. **tokens**: suprafețe grafit (`--og-bg`, `--og-s1…s4`), text (`--og-fg`, `-2`, `-3`), tipografie (SF Pro prin
     fontul sistemului, Inter altfel; titlu 30, moment 14,5/500, metadate 11,5, cifre tabulare), spații, colțuri,
     focus vizibil, stări semantice independente de culoarea scenei (`--og-live`, `--og-next`, `--og-sel`, `--og-err`);
  2. **puntea**: variabilele vechi din `ds.css` / `calm.css` (`--l0`, `--fg`, `--acc`, `--r3`…) iau valorile noi, deci
     toate modulele se aliniază deodată, fără să schimbăm elemente sau comenzi;
  3. **componente**: ChromaticGlass (`cue-glass.css` / `cue-glass.js`), CueRow, StatusIndicator (`.og-status`: punct + cuvânt),
     LiveNextHeader (`.og-ln`), Inspector, SceneTile, EmptyState.
- Pornit/oprit: Vizualizare → „Optical Glass (aspectul nou)” (pe calculator, `rv.og`). Oprit = interfața de dinainte, neatinsă.
- Nu schimbă motoarele (proiecție, lumini, audio, MIDI, DMX, Art-Net, automatizări), adresele, rutarea sau scurtăturile.
  Antetul LIVE / URMEAZĂ doar arată; nu trimite nimic pe ecrane.

## Etape
| Etapa | Ce | Stare |
|---|---|---|
| 1 | Inventar, capturi de bază, plan | ✅ 18 dec. |
| 2 | Tokens + componente comune; Proiecție și Lumini | 🟡 18 dec.: prima trecere (vezi mai jos) |
| 3 | Planificare, grilă, echipe, cântări, invitații, lideri | 🟡 doar puntea de culori/tipografie |
| 4 | MD & Track, telefon (m.html, 44 px, inspector ca foaie de jos) | ⬜ |
| 5 | Teste, capturi comparative, raport, rollback; aprobare | ⬜ |

### Etapa 2, făcut pe 18 dec.
- **Proiecție:** antet LIVE / URMEAZĂ deasupra programului (titlu, slide x din y, minute, scena, bară de progres); rândurile
  programului de 54–64 px, titlu 14,5/500, metadate 11,5, durate tabulare; LIVE = număr roșu + „LIVE”, URMEAZĂ = număr conturat
  + „URMEAZĂ”, SELECTAT = inel alb; o cântare fără slide-uri primește „!” (lipsă spusă, nu ascunsă).
- **Lumini:** scenele sunt plăci de sticlă cu marginea în culorile reale ale scenei (Blackout neutru); scena activă are
  cuvântul „ACTIVĂ” și un inel, nu doar culoare; etichetele scenelor din coloana programului sunt sticlă cu margine colorată.
- **Planificare:** doar puntea (grafit neutru, tipografia nouă).

### De făcut în continuare (propuneri, nefăcute încă)
- Proiecție: inspectorul din dreapta pe noul material; bara de sus pe grupuri ca în PDF; Blackout ca separator compact în program.
- Lumini: grupuri de scene (zone, atmosfere, favorite), căutare; Stage Visualizer (hartă SVG) — **funcție nouă**, de aprobat.
- Planificare, Echipe, Cântări (bibliotecă tip Apple Music), Invitați, Lideri; MD & Track; telefonul.
- Măsurat CPU/GPU înainte și după pe Mac mini; testat 1920×1080 și 390 px.

## Rollback
Vizualizare → debifezi „Optical Glass”, sau nu se unește ramura. Fișierele noi: `og.css`; schimbări mici în `control.html`,
`planning.html` (clasa `og`, legătura la `og.css`, antetul LIVE/URMEAZĂ, clasele `og-next` / `og-miss`, plăcile scenelor).
