/* Weather and time of day: what the light, the sky, the haze and the falling snow should be. Only numbers in here, so tests can read them.
   mountain.js turns them into light and sky, snowfall.js into flakes. Colours are as they look on screen, 0 to 1.
   Night also needs floodlights and dark snow, which are part of the mountain itself: world.js builds it again when that changes. */
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), lerp=(a,b,t)=>a+(b-a)*t, ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);

// What a player can pick. 'own' is each trail as it was made: floodlit at Ruka, midday nearly everywhere else.
export const TIMES={own:'As the trail is',morning:'Morning',day:'Midday',evening:'Evening',night:'Night'};
export const SKIES={blue:'Bluebird',cloud:'Overcast',snow:'Snowing',storm:'Heavy snow',white:'Whiteout',change:'Changing'};

/* cover: how much of the sky is cloud. fall: how hard it snows. wind: how much stronger than a calm day. see: metres you can see, clear: metres
   before the haze begins. see 0 is as far as the mountain is drawn. gone: how much the haze has swallowed of the far peaks, veil: of the sky itself. */
const KIND={
  blue: {cover:0,  fall:0,  wind:1,  see:0,  clear:90,gone:0,  veil:0},
  cloud:{cover:.9, fall:0,  wind:1.2,see:560,clear:60,gone:.5, veil:0},
  snow: {cover:1,  fall:.45, wind:1.3,see:270,clear:22,gone:.95,veil:.35},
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
  // The sun stands for the floodlights beside the trail, or for the moon where there are none.
  night:{sun:[-.55,.70,.45],key:'#fff1de',power:2.35,above:'#86a2de',below:'#8f9cc0',fill:1.15,haze:'#101a30',low:'#101a30',mid:'#101a30',high:'#101a30',glow:[0,0,0],lit:[1,1,1],shade:[1,1,1],trees:[1,1,1],grey:'#2a344a'}
};
for(const o of Object.values(LIGHT))for(const k in o)if(typeof o[k]==='string')o[k]=hex(o[k]);
const both=(a,b,t)=>a.map((x,i)=>lerp(x,b[i],t));
const HUE=hex('#e4e9ef');
/* Everything the picture needs for `time` and `sky` at `t` seconds, on a mountain drawn out to `far` metres. */
export function airAt({time='day',sky='blue'}={},t=0,far=620){
  const l=LIGHT[time]||LIGHT.day, s=skyAt(sky,t,far), night=time==='night', c=s.cover;
  // Cloud takes the sun away and lights the snow evenly from every side, so shadows go and the ground loses its shape.
  const thin=night?.45:.95, dim=night?1:time==='day'?1:.86;
  return {...s,time,night,sun:l.sun,key:both(l.key,HUE,night?0:c*.8),power:l.power*(1-thin*c),
    above:both(l.above,HUE,night?0:c*.85),below:both(l.below,HUE,night?0:c*.7),fill:l.fill*(1+(night?.5:time==='day'?.44:.62)*c*dim),
    haze:both(l.haze,l.grey,ease(c)),low:l.low,mid:l.mid,high:l.high,grey:l.grey,glow:l.glow.map(x=>x*(1-c)),lit:both(l.lit,[.9,.92,.95],c),shade:both(l.shade,[.9,.92,.95],c),
    trees:both(l.trees,night?[1.1,1.1,1.1]:l.trees.map(x=>x*.86),c),
    flakes:night?[.80,.84,.92]:both([1,1,1],l.grey,time==='day'?0:.35)};
}
export const clean=o=>({time:Object.hasOwn(TIMES,o?.time)?o.time:'own',sky:Object.hasOwn(SKIES,o?.sky)?o.sky:'blue'});
