#!/bin/bash
# tools/clips/laps.sh <folder of takes> <out.mp4> [music.wav] [takes]   joins the takes of laps.mjs to their exact lengths, 60 pictures a second, with the sound of the ride
set -e; d=$1; o=$2; m=$3; export d; export t=$(mktemp -d); here=$(cd "$(dirname "$0")"; pwd)
node -e "import('$here/laps.mjs').then(m=>{for(const t of m.TAKES)if(!process.argv[1]||process.argv[1].split(',').includes(t[0]))console.log(t[0],Math.round(t[2]*60)-Math.round(t[1]*60));})" "$4" > $t/takes
one(){ l=$(awk "BEGIN{printf \"%.4f\",$2/60}"); e=$(awk "BEGIN{printf \"%.4f\",$2/60-.03}")
  ffmpeg -v error -y -framerate 60 -i $d/$1/%04d.jpg -i $d/$1/sound.wav -vf tpad=stop_mode=clone:stop_duration=1 -frames:v $2 -af "apad,atrim=0:$l,afade=t=in:d=0.02,afade=t=out:st=$e:d=0.03" -t $l -c:v libx264 -crf 15 -preset veryfast -threads 2 -pix_fmt yuv420p -c:a pcm_s16le -ar 48000 -ac 2 $t/$1.mov </dev/null; }
export -f one; xargs -P 2 -L 1 bash -c 'one $0 $1' < $t/takes
awk -v t=$t '{print "file \x27" t "/" $1 ".mov\x27"}' $t/takes > $t/list
if [ -n "$m" ]; then a="[0:a]loudnorm=I=-17:TP=-2,aresample=48000[r];[1:a]volume=${BEAT_DB:--7}dB[b];[r][b]amix=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5,aresample=48000,alimiter=limit=0.78:level=false[a]"; ffmpeg -v error -y -f concat -safe 0 -i $t/list -stream_loop -1 -i "$m" -filter_complex "$a" -map 0:v -map "[a]" -c:v libx264 -crf ${CRF:-20} -preset medium -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart "$o"
else ffmpeg -v error -y -f concat -safe 0 -i $t/list -af loudnorm=I=-15:TP=-1.5,aresample=48000 -c:v libx264 -crf ${CRF:-20} -preset medium -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart "$o"; fi
rm -r $t; ffprobe -v error -show_entries format=duration,size -of csv=p=0 "$o"
