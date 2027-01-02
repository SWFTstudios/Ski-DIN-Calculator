/* Weather and time of day: what the light, the sky, the haze and the falling snow should be. Only numbers in here, so tests can read them.
   mountain.js turns them into light and sky, snowfall.js into flakes. Colours are as they look on screen, 0 to 1.
   Night also needs floodlights and dark snow, which are part of the mountain itself: world.js builds it again when that changes. */
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), lerp=(a,b,t)=>a+(b-a)*t, ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);

// What a player can pick. 'go' follows the clock of the single player game (clock.js), and is 'own' wherever time stands still. 'own' is each trail as it was made: floodlit at Ruka, midday nearly everywhere else.
export const TIMES={go:'Time passes',own:'As the trail is',morning:'Morning',day:'Midday',evening:'Evening',night:'Night'};
export const SKIES={own:'As the trail is',blue:'Bluebird',broken:'Broken cloud',mist:'Mist',cloud:'Overcast',snow:'Snowing',storm:'Heavy snow',white:'Whiteout',change:'Changing'};

/* cover: how much of the sky is cloud. fall: how hard it snows. wind: how much stronger than a calm day. see: metres you can see, clear: metres
   before the haze begins. see 0 is as far as the mountain is drawn. gone: how much the haze has swallowed of the far peaks, veil: of the sky itself. */
const KIND={
  blue: {cover:0,  fall:0,  wind:1,  see:0,  clear:90,gone:0,  veil:0},
  // Big clouds with blue between them.
  broken:{cover:.5,fall:0, wind:1.1,see:0,  clear:85,gone:.12,veil:0},
  cloud:{cover:.9, fall:0,  wind:1.2,see:560,clear:60,gone:.5, veil:0},
  snow: {cover:1,  fall:.45, wind:1.3,see:270,clear:22,gone:.95,veil:.35},
  // Thin mist: the light hangs in it. By night every lamp gets a halo, and between them it is nearly black.
  mist: {cover:.8, fall:.3,wind:.7, see:250,clear:6, gone:.9, veil:.35},
  storm:{cover:1,  fall:1,  wind:2.1,see:120,clear:8, gone:1,  veil:.8},
  white:{cover:1,  fall:.8, wind:2.5,see:42, clear:2, gone:1,  veil:1}
};
/* Changing: a front comes through and clears again. Seconds of each, with a slow change from one to the next. It follows the clock on the wall, so friends
   who ride together with it on have the same weather. */
export const FRONT=[['blue',55],['cloud',40],['snow',55],['storm',45],['white',28],['storm',30],['snow',50],['cloud',37]], SHIFT=16;
export const ROUND=FRONT.reduce((a,[,s])=>a+s,0);
function blend(a,b,t,far){
  const o={};for(const k in a)o[k]=lerp(a[k],b[k],t);
  // Distance thins evenly to the eye when it is multiplied, not added.
  o.see=Math.exp(lerp(Math.log(a.see||far),Math.log(b.see||far),t));return o;
}
export function skyAt(sky,t,far=620){
  if(sky==='own')sky='blue';
  if(sky!=='change')return blend(KIND[sky]||KIND.blue,KIND[sky]||KIND.blue,0,far);
  let u=(t%ROUND+ROUND)%ROUND, i=0;while(u>=FRONT[i][1])u-=FRONT[i++][1];
  const next=FRONT[(i+1)%FRONT.length][0];
  return blend(KIND[FRONT[i][0]],KIND[next],ease((u-FRONT[i][1]+SHIFT)/SHIFT),far);
}

/* The light of each time of day. sun: the way to it (left is +x, downhill +z). low, mid, high: the sky from the skyline up. glow: the light round the sun.
   lit and shade: what that light does to the far peaks. trees: to the firs, which are painted. grey: what the cloud and the haze look like once it closes in. */
const LIGHT={
  morning:{sun:[.80,.30,.44],key:'#ffd3a0',power:2.75,above:'#b4c8f4',below:'#aab0da',fill:1.75,haze:'#d5cfdd',low:'#f7d6c4',mid:'#a4bfe8',high:'#33649f',glow:[1,.72,.42],lit:[1.04,.90,.80],shade:[.80,.82,.96],trees:[.98,.90,.86],grey:'#c6c8d0'},
  day:{sun:[-.72,.52,.3],key:'#fff0d6',power:2.35,above:'#c3dbff',below:'#aebfe0',fill:2.15,haze:'#c4d8f3',low:'#cce0f7',mid:'#75a8eb',high:'#2154b5',glow:[1,.86,.62],lit:[1,1,1],shade:[1,1,1],trees:[1,1,1],grey:'#c3ccd6'},
  evening:{sun:[-.80,.19,.52],key:'#ffbc8c',power:2.9,above:'#a2a8e4',below:'#9c93c8',fill:1.25,haze:'#c9a2ae',low:'#fba768',mid:'#b98fae',high:'#3a4684',glow:[1,.52,.22],lit:[1.06,.70,.56],shade:[.62,.58,.80],trees:[.80,.66,.68],grey:'#9596a6'},
  // Before sunrise and after sunset, while the clock runs: no sun left, and the snow is blue. Nobody can pick it.
  dusk:{sun:[-.82,.15,.48],key:'#9fa9e0',power:.8,above:'#7488c8',below:'#66719f',fill:1.05,haze:'#59648e',low:'#c98a92',mid:'#4c5a92',high:'#16204a',glow:[.42,.24,.20],lit:[.42,.44,.66],shade:[.30,.34,.56],trees:[.42,.46,.60],grey:'#4c566e'},
  // Only on made-up mountains (course.js): a red dusk full of ash, a hard white sun in a black sky, and a pink morning.
  ember:{sun:[-.72,.24,.5],key:'#ffb08a',power:2.7,above:'#8f7a9e',below:'#a8646a',fill:1.35,haze:'#6d4248',low:'#ff6b2e',mid:'#8a3a40',high:'#241a30',glow:[1,.36,.10],lit:[.86,.44,.36],shade:[.42,.32,.42],trees:[.58,.44,.46],grey:'#6a5a62',soil:[.17,.10,.12],odd:3},
  space:{sun:[-.62,.42,.52],key:'#fffaf0',power:3.3,above:'#6c7aa6',below:'#5a6076',fill:.95,haze:'#080a14',low:'#0b0e1c',mid:'#06070f',high:'#020308',glow:[1,.95,.85],lit:[.50,.51,.56],shade:[.10,.11,.16],trees:[.8,.8,.85],grey:'#2a2e3c',soil:[.20,.20,.23],odd:2},
  candy:{sun:[.62,.42,.42],key:'#fff0dc',power:2.45,above:'#ffd3ee',below:'#d9b8f0',fill:2,haze:'#ffd3e6',low:'#ffd9e6',mid:'#ffa9d6',high:'#8d74ea',glow:[1,.80,.70],lit:[1.05,.86,.96],shade:[.92,.78,.98],trees:[1,.92,.98],grey:'#d9c6d4',soil:[.74,.58,.80],odd:1},
  // Indoors, in a toy store: warm lamps, a ceiling painted like the sky, and shelves instead of far mountains (odd 4, mountain.js).
  toys:{sun:[-.55,.62,-.30],key:'#ffe8c6',power:1.9,above:'#c6d6ff',below:'#d9b3b4',fill:1.45,haze:'#d79f72',low:'#e9b98a',mid:'#8fc3ee',high:'#3a86cf',glow:[1,.86,.62],lit:[1,.92,.84],shade:[.94,.84,.86],trees:[1,.97,.92],grey:'#efdccb',soil:[.86,.62,.44],odd:4},
  // The mall: white shop light with a pink glow, a glass roof with evening sky behind it, and rows of balconies instead of far mountains (odd 5).
  mall:{sun:[.5,.66,-.34],key:'#fff0dc',power:1.9,above:'#c9d4ff',below:'#e0b4cc',fill:1.45,haze:'#b59cc6',low:'#f0b6cf',mid:'#7f97e6',high:'#3f58c4',glow:[1,.72,.80],lit:[1,.95,.96],shade:[.84,.80,.96],trees:[1,.96,.98],grey:'#e2d8ea',soil:[.62,.56,.72],odd:5},
  // The sun stands for the floodlights beside the trail, or for the moon where there are none.
  night:{sun:[-.55,.70,.45],key:'#fff1de',power:2.35,above:'#86a2de',below:'#8f9cc0',fill:1.15,haze:'#101a30',low:'#101a30',mid:'#101a30',high:'#101a30',glow:[0,0,0],lit:[1,1,1],shade:[1,1,1],trees:[1,1,1],grey:'#2a344a'}
};
for(const o of Object.values(LIGHT))for(const k in o)if(typeof o[k]==='string')o[k]=hex(o[k]);
const both=(a,b,t)=>a.map((x,i)=>lerp(x,b[i],t));
const HUE=hex('#e4e9ef');
// A trail with floodlights has mist in the air unless you pick another sky. Everywhere else 'own' is a clear day or night.
export const skyFor=(sky,lamps)=>sky==='own'?lamps?'mist':'blue':sky;
// The same night in thin mist: white lamps, hardly any light from the sky, and so black shapes in front of bright haze.
const MIST={...LIGHT.night,key:hex('#f6f8ff'),power:2.7,above:hex('#7f94b4'),below:hex('#8b98ad'),fill:.5,haze:hex('#141a21'),grey:hex('#171e26')};
const DUST={evening:[1,.86,.80],morning:[1,.96,.92],dusk:[.56,.60,.80]};
/* Everything the picture needs for `time` and `sky` at `t` seconds, on a mountain drawn out to `far` metres. */
export function airAt({time='day',sky='blue'}={},t=0,far=620){
  const l=time==='night'&&sky==='mist'?MIST:LIGHT[time]||LIGHT.day, s=skyAt(sky,t,far), night=time==='night', c=l===MIST?0:s.cover;
  // Cloud takes the sun away and lights the snow evenly from every side, so shadows go and the ground loses its shape.
  const thin=night?.45:.95, dim=night?1:time==='day'?1:.86;
  return {...s,time,night,mist:l===MIST,sun:l.sun,key:both(l.key,HUE,night?0:c*.8),power:l.power*(1-thin*c),
    above:both(l.above,HUE,night?0:c*.85),below:both(l.below,HUE,night?0:c*.7),fill:l.fill*(1+(night?.5:time==='day'?.44:.62)*c*dim),
    ...(l===MIST?{gone:1,veil:.86}:{}),haze:both(l.haze,l.grey,ease(c)),low:l.low,mid:l.mid,high:l.high,grey:l.grey,glow:l.glow.map(x=>x*(1-c)),lit:both(l.lit,[.9,.92,.95],c),shade:both(l.shade,[.9,.92,.95],c),
    // How much the windows glow, and the light on loose snow and on tracks, which no lamp lights.
    lamps:night||time==='dusk'?1:{evening:.8,morning:.3}[time]??Math.min(.35,.08+.3*s.cover),
    dust:l===MIST?[.93,.95,.97]:night?[.874,.894,.933]:DUST[time]||[1,1,1],
    soil:l.soil||[0,0,0],odd:l.odd||0,trees:both(l.trees,night?[1.1,1.1,1.1]:l.trees.map(x=>x*.86),c),
    flakes:night?[.80,.84,.92]:both([1,1,1],l.grey,time==='day'?0:.35)};
}
export const clean=o=>({time:Object.hasOwn(TIMES,o?.time)?o.time:'own',sky:Object.hasOwn(SKIES,o?.sky)?o.sky:'own',...(o?.time==='go'&&Number.isFinite(o.hour)?{hour:o.hour}:{})});

/* ---------- time going by ----------
   The light at any hour lies between two of these: [hour, which light, the way to the sun]. It comes up on the left, stands high in front of you
   and goes down on the right. */
const ROUND_=[[6,'dusk',[.86,.15,.40]],[7,'morning',[.86,.18,.42]],[8.5,'morning',[.80,.30,.44]],[10.5,'day',[.45,.48,.52]],[12.5,'day',[-.15,.58,.48]],[14.5,'day',[-.72,.52,.30]],[17.25,'evening',[-.80,.19,.52]],[18.2,'evening',[-.82,.15,.50]],[19,'dusk',[-.82,.15,.48]]];
const DAWN=6;export const DARK=19;
export const isDark=h=>h>=DARK||h<DAWN;
/* Night is built into the mountain, and it is built again only at a quiet moment (world.js). Until then it stays dusk, or it stays night. */
export const litHour=(h,dark)=>!dark&&isDark(h)?DARK:h;
export function airAtHour(hour,sky='blue',t=0,far=620){
  const h=clamp(hour,DAWN,DARK);let i=0;while(i<ROUND_.length-2&&h>=ROUND_[i+1][0])i++;
  const [h0,a,s0]=ROUND_[i], [h1,b,s1]=ROUND_[i+1], k=(h-h0)/(h1-h0), A=airAt({time:a,sky},t,far), B=airAt({time:b,sky},t,far), o={...A};
  for(const n in A)if(typeof A[n]==='number')o[n]=lerp(A[n],B[n],k);else if(Array.isArray(A[n]))o[n]=both(A[n],B[n],k);
  const unit=v=>{const l=Math.hypot(...v);return v.map(x=>x/l);};o.sun=unit(both(unit(s0),unit(s1),k));o.time=k<.5?a:b;return o;
}
