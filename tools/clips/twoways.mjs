/* The landing page's "Same jump" shots: one trick, filmed once, with every joint and number kept beside the pictures.
   N=2 LIST=twoways node tools/clips/film.mjs <out> 1280 720 30 1, then tools/landing/twoways.sh <out> puts them in site/media and public/homesame.js. */
import {W} from './shots.mjs';export {W};
const J={run:'rukapark',time:'evening',sky:'blue',marks:1,clean:1};
const c=(id,s,from,to,ang,o={})=>({id,s,from,to,ang,fx:'',lamp:0,shake:0,...o});
export const CUT=[
 c('same-ski',{...J,line:[{move:'spin-540-mute',on:'Last booter',v:16.5}],ride:7},2.7,5.7,'beside',{w:'rust',rate:.5}),
 c('same-board',{...J,board:1,line:[{move:'b-spin-540-melon',on:'Last booter',v:16.5}],ride:7},2.7,5.7,'beside',{w:'wine',rate:.5}),
 // The one athlete behind "It started with one athlete": alone above the park, skis in hand.
 {id:'solo',long:5,job:{kit:'stealth',seed:7,...W.rust,run:'rukapark',time:'evening',sky:'blue',clean:1,poles:false,line:[{move:'carry-wait',on:341,x:15}],ride:8,grade:'film',lamp:0,clips:[{from:1.5,to:6.5,rate:1,cam:'side',look:[0,0],size:0,shake:0,spot:{s:336.2,x:16.2,up:1.2,at:[351,19,1.6],fov:44}}]}},
];
