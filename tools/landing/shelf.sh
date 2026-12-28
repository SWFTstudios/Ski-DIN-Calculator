#!/bin/bash
# The shelf of films on the landing page: tools/landing/shelf.sh <trailer wide> <trailer upright> <clip 1> … <clip 9>, all at full size
set -e; M=$(cd "$(dirname "$0")"; pwd)/../../site/media; F="ffmpeg -v error -y"
X="-c:v libx264 -preset slow -crf 27 -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 128k"
n=0; for f in "$@"; do case $n in 0) o=reel-wide w=1280;; 1) o=reel-tall w=720;; *) o=clip-$((n-1)) w=720;; esac
  [ -n "$PICS" ] || $F -i "$f" -vf scale=$w:-2 $X $M/$o.mp4
  $F -ss "$(cut -d' ' -f$((n+1)) <<< "${AT:-17 17 2.9 3 2.6 3.9 1.8 4.6 5 2 1}")" -i "$f" -vf scale=$w:-2 -frames:v 1 -c:v libwebp -quality 74 $M/$o.webp; n=$((n+1)); done
