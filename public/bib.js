/* A contest bib: your name sprayed on in graffiti, and your number, laid on the chest and the back by body.js (kioskprint.js hands it over).
   The letters are drawn by hand in here, stroke by stroke like a marker tag, so there is no font to load. A bib is written down as one short
   text, bib:style:colour:number:NAME, so a recording and a friend's game can draw the same one. */
/* Each letter is a list of strokes on a square from 0,0 (top left) to 1,1. A stroke bends through its points; a new stroke starts a corner. */
const A=[
  'A 0,1 .2,.45 .5,0|.5,0 .72,.5 .95,1.05|.12,.68 .5,.58 .92,.62','B .12,0 .1,.5 .14,1|.02,.06 .6,-.04 .78,.24 .3,.47|.3,.47 .95,.5 .85,.95 .1,1','C .9,.14 .55,-.06 .1,.35 .22,.92 .62,1.04 .98,.8','D .14,.02 .1,.5 .16,1|.02,.04 .7,-.02 .98,.45 .72,.95 .1,1',
  'E .92,.02 .5,.04 .1,.06|.1,.06 .06,.5 .12,.98|.12,.98 .55,1.02 .98,.92|.1,.5 .45,.48 .78,.46','F .96,-.02 .5,.03 .08,.06|.1,.06 .12,.55 .06,1.06|.1,.5 .45,.46 .8,.46','G .9,.14 .5,-.06 .08,.4 .25,.95 .7,1 .92,.6|.92,.58 .74,.56 .54,.6','H .12,-.02 .1,.5 .14,1.02|.88,-.04 .86,.5 .92,1.06|.1,.55 .5,.47 .9,.5',
  'I .5,-.02 .47,.5 .5,1.02|.2,0 .5,.02 .8,-.02|.2,1.02 .5,1 .82,1.02','J .3,.02 .62,.02 .95,-.02|.68,0 .72,.6 .5,1.04 .08,.82','K .12,-.02 .1,.5 .14,1.04|.92,-.04 .55,.28 .16,.52|.16,.5 .55,.72 1,1.08','L .14,-.04 .1,.5 .12,.98|.12,.98 .5,1 .98,.9',
  'M .02,1.04 .1,.5 .16,0|.16,0 .32,.35 .5,.62|.5,.62 .68,.3 .86,-.02|.86,-.02 .92,.5 1,1.06','N .1,1.04 .1,.5 .12,0|.12,0 .5,.5 .88,1|.88,1 .9,.5 .92,-.06','O .5,-.02 .06,.3 .14,.88 .55,1.03 .95,.7 .85,.14 .42,-.02','P .14,0 .12,.5 .1,1.08|.02,.06 .65,-.06 .95,.25 .6,.55 .14,.56',
  'Q .5,-.02 .06,.3 .14,.88 .55,1.03 .95,.7 .85,.14 .42,-.02|.56,.68 .75,.88 1.04,1.12','R .14,0 .12,.5 .1,1.04|.02,.06 .65,-.06 .92,.22 .55,.5 .14,.52|.4,.52 .65,.75 1,1.08','S .92,.12 .5,-.06 .1,.2 .5,.48 .92,.74 .5,1.06 .06,.86','T .02,.06 .5,0 1,-.02|.52,.02 .48,.5 .52,1.08',
  'U .1,-.02 .08,.6 .4,1.04 .82,.8 .9,-.04','V .04,-.04 .25,.5 .48,1.04|.48,1.04 .7,.5 .98,-.06','W .02,-.04 .12,.5 .26,1.02|.26,1.02 .4,.6 .5,.34|.5,.34 .62,.65 .76,1.02|.76,1.02 .9,.5 1,-.06','X .06,-.02 .5,.5 .96,1.06|.94,-.06 .5,.5 .04,1.04',
  'Y .04,-.04 .25,.28 .5,.5|.96,-.06 .72,.45 .36,1.1','Z .06,.04 .5,.02 .92,0|.92,0 .5,.5 .08,.98|.08,.98 .5,1 .98,.92','0 .5,-.02 .06,.3 .14,.88 .55,1.03 .95,.7 .85,.14 .42,-.02|.7,.22 .5,.5 .32,.78','1 .2,.2 .4,.12 .56,-.04|.56,-.04 .52,.5 .54,1.04','2 .1,.2 .5,-.08 .88,.22 .55,.62 .1,.98|.1,.98 .5,.96 .96,.98','3 .1,.06 .55,-.06 .86,.2 .4,.46|.4,.46 .98,.56 .78,.98 .08,.92',
  '4 .66,1.06 .66,.5 .68,-.04|.68,-.04 .35,.35 .06,.68|.06,.68 .5,.66 .98,.64','5 .9,-.02 .5,.02 .2,.02|.2,.02 .16,.25 .14,.44|.14,.44 .7,.3 .94,.68 .6,1.04 .08,.92','6 .82,-.02 .3,.3 .08,.75 .5,1.05 .9,.72 .55,.45 .14,.62','7 .06,.04 .5,.02 .94,-.02|.94,-.02 .6,.5 .4,1.06','8 .5,.46 .14,.2 .5,-.04 .86,.2 .5,.46 .08,.76 .5,1.05 .94,.76 .5,.46','9 .88,.4 .45,.55 .12,.26 .5,-.04 .9,.22 .84,.7 .5,1.06',
  '! .56,-.06 .52,.35 .5,.7|.48,.98 .5,1 .52,1.02','- .15,.52 .5,.5 .88,.5','. .4,1 .45,1.02 .5,1.02',"' .5,-.06 .48,.08 .42,.2",'& .95,1.04 .5,.55 .3,.12 .55,-.04 .68,.2 .2,.62 .3,1.02 .75,.92 .95,.55'
];
const GLYPH=Object.fromEntries(A.map(t=>[t[0],t.slice(2).split('|').map(s=>s.split(' ').map(p=>p.split(',').map(Number)))])), NARROW={I:.62,J:.8,1:.55,'!':.45,'.':.4,"'":.35,'-':.7,M:1.2,W:1.25,' ':.45};
export const BIB_STYLES={bubble:'Bubble',wild:'Wildstyle',tag:'Marker tag'}, BIB_COLOURS={lime:['#d8ff3c','#16191b','#ff3d7f'],pink:['#ff4f9a','#16191b','#ffe14a'],blue:['#38b6ff','#0d1a3a','#ffffff'],orange:['#ff7a1f','#1b1512','#35e0d0'],white:['#ffffff','#16191b','#e0392f'],red:['#ff3b30','#17181a','#ffd23c']};
const mulberry=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}, seedOf=t=>[...t].reduce((n,c)=>Math.imul(n,31)+c.charCodeAt(0)|0,7);
/* Only what we know, and a name of at most ten letters without control characters. */
export const tidyName=n=>String(n||'').normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e:]/g,'').trim().slice(0,10).toUpperCase();
export const bibId=({style='bubble',colour='lime',no=1,name=''}={})=>`bib:${Object.hasOwn(BIB_STYLES,style)?style:'bubble'}:${Object.hasOwn(BIB_COLOURS,colour)?colour:'lime'}:${Math.max(0,Math.min(99,Math.round(+no)||0))}:${tidyName(name)}`;
export const readBib=t=>{const m=/^bib:([a-z]+):([a-z]+):(\d{1,2}):(.*)$/.exec(typeof t==='string'?t.slice(0,60):'');return m&&Object.hasOwn(BIB_STYLES,m[1])&&Object.hasOwn(BIB_COLOURS,m[2])?{style:m[1],colour:m[2],no:+m[3],name:tidyName(m[4])}:null;};
export const bibColour=id=>BIB_COLOURS[readBib(id)?.colour||'white'][0];
function smooth(g,pts){g.moveTo(...pts[0]);for(let i=0;i<pts.length-1;i++){const a=pts[Math.max(0,i-1)],b=pts[i],c=pts[i+1],d=pts[Math.min(pts.length-1,i+2)];g.bezierCurveTo(b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6,c[0]-(d[0]-b[0])/6,c[1]-(d[1]-b[1])/6,c[0],c[1]);}}
/* A word in graffiti, as big as fits in the box x, y, w, h. */
export function spray(g,word,style,[fill,dark,pop],x,y,w,h){
  const R=mulberry(seedOf(word+style)), letters=[...word], wide=letters.map(c=>NARROW[c]||1), gap=style==='bubble'?.12:style==='wild'?.02:.2, sum=wide.reduce((n,v)=>n+v+gap,0)-gap, size=Math.min(h*.78,w*.9/sum/(style==='wild'?.95:.9)), W=size*(style==='wild'?.95:.9);
  const line=size*(style==='tag'?.13:style==='bubble'?.33:.22);let at=x+(w-sum*W)/2;
  const jobs=letters.map((c,i)=>{const o={c,x:at,y:y+(h-size)/2+(R()-.5)*size*(style==='tag'?.1:.16)+(style==='wild'?(i%2?-.04:.04)*size:0),w:wide[i]*W,turn:(R()-.5)*(style==='tag'?.12:.22),lean:style==='bubble'?0:-.16,big:1+(R()-.5)*.14+(i===0?.08:0)};at+=(wide[i]+gap)*W;return o;});
  const each=(j,ink,wideness,dx=0,dy=0)=>{
    g.save();g.translate(j.x+j.w/2+dx,j.y+size/2+dy);g.rotate(j.turn);g.transform(1,0,j.lean,1,0,0);g.scale(j.big,j.big);g.lineCap=style==='wild'?'square':'round';g.lineJoin=style==='wild'?'miter':'round';g.strokeStyle=g.fillStyle=ink;g.lineWidth=wideness;
    const s=GLYPH[j.c];if(s){g.beginPath();s.forEach(p=>smooth(g,p.map(([a,b])=>[(a-.5)*j.w,(b-.5)*size])));g.stroke();}
    else if(j.c!==' '){g.font=`900 ${size}px "Barlow Condensed",system-ui,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.lineWidth=wideness*.4;g.strokeText(j.c,0,0);g.fillText(j.c,0,0);}
    g.restore();
  };
  g.save();
  if(style==='tag'){ // a fat marker, gone over once, with a line under it and a few drips
    jobs.forEach(j=>each(j,pop,line*1.05,size*.05,size*.05));jobs.forEach(j=>each(j,dark,line*1.15));
    g.strokeStyle=dark;g.lineCap='round';g.lineWidth=line*.7;g.beginPath();smooth(g,[[x+w*.12,y+h*.95],[x+w*.5,y+h*.9],[x+w*.9,y+h*.96],[x+w*.6,y+h*1.0]]);g.stroke();
  }else{
    // Something sprayed behind it, a deep edge down to one side, a thick outline, the fill, and light on the top left.
    g.globalAlpha=.9;g.fillStyle=pop;for(let i=0;i<16;i++){g.beginPath();g.arc(x+w*(.06+.88*R()),y+h*(.2+.6*R()),h*(.08+.13*R()),0,7);g.fill();}g.globalAlpha=1;
    const deep=size*.1;for(let k=4;k>0;k--)jobs.forEach(j=>each(j,dark,line*1.55,deep*k/4,deep*k/4));
    jobs.forEach(j=>{each(j,'#ffffff',line*1.72);});jobs.forEach(j=>{each(j,dark,line*1.5);each(j,fill,line);});
    jobs.forEach(j=>each(j,'#ffffffb0',line*.16,-line*.24,-line*.24));
  }
  // Drips.
  g.strokeStyle=style==='tag'?dark:pop;g.lineCap='round';for(let i=0;i<5;i++){const a=x+w*(.1+.8*R()), b=y+h*(.68+.16*R()), l=h*(.08+.2*R());g.lineWidth=Math.max(1.5,size*.035);g.beginPath();g.moveTo(a,b);g.lineTo(a,b+l);g.stroke();}
  g.restore();
}
/* One side of it, on a square of `n` pixels. Front and back are the same but for the number, which is big on the back. */
export function drawBib(g,id,n=256,back=false){
  const b=readBib(id);if(!b)return;const [fill,dark,pop]=BIB_COLOURS[b.colour], u=n/256;
  g.save();g.scale(u,u);g.clearRect(0,0,256,256);g.beginPath();g.roundRect(8,6,240,240,16);g.clip();
  g.fillStyle='#f4f3ee';g.fillRect(0,0,256,256);
  // Creases, so it reads as cloth.
  for(let i=0;i<5;i++){const y=30+i*48, l=g.createLinearGradient(0,y,0,y+26);l.addColorStop(0,'#0000');l.addColorStop(.5,'#0000000e');l.addColorStop(1,'#0000');g.fillStyle=l;g.fillRect(0,y,256,26);}
  g.fillStyle=fill;g.fillRect(0,6,256,back?26:34);g.fillStyle=dark;g.font='italic 800 24px "Barlow Condensed","Arial Narrow",sans-serif';g.textBaseline='middle';g.textAlign='left';g.fillText('SWFT SNOW',20,back?20:24);g.textAlign='right';g.fillText('CONTEST',236,back?20:24);
  const name=b.name||'RIDER';
  g.fillStyle=dark;g.textAlign='center';g.font=`italic 800 ${back?118:92}px "Barlow Condensed","Arial Narrow",sans-serif`;
  if(back){g.fillText(b.no,128,92);spray(g,name,b.style,[fill,dark,pop],14,138,228,92);}
  else{spray(g,name,b.style,[fill,dark,pop],14,46,228,98);g.fillText(b.no,128,196);}
  g.fillStyle=pop;g.fillRect(0,240,256,10);g.restore();
}
