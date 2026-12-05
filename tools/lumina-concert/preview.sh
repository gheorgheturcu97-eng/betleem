#!/bin/bash
# small copies of the loops for the page: centre 854×480, sides 426×240 (three screens of each plate), and a poster
cd "$(dirname "$0")"; mkdir -p page/v
for c in out/loop/*" - centru.mp4"; do
  b="${c% - centru.mp4}"; n=$(basename "$b" | sed -E 's/^Lumina [0-9]+ //' | tr 'A-Z ' 'a-z-')
  [ -f "$b - dreapta.mp4" ] || continue; [ -f "page/v/$n-r.jpg" ] && continue
  ffmpeg -y -loglevel error -i "$c" -vf scale=854:480:flags=lanczos -c:v libx264 -preset slow -crf 29 -pix_fmt yuv420p -g 30 -movflags +faststart -an "page/v/$n-c.mp4"
  ffmpeg -y -loglevel error -i "$b - stanga.mp4" -vf scale=426:240:flags=lanczos -c:v libx264 -preset slow -crf 30 -pix_fmt yuv420p -g 30 -movflags +faststart -an "page/v/$n-l.mp4"
  ffmpeg -y -loglevel error -i "$b - dreapta.mp4" -vf scale=426:240:flags=lanczos -c:v libx264 -preset slow -crf 30 -pix_fmt yuv420p -g 30 -movflags +faststart -an "page/v/$n-r.mp4"
  ffmpeg -y -loglevel error -i "$c" -frames:v 1 -vf scale=854:480 -q:v 4 "page/v/$n-c.jpg"
  ffmpeg -y -loglevel error -i "$b - stanga.mp4" -frames:v 1 -vf scale=426:240 -q:v 5 "page/v/$n-l.jpg"
  ffmpeg -y -loglevel error -i "$b - dreapta.mp4" -frames:v 1 -vf scale=426:240 -q:v 5 "page/v/$n-r.jpg"
  echo "$n $(du -ck page/v/$n-* | tail -1 | cut -f1) KB"
done
