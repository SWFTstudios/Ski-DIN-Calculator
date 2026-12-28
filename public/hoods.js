/* The backwoods of a real mountain, as plain numbers: paths people have ridden in through the trees, and little neighbourhoods of cabins you ski in and
   out of. All of it is made up. tools/backwoods.mjs works out where they fit on the real ground and writes them into the mountain's own file in land/.
   No graphics in here; roam.js puts them on the mountain, and roamview.js and villageview.js draw them. */
import {setDown} from './village.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
/* ---------- roofs you can ride ----------
   A low cabin that the winter has drifted in from behind: ride up the drift, over the roof, and drop off above the front door. `way` is downhill.
   `w` across, `d` along, `h` how high its roof is over the hill. */
export const DRIFT=11, EAVES=.8; // metres of drift behind it, and how far its walls stand outside the snow you ride on
export function roofShape(f,u,v){
  const L=f.d/2, W=f.w/2, a=Math.abs(v);if(u>L||u<-L-DRIFT)return 0;
  const top=f.h-.14*a;if(u>=-L)return a<=W?top:0;
  return top*ease((u+L+DRIFT)/DRIFT)*ease((W+2-a)/2);
}
const across=(f,s,x)=>{const a=s-f.s, b=x-f.x, c=Math.cos(f.way), n=Math.sin(f.way);return [a*c+b*n,b*c-a*n];};
export const roofAt=(f,s,x)=>roofShape(f,...across(f,s,x));
// What you run into when you come at one from below or from the side. Over the top of it you are clear.
export function roofPosts(f){
  const out=[], c=Math.cos(f.way), n=Math.sin(f.way), L=f.d/2, W=f.w/2, put=(u,v,h)=>out.push({s:f.s+u*c-v*n,x:f.x+u*n+v*c,r:.55,k:Math.max(.3,h)/8.4,what:'Cabin'});
  for(let v=-W;v<=W+.01;v+=2*W/Math.ceil(2*W))put(L+EAVES,v,f.h-.8);
  for(let u=-L+1.5;u<=L+.01;u+=1)for(const k of [-1,1])put(u,k*(W+EAVES),f.h-.14*W-.7);
  return out;
}
/* ---------- a neighbourhood ----------
   In the file: {name, style, at:[s, x, way], room, pieces:[[kind, u, v, turn, more], ...], jibs:[...]}, with u metres along `way` and v to the left. */
export function hoodOf(h){
  const [s,x,way]=h.at, b=setDown(h.pieces.map(([kind,u,v,turn,more])=>({kind,u,v,turn,...more})),h.name,{s,x,way,mid:[s,x]});
  const roofs=b.pieces.filter(p=>p.kind==='den');
  // Nothing grows on the way up to a roof or where you come down from it.
  const keep=roofs.map(f=>{const u=5, c=Math.cos(f.way), n=Math.sin(f.way);return {s:f.s+u*c,x:f.x+u*n,way:f.way,w:f.w+3,d:f.d+DRIFT*2+22};});
  return {...b,name:h.name,style:h.style||'log',big:0,room:h.room||14,hood:true,tents:!!h.tents,at:{s,x,way,mid:[s,x]},roofs,keep,jibs:h.jibs||[],s,x};
}
/* ---------- the paths ----------
   The snow of a path is ridden hard, with a wall thrown up on the outside of each bend, like a mountain bike trail. `off` is metres left of its middle,
   `half` half its width and `curl` how sharply it bends to the left there, in radians a metre. */
export const wall=(off,half,curl)=>{const out=-Math.sign(curl)*off-half;return .8*ease((Math.abs(curl)-.008)/.045)*ease((out+1.1)/1.7)*(1-ease((out-1)/1.6));};
export const ridden=(off,half,curl)=>{const out=Math.abs(off)-half-(off*curl<0?1.3*ease(Math.abs(curl)/.03):0);return ease((out+.3)/1.7);}; // 0 is packed, 1 is as deep as around it
