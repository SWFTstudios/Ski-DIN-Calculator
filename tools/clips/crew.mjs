/* The friends film on the landing page (#crew): four friends carve down one slope, then follow each other off a jump.
   LIST=crew node tools/clips/film.mjs <out> 1280 720 30 1, then tools/landing/crew.sh <out> puts it in site/media. */
import {W} from './shots.mjs';export {W};
const lime={kit:'redhood',wear:{jacket:'#ceff29',second:'#ceff29',pants:'#e6dfcf',hat:'helmet',helmet:'#efe9dc',lens:'#ff8a3a'}};
const day={time:'day',sky:'blue'}, turns=[[0,{move:.5}],[.8,{move:-.65}],[2.1,{move:.65}],[3.5,{move:-.6}],[4.9,{move:.5}]];
const pal=(w,ds,x,o={})=>({...W[w],ds,x,...o}), hop=(move,on,o={})=>({line:[{move,on,...o}]});
const c=(id,long,job,clip)=>({id,long,job:{seed:7,clean:1,poles:false,grade:'film',lamp:0,...lime,...day,...job,clips:[{rate:1,cam:'follow',look:[0,0],size:1,shake:.25,...clip}]}});
const tripod=(s,x,up,at,fov)=>({cam:'side',size:0,shake:.1,spot:{s,x,up,at,fov}});
export const CUT=[
 c('carve',2.6,{run:'rukavuosseli',start:170,v:13,drive:turns,ride:8,friends:[pal('navy',7,-4,{drive:1,late:.15,v:13}),pal('wine',-6,4,{drive:1,late:.25,board:1,v:13}),pal('olive',-12,-3,{drive:1,late:.1,v:13})]},{from:1.2,to:3.3,rate:.8,...tripod(226,1,1.3,[200,2.5,1.6],36)}),
 c('jump',4,{run:'rukapark',ride:10,...hop('grab-japan-tweaked','Last booter',{v:16}),friends:[pal('navy',0,0,hop('spin-360','Last booter',{v:16,run:1.3})),pal('wine',0,0,{board:1,...hop('b-grab-method-tweaked','Last booter',{v:16,run:2})}),pal('olive',0,0,hop('stomp','Last booter',{v:16,run:2.7}))]},{from:3.3,to:6.5,rate:.8,...tripod(514,1,1.5,[490,8.8,4.8],36)}),
];
