#!/bin/bash
# tools/clips/join.sh <folder of shots> <out.mp4> [-m beat.wav] <id…>   joins filmed shots, 60 pictures a second, with their own sound
# Every shot is cut to a multiple of 18 pictures (0.3 s), so cuts land on a beat of 100 a minute. id:N takes only the first N pictures.
set -e; d=$1; o=$2; shift 2; m=; [ "$1" = -m ] && { m=$2; shift 2; }; t=$(mktemp -d); k=0
# a shot that ends in a hit loses its first pictures, any other its last
TAIL=${TAIL-$(node -e "import('$(cd "$(dirname "$0")"; pwd)/shots.mjs').then(m=>console.log(m.CUT.filter(q=>q.hit).map(q=>q.id).join(' ')))")}
for q in "$@"; do i=${q%%:*}; n=$(ls $d/$i/*.jpg | wc -l); c=$((n/18*18)); s=0; case " $TAIL " in *" $i "*) s=$((n-c));; esac
  [ "$q" != "$i" ] && { c=${q#*:}; s=0; }
  f=$(printf %03d $k); k=$((k+1)); read a l e <<< $(awk "BEGIN{printf \"%.4f %.4f %.4f\",$s/60,$c/60,$c/60-.03}")
  ffmpeg -v error -y -framerate 60 -start_number $s -i $d/$i/%04d.jpg -ss $a -i $d/$i/sound.wav -frames:v $c -af "apad,atrim=0:$l,afade=t=in:d=0.02,afade=t=out:st=$e:d=0.03" -t $l -c:v libx264 -crf 15 -preset veryfast -pix_fmt yuv420p -c:a pcm_s16le -ar 48000 -ac 2 $t/$f.mov
  echo "file '$t/$f.mov'" >> $t/list; done
if [ -n "$m" ]; then ffmpeg -v error -y -f concat -safe 0 -i $t/list -i "$m" -filter_complex "[0:a]loudnorm=I=-17:TP=-2,aresample=48000[r];[1:a]volume=${BEAT_DB:--7}dB[b];[r][b]amix=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5,aresample=48000[a]" -map 0:v -map "[a]" -c:v libx264 -crf ${CRF:-20} -preset slow -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart "$o"
else ffmpeg -v error -y -f concat -safe 0 -i $t/list -af loudnorm=I=-15:TP=-1.5,aresample=48000 -c:v libx264 -crf ${CRF:-20} -preset slow -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart "$o"; fi
rm -r $t; ffprobe -v error -show_entries format=duration,size -of csv=p=0 "$o"
