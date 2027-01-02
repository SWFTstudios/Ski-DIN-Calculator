#!/bin/bash
# The lone skier of "It started with one athlete": tools/landing/solo.sh <folder from LIST=twoways tools/clips/film.mjs <out> 1280 720 30 1 solo>. Plays forwards, then back, so the loop has no cut.
set -e; M=$(cd "$(dirname "$0")/../../site/media"; pwd); F="ffmpeg -v error -y"
$F -framerate 30 -i $1/solo/%04d.jpg -filter_complex "[0]split[a][b];[b]reverse[c];[a][c]concat" -an -c:v libx264 -preset slow -crf 27 -pix_fmt yuv420p -movflags +faststart $M/solo2.mp4
$F -i $1/solo/0000.jpg -c:v libwebp -quality 74 $M/solo2.webp
