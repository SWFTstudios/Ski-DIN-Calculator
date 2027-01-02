# Turns what coach.js drew into the training part of the landing page: coach.sh <folder>
set -e; O=$1; D=$(dirname $0)/../..; M=$D/site/media; F="ffmpeg -loglevel error -y"; W="-frames:v 1 -c:v libwebp"
for w in model athlete; do $F -framerate 24 -i $O/$w/%04d.jpg -vf "tile=1x24" $W -quality 62 $M/coach2-$w.webp & done
for x in ski board; do $F -i $O/fit-$x.jpg $W -quality 74 $M/fit2-$x.webp & done
for f in $O/eyes-*.jpg; do $F -i $f $W -quality 68 $M/$(basename $f .jpg | sed s/eyes/eyes2/).webp & done; wait
node -e '
const c=Object.assign({},...["trick","fit"].map(k=>require(require("path").resolve(process.argv[1],"coach.json"))));
console.log("/* Made by tools/landing/coach.sh from the game\u0027s own rider. Don\u0027t edit by hand.\n   Where the joints are in each picture, in percent of its width and height, and how bent they are in degrees. */\nconst HOMECOACH="+JSON.stringify(c)+";");' "$O" > $D/public/homecoach.js
