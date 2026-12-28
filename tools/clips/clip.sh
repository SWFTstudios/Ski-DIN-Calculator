#!/bin/bash
# One short upright clip, start to finish: tools/clips/clip.sh <out.mp4> <id…>
# 1. Write the shots in shots.mjs: a move from public/movelist.js, a feature, an angle and a look. Two to four shots make 6 to 12 seconds.
# 2. CHECK=1 tools/clips/clip.sh look.mp4 <id…> draws a small, jerky one in a minute or two, to see that the trick lands and the camera sees it.
# 3. Run it without CHECK for the real one, 1080 by 1920 at 60 pictures a second. No name, no logo and no music: add a sound in the app you post to.
set -e; h=$(cd "$(dirname "$0")"; pwd); o=$1; shift; d=$(mktemp -d); ids=$(echo "$@" | sed 's/:[0-9]*//g; s/ /,/g')
if [ -n "$CHECK" ]; then node $h/film.mjs $d 360 640 60 6 $ids; for i in "$@"; do i=${i%%:*}; ffmpeg -v error -y -pattern_type glob -framerate 10 -i "$d/$i/*.jpg" -c:v libx264 -pix_fmt yuv420p $d/$i.mp4; echo "file '$d/$i.mp4'" >> $d/l; done; ffmpeg -v error -y -f concat -safe 0 -i $d/l -c copy "$o"
else node $h/film.mjs $d 1080 1920 60 1 $ids; $h/join.sh $d "$o" "$@"; fi
rm -r $d
