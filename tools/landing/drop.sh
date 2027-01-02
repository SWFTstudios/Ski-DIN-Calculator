#!/bin/bash
# The opening of the landing page: tools/landing/drop.sh <folder with wide/ and tall/ from LIST=drop tools/clips/film.mjs>. Then put the numbers that
# drop-numbers.mjs prints into homedrop.js, when the line, the speed or a trick has changed.
set -e; d=$(cd "$1"; pwd); M=$(cd "$(dirname "$0")/../../site/media"; pwd); F="ffmpeg -v error -y"; LEAD=0.2
for k in ${2:-wide tall}; do size=scale=1280:720; [ $k = tall ] && size=scale=612:1088
  for q in run grab spin flip roll; do s=0; [ $q = run ] || s=$LEAD
    $F -ss $s -framerate 60 -i $d/$k/$q/%04d.jpg $([ -f $d/$k/$q/sound.wav ] && echo "-ss $s -i $d/$k/$q/sound.wav -c:a aac -b:a 96k -shortest") -vf "$size,format=yuv420p" -c:v libx264 -preset medium -crf ${CRF:-28} -g 30 -movflags +faststart $M/drop-$k-$q.mp4 & done; wait
  $F -i $d/$k/run/0000.jpg -c:v libwebp -vf $size -quality 78 $M/drop-$k.webp; done
ls -la $M/drop-* | awk '{print $5,$9}'
