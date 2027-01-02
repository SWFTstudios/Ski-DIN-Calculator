/* The landing page's close-ups of how the game feels: two shots for each chapter of "Feel the snow", ridden and filmed like shots.mjs.
   LIST=feel node tools/clips/film.mjs <out> 1280 720 60 1, then tools/landing/feel.sh <out> puts them in site/media. */
export {W} from './shots.mjs';
const l=(move,on,o={})=>({line:[{move,on,...o}]}), day={time:'day',sky:'blue'}, eve={time:'evening',sky:'blue'};
const c=(id,s,from,to,ang,o={})=>({id,s,from,to,ang,fx:'',lamp:0,shake:.2,...o});
const R={run:'rukapark',...day}, Y={run:'steelyard',...eve}, J={run:'jibline',...eve}, B={board:1};
// A pop on the flat with a half-hearted turn in it: down sideways, and it skids out
const skid={...R,start:300,v:9,free:1,level:'advanced',drive:[[0,{move:0}],[.5,{hand:[0,0]}],[1.1,{hand:null}],[1.12,{move:.5}],[1.6,{move:0}]],ride:4.5};
export const CUT=[
 c('land-ski',{...R,...l('stomp','Second booter',{v:14}),ride:7},4.35,5.75,'beside',{w:'rust',rate:.45}),
 c('land-board',{...R,...B,...l('b-stomp','Last booter',{v:15}),ride:7},4.3,5.7,'beside',{w:'wine',rate:.45,side:'left'}),
 c('save-ski',{...skid,x:6},.9,3.1,'beside',{w:'navy',rate:.8}),
 c('save-board',{...skid,...B,x:13},.9,3.1,'beside',{w:'rust',rate:.8}),
 c('press-board',{...Y,...B,...l('b-rail-tail-press','Last long rail',{v:8}),ride:7},2.4,5,'steel',{w:'wine',rate:.8}),
 c('press-ski',{...J,...l('ledge-tail-press','Long ledge',{v:7}),ride:7},2.6,5.1,'boots',{w:'navy',rate:.7}),
 c('spin-board',{...R,...B,...l('b-spin-720-indy','Last booter',{v:16.5}),ride:6.5},2.9,5.2,'beside',{w:'rust',rate:.7}),
 c('spin-ski',{...R,...l('cork-540-mute','Last booter',{v:16.5}),ride:6.5},2.9,5.2,'beside',{w:'olive',rate:.7}),
 c('click-ski',{...R,...l('click-in',335,{x:13}),ride:8},.5,3.1,'boots',{w:'rust'}),
 c('click-board',{...R,...B,...l('b-strap-in',335,{x:13}),ride:8},1.2,3.9,'boots',{w:'wine'}),
 c('slow-ski',{...R,...l('grab-japan-tweaked','Last booter',{v:16}),ride:6.5},3.2,4.9,'beside',{w:'rust',rate:.4}),
 c('slow-board',{...R,...B,...l('b-grab-method-tweaked','Last booter',{v:16}),ride:6.5},3.2,4.9,'beside',{w:'navy',rate:.4}),
 // the small things riders do by themselves (public/habits.js), not on the page yet. Check these at 6 pictures a second and step 1: bigger steps skip past a habit.
 c('own-breath',{...R,...l('habit-breath-hands',341,{x:15}),ride:6},.7,2.5,'front',{w:'olive',near:.6}),
 c('own-head',{...R,...B,...l('b-habit-claim-head',318,{x:12,v:8}),ride:7},1,3.2,'front',{w:'wine',near:.6}),
 c('own-stretch',{...R,...l('habit-arm-across',341,{x:15}),ride:6},.7,2.5,'front',{w:'navy',near:.6}),
 c('own-claim',{...R,...l('habit-claim-both',318,{x:12,v:8}),ride:7},1,3.2,'front',{w:'rust',near:.6}),
];
