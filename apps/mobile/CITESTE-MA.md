# Reverb pe telefon (Android și iPhone)

Aplicația din magazine este o carcasă (Capacitor) în jurul lui Reverb online (`apps/web`). **Un singur cod**: aici nu se
scrie nicio pagină. Ce e doar pentru telefon se pornește în `apps/web` numai când rulează în aplicație
(`window.Capacitor?.isNativePlatform?.()`).

- Identificator: `com.reverbw.app` · Nume pe telefon: „Reverb” · Culori: cele din `apps/web/manifest.webmanifest`.
- `www/` nu e în git: e copia lui `apps/web`, făcută la fiecare `npm run sync`.
- `ios/` și `android/` sunt proiectele native, în git. Iconul și ecranul de pornire se redesenează cu
  `zsh scripts/make-icons.sh` (din `apps/web/icon.svg`).

## După orice schimbare în apps/web

    cd apps/mobile
    npm install        # doar prima dată
    npm run sync       # copiază apps/web în www și în cele două proiecte

Apoi `npm run ios` (deschide Xcode) sau `npm run android` (deschide Android Studio).

## Ce NU intră aici

Cheile de semnare (keystore-ul de Android, certificatele Apple), parolele și tokenurile stau doar pe calculator, în
`~/Documents/Betleem/chei-aplicatii/`. Nu se pun în git și nu se scriu nicăieri. Pașii de build și de urcare în magazine
vin la M5 (îi face proprietarul).
