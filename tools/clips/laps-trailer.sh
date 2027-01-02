#!/bin/bash
# tools/clips/laps-trailer.sh <folder of takes> <out.mp4> <music.wav>   the short cut of the laps film. Every shot is a stretch of the film in seconds, and its length is a number of half bars at 150 beats a minute (0.8 s).
#   node tools/clips/laps-music.mjs music.wav send@0 38.4 3.2
set -e; d=$1; o=$2; m=$3; t=$(mktemp -d); here=$(cd "$(dirname "$0")"; pwd)
# A run-in, then the music drops as the skis leave the lip.
CUT=${CUT:-"122.8+1.6 74.7+4 1.5+2.4 172.6+3.2 34.6+1.6 47+1.6 129.1+2.4 163.6+2.4 203.9+2.4 71+2.4 85.5+2.4 144.6+1.6 116.4+1.6 225.9+2.4 231.4+2.4 253.66+4"}
node -e "import('$here/laps.mjs').then(m=>{process.argv[1].split(' ').forEach((q,i)=>{const [a,l]=q.split('+').map(Number),k=m.TAKES.find(t=>a>=t[1]-.001&&a<t[2]);if(a+l>k[2]+.01)throw Error(q+' runs past the end of take '+k[0]);console.log(String(i).padStart(2,'0'),k[0],Math.round((a-k[1])*60),Math.round(l*60));});})" "$CUT" > $t/shots
while read i k a n; do l=$(awk "BEGIN{printf \"%.4f\",$n/60}"); s=$(awk "BEGIN{printf \"%.4f\",$a/60}"); e=$(awk "BEGIN{printf \"%.4f\",$n/60-.04}")
  ffmpeg -v error -y -framerate 60 -start_number $a -i $d/$k/%04d.jpg -i $d/$k/sound.wav -vf tpad=stop_mode=clone:stop_duration=1 -frames:v $n -af "atrim=start=$s,asetpts=PTS-STARTPTS,apad,atrim=0:$l,afade=t=in:d=0.02,afade=t=out:st=$e:d=0.04" -t $l -c:v libx264 -crf 14 -preset veryfast -pix_fmt yuv420p -c:a pcm_s16le -ar 48000 -ac 2 $t/$i.mov </dev/null; echo "file '$t/$i.mov'" >> $t/list; done < $t/shots
ffmpeg -v error -y -f concat -safe 0 -i $t/list -i "$m" -filter_complex "[0:a]loudnorm=I=-17:TP=-2,aresample=48000[r];[1:a]volume=${BEAT_DB:--4}dB[b];[r][b]amix=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5,aresample=48000,alimiter=limit=0.68:level=false[a]" -map 0:v -map "[a]" -c:v libx264 -crf 22 -preset medium -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart "$o"
rm -r $t; ffprobe -v error -show_entries format=duration,size -of csv=p=0 "$o"
