/* The landing page's opening: a jump in first person, with one film for each way it can go. All of them ride the same line at the same speed, so they look the
   same up to the lip, 3.385 s into the ride. The run up is filmed once, and every ending starts 0.2 s before the lip, which tools/landing/drop.sh cuts away again.
     LIST=drop node tools/clips/film.mjs <out>/wide 1280 720 60 1 and <out>/tall 720 1280 60 1, then tools/landing/drop.sh <out> */
import {W} from './shots.mjs';export {W};
const c=(id,move,from,to,o={})=>({id,long:to-from,job:{kit:'stealth',seed:7,...W.rust,run:'rukapark',time:'evening',sky:'blue',clean:1,poles:false,line:[{move,on:'Last booter',v:16.5,...o}],ride:8,grade:'film',lamp:0,clips:[{from,to,rate:1,cam:'eye',look:[0,0],size:0,shake:0}]}});
export const LIP=3.385, LEAD=.2, CUT=[c('run','grab-japan',.985,LIP),...[['grab','grab-japan'],['spin','spin-360'],['flip','backflip'],['roll','stomp',{lead:-1.5,run:3.9}]].map(([id,move,o])=>c(id,move,LIP-LEAD,6.085,o))]; // roll never pops: it goes off the end of the jump
