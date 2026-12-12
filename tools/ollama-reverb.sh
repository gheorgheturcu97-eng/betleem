#!/bin/bash
# Reverb + Ollama pe Mac mini: AI-ul local rulează cu resurse limitate, ca proiecția, sunetul și stream-ul să aibă prioritate.
# Pornire (în Terminal):   bash ~/Documents/Betleem/ollama-reverb.sh            (modelul recomandat: qwen3.5:9b)
#                     sau:  bash ~/Documents/Betleem/ollama-reverb.sh qwen3.5:27b   (alt model pe care îl ai deja)
# Se poate rula de câte ori vrei: refă totul de la zero, fără dubluri. Ca să-l scoți: bash ollama-reverb.sh sterge
set -e
BAZA="${1:-qwen3.5:9b}"
PLIST="$HOME/Library/LaunchAgents/ro.reverb.ollama.plist"
OLLAMA="$(command -v ollama || echo /Applications/Ollama.app/Contents/Resources/ollama)"

if [ "$BAZA" = "sterge" ]; then
  launchctl bootout "gui/$(id -u)" "$PLIST" 2>/dev/null || true; rm -f "$PLIST"
  echo "Gata: setările Reverb pentru Ollama au fost scoase. Pornește din nou aplicația Ollama dacă o vrei ca înainte."; exit 0
fi
[ -x "$OLLAMA" ] || { echo "Nu găsesc Ollama. Instalează-l întâi de pe ollama.com/download."; exit 1; }

echo "1/4  Opresc aplicația Ollama (o pornesc eu, cu limite)…"
osascript -e 'quit app "Ollama"' 2>/dev/null || true
osascript -e 'tell application "System Events" to delete login item "Ollama"' 2>/dev/null || true
pkill -f "ollama serve" 2>/dev/null || true
sleep 2

echo "2/4  Pornesc Ollama în fundal, cu prioritate mică…"
#  - un singur model în memorie, o singură cerere odată (nu se umple RAM-ul);
#  - memoria conversației comprimată (q8_0) și flash attention: cam jumătate din RAM pentru context;
#  - doar pe acest Mac (127.0.0.1), nu din rețea;
#  - Nice 10 + LowPriorityIO: când proiecția, sunetul sau stream-ul au nevoie de procesor, ele trec primele;
#  - modelul se scoate din memorie după 5 minute fără folosire.
mkdir -p "$HOME/Library/LaunchAgents"
cat > "$PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>ro.reverb.ollama</string>
  <key>ProgramArguments</key><array><string>$OLLAMA</string><string>serve</string></array>
  <key>EnvironmentVariables</key><dict>
    <key>OLLAMA_HOST</key><string>127.0.0.1:11434</string>
    <key>OLLAMA_MAX_LOADED_MODELS</key><string>1</string>
    <key>OLLAMA_NUM_PARALLEL</key><string>1</string>
    <key>OLLAMA_FLASH_ATTENTION</key><string>1</string>
    <key>OLLAMA_KV_CACHE_TYPE</key><string>q8_0</string>
    <key>OLLAMA_KEEP_ALIVE</key><string>5m</string>
  </dict>
  <key>Nice</key><integer>10</integer>
  <key>LowPriorityIO</key><true/>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>StandardErrorPath</key><string>/tmp/ollama-reverb.log</string>
</dict></plist>
EOF
launchctl bootout "gui/$(id -u)" "$PLIST" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$PLIST"
for i in $(seq 1 20); do curl -s http://127.0.0.1:11434/api/version >/dev/null && break; sleep 1; done
curl -s http://127.0.0.1:11434/api/version >/dev/null || { echo "Ollama nu a pornit. Uită-te în /tmp/ollama-reverb.log"; exit 1; }

echo "3/4  Pregătesc modelul „reverb” din $BAZA (răspunsuri scurte, precise, potrivite pentru comenzi)…"
"$OLLAMA" list | awk 'NR>1{print $1}' | grep -qx "$BAZA" || "$OLLAMA" pull "$BAZA"
TMP="$(mktemp)"
cat > "$TMP" <<EOF
FROM $BAZA
# aceeași memorie de context pe care o cere Reverb (8192): modelul nu se reîncarcă la fiecare comandă
PARAMETER num_ctx 8192
# precis, nu creativ: comenzile ies la fel de fiecare dată
PARAMETER temperature 0.2
PARAMETER top_p 0.9
# răspunsuri scurte (o comandă sau câteva propoziții); oprește modelul să vorbească prea mult
PARAMETER num_predict 768
# lasă procesorul liber pentru proiecție și sunet (modelul lucrează mai ales pe placa grafică)
PARAMETER num_thread 4
EOF
"$OLLAMA" create reverb -f "$TMP" >/dev/null; rm -f "$TMP"

echo "4/4  Încerc modelul…"
"$OLLAMA" run reverb "Răspunde doar cu: Gata." --hidethinking 2>/dev/null | head -3 || "$OLLAMA" run reverb "Răspunde doar cu: Gata." | head -3

echo
echo "✅ Gata. Acum în Reverb: ⚙ → Asistentul → „Model local (Ollama)” = reverb   (Adresa rămâne http://localhost:11434)"
echo "   Ollama pornește singur la fiecare pornire a Mac-ului, cu limitele de mai sus."
echo "   Ca să revii la cum era:  bash ~/Documents/Betleem/ollama-reverb.sh sterge"
