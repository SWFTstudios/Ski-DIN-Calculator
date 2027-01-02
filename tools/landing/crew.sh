#!/bin/bash
# The friends film on the landing page: tools/landing/crew.sh <folder from LIST=crew tools/clips/film.mjs>. The carve, then the jump.
set -e; M=$(cd "$(dirname "$0")/../../site/media"; pwd); F="ffmpeg -v error -y"
$F -framerate 30 -i $1/carve/%04d.jpg -framerate 30 -i $1/jump/%04d.jpg -filter_complex "[0][1]concat=n=2:v=1" -an -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p -movflags +faststart $M/crew-4.mp4
$F -ss "${AT:-4.6}" -i $M/crew-4.mp4 -frames:v 1 -c:v libwebp -quality 78 $M/crew-4.webp
