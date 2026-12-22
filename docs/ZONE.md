# 🖥 Zonele calculatoarelor

Reverb are patru zone: **🗓 Planificare, 🖥 Proiecție, 🎚 MD&TRACK, 💡 Lumini**. Fiecare calculator își alege zonele
lui. Pe un calculator pornește doar ce ține de zonele lui; comenzile ajung la calculatorul care are zona.

> **Stare (2026-12-22):** Z1–Z4 sunt publicate (Z1 în 2026.12.2.14, Z2 în .17, Z3 în .20, Z4 în .23) și verificate pe hub-uri de test.
> **Neîncercat încă pe Mac mini și MacBook împreună** (vezi „Proba pe calculatoarele reale”, mai jos).

---

## Pentru voluntari

### Duminica: ce face fiecare calculator
Bifele se pun **o singură dată** pe fiecare calculator; rămân și după repornire și după actualizări.

| Calculator | Zone (propunerea din plan) | Ce vede voluntarul când pornește Reverb |
|---|---|---|
| **Mac mini** (cu proiectorul) | 🖥 Proiecție + 💡 Lumini | ușile „Proiectez” și „Lumini” |
| **MacBook** (la trupă / MD) | 🎚 MD&TRACK + 🗓 Planificare | ușile „MD&TRACK” și „Planificare” |

Proprietarul poate schimba oricând această împărțire. Un calculator cu o singură zonă intră direct în ea, fără
să mai întrebe „Ce faci astăzi?”. **„Toate funcțiile”** rămâne mereu la îndemână, pe orice calculator.

### Cum alegi zonele unui calculator
1. Pe acel calculator: meniul bisericii → **🖥** (Mai multe calculatoare).
2. La **„Ce face acest calculator”** bifezi zonele lui. Se salvează imediat.
3. Dacă nu știi ce să bifezi: dedesubt scrie **„Ce poate duce acest calculator”**, cu ✓ / ✕ și motivul
   (monitoare, memorie, ieșiri audio). **„Bifează propunerea”** pune bifele pentru tine; poți să le schimbi.
4. **„Poate duce ca rezervă”**: zonele pe care le preia dacă celălalt calculator lipsește (de exemplu MacBook-ul
   „poate duce” Proiecție, Mac mini-ul „poate duce” MD&TRACK).

Până nu bifezi nimic, un calculator face **tot**, exact ca înainte.

### Tabelul cu toate calculatoarele
Tot în 🖥, dedesubt: un rând pe calculator. **●** = are zona, **◐** = poate duce, punct verde = online.
Dacă o zonă nu e pe niciun calculator online, apare **⚠ Niciun calculator online nu are: …**.

### Mesajele pe care le poți vedea
| Mesaj | Ce înseamnă | Ce faci |
|---|---|---|
| **⚠ Niciun calculator cu MD&TRACK nu e conectat: comanda se face aici…** | Telefonul (sau Asistentul) a cerut ▶ / ⏸ / o secțiune, dar calculatorul cu MD&TRACK e închis sau deconectat. Calculatorul principal a pornit el track-urile, ca slujba să nu se oprească. | Nimic urgent. După slujbă: pornește Reverb pe calculatorul cu MD&TRACK sau verifică bifele în 🖥. |
| **… o preia „X” (poate duce)** | Calculatorul cu zona lipsește; îl înlocuiește cel bifat ca rezervă. | Ca mai sus. |
| **🎚 Acest calculator nu are zona MD&TRACK: pornesc motorul audio aici** | Ai deschis MD&TRACK de mână pe un calculator fără zona asta. Merge, doar că încarcă track-urile și aici. | Dacă a fost din greșeală, întoarce-te la ușa ta (clic pe numele zonei, sus). |
| **🎚 Am primit o comandă MD&TRACK, dar cântarea de acum nu are track-uri** | Comanda a venit, dar cântarea aleasă n-are track-uri. | Alege cântarea cu track-uri în MD&TRACK. |

### Ce rămâne pe bifele vechi (nu ține de zone)
- **„Muzica se aude de pe acest calculator”** (🎵 Audio, muzica dinainte de serviciu) și **„Lumini de pe acest
  calculator”** (Lumini MIDI, cablul spre pupitru): le bifezi pe calculatorul la care e legat cablul.
- Ecranele, luminile DMX, ⚡ Comenzile și Asistentul lucrează pe programul comun: se văd și merg de pe orice calculator.

### Asistentul cu AI local (Ollama)
În 🖥, jos: **„AI-ul local al Asistentului rulează pe …”**. Alegi calculatorul cu cea mai multă memorie (Mac mini-ul
are 24 GB) și apeși **Verifică**. Dacă scrie „Nu răspunde”, pe acel calculator trebuie făcut o dată, de proprietar,
în Terminal, apoi repornit Ollama:
```bash
launchctl setenv OLLAMA_HOST 0.0.0.0
```

---

## Proba pe calculatoarele reale (de făcut la o repetiție)
1. Pe Mac mini: 🖥 → bifează Proiecție + Lumini. Pe MacBook: MD&TRACK + Planificare. În tabel, amândouă se văd online,
   cu zonele lor.
2. Repornește Reverb pe Mac mini: trebuie să apară doar ușile Proiectez și Lumini; în Activity Monitor, Reverb pe
   Mac mini nu mai ține track-urile în memorie.
3. De pe telefon, ▶ la MD&TRACK: track-urile pornesc pe **MacBook**, nu pe Mac mini.
4. Închide Reverb pe MacBook și apasă ▶ pe telefon: pornesc pe **Mac mini**, cu ⚠ pe ecranul operatorilor.
5. Proiectorul se deschide singur doar pe Mac mini; pe MacBook doar dacă apeși F2.

Ce nu merge la probă → se notează în STARE.md și se repară înainte de duminică.

---

## Pentru cine lucrează la cod
- **Unde:** `apps/local-hub/src/zones.js` (alegerea, capacitatea, `pickTargets`, `cleanIam`, `mergeConnected`),
  `public/zones.js` (bifele, tabelul, `suggestZones`, `myZones`, AI-ul local), legături în `src/server.js`
  (`/api/zones`, `/api/zones/ollama`, mesajul WS `iam`, `zoneSend()`, bătaia UDP) și `public/control.html`
  (`ZONE` / `zoneHas()`, ușile, `mdOn()`, `screensUp`, `sayIam()`, `mdRemote` cu `wake`). Testele: `test/zones.test.js`.
- **Unde se ține minte:** `Documents/Betleem/zone.json` (`{ zones, can }`), pe fiecare calculator. Nu în settings.json:
  pe acela îl rescrie Electron. Fără fișier = toate zonele.
- **Un creier, mai multe mâini:** programul stă pe calculatorul principal; celelalte se conectează la el (🖥 →
  Conectează). Pagina citește zonele **calculatorului din fața ei** (de la hub-ul lui, pe localhost), chiar când vine de
  la alt calculator, în cel mult 1,5 s; fără răspuns = toate zonele, ca duminica să nu aștepte niciodată.
- **Rutarea:** fiecare pagină de control trimite `iam` (calculatorul și zonele). O comandă care cere o zonă merge la
  paginile cu zona (`to: 'zone'`); altfel la cele care „pot duce”; altfel la paginile de pe calculatorul principal
  (`wake: true`, pornesc singure motorul), cu un toast pentru operatori (cel mult o dată pe minut, scris și în
  erori.log). Dacă nicio pagină n-a trimis `iam` (versiuni vechi), comanda pleacă la toate, ca înainte.
  Azi trec prin rutare: comenzile MD&TRACK de pe telefon și „✦ Secțiuni automat” din Asistent.
- **Ce pornește după zone:** track-urile (`syncMusic` iese înainte de `syncTracks` fără `mdOn()`; motorul nu se mai
  creează la deschidere fără zona MD&TRACK: măsurat 744 MB → 0), ecranele (`screensUp` cere Proiecție; F2/F3 merg
  oricum), ușile. `music.js` nu e atins: crearea motorului rămâne cum a stabilit-o sesiunea MD&TRACK.
- **Electron nu e schimbat:** totul e în hub și pagini, deci merge și cu aplicația instalată mai demult.
