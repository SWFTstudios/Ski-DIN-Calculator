#!/bin/bash
# The seven doors of "Drop in anywhere": tools/landing/worlds.sh <folder from LIST=worlds tools/clips/film.mjs>. Each fades into its own start, so the loop has no hard cut.
set -e; d=$(cd "$1"; pwd); M=$(cd "$(dirname "$0")/../../site/media"; pwd); F="ffmpeg -v error -y"
for q in $(ls $d); do [ -f $d/$q/0000.jpg ] || continue; n=$(ls $d/$q/*.jpg | wc -l)
  $F -framerate 30 -i $d/$q/%04d.jpg -filter_complex "[0]split[a][b];[a]trim=start_frame=12,setpts=PTS-STARTPTS[x];[b]trim=end_frame=12,setpts=PTS-STARTPTS[y];[x][y]xfade=duration=0.4:offset=$(echo "($n-24)/30" | bc -l),format=yuv420p" -c:v libx264 -preset medium -crf 28 -movflags +faststart $M/world-$q.mp4
  $F -i $M/world-$q.mp4 -frames:v 1 -c:v libwebp -quality 76 $M/world-$q.webp; done; ls -la $M/world-* | awk '{print $5,$9}'
