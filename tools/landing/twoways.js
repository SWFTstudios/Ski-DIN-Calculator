// The numbers of twoways.sh: node twoways.js <films> <media> <out.js>
const fs=require('fs'),{execFileSync}=require('child_process'),[,,dir,media,out]=process.argv, all={};
const NAME={ski:['Left 540 Mute',650],board:['Left 540 Melon',650]}; // what the game called the trick and gave for it: film.mjs prints it as "said"
for(const q in NAME){
  const m=JSON.parse(fs.readFileSync(`${dir}/same-${q}/marks.json`)), n=m.length, pop=m.findIndex(r=>r.on==='air'), land=pop+m.slice(pop).findIndex(r=>r.on!=='air'), mean=a=>(a[0]+a[1])/2;
  if(pop<1||land<=pop)throw Error(q+': the film has to start before the jump and end after the landing');
  // Joints in thousandths of the picture, then km/h, cm off the snow (the soles stand about 14 cm under the ankles), degrees turned, knees, hips.
  const rows=m.filter((_,i)=>i%2===0).map(r=>[...r.two.flat().map(v=>Math.round(v*1000)),+r.v.toFixed(1),r.on==='air'?Math.max(0,Math.round((r.up-.14)*100)):0,Math.round(r.yaw-m[0].yaw),Math.round(mean(r.knee)),Math.round(mean(r.hip))]);
  const long=land-pop, still=Math.round(pop+long*.5);
  all[q]={name:NAME[q][0],points:NAME[q][1],fps:15,secs:+(n/30).toFixed(3),still:+(still/n).toFixed(3),at:[0,pop,pop+long*.22,pop+long*.72,land].map(v=>Math.round(v/2)),rows};
  execFileSync('ffmpeg',['-v','error','-y','-i',`${dir}/same-${q}/${String(still).padStart(4,'0')}.jpg`,'-c:v','libwebp','-quality','76',`${media}/same2-${q}.webp`]);
}
fs.writeFileSync(out,'/* Made by tools/landing/twoways.sh from a ride in the game. Don\'t edit by hand.\n   Every row is one moment: 15 joints (across and down the picture, in thousandths), km/h, cm off the snow, degrees turned, knees, hips. */\nconst HOMESAME='+JSON.stringify(all)+';\n');

// The picture behind "Break it down": the top of the board's jump, grey, with its joints drawn on.
(async()=>{
  const {chromium}=require('playwright'),b=await chromium.launch(),p=await b.newPage({viewport:{width:1280,height:720}}),d=all.board,i=Math.round(d.still*d.secs*d.fps),q=d.rows[i],P=j=>[q[j*2]*1.28,q[j*2+1]*.72].map(v=>v.toFixed(1));
  const line=[[2,3],[0,1],[2,0],[3,1],[0,9],[9,11],[1,10],[10,12],[2,5],[5,7],[3,6],[6,8]].map(([a,b])=>`M${P(a)}L${P(b)}`).join(''), jpg=fs.readFileSync(`${dir}/same-board/${String(i*2).padStart(4,'0')}.jpg`).toString('base64');
  await p.setContent(`<body style="margin:0"><img src="data:image/jpeg;base64,${jpg}" style="position:absolute;filter:grayscale(1) brightness(.95)"><svg width="1280" height="720" style="position:absolute" fill="#0b0e0f" stroke-linecap="round"><path d="${line}" stroke="#0b0e0f" stroke-width="9"/><path d="${line}" stroke="#ceff29" stroke-width="4"/>${[0,1,2,3,7,8,9,10,11,12].map(j=>`<circle cx="${P(j)[0]}" cy="${P(j)[1]}" r="5.5" stroke="#ceff29" stroke-width="3"/>`).join('')}</svg>`);
  const png=`${dir}/study.png`;await p.screenshot({path:png});await b.close();execFileSync('ffmpeg',['-v','error','-y','-i',png,'-c:v','libwebp','-quality','76',media+'/same2-study.webp']);
})();
