/* A look through the goggles in seven made-up worlds, for "Drop in anywhere" on the landing page.
     LIST=worlds SL=2 node tools/clips/film.mjs <out> 720 900 30 1, then tools/landing/worlds.sh <out> */
import {W} from './shots.mjs';export {W};
const c=(id,run,start,x,time,from,o={})=>({id,long:3.6,job:{kit:'stealth',seed:7,...W.rust,wear:{...W.rust.wear,lens:time==='evening'?'#ff7a1f':'#7fd0dc'},helmet:0,run,time,clean:1,poles:false,start,x,v:15,drive:[[0,{gas:.4}]],ride:10,grade:'film',lamp:0,...o,clips:[{from,to:from+3.6,rate:1,cam:'eye',look:[0,0],size:0,shake:0}]}});
export const CUT=[c('leviathan','levroam',4360,0,'evening',2),c('cinder','cinroam',1200,-20,'evening',4.3),c('moon','moonroam',2580,50,'night',4.8),c('newyork','newyork',380,0,'evening',1.2,{v:14}),
  c('toys','toyroam',1950,44,'morning',3),c('hollow','hollow',150,-4,'evening',.5,{v:14}),c('heli','heliroam',160,230,'morning',4.5)];
