# Turns the pictures from film.js into the landing page's media: pack.sh <folder with A B C G P and L-*> 
# The shots are in shots.json. Film each with: node tools/landing/film.js <folder>/<name> "<its json>" (P is one still, renamed 0000.jpg).
set -e; O=$1; M=$(dirname $0)/../../site/media; F="ffmpeg -loglevel error -y"
IN=""; for c in "0 A" "0 B" "14 C"; do set -- $c; IN="$IN -framerate 24 -start_number $1 -i $O/$2/%04d.jpg"; done
X="-an -c:v libx264 -preset slow -pix_fmt yuv420p -movflags +faststart"
$F $IN -filter_complex "[0][1][2]concat=n=3:v=1,crop=1280:720:0:0" $X -crf 26 $M/hero.mp4 &
$F $IN -filter_complex "[0][1][2]concat=n=3:v=1,crop=720:720:536:0" $X -crf 27 $M/hero-tall.mp4 &
$F -framerate 24 -i $O/G/%04d.jpg $X -crf 26 $M/crew.mp4 &
for t in $O/L-*; do $F -framerate 24 -i $t/%04d.jpg -vf "tile=1x24" -frames:v 1 -c:v libwebp -quality 62 $M/lesson2-$(basename $t | cut -c3-).webp & done; wait
# Stills shown before a film starts, or in place of it
$F -i $O/P/0000.jpg -vf crop=1280:720:0:0 -c:v libwebp -quality 84 $M/hero.webp; $F -i $O/P/0000.jpg -vf crop=720:720:536:0 -c:v libwebp -quality 82 $M/hero-tall.webp; $F -ss 1.2 -i $M/crew.mp4 -frames:v 1 -c:v libwebp -quality 78 $M/crew.webp
