#!/bin/sh
# Films the landing page's flight, the six editor shots and the crew, with flight.js, and packs them into site/media. Takes about ten minutes on four cores.
# How many pictures there are is also written in public/homeflight.js (NIGHT and DAY).
set -e; H=$(cd "$(dirname "$0")" && pwd); R=$H/../..; M=$R/site/media; O=${1:-/tmp/flight}; mkdir -p $O/wide $O/tall $O/shots $O/crew $O/lens; cd $O; : > jobs
job(){ echo "$1 $2" >> jobs; }
for i in 0 1 2 3; do
  node $H/flightpath.js night 1280 720 128 $i/4 > wide/n$i.json; job wide n$i; node $H/flightpath.js day 1280 720 60 $i/4 > wide/d$i.json; job wide d$i
  node $H/flightpath.js night 540 960 100 $i/4 > tall/n$i.json; job tall n$i; node $H/flightpath.js day 540 960 48 $i/4 > tall/d$i.json; job tall d$i
  node $H/crewshot.js 80 1280 720 $i/4 > crew/c$i.json; job crew c$i
done
for k in follow long vhs fisheye super8 night; do node $H/filmshots.js $k 56 960 540 0/1 > shots/$k.json; job shots $k; done
# The close-up of the lens is the last night picture, larger. How the rider holds their head depends on the moments before it, so it is filmed at the end of the same take.
big(){ node -e 'const [f,n,w,h]=process.argv.slice(1),j=JSON.parse(require("fs").readFileSync(f));j.w/=4;j.h/=4;Object.assign(j.frames.at(-1),{n,w:+w,h:+h});console.log(JSON.stringify(j))' $1/n3.json $2 $3 $4 > lens/$2.json; job lens $2; }
big wide lens 1920 1080; big tall lenstall 1080 1920
xargs -P4 -L1 sh -c "node $H/flight.js $R \$0 @\$0/\$1.json" < jobs
python3 $H/flightpack.py wide $M wide 50; python3 $H/flightpack.py tall $M tall 56; python3 $H/lenshole.py; cp lens/lens.webp $M/lens-wide.webp; cp lens/lenstall.webp $M/lens-tall.webp
I=""; for k in follow long vhs fisheye super8 night; do I="$I -framerate 20 -i shots/$k%03d.jpg"; done
ffmpeg -v error -y $I -filter_complex "[0]scale=800:450[a];[1]scale=800:450[b];[2]scale=800:450[c];[3]scale=800:450[d];[4]scale=800:450[e];[5]scale=800:450[f];[a][b][c][d][e][f]xstack=inputs=6:layout=0_0|w0_0|0_h0|w0_h0|0_h0+h2|w0_h0+h2,format=yuv420p" -c:v libx264 -crf 25 -preset slow -movflags +faststart $M/shots.mp4
ffmpeg -v error -y -ss 1.1 -i $M/shots.mp4 -vf scale=1200:1012 -frames:v 1 -c:v libwebp -quality 66 $M/shots.webp
ffmpeg -v error -y -framerate 24 -i crew/c%03d.jpg -vf hflip -c:v libx264 -crf 25 -pix_fmt yuv420p -preset slow -movflags +faststart $M/crew-2.mp4
pic(){ ffmpeg -v error -y -i $1 $4 $5 -c:v libwebp -quality $3 $M/$2.webp; }
pic wide/night000.jpg open-wide 62; pic tall/night000.jpg open-tall 62; pic wide/night067.jpg still-wide 70; pic wide/day059.jpg day-wide 70; pic tall/day047.jpg day-tall 70; pic shots/vhs024.jpg vhs 74; pic crew/c040.jpg crew-2 72 -vf hflip
