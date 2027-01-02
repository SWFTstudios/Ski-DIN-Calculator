#!/bin/bash
# The close-ups of "Now you feel it": tools/landing/feel.sh <folder from LIST=feel tools/clips/film.mjs>. Skis first, then a snowboard, with the ride's own sound.
set -e; h=$(cd "$(dirname "$0")"; pwd); d=$(cd "$1"; pwd); M=$h/../../site/media; F="ffmpeg -v error -y"
for q in land save press spin click slow; do t=$(mktemp -d)
  a="$q-ski $q-board"; [ $q = press ] && a="$q-board $q-ski"
  TAIL="" CRF=16 $h/../clips/join.sh $d $t/a.mp4 $a >/dev/null
  $F -i $t/a.mp4 -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 96k $M/feel2-$q.mp4
  $F -i $M/feel2-$q.mp4 -frames:v 1 -c:v libwebp -quality 78 $M/feel2-$q.webp; rm -r $t; done
