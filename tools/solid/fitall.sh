# tools/solid/fitall.sh ski "japan mute" "1 2" 50 dir : fits several grabs at once and keeps the best of each
cd "$(dirname "$0")/../.."; mkdir -p $5
for i in $2; do for s in $3; do echo $i $s; done; done | xargs -P $(nproc) -L1 bash -c "timeout 300 node tools/solid/fit.mjs $1 \$0 $5/$1-\$0-\$1.json \$1 $4 > $5/$1-\$0-\$1.log 2>&1"
node -e "const fs=require('fs');for(const id of '$2'.split(' ')){const r='$3'.split(' ').map(s=>'$5/$1-'+id+'-'+s+'.json').filter(f=>fs.existsSync(f)).map(f=>[f,JSON.parse(fs.readFileSync(f)).cost.reduce((a,b)=>a+b,0)]).sort((a,b)=>a[1]-b[1]);if(!r.length){console.log(id,'FAILED');continue;}fs.copyFileSync(r[0][0],'$5/$1-'+id+'.json');console.log(fs.readFileSync(r[0][0].replace('.json','.log'),'utf8').trim())}"
