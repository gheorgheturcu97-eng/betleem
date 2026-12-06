# Auditul interfeței (Etapa 1 din brief-ul de redesign, 2026-12-06)

Făcut pe un hub de probă cu date inventate (8 cântări, 7 momente, fundalurile din aplicație), cu Playwright:
calculator 1920×1080, 1512×900, 1280×800; telefon iPhone 13 (390×844). Reverb online cu `tools/reverb-online-fals`.
Capturile și măsurătorile: scriptul `audit.cjs` din sesiune (nu e în repo). Nimic din cod nu s-a schimbat în etapa asta.

## Ce merge bine (de păstrat)
- Nicio eroare JavaScript pe nicio pagină (calculator, telefon, sală, scenă, Reverb online).
- Nicio pagină nu face scroll orizontal din greșeală.
- Ușile „Ce faci azi?” (calculator și m.html) și bara de jos din Reverb online sunt clare.
- Planificarea pe calculator e aerisită; Reverb online pe telefon are ținte mari și liste care se încarcă pe bucăți.

## Probleme, în ordinea gravității

### P1. Proiectez: slide-urile nu se văd (cea mai gravă)
Sub previzualizări stau 3–4 rânduri de unelte (Secțiuni, aranjament, Rânduri, Text, font, mijloc, AA, 1 rând,
Colectă, Tranziție, Scenă, Acorduri, ton…): **18–23 de butoane deasupra slide-urilor**.
| Ecran | Înălțimea rămasă pentru slide-uri |
|---|---|
| 1920×1080 | 185 px (un rând de slide-uri) |
| 1512×900 (MacBook) | 120 px (jumătate de rând) |
| 1280×800 | **0 px**: slide-urile nu se văd deloc, trebuie derulat |
La 1280 aranjamentul (Verse 1, Chorus…) se așază pe verticală și împinge totul în jos.
**Direcția:** slide-urile ocupă tot spațiul din mijloc; uneltele momentului trec într-un singur rând compact
(cele des folosite) + „Aspect” (restul), cum e deja Inspectorul.

### P2. Prea multe butoane la vedere
Pagina de control are 478 de butoane în cod, 116–154 vizibile deodată (Proiectez / Toate funcțiile), 20 de ferestre.
Unele comenzi există de 2–3 ori: Colectă (`#qCollect` și `#lCollect`), mărimea textului (bara rapidă și Aspect),
Mesaj (bara de sus și meniul Prezentare), meniul de sus Fișier/Editare… (doar în „Toate funcțiile”) dublează „Mai mult”.
**Direcția:** fiecare comandă într-un singur loc; dublurile rămân doar ca scurtături, nu ca butoane.

### P3. Ținte mici
73–87 de butoane sub 26 px pe calculator (meniul de sus are 24 px înălțime, ✕ de pe fundaluri ~18 px).
Pe telefon, pagina de control are 93 de butoane sub 40 px (dar telefonul nu e făcut pentru ea, vezi P6).

### P4. Media: o singură listă lungă
Fundalurile, motion-ul, pozele de anunțuri și slide-urile de predică stau în aceeași listă (la Betleem: 446 de fișiere,
195 de filme). Folderele sunt pe un singur nivel. Filtrul Toate / Poze / Video se taie la 1280.
**Direcția:** foldere speciale (Anunțuri, Predici, Motion pe categorii), subfoldere, pozele care nu sunt fundaluri ținute
deoparte.

### P5. Ecranul de scenă și editorul lui (rezolvat parțial azi)
- Rezolvat: cuvintele care se rupeau la acord; slide-ul de prezentare pe tot ecranul.
- Rămas: editorul are doar mărime, culoare, aliniere, fundal; lipsesc fontul, chenarul, rotirea, poziția exactă,
  „literele cât încap în casetă”. Iconițele din editor sunt emoji, restul aplicației folosește Lucide.
  ProPresenter-ul bisericii are 7 aranjări (Configuration/Stage); se pot aduce.

### P6. Telefonul: două aplicații
Telefonul are Reverb online (cont, bara de jos) și m.html (pe Wi-Fi, prin adresă). Butonul „Mută slide-urile” din
Reverb online deschide m.html prin adresa calculatorului, iar azi telefonul nu a putut ajunge la ea
(„nu s-a putut conecta la server”). Pentru un voluntar: două aplicații, două feluri de a intra, linkuri.
**Direcția:** mutatul slide-urilor din Reverb online, prin cont, fără adresă (Pasul 3: securitatea, înainte).

### P7. Texte și detalii
- Reverb online: rândul de butoane de sus („Cer să iasă”) se taie la dreapta fără semn că mai e ceva.
- Câmpurile de dată arată „mm/dd/yyyy” (format american) pe calculator și pe telefon.
- Planificare: „Lideri 0” cu bulină roșie pe zero.
- Lumini: textul „Nicio scenă încă…” se rupe pe 5 rânduri într-o coloană îngustă; „Mesaj… (Enter)” se suprapune cu
  REVERB gravat.
- Multe explicații lungi direct în pagină (Reverb online, Lumini, MD&TRACK); ar trebui scurtate sau mutate la „?”.
- m.html amestecă emoji (🎸 📖) cu iconițe Lucide.

## Ce nu s-a putut verifica aici
Tableta reală, MacBook-ul real, Mac mini-ul din biserică, iPhone-ul real cu rețeaua bisericii, AI-ul (fără model),
MIDI / DMX pe aparate. Ferestrele de Setări nu s-au deschis în script (butonul era sub alt strat).

## Ordinea propusă (etapele 2–6)
1. P1 (slide-urile în mijloc) + P4 (media), pe o ramură, cu capturi înainte / după.
2. P5 (editorul scenei) + aranjările din ProPresenter.
3. P6 (telefonul fără link), după Pasul 3.
4. P2 / P3 / P7 (dubluri, ținte, texte), pagină cu pagină.
