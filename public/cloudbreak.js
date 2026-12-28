/* Cloudbreak: a made-up mountain with nothing on it but snow, rock and trees. No lifts, no signs, no jumps anybody built. You get up by helicopter
   (heliski.js) and pick one of four lines down, each with its own kind of terrain. level.js turns this plan into ground, and gravity and landings are
   the real ones. Distances are metres; s runs down the hill and x to the left of it. How it all fits together: docs/heli-skiing.md. */
import {level, noise} from './level.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);}, up=(a,b,s)=>ease((s-a)/(b-a)), between=(a,b,s,r=60)=>up(a-r,a,s)*(1-up(b,b+r,s));
export const TOP=190, END=3700, LONG=4200;
/* Where the helicopter waits, and how high up the hill the clouds lie. */
export const PAD={s:3622,x:104,r:9}, CLOUD=2050;

/* ---------- the shape of the snow on each line ----------
   `relief` is metres above or below the smooth hill at `d` metres left of the middle of the line. */
// Wind rolls: long soft waves, not quite straight across.
const rolls=(s,d)=>between(420,2500,s,120)*1.5*(1-ease((Math.abs(d)-50)/40))*Math.sin(s/31+1.6*noise(s/190,d/70,71)+d/60);
// Spines: tall fins of snow side by side, running straight down the face. They wander a little and break off in places.
const spines=(s,d)=>{const u=d/40+.5*noise(s/170,d/220,72), v=u-Math.floor(u), fin=(1-Math.abs(2*v-1))**1.35, k=.55+.9*noise(s/85,Math.floor(u)*1.7,73);return between(430,1450,s,130)*(1-ease((Math.abs(d)-64)/40))*(9.5*fin*k-3);};
// A narrow gully: the sides curl up, and it leans from one side to the other so there are banks to slash.
const gully=(s,d)=>between(360,1120,s,90)*(2.2*Math.sin(s/38)*clamp(d/12,-1,1));
// Pillows: boulders and stumps under metres of snow, one step after another.
const pillows=(s,d)=>{let y=0;const k=between(620,1750,s,90)*(1-ease((Math.abs(d)-34)/26));if(!k)return 0;
  for(const [size,tall,n] of [[26,3.4,74],[17,1.7,75]]){const row=Math.floor(s/size), u=s/size-row, q=d/size+.5*(row%2)+.35*noise(row*1.3,3.1,n), v=q-Math.floor(q), big=.4+.9*noise(row*2.7,Math.floor(q)*3.3,n+5);y+=tall*big*ease(u*3.2)*(1-ease((u-.62)*3.4))*ease(4*v*(1-v)*1.25);}return k*y;};

/* ---------- the four lines ---------- */
export const DROPS=[
  {id:'heliglacier',title:'First Light',about:'A wide open glacier. Big slow turns and rolling snow. Start here.',feel:'Mellow'},
  {id:'helikeyhole',title:'The Keyhole',about:'Between two walls of rock, about as wide as a street, then out onto a huge open apron.',feel:'Steep',cliffs:[1190]},
  {id:'helipillows',title:'Featherbed',about:'Pillows stacked one below the other, then deep snow between the trees.',feel:'Playful',cliffs:[520,1830],pillows:[600,1500]},
  {id:'helispines',title:'Cathedral',about:'Tall fins of snow down the steepest face. Stay on top, or drop off the side.',feel:'Wild',cliffs:[365,1560]}
];
const name=id=>DROPS.find(d=>d.id===id).title;
const WAYS=[
  {id:'heliglacier',title:name('heliglacier'),level:'blue',kind:'bowl',course:'wild',peak:'',flat:true,relief:rolls,knots:[[TOP-30,-690,{w:44,l:4,r:4,a:0}],[TOP+330,-700,{w:74,l:14,r:12}],[1150,-760,{w:78,l:18,r:14}],[1800,-640,{w:66,l:12,r:16}],[2350,-560,{w:52,l:10,r:14}],[2850,-360,{w:44,l:8,r:8}],[3300,-120,{w:40,l:6,r:6}],[END,0,{w:44,l:4,r:4,a:0}]]},
  {id:'helispines',title:name('helispines'),level:'double',kind:'bowl',course:'wild',peak:'',flat:true,relief:spines,steps:[[365,8,60,15],[1560,9,80,15]],knots:[[TOP-30,-230,{w:32,l:3,r:3,a:0}],[TOP+230,-235,{w:66,l:16,r:12}],[1450,-215,{w:66,l:14,r:12}],[1900,-190,{w:44,l:12,r:14}],[2450,-250,{w:36,l:10,r:10}],[3000,-110,{w:34,l:8,r:8}],[3400,-20,{w:38,l:5,r:5}],[END,0,{w:44,l:4,r:4,a:0}]]},
  {id:'helikeyhole',title:name('helikeyhole'),level:'black',kind:'bowl',course:'wild',peak:'',flat:true,relief:gully,steps:[[1190,8,70,15]],knots:[[TOP-30,230,{w:30,l:3,r:3,a:0}],[TOP+110,232,{w:18,l:22,r:22}],[430,250,{w:12,l:46,r:46}],[700,215,{w:10,l:58,r:58}],[950,255,{w:11,l:52,r:52}],[1120,250,{w:20,l:24,r:24}],[1330,260,{w:62,l:10,r:10}],[1950,210,{w:58,l:10,r:12}],[2500,290,{w:36,l:12,r:10}],[3000,150,{w:32,l:8,r:8}],[3400,40,{w:38,l:5,r:5}],[END,0,{w:44,l:4,r:4,a:0}]]},
  {id:'helipillows',title:name('helipillows'),level:'black',kind:'bowl',course:'wild',peak:'',flat:true,relief:pillows,steps:[[520,7,60,15],[1830,7,60,15]],knots:[[TOP-30,690,{w:34,l:3,r:3,a:0}],[TOP+260,700,{w:44,l:10,r:14}],[700,720,{w:38,l:12,r:16}],[1250,670,{w:36,l:16,r:12}],[1780,730,{w:36,l:12,r:14}],[2200,600,{w:26,l:12,r:10}],[2650,480,{w:24,l:10,r:10}],[3100,230,{w:30,l:8,r:8}],[3420,60,{w:38,l:5,r:5}],[END,0,{w:44,l:4,r:4,a:0}]]}
];

/* The land between them: ribs of rock that run down off the summits and sink into the forest. */
const RIBS=[[-1010,150,.2],[-465,172,.9],[0,190,.4],[470,165,.1],[960,150,.7]];
function wild(s,x){
  let y=10*(noise(s/140,x/120,81)-.4)+5*(noise(s/44,x/44,82)-.5);const k=up(TOP-110,520,s)*(1-.72*up(1100,2100,s))*(1-up(2300,3250,s));
  for(const [a,tall,q] of RIBS){const mid=a+46*(noise(s/260,a,83)-.5), d=Math.abs(x-mid)/(118+30*noise(s/200,a+9,84)), tooth=.62+.75*noise(s/72+q,a/50,85)*noise(s/190,a,86)*1.5;if(d<1)y+=k*tall*(1-d)**1.25*tooth;}
  return y*(1-.9*ease((s-3280)/220));
}
const woods=(s,x,far)=>{
  if(Math.hypot(s-PAD.s,x-PAD.x)<34||s>3560&&Math.abs(x)<60)return 0;const patch=noise(s/130,x/110,91)*.65+noise(s/40,x/40,92)*.35, low=up(1900,2650,s), right=x>520&&x<930?up(900,1500,s)*.8:0;
  return clamp((patch-.46)*3.4*Math.max(low,right)+.35*low*Math.max(low,right),0,1);
};
const HILL=[[0,3],[TOP-22,6],[TOP+45,21],[330,33],[430,34],[900,34],[1500,29],[2200,25],[2900,18],[3300,10],[3560,5],[3700,3.4],[LONG,2]];

/* Rock that stands out of the snow. Towers guard the tops and the mouth of the Keyhole; the rest is scattered over the ribs. */
function plan({edge,clear,stand,sights,roll}){
  let seed=1;const tower=(s,x,r,tall)=>{const i=seed++;stand({kind:'spire',s,x,r,tall,seed:i},r*.95,tall,'Rock');};
  for(const [s,x,r,h] of [[400,272,7,30],[436,204,6,24],[1130,292,8,34],[1150,206,7,26],[150,-520,9,34],[176,-20,10,42],[150,470,9,30],[330,-120,7,22],[330,-350,7,24],[250,560,6,18],[300,860,8,26]])if(edge(s,x)>r+3)tower(s,x,r,h);
  for(let i=0;i<900&&sights.length<120;i++){const s=280+2300*roll(i,3,5)**1.25, x=-1040+2080*roll(i,4,5), r=2+5*roll(i,5,5)**2;if(Math.abs(x)>1000||!clear(s,x,r+7))continue;tower(s,x,r,r*(1.7+2.4*roll(i,6,5)));}
}
export const cloudbreak=()=>({heli:PAD,cloud:CLOUD,...level({long:LONG,wide:1100,hill:HILL,ways:WAYS,wild,woods,plan,lifts:[],homes:[['THE HANGAR',END,0,0]]})});
