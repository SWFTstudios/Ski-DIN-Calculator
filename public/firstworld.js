/* The first lesson of the mountain builder: a mountain that is nearly done, with one way down still empty. The steps are for lesson.js. */
import {item,pieceOf,routeAt,routeX} from './realm.js';
export const WAY=1, FROM=1000; // the empty route, and where you drop in to try what you built
export const UNFINISHED={theme:0,steep:1,wild:2,woods:2,sights:1,seed:14,drops:[{s:600,face:1},{s:1210,face:1},{s:1940,face:1}],
  routes:[{level:0,gully:0,name:5,x:[12,44]},{level:2,gully:0,name:12,x:[430,521]}],
  items:[['A',984,121,1],['B',704,-758,2],['a',600,12,0],['n',946,23,0],['f',554,422,1],['a',600,441,1],['g',1170,35,1],['H',1080,489,0],['a',1940,0,0],['F',1490,42,0]].map(a=>item(...a))};
const on=(h,o)=>o.s>700&&o.s<1900&&routeAt(h.world,o.s,o.x).r===WAY&&Math.abs(routeAt(h.world,o.s,o.x).off)<60, of=(h,g)=>h.world.items.filter(o=>pieceOf(o).group===g);
const skull=h=>h.world.items.find(o=>o.id==='H'), jumps=h=>of(h,'Jumps').filter(o=>on(h,o)), rails=h=>of(h,'Rails').filter(o=>on(h,o)), peaks=h=>of(h,'Land').length;
// The button to press next: out of the picked piece, to the right shelf, then the cards on it.
const shelf=(tab,card='[data-b=add]')=>h=>h.picked?'[data-b=back]':h.tab===tab?'.bdCards '+card:`[data-b=tab][data-v=${tab}]`;
export const STEPS=[
  {say:'This mountain opens tomorrow',more:'One way down is still empty. Build it and the mountain is yours.',next:'Let’s build',begin:h=>h.look(1210,routeX(h.world,WAY,1210))},
  {say:'Someone left a giant skull there',more:'Tap its pin on the snow.',begin:h=>h.look(1100,489),done:h=>!skull(h)||h.picked?.o===skull(h)},
  {say:'Take it away',more:'Press Remove. Undo brings anything back.',glow:'[data-b=remove]',done:h=>!skull(h)},
  {say:'Put a jump on the drop',more:'Pick Jumps, then the one you like. It finds the edge of the drop, where you land on the steep part.',glow:shelf('Jumps'),begin:h=>h.look(1210,routeX(h.world,WAY,1210)),done:h=>jumps(h).length>0},
  {say:'Now a long rail',more:'Pick Rails, then any of them. Hold a pin and slide it to move a piece.',glow:shelf('Rails'),begin:h=>h.look(1210,routeX(h.world,WAY,1210)),done:h=>rails(h).length>0},
  {say:'Bend the way down',more:'Open Routes, then hold a round pin and pull it sideways. Everything on it comes along.',glow:h=>h.tab==='Routes'?'':h.picked?'[data-b=back]':'[data-b=tab][data-v=Routes]',begin:h=>h.world.routes.map(r=>r.x.join()).join('|'),done:(h,was)=>h.world.routes.map(r=>r.x.join()).join('|')!==was},
  {say:'Push the mountain up',more:'Open Land and add a peak, a ridge or a canyon.',glow:shelf('Land'),begin:peaks,done:(h,was)=>peaks(h)>was},
  {say:'Open the lift',more:'Whoever builds it rides it first. That’s you.',glow:'[data-b=ride]'}
];
export const name='The empty side';
