#!/bin/bash
# "See it both ways" on the landing page: tools/landing/twoways.sh <folder from LIST=twoways tools/clips/film.mjs>.
# Writes the two films and their first pictures, the picture behind "Break it down", and public/homesame.js with the joints and numbers of every other picture.
set -e; h=$(cd "$(dirname "$0")"; pwd); d=$(cd "$1"; pwd); M=$h/../../site/media; F="ffmpeg -v error -y"
for q in ski board; do
  $F -framerate 30 -i $d/same-$q/%04d.jpg -i $d/same-$q/sound.wav -c:v libx264 -preset slow -crf 28 -g 10 -pix_fmt yuv420p -c:a aac -b:a 96k -shortest -movflags +faststart $M/same2-$q.mp4 &
done; wait
node "$h/twoways.js" "$d" "$M" "$h/../../public/homesame.js"
