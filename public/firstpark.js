/* The first lesson: a park with one section missing. You clear it, fill it, mend a jump and ride what you made. The steps are for lesson.js. */
import {item,pieceOf,reach} from './parks.js';
const set=(...list)=>list.map(a=>item(...a));
export const FROM=232, TO=412;
export const UNFINISHED={hill:'a',items:set(['j',90,0,1],['i',132,5,1,1],['n',132,-5,0],['a',180,0,1],['g',246,0,0,2],['a',310,0,4],['s',424,0,1],['i',484,6,2,3],['d',484,-6,1],['a',530,0,1],['t',600,0,1],['l',660,5],['e',660,-5,0])};
const inside=o=>o.s>=FROM-6&&o.s<=TO+6, jump=h=>h.park.items.filter(o=>o.id==='a'&&inside(o)).sort((a,b)=>b.size-a.size)[0], old=h=>h.park.items.find(o=>o.id==='g'&&inside(o));
const mine=h=>h.park.items.filter(o=>inside(o)&&o!==jump(h)&&o!==old(h)), bad=h=>{const o=jump(h);return o&&h.tell(o).says!=='good'?o:null;};
const add=h=>h.picked?'[data-b=back]':'.bdCards [data-b=add]';
export const STEPS=[
  {say:'This park opens tomorrow',more:'The crew ran out of time and one section is missing. Finish it and it’s yours.',next:'Let’s build',begin:h=>h.go(FROM+30)},
  {say:'An old rail is in the way',more:'Tap the yellow rail on the snow.',begin:h=>h.go(FROM+22),done:h=>!old(h)||h.picked===old(h)},
  {say:'Take it out',more:'Press Remove. Undo brings anything back.',glow:'[data-b=remove]',done:h=>!old(h)},
  {say:'Put a box there',more:'Pick Boxes below, then tap the one you like.',glow:h=>h.picked?'[data-b=back]':h.root.querySelector('[data-v=Boxes][aria-pressed=true]')?'.bdCards [data-b=add]':'[data-v=Boxes]',
    begin:h=>{h.go(FROM+22);return mine(h).length;},done:(h,was)=>mine(h).length>was},
  {say:'Move it where you want it',more:'Hold it and slide it across the snow. Red means it doesn’t fit there.',begin:h=>{const o=h.picked||mine(h).at(-1);if(o&&!h.picked)h.pick(o);return o&&[o,o.s,o.x];},done:(h,was)=>!was||!h.park.items.includes(was[0])||was[0].s!==was[1]||was[0].x!==was[2]},
  {say:'Now the jump',more:'Its line is orange: riders come up short and land on the flat top. Tap the jump.',begin:h=>{const o=jump(h);if(o)h.look(o);},done:h=>!bad(h)||h.picked===jump(h)},
  {say:'Make it fit the speed',more:'There isn’t enough speed for one this big. Press Smaller until the line turns green.',glow:'[data-b=less]',done:h=>!bad(h)},
  {say:'Make it yours',more:'Add two more pieces, anything you like. Side by side gives riders a choice.',glow:add,begin:h=>mine(h).length+(h.park.items.filter(o=>o.id==='a'&&inside(o)).length),done:(h,was)=>mine(h).length+h.park.items.filter(o=>o.id==='a'&&inside(o)).length>=was+2},
  {say:'Open the gate',more:'The crew always rides it first. That’s you.',glow:'[data-b=ride]'}
];
export const name='The missing section';
