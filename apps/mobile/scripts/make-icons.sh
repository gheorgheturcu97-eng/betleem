#!/bin/zsh
# 📱 Iconul și ecranul de pornire ale aplicației, desenate din logoul Reverb online (apps/web/icon.svg) și culorile
# din manifest (#0b0b0c fundal, #12110F pătratul iconului). Rulează pe Mac: `zsh scripts/make-icons.sh`.
# Folosește doar ce are macOS (qlmanage desenează SVG-ul, sips taie și micșorează). Imaginile rezultate sunt în git.
set -e
HERE=${0:A:h}; APP=$HERE/..; T=$(mktemp -d)
WAVE=$(sed -E 's/.*(<g transform.*<\/g>).*/\1/' $APP/../web/icon.svg)
svg() { echo "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" width=\"$2\" height=\"$2\">$3</svg>" > $T/$1.svg; qlmanage -t -s $2 -o $T $T/$1.svg >/dev/null 2>&1; mv $T/$1.svg.png $T/$1.png; }
mid() { echo "<g transform=\"translate(32 32) scale($1) translate(-32 -32.6)\">$WAVE</g>"; }
svg patrat 1024 "<rect width=\"64\" height=\"64\" fill=\"#12110F\"/>$WAVE"                       # iPhone: pătrat plin, colțurile le rotunjește telefonul
svg rotunjit 512 "<rect width=\"64\" height=\"64\" rx=\"15\" fill=\"#12110F\"/>$WAVE"            # Android vechi
svg cerc 512 "<circle cx=\"32\" cy=\"32\" r=\"32\" fill=\"#12110F\"/>$(mid 0.82)"                # Android, icon rotund
svg fata 432 "$(mid 0.62)"                                                                     # Android nou: doar unda, fundalul e culoarea de mai jos
svg pornire 2732 "<rect width=\"64\" height=\"64\" fill=\"#0b0b0c\"/>$(mid 0.3)"                  # ecranul de pornire
flat() { sips -s format jpeg -s formatOptions 100 $1 --out $T/x.jpg >/dev/null; sips -s format png $T/x.jpg --out $2 >/dev/null; }   # fără transparență (App Store o refuză)

IOS=$APP/ios/App/App/Assets.xcassets
flat $T/patrat.png $IOS/AppIcon.appiconset/AppIcon-512@2x.png
for f in splash-2732x2732 splash-2732x2732-1 splash-2732x2732-2; do flat $T/pornire.png $IOS/Splash.imageset/$f.png; done

RES=$APP/android/app/src/main/res
for d in mdpi:48:108 hdpi:72:162 xhdpi:96:216 xxhdpi:144:324 xxxhdpi:192:432; do
  n=${d%%:*}; r=${d#*:}; s=${r%%:*}; g=${r#*:}
  sips -z $s $s $T/rotunjit.png --out $RES/mipmap-$n/ic_launcher.png >/dev/null
  sips -z $s $s $T/cerc.png --out $RES/mipmap-$n/ic_launcher_round.png >/dev/null
  sips -z $g $g $T/fata.png --out $RES/mipmap-$n/ic_launcher_foreground.png >/dev/null
done
splash() { local m=$(( $2 > $3 ? $2 : $3 )); sips -z $m $m $T/pornire.png --out $T/s.png >/dev/null; sips -c $3 $2 $T/s.png --out $T/s2.png >/dev/null; flat $T/s2.png $RES/$1/splash.png; }
splash drawable 480 320
splash drawable-land-mdpi 480 320; splash drawable-land-hdpi 800 480; splash drawable-land-xhdpi 1280 720; splash drawable-land-xxhdpi 1600 960; splash drawable-land-xxxhdpi 1920 1280
splash drawable-port-mdpi 320 480; splash drawable-port-hdpi 480 800; splash drawable-port-xhdpi 720 1280; splash drawable-port-xxhdpi 960 1600; splash drawable-port-xxxhdpi 1280 1920
sed -i '' 's/#FFFFFF/#12110F/' $RES/values/ic_launcher_background.xml
rm -rf $T; echo "icon și ecran de pornire: gata"
