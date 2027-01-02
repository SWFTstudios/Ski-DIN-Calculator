#!/bin/bash
# The shelf of clips on the landing page: tools/landing/shelf.sh <clip 1> … <clip 9>, all at full size. AT="2.9 3 …" picks each poster's second.
# The browser keeps a film for a day, so give a new set of clips a new name here and in public/home.js.
set -e; M=$(cd "$(dirname "$0")"; pwd)/../../site/media; F="ffmpeg -v error -y"; n=0; read -ra at <<< "${AT:-2.9 3.4 2.6 1.6 2.4 2.7 5 2 1}"
for f in "$@"; do n=$((n+1)); o=$M/ride2-$n
  [ -n "$PICS" ] || $F -i "$f" -vf scale=720:-2 -c:v libx264 -preset slow -crf 27 -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 128k $o.mp4
  $F -ss "${at[n-1]}" -i "$f" -vf scale=720:-2 -frames:v 1 -c:v libwebp -quality 74 $o.webp; done
