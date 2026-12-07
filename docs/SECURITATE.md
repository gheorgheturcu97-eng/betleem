# Securitatea: cine vede ce și cum se intră de acasă

Scris pentru Pasul 11. Ce e marcat ✅ există în cod (versiunea 2026.11.22.2). Ce e marcat ⏳ urmează.

## Principiul
**Aplicația stă pe rețeaua bisericii.** Din internet se vede doar o „ușă” mică, pe care o deschide liderul, și
care are numai paginile voluntarilor. Nu se deschide niciun port în router. Calculatorul bisericii nu se vede din
internet; un tunel (Tailscale Funnel) aduce doar cererile pentru acea ușă.

## Cine vede ce
| Cine | Cum intră | Ce vede / ce poate |
|---|---|---|
| Liderul, pe calculatorul bisericii | e pe acel calculator | tot |
| Lider pe alt calculator sau telefon din biserică | PIN de lider, pe Wi-Fi | Planificare, Lideri, setări |
| Operator (proiecție, sunet) | PIN de operator, pe Wi-Fi | Live, slide-uri, track-uri; nu schimbă programul |
| Predicator | QR cu PIN propriu, pe Wi-Fi | doar slide-urile predicii; regia preia oricând |
| Voluntar | **linkul lui personal** (din biserică sau ✅ de acasă, prin ușă) | programările lui, ✓/✕, zilele blocate, limita lunară, sarcinile lui; agenda liderilor dacă e lider |
| Oricine are QR-ul de la birou | ✅ din biserică sau de acasă | programul următor (fără nume de telefoane, fără date personale) |
| Oricine din internet | — | nimic altceva: orice altă adresă primește „Nu există” |

Numerele de telefon nu ies din Planificare (doar liderii le văd) și nu apar nici pe pagini, nici în PDF.

## Ce se întâmplă dacă…
- **Se pierde un telefon de voluntar:** liderul apasă „↻ Link nou” în fișa omului. Linkul vechi nu mai merge. ✅
- **Cineva încearcă PIN-uri la rând:** după 5 greșeli, adresa lui așteaptă 1 min, apoi 2, 4… până la o oră. ✅
- **Cineva încearcă linkuri la nimereală din internet:** linkurile au 24 de caractere aleatorii (imposibil de
  ghicit), iar după câteva încercări greșite adresa e blocată (429). ✅
- **Se pierde PIN-ul predicatorului:** „↻ PIN nou” în 📱 Telefoane. ✅
- **Se strică calculatorul:** copia zilnică din Documente/Betleem/backup (30 de zile) și, dacă e setat, de pe NAS. ✅
- **Vrem să vedem cine a intrat:** ⚙ Setări → 🔒 → „Ultimele intrări din internet”. Jurnalul păstrează ora, pagina
  și o amprentă a adresei, nu adresa întreagă. ✅

## Pașii pe care îi face proprietarul (o singură dată, pe Mac mini)
1. **Tailscale:** instalează-l din App Store („Tailscale”), deschide-l și intră cu contul bisericii (Google sau Apple).
   În meniul Tailscale (iconița de sus): **Launch at login** bifat, **Allow incoming connections** bifat.
2. **Cheia să nu expire:** pe login.tailscale.com/admin/machines, la Mac mini, ⋯ → **Disable key expiry**. Altfel,
   o dată la 180 de zile, Tailscale cere logarea din nou și ușa se închide.
3. **Funnel:** tot în panou, la **Access controls**, Funnel trebuie permis (Tailscale îți arată butonul la primul
   `funnel`). În Terminal, o singură dată: `/Applications/Tailscale.app/Contents/MacOS/Tailscale funnel --bg 4546`.
   Rămâne pornit și după repornire.
4. **Mac mini nu doarme și pornește singur:** Setări sistem → Energie: **Prevent automatic sleeping** pornit,
   **Start up automatically after a power failure** pornit, **Wake for network access** pornit.
5. **În Reverb:** ⚙ Setări → 🔒 Acces de acasă → bifează „Deschide ușa” și lipește adresa `https://….ts.net`.
   De aici Reverb se îngrijește singur (vezi mai jos).
6. Montează NAS-ul (Finder → Go → Connect to Server) și pune calea folderului la „Copii de siguranță”.

## Ce face Reverb singur ca ușa să nu se închidă (de la 2026.12.8) ✅
- La 10 minute își verifică ușa **din afară** (prin Reverb online, ca un telefon de acasă); la prima greșeală mai
  verifică peste 2 minute.
- Funnel oprit → îl repornește. Tailscale oprit → `tailscale up`. Calculatorul redenumit → ia singur adresa nouă.
- Tailscale delogat / cheie expirată → nu poate intra în locul tău: mesaj clar pe ecranul de control.
- Fără internet în biserică → mesaj că telefoanele din biserică merg pe Wi-Fi; ușa revine singură.
- Cât ușa e deschisă: Mac-ul nu adoarme (cât e Reverb deschis) și Reverb pornește singur la logare.
- O fereastră de ecran (sală, scenă) care cade se reîncarcă singură; cea de control o redeschide aplicația.
- Starea se vede în ⚙ Setări → 🔒 („✓ răspunde din internet” / „⚠ nu răspunde …”).

## Ce urmează (⏳)
- **11b:** liderii și operatorii folosesc Planificarea și proiecția de acasă, de pe telefon. Nu prin ușa publică, ci
  prin rețeaua privată Tailscale (doar dispozitivele adăugate de noi) sau cu cont personal pe dispozitiv. Până
  atunci, ușa publică rămâne doar pentru voluntari.
- Conturi personale pentru lideri (în locul unui PIN comun), cu „ieși de pe toate dispozitivele”.
- Copia de siguranță criptată când pleacă din clădire (dacă vom folosi și un cloud).
